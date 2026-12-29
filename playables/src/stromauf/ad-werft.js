/* Stromauf „Werft“: drei Werften, drei Bauteile. Jedes Bauteil sitzt danach sichtbar auf dem Dampfer und zündet in
   der Wertung der Reihe nach – Blatt, dann Bonus um Bonus. Die Boni rechnen wie im Spiel (voyage.gd, _power). */
SE.start({
  text: {
    yard: ['Werft', 'Shipyard', 'Astillero', 'Chantier naval', 'Cantiere', 'Werf', 'Estaleiro'],
    choose: ['Wähle ein Bauteil für deinen Dampfer.', 'Pick a part for your steamer.', 'Elige una pieza para tu vapor.', 'Choisis une pièce pour ton vapeur.', 'Scegli un pezzo per il tuo battello.', 'Kies een onderdeel voor je stoomboot.', 'Escolha uma peça para o seu vapor.'],
    nextHand: ['Nächstes Blatt', 'Next hand', 'Próxima mano', 'Prochaine main', 'Prossima mano', 'Volgende hand', 'Próxima mão'],
    yourHand: ['Dein Blatt', 'Your hand', 'Tu mano', 'Ta main', 'La tua mano', 'Jouw hand', 'Sua mão'],
    parts: ['BAUTEILE', 'PARTS', 'PIEZAS', 'PIÈCES', 'PEZZI', 'ONDERDELEN', 'PEÇAS'],
    bend: ['Kurve {0} / 3', 'Bend {0} / 3', 'Curva {0} / 3', 'Virage {0} / 3', 'Curva {0} / 3', 'Bocht {0} / 3', 'Curva {0} / 3'],
    strong: ['Stark genug für {0} {1}', 'Strong enough for {0} {1}', 'Suficiente para {0} {1}', 'Assez fort pour {0} {1}', 'Abbastanza per {0} {1}', 'Sterk genoeg voor {0} {1}', 'Forte o bastante para {0} {1}'],
    n_twins: ['Zwillingskolben', 'Twin Pistons', 'Pistones gemelos', 'Pistons jumeaux', 'Pistoni gemelli', 'Tweelingzuigers', 'Pistões gêmeos'],
    d_twins: ['Haben beide Anker denselben Wert, gibt das +4 Schub.', 'Two anchors of the same rank give +4 thrust.', 'Dos anclas del mismo valor dan +4 de empuje.', 'Deux ancres de même valeur donnent +4 de poussée.', 'Due ancore dello stesso valore danno +4 di spinta.', 'Twee ankers met dezelfde waarde geven +4 stuwkracht.', 'Duas âncoras do mesmo valor dão +4 de impulso.'],
    n_both: ['Wechselstrom', 'Alternator', 'Alternador', 'Alternateur', 'Alternatore', 'Wisselstroom', 'Alternador'],
    d_both: ['Ein roter und ein schwarzer Anker geben +2 Schub.', 'One red and one black anchor give +2 thrust.', 'Un ancla roja y una negra dan +2 de empuje.', 'Une ancre rouge et une noire donnent +2 de poussée.', 'Un’ancora rossa e una nera danno +2 di spinta.', 'Een rood en een zwart anker geven +2 stuwkracht.', 'Uma âncora vermelha e uma preta dão +2 de impulso.'],
    n_royal: ['Admiral', 'Admiral', 'Almirante', 'Amiral', 'Ammiraglio', 'Admiraal', 'Almirante'],
    d_royal: ['Zwei Bildkarten oder Asse im Blatt geben +2 Schub.', 'Two face cards or aces in the hand give +2 thrust.', 'Dos figuras o ases en la mano dan +2 de empuje.', 'Deux figures ou as dans la main donnent +2 de poussée.', 'Due figure o assi nella mano danno +2 di spinta.', 'Twee plaatjes of azen in de hand geven +2 stuwkracht.', 'Duas figuras ou ases na mão dão +2 de impulso.'],
    n_amp: ['Schwungrad', 'Flywheel', 'Volante', 'Volant', 'Volano', 'Vliegwiel', 'Volante'],
    d_amp: ['Zündet ein Bauteil, kommen +2 Schub obendrauf.', 'Whenever a part fires, add +2 thrust on top.', 'Si una pieza se activa, suma +2 de empuje.', 'Dès qu’une pièce s’active, +2 de poussée en plus.', 'Se un pezzo si attiva, +2 di spinta in più.', 'Vuurt een onderdeel, dan +2 stuwkracht erbij.', 'Quando uma peça dispara, +2 de impulso a mais.'],
    n_heal: ['Bordwerft', 'Onboard Workshop', 'Taller de a bordo', 'Atelier de bord', 'Officina di bordo', 'Boordwerf', 'Oficina de bordo'],
    d_heal: ['Ab zwei Paaren reparierst du 1 Punkt Rumpf.', 'Two pair or better repairs 1 hull point.', 'Con doble pareja o más reparas 1 punto de casco.', 'Dès la double paire, répare 1 point de coque.', 'Dalla doppia coppia in su ripari 1 punto di scafo.', 'Vanaf twee paren herstel je 1 punt romp.', 'Com dois pares ou mais você repara 1 ponto de casco.'],
    pitch: ['Zwölf Bauteile, unzählige Kombinationen: Bau den Dampfer, der jede Strömung schlägt.', 'Twelve parts, countless combos: build the steamer that beats every current.', 'Doce piezas, combinaciones sin fin: construye el vapor que vence toda corriente.', 'Douze pièces, des combos sans fin : construis le vapeur qui bat tous les courants.', 'Dodici pezzi, combinazioni infinite: costruisci il battello che batte ogni corrente.', 'Twaalf onderdelen, talloze combinaties: bouw de stoomboot die elke stroming verslaat.', 'Doze peças, inúmeras combinações: monte o vapor que vence qualquer corrente.']
  },
  create: function (E) {
    var C = E.COLORS, L = E.L, TW = E.TW;
    var ORDER = ['twins', 'suit', 'both', 'pair', 'hold', 'royal', 'low', 'store', 'amp', 'heal', 'winch', 'drift'];
    var SEAT = { twins: [-42, -133, 62], both: [220, -68, 50], royal: [-295, -48, 88], amp: [50, -193, 54], heal: [104, -193, 50] };
    var GAIN = { twins: 4, both: 2, royal: 2, amp: 2, heal: 0 };
    var ROUNDS = [
      { kind: 'rapids', need: 7, anchors: ['9s', '9h'], rest: ['9d', 'Kd', 'Qc'] },
      { kind: 'narrows', need: 12, anchors: ['Qh', 'Qs'], rest: ['Qd', 'Jc', 'Jd'] },
      { kind: 'falls', need: 16, anchors: ['As', 'Ah'], rest: ['Ad', 'Ac', 'Kh'] }
    ];
    var phase, round, hp, mods, offers, rows, cards, mini, ui, hand, endA, flash;
    function src(id) { var i = ORDER.indexOf(id); return [i % 6 * 192, Math.floor(i / 6) * 192, 192, 192]; }
    function codesOf(r) { return ROUNDS[r].anchors.concat(ROUNDS[r].rest); }
    function bonuses(list) {
      var out = [];
      ['twins', 'both', 'royal'].forEach(function (id) { if (list.indexOf(id) >= 0) out.push({ id: id, label: L('n_' + id), val: GAIN[id] }); });
      if (list.indexOf('amp') >= 0 && out.length) out.push({ id: 'amp', label: L('n_amp'), val: 2 });
      return out;
    }
    function sumOf(r, list) { var s = E.VALUES[E.classify(codesOf(r))]; bonuses(list).forEach(function (b) { s += b.val; }); return s; }
    function makeOffers() {
      var pool = ['twins', 'both', 'royal'].concat(round > 0 ? ['amp'] : []).filter(function (id) { return mods.indexOf(id) < 0; });
      if (round === 2) pool.push('heal');
      return pool.slice(0, 3);
    }
    function wrap(c, text, x, y, max, size, lineH, o) {
      c.font = (o.w || 500) + ' ' + size + 'px Outfit,system-ui,sans-serif';
      var words = text.split(' '), line = '', lines = [];
      words.forEach(function (w) { var t = line ? line + ' ' + w : w; if (c.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t; });
      lines.push(line);
      lines.slice(0, 2).forEach(function (s, i) { E.txt(c, s, x, y + i * lineH, size, o); });
    }
    function dock() {
      phase = 'dock'; hand = null; cards = [];
      offers = makeOffers();
      rows = offers.map(function (id, i) { var r = { id: id, thrust: sumOf(round, mods.concat(id)), x: 600, a: 1, glow: 0 }; E.tw(r, { x: 0 }, .45, { delay: .12 + i * .09, ease: 'out' }); E.after(.12 + i * .09, function () { E.play('card', .8, .8 + i * .08); }); return r; });
      mini = codesOf(round).map(function (code, i) { var k = E.Card(code, 250 + i * 55, 506, .5); if (i < 2) k.badge = 'pin'; k.a = 0; E.tw(k, { a: 1 }, .3, { delay: .45 + i * .05 }); return k; });
      var S = E.scene();
      E.tw(S, { dock: 1 }, .45); S.presence = 0;
      if (round > 0) E.play('dock', 1);
      ui.dock = 0; E.tw(ui, { dock: 1 }, .3, { delay: .05 });
    }
    function pick(i) {
      if (phase !== 'dock') return;
      phase = 'install';
      var id = offers[i], row = rows[i], S = E.scene(), M = E.metrics();
      mods.push(id);
      E.play('tap', 1); E.play('dock', 1); E.pressButton();
      row.glow = 1; E.tw(row, { glow: 0 }, .5);
      rows.forEach(function (r, j) { if (j !== i) E.tw(r, { a: 0, x: -40 }, .25); });
      E.tw(row, { a: 0 }, .25, { delay: .3 });
      E.tw(ui, { dock: 0 }, .25, { delay: .2 });
      mini.forEach(function (k) { E.tw(k, { a: 0 }, .2, { delay: .15 }); });
      E.tw(S, { dock: 0 }, .45, { delay: .1 });
      var seat = SEAT[id], from = E.toScreen(40 + 43, 112 + i * 126 + 14 + 43);
      E.SYN.whoosh(.2, .2);
      E.fly({
        img: E.IMG.parts, src: src(id), from: from, to: { x: M.home + seat[0] * M.kb, y: M.water + (seat[1] - seat[2] / 2) * M.kb },
        size: 86 * Math.max(.6, E.toScreen(1, 0).x - E.toScreen(0, 0).x), size2: Math.max(26, seat[2] * M.kb), dur: .7, delay: .15,
        done: function () {
          S.mods = mods.slice(); S.pops[id] = 0; E.tw(S.pops, (function () { var o = {}; o[id] = 1; return o; })(), .4, { ease: 'back' });
          S.lit = [id]; S.glow = 1; E.tw(S, { glow: 0 }, .6, { delay: .15 });
          E.SYN.ratchet(); E.SYN.sparkle(.3); E.shake(.5);
          E.confetti({ x: M.home + seat[0] * M.kb, y: M.water + (seat[1] - seat[2] / 2) * M.kb }, 16, .55);
          E.after(.55, deal);
        }
      });
    }
    function deal() {
      var R = ROUNDS[round];
      phase = 'deal';
      E.hazardIn(R.kind, R.need);
      cards = codesOf(round).map(function (code, i) {
        var k = E.Card(code, 33 + i * 96, 660, .9); k.z = 5 + i; if (i < 2) k.badge = 'pin';
        E.tw(k, { y: 96 }, .45, { delay: i * .07, ease: 'back' });
        E.after(i * .07, function () { E.play('card', .9, 1 + i * .05); });
        return k;
      });
      var type = E.classify(codesOf(round));
      hand = { type: type, sum: sumOf(round, mods), list: bonuses(mods) };
      ui.hand = 0; E.tw(ui, { hand: 1 }, .3, { delay: .25 });
      E.after(.6, function () { phase = 'hand'; E.preview(hand.sum); });
    }
    function go() {
      if (phase !== 'hand') return;
      phase = 'score';
      E.pressButton(); E.play('tap', 1);
      E.tw(ui, { hand: 0 }, .2);
      var R = ROUNDS[round], order = E.arranged(codesOf(round)), M = E.metrics();
      cards.sort(function (a, b) { return order.indexOf(a.code) - order.indexOf(b.code); });
      E.score({
        cards: cards, type: hand.type, bonuses: hand.list, need: R.need, hp: hp, rowY: 58,
        onBonus: function (i, b) {
          var seat = SEAT[b.id], p = E.toScreen(TW / 2, 330);
          E.fly({ img: E.IMG.parts, src: src(b.id), from: { x: p.x + (i % 2 ? 70 : -70) * (E.toScreen(1, 0).x - E.toScreen(0, 0).x), y: p.y }, to: { x: M.home + seat[0] * M.kb, y: M.water + (seat[1] - seat[2] / 2) * M.kb }, size: 58, size2: 22, dur: .34 });
        },
        done: function (r) {
          var S = E.scene(), wait = 0;
          if (mods.indexOf('heal') >= 0 && hand.type >= 2 && hp < 8) {
            hp++; S.hp = hp; E.tw(S, { planks: hp }, .4);
            S.lit = ['heal']; S.glow = 1; E.tw(S, { glow: 0 }, .5, { delay: .1 });
            E.floatText('+1 ' + L('hull'), TW / 2, 40, C.GREEN, 26); E.SYN.coin(3); wait = .7;
          }
          E.after(wait, function () {
            E.scoreOut();
            cards.forEach(function (k, i) { E.tw(k, { a: 0, y: k.y - 40 }, .25, { delay: i * .02 }); });
            E.after(.32, function () { if (++round >= ROUNDS.length) return arrive(); dock(); });
          });
        }
      });
    }
    function arrive() {
      phase = 'done'; cards = [];
      E.cheer();
      endA.s = 1.8; E.tw(endA, { s: 1 }, .35, { delay: .2, ease: 'back' }); E.tw(endA, { a: 1 }, .2, { delay: .2 });
      var b = E.best();
      E.finish({ stat: L('best', E.handName(b.type), b.thrust), pitch: L('pitch'), extra: { best_thrust: b.thrust, parts: mods.join(',') } });
    }
    return {
      reset: function () {
        round = 0; hp = 6; mods = []; cards = []; mini = []; rows = []; ui = { dock: 0, hand: 0 }; endA = { a: 0, s: 1 }; hand = null;
        E.sceneReset(hp);
        E.scene().dock = 1;
        dock();
      },
      draw: function (c) {
        var a = ui.dock, R = ROUNDS[Math.min(round, ROUNDS.length - 1)], i;
        if (a > 0) {
          E.txt(c, L('yard'), 30, 62, 42, { d: true, al: 'left', c: C.IVORY, a: a });
          E.txt(c, L('bend', round + 1), 510, 44, 15, { al: 'right', w: 700, c: C.GOLD, a: a });
          E.txt(c, L('choose'), 30, 92, 17, { al: 'left', w: 600, c: C.MINT, a: a, max: 480 });
          E.txt(c, L('nextHand'), 30, 536, 17, { al: 'left', w: 700, c: C.IVORY, a: a, max: 205 });
          E.txt(c, L(R.kind) + ' ' + R.need, 30, 560, 16, { al: 'left', w: 700, c: C.GOLD, a: a, max: 205 });
        }
        rows.forEach(function (r, i) {
          if (r.a <= .01) return;
          var y = 112 + i * 126, x = 28 + r.x, id = r.id, press = 0;
          c.save(); c.globalAlpha = r.a * (phase === 'dock' || phase === 'install' ? 1 : 0);
          E.rrect(c, x, y, 484, 114, 20); c.fillStyle = 'rgba(13,58,66,.9)'; c.fill();
          c.lineWidth = 1.5 + r.glow * 3; c.strokeStyle = r.glow > 0 ? C.GOLD : '#3f7c76'; c.stroke();
          if (r.glow > 0) { c.fillStyle = 'rgba(255,206,114,' + (r.glow * .25) + ')'; c.fill(); }
          var s = src(id), bob = phase === 'dock' ? Math.sin(E.now() * 3 + i * 1.4) * 2.5 : 0;
          c.drawImage(E.IMG.parts, s[0], s[1], s[2], s[3], x + 12, y + 14 + bob, 86, 86);
          E.txt(c, L('n_' + id), x + 112, y + 42, 24, { al: 'left', w: 700, c: C.IVORY, max: 236 });
          E.txt(c, GAIN[id] ? r.thrust + ' / ' + ROUNDS[round].need + ' ' + L('thrust') : '+1 ' + L('hull'), x + 468, y + 42, 18, { al: 'right', w: 800, c: GAIN[id] && r.thrust < ROUNDS[round].need ? C.GOLD : C.GREEN, max: 116 });
          wrap(c, L('d_' + id), x + 112, y + 68, 352, 16, 21, { al: 'left', w: 500, c: C.MINT });
          c.restore();
          if (phase === 'dock' && r.x < 20) E.zone(x, y - 5, 484, 124, function () { pick(i); });
        });
        E.drawCards(c, mini);
        var h = ui.hand;
        if (h > 0 && hand) {
          E.txt(c, L('yourHand'), 30, 60, 36, { d: true, al: 'left', c: C.IVORY, a: h });
          E.txt(c, L('bend', round + 1), 510, 44, 15, { al: 'right', w: 700, c: C.GOLD, a: h });
          E.divider(c, 276, L('parts'), h);
          var n = mods.length, x0 = TW / 2 - (n - 1) * 62;
          c.save(); c.globalAlpha = h;
          mods.forEach(function (id, j) {
            var s = src(id), fires = hand.list.some(function (b) { return b.id === id; }), bob = Math.sin(E.now() * 3.4 + j) * 2;
            c.globalAlpha = h * (fires || id === 'heal' ? 1 : .45);
            c.drawImage(E.IMG.parts, s[0], s[1], s[2], s[3], x0 + j * 124 - 34, 290 + bob, 68, 68);
            E.txt(c, GAIN[id] ? '+' + GAIN[id] : '+1', x0 + j * 124, 378, 19, { w: 800, c: GAIN[id] ? C.GOLD : C.GREEN });
          });
          c.restore();
          var base = E.VALUES[hand.type], line = E.handName(hand.type) + ' ' + base;
          hand.list.forEach(function (b) { line += ' + ' + b.val; });
          E.txt(c, line + ' = ' + hand.sum + ' ' + L('thrust'), TW / 2, 420, 25, { d: true, c: C.GREEN, a: h, max: 490 });
          E.txt(c, L('strong', L(R.kind), R.need), TW / 2, 446, 16.5, { w: 600, c: C.MINT, a: h, max: 490 });
          c.save(); c.globalAlpha = h;
          E.button(c, 32, 468, 476, 72, L('go'), phase === 'hand', go);
          c.restore();
        }
        E.drawCards(c, cards);
        E.drawScore(c);
        if (endA.a > 0) {
          c.save(); c.translate(TW / 2, 220); c.scale(endA.s, endA.s);
          E.txt(c, L('arrived'), 0, 0, 58, { d: true, c: C.GOLD, a: endA.a, max: 480, stroke: 'rgba(6,26,36,.9)', sw: 9 });
          c.restore();
          var bb = E.best();
          E.txt(c, L('best', E.handName(bb.type), bb.thrust), TW / 2, 270, 20, { w: 700, c: C.MINT, a: endA.a, max: 490 });
          c.save(); c.globalAlpha = endA.a;
          mods.forEach(function (id, j) { var s = src(id); c.drawImage(E.IMG.parts, s[0], s[1], s[2], s[3], TW / 2 - (mods.length - 1) * 55 + j * 110 - 42, 310, 84, 84); });
          c.restore();
        }
      },
      next: function () {
        if (phase === 'hand') return { x: TW / 2 + 150, y: 520, fn: go };
        if (phase !== 'dock' || !rows.length || rows[rows.length - 1].x > 20) return null;
        var bestI = 0;
        offers.forEach(function (id, i) { if (rows[i].thrust > rows[bestI].thrust) bestI = i; });
        return { x: 440, y: 112 + bestI * 126 + 84, fn: function () { pick(bestI); } };
      },
      qa: function () { return { phase: phase, round: round, hp: hp, mods: mods.slice(), best: E.best().thrust }; }
    };
  }
});
