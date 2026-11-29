"""Masken wie tools/arrow-puzzle/make_masks.py im Spiel, nur gröber (EDGE je Art in puzzles.json)."""
import json
import os
import sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
COVER = 0.5


def mask_for(cell, edge):
    alpha = cell.getchannel("A").point(lambda a: 255 if a > 60 else 0)
    alpha = alpha.crop(alpha.getbbox())
    w, h = alpha.size
    scale = edge / max(w, h)
    cols, rows = max(1, round(w * scale)), max(1, round(h * scale))
    small = alpha.resize((cols, rows), Image.BOX)
    grid = [["#" if small.getpixel((c, r)) >= 255 * COVER else "." for c in range(cols)] for r in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != "#":
                continue
            n = sum(1 for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1))
                    if 0 <= r + dr < rows and 0 <= c + dc < cols and grid[r + dr][c + dc] == "#")
            if n < 2:
                grid[r][c] = "."
    lines = ["".join(row) for row in grid]
    while lines and "#" not in lines[0]:
        lines.pop(0)
    while lines and "#" not in lines[-1]:
        lines.pop()
    return lines


def make(game):
    atlas = json.load(open(os.path.join(game, "assets", "props", "animals-atlas.json"), encoding="utf-8"))
    sheet = Image.open(os.path.join(game, "assets", "props", "animals-atlas.png")).convert("RGBA")
    size, cols = int(atlas["cell"]), int(atlas["cols"])
    os.makedirs(os.path.join(HERE, "masks"), exist_ok=True)
    for p in json.load(open(os.path.join(HERE, "puzzles.json"), encoding="utf-8")):
        i = atlas["names"].index(p["kind"])
        x, y = (i % cols) * size, (i // cols) * size
        lines = mask_for(sheet.crop((x, y, x + size, y + size)), p["edge"])
        with open(os.path.join(HERE, "masks", p["kind"] + ".txt"), "w", encoding="utf-8", newline="\n") as f:
            f.write("\n".join(lines) + "\n")
        print(p["kind"], "%dx%d" % (len(lines[0]), len(lines)), sum(l.count("#") for l in lines), "Zellen")
        print("\n".join(lines))


if __name__ == "__main__":
    make(sys.argv[1] if len(sys.argv) > 1 else "D:/Claude/Bridge")
