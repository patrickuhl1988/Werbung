#!/usr/bin/env node
/**
 * Baut die drei spielbaren Anzeigen für Pizza Mafia: Quattro als je eine HTML-Datei ohne externe Requests.
 *
 *   node playables/src/pizza-mafia/build.cjs
 *
 * Ergebnis: playables/pizza-mafia-coup.html, pizza-mafia-tagescoup.html, pizza-mafia-boss.html
 * Eingebettet: engine.js (Regelkern), scenes.js (Startstellungen), strings.json (20 Sprachen, make_strings.py),
 * assets/ (Grafik, Schrift, Klänge und Musikschleifen aus dem Spiel, prepare_assets.py).
 */
'use strict';
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const OUT = path.resolve(HERE, '..', '..');
const b64 = (f) => fs.readFileSync(path.join(HERE, 'assets', f)).toString('base64');
const strip = (f) => fs.readFileSync(path.join(HERE, f), 'utf8').replace(/^if \(typeof module.*$/m, '');

const COMMON_IMG = ['salami', 'olive', 'ring', 'win', 'logo', 'icon'];
const COMMON_SND = ['button_tap', 'drop_whoosh', 'land_soft', 'land_heavy', 'coup_cash', 'chain_2', 'chain_3', 'chain_4', 'pieces_vanish',
  'cascade_fall', 'column_full', 'coins', 'win_fanfare', 'preview_tick'];
const MODES = {
  coup: { title: 'Der erste Coup', music: 'music_run', vol: 0.2,
    img: ['scene_kueche', 'cast_luigi', 'cast_luigi_lose', 'loss'], snd: ['lose_trombone'] },
  tagescoup: { title: 'Tagescoup', music: 'music_daily', vol: 0.22,
    img: ['scene_karussell', 'cast_calzone', 'gold', 'chili'], snd: ['daily_solved', 'chili_burst', 'gold_clink'] },
  boss: { title: 'Die Donna', music: 'music_boss', vol: 0.2,
    img: ['scene_villa', 'cast_donna', 'gold', 'chili', 'crown', 'loss', 'relic_eroeffnungsangebot', 'relic_kettenraucher', 'relic_schiefer_turm'],
    snd: ['lose_trombone', 'chili_burst', 'gold_clink', 'boss_intro_sting', 'relic_equip', 'honor_seat_chime', 'menu_open'] },
};
const template = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8');
const strings = JSON.parse(fs.readFileSync(path.join(HERE, 'strings.json'), 'utf8'));

for (const [mode, m] of Object.entries(MODES)) {
  const images = {}, sounds = {};
  for (const n of COMMON_IMG.concat(m.img)) images[n] = 'data:image/webp;base64,' + b64(n + '.webp');
  for (const n of COMMON_SND.concat(m.snd)) sounds[n] = b64(path.join('sfx', n + '.mp3'));
  const html = template
    .replace('/*@ENGINE@*/', () => strip('engine.js'))
    .replace('/*@SCENES@*/', () => strip('scenes.js'))
    .replace("'@MODE@'", () => JSON.stringify(mode))
    .replace('@TITLE@', () => m.title)
    .replace('@FONT@', () => b64('fredoka.woff2'))
    .replace('/*@STRINGS@*/{}', () => JSON.stringify(strings))
    .replace('/*@IMAGES@*/{}', () => JSON.stringify(images))
    .replace('/*@SOUNDS@*/{}', () => JSON.stringify(sounds))
    .replace('@MUSICVOL@', () => String(m.vol))
    .replace('@MUSIC@', () => b64(m.music + '.mp3'));
  if (/@[A-Z]+@/.test(html)) throw new Error('Platzhalter übrig in ' + mode);
  const file = path.join(OUT, 'pizza-mafia-' + mode + '.html');
  fs.writeFileSync(file, html);
  console.log(path.relative(OUT, file), Math.round(html.length / 1024) + ' KB');
}
