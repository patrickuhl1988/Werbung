/* Anzeige 2 – „Ein Schuss“: Frostline, Spulenlanze mit Zielfernrohr. Halten = zielen, loslassen = Schuss.
   Die Lanze durchschlägt wie im Spiel bis zu zwei weitere Gegner. */
(function () {
var L = NS.L, D = Math.PI / 180, level, hold, post, auto, rounds, shots, hits, idleHold, lined, best, ending, botWait;
var ICO = [L('HALTEN = ZIELEN · LOSLASSEN = SCHUSS', 'HOLD TO AIM · RELEASE TO FIRE'), L('WARTE, BIS SIE HINTEREINANDER STEHEN', 'WAIT UNTIL THEY LINE UP'), L('SCHNELLES ZIEL', 'FAST TARGET'), L('DREI MIT EINEM SCHUSS?', 'THREE WITH ONE SHOT?')];
NS.weather = 'snow'; NS.haze = [.62, .86, 1.05]; NS.noStreak = true; NS.noStatus = true; NS.sens = 1.15;
NS.GUNS[2] = { name: L('SPULENLANZE', 'COIL LANCE'), rate: .9, dmg: 999, mag: 6, reload: 1, snd: 'lance', vol: .8, kick: .05, range: 90, tip: [.58, .63], beam: [.75, .5, 1], manual: true };
var LEVELS = [
  { c: 10.5, foes: [['flimmer', 17, 6.5, .55, 0]] },
  { c: 10.5, foes: [['flimmer', 17, 7, .95, 1.2], ['flimmer', 18.7, -7, .95, 1.2]] },
  { c: 6, foes: [['stahlwolf', 16.5, 17, 1.05, 1.5]] },
  { c: 10.5, foes: [['flimmer', 17.2, 8, .8, 1.3], ['flimmer', 18.8, -6, .8, 1.3], ['flimmer', 20.4, 3.4, .8, 1.3]] }
];
function walk(f, dt) {
  if (f.state === 'die') { f.anim += 0; return; }
  f.age += dt; var p = f.path, a = (p.c + p.A * Math.sin(p.w * f.age + p.p)) * D, v = p.A * Math.cos(p.w * f.age + p.p);
  f.x = Math.sin(a) * p.r; f.z = Math.cos(a) * p.r; f.clip = 'side'; f.face = v > 0 ? -1 : 1; f.anim += dt * (.35 + Math.min(1.1, Math.abs(v * p.w) * .13)) * (f.kind === 'stahlwolf' ? 1.6 : 1);
}
function next() {
  level++; if (level >= LEVELS.length) return;
  var l = LEVELS[level]; l.foes.forEach(function (d) { var f = NS.spawn(d[0], l.c, d[1], { tick: walk, age: 0, path: { c: l.c, r: d[1], A: d[2], w: d[3], p: d[4] } }); walk(f, 0); });
  NS.hint(ICO[level]); if (level) NS.sfx('whoosh', .5); botWait = 0;
}
NS.start = function () { level = -1; hold = false; post = 0; auto = null; rounds = 6; shots = 0; hits = 0; idleHold = 0; lined = []; best = 0; ending = false; botWait = 0; NS.scope = 0; NS.equip(2); next(); };
/* Gegner auf der Schusslinie, von vorn nach hinten */
function onLine() {
  var out = []; NS.alive().map(function (f) { return [f, NS.offsetAt(f)]; }).filter(function (p) { return p[1]; }).sort(function (a, b) { return a[1].r - b[1].r; }).forEach(function (p) {
    var f = p[0], o = p[1], wide = f.k.w * .5 + .1, first = !out.length; if (Math.abs(o.x) > wide || o.y < (first ? -.12 : -.7) || o.y > f.k.h + (first ? .15 : .6)) return;
    if (first && !NS.visible(f, NS.clamp(o.y, .1, f.k.h))) return; if (out.length < 3) out.push({ f: f, head: first && Math.hypot(o.x + f.face * .22, o.y - f.k.core[1]) < .3, y: NS.clamp(o.y, .2, f.k.h) });
  }); return out;
}
function shoot() {
  if (post > .35 || ending) return; var line = onLine(), n = line.length, c = NS.cam; shots++; rounds--; NS.score.shots++; NS.sfx('lance', .95); NS.sfx('boom', .25, 1.5); c.kick += .035; c.shake = .5; post = n ? 1.25 : .55; hold = false; auto = null; lined = [];
  var g = NS.gun(); g.back = 1; g.flash = .06; g.cell = 1; g.rot = 0;
  var far = n ? line[n - 1].f : null, r = far ? Math.hypot(far.x, far.z) + 4 : 24, y = NS.M.eye + Math.tan(c.pitch) * r;
  if (y < 0) { r = -NS.M.eye / Math.tan(c.pitch); y = 0; }
  NS.addBeam({ from: [.1, -.13, .9], x: Math.sin(c.yaw) * r, y: y, z: Math.cos(c.yaw) * r, t: 0, life: .16, c: [.75, .5, 1], w: 16 }); NS.addBeam({ from: [.1, -.13, .9], x: Math.sin(c.yaw) * r, y: y, z: Math.cos(c.yaw) * r, t: 0, life: .1, c: [1, 1, 1], w: 5 });
  if (!n) { NS.sparks(Math.sin(c.yaw) * r, .1, Math.cos(c.yaw) * r, 10, .8); NS.hint(L('Knapp daneben – gleich nochmal!', 'Just missed – try again!')); return; }
  NS.slow(.14, 1); NS.fx.flash = .25; hits += n; best = Math.max(best, n); NS.hint('');
  line.forEach(function (h, i) { NS.after(i * .035, function () { var f = h.f; NS.burst(f.x, h.y, f.z - .3, 1.5, [1.1, .8, 1.6]); NS.addPart({ type: 'glow', x: f.x, y: h.y, z: f.z - .2, s: 2.6, t: 0, life: .4, c: [.7, .4, 1] }); NS.sparks(f.x, h.y, f.z, 14, 1.1); NS.sfx('core', .6, 1 + i * .15); NS.hurt(f, 999, { number: false, head: h.head, push: 5 }); }); });
  NS.setMark({ t: 0, head: line[0].head, kill: true });
  NS.stamp(n === 3 ? L('DREI MIT EINEM SCHUSS!', 'THREE WITH ONE SHOT!') : n === 2 ? L('DOPPELTREFFER!', 'DOUBLE HIT!') : line[0].head ? L('KOPFTREFFER!', 'HEADSHOT!') : L('TREFFER!', 'HIT!'), n > 1 ? NS.GOLD : NS.MINT, null, n > 1 ? 1.5 : 1.1);
  if (rounds <= 0) NS.after(1.2, function () { rounds = 6; NS.sfx('reload', .6); });
}
NS.onDown = function () { if (!ending && post <= .35) { hold = true; auto = null; } };
NS.onUp = function (tap, q) {
  if (ending || !hold) return true; if (tap && NS.scope < .75) { var a = NS.pointAngles([q.x, q.y]); auto = { t: 0, a: a, f: NS.nearest(.25, a) }; return true; }
  hold = false; if (NS.scope > .6) shoot(); return true;
};
NS.onTake = function () { hold = false; auto = null; };
NS.update = function (dt, rdt) {
  post = Math.max(0, post - rdt); var on = (hold || auto || post > .3) ? 1 : 0; NS.scope = NS.clamp(NS.scope + (on ? rdt * 5.5 : -rdt * 5), 0, 1);
  var k = NS.scope * NS.scope * (3 - 2 * NS.scope); NS.cam.zoom = 1 + 1.75 * k; NS.noMagnet = NS.scope < .5;
  if (auto) { auto.t += rdt; if (auto.f && auto.f.state !== 'die') NS.steer([auto.f.x, auto.f.k.core[1], auto.f.z], rdt, 14); else NS.look((auto.a[0] - NS.cam.yaw) * rdt * 12, (auto.a[1] - NS.cam.pitch) * rdt * 12); if (auto.t > .42) shoot(); }
  if (post <= 0 && NS.scope > .8) { lined = onLine(); if (lined.length) { NS.slow(lined.length > 1 ? .3 : .55, .08); if (!idleHold) NS.sfx('breath', .4); idleHold = 1; } else idleHold = 0; } else { lined = []; }
  if (!NS.alive().length && post <= 0 && !ending) {
    if (level < LEVELS.length - 1) next();
    else { ending = true; NS.win(); NS.hint(''); var s = shots <= 5; NS.after(.5, function () { NS.finish({ rank: s ? 'S' : 'A', title: hits + L(' TREFFER', ' HITS') + ' · ' + shots + (shots === 1 ? L(' SCHUSS', ' SHOT') : L(' SCHÜSSE', ' SHOTS')), text: best > 2 ? L('Drei mit einem Schuss. Dein Auftrag wartet.', 'Three with one shot. Your mission awaits.') : L('Schaffst du alle drei mit einem Schuss?', 'Can you get all three with one shot?') }); }); }
  }
};
NS.demoEnd = { rank: 'S', title: L('7 TREFFER · 4 SCHÜSSE', '7 HITS · 4 SHOTS'), text: L('Drei mit einem Schuss. Dein Auftrag wartet.', 'Three with one shot. Your mission awaits.') };
NS.bot = function (dt) {
  if (ending || post > 0) { NS.hand.down = false; return; } var f = NS.alive().sort(function (a, b) { return a.z - b.z; })[0]; if (!f) return; botWait += dt; if (botWait < .7) { NS.hand.down = false; return; }
  hold = true; NS.hand.down = true; var n = NS.alive().length, y = f.k.core[1] - (n > 1 ? .18 : .05);
  if (n > 1) { var c = LEVELS[level].c * D; NS.steer([Math.sin(c) * f.path.r, y, Math.cos(c) * f.path.r], dt, 5); } else NS.steer([f.x - f.face * .15, y, f.z], dt, 9);
  if (NS.scope > .95 && lined.length >= Math.min(n, 3) && botWait > 1.7) { botWait = 0; NS.hand.down = false; shoot(); }
};
NS.hud = function () {
  var h = NS.hx, U = NS.U(), S = NS.S, X = S.x, Y = S.y, a = NS.clamp((NS.scope - .45) * 2.4, 0, 1), i;
  if (a > 0) {
    var R = S.p ? 330 : 292, B = R - 24, c = lined.length > 1 ? NS.GOLD : lined.length ? '#ff8a5a' : NS.MINT; h.globalAlpha = a; h.fillStyle = '#020507'; h.beginPath(); h.rect(0, 0, S.w * U, S.h * U); h.arc(X * U, Y * U, R * U, 0, Math.PI * 2, true); h.fill();
    var g = h.createRadialGradient(X * U, Y * U, R * .86 * U, X * U, Y * U, R * U); g.addColorStop(0, 'rgba(2,5,7,0)'); g.addColorStop(1, 'rgba(2,5,7,.75)'); h.fillStyle = g; h.beginPath(); h.arc(X * U, Y * U, R * U, 0, Math.PI * 2); h.fill();
    h.strokeStyle = '#26343b'; h.lineWidth = 9 * U; h.beginPath(); h.arc(X * U, Y * U, (R + 3) * U, 0, Math.PI * 2); h.stroke(); h.strokeStyle = c; h.lineWidth = 2 * U; h.beginPath(); h.arc(X * U, Y * U, (R - 5) * U, 0, Math.PI * 2); h.stroke();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { NS.line(X + d[0] * 26, Y + d[1] * 26, X + d[0] * B, Y + d[1] * B, 1.6, c); NS.line(X + d[0] * 150, Y + d[1] * 150, X + d[0] * B, Y + d[1] * B, 4, c); });
    for (i = 1; i < 5; i++) NS.line(X - 8, Y + 26 + i * 26, X + 8, Y + 26 + i * 26, 1.6, c);
    h.fillStyle = c; h.beginPath(); h.arc(X * U, Y * U, 3.2 * U, 0, Math.PI * 2); h.fill();
    if (lined.length) { h.strokeStyle = c; h.lineWidth = 3 * U; h.beginPath(); h.arc(X * U, Y * U, (17 + Math.sin(NS.real() * 12) * 2) * U, 0, Math.PI * 2); h.stroke(); var r = Math.hypot(lined[0].f.x, lined[0].f.z); NS.text(r.toFixed(0) + ' m', X + 36, Y - 30, 26, c, 'left', a); }
    if (lined.length > 1) NS.text(L('JETZT! ×', 'NOW! ×') + lined.length, X, Y + 110, 48, NS.GOLD, 'center', a);
    h.globalAlpha = 1;
  }
  var y = S.top + 20, rx = S.w - 270, ry = S.h - 86;
  NS.panel(24, y, 236, 62); NS.text('FROSTLINE', 42, y + 32, 30, NS.PAPER, 'left', 1, 0); for (i = 0; i < 4; i++) { h.fillStyle = i < level || ending ? NS.MINT : i === level ? NS.GOLD : 'rgba(255,255,255,.25)'; h.fillRect((168 + i * 20) * U, (y + 22) * U, 13 * U, 18 * U); }
  NS.panel(rx, ry, 246, 62); NS.text(L('LANZE', 'LANCE'), rx + 18, ry + 32, 28, '#cbb8ff', 'left', 1, 0); for (i = 0; i < 6; i++) { h.fillStyle = i < rounds ? '#cbb8ff' : 'rgba(255,255,255,.18)'; h.fillRect((rx + 102 + i * 22) * U, (ry + 14) * U, 12 * U, 34 * U); }
};
NS.info = function () { return { level: level, shots: shots, hits: hits, best: best, scope: +NS.scope.toFixed(2), lined: lined.length }; };
NS.boot();
})();
