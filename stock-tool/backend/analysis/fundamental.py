"""ファンダメンタル指標の計算。

決算データ（プロバイダーが最新決算から取得した生の数値）と現在株価から、
ROE / ROA / PER / PBR / EPS / BPS などを自前で計算する。
"""
from __future__ import annotations


def _div(a, b):
    if a is None or b in (None, 0):
        return None
    return a / b


def _r(v, nd=2):
    return None if v is None else round(v, nd)


def compute_metrics(fin: dict, price: float | None) -> dict:
    """fin の想定キー:
    period_end, net_income, equity, equity_prev, total_assets, total_assets_prev,
    revenue, operating_income, shares, dividend_per_share
    """
    ni = fin.get("net_income")
    shares = fin.get("shares")
    eq, eq_prev = fin.get("equity"), fin.get("equity_prev")
    ta, ta_prev = fin.get("total_assets"), fin.get("total_assets_prev")
    # 期首・期末の平均を使う（前期データがなければ期末値）
    avg_eq = (eq + eq_prev) / 2 if eq and eq_prev else eq
    avg_ta = (ta + ta_prev) / 2 if ta and ta_prev else ta

    eps = _div(ni, shares)
    bps = _div(eq, shares)
    roe = _div(ni, avg_eq)
    roa = _div(ni, avg_ta)
    per = _div(price, eps) if eps and eps > 0 else None
    pbr = _div(price, bps) if bps and bps > 0 else None
    dps = fin.get("dividend_per_share")
    return {
        "period_end": fin.get("period_end"),
        "price": _r(price, 1),
        "eps": _r(eps),
        "bps": _r(bps),
        "roe": _r(roe * 100 if roe is not None else None),        # %
        "roa": _r(roa * 100 if roa is not None else None),        # %
        "per": _r(per),
        "pbr": _r(pbr),
        "dividend_yield": _r(_div(dps, price) * 100 if dps and price else None),  # %
        "equity_ratio": _r(_div(eq, ta) * 100 if eq and ta else None),           # 自己資本比率 %
        "operating_margin": _r(_div(fin.get("operating_income"), fin.get("revenue")) * 100
                               if fin.get("operating_income") is not None and fin.get("revenue") else None),
        "market_cap": _r(price * shares if price and shares else None, 0),
        "net_income": ni,
        "revenue": fin.get("revenue"),
        "source": fin.get("source"),
    }


def fundamental_score(m: dict) -> dict:
    """割安性・収益性・財務健全性から -100〜+100 のスコアを付ける（参考値）。"""
    score, signals = 0, []

    def add(points: int, text: str):
        nonlocal score
        score += points
        signals.append({"points": points, "text": text})

    per, pbr, roe, roa = m.get("per"), m.get("pbr"), m.get("roe"), m.get("roa")
    if per is not None:
        if per < 10:
            add(20, f"PER {per:.1f}倍：割安")
        elif per < 15:
            add(10, f"PER {per:.1f}倍：やや割安")
        elif per > 40:
            add(-20, f"PER {per:.1f}倍：割高")
        elif per > 25:
            add(-10, f"PER {per:.1f}倍：やや割高")
    elif m.get("eps") is not None and m["eps"] <= 0:
        add(-20, "赤字（EPS ≤ 0）")
    if pbr is not None:
        if pbr < 1:
            add(15, f"PBR {pbr:.2f}倍：解散価値割れ")
        elif pbr > 5:
            add(-10, f"PBR {pbr:.2f}倍：資産に対し割高")
    if roe is not None:
        if roe >= 15:
            add(20, f"ROE {roe:.1f}%：高収益")
        elif roe >= 8:
            add(10, f"ROE {roe:.1f}%：良好")
        elif roe < 3:
            add(-15, f"ROE {roe:.1f}%：低収益")
    if roa is not None and roa >= 7:
        add(5, f"ROA {roa:.1f}%：資産効率が高い")
    eqr = m.get("equity_ratio")
    if eqr is not None and eqr < 20 and not m.get("is_financial"):
        add(-10, f"自己資本比率 {eqr:.1f}%：財務レバレッジ高")
    dy = m.get("dividend_yield")
    if dy is not None and dy >= 3.5:
        add(5, f"配当利回り {dy:.2f}%：高配当")
    return {"score": max(-100, min(100, score)), "signals": signals}
