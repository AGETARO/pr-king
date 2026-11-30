"""JPX（日本取引所グループ）が公開しているファイルの取得。

- 東証上場銘柄一覧（Excel・月次更新）: 銘柄コード・銘柄名・市場区分・業種
- 銘柄別信用取引週末残高（週次更新）: 信用買残・信用売残

どちらも JPX サイトの構成変更で URL が変わることがあるため、.env で差し替えられる。
ファイルの列はヘッダーの文言から探すので、列の並びが多少変わっても読める。
"""
from __future__ import annotations

import io
import logging
import os
import re
from urllib.parse import urljoin

import httpx
import pandas as pd

from .margin import UA

log = logging.getLogger(__name__)

# 一覧ページからダウンロードリンクを探す（ファイルの URL は JPX 側で変わることがあるため）
LISTING_PAGE_URL = os.getenv(
    "JPX_LISTING_PAGE_URL", "https://www.jpx.co.jp/markets/statistics-equities/misc/01.html")
LISTING_URL = os.getenv("JPX_LISTING_URL", "")  # 指定するとページを見ずにこのファイルを使う
MARGIN_PAGE_URL = os.getenv(
    "JPX_MARGIN_PAGE_URL", "https://www.jpx.co.jp/markets/statistics-equities/margin/05.html")
MARGIN_INDEX_URL = "https://www.jpx.co.jp/markets/statistics-equities/margin/index.html"
MARGIN_FILE_URL = os.getenv("JPX_MARGIN_FILE_URL", "")  # 指定するとページ解析をせずこのファイルを使う

FILE_RE = r"\.(?:xlsx?|csv|zip)(?:\?[^\"']*)?$"

SEGMENTS = {"prime": "プライム", "standard": "スタンダード", "growth": "グロース"}


def _get(url: str) -> bytes:
    r = httpx.get(url, headers=UA, timeout=60, follow_redirects=True)
    r.raise_for_status()
    return r.content


def _read_table(content: bytes, url: str) -> list[pd.DataFrame]:
    """xls / xlsx / csv をヘッダーなしの DataFrame（シートごと）として読む。"""
    low = url.lower().split("?")[0]
    if low.endswith(".csv"):
        for enc in ("cp932", "utf-8-sig"):
            try:
                return [pd.read_csv(io.BytesIO(content), header=None, dtype=str, encoding=enc)]
            except UnicodeDecodeError:
                continue
    engine = "xlrd" if low.endswith(".xls") else "openpyxl"
    sheets = pd.read_excel(io.BytesIO(content), header=None, dtype=str, sheet_name=None, engine=engine)
    return list(sheets.values())


def _clean(s) -> str:
    return re.sub(r"\s+", "", str(s)) if s is not None and str(s) != "nan" else ""


def _find_header(df: pd.DataFrame, must: str, limit: int = 30) -> int | None:
    for i in range(min(limit, len(df))):
        if any(must in _clean(v) for v in df.iloc[i].tolist()):
            return i
    return None


# ------------------------------------------------------------------ 上場銘柄一覧
def parse_listings(frames: list[pd.DataFrame]) -> list[dict]:
    for df in frames:
        h = _find_header(df, "銘柄名")
        if h is None:
            continue
        header = [_clean(v) for v in df.iloc[h].tolist()]

        def col(*keys):
            for k in keys:
                for i, name in enumerate(header):
                    if k in name:
                        return i
            return None

        c_code, c_name = col("コード"), col("銘柄名")
        c_mkt, c_sec = col("市場・商品区分", "市場区分", "市場"), col("33業種区分")
        out = []
        for row in df.iloc[h + 1:].itertuples(index=False):
            code = _clean(row[c_code]).removesuffix(".0")
            market = _clean(row[c_mkt])
            seg = next((k for k, v in SEGMENTS.items() if market.startswith(v)), None)
            # 内国株式のみ（外国株式・ETF・REIT・PRO Market は除外）
            if not seg or "内国" not in market or not re.fullmatch(r"[0-9A-Z]{4}", code):
                continue
            out.append({"code": code, "name": _clean(row[c_name]), "market": seg,
                        "sector": _clean(row[c_sec]) if c_sec is not None else ""})
        if out:
            return out
    raise RuntimeError("上場銘柄一覧の列（コード・銘柄名・市場区分）が見つかりません")


def page_links(html: str, base: str) -> list[tuple[str, str]]:
    """ページ内の <a> を (絶対URL, リンク文字列) で返す。"""
    out = []
    for m in re.finditer(r'<a\b[^>]*?href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, flags=re.I | re.S):
        text = re.sub(r"<[^>]+>", "", m[2])
        out.append((urljoin(base, m[1].strip()), _clean(text)))
    return out


def find_listing_file_url(html: str, base: str) -> str:
    files = [u for u, _ in page_links(html, base) if re.search(FILE_RE, u, re.I)]
    for u in files:                       # 日本語版ファイル（data_j.xls）を優先
        if "data_j" in u.lower():
            return u
    if files:
        return files[0]
    raise RuntimeError(f"上場銘柄一覧のダウンロードリンクが {base} に見つかりません")


def listings() -> list[dict]:
    url = LISTING_URL or find_listing_file_url(_get_text(LISTING_PAGE_URL), LISTING_PAGE_URL)
    log.info("JPX listing file: %s", url)
    return parse_listings(_read_table(_get(url), url))


def _get_text(url: str) -> str:
    raw = _get(url)
    for enc in ("utf-8", "cp932"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", "ignore")


# ------------------------------------------------------------------ 信用取引週末残高
def find_margin_file_url(html: str, base: str) -> str:
    """一覧ページから最新の Excel/CSV へのリンクを探す（ページ上部が最新の想定）。"""
    links = [u for u, _ in page_links(html, base) if re.search(FILE_RE, u, re.I)]
    if not links:
        raise RuntimeError(f"信用残ファイル（Excel/CSV）へのリンクが {base} に見つかりません")
    return links[0]


def _discover_margin_file() -> str:
    """銘柄別信用取引週末残高のファイルを探す。

    設定ページにファイルがなければ、信用取引の目次ページから「銘柄別」を含むリンクをたどる。
    """
    tried = []
    pages = [MARGIN_PAGE_URL]
    try:
        idx = _get_text(MARGIN_INDEX_URL)
        pages += [u for u, t in page_links(idx, MARGIN_INDEX_URL)
                  if "銘柄別" in t and u.endswith(".html") and u not in pages]
    except Exception as e:
        tried.append(f"{MARGIN_INDEX_URL}（{e}）")
    for page in pages[:6]:
        try:
            return find_margin_file_url(_get_text(page), page)
        except Exception as e:
            tried.append(f"{page}（{e}）")
    raise RuntimeError("信用残ファイルが見つかりません。JPXサイトでファイルのURLを確認し、"
                       ".env の JPX_MARGIN_FILE_URL に指定してください。確認したページ: " + " / ".join(tried))


def parse_margin(frames: list[pd.DataFrame]) -> dict[str, dict]:
    """銘柄コード → {sell, buy, ratio}。

    JPX のファイルは「売残高・買残高」それぞれに 合計/一般信用/制度信用 の小見出しが
    ある2段ヘッダーのことが多いので、見出し行とその下の行をつなげて列を判定し、
    「合計」を優先する。
    """
    for df in frames:
        h = _find_header(df, "コード")
        if h is None:
            continue
        rows = [[_clean(v) for v in df.iloc[i].tolist()] for i in range(h, min(h + 3, len(df)))]
        # 結合セルの見出しを右へ伝播させてから、上下の行を連結
        for r in rows:
            for i in range(1, len(r)):
                if not r[i] and r[i - 1] and r is rows[0]:
                    r[i] = r[i - 1]
        names = ["".join(r[i] for r in rows) for i in range(len(rows[0]))]

        def col(word):
            cands = [i for i, n in enumerate(names) if word in n and "前週" not in n and "比" not in n]
            total = [i for i in cands if "合計" in names[i]]
            return (total or cands or [None])[0]

        c_code = next(i for i, n in enumerate(names) if "コード" in n)
        c_sell, c_buy = col("売"), col("買")
        if c_sell is None or c_buy is None:
            continue
        out = {}
        for row in df.iloc[h + 1:].itertuples(index=False):
            code = _clean(row[c_code]).removesuffix(".0")
            m = re.match(r"^([0-9A-Z]{4})", code)
            if not m:
                continue

            def num(v):
                try:
                    return int(float(_clean(v).replace(",", "")))
                except ValueError:
                    return None

            sell, buy = num(row[c_sell]), num(row[c_buy])
            if sell is None and buy is None:
                continue
            out[m[1]] = {"sell": sell, "buy": buy,
                         "ratio": round(buy / sell, 2) if buy is not None and sell else None}
        if out:
            return out
    raise RuntimeError("信用残ファイルの列（コード・売残・買残）が見つかりません")


def margins() -> tuple[dict[str, dict], str]:
    url = MARGIN_FILE_URL or _discover_margin_file()
    log.info("JPX margin file: %s", url)
    content = _get(url)
    if url.lower().endswith(".zip"):
        import zipfile
        with zipfile.ZipFile(io.BytesIO(content)) as z:
            name = next(n for n in z.namelist() if re.search(r"\.(xlsx?|csv)$", n, re.I))
            content, url = z.read(name), name
    return parse_margin(_read_table(content, url)), url
