/* Prüft playables/pocket-planet-fossil.html:  node --test playables/src/pocket-planet-fossil/test.cjs
   Mit POCKET_PLANET_GAME="<Pocket-Planet-Projekt>" (Standard D:/Claude/Bridge) werden Farben, Texte und Bilder gegen das Spiel geprüft. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "pocket-planet-fossil.html"), "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const js = scripts[scripts.length - 1];
const DATA = JSON.parse(/var DATA = (\{[\s\S]*?\});\n/.exec(js)[1]);
const code = js.replace(/var DATA = [\s\S]*?\};\n/, "");
const GAME = process.env.POCKET_PLANET_GAME || "D:/Claude/Bridge";
const haveGame = fs.existsSync(path.join(GAME, "scripts", "ui", "games", "fossil_session.gd"));
const skip = !haveGame && "Spielprojekt nicht gefunden (POCKET_PLANET_GAME setzen)";

test("Skripte sind gültiges JavaScript", () => { scripts.forEach((s) => new Function(s)); });

test("eine Datei, unter 800 KB, nichts wird nachgeladen", () => {
  const size = Buffer.byteLength(html);
  assert.ok(size < 800 * 1024, "Größe " + size);
  assert.ok(!/https?:\/\/(?!play\.google\.com)[a-z]/i.test(html.replace(/data:[^"')]+/g, "")), "keine externen Adressen");
  assert.ok(!/<(link|script|iframe)[^>]+(src|href)=/i.test(html), "keine nachgeladenen Dateien");
  assert.ok(!/<img[^>]+src="(?!data:|' \+ webp)/i.test(html), "Bilder nur eingebettet");
  assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie)\b/.test(code), "kein Netz, kein Speicher");
  assert.ok(!/__[A-Z]+__/.test(html), "alle Platzhalter ersetzt");
});

test("Bilder, Klänge, Musik und Schrift sind eingebettet", () => {
  ["slab", "fussspur", "farnblatt", "ei", "card", "mo", "hand", "planet", "icon"].forEach((k) => {
    const b = Buffer.from(DATA.img[k], "base64");
    assert.strictEqual(b.slice(8, 12).toString(), "WEBP", k);
  });
  assert.deepStrictEqual(Object.keys(DATA.sfx).sort(), ["brush", "card_appear", "card_choose", "goal_done", "life_spark", "lifeform_new", "ui_tap"]);
  Object.keys(DATA.sfx).concat(["music"]).forEach((k) => {
    const b = Buffer.from(k === "music" ? DATA.music : DATA.sfx[k], "base64");
    assert.ok(b.slice(0, 3).toString() === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), "MP3 " + k);
  });
  assert.ok(Buffer.from(DATA.music, "base64").length > 100 * 1024, "Musikschleife ~36 s");
  assert.strictEqual(Buffer.from(DATA.font, "base64").slice(0, 4).toString(), "wOF2");
});

test("sieben Sprachen, jeder Text vollständig", () => {
  const block = /var TEXT = (\{[\s\S]*?\n  \});/.exec(code)[1];
  const TEXT = new Function("return " + block)();
  assert.ok(code.includes('LANGS = ["de", "en", "es", "fr", "it", "nl", "pt"]'));
  Object.keys(TEXT).forEach((k) => {
    assert.strictEqual(TEXT[k].length, 7, k);
    TEXT[k].forEach((t) => assert.ok(Array.isArray(t) ? t.length === 2 && t.every((x) => x.length > 1) : t.length > 1, k));
  });
  ["title", "goal", "find", "fussspur", "farnblatt", "ei", "newdex", "book", "mo", "cta", "again", "pitch", "ad"].forEach((k) => assert.ok(TEXT[k], k));
  TEXT.find.forEach((t) => assert.ok(t.includes("%s"), "Fund-Text mit Platzhalter"));
  assert.strictEqual(TEXT.cta[0], "Pocket Planet kostenlos spielen");
  assert.strictEqual(TEXT.book[0], "Tierbuch");
});

test("Brücke, Store-Ziel und Ton wie bei den anderen spielbaren Anzeigen", () => {
  ["wm:ready", "wm:cleared", "wm:cta", "wm:mute", "wm:pause", "wm:resume", "ReactNativeWebView", "parent.postMessage(m, \"*\")",
    "https://play.google.com/store/apps/details?id=de.bridgeroyale.app", 'Q.get("muted")', 'Q.get("lang")', 'Q.get("qa")', 'Q.get("speed")',
    "mraid.open", "FbPlayableAd", "dapi.openStoreUrl", "window.open(STORE", 'game: "pocket-planet-fossil"', "visibilitychange", "__ppQA"].forEach((s) => assert.ok(code.includes(s), s));
  assert.strictEqual((code.match(/type: "wm:cleared"/g) || []).length, 1, "wm:cleared nur an einer Stelle");
  assert.ok(/if \(!clearedSent\)/.test(code), "wm:cleared nur einmal");
  assert.ok(/setTimeout\(ready, 300\)/.test(code), "wm:ready spätestens nach 300 ms");
  assert.ok(html.includes("<!-- wm-embed -->") && html.includes("<!-- /wm-embed -->") && html.includes("<!-- wm-brand -->") && html.includes("JOCULUS"));
  assert.ok(/\.wm-embed #cta-top,\.wm-embed #ad\{display:none!important\}/.test(html), "eingebettet ohne eigene Install-Leiste");
});

test("Fundstelle wie scripts/ui/games/fossil_session.gd", { skip }, () => {
  const gd = fs.readFileSync(path.join(GAME, "scripts", "ui", "games", "fossil_session.gd"), "utf8");
  assert.ok(gd.includes("Color(0.46, 0.33, 0.21).lerp(Color(0.62, 0.47, 0.31), v)") && code.includes("lerp(117, 158, v)") && code.includes("lerp(84, 120, v)") && code.includes("lerp(54, 79, v)"), "Erdfarben");
  assert.ok(gd.includes('Sfx.play("goal_done")') && code.includes('cue("goal_done")'), "Fundklang");
  assert.ok(gd.includes('tr("Fund: %s")') && gd.includes('tr("Eine Fundstelle")') && gd.includes('tr("Wische die Erde mit dem Finger weg.")'));
  const album = fs.readFileSync(path.join(GAME, "scripts", "ui", "games", "game_album.gd"), "utf8");
  ['"fussspur": "Fußspur"', '"farnblatt": "Farnabdruck"', '"ei": "Versteinertes Ei"'].forEach((s) => assert.ok(album.includes(s), s));
  const en = fs.readFileSync(path.join(GAME, "data", "i18n", "en.tres"), "utf8");
  ['"Eine Fundstelle": "A dig site"', '"Wische die Erde mit dem Finger weg.": "Wipe the earth away with your finger."', '"Tierbuch": "Animal Book"', '"Langhälse": "Long-necks"'].forEach((s) => assert.ok(en.includes(s), s));
  const dex = fs.readFileSync(path.join(GAME, "data", "dex.json"), "utf8");
  assert.ok(/"n": 23, "id": "urzeit-langhals"[^\n]*"habitat": "land", "diet": "plant"/.test(dex), "Tierbuch Nr. 23 Langhälse, Land, Pflanzen");
});
