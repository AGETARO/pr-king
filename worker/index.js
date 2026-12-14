// worker/index.js - サイトの入口（Cloudflare Workers）
//
// 静的に書き出したサイト（./out）を配信する前に、URL を正式なドメインへそろえる。
//   - 旧URL（*.workers.dev）と www 付きのURLへのアクセスは、https://lifetime-money.com の同じページへ 301 で転送する
//     （検索の評価・すでに貼られたリンクを新しいドメインへ引き継ぐため）
//   - POST /api/contact はお問い合わせフォームの受け付け（worker/contact.js）
//   - それ以外はそのまま静的ファイルを返す（public/_redirects の転送もここで適用される）
import { handleContact } from './contact.js';

const CANONICAL_HOST = 'lifetime-money.com';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname;

    // Google Search Console の所有権確認ファイル（/google<英数字>.html）は転送しない。
    // 旧URLのプロパティの所有権を確認し直されたときに、転送のせいで失敗しないようにするため。
    // 静的ファイルの配信側が「.html」を省いたURL（/google<英数字>）へ同じホスト内で案内するので、そちらも対象にする。
    if (/^\/google[0-9a-z]+(\.html)?$/.test(url.pathname)) {
      return env.ASSETS.fetch(request);
    }

    if (host.endsWith('.workers.dev') || host === `www.${CANONICAL_HOST}`) {
      url.protocol = 'https:';
      url.hostname = CANONICAL_HOST;
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === '/api/contact') {
      return handleContact(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};
