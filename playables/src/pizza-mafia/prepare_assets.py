"""Bereitet Bilder, Schrift, Klaenge und Musikschleifen der Pizza-Mafia-Anzeigen aus dem Spielprojekt auf.

    python playables/src/pizza-mafia/prepare_assets.py "<Pfad>/Pizza Mafia/pizza-mafia/game"

Ergebnis: assets/ (WebP, MP3, WOFF2). Braucht Pillow, numpy, fonttools+brotli und ffmpeg im PATH.
Die Dateien in assets/ sind eingecheckt; das Skript muss nur laufen, wenn sich die Spielgrafik aendert.
"""
import io
import os
import subprocess
import sys

import numpy as np
from PIL import Image

GAME = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "assets")
ART = os.path.join(GAME, "assets", "art")
os.makedirs(OUT, exist_ok=True)


def img(src, name, width=None, quality=84, lossless=False):
    im = Image.open(os.path.join(ART, src))
    im = im.convert("RGBA" if "A" in im.getbands() or im.mode == "P" else "RGB")
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = os.path.join(OUT, name + ".webp")
    im.save(path, "WEBP", quality=quality, method=6, lossless=lossless, alpha_quality=92)
    print(f"{name}.webp {im.size} {os.path.getsize(path) // 1024} KB")


IMAGES = [
    ("v2/lokal_kueche.png", "scene_kueche", 649, 82), ("v2/lokal_karussell.png", "scene_karussell", 649, 82),
    ("v2/lokal_villa.png", "scene_villa", 649, 82),
    ("v2/cast_luigi.png", "cast_luigi", 300, 86), ("v2/cast_luigi_lose.png", "cast_luigi_lose", 300, 86),
    ("v2/cast_calzone.png", "cast_calzone", 300, 86), ("v2/cast_donna.png", "cast_donna", 300, 86),
    ("v2/salami.png", "salami", None, 96), ("v2/olive.png", "olive", None, 96), ("v2/ring.png", "ring", None, 92),
    ("v2/gold.png", "gold", None, 94), ("v2/specials_chili.png", "chili", 150, 90),
    ("v2/board_ehrenplatz.png", "crown", 150, 90),
    ("v2/relics_eroeffnungsangebot.png", "relic_eroeffnungsangebot", 150, 88),
    ("v2/relics_kettenraucher.png", "relic_kettenraucher", 150, 88),
    ("v2/relics_schiefer_turm.png", "relic_schiefer_turm", 150, 88),
    ("v3/win.png", "win", 520, 84), ("v3/loss.png", "loss", 520, 84),
    ("branding/logo.png", "logo", 480, 86), ("branding/app_icon.png", "icon", 144, 88),
]
for src, name, width, q in IMAGES:
    img(src, name, width, q)

# App-Symbol fuer die Configs (images/icons/pizza-mafia.png)
icon = Image.open(os.path.join(ART, "branding", "app_icon.png")).convert("RGB").resize((256, 256), Image.LANCZOS)
icon_path = os.path.join(HERE, "..", "..", "..", "images", "icons", "pizza-mafia.png")
icon.save(icon_path, optimize=True)
print("icon", os.path.getsize(icon_path) // 1024, "KB")

# Schrift: Fredoka (variabel, OFL) auf Latein beschraenkt
from fontTools import subset
opts = subset.Options()
opts.flavor = "woff2"
opts.layout_features = ["kern", "liga", "mark", "mkmk", "ccmp", "locl"]
font = subset.load_font(os.path.join(GAME, "assets", "fonts", "Fredoka.ttf"), opts)
sub = subset.Subsetter(opts)
sub.populate(unicodes=list(range(0x20, 0x250)) + list(range(0x300, 0x370)) + list(range(0x1E00, 0x1F00))
             + [0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2022, 0x2026, 0x2212, 0xD7, 0xB7, 0x20AC])
sub.subset(font)
subset.save_font(font, os.path.join(OUT, "fredoka.woff2"), opts)
print("fredoka.woff2", os.path.getsize(os.path.join(OUT, "fredoka.woff2")) // 1024, "KB")

# Klaenge: ElevenLabs-Effekte des Spiels, MP3 mono 64 kbit/s
SFX = ["button_tap", "drop_whoosh", "land_soft", "land_heavy", "coup_cash", "chain_2", "chain_3", "chain_4", "pieces_vanish",
       "cascade_fall", "column_full", "coins", "win_fanfare", "lose_trombone", "preview_tick", "daily_solved", "chili_burst",
       "gold_clink", "boss_intro_sting", "relic_equip", "honor_seat_chime", "menu_open"]
os.makedirs(os.path.join(OUT, "sfx"), exist_ok=True)
for s in SFX:
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(GAME, "assets", "sfx", s + ".ogg"), "-ac", "1", "-ar", "44100",
                    "-c:a", "libmp3lame", "-b:a", "64k", os.path.join(OUT, "sfx", s + ".mp3")], check=True)
print("sfx", sum(os.path.getsize(os.path.join(OUT, "sfx", s + ".mp3")) for s in SFX) // 1024, "KB")


# Musik: Ausschnitt, dessen Ende zum Anfang passt (Huellkurven-Korrelation), 2 s ueberblendet
def pcm(path, sr=11025):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32), sr


def loop(name, src, start, lmin, lmax, fade=2.0):
    path = os.path.join(GAME, "assets", "music", src)
    x, sr = pcm(path)
    hop = sr // 100
    env = np.sqrt(np.convolve(x * x, np.ones(hop) / hop, "same")[::hop])
    on = np.maximum(0, np.diff(env, prepend=env[0]))
    win = 600  # 6 s
    a = on[int(start * 100):int(start * 100) + win]
    best = (-1, lmin)
    for L in np.arange(lmin, lmax, 0.01):
        i = int((start + L) * 100)
        b = on[i:i + win]
        if len(b) < win:
            break
        c = float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
        if c > best[0]:
            best = (c, float(L))
    L = best[1]
    s, e = start, start + L
    flt = (f"[0]atrim={s + fade}:{e},asetpts=PTS-STARTPTS[a];[0]atrim={e}:{e + fade},asetpts=PTS-STARTPTS[b];"
           f"[0]atrim={s}:{s + fade},asetpts=PTS-STARTPTS[c];[b][c]acrossfade=d={fade}:c1=tri:c2=tri[bc];[a][bc]concat=n=2:v=0:a=1,"
           f"loudnorm=I=-18:TP=-2:LRA=11[o]")
    out = os.path.join(OUT, name + ".mp3")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-filter_complex", flt, "-map", "[o]", "-ac", "1", "-ar", "44100",
                    "-c:a", "libmp3lame", "-b:a", "64k", out], check=True)
    print(f"{name}.mp3 start {s:.2f} len {L:.2f} corr {best[0]:.2f} {os.path.getsize(out) // 1024} KB")


loop("music_run", "run.ogg", 24.0, 28.0, 38.0)
loop("music_boss", "run.ogg", 132.0, 28.0, 38.0)
loop("music_daily", "daily.ogg", 12.0, 28.0, 38.0)
