// 全銘柄一覧：市場区分ごとの一覧・検索・抽出（スクリーニング）・並べ替え
const PAGE = 100;
const STORE_KEY = "market-screen-v1";

// 表の列（並べ替え・範囲指定の対象）
const METRICS = [
  { k: "price", label: "株価", d: 1 },
  { k: "change_pct", label: "前日比%", d: 2, signed: true },
  { k: "total", label: "総合", d: 1, signed: true },
  { k: "tech", label: "テク", d: 0, signed: true },
  { k: "fund", label: "ファンダ", d: 0, signed: true },
  { k: "rsi", label: "RSI", d: 0 },
  { k: "pctb", label: "%b", d: 2 },
  { k: "per", label: "PER", d: 1, unit: "倍" },
  { k: "pbr", label: "PBR", d: 2, unit: "倍" },
  { k: "roe", label: "ROE%", d: 1 },
  { k: "roa", label: "ROA%", d: 1 },
  { k: "eps", label: "EPS", d: 1, unit: "円" },
  { k: "bps", label: "BPS", d: 0, unit: "円" },
  { k: "dy", label: "配当%", d: 2 },
  { k: "mbuy", label: "信用買残", shares: true },
  { k: "msell", label: "信用売残", shares: true },
  { k: "mratio", label: "信用倍率", d: 2, unit: "倍" },
];
const SORT_EXTRA = [{ k: "code", label: "コード" }, { k: "name", label: "銘柄名（和名）" }, { k: "name_en", label: "銘柄名（英名）" }, { k: "sector", label: "業種" }];

// ワンクリック抽出条件（複数選ぶと AND）
const has = (r, ...keys) => keys.some((k) => (r.flags || []).includes(k));
const PRESETS = [
  { g: "割安・収益性", id: "lowPer", label: "低PER（12倍以下）", f: (r) => r.per != null && r.per <= 12 },
  { g: "割安・収益性", id: "lowPbr", label: "PBR1倍割れ", f: (r) => r.pbr != null && r.pbr < 1 },
  { g: "割安・収益性", id: "highRoe", label: "高ROE（15%以上）", f: (r) => r.roe != null && r.roe >= 15 },
  { g: "割安・収益性", id: "highRoa", label: "高ROA（7%以上）", f: (r) => r.roa != null && r.roa >= 7 },
  { g: "割安・収益性", id: "value", label: "割安×高収益（PBR1.5倍以下・ROE10%以上）", f: (r) => r.pbr != null && r.pbr <= 1.5 && r.roe != null && r.roe >= 10 },
  { g: "割安・収益性", id: "highDy", label: "高配当（3.5%以上）", f: (r) => r.dy != null && r.dy >= 3.5 },
  { g: "割安・収益性", id: "profit", label: "黒字（EPSプラス）", f: (r) => r.eps != null && r.eps > 0 },
  { g: "テクニカル", id: "oversold", label: "売られすぎ（RSI30以下）", f: (r) => r.rsi != null && r.rsi <= 30 },
  { g: "テクニカル", id: "overbought", label: "買われすぎ（RSI70以上）", f: (r) => r.rsi != null && r.rsi >= 70 },
  { g: "テクニカル", id: "bbLow", label: "ボリンジャー-2σ接近（%b0.1以下）", f: (r) => r.pctb != null && r.pctb <= 0.1 },
  { g: "テクニカル", id: "bbHigh", label: "ボリンジャー+2σ接近（%b0.9以上）", f: (r) => r.pctb != null && r.pctb >= 0.9 },
  { g: "テクニカル", id: "gc", label: "ゴールデンクロス（MACD・5/25日線）", f: (r) => has(r, "macd_gc", "ma_gc") },
  { g: "テクニカル", id: "dc", label: "デッドクロス（MACD・5/25日線）", f: (r) => has(r, "macd_dc", "ma_dc") },
  { g: "テクニカル", id: "up", label: "上昇トレンド", f: (r) => has(r, "uptrend") },
  { g: "テクニカル", id: "down", label: "下降トレンド", f: (r) => has(r, "downtrend") },
  { g: "テクニカル", id: "vol", label: "出来高急増（20日平均の2倍超）", f: (r) => has(r, "vol_spike") },
  { g: "需給（信用残）", id: "shortHeavy", label: "売り長（信用倍率1倍以下）", f: (r) => r.mratio != null && r.mratio <= 1 },
  { g: "需給（信用残）", id: "longHeavy", label: "買い残過多（信用倍率10倍以上）", f: (r) => r.mratio != null && r.mratio >= 10 },
  { g: "総合判定", id: "buy", label: "買い候補（総合+20以上）", f: (r) => r.verdict === "buy" },
  { g: "総合判定", id: "sell", label: "売り候補（総合-20以下）", f: (r) => r.verdict === "sell" },
];

let seg = new URLSearchParams(location.search).get("seg") || "prime";
let rows = [], view = [], page = 0, meta = {}, watch = new Set();
let sortKey = "total", sortDir = -1;
const active = new Set();
const form = document.getElementById("filters");

// ------------------------------------------------------------------ 画面の組み立て
function buildUI() {
  const head = [
    '<th data-sort="code">コード</th>', '<th data-sort="name">銘柄（和名／英名）</th>', '<th data-sort="sector">業種</th>',
    ...METRICS.map((m) => `<th class="num" data-sort="${m.k}">${m.label.replace("前日比%", "前日比").replace("信用倍率", "倍率")}</th>`),
    "<th></th>",
  ];
  document.getElementById("headRow").innerHTML = head.join("");
  document.getElementById("sortSel").innerHTML =
    [...METRICS, ...SORT_EXTRA].map((m) => `<option value="${m.k}">${m.label}</option>`).join("");

  const groups = [...new Set(PRESETS.map((p) => p.g))];
  document.getElementById("presets").innerHTML = groups.map((g) => `
    <div class="preset-group"><span class="muted small">${g}</span>
      ${PRESETS.filter((p) => p.g === g).map((p) => `<button type="button" class="chip" data-preset="${p.id}">${p.label}</button>`).join("")}
    </div>`).join("");

  document.getElementById("ranges").innerHTML = METRICS.map((m) => `
    <label><span>${m.label}${m.shares ? "（株）" : ""}</span>
      <input name="min_${m.k}" type="number" step="any" placeholder="最小">
      <span class="muted">〜</span>
      <input name="max_${m.k}" type="number" step="any" placeholder="最大"></label>`).join("");
}

// ------------------------------------------------------------------ 条件の保存・復元（このブラウザだけ）
function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      form: Object.fromEntries(new FormData(form)), presets: [...active], sortKey, sortDir,
    }));
  } catch (_) { /* 保存できなくても動作には影響なし */ }
}

function restoreState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (_) { s = null; }
  if (!s) return;
  for (const [k, v] of Object.entries(s.form || {})) if (form.elements[k] && k !== "sector") form.elements[k].value = v;
  form.dataset.sector = s.form?.sector || "";
  (s.presets || []).forEach((p) => active.add(p));
  sortKey = s.sortKey || sortKey;
  sortDir = s.sortDir || sortDir;
}

// ------------------------------------------------------------------ データ読み込み
async function load() {
  const q = seg === "all" ? "" : `?market=${seg}`;
  const [d, st] = await Promise.all([api.get(`/api/universe${q}`), renderStatus()]);
  watch = new Set(st.watchlist);
  rows = d.rows;
  meta = d.meta;
  let total = 0;
  for (const [k, n] of Object.entries(d.counts)) {
    total += n;
    document.querySelector(`[data-count="${k}"]`).textContent = n ? `(${fmt.n(n)})` : "";
  }
  document.querySelector('[data-count="all"]').textContent = total ? `(${fmt.n(total)})` : "";
  renderJob(d.status);
  fillSectors();
  apply();
}

function renderJob(s) {
  const el = document.getElementById("jobStatus"), bar = document.getElementById("progress");
  const when = [
    meta.prices_at && `株価 ${fmt.time(meta.prices_at)}`,
    meta.margin_at && `信用残 ${fmt.time(meta.margin_at)}`,
    meta.fundamentals_at && `決算 ${fmt.time(meta.fundamentals_at)}`,
  ].filter(Boolean).join("・");
  let html = `<span class="muted">最終更新：${when || "まだありません"}</span>`;
  if (s.running) {
    const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
    html = `<b>更新中：${esc(s.phase)}</b> ${s.total ? `${fmt.n(s.done)} / ${fmt.n(s.total)}（${pct}%）` : ""}
      <span class="muted">— 途中経過も表示されます。決算の初回取得は数時間かかります。</span><br>` + html;
    bar.hidden = false;
    bar.firstElementChild.style.width = `${pct}%`;
  } else {
    bar.hidden = true;
    if (s.state === "error") html = `<span class="up">${esc(s.phase)}</span><br>` + html;
  }
  if (s.errors?.length) {
    html += `<details style="margin-top:4px"><summary class="muted">取得できなかった項目（最新${s.errors.length}件）</summary>
      <div class="muted">${s.errors.map(esc).join("<br>")}</div></details>`;
  }
  document.getElementById("refreshPrices").disabled = s.running;
  document.getElementById("refreshAll").disabled = s.running;
  el.innerHTML = html;
}

function fillSectors() {
  const sel = form.sector, cur = sel.value || form.dataset.sector || "";
  const list = [...new Set(rows.map((r) => r.sector).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">全業種</option>' + list.map((s) => `<option>${esc(s)}</option>`).join("");
  sel.value = list.includes(cur) ? cur : "";
  form.dataset.sector = "";
}

// ------------------------------------------------------------------ 抽出・並べ替え
function apply() {
  const f = Object.fromEntries(new FormData(form));
  const words = (f.q || "").toLowerCase().split(/\s+/).filter(Boolean);
  const ranges = METRICS.map((m) => ({ k: m.k, min: f[`min_${m.k}`], max: f[`max_${m.k}`] }))
    .filter((x) => x.min !== "" || x.max !== "")
    .map((x) => ({ k: x.k, min: x.min === "" ? null : Number(x.min), max: x.max === "" ? null : Number(x.max) }));
  const presets = PRESETS.filter((p) => active.has(p.id));

  view = rows.filter((r) => {
    if (words.length) {
      const hay = `${r.code} ${r.name || ""} ${r.name_en || ""} ${r.sector || ""}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    if (f.sector && r.sector !== f.sector) return false;
    for (const x of ranges) {
      const v = r[x.k];
      if (v == null || (x.min !== null && v < x.min) || (x.max !== null && v > x.max)) return false;
    }
    return presets.every((p) => p.f(r));
  });

  const textKey = ["code", "name", "name_en", "sector"].includes(sortKey);
  view.sort((a, b) => {
    const x = a[sortKey], y = b[sortKey];
    if (x === y) return 0;
    if (x === undefined || x === null) return 1;   // データなしは常に末尾
    if (y === undefined || y === null) return -1;
    return (textKey ? String(x).localeCompare(String(y), "ja") : x > y ? 1 : -1) * sortDir;
  });

  page = Math.min(page, Math.max(0, Math.ceil(view.length / PAGE) - 1));
  document.getElementById("hitCount").innerHTML = `<b>${fmt.n(view.length)}</b> 件 / ${fmt.n(rows.length)} 銘柄`;
  document.getElementById("rangeCount").textContent = ranges.length ? `（${ranges.length}件指定中）` : "";
  if (ranges.length) document.getElementById("rangeBox").open = true;
  document.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("on", active.has(b.dataset.preset)));
  document.getElementById("sortSel").value = sortKey;
  document.getElementById("sortDirBtn").textContent = sortDir > 0 ? "▲ 小さい順" : "▼ 大きい順";
  document.querySelectorAll("#mktTable th[data-sort]").forEach((th) => {
    th.dataset.dir = th.dataset.sort === sortKey ? (sortDir > 0 ? "▲" : "▼") : "";
  });
  saveState();
  render();
}

function cell(m, r) {
  const v = r[m.k];
  if (m.shares) return `<td class="num">${fmt.shares(v)}</td>`;
  if (v == null) return '<td class="num muted">—</td>';
  let cls = m.signed ? fmt.cls(v) : "";
  if (m.k === "pctb") cls = v >= 0.9 ? "up" : v <= 0.1 ? "down" : "";
  if (m.k === "rsi") cls = v >= 70 ? "up" : v <= 30 ? "down" : "";
  let txt = m.signed ? fmt.signed(v, m.d) : fmt.n(v, m.d);
  if (m.k === "total" && r.verdict !== "hold") txt = `<b>${txt}</b> <span class="verdict ${r.verdict}">${r.verdict === "buy" ? "買" : "売"}</span>`;
  return `<td class="num ${cls}">${txt}</td>`;
}

function render() {
  const slice = view.slice(page * PAGE, (page + 1) * PAGE);
  document.querySelector("#mktTable tbody").innerHTML = slice.map((r) => {
    const why = [...(r.tech_signals || []), ...(r.fund_signals || [])].join(" / ");
    return `<tr>
      <td><a href="charts.html?code=${r.code}" title="指標グラフを開く">${esc(r.code)}</a></td>
      <td class="name-cell" title="${esc(why || "目立ったシグナルなし")}">
        <a href="https://finance.yahoo.co.jp/quote/${encodeURIComponent(r.code)}.T" target="_blank" rel="noopener"
           title="Yahoo!ファイナンスで開く">${esc(r.name)}<span class="ext">↗</span></a>
        <div class="en">${esc(r.name_en || "")}</div></td>
      <td class="muted">${esc(r.sector)}</td>
      ${METRICS.map((m) => cell(m, r)).join("")}
      <td>${watch.has(r.code) ? '<span class="muted small">監視中</span>'
        : `<button class="icon" data-watch="${r.code}" title="監視銘柄に追加">＋監視</button>`}</td>
    </tr>`;
  }).join("") || `<tr><td colspan="${METRICS.length + 4}" class="muted">${rows.length ? "条件に合う銘柄はありません" : "データ取得中です。しばらくお待ちください。"}</td></tr>`;

  const pages = Math.ceil(view.length / PAGE);
  document.getElementById("pager").innerHTML = pages > 1 ? `
    <button ${page === 0 ? "disabled" : ""} data-p="0">最初</button>
    <button ${page === 0 ? "disabled" : ""} data-p="${page - 1}">前へ</button>
    <span>${page + 1} / ${pages} ページ（${fmt.n(page * PAGE + 1)}〜${fmt.n(Math.min(view.length, (page + 1) * PAGE))}件目）</span>
    <button ${page >= pages - 1 ? "disabled" : ""} data-p="${page + 1}">次へ</button>
    <button ${page >= pages - 1 ? "disabled" : ""} data-p="${pages - 1}">最後</button>` : "";
  const periods = [...new Set(rows.map((r) => r.period_end).filter(Boolean))].sort().slice(-3);
  const priceDate = mode(rows.map((r) => r.date).filter(Boolean));
  document.getElementById("note").innerHTML =
    `和名をクリックするとYahoo!ファイナンスの個別ページ、コードをクリックすると指標グラフを開きます。銘柄名にマウスを重ねると判定の根拠を表示。<br>` +
    `株価は${priceDate ? ` <b>${priceDate}</b> の` : ""}日足（取引時間中は当日の途中値、データ元は約20分遅れ）。前日比はその前の営業日の終値との比較。PER・PBR・配当利回りは最新株価で、ROE・ROA・EPS・BPSは最新決算（直近4四半期合計、なければ通期）から算出。` +
    `決算期末：${periods.join("・") || "—"} など。信用残はJPX公表の週末残高。英名は決算取得時に取得（未取得の銘柄は空欄）。`;
}

// いちばん多い値（株価の日付の表示用）
function mode(arr) {
  const c = {};
  arr.forEach((v) => { c[v] = (c[v] || 0) + 1; });
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
}

// ------------------------------------------------------------------ 操作
document.getElementById("segTabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  seg = b.dataset.seg;
  page = 0;
  document.querySelectorAll("#segTabs button").forEach((x) => x.classList.toggle("active", x === b));
  history.replaceState(null, "", `?seg=${seg}`);
  load();
});

document.getElementById("presets").addEventListener("click", (e) => {
  const id = e.target.dataset.preset;
  if (!id) return;
  active.has(id) ? active.delete(id) : active.add(id);
  page = 0;
  apply();
});

function setSort(k, dir) {
  sortDir = dir ?? (sortKey === k ? -sortDir : (["code", "name", "name_en", "sector", "per", "pbr", "mratio"].includes(k) ? 1 : -1));
  sortKey = k;
  page = 0;
  apply();
}
document.querySelector("#mktTable thead").addEventListener("click", (e) => { if (e.target.dataset.sort) setSort(e.target.dataset.sort); });
document.getElementById("sortSel").addEventListener("change", (e) => setSort(e.target.value, sortDir));
document.getElementById("sortDirBtn").addEventListener("click", () => setSort(sortKey, -sortDir));

form.addEventListener("input", (e) => { if (e.target.name !== "sort") { page = 0; apply(); } });
form.addEventListener("reset", () => setTimeout(() => { active.clear(); page = 0; apply(); }));
form.addEventListener("submit", (e) => e.preventDefault());

document.querySelector("#mktTable tbody").addEventListener("click", async (e) => {
  const code = e.target.dataset.watch;
  if (!code) return;
  await api.send("POST", "/api/watchlist", { code });
  watch.add(code);
  toast(`${esc(code)} を監視銘柄に追加しました`, 3000);
  render();
});

document.getElementById("pager").addEventListener("click", (e) => {
  if (e.target.dataset.p === undefined) return;
  page = Number(e.target.dataset.p);
  render();
  document.getElementById("mktTable").scrollIntoView();
});

async function startRefresh(scope) {
  const r = await api.send("POST", `/api/universe/refresh?scope=${scope}`);
  toast(r.started ? "更新を開始しました" : "すでに更新中です", 3000);
  load();
}
document.getElementById("refreshPrices").addEventListener("click", () => startRefresh("prices"));
document.getElementById("refreshAll").addEventListener("click", () => {
  if (confirm("銘柄一覧・株価・信用残・決算をすべて更新します。決算は7日以上前に取得した銘柄だけ再取得します（初回は数時間）。開始しますか？")) startRefresh("all");
});

document.getElementById("csvBtn").addEventListener("click", () => {
  const cols = [["code", "コード"], ["name", "銘柄名"], ["name_en", "英名"], ["sector", "業種"],
    ...METRICS.map((m) => [m.k, m.label]), ["period_end", "決算期末"]];
  const q = (v) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
  const csv = [cols.map((c) => c[1]).join(","), ...view.map((r) => cols.map((c) => q(r[c[0]])).join(","))].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); // Excel 用に BOM 付き
  a.download = `${seg}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
});

// ------------------------------------------------------------------ 起動
buildUI();
restoreState();
document.querySelectorAll("#segTabs button").forEach((x) => x.classList.toggle("active", x.dataset.seg === seg));
load();
// 更新中は10秒ごと、それ以外は1分ごとに状態を確認し、データが新しくなっていれば再読み込み
(function poll() {
  setTimeout(async () => {
    try {
      const s = await api.get("/api/universe/status");
      if (s.status.running || s.meta.prices_at !== meta.prices_at || s.meta.fundamentals_at !== meta.fundamentals_at) await load();
      else renderJob(s.status);
      poll.wait = s.status.running ? 10000 : 60000;
    } catch (e) { console.error(e); }
    poll();
  }, poll.wait || 10000);
})();
