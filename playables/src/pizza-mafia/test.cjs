#!/usr/bin/env node
/* node --test playables/src/pizza-mafia/test.cjs */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const QE = require('./engine.js');
const SC = require('./scenes.js');

const pts = (st, c, s) => QE.preview(st, { t: 'd', c, s: s || 0 });
const stonesOk = (board, cols) => { // kein Stein schwebt, keine fertige Reihe
  const st = QE.create({ cols, rows: cols === 9 ? 5 : 6, board });
  for (let c = 0; c < st.cols; c++) { let gap = false; for (let r = 0; r < st.rows; r++) { const o = st.owner[c * st.rows + r]; if (!o) gap = true; else assert.ok(!gap, 'schwebender Stein in Spalte ' + c); } }
  const l = QE.findLines(st); assert.strictEqual(l[0].length + l[1].length, 0);
  return st;
};

test('Regeln: Viererreihe wird kassiert, Steine rutschen nach', () => {
  const st = QE.create({ board: ['o...', 'sss.'].map((r) => r.padEnd(7, '.')) });
  const ev = []; QE.apply(st, { t: 'd', c: 3, s: 0 }, ev);
  assert.deepStrictEqual(st.scores, [4, 0]);
  assert.strictEqual(st.owner[0], 2); // Olive ist von Reihe 2 nach unten gerutscht
  assert.deepStrictEqual(ev.map((e) => e.e), ['drop', 'coup', 'remove', 'fall']);
});

test('Regeln: Goldstück zählt 3, Chili räumt Nachbarn ohne Punkte', () => {
  let st = QE.create({ board: ['sGs....'] }); QE.apply(st, { t: 'd', c: 3, s: 0 });
  assert.strictEqual(st.scores[0], 6);
  st = QE.create({ board: ['o......', 'sCs.o..'] }); QE.apply(st, { t: 'd', c: 3, s: 0 });
  assert.strictEqual(st.scores[0], 4); assert.strictEqual(st.owner[1], 0); assert.strictEqual(st.owner[0], 0);
});

test('Regeln: Relikte und Ehrenplatz', () => {
  const v = ['s......', 's......', 's......'];
  let st = QE.create({ board: v, relics0: ['schiefer_turm'] }); QE.apply(st, { t: 'd', c: 0, s: 0 }); assert.strictEqual(st.scores[0], 8);
  st = QE.create({ board: v, relics0: ['eroeffnungsangebot'] }); QE.apply(st, { t: 'd', c: 0, s: 0 }); assert.strictEqual(st.scores[0], 8);
  st = QE.create({ board: v, honor: [[0, 1]] }); QE.apply(st, { t: 'd', c: 0, s: 0 }); assert.strictEqual(st.scores[0], 8);
  st = QE.create(Object.assign({}, SC.coup.opts, { relics0: ['kettenraucher'] })); QE.apply(st, { t: 'd', c: SC.coup.hintCol, s: 0 }); assert.strictEqual(st.scores[0], 4 + 12);
});

test('Donna: 5 Punkte Vorsprung, nie zweimal dieselbe Spalte', () => {
  const st = QE.create(SC.boss.opts); assert.deepStrictEqual(st.scores, [0, 5]);
  QE.apply(st, { t: 'd', c: 0, s: 0 }); QE.apply(st, { t: 'd', c: 8, s: 0 }); QE.apply(st, { t: 'd', c: 0, s: 0 });
  assert.ok(QE.legalMoves(st, false).every((m) => m.c !== 8));
});

test('Der erste Coup: Spalte 5 ist der einzige Coup und gibt Kette ×2 mit +12', () => {
  const st = stonesOk(SC.coup.opts.board, 7);
  for (let c = 0; c < 7; c++) { const p = pts(st, c); assert.deepStrictEqual(p.points, c === SC.coup.hintCol ? [12, 0] : [0, 0]); }
  assert.strictEqual(Math.max(...pts(st, SC.coup.hintCol).events.filter((e) => e.e === 'coup').map((e) => e.stage)), 2);
});

test('Tagescoup: jede Stellung hat genau eine Spalte, die das Ziel erreicht', () => {
  for (const pz of SC.puzzles) {
    const st = stonesOk(pz.board, 7);
    const all = []; for (let c = 0; c < 7; c++) all.push(pts(st, c).points[0]);
    assert.strictEqual(all[pz.best], pz.goal);
    assert.strictEqual(all.filter((x) => x >= pz.goal).length, 1);
    assert.ok(all.some((x) => x > 0 && x < pz.goal), 'es gibt einen kleineren Coup als Köder');
    assert.strictEqual(pts(st, pz.best).points[1], 0);
  }
});

test('Boss: Startstellung ohne Sofortsieg, Donna hat keinen Sofort-Coup', () => {
  for (const relic of SC.boss.relics) {
    const st = QE.create(Object.assign({}, SC.boss.opts, { relics0: [relic], relics1: [relic] }));
    stonesOk(SC.boss.opts.board, 9);
    for (const m of QE.legalMoves(st, true)) assert.ok(QE.preview(st, m).points[0] < st.target - 3, relic + ' Spalte ' + m.c);
    st.toMove = 1; for (const m of QE.legalMoves(st, false)) assert.strictEqual(QE.preview(st, m).points[1], 0);
  }
});

test('Wer dem Tipp folgt, gewinnt fast immer', () => {
  const tipp = (st, rnd) => { let best = null, bp = 0; for (const m of QE.legalMoves(st, false)) { const p = QE.preview(st, m).points; if (p[0] - p[1] > bp) { bp = p[0] - p[1]; best = m; } }
    return best || QE.choose(st, { depth: 2, temp: 0.01, margin: 0, w3: 5, w2: 2, d3: 6, center: 1 }, rnd, false); };
  const rate = (opts, ai, first) => { let w = 0; for (let k = 0; k < 60; k++) { const rnd = QE.rng(77 + k), st = QE.create(opts); let p = 0; if (first != null) QE.apply(st, { t: 'd', c: first, s: 0 });
    while (st.winner < 0 && p++ < 120) QE.apply(st, st.toMove === 0 ? tipp(st, rnd) : QE.choose(st, ai, rnd, false)); if (st.winner === 0) w++; } return w / 60; };
  assert.ok(rate(SC.coup.opts, SC.coup.ai, SC.coup.hintCol) >= 0.9);
  for (const relic of SC.boss.relics) assert.ok(rate(Object.assign({}, SC.boss.opts, { relics0: [relic], relics1: [relic] }), SC.boss.ai) >= 0.8, relic);
});
