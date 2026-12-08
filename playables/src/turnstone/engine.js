/* Turnstone – Reversi: Regeln und Gegner für die spielbaren Anzeigen.
 * Brett 8×8, Index = Reihe*8 + Spalte, Reihe 0 = „1“ (oben), Spalte 0 = „a“.
 * Zellen: 1 Schwarz, -1 Weiß, 0 leer. Wie im Spiel (core/rules.gd):
 *  - mask: nur diese Felder gehören zum Brett, alle anderen sind Löcher
 *  - rock: neutraler Fels, gehört niemandem, unterbricht jede Reihe
 *  - anchor: Stein einer Farbe, der nie umgedreht wird, aber selbst einschließt
 * Die Engine der App ist nativ (GDExtension) und läuft nicht im Browser; diese hier ist ein eigener,
 * kleiner Alpha-Beta-Sucher mit Bewertung aus der Brettform. */
var TS = (function () {
  'use strict';
  var DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]];
  var COLS = 'abcdefgh';

  function sq(name) { return (parseInt(name.slice(1), 10) - 1) * 8 + COLS.indexOf(name[0]); }
  function name(i) { return COLS[i % 8] + (Math.floor(i / 8) + 1); }
  function list(s) { return (s || '').split(/\s+/).filter(Boolean).map(sq); }

  /** Stellung aus einer Beschreibung wie in data/journey.json. */
  function create(def) {
    def = def || {};
    var b = { cells: new Array(64).fill(0), mask: new Array(64).fill(true), rock: new Array(64).fill(false),
      anchor: new Array(64).fill(false), turn: def.turn || 1 };
    if (def.mask) for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) b.mask[r * 8 + c] = def.mask[r][c] === '#';
    list(def.rocks).forEach(function (i) { b.rock[i] = true; });
    list(def.black || 'e4 d5').forEach(function (i) { b.cells[i] = 1; });
    list(def.white || 'd4 e5').forEach(function (i) { b.cells[i] = -1; });
    list(def.anchors).forEach(function (i) { b.anchor[i] = true; });
    b.weights = weights(b);
    return b;
  }

  function clone(b) {
    return { cells: b.cells.slice(), mask: b.mask, rock: b.rock, anchor: b.anchor, turn: b.turn, weights: b.weights };
  }

  function open(b, r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8 && b.mask[r * 8 + c] && !b.rock[r * 8 + c]; }

  /** Steine, die ein Zug von `side` auf `i` umdreht (leer = kein gültiger Zug). */
  function flips(b, i, side) {
    if (!b.mask[i] || b.rock[i] || b.cells[i] !== 0) return [];
    var out = [], r0 = Math.floor(i / 8), c0 = i % 8;
    for (var d = 0; d < 8; d++) {
      var dr = DIRS[d][0], dc = DIRS[d][1], r = r0 + dr, c = c0 + dc, run = [];
      while (open(b, r, c) && b.cells[r * 8 + c] === -side && !b.anchor[r * 8 + c]) { run.push(r * 8 + c); r += dr; c += dc; }
      if (run.length && open(b, r, c) && b.cells[r * 8 + c] === side) for (var k = 0; k < run.length; k++) out.push(run[k]);
    }
    return out;
  }

  /** Alle gültigen Züge: [{ sq, flips }]. */
  function moves(b, side) {
    var out = [];
    for (var i = 0; i < 64; i++) {
      if (b.cells[i] !== 0 || !b.mask[i] || b.rock[i]) continue;
      var f = flips(b, i, side);
      if (f.length) out.push({ sq: i, flips: f });
    }
    return out;
  }

  function hasMove(b, side) {
    for (var i = 0; i < 64; i++) if (b.cells[i] === 0 && b.mask[i] && !b.rock[i] && flips(b, i, side).length) return true;
    return false;
  }

  /** Zug ausführen (verändert b), gibt die umgedrehten Steine zurück. Danach ist der Gegner am Zug. */
  function play(b, i, side) {
    var f = flips(b, i, side);
    if (!f.length) return null;
    b.cells[i] = side;
    for (var k = 0; k < f.length; k++) b.cells[f[k]] = side;
    b.turn = -side;
    return f;
  }

  function count(b) {
    var black = 0, white = 0, empty = 0;
    for (var i = 0; i < 64; i++) {
      if (!b.mask[i] || b.rock[i]) continue;
      if (b.cells[i] === 1) black++; else if (b.cells[i] === -1) white++; else empty++;
    }
    return { black: black, white: white, empty: empty };
  }

  /** Wer ist als Nächstes am Zug? 0 = Partie vorbei. Setzt b.turn, gibt zurück, ob gepasst wurde. */
  function advance(b) {
    if (hasMove(b, b.turn)) return { turn: b.turn, passed: false };
    if (hasMove(b, -b.turn)) { b.turn = -b.turn; return { turn: b.turn, passed: true }; }
    b.turn = 0;
    return { turn: 0, passed: false };
  }

  /* ---------- Bewertung aus der Brettform ----------
   * Ein Feld, an dem eine Linie endet (Rand, Loch oder Fels), ist schwerer umzudrehen. Endet auf allen vier
   * Achsen eine Linie, ist es eine echte Ecke: einmal gesetzt, bleibt der Stein für immer. Felder neben
   * einer freien Ecke sind gefährlich, weil sie dem Gegner die Ecke öffnen. */
  var END_VALUE = [0, 2, 4, 6, 34];
  function weights(b) {
    var w = new Array(64).fill(0), corner = new Array(64).fill(false);
    for (var i = 0; i < 64; i++) {
      if (!b.mask[i] || b.rock[i]) continue;
      var r = Math.floor(i / 8), c = i % 8, ends = 0;
      for (var a = 0; a < 8; a += 2) {
        var d1 = DIRS[a], d2 = DIRS[a + 1];
        if (!open(b, r + d1[0], c + d1[1]) || !open(b, r + d2[0], c + d2[1])) ends++;
      }
      w[i] = END_VALUE[ends];
      corner[i] = ends === 4;
    }
    var near = [];
    for (var j = 0; j < 64; j++) {
      near.push([]);
      if (!corner[j]) continue;
      var rj = Math.floor(j / 8), cj = j % 8;
      for (var d = 0; d < 8; d++) {
        var rr = rj + DIRS[d][0], cc = cj + DIRS[d][1];
        if (!open(b, rr, cc) || corner[rr * 8 + cc]) continue;
        var diag = DIRS[d][0] !== 0 && DIRS[d][1] !== 0;
        near[j].push({ sq: rr * 8 + cc, pen: diag ? 18 : 9 });
      }
    }
    return { base: w, corner: corner, near: near };
  }

  function evaluate(b, side) {
    var W = b.weights, s = 0, i, cells = b.cells;
    for (i = 0; i < 64; i++) {
      var v = cells[i];
      if (!v) continue;
      s += (b.anchor[i] ? 6 : W.base[i]) * v;
    }
    for (i = 0; i < 64; i++) {
      if (!W.corner[i] || cells[i] !== 0) continue;
      var n = W.near[i];
      for (var k = 0; k < n.length; k++) { var o = cells[n[k].sq]; if (o) s -= n[k].pen * o; }
    }
    s *= side;
    var my = moves(b, side).length, op = moves(b, -side).length;
    s += 5 * (my - op);
    if (my === 0 && op === 0) { var c = count(b); return 10000 * Math.sign((c.black - c.white) * side) + (c.black - c.white) * side; }
    return s;
  }

  function finalScore(b, side, misere) {
    var c = count(b), diff = (c.black - c.white) * side;
    if (misere) diff = -diff;
    return 10000 * Math.sign(diff) + diff;
  }

  /* ---------- Suche ---------- */
  function order(b, list, side) {
    var W = b.weights;
    return list.sort(function (x, y) { return (W.base[y.sq] - W.base[x.sq]) || (y.flips.length - x.flips.length); });
  }

  function negamax(b, side, depth, alpha, beta, ctx, passed) {
    ctx.nodes++;
    var c = null;
    if (depth <= 0 || ctx.nodes > ctx.limit) {
      if (ctx.exact) { c = count(b); if (c.empty === 0) return finalScore(b, side, ctx.misere); }
      return ctx.misere ? -evaluate(b, side) : evaluate(b, side);
    }
    var list = moves(b, side);
    if (!list.length) {
      if (passed) return finalScore(b, side, ctx.misere);
      return -negamax(b, -side, depth, -beta, -alpha, ctx, true);
    }
    order(b, list, side);
    var best = -Infinity;
    for (var k = 0; k < list.length; k++) {
      var m = list[k];
      b.cells[m.sq] = side;
      for (var f = 0; f < m.flips.length; f++) b.cells[m.flips[f]] = side;
      var v = -negamax(b, -side, depth - 1, -beta, -alpha, ctx, false);
      b.cells[m.sq] = 0;
      for (f = 0; f < m.flips.length; f++) b.cells[m.flips[f]] = -side;
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  /** Bewertet alle Züge. opts: depth, exactAt (bei so wenigen freien Feldern wird bis zum Ende gerechnet),
   *  limit (Knotenzahl), misere (weniger Steine gewinnt). */
  function scoreMoves(b, side, opts) {
    opts = opts || {};
    var list = moves(b, side), empty = count(b).empty;
    var exact = empty <= (opts.exactAt || 0);
    var depth = exact ? empty : (opts.depth || 2);
    var ctx = { nodes: 0, limit: opts.limit || 200000, exact: exact, misere: !!opts.misere };
    var work = clone(b);
    order(work, list, side);
    list.forEach(function (m) {
      work.cells[m.sq] = side;
      m.flips.forEach(function (f) { work.cells[f] = side; });
      m.score = -negamax(work, -side, depth - 1, -Infinity, Infinity, ctx, false);
      work.cells[m.sq] = 0;
      m.flips.forEach(function (f) { work.cells[f] = -side; });
    });
    return list;
  }

  /** Bester Zug (für Tipp und Gegner). noise > 0 macht den Gegner menschlicher: er wählt dann zufällig
   *  unter den Zügen, die höchstens `noise` Punkte schlechter sind als der beste. */
  function choose(b, side, opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var list = scoreMoves(b, side, opts);
    if (!list.length) return null;
    list.sort(function (x, y) { return y.score - x.score; });
    if (opts.noise) {
      var top = list[0].score;
      var near = list.filter(function (m) { return top - m.score <= opts.noise && Math.abs(m.score) < 5000; });
      if (near.length > 1) return near[Math.floor(rng() * near.length)];
    }
    return list[0];
  }

  return { create: create, clone: clone, flips: flips, moves: moves, hasMove: hasMove, play: play, count: count,
    advance: advance, choose: choose, scoreMoves: scoreMoves, sq: sq, name: name };
})();
if (typeof module !== 'undefined') module.exports = TS;
