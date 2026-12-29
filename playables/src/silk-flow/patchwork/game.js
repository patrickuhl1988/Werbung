(function () {
'use strict';
/* Patchwork – spielbare Anzeige. Regeln wie im Spiel (game/minigames/patchwork.ts): Stoffstücke (Polyominos) aus dem
   Korb in den Quiltrahmen ziehen, Antippen dreht ein Stück um eine Vierteldrehung (im Rahmen dreht es sich an Ort und
   Stelle, wenn Platz ist, sonst geht es gedreht zurück in den Korb). Gelöst, wenn jedes offene Feld bedeckt ist, ohne
   Überlappung – jede Belegung zählt. Drei Quilts = die ersten drei Level der App auf „Normal“ (Brett 0–2, erzeugt mit
   generate() aus dem Spiel, siehe levels.mts). Optik und Abschluss wie components/minigames/patchwork.tsx.
   Finger zeigt den nächsten guten Zug (Lösungssuche wie completePatch), ohne Eingabe spielt die Anzeige selbst. */
var SF = window.SF, A = SF.A, $ = SF.$;
// s = Zellen der Lösungslage (x,y,…), f = Stoff, t = Vierteldrehungen im Korb, h = Feld der oberen linken Ecke im Quilt
var LEVELS = [
  { w: 4, h: 3, blocked: [], pieces: [
    { s: [0, 0, 1, 0, 2, 0], f: 3, t: 3, h: 9 }, { s: [0, 0, 1, 0, 1, 1], f: 2, t: 3, h: 2 },
    { s: [0, 0, 0, 1, 0, 2], f: 5, t: 1, h: 0 }, { s: [0, 0, 0, 1, 1, 1], f: 1, t: 2, h: 1 }] },
  { w: 4, h: 3, blocked: [], pieces: [
    { s: [0, 0, 1, 0, 0, 1], f: 4, t: 1, h: 5 }, { s: [1, 0, 0, 1, 1, 1], f: 5, t: 1, h: 6 },
    { s: [0, 0, 1, 0, 2, 0], f: 3, t: 3, h: 1 }, { s: [0, 0, 0, 1, 0, 2], f: 0, t: 1, h: 0 }] },
  { w: 4, h: 4, blocked: [], pieces: [
    { s: [0, 0, 1, 0, 1, 1, 2, 1], f: 1, t: 1, h: 9 }, { s: [0, 0, 1, 0, 2, 0, 1, 1], f: 0, t: 1, h: 0 },
    { s: [1, 0, 0, 1, 1, 1, 1, 2], f: 3, t: 3, h: 2 }, { s: [0, 0, 0, 1, 0, 2, 1, 2], f: 4, t: 1, h: 4 }] }
];
var C = 100, PAD = 18, GAP = 40, TS = 0.46, SLOT_GAP = 14, DRAG_MIN = 14;
var FABRIC_LOOKS = [
  { base: '#c75548', light: '#ffdfca', deep: '#803c35', pattern: 'stripes' },
  { base: '#337d73', light: '#cfebd9', deep: '#20564e', pattern: 'chevrons' },
  { base: '#886f9b', light: '#e7d8e9', deep: '#534460', pattern: 'gingham' },
  { base: '#355b79', light: '#f3dfad', deep: '#243747', pattern: 'floral' },
  { base: '#7953a7', light: '#f5e7fc', deep: '#513a72', pattern: 'dots' },
  { base: '#c77d59', light: '#ffe6cd', deep: '#82523c', pattern: 'diamonds' }
];
var STAR = 'M0 -1C.1 -.32 .32 -.1 1 0C.32 .1 .1 .32 0 1C-.1 .32 -.32 .1 -1 0C-.32 -.1 -.1 -.32 0 -1Z';

var TEXT = {
de: { title: 'Patchwork', level: 'Level %d / 3', pieces: 'Stücke %n/%t', undo: 'Rückgängig', hint: 'Hinweis',
  hintStart: 'Zieh die Stoffstücke in den Rahmen – <b>jedes Feld</b> muss bedeckt sein', hintTurn: '<b>Antippen</b> dreht ein Stück',
  hintDrag: 'Zieh das leuchtende Stück an die <b>markierte Stelle</b>', hintLift: 'Dieses Stück versperrt den Weg – zieh es zurück in den <b>Korb</b>',
  blocked: 'Dort ist kein Platz – <b>Antippen</b> dreht das Stück', won: 'Der Quilt ist fertig!', endTitle: 'Alle Quilts sind genäht!' },
en: { title: 'Patchwork', level: 'Level %d / 3', pieces: 'Pieces %n/%t', undo: 'Undo', hint: 'Hint',
  hintStart: 'Drag the fabric pieces into the frame – <b>every cell</b> must be covered', hintTurn: '<b>Tap</b> a piece to turn it',
  hintDrag: 'Drag the glowing piece to the <b>marked spot</b>', hintLift: 'This piece is in the way – drag it back to the <b>tray</b>',
  blocked: 'No room there – <b>tap</b> to turn the piece', won: 'The quilt is finished!', endTitle: 'Every quilt is sewn!' },
es: { title: 'Patchwork', level: 'Nivel %d / 3', pieces: 'Piezas %n/%t', undo: 'Deshacer', hint: 'Pista',
  hintStart: 'Arrastra las piezas de tela al marco: <b>cada casilla</b> debe quedar cubierta', hintTurn: '<b>Toca</b> una pieza para girarla',
  hintDrag: 'Arrastra la pieza brillante al <b>sitio marcado</b>', hintLift: 'Esta pieza estorba: devuélvela a la <b>cesta</b>',
  blocked: 'Ahí no cabe: <b>toca</b> la pieza para girarla', won: '¡La colcha está terminada!', endTitle: '¡Todas las colchas cosidas!' },
fr: { title: 'Patchwork', level: 'Niveau %d / 3', pieces: 'Pièces %n/%t', undo: 'Annuler', hint: 'Indice',
  hintStart: 'Glisse les pièces de tissu dans le cadre : <b>chaque case</b> doit être couverte', hintTurn: '<b>Touche</b> une pièce pour la tourner',
  hintDrag: 'Glisse la pièce lumineuse à l’<b>endroit marqué</b>', hintLift: 'Cette pièce gêne : remets-la dans le <b>panier</b>',
  blocked: 'Pas de place ici : <b>touche</b> la pièce pour la tourner', won: 'Le quilt est terminé !', endTitle: 'Tous les quilts sont cousus !' },
it: { title: 'Patchwork', level: 'Livello %d / 3', pieces: 'Pezzi %n/%t', undo: 'Annulla', hint: 'Aiuto',
  hintStart: 'Trascina le pezze nel telaio: <b>ogni casella</b> deve essere coperta', hintTurn: '<b>Tocca</b> un pezzo per ruotarlo',
  hintDrag: 'Trascina il pezzo luminoso nel <b>punto segnato</b>', hintLift: 'Questo pezzo è d’intralcio: rimettilo nel <b>cestino</b>',
  blocked: 'Lì non c’è posto: <b>tocca</b> il pezzo per ruotarlo', won: 'La trapunta è finita!', endTitle: 'Tutte le trapunte sono cucite!' },
nl: { title: 'Patchwork', level: 'Level %d / 3', pieces: 'Stukken %n/%t', undo: 'Ongedaan', hint: 'Hint',
  hintStart: 'Sleep de lapjes stof in het raam – <b>elk vakje</b> moet bedekt zijn', hintTurn: '<b>Tik</b> op een stuk om het te draaien',
  hintDrag: 'Sleep het oplichtende stuk naar de <b>gemarkeerde plek</b>', hintLift: 'Dit stuk zit in de weg – sleep het terug naar de <b>mand</b>',
  blocked: 'Daar is geen plek – <b>tik</b> om het stuk te draaien', won: 'De quilt is klaar!', endTitle: 'Alle quilts zijn genaaid!' },
pt: { title: 'Patchwork', level: 'Nível %d / 3', pieces: 'Peças %n/%t', undo: 'Desfazer', hint: 'Dica',
  hintStart: 'Arraste os retalhos para o bastidor: <b>cada casa</b> deve ficar coberta', hintTurn: '<b>Toque</b> numa peça para girá-la',
  hintDrag: 'Arraste a peça brilhante até o <b>local marcado</b>', hintLift: 'Esta peça atrapalha: devolva-a ao <b>cesto</b>',
  blocked: 'Aí não cabe: <b>toque</b> na peça para girá-la', won: 'A colcha está pronta!', endTitle: 'Todas as colchas costuradas!' }
};
var L = SF.texts(TEXT);

// --- Formen (wie normalise / rotated / cover im Spiel) --------------------------------------
LEVELS.forEach(function (lv) {
  lv.pieces = lv.pieces.map(function (p, id) {
    var shape = [];
    for (var i = 0; i < p.s.length; i += 2) shape.push([p.s[i], p.s[i + 1]]);
    return { id: id, shape: shape, fabric: p.f, turn: p.t, home: p.h };
  });
});
function normalise(cells) {
  var mx = Math.min.apply(null, cells.map(function (c) { return c[0]; })), my = Math.min.apply(null, cells.map(function (c) { return c[1]; }));
  return cells.map(function (c) { return [c[0] - mx, c[1] - my]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
}
function rotated(shape, rot) {
  var cells = shape.slice();
  for (var k = 0; k < (((rot % 4) + 4) % 4); k++) cells = cells.map(function (c) { return [-c[1], c[0]]; });
  return normalise(cells);
}
function shapeKey(cells) { return cells.map(function (c) { return c[0] + ',' + c[1]; }).join(';'); }
function extent(cells) {
  return { w: Math.max.apply(null, cells.map(function (c) { return c[0]; })) + 1, h: Math.max.apply(null, cells.map(function (c) { return c[1]; })) + 1 };
}
function cover(piece, rot, at) {
  if (at < 0) return null;
  var ax = at % lv.w, ay = Math.floor(at / lv.w), out = [], cells = rotated(piece.shape, rot);
  for (var i = 0; i < cells.length; i++) {
    var cx = ax + cells[i][0], cy = ay + cells[i][1];
    if (cx >= lv.w || cy >= lv.h) return null;
    out.push(cy * lv.w + cx);
  }
  return out;
}
function occupancy(pl, except) {
  var occ = new Int16Array(lv.w * lv.h).fill(-1);
  lv.blocked.forEach(function (b) { occ[b] = -2; });
  lv.pieces.forEach(function (piece, id) {
    var p = pl[id];
    if (id === except || p.at < 0) return;
    (cover(piece, p.rot, p.at) || []).forEach(function (c) { if (occ[c] === -1) occ[c] = id; });
  });
  return occ;
}
function fits(pl, id, rot, at) {
  var cells = cover(lv.pieces[id], rot, at);
  if (!cells) return false;
  var occ = occupancy(pl, id);
  return cells.every(function (c) { return occ[c] === -1; });
}
function isSolved(pl) {
  if (pl.some(function (p) { return p.at < 0; })) return false;
  var occ = new Int16Array(lv.w * lv.h).fill(-1);
  lv.blocked.forEach(function (b) { occ[b] = -2; });
  for (var id = 0; id < pl.length; id++) {
    var cells = cover(lv.pieces[id], pl[id].rot, pl[id].at);
    if (!cells) return false;
    for (var i = 0; i < cells.length; i++) { if (occ[cells[i]] !== -1) return false; occ[cells[i]] = id; }
  }
  return occ.every(function (v) { return v !== -1; });
}

// --- Lösungssuche (wie completePatch: das erste freie Feld deckt immer die erste Zelle eines Stücks) ----------
function completions(pl, max) {
  var w = lv.w, h = lv.h, occ = occupancy(pl), out = [], cur = pl.map(function (p) { return { rot: p.rot, at: p.at }; });
  var rest = lv.pieces.filter(function (p) { return pl[p.id].at < 0; }).map(function (p) { return p.id; }), used = {};
  var rots = lv.pieces.map(function (piece) {
    var seen = {}, list = [];
    for (var r = 0; r < 4; r++) { var cells = rotated(piece.shape, r), k = shapeKey(cells); if (!seen[k]) { seen[k] = 1; list.push({ rot: r, cells: cells }); } }
    return list;
  });
  (function dfs(left) {
    if (out.length >= max) return;
    var e = occ.indexOf(-1);
    if (e < 0) { if (!left) out.push(cur.map(function (p) { return { rot: p.rot, at: p.at }; })); return; }
    var ex = e % w, ey = Math.floor(e / w);
    rest.forEach(function (id) {
      if (used[id]) return;
      rots[id].forEach(function (o) {
        var ax = ex - o.cells[0][0], ay = ey, abs = [];
        if (ax < 0) return;
        for (var i = 0; i < o.cells.length; i++) {
          var cx = ax + o.cells[i][0], cy = ay + o.cells[i][1];
          if (cx >= w || cy >= h || occ[cy * w + cx] !== -1) return;
          abs.push(cy * w + cx);
        }
        abs.forEach(function (c) { occ[c] = id; });
        used[id] = 1; cur[id] = { rot: o.rot, at: ay * w + ax };
        dfs(left - 1);
        abs.forEach(function (c) { occ[c] = -1; });
        used[id] = 0; cur[id] = { rot: pl[id].rot, at: pl[id].at };
      });
    });
  })(rest.length);
  return out;
}
/** Antipp-Drehungen (im Uhrzeigersinn), bis das Stück wie `to` liegt. */
function taps(piece, from, to) {
  var want = shapeKey(rotated(piece.shape, to));
  for (var d = 0; d < 4; d++) if (shapeKey(rotated(piece.shape, from + d)) === want) return d;
  return 0;
}
/**
 * Nächster guter Zug: aus allen Fertigstellungen die mit den wenigsten Drehungen, daraus zuerst ein Stück, das schon
 * richtig liegt (sonst das mit den wenigsten Drehungen). Geht es nicht mehr auf, muss ein Stück zurück in den Korb.
 */
function nextMove(pl) {
  if (isSolved(pl)) return null;
  var sols = completions(pl, 400), best = null, bestCost = 1e9;
  sols.forEach(function (s) {
    var cost = 0;
    lv.pieces.forEach(function (p) { if (pl[p.id].at < 0) cost += taps(p, pl[p.id].rot, s[p.id].rot) + 0.01 * s[p.id].at; });
    if (cost < bestCost) { bestCost = cost; best = s; }
  });
  if (best) {
    var pick = null, pickKey = 1e9;
    lv.pieces.forEach(function (p) {
      if (pl[p.id].at >= 0) return;
      var d = taps(p, pl[p.id].rot, best[p.id].rot), cells = cover(p, best[p.id].rot, best[p.id].at), key = d * 100 + Math.min.apply(null, cells);
      if (key < pickKey) { pickKey = key; pick = { kind: 'place', piece: p.id, taps: d, rot: (pl[p.id].rot + d) % 4, at: best[p.id].at }; }
    });
    return pick;
  }
  var placed = laid.filter(function (id) { return pl[id].at >= 0; }).reverse();
  lv.pieces.forEach(function (p) { if (pl[p.id].at >= 0 && placed.indexOf(p.id) < 0) placed.push(p.id); });
  for (var i = 0; i < placed.length; i++) {
    var test = pl.map(function (p, k) { return k === placed[i] ? { rot: p.rot, at: -1 } : p; });
    if (completions(test, 1).length) return { kind: 'lift', piece: placed[i] };
  }
  return placed.length ? { kind: 'lift', piece: placed[0] } : null;
}

// --- Zeichnen (wie FabricDefs / outlines / drawPiece im Spiel) ------------------------------
function fabricDefs() {
  return FABRIC_LOOKS.map(function (f, k) {
    var id = 'pwf' + k;
    if (f.pattern === 'stripes')
      return '<pattern id="' + id + '" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="26" height="26" fill="' + f.base + '"/><rect width="9" height="26" fill="' + f.light + '" fill-opacity=".75"/><rect x="15" width="2.5" height="26" fill="' + f.deep + '" fill-opacity=".35"/></pattern>';
    if (f.pattern === 'chevrons' || f.pattern === 'diamonds')
      return '<pattern id="' + id + '" width="30" height="28" patternUnits="userSpaceOnUse"><rect width="30" height="28" fill="' + f.base + '"/><path d="' + (f.pattern === 'chevrons' ? 'M-1 8l16 10L31 8' : 'M15 5l6 9-6 9-6-9Z') + '" fill="none" stroke="' + f.light + '" stroke-width="3"/></pattern>';
    if (f.pattern === 'dots')
      return '<pattern id="' + id + '" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="' + f.base + '"/><circle cx="7.5" cy="7.5" r="4.6" fill="' + f.light + '"/><circle cx="22.5" cy="22.5" r="4.6" fill="' + f.light + '"/></pattern>';
    if (f.pattern === 'gingham')
      return '<pattern id="' + id + '" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="' + f.light + '"/><rect width="34" height="17" fill="' + f.base + '" fill-opacity=".6"/><rect width="17" height="34" fill="' + f.base + '" fill-opacity=".6"/></pattern>';
    var flower = function (cx, cy) {
      return '<g transform="translate(' + cx + ' ' + cy + ')">' + [0, 90, 180, 270].map(function (a) { return '<ellipse cy="-5" rx="3.4" ry="5" fill="' + f.light + '" transform="rotate(' + a + ')"/>'; }).join('') +
        '<circle r="2.6" fill="' + f.deep + '" fill-opacity=".7"/></g>';
    };
    return '<pattern id="' + id + '" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="' + f.base + '"/>' + flower(14, 14) + flower(39, 38) +
      '<path d="M36 12q4 -4 8 0" stroke="' + f.deep + '" stroke-opacity=".45" stroke-width="1.6" fill="none"/></pattern>';
  }).join('');
}
var DEFS = '<defs>' + fabricDefs() +
  '<linearGradient id="pwpuff" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#5a3f3a" stop-opacity=".1"/></linearGradient>' +
  '<pattern id="pwweave" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 2H8" stroke="#fff9ee" stroke-opacity=".2" stroke-width="1.4"/><path d="M5 0V8" stroke="#27333d" stroke-opacity=".12" stroke-width="1.2"/></pattern>' +
  '<pattern id="pwtray" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#365d60"/><rect width="8" height="8" fill="url(#pwweave)" opacity=".38"/></pattern>' +
  '<pattern id="pwgrid" width="' + C + '" height="' + C + '" patternUnits="userSpaceOnUse"><rect width="' + C + '" height="' + C + '" class="paper"/><rect width="' + C + '" height="' + C + '" fill="url(#pwweave)" opacity=".35"/><path d="M0 ' + C + 'V0H' + C + '" class="cellLine"/></pattern>' +
  '<linearGradient id="pwsweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fffbe9" stop-opacity=".78"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
  '<filter id="pwshadow" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#4a3a2e" flood-opacity=".18"/></filter></defs>';

function fillPath(cells) { return cells.map(function (c) { return 'M' + c[0] * C + ' ' + c[1] * C + 'h' + C + 'v' + C + 'h' + -C + 'Z'; }).join(''); }
var SIDES = [
  { nx: 0, ny: -1, tx: 1, ty: 0, p0: [0, 0], p1: [1, 0] }, { nx: 1, ny: 0, tx: 0, ty: 1, p0: [1, 0], p1: [1, 1] },
  { nx: 0, ny: 1, tx: -1, ty: 0, p0: [1, 1], p1: [0, 1] }, { nx: -1, ny: 0, tx: 0, ty: -1, p0: [0, 1], p1: [0, 0] }];
function outlines(cells) {
  var has = {}, edge = '', seam = '', I = 9;
  cells.forEach(function (c) { has[c[0] + ',' + c[1]] = 1; });
  var inside = function (x, y) { return !!has[x + ',' + y]; };
  cells.forEach(function (c) {
    var x = c[0], y = c[1];
    SIDES.forEach(function (s) {
      if (inside(x + s.nx, y + s.ny)) return;
      var a = [(x + s.p0[0]) * C, (y + s.p0[1]) * C], b = [(x + s.p1[0]) * C, (y + s.p1[1]) * C];
      edge += 'M' + a[0] + ' ' + a[1] + 'L' + b[0] + ' ' + b[1];
      var end = function (dir) {
        var fx = x + s.tx * dir, fy = y + s.ty * dir;
        if (!inside(fx, fy)) return -I;
        if (inside(fx + s.nx, fy + s.ny)) return I;
        return 0;
      };
      var k0 = end(-1), k1 = end(1);
      seam += 'M' + (a[0] - s.nx * I - s.tx * k0) + ' ' + (a[1] - s.ny * I - s.ty * k0) + 'L' + (b[0] - s.nx * I + s.tx * k1) + ' ' + (b[1] - s.ny * I + s.ty * k1);
    });
  });
  return { edge: edge, seam: seam };
}
function drawPiece(id, rot, o) {
  o = o || {};
  var piece = lv.pieces[id], cells = rotated(piece.shape, rot), face = fillPath(cells), ol = outlines(cells);
  var look = FABRIC_LOOKS[piece.fabric % FABRIC_LOOKS.length], wave = finale ? finale.delays[id] : undefined;
  var cls = 'piece' + (o.lifted ? ' lifted' : '') + (o.pressed ? ' pressed' : '') + (o.glow === 'gold' ? ' glowGold' : o.glow === 'rose' ? ' glowRose' : '');
  return '<g class="' + cls + '"' + (wave !== undefined ? ' style="animation-delay:' + wave + 'ms"' : '') + '>' +
    '<path d="' + face + '" fill="url(#pwf' + (piece.fabric % FABRIC_LOOKS.length) + ')"/><path d="' + face + '" fill="url(#pwweave)"/>' +
    '<path d="' + face + '" class="puff" fill="url(#pwpuff)"/><path d="' + ol.edge + '" class="edge" style="stroke:' + look.deep + '"/>' +
    '<path d="' + ol.seam + '" class="seam"' + (wave !== undefined ? ' style="animation-delay:' + (wave + 150) + 'ms"' : '') + '/>' +
    (wave !== undefined ? '<path d="' + face + '" class="flash" style="animation-delay:' + (wave + 170) + 'ms"/>' : '') +
    (o.glint ? '<path d="' + face + '" class="glint"/>' : '') + '</g>';
}

// --- Rahmen und Korb anordnen (wie trayLayout; quer liegt der Korb rechts neben dem Rahmen) -----------------
function pack(pieces, width) {
  var slots = {}, rows = [], row = { items: [], width: 0, height: 0 };
  pieces.forEach(function (piece) {
    var e = extent(piece.shape), side = Math.max(e.w, e.h) * C * TS;
    if (row.items.length && row.width + SLOT_GAP + side > width) { rows.push(row); row = { items: [], width: 0, height: 0 }; }
    row.width += (row.items.length ? SLOT_GAP : 0) + side;
    row.height = Math.max(row.height, side);
    row.items.push(piece.id);
    slots[piece.id] = { x: 0, y: 0, side: side };
  });
  if (row.items.length) rows.push(row);
  var y = 0;
  rows.forEach(function (r) {
    var x = (width - r.width) / 2;
    r.items.forEach(function (id) { slots[id].x = x; slots[id].y = y + (r.height - slots[id].side) / 2; x += slots[id].side + SLOT_GAP; });
    y += r.height + SLOT_GAP;
  });
  return { slots: slots, height: Math.max(0, y - SLOT_GAP) };
}
function makeLayout(side, f) {
  var bw = lv.w * C, bh = lv.h * C, g;
  if (!side) {
    var TW = Math.max(bw, bw * f), p = pack(lv.pieces, TW);
    g = { side: false, bw: bw, bh: bh, fx: (TW - bw) / 2, fy: 0, tx: 0, ty: bh + GAP, tw: TW, vw: TW, vh: bh + GAP + p.height };
  } else {
    var big = Math.max.apply(null, lv.pieces.map(function (q) { var e = extent(q.shape); return Math.max(e.w, e.h) * C * TS; }));
    var tw = Math.max(big, bw * f), q = pack(lv.pieces, tw), vh = Math.max(bh, q.height);
    g = { side: true, bw: bw, bh: bh, fx: 0, fy: (vh - bh) / 2, tx: bw + GAP, ty: (vh - q.height) / 2, tw: tw, th: q.height, vw: bw + GAP + tw, vh: vh };
  }
  return g;
}
var lay = null, scale = 1;
function chooseLayout(availW, availH, land) {
  var best = null, bestScale = 0;
  var tries = land ? [[true, 0.5], [true, 0.6], [true, 0.75], [true, 0.9], [true, 1.05], [false, 1], [false, 1.25], [false, 1.6]] : [[false, 1], [false, 1.12], [false, 1.25], [false, 1.4], [false, 1.6], [false, 1.8]];
  tries.forEach(function (t) {
    var l = makeLayout(t[0], t[1]), s = Math.min(availW / (l.vw + PAD * 2), availH / (l.vh + PAD * 2));
    if (s > bestScale * 1.01) { best = l; bestScale = s; }
  });
  lay = best; scale = bestScale;
}
function traySlots() {
  return pack(lv.pieces.filter(function (p) { return placements[p.id].at < 0; }), lay.tw);
}
function trayOrigin(slots, id, rot) {
  var s = slots[id], e = extent(rotated(lv.pieces[id].shape, rot));
  return { x: lay.tx + s.x + (s.side - e.w * C * TS) / 2, y: lay.ty + s.y + (s.side - e.h * C * TS) / 2 };
}
/** Mitte der Zelle eines Stücks, die der Mitte seiner Form am nächsten liegt (in voller Größe, relativ zur Ecke). */
function grabPoint(id, rot) {
  var cells = rotated(lv.pieces[id].shape, rot), e = extent(cells), best = null, bd = 1e9;
  cells.forEach(function (c) { var d = Math.hypot(c[0] + 0.5 - e.w / 2, c[1] + 0.5 - e.h / 2); if (d < bd) { bd = d; best = c; } });
  return { x: (best[0] + 0.5) * C, y: (best[1] + 0.5) * C };
}

// --- Zustand ------------------------------------------------------------------------------
var svg = $('board'), lvIdx, lv, placements, history, laid, solved, busy, drag, pressedId, glintId, hintMove, finale, moves, totalMoves;
var idleT, hintT, nextT, curSlots = {};
var root = document.documentElement.style;
root.setProperty('--mastImg', 'url(' + A.endArt + ')');
$('mastTitle').textContent = L.title;
$('undo').innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/></svg><span>' + L.undo + '</span>';
$('hintBtn').innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg><span>' + L.hint + '</span>';
svg.setAttribute('aria-label', L.title);

function startLevel(i) {
  lvIdx = i; lv = LEVELS[i];
  placements = lv.pieces.map(function (p) { return { rot: p.turn, at: -1 }; });
  history = []; laid = []; solved = false; busy = false; drag = null; pressedId = -1; glintId = -1; hintMove = null; finale = null; moves = 0;
  svg.classList.remove('solved');
  $('lvl').textContent = SF.fmt(L.level, i + 1);
  $('mastLvl').textContent = SF.fmt(L.level, i + 1);
  $('track').style.setProperty('--steps', lv.pieces.length);
  $('pw').classList.remove('swap');
  SF.onResize();
}
function commit(next) { placements = next; }
function withPiece(id, p) { return placements.map(function (q, i) { return i === id ? p : q; }); }

function render() {
  if (!lay) return;
  var tray = traySlots(), slots = tray.slots, bw = lay.bw, bh = lay.bh;
  curSlots = slots;
  var draggedId = drag && drag.moved ? drag.id : -1, h = '';
  h += '<g transform="translate(' + lay.fx + ' ' + lay.fy + ')"><g class="quilt" style="transform-origin:' + bw / 2 + 'px ' + bh / 2 + 'px">';
  h += '<rect x="' + (-PAD / 2 - 4) + '" y="' + (-PAD / 2 - 4) + '" width="' + (bw + PAD + 8) + '" height="' + (bh + PAD + 8) + '" rx="20" class="frame" filter="url(#pwshadow)"/>';
  h += '<rect width="' + bw + '" height="' + bh + '" rx="7" fill="url(#pwgrid)"/>';
  h += '<rect x="' + (-PAD / 2 + 3) + '" y="' + (-PAD / 2 + 3) + '" width="' + (bw + PAD - 6) + '" height="' + (bh + PAD - 6) + '" rx="15" class="frameStitch"/>';
  lv.pieces.forEach(function (piece) {
    var p = placements[piece.id];
    if (p.at < 0 || piece.id === draggedId) return;
    var glow = hintMove && hintMove.piece === piece.id ? (hintMove.kind === 'lift' ? 'rose' : 'gold') : undefined;
    h += '<g transform="translate(' + (p.at % lv.w) * C + ' ' + Math.floor(p.at / lv.w) * C + ')">' +
      drawPiece(piece.id, p.rot, { glow: glow, pressed: piece.id === pressedId, glint: piece.id === glintId }) + '</g>';
  });
  if (hintMove && hintMove.kind === 'place') {
    var tc = (cover(lv.pieces[hintMove.piece], hintMove.rot, hintMove.at) || []).map(function (c) { return [c % lv.w, Math.floor(c / lv.w)]; });
    h += '<path class="target" d="' + outlines(tc).edge + '"/>';
  }
  if (finale) {
    ['binding', 'bindingStitch', 'needleGlow', 'needle'].forEach(function (k) {
      h += '<rect class="' + k + '" x="-5" y="-5" width="' + (bw + 10) + '" height="' + (bh + 10) + '" rx="11" pathLength="100"/>';
    });
    h += '<clipPath id="pwclip"><rect width="' + bw + '" height="' + bh + '" rx="7"/></clipPath><g clip-path="url(#pwclip)"><rect class="flashAll" width="' + bw + '" height="' + bh + '"/>' +
      '<rect class="sweep" style="--travel:' + (bw * 1.5 + bh) + 'px" x="' + (-(bw + bh) / 2) + '" y="' + (-bh * 0.25) + '" width="' + bw * 0.5 + '" height="' + bh * 1.5 + '" fill="url(#pwsweep)"/></g>';
  }
  h += '</g>';
  if (finale) h += finaleOutside();
  h += '</g>';
  // Korb
  if (Object.keys(slots).length) {
    h += lay.side
      ? '<rect x="' + (lay.tx - PAD / 2) + '" y="' + (lay.ty - SLOT_GAP) + '" width="' + (lay.tw + PAD) + '" height="' + (lay.th + SLOT_GAP * 2 - 4) + '" rx="22" fill="url(#pwtray)" class="tray"/>'
      : '<rect x="' + (-PAD / 2) + '" y="' + (lay.ty - SLOT_GAP) + '" width="' + (lay.tw + PAD) + '" height="' + (tray.height + SLOT_GAP * 2 - 4) + '" rx="22" fill="url(#pwtray)" class="tray"/>';
  }
  lv.pieces.forEach(function (piece) {
    var p = placements[piece.id];
    if (p.at >= 0 || piece.id === draggedId) return;
    var o = trayOrigin(slots, piece.id, p.rot), glow = hintMove && hintMove.piece === piece.id ? 'gold' : undefined;
    h += '<g transform="translate(' + o.x + ' ' + o.y + ') scale(' + TS + ')">' + drawPiece(piece.id, p.rot, { glow: glow, pressed: piece.id === pressedId }) + '</g>';
  });
  h += '<g id="ov"></g>';
  svg.innerHTML = DEFS + h;
  drawDrag();
  var done = placements.filter(function (p) { return p.at >= 0; }).length, total = lv.pieces.length;
  $('count').textContent = L.pieces.replace('%n', done).replace('%t', total);
  $('trackFill').style.transform = 'scaleX(' + done / total + ')';
  $('undo').disabled = busy || solved || !history.length;
  $('hintBtn').disabled = busy || solved;
}
function snapOf(d) {
  var rot = placements[d.id].rot, e = extent(rotated(lv.pieces[d.id].shape, rot));
  var x = (d.x - d.gx - lay.fx) / C, y = (d.y - d.gy - lay.fy) / C;
  var ax = Math.round(x), ay = Math.round(y), best = -1, distance = 0.76;
  // Innerhalb weniger Pixel zum nächsten erreichbaren Feld ziehen, nie über belegte Stücke hinweg.
  var fallback = (ax < 0 || ay < 0 || ax + e.w > lv.w || ay + e.h > lv.h) ? -1 : ay * lv.w + ax;
  if (fallback >= 0 && fits(placements, d.id, rot, fallback)) return fallback;
  for (var i = Math.floor(x); i <= Math.ceil(x); i++) for (var j = Math.floor(y); j <= Math.ceil(y); j++) {
    var diff = Math.hypot(i - x, j - y), at = j * lv.w + i;
    if (i < 0 || j < 0 || i + e.w > lv.w || j + e.h > lv.h || diff >= distance) continue;
    if (fits(placements, d.id, rot, at)) { best = at; distance = diff; }
  }
  return best >= 0 ? best : fallback;
}
function drawDrag() {
  var ov = $('ov');
  if (!ov) return;
  if (!drag || !drag.moved) { if (ov.firstChild) ov.innerHTML = ''; return; }
  var rot = placements[drag.id].rot, at = snapOf(drag);
  // Das Stoffstück nur einmal zeichnen. Beim Ziehen ändern sich Position und Vorschau.
  if (!ov.firstChild) {
    ov.innerHTML = '<path transform="translate(' + lay.fx + ' ' + lay.fy + ')"/><g class="inHand">' + drawPiece(drag.id, rot, { lifted: true }) + '</g>';
  }
  if (ov._at !== at) {
    ov._at = at;
    var ghost = ov.firstChild;
    if (at < 0) ghost.removeAttribute('d');
    else {
      var ok = fits(placements, drag.id, rot, at);
      var cells = (cover(lv.pieces[drag.id], rot, at) || []).map(function (c) { return [c % lv.w, Math.floor(c / lv.w)]; });
      ghost.setAttribute('class', ok ? 'ghost' : 'ghost ghostBad');
      ghost.setAttribute('d', fillPath(cells));
    }
  }
  ov.lastChild.setAttribute('transform', 'translate(' + (drag.x - drag.gx) + ' ' + (drag.y - drag.gy) + ')');
}

// --- Züge (wie layDown / toTray / turn im Spiel) ---------------------------------------------
function settle(before, next, counts) {
  history.push(before);
  commit(next);
  if (counts) { moves++; totalMoves++; }
  if (isSolved(next)) { win(); return; }
  showHint();
}
function layDown(id, rot, at) {
  var before = placements, old = before[id];
  if (old.at === at && old.rot === rot) { showHint(); return; }
  laid = laid.filter(function (x) { return x !== id; }); laid.push(id);
  glintId = id;
  SF.sfx('ui', 0.8, 0.95 + Math.random() * 0.1);
  settle(before, withPiece(id, { rot: rot, at: at }), true);
  glintId = -1;
}
function toTray(id, rot) {
  var before = placements;
  if (rot === undefined) rot = before[id].rot;
  if (before[id].at < 0 && before[id].rot === rot) return;
  SF.sfx('ui', 0.45, 0.8);
  settle(before, withPiece(id, { rot: rot, at: -1 }), false);
}
function turn(id) {
  var before = placements, p = before[id], rot = (p.rot + 1) % 4;
  SF.sfx('ui', 0.5, 1.25);
  if (p.at < 0) { settle(before, withPiece(id, { rot: rot, at: -1 }), false); return; }
  var piece = lv.pieces[id], o = extent(rotated(piece.shape, p.rot)), nw = extent(rotated(piece.shape, rot));
  var ax = p.at % lv.w, ay = Math.floor(p.at / lv.w), cx = ax + Math.floor((o.w - nw.w) / 2), cy = ay + Math.floor((o.h - nw.h) / 2);
  var tries = [[cx, cy], [ax, ay], [cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]];
  for (var i = 0; i < tries.length; i++) {
    var x = tries[i][0], y = tries[i][1];
    if (x < 0 || y < 0 || x + nw.w > lv.w || y + nw.h > lv.h) continue;
    if (fits(before, id, rot, y * lv.w + x)) { layDown(id, rot, y * lv.w + x); return; }
  }
  toTray(id, rot);
}
function undo() {
  if (busy || solved || drag || !history.length) return;
  SF.ensureAudio(); SF.sfx('ui', 0.5);
  commit(history.pop());
  render();
  showHint();
}
$('undo').addEventListener('click', function () { user(); undo(); });
$('hintBtn').addEventListener('click', function () { user(); SF.ensureAudio(); SF.sfx('ui', 0.4, 1.1); showHint(true); });

// --- Ziehen und Antippen -----------------------------------------------------------------
function toBoard(clientX, clientY) {
  var ctm = svg.getScreenCTM();
  if (!ctm) return null;
  var pt = svg.createSVGPoint(); pt.x = clientX; pt.y = clientY;
  var p = pt.matrixTransform(ctm.inverse());
  return { x: p.x, y: p.y };
}
function toClient(x, y) {
  var ctm = svg.getScreenCTM(), pt = svg.createSVGPoint();
  pt.x = x; pt.y = y;
  var p = pt.matrixTransform(ctm);
  return { x: p.x, y: p.y };
}
svg.addEventListener('pointerdown', function (e) {
  if (!e.isPrimary || SF.paused()) return;
  user();
  if (busy || solved || drag || SF.endShown()) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  var p = toBoard(e.clientX, e.clientY);
  if (!p) return;
  var id = -1, from = 'board', gx = 0, gy = 0;
  var bx = Math.floor((p.x - lay.fx) / C), by = Math.floor((p.y - lay.fy) / C);
  if (bx >= 0 && by >= 0 && bx < lv.w && by < lv.h) {
    var owner = occupancy(placements)[by * lv.w + bx];
    if (owner >= 0) {
      id = owner;
      var at = placements[owner].at;
      gx = p.x - lay.fx - (at % lv.w) * C; gy = p.y - lay.fy - Math.floor(at / lv.w) * C;
    }
  } else {
    lv.pieces.forEach(function (piece) {
      if (id >= 0 || placements[piece.id].at >= 0) return;
      var s = curSlots[piece.id];
      if (p.x >= lay.tx + s.x - 6 && p.x <= lay.tx + s.x + s.side + 6 && p.y >= lay.ty + s.y - 6 && p.y <= lay.ty + s.y + s.side + 6) {
        id = piece.id; from = 'tray';
        var o = trayOrigin(curSlots, id, placements[id].rot);
        gx = (p.x - o.x) / TS; gy = (p.y - o.y) / TS;
      }
    });
  }
  if (id < 0) return;
  e.preventDefault();
  try { svg.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
  stopHand();
  drag = { pointerId: e.pointerId, id: id, from: from, x: p.x, y: p.y, sx: p.x, sy: p.y, gx: gx, gy: gy, moved: false };
  pressedId = id;
  SF.ensureAudio(); SF.sfx('ui', 0.3, 1.4);
  render();
});
svg.addEventListener('pointermove', function (e) {
  if (!drag || drag.pointerId !== e.pointerId || drag.auto) return;
  var p = toBoard(e.clientX, e.clientY);
  if (!p) return;
  var was = drag.moved;
  drag.x = p.x; drag.y = p.y;
  drag.moved = was || Math.hypot(p.x - drag.sx, p.y - drag.sy) > DRAG_MIN;
  if (drag.moved && !was) { pressedId = -1; render(); } else drawDrag();
});
function endDrag(e) {
  if (!drag || drag.pointerId !== e.pointerId || drag.auto) return;
  var d = drag;
  if (e.type === 'pointerup') {
    var p = toBoard(e.clientX, e.clientY);
    if (p) { d.x = p.x; d.y = p.y; d.moved = d.moved || Math.hypot(d.x - d.sx, d.y - d.sy) > DRAG_MIN; }
  }
  drag = null; pressedId = -1;
  if (solved) return;
  if (e.type !== 'pointerup' || SF.paused()) { render(); return; }
  if (!d.moved) { turn(d.id); return; }
  var rot = placements[d.id].rot, at = snapOf(d);
  if (at >= 0 && fits(placements, d.id, rot, at)) { layDown(d.id, rot, at); return; }
  var overFrame = d.x >= lay.fx && d.x <= lay.fx + lay.bw && d.y >= lay.fy && d.y <= lay.fy + lay.bh;
  if (overFrame) {
    SF.sfx('blocked', 0.5);
    render();
    var q = svg.querySelector('.quilt');
    if (q) { q.classList.remove('nudge'); void q.getBoundingClientRect(); q.classList.add('nudge'); }
    SF.hint(L.blocked);
    clearTimeout(hintT); hintT = setTimeout(function () { showHint(); }, 1800);
    return;
  }
  if (d.from === 'board') toTray(d.id); else render();
}
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);
svg.addEventListener('lostpointercapture', endDrag);

// --- Hinweis und Finger -------------------------------------------------------------------
var hand = $('hand'), handTok = 0;
function stopHand() { handTok++; hand.style.transition = ''; SF.handOff(); }
/** Mittelpunkt eines Stücks (Brettkoordinaten) im Korb bzw. im Rahmen. */
function piecePoint(id) {
  var p = placements[id], g = grabPoint(id, p.rot);
  if (p.at < 0) { var o = trayOrigin(curSlots, id, p.rot); return { x: o.x + g.x * TS, y: o.y + g.y * TS }; }
  return { x: lay.fx + (p.at % lv.w) * C + g.x, y: lay.fy + Math.floor(p.at / lv.w) * C + g.y };
}
function targetPoint(m) {
  var g = grabPoint(m.piece, m.rot);
  return { x: lay.fx + (m.at % lv.w) * C + g.x, y: lay.fy + Math.floor(m.at / lv.w) * C + g.y };
}
function trayPoint() { return { x: lay.tx + lay.tw / 2, y: lay.ty + (lay.side ? lay.vh / 2 - lay.ty : 50) }; }
function handLoop(a, b) {
  var tok = ++handTok;
  (function step() {
    if (tok !== handTok) return;
    var ca = toClient(a.x, a.y), cb = toClient(b.x, b.y);
    hand.style.transition = 'opacity .25s';
    SF.handAt(ca.x, ca.y, false);
    setTimeout(function () {
      if (tok !== handTok) return;
      hand.style.transition = 'opacity .25s,transform .9s cubic-bezier(.45,0,.3,1)';
      SF.handAt(cb.x, cb.y, false);
      setTimeout(function () {
        if (tok !== handTok) return;
        SF.handOff();
        setTimeout(step, 450);
      }, 1250);
    }, 450);
  })();
}
function showHint(now) {
  clearTimeout(hintT);
  stopHand();
  if (busy || solved || drag || SF.endShown()) { if (hintMove) { hintMove = null; render(); } return; }
  hintMove = nextMove(placements);
  render();
  if (!hintMove) return;
  var m = hintMove;
  if (m.kind === 'lift') SF.hint(L.hintLift);
  else if (moves === 0 && lvIdx === 0 && m.taps === 0) SF.hint(L.hintStart);
  else if (moves === 0 && lvIdx === 1) SF.hint(L.hintTurn);
  else SF.hint(m.taps ? L.hintTurn : L.hintDrag);
  hintT = setTimeout(function () {
    if (busy || solved || drag || SF.endShown()) return;
    var a = piecePoint(m.piece);
    if (m.kind === 'place' && m.taps) { var c = toClient(a.x, a.y); handTok++; hand.style.transition = ''; SF.handAt(c.x, c.y, true); }
    else handLoop(a, m.kind === 'place' ? targetPoint(m) : trayPoint());
  }, now || totalMoves === 0 ? 300 : 2600);
}

// --- Selbstspiel: dreht per Antippen und zieht das Stück sichtbar an seinen Platz ---------
/** Nächstes Bild; läuft auch weiter, wenn der Browser requestAnimationFrame drosselt (verdeckte Vorschau). */
function nextFrame(cb) {
  var to, raf, fired = false;
  function go() {
    if (fired) return;
    fired = true; clearTimeout(to); cancelAnimationFrame(raf);
    cb(performance.now());
  }
  raf = requestAnimationFrame(go);
  to = setTimeout(go, 70);
}
function autoDrag(m) {
  var id = m.piece, start = piecePoint(id), end = m.kind === 'place' ? targetPoint(m) : trayPoint(), g = grabPoint(id, placements[id].rot);
  busy = true; stopHand(); hintMove = null;
  drag = { auto: true, id: id, from: placements[id].at < 0 ? 'tray' : 'board', x: start.x, y: start.y, gx: g.x, gy: g.y, moved: true };
  SF.sfx('ui', 0.3, 1.4);
  render();
  var dur = 620 / SF.SPEED, t0 = performance.now(), elapsed = 0;
  function frame(now) {
    if (!drag || !drag.auto) return;
    if (!SF.paused()) elapsed += Math.min(90, now - t0);
    t0 = now;
    if (SF.paused()) { nextFrame(frame); return; }
    var t = Math.min(1, elapsed / dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    drag.x = start.x + (end.x - start.x) * e; drag.y = start.y + (end.y - start.y) * e;
    drawDrag();
    var c = toClient(drag.x, drag.y);
    SF.handAt(c.x, c.y, false);
    if (t < 1) { nextFrame(frame); return; }
    drag = null; busy = false;
    SF.handOff();
    if (m.kind === 'place') layDown(id, m.rot, m.at); else toTray(id);
  }
  nextFrame(frame);
}
function autoStep() {
  if (busy || solved || drag || SF.endShown()) return false;
  var m = nextMove(placements);
  if (!m) return false;
  if (m.kind === 'place' && m.taps) {
    stopHand();
    var a = piecePoint(m.piece), c = toClient(a.x, a.y);
    SF.handAt(c.x, c.y, true);
    pressedId = m.piece; render();
    setTimeout(function () { if (drag) return; pressedId = -1; if (!solved && !busy && !SF.paused()) turn(m.piece); }, 320 / SF.SPEED);
    return 'turn';
  }
  autoDrag(m);
  return 'drag';
}
var IDLE_FIRST = SF.QA ? 700 : 5000, IDLE_NEXT = SF.QA ? 700 : 1500, IDLE_TURN = SF.QA ? 450 : 800;
function user() { idle(); }
function idle(delay) { clearTimeout(idleT); idleT = setTimeout(tick, delay || IDLE_FIRST); }
function tick() {
  if (SF.paused() || SF.endShown()) { idle(IDLE_NEXT); return; }
  var did = autoStep();
  idle(did === 'turn' ? IDLE_TURN : IDLE_NEXT);
}

// --- Gewonnen: der Abschluss wie im Spiel (makeFinale) ----------------------------------------
function makeFinale(pl, last, seed) {
  var bw = lv.w * C, bh = lv.h * C;
  var mid = function (id) {
    var p = pl[id], cells = rotated(lv.pieces[id].shape, p.rot), sx = 0, sy = 0;
    cells.forEach(function (c) { sx += c[0]; sy += c[1]; });
    return [(p.at % lv.w) + sx / cells.length + 0.5, Math.floor(p.at / lv.w) + sy / cells.length + 0.5];
  };
  var from = last >= 0 ? mid(last) : [lv.w / 2, lv.h / 2];
  var dist = lv.pieces.map(function (p) { var m = mid(p.id); return Math.hypot(m[0] - from[0], m[1] - from[1]); });
  var far = Math.max.apply(null, [1].concat(dist));
  var a = (seed * 7919 + 13) >>> 0;
  var rnd = function () {
    a = (a + 0x6d2b79f5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  var reach = Math.max(bw, bh), fabrics = [], kinds = ['square', 'star', 'triangle', 'button', 'square', 'star'];
  lv.pieces.forEach(function (p) { var f = p.fabric % FABRIC_LOOKS.length; if (fabrics.indexOf(f) < 0) fabrics.push(f); });
  var scraps = [];
  for (var i = 0; i < 34; i++) {
    var up = -(0.12 + 0.5 * rnd()) * bh - 30;
    scraps.push({ x: bw / 2 + (rnd() - 0.5) * bw * 0.7, y: bh / 2 + (rnd() - 0.5) * bh * 0.3, dx: (rnd() < 0.5 ? 1 : -1) * (0.1 + 0.75 * rnd()) * reach, up: up,
      fall: (0.35 + 0.75 * rnd()) * bh, rot: (rnd() * 2 - 1) * 620, size: 22 + rnd() * 20, kind: kinds[i % kinds.length], fabric: fabrics[i % fabrics.length],
      delay: 1400 + Math.round(rnd() * 130), ms: 1150 + Math.round(rnd() * 250) });
  }
  var twinkles = [];
  for (var k = 0; k < 11; k++) twinkles.push({ x: (0.06 + 0.88 * rnd()) * bw, y: (0.06 + 0.88 * rnd()) * bh, size: 16 + rnd() * 20, delay: 420 + k * 185 + Math.round(rnd() * 110) });
  return { delays: dist.map(function (d) { return Math.round((d / far) * 520); }), scraps: scraps, twinkles: twinkles };
}
function finaleOutside() {
  var bw = lay.bw, bh = lay.bh, h = '<g class="finale"><g transform="translate(' + bw / 2 + ' ' + bh / 2 + ')"><circle class="ring" r="' + Math.hypot(bw, bh) / 2 + '"/></g>';
  finale.twinkles.forEach(function (tw) {
    h += '<g transform="translate(' + tw.x + ' ' + tw.y + ') scale(' + tw.size + ')"><path d="' + STAR + '" class="twinkle" style="animation-delay:' + tw.delay + 'ms"/></g>';
  });
  finale.scraps.forEach(function (sc) {
    var look = FABRIC_LOOKS[sc.fabric], r = sc.size / 2, body;
    if (sc.kind === 'star') body = '<path d="' + STAR + '" transform="scale(' + r * 1.25 + ')" class="scrapStar"/>';
    else if (sc.kind === 'button') body = '<circle r="' + r * 0.8 + '" fill="' + look.base + '" stroke="' + look.deep + '" stroke-width="2.5"/><circle r="' + r * 0.5 + '" fill="none" stroke="' + look.light + '" stroke-opacity=".7" stroke-width="1.6"/>' +
      '<circle cx="' + -r * 0.2 + '" r="' + r * 0.11 + '" fill="' + look.deep + '"/><circle cx="' + r * 0.2 + '" r="' + r * 0.11 + '" fill="' + look.deep + '"/>';
    else body = '<path d="' + (sc.kind === 'square' ? 'M' + -r + ' ' + -r + 'h' + sc.size + 'v' + sc.size + 'h' + -sc.size + 'Z' : 'M' + -r + ' ' + r + 'L0 ' + -r + 'L' + r + ' ' + r + 'Z') +
      '" fill="url(#pwf' + sc.fabric + ')" stroke="' + look.deep + '" stroke-width="1.6" stroke-linejoin="round"/>';
    h += '<g transform="translate(' + sc.x + ' ' + sc.y + ')"><g class="scrapX" style="--dx:' + sc.dx + 'px;--up:' + sc.up + 'px;--fall:' + sc.fall + 'px;--rot:' + sc.rot + 'deg;--at:' + sc.delay + 'ms;--ms:' + sc.ms + 'ms">' +
      '<g class="scrapY"><g class="scrapSpin">' + body + '</g></g></g></g>';
  });
  return h + '</g>';
}
function win() {
  solved = true; hintMove = null; drag = null;
  stopHand(); clearTimeout(hintT);
  finale = makeFinale(placements, laid.length ? laid[laid.length - 1] : -1, lvIdx);
  svg.classList.add('solved');
  render();
  [0, 1, 2, 3, 4].forEach(function (k) { setTimeout(function () { SF.sfx('bell' + k, 0.42, 1); }, 100 + k * 170); });
  SF.praise(Math.min(5, 2 + lvIdx + (moves <= lv.pieces.length ? 1 : 0)), 0, true);
  SF.hint('<b>' + L.won + '</b>');
  if (lvIdx < LEVELS.length - 1) {
    nextT = setTimeout(function () { $('pw').classList.add('swap'); }, 2500 / SF.SPEED);
    nextT = setTimeout(function () { startLevel(lvIdx + 1); idle(IDLE_NEXT); }, 2850 / SF.SPEED);
  } else {
    SF.cleared({ level: LEVELS.length, moves: totalMoves });
    nextT = setTimeout(function () { SF.showEnd(L.endTitle); SF.sfx('bell4', 0.5); }, 2700 / SF.SPEED);
  }
}

// --- Größe --------------------------------------------------------------------------------
var pw = $('pw'), side = document.querySelector('.pw-side');
SF.onResize = function () {
  if (!lv) return;
  var st = $('stage').getBoundingClientRect(), land = document.documentElement.classList.contains('landscape');
  var room = st.height - 40; // Polster oben/unten (unten Platz für den JOCULUS-Schriftzug)
  $('mast').classList.add('off');
  var availW, availH;
  if (land) {
    var sideW = Math.min(170, st.width * 0.26);
    availW = Math.min(st.width - 20 - 20 - sideW - 12, 760);
    availH = room - 30;
  } else {
    availW = Math.min(st.width - 20 - 20, 460);
    availH = room - 20 - 24 - 62;
  }
  chooseLayout(availW, availH, land);
  var vw = lay.vw + PAD * 2, vh = lay.vh + PAD * 2;
  svg.setAttribute('viewBox', -PAD + ' ' + -PAD + ' ' + vw + ' ' + vh);
  svg.setAttribute('width', Math.floor(vw * scale));
  svg.setAttribute('height', Math.floor(vh * scale));
  render();
  // Nachmessen: ragt die Tafel über die Bühne, das Brett verkleinern
  var over = pw.offsetHeight - room;
  if (over > 0) {
    scale = Math.max(0.2, scale * (vh * scale - over) / (vh * scale));
    svg.setAttribute('width', Math.floor(vw * scale));
    svg.setAttribute('height', Math.floor(vh * scale));
  }
  root.setProperty('--pww', pw.offsetWidth + 'px');
  // Titelbild wie im Spiel, wenn im Hochformat Platz übrig ist
  var spare = land ? 0 : room - pw.offsetHeight - 12;
  $('mast').classList.toggle('off', spare < 96);
  root.setProperty('--mast', Math.min(150, Math.floor(spare)) + 'px');
  if (!busy && !drag && !solved) showHint(true);
};
SF.onPause = function () { clearTimeout(idleT); };
SF.onResume = function () { idle(); };
SF.onReplay = function () { clearTimeout(nextT); totalMoves = 0; startLevel(0); idle(); };

totalMoves = 0;
startLevel(0);
requestAnimationFrame(function () { SF.ready(); });
idle();
window.__sfQA.state = function () {
  return { level: lvIdx + 1, placements: placements.map(function (p) { return [p.rot, p.at]; }), moves: totalMoves, solved: solved, end: SF.endShown(), hint: hintMove };
};
})();
