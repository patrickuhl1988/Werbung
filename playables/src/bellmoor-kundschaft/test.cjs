/**
 * Prüfung der spielbaren Anzeige „Kundschaft wartet“ gegen das Spiel.
 *   $env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-kundschaft/test.cjs
 * Prüft Regeln (Fehlversuche, Funkenkette, Dank für Aufträge) gegen night_run.gd und search_screen.gd,
 * den Zusatz „kundin“ in world.json, Verstecke, Namen, Kundschaft und Herrn Albers' Bitte gegen die Spieldaten
 * und dass die gebaute Datei eigenständig ist und die Brücke spricht.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.env.BM_GAME || 'D:/Claude/Fundbuero Bellmoor';
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const BUILT = path.join(__dirname, '..', '..', 'bellmoor-kundschaft.html');
const read = (p) => fs.readFileSync(path.join(GAME, p), 'utf8');
const json = (p) => JSON.parse(read(p));

test('Regeln wie im Spiel', () => {
  const run = read('scripts/game/night_run.gd');
  const search = read('scripts/screens/search_screen.gd');
  assert.match(run, /const MAX_MISTAKES=5/);
  assert.match(tpl, /const MAX_MISTAKES = 5;/);
  assert.match(run, /var m=\[1\.0,1\.0,1\.5,2\.0,2\.5,3\.0\]\[mini\(chain,5\)\]/);
  assert.match(tpl, /\[1, 1, 1\.5, 2, 2\.5, 3\]\[Math\.min\(c, 5\)\]/);
  assert.match(run, /var base=10\.0/);
  assert.match(run, /base=50\.0/);
  assert.match(run, /elif is_order: base=25\.0/);
  assert.match(tpl, /item\.story \? 50 : item\.order \? 25 : 10/);
  assert.match(search, /const TAP_TOLERANCE=30\.0/);
  /* „Kundschaft wartet“ garantiert zwei Aufträge; Aufträge zählen über spec.orders und record_find */
  assert.match(run, /order_count=\(2 if mod=="kundin"/);
  assert.match(search, /var value=run\.find_value\(id,customer!="",chain,spec\.modifier\)/);
  assert.match(search, /run\.record_find\(id,customer\)/);
  /* Auftragskarte: rosa Papier, Rand ROSE, „Auftrag“ und Gesicht */
  assert.match(search, /var fill=Color\("fbf3e6"\) if who=="" else Color\("f8e3df"\)/);
  assert.match(search, /if who!="": info=L\.t\("Auftrag"\)/);
  assert.match(tpl, /\.tk\.order\{background:#f8e3df;border-color:#d98c8c\}/);
  /* Morgenbericht: Ladenglocke je Zeile, Hochzählen mit count_tick und dank_gain */
  const morning = read('scripts/screens/morning_screen.gd');
  assert.match(morning, /Sfx\.play\("door_bell",-12,1\.2\)/);
  assert.match(tpl, /sfx\('door_bell', -12, 1\.2\)/);
  assert.match(morning, /var steps=mini\(40,maxi\(1,target\/5\)\)/);
  assert.match(tpl, /Math\.min\(40, Math\.max\(1, Math\.floor\(target \/ 5\)\)\)/);
  assert.match(morning, /Sfx\.play\("count_tick",-10,1\.0\+i\*\.01\)/);
  assert.match(tpl, /sfx\('count_tick', -10, 1 \+ i \* 0\.01\)/);
});

test('Zusatz, Kundschaft und Texte aus den Spieldaten', () => {
  const world = json('data/world.json');
  const kundin = world.stops.find((s) => s.id === 'kundin');
  assert.equal(kundin.de, 'Kundschaft wartet');
  const run = read('scripts/game/night_run.gd');
  /* Wer Aufträge geben kann (met_customers) */
  const met = run.match(/c\.customer in \[([^\]]+)\]/)[1];
  for (const who of ['albers', 'greta', 'jonas']) assert.ok(met.includes(`"${who}"`), who);
  const variety = json('data/variety.json');
  const albers = variety.people.find((p) => p.id === 'albers');
  assert.equal(albers.location, 'baeckerei');
  assert.equal(albers.steps[0].item, 'teetasse');
  for (const who of ['albers', 'greta', 'jonas']) for (const mood of ['neutral', 'happy']) assert.ok(fs.existsSync(path.join(GAME, `assets/characters/${who}_${mood}.webp`)), who + mood);
  assert.ok(fs.existsSync(path.join(GAME, 'assets/audio/sfx/door_bell.ogg')));
});

test('Gebaute Datei: eigenständig, Brücke, Szene, Kundschaft und Sprachen', { skip: !fs.existsSync(BUILT) }, () => {
  const html = fs.readFileSync(BUILT, 'utf8');
  assert.doesNotMatch(html, /(src|href)=["']https?:/i, 'keine externen Ressourcen');
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|import\(/);
  for (const m of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi', 'wm-embed', 'wm-brand', 'JOCULUS']) assert.ok(html.includes(m), m);
  assert.ok(html.includes('de.jokerstudios.neonricochet3d'));
  assert.ok(html.includes("const GAME_ID = 'bellmoor-kundschaft';"));
  const DATA = JSON.parse(html.slice(html.indexOf('const DATA = ') + 13, html.indexOf(';\nconst STORE')));
  assert.deepEqual(Object.keys(DATA.i18n), ['de', 'en']);
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, p + k + '.') : [p + k])).sort();
  assert.deepEqual(keys(DATA.i18n.en), keys(DATA.i18n.de));
  const en = json('data/en.json');
  const world = json('data/world.json');
  const objects = Object.fromEntries(json('data/objects.json').map((o) => [o.id, o]));
  const spots = json('data/spots/baeckerei.json');
  const loc = world.locations.find((l) => l.id === 'baeckerei');
  assert.equal(DATA.i18n.de.location, loc.de); assert.equal(DATA.i18n.en.location, loc.en);
  assert.equal(DATA.ambience, loc.ambience);
  const kundin = world.stops.find((s) => s.id === 'kundin');
  assert.equal(DATA.i18n.de.modifier, kundin.de); assert.equal(DATA.i18n.en.modifier, kundin.en);
  for (const k of ['Auftrag', 'zurück bei', 'Dank', 'GEFUNDEN', 'Funkenkette']) assert.ok(Object.values(DATA.i18n.en).includes(en[k]), k);
  /* ≤ 5 Funde, drei davon Aufträge verschiedener Kundschaft */
  assert.ok(DATA.scene.items.length <= 5);
  assert.equal(DATA.scene.customers.length, 3);
  assert.equal(new Set(DATA.scene.customers.map((c) => c.id)).size, 3);
  for (const it of DATA.scene.items) {
    const s = spots.find((p) => p.id === it.id);
    assert.ok(s && !s.native, 'Versteck ' + it.id);
    assert.deepEqual([it.x, it.y, it.s, it.squash], [s.x, s.y, s.s, s.squash || 1], 'Position ' + it.id);
    assert.equal(DATA.i18n.de.names[it.id], objects[it.id].de);
    assert.equal(DATA.i18n.en.names[it.id], objects[it.id].en);
    assert.equal(it.hex, world.colors[objects[it.id].color].hex);
    assert.ok(DATA.img['obj_' + it.id].startsWith('data:image/webp;base64,'));
    const c = DATA.scene.customers.find((x) => x.item === it.id);
    assert.equal(it.order, c ? c.id : '');
  }
  const variety = json('data/variety.json');
  const albers = variety.people.find((p) => p.id === 'albers');
  assert.equal(DATA.i18n.de.people.albers.ask, albers.steps[0].request.de);
  assert.equal(DATA.i18n.en.people.albers.ask, albers.steps[0].request.en);
  assert.equal(DATA.i18n.de.people.albers.name, 'Herr Albers');
  assert.equal(DATA.i18n.en.people.albers.name, en['Herr Albers']);
  assert.equal(DATA.i18n.de.people.albers.back, 'Herrn Albers');
  for (const c of DATA.scene.customers) {
    for (const k of [c.id + '_neutral', c.id + '_happy', 'face_' + c.id]) assert.ok(DATA.img[k].startsWith('data:image/webp;base64,'), k);
    for (const lang of ['de', 'en']) assert.ok(DATA.i18n[lang].people[c.id].ask.includes(lang === 'de' ? objects[c.item].de : objects[c.item].en.toLowerCase()) || c.id === 'albers', c.id + lang);
  }
  for (const k of ['plate', 'pip', 'icon', 'dank', 'paw', 'shelf']) assert.ok(DATA.img[k].startsWith('data:image/webp;base64,'), k);
  for (const k of ['door_bell', 'count_tick', 'dank_gain', 'find', 'miss', 'stamp']) assert.ok(DATA.snd[k].startsWith('data:audio/mpeg;base64,'), k);
  assert.ok(DATA.music.startsWith('data:audio/mpeg;base64,') && DATA.amb.startsWith('data:audio/mpeg;base64,'));
  const bytes = Buffer.byteLength(html);
  assert.ok(bytes < 1024 * 1024, `Größe ${(bytes / 1024).toFixed(0)} KB`);
});
