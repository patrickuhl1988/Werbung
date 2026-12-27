/* node --test playables/src/gezinkt/test.cjs – Blattwertung, feste Kartenfolgen und Texte */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('./rules.js');
const T = new Function(fs.readFileSync(path.join(__dirname, 'texts.js'), 'utf8') + ';return GZ_TEXT;')();

const type = (s) => R.best(s.split(' ')).type;
test('Blattarten', () => {
  assert.deepEqual(['As Kd 9h 5c 3d 2s 7h', 'As Ad 9h 5c 3d 2s 7h', 'As Ad 9h 9c 3d 2s 7h', 'As Ad Ah 9c 3d 2s 7h', 'As 2d 3h 4c 5d Ks Kh', 'As 2s 9s 4s 5s Kd Kh',
    'As Ad Ah 9c 9d 2s 7h', 'As Ad Ah Ac 9d 2s 7h', '9s 8s 7s 6s 5s Ah Ad'].map(type), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
});
test('Beikarten entscheiden', () => {
  const v = (s) => R.best(s.split(' ')).value;
  assert.ok(R.compare(v('As Ad Kh 5c 3d'), v('Ac Ah Qh 5d 3s')) > 0);
  assert.ok(R.compare(v('6s 5d 4h 3c 2d'), v('As 2c 3h 4c 5d')) > 0);
  assert.equal(R.compare(v('As Kd 9h 5c 3d'), v('Ah Kc 9s 5d 3s')), 0);
});
const beats = (mine, H) => R.compare(R.best(mine.concat(H.board)).value, R.best(H.foe.concat(H.board)).value) > 0;
for (const [i, H] of R.SLEEVE.entries()) test('Ärmel, Hand ' + (i + 1), () => {
  assert.equal(new Set([...H.mine, ...H.board, ...H.foe, H.sleeve]).size, 10, 'doppelte Karte');
  assert.ok(!beats(H.mine, H), 'ohne Tausch darf es nicht reichen');
  for (const j of [0, 1]) { const m = H.mine.slice(); m[j] = H.sleeve; assert.equal(beats(m, H), j === H.right, 'Tausch von Karte ' + j); }
});
for (const [i, H] of R.READ.entries()) test('Marken, Hand ' + (i + 1), () => {
  assert.equal(new Set([...H.mine, ...H.board, ...H.foe]).size, 9, 'doppelte Karte');
  assert.equal(beats(H.mine, H), H.call);
  H.foe.forEach((c, n) => { if (n !== H.peek) assert.ok(R.rank(c) > 12, 'ohne Ring muss die Karte markiert sein'); });
});
test('Einsätze löschen das Licht genau aus', () => {
  assert.equal(R.SLEEVE.reduce((s, h) => s + h.stake, 0), 12);
  assert.equal(R.READ.filter((h) => h.call).reduce((s, h) => s + h.stake, 0), 9);
});
test('Texte in sieben Sprachen, Platzhalter vollständig, Zeichen in den Schriften', () => {
  const ok = new Set(' !"%&\'()+,-./0123456789:;?ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz¡«·»¿ÀÁÂÃÄÇÈÉÊÍÎÑÓÔÕÖ×ÙÚÜßàáâãäçèéêëíîïñóôõöùúûü–—‘’“”„…');
  const rows = Object.entries(T).flatMap(([k, v]) => k === 'hands' ? v.map((r, i) => ['hands' + i, r]) : [[k, v]]);
  for (const [k, r] of rows) {
    assert.equal(r.length, 7, k);
    for (const s of r) {
      assert.ok(s, k); assert.deepEqual(s.match(/\{\d\}/g), r[0].match(/\{\d\}/g), k + ': ' + s);
      for (const ch of s.replace(/[{}]/g, '')) assert.ok(ok.has(ch), `${k}: Zeichen ${ch} fehlt in der Schrift`);
    }
  }
});
