/* Setzt die alten Plush-Parade-Anzeigen in allen Configs in Reserve: IDs aus `selectedIds` (auch `rewarded`) entfernen,
   Einträge unter `creatives` und alle Dateien bleiben. Grund: Store-Ziel com.patrickuhl.luckycatch ist jetzt Gezinkt.
   Die Plüsch-Demos von Sort Rush und Silk Flow bewerben andere Spiele und bleiben unberührt.

     node playables/src/gezinkt/retire_plush_parade.cjs [--check]

   Ein zweiter Lauf ändert nichts. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.resolve(__dirname, '..', '..', '..', 'config');
const IDS = new Set(['plush-parade-playable', 'plush-parade-bild-1', 'plush-parade-bild-2']);
const DATE = '2026-12-27';
const CHECK = process.argv.includes('--check');

const changed = [];
for (const name of fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()) {
  const file = path.join(DIR, name);
  const raw = fs.readFileSync(file, 'utf8');
  const d = JSON.parse(raw);
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  // Formatierung der Datei behalten: einzeilige selectedIds bleiben einzeilig, Dateiende wie vorher.
  const inline = /"selectedIds": \["/.test(raw);
  const print = (o) => {
    let t = JSON.stringify(o, null, 2) + (raw.endsWith('\n') ? '\n' : '');
    if (inline) t = t.replace(/("selectedIds": )(\[[^\]]*\])/g, (m, k, a) => k + '[' + JSON.parse(a).map((x) => JSON.stringify(x)).join(', ') + ']');
    return t.replace(/\n/g, eol);
  };
  const gone = new Set();
  for (const part of [d.config, d.rewarded]) {
    if (!part || !Array.isArray(part.selectedIds)) continue;
    part.selectedIds = part.selectedIds.filter((id) => !IDS.has(id) || !gone.add(id));
    if (!part.selectedIds.length) throw new Error(name + ': Auswahl wäre leer');
  }
  if (!gone.size) continue;
  if (print(JSON.parse(raw)) !== raw) console.log('Achtung, andere Formatierung: ' + name);
  if ('_hinweis' in d) d._hinweis += ' Seit 27.12.2026 in Reserve (aus selectedIds entfernt, Eintrag bleibt): ' + [...gone].join(', ') + ' – zeigt das alte Spiel, das Store-Ziel com.patrickuhl.luckycatch ist jetzt Gezinkt.';
  d.updatedAt = DATE;
  if (!CHECK) fs.writeFileSync(file, print(d));
  changed.push(name);
}
console.log(changed.length + ' Configs' + (CHECK ? ' würden sich ändern' : '') + ': ' + changed.join(', '));
