/**
 * Baut die zwei spielbaren Anzeigen für „Pablo: Beat Runner“ (de.patrickuhl.feierabendrush), je eine einzelne
 * HTML-Datei ohne Netzwerkzugriffe:
 *
 *   node playables/src/pablo/build.cjs ["C:/Users/User/Desktop/Mobile Games/2d Runner"]
 *     -> playables/pablo-strand.html        Beat-Lauf an der Strandpromenade: Springen, Doppelsprung, Rutschen
 *                                           (geführt), Noten-Motive, Magnet, Bass-Drop, Ziel-Bühne
 *        playables/pablo-welttournee.html   Welttournee: Strandpromenade → Neon-Nachtmarkt → Mondstation,
 *                                           dazwischen Bühne mit Remix-Karte (wirkt im Lauf), Bass-Schild, Drop
 *
 * Aus dem App-Projekt: Pablo-Sprites, Zonenbilder (Hintergrund, Boden, Abgründe, Hindernisse), Sammelobjekte,
 * Power-ups, Bühne, Remix-Karten, App-Symbol, Trefferzonen (src/game/artBoxes.ts), Klänge und Musik
 * (assets/audio). Braucht ffmpeg (libwebp, libmp3lame) im PATH.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const APP = process.argv[2] || 'C:/Users/User/Desktop/Mobile Games/2d Runner';
const HERE = __dirname;
const OUT_DIR = path.resolve(HERE, '..', '..');
const TMP = path.join(os.tmpdir(), 'pablo-playable');
fs.mkdirSync(TMP, { recursive: true });

const G = (p) => path.join(APP, 'assets', 'game', p);
const VARIANTS = [
  { key: 'strand', file: 'pablo-strand.html', zones: ['beach'] },
  { key: 'welttournee', file: 'pablo-welttournee.html', zones: ['beach', 'night', 'space'] },
];

/** Trefferzonen der Hindernisse aus dem Spiel (sichtbare Bildgröße, generiert von gen-index.mjs) */
function obstacleArt() {
  const src = fs.readFileSync(path.join(APP, 'src/game/artBoxes.ts'), 'utf8');
  const a = src.indexOf('OBSTACLE_ART = ') + 'OBSTACLE_ART = '.length;
  const b = src.indexOf('} as unknown as');
  return JSON.parse(src.slice(a, b + 1));
}

let cacheHits = 0;
function ff(args) { execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: ['ignore', 'ignore', 'inherit'] }); }
function tmpName(src, tag) { return path.join(TMP, path.relative(APP, src).replace(/[\\/:]/g, '_') + '.' + tag); }
function fresh(out, src) { return fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs; }

/** PNG/JPG → WebP (Alpha bleibt), Breite in Pixeln */
function webp(src, width, q = 82) {
  const out = tmpName(src, `${width}q${q}.webp`);
  if (fresh(out, src)) cacheHits++;
  else ff(['-i', src, '-vf', `scale=${width}:-1:flags=lanczos,format=rgba`, '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', '-pix_fmt', 'yuva420p', out]);
  return 'data:image/webp;base64,' + fs.readFileSync(out).toString('base64');
}
function width(src) {
  const o = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width', '-of', 'csv=p=0', src]).toString();
  return parseInt(o, 10);
}
/** Halbe Auflösung (Spielgrafiken sind 256 px/m, in der Anzeige reichen 128 px/m) */
function half(rel, q) { const src = G(rel); return webp(src, Math.round(width(src) / 2), q); }

function mp3(src, extra = [], tag = 'sfx') {
  const out = tmpName(src, tag + '.mp3');
  if (fresh(out, src)) cacheHits++;
  else ff(['-i', src, ...extra, out]);
  return 'data:audio/mpeg;base64,' + fs.readFileSync(out).toString('base64');
}

function build() {
  const ART = obstacleArt();
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8');

  const common = {
    'pablo/run': half('character/pablo/run.png'),
    'pablo/jump': half('character/pablo/jump.png'),
    'pablo/airjump': half('character/pablo/airjump.png'),
    'pablo/slide': half('character/pablo/slide.png'),
    'pablo/fastfall': half('character/pablo/fastfall.png'),
    'pablo/hit': half('character/pablo/hit.png'),
    'pablo/tired': half('character/pablo/tired.png'),
    'pablo/dance': half('character/pablo/dance.png'),
    'pablo/land': half('character/pablo/land.png'),
    note_pink: webp(G('pickups/note_pink.png'), 96),
    note_gold: webp(G('pickups/note_gold.png'), 96),
    ice_small: webp(G('pickups/ice_small.png'), 112),
    ice_big: webp(G('pickups/ice_big.png'), 128),
    bubble: webp(G('items/bubble.png'), 128),
    magnet: webp(G('items/magnet.png'), 112),
    shield: webp(G('items/shield.png'), 112),
    star: webp(G('fx/star.png'), 64),
    sparkle: webp(G('fx/sparkle.png'), 64),
    ring: webp(G('fx/ring.png'), 96),
    stage: webp(G('stage/stage.png'), 640),
    btn_jump: webp(G('hud/button_jump.png'), 180),
    btn_slide: webp(G('hud/button_slide.png'), 180),
    icon: webp(path.join(APP, 'assets/images/icon.png'), 256, 86),
  };
  const remix = {};
  for (const id of ['triple', 'notes2x', 'bassboost']) remix['remix/' + id] = webp(path.join(APP, 'assets/images/remix', id + '.png'), 240, 84);

  const zoneImgs = (id, nv) => {
    const o = {};
    o[`${id}/backdrop`] = webp(G(`zones/${id}/backdrop.png`), 1280, 72);
    o[`${id}/ground`] = half(`zones/${id}/ground.png`, 84);
    o[`${id}/pit_fill`] = half(`zones/${id}/pit_fill.png`, 84);
    o[`${id}/pit_left`] = half(`zones/${id}/pit_left.png`, 84);
    o[`${id}/pit_right`] = half(`zones/${id}/pit_right.png`, 84);
    for (const kind of ['low', 'high', 'tall', 'air']) {
      for (let v = 0; v < nv; v++) {
        const a = ART[id][kind][v];
        o[`${id}/${kind}_${v}`] = half(a.file, 84);
      }
    }
    return o;
  };
  const artFor = (zones, nv) => {
    const o = {};
    for (const id of zones) {
      o[id] = {};
      for (const kind of ['low', 'high', 'tall', 'air']) {
        o[id][kind] = ART[id][kind].slice(0, nv).map((a) => ({ cw: a.cw, ch: a.ch, frames: a.frames, x0: a.x0, y0: a.y0, x1: a.x1, y1: a.y1, k: a.k, w: a.w, h: a.h }));
      }
    }
    return o;
  };

  const A = path.join(APP, 'assets/audio');
  const sfxArgs = ['-ac', '1', '-ar', '44100', '-b:a', '64k'];
  const sounds = {};
  for (const n of ['jump', 'airJump', 'slide', 'hit', 'dropStart', 'powerup', 'battery', 'cardPick', 'stage', 'fall', 'dead', 'click', 'shieldBreak', 'smash', 'land']) {
    sounds[n] = mp3(path.join(A, n + '.wav'), sfxArgs);
  }
  for (let i = 0; i < 8; i++) sounds['note' + i] = mp3(path.join(A, `note${i}.wav`), sfxArgs);
  sounds.music = mp3(path.join(A, 'music.m4a'), ['-t', '42', '-af', 'afade=t=in:d=0.3,afade=t=out:st=40:d=2', '-ac', '2', '-b:a', '48k'], 'music42');

  for (const v of VARIANTS) {
    const imgs = { ...common, ...(v.key === 'welttournee' ? remix : {}) };
    // Welttournee: drei Zonen, je eine Bildvariante pro Hindernisart (hält die Datei klein)
    const nv = v.zones.length > 1 ? 1 : 2;
    for (const z of v.zones) Object.assign(imgs, zoneImgs(z, nv));
    const data = { variant: v.key, zones: v.zones, art: artFor(v.zones, nv), img: imgs, snd: sounds };
    const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(data));
    if (html === tpl) throw new Error('Platzhalter /*__DATA__*/ fehlt in template.html');
    const out = path.join(OUT_DIR, v.file);
    fs.writeFileSync(out, html);
    console.log(`${v.file}: ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
  }
  if (cacheHits) console.log(`(${cacheHits} Dateien aus dem Zwischenspeicher ${TMP})`);
}

build();
