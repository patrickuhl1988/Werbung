/**
 * Prüfung der spielbaren Anzeige gegen das Spiel.
 *   $env:DM_GAME = "D:/Claude/dropn match"; node --test playables/src/drop-match/test.cjs
 * Prüft Regeln und Punkte gegen www/js/game.js, das Level gegen levels.js/kapitel.js (Felder, Sonderbälle,
 * Sternschwellen, lösbar mit drei Sternen), die Texte gegen i18n.js und dass die gebaute Datei eigenständig ist,
 * die Brücke spricht und unter der Größengrenze bleibt.
 */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.env.DM_GAME || 'D:/Claude/dropn match';
const tpl = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
const BUILT = path.join(__dirname, '..', '..', 'drop-match.html');
const read = (p) => fs.readFileSync(path.join(GAME, p), 'utf8').replace(/\r\n/g, '\n');
const LEVEL = 6;

test('Regeln und Punkte wie in game.js', () => {
  const g = read('www/js/game.js');
  const both = (gameRe, tplRe, name) => { assert.match(g, gameRe, 'Spiel: ' + name); assert.match(tpl, tplRe, 'Anzeige: ' + name); };
  both(/const CUP_CAPACITY = 3;/, /const CUP_CAPACITY = 3;/, 'Röhre fasst 3');
  both(/const roehrenAnzahl = \(\) => \(engeLaeuft\(\) \? ENGE_ROEHREN : 3\);/, /const ROEHREN = 3;/, 'drei Röhren');
  assert.equal((tpl.match(/class="container-slot"/g) || []).length, 3, 'drei Röhren im Bild');
  both(/const PUNKTE_MATCH = 100;/, /const PUNKTE_MATCH = 100;/, 'Punkte je Auflösung');
  both(/const LEVEL_BONUS = 1000;/, /const LEVEL_BONUS = 1000;/, 'Levelbonus');
  both(/const KOMBI_FENSTER = 3;/, /const KOMBI_FENSTER = 3;/, 'Kombifenster');
  both(/const UNDO_PRO_LEVEL = 3;/, /const UNDO_PRO_LEVEL = 3;/, 'Rücknahmen');
  both(/const TIPPS_PRO_LEVEL = 3;/, /const TIPPS_PRO_LEVEL = 3;/, 'Tipps');
  both(/const WARN_AB = 4;/, /const WARN_AB = 4;/, 'Warnung ab vier offenen Zügen');
  both(/const SCHATZ_WERT = 3;/, /const SCHATZ_WERT = 3;/, 'Schatz');
  both(/const freieRoehrenFaktor = \(frei\) => 1 \+ frei;/, /const freieRoehrenFaktor = \(frei\) => 1 \+ frei;/, 'freie Röhren');
  both(/kombi = \(kombi > 0 && zuegeSeitMatch <= kombiFenster\) \? kombi \+ 1 : 1;/, /S\.kombi = S\.kombi > 0 && S\.seit <= KOMBI_FENSTER \? S\.kombi \+ 1 : 1;/, 'Kombi');
  both(/PUNKTE_MATCH \* kombi \* freieRoehrenFaktor\(frei\)/, /PUNKTE_MATCH \* S\.kombi \* freieRoehrenFaktor\(frei\)/, 'Punkte');
  both(/const kaskade = zugZaehler - letzteAufloesung <= 1;/, /const kaskade = S\.zug - S\.letzte <= 1;/, 'Kaskade');
  both(/const extra = Math\.round\(punkte \* 0\.5\);/, /const extra = Math\.round\(punkte \* 0\.5\);/, 'Kaskadenbonus');
  // Zielwahl: angefangene Röhre derselben Farbe, dann offene, dann leere (findTargetCup)
  assert.match(g, /angefangene Röhre derselben Farbe zuerst/);
  assert.match(tpl, /S\.cups\[i\]\.balls\.length > 0 && S\.cups\[i\]\.color === color\) return i;/);
  // Sackgasse: kein Zug mehr möglich (anyLegalMove), Seifenblase ist kein Zug, Kette nur ohne Sonderbälle
  assert.match(g, /if \(remaining === 0\) \{ gewonnen\(\); return; \}/);
  assert.match(tpl, /if \(S\.remaining === 0\) \{ gewonnen\(\); return; \}\n  if \(anyLegalMove\(\)\) return;\n  verloren\(\);/);
  assert.match(g, /Seifenblase: der erste Tipp lässt sie platzen — das ist kein Zug/);
  assert.match(g, /if \(sonderAn\(ci, q\) \|\| istJoker\(col\[q\]\) \|\| ballFarbe\(ci, q\) !== f\) return 0;/);
});

/** Level und Sternschwellen genau wie das Spiel (levels.js, dann kapitel.js). */
function gameLevel() {
  const lv = new Function(read('www/js/levels.js') + ';\n' + read('www/js/kapitel.js') + ';return { LEVELS, LEVEL_ZIELE, KAPITEL };')();
  return { columns: lv.LEVELS[LEVEL - 1].columns, kap: lv.KAPITEL[LEVEL], ziele: lv.LEVEL_ZIELE[LEVEL - 1] };
}

/** Kleiner Löser mit denselben Regeln: bester Punktestand, -Infinity bei Sackgasse. */
function solve(columns) {
  const memo = new Map();
  const ziel = (cups, c) => { for (let i = 0; i < 3; i++) if (cups[i].n > 0 && cups[i].n < 3 && cups[i].c === c) return i; for (let i = 0; i < 3; i++) if (cups[i].n === 0) return i; return -1; };
  let deadEnds = 0;
  const best = (z) => {
    if (z.cols.every((c) => !c.length)) return 0;
    const k = JSON.stringify(z); if (memo.has(k)) return memo.get(k);
    let r = -Infinity, any = false;
    z.cols.forEach((col, ci) => {
      if (!col.length) return; const c = col[0], t = ziel(z.cups, c); if (t < 0) return; any = true;
      const cols = z.cols.map((x, i) => (i === ci ? x.slice(1) : x)), cups = z.cups.map((x) => ({ ...x }));
      cups[t] = { c, n: cups[t].n + 1 }; let { kombi, seit } = z; seit++; let p = 0, kas = false;
      if (cups[t].n === 3) { kombi = kombi > 0 && seit <= 3 ? kombi + 1 : 1; seit = 0; const frei = cups.filter((x, i) => i !== t && x.n === 0).length; p = 100 * kombi * (1 + frei); if (z.kas) p += Math.round(p * 0.5); kas = true; cups[t] = { c: -1, n: 0 }; } else if (kombi > 0 && seit > 3) kombi = 0;
      r = Math.max(r, p + best({ cols, cups, kombi, seit, kas }));
    });
    if (!any) deadEnds++;
    memo.set(k, r); return r;
  };
  const score = best({ cols: columns.map((c) => c.slice()), cups: [0, 1, 2].map(() => ({ c: -1, n: 0 })), kombi: 0, seit: 0, kas: false });
  return { score, deadEnds };
}

test('Level 6 aus dem Spiel: lösbar, drei Sterne erreichbar, Sackgassen möglich', () => {
  const L = gameLevel();
  assert.equal(L.kap.thema, 'schatzsuche');
  const r = solve(L.columns);
  assert.ok(r.score > -Infinity, 'lösbar');
  assert.ok(r.score >= L.ziele[1], `drei Sterne erreichbar (${r.score} ≥ ${L.ziele[1]})`);
  assert.ok(r.deadEnds > 0, 'es gibt Sackgassen');
});

test('Gebaute Datei: eigenständig, Brücke, Level, Sprachen, Größe', { skip: !fs.existsSync(BUILT) }, () => {
  const html = fs.readFileSync(BUILT, 'utf8');
  assert.doesNotMatch(html, /(src|href)=["']https?:/i, 'keine externen Ressourcen');
  assert.doesNotMatch(html, /url\(\s*["']?https?:/i, 'keine externen CSS-Adressen');
  assert.doesNotMatch(html, /\bfetch\(|XMLHttpRequest|import\(|<link\b/);
  for (const m of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi', 'wm-embed', 'wm-brand', 'JOCULUS']) assert.ok(html.includes(m), m);
  assert.ok(html.includes("game: 'drop-match'"));
  assert.ok(html.includes('https://play.google.com/store/apps/details?id=de.patrickuhl.dropandmatch'));
  const DATA = JSON.parse(html.slice(html.indexOf('const DATA = ') + 13, html.indexOf(';\nconst STORE')));
  const L = gameLevel();
  assert.equal(DATA.level.n, LEVEL);
  assert.deepEqual(DATA.level.columns, L.columns, 'Felder wie levels.js');
  assert.deepEqual(DATA.level.sonder, L.kap.sonder.map((c) => c.map((x) => (x ? { art: x.art } : null))), 'Sonderbälle wie kapitel.js');
  assert.deepEqual(DATA.level.ziele, L.ziele, 'Sternschwellen wie LEVEL_ZIELE/KAPITEL_ZIELE');
  assert.deepEqual(Object.keys(DATA.i18n), ['de', 'en']);
  const keys = Object.keys(DATA.i18n.de).sort();
  assert.deepEqual(Object.keys(DATA.i18n.en).sort(), keys);
  const src = read('www/js/i18n.js');
  const table = (name) => { const s = `const ${name} = {`; const i = src.indexOf(s); return new Function('return ' + src.slice(i + s.length - 1, src.indexOf('\n  };\n', i) + 4))(); };
  const games = { de: table('DE'), en: table('EN') };
  for (const lang of ['de', 'en']) for (const k of ['game.score', 'win.title', 'lose.title', 'lose.text', 'tut.1.1', 'game.combo']) assert.deepEqual(DATA.i18n[lang][k], games[lang][k], lang + ' ' + k);
  for (const [k, v] of Object.entries(DATA.snd)) assert.ok(v.startsWith('data:audio/mpeg;base64,'), k);
  assert.ok(DATA.music.startsWith('data:audio/mpeg;base64,'));
  for (const [k, v] of Object.entries(DATA.img)) assert.ok(v.startsWith('data:image/webp;base64,'), k);
  assert.ok(html.length < 900 * 1024, `Größe ${(html.length / 1024).toFixed(0)} KB`);
});
