/* „Falschspieler“: Alle Karten sind gezinkt. Das Licht geht kurz aus, danach hat einer eine andere Karte. Wer war es? Vier Tische. */
GZ.start(function (E) {
  'use strict';
  var C = E.C, V = E.V, L = E.L;
  /* kind: was sich an der Marke ändert. feint: wer nur so tut, als hätte er etwas zu verbergen. */
  var TABLES = [
    { foes: ['raven', 'tailor'], look: 2.8, kind: 'both' },
    { foes: ['magpie', 'wolf', 'tailor'], look: 3.2, kind: 'both' },
    { foes: ['owl', 'minstrel', 'raven'], look: 4.1, kind: 'rank', feint: 'owl' },
    { foes: ['wolf', 'minstrel', 'magpie'], look: 4.5, kind: 'suit', feint: 'wolf' }
  ];
  var phase, round, hits, life, seats, thief, bar, dark, title, proof, chosen;
  function cells() {
    var n = seats.length, pad = (window.WM_EMBED ? 0 : 50 / V.s), top = pad + (V.land ? 92 : 128), out = [], i, w, h;
    if (V.land) {
      w = Math.min((V.w - 28 - (n - 1) * 12) / n, 430); h = V.h - top - 14;
      for (i = 0; i < n; i++) out.push({ x: V.w / 2 - (n * w + (n - 1) * 12) / 2 + i * (w + 12), y: top, w: w, h: h });
    } else {
      w = Math.min(V.w - 24, 620); h = Math.min((V.h - top - 14 - (n - 1) * 12) / n, 345);
      var y0 = top + (V.h - top - 14 - n * h - (n - 1) * 12) / 2;
      for (i = 0; i < n; i++) out.push({ x: (V.w - w) / 2, y: y0 + i * (h + 12), w: w, h: h });
    }
    return out;
  }
  function place() {
    var cs = cells();
    seats.forEach(function (s, i) {
      var q = s.cell = cs[i], cw = V.land ? Math.min((q.w - 52) / 2, 138, (q.h * .5) / 1.4) : Math.min((q.h - 58) / 1.4, q.w * .245, 142);
      s.cards.forEach(function (k, j) {
        k.w = cw; k.y = V.land ? q.y + q.h - 22 - cw * 1.4 : q.y + (q.h - cw * 1.4) / 2;
        k.x = V.land ? q.x + q.w / 2 + (j ? 7 : -7 - cw) : q.x + q.w - 18 - cw * (2 - j) - (1 - j) * 12;
      });
    });
  }
  function other(code, kind, used) {
    var all = [];
    '23456789TJQKA'.split('').forEach(function (r) { 'shdc'.split('').forEach(function (s) {
      var c = r + s;
      if (used.indexOf(c) >= 0) return;
      if (kind === 'both' ? r !== code[0] && s !== code[1] : kind === 'rank' ? r !== code[0] && s === code[1] : r === code[0] && s !== code[1]) all.push(c);
    }); });
    return all[Math.floor(Math.random() * all.length)];
  }
  function begin() {
    var T = TABLES[round], used = [], i;
    phase = 'deal'; chosen = -1; proof = null; title = L('cLook');
    seats = T.foes.map(function (id) {
      var cards = [0, 1].map(function () { var c; do { c = '23456789TJQKA'[Math.floor(Math.random() * 13)] + 'shdc'[Math.floor(Math.random() * 4)]; } while (used.indexOf(c) >= 0); used.push(c); return E.Card(c, 0, 0, 100, { flip: 0, marked: c, big: 1.54, markA: 0 }); });
      return { id: id, tell: 0, hit: 0, lit: 0, a: 0, cards: cards };
    });
    do { i = Math.floor(Math.random() * seats.length); } while (seats[i].id === T.feint);
    thief = { seat: i, card: Math.floor(Math.random() * 2) };
    thief.old = seats[i].cards[thief.card].code; thief.now = other(thief.old, T.kind, used);
    place();
    seats.forEach(function (s, n) {
      E.tw(s, { a: 1 }, .3, { delay: n * .1 });
      s.cards.forEach(function (k, j) {
        k.lift = 40; k.a = 0; var d = .25 + n * .16 + j * .1;
        E.tw(k, { lift: 0 }, .28, { delay: d }); E.tw(k, { a: 1 }, .1, { delay: d }); E.after(d, function () { E.play('card_deal', .9, E.rr(.92, 1.1)); });
        E.tw(k, { markA: 1 }, .2, { delay: d + .3 });
      });
    });
    E.after(1.1, function () { phase = 'look'; bar.v = 1; E.tw(bar, { v: 0 }, T.look, { ease: 'lin' }); });
    E.after(1.1 + T.look, lightsOut);
  }
  function lightsOut() {
    phase = 'dark'; title = L('cDark'); E.play('candle_out', 1.8); E.duck(.2, 1.1);
    life.flame = 0; life.smoke = 1; E.tw(life, { smoke: 0 }, 1, { ease: 'lin' });
    E.tw(dark, { a: 1 }, .22);
    E.after(.45, function () {
      var k = seats[thief.seat].cards[thief.card]; k.code = k.marked = thief.now;
      E.play('trick_use', 1.1); E.play('card_flip', 1.2, 1, .16);
      var f = TABLES[round].feint; if (f) seats.forEach(function (s) { if (s.id === f) s.tell = 1; });
    });
    E.after(1.05, function () { E.tw(dark, { a: 0 }, .3); E.tw(life, { flame: 1 }, .3); E.play('candle_burn', 1.2); title = L('cAsk'); });
    E.after(1.3, function () { phase = 'ask'; });
  }
  function accuse(i) {
    if (phase !== 'ask') return;
    phase = 'verdict'; chosen = i;
    var right = i === thief.seat, s = seats[i], q = s.cell, T = seats[thief.seat], cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    E.play('caught', 1.4); E.shake(.6);
    seats.forEach(function (o, n) { if (n !== thief.seat && n !== i) o.off = 1; });
    if (right) {
      hits++; s.hit = 1; E.tw(s, { hit: 0 }, .6); s.lit = 1;
      E.after(.12, function () { E.say(L('cHit'), cx, cy - 6, { w: Math.min(q.w, 520) - 20, hold: 1.05 }); E.play('stamp', 1.4); E.play(round === 3 ? 'praise_big' : 'hand_win', 1.4, 1, .12); });
    } else {
      E.after(.12, function () { E.say(L('cMiss'), cx, cy, { good: false, w: Math.min(q.w, 520) - 20, hold: 1.05 }); E.play('hand_lose', 1); E.burn(life, 1); });
      E.after(.6, function () { T.lit = 1; });
    }
    E.after(1.25, function () { proof = { a: 0 }; E.tw(proof, { a: 1 }, .2); var k = T.cards[thief.card]; k.litC = right ? C.JADE : C.ROSE; E.tw(k, { lit: 1 }, .2); E.play('card_flip', .8); });
    E.after(right ? 2.45 : 3.25, function () {
      if (life.n <= 0) return end(false);
      if (++round >= TABLES.length) return end(true);
      seats.forEach(function (o) { E.tw(o, { a: 0 }, .25); });
      E.after(.28, begin);
    });
  }
  function end(ok) {
    phase = 'done';
    E.finish({ won: ok, wait: 1.1, title: L(!ok ? 'lost' : hits === TABLES.length ? 'cTop' : 'cMid'), stat: L('cScore', hits, TABLES.length), pitch: L('cPitch'), extra: { won: ok ? 1 : 0, hits: hits } });
  }
  function drawSeat(c, s, i) {
    var q = s.cell, t = E.now(), size = V.land ? Math.max(q.w, q.h * .8) : q.h * 1.06, live = phase === 'ask';
    c.save(); c.globalAlpha = s.a * (s.off ? .38 : 1);
    E.rrect(c, q.x, q.y + 5, q.w, q.h, 22); c.fillStyle = 'rgba(3,9,13,.6)'; c.fill();
    c.save(); E.rrect(c, q.x, q.y, q.w, q.h, 22); c.fillStyle = '#0a1f27'; c.fill(); c.clip();
    var dx = s.hit ? Math.sin(t * 60) * 9 * s.hit : 0, art = E.soft(s.tell ? s.id + '_tell' : s.id, size, V.land ? '' : 'r');
    c.drawImage(art, V.land ? q.x + (q.w - size) / 2 + dx : q.x - size * .11 + dx, V.land ? q.y - size * .04 : q.y - q.h * .02, size, size);
    c.restore();
    E.rrect(c, q.x, q.y, q.w, q.h, 22); c.lineWidth = s.lit ? 5 : 2.5; c.strokeStyle = s.lit ? (chosen === thief.seat ? C.JADE : C.ROSE) : live ? E.rgba(C.GOLD, .55 + .4 * Math.sin(t * 4.4)) : C.HONEY; c.stroke();
    E.drawCards(c, s.cards);
    if (V.land) E.txt(c, L(s.id), q.x + q.w / 2, s.cards[0].y - 14, 26, { d: true, c: C.CREAM, max: q.w - 40, stroke: 'rgba(6,20,28,.9)', sw: 7 });
    else E.txt(c, L(s.id), q.x + 18, q.y + q.h - 18, 27, { d: true, al: 'left', c: C.CREAM, max: s.cards[0].x - q.x - 30, stroke: 'rgba(6,20,28,.9)', sw: 7 });
    c.restore();
    if (live) E.zone(q.x, q.y, q.w, q.h, function () { accuse(i); });
  }
  /* Beweis: alte Marke → neue Marke über der getauschten Karte */
  function drawProof(c) {
    var s = seats[thief.seat], k = s.cards[thief.card], q = s.cell, w = 176, x = E.clamp(k.x + k.w / 2 - w / 2, q.x + 6, q.x + q.w - w - 6), y = k.y + k.w * .7 - 30;
    c.save(); c.globalAlpha = proof.a;
    E.rrect(c, x, y, w, 60, 14); c.fillStyle = 'rgba(6,20,28,.95)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = C.GOLD; c.stroke();
    c.save(); c.translate(x + 9, y + 10); E.mark(c, thief.old, 1.05); c.restore();
    c.save(); c.translate(x + w - 76, y + 10); E.mark(c, thief.now, 1.05); c.restore();
    c.strokeStyle = C.GOLD; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + 79, y + 30); c.lineTo(x + 95, y + 30); c.moveTo(x + 89, y + 24); c.lineTo(x + 96, y + 30); c.lineTo(x + 89, y + 36); c.stroke();
    c.restore();
  }
  function head() { return (window.WM_EMBED ? 0 : 50 / V.s) + (V.land ? -14 : 0); }
  return {
    reset: function () { round = 0; hits = 0; life = E.Candle(3, 3); bar = { v: 0 }; dark = { a: 0 }; seats = []; title = ''; begin(); },
    place: place,
    draw: function (c) {
      var y = head(), i;
      c.fillStyle = 'rgba(6,20,28,.45)'; c.fillRect(0, 0, V.w, y + 118);
      seats.forEach(function (s, n) { drawSeat(c, s, n); });
      if (proof) drawProof(c);
      if (dark.a > 0) { c.fillStyle = 'rgba(2,7,11,' + dark.a * .985 + ')'; c.fillRect(-20, -20, V.w + 40, V.h + 40); }
      E.candle(c, life, 44, y + 82, .46);
      E.txt(c, title, V.w / 2 + 8, y + 58, 33, { d: true, c: phase === 'ask' ? C.GOLD : C.CREAM, max: V.w - 190, stroke: 'rgba(6,20,28,.85)', sw: 7 });
      if (phase === 'look') { var bw = Math.min(V.w - 200, 420), bx = V.w / 2 + 8 - bw / 2; E.rrect(c, bx, y + 76, bw, 12, 6); c.fillStyle = C.INK; c.fill(); E.rrect(c, bx, y + 76, Math.max(12, bw * bar.v), 12, 6); c.fillStyle = C.GOLD; c.fill(); }
      else for (i = 0; i < TABLES.length; i++) E.star(c, V.w / 2 + 8 + (i - 1.5) * 30, y + 83, i === round ? 12 : 9, i < round ? C.GOLD : i === round ? C.CREAM : 'rgba(189,201,195,.4)');
    },
    next: function () {
      if (phase !== 'ask') return null;
      var k = seats[thief.seat].cards[thief.card];
      return { x: k.x + k.w * .5, y: k.y + k.w * .8, key: 'c' + round, hint: round ? 5 : 2.6, auto: round ? 10 : 7.5, fn: function () { accuse(thief.seat); } };
    },
    wrong: function () { if (phase !== 'ask') return null; var q = seats[(thief.seat + 1) % seats.length].cell; return { x: q.x + 60, y: q.y + 60, key: 'x' }; },
    qa: function () { return { phase: phase, round: round, mine: life.n, hits: hits }; }
  };
});
