"""Baut playables/halt-still-gesicht.html: spielbare Anzeige „Halt still, Schatz!“ für Halt still! Pickel & Pflege.

    python playables/src/halt-still-gesicht/build.py [--game "D:/Claude/dropn match"]

Das Gesicht der Frau aus dem Spiel mit drei Pickeln (Stirn, Nase, Kinn). Tippen → Kamerafahrt auf Porenhöhe
(Macro-Haut des Spiels, Pickel/Eiter/Kern/Spritzer programmiert in WebGL + Canvas), Halten zum Drücken,
Bild-in-Bild-Gesicht reagiert. Finale: Glanz, Eincremen, Vorher/Nachher, Endkarte.

Bilder: assets/images/figures/woman, macro, tools/cream_tube, ui/icon (ChatGPT, für das Spiel erzeugt).
Töne: assets/sounds (ElevenLabs, für das Spiel erzeugt). Pegel werden hier auf Zielwerte je Gruppe angeglichen
(lautestes 50-ms-Fenster bzw. Mittelwert bei Schleifen), Spitzen weich begrenzt. Zwischendateien liegen in .build/.
"""
import argparse
import base64
import io
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
COMMON = os.path.join(HERE, "..", "pocket-planet-common")
BUILD = os.path.join(HERE, ".build")
ID = "halt-still-gesicht"
SR = 44100

# Gesicht: Ausschnitt (links, oben, rechts, unten) im Originalbild 1024x1536 und Verkleinerung.
FACE_CROP = (0, 40, 1024, 1536)
FACE_SCALE = 0.66
# Bild-in-Bild: Augen bis Kinn.
PIP_CROP = (200, 330, 824, 1250)
PIP_W = 216

IMAGES = {
    # key: (pfad relativ zu assets/images, crop oder None, ziel (breite, höhe) oder kante, qualität)
    "face": ("figures/woman/face_clean.png", FACE_CROP, FACE_SCALE, 74),
    "relief": ("figures/woman/face_relief.png", FACE_CROP, FACE_SCALE, 72),
    "eyes": ("figures/woman/face_eyes_closed.png", FACE_CROP, FACE_SCALE, 72),
    "p_clean": ("figures/woman/face_clean.png", PIP_CROP, PIP_W, 78),
    "p_wince": ("figures/woman/face_wince.png", PIP_CROP, PIP_W, 78),
    "p_eyes": ("figures/woman/face_eyes_closed.png", PIP_CROP, PIP_W, 78),
    "p_relief": ("figures/woman/face_relief.png", PIP_CROP, PIP_W, 78),
    "skin_cheek": ("macro/skin_cheek.png", None, (512, 512), 70),
    "skin_nose": ("macro/skin_nose.png", None, (512, 512), 70),
    "cream": ("tools/cream_tube.png", None, 240, 80),
    "icon": ("ui/icon.png", None, 160, 82),
}

# key: (datei in assets/sounds, art, ziel-dB, kbps)
#   art "shot": ziel = lautestes 50-ms-RMS-Fenster; "loop": ziel = mittlerer RMS, Ende in den Anfang überblendet.
SOUNDS = {
    "pop_s1": ("pop_small_02.wav", "shot", -9, 64),
    "pop_s2": ("pop_small_04.wav", "shot", -9, 64),
    "pop_b1": ("pop_big_02.wav", "shot", -7, 64),
    "pop_b2": ("pop_big_04.wav", "shot", -7, 64),
    "core1": ("pop_core_01.wav", "shot", -8, 64),
    "core2": ("pop_core_03.wav", "shot", -8, 64),
    "splat1": ("splat_01.wav", "shot", -11, 56),
    "splat2": ("splat_04.wav", "shot", -11, 56),
    "snap1": ("strand_snap_01.wav", "shot", -12, 56),
    "snap2": ("strand_snap_03.wav", "shot", -12, 56),
    "leak1": ("leak_start_02.wav", "shot", -12, 56),
    "leak2": ("leak_start_04.wav", "shot", -12, 56),
    "touch": ("skin_touch_01.wav", "shot", -15, 48),
    "release": ("skin_release_01.wav", "shot", -16, 48),
    "whoosh1": ("camera_whoosh_01.wav", "shot", -16, 48),
    "whoosh2": ("camera_whoosh_02.wav", "shot", -16, 48),
    "f_hold": ("f_hold_02.wav", "shot", -15, 48),
    "f_wince": ("f_wince_01.wav", "shot", -15, 48),
    "f_relief1": ("f_relief_04.wav", "shot", -15, 48),
    "f_relief2": ("f_relief_03.wav", "shot", -15, 48),
    "dab": ("dab_01.wav", "shot", -15, 48),
    "ui_step": ("ui_step_done_01.wav", "shot", -17, 48),
    "ui_perfect": ("ui_perfect_01.wav", "shot", -15, 48),
    "ui_points": ("ui_points_01.wav", "shot", -19, 48),
    "ui_reveal": ("ui_reveal_01.wav", "shot", -17, 48),
    "ui_tap": ("ui_tap_01.wav", "shot", -19, 48),
    "ooze": ("ooze_01.ogg", "loop", -19, 48, 4.0),
    "creak": ("press_creak_01.ogg", "loop", -20, 48, 3.2),
    "rub": ("cream_rub_01.ogg", "loop", -21, 48, 3.0),
    "amb": ("amb_bathroom_01.ogg", "loop", -30, 32, 9.0),
}
# Erlaubte Spitzenbegrenzung in dB (sonst 6). Sehr kurze Knackser (Pops, Fäden) dürfen stärker verdichtet werden,
# damit sie neben den Schleifen knallen.
LIMIT = {"pop_s1": 12, "pop_s2": 12, "pop_b1": 8, "pop_b2": 9, "snap1": 10, "snap2": 10, "leak1": 8, "leak2": 8}


def b64(data):
    return base64.b64encode(data).decode("ascii")


def image(game, rel, crop, size, quality):
    path = os.path.join(game, "assets", "images", rel)
    if not os.path.exists(path):
        sys.exit("Bild fehlt: " + path)
    im = Image.open(path)
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    if crop:
        im = im.crop(crop)
    if isinstance(size, float):
        im = im.resize((round(im.width * size), round(im.height * size)), Image.LANCZOS)
    elif isinstance(size, tuple):
        im = im.resize(size, Image.LANCZOS)
    else:
        s = size / max(im.size)
        if s < 1:
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, alpha_quality=90)
    return b64(buf.getvalue()), im.size


def bg_color(game):
    im = Image.open(os.path.join(game, "assets", "images", "figures/woman/face_clean.png")).convert("RGB")
    a = np.asarray(im.crop((0, 0, 60, 200)), dtype=np.float32).reshape(-1, 3).mean(0)
    return "#%02x%02x%02x" % tuple(int(round(v)) for v in a)


def decode(path):
    run = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    if run.returncode != 0:
        sys.exit("ffmpeg: " + run.stderr.decode("utf-8", "replace"))
    return np.frombuffer(run.stdout, dtype=np.float32).copy()


def db(x):
    return 20 * np.log10(max(float(x), 1e-9))


def rms_max(x, win=0.05):
    n = int(SR * win)
    if len(x) < n:
        return db(np.sqrt(np.mean(x * x)))
    c = np.cumsum(np.concatenate([[0.0], x.astype(np.float64) ** 2]))
    r = np.sqrt((c[n:] - c[:-n]) / n)
    return db(r.max())


def limit(x, ceiling=0.89):
    """Weicher Spitzenbegrenzer: Vorausschau 3 ms, Rückkehr 60 ms."""
    a = np.abs(x)
    if a.max() <= ceiling:
        return x
    g = np.minimum(1.0, ceiling / np.maximum(a, 1e-9))
    la = int(SR * 0.003)
    from numpy.lib.stride_tricks import sliding_window_view
    gp = np.concatenate([g, np.ones(la)])
    g = sliding_window_view(gp, la + 1).min(axis=1)[:len(x)]
    rel = np.exp(-1.0 / (SR * 0.06))
    out = np.empty_like(g)
    cur = 1.0
    for i in range(len(g)):
        v = g[i]
        cur = v if v < cur else v + (cur - v) * rel
        out[i] = cur
    return x * out


def trim(x):
    thr = 10 ** (-48 / 20)
    idx = np.nonzero(np.abs(x) > thr)[0]
    if not len(idx):
        return x
    a = max(0, idx[0] - int(SR * 0.004))
    b = min(len(x), idx[-1] + int(SR * 0.03))
    y = x[a:b].copy()
    f = min(len(y) // 4, int(SR * 0.02))
    if f > 0:
        y[-f:] *= np.linspace(1, 0, f)
    return y


def loopify(x, seconds):
    xf = int(SR * 0.35)
    n = min(int(SR * seconds), len(x) - xf)
    y = x[:n].copy()
    t = np.linspace(0, 1, xf)
    y[:xf] = x[:xf] * np.sin(t * np.pi / 2) + x[n:n + xf] * np.cos(t * np.pi / 2)
    return y


def encode(name, x, kbps):
    os.makedirs(BUILD, exist_ok=True)
    raw = os.path.join(BUILD, name + ".f32")
    out = os.path.join(BUILD, name + ".mp3")
    x.astype(np.float32).tofile(raw)
    run = subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", raw,
                          "-c:a", "libmp3lame", "-b:a", "%dk" % kbps, "-map_metadata", "-1", out], capture_output=True)
    if run.returncode != 0:
        sys.exit("ffmpeg: " + run.stderr.decode("utf-8", "replace"))
    return open(out, "rb").read()


def sound(game, key, spec):
    src, kind, target, kbps = spec[:4]
    path = os.path.join(game, "assets", "sounds", src)
    if not os.path.exists(path):
        sys.exit("Klang fehlt: " + path)
    x = decode(path)
    if kind == "shot":
        x = trim(x)
        lvl = rms_max(x)
    else:
        x = loopify(x, spec[4])
        lvl = db(np.sqrt(np.mean(x * x)))
    peak = db(np.abs(x).max())
    gdb = min(target - lvl, LIMIT.get(key, 6) - 1.0 - peak)   # Spitzenbegrenzung gedeckelt, sonst klingen Pops platt
    gain = 10 ** (gdb / 20)
    y = limit(x * gain)
    data = encode(key, y, kbps)
    return b64(data), "%s %+.1f dB (Ziel %+.1f)" % (src, gdb, target - lvl)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="D:/Claude/dropn match", help="Pfad zum Spielprojekt (nur lesen)")
    args = ap.parse_args()
    game = args.game
    if not os.path.exists(os.path.join(game, "assets", "images", "figures", "woman", "face_clean.png")):
        sys.exit("Spielprojekt nicht gefunden unter " + game)
    os.makedirs(BUILD, exist_ok=True)
    with open(os.path.join(BUILD, ".gitignore"), "w") as f:
        f.write("*\n")
    img, sizes = {}, {}
    for key, (rel, crop, size, q) in IMAGES.items():
        img[key], sizes[key] = image(game, rel, crop, size, q)
    sfx, notes = {}, {}
    for key, spec in SOUNDS.items():
        sfx[key], notes[key] = sound(game, key, spec)
    data = {
        "img": img,
        "size": {k: list(v) for k, v in sizes.items()},
        "sfx": sfx,
        "faceCrop": list(FACE_CROP), "faceScale": FACE_SCALE, "pipCrop": list(PIP_CROP),
        "bg": bg_color(game),
    }
    template = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    head = open(os.path.join(COMMON, "kit-head.html"), encoding="utf-8").read().strip()
    for mark in ("/*__DATA__*/", "<!--__KIT_HEAD__-->"):
        assert template.count(mark) == 1, mark
    html = template.replace("<!--__KIT_HEAD__-->", head).replace("/*__DATA__*/", json.dumps(data, separators=(",", ":")))
    out = os.path.join(REPO, "playables", ID + ".html")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    size = len(html.encode("utf-8"))
    kb = lambda d: {k: len(v) * 3 // 4 // 1024 for k, v in d.items()}
    print("%s.html: %d KB" % (ID, size // 1024))
    print("  Bilder", kb(img))
    print("  Klänge", kb(sfx))
    for k, v in notes.items():
        print("   ", k, v)
    if size > 1000 * 1024:
        sys.exit("zu groß: %d KB > 1000 KB" % (size // 1024))


if __name__ == "__main__":
    main()
