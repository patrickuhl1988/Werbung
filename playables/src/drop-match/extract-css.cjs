/**
 * Zieht die CSS-Regeln, die der Spielbildschirm von Drop & Match wirklich benutzt, aus dem laufenden Spiel
 * und schreibt sie nach playables/src/drop-match/game.css (Schnappschuss, wird mit eingecheckt).
 *
 *   node playables/src/drop-match/extract-css.cjs ["D:/Claude/dropn match"] [Pfad/zu/playwright-core]
 *
 * Ablauf: www/ des Spiels über einen kleinen lokalen Server öffnen, Level 6 (Schatzsuche) starten, Anleitung und
 * Regel-Einführung wegklicken, dann alle Zustände herstellen, die die Anzeige zeigt (Röhren mit Farben, fast voll,
 * Auflösung, Ablehnung, Kombi, Sterne, Warnung, Funken, Punkte, Zuruf, Sieg- und Sackgassen-Karte …). Behalten wird
 * jede Regel, deren Selektor (ohne :hover/:active/::before …) auf ein Element passt, in Original-Reihenfolge, mit
 * ihren @media-Hüllen, dazu die benutzten @keyframes. Bild-Adressen bleiben relativ (img/…); build.cjs bettet sie ein.
 * Braucht Edge (playwright-core, channel msedge).
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const GAME = process.argv[2] || 'D:/Claude/dropn match';
const PW = process.argv[3] || 'D:/Claude/Down/lumenfall/node_modules/playwright-core';
const OUT = path.join(__dirname, 'game.css');
const WWW = path.join(GAME, 'www');
const LEVEL = 6;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ttf': 'font/ttf' };
function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.join(WWW, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!p.startsWith(WWW) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); rsp.end(); return; }
      rsp.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

/** Läuft im Spiel: alles außer Spielbildschirm, Sieg-/Sackgassen-Karte, Hinweis-Toast, Anleitung (Scheinwerfer, Hand, Sprechblase) und Kulisse entfernen –
 *  deren Regeln braucht die Anzeige nicht. Pip am Brett (Held) zeigt die Anzeige nicht. */
function prune() {
  const keep = ['#screen-game', '#overlay-win', '#overlay-lose', '#ach-toast', '#kulisse', '#tut'].map((s) => document.querySelector(s)).filter(Boolean);
  for (const e of [...document.body.querySelectorAll('*')]) {
    if (!e.isConnected || e.tagName === 'SCRIPT') continue;
    if (keep.some((k) => k === e || k.contains(e) || e.contains(k))) continue;
    e.remove();
  }
  document.querySelectorAll('#screen-game .held').forEach((e) => e.remove());
}

/** Läuft im Spiel: alle Zustände herstellen, die die Anzeige braucht. */
function zoo() {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const add = (el, ...c) => el && el.classList.add(...c);
  const mk = (parent, cls, tag = 'div', html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; parent.appendChild(e); return e; };
  const sg = $('#screen-game');
  add(sg, 'einzug', 'letzter-ball');
  // Feld: alle Ballarten der Anzeige, vorn und hinten, dazu Ablehnung, Tipp, Auswahl
  const col = $('#slots-area .slot-col');
  for (let c = 0; c < 6; c++) { mk(col, `ball c${c} front`); mk(col, `ball c${c} behind`); }
  const f = mk(col, 'ball c0 front ist-blase'); mk(f, 'blase-platzt', 'span'); mk(f, 'ball-marke', 'span');
  mk(col, 'ball c1 behind ist-ueberraschung ueberraschung-zu', 'div', '<span class="ball-marke">?</span>');
  mk(col, 'ball c1 front ist-ueberraschung', 'div', '<span class="ball-marke"></span>');
  mk(col, 'ball c0 behind ist-schatz schatz-zu', 'div', '<span class="ball-marke">?</span>');
  mk(col, 'ball c0 front ist-schatz', 'div', '<span class="ball-marke">¤</span>');
  mk(col, 'ball c2 front shake tipp gewaehlt');
  mk($('#slots-area'), 'slot-col slot-leer');
  // Röhren: Farben, fast voll, Auflösung, Ablehnung, Ringe und Blitz
  const slots = $$('.container-slot');
  slots.forEach((s, i) => {
    const cup = s.querySelector('.cup');
    add(cup, 'glow-c' + i, i === 0 ? 'fast-voll' : 'clearing', 'deny');
    const balls = s.querySelector('.cup-balls');
    for (let k = 0; k < 2; k++) mk(balls, `ball c${i}`);
    mk(balls, 'ball c0 ist-schatz', 'div', '<span class="ball-marke">¤</span>');
    mk(cup, `lande-ring glow-c${i}`); mk(cup, `loese-blitz glow-c${i}`);
    mk(s, `burst-ring glow-c${i} sauber`);
  });
  const extra = slots[3]; extra.hidden = false; add(extra.querySelector('.cup'), 'glow-c3');
  add(slots[1], 'voll', 'tipp-ziel'); add(slots[2], 'moeglich'); add(slots[0], 'unmoeglich');
  const row = $('#containers-row'); add(row, 'kombi-ring', 'kombi-knapp'); row.dataset.kombiNaechste = '×2';
  // Kopf: Kombi, Chance, Sterne, Punkte, Warnung, Zuruf
  add($('#hud-combo'), 'on', 'hot', 'knapp'); $$('#combo-dots i').forEach((i, k) => k && add(i, 'aus'));
  const ch = $('#hud-chance'); ch.classList.remove('hidden'); add(ch, 'top'); ch.textContent = 'x';
  const sm = $('#stern-meter'); sm.classList.remove('hidden'); add(sm, 'hat-2', 'hat-3');
  add($('#hud-target'), 'erreicht', 'stufe-neu'); sm.querySelectorAll('b').forEach((b) => add(b, 'neu')); add($('#hud-score'), 'zaehlt', 'bump'); $('#hud-score').dataset.zeige = '1';
  add($('.score-bar'), 'jubelt');
  const w = $('#hud-warn'); w.classList.remove('hidden'); add(w, 'stufe-1', 'stufe-2', 'stufe-3', 'stufe-4'); w.textContent = 'x';
  add($('#btn-undo'), 'dim');
  // Flüchtiges am body: fliegende Bälle, Funken, Energie, Punkte, Zuruf, Bildeffekte
  const b = document.body;
  mk(b, 'ball c0 fly-ball'); mk(b, 'ball c0 fly-ball fly-spur'); mk(b, 'particle c0'); mk(b, 'funke'); mk(b, 'funke stern'); mk(b, 'funke stern funkel');
  for (let c = 0; c < 6; c++) mk(b, 'energie c' + c);
  mk(b, 'score-pop oben', 'div', '+100<span class="pop-grund">x</span>'); mk(b, 'score-pop schatz-pop', 'div', '+3');
  for (let s = 2; s <= 6; s++) mk(b, 'spruch stufe-' + s);
  mk(b, 'fx-bild', 'img');
  // Karten: Sieg, Sackgasse, Hinweis-Toast
  const tut = $('#tut'); if (tut) { tut.classList.remove('hidden'); add(tut, 'tut-frei'); }
  for (const id of ['#overlay-win', '#overlay-lose', '#ach-toast']) { const o = $(id); if (o) o.classList.remove('hidden'); }
  const st = $('#win-stars span:last-child'); if (st) add(st, 'star-off');
  const t = $('#ach-toast'); if (t) t.innerHTML = '<span class="ach-toast-icon">⚡</span><span class="ach-toast-text"><b>x</b><small>y</small></span>';
}

/** Läuft im Spiel: passende Regeln einsammeln. Rückgabe: CSS-Text. */
function sammle(prev) {
  const STRIP = /::?(before|after|placeholder|selection|marker|backdrop|-webkit-[a-z-]+|-moz-[a-z-]+)|:(hover|active|focus-visible|focus-within|focus|visited|link|disabled|enabled|checked)(?![a-z-])/g;
  const hit = new Set(prev || []);
  const sheets = [...document.styleSheets].filter((s) => { try { return s.cssRules && s.href && /\/css\//.test(s.href); } catch (e) { return false; } });
  const id = (si, path) => si + ':' + path.join('.');
  const walk = (rules, si, base) => {
    [...rules].forEach((r, i) => {
      const p = base.concat(i);
      if (r.cssRules && !(r instanceof CSSStyleRule)) { if (r instanceof CSSMediaRule && !matchMedia(r.conditionText || r.media.mediaText).matches && !/orientation|max-width|max-height|min-width|min-height|prefers-reduced/.test(r.media.mediaText)) { /* keep anyway */ } walk(r.cssRules, si, p); return; }
      if (!(r instanceof CSSStyleRule)) return;
      const parts = r.selectorText.split(/,(?![^(]*\))/);
      for (const part of parts) {
        let s = part.replace(STRIP, '').trim();
        if (!s || /(^|[\s>+~])$/.test(s)) s = (s || '') + '*';
        try { if (document.querySelector(s)) { hit.add(id(si, p)); break; } } catch (e) { /* ungültig nach dem Kürzen */ }
      }
    });
  };
  sheets.forEach((s, si) => walk(s.cssRules, si, []));
  return [...hit];
}

function ausgeben(hits) {
  const hit = new Set(hits);
  const sheets = [...document.styleSheets].filter((s) => { try { return s.cssRules && s.href && /\/css\//.test(s.href); } catch (e) { return false; } });
  const anims = new Set();
  const out = [];
  const s0 = (si) => sheets[si].href.split('/').pop();
  const emit = (rules, si, base, depth) => {
    const parts = [];
    [...rules].forEach((r, i) => {
      const p = base.concat(i);
      if (r instanceof CSSStyleRule) {
        if (!hit.has(si + ':' + p.join('.'))) return;
        const an = r.style.animationName || '';
        an.split(',').map((x) => x.trim()).filter((x) => x && x !== 'none').forEach((x) => anims.add(x));
        // Kurzschreibweisen mit var() und einer später überschriebenen Teil-Eigenschaft serialisiert Chromium leer
        // („font-style: ;“) – diese Regeln holt der Node-Teil wörtlich aus der Quelldatei.
        parts.push(/:\s;/.test(r.cssText) ? '/*SRC ' + s0(si) + ' ' + r.selectorText + '*/' : r.cssText);
      } else if (r instanceof CSSMediaRule || (typeof CSSSupportsRule !== 'undefined' && r instanceof CSSSupportsRule)) {
        const inner = emit(r.cssRules, si, p, depth + 1);
        if (inner.length) parts.push((r instanceof CSSMediaRule ? '@media ' + r.media.mediaText : '@supports ' + r.conditionText) + '{\n' + inner.join('\n') + '\n}');
      }
    });
    return parts;
  };
  sheets.forEach((s, si) => { const parts = emit(s.cssRules, si, [], 0); if (parts.length) out.push('/* ' + s.href.split('/').pop() + ' */\n' + parts.join('\n')); });
  const kf = [];
  sheets.forEach((s) => [...s.cssRules].forEach(function rec(r) {
    if (r instanceof CSSKeyframesRule && anims.has(r.name)) { kf.push(r.cssText); anims.delete(r.name + '#'); }
    else if (r.cssRules && !(r instanceof CSSKeyframesRule)) [...r.cssRules].forEach(rec);
  }));
  const k = document.querySelector('#kulisse');
  return { css: out.join('\n'), keyframes: kf.join('\n'), kulisse: k ? k.dataset.name : '', html: document.documentElement.className, body: document.body.className };
}

(async () => {
  const { chromium } = require(PW);
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/index.html?screen=game&level=${LEVEL}`;
  const browser = await chromium.launch({ channel: 'msedge' });
  let hits = [];
  let res = null;
  for (const [w, h] of [[390, 844], [740, 360]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, locale: 'de' });
    await page.goto(url);
    await page.waitForTimeout(2500);
    for (let k = 0; k < 4; k++) {
      for (const sel of ['#tut-skip', '#regel-intro-skip', '[data-regel-skip]', '.regel-intro .tut-skip']) { const e = await page.$(sel); if (e && await e.isVisible()) { await e.click(); await page.waitForTimeout(300); } }
    }
    await page.evaluate(prune);
    hits = await page.evaluate(sammle, hits);
    await page.evaluate(zoo);
    hits = await page.evaluate(sammle, hits);
    res = await page.evaluate(ausgeben, hits);
    await page.close();
  }
  await browser.close();
  srv.close();
  /** Platzhalter „SRC datei selektor“ durch die Regel aus der Quelldatei ersetzen (postcss neben playwright-core). */
  const postcss = require(path.join(path.dirname(PW), 'postcss'));
  const norm = (sel) => sel.replace(/::/g, ':').replace(/["'\s]/g, '');
  res.css = res.css.replace(/\/\*SRC (\S+) ([^*]+)\*\//g, (all, file, sel) => {
    const root = postcss.parse(fs.readFileSync(path.join(WWW, 'css', file), 'utf8'));
    let found = null;
    root.walkRules((r) => { if (!found && norm(r.selector) === norm(sel) && !(r.parent && r.parent.type === 'atrule' && /keyframes/.test(r.parent.name))) found = r; });
    if (!found) throw new Error('Regel nicht in der Quelle: ' + file + ' ' + sel);
    return found.selector + ' {' + found.nodes.filter((n) => n.type === 'decl').map((d) => ` ${d.prop}: ${d.value}${d.important ? ' !important' : ''};`).join('') + ' }';
  });
  const head = `/* Aus Drop & Match (www/css/*.css) gezogen von extract-css.cjs – nur die Regeln des Spielbildschirms (Level ${LEVEL}).\n   html.${res.html.replace(/ /g, '.')} · body.${res.body.replace(/ /g, '.')} · Kulisse ${res.kulisse}. Nicht von Hand ändern. */\n`;
  fs.writeFileSync(OUT, head + res.css + '\n/* @keyframes */\n' + res.keyframes + '\n');
  console.log(`game.css: ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB · html.${res.html} · body.${res.body} · Kulisse ${res.kulisse}`);
})();
