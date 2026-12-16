"""Baut playables/halt-still-vulkan.html: spielbare Anzeige „Der Riesenpickel“ für „Halt still! Pickel & Pflege“.

    python playables/src/halt-still-vulkan/build.py [--game "D:/Claude/dropn match"]

Ein einziger, riesiger Pickel auf der Wange: gedrückt halten baut Druck auf, er platzt, Eiter sprudelt in vier Schüben,
zum Schluss ploppt der Kern. Haut, Pickel, Eiter, Spritzer und Finger sind programmiert (WebGL + Canvas), aus dem Spiel
stammen nur die Hauttextur (assets/images/macro/skin_cheek.png), Wattepad, Icon, Logo und die Klänge (assets/sounds).

Alles landet base64-kodiert in einer einzigen HTML-Datei (Bilder WebP, Klänge MP3). Zwischendateien in .build/.
"""
import argparse
import base64
import io
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
BUILD = os.path.join(HERE, ".build")
ID = "halt-still-vulkan"
LIMIT_KB = 900

# key: (pfad relativ zu assets/images, kante, qualität, beschnitt auf Inhalt)
IMAGES = {
    "skin": ("macro/skin_cheek.png", 512, 74, False),
    "icon": ("ui/icon.png", 168, 84, False),
    "pad": ("tools/cotton_pad.png", 220, 80, True),
    "logo": ("ui/logo.png", 520, 86, True),
}

# key: (datei in assets/sounds, ziel-mittelpegel dB, kbit/s, [vorab-argumente])
# Pegel: jede Datei wird auf einen Ziel-Mittelpegel gebracht (Spitze höchstens -0,8 dB), danach mischt LEVEL im Template.
SOUNDS = {
    "pop": ("pop_big_02.wav", -21, 64, []),
    "pop2": ("pop_big_04.wav", -21, 64, []),
    "core": ("pop_core_01.wav", -17, 64, []),
    "core2": ("pop_core_03.wav", -17, 64, []),
    "leak": ("leak_start_01.wav", -23, 56, []),
    "leak2": ("leak_start_02.wav", -23, 56, []),
    "ooze": ("ooze_01.ogg", -24, 56, []),
    "creak": ("press_creak_01.ogg", -24, 48, []),
    "splat": ("splat_01.wav", -21, 56, []),
    "splat2": ("splat_02.wav", -21, 56, []),
    "splat3": ("splat_04.wav", -21, 56, []),
    "snap": ("strand_snap_01.wav", -24, 56, []),
    "snap2": ("strand_snap_02.wav", -24, 56, []),
    "blub": ("pop_small_01.wav", -26, 56, []),
    "blub2": ("pop_small_04.wav", -26, 56, []),
    "touch": ("skin_touch_01.wav", -24, 48, []),
    "release": ("skin_release_01.wav", -24, 48, []),
    "hold": ("f_hold_01.wav", -22, 48, []),
    "relief": ("f_relief_01.wav", -22, 48, []),
    "perfect": ("ui_perfect_01.wav", -24, 48, []),
    "record": ("ui_record_01.wav", -23, 48, []),
    "step": ("ui_step_done_01.wav", -24, 48, []),
    "points": ("ui_points_01.wav", -24, 48, []),
    "reveal": ("ui_reveal_01.wav", -24, 48, []),
    "fizz": ("fizz_01.wav", -26, 48, []),
    "wipe": ("wipe_pad_01.ogg", -25, 48, []),
    "tap": ("ui_tap_01.wav", -26, 40, []),
    "amb": ("amb_bathroom_01.ogg", -30, 24, []),
}


def b64(data):
    return base64.b64encode(data).decode("ascii")


def image(game, rel, edge, quality, crop):
    from PIL import Image
    path = os.path.join(game, "assets", "images", rel)
    if not os.path.exists(path):
        sys.exit("Bild fehlt: " + path)
    im = Image.open(path)
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    if crop and im.mode == "RGBA":
        box = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
        if box:
            im = im.crop(box)
    scale = edge / max(im.size)
    if scale < 1:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, alpha_quality=88)
    open(os.path.join(BUILD, os.path.basename(rel) + ".webp"), "wb").write(buf.getvalue())
    return b64(buf.getvalue()), list(im.size)


def ffmpeg():
    exe = shutil.which("ffmpeg")
    if not exe:
        sys.exit("ffmpeg fehlt")
    return exe


def levels(path):
    run = subprocess.run([ffmpeg(), "-hide_banner", "-i", path, "-af", "volumedetect", "-f", "null", "-"], capture_output=True)
    err = run.stderr.decode("utf-8", "replace")
    mean = float(re.search(r"mean_volume: (-?[\d.]+) dB", err).group(1))
    peak = float(re.search(r"max_volume: (-?[\d.]+) dB", err).group(1))
    return mean, peak


def sound(game, key, src, target, kbps, pre):
    path = os.path.join(game, "assets", "sounds", src)
    if not os.path.exists(path):
        sys.exit("Klang fehlt: " + path)
    mean, peak = levels(path)
    gain = min(target - mean, -0.8 - peak)
    out = os.path.join(BUILD, key + ".mp3")
    rate = "22050" if kbps <= 32 else "44100"
    run = subprocess.run([ffmpeg(), "-v", "error", "-y"] + pre + ["-i", path, "-af", "volume=%.2fdB" % gain, "-ac", "1", "-ar", rate,
                          "-c:a", "libmp3lame", "-b:a", "%dk" % kbps, "-map_metadata", "-1", out], capture_output=True)
    if run.returncode != 0:
        sys.exit("ffmpeg: " + run.stderr.decode("utf-8", "replace"))
    return b64(open(out, "rb").read()), round(gain, 1)


def embed_block():
    head = open(os.path.join(REPO, "playables", "src", "pocket-planet-common", "kit-head.html"), encoding="utf-8").read()
    m = re.search(r"<!-- wm-embed -->.*?<!-- /wm-embed -->", head, re.S)
    if not m:
        sys.exit("wm-embed-Block nicht gefunden")
    return m.group(0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="D:/Claude/dropn match", help="Pfad zum Spielprojekt (nur lesen)")
    game = ap.parse_args().game
    if not os.path.exists(os.path.join(game, "assets", "sounds")):
        sys.exit("Spielprojekt nicht gefunden unter " + game)
    os.makedirs(BUILD, exist_ok=True)
    img, size = {}, {}
    for key, (rel, edge, q, crop) in IMAGES.items():
        img[key], size[key] = image(game, rel, edge, q, crop)
    sfx, gains = {}, {}
    for key, (src, target, kbps, pre) in SOUNDS.items():
        sfx[key], gains[key] = sound(game, key, src, target, kbps, pre)
    data = {"img": img, "size": size, "sfx": sfx}
    template = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    for mark in ("/*__DATA__*/", "<!--__EMBED__-->"):
        assert template.count(mark) == 1, mark
    html = template.replace("<!--__EMBED__-->", embed_block()).replace("/*__DATA__*/", json.dumps(data, separators=(",", ":")))
    out = os.path.join(REPO, "playables", ID + ".html")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    total = len(html.encode("utf-8"))
    kb = lambda d: {k: len(v) * 3 // 4 // 1024 for k, v in d.items()}
    print("%s.html: %d KB" % (ID, total // 1024))
    print("  Bilder", kb(img))
    print("  Klänge", kb(sfx), "zusammen", sum(kb(sfx).values()), "KB")
    print("  Pegelanpassung dB", gains)
    if total > LIMIT_KB * 1024:
        sys.exit("zu groß: %d KB > %d KB" % (total // 1024, LIMIT_KB))


if __name__ == "__main__":
    main()
