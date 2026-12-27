"""Baut die spielbaren NULL-SIGNAL-Anzeigen (16:9) als je eine einzige HTML-Datei.

  python playables/src/null-signal/build.py --raw <Aufnahme-Ordner> [--src "<1st Person Shooter>"] [welle lanze arsenal]

--raw: Ausgabe von capture.gd mit den Unterordnern welle/, lanze/, arsenal/ (siehe ../../null-signal-README.md).
Code: template.html, style.css, engine.js und je Anzeige <name>.js. Ausgabe: playables/null-signal-<name>.html
Benötigt: Python 3 mit Pillow, numpy, fontTools, brotli; ffmpeg im PATH.
"""
import argparse, base64, glob, io, json, math, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
DEFAULT_SRC = os.path.join(os.path.dirname(REPO), "1st Person Shooter")
BUDGET = 1700 * 1024

# eye = Augenhöhe über dem Boden, auf dem die Gegner laufen (Ironwake: Deck 0,46 m höher als der Standpunkt)
# yaw = halbe Breite in Grad, t = Tangens der Blickhöhe (unten, oben), f = Pixel je Radiant, q = WebP-Qualität
# ppm = Pixel je Meter im Gegner-Atlas; high = Kamerahöhe bei der Aufnahme (capture.gd --high)
ADS = {
    "welle": dict(map="station", yaw=88, t=(-1.08, .98), f=690, q=74, eye=1.7, high=1.7,
                  ppm={"crawler": 135, "stahlwolf": 145, "kreuzlauf": 175}, guns=[0],
                  music=("assets/audio/radio/radio_1.ogg", 32.0, 25.6, -25), art="assets/ui/v49/menu-coast.png",
                  sfx=["shot", "reload", "grenade"]),
    "lanze": dict(map="frostline", yaw=74, t=(-1.08, .60), f=980, q=66, eye=6.0, high=3.0,
                  ppm={"flimmer": 125, "stahlwolf": 115}, clips=("side", "death"), guns=[2],
                  music=("assets/audio/signal_underscore.wav", 0.0, 16.0, -27), art="assets/frostline/ui/key.jpg",
                  sfx=["lance", "reload", "breath"]),
    "arsenal": dict(map="ironwake", yaw=88, t=(-1.08, .98), f=690, q=70, eye=1.24, high=1.7,
                    ppm={"crawler": 112, "kreuzlauf": 112, "flimmer": 134}, guns=[0, 1, 3],
                    music=("assets/audio/radio/radio_3.ogg", 20.0, 24.0, -25), art="assets/ironwake/ui/key.jpg",
                    sfx=["shot", "echo", "reload", "perk"]),
}
SFX = {  # Name: (Datei, Länge in s)
    "shot": ("v34/shot_0.wav", .24), "shot2": ("v34/shot_2.wav", .24), "echo": ("v34/shot_echo_0.wav", .46), "lance": ("v34/shot_lance_0.wav", .55),
    "reload": ("v34/reload_0_2.wav", .18), "hit": ("v34/armor_hit_0.wav", .16), "core": ("v34/core_hit_0.wav", .16),
    "boom": ("v67/death_boom.wav", .9), "bigboom": ("v67/death_boom_big.wav", 2.4), "down": ("v67/death_overload.wav", .7),
    "horn": ("v40/boss_horn.wav", 2.4), "clear": ("v34/wave_clear.wav", 1.2), "stamp": ("v40/stamp.wav", .2),
    "click": ("v40/ui_click_primary.wav", .09), "hurt": ("v40/shield_hit.wav", .5), "whoosh": ("v40/whoosh.wav", .34),
    "grenade": ("v40/multi_blast.wav", 1.6), "breath": ("v40/death_heartbeat.wav", 1.8), "perk": ("v40/perk_pick.wav", 1.1),
}
BASE_SFX = ["hit", "core", "boom", "bigboom", "down", "horn", "clear", "stamp", "click", "hurt", "whoosh"]


def uri(mime, data):
    return f"data:{mime};base64," + base64.b64encode(data).decode()


def webp(im, q, **kw):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, **kw); return b.getvalue()


def read(*p):
    return open(os.path.join(*p), encoding="utf-8").read()


def cylinder(raw, cfg, prefix, f, linear):
    """Kacheln (geradlinig, je 32° versetzt) auf einen Zylinder umrechnen."""
    info = json.load(open(os.path.join(raw, f"pano_{cfg['map']}.json")))
    half = math.radians(cfg["yaw"]); t0, t1 = cfg["t"]
    W, H = round(2 * half * f), round((t1 - t0) * f)
    yaw = (np.arange(W) + .5) / W * 2 * half - half
    tt = t1 - (np.arange(H) + .5) / H * (t1 - t0)
    out = np.zeros((H, W, 3), np.float32); weight = np.zeros((1, W, 1), np.float32)
    for k, off in enumerate(info["tiles"]):
        a = yaw - math.radians(off)
        cols = np.where(np.abs(a) < math.radians(22 if linear else 16.01))[0]
        if not len(cols):
            continue
        im = np.asarray(Image.open(os.path.join(raw, f"{prefix}_{cfg['map']}_{k}.png")).convert("RGB"), np.float32)
        h, w = im.shape[:2]; foc = h / 2 / math.tan(math.radians(info["fov"] / 2))
        x = w / 2 + np.tan(a[cols]) * foc - .5
        y = h / 2 - tt[:, None] / np.cos(a[cols])[None, :] * foc - .5
        y = np.clip(y, 0, h - 1.001); x = np.broadcast_to(np.clip(x, 0, w - 1.001), y.shape)
        if linear:
            x0, y0 = x.astype(int), y.astype(int); fx, fy = (x - x0)[..., None], (y - y0)[..., None]
            px = (im[y0, x0] * (1 - fx) + im[y0, x0 + 1] * fx) * (1 - fy) + (im[y0 + 1, x0] * (1 - fx) + im[y0 + 1, x0 + 1] * fx) * fy
            wt = np.clip((math.radians(22) - np.abs(a[cols])) / math.radians(12), 0.001, 1)[None, :, None]
        else:
            px = im[np.round(y).astype(int), np.round(x).astype(int)]; wt = np.ones((1, len(cols), 1), np.float32)
            out[:, cols] = 0; weight[:, cols] = 0
        out[:, cols] += px * wt; weight[:, cols] += wt
    return Image.fromarray(np.clip(out / np.maximum(weight, 1e-6), 0, 255).astype(np.uint8))


def atlas(raw, cfg):
    """Alle Einzelbilder zuschneiden, verkleinern und in Zeilen packen."""
    items, data = [], {}
    for kind, ppm in cfg["ppm"].items():
        m = json.load(open(os.path.join(raw, f"en_{kind}.json"))); span, mid, high = m["span"], m["mid"], cfg["high"]
        files = sorted(glob.glob(os.path.join(raw, f"en_{kind}_*.png")))
        n = Image.open(files[0]).width
        dist = math.hypot(7, high - mid); native = n / 2 / (dist * span / 2 / 7)
        ground = n / 2 + (mid * 7 / dist) / (dist + mid * (high - mid) / dist) * (n / 2) / (span / 2 / 7)
        s = ppm / native
        data[kind] = {"ppm": ppm, "clips": {}}
        for f in files:
            clip = os.path.basename(f).split("_")[2]
            if clip not in cfg.get("clips", (clip,)):
                continue
            im = Image.open(f).convert("RGBA")
            a = np.asarray(im)[..., 3] > 10
            ys, xs = np.where(a.any(1))[0], np.where(a.any(0))[0]
            box = [max(0, xs[0] - 3), max(0, ys[0] - 3), min(n, xs[-1] + 4), min(n, ys[-1] + 4)]
            c = im.crop(box).convert("RGBa")
            c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS).convert("RGBA")
            items.append((kind, clip, len(data[kind]["clips"].setdefault(clip, [])), c, (box[0] - n / 2) * s, (ground - box[1]) * s))
            data[kind]["clips"][clip].append(None)
    order = sorted(range(len(items)), key=lambda i: -items[i][3].height)
    W = 2048; x = y = row = 0; pos = {}
    for i in order:
        w, h = items[i][3].size
        if x + w + 2 > W:
            x = 0; y += row + 2; row = 0
        pos[i] = (x, y); x += w + 2; row = max(row, h)
    H = y + row
    sheet = Image.new("RGBA", (W, H))
    for i, (kind, clip, k, c, ox, oy) in enumerate(items):
        sheet.paste(c, pos[i])
        data[kind]["clips"][clip][k] = [*pos[i], *c.size, round(ox, 1), round(oy, 1)]
    for kind in data:  # Laufbilder: seitliche Wanderung der Aufnahme mitteln
        for clip in ("side", "locomotion"):
            fr = data[kind]["clips"].get(clip)
            if fr:
                mean = sum(f[4] + f[2] / 2 for f in fr) / len(fr)
                for f in fr:
                    f[4] = round(f[4] - mean, 1)
    return sheet, data


def gun(raw, i):
    im = Image.open(os.path.join(raw, f"gun_{i}.png")).convert("RGBA")
    a = np.asarray(im)[..., 3] > 8; ys, xs = np.where(a.any(1))[0], np.where(a.any(0))[0]
    box = (int(xs[0]) - 2, int(ys[0]) - 2, int(xs[-1]) + 3, im.height)
    c = im.crop(box).convert("RGBa"); c = c.resize((round(c.width * .8), round(c.height * .8)), Image.LANCZOS).convert("RGBA")
    return c, [round(v, 4) for v in (box[0] / im.width, box[1] / im.height, (box[2] - box[0]) / im.width, (box[3] - box[1]) / im.height)]


def fx(src):
    s = Image.new("RGB", (1024, 512)); d = os.path.join(src, "assets/v32/vfx/")
    for name, at, size in [("explosion_4x4", (0, 0), 512), ("muzzle_2x2", (512, 0), 256), ("sparks_2x2", (768, 0), 256), ("fire_4x4", (512, 256), 256), ("smoke_2x2", (768, 256), 256)]:
        im = Image.open(d + name + ".png").convert("RGBA"); b = Image.new("RGBA", im.size, (0, 0, 0, 255)); b.alpha_composite(im)
        s.paste(b.convert("RGB").resize((size, size), Image.LANCZOS), at)
    return s


def ff(*a):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *a], capture_output=True, text=True, check=True)


def mp3(path, start, length, rate, extra="", peak=None):
    with tempfile.TemporaryDirectory() as tmp:
        dst = os.path.join(tmp, "a.mp3"); fade = min(.12, length * .3)
        af = f"afade=t=out:st={length - fade:.3f}:d={fade:.3f}" + extra
        if peak is not None:
            r = ff("-ss", str(start), "-t", str(length), "-i", path, "-af", "volumedetect", "-f", "null", "-")
            af += f",volume={peak - float(re.findall(r'max_volume: (-?[0-9.]+)', r.stderr)[-1]):.2f}dB"
        ff("-ss", str(start), "-t", str(length), "-i", path, "-af", af, "-ac", "1", "-ar", "32000", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", rate, dst)
        return open(dst, "rb").read()


def loudness(path, start, length):
    r = ff("-ss", str(start), "-t", str(length), "-i", path, "-af", "ebur128", "-f", "null", "-")
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", r.stderr)[-1])


def font(src, text):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    f = TTFont(os.path.join(src, "assets/ui/v42/BarlowCondensed-Bold.ttf"))
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["kern"]
    s = subset.Subsetter(o); s.populate(text=text); s.subset(f)
    b = io.BytesIO(); f.flavor = "woff2"; f.save(b); return b.getvalue()


def medal(src, sheet, cols, rows, i, size):
    im = Image.open(os.path.join(src, "assets/ui/v42", sheet)).convert("RGBA"); w, h = im.width / cols, im.height / rows
    c = im.crop((int(i % cols * w), int(i // cols * h), int((i % cols + 1) * w), int((i // cols + 1) * h)))
    c = c.crop(c.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()); c.thumbnail((size, size), Image.LANCZOS); return c


def build(name, src, rawdir):
    cfg = ADS[name]; raw = os.path.join(rawdir, name); img = {}; meta = {}
    img["pano"] = webp(cylinder(raw, cfg, "pano", cfg["f"], True), cfg["q"])
    img["depth"] = webp(cylinder(raw, cfg, "depth", cfg["f"] * .36, False).convert("RGB"), 100, lossless=True)
    sheet, meta["atlas"] = atlas(raw, cfg); img["atlas"] = webp(sheet, 62, alpha_quality=60)
    meta["atlasSize"] = sheet.size
    img["fx"] = webp(fx(src), 78); meta["guns"] = {}
    for g in cfg["guns"]:
        im, box = gun(raw, g); img[f"gun{g}"] = webp(im, 84, alpha_quality=90); meta["guns"][g] = box
    art = Image.open(os.path.join(src, cfg["art"])).convert("RGB"); w = art.height * 16 // 9
    if w < art.width: art = art.crop((0, 0, w, art.height)) if name == "welle" else art.crop(((art.width - w) // 2, 0, (art.width + w) // 2, art.height))
    img["art"] = webp(art.resize((1120, 630), Image.LANCZOS), 72)
    icon = Image.open(os.path.join(src, "icon.png")).convert("RGB"); img["icon"] = webp(icon.resize((144, 144), Image.LANCZOS), 84)
    for i, r in enumerate("SA"): img["rank" + r] = webp(medal(src, "rank-medals.png", 2, 2, i, 220), 82)
    if name == "arsenal":
        for g, f in {0: "carbine_v43", 1: "echo_v43", 3: "shotgun_v50"}.items():
            c = Image.open(os.path.join(src, "assets/ui/weapon-cards", f + ".png")).convert("RGBA"); img[f"card{g}"] = webp(c.crop(c.getbbox()).resize((380, round(380 * c.getbbox()[3] and 380 * (c.getbbox()[3] - c.getbbox()[1]) / (c.getbbox()[2] - c.getbbox()[0])))), 82)
        for k, i in {"rapid": 0, "hollow": 3, "explosive": 8, "core": 4}.items(): img["perk_" + k] = webp(medal(src, "perk-medals.png", 4, 3, i, 180), 82)
    meta.update(yaw=math.radians(cfg["yaw"]), t=cfg["t"], eye=cfg["eye"], variant=name)
    snd = {}
    for k in BASE_SFX + cfg["sfx"]:
        f, d = SFX[k]; snd[k] = base64.b64encode(mp3(os.path.join(src, "assets/audio", f), 0, d, "56k", peak=-3)).decode()
    mf, ms, ml, lufs = cfg["music"]; mf = os.path.join(src, mf)
    snd["music"] = base64.b64encode(mp3(mf, ms, ml, "48k")).decode(); meta["musicGain"] = round(10 ** ((lufs - loudness(mf, ms, ml)) / 20), 3)
    js = read(HERE, "engine.js") + "\n" + read(HERE, name + ".js"); css = read(HERE, "style.css"); html = read(HERE, "template.html")
    glyphs = "".join(sorted(set(re.sub(r"\s", " ", js + html + "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜabcdefghijklmnopqrstuvwxyzäöüß0123456789 .,:;!?%+-–·×/")) ))
    js = re.sub(r"/\*[\s\S]*?\*/", "", js); js = "\n".join(l.strip() for l in js.splitlines() if l.strip() and not l.strip().startswith("//"))
    css = re.sub(r"\s*\n\s*", "", re.sub(r"/\*[\s\S]*?\*/", "", css)).replace("__FONT__", uri("font/woff2", font(src, glyphs)))
    assets = "window.__NS__=" + json.dumps({"img": {k: uri("image/webp", v) for k, v in img.items()}, "snd": snd, "meta": meta}, separators=(",", ":")) + ";"
    html = html.replace("/*__CSS__*/", css).replace("/*__ASSETS__*/", assets).replace("/*__GAME__*/", js)
    out = os.path.join(REPO, "playables", f"null-signal-{name}.html"); open(out, "w", encoding="utf-8", newline="\n").write(html)
    size = os.path.getsize(out)
    print(name, f"{size / 1024:.0f} KB", "Atlas", sheet.size, {k: len(v) // 1024 for k, v in img.items()}, "Ton", sum(map(len, snd.values())) // 1024)
    if size > BUDGET: sys.exit(f"{name}: über dem Limit von {BUDGET // 1024} KB")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8"); sys.stderr.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser(); p.add_argument("names", nargs="*"); p.add_argument("--src", default=DEFAULT_SRC); p.add_argument("--raw", required=True)
    a = p.parse_args()
    for n in a.names or ADS: build(n, a.src, a.raw)
