// scripts/eyecatch/render.cjs - 記事ごとのアイキャッチ画像（1600x900 JPEG）を生成する
//
// 使い方（プロジェクトのルートで）:
//   npm run eyecatch                 … specs.cjs にある全記事を public/images/eyecatch/ に生成
//   npm run eyecatch -- <slug> ...   … 指定した記事だけ生成
// 新しい記事を追加したら、specs.cjs にその記事の見出し・ラベル・イラストを1件足して実行する。
// 生成した画像は lib/posts.js が自動で使う（public/images/eyecatch/<slug>.jpg があれば最優先）。
//
// 必要なもの: Playwright（Chromium）。未導入なら  npm i -D playwright && npx playwright install chromium
// 文字は Noto Sans JP / Inter（devDependencies の @fontsource）を使う。
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { THEMES, SPECS } = require('./specs.cjs');

const W = 1600, H = 900;
const ROOT = path.join(__dirname, '../..');
const FONT_DIR = path.join(ROOT, 'node_modules/@fontsource');
const fontCss = ['noto-sans-jp/700.css', 'noto-sans-jp/900.css', 'inter/600.css', 'inter/800.css', 'inter/900.css', 'inter/900-italic.css']
  .filter((f) => fs.existsSync(path.join(FONT_DIR, f)))
  .map((f) => `@import url("file://${path.join(FONT_DIR, f)}");`).join('\n');

function html(slug, spec) {
  const t = THEMES[spec.theme];
  const longest = Math.max(...spec.lines.map((l) => [...l].length));
  const fs1 = longest <= 7 ? 104 : longest <= 9 ? 92 : longest <= 10 ? 80 : 74;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${fontCss}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:'Noto Sans JP',sans-serif;position:relative;background:linear-gradient(135deg,${t.bg[0]} 0%,${t.bg[1]} 100%);color:#fff}
.glow{position:absolute;border-radius:50%;filter:blur(90px)}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.10) 1.6px,transparent 1.6px);background-size:28px 28px;mask-image:linear-gradient(90deg,transparent 0%,#000 55%,#000 100%)}
.ring{position:absolute;border:2px solid rgba(255,255,255,.08);border-radius:50%}
.text{position:absolute;left:104px;top:0;bottom:0;width:760px;display:flex;flex-direction:column;justify-content:center;padding-top:30px}
.label{align-self:flex-start;font-family:Inter,'Noto Sans JP';font-weight:900;font-size:26px;letter-spacing:.14em;color:#12151c;background:${t.accent};padding:10px 22px;border-radius:999px;margin-bottom:34px}
h1{font-weight:900;font-size:${fs1}px;line-height:1.24;letter-spacing:.01em;text-shadow:0 6px 30px rgba(0,0,0,.25)}
h1 span{display:block;white-space:nowrap}
.bar{width:84px;height:8px;border-radius:4px;background:${t.accent};margin:38px 0 26px}
.sub{font-weight:700;font-size:32px;line-height:1.5;color:rgba(255,255,255,.86)}
.brand{position:absolute;left:104px;bottom:58px;font-family:Inter;font-weight:900;font-size:24px;letter-spacing:.04em;background:#000;color:#fff;padding:8px 20px;border-radius:999px;border:2px solid rgba(255,255,255,.18)}
.scene{position:absolute;right:30px;top:0;width:740px;height:900px}
</style></head><body>
<div class="glow" style="width:760px;height:760px;right:-120px;top:60px;background:${t.glow};opacity:.42"></div>
<div class="glow" style="width:520px;height:520px;left:-200px;bottom:-260px;background:${t.glow};opacity:.25"></div>
<div class="dots"></div>
<div class="ring" style="width:980px;height:980px;right:-240px;top:-40px"></div>
<div class="ring" style="width:680px;height:680px;right:-90px;top:110px"></div>
<div class="text">
  <div class="label">${spec.label}</div>
  <h1>${spec.lines.map((l) => `<span>${l}</span>`).join('')}</h1>
  <div class="bar"></div>
  <p class="sub">${spec.sub}</p>
</div>
<div class="brand">Lifetime Money</div>
<svg class="scene" viewBox="0 0 740 900" xmlns="http://www.w3.org/2000/svg">${spec.scene()}</svg>
</body></html>`;
}

(async () => {
  const only = process.argv.slice(2);
  const outDir = path.join(ROOT, 'public/images/eyecatch');
  fs.mkdirSync(outDir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'eyecatch-'));
  fs.mkdirSync(tmp, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const [slug, spec] of Object.entries(SPECS)) {
    if (only.length && !only.includes(slug)) continue;
    const file = path.join(tmp, `${slug}.html`);
    fs.writeFileSync(file, html(slug, spec));
    await page.goto(`file://${file}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => [...document.querySelectorAll('h1 span, .sub')].some((e) => e.getBoundingClientRect().right > 880));
    await page.screenshot({ path: path.join(outDir, `${slug}.jpg`), type: 'jpeg', quality: 86 });
    console.log(`${slug}${overflow ? '  ⚠ text overflows into scene' : ''}`);
  }
  await browser.close();
})();
