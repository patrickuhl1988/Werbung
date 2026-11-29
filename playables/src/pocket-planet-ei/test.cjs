/* Prüft playables/pocket-planet-ei.html:  node --test playables/src/pocket-planet-ei/test.cjs
   Mit POCKET_PLANET="<Spielprojekt>" (Standard D:/Claude/Bridge) werden Regeln und Maße gegen
   scripts/ui/games/arrow_board.gd und arrow_draw.gd geprüft. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "pocket-planet-ei.html"), "utf8");
const js = /<script>\n"use strict";([\s\S]*?)<\/script>/.exec(html)[1];
const DATA = JSON.parse(/var DATA = (\{[\s\S]*?\});\n/.exec(js)[1]);
const code = js.replace(/var DATA = [\s\S]*?\};\n/, "");
const LEVELS = JSON.parse(fs.readFileSync(path.join(__dirname, "levels.json"), "utf8"));
const GAME = process.env.POCKET_PLANET || "D:/Claude/Bridge";
const haveGame = fs.existsSync(path.join(GAME, "scripts", "ui", "games", "arrow_board.gd"));
const skip = !haveGame && "Spielprojekt nicht gefunden (POCKET_PLANET setzen)";

/* Die Regel-Klasse der Anzeige, herausgelöst und in Node ausgeführt. */
function boardClass() {
  const src = /(var DIRS = [\s\S]*?)\/\* ---------- Zeichnen/.exec(code)[1];
  return new Function("clamp", src + "; return Board;")((v, a, b) => (v < a ? a : v > b ? b : v));
}

test("Skript ist gültiges JavaScript", () => { new Function(js); });

test("eine Datei, unter 1,2 MB, nichts wird nachgeladen", () => {
  const size = Buffer.byteLength(html);
  assert.ok(size < 1.2 * 1024 * 1024, "Größe " + size);
  assert.ok(!/https?:\/\/(?!play\.google\.com)[a-z]/i.test(code), "keine externen Adressen im Skript");
  assert.ok(!/https?:\/\/(?!play\.google\.com|www\.w3\.org)/i.test(html.replace(/<script>[\s\S]*<\/script>/, "")), "keine externen Adressen im HTML");
  assert.ok(!/<(link|img|script|iframe|audio|video)[^>]+(src|href)=/i.test(html), "keine nachgeladenen Dateien");
  assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie)\b/.test(code), "kein Netz, kein Speicher");
  assert.ok(!html.includes("/*__DATA__*/"), "Platzhalter ersetzt");
});

test("Bilder, Klänge und Schrift sind eingebettet", () => {
  const webp = (b) => Buffer.from(b, "base64").slice(8, 12).toString() === "WEBP";
  ["bg", "mo", "moHappy", "finger", "star", "icon", "planet"].forEach((k) => assert.ok(webp(DATA[k]), k));
  DATA.eggs.forEach((e) => ["egg", "nest", "baby"].forEach((k) => assert.ok(webp(e[k]), e.kind + " " + k)));
  const sounds = Object.keys(DATA.sfx).sort();
  assert.deepStrictEqual(sounds, ["arrow_blocked", "arrow_combo", "arrow_fail", "arrow_hint", "arrow_tap", "arrow_whoosh1", "arrow_whoosh2", "arrow_whoosh3", "arrow_win", "card_appear", "goal_done", "lifeform_new", "ui_tap"]);
  sounds.map((k) => DATA.sfx[k]).concat([DATA.music]).forEach((b64, i) => {
    const b = Buffer.from(b64, "base64");
    assert.ok(b.slice(0, 3).toString() === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0), "MP3 " + i);
  });
  assert.ok(Buffer.from(DATA.music, "base64").length > 100000, "Musikschleife");
  assert.strictEqual(Buffer.from(DATA.font, "base64").slice(0, 4).toString(), "wOF2");
});

test("sieben Sprachen, jeder Text vollständig", () => {
  const block = /var TEXT = (\{[\s\S]*?\n  \});/.exec(code)[1];
  const TEXT = new Function("return " + block)();
  assert.ok(code.includes('LANGS = ["de", "en", "es", "fr", "it", "nl", "pt"]'));
  Object.keys(TEXT).forEach((k) => {
    assert.strictEqual(TEXT[k].length, 7, k);
    TEXT[k].forEach((t) => assert.ok(Array.isArray(t) ? t.length === 3 && t.every((x) => x.length > 1) : t.length > 1, k));
  });
  ["hint", "freeMiss", "langhals", "raubechse", "newDex", "cta", "again", "pitch", "ad"].forEach((k) => assert.ok(TEXT[k], k));
  assert.strictEqual(TEXT.langhals[0], "Langhals-Baby");
  assert.strictEqual(TEXT.raubechse[0], "Raubechsen-Baby");
});

test("Brücke, Store-Ziel und Ton wie bei den anderen spielbaren Anzeigen", () => {
  ["wm:ready", "wm:cleared", "wm:cta", "wm:mute", "wm:pause", "wm:resume", "ReactNativeWebView", "id=de.bridgeroyale.app", 'Q.get("muted")', 'Q.get("lang")', "mraid.open", "FbPlayableAd", "dapi.openStoreUrl", 'game: "pocket-planet-ei"', "visibilitychange", "window.__ppQA"].forEach((s) => assert.ok(code.includes(s), s));
  assert.strictEqual((code.match(/type: "wm:cleared"/g) || []).length, 1, "wm:cleared nur an einer Stelle");
  assert.ok(html.includes("<!-- wm-embed -->") && html.includes("<!-- /wm-embed -->") && html.includes("<!-- wm-brand -->") && html.includes("<!-- /wm-brand -->"));
});

test("Level aus dem Generator, eingebettet wie in levels.json", () => {
  assert.deepStrictEqual(DATA.eggs.map((e) => e.kind), ["baby-langhals", "baby-raubechse"]);
  DATA.eggs.forEach((e) => {
    const lv = LEVELS[e.kind];
    assert.deepStrictEqual(e.arrows, lv.arrows, e.kind);
    assert.deepStrictEqual(e.solution, lv.solution, e.kind);
    assert.ok(e.arrows.length >= 6 && e.arrows.length <= 16, e.kind + ": " + e.arrows.length + " Pfeile");
    assert.ok(Math.max(e.rows, e.cols) <= 14, e.kind + " fingergroß");
    const seen = new Set();
    e.arrows.forEach((a) => a.cells.forEach((c) => { const k = c[0] + "," + c[1]; assert.ok(!seen.has(k), "Zelle doppelt " + k); seen.add(k); }));
  });
});

test("Regeln der Anzeige: Lösung geht auf, blockierte Pfeile bleiben liegen", () => {
  const Board = boardClass();
  DATA.eggs.forEach((e) => {
    const b = new Board(e);
    let t = 0;
    e.solution.forEach((id, i) => {
      const r = b.tap(id, (t += 0.5));
      assert.strictEqual(r, i === e.solution.length - 1 ? "won" : "exit", e.kind + " Pfeil " + id);
    });
    assert.strictEqual(b.best, e.solution.length, "Kombi über alle Pfeile");
    b.restart();
    const blocked = b.ids().filter((id) => !b.isFree(id));
    assert.ok(blocked.length > 0 && b.ids().some((id) => b.isFree(id)), "frei und blockiert zu Beginn");
    assert.strictEqual(b.tap(blocked[0], 1), "free_miss");
    assert.strictEqual(b.tap(blocked[0], 1.5), "repeat", "derselbe Pfeil in 1,2 s zählt nicht");
    assert.strictEqual(b.tap(blocked[0], 3), "miss");
    assert.strictEqual(b.hearts, 2);
    assert.ok(b.alive[blocked[0]], "blockierter Pfeil bleibt liegen");
    assert.strictEqual(b.tap(blocked[0], 5), "miss");
    assert.strictEqual(b.tap(blocked[0], 7), "lost");
    b.secondChance(8);
    assert.strictEqual(b.hearts, 3);
    assert.strictEqual(b.status, "playing");
    /* der Finger zeigt immer auf einen freien Pfeil */
    for (let n = 0; b.left() > 0; n++) { const id = b.next(); assert.ok(b.isFree(id)); b.tap(id, 10 + n); }
  });
});

test("Regeln und Maße wie scripts/ui/games/arrow_board.gd und arrow_draw.gd", { skip }, () => {
  const ab = fs.readFileSync(path.join(GAME, "scripts", "ui", "games", "arrow_board.gd"), "utf8");
  const ad = fs.readFileSync(path.join(GAME, "scripts", "ui", "games", "arrow_draw.gd"), "utf8");
  const es = fs.readFileSync(path.join(GAME, "scripts", "ui", "games", "egg_session.gd"), "utf8");
  [["SECOND_CHANCE := 3", "SECOND_CHANCE = 3"], ["REPEAT_WINDOW := 1.2", "REPEAT_WINDOW = 1.2"], ["WIN_DELAY := 0.9", "WIN_DELAY = 0.9"],
   ["WRONG_TIME := 0.42", "WRONG_TIME = 0.42"], ["BLOCKER_TIME := 2.8", "BLOCKER_TIME = 2.8"], ["COMBO_WINDOW := 5.0", "COMBO_WINDOW = 5.0"],
   ["COMBO_STEP := 5", "COMBO_STEP = 5"], ["clampf(exit_distance(id) / 300.0, 0.65, 1.6)", "clamp(this.exitDistance(id) / 300, .65, 1.6)"],
   ["return (steps * Vector2(d).length() + length + 1.5) * cell_size()", "(steps * Math.hypot(d[0], d[1]) + len + 1.5) * this.cs()"],
   ["var best_d := 0.7 * s", "bestD = .7 * s"]].forEach(([a, b]) => assert.ok(ab.includes(a) && code.includes(b), b));
  [["SHAFT := 0.1", "SHAFT = .1"], ["TAIL := 0.36", "TAIL = .36"], ["CORNER := 0.45", "CORNER = .45"], ["TIP := 0.48", "TIP = .48"],
   ["HEAD_LEN := 0.4", "HEAD_LEN = .4"], ["HEAD_HALF := 0.25", "HEAD_HALF = .25"], ["NOTCH := 0.13", "NOTCH = .13"],
   ['WARM := Color("C8701E")', 'WARM = hex("#C8701E")'], ['HINT := Color("955900")', 'HINT = hex("#955900")'],
   ["return 1.0 - cos(k * PI / 2.0) * (1.0 - 0.02 * sin(k * PI))", "1 - Math.cos(k * PI / 2) * (1 - .02 * Math.sin(k * PI))"],
   ["INK.lerp(WARM, clampf(float(combo) / 15.0, 0.0, 1.0) * 0.85)", "mix(INK, WARM, clamp(combo / 15, 0, 1) * .85)"],
   ["sin(k * 55.0) * s * 0.16", "Math.sin(k * 55) * s * .16"]].forEach(([a, b]) => assert.ok(ad.includes(a) && code.includes(b), b));
  [["const CRACK_TIME := 1.5", "phaseT >= 1.5"], ['Sfx.play("arrow_whoosh%d" % _whoosh, 0.0, 1.0 + minf(combo, 14) * 0.022)', '1 + Math.min(combo, 14) * .022'],
   ["var booms := [1.9, 2.3, 2.75, 3.3]", "[1.9, 2.3, 2.75, 3.3]"]].forEach(([a, b]) => assert.ok(es.includes(a) && code.includes(b), b));
  const egg = JSON.parse(fs.readFileSync(path.join(GAME, "data", "balance.json"), "utf8")).minigames.games.egg;
  assert.ok(egg.per_arrow === 1 && egg.reward === 14 && code.includes("total = eggEnergy + 14"), "Energie: 1 je Pfeil + 14 fürs Schlüpfen");
  assert.ok(egg.habitats.some((h) => h.egg === "moos" && h.kinds.includes("baby-langhals")) && egg.habitats.some((h) => h.egg === "sand" && h.kinds.includes("baby-raubechse")), "Ei passt zur Art");
});
