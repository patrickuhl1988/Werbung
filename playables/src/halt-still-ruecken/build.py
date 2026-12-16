"""Baut playables/halt-still-ruecken.html: spielbare Anzeige „Rücken nach dem Sport: Pickel-Feuerwerk“ für „Halt still!“.

    python playables/src/halt-still-ruecken/build.py [--game "D:/Claude/dropn match"]

Eine einzige HTML-Datei: template.html + DATA (Bilder als WebP, Klänge als MP3, alles Base64).
Bilder und Töne stammen ausschließlich aus dem Spielprojekt (assets/images, assets/sounds), Pickel, Eiter,
Spritzer und Glanz zeichnet die Anzeige selbst. Zwischendateien landen in .build/ (nicht im Repo).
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
ID = "halt-still-ruecken"
LIMIT_KB = 1000
TARGET_KB = 900

# Klänge: Schlüssel -> (Datei in assets/sounds, Ziel-RMS-Spitze in dBFS, kbit/s).
# Jede Datei wird auf dieselbe gefühlte Lautheit gebracht (RMS-Spitze, 50-ms-Fenster), ein Begrenzer fängt Spitzen ab;
# die eigentliche Mischung (LEVEL) steht im Template.
SFX = {
    "pop_small_1": ("pop_small_01.wav", -15, 64), "pop_small_2": ("pop_small_02.wav", -15, 64),
    "pop_small_3": ("pop_small_03.wav", -15, 64), "pop_small_4": ("pop_small_04.wav", -15, 64),
    "pop_big_1": ("pop_big_01.wav", -11, 64), "pop_big_2": ("pop_big_02.wav", -11, 64), "pop_big_3": ("pop_big_03.wav", -11, 64),
    "pop_core_1": ("pop_core_01.wav", -12, 56), "pop_core_2": ("pop_core_03.wav", -12, 56),
    "leak_start_1": ("leak_start_01.wav", -15, 56), "leak_start_2": ("leak_start_02.wav", -15, 56),
    "splat_1": ("splat_01.wav", -13, 56), "splat_2": ("splat_02.wav", -13, 56),
    "skin_touch_1": ("skin_touch_01.wav", -18, 48), "skin_touch_2": ("skin_touch_04.wav", -18, 48),
    "skin_release_1": ("skin_release_01.wav", -18, 48),
    "spray_mist_1": ("spray_mist_01.wav", -16, 56),
    "aftershave_pat_1": ("aftershave_pat_02.wav", -13, 56), "aftershave_pat_2": ("aftershave_pat_04.wav", -13, 56),
    "fizz_1": ("fizz_01.wav", -20, 48),
    "m_hold_1": ("m_hold_01.wav", -16, 48), "m_relief_1": ("m_relief_01.wav", -16, 48), "m_relief_2": ("m_relief_02.wav", -16, 48),
    "m_relax_1": ("m_relax_01.wav", -16, 48),
    "ui_perfect_1": ("ui_perfect_01.wav", -17, 48), "ui_record_1": ("ui_record_01.wav", -17, 48),
    "ui_reveal_1": ("ui_reveal_01.wav", -18, 48), "ui_points_1": ("ui_points_01.wav", -19, 48),
    "ui_step_done_1": ("ui_step_done_01.wav", -18, 48), "ui_tap_1": ("ui_tap_01.wav", -20, 48),
    "camera_whoosh_1": ("camera_whoosh_01.wav", -18, 48),
}
# Schleifen: Schlüssel -> (Datei, Ziel-RMS-Spitze, kbit/s, Sekunden)
LOOPS = {
    "ooze": ("ooze_01.ogg", -16, 56, 4.0),
    "press_creak": ("press_creak_01.ogg", -17, 56, 4.0),
}
AMB = ("amb_bathroom_01.ogg", 10.0)


def b64(data):
    return base64.b64encode(data).decode("ascii")


def ffmpeg_exe():
    exe = shutil.which("ffmpeg")
    if not exe:
        sys.exit("ffmpeg fehlt")
    return exe


def measure(path):
    """Spitzenpegel und RMS-Spitze (50 ms) in dBFS."""
    run = subprocess.run([ffmpeg_exe(), "-hide_banner", "-i", path, "-af",
                          "astats=metadata=0:measure_overall=Peak_level+RMS_peak:measure_perchannel=none", "-f", "null", "-"],
                         capture_output=True)
    err = run.stderr.decode("utf-8", "replace")
    peak = float(re.search(r"Peak level dB:\s*(-?[\d.]+|-inf)", err).group(1))
    rms = float(re.search(r"RMS peak dB:\s*(-?[\d.]+|-inf)", err).group(1))
    return peak, rms


def encode(path, filt, kbps, rate=44100, extra=None):
    os.makedirs(os.path.join(HERE, ".build"), exist_ok=True)
    target = os.path.join(HERE, ".build", "snd.mp3")
    args = [ffmpeg_exe(), "-v", "error", "-y"] + (extra or []) + ["-i", path, "-af", filt, "-ac", "1", "-ar", str(rate),
                                                                 "-b:a", "%dk" % kbps, "-map_metadata", "-1", target]
    run = subprocess.run(args, capture_output=True)
    if run.returncode != 0:
        sys.exit("ffmpeg: " + run.stderr.decode("utf-8", "replace"))
    return open(target, "rb").read()


def sound(game, name, target_rms, kbps, seconds=None):
    path = os.path.join(game, "assets", "sounds", name)
    if not os.path.exists(path):
        sys.exit("Klang fehlt: " + path)
    peak, rms = measure(path)
    gain = min(target_rms - rms, 10.0)      # höchstens +10 dB, den Rest fängt der Begrenzer
    filt = "volume=%.2fdB,alimiter=limit=0.89:attack=2:release=40:level=disabled" % gain
    extra = ["-t", str(seconds)] if seconds else None
    return b64(encode(path, filt, kbps, extra=extra)), round(gain, 1)


def ambience(game, name, seconds):
    path = os.path.join(game, "assets", "sounds", name)
    peak, rms = measure(path)
    gain = -22 - rms
    filt = "volume=%.2fdB,afade=t=in:d=0.4,afade=t=out:st=%.2f:d=0.6" % (gain, seconds - 0.6)
    return b64(encode(path, filt, 32, rate=22050, extra=["-t", str(seconds)]))


def webp(im, quality, alpha=False):
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, **({"alpha_quality": 85} if alpha else {}))
    return b64(buf.getvalue())


def images(game):
    from PIL import Image, ImageFilter
    import numpy as np
    G = os.path.join(game, "assets", "images")
    out, size = {}, {}
    # Rücken (Totale) mit der Poren-Struktur aus skin_back.png: Hochpass der Makro-Haut, nur auf der Haut (nicht auf dem Mint-Hintergrund).
    back = Image.open(os.path.join(G, "figures", "man", "back_clean.png")).convert("RGB")
    tex = Image.open(os.path.join(G, "macro", "skin_back.png")).convert("L").resize((560, 560), Image.LANCZOS)
    hp = np.asarray(tex, dtype=np.float32) - np.asarray(tex.filter(ImageFilter.GaussianBlur(5)), dtype=np.float32)
    w, h = back.size
    tile = np.tile(hp, (h // 560 + 1, w // 560 + 1))[:h, :w]
    b = np.asarray(back, dtype=np.float32)
    mint = np.array([207, 229, 220], dtype=np.float32)
    mask = np.clip((np.sqrt(((b - mint) ** 2).sum(-1)) - 25) / 40, 0, 1)
    b = np.clip(b + (tile * 1.25 * mask)[..., None], 0, 255).astype(np.uint8)
    im = Image.fromarray(b)
    out["back"], size["back"] = webp(im, 74), im.size
    a = Image.open(os.path.join(G, "tools", "aftershave.png")).convert("RGBA")
    a = a.crop(a.getchannel("A").point(lambda v: 255 if v > 10 else 0).getbbox())
    a.thumbnail((300, 300), Image.LANCZOS)
    out["aftershave"], size["aftershave"] = webp(a, 80, True), a.size
    ic = Image.open(os.path.join(G, "ui", "icon.png")).convert("RGB").resize((160, 160), Image.LANCZOS)
    out["icon"], size["icon"] = webp(ic, 84), ic.size
    return out, size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="D:/Claude/dropn match", help="Pfad zum Spielprojekt (nur lesen)")
    game = ap.parse_args().game
    if not os.path.exists(os.path.join(game, "assets", "sounds", "pop_big_01.wav")):
        sys.exit("Spielprojekt nicht gefunden unter " + game)
    img, size = images(game)
    sfx, gains = {}, {}
    for k, (name, tgt, kbps) in SFX.items():
        sfx[k], gains[k] = sound(game, name, tgt, kbps)
    for k, (name, tgt, kbps, sec) in LOOPS.items():
        sfx[k], gains[k] = sound(game, name, tgt, kbps, sec)
    sfx["amb"] = ambience(game, *AMB)
    data = {"img": img, "size": {k: list(v) for k, v in size.items()}, "sfx": sfx}
    template = open(os.path.join(HERE, "template.html"), encoding="utf-8").read()
    head = open(os.path.join(REPO, "playables", "src", "pocket-planet-common", "kit-head.html"), encoding="utf-8").read().strip()
    for mark in ("/*__DATA__*/", "<!--__KIT_HEAD__-->"):
        assert template.count(mark) == 1, mark
    html = template.replace("<!--__KIT_HEAD__-->", head).replace("/*__DATA__*/", json.dumps(data, separators=(",", ":")))
    out = os.path.join(REPO, "playables", ID + ".html")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    kb = len(html.encode("utf-8")) // 1024
    sz = lambda d: {k: len(v) * 3 // 4 // 1024 for k, v in d.items()}
    print("%s.html: %d KB" % (ID, kb))
    print("  Bilder", sz(img))
    print("  Klänge %d KB" % (sum(len(v) for v in sfx.values()) * 3 // 4 // 1024), "Verstärkung dB", gains)
    if kb > LIMIT_KB:
        sys.exit("zu groß: %d KB > %d KB" % (kb, LIMIT_KB))
    if kb > TARGET_KB:
        print("Achtung: über dem Ziel von %d KB" % TARGET_KB)


if __name__ == "__main__":
    main()
