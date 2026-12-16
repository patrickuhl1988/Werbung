#!/usr/bin/env node
/* QA für halt-still-ruecken in headless Edge (Chrome DevTools Protocol, ohne Zusatzpakete).
   Abgeleitet von playables/src/pocket-planet-common/kit-qa.cjs (dort unverändert).

     node playables/src/halt-still-ruecken/qa.cjs [--shots <ordner>] [--sizes 360x540,844x390] [--lang de] [--at 1,4,12,30]
     node playables/src/halt-still-ruecken/qa.cjs --pointer [--shots <ordner>] [--sizes 390x844]

   Ohne --pointer: lädt die Anzeige wie in der App (ReactNativeWebView-Brücke, eingebettet, Touch an) mit ?qa=auto,
   Bildschirmfotos zu den Zeitpunkten --at, prüft: keine JS-Fehler, wm:ready, wm:cleared, Endkarte vollständig im Bild,
   nichts aus der Kopfzeile ragt heraus.
   Mit --pointer: echte Touch-Eingaben per CDP – Tippen auf einen kleinen Pickel, Wischen über eine Kette, Halten eines
   großen Pickels (Fotos mitten im Drücken und im Sprudeln), zu frühes Loslassen, dann Selbstspiel bis zum Ende,
   Vorher/Nachher-Regler ziehen und Store-Knopf (wm:cta). */
"use strict";
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf("--" + name); return i >= 0 ? argv[i + 1] : def; };
const ID = "halt-still-ruecken";
const FILE = path.resolve(__dirname, "..", "..", ID + ".html");
const SHOTS = opt("shots", null) && path.resolve(opt("shots"));
const POINTER = argv.includes("--pointer");
const SIZES = opt("sizes", POINTER ? "390x844" : "360x540,320x420,390x844,510x360,844x390,1024x600").split(",").map((s) => s.split("x").map(Number));
const LANG = opt("lang", "de");
const AT = opt("at", "1,4,10,20,30").split(",").map(Number);
const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function json(url) {
  for (let i = 0; i < 200; i++) { try { return await (await fetch(url)).json(); } catch { await sleep(250); } }
  throw new Error("DevTools nicht erreichbar");
}
function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { const { res, rej } = pending.get(msg.id); pending.delete(msg.id); msg.error ? rej(new Error(msg.error.message)) : res(msg.result); }
    else listeners.forEach((fn) => fn(msg));
  };
  return new Promise((resolve) => ws.onopen = () => resolve({
    send: (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); }),
    on: (fn) => listeners.push(fn), close: () => ws.close()
  }));
}

(async () => {
  if (!fs.existsSync(FILE)) { console.error("fehlt: " + FILE); process.exit(2); }
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), "hsqa-"));
  const proc = spawn(EDGE, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--autoplay-policy=no-user-gesture-required", "--no-first-run", "--disable-gpu-sandbox", "about:blank"], { stdio: "ignore" });
  let PORT = 0, failed = 0;
  try {
    const portFile = path.join(prof, "DevToolsActivePort");
    for (let i = 0; i < 240 && !PORT; i++) { try { PORT = parseInt(fs.readFileSync(portFile, "utf8"), 10) || 0; } catch { /* noch nicht da */ } if (!PORT) await sleep(250); }
    if (!PORT) throw new Error("Edge hat keinen DevTools-Port gemeldet");
    const targets = await json(`http://127.0.0.1:${PORT}/json`);
    const cdp = await connect(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
    const errors = [];
    cdp.on((m) => {
      if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value || a.description).join(" "));
    });
    await cdp.send("Runtime.enable"); await cdp.send("Page.enable");
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__msgs=[];window.ReactNativeWebView={postMessage:function(s){window.__msgs.push(JSON.parse(s))}};" });
    const ev = async (expr) => (await cdp.send("Runtime.evaluate", { returnByValue: true, expression: expr })).result.value;
    const shot = async (name) => { if (!SHOTS) return; const s = await cdp.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(SHOTS, name + ".png"), Buffer.from(s.data, "base64")); };
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
    const state = () => ev("__ppQA.state()");
    const url = "file:///" + FILE.replace(/\\/g, "/") + "?lang=" + LANG + (POINTER ? "" : "&qa=auto");
    for (const [w, h] of SIZES) {
      errors.length = 0;
      const tag = `${ID}-${w}x${h}`;
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      await cdp.send("Page.navigate", { url });
      await sleep(900);
      const problems = [];
      const t0 = Date.now();
      if (POINTER) {
        const log = [];
        await sleep(600); await shot(tag + "-p0-hinweis");
        let tg = await ev("__ppQA.targets()");
        const cx = w / 2, cy = h * .6;
        const smalls = tg.filter((t) => t.kind < 2).sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy));
        // 1) Tippen
        const s0 = smalls[0];
        await touch("touchStart", s0.x, s0.y); await sleep(60); await touch("touchEnd");
        await sleep(120);
        let st = await state(); log.push("tippen→" + st.popped); if (st.popped !== 1) problems.push("Tippen hat nicht geploppt (" + st.popped + ")");
        await shot(tag + "-p1-tipp");
        // 2) Wischen über eine Kette aus 3 kleinen Pickeln
        tg = await ev("__ppQA.targets()");
        let rest = tg.filter((t) => t.kind < 2);
        const chain = [rest[0]]; rest = rest.slice(1);
        while (chain.length < 3 && rest.length) { const l = chain[chain.length - 1]; rest.sort((a, b) => Math.hypot(a.x - l.x, a.y - l.y) - Math.hypot(b.x - l.x, b.y - l.y)); chain.push(rest.shift()); }
        await touch("touchStart", chain[0].x - 10, chain[0].y);
        for (let i = 1; i < chain.length; i++) for (let k = 1; k <= 8; k++) { await touch("touchMove", chain[i - 1].x + (chain[i].x - chain[i - 1].x) * k / 8, chain[i - 1].y + (chain[i].y - chain[i - 1].y) * k / 8); await sleep(16); }
        await touch("touchEnd"); await sleep(100);
        const before = st.popped; st = await state(); log.push("wischen→" + st.popped + " combo " + st.combo);
        if (st.popped < before + 3) problems.push("Wischen hat nicht alle 3 geploppt (" + (st.popped - before) + ")");
        await shot(tag + "-p2-wisch");
        // 3) zu früh loslassen
        tg = await ev("__ppQA.targets()");
        const big = tg.find((t) => t.kind === 2);
        await touch("touchStart", big.x, big.y); await sleep(380); await shot(tag + "-p3-drueck-frueh"); await touch("touchEnd"); await sleep(120);
        const bubble = await ev("document.getElementById('bubble').classList.contains('on') ? document.getElementById('bubble').textContent : ''");
        st = await state(); log.push("früh los→" + st.popped + " Hinweis „" + bubble + "“");
        if (st.popped !== before + 3) problems.push("großer Pickel ist trotz frühem Loslassen geploppt");
        if (!bubble) problems.push("kein Hinweis nach frühem Loslassen");
        // 4) Halten bis zum Pop
        await sleep(500);
        await touch("touchStart", big.x, big.y); await sleep(700); await shot(tag + "-p4-druck");
        for (let i = 0; i < 40; i++) { st = await state(); if (st.popped > before + 3) break; await sleep(25); }
        await shot(tag + "-p5-pop");
        log.push("halten→" + st.popped);
        if (st.popped !== before + 4) problems.push("Halten hat den großen Pickel nicht geploppt");
        await sleep(250); await shot(tag + "-p6-sprudeln");
        await touch("touchEnd"); await sleep(550); await shot(tag + "-p7-sprudeln2");
        await sleep(900); await shot(tag + "-p8-danach");
        // 5) Selbstspiel übernimmt nach 5 s ohne Eingabe
        await sleep(5600); st = await state(); log.push("Selbstspiel " + (st.auto ? "an" : "AUS"));
        if (!st.auto) problems.push("Selbstspiel startet nicht nach 5 s");
        await shot(tag + "-p9-selbst");
        // 6) Regler ziehen, sobald Vorher/Nachher läuft
        for (let i = 0; i < 400; i++) { st = await state(); if (st.phase === "slider") break; await sleep(100); }
        if (st.phase !== "slider") problems.push("kein Vorher/Nachher");
        else {
          await sleep(150);
          await touch("touchStart", w * .3, h * .6); for (let k = 1; k <= 10; k++) { await touch("touchMove", w * (.3 + k * .04), h * .6); await sleep(20); }
          await shot(tag + "-p10-regler"); await touch("touchEnd");
          st = await state(); log.push("Regler " + st.slider);
          if (!(st.slider > .6)) problems.push("Regler folgt dem Finger nicht (" + st.slider + ")");
        }
        for (let i = 0; i < 100; i++) { if (await ev("document.getElementById('result').classList.contains('in')")) break; await sleep(100); }
        await sleep(700); await shot(tag + "-p11-ende");
        const r = await ev("(() => { const b = document.getElementById('r-cta').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })()");
        await touch("touchStart", r[0], r[1]); await sleep(50); await touch("touchEnd"); await sleep(200);
        const msgs = await ev("__msgs.map(m => m.type)");
        log.push("msgs " + msgs.join(","));
        if (!msgs.includes("wm:cta")) problems.push("Endkarten-Knopf sendet kein wm:cta");
        if (msgs.filter((m) => m === "wm:cleared").length !== 1) problems.push("wm:cleared nicht genau einmal");
        console.log("  " + log.join(" | "));
      } else {
        let k = 0;
        while (k < AT.length) {
          const el = (Date.now() - t0) / 1000;
          if (el >= AT[k]) { await shot(`${tag}-${String(AT[k]).padStart(2, "0")}s`); k++; } else await sleep(80);
          if (el > Math.max(...AT) + 20) break;
        }
        for (let i = 0; i < 450; i++) {
          if (await ev(`!!(__msgs.some(m => m.type === "wm:cleared") && document.getElementById("result").classList.contains("in"))`)) { await sleep(800); break; }
          await sleep(200);
        }
      }
      const v = await ev(`(() => { const q = __ppQA.state(); const c = document.getElementById("card"); const r = c && c.getBoundingClientRect();
        const over = [...document.querySelectorAll("#hud *")].filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width && cs.opacity !== "0" && cs.display !== "none" && (b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.left < -1 || b.top < -1); }).map(e => e.id || e.className).slice(0, 5);
        return { q, msgs: __msgs.map(m => m.type), card: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null, shown: document.getElementById("result").classList.contains("in"), over }; })()`);
      if (errors.length) problems.push("JS-Fehler: " + errors.join(" | "));
      if (!v.msgs.includes("wm:ready")) problems.push("kein wm:ready");
      if (!v.msgs.includes("wm:cleared")) problems.push("kein wm:cleared");
      if (!v.shown) problems.push("Endkarte nicht gezeigt");
      if (v.shown && v.card && (v.card[0] < 0 || v.card[1] < 0 || v.card[2] > w || v.card[3] > h)) problems.push("Endkarte ragt aus dem Bild " + v.card);
      if (v.over.length) problems.push("ragt heraus: " + v.over.join(", "));
      await shot(`${tag}-ende`);
      console.log(`${w}x${h} ${LANG}${POINTER ? " pointer" : ""}: ${problems.length ? "FEHLER " + problems.join("; ") : "ok"}  Endkarte nach ${v.q.clock}s Spielzeit  msgs=${v.msgs.join(",")} state=${JSON.stringify(v.q)}`);
      if (problems.length) failed++;
    }
    cdp.close();
  } finally {
    try {
      const ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      const b = await connect(ver.webSocketDebuggerUrl);
      await Promise.race([b.send("Browser.close"), sleep(3000)]);
      b.close();
    } catch { /* schon weg */ }
    proc.kill();
    for (let i = 0; i < 20 && fs.existsSync(prof); i++) { try { fs.rmSync(prof, { recursive: true, force: true }); } catch { await sleep(500); } }
  }
  process.exitCode = failed ? 1 : 0;
  setTimeout(() => process.exit(process.exitCode), 300);
})().catch((e) => { console.error(e); process.exit(1); });
