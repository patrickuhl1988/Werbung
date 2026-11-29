/**
 * Baut playables/pop-order.html – die spielbare Anzeige für „Pop Order“ (com.patrickuhl.poporder).
 *
 *   node playables/src/pop-order/build.cjs ["D:/Claude/Pop Order"]
 *
 * Gespielt wird eine Quiz-Pop-Runde mit fünf echten Bildrätseln aus dem Spiel (Antworten schweben in
 * Luftblasen und werden in der richtigen Reihenfolge angetippt). Aus dem Spielprojekt kommen:
 * die Rätsel samt deutscher und englischer Aufgabe (www/js/levels.js, icon-levels.js, sprachen.js,
 * visual-enrichment.js – im Node-vm geladen, genau wie im Browser), alle Spieltexte (sprachen.js),
 * fünf Hintergründe (www/assets/backgrounds), das gewählte Store-Symbol
 * (marketing/store-assets-2026-11-04) und der Store-Satz „Über 1.000 Level …“ (store/aso-2026-11-04).
 * Optik (CSS), Regeln, Punkte, Kombo, Effekte und die Klänge (WebAudio-Synthese aus www/js/audio.js –
 * das Spiel hat für Quiz-Pop keine Audiodateien) sind im Template aus dem Spielcode übernommen;
 * test.cjs prüft das gegen den Quelltext.
 *
 * Braucht ffmpeg im PATH. Ergebnis: eine einzelne HTML-Datei ohne Netzwerkzugriffe,
 * dazu images/icons/pop-order.png (256 px) für die Configs.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');

const GAME = (require.main === module && process.argv[2]) || process.env.PO_GAME || 'D:/Claude/Pop Order';
const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(REPO, 'playables', 'pop-order.html');
const ICON_OUT = path.join(REPO, 'images', 'icons', 'pop-order.png');
const LANGS = ['de', 'en'];
const ICON_SRC = 'marketing/store-assets-2026-11-04/2026-11-04-Pop-Order-Appsymbol-512.png';

/**
 * Die Runde: Levelnummern wie im Spiel („Level 17“ = LEVELS[16]), in Spielreihenfolge der Anzeige.
 * 17 Vom Ei zum Huhn, 33 Immer wärmer, 159 Wie viele Räder (Store-Screenshot 5),
 * 157 Sterne zählen (mehrere Icons je Blase), 43 Vom Kleinsten zum Größten (Store-Screenshot 4).
 * Zusammen 21 Blasen: die Kombo erreicht das Spielmaximum ×12 ab der zwölften Blase.
 */
const ROUND = [17, 33, 159, 157, 43];
/** Ein Hintergrund je Frage (das Spiel wechselt ihn bei jedem Level, backgrounds.js). */
const BACKGROUNDS = ['02-moon-garden', '06-lotus', '03-peach-clouds', '09-orbit', '08-lavender'];

/** Spieltexte: deutscher Schlüssel = Text im Spiel (T("…")), Englisch aus SPRACHPAKETE.en. */
const GAME_TEXT = {
  points: 'Punkte',
  combo: 'Kombo',
  hint: 'Tipp',
  perfect: 'Perfekt!',
  great: 'Super!',
  done: 'Geschafft!',
  bubbles: 'Bubbles',
  flawless: 'Fehlerfrei',
  bestCombo: 'Beste Kombo',
  next: 'Weiter',
  retry: 'Nochmal',
  subFlawless: '{zeit} s · fehlerfrei',
  subOne: '{zeit} s · 1 Fehler',
  subMany: '{zeit} s · {n} Fehler',
  coachCombo: 'Je mehr Bubbles du <b>ohne Fehler</b> hintereinander triffst, desto mehr Punkte bringt jede einzelne.',
};
/** Sprüche der Ergebniskarte nach Sternen (main.js SPRUECHE). */
const SPRUECHE = {
  3: ['Makellos!', 'Das war Präzision!', 'Kein einziger Fehler – Respekt!', 'Wie aus dem Lehrbuch!', 'Perfekt gelöst!', 'Fehlerfrei durchmarschiert!'],
  2: ['Stark gespielt!', 'Fast makellos!', 'Das saß!', 'Sauber durchgezogen!', 'Da war Routine dabei!'],
  1: ['Geschafft ist geschafft!', 'Angekommen!', "Weiter geht's!", 'Das nächste läuft besser!'],
};
/** Texte, die main.js direkt zweisprachig setzt (L('de','en') der Themenreise). */
const INLINE = {
  question: { de: 'Frage ', en: 'Question ' },
  journeyDone: { de: 'Reise geschafft!', en: 'Journey complete!' },
};

/** Texte nur für die Anzeige. */
const AD = {
  de: {
    coach1: 'Tippe die Blasen in der richtigen Reihenfolge!',
    endText: '– dazu Pfeil-Pop, Minispiele, Abenteuer und die Perlenbucht.',
    cta: 'Jetzt spielen',
    again: 'Noch eine Runde',
    adLabel: 'Spielbare Anzeige · JOCULUS',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
  },
  en: {
    coach1: 'Tap the bubbles in the right order!',
    endText: '– plus Arrow Pop, mini games, adventures and Pearl Bay.',
    cta: 'Play now',
    again: 'Play again',
    adLabel: 'Playable ad · JOCULUS',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
  },
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pop-order-playable-'));
const game = (p) => path.join(GAME, p);
const dataUri = (mime, buf) => `data:${mime};base64,${buf.toString('base64')}`;
let n = 0;
function ffmpeg(args, ext) {
  const out = path.join(tmp, `f${n++}.${ext}`);
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args, out]);
  return fs.readFileSync(out);
}
const webp = (src, filter, quality) => dataUri('image/webp', ffmpeg(['-i', src, '-vf', filter, '-c:v', 'libwebp', '-quality', String(quality)], 'webp'));

/** Lädt die Spieldaten wie der Browser (gleiche Dateien, gleiche Reihenfolge wie index.html). */
function loadGame() {
  const ctx = {
    console,
    localStorage: { getItem: () => null, setItem() {} },
    navigator: { language: 'de', languages: ['de'] },
    location: { search: '' },
    document: { querySelectorAll: () => [], querySelector: () => null, documentElement: {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  const files = ['sprachen.js', 'i18n.js', 'levels.js', 'erwachsene.js', 'icon-levels.js', 'visual-enrichment.js'];
  for (const f of files) {
    const src = fs.readFileSync(game('www/js/' + f), 'utf8');
    vm.runInContext(src + '\n;globalThis.__x = { LEVELS: typeof LEVELS !== "undefined" ? LEVELS : null, SPRACHPAKETE: typeof SPRACHPAKETE !== "undefined" ? SPRACHPAKETE : null };', ctx, { filename: f });
  }
  return ctx.__x;
}

function tEn(pack, de) {
  const v = pack[de];
  if (typeof v !== 'string' || !v) throw new Error('Englische Übersetzung fehlt: ' + de);
  return v;
}

function questions(G) {
  const en = G.SPRACHPAKETE.en;
  return ROUND.map((level, qi) => {
    const lv = G.LEVELS[level - 1];
    if (!lv) throw new Error('Level fehlt: ' + level);
    if (lv.type !== 'emoji' || lv.visuals) throw new Error('Level ' + level + ' ist kein reines Bild-Level');
    const pack = !!(lv.pack && lv.en);
    /* wie levelInSprache() in main.js */
    const q = {
      level,
      bg: BACKGROUNDS[qi],
      type: lv.type,
      hintIcon: lv.hintIcon || '',
      de: { hint: lv.hint, seq: lv.seq.slice(), why: pack ? lv.why || '' : '' },
      en: { hint: pack ? lv.en : tEn(en, lv.hint), seq: (pack ? lv.enSeq || lv.seq : lv.seq).slice(), why: pack ? lv.enWhy || '' : '' },
    };
    return q;
  });
}

function strings(G) {
  const en = G.SPRACHPAKETE.en;
  const listings = JSON.parse(fs.readFileSync(game('store/aso-2026-11-04/listings.json'), 'utf8'));
  const bullet = (lang) => {
    const m = listings[lang].fullDescription.match(/• ((?:Über|Over) 1[.,]000 [^\n]+)/);
    if (!m) throw new Error('Store-Satz „Über 1.000 Level“ fehlt: ' + lang);
    return m[1];
  };
  const out = {};
  for (const lang of LANGS) {
    const t = { title: 'Pop Order', storeLine: bullet(lang === 'de' ? 'de-DE' : 'en-US'), ...AD[lang], phrases: {} };
    for (const [key, de] of Object.entries(GAME_TEXT)) t[key] = lang === 'de' ? de : tEn(en, de);
    for (const [k, v] of Object.entries(INLINE)) t[k] = v[lang];
    for (const [s, list] of Object.entries(SPRUECHE)) t.phrases[s] = list.map((de) => (lang === 'de' ? de : tEn(en, de)));
    for (const key of Object.keys(AD.de)) if (!t[key]) throw new Error(`Anzeigentext fehlt: ${lang} ${key}`);
    t.locale = lang === 'de' ? 'de-DE' : 'en-US';
    out[lang] = t;
  }
  return out;
}

function main() {
  const G = loadGame();
  const data = { i18n: strings(G), round: questions(G), img: {} };
  for (const bg of BACKGROUNDS) data.img[bg] = webp(game(`www/assets/backgrounds/${bg}.webp`), 'scale=720:-1', 66);
  data.img.icon = webp(game(ICON_SRC), 'scale=144:144', 84);

  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(data));
  fs.writeFileSync(OUT, html);

  /** App-Symbol für die Configs (256 px PNG wie die übrigen images/icons). */
  fs.writeFileSync(ICON_OUT, ffmpeg(['-i', game(ICON_SRC), '-vf', 'scale=256:256:flags=lanczos'], 'png'));

  fs.rmSync(tmp, { recursive: true, force: true });
  const kb = (s) => (s.length / 1024).toFixed(0);
  const bgs = BACKGROUNDS.map((b) => data.img[b]).join('');
  console.log(`playables/pop-order.html: ${kb(html)} KB (Hintergründe ${kb(bgs)} KB, Symbol ${kb(data.img.icon)} KB) · ${data.round.length} Fragen, ${data.round.reduce((a, q) => a + q.de.seq.length, 0)} Blasen · ${LANGS.length} Sprachen`);
  console.log('images/icons/pop-order.png geschrieben');
}

if (require.main === module) main();
else fs.rmSync(tmp, { recursive: true, force: true });
module.exports = { loadGame, questions, strings, ROUND, BACKGROUNDS, GAME_TEXT, SPRUECHE, INLINE };
