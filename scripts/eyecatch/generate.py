#!/usr/bin/env python3
"""Original photo-like eyecatch images for the card articles (1600x900 JPEG).

No real card brands, logos or issuer designs are drawn: every card is a fictional design.
Usage: python3 scripts/eyecatch/generate.py public/images/eyecatch
"""
import json, os, subprocess, sys, tempfile

# ---------------------------------------------------------------- card faces
CARDS = {
    "navy": dict(bg="linear-gradient(135deg,#14213d 0%,#24406e 55%,#1a2c52 100%)", ink="#e8eef8", tier="STANDARD"),
    "green": dict(bg="linear-gradient(135deg,#0f3d2e 0%,#1f6b4f 55%,#134a37 100%)", ink="#eaf6ef", tier="STANDARD"),
    "gold": dict(bg="linear-gradient(125deg,#8a6420 0%,#d9b35a 30%,#f6dc94 48%,#c99a3a 70%,#86621f 100%)", ink="#3b2a0a", tier="GOLD"),
    "platinum": dict(bg="linear-gradient(125deg,#7d868f 0%,#c9d0d6 32%,#f2f5f7 50%,#b4bcc4 70%,#6f7880 100%)", ink="#2b3138", tier="PLATINUM"),
    "black": dict(bg="linear-gradient(125deg,#0d0d0f 0%,#2a2a2e 45%,#121214 100%)", ink="#d9d9de", tier="PREMIUM"),
    "rose": dict(bg="linear-gradient(135deg,#c97c86 0%,#e9b3b4 50%,#d48f95 100%)", ink="#fff6f4", tier="STANDARD"),
    "sky": dict(bg="linear-gradient(135deg,#1f6fb2 0%,#4aa3df 55%,#2a80c4 100%)", ink="#f2f9ff", tier="STUDENT"),
    "teal": dict(bg="linear-gradient(135deg,#0d4f5c 0%,#1d8a8f 55%,#0f5f69 100%)", ink="#e9f7f6", tier="BUSINESS"),
}

CARD_CSS = """
.card{position:absolute;width:640px;height:404px;border-radius:26px;overflow:hidden;transform-style:preserve-3d;
  box-shadow:0 1px 1px rgba(0,0,0,.35),0 6px 10px rgba(0,0,0,.18),30px 60px 90px rgba(0,0,0,.38)}
.card .face{position:absolute;inset:0}
.card .pat{position:absolute;inset:0;opacity:.18;background:
  radial-gradient(circle at 85% 15%,rgba(255,255,255,.55) 0 1px,transparent 2px) 0 0/22px 22px,
  repeating-linear-gradient(115deg,rgba(255,255,255,.07) 0 2px,transparent 2px 14px)}
.card .wave{position:absolute;right:-120px;top:-60px;width:520px;height:520px;border-radius:50%;
  border:60px solid rgba(255,255,255,.07)}
.card .shine{position:absolute;inset:-40%;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.38) 47%,rgba(255,255,255,.08) 53%,transparent 60%);mix-blend-mode:screen}
.card .edge{position:absolute;inset:0;border-radius:26px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.28),inset 0 -2px 3px rgba(0,0,0,.25)}
.card .chip{position:absolute;left:64px;top:150px;width:86px;height:66px;border-radius:12px;
  background:linear-gradient(135deg,#a8843c,#f4dc95 35%,#c9a24c 60%,#8d6a26);box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}
.card .chip i{position:absolute;background:rgba(80,55,10,.45)}
.card .tier{position:absolute;left:64px;top:52px;font:700 26px/1 "DejaVu Sans",sans-serif;letter-spacing:.32em;opacity:.9}
.card .mark{position:absolute;right:58px;bottom:44px;width:86px;height:54px}
.card .num{position:absolute;left:64px;top:262px;font:600 38px/1 "DejaVu Sans Mono",monospace;letter-spacing:.12em;
  text-shadow:0 1px 0 rgba(255,255,255,.35),0 -1px 0 rgba(0,0,0,.45)}
.card .name{position:absolute;left:64px;bottom:46px;font:600 22px/1 "DejaVu Sans Mono",monospace;letter-spacing:.18em;opacity:.85}
.card .nfc{position:absolute;left:176px;top:160px;width:40px;height:46px;opacity:.75}
"""


def card(theme, style, name="HANAKO SATO", last="2716"):
    c = CARDS[theme]
    lines = ('<i style="left:0;right:0;top:21px;height:1.5px"></i><i style="left:0;right:0;top:43px;height:1.5px"></i>'
             '<i style="top:0;bottom:0;left:30px;width:1.5px"></i><i style="top:0;bottom:0;left:56px;width:1.5px"></i>')
    nfc = (f'<svg class="nfc" viewBox="0 0 40 46" fill="none" stroke="{c["ink"]}" stroke-width="3.5" stroke-linecap="round">'
           '<path d="M6 13q6 10 0 20"/><path d="M15 8q10 15 0 30"/><path d="M24 3q14 20 0 40"/></svg>')
    mark = (f'<svg class="mark" viewBox="0 0 86 54"><g fill="none" stroke="{c["ink"]}" stroke-width="4" opacity=".85">'
            '<path d="M8 46 L30 8 L52 46 Z"/><path d="M34 46 L56 8 L78 46 Z" opacity=".6"/></g></svg>')
    return (f'<div class="card" style="{style}"><div class="face" style="background:{c["bg"]}"></div>'
            f'<div class="pat"></div><div class="wave"></div>'
            f'<div class="tier" style="color:{c["ink"]}">{c["tier"]}</div><div class="chip">{lines}</div>{nfc}'
            f'<div class="num" style="color:{c["ink"]}">••••&nbsp;••••&nbsp;••••&nbsp;{last}</div>'
            f'<div class="name" style="color:{c["ink"]}">{name}</div>{mark}<div class="shine"></div><div class="edge"></div></div>')


# ---------------------------------------------------------------- props (SVG, drawn from scratch)
def coins(n=5, w=170):
    parts = []
    for k in range(n):
        y = 120 - k * 18
        parts.append(f'<ellipse cx="85" cy="{y + 16}" rx="80" ry="24" fill="#8c6a22"/>'
                     f'<rect x="5" y="{y}" width="160" height="16" fill="url(#cside)"/>'
                     f'<ellipse cx="85" cy="{y}" rx="80" ry="24" fill="url(#ctop)"/>'
                     f'<ellipse cx="85" cy="{y}" rx="60" ry="17" fill="none" stroke="#a37d2c" stroke-width="2" opacity=".7"/>')
    return (f'<svg viewBox="0 0 170 170" width="{w}"><defs>'
            '<linearGradient id="cside" x1="0" x2="1"><stop offset="0" stop-color="#7d5c1c"/><stop offset=".45" stop-color="#f0cf7a"/><stop offset="1" stop-color="#8a6623"/></linearGradient>'
            '<radialGradient id="ctop" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#fff1b8"/><stop offset=".5" stop-color="#e2b955"/><stop offset="1" stop-color="#a07a2a"/></radialGradient>'
            f'</defs>{"".join(parts)}</svg>')


def phone(screen, w=230):
    return (f'<svg viewBox="0 0 230 460" width="{w}"><defs><linearGradient id="pb" x1="0" x2="1"><stop offset="0" stop-color="#1b1d22"/><stop offset=".5" stop-color="#3b3f47"/><stop offset="1" stop-color="#15171b"/></linearGradient></defs>'
            '<rect x="4" y="4" width="222" height="452" rx="38" fill="url(#pb)"/><rect x="14" y="14" width="202" height="432" rx="30" fill="#0b0c0f"/>'
            f'<g transform="translate(20 20)">{screen}</g><rect x="88" y="26" width="54" height="14" rx="7" fill="#000"/></svg>')


def chart_screen():
    return ('<rect width="190" height="420" rx="24" fill="#f4f8fb"/><text x="18" y="70" font-family="DejaVu Sans" font-weight="700" font-size="15" fill="#5b6b80">評価額</text>'
            '<text x="18" y="102" font-family="DejaVu Sans" font-weight="700" font-size="26" fill="#1d2b40">+12.4%</text>'
            '<polyline points="18,300 48,282 74,290 100,250 126,258 152,214 176,178" fill="none" stroke="#2aa36b" stroke-width="5" stroke-linejoin="round"/>'
            '<path d="M18 300 L48 282 L74 290 L100 250 L126 258 L152 214 L176 178 L176 330 L18 330 Z" fill="#2aa36b" opacity=".15"/>'
            '<rect x="18" y="350" width="154" height="40" rx="12" fill="#2aa36b"/>')


def pay_screen():
    return ('<rect width="190" height="420" rx="24" fill="#eef3f8"/><circle cx="95" cy="170" r="52" fill="#2aa36b"/>'
            '<path d="M70 170 l17 17 l34 -36" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            '<rect x="35" y="250" width="120" height="14" rx="7" fill="#c3cfdc"/><rect x="55" y="276" width="80" height="12" rx="6" fill="#d6dee8"/>')


def house(w=300):
    return (f'<svg viewBox="0 0 300 260" width="{w}"><defs>'
            '<linearGradient id="hw" x1="0" x2="1"><stop offset="0" stop-color="#e9dcc6"/><stop offset="1" stop-color="#c9b596"/></linearGradient>'
            '<linearGradient id="hr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4636"/><stop offset="1" stop-color="#3d2f24"/></linearGradient></defs>'
            '<path d="M40 130 L150 40 L260 130 L260 240 L40 240 Z" fill="url(#hw)"/>'
            '<path d="M20 140 L150 28 L280 140 L262 152 L150 56 L38 152 Z" fill="url(#hr)"/>'
            '<rect x="125" y="165" width="50" height="75" rx="4" fill="#7a5b40"/><rect x="62" y="160" width="40" height="36" fill="#9fc4dc"/>'
            '<rect x="198" y="160" width="40" height="36" fill="#9fc4dc"/><path d="M40 240 L260 240 L260 246 L40 246 Z" fill="#a9967a"/></svg>')


def key(w=280):
    return (f'<svg viewBox="0 0 280 110" width="{w}"><defs><linearGradient id="kg" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="#f1e3b4"/><stop offset=".5" stop-color="#c7a85c"/><stop offset="1" stop-color="#8f7433"/></linearGradient></defs>'
            '<circle cx="55" cy="55" r="48" fill="url(#kg)"/><circle cx="55" cy="55" r="18" fill="#00000000" stroke="#7a622a" stroke-width="3"/>'
            '<circle cx="55" cy="55" r="16" fill="#2b2b2b" opacity=".25"/>'
            '<path d="M98 46 H262 l10 10 l-10 10 H240 v14 h-12 v-14 h-12 v20 h-12 v-20 H98 Z" fill="url(#kg)"/></svg>')


def padlock(w=210):
    return (f'<svg viewBox="0 0 210 250" width="{w}"><defs>'
            '<linearGradient id="lb" x1="0" x2="1"><stop offset="0" stop-color="#9b7a2c"/><stop offset=".45" stop-color="#f3d98c"/><stop offset="1" stop-color="#8a6a24"/></linearGradient>'
            '<linearGradient id="ls" x1="0" x2="1"><stop offset="0" stop-color="#8f979f"/><stop offset=".5" stop-color="#eef2f5"/><stop offset="1" stop-color="#7d858d"/></linearGradient></defs>'
            '<path d="M50 120 V72 a55 55 0 0 1 110 0 V120" fill="none" stroke="url(#ls)" stroke-width="22"/>'
            '<rect x="20" y="110" width="170" height="130" rx="20" fill="url(#lb)"/>'
            '<circle cx="105" cy="165" r="15" fill="#4a3a14"/><rect x="99" y="170" width="12" height="36" rx="5" fill="#4a3a14"/></svg>')


def notebook(w=420, color="#2f4f7f"):
    lines = "".join(f'<line x1="70" y1="{70 + k * 34}" x2="380" y2="{70 + k * 34}" stroke="#c9d6e6" stroke-width="2"/>' for k in range(8))
    return (f'<svg viewBox="0 0 420 340" width="{w}"><rect x="10" y="14" width="400" height="320" rx="10" fill="{color}"/>'
            '<rect x="24" y="6" width="376" height="318" rx="6" fill="#fbfcfe"/>'
            f'{lines}<line x1="58" y1="10" x2="58" y2="320" stroke="#f0a7a7" stroke-width="2"/>'
            '<g stroke="#9aa6b4" stroke-width="5" fill="none">' +
            "".join(f'<path d="M30 {30 + k * 34} q-18 6 0 14"/>' for k in range(9)) + '</g></svg>')


def pen(w=360):
    return (f'<svg viewBox="0 0 360 40" width="{w}"><defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="#4a4f58"/><stop offset=".5" stop-color="#9aa1ab"/><stop offset="1" stop-color="#30343a"/></linearGradient></defs>'
            '<rect x="20" y="10" width="290" height="20" rx="10" fill="url(#pg)"/><path d="M310 10 L350 20 L310 30 Z" fill="#c9ced6"/>'
            '<rect x="60" y="4" width="90" height="8" rx="4" fill="#c7a85c"/></svg>')


def receipt(w=250):
    rows = "".join(f'<rect x="28" y="{80 + k * 30}" width="{110 + (k * 37) % 60}" height="9" rx="4" fill="#c4ccd6"/>'
                   f'<rect x="{180 - (k * 13) % 20}" y="{80 + k * 30}" width="42" height="9" rx="4" fill="#9aa6b4"/>' for k in range(8))
    zig = "".join(f"L{x} {372 if (x // 12) % 2 else 362} " for x in range(0, 252, 12))
    return (f'<svg viewBox="0 0 250 380" width="{w}"><path d="M0 0 H250 V362 {zig} L0 372 Z" fill="#fdfdfb"/>'
            '<rect x="70" y="30" width="110" height="14" rx="7" fill="#7d8896"/>'
            f'{rows}<rect x="28" y="330" width="80" height="12" rx="6" fill="#24365a"/><rect x="160" y="330" width="62" height="12" rx="6" fill="#24365a"/></svg>')


def calculator(w=230):
    keys = "".join(f'<rect x="{22 + (k % 4) * 48}" y="{140 + (k // 4) * 48}" width="38" height="38" rx="9" fill="{"#f08a3c" if k % 4 == 3 else "#e9edf2"}"/>' for k in range(16))
    return (f'<svg viewBox="0 0 230 340" width="{w}"><rect x="4" y="4" width="222" height="332" rx="24" fill="#2b2f36"/>'
            '<rect x="20" y="24" width="190" height="90" rx="10" fill="#cfe0cf"/>'
            '<text x="198" y="90" text-anchor="end" font-family="DejaVu Sans Mono" font-size="40" fill="#24302a">1,280</text>'
            f'{keys}</svg>')


def wallet(w=360):
    return (f'<svg viewBox="0 0 360 250" width="{w}"><defs><linearGradient id="wl" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="#9a5a3a"/><stop offset="1" stop-color="#6a3a24"/></linearGradient></defs>'
            '<rect x="6" y="20" width="348" height="224" rx="22" fill="url(#wl)"/>'
            '<rect x="20" y="34" width="320" height="196" rx="16" fill="none" stroke="#c99a74" stroke-width="2.5" stroke-dasharray="7 6"/>'
            '<path d="M200 90 H354 V174 H200 a42 42 0 0 1 0 -84 Z" fill="#7a4630"/><circle cx="214" cy="132" r="12" fill="#d8b27a"/></svg>')


def toy_car(w=340):
    return (f'<svg viewBox="0 0 340 170" width="{w}"><defs><linearGradient id="cb" x1="0" y1="0" x2="0" y2="1">'
            '<stop offset="0" stop-color="#e24a3b"/><stop offset=".6" stop-color="#b8281d"/><stop offset="1" stop-color="#8e1d14"/></linearGradient>'
            '<linearGradient id="cw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe3f1"/><stop offset="1" stop-color="#7fa3bd"/></linearGradient></defs>'
            '<path d="M20 112 Q22 80 60 76 L104 72 Q130 36 176 34 L226 34 Q262 36 286 72 L312 78 Q330 84 330 112 L330 124 Q330 132 320 132 L30 132 Q20 132 20 124 Z" fill="url(#cb)"/>'
            '<path d="M118 72 Q138 44 176 42 L204 42 L204 72 Z" fill="url(#cw)"/><path d="M214 42 L226 42 Q256 44 274 72 L214 72 Z" fill="url(#cw)"/>'
            '<circle cx="88" cy="132" r="28" fill="#1d1f23"/><circle cx="88" cy="132" r="13" fill="#b9c0c8"/>'
            '<circle cx="262" cy="132" r="28" fill="#1d1f23"/><circle cx="262" cy="132" r="13" fill="#b9c0c8"/>'
            '<rect x="306" y="92" width="18" height="10" rx="4" fill="#ffe8a8"/></svg>')


def plant_blur():
    return ('<svg viewBox="0 0 300 420" width="300"><g fill="#3f7a52">'
            '<ellipse cx="150" cy="120" rx="60" ry="110" transform="rotate(-20 150 120)"/>'
            '<ellipse cx="200" cy="170" rx="50" ry="100" transform="rotate(25 200 170)"/>'
            '<ellipse cx="110" cy="200" rx="45" ry="95" transform="rotate(-45 110 200)" fill="#2f6342"/></g>'
            '<path d="M90 300 H210 L196 420 H104 Z" fill="#e8dfd2"/></svg>')


def mug():
    return ('<svg viewBox="0 0 260 260" width="230"><ellipse cx="120" cy="60" rx="95" ry="30" fill="#e7e2da"/>'
            '<path d="M25 60 V200 q0 40 95 40 q95 0 95 -40 V60" fill="#f4f1ec"/><ellipse cx="120" cy="62" rx="80" ry="22" fill="#5b3a26"/>'
            '<path d="M215 100 q45 0 40 45 q-5 40 -42 40" fill="none" stroke="#efeae3" stroke-width="18"/></svg>')


# ---------------------------------------------------------------- scenes
def prop(svg, x, y, rot=0, blur=0, scale=1, shadow=True, z=1):
    sh = "drop-shadow(18px 28px 22px rgba(0,0,0,.35))" if shadow else ""
    bl = f" blur({blur}px)" if blur else ""
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;transform:rotate({rot}deg) scale({scale});'
            f'filter:{sh}{bl};z-index:{z}">{svg}</div>')


def scene(bg, cards_html, props_html, light="rgba(255,255,255,.55)"):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
*{{margin:0;padding:0;box-sizing:border-box}}html,body{{width:1600px;height:900px;overflow:hidden}}
body{{position:relative;background:{bg}}}
.light{{position:absolute;inset:0;background:radial-gradient(ellipse 70% 60% at 38% 30%,{light},transparent 70%)}}
.vig{{position:absolute;inset:0;box-shadow:inset 0 0 260px rgba(0,0,0,.38);z-index:50;pointer-events:none}}
.stage{{position:absolute;inset:0;perspective:2200px;z-index:5}}
.grain{{position:absolute;inset:0;z-index:60;opacity:.12;mix-blend-mode:overlay}}
{CARD_CSS}</style></head><body><div class="light"></div>
{props_html}
<div class="stage">{cards_html}</div>
<svg class="grain" width="1600" height="900"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>
<div class="vig"></div></body></html>"""


def tilt(x, y, rz, rx=48, ry=0, s=1.0, z=10):
    return f"left:{x}px;top:{y}px;transform:rotateX({rx}deg) rotateY({ry}deg) rotateZ({rz}deg) scale({s});z-index:{z}"


WOOD = "linear-gradient(160deg,#c9a77f 0%,#b48d63 45%,#9c7650 100%)"
LINEN = "linear-gradient(160deg,#e9e4dc 0%,#d9d1c5 55%,#c9bfb1 100%)"
SLATE = "linear-gradient(160deg,#5b6672 0%,#3e4752 60%,#2c333c 100%)"
MARBLE = "radial-gradient(ellipse at 30% 20%,#ffffff,#e7e9ec 55%,#cfd3d8)"
BLUSH = "linear-gradient(160deg,#f3dcd6 0%,#e7c4bc 60%,#d8aea6 100%)"
SKYDESK = "linear-gradient(160deg,#dbe8f2 0%,#c3d6e6 60%,#a9c1d6 100%)"

SCENES = {
    # 住宅ローン × カード：家の模型と鍵
    "mortgage-credit-card-guide": scene(LINEN,
        card("navy", tilt(560, 330, -16)),
        prop(house(360), 1050, 150, -4, blur=1.2) + prop(key(300), 300, 640, 18) + prop(plant_blur(), -40, 40, 0, blur=6, shadow=False)),
    # セキュリティ：錠前
    "credit-card-security-guide": scene(SLATE,
        card("black", tilt(470, 330, -12)),
        prop(padlock(230), 1150, 330, 12) + prop(phone(pay_screen(), 210), 160, 120, -16, blur=3), light="rgba(160,190,230,.35)"),
    # 還元率の計算：電卓・コイン・レシート
    "credit-card-point-rate-calculation": scene(WOOD,
        card("green", tilt(600, 360, -20)),
        prop(calculator(230), 1180, 120, 10, blur=1) + prop(coins(6, 190), 260, 560, 0) + prop(receipt(230), 120, 40, -14, blur=2)),
    # 学生向け：ノートとペン
    "credit-card-student-guide": scene(SKYDESK,
        card("sky", tilt(640, 360, -14)),
        prop(notebook(460, "#2f6fa8"), 90, 120, -10, blur=1.5) + prop(pen(380), 1050, 700, -30) + prop(mug(), 1260, 90, 0, blur=4)),
    # 年会費無料の比較：カードを並べる
    "free-annual-fee-credit-card-comparison": scene(MARBLE,
        card("teal", tilt(250, 300, -8, s=.92), "KEN TANAKA", "5530") + card("navy", tilt(600, 340, -4, s=.92, z=11)) +
        card("green", tilt(950, 300, 2, s=.92, z=12), "YUI KATO", "0418"),
        prop(plant_blur(), 1330, -60, 0, blur=7, shadow=False)),
    # 選び方：手元にカードとスマホ
    "how-to-choose-credit-card": scene(WOOD,
        card("navy", tilt(520, 300, -24, s=.95), "KEN TANAKA", "5530") + card("platinum", tilt(700, 400, -8, z=11)),
        prop(phone(pay_screen(), 220), 1220, 160, 14, blur=1.5) + prop(mug(), 110, 80, 0, blur=5)),
    # JCB W vs SMBC NL：2枚を比べる（どちらも架空デザイン）
    "jcb-card-w-vs-smbc-card-nl": scene(LINEN,
        card("navy", tilt(330, 330, -12, s=.95), "KEN TANAKA", "5530") + card("green", tilt(860, 300, 10, s=.95, z=11)),
        prop(coins(4, 150), 700, 640, 0) + prop(plant_blur(), -60, -40, 0, blur=6, shadow=False)),
    # ランキング：3枚を扇形に
    "recommended-credit-cards-ranking": scene(SLATE,
        card("platinum", tilt(420, 300, -22, s=.92), "KEN TANAKA", "5530") + card("gold", tilt(600, 330, -6, s=.92, z=11), "YUI KATO", "0418") +
        card("black", tilt(780, 360, 10, s=.92, z=12)),
        "", light="rgba(255,230,180,.35)"),
    # NL・ゴールド・プラチナの比較：3つのランク
    "smbc-card-nl-vs-gold-vs-platinum-preferred": scene(MARBLE,
        card("green", tilt(260, 330, -10, s=.88), "KEN TANAKA", "5530") + card("gold", tilt(620, 300, -2, s=.88, z=11)) +
        card("platinum", tilt(980, 330, 6, s=.88, z=12), "YUI KATO", "0418"),
        prop(plant_blur(), 1380, 480, 0, blur=7, shadow=False)),
    # ゴールド100万円修行：ゴールドとレシート・コイン
    "smbc-gold-100man-shugyo-guide": scene(WOOD,
        card("gold", tilt(560, 320, -14)),
        prop(receipt(240), 1180, 60, 12, blur=1.5) + prop(coins(7, 190), 240, 520, 0) + prop(calculator(200), 70, 40, -12, blur=4)),
    # 女性×リスキリング：ノートとローズのカード
    "women-credit-card-reskilling-guide": scene(BLUSH,
        card("rose", tilt(640, 360, -12)),
        prop(notebook(460, "#c97c86"), 80, 110, -8, blur=1.5) + prop(pen(380), 1090, 720, -24) + prop(mug(), 1270, 70, 0, blur=4)),
    # 女性の家計管理：財布とカード
    "single-woman-credit-card-budget-management": scene(BLUSH,
        card("rose", tilt(640, 380, -18)),
        prop(wallet(400), 120, 150, -10, blur=1) + prop(receipt(220), 1220, 80, 14, blur=2.5) + prop(coins(4, 150), 1150, 640, 0)),
    # NISA × クレカ積立：グラフのスマホ
    "nisa-creca-tsumitate-comparison-2026": scene(SKYDESK,
        card("navy", tilt(340, 360, -16)),
        prop(phone(chart_screen(), 260), 1080, 90, 8) + prop(coins(5, 170), 860, 620, 0) + prop(plant_blur(), -60, -40, 0, blur=6, shadow=False)),
    # 事業者のガソリンカード：給油ノズル
    "business-gasoline-card-etc-guide": scene(SLATE,
        card("teal", tilt(380, 360, -14)),
        prop(toy_car(380), 1080, 170, -6, blur=0.8) + prop(key(240), 1120, 650, -20) + prop(receipt(220), 140, 40, -12, blur=3), light="rgba(255,210,150,.3)"),
}


def main():
    out = os.path.abspath(sys.argv[1])
    os.makedirs(out, exist_ok=True)
    tmp = tempfile.mkdtemp()
    jobs = []
    for slug, html in SCENES.items():
        p = os.path.join(tmp, f"{slug}.html")
        open(p, "w", encoding="utf-8").write(html)
        jobs.append(dict(html=p, png=os.path.join(tmp, f"{slug}.png"), jpg=os.path.join(out, f"{slug}.jpg")))
    js = os.path.join(tmp, "shot.js")
    open(js, "w").write("""const { chromium } = require('playwright'); const fs = require('fs');
(async()=>{const jobs=JSON.parse(fs.readFileSync(process.argv[2]));const b=await chromium.launch();
const p=await b.newPage({viewport:{width:1600,height:900}});
for(const j of jobs){await p.goto('file://'+j.html);await p.waitForTimeout(80);await p.screenshot({path:j.png});}
await b.close();})();""")
    jp = os.path.join(tmp, "jobs.json"); json.dump(jobs, open(jp, "w"))
    subprocess.run(["node", js, jp], check=True)
    from PIL import Image
    for j in jobs:
        Image.open(j["png"]).convert("RGB").save(j["jpg"], quality=86, optimize=True, progressive=True)
    print(f"{len(jobs)} images -> {out}")


if __name__ == "__main__":
    main()
