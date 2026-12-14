// worker/index.js - サイトの入口（Cloudflare Workers）
//
// 静的に書き出したサイト（./out）を配信する前に、URL を正式なドメインへそろえる。
//   - 旧URL（*.workers.dev）と www 付きのURLへのアクセスは、https://lifetime-money.com の同じページへ 301 で転送する
//     （検索の評価・すでに貼られたリンクを新しいドメインへ引き継ぐため）
//   - それ以外はそのまま静的ファイルを返す（public/_redirects の転送もここで適用される）
const CANONICAL_HOST = 'lifetime-money.com';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname;

    if (host.endsWith('.workers.dev') || host === `www.${CANONICAL_HOST}`) {
      url.protocol = 'https:';
      url.hostname = CANONICAL_HOST;
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }

    return env.ASSETS.fetch(request);
  },
};
