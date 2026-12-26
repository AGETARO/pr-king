// scripts/eyecatch/parts.cjs - アイキャッチ用のイラスト部品（SVG）。
// 実在するカード会社のロゴ・券面デザインは使わず、汎用的な形だけで描く。
let uid = 0;
const id = (p) => `${p}${++uid}`;

// ---------- credit card ----------
const CARD_SKINS = {
  black: ['#2b2f36', '#0d0f12', '#9aa3ad'],
  navy: ['#2f4fa8', '#14245a', '#c8d6ff'],
  green: ['#1f8a63', '#0b4a35', '#c9f2df'],
  gold: ['#f3d27a', '#b7862a', '#5a3e0a'],
  platinum: ['#e9edf2', '#9aa5b3', '#2c3440'],
  silver: ['#f4f6f8', '#c3cad3', '#33404f'],
  red: ['#e2574c', '#9c1f2e', '#ffe0dc'],
  rose: ['#f2a7b8', '#c9587a', '#fff1f5'],
  violet: ['#8b6cf0', '#4126a6', '#ece6ff'],
  orange: ['#ffb259', '#e2672a', '#fff3e4'],
  teal: ['#3cc2c9', '#0f6f86', '#e3fbfd'],
  lime: ['#d7ff3a', '#93c400', '#1b2400'],
};
function card({ x = 0, y = 0, w = 420, rot = 0, skin = 'navy', label = '', sub = '' }) {
  const h = w * 0.63;
  const [c1, c2, ink] = CARD_SKINS[skin] || CARD_SKINS.navy;
  const g = id('cg'), s = id('cs'), sh = id('csh'), cp = id('cc');
  const r = w * 0.055;
  return `<g transform="translate(${x} ${y}) rotate(${rot} ${w / 2} ${h / 2})">
  <defs>
    <linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
    <linearGradient id="${s}" x1="0" y1="0" x2="1" y2="0.6"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="${sh}" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="${w * 0.05}" stdDeviation="${w * 0.045}" flood-color="#000" flood-opacity=".32"/></filter>
    <clipPath id="${cp}"><rect width="${w}" height="${h}" rx="${r}"/></clipPath>
  </defs>
  <rect width="${w}" height="${h}" rx="${r}" fill="url(#${g})" filter="url(#${sh})"/>
  <g clip-path="url(#${cp})"><path d="M0 ${h * 0.72} C ${w * 0.35} ${h * 0.5}, ${w * 0.65} ${h * 1.0}, ${w} ${h * 0.6} L ${w} ${h} L 0 ${h} Z" fill="#fff" opacity=".07"/>
  <circle cx="${w * 0.92}" cy="${h * 0.05}" r="${w * 0.33}" fill="#fff" opacity=".06"/></g>
  <rect width="${w}" height="${h}" rx="${r}" fill="url(#${s})"/>
  <rect x="${w * 0.08}" y="${h * 0.34}" width="${w * 0.14}" height="${h * 0.21}" rx="${w * 0.018}" fill="${skin === 'gold' ? '#f4efe2' : '#e8c46a'}"/>
  <path d="M${w * 0.08} ${h * 0.41} h${w * 0.14} M${w * 0.08} ${h * 0.48} h${w * 0.14} M${w * 0.15} ${h * 0.34} v${h * 0.21}" stroke="${skin === 'gold' ? '#b9ae94' : '#b08a2e'}" stroke-width="${w * 0.006}"/>
  <g fill="none" stroke="${ink}" stroke-width="${w * 0.011}" stroke-linecap="round" opacity=".85">
    <path d="M${w * 0.3} ${h * 0.37} a${w * 0.03} ${w * 0.03} 0 0 1 0 ${h * 0.15}"/>
    <path d="M${w * 0.33} ${h * 0.33} a${w * 0.05} ${w * 0.05} 0 0 1 0 ${h * 0.23}"/>
    <path d="M${w * 0.36} ${h * 0.29} a${w * 0.07} ${w * 0.07} 0 0 1 0 ${h * 0.31}"/>
  </g>
  ${label ? `<text x="${w * 0.08}" y="${h * 0.2}" font-family="Inter" font-weight="800" font-size="${w * 0.062}" letter-spacing="${w * 0.004}" fill="${ink}">${label}</text>` : ''}
  <text x="${w * 0.08}" y="${h * 0.8}" font-family="Inter" font-weight="600" font-size="${w * 0.05}" letter-spacing="${w * 0.008}" fill="${ink}" opacity=".9">•••• •••• •••• ${sub || '2026'}</text>
  <rect x="${w * 0.74}" y="${h * 0.62}" width="${w * 0.17}" height="${h * 0.17}" rx="${w * 0.02}" fill="${ink}" opacity=".22"/>
  <path d="M${w * 0.76} ${h * 0.75} l${w * 0.04} -${h * 0.08} l${w * 0.03} ${h * 0.05} l${w * 0.03} -${h * 0.06}" fill="none" stroke="${ink}" stroke-opacity=".5" stroke-width="${w * 0.008}" stroke-linecap="round" stroke-linejoin="round"/>
</g>`;
}

// ---------- generic soft shadow filter ----------
function shadowDef(fid, d = 18, o = 0.25) {
  return `<filter id="${fid}" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="${d * 0.6}" stdDeviation="${d}" flood-color="#0b1020" flood-opacity="${o}"/></filter>`;
}

// ---------- coin ----------
function coin({ x, y, r = 46, color = '#f5c542', mark = '¥' }) {
  const g = id('cn');
  return `<g transform="translate(${x} ${y})"><defs><radialGradient id="${g}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff6cf"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="#b9861b"/></radialGradient></defs>
  <ellipse cy="${r * 0.18}" rx="${r}" ry="${r}" fill="#a87515"/>
  <circle r="${r}" fill="url(#${g})"/><circle r="${r * 0.76}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="${r * 0.07}"/>
  <text y="${r * 0.36}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${r * 1.0}" fill="#8a5b06">${mark}</text></g>`;
}
function coinStack({ x, y, n = 4, r = 48 }) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const cy = y - i * r * 0.32;
    s += `<g transform="translate(${x} ${cy})"><ellipse cy="${r * 0.2}" rx="${r}" ry="${r * 0.42}" fill="#a87515"/><ellipse rx="${r}" ry="${r * 0.42}" fill="#f5c542"/><ellipse rx="${r * 0.72}" ry="${r * 0.28}" fill="none" stroke="#fff3c4" stroke-width="3" opacity=".7"/></g>`;
  }
  return s;
}

// ---------- rising chart (bars + line) ----------
function chart({ x, y, w = 420, h = 300, color = '#d7ff3a', bars = [0.3, 0.45, 0.55, 0.72, 0.92] }) {
  const f = id('sh');
  const bw = w / (bars.length * 1.6);
  let b = '', pts = [];
  bars.forEach((v, i) => {
    const bx = 40 + i * bw * 1.6, bh = (h - 70) * v;
    b += `<rect x="${bx}" y="${h - 30 - bh}" width="${bw}" height="${bh}" rx="8" fill="#ffffff" opacity="${0.35 + i * 0.13}"/>`;
    pts.push([bx + bw / 2, h - 30 - bh - 22]);
  });
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  const last = pts[pts.length - 1];
  return `<g transform="translate(${x} ${y})"><defs>${shadowDef(f)}</defs>
  <rect width="${w}" height="${h}" rx="28" fill="#ffffff" fill-opacity=".12" stroke="#fff" stroke-opacity=".35" stroke-width="2" filter="url(#${f})"/>
  ${b}<path d="${d}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${last[0]}" cy="${last[1]}" r="14" fill="${color}" stroke="#fff" stroke-width="5"/>
  <path d="M${last[0] - 30} ${last[1] - 42} l30 -26 l30 26" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 6)"/></g>`;
}

// ---------- shield ----------
function shield({ x, y, s = 1, color = '#3dd9c5' }) {
  const g = id('shg'), f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#0d5f73"/></linearGradient>${shadowDef(f, 20, .35)}</defs>
  <path d="M120 0 L235 40 V130 C235 210 180 262 120 290 C60 262 5 210 5 130 V40 Z" fill="url(#${g})" filter="url(#${f})"/>
  <path d="M120 22 L215 55 V130 C215 198 170 242 120 266" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="6"/>
  <path d="M72 145 l35 35 l68 -75" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
function lock({ x, y, s = 1, color = '#ffd34d' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 14, .3)}</defs>
  <path d="M40 90 V60 a60 60 0 0 1 120 0 V90" fill="none" stroke="#e8edf5" stroke-width="22" stroke-linecap="round"/>
  <rect x="0" y="85" width="200" height="150" rx="26" fill="${color}" filter="url(#${f})"/>
  <circle cx="100" cy="148" r="20" fill="#5b4206"/><rect x="92" y="150" width="16" height="44" rx="8" fill="#5b4206"/></g>`;
}

// ---------- smartphone ----------
function phone({ x, y, s = 1, screen = '' , rot = 0}) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><defs>${shadowDef(f, 22, .35)}</defs>
  <rect width="200" height="400" rx="34" fill="#12151c" filter="url(#${f})"/>
  <rect x="12" y="14" width="176" height="372" rx="24" fill="#f7f9fc"/>
  <rect x="78" y="24" width="44" height="10" rx="5" fill="#12151c"/>${screen}</g>`;
}
function screenBars(color = '#5b7cfa') {
  return `<text x="32" y="80" font-family="Inter" font-weight="800" font-size="20" fill="#12151c">¥ 48,200</text>
  <rect x="32" y="94" width="90" height="8" rx="4" fill="#cfd6e4"/>
  ${[0.5, 0.8, 0.35, 0.65, 0.45].map((v, i) => `<rect x="${36 + i * 28}" y="${300 - v * 150}" width="18" height="${v * 150}" rx="6" fill="${color}" opacity="${0.45 + i * 0.1}"/>`).join('')}
  <rect x="32" y="320" width="136" height="40" rx="20" fill="${color}"/><text x="100" y="346" text-anchor="middle" font-family="Inter" font-weight="800" font-size="15" fill="#fff">BUDGET</text>`;
}
function screenLock() {
  return `<circle cx="100" cy="170" r="60" fill="#e6f7f5"/><path d="M78 168 V150 a22 22 0 0 1 44 0 V168" fill="none" stroke="#0f8f80" stroke-width="10"/><rect x="68" y="166" width="64" height="48" rx="10" fill="#0f8f80"/>
  ${[0, 1, 2, 3].map((i) => `<circle cx="${55 + i * 30}" cy="270" r="9" fill="#0f8f80"/>`).join('')}<rect x="40" y="310" width="120" height="16" rx="8" fill="#cfd6e4"/>`;
}

// ---------- gift box ----------
function gift({ x, y, s = 1, color = '#e2574c' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 20, .3)}</defs>
  <rect x="10" y="90" width="300" height="210" rx="16" fill="${color}" filter="url(#${f})"/>
  <rect x="0" y="50" width="320" height="70" rx="14" fill="${color}"/><rect x="0" y="50" width="320" height="70" rx="14" fill="#fff" opacity=".12"/>
  <rect x="140" y="50" width="40" height="250" fill="#ffd34d"/><rect x="10" y="150" width="300" height="0" />
  <path d="M160 52 C 110 -20, 60 20, 100 52 Z M160 52 C 210 -20, 260 20, 220 52 Z" fill="#ffd34d"/>
  <path d="M10 120 h300" stroke="#000" stroke-opacity=".12" stroke-width="6"/></g>`;
}

// ---------- calendar ----------
function calendar({ x, y, s = 1, top = '#e2574c', big = '31', small = 'DEC' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 16, .3)}</defs>
  <rect width="200" height="210" rx="22" fill="#fff" filter="url(#${f})"/>
  <path d="M0 22 a22 22 0 0 1 22 -22 h156 a22 22 0 0 1 22 22 v40 h-200 z" fill="${top}"/>
  <text x="100" y="46" text-anchor="middle" font-family="Inter" font-weight="800" font-size="26" letter-spacing="3" fill="#fff">${small}</text>
  <text x="100" y="168" text-anchor="middle" font-family="Inter" font-weight="900" font-size="96" fill="#12151c">${big}</text>
  <rect x="44" y="-14" width="14" height="34" rx="7" fill="#3a4050"/><rect x="142" y="-14" width="14" height="34" rx="7" fill="#3a4050"/></g>`;
}

// ---------- calculator ----------
function calculator({ x, y, s = 1, text = '0.5%' }) {
  const f = id('sh');
  let keys = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const acc = c === 3;
    keys += `<rect x="${22 + c * 50}" y="${132 + r * 50}" width="40" height="40" rx="10" fill="${acc ? '#ffb259' : '#3a4152'}"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 20, .35)}</defs>
  <rect width="244" height="350" rx="28" fill="#20242f" filter="url(#${f})"/>
  <rect x="22" y="26" width="200" height="86" rx="14" fill="#cfe8d6"/>
  <text x="206" y="88" text-anchor="end" font-family="Inter" font-weight="800" font-size="48" fill="#1c3a26">${text}</text>${keys}</g>`;
}
function percentBadge({ x, y, r = 70, color = '#d7ff3a', ink = '#12151c', text = '%' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y})"><defs>${shadowDef(f, 14, .3)}</defs><circle r="${r}" fill="${color}" filter="url(#${f})"/>
  <text y="${r * 0.33}" text-anchor="middle" font-family="Inter" font-weight="900" font-size="${r * 0.95}" fill="${ink}">${text}</text></g>`;
}
function pill({ x, y, text, bg = '#ffffff', ink = '#12151c', fs = 34, w }) {
  const f = id('sh');
  // 全角文字は1文字ぶん、半角は0.62文字ぶんの幅で計算する
  const units = [...text].reduce((n, ch) => n + (/[\u0000-\u00ff]/.test(ch) ? 0.62 : 1.05), 0);
  const width = w || units * fs + fs * 1.4;
  return `<g transform="translate(${x} ${y})"><defs>${shadowDef(f, 12, .25)}</defs><rect x="${-width / 2}" y="${-fs * 0.95}" width="${width}" height="${fs * 1.9}" rx="${fs * 0.95}" fill="${bg}" filter="url(#${f})"/>
  <text y="${fs * 0.35}" text-anchor="middle" font-family="Inter, 'Noto Sans JP'" font-weight="900" font-size="${fs}" fill="${ink}">${text}</text></g>`;
}

// ---------- checklist ----------
function checklist({ x, y, s = 1, color = '#5b7cfa', rows = 4 }) {
  const f = id('sh');
  let r = '';
  for (let i = 0; i < rows; i++) {
    r += `<rect x="34" y="${70 + i * 62}" width="34" height="34" rx="8" fill="${color}"/><path d="M42 ${87 + i * 62} l8 8 l14 -16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="86" y="${78 + i * 62}" width="${150 - (i % 2) * 40}" height="16" rx="8" fill="#cfd6e4"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 18, .3)}</defs>
  <rect width="280" height="${100 + rows * 62}" rx="24" fill="#fff" filter="url(#${f})"/>
  <rect x="34" y="30" width="120" height="18" rx="9" fill="#12151c"/>${r}</g>`;
}

// ---------- shopping cart / boxes ----------
function cart({ x, y, s = 1, color = '#ffffff' }) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round">
  <path d="M0 0 h50 l40 190 h200 l40 -140 h-260"/><circle cx="110" cy="240" r="22" fill="${color}"/><circle cx="260" cy="240" r="22" fill="${color}"/></g>`;
}
function parcel({ x, y, s = 1, color = '#d9a066' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 14, .3)}</defs>
  <rect width="200" height="150" rx="10" fill="${color}" filter="url(#${f})"/><rect width="200" height="150" rx="10" fill="#000" opacity=".06"/>
  <rect x="80" width="40" height="150" fill="#f1d3a8"/><rect x="20" y="96" width="50" height="34" rx="4" fill="#fff" opacity=".85"/></g>`;
}
function tag({ x, y, s = 1, text = 'SALE', color = '#e2574c', rot = -12 }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><defs>${shadowDef(f, 12, .3)}</defs>
  <path d="M0 40 L40 0 H230 a14 14 0 0 1 14 14 V96 a14 14 0 0 1 -14 14 H40 Z" fill="${color}" filter="url(#${f})"/>
  <circle cx="40" cy="55" r="12" fill="#fff" opacity=".9"/>
  <text x="145" y="75" text-anchor="middle" font-family="Inter" font-weight="900" font-size="48" fill="#fff">${text}</text></g>`;
}

// ---------- gas pump + car ----------
function gasPump({ x, y, s = 1, color = '#ffb259' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 18, .35)}</defs>
  <rect width="190" height="330" rx="22" fill="${color}" filter="url(#${f})"/>
  <rect x="28" y="34" width="134" height="92" rx="12" fill="#20242f"/>
  <text x="95" y="96" text-anchor="middle" font-family="Inter" font-weight="800" font-size="36" fill="#d7ff3a">¥168</text>
  <rect x="-20" y="320" width="230" height="30" rx="10" fill="#3a4050"/>
  <path d="M190 120 h40 a20 20 0 0 1 20 20 v120 a20 20 0 0 1 -40 0 v-60" fill="none" stroke="#3a4050" stroke-width="16" stroke-linecap="round"/>
  <rect x="54" y="160" width="82" height="100" rx="14" fill="#fff" opacity=".35"/></g>`;
}
function receipt({ x, y, s = 1, rot = 6 }) {
  const f = id('sh');
  let lines = '';
  for (let i = 0; i < 5; i++) lines += `<rect x="28" y="${70 + i * 34}" width="${110 - (i % 3) * 20}" height="12" rx="6" fill="#cfd6e4"/><rect x="${170 - 34}" y="${70 + i * 34}" width="40" height="12" rx="6" fill="#9aa5b8"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><defs>${shadowDef(f, 14, .28)}</defs>
  <path d="M0 0 H200 V300 l-20 -14 l-20 14 l-20 -14 l-20 14 l-20 -14 l-20 14 l-20 -14 l-20 14 l-20 -14 l-20 14 Z" fill="#fff" filter="url(#${f})"/>
  <rect x="28" y="28" width="90" height="18" rx="9" fill="#12151c"/>${lines}
  <rect x="28" y="250" width="144" height="4" fill="#12151c"/></g>`;
}

// ---------- graduation cap ----------
function gradCap({ x, y, s = 1, color = '#12151c' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 16, .35)}</defs>
  <path d="M60 110 v70 c0 30 180 30 180 0 v-70" fill="#2a2f3b" filter="url(#${f})"/>
  <path d="M150 0 L300 70 L150 140 L0 70 Z" fill="${color}"/><path d="M150 0 L300 70 L150 140 L0 70 Z" fill="#fff" opacity=".08"/>
  <path d="M150 70 L250 110 V190" fill="none" stroke="#ffd34d" stroke-width="8"/><circle cx="250" cy="200" r="14" fill="#ffd34d"/></g>`;
}

// ---------- piggy bank ----------
function piggy({ x, y, s = 1, color = '#f39bb3' }) {
  const f = id('sh'), g = id('pg');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 20, .3)}<radialGradient id="${g}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffd9e4"/><stop offset="1" stop-color="${color}"/></radialGradient></defs>
  <rect x="70" y="200" width="44" height="70" rx="16" fill="${color}"/><rect x="230" y="200" width="44" height="70" rx="16" fill="${color}"/>
  <ellipse cx="180" cy="160" rx="170" ry="120" fill="url(#${g})" filter="url(#${f})"/>
  <path d="M110 60 l20 -50 l40 40 z" fill="${color}"/>
  <ellipse cx="345" cy="160" rx="34" ry="42" fill="${color}"/><circle cx="337" cy="150" r="6" fill="#8c3a54"/><circle cx="355" cy="170" r="6" fill="#8c3a54"/>
  <circle cx="270" cy="115" r="10" fill="#3b1f2a"/>
  <rect x="140" y="52" width="90" height="16" rx="8" fill="#8c3a54"/></g>`;
}

// ---------- shopping bag with groceries ----------
function bag({ x, y, s = 1, color = '#f4e4c8' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 18, .3)}</defs>
  <path d="M95 60 C 95 0, 205 0, 205 60" fill="none" stroke="#7a5a2b" stroke-width="12"/>
  <rect x="210" y="-30" width="34" height="150" rx="12" fill="#5fbf6a" transform="rotate(18 227 45)"/>
  <circle cx="110" cy="40" r="46" fill="#e2574c"/><circle cx="96" cy="24" r="10" fill="#fff" opacity=".4"/>
  <ellipse cx="180" cy="30" rx="30" ry="56" fill="#ffb259" transform="rotate(-25 180 30)"/>
  <path d="M20 60 H280 L260 330 H40 Z" fill="${color}" filter="url(#${f})"/>
  <path d="M20 60 H280 L276 100 H24 Z" fill="#000" opacity=".06"/></g>`;
}

// ---------- laptop with code ----------
function laptop({ x, y, s = 1, accent = '#3dd9c5' }) {
  const f = id('sh');
  const code = [[40, 120, '#ff7ab6'], [40, 90, '#d7ff3a'], [70, 150, accent], [70, 110, '#ffffff'], [40, 60, accent], [70, 130, '#ffb259']]
    .map(([cx, w, c], i) => `<rect x="${cx}" y="${50 + i * 34}" width="${w}" height="14" rx="7" fill="${c}" opacity=".9"/>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 22, .35)}</defs>
  <rect width="420" height="270" rx="20" fill="#1a1e27" filter="url(#${f})"/><rect x="16" y="16" width="388" height="238" rx="10" fill="#0d1017"/>
  ${code}<text x="300" y="215" font-family="Inter" font-weight="800" font-size="40" fill="${accent}">&lt;/&gt;</text>
  <path d="M-40 270 H460 L430 300 H-10 Z" fill="#c9d1dd"/><rect x="170" y="270" width="80" height="10" rx="5" fill="#9aa5b8"/></g>`;
}

// ---------- speech bubbles ----------
function bubbles({ x, y, s = 1, c1 = '#ffffff', c2 = '#f2a7b8' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 16, .28)}</defs>
  <g filter="url(#${f})"><rect width="300" height="150" rx="40" fill="${c1}"/><path d="M60 140 l-10 50 l60 -40 z" fill="${c1}"/></g>
  <circle cx="90" cy="75" r="12" fill="#9aa5b8"/><circle cx="150" cy="75" r="12" fill="#9aa5b8"/><circle cx="210" cy="75" r="12" fill="#9aa5b8"/>
  <g filter="url(#${f})" transform="translate(150 170)"><rect width="280" height="140" rx="40" fill="${c2}"/><path d="M220 130 l20 50 l-60 -40 z" fill="${c2}"/></g>
  <text x="290" y="262" text-anchor="middle" font-family="Inter" font-weight="900" font-size="64" fill="#fff">¥?</text></g>`;
}

// ---------- book ----------
function book({ x, y, s = 1, color = '#8b6cf0' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 18, .3)}</defs>
  <g filter="url(#${f})"><path d="M0 20 Q 100 -10 180 30 V280 Q 100 240 0 270 Z" fill="#fff"/><path d="M360 20 Q 260 -10 180 30 V280 Q 260 240 360 270 Z" fill="#f2f4f8"/></g>
  <path d="M-14 34 Q 100 0 180 44 V296 Q 100 256 -14 286 Z" fill="${color}" opacity=".0"/>
  ${[0, 1, 2, 3, 4].map((i) => `<rect x="30" y="${60 + i * 36}" width="${120 - (i % 2) * 30}" height="10" rx="5" fill="#cfd6e4"/><rect x="210" y="${60 + i * 36}" width="${120 - ((i + 1) % 2) * 30}" height="10" rx="5" fill="#cfd6e4"/>`).join('')}
  <rect x="174" y="30" width="12" height="250" fill="${color}"/></g>`;
}

// ---------- clock / hourglass ----------
function clock({ x, y, r = 110, color = '#ffffff', accent = '#e2574c' }) {
  const f = id('sh');
  let ticks = '';
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; ticks += `<line x1="${Math.sin(a) * r * 0.78}" y1="${-Math.cos(a) * r * 0.78}" x2="${Math.sin(a) * r * 0.88}" y2="${-Math.cos(a) * r * 0.88}" stroke="#9aa5b8" stroke-width="6" stroke-linecap="round"/>`; }
  return `<g transform="translate(${x} ${y})"><defs>${shadowDef(f, 18, .3)}</defs><circle r="${r}" fill="${color}" filter="url(#${f})"/>${ticks}
  <line y2="${-r * 0.55}" stroke="#12151c" stroke-width="12" stroke-linecap="round"/><line x2="${r * 0.42}" y2="${r * 0.2}" stroke="${accent}" stroke-width="10" stroke-linecap="round"/><circle r="12" fill="#12151c"/></g>`;
}

// ---------- progress ring ----------
function ring({ x, y, r = 130, pct = 0.78, color = '#f3d27a', text = '100万円', sub = 'GOAL' }) {
  const c = 2 * Math.PI * r;
  const f = id('sh');
  return `<g transform="translate(${x} ${y})"><defs>${shadowDef(f, 18, .3)}</defs>
  <circle r="${r + 34}" fill="#ffffff" fill-opacity=".1" filter="url(#${f})"/>
  <circle r="${r}" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="30"/>
  <circle r="${r}" fill="none" stroke="${color}" stroke-width="30" stroke-linecap="round" stroke-dasharray="${c * pct} ${c}" transform="rotate(-90)"/>
  <text y="-6" text-anchor="middle" font-family="'Noto Sans JP'" font-weight="900" font-size="54" fill="#fff">${text}</text>
  <text y="44" text-anchor="middle" font-family="Inter" font-weight="800" font-size="26" letter-spacing="6" fill="${color}">${sub}</text></g>`;
}

// ---------- decorative sparkles / dots ----------
function sparkle({ x, y, s = 1, color = '#d7ff3a' }) {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -30 C 4 -6, 6 -4, 30 0 C 6 4, 4 6, 0 30 C -4 6, -6 4, -30 0 C -6 -4, -4 -6, 0 -30 Z" fill="${color}"/>`;
}
function vsBadge({ x, y }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y})"><defs>${shadowDef(f, 14, .35)}</defs><circle r="66" fill="#12151c" stroke="#d7ff3a" stroke-width="8" filter="url(#${f})"/>
  <text y="22" text-anchor="middle" font-family="Inter" font-weight="900" font-style="italic" font-size="62" fill="#d7ff3a">VS</text></g>`;
}
function medal({ x, y, n = '4', s = 1 }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 14, .35)}</defs>
  <path d="M-40 -150 L-10 -40 L10 -40 L40 -150 Z" fill="#e2574c"/><path d="M-40 -150 L-10 -40 L0 -40 L-20 -150 Z" fill="#fff" opacity=".2"/>
  <circle r="70" fill="#f5c542" filter="url(#${f})"/><circle r="54" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6"/>
  <text y="26" text-anchor="middle" font-family="Inter" font-weight="900" font-size="74" fill="#8a5b06">${n}</text></g>`;
}
function plant({ x, y, s = 1 }) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C 0 -60, 0 -90, 0 -130" stroke="#3aa56b" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M0 -70 C -60 -80, -80 -130, -70 -150 C -30 -150, 0 -120, 0 -70 Z" fill="#5fd38d"/><path d="M0 -100 C 60 -110, 90 -160, 80 -180 C 40 -180, 0 -150, 0 -100 Z" fill="#3fbf76"/></g>`;
}

// ---------- suitcase ----------
function suitcase({ x, y, s = 1, color = '#3cc2c9' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 20, .32)}</defs>
  <path d="M90 40 V10 a10 10 0 0 1 10 -10 h80 a10 10 0 0 1 10 10 V40" fill="none" stroke="#3a4050" stroke-width="16"/>
  <rect y="40" width="280" height="330" rx="30" fill="${color}" filter="url(#${f})"/>
  <rect y="40" width="280" height="330" rx="30" fill="#fff" opacity=".1"/>
  <rect x="70" y="40" width="18" height="330" fill="#000" opacity=".12"/><rect x="192" y="40" width="18" height="330" fill="#000" opacity=".12"/>
  <rect x="30" y="230" width="90" height="56" rx="10" fill="#ffd34d" transform="rotate(-8 75 258)"/>
  <circle cx="200" cy="140" r="34" fill="#fff" opacity=".9"/><path d="M186 140 h28 M200 126 v28" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
  <circle cx="50" cy="385" r="16" fill="#3a4050"/><circle cx="230" cy="385" r="16" fill="#3a4050"/></g>`;
}
function plane({ x, y, s = 1, color = '#ffffff', rot = -18 }) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="${color}">
  <path d="M0 0 L190 -10 a24 24 0 0 1 0 48 L0 38 Z" /><path d="M70 10 L20 -90 h36 l80 92 Z"/><path d="M70 30 L20 130 h36 l80 -92 Z"/><path d="M0 4 L-30 -40 h22 l40 44 Z"/></g>`;
}
// ---------- house ----------
function house({ x, y, s = 1, wall = '#fff7ea', roof = '#e2674a' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 22, .32)}</defs>
  <g filter="url(#${f})"><rect x="30" y="150" width="300" height="230" rx="10" fill="${wall}"/></g>
  <path d="M0 170 L180 20 L360 170 Z" fill="${roof}"/><path d="M0 170 L180 20 L190 28 L20 170 Z" fill="#fff" opacity=".18"/>
  <rect x="250" y="40" width="40" height="80" fill="#8a4b3a"/>
  <rect x="140" y="250" width="80" height="130" rx="8" fill="#8a4b3a"/><circle cx="205" cy="318" r="6" fill="#ffd34d"/>
  <rect x="60" y="210" width="60" height="60" rx="6" fill="#9fd8f0"/><rect x="240" y="210" width="60" height="60" rx="6" fill="#9fd8f0"/>
  <path d="M90 210 v60 M60 240 h60 M270 210 v60 M240 240 h60" stroke="#fff" stroke-width="5"/></g>`;
}
function keyIcon({ x, y, s = 1, color = '#ffd34d', rot = -30 }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><defs>${shadowDef(f, 12, .3)}</defs><g filter="url(#${f})">
  <circle r="54" fill="${color}"/><circle r="20" fill="#7a5a10"/>
  <rect x="44" y="-14" width="170" height="28" rx="10" fill="${color}"/><rect x="170" y="10" width="20" height="36" rx="5" fill="${color}"/><rect x="130" y="10" width="20" height="28" rx="5" fill="${color}"/></g></g>`;
}
// ---------- printer / paper stack ----------
function printer({ x, y, s = 1, color = '#e9edf2' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 22, .32)}</defs>
  <rect x="70" y="0" width="240" height="120" rx="8" fill="#fff"/>
  <rect y="90" width="380" height="180" rx="30" fill="${color}" filter="url(#${f})"/>
  <rect x="40" y="130" width="60" height="16" rx="8" fill="#5fd38d"/><circle cx="320" cy="140" r="12" fill="#ff7a6a"/>
  <rect x="60" y="230" width="260" height="20" rx="6" fill="#3a4050"/>
  <g transform="translate(80 245)"><rect width="220" height="170" fill="#fff"/>
  <rect x="24" y="24" width="90" height="18" rx="9" fill="#12151c"/><rect x="24" y="58" width="170" height="10" rx="5" fill="#cfd6e4"/><rect x="24" y="80" width="140" height="10" rx="5" fill="#cfd6e4"/>
  <rect x="24" y="110" width="60" height="40" rx="6" fill="#ff7ab6"/><rect x="96" y="110" width="60" height="40" rx="6" fill="#3cc2c9"/><rect x="168" y="110" width="30" height="40" rx="6" fill="#ffd34d"/></g></g>`;
}
function bizCards({ x, y, s = 1 }) {
  const f = id('sh');
  const c = (dx, dy, r, fill, ink) => `<g transform="translate(${dx} ${dy}) rotate(${r})" filter="url(#${f})"><rect width="230" height="136" rx="10" fill="${fill}"/>
  <rect x="22" y="26" width="90" height="16" rx="8" fill="${ink}"/><rect x="22" y="56" width="130" height="9" rx="4" fill="${ink}" opacity=".5"/><rect x="22" y="100" width="100" height="9" rx="4" fill="${ink}" opacity=".5"/><circle cx="190" cy="40" r="20" fill="#d7ff3a"/></g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 12, .28)}</defs>${c(0, 30, -10, '#12151c', '#fff')}${c(40, 0, 6, '#fff', '#12151c')}</g>`;
}

// ---------- apartment building ----------
function building({ x, y, s = 1, color = '#e9edf2', win = '#9fd8f0' }) {
  const f = id('sh');
  let w = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) w += `<rect x="${28 + c * 62}" y="${30 + r * 62}" width="40" height="38" rx="5" fill="${win}" opacity="${(r + c) % 3 ? 1 : 0.6}"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 22, .32)}</defs>
  <rect width="240" height="440" rx="12" fill="${color}" filter="url(#${f})"/><rect width="240" height="440" rx="12" fill="#000" opacity=".04"/>${w}
  <rect x="90" y="400" width="60" height="40" rx="4" fill="#3a4050"/></g>`;
}

// ---------- NISA・ふるさと納税のアイコン（どちらもオリジナルの図案。公式ロゴではない） ----------
function nisaBadge({ x, y, s = 1, color = '#ffd34d', ink = '#2a1a6b' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 20, .32)}</defs>
  <rect width="300" height="300" rx="56" fill="#ffffff" filter="url(#${f})"/>
  <rect x="18" y="18" width="264" height="264" rx="42" fill="none" stroke="${color}" stroke-width="10"/>
  <text x="150" y="92" text-anchor="middle" font-family="'Noto Sans JP'" font-weight="900" font-size="44" fill="${ink}" opacity=".75">新</text>
  <text x="150" y="182" text-anchor="middle" font-family="Inter" font-weight="900" font-size="92" letter-spacing="-2" fill="${ink}">NISA</text>
  <rect x="58" y="206" width="184" height="54" rx="27" fill="${color}"/>
  <text x="150" y="243" text-anchor="middle" font-family="'Noto Sans JP'" font-weight="900" font-size="30" fill="${ink}">非課税</text></g>`;
}
function furusatoIcon({ x, y, s = 1, ring = '#ffd34d', roof = '#e2574c' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 20, .32)}</defs>
  <circle cx="160" cy="160" r="160" fill="#ffffff" filter="url(#${f})"/>
  <circle cx="160" cy="160" r="142" fill="none" stroke="${ring}" stroke-width="10"/>
  <path d="M40 210 C 90 150, 140 160, 180 190 C 220 150, 260 150, 290 190 L 290 230 L 40 230 Z" fill="#7cc46a"/>
  <path d="M40 230 C 120 200, 200 205, 290 230 L 280 250 L 50 250 Z" fill="#5aa84f"/>
  <path d="M112 150 L160 108 L208 150 Z" fill="${roof}"/><rect x="124" y="148" width="72" height="56" rx="4" fill="#fff3dc"/>
  <rect x="150" y="168" width="20" height="36" rx="3" fill="#8a4b3a"/>
  <path d="M238 92 c -10 -16, -36 -8, -30 12 c 4 14, 30 26, 30 26 s 26 -12, 30 -26 c 6 -20, -20 -28, -30 -12 Z" fill="${roof}"/>
  <text x="160" y="284" text-anchor="middle" font-family="'Noto Sans JP'" font-weight="900" font-size="30" fill="#3b2a17">ふるさと納税</text></g>`;
}

// 介護保険料のアイコン（オリジナルの図案）: 杖を持つ高齢の人とハート、上向きの矢印と円マーク
function kaigoIcon({ x, y, s = 1, ring = '#ffd34d', accent = '#e2574c' }) {
  const f = id('sh');
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs>${shadowDef(f, 20, .32)}</defs>
  <circle cx="160" cy="160" r="160" fill="#ffffff" filter="url(#${f})"/>
  <circle cx="160" cy="160" r="142" fill="none" stroke="${ring}" stroke-width="10"/>
  <circle cx="135" cy="92" r="26" fill="#f2c9a8"/><path d="M112 82 q 23 -30 46 0" fill="#d9d9d9"/>
  <path d="M100 230 L 108 150 q 4 -26 28 -26 h 4 q 26 0 30 26 L 176 230 Z" fill="#5b7cfa"/>
  <path d="M170 150 l 34 34" stroke="#f2c9a8" stroke-width="16" stroke-linecap="round"/>
  <path d="M206 186 v 70" stroke="#8a5a3a" stroke-width="9" stroke-linecap="round"/><path d="M206 186 q 0 -14 14 -14" stroke="#8a5a3a" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M118 230 v 32 M158 230 v 32" stroke="#3a4152" stroke-width="16" stroke-linecap="round"/>
  <path d="M232 78 c -9 -14, -32 -7, -27 10 c 4 13, 27 23, 27 23 s 23 -10, 27 -23 c 5 -17, -18 -24, -27 -10 Z" fill="${accent}"/>
  <text x="160" y="292" text-anchor="middle" font-family="'Noto Sans JP'" font-weight="900" font-size="30" fill="#3b2a17">介護保険料</text></g>`;
}
function upArrow({ x, y, s = 1, color = '#ff8a4c' }) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M60 0 L120 70 H84 V170 H36 V70 H0 Z" fill="${color}"/></g>`;
}

module.exports = { building, suitcase, plane, house, keyIcon, printer, bizCards, card, coin, coinStack, chart, shield, lock, phone, screenBars, screenLock, gift, calendar, calculator, percentBadge, pill, checklist, cart, parcel, tag, gasPump, receipt, gradCap, piggy, bag, laptop, bubbles, book, clock, ring, sparkle, vsBadge, medal, plant, nisaBadge, furusatoIcon, kaigoIcon, upArrow };
