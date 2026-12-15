// worker/contact.js - お問い合わせフォームの受け付け（POST /api/contact）
//
// Cloudflare の Email Routing の「メール送信」機能（send_email バインディング）で、運営者のメールに直接送る。
// 外部のフォームサービスを通さないので、送信先のメールアドレスはページにもリポジトリにも書かない。
//
// 必要な設定（Cloudflare の管理画面）:
//   1. lifetime-money.com で Email Routing を有効にする
//   2. 送信先のメールアドレス（運営者の Gmail）を「宛先アドレス」に登録し、確認メールのリンクを押す
//   3. Worker「lifetime」の「変数とシークレット」に、シークレット CONTACT_TO（送信先のメールアドレス）を追加する
import { EmailMessage } from 'cloudflare:email';

const SITE_NAME = 'Lifetime Money';
const FROM_ADDRESS = 'contact@lifetime-money.com';
const ALLOWED_ORIGINS = ['https://lifetime-money.com', 'https://www.lifetime-money.com'];

const LIMITS = { name: 100, email: 200, topic: 100, message: 5000 };
const EMAIL_RE = /^[^\s@<>()",;:\\]+@[^\s@<>()",;:\\]+\.[^\s@<>()",;:\\]+$/;

function redirect(request, path) {
  return Response.redirect(new URL(path, request.url).toString(), 303);
}

// UTF-8 の文字列を base64 にする（日本語の件名・本文用）
function b64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const encodeHeader = (s) => `=?UTF-8?B?${b64(s)}?=`;
const wrap76 = (s) => s.replace(/.{1,76}/g, '$&\r\n');
const oneLine = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim();

function buildMime({ to, replyTo, subject, body }) {
  const headers = [
    `From: ${encodeHeader(`${SITE_NAME} お問い合わせフォーム`)} <${FROM_ADDRESS}>`,
    `To: <${to}>`,
    `Reply-To: <${replyTo}>`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@lifetime-money.com>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
  ];
  return `${headers.join('\r\n')}\r\n\r\n${wrap76(b64(body))}`;
}

export async function handleContact(request, env) {
  if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });

  // 自分のサイトのフォームから送られたものだけを受け付ける
  // （Origin が届かないブラウザもあるため、ない場合は通す。あるのに別のサイトなら断る）
  const origin = request.headers.get('Origin');
  const self = new URL(request.url).origin;
  if (origin && origin !== self && !ALLOWED_ORIGINS.includes(origin)) {
    console.warn('contact: rejected origin', origin, 'self', self);
    return new Response('Forbidden', { status: 403 });
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return redirect(request, '/contact/error/?r=form');
  }

  // 人には見えない入力欄に何か入っていたら、機械による迷惑送信とみなして、送らずに完了ページへ
  if (oneLine(form.get('_honey'))) return redirect(request, '/contact/thanks/');

  const name = oneLine(form.get('name')).slice(0, LIMITS.name);
  const email = oneLine(form.get('email')).slice(0, LIMITS.email);
  const topic = oneLine(form.get('topic')).slice(0, LIMITS.topic) || 'その他';
  const message = String(form.get('message') || '').replace(/\r\n?/g, '\n').trim().slice(0, LIMITS.message);
  const agreed = form.get('agree') === 'yes';

  if (!name || !EMAIL_RE.test(email) || !message || !agreed) return redirect(request, '/contact/error/?r=input');
  if (!env.CONTACT_TO || !env.CONTACT_EMAIL) {
    console.error('contact: CONTACT_TO secret or CONTACT_EMAIL binding is not configured');
    return redirect(request, `/contact/error/?r=${!env.CONTACT_TO ? 'no-secret' : 'no-binding'}`);
  }

  const sentAt = new Date().toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });
  const body = [
    `${SITE_NAME} のお問い合わせフォームから送信がありました。`,
    'このメールに返信すると、送信者のメールアドレスに返信できます。',
    '',
    `お名前　　：${name}`,
    `メール　　：${email}`,
    `種類　　　：${topic}`,
    `送信日時　：${sentAt}`,
    '',
    '―― お問い合わせ内容 ――',
    message,
    '',
  ].join('\n');

  try {
    const raw = buildMime({ to: env.CONTACT_TO, replyTo: email, subject: `【${SITE_NAME}】お問い合わせ：${topic}`, body });
    await env.CONTACT_EMAIL.send(new EmailMessage(FROM_ADDRESS, env.CONTACT_TO, raw));
  } catch (e) {
    // 失敗の理由（宛先が未確認、Email Routing が未有効など）を管理画面のログで確認できるよう出力する
    console.error('contact: send failed', e && e.message);
    return redirect(request, '/contact/error/?r=send');
  }

  return redirect(request, '/contact/thanks/');
}
