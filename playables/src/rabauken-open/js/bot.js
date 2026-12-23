/* ===== Vorführ-Hand =====
 * Entscheidet, was die Hand zeigt, wenn niemand spielt. Dieselben Regeln prüft test.cjs ohne Browser.
 */

/** Kann die eigene Figur den Ball in diesem Moment sauber treffen? */
function botHittable(sim) {
  const p = sim.players[0];
  return sim.canHit(p) && sim.zone(p) >= -0.3 && !p.queued && p.cooldown <= 0 && p.stun <= 0;
}

/** Soll jetzt der Spezialschlag scharf gemacht werden? (Ball kommt, Leiste ist voll) */
function botWantsStar(sim) {
  const p = sim.players[0];
  return sim.mode === 'match' && sim.phase === RALLY && p.meter >= 1 && !p.armed && sim.ball_live && sim.last_hitter === 1 && sim.ball.y > -4;
}

/** Ziel des nächsten Schlags: in die freie Ecke, bei den Dosen auf den nächsten stehenden Turm. */
function botShot(sim) {
  if (sim.mode === 'cans') {
    const c = sim.cans.find((k) => !k.down);
    return c ? { kind: 'drive', x: c.x, y: c.y } : { kind: 'drive', x: 0, y: -8 };
  }
  const opp = sim.players[1], me = sim.players[0];
  // Kurz vor dem Spezialschlag spielt die Hand den Ball zum Gegner, damit der Ballwechsel weitergeht.
  if (sim.cfg.special && !me.armed && me.meter >= 0.55) return { kind: 'drive', x: clamp(opp.x * 0.5, -2, 2), y: -8.6 };
  const away = opp.x > 0 ? -1 : 1;
  return { kind: 'drive', x: away * 2.7, y: -9.6 };
}

/** Ein ganzer Durchlauf ohne Bildschirm: Die Hand spielt, bis das Spiel entschieden ist. */
function botRun(cfg, maxSeconds) {
  const sim = createSim(cfg);
  const log = { hits: 0, specials: 0, events: [] };
  let t = 0;
  while (sim.phase !== MATCH_OVER && t < (maxSeconds || 240)) {
    sim.step(STEP);
    t += STEP;
    for (const e of sim.events) { if (e.type === 'point' || e.type === 'can' || e.type === 'match_over') log.events.push(e); if (e.type === 'hit' && e.side === 0) { log.hits++; if (e.special) log.specials++; } }
    sim.events.length = 0;
    if (cfg.special && botWantsStar(sim) && !botHittable(sim)) sim.armSpecial(0);
    if (botHittable(sim)) { const s = botShot(sim); sim.requestSwing(0, s.kind, s.x, s.y); }
  }
  log.time = t; log.winner = sim.match_winner; log.points = sim.points.slice(); log.score = sim.score; log.balls_left = sim.balls_left;
  log.cansDown = sim.cans.filter((c) => c.down).length;
  return log;
}
