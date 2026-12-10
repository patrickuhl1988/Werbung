/**
 * Prüfung der spielbaren Anzeige „Nur Umrisse“ gegen das Spiel.
 *   $env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-silhouetten/test.cjs
 * Prüft Regeln (Fehlversuche, Fundkarten, Funkenkette, Dank, Toleranz) gegen night_run.gd und search_screen.gd,
 * den Silhouetten-Modus gegen Ticket.apply_mode, die Raumphase gegen data/variety.json, Verstecke und Namen gegen
 * die Spieldaten und dass die gebaute Datei eigenständig ist, die Brücke spricht und unter 1 MB bleibt.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.env.BM_GAME || 'D:/Claude/Fundbuero Bellmoor';
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const BUILT = path.join(__dirname, '..', '..', 'bellmoor-silhouetten.html');
const read = (p) => fs.readFileSync(path.join(GAME, p), 'utf8');
const json = (p) => JSON.parse(read(p));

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
  assert.match(tpl, /const tol = Math\.max\(30 \* U, 11\);/);
});

test('Silhouetten-Modus wie Ticket.apply_mode', () => {
  const search = read('scripts/screens/search_screen.gd');
  /* Spiel: schwarzes Symbol, Titel „Welche Form ist das?“, Antippen zeigt Farbe und Namen; Story-Karten bleiben klassisch. */
  assert.match(search, /if story or mode=="classic": return/);
  assert.match(search, /if mode=="silhouette":\s*icon\.modulate=Color\(0,0,0,1\); title_label\.text=L\.t\("Welche Form ist das\?"\)/);
  assert.match(search, /icon\.modulate=Color\.WHITE; title_label\.text=L\.name_of\(id\)/);
  assert.match(search, /"silhouette":"Silhouetten · Karte antippen hilft"/);
  assert.match(tpl, /if \(it\.story \|\| DATA\.scene\.mode === 'classic'\)/);
  assert.match(tpl, /g\.globalCompositeOperation = 'source-in'; g\.fillStyle = '#000'/);
  /* Abdeckung „Tuch anheben“ und Phasen-Tönung (search_discovery.gd) */
  const disc = read('scripts/game/search_discovery.gd');
  assert.match(disc, /screen\.flip\.modulate=Color\(phase\.tint\)/);
  assert.match(disc, /cover\.tooltip_text=L\.t\(phase\.cover\)/);
  assert.match(disc, /Sfx\.play\("paper_rustle",-5\)/);
  assert.match(tpl, /sfx\('paper_rustle', -5\)/);
  /* Gemalte Ziele: Häkchen und „Schon gefunden ✓“ wie find()/tap() */
  assert.match(search, /var mark=UI\.label\("✓",58,UI\.CREAM,UI\.sans_bold\(\)\)/);
  assert.match(search, /L\.t\("Schon gefunden ✓"\)/);
  /* Wartesaal klingt nach Bahnhof */
  const loc = json('data/world.json').locations.find((l) => l.id === 'wartesaal');
  assert.equal(loc.ambience, 'amb_station');
});

test('Gebaute Datei: eigenständig, Brücke, Raumphase und Sprachen', { skip: !fs.existsSync(BUILT) }, () => {
  const html = fs.readFileSync(BUILT, 'utf8');
  assert.doesNotMatch(html, /(src|href)=["']https?:/i, 'keine externen Ressourcen');
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|import\(/);
  for (const m of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi', 'wm-embed', 'wm-brand', 'JOCULUS']) assert.ok(html.includes(m), m);
  assert.ok(html.includes("game: 'bellmoor-silhouetten'"));
  assert.ok(html.includes('de.jokerstudios.neonricochet3d'));
  const DATA = JSON.parse(html.slice(html.indexOf('const DATA = ') + 13, html.indexOf(';\nconst STORE')));

  /* Raumphase „Umsteigezeit“: genau ihre Funde, Modus, Tönung, Abdeckung */
  const phase = json('data/variety.json').rooms.wartesaal[1];
  assert.equal(phase.name.de, 'Umsteigezeit');
  assert.equal(phase.mode, 'silhouette');
  assert.equal(DATA.scene.mode, 'silhouette');
  assert.equal(DATA.scene.tint, '#' + phase.tint);
  assert.deepEqual(DATA.scene.items.map((it) => it.id), phase.items);
  const en = json('data/en.json');
  assert.equal(DATA.i18n.de.phase, phase.name.de);
  assert.equal(DATA.i18n.en.phase, phase.name.en);
  assert.equal(DATA.i18n.de.cover, phase.cover);
  assert.equal(DATA.i18n.en.cover, en[phase.cover]);
  assert.equal(DATA.i18n.de.shape, 'Welche Form ist das?');
  assert.equal(DATA.i18n.en.shape, en['Welche Form ist das?']);
  assert.equal(DATA.i18n.en.modeLine, en['Silhouetten · Karte antippen hilft']);

  assert.deepEqual(Object.keys(DATA.i18n), ['de', 'en']);
  const keys = Object.keys(DATA.i18n.de).sort();
  assert.deepEqual(Object.keys(DATA.i18n.en).sort(), keys);
  const spots = json('data/spots/wartesaal.json');
  const objects = Object.fromEntries(json('data/objects.json').map((o) => [o.id, o]));
  const colors = json('data/world.json').colors;
  for (const it of DATA.scene.items) {
    const s = spots.find((p) => p.id === it.id);
    assert.ok(s, 'Versteck ' + it.id);
    assert.deepEqual([it.x, it.y, it.s], [s.x, s.y, s.s], 'Position ' + it.id);
    assert.equal(it.native, !!s.native, 'gemalt ' + it.id);
    if (s.native) assert.deepEqual(it.bounds, s.bounds, 'Rechteck ' + it.id);
    else assert.equal(it.tint, '#' + (s.tint || 'e9d8c0'), 'Tönung ' + it.id);
    assert.equal(it.color, objects[it.id].color);
    assert.equal(it.hex, colors[it.color].hex);
    assert.equal(it.story, false);
    assert.equal(DATA.i18n.de.names[it.id], objects[it.id].de);
    assert.equal(DATA.i18n.en.names[it.id], objects[it.id].en);
    assert.ok(DATA.img['obj_' + it.id].startsWith('data:image/webp;base64,'));
  }
  for (const k of ['plate', 'pip', 'ivy', 'icon', 'dank', 'paw']) assert.ok(DATA.img[k].startsWith('data:image/webp;base64,'), k);
  for (const k of ['card_flip', 'paper_rustle', 'find', 'stamp', 'chain_1', 'miss']) assert.ok(DATA.snd[k], k);
  for (const [k, v] of Object.entries(DATA.snd)) assert.ok(v.startsWith('data:audio/mpeg;base64,'), k);
  assert.ok(DATA.music.startsWith('data:audio/mpeg;base64,') && DATA.amb.startsWith('data:audio/mpeg;base64,'));
  const bytes = fs.statSync(BUILT).size;
  assert.ok(bytes < 1000 * 1000, `Größe ${(bytes / 1024).toFixed(0)} KB`);
});
