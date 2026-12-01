"""全上場銘柄（プライム・スタンダード・グロース）の一括分析ジョブ。

約3,800銘柄を対象にするため、バックグラウンドで次の順に処理して data/universe.json に保存する。

  1. 上場銘柄一覧（JPX）
  2. 株価（Yahoo Finance の日足を100銘柄ずつまとめて取得）→ テクニカル指標
  3. 信用残（JPX の週次ファイルを1つ取得）
  4. 決算（1銘柄ずつ取得。7日間はキャッシュを使うので、2回目以降は差分だけ）

決算の初回取得は銘柄数が多いため数時間かかる。途中経過も随時保存・表示される。
"""
from __future__ import annotations

import datetime as dt
import json
import logging
import queue
import threading
import time

import pandas as pd

from .analysis import fundamental, technical
from .config import DATA_DIR, settings
from .providers import demo, jpx, market

log = logging.getLogger(__name__)

UNIVERSE_FILE = DATA_DIR / "universe.json"
FUND_CACHE_FILE = DATA_DIR / "fundamentals_cache.json"
LISTING_FILE = DATA_DIR / "listings.json"
FUND_TTL_DAYS = 7
FUND_VERSION = 2  # 決算の計算方法を変えたら上げる（古いキャッシュは取り直す）
PRICE_CHUNK = 100
FUND_WORKERS = 3
JST = dt.timezone(dt.timedelta(hours=9))


def _now() -> str:
    return dt.datetime.now(JST).isoformat(timespec="seconds")


def _load(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _save(path, obj):
    tmp = path.with_suffix(f".{threading.get_ident()}.tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False), encoding="utf-8")
    tmp.replace(path)


class UniverseJob:
    def __init__(self):
        saved = _load(UNIVERSE_FILE, {})
        self.rows: dict[str, dict] = saved.get("rows", {})
        self.meta: dict = saved.get("meta", {})
        self.status = {"state": "idle", "phase": "", "done": 0, "total": 0, "errors": []}
        self._lock = threading.Lock()
        self._thread: threading.Thread | None = None
        self._stop = threading.Event()

    # ------------------------------------------------------------ 公開API
    def start(self, phases: tuple[str, ...] = ("listings", "prices", "margin", "fundamentals")) -> bool:
        if self._thread and self._thread.is_alive():
            return False
        self._stop.clear()
        self._thread = threading.Thread(target=self._run, args=(phases,), daemon=True)
        self._thread.start()
        return True

    def stop(self) -> None:
        """サーバー終了時に呼ぶ。取得中の処理を打ち切り、途中経過を保存する。"""
        self._stop.set()
        if self._thread and self._thread.is_alive():
            self._thread.join(timeout=5)

    @property
    def running(self) -> bool:
        return bool(self._thread and self._thread.is_alive())

    def snapshot(self, segment: str | None = None) -> dict:
        with self._lock:
            rows = [{k: v for k, v in r.items() if not k.startswith("_")}
                    for r in self.rows.values() if not segment or r.get("market") == segment]
            counts = {k: sum(1 for r in self.rows.values() if r.get("market") == k) for k in jpx.SEGMENTS}
        return {"status": {**self.status, "running": self.running}, "meta": self.meta,
                "counts": counts, "rows": rows}

    def needs_refresh(self) -> bool:
        """データがない、または前回の株価更新が「直近の大引け後」より前なら True。"""
        last = self.meta.get("prices_at")
        if not last:
            return True
        now = dt.datetime.now(JST)
        close = now.replace(hour=15, minute=45, second=0, microsecond=0)
        if now < close:
            close -= dt.timedelta(days=1)
        while close.weekday() >= 5:
            close -= dt.timedelta(days=1)
        return dt.datetime.fromisoformat(last) < close

    # ------------------------------------------------------------ 本体
    def _set(self, phase, done=0, total=0):
        self.status.update(phase=phase, done=done, total=total)

    def _persist(self):
        with self._lock:
            _save(UNIVERSE_FILE, {"meta": self.meta, "rows": self.rows})

    def _run(self, phases):
        self.status.update(state="running", errors=[], started_at=_now())
        try:
            if "listings" in phases or not self.rows:
                self._listings()
            if "prices" in phases:
                self._prices()
            if "margin" in phases:
                self._margin()
            if "fundamentals" in phases:
                self._fundamentals()
            self.status.update(state="done", phase="完了", finished_at=_now())
        except Exception as e:
            log.exception("universe job failed")
            self.status.update(state="error", phase=f"エラー: {e}", finished_at=_now())
        self._persist()

    def _error(self, msg: str):
        log.warning(msg)
        self.status["errors"] = (self.status["errors"] + [msg])[-20:]

    # 1. 銘柄一覧 ------------------------------------------------
    def _listings(self):
        self._set("上場銘柄一覧を取得中")
        try:
            items = demo.listings() if settings.is_demo else jpx.listings()
            _save(LISTING_FILE, {"fetched_at": _now(), "items": items})
            self.meta["listings_at"] = _now()
        except Exception as e:
            cached = _load(LISTING_FILE, {}).get("items")
            if not cached:
                raise RuntimeError(f"上場銘柄一覧を取得できません（{e}）")
            self._error(f"上場銘柄一覧の取得に失敗したため前回分を使用: {e}")
            items = cached
        with self._lock:
            codes = {i["code"] for i in items}
            for c in list(self.rows):           # 上場廃止銘柄を除く
                if c not in codes:
                    del self.rows[c]
            for i in items:
                self.rows.setdefault(i["code"], {}).update(i)
        self._persist()

    # 2. 株価・テクニカル ------------------------------------------
    def _prices(self):
        codes = sorted(self.rows)
        total = len(codes)
        for start in range(0, total, PRICE_CHUNK):
            if self._stop.is_set():
                return
            chunk = codes[start:start + PRICE_CHUNK]
            self._set("株価を取得中", start, total)
            try:
                frames = self._download(chunk)
            except Exception as e:
                self._error(f"株価取得失敗 {chunk[0]}〜{chunk[-1]}: {e}")
                continue
            for code, df in frames.items():
                try:
                    self._apply_technical(code, df)
                except Exception as e:
                    self._error(f"{code} テクニカル計算失敗: {e}")
            if not settings.is_demo:
                self._stop.wait(1.0)  # 取得元への負荷を抑える
        self.meta["prices_at"] = _now()
        self._persist()

    def _download(self, chunk: list[str]) -> dict[str, pd.DataFrame]:
        if settings.is_demo:
            return {c: demo.daily_history(c, 130) for c in chunk}
        import yfinance as yf
        syms = [market.symbol(c) for c in chunk]
        data = yf.download(syms, period="6mo", interval="1d", group_by="ticker", threads=True,
                           progress=False, auto_adjust=False)
        out = {}
        for code, sym in zip(chunk, syms):
            try:
                df = data[sym] if isinstance(data.columns, pd.MultiIndex) else data
            except KeyError:
                continue
            df = df[["Open", "High", "Low", "Close", "Volume"]].dropna(subset=["Close"])
            if len(df) >= 2:
                out[code] = df
        return out

    def _apply_technical(self, code: str, df: pd.DataFrame):
        ind = technical.compute_all(df, settings.bb_period, settings.bb_sigma)
        tech = technical.technical_score(ind)
        last = tech["latest"]
        close = float(df["Close"].iloc[-1])
        prev = float(df["Close"].iloc[-2])
        with self._lock:
            row = self.rows[code]
            row.update(price=round(close, 1), change_pct=round((close / prev - 1) * 100, 2) if prev else None,
                       date=df.index[-1].strftime("%Y-%m-%d"), tech=tech["score"],
                       tech_signals=[s["text"] for s in tech["signals"]],
                       flags=[s["key"] for s in tech["signals"]],
                       rsi=_r(last.get("rsi14"), 1), pctb=_r(last.get("bb_pct_b"), 3))
            self._rescore(row)

    # 3. 信用残 ----------------------------------------------------
    def _margin(self):
        self._set("信用残を取得中")
        try:
            if settings.is_demo:
                data, src = {c: demo.margin(c) for c in self.rows}, "demo"
            else:
                data, src = jpx.margins()
        except Exception as e:
            self._error(f"信用残の取得に失敗: {e}")
            return
        with self._lock:
            for code, row in self.rows.items():
                m = data.get(code)
                row.update(mbuy=m and m.get("buy"), msell=m and m.get("sell"), mratio=m and m.get("ratio"))
        self.meta.update(margin_at=_now(), margin_source=src)
        self._persist()

    # 4. 決算 -------------------------------------------------------
    def _fundamentals(self):
        cache = _load(FUND_CACHE_FILE, {})
        limit = (dt.datetime.now(JST) - dt.timedelta(days=FUND_TTL_DAYS)).isoformat()
        # キャッシュが新しい銘柄はすぐ反映
        with self._lock:
            for code, row in self.rows.items():
                if code in cache and cache[code].get("v") == FUND_VERSION:
                    self._apply_fundamental(row, cache[code]["fin"])
        todo = [c for c in sorted(self.rows, key=_segment_order(self.rows))
                if cache.get(c, {}).get("fetched_at", "") < limit or cache[c].get("v") != FUND_VERSION]
        total, done = len(todo), 0
        self._set("決算データを取得中", 0, total)

        def fetch(code):
            if settings.is_demo:
                return demo.financials(code)
            for attempt in range(3):
                try:
                    return market._fetch_financials(code)
                except Exception as e:
                    if "Too Many Requests" in str(e) or "Rate" in str(e):
                        if self._stop.wait(60 * (attempt + 1)):
                            raise RuntimeError("停止しました")
                        continue
                    raise
            raise RuntimeError("アクセス制限（Too Many Requests）")

        # 停止（Ctrl+C）ですぐ終われるよう、デーモンスレッド＋キューで処理する
        # （ThreadPoolExecutor だと終了時に予約済みの全銘柄を処理し終えるまで待ってしまう）
        jobs: queue.Queue = queue.Queue()
        results: queue.Queue = queue.Queue()
        for code in todo:
            jobs.put(code)

        def worker():
            while not self._stop.is_set():
                try:
                    code = jobs.get_nowait()
                except queue.Empty:
                    return
                try:
                    results.put((code, fetch(code), None))
                except Exception as e:
                    results.put((code, None, e))

        for _ in range(FUND_WORKERS):
            threading.Thread(target=worker, daemon=True).start()

        while done < total and not self._stop.is_set():
            try:
                code, fin, err = results.get(timeout=1)
            except queue.Empty:
                continue
            done += 1
            if err is None:
                cache[code] = {"fetched_at": _now(), "fin": fin, "v": FUND_VERSION}
                with self._lock:
                    self._apply_fundamental(self.rows[code], fin)
            else:
                self._error(f"{code} 決算取得失敗: {err}")
            self._set("決算データを取得中", done, total)
            if done % 30 == 0:
                _save(FUND_CACHE_FILE, cache)
                self._persist()
        _save(FUND_CACHE_FILE, cache)
        self.meta["fundamentals_at"] = _now()

    def _apply_fundamental(self, row: dict, fin: dict):
        m = fundamental.compute_metrics(fin, row.get("price"))
        m["is_financial"] = fin.get("sector") == "Financial Services" or row.get("sector") in (
            "銀行業", "証券、商品先物取引業", "保険業", "その他金融業")
        fs = fundamental.fundamental_score(m)
        row.update(per=m["per"], pbr=m["pbr"], roe=m["roe"], roa=m["roa"], eps=m["eps"], bps=m["bps"],
                   dy=m["dividend_yield"], period_end=m["period_end"], basis=fin.get("basis"),
                   fund=fs["score"], fund_signals=[s["text"] for s in fs["signals"]], _fin=True)
        if fin.get("name_en"):
            row["name_en"] = fin["name_en"]
        row["_raw"] = {k: fin.get(k) for k in ("net_income", "equity", "equity_prev", "total_assets",
                                                "total_assets_prev", "shares", "dividend_per_share",
                                                "revenue", "operating_income", "period_end", "sector")}
        self._rescore(row)

    def _rescore(self, row: dict):
        # 株価更新後に PER・PBR 等を最新値で計算し直す
        if row.get("_raw") and row.get("price"):
            m = fundamental.compute_metrics(row["_raw"], row["price"])
            row.update(per=m["per"], pbr=m["pbr"], dy=m["dividend_yield"])
        t, f = row.get("tech"), row.get("fund")
        if t is None and f is None:
            return
        from .analysis.screener import BUY_THRESHOLD, FUND_WEIGHT, SELL_THRESHOLD, TECH_WEIGHT
        total = round((t or 0) * TECH_WEIGHT + (f or 0) * FUND_WEIGHT, 1)
        row["total"] = total
        row["verdict"] = "buy" if total >= BUY_THRESHOLD else "sell" if total <= SELL_THRESHOLD else "hold"


def _segment_order(rows):
    order = {"prime": 0, "standard": 1, "growth": 2}
    return lambda c: (order.get(rows[c].get("market"), 9), c)


def _r(v, nd):
    return None if v is None else round(v, nd)


job = UniverseJob()
