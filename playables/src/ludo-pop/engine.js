/* Ludo Pop – Spiellogik für die spielbaren Anzeigen.
 * 1:1 aus der App portiert: game/logic/Rules.gd und game/logic/Bot.gd (Godot-Projekt Ludo/game).
 * Fortschritt einer Figur: HOME (-1), 0..ringSize-1 auf dem Ring (relativ zum eigenen Start),
 * ringSize..ringSize+piecesPer-1 im Zielhaus. Läuft im Browser (window.LudoEngine) und in Node (module.exports).
 */
(function (root) {
  'use strict';
  var HOME = -1;
  var MODE = { CLASSIC: 0, TURBO: 1, FAIR: 2, MARKET: 3 };
  var SLIDE_STEPS = 5;

  function posmod(a, n) { return ((a % n) + n) % n; }

  /** Kleiner deterministischer Zufall (mulberry32), damit Tests reproduzierbar sind. */
  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    var rng = function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rng.int = function (lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); };
    rng.range = function (lo, hi) { return lo + rng() * (hi - lo); };
    return rng;
  }

  function Rules(mode, seats, opts) {
    this.mode = mode;
    this.arm = mode === MODE.TURBO ? 3 : 4;
    this.grid = 2 * this.arm + 3;
    this.ringSize = 8 * this.arm + 8;
    this.piecesPer = mode === MODE.TURBO ? 2 : 4;
    this.seats = seats.slice().sort();
    this.opts = { must_capture: false, clear_start: true, goal_jump: false, three_tries: true, friendly: false };
    for (var k in (opts || {})) this.opts[k] = opts[k];
    this.pos = {};
    this.specials = {};
    this.winner = -1;
    this.captures = {};
    this.specialsHit = {};
    for (var i = 0; i < this.seats.length; i++) {
      var s = this.seats[i];
      var arr = [];
      for (var j = 0; j < this.piecesPer; j++) arr.push(HOME);
      if (mode === MODE.TURBO || mode === MODE.MARKET) arr[0] = 0;
      this.pos[s] = arr;
      this.captures[s] = 0;
      this.specialsHit[s] = 0;
    }
    this._ring = null;
  }

  Rules.prototype.placeSpecials = function (rng) {
    var forbidden = {};
    for (var s = 0; s < 4; s++) {
      var st = this.startIndex(s);
      forbidden[st] = true;
      forbidden[posmod(st - 1, this.ringSize)] = true;
    }
    var free = [];
    for (var i = 0; i < this.ringSize; i++) if (!forbidden[i]) free.push(i);
    var count = 8;
    var kinds = ['carousel', 'slide', 'slide', 'tent', 'tent', 'balloon', 'balloon', 'swirl'];
    for (i = 0; i < kinds.length; i++) {
      var j = rng.int(i, kinds.length - 1);
      var tmp = kinds[i]; kinds[i] = kinds[j]; kinds[j] = tmp;
    }
    var section = free.length / count;
    this.specials = {};
    for (i = 0; i < count; i++) {
      var lo = Math.floor(i * section);
      var hi = Math.max(lo, Math.floor((i + 1) * section) - 1);
      this.specials[free[rng.int(lo, hi)]] = kinds[i];
    }
  };

  // ---------- Geometrie ----------
  Rules.prototype.startIndex = function (seat) { return seat * this.ringSize / 4; };
  Rules.prototype.absField = function (seat, progress) { return (this.startIndex(seat) + progress) % this.ringSize; };
  Rules.prototype.progressOfField = function (seat, field) { return posmod(field - this.startIndex(seat), this.ringSize); };

  Rules.prototype.ringCells = function () {
    if (this._ring) return this._ring;
    var a = this.arm;
    var cells = [[0, a]];
    var steps = [
      [[1, 0], a], [[0, -1], a], [[1, 0], 2], [[0, 1], a],
      [[1, 0], a], [[0, 1], 2], [[-1, 0], a], [[0, 1], a],
      [[-1, 0], 2], [[0, -1], a], [[-1, 0], a], [[0, -1], 1]
    ];
    var c = [0, a];
    for (var i = 0; i < steps.length; i++) {
      for (var n = 0; n < steps[i][1]; n++) {
        c = [c[0] + steps[i][0][0], c[1] + steps[i][0][1]];
        cells.push(c);
      }
    }
    this._ring = cells;
    return cells;
  };

  Rules.prototype.rotateCell = function (c, times) {
    var r = c;
    for (var i = 0; i < posmod(times, 4); i++) r = [this.grid - 1 - r[1], r[0]];
    return r;
  };
  Rules.prototype.goalCell = function (seat, slot) { return this.rotateCell([1 + slot, this.arm + 1], seat); };
  Rules.prototype.homeCell = function (seat, slot) {
    var base = this.piecesPer === 2 ? [[0, 0], [1, 1]] : [[0, 0], [1, 0], [0, 1], [1, 1]];
    var c = [base[slot][0] + 0.25, base[slot][1] + 0.25];
    for (var i = 0; i < seat; i++) c = [this.grid - 1 - c[1], c[0]];
    return c;
  };
  Rules.prototype.progressCell = function (seat, p, piece) {
    if (p === HOME) return this.homeCell(seat, piece);
    if (p >= this.ringSize) return this.goalCell(seat, p - this.ringSize);
    return this.ringCells()[this.absField(seat, p)];
  };

  // ---------- Abfragen ----------
  Rules.prototype.occupant = function (field) {
    for (var i = 0; i < this.seats.length; i++) {
      var s = this.seats[i], arr = this.pos[s];
      for (var j = 0; j < arr.length; j++) {
        var p = arr[j];
        if (p >= 0 && p < this.ringSize && this.absField(s, p) === field) return [s, j];
      }
    }
    return null;
  };
  Rules.prototype.ownAt = function (seat, progress, except) {
    var arr = this.pos[seat];
    for (var i = 0; i < arr.length; i++) if (i !== except && arr[i] === progress) return i;
    return -1;
  };
  Rules.prototype.piecesOnRing = function (seat) {
    var n = 0, arr = this.pos[seat];
    for (var i = 0; i < arr.length; i++) if (arr[i] >= 0 && arr[i] < this.ringSize) n++;
    return n;
  };
  Rules.prototype.hasHome = function (seat) { return this.pos[seat].indexOf(HOME) >= 0; };
  Rules.prototype.finished = function (seat) {
    var arr = this.pos[seat];
    for (var i = 0; i < arr.length; i++) if (arr[i] < this.ringSize) return false;
    return true;
  };
  Rules.prototype.inGoal = function (seat) {
    var n = 0, arr = this.pos[seat];
    for (var i = 0; i < arr.length; i++) if (arr[i] >= this.ringSize) n++;
    return n;
  };
  Rules.prototype.allowsThreeTries = function (seat) {
    if (!this.opts.three_tries || this.mode === MODE.MARKET) return false;
    if (this.piecesOnRing(seat) > 0) return false;
    for (var d = 1; d <= 5; d++) if (this.legalMoves(seat, d).length) return false;
    return true;
  };
  Rules.prototype.givesBonusRoll = function (die) {
    return die === 6 && (this.mode === MODE.CLASSIC || this.mode === MODE.FAIR);
  };

  // ---------- Züge ----------
  Rules.prototype.legalMoves = function (seat, die) {
    var moves = [], arr = this.pos[seat], i;
    for (i = 0; i < arr.length; i++) {
      var m = this._moveFor(seat, i, die);
      if (m) moves.push(m);
    }
    if (!moves.length) return moves;
    if (this.opts.clear_start && this.hasHome(seat)) {
      var onStart = this.ownAt(seat, 0, -1);
      if (onStart >= 0) {
        var forced = moves.filter(function (m) { return m.piece === onStart; });
        if (forced.length) moves = forced;
      } else if (die === 6) {
        var out = moves.filter(function (m) { return m.from === HOME; });
        if (out.length) moves = out;
      }
    }
    if (this.opts.must_capture) {
      var hits = moves.filter(function (m) { return !!m.capture; });
      if (hits.length) moves = hits;
    }
    return moves;
  };

  Rules.prototype._moveFor = function (seat, piece, die) {
    var p = this.pos[seat][piece], target, t;
    if (p === HOME) {
      if (die !== 6) return null;
      target = 0;
    } else {
      target = p + die;
      if (target >= this.ringSize + this.piecesPer) return null;
      if (target >= this.ringSize) {
        if (this.ownAt(seat, target, piece) >= 0) return null;
        if (!this.opts.goal_jump) {
          for (t = Math.max(p + 1, this.ringSize); t < target; t++) if (this.ownAt(seat, t, piece) >= 0) return null;
        }
      }
    }
    var m = { seat: seat, piece: piece, from: p, to: target, die: die };
    if (target < this.ringSize) {
      if (this.ownAt(seat, target, piece) >= 0) return null;
      var field = this.absField(seat, target);
      var occ = this.occupant(field);
      if (occ && occ[0] !== seat) {
        if (this.opts.friendly || this.specials[field] === 'tent') return null;
        m.capture = occ;
      }
    }
    return m;
  };

  /** Führt einen Zug aus und liefert die Ereignisse für die Animation
   *  (move, capture, goal, special, shift, swap, extra_roll, win). */
  Rules.prototype.applyMove = function (m) {
    var ev = [], seat = m.seat, piece = m.piece;
    ev.push({ type: 'move', seat: seat, piece: piece, from: m.from, to: m.to, steps: this._stepList(m.from, m.to) });
    if (m.capture) {
      var c = m.capture;
      this.pos[c[0]][c[1]] = HOME;
      this.captures[seat]++;
      ev.push({ type: 'capture', seat: c[0], piece: c[1], by: seat });
    }
    this.pos[seat][piece] = m.to;
    if (m.to >= this.ringSize && m.from < this.ringSize) ev.push({ type: 'goal', seat: seat, piece: piece });
    if (this.mode === MODE.FAIR && m.to >= 0 && m.to < this.ringSize) {
      var field = this.absField(seat, m.to);
      if (this.specials[field]) ev = ev.concat(this._triggerSpecial(seat, piece, this.specials[field]));
    }
    if (this.finished(seat) && this.winner < 0) {
      this.winner = seat;
      ev.push({ type: 'win', seat: seat });
    }
    return ev;
  };

  Rules.prototype._stepList = function (from, to) {
    if (from === HOME) return [0];
    var steps = [];
    for (var p = from + 1; p <= to; p++) steps.push(p);
    return steps;
  };

  Rules.prototype._triggerSpecial = function (seat, piece, kind) {
    var ev = [], p = this.pos[seat][piece];
    if (kind === 'balloon') {
      ev.push({ type: 'special', kind: kind, seat: seat, piece: piece });
      ev.push({ type: 'extra_roll', seat: seat });
    } else if (kind === 'tent') {
      ev.push({ type: 'special', kind: kind, seat: seat, piece: piece });
    } else if (kind === 'slide') {
      var t = p + SLIDE_STEPS;
      if (t >= this.ringSize || this.ownAt(seat, t, piece) >= 0) return ev;
      var field = this.absField(seat, t);
      var occ = this.occupant(field);
      if (occ && (this.opts.friendly || this.specials[field] === 'tent')) return ev;
      ev.push({ type: 'special', kind: kind, seat: seat, piece: piece });
      ev.push({ type: 'move', seat: seat, piece: piece, from: p, to: t, steps: [t], slide: true });
      this.pos[seat][piece] = t;
      if (occ) {
        this.pos[occ[0]][occ[1]] = HOME;
        this.captures[seat]++;
        ev.push({ type: 'capture', seat: occ[0], piece: occ[1], by: seat });
      }
    } else if (kind === 'carousel') {
      var shifted = this._carousel();
      ev.push({ type: 'special', kind: kind, seat: seat, piece: piece });
      if (shifted.length) ev.push({ type: 'shift', moves: shifted });
    } else if (kind === 'swirl') {
      var sw = this._swirl(seat, piece);
      if (sw) {
        ev.push({ type: 'special', kind: kind, seat: seat, piece: piece });
        ev.push(sw);
      }
    }
    if (ev.length) this.specialsHit[seat]++;
    return ev;
  };

  Rules.prototype._carousel = function () {
    var self = this, moving = {}, key, s, i;
    for (var a = 0; a < this.seats.length; a++) {
      s = this.seats[a];
      for (i = 0; i < this.piecesPer; i++) {
        var p = this.pos[s][i];
        if (p >= 0 && p + 1 < this.ringSize) moving[s + ',' + i] = [s, i];
      }
    }
    var changed = true;
    while (changed) {
      changed = false;
      for (key in moving) {
        var k = moving[key];
        var target = self.absField(k[0], self.pos[k[0]][k[1]] + 1);
        var occ = self.occupant(target);
        if (occ && !moving[occ[0] + ',' + occ[1]]) { delete moving[key]; changed = true; }
      }
    }
    var result = [];
    for (key in moving) {
      var kk = moving[key], from = this.pos[kk[0]][kk[1]];
      result.push({ seat: kk[0], piece: kk[1], from: from, to: from + 1 });
    }
    for (i = 0; i < result.length; i++) this.pos[result[i].seat][result[i].piece] = result[i].to;
    return result;
  };

  Rules.prototype._swirl = function (seat, piece) {
    var p = this.pos[seat][piece];
    var myField = this.absField(seat, p);
    for (var d = 1; d < this.ringSize; d++) {
      if (p + d >= this.ringSize) return null;
      var field = (myField + d) % this.ringSize;
      var occ = this.occupant(field);
      if (!occ) continue;
      var theirOld = this.pos[occ[0]][occ[1]];
      var theirNew = this.progressOfField(occ[0], myField);
      if (theirNew > theirOld) return null;
      this.pos[seat][piece] = p + d;
      this.pos[occ[0]][occ[1]] = theirNew;
      return { type: 'swap', a: { seat: seat, piece: piece, from: p, to: p + d }, b: { seat: occ[0], piece: occ[1], from: theirOld, to: theirNew } };
    }
    return null;
  };

  Rules.prototype.clone = function () {
    var r = Object.create(Rules.prototype);
    r.mode = this.mode; r.arm = this.arm; r.grid = this.grid; r.ringSize = this.ringSize; r.piecesPer = this.piecesPer;
    r.seats = this.seats.slice();
    r.opts = JSON.parse(JSON.stringify(this.opts));
    r.pos = {}; r.captures = {}; r.specialsHit = {};
    for (var i = 0; i < this.seats.length; i++) {
      var s = this.seats[i];
      r.pos[s] = this.pos[s].slice();
      r.captures[s] = this.captures[s];
      r.specialsHit[s] = this.specialsHit[s];
    }
    r.specials = JSON.parse(JSON.stringify(this.specials));
    r.winner = this.winner;
    r._ring = this._ring;
    return r;
  };

  // ---------- Bot (Bot.gd) ----------
  var Bot = { EASY: 0, MEDIUM: 1, HARD: 2 };

  Bot.chooseMove = function (rules, moves, level, rng) {
    if (!moves.length) return null;
    if (level === Bot.EASY && rng() < 0.7) return moves[rng.int(0, moves.length - 1)];
    var best = moves[0], bestScore = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      var s = Bot.score(rules, moves[i], level);
      if (level === Bot.MEDIUM) s += rng.range(-6, 6);
      if (s > bestScore) { bestScore = s; best = moves[i]; }
    }
    return best;
  };

  /** Turbo: beste Kombination aus zwei Würfeln -> {dieIndex, move} für den ersten Teilzug. */
  Bot.chooseTurbo = function (rules, seat, dice, level, rng) {
    var options = [], i, j;
    for (i = 0; i < dice.length; i++) {
      var ms = rules.legalMoves(seat, dice[i]);
      for (j = 0; j < ms.length; j++) options.push({ dieIndex: i, move: ms[j] });
    }
    if (!options.length) return null;
    if (level === Bot.EASY && rng() < 0.7) return options[rng.int(0, options.length - 1)];
    var best = options[0], bestScore = -Infinity;
    for (i = 0; i < options.length; i++) {
      var o = options[i], s = Bot.score(rules, o.move, level);
      if (dice.length > 1 && level === Bot.HARD) {
        var sim = rules.clone();
        sim.applyMove(o.move);
        var rest = dice[1 - o.dieIndex], follow = -10, m2 = sim.legalMoves(seat, rest);
        for (j = 0; j < m2.length; j++) follow = Math.max(follow, Bot.score(sim, m2[j], level));
        s += follow;
      }
      if (level === Bot.MEDIUM) s += rng.range(-6, 6);
      if (s > bestScore) { bestScore = s; best = o; }
    }
    return best;
  };

  Bot.score = function (rules, m, level) {
    var n = rules.ringSize, seat = m.seat, from = m.from, to = m.to, s = 0;
    var dangerWeight = level === Bot.HARD ? 12 : 6;
    if (from === HOME) s += 30;
    if (m.capture) s += 50 + rules.pos[m.capture[0]][m.capture[1]] * 0.5;
    if (to >= n && from < n) s += 40;
    else if (to >= n) s += 4;
    s += m.die * 0.6;
    if (to >= 0 && to < n) {
      var field = rules.absField(seat, to);
      s -= Bot.danger(rules, seat, field) * dangerWeight;
      var sp = rules.specials[field];
      if (sp === 'slide') s += 12; else if (sp === 'balloon') s += 10; else if (sp === 'tent') s += 8;
      else if (sp === 'swirl') s += 3; else if (sp === 'carousel') s += 2;
    }
    if (from >= 0 && from < n) {
      s += Bot.danger(rules, seat, rules.absField(seat, from)) * dangerWeight * 0.8;
      s += from / n * 4;
    }
    return s;
  };

  Bot.danger = function (rules, seat, field) {
    if (rules.specials[field] === 'tent' || rules.opts.friendly) return 0;
    var d = 0;
    for (var i = 0; i < rules.seats.length; i++) {
      var s = rules.seats[i];
      if (s === seat) continue;
      var arr = rules.pos[s];
      for (var j = 0; j < arr.length; j++) {
        var p = arr[j];
        if (p >= 0 && p < rules.ringSize) {
          var dist = posmod(field - rules.absField(s, p), rules.ringSize);
          if (dist >= 1 && dist <= 6 && p + dist < rules.ringSize) d += 1;
        }
      }
      if (rules.hasHome(s) && field === rules.startIndex(s)) d += 1;
    }
    return d;
  };

  // ---------- Szenarien der drei Anzeigen ----------
  /** Startstellungen: Rot (Sitz 0) = Spieler, Blau (Sitz 1) = Bot „Mittel“.
   *  Klassisch und Jahrmarkt beginnen mitten in der Partie (Endspurt), Turbo ganz von vorn wie in der App. */
  var SCENARIOS = {
    // Blaue Figuren stehen 4 und 5 Felder vor den roten: Schlagen ist gleich im ersten Wurf möglich.
    classic: { mode: MODE.CLASSIC, seats: [0, 1], pos: { 0: [43, 42, 30, 22], 1: [43, 42, 25, 16] } },
    turbo: { mode: MODE.TURBO, seats: [0, 1], pos: null },
    fair: {
      mode: MODE.FAIR, seats: [0, 1], pos: { 0: [43, 42, 30, 20], 1: [43, 42, 27, 16] },
      // Feste, ausgewogene Jahrmarkt-Felder (gleiche Regeln wie _place_specials: nie auf Start- oder Vorstartfeld).
      specials: { 3: 'slide', 7: 'balloon', 13: 'tent', 16: 'swirl', 23: 'carousel', 26: 'slide', 33: 'balloon', 36: 'tent' }
    }
  };

  function createScenario(key) {
    var sc = SCENARIOS[key];
    var r = new Rules(sc.mode, sc.seats, {});
    if (sc.pos) for (var s in sc.pos) r.pos[s] = sc.pos[s].slice();
    if (sc.specials) {
      r.specials = {};
      for (var f in sc.specials) r.specials[+f] = sc.specials[f];
    }
    return r;
  }

  var api = { HOME: HOME, MODE: MODE, Rules: Rules, Bot: Bot, makeRng: makeRng, createScenario: createScenario, SCENARIOS: SCENARIOS, posmod: posmod };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LudoEngine = api;
})(typeof window !== 'undefined' ? window : this);
