/**
 * Regel- und Rätseltests für die spielbare Anzeige „Partie“:  node --test scripts/playable/test.cjs
 * (Kopie im Werbung-Repo: MUEHLE_APP=<Pfad zum Mühle-Projekt> node --test playables/src/muehle-partie/test.cjs)
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const E = require('./engine.js');

/** Mühle-App-Projekt; in der Kopie im Werbung-Repo per MUEHLE_APP setzen. */
const ROOT = path.resolve(process.env.MUEHLE_APP || path.join(__dirname, '..', '..'));
const constants = fs.readFileSync(path.join(ROOT, 'lib', 'game', 'constants.ts'), 'utf8');
const coords = fs.readFileSync(path.join(ROOT, 'lib', 'utils', 'boardCoordinates.ts'), 'utf8');

test('Nachbarschaft und Mühlen-Linien sind die der App (lib/game/constants.ts)', () => {
  const adj = constants.slice(constants.indexOf('export const ADJACENCY'), constants.indexOf('};', constants.indexOf('export const ADJACENCY')));
  for (let p = 0; p < 24; p++) {
    const m = new RegExp('\\n\\s*' + p + ': \\[([^\\]]*)\\]').exec(adj);
    assert.ok(m, 'ADJACENCY ' + p);
    assert.deepEqual(E.ADJACENCY[p], m[1].split(',').map((s) => Number(s.trim())), 'ADJACENCY ' + p);
  }
  const block = constants.slice(constants.indexOf('export const MILL_LINES:'), constants.indexOf('];', constants.indexOf('export const MILL_LINES:')));
  const lines = [...block.matchAll(/\[(\d+), (\d+), (\d+)\]/g)].map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);
  assert.deepEqual(E.MILL_LINES, lines);
});

test('Knotenkoordinaten sind die des klassischen Bretts (lib/utils/boardCoordinates.ts)', () => {
  const block = coords.slice(coords.indexOf('RELATIVE_COORDS_CLASSIC'), coords.indexOf('];', coords.indexOf('RELATIVE_COORDS_CLASSIC')));
  const pts = [...block.matchAll(/\[([\d.]+),([\d.]+)\]/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.deepEqual(E.COORDS, pts);
});


/** Kleiner deterministischer Zufall für reproduzierbare Simulationen. */
function rng(seed) { return function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; }

/** Spielt eine Partie wie die Anzeige: Weiß beginnt, Schwarz ist der Computer mit Patzern. */
function playGame(white, rnd, maxPlies) {
  let board = E.emptyBoard();
  const supply = { W: 9, B: 9 };
  let turn = 'W';
  for (let ply = 0; ply < maxPlies; ply++) {
    const phase = E.phaseOf(supply, turn);
    const m = white && turn === 'W' ? white(board, supply) : E.bestMove(board, turn, supply, { sloppy: rnd() < 0.4, noise: 4, rnd });
    assert.ok(m, 'Zug vorhanden');
    if (phase === 'place') { assert.equal(m.from, null); assert.equal(board[m.to], null); supply[turn]--; }
    else { assert.equal(board[m.from], turn); assert.ok(E.targets(board, m.from).includes(m.to), 'legaler Zug'); }
    board = E.apply(board, m, turn);
    if (E.inMill(board, m.to)) {
      const foe = E.other(turn), q = E.chooseRemoval(board, foe);
      assert.equal(board[q], foe);
      assert.ok(E.removable(board, foe).includes(q), 'Stein in Mühle geschlagen');
      board[q] = null;
    }
    const w = E.winner(board, supply, turn);
    if (w) return { winner: w, plies: ply + 1 };
    turn = E.other(turn);
  }
  return { winner: null, plies: maxPlies };
}

test('Partien laufen regelkonform bis zum Ende', () => {
  const r = rng(7);
  for (let i = 0; i < 200; i++) playGame(null, r, 300);
});

test('Wer dem Tipp folgt, schlägt den Computer meistens', () => {
  const r = rng(42);
  const hint = (b, s) => E.bestMove(b, 'W', s, {});
  let wins = 0, losses = 0;
  for (let i = 0; i < 200; i++) { const g = playGame(hint, r, 300); if (g.winner === 'W') wins++; else if (g.winner === 'B') losses++; }
  console.log('Tipp-Spieler gegen Computer: ' + wins + ' Siege, ' + losses + ' Niederlagen von 200');
  assert.ok(wins > losses * 2, wins + ' Siege / ' + losses + ' Niederlagen');
});

test('Ein Zufallsspieler gewinnt selten (der Computer spielt ernsthaft)', () => {
  const r = rng(3);
  const random = (b, s) => { const l = E.moves(b, 'W', E.phaseOf(s, 'W')); return l[Math.floor(r() * l.length)]; };
  let wins = 0;
  for (let i = 0; i < 200; i++) if (playGame(random, r, 300).winner === 'W') wins++;
  console.log('Zufallsspieler: ' + wins + ' Siege von 200');
  assert.ok(wins < 60);
});

test('Erster Tipp auf leerem Brett zeigt auf einen Kreuzungspunkt', () => {
  const m = E.bestMove(E.emptyBoard(), 'W', { W: 9, B: 9 }, {});
  assert.equal(m.from, null);
  assert.equal(E.ADJACENCY[m.to].length, 4);
});
