'use client';
// components/ContactErrorDetail.js - お問い合わせの送信エラー画面の補足
// - 原因の種類（worker/contact.js が ?r= に付ける）を表示する。問い合わせを受けたときの原因調査用
// - 「戻る」はブラウザの「戻る」と同じ動きにして、入力した内容が残るようにする
import React, { useEffect, useState } from 'react';

const REASONS = {
  input: '入力内容の不足（お名前・メールアドレス・お問い合わせ内容・同意のいずれか）',
  form: '送信データを読み取れませんでした',
  'no-secret': 'サイトの設定の不足（送信先）',
  'no-binding': 'サイトの設定の不足（メール送信機能）',
  send: 'メールの送信処理に失敗しました',
};

export default function ContactErrorDetail() {
  const [code, setCode] = useState('');
  useEffect(() => {
    try {
      setCode(new URLSearchParams(window.location.search).get('r') || '');
    } catch {
      setCode('');
    }
  }, []);

  const back = (e) => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      e.preventDefault();
      window.history.back();
    }
  };

  return (
    <>
      {code && (
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          エラーの種類：{REASONS[code] || code}（コード：{code}）
        </p>
      )}
      <p>
        <a href="/contact/" onClick={back}>お問い合わせフォームへ戻る（入力した内容は残ります）</a>
      </p>
    </>
  );
}
