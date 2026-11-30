# 日本株 分析・売買ツール

東証銘柄をテクニカル／ファンダメンタルの両面から分析し、買い・売り候補の抽出、
ボリンジャーバンドの接近通知、指標・信用残の表示、市場ニュースの収集を行うツールです。
売買は模擬売買（ペーパートレード）で動き、SBI証券への発注と自動売買は今後実装できる構成になっています。

## 起動

```bash
cd stock-tool
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # 監視銘柄・閾値などを編集
uvicorn backend.main:app --port 8000
```

- ダッシュボード: http://localhost:8000/
- 指標グラフ: http://localhost:8000/charts.html
- 全銘柄: http://localhost:8000/market.html
- API 一覧: http://localhost:8000/docs

ネットに出られない環境で画面を確認するときは `DATA_MODE=demo` で擬似データを使えます。

## 機能

| 機能 | 内容 | 更新間隔 |
|---|---|---|
| 株価 | Yahoo Finance（yfinance）の1分足から現在値・前日比 | 60秒（`PRICE_INTERVAL`） |
| テクニカル分析 | RSI(14)、MACD、ボリンジャー(20日±2σ)、移動平均(5/25/75日)のクロス、ストキャスティクス、出来高急増を加点方式でスコア化 | 60秒 |
| ファンダメンタル分析 | 最新決算（直近4四半期のTTM、なければ通期）から EPS・BPS・ROE・ROA・PER・PBR・配当利回り・自己資本比率・営業利益率を計算し、割安性・収益性でスコア化 | 決算データは6時間キャッシュ |
| 買い・売り候補 | 総合スコア = テクニカル×0.6 + ファンダ×0.4。+20以上を買い候補、-20以下を売り候補に表示 | 60秒 |
| ボリンジャー通知 | %b が `BB_ALERT_THRESHOLD`（既定 0.9）以上または 0.1 以下になった銘柄を画面上部・トースト・デスクトップ通知で表示 | 60秒 |
| 信用残 | JPX が週次で公表する信用買残・売残・信用倍率（Yahoo!ファイナンスの信用残ページから取得） | 1時間（元データは週1回更新） |
| ニュース | Yahoo!ニュース経済 RSS、Google ニュース経由で Yahoo!ファイナンス・日経・Bloomberg・SBI証券関連の見出し。監視銘柄に関係する記事に印を付ける | 600秒（`NEWS_INTERVAL`） |
| 指標グラフ | ローソク足＋ボリンジャー＋移動平均＋出来高、RSI、MACD、信用残推移、銘柄間の指標比較、PBR×ROEマップ | 60秒 |
| 全銘柄一覧 | プライム・スタンダード・グロースの全内国株について、テク・ファンダ・RSI・%b・PER・PBR・ROE・ROA・EPS・BPS・配当・信用残を一覧表示。絞り込み・並べ替え・CSV出力。銘柄一覧と信用残は JPX の公開ファイル、株価・決算は Yahoo Finance | 起動時と大引け後（15:45以降）に自動更新。決算は7日キャッシュ（初回取得は数時間） |
| 売買 | 模擬売買（100株単位、成行/指値、現金300万円から開始）。口座・注文履歴は `data/paper_account.json` | — |
| 自動売買（土台） | スコアに応じた発注ルール、1注文の上限金額、1日の注文数上限、取引時間チェック。OFF の間は提案のみ記録 | 60秒 |

画面の更新はブラウザからの Ajax（fetch）で行い、サーバー側も同じ間隔でバックグラウンド取得してキャッシュします。

## 構成

```
backend/
  main.py               API サーバー（FastAPI）と定期処理
  config.py             設定（.env）
  providers/            外部データ取得: market（株価・決算） margin（信用残） news（RSS） demo（擬似データ）
  analysis/             technical（指標計算・スコア） fundamental（ROE等の計算・スコア） screener（候補抽出）
  trading/              broker（模擬売買 / SBI 雛形） autotrader（自動売買エンジン）
frontend/               index.html（ダッシュボード） charts.html（指標グラフ） vendor/（Chart.js, Lightweight Charts）
tests/                  pytest
```

## SBI証券・自動売買について

- SBI証券は個人向けの公式発注 API を公開していないため、`trading/broker.py` の `SBIBroker` は雛形です。
  実装する場合はブラウザ自動操作（Playwright 等）でログイン→注文→注文照会を行う形になります。
  利用規約、デバイス認証、取引パスワードの保管方法を確認したうえで進めてください。
- 自動売買のルールは `trading/autotrader.py` の `AutoTrader.decide()` を差し替えて調整します。
  `AUTOTRADE_ENABLED=true` か画面のボタンで ON にした場合のみ発注し、`BROKER=paper` の間は模擬口座への発注です。

## 注意

- 株価・決算・信用残は Yahoo Finance / Yahoo!ファイナンスの公開ページから取得しています。
  ページ構造の変更で取得できなくなることがあり、その場合は画面に取得エラーと表示されます。
  アクセス頻度はキャッシュで抑えていますが、各サイトの利用規約の範囲でお使いください。
- スコアや候補は機械的な計算による参考値です。投資判断はご自身の責任で行ってください。
