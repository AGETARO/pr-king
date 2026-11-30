"""テクニカル＋ファンダメンタルを合算して、買い・売り候補を選ぶ。"""
from __future__ import annotations

import logging
from concurrent.futures import ThreadPoolExecutor

from ..config import settings
from ..providers import margin as margin_p
from ..providers import market
from . import fundamental, technical

log = logging.getLogger(__name__)

# 総合スコア = テクニカル × 0.6 + ファンダメンタル × 0.4
TECH_WEIGHT, FUND_WEIGHT = 0.6, 0.4
BUY_THRESHOLD, SELL_THRESHOLD = 20, -20


def analyze(code: str, price: float | None = None) -> dict:
    df = market.daily_history(code)
    ind = technical.compute_all(df, settings.bb_period, settings.bb_sigma)
    tech = technical.technical_score(ind)
    price = price or float(df["Close"].iloc[-1])

    fin_raw, metrics, fund = {}, {}, {"score": 0, "signals": []}
    try:
        fin_raw = market.financials(code)
        metrics = fundamental.compute_metrics(fin_raw, price)
        metrics["is_financial"] = (fin_raw.get("sector") == "Financial Services")
        metrics["basis"] = fin_raw.get("basis")
        fund = fundamental.fundamental_score(metrics)
    except Exception as e:
        log.warning("financials %s failed: %s", code, e)
        metrics = {"error": str(e)}

    total = round(tech["score"] * TECH_WEIGHT + fund["score"] * FUND_WEIGHT, 1)
    verdict = "buy" if total >= BUY_THRESHOLD else "sell" if total <= SELL_THRESHOLD else "hold"
    return {"code": code, "name": market.name_of(code), "name_en": fin_raw.get("name_en"), "price": price,
            "total_score": total, "verdict": verdict, "technical": tech, "fundamental": fund,
            "metrics": metrics,
            "bollinger_alert": technical.bollinger_alert(ind, settings.bb_alert_threshold)}


def screen(codes: list[str], quotes: dict[str, dict] | None = None) -> dict:
    quotes = quotes or {}

    def one(code):
        try:
            return analyze(code, (quotes.get(code) or {}).get("price"))
        except Exception as e:
            log.warning("analyze %s failed: %s", code, e)
            return {"code": code, "name": market.name_of(code), "error": str(e)}

    with ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(one, codes))
    ok = [r for r in results if "error" not in r]
    return {
        "results": results,
        "buy_candidates": sorted([r for r in ok if r["verdict"] == "buy"],
                                 key=lambda r: -r["total_score"]),
        "sell_candidates": sorted([r for r in ok if r["verdict"] == "sell"],
                                  key=lambda r: r["total_score"]),
        "bollinger_alerts": [{"code": r["code"], "name": r["name"], **r["bollinger_alert"]}
                             for r in ok if r.get("bollinger_alert")],
    }


def margins(codes: list[str]) -> list[dict]:
    with ThreadPoolExecutor(max_workers=4) as ex:
        return list(ex.map(margin_p.margin, codes))
