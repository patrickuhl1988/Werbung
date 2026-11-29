/**
 * Prüfung der spielbaren Anzeige gegen das Spiel.
 *   $env:PO_GAME = "D:/Claude/Pop Order"; node --test playables/src/pop-order/test.cjs
 * Prüft Regeln (Punkte, Kombo bis ×12, Fehlerfrei-Bonus, Sterne, Tipp), Anordnung der Blasen, Klänge
 * (audio.js) und Optik gegen den Spielquelltext, die gewählten Fragen gegen die Spieldaten und dass die
 * gebaute Datei eigenständig ist, die Brücke spricht und Deutsch/Englisch dieselben Schlüssel haben.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.env.PO_GAME || 'D:/Claude/Pop Order';
process.env.PO_GAME = GAME;
const build = require('./build.cjs');
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
const BUILT = path.join(__dirname, '..', '..', 'pop-order.html');
const read = (p) => fs.readFileSync(path.join(GAME, p), 'utf8').replace(/\r\n/g, '\n');
const flat = (s) => s.replace(/\s+/g, ' ').trim();

/** Funktionsblock aus dem Spielquelltext (von „function name(“ bis zur schließenden Klammer gleicher Einrückung). */
function block(src, name) {
  const i = src.indexOf('function ' + name + '(');
  assert.ok(i >= 0, 'Funktion fehlt im Spiel: ' + name);
  const lineStart = src.lastIndexOf('\n', i) + 1;
  const indent = src.slice(lineStart, i);
  const end = src.indexOf('\n' + indent + '}\n', i);
  return src.slice(i, end + indent.length + 2);
}

test('Regeln wie im Spiel (main.js)', () => {
  const main = read('www/js/main.js');
  const pairs = [
    ['const PUNKTE_PRO_BUBBLE = 10;', 'const PUNKTE_PRO_BUBBLE = 10;'],
    ['const PERFEKT_BONUS = 200;', 'const PERFEKT_BONUS = 200;'],
    ['const punkte = PUNKTE_PRO_BUBBLE * game.combo;', 'const punkte = PUNKTE_PRO_BUBBLE * g.combo;'],
    ['game.combo=Math.min(12,game.combo+1)', 'const KOMBO_MAX = 12;'],
    ['game.combo = 1;          // Kombo reisst ab', 'g.combo = 1;          // Kombo reisst ab'],
    ['if (game.combo >= 5 && game.combo % 5 === 0) {', 'if (g.combo >= 5 && g.combo % 5 === 0) extraAusbruch(bubbleEl);'],
    ['const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;', 'const sterneFuer = (mistakes) => mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;'],
    ['const perfekt = mistakes === 0 ? PERFEKT_BONUS : 0;', 'const perfekt = g.mistakes === 0 ? PERFEKT_BONUS : 0;'],
    ['const TIPP_PAUSE = 6;', 'const TIPP_PAUSE = 6;'],
    ['const TIPP_DAUER = 1400;', 'const TIPP_DAUER = 1400;'],
    ['combo: carryCombo', 'combo: S.carryCombo'],
    ['return Math.max(78, Math.min(s, Math.min(W, H) * 0.42, 170));', 'return Math.max(78, Math.min(s, Math.min(W, H) * 0.42, 170));'],
    ['const s = Math.sqrt((W * H) / n) * (text ? 0.7 : 0.62);', 'const s = Math.sqrt((W * H) / n) * (text ? 0.7 : 0.62);'],
    ['if (minDist > size * 1.15) break; // gut genug', 'if (minDist > size * 1.15) break; // gut genug'],
    ['const anzahl = 8 + k * 2;', 'const anzahl = 8 + k * 2;'],
    ['const dist = 45 + k * 6 + Math.random() * (45 + k * 4);', 'const dist = 45 + k * 6 + Math.random() * (45 + k * 4);'],
    ['--ring-scale:${1.12+Math.min(combo,10)*.025}', '--ring-scale:${1.12 + Math.min(combo, 10) * .025}'],
    ['el.style.fontSize = (1 + Math.min(kombo, 10) * 0.07) + "rem";', "el.style.fontSize = (1 + Math.min(kombo, 10) * 0.07) + 'rem';"],
    ['const skala = zeichen.length === 2 ? 0.31 : 0.23;', 'const skala = zeichen.length === 2 ? 0.31 : 0.23;'],
    ["L('Frage ','Question ')", "question: { de: 'Frage ', en: 'Question ' }"],
    ["L('Reise geschafft! ','Journey complete! ')", "journeyDone: { de: 'Reise geschafft!', en: 'Journey complete!' }"],
  ];
  const buildSrc = fs.readFileSync(path.join(__dirname, 'build.cjs'), 'utf8');
  for (const [inGame, inAd] of pairs) {
    assert.ok(main.includes(inGame), 'Spiel: ' + inGame);
    assert.ok(tpl.includes(inAd) || buildSrc.includes(inAd), 'Anzeige: ' + inAd);
  }
  /* Kombo läuft wie im Spiel über die Fragen weiter: fehlerfreie Runde mit 21 Blasen */
  const G0 = build.loadGame();
  const sizes = build.ROUND.map((l) => G0.LEVELS[l - 1].seq.length);
  let combo = 1, pts = 0, max = 0;
  for (const n of sizes) for (let i = 0; i < n; i++) { pts += 10 * combo; max = Math.max(max, combo); combo = Math.min(12, combo + 1); }
  assert.equal(max, 12, 'Kombo erreicht ×12');
  assert.equal(pts + 200 * sizes.length, 2860, 'fehlerfreie Runde = 2.860 Punkte');
});

test('Klänge wie im Spiel (audio.js, WebAudio-Synthese)', () => {
  const audio = read('www/js/audio.js');
  for (const fn of ['ton', 'pop', 'luft', 'wrong', 'win', 'click']) assert.ok(flat(tpl).includes(flat(block(audio, fn))), 'audio.js ' + fn + '() unverändert übernommen');
  for (const k of ['POP_SKALA', 'AKKORDE', 'GLOCKEN']) {
    const m = audio.match(new RegExp('const ' + k + ' = \\[[\\s\\S]*?\\];'));
    assert.ok(m && flat(tpl).includes(flat(m[0])), k);
  }
  assert.match(audio, /const AKKORD_DAUER = 16;/); assert.ok(tpl.includes('const AKKORD_DAUER = 16;'));
  assert.match(audio, /masterFilter\.frequency\.value = 1500;/); assert.ok(tpl.includes('masterFilter.frequency.value = 1500;'));
  assert.match(audio, /impulsantwort\(3\.2, 2\.6\)/); assert.ok(tpl.includes('impulsantwort(3.2, 2.6)'));
});

test('Optik aus den Spiel-Stylesheets', () => {
  const css = read('www/css/style.css') + read('www/css/redesign.css') + read('www/css/ui.css') + read('www/css/adventure.css');
  const snippets = [
    'radial-gradient(circle at 30% 22%,#ffffff70,transparent 36%),radial-gradient(circle at 68% 78%,#8fe8ef38,transparent 55%),radial-gradient(circle,#153b526b 35%,#69d6d33d 72%,#e5fff58a 100%)',
    'border:2px solid #d1fff3b8;box-shadow:inset 0 2px 8px #ffffff80,inset 0 -8px 20px #55d4d547,0 8px 22px #010b1f40',
    '--gold-verlauf: linear-gradient(155deg, #ffe7a6 0%, #ffcb62 55%, #f6a93b 100%)',
    'linear-gradient(180deg, #031022b3 0%, #03102255 22%, #03102266 60%, #031022cc 100%)',
    'linear-gradient(160deg, #123553f2, #0a1b31f2)',
    'linear-gradient(160deg, #173b55 0%, #0d243d 60%, #0a1b31 100%)',
    '0 0 0 5px var(--accent),\n    0 0 34px 10px rgba(255, 217, 59, 0.65)',
  ];
  const ff = (s) => flat(s).replace(/\s*([,:;(){}])\s*/g, '$1');
  for (const s of snippets) { assert.ok(ff(css).includes(ff(s)), 'Spiel-CSS: ' + s); assert.ok(ff(tpl).includes(ff(s)), 'Anzeige-CSS: ' + s); }
  for (const kf of ['bob', 'shake', 'popOut', 'particleFly', 'punkteAuf', 'popRing', 'finalePop', 'comboPop', 'scorePuls', 'sternRein', 'handTipp', 'tippPuls', 'confettiFall', 'raketeAuf', 'funkeFlug']) {
    assert.match(css, new RegExp('@keyframes ' + kf + '\\b'), kf); assert.match(tpl, new RegExp('@keyframes ' + kf + '\\b'), kf);
  }
  assert.ok(read('www/index.html').includes('<stop offset="0.55" stop-color="#ffd12f"/>') && tpl.includes('<stop offset="0.55" stop-color="#ffd12f"/>'), 'Sternverlauf');
});

test('Fragen und Texte aus den Spieldaten', () => {
  const G = build.loadGame();
  const Q = build.questions(G);
  assert.equal(Q.length, 5);
  for (const q of Q) {
    const lv = G.LEVELS[q.level - 1];
    assert.deepEqual(q.de.seq, lv.seq, 'Reihenfolge Level ' + q.level);
    assert.equal(q.de.hint, lv.hint);
    assert.equal(q.en.hint, lv.pack ? lv.en : G.SPRACHPAKETE.en[lv.hint], 'Englisch Level ' + q.level);
    assert.ok(q.de.seq.length >= 3 && q.de.seq.length <= 5);
    assert.ok(q.en.hint.length <= 45 && q.de.hint.length <= 50, 'kurze Aufgabe Level ' + q.level);
    assert.ok(fs.existsSync(path.join(GAME, 'www/assets/backgrounds', q.bg + '.webp')), q.bg);
  }
  const s = build.strings(G);
  for (const [k, de] of Object.entries(build.GAME_TEXT)) { assert.equal(s.de[k], de); assert.equal(s.en[k], G.SPRACHPAKETE.en[de], k); }
});

test('Gebaute Datei: eigenständig, Brücke, Fragen und Sprachen', { skip: !fs.existsSync(BUILT) }, () => {
  const html = fs.readFileSync(BUILT, 'utf8');
  assert.doesNotMatch(html, /(src|href)=["']?https?:/i, 'keine externen Ressourcen');
  assert.doesNotMatch(html, /url\(["']?https?:/i, 'keine externen CSS-Ressourcen');
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|import\(|<link\b/);
  for (const m of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi', 'wm-embed', 'wm-brand', 'JOCULUS']) assert.ok(html.includes(m), m);
  assert.ok(html.includes("game: 'pop-order'"), 'game: pop-order');
  assert.ok(html.includes('https://play.google.com/store/apps/details?id=com.patrickuhl.poporder'));
  const DATA = JSON.parse(html.slice(html.indexOf('const DATA = ') + 13, html.indexOf(';\nconst STORE')));
  assert.deepEqual(Object.keys(DATA.i18n), ['de', 'en']);
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, p + k + '.') : [p + k])).sort();
  assert.deepEqual(keys(DATA.i18n.en), keys(DATA.i18n.de), 'gleiche Schlüssel de/en');
  for (const lang of ['de', 'en']) for (const [k, v] of Object.entries(DATA.i18n[lang])) if (typeof v === 'string') assert.ok(v.trim(), lang + ' ' + k);
  const G = build.loadGame();
  assert.deepEqual(DATA.round, JSON.parse(JSON.stringify(build.questions(G))), 'Fragen wie aus dem Spiel gebaut');
  for (const q of DATA.round) assert.ok(DATA.img[q.bg].startsWith('data:image/webp;base64,'), q.bg);
  assert.ok(DATA.img.icon.startsWith('data:image/webp;base64,'));
  assert.ok(html.length < 900 * 1024, `Größe ${(html.length / 1024).toFixed(0)} KB`);
  assert.ok(fs.existsSync(path.join(__dirname, '..', '..', '..', 'images', 'icons', 'pop-order.png')), 'Icon');
});
