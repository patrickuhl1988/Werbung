"""Bereitet Bilder, Klänge und Schriften aus dem Spielprojekt „Gezinkt“ für die drei Anzeigen auf.

    python playables/src/gezinkt/prepare_assets.py "<Pfad>/Mobile Games/Lucky Catch"

Nur nötig, wenn sich Grafiken oder Klänge im Spiel ändern. Das Ergebnis liegt in assets/ und ist eingecheckt.
Braucht Pillow und ffmpeg. Musik: „Just Lute“ (Titelmusik). music_boss.ogg nie verwenden (Content ID).
"""
import shutil
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

GAME = Path(sys.argv[1]) / "godot"
HERE = Path(__file__).resolve().parent
OUT = HERE / "assets"
REPO = HERE.parents[2]
ILLU = GAME / "assets" / "illustrations"
FACES = GAME / "assets" / "portraits"
(OUT / "sfx").mkdir(parents=True, exist_ok=True)


def save(im, name, size=None, q=82):
    if size:
        im = im.resize(size, Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=q, method=6)


# Gegner: Ausschnitt (Mitte x, Mitte y, halbe Breite) wie FOCUS in godot/ui/components/art.gd, etwas weiter gefasst.
atlas = Image.open(ILLU / "opponents.png").convert("RGB")
save(atlas.crop((724, 0, 1448, 724)), "witch", (600, 600), 78)
save(atlas.crop((1448, 0, 2172, 724)), "fox", (600, 600), 78)


def face(name, cx, cy, half, size, q=80):
    im = Image.open(FACES / f"{name}.png").convert("RGB")
    w = im.width
    half = min(half, cx, 1 - cx, cy, 1 - cy)
    save(im.crop(tuple(round(v * w) for v in (cx - half, cy - half, cx + half, cy + half))), name, (size, size), q)


face("witch_tell", .50, .47, .46, 600, 78)
face("fox_tell", .54, .46, .40, 600, 78)
for name, cx, cy, half in [("magpie", .47, .45, .45), ("magpie_tell", .49, .47, .47), ("wolf", .52, .42, .42), ("wolf_tell", .53, .45, .42),
                           ("tailor", .50, .44, .44), ("raven", .53, .43, .43), ("owl", .51, .44, .44), ("owl_tell", .47, .46, .44), ("minstrel", .50, .45, .45)]:
    face(name, cx, cy, half, 380, 74)

save(Image.open(ILLU / "card_back.png").convert("RGB"), "back", (300, 420), 84)
save(Image.open(ILLU / "tavern.png").convert("RGB"), "tavern", (600, 1067), 70)

# Endkarte: Titelbild ohne die deutsche Unterzeile und ohne die Knöpfe. Der Schriftzug rückt an den Fuchs heran.
cover = Image.open(ILLU / "cover.png").convert("RGB")
W = cover.width
CUT, NEXT, END = 252, 300, 1150
feather = 14
hero = Image.new("RGB", (W, CUT + END - NEXT))
hero.paste(cover.crop((0, NEXT, W, END)), (0, CUT))
top = cover.crop((0, 0, W, CUT + feather))
mask = Image.new("L", top.size, 255)
d = ImageDraw.Draw(mask)
for i in range(2 * feather):
    d.line([(0, CUT - feather + i), (W, CUT - feather + i)], fill=round(255 * (1 - i / (2 * feather))))
hero.paste(top, (0, 0), mask)
save(hero, "hero", (600, round(600 * hero.height / W)), 76)

# Belohnungssymbole: Ring und Ärmel. Vom Ärmel nur die Vorderseite, die Karte steckt die Anzeige selbst hinein.
sheet = Image.open(ILLU / "rewards.png").convert("RGBA")
k, oy = sheet.width / 900, .24 * sheet.height
P = lambda pts: [(x * k, y * k + oy) for x, y in pts]
ring = sheet.crop(tuple(round(v) for v in (12 * k, 32 * k + oy, 272 * k, 296 * k + oy)))
save(ring, "ring", (200, round(200 * ring.height / ring.width)), 86)
front = [(320, 136), (338, 136), (362, 148), (400, 163), (440, 176), (480, 186), (528, 190), (560, 300), (560, 306), (286, 306), (286, 280)]
m = Image.new("L", sheet.size, 0)
ImageDraw.Draw(m).polygon(P(front), fill=255)
m = m.filter(ImageFilter.GaussianBlur(1))
cuff = Image.composite(sheet, Image.new("RGBA", sheet.size, (0, 0, 0, 0)), m)
box = tuple(round(v) for v in (290 * k, 132 * k + oy, 556 * k, 304 * k + oy))
cuff = cuff.crop(box)
save(cuff, "cuff", (360, round(360 * cuff.height / cuff.width)), 86)

icon = Image.open(GAME / "assets" / "icons" / "pokerfuchs.png").convert("RGBA")
save(icon, "icon", (192, 192), 86)
icon.resize((256, 256), Image.LANCZOS).save(REPO / "images" / "icons" / "gezinkt.png", optimize=True)


def mp3(src, dst, af, rate):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-af", af, "-ac", "1", "-ar", "44100", "-b:a", rate, str(dst)], check=True)


SFX = "card_deal card_flip board_three raise call fold showdown hand_win hand_lose candle_burn candle_out tell_2 trick_use caught praise praise_big duel_win run_lost ui_tap stamp".split()
for n in SFX:
    mp3(GAME / "audio" / "sfx" / f"{n}.wav", OUT / "sfx" / f"{n}.mp3", "volume=" + {"trick_use": "-6dB"}.get(n, "0dB"), "56k")
# 31 Sekunden Titelmusik als Schleife, leise genug für Effekte darüber.
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(GAME / "audio" / "music" / "music_title.ogg"), "-t", "31",
                "-af", "loudnorm=I=-20:TP=-3,afade=t=in:d=0.2,afade=t=out:st=29.2:d=1.8", "-ac", "1", "-ar", "32000", "-b:a", "40k", str(OUT / "music.mp3")], check=True)

fonts = HERE.parent / "stromauf" / "fonts"
for n in ("fraunces.woff2", "fraunces-OFL.txt", "outfit.woff2", "outfit-OFL.txt"):
    shutil.copy(fonts / n, OUT / n)
for f in sorted(OUT.rglob("*.*")):
    print(f"{f.stat().st_size / 1024:7.1f} KB  {f.relative_to(OUT)}")
