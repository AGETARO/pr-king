"""市場ニュースの取得（RSS）。

各社が公開している RSS と、公式 RSS がないサイト（日経・ブルームバーグ・SBI証券）は
Google ニュースの site: 検索 RSS で見出しを集める。本文は各サイトへのリンクで読む。
フィードの追加・削除は FEEDS を編集する。
"""
from __future__ import annotations

import calendar
import datetime as dt
import logging
import time
from urllib.parse import quote

import feedparser
import httpx

from ..config import settings
from . import demo
from .cache import cache
from .margin import UA

log = logging.getLogger(__name__)


def _gnews(query: str) -> str:
    return f"https://news.google.com/rss/search?q={quote(query)}&hl=ja&gl=JP&ceid=JP:ja"


FEEDS: list[dict] = [
    {"source": "Yahoo!ニュース 経済", "url": "https://news.yahoo.co.jp/rss/categories/business.xml"},
    {"source": "Yahoo!ファイナンス", "url": _gnews("site:finance.yahoo.co.jp 株")},
    {"source": "日本経済新聞", "url": _gnews("site:nikkei.com 株式 OR 日経平均 OR 決算")},
    {"source": "Bloomberg", "url": _gnews("site:bloomberg.co.jp 日本株 OR 東証 OR 日経平均")},
    {"source": "SBI証券", "url": _gnews("SBI証券 マーケット OR 投資情報")},
]


def _parse_time(entry) -> str | None:
    st = entry.get("published_parsed") or entry.get("updated_parsed")
    if not st:
        return None
    # feedparser は UTC の struct_time を返す → 日本時間に変換
    utc = dt.datetime.fromtimestamp(calendar.timegm(st), dt.timezone.utc)
    return utc.astimezone(dt.timezone(dt.timedelta(hours=9))).isoformat(timespec="seconds")


def _fetch_feed(feed: dict) -> list[dict]:
    try:
        r = httpx.get(feed["url"], headers=UA, timeout=15, follow_redirects=True)
        r.raise_for_status()
        parsed = feedparser.parse(r.content)
    except Exception as e:
        log.warning("news %s failed: %s", feed["source"], e)
        return []
    items = []
    for e in parsed.entries[:30]:
        title = e.get("title", "").strip()
        # Google ニュースはタイトル末尾に " - 媒体名" が付く
        if "news.google.com" in feed["url"] and " - " in title:
            title = title.rsplit(" - ", 1)[0]
        items.append({"title": title, "link": e.get("link"), "source": feed["source"],
                      "published": _parse_time(e), "summary": ""})
    return items


def fetch_news() -> list[dict]:
    if settings.is_demo:
        return demo.news()

    def fetch():
        # Google ニュースは同時に何本も取りに行くと 429（アクセス過多）になるので、1本ずつ間隔を空ける
        results = []
        for i, feed in enumerate(FEEDS):
            if i and "news.google.com" in feed["url"]:
                time.sleep(2)
            results.append(_fetch_feed(feed))
        seen, merged = set(), []
        for item in (i for r in results for i in r):
            if item["title"] in seen:
                continue
            seen.add(item["title"])
            merged.append(item)
        merged.sort(key=lambda i: i["published"] or "", reverse=True)
        return merged[:100]

    return cache.get_or_set("news", settings.news_interval - 5, fetch)


def tag_related(items: list[dict], names: dict[str, str]) -> list[dict]:
    """見出しに監視銘柄の社名（またはコード）が含まれていれば related に付ける。"""
    short = {c: n.replace("株式会社", "").replace("グループ", "").replace("・フィナンシャル", "")[:4]
             for c, n in names.items()}
    for it in items:
        it["related"] = [c for c, n in short.items() if (n and n in it["title"]) or c in it["title"]]
    return items
