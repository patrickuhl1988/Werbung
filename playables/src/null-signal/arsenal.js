/* Anzeige 3 – „Wähle deine Waffe“: Ironwake, Waffe und zwei Power-ups wählen, dann den Titan stoppen. */
(function () {
var L = NS.L, phase, left, boss, chips, perks, base, queue;
NS.weather = 'rain'; NS.minReach = 4.1; NS.haze = [.95, .72, .85];
var WEAPONS = [
  { id: 0, img: 'card0', cls: 'weapon', name: L('PULSKARABINER', 'PULSE CARBINE'), text: L('Schnelles Dauerfeuer', 'Rapid automatic fire') },
  { id: 3, img: 'card3', cls: 'weapon', name: 'BREACH S12', text: L('Brutal auf kurze Distanz', 'Brutal at close range') },
  { id: 1, img: 'card1', cls: 'weapon', name: L('ECHO-STREUWERFER', 'ECHO SCATTERGUN'), text: L('Trifft mehrere Gegner', 'Hits several enemies') }];
var PERKS = [
  { id: 'rapid', img: 'perk_rapid', name: L('SCHNELLFEUER', 'RAPID FIRE'), text: L('Kürzere Feuerpause', 'Less time between shots') },
  { id: 'explosive', img: 'perk_explosive', name: L('EXPLOSIVGESCHOSSE', 'EXPLOSIVE ROUNDS'), text: L('Abschüsse explodieren', 'Kills explode') },
  { id: 'hollow', img: 'perk_hollow', name: L('HOHLLADUNG', 'HOLLOW CHARGE'), text: L('Mehr Schaden pro Schuss', 'More damage per shot') },
  { id: 'core', img: 'perk_core', name: L('KERNJÄGER', 'CORE HUNTER'), text: L('Mehr Schaden auf Kerne', 'More weak point damage') }];
function apply() {
  var g = NS.gun(); g.rate = base.rate * (perks.rapid ? .7 : 1); g.dmg = base.dmg * (perks.hollow ? 1.35 : 1); NS.coreMul = perks.core ? 2.5 : 1.6; if (perks.rapid) { g.mag = Math.round(base.mag * 1.3); g.ammo = g.mag; }
}
function wave(list, n) { left = list.length; queue = list.length; list.forEach(function (d) { NS.after(d[3], function () { queue--; NS.spawn(d[0], d[1], d[2], d[4]); }); }); NS.stamp(L('WELLE ', 'WAVE ') + n, NS.PAPER, null, .9); }
NS.start = function () {
  phase = 0; left = 0; queue = 0; boss = null; chips = []; perks = {}; NS.equip(0); NS.gun().draw = 0; NS.gun().cd = 99; NS.autoPick = 1;
  /* Kulisse mit anrückenden Gegnern hinter der Kartenwahl */
  [['crawler', -7, 24], ['crawler', 6, 26], ['kreuzlauf', 0, 28]].forEach(function (d) { var f = NS.spawn(d[0], d[1], d[2]); f.immune = true; });
  NS.choose(L('WÄHLE DEINE WAFFE', 'CHOOSE YOUR WEAPON'), WEAPONS, function (id) {
    NS.foes().length = 0; NS.equip(id); base = NS.GUNS[id]; apply(); chips.push(base.name); phase = 1; NS.hint(L('Ziehen = zielen · Feuer läuft automatisch', 'Drag to aim · fires automatically')); NS.after(5, function () { NS.hint(''); });
    wave([['crawler', -5, 15, .1], ['crawler', 6, 17, .3], ['crawler', -1, 20, 1], ['crawler', -13, 18, 2.2], ['crawler', 11, 19, 2.8], ['kreuzlauf', 2, 22, 3.2], ['crawler', -5, 21, 4.4], ['crawler', 4, 21, 4.8]], '14');
  });
};
NS.onKill = function (f, o) {
  if (f.boss) return; if (!f.extra) left = Math.max(0, left - 1);
  if (perks.explosive && !o.chain) { NS.boom(f.x, .8, f.z, 2.4); NS.addPart({ type: 'ring', x: f.x, z: f.z, s: 4.5, t: 0, life: .4, c: [1, .6, .3] }); NS.alive().forEach(function (e) { if (e !== f && Math.hypot(e.x - f.x, e.z - f.z) < 3.8) NS.hurt(e, 95, { chain: e.boss ? 0 : 1 }); }); }
};
function pick(title, ids, next) { NS.autoPick = 1; NS.choose(title, PERKS.filter(function (p) { return ids.indexOf(p.id) >= 0; }), function (id) { perks[id] = 1; chips.push(PERKS.filter(function (p) { return p.id === id; })[0].name); apply(); next(); }); }
function second() {
  phase = 2; wave([['crawler', -4, 18, .1], ['crawler', 0, 19, .2], ['crawler', 4, 18, .3], ['kreuzlauf', -10, 22, 1], ['crawler', 8, 20, 1.6], ['crawler', 11, 21, 1.7], ['crawler', 5, 22, 1.9], ['kreuzlauf', 3, 24, 2.6], ['crawler', -5, 22, 3.4], ['crawler', -8, 21, 3.5], ['crawler', -2, 23, 3.7], ['crawler', 1, 24, 3.9]], '15');
}
function titan() {
  phase = 3; left = 1; NS.sfx('horn', .85); NS.stamp('TITAN', NS.RED, L('Kopf treffen, bevor er dich erreicht!', 'Hit the head before it reaches you!'), 1.8);
  boss = NS.spawn('flimmer', 0, 26, { boss: true, scale: 2.35, hp: { 0: 3000, 1: 3000, 3: 3500 }[NS.gun().id] * (perks.hollow ? 1.25 : 1) * (perks.rapid ? 1.25 : 1) * (perks.core ? 1.15 : 1), speed: 3.1, weave: 0 });
  var st = { stun: 0, cd: 0, acc: 0, slam: -1, chain: 0, sum: 1 }; boss.st = st;
  boss.onHurt = function (f, d, o) { st.slow = .25; if (o.head) { st.acc += d; if (st.acc > f.max * .16 && st.slam < 0) { st.acc = 0; st.stun = .8; NS.stamp(L('TITAN TAUMELT!', 'TITAN STAGGERED!'), NS.MINT, null, .9, 42); NS.boom(f.x, 4, f.z - .4, 1.4); NS.sfx('boom', .55); NS.cam.shake = .5; } } };
  boss.tick = function (f, dt) {
    var r = Math.hypot(f.x, f.z), a = NS.yawOf(f);
    if (f.state === 'die') {
      f.anim = Math.min(f.t * .62, 1.28); st.chain -= dt; if (st.chain <= 0 && f.t < 1.9) { st.chain = .22; NS.boom(f.x + NS.rnd(-1, 1), NS.rnd(.8, 3.8), f.z - .5, NS.rnd(1, 1.8)); NS.sfx('boom', .5, NS.rnd(.8, 1.1)); NS.cam.shake = Math.max(NS.cam.shake, .5); }
      if (f.t > 2 && !st.big) { st.big = 1; NS.boom(f.x, 1.2, f.z, 5); NS.fx.flash = .9; NS.cam.shake = 1.2; NS.sfx('bigboom', 1); NS.addPart({ type: 'ring', x: f.x, z: f.z, s: 11, t: 0, life: .7, c: [1, .5, .5] }); } return;
    }
    st.slow = Math.max(0, (st.slow || 0) - dt);
    if (st.stun > 0) { st.stun -= dt; f.flinch = 1; f.z += dt * 2.6; if (Math.random() < dt * 14) NS.sparks(f.x, 4, f.z - .5, 2, .7); return; }
    if (st.slam >= 0) { st.slam += dt / .95; f.clip = 'attack'; f.anim = Math.min(.99, st.slam); if (st.slam > .62 && !st.did) { st.did = 1; NS.damagePlayer(26, f); NS.fx.flash = .3; NS.cam.shake = 1; NS.sfx('bigboom', .6, 1.2); } if (st.slam >= 1) { st.slam = -1; st.cd = 1.6; f.anim = 0; } return; }
    f.clip = 'locomotion'; f.anim += dt * .62; st.cd -= dt;
    if (r > 7.2) { var v = f.speed * (st.slow > 0 ? .55 : 1); f.x -= Math.sin(a) * v * dt; f.z -= Math.cos(a) * v * dt; } else if (st.cd <= 0) { st.slam = 0; st.did = 0; NS.sfx('whoosh', .7, .7); }
    if (st.sum && f.hp < f.max * .6) { st.sum = 0;[[-12, 17], [12, 17], [-7, 20], [8, 20]].forEach(function (p) { NS.spawn('crawler', p[0], p[1], { extra: 1 }); }); }
  };
  boss.draw = function (f) {
    if (f.state === 'die') return; var y = f.k.core[1] * f.scale - .08, p = .5 + .5 * Math.sin(NS.real() * 8), k = .5 / Math.hypot(f.x, f.z), q = .62 + p * .12;
    NS.board(null, [0, 0, 1, 1], f.x * (1 - k), y, f.z * (1 - k), -.6, -.6, 1.2, 1.2, [1, .3, .15, .55], { mode: 1, add: 1, over: true }); NS.board(null, [0, 0, 1, 1], f.x * (1 - k), y, f.z * (1 - k), -q, -q, q * 2, q * 2, [1, .8, .4, .8], { mode: 2, add: 1, over: true });
  };
}
NS.update = function () {
  if (phase === 1 && !queue && !NS.alive().length) { phase = 1.5; NS.stamp(L('GESCHAFFT', 'CLEARED'), NS.GOLD, null, 1); NS.sfx('clear', .5); NS.after(1.2, function () { pick(L('POWER-UP WÄHLEN', 'PICK A POWER-UP'), ['rapid', 'explosive', 'hollow'], second); }); }
  if (phase === 2 && !queue && !NS.alive().length) { phase = 2.5; NS.stamp(L('GESCHAFFT', 'CLEARED'), NS.GOLD, null, 1); NS.sfx('clear', .5); var ids = ['rapid', 'hollow', 'core', 'explosive'].filter(function (i) { return !perks[i]; }).slice(0, 3); NS.after(1.2, function () { pick(L('NOCH EIN POWER-UP', 'ONE MORE POWER-UP'), ids, titan); }); }
  if (phase === 3 && boss.state === 'die' && boss.t > 2) { phase = 4; left = 0; NS.win(); NS.alive().forEach(function (f) { NS.hurt(f, 999, { number: false, chain: 1 }); }); NS.stamp(L('TITAN BESIEGT', 'TITAN DOWN'), NS.GOLD, null, 2); NS.after(1.7, function () { NS.finish({ rank: 'S', title: L('TITAN BESIEGT!', 'TITAN DOWN!'), text: L('Dein Build: ', 'Your build: ') + chips.join(' + ') }); }); }
};
NS.demoEnd = { rank: 'S', title: L('TITAN BESIEGT!', 'TITAN DOWN!'), text: L('Dein Build: BREACH S12 + EXPLOSIVGESCHOSSE + HOHLLADUNG', 'Your build: BREACH S12 + EXPLOSIVE ROUNDS + HOLLOW CHARGE') };
NS.hud = function () {
  var S = NS.S, y = S.top + 20, b = S.p ? S.top + 178 : 82;
  NS.panel(24, y, 250, 62); NS.text(phase >= 3 ? 'BOSS' : L('WELLE ', 'WAVE ') + (phase >= 2 ? '15' : '14'), 42, y + 32, 34, NS.PAPER, 'left', 1, 0); NS.text(L('NOCH ', 'LEFT ') + left, 256, y + 33, 24, '#ffb27a', 'right', 1, 0);
  chips.slice(1).forEach(function (c, i) { NS.panel(24, y + 70 + i * 38, 250, 32, .5); NS.text(c, 42, y + 87 + i * 38, 21, NS.GOLD, 'left', 1, 0); });
  if (boss && boss.state !== 'die' && phase === 3) { NS.panel(S.x - 260, b, 520, 50); NS.text(boss.st.stun > 0 ? L('TAUMELT', 'STAGGERED') : boss.st.slam >= 0 ? L('TITAN GREIFT AN', 'TITAN ATTACKS') : L('KERN TREFFEN', 'HIT THE CORE'), S.x, b + 16, 22, boss.st.stun > 0 ? NS.MINT : NS.PAPER, 'center', 1, 0); NS.bar(S.x - 244, b + 32, 488, 10, boss.hp / boss.max, NS.RED); }
};
NS.info = function () { return { phase: phase, left: left, boss: boss && Math.round(boss.hp), chips: chips }; };
NS.boot();
})();
