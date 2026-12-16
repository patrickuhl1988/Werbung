#!/usr/bin/env node
/* QA für halt-still-nase in headless Edge (Chrome DevTools Protocol, ohne Zusatzpakete).
   Abgeleitet von playables/src/pocket-planet-common/kit-qa.cjs (dort unverändert), ergänzt um echte Touch-Eingaben.

     node playables/src/halt-still-nase/qa.cjs [--shots <ordner>] [--sizes 360x540,844x390] [--lang de] [--at 1,4,12,30]
                                               [--input] [--query muted=1]

   Ohne --input: ?qa=auto, die Anzeige spielt sich selbst; Bildschirmfotos zu den Zeitpunkten --at (Sekunden).
   Mit --input: kein Selbstspiel-Parameter; das Skript drückt per Input.dispatchTouchEvent jede Stelle (halten, leicht zittern),
   wischt danach im Zickzack und wartet auf die Endkarte. Bildschirmfotos bei markanten Momenten.
   Geprüft: keine JavaScript-Fehler, wm:ready, wm:cleared (genau einmal), Endkarte sichtbar und vollständig im Bild, nichts ragt heraus. */
"use strict";
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ID = "halt-still-nase";
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf("--" + name); return i >= 0 ? argv[i + 1] : def; };
const FILE = path.resolve(__dirname, "..", "..", ID + ".html");
const SHOTS = opt("shots", null) && path.resolve(opt("shots"));
const SIZES = opt("sizes", "360x540,320x420,390x844,510x360,844x390,1024x600").split(",").map((s) => s.split("x").map(Number));
const LANG = opt("lang", "de");
const AT = opt("at", "1,4,12,22,27,30").split(",").map(Number);
const INPUT = argv.includes("--input");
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
  const proc = spawn(EDGE, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--autoplay-policy=no-user-gesture-required", "--no-first-run", "--disable-gpu-sandbox", "about:blank"], { stdio: "ignore" });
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
    const url = "file:///" + FILE.replace(/\\/g, "/") + "?lang=" + LANG + (INPUT ? "" : "&qa=auto") + (EXTRA ? "&" + EXTRA : "");
    const ev = async (expr) => (await cdp.send("Runtime.evaluate", { returnByValue: true, expression: expr })).result.value;
    for (const [w, h] of SIZES) {
      errors.length = 0;
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 2, mobile: true });
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      await cdp.send("Page.navigate", { url });
      await sleep(900);
      const t00 = Date.now();
      const shot = async (name) => {
        if (!SHOTS) return;
        const s = await cdp.send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path.join(SHOTS, `${ID}-${w}x${h}-${name}.png`), Buffer.from(s.data, "base64"));
      };
      const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, radiusX: 6, radiusY: 6, force: 1, id: 1 }] });
      if (!INPUT) {
        let k = 0; const lastAt = Math.max(...AT);
        while (k < AT.length) {
          const el = (Date.now() - t00) / 1000;
          if (el >= AT[k]) { await shot(String(AT[k]).padStart(2, "0") + "s"); k++; } else await sleep(40);
          if (el > lastAt + 20) break;
        }
      } else {
        /* echte Finger: jede offene Stelle drücken und halten, dabei leicht zittern */
        await shot("00-start");
        let n = 0, guard = 0;
        while (guard++ < 40) {
          const st = await ev("__ppQA.state()");
          if (st.phase !== "pop") break;
          const all = await ev("__ppQA.spots()");
          const idx = all.findIndex((q) => q.state !== "done" && q.open && q.t !== "big") >= 0 ? all.findIndex((q) => q.state !== "done" && q.open && q.t !== "big") : all.findIndex((q) => q.state !== "done" && q.open);
          if (idx < 0) { await sleep(300); continue; }
          let s = all[idx];
          await touch("touchStart", s.x, s.y);
          const t1 = Date.now(), max = s.t === "big" ? 8000 : 3500;
          let shotTaken = false, jig = 1;
          while (Date.now() - t1 < max) {
            await sleep(45);
            s = (await ev("__ppQA.spots()"))[idx];
            jig = -jig;
            await touch("touchMove", s.x + jig, s.y);
            if (!shotTaken && Date.now() - t1 > (s.t === "big" ? 2300 : 1100) && (n === 1 || n === 3 || s.t === "big")) { await shot(s.t === "big" ? "02-big" : "01-strand-" + n); shotTaken = true; }
            if (s.state === "done") break;
          }
          await touch("touchEnd");
          n++;
          await sleep(220);
        }
        await shot("03-after-pop");
        /* Abwischen: Zickzack über die Bühne */
        for (let i = 0; i < 40; i++) { const st = await ev("__ppQA.state()"); if (st.phase === "wipe") break; await sleep(150); }
        await sleep(300);
        const box = await ev(`(() => { const r = document.getElementById("stage").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
        let first = true, shotW = false;
        for (let pass = 0; pass < 3; pass++) {
          for (let row = 0; row <= 7; row++) {
            const y = box[1] + box[3] * (0.06 + 0.88 * row / 7);
            const xs = row % 2 ? [box[0] + box[2] * 0.97, box[0] + box[2] * 0.03] : [box[0] + box[2] * 0.03, box[0] + box[2] * 0.97];
            if (first) { await touch("touchStart", xs[0], y); first = false; }
            for (let k = 0; k <= 12; k++) { await touch("touchMove", xs[0] + (xs[1] - xs[0]) * k / 12, y); await sleep(16); }
            if (!shotW && row === 3) { await shot("04-wipe"); shotW = true; }
            if ((await ev("__ppQA.state()")).phase !== "wipe") break;
          }
          if ((await ev("__ppQA.state()")).phase !== "wipe") break;
        }
        await touch("touchEnd");
        await sleep(1300); await shot("05-reveal");
      }
      for (let i = 0; i < 450; i++) {
        const r = await ev(`!!(window.__msgs && __msgs.some(m => m.type === "wm:cleared") && document.getElementById("result").classList.contains("in"))`);
        if (r) { await sleep(800); break; }
        await sleep(200);
      }
      const total = ((Date.now() - t00) / 1000).toFixed(1);
      await shot("99-end");
      const v = await ev(`(() => { const q = window.__ppQA ? __ppQA.state() : null; const c = document.getElementById("card"); const r = c && c.getBoundingClientRect();
        const over = [...document.querySelectorAll("#hud *")].filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width && cs.opacity !== "0" && (b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.left < -1 || b.top < -1); }).map(e => e.id || e.className).slice(0, 5);
        return { q, msgs: window.__msgs.map(m => m.type), card: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] : null, shown: document.getElementById("result").classList.contains("in"), over }; })()`) || { msgs: [], over: [] };
      const problems = [];
      if (errors.length) problems.push("JS-Fehler: " + errors.join(" | "));
      if (!v.msgs.includes("wm:ready")) problems.push("kein wm:ready");
      const nc = v.msgs.filter((m) => m === "wm:cleared").length;
      if (nc !== 1) problems.push("wm:cleared " + nc + "x");
      if (!v.shown) problems.push("Endkarte nicht gezeigt");
      if (v.shown && v.card && (v.card[0] < 0 || v.card[1] < 0 || v.card[2] > w || v.card[3] > h)) problems.push("Endkarte ragt aus dem Bild " + v.card);
      if (v.over.length) problems.push("ragt heraus: " + v.over.join(", "));
      console.log(`${w}x${h} ${LANG}${INPUT ? " (Touch)" : ""}: ${problems.length ? "FEHLER " + problems.join("; ") : "ok"}  ${total}s bis Endkarte  msgs=${v.msgs.join(",")} state=${JSON.stringify(v.q)}`);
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
