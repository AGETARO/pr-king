// 共通ユーティリティ（Ajax / 表示フォーマット / 通知）
const api = {
  async get(path) {
    const r = await fetch(path, { cache: "no-store" });
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.json();
  },
  async send(method, path, body) {
    const r = await fetch(path, {
      method, headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.detail ? (typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail)) : r.status);
    return data;
  },
};

const fmt = {
  n(v, d = 0) {
    if (v === null || v === undefined || Number.isNaN(v)) return "—";
    return Number(v).toLocaleString("ja-JP", { minimumFractionDigits: d, maximumFractionDigits: d });
  },
  signed(v, d = 1) {
    if (v === null || v === undefined) return "—";
    return (v > 0 ? "+" : "") + fmt.n(v, d);
  },
  cls(v) { return v > 0 ? "up" : v < 0 ? "down" : ""; },
  // 億円・兆円表記
  yen(v) {
    if (v === null || v === undefined) return "—";
    const a = Math.abs(v);
    if (a >= 1e12) return fmt.n(v / 1e12, 2) + "兆円";
    if (a >= 1e8) return fmt.n(v / 1e8, 0) + "億円";
    return fmt.n(v) + "円";
  },
  shares(v) {
    if (v === null || v === undefined) return "—";
    return Math.abs(v) >= 1e4 ? fmt.n(v / 1e3) + "千株" : fmt.n(v) + "株";
  },
  time(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
  },
};

// Yahoo!ファイナンスの個別銘柄ページ
function yahooUrl(code) {
  return `https://finance.yahoo.co.jp/quote/${encodeURIComponent(code)}.T`;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function toast(html, ms = 8000) {
  let box = document.getElementById("toasts");
  if (!box) { box = document.createElement("div"); box.id = "toasts"; document.body.appendChild(box); }
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = html;
  box.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

function desktopNotify(title, body) {
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") new Notification(title, { body });
}

// 指定間隔で fn を呼ぶ。即時に1回実行し、タブ復帰時にも更新する
function every(seconds, fn) {
  const run = () => fn().catch((e) => console.error(e));
  run();
  setInterval(run, seconds * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) run(); });
}

async function renderStatus() {
  const s = await api.get("/api/status");
  const el = document.getElementById("status");
  if (!el) return s;
  el.innerHTML = `
    ${s.data_mode === "demo" ? '<span class="badge demo">デモデータ</span>' : '<span class="badge">実データ</span>'}
    <span class="badge ${s.market_open ? "on" : "off"}">${s.market_open ? "立会中" : "取引時間外"}</span>
    <span>売買: ${s.broker === "paper" ? "模擬売買" : "SBI証券"}</span>
    <span>自動売買: <b class="${s.autotrade_enabled ? "up" : "muted"}">${s.autotrade_enabled ? "ON" : "OFF"}</b></span>
    <span>株価更新 ${fmt.time(s.quotes_at)}</span>
    <span>ニュース更新 ${fmt.time(s.news_at)}</span>`;
  return s;
}
