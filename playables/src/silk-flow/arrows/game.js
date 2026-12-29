(function () {
'use strict';
/* SILK FLOW · Pfeilpfade als spielbare Anzeige.
   Regeln, Pfeilform, Flug an der eigenen Spur entlang, Fehlgriffe (roter Rückstoß, Blockierer leuchtet),
   Herzen mit Übungslevel und Schonfehler, Lichtsplitter-Zähler und das Finale (das Bild fliegt im Zeitraffer
   auseinander) folgen components/arrowpuzzle/arrow-puzzle.tsx und game/arrowpuzzle/{geometry,flightPath,
   finale,finaleFrame,generator,hitTest}.ts im Silk-Flow-Projekt.
   Gespielt werden Level 1 (Herz, 21 Pfeile) und Level 2 (Raute, 25 Pfeile), unverändert aus dem Generator
   (getPathLevelConfig + generateLevel, siehe levels.mts). Für die Anzeige: Nach einigen Pfeilen fliegt der Rest
   von selbst, das Finale ist etwas kürzer, und nach 6 s ohne Eingabe spielt die Anzeige selbst weiter. */
var SF = window.SF;

var TEXT = {
de: { title: 'Pfeilpfade', endTitle: '148 weitere Level warten!', level: 'Level %d', cleared: '{a} / {b} abgeräumt',
  shards: 'Lichtsplitter', gain: '+{n} Lichtsplitter', hearts: '{n} Herzen', board: 'Spielfeld: Tippe einen Pfeil mit freier Bahn an.',
  coach1: '<b>Freie Bahn?</b> Tippe auf den markierten Pfeil.',
  coach2: '<b>Nur freie Pfeile fliegen.</b> Die Bahn vor der Spitze muss frei sein.',
  coach3: '<b>Räum das Bild ab!</b> Immer den Pfeil, dessen Weg frei ist.',
  play: 'Tippe einen Pfeil mit <b>freier Bahn</b> an.',
  rest: '<b>Freie Bahn</b> – der Rest fliegt von selbst …',
  practice: 'Übungslevel: Fehler kosten hier kein Herz.',
  grace: 'Erster Fehler – der zählt nicht. Ab jetzt kostet jeder ein Herz.',
  blockedPill: 'Die markierten Pfeile blockieren diesen Weg. Räume sie zuerst ab.',
  repeat: 'Dieser Pfeil ist blockiert. Räume zuerst den Pfeil in seinem Weg ab.',
  noHearts: 'Keine Herzen mehr – gleich nochmal!',
  solved: 'Gelöst!', perfect: 'Perfekt – ohne Fehler', oneMistake: '1 Fehler', mistakes: '{n} Fehler', next: 'Nächstes Level' },
en: { title: 'Arrow Paths', endTitle: '148 more levels await!', level: 'Level %d', cleared: '{a} / {b} cleared',
  shards: 'light shards', gain: '+{n} light shards', hearts: '{n} hearts', board: 'Board: tap an arrow with a clear path.',
  coach1: '<b>Clear path?</b> Tap the highlighted arrow.',
  coach2: '<b>Only free arrows move.</b> The path ahead of the tip must be clear.',
  coach3: '<b>Clear the picture!</b> Always the arrow whose path is free.',
  play: 'Tap an arrow with a <b>clear path</b>.',
  rest: '<b>Clear paths</b> – the rest flies off by itself …',
  practice: 'Practice level: mistakes don’t cost a heart here.',
  grace: 'First mistake – it doesn’t count. From now on each one costs a heart.',
  blockedPill: 'The highlighted arrows block this path. Clear them first.',
  repeat: 'This arrow is blocked. Clear the arrow in its path first.',
  noHearts: 'Out of hearts – one more try!',
  solved: 'Solved!', perfect: 'Perfect – no mistakes', oneMistake: '1 mistake', mistakes: '{n} mistakes', next: 'Next level' },
es: { title: 'Senderos de flechas', endTitle: '¡Te esperan 148 niveles más!', level: 'Nivel %d', cleared: '{a} / {b} despejadas',
  shards: 'fragmentos de luz', gain: '+{n} fragmentos de luz', hearts: '{n} corazones', board: 'Tablero: toca una flecha con el camino libre.',
  coach1: '<b>¿Camino libre?</b> Toca la flecha marcada.',
  coach2: '<b>Solo vuelan las flechas libres.</b> El camino ante la punta debe estar libre.',
  coach3: '<b>¡Despeja la imagen!</b> Siempre la flecha con el camino libre.',
  play: 'Toca una flecha con el <b>camino libre</b>.',
  rest: '<b>Camino libre</b>: el resto sale volando solo…',
  practice: 'Nivel de práctica: aquí los errores no cuestan corazones.',
  grace: 'Primer error: no cuenta. A partir de ahora, cada uno cuesta un corazón.',
  blockedPill: 'Las flechas marcadas bloquean este camino. Despéjalas primero.',
  repeat: 'Esta flecha está bloqueada. Primero despeja la flecha que tiene en su camino.',
  noHearts: 'Sin corazones: ¡otra vez!',
  solved: '¡Resuelto!', perfect: 'Perfecto: sin errores', oneMistake: '1 error', mistakes: '{n} errores', next: 'Siguiente nivel' },
fr: { title: 'Chemins de flèches', endTitle: '148 autres niveaux t’attendent !', level: 'Niveau %d', cleared: '{a} / {b} dégagées',
  shards: 'éclats de lumière', gain: '+{n} éclats de lumière', hearts: '{n} cœurs', board: 'Plateau : touche une flèche dont la voie est libre.',
  coach1: '<b>Voie libre ?</b> Touche la flèche en surbrillance.',
  coach2: '<b>Seules les flèches libres partent.</b> La voie devant la pointe doit être libre.',
  coach3: '<b>Dégage l’image !</b> Toujours la flèche dont la voie est libre.',
  play: 'Touche une flèche dont la <b>voie est libre</b>.',
  rest: '<b>Voie libre</b> : le reste s’envole tout seul…',
  practice: 'Niveau d’entraînement : ici, les erreurs ne coûtent pas de cœur.',
  grace: 'Première erreur : elle ne compte pas. Désormais, chacune coûte un cœur.',
  blockedPill: 'Les flèches en surbrillance bloquent ce chemin. Dégage-les d’abord.',
  repeat: 'Cette flèche est bloquée. Dégage d’abord la flèche sur son chemin.',
  noHearts: 'Plus de cœurs – on recommence !',
  solved: 'Résolu !', perfect: 'Parfait – sans erreur', oneMistake: '1 erreur', mistakes: '{n} erreurs', next: 'Niveau suivant' },
it: { title: 'Sentieri di frecce', endTitle: 'Ti aspettano altri 148 livelli!', level: 'Livello %d', cleared: '{a} / {b} liberate',
  shards: 'schegge di luce', gain: '+{n} schegge di luce', hearts: '{n} cuori', board: 'Tabellone: tocca una freccia con la via libera.',
  coach1: '<b>Via libera?</b> Tocca la freccia evidenziata.',
  coach2: '<b>Volano solo le frecce libere.</b> La via davanti alla punta dev’essere libera.',
  coach3: '<b>Libera l’immagine!</b> Sempre la freccia con la via libera.',
  play: 'Tocca una freccia con la <b>via libera</b>.',
  rest: '<b>Via libera</b>: il resto vola via da solo…',
  practice: 'Livello di prova: qui gli errori non costano cuori.',
  grace: 'Primo errore: non conta. D’ora in poi ognuno costa un cuore.',
  blockedPill: 'Le frecce evidenziate bloccano questo percorso. Liberale prima.',
  repeat: 'Questa freccia è bloccata. Prima libera la freccia sul suo percorso.',
  noHearts: 'Cuori finiti: si riprova!',
  solved: 'Risolto!', perfect: 'Perfetto: nessun errore', oneMistake: '1 errore', mistakes: '{n} errori', next: 'Livello successivo' },
nl: { title: 'Pijlpaden', endTitle: 'Nog 148 levels wachten op je!', level: 'Level %d', cleared: '{a} / {b} opgeruimd',
  shards: 'lichtscherven', gain: '+{n} lichtscherven', hearts: '{n} harten', board: 'Speelveld: tik op een pijl met een vrije baan.',
  coach1: '<b>Vrije baan?</b> Tik op de gemarkeerde pijl.',
  coach2: '<b>Alleen vrije pijlen bewegen.</b> De baan voor de punt moet vrij zijn.',
  coach3: '<b>Ruim de tekening op!</b> Steeds de pijl met een vrije baan.',
  play: 'Tik op een pijl met een <b>vrije baan</b>.',
  rest: '<b>Vrije baan</b> – de rest vliegt vanzelf weg …',
  practice: 'Oefenlevel: fouten kosten hier geen hart.',
  grace: 'Eerste fout – die telt niet. Vanaf nu kost elke fout een hart.',
  blockedPill: 'De gemarkeerde pijlen blokkeren deze baan. Haal ze eerst weg.',
  repeat: 'Deze pijl zit vast. Haal eerst de pijl in zijn baan weg.',
  noHearts: 'Geen harten meer – nog een keer!',
  solved: 'Opgelost!', perfect: 'Perfect – zonder fouten', oneMistake: '1 fout', mistakes: '{n} fouten', next: 'Volgend level' },
pt: { title: 'Caminhos de setas', endTitle: 'Mais 148 níveis esperam por você!', level: 'Nível %d', cleared: '{a} / {b} liberadas',
  shards: 'fragmentos de luz', gain: '+{n} fragmentos de luz', hearts: '{n} corações', board: 'Tabuleiro: toque em uma seta com o caminho livre.',
  coach1: '<b>Caminho livre?</b> Toque na seta destacada.',
  coach2: '<b>Só voam as setas livres.</b> O caminho à frente da ponta deve estar livre.',
  coach3: '<b>Limpe a imagem!</b> Sempre a seta com o caminho livre.',
  play: 'Toque em uma seta com o <b>caminho livre</b>.',
  rest: '<b>Caminho livre</b>: o resto sai voando sozinho…',
  practice: 'Nível de treino: aqui os erros não custam corações.',
  grace: 'Primeiro erro: não conta. A partir de agora, cada um custa um coração.',
  blockedPill: 'As setas destacadas bloqueiam este caminho. Tire-as primeiro.',
  repeat: 'Esta seta está bloqueada. Primeiro tire a seta do caminho dela.',
  noHearts: 'Sem corações – mais uma vez!',
  solved: 'Resolvido!', perfect: 'Perfeito – sem erros', oneMistake: '1 erro', mistakes: '{n} erros', next: 'Próximo nível' }
};
var L = SF.texts(TEXT);
function tx(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }

// Level 1 und 2 von Pfeilpfade, so wie generateLevel(getPathLevelConfig(n)) sie liefert.
// Je Pfeil: [Richtung (0 = oben, im Uhrzeigersinn), Zeile, Spalte, … vom Ende zur Spitze]; sol = gültige Reihenfolge.
var LEVELS = [
  { n: 1, rows: 11, cols: 11, hearts: 3, rest: 6,
    a: [[4,6,5,7,5,8,5,9,5,10,5],[4,7,6,8,6,9,6],[4,9,4,8,3,7,2,8,2],[3,5,1,6,2,7,3,8,4],[0,6,1,5,0,4,0,3,0,2,0],[3,5,2,6,3,7,4],[6,6,7,6,8,7,8,8,8,8,7],[7,7,7,6,6,5,5,4,4],[4,4,3,5,3,5,4,6,4],[4,1,2,1,1,2,1,3,1,4,1],[4,2,4,2,3,2,2,3,2,4,2],[6,3,7,3,6,3,5,3,4,3,3],[2,4,5,4,6,4,7,4,8],[2,5,6,5,7,5,8,5,9],[7,6,9,5,10,4,9],[0,4,10,3,10,2,10],[7,1,3,0,2],[7,1,6,1,5,2,5,1,4,0,3],[2,2,6,2,7,2,8,2,9],[2,3,8,3,9],[7,0,7,1,7,1,8,1,9,0,8]],
    sol: [1,20,17,16,4,2,0,15,19,18,3,14,13,12,5,8,9,10,11,7,6] },
  { n: 2, rows: 13, cols: 13, hearts: 3, rest: 6,
    a: [[0,1,6,0,6],[3,9,3,10,4,11,5,12,6],[2,6,10,6,11,6,12],[2,5,9,5,10,5,11],[1,8,10,7,11],[2,4,7,4,8,4,9,4,10],[7,3,8,3,9,2,8],[2,7,7,7,8,7,9,7,10],[2,6,8,6,9],[2,5,7,5,8],[6,6,7,6,6,6,5],[6,6,3,6,2,6,1,6,0],[7,8,3,7,2,8,2,7,1],[6,5,4,5,3,5,2,5,1],[6,3,4,4,4,4,3,4,2],[5,2,5,1,5,2,4,3,3],[6,7,6,7,5,7,4,7,3],[5,4,6,5,6,5,5,6,4],[2,4,5,3,5,3,6],[4,2,6,1,7,2,7,3,7],[2,8,4,9,4,9,5,9,6],[2,8,5,8,6,8,7,8,8],[6,10,7,10,6,10,5],[6,9,9,10,8,11,7,11,6],[1,9,7,9,8,8,9]],
    sol: [5,14,0,13,3,11,2,12,1,4,22,23,16,7,17,24,8,21,15,20,9,10,19,6,18] }
];
var DIRS = [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1]];

// --- Maße und Zeiten wie im Spiel --------------------------------------------------------
var OV = 20;
var INK = '#214a35', ACCENT = '#af4d17', INK_FREE = '#126c79', WRONG = '#a73241', LIGHT = '#e09a26';
var SHAFT_WIDTH = 0.115, TAIL_OVERHANG = 0.4, TIP_OVERHANG = 0.5, HEAD_LENGTH = 0.45, HEAD_HALF_WIDTH = 0.27, CORNER_RADIUS = 0.42;
var ENERGY_PER_ARROW = 3, WINDUP = 0.14, PULL_CELLS = 0.14, SPARK_MS = 420, EDGE_MS = 440, LAUNCH_FX_MS = 600, MOTE_MS = 560, GAIN_MS = 1150;
var TOUCH_RADIUS = 18, RECENT_CLEAR_MS = 650, WRONG_FLASH_MS = 420, REPEAT_MISTAKE_MS = 1200, COLLISION_VISIBLE_MS = 1700;
var BUMP = [[0, 0], [140, 1], [300, -0.25], [440, 0.12], [600, 0]];
var FLIGHT_SPEED = 0.42, FLIGHT_MIN_MS = 380, FLIGHT_MAX_MS = 1100, TRAIL_PARTICLES = 7;
var FINALE_LEAD_MS = 250, FINALE_WAIT_FLIGHT_MS = 600, FINALE_FADE_IN_MS = 300, FINALE_PER_ARROW_MS = 100, FINALE_MIN_MS = 1200, FINALE_MAX_MS = 3800;
var FINALE_ACCEL = 0.7, TURBO_MIN_MS = 260, TURBO_MAX_MS = 460, TURBO_FACTOR = 0.5, FINALE_SKIP_HOLD_MS = 250, FINALE_SKIP_GUARD_MS = 600;
var FINALE_TONE_EVERY_MS = 70, FINALE_TAIL_MS = 40;
// Anzeige: das Finale straffer als im Spiel (dort Warten bis 1100 ms, Halten 900 ms, Fenster voll, Nachhalten 900 ms).
var FINALE_HOLD_MS = 600, FINALE_END_HOLD_MS = 500, FINALE_WINDOW_SCALE = 0.6;
// Anzeige: Hinweis nach 3 s, Selbstspiel nach 6 s ohne Eingabe; der Rest fliegt nur nach einer Spielpause.
var HINT_MS = 3000, IDLE_MS = SF.QA ? 250 : 6000, AUTO_EVERY_MS = 750, AUTO_PRESS_MS = 400, REST_AFTER_MS = 22000, REST_STEP_MS = 90;
var CARD_MS = 1600, TOAST_MS = 3600;

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
function easeInOut(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
function f2(n) { return n.toFixed(2); }
function trailInk(id) { return id % 2 === 0 ? INK : ACCENT; }

// --- DOM ------------------------------------------------------------------------------------
var $ = SF.$;
var ap = $('ap'), side = $('apSide'), frame = $('apFrame'), view = $('apView'), svg = $('apBoard');
var elLevel = $('apLevel'), elCount = $('apCount'), elEnergy = $('apEnergy'), elEnergyNum = $('apEnergyNum'), elHearts = $('apHearts');
var elBar = $('apBar'), elToast = $('apToast'), elCard = $('apCard'), hand = $('hand');
svg.innerHTML = '<g id="apG"><g id="apUnder"></g><g id="apLaunch"></g><g id="apArrows"></g><g id="apOver"></g></g><g id="apFly"></g><g id="apFin"></g>';
var gBase = $('apG'), gUnder = $('apUnder'), gLaunch = $('apLaunch'), gArrows = $('apArrows'), gOver = $('apOver'), gFly = $('apFly'), gFin = $('apFin');
svg.setAttribute('aria-label', L.board);
$('apNext').textContent = L.next;

// --- Zustand --------------------------------------------------------------------------------
var now = 0, lastReal = 0, timers = [];
var lvl = 0, def = null, rows = 0, cols = 0, arrows = [], total = 0, owners = null;
var removed = {}, cleared = 0, order = [], recentClear = {};
var phase = 'play', hearts = 3, mistakes = 0, graceUsed = false, combo = 0, coach = 1, levelStart = 0;
var wrong = null, collision = null, lastMistake = null, flying = [], fin = null, keySeq = 0;
var energy = 0, gain = null, taps = 0, toastUntil = 0, cardShown = false;
var lastInput = 0, autoMode = SF.QA, autoPending = null, nextAuto = 0, demoDone = false, mistakeSeen = false, handShown = false;
var cs = 20, boardW = 220, boardH = 220, svgLeft = 0, svgTop = 0, geo = [];

function later(fn, ms) { timers.push({ at: now + ms, fn: fn }); }

// --- Regeln (generator.ts): frei ist ein Pfeil, wenn der Streifen vor seiner Spitze leer ist --
function parse(d) {
  return d.a.map(function (f, i) {
    var cells = [];
    for (var k = 1; k < f.length; k += 2) cells.push({ r: f[k], c: f[k + 1] });
    return { id: i, dr: DIRS[f[0]][0], dc: DIRS[f[0]][1], cells: cells };
  });
}
function head(a) { return a.cells[a.cells.length - 1]; }
function diagKey(r1, c1, r2, c2) { return Math.min(r1, r2) * cols + Math.min(c1, c2); }
function boardMaps() {
  var grid = new Int32Array(rows * cols).fill(-1), diag = {};
  arrows.forEach(function (a) {
    if (removed[a.id]) return;
    a.cells.forEach(function (c, i) {
      grid[c.r * cols + c.c] = a.id;
      if (i > 0) { var p = a.cells[i - 1]; if (p.r !== c.r && p.c !== c.c) diag[diagKey(p.r, p.c, c.r, c.c)] = a.id; }
    });
  });
  return { grid: grid, diag: diag };
}
/** Erster Kontakt auf der Bahn (firstArrowCollision), sonst null. */
function firstHit(a, maps) {
  maps = maps || boardMaps();
  var h = head(a), dr = a.dr, dc = a.dc, slant = dr !== 0 && dc !== 0;
  for (var r = h.r + dr, c = h.c + dc; r >= 0 && r < rows && c >= 0 && c < cols; r += dr, c += dc) {
    if (slant) {
      var x = maps.diag[diagKey(r - dr, c - dc, r, c)];
      if (x !== undefined && x !== a.id) return { blockerId: x, from: h, at: { r: r - dr / 2, c: c - dc / 2 } };
    }
    var o = maps.grid[r * cols + c];
    if (o !== -1 && o !== a.id) return { blockerId: o, from: h, at: { r: r, c: c } };
  }
  return null;
}
var freeCache = null;
function freeList() {
  if (freeCache) return freeCache;
  var maps = boardMaps(), out = [];
  arrows.forEach(function (a) { if (!removed[a.id] && !firstHit(a, maps)) out.push(a.id); });
  freeCache = out;
  return out;
}

// --- Form (geometry.ts, flightPath.ts) ------------------------------------------------------
function dirVec(a) { var l = Math.hypot(a.dc, a.dr) || 1; return { x: a.dc / l, y: a.dr / l }; }
function unit(p, q) { var dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l }; }
function roundedPath(xs, ys, radius) {
  var n = xs.length;
  if (n < 2) return '';
  var d = 'M' + f2(xs[0]) + ',' + f2(ys[0]);
  for (var i = 1; i < n - 1; i++) {
    var inX = xs[i] - xs[i - 1], inY = ys[i] - ys[i - 1], inLen = Math.hypot(inX, inY) || 1;
    inX /= inLen; inY /= inLen;
    var outX = xs[i + 1] - xs[i], outY = ys[i + 1] - ys[i], outLen = Math.hypot(outX, outY) || 1;
    outX /= outLen; outY /= outLen;
    if (Math.abs(inX - outX) < 1e-6 && Math.abs(inY - outY) < 1e-6) continue;
    var back = Math.min(radius, inLen / 2), fwd = Math.min(radius, outLen / 2);
    d += 'L' + f2(xs[i] - inX * back) + ',' + f2(ys[i] - inY * back) + 'Q' + f2(xs[i]) + ',' + f2(ys[i]) + ' ' + f2(xs[i] + outX * fwd) + ',' + f2(ys[i] + outY * fwd);
  }
  return d + 'L' + f2(xs[n - 1]) + ',' + f2(ys[n - 1]);
}
function geometry(a, size) {
  var centers = a.cells.map(function (c) { return { x: c.c * size + size / 2, y: c.r * size + size / 2 }; });
  var v = dirVec(a), perp = { x: -v.y, y: v.x };
  var sd = centers.length > 1 ? unit(centers[0], centers[1]) : v;
  var tail = { x: centers[0].x - sd.x * size * TAIL_OVERHANG, y: centers[0].y - sd.y * size * TAIL_OVERHANG };
  var hc = centers[centers.length - 1];
  var tip = { x: hc.x + v.x * size * TIP_OVERHANG, y: hc.y + v.y * size * TIP_OVERHANG };
  var base = { x: tip.x - v.x * size * HEAD_LENGTH, y: tip.y - v.y * size * HEAD_LENGTH };
  var pts = [tail].concat(centers.slice(0, -1), [base]);
  var half = size * HEAD_HALF_WIDTH;
  var mid = centers[Math.floor((centers.length - 1) / 2)];
  return {
    shaft: roundedPath(pts.map(function (p) { return p.x; }), pts.map(function (p) { return p.y; }), size * CORNER_RADIUS),
    head: f2(tip.x) + ',' + f2(tip.y) + ' ' + f2(base.x + perp.x * half) + ',' + f2(base.y + perp.y * half) + ' ' + f2(base.x - perp.x * half) + ',' + f2(base.y - perp.y * half),
    sw: Math.max(1, size * SHAFT_WIDTH), mid: mid, tail: centers[0]
  };
}
function buildTrack(a) {
  var centers = a.cells.map(function (c) { return { x: c.c * cs + cs / 2 + OV, y: c.r * cs + cs / 2 + OV }; });
  var v = dirVec(a), last = centers[centers.length - 1];
  var runOut = Math.hypot(boardW, boardH) + a.cells.length * cs + cs * 2;
  var ext = centers.concat([{ x: last.x + v.x * runOut, y: last.y + v.y * runOut }]);
  var points = [], arcs = [], len = 0;
  for (var i = 0; i < ext.length; i++) {
    if (i > 0) len += Math.hypot(ext[i].x - ext[i - 1].x, ext[i].y - ext[i - 1].y);
    points.push(ext[i].x, ext[i].y); arcs.push(len);
  }
  var cellArcs = arcs.slice(0, centers.length);
  var tipArc = cellArcs[cellArcs.length - 1] + cs * TIP_OVERHANG, tailArc = -cs * TAIL_OVERHANG;
  var tip = { x: last.x + v.x * cs * TIP_OVERHANG, y: last.y + v.y * cs * TIP_OVERHANG }, e = [];
  if (v.x > 0) e.push((OV + boardW - tip.x) / v.x);
  if (v.x < 0) e.push((tip.x - OV) / -v.x);
  if (v.y > 0) e.push((OV + boardH - tip.y) / v.y);
  if (v.y < 0) e.push((tip.y - OV) / -v.y);
  var toEdge = e.length ? Math.min.apply(null, e) : 0;
  return { points: points, arcs: arcs, tailArc: tailArc, cellArcs: cellArcs, tipArc: tipArc,
    exitDistance: Math.min(runOut, Math.max(0, toEdge) + (tipArc - tailArc) + cs) };
}
function samplePoint(points, arcs, s) {
  var n = arcs.length, dx, dy, l;
  if (s <= 0) { dx = points[2] - points[0]; dy = points[3] - points[1]; l = Math.hypot(dx, dy) || 1; return { x: points[0] + dx / l * s, y: points[1] + dy / l * s }; }
  var end = arcs[n - 1];
  if (s >= end) {
    dx = points[(n - 1) * 2] - points[(n - 2) * 2]; dy = points[(n - 1) * 2 + 1] - points[(n - 2) * 2 + 1]; l = Math.hypot(dx, dy) || 1;
    return { x: points[(n - 1) * 2] + dx / l * (s - end), y: points[(n - 1) * 2 + 1] + dy / l * (s - end) };
  }
  var lo = 0, hi = n - 1;
  while (hi - lo > 1) { var m = (lo + hi) >> 1; if (arcs[m] <= s) lo = m; else hi = m; }
  var t = (s - arcs[lo]) / (arcs[hi] - arcs[lo] || 1);
  return { x: points[lo * 2] + (points[hi * 2] - points[lo * 2]) * t, y: points[lo * 2 + 1] + (points[hi * 2 + 1] - points[lo * 2 + 1]) * t };
}
function flightShaftPath(tr, s) {
  var xs = [], ys = [], p = samplePoint(tr.points, tr.arcs, tr.tailArc + s);
  xs.push(p.x); ys.push(p.y);
  for (var i = 0; i < tr.cellArcs.length - 1; i++) { p = samplePoint(tr.points, tr.arcs, tr.cellArcs[i] + s); xs.push(p.x); ys.push(p.y); }
  p = samplePoint(tr.points, tr.arcs, tr.tipArc + s - cs * HEAD_LENGTH); xs.push(p.x); ys.push(p.y);
  return roundedPath(xs, ys, cs * CORNER_RADIUS);
}
function flightHeadPath(tr, s) {
  var tip = samplePoint(tr.points, tr.arcs, tr.tipArc + s), base = samplePoint(tr.points, tr.arcs, tr.tipArc + s - cs * HEAD_LENGTH);
  var dx = tip.x - base.x, dy = tip.y - base.y, l = Math.hypot(dx, dy) || 1;
  var px = -(dy / l) * cs * HEAD_HALF_WIDTH, py = (dx / l) * cs * HEAD_HALF_WIDTH;
  return 'M' + f2(tip.x) + ',' + f2(tip.y) + 'L' + f2(base.x + px) + ',' + f2(base.y + py) + 'L' + f2(base.x - px) + ',' + f2(base.y - py) + 'Z';
}
function sparkPath(x, y, size, angle) {
  var c = Math.cos(angle), s = Math.sin(angle);
  function at(u, v) { return (x + u * c - v * s).toFixed(1) + ',' + (y + u * s + v * c).toFixed(1); }
  var r = size, q = size * 0.28;
  return 'M' + at(r, 0) + 'L' + at(q, q) + 'L' + at(0, r) + 'L' + at(-q, q) + 'L' + at(-r, 0) + 'L' + at(-q, -q) + 'L' + at(0, -r) + 'L' + at(q, -q) + 'Z';
}
function trailParticlePath(tr, index, age, size) {
  var drop = ((index + 0.5) / TRAIL_PARTICLES) * 0.8;
  var arc = tr.tailArc + drop * tr.exitDistance;
  var base = samplePoint(tr.points, tr.arcs, arc), ahead = samplePoint(tr.points, tr.arcs, arc + size * 0.3);
  var dx = ahead.x - base.x, dy = ahead.y - base.y, l = Math.hypot(dx, dy) || 1, sideSign = index % 2 === 0 ? 1 : -1;
  var drift = size * (0.15 + 0.45 * age) * sideSign;
  var x = base.x + (-dy / l) * drift, y = base.y + (dx / l) * drift + size * 0.3 * age * age;
  return sparkPath(x, y, size * (0.2 + 0.05 * (index % 3)), Math.atan2(dy, dx) + index * 1.3 + age * 2.2 * sideSign);
}
function flightDurationMs(exit) { return Math.min(FLIGHT_MAX_MS, Math.max(FLIGHT_MIN_MS, exit / FLIGHT_SPEED)); }
function flightFade(travel) { return 1 - Math.max(0, travel - 0.82) / 0.18; }
/** Kurzes Zurückziehen, dann ein Start, der bis zum Rand schneller wird. */
function flightArc(p, exit, pull) {
  if (p < WINDUP) { var q = 1 - p / WINDUP; return -pull * (1 - q * q); }
  var u = (p - WINDUP) / (1 - WINDUP);
  return -pull + ((exit + pull) * (u * u * (3 - u))) / 2;
}
function flightProgressAt(dist, exit, pull) {
  var lo = WINDUP, hi = 1;
  for (var i = 0; i < 22; i++) { var mid = (lo + hi) / 2; if (flightArc(mid, exit, pull) < dist) lo = mid; else hi = mid; }
  return hi;
}
function bumpAt(ms) {
  if (ms <= 0 || ms >= 600) return 0;
  for (var i = 1; i < BUMP.length; i++) {
    if (ms <= BUMP[i][0]) return BUMP[i - 1][1] + (BUMP[i][1] - BUMP[i - 1][1]) * easeInOut((ms - BUMP[i - 1][0]) / (BUMP[i][0] - BUMP[i - 1][0]));
  }
  return 0;
}

// --- Klang (components/arrowpuzzle/sfx.ts: Whoosh aus dem Mischbeutel, Glocken fürs Finale) --
var bag = [], lastWhoosh = '';
function whoosh() {
  if (!bag.length) {
    bag = ['whoosh1', 'whoosh2', 'whoosh3'].sort(function () { return Math.random() - 0.5; });
    if (bag[0] === lastWhoosh) bag.push(bag.shift());
  }
  lastWhoosh = bag.shift();
  SF.sfx(lastWhoosh, 0.6);
}

// --- Anzeige oben ---------------------------------------------------------------------------
function hud() {
  elLevel.textContent = SF.fmt(L.level, def.n);
  elCount.textContent = tx(L.cleared, { a: cleared, b: total });
  elEnergyNum.lastChild.textContent = energy;
  elEnergy.setAttribute('aria-label', energy + ' ' + L.shards);
  elHearts.lastChild.textContent = hearts;
  elHearts.setAttribute('aria-label', tx(L.hearts, { n: hearts }));
  elBar.style.width = (cleared / total * 100) + '%';
}
function restart(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function collect() {
  energy += ENERGY_PER_ARROW;
  var t0 = performance.now();
  var amount = (gain && t0 < gain.until ? gain.amount : 0) + ENERGY_PER_ARROW;
  if (gain && gain.el.parentNode) gain.el.parentNode.removeChild(gain.el);
  var el = document.createElement('span');
  el.className = 'ap-gain'; el.setAttribute('aria-hidden', 'true');
  el.textContent = tx(L.gain, { n: amount });
  elEnergy.appendChild(el);
  gain = { amount: amount, until: t0 + GAIN_MS, el: el };
  setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, GAIN_MS);
  restart(elEnergyNum, 'ap-pop');
  hud();
}
/** Ein Lichtsplitter steigt vom Brettrand zum Zähler (sx, sy in SVG-Punkten). */
function sendMote(sx, sy) {
  var sr = svg.getBoundingClientRect(), fr = frame.getBoundingClientRect(), ch = elEnergy.getBoundingClientRect();
  if (!sr.width) { collect(); return; }
  var x = clamp(sr.left + sx, fr.left + 10, fr.right - 10), y = clamp(sr.top + sy, fr.top + 10, fr.bottom - 10);
  var wrap = document.createElement('span');
  wrap.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < 3; i++) {
    var m = document.createElement('span');
    m.className = 'ap-mote';
    m.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--dx:' + (ch.left + ch.width / 2 - x) + 'px;--dy:' + (ch.top + ch.height / 2 - y) + 'px;--lag:' + (i * 55) + 'ms;--size:' + (12 - i * 3.5) + 'px';
    m.innerHTML = '<i></i>';
    wrap.appendChild(m);
  }
  document.body.appendChild(wrap);
  setTimeout(collect, MOTE_MS);
  setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, MOTE_MS + 300);
}
function toast(text, ms) {
  elToast.textContent = text;
  elToast.classList.add('on');
  toastUntil = now + (ms || TOAST_MS);
}
function toastOff() { elToast.classList.remove('on'); toastUntil = 0; }
function coachHint() {
  if (phase === 'rest') { SF.hint(L.rest); return; }
  if (phase !== 'play') return;
  SF.hint(lvl === 0 ? L['coach' + coach] : L.play);
}

// --- Brett aufbauen -------------------------------------------------------------------------
function startLevel(i) {
  timers = [];
  lvl = i; def = LEVELS[i]; rows = def.rows; cols = def.cols; arrows = parse(def); total = arrows.length;
  owners = new Int32Array(rows * cols).fill(-1);
  arrows.forEach(function (a) { a.cells.forEach(function (c) { owners[c.r * cols + c.c] = a.id; }); });
  freeCache = null; removed = {}; cleared = 0; order = []; recentClear = {};
  phase = 'play'; hearts = def.hearts; mistakes = 0; graceUsed = false; combo = 0; coach = 1; levelStart = now;
  wrong = null; collision = null; lastMistake = null; flying = []; fin = null; autoPending = null; demoDone = false; mistakeSeen = false;
  gLaunch.innerHTML = ''; gFin.innerHTML = ''; gFly.innerHTML = '';
  cardShown = false; elCard.classList.remove('on'); elCard.setAttribute('aria-hidden', 'true');
  toastOff();
  // Wer selbst spielt, bekommt auf dem neuen Brett wieder volle 6 s; wer zusieht, sieht gleich weiter zu.
  if (!autoMode) lastInput = now;
  nextAuto = now + (SF.QA ? 300 : 1200);
  layout();
  hud();
  coachHint();
  restart(view, 'ap-in');
}
function layout() {
  var land = innerWidth > innerHeight * 1.15;
  document.documentElement.classList.toggle('landscape', land);
  if (!def) return;
  hand._id = -1;
  var fw = frame.clientWidth, fh = frame.clientHeight, reserve = land ? 0 : 16;
  cs = Math.max(4, Math.min(46, (fw - 2 * OV) / cols, (fh - reserve - 2 * OV) / rows));
  boardW = cols * cs; boardH = rows * cs;
  svgLeft = (fw - boardW - 2 * OV) / 2;
  svgTop = reserve + (fh - reserve - boardH - 2 * OV) / 2;
  svg.setAttribute('width', boardW + 2 * OV); svg.setAttribute('height', boardH + 2 * OV);
  svg.style.left = svgLeft + 'px'; svg.style.top = svgTop + 'px';
  gBase.setAttribute('transform', 'translate(' + OV + ' ' + OV + ')');
  geo = arrows.map(function (a) { return geometry(a, cs); });
  gArrows.innerHTML = geo.map(function (g, id) {
    return '<g><path d="' + g.shaft + '" stroke-width="' + f2(g.sw) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polygon points="' + g.head + '"/></g>';
  }).join('');
  arrows.forEach(function (a) { a.el = gArrows.children[a.id]; a.color = ''; a.hidden = null; });
  flying = [];
  if (fin) fin.model = finaleModel(fin.ordered);
  placeBrand();
}
SF.onResize = layout;
/** Das JOCULUS-Leuchtschild: hochkant über dem Brett, quer unten in der Seitenspalte. */
function placeBrand() {
  var n = document.querySelector('.wm-neon');
  if (!n) return;
  var land = document.documentElement.classList.contains('landscape');
  var r = (land ? side : frame).getBoundingClientRect();
  n.style.bottom = 'auto';
  n.style.left = (r.left + r.width / 2) + 'px';
  n.style.top = (land ? r.bottom - 26 : r.top + Math.max(15, (svgTop + OV) / 2 + 1)) + 'px';
}

// --- Züge -----------------------------------------------------------------------------------
function release(id, kind) {
  var a = arrows[id];
  freeCache = null; removed[id] = true; cleared++; order.push(id); recentClear[id] = now;
  var track = buildTrack(a), exit = track.exitDistance;
  var duration = Math.round(flightDurationMs(exit)), pull = cs * PULL_CELLS;
  var at = function (dist) { return flightProgressAt(dist, exit, pull) * duration; };
  var births = [];
  for (var i = 0; i < TRAIL_PARTICLES; i++) births.push(at(((i + 0.5) / TRAIL_PARTICLES) * 0.8 * exit));
  var toEdge = Math.max(0, exit - (track.tipArc - track.tailArc) - cs), edgeAt = at(toEdge);
  var edge = samplePoint(track.points, track.arcs, track.tipArc + toEdge);
  flying.push({ arrow: a, start: now, duration: duration, track: track, pull: pull, births: births, edgeAt: edgeAt, ex: edge.x, ey: edge.y,
    end: Math.max(duration, births[births.length - 1] + SPARK_MS, edgeAt + EDGE_MS) });
  // Der Platz, den der Pfeil verlässt, glüht kurz, am Ende pufft ein Ring.
  var g = geo[id], fx = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  fx.setAttribute('class', 'ap-launch'); fx.style.setProperty('--w', g.sw + 'px');
  fx.innerHTML = '<path d="' + g.shaft + '"/><polygon points="' + g.head + '"/><circle cx="' + f2(g.tail.x) + '" cy="' + f2(g.tail.y) + '" r="' + f2(Math.max(7, cs * 0.36)) + '"/>';
  gLaunch.appendChild(fx);
  setTimeout(function () { if (fx.parentNode) fx.parentNode.removeChild(fx); }, LAUNCH_FX_MS);
  later(function () { sendMote(edge.x, edge.y); }, edgeAt);
  collision = null; wrong = null; lastMistake = null;
  whoosh();
  if (kind === 'tap') {
    var next = combo + 1;
    if (Math.floor(next / 5) > Math.floor(combo / 5)) {
      SF.sfx('combo' + Math.min(3, Math.floor(next / 5)), 0.6);
      // Eine Serie sauberer Züge wird oben gelobt (nicht beim letzten Pfeil: dort übernimmt das Finale).
      if (cleared < total) SF.praise(Math.min(5, 1 + Math.floor(next / 5)), 0, true);
    }
    combo = next;
    if (lvl === 0 && coach === 1) coach = 2;
  }
  hud();
  if (cleared === total) win();
  else if (kind === 'tap' && phase === 'play' && cleared >= def.rest && autoMode) later(function () { if (autoMode) startRest(); }, 380);
  coachHint();
}
function blocked(id) {
  wrong = { id: id, until: now + WRONG_FLASH_MS };
  var hit = firstHit(arrows[id]);
  collision = hit ? { arrowId: id, blockerId: hit.blockerId, from: hit.from, at: hit.at, start: now } : null;
  var repeat = lastMistake && lastMistake.id === id && now - lastMistake.at < REPEAT_MISTAKE_MS;
  lastMistake = { id: id, at: now };
  if (repeat) { toast(L.repeat); return; }
  combo = 0; mistakeSeen = true;
  if (lvl === 0 && coach === 2) coach = 3;
  SF.sfx('blocked', 0.75);
  coachHint();
  if (lvl === 0) { toast(L.practice); return; }
  if (!graceUsed) { graceUsed = true; toast(L.grace); return; }
  mistakes++; hearts--;
  restart(elHearts, 'ap-hit');
  hud();
  if (hearts <= 0) {
    phase = 'failed'; autoPending = null; SF.handOff();
    SF.sfx('failed', 0.7);
    toast(L.noHearts, 1800);
    later(function () { startLevel(lvl); }, 1700);
    return;
  }
  toast(L.blockedPill, COLLISION_VISIBLE_MS);
}
function startRest() {
  if (phase !== 'play') return;
  phase = 'rest'; autoPending = null;
  SF.handOff(); handShown = false;
  coachHint();
  var queue = def.sol.filter(function (id) { return !removed[id]; }), step = 0;
  (function tick() {
    if (phase !== 'rest') return;
    while (queue.length && removed[queue[0]]) queue.shift();
    if (!queue.length) return;
    var maps = boardMaps(), pickAt = 0;
    while (pickAt < queue.length && firstHit(arrows[queue[pickAt]], maps)) pickAt++;
    if (pickAt < queue.length) release(queue.splice(pickAt, 1)[0], 'rest');
    step++;
    if (queue.length) later(tick, REST_STEP_MS);
  })();
}
function pick(cx, cy) {
  var r = svg.getBoundingClientRect(), bx = cx - r.left - OV, by = cy - r.top - OV;
  var col = Math.floor(bx / cs), row = Math.floor(by / cs);
  var under = row >= 0 && row < rows && col >= 0 && col < cols ? owners[row * cols + col] : -1;
  if (under !== -1 && removed[under] && now - (recentClear[under] || -1e9) < RECENT_CLEAR_MS) return -2;
  if (under !== -1 && !removed[under]) return under;
  // Tipp in eine Lücke: der nächste Pfeil in Reichweite, freie zuerst (hitTest.ts arrowIdNear).
  var reach = cs * clamp(TOUCH_RADIUS / cs, 0.5, 1.25), span = Math.ceil(reach / cs), free = {}, best = [-1, -1], dist = [1e9, 1e9];
  freeList().forEach(function (id) { free[id] = true; });
  for (var r2 = row - span; r2 <= row + span; r2++) for (var c2 = col - span; c2 <= col + span; c2++) {
    if (r2 < 0 || r2 >= rows || c2 < 0 || c2 >= cols) continue;
    var o = owners[r2 * cols + c2];
    if (o === -1 || removed[o]) continue;
    var dx = Math.max(c2 * cs - bx, 0, bx - (c2 + 1) * cs), dy = Math.max(r2 * cs - by, 0, by - (r2 + 1) * cs), d = Math.hypot(dx, dy);
    if (d > reach) continue;
    var k = free[o] ? 0 : 1;
    if (d < dist[k]) { dist[k] = d; best[k] = o; }
  }
  return best[0] !== -1 ? best[0] : best[1];
}
function tapArrow(id) {
  taps++;
  if (freeList().indexOf(id) >= 0) release(id, 'tap');
  else { blocked(id); if (!autoMode) lastInput = now - 1200; }
}
function userInput() {
  lastInput = now;
  if (autoMode || autoPending) { autoMode = false; autoPending = null; SF.handOff(); handShown = false; }
}
view.addEventListener('pointerdown', function (e) {
  if (e.button || !e.isPrimary || SF.paused()) return;
  e.preventDefault();
  userInput();
  if (phase === 'finale') {
    if (fin && !fin.done && now - fin.start > FINALE_SKIP_GUARD_MS) finishFinale(FINALE_SKIP_HOLD_MS);
    return;
  }
  if (phase !== 'play') return;
  hideHand();
  var id = pick(e.clientX, e.clientY);
  if (id >= 0) tapArrow(id);
});
$('apNext').addEventListener('click', function () { userInput(); SF.sfx('tap', 0.5); nextLevel(); });

// --- Hinweis und Selbstspiel ----------------------------------------------------------------
function handPoint(id) {
  var r = svg.getBoundingClientRect(), m = geo[id].mid;
  return { x: r.left + OV + m.x + cs * 0.12, y: r.top + OV + m.y + cs * 0.12 };
}
function showHand(id, tap) {
  if (handShown && hand._id === id && hand._tap === tap) return;
  hand._id = id; hand._tap = tap;
  var p = handPoint(id);
  if (!handShown) { hand.style.transition = 'opacity .25s'; SF.handAt(p.x, p.y, tap); void hand.offsetWidth; }
  else SF.handAt(p.x, p.y, tap);
  hand.style.transition = 'opacity .25s, transform .38s cubic-bezier(.4,0,.2,1)';
  handShown = true;
}
function hideHand() { if (handShown) { SF.handOff(); handShown = false; } }
function guidedId() {
  var f = freeList();
  if (collision && f.indexOf(collision.blockerId) >= 0) return collision.blockerId;
  return f.length ? f[Math.floor(f.length / 2)] : -1;
}
function autoTarget() {
  // Im Übungslevel zeigt die Anzeige einmal, was ein blockierter Pfeil tut (kostet dort kein Herz).
  if (lvl === 0 && !demoDone && !mistakeSeen && cleared >= 1) {
    demoDone = true;
    var maps = boardMaps(), best = -1, bestD = 1e9;
    arrows.forEach(function (a) {
      if (removed[a.id]) return;
      var hit = firstHit(a, maps);
      if (!hit) return;
      var d = Math.abs(hit.at.r - hit.from.r) + Math.abs(hit.at.c - hit.from.c);
      if (d < bestD) { bestD = d; best = a.id; }
    });
    if (best >= 0) return best;
  }
  return guidedId();
}
function updateAssist() {
  if (phase !== 'play') return;
  if (!autoMode && now - lastInput > IDLE_MS) { autoMode = true; nextAuto = Math.max(nextAuto, now); }
  if (autoMode) {
    if (autoPending && now >= autoPending.at) {
      var id = autoPending.id;
      autoPending = null;
      nextAuto = now + AUTO_EVERY_MS - AUTO_PRESS_MS;
      if (!removed[id]) tapArrow(id);
    } else if (!autoPending && now >= nextAuto) {
      var t = autoTarget();
      if (t >= 0) { autoPending = { id: t, at: now + AUTO_PRESS_MS }; showHand(t, true); }
    }
    return;
  }
  var tutorial = lvl === 0 && coach === 1, g = tutorial || now - lastInput > HINT_MS ? guidedId() : -1;
  if (g >= 0) showHand(g, true); else hideHand();
}

// --- Gewonnen: das Finale (finale.ts, finaleFrame.ts) ----------------------------------------
function win() {
  phase = 'finale'; autoPending = null; hideHand(); toastOff();
  SF.hint('');
  var begin = now;
  var wait = function () {
    if (flying.length && now - begin < FINALE_WAIT_FLIGHT_MS) later(wait, 50);
    else startFinale();
  };
  later(wait, FINALE_LEAD_MS);
}
function finaleWindowMs(n) { return Math.min(FINALE_MAX_MS, Math.max(FINALE_MIN_MS, n * FINALE_PER_ARROW_MS)) * FINALE_WINDOW_SCALE; }
function finaleModel(ordered) {
  var n = ordered.length, w = finaleWindowMs(n), end = 0;
  var tracks = ordered.map(function (id) { return buildTrack(arrows[id]); });
  var launch = ordered.map(function (id, i) { return Math.round(w * Math.pow(n <= 1 ? 0 : i / (n - 1), FINALE_ACCEL)); });
  var duration = tracks.map(function (tr) { return Math.round(Math.min(TURBO_MAX_MS, Math.max(TURBO_MIN_MS, flightDurationMs(tr.exitDistance) * TURBO_FACTOR))); });
  for (var i = 0; i < n; i++) end = Math.max(end, launch[i] + duration[i]);
  return { tracks: tracks, launch: launch, duration: duration, endMs: end + FINALE_TAIL_MS,
    restShaft: tracks.map(function (tr) { return flightShaftPath(tr, 0); }), restHead: tracks.map(function (tr) { return flightHeadPath(tr, 0); }) };
}
function startFinale() {
  var ordered = order.slice();
  arrows.forEach(function (a) { if (ordered.indexOf(a.id) < 0) ordered.push(a.id); });
  flying = [];
  fin = { ordered: ordered, model: finaleModel(ordered), start: now, launched: 0, lastBell: -1e9, praised: false, done: false };
  later(function () { SF.sfx('combo1', 0.55); }, 40);
}
function sparkle(x, y) {
  var s = document.createElement('span');
  s.className = 'ap-sparkle';
  s.style.left = (svgLeft + x) + 'px'; s.style.top = (svgTop + y) + 'px';
  view.appendChild(s);
  setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 460);
}
function updateFinale() {
  if (!fin || fin.done) return;
  var m = fin.model, n = m.tracks.length, t = now - fin.start - FINALE_HOLD_MS, launched = 0;
  for (var i = 0; i < n; i++) if (t >= m.launch[i]) launched++;
  for (var k = fin.launched; k < launched; k++) {
    var u = n <= 1 ? 1 : k / (n - 1);
    if (now - fin.lastBell >= FINALE_TONE_EVERY_MS) { SF.sfx('bell' + clamp(Math.floor(u * 5), 0, 4), 0.42); fin.lastBell = now; }
    var tr = m.tracks[k], hd = tr.cellArcs.length - 1;
    sparkle(tr.points[hd * 2], tr.points[hd * 2 + 1]);
    // Im Spiel stehen hier Lobwörter auf dem Brett; in Silk Flow kommt das Lob oben in der Schleife.
    if (!fin.praised && u >= 0.3) { fin.praised = true; SF.praise(lvl === 0 ? 3 : 4, 0, true); }
  }
  fin.launched = launched;
  if (t > m.endMs) finishFinale(FINALE_END_HOLD_MS);
}
function finishFinale(hold) {
  if (!fin || fin.done) return;
  fin.done = true;
  fin.skipAt = now;
  SF.sfx('combo3', 0.6);
  later(function () {
    SF.sfx('complete', 0.7);
    fin = null; gFin.innerHTML = '';
    phase = 'won';
    showCard();
  }, hold);
}
function showCard() {
  var stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1, s = '';
  for (var i = 0; i < 3; i++) s += '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L1.9 9.2l7.1-.6z" fill="' + (i < stars ? 'currentColor' : '#d8cfb4') + '"/></svg>';
  $('apStars').innerHTML = s;
  $('apCardLevel').textContent = SF.fmt(L.level, def.n);
  $('apCardTitle').textContent = L.solved;
  $('apCardText').textContent = mistakes === 0 ? L.perfect : mistakes === 1 ? L.oneMistake : tx(L.mistakes, { n: mistakes });
  var pic = $('apPicture'), size = 10;
  pic.setAttribute('viewBox', '-6 -6 ' + (cols * size + 12) + ' ' + (rows * size + 12));
  pic.innerHTML = arrows.map(function (a) {
    var g = geometry(a, size), c = trailInk(a.id);
    return '<path d="' + g.shaft + '" stroke="' + c + '" stroke-width="' + f2(g.sw) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polygon points="' + g.head + '" fill="' + c + '"/>';
  }).join('');
  var last = lvl === LEVELS.length - 1;
  $('apNext').style.display = last ? 'none' : '';
  elCard.classList.add('on'); elCard.setAttribute('aria-hidden', 'false');
  cardShown = true;
  if (last) {
    SF.cleared({ level: def.n, moves: taps });
    later(function () { if (window.__sfQA) window.__sfQA.state = 'end'; SF.showEnd(L.endTitle); }, 1300);
  } else later(nextLevel, CARD_MS);
}
function nextLevel() {
  if (!cardShown || lvl >= LEVELS.length - 1) return;
  startLevel(lvl + 1);
}

// --- Zeichnen -------------------------------------------------------------------------------
function glowFor(id, color) {
  var g = geo[id], w = Math.max(6, g.sw * 3.4);
  return '<g opacity="0.2"><path d="' + g.shaft + '" stroke="' + color + '" stroke-width="' + f2(w) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polygon points="' + g.head + '" fill="' + color + '" stroke="' + color + '" stroke-width="' + f2(w * 0.6) + '" stroke-linejoin="round"/></g>';
}
function collisionLine(c, color) {
  var v = dirVec(arrows[c.arrowId]), half = c.at.r % 1 !== 0 || c.at.c % 1 !== 0, back = half ? 0.05 : 0.38;
  var x1 = (c.from.c + 0.5) * cs + v.x * 0.5 * cs, y1 = (c.from.r + 0.5) * cs + v.y * 0.5 * cs;
  var x2 = (c.at.c + 0.5) * cs - v.x * cs * back, y2 = (c.at.r + 0.5) * cs - v.y * cs * back, s = '';
  if (Math.hypot(x2 - x1, y2 - y1) > 0.2 * cs) s += '<line x1="' + f2(x1) + '" y1="' + f2(y1) + '" x2="' + f2(x2) + '" y2="' + f2(y2) + '" stroke="' + color + '" stroke-width="' + f2(Math.max(1.5, cs * 0.07)) + '" stroke-dasharray="' + f2(cs * 0.14) + ' ' + f2(cs * 0.16) + '" stroke-linecap="round" opacity="0.6"/>';
  return s + '<circle cx="' + f2(x2) + '" cy="' + f2(y2) + '" r="' + f2(Math.max(2.5, cs * 0.13)) + '" fill="' + color + '" opacity="0.85"/>';
}
function previewLine(id) {
  var a = arrows[id], h = head(a), v = dirVec(a), x1 = (h.c + 0.5) * cs, y1 = (h.r + 0.5) * cs, steps = 0;
  for (var r = h.r, c = h.c; r >= 0 && c >= 0 && r < rows && c < cols; steps++) { r += a.dr; c += a.dc; }
  var x2 = x1 + Math.sign(v.x) * (steps - 0.5) * cs, y2 = y1 + Math.sign(v.y) * (steps - 0.5) * cs;
  return '<line x1="' + f2(x1) + '" y1="' + f2(y1) + '" x2="' + f2(x2) + '" y2="' + f2(y2) + '" stroke="' + INK_FREE + '" stroke-width="' + f2(Math.max(1.5, cs * 0.09)) + '" stroke-dasharray="' + f2(cs * 0.18) + ' ' + f2(cs * 0.2) + '" stroke-linecap="round" opacity="0.7"/>';
}
function arrowSvg(id, color, dx, dy) {
  var g = geo[id];
  return '<g transform="translate(' + f2(dx) + ' ' + f2(dy) + ')"><path d="' + g.shaft + '" stroke="' + color + '" stroke-width="' + f2(g.sw) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/><polygon points="' + g.head + '" fill="' + color + '"/></g>';
}
function draw() {
  var collisionOn = collision && now - collision.start < COLLISION_VISIBLE_MS && phase !== 'finale';
  var bumping = collisionOn && now - collision.start < 600, bumpId = bumping ? collision.arrowId : -1;
  if (wrong && now > wrong.until) wrong = null;
  var guided = phase === 'play' && handShown && !collisionOn ? (autoPending ? autoPending.id : guidedId()) : -1;
  if (guided >= 0 && autoPending && freeList().indexOf(guided) < 0) guided = -1;
  // Liegende Pfeile
  arrows.forEach(function (a) {
    var hidden = !!removed[a.id] || a.id === bumpId || !!fin;
    if (hidden !== a.hidden) { a.el.style.display = hidden ? 'none' : ''; a.hidden = hidden; }
    var color = wrong && wrong.id === a.id ? WRONG : guided === a.id ? INK_FREE : trailInk(a.id);
    if (color !== a.color) { a.el.firstChild.setAttribute('stroke', color); a.el.lastChild.setAttribute('fill', color); a.color = color; }
  });
  var under = fin ? '' : (collisionOn ? glowFor(collision.blockerId, WRONG) : '') + (guided >= 0 ? previewLine(guided) : '');
  if (gUnder._markup !== under) { gUnder._markup = under; gUnder.innerHTML = under; }
  var over = '';
  if (!fin && collisionOn) {
    over += collisionLine(collision, WRONG);
    if (bumpId >= 0) {
      var v = dirVec(arrows[bumpId]), b = bumpAt(now - collision.start);
      over += arrowSvg(bumpId, WRONG, v.x * cs * 0.3 * b, v.y * cs * 0.3 * b);
    }
  }
  if (gOver._markup !== over) { gOver._markup = over; gOver.innerHTML = over; }
  // Fliegende Pfeile: an der eigenen Spur entlang hinaus, mit Funken und Lichtblitz am Rand
  var fly = '', stroke = Math.max(1, cs * SHAFT_WIDTH);
  flying = flying.filter(function (f) { return now - f.start < f.end; });
  flying.forEach(function (f) {
    var ms = now - f.start, p = clamp(ms / f.duration, 0, 1), s = flightArc(p, f.track.exitDistance, f.pull);
    var fade = flightFade(clamp(s / f.track.exitDistance, 0, 1));
    for (var i = 0; i < f.births.length; i++) {
      var age = (ms - f.births[i]) / SPARK_MS;
      if (age > 0 && age < 1) fly += '<path d="' + trailParticlePath(f.track, i, age, cs * 0.6) + '" fill="' + LIGHT + '" opacity="' + f2((1 - age) * (1 - age)) + '"/>';
    }
    if (fade > 0) {
      var shaft = flightShaftPath(f.track, s);
      fly += '<g opacity="' + f2(fade) + '"><path d="' + shaft + '" stroke="' + LIGHT + '" stroke-width="' + f2(stroke * 3.6) + '" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity="0.28"/>' +
        '<path d="' + shaft + '" stroke="' + INK_FREE + '" stroke-width="' + f2(stroke) + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<path d="' + flightHeadPath(f.track, s) + '" fill="' + INK_FREE + '"/></g>';
    }
    var ea = (ms - f.edgeAt) / EDGE_MS;
    if (ea > 0 && ea < 1) {
      var swell = ea < 0.3 ? ea / 0.3 : 1 - (ea - 0.3) / 0.7;
      fly += '<circle cx="' + f2(f.ex) + '" cy="' + f2(f.ey) + '" r="' + f2(Math.max(6, cs * 0.3) * (0.5 + 1.6 * ea)) + '" fill="none" stroke="' + LIGHT + '" stroke-width="' + f2(Math.max(1.2, cs * 0.07) * (1 - ea)) + '" opacity="' + f2(0.8 * (1 - ea)) + '"/>' +
        '<path d="' + sparkPath(f.ex, f.ey, Math.max(9, cs * 0.5) * swell, 0.4 + ea * 1.4) + '" fill="' + LIGHT + '"/>';
    }
  });
  if (fly || gFly.firstChild) gFly.innerHTML = fly;
  // Finale: das ganze Bild noch einmal, dann im Zeitraffer auseinander
  if (fin) {
    var m = fin.model, el = now - fin.start, t = el - FINALE_HOLD_MS, out = '';
    var op = clamp(el / FINALE_FADE_IN_MS, 0, 1), k = el < 180 ? 1 + 0.035 * (el / 180) : el < 600 ? 1 + 0.035 * (1 - (el - 180) / 420) : 1;
    for (var i = 0; i < m.tracks.length; i++) {
      if (t < m.launch[i]) { out += '<path d="' + m.restShaft[i] + '" stroke="' + INK + '" stroke-width="' + f2(stroke) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="' + m.restHead[i] + '" fill="' + INK + '"/>'; continue; }
      var q = (t - m.launch[i]) / m.duration[i];
      if (q >= 1) continue;
      var travel = q * q, s2 = travel * m.tracks[i].exitDistance, fo = flightFade(travel);
      out += '<g opacity="' + f2(fo) + '"><path d="' + flightShaftPath(m.tracks[i], s2) + '" stroke="' + INK + '" stroke-width="' + f2(stroke) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="' + flightHeadPath(m.tracks[i], s2) + '" fill="' + INK + '"/></g>';
    }
    var cx = OV + boardW / 2, cy = OV + boardH / 2;
    gFin.setAttribute('opacity', f2(op));
    gFin.setAttribute('transform', 'translate(' + f2(cx) + ' ' + f2(cy) + ') scale(' + k.toFixed(4) + ') translate(' + f2(-cx) + ' ' + f2(-cy) + ')');
    gFin.innerHTML = out;
  }
}

// --- Uhr ------------------------------------------------------------------------------------
function frameLoop(real) {
  step(real);
  requestAnimationFrame(frameLoop);
}
/* Ersatztakt: Manche Wirte drosseln requestAnimationFrame in eingebetteten Ansichten, obwohl die Seite sichtbar
   ist. Dann läuft das Spiel mit 10 Bildern je Sekunde weiter, statt stehen zu bleiben. */
function backupTick() {
  var t = performance.now();
  if (t - lastReal > 90) step(t);
}
function step(real) {
  var dt = lastReal ? Math.min(250, Math.max(0, real - lastReal)) : 0;
  lastReal = real;
  if (!SF.paused()) {
    now += dt * SF.SPEED;
    if (timers.length) {
      var due = timers.filter(function (t) { return t.at <= now; });
      if (due.length) { timers = timers.filter(function (t) { return t.at > now; }); due.forEach(function (t) { t.fn(); }); }
    }
    if (toastUntil && now > toastUntil) toastOff();
    if (phase === 'play' && now - levelStart > REST_AFTER_MS && now - lastInput > 4000 && cleared > 0) startRest();
    updateAssist();
    updateFinale();
    draw();
    if (window.__sfQA) window.__sfQA.game = { level: def.n, cleared: cleared, total: total, phase: phase, hearts: hearts, energy: energy, auto: autoMode, t: Math.round(now) };
  }
}

SF.onReplay = function () {
  energy = 0; taps = 0; gain = null;
  autoMode = SF.QA; lastInput = now;
  startLevel(0);
};

function init() {
  if (SF.imgOk('paper')) ap.style.setProperty('--paper', 'url("' + SF.A.paper + '")');
  if (SF.imgOk('pano')) ap.style.setProperty('--pano', 'url("' + SF.A.pano + '")');
  startLevel(0);
  draw();
  requestAnimationFrame(function () { SF.ready(); });
  requestAnimationFrame(frameLoop);
  lastReal = performance.now();
  setInterval(backupTick, 100);
  setTimeout(layout, 60);
  window.addEventListener('load', layout);
}
// ?qa=debug: Zugriff für Tests (Level wählen, Pfeil antippen).
if (SF.DEBUG) window.__ap = { startLevel: startLevel, tapArrow: tapArrow, freeList: freeList };
SF.loadImages(init);
})();
