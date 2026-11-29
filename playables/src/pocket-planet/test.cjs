/* Prüft playables/pocket-planet.html:  node --test playables/src/pocket-planet/test.cjs
   Mit POCKET_PLANET_GAME="<Spielprojekt>" (Standard D:/Claude/Bridge) werden Texte und Namen gegen das Spiel geprüft. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "pocket-planet.html"), "utf8");
const js = /<script>\n"use strict";([\s\S]*?)<\/script>/.exec(html)[1];
const DATA = JSON.parse(/var DATA = (\{[\s\S]*?\});\n/.exec(js)[1]);
const code = js.replace(/var DATA = [\s\S]*?\};\n/, "");
const GAME = process.env.POCKET_PLANET_GAME || "D:/Claude/Bridge";
const haveGame = fs.existsSync(path.join(GAME, "data", "i18n", "en.tres"));
const skip = !haveGame && "Spielprojekt nicht gefunden (POCKET_PLANET_GAME setzen)";
const b64 = (s) => Buffer.from(s, "base64");
const isWebp = (s) => { const b = b64(s); return b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP"; };
const isMp3 = (s) => { const b = b64(s); return b.slice(0, 3).toString() === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0); };

test("Skripte sind gültiges JavaScript", () => {
  new Function(js);
  [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m) => new Function(m[1]));
});

test("eine Datei, unter 1,2 MB (Ziel 800 KB), nichts wird nachgeladen", () => {
  const size = Buffer.byteLength(html);
  assert.ok(size < 1200 * 1024, "Größe " + size);
  assert.ok(size < 820 * 1024, "über dem Ziel: " + size);
  assert.ok(!/https?:\/\/(?!play\.google\.com\/store\/apps\/details\?id=de\.bridgeroyale\.app)[a-z]/i.test(html), "keine externen Adressen außer dem Store");
  assert.ok(!/<(link|img|script|iframe|audio|video|source)[^>]+(src|href)=/i.test(html), "keine nachgeladenen Dateien");
  assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|WebSocket)\b/.test(code), "kein Netz, kein Speicher");
  assert.ok(!html.includes("/*__DATA__*/") && !/__[A-Z]+__/.test(html.replace(/__ppQA/g, "")), "alle Platzhalter ersetzt");
});

test("Karten, Bilder, Klänge, Schrift und Symbol sind eingebettet", () => {
  ["fels", "ozean", "gruen", "mask", "clouds"].forEach((k) => assert.ok(isWebp(DATA.maps[k]), "Karte " + k));
  assert.ok(isWebp(DATA.atlas), "Atlas");
  assert.strictEqual(DATA.boxes.length, DATA.nPlants + DATA.animalNames.length, "Atlas-Zellen");
  DATA.boxes.forEach((b, i) => assert.ok(b.length === 4 && b[2] > 20 && b[3] > 20, "Zelle " + i));
  ["dark", "light"].forEach((k) => assert.ok(isWebp(DATA.bg[k]), "Hintergrund " + k));
  ["ruhig", "froh", "staunend"].forEach((k) => assert.ok(isWebp(DATA.mo[k]), "Mo " + k));
  ["regen", "funke", "tiere", "hand", "swipe"].forEach((k) => assert.ok(isWebp(DATA.ui[k]), "Bild " + k));
  assert.deepStrictEqual(Object.keys(DATA.sfx).sort(), ["card_appear", "card_choose", "epoch_complete", "goal_done", "life_spark", "lifeform_new", "rain", "ui_tap", "waves"]);
  Object.keys(DATA.sfx).forEach((k) => { assert.ok(isMp3(DATA.sfx[k]), "MP3 " + k); assert.ok(code.includes('"' + k + '"') || code.includes(k + ":"), "Klang benutzt: " + k); });
  assert.ok(isMp3(DATA.music), "Musik");
  assert.ok(b64(DATA.music).length > 80 * 1024, "Musikschleife lang genug");
  assert.strictEqual(b64(DATA.font).slice(0, 4).toString(), "wOF2", "Schrift");
  assert.ok(isWebp(DATA.icon), "Symbol");
});

test("Plätze: Pflanzen und Tiere rund um den Planeten", () => {
  const P = DATA.places;
  assert.ok(P.plants.length >= 80, "Pflanzen " + P.plants.length);
  assert.ok(P.animals.length >= 10, "Tiere " + P.animals.length);
  const sectors = new Set(P.animals.map((a) => Math.floor((a[0] + Math.PI) / (Math.PI / 3))));
  assert.ok(sectors.size >= 5, "Tiere auf allen Seiten");
  P.plants.concat(P.animals).forEach((p) => assert.ok(Math.abs(p[0]) <= Math.PI + 1e-6 && Math.abs(p[1]) < 1.2, "Länge/Breite"));
  P.plants.forEach((p) => assert.ok(p[2] < DATA.nPlants, "Pflanzenart"));
  P.animals.forEach((p) => assert.ok(p[2] < DATA.animalNames.length, "Tierart"));
});

test("sieben Sprachen, jeder Text vollständig", () => {
  const block = /var TEXT = (\{[\s\S]*?\n  \});/.exec(code)[1];
  const TEXT = new Function("return " + block)();
  assert.ok(code.includes('LANGS = ["de", "en", "es", "fr", "it", "nl", "pt"]'));
  const full = (v) => (Array.isArray(v) ? v.length > 0 && v.every(full) : typeof v === "string" && v.length > 1);
  Object.keys(TEXT).forEach((k) => {
    assert.strictEqual(TEXT[k].length, 7, k);
    TEXT[k].forEach((t, i) => assert.ok(full(t) || k === "mo", k + " " + i));
    const shape = JSON.stringify(TEXT[k][0], (key, v) => (typeof v === "string" ? 0 : v));
    TEXT[k].forEach((t, i) => assert.strictEqual(JSON.stringify(t, (key, v) => (typeof v === "string" ? 0 : v)), shape, k + " Form " + i));
  });
  ["era", "goals", "cards", "coach", "hello", "water", "forest", "animals", "alive", "cta", "again", "pitch", "ad", "play", "sound"].forEach((k) => assert.ok(TEXT[k], k));
  assert.strictEqual(TEXT.cta[0], "Pocket Planet kostenlos spielen");
});

test("Brücke, Store-Ziel und Ton wie bei den anderen spielbaren Anzeigen", () => {
  ["wm:ready", "wm:cleared", "wm:cta", "wm:mute", "wm:pause", "wm:resume", "ReactNativeWebView", "parent.postMessage(m, \"*\")", "id=de.bridgeroyale.app", 'Q.get("muted")', 'Q.get("lang")', 'Q.get("qa")', 'Q.get("speed")', "mraid.open", "FbPlayableAd.onCTAClick", "dapi.openStoreUrl", "window.open(STORE", 'game: "pocket-planet"', "visibilitychange", "JSON.parse(m)", "__ppQA"].forEach((s) => assert.ok(code.includes(s), s));
  assert.strictEqual((code.match(/type: "wm:cleared"/g) || []).length, 1, "wm:cleared nur an einer Stelle");
  assert.ok(/clearedSent = true; send\(\{ type: "wm:cleared"/.test(code), "wm:cleared nur einmal");
  assert.ok(/setTimeout\(ready, 300\)/.test(code), "wm:ready spätestens nach 300 ms");
  assert.ok(html.includes("<!-- wm-embed -->") && html.includes("<!-- /wm-embed -->") && html.includes("<!-- wm-brand -->") && html.includes("<!-- /wm-brand -->"), "wm-Blöcke");
  assert.ok(/\.wm-embed #cta-top/.test(html), "Install-Knopf entfällt eingebettet");
  assert.ok(/new \(window\.AudioContext/.test(code) && /function touched\(\) \{[^}]*wake\(\)/.test(code), "Ton erst nach einer Nutzeraktion");
  assert.ok(/if \(idle > wait\) startAuto/.test(code) && code.includes("autoUsed ? 3.5 : 6"), "Selbstspiel nach 6 s, dann 3,5 s");
});

test("Texte und Namen wie im Spiel", { skip }, () => {
  const en = fs.readFileSync(path.join(GAME, "data", "i18n", "en.tres"), "utf8");
  const story = fs.readFileSync(path.join(GAME, "data", "story.json"), "utf8");
  const epochs = fs.readFileSync(path.join(GAME, "data", "epochs.json"), "utf8");
  ["Urplanet", "Ozeane & Atmosphäre", "Erstes Leben", "Komplexe Tierwelt"].forEach((n) => { assert.ok(epochs.includes('"' + n + '"'), n); assert.ok(code.includes('"' + n + '"'), n); });
  ["Oh! Hallo. Ich bin Mo. Ich kreise schon so lange allein … Darf ich dir zusehen?", "Wasser! Ich kann mich darin glitzern sehen.", "Ein Wald! Ich hatte ganz vergessen, wie schön Bäume sind."].forEach((t) => { assert.ok(story.includes(t), t); assert.ok(code.includes(t), t); });
  ['"Funke": "Life spark"', '"Ozeane & Atmosphäre": "Oceans & atmosphere"', '"Komplexe Tierwelt": "Complex animal life"'].forEach((t) => assert.ok(en.includes(t), t));
  ["Life spark", "Oceans & atmosphere", "Complex animal life", "Primordial world"].forEach((t) => assert.ok(code.includes('"' + t + '"'), t));
  const atlas = JSON.parse(fs.readFileSync(path.join(GAME, "assets", "props", "animals-atlas.json"), "utf8"));
  DATA.animalNames.forEach((n) => assert.ok(atlas.names.includes(n), n));
  assert.ok(fs.readFileSync(path.join(GAME, "assets", "audio", "music", "QUELLEN.md"), "utf8").includes("radio_3_funkenflug.ogg"), "Musikquelle");
});
