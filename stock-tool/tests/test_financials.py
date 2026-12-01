import os

os.environ["DATA_MODE"] = "live"
os.environ["UNIVERSE_AUTO"] = "false"

import pandas as pd

from backend.providers import market


def _stmt(rows: dict, dates):
    cols = pd.to_datetime(dates)
    return pd.DataFrame({k: v for k, v in rows.items()}, index=cols).T


Q = ["2026-09-30", "2026-06-30", "2026-03-31", "2025-12-31", "2025-09-30"]


class FakeTicker:
    def __init__(self, q_ni, a_ni, ref):
        self.quarterly_income_stmt = _stmt({"Net Income Common Stockholders": q_ni, "Total Revenue": [1e12] * 5}, Q)
        self.income_stmt = _stmt({"Net Income Common Stockholders": a_ni, "Total Revenue": [4e12, 4e12]},
                                 ["2026-03-31", "2025-03-31"])
        self.quarterly_balance_sheet = _stmt({"Stockholders Equity": [8e12] * 5, "Total Assets": [3e13] * 5,
                                              "Ordinary Shares Number": [6e9] * 5}, Q)
        self.balance_sheet = None
        self.info = {"netIncomeToCommon": ref, "sharesOutstanding": 6e9, "longName": "Sony Group Corporation"}


def run(monkeypatch, t):
    class YF:
        def Ticker(self, sym):
            return t
    monkeypatch.setattr(market, "_yf", lambda: YF())
    return market._fetch_financials("6758")


def test_normal_ttm(monkeypatch):
    f = run(monkeypatch, FakeTicker([3e11, 2.5e11, 2e11, 3e11, 1e11], [1.1e12, 9e11], 1.05e12))
    assert f["basis"] == "TTM(直近4四半期)" and f["net_income"] == 1.05e12 and f["check"] is None


def test_bad_quarter_falls_back_to_annual(monkeypatch):
    # 1四半期だけ大きなマイナス（特殊要因・データ誤り）→ TTM が赤字になってしまうケース
    f = run(monkeypatch, FakeTicker([3e11, -2e12, 2e11, 3e11, 1e11], [1.1e12, 9e11], 1.0e12))
    assert f["basis"] == "通期" and f["net_income"] == 1.1e12 and f["check"]


def test_falls_back_to_yahoo_total(monkeypatch):
    f = run(monkeypatch, FakeTicker([3e11, -2e12, 2e11, 3e11, 1e11], [-5e11, 9e11], 1.0e12))
    assert f["basis"].startswith("Yahoo集計値") and f["net_income"] == 1.0e12


def test_stock_split_uses_current_shares(monkeypatch):
    t = FakeTicker([3e11, 2.5e11, 2e11, 3e11, 1e11], [1.1e12, 9e11], 1.05e12)
    t.info["sharesOutstanding"] = 2.4e10  # 1:4 分割後
    f = run(monkeypatch, t)
    assert f["shares"] == 2.4e10 and "分割" in f["check"]
