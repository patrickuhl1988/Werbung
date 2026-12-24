/* Pizza Mafia: Quattro – Regelkern „Abkassieren" als kleine JS-Fassung von game/scripts/core/q_rules.gd, q_state.gd und q_ai.gd.
   Umfang der Anzeigen: Rasterbrett (Küche 7×6, Villa 9×5 mit Ehrenplätzen), normale Steine, Chili, Goldstück,
   Relikte eroeffnungsangebot / kettenraucher / schiefer_turm / krumme_geschaefte / eckensteher, Regelbruch der Donna (5 Punkte Vorsprung, nie zweimal dieselbe Spalte).
   Zellen sind spaltenweise nummeriert: idx = c * rows + r, r = 0 ist unten. */
var QE = (function () {
  'use strict';
  var EMPTY = 0, K_NORMAL = 0, K_CHILI = 3, K_GOLD = 4;
  var DIRS = [[1, 0, 'h'], [0, 1, 'v'], [1, 1, 'd'], [1, -1, 'd']];
  var geoCache = {};

  function geo(cols, rows) {
    var key = cols + 'x' + rows;
    if (geoCache[key]) return geoCache[key];
    var n = cols * rows, fwd = [], bwd = [], types = [], k, c, r, i;
    function step(c, r, dc, dr) { var c2 = c + dc, r2 = r + dr; return (c2 < 0 || c2 >= cols || r2 < 0 || r2 >= rows) ? -1 : c2 * rows + r2; }
    for (k = 0; k < DIRS.length; k++) {
      var f = new Int16Array(n), b = new Int16Array(n);
      for (c = 0; c < cols; c++) for (r = 0; r < rows; r++) {
        i = c * rows + r; f[i] = step(c, r, DIRS[k][0], DIRS[k][1]); b[i] = step(c, r, -DIRS[k][0], -DIRS[k][1]);
      }
      fwd.push(f); bwd.push(b); types.push(DIRS[k][2]);
    }
    var neigh = [];
    for (i = 0; i < n; i++) {
      var list = [];
      for (k = 0; k < fwd.length; k++) { [fwd[k][i], bwd[k][i]].forEach(function (t) { if (t >= 0 && list.indexOf(t) < 0) list.push(t); }); }
      neigh.push(list);
    }
    var windows = [], wtypes = [];
    for (k = 0; k < fwd.length; k++) for (i = 0; i < n; i++) {
      var w = [i], cur = i;
      for (var s = 0; s < 3; s++) { cur = fwd[k][cur]; if (cur < 0) break; w.push(cur); }
      if (w.length === 4) { windows.push(w); wtypes.push(types[k]); }
    }
    return (geoCache[key] = { cols: cols, rows: rows, n: n, fwd: fwd, bwd: bwd, types: types, neigh: neigh, windows: windows, wtypes: wtypes });
  }

  /* Stellung aus Textzeilen (oberste Reihe zuerst): . leer · s Salami · o Olive · C/c Chili · G/g Goldstück (groß = Salami). */
  var CHARS = { s: [1, K_NORMAL], o: [2, K_NORMAL], C: [1, K_CHILI], c: [2, K_CHILI], G: [1, K_GOLD], g: [2, K_GOLD] };

  function create(o) {
    o = o || {};
    var cols = o.cols || 7, rows = o.rows || 6, n = cols * rows;
    var supply = o.stones == null ? 20 : o.stones;
    var st = {
      cols: cols, rows: rows, n: n, owner: new Uint8Array(n), kind: new Uint8Array(n),
      scores: [o.score0 || 0, o.score1 || 0], stones: [supply, o.stones1 == null ? supply : o.stones1],
      specials: [(o.specials0 || []).slice(), (o.specials1 || []).slice()],
      relics: [(o.relics0 || []).slice(), (o.relics1 || []).slice()],
      ownMoves: [0, 0], coups: [0, 0], toMove: o.starter || 0, ply: 0, target: o.target || 16,
      boss: o.boss || '', winner: -1, lastCol: [-1, -1], honor: [], solo: !!o.solo
    };
    (o.honor || []).forEach(function (h) { st.honor.push(h[0] * rows + h[1]); });
    if (st.boss === 'donna') st.scores[1] += 5;
    if (o.board) {
      for (var y = 0; y < o.board.length; y++) for (var c = 0; c < cols; c++) {
        var ch = CHARS[o.board[y].charAt(c)];
        if (ch) { var i = c * rows + (o.board.length - 1 - y); st.owner[i] = ch[0]; st.kind[i] = ch[1]; }
      }
    }
    return st;
  }

  function clone(st) {
    return {
      cols: st.cols, rows: st.rows, n: st.n, owner: st.owner.slice(), kind: st.kind.slice(),
      scores: st.scores.slice(), stones: st.stones.slice(), specials: [st.specials[0].slice(), st.specials[1].slice()],
      relics: st.relics, ownMoves: st.ownMoves.slice(), coups: st.coups.slice(), toMove: st.toMove, ply: st.ply,
      target: st.target, boss: st.boss, winner: st.winner, lastCol: st.lastCol.slice(), honor: st.honor, solo: st.solo
    };
  }

  function height(st, c) { var b = c * st.rows, r = 0; while (r < st.rows && st.owner[b + r] !== EMPTY) r++; return r; }
  function isFull(st, c) { return st.owner[c * st.rows + st.rows - 1] !== EMPTY; }
  function hasRelic(st, p, id) { return st.relics[p].indexOf(id) >= 0; }
  function hasRule(st, p, id) { return p === 1 && st.boss === id; }

  function colOrder(cols) {
    var mid = cols >> 1, out = [mid];
    for (var d = 1; d < cols; d++) { if (mid - d >= 0) out.push(mid - d); if (mid + d < cols) out.push(mid + d); }
    return out;
  }

  function legalMoves(st, withSpecials) {
    var out = [];
    if (st.winner >= 0) return out;
    var p = st.toMove, order = colOrder(st.cols), k;
    if (st.stones[p] > 0) {
      for (k = 0; k < order.length; k++) if (!isFull(st, order[k])) out.push({ t: 'd', c: order[k], s: 0 });
      if (withSpecials !== false) {
        var seen = [];
        st.specials[p].forEach(function (s) {
          if (seen.indexOf(s) >= 0) return; seen.push(s);
          for (var j = 0; j < order.length; j++) if (!isFull(st, order[j])) out.push({ t: 'd', c: order[j], s: s });
        });
      }
    }
    if (hasRule(st, p, 'donna') && st.lastCol[p] >= 0) {
      var other = out.filter(function (m) { return m.c !== st.lastCol[p]; });
      if (other.length) out = other;
    }
    if (!out.length) out.push({ t: 'pass' });
    return out;
  }

  function ev(st, list, e) {
    if (!list) return;
    e.owner = st.owner.slice(); e.kind = st.kind.slice(); e.scores = st.scores.slice();
    list.push(e);
  }

  function matches(st, i, code) { return st.owner[i] === code; }

  function findLines(st) {
    var g = geo(st.cols, st.rows), out = [[], []];
    for (var p = 0; p < 2; p++) {
      var code = p + 1;
      for (var k = 0; k < g.fwd.length; k++) {
        var f = g.fwd[k], b = g.bwd[k];
        for (var i = 0; i < g.n; i++) {
          if (!matches(st, i, code)) continue;
          var pv = b[i];
          if (pv >= 0 && matches(st, pv, code)) continue;
          var cells = [i], cur = f[i];
          while (cur >= 0 && matches(st, cur, code)) { cells.push(cur); cur = f[cur]; }
          if (cells.length >= 4) out[p].push({ cells: cells, type: g.types[k], len: cells.length });
        }
      }
    }
    return out;
  }

  function scoreLines(st, p, lines, stage) {
    var all = {}, types = [], i, k;
    lines.forEach(function (ln) { ln.cells.forEach(function (c) { all[c] = true; }); types.push(ln.type); });
    var cells = Object.keys(all).map(Number);
    var base = 0, mult = lines.length, honorHits = 0;
    var edge = hasRelic(st, p, 'eckensteher');
    for (k = 0; k < cells.length; k++) {
      var w = st.kind[cells[k]] === K_GOLD ? 3 : 1, col = Math.floor(cells[k] / st.rows);
      if (edge && st.owner[cells[k]] === p + 1 && (col === 0 || col === st.cols - 1)) w *= 3;
      base += w;
    }
    mult += (stage - 1) * (hasRelic(st, p, 'kettenraucher') ? 2 : 1);
    lines.forEach(function (ln) {
      if (ln.type === 'v' && hasRelic(st, p, 'schiefer_turm')) mult += 1;
      if (ln.type === 'd' && hasRelic(st, p, 'krumme_geschaefte')) base += 3;
    });
    for (i = 0; i < st.honor.length; i++) if (all[st.honor[i]]) { mult += 1; honorHits++; }
    var pts = base * mult, doubled = false;
    if (st.coups[p] === 0 && hasRelic(st, p, 'eroeffnungsangebot')) { pts *= 2; doubled = true; }
    return { points: pts, mult: mult, base: base, n: lines.length, cells: cells, types: types, honor: honorHits, doubled: doubled };
  }

  function clearCells(st, cells) { for (var k = 0; k < cells.length; k++) { st.owner[cells[k]] = 0; st.kind[cells[k]] = 0; } }

  function gravity(st, list) {
    var moves = [];
    for (var c = 0; c < st.cols; c++) {
      var base = c * st.rows, write = 0;
      for (var r = 0; r < st.rows; r++) {
        var i = base + r;
        if (st.owner[i] === EMPTY) continue;
        if (r !== write) { var j = base + write; st.owner[j] = st.owner[i]; st.kind[j] = st.kind[i]; st.owner[i] = 0; st.kind[i] = 0; moves.push([i, j]); }
        write++;
      }
    }
    if (moves.length) ev(st, list, { e: 'fall', moves: moves });
  }

  function resolve(st, mover, list) {
    var g = geo(st.cols, st.rows), stage = 1, maxLines = 0;
    while (true) {
      var lines = findLines(st);
      if (!lines[0].length && !lines[1].length) break;
      var remove = {}, p;
      for (p = 0; p < 2; p++) lines[p].forEach(function (ln) { ln.cells.forEach(function (i) { remove[i] = true; }); });
      for (p = 0; p < 2; p++) {
        if (!lines[p].length) continue;
        var sc = scoreLines(st, p, lines[p], stage);
        st.scores[p] += sc.points; st.coups[p] += 1;
        if (p === mover) maxLines = Math.max(maxLines, sc.n);
        ev(st, list, { e: 'coup', p: p, cells: sc.cells, points: sc.points, mult: sc.mult, base: sc.base, stage: stage, lines: sc.n,
          types: sc.types, honor: sc.honor, doubled: sc.doubled });
      }
      var lineCells = Object.keys(remove).map(Number), extra = [], queue = [];
      lineCells.forEach(function (i) { if (st.kind[i] === K_CHILI) queue.push(i); });
      var chilis = queue.slice();
      while (queue.length) {
        var ci = queue.pop(), nb = g.neigh[ci];
        for (var q = 0; q < nb.length; q++) {
          if (remove[nb[q]] || st.owner[nb[q]] === EMPTY) continue;
          remove[nb[q]] = true; extra.push(nb[q]);
          if (st.kind[nb[q]] === K_CHILI) { queue.push(nb[q]); chilis.push(nb[q]); }
        }
      }
      var golds = lineCells.filter(function (i) { return st.kind[i] === K_GOLD; });
      clearCells(st, Object.keys(remove).map(Number));
      ev(st, list, { e: 'remove', cells: lineCells, extra: extra, chilis: chilis, golds: golds, stage: stage });
      gravity(st, list);
      stage++;
      if (stage > 40) break;
    }
    return maxLines;
  }

  function clearIfFull(st, mover, list) {
    for (var guard = 0; guard < 3; guard++) {
      var c, cells = [];
      for (c = 0; c < st.cols; c++) if (!isFull(st, c)) return;
      for (c = 0; c < st.cols; c++) cells.push(c * st.rows);
      clearCells(st, cells);
      ev(st, list, { e: 'clear_row', cells: cells });
      gravity(st, list);
      resolve(st, mover, list);
    }
  }

  function checkTarget(st, mover, list) {
    if (st.winner >= 0) return true;
    var a = st.scores[0] >= st.target, b = st.scores[1] >= st.target;
    if (!a && !b) return false;
    if (a && b && st.scores[0] === st.scores[1]) st.winner = mover;
    else if (a && b) st.winner = st.scores[0] > st.scores[1] ? 0 : 1;
    else st.winner = a ? 0 : 1;
    ev(st, list, { e: 'end', winner: st.winner, why: 'target' });
    return true;
  }

  function finishByScore(st, list) {
    st.winner = st.scores[0] === st.scores[1] ? 2 : (st.scores[0] > st.scores[1] ? 0 : 1);
    ev(st, list, { e: 'end', winner: st.winner, why: 'stones' });
  }

  /* Führt einen Zug aus (verändert st). mv: {t:'d', c:Spalte, s:Spezialstein (0, 3 Chili, 4 Gold)} oder {t:'pass'}. */
  function apply(st, mv, list) {
    var p = st.toMove, before = st.scores.slice();
    if (mv.t === 'd') {
      st.stones[p] -= 1; st.ownMoves[p] += 1; st.lastCol[p] = mv.c;
      if (mv.s) { var at = st.specials[p].indexOf(mv.s); if (at >= 0) st.specials[p].splice(at, 1); }
      var r = height(st, mv.c);
      if (r < st.rows) {
        var i = mv.c * st.rows + r;
        st.owner[i] = p + 1; st.kind[i] = mv.s || K_NORMAL;
        ev(st, list, { e: 'drop', p: p, cells: [i], kind: st.kind[i] });
      }
    }
    var maxLines = resolve(st, p, list);
    clearIfFull(st, p, list);
    var info = function () { return { coupLines: maxLines, points: [st.scores[0] - before[0], st.scores[1] - before[1]] }; };
    if (checkTarget(st, p, list)) return info();
    st.ply += 1;
    if (!st.solo) st.toMove = 1 - p;
    if (st.winner < 0) {
      if (st.stones[0] <= 0 && (st.solo || st.stones[1] <= 0)) finishByScore(st, list);
      else if (st.stones[st.toMove] <= 0) { st.toMove = 1 - st.toMove; if (st.stones[st.toMove] <= 0) finishByScore(st, list); }
    }
    return info();
  }

  function preview(st, mv) {
    var s2 = clone(st), list = [], info = apply(s2, mv, list);
    return { points: info.points, events: list, state: s2 };
  }

  /* ---------- KI (wie q_ai.gd: Minimax mit Alpha-Beta, Bewertung nach Profil, Patzer per Softmax) ---------- */
  var WIN = 1000000;

  function playable(st, i) { return i >= 0 && (i % st.rows === 0 || st.owner[i - 1] !== EMPTY); }

  function evaluate(st, me, prof, blind) {
    var g = geo(st.cols, st.rows), opp = 1 - me;
    var v = (st.scores[me] - st.scores[opp]) * 10;
    v += Math.max(0, st.scores[me] - st.target + 8) * 4 - Math.max(0, st.scores[opp] - st.target + 8) * 4;
    var w3 = prof.w3 == null ? 4 : prof.w3, w2 = prof.w2 == null ? 1 : prof.w2, d3 = prof.d3 == null ? 5 : prof.d3, chain = prof.chain || 0;
    var mc = me + 1, oc = opp + 1, my3 = 0;
    for (var wi = 0; wi < g.windows.length; wi++) {
      var w = g.windows[wi], a = 0, b = 0, e = 0, empty = -1;
      for (var k = 0; k < 4; k++) { var o = st.owner[w[k]]; if (o === mc) a++; else if (o === oc) b++; else { e++; empty = w[k]; } }
      if (a === 3 && e === 1) { v += w3 * (playable(st, empty) ? 2 : 1); my3++; }
      else if (a === 2 && e === 2) v += w2;
      if (b === 3 && e === 1) { if (blind && g.wtypes[wi] === 'd') continue; v -= d3 * (playable(st, empty) ? 2 : 1); }
      else if (b === 2 && e === 2) v -= d3 * 0.15;
    }
    if (chain > 0 && my3 > 1) v += chain * (my3 - 1);
    var center = prof.center == null ? 1 : prof.center, mid = st.cols >> 1;
    for (var r = 0; r < st.rows; r++) { var o2 = st.owner[mid * st.rows + r]; if (o2 === mc) v += center; else if (o2 === oc) v -= center * 0.5; }
    return v;
  }

  function search(st, depth, alpha, beta, ctx) {
    if (st.winner >= 0) return st.winner === 2 ? 0 : (st.winner === ctx.me ? WIN + depth : -(WIN + depth));
    if (depth <= 0) return evaluate(st, ctx.me, ctx.prof, ctx.blind);
    var moves = legalMoves(st, false), maximize = st.toMove === ctx.me, best = maximize ? -Infinity : Infinity;
    for (var k = 0; k < moves.length; k++) {
      var s2 = clone(st); apply(s2, moves[k]);
      var v = search(s2, depth - 1, alpha, beta, ctx);
      if (maximize) { if (v > best) best = v; if (v > alpha) alpha = v; } else { if (v < best) best = v; if (v < beta) beta = v; }
      if (beta <= alpha) break;
    }
    return best;
  }

  /* profile: depth, temp, margin, w3, w2, d3, center, blind_diag, greed, chain. rng: () => [0,1). */
  function choose(st, prof, rng, withSpecials) {
    var me = st.toMove, roots = legalMoves(st, !!withSpecials);
    if (roots.length === 1) return roots[0];
    var ctx = { me: me, prof: prof, blind: rng() < (prof.blind_diag || 0) };
    var greed = prof.greed == null ? 1 : prof.greed, depth = prof.depth || 1, values = [];
    for (var k = 0; k < roots.length; k++) {
      var s2 = clone(st), info = apply(s2, roots[k]);
      var base = info.points[me] * 10 * (greed - 1) - info.points[1 - me] * 2 * (greed - 1);
      values.push(search(s2, depth - 1, -Infinity, Infinity, ctx) + base - (roots[k].s ? (prof.keep || 0) : 0));
    }
    var best = Math.max.apply(null, values);
    var temp = Math.max(0.01, prof.temp == null ? 1 : prof.temp) * 10, margin = (prof.margin == null ? 10 : prof.margin) * 10;
    if (best >= WIN * 0.5) margin = 0;
    var weights = [], total = 0;
    for (k = 0; k < values.length; k++) { var w = values[k] >= best - margin ? Math.exp((values[k] - best) / temp) : 0; weights.push(w); total += w; }
    var pick = rng() * total;
    for (k = 0; k < roots.length; k++) { pick -= weights[k]; if (pick <= 0 && weights[k] > 0) return roots[k]; }
    return roots[values.indexOf(best)];
  }

  function rng(seed) {
    var a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  return { K_NORMAL: K_NORMAL, K_CHILI: K_CHILI, K_GOLD: K_GOLD, geo: geo, create: create, clone: clone, height: height, isFull: isFull,
    legalMoves: legalMoves, findLines: findLines, apply: apply, preview: preview, choose: choose, evaluate: evaluate, rng: rng };
})();
if (typeof module !== 'undefined') module.exports = QE;
