/**
 * Baut die drei spielbaren Anzeigen für „Tile Reef – Stromauf Poker“ (de.patrickuhl.tiefseetempel), je eine einzelne
 * HTML-Datei ohne Netzwerkzugriffe:
 *
 *   node playables/src/stromauf/build.cjs ["D:/Claude/Tiefsee Tempel"]
 *     -> playables/stromauf-volldampf.html   die Spielschleife in drei Kurven: zwei Karten mitnehmen, drei spielen
 *        playables/stromauf-werft.html       drei Werften: Bauteil wählen, Bonus-Kette zünden
 *        playables/stromauf-blatt.html       „Welche Karte fehlt?“ in vier Runden bis zum Royal Flush
 *
 * Aus dem Spielprojekt (godot/): Flussbild, Dampfer-Ebenen, Bauteile, Werft, App-Symbol, Klänge und Musik.
 * Die Schriften liegen als Teilmengen unter fonts/ (siehe README). Braucht ffmpeg (libwebp, libmp3lame) im PATH.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const APP = process.argv[2] || 'D:/Claude/Tiefsee Tempel';
const HERE = __dirname;
const OUT_DIR = path.resolve(HERE, '..', '..');
const TMP = path.join(os.tmpdir(), 'stromauf-playable');
const LIMIT_KB = 1000;
fs.mkdirSync(TMP, { recursive: true });

const ART = (name) => path.join(APP, 'godot', 'art', name);
const AUDIO = (name) => path.join(APP, 'godot', 'audio', name);

let cacheHits = 0;
function ff(args) { execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: ['ignore', 'ignore', 'inherit'] }); }
function tmpName(src, tag) { return path.join(TMP, path.basename(src) + '.' + tag); }
function fresh(out, src) { return fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs; }

/** PNG → WebP (Alpha bleibt). filter: ffmpeg-Filter vor der Umwandlung, z. B. Zuschnitt oder Breite. */
function webp(src, q = 84, filter = '') {
  const out = tmpName(src, `${filter.replace(/[^a-z0-9]/gi, '')}q${q}.webp`);
  if (fresh(out, src)) cacheHits++;
  else ff(['-i', src, '-vf', (filter ? filter + ',' : '') + 'format=rgba', '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', '-pix_fmt', 'yuva420p', out]);
  return 'data:image/webp;base64,' + fs.readFileSync(out).toString('base64');
}
function mp3(src, extra, tag) {
  const out = tmpName(src, tag + '.mp3');
  if (fresh(out, src)) cacheHits++;
  else ff(['-i', src, ...extra, out]);
  return 'data:audio/mpeg;base64,' + fs.readFileSync(out).toString('base64');
}
function woff2(name) { return 'data:font/woff2;base64,' + fs.readFileSync(path.join(HERE, 'fonts', name + '.woff2')).toString('base64'); }

function build() {
  const read = (name) => fs.readFileSync(path.join(HERE, name), 'utf8');
  const shell = read('shell.html'), css = read('style.css'), engine = read('engine.js');
  const head = fs.readFileSync(path.resolve(HERE, '..', 'pocket-planet-common', 'kit-head.html'), 'utf8');
  const embed = head.slice(head.indexOf('<!-- wm-embed -->'), head.indexOf('<!-- /wm-embed -->') + '<!-- /wm-embed -->'.length);
  if (!embed.startsWith('<!-- wm-embed -->')) throw new Error('Block wm-embed fehlt in pocket-planet-common/kit-head.html');

  const img = {
    back: webp(ART('river-back.png'), 80, 'scale=1200:-1:flags=lanczos'),
    hull: webp(ART('steamer.png'), 88),
    wake: webp(ART('steamer-wake.png'), 84),
    wheel: webp(ART('steamer-wheel.png'), 88),
    arch: webp(ART('steamer-arch.png'), 88),
    smoke: webp(ART('steamer-smoke.png'), 84),
    icon: webp(ART('icon.png'), 86, 'scale=256:-1:flags=lanczos'),
  };
  // Die Effekte des Spiels sind leise ausgesteuert (Spitze um -17 dB); in der Anzeige stehen sie neben Musik und Synthesizer.
  const sfx = ['-af', 'volume=12dB', '-ac', '1', '-ar', '44100', '-b:a', '64k'];
  const snd = {};
  for (const n of ['card', 'tap', 'sail', 'dock', 'win', 'damage']) snd[n] = mp3(AUDIO(n + '.ogg'), sfx, 'sfx12');
  // Musik des Spiels (Stride Piano Rainy Night, Pixabay): die ersten 36 Sekunden als Schleife, ein- und ausgeblendet.
  snd.music = mp3(AUDIO('stride_piano.mp3'), ['-t', '36', '-af', 'afade=t=in:d=0.25,afade=t=out:st=34:d=2', '-ac', '1', '-ar', '32000', '-b:a', '48k'], 'music36b');
  const font = { fraunces: woff2('fraunces'), outfit: woff2('outfit') };

  const VARIANTS = [
    { ad: 'volldampf', extra: {} },
    { ad: 'werft', extra: {
      fit: webp(ART('steamer-parts.png'), 86),
      parts: webp(ART('parts.png'), 84),
      yard: webp(ART('shipyard.png'), 78, 'crop=920:640:430:230'),
    } },
    { ad: 'blatt', extra: {} },
  ];
  let failed = false;
  for (const v of VARIANTS) {
    const data = { ad: v.ad, img: { ...img, ...v.extra }, snd, font };
    const parts = {
      '<!--__WM_EMBED__-->': embed,
      '/*__CSS__*/': css,
      '/*__ENGINE__*/': engine.replace('/*__DATA__*/null', () => JSON.stringify(data)),
      '/*__AD__*/': read(`ad-${v.ad}.js`),
    };
    let html = shell;
    for (const [mark, text] of Object.entries(parts)) {
      if (!html.includes(mark)) throw new Error('Platzhalter fehlt: ' + mark);
      html = html.replace(mark, () => text);
    }
    if (html.includes('/*__DATA__*/null')) throw new Error('Platzhalter /*__DATA__*/ wurde nicht ersetzt');
    const kb = Buffer.byteLength(html) / 1024;
    fs.writeFileSync(path.join(OUT_DIR, `stromauf-${v.ad}.html`), html);
    console.log(`stromauf-${v.ad}.html: ${kb.toFixed(0)} KB`);
    if (kb > LIMIT_KB) { console.error(`  zu groß (über ${LIMIT_KB} KB)`); failed = true; }
  }
  if (cacheHits) console.log(`(${cacheHits} Dateien aus dem Zwischenspeicher ${TMP})`);
  if (failed) process.exit(1);
}

build();
