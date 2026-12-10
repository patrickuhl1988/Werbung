/**
 * Prüfung der spielbaren Anzeige „Bring das Fundbüro zum Leuchten“ gegen das Spiel.
 *   $env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-renovierung/test.cjs
 * Prüft Regeln (Fehlversuche, Fundkarten, Funkenkette, Dank), die Renovierung (Kosten, Vorteil, Ablauf wie
 * office_screen.gd), Verstecke und Namen gegen die Spieldaten und dass die gebaute Datei eigenständig ist.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.env.BM_GAME || 'D:/Claude/Fundbuero Bellmoor';
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const BUILT = path.join(__dirname, '..', '..', 'bellmoor-renovierung.html');
const read = (p) => fs.readFileSync(path.join(GAME, p), 'utf8');
const html = fs.existsSync(BUILT) ? fs.readFileSync(BUILT, 'utf8') : '';
const DATA = html ? JSON.parse(html.slice(html.indexOf('const DATA = ') + 13, html.indexOf(';\nconst STORE'))) : null;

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

test('Renovierung wie office_screen.gd', () => {
  const office = read('scripts/screens/office_screen.gd');
  assert.match(office, /Game\.save\.dank-=cost/);
  assert.match(office, /Sfx\.play\("renovate_dust",-2\)/);
  assert.match(office, /Sfx\.play\("renovate_done",-2\)/);
  assert.match(office, /Fx\.burst\(self,Vector2\(randf_range\(100,size\.x-100\),randf_range\(400,size\.y\*\.7\)\),Color\("d8cbb5"\),16,300,false\)/);
  assert.match(office, /room_point\(Vector2\(\.64,\.433\)\)/);
  assert.match(tpl, /sfx\('renovate_dust', -2\)/);
  assert.match(tpl, /sfx\('renovate_done', -2\)/);
  assert.match(tpl, /C\.DUST, 16, 300, false/);
  for (const k of [0, 1]) assert.ok(fs.existsSync(path.join(GAME, `assets/fundbuero/stage_${k}.webp`)));
});

test('Gebaute Datei: ehrliche Dank-Rechnung', { skip: !DATA }, () => {
  const world = JSON.parse(read('data/world.json'));
  assert.equal(DATA.reno.cost, world.renovation[0].cost);
  assert.equal(DATA.reno.next, world.renovation[1].cost);
  assert.deepEqual(DATA.reno.pip, [0.64, 0.433]);
  for (const lang of ['de', 'en']) {
    assert.deepEqual(DATA.i18n[lang].reno, world.renovation.map((r) => ({ name: r[lang], perk: r['perk_' + lang] })));
  }
  /* Kleinste Ausbeute (keine Funkenkette) erreicht mit dem Startguthaben genau das Ziel */
  const items = DATA.scene.items;
  const minSum = items.reduce((a, it) => a + (it.story ? 50 : 10), 0);
  assert.ok(DATA.reno.start + minSum >= DATA.reno.cost, `${DATA.reno.start} + ${minSum} < ${DATA.reno.cost}`);
  /* Alle Funde gleicher Farbe: volle Kette in jeder Reihenfolge, Story-Fund zuerst = Selbstlauf */
  assert.equal(new Set(items.map((it) => it.color)).size, 1);
  const mult = [1, 1, 1.5, 2, 2.5, 3];
  const auto = items.reduce((a, it, i) => a + Math.round((it.story ? 50 : 10) * mult[Math.min(i + 1, 5)]), 0);
  assert.equal(auto, 140);
  assert.ok(items[0].story, 'Story-Fund zuerst (ticket_rank)');
});

test('Gebaute Datei: eigenständig, Brücke, Szene und Sprachen', { skip: !DATA }, () => {
  assert.doesNotMatch(html, /(src|href)=["']https?:/i, 'keine externen Ressourcen');
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|import\(/);
  for (const m of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi', 'wm-embed', 'wm-brand', 'JOCULUS']) assert.ok(html.includes(m), m);
  assert.ok(html.includes("game: 'bellmoor-renovierung'"));
  assert.ok(html.includes('de.jokerstudios.neonricochet3d'));
  assert.deepEqual(Object.keys(DATA.i18n), ['de', 'en']);
  const keys = Object.keys(DATA.i18n.de).sort();
  assert.deepEqual(Object.keys(DATA.i18n.en).sort(), keys);
  const spots = JSON.parse(read(`data/spots/${DATA.scene.id}.json`));
  const objects = Object.fromEntries(JSON.parse(read('data/objects.json')).map((o) => [o.id, o]));
  const en = JSON.parse(read('data/en.json'));
  assert.equal(DATA.i18n.en.need, en['Noch %d Dank sammeln']);
  assert.equal(DATA.i18n.en.enough, en['Du hast genug Dank gesammelt. Renoviere das Licht!']);
  assert.equal(DATA.scene.items.length, 5);
  for (const it of DATA.scene.items) {
    const s = spots.find((p) => p.id === it.id);
    assert.ok(s, 'Versteck ' + it.id);
    assert.deepEqual([it.x, it.y, it.s], [s.x, s.y, s.s], 'Position ' + it.id);
    assert.equal(it.color, objects[it.id].color);
    assert.equal(it.story, !!objects[it.id].story);
    assert.equal(DATA.i18n.de.names[it.id], objects[it.id].de);
    assert.equal(DATA.i18n.en.names[it.id], objects[it.id].en);
    assert.ok(DATA.img['obj_' + it.id].startsWith('data:image/webp;base64,'));
  }
  for (const k of ['plate', 'stage0', 'stage1', 'pip', 'ivy', 'icon', 'dank', 'paw', 'haus']) assert.ok(DATA.img[k].startsWith('data:image/webp;base64,'), k);
  for (const [k, v] of Object.entries(DATA.snd)) assert.ok(v.startsWith('data:audio/mpeg;base64,'), k);
  for (const k of ['dank_gain', 'count_tick', 'renovate_dust', 'renovate_done']) assert.ok(DATA.snd[k], k);
  assert.ok(html.length < 1000 * 1024, `Größe ${(html.length / 1024).toFixed(0)} KB`);
});
