#!/usr/bin/env node
/**
 * Baut die drei spielbaren Anzeigen für Turnstone – Reversi als je eine HTML-Datei ohne externe Requests.
 *
 *   node playables/src/turnstone/build.cjs
 *
 * Ergebnis: playables/turnstone-partie.html, turnstone-kaskade.html, turnstone-reise.html
 * Eingebettet: engine.js, Klänge aus sounds/ (ElevenLabs-Effekte des Spiels), music.mp3 (48-s-Loop aus dem
 * Turnstone-Radio), icon.webp (App-Symbol), Poppins Bold (SIL OFL 1.1).
 */
'use strict';
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const OUT = path.resolve(HERE, '..', '..');
const b64 = (f) => fs.readFileSync(path.join(HERE, f)).toString('base64');

const SOUNDS = ['place_wood_1', 'place_wood_2', 'flip_1', 'flip_2', 'flip_3', 'cascade', 'corner', 'invalid', 'hint', 'undo',
  'pass', 'win', 'lose', 'draw', 'ui_tap', 'reward'];
const sounds = {};
for (const s of SOUNDS) {
  const file = fs.existsSync(path.join(HERE, 'sounds', s + '.mp3')) ? s + '.mp3' : s + '_1.mp3';
  sounds[s] = b64(path.join('sounds', file));
}

const MODES = { partie: 'Partie', kaskade: 'Kaskade', reise: 'Bretter-Reise' };
const template = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8');
const license = fs.readFileSync(path.join(HERE, 'OFL.txt'), 'utf8').trim();
const engine = fs.readFileSync(path.join(HERE, 'engine.js'), 'utf8').replace(/^if \(typeof module.*$/m, '');

for (const [mode, title] of Object.entries(MODES)) {
  const html = template
    .replace('/*@ENGINE@*/', () => engine)
    .replace("'@MODE@'", () => JSON.stringify(mode))
    .replace('@TITLE@', () => title)
    .replace('@ICON@', () => b64('icon.webp'))
    .replace('@FONT@', () => b64('poppins-bold.woff2'))
    .replace('@LICENSE@', () => license)
    .replace('/*@SOUNDS@*/{}', () => JSON.stringify(sounds))
    .replace('@MUSIC@', () => b64('music.mp3'))
    .replace(/\r\n/g, '\n');
  if (/@[A-Z]+@/.test(html)) throw new Error('Platzhalter übrig in ' + mode);
  const file = path.join(OUT, 'turnstone-' + mode + '.html');
  const bytes = Buffer.byteLength(html);
  if (bytes > 850000) throw new Error(mode + ' überschreitet 850 KB');
  fs.writeFileSync(file, html);
  console.log(path.relative(OUT, file), bytes + ' Bytes');
}
