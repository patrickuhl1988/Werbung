// node --test playables/src/turnstone/test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const TS = require('./engine.js');

const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const PUZZLES = JSON.parse('[' + tpl.match(/var PUZZLES = \[([\s\S]*?)\n  \];/)[1].replace(/(\w+):/g, '"$1":').replace(/'/g, '"') + ']');
const LEVEL51 = Function('return ' + tpl.match(/var LEVEL51 = (\{[\s\S]*?\});/)[1])();

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

test('Grundstellung: 4 Züge für Schwarz', () => {
  const b = TS.create({ turn: 1 });
  assert.deepStrictEqual(TS.moves(b, 1).map((m) => TS.name(m.sq)).sort(), ['c4', 'd3', 'e6', 'f5']);
});

test('Kaskaden-Rätsel: genau ein bester Zug, 8 / 10 / 14 Steine', () => {
  const want = [8, 10, 14];
  PUZZLES.forEach((p, i) => {
    const counts = TS.moves(TS.create(p), 1).map((m) => m.flips.length).sort((a, b) => b - a);
    assert.strictEqual(counts[0], want[i]);
    assert.ok(counts[1] < counts[0], 'eindeutig');
  });
});

test('Stufe 51: Fels und Anker werden nie umgedreht, Löcher sind keine Felder', () => {
  const b = TS.create(LEVEL51);
  assert.ok(b.rock[TS.sq('c3')] && b.anchor[TS.sq('h6')] && b.anchor[TS.sq('b8')]);
  assert.ok(!b.mask[TS.sq('d1')] && !b.mask[TS.sq('a8')]);
  for (let g = 0; g < 30; g++) {
    const r = rng(9 + g), x = TS.create(LEVEL51);
    let st = TS.advance(x);
    while (st.turn !== 0) {
      const l = TS.moves(x, x.turn), m = l[Math.floor(r() * l.length)];
      assert.ok(!m.flips.some((f) => x.anchor[f] || x.rock[f]));
      TS.play(x, m.sq, x.turn); st = TS.advance(x);
    }
    assert.strictEqual(x.cells[TS.sq('h6')], 1);
    assert.strictEqual(x.cells[TS.sq('b8')], -1);
  }
});

function playOut(def, human, ai, seed) {
  const r = rng(seed), b = TS.create(def);
  let st = TS.advance(b);
  while (st.turn !== 0) {
    const m = b.turn === human ? TS.choose(b, human, { depth: 4, exactAt: 12, limit: 120000 }) : TS.choose(b, b.turn, Object.assign({ rng: r }, ai));
    TS.play(b, m.sq, b.turn); st = TS.advance(b);
  }
  const c = TS.count(b);
  return (c.black - c.white) * human;
}

test('Wer dem Tipp folgt, gewinnt die Partie (10/10)', () => {
  for (let i = 0; i < 10; i++) assert.ok(playOut({ turn: 1 }, 1, { depth: 1, noise: 40 }, 100 + i) > 0);
});

test('Wer dem Tipp folgt, schafft Stufe 51 mit mindestens 4 Vorsprung (20/20)', () => {
  for (let i = 0; i < 20; i++) assert.ok(playOut(LEVEL51, -1, { depth: 1, noise: 20 }, 300 + i) >= 4);
});
