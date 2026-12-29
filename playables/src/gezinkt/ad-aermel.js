/* „Ass im Ärmel“: Der Fuchs erhöht, dein Blatt reicht nicht. Tausche die richtige Handkarte gegen die im Ärmel. Drei Hände. */
GZ.start(function (E) {
  'use strict';
  var C = E.C, V = E.V, L = E.L, HANDS = E.R.SLEEVE, D, phase, round, tries, wrongs, up, susp, ui, over;
  function at(i) { return { x: V.B.x + 24 + i * 150, y: V.B.y + 232, w: 138 }; }
  function slot() { return { x: V.B.x + 378, y: V.B.y + 222, w: 138 }; }
  var quick = false;
  function begin() {
    quick = false;
    var H = HANDS[round];
    phase = 'deal';
    D.deal(H, 1, function () {
      D.say(H.allin ? L('allin') : L('raises', H.stake)); E.tw(D.foe, { tell: 1 }, .25);
      D.stake = H.stake; D.stakeK = 1; E.tw(D, { stakeK: 0 }, .35, { ease: 'back' });
      var s = slot();
      up = E.Card(H.sleeve, s.x, s.y + 110, s.w, { z: 1 }); up.a = 0;
      E.after(.35, function () { up.a = 1; E.play('trick_use', .9); E.tw(up, { y: s.y }, .4, { ease: 'back' }); E.tw(ui, { a: 1 }, .25); });
      E.after(.75, function () { phase = 'pick'; });
    });
  }
  function pick(j) {
    if (phase !== 'pick') return;
    phase = 'swap';
    var H = HANDS[round], out = D.hold[j], s = at(j), t = slot(), old = D.handType(), card = up;
    E.play('trick_use', 1.2); E.tw(ui, { a: 0 }, .2);
    out.kind = ''; out.z = 0; over = out; up = null;
    E.tw(out, { x: t.x }, .36, { ease: 'io' }); E.tw(out, { y: t.y + 120 }, .36, { ease: 'io' }); E.tw(out, { a: 0 }, .12, { delay: .32, done: function () { over = null; } });
    card.kind = 'hold'; card.i = j; card.z = 5; D.hold[j] = card;
    E.tw(card, { x: s.x }, .4, { ease: 'io' }); E.tw(card, { y: s.y }, .4, { ease: 'back' });
    E.tw(susp, { v: Math.min(99, susp.v + 27) }, .6, { delay: .3 }); E.tw(susp, { pop: 1 }, .1, { delay: .3 }); E.tw(susp, { pop: 0 }, .4, { delay: .45 });
    E.after(.45, function () {
      E.play('card_flip', 1); E.sparks(s.x + 69, s.y + 96, 14, C.JADE);
      var type = D.handType();
      if (type > old) E.floatText(E.handName(type), V.B.x + 168, V.B.y + 300, C.JADE, 38);
    });
    E.after(.95, function () { phase = 'show'; D.show(function (won, type) { result(won, type, H); }); });
  }
  function result(won, type, H) {
    var A = V.A;
    if (won) { E.say(E.handName(type) + '!', A.x + A.w / 2, A.y + A.h * .42, { w: Math.min(A.w, 540) - 20, hold: 1.3 }); E.play(round === 2 ? 'praise_big' : 'praise', 1.6); }
    else { E.say(L('sRetry'), A.x + A.w / 2, A.y + A.h * .42, { good: false, w: Math.min(A.w, 540) - 20, hold: 1.4 }); wrongs++; }
    E.after(.35, function () {
      D.pay(won, H.stake, function () {
        if (D.mine.n <= 0) { phase = 'done'; return E.finish({ won: false, title: L('lost'), stat: round + ' / ' + HANDS.length, pitch: L('sPitch'), extra: { won: 0, hands: round } }); }
        if (won) { round++; tries = 0; } else tries++;
        if (round >= HANDS.length) { phase = 'done'; return E.finish({ won: true, title: L('sWon'), stat: L('sGood') + ' · ' + E.handName(8), pitch: L('sPitch'), extra: { won: 1, wrong: wrongs } }); }
        E.after(.35, function () { D.clear(begin); });
      });
    });
  }
  function eye(c, x, y, r, col) { c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x, y - r * 1.15, x + r, y); c.quadraticCurveTo(x, y + r * 1.15, x - r, y); c.closePath(); c.lineWidth = 2.5; c.strokeStyle = col; c.stroke(); E.disc(c, x, y, r * .36, col); }
  return {
    tap: function () { if (phase === 'show' || phase === 'swap') quick = true; },
    fast: function () { return quick && (phase === 'show' || phase === 'swap'); },
    reset: function () {
      D = GZ_DUEL(E, 'fox', 12, 10, at);
      D.myCandle = function () { return { x: V.B.x + 50, y: V.B.y + 574, u: .6 }; };
      round = 0; tries = 0; wrongs = 0; up = null; over = null; susp = { v: 0, pop: 0 }; ui = { a: 0 };
      begin();
    },
    place: function () { D.place(); if (up) { var s = slot(); up.x = s.x; up.y = s.y; } },
    draw: function (c) {
      var x = V.B.x, y = V.B.y, t = E.now(), m = D.myCandle();
      D.drawTop(c); D.drawTable(c);
      if (ui.a > 0) E.txt(c, L('sAsk'), x + 270, y + 213, 29, { d: true, c: C.CREAM, max: 500, a: ui.a, stroke: 'rgba(6,20,28,.8)', sw: 6 });
      if (phase === 'pick') D.hold.forEach(function (k, j) {
        var p = .5 + .5 * Math.sin(t * 4.4 + j);
        k.lift = 4 + p * 5; k.litC = tries && j === HANDS[round].right ? C.JADE : C.GOLD; k.lit = tries && j === HANDS[round].right ? .95 : .25 + .45 * p;
        E.zone(k.x - 6, k.y - 12, 150, 226, function () { k.lit = 0; k.lift = 0; D.hold.forEach(function (q) { q.lit = 0; q.lift = 0; }); pick(j); });
      });
      E.drawCards(c, D.hold);
      if (over) E.drawCard(c, over);
      if (up) E.drawCard(c, up);
      var cuff = E.IMG.cuff, cw = 188;
      c.drawImage(cuff, x + 353, y + 352, cw, cw * cuff.height / cuff.width);
      E.txt(c, L('sSleeve'), x + 447, y + 496, 19, { w: 700, c: C.GOLD, max: 176 });
      if (ui.a > 0) { c.save(); c.globalAlpha = ui.a; E.disc(c, x + 345, y + 318, 24, C.INK); c.strokeStyle = C.GOLD; c.lineWidth = 2; c.beginPath(); c.arc(x + 345, y + 318, 24, 0, Math.PI * 2); c.stroke();
        [[-1, -6], [1, 6]].forEach(function (d) { var ax = x + 345, ay = y + 318 + d[1], s = d[0]; c.lineWidth = 3; c.beginPath(); c.moveTo(ax - 11 * s, ay); c.lineTo(ax + 11 * s, ay); c.moveTo(ax + 5 * s, ay - 5); c.lineTo(ax + 11 * s, ay); c.lineTo(ax + 5 * s, ay + 5); c.stroke(); }); c.restore(); }
      if (phase !== 'deal' && phase !== 'done') E.plate(c, L('yours', E.handName(D.handType())), x + 168, y + 456, 20, { d: true, c: C.JADE, edge: C.JADE, max: 270 });
      E.candle(c, D.mine, m.x, m.y, m.u);
      /* Verdacht */
      var k = 1 + susp.pop * .06, bx = x + 118, bw = 404, by = y + 552;
      c.save(); c.translate(bx + bw / 2, by); c.scale(k, k); c.translate(-bx - bw / 2, -by);
      eye(c, bx + 14, by - 20, 14, C.GOLD); E.txt(c, L('susp'), bx + 38, by - 13, 20, { d: true, al: 'left', c: C.CREAM }); E.txt(c, Math.round(susp.v), bx + bw, by - 13, 20, { d: true, al: 'right', c: susp.v > 60 ? C.ROSE : C.CREAM });
      E.rrect(c, bx, by, bw, 16, 8); c.fillStyle = C.INK; c.fill(); c.strokeStyle = C.HONEY; c.lineWidth = 1.5; c.stroke();
      if (susp.v > 1) { var gr = c.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, '#2f8f78'); gr.addColorStop(.5, '#e0a33a'); gr.addColorStop(1, '#d2402f'); E.rrect(c, bx + 2, by + 2, Math.max(12, (bw - 4) * Math.min(1, susp.v / 100)), 12, 6); c.fillStyle = gr; c.fill(); }
      c.restore();
    },
    next: function () {
      if (phase !== 'pick') return null;
      var j = HANDS[round].right, k = D.hold[j];
      return { x: k.x + 72, y: k.y + 120, key: round + '-' + tries, hint: round && !tries ? 3.2 : .8, auto: round && !tries ? 9 : 6, fn: function () { D.hold.forEach(function (q) { q.lit = 0; q.lift = 0; }); pick(j); } };
    },
    wrong: function () { if (phase !== 'pick') return null; var k = D.hold[1 - HANDS[round].right]; return { x: k.x + 72, y: k.y + 120, key: 'x' }; },
    qa: function () { return { phase: phase, round: round, foe: D.his.n, mine: D.mine.n, wrong: wrongs }; }
  };
});
