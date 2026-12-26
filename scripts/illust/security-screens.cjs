// scripts/illust/security-screens.cjs - セキュリティ記事用の「画面のイメージ」を生成する
// 実在の会社の画面ではなく、説明用に描いたオリジナルの図。社名は「〇〇証券」「〇〇カード」とする。
// 使い方: node scripts/illust/security-screens.cjs
// 出力: public/images/posts/<slug>/*.png
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '../..');
const FONT_DIR = path.join(ROOT, 'node_modules/@fontsource');
const fontCss = ['noto-sans-jp/400.css', 'noto-sans-jp/700.css', 'noto-sans-jp/900.css', 'inter/700.css', 'inter/800.css']
  .map((f) => `@import url("file://${path.join(FONT_DIR, f)}");`).join('\n');

const W = 760, H = 900;
const base = `${fontCss}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{font-family:'Noto Sans JP',Inter,sans-serif;background:linear-gradient(160deg,#eef2f7,#dfe6ef);color:#1e293b;position:relative}
.phone{position:absolute;left:50%;top:40px;transform:translateX(-50%);width:400px;height:820px;background:#111827;border-radius:56px;padding:16px;box-shadow:0 30px 60px rgba(15,23,42,.35)}
.screen{width:100%;height:100%;background:#f8fafc;border-radius:42px;overflow:hidden;position:relative}
.notch{position:absolute;left:50%;top:10px;transform:translateX(-50%);width:120px;height:28px;background:#111827;border-radius:16px;z-index:3}
.bar{height:64px;padding:22px 26px 0;font-size:15px;font-weight:700;display:flex;justify-content:space-between;color:#334155}
.title{padding:14px 24px 12px;font-size:22px;font-weight:900;border-bottom:1px solid #e2e8f0;background:#fff}
.note{position:absolute;right:26px;bottom:22px;font-size:15px;color:#64748b;font-weight:700;background:#fff;padding:6px 14px;border-radius:999px;border:1px solid #cbd5e1}
.call{position:absolute;background:#fff;border:3px solid #e2574c;color:#b91c1c;font-weight:900;font-size:19px;line-height:1.4;padding:10px 16px;border-radius:14px;box-shadow:0 10px 24px rgba(0,0,0,.15);max-width:230px}
.call.ok{border-color:#16a34a;color:#166534}
.stamp{position:absolute;font-weight:900;font-size:30px;color:#e2574c;border:5px solid #e2574c;border-radius:12px;padding:4px 16px;transform:rotate(-10deg);background:rgba(255,255,255,.85)}
`;
const page = (body, extra = '') => `<!doctype html><html><head><meta charset="utf-8"><style>${base}${extra}</style></head><body>${body}<div class="note">※ 説明用のイメージです</div></body></html>`;
const phone = (inner) => `<div class="phone"><div class="screen"><div class="notch"></div><div class="bar"><span>9:41</span><span>●●● 5G</span></div>${inner}</div></div>`;

const screens = {
  'stock-account-security': {
    'fake-sms.png': page(phone(`
      <div class="title">メッセージ</div>
      <div style="padding:20px 18px">
        <div style="font-size:14px;color:#64748b;text-align:center;margin-bottom:14px">今日 10:12</div>
        <div style="background:#e5e7eb;border-radius:22px 22px 22px 6px;padding:16px 18px;font-size:18px;line-height:1.65">
          【〇〇証券】お客様の口座で不審な取引を検知しました。<b style="color:#b91c1c">本日中に</b>本人確認をしないと口座を停止します。<br>
          <span style="color:#2563eb;text-decoration:underline">https://xx-shoken-login.example.com</span>
        </div>
      </div>`) + `
      <div class="stamp" style="left:60px;top:120px">偽物の例</div>
      <div class="call" style="left:16px;top:400px">① 急がせる・<br>おどす言葉</div>
      <div class="call" style="right:14px;top:455px">② 公式と違う<br>URL</div>
      <div class="call ok" style="left:200px;top:740px;max-width:360px">リンクは押さず、ブックマークや公式アプリから確認</div>`),
    'mfa-settings.png': page(phone(`
      <div class="title">セキュリティ設定</div>
      ${[
        ['ログイン時の追加認証（多要素認証）', 'ON', true],
        ['パスキー（顔・指紋）', '登録済み', true],
        ['ログイン通知メール', 'ON', true],
        ['取引・出金の通知', 'ON', true],
        ['出金先の口座', '本人名義に固定', true],
        ['パスワード', '他と使い回さない', false],
      ].map(([k, v, t]) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:20px 22px;border-bottom:1px solid #e2e8f0;background:#fff;font-size:17px">
        <span style="font-weight:700;max-width:220px;line-height:1.45">${k}</span>
        ${t ? `<span style="display:flex;align-items:center;gap:8px;color:#16a34a;font-weight:900">${v}<span style="width:50px;height:30px;border-radius:999px;background:#22c55e;position:relative;display:inline-block"><span style="position:absolute;right:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff"></span></span></span>`
             : `<span style="color:#2563eb;font-weight:900">${v}</span>`}
      </div>`).join('')}`) + `
      <div class="call ok" style="left:16px;top:200px">ここを全部<br>ONにする</div>`),
    'login-alert.png': page(phone(`
      <div class="title">メール</div>
      <div style="padding:18px 20px;background:#fff;margin:14px;border-radius:18px;border:1px solid #e2e8f0">
        <div style="font-size:14px;color:#64748b">〇〇証券 ・ 10:31</div>
        <div style="font-size:19px;font-weight:900;margin:8px 0 12px">新しい端末からログインがありました</div>
        <div style="font-size:16px;line-height:1.9;background:#f1f5f9;border-radius:12px;padding:12px 14px">
          日時：1月8日 10:30<br>端末：Windows / Chrome<br>場所：<b style="color:#b91c1c">海外（推定）</b>
        </div>
        <div style="font-size:16px;line-height:1.7;margin-top:12px">心当たりがない場合は、公式アプリから<b>すぐにパスワードを変更</b>し、お問い合わせ窓口へご連絡ください。</div>
      </div>`) + `
      <div class="call" style="left:16px;top:430px">心当たりのない<br>ログインに注意</div>
      <div class="call ok" style="right:14px;top:640px">すぐにパスワード変更<br>→ 証券会社に連絡</div>`),
  },
  'credit-card-leak-protection-business': {
    'card-alert.png': page(phone(`
      <div class="title">〇〇カード　利用通知</div>
      ${[
        ['コンビニ', '648円', '1月7日 08:12', false],
        ['交通系チャージ', '3,000円', '1月7日 07:55', false],
        ['ONLINE STORE（海外）', '89,800円', '1月7日 03:21', true],
        ['ONLINE STORE（海外）', '100円', '1月7日 03:18', true],
        ['スーパー', '2,314円', '1月6日 19:40', false],
      ].map(([n, a, d, bad]) => `<div style="display:flex;justify-content:space-between;padding:18px 22px;border-bottom:1px solid #e2e8f0;background:${bad ? '#fef2f2' : '#fff'}">
        <div><div style="font-size:17px;font-weight:700;${bad ? 'color:#b91c1c' : ''}">${n}</div><div style="font-size:14px;color:#64748b;margin-top:4px">${d}</div></div>
        <div style="font-size:19px;font-weight:900;${bad ? 'color:#b91c1c' : ''}">${a}</div></div>`).join('')}`) + `
      <div class="call" style="left:12px;top:260px">深夜の海外利用に<br>心当たりがない</div>
      <div class="call" style="right:12px;top:520px">直前の少額は<br>「試し打ち」の<br>ことがある</div>
      <div class="call ok" style="left:190px;top:760px;max-width:380px">すぐにカード会社に連絡 → 利用停止</div>`),
    'three-d-secure.png': page(phone(`
      <div class="title">本人認証（3Dセキュア）</div>
      <div style="padding:26px 24px;background:#fff;margin:16px;border-radius:18px;border:1px solid #e2e8f0">
        <div style="font-size:16px;color:#475569;line-height:1.8">ご利用店舗：〇〇オンラインショップ<br>ご利用金額：5,480円</div>
        <div style="font-size:18px;font-weight:900;margin:22px 0 12px">登録の電話番号に届いた<br>ワンタイムパスワードを入力</div>
        <div style="display:flex;gap:10px">${'482915'.split('').map(c => `<div style="width:46px;height:58px;border:2px solid #94a3b8;border-radius:10px;display:flex;align-items:center;justify-content:center;font-family:Inter;font-weight:800;font-size:26px">${c}</div>`).join('')}</div>
        <div style="margin-top:24px;background:#2563eb;color:#fff;text-align:center;padding:16px;border-radius:12px;font-weight:900;font-size:18px">認証する</div>
      </div>`) + `
      <div class="call ok" style="left:12px;top:180px">ネットの買い物は<br>ここで本人確認</div>
      <div class="call" style="right:12px;top:600px;max-width:280px">買い物をしていないのに<br>届いたら入力しない</div>`),
    'statement-check.png': page(phone(`
      <div class="title">〇〇カード　ご利用明細（1月）</div>
      <div style="padding:14px 22px;background:#fff;font-size:15px;color:#475569;border-bottom:1px solid #e2e8f0">事業用カード ・ 毎週月曜に確認</div>
      ${[
        ['クラウド会計ソフト', '1,980円', '✓', false],
        ['ネット広告', '12,000円', '✓', false],
        ['ガソリンスタンド', '6,420円', '✓', false],
        ['DIGITAL SERVICE', '1,200円', '?', true],
        ['事務用品（通販）', '4,180円', '✓', false],
        ['DIGITAL SERVICE', '1,200円', '?', true],
      ].map(([n, a, m, bad]) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:17px 22px;border-bottom:1px solid #e2e8f0;background:${bad ? '#fff7ed' : '#fff'}">
        <span style="font-size:17px;font-weight:700">${n}</span>
        <span style="display:flex;gap:14px;align-items:center"><b style="font-size:18px">${a}</b><span style="width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:900;color:#fff;background:${bad ? '#f97316' : '#22c55e'}">${m}</span></span></div>`).join('')}`) + `
      <div class="call" style="left:10px;top:470px">知らない名前の<br>少額の定期払い</div>
      <div class="call ok" style="right:10px;top:640px;max-width:320px">領収書と照らし合わせ、<br>分からないものは問い合わせ</div>`),
  },
};

(async () => {
  const browser = await chromium.launch();
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'illust-'));
  for (const [slug, files] of Object.entries(screens)) {
    const outDir = path.join(ROOT, 'public/images/posts', slug);
    fs.mkdirSync(outDir, { recursive: true });
    for (const [name, html] of Object.entries(files)) {
      const file = path.join(tmp, name + '.html');
      fs.writeFileSync(file, html);
      const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
      await p.goto(`file://${file}`, { waitUntil: 'load' });
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: path.join(outDir, name) });
      await p.close();
      console.log('saved', path.join('public/images/posts', slug, name));
    }
  }
  await browser.close();
})();
