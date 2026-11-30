"""信用取引残高（信用買残・信用売残・信用倍率）の取得。

信用残は取引所（JPX）が毎週集計・公表する「銘柄別信用取引週末残高」で、
Yahoo!ファイナンスの信用残ページに週次の推移が掲載されている。
ページ構造は予告なく変わるため、表のセルを「日付・数値」のパターンで拾う
ゆるい解析にしている。取得できない場合は error を返す。
"""
from __future__ import annotations

import logging
import re

import httpx
from bs4 import BeautifulSoup

from ..config import settings
from . import demo
from .cache import cache

log = logging.getLogger(__name__)

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/130.0 Safari/537.36",
      "Accept-Language": "ja,en;q=0.8"}
YAHOO_MARGIN_URL = "https://finance.yahoo.co.jp/quote/{code}.T/margin"

_DATE = re.compile(r"(20\d{2})[/年.-](\d{1,2})[/月.-](\d{1,2})")
_NUM = re.compile(r"^[+-]?[\d,]+(?:\.\d+)?$")


def _to_num(s: str):
    s = s.replace(",", "").replace("株", "").replace("倍", "").strip()
    try:
        return float(s)
    except ValueError:
        return None


def parse_margin_table(html: str) -> list[dict]:
    """信用残推移の表を解析する。

    想定する列の並び（Yahoo!ファイナンス）: 日付 / 売残 / 前週比 / 買残 / 前週比 / 信用倍率
    ヘッダーの文言から列位置を決め、見つからなければ上記の並びを仮定する。
    """
    soup = BeautifulSoup(html, "html.parser")
    rows: list[dict] = []
    for table in soup.find_all("table"):
        header = [th.get_text(strip=True) for th in table.find_all("th")]
        htxt = "".join(header)
        if "買残" not in htxt and "売残" not in htxt:
            continue
        idx = {"sell": 1, "buy": 3, "ratio": 5}
        cols = [h for h in header if h and not _DATE.search(h)]
        for key, label in (("sell", "売残"), ("buy", "買残"), ("ratio", "倍率")):
            for i, h in enumerate(cols):
                if label in h and "前週" not in h:
                    idx[key] = i
                    break
        for tr in table.find_all("tr"):
            cells = [c.get_text(strip=True) for c in tr.find_all(["th", "td"])]
            if not cells:
                continue
            m = _DATE.search(cells[0])
            if not m:
                continue
            nums = [_to_num(c) for c in cells]

            def at(i):
                return nums[i] if i < len(nums) else None

            buy, sell, ratio = at(idx["buy"]), at(idx["sell"]), at(idx["ratio"])
            if buy is None and sell is None:
                continue
            if ratio is None and buy and sell:
                ratio = round(buy / sell, 2)
            rows.append({"date": f"{m[1]}-{int(m[2]):02d}-{int(m[3]):02d}",
                         "buy": int(buy) if buy is not None else None,
                         "sell": int(sell) if sell is not None else None, "ratio": ratio})
        if rows:
            break
    rows.sort(key=lambda r: r["date"])
    return rows


def _fetch(code: str) -> dict:
    url = YAHOO_MARGIN_URL.format(code=code)
    r = httpx.get(url, headers=UA, timeout=15, follow_redirects=True)
    r.raise_for_status()
    hist = parse_margin_table(r.text)
    if not hist:
        raise RuntimeError("信用残の表が見つかりませんでした（ページ構造が変わった可能性）")
    latest = hist[-1]
    prev = hist[-2] if len(hist) > 1 else {}

    def diff(k):
        return latest[k] - prev[k] if prev.get(k) is not None and latest.get(k) is not None else None

    return {"code": code, **latest, "buy_change": diff("buy"), "sell_change": diff("sell"),
            "history": hist, "source": "Yahoo!ファイナンス（JPX週末残高）", "url": url}


def margin(code: str) -> dict:
    if settings.is_demo:
        return demo.margin(code)
    try:
        # 信用残は週1回更新なので半日キャッシュ
        return cache.get_or_set(f"margin:{code}", 12 * 3600, lambda: _fetch(code))
    except Exception as e:
        log.warning("margin %s failed: %s", code, e)
        return {"code": code, "error": str(e)}
