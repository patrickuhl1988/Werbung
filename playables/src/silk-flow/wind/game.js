(function () {
'use strict';
/* Lichtkeim – spielbare Anzeige. Regeln wie im Spiel (game/world/adventures.ts: windMove/windPlan): Der Lichtkeim
   gleitet auf dem 5×5-Filzgarten in Windrichtung, bis ihn ein Stein oder der Rand stoppt. Ziel ist das Nest; ab dem
   dritten Garten muss unterwegs die Lichtperle eingesammelt werden. Drei Gärten = die ersten drei Level der App
   (classicAdventure('wind', 0–2)). Finger zeigt den kürzesten Weg, ohne Eingabe spielt die Anzeige selbst. */
var SF = window.SF, A = SF.A, $ = SF.$;
var LEVELS = [
  { walls: [3, 5, 9, 15, 20, 24], goal: 6 },
  { walls: [7, 12, 13, 14, 15, 18, 21, 22, 23], goal: 17 },
  { walls: [2, 3, 20, 21], goal: 5, pearl: 24 }
];
var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
var ICONS = ['M12 19V5M5 12l7-7 7 7', 'M5 12h14M12 5l7 7-7 7', 'M12 5v14M5 12l7 7 7-7', 'M19 12H5M12 5l-7 7 7 7'];

var TEXT = {
de: { title: 'Lichtkeim', follow: 'Folge dem Wind', dirs: 'Norden|Osten|Süden|Westen',
  hintStart: 'Tippe auf <b>%s</b> – der Keim gleitet, bis ihn ein Stein stoppt', hintGoal: 'Bring den Lichtkeim in sein <b>Nest</b>',
  hintPearl: 'Hol unterwegs die <b>Lichtperle</b> ✧', pearlTodo: 'Sammle die Lichtperle ✧', pearlGot: 'Lichtperle gefunden ✧',
  stuck: 'Sackgasse – nimm den <b>Zug zurück</b>', undo: 'Zug zurück', level: 'Level %d / 3', won: 'Der Keim ist im Nest!',
  endTitle: 'Alle Keime sind daheim!' },
en: { title: 'Light Seed', follow: 'Follow the breeze', dirs: 'North|East|South|West',
  hintStart: 'Tap <b>%s</b> – the seed glides until a stone stops it', hintGoal: 'Guide the light seed to its <b>nest</b>',
  hintPearl: 'Collect the <b>light pearl</b> ✧ on the way', pearlTodo: 'Collect the light pearl ✧', pearlGot: 'Light pearl found ✧',
  stuck: 'Dead end – <b>undo</b> the move', undo: 'Undo move', level: 'Level %d / 3', won: 'The seed is home!',
  endTitle: 'Every seed is home!' },
es: { title: 'Semilla de luz', follow: 'Sigue la brisa', dirs: 'Norte|Este|Sur|Oeste',
  hintStart: 'Toca <b>%s</b>: la semilla se desliza hasta que una piedra la frena', hintGoal: 'Lleva la semilla de luz a su <b>nido</b>',
  hintPearl: 'Recoge la <b>perla de luz</b> ✧ por el camino', pearlTodo: 'Recoge la perla de luz ✧', pearlGot: '¡Perla de luz encontrada! ✧',
  stuck: 'Sin salida: <b>deshaz</b> el movimiento', undo: 'Deshacer', level: 'Nivel %d / 3', won: '¡La semilla está en su nido!',
  endTitle: '¡Todas las semillas en casa!' },
fr: { title: 'Graine de lumière', follow: 'Suis la brise', dirs: 'Nord|Est|Sud|Ouest',
  hintStart: 'Touche <b>%s</b> : la graine glisse jusqu’à ce qu’une pierre l’arrête', hintGoal: 'Guide la graine de lumière jusqu’à son <b>nid</b>',
  hintPearl: 'Ramasse la <b>perle de lumière</b> ✧ en chemin', pearlTodo: 'Ramasse la perle de lumière ✧', pearlGot: 'Perle de lumière trouvée ✧',
  stuck: 'Impasse : <b>annule</b> le coup', undo: 'Annuler', level: 'Niveau %d / 3', won: 'La graine est au nid !',
  endTitle: 'Toutes les graines sont au nid !' },
it: { title: 'Seme di luce', follow: 'Segui la brezza', dirs: 'Nord|Est|Sud|Ovest',
  hintStart: 'Tocca <b>%s</b>: il seme scivola finché una pietra lo ferma', hintGoal: 'Porta il seme di luce nel suo <b>nido</b>',
  hintPearl: 'Raccogli la <b>perla di luce</b> ✧ lungo la strada', pearlTodo: 'Raccogli la perla di luce ✧', pearlGot: 'Perla di luce trovata ✧',
  stuck: 'Vicolo cieco: <b>annulla</b> la mossa', undo: 'Annulla', level: 'Livello %d / 3', won: 'Il seme è nel nido!',
  endTitle: 'Tutti i semi sono a casa!' },
nl: { title: 'Lichtkiem', follow: 'Volg de wind', dirs: 'Noord|Oost|Zuid|West',
  hintStart: 'Tik op <b>%s</b> – de kiem glijdt tot een steen hem stopt', hintGoal: 'Breng de lichtkiem naar zijn <b>nest</b>',
  hintPearl: 'Pak onderweg de <b>lichtparel</b> ✧', pearlTodo: 'Pak de lichtparel ✧', pearlGot: 'Lichtparel gevonden ✧',
  stuck: 'Doodlopend – maak de zet <b>ongedaan</b>', undo: 'Zet terug', level: 'Level %d / 3', won: 'De kiem is thuis!',
  endTitle: 'Alle kiemen zijn thuis!' },
pt: { title: 'Semente de luz', follow: 'Siga a brisa', dirs: 'Norte|Leste|Sul|Oeste',
  hintStart: 'Toque em <b>%s</b>: a semente desliza até uma pedra pará-la', hintGoal: 'Leve a semente de luz até o <b>ninho</b>',
  hintPearl: 'Pegue a <b>pérola de luz</b> ✧ no caminho', pearlTodo: 'Pegue a pérola de luz ✧', pearlGot: 'Pérola de luz encontrada ✧',
  stuck: 'Sem saída: <b>desfaça</b> a jogada', undo: 'Desfazer', level: 'Nível %d / 3', won: 'A semente está no ninho!',
  endTitle: 'Todas as sementes em casa!' }
};
var L = SF.texts(TEXT);
var DIRNAMES = L.dirs.split('|');

// --- Regeln (wie windMove / windPlan im Spiel) ---------------------------------------------
function move(state, d, lv) {
  var cell = state[0], pearl = state[1], dx = DIRS[d][0], dy = DIRS[d][1];
  for (var i = 0; i < 5; i++) {
    var x = (cell % 5) + dx, y = Math.floor(cell / 5) + dy, next = y * 5 + x;
    if (x < 0 || x >= 5 || y < 0 || y >= 5 || lv.walls.indexOf(next) >= 0) break;
    cell = next;
    if (cell === lv.pearl) pearl = 1;
  }
  return [cell, pearl];
}
function solved(state, lv) { return state[0] === lv.goal && (lv.pearl === undefined || state[1] === 1); }
function plan(state, lv) {
  var queue = [{ s: state, steps: [] }], seen = {};
  for (var i = 0; i < queue.length; i++) {
    var it = queue[i], key = it.s.join(',');
    if (seen[key]) continue;
    seen[key] = 1;
    if (solved(it.s, lv)) return it.steps;
    for (var d = 0; d < 4; d++) queue.push({ s: move(it.s, d, lv), steps: it.steps.concat(d) });
  }
  return null;
}

// --- Aufbau -------------------------------------------------------------------------------
var root = document.documentElement.style;
root.setProperty('--cloth', 'url(' + A.cloth + ')');
root.setProperty('--cells', 'url(' + A.cells + ')');
root.setProperty('--seedImg', 'url(' + A.seed + ')');
root.setProperty('--windImg', 'url(' + A.wind + ')');
root.setProperty('--keyImg', 'url(' + A.key + ')');
root.setProperty('--mastImg', 'url(' + A.endArt + ')');
$('mastTitle').textContent = L.title;
$('wTitle').textContent = L.follow;
$('undo').innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>' + L.undo;
var garden = $('garden'), seedEl = $('seed'), fx = $('fx'), cells = [], buttons = [];
for (var c = 0; c < 25; c++) { var el = document.createElement('div'); el.className = 'cell'; garden.insertBefore(el, fx); cells.push(el); }
DIRNAMES.forEach(function (name, d) {
  var b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + ICONS[d] + '"/></svg><small>' + name + '</small>';
  b.setAttribute('aria-label', name);
  b.addEventListener('click', function () { user(); blow(d); });
  $('controls').appendChild(b);
  buttons.push(b);
});

// --- Zustand ------------------------------------------------------------------------------
var lvIdx, lv, state, history, busy, done, moves, totalMoves, idleT, autoT, hintT, pearlTaken;
function startLevel(i, first) {
  lvIdx = i; lv = LEVELS[i]; state = [0, 0]; history = []; busy = false; moves = 0; pearlTaken = false;
  cells.forEach(function (el, n) {
    el.className = 'cell' + (lv.walls.indexOf(n) >= 0 ? ' stone' : '') + (lv.goal === n ? ' nest' : '');
    el.innerHTML = lv.pearl === n ? '<span class="pearl">✧</span>' : '';
  });
  fx.innerHTML = '';
  seedEl.className = 'seed';
  place(0);
  $('lvl').textContent = SF.fmt(L.level, i + 1);
  $('mastLvl').textContent = SF.fmt(L.level, i + 1);
  sub();
  refresh();
  garden.setAttribute('aria-label', L.title);
  if (!first) { var w = $('wind'); w.classList.remove('swap'); }
}
function sub() {
  var s = $('wSub');
  if (lv.pearl === undefined) { s.textContent = ''; s.className = ''; return; }
  s.textContent = state[1] ? L.pearlGot : L.pearlTodo;
  s.className = state[1] ? 'got' : '';
}
function place(cell) { seedEl.style.transform = 'translate(' + (cell % 5) * 100 + '%,' + Math.floor(cell / 5) * 100 + '%)'; }
function refresh() {
  buttons.forEach(function (b, d) { b.disabled = busy || done || move(state, d, lv)[0] === state[0]; });
  $('undo').disabled = busy || done || !history.length;
  showHint();
}

// --- Hinweis und Finger -------------------------------------------------------------------
var path = null;
function showHint() {
  clearTimeout(hintT);
  buttons.forEach(function (b) { b.classList.remove('hinted'); });
  $('undo').classList.remove('hinted');
  SF.handOff();
  if (busy || done || SF.endShown()) return;
  path = plan(state, lv);
  if (!path) { SF.hint(L.stuck); $('undo').classList.add('hinted'); hintT = setTimeout(function () { pointAt($('undo')); }, 500); return; }
  var d = path[0];
  if (lvIdx === 0 && totalMoves === 0) SF.hint(L.hintStart.replace('%s', DIRNAMES[d]));
  else SF.hint(lv.pearl !== undefined && !state[1] ? L.hintPearl : L.hintGoal);
  buttons[d].classList.add('hinted');
  // Erster Zug sofort mit Finger, danach erst nach kurzem Zögern
  hintT = setTimeout(function () { pointAt(buttons[d]); }, totalMoves === 0 ? 300 : 2600);
}
function pointAt(el) {
  if (busy || done || SF.endShown()) return;
  var r = el.getBoundingClientRect();
  SF.handAt(r.left + r.width * 0.5, r.top + r.height * 0.55, true);
}

// --- Ein Windstoß -------------------------------------------------------------------------
var anim = null;
function blow(d) {
  if (busy || done || SF.endShown()) return;
  var from = state[0], next = move(state, d, lv), to = next[0];
  if (to === from) return;
  SF.ensureAudio();
  buttons[d].classList.add('press');
  setTimeout(function () { buttons[d].classList.remove('press'); }, 140);
  history.push(state.slice());
  busy = true; moves++; totalMoves++;
  refresh();
  var trail = [], x = from;
  while (x !== to) { x = x + DIRS[d][0] + DIRS[d][1] * 5; trail.push(x); }
  trail.forEach(function (n) { cells[n].classList.add('trail'); });
  var dist = trail.length, dur = (140 + 95 * dist) / SF.SPEED, t0 = performance.now(), pearlAt = trail.indexOf(lv.pearl);
  var gotPearl = !state[1] && next[1] === 1;
  SF.sfx('slide', 0.55, 1.05 + Math.random() * 0.12);
  tail(from, to);
  anim = function (now) {
    var t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    var p = e * dist;
    var cx = (from % 5) + DIRS[d][0] * p, cy = Math.floor(from / 5) + DIRS[d][1] * p;
    var stretch = 1 + 0.35 * Math.sin(Math.PI * t);
    seedEl.style.transform = 'translate(' + cx * 100 + '%,' + cy * 100 + '%)';
    seedEl.firstChild.style.transform = DIRS[d][0] ? 'scale(' + stretch + ',' + (2 - stretch) + ')' : 'scale(' + (2 - stretch) + ',' + stretch + ')';
    if (gotPearl && pearlAt >= 0 && p >= pearlAt + 0.6 && !pearlTaken) takePearl();
    if (t < 1) { anim.raf = requestAnimationFrame(anim); return; }
    anim = null;
    seedEl.firstChild.style.transform = '';
    place(to);
    landed(d, to, next);
  };
  anim.raf = requestAnimationFrame(anim);
}
function takePearl() {
  pearlTaken = true;
  var p = cells[lv.pearl].querySelector('.pearl');
  if (p) p.classList.add('gone');
  SF.sfx('pearl', 0.7);
  SF.praise(1);
  burst(lv.pearl, 6);
}
function landed(d, to, next) {
  trailOff();
  // Anstoß am Stein bzw. Rand
  var bx = (to % 5) + DIRS[d][0], by = Math.floor(to / 5) + DIRS[d][1], hit = by * 5 + bx;
  if (bx >= 0 && bx < 5 && by >= 0 && by < 5 && cells[hit]) {
    cells[hit].style.setProperty('--bx', DIRS[d][0]); cells[hit].style.setProperty('--by', DIRS[d][1]);
    cells[hit].classList.remove('knock'); void cells[hit].offsetWidth; cells[hit].classList.add('knock');
  }
  SF.sfx('bump', 0.5, 0.9 + Math.random() * 0.2);
  state = next;
  sub();
  if (solved(state, lv)) { win(); return; }
  busy = false;
  refresh();
}
function trailOff() { cells.forEach(function (el) { el.classList.remove('trail'); }); }
function undo() {
  if (busy || done || !history.length) return;
  SF.ensureAudio(); SF.sfx('ui', 0.5);
  state = history.pop();
  if (lv.pearl !== undefined && !state[1] && pearlTaken) {
    pearlTaken = false;
    cells[lv.pearl].innerHTML = '<span class="pearl">✧</span>';
  }
  place(state[0]);
  sub();
  refresh();
}
$('undo').addEventListener('click', function () { user(); undo(); });

// --- Effekte ------------------------------------------------------------------------------
var NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); fx.appendChild(e); setTimeout(function () { e.remove(); }, 1400); return e; }
function cx(cell) { return (cell % 5) * 20 + 10; }
function cy(cell) { return Math.floor(cell / 5) * 20 + 10; }
function tail(from, to) {
  svg('line', { x1: cx(from), y1: cy(from), x2: cx(to), y2: cy(to), 'class': 'tail', 'stroke-width': 3.2, 'vector-effect': 'non-scaling-stroke' }).style.strokeWidth = '6px';
}
function burst(cell, n) {
  for (var i = 0; i < n; i++) {
    var a = (i / n) * Math.PI * 2 + Math.random() * 0.5, m = svg('circle', { cx: cx(cell), cy: cy(cell), r: 1 + Math.random() * 0.8, 'class': 'mote' });
    m.style.setProperty('--dx', (Math.cos(a) * (8 + Math.random() * 6)).toFixed(1) + 'px');
    m.style.setProperty('--dy', (Math.sin(a) * (8 + Math.random() * 6)).toFixed(1) + 'px');
  }
  svg('circle', { cx: cx(cell), cy: cy(cell), r: 5, 'class': 'ring' });
}

// --- Gewonnen -----------------------------------------------------------------------------
function win() {
  done = true;
  refresh();
  seedEl.classList.add('home');
  cells[lv.goal].classList.add('glow');
  burst(lv.goal, 12);
  SF.sfx('goal', 0.75);
  setTimeout(function () { SF.sfx('chime', 0.45); burst(lv.goal, 10); }, 380 / SF.SPEED);
  SF.praise(Math.min(5, 2 + lvIdx + (moves <= plan([0, 0], lv).length ? 1 : 0)), 0, true);
  SF.hint('<b>' + L.won + '</b>');
  if (lvIdx < LEVELS.length - 1) {
    setTimeout(function () { $('wind').classList.add('swap'); }, 1500 / SF.SPEED);
    setTimeout(function () { done = false; startLevel(lvIdx + 1); idle(); }, 1850 / SF.SPEED);
  } else {
    SF.cleared({ level: LEVELS.length, moves: totalMoves });
    setTimeout(function () { SF.showEnd(L.endTitle); SF.sfx('chime', 0.5); }, 1700 / SF.SPEED);
  }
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
  if (!busy && !done) {
    var p = plan(state, lv);
    if (!p) undo(); else blow(p[0]);
  }
  idle(IDLE_NEXT);
}
garden.addEventListener('pointerdown', function (e) {
  var x0 = e.clientX, y0 = e.clientY;
  user();
  function up(ev) {
    window.removeEventListener('pointerup', up);
    var dx = ev.clientX - x0, dy = ev.clientY - y0;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    blow(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
  }
  window.addEventListener('pointerup', up);
});
window.addEventListener('keydown', function (e) {
  var d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);
  if (d >= 0) { e.preventDefault(); user(); blow(d); }
});

// --- Größe --------------------------------------------------------------------------------
var playEl = document.querySelector('.w-play'), headEl = document.querySelector('.w-head'), sideEl = document.querySelector('.w-side');
SF.onResize = function () {
  var st = $('stage').getBoundingClientRect(), land = document.documentElement.classList.contains('landscape'), g;
  var room = st.height - 40; // Polster oben/unten (unten Platz für den JOCULUS-Schriftzug)
  $('mast').classList.add('off');
  if (land) {
    if (headEl.parentNode !== sideEl) sideEl.insertBefore(headEl, sideEl.firstChild);
    g = Math.min(room - 24, st.width * 0.5, 420);
  } else {
    if (headEl.parentNode !== $('wind')) $('wind').insertBefore(headEl, playEl);
    g = Math.min(st.width - 42, room - 200, 420);
  }
  g = Math.max(140, Math.floor(g));
  root.setProperty('--g', g + 'px');
  // Nachmessen: ragt die Tafel über die Bühne, das Brett um den Überstand verkleinern
  var over = $('wind').offsetHeight - room;
  if (over > 0 && !land) { g = Math.max(140, g - Math.ceil(over / (land ? 1 : 1.2))); root.setProperty('--g', g + 'px'); }
  // Titelbild wie in der App, wenn im Hochformat Platz übrig ist
  var spare = land ? 0 : room - $('wind').offsetHeight - 12;
  $('mast').classList.toggle('off', spare < 96);
  root.setProperty('--mast', Math.min(150, Math.floor(spare)) + 'px');
  if (!busy) showHint();
};
SF.onPause = function () { clearTimeout(idleT); };
SF.onResume = function () { idle(); };
SF.onReplay = function () { totalMoves = 0; done = false; startLevel(0); idle(); };

totalMoves = 0; done = false;
startLevel(0, true);
SF.onResize();
requestAnimationFrame(function () { SF.ready(); });
idle();
window.__sfQA.state = function () { return { level: lvIdx + 1, state: state.slice(), moves: totalMoves, done: done, end: SF.endShown() }; };
})();
