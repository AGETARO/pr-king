import os

os.environ["DATA_MODE"] = "demo"
os.environ["UNIVERSE_AUTO"] = "false"

import pandas as pd

from backend.providers import jpx


def _frame(rows):
    return [pd.DataFrame(rows, dtype=str)]


def test_parse_listings_filters_segments():
    rows = [
        ["日付", "コード", "銘柄名", "市場・商品区分", "33業種コード", "33業種区分", "17業種コード"],
        ["20261031", "1301", "極洋", "プライム（内国株式）", "50", "水産・農林業", "1"],
        ["20261031", "1332", "ニッスイ", "スタンダード（内国株式）", "50", "水産・農林業", "1"],
        ["20261031", "130A", "Veritas In Silico", "グロース（内国株式）", "9050", "サービス業", "10"],
        ["20261031", "1305", "iFreeETF TOPIX", "ETF・ETN", "-", "-", "-"],
        ["20261031", "9999", "外国会社", "プライム（外国株式）", "50", "水産・農林業", "1"],
    ]
    out = jpx.parse_listings(_frame(rows))
    assert [(r["code"], r["market"]) for r in out] == [("1301", "prime"), ("1332", "standard"), ("130A", "growth")]
    assert out[0]["sector"] == "水産・農林業"


def test_parse_margin_two_row_header():
    rows = [
        ["銘柄別信用取引週末残高", None, None, None, None, None, None, None],
        ["コード", "銘柄名", "売残高", None, None, "買残高", None, None],
        [None, None, "合計", "一般信用", "制度信用", "合計", "一般信用", "制度信用"],
        ["7203", "トヨタ自動車", "1,200,000", "200,000", "1,000,000", "3,600,000", "600,000", "3,000,000"],
        ["130A", "Veritas", "0", "0", "0", "50,000", "0", "50,000"],
    ]
    m = jpx.parse_margin(_frame(rows))
    assert m["7203"] == {"sell": 1200000, "buy": 3600000, "ratio": 3.0}
    assert m["130A"]["ratio"] is None


def test_find_margin_link():
    html = '<a href="/markets/x/tvdiv-att/syumatsu2026112700.xls">11/27</a><a href="/old.xls">old</a>'
    assert jpx.find_margin_file_url(html, "https://www.jpx.co.jp/a/b.html") == \
        "https://www.jpx.co.jp/markets/x/tvdiv-att/syumatsu2026112700.xls"


def test_universe_job_demo(tmp_path, monkeypatch):
    from backend import universe
    monkeypatch.setattr(universe, "UNIVERSE_FILE", tmp_path / "u.json")
    monkeypatch.setattr(universe, "FUND_CACHE_FILE", tmp_path / "f.json")
    monkeypatch.setattr(universe, "LISTING_FILE", tmp_path / "l.json")
    job = universe.UniverseJob()
    job._run(("listings", "prices", "margin", "fundamentals"))
    assert job.status["state"] == "done", job.status
    snap = job.snapshot("growth")
    assert snap["counts"]["prime"] == 150 and len(snap["rows"]) == 50
    r = snap["rows"][0]
    for k in ("tech", "fund", "rsi", "pctb", "per", "pbr", "roe", "roa", "eps", "bps", "dy", "mbuy", "msell", "mratio"):
        assert k in r, k
    assert not any(k.startswith("_") for k in r)


def test_find_listing_link():
    html = """<a href="/english/x.html">English</a>
      <a class="x" href="/markets/statistics-equities/misc/nlsgeu000006gevo-att/data_j.xls"><img alt="xls">東証上場銘柄一覧</a>
      <a href="/other.pdf">pdf</a>"""
    assert jpx.find_listing_file_url(html, "https://www.jpx.co.jp/markets/statistics-equities/misc/01.html") == \
        "https://www.jpx.co.jp/markets/statistics-equities/misc/nlsgeu000006gevo-att/data_j.xls"
