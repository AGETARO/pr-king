// scripts/promo/render-masker.cjs - 姉妹サービス「かおモザ・PR MAKER」の宣伝用バナーを生成する
//
// 使い方（プロジェクトのルートで）: node scripts/promo/render-masker.cjs
// 出力: public/images/promo/masker-300x250.png（2倍の解像度 600x500 で作成し、表示は300x250）
// 必要なもの: Playwright（Chromium）と devDependencies の @fontsource（Noto Sans JP・Inter）
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '../..');
const FONT_DIR = path.join(ROOT, 'node_modules/@fontsource');
const fontCss = ['noto-sans-jp/700.css', 'noto-sans-jp/900.css', 'inter/800.css', 'inter/900.css']
  .map((f) => `@import url("file://${path.join(FONT_DIR, f)}");`).join('\n');

// 写真の中の人物（顔の隠し方を3種類見せる: モザイク・ぼかし・スタンプ）
function person(cx, cy, s, shirt, face) {
  return `<g transform="translate(${cx} ${cy}) scale(${s})">
    <path d="M-62 120 C -62 60, 62 60, 62 120 Z" fill="${shirt}"/>
    ${face}
  </g>`;
}
function mosaicFace() {
  const cells = [];
  const colors = ['#f2c9a8', '#e8b892', '#f6d6bb', '#d9a37f', '#eec2a0', '#e1ad88'];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    cells.push(`<rect x="${-34 + c * 17}" y="${-34 + r * 17}" width="17" height="17" fill="${colors[(r * 4 + c * 3) % colors.length]}"/>`);
  }
  return `<g transform="translate(0 30)"><clipPath id="mc"><circle r="34"/></clipPath><g clip-path="url(#mc)">${cells.join('')}</g></g>`;
}
function blurFace() {
  return `<g transform="translate(0 30)"><circle r="34" fill="#f0c8a6" filter="url(#blur)"/><circle r="34" fill="#ffffff" opacity=".25" filter="url(#blur)"/></g>`;
}
function stampFace() {
  return `<g transform="translate(0 30)"><circle r="36" fill="#ffd34d" stroke="#f0a500" stroke-width="3"/>
    <circle cx="-12" cy="-6" r="5" fill="#3b2a00"/><circle cx="12" cy="-6" r="5" fill="#3b2a00"/>
    <path d="M-15 10 Q 0 24 15 10" fill="none" stroke="#3b2a00" stroke-width="5" stroke-linecap="round"/></g>`;
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${fontCss}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:600px;height:500px;overflow:hidden}
body{font-family:'Noto Sans JP',sans-serif;background:linear-gradient(150deg,#FFFACD 0%,#FAFAD2 55%,#F5DEB3 100%);color:#3E2C1C;position:relative}
.glow{position:absolute;width:420px;height:420px;border-radius:50%;filter:blur(70px);background:#DEB887;opacity:.45;right:-120px;top:-120px}
.tag{position:absolute;left:36px;top:30px;font-family:Inter,'Noto Sans JP';font-weight:900;font-size:20px;letter-spacing:.08em;color:#fff;background:#8B5E34;padding:6px 16px;border-radius:999px}
.brand{position:absolute;left:36px;top:84px;font-weight:900;font-size:30px;letter-spacing:.02em}
.brand small{display:block;font-family:Inter;font-weight:800;font-size:18px;color:#A0703F;letter-spacing:.12em;margin-top:2px}
h1{position:absolute;left:36px;top:180px;font-weight:900;font-size:35px;line-height:1.25;letter-spacing:.01em}
.points{position:absolute;left:36px;top:296px;font-weight:700;font-size:20px;line-height:1.7;color:#4A3726}
.points b{color:#A0703F}
.btn{position:absolute;left:36px;bottom:30px;font-weight:900;font-size:24px;color:#fff;background:linear-gradient(135deg,#B8874F,#7A4F2A);padding:14px 30px;border-radius:999px;box-shadow:0 8px 24px rgba(122,79,42,.35)}
.photo{position:absolute;right:30px;top:96px;width:236px;height:286px;background:#FFFFE0;border-radius:18px;border:8px solid #fff;box-shadow:0 18px 40px rgba(122,79,42,.3);transform:rotate(4deg);overflow:hidden}
</style></head><body>
<div class="glow"></div>
<div class="tag">無料・登録不要</div>
<div class="brand">かおモザ<small>PR MAKER</small></div>
<h1>写真の顔を<br>一瞬でモザイク</h1>
<div class="points"><b>✓</b> 顔を自動で見つけて隠す<br><b>✓</b> 広報文100字も自動で作成<br><b>✓</b> 画像はブラウザの中で処理</div>
<div class="btn">無料で使ってみる →</div>
<div class="photo">
<svg width="220" height="270" viewBox="0 0 220 270" xmlns="http://www.w3.org/2000/svg">
  <defs><filter id="blur"><feGaussianBlur stdDeviation="6"/></filter></defs>
  <rect width="220" height="270" fill="#FAFAD2"/>
  <rect y="190" width="220" height="80" fill="#DEB887"/>
  ${person(58, 70, 0.95, '#2f5d8c', mosaicFace())}
  ${person(160, 60, 0.95, '#c0392b', stampFace())}
  ${person(108, 150, 1.0, '#1f8a63', blurFace())}
</svg>
</div>
</body></html>`;

(async () => {
  const outDir = path.join(ROOT, 'public/images/promo');
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'promo-'));
  const file = path.join(tmp, 'masker.html');
  fs.writeFileSync(file, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 600, height: 500 }, deviceScaleFactor: 1 });
  await page.goto(`file://${file}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(outDir, 'masker-300x250.png') });
  await browser.close();
  console.log('saved public/images/promo/masker-300x250.png');
})();
