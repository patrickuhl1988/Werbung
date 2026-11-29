"""Baut die spielbaren SILK-FLOW-Anzeigen als je eine einzige HTML-Datei.

Aufruf (Werbung-Repo):  python playables/src/silk-flow/build.py [parade|arrows|wind|light|patchwork|sails ...] [--src "<Silk Flow Arrow>"]
Ohne Namen werden alle sechs gebaut. Ausgabe: playables/<out>.html

Quellen: Grafiken, Klänge, Lob-Stimmen und Musik aus dem Silk-Flow-Projekt (public/), Code aus diesem Ordner
(kit/ = gemeinsamer Rahmen, <spiel>/ = ad.json, body.html, style.css, game.js).
Benötigt: Python 3 mit Pillow (WebP), ffmpeg im PATH (MP3, Lautheit).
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
KIT = os.path.join(HERE, "kit")
DEFAULT_SRC = os.path.join(os.path.dirname(REPO), "Silk Flow Arrow")
ADS = ["parade", "arrows", "wind", "light", "patchwork", "sails"]

# Werbemodul wartet 8 s auf `wm:ready`; die übrigen Anzeigen liegen bei 0,3–0,8 MB.
BUDGET_BYTES = 700 * 1024
MUSIC_LUFS = -36.0  # wie die übrigen Anzeigen (Werbung-Commit 524d66b)

# Lob-Stimmen aus dem Spiel (public/praise, „Liam“), dieselbe Auswahl wie kit.js
PRAISE = ["Nice", "Lovely", "Sweet", "Great", "Super", "Awesome", "Brilliant", "Wonderful", "Excellent", "Amazing",
          "Fantastic", "Incredible", "Magnificent", "Spectacular", "Legendary", "Unbelievable", "Double", "Triple"]
COMMON_IMAGES = {"icon": ["public/app-icon.png", 132, 84, True]}
COMMON_SOUNDS = {"ui": "public/audio/sfx-tile.ogg"}


def ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if not exe:
        sys.exit("ffmpeg fehlt im PATH")
    return exe


def uri(mime: str, data: bytes) -> str:
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")


def webp(path: str, width: int, quality: int, alpha: bool, height: int | None = None) -> bytes:
    im = Image.open(path)
    im = im.convert("RGBA") if alpha else im.convert("RGB")
    if height and im.height > height and im.height * width / im.width > height:
        im = im.resize((max(1, round(im.width * height / im.height)), height), Image.LANCZOS)
    elif im.width > width:
        im = im.resize((width, max(1, round(im.height * width / im.width))), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6, alpha_quality=88)
    return buf.getvalue()


def mp3(path: str, tmp: str, name: str, extra: list[str] | None = None, rate: str = "40k") -> bytes:
    dst = os.path.join(tmp, name + ".mp3")
    subprocess.run([ffmpeg(), "-v", "error", "-y", "-i", path, *(extra or []), "-ac", "1", "-ar", "24000",
                    "-c:a", "libmp3lame", "-b:a", rate, dst], check=True)
    return open(dst, "rb").read()


def build_music(src: str, cfg: dict) -> tuple[str, float, int]:
    """Schleife aus der Spielmusik (mono, 32 kbit/s) und Lautstärke VOL für ~ -36 LUFS im Werbemodul."""
    start, length = float(cfg.get("start", 0)), float(cfg.get("len", 24))
    with tempfile.TemporaryDirectory() as tmp:
        dst = os.path.join(tmp, "music.mp3")
        fade = f"afade=t=in:st=0:d=0.05,afade=t=out:st={length - 0.1:.2f}:d=0.1"
        subprocess.run([ffmpeg(), "-v", "error", "-y", "-ss", str(start), "-t", str(length), "-i", os.path.join(src, cfg["file"]),
                        "-af", fade, "-ac", "1", "-ar", "24000", "-c:a", "libmp3lame", "-b:a", "32k", dst], check=True)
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
    ad_dir = os.path.join(HERE, name)
    cfg = json.loads(read(ad_dir, "ad.json"))
    images, sizes = {}, {}
    for key, (path, width, q, alpha, *rest) in {**COMMON_IMAGES, **cfg.get("images", {})}.items():
        data = webp(os.path.join(src, path), width, q, alpha, rest[0] if rest else None)
        images[key] = uri("image/webp", data)
        sizes[key] = len(data)
    sounds, snd_sizes = {}, {}
    with tempfile.TemporaryDirectory() as tmp:
        for key, path in {**COMMON_SOUNDS, **cfg.get("sounds", {})}.items():
            # "./x.ogg" liegt im Anzeigen-Ordner, alles andere im Silk-Flow-Projekt
            base = ad_dir if path.startswith("./") else src
            data = mp3(os.path.join(base, path), tmp, key)
            sounds[key] = uri("audio/mpeg", data)
            snd_sizes[key] = len(data)
        for word in PRAISE:
            data = mp3(os.path.join(src, "public", "praise", word.lower() + ".ogg"), tmp, "v" + word, rate="32k")
            sounds["v" + word] = uri("audio/mpeg", data)
            snd_sizes["v" + word] = len(data)
    music, vol, music_size = build_music(src, cfg["music"])

    css = slim_css(read(KIT, "kit.css") + "\n" + read(ad_dir, "style.css"))
    template = read(KIT, "template.html")
    head = read(KIT, "head-blocks.html").strip().replace("top:41.3%", cfg.get("brandPos", "top:auto;bottom:70px"))
    music_block = read(KIT, "music-block.html").strip().replace("__MUSIC__", music).replace("__VOL__", str(vol))
    kit = slim_js(read(KIT, "kit.js"))
    game = slim_js(read(ad_dir, "game.js"))
    for label, code in (("kit.js", kit), ("game.js", game)):
        if "</script" in code:
            sys.exit(f"{name}/{label} darf kein </script enthalten")
    meta = {"game": cfg["game"]}
    assets = ("window.__SF_META__=" + json.dumps(meta) + ";"
              + "window.__SF_ASSETS__=" + json.dumps(images, separators=(",", ":")) + ";"
              + "window.__SF_SOUNDS__=" + json.dumps(sounds, separators=(",", ":")) + ";")
    html = (template
            .replace("/*__CSS__*/", css)
            .replace("</head>", head + "</head>", 1)
            .replace("<!--__BODY__-->", read(ad_dir, "body.html").strip())
            .replace("/*__ASSETS__*/", assets)
            .replace("/*__KIT__*/", kit)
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
        "music_kb": round(music_size / 1024, 1), "music_vol": vol,
        "code_kb": round(len((kit + game).encode("utf-8")) / 1024, 1),
        "biggest_images": dict(sorted(((k, round(v / 1024, 1)) for k, v in sizes.items()), key=lambda kv: -kv[1])[:6]),
    }
    print(json.dumps(report, ensure_ascii=False))
    if total > BUDGET_BYTES:
        sys.exit(f"{name}: zu groß ({total} > {BUDGET_BYTES} Bytes)")
    return report


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("ads", nargs="*", default=ADS)
    ap.add_argument("--src", default=DEFAULT_SRC, help="Silk-Flow-Projektordner (mit public/)")
    args = ap.parse_args()
    if not os.path.isdir(os.path.join(args.src, "public")):
        sys.exit(f"Silk-Flow-Projekt nicht gefunden: {args.src}")
    for name in args.ads:
        build(name, args.src)


if __name__ == "__main__":
    main()
