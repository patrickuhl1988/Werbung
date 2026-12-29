/* „Gezinkte Karten“: Asse und Könige der Hexe sind markiert, der Ring zeigt die zweite Karte. Mitgehen oder aussteigen? Vier Hände. */
GZ.start(function (E) {
  'use strict';
  var C = E.C, V = E.V, L = E.L, HANDS = E.R.READ, D, phase, round, hits, stake, ui, ask, glint;
  function at(i) { return { x: V.B.x + 24 + i * 138, y: V.B.y + 198, w: 128 }; }
  function prompt(s) { ask = s; ui.a = 0; E.tw(ui, { a: 1 }, .25); }
  function begin() {
    var H = HANDS[round];
    phase = 'deal';
    D.deal(H, 1, function () {
      stake = H.allin ? Math.min(D.his.n, D.mine.n) : H.stake;
      D.say(H.allin ? L('allin') : L('raises', stake));
      D.stake = stake; D.stakeK = 1; E.tw(D, { stakeK: 0 }, .35, { ease: 'back' });
      if (H.tell || H.allin) { E.tw(D.foe, { tell: 1 }, .25); E.after(.2, function () { E.play('tell_2', 2.2); }); }
      if (H.tell) { D.note.s = L('rTell'); E.tw(D.note, { a: 1 }, .25, { delay: .3 }); }
      E.after(.45, function () {
        if (H.peek >= 0) { phase = 'peek'; prompt(L('rSee')); } else decide();
      });
    });
  }
  function decide() { phase = 'ask'; prompt(L('rAsk')); }
  function peek() {
    if (phase !== 'peek') return;
    phase = 'wait';
    var k = D.cards[HANDS[round].peek];
    E.play('trick_use', 1.1); E.tw(glint, { a: 1 }, .15); E.tw(glint, { a: 0 }, .5, { delay: .35 });
    D.cards.forEach(function (q) { q.lit = 0; });
    E.tw(k, { flip: 1 }, .4, { delay: .15, ease: 'io' });
    E.after(.35, function () { E.play('card_flip', 1.2); E.sparks(k.x + k.w / 2, k.y + k.w * .7, 14, C.JADE); });
    E.after(.7, decide);
  }
  function choose(call) {
    if (phase !== 'ask') return;
    phase = 'show';
    var H = HANDS[round], right = call === H.call;
    if (right) hits++;
    E.tw(ui, { a: 0 }, .15); E.play(call ? 'call' : 'fold', 1);
    E.after(.25, function () {
      D.show(function (won, type) {
        var A = V.A, s = call ? (won ? (H.tell ? L('rBluff') : E.handName(type) + '!') : L('rBeaten')) : (H.call ? L('rMissed') : L('rTrap'));
        E.say(s, A.x + A.w / 2, A.y + A.h * .42, { good: right, w: Math.min(A.w, 540) - 20, hold: 1.25 });
        if (right) E.play(H.allin ? 'praise_big' : 'praise', 1.6);
        E.after(.35, function () { D.pay(call && won, call ? stake : 1, next); });
      });
    });
  }
  function next() {
    round++;
    if (round < HANDS.length) return E.after(.35, function () { D.clear(begin); });
    phase = 'done';
    var out = D.his.n <= 0;
    E.finish({ won: out, title: L(out ? 'rWon' : 'rKept'), stat: L('rScore', hits, HANDS.length), pitch: L('rPitch'), extra: { won: out ? 1 : 0, hits: hits } });
  }
  function clearLit() { D.cards.forEach(function (q) { q.lit = 0; }); }
  return {
    reset: function () {
      D = GZ_DUEL(E, 'witch', 9, 9, at);
      D.myCandle = function () { return { x: V.B.x + 424, y: V.B.y + 340, u: 1 }; };
      round = 0; hits = 0; stake = 0; ui = { a: 0 }; glint = { a: 0 }; ask = '';
      begin();
    },
    place: function () { D.place(); },
    draw: function (c) {
      var x = V.B.x, y = V.B.y, t = E.now(), m = D.myCandle(), live = phase === 'peek' || phase === 'ask';
      if (phase === 'peek') D.cards.forEach(function (k) { if (k.marked) { k.litC = C.GOLD; k.lit = .35 + .45 * Math.abs(Math.sin(t * 3.4)); } }); else if (phase === 'wait') clearLit();
      if (phase === 'peek') {
        var marked = D.cards[HANDS[round].peek];
        E.zone(marked.x - 6, marked.y - 6, marked.w + 12, marked.w * 1.4 + 12, peek);
      }
      D.drawTop(c);
      if (glint.a > 0) { var k = D.cards[HANDS[round].peek]; if (k) { c.save(); c.globalAlpha = glint.a; c.globalCompositeOperation = 'lighter'; var gr = c.createRadialGradient(k.x + k.w / 2, k.y + k.w * .7, 5, k.x + k.w / 2, k.y + k.w * .7, 150); gr.addColorStop(0, 'rgba(120,255,240,.75)'); gr.addColorStop(1, 'rgba(60,200,200,0)'); c.fillStyle = gr; c.fillRect(k.x - 120, k.y - 90, 360, 360); c.restore(); } }
      D.drawTable(c); E.drawCards(c, D.hold);
      E.candle(c, D.mine, m.x, m.y, m.u);
      if (phase !== 'deal' && phase !== 'done') E.plate(c, L('yours', E.handName(D.handType())), x + 157, y + 405, 20, { d: true, c: C.JADE, edge: C.JADE, max: 280 });
      if (ui.a > 0) {
        c.save(); c.globalAlpha = ui.a;
        E.txt(c, ask, x + 270, y + 462, 28, { d: true, c: C.CREAM, max: 510, stroke: 'rgba(6,20,28,.8)', sw: 6 });
        if (phase === 'peek') E.button(c, 'ring', L('rRing'), L('rPeek'), x + 50, y + 482, 440, 104, 1, peek, E.IMG.ring);
        else {
          E.button(c, 'fold', L('rFold'), '–1', x + 14, y + 484, 248, 98, 2, live ? function () { choose(false); } : null);
          E.button(c, 'call', L('rCall'), L('stake') + ' ' + stake, x + 278, y + 484, 248, 98, 3, live ? function () { choose(true); } : null);
        }
        c.restore();
      }
    },
    next: function () {
      if (phase === 'peek') return { x: V.B.x + 350, y: V.B.y + 545, key: 'p' + round, hint: round ? 2.2 : .9, auto: round ? 8 : 6, fn: peek };
      if (phase === 'ask') { var call = HANDS[round].call; return { x: V.B.x + (call ? 420 : 156), y: V.B.y + 545, key: 'a' + round, hint: round ? 4 : 1, auto: round ? 10 : 7, fn: function () { choose(call); } }; }
      return null;
    },
    wrong: function () { if (phase !== 'ask') return this.next(); return { x: V.B.x + (HANDS[round].call ? 156 : 420), y: V.B.y + 545, key: 'x' }; },
    qa: function () { return { phase: phase, round: round, foe: D.his.n, mine: D.mine.n, hits: hits }; }
  };
});
