/* ===== Simulation: Regeln, Ballphysik und Gegner-KI =====
 * Übertragung von scripts/match/sim.gd aus dem Spiel. Platz in Metern: x quer, y längs (Netz bei 0), z Höhe.
 * Seite 0 spielt unten (y > 0), Seite 1 oben (y < 0). Zahlen (Platzmaße, Schläge, Figuren, Plätze) kommen
 * über DATA unverändert aus dem Spiel. Abweichungen für die Kurzfassung stehen in cfg (siehe README).
 */
const PRE_SERVE = 0, TOSS = 1, RALLY = 2, POINT_OVER = 3, MATCH_OVER = 4;
const WEAK = 0, GOOD = 1, PERFECT = 2;
const STEP = 1 / 60;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function makeRng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    f,
    range: (a, b) => a + (b - a) * f(),
    /** Normalverteilung (Box-Muller) */
    n: (mean, dev) => { const u = Math.max(f(), 1e-9), v = f(); return mean + dev * Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); },
  };
}

function newBall() {
  return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g_mul: 1, e_mul: 1, fr_mul: 1, boost: 1, curve: 0, curve_flip: 0, age: 0, hide_from: 0, hide_to: 0, special: '' };
}

function createSim(cfg) {
  const K = DATA.K;
  const HALF_W = K.HALF_W, HALF_L = K.HALF_L, SERVICE = K.SERVICE, NET_H = K.NET_H, G = K.G, TOSS_APEX = K.TOSS_APEX;
  const SHOTS = DATA.SHOTS, Q_SPEED = K.Q_SPEED, Q_ERR = K.Q_ERR;
  const rng = makeRng(cfg.seed || 1);
  const court = Object.assign({}, DATA.COURTS[cfg.court], cfg.courtFix || {});
  const S = {
    cfg, court, mode: cfg.mode || 'match', players: [], ball: newBall(), ball_live: false, ball_shown: false,
    last_hitter: -1, bounces: 0, is_serve: false, rally: 0, hit_serial: 0, phase: PRE_SERVE, phase_t: 0,
    replay_serve: false, points: (cfg.startPoints || [0, 0]).slice(), server: cfg.server == null ? 1 : cfg.server,
    serve_no: 1, serve_box: 1, ai_serve_at: 0, match_winner: -1, wind_x: 0, time: 0, events: [],
    cans: [], balls_left: 0, score: 0, feed_t: 0, stats: { perfect: 0, hits: 0, longest: 0 }, rng,
  };
  const sgn = (side) => (side === 0 ? 1 : -1);
  const ev = (e) => S.events.push(e);

  function newPlayer(side, id) {
    return {
      side, ch: DATA.CHARS[id], x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, has_target: false, is_ai: false, assist: false,
      auto_now: false, manual_until: -1, ai: {}, speed_mul: 1, power_mul: 1, err_mul: 1, swing_t: 0, swing_side: 1,
      swing_kind: '', cooldown: 0, stun: 0, charge: 0, meter: 0, armed: false, queued: null, queued_age: 0,
      window: K.WINDOW, plan: null, plan_serial: -1, react_t: 0, confuse: 0, late: false, pressure: 0, lag: 0,
      cheer: 0, run_phase: 0,
    };
  }

  /** Spielstärke d von 0 bis 1 in Reaktionszeit, Tempo, Streuung und Übersicht umrechnen. */
  function applyAi(p, d) {
    p.ai = {
      react: lerp(0.34, 0.12, d), smart: lerp(0.25, 0.95, d), late: lerp(0.2, 0.03, d), perfect: lerp(0.1, 0.6, d),
      blunder: lerp(0.08, 0.025, d), crack: lerp(0.34, 0.15, d),
    };
    p.speed_mul = lerp(0.8, 1.0, d);
    p.err_mul = lerp(1.9, 0.75, d);
    p.power_mul = lerp(0.84, 1.0, d);
  }

  function resetPlayer(p, x, y) {
    p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.has_target = false; p.charge = 0; p.queued = null; p.plan = null;
    p.plan_serial = -1; p.stun = 0; p.cooldown = 0;
  }

  function setup() {
    S.players = [newPlayer(0, cfg.player), newPlayer(1, cfg.opp)];
    const me = S.players[0], opp = S.players[1];
    me.assist = cfg.assist !== false;
    me.window = cfg.humanWindow || K.HUMAN_WINDOW;
    me.err_mul = cfg.humanErr == null ? 1 : cfg.humanErr;
    me.meter = cfg.meterStart || 0;
    opp.is_ai = true;
    applyAi(opp, cfg.diff || 0);
    if (S.mode !== 'match') setupTraining(); else startPoint();
  }

  // ---------------------------------------------------------------- Aufschlag
  function startPoint() {
    S.phase = PRE_SERVE; S.phase_t = 0; S.ball_live = false; S.ball_shown = true; S.is_serve = true; S.rally = 0;
    S.bounces = 0; S.last_hitter = -1; S.replay_serve = false; S.ball = newBall();
    const deuce = (S.points[0] + S.points[1]) % 2 === 0;
    const s = sgn(S.server);
    const sx = (deuce ? 1.5 : -1.5) * s;
    S.serve_box = -Math.sign(sx);
    resetPlayer(S.players[S.server], sx, s * (HALF_L + 0.45));
    resetPlayer(S.players[1 - S.server], -sx * 1.6, -s * (HALF_L + 0.3));
    const w = court.wind;
    S.wind_x = w > 0 ? rng.range(-w, w) : 0;
    // Kurzfassung: Die Spezialleiste startet in jedem Ballwechsel mindestens bei meterFloor.
    if (cfg.meterFloor && S.players[0]) S.players[0].meter = Math.max(S.players[0].meter, cfg.meterFloor);
    ev({ type: 'serve_ready', side: S.server, no: S.serve_no });
  }

  function hand(p, z) { return [p.x + 0.35, p.y - sgn(p.side) * 0.3, z]; }
  function ballTo(b, a) { b.x = a[0]; b.y = a[1]; b.z = a[2]; }

  function stepPreServe(dt) {
    ballTo(S.ball, hand(S.players[S.server], 1.25));
    S.ball.vx = S.ball.vy = S.ball.vz = 0;
    S.phase_t += dt;
    if (S.players[S.server].is_ai && S.phase_t > (cfg.serveDelay || 1.0)) toss();
  }

  /** Ball hochwerfen. Danach entscheidet der Zeitpunkt des Schlags über die Güte. */
  function toss() {
    if (S.phase !== PRE_SERVE) return;
    S.phase = TOSS; S.phase_t = 0;
    S.ai_serve_at = clamp(TOSS_APEX + rng.n(0, lerp(0.16, 0.05, cfg.diff || 0)), 0.12, 1.0);
    if (cfg.safeServe) S.ai_serve_at = TOSS_APEX + rng.range(-0.05, 0.05);
    ev({ type: 'toss', side: S.server });
  }

  function stepToss(dt) {
    S.phase_t += dt;
    ballTo(S.ball, hand(S.players[S.server], 1.25 + 5.0 * S.phase_t - 4.9 * S.phase_t * S.phase_t));
    if (S.players[S.server].is_ai) {
      if (S.phase_t >= S.ai_serve_at) serve(S.server, rng.range(-1, 1));
    } else if (S.phase_t > 1.1) { S.phase = PRE_SERVE; S.phase_t = 0; }
  }

  /** frac: -1 bis 1 = Platzierung im Aufschlagfeld von links nach rechts. */
  function serve(side, frac) {
    if (S.phase !== TOSS || side !== S.server) return;
    const off = Math.abs(S.phase_t - TOSS_APEX);
    const q = off < 0.11 ? PERFECT : (off < 0.26 ? GOOD : WEAK);
    const cx = S.serve_box * HALF_W * 0.5;
    const x = cx + clamp(frac, -1, 1) * (HALF_W * 0.5 - 0.6);
    S.phase = RALLY; S.ball_live = true;
    hit(S.players[side], 'serve', x, -sgn(side) * (SERVICE - 1.1), q, 1);
  }

  // ---------------------------------------------------------------- Ball
  /** Ein Zeitschritt für den Ball. Rückgabe: 0 nichts, 1 Aufsprung, 2 Netz. */
  function stepBall(b, dt, real) {
    const px = b.x, py = b.y, pz = b.z;
    b.age += dt;
    let ax = S.wind_x;
    if (b.curve !== 0) ax += b.age < b.curve_flip ? b.curve : -b.curve;
    b.vx += ax * dt;
    b.vz -= G * b.g_mul * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if ((py > 0) !== (b.y > 0) && py !== b.y) {
      const t = py / (py - b.y);
      const zc = lerp(pz, b.z, t), xc = lerp(px, b.x, t);
      if (zc < NET_H && Math.abs(xc) < HALF_W + 0.9) {
        const back = py > 0 ? 1 : -1;
        b.x = xc; b.y = back * 0.06; b.z = zc;
        b.vx *= 0.15; b.vy = back * 0.7; b.vz = 0; b.curve = 0;
        return 2;
      }
    }
    if (b.z <= 0 && b.vz < 0) {
      b.z = 0;
      // Dieselbe Oberfläche für echte Aufsprünge, Laufhilfe und gegnerische Flugbahnprognose.
      b.surface = cfg.surface ? cfg.surface(b, S.is_serve) : '';
      b.bounced = true;
      b.vz = -b.vz * (b.surface === 'water' ? 0.60 : court.e) * b.e_mul;
      const f = (b.surface === 'water' ? 0.92 : court.fr) * b.fr_mul * b.boost;
      b.vx *= f; b.vy *= f;
      if (b.surface === 'rollers') b.vx += Math.sign(b.x) * K.ROLLER_KICK;
      b.boost = 1; b.curve = 0; b.e_mul = lerp(b.e_mul, 1, 0.5); b.g_mul = 1;
      if (real && court.jitter > 0) b.vx += rng.range(-1, 1) * court.jitter;
      if (b.vz < 0.7) { b.vz = 0; b.vx *= 0.9; b.vy *= 0.9; }
      return 1;
    }
    return 0;
  }

  /** Startgeschwindigkeit so wählen, dass der Ball bei (tx, ty) landet. Liefert die Flugzeit. */
  function launch(b, tx, ty, speed, min_t, clear_net) {
    const dx = tx - b.x, dy = ty - b.y;
    let t = Math.max(Math.hypot(dx, dy) / Math.max(speed, 1), min_t);
    const g = G * b.g_mul;
    if (clear_net && (b.y > 0) !== (ty > 0)) {
      for (let i = 0; i < 40; i++) {
        const vz = (0.5 * g * t * t - b.z) / t;
        const tn = -b.y / (dy / t);
        if (b.z + vz * tn - 0.5 * g * tn * tn >= NET_H + 0.2) break;
        t *= 1.06;
      }
    }
    b.vx = dx / t; b.vy = dy / t; b.vz = (0.5 * g * t * t - b.z) / t;
    return t;
  }

  const ballHidden = () => S.ball.age > S.ball.hide_from && S.ball.age < S.ball.hide_to;

  function stepRally(dt) {
    if (S.mode !== 'match' && !S.ball_live) {
      S.feed_t -= dt;
      if (S.feed_t <= 0) {
        if (S.mode === 'drill' && (S.balls_left <= 0 || S.score >= cfg.goal)) {
          finish(S.score >= cfg.goal ? 0 : 1);
          return;
        }
        if (S.mode === 'cans' && (S.balls_left <= 0 || S.cans.every((c) => c.down))) { finish(0); return; }
        feed();
      }
    }
    if (S.ball_shown) {
      const r = stepBall(S.ball, dt, true);
      if (S.ball_live) {
        if (r === 2) { ev({ type: 'net', x: S.ball.x, y: S.ball.y, z: S.ball.z }); fault(S.last_hitter, 'net'); }
        else if (r === 1) onBounce();
        else if (S.ball.age > 7) fault(S.last_hitter, 'out');
      }
    }
    if (S.mode === 'cans' && S.ball_live && S.last_hitter === 0) checkCans();
    for (const p of S.players) tickSwing(p, dt);
  }

  function onBounce() {
    S.bounces += 1;
    const inside = inCourt(S.ball.x, S.ball.y, 1 - S.last_hitter, S.is_serve);
    ev({ type: 'bounce', x: S.ball.x, y: S.ball.y, z: S.ball.z, first: S.bounces === 1, in: inside, surface: S.ball.surface });
    for (const p of S.players) { p.plan = null; if (!p.is_ai) p.plan_serial = -1; p.react_t = 0; }
    if (S.mode === 'drill' && S.last_hitter === 0 && S.bounces === 1) {
      award(inside && cfg.onTarget(S) ? 0 : 1, 'target');
      return;
    }
    if (S.bounces === 1) { if (!inside) fault(S.last_hitter, 'out'); }
    else award(S.last_hitter, S.is_serve ? 'ace' : 'winner');
  }

  function inCourt(x, yIn, target_side, serve_ball) {
    const TOL = 0.06;
    const y = yIn * sgn(target_side);
    if (y < 0 || Math.abs(x) > HALF_W + TOL) return false;
    if (serve_ball) return y <= SERVICE + TOL && x * S.serve_box >= -TOL;
    return y <= HALF_L + TOL;
  }

  function stepPointOver(dt) {
    if (S.ball_shown && S.ball.age < 6) stepBall(S.ball, dt, false);
    S.phase_t -= dt;
    if (S.phase_t > 0) return;
    if (S.match_winner >= 0) finish(S.match_winner); else startPoint();
  }

  // ---------------------------------------------------------------- Punkte
  function fault(hitter, reasonIn) {
    if (S.phase !== RALLY) return;
    let reason = reasonIn;
    if (S.mode === 'match' && S.is_serve) {
      if (S.serve_no === 1) {
        S.serve_no = 2; S.replay_serve = true; S.ball_live = false;
        ev({ type: 'fault', side: hitter });
        S.phase = POINT_OVER; S.phase_t = 1.1;
        return;
      }
      reason = 'double_fault';
    }
    award(1 - hitter, reason);
  }

  function award(winner, reason) {
    if (S.phase !== RALLY) return;
    S.ball_live = false;
    S.stats.longest = Math.max(S.stats.longest, S.rally);
    if (S.mode === 'drill') {
      const success = winner === 0 && reason === 'target';
      if (success) S.score++;
      S.feed_t = cfg.feedGap;
      ev({ type: 'result', success, reason, x: S.ball.x, y: S.ball.y });
      return;
    }
    if (S.mode === 'cans') { S.feed_t = cfg.feedGap || 0.8; ev({ type: 'ball_dead', reason }); return; }
    S.points[winner] += 1;
    const p = S.players[winner];
    p.meter = Math.min(1, p.meter + 0.06);
    p.cheer = 1.2;
    // Kurzfassung: ein einziges Spiel, wer es gewinnt, gewinnt das Match.
    const game_won = S.points[winner] >= 4;
    if (game_won) S.match_winner = winner;
    ev({ type: 'point', winner, reason, game: game_won });
    S.serve_no = 1;
    S.phase = POINT_OVER;
    S.phase_t = game_won ? 1.9 : 1.5;
  }

  function finish(winner) {
    S.match_winner = winner; S.phase = MATCH_OVER; S.ball_live = false;
    ev({ type: 'match_over', winner });
  }

  // ---------------------------------------------------------------- Schlagen
  function canHit(p) {
    if (S.phase !== RALLY || !S.ball_live || S.last_hitter === p.side) return false;
    if (S.is_serve && S.bounces === 0) return false;
    if (S.ball.y * sgn(p.side) < -0.3 || S.ball.z > 2.9) return false;
    return Math.hypot(S.ball.x - p.x, S.ball.y - p.y) <= p.ch.reach;
  }

  /** Lage des Balls zum idealen Treffpunkt: negativ = noch davor (früh), über 0.5 = vorbei (spät). */
  const zone = (p) => (S.ball.y - p.y) * sgn(p.side) + 0.5;

  /** Schwung auslösen. Er wartet bis zu p.window Sekunden auf den Ball. */
  function requestSwing(side, kind, tx, ty, q_max, sloppy) {
    const p = S.players[side];
    if (S.phase !== RALLY || p.cooldown > 0 || p.stun > 0 || p.queued) return false;
    p.queued = { kind, tx, ty, q_max: q_max == null ? PERFECT : q_max, sloppy: sloppy || 1 };
    p.queued_age = 0;
    p.swing_t = 0.34;
    p.swing_side = S.ball.x >= p.x ? 1 : -1;
    p.swing_kind = kind;
    p.cooldown = 0.42;
    return true;
  }

  function tickSwing(p, dt) {
    if (!p.queued) return;
    p.queued_age += dt;
    if (canHit(p)) {
      const z = zone(p);
      if (z >= -0.3 || p.queued_age >= p.window) {
        let q = PERFECT;
        if (z > 0.5) q = WEAK;
        else if (p.queued_age > 0.13 || z < -0.3) q = GOOD;
        q = Math.min(q, p.queued.q_max);
        const k = p.queued;
        p.queued = null;
        hit(p, k.kind, k.tx, k.ty, q, k.sloppy);
        return;
      }
    }
    if (p.queued_age >= p.window) { p.queued = null; ev({ type: 'whiff', side: p.side }); }
  }

  function armSpecial(side) {
    const p = S.players[side];
    if (p.meter < 1 || p.armed) return false;
    p.armed = true;
    ev({ type: 'armed', side });
    return true;
  }

  /** sloppy > 1: unerzwungener Fehler, der Ball geht gezielt daneben. */
  function hit(p, kindIn, txIn, tyIn, q, sloppyIn) {
    let kind = kindIn, tx = txIn, ty = tyIn;
    const sloppy = sloppyIn || 1;
    const s = sgn(p.side);
    const opp = S.players[1 - p.side];
    const ball = S.ball;
    let special = '';
    if (p.armed && kind !== 'serve') { special = p.ch.special; p.armed = false; p.meter = 0; }
    if (special === 'needle' || special === 'express' || special === 'anvil') kind = 'drive';
    else if ((kind === 'drive' || kind === 'topspin') && ball.z > 1.9) kind = 'smash';
    const sh = SHOTS[kind];
    let stretch = 0, rush = 0;
    if (kind !== 'serve') {
      stretch = clamp((Math.abs(ball.x - p.x) / p.ch.reach - 0.55) / 0.45, 0, 1);
      // Aus dem Lauf geschlagen: ungenauer und etwas langsamer.
      rush = clamp(Math.hypot(p.vx, p.vy) / (p.ch.speed * court.speed) - 0.35, 0, 0.65) / 0.65;
    }
    let speed = sh.v * p.ch.power * p.power_mul * Q_SPEED[q];
    speed *= (1 + 0.28 * p.charge) * (1 - 0.15 * stretch) * (1 - 0.1 * rush);
    let err = sh.err / p.ch.control * Q_ERR[q] * p.err_mul;
    err *= (1 + 1.8 * stretch) * (1 + 1.5 * rush);
    if (kind === 'serve' && (S.serve_no === 2 || (cfg.safeServe && p.is_ai))) { speed *= 0.86; err *= 0.6; }
    if (kind === 'serve' && cfg.safeServe && p.is_ai) { speed *= cfg.serveSpeed || 0.9; err *= 0.5; }
    if (ball.special === 'anvil') {
      speed *= 0.72; err *= 1.5; p.stun = 0.45; p.vx = 0; p.vy = s * 5;
      ev({ type: 'pushed', side: p.side });
    }
    const nb = newBall();
    nb.x = ball.x; nb.y = ball.y;
    nb.z = kind === 'serve' ? Math.max(ball.z, 2.0) : clamp(ball.z, 0.45, 2.9);
    nb.g_mul = 1 + (sh.g - 1) * p.ch.spin;
    nb.e_mul = sh.e; nb.fr_mul = sh.fr; nb.special = special;
    if (special === 'needle') {
      const side_x = opp.x > 0 ? -1 : 1;
      tx = side_x * (HALF_W - 0.15); ty = -s * (HALF_L - 0.3); err = 0; speed *= 1.22;
    } else if (special === 'express') { speed *= 1.1; nb.boost = 1.6; nb.e_mul = 0.8; }
    else if (special === 'anvil') speed *= 1.45;
    // Kurzfassung: Spezialschläge des Menschen streuen nicht und bleiben sicher im Feld.
    if (special !== '' && !p.is_ai && cfg.specialSure) { err = 0; ty = -s * clamp(Math.abs(ty), 6.5, HALF_L - 1.6); tx = clamp(tx, -HALF_W + 1.1, HALF_W - 1.1); }
    tx += rng.n(0, err);
    ty += rng.n(0, err * 1.3);
    const clear_net = !(special === '' && q === WEAK && rng.f() < 0.3) || (cfg.safeServe && kind === 'serve' && p.is_ai);
    let into_net = false;
    if (sloppy > 1 && special === '') {
      // Zu lang, zu weit außen oder ins Netz.
      const r = rng.f();
      if (r < 0.45) ty = -s * (HALF_L + rng.range(0.3, 1.8));
      else if (r < 0.8) tx = (tx >= 0 ? 1 : -1) * (HALF_W + rng.range(0.25, 1.3));
      else into_net = true;
    }
    const t = launch(nb, tx, ty, speed, sh.min_t, clear_net);
    if (into_net && Math.abs(nb.vy) > 0.1) {
      const tn = Math.abs(nb.y / nb.vy);
      nb.vz = (NET_H - 0.3 - nb.z + 0.5 * G * nb.g_mul * tn * tn) / tn;
    }
    if (special === 'curve') {
      nb.curve = 26 * (rng.f() < 0.5 ? 1 : -1);
      nb.curve_flip = t * 0.5;
      nb.vx -= nb.curve * t * 0.25;
      opp.confuse = 0.22;
    } else if (special === 'flour') {
      nb.hide_from = 0.16; nb.hide_to = t - 0.08;
      opp.confuse = 0.25;
    }
    // Kurzfassung: Den Spezialschlag des Menschen erreicht der Gegner nicht mehr rechtzeitig.
    if (special !== '' && !p.is_ai && cfg.specialSure) opp.confuse = special === 'anvil' ? 0.05 : 1.6;
    S.ball = nb;
    S.last_hitter = p.side; S.bounces = 0; S.is_serve = kind === 'serve'; S.rally += 1; S.hit_serial += 1;
    p.charge = 0; p.swing_t = 0.22; p.swing_kind = kind; p.cooldown = 0.3; p.lag = 0.28;
    if (special === '') p.meter = Math.min(1, p.meter + (q === PERFECT ? 0.17 : 0.11) * (p.is_ai ? 1 : (cfg.meterGain || 1)));
    if (p.side === 0) { S.stats.hits += 1; if (q === PERFECT) S.stats.perfect += 1; }
    ev({ type: 'hit', side: p.side, kind, q, special, x: nb.x, y: nb.y, z: nb.z, tx, ty, speed, time: t });
  }

  // ---------------------------------------------------------------- Figuren
  function tickPlayer(p, dt) {
    p.cooldown = Math.max(0, p.cooldown - dt);
    p.swing_t = Math.max(0, p.swing_t - dt);
    p.stun = Math.max(0, p.stun - dt);
    p.cheer = Math.max(0, p.cheer - dt);
    p.lag = Math.max(0, p.lag - dt);
    p.auto_now = false;
    if (S.phase === RALLY && (S.mode === 'match' || p.side === 0)) {
      if (p.is_ai) aiThink(p, dt);
      else if (p.assist && S.time >= p.manual_until) autoMove(p);
    } else if (S.phase !== RALLY) p.has_target = false;
    move(p, dt);
    const incoming = S.phase === RALLY && S.ball_live && S.last_hitter !== p.side;
    const v = Math.hypot(p.vx, p.vy);
    if (incoming && v < 1.5) p.charge = Math.min(1, p.charge + dt / 0.75);
    else if (!incoming || v > 3.5) p.charge = Math.max(0, p.charge - dt * 3);
    p.run_phase += v * dt * 2.6;
  }

  function move(p, dt) {
    const s = sgn(p.side);
    const maxs = p.ch.speed * court.speed * p.speed_mul * (p.auto_now ? (cfg.autoSpeed || 0.9) : 1);
    let dx = 0, dy = 0;
    if (p.has_target && p.stun <= 0 && p.lag <= 0) {
      const ex = p.tx - p.x, ey = p.ty - p.y, dist = Math.hypot(ex, ey);
      if (dist > 0.06) { const m = Math.min(maxs, dist * 9) / dist; dx = ex * m; dy = ey * m; }
    }
    const ax = dx - p.vx, ay = dy - p.vy, al = Math.hypot(ax, ay), step = court.accel * dt;
    if (al <= step || al < 1e-9) { p.vx = dx; p.vy = dy; } else { p.vx += ax / al * step; p.vy += ay / al * step; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = clamp(p.x, -HALF_W - 3.2, HALF_W + 3.2);
    p.y = clamp(p.y * s, 0.9, HALF_L + 2.6) * s;
  }

  function copyBall(b) { const c = Object.assign({}, b); c.hide_from = 0; c.hide_to = 0; return c; }

  /** Wo kann die Figur den Ball am besten nehmen? Rechnet die Flugbahn voraus. */
  function makePlan(p) {
    const s = sgn(p.side);
    const b = copyBall(S.ball);
    let nb = S.bounces, t = 0, first_ok = true;
    const maxs = p.ch.speed * court.speed * p.speed_mul;
    let best = null, best_slack = -Infinity;
    let after = nb >= 1, since = after ? 1 : 0;
    const near_net = p.y * s < 6;
    while (t < 4) {
      const r = stepBall(b, STEP, false);
      t += STEP;
      if (r === 2) return { leave: true, x: p.x, y: p.y, out: true, pressure: 1 };
      if (r === 1) {
        nb += 1;
        if (nb >= 2) break;
        first_ok = inCourt(b.x, b.y, p.side, S.is_serve);
        after = true; since = 0;
        continue;
      }
      if (after) since += STEP;
      if (b.y * s < 0.9 || b.z < 0.4 || b.z > 2.0) continue;
      if (!after && (S.is_serve || !near_net)) continue;
      if (after && since < 0.1) continue;
      const off = p.x <= b.x ? 0.55 : -0.55;
      const sx = b.x - off, sy = b.y + 0.5 * s;
      // Druck: Anteil der verfügbaren Zeit, den die Figur zum Hinlaufen braucht.
      const need = Math.hypot(sx - p.x, sy - p.y) / maxs;
      const slack = t - need;
      if (slack >= 0.05) { best = { x: sx, y: sy, pressure: clamp((need / t - 0.45) / 0.5, 0, 1) }; break; }
      if (slack > best_slack) { best_slack = slack; best = { x: sx, y: sy, pressure: 1 }; }
    }
    if (!best) best = { x: p.x, y: p.y, pressure: 1 };
    const smart = p.ai.smart || 0;
    best.out = !first_ok;
    best.leave = !first_ok && rng.f() < smart;
    return best;
  }

  function aiThink(p, dt) {
    const s = sgn(p.side);
    if (!(S.ball_live && S.last_hitter !== p.side)) {
      p.plan = null; p.plan_serial = -1;
      p.tx = p.x * (1 - p.ai.smart) * 0.7; p.ty = s * (HALF_L + 0.5); p.has_target = true;
      return;
    }
    if (p.plan_serial !== S.hit_serial) {
      p.plan_serial = S.hit_serial;
      p.react_t = p.ai.react + p.confuse;
      p.confuse = 0; p.plan = null; p.pressure = -1;
    }
    if (!p.plan) {
      p.react_t -= dt;
      if (p.react_t > 0) return;
      p.plan = makePlan(p);
      if (p.pressure < 0) {
        // Nur die erste Einschätzung zählt: Wie eng war es, den Ball zu erlaufen?
        p.pressure = p.plan.pressure || 0;
        p.late = rng.f() < p.ai.late + p.pressure * 0.25;
      }
    }
    if (p.plan.leave) return;
    p.tx = p.plan.x; p.ty = p.plan.y; p.has_target = true;
    if (!p.queued && p.cooldown <= 0 && canHit(p)) {
      // Kurzfassung: Der Ambossschlag des Menschen wirft den Gegner zurück, statt zurückzukommen.
      if (S.ball.special === 'anvil' && cfg.specialSure && S.last_hitter === 0) {
        if (p.stun <= 0) { p.stun = 1.1; p.vx = 0; p.vy = s * 7; p.has_target = false; ev({ type: 'pushed', side: p.side }); }
        return;
      }
      if (zone(p) >= (p.late ? 0.6 : -0.3)) {
        const shot = aiShot(p);
        const pr = Math.max(p.pressure, 0);
        const q_max = rng.f() < p.ai.perfect * (1 - pr) ? PERFECT : GOOD;
        const sloppy = rng.f() < p.ai.blunder + pr * p.ai.crack ? 2 : 1;
        requestSwing(p.side, shot.kind, shot.x, shot.y, q_max, sloppy);
      }
    }
  }

  /** Lauf-Hilfe für den Menschen: läuft zum Ball, schlägt aber nicht. */
  function autoMove(p) {
    const s = sgn(p.side);
    p.auto_now = true;
    if (!(S.ball_live && S.last_hitter !== p.side)) {
      p.plan = null; p.plan_serial = -1;
      if (S.last_hitter === p.side) { p.tx = 0; p.ty = s * (HALF_L + 0.5); p.has_target = true; }
      return;
    }
    if (p.plan_serial !== S.hit_serial || !p.plan) { p.plan_serial = S.hit_serial; p.plan = makePlan(p); }
    p.tx = p.plan.x; p.ty = p.plan.y; p.has_target = true;
  }

  function aiShot(p) {
    const s = sgn(p.side);
    const opp = S.players[1 - p.side];
    const smart = p.ai.smart;
    let kind = 'drive';
    let depth = rng.range(7.5, 10.7);
    const r = rng.f();
    const opp_depth = Math.abs(opp.y);
    if (opp_depth < 5.5 && r < 0.35 + 0.4 * smart) { kind = 'lob'; depth = 10; }
    else if (opp_depth > HALF_L + 0.8 && r < 0.22 * smart && Math.abs(p.y) < HALF_L) { kind = 'drop'; depth = 2.6; }
    else if (r < 0.4) kind = 'topspin';
    let x = rng.range(-HALF_W + 1, HALF_W - 1);
    if (rng.f() < smart) {
      let away = opp.x > 0 ? -1 : 1;
      if (Math.abs(opp.x) < 0.6) away = rng.f() < 0.5 ? 1 : -1;
      x = away * rng.range(1.8, HALF_W - 0.6);
    }
    if (S.wind_x !== 0) x -= 0.5 * S.wind_x * 1.7 * smart;
    if (p.meter >= 1 && !p.armed && rng.f() < 0.6 && !cfg.noAiSpecial) armSpecial(p.side);
    return { kind, x, y: -s * depth };
  }

  /** Aufsprungpunkt des fliegenden Balls, für die Markierung am Boden. */
  function landing() {
    if (!S.ball_live || S.bounces > 0) return null;
    const b = copyBall(S.ball);
    let t = 0;
    while (t < 4) {
      const r = stepBall(b, STEP, false);
      t += STEP;
      if (r === 2) return null;
      if (r === 1) return { x: b.x, y: b.y, in: inCourt(b.x, b.y, 1 - S.last_hitter, S.is_serve), t };
    }
    return null;
  }

  // ---------------------------------------------------------------- Dosen abräumen
  function setupTraining() {
    S.balls_left = cfg.balls || 20;
    S.score = 0;
    S.cans = [];
    if (S.mode === 'cans') for (const y of [-4.4, -9.2]) for (const x of [-2.7, 0, 2.7]) S.cans.push({ x, y, down: false });
    S.phase = RALLY; S.ball_shown = false; S.feed_t = cfg.firstFeed || 1.4;
    S.players[1].is_ai = false;
    resetPlayer(S.players[0], 0, HALF_L - 0.5);
    resetPlayer(S.players[1], 0, -HALF_L - 0.6);
  }

  /** Neuer Ball von der oberen Seite, ohne Aufschlagregeln. */
  function feed() {
    const from = S.players[1];
    const nb = newBall();
    nb.x = from.x; nb.y = from.y + 0.6; nb.z = 1.1;
    launch(nb, rng.range(-2.8, 2.8), rng.range(6.5, 9.8), cfg.feedSpeed || 12.5, 0.6, true);
    S.ball = nb; S.ball_live = true; S.ball_shown = true; S.last_hitter = 1; S.bounces = 0; S.is_serve = false;
    S.rally = 0; S.hit_serial += 1;
    S.balls_left -= 1;
    ev({ type: 'feed' });
  }

  function checkCans() {
    const b = S.ball;
    for (const c of S.cans) {
      if (!c.down && b.z < 1.25 && Math.hypot(b.x - c.x, b.y - c.y) < (cfg.canRadius || 0.62)) {
        c.down = true; S.score += 1;
        b.vx *= 0.35; b.vy *= 0.35; b.vz *= 0.35;
        ev({ type: 'can', x: c.x, y: c.y, left: S.cans.filter((k) => !k.down).length });
        // Kurzfassung: Nach dem Treffer kommt sofort der nächste Ball.
        S.ball_live = false; S.feed_t = cfg.feedGap || 0.8;
      }
    }
    if (S.cans.every((c) => c.down)) ev({ type: 'cans_all' });
  }

  S.step = function (dt) {
    S.time += dt;
    for (const p of S.players) tickPlayer(p, dt);
    if (S.phase === PRE_SERVE) stepPreServe(dt);
    else if (S.phase === TOSS) stepToss(dt);
    else if (S.phase === RALLY) stepRally(dt);
    else if (S.phase === POINT_OVER) stepPointOver(dt);
  };
  Object.assign(S, { toss, serve, requestSwing, armSpecial, canHit, zone, landing, ballHidden, stepBall, inCourt, sgn });
  setup();
  return S;
}
