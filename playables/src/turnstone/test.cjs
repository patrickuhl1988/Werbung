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

test('Draufsicht: Mitte, Seiten und vier Ecken aller 64 Felder treffen auch nach Größenwechsel', () => {
  const constants = tpl.match(/var SIZE = .*?;/)[0];
  const geometry = tpl.slice(tpl.indexOf('function xOf('), tpl.indexOf('function disk('));
  const { SIZE, EDGE, CELL, xOf, yOf, squareAt, targetAt } =
    Function(constants + geometry + '\nreturn { SIZE, EDGE, CELL, xOf, yOf, squareAt, targetAt }')();
  const all = Array.from({length:64}, (_,sq) => ({sq}));
  for (const width of [368,344,298,308]) {
    const scale = width / SIZE;
    for (const {sq} of all) {
      const col = sq % 8, row = Math.floor(sq / 8);
      const offsets = [0.1, CELL / 2, CELL - 0.1];
      for (const dx of offsets) for (const dy of offsets) {
        const x = (EDGE + col * CELL + dx) * scale, y = (EDGE + row * CELL + dy) * scale;
        assert.strictEqual(squareAt(x / scale, y / scale), sq);
        assert.strictEqual(targetAt(x / scale, y / scale, width, all), sq);
      }
      for (const dx of [-21.9,21.9]) for (const dy of [-21.9,21.9]) {
        assert.strictEqual(targetAt(xOf(sq) + dx / scale, yOf(sq) + dy / scale, width, [{sq}]), sq);
      }
    }
  }
  assert.strictEqual(squareAt(EDGE - .01, EDGE), -1);
  assert.strictEqual(squareAt(SIZE - EDGE, SIZE - EDGE), -1);
  const journey = TS.create(LEVEL51), moves = TS.moves(journey, -1);
  for (const {sq} of all) {
    if (!journey.mask[sq] || journey.rock[sq] || journey.anchor[sq])
      assert.strictEqual(targetAt(xOf(sq), yOf(sq), 298, moves), -1);
  }
});

test('Elf vollständige Sprachfassungen mit übereinstimmenden Platzhaltern', () => {
  const texts = Function(tpl.slice(tpl.indexOf('var L = '), tpl.indexOf('var qs = ')) + 'return L;')();
  assert.deepStrictEqual(Object.keys(texts).sort(), 'de en es fr it ja ko nl pt th zh'.split(' '));
  const placeholders = text => (text.match(/\{\w+\}/g) || []).sort();
  for (const [lang, labels] of Object.entries(texts)) {
    assert.deepStrictEqual(Object.keys(labels).sort(), Object.keys(texts.en).sort());
    for (const [key, text] of Object.entries(labels)) {
      assert.ok(text.trim().length, lang + '.' + key);
      assert.deepStrictEqual(placeholders(text), placeholders(texts.en[key]), lang + '.' + key);
    }
    assert.match(labels.task, /<em>[^<]*\{n\}[^<]*<\/em>/);
  }
});

test('Alle drei Anzeigen enthalten Schrift, Bild, Klänge, Musik und App-Anbindung in höchstens 850 KB', () => {
  for (const mode of ['partie', 'kaskade', 'reise']) {
    const html = fs.readFileSync(path.resolve(__dirname, '../../turnstone-' + mode + '.html'), 'utf8');
    assert.ok(Buffer.byteLength(html) <= 850000, mode);
    assert.ok(html.includes('var MODE = "' + mode + '"'));
    for (const token of ['data:font/woff2;base64,', 'data:image/webp;base64,', 'wm:ready', 'wm:cleared', 'wm:cta',
      'wm:mute','wm:pause','wm:resume','wm-embed','joculus-music','JOCULUS','com.pitbreakers.game']) assert.ok(html.includes(token), token);
    assert.ok(html.includes(fs.readFileSync(path.join(__dirname,'music.mp3')).toString('base64')));
    assert.strictEqual(Object.keys(JSON.parse(html.match(/var SND = (\{.*?\});/)[1])).length, 16);
    assert.doesNotMatch(html, /@[A-Z]+@|<(?:script|img|link)\b[^>]+(?:src|href)=["']https?:|@import\s|url\(https?:/i);
  }
});
