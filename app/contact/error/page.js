// app/contact/error/page.js - お問い合わせを送信できなかったとき（検索結果には出さない）
import ContactErrorDetail from '../../../components/ContactErrorDetail';

export const metadata = {
  title: 'お問い合わせを送信できませんでした',
  robots: { index: false, follow: true },
  alternates: { canonical: '/contact/error/' },
};

export default function ContactErrorPage() {
  return (
    <div className="gizmodo-main-container">
      <article className="gizmodo-article-container" style={{ maxWidth: 820, margin: '0 auto' }}>
        <h1 className="gizmodo-post-title">お問い合わせを送信できませんでした</h1>
        <div className="gizmodo-post-body">
          <p>申し訳ありません。入力内容に不足があったか、一時的な不具合のため、お問い合わせを送信できませんでした。</p>
          <p>お手数ですが、お名前・メールアドレス・お問い合わせ内容・プライバシーポリシーへの同意を確認のうえ、もう一度お送りください。</p>
          <ContactErrorDetail />
        </div>
      </article>
    </div>
  );
}
