/**
 * Kleine Ei-Rätsel für die Anzeige, mit dem Generator des Spiels.
 *
 *   "D:/Claude/Tiefsee Tempel/node_modules/.bin/tsx" playables/src/pocket-planet-ei/make_levels.mts [<Pocket-Planet-Projekt>]
 *
 * Wie tools/arrow-puzzle/build-eggs.ts im Spiel, nur gröber gerastert (build.py schreibt
 * die Masken nach masks/, aus derselben Atlas-Silhouette wie make_masks.py im Spiel), damit
 * die Pfeile auf 320 px Breite fingergroß sind. Der Generator wird direkt aus dem Spielprojekt
 * geladen (nur gelesen); jede Lösung wird wie dort nachgespielt. Ergebnis: levels.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAME = process.argv[2] || 'D:/Claude/Bridge';
const lib = await import(pathToFileURL(path.join(GAME, 'tools', 'arrow-puzzle', 'lib', 'generator.ts')).href);
const { generateLevel, getBlockingArrowIds } = lib;

// Leicht für alle: kurze Pfeile, viele schon zu Beginn frei (wie build-eggs.ts, nur kleiner).
const PUZZLES = JSON.parse(fs.readFileSync(path.join(HERE, 'puzzles.json'), 'utf8'));

function readMask(kind: string): boolean[][] {
  const text = fs.readFileSync(path.join(HERE, 'masks', kind + '.txt'), 'utf8');
  const lines = text.split('\n').filter((l) => l.length > 0);
  const width = Math.max(...lines.map((l) => l.length));
  return lines.map((l) => Array.from(l.padEnd(width, '.'), (ch) => ch === '#'));
}

function verify(level: any): boolean {
  const removed = new Set<number>();
  for (const id of level.solution) {
    const arrow = level.arrows.find((a: any) => a.id === id);
    if (!arrow || removed.has(id)) return false;
    if (getBlockingArrowIds(arrow, level.arrows, removed, level.rows, level.cols).length > 0) return false;
    removed.add(id);
  }
  return removed.size === level.arrows.length;
}

const out: Record<string, unknown> = {};
for (const p of PUZZLES) {
  const mask = readMask(p.kind);
  const made = generateLevel({
    level: p.seed, seed: p.seed, motif: p.kind, rule: 'head', targetCells: 0,
    maxArrowLength: p.maxLen, straightBias: 20, diagonalBias: p.diagonal ?? 0.16,
    hardness: p.hardness, startFreeRatio: p.startFree, mask,
  });
  if (!verify(made)) throw new Error(`${p.kind}: Lösung geht nicht auf`);
  const startFree = made.arrows.filter((a: any) => getBlockingArrowIds(a, made.arrows, new Set(), made.rows, made.cols).length === 0).length;
  out[p.kind] = {
    rows: made.rows, cols: made.cols, hearts: 3, seed: p.seed,
    arrows: made.arrows.map((a: any) => ({ id: a.id, dir: a.dir, cells: a.cells.map((c: any) => [c.row, c.col]) })),
    solution: made.solution,
  };
  const cells = made.arrows.reduce((n: number, a: any) => n + a.cells.length, 0);
  console.log(`${p.kind.padEnd(20)} ${made.rows}x${made.cols}  ${made.arrows.length} Pfeile  ${cells} Zellen  ${startFree} frei zu Beginn`);
}
fs.writeFileSync(path.join(HERE, 'levels.json'), JSON.stringify(out));
