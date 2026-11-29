// Erzeugt die Leveldaten in game.js (LEVELS) mit dem Generator aus dem Silk-Flow-Projekt.
// Aufruf (Werbung-Repo, Node ≥ 23 mit Typ-Entfernung): node --import <Hook, der @/… und Endungen ohne .ts auflöst> playables/src/silk-flow/patchwork/levels.mts
// (oder mit tsx: "../Silk Flow Arrow/node_modules/.bin/tsx" playables/src/silk-flow/patchwork/levels.mts)
// Level 1–3 auf „Normal“ = Brett 0, 1, 2 (erstes Paket, ohne Regel: levelKey('patchwork', n, 'normal')).
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const src = resolve(process.argv[2] ?? '../Silk Flow Arrow', 'game/minigames');
const { generate } = await import(pathToFileURL(resolve(src, 'patchwork.ts')).href);
const { levelKey } = await import(pathToFileURL(resolve(src, 'rules.ts')).href);

for (const n of [0, 1, 2]) {
  const key = levelKey('patchwork', n, 'normal');
  const lv = generate(key);
  const pieces = lv.pieces.map((p: any) => ({ s: p.shape.flat(), f: p.fabric, t: p.turn, h: p.home }));
  console.log(JSON.stringify({ key, w: lv.w, h: lv.h, blocked: lv.blocked, pieces, rule: lv.rule ?? null }));
}
