#!/usr/bin/env node
/* Selbstspiel zum Einstellen: Spieler-Modelle gegen den Anzeigen-Gegner.
     node playables/src/pizza-mafia/sim.cjs [Partien] ['{"depth":1,...}' Boss-Profil zum Ausprobieren]
   tipp = folgt immer dem Tipp der Anzeige, locker = nimmt Coups meist mit, sonst schwacher Suchzug. */
'use strict';
const QE = require('./engine.js');
const SC = require('./scenes.js');
const N = +(process.argv[2] || 300), bossAi = process.argv[3] ? JSON.parse(process.argv[3]) : SC.boss.ai;

function tipp(st, rnd) {
  let best = null, bp = 0;
  for (const m of QE.legalMoves(st, false)) { if (m.t !== 'd') continue; const p = QE.preview(st, m).points; if (p[0] - p[1] > bp) { bp = p[0] - p[1]; best = m; } }
  return best || QE.choose(st, { depth: 2, temp: 0.01, margin: 0, w3: 5, w2: 2, d3: 6, center: 1 }, rnd, false);
}
function locker(st, rnd) {
  let best = 0, bm = [];
  for (const m of QE.legalMoves(st, true)) { if (m.t !== 'd') continue; const p = QE.preview(st, m).points[0]; if (p > best) { best = p; bm = [m]; } else if (p === best && p > 0) bm.push(m); }
  if (best > 0 && rnd() < 0.6) return bm[Math.floor(rnd() * bm.length)];
  return QE.choose(st, { depth: 1, temp: 3, margin: 15, d3: 1.5, blind_diag: 0.4 }, rnd, false);
}
function run(label, opts, ai, player, first) {
  let w = 0, plies = 0;
  for (let k = 0; k < N; k++) {
    const rnd = QE.rng(1000 + k), st = QE.create(opts); let p = 0;
    if (first != null) { QE.apply(st, { t: 'd', c: first, s: 0 }); p++; }
    while (st.winner < 0 && p < 120) { QE.apply(st, st.toMove === 0 ? player(st, rnd) : QE.choose(st, ai, rnd, false)); p++; }
    if (st.winner === 0) w++; plies += p;
  }
  console.log(label.padEnd(38), 'Sieg', (100 * w / N).toFixed(0) + '%', 'Ø Halbzüge', (plies / N).toFixed(1));
  return w / N;
}
for (const [name, pl] of [['tipp', tipp], ['locker', locker]]) {
  run('coup ' + name, SC.coup.opts, SC.coup.ai, pl, SC.coup.hintCol);
  for (const relic of (process.env.RELICS ? process.env.RELICS.split(',') : SC.boss.relics)) run('boss ' + relic + ' ' + name, Object.assign({}, SC.boss.opts, { relics0: [relic], relics1: [relic] }), bossAi, pl);
}
if (typeof module !== 'undefined') module.exports = { run, tipp, locker };
