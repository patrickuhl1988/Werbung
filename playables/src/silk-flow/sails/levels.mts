// Erzeugt die Leveldaten in game.js (LEVELS) mit dem Generator aus dem Silk-Flow-Projekt – genau die Boards, die
// „Segel setzen“ einem neuen Spieler zeigt: Level n = worldLevel(nthLevelOfKind(WIND, n)) (components/tower/legacy-puzzle.tsx).
// Aufruf (Werbung-Repo, Node ≥ 22.18 mit Typ-Entfernung): node playables/src/silk-flow/sails/levels.mts ["../Silk Flow Arrow"]
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

const root = resolve(process.argv[2] ?? '../Silk Flow Arrow');
// Spielquellen importieren ohne Endung bzw. mit '@/' – beim Laden auf .ts abbilden.
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('@/')) spec = pathToFileURL(resolve(root, spec.slice(2))).href;
    if ((spec.startsWith('.') || spec.startsWith('file:')) && !/\.[cm]?[jt]sx?$/.test(spec)) {
      const base = new URL(spec, ctx.parentURL);
      for (const ext of ['.ts', '.tsx', '/index.ts'])
        if (existsSync(new URL(base.href + ext))) return next(base.href + ext, ctx);
    }
    return next(spec, ctx);
  },
});
const { worldLevel, nthLevelOfKind, WIND } = await import(pathToFileURL(resolve(root, 'game/world/endless.ts')).href);
const { windPlan } = await import(pathToFileURL(resolve(root, 'game/world/sea.ts')).href);
for (const n of [0, 1, 2, 3]) {
  const id = nthLevelOfKind(WIND, n), lv = worldLevel(id).wind;
  console.log(JSON.stringify({ n, id, ...lv, plan: windPlan(lv.dirs, lv) }));
}
