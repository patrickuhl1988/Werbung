"""NULLWEAVE in den Configs dieses Repos: altes Tower-Defense-Motiv raus, zwei spielbare Anzeigen rein – ohne Commit/Push.

1. In JEDER Config wird das alte Bild-Creative `nullweave` (Tower Defense, Bilder kampagne-null-weave_* bzw.
   campaign-2026-09-23/*Null-Weave*) aus `creatives`, `config.selectedIds`, `rewarded.selectedIds` und
   `config.perAdUnlockSeconds` entfernt. Das Spiel gibt es so nicht mehr; NULLWEAVE ist jetzt ein Survivor-Roguelike.
2. Die beiden Demos aus nullweave-playables.json kommen in jede Config, die schon spielbare Anzeigen führt
   (Katalog + config.selectedIds, bei vorhandener rewarded-Liste mit allen Demos auch dort) – außer der eigenen
   (nullweave-werbe-config.json) und claw-machine-heroes-werbe-config.json (Werbemodul 1.0.0 kann keine Demos).
3. App-Symbol nach images/icons/nullweave.png (256 px).

Aufruf (Werbung-Repo):  python playables/src/nullweave/prepare_configs.py [--dry-run] [--src "<Survivors Like>"]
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
CREATIVES = json.load(open(os.path.join(HERE, "nullweave-playables.json"), encoding="utf-8"))
DEFAULT_SRC = os.path.join(os.path.dirname(REPO), "Survivors Like")
OLD_ID = "nullweave"
SKIP_ADD = {"nullweave-werbe-config.json", "claw-machine-heroes-werbe-config.json"}


def has_playables(data: dict) -> bool:
    for c in data.get("creatives", []):
        for m in (c.get("media") or {}).values():
            if isinstance(m, dict) and m.get("type") == "playable":
                return True
    return False


def update_config(path: str, dry: bool) -> list[str]:
    name = os.path.basename(path)
    raw = open(path, "rb").read().decode("utf-8")
    newline = "\r\n" if "\r\n" in raw else "\n"
    data = json.loads(raw)
    notes = []
    creatives = data.setdefault("creatives", [])
    cfg = data.setdefault("config", {})
    sel = cfg.setdefault("selectedIds", [])
    rewarded = data.get("rewarded")
    rew = rewarded["selectedIds"] if isinstance(rewarded, dict) and isinstance(rewarded.get("selectedIds"), list) else None

    # 1. altes Motiv entfernen
    before = len(creatives)
    creatives[:] = [c for c in creatives if c.get("id") != OLD_ID]
    removed = before - len(creatives)
    sel_removed = OLD_ID in sel
    sel[:] = [i for i in sel if i != OLD_ID]
    if rew is not None:
        rew[:] = [i for i in rew if i != OLD_ID]
    if isinstance(cfg.get("perAdUnlockSeconds"), dict):
        cfg["perAdUnlockSeconds"].pop(OLD_ID, None)
    if removed or sel_removed:
        notes.append(f"altes Null-Weave-Motiv entfernt{' (war ausgewählt)' if sel_removed else ''}")

    # 2. Demos ergänzen
    added = 0
    if name not in SKIP_ADD and has_playables(data):
        rew_all = rew is not None and len(rew) >= len(sel) - 1
        for creative in CREATIVES:
            ids = [c.get("id") for c in creatives]
            if creative["id"] in ids:
                creatives[ids.index(creative["id"])] = creative
            else:
                creatives.append(creative)
            if creative["id"] not in sel:
                sel.append(creative["id"])
                added += 1
            if rew_all and creative["id"] not in rew:
                rew.append(creative["id"])
        notes.append(f"config.selectedIds: {len(sel)} Anzeigen (+{added})")
        if rew_all:
            notes.append(f"rewarded.selectedIds: {len(rew)} Anzeigen")

    if not notes:
        return notes
    if isinstance(data.get("_hinweis"), str):
        today = f"{datetime.date.today():%d.%m.%Y}"
        text = f" Seit {today} ohne das alte Null-Weave-Tower-Defense-Motiv." if (removed or sel_removed) else ""
        if added:
            text += (f" Seit {today} zusaetzlich zwei NULLWEAVE-Demos (Schlinge, Bosskampf; de.patrickuhl.nullweave);"
                     f" jetzt {len(sel)} Anzeigen.")
        elif sel_removed:
            text += f" Jetzt {len(sel)} Anzeigen."
        data["_hinweis"] = data["_hinweis"].rstrip() + text
    data["updatedAt"] = datetime.date.today().isoformat()
    out = json.dumps(data, ensure_ascii=False, indent=2).replace("\n", newline) + newline
    if not dry:
        open(path, "wb").write(out.encode("utf-8"))
    return notes


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--src", default=DEFAULT_SRC, help="NULLWEAVE-Projektordner (für das App-Symbol)")
    args = ap.parse_args()
    tag = "[Probe] " if args.dry_run else ""
    for c in CREATIVES:
        html = os.path.join(REPO, "playables", os.path.basename(c["media"]["portrait"]["src"]))
        if not os.path.exists(html):
            raise SystemExit(f"Erst bauen: {html} fehlt")
    icon_dst = os.path.join(REPO, "images", "icons", "nullweave.png")
    print(f"{tag}Symbol -> {icon_dst} (256 px)")
    if not args.dry_run:
        Image.open(os.path.join(args.src, "store", "neu", "icon-512.png")).convert("RGB").resize(
            (256, 256), Image.LANCZOS).save(icon_dst, optimize=True)
    n = 0
    for path in sorted(glob.glob(os.path.join(REPO, "config", "*.json"))):
        notes = update_config(path, args.dry_run)
        if notes:
            n += 1
            print(f"  {os.path.basename(path)}: " + ", ".join(notes))
    print(f"{n} Configs geändert. Nichts committet oder gepusht.")


if __name__ == "__main__":
    main()
