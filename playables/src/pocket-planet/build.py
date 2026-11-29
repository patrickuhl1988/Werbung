"""Baut playables/pocket-planet.html: spielbare Anzeige „Erwecke deinen Planeten“ für Pocket Planet.

    python playables/src/pocket-planet/build.py [--game D:/Claude/Bridge]

Aus dem Spielprojekt (nur lesend) kommen Hintergründe, Mo, Werkzeug-Symbole, Tier- und Pflanzenatlas, Klänge,
ein Musikausschnitt („Funkenflug“) und die Schrift Nunito. Die Planetenkarten (fels/ozean/gruen + Landmaske)
liegen gemeinsam unter playables/src/pocket-planet-common/maps. Wolken und die Plätze für Pflanzen und Tiere
werden hier deterministisch erzeugt.
"""
import argparse
import base64
import io
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
MAPS = os.path.join(HERE, "..", "pocket-planet-common", "maps")
OUT = os.path.join(HERE, "..", "..", "pocket-planet.html")
GLYPHS = "U+0020-007E,U+00A0-00FF,U+0152,U+0153,U+2013,U+2014,U+2018,U+2019,U+201A,U+201C,U+201D,U+201E,U+2026,U+00B7,U+2022,U+2190-2193,U+2713"

SFX = {  # Name: (Datei, Start, Länge oder None, Ausblenden)
    "card_appear": ("card_appear.wav", 0, None, 0),
    "card_choose": ("card_choose.ogg", 0, None, 0),
    "rain": ("rain.ogg", 0, None, .4),
    "waves": ("amb_layer_wellen_loop.ogg", 0, 3.6, 1.2),
    "life_spark": ("life_spark.ogg", 0, None, 0),
    "lifeform_new": ("lifeform_new.ogg", 0, None, 0),
    "epoch_complete": ("epoch_complete.ogg", 0, None, 0),
    "goal_done": ("goal_done.ogg", 0, None, 0),
    "ui_tap": ("ui_tap.wav", 0, None, 0),
}
MUSIC = ("radio_3_funkenflug.ogg", 12.0, 32.0)

PLANTS = ["laubbaum-1", "laubbaum-2", "laubbaum-3", "nadelbaum-1", "palme-1", "baumfarn", "farnbusch", "grasbuesche", "riesenblueher"]
ANIMALS = ["herdentier", "urzeit-langhals", "flamingo", "fisch-sprung", "fisch-blubbern", "wal", "fisch-abtauchen", "vogel"]
LAND_ANIMALS = ["herdentier", "urzeit-langhals", "herdentier", "flamingo", "urzeit-langhals"]
SEA_ANIMALS = ["fisch-sprung", "wal", "fisch-blubbern", "fisch-abtauchen", "fisch-sprung"]


def b64(data):
    return base64.b64encode(data).decode("ascii")


def webp(im, quality=78, size=None, alpha_quality=90):
    if size:
        im = im.resize(size, Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, alpha_quality=alpha_quality)
    return buf.getvalue()


def fit(im, box):
    im = im.copy()
    im.thumbnail((box, box), Image.LANCZOS)
    return im


# ---------- Planetenkarten, Wolken, Plätze ----------
def value_noise_sphere(w, h, octaves, seed):
    rng = np.random.default_rng(seed)
    lon = (np.arange(w) + .5) / w * 2 * math.pi - math.pi
    lat = math.pi / 2 - (np.arange(h) + .5) / h * math.pi
    lon, lat = np.meshgrid(lon, lat)
    p = np.stack([np.cos(lat) * np.sin(lon), np.sin(lat), np.cos(lat) * np.cos(lon)], -1)
    total, amp, norm = np.zeros((h, w)), 1.0, 0.0
    for o in range(octaves):
        f = 2.2 * 2 ** o
        n = int(math.ceil(2 * f)) + 3
        grid = rng.random((n, n, n))
        q = (p + 1) * f + 1
        i = np.floor(q).astype(int)
        t = q - i
        t = t * t * (3 - 2 * t)
        acc = np.zeros((h, w))
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    wgt = (t[..., 0] if dx else 1 - t[..., 0]) * (t[..., 1] if dy else 1 - t[..., 1]) * (t[..., 2] if dz else 1 - t[..., 2])
                    acc += wgt * grid[i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz]
        total += acc * amp
        norm += amp
        amp *= .5
    return total / norm


def clouds():
    n = value_noise_sphere(512, 256, 5, 7)
    lat = np.abs(np.linspace(1, -1, 256))[:, None]
    n = n - .06 * (lat > .8)
    c = np.clip((n - .5) / .17, 0, 1)
    c = c * c * (3 - 2 * c)
    return Image.fromarray((c * 255).astype(np.uint8), "L")


def erode(mask, r):
    out = mask.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            out &= np.roll(np.roll(mask, dy, 0), dx, 1)
    return out


def places():
    mask = np.asarray(Image.open(os.path.join(MAPS, "landmaske.png")).convert("RGB"))[..., 0] > 128
    ocean = np.asarray(Image.open(os.path.join(MAPS, "ozean.png")).convert("RGB")).astype(int)
    ice = ocean.sum(-1) > 600
    land = erode(mask & ~ice, 3)
    sea = erode(~mask & ~ice, 7)
    h, w = mask.shape
    rng = np.random.default_rng(11)

    def lonlat(x, y):
        return ((x + .5) / w * 2 * math.pi - math.pi, math.pi / 2 - (y + .5) / h * math.pi)

    def vec(lon, lat):
        return np.array([math.cos(lat) * math.sin(lon), math.sin(lat), math.cos(lat) * math.cos(lon)])

    def sample(ok, count, spacing, maxlat, taken):
        ys, xs = np.nonzero(ok)
        order = rng.permutation(len(xs))
        out = []
        for k in order:
            lon, lat = lonlat(xs[k], ys[k])
            if abs(lat) > maxlat:
                continue
            v = vec(lon, lat)
            if any(np.dot(v, t) > math.cos(spacing) for t in taken):
                continue
            taken.append(v)
            out.append((lon, lat))
            if len(out) >= count:
                break
        return out

    taken = []
    animals = []
    # Zwölf Tiere rund um den Planeten: je 30° Länge eins, Land und Meer im Wechsel.
    for k in range(12):
        lo, hi = -math.pi + k * math.pi / 6, -math.pi + (k + 1) * math.pi / 6
        xs0, xs1 = int((lo + math.pi) / (2 * math.pi) * w), int((hi + math.pi) / (2 * math.pi) * w)
        band = np.zeros_like(mask)
        band[:, xs0:xs1] = True
        want_land = k % 2 == 0
        got = sample((land if want_land else sea) & band, 1, .3, math.radians(42), taken)
        if not got:
            want_land = not want_land
            got = sample((land if want_land else sea) & band, 1, .3, math.radians(42), taken)
        if got:
            kind = (LAND_ANIMALS if want_land else SEA_ANIMALS)[len(animals) % 5]
            animals.append([round(got[0][0], 3), round(got[0][1], 3), ANIMALS.index(kind)])
    plants = []
    for lon, lat in sample(land, 120, .105, math.radians(62), taken):
        a = abs(math.degrees(lat))
        if a < 16:
            pool = ["palme-1", "palme-1", "riesenblueher", "laubbaum-2", "farnbusch", "baumfarn"]
        elif a < 38:
            pool = ["laubbaum-1", "laubbaum-2", "laubbaum-3", "grasbuesche", "farnbusch", "baumfarn", "riesenblueher"]
        else:
            pool = ["nadelbaum-1", "nadelbaum-1", "laubbaum-3", "grasbuesche"]
        kind = pool[int(rng.integers(len(pool)))]
        plants.append([round(lon, 3), round(lat, 3), PLANTS.index(kind), round(float(.8 + rng.random() * .4), 2)])
    birds = [[-.6, .35, ANIMALS.index("vogel")], [2.4, -.15, ANIMALS.index("vogel")]]
    return {"plants": plants, "animals": animals, "birds": birds}


def planet_maps():
    out = {}
    for name, size, q in (("fels", 640, 70), ("ozean", 768, 64), ("gruen", 768, 64)):
        im = Image.open(os.path.join(MAPS, name + ".png")).convert("RGB")
        out[name] = b64(webp(im, q, (size, size // 2)))
    mask = Image.open(os.path.join(MAPS, "landmaske.png")).convert("RGB").split()[0].resize((384, 192), Image.LANCZOS)
    out["mask"] = b64(webp(mask.convert("RGB"), 70))
    out["clouds"] = b64(webp(clouds().convert("RGB"), 80))
    return out


# ---------- Bilder aus dem Spiel ----------
def atlas(game):
    sheets = {}
    for kind in ("animals", "plants"):
        meta = json.load(open(os.path.join(game, "assets", "props", kind + "-atlas.json"), encoding="utf-8"))
        sheets[kind] = (Image.open(os.path.join(game, "assets", "props", kind + "-atlas.png")).convert("RGBA"), meta)
    cell = 128
    names = [("plants", n) for n in PLANTS] + [("animals", n) for n in ANIMALS]
    cols = 6
    rows = (len(names) + cols - 1) // cols
    sheet = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    boxes = []
    for i, (kind, name) in enumerate(names):
        src, meta = sheets[kind]
        k = meta["names"].index(name)
        c = meta["cell"]
        im = src.crop(((k % meta["cols"]) * c, (k // meta["cols"]) * c, (k % meta["cols"] + 1) * c, (k // meta["cols"] + 1) * c))
        bb = im.getbbox() or (0, 0, c, c)
        im = im.crop(bb)
        s = (cell - 4) / max(im.size)
        im = im.resize((max(1, round(im.size[0] * s)), max(1, round(im.size[1] * s))), Image.LANCZOS)
        x0, y0 = (i % cols) * cell, (i // cols) * cell
        # Fußpunkt unten mittig in der Zelle
        sheet.alpha_composite(im, (x0 + (cell - im.size[0]) // 2, y0 + cell - im.size[1] - 2))
        boxes.append([x0 + (cell - im.size[0]) // 2, y0 + cell - im.size[1] - 2, im.size[0], im.size[1]])
    return b64(webp(sheet, 74, alpha_quality=70)), boxes


def img(game, rel, box, q=80):
    im = Image.open(os.path.join(game, "assets", rel)).convert("RGBA")
    bb = im.getbbox()
    if bb:
        im = im.crop(bb)
    return b64(webp(fit(im, box), q, alpha_quality=85))


def card_art(game, rel, box):
    im = Image.open(os.path.join(game, "assets", rel)).convert("RGB")
    w, h = im.size
    im = im.crop((0, int(h * .08), w, int(h * .08) + w))
    return b64(webp(im.resize((box, box), Image.LANCZOS), 74))


def background(game, name):
    im = Image.open(os.path.join(game, "assets", "backgrounds", name)).convert("RGB")
    return b64(webp(im, 70, (512, 768)))


# ---------- Ton, Schrift, Symbol ----------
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


def sound(game, spec):
    name, start, length, fade = spec
    src = os.path.join(game, "assets", "audio", "sfx", name)
    args = ["-ss", str(start)] + (["-t", str(length)] if length else []) + ["-i", src]
    filt = "loudnorm=I=-20:TP=-3:LRA=11"
    if fade:
        dur = length or float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src], capture_output=True, text=True).stdout)
        filt += ",afade=t=out:st=%.2f:d=%.2f" % (max(0, dur - fade), fade)
    return b64(ffmpeg(args + ["-af", filt, "-ac", "1", "-ar", "44100", "-b:a", "48k", "-map_metadata", "-1"]))


def music(game):
    name, start, length = MUSIC
    src = os.path.join(game, "assets", "audio", "music", name)
    return b64(ffmpeg(["-ss", str(start), "-t", str(length), "-i", src, "-af", "loudnorm=I=-36:TP=-9:LRA=11",
                       "-ac", "1", "-ar", "32000", "-b:a", "32k", "-map_metadata", "-1"]))


def font(path):
    from fontTools import subset
    with tempfile.TemporaryDirectory() as tmp:
        target = os.path.join(tmp, "f.woff2")
        subset.main([path, "--unicodes=" + GLYPHS, "--flavor=woff2", "--layout-features=kern", "--no-hinting", "--desubroutinize", "--output-file=" + target])
        return b64(open(target, "rb").read())


def icon():
    im = Image.open(os.path.join(REPO, "images", "icons", "pocket-planet.png")).convert("RGB").resize((144, 144), Image.LANCZOS)
    return b64(webp(im, 82))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="D:/Claude/Bridge", help="Pfad zum Pocket-Planet-Projekt")
    args = ap.parse_args()
    game = args.game
    if not os.path.exists(os.path.join(game, "assets", "props", "animals-atlas.png")):
        sys.exit("assets/props/animals-atlas.png nicht gefunden unter " + game)
    sheet, boxes = atlas(game)
    data = {
        "maps": planet_maps(),
        "places": places(),
        "atlas": sheet,
        "boxes": boxes,
        "nPlants": len(PLANTS),
        "animalNames": ANIMALS,
        "bg": {"dark": background(game, "hintergrund-leben.webp"), "light": background(game, "hintergrund-morgenhimmel.webp")},
        "mo": {m: img(game, "ui/mo/mo-%s.webp" % m, 160) for m in ("ruhig", "froh", "staunend")},
        "ui": {
            "regen": img(game, "ui/tools/werkzeug-regen.webp", 144),
            "funke": img(game, "ui/tools/werkzeug-funke.webp", 144),
            "tiere": card_art(game, "ui/cards/bauplan-fisch.webp", 200),
            "hand": img(game, "ui/gestures/geste-tippen.webp", 128),
            "swipe": img(game, "ui/gestures/geste-wischen.webp", 112),
        },
        "sfx": {k: sound(game, v) for k, v in SFX.items()},
        "music": music(game),
        "font": font(os.path.join(game, "assets", "fonts", "Nunito.ttf")),
        "icon": icon(),
    }
    template = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    assert template.count("/*__DATA__*/") == 1
    html = template.replace("/*__DATA__*/", json.dumps(data, separators=(",", ":")))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)

    def kb(v):
        return len(json.dumps(v)) // 1024
    print("pocket-planet.html: %d KB" % (len(html.encode("utf-8")) // 1024))
    print("  " + ", ".join("%s %d" % (k, kb(v)) for k, v in data.items()))
    print("  maps: " + ", ".join("%s %d" % (k, kb(v)) for k, v in data["maps"].items()))
    print("  sfx: " + ", ".join("%s %d" % (k, kb(v)) for k, v in data["sfx"].items()))
    print("  Plätze: %d Pflanzen, %d Tiere" % (len(data["places"]["plants"]), len(data["places"]["animals"])))


if __name__ == "__main__":
    main()
