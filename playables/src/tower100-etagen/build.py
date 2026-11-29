"""Baut die spielbaren TOWER-100-Anzeigen im Design des Spiels (Nachtfunk):

    python playables/src/tower100-etagen/build.py --game "<Pfad zum Relic-Tower-Projekt>"

    playables/tower100.html              Etage 1–3 „Gesperrt“, „Kurzschluss“, „Hausmeisterzimmer“
    playables/tower100-polfilter.html    Etage 38 „Polfilter“
    playables/tower100-beschlagen.html   Etage 9 „Beschlagen“
    playables/tower100-schraeglage.html  Etage 8 „Schräglage“

    --test N baut nur Etage N als playables/_test_floor_NN.html (zum Prüfen beim Portieren, nicht einchecken).

Aus dem Godot-Projekt kommen die gemalten Raumbilder (assets/rooms/floor_NN.png, zugeschnitten wie
FloorRoom.draw_backdrop mit scripts/art_crops.gd), die gemalten Objekte (assets/props/floor_NN/*.png), Titel,
Hinweise und Zielzeit (scripts/floors/floor_NN.gd), Abschnitte (scripts/tower.gd), Item-Bilder und -Namen
(assets/items/*.png, scripts/items.gd), die Schrift Nunito (OFL, Teilmenge), das App-Symbol und die Klänge
(assets/sfx/*.ogg, als MP3 eingebettet). Rätsellogik und Zeichnungen sind in floor_NN.js übertragen.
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
ITEMS = ["phone", "key_small", "uv_lamp", "keycard"]
ADS = {
    "tower100": [1, 2, 3],
    "tower100-polfilter": [38],
    "tower100-beschlagen": [9],
    "tower100-schraeglage": [8],
}


def gd(s):
    return json.loads('"' + s + '"')


def b64(data):
    return base64.b64encode(data).decode("ascii")


def webp(im, q=80):
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=q, method=6)
    return buf.getvalue()


def src(game, n):
    return open(os.path.join(game, "scripts", "floors", "floor_%02d.gd" % n), encoding="utf-8").read()


def crops(game):
    s = open(os.path.join(game, "scripts", "art_crops.gd"), encoding="utf-8").read()
    return {int(n): tuple(float(v) for v in r) for n, *r in re.findall(r"(\d+): Rect2\(([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)", s)}


def room_image(game, n):
    im = Image.open(os.path.join(game, "assets", "rooms", "floor_%02d.png" % n)).convert("RGB")
    c = crops(game)
    if n in c:
        x, y, w, h = c[n]
    else:
        cut = im.height - im.width * ROOM_H / ROOM_W
        x, y, w, h = 0, cut / 2, im.width, im.height - cut
    return webp(im.crop((round(x), round(y), round(x + w), round(y + h))).resize((810, 1035), Image.LANCZOS), 78)


def props(game, n):
    """assets/props/floor_NN/*.png → WebP, höchstens 1,5-fache Raumgröße laut const PROPS."""
    folder = os.path.join(game, "assets", "props", "floor_%02d" % n)
    if not os.path.isdir(folder):
        return {}
    sizes = {k: (int(w), int(h)) for k, w, h in re.findall(r'"(\w+)": \[(\d+), (\d+),', src(game, n))}
    out = {}
    for f in sorted(os.listdir(folder)):
        if not f.endswith(".png"):
            continue
        name = f[:-4]
        im = Image.open(os.path.join(folder, f)).convert("RGBA")
        w, h = sizes.get(name, (300, 300))
        k = min(1.0, 1.5 * w / im.width, 1.5 * h / im.height)
        if k < 1:
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
        out[name] = b64(webp(im, 82))
    return out


def floor_data(game, n):
    s = src(game, n)
    title = re.search(r"const TITLE := \[" + GD_STR + ", " + GD_STR + r"\]", s)
    block = re.search(r"const HINTS := \[\n(.*?)\n\]", s, re.S).group(1)
    hints = [[gd(a), gd(b)] for a, b in re.findall(r"\[" + GD_STR + ", " + GD_STR + r"\]", block)]
    assert len(hints) == 3, "Etage %d: drei Hinweise erwartet" % n
    target = float(re.search(r"const TARGET_SECONDS := ([\d.]+)", s).group(1))
    t = open(os.path.join(game, "scripts", "tower.gd"), encoding="utf-8").read()
    sections = [[gd(a), gd(b)] for a, b in re.findall(r"\[" + GD_STR + ", " + GD_STR + r"\]", re.search(r"const SECTIONS := \[(.*?)\n\]", t, re.S).group(1))]
    return {"n": n, "title": [gd(title.group(1)), gd(title.group(2))], "hints": hints, "target": target,
            "section": sections[(n - 1) // 10], "sectionNo": (n - 1) // 10 + 1,
            "room": b64(room_image(game, n)), "props": props(game, n)}


def items(game):
    s = open(os.path.join(game, "scripts", "items.gd"), encoding="utf-8").read()
    names = {k: [gd(a), gd(b)] for k, a, b in re.findall(r'"(\w+)": \[' + GD_STR + ", " + GD_STR + r"\]", s.split("const SHORT")[0])}
    short = {k: [gd(a), gd(b)] for k, a, b in re.findall(r'"(\w+)": \[' + GD_STR + ", " + GD_STR + r"\]", s.split("const SHORT")[1].split("static func")[0])}
    out = {}
    for k in ITEMS:
        im = Image.open(os.path.join(game, "assets", "items", k + ".png")).convert("RGBA")
        im.thumbnail((128, 128), Image.LANCZOS)
        out[k] = {"img": b64(webp(im, 85)), "name": names[k], "short": short.get(k, names[k])}
    return out


def font(game):
    out = os.path.join(tempfile.mkdtemp(), "nunito.woff2")
    subprocess.run([sys.executable, "-m", "fontTools.subset", os.path.join(game, "assets", "fonts", "Nunito-Variable.ttf"),
                    "--unicodes=" + GLYPHS, "--layout-features=*", "--flavor=woff2", "--output-file=" + out], check=True)
    return open(out, "rb").read()


def app_icon(game):
    im = Image.open(os.path.join(game, "Play Store", "graphics", "app-icon-512.png")).convert("RGBA").resize((112, 112), Image.LANCZOS)
    return webp(im, 88)


_mp3 = {}


def sfx(game, name):
    """assets/sfx/<name>.ogg → MP3 (mono, 22,05 kHz, 48 kbit/s); MP3 spielt auch in WebViews ohne Vorbis."""
    if name not in _mp3:
        out = os.path.join(tempfile.mkdtemp(), name + ".mp3")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(game, "assets", "sfx", name + ".ogg"),
                        "-ac", "1", "-ar", "22050", "-b:a", "48k", out], check=True)
        _mp3[name] = b64(open(out, "rb").read())
    return _mp3[name]


def build(game, slug, floors, shared):
    js = [open(os.path.join(HERE, "floor_%02d.js" % n), encoding="utf-8").read().strip() for n in floors]
    every = "\n".join(js)
    used = set(re.findall(r'play\("(\w+)"', every)) | set(COMMON_SFX) | set(re.findall(r'material\("(\w+)"\)', every))
    used |= set(re.findall(r'\[\s*"(\w+)"\s*,\s*-?[\d.]+\s*\]', every)) & set(f[:-4] for f in os.listdir(os.path.join(game, "assets", "sfx")) if f.endswith(".ogg"))
    data = {"floors": [floor_data(game, n) for n in floors], "icon": shared["icon"], "items": shared["items"],
            "sfx": {k: sfx(game, k) for k in sorted(used)}}
    wrapped = "\n".join("  FLOOR_FNS.push((function () {\n" + j + "\n  return floorMain;\n  })());" for j in js)
    html = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    html = html.replace("/*__FONT__*/", shared["font"], 1)
    html = html.replace("  /*__FLOORS__*/", wrapped, 1)
    html = html.replace("/*__DATA__*/", json.dumps(data, ensure_ascii=False), 1)
    out = os.path.join(OUT_DIR, slug + ".html")
    open(out, "w", encoding="utf-8", newline="\n").write(html)
    print("geschrieben: %s %d KB · %d Etage(n) · %d Objektbilder · %d Klänge" % (
        os.path.relpath(out), len(html.encode()) // 1024, len(floors), sum(len(f["props"]) for f in data["floors"]), len(data["sfx"])))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default=os.path.join(HERE, "..", "..", "..", "..", "Relic Tower"))
    ap.add_argument("--ad", action="append", help="nur diese Anzeige(n), z. B. tower100-seerosen")
    ap.add_argument("--test", type=int, action="append", help="nur Etage N als _test_floor_NN.html bauen")
    a = ap.parse_args()
    shared = {"font": b64(font(a.game)), "icon": b64(app_icon(a.game)), "items": items(a.game)}
    for n in a.test or []:
        build(a.game, "_test_floor_%02d" % n, [n], shared)
    if a.test:
        return
    for slug, floors in ADS.items():
        if not a.ad or slug in a.ad:
            build(a.game, slug, floors, shared)


if __name__ == "__main__":
    main()
