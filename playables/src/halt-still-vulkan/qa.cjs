#!/usr/bin/env node
/* QA für halt-still-vulkan in headless Edge (Chrome DevTools Protocol, ohne Zusatzpakete).
   Abgeleitet von playables/src/pocket-planet-common/kit-qa.cjs (dort unverändert), ergänzt um echte Touch-Eingaben.

     node playables/src/halt-still-vulkan/qa.cjs [--shots <ordner>] [--sizes 360x540,844x390] [--lang de]
                                                 [--at 1,4,12,30] [--speed 1] [--real] [--query gl=0]

   Ohne --real: lädt playables/halt-still-vulkan.html wie in der App (ReactNativeWebView-Brücke, eingebettet, Touch an)
   mit ?qa=auto und macht zu den Zeitpunkten --at (Sekunden) Bildschirmfotos; die Anzeige spielt sich selbst.
   Mit --real: kein Selbstspiel-Schalter; ein Skript drückt per Input.dispatchTouchEvent wie ein Mensch (halten, loslassen,
   wieder drücken) bis zur Endkarte. Geprüft: keine JS-Fehler, wm:ready, wm:cleared, Endkarte sichtbar und im Bild. */
"use strict";
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ID = "halt-still-vulkan";
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf("--" + name); return i >= 0 ? argv[i + 1] : def; };
const FILE = path.resolve(__dirname, "..", "..", ID + ".html");
const SHOTS = opt("shots", null) && path.resolve(opt("shots"));
const SIZES = opt("sizes", "360x540,320x420,390x844,510x360,844x390,1024x600").split(",").map((s) => s.split("x").map(Number));
const LANG = opt("lang", "de");
const AT = opt("at", "1,4,10,20,28").split(",").map(Number);
const SPEED = opt("speed", "1");
const REAL = argv.includes("--real");
const QUICK = argv.includes("--quick"); // nur Bildschirmfotos, nicht auf die Endkarte warten (zum Nachbessern)
const EXTRA = opt("query", "");
const EDGE = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => fs.existsSync(p));
let PORT = 0;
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
  const proc = spawn(EDGE, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--autoplay-policy=no-user-gesture-required", "--no-first-run", "--disable-gpu-sandbox", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });
  let failed = 0;
  try {
    const portFile = path.join(prof, "DevToolsActivePort");
    for (let i = 0; i < 240 && !PORT; i++) { try { PORT = parseInt(fs.readFileSync(portFile, "utf8"), 10) || 0; } catch { /* noch nicht da */ } if (!PORT) await sleep(250); }
    if (!PORT) throw new Error("Edge hat keinen DevTools-Port gemeldet");
    const targets = await json(`http://127.0.0.1:${PORT}/json`);
    const page = targets.find((t) => t.type === "page");
    const cdp = await connect(page.webSocketDebuggerUrl);
    const errors = [];
    cdp.on((m) => {
      if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value || a.description).join(" "));
    });
    await cdp.send("Runtime.enable"); await cdp.send("Page.enable");
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__msgs=[];window.ReactNativeWebView={postMessage:function(s){window.__msgs.push(JSON.parse(s))}};" });
    const url = "file:///" + FILE.replace(/\\/g, "/") + "?lang=" + LANG + "&speed=" + SPEED + (REAL ? "" : "&qa=auto") + (EXTRA ? "&" + EXTRA : "");
    const state = async () => (await cdp.send("Runtime.evaluate", { returnByValue: true, expression: "window.__ppQA && __ppQA.state()" })).result.value || {};
    for (const [w, h] of SIZES) {
      errors.length = 0;
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      await cdp.send("Page.navigate", { url });
      await sleep(900);
      const t0 = Date.now(); let k = 0; const factor = 1 / Number(SPEED);
      const last = Math.max(...AT);
      let down = false, phaseLog = [], lastPhase = "", releaseUntil = 0, pressSince = 0;
      const tx = Math.round(w * .5), ty = Math.round(h * .62);
      const touch = async (type) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: tx, y: ty, id: 1 }] });
      while (true) {
        const elapsed = (Date.now() - t0) / 1000;
        if (k < AT.length && elapsed * Number(SPEED) >= AT[k]) {
          if (SHOTS) {
            const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
            fs.writeFileSync(path.join(SHOTS, `${ID}-${REAL ? "real-" : ""}${w}x${h}-${String(AT[k]).padStart(2, "0")}s.png`), Buffer.from(shot.data, "base64"));
          }
          k++;
        }
        let s = null;
        if (REAL) {
          s = await state();
          if (s.phase !== lastPhase) { phaseLog.push(s.phase + "@" + elapsed.toFixed(1)); lastPhase = s.phase; }
          const playing = s.phase === "build" || s.phase === "ooze" || s.phase === "core";
          const now = Date.now();
          /* Mensch: drückt, lässt bei hohem Druck kurz los, drückt wieder (in der ersten Sekunde noch gar nicht). */
          if (playing && elapsed > 1.2) {
            if (!down && now >= releaseUntil) { await touch("touchStart"); down = true; pressSince = now; }
            else if (down && (s.p > .9 || (s.phase === "ooze" && now - pressSince > 2600))) { await touch("touchEnd"); down = false; releaseUntil = now + 280 + Math.random() * 250; }
          } else if (down) { await touch("touchEnd"); down = false; }
          if (s.ended) { if (k >= AT.length || elapsed > 70) break; }
        } else if (k >= AT.length) break;
        if (elapsed > (REAL ? 80 : last * factor + 20)) break;
        await sleep(REAL ? 60 : 100);
      }
      if (down) await touch("touchEnd");
      if (QUICK) { console.log(`${w}x${h}: quick ` + JSON.stringify(await state())); continue; }
      for (let i = 0; i < 450; i++) {
        const r = await cdp.send("Runtime.evaluate", { returnByValue: true, expression: `!!(window.__msgs && __msgs.some(m => m.type === "wm:cleared") && document.getElementById("result").classList.contains("in"))` });
        if (r.result.value) { await sleep(800); break; }
        await sleep(200);
      }
      if (SHOTS) {
        const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path.join(SHOTS, `${ID}-${REAL ? "real-" : ""}${w}x${h}-end.png`), Buffer.from(shot.data, "base64"));
      }
      const res = await cdp.send("Runtime.evaluate", { returnByValue: true, expression: `(() => { const q = window.__ppQA ? __ppQA.state() : null; const c = document.getElementById("card"); const r = c && c.getBoundingClientRect();
        const over = [...document.querySelectorAll("#hud *")].filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width && cs.opacity !== "0" && (b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.left < -1); }).map(e => e.id || e.className).slice(0, 5);
        return { q, msgs: window.__msgs.map(m => m.type), card: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null, shown: document.getElementById("result").classList.contains("in"), over, embed: document.documentElement.classList.contains("wm-embed") }; })()` });
      const v = res.result.value || { q: null, msgs: [], over: [], shown: false, card: null };
      const problems = [];
      if (errors.length) problems.push("JS-Fehler: " + errors.join(" | "));
      if (!v.msgs.includes("wm:ready")) problems.push("kein wm:ready");
      if (!v.msgs.includes("wm:cleared")) problems.push("kein wm:cleared");
      if (v.msgs.filter((m) => m === "wm:cleared").length > 1) problems.push("wm:cleared mehrfach");
      if (!v.shown) problems.push("Endkarte nicht gezeigt");
      if (v.shown && v.card && (v.card[0] < 0 || v.card[1] < 0 || v.card[2] > w || v.card[3] > h)) problems.push("Endkarte ragt aus dem Bild " + v.card);
      if (v.over.length) problems.push("ragt heraus: " + v.over.join(", "));
      console.log(`${w}x${h} ${LANG}${REAL ? " real" : ""}: ${problems.length ? "FEHLER " + problems.join("; ") : "ok"}  msgs=${v.msgs.join(",")} ${REAL ? "phasen=" + phaseLog.join(" ") + " " : ""}state=${JSON.stringify(v.q)}`);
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
    for (let i = 0; i < 20 && fs.existsSync(prof); i++) {
      try { fs.rmSync(prof, { recursive: true, force: true }); } catch { await sleep(500); }
    }
  }
  process.exitCode = failed ? 1 : 0;
  setTimeout(() => process.exit(process.exitCode), 300);
})().catch((e) => { console.error(e); process.exit(1); });
