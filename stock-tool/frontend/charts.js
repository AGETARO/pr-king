// 指標グラフページ
const css = getComputedStyle(document.documentElement);
const C = {
  up: css.getPropertyValue("--up").trim(), down: css.getPropertyValue("--down").trim(),
  text: css.getPropertyValue("--text").trim(), muted: css.getPropertyValue("--muted").trim(),
  line: css.getPropertyValue("--line").trim(), panel: css.getPropertyValue("--panel").trim(),
  accent: "#4ea1ff", purple: "#c77dff", orange: "#ff9f43", warn: "#f5b942",
};
Chart.defaults.color = C.muted;
Chart.defaults.borderColor = C.line;
Chart.defaults.font.family = css.fontFamily;

const params = new URLSearchParams(location.search);
let code = params.get("code");
let screenData = null, cmpMetric = "per";

// ------------------------------------------------------------------ ローソク足など（lightweight-charts）
const LW = LightweightCharts;
const baseOpts = {
  layout: { background: { color: C.panel }, textColor: C.muted, fontFamily: css.fontFamily },
  grid: { vertLines: { color: C.line }, horzLines: { color: C.line } },
  rightPriceScale: { borderColor: C.line, minimumWidth: 70 },
  timeScale: { borderColor: C.line },
  crosshair: { mode: LW.CrosshairMode.Normal },
  localization: { locale: "ja-JP" },
  autoSize: true,
};
const mainChart = LW.createChart(document.getElementById("mainChart"), baseOpts);
const rsiChart = LW.createChart(document.getElementById("rsiChart"), { ...baseOpts, timeScale: { visible: false } });
const macdChart = LW.createChart(document.getElementById("macdChart"), baseOpts);

const candle = mainChart.addCandlestickSeries({
  upColor: C.up, downColor: C.down, borderUpColor: C.up, borderDownColor: C.down, wickUpColor: C.up, wickDownColor: C.down,
});
const volume = mainChart.addHistogramSeries({ priceScaleId: "vol", priceFormat: { type: "volume" } });
mainChart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
candle.priceScale().applyOptions({ scaleMargins: { top: 0.05, bottom: 0.22 } });
const line = (chart, color, extra = {}) => chart.addLineSeries({ color, lineWidth: 1, priceLineVisible: false, lastValueVisible: false, ...extra });
const bbU = line(mainChart, C.warn), bbL = line(mainChart, C.warn), bbM = line(mainChart, C.muted, { lineStyle: 2 });
const ma5 = line(mainChart, C.accent), ma25 = line(mainChart, C.purple), ma75 = line(mainChart, C.orange);
const rsiS = line(rsiChart, C.purple, { lastValueVisible: true, lineWidth: 2 });
[30, 70].forEach((v) => rsiS.createPriceLine({ price: v, color: C.muted, lineStyle: 2, lineWidth: 1, axisLabelVisible: true }));
const macdHist = macdChart.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false });
const macdS = line(macdChart, C.accent, { lastValueVisible: true }), sigS = line(macdChart, C.orange);

// 3つのチャートの表示範囲を連動させる
const charts = [mainChart, rsiChart, macdChart];
charts.forEach((src) => src.timeScale().subscribeVisibleLogicalRangeChange((r) => {
  if (!r) return;
  charts.filter((c) => c !== src).forEach((c) => c.timeScale().setVisibleLogicalRange(r));
}));

function pts(dates, arr) {
  return dates.map((t, i) => (arr[i] === null || arr[i] === undefined ? { time: t } : { time: t, value: arr[i] }));
}

async function loadChart() {
  const d = await api.get(`/api/stock/${code}/chart`);
  const s = d.series, t = d.dates;
  candle.setData(t.map((time, i) => ({ time, open: s.Open[i], high: s.High[i], low: s.Low[i], close: s.Close[i] })));
  volume.setData(t.map((time, i) => ({ time, value: s.Volume[i], color: s.Close[i] >= s.Open[i] ? C.up + "55" : C.down + "55" })));
  bbU.setData(pts(t, s.bb_upper)); bbL.setData(pts(t, s.bb_lower)); bbM.setData(pts(t, s.bb_mid));
  ma5.setData(pts(t, s.sma5)); ma25.setData(pts(t, s.sma25)); ma75.setData(pts(t, s.sma75));
  rsiS.setData(pts(t, s.rsi14));
  macdS.setData(pts(t, s.macd)); sigS.setData(pts(t, s.signal));
  macdHist.setData(t.map((time, i) => (s.hist[i] === null ? { time } : { time, value: s.hist[i], color: s.hist[i] >= 0 ? C.up + "99" : C.down + "99" })));
  // 直近120営業日を表示
  const n = t.length;
  mainChart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - 120), to: n + 2 });
  applyToggles();
}

function applyToggles() {
  const bb = document.getElementById("showBB").checked, ma = document.getElementById("showMA").checked;
  [bbU, bbL, bbM].forEach((x) => x.applyOptions({ visible: bb }));
  [ma5, ma25, ma75].forEach((x) => x.applyOptions({ visible: ma }));
}
document.getElementById("showBB").addEventListener("change", applyToggles);
document.getElementById("showMA").addEventListener("change", applyToggles);

// ------------------------------------------------------------------ 指標カード・根拠・信用残
let marginChart;
async function loadDetail() {
  const d = await api.get(`/api/stock/${code}`);
  const m = d.metrics || {};
  const q = (await api.get("/api/quotes")).quotes.find((x) => x.code === code);
  document.getElementById("title").innerHTML = `<a href="${yahooUrl(code)}" target="_blank" rel="noopener" title="Yahoo!ファイナンスで開く"><b>${esc(d.name)}</b><span class="ext">↗</span></a>
    ${d.name_en ? `<span class="name-en" style="margin-left:6px">${esc(d.name_en)}</span>` : ""}
    <span class="num" style="margin-left:8px">${fmt.n(q?.price ?? d.price, 1)}円</span>
    ${q ? `<span class="${fmt.cls(q.change)}">${fmt.signed(q.change, 1)}（${fmt.signed(q.change_pct, 2)}%）</span>` : ""}`;
  document.getElementById("period").textContent = m.period_end ? `${m.basis || ""} 期末 ${m.period_end}` : "";
  const cards = [
    ["総合スコア", fmt.signed(d.total_score), fmt.cls(d.total_score)],
    ["テクニカル", fmt.signed(d.technical.score, 0), fmt.cls(d.technical.score)],
    ["ファンダ", fmt.signed(d.fundamental.score, 0), fmt.cls(d.fundamental.score)],
    ["PER", fmt.n(m.per, 1) + "倍"], ["PBR", fmt.n(m.pbr, 2) + "倍"],
    ["ROE", fmt.n(m.roe, 1) + "%"], ["ROA", fmt.n(m.roa, 1) + "%"],
    ["EPS", fmt.n(m.eps, 1) + "円"], ["BPS", fmt.n(m.bps, 0) + "円"],
    ["配当利回り", fmt.n(m.dividend_yield, 2) + "%"], ["自己資本比率", fmt.n(m.equity_ratio, 1) + "%"],
    ["営業利益率", fmt.n(m.operating_margin, 1) + "%"], ["時価総額", fmt.yen(m.market_cap)],
    ["RSI(14)", fmt.n(d.technical.latest?.rsi14, 0)], ["%b", fmt.n(d.technical.latest?.bb_pct_b, 2)],
  ];
  document.getElementById("metrics").innerHTML = m.error
    ? `<span class="muted">決算データを取得できません: ${esc(m.error)}</span>`
    : cards.map(([l, v, c]) => `<div class="metric"><div class="label">${l}</div><div class="value ${c || ""}">${v}</div></div>`).join("");

  const sig = [...d.technical.signals.map((s) => ({ ...s, kind: "テク" })), ...d.fundamental.signals.map((s) => ({ ...s, kind: "ファンダ" }))];
  document.getElementById("signals").innerHTML = (d.bollinger_alert
    ? `<div class="alert-chip ${d.bollinger_alert.level}" style="margin-bottom:8px">ボリンジャー：${esc(d.bollinger_alert.message)}（%b ${d.bollinger_alert.pct_b}）</div>` : "") +
    (sig.length ? sig.map((s) => `<div><span class="${fmt.cls(s.points)} num" style="display:inline-block;width:36px">${fmt.signed(s.points, 0)}</span>
      <span class="muted">[${s.kind}]</span> ${esc(s.text)}</div>`).join("") : '<span class="muted">目立ったシグナルはありません</span>');

  const g = d.margin || {};
  document.getElementById("marginSrc").textContent = g.error ? "取得エラー" : `${g.source || ""}`;
  const h = g.history || [];
  marginChart?.destroy();
  marginChart = new Chart(document.getElementById("marginChart"), {
    data: {
      labels: h.map((x) => x.date.slice(5)),
      datasets: [
        { type: "bar", label: "信用買残", data: h.map((x) => x.buy), backgroundColor: C.up + "aa", yAxisID: "y" },
        { type: "bar", label: "信用売残", data: h.map((x) => x.sell), backgroundColor: C.down + "aa", yAxisID: "y" },
        { type: "line", label: "信用倍率", data: h.map((x) => x.ratio), borderColor: C.warn, backgroundColor: C.warn, yAxisID: "y1", tension: 0.2, pointRadius: 2 },
      ],
    },
    options: {
      maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
      plugins: { tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${c.dataset.yAxisID === "y1" ? fmt.n(c.raw, 2) + "倍" : fmt.shares(c.raw)}` } } },
      scales: {
        y: { ticks: { callback: (v) => fmt.n(v / 1e3) + "千" } },
        y1: { position: "right", grid: { drawOnChartArea: false }, title: { display: true, text: "倍率" } },
      },
    },
  });
}

// ------------------------------------------------------------------ 銘柄比較
let cmpChart, mapChart;
const metricLabel = { per: "PER（倍）", pbr: "PBR（倍）", roe: "ROE（%）", roa: "ROA（%）", dividend_yield: "配当利回り（%）", total_score: "総合スコア" };

function metricOf(r, k) { return k === "total_score" ? r.total_score : r.metrics?.[k]; }

function renderCompare() {
  const rows = screenData.results.filter((r) => !r.error);
  rows.sort((a, b) => (metricOf(b, cmpMetric) ?? -1e9) - (metricOf(a, cmpMetric) ?? -1e9));
  cmpChart?.destroy();
  cmpChart = new Chart(document.getElementById("cmpChart"), {
    type: "bar",
    data: {
      labels: rows.map((r) => `${r.code} ${r.name.slice(0, 6)}`),
      datasets: [{
        label: metricLabel[cmpMetric], data: rows.map((r) => metricOf(r, cmpMetric)),
        backgroundColor: rows.map((r) => (r.code === code ? C.accent : cmpMetric === "total_score" ? (r.total_score >= 0 ? C.up + "aa" : C.down + "aa") : C.muted + "88")),
      }],
    },
    options: {
      maintainAspectRatio: false, plugins: { legend: { display: false } },
      onClick: (_, el) => { if (el.length) selectCode(rows[el[0].index].code); },
    },
  });

  mapChart?.destroy();
  const pts2 = rows.filter((r) => r.metrics?.pbr != null && r.metrics?.roe != null);
  mapChart = new Chart(document.getElementById("mapChart"), {
    type: "scatter",
    data: {
      datasets: [{
        data: pts2.map((r) => ({ x: r.metrics.pbr, y: r.metrics.roe, r })),
        backgroundColor: pts2.map((r) => (r.code === code ? C.accent : C.warn + "bb")), pointRadius: 6,
      }],
    },
    options: {
      maintainAspectRatio: false, plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => `${c.raw.r.code} ${c.raw.r.name}  PBR ${c.raw.x}倍 / ROE ${c.raw.y}%` } },
      },
      scales: { x: { title: { display: true, text: "PBR（倍）" } }, y: { title: { display: true, text: "ROE（%）" } } },
      onClick: (_, el) => { if (el.length) selectCode(pts2[el[0].index].code); },
    },
  });
}

document.getElementById("cmpTabs").addEventListener("click", (e) => {
  if (!e.target.dataset.m) return;
  cmpMetric = e.target.dataset.m;
  document.querySelectorAll("#cmpTabs button").forEach((b) => b.classList.toggle("active", b === e.target));
  renderCompare();
});

// ------------------------------------------------------------------ 銘柄切替・定期更新
function selectCode(c) {
  code = c;
  document.getElementById("codeSel").value = c;
  history.replaceState(null, "", `?code=${c}`);
  refreshAll();
}

async function refreshAll() {
  await Promise.all([loadChart(), loadDetail()]);
  if (screenData) renderCompare();
}

(async () => {
  const st = await renderStatus();
  screenData = await api.get("/api/screen");
  code = code || st.watchlist[0];
  const sel = document.getElementById("codeSel");
  const names = Object.fromEntries(screenData.results.map((r) => [r.code, r.name]));
  const list = st.watchlist.includes(code) ? st.watchlist : [code, ...st.watchlist];
  sel.innerHTML = list.map((c) => `<option value="${c}">${c} ${esc(names[c] || "")}</option>`).join("");
  sel.value = code;
  sel.addEventListener("change", () => selectCode(sel.value));
  await refreshAll();
  // 1分ごとに最新値で更新
  setInterval(async () => {
    try {
      await renderStatus();
      screenData = await api.get("/api/screen");
      await refreshAll();
    } catch (e) { console.error(e); }
  }, st.price_interval * 1000);
})();
