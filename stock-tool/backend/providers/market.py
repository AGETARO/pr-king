"""株価・決算データの取得（Yahoo Finance / yfinance）。

東証銘柄は Yahoo Finance では「7203.T」のように .T を付けたシンボルで扱う。
DATA_MODE=demo のときは demo モジュールの擬似データを返す。
"""
from __future__ import annotations

import datetime as dt
import logging

import pandas as pd

from ..config import DEFAULT_WATCHLIST, settings
from . import demo
from .cache import cache

log = logging.getLogger(__name__)


def symbol(code: str) -> str:
    return code if "." in code else f"{code}.T"


def _yf():
    import yfinance as yf  # 遅延 import（demo モードでは不要）
    return yf


# ---------------------------------------------------------------- 日足
def daily_history(code: str, period: str = "1y") -> pd.DataFrame:
    if settings.is_demo:
        return demo.daily_history(code)

    def fetch():
        df = _yf().Ticker(symbol(code)).history(period=period, interval="1d", auto_adjust=False)
        if df.empty:
            raise RuntimeError(f"{code}: 株価データを取得できませんでした")
        df.index = df.index.tz_localize(None)
        return df[["Open", "High", "Low", "Close", "Volume"]]

    return cache.get_or_set(f"daily:{code}:{period}", 600, fetch)


# ---------------------------------------------------------------- 現在値（1分ごと）
def quotes(codes: list[str]) -> list[dict]:
    if settings.is_demo:
        return [demo.quote(c) for c in codes]
    return cache.get_or_set("quotes:" + ",".join(codes), 55, lambda: _fetch_quotes(codes))


def _fetch_quotes(codes: list[str]) -> list[dict]:
    yf = _yf()
    syms = [symbol(c) for c in codes]
    intraday = yf.download(syms, period="1d", interval="1m", group_by="ticker",
                           progress=False, threads=True, auto_adjust=False)
    out = []
    for code, sym in zip(codes, syms):
        try:
            d = daily_history(code)
            price = volume = ts = None
            if not intraday.empty:
                sub = intraday[sym] if isinstance(intraday.columns, pd.MultiIndex) else intraday
                sub = sub.dropna(subset=["Close"])
                if not sub.empty:
                    price = float(sub["Close"].iloc[-1])
                    volume = int(sub["Volume"].sum())
                    ts = sub.index[-1]
            if price is None:  # 取引時間外などで分足がないときは直近の終値
                price, volume, ts = float(d["Close"].iloc[-1]), int(d["Volume"].iloc[-1]), d.index[-1]
            # 前日比の基準は「株価の日付より前の営業日」の終値
            # （取引時間外に直近終値と同じ日の終値を比べて 0% になるのを防ぐ）
            price_date = pd.Timestamp(ts).date()
            before = d[d.index.date < price_date]["Close"]
            prev_close = float(before.iloc[-1]) if not before.empty else None
            out.append({"code": code, "name": name_of(code), "price": round(price, 1),
                        "prev_close": round(prev_close, 1) if prev_close else None,
                        "change": round(price - prev_close, 1) if prev_close else None,
                        "change_pct": round((price / prev_close - 1) * 100, 2) if prev_close else None,
                        "volume": volume, "time": pd.Timestamp(ts).isoformat(),
                        "date": price_date.isoformat(), "source": "yahoo"})
        except Exception as e:  # 1銘柄の失敗で全体を止めない
            log.warning("quote %s failed: %s", code, e)
            out.append({"code": code, "name": name_of(code), "error": str(e)})
    return out


# ---------------------------------------------------------------- 銘柄名
def _listing_names() -> dict[str, str]:
    """全銘柄ジョブが保存した JPX 上場銘柄一覧（和名）を読む。"""
    def load():
        import json
        from ..config import DATA_DIR
        try:
            items = json.loads((DATA_DIR / "listings.json").read_text(encoding="utf-8"))["items"]
            return {i["code"]: i["name"] for i in items}
        except Exception:
            return {}
    return cache.get_or_set("listing_names", 3600, load)


def name_of(code: str) -> str:
    """和名。既定の監視銘柄 → JPX 一覧 → Yahoo（英名）の順に探す。"""
    if code in DEFAULT_WATCHLIST:
        return DEFAULT_WATCHLIST[code]
    jp = _listing_names().get(code)
    if jp:
        return jp
    if settings.is_demo:
        return f"銘柄{code}"
    try:
        return cache.get_or_set(f"name:{code}", 86400,
                                lambda: _yf().Ticker(symbol(code)).info.get("longName") or code)
    except Exception:
        return code


# ---------------------------------------------------------------- 決算
_ROW_ALIASES = {
    "net_income": ["Net Income Common Stockholders", "Net Income",
                   "Net Income Continuous Operations"],
    "revenue": ["Total Revenue", "Operating Revenue"],
    "operating_income": ["Operating Income", "Total Operating Income As Reported"],
    "equity": ["Stockholders Equity", "Common Stock Equity"],
    "total_assets": ["Total Assets"],
    "shares": ["Ordinary Shares Number", "Share Issued"],
    "treasury": ["Treasury Shares Number"],
}


def _row(df: pd.DataFrame, key: str, col: int = 0):
    if df is None or df.empty or col >= df.shape[1]:
        return None
    for name in _ROW_ALIASES[key]:
        if name in df.index:
            v = df.loc[name].iloc[col]
            if pd.notna(v):
                return float(v)
    return None


def financials(code: str) -> dict:
    """最新決算ベースの生データ。

    四半期決算が4期そろっていれば直近12か月（TTM）の純利益・売上を使い、
    貸借対照表は直近四半期末の値を使う。そろわない場合は通期決算。
    """
    if settings.is_demo:
        return demo.financials(code)
    return cache.get_or_set(f"fin:{code}", 6 * 3600, lambda: _fetch_financials(code))


def _fetch_financials(code: str, with_info: bool = True) -> dict:
    t = _yf().Ticker(symbol(code))
    q_is, q_bs = t.quarterly_income_stmt, t.quarterly_balance_sheet
    # 通期決算は四半期データが足りないときだけ取得（全銘柄取得時のアクセス数を抑える）
    a_is = a_bs = None
    info = {}
    if with_info:
        try:
            info = t.info or {}
        except Exception as e:
            log.info("info %s failed: %s", code, e)

    def ttm(key):
        if q_is is None or q_is.shape[1] < 4:
            return None
        vals = [_row(q_is, key, i) for i in range(4)]
        return sum(vals) if all(v is not None for v in vals) else None

    ni, rev, op = ttm("net_income"), ttm("revenue"), ttm("operating_income")
    basis = "TTM(直近4四半期)"
    if ni is None:
        a_is = t.income_stmt
        ni, rev, op = _row(a_is, "net_income"), _row(a_is, "revenue"), _row(a_is, "operating_income")
        basis = "通期"

    # Yahoo の四半期データは抜けや累計値が混じることがあるため、
    # Yahoo 自身の直近12か月純利益（netIncomeToCommon）と照合し、大きく違えばそちらを使う
    ref = info.get("netIncomeToCommon")
    check = None
    if ref and ni is not None and not _consistent(ni, ref):
        check = f"{basis}の純利益 {ni:,.0f} が Yahoo集計値 {ref:,.0f} と大きく異なるため補正"
        log.warning("%s: %s", code, check)
        if basis != "通期":
            a_is = t.income_stmt
            a_ni = _row(a_is, "net_income")
            if a_ni is not None and _consistent(a_ni, ref):
                ni, rev, op, basis = a_ni, _row(a_is, "revenue"), _row(a_is, "operating_income"), "通期"
        if not _consistent(ni, ref):
            ni, basis = ref, "Yahoo集計値(直近12か月)"
            rev = info.get("totalRevenue") or rev
    elif ni is None and ref:
        ni, basis = ref, "Yahoo集計値(直近12か月)"

    if q_bs is not None and not q_bs.empty:
        bs = q_bs
    else:
        bs = a_bs = t.balance_sheet
    period_end = str(bs.columns[0].date()) if bs is not None and not bs.empty else None
    equity, assets = _row(bs, "equity"), _row(bs, "total_assets")
    # 前年同期末（四半期なら4期前、通期なら前期）で平均を取る
    prev_col = 4 if bs is q_bs else 1
    equity_prev, assets_prev = _row(bs, "equity", prev_col), _row(bs, "total_assets", prev_col)

    # "Ordinary Shares Number" は自己株式控除後。"Share Issued" しかない場合は自己株式を引く
    shares = _row(bs, "shares")
    if shares and bs is not None and "Ordinary Shares Number" not in bs.index:
        shares -= _row(bs, "treasury") or 0
    # 株式分割の後は、直近決算の株数が分割前のまま残っている。
    # Yahoo の現在の発行済株式数と1.5倍以上ずれていれば分割とみなし、現在の株数を使う
    cur = info.get("sharesOutstanding")
    if cur and shares and not (1 / 1.5 <= cur / shares <= 1.5):
        msg = f"株数 {shares:,.0f} → {cur:,.0f}（株式分割を反映）"
        log.info("%s: %s", code, msg)
        check = f"{check} / {msg}" if check else msg
        shares = cur
    shares = shares or cur
    return {"period_end": period_end, "basis": basis, "net_income": ni, "revenue": rev,
            "operating_income": op, "equity": equity, "equity_prev": equity_prev,
            "total_assets": assets, "total_assets_prev": assets_prev, "shares": shares,
            "dividend_per_share": info.get("dividendRate") or info.get("trailingAnnualDividendRate"),
            "sector": info.get("sector"), "name_en": info.get("longName") or info.get("shortName"),
            "check": check, "source": "yahoo"}


def _consistent(a: float, b: float) -> bool:
    """符号が同じで、比が 0.5〜2 倍の範囲なら整合とみなす。"""
    if a == 0 or b == 0:
        return a == b
    return (a > 0) == (b > 0) and 0.5 <= a / b <= 2


def debug_financials(code: str) -> dict:
    """指標がおかしいときの確認用：Yahoo から取得した元データをそのまま返す。"""
    t = _yf().Ticker(symbol(code))

    def table(df, keys):
        if df is None or df.empty:
            return {}
        out = {}
        for k in keys:
            for name in _ROW_ALIASES[k]:
                if name in df.index:
                    out[f"{k} ({name})"] = {str(c.date()): (None if pd.isna(v) else float(v))
                                            for c, v in df.loc[name].items()}
        return out

    info = {}
    try:
        info = t.info or {}
    except Exception as e:
        info = {"error": str(e)}
    keys = ("financialCurrency", "currency", "trailingEps", "forwardEps", "netIncomeToCommon",
            "sharesOutstanding", "bookValue", "trailingPE", "priceToBook", "returnOnEquity",
            "returnOnAssets", "dividendRate", "totalRevenue", "regularMarketPrice")
    return {
        "code": code,
        "quarterly_income": table(t.quarterly_income_stmt, ("net_income", "revenue", "operating_income")),
        "annual_income": table(t.income_stmt, ("net_income", "revenue")),
        "quarterly_balance": table(t.quarterly_balance_sheet, ("equity", "total_assets", "shares", "treasury")),
        "yahoo_info": {k: info.get(k) for k in keys},
        "used_by_tool": _fetch_financials(code),
    }
