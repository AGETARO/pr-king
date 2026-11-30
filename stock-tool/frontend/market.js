// 全銘柄一覧（市場区分ごと）
const PAGE = 100;
let seg = new URLSearchParams(location.search).get("seg") || "prime";
let rows = [], view = [], page = 0, sortKey = "total", sortDir = -1, meta = {};
let watch = new Set();
const filters = document.getElementById("filters");

async function load() {
  const [d, st] = await Promise.all([api.get(`/api/universe?market=${seg}`), renderStatus()]);
  watch = new Set(st.watchlist);
  rows = d.rows;
  meta = d.meta;
  for (const [k, n] of Object.entries(d.counts)) {
    document.querySelector(`[data-count="${k}"]`).textContent = n ? `(${fmt.n(n)})` : "";
  }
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
    html += `<details style="margin-top:4px"><summary class="muted">取得できなかった項目（${s.errors.length}件、最新20件）</summary>
      <div class="muted">${s.errors.map(esc).join("<br>")}</div></details>`;
  }
  document.getElementById("refreshPrices").disabled = s.running;
  document.getElementById("refreshAll").disabled = s.running;
  el.innerHTML = html;
}

function fillSectors() {
  const sel = filters.sector, cur = sel.value;
  const list = [...new Set(rows.map((r) => r.sector).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">全業種</option>' + list.map((s) => `<option>${esc(s)}</option>`).join("");
  sel.value = list.includes(cur) ? cur : "";
}

function apply() {
  const f = Object.fromEntries(new FormData(filters));
  const num = (v) => (v === "" || v === undefined ? null : Number(v));
  const perMax = num(f.perMax), pbrMax = num(f.pbrMax), roeMin = num(f.roeMin), dyMin = num(f.dyMin);
  const q = (f.q || "").trim();
  const th = 0.9; // ボリンジャー接近の目安（ダッシュボードと同じ既定値）
  view = rows.filter((r) =>
    (!q || r.code.includes(q) || (r.name || "").includes(q)) &&
    (!f.sector || r.sector === f.sector) &&
    (!f.verdict || (f.verdict === "bb" ? r.pctb != null && (r.pctb >= th || r.pctb <= 1 - th) : r.verdict === f.verdict)) &&
    (perMax === null || (r.per != null && r.per <= perMax)) &&
    (pbrMax === null || (r.pbr != null && r.pbr <= pbrMax)) &&
    (roeMin === null || (r.roe != null && r.roe >= roeMin)) &&
    (dyMin === null || (r.dy != null && r.dy >= dyMin)));
  view.sort((a, b) => {
    const x = a[sortKey], y = b[sortKey];
    if (x === y) return 0;
    if (x === undefined || x === null) return 1;
    if (y === undefined || y === null) return -1;
    return (x > y ? 1 : -1) * sortDir;
  });
  page = Math.min(page, Math.max(0, Math.ceil(view.length / PAGE) - 1));
  document.getElementById("hitCount").textContent = `${fmt.n(view.length)} 件 / ${fmt.n(rows.length)} 銘柄`;
  document.querySelectorAll("#mktTable th[data-sort]").forEach((th) => {
    th.dataset.dir = th.dataset.sort === sortKey ? (sortDir > 0 ? "▲" : "▼") : "";
  });
  render();
}

function render() {
  const slice = view.slice(page * PAGE, (page + 1) * PAGE);
  document.querySelector("#mktTable tbody").innerHTML = slice.map((r) => `
    <tr>
      <td><a href="charts.html?code=${r.code}">${esc(r.code)}</a></td>
      <td title="${esc([...(r.tech_signals || []), ...(r.fund_signals || [])].join(" / "))}">${esc(r.name)}</td>
      <td class="muted">${esc(r.sector)}</td>
      <td class="num">${fmt.n(r.price, 1)}</td>
      <td class="num ${fmt.cls(r.change_pct)}">${r.change_pct == null ? "—" : fmt.signed(r.change_pct, 2) + "%"}</td>
      <td class="num"><b class="${fmt.cls(r.total)}">${r.total == null ? "—" : fmt.signed(r.total)}</b>
        ${r.verdict === "buy" ? '<span class="verdict buy">買</span>' : r.verdict === "sell" ? '<span class="verdict sell">売</span>' : ""}</td>
      <td class="num ${fmt.cls(r.tech)}">${r.tech == null ? "—" : fmt.signed(r.tech, 0)}</td>
      <td class="num ${fmt.cls(r.fund)}">${r.fund == null ? "—" : fmt.signed(r.fund, 0)}</td>
      <td class="num">${fmt.n(r.rsi, 0)}</td>
      <td class="num ${r.pctb >= 0.9 ? "up" : r.pctb <= 0.1 && r.pctb != null ? "down" : ""}">${fmt.n(r.pctb, 2)}</td>
      <td class="num">${fmt.n(r.per, 1)}</td><td class="num">${fmt.n(r.pbr, 2)}</td>
      <td class="num">${fmt.n(r.roe, 1)}</td><td class="num">${fmt.n(r.roa, 1)}</td>
      <td class="num">${fmt.n(r.eps, 1)}</td><td class="num">${fmt.n(r.bps, 0)}</td>
      <td class="num">${fmt.n(r.dy, 2)}</td>
      <td class="num">${fmt.shares(r.mbuy)}</td><td class="num">${fmt.shares(r.msell)}</td>
      <td class="num">${fmt.n(r.mratio, 2)}</td>
      <td>${watch.has(r.code) ? '<span class="muted small">監視中</span>'
        : `<button class="icon" data-watch="${r.code}" title="監視銘柄に追加">＋監視</button>`}</td>
    </tr>`).join("") || `<tr><td colspan="21" class="muted">${rows.length ? "条件に合う銘柄はありません" : "データ取得中です。しばらくお待ちください。"}</td></tr>`;

  const pages = Math.ceil(view.length / PAGE);
  document.getElementById("pager").innerHTML = pages > 1 ? `
    <button ${page === 0 ? "disabled" : ""} data-p="${page - 1}">前へ</button>
    <span>${page + 1} / ${pages} ページ</span>
    <button ${page >= pages - 1 ? "disabled" : ""} data-p="${page + 1}">次へ</button>` : "";
  const periods = [...new Set(rows.map((r) => r.period_end).filter(Boolean))].sort().slice(-3);
  document.getElementById("note").innerHTML =
    `株価は日足終値ベース（約20分遅れのデータ元）。PER・PBR・配当利回りは最新株価で、ROE・ROA・EPS・BPS は最新決算（直近4四半期合計、なければ通期）から算出。` +
    `決算期末：${periods.join("・") || "—"} など。信用残は JPX 公表の週末残高（${esc(meta.margin_source || "未取得")}）。` +
    `銘柄名にマウスを重ねると判定の根拠を表示。`;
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

document.querySelector("#mktTable thead").addEventListener("click", (e) => {
  const k = e.target.dataset.sort;
  if (!k) return;
  sortDir = sortKey === k ? -sortDir : (["code", "name", "sector", "per", "pbr"].includes(k) ? 1 : -1);
  sortKey = k;
  page = 0;
  apply();
});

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

filters.addEventListener("input", () => { page = 0; apply(); });
filters.addEventListener("reset", () => setTimeout(() => { page = 0; apply(); }));
filters.addEventListener("submit", (e) => e.preventDefault());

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
  const cols = [["code", "コード"], ["name", "銘柄"], ["sector", "業種"], ["price", "株価"], ["change_pct", "前日比%"],
    ["total", "総合"], ["tech", "テク"], ["fund", "ファンダ"], ["rsi", "RSI"], ["pctb", "%b"], ["per", "PER"], ["pbr", "PBR"],
    ["roe", "ROE%"], ["roa", "ROA%"], ["eps", "EPS"], ["bps", "BPS"], ["dy", "配当%"], ["mbuy", "信用買残"],
    ["msell", "信用売残"], ["mratio", "信用倍率"], ["period_end", "決算期末"]];
  const q = (v) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
  const csv = [cols.map((c) => c[1]).join(","), ...view.map((r) => cols.map((c) => q(r[c[0]])).join(","))].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" })); // Excel 用に BOM 付き
  a.download = `${seg}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
});

// 初期表示
document.querySelectorAll("#segTabs button").forEach((x) => x.classList.toggle("active", x.dataset.seg === seg));
load();
// 更新中は10秒ごと、それ以外は1分ごとに再読み込み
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
