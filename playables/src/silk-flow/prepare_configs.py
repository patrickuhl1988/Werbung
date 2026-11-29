"""Trägt die SILK-FLOW-Demos in die Configs dieses Repos ein – ohne Commit, ohne Push.

Creatives aus silk-flow-playables.json (Katalog + config.selectedIds, bei vorhandener rewarded-Liste mit allen
Demos auch dort) und das App-Symbol nach images/icons/silk-flow.png. Ohne --configs: alle Configs, die schon
spielbare Anzeigen führen – außer der eigenen (silk-flow-werbe-config.json) und claw-machine-heroes-werbe-config.json
(Werbemodul 1.0.0 kann keine Demos darstellen). Live geht es erst mit einem Push nach main.

Aufruf (Werbung-Repo):  python playables/src/silk-flow/prepare_configs.py [--dry-run] [--configs a.json b.json]
"""
from __future__ import annotations

import argparse
import datetime
import glob
import json
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
CREATIVES = json.load(open(os.path.join(HERE, "silk-flow-playables.json"), encoding="utf-8"))
ICON = os.path.join(os.path.dirname(REPO), "Silk Flow Arrow", "Play Store", "graphics", "app-icon-512.png")
NAMES = {"silk-flow-plush-parade-playable": "Plueschparade", "silk-flow-arrow-paths-playable": "Pfeilpfade",
         "silk-flow-light-seed-playable": "Lichtkeim", "silk-flow-mirror-light-playable": "Spiegellicht",
         "silk-flow-patchwork-playable": "Patchwork", "silk-flow-set-sails-playable": "Segel setzen"}
SKIP = {"silk-flow-werbe-config.json", "claw-machine-heroes-werbe-config.json"}


def has_playables(data: dict) -> bool:
    for c in data.get("creatives", []):
        for m in (c.get("media") or {}).values():
            if isinstance(m, dict) and m.get("type") == "playable":
                return True
    return False


def update_config(path: str, dry: bool) -> list[str]:
    raw = open(path, "rb").read().decode("utf-8")
    newline = "\r\n" if "\r\n" in raw else "\n"
    data = json.loads(raw)
    notes = []
    creatives = data.setdefault("creatives", [])
    sel = data.setdefault("config", {}).setdefault("selectedIds", [])
    rewarded = data.get("rewarded")
    rew = rewarded["selectedIds"] if isinstance(rewarded, dict) and isinstance(rewarded.get("selectedIds"), list) else None
    # Nur erweitern, wenn die Belohnungsliste ohnehin alle Demos führt (bei Zip steht dort bewusst nur eine).
    rew_all = rew is not None and len(rew) >= len(sel) - 1
    added = 0
    new_names = []
    for creative in CREATIVES:
        ids = [c.get("id") for c in creatives]
        if creative["id"] in ids:
            creatives[ids.index(creative["id"])] = creative
        else:
            creatives.append(creative)
        if creative["id"] not in sel:
            sel.append(creative["id"])
            added += 1
            new_names.append(NAMES.get(creative["id"], creative["id"]))
        if rew_all and creative["id"] not in rew:
            rew.append(creative["id"])
    notes.append(f"config.selectedIds: {len(sel)} Anzeigen (+{added})")
    if rew_all:
        notes.append(f"rewarded.selectedIds: {len(rew)} Anzeigen")
    if added and isinstance(data.get("_hinweis"), str):
        data["_hinweis"] = data["_hinweis"].rstrip() + (
            f" Seit {datetime.date.today():%d.%m.%Y} zusaetzlich {added} SILK-FLOW-Demos ({', '.join(new_names)}; "
            f"com.silkflow.game); jetzt {len(sel)} Demos.")
    data["updatedAt"] = datetime.date.today().isoformat()
    text = json.dumps(data, ensure_ascii=False, indent=2).replace("\n", newline) + newline
    if not dry:
        open(path, "wb").write(text.encode("utf-8"))
    return notes


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--configs", nargs="*", help="Dateinamen unter config/ (Standard: alle mit spielbaren Anzeigen)")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    tag = "[Probe] " if args.dry_run else ""
    for c in CREATIVES:
        html = os.path.join(REPO, "playables", os.path.basename(c["media"]["portrait"]["src"]))
        if not os.path.exists(html):
            raise SystemExit(f"Erst bauen: {html} fehlt")
    icon_dst = os.path.join(REPO, "images", "icons", "silk-flow.png")
    print(f"{tag}Symbol -> {icon_dst} (256 px)")
    if not args.dry_run:
        Image.open(ICON).convert("RGB").resize((256, 256), Image.LANCZOS).save(icon_dst, optimize=True)
    names = args.configs
    if not names:
        names = []
        for path in sorted(glob.glob(os.path.join(REPO, "config", "*.json"))):
            name = os.path.basename(path)
            if name not in SKIP and has_playables(json.load(open(path, encoding="utf-8"))):
                names.append(name)
    for name in names:
        notes = update_config(os.path.join(REPO, "config", name), args.dry_run)
        print(f"  {name}: " + ", ".join(notes))
    print(f"{len(names)} Configs. Nichts committet oder gepusht.")


if __name__ == "__main__":
    main()
