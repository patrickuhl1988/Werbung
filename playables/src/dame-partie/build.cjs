#!/usr/bin/env node
/**
 * Baut die spielbare Anzeige „Dame Meister · Partie“ (ganze Partie gegen den Computer) als eine HTML-Datei
 * ohne externe Requests.
 *
 *   node playables/src/dame-partie/build.cjs playables/dame-partie.html --app D:/Claude/Dame-ui
 *
 * Eingebettet werden:
 *  - engine.ts mit den Original-Dateien der App (lib/game/rules.ts, lib/game/ai.ts), mit esbuild gebündelt
 *  - die Klänge aus sounds/ (Herkunft: README) und der Musik-Loop music.mp3 („Velvet Checkers“ aus dem Dame-Radio)
 *  - Fraunces Bold, DM Sans Regular/Medium aus <app>/assets/fonts (Latin-1, WOFF2)
 *  - Steine, Holz und Bot-Bild aus <app>/assets/images/landing, App-Symbol aus images/icons/dame-meister.png
 *
 * Benötigt: esbuild (D:/Claude/Werbemodul/node_modules oder lokal), sharp (D:/Claude/Dame/node_modules oder
 * lokal) und Python mit fontTools + brotli.
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');

function arg(name) { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; }
function load(ids) { for (const id of ids) { try { return require(id); } catch { /* weiter */ } } throw new Error('Nicht gefunden: ' + ids[0]); }

const APP = path.resolve(arg('--app') || process.env.DAME_APP || 'D:/Claude/Dame-ui');

function bundleEngine(app = APP) {
  const esbuild = load(['esbuild', 'D:/Claude/Werbemodul/node_modules/esbuild']);
  return esbuild.buildSync({
    entryPoints: [path.join(HERE, 'engine.ts')], bundle: true, write: false, minify: true, format: 'iife',
    globalName: 'DameEngine', target: ['es2018'], platform: 'browser', legalComments: 'none', alias: { '@app': app },
  }).outputFiles[0].text;
}
module.exports = { bundleEngine };

/** Klang-Name in der Anzeige -> Datei in sounds/. */
const SOUNDS = ['select', 'move', 'move2', 'capture', 'combo', 'promote', 'invalid', 'button', 'hint', 'win', 'lose'];
const TEXT = 'U+0020-007E,U+00A0-00FF,U+0152,U+0153,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+201E,U+2022,U+2026,U+00B7,U+2192,U+2713';

function b64(file) { return fs.readFileSync(file).toString('base64'); }

function subsetFont(file, tmp) {
  const out = path.join(tmp, path.basename(file, '.ttf') + '.woff2');
  execFileSync('python', ['-m', 'fontTools.subset', path.join(APP, 'assets/fonts', file), '--unicodes=' + TEXT, '--flavor=woff2',
    '--output-file=' + out, '--layout-features=kern,liga,lnum,tnum', '--no-hinting', '--desubroutinize'], { windowsHide: true });
  return b64(out);
}

async function webp(file, width, quality) {
  const sharp = load(['sharp', 'D:/Claude/Dame/node_modules/sharp']);
  const data = await sharp(file).resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();
  return 'data:image/webp;base64,' + data.toString('base64');
}

async function main() {
  const outArg = process.argv.slice(2).find((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--app');
  const OUT = path.resolve(outArg || path.join(REPO, 'playables', 'dame-partie.html'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dame-partie-'));
  const engine = bundleEngine();
  const sounds = {};
  for (const name of SOUNDS) sounds[name] = b64(path.join(HERE, 'sounds', name + '.mp3'));
  const L = (f) => path.join(APP, 'assets/images/landing', f);
  const tokens = {
    FRAUNCES: subsetFont('Fraunces72pt-Bold.ttf', tmp),
    DMSANS: subsetFont('DMSans-Regular.ttf', tmp),
    DMSANSM: subsetFont('DMSans-Medium.ttf', tmp),
    IVORY: await webp(L('piece-ivory.webp'), 144, 84),
    CHARCOAL: await webp(L('piece-charcoal.webp'), 144, 84),
    WOOD: await webp(L('wood-grain.webp'), 512, 72),
    ROBOT: await webp(L('retro-robot.webp'), 96, 80),
    ICON: await webp(path.join(REPO, 'images/icons/dame-meister.png'), 192, 86),
    SOUNDS: JSON.stringify(sounds),
    MUSIC: b64(path.join(HERE, 'music.mp3')),
  };
  fs.rmSync(tmp, { recursive: true, force: true });

  let html = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8');
  for (const [key, value] of Object.entries(tokens)) {
    if (!html.includes(`__${key}__`)) throw new Error('Platzhalter fehlt: __' + key + '__');
    html = html.split(`__${key}__`).join(value);
  }
  if (!html.includes('__ENGINE__')) throw new Error('Platzhalter fehlt: __ENGINE__');
  const left = html.replace('__ENGINE__', '').match(/__[A-Z]+__/);
  if (left) throw new Error('Platzhalter nicht ersetzt: ' + left[0]);
  html = html.replace('__ENGINE__', () => engine.replace(/<\/script/gi, '<\\/script'));

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, html);
  const kb = (n) => (n / 1024).toFixed(0) + ' KB';
  console.log(`${path.relative(process.cwd(), OUT)}: ${kb(Buffer.byteLength(html))} (Engine ${kb(engine.length)}, Musik ${kb(tokens.MUSIC.length)}, ${SOUNDS.length} Klänge)`);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exitCode = 1; });
