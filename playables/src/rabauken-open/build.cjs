/**
 * Baut die drei spielbaren Anzeigen für „Rabauken Open“ (de.lumenfall.app), je eine einzelne HTML-Datei ohne
 * Netzwerkzugriffe:
 *
 *   node playables/src/rabauken-open/build.cjs ["D:/Claude/Down/godot"]
 *     -> playables/rabauken-open-match.html     Matchball auf dem Dorfplatz: Juna gegen Timo, wer zuerst das Spiel holt
 *        playables/rabauken-open-dosen.html     Dosen abräumen in der Eishalle: sechs Türme, neun Bälle
 *        playables/rabauken-open-spezial.html   Figurenwahl (Timo, Brunhild, Kasimir) und Spezialschlag gegen Oma Hilde
 *
 * Aus dem Spielprojekt (Godot): Figuren, Plätze und Schlagwerte (scripts/data/roster.gd, scripts/match/sim.gd,
 * proj.gd), Kulissen, Porträts, Titelmotiv, Logo, App-Symbol, Schrift Nunito und die Klänge (assets/sfx).
 * Braucht ffmpeg (libwebp, libmp3lame) und Python mit fontTools + brotli im PATH.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const GAME = (require.main === module && process.argv[2]) || process.env.RABAUKEN_GAME || 'D:/Claude/Down/godot';
const HERE = __dirname;
const OUT_DIR = path.resolve(HERE, '..', '..');
const REPO = path.resolve(OUT_DIR, '..');
const TMP = path.join(os.tmpdir(), 'rabauken-open-playable');
fs.mkdirSync(TMP, { recursive: true });

const SIM_BASE = { server: 1, assist: true, safeServe: true, noAiSpecial: true, specialSure: true, serveDelay: 0.75, autoSpeed: 1.0 };
const VARIANTS = [
  {
    key: 'match', file: 'rabauken-open-match.html', title: 'Rabauken Open – Matchball (spielbare Anzeige)',
    music: 'A', seed: 4101, intro: 1.2, focus: 0.2, backdrop: 'dorf', bounce: 'hard', faces: ['juna', 'timo'],
    sim: Object.assign({}, SIM_BASE, { mode: 'match', court: 'dorf', player: 'juna', opp: 'timo', diff: 0.25, startPoints: [1, 1], humanWindow: 0.5, humanErr: 0.6, meterStart: 0.2, meterGain: 2.4, special: true }),
  },
  {
    key: 'dosen', file: 'rabauken-open-dosen.html', title: 'Rabauken Open – Dosen abräumen (spielbare Anzeige)',
    music: 'B', seed: 7302, intro: 1.25, focus: 0.2, backdrop: 'eis', bounce: 'ice', faces: [],
    sim: Object.assign({}, SIM_BASE, { mode: 'cans', court: 'eis', player: 'juna', opp: 'timo', balls: 9, humanWindow: 0.6, humanErr: 0.22, firstFeed: 0.45, feedGap: 0.55, feedSpeed: 11.5, canRadius: 0.85, courtFix: { accel: 40 }, special: false }),
  },
  {
    key: 'spezial', file: 'rabauken-open-spezial.html', title: 'Rabauken Open – Spezialschlag (spielbare Anzeige)',
    music: 'C', seed: 9203, intro: 1.2, focus: 0.2, backdrop: 'wiese', bounce: 'grass', faces: ['timo', 'brunhild', 'kasimir', 'hilde'],
    picks: ['timo', 'brunhild', 'kasimir'], autoPick: 1,
    sim: Object.assign({}, SIM_BASE, { mode: 'match', court: 'wiese', player: 'timo', opp: 'hilde', diff: 0.3, startPoints: [2, 2], humanWindow: 0.5, humanErr: 0.6, meterStart: 1, meterFloor: 0.8, meterGain: 2.0, courtFix: { jitter: 0.3 }, special: true }),
  },
];

/** Klänge je Variante: Name in der Anzeige -> Dateien aus assets/sfx (ohne _N.ogg) */
const SFX_COMMON = {
  hit_hard: ['hit_hard_1', 'hit_hard_2'], hit_soft: ['hit_soft_1', 'hit_soft_2'], hit_slice: ['hit_slice_1'],
  smash: ['smash_1'], whoosh: ['whoosh_1'], toss: ['toss_1'], perfect: ['perfect_1'], cheer: ['cheer_1', 'cheer_2'],
  win: ['win_1'], lose: ['lose_1'], out: ['out_1'], ui_tap: ['ui_tap_1'],
};
const SFX_MATCH = { serve: ['serve_1'], net: ['net_1'], point_win: ['point_win_1'], point_lose: ['point_lose_1'], aww: ['aww_1'], special_ready: ['special_ready_1'], special_fire: ['special_fire_1'] };
const SFX_CANS = { can: ['can_1', 'can_2'], net: ['net_1'] };
const SFX_GAIN = {
  hit_hard: 1, hit_soft: 0.95, hit_slice: 0.9, smash: 1, serve: 1, whoosh: 0.5, toss: 0.5, perfect: 0.55, cheer: 0.5,
  win: 0.75, lose: 0.65, out: 0.6, ui_tap: 0.6, net: 0.8, point_win: 0.55, point_lose: 0.5, aww: 0.5,
  special_ready: 0.6, special_fire: 0.85, can: 0.95, bounce: 0.7,
};
/** Bildausschnitte der runden Porträts wie in scripts/match/match_screen.gd */
const FACE = { brunhild: [113, 0, 212], juna: [98, 0, 238] };
const FACE_DEFAULT = [76, 0, 264];

let cacheHits = 0;
function ff(args) { execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: ['ignore', 'ignore', 'inherit'] }); }
function tmpName(src, tag) { return path.join(TMP, path.relative(GAME, src).replace(/[\\/:]/g, '_') + '.' + tag); }
function fresh(out, src) { return fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs; }
const A = (p) => path.join(GAME, 'assets', p);

/** PNG → WebP (Alpha bleibt); filter = ffmpeg-Filter vor der Kodierung */
function webp(src, filter, q, tag) {
  const out = tmpName(src, tag + '.webp');
  if (fresh(out, src)) cacheHits++;
  else ff(['-i', src, '-vf', filter + ',format=rgba', '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(q), '-compression_level', '6', out]);
  return 'data:image/webp;base64,' + fs.readFileSync(out).toString('base64');
}

/** OGG → Mono-MP3: Stille am Anfang weg, Spitze auf -1,5 dB */
function mp3(name) {
  const src = A('sfx/' + name + '.ogg');
  const out = tmpName(src, 'v2.mp3');
  if (fresh(out, src)) cacheHits++;
  else {
    const trim = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.004';
    const probe = String(spawnSync('ffmpeg', ['-v', 'info', '-i', src, '-af', trim + ',volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr);
    const m = /max_volume:\s*(-?[\d.]+) dB/.exec(probe);
    const gain = m ? Math.min(12, -1.5 - parseFloat(m[1])) : 0;
    ff(['-i', src, '-af', `${trim},volume=${gain.toFixed(2)}dB,afade=t=in:d=0.003`, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', out]);
  }
  return 'data:audio/mpeg;base64,' + fs.readFileSync(out).toString('base64');
}

/** Nunito 900, nur die benötigten Zeichen, als WOFF2 */
function font() {
  const src = A('fonts/Nunito.ttf');
  const out = tmpName(src, '900.woff2');
  if (fresh(out, src)) cacheHits++;
  else {
    const inst = tmpName(src, '900.ttf');
    execFileSync('python', ['-m', 'fontTools.varLib.instancer', src, 'wght=900', '-o', inst], { stdio: ['ignore', 'ignore', 'inherit'] });
    execFileSync('python', ['-m', 'fontTools.subset', inst, '--unicodes=U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018-201E,U+2026,U+00B7', '--layout-features=kern', '--flavor=woff2', '--output-file=' + out], { stdio: ['ignore', 'ignore', 'inherit'] });
  }
  return 'data:font/woff2;base64,' + fs.readFileSync(out).toString('base64');
}

// ---------------------------------------------------------------- Daten aus dem Spiel
function gdBlock(src, name) {
  const at = src.indexOf('const ' + name);
  if (at < 0) throw new Error('Konstante fehlt: ' + name);
  const eq = src.indexOf('=', at);
  const open = src.slice(eq).search(/[[{]/) + eq;
  let depth = 0, i = open;
  for (; i < src.length; i++) { const c = src[i]; if (c === '[' || c === '{') depth++; else if (c === ']' || c === '}') { depth--; if (depth === 0) break; } }
  const body = src.slice(open, i + 1).replace(/^\s*#.*$/gm, '').replace(/,(\s*[\]}])/g, '$1');
  return JSON.parse(body);
}
function gdNum(src, name) { const m = new RegExp('const ' + name + '\\s*:?=\\s*(-?[\\d.]+(?:\\s*/\\s*[\\d.]+)?)').exec(src); if (!m) throw new Error('Zahl fehlt: ' + name); return Function('return ' + m[1])(); }

function gameData() {
  const roster = fs.readFileSync(path.join(GAME, 'scripts/data/roster.gd'), 'utf8');
  const sim = fs.readFileSync(path.join(GAME, 'scripts/match/sim.gd'), 'utf8');
  const proj = fs.readFileSync(path.join(GAME, 'scripts/match/proj.gd'), 'utf8');
  const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
  const K = {};
  for (const n of ['HALF_W', 'HALF_L', 'SERVICE', 'NET_H', 'G', 'TOSS_APEX', 'WINDOW', 'HUMAN_WINDOW']) K[n] = gdNum(sim, n);
  K.Q_SPEED = gdBlock(sim, 'Q_SPEED'); K.Q_ERR = gdBlock(sim, 'Q_ERR');
  const PROJ = {};
  for (const n of ['F', 'CAM_Y', 'CAM_H', 'HORIZON', 'Z_SCALE']) PROJ[n] = gdNum(proj, n);
  return { K, SHOTS: gdBlock(sim, 'SHOTS'), PROJ, CHARS: byId(gdBlock(roster, 'CHARS')), COURTS: byId(gdBlock(roster, 'COURTS')) };
}

function build() {
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8');
  const js = ['sim', 'bot', 'art', 'view', 'audio', 'main'].map((n) => fs.readFileSync(path.join(HERE, 'js', n + '.js'), 'utf8')).join('\n');
  const DATA = gameData();
  const fontUri = font();
  const icon = webp(A('icons/juna.png'), 'scale=132:132:flags=lanczos', 86, 'icon132');
  const logo = webp(A('img/title.png'), 'scale=460:-1:flags=lanczos', 84, 'logo460');
  const hero = webp(A('img/home.png'), 'crop=1254:1000:0:254,scale=520:-1:flags=lanczos', 74, 'hero520');

  // App-Symbol für die Configs (PNG, 256 px)
  const iconPng = path.join(REPO, 'images', 'icons', 'rabauken-open.png');
  if (!fresh(iconPng, A('icons/juna.png'))) ff(['-i', A('icons/juna.png'), '-vf', 'scale=256:256:flags=lanczos', '-frames:v', '1', iconPng]);

  for (const v of VARIANTS) {
    const img = { backdrop: webp(A(`img/courts/${v.backdrop}.png`), 'scale=864:-1:flags=lanczos', 76, 'bg864') };
    for (const id of v.faces) {
      const r = FACE[id] || FACE_DEFAULT;
      img['face_' + id] = webp(A(`img/chars/${id}.png`), `crop=${r[2]}:${r[2]}:${r[0]}:${r[1]},scale=112:112:flags=lanczos`, 84, 'face112');
    }
    for (const id of v.picks || []) img['card_' + id] = webp(A(`img/chars/${id}.png`), 'scale=300:300:flags=lanczos', 82, 'card300');
    const names = Object.assign({}, SFX_COMMON, v.sim.mode === 'cans' ? SFX_CANS : SFX_MATCH, { bounce: [`bounce_${v.bounce}_1`, `bounce_${v.bounce}_2`] });
    const sfx = {};
    for (const k in names) sfx[k] = names[k].map(mp3);
    const assets = { img, sfx, sfxGain: SFX_GAIN };
    const variant = { key: v.key, music: v.music, seed: v.seed, intro: v.intro, focus: v.focus, sim: v.sim, picks: v.picks || null, autoPick: v.autoPick || 0 };
    const chars = {};
    for (const id of new Set([v.sim.player, v.sim.opp, ...(v.picks || [])])) chars[id] = DATA.CHARS[id];
    const data = { K: DATA.K, SHOTS: DATA.SHOTS, PROJ: DATA.PROJ, CHARS: chars, COURTS: { [v.sim.court]: DATA.COURTS[v.sim.court] } };
    const script = `const VARIANT=${JSON.stringify(variant)};\nconst DATA=${JSON.stringify(data)};\nconst ASSETS=${JSON.stringify(assets)};\n${js}`;
    const html = tpl
      .replace('__TITLE__', () => v.title)
      .replace('__FONT__', () => fontUri)
      .replace('__ICON__', () => icon)
      .replace('__LOGO__', () => logo)
      .replace('__HERO__', () => hero)
      .replace('/*__SCRIPT__*/', () => script);
    if (/__[A-Z]+__/.test(html.replace(/[A-Za-z0-9+/=]{200,}/g, ''))) throw new Error('Platzhalter übrig in ' + v.file);
    fs.writeFileSync(path.join(OUT_DIR, v.file), html);
    console.log(`${v.file}  ${(html.length / 1024).toFixed(0)} KB`);
  }
  console.log(`Zwischenspeicher: ${cacheHits} Treffer (${TMP})`);
}

if (require.main === module) build();
module.exports = { VARIANTS, gameData, GAME, A, TMP, webp, mp3, font, SFX_GAIN, gdNum };
