/**
 * Prüfung der spielbaren Anzeige „Rätsel & Doppelgänger“ gegen das Spiel.
 *   $env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-raetsel/test.cjs
 * Prüft Regeln (Fehlversuche, Fundkarten, Funkenkette, Dank, Treffertest) gegen night_run.gd und
 * search_screen.gd, den Beschreibungsmodus (Ticket.apply_mode, variety.json), die Doppelgänger
 * (world.json lookalikes), Verstecke, Namen und Rätsel gegen die Spieldaten und dass die gebaute Datei
 * eigenständig ist und die Brücke spricht.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.env.BM_GAME || 'D:/Claude/Fundbuero Bellmoor';
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const BUILT = path.join(__dirname, '..', '..', 'bellmoor-raetsel.html');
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
  assert.match(tpl, /item\.story \? 50 : 10/);
  assert.match(search, /const TAP_TOLERANCE=30\.0/);
});

test('Beschreibungsmodus und Doppelgänger wie im Spiel', () => {
  const search = read('scripts/screens/search_screen.gd');
  /* Ticket.apply_mode: Symbol als Hauch (.08), Rätsel in 27 pt, Antippen zeigt den Namen */
  assert.match(search, /mode=="description" and Variety\.data\(\)\.clues\.has\(id\):\s*\n\s*icon\.modulate\.a=\.08; title_label\.text=Variety\.clue\(id\); title_label\.add_theme_font_size_override\("font_size",27\)/);
  assert.match(search, /icon\.modulate=Color\.WHITE; title_label\.text=L\.name_of\(id\)/);
  assert.match(tpl, /\.tk\.desc \.ic img,\.tk\.landing \.ic img\{opacity:\.08\}/);
  assert.match(tpl, /setProperty\('--fs', 27\)/);
  /* Ein Tipp neben jedes Ziel (auch auf einen gemalten Doppelgänger) ist ein Fehlversuch: miss() */
  assert.match(search, /if hit\.is_empty\(\):[\s\S]{0,500}miss\(canvas\)/);
  assert.match(tpl, /if \(look\) \{ lookMiss\(look, sx, sy\); return; \}/);
  assert.match(tpl, /function lookMiss[\s\S]{0,400}miss\(sx, sy\);/);
  /* Gemalte Ziele: Fußabdruck bounds × Bildgröße, Häkchen nach dem Fund, „Schon gefunden ✓“ */
  assert.match(search, /var footprint=Vector2\(p\.bounds\[0\],p\.bounds\[1\]\)\*plate_size/);
  assert.match(search, /L\.t\("Schon gefunden ✓"\)/);
  assert.match(tpl, /o\.fw = it\.bounds\[0\] \* PW; o\.fh = it\.bounds\[1\] \* PH;/);
  /* Farbton der Runde färbt die Kulisse (SearchDiscovery: flip.modulate=Color(phase.tint)) */
  assert.match(read('scripts/game/search_discovery.gd'), /screen\.flip\.modulate=Color\(phase\.tint\)/);
  assert.match(search, /"description":"Beschreibungen · Karte antippen hilft"/);
});

test('Gebaute Datei: eigenständig, Brücke, Szene und Sprachen', { skip: !fs.existsSync(BUILT) }, () => {
  const html = fs.readFileSync(BUILT, 'utf8');
  assert.doesNotMatch(html, /(src|href)=["']https?:/i, 'keine externen Ressourcen');
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|import\(/);
  for (const m of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi', 'wm-embed', 'wm-brand', 'JOCULUS']) assert.ok(html.includes(m), m);
  assert.ok(html.includes("game: 'bellmoor-raetsel'"));
  assert.ok(html.includes('de.jokerstudios.neonricochet3d'));
  const DATA = JSON.parse(html.slice(html.indexOf('const DATA = ') + 13, html.indexOf(';\nconst STORE')));
  assert.deepEqual(Object.keys(DATA.i18n), ['de', 'en']);
  const keys = Object.keys(DATA.i18n.de).sort();
  assert.deepEqual(Object.keys(DATA.i18n.en).sort(), keys);
  for (const k of ['names', 'clues', 'colors']) assert.deepEqual(Object.keys(DATA.i18n.en[k]).sort(), Object.keys(DATA.i18n.de[k]).sort(), k);

  const world = json('data/world.json');
  const variety = json('data/variety.json');
  const en = json('data/en.json');
  const spots = json('data/spots/nachtbus.json');
  const objects = Object.fromEntries(json('data/objects.json').map((o) => [o.id, o]));
  const phase = variety.rooms.nachtbus[2];
  assert.equal(phase.mode, 'description');
  assert.equal(DATA.scene.id, 'nachtbus');
  assert.equal(DATA.scene.phaseTint, '#' + phase.tint);
  assert.equal(DATA.i18n.de.phase, phase.name.de);
  assert.equal(DATA.i18n.en.phase, phase.name.en);
  assert.equal(DATA.i18n.de.location, world.locations.find((l) => l.id === 'nachtbus').de);
  assert.equal(DATA.i18n.en.modeDesc, en['Beschreibungen · Karte antippen hilft']);
  assert.equal(DATA.i18n.de.already, 'Schon gefunden ✓');
  assert.equal(DATA.i18n.en.already, en['Schon gefunden ✓']);
  const nq = 'Das passt noch nicht ganz. Lies die Hinweise noch einmal.';
  assert.ok(nq.startsWith(DATA.i18n.de.notQuite) && en[nq].startsWith(DATA.i18n.en.notQuite));

  /* Fünf Funde mit Rätsel: genau die Dinge, die Variety.preferred in Phase 2 nach vorne holt (Rätsel + Versteck im Nachtbus) */
  assert.equal(DATA.scene.items.length, 5);
  const preferred = spots.filter((s) => !s.variant_of && variety.clues[s.id]).map((s) => s.id);
  assert.deepEqual([...DATA.scene.items.map((i) => i.id)].sort(), [...preferred].sort());
  for (const it of DATA.scene.items) {
    const s = spots.find((p) => p.id === it.id && !p.variant_of);
    assert.ok(s, 'Versteck ' + it.id);
    assert.deepEqual([it.x, it.y, it.s], [s.x, s.y, s.s], 'Position ' + it.id);
    assert.equal(!!it.native, !!s.native, 'native ' + it.id);
    if (s.native) assert.deepEqual(it.bounds, s.bounds);
    for (const lang of ['de', 'en']) {
      assert.equal(DATA.i18n[lang].names[it.id], objects[it.id][lang]);
      assert.equal(DATA.i18n[lang].clues[it.id], variety.clues[it.id][lang]);
    }
    assert.equal(it.hex, world.colors[objects[it.id].color].hex);
    assert.ok(DATA.img['obj_' + it.id].startsWith('data:image/webp;base64,'));
  }

  /* Doppelgänger: nur Dinge aus world.json lookalikes.nachtbus, Flächen innerhalb der Kulisse, nie über einem Ziel */
  const looks = world.lookalikes.nachtbus;
  assert.ok(DATA.scene.looks.length >= 5);
  for (const l of DATA.scene.looks) {
    assert.ok(looks.includes(l.id), 'Doppelgänger ' + l.id);
    for (const [x0, y0, x1, y1] of l.rects) {
      assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 1 && y1 <= 1 && x0 < x1 && y0 < y1, l.id);
      for (const it of DATA.scene.items) if (!it.native) assert.ok(!(it.x > x0 && it.x < x1 && it.y > y0 && it.y < y1), `${l.id} deckt ${it.id}`);
      /* Die Mitte jeder Fläche muss erreichbar sein: nicht im Fußabdruck eines gemalten Ziels */
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      for (const it of DATA.scene.items) if (it.native) assert.ok(!(Math.abs(cx - it.x) <= it.bounds[0] / 2 && Math.abs(cy - it.y) <= it.bounds[1] / 2), `${l.id} liegt im Fußabdruck von ${it.id}`);
    }
  }
  assert.ok(DATA.scene.looks.some((l) => l.id === DATA.scene.demoLook));
  for (const k of ['plate', 'pip', 'ivy', 'icon', 'dank', 'paw']) assert.ok(DATA.img[k].startsWith('data:image/webp;base64,'), k);
  for (const [k, v] of Object.entries(DATA.snd)) assert.ok(v.startsWith('data:audio/mpeg;base64,'), k);
  assert.ok(DATA.snd.card_flip, 'card_flip');
  assert.ok(html.length < 1024 * 1024, `Größe ${(html.length / 1024).toFixed(0)} KB`);
});
