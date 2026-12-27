/* Duell gegen einen Gegner: Mitte, Handkarten, Einsatz, Aufdecken. Gemeinsam für „Ärmel“ und „Marken“. */
function GZ_DUEL(E, foeId, foeLife, myLife, handPlace) {
  'use strict';
  var C = E.C, V = E.V, R = E.R;
  var D = { foe: { id: foeId, tell: 0, hit: 0 }, his: E.Candle(foeLife, foeLife), mine: E.Candle(myLife, myLife), board: [], hold: [], cards: [], stake: 0, stakeK: 0, act: { s: '', a: 0 }, note: { s: '', a: 0 }, name: { s: '', a: 0 } };
  function spot(kind, i) {
    var B = V.B, p = E.foePlaces();
    if (kind === 'board') return { x: B.x + 20 + i * 102, y: B.y + 44, w: 92 };
    if (kind === 'foe') return { x: i ? p.c1 : p.c0, y: p.y, w: p.cw };
    return handPlace(i);
  }
  D.spot = spot;
  D.all = function () { return D.board.concat(D.hold, D.cards); };
  /* Nach Drehen des Geräts alle liegenden Karten neu ausrichten */
  D.place = function () { D.all().forEach(function (k) { if (k.kind) { var s = spot(k.kind, k.i); k.x = s.x; k.y = s.y; k.w = s.w; } }); };
  function deal(kind, i, code, delay, o) {
    var s = spot(kind, i), k = E.Card(code, V.w / 2 - s.w / 2, V.B.y - 60, s.w, o);
    k.kind = kind; k.i = i; k.a = 0; k.rot = E.rr(-.5, .5);
    E.after(delay, function () { k.a = 1; E.play(kind === 'board' ? 'board_three' : 'card_deal', kind === 'board' ? .5 : .9, E.rr(.94, 1.08)); });
    E.tw(k, { x: s.x }, .3, { delay: delay }); E.tw(k, { y: s.y }, .3, { delay: delay }); E.tw(k, { rot: 0 }, .32, { delay: delay });
    return k;
  }
  D.deal = function (H, stake, done) {
    D.foe.tell = 0;
    D.hold = H.mine.map(function (code, i) { return deal('hold', i, code, .1 + i * .16); });
    D.cards = H.foe.map(function (code, i) { return deal('foe', i, code, .18 + i * .16, { flip: 0, marked: R.rank(code) > 12 ? code : '', big: 1.12 }); });
    D.board = H.board.map(function (code, i) { return deal('board', i, code, .5 + i * .09); });
    E.after(1.0, function () { D.stake = stake; D.stakeK = 1; E.tw(D, { stakeK: 0 }, .35, { ease: 'back' }); E.play('call', .9); });
    E.after(1.15, done);
  };
  D.say = function (s) { D.act.s = s; D.act.a = 0; E.tw(D.act, { a: 1 }, .2); E.play('raise', 1); };
  D.clear = function (done) {
    E.tw(D.act, { a: 0 }, .15); E.tw(D.note, { a: 0 }, .15); E.tw(D.name, { a: 0 }, .15); E.tw(D.foe, { tell: 0 }, .2);
    D.all().forEach(function (k, i) { k.kind = ''; E.tw(k, { x: k.x - 90 }, .24, { delay: i * .012, ease: 'in' }); E.tw(k, { a: 0 }, .22, { delay: i * .012 }); });
    E.play('fold', .8);
    E.after(.42, done);
  };
  /* Aufdecken und vergleichen. done(gewonnen, Art des eigenen Blatts) */
  D.show = function (done) {
    var codes = function (l) { return l.map(function (k) { return k.code; }); }, board = codes(D.board);
    var me = R.best(codes(D.hold).concat(board)), him = R.best(codes(D.cards).concat(board)), won = R.compare(me.value, him.value) > 0;
    E.play('showdown', 1.1); E.duck(.5, .9);
    D.cards.forEach(function (k, i) { E.tw(k, { flip: 1 }, .34, { delay: i * .12, ease: 'io' }); E.tw(k, { lit: 0 }, .1); });
    E.after(.2, function () { E.play('card_flip', 1); });
    E.after(.55, function () {
      D.name.s = E.handName(him.type); E.tw(D.name, { a: 1 }, .2);
      var used = (won ? me : him).used;
      D.all().forEach(function (k) { if (used.indexOf(k.code) >= 0) { k.litC = won ? C.JADE : C.ROSE; E.tw(k, { lit: .95 }, .2); E.tw(k, { lift: 7 }, .25, { ease: 'back' }); } else E.tw(k, { dim: .5 }, .25); });
      E.SYN.tick(won ? 6 : 1, .4);
    });
    E.after(1.25, function () { done(won, me.type); });
  };
  /* Einsatz geht an den Verlierer: Flamme fliegt zur Kerze */
  D.pay = function (won, by, done) {
    var p = E.foePlaces(), m = D.myCandle(), to = won ? { x: p.cx, y: p.base - 60 * p.u } : { x: m.x, y: m.y - 60 * m.u };
    E.bolt({ x: V.B.x + 270, y: V.B.y + 20 }, to, function () {
      E.burn(won ? D.his : D.mine, by);
      E.floatText('–' + by, to.x - (won ? 10 : 0), to.y - 40, C.ROSE, 40);
      if (won) { D.foe.hit = 1; E.tw(D.foe, { hit: 0 }, .5); E.play('hand_win', 1.2); } else E.play('hand_lose', 1);
      E.after(.75, done);
    });
  };
  D.drawTop = function (c) {
    var p = E.foePlaces(), A = V.A;
    E.foeArt(c, D.foe, p.size, A.x - (V.land ? 0 : p.size * .03), A.y + (V.land ? A.h - p.size : -p.size * p.up));
    E.candle(c, D.his, p.cx, p.base - 6, p.u);
    E.drawCards(c, D.cards);
    var mid = (p.c0 + p.c1 + p.cw) / 2;
    if (D.act.a > 0) { c.save(); c.globalAlpha = D.act.a; E.plate(c, D.act.s, A.x + 14, A.y + A.h - 30, 21, { d: true, al: 'left', c: C.GOLD, edge: C.GOLD, max: Math.min(200, p.c0 - A.x - 60) }); c.restore(); }
    if (D.note.a > 0) { c.save(); c.globalAlpha = D.note.a; E.plate(c, D.note.s, mid, p.y - 24, 18, { bg: 'rgba(101,44,37,.95)', edge: C.ROSE, max: p.cw * 2 + 30 }); c.restore(); }
    if (D.name.a > 0) { c.save(); c.globalAlpha = D.name.a; E.plate(c, D.name.s, mid, p.base + 26, 19, { d: true, max: p.cw * 2 }); c.restore(); }
    E.txt(c, E.L(D.foe.id), A.x + 18, A.y + A.h - 64, 32, { d: true, al: 'left', c: C.CREAM, max: p.c0 - A.x - 34, stroke: 'rgba(6,20,28,.85)', sw: 7 });
  };
  D.drawTable = function (c) {
    var B = V.B, x = B.x, y = B.y, k = 1 + D.stakeK * .6;
    c.save(); E.rrect(c, x + 8, y + 34, 524, 150, 16); c.fillStyle = 'rgba(24,57,66,.5)'; c.fill(); c.strokeStyle = 'rgba(203,136,64,.5)'; c.lineWidth = 1.5; c.stroke(); c.restore();
    if (D.stake) {
      c.save(); c.translate(x + 270, y + 18); c.scale(k, k);
      E.txt(c, E.L('stake') + '  ' + D.stake, 0, 6, 25, { d: true, c: C.GOLD, max: 260, stroke: 'rgba(6,20,28,.8)', sw: 6 }); c.restore();
      [-1, 1].forEach(function (i) { E.star(c, x + 270 + i * 150, y + 16, 9, C.GOLD); c.fillStyle = 'rgba(203,136,64,.7)'; c.fillRect(x + 270 + (i < 0 ? -250 : 166), y + 15, 84, 2); });
    }
    E.drawCards(c, D.board);
  };
  D.handType = function () { return R.best(D.hold.concat(D.board).map(function (k) { return k.code; })).type; };
  return D;
}
