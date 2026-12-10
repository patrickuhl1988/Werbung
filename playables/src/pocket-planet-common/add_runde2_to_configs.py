"""Traegt die fuenf Pocket-Planet-Playables der Runde 2 in alle Configs ein, die schon spielbare Anzeigen fuehren.

    python -I playables/src/pocket-planet-common/add_runde2_to_configs.py . playables/src/pocket-planet-common/creatives-runde2.json

Nicht: pocket-planet-playables (die App selbst), claw-machine-heroes-werbe (Werbemodul 1.0.0 ohne Demos).
Kettro und Zip bekommen sie auch unter `rewarded`. Jede neue ID steht einmal in selectedIds; `_note` am Creative
"unbekannt – noch nicht bewertet" (vom Werbemodul ignoriert). Zeilenenden CRLF wie im Repo.
"""
import glob
import json
import os
import sys

repo, creatives_file = sys.argv[1], sys.argv[2]
NEW = json.load(open(creatives_file, encoding="utf-8"))
IDS = [c["id"] for c in NEW]
SKIP = {"pocket-planet-playables-config.json", "claw-machine-heroes-werbe-config.json"}
DATE = "2026-12-10"
NOTE = (" Seit 10.12.2026 zusaetzlich fuenf Pocket-Planet-Demos der Runde 2 (Evolution, Waldbrand, Fluss, Meteor-Schleuder, "
        "Tiefsee; " + ", ".join(IDS) + "; de.bridgeroyale.app).")

changed = []
for f in sorted(glob.glob(os.path.join(repo, "config", "*.json"))):
    name = os.path.basename(f)
    raw = open(f, "rb").read()
    d = json.loads(raw.decode("utf-8"))
    has_playable = any((m or {}).get("type") == "playable"
                       for c in d.get("creatives", []) for m in (c.get("media") or {}).values())
    if name in SKIP or not has_playable:
        continue
    sel = d["config"]["selectedIds"]
    for i in IDS:
        if i not in sel:
            sel.append(i)
    have = {c["id"] for c in d["creatives"]}
    d["creatives"].extend(json.loads(json.dumps(c)) for c in NEW if c["id"] not in have)
    if "rewarded" in d and len(d["rewarded"].get("selectedIds", [])) > 1:
        for i in IDS:
            if i not in d["rewarded"]["selectedIds"]:
                d["rewarded"]["selectedIds"].append(i)
    d["updatedAt"] = DATE
    if "_hinweis" in d and "Pocket-Planet-Demos der Runde 2" not in d["_hinweis"]:
        d["_hinweis"] += NOTE
    out = (json.dumps(d, ensure_ascii=False, indent=2) + "\n").replace("\n", "\r\n").encode("utf-8")
    if out != raw:
        open(f, "wb").write(out)
        changed.append(name)
print(len(changed), "Configs:", ", ".join(changed))
