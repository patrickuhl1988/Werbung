"""Baut die spielbaren NULLWEAVE-Anzeigen als je eine einzige HTML-Datei.

Aufruf (Werbung-Repo):  python playables/src/nullweave/build.py [schlinge|boss ...] [--src "<Survivors Like>"]
Ohne Namen werden beide gebaut. Ausgabe: playables/<out>.html

Quellen: Grafiken, Klänge und Musik aus dem NULLWEAVE-Projekt (Godot, Ordner assets/ und store/neu/),
Code aus diesem Ordner (template.html, style.css, game.js; je Anzeige <name>.json).
Benötigt: Python 3 mit Pillow (WebP), ffmpeg im PATH (Musik-Schleife, Zuschnitt der Klänge, Lautheit).
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
DEFAULT_SRC = os.path.join(os.path.dirname(REPO), "Survivors Like")
ADS = ["schlinge", "boss"]
HEAD_BLOCKS = os.path.join(os.path.dirname(HERE), "silk-flow", "kit", "head-blocks.html")
MUSIC_BLOCK = os.path.join(os.path.dirname(HERE), "silk-flow", "kit", "music-block.html")

# Werbemodul wartet 8 s auf `wm:ready`; die übrigen Anzeigen liegen bei 0,3–1,2 MB. Klänge in Original-Qualität
# kosten etwas Platz, deshalb 900 KB statt der 700 KB der SILK-FLOW-Anzeigen.
BUDGET_BYTES = 900 * 1024
MUSIC_LUFS = -36.0  # wie die übrigen Anzeigen

# key: [Pfad im Spielprojekt, max. Breite, WebP-Qualität, Alpha]
COMMON_IMAGES = {
    "icon": ["store/neu/icon-512.png", 132, 84, False],
    "endArt": ["store/neu/feature-1024x500.png", 760, 74, False],
    "ada": ["assets/sprites/player/weberin_ada.png", 144, 84, True],
    "fussel": ["assets/sprites/enemies/fussel.png", 72, 80, True],
    "motte": ["assets/sprites/enemies/motte.png", 88, 80, True],
    "flicken": ["assets/sprites/enemies/flicken.png", 88, 80, True],
    "knaeuel": ["assets/sprites/enemies/knaeuel.png", 88, 80, True],
    "gem": ["assets/sprites/pickups/gem_blau.png", 40, 82, True],
    "nadel": ["assets/sprites/projectiles/nadel.png", 40, 86, True],
}
# Wenige Klänge, dafür unverändert aus dem Spiel (MP3 192 kbit/s Stereo, nur per Stream-Kopie zugeschnitten –
# keine Neukodierung). key: [Pfad, Start s, Ende s]; der Ausschnitt beginnt kurz vor dem Anschlag des Klangs.
# Die Anzeige blendet die letzten 80 ms aus und gleicht die Pegel über PEAK_DB an (beim Bauen gemessen).
COMMON_SOUNDS = {
    "loop": ["assets/sfx/loop_close.mp3", 0.85, 1.7],   # lautester Teil des Reißverschlusses, läuft mit dem Aufblitzen
    "snip": ["assets/sfx/schere.mp3", 0.12, 0.42],      # Scheren-Schnitt, wenn die Schlinge Monster vernäht
    "pop": ["assets/sfx/garn.mp3", 0.24, 0.75],         # weicher Garn-Plopp, wenn die Nadel ein Monster erledigt
    "levelUp": ["assets/sfx/level_up.mp3", 0.0, 1.4],
    "star": ["assets/sfx/star.mp3", 0.0, 1.0],
}
PEAK_DB = -3.0


def ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if not exe:
        sys.exit("ffmpeg fehlt im PATH")
    return exe


def uri(mime: str, data: bytes) -> str:
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")


def webp(path: str, width: int, quality: int, alpha: bool) -> bytes:
    im = Image.open(path)
    im = im.convert("RGBA") if alpha else im.convert("RGB")
    if im.width > width:
        im = im.resize((width, max(1, round(im.height * width / im.width))), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, alpha_quality=88)
    return buf.getvalue()


def mp3_cut(path: str, tmp: str, name: str, start: float, end: float) -> tuple[bytes, float, float]:
    """Ausschnitt per Stream-Kopie (Original-MP3-Frames, keine Neukodierung) + Pegel-Ausgleich auf PEAK_DB."""
    dst = os.path.join(tmp, name + ".mp3")
    subprocess.run([ffmpeg(), "-v", "error", "-y", "-i", path, "-ss", f"{start:.3f}", "-to", f"{end:.3f}",
                    "-map", "0:a", "-c:a", "copy", "-map_metadata", "-1", dst], check=True)
    probe = subprocess.run([ffmpeg(), "-hide_banner", "-nostats", "-i", dst, "-af", "volumedetect", "-f", "null", "-"],
                           capture_output=True, text=True)
    found = re.findall(r"max_volume:\s+(-?[\d.]+) dB", probe.stderr)
    peak = float(found[-1]) if found else 0.0
    gain = round(min(6.0, 10 ** ((PEAK_DB - peak) / 20)), 3)
    return open(dst, "rb").read(), gain, round(end - start, 3)


def build_music(src: str, cfg: dict) -> tuple[str, float, int]:
    """Schleife aus der Spielmusik (mono, 32 kbit/s) und Lautstärke VOL für ~ -36 LUFS im Werbemodul."""
    start, length = float(cfg.get("start", 0)), float(cfg.get("len", 24))
    with tempfile.TemporaryDirectory() as tmp:
        dst = os.path.join(tmp, "music.mp3")
        fade = f"afade=t=in:st=0:d=0.05,afade=t=out:st={length - 0.1:.2f}:d=0.1"
        subprocess.run([ffmpeg(), "-v", "error", "-y", "-ss", str(start), "-t", str(length), "-i",
                        os.path.join(src, cfg["file"]), "-af", fade, "-ac", "1", "-ar", "24000",
                        "-c:a", "libmp3lame", "-b:a", "32k", dst], check=True)
        probe = subprocess.run([ffmpeg(), "-hide_banner", "-nostats", "-i", dst, "-af", "ebur128", "-f", "null", "-"],
                               capture_output=True, text=True)
        found = re.findall(r"I:\s+(-?[\d.]+) LUFS", probe.stderr)
        lufs = float(found[-1]) if found else -20.0
        data = open(dst, "rb").read()
    vol = round(min(1.0, 10 ** ((MUSIC_LUFS - lufs) / 20)), 3)
    return base64.b64encode(data).decode("ascii"), vol, len(data)


def slim_js(src: str) -> str:
    """Block-Kommentare und Einrückung weg, Zeilenumbrüche bleiben (sicher für ASI)."""
    src = re.sub(r"/\*[\s\S]*?\*/", "", src)
    lines = []
    for line in src.splitlines():
        line = line.strip()
        if not line or line.startswith("//"):
            continue
        line = re.sub(r"\s+//\s[^'\"`]*$", "", line)
        lines.append(line)
    return "\n".join(lines)


def slim_css(css: str) -> str:
    css = re.sub(r"/\*[\s\S]*?\*/", "", css)
    return re.sub(r"\s*\n\s*", "", css)


def read(*parts: str) -> str:
    return open(os.path.join(*parts), encoding="utf-8").read()


def build(name: str, src: str) -> dict:
    cfg = json.loads(read(HERE, name + ".json"))
    images, sizes = {}, {}
    for key, (path, width, q, alpha) in {**COMMON_IMAGES, **cfg.get("images", {})}.items():
        data = webp(os.path.join(src, path), width, q, alpha)
        images[key] = uri("image/webp", data)
        sizes[key] = len(data)
    sounds, snd_sizes, snd_meta = {}, {}, {}
    with tempfile.TemporaryDirectory() as tmp:
        for key, (path, start, end) in {**COMMON_SOUNDS, **cfg.get("sounds", {})}.items():
            data, gain, dur = mp3_cut(os.path.join(src, path), tmp, key, start, end)
            sounds[key] = uri("audio/mpeg", data)
            snd_sizes[key] = len(data)
            snd_meta[key] = {"gain": gain, "dur": dur}
    music, vol, music_size = build_music(src, cfg["music"])

    head = read(HEAD_BLOCKS).strip().replace("top:41.3%", cfg.get("brandPos", "top:auto;bottom:70px"))
    music_block = read(MUSIC_BLOCK).strip().replace("__MUSIC__", music).replace("__VOL__", str(vol))
    game = slim_js(read(HERE, "game.js"))
    if "</script" in game:
        sys.exit("game.js darf kein </script enthalten")
    meta = {"game": cfg["game"], "mode": cfg["mode"]}
    assets = ("window.__NW_META__=" + json.dumps(meta) + ";"
              + "window.__NW_ASSETS__=" + json.dumps(images, separators=(",", ":")) + ";"
              + "window.__NW_SOUNDS__=" + json.dumps(sounds, separators=(",", ":")) + ";"
              + "window.__NW_SFX__=" + json.dumps(snd_meta, separators=(",", ":")) + ";")
    html = (read(HERE, "template.html")
            .replace("/*__CSS__*/", slim_css(read(HERE, "style.css")))
            .replace("</head>", head + "</head>", 1)
            .replace("/*__ASSETS__*/", assets)
            .replace("/*__GAME__*/", game)
            .replace("</body>", music_block + "\n</body>", 1))
    if re.search(r"/\*__|<!--__|__MUSIC__|__VOL__", html):
        sys.exit(f"{name}: Platzhalter nicht ersetzt")
    out = os.path.join(REPO, "playables", cfg["out"])
    open(out, "w", encoding="utf-8", newline="\n").write(html)
    total = len(html.encode("utf-8"))
    report = {
        "file": os.path.relpath(out, REPO).replace("\\", "/"), "kb": round(total / 1024, 1),
        "images_kb": round(sum(sizes.values()) / 1024, 1), "sounds_kb": round(sum(snd_sizes.values()) / 1024, 1),
        "sfx": snd_meta, "music_kb": round(music_size / 1024, 1), "music_vol": vol, "code_kb": round(len(game.encode("utf-8")) / 1024, 1),
        "biggest_images": dict(sorted(((k, round(v / 1024, 1)) for k, v in sizes.items()), key=lambda kv: -kv[1])[:5]),
    }
    print(json.dumps(report, ensure_ascii=False))
    if total > BUDGET_BYTES:
        sys.exit(f"{name}: zu groß ({total} > {BUDGET_BYTES} Bytes)")
    return report


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("ads", nargs="*", default=ADS)
    ap.add_argument("--src", default=DEFAULT_SRC, help="NULLWEAVE-Projektordner (mit assets/ und store/neu/)")
    args = ap.parse_args()
    if not os.path.isdir(os.path.join(args.src, "assets", "sprites")):
        sys.exit(f"NULLWEAVE-Projekt nicht gefunden: {args.src}")
    for name in args.ads:
        build(name, args.src)


if __name__ == "__main__":
    main()
