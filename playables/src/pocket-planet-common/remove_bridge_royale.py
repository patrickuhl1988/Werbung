"""Entfernt die eingestellte Anzeige "bridge-royale" (Kontrakt-Bridge, Paket heute Pocket Planet) aus allen Configs.
Arbeitet auf dem Text, damit jede Datei ihr eigenes Format behaelt, und prueft danach per JSON-Vergleich,
dass sich genau der Eintrag (creatives, selectedIds, rewarded, perAdUnlockSeconds) und updatedAt geaendert haben.
Aufruf: python -I remove_bridge_royale.py <Werbung-Repo>"""
import json, glob, os, re, sys

ID = "bridge-royale"
DATE = "2026-11-29"


def expected(d):
    d = json.loads(json.dumps(d))
    d["creatives"] = [c for c in d.get("creatives", []) if c.get("id") != ID]
    for block in (d.get("config"), d.get("rewarded")):
        if not block:
            continue
        if ID in block.get("selectedIds", []):
            block["selectedIds"] = [i for i in block["selectedIds"] if i != ID]
        if isinstance(block.get("perAdUnlockSeconds"), dict):
            block["perAdUnlockSeconds"].pop(ID, None)
    if "updatedAt" in d:
        d["updatedAt"] = DATE
    return d


def drop_span(s, start, end):
    """Entfernt s[start:end] samt dem Komma davor (oder danach, wenn es das erste Element ist)."""
    before = s[:start]
    m = re.search(r",\s*$", before)
    if m:
        return before[:m.start()] + s[end:]
    m = re.match(r"\s*,\s*", s[end:])
    if m:
        return before + s[end + m.end():]
    return before.rstrip() + s[end:]


def remove_creative(s):
    m = re.search(r'"id"\s*:\s*"%s"' % re.escape(ID), s)
    if not m:
        return s
    depth, i = 0, m.start()
    while True:  # oeffnende Klammer des Objekts
        i -= 1
        if s[i] == "}":
            depth += 1
        elif s[i] == "{":
            if depth == 0:
                break
            depth -= 1
    start, depth, j, in_str = i, 0, i, False
    while True:  # passende schliessende Klammer
        ch = s[j]
        if in_str:
            if ch == "\\":
                j += 1
            elif ch == '"':
                in_str = False
        elif ch == '"':
            in_str = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                break
        j += 1
    return remove_creative(drop_span(s, start, j + 1))


def remove_refs(s):
    # Listeneintrag "bridge-royale" (nicht Teil eines laengeren Namens, kein Schluessel)
    while True:
        m = re.search(r'(?<!\\)"%s"(?!\s*:)' % re.escape(ID), s)
        if not m:
            break
        s = drop_span(s, m.start(), m.end())
    while True:  # Schluessel in perAdUnlockSeconds
        m = re.search(r'"%s"\s*:\s*[0-9.]+' % re.escape(ID), s)
        if not m:
            break
        s = drop_span(s, m.start(), m.end())
    return s


repo = sys.argv[1]
changed = []
for f in sorted(glob.glob(os.path.join(repo, "config", "*.json"))):
    raw = open(f, "rb").read().decode("utf-8")
    d = json.loads(raw)
    want = expected(d)
    if json.dumps(want, sort_keys=True) == json.dumps(dict(d, updatedAt=want.get("updatedAt")) if "updatedAt" in d else d, sort_keys=True):
        continue  # nichts zu tun
    s = remove_refs(remove_creative(raw))
    if "updatedAt" in d:
        s = re.sub(r'("updatedAt"\s*:\s*")[^"]*(")', r"\g<1>%s\g<2>" % DATE, s, count=1)
    got = json.loads(s)
    if json.dumps(got, sort_keys=True) != json.dumps(want, sort_keys=True):
        sys.exit("Abweichung in " + f)
    open(f, "wb").write(s.encode("utf-8"))
    changed.append(os.path.basename(f))
print(len(changed), "Configs:", ", ".join(changed))
