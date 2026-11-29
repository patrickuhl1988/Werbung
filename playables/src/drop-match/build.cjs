/**
 * Baut playables/drop-match.html – die spielbare Anzeige für „Drop & Match“ (de.patrickuhl.dropandmatch).
 *
 *   node playables/src/drop-match/build.cjs ["D:/Claude/dropn match"]
 *
 * Aus dem Spielprojekt kommen: Level 6 „Schatzsuche“ (Felder aus www/js/levels.js, Sonderbälle und Thema aus
 * www/js/kapitel.js, Sternschwellen aus LEVEL_ZIELE), alle Texte aus www/js/i18n.js (Deutsch und Englisch),
 * das Aussehen des Spielbildschirms (game.css, von extract-css.cjs aus www/css gezogen), die Kulissen
 * kapitel-0 und sieg (www/img/bg), vier Bildeffekte (www/img/fx),
 * 14 Klänge (www/audio/sfx_*.wav, als kleine Mono-MP3) und die Kapitelmusik music_k0.mp3 (unverändert),
 * dazu das Store-Symbol (store/dropn match appsymbol.png).
 *
 * Braucht ffmpeg im PATH. Ergebnis: eine einzelne HTML-Datei ohne Netzwerkzugriffe, dazu
 * images/icons/drop-match.png (256 px) für die Configs.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GAME = process.argv[2] || 'D:/Claude/dropn match';
const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(REPO, 'playables', 'drop-match.html');
const ICON_OUT = path.join(REPO, 'images', 'icons', 'drop-match.png');
const LANGS = ['de', 'en'];

/** Das Level der Anzeige: Level 6 „Schatzsuche“ der Kampagne (Kapitel 1, drei Röhren). */
const LEVEL = 6;

/** Spieltexte: Schlüssel aus www/js/i18n.js. */
const GAME_KEYS = [
  'app.name', 'game.level', 'game.score', 'game.toStars', 'game.starsMax', 'game.combo', 'game.chance', 'game.clean',
  'game.balls', 'game.matches', 'game.undo', 'game.hintShort', 'game.lastMove', 'game.movesLeft',
  'cheer.2', 'cheer.3', 'cheer.4', 'cheer.5', 'cheer.6',
  'win.title', 'win.detail', 'lose.title', 'lose.text', 'lose.retry', 'landing.again',
  'tut.step', 'tut.1.1', 'tut.1.3', 'tut.2.1', 'tut.3.1',
  'kaskade.title', 'kaskade.text', 'regelIntro.blase.1', 'regelIntro.schatz.1', 'regelIntro.ueberraschung.1',
];

/** Texte nur für die Anzeige (Endkarte, Leiste, Bedienung). */
const AD = {
  de: {
    cta: 'Jetzt spielen',
    endText: '100 Level, Bot-Duelle, Tagesrätsel, Zen-Modus und mehr – jedes Level garantiert lösbar.',
    adLabel: 'Spielbare Anzeige · JOCULUS',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    restart: 'Level neu starten',
    drops: 'Tropfen',
  },
  en: {
    cta: 'Play now',
    endText: '100 levels, bot duels, daily puzzles, a Zen mode and more – every level guaranteed solvable.',
    adLabel: 'Playable ad · JOCULUS',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    restart: 'Restart level',
    drops: 'drops',
  },
};

/** Klänge des Spiels (www/audio, Namen wie in audio.js). */
const SFX = ['tap', 'tap_b', 'drop', 'drop_b', 'match', 'block', 'click', 'win', 'undo', 'hint', 'award', 'lose', 'kaskade', 'aufgabe'];
/** Bildeffekte (bildEffekt in game.js). */
const FX = ['funken', 'ring', 'stern', 'konfetti'];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'drop-match-playable-'));
const game = (p) => path.join(GAME, p);
const readText = (p) => fs.readFileSync(game(p), 'utf8').replace(/\r\n/g, '\n');
const dataUri = (mime, buf) => `data:${mime};base64,${buf.toString('base64')}`;
let n = 0;
function ffmpeg(args, ext) {
  const out = path.join(tmp, `f${n++}.${ext}`);
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args, out]);
  return fs.readFileSync(out);
}
const webp = (src, filter, quality) => dataUri('image/webp', ffmpeg(['-i', src, '-vf', filter, '-c:v', 'libwebp', '-quality', String(quality)], 'webp'));
const mp3 = (src, kbps) => dataUri('audio/mpeg', ffmpeg(['-i', src, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', `${kbps}k`], 'mp3'));

/** Die Sprachtabelle `const NAME = { … };` aus www/js/i18n.js lesen (eingerückt, endet mit „  };“). */
function literal(src, name) {
  const s = `const ${name} = {`;
  const i = src.indexOf(s);
  const j = src.indexOf('\n  };\n', i);
  if (i < 0 || j < 0) throw new Error(`${name} nicht gefunden`);
  return new Function('return ' + src.slice(i + s.length - 1, j + 4))();
}

/** Level, Sonderbälle und Sternschwellen genau wie startLevel() sie zusammensetzt. */
function level() {
  /* levels.js und kapitel.js wie im Spiel hintereinander: kapitel.js setzt für seine Level die Sternschwellen neu (KAPITEL_ZIELE). */
  const lv = new Function(readText('www/js/levels.js') + ';\n' + readText('www/js/kapitel.js') + ';return { LEVELS, LEVEL_ZIELE, KAPITEL };')();
  const kap = lv.KAPITEL;
  const def = Object.assign({}, lv.LEVELS[LEVEL - 1], kap[LEVEL] || {});
  const columns = def.columns.map((c) => c.slice());
  const sonder = (def.sonder || columns.map((c) => c.map(() => null))).map((c) => c.map((x) => (x ? { art: x.art } : null)));
  const arten = new Set(sonder.flat().filter(Boolean).map((x) => x.art));
  for (const a of arten) if (!['blase', 'ueberraschung', 'schatz'].includes(a)) throw new Error('Sonderball nicht übernommen: ' + a);
  if (def.roehren || columns.flat().includes(6)) throw new Error('Level braucht Röhren-/Jokerregeln, die die Anzeige nicht hat');
  return { n: LEVEL, thema: def.thema, columns, sonder, ziele: lv.LEVEL_ZIELE[LEVEL - 1] };
}

function strings(lvl) {
  const src = readText('www/js/i18n.js');
  const tables = { de: literal(src, 'DE'), en: literal(src, 'EN') };
  const out = {};
  for (const lang of LANGS) {
    const t = {};
    for (const k of [...GAME_KEYS, 'thema.' + lvl.thema]) {
      const v = tables[lang][k];
      if (v == null || v === '') throw new Error(`Spieltext fehlt: ${lang} ${k}`);
      t[k === 'thema.' + lvl.thema ? 'thema' : k] = v;
    }
    Object.assign(t, AD[lang]);
    out[lang] = t;
  }
  return out;
}

function main() {
  const lvl = level();
  const i18n = strings(lvl);
  const css = fs.readFileSync(path.join(HERE, 'game.css'), 'utf8');
  if (/url\((?!["']?data:)/.test(css)) throw new Error('game.css verweist auf externe Bilder');

  const img = {
    bg: webp(game('www/img/bg/kapitel-0.webp'), 'scale=376:-1', 72),
    sieg: webp(game('www/img/bg/sieg.webp'), 'scale=376:-1', 72),
    icon: webp(game('store/dropn match appsymbol.png'), 'scale=144:144', 84),
  };
  for (const f of FX) img['fx_' + f] = webp(game(`www/img/fx/${f}.webp`), 'scale=200:-1', 70);

  const snd = {};
  for (const name of SFX) snd[name] = mp3(game(`www/audio/sfx_${name}.wav`), 56);
  /** Kapitelmusik (Kapitel 1 = music_k0), Datei unverändert; der Pegel kommt in der Anzeige dazu. */
  const music = dataUri('audio/mpeg', fs.readFileSync(game('www/audio/music_k0.mp3')));

  const data = { level: lvl, i18n, img, snd, music };
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const html = tpl.replace('/*__GAME_CSS__*/', () => css).replace('/*__DATA__*/null', () => JSON.stringify(data));
  fs.writeFileSync(OUT, html);

  /** App-Symbol für die Configs (256 px PNG wie die übrigen images/icons). */
  fs.writeFileSync(ICON_OUT, ffmpeg(['-i', game('store/dropn match appsymbol.png'), '-vf', 'scale=256:256:flags=lanczos'], 'png'));

  fs.rmSync(tmp, { recursive: true, force: true });
  const kb = (s) => (s.length / 1024).toFixed(0);
  console.log(`playables/drop-match.html: ${kb(html)} KB (CSS ${kb(css)} KB, Bilder ${kb(Object.values(img).join(''))} KB, Klänge ${kb(Object.values(snd).join(''))} KB, Musik ${kb(music)} KB) · Level ${lvl.n} · ${LANGS.length} Sprachen`);
  console.log('images/icons/drop-match.png geschrieben');
}

main();
