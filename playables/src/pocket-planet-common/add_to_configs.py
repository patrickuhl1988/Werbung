"""Traegt die drei Pocket-Planet-Playables in alle Configs ein, die schon spielbare Anzeigen fuehren.
Aufruf: python -I add_pp_to_configs.py <Werbung-Repo> <creatives.json>
Nicht: pocket-planet-playables (die App selbst), claw-machine-heroes-werbe (Werbemodul 1.0.0 ohne Demos)."""
import json, glob, os, sys

repo, creatives_file = sys.argv[1], sys.argv[2]
NEW = json.load(open(creatives_file, encoding="utf-8"))
IDS = [c["id"] for c in NEW]
SKIP = {"pocket-planet-playables-config.json", "claw-machine-heroes-werbe-config.json"}
NOTE = (" Seit 29.11.2026 zusaetzlich Pocket Planet mit drei Demos (pocket-planet-playable, "
        "pocket-planet-ei-playable, pocket-planet-fossil-playable; de.bridgeroyale.app).")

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
    d["updatedAt"] = "2026-11-29"
    if "_hinweis" in d and "Pocket Planet mit drei Demos" not in d["_hinweis"]:
        d["_hinweis"] += NOTE
    out = (json.dumps(d, ensure_ascii=False, indent=2) + "\n").replace("\n", "\r\n").encode("utf-8")
    if out != raw:
        open(f, "wb").write(out)
        changed.append(name)
print(len(changed), "Configs:", ", ".join(changed))
