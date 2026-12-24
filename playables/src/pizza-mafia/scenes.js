/* Feste Startstellungen und Gegnerprofile der drei Anzeigen (gefunden mit design.cjs, geprüft in test.cjs). */
var PM_SCENES = {
  /* Die Küche, Luigi (KI-Profil des Spiels). Spalte 5 kassiert eine Schräge, die nachrutschenden Steine eine zweite Reihe: Kette ×2, +12. */
  coup: {
    opts: { cols: 7, rows: 6, target: 16, stones: 9, board: ['..o....', 'osssoos', 'sossoos', 'ossooso'] },
    hintCol: 4,
    ai: { depth: 1, temp: 6, margin: 40, w3: 4, w2: 1, d3: 2, center: 1, blind_diag: 0.6, greed: 1, chain: 0 }
  },
  /* Tagescoup: drei Stellungen, je ein Stein. best = Spalte (0-basiert), goal = Punkte dieses Wurfs. */
  puzzles: [
    { board: ['..ss.s.', '.sososo', 'soosooo'], best: 3, goal: 14 },
    { board: ['.s.o...', 'osGG.s.', 'ooso.oo', 'soCCoos'], best: 0, goal: 20 },
    { board: ['s...o..', 'oossG.o', 'gsososo', 'ssosoos'], best: 3, goal: 36 }
  ],
  /* Die Villa (9 × 5, drei Ehrenplätze), Donna Quattro Stagioni: 5 Punkte Vorsprung, kopiert das Relikt, nie zweimal dieselbe Spalte. */
  boss: {
    opts: { cols: 9, rows: 5, target: 16, stones: 11, boss: 'donna', honor: [[4, 0], [1, 2], [7, 2]], specials0: [3, 4],
      board: ['..s....s.', 'o.sss.oso', 'oosossooo'] },
    relics: ['eroeffnungsangebot', 'kettenraucher', 'schiefer_turm'],
    ai: { depth: 1, temp: 5, margin: 40, w3: 4, w2: 1.5, d3: 2.5, center: 1.2, blind_diag: 0.4, greed: 1, chain: 1 }
  }
};
if (typeof module !== 'undefined') module.exports = PM_SCENES;
