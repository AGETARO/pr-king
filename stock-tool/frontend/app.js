// ダッシュボード：1分ごとに株価・分析、10分ごとにニュースを Ajax で更新
let status = null;
let quotes = {}, screen = null, margins = {};
let sortKey = "total_score", sortDir = -1;
let newsFilter = "all", newsItems = [];
const notified = new Set(); // 同じアラートを何度も通知しない

if ("Notification" in window && Notification.permission === "default") {
  document.addEventListener("click", () => Notification.requestPermission(), { once: true });
}

// ------------------------------------------------------------------ 株価・分析
async function updatePrices() {
  status = await renderStatus();
  const [q, s] = await Promise.all([api.get("/api/quotes"), api.get("/api/screen")]);
  quotes = Object.fromEntries(q.quotes.map((x) => [x.code, x]));
  screen = s;
  renderAlerts();
  renderCandidates();
  renderTable();
  updateAccount();
}

function renderAlerts() {
  const el = document.getElementById("alerts");
  document.getElementById("bbInfo").textContent =
    `期間${status.bb.period}日・±${status.bb.sigma}σ／%b ≥ ${status.bb.alert_threshold} または ≤ ${(1 - status.bb.alert_threshold).toFixed(2)} で通知`;
  const list = screen.bollinger_alerts;
  if (!list.length) { el.innerHTML = '<span class="muted">閾値に近い銘柄はありません</span>'; return; }
  el.innerHTML = list.map((a) => `
    <a class="alert-chip ${a.level}" href="charts.html?code=${a.code}">
      <b>${esc(a.code)} ${esc(a.name)}</b> ${esc(a.message)}
      <span class="muted small">%b ${a.pct_b.toFixed(2)} ／ 終値 ${fmt.n(a.close, 1)}（+2σ ${fmt.n(a.upper, 1)}・-2σ ${fmt.n(a.lower, 1)}）</span>
    </a>`).join("");
  for (const a of list) {
    const key = `${a.code}:${a.level}:${new Date().toDateString()}`;
    if (notified.has(key)) continue;
    notified.add(key);
    toast(`<b>ボリンジャー通知</b><br>${esc(a.code)} ${esc(a.name)}：${esc(a.message)}（%b ${a.pct_b.toFixed(2)}）`);
    desktopNotify(`${a.code} ${a.name}`, `ボリンジャーバンド ${a.message}（%b ${a.pct_b.toFixed(2)}）`);
  }
  updateAlertHistory();
}

async function updateAlertHistory() {
  const h = await api.get("/api/alerts");
  document.getElementById("alertHistory").innerHTML = h.history.length
    ? h.history.slice(0, 100).map((a) => `<div>${fmt.time(a.time)} <b>${esc(a.code)}</b> ${esc(a.name)} ${esc(a.message)}</div>`).join("")
    : '<span class="muted">まだありません</span>';
}

function candHtml(r, side) {
  const sig = [...r.technical.signals, ...r.fundamental.signals]
    .filter((s) => (side === "buy" ? s.points > 0 : s.points < 0))
    .map((s) => `<li>${esc(s.text)}</li>`).join("");
  return `<div class="cand ${side}">
    <div class="head"><a href="charts.html?code=${r.code}"><b>${esc(r.code)} ${esc(r.name)}</b></a>
      <span class="muted">${fmt.n(r.price, 1)}円</span>
      <span class="score ${side === "buy" ? "up" : "down"}">${fmt.signed(r.total_score)}</span></div>
    <ul>${sig}</ul></div>`;
}

function renderCandidates() {
  document.getElementById("buyList").innerHTML =
    screen.buy_candidates.map((r) => candHtml(r, "buy")).join("") || '<span class="muted">該当なし</span>';
  document.getElementById("sellList").innerHTML =
    screen.sell_candidates.map((r) => candHtml(r, "sell")).join("") || '<span class="muted">該当なし</span>';
}

function rowData(r) {
  const q = quotes[r.code] || {}, m = r.metrics || {}, g = margins[r.code] || {};
  return {
    ...r, price: q.price ?? r.price, change_pct: q.change_pct, change: q.change,
    tech: r.technical?.score, fund: r.fundamental?.score, rsi: r.technical?.latest?.rsi14,
    pctb: r.technical?.latest?.bb_pct_b, per: m.per, pbr: m.pbr, roe: m.roe, roa: m.roa,
    eps: m.eps, bps: m.bps, dy: m.dividend_yield, mbuy: g.buy, msell: g.sell, mratio: g.ratio,
    mdate: g.date, merr: g.error,
  };
}

function renderTable() {
  const rows = screen.results.map(rowData);
  rows.sort((a, b) => {
    const x = a[sortKey], y = b[sortKey];
    if (x === y) return 0;
    if (x === undefined || x === null) return 1;
    if (y === undefined || y === null) return -1;
    return (x > y ? 1 : -1) * sortDir;
  });
  document.querySelector("#watchTable tbody").innerHTML = rows.map((r) => r.error ? `
    <tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td colspan="18" class="muted">取得エラー: ${esc(r.error)}</td>
    <td><button class="icon" data-del="${r.code}" title="削除">✕</button></td></tr>` : `
    <tr>
      <td><a href="charts.html?code=${r.code}">${esc(r.code)}</a></td>
      <td class="name-cell"><a href="${yahooUrl(r.code)}" target="_blank" rel="noopener" title="Yahoo!ファイナンスで開く">${esc(r.name)}<span class="ext">↗</span></a>
        ${r.name_en ? `<div class="en">${esc(r.name_en)}</div>` : ""}</td>
      <td class="num">${fmt.n(r.price, 1)}</td>
      <td class="num ${fmt.cls(r.change_pct)}">${fmt.signed(r.change_pct, 2)}%</td>
      <td class="num"><span class="score-bar ${fmt.cls(r.total_score)}">${fmt.signed(r.total_score)}</span></td>
      <td><span class="verdict ${r.verdict}">${{ buy: "買い", sell: "売り", hold: "様子見" }[r.verdict]}</span></td>
      <td class="num ${fmt.cls(r.tech)}">${fmt.signed(r.tech, 0)}</td>
      <td class="num ${fmt.cls(r.fund)}">${fmt.signed(r.fund, 0)}</td>
      <td class="num">${fmt.n(r.rsi, 0)}</td>
      <td title="%b ${r.pctb?.toFixed(2)}"><span class="pctb"><i style="left:calc(${Math.max(0, Math.min(1, r.pctb ?? 0.5)) * 100}% - 2px)"></i></span></td>
      <td class="num">${fmt.n(r.per, 1)}</td><td class="num">${fmt.n(r.pbr, 2)}</td>
      <td class="num">${fmt.n(r.roe, 1)}</td><td class="num">${fmt.n(r.roa, 1)}</td>
      <td class="num">${fmt.n(r.eps, 1)}</td><td class="num">${fmt.n(r.bps, 0)}</td>
      <td class="num">${fmt.n(r.dy, 2)}</td>
      <td class="num" title="${esc(r.merr || r.mdate || "")}">${fmt.shares(r.mbuy)}</td>
      <td class="num">${fmt.shares(r.msell)}</td>
      <td class="num">${fmt.n(r.mratio, 2)}</td>
      <td><button class="icon" data-del="${r.code}" title="監視から外す">✕</button></td>
    </tr>`).join("");
  const anyMeta = screen.results.find((r) => r.metrics?.period_end);
  const mdates = [...new Set(Object.values(margins).map((m) => m.date).filter(Boolean))];
  const qt = Object.values(quotes).map((q) => q.time).filter(Boolean).sort().pop();
  document.getElementById("tableNote").textContent =
    `現在値は ${qt ? fmt.time(qt) : "—"} 時点（データ元は約20分遅れ。取引時間外は直近の終値）。指標は最新決算（${anyMeta ? `${anyMeta.metrics.basis || ""} 期末 ${anyMeta.metrics.period_end}` : "—"}）と現在値から算出。` +
    `信用残は週次公表値（${mdates.join("・") || "—"} 時点）。列見出しクリックで並べ替え。`;
}

document.querySelector("#watchTable thead").addEventListener("click", (e) => {
  const k = e.target.dataset.sort;
  if (!k) return;
  sortDir = sortKey === k ? -sortDir : -1;
  sortKey = k;
  renderTable();
});

document.querySelector("#watchTable tbody").addEventListener("click", async (e) => {
  const code = e.target.dataset.del;
  if (!code || !confirm(`${code} を監視銘柄から外しますか？`)) return;
  await api.send("DELETE", `/api/watchlist/${code}`);
  await api.send("POST", "/api/refresh");
  updatePrices();
});

document.getElementById("addForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("addCode");
  try {
    await api.send("POST", "/api/watchlist", { code: input.value.trim().toUpperCase() });
    input.value = "";
    toast("追加しました。データ取得中…", 3000);
    await api.send("POST", "/api/refresh");
    await Promise.all([updatePrices(), updateMargins()]);
  } catch (err) { toast(`追加できません: ${esc(err.message)}`); }
});

document.getElementById("refreshBtn").addEventListener("click", async () => {
  await api.send("POST", "/api/refresh");
  updatePrices();
});

// ------------------------------------------------------------------ 信用残（週次なので1時間ごと）
async function updateMargins() {
  const m = await api.get("/api/margin");
  margins = Object.fromEntries(m.items.map((x) => [x.code, x]));
  if (screen) renderTable();
}

// ------------------------------------------------------------------ ニュース
async function updateNews() {
  const n = await api.get("/api/news");
  newsItems = n.items;
  renderNews();
}

function renderNews() {
  const items = newsFilter === "related" ? newsItems.filter((i) => i.related?.length) : newsItems;
  document.getElementById("news").innerHTML = items.length ? items.map((i) => `
    <li class="${i.related?.length ? "related" : ""}">
      <a href="${esc(i.link)}" target="_blank" rel="noopener">${esc(i.title)}</a>
      <div class="meta">${esc(i.source)} ・ ${fmt.time(i.published)}
        ${(i.related || []).map((c) => `<span class="tag">#${esc(c)}</span>`).join("")}</div>
    </li>`).join("") : '<li class="muted">ニュースがありません</li>';
}

document.getElementById("newsTabs").addEventListener("click", (e) => {
  if (!e.target.dataset.f) return;
  newsFilter = e.target.dataset.f;
  document.querySelectorAll("#newsTabs button").forEach((b) => b.classList.toggle("active", b === e.target));
  renderNews();
});

// ------------------------------------------------------------------ 売買
async function updateAccount() {
  const [acc, ord, auto] = await Promise.all([api.get("/api/account"), api.get("/api/orders"), api.get("/api/autotrade")]);
  document.getElementById("brokerInfo").innerHTML =
    acc.broker === "paper" ? '<span class="badge">模擬売買（実際の発注は行われません）</span>' : '<span class="badge on">SBI証券</span>';
  const pos = Object.entries(acc.positions || {});
  document.getElementById("account").innerHTML = acc.error ? `<span class="muted">${esc(acc.error)}</span>` : `
    <dl class="kv"><dt>現金</dt><dd>${fmt.n(acc.cash)}円</dd><dt>株式評価額</dt><dd>${fmt.n(acc.stock_value)}円</dd>
    <dt>合計</dt><dd><b>${fmt.n(acc.total)}円</b></dd></dl>
    ${pos.length ? `<table style="margin-top:6px"><tr><th>銘柄</th><th class="num">株数</th><th class="num">取得単価</th><th class="num">損益</th></tr>
      ${pos.map(([c, p]) => `<tr><td>${esc(c)} ${esc(p.name || "")}</td><td class="num">${fmt.n(p.quantity)}</td>
        <td class="num">${fmt.n(p.avg_price, 1)}</td><td class="num ${fmt.cls(p.pnl)}">${fmt.signed(p.pnl, 0)}</td></tr>`).join("")}</table>` : ""}`;
  document.getElementById("orders").innerHTML = ord.orders.length ? `<table>
    <tr><th>日時</th><th>銘柄</th><th>売買</th><th class="num">株数</th><th class="num">約定</th><th>状態</th><th>理由</th></tr>
    ${ord.orders.slice(0, 30).map((o) => `<tr><td>${fmt.time(o.created_at)}</td><td>${esc(o.code)}</td>
      <td class="${o.side === "buy" ? "up" : "down"}">${o.side === "buy" ? "買" : "売"}</td><td class="num">${fmt.n(o.quantity)}</td>
      <td class="num">${fmt.n(o.filled_price, 1)}</td><td>${esc(o.status)} <span class="muted">${esc(o.message)}</span></td>
      <td class="muted">${esc(o.reason)}</td></tr>`).join("")}</table>` : '<span class="muted">注文履歴はありません</span>';
  const btn = document.getElementById("autoBtn");
  btn.textContent = auto.enabled ? "ON → OFFにする" : "OFF → ONにする";
  btn.className = auto.enabled ? "buy small" : "small";
  btn.dataset.enabled = auto.enabled;
  const label = { dry_run: "提案", filled: "約定", rejected: "却下", pending: "待機", error: "エラー",
    skipped_market_closed: "時間外", skipped_daily_limit: "上限" };
  document.getElementById("autoLog").innerHTML = auto.log.length ? auto.log.slice(0, 50).map((a) =>
    `<div>${fmt.time(a.time)} [${label[a.status] || a.status}] ${esc(a.code)} ${esc(a.name)}
      <span class="${a.side === "buy" ? "up" : "down"}">${a.side === "buy" ? "買" : "売"}${fmt.n(a.quantity)}株</span>
      <span class="muted">${esc(a.reason)}</span></div>`).join("") : '<span class="muted">記録なし</span>';
}

document.getElementById("autoBtn").addEventListener("click", async (e) => {
  const on = e.target.dataset.enabled !== "true";
  if (on && !confirm("自動売買をONにします。シグナルに応じて自動で発注されます。よろしいですか？")) return;
  await api.send("POST", `/api/autotrade/${on ? "on" : "off"}`);
  updateAccount();
  renderStatus();
});

document.getElementById("orderForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const body = { code: f.code.trim().toUpperCase(), side: f.side, quantity: Number(f.quantity), order_type: f.order_type,
    limit_price: f.limit_price ? Number(f.limit_price) : null };
  if (!confirm(`${body.code} を ${body.quantity}株 ${body.side === "buy" ? "買い" : "売り"}（${body.order_type === "market" ? "成行" : `指値 ${body.limit_price}円`}）で注文しますか？`)) return;
  try {
    const o = await api.send("POST", "/api/orders", body);
    toast(`注文 ${esc(o.status)}：${esc(o.code)} ${o.quantity}株 ${o.filled_price ? `@${fmt.n(o.filled_price, 1)}` : ""} ${esc(o.message)}`);
  } catch (err) { toast(`注文エラー: ${esc(err.message)}`); }
  updateAccount();
});

// ------------------------------------------------------------------ 起動
(async () => {
  const s = await api.get("/api/status");
  every(s.price_interval, updatePrices);   // 既定 60秒
  every(s.news_interval, updateNews);      // 既定 600秒
  every(3600, updateMargins);
})();
