"""日本株 分析・売買ツール API サーバー。

起動:  uvicorn backend.main:app --reload   （stock-tool ディレクトリで実行）
画面:  http://localhost:8000/          ダッシュボード
       http://localhost:8000/charts.html  指標グラフ
"""
from __future__ import annotations

import asyncio
import datetime as dt
import json
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .analysis import fundamental, screener, technical
from .config import DATA_DIR, FRONTEND_DIR, settings
from .providers import margin as margin_p
from .providers import market, news
from .trading.autotrader import AutoTrader, in_market_hours
from .trading.broker import Order, make_broker
from .universe import job as universe_job

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("stock-tool")

WATCHLIST_FILE = DATA_DIR / "watchlist.json"
broker = make_broker()
autotrader = AutoTrader(broker)
state: dict = {"quotes": [], "quotes_at": None, "screen": None, "screen_at": None,
               "news": [], "news_at": None, "alert_log": []}


def load_watchlist() -> list[str]:
    if WATCHLIST_FILE.exists():
        return json.loads(WATCHLIST_FILE.read_text(encoding="utf-8"))
    return list(settings.watchlist)


def save_watchlist(codes: list[str]) -> None:
    WATCHLIST_FILE.write_text(json.dumps(codes), encoding="utf-8")


watchlist: list[str] = load_watchlist()


def now_iso() -> str:
    return dt.datetime.now().isoformat(timespec="seconds")


# ------------------------------------------------------------------ 定期処理
def refresh_prices() -> None:
    codes = list(watchlist)
    qs = market.quotes(codes)
    state["quotes"], state["quotes_at"] = qs, now_iso()
    result = screener.screen(codes, {q["code"]: q for q in qs if "price" in q})
    state["screen"], state["screen_at"] = result, now_iso()
    # ボリンジャー通知は「新しく閾値に入った銘柄」だけ履歴に残す
    prev = {(a["code"], a["level"]) for a in state["alert_log"][-len(codes) * 2:]}
    for a in result["bollinger_alerts"]:
        if (a["code"], a["level"]) not in prev:
            state["alert_log"].append({**a, "time": now_iso()})
    state["alert_log"] = state["alert_log"][-300:]
    autotrader.run(result)


def refresh_news() -> None:
    items = news.fetch_news()
    names = {c: market.name_of(c) for c in watchlist}
    state["news"], state["news_at"] = news.tag_related(items, names), now_iso()


async def _loop(fn, interval: int):
    while True:
        try:
            await asyncio.to_thread(fn)
        except Exception:
            log.exception("%s failed", fn.__name__)
        await asyncio.sleep(interval)


def check_universe() -> None:
    """全銘柄データが古ければ（大引け後に未更新なら）更新ジョブを開始する。"""
    if settings.universe_auto and not universe_job.running and universe_job.needs_refresh():
        universe_job.start()


@asynccontextmanager
async def lifespan(app: FastAPI):
    tasks = [asyncio.create_task(_loop(refresh_prices, settings.price_interval)),
             asyncio.create_task(_loop(refresh_news, settings.news_interval)),
             asyncio.create_task(_loop(check_universe, 1800))]
    yield
    universe_job.stop()  # 全銘柄の取得を打ち切って保存（Ctrl+C ですぐ止まるように）
    for t in tasks:
        t.cancel()


app = FastAPI(title="日本株 分析・売買ツール", lifespan=lifespan)


# ------------------------------------------------------------------ API
@app.get("/api/status")
def status():
    return {"data_mode": settings.data_mode, "broker": broker.name, "market_open": in_market_hours(),
            "autotrade_enabled": autotrader.enabled, "watchlist": watchlist,
            "price_interval": settings.price_interval, "news_interval": settings.news_interval,
            "bb": {"period": settings.bb_period, "sigma": settings.bb_sigma,
                   "alert_threshold": settings.bb_alert_threshold},
            "quotes_at": state["quotes_at"], "screen_at": state["screen_at"], "news_at": state["news_at"]}


@app.get("/api/quotes")
def get_quotes():
    return {"updated_at": state["quotes_at"], "market_open": in_market_hours(), "quotes": state["quotes"]}


@app.get("/api/screen")
def get_screen():
    if state["screen"] is None:
        refresh_prices()
    return {"updated_at": state["screen_at"], **state["screen"]}


@app.get("/api/alerts")
def get_alerts():
    current = (state["screen"] or {}).get("bollinger_alerts", [])
    return {"current": current, "history": list(reversed(state["alert_log"]))}


@app.get("/api/news")
def get_news():
    if not state["news"]:
        refresh_news()
    return {"updated_at": state["news_at"], "items": state["news"]}


@app.get("/api/margin")
def get_margins():
    return {"items": screener.margins(list(watchlist))}


@app.get("/api/debug/financials/{code}")
def debug_financials(code: str):
    """指標の確認用。Yahoo の元データとツールが計算に使った値を返す。"""
    if settings.is_demo:
        raise HTTPException(400, "デモモードでは使えません")
    try:
        data = market.debug_financials(code)
    except Exception as e:
        raise HTTPException(502, str(e))
    data["metrics"] = fundamental.compute_metrics(data["used_by_tool"], data["yahoo_info"].get("regularMarketPrice"))
    return data


@app.get("/api/stock/{code}")
def get_stock(code: str):
    try:
        detail = screener.analyze(code)
    except Exception as e:
        raise HTTPException(404, str(e))
    detail["margin"] = margin_p.margin(code)
    return detail


@app.get("/api/stock/{code}/chart")
def get_chart(code: str):
    try:
        df = market.daily_history(code)
    except Exception as e:
        raise HTTPException(404, str(e))
    ind = technical.compute_all(df, settings.bb_period, settings.bb_sigma)
    ind = ind.astype(float).round(3)
    cols = ["Open", "High", "Low", "Close", "Volume", "sma5", "sma25", "sma75", "rsi14", "macd",
            "signal", "hist", "bb_upper", "bb_mid", "bb_lower", "bb_pct_b", "stoch_k", "stoch_d"]
    return {"code": code, "name": market.name_of(code),
            "dates": [d.strftime("%Y-%m-%d") for d in ind.index],
            "series": {c: [None if v != v else v for v in ind[c].tolist()] for c in cols}}


class WatchItem(BaseModel):
    code: str = Field(pattern=r"^[0-9A-Z]{4}$")


@app.post("/api/watchlist")
def add_watch(item: WatchItem):
    if item.code not in watchlist:
        watchlist.append(item.code)
        save_watchlist(watchlist)
    return {"watchlist": watchlist}


@app.delete("/api/watchlist/{code}")
def remove_watch(code: str):
    if code in watchlist:
        watchlist.remove(code)
        save_watchlist(watchlist)
    return {"watchlist": watchlist}


@app.post("/api/refresh")
async def force_refresh():
    await asyncio.to_thread(refresh_prices)
    return {"ok": True, "updated_at": state["screen_at"]}


# ------------------------------------------------------------------ 全銘柄
@app.get("/api/universe")
def get_universe(market: str | None = None):
    if market and market not in ("prime", "standard", "growth"):
        raise HTTPException(400, "market は prime / standard / growth")
    return universe_job.snapshot(market)


@app.get("/api/universe/status")
def get_universe_status():
    snap = universe_job.snapshot("__none__")
    return {k: snap[k] for k in ("status", "meta", "counts")}


@app.post("/api/universe/refresh")
def refresh_universe(scope: str = "all"):
    phases = {"all": ("listings", "prices", "margin", "fundamentals"),
              "prices": ("prices", "margin")}.get(scope)
    if not phases:
        raise HTTPException(400, "scope は all / prices")
    return {"started": universe_job.start(phases)}


# ------------------------------------------------------------------ 売買
class OrderIn(BaseModel):
    code: str
    side: str = Field(pattern="^(buy|sell)$")
    quantity: int = Field(gt=0)
    order_type: str = Field(default="market", pattern="^(market|limit)$")
    limit_price: float | None = None


@app.get("/api/account")
def get_account():
    acc = broker.account()
    prices = {q["code"]: q.get("price") for q in state["quotes"]}
    value = 0
    for code, p in acc.get("positions", {}).items():
        p["price"] = prices.get(code)
        p["name"] = market.name_of(code)
        if p["price"]:
            p["pnl"] = round((p["price"] - p["avg_price"]) * p["quantity"])
            value += p["price"] * p["quantity"]
    acc["stock_value"] = round(value)
    acc["total"] = round(value + acc.get("cash", 0))
    return acc


@app.get("/api/orders")
def get_orders():
    return {"orders": broker.orders()}


@app.post("/api/orders")
def post_order(o: OrderIn):
    price = next((q.get("price") for q in state["quotes"] if q["code"] == o.code), None)
    if price is None:
        try:
            price = float(market.daily_history(o.code)["Close"].iloc[-1])
        except Exception as e:
            raise HTTPException(400, f"価格を取得できません: {e}")
    try:
        placed = broker.place_order(Order(**o.model_dump(), reason="手動"), price)
    except (ValueError, NotImplementedError) as e:
        raise HTTPException(400, str(e))
    return placed.__dict__


@app.get("/api/autotrade")
def get_autotrade():
    return {"enabled": autotrader.enabled, "log": list(reversed(autotrader.log))[:200]}


@app.post("/api/autotrade/{flag}")
def set_autotrade(flag: str):
    if flag not in ("on", "off"):
        raise HTTPException(400, "on か off")
    autotrader.enabled = flag == "on"
    return {"enabled": autotrader.enabled}


app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
