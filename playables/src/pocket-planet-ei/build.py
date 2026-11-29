"""Baut playables/pocket-planet-ei.html: spielbare Anzeige „Schlüpf-Rätsel“ für Pocket Planet.

    python playables/src/pocket-planet-ei/build.py [--game D:/Claude/Bridge] [--levels]

Grundlage ist das Ei-Minispiel des Spiels (docs/konzept/22): ein Pfeil-Puzzle in der Silhouette
eines schlüpfenden Jungtiers. Regeln und Zeichnung sind in template.html aus
scripts/ui/games/arrow_board.gd, arrow_draw.gd und egg_session.gd übertragen.

Die Level kommen vom Generator des Spiels (tools/arrow-puzzle/lib, nur gelesen), aus derselben
Atlas-Silhouette wie im Spiel, nur gröber gerastert, damit die Pfeile auf 320 px Breite
fingergroß bleiben. Mit --levels werden masks/ und levels.json neu erzeugt (braucht tsx, siehe
make_levels.mts); sonst nimmt der Bau die eingecheckte levels.json.

Aus dem Spielprojekt (nur lesen): Hintergrund, Eier, Nester, Jungtiere (Tieratlas), Mo,
Tipp-Geste, Energiestern, Schrift Nunito, Pfeil-Klänge und weitere SFX, ein Ausschnitt der
Radiomusik „Funkenflug“ (Pixabay, auf -36 LUFS). Dazu aus diesem Repo das App-Symbol und das
Planetenbild aus pocket-planet-common.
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

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
OUT = os.path.join(REPO, "playables", "pocket-planet-ei.html")
TSX = "D:/Claude/Tiefsee Tempel/node_modules/.bin/tsx"
GLYPHS = ("U+0020-007E,U+00A0-00FF,U+0152,U+0153,U+2013,U+2014,U+2018,U+2019,U+201A,U+201C,U+201D,U+201E,"
          "U+2026,U+00B7,U+2665,U+2192")
SFX = ["arrow_tap", "arrow_whoosh1", "arrow_whoosh2", "arrow_whoosh3", "arrow_blocked", "arrow_fail", "arrow_hint",
       "arrow_combo", "arrow_win", "lifeform_new", "card_appear", "goal_done", "ui_tap"]
MUSIC = ("radio_3_funkenflug", 21.0, 34.0)          # Datei, Start, Länge in s
EGGS = [  # Reihenfolge im Ablauf: Moos-Ei im Nest → Langhals, Sand-Ei im Sandnest → Raubechse (wie data/balance.json)
    {"kind": "baby-langhals", "egg": "ei-moos", "nest": "nest"},
    {"kind": "baby-raubechse", "egg": "ei-sand", "nest": "nest-sand"},
]


def b64(data):
    return base64.b64encode(data).decode("ascii")


def webp(im, size=None, quality=80, fit=None):
    from PIL import Image
    im = im.copy()
    if fit:
        im.thumbnail(fit, Image.LANCZOS)
    if size:
        im = im.resize(size, Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6)
    return b64(buf.getvalue())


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


def sound(game, name):
    base = os.path.join(game, "assets", "audio", "sfx")
    for ext in (".ogg", ".wav"):
        src = os.path.join(base, name + ext)
        if os.path.exists(src):
            return b64(ffmpeg(["-i", src, "-ac", "1", "-ar", "44100", "-b:a", "56k", "-map_metadata", "-1"]))
    sys.exit("Klang nicht gefunden: " + name)


def music(game):
    name, start, length = MUSIC
    src = os.path.join(game, "assets", "audio", "music", name + ".ogg")
    return b64(ffmpeg(["-ss", str(start), "-t", str(length), "-i", src, "-af", "loudnorm=I=-36:TP=-9:LRA=11",
                       "-ac", "1", "-ar", "32000", "-b:a", "40k", "-map_metadata", "-1"]))


def font(path):
    from fontTools import subset
    with tempfile.TemporaryDirectory() as tmp:
        target = os.path.join(tmp, "f.woff2")
        subset.main([path, "--unicodes=" + GLYPHS, "--flavor=woff2", "--layout-features=kern", "--no-hinting",
                     "--desubroutinize", "--output-file=" + target])
        return b64(open(target, "rb").read())


def atlas_cell(game, kind):
    """Das Jungtier wie im Spiel (GameArt.baby): Zelle aus dem Tieratlas, auf die sichtbaren Pixel
    zugeschnitten (alpha > 60, wie make_masks.py), damit es genau auf der Silhouette liegt."""
    from PIL import Image
    meta = json.load(open(os.path.join(game, "assets", "props", "animals-atlas.json"), encoding="utf-8"))
    sheet = Image.open(os.path.join(game, "assets", "props", "animals-atlas.png")).convert("RGBA")
    size, cols = int(meta["cell"]), int(meta["cols"])
    i = meta["names"].index(kind)
    cell = sheet.crop(((i % cols) * size, (i // cols) * size, (i % cols + 1) * size, (i // cols + 1) * size))
    box = cell.getchannel("A").point(lambda a: 255 if a > 60 else 0).getbbox()
    return cell.crop(box)


def planet(path):
    """Fertige Planetenansicht als Scheibe mit weichem Rand (für die Endkarte)."""
    from PIL import Image, ImageDraw, ImageFilter
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    cx, cy, r = w * 0.5, h * 0.488, w * 0.41
    im = im.crop((int(cx - r), int(cy - r), int(cx + r), int(cy + r)))
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).ellipse((6, 6, im.size[0] - 6, im.size[1] - 6), fill=255)
    im.putalpha(mask.filter(ImageFilter.GaussianBlur(4)))
    return webp(im, size=(240, 240), quality=78)


def make_levels(game):
    sys.path.insert(0, HERE)
    import masks
    masks.make(game)
    if not os.path.exists(TSX):
        sys.exit("tsx nicht gefunden: " + TSX)
    run = subprocess.run([TSX, os.path.join(HERE, "make_levels.mts"), game], capture_output=True, text=True)
    print(run.stdout.strip())
    if run.returncode != 0:
        sys.exit(run.stderr)


def main():
    from PIL import Image
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="D:/Claude/Bridge", help="Pfad zum Pocket-Planet-Projekt")
    ap.add_argument("--levels", action="store_true", help="Masken und Level mit dem Generator des Spiels neu erzeugen")
    args = ap.parse_args()
    game = args.game
    if not os.path.exists(os.path.join(game, "scripts", "ui", "games", "arrow_board.gd")):
        sys.exit("Pocket-Planet-Projekt nicht gefunden: " + game)
    if args.levels:
        make_levels(game)
    levels = json.load(open(os.path.join(HERE, "levels.json"), encoding="utf-8"))
    pic = lambda rel: Image.open(os.path.join(game, "assets", rel)).convert("RGBA")
    eggs = []
    for e in EGGS:
        lv = levels[e["kind"]]
        eggs.append({"kind": e["kind"], "rows": lv["rows"], "cols": lv["cols"], "hearts": lv["hearts"],
                     "arrows": lv["arrows"], "solution": lv["solution"],
                     "egg": webp(pic("ui/minigames/%s.webp" % e["egg"]), fit=(240, 240), quality=82),
                     "nest": webp(pic("ui/minigames/%s.webp" % e["nest"]), fit=(320, 320), quality=78),
                     "baby": webp(atlas_cell(game, e["kind"]), quality=90)})
    data = {
        "eggs": eggs,
        "bg": webp(Image.open(os.path.join(game, "assets", "backgrounds", "hintergrund-leben.webp")).convert("RGB"), size=(540, 810), quality=70),
        "mo": webp(pic("ui/mo/mo-staunend.webp"), fit=(160, 160), quality=82),
        "moHappy": webp(pic("ui/mo/mo-froh.webp"), fit=(160, 160), quality=82),
        "finger": webp(pic("ui/gestures/geste-tippen.webp"), fit=(128, 128), quality=82),
        "star": webp(pic("ui/status/status-energie.webp"), fit=(64, 64), quality=85),
        "icon": webp(Image.open(os.path.join(REPO, "images", "icons", "pocket-planet.png")).convert("RGB"), size=(144, 144), quality=82),
        "planet": planet(os.path.join(REPO, "playables", "src", "pocket-planet-common", "maps", "planet-gruen-thumb.png")),
        "font": font(os.path.join(game, "assets", "fonts", "Nunito.ttf")),
        "sfx": {name: sound(game, name) for name in SFX},
        "music": music(game),
    }
    template = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    assert template.count("/*__DATA__*/") == 1
    html = template.replace("/*__DATA__*/", json.dumps(data, separators=(",", ":")))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    sizes = {k: len(json.dumps(v)) // 1024 for k, v in data.items()}
    print("pocket-planet-ei.html: %d KB" % (len(html.encode("utf-8")) // 1024), sizes)
    for e in eggs:
        print("  %-16s %dx%d  %d Pfeile" % (e["kind"], e["rows"], e["cols"], len(e["arrows"])))


if __name__ == "__main__":
    main()
