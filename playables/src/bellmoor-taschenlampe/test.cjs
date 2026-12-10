/**
 * Prüfung der spielbaren Anzeige „Licht aus im Leuchtturm“ gegen das Spiel.
 *   $env:BM_GAME = "D:/Claude/Fundbuero Bellmoor"; node --test playables/src/bellmoor-taschenlampe/test.cjs
 * Prüft Regeln (Fehlversuche, Fundkarten, Funkenkette, Dank samt Taschenlampen-Faktor) gegen night_run.gd und
 * search_screen.gd, die Dunkelheit gegen torch.gdshader, Verstecke, Namen und Kuriosität gegen die Spieldaten und
 * dass die gebaute Datei eigenständig ist, die Brücke spricht und unter 1 MB bleibt.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.env.BM_GAME || 'D:/Claude/Fundbuero Bellmoor';
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const BUILT = path.join(__dirname, '..', '..', 'bellmoor-taschenlampe.html');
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
  assert.match(run, /if has\("taschenlampe"\): f\*=2\.0/, 'Taschenlampe verdoppelt den Dank');
  assert.match(tpl, /const SCENE_FACTOR = 2;/);
  assert.match(search, /const TAP_TOLERANCE=30\.0/);
});

test('Dunkelheit wie torch.gdshader und clamp_view', () => {
  const sh = read('scripts/ui/torch.gdshader');
  const search = read('scripts/screens/search_screen.gd');
  assert.match(sh, /float lit = 1\.0 - smoothstep\(radius \* 0\.55, radius, d\);/);
  assert.match(sh, /COLOR = vec4\(0\.02, 0\.03, 0\.06, 0\.93 \* \(1\.0 - lit\)\);/);
  assert.match(search, /set_shader_parameter\("radius",230\.0\*clampf\(zoom\/default_zoom,1,1\.8\)\)/);
  assert.match(search, /if run\.has\("taschenlampe"\):/);
  assert.match(tpl, /const TORCH_RADIUS = 230;/);
  assert.match(tpl, /const TORCH_INNER = 0\.55;/);
  assert.match(tpl, /const TORCH_ALPHA = 0\.93;/);
  assert.match(tpl, /const TORCH_RGB = '5,8,15';/); // 0.02/0.03/0.06 × 255
  assert.match(tpl, /Math\.min\(1\.8, Math\.max\(1, V\.zoom \/ V\.defZoom\)\)/);
  for (const s of ['lantern_flicker', 'lantern_out', 'amb_rain']) assert.ok(fs.existsSync(path.join(GAME, `assets/audio/sfx/${s}.ogg`)), s);
  assert.match(search, /Sfx\.play\("lantern_out",-2\)/);
});

test('Gebaute Datei: eigenständig, Brücke, Szene und Sprachen', { skip: !fs.existsSync(BUILT) }, () => {
  const html = fs.readFileSync(BUILT, 'utf8');
  assert.doesNotMatch(html, /(src|href)=["']https?:/i, 'keine externen Ressourcen');
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|import\(/);
  for (const m of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi', 'wm-embed', 'wm-brand', 'JOCULUS']) assert.ok(html.includes(m), m);
  assert.ok(html.includes("game: 'bellmoor-taschenlampe'"));
  assert.ok(html.includes('de.jokerstudios.neonricochet3d'));
  const DATA = JSON.parse(html.slice(html.indexOf('const DATA = ') + 13, html.indexOf(';\nconst STORE')));
  assert.deepEqual(Object.keys(DATA.i18n), ['de', 'en']);
  const keys = Object.keys(DATA.i18n.de).sort();
  assert.deepEqual(Object.keys(DATA.i18n.en).sort(), keys);
  assert.deepEqual(Object.keys(DATA.i18n.en.names).sort(), Object.keys(DATA.i18n.de.names).sort());
  const spots = JSON.parse(read('data/spots/leuchtturm.json'));
  const objects = Object.fromEntries(JSON.parse(read('data/objects.json')).map((o) => [o.id, o]));
  const world = JSON.parse(read('data/world.json'));
  const chapters = JSON.parse(read('data/chapters.json'));
  assert.equal(DATA.scene.id, 'leuchtturm');
  assert.equal(DATA.scene.items.length, 5);
  const story = chapters.find((c) => c.location === 'leuchtturm').item;
  assert.ok(DATA.scene.items.some((it) => it.id === story && it.story), 'Story-Fund des Leuchtturms: ' + story);
  assert.equal(DATA.scene.items[0].id, story, 'Story-Fund liegt auf der ersten Fundkarte (ticket_rank)');
  for (const it of DATA.scene.items) {
    const s = spots.find((p) => p.id === it.id);
    assert.ok(s, 'Versteck ' + it.id);
    assert.deepEqual([it.x, it.y, it.s], [s.x, s.y, s.s], 'Position ' + it.id);
    assert.equal(!!it.native, !!s.native, 'gemalt ' + it.id);
    if (s.native) assert.deepEqual(it.bounds, s.bounds);
    assert.equal(it.color, objects[it.id].color);
    assert.equal(it.hex, world.colors[it.color].hex);
    assert.equal(DATA.i18n.de.names[it.id], objects[it.id].de);
    assert.equal(DATA.i18n.en.names[it.id], objects[it.id].en);
    assert.ok(DATA.img['obj_' + it.id].startsWith('data:image/webp;base64,'));
  }
  const curio = world.curios.find((c) => c.id === 'taschenlampe');
  assert.equal(DATA.i18n.de.curio, curio.de); assert.equal(DATA.i18n.en.curio, curio.en);
  assert.equal(DATA.i18n.de.curioText, curio.text_de); assert.equal(DATA.i18n.en.curioText, curio.text_en);
  assert.equal(DATA.i18n.de.location, 'Leuchtturm'); assert.equal(DATA.i18n.en.location, 'Lighthouse');
  for (const k of ['plate', 'pip', 'ivy', 'icon', 'dank', 'paw', 'curio']) assert.ok(DATA.img[k].startsWith('data:image/webp;base64,'), k);
  for (const k of ['lantern_flicker', 'lantern_out', 'scene_complete', 'find', 'miss']) assert.ok(DATA.snd[k], k);
  for (const [k, v] of Object.entries(DATA.snd)) assert.ok(v.startsWith('data:audio/mpeg;base64,'), k);
  assert.ok(DATA.music.startsWith('data:audio/mpeg;base64,') && DATA.amb.startsWith('data:audio/mpeg;base64,'));
  assert.ok(html.length < 1024 * 1024, `Größe ${(html.length / 1024).toFixed(0)} KB`);
});
