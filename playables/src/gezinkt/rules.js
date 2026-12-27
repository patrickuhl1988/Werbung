/* Blattwertung und feste Kartenfolgen der Gezinkt-Anzeigen. Läuft im Browser und in Node (test.cjs).
   Rangfolge wie im Spiel (HAND_1 … HAND_10, ohne „Kurze Straße“, die gibt es dort nur mit einem Trick). */
var GZ_RULES = (function () {
  'use strict';
  var RANKS = '23456789TJQKA';
  function rank(card) { return RANKS.indexOf(card[0]) + 2; }
  /* Wert von genau fünf Karten: [Art 0–8, Vergleichswerte …] */
  function five(cards) {
    var rs = cards.map(rank).sort(function (a, b) { return b - a; }), n = {}, i;
    rs.forEach(function (r) { n[r] = (n[r] || 0) + 1; });
    var groups = Object.keys(n).map(Number).sort(function (a, b) { return n[b] - n[a] || b - a; });
    var flush = cards.every(function (c) { return c[1] === cards[0][1]; }), top = 0;
    if (groups.length === 5) {
      if (rs[0] - rs[4] === 4) top = rs[0];
      else if (rs[0] === 14 && rs[1] === 5) top = 5;
    }
    var type = 0;
    if (top && flush) type = 8;
    else if (n[groups[0]] === 4) type = 7;
    else if (n[groups[0]] === 3 && groups.length === 2) type = 6;
    else if (flush) type = 5;
    else if (top) type = 4;
    else if (n[groups[0]] === 3) type = 3;
    else if (n[groups[0]] === 2 && groups.length === 3) type = 2;
    else if (n[groups[0]] === 2) type = 1;
    var out = [type].concat(top ? [top] : groups);
    for (i = out.length; i < 6; i++) out.push(0);
    return out;
  }
  function compare(a, b) { for (var i = 0; i < 6; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; }
  /* Bestes Blatt aus fünf bis sieben Karten; used = die fünf Karten daraus. */
  function best(cards) {
    var top = null;
    (function pick(from, set) {
      if (set.length === 5) { var v = five(set); if (!top || compare(v, top.value) > 0) top = { value: v, type: v[0], used: set.slice() }; return; }
      for (var i = from; i <= cards.length - (5 - set.length); i++) pick(i + 1, set.concat(cards[i]));
    })(0, []);
    return top;
  }

  /* „Ass im Ärmel“: right = Handkarte, die gegen die Ärmelkarte getauscht werden muss. */
  var SLEEVE = [
    { mine: ['Kd', '7c'], board: ['Ks', 'Ad', '4h', 'Tc', '2s'], foe: ['Td', '4s'], sleeve: 'As', right: 1, stake: 3 },
    { mine: ['Jd', 'Kh'], board: ['2h', '9h', 'Js', '5h', 'Qc'], foe: ['Qs', 'Jc'], sleeve: '8h', right: 0, stake: 4 },
    { mine: ['Ts', '9h'], board: ['7s', '8s', '9s', '9d', 'Kc'], foe: ['Kh', 'Kd'], sleeve: 'Js', right: 1, stake: 5, allin: true }
  ];
  /* „Gezinkte Karten“: call = Mitgehen ist richtig. peek = Karte, die der Ring zeigt. */
  var READ = [
    { mine: ['Ts', 'Th'], board: ['Td', '6c', '2h', '4s', 'Kh'], foe: ['Ks', 'Qd'], peek: 1, call: true, stake: 2 },
    { mine: ['8d', '5c'], board: ['8s', 'Jc', '3d', 'Qh', '2c'], foe: ['Ac', '7h'], peek: 1, call: true, stake: 3, tell: true },
    { mine: ['Jd', 'Jc'], board: ['Js', 'Qh', 'Th', '3h', '2d'], foe: ['Ah', '8h'], peek: 1, call: false, stake: 4 },
    { mine: ['Jd', 'Tc'], board: ['Ah', 'Kc', '7d', '8s', '9h'], foe: ['As', 'Kd'], peek: -1, call: true, stake: 4, allin: true }
  ];
  return { rank: rank, five: five, compare: compare, best: best, SLEEVE: SLEEVE, READ: READ };
})();
if (typeof module !== 'undefined') module.exports = GZ_RULES;
