// scripts/eyecatch/specs.cjs - 記事ごとのアイキャッチの中身（配色テーマ・ラベル・見出し・補足・イラスト）。
const P = require('./parts.cjs');

// Background themes (agency-style gradients, consistent per category)
const THEMES = {
  credit: { bg: ['#1d2b6b', '#0b1230'], glow: '#4f6cff', accent: '#d7ff3a' },
  smbc: { bg: ['#0f5c45', '#062a20'], glow: '#2fd39a', accent: '#d7ff3a' },
  nisa: { bg: ['#3a1f8f', '#120a3a'], glow: '#8b6cf0', accent: '#ffd34d' },
  saving: { bg: ['#d9572b', '#7a1f12'], glow: '#ffb259', accent: '#fff3c4' },
  furusato: { bg: ['#b3283a', '#4a0c18'], glow: '#ff7a6a', accent: '#ffd34d' },
  security: { bg: ['#0f3a4a', '#061820'], glow: '#3dd9c5', accent: '#3dd9c5' },
  business: { bg: ['#2b2f36', '#0d0f12'], glow: '#ffb259', accent: '#ffb259' },
  women: { bg: ['#b8466e', '#4d1430'], glow: '#ff9ec0', accent: '#ffe066' },
  brand: { bg: ['#16181d', '#000000'], glow: '#d7ff3a', accent: '#d7ff3a' },
  rates: { bg: ['#25324f', '#0b1222'], glow: '#ff8a4c', accent: '#ffb259' },
  travel: { bg: ['#1478b8', '#0a2f5c'], glow: '#6fd6ff', accent: '#ffd34d' },
  shopping: { bg: ['#c8102e', '#5a0614'], glow: '#ff6b6b', accent: '#fff3c4' },
  home: { bg: ['#1f6f6a', '#0a2c2a'], glow: '#7fe0c4', accent: '#ffd34d' },
  masker: { bg: ['#B8874F', '#5A3A1E'], glow: '#FFFACD', accent: '#FFFACD' },
  print: { bg: ['#3b3f9e', '#151640'], glow: '#ff7ab6', accent: '#d7ff3a' },
};

// Each spec: theme, label (lime pill), headline lines, sub line, scene (SVG in a 740x900 area)
const SPECS = {
  'amazon-prime-sale-best-buys': {
    theme: 'saving', label: 'SALE GUIDE', lines: ['大型セールの前に', '準備しておくこと'], sub: '買う前のチェックと狙い目の選び方',
    scene: () => P.cart({ x: 150, y: 330, s: 1.15 }) + P.parcel({ x: 260, y: 300, s: 0.9 }) + P.parcel({ x: 380, y: 230, s: 0.75, color: '#c98b52' }) + P.tag({ x: 80, y: 170, s: 1.1, text: 'SALE' }) + P.card({ x: 360, y: 560, w: 330, rot: -8, skin: 'navy', label: 'CARD' }) + P.sparkle({ x: 620, y: 200, s: 1.2, color: '#fff3c4' }),
  },
  'business-gasoline-card-etc-guide': {
    theme: 'business', label: 'FOR BUSINESS', lines: ['ガソリン代とETCを', '1枚で管理'], sub: '新設法人・個人事業主のための経費管理',
    scene: () => P.gasPump({ x: 120, y: 230, s: 1.15 }) + P.receipt({ x: 440, y: 180, s: 1, rot: 8 }) + P.card({ x: 300, y: 560, w: 360, rot: -10, skin: 'orange', label: 'BUSINESS', sub: 'ETC' }) + P.sparkle({ x: 640, y: 150, color: '#ffb259' }),
  },
  'credit-card-point-rate-calculation': {
    theme: 'credit', label: 'POINT RATE', lines: ['ポイント還元率は', 'こう計算する'], sub: '「200円で1ポイント」は何％？',
    scene: () => P.calculator({ x: 120, y: 200, s: 1.25 }) + P.card({ x: 330, y: 500, w: 380, rot: -9, skin: 'teal', label: 'POINT' }) + P.percentBadge({ x: 560, y: 260, r: 90 }) + P.coin({ x: 620, y: 470, r: 50 }),
  },
  'credit-card-security-guide': {
    theme: 'security', label: 'SECURITY', lines: ['カードの不正利用を', '防ぐ7つの習慣'], sub: 'もし被害に遭ったときの対処法まで',
    scene: () => P.card({ x: 70, y: 420, w: 430, rot: -12, skin: 'navy', label: 'SECURE' }) + P.shield({ x: 330, y: 170, s: 1.25 }) + P.lock({ x: 90, y: 150, s: 0.8 }) + P.sparkle({ x: 650, y: 560, color: '#3dd9c5' }),
  },
  'credit-card-student-guide': {
    theme: 'credit', label: 'FOR STUDENTS', lines: ['学生のはじめての', 'クレジットカード'], sub: '審査・国際ブランド・選び方を比較',
    scene: () => P.gradCap({ x: 300, y: 130, s: 1.1 }) + P.phone({ x: 110, y: 320, s: 1.05, screen: P.screenBars('#5b7cfa'), rot: -6 }) + P.card({ x: 330, y: 470, w: 380, rot: 8, skin: 'violet', label: 'STUDENT' }) + P.sparkle({ x: 640, y: 120 }),
  },
  'free-annual-fee-credit-card-comparison': {
    theme: 'credit', label: 'COMPARISON', lines: ['年会費無料カード', '3枚の違い'], sub: '還元率・特典・向いている人を比較',
    scene: () => P.card({ x: 90, y: 200, w: 400, rot: -16, skin: 'green', label: 'CARD A' }) + P.card({ x: 190, y: 330, w: 400, rot: -4, skin: 'black', label: 'CARD B' }) + P.card({ x: 290, y: 470, w: 400, rot: 8, skin: 'red', label: 'CARD C' }) + P.pill({ x: 590, y: 200, text: '年会費 ¥0', bg: '#d7ff3a', fs: 40 }),
  },
  'furusato-nozei-credit-card-year-end': {
    theme: 'furusato', label: 'FURUSATO NOZEI', lines: ['ふるさと納税は', 'クレカ払いが得'], sub: '年末の駆け込み前に確認したいこと',
    scene: () => P.gift({ x: 110, y: 330, s: 1.1, color: '#ff6b5a' }) + P.calendar({ x: 470, y: 150, s: 1.05 }) + P.card({ x: 330, y: 560, w: 370, rot: -10, skin: 'gold', label: 'GOLD' }) + P.coin({ x: 120, y: 260, r: 48 }) + P.sparkle({ x: 420, y: 140, color: '#ffd34d' }),
  },
  'how-to-become-white-hat-hacker-for-kids': {
    theme: 'security', label: 'IT EDUCATION', lines: ['ホワイトハッカーを', '目指す子の育て方'], sub: '論理的思考・ITの学び方・情報モラル',
    scene: () => P.laptop({ x: 190, y: 340, s: 1.08 }) + P.shield({ x: 400, y: 110, s: 0.8, color: '#d7ff3a' }) + P.sparkle({ x: 160, y: 230, color: '#3dd9c5', s: 1.2 }) + P.sparkle({ x: 640, y: 680, color: '#ff7ab6' }),
  },
  'how-to-choose-credit-card': {
    theme: 'credit', label: 'BASICS', lines: ['失敗しない', 'カードの選び方'], sub: 'はじめてでも迷わない7つのチェック',
    scene: () => P.checklist({ x: 330, y: 140, s: 1.2, rows: 5 }) + P.card({ x: 70, y: 470, w: 420, rot: -10, skin: 'navy', label: 'MY CARD' }) + P.sparkle({ x: 150, y: 250, s: 1.2 }),
  },
  'inflation-survival-saving-tips': {
    theme: 'saving', label: 'SAVING', lines: ['物価高に負けない', '家計の整え方'], sub: '固定費から見直す、続く節約術',
    scene: () => P.piggy({ x: 150, y: 330, s: 1.15 }) + P.coin({ x: 360, y: 220, r: 56 }) + P.coin({ x: 470, y: 160, r: 44 }) + P.coinStack({ x: 600, y: 740, n: 5, r: 60 }) + P.sparkle({ x: 160, y: 220, color: '#fff3c4' }),
  },
  'jcb-card-w-vs-smbc-card-nl': {
    theme: 'credit', label: 'COMPARISON', lines: ['JCB CARD W と', '三井住友カード(NL)'], sub: 'どっちがお得？ お店別に比較',
    scene: () => P.card({ x: 60, y: 210, w: 400, rot: -12, skin: 'navy', label: 'CARD W' }) + P.card({ x: 290, y: 470, w: 400, rot: 8, skin: 'green', label: 'CARD NL' }) + P.vsBadge({ x: 610, y: 330 }),
  },
  'junior-nisa-kids-investment-guide': {
    theme: 'nisa', label: 'EDUCATION FUND', lines: ['子どもの大学資金を', 'NISAでつくる'], sub: '学資保険との違いと始め方',
    scene: () => P.chart({ x: 220, y: 330, w: 460, h: 330 }) + P.gradCap({ x: 70, y: 160, s: 0.95, color: '#1a1240' }) + P.coinStack({ x: 160, y: 760, n: 4, r: 62 }) + P.sparkle({ x: 620, y: 220, color: '#ffd34d' }),
  },
  'new-nisa-guide-for-single-women': {
    theme: 'women', label: 'NEW NISA', lines: ['はじめての', '新NISA'], sub: '貯金だけで不安な人のための基本',
    scene: () => P.chart({ x: 160, y: 300, w: 480, h: 340, color: '#ffe066' }) + P.plant({ x: 140, y: 720, s: 1.3 }) + P.coin({ x: 560, y: 230, r: 58 }) + P.sparkle({ x: 260, y: 220, color: '#ffe066' }),
  },
  'nisa-creca-tsumitate-comparison-2026': {
    theme: 'nisa', label: 'CARD × NISA', lines: ['新NISAのクレカ積立', '還元率を比較'], sub: '証券会社とカードの組み合わせ',
    scene: () => P.chart({ x: 250, y: 170, w: 440, h: 320 }) + P.card({ x: 70, y: 470, w: 420, rot: -10, skin: 'violet', label: 'INVEST' }) + P.coin({ x: 600, y: 600, r: 56 }) + P.coin({ x: 520, y: 690, r: 42 }),
  },
  'personal-ict-security-guide': {
    theme: 'security', label: 'CYBER SECURITY', lines: ['家族で始める', 'セキュリティ対策'], sub: '子どもから50代まで、今日からできる基本',
    scene: () => P.phone({ x: 130, y: 230, s: 1.15, screen: P.screenLock(), rot: -8 }) + P.shield({ x: 380, y: 300, s: 1.05 }) + P.sparkle({ x: 620, y: 200, color: '#3dd9c5', s: 1.2 }),
  },
  'recommended-credit-cards-ranking': {
    theme: 'credit', label: 'RECOMMEND', lines: ['おすすめカード', '4枚を比較'], sub: '還元率・年会費・特典で選ぶ',
    scene: () => P.card({ x: 60, y: 160, w: 360, rot: -14, skin: 'green', label: 'CARD 1' }) + P.card({ x: 150, y: 290, w: 360, rot: -6, skin: 'navy', label: 'CARD 2' }) + P.card({ x: 240, y: 420, w: 360, rot: 2, skin: 'red', label: 'CARD 3' }) + P.card({ x: 330, y: 550, w: 360, rot: 10, skin: 'gold', label: 'CARD 4' }) + P.medal({ x: 600, y: 260, n: '4' }),
  },
  'single-food-cost-20000-saving-tips': {
    theme: 'saving', label: 'FOOD BUDGET', lines: ['一人暮らしの食費を', '月2万円に'], sub: '無理なく続く買い出しルール',
    scene: () => P.bag({ x: 140, y: 260, s: 1.2 }) + P.pill({ x: 520, y: 200, text: '¥20,000', bg: '#fff3c4', fs: 46 }) + P.card({ x: 360, y: 560, w: 340, rot: -10, skin: 'teal', label: 'CARD' }),
  },
  'single-woman-credit-card-budget-management': {
    theme: 'women', label: 'BUDGET', lines: ['カードの使いすぎを', '防ぐ家計管理'], sub: '毎月の請求額に驚かない5つの方法',
    scene: () => P.phone({ x: 280, y: 160, s: 1.15, screen: P.screenBars('#c9587a'), rot: 6 }) + P.card({ x: 60, y: 480, w: 400, rot: -12, skin: 'rose', label: 'MY CARD' }) + P.calendar({ x: 80, y: 150, s: 0.85, top: '#c9587a', big: '27', small: 'PAY' }),
  },
  'single-woman-financial-planner-consultation': {
    theme: 'women', label: 'CONSULTATION', lines: ['お金の悩みは', 'FPに相談'], sub: 'メリット・費用・選び方と注意点',
    scene: () => P.bubbles({ x: 120, y: 200, s: 1.15 }) + P.checklist({ x: 380, y: 520, s: 0.85, rows: 3, color: '#c9587a' }) + P.coin({ x: 160, y: 640, r: 60 }) + P.sparkle({ x: 620, y: 150, color: '#ffe066' }),
  },
  'single-woman-retirement-fund-guide': {
    theme: 'women', label: 'RETIREMENT', lines: ['おひとりさまの', '老後資金'], sub: 'いくら必要？ 試算と備え方',
    scene: () => P.clock({ x: 270, y: 290, r: 150 }) + P.coinStack({ x: 520, y: 760, n: 6, r: 64 }) + P.coinStack({ x: 380, y: 780, n: 3, r: 56 }) + P.plant({ x: 130, y: 780, s: 1.2 }) + P.sparkle({ x: 560, y: 180, color: '#ffe066' }),
  },
  'smbc-card-nl-vs-gold-vs-platinum-preferred': {
    theme: 'smbc', label: 'COMPARISON', lines: ['三井住友カード', '3つのランクを比較'], sub: 'NL・ゴールド・プラチナプリファードの損益分岐点',
    scene: () => P.card({ x: 70, y: 190, w: 390, rot: -14, skin: 'green', label: 'NL' }) + P.card({ x: 180, y: 340, w: 390, rot: -3, skin: 'gold', label: 'GOLD' }) + P.card({ x: 290, y: 490, w: 390, rot: 9, skin: 'platinum', label: 'PLATINUM' }) + P.sparkle({ x: 640, y: 210, s: 1.2 }),
  },
  'smbc-gold-100man-shugyo-guide': {
    theme: 'smbc', label: 'GOLD CHALLENGE', lines: ['ゴールド(NL)', '100万円修行'], sub: '対象外の支払いと達成ルート',
    scene: () => P.ring({ x: 430, y: 300, r: 140, pct: 0.78, color: '#f3d27a' }) + P.card({ x: 60, y: 500, w: 420, rot: -10, skin: 'gold', label: 'GOLD' }) + P.sparkle({ x: 160, y: 200, color: '#f3d27a', s: 1.3 }),
  },
  'kaomoza-pr-maker-guide': {
    theme: 'masker', label: 'PR TOOL', lines: ['写真の顔隠しと', '広報文づくりを数分で'], sub: 'PTA・サークル・企業・自治体の広報に',
    scene: () => P.phone({ x: 150, y: 190, s: 1.1, screen: P.screenLock(), rot: -6 }) + P.bubbles({ x: 380, y: 190, s: 0.9, c1: '#ffffff', c2: '#F5DEB3' }) + P.shield({ x: 470, y: 470, s: 0.8, color: '#FFFACD' }) + P.pill({ x: 220, y: 680, text: '無料・登録不要', bg: '#FFFACD', ink: '#3E2C1C', fs: 38 }) + P.sparkle({ x: 640, y: 140, color: '#FFFACD', s: 1.2 }),
  },
  'kakutei-shinkoku-stock-loss-year-end-2026': {
    theme: 'rates', label: 'TAX RETURN', lines: ['株の損出しは', '12月28日までに'], sub: '確定申告と節税額の早見表',
    scene: () => P.calendar({ x: 450, y: 140, s: 1.05, top: '#ff8a4c', big: '28', small: 'DEC' }) + P.receipt({ x: 120, y: 200, s: 1.05, rot: -6 }) + P.chart({ x: 300, y: 470, w: 360, h: 260, color: '#ffb259', bars: [0.85, 0.6, 0.72, 0.4, 0.55] }) + P.percentBadge({ x: 190, y: 640, r: 80, color: '#ffb259', text: '%' }) + P.sparkle({ x: 660, y: 120, color: '#ffb259' }),
  },
  'ideco-40s-50s-salaryman-tax-saving': {
    theme: 'nisa', label: 'iDeCo', lines: ['40代・50代の会社員', 'こそiDeCo'], sub: '節税額を年収・年齢別にシミュレーション',
    scene: () => P.coinStack({ x: 170, y: 760, n: 6, r: 62 }) + P.chart({ x: 290, y: 150, w: 420, h: 300, color: '#ffd34d' }) + P.calculator({ x: 400, y: 500, s: 0.95, text: '¥108K' }) + P.pill({ x: 220, y: 300, text: '今からでも間に合う', bg: '#ffd34d', fs: 36 }) + P.sparkle({ x: 660, y: 130, color: '#ffd34d', s: 1.2 }),
  },
  'furusato-onestop-deadline-0110': {
    theme: 'furusato', label: 'FURUSATO TAX', lines: ['ワンストップ特例は', '1月10日まで'], sub: '申請のやり方と、間に合わないときの確定申告',
    scene: () => P.furusatoIcon({ x: 150, y: 100, s: 0.92 }) + P.calendar({ x: 470, y: 150, s: 1.0, top: '#e2574c', big: '10', small: 'JAN' }) + P.phone({ x: 400, y: 450, s: 0.85, screen: P.screenLock(), rot: 8 }) + P.pill({ x: 250, y: 560, text: 'オンライン申請OK', bg: '#ffd34d', fs: 36 }) + P.sparkle({ x: 660, y: 120, color: '#ffd34d' }),
  },
  'new-nisa-2027-lump-sum-vs-monthly': {
    theme: 'nisa', label: 'NEW NISA 2027', lines: ['新NISA、一括？', '毎月の積み立て？'], sub: '2027年の360万円の枠の使い方',
    scene: () => P.nisaBadge({ x: 90, y: 130, s: 1.0 }) + P.chart({ x: 330, y: 190, w: 380, h: 280, color: '#ffd34d' }) + P.card({ x: 250, y: 560, w: 360, rot: -8, skin: 'red', label: 'CARD' }) + P.pill({ x: 560, y: 520, text: '360万円', bg: '#ffd34d', fs: 42 }) + P.sparkle({ x: 660, y: 130, color: '#ffd34d', s: 1.2 }),
  },
  'kaigo-hokenryo-2027-pension-savings': {
    theme: 'home', label: 'PENSION & CARE', lines: ['介護保険料が', '2027年度から上がる？'], sub: '年金が増えた人・老後資金がある人への影響',
    scene: () => P.kaigoIcon({ x: 120, y: 110, s: 1.0 }) + P.upArrow({ x: 520, y: 120, s: 1.0, color: '#ff8a4c' }) + P.coinStack({ x: 210, y: 790, n: 5, r: 58 }) + P.pill({ x: 520, y: 560, text: '13段階→22段階', bg: '#ffd34d', fs: 36 }) + P.sparkle({ x: 660, y: 330, color: '#ffd34d' }),
  },
  'stock-account-security': {
    theme: 'security', label: 'SECURITY', lines: ['証券口座の乗っ取りを', '防いでお金を守る'], sub: '今すぐ設定したい7つの対策',
    scene: () => P.phone({ x: 140, y: 180, s: 1.1, screen: P.screenLock(), rot: -6 }) + P.shield({ x: 430, y: 160, s: 1.0, color: '#3dd9c5' }) + P.chart({ x: 360, y: 500, w: 340, h: 240, color: '#3dd9c5' }) + P.pill({ x: 250, y: 700, text: '多要素認証をON', bg: '#3dd9c5', fs: 36 }) + P.sparkle({ x: 660, y: 140, color: '#3dd9c5' }),
  },
  'credit-card-leak-protection-business': {
    theme: 'security', label: 'SECURITY', lines: ['クレジットカードの', '情報漏えい対策'], sub: '会社員・個人事業主が自分のお金を守る',
    scene: () => P.card({ x: 170, y: 420, w: 380, rot: -10, skin: 'navy', label: 'BUSINESS' }) + P.lock({ x: 470, y: 170, s: 1.1, color: '#3dd9c5' }) + P.shield({ x: 520, y: 470, s: 0.8, color: '#3dd9c5' }) + P.pill({ x: 250, y: 260, text: '利用通知をON', bg: '#3dd9c5', fs: 38 }) + P.sparkle({ x: 660, y: 120, color: '#3dd9c5' }),
  },
  welcome: {
    theme: 'brand', label: 'ABOUT', lines: ['Lifetime Moneyとは'], sub: 'カードと家計の「どっちがお得？」に答える',
    scene: () => P.chart({ x: 300, y: 140, w: 400, h: 300 }) + P.card({ x: 60, y: 420, w: 400, rot: -10, skin: 'lime', label: 'LIFETIME' }) + P.shield({ x: 480, y: 470, s: 0.75, color: '#3dd9c5' }) + P.coin({ x: 160, y: 250, r: 56 }),
  },
  'year-end-money-tips-2026': {
    theme: 'furusato', label: 'YEAR-END TIPS', lines: ['年末年始を', 'お得に過ごす方法'], sub: '帰省の高速道路を安く・おせちの選び方',
    scene: () => P.gift({ x: 120, y: 360, s: 0.95, color: '#c0392b' }) + P.calendar({ x: 460, y: 140, s: 1.0, top: '#e2574c', big: '31', small: 'DEC' }) + P.card({ x: 330, y: 600, w: 340, rot: -8, skin: 'gold', label: 'ETC' }) + P.coin({ x: 140, y: 250, r: 50 }) + P.sparkle({ x: 400, y: 130, color: '#ffd34d', s: 1.2 }),
  },
  'rakuten-card-merits': {
    theme: 'shopping', label: 'CREDIT CARD', lines: ['楽天カードの', 'メリット7つ'], sub: '年会費無料・還元率1%・楽天市場でさらに得',
    scene: () => P.bag({ x: 380, y: 150, s: 0.9 }) + P.card({ x: 80, y: 420, w: 460, rot: -10, skin: 'red', label: 'CARD' }) + P.pill({ x: 220, y: 230, text: '年会費0円', bg: '#fff3c4', fs: 42 }) + P.coin({ x: 610, y: 640, r: 60 }) + P.sparkle({ x: 640, y: 150, color: '#fff3c4', s: 1.2 }),
  },
  'ideco-start-matsui-securities': {
    theme: 'nisa', label: 'iDeCo', lines: ['iDeCoを', 'これから始めよう'], sub: '節税しながら老後資金をつくる基本',
    scene: () => P.chart({ x: 250, y: 160, w: 440, h: 320, color: '#ffd34d' }) + P.coinStack({ x: 160, y: 760, n: 5, r: 62 }) + P.plant({ x: 330, y: 760, s: 1.1 }) + P.pill({ x: 560, y: 600, text: '掛金が全額控除', bg: '#ffd34d', fs: 36 }) + P.sparkle({ x: 160, y: 200, color: '#ffd34d', s: 1.2 }),
  },
  'houjin-etc-card-year-end': {
    theme: 'business', label: 'FOR BUSINESS', lines: ['年末年始の高速代を', '法人ETCカードで管理'], sub: '審査なしで作れる協同組合のETCカード',
    scene: () => P.calendar({ x: 430, y: 150, s: 1.0, top: '#ffb259', big: '26', small: 'DEC' }) + P.receipt({ x: 130, y: 180, s: 1.0, rot: -6 }) + P.card({ x: 240, y: 520, w: 400, rot: -8, skin: 'orange', label: 'ETC', sub: 'CORP' }) + P.pill({ x: 560, y: 470, text: '審査なし', bg: '#d7ff3a', fs: 40 }) + P.sparkle({ x: 120, y: 140, color: '#ffb259' }),
  },
  'square-card-payment-small-business': {
    theme: 'business', label: 'CASHLESS', lines: ['お店のカード決済を', 'Squareで始める'], sub: '手数料・入金のタイミング・導入の流れ',
    scene: () => P.phone({ x: 120, y: 200, s: 1.1, screen: P.screenBars('#ffb259'), rot: -6 }) + P.card({ x: 300, y: 520, w: 380, rot: -10, skin: 'navy', label: 'CARD' }) + P.pill({ x: 520, y: 220, text: '初期費用0円', bg: '#ffb259', fs: 40 }) + P.coin({ x: 560, y: 420, r: 56 }) + P.sparkle({ x: 640, y: 120, color: '#ffb259' }),
  },
  'ios-money-seminar-women': {
    theme: 'women', label: 'MONEY SEMINAR', lines: ['プロのFPから', '無料でお金を学ぶ'], sub: '女性向けマネーセミナーの内容と注意点',
    scene: () => P.bubbles({ x: 120, y: 180, s: 1.1 }) + P.book({ x: 300, y: 520, s: 0.95, color: '#c9587a' }) + P.pill({ x: 200, y: 640, text: '参加無料', bg: '#ffe066', fs: 40 }) + P.sparkle({ x: 640, y: 150, color: '#ffe066' }),
  },
  'rent-vs-buy-house-condo-by-region': {
    theme: 'home', label: 'HOUSING', lines: ['賃貸・マンション・', '戸建て、どれが得？'], sub: '関東・関西、都市部・地方で比較',
    scene: () => P.building({ x: 170, y: 200, s: 0.95 }) + P.house({ x: 370, y: 350, s: 0.9 }) + P.keyIcon({ x: 240, y: 720, s: 0.75 }) + P.pill({ x: 560, y: 230, text: '比較一覧', bg: '#ffd34d', fs: 40 }) + P.sparkle({ x: 640, y: 680, color: '#7fe0c4', s: 1.2 }),
  },
  'japan-rate-hike-mortgage-credit-card': {
    theme: 'rates', label: 'INTEREST RATE', lines: ['金利が上がると', '何が起こる？'], sub: '住宅ローン・カード・預金への影響',
    scene: () => P.chart({ x: 300, y: 130, w: 400, h: 300, color: '#ffb259' }) + P.house({ x: 70, y: 380, s: 0.8, roof: '#ff8a4c' }) + P.card({ x: 360, y: 560, w: 340, rot: -8, skin: 'navy', label: 'REVO' }) + P.percentBadge({ x: 170, y: 240, r: 80, color: '#ffb259' }),
  },
  'rakuten-travel-year-end-domestic-trip': {
    theme: 'travel', label: 'TRAVEL', lines: ['年末年始の国内旅行を', '楽天トラベルで予約'], sub: 'スーパーSALEと楽天カードでお得に',
    scene: () => P.suitcase({ x: 200, y: 280, s: 1.0 }) + P.plane({ x: 380, y: 200, s: 1.0 }) + P.calendar({ x: 470, y: 380, s: 0.9, top: '#1478b8', big: '31', small: 'DEC' }) + P.card({ x: 330, y: 610, w: 340, rot: -8, skin: 'red', label: 'CARD' }) + P.sparkle({ x: 120, y: 180, color: '#ffd34d', s: 1.2 }),
  },
  'rakuten-ichiba-christmas-year-end-sale': {
    theme: 'shopping', label: 'YEAR-END SALE', lines: ['楽天市場の', '年末セール攻略'], sub: 'クリスマス・年末の買い物でポイントを多く',
    scene: () => P.gift({ x: 100, y: 330, s: 1.0, color: '#2fb36b' }) + P.parcel({ x: 420, y: 470, s: 1.0 }) + P.tag({ x: 360, y: 200, s: 1.05, text: 'SALE', color: '#ffb259' }) + P.card({ x: 300, y: 640, w: 330, rot: -8, skin: 'red', label: 'CARD' }) + P.sparkle({ x: 140, y: 240, color: '#fff3c4', s: 1.3 }) + P.sparkle({ x: 640, y: 330, color: '#ffd34d' }),
  },
  'real-estate-sale-consultation-guide': {
    theme: 'home', label: 'REAL ESTATE', lines: ['マンション・戸建ては', 'まず売却相談から'], sub: '流れ・費用・仲介と買取の違い',
    scene: () => P.house({ x: 220, y: 260, s: 1.05 }) + P.keyIcon({ x: 520, y: 640, s: 0.9 }) + P.pill({ x: 520, y: 190, text: '無料査定', bg: '#ffd34d', fs: 40 }) + P.sparkle({ x: 120, y: 180, color: '#7fe0c4', s: 1.2 }),
  },
  'online-printing-business-cards-flyers': {
    theme: 'print', label: 'ONLINE PRINT', lines: ['ネット印刷で', '名刺・チラシを安く'], sub: '個人事業主・小さなお店の注文ガイド',
    scene: () => P.printer({ x: 140, y: 170, s: 1.15 }) + P.bizCards({ x: 360, y: 610, s: 1.0 }) + P.sparkle({ x: 620, y: 160, color: '#d7ff3a', s: 1.2 }),
  },
  'women-credit-card-reskilling-guide': {
    theme: 'women', label: 'RESKILLING', lines: ['学び直しの費用を', 'ポイントで軽く'], sub: '給付金とカードの組み合わせ方',
    scene: () => P.book({ x: 230, y: 170, s: 1.15, color: '#c9587a' }) + P.card({ x: 70, y: 500, w: 400, rot: -10, skin: 'rose', label: 'CARD' }) + P.coin({ x: 560, y: 560, r: 58 }) + P.sparkle({ x: 150, y: 220, color: '#ffe066', s: 1.2 }),
  },
};

module.exports = { THEMES, SPECS };
