#!/usr/bin/env node
/**
 * Baut die drei spielbaren Ludo-Pop-Anzeigen als je eine einzige HTML-Datei (keine externen Requests):
 *
 *   node playables/src/ludo-pop/build.cjs --app "C:/Users/User/Desktop/Mobile Games/Ludo/game"
 *     -> playables/ludo-pop-klassisch.html, ludo-pop-turbo.html, ludo-pop-jahrmarkt.html
 *
 * Eingebettet werden aus dem Godot-Projekt (--app):
 *  - Figuren (rot/blau: idle, happy, scared, sleep), Würfelseiten, Jahrmarkt-Symbole, Bretttextur,
 *    Hintergrund, Logo und App-Symbol aus assets/art (GPT-Bilder) – als WebP verkleinert
 *  - Soundeffekte aus assets/sfx: bevorzugt ElevenLabs-Dateien (.ogg/.mp3), sonst die Platzhalter (.wav),
 *    wie autoload/Sfx.gd – Spitze auf −4 dBFS, MP3 96 kbit/s mono
 *  - Musik: Radiosender „Hop FM“ (assets/radio/hop_fm.mp3, Pixabay) als nahtlose 32-s-Schleife, −18 LUFS, 64 kbit/s mono
 *  - Schriften Lilita One und Nunito, auf Latin-1 + Satzzeichen reduziert (WOFF2)
 *  - engine.js (Regeln + Bot, aus Rules.gd/Bot.gd portiert; von test.cjs geprüft)
 *
 * Benötigt ffmpeg (libmp3lame) und Python mit Pillow, fontTools + brotli im PATH.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const HERE = __dirname;
const argv = process.argv.slice(2);
const appIdx = argv.indexOf('--app');
const APP = path.resolve(appIdx >= 0 ? argv[appIdx + 1] : process.env.LUDO_APP || 'C:/Users/User/Desktop/Mobile Games/Ludo/game');
const outIdx = argv.indexOf('--out');
const OUT_DIR = path.resolve(outIdx >= 0 ? argv[outIdx + 1] : path.join(HERE, '..', '..'));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ludo-pop-playable-'));
const ART = path.join(APP, 'assets', 'art');

const MODES = [
  { key: 'classic', file: 'ludo-pop-klassisch.html', titleEn: 'Classic', theme: 'wood',
    colors: { bg0: '#C98B55', bg1: '#8E5A33', board: '#F4DDB5', field: '#FFF8EC', line: '#7A4A28' }, accent: '#E8504A' },
  { key: 'turbo', file: 'ludo-pop-turbo.html', titleEn: 'Turbo Hoppers', theme: 'candy',
    colors: { bg0: '#FFB3D1', bg1: '#9EE6D4', board: '#FFF1F6', field: '#FFFFFF', line: '#D0638F' }, accent: '#FF9F43' },
  { key: 'fair', file: 'ludo-pop-jahrmarkt.html', titleEn: 'Fairground', theme: 'jungle',
    colors: { bg0: '#2F8F5B', bg1: '#9BD36A', board: '#EFE5C2', field: '#FFFDF2', line: '#4E7A3A' }, accent: '#3BB3B0' },
];

const SOUNDS = ['dice_shake', 'dice_roll', 'dice_land', 'six', 'hop_1', 'hop_2', 'hop_3', 'step', 'capture', 'fly_home',
  'goal', 'win', 'turn', 'button', 'nope', 'carousel', 'slide', 'balloon', 'swirl', 'tent'];

const SUBSET_UNICODES = 'U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+201E,U+2022,U+2026,U+2713';

function run(cmd, args) {
  return execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
}
function runErr(cmd, args) {
  try { execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }); return ''; } catch (e) { return String(e.stderr || ''); }
}
const b64 = (f) => fs.readFileSync(f).toString('base64');

/** Alle Bilder in einem Python-Aufruf verkleinern (Pillow, WebP mit Alpha). */
function encodeImages() {
  const jobs = [];
  const add = (key, rel, w, h, q) => jobs.push({ key, src: path.join(ART, rel), dst: path.join(TMP, key + '.webp'), w, h, q });
  for (const c of ['red', 'blue']) for (const f of ['idle', 'happy', 'scared', 'sleep']) add(`p_${c}_${f}`, `pieces/${c}_${f}.png`, 168, 168, 86);
  for (let i = 1; i <= 6; i++) add('d' + i, `dice/face_${i}.png`, 144, 144, 86);
  for (const k of ['carousel', 'slide', 'tent', 'balloon', 'swirl']) add('f_' + k, `fields/${k}.png`, 112, 112, 86);
  for (const m of MODES) {
    add('board_' + m.theme, `boards/board_${m.theme}.png`, 512, 512, 78);
    add('bg_' + m.theme, `backgrounds/bg_${m.theme}.png`, 540, 960, 74);
  }
  add('logo', 'ui/logo.png', 360, 180, 86);
  add('icon', 'ui/app_icon.png', 168, 168, 86);
  const spec = path.join(TMP, 'jobs.json');
  fs.writeFileSync(spec, JSON.stringify(jobs));
  const py = [
    'import json,sys',
    'from PIL import Image',
    'for j in json.load(open(sys.argv[1])):',
    '    im=Image.open(j["src"]).convert("RGBA")',
    '    im.thumbnail((j["w"],j["h"]),Image.LANCZOS)',
    '    im.save(j["dst"],"WEBP",quality=j["q"],method=6)',
  ].join('\n');
  run('python', ['-c', py, spec]);
  const out = {};
  for (const j of jobs) out[j.key] = 'data:image/webp;base64,' + b64(j.dst);
  return out;
}

function encodeSound(name) {
  let src = null;
  for (const ext of ['.ogg', '.mp3', '.wav']) {
    const f = path.join(APP, 'assets', 'sfx', name + ext);
    if (fs.existsSync(f)) { src = f; break; }
  }
  if (!src) throw new Error('Soundeffekt fehlt: ' + name);
  const info = runErr('ffmpeg', ['-hide_banner', '-i', src, '-af', 'volumedetect', '-f', 'null', '-']);
  const mx = /max_volume:\s*(-?[\d.]+) dB/.exec(info);
  const gain = mx ? (-4 - parseFloat(mx[1])) : 0;
  const dst = path.join(TMP, name + '.mp3');
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-af', `volume=${gain.toFixed(2)}dB`, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', dst]);
  return { data: b64(dst), src: path.basename(src) };
}

/** Nahtlose Schleife: S = Ausschnitt [start, start+L+X]; Ergebnis = S[X..L] + Überblendung(S[L..L+X] -> S[0..X]). */
function encodeMusic() {
  const src = path.join(APP, 'assets', 'radio', 'hop_fm.mp3');
  const start = 6, L = 32, X = 2;
  const seg = path.join(TMP, 'seg.wav');
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(start), '-t', String(L + X), '-i', src, '-ac', '1', '-ar', '44100', seg]);
  const loop = path.join(TMP, 'loop.wav');
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', seg, '-filter_complex',
    `[0:a]asplit[s1][s2];[s1]atrim=${X}:${L + X},asetpts=PTS-STARTPTS[a];[s2]atrim=0:${X},asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=${X}:c1=tri:c2=tri,loudnorm=I=-18:TP=-2:LRA=11[o]`,
    '-map', '[o]', '-ar', '44100', loop]);
  const dst = path.join(TMP, 'music.mp3');
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', loop, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', dst]);
  return b64(dst);
}

function subsetFont(rel, name) {
  const src = path.join(APP, 'assets', 'fonts', rel);
  const dst = path.join(TMP, name + '.woff2');
  run('python', ['-m', 'fontTools.subset', src, '--unicodes=' + SUBSET_UNICODES, '--flavor=woff2', '--layout-features=kern,liga,calt', '--output-file=' + dst]);
  return b64(dst);
}

function fill(t, key, value) {
  const marker = '__' + key + '__';
  if (!t.includes(marker)) throw new Error('Platzhalter fehlt: ' + marker);
  return t.split(marker).join(value);
}

function main() {
  const template = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8');
  const engine = fs.readFileSync(path.join(HERE, 'engine.js'), 'utf8');
  console.log('Bilder …');
  const img = encodeImages();
  console.log('Klänge …');
  const sounds = {}, used = [];
  for (const n of SOUNDS) { const s = encodeSound(n); sounds[n] = s.data; used.push(s.src); }
  console.log('  Quellen: ' + used.join(', '));
  console.log('Musik …');
  const music = encodeMusic();
  console.log('Schriften …');
  const fonts = `@font-face{font-family:'Lilita One';src:url(data:font/woff2;base64,${subsetFont('display/LilitaOne-Regular.ttf', 'lilita')}) format('woff2');font-weight:400;font-display:block}
@font-face{font-family:'Nunito';src:url(data:font/woff2;base64,${subsetFont('Nunito-Variable.ttf', 'nunito')}) format('woff2');font-weight:200 1000;font-display:block}`;

  for (const m of MODES) {
    const assets = {
      pieces: {
        red: { idle: img.p_red_idle, happy: img.p_red_happy, scared: img.p_red_scared, sleep: img.p_red_sleep },
        blue: { idle: img.p_blue_idle, happy: img.p_blue_happy, scared: img.p_blue_scared, sleep: img.p_blue_sleep },
      },
      dice: [1, 2, 3, 4, 5, 6].map((i) => img['d' + i]),
      fields: m.key === 'fair' ? { carousel: img.f_carousel, slide: img.f_slide, tent: img.f_tent, balloon: img.f_balloon, swirl: img.f_swirl } : {},
      board: img['board_' + m.theme],
      bg: img['bg_' + m.theme],
      logo: img.logo,
      icon: img.icon,
    };
    const snd = {};
    for (const n of SOUNDS) {
      if (m.key !== 'fair' && ['carousel', 'slide', 'balloon', 'swirl', 'tent'].includes(n)) continue;
      snd[n] = sounds[n];
    }
    let html = template;
    html = fill(html, 'FONTS', fonts);
    html = fill(html, 'ENGINE', engine);
    html = fill(html, 'MODE', m.key);
    html = fill(html, 'ASSETS', JSON.stringify(assets));
    html = fill(html, 'SOUNDS', JSON.stringify(snd));
    html = fill(html, 'MUSIC', music);
    html = fill(html, 'THEME', JSON.stringify({ board: m.colors.board, field: m.colors.field, line: m.colors.line }));
    html = fill(html, 'THEME_COLOR', m.colors.bg0);
    html = fill(html, 'ACCENT', m.accent);
    html = fill(html, 'LINE', m.colors.line);
    html = fill(html, 'BG0', m.colors.bg0);
    html = fill(html, 'BG1', m.colors.bg1);
    html = fill(html, 'TITLE_EN', m.titleEn);
    const out = path.join(OUT_DIR, m.file);
    fs.writeFileSync(out, html);
    console.log(`${m.file}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
  }
  fs.rmSync(TMP, { recursive: true, force: true });
}

main();
