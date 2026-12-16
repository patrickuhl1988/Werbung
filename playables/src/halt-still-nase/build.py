"""Baut playables/halt-still-nase.html: spielbare Anzeige „Mitesser-Jagd auf der Nase“ für „Halt still! Pickel & Pflege“.

    python playables/src/halt-still-nase/build.py [--game "D:/Claude/dropn match"]

Nahansicht der Nase (skin_nose.png aus dem Spiel), darauf programmierte Mitesser und Pickel. Drücken und halten:
Komedonenheber bzw. zwei Wattestäbchen setzen an, die Haut wölbt sich, der Faden kommt am Stück heraus.
Bilder und Klänge stammen ausschließlich aus dem Spielprojekt (eigene Assets, ElevenLabs- bzw. ChatGPT-erzeugt).
Zwischendateien landen in .build/ (wird nicht eingecheckt).
"""
import argparse
import base64
import io
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
CACHE = os.path.join(HERE, ".build")
ID = "halt-still-nase"
LIMIT_KB = 1000
TARGET_KB = 900

# key: (pfad relativ zu assets/images, kante, qualität, ausschnitt oder None)
FACE_CROP = (180, 280, 850, 1130)
IMAGES = {
    "skin": ("macro/skin_nose.png", 1024, 70, None),
    "extractor": ("tools/extractor.png", 440, 80, None),
    "swab": ("tools/cotton_swab.png", 300, 80, None),
    "pad": ("tools/cotton_pad.png", 240, 78, None),
    "icon": ("ui/icon.png", 168, 84, None),
    "f_clean": ("figures/man/face_clean.png", 210, 76, FACE_CROP),
    "f_wince": ("figures/man/face_wince.png", 210, 76, FACE_CROP),
    "f_relief": ("figures/man/face_relief.png", 210, 76, FACE_CROP),
    "f_closed": ("figures/man/face_eyes_closed.png", 210, 76, FACE_CROP),
}

# key: (datei in assets/sounds, zusatzfilter oder None). Varianten heißen <name>_<n>; das Spiel wählt zufällig.
SOUNDS = {
    "pop_small_1": ("pop_small_01.wav", None), "pop_small_2": ("pop_small_03.wav", None), "pop_small_3": ("pop_small_04.wav", None),
    "pop_big_1": ("pop_big_02.wav", None), "pop_big_2": ("pop_big_03.wav", None),
    "pop_core_1": ("pop_core_01.wav", None), "pop_core_2": ("pop_core_04.wav", None),
    "leak_1": ("leak_start_01.wav", None), "leak_2": ("leak_start_02.wav", None),
    "ooze_1": ("ooze_01.ogg", None),
    "creak_1": ("press_creak_01.ogg", None),
    "splat_1": ("splat_01.wav", None), "splat_2": ("splat_02.wav", None),
    "snap_1": ("strand_snap_01.wav", None), "snap_2": ("strand_snap_03.wav", None), "snap_3": ("strand_snap_04.wav", None),
    "slide_1": ("blackhead_slide_01.wav", None), "slide_2": ("blackhead_slide_02.wav", None),
    "touch_1": ("skin_touch_01.wav", None), "touch_2": ("skin_touch_04.wav", None),
    "release_1": ("skin_release_01.wav", None), "release_2": ("skin_release_03.wav", None),
    "wipe_1": ("wipe_pad_01.ogg", None),
    "perfect_1": ("ui_perfect_01.wav", None),
    "points_1": ("ui_points_01.wav", None),
    "record_1": ("ui_record_01.wav", None),
    "reveal_1": ("ui_reveal_01.wav", None),
    "step_1": ("ui_step_done_01.wav", None),
    "tap_1": ("ui_tap_01.wav", None),
    "hold_1": ("m_hold_01.wav", None), "hold_2": ("m_hold_03.wav", None),
    "relief_1": ("m_relief_01.wav", None), "relief_2": ("m_relief_02.wav", None),
}
AMBIENCE = ("amb_bathroom_01.ogg", 12.0)

# Zeigefinger-Hand für Hinweis und Selbstspiel (eigene Vektorzeichnung, Fingerspitze bei 30 % / 8 %).
HAND_SVG = (
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>"
    "<g stroke='#6B3426' stroke-width='3.4' stroke-linejoin='round' stroke-linecap='round'>"
    "<path fill='#FFE2CF' d='M23 52V15a7.5 7.5 0 0 1 15 0v29l1-5a7 7 0 0 1 13.6 1.6V46a7 7 0 0 1 13.6.8V50a7 7 0 0 1 13.4 2.6V72"
    "c0 14-10 24-25 24H45c-9 0-15-4-20-11L13 66a7 7 0 0 1 10-9.6z'/>"
    "<path fill='none' d='M38 44v8M52 47v6M66 50v5'/></g>"
    "<path fill='#fff' opacity='.7' d='M27 15a3.6 3.6 0 0 1 7 0v5h-7z'/></svg>"
)


def b64(data):
    return base64.b64encode(data).decode("ascii")


def image(game, rel, edge, quality, crop):
    from PIL import Image
    path = os.path.join(game, "assets", "images", rel)
    if not os.path.exists(path):
        sys.exit("Bild fehlt: " + path)
    im = Image.open(path)
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    if crop:
        im = im.crop(crop)
    scale = edge / max(im.size)
    if scale < 1:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, alpha_quality=88)
    return b64(buf.getvalue()), list(im.size)


def ffmpeg(args, target):
    exe = shutil.which("ffmpeg")
    if not exe:
        sys.exit("ffmpeg fehlt")
    run = subprocess.run([exe, "-v", "error", "-y"] + args + [target], capture_output=True)
    if run.returncode != 0 or not os.path.exists(target):
        sys.exit("ffmpeg: " + run.stderr.decode("utf-8", "replace"))
    return open(target, "rb").read()


def sound(game, key, src, filt, kbps=56):
    path = os.path.join(game, "assets", "sounds", src)
    if not os.path.exists(path):
        sys.exit("Klang fehlt: " + path)
    args = ["-i", path]
    if filt:
        args += ["-af", filt]
    args += ["-ac", "1", "-ar", "44100", "-b:a", "%dk" % kbps, "-map_metadata", "-1"]
    return b64(ffmpeg(args, os.path.join(CACHE, key + ".mp3")))


def ambience(game, src, seconds):
    path = os.path.join(game, "assets", "sounds", src)
    fade = "afade=t=in:d=0.6,afade=t=out:st=%.2f:d=0.6" % (seconds - 0.6)
    args = ["-t", str(seconds), "-i", path, "-af", fade, "-ac", "1", "-ar", "22050", "-b:a", "24k", "-map_metadata", "-1"]
    return b64(ffmpeg(args, os.path.join(CACHE, "amb.mp3")))


def wm_embed():
    """Der Block <!-- wm-embed --> aus dem Pocket-Planet-Baukasten, 1:1 übernommen."""
    head = open(os.path.join(REPO, "playables", "src", "pocket-planet-common", "kit-head.html"), encoding="utf-8").read()
    a, b = head.index("<!-- wm-embed -->"), head.index("<!-- /wm-embed -->") + len("<!-- /wm-embed -->")
    return head[a:b]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="D:/Claude/dropn match", help="Pfad zum Spielprojekt (nur lesen)")
    game = ap.parse_args().game
    if not os.path.exists(os.path.join(game, "assets", "images", "macro", "skin_nose.png")):
        sys.exit("Spielprojekt nicht gefunden unter " + game)
    os.makedirs(CACHE, exist_ok=True)
    gi = os.path.join(CACHE, ".gitignore")
    if not os.path.exists(gi):
        open(gi, "w").write("*\n")
    img, size = {}, {}
    for key, (rel, edge, quality, crop) in IMAGES.items():
        img[key], size[key] = image(game, rel, edge, quality, crop)
    img["hand"] = None
    data = {
        "img": {k: v for k, v in img.items() if v},
        "size": size,
        "hand": "data:image/svg+xml;base64," + b64(HAND_SVG.encode("utf-8")),
        "sfx": {k: sound(game, k, *v) for k, v in SOUNDS.items()},
    }
    data["sfx"]["amb_1"] = ambience(game, *AMBIENCE)
    template = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    for mark in ("/*__DATA__*/", "<!--__WM_EMBED__-->"):
        assert template.count(mark) == 1, mark
    html = template.replace("<!--__WM_EMBED__-->", wm_embed()).replace("/*__DATA__*/", json.dumps(data, separators=(",", ":")))
    out = os.path.join(REPO, "playables", ID + ".html")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    total = len(html.encode("utf-8"))
    kb = lambda d: {k: len(v) * 3 // 4 // 1024 for k, v in d.items()}
    print("%s.html: %d KB" % (ID, total // 1024))
    print("  Bilder", kb(data["img"]))
    print("  Klänge", sum(kb(data["sfx"]).values()), "KB", kb(data["sfx"]))
    if total > LIMIT_KB * 1024:
        sys.exit("zu groß: %d KB > %d KB" % (total // 1024, LIMIT_KB))
    if total > TARGET_KB * 1024:
        print("Achtung: über dem Ziel von %d KB" % TARGET_KB)


if __name__ == "__main__":
    main()
