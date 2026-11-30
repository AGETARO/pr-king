"""オフライン動作確認用の擬似データ。DATA_MODE=demo のときに使われる。

銘柄コードを乱数シードにしたランダムウォークなので、同じ銘柄は毎回同じ形の
チャートになり、現在値だけが分単位で少しずつ動く。
"""
from __future__ import annotations

import datetime as dt
import random
import time
import zlib

import numpy as np
import pandas as pd

from ..config import DEFAULT_WATCHLIST

_EN_NAMES = {"7203": "Toyota Motor Corporation", "6758": "Sony Group Corporation",
             "9984": "SoftBank Group Corp.", "8306": "Mitsubishi UFJ Financial Group, Inc.",
             "9432": "Nippon Telegraph and Telephone Corporation", "6861": "Keyence Corporation",
             "8035": "Tokyo Electron Limited", "4063": "Shin-Etsu Chemical Co., Ltd.",
             "9983": "Fast Retailing Co., Ltd.", "7974": "Nintendo Co., Ltd."}

_BASE_PRICE = {"7203": 2800, "6758": 3400, "9984": 9000, "8306": 1800, "9432": 150,
               "6861": 60000, "8035": 25000, "4063": 5500, "9983": 48000, "7974": 10000}


def _seed(code: str) -> int:
    return zlib.crc32(code.encode())


def daily_history(code: str, days: int = 260) -> pd.DataFrame:
    rng = np.random.default_rng(_seed(code))
    base = _BASE_PRICE.get(code, 1000 + _seed(code) % 5000)
    rets = rng.normal(0.0003, 0.018, days)
    # 終盤に銘柄ごとの「癖」を入れて、上限接近・下限接近の銘柄が出るようにする
    rets[-6:] += rng.choice([-0.01, 0.0, 0.0, 0.0, 0.01])
    close = base * np.exp(np.cumsum(rets))
    high = close * (1 + np.abs(rng.normal(0, 0.008, days)))
    low = close * (1 - np.abs(rng.normal(0, 0.008, days)))
    open_ = np.r_[close[0], close[:-1]] * (1 + rng.normal(0, 0.004, days))
    vol = rng.lognormal(14, 0.4, days).astype(int)
    idx = pd.bdate_range(end=dt.date.today(), periods=days)
    df = pd.DataFrame({"Open": open_, "High": np.maximum.reduce([high, open_, close]),
                       "Low": np.minimum.reduce([low, open_, close]), "Close": close, "Volume": vol},
                      index=idx)
    return df.round(1)


def quote(code: str) -> dict:
    df = daily_history(code)
    prev_close = float(df["Close"].iloc[-2])
    minute = int(time.time() // 60)
    rng = random.Random(_seed(code) + minute)
    price = round(float(df["Close"].iloc[-1]) * (1 + rng.uniform(-0.004, 0.004)), 1)
    return {"code": code, "name": DEFAULT_WATCHLIST.get(code, f"銘柄{code}"), "price": price,
            "prev_close": prev_close, "change": round(price - prev_close, 1),
            "change_pct": round((price / prev_close - 1) * 100, 2),
            "volume": int(df["Volume"].iloc[-1]), "time": dt.datetime.now().isoformat(timespec="seconds"),
            "source": "demo"}


def financials(code: str) -> dict:
    rng = random.Random(_seed(code))
    price = float(daily_history(code)["Close"].iloc[-1])
    shares = rng.randint(300, 15000) * 1_000_000
    eps = price / rng.uniform(7, 45)
    equity = shares * price / rng.uniform(0.6, 4.5)
    assets = equity / rng.uniform(0.15, 0.7)
    revenue = assets * rng.uniform(0.3, 1.2)
    return {"period_end": "2026-09-30", "basis": "TTM(直近4四半期)", "net_income": eps * shares, "equity": equity,
            "equity_prev": equity * 0.95, "total_assets": assets, "total_assets_prev": assets * 0.96,
            "revenue": revenue, "operating_income": revenue * rng.uniform(0.03, 0.3),
            "shares": shares, "dividend_per_share": price * rng.uniform(0.005, 0.04),
            "name_en": _EN_NAMES.get(code, f"Demo Corporation {code}"), "source": "demo"}


def margin(code: str) -> dict:
    rng = random.Random(_seed(code))
    weeks = []
    buy = rng.randint(1, 30) * 1_000_000
    sell = int(buy * rng.uniform(0.1, 0.8))
    today = dt.date.today()
    last_friday = today - dt.timedelta(days=(today.weekday() - 4) % 7)
    for i in range(12, 0, -1):
        buy = int(buy * rng.uniform(0.92, 1.08))
        sell = int(sell * rng.uniform(0.9, 1.1))
        d = last_friday - dt.timedelta(weeks=i - 1)
        weeks.append({"date": d.isoformat(), "buy": buy, "sell": sell,
                      "ratio": round(buy / sell, 2) if sell else None})
    latest = weeks[-1]
    return {"code": code, "date": latest["date"], "buy": latest["buy"], "sell": latest["sell"],
            "ratio": latest["ratio"], "buy_change": latest["buy"] - weeks[-2]["buy"],
            "sell_change": latest["sell"] - weeks[-2]["sell"], "history": weeks, "source": "demo"}


def news() -> list[dict]:
    now = dt.datetime.now()
    names = list(DEFAULT_WATCHLIST.values())
    templates = ["{n}、通期業績予想を上方修正", "{n}が自社株買いを発表", "日経平均、{n}など主力株が軒並み高",
                 "{n}、新製品を発表 市場予想を上回る受注", "東証プライム、{n}に利益確定売り"]
    sources = ["Yahoo!ファイナンス", "日本経済新聞", "Bloomberg", "SBI証券"]
    rng = random.Random(int(time.time() // 600))
    out = []
    for i in range(12):
        n = rng.choice(names)
        out.append({"title": rng.choice(templates).format(n=n) + "（デモ）", "link": "#",
                    "source": sources[i % len(sources)],
                    "published": (now - dt.timedelta(minutes=17 * i)).isoformat(timespec="seconds"),
                    "summary": "DATA_MODE=demo のため擬似ニュースを表示しています。"})
    return out


def listings() -> list[dict]:
    """全銘柄ページ確認用の擬似上場銘柄一覧（3市場で計300銘柄）。"""
    sectors = ["輸送用機器", "電気機器", "情報・通信業", "銀行業", "小売業", "化学", "サービス業", "医薬品"]
    rng = random.Random(42)
    out = [{"code": c, "name": n, "market": "prime", "sector": rng.choice(sectors)}
           for c, n in DEFAULT_WATCHLIST.items()]
    for seg, count, start in (("prime", 140, 1300), ("standard", 100, 3000), ("growth", 50, 5000)):
        for i in range(count):
            code = str(start + i * 7)
            out.append({"code": code, "name": f"デモ{seg[:1].upper()}社{i + 1:03d}", "market": seg,
                        "sector": rng.choice(sectors)})
    return out
