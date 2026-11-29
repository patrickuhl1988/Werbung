// Statische Prüfung der gebauten SILK-FLOW-Anzeigen. Aufruf (Werbung-Repo): node playables/src/silk-flow/test.cjs [parade arrows wind light patchwork sails]
// Den Ablauf im Browser prüft qa-host.html (?ad=…&auto=1) bzw. <anzeige>.html?qa=auto.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const here = __dirname;
const repo = path.resolve(here, '..', '..', '..');
const ads = process.argv.slice(2).length ? process.argv.slice(2) : ['parade', 'arrows', 'wind', 'light', 'patchwork', 'sails'];
const LANGS = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pt'];
const STORE = 'https://play.google.com/store/apps/details?id=com.silkflow.game';
const kit = fs.readFileSync(path.join(here, 'kit', 'kit.js'), 'utf8');

function table(src, name) {
  const m = src.match(new RegExp('var ' + name + ' = (\\{[\\s\\S]*?\\n\\});'));
  assert.ok(m, name + '-Tabelle fehlt');
  return new Function('return ' + m[1])();
}

let total = 0;
for (const ad of ads) {
  const cfg = JSON.parse(fs.readFileSync(path.join(here, ad, 'ad.json'), 'utf8'));
  const file = path.join(repo, 'playables', cfg.out);
  if (!fs.existsSync(file)) { console.log(`${ad}: ${cfg.out} noch nicht gebaut – übersprungen`); continue; }
  const html = fs.readFileSync(file, 'utf8');
  const src = fs.readFileSync(path.join(here, ad, 'game.js'), 'utf8');
  let checks = 0;
  const ok = (cond, msg) => { assert.ok(cond, `${ad}: ${msg}`); checks++; };

  const bytes = Buffer.byteLength(html);
  ok(bytes <= 700 * 1024, `Datei zu groß: ${bytes} Bytes`);
  // Eine Datei: nichts wird nachgeladen. Einzige Adresse ist der Store-Link für den CTA-Fallback.
  const urls = html.match(/https?:\/\/[^\s"'`)<>\\]+/g) || [];
  for (const u of urls) ok(u === STORE || u === 'http://www.w3.org/2000/svg', `unerwartete Adresse: ${u}`);
  ok(!/<script[^>]+src=/i.test(html) && !/<link[^>]+href=/i.test(html), 'keine externen Skripte oder Stylesheets');
  ok(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|indexedDB/.test(html), 'kein Netz, kein Tracking, kein Speicher');

  // Brücke wie die übrigen Anzeigen, Einbettung ohne eigene Install-Leiste, JOCULUS-Schriftzug, Musik
  for (const t of ['wm:ready', 'wm:cta', 'wm:cleared', 'wm:mute', 'wm:pause', 'wm:resume', 'ReactNativeWebView', 'mraid', 'FbPlayableAd', 'dapi']) ok(html.includes(t), `Brücke fehlt: ${t}`);
  ok(html.includes(`"game": "${cfg.game}"`) || html.includes(`"game":"${cfg.game}"`), 'Spiel-ID in den Nachrichten');
  ok(html.includes('<!-- wm-embed -->') && html.includes('.wm-embed #ctaTop{display:none!important}'), 'eingebettet: kein eigener Store-Knopf oben');
  ok(html.includes('<!-- wm-brand -->') && html.includes('>JOCULUS</div>'), 'JOCULUS-Schriftzug');
  ok(/<!-- joculus-music -->[\s\S]*var B64 = "[A-Za-z0-9+/=]{20000,}", VOL = 0\.\d+;/.test(html), 'Hintergrundmusik mit Lautstärke');
  ok(html.includes('id="sound"') && html.includes("setAttribute('aria-pressed'"), 'Ton-Knopf steuert auch die Musik (aria-pressed)');
  ok(/SF\.cleared\(/.test(src) && /SF\.showEnd\(/.test(src) && /SF\.ready\(/.test(src), 'Spiel meldet ready, cleared und zeigt die Endkarte');
  ok(!/Punkte|points|score/i.test(JSON.stringify(table(src, 'TEXT'))), 'keine Punkte – die Währung heißt Lichtsplitter');

  // Texte: 7 Sprachen, gleiche Schlüssel, nichts leer (gemeinsame und spielspezifische)
  for (const [name, T] of [['COMMON', table(kit, 'COMMON')], ['TEXT', table(src, 'TEXT')]]) {
    ok(LANGS.every(l => T[l]) && Object.keys(T).length === LANGS.length, `${name}: Sprachen ${Object.keys(T)}`);
    const keys = Object.keys(T.en).sort().join();
    for (const l of LANGS) {
      ok(Object.keys(T[l]).sort().join() === keys, `${name}.${l}: Schlüssel weichen ab`);
      for (const k of Object.keys(T[l])) ok(typeof T[l][k] === 'string' && T[l][k].trim().length > 0, `${name}.${l}.${k} leer`);
    }
  }
  ok(table(src, 'TEXT').de.title && table(src, 'TEXT').en.title, 'Spielname (title) vorhanden');

  // Alle Bilder und Klänge, die der Code benutzt, sind eingebettet
  const assets = JSON.parse(html.match(/window\.__SF_ASSETS__=(\{.*?\});window\.__SF_SOUNDS__/)[1]);
  const sounds = JSON.parse(html.match(/window\.__SF_SOUNDS__=(\{.*?\});/)[1]);
  for (const k of ['icon', 'endArt']) ok(assets[k] && assets[k].startsWith('data:image/webp;base64,'), `Bild fehlt: ${k}`);
  for (const m of src.matchAll(/\bA\.([A-Za-z0-9_]+)/g)) ok(assets[m[1]], `Bild fehlt: ${m[1]}`);
  for (const m of src.matchAll(/(?:SF\.IMG|IMG)\[['"]([A-Za-z0-9_]+)['"]\]/g)) ok(assets[m[1]], `Bild fehlt: ${m[1]}`);
  for (const m of (src + kit).matchAll(/sfx\('([A-Za-z0-9_]+)'\s*[,)]/g)) ok(sounds[m[1]] && sounds[m[1]].startsWith('data:audio/mpeg;base64,'), `Klang fehlt: ${m[1]}`);
  const praise = kit.match(/var PRAISE = (\{[\s\S]*?\});/)[1];
  for (const w of [...praise.matchAll(/'([A-Za-z]+)'/g)].map(x => x[1]).concat(['Double', 'Triple'])) ok(sounds['v' + w], `Lob-Stimme fehlt: ${w}`);

  total += checks;
  console.log(`${ad}: ${checks} Prüfungen ok, ${(bytes / 1024).toFixed(1)} KB, ${Object.keys(assets).length} Bilder, ${Object.keys(sounds).length} Klänge`);
}
console.log(`SILK_FLOW_PLAYABLES_PASS: ${total} Prüfungen`);
