"""Gemeinsamer Baukasten der Pocket-Planet-Anzeigen ab Runde 2 (Evolution, Waldbrand, Fluss, Meteor, Tiefsee).

Jede Anzeige hat ein kleines build.py mit ihrer Stückliste und ruft build(spec). Daraus entsteht eine einzige
HTML-Datei: template.html der Anzeige + kit.css + kit.js (Brücke, Ton, Hinweis-Finger, Endkarte) + DATA (Bilder
als WebP, Klänge als MP3, Musik, Schrift Nunito als WOFF2, alles Base64).

spec = {
  "id": "pocket-planet-evolution",       # Dateiname playables/<id>.html und game-Feld der Brücke
  "here": <Ordner der Anzeige>,
  "images": {key: (pfad relativ zu assets/, kante, qualität)},
  "sprites": {key: (atlas, name, kante)},   # atlas = animals|plants|buildings (assets/props/<atlas>-atlas.png)
  "common": {key: (dateiname in pocket-planet-common/maps, kante, qualität)},
  "sfx": {key: (datei in assets/audio/sfx, [vor -i], filter oder None)},
  "music": (radio-name, start, sekunden),
  "limit_kb": 800,
}
"""
import argparse
import base64
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile

KIT = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(KIT, "..", "..", ".."))
MAPS = os.path.join(KIT, "maps")
GLYPHS = ("U+0020-007E,U+00A0-00FF,U+0152,U+0153,U+2013,U+2014,U+2018,U+2019,U+201A,U+201C,U+201D,U+201E,"
          "U+2026,U+00B7,U+2022,U+2190-2193,U+00D7,U+2665,U+2605")


def b64(data):
    return base64.b64encode(data).decode("ascii")


def _encode(im, quality):
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, alpha_quality=90)
    return b64(buf.getvalue())


def _fit(im, edge):
    from PIL import Image
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    scale = edge / max(im.size)
    if scale < 1:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    return im


def webp(path, edge, quality=82):
    from PIL import Image
    if not os.path.exists(path):
        sys.exit("Bild fehlt: " + path)
    im = _fit(Image.open(path), edge)
    return _encode(im, quality), im.size


_ATLAS = {}


def sprite(game, atlas, name, edge, quality=84):
    """Schneidet eine Figur aus assets/props/<atlas>-atlas.png (Raster laut <atlas>-atlas.json), knapp beschnitten."""
    from PIL import Image
    if atlas not in _ATLAS:
        meta = json.load(open(os.path.join(game, "assets", "props", atlas + "-atlas.json"), encoding="utf-8"))
        _ATLAS[atlas] = (meta, Image.open(os.path.join(game, "assets", "props", atlas + "-atlas.png")).convert("RGBA"))
    meta, img = _ATLAS[atlas]
    if name not in meta["names"]:
        sys.exit("Figur %s fehlt im Atlas %s" % (name, atlas))
    i, c = meta["names"].index(name), meta["cell"]
    cell = img.crop(((i % meta["cols"]) * c, (i // meta["cols"]) * c, (i % meta["cols"] + 1) * c, (i // meta["cols"] + 1) * c))
    box = cell.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    if box:
        cell = cell.crop(box)
    im = _fit(cell, edge)
    return _encode(im, quality), im.size


def ffmpeg(args):
    exe = shutil.which("ffmpeg")
    if not exe:
        sys.exit("ffmpeg fehlt")
    with tempfile.TemporaryDirectory() as tmp:
        target = os.path.join(tmp, "out.mp3")
        run = subprocess.run([exe, "-v", "error", "-y"] + args + [target], capture_output=True)
        if run.returncode != 0 or not os.path.exists(target):
            sys.exit("ffmpeg: " + run.stderr.decode("utf-8", "replace"))
        return open(target, "rb").read()


def sound(game, src, pre, filt, kbps=56):
    path = os.path.join(game, "assets", "audio", "sfx", src)
    if not os.path.exists(path):
        sys.exit("Klang nicht gefunden: " + path)
    args = list(pre) + ["-i", path]
    if filt:
        args += ["-af", filt]
    args += ["-ac", "1", "-ar", "44100", "-b:a", "%dk" % kbps, "-map_metadata", "-1"]
    return b64(ffmpeg(args))


def music(game, name, start, seconds):
    path = os.path.join(game, "assets", "audio", "music", name + ".ogg")
    if not os.path.exists(path):
        sys.exit("Musik nicht gefunden: " + path)
    data = ffmpeg(["-ss", str(start), "-t", str(seconds), "-i", path, "-af", "loudnorm=I=-34:TP=-8:LRA=9",
                   "-ac", "1", "-ar", "32000", "-b:a", "32k", "-map_metadata", "-1"])
    return b64(data)


def font(path):
    from fontTools import subset
    with tempfile.TemporaryDirectory() as tmp:
        target = os.path.join(tmp, "f.woff2")
        subset.main([path, "--unicodes=" + GLYPHS, "--flavor=woff2", "--layout-features=kern", "--no-hinting",
                     "--desubroutinize", "--output-file=" + target])
        return b64(open(target, "rb").read())


def build(spec):
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="D:/Claude/Bridge", help="Pfad zum Pocket-Planet-Projekt")
    args = ap.parse_args()
    game = args.game
    if not os.path.exists(os.path.join(game, "assets", "props", "animals-atlas.json")):
        sys.exit("Pocket-Planet-Projekt nicht gefunden unter " + game)
    img, sizes = {}, {}
    for key, (rel, edge, quality) in spec.get("images", {}).items():
        img[key], sizes[key] = webp(os.path.join(game, "assets", rel), edge, quality)
    for key, val in spec.get("sprites", {}).items():
        atlas, name, edge = val[:3]
        img[key], sizes[key] = sprite(game, atlas, name, edge, val[3] if len(val) > 3 else 84)
    for key, (name, edge, quality) in spec.get("common", {}).items():
        img[key], sizes[key] = webp(os.path.join(MAPS, name), edge, quality)
    img["icon"], sizes["icon"] = webp(os.path.join(REPO, "images", "icons", "pocket-planet.png"), 144, 84)
    img["hand"], sizes["hand"] = webp(os.path.join(game, "assets", "ui", "gestures", spec.get("hand", "geste-tippen.webp")), 192, 84)
    data = {
        "img": img,
        "size": {k: list(v) for k, v in sizes.items()},
        "sfx": {k: sound(game, *v) for k, v in spec.get("sfx", {}).items()},
        "music": music(game, *spec["music"]) if spec.get("music") else "",
        "font": font(os.path.join(game, "assets", "fonts", "Nunito.ttf")),
    }
    here = spec["here"]
    template = open(os.path.join(here, "template.html"), encoding="utf-8").read()
    kit_css = open(os.path.join(KIT, "kit.css"), encoding="utf-8").read().strip()
    kit_js = open(os.path.join(KIT, "kit.js"), encoding="utf-8").read().strip()
    kit_head = open(os.path.join(KIT, "kit-head.html"), encoding="utf-8").read().strip()
    for mark in ("/*__DATA__*/", "/*__KIT_CSS__*/", "/*__KIT_JS__*/", "<!--__KIT_HEAD__-->"):
        assert template.count(mark) == 1, mark
    html = (template.replace("<!--__KIT_HEAD__-->", kit_head).replace("/*__KIT_CSS__*/", kit_css)
            .replace("/*__KIT_JS__*/", kit_js).replace("/*__DATA__*/", json.dumps(data, separators=(",", ":"))))
    out = os.path.join(REPO, "playables", spec["id"] + ".html")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    size = len(html.encode("utf-8"))
    kb = lambda d: {k: len(v) * 3 // 4 // 1024 for k, v in d.items()}
    print("%s.html: %d KB" % (spec["id"], size // 1024))
    print("  Bilder", kb(img))
    print("  Klänge", kb(data["sfx"]), "Musik", len(data["music"]) * 3 // 4 // 1024, "Schrift", len(data["font"]) * 3 // 4 // 1024)
    limit = spec.get("limit_kb", 800)
    if size > limit * 1024:
        sys.exit("zu groß: %d KB > %d KB" % (size // 1024, limit))
    return out
