/* ===== Zeichenhilfen und Figuren =====
 * Übertragung von scripts/match/char_art.gd: Die Figuren bestehen wie im Spiel aus einfachen Formen,
 * von hinten (eigene Figur unten) oder von vorn (Gegner oben).
 */
const INK = '#1d2b53';
let g = null; // 2D-Kontext, wird in main.js gesetzt

const _rgb = {};
function rgb(hex) {
  let c = _rgb[hex];
  if (!c) { const h = hex.replace('#', ''); c = _rgb[hex] = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  return c;
}
function col(hex, a) { if (a == null || a >= 1) return hex[0] === '#' ? hex : '#' + hex; const c = rgb(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, a).toFixed(3) + ')'; }
function mix(h1, h2, t) { const a = rgb(h1), b = rgb(h2); const f = (i) => Math.round(a[i] + (b[i] - a[i]) * t).toString(16).padStart(2, '0'); return '#' + f(0) + f(1) + f(2); }
function darken(hex, k) { return mix(hex, '#000000', k); }

function dCircle(x, y, r, c) { if (r <= 0) return; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
function dLine(ax, ay, bx, by, c, w, cap) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = cap || 'butt'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
function dPoly(pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); }
function dPolyline(pts, c, w, closed) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (closed) g.closePath(); g.stroke(); }
function dArc(x, y, r, a0, a1, c, w) { if (r <= 0) return; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke(); }
function dRect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function dEllipse(x, y, rx, ry, c) { if (rx <= 0 || ry <= 0) return; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.fill(); }
function dRing(x, y, rx, ry, c, w) { if (rx <= 0 || ry <= 0) return; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.stroke(); }
function rrect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// Vektoren als [x, y]
const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
const vSub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const vMul = (a, k) => [a[0] * k, a[1] * k];
const vLerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const vLen = (a) => Math.hypot(a[0], a[1]);
function vLimit(a, n) { const l = vLen(a); return l > n && l > 0 ? [a[0] / l * n, a[1] / l * n] : a; }

const CharArt = (() => {
  // MatchSim startet mit 0,34 s Schwung. Ab dem Treffer bleiben 0,22 s.
  const IMPACT = 1 - 0.22 / 0.34;
  const TOSS_ARM = [0.14, 0.04];

  /** Ball auf der freien Hand, relativ zu den Füßen und zur unskalierten Figurenhöhe. */
  function tossOffset(ch) {
    const h = ch.height == null ? 1 : ch.height;
    return [(-0.86 * (ch.build || 0.17) - TOSS_ARM[0]) * h, (-0.655 + TOSS_ARM[1]) * h];
  }

  function cap(a, b, r, c, o) {
    if (o > 0) dLine(a[0], a[1], b[0], b[1], INK, (r + o) * 2, 'round');
    dLine(a[0], a[1], b[0], b[1], c, r * 2, 'round');
  }
  function dot(c, r, color, o) { if (o > 0) dCircle(c[0], c[1], r + o, INK); dCircle(c[0], c[1], r, color); }
  function poly(pts, color, o) { dPoly(pts, color); if (o > 0) dPolyline(pts, INK, o * 1.6, true); }
  /** Durchgehende Kontur über Ellbogen und Knie. */
  function joint(a, j, b, r, c, o) { cap(a, j, r + o, INK, 0); cap(j, b, r + o, INK, 0); cap(a, j, r, c, 0); cap(j, b, r, c, 0); }
  function arcPt(start, end, t, bow) { const p = vLerp(start, end, t), k = 4 * t * (1 - t); return [p[0] + bow[0] * k, p[1] + bow[1] * k]; }

  /** Nachziehende Sichel auf der Bahn des Schlägerkopfs, in Schulterkoordinaten. */
  function streak(shoulder, scale, start, hit, finish, bow, t) {
    let prev = null;
    const fade = 1 - smoothstep(0.55, 1, t);
    for (let i = 0; i < 10; i++) {
      const k = i / 9;
      const u = t - 0.8 * (1 - k);
      let p = u < 0 ? vLerp(start, hit, 1 + u) : arcPt(hit, finish, u, bow);
      p = [shoulder[0] + p[0] * scale[0], shoulder[1] + p[1] * scale[1]];
      if (i > 0) dLine(prev[0], prev[1], p[0], p[1], 'rgba(255,255,255,' + (k * fade * 0.78).toFixed(3) + ')', Math.max(0.5, scale[1] * k * 0.066), 'round');
      prev = p;
    }
  }

  function racket(hand, center, h, accent, skin, o) {
    const axis = vSub(center, hand);
    const neck = vLerp(hand, center, 0.72);
    dLine(hand[0], hand[1], neck[0], neck[1], INK, h * 0.033 + o);
    dLine(hand[0], hand[1], neck[0], neck[1], accent, h * 0.022);
    dot(hand, h * 0.044, skin, o * 0.8);
    g.save();
    g.translate(center[0], center[1]);
    g.rotate(Math.atan2(axis[1], axis[0]) + Math.PI * 0.5);
    g.scale(0.76, 1);
    const r = h * 0.119;
    dCircle(0, 0, r + o, INK);
    dCircle(0, 0, r, accent);
    dCircle(0, 0, r * 0.78, '#f5fbff');
    const mesh = col(INK, 0.38);
    for (const i of [-1, 0, 1]) {
      const px = i * r * 0.39, py = r * 0.68;
      dLine(px, -py, px, py, mesh, 1);
      dLine(-py, px, py, px, mesh, 1);
    }
    g.restore();
  }

  /** windup und toss laufen vor dem Schlag von 0 bis 1. contact ist die projizierte Ballposition beim Treffen. */
  function draw(ch, feet, h_in, back, pose) {
    const h = h_in * (ch.height == null ? 1 : ch.height);
    const o = Math.max(1.1, h * 0.02);
    const id = ch.id;
    const shirt = '#' + ch.shirt, pants = '#' + ch.pants, skin = '#' + ch.skin, hair = '#' + ch.hair, accent = '#' + ch.accent;
    const run = pose.run || 0;
    const amt = clamp(pose.speed || 0, 0, 1);
    const cheer = pose.cheer || 0;
    const swing = pose.swing == null ? -1 : pose.swing;
    const side = (pose.swing_side == null ? 1 : pose.swing_side) < 0 ? -1 : 1;
    const kind = pose.kind || '';
    const lateral = clamp(pose.lateral || 0, -1, 1);
    const toss = pose.toss == null ? -1 : pose.toss;
    const windup = Math.max(pose.windup || 0, toss);
    const celebrate = smoothstep(0, 0.12, cheer) * smoothstep(0, 0.1, 1.2 - cheer);
    const strike = smoothstep(IMPACT - 0.13, IMPACT, swing);
    const follow = 1 - Math.pow(1 - clamp((swing - IMPACT) / 0.31, 0, 1), 2);
    const recover = smoothstep(0.63, 1, swing);
    const hit = strike * (1 - follow);
    const finish = follow * (1 - recover);
    const prep = windup * (1 - strike);
    const plant = prep + hit + finish;
    // Die Schulter dreht sich für die Rückhand mit. In Ruhe bleibt der Schläger rechts.
    const turn = lerp(1, side, plant);
    const goal = pose.contact || [feet[0] + 0.5 * side * h, feet[1] - 0.65 * h];
    const relative = [(goal[0] - feet[0]) / h, (goal[1] - feet[1]) / h];
    const low = smoothstep(-0.54, -0.16, relative[1]);
    const high = 1 - smoothstep(-1.43, -1.0, relative[1]);
    const reach = smoothstep(0.39, 0.75, Math.abs(relative[0]));
    const step = Math.sin(run) * amt * (1 - plant * 0.8);
    const hop = high * (0.12 * hit + 0.055 * finish) + Math.abs(Math.sin(cheer * 10)) * 0.14 * celebrate;
    const bend = prep * 0.07 + hit * low * 0.14 + finish * 0.045;
    const lean = side * (0.055 * prep + hit * (0.026 + 0.13 * reach) - 0.05 * finish) + lateral * 0.075;
    const bob = Math.abs(step) * 0.035 + Math.sin((pose.clock || 0) * 3.9) * 0.008 * (1 - plant);
    const w = h * (ch.build || 0.17);
    const P = (x, y) => [feet[0] + x * h, feet[1] + y * h];
    const hip = P(lean * 0.38, -0.36 - hop + bend * 0.72 - bob * 0.75);
    const chest = P(lean, -0.645 - hop + bend - bob);
    const head = [chest[0] + lean * 0.34 * h, chest[1] + (-0.233 + bend * 0.15 - bob * 0.15) * h];
    const hr = h * 0.146;
    const fwd = back ? -1 : 1;

    // Ausfallschritt mit gebeugten Knien. Der hintere Fuß dreht erst nach dem Treffer.
    for (const leg of [-1, 1]) {
      const lift = Math.max(0, leg * Math.cos(run)) * amt * (1 - plant);
      const stride = step * leg * lateral;
      const spread = 0.124 + 0.065 * plant + 0.05 * stride + 0.044 * reach * hit;
      const foot = P(leg * spread, -hop - lift * 0.11 + step * leg * 0.03);
      if (leg === -side) foot[1] -= finish * h * 0.054;
      const root = [hip[0] + leg * w * 0.45, hip[1]];
      const mid = vLerp(root, foot, 0.5);
      const knee = [mid[0] + (leg * (0.024 + bend * 0.53) + lateral * lift * 0.07) * h, mid[1] + fwd * lift * 0.03 * h];
      joint(root, knee, foot, h * 0.052, pants, o);
      const toe = [foot[0] + (leg * 0.057 + lateral * lift * 0.024) * h, foot[1] + fwd * 0.022 * h];
      cap(foot, toe, h * 0.044, '#ffffff', o);
      dLine(foot[0], foot[1], toe[0], toe[1], accent, h * 0.024);
    }

    // Rock oder Kittel unter dem Rumpf
    if (id === 'hilde') {
      poly([[hip[0] - w * 0.95, hip[1] - h * 0.03], [hip[0] + w * 0.95, hip[1] - h * 0.03], [hip[0] + w * 1.25, hip[1] + h * 0.2], [hip[0] - w * 1.25, hip[1] + h * 0.2]], pants, o);
    } else if (id === 'kasimir') {
      poly([[hip[0] - w * 0.95, hip[1] - h * 0.03], [hip[0] + w * 0.95, hip[1] - h * 0.03], [hip[0] + w * 1.1, hip[1] + h * 0.15], [hip[0] - w * 1.1, hip[1] + h * 0.15]], shirt, o);
    }

    // Freier Arm
    const free_side = -turn;
    const sh_free = [chest[0] + free_side * w * 0.86, chest[1] - h * 0.01];
    let free_arm = [0.06 - step * 0.07, 0.22 + step * 0.045];
    free_arm = vLerp(vLerp(free_arm, [0.24, 0.04], plant), [0.15, 0.18], finish);
    if (toss >= 0) free_arm = vLerp(TOSS_ARM, [0.1, -0.29], toss);
    free_arm = vLerp(free_arm, [0.14, -0.25], celebrate);
    const free_hand = [sh_free[0] + free_arm[0] * free_side * h, sh_free[1] + free_arm[1] * h];
    const fm = vLerp(sh_free, free_hand, 0.5);
    const free_elbow = [fm[0] + free_side * 0.068 * h, fm[1] + 0.035 * h];
    joint(sh_free, free_elbow, free_hand, h * 0.04, skin, o);
    cap(sh_free, vLerp(sh_free, free_elbow, 0.5), h * 0.058, shirt, o);

    // Rumpf
    const hem = [hip[0], hip[1] - w * 0.73];
    cap(hem, chest, w, darken(shirt, 0.15), o);
    cap([hem[0] - 0.12 * w, hem[1] - 0.13 * w], [chest[0] - 0.12 * w, chest[1] - 0.04 * w], w * 0.87, shirt, 0);
    if (id === 'juna') {
      const bag = [hip[0] + w * 0.84 + step * h * 0.034, hip[1] - h * (0.03 + Math.abs(step) * 0.03)];
      cap([chest[0] - w * 0.69, chest[1] - w * 0.47], bag, h * 0.018, '#b76231', o * 0.48);
      cap([bag[0] - w * 0.2, bag[1]], [bag[0] + w * 0.2, bag[1]], h * 0.061, '#b76231', o * 0.8);
      dot(bag, h * 0.022, '#ffe596', 0);
    } else if (id === 'timo') {
      if (back) dLine(chest[0] - w * 0.6, chest[1], chest[0] + w * 0.6, chest[1], accent, h * 0.022);
      else { dot([chest[0], chest[1] - w * 0.75], h * 0.035, accent, 0); dRect(hip[0] - w * 0.6, chest[1] - h * 0.02, w * 1.2, h * 0.24, '#dfeaf5'); }
    } else if (id === 'brunhild') {
      if (back) {
        dLine(chest[0] - w * 0.6, chest[1] - w * 0.5, hip[0] + w * 0.6, hip[1] - h * 0.04, accent, h * 0.03);
        dLine(chest[0] + w * 0.6, chest[1] - w * 0.5, hip[0] - w * 0.6, hip[1] - h * 0.04, accent, h * 0.03);
      } else dRect(hip[0] - w * 0.65, chest[1] - h * 0.03, w * 1.3, h * 0.27, accent);
    } else if (id === 'hilde') {
      dLine(chest[0], chest[1] - w * 0.6, hip[0], hip[1] - h * 0.02, accent, h * 0.02);
    } else if (id === 'kasimir' && !back) {
      for (let i = 0; i < 3; i++) dot([chest[0], chest[1] - w * 0.3 + i * h * 0.07], h * 0.014, INK, 0);
    }

    // Lokale Schlagbahn. Hand und Schlägerkopf folgen getrennten Bögen.
    const shoulder = [chest[0] + turn * w * 0.87, chest[1] - h * 0.01];
    const scale = [side * h, h];
    const rest_hand = [(0.158 + step * 0.036) * side, 0.13 - step * 0.055];
    const rest_tip = [rest_hand[0] + (0.18 + step * 0.045) * side, rest_hand[1] - 0.20 + step * 0.034];
    const overhead = kind === 'serve' ? 1 : smoothstep(0.83, 1.16, -relative[1]);
    let start_hand = vLerp([0.158, 0.218], [0.229, -0.065], overhead);
    let start_tip = vAdd(start_hand, vLerp([0.248, 0.095], [0.213, -0.173], overhead));
    const contact = vLimit([(goal[0] - shoulder[0]) / scale[0], (goal[1] - shoulder[1]) / scale[1]], 0.58);
    let grip = vAdd(vMul(contact, 0.51), vMul([0.12, 0.105], 1 - smoothstep(0.04, 0.48, vLen(contact))));
    grip = vLimit(grip, 0.302);
    // Beim Anflug schon beschleunigen, bevor das Ereignis den genauen Treffpunkt liefert.
    if (toss >= 0) {
      const extension = smoothstep(0.82, 1, toss);
      start_hand = vLerp(start_hand, [0.155, -0.175], extension);
      start_tip = vLerp(start_tip, [0.245, -0.428], extension);
    } else if (pose.contact) {
      const lead = smoothstep(0.68, 1, prep) * 0.43;
      start_hand = vLerp(start_hand, grip, lead);
      start_tip = vLerp(start_tip, contact, lead);
    }
    let end_hand = [-0.194, 0.037], end_tip = [-0.457, -0.031], bow = [0.043, -0.114];
    if (kind === 'serve' || kind === 'smash') { end_hand = [-0.14, 0.19]; end_tip = [-0.373, 0.323]; bow = [0.36, 0]; }
    else if (kind === 'topspin' || kind === 'lob') { end_hand = [0.025, -0.227]; end_tip = [-0.061, -0.484]; bow = [0.152, -0.044]; }
    else if (kind === 'drop') { end_hand = [0.158, 0.064]; end_tip = [0.124, -0.199]; bow = [0.072, 0]; }
    let wrist = vLerp(vLerp(rest_hand, start_hand, prep), arcPt(grip, end_hand, follow, vMul(bow, 0.48)), strike);
    let tip = vLerp(vLerp(rest_tip, start_tip, prep), arcPt(contact, end_tip, follow, bow), strike);
    wrist = vLerp(arcPt(wrist, rest_hand, recover, [0.031, 0.067]), [0.153 * side, -0.23], celebrate);
    tip = vLerp(arcPt(tip, rest_tip, recover, [0.103, 0.24]), [0.253 * side, -0.486], celebrate);
    if (strike >= 1 && follow < 1) streak(shoulder, scale, start_tip, contact, end_tip, bow, follow);
    const hand = [shoulder[0] + wrist[0] * scale[0], shoulder[1] + wrist[1] * scale[1]];
    const em = vLerp(shoulder, hand, 0.5);
    const ek = h * (1 - 0.79 * hit);
    const elbow = [em[0] + 0.026 * turn * ek, em[1] + 0.077 * ek];
    joint(shoulder, elbow, hand, h * 0.04, skin, o);
    cap(shoulder, vLerp(shoulder, elbow, 0.48), h * 0.058, shirt, o);
    racket(hand, [shoulder[0] + tip[0] * scale[0], shoulder[1] + tip[1] * scale[1]], h, accent, skin, o);

    // Kopf, Haare, Gesicht
    if (back) {
      dot(head, hr, skin, o);
      dot([head[0], head[1] - hr * 0.07], hr * 0.98, darken(hair, 0.2), 0);
      dot([head[0] - hr * 0.12, head[1] - hr * 0.16], hr * 0.85, hair, 0);
    } else {
      dot([head[0], head[1] - hr * 0.15], hr * 1.05, hair, o);
      dot([head[0], head[1] + hr * 0.055], hr * 0.875, skin, 0);
      const ey = head[1] + hr * 0.05;
      dCircle(head[0] - hr * 0.38, ey, hr * 0.13, INK);
      dCircle(head[0] + hr * 0.38, ey, hr * 0.13, INK);
      if (cheer > 0) dCircle(head[0], head[1] + hr * 0.5, hr * 0.22, INK);
      else dArc(head[0], head[1] + hr * 0.3, hr * 0.3, 0.3, Math.PI - 0.3, INK, Math.max(1, o * 0.8));
    }

    // Was die Figur unverwechselbar macht
    if (id === 'juna') {
      const top = [];
      for (let i = 0; i < 9; i++) { const an = Math.PI + Math.PI * i / 8; top.push([head[0] + Math.cos(an) * hr * 1.1, head[1] + Math.sin(an) * hr - hr * 0.2]); }
      poly(top, shirt, o);
      dArc(head[0], head[1] - hr * 0.2, hr * 0.76, 3.65, 4.65, '#fff5be', hr * 0.14);
      cap([head[0] - hr * 0.8, head[1] - hr * 0.2 + fwd * hr * 0.25], [head[0] + hr * 0.8, head[1] - hr * 0.2 + fwd * hr * 0.25], hr * 0.16, accent, o * 0.6);
      if (back) {
        const sway = step * 0.055 - lean * 0.93 + side * finish * 0.103;
        const tail = [head[0] + hr * 0.25 + h * sway, head[1] + hr * 1.7];
        cap([head[0], head[1] + hr * 0.5], tail, hr * 0.33, hair, o * 0.7);
        const te = vLerp(head, tail, 0.86);
        dLine(head[0] - hr * 0.12, head[1] + hr * 0.65, te[0], te[1], '#c57438', hr * 0.14);
      }
    } else if (id === 'timo') {
      cap([head[0], head[1] - hr * 0.85], [head[0], head[1] - hr * 1.5], hr * 0.72, '#ffffff', o);
      for (const dx of [-0.6, 0, 0.6]) dot([head[0] + dx * hr, head[1] - hr * 1.9], hr * 0.55, '#ffffff', o);
      dCircle(head[0], head[1] - hr * 1.6, hr * 0.7, '#ffffff');
    } else if (id === 'brunhild') {
      cap([head[0] - hr * 0.95, head[1] + hr * 0.2], [head[0] - hr * 1.15, head[1] + hr * 1.9], hr * 0.3, hair, o * 0.7);
      cap([head[0] + hr * 0.95, head[1] + hr * 0.2], [head[0] + hr * 1.15, head[1] + hr * 1.9], hr * 0.3, hair, o * 0.7);
      dLine(head[0] - hr, head[1] - hr * 0.45, head[0] + hr, head[1] - hr * 0.45, shirt, hr * 0.3);
    } else if (id === 'hilde') {
      dot([head[0], head[1] - hr * 1.15], hr * 0.5, hair, o);
      if (!back) for (const dx of [-0.38, 0.38]) dArc(head[0] + dx * hr, head[1] + hr * 0.05, hr * 0.3, 0, 6.2832, accent, Math.max(1.2, o));
    } else if (id === 'kasimir') {
      for (let i = 0; i < 5; i++) {
        const an = Math.PI + Math.PI * (i + 0.5) / 5;
        const c = Math.cos(an), s = Math.sin(an);
        const base = [head[0] + c * hr * 0.75, head[1] + s * hr * 0.75];
        const spike = [head[0] + c * hr * 1.75, head[1] + s * hr * 1.75];
        const perp = [-s * hr * 0.34, c * hr * 0.34];
        poly([vSub(base, perp), spike, vAdd(base, perp)], hair, o * 0.7);
      }
      if (back) dLine(head[0] - hr, head[1] - hr * 0.1, head[0] + hr, head[1] - hr * 0.1, accent, hr * 0.26);
      else for (const dx of [-0.4, 0.4]) {
        dot([head[0] + dx * hr, head[1] + hr * 0.02], hr * 0.3, '#bfeaff', 0);
        dArc(head[0] + dx * hr, head[1] + hr * 0.02, hr * 0.32, 0, 6.2832, accent, Math.max(1.4, o * 1.2));
      }
    }
  }
  return { draw, tossOffset };
})();
