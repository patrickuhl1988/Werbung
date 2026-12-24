/* ===== Platz, Kulisse, Ball und Effekte =====
 * Übertragung von scripts/match/proj.gd und court_view.gd. Die Kamera steht wie im Spiel hoch hinter der
 * unteren Grundlinie. Für flache Bildschirme (Querformat, kleine Fenster) senkt die Anzeige die Kamera ab,
 * damit der ganze Platz ohne Rand ins Bild passt.
 */
const Proj = (() => {
  const P = { k: 1, cx: 270, hz: 0, camH: 23.8, W: 540, H: 960, yFar: 250, yNear: 800 };
  const K = () => DATA.PROJ;
  P.fit = function (W, H, margins) {
    const c = K(), hl = DATA.K.HALF_L;
    const sFar = c.F / (c.CAM_Y + hl), sNear = c.F / (c.CAM_Y - hl), span = sNear - sFar;
    const top = margins ? margins.top : Math.max(H * 0.2, 54);
    const bottom = margins ? margins.bottom : Math.max(H * 0.17, 56);
    const avail = Math.max(60, H - top - bottom);
    const MIN = 12;
    P.k = Math.min(W / 524, avail / (MIN * span));
    P.camH = clamp(avail / (P.k * span), MIN, c.CAM_H);
    P.yNear = H - bottom;
    P.yFar = P.yNear - P.camH * P.k * span;
    P.hz = P.yFar - P.camH * P.k * sFar;
    P.cx = W / 2; P.W = W; P.H = H;
  };
  const s0 = (y) => K().F / (K().CAM_Y - y);
  /** Bildpunkte pro Meter in der Tiefe y */
  P.scaleAt = (y) => s0(y) * P.k;
  P.ground = (x, y) => { const s = s0(y) * P.k; return [P.cx + x * s, P.hz + P.camH * s]; };
  P.point = (x, y, z) => { const s = s0(y) * P.k; return [P.cx + x * s, P.hz + P.camH * s - z * s * K().Z_SCALE]; };
  /** Bildschirmpunkt → Punkt auf dem Boden */
  P.toCourt = (sx, sy) => { const s = Math.max((sy - P.hz) / (P.camH * P.k), 1); return [(sx - P.cx) / (s * P.k), K().CAM_Y - K().F / s]; };
  P.courtX = (sx, y) => (sx - P.cx) / P.scaleAt(y);
  return P;
})();

const BALL_COL = '#e4ff3a';
const SPECIAL_COL = { express: '#ff9f1c', anvil: '#a3b5ce', curve: '#d297ff', needle: '#ffffff', flour: '#fffdf2' };

function createView(sim) {
  const HALF_W = DATA.K.HALF_W, HALF_L = DATA.K.HALF_L, SERVICE = DATA.K.SERVICE, NET_H = DATA.K.NET_H, TOSS_APEX = DATA.K.TOSS_APEX;
  const Z = DATA.PROJ.Z_SCALE;
  const V = {
    sim, fx: [], trail: [], contacts: {}, whiffs: [-1, -1], bounce_at: -1, net_at: -1, net_x: 0, spin: -0.5,
    toppled: {}, feed_at: -1, aim_mark: null, land: null, land_serial: -1, clock: 0, backdrop: null, aim_line: null,
  };
  const u = () => Proj.k;
  const FONT = (px) => '900 ' + Math.round(px) + 'px RO,"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';

  V.tick = function (dt) {
    if (sim.time === V.clock) return;
    V.clock = sim.time;
    V.spin += dt * (sim.ball.g_mul > 1.1 ? 12 : 7) * Math.sign(sim.ball.vy);
    for (const f of V.fx) f.t += dt;
    V.fx = V.fx.filter((f) => f.t < f.dur);
    if (V.aim_mark) { V.aim_mark.t += dt; if (V.aim_mark.t > 0.7) V.aim_mark = null; }
    if (sim.ball_live && sim.ball_shown && !sim.ballHidden()) {
      V.trail.push([sim.ball.x, sim.ball.y, sim.ball.z]);
      if (V.trail.length > (sim.ball.special ? 14 : 8)) V.trail.shift();
    } else V.trail.length = 0;
    // Mehlwolke: Der versteckte Ball zieht eine Spur aus Mehl hinter sich her.
    if (sim.ball_live && sim.ball.special === 'flour' && sim.ballHidden() && Math.floor(sim.time * 60) % 2 === 0) {
      V.fx.push({ type: 'puff', pos: [sim.ball.x + (Math.random() - 0.5) * 0.5, sim.ball.y, sim.ball.z + (Math.random() - 0.5) * 0.4], t: 0, dur: 0.7 });
    }
  };

  V.addText = function (pos, text, color, size) {
    g.font = FONT(size * u());
    const width = g.measureText(text).width;
    let off = [-width * 0.5, -30 * u()];
    const c = V.contacts[sim.last_hitter];
    if (c && c[0] === pos[0] && c[1] === pos[1] && c[2] === pos[2]) {
      // Seitlich neben dem Spieler bleiben Ball, Kopf und Schläger frei.
      const actor = sim.players[sim.last_hitter];
      const feet = Proj.ground(actor.x, actor.y);
      const center = Proj.point(pos[0], pos[1], pos[2]);
      const gap = 1.31 * Proj.scaleAt(actor.y);
      const left = Math.min(feet[0] - gap, center[0] - 39 * u()) - width;
      const right = Math.max(feet[0] + gap, center[0] + 39 * u());
      const room_right = right + width <= Proj.W - 12;
      const use_right = left < 12 || (room_right && sim.ball.vx <= 0);
      off = [(use_right ? right : left) - center[0], feet[1] - gap * 0.8 - center[1]];
    }
    // Spezialschlag und Timing können im selben Moment am gleichen Ort erscheinen.
    for (const f of V.fx) if (f.type === 'text' && f.t === 0 && f.pos[0] === pos[0] && f.pos[1] === pos[1]) off[1] -= (f.size + 10) * u();
    V.fx.push({ type: 'text', pos, text, color, size, off, width, t: 0, dur: 0.78 });
  };

  V.onEvent = function (e) {
    switch (e.type) {
      case 'serve_ready': case 'feed':
        V.trail.length = 0; V.contacts = {}; V.aim_mark = null; V.bounce_at = -1;
        if (e.type === 'feed') V.feed_at = sim.time;
        break;
      case 'hit': {
        const pos = [e.x, e.y, e.z];
        const big = e.special !== '' || e.kind === 'smash';
        let accent = big ? (SPECIAL_COL[e.special] || BALL_COL) : '#ffffff';
        if (e.special === '' && (big || e.q === PERFECT)) accent = '#ffce38';
        V.contacts[e.side] = pos;
        V.whiffs[e.side] = -1;
        V.bounce_at = -1;
        V.fx.push({ type: 'hit', pos, t: 0, dur: big ? 0.25 : 0.18, big, accent });
        if (e.special !== '') V.fx.push({ type: 'hit', pos, t: 0, dur: 0.45, big: true, accent, huge: true });
        V.trail.length = 0;
        if (e.special === 'flour') for (let i = 0; i < 10; i++) V.fx.push({ type: 'puff', pos: [e.x + (Math.random() - 0.5) * 1.4, e.y + (Math.random() - 0.5) * 1.2, e.z + Math.random() * 0.9], t: 0, dur: 0.9 });
        if (e.side === 0) V.aim_mark = { x: e.tx, y: e.ty, t: 0 };
        break;
      }
      case 'whiff': delete V.contacts[e.side]; V.whiffs[e.side] = sim.time; break;
      case 'bounce':
        V.bounce_at = sim.time;
        V.fx.push({ type: 'dust', pos: [e.x, e.y, e.z], t: 0, dur: 0.32, out: e.first && !e.in });
        break;
      case 'can':
        V.toppled[e.x + ',' + e.y] = sim.time;
        V.fx.push({ type: 'hit', pos: [e.x, e.y, 0.5], t: 0, dur: 0.34, big: true, accent: '#ffce38' });
        break;
      case 'net': V.net_at = sim.time; V.net_x = Proj.point(e.x, e.y, e.z)[0]; break;
    }
  };

  // ---------------------------------------------------------------- Platz
  function quad(x0, y0, x1, y1, c) { dPoly([Proj.ground(x0, y0), Proj.ground(x1, y0), Proj.ground(x1, y1), Proj.ground(x0, y1)], c); }
  function cline(ax, ay, bx, by, c) {
    const w = 0.09 * (Proj.scaleAt(ay) + Proj.scaleAt(by)) * 0.5;
    const a = Proj.ground(ax, ay), b = Proj.ground(bx, by);
    dLine(a[0], a[1], b[0], b[1], c, Math.max(2, w), 'square');
  }

  function drawCourt() {
    const c = sim.court, hw = HALF_W, hl = HALF_L;
    const end_y = Math.max(hl + 3, Proj.toCourt(Proj.W, Proj.H + 4)[1] + 0.1);
    quad(-hw - 3.4, -hl - 3.6, hw + 3.4, end_y, '#' + c.apron);
    quad(-hw - 0.18, -hl - 0.2, hw + 0.18, hl + 0.2, col(INK, 0.085));
    quad(-hw, -hl, hw, hl, '#' + c.court);
    // Streifen wie frisch gemäht oder gewischt
    for (let i = 0; i < 8; i += 2) quad(-hw, lerp(-hl, hl, i / 8), hw, lerp(-hl, hl, (i + 1) / 8), '#' + c.court2);
    // Sanfter Helligkeitsverlauf über der Spielfläche.
    const a = Proj.ground(-hw, -hl), b = Proj.ground(hw, -hl), d = Proj.ground(hw, hl), e = Proj.ground(-hw, hl);
    const gr = g.createLinearGradient(0, a[1], 0, d[1]);
    gr.addColorStop(0, 'rgba(255,255,255,0.09)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, col(INK, 0.08));
    dPoly([a, b, d, e], gr);
    if (V.surface) V.surface(quad);
    const lc = '#' + c.line;
    cline(-hw, -hl, hw, -hl, lc); cline(-hw, hl, hw, hl, lc); cline(-hw, -hl, -hw, hl, lc); cline(hw, -hl, hw, hl, lc);
    cline(-hw, -SERVICE, hw, -SERVICE, lc); cline(-hw, SERVICE, hw, SERVICE, lc); cline(0, -SERVICE, 0, SERVICE, lc);
    cline(0, hl - 0.35, 0, hl, lc); cline(0, -hl + 0.35, 0, -hl, lc);
    const w = hw + 0.6;
    dPoly([Proj.ground(-w, 0), Proj.ground(w, 0), Proj.ground(w + 0.35, 0.65), Proj.ground(-w + 0.35, 0.65)], col(INK, 0.11));
  }

  function drawNet() {
    const w = HALF_W + 0.6;
    const a = Proj.ground(-w, 0), b = Proj.ground(w, 0);
    const at = Proj.point(-w, 0, NET_H + 0.1), bt = Proj.point(w, 0, NET_H + 0.1);
    // Bei Netzfehlern federt das Gewebe am tatsächlichen Treffpunkt nach.
    const age = V.clock - V.net_at;
    const ripple = age < 0.55 ? 9 * u() * Math.sin(age * 44) * Math.exp(-age * 8.5) : 0;
    const tape = [];
    const mesh = col(INK, 0.33);
    for (let i = 0; i < 33; i++) {
      const t = i / 32;
      const tip = vLerp(at, bt, t);
      const wave = ripple * (1 - smoothstep(0, 76 * u(), Math.abs(tip[0] - V.net_x)));
      tip[1] += 3.5 * u() * Math.sin(t * Math.PI) + wave * smoothstep(0, 0.08, Math.min(t, 1 - t));
      tape.push(tip);
    }
    dPoly(tape.concat([b, a]), col(INK, 0.09));
    g.strokeStyle = mesh; g.lineWidth = 1; g.beginPath();
    for (const tip of tape) { g.moveTo(tip[0], tip[1]); g.lineTo(tip[0], a[1]); }
    for (let row = 0; row < 4; row++) tape.forEach((tip, i) => { const y = lerp(a[1], tip[1], row / 4); if (i === 0) g.moveTo(tip[0], y); else g.lineTo(tip[0], y); });
    g.stroke();
    dPolyline(tape, INK, 7 * u());
    dPolyline(tape, '#ffffff', 4.5 * u());
    for (const [base, top] of [[a, at], [b, bt]]) {
      const post = [top[0], top[1] - 2 * u()];
      dEllipse(base[0], base[1], 8 * u(), 3.5 * u(), col(INK, 0.42));
      dLine(base[0], base[1], post[0], post[1], INK, 9 * u());
      dLine(base[0], base[1], post[0], post[1], '#ff6b5e', 5 * u());
      dCircle(post[0], post[1], 4.5 * u(), INK);
      dCircle(post[0], post[1], 2.6 * u(), '#ffffff');
    }
  }

  function drawMarkers() {
    // Wo landet der Ball, der auf mich zukommt?
    if (sim.ball_live && sim.last_hitter === 1 && sim.bounces === 0 && !sim.ballHidden()) {
      if (V.land_serial !== sim.hit_serial) { V.land_serial = sim.hit_serial; V.land = sim.landing(); }
      if (V.land) {
        const s = Proj.scaleAt(V.land.y);
        const c = V.land.in ? '#ffe14a' : '#ff5a5a';
        const pulse = 0.94 + 0.06 * Math.sin(V.clock * 10);
        const ctr = Proj.ground(V.land.x, V.land.y);
        const r = 0.53 * s * pulse;
        dEllipse(ctr[0], ctr[1], r, r * 0.46, col(INK, 0.16));
        dRing(ctr[0], ctr[1], r, r * 0.46, col(INK, 0.62), 6 * u());
        dRing(ctr[0], ctr[1], r, r * 0.46, c, 3.5 * u());
        dEllipse(ctr[0], ctr[1], 0.16 * r, 0.08 * r, c);
      }
    }
    if (V.aim_mark) {
      const s2 = Proj.scaleAt(V.aim_mark.y), k = V.aim_mark.t / 0.7;
      const ctr = Proj.ground(V.aim_mark.x, V.aim_mark.y);
      dRing(ctr[0], ctr[1], (0.3 + k * 0.5) * s2, (0.3 + k * 0.5) * s2 * 0.42, 'rgba(255,255,255,' + (0.8 * (1 - k)).toFixed(3) + ')', 2.5 * u());
    }
    // Ziellinie während des Wischens (nur in der Anzeige): zeigt, wohin der Schlag geht.
    if (V.aim_line) {
      const p = sim.players[0], L = V.aim_line;
      const from = Proj.ground(p.x, p.y - 0.6), to = Proj.ground(L.x, L.y);
      g.save(); g.setLineDash([10 * u(), 9 * u()]); g.lineDashOffset = -V.clock * 60;
      dLine(from[0], from[1], to[0], to[1], col(INK, 0.45), 6 * u(), 'round');
      dLine(from[0], from[1], to[0], to[1], '#ffffff', 3 * u(), 'round');
      g.restore();
      const s = Proj.scaleAt(L.y) * 0.5;
      dRing(to[0], to[1], s, s * 0.46, col(INK, 0.6), 6 * u());
      dRing(to[0], to[1], s, s * 0.46, '#ffffff', 3.5 * u());
    }
  }

  function ballPos() {
    const b = sim.ball;
    if (sim.phase !== PRE_SERVE && sim.phase !== TOSS) return [b.x, b.y, b.z];
    // Von der freien Hand zum Scheitelpunkt. Ohne Aufschlag fängt die Figur den Ball wieder auf.
    const server = sim.players[sim.server];
    const off = vMul(CharArt.tossOffset(server.ch), 1.95);
    const held = [server.x + off[0] * Z * (server.side === 0 ? 1 : 1), server.y, -off[1]];
    if (sim.phase === PRE_SERVE) return held;
    const t = sim.phase_t / TOSS_APEX;
    held[2] += Math.max(0, b.z - 1.25);
    const k = smoothstep(0.2, 0.8, Math.min(t, 2 - t));
    return [lerp(held[0], b.x, k), lerp(held[1], b.y, k), lerp(held[2], b.z, k)];
  }

  function drawBallShadow() {
    if (!sim.ball_shown || sim.ballHidden() || sim.ball.y > HALF_L + 10) return;
    const b = ballPos();
    const s = Proj.scaleAt(b[1]);
    const k = clamp(1 - b[2] / 9, 0.45, 1);
    const c = Proj.ground(b[0], b[1]);
    dEllipse(c[0], c[1], 0.24 * s * k, 0.11 * s * k, col(INK, 0.14 * k));
    dEllipse(c[0], c[1], 0.18 * s * k, 0.085 * s * k, col(INK, 0.38 * k));
  }

  function flightTrail(c, r) {
    const b = sim.ball;
    let strength = smoothstep(9, 18, Math.hypot(b.vx, b.vy, b.vz));
    if (b.special) strength = 1;
    if (V.trail.length < 2 || strength <= 0) return;
    let a = Proj.point(V.trail[0][0], V.trail[0][1], V.trail[0][2]);
    let width = 0.2;
    const light = mix(c, '#ffffff', 0.3);
    for (let i = 1; i < V.trail.length; i++) {
      const p = Proj.point(V.trail[i][0], V.trail[i][1], V.trail[i][2]);
      const t = i / (V.trail.length - 1);
      const nw = r * (b.special ? 1.0 : 0.78) * t;
      const dx = p[0] - a[0], dy = p[1] - a[1], l = Math.hypot(dx, dy);
      if (l > 0.1) {
        const nx = -dy / l, ny = dx / l;
        dPoly([[a[0] - nx * width, a[1] - ny * width], [p[0] - nx * nw, p[1] - ny * nw], [p[0] + nx * nw, p[1] + ny * nw], [a[0] + nx * width, a[1] + ny * width]], col(light, 0.66 * t * strength * 0.8));
      }
      a = p; width = nw;
    }
  }

  function drawBall() {
    if (sim.ballHidden() || sim.ball.y > HALF_L + 10) return;
    const b = sim.ball;
    const pos = ballPos();
    let r = Math.max(5.5 * Math.max(u(), 0.7), 0.18 * Proj.scaleAt(pos[1]));
    const c = SPECIAL_COL[b.special] || BALL_COL;
    if (b.special === 'anvil') r *= 1.35;
    if (sim.ball_live) flightTrail(c, r);
    const sp = Proj.point(pos[0], pos[1], pos[2]);
    if (b.special && sim.ball_live) {
      const gl = g.createRadialGradient(sp[0], sp[1], r * 0.6, sp[0], sp[1], r * 3.2);
      gl.addColorStop(0, col(c, 0.55)); gl.addColorStop(1, col(c, 0));
      dCircle(sp[0], sp[1], r * 3.2, gl);
    }
    const age = V.clock - V.bounce_at;
    const squash = age < 0.16 ? 0.22 * Math.cos(age * 43) * Math.exp(-age * 21) : 0;
    g.save();
    g.translate(sp[0], sp[1]);
    g.scale(1 + squash, 1 - squash);
    dCircle(0, 0, r + 1.8 * Math.max(u(), 0.7), INK);
    dCircle(0, 0, r, darken(c, 0.19));
    dCircle(-0.06 * r, -0.1 * r, r * 0.9, c);
    // Die Naht zeigt den Drall, das Glanzlicht bleibt auf der Sonnenseite.
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.clip();
    for (let i = 0; i < 2; i++) {
      const an = V.spin + i * Math.PI;
      dArc(Math.cos(an) * -1.22 * r, Math.sin(an) * -1.22 * r, 0.86 * r, an - 0.79, an + 0.79, c === '#ffffff' ? col(INK, 0.33) : 'rgba(255,255,255,0.94)', Math.max(1.1, r * 0.18));
    }
    g.restore();
    dCircle(-0.24 * r, -0.42 * r, 0.17 * r, 'rgba(255,255,255,0.87)');
    g.restore();
  }

  function pose(p) {
    const maxs = p.ch.speed;
    const ps = {
      clock: V.clock, run: p.run_phase, speed: Math.hypot(p.vx, p.vy) / maxs, lateral: p.vx / maxs, swing: -1,
      swing_side: p.swing_side, kind: p.swing_kind, cheer: p.cheer, windup: 0, toss: -1, contact: null,
    };
    if ((sim.phase === PRE_SERVE || sim.phase === TOSS) && sim.server === p.side && sim.mode === 'match') {
      ps.kind = 'serve'; ps.swing_side = 1;
      const t = sim.phase === TOSS ? sim.phase_t / TOSS_APEX : 0;
      ps.toss = clamp(t * (2 - t), 0, 1);
      return ps;
    }
    if (!p.queued) {
      // Die Simulation setzt die Restdauer beim Treffer auf 0,22 s zurück.
      if (p.swing_t > 0 && V.contacts[p.side]) {
        const c = V.contacts[p.side];
        ps.swing = 1 - p.swing_t / 0.34;
        ps.contact = Proj.point(c[0], c[1], c[2]);
        if (p.swing_kind === 'serve') ps.swing_side = 1;
        return ps;
      }
      const miss_age = V.clock - V.whiffs[p.side];
      if (miss_age < 0.18) { ps.swing = lerp(0.28, 1, miss_age / 0.18); return ps; }
    } else ps.windup = smoothstep(0, 0.1, p.queued_age);
    // Ausholen aus Nähe, Richtung und Höhe des sichtbaren Balls ableiten.
    if (sim.ball_live && sim.last_hitter !== p.side && !sim.ballHidden()) {
      const b = sim.ball;
      const dy = (p.y - b.y) * (p.side === 0 ? 1 : -1);
      const lead = clamp((dy - 0.5) / Math.max(Math.abs(b.vy), 1), 0, 0.2);
      const ix = b.x + b.vx * lead, iy = b.y + b.vy * lead, iz = clamp(b.z + b.vz * lead, 0.45, 2.9);
      const dx = ix - p.x;
      const reach = p.ch.reach;
      let near = (1 - smoothstep(0.9, 4.2, dy)) * smoothstep(-1.6, -0.5, dy);
      near *= 1 - smoothstep(reach, reach + 1, Math.abs(dx));
      if (!p.queued) near *= smoothstep(0, 0.2, Math.abs(dx));
      if (near > 0) {
        ps.windup = Math.max(ps.windup, near);
        ps.contact = Proj.point(ix, iy, iz);
        if (!p.queued) { ps.swing_side = dx < 0 ? -1 : 1; ps.kind = iz > 1.9 ? 'smash' : 'drive'; }
      }
    }
    return ps;
  }

  function drawPlayer(p) {
    const feet = Proj.ground(p.x, p.y);
    const s = Proj.scaleAt(p.y);
    const h = 1.95 * s * Z;
    dEllipse(feet[0] + 0.08 * s, feet[1] + 0.02 * s, 0.62 * s, 0.23 * s, col(INK, 0.14));
    dEllipse(feet[0], feet[1], 0.45 * s, 0.15 * s, col(INK, 0.22));
    if (p.charge > 0.05 && !p.is_ai) {
      const full = p.charge >= 1;
      g.save(); g.translate(feet[0], feet[1]); g.scale(1, 0.42);
      dArc(0, 0, 0.8 * s, -Math.PI / 2, -Math.PI / 2 + 6.2832 * p.charge, full ? '#ff7a1a' : '#ffd23f', (full ? 5 : 4) * u() / 0.6);
      g.restore();
    }
    if (p.armed) {
      const a = 0.6 + 0.4 * Math.sin(V.clock * 14);
      dRing(feet[0], feet[1], 0.95 * s, 0.95 * s * 0.42, 'rgba(255,89,204,' + a.toFixed(3) + ')', 5 * u());
      dRing(feet[0], feet[1], 1.25 * s, 1.25 * s * 0.42, 'rgba(255,225,74,' + (a * 0.6).toFixed(3) + ')', 3 * u());
    }
    CharArt.draw(p.ch, feet, h, p.side === 0, pose(p));
    if (p.stun > 0) for (let i = 0; i < 3; i++) {
      const an = V.clock * 9 + i * 6.2832 / 3;
      const sx = feet[0] + Math.cos(an) * h * 0.22, sy = feet[1] - h * 1.02 + Math.sin(an) * h * 0.06;
      dCircle(sx, sy, 5 * u(), INK); dCircle(sx, sy, 3.5 * u(), '#ffd23f');
    }
  }

  function drawMachine() {
    const p = sim.players[1];
    const s = Proj.scaleAt(p.y);
    const f = Proj.ground(p.x, p.y);
    dEllipse(f[0], f[1], 0.7 * s, 0.21 * s, col(INK, 0.22));
    for (const side of [-1, 1]) { const wx = f[0] + 0.42 * side * s, wy = f[1] - 0.12 * s; dCircle(wx, wy, 0.16 * s, INK); dCircle(wx, wy, 0.07 * s, '#ffffff'); }
    const recoil = Math.sin(Math.PI * clamp((V.clock - V.feed_at) / 0.18, 0, 1));
    const cx = f[0], cy = f[1] - s * (0.63 + 0.1 * recoil);
    const bx = cx - 0.55 * s, by = cy - 0.46 * s, bw = 1.1 * s, bh = 0.92 * s;
    dRect(bx - 1.7, by - 1.7, bw + 3.4, bh + 3.4, INK);
    dRect(bx, by, bw, bh, '#ff6757');
    dRect(bx, by, bw, 0.1 * s, '#ffac8a');
    dCircle(cx, cy, 0.39 * s, INK); dCircle(cx, cy, 0.31 * s, '#cadcf4'); dCircle(cx, cy, 0.25 * s, INK);
    if (!sim.ball_live && sim.balls_left > 0 && sim.feed_t < 0.35) dCircle(cx, cy, 0.17 * s, BALL_COL);
  }

  function drawCan(c) {
    const s = Proj.scaleAt(c.y);
    const f = Proj.ground(c.x, c.y);
    const w = 0.34 * s, hh = 0.42 * s;
    dEllipse(f[0], f[1], 0.7 * s, 0.2 * s, col(INK, 0.17));
    const cols = ['#ff6757', '#ffda3b', '#38d7ac'];
    const spots = [[-1.05, 0], [0, 0], [1.05, 0], [-0.52, 1], [0.52, 1], [0, 2]];
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      let cx = f[0] + sp[0] * w, cy = f[1] - (sp[1] + 0.5) * hh;
      let color = cols[i % 3], turn = 0;
      if (c.down) {
        // Die oberen Dosen bleiben länger in der Luft. Nach dem Aufprall entsättigen sich die Farben.
        const age = V.clock - (V.toppled[c.x + ',' + c.y] == null ? -1 : V.toppled[c.x + ',' + c.y]);
        const k = clamp(age / (0.32 + sp[1] * 0.07), 0, 1);
        const side = i % 2 === 0 ? -1 : 1;
        const ex = f[0] + (sp[0] * 1.65 + side * 0.32) * w, ey = f[1] + (-0.53 + 0.2 * side) * w;
        cx = lerp(cx, ex, k); cy = lerp(cy, ey, k);
        cy -= hh * (3.6 + sp[1]) * k * (1 - k);
        turn = side * (1.42 + 0.08 * i) * k;
        color = mix(color, '#9aafca', smoothstep(0.4, 1, k));
      }
      g.save(); g.translate(cx, cy); g.rotate(turn);
      dRect(-w * 0.5 - 1, -hh * 0.5 - 1, w + 2, hh + 2, INK);
      dRect(-w * 0.5, -hh * 0.5, w, hh, color);
      dRect(0.25 * w, -0.5 * hh, w * 0.25, hh, col(INK, 0.2));
      dRect(-0.34 * w, -0.31 * hh, w * 0.17, hh * 0.37, 'rgba(255,255,255,0.65)');
      for (const edge of [-0.5, 0.36]) dRect(-0.5 * w, edge * hh, w, hh * 0.14, '#eff6ff');
      g.restore();
    }
  }

  function drawBounce(f) {
    const sp = Proj.point(f.pos[0], f.pos[1], f.pos[2]);
    const s = Proj.scaleAt(f.pos[1]);
    const k = f.t / f.dur;
    const c = f.out ? '#ff5656' : '#ffffff';
    const r = s * (0.17 + 0.51 * k * (2 - k));
    dRing(sp[0], sp[1], r, r * 0.42, col(c, 1 - k), (4 - 2 * k) * u());
    for (let i = 0; i < 4; i++) {
      const dx = (i < 2 ? -1 : 1) * r * (i % 2 ? 1.14 : 0.7);
      const dy = -s * Math.sin(Math.PI * k) * (i % 2 ? 0.18 : 0.36);
      dCircle(sp[0] + dx, sp[1] + dy, 0.065 * s * (1 - k), col(c, 1 - k));
    }
  }

  function impact(cx, cy, s, k, big, accent, huge) {
    const fade = 1 - k;
    const expansion = 1 - fade * fade;
    const r = s * (0.23 + expansion * (huge ? 1.9 : big ? 0.8 : 0.5));
    dArc(cx, cy, r, 0, 6.2832, 'rgba(255,255,255,' + (fade * fade).toFixed(3) + ')', (1 + 2.8 * fade) * u() * (huge ? 2 : 1));
    const count = huge ? 14 : big ? 9 : 6;
    for (let i = 0; i < count; i++) {
      const an = 0.25 + i * 6.2832 / count;
      const rx = Math.cos(an), ry = Math.sin(an);
      const tip = r * (i % 2 === 0 ? 1.45 : 1.25);
      const len = s * (huge ? 0.8 : big ? 0.41 : 0.26) * fade;
      const inner = Math.max(tip - len, 0.24 * s);
      dLine(cx + rx * inner, cy + ry * inner, cx + rx * tip, cy + ry * tip, col(i % 2 === 0 ? accent : '#ffffff', fade), ((big ? 3.4 : 2.6) * fade + 0.6) * u() * (huge ? 1.6 : 1), 'round');
    }
  }

  function drawEffects() {
    for (const f of V.fx) {
      const k = f.t / f.dur;
      const sp = Proj.point(f.pos[0], f.pos[1], f.pos[2]);
      const s = Proj.scaleAt(f.pos[1]);
      if (f.type === 'hit') impact(sp[0], sp[1], s, k, f.big, f.accent, f.huge);
      else if (f.type === 'puff') dCircle(sp[0], sp[1] - k * 18 * u(), (0.35 + k * 0.5) * s, 'rgba(255,253,244,' + (0.85 * (1 - k)).toFixed(3) + ')');
      else if (f.type === 'text') {
        const px = f.size * u();
        g.font = FONT(px);
        let x = clamp(sp[0] + f.off[0], 12, Math.max(12, Proj.W - f.width - 12));
        const y = sp[1] + f.off[1] - k * (2 - k) * 28 * u();
        g.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
        g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
        g.strokeStyle = '#142956'; g.lineWidth = 6 * u(); g.strokeText(f.text, x, y);
        g.fillStyle = f.color; g.fillText(f.text, x, y);
        g.globalAlpha = 1;
      }
    }
  }

  // ---------------------------------------------------------------- Kulisse
  function drawScenery() {
    const c = sim.court;
    const hz = Proj.ground(0, -HALF_L - 3.6)[1];
    const W = Proj.W, H = Proj.H;
    const sky = g.createLinearGradient(0, 0, 0, hz);
    sky.addColorStop(0, '#' + c.sky_top); sky.addColorStop(1, '#' + c.sky_bot);
    dRect(0, 0, W, hz + 1, sky);
    const img = V.backdrop;
    if (img && img.width) {
      // So groß, dass die Kulisse Breite und Höhe bis zum oberen Rand füllt.
      const sc = Math.max(W / img.width, hz / img.height);
      const bw = img.width * sc, bh = img.height * sc;
      g.drawImage(img, (W - bw) * 0.5, hz - bh, bw, bh);
      if (V.scenery) V.scenery(hz, bw, bh);
    }
    dRect(0, hz - 0.5, W, H - hz + 1, '#' + c.ground);
  }

  V.draw = function () {
    drawScenery();
    drawCourt();
    drawMarkers();
    for (const f of V.fx) if (f.type === 'dust') drawBounce(f);
    // Von hinten nach vorn zeichnen
    const items = [[0, 'net']];
    if (sim.mode !== 'match') {
      items.push([sim.players[1].y, 'machine']);
      sim.cans.forEach((c, i) => items.push([c.y, 'can', i]));
    } else items.push([sim.players[1].y, 'p', 1]);
    items.push([sim.players[0].y, 'p', 0]);
    // Beim Hochwerfen und Schlagen muss der Ball vor der Figur sichtbar bleiben.
    const foreground = sim.ball_live || sim.phase === PRE_SERVE || sim.phase === TOSS;
    if (sim.ball_shown && !foreground) items.push([sim.ball.y + 0.01, 'ball']);
    items.sort((a, b) => a[0] - b[0]);
    drawBallShadow();
    for (const it of items) {
      if (it[1] === 'net') drawNet();
      else if (it[1] === 'ball') drawBall();
      else if (it[1] === 'machine') { drawMachine(); if (V.targets) V.targets(); }
      else if (it[1] === 'can') drawCan(sim.cans[it[2]]);
      else drawPlayer(sim.players[it[2]]);
    }
    if (sim.ball_shown && foreground) drawBall();
    drawEffects();
  };
  V.font = FONT;
  return V;
}
