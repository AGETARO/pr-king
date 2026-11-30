import os

os.environ["DATA_MODE"] = "demo"
os.environ["UNIVERSE_AUTO"] = "false"

import numpy as np
import pandas as pd
import pytest

from backend.analysis import fundamental, technical
from backend.providers.margin import parse_margin_table
from backend.trading.broker import Order, PaperBroker


def _df(close):
    close = np.asarray(close, dtype=float)
    return pd.DataFrame({"Open": close, "High": close + 1, "Low": close - 1, "Close": close,
                         "Volume": 1000}, index=pd.bdate_range("2026-01-01", periods=len(close)))


def test_rsi_extremes():
    assert technical.rsi(pd.Series(np.arange(1, 40, dtype=float))).iloc[-1] == pytest.approx(100)
    assert technical.rsi(pd.Series(np.arange(40, 1, -1, dtype=float))).iloc[-1] == pytest.approx(0)


def test_bollinger_alert_levels():
    up = technical.compute_all(_df([100] * 30 + [100 + i * 3 for i in range(1, 6)]))
    assert technical.bollinger_alert(up)["level"] in ("near_upper", "break_upper")
    down = technical.compute_all(_df([100] * 30 + [100 - i * 3 for i in range(1, 6)]))
    assert technical.bollinger_alert(down)["level"] in ("near_lower", "break_lower")
    flat = technical.compute_all(_df([100, 101] * 20))
    assert technical.bollinger_alert(flat) is None


def test_fundamental_metrics():
    fin = {"net_income": 100e8, "equity": 1000e8, "equity_prev": 900e8, "total_assets": 2000e8,
           "shares": 1e8, "revenue": 1000e8, "operating_income": 150e8, "dividend_per_share": 30}
    m = fundamental.compute_metrics(fin, 1500)
    assert m["eps"] == 100 and m["bps"] == 1000
    assert m["per"] == 15 and m["pbr"] == 1.5
    assert m["roe"] == pytest.approx(100 / 950 * 100, abs=0.01)  # 期首期末平均
    assert m["roa"] == 5.0 and m["dividend_yield"] == 2.0 and m["equity_ratio"] == 50.0


def test_parse_margin_table():
    html = """<table><tr><th>日付</th><th>売残</th><th>前週比</th><th>買残</th><th>前週比</th><th>信用倍率</th></tr>
    <tr><td>2026/11/20</td><td>1,000,000</td><td>+0</td><td>3,000,000</td><td>+0</td><td>3.00</td></tr>
    <tr><td>2026/11/27</td><td>1,200,000</td><td>+200,000</td><td>2,400,000</td><td>-600,000</td><td>2.00</td></tr></table>"""
    rows = parse_margin_table(html)
    assert rows[-1] == {"date": "2026-11-27", "buy": 2400000, "sell": 1200000, "ratio": 2.0}


def test_paper_broker(tmp_path):
    b = PaperBroker(tmp_path / "acc.json")
    assert b.place_order(Order("7203", "buy", 100), 3000).status == "filled"
    assert b.account()["cash"] == 3_000_000 - 300_000
    assert b.place_order(Order("7203", "sell", 200), 3100).status == "rejected"
    assert b.place_order(Order("7203", "sell", 100), 3100).status == "filled"
    assert b.account()["positions"] == {}
    with pytest.raises(ValueError):
        b.place_order(Order("7203", "buy", 50), 3000)


def test_api_demo():
    from fastapi.testclient import TestClient
    from backend.main import app
    with TestClient(app) as c:
        s = c.get("/api/screen").json()
        assert len(s["results"]) >= 1 and "bollinger_alerts" in s
        assert c.get("/api/stock/7203/chart").status_code == 200
        assert c.get("/api/news").json()["items"]
