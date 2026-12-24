// Prüft die drei gebauten Rabauken-Open-Anzeigen.  Aufruf: node --test playables/src/rabauken-open/test.cjs
// Die Regel-Tests brauchen das Spielprojekt (Umgebungsvariable RABAUKEN_GAME, sonst D:/Claude/Down/godot);
// fehlt es, werden sie übersprungen.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const OUT = path.join(HERE, '..', '..');
const { VARIANTS, gameData, GAME } = require('./build.cjs');
const FILES = VARIANTS.map((v) => path.join(OUT, 'rabauken-open-' + v.key + '.html'));
const hasGame = fs.existsSync(path.join(GAME, 'scripts', 'match', 'sim.gd'));

test('drei Varianten: match, dosen, spezial', () => {
  assert.deepStrictEqual(VARIANTS.map((v) => v.key), ['match', 'dosen', 'spezial']);
  for (const f of FILES) assert.ok(fs.existsSync(f), 'fehlt: ' + f);
});

for (const f of FILES) {
  const name = path.basename(f);
  const html = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';

  test(name + ': unter 1 MB', () => {
    assert.ok(Buffer.byteLength(html) < 1024 * 1024, Buffer.byteLength(html) + ' Bytes');
  });

  test(name + ': keine Netzwerkzugriffe', () => {
    const urls = (html.match(/https?:\/\/[^\s"'<>)\\]+/g) || []).filter((u) => !u.startsWith('https://play.google.com/store/apps/details?id=de.lumenfall.app'));
    assert.deepStrictEqual(urls, []);
    for (const bad of ['fetch(', 'XMLHttpRequest', 'importScripts', 'WebSocket(', '<link ', 'sendBeacon']) assert.ok(!html.includes(bad), 'enthält ' + bad);
    assert.ok(!/<script[^>]+src=/.test(html), 'Skript mit src');
    // Erlaubt sind eingebettete Bilder (data:) und im Skript zusammengesetzte (src="' + ASSETS…)
    assert.ok(!/<img[^>]+src="(?!data:|' \+ ASSETS\.)/.test(html), 'Bild, das nicht eingebettet ist');
  });

  test(name + ': Brücke zum Werbemodul', () => {
    for (const s of ['wm:ready', 'wm:cleared', 'wm:cta', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi',
      '<!-- wm-embed -->', '<!-- wm-brand -->', 'JOCULUS', 'de.lumenfall.app']) assert.ok(html.includes(s), 'fehlt: ' + s);
  });

  test(name + ': Platzhalter aufgelöst', () => {
    for (const s of ['__TITLE__', '__FONT__', '__ICON__', '__LOGO__', '__HERO__', '/*__SCRIPT__*/']) assert.ok(!html.includes(s), 'Platzhalter übrig: ' + s);
  });
}

test('Texte: Deutsch und Englisch haben dieselben Schlüssel', () => {
  const src = fs.readFileSync(path.join(HERE, 'js', 'main.js'), 'utf8');
  const m = src.match(/const I18N = (\{[\s\S]*?\n\});/);
  assert.ok(m, 'I18N nicht gefunden');
  const I18N = new Function('return ' + m[1])();
  assert.deepStrictEqual(Object.keys(I18N).sort(), ['de', 'en']);
  assert.deepStrictEqual(Object.keys(I18N.de).sort(), Object.keys(I18N.en).sort());
  for (const lang of ['de', 'en']) for (const [k, v] of Object.entries(I18N[lang])) assert.ok(v !== '' && v != null, lang + '.' + k + ' ist leer');
});

test('Symbol für die Configs liegt vor', () => {
  assert.ok(fs.existsSync(path.join(OUT, '..', 'images', 'icons', 'rabauken-open.png')));
});

test('Spieldaten stammen aus dem Spiel', { skip: !hasGame && 'Spielprojekt nicht gefunden' }, () => {
  const D = gameData();
  assert.strictEqual(D.K.HALF_W, 4.1);
  assert.strictEqual(D.K.HALF_L, 11.9);
  assert.strictEqual(D.K.NET_H, 0.95);
  assert.strictEqual(Object.keys(D.CHARS).length, 5);
  for (const id of ['dorf', 'eis', 'dach', 'strand', 'wiese']) assert.ok(D.COURTS[id], id);
  for (const v of VARIANTS) {
    for (const id of [v.sim.player, v.sim.opp].concat(v.picks || [])) if (id) assert.ok(D.CHARS[id], 'Figur unbekannt: ' + id);
    if (v.sim.court) assert.ok(D.COURTS[v.sim.court], 'Platz unbekannt: ' + v.sim.court);
  }
});

test('Vorführ-Hand gewinnt jede Variante mit jeder Figur', { skip: !hasGame && 'Spielprojekt nicht gefunden' }, () => {
  const src = ['sim', 'bot'].map((n) => fs.readFileSync(path.join(HERE, 'js', n + '.js'), 'utf8')).join('\n');
  const api = new Function('DATA', src + '\nreturn { createSim, botRun };')(gameData());
  for (const v of VARIANTS) {
    for (const pid of v.picks || [v.sim.player]) {
      for (let run = 0; run < 6; run++) {
        const r = api.botRun(Object.assign({}, v.sim, { player: pid, seed: v.seed + run * 7919 }), 200);
        const tag = `${v.key}/${pid}/Lauf ${run}`;
        if (v.sim.mode === 'cans') assert.strictEqual(r.cansDown, 6, tag + ': nicht alle Türme');
        else assert.strictEqual(r.winner, 0, tag + ': nicht gewonnen');
        assert.ok(r.time < 60, tag + ': dauert ' + r.time.toFixed(0) + ' s');
        if (v.sim.special) assert.ok(r.specials >= 1, tag + ': kein Spezialschlag');
      }
    }
  }
});
