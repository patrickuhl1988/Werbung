/* NULLWEAVE – spielbare Anzeigen. Ein Code für beide Modi (window.__NW_META__.mode):
   schlinge = Horde mit dem Faden vernähen (Ziel: GOAL Monster), boss = Die Aufziehpuppe (Schild nur per Schlinge).
   Faden und Schlingen-Erkennung wie im Spiel (scripts/core/thread_trail.gd): Punkte im Abstand STEP, Lebensdauer LIFE,
   neues Segment gegen alle älteren (ohne die 2 direkt davor), Fläche >= MIN_AREA, danach kurze Abklingzeit.
   Host-Brücke wie die übrigen Anzeigen: wm:ready / wm:cleared / wm:cta hinaus, wm:mute / wm:pause / wm:resume herein. */
(function () {
'use strict';
var A = window.__NW_ASSETS__ || {};
var SND = window.__NW_SOUNDS__ || {};
var SFX = window.__NW_SFX__ || {};
var META = window.__NW_META__ || {};
var QS = new URLSearchParams(location.search);
var MODE = META.mode === 'boss' ? 'boss' : 'schlinge';
var GAME = META.game || 'nullweave';
var STORE = 'https://play.google.com/store/apps/details?id=de.patrickuhl.nullweave';
var QA = QS.get('qa') || '';
var SPEED = Math.min(4, Math.max(0.25, parseFloat(QS.get('speed')) || 1));

var TEXT = {
de: {
  cta: 'Gratis spielen', endCta: 'Kostenlos spielen', replay: 'Nochmal spielen', sOn: 'Ton an', sOff: 'Ton aus',
  sub_schlinge: 'Die Schlinge', sub_boss: 'Bosskampf',
  hintMove: 'Daumen ziehen, Monster umkreisen und den Faden kreuzen!',
  hintLoop: 'Kreuz deinen Faden – alles in der Schlinge wird vernäht!',
  hintBoss: 'Umkreise die Aufziehpuppe – nur eine Schlinge bricht ihren Schild!',
  hintShield: 'Schild gebrochen – jetzt trifft alles!',
  goal: 'Monster vernäht', bossName: 'Die Aufziehpuppe', shield: 'SCHILD GEBROCHEN!', bossDown: 'BOSS BESIEGT!',
  waveDone: 'WELLE GESCHAFFT!', levelUp: 'LEVEL UP!', blow: '%d auf einen Streich', lv: 'Lv',
  endTitle_schlinge: '%d Monster mit einem Faden vernäht!', endTitle_boss: 'Boss in %d Sekunden besiegt!',
  endText: 'Das Nichts frisst die Welt – nähe sie wieder zusammen. 6 Weberinnen, 5 Bosse, Endlos-Modus. Offline und werbefrei.',
  tiers: ['SAUBER!', 'STARK!', 'WAHNSINN!', 'BRUTAL!', 'UNAUFHALTSAM!', 'LEGENDÄR!']
},
en: {
  cta: 'Play free', endCta: 'Play for free', replay: 'Play again', sOn: 'Sound on', sOff: 'Sound off',
  sub_schlinge: 'Close the loop', sub_boss: 'Boss fight',
  hintMove: 'Drag to move. Circle monsters and cross your thread!',
  hintLoop: 'Cross your thread – everything inside the loop gets stitched!',
  hintBoss: 'Circle the Wind-up Doll – only a loop breaks her shield!',
  hintShield: 'Shield broken – now everything hits!',
  goal: 'monsters stitched', bossName: 'The Wind-up Doll', shield: 'SHIELD BROKEN!', bossDown: 'BOSS DEFEATED!',
  waveDone: 'WAVE CLEARED!', levelUp: 'LEVEL UP!', blow: '%d at one blow', lv: 'Lv',
  endTitle_schlinge: '%d monsters stitched with one thread!', endTitle_boss: 'Boss defeated in %d seconds!',
  endText: 'The Null is eating the world – stitch it back together. 6 weavers, 5 bosses, endless mode. Offline and ad-free.',
  tiers: ['NICE!', 'GREAT!', 'AWESOME!', 'BRUTAL!', 'UNSTOPPABLE!', 'LEGENDARY!']
}
};
var TIERS = [[5, '#f5f5e6', 34], [9, '#73ff99', 38], [14, '#4df2ff', 42], [20, '#ffd140', 46], [30, '#ff8033', 46], [45, '#ff4dd9', 50]];
var lang = (QS.get('lang') || navigator.language || 'en').toLowerCase().split(/[-_]/)[0];
if (!TEXT[lang]) lang = 'en';
document.documentElement.lang = lang;
var L = TEXT[lang];
function fmt(s, n) { return s.replace('%d', String(n)); }
function $(id) { return document.getElementById(id); }

/* ---------- Host-Brücke ---------- */
function post(msg) {
  msg.game = GAME;
  try {
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); return true; }
    if (window.parent && window.parent !== window) { window.parent.postMessage(msg, '*'); return true; }
  } catch (e) {}
  return false;
}
function cta() {
  if (post({ type: 'wm:cta', url: STORE })) return;
  var w = window;
  if (w.mraid && w.mraid.open) { w.mraid.open(STORE); return; }
  if (w.FbPlayableAd && w.FbPlayableAd.onCTAClick) { w.FbPlayableAd.onCTAClick(); return; }
  if (w.dapi && w.dapi.openStoreUrl) { w.dapi.openStoreUrl(); return; }
  window.open(STORE, '_blank');
}
var readySent = false, clearedSent = false;
function ready() { if (readySent) return; readySent = true; post({ type: 'wm:ready' }); }
function cleared() { if (clearedSent) return; clearedSent = true; post({ type: 'wm:cleared' }); }

/* ---------- Ton ---------- */
var ac = null, bus = null, bufs = {}, soundOn = QS.get('muted') !== '1', hostPaused = false, lastPlay = {};
function ensureAudio() {
  if (ac) { if (ac.state === 'suspended' && soundOn && !hostPaused) ac.resume().catch(function () {}); return; }
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { ac = new AC(); } catch (e) { ac = null; return; }
  try {
    var comp = ac.createDynamicsCompressor(), master = ac.createGain();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master.gain.value = 0.85; comp.connect(master); master.connect(ac.destination); bus = comp;
  } catch (e) { bus = ac.destination; }
  Object.keys(SND).forEach(function (k) {
    try {
      var bin = atob(SND[k].split(',')[1]), a = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      ac.decodeAudioData(a.buffer, function (b) { bufs[k] = b; }, function () {});
    } catch (e) {}
  });
}
/* Wenige Original-Klänge aus dem Spiel. SFX[name].gain gleicht die Pegel an (beim Bauen gemessen), der Kompressor
   auf dem Summenbus verhindert Übersteuern, wenn sich Klänge überlagern; jeder Klang blendet am Ende kurz aus. */
var GAP = { pop: 0.12 };
function sfx(name, vol, rate, delay) {
  if (!ac || !bus || !soundOn || hostPaused || document.hidden || !bufs[name]) return;
  var now = ac.currentTime + (delay || 0);
  if (lastPlay[name] != null && now - lastPlay[name] < (GAP[name] || 0.07)) return;
  lastPlay[name] = now;
  try {
    var s = ac.createBufferSource(), g = ac.createGain(), meta = SFX[name] || {};
    var v = (vol == null ? 0.7 : vol) * (meta.gain || 1), r = rate || 1;
    var dur = Math.min(s.buffer ? s.buffer.duration : 99, bufs[name].duration) / r;
    s.buffer = bufs[name]; s.playbackRate.value = r;
    g.gain.setValueAtTime(v, now);
    g.gain.setValueAtTime(v, now + Math.max(0.01, dur - 0.08));
    g.gain.linearRampToValueAtTime(0, now + dur);
    s.connect(g); g.connect(bus); s.start(now); s.stop(now + dur + 0.02);
  } catch (e) {}
}
function renderSound() {
  var b = $('sound');
  b.textContent = soundOn ? '🔊' : '🔇';
  b.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
  b.setAttribute('aria-label', soundOn ? L.sOff : L.sOn);
}
function onMsg(e) {
  var d = e && e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
  if (!d || typeof d !== 'object') return;
  if (d.type === 'wm:mute') { soundOn = !d.muted; renderSound(); }
  else if (d.type === 'wm:pause') { hostPaused = true; joy.on = false; if (ac) ac.suspend().catch(function () {}); }
  else if (d.type === 'wm:resume') { hostPaused = false; last = 0; ensureAudio(); }
}
window.addEventListener('message', onMsg); document.addEventListener('message', onMsg);

/* ---------- Bilder ---------- */
var IMG = {};
Object.keys(A).forEach(function (k) { var im = new Image(); im.src = A[k]; IMG[k] = im; });
var HAND = new Image();
HAND.src = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 100"><path d="M18 46V12C18 1 34 1 34 12V37C39 30 47 33 48 41C55 36 63 41 62 48C72 46 76 55 71 65L60 87C57 94 51 98 44 98H33C25 98 19 94 15 87L4 66C0 58 9 51 16 58L18 61Z" fill="#fff4e6" stroke="#1a0f26" stroke-width="5" stroke-linejoin="round"/></svg>');
function ok(im) { return im && im.complete && im.naturalWidth > 0; }

/* ---------- Leinwand ---------- */
var cv = $('cv'), ctx = cv.getContext('2d');
var W = 0, H = 0, DPR = 1, S = 1, hudTop = 56;
function resize() {
  W = window.innerWidth || 360; H = window.innerHeight || 640;
  DPR = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1400000 / (W * H)));
  lastPaint = -Infinity;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S = Math.max(0.55, Math.min(2.2, Math.min(W, H) / 400));
  var top = $('top'); hudTop = top ? top.getBoundingClientRect().bottom + 2 : 56;
}
window.addEventListener('resize', resize);

/* ---------- Spielwerte ---------- */
var STEP = 12, LIFE = 4.2, MIN_AREA = 2600, COOLDOWN = 0.45;
var P_SPEED = 178, GOAL = 50, ARENA = 330;
var TYPES = {
  fussel: { img: 'fussel', size: 44, r: 15, hp: 2, spd: 64, col: '#a3a3ad' },
  motte: { img: 'motte', size: 58, r: 19, hp: 3, spd: 56, col: '#dcb840' },
  flicken: { img: 'flicken', size: 60, r: 21, hp: 4, spd: 50, col: '#739a4c' },
  knaeuel: { img: 'knaeuel', size: 56, r: 20, hp: 5, spd: 46, col: '#d94040' }
};

var st;
function newState() {
  return {
    t: 0, over: false, endT: 0, won: false,
    p: { x: 0, y: MODE === 'boss' ? 150 : 0, hp: 100, inv: 0, face: 1, moving: false, walk: 0 },
    cam: { x: 0, y: MODE === 'boss' ? 40 : 0 }, shake: 0, hitstop: 0,
    pts: [], times: [], cd: 0,
    enemies: [], gems: [], parts: [], needles: [], texts: [], flashes: [], bullets: [], callout: null,
    spawnT: 0, needleT: 0, kills: 0, loops: 0, xp: 0, level: 1, xpNeed: 8,
    boss: MODE === 'boss' ? { x: 0, y: -110, hp: 100, max: 100, shield: true, open: 0, r: 56, size: 150, t: 0, wind: 0, attackT: 2.4, phase: 1, flash: 0, spin: 0, dead: false } : null,
    arenaR: 620, introT: 0, hintStage: 0, firstLoop: false
  };
}

/* ---------- Eingabe: schwebender Joystick + Selbstspiel ---------- */
var joy = { on: false, ox: 0, oy: 0, sx: 0, sy: 0, x: 0, y: 0, id: null }; // sx/sy: Aufsetzpunkt, dort bleibt der Ring stehen
var lastInput = 0, touched = false;
var handGone = false; // ab der ersten Berührung nie wieder Zeigehand oder selbst wandernder Joystick
var bot = { on: QA === 'auto', c: null, R: 100, th: 0, dir: 1, turned: 0, t: 0 };
function down(e) {
  ensureAudio();
  if (hostPaused || !st || st.over || joy.on || !e.isPrimary || e.button !== 0) return;
  if (e.target && e.target.closest && e.target.closest('button')) return;
  joy.on = true; joy.id = e.pointerId; joy.ox = joy.sx = joy.x = e.clientX; joy.oy = joy.sy = joy.y = e.clientY; handGone = true;
  touched = true; bot.on = false; bot.c = null; lastInput = st.t;
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  e.preventDefault();
}
function move(e) {
  if (!joy.on || e.pointerId !== joy.id) return;
  joy.x = e.clientX; joy.y = e.clientY; lastInput = st.t;
}
function up(e) { if (e.pointerId === joy.id) { joy.on = false; lastInput = st.t; } }
window.addEventListener('pointerdown', down, { passive: false });
window.addEventListener('pointermove', move);
cv.addEventListener('lostpointercapture', up);
window.addEventListener('blur', function () { joy.on = false; });
window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);

function joyDir() {
  if (!joy.on) return null;
  var dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy);
  if (d < 6) return { x: 0, y: 0 };
  var m = Math.min(1, d / 34);
  if (d > 60) { joy.ox = joy.x - dx / d * 60; joy.oy = joy.y - dy / d * 60; }
  return { x: dx / d * m, y: dy / d * m };
}

function pickCenter() {
  var p = st.p;
  bot.t = 0; bot.turned = 0; bot.dir = Math.random() < 0.5 ? 1 : -1;
  if (st.boss && !st.boss.dead) {
    bot.R = 100; bot.c = st.boss;
  } else {
    var best = null, bestN = 0;
    for (var i = 0; i < st.enemies.length; i++) {
      var a = st.enemies[i]; if (Math.hypot(a.x - p.x, a.y - p.y) > 300) continue;
      var n = 0, sx = 0, sy = 0;
      for (var j = 0; j < st.enemies.length; j++) {
        var b = st.enemies[j]; if (Math.hypot(a.x - b.x, a.y - b.y) < 95) { n++; sx += b.x; sy += b.y; }
      }
      if (n > bestN) { bestN = n; best = { x: sx / n, y: sy / n }; }
    }
    if (!best) best = { x: p.x + 90, y: p.y };
    var d = Math.hypot(best.x - p.x, best.y - p.y);
    if (d < 60) { var ang = Math.random() * 6.283; best = { x: p.x + Math.cos(ang) * 80, y: p.y + Math.sin(ang) * 80 }; d = 80; }
    bot.R = Math.max(70, Math.min(95, d));
    bot.c = best;
  }
  bot.th = Math.atan2(p.y - bot.c.y, p.x - bot.c.x);
}
function botDir(dt) {
  var p = st.p;
  bot.t += dt;
  if (!bot.c || bot.turned > 6.9 || bot.t > 6 || (bot.c === st.boss && st.boss.dead)) pickCenter();
  var w = P_SPEED * 0.92 / bot.R;
  var dist = Math.hypot(p.x - bot.c.x, p.y - bot.c.y);
  if (Math.abs(dist - bot.R) < 30) { bot.th += bot.dir * w * dt; bot.turned += w * dt; }
  var tx = bot.c.x + Math.cos(bot.th) * bot.R, ty = bot.c.y + Math.sin(bot.th) * bot.R;
  var dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 4) return { x: -Math.sin(bot.th) * bot.dir, y: Math.cos(bot.th) * bot.dir };
  return { x: dx / d, y: dy / d };
}

/* ---------- Faden ---------- */
function resetThread(x, y) { st.pts = [{ x: x, y: y }]; st.times = [st.t]; }
function segHit(a, b, c, d) {
  var r1x = b.x - a.x, r1y = b.y - a.y, r2x = d.x - c.x, r2y = d.y - c.y;
  var den = r1x * r2y - r1y * r2x; if (Math.abs(den) < 1e-9) return null;
  var t = ((c.x - a.x) * r2y - (c.y - a.y) * r2x) / den, u = ((c.x - a.x) * r1y - (c.y - a.y) * r1x) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: a.x + r1x * t, y: a.y + r1y * t };
}
function polyArea(poly) {
  var s = 0; for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length]; s += a.x * b.y - b.x * a.y; }
  return Math.abs(s * 0.5);
}
function inPoly(x, y, poly) {
  var c = false;
  for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    var a = poly[i], b = poly[j];
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
// Auf dem Handy zählt auch eine Berührung der Fadenkante mit der Figur.
// Auf dem Rückweg entlang des Fadens reicht die eingeschlossene Fläche nicht aus.
function touchThread(a, b, p) {
  var dx = b.x - a.x, dy = b.y - a.y;
  var t = Math.max(0, Math.min(1, ((p.x-a.x)*dx + (p.y-a.y)*dy) / (dx*dx + dy*dy || 1)));
  var x = a.x + dx*t, y = a.y + dy*t;
  return (p.x-x)*(p.x-x) + (p.y-y)*(p.y-y) <= 144 ? { x: x, y: y } : null;
}
function updateThread(dt) {
  var p = st.p;
  st.cd = Math.max(0, st.cd - dt);
  while (st.times.length && st.t - st.times[0] > LIFE) { st.pts.shift(); st.times.shift(); }
  var n = st.pts.length, last = st.pts[n - 1];
  var add = !n || Math.hypot(p.x - last.x, p.y - last.y) >= STEP;
  if (add || p.moving) {
    if (st.cd <= 0 && n >= 5) {
      for (var j = 0; j < n - 3; j++) {
        var hit = segHit(st.pts[j], st.pts[j + 1], last, p);
        if (!hit && !bot.on && n - j >= 10) hit = touchThread(st.pts[j], st.pts[j + 1], p);
        if (!hit) continue;
        var poly = [hit]; for (var k = j + 1; k < n; k++) poly.push(st.pts[k]);
        if (polyArea(poly) < MIN_AREA) continue;
        st.cd = COOLDOWN; resetThread(p.x, p.y);
        closeLoop(poly);
        return;
      }
    }
    if (add) { st.pts.push({ x: p.x, y: p.y }); st.times.push(st.t); }
  }
}

/* ---------- Schlinge ---------- */
function closeLoop(poly) {
  st.loops++;
  var cx = 0, cy = 0; poly.forEach(function (q) { cx += q.x; cy += q.y; }); cx /= poly.length; cy /= poly.length;
  var killed = 0;
  for (var i = st.enemies.length - 1; i >= 0; i--) {
    var e = st.enemies[i];
    if (!inPoly(e.x, e.y, poly)) continue;
    killEnemy(i, true, cx, cy); killed++;
  }
  st.gems.forEach(function (g) { if (inPoly(g.x, g.y, poly)) g.fly = true; });
  st.flashes.push({ poly: poly, t: 0 });
  sfx('loop', 0.95);
  if (killed) sfx('snip', 0.8, 1, 0.02);
  if (killed >= 9) sfx('star', 0.5, 1, 0.22);
  var b = st.boss;
  if (b && !b.dead && inPoly(b.x, b.y, poly)) {
    var wasShield = b.shield;
    b.shield = false; b.open = 3.6; b.flash = 0.25;
    hurtBoss(28, true);
    if (wasShield && !b.dead) { callout(L.shield, '', '#4df2ff', 38); hint(L.hintShield); }
    sfx('shield', 0.85, 1, 0.04);
    st.hitstop = 0.09; st.shake = Math.max(st.shake, 10);
  } else if (killed >= 5) {
    var tier = TIERS[0], ti = 0;
    for (var t = 0; t < TIERS.length; t++) if (killed >= TIERS[t][0]) { tier = TIERS[t]; ti = t; }
    callout(L.tiers[ti], fmt(L.blow, killed), tier[1], tier[2]);
    st.hitstop = 0.07; st.shake = Math.max(st.shake, 6 + Math.min(10, killed * 0.4));
  } else if (killed > 0) {
    floatText(cx, cy, '+' + killed, '#4df2ff', 26);
  }
  if (!st.firstLoop) { st.firstLoop = true; if (MODE === 'schlinge') hint(L.hintLoop); }
}
function killEnemy(i, byLoop, cx, cy) {
  var e = st.enemies[i]; st.enemies.splice(i, 1);
  st.kills++;
  burst(e.x, e.y, TYPES[e.type].col, byLoop ? 10 : 6);
  var g = { x: e.x, y: e.y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, fly: byLoop, t: 0 };
  if (byLoop) { g.vx = (e.x - cx) * 1.6; g.vy = (e.y - cy) * 1.6; }
  st.gems.push(g);
  if (!byLoop) sfx('pop', 0.45, 0.95 + Math.random() * 0.1);
}
function hurtBoss(dmg, big) {
  var b = st.boss; if (!b || b.dead) return;
  b.hp = Math.max(0, b.hp - dmg); b.flash = Math.max(b.flash, 0.12);
  floatText(b.x + (Math.random() - 0.5) * 50, b.y - 40, String(Math.round(dmg * 10)), big ? '#ffd140' : '#fff4e6', big ? 30 : 18);
  if (b.hp <= 50 && b.phase === 1) { b.phase = 2; sfx('roar', 0.7); }
  if (b.hp <= 0) {
    b.dead = true; st.kills++;
    for (var k = 0; k < 4; k++) burst(b.x + (Math.random() - 0.5) * 90, b.y + (Math.random() - 0.5) * 90, k % 2 ? '#f0d8e4' : '#ff3fae', 16);
    st.bullets = [];
    st.enemies.slice().forEach(function () { killEnemy(st.enemies.length - 1, true, b.x, b.y); });
    sfx('bossDie', 0.9, 1, 0.05); st.shake = 18; st.hitstop = 0.18;
    callout(L.bossDown, '', '#ffd140', 46);
    win();
  }
}

/* ---------- Effekte ---------- */
function burst(x, y, col, n) {
  n = Math.min(n, 160 - st.parts.length);
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.283, v = 60 + Math.random() * 190;
    st.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.35 + Math.random() * 0.4, col: i % 3 ? col : '#fff4e6', s: 3 + Math.random() * 5 });
  }
}
function floatText(x, y, txt, col, size) { st.texts.push({ x: x, y: y, txt: txt, col: col, size: size, t: 0 }); }
function callout(txt, sub, col, size) { st.callout = { txt: txt, sub: sub, col: col, size: size, t: 0 }; }
var hintTimer = 0;
function hint(t) { var h = $('hint'); h.textContent = t || ''; }

/* ---------- Gegner ---------- */
function viewR() { return Math.hypot(W, H) / (2 * S) + 40; }
function spawnEnemy(type, x, y) {
  var T = TYPES[type];
  st.enemies.push({ type: type, x: x, y: y, hp: T.hp, hitT: 0, wob: Math.random() * 6, face: 1 });
}
function spawnGroup(n) {
  var p = st.p, a = Math.random() * 6.283, r = viewR();
  var cx = p.x + Math.cos(a) * r, cy = p.y + Math.sin(a) * r;
  if (st.boss) { cx = Math.cos(a) * (st.arenaR - 30); cy = Math.sin(a) * (st.arenaR - 30); }
  var pool = st.t < 6 ? ['fussel', 'fussel', 'motte'] : ['fussel', 'fussel', 'motte', 'flicken', 'knaeuel'];
  if (st.boss) pool = ['fussel', 'fussel', 'motte'];
  for (var i = 0; i < n; i++) spawnEnemy(pool[(Math.random() * pool.length) | 0], cx + (Math.random() - 0.5) * 70, cy + (Math.random() - 0.5) * 70);
}
function initWorld() {
  if (MODE === 'schlinge') {
    for (var i = 0; i < 4; i++) {
      var a = i * 1.57 + 0.6, r = 150 + Math.random() * 40;
      for (var k = 0; k < 4; k++) spawnEnemy(k % 3 ? 'fussel' : 'motte', Math.cos(a) * r + (Math.random() - 0.5) * 60, Math.sin(a) * r + (Math.random() - 0.5) * 60);
    }
  } else {
    for (var j = 0; j < 6; j++) { var b = j * 1.05; spawnEnemy('fussel', Math.cos(b) * 230, Math.sin(b) * 230 - 40); }
  }
}

function updateEnemies(dt) {
  var p = st.p, list = st.enemies;
  for (var i = 0; i < list.length; i++) {
    var e = list[i], T = TYPES[e.type];
    var dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    var spd = T.spd * (e.type === 'motte' ? 1 + 0.3 * Math.sin(st.t * 3 + e.wob) : 1);
    e.x += dx / d * spd * dt; e.y += dy / d * spd * dt;
    if (Math.abs(dx) > 4) e.face = dx > 0 ? 1 : -1;
    e.hitT = Math.max(0, e.hitT - dt);
    for (var j = i + 1; j < list.length; j++) {
      var o = list[j], ox = e.x - o.x, oy = e.y - o.y, od = ox * ox + oy * oy, rr = T.r + TYPES[o.type].r;
      if (od < rr * rr && od > 0.01) {
        od = Math.sqrt(od); var push = (rr - od) * 0.5 / od;
        e.x += ox * push; e.y += oy * push; o.x -= ox * push; o.y -= oy * push;
      }
    }
    if (d < T.r + 18) {
      e.x -= dx / d * (T.r + 18 - d); e.y -= dy / d * (T.r + 18 - d);
      hurtPlayer(4);
    }
    if (st.boss) clampArena(e, 10);
    if (d > viewR() + 260 && !st.boss) { e.x = p.x - dx * 0.6; e.y = p.y - dy * 0.6; }
  }
}
function hurtPlayer(dmg) {
  var p = st.p; if (p.inv > 0 || st.over) return;
  p.hp = Math.max(18, p.hp - dmg); p.inv = 0.7;
  st.shake = Math.max(st.shake, 4);
}
function clampArena(o, pad) {
  var d = Math.hypot(o.x, o.y), m = st.arenaR - pad;
  if (d > m) { o.x *= m / d; o.y *= m / d; }
}

/* ---------- Nadel (automatischer Angriff) ---------- */
function updateNeedles(dt) {
  var p = st.p;
  st.needleT -= dt;
  var rate = Math.max(0.28, 0.55 - (st.level - 1) * 0.06);
  if (st.needleT <= 0) {
    var best = null, bd = 270;
    st.enemies.forEach(function (e) { var d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } });
    if (st.boss && !st.boss.dead && Math.hypot(st.boss.x - p.x, st.boss.y - p.y) < 300 && (!best || !st.boss.shield)) best = st.boss;
    if (best) {
      var dx = best.x - p.x, dy = best.y - p.y, d = Math.hypot(dx, dy) || 1;
      st.needles.push({ x: p.x, y: p.y - 10, vx: dx / d * 520, vy: dy / d * 520, life: 0.7 });
      st.needleT = rate;
    } else st.needleT = 0.1;
  }
  for (var i = st.needles.length - 1; i >= 0; i--) {
    var n = st.needles[i]; n.x += n.vx * dt; n.y += n.vy * dt; n.life -= dt;
    var gone = n.life <= 0;
    for (var j = st.enemies.length - 1; j >= 0 && !gone; j--) {
      var e = st.enemies[j];
      if (Math.hypot(e.x - n.x, e.y - n.y) < TYPES[e.type].r + 6) {
        gone = true; e.hp -= 1; e.hitT = 0.12; e.x += n.vx * 0.02; e.y += n.vy * 0.02;
        if (e.hp <= 0) killEnemy(j, false);
      }
    }
    var b = st.boss;
    if (!gone && b && !b.dead && Math.hypot(b.x - n.x, b.y - n.y) < b.r) {
      gone = true;
      if (b.shield) { floatText(n.x, n.y - 10, '0', '#9aa', 14); }
      else { hurtBoss(1.7, false); }
    }
    if (gone) st.needles.splice(i, 1);
  }
}

/* ---------- Edelsteine / Level ---------- */
function updateGems(dt) {
  var p = st.p;
  for (var i = st.gems.length - 1; i >= 0; i--) {
    var g = st.gems[i]; g.t += dt;
    var dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy) || 1;
    if (d < 85) g.fly = true;
    if (g.fly && g.t > 0.18) { var v = 420 + g.t * 400; g.vx = dx / d * v; g.vy = dy / d * v; }
    else { g.vx *= 0.9; g.vy *= 0.9; }
    g.x += g.vx * dt; g.y += g.vy * dt;
    if (d < 20) {
      st.gems.splice(i, 1); st.xp++;
      if (st.xp >= st.xpNeed) {
        st.xp -= st.xpNeed; st.level++; st.xpNeed = Math.round(st.xpNeed * 1.35);
        sfx('levelUp', 0.55); floatText(p.x, p.y - 60, L.levelUp, '#ffd140', 24);
        burst(p.x, p.y, '#4df2ff', 14);
      }
    }
  }
}

/* ---------- Boss ---------- */
function updateBoss(dt) {
  var b = st.boss, p = st.p; if (!b || b.dead) return;
  b.t += dt; b.flash = Math.max(0, b.flash - dt);
  if (!b.shield) {
    b.open -= dt;
    if (b.open <= 0) { b.shield = true; hint(L.hintBoss); }
  }
  if (b.wind > 0) {
    b.wind -= dt; b.spin += dt * (8 + (1 - b.wind) * 14);
    if (b.wind <= 0) {
      var n = b.phase === 2 ? 20 : 14, gap = Math.atan2(b.gapY, b.gapX), gw = 0.55;
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.283;
        var diff = Math.atan2(Math.sin(a - gap), Math.cos(a - gap));
        if (Math.abs(diff) < gw) continue;
        st.bullets.push({ x: b.x, y: b.y, vx: Math.cos(a) * 135, vy: Math.sin(a) * 135, life: 4 });
      }
      sfx('attack', 0.5); st.shake = Math.max(st.shake, 5);
      b.spin = 0;
    }
  } else {
    var dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
    var spd = b.phase === 2 ? 46 : 36;
    if (d > b.r + 30) { b.x += dx / d * spd * dt; b.y += dy / d * spd * dt; }
    b.attackT -= dt;
    if (b.attackT <= 0) {
      b.wind = b.phase === 2 ? 0.8 : 1.1; b.attackT = b.phase === 2 ? 2.6 : 3.3;
      var ga = Math.atan2(dy, dx) + (Math.random() - 0.5) * 2.4;
      b.gapX = Math.cos(ga); b.gapY = Math.sin(ga);
    }
  }
  clampArena(b, b.r);
  var pd = Math.hypot(p.x - b.x, p.y - b.y);
  if (pd < b.r + 16) {
    var k = (b.r + 16 - pd) / (pd || 1); p.x += (p.x - b.x) * k; p.y += (p.y - b.y) * k; hurtPlayer(7);
  }
  for (var j = st.bullets.length - 1; j >= 0; j--) {
    var s = st.bullets[j]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (Math.hypot(s.x - p.x, s.y - p.y) < 20) { hurtPlayer(9); st.bullets.splice(j, 1); continue; }
    if (s.life <= 0 || Math.hypot(s.x, s.y) > st.arenaR + 20) st.bullets.splice(j, 1);
  }
}

/* ---------- Ablauf ---------- */
function win() {
  if (st.over) return;
  joy.on = false;
  st.over = true; st.won = true; st.endT = 0;
  cleared();
}
function showEnd() {
  var title = MODE === 'boss' ? fmt(L.endTitle_boss, Math.max(1, Math.round(st.t))) : fmt(L.endTitle_schlinge, st.kills);
  $('endTitle').textContent = title;
  $('end').classList.add('show'); $('end').setAttribute('aria-hidden', 'false');
  hint('');
}
function replay() {
  $('end').classList.remove('show'); $('end').setAttribute('aria-hidden', 'true');
  start();
}

function update(dt) {
  st.t += dt;
  var p = st.p;
  p.inv = Math.max(0, p.inv - dt);
  if (!st.over) {
    if (!touched && !bot.on && st.t > (QA === 'auto' ? 0 : 4)) bot.on = true;
    if (touched && !joy.on && !bot.on && st.t - lastInput > 5) bot.on = true;
    var dir = joyDir() || (bot.on ? botDir(dt) : { x: 0, y: 0 });
    p.moving = Math.hypot(dir.x, dir.y) > 0.05;
    p.x += dir.x * P_SPEED * dt; p.y += dir.y * P_SPEED * dt;
    if (Math.abs(dir.x) > 0.1) p.face = dir.x > 0 ? 1 : -1;
    if (p.moving) p.walk += dt * 11;
    if (st.boss) clampArena(p, 22);
    updateThread(dt);
  }
  if (st.boss) {
    st.arenaR += (ARENA - st.arenaR) * Math.min(1, dt * 2.2);
    if (st.introT === 0) { st.introT = 1; sfx('roar', 0.8); }
  }
  if (!st.over) {
    updateEnemies(dt);
    updateNeedles(dt);
    updateGems(dt);
    updateBoss(dt);
  }
  if (!st.over) {
    st.spawnT -= dt;
    var cap = st.boss ? 16 : Math.min(70, 26 + st.t * 1.6);
    if (st.spawnT <= 0 && st.enemies.length < cap) {
      spawnGroup(st.boss ? 2 : 3 + ((Math.random() * 3) | 0));
      st.spawnT = st.boss ? 1.6 : Math.max(0.45, 1.1 - st.t * 0.02);
    }
    if (MODE === 'schlinge' && (st.kills >= GOAL || st.t > 45)) { callout(L.waveDone, st.kills + ' ' + L.goal, '#ffd140', 44); sfx('levelUp', 0.7, 1, 0.15); win(); }
  } else {
    st.endT += dt;
    if (st.endT > 1.9 && !$('end').classList.contains('show')) showEnd();
  }
  for (var i = st.parts.length - 1; i >= 0; i--) {
    var q = st.parts[i]; q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.9; q.vy *= 0.9;
    if (q.life > q.max) st.parts.splice(i, 1);
  }
  for (var k = st.texts.length - 1; k >= 0; k--) { st.texts[k].t += dt; st.texts[k].y -= 34 * dt; if (st.texts[k].t > 0.9) st.texts.splice(k, 1); }
  for (var f = st.flashes.length - 1; f >= 0; f--) { st.flashes[f].t += dt; if (st.flashes[f].t > 0.6) st.flashes.splice(f, 1); }
  if (st.callout) { st.callout.t += dt; if (st.callout.t > 1.5) st.callout = null; }
  st.shake = Math.max(0, st.shake - dt * 30);
  // Beide Figuren bleiben im Blick, auch wenn die Puppe an den Arenarand läuft.
  var fx = p.x, fy = p.y;
  if (st.boss) {
    var reachX = Math.max(12, (W * 0.5 - 35) / S), reachY = Math.max(12, (H * 0.5 - 85) / S);
    fx += Math.max(-reachX, Math.min(reachX, (st.boss.x - p.x) * 0.44));
    fy += Math.max(-reachY, Math.min(reachY, (st.boss.y - p.y) * 0.44));
  }
  st.cam.x += (fx - st.cam.x) * Math.min(1, dt * 6); st.cam.y += (fy - st.cam.y) * Math.min(1, dt * 6);
  if (!st.over) {
    if (MODE === 'boss' && st.t > 0.5 && st.hintStage === 0) { st.hintStage = 1; hint(L.hintBoss); }
    if (MODE === 'schlinge' && st.hintStage === 0) { st.hintStage = 1; hint(L.hintMove); }
  }
}

/* ---------- Zeichnen ---------- */
function wx(x) { return (x - st.cam.x) * S + W / 2 + shakeX; }
function wy(y) { return (y - st.cam.y) * S + H / 2 + 14 + shakeY; }
var shakeX = 0, shakeY = 0, pattern = null;
function sprite(im, x, y, size, opts) {
  if (!ok(im)) return;
  opts = opts || {};
  var w = size * S, h = w * im.naturalHeight / im.naturalWidth;
  ctx.save();
  ctx.translate(wx(x), wy(y));
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.scale((opts.flip ? -1 : 1) * (opts.sx || 1), opts.sy || 1);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  ctx.drawImage(im, -w / 2, -h * (opts.anchor == null ? 0.5 : opts.anchor), w, h);
  if (opts.flash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = opts.flash; ctx.drawImage(im, -w / 2, -h * (opts.anchor == null ? 0.5 : opts.anchor), w, h); }
  ctx.restore();
}
function shadow(x, y, r) {
  ctx.fillStyle = 'rgba(10,4,18,.28)';
  ctx.beginPath(); ctx.ellipse(wx(x), wy(y), r * S, r * 0.4 * S, 0, 0, 6.283); ctx.fill();
}
function drawBg() {
  var im = IMG.bg;
  if (ok(im) && !pattern) pattern = ctx.createPattern(im, 'repeat');
  if (!pattern) { ctx.fillStyle = '#2a4a2a'; ctx.fillRect(0, 0, W, H); return; }
  var k = 300 / im.naturalWidth;
  ctx.save();
  ctx.translate(W / 2 - st.cam.x * S + shakeX, H / 2 + 14 - st.cam.y * S + shakeY);
  ctx.scale(S * k, S * k);
  var x0 = (st.cam.x - W / 2 / S - 40) / k, y0 = (st.cam.y - H / 2 / S - 40) / k;
  ctx.fillStyle = pattern;
  ctx.fillRect(x0, y0, (W / S + 80) / k, (H / S + 80) / k);
  ctx.restore();
  if (st.boss) {
    ctx.fillStyle = 'rgba(20,8,30,.35)'; ctx.fillRect(0, 0, W, H);
  }
}
function drawArena() {
  var r = st.arenaR * S, cx = wx(0), cy = wy(0);
  ctx.save();
  ctx.fillStyle = 'rgba(12,4,20,.55)';
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, r, 0, 6.283, true); ctx.fill('evenodd');
  ctx.lineWidth = 8 * S; ctx.strokeStyle = 'rgba(255,63,174,.35)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
  ctx.lineWidth = 3 * S; ctx.strokeStyle = '#ff6fd0'; ctx.stroke();
  ctx.lineWidth = 2 * S; ctx.strokeStyle = 'rgba(255,255,255,.7)';
  for (var i = 0; i < 36; i++) {
    var a = i / 36 * 6.283 + st.t * 0.15;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 7 * S), cy + Math.sin(a) * (r - 7 * S)); ctx.lineTo(cx + Math.cos(a) * (r + 5 * S), cy + Math.sin(a) * (r + 5 * S)); ctx.stroke();
  }
  ctx.restore();
}
function drawThread() {
  var pts = st.pts, n = pts.length; if (!n) return;
  var dim = st.cd > 0 ? 0.4 : 1;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Zusammenhängende Abschnitte einer Helligkeitsstufe gemeinsam zeichnen.
  for (var pass = 0; pass < 3; pass++) {
    ctx.lineWidth = (pass === 0 ? 17 : pass === 1 ? 7 : 2.4) * S;
    ctx.strokeStyle = pass === 2 ? '#fff' : '#40f2ff';
    var group = -1;
    for (var i = 1; i <= n; i++) {
      var age = i === n ? 0 : (st.t - st.times[i]) / LIFE;
      var band = Math.max(1, Math.ceil(8 * (1 - age)));
      if (group !== band) {
        if (group !== -1) ctx.stroke();
        group = band;
        ctx.globalAlpha = (pass === 0 ? 0.22 : pass === 1 ? 1 : 0.85) * band / 8 * dim;
        ctx.beginPath(); ctx.moveTo(wx(pts[i-1].x), wy(pts[i-1].y));
      }
      var q = i === n ? st.p : pts[i];
      ctx.lineTo(wx(q.x), wy(q.y));
    }
    ctx.stroke();
  }
  // Ein heller Knoten markiert den ältesten noch erreichbaren Fadenpunkt.
  if (n > 12 && !bot.on && !st.over) {
    ctx.globalAlpha = 0.85; ctx.strokeStyle = '#fff4b0'; ctx.lineWidth = 2 * S;
    ctx.beginPath(); ctx.arc(wx(pts[0].x), wy(pts[0].y), 7 * S, 0, 2 * Math.PI); ctx.stroke();
  }
  ctx.restore();
}
function drawFlashes() {
  st.flashes.forEach(function (f) {
    var a = 1 - f.t / 0.6;
    ctx.save();
    ctx.beginPath();
    f.poly.forEach(function (q, i) { if (i) ctx.lineTo(wx(q.x), wy(q.y)); else ctx.moveTo(wx(q.x), wy(q.y)); });
    ctx.closePath();
    ctx.fillStyle = 'rgba(64,242,255,' + (0.38 * a) + ')'; ctx.fill();
    ctx.lineWidth = (4 + 10 * (1 - a)) * S; ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.stroke();
    ctx.restore();
  });
}
function drawWorld() {
  var p = st.p, items = [];
  st.enemies.forEach(function (e) { items.push({ y: e.y, k: 'e', o: e }); });
  items.push({ y: p.y, k: 'p', o: p });
  if (st.boss && !st.boss.dead) items.push({ y: st.boss.y + 30, k: 'b', o: st.boss });
  items.sort(function (a, b) { return a.y - b.y; });
  st.gems.forEach(function (g) { sprite(IMG.gem, g.x, g.y, 17, { rot: Math.sin(st.t * 4 + g.x) * 0.2 }); });
  items.forEach(function (it) {
    if (it.k === 'e') {
      var e = it.o, T = TYPES[e.type];
      shadow(e.x, e.y + T.size * 0.36, T.r);
      var wob = Math.sin(st.t * 9 + e.wob);
      sprite(IMG[T.img], e.x, e.y, T.size, { flip: e.face < 0, sy: 1 + wob * 0.05, sx: 1 - wob * 0.04, rot: e.type === 'knaeuel' ? st.t * 3 * e.face : 0, flash: e.hitT > 0 ? 0.7 : 0 });
    } else if (it.k === 'b') {
      drawBoss(it.o);
    } else {
      shadow(p.x, p.y + 30, 19);
      var bob = p.moving ? -Math.abs(Math.sin(p.walk)) * 5 : Math.sin(st.t * 2) * 1.5;
      var blink = p.inv > 0 && Math.floor(p.inv * 14) % 2 === 0;
      sprite(IMG.ada, p.x, p.y + bob, 74, { flip: p.face < 0, rot: p.moving ? Math.sin(p.walk) * 0.07 : 0, alpha: blink ? 0.45 : 1 });
      var hw = 44 * S, hx = wx(p.x) - hw / 2, hy = wy(p.y + 42);
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(hx - 1, hy - 1, hw + 2, 6);
      ctx.fillStyle = '#5cf08a'; ctx.fillRect(hx, hy, hw * p.hp / 100, 4);
    }
  });
  st.needles.forEach(function (n) { sprite(IMG.nadel, n.x, n.y, 26, { rot: Math.atan2(n.vy, n.vx) }); });
  st.bullets.forEach(function (s) { sprite(IMG.shot, s.x, s.y, 22, { rot: st.t * 6 }); });
  st.parts.forEach(function (q) {
    var a = 1 - q.life / q.max;
    ctx.globalAlpha = a; ctx.fillStyle = q.col;
    ctx.beginPath(); ctx.arc(wx(q.x), wy(q.y), q.s * S * (0.5 + a * 0.5), 0, 6.283); ctx.fill();
  });
  ctx.globalAlpha = 1;
}
function drawBoss(b) {
  shadow(b.x, b.y + 58, 60);
  var wobble = b.wind > 0 ? Math.sin(b.spin) * 0.18 : Math.sin(b.t * 3) * 0.04;
  if (b.wind > 0 && b.gapX != null) {
    var ga = Math.atan2(b.gapY, b.gapX);
    ctx.save(); ctx.globalAlpha = 0.35 + 0.3 * Math.sin(st.t * 20);
    ctx.fillStyle = '#4df2ff';
    ctx.beginPath(); ctx.moveTo(wx(b.x), wy(b.y));
    ctx.arc(wx(b.x), wy(b.y), 260 * S, ga - 0.5, ga + 0.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  sprite(IMG.boss, b.x, b.y, b.size, { rot: wobble, flash: b.flash > 0 ? 0.8 : 0, sx: b.wind > 0 ? 1 + Math.sin(b.spin * 2) * 0.05 : 1 });
  if (!b.shield && b.open > 0) {
    // Verbleibendes Angriffsfenster, ohne das Ziel zu verdecken.
    ctx.save(); ctx.lineWidth = 4 * S; ctx.lineCap = 'round';
    ctx.strokeStyle = '#4df2ff'; ctx.beginPath();
    ctx.arc(wx(b.x), wy(b.y), (b.r + 26) * S, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * b.open / 3.6);
    ctx.stroke(); ctx.restore();
  }
  if (b.shield) {
    ctx.save();
    var r = (b.r + 26) * S, cx = wx(b.x), cy = wy(b.y);
    ctx.lineWidth = 4 * S; ctx.strokeStyle = 'rgba(255,210,74,.9)'; ctx.setLineDash([10 * S, 7 * S]); ctx.lineDashOffset = -st.t * 40;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,210,74,.08)'; ctx.fill();
    ctx.restore();
  }
}
function txt(s, x, y, size, col, align) {
  ctx.font = '900 ' + size + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size * 0.16); ctx.strokeStyle = '#1a0f26'; ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function drawHud() {
  var y = hudTop + 8, w = Math.min(W - 24, 360), x = (W - w) / 2;
  if (MODE === 'schlinge') {
    var f = Math.min(1, st.kills / GOAL);
    ctx.fillStyle = 'rgba(20,12,31,.75)'; roundRect(x, y, w, 24, 12); ctx.fill();
    ctx.fillStyle = '#40f2ff'; if (f > 0) { roundRect(x + 3, y + 3, (w - 6) * f, 18, 9); ctx.fill(); }
    txt(Math.min(st.kills, GOAL) + ' / ' + GOAL + '  ' + L.goal, W / 2, y + 12.5, 13, '#fff4e6');
    var xw = w * 0.6, xx = (W - xw) / 2, yy = y + 30;
    ctx.fillStyle = 'rgba(20,12,31,.6)'; roundRect(xx, yy, xw, 9, 4); ctx.fill();
    ctx.fillStyle = '#ffd24a'; roundRect(xx + 2, yy + 2, Math.max(0, (xw - 4) * st.xp / st.xpNeed), 5, 2); ctx.fill();
    txt(L.lv + ' ' + st.level, xx - 8, yy + 4.5, 12, '#ffd24a', 'right');
  } else if (st.boss) {
    var b = st.boss;
    txt(L.bossName, W / 2, y + 8, 16, '#ff5fc4');
    ctx.fillStyle = 'rgba(20,12,31,.75)'; roundRect(x, y + 20, w, 14, 7); ctx.fill();
    ctx.fillStyle = b.shield ? '#ff3fae' : '#ffd24a'; if (b.hp > 0) { roundRect(x + 2, y + 22, (w - 4) * b.hp / b.max, 10, 5); ctx.fill(); }
  }
  if (st.callout) {
    var c = st.callout, t = c.t, sc = t < 0.15 ? 0.6 + t / 0.15 * 0.55 : t < 0.3 ? 1.15 - (t - 0.15) / 0.15 * 0.15 : 1;
    var a = t > 1.2 ? 1 - (t - 1.2) / 0.3 : 1;
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.translate(W / 2, H * 0.3); ctx.scale(sc, sc); ctx.rotate(-0.05);
    ctx.font = '900 ' + c.size + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
    var fit = Math.min(c.size, c.size * (W * 0.84 / 1.15) / Math.max(1, ctx.measureText(c.txt).width));
    txt(c.txt, 0, 0, fit, c.col);
    if (c.sub) txt(c.sub, 0, c.size * 0.85, 17, '#fff4e6');
    ctx.restore();
  }
  st.texts.forEach(function (t2) {
    ctx.globalAlpha = Math.max(0, 1 - t2.t / 0.9);
    txt(t2.txt, wx(t2.x), wy(t2.y), t2.size * Math.min(1.3, S), t2.col);
  });
  ctx.globalAlpha = 1;
}
function roundRect(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawJoy() {
  var ox, oy, kx, ky, show = false, alpha = 1;
  if (joy.on) { ox = joy.sx; oy = joy.sy; var d = joyDir() || { x: 0, y: 0 }; kx = ox + d.x * 46; ky = oy + d.y * 46; show = true; }
  else if (bot.on && !st.over && !handGone) {
    if (W > H * 1.2) { ox = 90; oy = H - 95; } else { ox = W / 2; oy = H - Math.max(150, H * 0.33); } var bd = botDir(0); kx = ox + bd.x * 40; ky = oy + bd.y * 40; show = true; alpha = 0.85;
  }
  if (!show) return;
  ctx.save(); ctx.globalAlpha = alpha * 0.8;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.fillStyle = 'rgba(20,12,31,.25)';
  ctx.beginPath(); ctx.arc(ox, oy, 52, 0, 6.283); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(64,242,255,.85)'; ctx.beginPath(); ctx.arc(kx, ky, 20, 0, 6.283); ctx.fill();
  ctx.restore();
  if (!joy.on && ok(HAND)) {
    var hs = 56; ctx.drawImage(HAND, kx - hs * 0.25, ky - hs * 0.1, hs * 0.76, hs);
  }
}

function draw() {
  shakeX = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;
  shakeY = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBg();
  if (st.boss) drawArena();
  drawFlashes();
  drawThread();
  drawWorld();
  var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(20,8,30,0)'); vg.addColorStop(1, 'rgba(20,8,30,.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  drawHud();
  drawJoy();
}

/* ---------- Schleife ---------- */
var last = 0, frames = 0, lastPaint = -Infinity;
function frame(now) {
  requestAnimationFrame(frame);
  var paused = hostPaused || document.hidden;
  if (!last || paused) { last = now; if (!frames) { draw(); frames++; setTimeout(ready, 0); } return; }
  var dt = Math.min(0.05, (now - last) / 1000) * SPEED; last = now;
  if (st.over && st.endT > 1.9 && lastPaint !== -Infinity) return;
  if (st.hitstop > 0) { st.hitstop -= dt; dt *= 0.08; }
  var steps = Math.ceil(dt / 0.02);
  for (var i = 0; i < steps; i++) update(dt / steps);
  if (now - lastPaint < 15.6) return;
  lastPaint = now;
  draw(); frames++;
  if (frames === 1) setTimeout(ready, 0);
}

function start() {
  st = newState(); bot.on = QA === 'auto'; bot.c = null; touched = false; lastInput = 0; joy.on = false;
  resetThread(st.p.x, st.p.y);
  initWorld(); hint('');
}

/* ---------- Oberfläche ---------- */
function setup() {
  $('appIcon').src = A.icon; $('endIcon').src = A.icon; $('endArt').src = A.endArt;
  $('gameName').textContent = L['sub_' + MODE];
  $('ctaTop').textContent = L.cta; $('ctaEndLabel').textContent = L.endCta; $('replay').textContent = L.replay;
  $('endText').textContent = L.endText;
  $('ctaTop').addEventListener('click', cta); $('ctaEnd').addEventListener('click', cta);
  $('replay').addEventListener('click', replay);
  $('sound').addEventListener('click', function () { soundOn = !soundOn; ensureAudio(); renderSound(); });
  renderSound();
  document.addEventListener('visibilitychange', function () { last = 0; joy.on = false; });
  resize(); start();
  requestAnimationFrame(frame);
  setTimeout(ready, 400);
  window.__nwQA = {
    step: function (sec) { for (var i = 0; i < Math.round(sec * 60); i++) update(1 / 60); draw(); return this.state(); },
    state: function () {
      return { mode: MODE, t: +st.t.toFixed(2), kills: st.kills, loops: st.loops, level: st.level, enemies: st.enemies.length,
        boss: st.boss ? { hp: +st.boss.hp.toFixed(1), shield: st.boss.shield, dead: st.boss.dead } : null,
        over: st.over, end: $('end').classList.contains('show'), bot: bot.on, sounds: Object.keys(bufs).length, audio: ac ? ac.state : 'none', ready: readySent, cleared: clearedSent, lang: lang };
    }
  };
}
setup();
})();
