/* Trägt die drei Stromauf-Playables in alle Configs ein, die schon spielbare Anzeigen führen.

     node playables/src/stromauf/add_to_configs.cjs [--check]

   Nicht: tiefsee-tempel-playables (die App selbst), claw-machine-heroes-werbe (Werbemodul 1.0.0 ohne Demos).
   Kettro und Zip bekommen sie auch unter `rewarded`. Jede neue ID steht einmal in selectedIds; `_note` am Creative
   "unbekannt – noch nicht bewertet" (vom Werbemodul ignoriert). Zeilenenden bleiben, wie sie in der Datei sind.
   Ein zweiter Lauf ändert nichts. --check schreibt nicht und meldet nur, was sich ändern würde. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..', '..', '..');
const NEW = JSON.parse(fs.readFileSync(path.join(__dirname, 'creatives.json'), 'utf8'));
const IDS = NEW.map((c) => c.id);
const SKIP = new Set(['tiefsee-tempel-playables-config.json', 'claw-machine-heroes-werbe-config.json']);
const DATE = '2026-12-24';
const MARK = 'drei Stromauf-Demos';
const NOTE = ' Seit 24.12.2026 zusaetzlich ' + MARK + ' (Volldampf, Werft, Welche Karte fehlt?; ' + IDS.join(', ') + '; de.patrickuhl.tiefseetempel, Tile Reef – Stromauf Poker).';
const CHECK = process.argv.includes('--check');

const changed = [];
for (const name of fs.readdirSync(path.join(REPO, 'config')).filter((f) => f.endsWith('.json')).sort()) {
  const file = path.join(REPO, 'config', name);
  const raw = fs.readFileSync(file, 'utf8');
  const d = JSON.parse(raw);
  const hasPlayable = (d.creatives || []).some((c) => Object.values(c.media || {}).some((m) => m && m.type === 'playable'));
  if (SKIP.has(name) || !hasPlayable) continue;
  const sel = d.config.selectedIds;
  for (const id of IDS) if (!sel.includes(id)) sel.push(id);
  const have = new Set(d.creatives.map((c) => c.id));
  for (const c of NEW) if (!have.has(c.id)) d.creatives.push(JSON.parse(JSON.stringify(c)));
  if (d.rewarded && (d.rewarded.selectedIds || []).length > 1) for (const id of IDS) if (!d.rewarded.selectedIds.includes(id)) d.rewarded.selectedIds.push(id);
  const before = JSON.stringify(JSON.parse(raw));
  if ('_hinweis' in d && !d._hinweis.includes(MARK)) d._hinweis += NOTE;
  if (JSON.stringify(d) === before) continue;
  d.updatedAt = DATE;
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const out = (JSON.stringify(d, null, 2) + '\n').replace(/\n/g, eol);
  if (!CHECK) fs.writeFileSync(file, out);
  changed.push(name);
}
console.log(changed.length + ' Configs' + (CHECK ? ' würden sich ändern' : '') + ': ' + changed.join(', '));
