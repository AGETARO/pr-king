#!/usr/bin/env python3
"""YouTube titles / descriptions with chapters, computed from the synthesized narration.

Usage: python3 youtube_meta.py <build_work_dir> <out_dir>
(<build_work_dir> is the folder build.py wrote to; the tts/*.wav files give the exact timings.)
"""
import importlib, os, sys, wave

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build, series  # noqa: E402

TAGS = "#AI #生成AI #Claude #ClaudeCode #AI初心者 #AIのはじめかた"

# YouTube titles: what the viewer gets comes first (the "▶ related video" link on Shorts and search
# results only show the beginning), the series number goes last.
YT_TITLES = {
    1: "生成AIってなに？初心者はどれを使えばいい？おすすめはClaude｜AIのはじめかた【第1回】",
    2: "AIに入れてはいけない情報と、Claudeの安全な始め方｜登録から最初の質問まで【第2回】",
    3: "AIは無料でどこまで使える？Claudeの無料版と有料版（Pro・Max・Ultra）のちがい【第3回】",
    4: "就活・仕事で使えるAIの話しかけ方｜答えがイマイチなときの直し方【第4回】",
    5: "AIへの頼み方で答えが変わる！伝わるプロンプトの書き方とテンプレート【第5回】",
    6: "プログラミング経験ゼロでもOK｜Claude Codeのインストールと最初の設定【第6回】",
    7: "言葉だけでアプリが作れる｜Claude CodeでToDoリストを作ってみた【第7回】",
    8: "お店の仕事はAIでこう変わる｜個人商店・飲食店・アパレルの活用例【第8回】",
    9: "AIの答えを仕事で使う前に｜金融・役所・政治家の活用例と正確さを高めるコツ【第9回】",
    10: "警察・消防・自衛隊のAI活用と、AI時代に大切な4つの力｜シリーズ最終回【第10回】",
}


def ts(t):
    t = int(t)
    return f"{t // 60}:{t % 60:02d}"


def chapters(ep, work):
    t, out = 0.3, []
    for i, sc in enumerate(ep["scenes"]):
        if not sc.get("endscreen"):
            out.append((t, sc["label"]))
        t += build.PAD_START
        for j in range(len(sc["lines"])):
            with wave.open(f"{work}/ep{ep['no']:02d}/tts/{i:02d}_{j:02d}.wav") as w:
                t += w.getnframes() / w.getframerate()
            t += build.GAP_LINE if j < len(sc["lines"]) - 1 else build.PAD_END + sc.get("hold", 0)
    # YouTube: first chapter at 0:00, chapters >= 10 s; merge repeated labels
    merged = []
    for st, lb in out:
        if merged and (merged[-1][1] == lb or st - merged[-1][0] < 10):
            continue
        merged.append((st, lb))
    merged[0] = (0, merged[0][1])
    return merged


def main():
    work, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    eps = [importlib.import_module(f"episodes.ep{n:02d}").EP for n in range(1, 11)]
    for k, ep in enumerate(eps):
        no = ep["no"]
        title = YT_TITLES.get(no) or f"{ep['title']}｜{series.SERIES}【第{no}回】"
        prev_l = f"◀ 前回：第{no - 1}回 {eps[k - 1]['title']}（ここに第{no - 1}回のURL）" if k else ""
        next_l = f"▶ 次回：第{no + 1}回 {eps[k + 1]['title']}" if k < 9 else "▶ 全10回、おつかれさまでした！"
        ch = "\n".join(f"{ts(st)} {lb}" for st, lb in chapters(ep, work))
        desc = f"""{ep['title']}
ナビ犬の「{series.NAVI_NAME}」といっしょに、AIのはじめかたを全10回で学ぶシリーズです。
パソコンが苦手な方、社内研修、これから就職する高校生・大学生の方にもおすすめです。

{prev_l}
{next_l}
▶ 全10回の再生リスト：（ここに再生リストのURL）

■ チャプター
{ch}

■ 注意
料金・利用条件・手順は{ep.get("as_of", "2026年11月")}時点の情報です。最新の内容は公式サイトで確認してください。
本動画は Anthropic 社とは関係のない非公式の解説です。Claude は Anthropic PBC の商標です。

■ クレジット
音声：{series.VOICE_CREDIT}
フォント：Zen Maru Gothic・Mochiy Pop One・Noto Color Emoji（SIL Open Font License 1.1）

{TAGS}
"""
        with open(f"{out}/第{no:02d}回.txt", "w", encoding="utf-8") as f:
            f.write(f"【タイトル】\n{title}\n\n【説明文】\n{desc.replace(chr(10) * 3, chr(10) * 2)}")
    print("ok")


if __name__ == "__main__":
    main()
