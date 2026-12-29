(function () {
'use strict';
/* Plüschparade (SILK FLOW) – spielbare Anzeige. Plüschis hängen an Ketten, nur das untere Ende ist greifbar.
   Gruppen gleicher Tiere wandern an eine leere Kette oder an ein gleiches Ende. Hängen vier Gleiche unten,
   jubeln sie kurz, dann schnappt der Greifer das Set und wirft es in die passende Kapsel.
   Mechanik aus der Plush-Parade-Anzeige (Lucky Catch, tools/playable), Aussehen, Zeiten und Lichtsplitter wie
   in Silk Flow (components/parade/game.ts): 5 Lichtsplitter je Set × Streak (×1,5 / ×2), +3 je Extra-Set bei
   mehreren auf einmal, +18 für den geschafften Automaten (Level 1). Drei Sets = Automat geschafft. */
var SF = window.SF, $ = SF.$, IMG = SF.IMG;

var TEXT = {
de: { title: 'Plüschparade', level: 'Level %d', sets: '%d/3 Sets', shards: 'Lichtsplitter', now: 'JETZT',
  hintStart: '<b>Tippe</b> den Hasen an – oder zieh ihn rüber', hintPick: 'An eine <b>leere Kette</b> oder an <b>gleiche Tiere</b> hängen',
  hintSet: '<b>4 Gleiche</b> unten – der Greifer schnappt zu!', hintMore: 'Sortiere weiter – noch <b>%d</b> Sets', hintLast: 'Nur noch <b>ein</b> Set!',
  hintDouble: '<b>Zwei Sets</b> mit einem Zug – probier’s!', deny: 'Passt da nicht hin', stuck: 'Keine Züge mehr – neuer Versuch!',
  cleared: 'Automat geschafft!', board: 'Plüschparade-Spielfeld' },
en: { title: 'Plush Parade', level: 'Level %d', sets: '%d/3 sets', shards: 'Light shards', now: 'NOW',
  hintStart: '<b>Tap</b> the bunny – or drag it over', hintPick: 'Hang them on an <b>empty chain</b> or on <b>matching plushies</b>',
  hintSet: '<b>4 of a kind</b> at the bottom – the claw grabs them!', hintMore: 'Keep sorting – <b>%d</b> sets to go', hintLast: 'Just <b>one</b> set to go!',
  hintDouble: '<b>Two sets</b> in one move – try it!', deny: 'That doesn’t fit there', stuck: 'No moves left – fresh start!',
  cleared: 'Machine cleared!', board: 'Plush Parade board' },
es: { title: 'Desfile de Peluches', level: 'Nivel %d', sets: '%d/3 sets', shards: 'Fragmentos de luz', now: 'AHORA',
  hintStart: '<b>Toca</b> el conejito o arrástralo', hintPick: 'Cuélgalos en una <b>cadena vacía</b> o junto a <b>peluches iguales</b>',
  hintSet: '<b>4 iguales</b> abajo: ¡la garra los atrapa!', hintMore: 'Sigue ordenando: faltan <b>%d</b> sets', hintLast: '¡Solo falta <b>un</b> set!',
  hintDouble: '<b>Dos sets</b> con un solo movimiento: ¡pruébalo!', deny: 'Ahí no cabe', stuck: 'No quedan movimientos: ¡otra vez!',
  cleared: '¡Máquina completada!', board: 'Tablero del Desfile de Peluches' },
fr: { title: 'Parade des Peluches', level: 'Niveau %d', sets: '%d/3 sets', shards: 'Éclats de lumière', now: 'MAINTENANT',
  hintStart: '<b>Touche</b> le lapin ou fais-le glisser', hintPick: 'Accroche-les à une <b>chaîne vide</b> ou à des <b>peluches identiques</b>',
  hintSet: '<b>4 identiques</b> en bas : la pince les attrape !', hintMore: 'Continue à trier : encore <b>%d</b> sets', hintLast: 'Plus qu’<b>un</b> set !',
  hintDouble: '<b>Deux sets</b> en un seul coup : essaie !', deny: 'Ça ne va pas là', stuck: 'Plus aucun coup : on recommence !',
  cleared: 'Machine terminée !', board: 'Plateau de la Parade des Peluches' },
it: { title: 'Parata di Peluche', level: 'Livello %d', sets: '%d/3 set', shards: 'Schegge di luce', now: 'ORA',
  hintStart: '<b>Tocca</b> il coniglietto o trascinalo', hintPick: 'Appendili a una <b>catena vuota</b> o a <b>peluche uguali</b>',
  hintSet: '<b>4 uguali</b> in fondo: la pinza li afferra!', hintMore: 'Continua a ordinare: mancano <b>%d</b> set', hintLast: 'Manca solo <b>un</b> set!',
  hintDouble: '<b>Due set</b> con una sola mossa: provaci!', deny: 'Lì non ci sta', stuck: 'Nessuna mossa possibile: si ricomincia!',
  cleared: 'Macchina completata!', board: 'Tabellone della Parata di Peluche' },
nl: { title: 'Knuffelparade', level: 'Level %d', sets: '%d/3 sets', shards: 'Lichtscherven', now: 'NU',
  hintStart: '<b>Tik</b> op het konijntje – of sleep het', hintPick: 'Hang ze aan een <b>lege ketting</b> of bij <b>dezelfde knuffels</b>',
  hintSet: '<b>4 dezelfde</b> onderaan – de grijper pakt ze!', hintMore: 'Blijf sorteren – nog <b>%d</b> sets', hintLast: 'Nog maar <b>één</b> set!',
  hintDouble: '<b>Twee sets</b> met één zet – probeer het!', deny: 'Dat past daar niet', stuck: 'Geen zetten meer – opnieuw!',
  cleared: 'Automaat gehaald!', board: 'Speelveld van de Knuffelparade' },
pt: { title: 'Desfile de Pelúcias', level: 'Nível %d', sets: '%d/3 sets', shards: 'Fragmentos de luz', now: 'AGORA',
  hintStart: '<b>Toque</b> no coelhinho ou arraste-o', hintPick: 'Pendure numa <b>corrente vazia</b> ou junto a <b>pelúcias iguais</b>',
  hintSet: '<b>4 iguais</b> embaixo: a garra pega!', hintMore: 'Continue organizando: faltam <b>%d</b> sets', hintLast: 'Falta só <b>um</b> set!',
  hintDouble: '<b>Dois sets</b> numa só jogada: experimente!', deny: 'Não cabe aí', stuck: 'Sem jogadas: vamos de novo!',
  cleared: 'Máquina concluída!', board: 'Tabuleiro do Desfile de Pelúcias' }
};
var L = SF.texts(TEXT);
var SPEED = SF.SPEED;

// Tiere: 0 Bär, 1 Hase, 2 Küken (Bilder p0–p2, Farben wie die Filz-Plüschis im Spiel)
var TINT = ['#5fc9b4', '#ff8fb8', '#ffd84a'];
var SET = 4, CAP = 5, NCH = 4;
// Ketten von oben nach unten; das letzte Element ist das freie Ende. Vier Bären warten hinter einem Hasen:
// wer erst drei Hasen sammelt, räumt mit dem letzten Zug zwei Sets auf einmal ab („Double!“).
var START = [[0, 0, 0, 0, 1], [1, 1, 2, 2], [2, 2, 1], []];
var ORDERS = [2, 1, 0]; // Kapseln: Küken, Hasen, Bären
var SCRIPT = [[2, 3], [1, 2], [3, 1], [0, 1]]; // Weg für Finger und Autoplay, solange der Spieler ihm folgt
var SET_SHARDS = 5, MULTI_SHARDS = 3, CLEAR_SHARDS = 18;
var NIGHT = '#172431', PANEL = '#243747', LINE = '#759894', MINT = '#badbd1', GOLD = '#edd785', CREAM = '#fff3dc', INK = '#27333d';
var SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif', SERIF = 'Georgia,"Times New Roman","Noto Serif",serif';

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOut(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function back(t) { t = clamp(t, 0, 1); var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function mix(a, b, t) {
  var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), out = '#';
  for (var s = 16; s >= 0; s -= 8) out += ('0' + Math.round(lerp((x >> s) & 255, (y >> s) & 255, t)).toString(16)).slice(-2);
  return out;
}
function rgba(hex, a) { var x = parseInt(hex.slice(1), 16); return 'rgba(' + ((x >> 16) & 255) + ',' + ((x >> 8) & 255) + ',' + (x & 255) + ',' + a + ')'; }

// --- Bilder (eingefärbt wie pen.tex mit Farbe im Spiel) -----------------------------------
var cv = $('cv'), ctx = cv.getContext('2d'), stage = $('stage'), hudEl = $('hud');
var tints = {};
function tinted(k, col, shadow) {
  var key = k + col + (shadow ? 's' : '');
  if (tints[key]) return tints[key];
  if (!SF.imgOk(k)) return null;
  var im = IMG[k], c = document.createElement('canvas');
  c.width = im.naturalWidth; c.height = im.naturalHeight;
  var g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = shadow ? 'source-in' : 'multiply';
  g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  if (!shadow) { g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); }
  tints[key] = c;
  return c;
}
/** Bild mittig bei (x, y); col färbt ein, shadow macht eine Silhouette. */
function img(k, x, y, w, h, a, col, shadow) {
  var src = col ? tinted(k, col, shadow) : (SF.imgOk(k) ? IMG[k] : null);
  if (!src) return false;
  var ga = ctx.globalAlpha;
  if (a != null) ctx.globalAlpha = ga * clamp(a, 0, 1);
  ctx.drawImage(src, x - w / 2, y - h / 2, w, h);
  ctx.globalAlpha = ga;
  return true;
}
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function circle(x, y, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.fill(); }
function ring(x, y, r, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2); ctx.stroke(); }
function text(s, x, y, size, col, weight, font, outline) {
  ctx.font = (weight || 800) + ' ' + Math.round(size) + 'px ' + (font || SANS);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (outline) { ctx.lineJoin = 'round'; ctx.lineWidth = outline; ctx.strokeStyle = INK; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}

// --- Spielstand ---------------------------------------------------------------------------
var chains, capsules, nextId, setsDone, shards, shownShards, streak, flights, floats, parts, timers;
var selected, drag, idleT, autoMoves, busyT, won, wonT, endShown, hintMode, shakeT, shakeC, moves, clock, stuckT, beltOff, flashT;
function plush(kind) { return { id: ++nextId, k: kind, x: 0, y: 0, s: 1, fly: null, placed: false }; }
function reset() {
  nextId = 0;
  chains = START.map(function (ch) { return ch.map(plush); });
  capsules = ORDERS.map(function (k, i) { return { k: k, slot: i, x: 0, y: 0, filled: false, t: 0, gone: false }; });
  setsDone = 0; shards = 0; shownShards = 0; streak = 0; moves = 0; clock = 0; stuckT = 0; beltOff = 0; flashT = 0;
  flights = []; floats = []; parts = []; timers = [];
  selected = -1; drag = null; idleT = 0; autoMoves = 0; busyT = 0;
  won = false; wonT = 0; endShown = false; hintMode = 'start'; shakeT = 0; shakeC = -1;
  hintMove = null; stuck = false; hintDouble = false; handT = 0;
  SF.hideEnd(); handOff();
  hud();
}
/** Aufgaben in Spielzeit (stehen bei Pause still, laufen mit ?speed= schneller). */
function later(sec, fn) { timers.push({ at: clock + sec, fn: fn }); }

// Regeln (wie PlushBoard: Gruppe am freien Ende, Ziel leer oder gleiches Ende, Teilzüge bei wenig Platz)
function groupSize(ch) {
  var n = ch.length; if (!n) return 0;
  var k = ch[n - 1].k, g = 0;
  for (var i = n - 1; i >= 0 && ch[i].k === k; i--) g++;
  return g;
}
function canMove(a, b) {
  if (a === b || a < 0 || b < 0) return 0;
  var from = chains[a], to = chains[b], g = groupSize(from);
  if (!g) return 0;
  if (to.length && to[to.length - 1].k !== from[from.length - 1].k) return 0;
  return Math.min(g, CAP - to.length);
}
// Kleine Simulation auf Tierlisten: Zug ausführen und fertige Sets abräumen (auch das freigelegte Set der Quelle).
function kindsNow() { return chains.map(function (c) { return c.map(function (p) { return p.k; }); }); }
function stateKey(st) { return st.map(function (c) { return c.join(''); }).join('|'); }
function simMove(st, a, b) {
  var A2 = st[a], B2 = st[b], n = A2.length;
  if (a === b || !n) return null;
  if (B2.length && B2[B2.length - 1] !== A2[n - 1]) return null;
  var g = 0; for (var i = n - 1; i >= 0 && A2[i] === A2[n - 1]; i--) g++;
  var k = Math.min(g, CAP - B2.length); if (k <= 0) return null;
  var nx = st.map(function (c) { return c.slice(); });
  nx[b] = nx[b].concat(nx[a].splice(n - k, k));
  var sets = 0;
  nx = nx.map(function (c) {
    var m = c.length;
    if (m >= SET) { var kk = c[m - 1], all = true; for (var j = m - SET; j < m; j++) if (c[j] !== kk) all = false; if (all) { sets++; return c.slice(0, m - SET); } }
    return c;
  });
  return { st: nx, sets: sets, k: k, whole: !B2.length && k === n };
}
// Kürzester Weg zum leeren Automaten (Breitensuche über den kleinen Zustandsraum).
function solve(start) {
  var seen = {}, queue = [{ st: start, first: null }];
  seen[stateKey(start)] = 1;
  for (var index = 0; index < queue.length; index++) {
    var cur = queue[index], total = 0;
    cur.st.forEach(function (c) { total += c.length; });
    if (!total) return cur.first;
    for (var a = 0; a < NCH; a++) for (var b = 0; b < NCH; b++) {
      var r = simMove(cur.st, a, b);
      if (!r || r.whole) continue; // ganze Kette an eine leere hängen bringt nichts
      var kk = stateKey(r.st); if (seen[kk]) continue; seen[kk] = 1;
      queue.push({ st: r.st, first: cur.first || { a: a, b: b } });
    }
  }
  return null;
}
var SCRIPT_KEYS = (function () {
  var st = START.map(function (c) { return c.slice(); }), keys = [];
  SCRIPT.forEach(function (m) { keys.push(stateKey(st)); st = simMove(st, m[0], m[1]).st; });
  return keys;
})();
function nextMove() {
  var st = kindsNow(), i = SCRIPT_KEYS.indexOf(stateKey(st));
  return i >= 0 ? { a: SCRIPT[i][0], b: SCRIPT[i][1] } : solve(st);
}

// --- Layout (Pixel der Bühne zwischen Kopf- und Hinweisleiste) ----------------------------
var W = 0, H = 0, DPR = 1, land = false, lay = {};
function resize() {
  W = stage.clientWidth || 360; H = stage.clientHeight || 520;
  DPR = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1400000 / Math.max(1, W * H)));
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  land = innerWidth > innerHeight * 1.15;
  document.documentElement.classList.toggle('landscape', land);
  var cap, cy, hb;
  if (land) {
    // Links Kopfzeile und Kapselband, rechts Schiene und Ketten
    var colW = clamp(W * 0.27, 140, 210);
    hudEl.style.width = (colW - 8) + 'px';
    hb = hudEl.offsetTop + hudEl.offsetHeight;
    lay.panel = { x: 4, y: 2, w: W - 8, h: H - 4 };
    lay.board = { x: colW + 6, y: 2, w: W - colW - 12, h: H - 4 };
    cap = clamp(Math.min((colW - 14) / 3.15, (H - hb - 14) / 1.45), 28, 70);
    cy = hb + 14 + cap * 0.55;
    lay.capX = function (i) { return 8 + (colW - 8) * (i + 0.5) / 3; };
    lay.belt = { x: 6, y: cy + cap * 0.36, w: colW - 8, h: Math.max(14, cap * 0.3) };
    lay.railY = lay.board.y + 16;
  } else {
    hudEl.style.width = '';
    hb = hudEl.offsetTop + hudEl.offsetHeight;
    lay.panel = lay.board = { x: 6, y: hb + 6, w: W - 12, h: H - hb - 10 };
    var bw = Math.min(lay.board.w, 560), bx = (W - bw) / 2;
    cap = clamp(Math.min(bw / 5.4, lay.board.h * 0.13), 40, 96);
    cy = lay.board.y + 12 + cap * 0.5;
    lay.capX = function (i) { return bx + bw * (0.2 + i * 0.3); };
    lay.belt = { x: lay.board.x + 6, y: cy + cap * 0.36, w: lay.board.w - 12, h: Math.max(16, cap * 0.28) };
    lay.railY = lay.belt.y + lay.belt.h + 18;
  }
  lay.cap = cap; lay.capY = cy;
  var b = lay.board, aw = Math.min(b.w - 12, 560);
  lay.bx = b.x + (b.w - aw) / 2; lay.bw = aw; lay.colW = aw / NCH;
  lay.chainTop = lay.railY + 14;
  var bottom = b.y + b.h - (land ? 6 : 24);
  lay.d = Math.max(20, Math.min(lay.colW * 0.84, (bottom - lay.chainTop - 10) / (CAP * 1.05), 92));
  lay.boardBottom = slotPos(0, CAP - 1).y + lay.d * 0.6;
  lay.s = clamp(lay.d / 80, 0.5, 1.1);
  if (capsules) capsules.forEach(function (c) { c.x = lay.capX(c.slot); c.y = cy; });
}
function chainX(c) { return lay.bx + lay.colW * (c + 0.5); }
function slotPos(c, i) { return { x: chainX(c), y: lay.chainTop + 6 + lay.d * 0.5 + i * lay.d * 1.05 }; }
function columnAt(x, y) {
  if (x < lay.bx - 6 || x > lay.bx + lay.bw + 6 || y < lay.railY - 24 || y > lay.boardBottom + lay.d * 0.6) return -1;
  return clamp(Math.floor((x - lay.bx) / lay.colW), 0, NCH - 1);
}

// --- Züge ---------------------------------------------------------------------------------
function select(c) { selected = c; SF.sfx('pick', 0.6, 0.85); setHint(); }
function doMove(a, b, viaDrag) {
  var k = canMove(a, b);
  if (!k) return false;
  var from = chains[a], to = chains[b];
  var moved = from.splice(from.length - k, k);
  moved.forEach(function (p, i) {
    var dst = slotPos(b, to.length + i);
    p.fly = { t: -i * 0.05, dur: viaDrag ? 0.16 : 0.3, fx: p.x, fy: p.y, tx: dst.x, ty: dst.y, arc: viaDrag ? 0 : lay.d * 0.55 };
  });
  for (var i = 0; i < moved.length; i++) to.push(moved[i]);
  selected = -1; moves++; idleT = 0; hintMove = null; stuckT = 0; stuck = false;
  later(viaDrag ? 0.12 : 0.26, function () { SF.sfx('land', 0.7, 1 + Math.min(0.2, to.length * 0.03)); });
  var wait = (viaDrag ? 0.2 : 0.34) + k * 0.05;
  busyT = Math.max(busyT, wait + 0.02);
  later(wait, checkSets);
  if (hintMode === 'start') hintMode = 'more';
  setHint();
  return true;
}
function deny(c) { shakeT = 0.4; shakeC = c; SF.sfx('deny', 0.55); flash(L.deny); }
function checkSets() {
  var found = [];
  for (var c = 0; c < NCH; c++) {
    var ch = chains[c], n = ch.length;
    if (n < SET) continue;
    var k = ch[n - 1].k, all = true;
    for (var i = n - SET; i < n; i++) if (ch[i].k !== k) all = false;
    if (all) found.push({ c: c, items: ch.splice(n - SET, SET) });
  }
  if (!found.length) return;
  found.forEach(function (s, i) { startClear(s.c, s.items, i); });
  // Lob wie im Spiel: gesprochen und oben in der Schleife, nie über dem Automaten
  if (found.length >= 2) {
    SF.sfx('double', 0.8);
    SF.praise(3, found.length, true);
    later(CHEER + C_CARRY + 0.3, function () {
      shards += MULTI_SHARDS * (found.length - 1);
      floats.push({ x: W / 2, y: lay.railY + lay.d * 0.2, t: 0, text: '+' + MULTI_SHARDS * (found.length - 1), col: GOLD });
    });
  } else {
    if (streak >= 2) SF.sfx(streak === 2 ? 'combo1' : 'combo2', 0.7);
    SF.praise(Math.min(5, streak + 1), 0, true);
  }
  hintMode = 'set'; setHint();
}
function multOf(s) { return s >= 5 ? 3 : s >= 3 ? 2 : s >= 2 ? 1.5 : 1; }
function multText(s) { var m = multOf(s); return m % 1 ? m.toFixed(1) : String(m); }
function startClear(c, items, index) {
  var cap = capsules.filter(function (q) { return !q.filled && q.k === items[0].k; })[0] || capsules.filter(function (q) { return !q.filled; })[0];
  cap.filled = true;
  streak++;
  var from = items.map(function (p) { return { x: p.x, y: p.y }; });
  flights.push({ c: c, items: items, from: from, cap: cap, t: -0.12 * index, gain: Math.round(SET_SHARDS * multOf(streak)), mult: streak, idx: index, rung: 0, clawed: false, filled: false });
  busyT = Math.max(busyT, 1.0);
  hud();
}

// --- Eingabe ------------------------------------------------------------------------------
var pointer = { x: 0, y: 0 };
function local(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
cv.addEventListener('pointerdown', function (e) {
  SF.ensureAudio();
  if (won || e.button || !e.isPrimary || SF.paused()) return;
  var p = local(e); pointer = p;
  idleT = 0;
  try { cv.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
  if (busyT > 0) return;
  var c = columnAt(p.x, p.y);
  if (c < 0) { if (selected >= 0) { selected = -1; setHint(); } return; }
  if (selected >= 0 && selected !== c) {
    if (canMove(selected, c)) { doMove(selected, c, false); return; }
    if (groupSize(chains[c])) { select(c); drag = { src: c, x0: p.x, y0: p.y, on: false, fresh: true }; return; }
    deny(c); selected = -1; return;
  }
  if (selected === c) { drag = { src: c, x0: p.x, y0: p.y, on: false, fresh: false }; return; }
  if (groupSize(chains[c])) { select(c); drag = { src: c, x0: p.x, y0: p.y, on: false, fresh: true }; }
});
cv.addEventListener('pointermove', function (e) {
  if (!drag || !e.isPrimary || SF.paused()) return;
  var p = local(e); pointer = p;
  if (drag && !drag.on && Math.hypot(p.x - drag.x0, p.y - drag.y0) > 12) drag.on = true;
  if (drag) idleT = 0;
});
function release(e) {
  if (!e.isPrimary || SF.paused()) return;
  var p = local(e); pointer = p;
  if (!drag) return;
  var d = drag; drag = null;
  if (d.on) {
    var c = columnAt(p.x, p.y);
    if (c >= 0 && c !== d.src && canMove(d.src, c)) { doMove(d.src, c, true); return; }
    if (c >= 0 && c !== d.src) deny(c);
    selected = -1; setHint(); return;
  }
  if (!d.fresh && selected === d.src) { selected = -1; setHint(); }
}
cv.addEventListener('pointerup', release);
cv.addEventListener('pointercancel', function (e) { if (e.isPrimary) { drag = null; selected = -1; setHint(); } });

// --- Hinweise, Finger und Autoplay --------------------------------------------------------
var hintMove = null, stuck = false, hintDouble = false, handT = 0, handOn = false;
function flash(msg) { flashT = 1.3; SF.hint(msg); }
function setHint() {
  if (flashT > 0) return;
  var h = '';
  if (won) h = '';
  else if (hintMode === 'start' && selected < 0) h = L.hintStart;
  else if (selected >= 0) h = L.hintPick;
  else if (hintMode === 'set') h = L.hintSet;
  else if (hintDouble) h = L.hintDouble;
  else { var left = 3 - setsDone - flights.length; h = left <= 1 ? L.hintLast : SF.fmt(L.hintMore, left); }
  SF.hint(h);
}
function updateHint(dt) {
  if (won || busyT > 0 || drag) { if (!won) hintMove = null; return; }
  idleT += dt;
  if (!hintMove && !stuck) {
    hintMove = nextMove(); stuck = !hintMove; handT = 0;
    var sim = hintMove && simMove(kindsNow(), hintMove.a, hintMove.b);
    var dbl = !!(sim && sim.sets >= 2);
    if (dbl !== hintDouble) { hintDouble = dbl; setHint(); }
  }
  if (!hintMove) {
    // Sackgasse: wie im Spiel startet der Automat neu.
    if (flights.length || setsDone >= 3) return;
    stuckT += dt;
    if (stuckT > 0.6 && stuckT - dt <= 0.6) { flash(L.stuck); SF.sfx('deny', 0.55); }
    if (stuckT > 2.2) { reset(); resize(); setHint(); SF.sfx('start', 0.5); }
    return;
  }
  handT += dt;
  var wait = SF.QA ? 0.5 : selected >= 0 ? 9 : autoMoves ? 3.4 : 6.0;
  if (idleT > wait) {
    autoMoves++;
    var m = hintMove; hintMove = null; idleT = 0;
    if (selected !== m.a) select(m.a);
    busyT = 0.34;
    later(0.32, function () { busyT = 0; if (!won && canMove(m.a, m.b)) doMove(m.a, m.b, false); idleT = 0; });
  }
}
function showHand() { return !won && busyT <= 0 && !drag && hintMove && idleT > (setsDone || moves ? 2.4 : 0.6); }
function handOff() { if (handOn) { handOn = false; SF.handOff(); } }
function updateHand() {
  if (!showHand() || SF.paused()) { handOff(); return; }
  var m = hintMove, from = chains[m.a], to = chains[m.b];
  if (!from.length) { handOff(); return; }
  var src = from[from.length - 1], dst = slotPos(m.b, to.length), d = lay.d;
  var u = (handT % 2.4) / 2.4, x, y, tap = true;
  if (selected === m.a) { x = dst.x; y = dst.y; }
  else if (u < 0.22) { x = src.x; y = src.y; }
  else if (u < 0.62) { var e = easeInOut((u - 0.22) / 0.4); x = lerp(src.x, dst.x, e); y = lerp(src.y, dst.y, e) - Math.sin(e * Math.PI) * d * 0.6; tap = false; }
  else { x = dst.x; y = dst.y; }
  var r = stage.getBoundingClientRect();
  SF.handAt(r.left + x + d * 0.08, r.top + y + d * 0.12, tap);
  handOn = true;
}

// --- Ablauf -------------------------------------------------------------------------------
var CHEER_STEP = 0.055, CHEER_SPIN = 0.4, CHEER = CHEER_STEP * (SET - 1) + CHEER_SPIN + 0.06;
var C_DOWN = 0.22, C_GRIP = 0.32, C_CARRY = 0.92, POP = 0.6, EXIT = 0.45;
var lastT = 0;
function frame(t) {
  var dt = Math.min(0.05, Math.max(0, (t - lastT) / 1000)) * SPEED; lastT = t;
  if (!SF.paused() && !endShown) { step(dt); draw(); }
  schedule();
}
// Nächstes Bild per requestAnimationFrame; steht das still (verdeckte WebView, manche Werbe-SDKs), springt ein Timer ein.
function schedule() {
  var done = false, to = 0, raf = 0;
  function go(t) { if (done) return; done = true; clearTimeout(to); cancelAnimationFrame(raf); frame(typeof t === 'number' ? t : performance.now()); }
  raf = requestAnimationFrame(go);
  to = setTimeout(go, 70);
}
function step(dt) {
  clock += dt;
  for (var i = timers.length - 1; i >= 0; i--) if (clock >= timers[i].at) { var fn = timers[i].fn; timers.splice(i, 1); fn(); }
  if (busyT > 0) busyT = Math.max(0, busyT - dt);
  if (flashT > 0) { flashT -= dt; if (flashT <= 0) setHint(); }
  if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
  updatePlush(dt);
  updateFlights(dt);
  updateParts(dt);
  updateHint(dt);
  updateHand();
  if (shownShards < shards) {
    shownShards = Math.min(shards, shownShards + Math.max(14, (shards - shownShards) * 5) * dt);
    var txt = String(Math.floor(shownShards));
    if (shardsEl.textContent !== txt) shardsEl.textContent = txt;
  }
  if (won) {
    wonT += dt;
    if (!endShown && wonT > 3.0) { endShown = true; SF.showEnd(L.cleared); SF.sfx('cheer', 0.5); }
  } else if (setsDone >= 3 && !flights.length && capsules.every(function (c) { return c.gone || c.t > POP * 0.8; })) win();
}
function updatePlush(dt) {
  var d = lay.d;
  for (var c = 0; c < NCH; c++) {
    var ch = chains[c], g = groupSize(ch);
    for (var i = 0; i < ch.length; i++) {
      var p = ch[i], s = slotPos(c, i);
      var lifted = (selected === c && i >= ch.length - g);
      if (drag && drag.on && drag.src === c && lifted) {
        var j = i - (ch.length - g);
        s = { x: clamp(pointer.x, 24, W - 24), y: pointer.y - d * 0.45 + (j - (g - 1)) * d * 0.72 };
        p.x = lerp(p.x, s.x, Math.min(1, dt * 26)); p.y = lerp(p.y, s.y, Math.min(1, dt * 26)); p.s = lerp(p.s, 0.9, Math.min(1, dt * 10));
        p.fly = null; p.placed = true; continue;
      }
      if (lifted) s = { x: s.x, y: s.y - d * 0.16 };
      if (!p.placed) {
        // Einflug zu Beginn: Plüschis plumpsen von oben an ihre Kette.
        var delay = 0.15 + c * 0.08 + i * 0.06;
        p.fly = { t: -delay, dur: 0.5, fx: s.x, fy: s.y - H * 0.7, tx: s.x, ty: s.y, arc: 0, drop: true };
        p.x = s.x; p.y = s.y - H * 0.7; p.placed = true;
      }
      if (p.fly) {
        var f = p.fly; f.t += dt; f.tx = s.x; f.ty = s.y;
        var u = clamp(f.t / f.dur, 0, 1), e = f.drop ? back(u) : easeInOut(u);
        p.x = lerp(f.fx, f.tx, e); p.y = lerp(f.fy, f.ty, e) - Math.sin(u * Math.PI) * f.arc;
        p.s = 1 + Math.sin(u * Math.PI) * 0.08;
        if (f.t < 0) { p.x = f.fx; p.y = f.fy; }
        if (u >= 1) p.fly = null;
      } else {
        p.x = lerp(p.x, s.x, Math.min(1, dt * 16)); p.y = lerp(p.y, s.y, Math.min(1, dt * 16));
        p.s = lerp(p.s, lifted ? 1.06 : 1, Math.min(1, dt * 12));
      }
    }
  }
}
// Set abräumen wie im Spiel: Jubel (jedes Plüschi dreht sich), Greifer fährt herab, greift, trägt das Set in die Kapsel.
function updateFlights(dt) {
  for (var i = flights.length - 1; i >= 0; i--) {
    var f = flights[i]; f.t += dt;
    while (f.t >= 0 && f.rung < f.items.length && f.t >= f.rung * CHEER_STEP) { SF.sfx('pick', 0.5, 1 + 0.11 * f.rung); f.rung++; }
    if (!f.clawed && f.t >= CHEER) { f.clawed = true; SF.sfx('claw', 0.65); }
    var tt = f.t - CHEER;
    if (!f.filled && tt >= C_CARRY) {
      f.filled = true; f.cap.t = 0.001;
      SF.sfx('capsule', 0.85);
      shards += f.gain; setsDone++; hud();
      pulse('shardsPill'); pulse('lvlPill');
      floats.push({ x: f.cap.x, y: f.cap.y + lay.cap * (0.75 + 0.5 * f.idx), t: 0, text: '+' + f.gain + (f.mult > 1 ? ' ×' + multText(f.mult) : ''), col: f.mult > 1 ? GOLD : '#ffffff' });
      burst(f.cap.x, f.cap.y, TINT[f.items[0].k], 14);
      flights.splice(i, 1);
      if (!flights.length && setsDone < 3) { hintMode = 'more'; setHint(); }
    }
  }
  var moving = false;
  capsules.forEach(function (c) {
    if (c.gone) return;
    if (c.t > 0) {
      c.t += dt;
      if (c.t >= POP + EXIT) {
        c.gone = true;
        // Restliche Kapseln rücken vor, das Band läuft mit.
        var slot = 0;
        capsules.forEach(function (q) { if (!q.gone) q.slot = slot++; });
      }
    }
    var tx = lay.capX(c.slot);
    if (Math.abs(c.x - tx) > 0.5) moving = true;
    c.x = lerp(c.x, tx, Math.min(1, dt * 7)); c.y = lay.capY;
  });
  if (moving) beltOff += dt * 60;
}
function burst(x, y, col, n) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, v = rnd(80, 220);
    parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, life: rnd(0.5, 0.9), r: rnd(2.5, 5), col: i % 3 ? col : '#ffffff', star: i % 4 === 0 });
  }
}
function confetti() {
  var cols = ['#ff8fb8', '#5fc9b4', '#ffd84a', '#c4a4ff', '#76bcd5', GOLD, '#ffffff'];
  for (var i = 0; i < 70; i++) parts.push({ x: rnd(0, W), y: rnd(-H * 0.3, -10), vx: rnd(-40, 40), vy: rnd(110, 240), t: 0, life: rnd(1.8, 3), r: rnd(3, 6), col: cols[i % cols.length], conf: true, rot: rnd(0, 6) });
}
function updateParts(dt) {
  for (var i = parts.length - 1; i >= 0; i--) {
    var p = parts[i]; p.t += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (!p.conf) { p.vy += 380 * dt; p.vx *= 0.98; } else { p.rot += dt * 5; p.x += Math.sin(p.t * 4 + p.rot) * 0.6; }
    if (p.t >= p.life) parts.splice(i, 1);
  }
  for (var j = floats.length - 1; j >= 0; j--) { floats[j].t += dt; if (floats[j].t > 1.3) floats.splice(j, 1); }
}
function win() {
  if (won) return;
  won = true; wonT = 0; selected = -1; drag = null;
  SF.hint(''); handOff();
  SF.cleared({ shards: shards + CLEAR_SHARDS });
  SF.sfx('win', 0.8); confetti();
  [0, 1, 2].forEach(function (i) { later(0.55 + i * 0.26, function () { SF.sfx('star' + (i + 1), 0.75); }); });
  later(0.5, function () { shards += CLEAR_SHARDS; pulse('shardsPill'); });
  later(1.45, function () { SF.praise(4, 0, true); });
}
var shardsEl = $('shards');
function pulse(id) { var el = $(id); if (!el) return; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
function hud() {
  $('lvl').textContent = SF.fmt(L.level, 1);
  $('sets').textContent = SF.fmt(L.sets, setsDone);
  $('setBar').style.width = (setsDone / 3 * 100) + '%';
  $('mult').textContent = '×' + multText(streak);
  $('streak').textContent = String(streak);
  $('bellPill').classList.toggle('hot', streak >= 2);
  if (shownShards >= shards) shardsEl.textContent = String(shards);
}

// --- Zeichnen -----------------------------------------------------------------------------
function draw() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawPanel();
  drawBelt();
  drawRail();
  drawChains();
  if (showHand()) drawArrow();
  drawFlights();
  drawFloats();
  drawParts();
  if (won) drawWin();
}
function drawPanel() {
  // Bemalte Szene des Spiels (Knöpfe), nachtblau abgedunkelt, mit Rahmen wie die Spielfläche in Silk Flow
  var b = lay.panel;
  ctx.save(); rr(b.x, b.y, b.w, b.h, 16); ctx.clip();
  ctx.fillStyle = NIGHT; ctx.fillRect(b.x, b.y, b.w, b.h);
  if (SF.imgOk('bg')) {
    var im = IMG.bg, s = Math.max(b.w / im.naturalWidth, b.h / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, b.x + (b.w - w) / 2, b.y + (b.h - h) / 2, w, h);
  }
  ctx.fillStyle = rgba(NIGHT, 0.5); ctx.fillRect(b.x, b.y, b.w, b.h);
  var g = ctx.createLinearGradient(0, b.y, 0, lay.railY + 10);
  g.addColorStop(0, rgba(NIGHT, 0.5)); g.addColorStop(1, rgba(NIGHT, 0.08));
  ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, lay.railY + 10 - b.y);
  ctx.restore();
  rr(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 16); ctx.strokeStyle = rgba(LINE, 0.75); ctx.lineWidth = 1; ctx.stroke();
}
function drawBelt() {
  var bt = lay.belt;
  if (SF.imgOk('belt')) {
    var im = IMG.belt, h = bt.h, w = h * im.naturalWidth / im.naturalHeight, off = beltOff % w;
    ctx.save(); rr(bt.x, bt.y, bt.w, h, h / 2); ctx.clip();
    for (var x = bt.x - off; x < bt.x + bt.w; x += w) ctx.drawImage(im, x, bt.y, w, h);
    ctx.restore();
  }
  var front = null;
  capsules.forEach(function (c) { if (!c.gone && !c.filled && (!front || c.slot < front.slot)) front = c; });
  capsules.forEach(function (c) { if (!c.gone) drawCapsule(c, c === front); });
}
function drawCapsule(c, front) {
  var tint = TINT[c.k], r = lay.cap * 0.46, x = c.x, y = c.y;
  if (c.t > 0) {
    // Kapsel schnappt zu und hüpft, mit Ring und Sternenkranz; danach fährt sie vom Band.
    var k = c.t / POP, leave = clamp((c.t - POP) / EXIT, 0, 1);
    var s = 2 * r * 1.05 * (1 + 0.18 * Math.sin(clamp(k, 0, 1) * Math.PI)) * (1 - 0.5 * easeOut(leave));
    img('capClosed', x, y - easeOut(leave) * r * 0.6, s, s, 1 - leave, mix(tint, '#ffffff', 0.15));
    if (k < 1) {
      var rr2 = r * (0.5 + 1.2 * k), bb = r * (0.6 + 1.1 * k);
      img('ring', x, y, rr2 * 2, rr2 * 2, 1 - k, tint);
      img('burst', x, y, bb * 2, bb * 2, 1 - k, mix(tint, '#ffffff', 0.3));
    }
    return;
  }
  if (front) {
    var pulseA = 0.5 + 0.5 * Math.sin(clock * 4);
    circle(x, y, r + 2, rgba(GOLD, 0.12 + 0.06 * pulseA));
    ring(x, y, r + 3, rgba(GOLD, 0.68 + 0.2 * pulseA), 1.6);
  }
  if (!img('capOpen', x, y, r * 2, r * 2, 1, mix(tint, '#ffffff', 0.15))) { circle(x, y, r, 'rgba(255,255,255,.92)'); ring(x, y, r, mix(tint, '#000000', 0.35), 2.5); }
  drawAnimal(c.k, x, y - r * 0.18, r * 1.05, 1);
  var bx = x + r * 0.78, by = y + r * 0.55, br = clamp(r * 0.36, 7, 11);
  circle(bx, by, br, '#ffffff'); ring(bx, by, br, mix(tint, '#000000', 0.4), 2);
  text(String(SET), bx, by + 0.5, br * 1.35, INK, 900);
  if (front) {
    var e = clamp(r * 0.5, 9, 15) * (0.78 + 0.22 * Math.sin(clock * 4));
    img('sparkle', x - r * 0.83, y - r * 0.37, e, e, 1, '#ffe4a6');
    var fs = clamp(r * 0.36, 9, 12);
    ctx.font = '900 ' + Math.round(fs) + 'px ' + SANS;
    var tw = Math.max(r * 1.6, ctx.measureText(L.now).width + 12), th = fs + 5, ty = y - r - 3;
    x = clamp(x, tw / 2 + 3, W - tw / 2 - 3);
    rr(x - tw / 2, ty - th / 2, tw, th, th / 2); ctx.fillStyle = GOLD; ctx.fill(); ctx.strokeStyle = mix(GOLD, '#000000', 0.35); ctx.lineWidth = 1.5; ctx.stroke();
    text(L.now, x, ty + 0.5, fs, INK, 900);
  }
}
function drawRail() {
  var y = lay.railY, x0 = lay.bx - 4, w = lay.bw + 8, s = clamp(lay.s, 0.7, 1);
  rr(x0 - 3, y - 6 * s, w + 6, 18 * s, 7 * s); ctx.fillStyle = PANEL; ctx.fill(); ctx.strokeStyle = mix(MINT, '#000000', 0.45); ctx.lineWidth = 1; ctx.stroke();
  if (!img('rail', x0 + w / 2, y - 0.5 * s, w - 4, 17 * s)) { rr(x0, y - 6, w, 12, 6); ctx.fillStyle = '#e6a92a'; ctx.fill(); }
  [x0 + 2, x0 + w - 2].forEach(function (ex) { circle(ex, y, 8 * s, MINT); circle(ex, y, 4 * s, NIGHT); });
}
function drawAnimal(k, x, y, d, a) {
  // Die Plüschbilder haben Rand: etwas größer zeichnen (ART_SCALE 1.1), mit weichem Schatten wie im Spiel
  var big = d * 1.1;
  if (d >= 30 && a >= 0.95) img('p' + k, x + 2, y + 4, big, big, 0.3, '#210a2b', true);
  if (!img('p' + k, x, y, big, big, a)) circle(x, y, d * 0.4, TINT[k]);
}
function drawChains() {
  var d = lay.d, source = selected, held = source >= 0 ? groupSize(chains[source]) : 0;
  var hover = drag && drag.on ? columnAt(pointer.x, pointer.y) : -1;
  var front = [];
  for (var c = 0; c < NCH; c++) {
    var x = chainX(c), ch = chains[c];
    var accepts = source >= 0 ? canMove(source, c) : 0;
    var sx = (shakeT > 0 && shakeC === c) ? Math.sin(shakeT * 50) * d * 0.08 * (shakeT / 0.4) : 0;
    // Freie Plätze: der nächste als gestrichelter Kreis, die übrigen als Pünktchen
    for (var i = ch.length; i < CAP; i++) {
      var p = slotPos(c, i);
      if (accepts > 0 && i === ch.length) continue;
      if (accepts > i - ch.length) {
        ring(p.x, p.y, d * 0.38, hover === c ? '#ffe19c' : '#ffe19c99', 2);
        drawAnimal(chains[source][chains[source].length - 1].k, p.x, p.y, d * .72, hover === c ? .8 : .45);
        continue;
      }
      if (i > ch.length) { circle(p.x, p.y, 3.7, 'rgba(64,40,65,.47)'); circle(p.x, p.y - 0.6, 2.1, 'rgba(255,239,214,.75)'); continue; }
      img('ghost', p.x, p.y, d * 0.84, d * 0.84, 0.55);
    }
    // Kordel aus einzelnen Gliedern vom Haken bis zum untersten Plüschi
    var topY = lay.railY + 4;
    var dragging = drag && drag.on && drag.src === c;
    var rest = dragging ? ch.length - groupSize(ch) : ch.length;
    var bottomY = rest > 0 ? ch[rest - 1].y : slotPos(c, 0).y - d * 0.4;
    drawCord(x + sx, topY, bottomY);
    if (!rest) { var ce = clamp(d * 0.3, 14, 24); img('chainEnd', x + sx, bottomY + ce / 2, ce, ce); }
    var hs = clamp(d / 80, 0.6, 1.05);
    rr(x - 8 * hs, lay.railY - 10 * hs, 16 * hs, 15 * hs, 4 * hs); ctx.fillStyle = '#ab6d31'; ctx.fill(); ctx.strokeStyle = '#ffe4aa'; ctx.lineWidth = 1; ctx.stroke();
    img('hook', x, topY + 13 * hs, 36 * hs, 48 * hs);
    for (i = 0; i < ch.length; i++) {
      var q = ch[i], lifted = c === source && i >= ch.length - held;
      if (q.fly || lifted) { front.push({ p: q, c: c, glow: lifted && !dragging, sx: sx }); continue; }
      drawPlush(q, sx);
    }
    if (accepts > 0) drawDropTag(slotPos(c, ch.length), accepts, hover === c);
  }
  // Bewegte und angehobene Plüschis obendrauf
  front.forEach(function (f) {
    if (f.glow) { circle(f.p.x, f.p.y, d * 0.56, 'rgba(255,222,148,.38)'); ring(f.p.x, f.p.y, d * 0.54, '#ffe69b', 2.5); }
    drawPlush(f.p, f.sx);
  });
}
function drawCord(x, y0, y1) {
  if (y1 <= y0) return;
  var lw = clamp(lay.d * 0.17, 8, 13), segH = lw * 64 / 48;
  if (!SF.imgOk('link')) { ctx.strokeStyle = '#c4a4ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); return; }
  var im = IMG.link, iw = im.naturalWidth, ih = im.naturalHeight;
  for (var y = y0; y < y1; y += segH) {
    var h = Math.min(segH, y1 - y);
    ctx.drawImage(im, 0, 0, iw, ih * h / segH, x - lw / 2, y, lw, h);
  }
}
function drawPlush(p, sx) {
  var wob = Math.sin(clock * 1.6 + p.id * 1.7) * 0.035;
  ctx.save(); ctx.translate(p.x + (sx || 0), p.y); ctx.rotate(wob);
  drawAnimal(p.k, 0, 0, lay.d * p.s, 1);
  ctx.restore();
}
function drawDropTag(c, count, hovered) {
  var side = lay.d * (hovered ? 0.96 : 0.84), pulseS = 1 + 0.04 * Math.sin(clock * 6);
  side *= pulseS;
  img('dropTag', c.x, c.y + 2, side, side, 0.4, '#361533', true);
  img('dropTag', c.x, c.y, side, side);
  text('+' + count, c.x, c.y + side * 0.06, side * 0.42, CREAM, 900);
}
function drawArrow() {
  // Goldener Bogenpfeil vom Ende der Quelle zum Ziel, wie der Hinweis im Spiel
  var m = hintMove, from = chains[m.a];
  if (!from.length || selected === m.a) return;
  var a = slotPos(m.a, from.length - 1), b = slotPos(m.b, chains[m.b].length), s = lay.s;
  var pulseA = 0.6 + 0.4 * Math.sin(clock * 8), mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 90 * s;
  var al = clamp((idleT - 0.6) * 3, 0, 1) * 0.9;
  ctx.save(); ctx.globalAlpha = al; ctx.lineCap = 'round';
  function curve(col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y - lay.d * 0.35); ctx.stroke(); }
  curve(rgba(INK, 0.55), 11 * s); curve(mix(GOLD, '#ffffff', 0.2 * pulseA), 6 * s);
  var tx = b.x, ty = b.y - lay.d * 0.35, dx = tx - mx, dy = ty - my, l = Math.hypot(dx, dy) || 1;
  dx /= l; dy /= l;
  var hl = 16 * s, hw = 13 * s;
  ctx.fillStyle = GOLD; ctx.strokeStyle = rgba(INK, 0.55); ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(tx + dx * hl, ty + dy * hl); ctx.lineTo(tx - dy * hw, ty + dx * hw); ctx.lineTo(tx + dy * hw, ty - dx * hw); ctx.closePath(); ctx.stroke(); ctx.fill();
  ring(a.x, a.y, lay.d * 0.6, rgba(INK, 0.5), 6 * s); ring(a.x, a.y, lay.d * 0.6, rgba(GOLD, pulseA), 3.5 * s);
  ctx.restore();
}
function drawSparkle(x, y, radius, angle, fill, edge) {
  if (radius < 0.6) return;
  for (var pass = 0; pass < 2; pass++) {
    var r = radius * (pass === 1 ? 1 : 1.32);
    ctx.beginPath();
    for (var k = 0; k < 8; k++) { var an = angle + Math.PI * 2 * k / 8, q = k % 2 === 0 ? r : r * 0.34; ctx.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q); }
    ctx.closePath(); ctx.fillStyle = pass === 1 ? fill : edge; ctx.fill();
  }
}
function drawFlights() {
  var d = lay.d;
  flights.forEach(function (f) {
    var t = Math.max(0, f.t), light = mix(TINT[f.items[0].k], '#ffffff', 0.45);
    if (f.t < CHEER) {
      // Jubel: Licht und Ring, dann drehen und wachsen die Plüschis nacheinander, Funkeln an der Seite
      f.from.forEach(function (p, i) {
        var u = clamp((t - i * CHEER_STEP) / CHEER_SPIN, 0, 1);
        if (u <= 0 || u >= 1) return;
        var sw = Math.sin(u * Math.PI);
        circle(p.x, p.y, d * (0.5 + 0.14 * sw), rgba(light, 0.5 * sw));
        var rr3 = d * (0.42 + 0.5 * u);
        img('ring', p.x, p.y, rr3 * 2, rr3 * 2, 0.9 * (1 - u), light);
      });
      f.from.forEach(function (p, i) {
        var u = clamp((t - i * CHEER_STEP) / CHEER_SPIN, 0, 1), sw = Math.sin(u * Math.PI), side = i % 2 === 0 ? 1 : -1;
        ctx.save(); ctx.translate(p.x, p.y - d * 0.1 * sw); ctx.rotate(side * 0.44 * Math.sin(u * Math.PI * 3) * (1 - u)); ctx.scale(1 + 0.24 * sw, 1 + 0.24 * sw);
        drawAnimal(f.items[i].k, 0, 0, d, 1);
        ctx.restore();
        if (u > 0 && u < 1) [-1, 1].forEach(function (s) {
          var out = d * (0.48 + 0.34 * Math.sqrt(u));
          drawSparkle(p.x + s * out, p.y - d * (0.3 + 0.22 * u) * (s === side ? 1 : 0.35), d * 0.17 * sw * (s === side ? 1 : 0.7), u * 2.4 * s, 'rgba(255,255,255,.95)', mix(light, '#000000', 0.12));
        });
      });
      return;
    }
    var tt = f.t - CHEER, top = f.from[0];
    f.from.forEach(function (p) { if (p.y < top.y) top = p; });
    var rest = { x: top.x, y: lay.railY }, grip = { x: top.x, y: top.y - d * 0.62 }, to = { x: f.cap.x, y: f.cap.y };
    var at = rest, carry = 0;
    if (tt < C_DOWN) { var u = easeOut(tt / C_DOWN); at = { x: lerp(rest.x, grip.x, u), y: lerp(rest.y, grip.y, u) }; }
    else if (tt < C_GRIP) at = grip;
    else {
      carry = clamp((tt - C_GRIP) / (C_CARRY - C_GRIP), 0, 1);
      var e = carry * carry * (3 - 2 * carry), hi = { x: (grip.x + to.x) / 2, y: Math.min(grip.y, to.y) - 60 * lay.s }, end = { x: to.x, y: to.y - d * 0.5 };
      var p1 = { x: lerp(grip.x, hi.x, e), y: lerp(grip.y, hi.y, e) }, p2 = { x: lerp(hi.x, end.x, e), y: lerp(hi.y, end.y, e) };
      at = { x: lerp(p1.x, p2.x, e), y: lerp(p1.y, p2.y, e) };
    }
    var shrink = 1 - 0.68 * carry;
    f.from.forEach(function (s, i) {
      var p = tt < C_GRIP ? s : { x: at.x + (s.x - grip.x) * shrink, y: at.y + (s.y - grip.y) * shrink };
      drawAnimal(f.items[i].k, p.x, p.y, d * shrink, 1);
    });
    // Greifer an seinem Seil
    var cw = clamp(d, 34, 92);
    ctx.strokeStyle = '#6b5a7a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(at.x, lay.panel.y); ctx.lineTo(at.x, at.y - cw * 0.4); ctx.stroke();
    img(tt >= C_DOWN ? 'clawClosed' : 'clawOpen', at.x, at.y - cw * 0.06, cw * 0.9, cw * 1.12);
  });
}
function drawFloats() {
  floats.forEach(function (fl) {
    var u = fl.t / 1.3, a = 1 - clamp((u - 0.55) / 0.45, 0, 1);
    var sz = clamp(lay.cap * 0.36, 16, 24) * (1 + 0.3 * Math.max(0, 1 - u * 5));
    ctx.save(); ctx.globalAlpha = a;
    ctx.font = '900 ' + Math.round(sz) + 'px ' + SANS;
    var half = ctx.measureText(fl.text).width / 2 + 6;
    text(fl.text, clamp(fl.x, half, W - half), fl.y - u * lay.cap * 0.6, sz, fl.col, 900, SANS, 6);
    ctx.restore();
  });
}
function drawParts() {
  parts.forEach(function (p) {
    var a = 1 - clamp((p.t - p.life * 0.6) / (p.life * 0.4), 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    if (p.conf) { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); }
    else if (p.star) img('sparkle', p.x, p.y, p.r * 5, p.r * 5, 1, '#ffe4a6');
    else circle(p.x, p.y, p.r, p.col);
    ctx.restore();
  });
}
function drawWin() {
  // Kurzer Abschluss wie im Spiel: Nachtschleier, Papierkarte mit Titel, drei Sterne, Lichtsplitter
  var u = wonT, cy = lay.board.y + lay.board.h * 0.42;
  ctx.fillStyle = rgba(NIGHT, Math.min(0.7, u * 1.4)); ctx.fillRect(0, 0, W, H);
  var bw = Math.min(W - 24, 420), bh = clamp(bw * 0.17, 48, 70), s = back(Math.min(1, u / 0.45));
  ctx.save(); ctx.translate(W / 2, cy - bh); ctx.scale(s, s);
  rr(-bw / 2, -bh / 2, bw, bh, 18); ctx.fillStyle = '#fff9ee'; ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  var fs = Math.round(bh * 0.5);
  ctx.font = '400 ' + fs + 'px ' + SERIF;
  while (ctx.measureText(L.cleared).width > bw * 0.88 && fs > 12) { fs--; ctx.font = '400 ' + fs + 'px ' + SERIF; }
  text(L.cleared, 0, 1, fs, INK, 400, SERIF);
  ctx.restore();
  var star = clamp(bw * 0.2, 46, 88);
  for (var i = 0; i < 3; i++) {
    var su = clamp((u - 0.55 - i * 0.26) / 0.35, 0, 1);
    if (su <= 0) continue;
    var sc = back(su) * (i === 1 ? 1.2 : 1);
    var sx = W / 2 + (i - 1) * star * 1.2, sy = cy + star * 0.45 - (i === 1 ? star * 0.18 : 0);
    if (!img('star', sx, sy, star * sc, star * sc)) circle(sx, sy, star * 0.4 * sc, GOLD);
  }
  var la = clamp((u - 0.6) / 0.4, 0, 1);
  if (la > 0) {
    ctx.save(); ctx.globalAlpha = la;
    text('+' + CLEAR_SHARDS + ' ' + L.shards, W / 2, cy + star * 1.35, clamp(star * 0.3, 15, 22), GOLD, 800, SANS, 5);
    ctx.restore();
  }
}

// --- Start --------------------------------------------------------------------------------
function init() {
  cv.setAttribute('aria-label', L.board);
  $('shardLabel').textContent = L.shards;
  if (SF.A.bell) $('bellImg').src = SF.A.bell;
  var pills = hudEl.children;
  pills[0].id = 'lvlPill'; pills[1].id = 'bellPill'; pills[2].id = 'shardsPill';
  reset(); resize(); setHint();
  SF.onResize = resize;
  SF.onReplay = function () { reset(); resize(); setHint(); SF.sfx('start', 0.55); };
  SF.onPause = function () { drag = null; handOff(); };
  SF.onResume = function () { lastT = performance.now(); };
  window.__sfQA.state = function () {
    return { chains: chains.map(function (c) { return c.map(function (p) { return 'BHC'[p.k]; }).join(''); }), sets: setsDone, shards: shards,
      moves: moves, won: won, endShown: endShown, selected: selected, auto: autoMoves, landscape: land, d: Math.round(lay.d) };
  };
  window.__sfQA.move = function (a, b) { return doMove(a, b, false); };
  lastT = performance.now();
  frame(lastT);
  SF.ready();
}
SF.loadImages(init);
})();
