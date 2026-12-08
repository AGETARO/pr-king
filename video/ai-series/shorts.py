#!/usr/bin/env python3
"""Vertical YouTube Shorts (1080x1920, under 60 s) cut from an episode.
Text stays out of the area YouTube covers with its own UI; the last seconds point at the related-video link.

Usage: python3 shorts.py <build_work_dir> --photo 犬.jpg [--engine http://localhost:50021]
Needs the episode to have been built first (reuses its slide images and narration).
"""
import argparse, importlib, math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build, series, talking_photo  # noqa: E402

W, H, FPS, SR = 1080, 1920, 30, 48000
INK = (36, 54, 90, 255)
SKY = (220, 238, 250, 255)
SUN = (255, 199, 56, 255)

# episode, scene index, file name, hook title (2 lines), spoken hook, spoken outro, scene lines to skip[, speed]
SHORTS = [
    (1, 7, "short_第01回_AIの苦手なこと", ("AIを使う前に", "知っておきたい4つ"),
     "AIを使う前に、これだけは知っておいてください。", "くわしくは、本編の第1回で解説しています。", (0,)),
    (1, 6, "short_第01回_Claudeをおすすめする理由", ("どのAIを", "使えばいい？"),
     "どの生成AIを使えばいいか、迷っていませんか？", "くわしくは、本編の第1回で解説しています。", (5,)),
    (2, 6, "short_第02回_AIに入れてはいけない情報", ("AIに入れちゃ", "ダメな情報"),
     "AIに入れちゃダメな情報、知っていますか？", "くわしくは、本編の第2回で！", (0,), 1.1),
    (3, 2, "short_第03回_無料版でできること", ("AIは無料で", "どこまで使える？"),
     "AIって、無料でどこまで使えるの？", "くわしくは、本編の第3回で！", (5,)),
    (3, 8, "short_第03回_無料版を上手に使うコツ", ("無料版AIを", "上手に使うコツ"),
     "無料版のAIを、上手に使う4つのコツです。", "くわしくは、本編の第3回で！", (0,)),
    (4, 7, "short_第04回_就活でのAIの使いかた", ("就活でAIを", "使うなら"),
     "就職活動でAIを使うなら、この3つがおすすめです。", "くわしくは、本編の第4回で！", (0,), 1.05),
    (4, 8, "short_第04回_こんなときどうする", ("AIの答えが", "イマイチなときは"),
     "AIの答えがイマイチなとき、どうしていますか？", "くわしくは、本編の第4回で！", (0, 5)),
    (5, 2, "short_第05回_伝わるプロンプトの4つの要素", ("AIへの頼み方", "4つのコツ"),
     "AIへの頼み方には、4つのコツがあります。", "くわしくは、本編の第5回で！", (0,), 1.05),
    (5, 9, "short_第05回_目的別のひとこと", ("付け足すだけで", "答えが変わる"),
     "AIへのお願いに、このひとことを付け足してみてください。", "くわしくは、本編の第5回で！", (0,)),
    (6, 2, "short_第06回_ChatとCodeのちがい", ("ChatとCode", "なにがちがう？"),
     "AIのChatとCode、なにがちがうか知っていますか？", "くわしくは、本編の第6回で！", (0,)),
    (6, 9, "short_第06回_Claude_Codeを安全に使う約束", ("AIにパソコンを", "まかせる前に"),
     "AIにパソコンの作業をまかせる前に、4つの約束を守りましょう。", "くわしくは、本編の第6回で！", (0,)),
    (7, 1, "short_第07回_言葉だけでアプリが作れる", ("言葉だけで", "アプリが作れる"),
     "プログラムを1行も書かずに、アプリが作れるって知っていますか？", "作り方は、本編の第7回で！", ()),
    (7, 7, "short_第07回_AIで作れるアプリのアイデア", ("AIで作れる", "アプリのアイデア"),
     "AIといっしょに、こんなアプリが作れます。", "作り方は、本編の第7回で！", (0,)),
    (8, 8, "short_第08回_AIで接客の練習", ("AIがお客さまに", "接客の練習"),
     "接客の練習、AIにお客さま役をしてもらうとはかどりますよ。", "くわしくは、本編の第8回で！", (0,)),
    (8, 3, "short_第08回_飲食店のAI活用", ("飲食店の仕事", "AIでこう変わる"),
     "飲食店の仕事で、AIはこんなふうに使えます。", "くわしくは、本編の第8回で！", (0,), 1.06),
    (9, 6, "short_第09回_AIの答えの正確さを高めるコツ", ("AIのウソを", "見抜く4つのコツ"),
     "AIの答え、そのまま信じていませんか？正確さを高める4つのコツです。", "くわしくは、本編の第9回で！", (0,)),
    (9, 5, "short_第09回_やさしい日本語プロンプト", ("お知らせを", "やさしい日本語に"),
     "役所のお知らせ、AIでやさしい日本語に書きかえてみましょう。", "くわしくは、本編の第9回で！", (0,)),
    (10, 9, "short_第10回_これからの時代に大切な4つの力", ("AI時代に", "大切な4つの力"),
     "AIの時代に、大切になる力は何だと思いますか？", "シリーズ全10回は、再生リストから！", (0,)),
    (10, 10, "short_第10回_今日からの3ステップ", ("AIをはじめる", "3つのステップ"),
     "AIを使いはじめたい人へ。今日からできる3つのステップです。", "シリーズ全10回は、再生リストから！", (0,)),
    (2, 8, "short_第02回_スマホでAIを便利に使う", ("スマホでAIが", "もっと便利に"),
     "スマホでAIを使うなら、この3つを試して！", "くわしくは、本編の第2回で！", (0,), 1.12),
]


def font(name, size):
    return ImageFont.truetype(os.path.join(HERE, "fonts", name), size)


def outlined(d, xy, text, f, fill=INK, stroke=(255, 255, 255, 255), sw=12, anchor="mm"):
    d.text(xy, text, font=f, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)


# YouTube draws its own title, channel name, "▶ related video" link and buttons over the bottom ~25 %
# and the right edge of a Short. Everything we need to be read stays inside this safe zone.
SAFE_X0, SAFE_X1, SAFE_Y1 = 40, 930, 1420
CX = (SAFE_X0 + SAFE_X1) // 2
OUTRO = "続きは、画面の下のリンクから、本編を見てね！"


def background(title, ep_no, ep_title):
    im = Image.new("RGBA", (W, H), SKY)
    d = ImageDraw.Draw(im)
    for y in range(0, H, 46):  # dot pattern
        for x in range(0, W, 46):
            d.ellipse((x + 18, y + 18, x + 28, y + 28), fill=(205, 229, 247, 255))
    # series badge
    d.rounded_rectangle((SAFE_X0, 150, 520, 214), 32, fill=INK)
    d.text(((SAFE_X0 + 520) // 2, 182), f"{series.SERIES}　第{ep_no}回より", font=font("ZenMaruGothic-Black.ttf", 32), fill="white", anchor="mm")
    # hook title
    big = font("MochiyPopOne-Regular.ttf", 92)
    outlined(d, (CX, 300), title[0], big, sw=14)
    outlined(d, (CX, 415), title[1], big, sw=14)
    return im


def end_card(t):
    """Last seconds: point at YouTube's '▶ related video' link at the bottom of the screen."""
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((SAFE_X0 + 8, 1018, SAFE_X1 + 8, 1288), 34, fill=INK)
    d.rounded_rectangle((SAFE_X0, 1010, SAFE_X1, 1280), 34, fill=(255, 255, 255, 255), outline=INK, width=7)
    outlined(d, (CX, 1085), "続きは本編で！", font("MochiyPopOne-Regular.ttf", 72), sw=0)
    f = font("ZenMaruGothic-Black.ttf", 50)
    a_, b_ = "画面下の「", "本編」をタップ"
    wa, wb, tri = d.textlength(a_, font=f), d.textlength(b_, font=f), 44   # the font has no ▶, so draw it
    x = CX - (wa + tri + wb) / 2
    d.text((x, 1200), a_, font=f, fill=INK, anchor="lm")
    tx = x + wa + 4
    d.polygon([(tx, 1182), (tx + 32, 1200), (tx, 1218)], fill=INK)
    d.text((x + wa + tri, 1200), b_, font=f, fill=INK, anchor="lm")
    # bouncing arrow pointing down at the related-video link
    bob = int(18 * abs(math.sin(math.pi * t * 1.6)))
    x, y = 210, 1300 + bob
    arrow = [(x - 40, y), (x + 40, y), (x + 40, y + 60), (x + 85, y + 60), (x, y + 140), (x - 85, y + 60), (x - 40, y + 60)]
    d.polygon([(px + 6, py + 6) for px, py in arrow], fill=INK)
    d.polygon(arrow, fill=SUN, outline=INK, width=7)
    return img


def slide_panel(path):
    sl = Image.open(path).convert("RGBA").crop((40, 120, 1340, 860))  # content area only
    pw = SAFE_X1 - SAFE_X0 - 10
    ph = round(pw * 740 / 1300)
    sl = sl.resize((pw, ph), Image.LANCZOS)
    panel = Image.new("RGBA", (pw + 10, ph + 10), (0, 0, 0, 0))
    d = ImageDraw.Draw(panel)
    d.rounded_rectangle((10, 10, pw + 9, ph + 9), 30, fill=INK)
    mask = Image.new("L", sl.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sl.width - 1, sl.height - 1), 26, fill=255)
    panel.paste(sl, (0, 0), mask)
    ImageDraw.Draw(panel).rounded_rectangle((0, 0, pw - 1, ph - 1), 26, outline=INK, width=6)
    return panel


BUB_X0, BUB_X1, BUB_Y0 = 262, SAFE_X1, 1010   # bubble area right of the dog card


def subtitle(text):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    maxw = BUB_X1 - BUB_X0 - 50

    def by_punct(f):
        """Pack the text into lines that break only after 、。？！ (None if a piece is too wide)."""
        import re
        pieces = [p for p in re.split(r"(?<=[、。？！])", text) if p]
        out, cur = [], ""
        for p in pieces:
            if d.textlength(cur + p, font=f) <= maxw:
                cur += p
            elif d.textlength(p, font=f) <= maxw:
                out.append(cur); cur = p
            else:
                return None
        return out + [cur] if cur else out

    for size in (40, 37, 34, 31):  # shrink long lines so the bubble stays inside the safe zone
        f = font("ZenMaruGothic-Bold.ttf", size)
        lh = int(size * 1.42)
        lines = build.wrap(text, f, maxw, d)
        nice = by_punct(f)
        if nice and len(nice) <= len(lines) + 1 and lines[0][-1] not in "、。？！":
            lines = nice
        if BUB_Y0 + lh * len(lines) + 40 <= SAFE_Y1:
            break
    # never leave just one or two characters on the last line
    if len(lines) > 1 and len(lines[-1]) <= 3:
        take = len(lines[-2]) // 3
        lines[-1] = lines[-2][-take:] + lines[-1]
        lines[-2] = lines[-2][:-take]
    h = lh * len(lines) + 40
    x0, x1, y0 = BUB_X0, BUB_X1, BUB_Y0
    d.rounded_rectangle((x0 + 7, y0 + 7, x1 + 7, y0 + h + 7), 28, fill=INK)
    tail = [(x0 + 6, y0 + 60), (x0 - 44, y0 + 90), (x0 + 6, y0 + 110)]   # points left, at the dog
    d.polygon(tail, fill=(255, 255, 255, 255), outline=INK, width=5)
    d.rounded_rectangle((x0, y0, x1, y0 + h), 28, fill=(255, 255, 255, 255), outline=INK, width=5)
    d.polygon([(x0 + 8, y0 + 66), (x0 - 30, y0 + 90), (x0 + 8, y0 + 104)], fill=(255, 255, 255, 255))
    for k, ln in enumerate(lines):
        d.text(((x0 + x1) // 2, y0 + 20 + k * lh + lh // 2), ln, font=f, fill=INK, anchor="mm")
    return img


def read_wav(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def tempo(a, speed):
    """Speed speech up without changing its pitch (ffmpeg atempo)."""
    pcm = (np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()
    out = subprocess.run(["ffmpeg", "-loglevel", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                          "-af", f"atempo={speed}", "-f", "s16le", "-"], input=pcm, capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.int16).astype(np.float32) / 32768


def make_short(cfg, work, avatar, engine, out_dir):
    ep_no, si, name, title, hook, outro, skip = cfg[:7]
    speed = cfg[7] if len(cfg) > 7 else 1.0
    ep = importlib.import_module(f"episodes.ep{ep_no:02d}").EP
    sc = ep["scenes"][si]
    wd = f"{work}/ep{ep_no:02d}"
    os.makedirs(f"{work}/shorts", exist_ok=True)
    first_step = sc["lines"][0][0]
    # timeline: (audio, subtitle, step)
    seq = [(build.tts(hook, f"{work}/shorts/{name}_hook.wav", engine), hook, first_step)]
    for j, ln in enumerate(sc["lines"]):
        if j in skip:
            continue
        seq.append((read_wav(f"{wd}/tts/{si:02d}_{j:02d}.wav"), ln[1], ln[0]))
    outro = OUTRO
    seq.append((build.tts(outro, f"{work}/shorts/{name}_outro.wav", engine), outro, sc["lines"][-1][0]))
    raw = sum(len(a) for a, _, _ in seq) / SR + 0.45 * (len(seq) - 1) + 0.3 + 2.2
    speed = max(speed, min(1.15, raw / 59.0))   # keep the Short under 60 s
    audio, events, t = [np.zeros(int(SR * 0.3), np.float32)], [], 0.3
    if speed > 1.001:
        seq = [(tempo(a, speed), sub, step) for a, sub, step in seq]
    spans = []
    for k, (a, sub, step) in enumerate(seq):
        events.append((t, step, sub))
        spans.append((t, t + len(a) / SR, sub))
        audio.append(a); t += len(a) / SR
        if k == len(seq) - 1:
            end_t = t - len(a) / SR          # end card shows from the start of the outro line
        g = 0.45 if k < len(seq) - 1 else 2.2
        audio.append(np.zeros(int(SR * g), np.float32)); t += g
    audio = np.concatenate(audio); audio = audio / max(1e-6, np.abs(audio).max()) * 0.89
    total = len(audio) / SR
    assert total < 60, f"{name}: {total:.1f}s is too long for a Short"
    wav = f"{work}/shorts/{name}.wav"
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((audio * 32767).astype(np.int16).tobytes())

    nfr = int(math.ceil(total * FPS)); hop = SR // FPS
    rms = np.array([np.sqrt(np.mean(audio[k * hop:(k + 1) * hop] ** 2) + 1e-12) for k in range(nfr)])
    ref = np.percentile(rms[rms > 0.01], 80)
    env = np.clip(rms / ref, 0, 1); sm = np.zeros(nfr)
    for k in range(nfr):
        sm[k] = max(env[k], sm[k - 1] * 0.65) if k else env[k]
    levels = len(avatar.mouths)
    target = np.clip(np.round(np.clip((sm - 0.12) / 0.88, 0, 1) * (levels - 1)), 0, levels - 1).astype(int)
    mouth = np.zeros(nfr, int)
    for k in range(1, nfr):
        mouth[k] = mouth[k - 1] + int(np.clip(target[k] - mouth[k - 1], -3, 3))
    nod, tilt, lift, sway = talking_photo.plan_gestures(spans, total, FPS, seed=ep_no * 10 + si)

    bg = background(title, ep_no, ep["title"])
    panels = {}
    subs = {}
    out_v = f"{work}/shorts/{name}_v.mp4"
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                            "-pix_fmt", "yuv420p", out_v], stdin=subprocess.PIPE)
    ei, cur = 0, events[0]
    for fr in range(nfr):
        tf = fr / FPS
        while ei < len(events) and events[ei][0] <= tf:
            cur = events[ei]; ei += 1
        _, step, sub = cur
        if step not in panels:
            panels[step] = slide_panel(f"{wd}/slides/s{si:02d}_{step}.png")
        if sub not in subs:
            subs[sub] = subtitle(sub)
        frame = bg.copy()
        frame.alpha_composite(panels[step], (SAFE_X0, 480))
        if tf < end_t:
            card = avatar.frame(mouth[fr], nod[fr], tilt[fr], lift[fr], sway[fr])
            dy = round(2 * math.sin(2 * math.pi * tf / 4.5))
            frame.alpha_composite(card, (SAFE_X0, 1010 + dy))
            frame.alpha_composite(subs[sub])
        else:
            frame.alpha_composite(end_card(tf - end_t))
        enc.stdin.write(frame.convert("RGB").tobytes())
    enc.stdin.close(); enc.wait()
    final = os.path.join(out_dir, f"{name}.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", out_v, "-i", wav, "-c:v", "copy", "-c:a", "aac",
                    "-b:a", "160k", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "48000", "-shortest",
                    "-movflags", "+faststart", final], check=True)
    os.remove(out_v)
    print(f"done: {final} ({total:.1f}s)", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("work")
    ap.add_argument("--photo", required=True)
    ap.add_argument("--engine", default="http://localhost:50021")
    ap.add_argument("--out", default=None)
    ap.add_argument("--ep", type=lambda v: [int(x) for x in v.split(",")], default=None)
    a = ap.parse_args()
    out = a.out or a.work
    os.makedirs(out, exist_ok=True)
    def small_card(im):
        c = build.photo_card(im, series.FACE)
        return c.resize((int(c.width * 0.44), int(c.height * 0.44)), Image.LANCZOS)
    avatar = talking_photo.Avatar(a.photo, series.MOUTH, series.GESTURE, small_card)
    for cfg in SHORTS:
        if a.ep and cfg[0] not in a.ep:
            continue
        make_short(cfg, a.work, avatar, a.engine, out)


if __name__ == "__main__":
    main()
