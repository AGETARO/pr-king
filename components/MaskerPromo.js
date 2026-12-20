// components/MaskerPromo.js - 姉妹サービス「かおモザ・PR MAKER」（https://masker.lifetime-money.com/）の宣伝エリア
// 運営者自身のサービスの案内なので、ASPの広告とは分けて「運営者のサービス」と表示する。
// 画像は scripts/promo/render-masker.cjs で生成（public/images/promo/masker-300x250.png）。
import React from 'react';

const URL = 'https://masker.lifetime-money.com/';
const IMG = '/images/promo/masker-300x250.png';

export default function MaskerPromo({ variant = 'sidebar' }) {
  if (variant === 'footer') {
    return (
      <section className="masker-promo-footer" aria-label="運営者のサービスのご案内">
        <a href={URL} target="_blank" rel="noopener" className="masker-promo-footer-img">
          <img src={IMG} alt="かおモザ・PR MAKER：写真の顔を一瞬でモザイク" width={300} height={250} loading="lazy" />
        </a>
        <div className="masker-promo-footer-body">
          <span className="masker-promo-label">運営者のサービス</span>
          <p className="masker-promo-title">かおモザ・PR MAKER</p>
          <p className="masker-promo-desc">
            SNSやお便りに載せる写真の「顔出しNG」を、ワンクリックで解決。写真の顔を自動で見つけて、モザイク・ぼかし・スタンプで隠せます。
            SNS向けの広報文（約100字）の作成もおまかせ。無料・登録不要で、画像はブラウザの中で処理されます。
          </p>
          <a href={URL} target="_blank" rel="noopener" className="masker-promo-btn">無料で使ってみる →</a>
        </div>
      </section>
    );
  }

  return (
    <div className="gizmodo-ad-box masker-promo-side" style={{ textAlign: 'center' }}>
      <span className="ad-corner-tag">運営者のサービス</span>
      <a href={URL} target="_blank" rel="noopener" style={{ display: 'inline-block', maxWidth: '100%' }}>
        <img
          src={IMG}
          alt="かおモザ・PR MAKER：写真の顔を一瞬でモザイク。無料・登録不要"
          width={300}
          height={250}
          style={{ border: 'none', maxWidth: '100%', height: 'auto' }}
          loading="lazy"
        />
      </a>
    </div>
  );
}
