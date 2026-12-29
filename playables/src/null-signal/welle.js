/* Anzeige 1 – „Halte die Stellung“: Relaisstation 09, Pulskarabiner, Granate, Panzerkoloss. */
(function () {
var L = NS.L, phase, left, boss, grenade, usedGrenade, total;
NS.haze = [1.05, .8, .62]; NS.weather = 'rain'; NS.coreMul = 1.7;
var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="14.500" r="6.500" fill="currentColor"/><path d="M11 8V4h5l3 3.500M8.500 4H16"/></svg>';
NS.start = function () {
  phase = 1; boss = null; grenade = null; usedGrenade = false; total = 17; left = total; NS.equip(0);
  NS.hint(L('Ziehen = zielen · Feuer läuft automatisch', 'Drag to aim · fires automatically'));
  [[-6, 17], [7, 20]].forEach(function (p) { NS.spawn('crawler', p[0], p[1]); });
  NS.after(2.2, function () { [[-17, 21], [0, 24], [15, 21]].forEach(function (p) { NS.spawn('crawler', p[0], p[1]); }); });
  NS.after(5.2, function () { NS.hint(''); [[-22, 20], [-9, 24], [21, 21], [9, 25]].forEach(function (p, i) { NS.spawn(i % 2 ? 'stahlwolf' : 'crawler', p[0], p[1]); }); });
};
NS.onKill = function (f) { if (!f.boss) left = Math.max(0, left - 1); };
function pack() {
  phase = 2; NS.stamp(L('RUDEL IM ANMARSCH', 'PACK INCOMING'), '#ff9a4a'); NS.sfx('horn', .35, 1.25);
  [[-9, 25], [-5, 27], [-1, 25], [3, 27], [7, 25], [-3, 29], [2, 30], [10, 28]].forEach(function (p, i) { NS.spawn(i % 3 === 2 ? 'crawler' : 'stahlwolf', p[0], p[1], { speed: 4.3, weave: .15 }); });
  NS.after(1.3, function () { NS.action(L('GRANATE', 'GRENADE'), ICON, throwIt); NS.hint(L('Granate werfen!', 'Throw the grenade!')); });
}
function throwIt() {
  if (usedGrenade) return; usedGrenade = true; NS.action(null); NS.hint(''); NS.sfx('whoosh', .7);
  var c = [0, 0, 0]; NS.alive().forEach(function (f) { c[0] += f.x; c[1] += f.z; c[2]++; }); if (!c[2]) c = [0, 9, 1];
  grenade = { x: c[0] / c[2], z: c[1] / c[2] - 1.2, t: 0 };
}
function blast(g) {
  NS.slow(.3, .55); NS.cam.shake = 1.1; NS.fx.flash = .75; NS.sfx('grenade', .9); NS.sfx('bigboom', .6);
  NS.boom(g.x, 1, g.z, 4.2); [[-2.2, .8], [2.3, 1], [.3, 2.4]].forEach(function (o, i) { NS.after(.05 + i * .07, function () { NS.boom(g.x + o[0], o[1], g.z + 1, 2.6); }); });
  NS.addPart({ type: 'ring', x: g.x, z: g.z, s: 9, t: 0, life: .6, c: [1, .7, .35] });
  var n = 0; NS.alive().forEach(function (f) { if (Math.hypot(f.x - g.x, f.z - g.z) < 7.5) { NS.hurt(f, 999, { number: false }); n++; } });
  if (n > 1) NS.stamp(L('VOLLTREFFER ×', 'MEGA BLAST ×') + n, '#ff9a4a');
}
function bossTime() {
  phase = 3; NS.sfx('horn', .8); NS.stamp(L('PANZERKOLOSS', 'IRON COLOSSUS'), NS.RED, L('Ziel auf das leuchtende Auge!', 'Aim for the glowing eye!'), 2.2); left = 1;
  boss = NS.spawn('kreuzlauf', 1, 27, { boss: true, scale: 2.05, hp: 3000, speed: 4.2, weave: 0 });
  var st = { charge: -1, cd: 2.4, core: 0, stun: 0, chain: 0 }; boss.st = st;
  boss.onHurt = function (f, d, o) { if (o.head && st.charge >= 0) { st.core++; if (st.core >= 6) { st.charge = -1; st.stun = 1.7; st.cd = 1.4; NS.stamp(L('SCHUSS GESTOPPT!', 'SHOT STOPPED!'), NS.MINT); NS.boom(f.x, 2.3, f.z - .6, 1.3); NS.sfx('boom', .6); NS.cam.shake = .5; } } };
  boss.tick = function (f, dt) {
    var r = Math.hypot(f.x, f.z);
    if (f.state === 'die') {
      f.anim = Math.min(f.anim, 1.3); st.chain -= dt;
      if (st.chain <= 0 && f.t < 2) { st.chain = .2; NS.boom(f.x + NS.rnd(-1.2, 1.2), NS.rnd(.6, 2.6), f.z - .5, NS.rnd(1, 1.8)); NS.sfx('boom', .5, NS.rnd(.8, 1.1)); NS.cam.shake = Math.max(NS.cam.shake, .5); }
      if (f.t > 2.1 && !st.big) { st.big = 1; NS.boom(f.x, 1.5, f.z, 5); NS.fx.flash = .9; NS.cam.shake = 1.2; NS.sfx('bigboom', 1); NS.addPart({ type: 'ring', x: f.x, z: f.z, s: 11, t: 0, life: .7, c: [1, .6, .3] }); }
      return;
    }
    f.anim += dt; f.clip = 'locomotion';
    if (r > 9.5) { f.z -= f.speed * dt; f.x *= 1 - dt * .1; } else { f.x += Math.sin(NS.time() * .7) * dt * 1.1; }
    if (st.stun > 0) { st.stun -= dt; f.flinch = 1; if (Math.random() < dt * 14) NS.sparks(f.x, 2.3, f.z - .5, 2, .7); return; }
    if (st.charge < 0) { st.cd -= dt; if (st.cd <= 0 && r < 14) { st.charge = 0; st.core = 0; NS.sfx('whoosh', .5, .6); } }
    else { st.charge += dt / 1.9; f.clip = 'attack'; f.anim = Math.min(.55, st.charge * .6); if (st.charge >= 1) { st.charge = -1; st.cd = 2.2; f.anim = 0; NS.damagePlayer(24, f); NS.fx.flash = .5; NS.cam.shake = 1; NS.sfx('bigboom', .6, 1.2); NS.addBeam({ x: 0, y: 1.6, z: 1.2, t: 0, life: .12, c: [1, .5, .2], w: 40 }); } }
  };
  boss.draw = function (f) {
    if (f.state === 'die') return; var y = f.k.core[1] * f.scale, p = .55 + .45 * Math.sin(NS.real() * 9), c = Math.max(0, st.charge), s = .55 + p * .12 + c * 1.5, k = .5 / Math.hypot(f.x, f.z);
    NS.board(null, [0, 0, 1, 1], f.x * (1 - k), y, f.z * (1 - k), -s, -s, s * 2, s * 2, [1, .35 + c * .4, .15 + c * .3, .5 + c * .5], { mode: 1, add: 1, over: true });
    if (st.charge >= 0) { var q = 1.7 * (1 - c) + .35; NS.board(null, [0, 0, 1, 1], f.x * (1 - k), y, f.z * (1 - k), -q, -q, q * 2, q * 2, [1, .8, .4, .95], { mode: 2, add: 1, over: true }); }
  };
}
NS.update = function (dt) {
  if (grenade) { grenade.t += dt / .62; if (grenade.t >= 1) { var g = grenade; grenade = null; blast(g); } }
  if (phase === 1 && NS.time() > 6 && NS.alive().length <= 1) pack();
  if (phase === 2 && usedGrenade && !grenade && !NS.alive().length) { phase = 2.5; NS.after(.9, bossTime); }
  if (phase === 2 && !usedGrenade && !NS.alive().length) { usedGrenade = true; NS.action(null); NS.hint(''); }
  if (phase === 3 && boss.state === 'die' && boss.t > 2.1) {
    phase = 4; left = 0; NS.win(); NS.stamp(L('WELLE GESCHAFFT', 'WAVE CLEARED'), NS.GOLD, null, 2);
    NS.after(1.7, function () { NS.finish({ rank: 'S', title: L('WELLE GESCHAFFT!', 'WAVE CLEARED!'), text: NS.score.kills + L(' Abschüsse. Wie weit kommst du?', ' kills. How far can you go?') }); });
  }
};
NS.demoEnd = { rank: 'S', title: L('WELLE GESCHAFFT!', 'WAVE CLEARED!'), text: L('18 Abschüsse. Wie weit kommst du?', '18 kills. How far can you go?') };
NS.over = function () {
  if (!grenade) return; var k = grenade.t, x = NS.lerp(.4, grenade.x, k), z = NS.lerp(1.2, grenade.z, k), y = 1.4 + Math.sin(k * Math.PI) * 2.6 - k * 1.3;
  NS.board(null, [0, 0, 1, 1], x, y, z, -.42, -.42, .84, .84, [1, .55, .2, .9], { mode: 1, add: 1, over: true }); NS.board(null, [0, 0, 1, 1], x, y, z, -.15, -.15, .3, .3, [1, .95, .8, 1], { mode: 1, over: true });
};
NS.bot_action = 0;
var plainBot = function (dt) {
  /* Zielt auf das nächste Ziel, wirft die Granate, sobald sie bereit ist. */
  var best = null, bs = 1e9; NS.alive().forEach(function (f) { var r = Math.hypot(f.x, f.z), y = f.k.core[1] * f.scale, s = r + Math.abs(NS.yawOf(f) - NS.cam.yaw) * 14; if (s < bs && NS.visible(f, y)) { bs = s; best = f; } });
  if (best) NS.steer([best.x, best.k.core[1] * best.scale, best.z], dt, 6.5); NS.hand.down = true;
  if (NS.onAction) { NS.bot_action += dt; if (NS.bot_action > .9) { NS.bot_action = 0; NS.hand.x = NS.S.p ? 603 : 1150; NS.hand.y = NS.S.p ? 905 : 520; NS.onAction(); } } else NS.bot_action = 0;
};
NS.bot = plainBot;
NS.hud = function () {
  var S = NS.S, y = S.top + 20, b = S.p ? S.top + 170 : 82;
  NS.panel(24, y, 250, 62); NS.text(L('WELLE 05', 'WAVE 05'), 42, y + 32, 34, NS.PAPER, 'left', 1, 0); NS.text(phase >= 3 ? 'BOSS' : L('NOCH ', 'LEFT ') + left, 256, y + 33, 24, '#ffb27a', 'right', 1, 0);
  if (boss && boss.state !== 'die' && phase === 3) { NS.panel(S.x - 260, b, 520, 50); NS.text(boss.st.charge >= 0 ? L('KERN TREFFEN  ', 'HIT THE CORE  ') + boss.st.core + '/6' : L('PANZERKOLOSS', 'IRON COLOSSUS'), S.x, b + 16, 22, boss.st.charge >= 0 ? NS.GOLD : NS.PAPER, 'center', 1, 0); NS.bar(S.x - 244, b + 32, 488, 10, boss.hp / boss.max, NS.RED); }
};
NS.info = function () { return { phase: phase, left: left, boss: boss && Math.round(boss.hp) }; };
NS.boot();
})();
