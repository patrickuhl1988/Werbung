/* Stromauf „Blatt“: Welche Karte fehlt? Vier Karten liegen, eine von drei macht daraus das stärkste Blatt.
   Vier Runden bis zum Royal Flush, die Summe des Schubs gibt eine Medaille wie in der Rekordfahrt. */
SE.start({
  text: {
    q: ['Welche Karte fehlt?', 'Which card is missing?', '¿Qué carta falta?', 'Quelle carte manque ?', 'Quale carta manca?', 'Welke kaart ontbreekt?', 'Qual carta falta?'],
    sub: ['Tippe die Karte für das stärkste Blatt.', 'Tap the card that makes the strongest hand.', 'Toca la carta que da la mejor mano.', 'Touche la carte qui donne la meilleure main.', 'Tocca la carta per la mano più forte.', 'Tik op de kaart voor de sterkste hand.', 'Toque na carta que dá a melhor mão.'],
    pick: ['WÄHLE EINE KARTE', 'PICK A CARD', 'ELIGE UNA CARTA', 'CHOISIS UNE CARTE', 'SCEGLI UNA CARTA', 'KIES EEN KAART', 'ESCOLHA UMA CARTA'],
    round: ['Kurve {0} / 4', 'Bend {0} / 4', 'Curva {0} / 4', 'Virage {0} / 4', 'Curva {0} / 4', 'Bocht {0} / 4', 'Curva {0} / 4'],
    sum: ['Gesamtschub {0}', 'Total thrust {0}', 'Empuje total {0}', 'Poussée totale {0}', 'Spinta totale {0}', 'Totale stuwkracht {0}', 'Impulso total {0}'],
    hit: ['Volltreffer!', 'Perfect pick!', '¡Pleno!', 'Dans le mille !', 'Centro!', 'Voltreffer!', 'Na mosca!'],
    better: ['Noch stärker: {0} · {1} Schub', 'Even stronger: {0} · {1} thrust', 'Aún mejor: {0} · {1} de empuje', 'Encore mieux : {0} · {1} de poussée', 'Ancora meglio: {0} · {1} di spinta', 'Nog sterker: {0} · {1} stuwkracht', 'Ainda melhor: {0} · {1} de impulso'],
    gold: ['Gold', 'Gold', 'Oro', 'Or', 'Oro', 'Goud', 'Ouro'],
    silver: ['Silber', 'Silver', 'Plata', 'Argent', 'Argento', 'Zilver', 'Prata'],
    bronze: ['Bronze', 'Bronze', 'Bronce', 'Bronze', 'Bronzo', 'Brons', 'Bronze'],
    pitch: ['Pokerblätter treiben deinen Dampfer an: ein Poker-Roguelike auf dem Fluss, ganz ohne Zeitdruck.', 'Poker hands power your steamer: a poker roguelike on the river, with no time pressure.', 'Las manos de póker impulsan tu vapor: un roguelike de póker en el río, sin prisas.', 'Les mains de poker propulsent ton vapeur : un roguelike de poker sur le fleuve, sans chrono.', 'Le mani di poker spingono il tuo battello: un roguelike di poker sul fiume, senza fretta.', 'Pokerhanden drijven je stoomboot aan: een poker-roguelike op de rivier, zonder tijdsdruk.', 'Mãos de pôquer movem seu vapor: um roguelike de pôquer no rio, sem pressa.']
  },
  create: function (E) {
    var C = E.COLORS, L = E.L, TW = E.TW;
    /* Je Runde vier liegende Karten und drei zur Wahl. */
    var ROUNDS = [
      { kind: 'logs', need: 4, base: ['9s', '9h', 'Kd', '4c'], opts: ['Ah', '9d', 'Ks'] },
      { kind: 'rapids', need: 7, base: ['Jc', 'Jd', '6s', '6h'], opts: ['Jh', 'As', 'Qc'] },
      { kind: 'whirl', need: 7, base: ['5h', '6h', '7h', '8h'], opts: ['9c', 'Kh', '9h'] },
      { kind: 'falls', need: 14, base: ['Ts', 'Js', 'Qs', 'Ks'], opts: ['9s', 'Ah', 'As'] }
    ];
    var MAX = 50;
    var phase, round, hp, base, opts, ui, tip, endA, hits, slotGlow;
    function rowX(i) { return 33 + i * 96; }
    function optX(i) { return 50 + i * 165; }
    function value(r, j) { var t = E.classify(ROUNDS[r].base.concat(ROUNDS[r].opts[j])); return { type: t, thrust: E.VALUES[t] }; }
    function bestOf(r) { var b = 0; for (var j = 1; j < 3; j++) if (value(r, j).thrust > value(r, b).thrust) b = j; return b; }
    function deal() {
      var R = ROUNDS[round];
      base = R.base.map(function (code, i) {
        var k = E.Card(code, 600, 112, .9); k.z = 5 + i;
        E.tw(k, { x: rowX(i) }, .42, { delay: .1 + i * .07, ease: 'out' });
        E.after(.1 + i * .07, function () { E.play('card', .9, 1 + i * .05); });
        return k;
      });
      opts = R.opts.map(function (code, i) {
        var k = E.Card(code, optX(i), 660, 1.1); k.z = 10 + i;
        E.tw(k, { y: 332 }, .5, { delay: .42 + i * .09, ease: 'back' });
        E.after(.42 + i * .09, function () { E.play('card', 1, 1.15 + i * .07); });
        return k;
      });
      E.hazardIn(R.kind, R.need);
      E.tw(ui, { a: 1 }, .3, { delay: .15 });
      E.after(.95, function () { phase = 'pick'; });
    }
    function pick(j) {
      if (phase !== 'pick') return;
      phase = 'score';
      var R = ROUNDS[round], v = value(round, j), top = bestOf(round), chosen = opts[j], good = v.thrust >= value(round, top).thrust;
      E.play('tap', 1); E.SYN.pop(round);
      E.tw(ui, { a: 0 }, .2);
      opts.forEach(function (k, i) { if (i !== j) E.tw(k, { a: 0, y: k.y + 50 }, .25); });
      chosen.z = 30;
      E.tw(chosen, { x: rowX(4), y: 112, sc: .9 }, .34, { ease: 'io' });
      if (good) { hits++; E.after(.3, function () { E.floatText(L('hit'), TW / 2, 92, C.GREEN, 26); E.SYN.sparkle(); }); }
      E.after(.36, function () {
        var hand = base.concat(chosen), order = E.arranged(hand.map(function (k) { return k.code; }));
        hand.sort(function (a, b) { return order.indexOf(a.code) - order.indexOf(b.code); });
        E.score({
          cards: hand, type: v.type, need: R.need, hp: hp, rowY: 112,
          done: function (r) {
            hp = r.hp;
            var wait = 0;
            if (!good) {
              var b = value(round, top);
              tip = { a: 0, text: L('better', E.handName(b.type), b.thrust), card: E.Card(R.opts[top], 0, 0, .42) };
              E.tw(tip, { a: 1 }, .2); E.tw(tip, { a: 0 }, .25, { delay: 1.25 });
              wait = 1.35;
            }
            E.after(wait, function () {
              tip = null;
              E.scoreOut();
              hand.forEach(function (k, i) { E.tw(k, { a: 0, x: k.x - 80 }, .25, { delay: i * .02 }); });
              E.after(.32, function () {
                if (++round >= ROUNDS.length) return arrive();
                deal();
              });
            });
          }
        });
      });
    }
    function medal() { var t = E.total(); return t >= MAX ? 'gold' : t >= 34 ? 'silver' : 'bronze'; }
    function arrive() {
      phase = 'done'; base = []; opts = [];
      E.cheer();
      endA.s = 1.8; E.tw(endA, { s: 1 }, .35, { delay: .2, ease: 'back' }); E.tw(endA, { a: 1 }, .2, { delay: .2 });
      E.finish({ stat: L('sum', E.total()) + ' · ' + L(medal()), pitch: L('pitch'), extra: { total: E.total(), hits: hits, medal: medal() } });
    }
    return {
      reset: function () {
        phase = 'deal'; round = 0; hp = 8; hits = 0; tip = null; ui = { a: 0 }; endA = { a: 0, s: 1 }; slotGlow = 0;
        E.sceneReset(hp);
        deal();
      },
      draw: function (c) {
        var a = ui.a, i;
        if (a > 0) {
          E.txt(c, L('q'), TW / 2, 50, 34, { d: true, c: C.IVORY, a: a, max: 490 });
          E.txt(c, L('sub'), TW / 2, 80, 17, { w: 600, c: C.MINT, a: a, max: 496 });
          /* der freie Platz im Blatt */
          var pulse = .5 + .5 * Math.sin(E.now() * 4.5);
          c.save(); c.globalAlpha = a;
          E.rrect(c, rowX(4) + 2, 114, 86, 127, 9); c.fillStyle = 'rgba(255,206,114,' + (.06 + .08 * pulse) + ')'; c.fill();
          c.setLineDash([9, 7]); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,206,114,' + (.55 + .4 * pulse) + ')'; c.stroke(); c.setLineDash([]);
          c.restore();
          E.txt(c, '?', rowX(4) + 45, 196, 52, { d: true, c: C.GOLD, a: a * (.6 + .4 * pulse) });
          E.divider(c, 300, L('pick'), a);
          E.txt(c, L('round', Math.min(round + 1, ROUNDS.length)), 32, 566, 16, { al: 'left', w: 700, c: C.MINT, a: a });
          E.txt(c, L('sum', E.total()), 508, 566, 16, { al: 'right', w: 700, c: C.GOLD, a: a });
          for (i = 0; i < ROUNDS.length; i++) E.disc(c, TW / 2 - 27 + i * 18, 561, 4.5, E.rgba(i < round ? C.GOLD : i === round ? C.IVORY : '#35605c', a));
        }
        if (phase === 'pick') opts.forEach(function (k, j) {
          k.lift = 5 + Math.sin(E.now() * 2.6 + j * 1.3) * 5;
          E.zone(k.x - 12, k.y - 20, 100 * k.sc + 24, 146 * k.sc + 40, function () { pick(j); });
        });
        E.drawCards(c, base.concat(opts));
        E.drawScore(c);
        if (tip && tip.a > 0) {
          c.save(); c.globalAlpha = tip.a;
          E.rrect(c, 30, 520, 480, 62, 18); c.fillStyle = 'rgba(4,22,31,.86)'; c.fill(); c.strokeStyle = '#35605c'; c.lineWidth = 1.2; c.stroke();
          tip.card.x = 44; tip.card.y = 521; E.drawCard(c, tip.card);
          E.txt(c, tip.text, 100, 558, 19, { al: 'left', w: 700, c: C.GOLD, max: 396 });
          c.restore();
        }
        if (endA.a > 0) {
          var m = medal(), tint = { gold: '#ffce72', silver: '#d9e4e6', bronze: '#d98a52' }[m];
          c.save(); c.translate(TW / 2, 150); c.scale(endA.s, endA.s); c.globalAlpha = endA.a;
          E.disc(c, 0, 0, 62, '#0b2a36'); E.disc(c, 0, 0, 54, tint); E.disc(c, 0, 0, 43, 'rgba(11,31,42,.16)');
          E.poly(c, [-26, 46, -40, 104, -18, 92, -6, 110, 4, 52], '#c23e34'); E.poly(c, [26, 46, 40, 104, 18, 92, 6, 110, -4, 52], '#c23e34');
          E.disc(c, 0, 0, 54, tint); E.disc(c, 0, 0, 43, 'rgba(11,31,42,.14)');
          E.txt(c, E.total(), 0, 17, 46, { d: true, c: '#0b1f2a' });
          c.restore();
          c.save(); c.translate(TW / 2, 330); c.scale(endA.s, endA.s);
          E.txt(c, L('arrived'), 0, 0, 56, { d: true, c: C.GOLD, a: endA.a, max: 480, stroke: 'rgba(6,26,36,.9)', sw: 9 });
          c.restore();
          E.txt(c, L('sum', E.total()) + ' · ' + L(m), TW / 2, 378, 21, { w: 700, c: C.MINT, a: endA.a, max: 490 });
        }
      },
      next: function () {
        if (phase !== 'pick') return null;
        var j = bestOf(round), k = opts[j];
        return { x: k.x + 62 * k.sc, y: k.y + 118 * k.sc, fn: function () { pick(j); } };
      },
      qa: function () { return { phase: phase, round: round, hp: hp, total: E.total(), hits: hits }; }
    };
  }
});
