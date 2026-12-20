// lib/promos.js - アフィリエイトバナー（もしもアフィリエイト・A8.net）の定義
// 新しいバナーは、ここに1件追加し、<PromoBanner id="..." /> で表示します。
// width / height は画像の実寸（不明な場合は省略可）。
export const PROMOS = {
  // IOSマネーセミナー（120x600）。サイドバー
  seminar: {
    href: '//af.moshimo.com/af/c/click?a_id=5993658&p_id=1715&pc_id=3242&pl_id=24578',
    img: '//image.moshimo.com/af-img/1057/000000024578.jpg',
    impression: '//i.moshimo.com/af/i/impression?a_id=5993658&p_id=1715&pc_id=3242&pl_id=24578',
    width: 120,
    height: 600,
    alt: '広告：IOSマネーセミナーの案内',
  },
  // Square（728x90）。現在はどこにも表示していない（旧サイトのコードのため。使う場合は Lifetime Money サイトで取り直す）
  wideA: {
    href: '//af.moshimo.com/af/c/click?a_id=5915324&p_id=1151&pc_id=1733&pl_id=89425',
    img: '//image.moshimo.com/af-img/0400/000000089425.png',
    impression: '//i.moshimo.com/af/i/impression?a_id=5915324&p_id=1151&pc_id=1733&pl_id=89425',
    width: 728,
    height: 90,
    alt: '広告バナー',
  },
  // 楽天市場（468x60）。トップページ・楽天市場の記事
  wideB: {
    href: '//af.moshimo.com/af/c/click?a_id=5993602&p_id=54&pc_id=54&pl_id=620',
    img: '//image.moshimo.com/af-img/0032/000000000620.gif',
    impression: '//i.moshimo.com/af/i/impression?a_id=5993602&p_id=54&pc_id=54&pl_id=620',
    width: 468,
    height: 60,
    alt: '広告バナー',
  },
  // ネット印刷（300x250）。サイドバー下部・ネット印刷の記事
  rect: {
    href: '//af.moshimo.com/af/c/click?a_id=5993607&p_id=7685&pc_id=22248&pl_id=95902',
    img: '//image.moshimo.com/af-img/6249/000000095902.png',
    impression: '//i.moshimo.com/af/i/impression?a_id=5993607&p_id=7685&pc_id=22248&pl_id=95902',
    width: 300,
    height: 250,
    alt: '広告バナー',
  },
  // 不動産SHOPナカジツ 不動産売却・査定の相談（300x250）。サイドバー上部・スマホの記事中盤
  rectB: {
    href: '//af.moshimo.com/af/c/click?a_id=5993605&p_id=7883&pc_id=22847&pl_id=98073',
    img: '//image.moshimo.com/af-img/6249/000000098073.jpg',
    impression: '//i.moshimo.com/af/i/impression?a_id=5993605&p_id=7883&pc_id=22847&pl_id=98073',
    width: 300,
    height: 250,
    alt: '広告バナー',
  },
  // 楽天トラベル観光体験（728x90。サイドバーでは幅に合わせて自動で縮小）
  wideC: {
    href: '//af.moshimo.com/af/c/click?a_id=5993604&p_id=7792&pc_id=22581&pl_id=97459',
    img: '//image.moshimo.com/af-img/0032/000000097459.png',
    impression: '//i.moshimo.com/af/i/impression?a_id=5993604&p_id=7792&pc_id=22581&pl_id=97459',
    width: 728,
    height: 90,
    alt: '広告：楽天トラベル 観光体験',
  },
  // 楽天トラベル（300x250）。サイドバーの一番上
  travel: {
    href: '//af.moshimo.com/af/c/click?a_id=5993657&p_id=55&pc_id=55&pl_id=629',
    img: '//image.moshimo.com/af-img/0032/000000000629.gif',
    impression: '//i.moshimo.com/af/i/impression?a_id=5993657&p_id=55&pc_id=55&pl_id=629',
    width: 300,
    height: 250,
    alt: '広告：楽天トラベル',
  },
  // A8.net（おせち・年末の食品／300x250）。年末の過ごし方の記事
  osechiA8: {
    href: 'https://px.a8.net/svt/ejp?a8mat=4BGSTD+23M2LU+5I2U+626XT',
    img: 'https://www29.a8.net/svt/bgt?aid=261124321127&wid=001&eno=01&mid=s00000025671001018000&mc=1',
    impression: 'https://www14.a8.net/0.gif?a8mat=4BGSTD+23M2LU+5I2U+626XT',
    width: 300,
    height: 250,
    alt: '広告：おせち・年末の食品',
  },
  // 楽天カード（320x50）。楽天カードの記事
  rakutenCard: {
    href: '//af.moshimo.com/af/c/click?a_id=5993603&p_id=7276&pc_id=20877&pl_id=91965',
    img: '//image.moshimo.com/af-img/5787/000000091965.gif',
    impression: '//i.moshimo.com/af/i/impression?a_id=5993603&p_id=7276&pc_id=20877&pl_id=91965',
    width: 320,
    height: 50,
    alt: '広告：楽天カード',
  },
  // A8.net（松井証券 iDeCo／300x250）。iDeCo の記事
  idecoBanner: {
    href: 'https://px.a8.net/svt/ejp?a8mat=4BIS2Q+2MNXYQ+3XCC+BYT9D',
    img: 'https://www28.a8.net/svt/bgt?aid=261216674159&wid=001&eno=01&mid=s00000018318002010000&mc=1',
    impression: 'https://www15.a8.net/0.gif?a8mat=4BIS2Q+2MNXYQ+3XCC+BYT9D',
    width: 300,
    height: 250,
    alt: '広告：松井証券のiDeCo',
  },
  // A8.net（ETC協同組合 ガソリンカード／300x200）。サイドバーの下部と事業者向けの記事で使う
  gasA8: {
    href: 'https://px.a8.net/svt/ejp?a8mat=4BGS1D+9KQ01E+3EV2+HW2Q9',
    img: 'https://www22.a8.net/svt/bgt?aid=261123313579&wid=001&eno=01&mid=s00000015923003005000&mc=1',
    impression: 'https://www17.a8.net/0.gif?a8mat=4BGS1D+9KQ01E+3EV2+HW2Q9',
    width: 300,
    height: 200,
    alt: '広告：ETC協同組合のガソリンカード（新設法人・個人事業主向け）',
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 記事本文（Markdown → HTML）の中に入れるバナーのHTML。
// <PromoBanner> と同じく「広告」表記・rel="sponsored nofollow"・表示計測用ピクセルを付ける。
// className で表示する画面幅を切り替える（promo-inline-mobile = スマホのみ。globals.css）。
export function renderPromoHtml(id, className = 'promo-inline promo-inline-mobile') {
  const p = PROMOS[id];
  if (!p) return '';
  const size = `${p.width ? ` width="${p.width}"` : ''}${p.height ? ` height="${p.height}"` : ''}`;
  return [
    `<aside class="${esc(className)}" aria-label="広告">`,
    '<div class="promo-inline-label">広告</div>',
    `<a href="${esc(p.href)}" rel="sponsored nofollow noopener" referrerpolicy="no-referrer-when-downgrade" attributionsrc target="_blank">`,
    `<img src="${esc(p.img)}" alt="${esc(p.alt || '広告バナー')}"${size} loading="lazy" style="border:none;max-width:100%;height:auto">`,
    '</a>',
    // 表示回数の計測用ピクセル。loading="lazy" のため、PC（非表示）では読み込まれず表示回数に数えない
    `<img src="${esc(p.impression)}" width="1" height="1" alt="" loading="lazy" style="border:none">`,
    '</aside>',
  ].join('');
}
