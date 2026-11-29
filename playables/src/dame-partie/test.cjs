// Prüft die gebündelte Engine der Anzeige: jede Partie endet, alle Züge sind legal, und wer dem Tipp
// folgt, schlägt den Computer (Stufe Mittel) meistens; ein Zufallsspieler fast nie.
//   $env:DAME_APP="D:/Claude/Dame-ui"; node --test playables/src/dame-partie/test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { bundleEngine } = require('./build.cjs');

const E = new Function(bundleEngine() + ';return DameEngine;')();
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; }

function play(pickWhite, seed) {
  const r = rng(seed);
  let st = E.newGame(), plies = 0;
  while (st.status.kind === 'playing' && plies < 200) {
    const legal = E.generateMoves(st);
    const m = st.turn === 'white' ? pickWhite(st, legal, r) : E.computerMove(st, r);
    assert.ok(m, 'Zug vorhanden');
    assert.ok(legal.some((x) => x.from === m.from && x.to === m.to && x.captures.join() === m.captures.join()), 'legaler Zug');
    st = E.applyMove(st, m); plies++;
  }
  if (st.status.kind === 'win') return st.status.winner === 'white' ? 'win' : 'lose';
  return 'draw';
}

test('Start: Weiß am Zug mit 7 Zügen, 12 gegen 12', () => {
  const st = E.newGame();
  assert.equal(st.turn, 'white');
  assert.equal(E.generateMoves(st).length, 7);
  assert.equal(E.countPieces(st.board, 'white').total, 12);
  assert.equal(E.countPieces(st.board, 'black').total, 12);
  assert.deepEqual({ ...E.COMPUTER }, { maxDepth: 2, timeBudgetMs: 300, blunderChance: 0.35, noise: 120, randomChance: 0.08 });
});

test('Tipp-Spieler gewinnt meistens, Zufall selten', () => {
  const N = 40, tally = (pick) => { const t = { win: 0, lose: 0, draw: 0 }; for (let i = 0; i < N; i++) t[play(pick, 1000 + i)]++; return t; };
  const hint = tally((st) => E.hintMove(st));
  const rand = tally((st, legal, r) => legal[Math.floor(r() * legal.length)]);
  console.log('Tipp:', hint, 'Zufall:', rand);
  assert.ok(hint.win >= N * 0.6, 'Tipp-Spieler gewinnt mindestens 60 %');
  assert.ok(rand.win <= N * 0.25, 'Zufallsspieler gewinnt höchstens 25 %');
});
