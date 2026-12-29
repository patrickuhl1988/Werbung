/* Stromauf „Volldampf“: die echte Spielschleife in drei Kurven. Zwei der fünf Karten mitnehmen, die drei übrigen
   bilden mit den Ankern das Blatt. Der Zeigefinger zeigt den Zug, der über alle Kurven am meisten bringt. */
SE.start({
  text: {
    anchors: ['Deine Anker', 'Your anchors', 'Tus anclas', 'Tes ancres', 'Le tue ancore', 'Jouw ankers', 'Suas âncoras'],
    nextUp: ['Danach', 'Next', 'Después', 'Ensuite', 'Dopo', 'Daarna', 'Depois'],
    take: ['ZWEI MITNEHMEN', 'TAKE TWO WITH YOU', 'LLEVA DOS', 'GARDES-EN DEUX', 'TIENINE DUE', 'NEEM ER TWEE MEE', 'LEVE DUAS'],
    q: ['Welche zwei nimmst du mit?', 'Which two will you take?', '¿Qué dos te llevas?', 'Lesquelles gardes-tu ?', 'Quali due tieni?', 'Welke twee neem je mee?', 'Quais duas você leva?'],
    rule: ['Die anderen drei werden mit den Ankern dein Blatt.', 'The other three join your anchors as your hand.', 'Las otras tres forman tu mano con las anclas.', 'Les trois autres forment ta main avec les ancres.', 'Le altre tre formano la mano con le ancore.', 'De andere drie vormen met de ankers je hand.', 'As outras três formam a mão com as âncoras.'],
    h0: ['Nimm beide Könige mit – danach warten zwei weitere.', 'Take both kings – two more are coming next.', 'Llévate los dos reyes: después vienen dos más.', 'Garde les deux rois : deux autres arrivent.', 'Tieni i due re: ne arrivano altri due.', 'Neem beide koningen mee – er komen er nog twee.', 'Leve os dois reis – vêm mais dois depois.'],
    h1: ['Nimm 9 und 10 mit – danach kommt Kreuz in Folge.', 'Take the 9 and 10 – clubs in sequence come next.', 'Llévate el 9 y el 10: después llegan tréboles seguidos.', 'Garde le 9 et le 10 : des trèfles à la suite arrivent.', 'Tieni 9 e 10: arrivano fiori in sequenza.', 'Neem 9 en 10 mee – daarna komen klaveren op rij.', 'Leve o 9 e o 10 – depois vêm paus em sequência.'],
    h2: ['Letzte Kurve: Leg die zwei schwächsten Karten weg.', 'Last bend: set the two weakest cards aside.', 'Última curva: aparta las dos cartas más flojas.', 'Dernier virage : écarte les deux cartes les plus faibles.', 'Ultima curva: scarta le due carte più deboli.', 'Laatste bocht: leg de twee zwakste kaarten weg.', 'Última curva: descarte as duas cartas mais fracas.'],
    strong: ['Stark genug für {0} {1}', 'Strong enough for {0} {1}', 'Suficiente para {0} {1}', 'Assez fort pour {0} {1}', 'Abbastanza per {0} {1}', 'Sterk genoeg voor {0} {1}', 'Forte o bastante para {0} {1}'],
    weak: ['Zu schwach: {0} gebraucht', 'Too weak: {0} needed', 'Muy poco: hacen falta {0}', 'Trop faible : il en faut {0}', 'Troppo poco: ne servono {0}', 'Te zwak: {0} nodig', 'Fraco demais: precisa de {0}'],
    keep: ['Deine neuen Anker', 'Your new anchors', 'Tus nuevas anclas', 'Tes nouvelles ancres', 'Le tue nuove ancore', 'Je nieuwe ankers', 'Suas novas âncoras'],
    bend: ['Kurve {0} / 3', 'Bend {0} / 3', 'Curva {0} / 3', 'Virage {0} / 3', 'Curva {0} / 3', 'Bocht {0} / 3', 'Curva {0} / 3'],
    pitch: ['Plane dein Blatt eine Kurve voraus: acht Kurven, zwölf Bauteile, elf Routen.', 'Plan your hand one bend ahead: eight bends, twelve parts, eleven routes.', 'Planea tu mano con una curva de ventaja: ocho curvas, doce piezas, once rutas.', 'Prépare ta main un virage à l’avance : huit virages, douze pièces, onze routes.', 'Prepara la mano una curva prima: otto curve, dodici pezzi, undici rotte.', 'Plan je hand één bocht vooruit: acht bochten, twaalf onderdelen, elf routes.', 'Planeje a mão uma curva antes: oito curvas, doze peças, onze rotas.']
  },
  create: function (E) {
    var C = E.COLORS, L = E.L, TW = E.TW;
    var START = ['8s', '8h'];
    var BENDS = [
      { kind: 'logs', need: 4, cards: ['8d', 'Ks', 'Kh', '6c', '7c'], path: 'Ks,Kh', hint: 'h0' },
      { kind: 'whirl', need: 7, cards: ['Kd', 'Kc', '2h', '9c', 'Tc'], path: '9c,Tc', hint: 'h1' },
      { kind: 'falls', need: 12, cards: ['Jc', 'Qc', '8c', '3d', '5h'], path: '3d,5h', hint: 'h2' }
    ];
    var phase, bend, hp, anchors, cards, prev, chosen, ui, kept, played, live, guided, endA;
    function slotA(i) { return { x: 26 + i * 92, y: 46, sc: .84 }; }
    function slotP(i) { return { x: 250 + i * 55, y: 66, sc: .5 }; }
    function slotC(i) { return { x: 24 + i * 100, y: 216, sc: .92 }; }
    function codes(list) { return list.map(function (k) { return k.code; }); }
    function outcome(anchorCodes, cardCodes, keepIdx) {
      var hand = anchorCodes.concat(cardCodes.filter(function (_, i) { return keepIdx.indexOf(i) < 0; }));
      var type = E.classify(hand);
      return { hand: hand, type: type, thrust: E.VALUES[type] };
    }
    /* Der beste Zug über alle restlichen Kurven: wenig Schaden vor viel Schub. */
    // Several thousand simulations per hint. Cache each distinct bend and anchor pair.
    var plans = Object.create(null);
    function plan(i, anchorCodes) {
      var key = i + ':' + anchorCodes.join(',');
      if (plans[key]) return plans[key];
      var best = null;
      for (var a = 0; a < 5; a++) for (var b = a + 1; b < 5; b++) {
        var o = outcome(anchorCodes, BENDS[i].cards, [a, b]);
        var loss = Math.max(0, BENDS[i].need - o.thrust), thrust = o.thrust;
        if (i + 1 < BENDS.length) { var rest = plan(i + 1, [BENDS[i].cards[a], BENDS[i].cards[b]]); loss += rest.loss; thrust += rest.thrust; }
        if (!best || loss < best.loss || (loss === best.loss && thrust > best.thrust)) best = { loss: loss, thrust: thrust, keep: [a, b] };
      }
      plans[key] = best;
      return best;
    }
    function makePreview(i, fade) {
      prev = [];
      if (i >= BENDS.length) return;
      BENDS[i].cards.forEach(function (code, j) {
        var s = slotP(j), k = E.Card(code, s.x, s.y, s.sc);
        k.flip = j < 3 ? 0 : 1; k.z = 1;
        if (fade) { k.a = 0; E.tw(k, { a: 1 }, .3, { delay: .25 + j * .05 }); }
        prev.push(k);
      });
    }
    function update() {
      if (chosen.length === 2) {
        live = outcome(codes(anchors), codes(cards), chosen);
        E.preview(live.thrust);
      } else { live = null; E.preview(-1); }
    }
    function pick(i) {
      if (phase !== 'pick') return;
      var at = chosen.indexOf(i);
      if (at >= 0) chosen.splice(at, 1);
      else { if (chosen.length === 2) chosen.shift(); chosen.push(i); }
      cards.forEach(function (k, j) {
        var on = chosen.indexOf(j) >= 0;
        k.z = on ? 2 : 1;
        k.badge = on ? 'check' : '';
        E.tw(k, { lift: on ? 16 : 0 }, .16, { ease: 'back' });
      });
      E.play('card', 1, at >= 0 ? .9 : 1.05 + chosen.length * .08);
      update();
    }
    function go() {
      if (phase !== 'pick' || chosen.length !== 2) return;
      phase = 'score';
      E.pressButton(); E.play('tap', 1);
      var lastBend = bend === BENDS.length - 1, o = live;
      E.tw(ui, { a: 0 }, .2);
      prev.forEach(function (k) { E.tw(k, { a: 0 }, .2); });
      kept = chosen.slice().sort().map(function (i) { return cards[i]; });
      kept.forEach(function (k, j) {
        k.z = 40 + j;
        if (lastBend) E.tw(k, { a: 0, y: k.y + 60 }, .3);
        else { k.badge = 'pin'; E.tw(k, { x: 190 + j * 86, y: 498, sc: .6, lift: 0 }, .4, { ease: 'io' }); }
      });
      var order = E.arranged(o.hand);
      played = anchors.concat(cards.filter(function (k) { return kept.indexOf(k) < 0; }));
      played.sort(function (a, b) { return order.indexOf(a.code) - order.indexOf(b.code); });
      E.score({
        cards: played, type: o.type, need: BENDS[bend].need, hp: hp, rowY: 58,
        done: function (r) {
          hp = r.hp;
          if (lastBend) return arrive();
          E.scoreOut();
          played.forEach(function (k) { E.tw(k, { a: 0, y: k.y - 40 }, .25); });
          E.after(.28, advance);
        }
      });
    }
    function advance() {
      bend++;
      anchors = kept; kept = [];
      anchors.forEach(function (k, j) { var s = slotA(j); k.z = 2; E.tw(k, { x: s.x, y: s.y, sc: s.sc }, .45, { ease: 'io' }); });
      cards = prev;
      cards.forEach(function (k, j) {
        var s = slotC(j); k.z = 5 + j;
        E.tw(k, { x: s.x, y: s.y, sc: s.sc, a: 1 }, .42, { delay: .1 + j * .07, ease: 'io' });
        if (k.flip > 0) E.tw(k, { flip: 0 }, .3, { delay: .32 + j * .07, ease: 'io' });
        E.after(.1 + j * .07, function () { E.play('card', .9, 1 + j * .05); });
      });
      makePreview(bend + 1, true);
      chosen = []; live = null; played = [];
      guided = guided && codes(anchors).sort().join() === BENDS[bend - 1].path.split(',').sort().join();
      E.hazardIn(BENDS[bend].kind, BENDS[bend].need);
      E.tw(ui, { a: 1 }, .3, { delay: .35 });
      E.after(.75, function () { phase = 'pick'; });
    }
    function arrive() {
      phase = 'done';
      E.scoreOut();
      played.forEach(function (k) { E.tw(k, { a: 0, y: k.y - 40 }, .25); });
      E.cheer();
      endA.s = 1.8; E.tw(endA, { s: 1 }, .35, { delay: .2, ease: 'back' }); E.tw(endA, { a: 1 }, .2, { delay: .2 });
      var b = E.best();
      E.finish({ stat: L('best', E.handName(b.type), b.thrust), pitch: L('pitch'), extra: { best_thrust: b.thrust, hull: hp } });
    }
    return {
      reset: function () {
        phase = 'deal'; bend = 0; hp = 8; chosen = []; live = null; kept = []; played = []; guided = true;
        ui = { a: 0 }; endA = { a: 0, s: 1 };
        E.sceneReset(hp);
        anchors = START.map(function (code, i) { var s = slotA(i), k = E.Card(code, s.x, s.y, s.sc); k.badge = 'pin'; k.z = 2; return k; });
        cards = BENDS[0].cards.map(function (code, i) {
          var s = slotC(i), k = E.Card(code, s.x, 640, s.sc); k.z = 5 + i;
          E.tw(k, { y: s.y }, .45, { delay: .15 + i * .08, ease: 'back' });
          E.after(.15 + i * .08, function () { E.play('card', .9, 1 + i * .05); });
          return k;
        });
        makePreview(1, true);
        E.hazardIn(BENDS[0].kind, BENDS[0].need);
        E.tw(ui, { a: 1 }, .35, { delay: .1 });
        E.after(.75, function () { phase = 'pick'; });
      },
      draw: function (c) {
        var a = ui.a, b = BENDS[bend];
        if (a > 0) {
          E.txt(c, L('anchors'), 26, 32, 16, { al: 'left', w: 700, c: C.MINT, a: a });
          if (bend + 1 < BENDS.length) {
            E.txt(c, L('nextUp'), 250, 52, 16, { al: 'left', w: 700, c: C.MINT, a: a });
            E.txt(c, BENDS[bend + 1].need + ' ' + L('thrust'), 520, 52, 16, { al: 'right', w: 700, c: C.GOLD, a: a });
          }
          E.txt(c, L('bend', bend + 1), 520, 32, 14, { al: 'right', w: 600, c: C.MINT, a: a * .75 });
          E.divider(c, 198, L('take'), a);
          if (live) {
            var ok = live.thrust >= b.need;
            E.txt(c, E.handName(live.type) + ' · ' + live.thrust + ' ' + L('thrust'), TW / 2, 404, 27, { d: true, c: ok ? C.GREEN : C.CORAL, a: a, max: 490 });
            E.txt(c, ok ? L('strong', L(b.kind), b.need) : L('weak', b.need), TW / 2, 434, 17, { w: 600, c: ok ? C.MINT : C.CORAL, a: a, max: 490 });
          } else {
            E.txt(c, L('q') + '  ' + chosen.length + '/2', TW / 2, 404, 27, { d: true, c: C.IVORY, a: a, max: 490 });
            E.txt(c, guided ? L(b.hint) : L('rule'), TW / 2, 434, 17, { w: 600, c: C.MINT, a: a, max: 496 });
          }
          c.save(); c.globalAlpha = a;
          E.button(c, 32, 468, 476, 72, L('go'), phase === 'pick' && chosen.length === 2, go);
          c.restore();
        }
        if (phase === 'score' && kept.length && bend < BENDS.length - 1) E.txt(c, L('keep'), TW / 2, 488, 15, { w: 700, c: C.GOLD, ls: 1.2, a: 1 - a });
        E.drawCards(c, prev.concat(anchors, cards));
        E.drawScore(c);
        if (endA.a > 0) {
          c.save(); c.translate(TW / 2, 250); c.scale(endA.s, endA.s);
          E.txt(c, L('arrived'), 0, 0, 58, { d: true, c: C.GOLD, a: endA.a, max: 480, stroke: 'rgba(6,26,36,.9)', sw: 9 });
          c.restore();
          var bb = E.best();
          E.txt(c, L('best', E.handName(bb.type), bb.thrust), TW / 2, 300, 20, { w: 700, c: C.MINT, a: endA.a, max: 490 });
        }
        if (phase === 'pick') cards.forEach(function (k, i) { E.zone(k.x - 4, k.y - k.lift - 12, 100 * k.sc + 8, 146 * k.sc + 24, function () { pick(i); }); });
      },
      next: function () {
        if (phase !== 'pick') return null;
        if (chosen.length === 2) return { x: TW / 2 + 150, y: 520, fn: go };
        var want = plan(bend, codes(anchors)).keep.filter(function (i) { return chosen.indexOf(i) < 0; })[0];
        var k = cards[want];
        return { x: k.x + 58 * k.sc, y: k.y + 112 * k.sc, fn: function () { pick(want); } };
      },
      qa: function () { return { phase: phase, bend: bend, hp: hp, chosen: chosen.slice(), best: E.best().thrust }; }
    };
  }
});
