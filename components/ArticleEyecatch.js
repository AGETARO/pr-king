// site/components/ArticleEyecatch.js - 記事冒頭のアイキャッチ画像
import React from 'react';

export default function ArticleEyecatch({ title, category, cluster, imageUrl }) {
  const finalImage = imageUrl || 'https://images.unsplash.com/photo-1556742044-3c52d6e88c62?auto=format&fit=crop&w=1200&q=80';
  // scripts/eyecatch で作った記事専用の画像は、見出し入りのオリジナル。外部の写真はクレジットを表示する。
  const isOriginal = finalImage.startsWith('/images/eyecatch/');

  return (
    <figure className="gizmodo-eyecatch-wrapper">
      <div className="gizmodo-eyecatch-image-box">
        <img
          src={finalImage}
          alt={isOriginal ? title : ''}
          className="gizmodo-eyecatch-img"
          width={isOriginal ? 1600 : undefined}
          height={isOriginal ? 900 : undefined}
          loading="eager"
        />
        {/* オリジナル画像には分類ラベルが入っているため、重ねて表示しない */}
        {!isOriginal && (
          <div className="gizmodo-eyecatch-badge-tag">
            {cluster || category || 'FEATURE'}
          </div>
        )}
      </div>
      {!isOriginal && (
        <figcaption className="gizmodo-eyecatch-caption">
          <span className="caption-text">{title}</span>
          <span className="caption-credit">Photo: Unsplash（イメージ画像）</span>
        </figcaption>
      )}
    </figure>
  );
}
