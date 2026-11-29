/*
 * Mühle-Regeln für die spielbare Anzeige „Partie“ (Playable Ad): eine ganze Partie
 * klassische Mühle (9 Steine, Springen ab 3) vom leeren Brett, Weiß (Spieler) beginnt.
 *
 * Gleiche Nummerierung wie lib/game/constants.ts: 0-7 äußerer Ring, 8-15 mittlerer,
 * 16-23 innerer, jeweils oben links beginnend im Uhrzeigersinn. ADJACENCY und
 * MILL_LINES sind 1:1 von dort übernommen (test.cjs prüft das).
 *
 * Läuft im Browser (window.MuehleEngine) und unter Node (module.exports) für die Tests.
 */
(function (root) {
  'use strict';

  var ADJACENCY = {
    0: [1, 7], 1: [0, 2, 9], 2: [1, 3], 3: [2, 4, 11], 4: [3, 5], 5: [4, 6, 13], 6: [5, 7], 7: [0, 6, 15],
    8: [9, 15], 9: [1, 8, 10, 17], 10: [9, 11], 11: [3, 10, 12, 19], 12: [11, 13], 13: [5, 12, 14, 21], 14: [13, 15], 15: [7, 8, 14, 23],
    16: [17, 23], 17: [9, 16, 18], 18: [17, 19], 19: [11, 18, 20], 20: [19, 21], 21: [13, 20, 22], 22: [21, 23], 23: [15, 16, 22],
  };

  var MILL_LINES = [
    [0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 0],
    [8, 9, 10], [10, 11, 12], [12, 13, 14], [14, 15, 8],
    [16, 17, 18], [18, 19, 20], [20, 21, 22], [22, 23, 16],
    [1, 9, 17], [3, 11, 19], [5, 13, 21], [7, 15, 23],
  ];

  /** Knotenkoordinaten (0..1) des klassischen Bretts, aus lib/utils/boardCoordinates.ts. */
  var COORDS = [
    [0.08, 0.08], [0.5, 0.08], [0.92, 0.08], [0.92, 0.5], [0.92, 0.92], [0.5, 0.92], [0.08, 0.92], [0.08, 0.5],
    [0.22, 0.22], [0.5, 0.22], [0.78, 0.22], [0.78, 0.5], [0.78, 0.78], [0.5, 0.78], [0.22, 0.78], [0.22, 0.5],
    [0.36, 0.36], [0.5, 0.36], [0.64, 0.36], [0.64, 0.5], [0.64, 0.64], [0.5, 0.64], [0.36, 0.64], [0.36, 0.5],
  ];

  function other(color) { return color === 'W' ? 'B' : 'W'; }

  function count(board, color) {
    var n = 0;
    for (var i = 0; i < 24; i++) if (board[i] === color) n++;
    return n;
  }

  /** Mühlen-Linien durch `pos`, die vollständig in der Farbe des Steins auf `pos` sind. */
  function millsAt(board, pos) {
    var c = board[pos];
    if (!c) return [];
    return MILL_LINES.filter(function (l) {
      return l.indexOf(pos) >= 0 && board[l[0]] === c && board[l[1]] === c && board[l[2]] === c;
    });
  }

  function inMill(board, pos) { return millsAt(board, pos).length > 0; }

  /** Steine von `color`, die geschlagen werden dürfen: nicht in einer Mühle – außer alle stehen in Mühlen. */
  function removable(board, color) {
    var all = [], free = [];
    for (var i = 0; i < 24; i++) {
      if (board[i] !== color) continue;
      all.push(i);
      if (!inMill(board, i)) free.push(i);
    }
    return free.length ? free : all;
  }

  function canFly(board, color) { return count(board, color) <= 3; }

  /** Zielfelder eines Steins in der Zugphase (Springen ab drei Steinen). */
  function targets(board, from) {
    var c = board[from];
    if (!c) return [];
    if (canFly(board, c)) {
      var all = [];
      for (var i = 0; i < 24; i++) if (!board[i]) all.push(i);
      return all;
    }
    return ADJACENCY[from].filter(function (p) { return !board[p]; });
  }

  /** Alle Züge einer Farbe: {from, to}; from = null beim Setzen. */
  function moves(board, color, phase) {
    var list = [];
    if (phase === 'place') {
      for (var i = 0; i < 24; i++) if (!board[i]) list.push({ from: null, to: i });
      return list;
    }
    for (var f = 0; f < 24; f++) {
      if (board[f] !== color) continue;
      targets(board, f).forEach(function (t) { list.push({ from: f, to: t }); });
    }
    return list;
  }

  function apply(board, move, color) {
    var b = board.slice();
    if (move.from != null) b[move.from] = null;
    b[move.to] = color;
    return b;
  }

  /** Schließt der Zug eine Mühle? */
  function closesMill(board, move, color) {
    return inMill(apply(board, move, color), move.to);
  }

  /** Alle Züge, die sofort eine Mühle schließen. */
  function solutions(board, color, phase) {
    return moves(board, color, phase).filter(function (m) { return closesMill(board, m, color); });
  }

  /** Kreuzungspunkte (4 Nachbarn) sind beim Setzen am wertvollsten. */
  function degree(p) { return ADJACENCY[p].length; }

  /** Phase einer Farbe in der Partie: Setzen, solange Vorrat da ist. */
  function phaseOf(supply, color) { return supply[color] > 0 ? 'place' : 'move'; }

  /** Offene Zweier einer Farbe: Linien mit zwei eigenen Steinen und einem freien Feld. */
  function openTwos(board, color) {
    var n = 0;
    MILL_LINES.forEach(function (l) {
      var own = 0, empty = 0;
      l.forEach(function (p) { if (board[p] === color) own++; else if (!board[p]) empty++; });
      if (own === 2 && empty === 1) n++;
    });
    return n;
  }

  /**
   * Zug für eine Farbe in der Partie. Reihenfolge der Prioritäten: Mühle schließen,
   * Mühle des Gegners blockieren, eigene offene Zweier bauen (Doppeldrohung extra),
   * keine Mühle des Gegners freigeben, Kreuzungspunkte bevorzugen.
   * opts.sloppy: Blocken wird übersehen (der Computer soll schlagbar bleiben).
   * opts.noise: Zufallsanteil (0 = deterministisch, für Hinweise und Tests).
   */
  function bestMove(board, color, supply, opts) {
    opts = opts || {};
    var rnd = opts.rnd || Math.random;
    var phase = phaseOf(supply, color), foe = other(color), foePhase = phaseOf(supply, foe);
    var list = moves(board, color, phase);
    if (!list.length) return null;
    var threats = foeThreats(board, foe, foePhase);
    var best = null, bestScore = -Infinity;
    list.forEach(function (m, i) {
      var after = apply(board, m, color);
      var score = 0;
      if (inMill(after, m.to)) score += 100;
      if (!opts.sloppy && threats.indexOf(m.to) >= 0) score += 50;
      var twos = 0;
      MILL_LINES.forEach(function (l) {
        if (l.indexOf(m.to) < 0) return;
        var own = 0, empty = 0;
        l.forEach(function (p) { if (after[p] === color) own++; else if (!after[p]) empty++; });
        if (own === 2 && empty === 1) twos++;
      });
      score += twos * 6 + (twos >= 2 ? 12 : 0);
      if (m.from != null) {
        // Ein Stein, der eine Mühle des Gegners frei macht, wäre ein Geschenk.
        if (foeThreats(after, foe, foePhase).length > threats.length) score -= 20;
        // Eine eigene Mühle öffnen, um sie im nächsten Zug wieder zu schließen.
        if (inMill(board, m.from) && !inMill(after, m.to) && foeCanReach(after, m.from, foe, foePhase) === false) score += 8;
      }
      if (phase === 'place') score += degree(m.to) - 2;
      score += (opts.noise || 0) * rnd();
      score -= i * 0.0001;
      if (score > bestScore) { bestScore = score; best = m; }
    });
    return best;
  }

  /** Felder, auf denen `color` mit dem nächsten Zug eine Mühle schließen könnte. */
  function foeThreats(board, color, phase) {
    var seen = {};
    solutions(board, color, phase).forEach(function (m) { seen[m.to] = true; });
    return Object.keys(seen).map(Number);
  }

  /** Kann `color` das Feld `p` im nächsten Zug besetzen? */
  function foeCanReach(board, p, color, phase) {
    if (phase === 'place' || canFly(board, color)) return true;
    return ADJACENCY[p].some(function (q) { return board[q] === color; });
  }

  /** Welchen Stein von `victim` schlagen? Bevorzugt Steine aus offenen Zweiern, dann bewegliche. */
  function chooseRemoval(board, victim) {
    var list = removable(board, victim), best = list[0], bestScore = -Infinity;
    list.forEach(function (p) {
      var after = board.slice(); after[p] = null;
      var score = (openTwos(board, victim) - openTwos(after, victim)) * 10 + ADJACENCY[p].filter(function (q) { return !board[q]; }).length;
      if (score > bestScore) { bestScore = score; best = p; }
    });
    return best;
  }

  /**
   * Ist die Partie nach einem Zug von `mover` vorbei? Gibt den Sieger zurück oder null.
   * Verliert, wer weniger als drei Steine (Brett + Vorrat) hat oder in der Zugphase nicht ziehen kann.
   */
  function winner(board, supply, mover) {
    var foe = other(mover);
    if (count(board, foe) + supply[foe] < 3) return mover;
    if (supply[foe] === 0 && !moves(board, foe, 'move').length) return mover;
    return null;
  }

  function emptyBoard() { var b = []; for (var i = 0; i < 24; i++) b.push(null); return b; }

  var api = {
    ADJACENCY: ADJACENCY, MILL_LINES: MILL_LINES, COORDS: COORDS,
    other: other, count: count, millsAt: millsAt, inMill: inMill,
    removable: removable, canFly: canFly, targets: targets, moves: moves, apply: apply,
    closesMill: closesMill, solutions: solutions,
    phaseOf: phaseOf, openTwos: openTwos, bestMove: bestMove, chooseRemoval: chooseRemoval, winner: winner, emptyBoard: emptyBoard,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MuehleEngine = api;
})(this);
