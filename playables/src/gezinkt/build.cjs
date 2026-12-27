/**
 * Baut die drei spielbaren Anzeigen für „Gezinkt“ (com.patrickuhl.luckycatch), je eine HTML-Datei ohne Netzwerkzugriffe:
 *
 *   node playables/src/gezinkt/build.cjs
 *     -> playables/gezinkt-aermel.html          Fuchs: die richtige Karte gegen die im Ärmel tauschen
 *        playables/gezinkt-marken.html          Hexe: Rückseiten lesen, mitgehen oder aussteigen
 *        playables/gezinkt-falschspieler.html   Tisch: Wer hat im Dunkeln eine Karte getauscht?
 *
 * Bilder, Klänge und Schriften liegen fertig in assets/ (siehe prepare_assets.py).
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const HERE = __dirname, OUT = path.resolve(HERE, '..', '..'), LIMIT_KB = 1000;
const read = (n) => fs.readFileSync(path.join(HERE, n), 'utf8').replace(/\r\n/g, '\n');
const uri = (n, type) => `data:${type};base64,` + fs.readFileSync(path.join(HERE, 'assets', n)).toString('base64');
const webp = (names) => Object.fromEntries(names.map((n) => [n, uri(n + '.webp', 'image/webp')]));
const mp3 = (names) => Object.fromEntries(names.map((n) => [n, uri(`sfx/${n}.mp3`, 'audio/mpeg')]));

const head = fs.readFileSync(path.resolve(HERE, '..', 'pocket-planet-common', 'kit-head.html'), 'utf8').replace(/\r\n/g, '\n');
const END = '<!-- /wm-embed -->', embed = head.slice(head.indexOf('<!-- wm-embed -->'), head.indexOf(END) + END.length);
if (!embed.startsWith('<!-- wm-embed -->')) throw new Error('Block wm-embed fehlt in pocket-planet-common/kit-head.html');

const IMG = ['back', 'tavern', 'hero', 'icon'];
const DUEL = ['card_deal', 'card_flip', 'board_three', 'raise', 'call', 'fold', 'showdown', 'hand_win', 'hand_lose', 'candle_burn', 'candle_out', 'trick_use', 'praise', 'praise_big', 'duel_win', 'run_lost', 'ui_tap'];
const ADS = [
  { ad: 'aermel', duel: true, img: ['fox', 'fox_tell', 'cuff'], snd: DUEL },
  { ad: 'marken', duel: true, img: ['witch', 'witch_tell', 'ring'], snd: DUEL.concat('tell_2') },
  { ad: 'falschspieler', img: ['raven', 'tailor', 'minstrel', 'magpie', 'magpie_tell', 'wolf', 'wolf_tell', 'owl', 'owl_tell'],
    snd: ['card_deal', 'card_flip', 'trick_use', 'candle_out', 'candle_burn', 'caught', 'stamp', 'hand_win', 'hand_lose', 'praise_big', 'duel_win', 'run_lost', 'ui_tap'] },
];
let failed = false;
for (const v of ADS) {
  const data = { ad: v.ad, img: webp(IMG.concat(v.img)), snd: { ...mp3(v.snd), music: uri('music.mp3', 'audio/mpeg') },
    font: { fraunces: uri('fraunces.woff2', 'font/woff2'), outfit: uri('outfit.woff2', 'font/woff2') } };
  const parts = {
    '<!--__WM_EMBED__-->': embed, '/*__CSS__*/': read('style.css'), '/*__RULES__*/': read('rules.js'), '/*__TEXTS__*/': read('texts.js'),
    '/*__ENGINE__*/': read('engine.js').replace('/*__DATA__*/null', () => JSON.stringify(data)),
    '/*__AD__*/': (v.duel ? read('duel.js') : '') + read(`ad-${v.ad}.js`),
  };
  let html = read('shell.html');
  for (const [mark, text] of Object.entries(parts)) {
    if (!html.includes(mark)) throw new Error('Platzhalter fehlt: ' + mark);
    html = html.replace(mark, () => text);
  }
  if (html.includes('__DATA__')) throw new Error('Platzhalter __DATA__ wurde nicht ersetzt');
  const kb = Buffer.byteLength(html) / 1024;
  fs.writeFileSync(path.join(OUT, `gezinkt-${v.ad}.html`), html);
  console.log(`gezinkt-${v.ad}.html: ${kb.toFixed(0)} KB`);
  if (kb > LIMIT_KB) { console.error(`  zu groß (über ${LIMIT_KB} KB)`); failed = true; }
}
if (failed) process.exit(1);
