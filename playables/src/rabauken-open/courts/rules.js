// Platzregeln wie in MatchSim.surface_at. Nur der erste Aufsprung darf die Rollen auslösen.
const fair = V.key === 'kirmes', mill = V.key === 'saegewerk', duel = V.key === 'feuerwehr';
const lanes = [-2.78, 0, 2.78];
function surface(b, serve) {
  const x = Math.abs(b.x), y = Math.abs(b.y), k = DATA.K;
  if (x > k.HALF_W + k.LINE_TOL || y > k.HALF_L + k.LINE_TOL) return '';
  if (fair) return 'mat';
  if (y <= k.SERVICE || (serve && !b.bounced)) return '';
  if (duel && y <= k.WATER_END) return 'water';
  if (mill && !b.bounced && x >= k.HALF_W - k.ROLLER_WIDTH) return 'rollers';
  return '';
}

function onTarget(s) {
  const b = s.ball;
  if (mill) return b.surface === 'rollers' && Math.sign(b.x) === s.lane;
  return Math.hypot(b.x - s.lane, b.y + 7.6) < 1.12;
}

function startRound(run) {
  const s = createSim({
    mode: duel ? 'match' : 'drill', court: V.key, player: V.player, opp: V.opp,
    seed: V.seed + run * 7919, goal: V.goal, balls: V.balls, surface, onTarget,
    server: 1, startPoints: [1,1], diff: 0.39, noAiSpecial: true, safeServe: true,
    serveDelay: 0.45, feedGap: 0.86, firstFeed: 0.26, feedSpeed: 14.8,
    humanErr: duel ? 0.26 : 0, autoSpeed: 1.16, humanWindow: 0.48,
  });
  s.lane = fair ? -2.78 : 1;
  s.chain = 0;
  s.best = 0;
  s.wetHits = 0;
  return s;
}

function nextLane(s) {
  if (s.balls_left === V.balls - 1) return;
  if (fair) {
    const choices = lanes.filter(x => x !== s.lane);
    s.lane = choices[Math.floor(s.rng.f() * choices.length)];
  } else s.lane *= -1;
}

function aimX(s, seconds) {
  // An den Umkehrpunkten bleibt der Zeiger länger auf den schmalen Außenbahnen.
  return Math.sin(seconds * (2.65 + s.score * 0.54)) * 3.64;
}
function drillShot(x) { return { kind:'drive', x, y:mill ? -8.85 : -7.6 }; }
function openSide(s) { return s.players[1].x >= 0 ? -1 : 1; }
function waterShot(dir) { return { kind:'drive', x:dir * 2.9, y:-7.48 }; }

function handleCourt(s, e) {
  if (e.type === 'feed') nextLane(s);
  if (e.type === 'result') {
    s.chain = e.success ? s.chain + 1 : 0;
    s.best = Math.max(s.chain, s.best);
  }
  if (duel && e.type === 'bounce' && e.first && e.surface === 'water' && s.last_hitter === 0) {
    s.wetHits++;
    // Wer das Wasser trifft, lädt Junas Eilzustellung für den nächsten Schlag auf.
    if (!s.players[0].armed && s.ball.special !== 'express') {
      s.players[0].meter = 1;
      s.armSpecial(0);
    }
  }
}
