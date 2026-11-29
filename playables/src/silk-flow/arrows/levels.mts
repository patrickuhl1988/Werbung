// Erzeugt die Leveldaten in game.js (LEVELS) mit dem Generator aus dem Silk-Flow-Projekt.
// Aufruf (Werbung-Repo): "../Silk Flow Arrow/node_modules/.bin/tsx" playables/src/silk-flow/arrows/levels.mts
// Ausgabe: je Level eine Zeile JSON zum Einfügen (a = [Richtung, Zeile, Spalte, …], sol = Lösungsreihenfolge).
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const src = resolve(process.argv[2] ?? '../Silk Flow Arrow', 'game/arrowpuzzle');
const { getPathLevelConfig } = await import(pathToFileURL(resolve(src, 'pathLevels.ts')).href);
const { generateLevel } = await import(pathToFileURL(resolve(src, 'generator.ts')).href);
const DIRS = ['up', 'upRight', 'right', 'downRight', 'down', 'downLeft', 'left', 'upLeft'];

for (const n of [1, 2]) {
  const cfg = getPathLevelConfig(n);
  const lv = generateLevel(cfg);
  const a = lv.arrows.map((x: any) => [DIRS.indexOf(x.dir), ...x.cells.flatMap((c: any) => [c.row, c.col])]);
  console.log(JSON.stringify({ n, motif: cfg.motif, rows: lv.rows, cols: lv.cols, hearts: cfg.hearts, a, sol: lv.solution }));
}
