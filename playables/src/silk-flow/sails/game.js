(function () {
'use strict';
/* Segel setzen – spielbare Anzeige. Regeln wie im Spiel (game/world/sea.ts: windCourse/windPlan): Ein Boot auf der
   Seekarte fährt Feld für Feld in seine Richtung; auf einem Windpfeil übernimmt es dessen Richtung. Es stoppt vor
   Fels, Boje oder Rand und gibt auf, wenn es im Kreis fährt. Ein Tipp dreht einen Windpfeil im Uhrzeigersinn
   (N → O → S → W), „Segel setzen“ startet die Fahrt. Ziel ist der Steg oben. Drei Karten = die ersten drei Level, die
   die App einem neuen Spieler zeigt (worldLevel(nthLevelOfKind(WIND, 0–2)), erzeugt mit sails/levels.mts).
   Grafik der Karte wie components/world/sail-chart-art.tsx, Finale wie components/tower/sails-finale.ts. */
var SF = window.SF, A = SF.A, $ = SF.$;
var LEVELS = [
  { w: 5, h: 5, start: 22, heading: 3, pier: 2, rocks: [6, 13, 16], buoys: [8], vanes: [9, 10, 12, 20], dirs: [3, 2, 2, 3] },
  { w: 5, h: 5, start: 24, heading: 3, pier: 1, rocks: [8, 14], buoys: [19], vanes: [11, 13, 15, 23], dirs: [3, 1, 2, 2] },
  { w: 5, h: 5, start: 21, heading: 1, pier: 3, rocks: [4, 5, 15], buoys: [1, 10], vanes: [0, 8, 9, 18, 19, 20, 23], dirs: [0, 3, 1, 1, 3, 3, 2] }
];
var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
var TOP = 9, BOTTOM = 6, CELL = 10;

var TEXT = {
de: { title: 'Segel setzen', launch: 'Segel setzen', level: 'Level %d / 3', vane: 'Windpfeil %d drehen',
  legend: 'Die gestrichelte Linie zeigt, wohin der Wind das Boot trägt.',
  hintStart: 'Tippe auf den leuchtenden <b>Windpfeil</b> – er dreht sich im Uhrzeigersinn',
  hintTurn: 'Drehe die <b>Windpfeile</b>, bis die Linie den <b>Steg</b> erreicht',
  hintGo: 'Der Kurs stimmt – tippe auf <b>Segel setzen</b>!', sailing: 'Dein Schiff legt ab …',
  miss: 'Noch nicht am Ziel. Drehe die Windpfeile und versuche es erneut.', won: 'Angelegt am Steg!',
  endTitle: 'Alle Boote sind im Hafen!' },
en: { title: 'Set the Sails', launch: 'Set sail', level: 'Level %d / 3', vane: 'Turn wind arrow %d',
  legend: 'The dashed line shows where the wind will carry the boat.',
  hintStart: 'Tap the glowing <b>wind arrow</b> – it turns clockwise',
  hintTurn: 'Turn the <b>wind arrows</b> until the line reaches the <b>pier</b>',
  hintGo: 'The course is set – tap <b>Set sail</b>!', sailing: 'Your ship sets sail…',
  miss: 'Not at the destination yet. Turn the wind arrows and try again.', won: 'Docked at the pier!',
  endTitle: 'Every boat is in harbour!' },
es: { title: 'Iza las velas', launch: 'Zarpar', level: 'Nivel %d / 3', vane: 'Girar la flecha de viento %d',
  legend: 'La línea discontinua muestra adónde llevará el viento al barco.',
  hintStart: 'Toca la <b>flecha de viento</b> que brilla: gira en sentido horario',
  hintTurn: 'Gira las <b>flechas de viento</b> hasta que la línea llegue al <b>muelle</b>',
  hintGo: 'El rumbo es correcto: ¡toca <b>Zarpar</b>!', sailing: 'Tu barco zarpa…',
  miss: 'Aún no has llegado. Gira las flechas de viento e inténtalo de nuevo.', won: '¡Atracado en el muelle!',
  endTitle: '¡Todos los barcos están en el puerto!' },
fr: { title: 'Hisser les voiles', launch: 'Mettre les voiles', level: 'Niveau %d / 3', vane: 'Tourner la flèche de vent %d',
  legend: 'La ligne pointillée montre où le vent emportera le bateau.',
  hintStart: 'Touche la <b>flèche de vent</b> qui brille : elle tourne dans le sens horaire',
  hintTurn: 'Tourne les <b>flèches de vent</b> jusqu’à ce que la ligne atteigne le <b>ponton</b>',
  hintGo: 'Le cap est bon : touche <b>Mettre les voiles</b> !', sailing: 'Ton bateau largue les amarres…',
  miss: 'Pas encore arrivé. Tourne les flèches de vent et réessaie.', won: 'Amarré au ponton !',
  endTitle: 'Tous les bateaux sont au port !' },
it: { title: 'Spiega le vele', launch: 'Salpa', level: 'Livello %d / 3', vane: 'Ruota la freccia del vento %d',
  legend: 'La linea tratteggiata mostra dove il vento porterà la barca.',
  hintStart: 'Tocca la <b>freccia del vento</b> che brilla: gira in senso orario',
  hintTurn: 'Ruota le <b>frecce del vento</b> finché la linea arriva al <b>pontile</b>',
  hintGo: 'La rotta è giusta: tocca <b>Salpa</b>!', sailing: 'La tua barca salpa…',
  miss: 'Non sei ancora arrivato. Ruota le frecce del vento e riprova.', won: 'Ormeggiata al pontile!',
  endTitle: 'Tutte le barche sono in porto!' },
nl: { title: 'Zeilen hijsen', launch: 'Uitvaren', level: 'Level %d / 3', vane: 'Windpijl %d draaien',
  legend: 'De stippellijn laat zien waar de wind de boot heen brengt.',
  hintStart: 'Tik op de oplichtende <b>windpijl</b> – hij draait met de klok mee',
  hintTurn: 'Draai de <b>windpijlen</b> tot de lijn de <b>steiger</b> bereikt',
  hintGo: 'De koers klopt – tik op <b>Uitvaren</b>!', sailing: 'Je schip vaart uit…',
  miss: 'Nog niet op de bestemming. Draai de windpijlen en probeer het opnieuw.', won: 'Aangemeerd aan de steiger!',
  endTitle: 'Alle boten liggen in de haven!' },
pt: { title: 'Içar as velas', launch: 'Zarpar', level: 'Nível %d / 3', vane: 'Girar a seta de vento %d',
  legend: 'A linha tracejada mostra para onde o vento vai levar o barco.',
  hintStart: 'Toque na <b>seta de vento</b> que brilha: ela gira no sentido horário',
  hintTurn: 'Gire as <b>setas de vento</b> até a linha chegar ao <b>píer</b>',
  hintGo: 'O rumo está certo: toque em <b>Zarpar</b>!', sailing: 'Seu barco zarpa…',
  miss: 'Ainda não chegou. Gire as setas de vento e tente de novo.', won: 'Atracado no píer!',
  endTitle: 'Todos os barcos estão no porto!' }
};
var L = SF.texts(TEXT);

// --- Regeln (wie windCourse / windPlan im Spiel) ---------------------------------------------
function course(dirs, lv) {
  var w = lv.w, h = lv.h, blocked = lv.rocks.concat(lv.buoys), cells = [lv.start], headings = [lv.heading], seen = {};
  var pos = lv.start, d = lv.heading, stop = 'loop';
  for (var step = 0; step <= w * h * 4; step++) {
    var x = (pos % w) + DIRS[d][0], y = Math.floor(pos / w) + DIRS[d][1];
    if (x < 0 || x >= w || y < 0 || y >= h) { stop = 'edge'; break; }
    var next = y * w + x;
    if (blocked.indexOf(next) >= 0) { stop = 'rock'; break; }
    pos = next;
    var vane = lv.vanes.indexOf(pos);
    if (vane >= 0) d = ((dirs[vane] || 0) % 4 + 4) % 4;
    cells.push(pos); headings.push(d);
    if (pos === lv.pier) { stop = 'pier'; break; }
    if (seen[pos * 4 + d]) break;
    seen[pos * 4 + d] = 1;
  }
  return { cells: cells, headings: headings, stop: stop, solved: stop === 'pier' };
}
/** Windpfeil-Richtungen mit den wenigsten Tipps im Uhrzeigersinn bis zum Steg (wie windPlan). */
function plan(dirs, lv) {
  var w = lv.w, h = lv.h, blocked = lv.rocks.concat(lv.buoys), best = null, bestCost = Infinity;
  function go(assign, cost) {
    var pos = lv.start, d = lv.heading, seen = {};
    for (;;) {
      var x = (pos % w) + DIRS[d][0], y = Math.floor(pos / w) + DIRS[d][1];
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      pos = y * w + x;
      if (blocked.indexOf(pos) >= 0) return;
      if (pos === lv.pier) {
        if (cost < bestCost) { bestCost = cost; best = lv.vanes.map(function (_, i) { return assign[i] !== undefined ? assign[i] : (dirs[i] || 0) % 4; }); }
        return;
      }
      var vane = lv.vanes.indexOf(pos);
      if (vane >= 0) {
        if (assign[vane] === undefined) {
          for (var taps = 0; taps < 4; taps++) {
            if (cost + taps >= bestCost) break;
            var next = assign.slice();
            next[vane] = ((dirs[vane] || 0) + taps) % 4;
            go(next, cost + taps);
          }
          return;
        }
        d = assign[vane];
      }
      if (seen[pos * 4 + d]) return;
      seen[pos * 4 + d] = 1;
    }
  }
  go([], 0);
  return best === null ? null : { dirs: best, taps: bestCost };
}

// --- Seekarte (components/world/sail-chart-art.tsx) ------------------------------------------
var DEFS = '<defs>' +
  '<linearGradient id="sail-brass" x2="65%" y2="100%"><stop stop-color="#fff0bd"/><stop offset=".32" stop-color="#d9ac64"/><stop offset=".58" stop-color="#95673b"/><stop offset="1" stop-color="#e7c585"/></linearGradient>' +
  '<linearGradient id="sail-canvas" x2="80%" y2="100%"><stop stop-color="#fffae0"/><stop offset=".55" stop-color="#efdbaf"/><stop offset="1" stop-color="#bf925f"/></linearGradient>' +
  '<linearGradient id="sail-stone" x2="45%" y2="100%"><stop stop-color="#aec2ae"/><stop offset=".55" stop-color="#819c91"/><stop offset="1" stop-color="#4d6f69"/></linearGradient>' +
  '<pattern id="sail-twill" width=".65" height=".65" patternUnits="userSpaceOnUse"><path d="M-.18 .18L.18 -.18M0 .65L.65 0M.47 .83L.83 .47" stroke="#fff1ce" stroke-width=".11" opacity=".28"/></pattern>' +
  '<pattern id="sail-grid" x="0" y="9" width="10" height="10" patternUnits="userSpaceOnUse"><rect x=".12" y=".12" width="9.76" height="9.76" rx="1" fill="none" stroke="#cae3cb" stroke-opacity=".22" stroke-width=".09" stroke-dasharray=".42 .28"/>' +
  '<path d="M3.9 6.1q.48 -.4 .98 0t.98 0" fill="none" stroke="#a7dacf" opacity=".38" stroke-width=".15" stroke-linecap="round"/></pattern>' +
  '<path id="sail-stone-shape" d="M-3.55 1.15Q-3.4 -.65 -1.85 -2.28Q-1.1 -3.02 .75 -2.88Q2.05 -2.88 2.5 -1.82L3.5 .65Q3.92 1.82 2.54 2.1L-.8 2.57Q-3.85 2.72 -3.55 1.15Z"/>' +
  '<g id="sail-reef"><ellipse cy="1.9" rx="4" ry="1.05" fill="#082f35" opacity=".7"/><path d="M-3.8 2.1q1.3 1.2 3.6 .75t3.9 -.15" fill="none" stroke="#96c9be" stroke-width=".18" stroke-linecap="round"/>' +
  '<use href="#sail-stone-shape" fill="url(#sail-stone)" stroke="#2c534f" stroke-width=".22"/><use href="#sail-stone-shape" fill="url(#sail-twill)"/>' +
  '<path d="M-3.02 1.24Q-2.58 -.62 -1.47 -1.87Q-.58 -2.57 .84 -2.42M-2.5 1.93Q-.64 2.16 2.56 1.46" fill="none" stroke="#dbe1c6" stroke-width=".18" stroke-dasharray=".42 .28" stroke-linecap="round"/></g>' +
  '<g id="sail-buoy"><ellipse cy="2.28" rx="2.8" ry=".76" fill="none" stroke="#bbdcd0" stroke-width=".14"/>' +
  '<path d="M-1.92 1.55L-1.12 -.8L-.58 -1.5H.58L1.12 -.8L1.92 1.55Q1.77 2.65 0 2.65T-1.92 1.55Z" fill="#bf644d" stroke="#6d4739" stroke-width=".19"/>' +
  '<path d="M-1.45 .18Q0 .6 1.45 .18L1.79 1.18Q0 1.68 -1.79 1.18Z" fill="#f8e9c9"/><path d="M-.65 -1.42L-.46 -2.82H.46L.65 -1.42Z" fill="url(#sail-brass)"/>' +
  '<circle cy="-2.95" r=".53" fill="none" stroke="#e5bd77" stroke-width=".25"/></g>' +
  '<g id="sail-compass"><circle cy=".32" r="3.81" fill="#062c32"/><circle r="3.72" fill="url(#sail-brass)" stroke="#715439" stroke-width=".12"/>' +
  '<circle r="3.28" fill="#163e43" stroke="#fae0a1" stroke-width=".1"/><circle r="2.85" fill="none" stroke="#bdab7f" stroke-width=".28" stroke-dasharray=".1 1.02"/></g>' +
  '<g id="sail-needle"><path d="M0 -2.85L1.57 .28L.47 -.08V2.18H-.47V-.08L-1.57 .28Z" fill="#f0c47c" stroke="#163438" stroke-width=".12"/>' +
  '<path d="M0 -2.85V-.35L-1.57 .28Z" fill="#fff3d0"/><path d="M-.47 1.56H.47V2.18H-.47Z" fill="#bd7b58"/><circle r=".39" fill="url(#sail-brass)" stroke="#886845" stroke-width=".11"/></g>' +
  '<g id="sail-dinghy"><path d="M-2.1 2.35Q-2.72 -1.48 0 -4.02Q2.76 -1.58 2.08 2.35L1.45 3.63Q0 4.02 -1.45 3.63Z" fill="#9e6241" stroke="#4b3930" stroke-width=".22"/>' +
  '<path d="M-1.65 2.54Q-2.14 -.96 0 -3.42Q2.18 -.95 1.62 2.54Q0 3.22 -1.65 2.54Z" fill="#c58a56" stroke="#ebc48a" stroke-width=".24"/>' +
  '<path d="M-1.5 1.83H1.5M-1.2 2.45H1.23" stroke="#855b40" stroke-width=".23"/></g>' +
  '<g id="sail-rig"><path d="M-.3 -3.5L-.3 1.66" stroke="#64402d" stroke-width=".32" stroke-linecap="round"/>' +
  '<path d="M-.12 -3.08Q2.38 -1.3 2.77 1.23Q1.15 .93 -.12 1.53Z" fill="url(#sail-canvas)" stroke="#ab855b" stroke-width=".12"/>' +
  '<path d="M.14 -2.4Q1.65 -.97 2.28 .87L.14 1.13Z" fill="url(#sail-twill)" stroke="#ae8a60" stroke-dasharray=".34 .22" stroke-width=".12"/>' +
  '<path d="M-.57 -2.59L-.57 1.18L-2.22 .88Q-1.67 -.75 -.57 -2.59Z" fill="#e8b797" stroke="#966c52" stroke-width=".12"/><path d="M-.4 -3.62L1.08 -3.2L-.4 -2.85Z" fill="#e59269"/></g>' +
  '</defs>';
var LAMP_Y = 2.1;
function lighthouseX(width, pierX) { return pierX < width / 2 - 1 ? width - 7 : 6; }
function shore(width, height, pierX) {
  var coast = 'M-2 7.6Q' + width * 0.2 + ' 5.8 ' + width * 0.44 + ' 7.1T' + width + ' 6.65';
  var beach = 'M-2 ' + (height - 3.75) + 'Q' + width * 0.27 + ' ' + (height - 5.28) + ' ' + width * 0.55 + ' ' + (height - 3.85) + 'T' + width + ' ' + (height - 4.65);
  var s = '<g aria-hidden="true">' +
    '<path d="' + coast + 'V-1H-2Z" fill="#7d9279"/><path d="' + coast + 'V-1H-2Z" fill="url(#sail-twill)"/>' +
    '<path d="' + coast + '" fill="none" stroke="#c3af83" stroke-width="1.2"/><path d="' + coast + '" fill="none" stroke="#f2dfaa" stroke-width=".19" stroke-dasharray=".65 .4"/>' +
    '<path d="' + beach + 'V' + (height + 1) + 'H-2Z" fill="#bda77f"/><path d="' + beach + 'V' + (height + 1) + 'H-2Z" fill="url(#sail-twill)"/>' +
    '<path d="' + beach + '" fill="none" stroke="#f5deb6" stroke-width=".3" stroke-dasharray=".85 .4"/>' +
    '<g transform="translate(' + lighthouseX(width, pierX) + ' 6.45)"><ellipse cy=".2" rx="2" ry=".44" fill="#3e6057"/>' +
    '<path d="M-1.22 0L-.78 -3.8H.78L1.22 0Z" fill="#f2e5ca" stroke="#666e60" stroke-width=".13"/><path d="M-1.12 -.88L-1.01 -1.74L.86 -2.53L.97 -1.64Z" fill="#b4634d"/>' +
    '<rect class="lamp" x="-.74" y="-4.88" width="1.48" height="1.08" fill="#f2cc7e" stroke="#645941" stroke-width=".2"/>' +
    '<path d="M-1.04 -4.82L0 -5.73L1.04 -4.82ZM-1 -3.8H1" fill="#345755" stroke="#345755" stroke-width=".25"/></g>' +
    '<g transform="translate(' + pierX + ' 5.6)"><rect x="-1.98" y=".18" width="4.27" height="9.65" rx=".45" fill="#184143" opacity=".75"/>';
  for (var i = 0; i < 7; i++) s += '<rect x="-2.05" y="' + (i * 1.33).toFixed(2) + '" width="4.1" height="1.29" rx=".16" fill="' + (i % 2 ? '#b3865f' : '#c59a70') + '" stroke="#78593f" stroke-width=".12"/>';
  [-2.07, 2.07].forEach(function (x) {
    s += '<path d="M' + x + ' .56V8.91" stroke="#e1c492" stroke-width=".25"/><circle cx="' + x + '" cy=".5" r=".39" fill="url(#sail-brass)"/><circle cx="' + x + '" cy="8.91" r=".49" fill="url(#sail-brass)"/>';
  });
  s += '<path d="M-2.08 .35V-3.8" stroke="#634c36" stroke-width=".27"/><path d="M-1.95 -3.78Q-.6 -4.15 .67 -3.54L.23 -2.96L.57 -2.37Q-.62 -2.86 -1.95 -2.45Z" fill="#f6d88e" stroke="#a98351" stroke-width=".11"/></g></g>';
  return s;
}
function centre(cell, w) { return { x: (cell % w) * CELL + CELL / 2, y: TOP + Math.floor(cell / w) * CELL + CELL / 2 }; }

// --- Aufbau -------------------------------------------------------------------------------
var root = document.documentElement.style;
root.setProperty('--weave', 'url(' + A.weave + ')');
root.setProperty('--mastImg', 'url(' + A.endArt + ')');
$('mastTitle').textContent = L.title;
$('sTitle').textContent = L.title;
$('legendText').textContent = L.legend;
$('launchText').textContent = L.launch;
var sea = $('sea'), launchBtn = $('launch'), sailsEl = $('sails');
var lvIdx, lv, dirs, rots, step, sailing, done, busy, totalTaps, idleT, hintT, timers = [], hullRot, autoMode = false, praisedCourse;
var el = {};

function startLevel(i) {
  lvIdx = i; lv = LEVELS[i]; dirs = lv.dirs.slice(); rots = dirs.map(function (d) { return d * 90; });
  step = null; sailing = false; done = false; busy = false; praisedCourse = false; hullRot = lv.heading * 90;
  var w = lv.w, h = lv.h, width = w * CELL + 2, height = h * CELL + TOP + BOTTOM, pier = centre(lv.pier, w);
  var s = '<svg viewBox="-1 0 ' + width + ' ' + height + '" role="img" aria-label="' + L.title + '">' + DEFS +
    '<rect x="0" y="' + TOP + '" width="' + w * CELL + '" height="' + h * CELL + '" fill="url(#sail-grid)"/>' + shore(width, height, pier.x) +
    '<polyline class="trail" fill="none" stroke="#fff0bb" stroke-width=".52" stroke-dasharray=".85 1.05" stroke-linecap="round" stroke-linejoin="round"/>';
  lv.rocks.forEach(function (c) { var p = centre(c, w); s += '<use href="#sail-reef" x="' + p.x + '" y="' + p.y + '"/>'; });
  lv.buoys.forEach(function (c) { var p = centre(c, w); s += '<g transform="translate(' + p.x + ' ' + p.y + ')"><use class="bob" href="#sail-buoy"/></g>'; });
  lv.vanes.forEach(function (c, n) {
    var p = centre(c, w);
    s += '<g transform="translate(' + p.x + ' ' + p.y + ')"><use href="#sail-compass"/><circle class="ring" r="3.87" fill="none" stroke="#ffe5a0" stroke-width=".22" opacity="0"/>' +
      '<g class="needle" style="transform:rotate(' + rots[n] + 'deg)"><use href="#sail-needle"/></g></g>';
  });
  s += '<g class="cheer"><g class="boat"><g class="hull"><path d="M-2.5 1.2Q-2.65 3.04 -1.85 3.71M2.5 1.2Q2.65 3.04 1.85 3.71M-.9 4.2Q0 4.55 .9 4.2" fill="none" stroke="#d2e6ce" stroke-width=".19" stroke-linecap="round"/>' +
    '<use href="#sail-dinghy"/></g><use href="#sail-rig" transform="translate(0 -.45) scale(1 1.25)"/></g></g>' +
    '<circle class="miss" r="5.4" fill="none" stroke="#fff4c9" stroke-width=".45" stroke-dasharray="1 1" opacity="0"/></svg>';
  sea.innerHTML = s;
  el.svg = sea.firstChild; el.trail = sea.querySelector('.trail'); el.rings = sea.querySelectorAll('.ring'); el.needles = sea.querySelectorAll('.needle');
  el.boat = sea.querySelector('.boat'); el.hull = sea.querySelector('.hull'); el.cheer = sea.querySelector('.cheer'); el.miss = sea.querySelector('.miss'); el.lamp = sea.querySelector('.lamp');
  el.hits = lv.vanes.map(function (c, n) {
    var p = centre(c, w), b = document.createElement('button');
    b.type = 'button'; b.className = 'hit';
    b.style.left = ((p.x + 1) / width * 100) + '%'; b.style.top = (p.y / height * 100) + '%';
    b.style.width = (CELL / width * 100) + '%'; b.style.height = (CELL / height * 100) + '%';
    b.setAttribute('aria-label', SF.fmt(L.vane, n + 1));
    b.addEventListener('click', function () { user(); turn(n); });
    sea.appendChild(b);
    return b;
  });
  sea.classList.remove('sailing', 'landed');
  $('lvl').textContent = SF.fmt(L.level, i + 1);
  $('mastLvl').textContent = SF.fmt(L.level, i + 1);
  draw();
  sailsEl.classList.remove('swap');
}

/** Kurs, Boot und Windpfeile wie WindBoard im Spiel zeichnen. */
function draw() {
  var c = course(dirs, lv), w = lv.w;
  el.trail.setAttribute('points', c.cells.map(function (n) { var p = centre(n, w); return p.x + ',' + p.y; }).join(' '));
  lv.vanes.forEach(function (cell, n) {
    el.rings[n].setAttribute('opacity', c.cells.indexOf(cell) >= 0 ? '1' : '0');
    el.needles[n].style.transform = 'rotate(' + rots[n] + 'deg)';
  });
  var at = step === null ? 0 : Math.min(step, c.cells.length - 1), p = centre(c.cells[at], w);
  boatTo(p, c.headings[at]);
  var rest = !sailing && step !== null && !c.solved;
  el.miss.setAttribute('opacity', rest ? '1' : '0');
  if (rest) { el.miss.setAttribute('cx', p.x); el.miss.setAttribute('cy', p.y); }
  el.lamp.setAttribute('fill', done ? '#fff3ad' : '#f2cc7e');
  el.cheer.style.transformOrigin = p.x + 'px ' + p.y + 'px';
}
function boatTo(p, heading) {
  el.boat.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
  // Kürzeste Drehung zur neuen Richtung (das Segel bleibt aufrecht wie im Spiel)
  var delta = ((heading * 90 - hullRot) % 360 + 540) % 360 - 180;
  hullRot += delta;
  el.hull.style.transform = 'rotate(' + hullRot + 'deg)';
}
function refresh() {
  el.hits.forEach(function (b) { b.disabled = busy || done; });
  launchBtn.disabled = busy || done;
  showHint();
}

// --- Hinweis und Finger -------------------------------------------------------------------
function nextAction() {
  if (busy || done) return null;
  if (course(dirs, lv).solved) return { launch: true };
  var p = plan(dirs, lv);
  if (!p) return null;
  var pc = course(p.dirs, lv).cells;
  for (var i = 0; i < pc.length; i++) {
    var v = lv.vanes.indexOf(pc[i]);
    if (v >= 0 && p.dirs[v] !== dirs[v]) return { vane: v };
  }
  return null;
}
var missed = false;
function showHint() {
  clearTimeout(hintT);
  el.hits.forEach(function (b) { b.classList.remove('hinted'); });
  launchBtn.classList.remove('hinted');
  SF.handOff();
  if (busy || done || SF.endShown()) return;
  var a = nextAction();
  if (!a) return;
  var target = a.launch ? launchBtn : el.hits[a.vane];
  if (a.launch) SF.hint(L.hintGo);
  else if (missed) SF.hint(L.miss);
  else if (lvIdx === 0 && totalTaps === 0) SF.hint(L.hintStart);
  else SF.hint(L.hintTurn);
  target.classList.add('hinted');
  // Erster Zug und Selbstspiel sofort mit Finger, sonst erst nach kurzem Zögern
  hintT = setTimeout(function () { pointAt(target); }, totalTaps === 0 || autoMode ? 250 : 2600);
}
function pointAt(t) {
  if (busy || done || SF.endShown()) return;
  var r = t.getBoundingClientRect();
  if (t === launchBtn) SF.handAt(r.left + r.width * 0.62, r.top + r.height * 0.55, true);
  else SF.handAt(r.left + r.width * 0.5, r.top + r.height * 0.58, true);
}

// --- Züge ---------------------------------------------------------------------------------
function turn(n) {
  if (busy || done || SF.endShown()) return;
  SF.ensureAudio();
  var wasSolved = course(dirs, lv).solved;
  dirs[n] = (dirs[n] + 1) % 4; rots[n] += 90;
  step = null; missed = false; totalTaps++;
  SF.sfx('turn', 0.6, 0.72 * (0.96 + Math.random() * 0.08));
  var b = el.hits[n];
  b.classList.remove('press'); void b.offsetWidth; b.classList.add('press');
  draw();
  if (!wasSolved && course(dirs, lv).solved && !praisedCourse) {
    // Der Kurs führt zum Steg: ein echter Fortschritt
    praisedCourse = true;
    SF.sfx('bell4', 0.4);
    SF.praise(1);
  }
  refresh();
}
function launch() {
  if (busy || done || SF.endShown()) return;
  SF.ensureAudio(); SF.sfx('ui', 0.5); SF.sfx('sail', 0.4, 0.9);
  launchBtn.classList.add('press'); setTimeout(function () { launchBtn.classList.remove('press'); }, 140);
  var c = course(dirs, lv), last = Math.min(c.cells.length - 1, 32);
  busy = true; sailing = true; missed = false;
  sea.classList.add('sailing');
  refresh();
  SF.hint(L.sailing);
  var pace = (last > 16 ? 170 : 260) / SF.SPEED;
  step = 0; draw();
  for (var i = 1; i <= last; i++) (function (k) { timers.push(setTimeout(function () { step = k; draw(); }, k * pace)); })(i);
  timers.push(setTimeout(function () { sailed(c); }, last * pace + 420 / SF.SPEED));
}
launchBtn.addEventListener('click', function () { user(); launch(); });
function sailed(c) {
  sailing = false;
  sea.classList.remove('sailing');
  if (c.solved) { win(c); return; }
  SF.sfx('bump', 0.55);
  missed = true; busy = false;
  draw();
  refresh();
}

// --- Gewonnen: der Hafen feiert (tower/sails-finale) ---------------------------------------
function win(c) {
  done = true;
  draw();
  sea.classList.add('landed');
  refresh();
  SF.hint('<b>' + L.won + '</b>');
  var best = plan(lv.dirs, lv).taps;
  SF.praise(Math.min(5, 2 + lvIdx + (movesHere <= best ? 1 : 0)), 0, true);
  finale(c, function () {
    if (lvIdx < LEVELS.length - 1) {
      sailsEl.classList.add('swap');
      setTimeout(function () { movesHere = 0; startLevel(lvIdx + 1); refresh(); idle(autoMode ? IDLE_NEXT : 0); }, 380 / SF.SPEED);
    } else {
      SF.cleared({ level: LEVELS.length, moves: totalTaps });
      setTimeout(function () { SF.showEnd(L.endTitle); SF.sfx('bell3', 0.5); }, 250 / SF.SPEED);
    }
  });
}
var movesHere = 0;

var GOLD = [255, 201, 60], AMBER = [255, 178, 71], HONEY = [255, 208, 119], CREAM = [255, 246, 201], AQUA = [169, 239, 226], WHITE = [255, 255, 255];
var CANDY = [[255, 92, 141], [255, 201, 60], [79, 214, 168], [79, 195, 255], [167, 123, 255], [255, 138, 60]];
function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; }
function mix(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
function easeOut(x) { x = clamp01(x); return 1 - (1 - x) * (1 - x) * (1 - x); }
function backOut(x) { x = clamp01(x); var s = 1.70158; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); }
function rnd(a, b) { return a + Math.random() * (b - a); }

/** Finale wie im Spiel: Wasser spritzt am Steg, eine goldene Spur läuft den Kurs entlang (jeder Windpfeil leuchtet
    auf und klingt einen Ton höher), dann entzündet sich der Leuchtturm: Lichtkegel, Wimpel, Raketen von den Bojen. */
function finale(c, onDone) {
  var cv = document.createElement('canvas'), g = cv.getContext('2d');
  if (!g) { onDone(); return; }
  cv.id = 'fin'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  var W = 0, H = 0;
  function fit() { var dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); }
  fit();
  var w = lv.w, width = w * CELL + 2, height = lv.h * CELL + TOP + BOTTOM;
  var pts = c.cells.map(function (n) { var p = centre(n, w); return [p.x, p.y]; });
  var isVane = c.cells.map(function (n) { return lv.vanes.indexOf(n) >= 0; });
  var lampP = [lighthouseX(width, centre(lv.pier, w).x), LAMP_Y], lampLeft = lampP[0] < width / 2;
  var buoys = lv.buoys.map(function (n) { var p = centre(n, w); return [p.x, p.y]; });
  var last = pts.length - 1, lengths = [0];
  for (var i = 1; i <= last; i++) lengths.push(lengths[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  var total = lengths[last] || 1, flowTime = Math.max(0.45, Math.min(0.8, total / 75)), SPLASH = 0.2, SHOW = 1.8, FADE = 0.5;
  var r = sea.getBoundingClientRect(), cs = r.width / width * CELL;
  function at(p) { return { x: r.left + (p[0] + 1) / width * r.width, y: r.top + p[1] / height * r.height }; }
  function along(len) {
    var k = 1;
    while (k < last && lengths[k] < len) k++;
    var a = at(pts[k - 1]), b = at(pts[k]), t = clamp01((len - lengths[k - 1]) / ((lengths[k] - lengths[k - 1]) || 1));
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }
  var sparks = [], rings = [], rockets = [], confetti = [];
  function spark(p, a, s, life, col, size, drag, grav) { sparks.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: life, c: col, s: size, drag: drag, g: grav }); }
  function sparkle(p, n, sp, col) { for (var k = 0; k < n; k++) spark(p, rnd(0, 6.283), rnd(0.3, 1) * sp, rnd(0.35, 0.7), col || mix(GOLD, WHITE, Math.random()), rnd(1.6, 3), 2, 0); }
  function burstAt(p, col, n) {
    for (var k = 0; k < n; k++) spark(p, rnd(0, 6.283), rnd(80, 300), rnd(0.6, 1.1), mix(col, WHITE, Math.random() * 0.45), rnd(2, 3.6), 1.4, 160);
    rings.push({ x: p.x, y: p.y, c: col, r: 70, t: 0, life: 0.5, w: 3 });
  }
  var bellN = 0;
  var hitAt = pts.map(function () { return -9; }), reached = pts.map(function () { return false; });
  var t = 0, igniteAt = -1, endAt = -1, started = false, ripples = 0, foam = 0, glitter = 0, raf = 0, t0 = performance.now(), before = t0;
  var timer = setTimeout(finish, (SPLASH + flowTime + SHOW) * 1000 / SF.SPEED);
  function finish() { if (endAt >= 0) return; endAt = t; clearTimeout(timer); onDone(); }
  function splash() {
    var p = at(pts[last]);
    for (var k = 0; k < 18; k++) spark(p, -Math.PI / 2 + rnd(-1.25, 1.25), rnd(170, 420), rnd(0.4, 0.7), mix(AQUA, WHITE, Math.random()), rnd(2.4, 4), 1.2, 950);
    SF.sfx('splash', 0.35, 1.1);
  }
  function strike(k) {
    var p = at(pts[k]), n = at(pts[k + 1]), way = Math.atan2(n.y - p.y, n.x - p.x);
    hitAt[k] = t;
    sparkle(p, 9, 85);
    rings.push({ x: p.x, y: p.y, c: GOLD, r: 78, t: 0, life: 0.4, w: 4.5 });
    for (var j = 0; j < 9; j++) spark(p, way + rnd(-0.5, 0.5), rnd(190, 480), rnd(0.3, 0.5), mix(GOLD, WHITE, 0.4), rnd(2.6, 4.2), 3, 0);
    SF.sfx('bell' + Math.min(4, bellN++), 0.5);
  }
  function ignite() {
    igniteAt = t;
    var boat = at(pts[last]), lamp = at(lampP);
    burstAt(boat, GOLD, 56);
    rings.push({ x: lamp.x, y: lamp.y, c: CREAM, r: 260, t: 0, life: 0.6, w: 6 });
    sparkle(lamp, 10, 90, CREAM);
    // Konfetti-Kanonen links und rechts
    [[-10, H * 0.6, -Math.PI * 0.3], [W + 10, H * 0.6, -Math.PI * 0.7]].forEach(function (cn) {
      for (var k = 0; k < 36; k++) {
        var a = cn[2] + rnd(-0.35, 0.35), s = rnd(380, 760);
        confetti.push({ x: cn[0], y: cn[1], vx: Math.cos(a) * s, vy: Math.sin(a) * s, rot: rnd(0, 6.28), vr: rnd(-12, 12), t: 0, life: rnd(1.4, 2.2), c: CANDY[k % 6], w: rnd(5, 9), h: rnd(3, 5) });
      }
    });
    // Die Bojen schicken die ersten Raketen, die übrigen steigen aus den unteren Ecken
    var SPOTS = [[0.22, 0.2], [0.78, 0.18], [0.5, 0.1], [0.12, 0.46], [0.88, 0.48], [0.36, 0.32], [0.66, 0.34], [0.24, 0.76], [0.76, 0.78], [0.5, 0.64]];
    SPOTS.forEach(function (s, k) {
      var from = k < buoys.length ? at(buoys[k]) : { x: W * (k % 2 ? 0.95 : 0.05), y: H + 20 };
      rockets.push({ from: from, to: { x: s[0] * W, y: s[1] * H }, c: CANDY[k % 6], delay: 0.08 + k * 0.1, dur: 0.45, done: false });
    });
    SF.sfx('encore', 0.6, 0.5);
    SF.sfx('cheer', 0.45);
  }
  function blob(p, rad, col, a) {
    if (a <= 0.004 || rad <= 0.5) return;
    var f = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
    f.addColorStop(0, rgba(mix(col, WHITE, 0.75), a)); f.addColorStop(0.35, rgba(col, a * 0.5)); f.addColorStop(1, rgba(col, 0));
    g.fillStyle = f; g.beginPath(); g.arc(p.x, p.y, rad, 0, 6.283); g.fill();
  }
  function stroke(line, wd, col) {
    g.strokeStyle = col; g.lineWidth = wd; g.lineJoin = g.lineCap = 'round';
    g.beginPath(); line.forEach(function (p, k) { if (k) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke();
  }
  function glint(p, reach, a, rot) {
    if (a <= 0.004) return;
    g.strokeStyle = rgba(WHITE, a); g.lineWidth = Math.max(1.5, reach * 0.045); g.lineCap = 'round';
    for (var k = 0; k < 2; k++) {
      var dx = Math.cos(rot + k * Math.PI / 2) * reach, dy = Math.sin(rot + k * Math.PI / 2) * reach;
      g.beginPath(); g.moveTo(p.x - dx, p.y - dy); g.lineTo(p.x + dx, p.y + dy); g.stroke();
    }
  }
  function beam(from, angle, half, reach, a) {
    if (a <= 0.004) return;
    var f = g.createRadialGradient(from.x, from.y, 0, from.x, from.y, reach);
    f.addColorStop(0, rgba(CREAM, a)); f.addColorStop(0.45, rgba(HONEY, a * 0.45)); f.addColorStop(1, rgba(AMBER, 0));
    g.fillStyle = f; g.beginPath(); g.moveTo(from.x, from.y); g.arc(from.x, from.y, reach, angle - half, angle + half); g.closePath(); g.fill();
  }
  function rays(p, reach, col, a, rot, n) {
    if (a <= 0.004 || reach <= 1) return;
    g.fillStyle = rgba(col, a);
    for (var k = 0; k < n; k++) {
      var an = rot + k * 6.283 / n;
      g.beginPath(); g.moveTo(p.x, p.y);
      g.lineTo(p.x + Math.cos(an - 0.09) * reach, p.y + Math.sin(an - 0.09) * reach);
      g.lineTo(p.x + Math.cos(an + 0.09) * reach, p.y + Math.sin(an + 0.09) * reach);
      g.closePath(); g.fill();
    }
  }
  function bunting(age, out) {
    var a0 = { x: r.left + r.width * (lampLeft ? 0.015 : 0.985), y: r.top + r.height * 0.012 }, a1 = { x: r.left + r.width * (lampLeft ? 0.985 : 0.015), y: a0.y };
    var sag = r.height * 0.05;
    function point(k) { return { x: a0.x + (a1.x - a0.x) * k, y: a0.y + sag * 4 * k * (1 - k) + Math.sin(age * 4 + k * 9) * cs * 0.02 }; }
    var shown = easeOut(age / 0.5), line = [];
    for (var k = 0; k <= 24; k++) line.push(point(k / 24 * shown));
    stroke(line, Math.max(1.5, cs * 0.035), rgba(CREAM, 0.9 * out));
    for (var n = 0; n < 11; n++) {
      var kk = (n + 0.5) / 11, pop = backOut((age - 0.06 - kk * 0.42) / 0.26);
      if (kk > shown || pop <= 0) continue;
      var p = point(kk), half = cs * 0.2 * pop, drop = cs * 0.46 * pop, fl = Math.sin(age * 9 + n * 1.7) * cs * 0.07;
      g.fillStyle = rgba(CANDY[n % 6], out);
      g.beginPath(); g.moveTo(p.x - half, p.y); g.lineTo(p.x + half, p.y); g.lineTo(p.x + fl, p.y + drop); g.closePath(); g.fill();
    }
  }
  function frame(now) {
    var dt = Math.min(0.1, (now - before) / 1000) * SF.SPEED;
    before = now;
    t = (now - t0) / 1000 * SF.SPEED;
    r = sea.getBoundingClientRect(); cs = r.width / width * CELL;
    if (W !== innerWidth || H !== innerHeight) fit();
    var ended = endAt >= 0, flow = (t - SPLASH) / flowTime * total, boat = at(pts[last]), lamp = at(lampP), k, p;
    if (!ended) {
      if (!started) { started = true; splash(); }
      var due = igniteAt < 0 ? ripples * 0.13 : igniteAt + 0.1 + (ripples - 3) * 0.34;
      if ((igniteAt >= 0 || ripples < 3) && t >= due) { ripples++; rings.push({ x: boat.x, y: boat.y, c: AQUA, r: cs * (igniteAt < 0 ? 1.5 : 2.3), t: 0, life: 0.6, w: 3.5 }); }
      if (flow > 0 && igniteAt < 0) { foam += dt * 34; while (foam >= 1) { foam -= 1; sparkle(along(Math.min(flow, total)), 1, 46, CREAM); } }
      for (k = 0; k < last; k++) { if (reached[k] || flow < lengths[k]) continue; reached[k] = true; if (isVane[k]) strike(k); }
      if (igniteAt < 0 && flow >= total) ignite();
      if (igniteAt >= 0) { glitter += dt * 12; while (glitter >= 1) { glitter -= 1; sparks.push({ x: rnd(0, W), y: rnd(0, H * 0.85), vx: 0, vy: rnd(10, 30), t: 0, life: rnd(0.6, 1.1), c: mix(GOLD, WHITE, Math.random()), s: rnd(1.2, 2.4), drag: 0, g: 0 }); } }
    }
    // Teilchen
    sparks.forEach(function (s) { s.t += dt; s.vx *= Math.max(0, 1 - s.drag * dt); s.vy = s.vy * Math.max(0, 1 - s.drag * dt) + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; });
    sparks = sparks.filter(function (s) { return s.t < s.life; });
    rings.forEach(function (o) { o.t += dt; }); rings = rings.filter(function (o) { return o.t < o.life; });
    confetti.forEach(function (o) { o.t += dt; o.vx *= 1 - 1.6 * dt; o.vy = o.vy * (1 - 1.6 * dt) + 520 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt; });
    confetti = confetti.filter(function (o) { return o.t < o.life; });
    rockets.forEach(function (o) {
      if (o.done || igniteAt < 0) return;
      var q = (t - igniteAt - o.delay) / o.dur;
      if (q >= 1) {
        o.done = true; burstAt(o.to, o.c, 34);
        SF.sfx('encore', 0.25, 0.5 + Math.random() * 0.5);
      }
    });
    var out = ended ? 1 - clamp01((t - endAt) / FADE) : 1, lit = igniteAt >= 0, age = t - igniteAt;
    g.clearRect(0, 0, W, H);
    g.fillStyle = rgba([5, 15, 23], 0.52 * clamp01(t / 0.3) * out); g.fillRect(0, 0, W, H);
    if (out > 0) {
      if (lit) bunting(age, out);
      g.globalCompositeOperation = 'lighter';
      blob(boat, cs * (0.5 + 0.9 * easeOut(t / 0.3)), AQUA, 0.5 * (1 - clamp01(t / 0.45)) * out);
      if (flow > 0) {
        var dn = Math.min(flow, total), leg = 1;
        while (leg < last && lengths[leg] <= dn) leg++;
        var head = along(dn), line = pts.slice(0, leg).map(at);
        line.push(head);
        var beat = lit ? 1 + 0.18 * Math.sin(age * 14) : 1, shade = t * 2.2;
        var glow = lit ? mix(AMBER, mix(CANDY[Math.floor(shade) % 6], CANDY[(Math.floor(shade) + 1) % 6], shade % 1), 0.6) : AMBER;
        stroke(line, cs * 0.5 * beat, rgba(glow, 0.1 * out));
        stroke(line, cs * 0.24 * beat, rgba(glow, 0.24 * out));
        stroke(line, cs * 0.1, rgba(HONEY, 0.85 * out));
        stroke(line, cs * 0.038, rgba(CREAM, out));
        g.setLineDash([cs * 0.2, cs * 0.6]); g.lineDashOffset = -t * cs * 3.4;
        stroke(line, cs * 0.065, rgba(WHITE, 0.7 * out));
        g.setLineDash([]);
        if (!lit) { blob(head, cs * 0.85, GOLD, out); blob(head, cs * 0.32, WHITE, out); glint(head, cs * 0.8, 0.9 * out, t * 2.4); }
      }
      for (k = 1; k < last; k++) {
        if (!reached[k] || !isVane[k]) continue;
        p = at(pts[k]);
        var q = clamp01((t - hitAt[k]) / 0.45);
        blob(p, cs * 0.6, AMBER, (0.34 + 0.12 * Math.sin(t * 6 + k)) * out);
        blob(p, cs * (0.5 + 0.9 * easeOut(q)), GOLD, 0.9 * (1 - q) * out);
        glint(p, cs * 1.1 * (1 - q * 0.6), (1 - q) * out, Math.PI / 4);
      }
      if (lit) {
        var reach = Math.hypot(W, H);
        blob(lamp, reach * (0.45 + 0.55 * easeOut(age / 0.4)), HONEY, 0.7 * (1 - clamp01(age / 0.45)) * out);
        var turnA = (lampLeft ? 0 : Math.PI) + (lampLeft ? 1 : -1) * (-0.55 + age * 2.5), power = easeOut(age / 0.3) * out;
        [0, Math.PI].forEach(function (side) { beam(lamp, turnA + side, 0.2, reach * 1.05, 0.2 * power); beam(lamp, turnA + side, 0.085, reach * 1.05, 0.34 * power); });
        rays(lamp, cs * 1.9 * easeOut(age / 0.4), CREAM, 0.24 * out, -age * 0.9, 9);
        blob(lamp, cs * (0.95 + 0.12 * Math.sin(age * 9)), HONEY, out);
        blob(lamp, cs * 0.36, WHITE, out);
        glint(lamp, cs * 1.2, 0.8 * out, age * 0.8);
        rays(boat, cs * 3.2 * easeOut(age / 0.5), GOLD, 0.17 * out, age * 0.6, 14);
        blob(boat, cs * (1.25 + 0.14 * Math.sin(age * 8)), GOLD, 0.6 * out);
        glint(boat, cs * 1.5 * (1 - clamp01(age / 0.5) * 0.5), (1 - clamp01(age / 0.7)) * out, age);
        for (var j = 0; j < 3; j++) {
          var part = (age - 0.15 - j * 0.45) / 0.5;
          if (part <= 0 || part >= 1) continue;
          p = along(part * total);
          blob(p, cs * 0.55, WHITE, 0.9 * out); glint(p, cs * 0.5, 0.8 * out, t * 3);
        }
      }
      // Raketen auf dem Weg nach oben
      rockets.forEach(function (o) {
        if (o.done || !lit) return;
        var q = (t - igniteAt - o.delay) / o.dur;
        if (q <= 0) return;
        var e = easeOut(q), x = o.from.x + (o.to.x - o.from.x) * e, y = o.from.y + (o.to.y - o.from.y) * e;
        blob({ x: x, y: y }, 9, o.c, out);
      });
      g.globalCompositeOperation = 'source-over';
    }
    rings.forEach(function (o) {
      var q = o.t / o.life;
      g.strokeStyle = rgba(o.c, (1 - q) * 0.9); g.lineWidth = o.w * (1 - q * 0.6);
      g.beginPath(); g.arc(o.x, o.y, Math.max(0.1, o.r * easeOut(q)), 0, 6.283); g.stroke();
    });
    sparks.forEach(function (s) { g.fillStyle = rgba(s.c, 1 - s.t / s.life); g.beginPath(); g.arc(s.x, s.y, s.s * (1 - 0.5 * s.t / s.life), 0, 6.283); g.fill(); });
    confetti.forEach(function (o) {
      g.save(); g.translate(o.x, o.y); g.rotate(o.rot); g.scale(1, Math.abs(Math.cos(o.rot * 1.7)) + 0.15);
      g.fillStyle = rgba(o.c, 1 - clamp01((o.t - o.life + 0.4) / 0.4)); g.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); g.restore();
    });
    if (ended && (t > endAt + 4 || (out <= 0 && !sparks.length && !confetti.length))) { cv.remove(); return; }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  stopFinale = function () { cancelAnimationFrame(raf); clearTimeout(timer); cv.remove(); };
}
var stopFinale = null;

// --- Selbstspiel ohne Eingabe -------------------------------------------------------------
var IDLE_FIRST = SF.QA ? 700 : 5000, IDLE_NEXT = SF.QA ? 700 : 1000, IDLE_AGAIN = SF.QA ? 450 : 550;
function user() { autoMode = false; idle(); }
function idle(delay) {
  clearTimeout(idleT);
  idleT = setTimeout(autoStep, delay || IDLE_FIRST);
}
var lastAuto = -1;
function autoStep() {
  if (SF.paused() || SF.endShown()) { idle(IDLE_NEXT); return; }
  var next = IDLE_NEXT;
  if (!busy && !done) {
    var a = nextAction();
    if (a) {
      autoMode = true;
      if (a.launch) { launch(); lastAuto = -1; }
      else { turn(a.vane); movesHere++; var again = nextAction(); if (again && again.vane === a.vane) next = IDLE_AGAIN; lastAuto = a.vane; }
    }
  }
  idle(next);
}
// Spieler-Tipps zählen für die Bewertung des Levels
sea.addEventListener('click', function (e) { if (e.isTrusted && e.target.classList.contains('hit')) movesHere++; });

// --- Größe --------------------------------------------------------------------------------
var chart = $('chart'), side = $('side'), legend = $('legend'), head = $('head');
SF.onResize = function () {
  var land = document.documentElement.classList.contains('landscape'), g, st = $('stage').getBoundingClientRect();
  var room = st.height - (land ? 16 : 54); // Polster oben/unten (im Hochformat unten Platz für den JOCULUS-Schriftzug)
  $('mast').classList.add('off');
  legend.classList.remove('off');
  if (land) {
    if (legend.parentNode !== side) side.insertBefore(legend, launchBtn);
    if (head.parentNode !== side) side.insertBefore(head, side.firstChild);
    head.classList.add('on');
    g = Math.min((room - 18) * 52 / 65, st.width - Math.min(250, st.width * 0.36) - 60, 420);
  } else {
    if (legend.parentNode !== chart) chart.appendChild(legend);
    if (head.parentNode !== sailsEl) sailsEl.insertBefore(head, chart);
    head.classList.add('on');
    g = Math.min(st.width - 38, (room - 170) * 52 / 65, 400);
  }
  g = Math.max(120, Math.floor(g));
  root.setProperty('--g', g + 'px');
  if (!land) {
    // Nachmessen: alles außer dem Meer ist feste Höhe, das Meer bekommt den Rest. Wird es dabei deutlich kleiner
    // als die Breite erlaubt, entfällt die Legende.
    var fit = function () {
      var fixed = sailsEl.offsetHeight - sea.offsetHeight;
      g = Math.max(120, Math.floor(Math.min(st.width - 38, (room - fixed) * 52 / 65, 400)));
      root.setProperty('--g', g + 'px');
    };
    fit(); fit();
    if (g < (st.width - 38) * 0.86 || sailsEl.offsetHeight > room) { legend.classList.add('off'); fit(); }
    // Titelbild wie in der App statt der Kopfzeile, wenn im Hochformat Platz übrig ist
    var spare = room - sailsEl.offsetHeight + head.offsetHeight + 10 - 12;
    var mastOn = spare >= 96;
    $('mast').classList.toggle('off', !mastOn);
    head.classList.toggle('on', !mastOn);
    root.setProperty('--mast', Math.min(150, Math.floor(spare)) + 'px');
  } else {
    var overL = side.offsetHeight - room;
    if (overL > 0) legend.classList.add('off');
  }
  // Querformat: der JOCULUS-Schriftzug steht unter der rechten Spalte, damit die Karte die volle Höhe nutzen kann
  var brand = document.querySelector('.wm-brand');
  if (brand) {
    brand.style.left = '';
    if (land) {
      var sr = side.getBoundingClientRect();
      brand.style.left = Math.round(sr.left + sr.width / 2) + 'px';
      if (sr.bottom > brand.getBoundingClientRect().top - 6) legend.classList.add('off');
    }
  }
  if (!busy) showHint();
};
SF.onPause = function () { clearTimeout(idleT); };
SF.onResume = function () { idle(); };
SF.onReplay = function () {
  if (stopFinale) stopFinale();
  timers.forEach(clearTimeout); timers = [];
  totalTaps = 0; movesHere = 0; missed = false; autoMode = false;
  startLevel(0); refresh(); idle();
};

totalTaps = 0;
startLevel(0);
SF.onResize();
refresh();
requestAnimationFrame(function () { SF.ready(); });
idle();
window.__sfQA.state = function () { return { level: lvIdx + 1, dirs: dirs.slice(), taps: totalTaps, sailing: sailing, done: done, end: SF.endShown(), next: nextAction() }; };
})();
