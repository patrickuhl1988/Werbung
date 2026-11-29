(function () {
'use strict';
/* Spiegellicht – spielbare Anzeige. Regeln wie im Spiel (game/world/puzzles.ts: lightPath/lightPlan): Das Licht tritt
   links unten (Zeile 4) in das 5×4-Brett ein und läuft geradeaus; jeder Spiegel lenkt es um 90° ab. Ein Tipp kippt den
   Spiegel (/ ↔ \). Gelöst, wenn der Strahl oben rechts den Zielkristall trifft. Drei Bretter = die ersten drei Level
   der App (components/tower/legacy-puzzle: nthLevelOfKind(LIGHT, 0–2) = Welt-Level 2, 5, 8, frisches Brett).
   Finale wie components/tower/light-finale.ts. Finger zeigt den nächsten Spiegel der nächsten Lösung, ohne Eingabe
   spielt die Anzeige selbst. */
var SF = window.SF, A = SF.A, $ = SF.$;
var LEVELS = [
  { mirrors: [[1, 3], [1, 1], [3, 1], [3, 3], [4, 3]], angles: [1, 0, 0, 1, 1] },
  { mirrors: [[0, 3], [0, 0], [4, 0]], angles: [1, 0, 1] },
  { mirrors: [[2, 3], [2, 1], [4, 1]], angles: [0, 1, 0] }
];

var TEXT = {
de: { title: 'Spiegellicht', source: 'Lichtquelle', goal: 'Zielkristall',
  rule: 'Tippe auf die Spiegel und lenke das Licht zum Kristall oben rechts.',
  hintStart: 'Tippe auf den <b>Spiegel</b> – er kippt und lenkt das Licht um', hintGoal: 'Lenke das Licht zum <b>Kristall</b> oben rechts',
  mirror: 'Spiegel drehen', level: 'Level %d / 3', won: 'Der Kristall leuchtet!', endTitle: 'Alle Kristalle leuchten!' },
en: { title: 'Mirror Light', source: 'Light source', goal: 'Target crystal',
  rule: 'Tap the mirrors to guide the light to the crystal at the top right.',
  hintStart: 'Tap the <b>mirror</b> – it tilts and bends the light', hintGoal: 'Guide the light to the <b>crystal</b> at the top right',
  mirror: 'Rotate mirror', level: 'Level %d / 3', won: 'The crystal is shining!', endTitle: 'Every crystal is shining!' },
es: { title: 'Luz de espejos', source: 'Fuente de luz', goal: 'Cristal de destino',
  rule: 'Toca los espejos para guiar la luz hasta el cristal de arriba a la derecha.',
  hintStart: 'Toca el <b>espejo</b>: se inclina y desvía la luz', hintGoal: 'Lleva la luz hasta el <b>cristal</b> de arriba a la derecha',
  mirror: 'Girar espejo', level: 'Nivel %d / 3', won: '¡El cristal brilla!', endTitle: '¡Todos los cristales brillan!' },
fr: { title: 'Jeu de miroirs', source: 'Source lumineuse', goal: 'Cristal cible',
  rule: 'Touche les miroirs pour guider la lumière vers le cristal en haut à droite.',
  hintStart: 'Touche le <b>miroir</b> : il pivote et dévie la lumière', hintGoal: 'Guide la lumière vers le <b>cristal</b> en haut à droite',
  mirror: 'Pivoter le miroir', level: 'Niveau %d / 3', won: 'Le cristal brille !', endTitle: 'Tous les cristaux brillent !' },
it: { title: 'Luce e specchi', source: 'Sorgente di luce', goal: 'Cristallo di arrivo',
  rule: 'Tocca gli specchi per guidare la luce verso il cristallo in alto a destra.',
  hintStart: 'Tocca lo <b>specchio</b>: si inclina e devia la luce', hintGoal: 'Porta la luce al <b>cristallo</b> in alto a destra',
  mirror: 'Ruota lo specchio', level: 'Livello %d / 3', won: 'Il cristallo risplende!', endTitle: 'Tutti i cristalli risplendono!' },
nl: { title: 'Spiegellicht', source: 'Lichtbron', goal: 'Doelkristal',
  rule: 'Tik op de spiegels en leid het licht naar het kristal rechtsboven.',
  hintStart: 'Tik op de <b>spiegel</b> – hij kantelt en buigt het licht af', hintGoal: 'Leid het licht naar het <b>kristal</b> rechtsboven',
  mirror: 'Spiegel draaien', level: 'Level %d / 3', won: 'Het kristal straalt!', endTitle: 'Alle kristallen stralen!' },
pt: { title: 'Luz dos espelhos', source: 'Fonte de luz', goal: 'Cristal de destino',
  rule: 'Toque nos espelhos para guiar a luz até o cristal no canto superior direito.',
  hintStart: 'Toque no <b>espelho</b>: ele inclina e desvia a luz', hintGoal: 'Leve a luz até o <b>cristal</b> no canto superior direito',
  mirror: 'Girar espelho', level: 'Nível %d / 3', won: 'O cristal brilha!', endTitle: 'Todos os cristais brilham!' }
};
var L = SF.texts(TEXT);

// --- Regeln (wie lightPath / lightPlan im Spiel) -------------------------------------------
function lightPath(angles, lv) {
  var x = -1, y = 3, dx = 1, dy = 0, points = [[x, y]], seen = {};
  for (var step = 0; step < 80; step++) {
    x += dx; y += dy;
    points.push([x, y]);
    if (x === 4 && y === -1) return { points: points, solved: true };
    if (x < 0 || x > 4 || y < 0 || y > 3) break;
    var key = x + ',' + y + ',' + dx + ',' + dy;
    if (seen[key]) break;
    seen[key] = 1;
    for (var i = 0; i < lv.mirrors.length; i++) {
      if (lv.mirrors[i][0] !== x || lv.mirrors[i][1] !== y) continue;
      var t = dx;
      if (angles[i] === 0) { dx = -dy; dy = -t; } else { dx = dy; dy = t; }
      break;
    }
  }
  return { points: points, solved: false };
}
function lightPlan(angles, lv) {
  var best = null, cost = Infinity, n = lv.mirrors.length;
  for (var mask = 0; mask < (1 << n); mask++) {
    var cand = [], changes = 0;
    for (var i = 0; i < n; i++) { cand.push((mask >> i) & 1); if (cand[i] !== angles[i]) changes++; }
    if (changes < cost && lightPath(cand, lv).solved) { best = cand; cost = changes; }
  }
  return best;
}
/** Spiegel, die für die nächste Lösung noch kippen müssen (movesLeft im Spiel). */
function movesLeft(angles, lv) {
  var best = lightPlan(angles, lv), n = 0;
  if (!best) return null;
  for (var i = 0; i < best.length; i++) if (best[i] !== angles[i]) n++;
  return n;
}
/** Nächster Spiegel für den Hinweis: der erste falsche entlang des Lösungsstrahls. */
function nextMirror(angles, lv) {
  var best = lightPlan(angles, lv);
  if (!best) return -1;
  var pts = lightPath(best, lv).points;
  for (var p = 0; p < pts.length; p++) {
    for (var i = 0; i < lv.mirrors.length; i++)
      if (lv.mirrors[i][0] === pts[p][0] && lv.mirrors[i][1] === pts[p][1] && best[i] !== angles[i]) return i;
  }
  for (var j = 0; j < best.length; j++) if (best[j] !== angles[j]) return j;
  return -1;
}

// --- Aufbau -------------------------------------------------------------------------------
var root = document.documentElement.style;
root.setProperty('--tex', 'url(' + A.tex + ')');
root.setProperty('--mastImg', 'url(' + A.endArt + ')');
$('mastTitle').textContent = L.title;
$('kSource').textContent = L.source;
$('kGoal').textContent = L.goal;
$('rule').textContent = L.rule;
var panel = $('panel'), field = $('field'), receiver = $('receiver'), beamSvg = $('beam');
var lines = beamSvg.querySelectorAll('polyline');
field.setAttribute('aria-label', L.title);

// --- Zustand ------------------------------------------------------------------------------
var lvIdx, lv, angles, mirrors = [], beam, done, busy, moves, totalMoves, leftBefore, startLeft, idleT, hintT, stopShow = null;
function startLevel(i) {
  lvIdx = i; lv = LEVELS[i]; angles = lv.angles.slice(); done = false; busy = false; moves = 0;
  mirrors.forEach(function (b) { b.remove(); });
  mirrors = lv.mirrors.map(function (pos, k) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ml-mirror';
    b.style.gridColumn = pos[0] + 1;
    b.style.gridRow = pos[1] + 1;
    b.innerHTML = '<span class="ml-mount" aria-hidden="true"><i class="ml-glass"></i></span>';
    b.setAttribute('aria-label', L.mirror + ' ' + (k + 1));
    b.addEventListener('click', function () { user(); turn(k); });
    field.insertBefore(b, beamSvg);
    return b;
  });
  panel.removeAttribute('data-finale');
  panel.classList.remove('swap');
  $('lvl').textContent = SF.fmt(L.level, i + 1);
  $('mastLvl').textContent = SF.fmt(L.level, i + 1);
  leftBefore = startLeft = movesLeft(angles, lv);
  render();
  showHint();
}
function render() {
  beam = lightPath(angles, lv);
  var pts = beam.points.map(function (p) { return (100 * p[0] + 50) + ',' + (100 * p[1] + 50); }).join(' ');
  for (var i = 0; i < lines.length; i++) lines[i].setAttribute('points', pts);
  mirrors.forEach(function (b, k) {
    var pos = lv.mirrors[k], lit = beam.points.some(function (p) { return p[0] === pos[0] && p[1] === pos[1]; });
    b.setAttribute('data-descending', String(!!angles[k]));
    b.setAttribute('data-lit', String(lit));
  });
  receiver.setAttribute('data-lit', String(beam.solved));
}

// --- Hinweis und Finger -------------------------------------------------------------------
function showHint() {
  clearTimeout(hintT);
  mirrors.forEach(function (b) { b.classList.remove('hinted'); });
  SF.handOff();
  if (busy || done || SF.endShown()) return;
  var k = nextMirror(angles, lv);
  if (k < 0) return;
  SF.hint(lvIdx === 0 && totalMoves === 0 ? L.hintStart : L.hintGoal);
  mirrors[k].classList.add('hinted');
  // Erster Zug sofort mit Finger, danach erst nach kurzem Zögern
  hintT = setTimeout(function () { pointAt(mirrors[k]); }, totalMoves === 0 ? 300 : 2600);
}
function pointAt(el) {
  if (busy || done || SF.endShown()) return;
  var r = el.getBoundingClientRect();
  SF.handAt(r.left + r.width * 0.5, r.top + r.height * 0.55, true);
}

// --- Ein Spiegel kippt --------------------------------------------------------------------
function turn(k) {
  if (busy || done || SF.endShown() || !mirrors[k]) return;
  SF.ensureAudio();
  angles[k] = 1 - angles[k];
  moves++; totalMoves++;
  SF.sfx('turn', 0.9, 0.96 + Math.random() * 0.08);
  var b = mirrors[k];
  b.classList.add('press');
  setTimeout(function () { b.classList.remove('press'); }, 140);
  render();
  if (beam.solved) { win(); return; }
  // Lob nur, wenn der Zug das Brett der Lösung näher bringt (game/tower/legacy-progress)
  var left = movesLeft(angles, lv);
  if (left !== null && leftBefore !== null && left < leftBefore) SF.praise(1);
  leftBefore = left;
  showHint();
}

// --- Gewonnen: das Licht läuft noch einmal durch das Brett (light-finale) -----------------
function win() {
  done = true;
  showHint();
  SF.hint('');
  var last = lvIdx === LEVELS.length - 1;
  panel.setAttribute('data-finale', 'flow');
  stopShow = playFinale(beam.points, {
    ignite: function () {
      panel.setAttribute('data-finale', 'lit');
      SF.praise(Math.min(5, 2 + lvIdx + (moves <= startLeft ? 1 : 0)), 0, true);
      SF.hint('<b>' + L.won + '</b>');
      if (last) SF.cleared({ level: LEVELS.length, moves: totalMoves });
    },
    done: function () {
      stopShow = null;
      if (!last) {
        panel.classList.add('swap');
        setTimeout(function () { startLevel(lvIdx + 1); idle(); }, 380 / SF.SPEED);
      } else {
        setTimeout(function () { SF.showEnd(L.endTitle); SF.sfx('bell4', 0.5); }, 500 / SF.SPEED);
      }
    }
  });
}

// --- Finale (Portierung von components/tower/light-finale.ts) ------------------------------
var canvas = $('show'), g = canvas.getContext('2d');
var TAU = Math.PI * 2, PI = Math.PI;
function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
var CANDY = ['#ff5c8d', '#ffc93c', '#4fd6a8', '#4fc3ff', '#a77bff', '#ff8a3c'].map(hex);
var GOLD = hex('#ffc93c'), WHITE = [255, 255, 255], AMBER = hex('#ffb247'), HONEY = hex('#ffd077'), CREAM = hex('#fff6c9');
var YELLOW = hex('#ffd84a'), PALE = hex('#fffbe8');
var CHARGE = 0.45, HOLD = 0.07, SHOW = 1.9, FADE = 0.5, PULSES = 4, PULSE_EVERY = 0.42, PULSE_TIME = 0.5;
var SPOTS = [[0.2, 0.18], [0.8, 0.2], [0.5, 0.1], [0.12, 0.45], [0.88, 0.47], [0.35, 0.3], [0.68, 0.33], [0.22, 0.75], [0.78, 0.77], [0.5, 0.62]];
function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
function clamp01(x) { return clamp(x, 0, 1); }
function easeOut(k) { k = 1 - clamp01(k); return 1 - k * k * k; }
function lerp(a, b, k) { return a + (b - a) * k; }
function mix(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
function rgba(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + clamp01(a).toFixed(3) + ')'; }
function rr(a, b) { return a + Math.random() * (b - a); }
function pt(x, y) { return { x: x, y: y }; }
function lerpP(a, b, k) { return pt(lerp(a.x, b.x, k), lerp(a.y, b.y, k)); }

// Partikel wie components/parade/party.ts (Funken, Sterne, Glitzer, Ringe, Raketen, Konfetti)
var P = { sparks: [], rings: [], rockets: [], confetti: [] };
function sparkle(at, n, spread, c) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * TAU, dx = Math.cos(a), dy = Math.sin(a), off = Math.random() * spread * 0.35, s = rr(0.4, 1) * spread * 1.5;
    P.sparks.push({ x: at.x + dx * off, y: at.y + dy * off, vx: dx * s, vy: dy * s, t: -Math.random() * 0.1, life: rr(0.45, 0.85), c: c || YELLOW, s: rr(6, 11), kind: 1, drag: 3.4, g: 0 });
  }
}
function burst(at, c, n, size) {
  P.rings.push({ x: at.x, y: at.y, c: c, r: 150 * size, t: 0, life: 0.5, w: 7 });
  P.rings.push({ x: at.x, y: at.y, c: mix(c, WHITE, 0.6), r: 60 * size, t: 0, life: 0.28, w: 0 });
  var second = CANDY[Math.floor(Math.random() * CANDY.length)];
  for (var i = 0; i < n; i++) {
    var a = (TAU * i) / n + rr(-0.07, 0.07), outer = i % 3 !== 0, s = (outer ? rr(470, 560) : rr(210, 300)) * size;
    P.sparks.push({ x: at.x, y: at.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rr(0.85, 1.35), c: outer ? c : second, s: rr(4.6, 6.8) * size, kind: 0, drag: 2.5, g: 210 });
  }
  sparkle(at, 9, 110 * size);
  sparkle(at, 6, 150 * size, WHITE);
}
function rocket(from, to, c, delay, size) { P.rockets.push({ a: from, b: to, c: c, t: -delay, f: 0.55, size: size, trail: 0 }); }
function cannon(o, angle, n) {
  for (var i = 0; i < n; i++) {
    var a = angle + rr(-0.42, 0.42), s = rr(360, 1120);
    P.confetti.push({ x: o.x, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: -Math.random() * 0.09, life: rr(2, 3.3), c: CANDY[i % CANDY.length],
      s: rr(5, 9.5), rot: Math.random() * TAU, spin: rr(-9, 9), flip: Math.random() * TAU, fs: rr(5, 13), sway: Math.random() * TAU, fall: rr(120, 230) });
  }
  P.rings.push({ x: o.x, y: o.y, c: WHITE, r: 70, t: 0, life: 0.3, w: 5 });
}
function glitter(w, h) {
  P.sparks.push({ x: Math.random() * w, y: Math.random() * h, vx: rr(-14, 14), vy: rr(45, 115), t: -Math.random() * 0.3, life: rr(1.5, 2.6),
    c: mix(CANDY[Math.floor(Math.random() * CANDY.length)], WHITE, 0.25), s: rr(4.5, 8), kind: 2, drag: 0, g: 0, ph: Math.random() * TAU });
}
function rocketPoint(r) { var k = clamp01(r.t / r.f), e = 1 - Math.pow(1 - k, 2); return pt(lerp(r.a.x, r.b.x, e), lerp(r.a.y, r.b.y, e)); }
function tickParty(dt, onBurst) {
  P.confetti.forEach(function (c) {
    c.t += dt; if (c.t < 0) return;
    c.vx *= Math.max(0, 1 - 2.3 * dt);
    if (c.vy < 0) c.vy *= Math.max(0, 1 - 1.9 * dt);
    c.vy = Math.min(c.vy + 1150 * dt, c.fall);
    c.x += c.vx * dt + Math.sin(c.sway + c.t * 4.6) * 34 * dt; c.y += c.vy * dt;
    c.rot += c.spin * dt; c.flip += c.fs * dt;
  });
  P.confetti = P.confetti.filter(function (c) { return c.t < c.life; });
  P.sparks.forEach(function (s) {
    s.t += dt; if (s.t < 0) return;
    var k = Math.max(0, 1 - s.drag * dt);
    s.vx *= k; s.vy = s.vy * k + s.g * dt;
    s.x += s.vx * dt; s.y += s.vy * dt;
  });
  P.sparks = P.sparks.filter(function (s) { return s.t < s.life; });
  P.rings.forEach(function (r) { r.t += dt; });
  P.rings = P.rings.filter(function (r) { return r.t < r.life; });
  var landed = [];
  P.rockets.forEach(function (r) {
    r.t += dt; if (r.t < 0) return;
    if (r.t >= r.f) { landed.push(r); return; }
    r.trail += dt;
    if (r.trail >= 0.022) {
      r.trail = 0;
      var h = rocketPoint(r);
      P.sparks.push({ x: h.x + rr(-3, 3), y: h.y + rr(-3, 3), vx: rr(-26, 26), vy: rr(20, 70), t: 0, life: rr(0.25, 0.42), c: mix(r.c, WHITE, 0.35), s: rr(2.2, 3.4), kind: 0, drag: 1.5, g: 0 });
    }
  });
  landed.forEach(function (r) { P.rockets.splice(P.rockets.indexOf(r), 1); burst(r.b, r.c, 46, r.size); onBurst(r.b); });
}
function circle(x, y, r, c, a) { if (r <= 0 || a <= 0.004) return; g.fillStyle = rgba(c, a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function seg(x1, y1, x2, y2, c, a, w) { g.strokeStyle = rgba(c, a); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function star(x, y, r, c, a, rot, n, inner) {
  if (r <= 0.2 || a <= 0.004) return;
  g.fillStyle = rgba(c, a); g.beginPath();
  for (var i = 0; i < n * 2; i++) { var ang = rot + (i * PI) / n - PI / 2, rad = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad); }
  g.closePath(); g.fill();
}
function drawParty() {
  P.rings.forEach(function (r) {
    var k = r.t / r.life;
    if (r.w <= 0) circle(r.x, r.y, r.r * (0.5 + k), r.c, 0.6 * (1 - k));
    else { g.strokeStyle = rgba(r.c, 0.85 * (1 - k)); g.lineWidth = r.w * (1 - k * 0.6); g.beginPath(); g.arc(r.x, r.y, r.r * (0.25 + 0.85 * easeOut(k)), 0, TAU); g.stroke(); }
  });
  P.confetti.forEach(function (c) {
    if (c.t < 0) return;
    var a = clamp01((c.life - c.t) / 0.5), turnK = Math.cos(c.flip), sy = Math.abs(turnK) > 0.1 ? turnK : 0.1;
    g.save(); g.translate(c.x, c.y); g.rotate(c.rot); g.scale(1, sy);
    g.fillStyle = rgba(turnK > 0 ? c.c : mix(c.c, [0, 0, 0], 0.22), a);
    g.fillRect(-c.s, -c.s * 0.62, c.s * 2, c.s * 1.24);
    g.restore();
  });
  P.rockets.forEach(function (r) {
    if (r.t < 0) return;
    var h = rocketPoint(r), dx = r.b.x - r.a.x, dy = r.b.y - r.a.y, len = Math.hypot(dx, dy) || 1;
    seg(h.x - (dx / len) * 46, h.y - (dy / len) * 46, h.x, h.y, r.c, 0.6, 6);
    circle(h.x, h.y, 13, r.c, 0.3); circle(h.x, h.y, 6.5, r.c, 1); circle(h.x, h.y, 3.2, WHITE, 1);
  });
  P.sparks.forEach(function (s) {
    if (s.t < 0) return;
    var k = s.t / s.life, size = s.s;
    if (s.kind === 0) {
      var a = 1 - k * k;
      if (s.vx * s.vx + s.vy * s.vy > 900) seg(s.x - s.vx * 0.075, s.y - s.vy * 0.075, s.x, s.y, s.c, a * 0.55, size * 1.2);
      circle(s.x, s.y, size * 2.3, s.c, a * 0.22); circle(s.x, s.y, size * (1 - k * 0.4), s.c, a); circle(s.x, s.y, size * 0.45, WHITE, a * 0.9);
    } else if (s.kind === 1) {
      var gk = Math.sin(k * PI);
      star(s.x, s.y, size * gk, mix(s.c, [0, 0, 0], 0.1), 1, s.t * 3, 4, 0.3);
      star(s.x, s.y, size * gk * 0.5, PALE, 1, s.t * 3, 4, 0.3);
    } else {
      var blink = Math.abs(Math.sin(s.t * 7 + s.ph));
      star(s.x, s.y, size * (0.35 + 0.65 * blink), s.c, Math.min(1, (1 - k) * 3), 0, 4, 0.3);
    }
  });
}

/** Wie playLightFinale im Spiel: Licht sammelt sich an der Quelle, läuft von Spiegel zu Spiegel, entzündet den Kristall, dann Raketen. */
var showId = 0;
function playFinale(points, on) {
  var id = ++showId, cells = [], n = points.length, i;
  function half(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
  cells.push(half(points[0], points[1]));
  for (i = 1; i < n - 1; i++) {
    var a = points[i - 1], b = points[i], c = points[i + 1];
    if (b[0] - a[0] !== c[0] - b[0] || b[1] - a[1] !== c[1] - b[1]) cells.push(b);
  }
  cells.push(half(points[n - 2], points[n - 1]));
  var along = [0];
  for (i = 1; i < cells.length; i++) along.push(along[i - 1] + Math.hypot(cells[i][0] - cells[i - 1][0], cells[i][1] - cells[i - 1][1]));
  var total = along[along.length - 1] || 1, speed = clamp(total / 1.5, 6, 10), arrive = [0], leave = [0], last = cells.length - 1;
  for (i = 1; i < cells.length; i++) { arrive.push(leave[i - 1] + (along[i] - along[i - 1]) / speed); leave.push(arrive[i] + (i < last ? HOLD : 0)); }
  var flowEnd = arrive[last];

  var scale = 1, W = 540, H = 960, ox = 0, oy = 0, cw = 90, ch = 90;
  function fit() {
    var w = innerWidth, h = innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    scale = Math.min(w / 540, h / 960); W = w / scale; H = h / scale;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    g.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  function measure() {
    var r = field.getBoundingClientRect();
    if (!r.width) return;
    ox = r.left / scale; oy = r.top / scale; cw = r.width / 5 / scale; ch = r.height / 4 / scale;
  }
  function at(cell) { return pt(ox + (cell[0] + 0.5) * cw, oy + (cell[1] + 0.5) * ch); }
  function alongAt(len) {
    var k = 1;
    while (k < last && along[k] < len) k++;
    var span = along[k] - along[k - 1] || 1;
    return lerpP(at(cells[k - 1]), at(cells[k]), clamp01((len - along[k - 1]) / span));
  }
  fit(); measure();
  window.addEventListener('resize', fit);
  canvas.style.display = 'block';
  var hitAt = cells.map(function () { return -9; }), reached = cells.map(function () { return false; });
  var pulsed = []; for (i = 0; i < PULSES; i++) pulsed.push(cells.map(function () { return false; }));
  var t = 0, igniteAt = -1, endAt = -1, glit = 0, raf = 0, start = performance.now(), before = start, chime = 0;
  function onBurst() { SF.sfx('pop', 0.35, 0.5 + Math.random() * 0.5); }
  function dispose() {
    cancelAnimationFrame(raf); clearTimeout(timer);
    window.removeEventListener('resize', fit);
    field.removeEventListener('pointerdown', skip);
    if (id !== showId) return; // eine neuere Show läuft schon auf derselben Leinwand
    P.sparks = []; P.rings = []; P.rockets = []; P.confetti = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.display = 'none';
  }
  function ignite() {
    igniteAt = t;
    var p = at(cells[last]);
    on.ignite();
    burst(p, GOLD, 60, 1.25);
    P.rings.push({ x: p.x, y: p.y, c: CREAM, r: 260, t: 0, life: 0.6, w: 6 });
    cannon(pt(-10, H * 0.6), -PI * 0.3, 36);
    cannon(pt(W + 10, H * 0.6), -PI * 0.7, 36);
    var ms = cells.slice(1, last).slice(0, 6);
    SPOTS.forEach(function (s, k) {
      var from = k < ms.length ? at(ms[k]) : pt(W * (k % 2 ? 0.95 : 0.05), H + 20);
      rocket(from, pt(s[0] * W, s[1] * H), CANDY[k % CANDY.length], 0.1 + k * 0.11, k < 3 ? 1 : 0.85);
    });
    SF.sfx('cheer', 0.6);
    SF.sfx('bell4', 0.4);
  }
  function finish() {
    if (endAt >= 0) return;
    endAt = t;
    clearTimeout(timer);
    field.removeEventListener('pointerdown', skip);
    if (igniteAt < 0) ignite();
    on.done();
  }
  // Die Uhr beendet die Show auch ohne Bilder (verdeckter Tab)
  var timer = setTimeout(function () { t = Math.max(t, (performance.now() - start) / 1000 * SF.SPEED); finish(); }, (CHARGE + flowEnd + SHOW) * 1000 / SF.SPEED);
  function skip() { if (t > 0.6) finish(); }
  field.addEventListener('pointerdown', skip);
  function strike(k) {
    var p = at(cells[k]), nx = at(cells[k + 1]);
    hitAt[k] = t;
    sparkle(p, 9, 85);
    P.rings.push({ x: p.x, y: p.y, c: GOLD, r: 78, t: 0, life: 0.4, w: 4.5 });
    var way = Math.atan2(nx.y - p.y, nx.x - p.x);
    for (var j = 0; j < 9; j++) {
      var a = way + rr(-0.5, 0.5), s = rr(190, 480);
      P.sparks.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: rr(0.3, 0.5), c: mix(GOLD, WHITE, 0.4), s: rr(2.6, 4.2), kind: 0, drag: 3, g: 0 });
    }
    SF.sfx('bell' + Math.min(4, chime++), 0.5);
  }
  function blob(p, radius, c, a) {
    if (a <= 0.004 || radius <= 0.5) return;
    var f = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
    f.addColorStop(0, rgba(mix(c, WHITE, 0.75), a)); f.addColorStop(0.35, rgba(c, a * 0.5)); f.addColorStop(1, rgba(c, 0));
    g.fillStyle = f; g.beginPath(); g.arc(p.x, p.y, radius, 0, TAU); g.fill();
  }
  function stroke(line, w, c, a) {
    g.strokeStyle = rgba(c, a); g.lineWidth = w; g.lineJoin = g.lineCap = 'round';
    g.beginPath(); line.forEach(function (p, k) { if (k) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke();
  }
  function glint(p, reach, a, turnA) {
    if (a <= 0.004) return;
    for (var k = 0; k < 2; k++) {
      var dx = Math.cos(turnA + (k * PI) / 2) * reach, dy = Math.sin(turnA + (k * PI) / 2) * reach;
      seg(p.x - dx, p.y - dy, p.x + dx, p.y + dy, WHITE, a, Math.max(1.5, reach * 0.045));
    }
  }
  function rays(p, len, c, a, rot, count) {
    if (len <= 1 || a <= 0.004) return;
    g.fillStyle = rgba(c, a);
    for (var k = 0; k < count; k++) {
      var ang = rot + (k * TAU) / count, w = (PI / count) * 0.45;
      g.beginPath(); g.moveTo(p.x, p.y);
      g.lineTo(p.x + Math.cos(ang - w) * len, p.y + Math.sin(ang - w) * len);
      g.lineTo(p.x + Math.cos(ang + w) * len, p.y + Math.sin(ang + w) * len);
      g.closePath(); g.fill();
    }
  }
  function frame(now) {
    if (id !== showId) { dispose(); return; }
    var dt = Math.min(0.1, (now - before) / 1000) * SF.SPEED;
    before = now;
    t = (now - start) / 1000 * SF.SPEED;
    measure();
    var ended = endAt >= 0, flow = t - CHARGE, k;
    if (!ended) {
      if (!reached[0]) { reached[0] = true; sparkle(at(cells[0]), 8, 70, CREAM); }
      for (k = 1; k < last; k++) { if (reached[k] || flow < arrive[k]) continue; reached[k] = true; strike(k); }
      if (igniteAt < 0 && flow >= flowEnd) ignite();
      if (igniteAt >= 0) {
        for (var j = 0; j < PULSES; j++) {
          var dn = ((t - igniteAt - 0.12 - j * PULSE_EVERY) / PULSE_TIME) * total;
          for (k = 1; k < last; k++) { if (pulsed[j][k] || dn < along[k]) continue; pulsed[j][k] = true; hitAt[k] = t; sparkle(at(cells[k]), 3, 55); }
        }
        glit += dt * 12;
        while (glit >= 1) { glit -= 1; glitter(W, H * 0.85); }
      }
    }
    tickParty(dt, onBurst);
    var out = ended ? 1 - clamp01((t - endAt) / FADE) : 1, cs = Math.min(cw, ch), lit = igniteAt >= 0;
    g.clearRect(0, 0, W, H);
    g.fillStyle = rgba([5, 15, 18], 0.5 * clamp01(t / 0.3) * out);
    g.fillRect(0, 0, W, H);
    if (out > 0) {
      g.globalCompositeOperation = 'lighter';
      var source = at(cells[0]), kc = clamp01(t / CHARGE);
      blob(source, cs * (0.3 + 0.5 * kc + (flow > 0 ? 0.06 * Math.sin(t * 11) : 0)), AMBER, 0.9 * kc * out);
      if (kc < 1) { g.strokeStyle = rgba(CREAM, 0.8 * kc * out); g.lineWidth = 3; g.beginPath(); g.arc(source.x, source.y, cs * 1.2 * (1 - kc) + 2, 0, TAU); g.stroke(); }
      if (flow > 0) {
        var leg = 1;
        while (leg < last && flow >= leave[leg]) leg++;
        var span = arrive[leg] - leave[leg - 1] || 1;
        var head = lerpP(at(cells[leg - 1]), at(cells[leg]), clamp01((flow - leave[leg - 1]) / span));
        var line = cells.slice(0, leg).map(at);
        line.push(head);
        var beat = lit ? 1 + 0.18 * Math.sin((t - igniteAt) * 14) : 1, shade = t * 2.2;
        var glow = lit ? mix(AMBER, mix(CANDY[Math.floor(shade) % CANDY.length], CANDY[(Math.floor(shade) + 1) % CANDY.length], shade % 1), 0.6) : AMBER;
        stroke(line, cs * 0.46 * beat, glow, 0.1 * out);
        stroke(line, cs * 0.22 * beat, glow, 0.24 * out);
        stroke(line, cs * 0.09, HONEY, 0.85 * out);
        stroke(line, cs * 0.034, CREAM, out);
        g.setLineDash([cs * 0.2, cs * 0.6]); g.lineDashOffset = -t * cs * 3.4;
        stroke(line, cs * 0.06, WHITE, 0.7 * out);
        g.setLineDash([]);
        if (!lit) { blob(head, cs * 0.8, GOLD, out); blob(head, cs * 0.3, WHITE, out); glint(head, cs * 0.75, 0.9 * out, t * 2.4); }
      }
      for (k = 1; k < last; k++) {
        if (!reached[k]) continue;
        var p = at(cells[k]), age = clamp01((t - hitAt[k]) / 0.45);
        blob(p, cs * 0.58, AMBER, (0.34 + 0.12 * Math.sin(t * 6 + k)) * out);
        blob(p, cs * (0.5 + 0.9 * easeOut(age)), GOLD, 0.9 * (1 - age) * out);
        glint(p, cs * 1.1 * (1 - age * 0.6), (1 - age) * out, PI / 4);
      }
      if (lit) {
        var crystal = at(cells[last]), ag = t - igniteAt;
        blob(crystal, Math.hypot(W, H) * (0.45 + 0.55 * easeOut(ag / 0.4)), HONEY, 0.7 * (1 - clamp01(ag / 0.45)) * out);
        rays(crystal, cs * 4.4 * easeOut(ag / 0.5), GOLD, 0.2 * out, ag * 0.6, 14);
        rays(crystal, cs * 2.7 * easeOut(ag / 0.4), CREAM, 0.22 * out, -ag * 0.9, 9);
        blob(crystal, cs * (1.15 + 0.15 * Math.sin(ag * 9)), GOLD, out);
        blob(crystal, cs * 0.45, WHITE, out);
        glint(crystal, cs * 1.5, 0.8 * out, ag * 0.8);
        for (var q = 0; q < PULSES; q++) {
          var part = (ag - 0.12 - q * PULSE_EVERY) / PULSE_TIME;
          if (part <= 0 || part >= 1) continue;
          var pp = alongAt(part * total);
          blob(pp, cs * 0.55, WHITE, 0.9 * out);
          glint(pp, cs * 0.5, 0.8 * out, t * 3);
        }
      }
      g.globalCompositeOperation = 'source-over';
    }
    drawParty();
    var busyParty = P.sparks.length + P.rings.length + P.rockets.length + P.confetti.length > 0;
    if (ended && (t > endAt + 4 || (out <= 0 && !busyParty))) { dispose(); return; }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return function () { dispose(); };
}

// --- Selbstspiel ohne Eingabe -------------------------------------------------------------
var IDLE_FIRST = SF.QA ? 700 : 5000, IDLE_NEXT = SF.QA ? 900 : 1500;
function user() { idle(); }
function idle(delay) {
  clearTimeout(idleT);
  idleT = setTimeout(autoStep, delay || IDLE_FIRST);
}
function autoStep() {
  if (SF.paused() || SF.endShown()) { idle(IDLE_NEXT); return; }
  if (!busy && !done) { var k = nextMirror(angles, lv); if (k >= 0) turn(k); }
  idle(IDLE_NEXT);
}
window.addEventListener('keydown', function (e) {
  var k = parseInt(e.key, 10);
  if (k >= 1 && k <= mirrors.length) { user(); turn(k - 1); }
});

// --- Größe --------------------------------------------------------------------------------
SF.onResize = function () {
  var st = $('stage').getBoundingClientRect(), land = document.documentElement.classList.contains('landscape'), gw;
  var room = st.height - 40; // Polster oben/unten (unten Platz für den JOCULUS-Schriftzug)
  $('mast').classList.add('off');
  if (land) gw = Math.min((room - 60) / 0.8, st.width - Math.min(210, innerWidth * 0.3) - 90, 460);
  else gw = Math.min(st.width - 82, 440);
  gw = Math.max(140, Math.floor(gw));
  root.setProperty('--g', gw + 'px');
  // Nachmessen: ragt die Tafel über die Bühne, das Brett um den Überstand verkleinern
  var over = panel.offsetHeight - room;
  if (over > 0) { gw = Math.max(140, gw - Math.ceil(over / 0.8)); root.setProperty('--g', gw + 'px'); }
  // Titelbild wie in der App, wenn im Hochformat Platz übrig ist
  var spare = land ? 0 : room - panel.offsetHeight - 12;
  $('mast').classList.toggle('off', spare < 96);
  root.setProperty('--mast', Math.min(150, Math.floor(spare)) + 'px');
  if (!busy && !done) showHint();
};
SF.onPause = function () { clearTimeout(idleT); };
SF.onResume = function () { idle(); };
SF.onReplay = function () { if (stopShow) { stopShow(); stopShow = null; } totalMoves = 0; startLevel(0); idle(); };

canvas.style.display = 'none';
totalMoves = 0;
startLevel(0);
SF.onResize();
requestAnimationFrame(function () { SF.ready(); });
idle();
window.__sfQA.state = function () { return { level: lvIdx + 1, angles: angles.slice(), solved: beam.solved, moves: totalMoves, done: done, end: SF.endShown() }; };
})();
