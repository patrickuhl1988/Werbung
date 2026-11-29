/**
 * Prüfung der spielbaren Anzeige gegen das Spiel.
 *   $env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor/test.cjs
 * Prüft Regeln (Fehlversuche, Fundkarten, Funkenkette, Dank) gegen night_run.gd und search_screen.gd,
 * Verstecke und Namen gegen die Spieldaten und dass die gebaute Datei eigenständig ist und die Brücke spricht.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.env.BM_GAME || 'D:/Claude/Fundbuero Bellmoor';
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const BUILT = path.join(__dirname, '..', '..', 'bellmoor.html');
const read = (p) => fs.readFileSync(path.join(GAME, p), 'utf8');

test('Regeln wie im Spiel', () => {
  const run = read('scripts/game/night_run.gd');
  const search = read('scripts/screens/search_screen.gd');
  assert.match(run, /const MAX_MISTAKES=5/);
  assert.match(tpl, /const MAX_MISTAKES = 5;/);
  assert.match(search, /const TICKETS=4/);
  assert.match(tpl, /const TICKETS = 4;/);
  assert.match(run, /var m=\[1\.0,1\.0,1\.5,2\.0,2\.5,3\.0\]\[mini\(chain,5\)\]/);
  assert.match(tpl, /\[1, 1, 1\.5, 2, 2\.5, 3\]\[Math\.min\(c, 5\)\]/);
  assert.match(run, /var base=10\.0/);
  assert.match(run, /base=50\.0/);
  assert.match(tpl, /item\.story \? 50 : 10/);
  assert.match(search, /const TAP_TOLERANCE=30\.0/);
});

test('Gebaute Datei: eigenständig, Brücke, Szene und Sprachen', { skip: !fs.existsSync(BUILT) }, () => {
  const html = fs.readFileSync(BUILT, 'utf8');
  assert.doesNotMatch(html, /(src|href)=["']https?:/i, 'keine externen Ressourcen');
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|import\(/);
  for (const m of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi', 'wm-embed', 'wm-brand', 'JOCULUS']) assert.ok(html.includes(m), m);
  assert.ok(html.includes('de.jokerstudios.neonricochet3d'));
  const DATA = JSON.parse(html.slice(html.indexOf('const DATA = ') + 13, html.indexOf(';\nconst STORE')));
  assert.deepEqual(Object.keys(DATA.i18n), ['de', 'en']);
  const keys = Object.keys(DATA.i18n.de).sort();
  assert.deepEqual(Object.keys(DATA.i18n.en).sort(), keys);
  const spots = JSON.parse(read('data/spots/hafenkneipe.json'));
  const objects = Object.fromEntries(JSON.parse(read('data/objects.json')).map((o) => [o.id, o]));
  assert.equal(DATA.scene.items.length, 6);
  for (const it of DATA.scene.items) {
    const s = spots.find((p) => p.id === it.id);
    assert.ok(s, 'Versteck ' + it.id);
    assert.deepEqual([it.x, it.y, it.s], [s.x, s.y, s.s], 'Position ' + it.id);
    assert.equal(DATA.i18n.de.names[it.id], objects[it.id].de);
    assert.equal(DATA.i18n.en.names[it.id], objects[it.id].en);
    assert.ok(DATA.img['obj_' + it.id].startsWith('data:image/webp;base64,'));
  }
  for (const k of ['plate', 'pip', 'ivy', 'icon', 'dank', 'paw']) assert.ok(DATA.img[k].startsWith('data:image/webp;base64,'), k);
  for (const [k, v] of Object.entries(DATA.snd)) assert.ok(v.startsWith('data:audio/mpeg;base64,'), k);
  assert.ok(html.length < 950 * 1024, `Größe ${(html.length / 1024).toFixed(0)} KB`);
});
