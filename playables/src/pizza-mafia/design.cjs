#!/usr/bin/env node
/* Sucht Startstellungen für die drei Anzeigen (Zufallspartien ohne Coup, dann Bedingungen prüfen).
     node playables/src/pizza-mafia/design.cjs coup|puzzle|boss [Versuche] [Seed]
   Die gewählten Stellungen stehen fest in template.html (SCENES); test.cjs prüft sie. */
'use strict';
const QE = require('./engine.js');
const [what = 'coup', N = '20000', SEED = '1'] = process.argv.slice(2);
const rnd = QE.rng(+SEED);
const pick = (a) => a[Math.floor(rnd() * a.length)];

function randomPosition(cols, rows, plies, maxH) {
  const st = QE.create({ cols, rows });
  for (let k = 0; k < plies; k++) {
    const ok = QE.legalMoves(st, false).filter((m) => m.t === 'd' && QE.height(st, m.c) < maxH && !QE.preview(st, m).events.some((e) => e.e === 'coup'));
    if (!ok.length) return null;
    // leichte Vorliebe für niedrige Spalten: wirkt natürlicher
    ok.sort((a, b) => QE.height(st, a.c) - QE.height(st, b.c));
    QE.apply(st, rnd() < 0.55 ? ok[Math.floor(rnd() * Math.min(3, ok.length))] : pick(ok));
  }
  return st;
}
function show(st) {
  const rowsOut = [];
  for (let r = st.rows - 1; r >= 0; r--) {
    let s = '';
    for (let c = 0; c < st.cols; c++) { const i = c * st.rows + r, o = st.owner[i], k = st.kind[i]; s += o === 0 ? '.' : (k === 3 ? 'Cc' : k === 4 ? 'Gg' : 'so')[o - 1]; }
    rowsOut.push(s);
  }
  return rowsOut;
}
function evalCols(st, s) {
  const out = [];
  for (let c = 0; c < st.cols; c++) {
    if (QE.isFull(st, c)) { out.push(null); continue; }
    const pv = QE.preview(st, { t: 'd', c, s: s || 0 });
    const coups = pv.events.filter((e) => e.e === 'coup');
    out.push({ c, me: pv.points[0], opp: pv.points[1], stages: Math.max(0, ...coups.filter((e) => e.p === 0).map((e) => e.stage)),
      lines: Math.max(0, ...coups.filter((e) => e.p === 0).map((e) => e.lines)), chili: pv.events.some((e) => e.e === 'remove' && e.chilis.length),
      gold: pv.events.some((e) => e.e === 'remove' && e.golds.length), state: pv.state });
  }
  return out;
}
function oppThreat(st) { // höchster Sofort-Coup des Gegners, wenn er am Zug wäre
  const s2 = QE.clone(st); s2.toMove = 1; let best = 0;
  for (const m of QE.legalMoves(s2, false)) best = Math.max(best, QE.preview(s2, m).points[1]);
  return best;
}
const found = [];
if (what === 'coup') {
  for (let t = 0; t < +N; t++) {
    const st = randomPosition(7, 6, 2 * (6 + Math.floor(rnd() * 3)), 4); if (!st) continue;
    const cols = evalCols(st).filter(Boolean), scoring = cols.filter((x) => x.me > 0);
    if (scoring.length !== 1) continue;
    const x = scoring[0];
    if (x.me !== 12 || x.stages !== 2 || x.opp !== 0 || x.c < 2 || x.c > 4) continue;
    if (oppThreat(st) > 0 || oppThreat(x.state) > 0) continue;
    found.push({ board: show(st), col: x.c });
  }
} else if (what === 'puzzle') {
  for (let t = 0; t < +N; t++) {
    const st = randomPosition(7, 6, 2 * (7 + Math.floor(rnd() * 5)), 5); if (!st) continue;
    // Spezialsteine einstreuen
    const filled = []; for (let i = 0; i < st.n; i++) if (st.owner[i]) filled.push(i);
    const nG = Math.floor(rnd() * 3), nC = Math.floor(rnd() * 3);
    for (let k = 0; k < nG; k++) st.kind[pick(filled)] = QE.K_GOLD;
    for (let k = 0; k < nC; k++) st.kind[pick(filled)] = QE.K_CHILI;
    const cols = evalCols(st).filter(Boolean).sort((a, b) => b.me - a.me);
    if (cols.length < 5 || cols[0].me < 14) continue;
    if (cols[1].me > cols[0].me * 0.55 || cols[1].me === 0) continue;
    found.push({ board: show(st), col: cols[0].c, pts: cols[0].me, second: cols[1].me, stages: cols[0].stages, lines: cols[0].lines,
      chili: cols[0].chili, gold: cols[0].gold, opp: cols[0].opp, g: nG, c: nC });
  }
  found.sort((a, b) => a.pts - b.pts);
} else if (what === 'boss') {
  const honor = [[4, 0], [1, 2], [7, 2]];
  for (let t = 0; t < +N; t++) {
    const p0 = randomPosition(9, 5, 2 * (6 + Math.floor(rnd() * 3)), 3); if (!p0) continue;
    const st = QE.create({ cols: 9, rows: 5, honor, boss: 'donna', board: show(p0) });
    const cols = evalCols(st).filter(Boolean), best = Math.max(...cols.map((x) => x.me));
    if (best !== 4) continue;
    if (cols.filter((x) => x.me > 0).length < 3) continue;
    if (oppThreat(st) > 0) continue;
    found.push({ board: show(st), best, cols: cols.filter((x) => x.me > 0).map((x) => x.c + ':' + x.me).join(' ') });
  }
}
console.log(found.length, 'gefunden');
for (const f of found) console.log(JSON.stringify(f));
