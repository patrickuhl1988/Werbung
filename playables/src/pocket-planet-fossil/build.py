"""Baut playables/pocket-planet-fossil.html: spielbare Anzeige „Fossiliensuche“ für Pocket Planet.

    python playables/src/pocket-planet-fossil/build.py [--game "D:/Claude/Bridge"]

Grundlage ist das Fossil-Minispiel des Spiels (scripts/ui/games/fossil_session.gd): Steinplatte, Erde mit dem
Finger wegwischen, Fund. Aus dem Spielprojekt kommen die Bilder (assets/ui/minigames/steinplatte.webp,
fossil-fussspur/-farnblatt/-ei.webp, die Bauplan-Karte des Langhalses, Mo, die Pinsel-Geste), die Klänge
(assets/audio/sfx, mit ffmpeg auf Mono-MP3 verkleinert), ein Ausschnitt der Musik „Funkenflug“ (auf ~ -36 LUFS)
und die Schrift Nunito (Teilmenge, WOFF2). Planetenhintergrund aus playables/src/pocket-planet-common/maps,
App-Symbol aus images/icons/pocket-planet.png.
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
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
OUT = os.path.join(REPO, "playables", "pocket-planet-fossil.html")
COMMON = os.path.join(REPO, "playables", "src", "pocket-planet-common", "maps")
GLYPHS = "U+0020-007E,U+00A0-00FF,U+0152,U+0153,U+2013,U+2014,U+2018,U+2019,U+201A,U+201C,U+201D,U+201E,U+2026,U+00B7,U+2022"
MUSIC = ("radio_3_funkenflug", 15.0, 36.0)
# Name im Spiel -> (Datei, Filter). "brush" ist ein heller Ausschnitt aus sandstorm.ogg als Pinsel-Schleife.
SFX = {
    "brush": ("sandstorm.ogg", ["-ss", "0.55", "-t", "1.0"], "highpass=f=900,lowpass=f=7500,afade=t=in:d=0.04,afade=t=out:st=0.94:d=0.06"),
    "ui_tap": ("ui_tap.wav", [], None),
    "card_appear": ("card_appear.wav", [], None),
    "goal_done": ("goal_done.ogg", [], None),
    "card_choose": ("card_choose.ogg", [], None),
    "life_spark": ("life_spark.ogg", [], None),
    "lifeform_new": ("lifeform_new.ogg", [], None),
}
IMAGES = {
    # Schlüssel: (Pfad relativ zu assets/, Kantenlänge, Qualität)
    "slab": ("ui/minigames/steinplatte.webp", 512, 82),
    "fussspur": ("ui/minigames/fossil-fussspur.webp", 288, 82),
    "farnblatt": ("ui/minigames/fossil-farnblatt.webp", 288, 82),
    "ei": ("ui/minigames/fossil-ei.webp", 288, 82),
    "card": ("ui/cards/bauplan-urzeit-langhals.webp", 600, 80),
    "mo": ("ui/mo/mo-froh.webp", 168, 82),
    "hand": ("ui/gestures/geste-pinseln.webp", 192, 84),
}


def b64(data):
    return base64.b64encode(data).decode("ascii")


def webp(path, edge, quality):
    from PIL import Image
    im = Image.open(path)
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    scale = edge / max(im.size)
    if scale < 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, alpha_quality=90)
    return b64(buf.getvalue()), im.size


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
    src, pre, filt = SFX[name]
    path = os.path.join(game, "assets", "audio", "sfx", src)
    if not os.path.exists(path):
        sys.exit("Klang nicht gefunden: " + path)
    args = pre + ["-i", path, "-ac", "1", "-ar", "44100", "-b:a", "56k", "-map_metadata", "-1"]
    if filt:
        args[len(pre) + 2:len(pre) + 2] = ["-af", filt]
    return b64(ffmpeg(args))


def music(game):
    name, start, seconds = MUSIC
    path = os.path.join(game, "assets", "audio", "music", name + ".ogg")
    data = ffmpeg(["-ss", str(start), "-t", str(seconds), "-i", path, "-af", "loudnorm=I=-36:TP=-8:LRA=9",
                   "-ac", "1", "-ar", "32000", "-b:a", "40k", "-map_metadata", "-1"])
    return b64(data)


def font(path):
    from fontTools import subset
    with tempfile.TemporaryDirectory() as tmp:
        target = os.path.join(tmp, "f.woff2")
        subset.main([path, "--unicodes=" + GLYPHS, "--flavor=woff2", "--layout-features=kern", "--no-hinting",
                     "--desubroutinize", "--output-file=" + target])
        return b64(open(target, "rb").read())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="D:/Claude/Bridge", help="Pfad zum Pocket-Planet-Projekt")
    args = ap.parse_args()
    game = args.game
    if not os.path.exists(os.path.join(game, "scripts", "ui", "games", "fossil_session.gd")):
        sys.exit("Pocket-Planet-Projekt nicht gefunden unter " + game)
    img, sizes = {}, {}
    for key, (rel, edge, quality) in IMAGES.items():
        img[key], sizes[key] = webp(os.path.join(game, "assets", rel), edge, quality)
    img["planet"], _ = webp(os.path.join(COMMON, "planet-gruen-thumb.png"), 512, 70)
    img["icon"], _ = webp(os.path.join(REPO, "images", "icons", "pocket-planet.png"), 144, 84)
    data = {
        "img": img,
        "sfx": {name: sound(game, name) for name in SFX},
        "music": music(game),
        "font": font(os.path.join(game, "assets", "fonts", "Nunito.ttf")),
    }
    template = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    assert template.count("/*__DATA__*/") == 1
    html = template.replace("/*__DATA__*/", json.dumps(data, separators=(",", ":")))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    kb = {k: len(v) * 3 // 4 // 1024 for k, v in img.items()}
    snd = {k: len(v) * 3 // 4 // 1024 for k, v in data["sfx"].items()}
    print("pocket-planet-fossil.html: %d KB" % (len(html.encode("utf-8")) // 1024))
    print("  Bilder", kb)
    print("  Klänge", snd, "Musik", len(data["music"]) * 3 // 4 // 1024, "Schrift", len(data["font"]) * 3 // 4 // 1024)


if __name__ == "__main__":
    main()
