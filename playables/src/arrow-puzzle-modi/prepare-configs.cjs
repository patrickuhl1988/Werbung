/* eslint-env node */
/**
 * Trägt die drei Arrow-Puzzle-Modus-Demos (Rückwärts, Heimweg, Tannenbaum) in die Configs ein –
 * ohne Commit, ohne Push. Gebaut werden die Anzeigen im Spielprojekt:
 *   Arrow P/scripts/playable/modes/build.cjs --publish   → playables/arrow-puzzle-{reverse,homeward,xmas-tree}.html
 *
 * Ziel: jede Config, die arrow-puzzle-playable (Fuchs) schon führt – die neuen Einträge stehen jeweils
 * direkt dahinter (Katalog, config.selectedIds und, wo der Fuchs dort steht, rewarded.selectedIds).
 * Nicht: arrow-puzzle-werbe-config.json (die App selbst) und claw-machine-heroes-werbe-config.json
 * (Werbemodul 1.0.0 kann keine Demos darstellen). Icon, Akzent und Ziel übernimmt jeder Eintrag vom Fuchs.
 *
 * Aufruf (Werbung-Repo):  node playables/src/arrow-puzzle-modi/prepare-configs.cjs [--dry-run]
 */
const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '../../..');
const BASE = 'https://patrickuhl1988.github.io/Werbung/playables/';
const ANCHOR = 'arrow-puzzle-playable';
const SKIP = new Set(['arrow-puzzle-werbe-config.json', 'claw-machine-heroes-werbe-config.json']);
const TODAY = '2026-11-29';
const NEW = [
  {
    id: 'arrow-puzzle-reverse-playable', file: 'arrow-puzzle-reverse.html',
    tagline: { de: 'Rückwärtsmodus: Tippe die Plätze an und lass die Pfeile hereinfliegen – direkt hier.', en: 'Reverse mode: tap the spots and fly the arrows back in – play it right here.' },
  },
  {
    id: 'arrow-puzzle-homeward-playable', file: 'arrow-puzzle-homeward.html',
    tagline: { de: 'Heimweg: Zieh Mo und Pip eine Linie nach Hause – direkt hier spielen.', en: 'Homeward: draw Mo and Pip their way home – play it right here.' },
  },
  {
    id: 'arrow-puzzle-xmas-tree-playable', file: 'arrow-puzzle-xmas-tree.html',
    tagline: { de: 'Advents-Rätsel: Befreie die Pfeile und bring den Tannenbaum zum Leuchten.', en: 'Advent puzzle: free the arrows and light up the Christmas tree.' },
  },
];
const NOTE = ' Seit 29.11.2026 zusaetzlich drei Arrow-Puzzle-Modus-Demos (Rueckwaerts, Heimweg, Tannenbaum; arrow-puzzle-reverse-playable, arrow-puzzle-homeward-playable, arrow-puzzle-xmas-tree-playable; app.arrowpuzzle).';

function insertAfter(list, anchor, items) {
  const i = list.indexOf(anchor);
  if (i === -1) return false;
  const fresh = items.filter((x) => !list.includes(x));
  list.splice(i + 1, 0, ...fresh);
  return fresh.length > 0;
}

const dry = process.argv.includes('--dry-run');
const touched = [];
for (const name of fs.readdirSync(path.join(REPO, 'config')).sort()) {
  if (!name.endsWith('.json') || SKIP.has(name)) continue;
  const file = path.join(REPO, 'config', name);
  const raw = fs.readFileSync(file, 'utf8');
  const nl = raw.includes('\r\n') ? '\r\n' : '\n';
  const data = JSON.parse(raw);
  const creatives = data.creatives || [];
  const ai = creatives.findIndex((c) => c.id === ANCHOR);
  if (ai === -1) continue;
  const fox = creatives[ai];
  const ids = NEW.map((n) => n.id);
  const add = NEW.filter((n) => !creatives.some((c) => c.id === n.id)).map((n) => ({
    id: n.id,
    kind: 'game',
    title: { ...fox.title },
    tagline: n.tagline,
    icon: fox.icon,
    media: { portrait: { type: 'playable', src: BASE + n.file }, landscape: { type: 'playable', src: BASE + n.file } },
    target: { ...fox.target },
    accent: fox.accent,
    status: 'live',
    tags: ['playable', 'puzzle'],
  }));
  creatives.splice(ai + 1, 0, ...add);
  const sel = insertAfter(data.config.selectedIds, ANCHOR, ids);
  const rew = data.rewarded && Array.isArray(data.rewarded.selectedIds) ? insertAfter(data.rewarded.selectedIds, ANCHOR, ids) : false;
  if (!add.length && !sel && !rew) continue;
  if (typeof data._hinweis === 'string' && !data._hinweis.includes('arrow-puzzle-reverse-playable')) data._hinweis += NOTE;
  if ('updatedAt' in data) data.updatedAt = TODAY;
  touched.push(`${name}${rew ? ' (+rewarded)' : ''}`);
  if (!dry) fs.writeFileSync(file, JSON.stringify(data, null, 2).replace(/\n/g, nl) + nl);
}
console.log(`${dry ? '[dry-run] ' : ''}${touched.length} Configs:\n  ` + touched.join('\n  '));
