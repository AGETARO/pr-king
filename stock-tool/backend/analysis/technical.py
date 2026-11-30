"""テクニカル指標の計算。入力は Open/High/Low/Close/Volume 列を持つ日足 DataFrame。"""
from __future__ import annotations

import math

import numpy as np
import pandas as pd


def sma(s: pd.Series, n: int) -> pd.Series:
    return s.rolling(n).mean()


def ema(s: pd.Series, n: int) -> pd.Series:
    return s.ewm(span=n, adjust=False).mean()


def rsi(close: pd.Series, n: int = 14) -> pd.Series:
    """Wilder の RSI。"""
    delta = close.diff()
    gain = delta.clip(lower=0).ewm(alpha=1 / n, adjust=False, min_periods=n).mean()
    loss = (-delta.clip(upper=0)).ewm(alpha=1 / n, adjust=False, min_periods=n).mean()
    rs = gain / loss.replace(0, np.nan)
    out = 100 - 100 / (1 + rs)
    return out.where(loss != 0, 100.0).where(gain.notna())


def macd(close: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9) -> pd.DataFrame:
    line = ema(close, fast) - ema(close, slow)
    sig = ema(line, signal)
    return pd.DataFrame({"macd": line, "signal": sig, "hist": line - sig})


def bollinger(close: pd.Series, n: int = 20, k: float = 2.0) -> pd.DataFrame:
    mid = sma(close, n)
    sd = close.rolling(n).std(ddof=0)
    upper, lower = mid + k * sd, mid - k * sd
    width = upper - lower
    pct_b = (close - lower) / width.replace(0, np.nan)
    return pd.DataFrame({"mid": mid, "upper": upper, "lower": lower, "pct_b": pct_b,
                         "bandwidth": width / mid})


def stochastic(df: pd.DataFrame, n: int = 14, d: int = 3) -> pd.DataFrame:
    low_n, high_n = df["Low"].rolling(n).min(), df["High"].rolling(n).max()
    k = 100 * (df["Close"] - low_n) / (high_n - low_n).replace(0, np.nan)
    return pd.DataFrame({"k": k, "d": k.rolling(d).mean()})


def compute_all(df: pd.DataFrame, bb_period: int = 20, bb_sigma: float = 2.0) -> pd.DataFrame:
    """チャート表示・判定に使う指標をまとめて付与した DataFrame を返す。"""
    out = df.copy()
    c = out["Close"]
    out["sma5"], out["sma25"], out["sma75"] = sma(c, 5), sma(c, 25), sma(c, 75)
    out["rsi14"] = rsi(c, 14)
    out = out.join(macd(c))
    bb = bollinger(c, bb_period, bb_sigma).add_prefix("bb_")
    out = out.join(bb)
    out = out.join(stochastic(out).add_prefix("stoch_"))
    out["vol_ma20"] = sma(out["Volume"], 20)
    return out


def _f(v) -> float | None:
    try:
        v = float(v)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(v) or math.isinf(v) else v


def technical_score(ind: pd.DataFrame) -> dict:
    """直近の指標から買い/売りスコア（-100〜+100）と根拠を算出する。

    プラスが買い寄り、マイナスが売り寄り。単純な加点方式で、投資判断の参考値。
    """
    if len(ind) < 30:
        return {"score": 0, "signals": [], "latest": {}}
    last, prev = ind.iloc[-1], ind.iloc[-2]
    score, signals = 0, []

    def add(points: int, text: str, key: str):
        nonlocal score
        score += points
        signals.append({"points": points, "text": text, "key": key})

    r = _f(last["rsi14"])
    if r is not None:
        if r <= 30:
            add(20, f"RSI {r:.0f}：売られすぎ", "rsi_low")
        elif r >= 70:
            add(-20, f"RSI {r:.0f}：買われすぎ", "rsi_high")

    pb = _f(last["bb_pct_b"])
    if pb is not None:
        if pb <= 0.05:
            add(15, "ボリンジャー -2σ 付近（反発候補）", "bb_low")
        elif pb >= 0.95:
            add(-15, "ボリンジャー +2σ 付近（過熱）", "bb_high")

    if _f(prev["macd"]) is not None and _f(last["macd"]) is not None:
        if prev["macd"] <= prev["signal"] and last["macd"] > last["signal"]:
            add(20, "MACD ゴールデンクロス", "macd_gc")
        elif prev["macd"] >= prev["signal"] and last["macd"] < last["signal"]:
            add(-20, "MACD デッドクロス", "macd_dc")

    s5, s25, ps5, ps25 = (_f(last["sma5"]), _f(last["sma25"]), _f(prev["sma5"]), _f(prev["sma25"]))
    if None not in (s5, s25, ps5, ps25):
        if ps5 <= ps25 and s5 > s25:
            add(15, "5日線が25日線を上抜け（GC）", "ma_gc")
        elif ps5 >= ps25 and s5 < s25:
            add(-15, "5日線が25日線を下抜け（DC）", "ma_dc")

    s75 = _f(last["sma75"])
    if s25 is not None and s75 is not None:
        if last["Close"] > s25 > s75:
            add(10, "上昇トレンド（終値 > 25日線 > 75日線）", "uptrend")
        elif last["Close"] < s25 < s75:
            add(-10, "下降トレンド（終値 < 25日線 < 75日線）", "downtrend")

    k, d = _f(last["stoch_k"]), _f(last["stoch_d"])
    if k is not None and d is not None:
        if k < 20 and k > d:
            add(10, "ストキャスティクス 低位で上向き", "stoch_up")
        elif k > 80 and k < d:
            add(-10, "ストキャスティクス 高位で下向き", "stoch_down")

    vm = _f(last["vol_ma20"])
    if vm and last["Volume"] > vm * 2:
        direction = 1 if last["Close"] >= prev["Close"] else -1
        add(5 * direction, f"出来高急増（20日平均の{last['Volume'] / vm:.1f}倍）", "vol_spike")

    latest = {k: _f(last[k]) for k in ("Close", "rsi14", "macd", "signal", "bb_upper", "bb_mid",
                                         "bb_lower", "bb_pct_b", "sma5", "sma25", "sma75")}
    return {"score": max(-100, min(100, score)), "signals": signals, "latest": latest}


def bollinger_alert(ind: pd.DataFrame, threshold: float = 0.9) -> dict | None:
    """%b が閾値を超えて上限/下限バンドに近づいた（または突破した）場合に通知情報を返す。"""
    if ind.empty:
        return None
    last = ind.iloc[-1]
    pb = _f(last.get("bb_pct_b"))
    if pb is None:
        return None
    base = {"pct_b": round(pb, 3), "close": _f(last["Close"]),
            "upper": round(_f(last["bb_upper"]), 1), "lower": round(_f(last["bb_lower"]), 1)}
    if pb >= 1:
        return {**base, "level": "break_upper", "message": "+2σを上抜け"}
    if pb >= threshold:
        return {**base, "level": "near_upper", "message": "+2σに接近"}
    if pb <= 0:
        return {**base, "level": "break_lower", "message": "-2σを下抜け"}
    if pb <= 1 - threshold:
        return {**base, "level": "near_lower", "message": "-2σに接近"}
    return None
