"""Baut je eine spielbare Einzel-Etagen-Anzeige für TOWER 100:

    python playables/src/tower100-etagen/build.py --game "<Pfad zum Relic-Tower-Projekt>"

    playables/tower100-polfilter.html    Etage 38 „Polfilter“    (floor_38.js)
    playables/tower100-seerosen.html     Etage 56 „Seerosen“     (floor_56.js)
    playables/tower100-schneekugel.html  Etage 93 „Schneekugel“  (floor_93.js)

Aus dem Godot-Projekt kommen das gemalte Raumbild (assets/rooms/floor_NN.png, zugeschnitten wie
FloorRoom.draw_backdrop mit scripts/art_crops.gd), Titel und Hinweise (scripts/floors/floor_NN.gd), der
Abschnittsname (scripts/tower.gd), die Item-Symbole, die Schrift Nunito (OFL, Teilmenge), das App-Symbol und
die Klänge (assets/sfx/*.ogg, als MP3 eingebettet). Rätsellogik und Zeichnungen sind in floor_NN.js übertragen.
"""
import argparse
import base64
import io
import json
import os
import re
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "..", "..")
ROOM_W, ROOM_H = 540, 690
GLYPHS = "U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201A,U+201C,U+201D,U+201E,U+2026,U+00B7,U+2190,U+2192"
GD_STR = r'"((?:[^"\\]|\\.)*)"'
COMMON_SFX = ["wood", "metal", "glass", "paper", "plastic", "stone", "plant", "fabric", "empty", "discover", "wrong",
              "pickup", "bounce", "key", "unlock", "solved", "gong"]
FLOORS = {
    38: {"slug": "polfilter", "sfx": ["dial", "partial", "door"]},
    56: {"slug": "seerosen", "sfx": ["blub", "partial"]},
    93: {"slug": "schneekugel", "sfx": []},
}


def gd(s):
    return json.loads('"' + s + '"')


def b64(data):
    return base64.b64encode(data).decode("ascii")


def crops(game):
    src = open(os.path.join(game, "scripts", "art_crops.gd"), encoding="utf-8").read()
    return {int(n): tuple(float(v) for v in r) for n, *r in re.findall(r"(\d+): Rect2\(([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)", src)}


def room_image(game, n):
    im = Image.open(os.path.join(game, "assets", "rooms", "floor_%02d.png" % n)).convert("RGB")
    c = crops(game)
    if n in c:
        x, y, w, h = c[n]
    else:
        cut = im.height - im.width * ROOM_H / ROOM_W
        x, y, w, h = 0, cut / 2, im.width, im.height - cut
    im = im.crop((round(x), round(y), round(x + w), round(y + h))).resize((810, 1035), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=78, method=6)
    return buf.getvalue()


def floor_texts(game, n):
    src = open(os.path.join(game, "scripts", "floors", "floor_%02d.gd" % n), encoding="utf-8").read()
    title = re.search(r"const TITLE := \[" + GD_STR + ", " + GD_STR + r"\]", src)
    block = re.search(r"const HINTS := \[\n(.*?)\n\]", src, re.S).group(1)
    hints = [[gd(a), gd(b)] for a, b in re.findall(r"\[" + GD_STR + ", " + GD_STR + r"\]", block)]
    assert len(hints) == 3, "Etage %d: drei Hinweise erwartet" % n
    return [gd(title.group(1)), gd(title.group(2))], hints


def section(game, n):
    src = open(os.path.join(game, "scripts", "tower.gd"), encoding="utf-8").read()
    block = re.search(r"const SECTIONS := \[(.*?)\n\]", src, re.S).group(1)
    names = [[gd(a), gd(b)] for a, b in re.findall(r"\[" + GD_STR + ", " + GD_STR + r"\]", block)]
    return names[(n - 1) // 10]


def item_names(game):
    src = open(os.path.join(game, "scripts", "items.gd"), encoding="utf-8").read()
    return {k: [gd(a), gd(b)] for k, a, b in re.findall(r'"(\w+)": \[' + GD_STR + ", " + GD_STR + r"\]", src)}


def font(game):
    out = os.path.join(tempfile.mkdtemp(), "nunito.woff2")
    subprocess.run([sys.executable, "-m", "fontTools.subset", os.path.join(game, "assets", "fonts", "Nunito-Variable.ttf"),
                    "--unicodes=" + GLYPHS, "--layout-features=*", "--flavor=woff2", "--output-file=" + out], check=True)
    return open(out, "rb").read()


def app_icon(game):
    im = Image.open(os.path.join(game, "Play Store", "graphics", "app-icon-512.png")).convert("RGBA").resize((112, 112), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=88)
    return buf.getvalue()


_mp3 = {}


def sfx(game, name):
    """assets/sfx/<name>.ogg → MP3 (mono, 22,05 kHz, 48 kbit/s); MP3 spielt auch in WebViews ohne Vorbis."""
    if name not in _mp3:
        out = os.path.join(tempfile.mkdtemp(), name + ".mp3")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(game, "assets", "sfx", name + ".ogg"),
                        "-ac", "1", "-ar", "22050", "-b:a", "48k", out], check=True)
        _mp3[name] = b64(open(out, "rb").read())
    return _mp3[name]


def build(game, n, cfg, font_b64, icon_b64, names):
    title, hints = floor_texts(game, n)
    js = open(os.path.join(HERE, "floor_%02d.js" % n), encoding="utf-8").read()
    used = set(re.findall(r'play\("(\w+)"', js)) | set(COMMON_SFX) | set(cfg["sfx"])
    used |= set(re.findall(r'(?:material|mat)\("(\w+)"\)', js))
    items = {k: open(os.path.join(game, "assets", "items", k + ".svg"), encoding="utf-8").read().strip() for k in ("phone", "key_small")}
    data = {
        "rooms": [b64(room_image(game, n))],
        "icon": icon_b64,
        "items": items,
        "itemNames": names,
        "floor": {"n": n, "title": title, "hints": hints, "section": section(game, n)},
        "sfx": {k: sfx(game, k) for k in sorted(used)},
    }
    html = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    html = html.replace("/*__FONT__*/", font_b64, 1)
    html = html.replace("/*__FLOOR__*/", js.strip(), 1)
    html = html.replace("/*__DATA__*/", json.dumps(data, ensure_ascii=False), 1)
    out = os.path.join(OUT_DIR, "tower100-%s.html" % cfg["slug"])
    open(out, "w", encoding="utf-8", newline="\n").write(html)
    print("geschrieben: %s %d KB · Raum %d KB · %d Klänge" % (os.path.relpath(out), len(html.encode()) // 1024,
                                                             len(data["rooms"][0]) * 3 // 4 // 1024, len(data["sfx"])))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default=os.path.join(HERE, "..", "..", "..", "..", "Relic Tower"))
    ap.add_argument("--floor", type=int, action="append", help="nur diese Etage(n) bauen")
    a = ap.parse_args()
    font_b64, icon_b64, names = b64(font(a.game)), b64(app_icon(a.game)), item_names(a.game)
    for n, cfg in FLOORS.items():
        if not a.floor or n in a.floor:
            build(a.game, n, cfg, font_b64, icon_b64, names)


if __name__ == "__main__":
    main()
