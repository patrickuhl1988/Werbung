/* Tests der Ludo-Pop-Anzeigen-Logik:  node --test playables/src/ludo-pop/test.cjs
 * Prüft Brettgeometrie gegen die App, die drei Startstellungen und simuliert viele Partien
 * (Spieler zufällig bzw. mit Tipp-Strategie gegen den Bot „Mittel“): alle Züge legal, jede Partie endet. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('./engine.js');

test('Ringgeometrie wie in der App', () => {
  for (const key of ['classic', 'turbo', 'fair']) {
    const r = E.createScenario(key);
    const ring = r.ringCells();
    assert.strictEqual(ring.length, r.ringSize);
    const seen = new Set();
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = ring[i];
      assert.ok(x >= 0 && y >= 0 && x < r.grid && y < r.grid, 'im Raster');
      seen.add(x + ',' + y);
      const [nx, ny] = ring[(i + 1) % ring.length];
      assert.strictEqual(Math.abs(nx - x) + Math.abs(ny - y), 1, 'Nachbarfelder ' + key + ' ' + i);
    }
    assert.strictEqual(seen.size, ring.length, 'keine Doppelfelder');
    // Zielfelder liegen neben dem Ring, nicht darauf
    for (const s of [0, 1, 2, 3]) for (let k = 0; k < r.arm; k++) assert.ok(!seen.has(r.goalCell(s, k).join(',')));
  }
});

test('Startstellungen sind gültig', () => {
  for (const key of ['classic', 'turbo', 'fair']) {
    const r = E.createScenario(key);
    const used = new Set();
    for (const s of r.seats) for (const p of r.pos[s]) {
      if (p >= 0 && p < r.ringSize) {
        const f = r.absField(s, p);
        assert.ok(!used.has(f), key + ': zwei Figuren auf Feld ' + f);
        used.add(f);
      }
    }
    for (const f of Object.keys(r.specials)) {
      for (let s = 0; s < 4; s++) {
        assert.notStrictEqual(+f, r.startIndex(s));
        assert.notStrictEqual(+f, E.posmod(r.startIndex(s) - 1, r.ringSize));
      }
    }
  }
  const c = E.createScenario('classic');
  const caps = [1, 2, 3, 4, 5, 6].filter((d) => c.legalMoves(0, d).some((m) => m.capture));
  assert.deepStrictEqual(caps, [4, 5], "Klassisch: Schlagen mit 4 oder 5 möglich");
});

function playGame(key, seed, human) {
  const r = E.createScenario(key);
  const rng = E.makeRng(seed);
  let turns = 0, plies = 0, seat = 0;
  while (r.winner < 0) {
    turns++;
    if (turns > 2000) throw new Error('endlos ' + key + ' ' + seed);
    const pick = (moves) => {
      for (const m of moves) assert.ok(r.legalMoves(seat, m.die).some((x) => x.piece === m.piece && x.to === m.to));
      if (seat !== 0) return E.Bot.chooseMove(r, moves, E.Bot.MEDIUM, rng);
      if (human === 'hint') return E.Bot.chooseMove(r, moves, E.Bot.HARD, rng);
      return moves[rng.int(0, moves.length - 1)];
    };
    if (r.mode === E.MODE.TURBO) {
      const dice = [rng.int(1, 6), rng.int(1, 6)];
      let remaining = [0, 1];
      while (remaining.length && r.winner < 0) {
        const vals = remaining.map((i) => dice[i]);
        if (!vals.some((v) => r.legalMoves(seat, v).length)) break;
        let c;
        if (seat !== 0) c = E.Bot.chooseTurbo(r, seat, vals, E.Bot.MEDIUM, rng);
        else if (human === 'hint') c = E.Bot.chooseTurbo(r, seat, vals, E.Bot.HARD, rng);
        else {
          const opts = [];
          vals.forEach((v, i) => r.legalMoves(seat, v).forEach((m) => opts.push({ dieIndex: i, move: m })));
          c = opts[rng.int(0, opts.length - 1)];
        }
        r.applyMove(c.move);
        plies++;
        remaining = remaining.filter((_, i) => i !== c.dieIndex);
      }
    } else {
      let tries = r.allowsThreeTries(seat) ? 3 : 1, attempt = 1;
      for (;;) {
        const d = rng.int(1, 6);
        const moves = r.legalMoves(seat, d);
        if (!moves.length) {
          if (attempt < tries) { attempt++; continue; }
          break;
        }
        const ev = r.applyMove(pick(moves));
        plies++;
        if (r.winner >= 0) break;
        if (r.givesBonusRoll(d) || ev.some((e) => e.type === 'extra_roll')) { tries = r.allowsThreeTries(seat) ? 3 : 1; attempt = 1; continue; }
        break;
      }
    }
    // Keine zwei Figuren auf einem Ringfeld, keine zwei im selben Zielfeld
    const used = new Set();
    for (const s of r.seats) {
      const goals = new Set();
      for (const p of r.pos[s]) {
        if (p >= 0 && p < r.ringSize) { const f = r.absField(s, p); assert.ok(!used.has(f)); used.add(f); }
        if (p >= r.ringSize) { assert.ok(!goals.has(p)); goals.add(p); assert.ok(p < r.ringSize + r.piecesPer); }
      }
    }
    seat = seat === 0 ? 1 : 0;
  }
  return { winner: r.winner, turns, plies };
}

for (const key of ['classic', 'turbo', 'fair']) {
  test('Partien ' + key, () => {
    let winsHint = 0, winsRand = 0, turnsHint = [];
    const N = 300;
    for (let i = 0; i < N; i++) {
      const a = playGame(key, 1000 + i, 'hint');
      if (a.winner === 0) winsHint++;
      turnsHint.push(Math.ceil(a.turns / 2));
      if (playGame(key, 5000 + i, 'random').winner === 0) winsRand++;
    }
    turnsHint.sort((a, b) => a - b);
    console.log(`${key}: Tipp-Spieler gewinnt ${winsHint}/${N}, Zufall ${winsRand}/${N}, eigene Züge Median ${turnsHint[N >> 1]}, 90% ${turnsHint[Math.floor(N * 0.9)]}`);
    assert.ok(winsHint > N * 0.5, 'mit Tipps meist gewinnbar');
  });
}
