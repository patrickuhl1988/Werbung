/* ===== Ablauf der Anzeige: Eingabe, Zeitlupe, Vorführ-Hand, Anzeige, Endkarte, Brücke ===== */
const $ = (id) => document.getElementById(id);
const QS = new URLSearchParams(location.search);
const LANG = ((QS.get('lang') || navigator.language || 'en').slice(0, 2).toLowerCase() === 'de') ? 'de' : 'en';
document.documentElement.lang = LANG;
const STORE = 'https://play.google.com/store/apps/details?id=de.lumenfall.app';
const POINT_NAMES = ['0', '15', '30', '40'];
const UI = { INK: '#142956', SUN: '#ffda3b', CORAL: '#ff6757', MINT: '#38d7ac', BLUE: '#2668ee', PALE: '#eaf2ff', MUTED: '#536988' };

const I18N = {
  de: {
    name: 'Rabauken Open', ad: 'Spielbare Anzeige · JOCULUS', cta: 'Jetzt spielen', replay: 'Nochmal',
    soundOn: 'Ton an', soundOff: 'Ton aus',
    swipe: 'Tippen oder wischen!', swipeCans: 'Turm antippen oder wischen!', locked: 'Ziel gewählt!', star: 'Stern tippen = Spezialschlag!', starNow: 'Jetzt wischen!',
    perfect: 'Perfekt!', late: 'Spät', early: 'Früh', out: 'Aus!', net: 'Netz!', ace: 'Ass!', fault: 'Fehler!',
    dfault: 'Doppelfehler', serve2: '2. Aufschlag', pointFor: (n) => 'Punkt für ' + n, gameFor: (n) => 'Spiel für ' + n,
    deciding: 'Entscheidungspunkt', matchball: 'Matchball!', vs: 'VS', oof: 'Uff!',
    pick: 'Wähle deinen Rabauken!', cansTitle: 'Dosen abräumen', cansGoal: 'Räum alle 6 Türme ab!', cansAll: 'Alle Dosen!',
    balls: (n) => (n === 1 ? '1 Ball' : n + ' Bälle'), towers: (n) => n + ' / 6',
    chips: ['5 Rabauken', '5 Plätze', '3 Pokale'],
    end: {
      match: { win: ['Sieg!', 'Hol dir jetzt den Dorfpokal!'], lose: ['Knapp verloren!', 'Revanche? Spiel das ganze Turnier!'] },
      dosen: { win: ['Alle Dosen!', 'Schaffst du den Rekord im Spiel?'], lose: (n) => [n + ' von 6 Türmen', 'Da geht mehr! Hol dir alle im Spiel.'] },
      spezial: { win: (s) => ['Sieg!', s + ' sitzt. Fünf Rabauken warten auf dich!'], lose: ['Oma Hilde gewinnt!', 'Revanche gefällig?'] },
    },
  },
  en: {
    name: 'Rabauken Open', ad: 'Playable ad · JOCULUS', cta: 'Play now', replay: 'Play again',
    soundOn: 'Sound on', soundOff: 'Sound off',
    swipe: 'Tap or swipe!', swipeCans: 'Tap a tower or swipe!', locked: 'Target locked!', star: 'Tap the star = special shot!', starNow: 'Swipe now!',
    perfect: 'Perfect!', late: 'Late', early: 'Early', out: 'Out!', net: 'Net!', ace: 'Ace!', fault: 'Fault!',
    dfault: 'Double fault', serve2: '2nd serve', pointFor: (n) => 'Point for ' + n, gameFor: (n) => 'Game to ' + n,
    deciding: 'Deciding point', matchball: 'Match point!', vs: 'VS', oof: 'Oof!',
    pick: 'Pick your rascal!', cansTitle: 'Can Crash', cansGoal: 'Knock down all 6 towers!', cansAll: 'All cans!',
    balls: (n) => (n === 1 ? '1 ball' : n + ' balls'), towers: (n) => n + ' / 6',
    chips: ['5 rascals', '5 courts', '3 cups'],
    end: {
      match: { win: ['You win!', 'Now go for the Village Cup!'], lose: ['So close!', 'Rematch? Play the whole tournament!'] },
      dosen: { win: ['All cans!', 'Can you beat the record in the game?'], lose: (n) => [n + ' of 6 towers', 'You can do better! Get them all in the game.'] },
      spezial: { win: (s) => ['You win!', s + ' nailed it. Five rascals are waiting!'], lose: ['Granny Hilde wins!', 'Fancy a rematch?'] },
    },
  },
};
const T = I18N[LANG];
const loc = (o, key) => o[key + '_' + LANG];

// ---------------------------------------------------------------- Bilder
const IMG = {};
let imgPending = 0;
for (const key in ASSETS.img) { const im = new Image(); imgPending++; im.onload = im.onerror = () => { imgPending--; }; im.src = ASSETS.img[key]; IMG[key] = im; }

// ---------------------------------------------------------------- Zustand
const cv = $('cv');
g = cv.getContext('2d');
let W = 360, H = 640, DPR = 1, hs = 1;
const G = {
  state: 'boot', sim: null, view: null, ts: 1, acc: 0, auto: QS.get('auto') === '1', idle: 0, paused: false,
  taughtSwipe: false, taughtStar: false, freeze: false, freezeT: 0, freezeSerial: -1, starSerial: -1,
  focus: { active: false, serial: -1, t: 0 }, hitstop: 0, shake: 0, punch: 0, flash: 0, toast: null, combo: 0,
  confetti: [], uiT: 0, introT: 0, endT: -1, cleared: false, won: false, runs: 0, playerId: VARIANT.sim.player,
  prevMeter: 0, ghostShot: null, touch: null, cheerT: 0, userEver: false, shown: false, hintText: '', hintT: 0,
};

function resize() {
  const st = $('stage');
  W = Math.max(120, st.clientWidth); H = Math.max(120, st.clientHeight);
  DPR = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1400000 / (W * H)));
  G.touch = null;
  if (G.view) G.view.aim_line = G.pending?.shot;
  lastPaint = -Infinity;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  hs = clamp(Math.min(W / 400, H / 520), 0.62, 1.25);
  Proj.fit(W, H);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));

function newGame() {
  G.runs++;
  const cfg = Object.assign({}, VARIANT.sim, { player: G.playerId, seed: VARIANT.seed + (G.runs - 1) * 7919 });
  G.sim = createSim(cfg);
  G.view = createView(G.sim);
  G.view.backdrop = IMG.backdrop;
  G.ts = 1; G.acc = 0; G.freeze = false; G.freezeSerial = -1; G.starSerial = -1; G.focus = { active: false, serial: -1, t: 0 };
  G.hitstop = 0; G.toast = null; G.combo = 0; G.endT = -1; G.won = false; G.prevMeter = G.sim.players[0].meter; G.ghostShot = null;
  G.state = 'intro'; G.introT = G.runs === 1 ? VARIANT.intro : 0.42;
  G.touch = G.pending = null; G.confetti.length = 0;
  $('end').classList.add('hidden');
}

// ---------------------------------------------------------------- Brücke zum Werbemodul
function post(msg) {
  try {
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); return true; }
    if (parent !== window) { parent.postMessage(msg, '*'); return true; }
  } catch (e) {}
  return false;
}
function onHostMessage(ev) {
  if (ev.source && ev.source !== parent) return;
  let m = ev.data;
  try { if (typeof m === 'string') m = JSON.parse(m); } catch (e) { return; }
  if (!m || typeof m !== 'object') return;
  if (m.type === 'wm:mute') { wmTold = true; Snd.setOn(!m.muted); if (!m.muted && !G.paused) Snd.unlock(); drawSound(); }
  if (m.type === 'wm:pause') setPaused(true);
  if (m.type === 'wm:resume') setPaused(false);
}
window.addEventListener('message', onHostMessage);
document.addEventListener('message', onHostMessage);
function openStore() {
  if (post({ type: 'wm:cta', url: STORE })) return;
  const w = window;
  if (w.mraid && w.mraid.open) { w.mraid.open(STORE); return; }
  if (w.FbPlayableAd && w.FbPlayableAd.onCTAClick) { w.FbPlayableAd.onCTAClick(); return; }
  if (w.dapi && w.dapi.openStoreUrl) { w.dapi.openStoreUrl(); return; }
  window.open(STORE, '_blank', 'noopener');
}
function setPaused(p) { G.paused = p; Snd.setPaused(p); cancelAim(); }
function cancelAim() {
  G.touch = G.pending = null;
  if (G.view) G.view.aim_line = null;
}
document.addEventListener('visibilitychange', cancelAim);
let readySent = false;
/* wm-autoplay: Ton startet in der App von selbst – sobald der Wirt wm:mute mit muted=false schickt, spätestens 0,5 s nach
   wm:ready, wenn er sich nicht meldet. Mit muted=true bleibt es still. Im Browser gilt weiter: erst nach der ersten Berührung. */
var wmTold = false;
function wmAuto() { if (window.WM_EMBED) setTimeout(function () { if (!wmTold && !G.paused) { Snd.unlock(); } }, 500); }
function sendReady() { if (!readySent) { readySent = true; post({ type: 'wm:ready', game: 'rabauken-open', variant: VARIANT.key }); wmAuto(); } }

// ---------------------------------------------------------------- Ton-Knopf
if (QS.get('muted') === '1') Snd.on = false;
function drawSound() {
  const b = $('sound');
  b.setAttribute('aria-pressed', String(Snd.on));
  b.setAttribute('aria-label', Snd.on ? T.soundOff : T.soundOn);
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M11 4 5 9H2v6h3l6 5Z" fill="#142956"/>' + (Snd.on ? '<path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>' : '<path d="m16 9 6 6m0-6-6 6"/>') + '</svg>';
}
$('sound').addEventListener('pointerdown', (e) => e.stopPropagation());
$('sound').onclick = (e) => { e.stopPropagation(); Snd.setOn(!Snd.on); drawSound(); if (Snd.on) { Snd.unlock(); Snd.play('ui_tap', 0.8); } };

// ---------------------------------------------------------------- Meldungen
function toast(text, dur, px) { G.toast = { text, dur: dur || 1.2, t: 0, px: px || 34 }; }
function confetti(n, fromY) {
  const cols = [UI.SUN, UI.CORAL, UI.MINT, UI.BLUE, '#ffffff', '#ff9ff3'];
  for (let i = 0; i < n; i++) {
    G.confetti.push({ x: Math.random() * W, y: (fromY == null ? -20 : fromY) - Math.random() * H * 0.3, vx: (Math.random() - 0.5) * 160, vy: 120 + Math.random() * 260, rot: Math.random() * 6.3, vr: (Math.random() - 0.5) * 12, c: cols[i % cols.length], s: (5 + Math.random() * 6) * hs, life: 2.4 + Math.random() * 1.4 });
  }
}

function onEvent(e) {
  const sim = G.sim, view = G.view, me = sim.players[0];
  switch (e.type) {
    case 'serve_ready': if (e.no === 2) toast(T.serve2, 0.9, 28); G.combo = 0; break;
    case 'toss': case 'feed': Snd.play('toss', 0.8); break;
    case 'hit': {
      const pos = [e.x, e.y, e.z];
      if (e.special !== '') {
        Snd.play('special_fire', 1); Snd.play('smash', 0.9);
        const who = sim.players[e.side];
        view.addText(pos, loc(who.ch, 'special') + '!', '#ff9ff3', 30);
        G.hitstop = 0.11; G.shake = 14; G.punch = 1; G.flash = 0.55;
      }
      if (e.kind === 'serve') Snd.play('serve');
      else if (e.kind === 'smash') { Snd.play('smash'); G.shake = Math.max(G.shake, 7); G.hitstop = Math.max(G.hitstop, 0.05); }
      else if (e.kind === 'drop') Snd.play('hit_slice');
      else if (e.kind === 'lob') Snd.play('hit_soft');
      else Snd.play(e.speed > 19 ? 'hit_hard' : 'hit_soft');
      if (e.side === 0) {
        if (e.q === PERFECT) {
          Snd.play('perfect', 0.7); Snd.ding(Math.min(G.combo, 8), 0.7);
          view.addText(pos, G.combo ? T.perfect + ' ×' + (G.combo + 1) : T.perfect, UI.SUN, 28);
          G.combo++; G.shake = Math.max(G.shake, 3.5); G.punch = Math.max(G.punch, 0.45);
        } else if (e.q === WEAK) { view.addText(pos, T.late, '#ffb3a7', 22); G.combo = 0; }
        else if (e.kind !== 'serve') { view.addText(pos, T.early, '#ffffff', 20); G.combo = 0; }
      }
      break;
    }
    case 'bounce': Snd.play('bounce', 0.8); break;
    case 'net': Snd.play('net'); break;
    case 'whiff': Snd.play('whoosh'); if (e.side === 0) G.combo = 0; break;
    case 'fault': Snd.play('out'); toast(T.fault, 0.9); break;
    case 'armed':
      Snd.play('special_ready'); Snd.riser(0.5, 0.8);
      if (e.side === 0) toast(loc(me.ch, 'special') + '!', 0.9, 30);
      break;
    case 'pushed': {
      const p = sim.players[e.side];
      Snd.play('hit_hard', 1, 0.02, 0.7); G.shake = Math.max(G.shake, 12);
      view.addText([p.x, p.y, 2.2], T.oof, '#ffffff', 26);
      break;
    }
    case 'can':
      Snd.play('can', 1); Snd.ding(Math.min(6 - e.left, 8), 0.9);
      view.addText([e.x, e.y, 1.0], '+1', UI.SUN, 32);
      G.shake = Math.max(G.shake, 6); G.hitstop = Math.max(G.hitstop, 0.05); G.punch = Math.max(G.punch, 0.6);
      if (e.left === 0) { toast(T.cansAll, 1.6, 40); Snd.play('cheer', 0.8); confetti(70); }
      else if (e.left === 1) Snd.play('cheer', 0.35);
      break;
    case 'point': pointEvent(e); break;
    case 'match_over': finish(sim.mode === 'cans' ? sim.cans.every((c) => c.down) : e.winner === 0); break;
  }
  if (me.meter >= 1 && G.prevMeter < 1 && !me.armed) Snd.play('special_ready', 0.6);
  G.prevMeter = me.meter;
}

function pointEvent(e) {
  const sim = G.sim, winner = e.winner;
  let text = '';
  if (e.reason === 'out') { text = T.out; Snd.play('out', 0.7); }
  else if (e.reason === 'net') text = T.net;
  else if (e.reason === 'ace') text = T.ace;
  else if (e.reason === 'double_fault') text = T.dfault;
  const who = sim.players[winner].ch.name;
  let summary = T.pointFor(who);
  if (e.game) summary = T.gameFor(who);
  else if (sim.points[0] === 3 && sim.points[1] === 3) summary = T.deciding;
  else if (sim.points[0] === 3) summary = T.matchball;
  text = text ? text + '\n' + summary : summary;
  Snd.play(winner === 0 ? 'point_win' : 'point_lose');
  Snd.play(winner === 0 ? 'cheer' : 'aww', 0.6);
  if (winner === 0) confetti(e.game ? 0 : 26);
  toast(text, 1.5, 34);
  G.combo = 0;
}

function finish(won) {
  if (G.state === 'over') return;
  G.state = 'over'; G.won = won; G.freeze = false; G.focus.active = false; cancelAim();
  Snd.play(won ? 'win' : 'lose');
  if (won) {
    confetti(130); Snd.play('cheer', 0.8, 0.04, 1, 0.25);
    if (!G.cleared) { G.cleared = true; post({ type: 'wm:cleared', game: 'rabauken-open', variant: VARIANT.key, level: 1, moves: G.sim.stats.hits }); }
  }
  G.endT = won ? 1.5 : 1.1;
  Music.fade(0.3, 1.2);
}

function showEnd() {
  const sim = G.sim, E = T.end[VARIANT.key];
  let pair;
  if (G.won) pair = typeof E.win === 'function' ? E.win(loc(sim.players[0].ch, 'special')) : E.win;
  else pair = typeof E.lose === 'function' ? E.lose(sim.cans.filter((c) => c.down).length) : E.lose;
  $('endTitle').textContent = pair[0];
  $('endSub').textContent = pair[1];
  $('end').classList.toggle('lost', !G.won);
  $('end').classList.remove('hidden');
}

// ---------------------------------------------------------------- Eingabe
/** Wisch → Schlag, wie im Spiel: Die Richtung zeigt, wohin der Ball fliegt, die Länge, wie tief. */
function swipeShot(vec, path) {
  const sim = G.sim, p = sim.players[0];
  const length = Math.hypot(vec[0], vec[1]) / Proj.k;
  let kind = 'drive';
  let depth = lerp(6.5, 10.6, clamp((length - 75) / 170, 0, 1));
  let dx = vec[0], dy = vec[1];
  if (sim.mode !== 'cans') {
    if (vec[1] > 0 && Math.abs(vec[1]) > Math.abs(vec[0]) * 0.6) { kind = 'lob'; depth = 10; dy = -Math.abs(vec[1]); }
    else if (length < 55) { kind = 'drop'; depth = 2.4; }
    else if (curvature(path) > 0.17) kind = 'topspin';
  } else dy = -Math.abs(dy);
  dy = Math.min(dy, -8);
  const from = Proj.point(p.x, p.y, 1.0);
  const xAt = (d) => { const k = (Proj.ground(0, -d)[1] - from[1]) / dy; return Proj.courtX(from[0] + dx * k, -d); };
  if (sim.mode === 'cans') {
    // Kurzfassung: Der Schlag rastet auf den Dosenturm ein, auf den der Wisch zeigt.
    const wantFar = length > 130;
    let best = null, cost = 1e9;
    for (const c of sim.cans) {
      if (c.down) continue;
      const k = Math.abs(xAt(-c.y) - c.x) + ((c.y < -6) === wantFar ? 0 : 1.3);
      if (k < cost) { cost = k; best = c; }
    }
    // Zeigt der Wisch deutlich an allen Türmen vorbei, fliegt der Ball auch dorthin.
    if (best && cost <= 1.9) return { kind: 'drive', x: best.x, y: best.y };
    depth = wantFar ? 9.2 : 4.4;
  }
  const x = clamp(xAt(depth), -DATA.K.HALF_W + 0.7, DATA.K.HALF_W - 0.7);
  return { kind, x, y: -depth };
}
/** Wie stark ist der Wisch gebogen? 0 = gerade. */
function curvature(path) {
  if (!path || path.length < 4) return 0;
  const a = path[0], b = path[path.length - 1];
  const abx = b[0] - a[0], aby = b[1] - a[1], l = Math.hypot(abx, aby);
  if (l < 1) return 0;
  const nx = -aby / l, ny = abx / l;
  let m = 0;
  for (const pt of path) m = Math.max(m, Math.abs((pt[0] - a[0]) * nx + (pt[1] - a[1]) * ny));
  return m / l;
}

function trySwing(shot) {
  const sim = G.sim;
  if (G.state !== 'play' || sim.phase !== RALLY) return false;
  if (!sim.ball_live || sim.last_hitter !== 1 || G.paused) return false;
  // Frühe Eingaben gehören genau zu diesem Ball. Bis zum Kontakt darf man neu zielen.
  if (!sim.canHit(sim.players[0])) {
    G.pending = { shot, serial: sim.hit_serial };
    G.view.aim_line = shot;
    return true;
  }
  G.pending = null;
  const ok = sim.requestSwing(0, shot.kind, shot.x, shot.y);
  if (ok) {
    if (G.freeze === 'swipe') G.freeze = false;
    G.taughtSwipe = true; G.focus.active = false; G.view.aim_line = null;
  }
  return ok;
}
function tryStar() {
  const sim = G.sim;
  if (G.state !== 'play' || !VARIANT.sim.special) return false;
  if (sim.armSpecial(0)) { G.taughtStar = true; if (G.freeze === 'star') G.freeze = false; return true; }
  return false;
}
const starPos = () => [W - 58 * hs, H - 66 * hs];

function userInput() {
  G.idle = 0; G.userEver = true;
  if (G.auto) { G.auto = false; G.ghostShot = null; if (G.freeze && ((G.freeze === 'swipe' && G.taughtSwipe) || (G.freeze === 'star' && G.taughtStar))) { G.freeze = false; } }
  Snd.unlock();
}
function ptr(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)]; }

cv.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary || e.button !== 0 || G.paused || G.touch) return;
  e.preventDefault();
  userInput();
  if (G.state === 'intro') { G.introT = 0; return; }
  if (G.state !== 'play') return;
  const pos = ptr(e);
  if (VARIANT.sim.special) {
    const sp = starPos();
    if (G.freeze === 'star' || Math.hypot(pos[0] - sp[0], pos[1] - sp[1]) < 50 * hs) { tryStar(); return; }
  }
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const now = performance.now() / 1000;
  G.touch = { id: e.pointerId, path: [pos], start: pos, last: pos, movedT: now, fired: false };
});
cv.addEventListener('pointermove', (e) => {
  const t = G.touch;
  if (!t || t.id !== e.pointerId) return;
  const pos = ptr(e);
  if (Math.hypot(pos[0] - t.last[0], pos[1] - t.last[1]) < 3) return;
  const now = performance.now() / 1000;
  t.last = pos; t.movedT = now; t.path.push(pos);
  if (t.path.length > 120) t.path.splice(1, 60);
  G.idle = 0;
  if (!t.fired && G.state === 'play' && G.sim.phase === RALLY) {
    const vec = [pos[0] - t.start[0], pos[1] - t.start[1]];
    G.view.aim_line = Math.hypot(vec[0], vec[1]) / Proj.k >= 22 ? swipeShot(vec, t.path) : null;
  }
});
function strokeOf(t) { return [t.last[0] - t.start[0], t.last[1] - t.start[1]]; }
function fireTouch(t, released) {
  if (t.fired) return;
  const vec = strokeOf(t);
  const len = Math.hypot(vec[0], vec[1]) / Proj.k;
  if (len >= 24) { t.fired = true; trySwing(swipeShot(vec, t.path)); }
  else if (released) {
    // Tippen genügt auch: gerader Schlag in die freie Ecke bzw. auf den angetippten Turm.
    t.fired = true;
    const sim = G.sim;
    if (sim.mode === 'cans') {
      let best = null, d = 1e9;
      for (const c of sim.cans) { if (c.down) continue; const s = Proj.point(c.x, c.y, 0.52); const k = Math.hypot(s[0] - t.last[0], s[1] - t.last[1]); if (k < d) { d = k; best = c; } }
      if (best) trySwing({ kind: 'drive', x: best.x, y: best.y });
    } else if (t.last[1] <= Proj.ground(0, 0)[1]) {
      // Ein Tipp ins gegnerische Feld bestimmt die Richtung, unten hilft die freie Ecke.
      trySwing({ kind: 'drive', x: clamp(Proj.courtX(t.last[0], -9), -3.2, 3.2), y: -9 });
    } else trySwing(botShot(sim));
  }
  G.view.aim_line = G.pending?.shot;
}
function endTouch(e) {
  const t = G.touch;
  if (!t || t.id !== e.pointerId) return;
  G.touch = null;
  t.last = ptr(e);
  if (G.state === 'play' && !G.paused) fireTouch(t, true);
  if (G.view) G.view.aim_line = G.pending?.shot;
}
cv.addEventListener('pointerup', endTouch);
cv.addEventListener('pointercancel', (e) => { if (G.touch && G.touch.id === e.pointerId) { G.touch = null; if (G.view) G.view.aim_line = G.pending?.shot; } });
cv.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------------------------------------------------------------- Figurenwahl (Variante Spezialschlag)
function buildPick() {
  const row = $('pickRow');
  row.innerHTML = '';
  $('pickTitle').textContent = T.pick;
  VARIANT.picks.forEach((id) => {
    const ch = DATA.CHARS[id];
    const b = document.createElement('button');
    b.className = 'pcard'; b.dataset.id = id;
    b.style.setProperty('--acc', '#' + ch.shirt);
    b.innerHTML = '<span class="pimg"><img alt="" src="' + ASSETS.img['card_' + id] + '"></span><b>' + ch.name + '</b><i>' + loc(ch, 'special') + '</i><small>' + loc(ch, 'info') + '</small>';
    b.addEventListener('click', () => { userInput(); choose(id); });
    row.appendChild(b);
  });
}
function choose(id) {
  if (G.state !== 'pick') return;
  G.playerId = id;
  Snd.play('ui_tap', 0.9); Snd.play('special_ready', 0.5);
  document.querySelectorAll('.pcard').forEach((c) => c.classList.toggle('picked', c.dataset.id === id));
  $('pickRow').classList.add('done');
  G.state = 'picked'; G.introT = 0.55;
}

// ---------------------------------------------------------------- Zeit
function afterStep() {
  const sim = G.sim;
  if (G.state !== 'play') return false;
  const hittable = botHittable(sim);
  if (G.pending) {
    if (!sim.ball_live || G.pending.serial !== sim.hit_serial) cancelAim();
    else if (hittable && trySwing(G.pending.shot)) return false;
  }
  if (VARIANT.sim.special && botWantsStar(sim) && !hittable && G.starSerial !== sim.hit_serial && (G.auto || !G.taughtStar)) {
    G.starSerial = sim.hit_serial; G.freeze = 'star'; G.freezeT = 0;
    return true;
  }
  if (hittable && G.freezeSerial !== sim.hit_serial) {
    if (G.auto || !G.taughtSwipe) { G.freezeSerial = sim.hit_serial; G.freeze = 'swipe'; G.freezeT = 0; G.ghostShot = botShot(sim); return true; }
    if (G.focus.serial !== sim.hit_serial) G.focus = { active: true, serial: sim.hit_serial, t: 0 };
  }
  return false;
}

function drain() {
  const sim = G.sim;
  if (!sim.events.length) return;
  const list = sim.events.slice();
  sim.events.length = 0;
  for (const e of list) { G.view.onEvent(e); onEvent(e); }
}

function update(dt) {
  G.uiT += dt;
  G.idle += dt;
  if (!G.auto && !G.touch && G.idle > (G.userEver ? 6.5 : 4.5) && (G.state === 'play' || G.state === 'pick')) G.auto = true;
  G.shake = Math.max(0, G.shake - dt * 42);
  G.punch = Math.max(0, G.punch - dt * 5);
  G.flash = Math.max(0, G.flash - dt * 3.2);
  if (G.toast) { G.toast.t += dt; if (G.toast.t >= G.toast.dur) G.toast = null; }
  for (const c of G.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 240 * dt; c.vx *= 1 - dt * 0.8; c.rot += c.vr * dt; c.life -= dt; }
  G.confetti = G.confetti.filter((c) => c.life > 0 && c.y < H + 40);

  const sim = G.sim;
  if (G.state === 'pick') { if (G.auto && G.idle > 5.2) choose(VARIANT.picks[VARIANT.autoPick || 0]); return; }
  if (G.state === 'picked') { G.introT -= dt; if (G.introT <= 0) { $('pick').classList.add('hidden'); newGame(); } return; }
  if (G.state === 'intro') { G.introT -= dt; if (G.introT <= 0) { G.state = 'play'; if (VARIANT.startToast) toast(T[VARIANT.startToast], 1.3, 30); } return; }

  if (G.state === 'over') {
    if (G.endT > 0) { G.endT -= dt; if (G.endT <= 0) showEnd(); }
    // Die Siegerfigur jubelt weiter.
    G.cheerT -= dt;
    if (G.cheerT <= 0 && sim.mode === 'match') { sim.players[G.won ? 0 : 1].cheer = 1.2; G.cheerT = 1.25; }
    else if (G.cheerT <= 0 && G.won) { sim.players[0].cheer = 1.2; G.cheerT = 1.25; }
  }

  // Eingefroren: Tutorial oder Vorführ-Hand
  if (G.freeze) {
    G.freezeT += dt;
    if (G.auto) {
      if (G.freeze === 'swipe' && G.freezeT >= (G.taughtSwipe ? 0.5 : 0.95)) { G.freeze = false; const s = G.ghostShot || botShot(sim); if (sim.requestSwing(0, s.kind, s.x, s.y)) G.taughtSwipe = true; }
      else if (G.freeze === 'star' && G.freezeT >= 0.9) { G.freeze = false; sim.armSpecial(0); G.taughtStar = true; }
    }
    return;
  }
  // Finger liegt nach dem Wisch still: Der Schlag zählt trotzdem (wie im Spiel).
  const t = G.touch;
  if (t && !t.fired && G.state === 'play' && performance.now() / 1000 - t.movedT >= 0.1) {
    const v = strokeOf(t);
    if (Math.hypot(v[0], v[1]) / Proj.k >= 34) fireTouch(t, false);
  }
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  // Zeitlupe, solange der Ball schlagbar ist: Das macht das Timing verzeihlich.
  let target = 1;
  if (G.focus.active && G.state === 'play') {
    G.focus.t += dt;
    if (!botHittable(sim) || G.focus.t > 1.3) G.focus.active = false; else target = VARIANT.focus;
  }
  G.ts += (target - G.ts) * Math.min(1, dt * (target < G.ts ? 26 : 9));
  G.acc += dt * G.ts;
  let n = 0;
  while (G.acc >= STEP && n < 6) {
    G.acc -= STEP; n++;
    sim.step(STEP); G.view.tick(STEP); drain();
    if (afterStep() || G.hitstop > 0) { G.acc = 0; break; }
  }
  if (n >= 6) G.acc = 0;
}

// ---------------------------------------------------------------- Zeichnen
const F = (px, wt) => (wt || 900) + ' ' + Math.round(px) + 'px RO,"Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif';
function panel(x, y, w, h, r, fill) {
  g.fillStyle = col(UI.INK, 0.22); rrect(x, y + 4 * hs, w, h, r); g.fill();
  g.fillStyle = fill || '#ffffff'; rrect(x, y, w, h, r); g.fill();
}
function face(id, cx, cy, r, flip, bg) {
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.closePath();
  g.fillStyle = bg; g.fill(); g.clip();
  const im = IMG['face_' + id];
  if (im && im.width) { g.translate(cx, cy); if (flip) g.scale(-1, 1); g.drawImage(im, -r, -r, r * 2, r * 2); }
  g.restore();
  g.strokeStyle = UI.INK; g.lineWidth = 2 * hs; g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.stroke();
}
function miniBall(x, y, r) { dCircle(x, y, r + 1.5 * hs, UI.INK); dCircle(x, y, r, BALL_COL); }

function drawBoard() {
  const sim = G.sim;
  const x = 10 * hs, y = 10 * hs;
  g.textBaseline = 'middle';
  if (sim.mode === 'cans') {
    const w = 214 * hs, h = 50 * hs;
    panel(x, y, w, h, 18 * hs);
    // kleine Dosen als Symbol
    const cx = x + 26 * hs, cy = y + h * 0.56;
    [[-9, 6, UI.CORAL], [9, 6, UI.SUN], [0, -9, UI.MINT]].forEach((c) => { dRect(cx + (c[0] - 8) * hs, cy + (c[1] - 8) * hs, 16 * hs, 15 * hs, UI.INK); dRect(cx + (c[0] - 6.5) * hs, cy + (c[1] - 6.5) * hs, 13 * hs, 12 * hs, c[2]); });
    g.font = F(22 * hs); g.textAlign = 'left'; g.fillStyle = UI.INK;
    g.fillText(T.towers(sim.cans.filter((c) => c.down).length), x + 50 * hs, y + h / 2 + 1);
    const label = T.balls(Math.max(sim.balls_left, 0));
    g.font = F(16 * hs);
    const pw = g.measureText(label).width + 22 * hs;
    g.fillStyle = UI.PALE; rrect(x + w - pw - 9 * hs, y + 10 * hs, pw, h - 20 * hs, 13 * hs); g.fill();
    g.fillStyle = UI.BLUE; g.textAlign = 'center'; g.fillText(label, x + w - pw / 2 - 9 * hs, y + h / 2 + 1);
    return;
  }
  const w = 198 * hs, h = 82 * hs, rowH = 34 * hs;
  panel(x, y, w, h, 20 * hs);
  for (let i = 0; i < 2; i++) {
    const side = 1 - i;
    const cy = y + 7 * hs + rowH * i + rowH / 2;
    face(sim.players[side].ch.id, x + 25 * hs, cy, 14.5 * hs, side === 1, side === 0 ? '#c8edff' : '#ffe6be');
    g.font = F(17 * hs); g.textAlign = 'left'; g.fillStyle = UI.INK;
    g.fillText(sim.players[side].ch.name, x + 46 * hs, cy + 1, 78 * hs);
    if (sim.server === side) miniBall(x + 136 * hs, cy, 5.5 * hs);
    g.fillStyle = UI.PALE; rrect(x + w - 52 * hs, cy - 13 * hs, 43 * hs, 26 * hs, 10 * hs); g.fill();
    g.font = F(19 * hs); g.textAlign = 'center'; g.fillStyle = UI.BLUE;
    g.fillText(POINT_NAMES[Math.min(sim.points[side], 3)], x + w - 30.5 * hs, cy + 1);
  }
}

function starShape(cx, cy, r, c) {
  g.fillStyle = c; g.beginPath();
  for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r; g.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr); }
  g.closePath(); g.fill();
}
function drawStar() {
  const p = G.sim.players[0];
  const [cx, cy] = starPos();
  const full = p.meter >= 1, ready = full && !p.armed;
  const sc = hs * (ready ? 1 + 0.07 * Math.sin(G.uiT * 8) : 1);
  if (ready) { const gl = g.createRadialGradient(cx, cy, 30 * sc, cx, cy, 74 * sc); gl.addColorStop(0, 'rgba(255,218,59,0.75)'); gl.addColorStop(1, 'rgba(255,218,59,0)'); dCircle(cx, cy, 74 * sc, gl); }
  dCircle(cx, cy + 4 * sc, 43 * sc, col(UI.INK, 0.2));
  dCircle(cx, cy, 44.5 * sc, UI.INK);
  dCircle(cx, cy, 42 * sc, '#ffffff');
  dCircle(cx, cy, 37 * sc, p.armed ? UI.BLUE : (full ? UI.SUN : UI.PALE));
  if (!full && p.meter > 0) { g.lineCap = 'round'; dArc(cx, cy, 33 * sc, -Math.PI / 2, -Math.PI / 2 + 6.2832 * p.meter, UI.BLUE, 7 * sc); }
  starShape(cx, cy + 1 * sc, 20 * sc, p.armed ? '#ffffff' : (ready ? UI.INK : '#7791c3'));
}

function pill(text, cx, cy, px, alpha, scale) {
  const lines = String(text).split('\n');
  g.font = F(px, 900);
  let tw = 0;
  for (const l of lines) tw = Math.max(tw, g.measureText(l).width);
  const lh = px * 1.18, w = Math.min(tw + px * 1.3, W - 12), h = lh * lines.length + px * 0.62;
  g.save(); g.translate(cx, cy); g.scale(scale || 1, scale || 1); g.globalAlpha = alpha == null ? 1 : alpha;
  g.fillStyle = col(UI.INK, 0.25); rrect(-w / 2, -h / 2 + 3 * hs, w, h, Math.min(22 * hs, h / 2)); g.fill();
  g.fillStyle = col(UI.INK, 0.94); rrect(-w / 2, -h / 2, w, h, Math.min(22 * hs, h / 2)); g.fill();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * lh + px * 0.05, W - 12 - px));
  g.restore();
}
const backOut = (t) => { const c = 1.70158; const k = t - 1; return 1 + (c + 1) * k * k * k + c * k * k; };

function drawToast() {
  const t = G.toast;
  if (!t) return;
  const pop = backOut(Math.min(1, t.t / 0.24));
  const a = Math.min(1, t.t / 0.12) * Math.min(1, Math.max(0, (t.dur - t.t) / 0.25));
  pill(t.text, W / 2, lerp(Proj.yFar, Proj.yNear, 0.17), t.px * hs, a, 0.9 + 0.1 * pop);
}

function hintText() {
  const sim = G.sim, p = sim.players[0];
  if (G.state !== 'play') return '';
  if (G.freeze === 'star') return T.star;
  if (G.pending) return T.locked;
  if (G.freeze === 'swipe') return p.armed ? T.starNow : (sim.mode === 'cans' ? T.swipeCans : T.swipe);
  if (VARIANT.sim.special && p.meter >= 1 && !p.armed) return T.star;
  if (p.armed) return T.starNow;
  if (!G.taughtSwipe || sim.stats.hits < 2) return sim.mode === 'cans' ? T.swipeCans : T.swipe;
  return '';
}
function drawHint(atStar) {
  const text = hintText();
  if (text !== G.hintText) { G.hintText = text; G.hintT = 0; }
  if (!text) return;
  G.hintT += 1 / 60;
  let y = H - 30 - 26 * hs;
  const maxW = VARIANT.sim.special && !atStar ? W - 120 * hs : W;
  let cx = VARIANT.sim.special ? (W - 104 * hs) / 2 : W / 2;
  const px = Math.min(19 * hs, (maxW - 30) / (text.length * 0.56));
  if (atStar) {
    // Stern-Erklärung: Der Text steht direkt über dem Stern.
    const sp = starPos(), half = text.length * 0.3 * px + 20 * hs;
    cx = clamp(sp[0] - 50 * hs, half + 6, W - half - 6); y = sp[1] - 86 * hs;
  }
  g.save();
  pill(text, cx, y, px, 1, 0.9 + 0.1 * backOut(Math.min(1, G.hintT / 0.24)));
  g.restore();
}

/** Zeigefinger mit der Spitze bei (x, y) */
function drawHand(x, y, s, down, alpha, rot) {
  g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.translate(x, y);
  if (down) { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 3 * s; g.beginPath(); g.arc(0, 0, 15 * s, 0, 6.2832); g.stroke(); }
  g.rotate(rot == null ? -0.3 : rot); g.scale(s, s);
  g.lineJoin = 'round'; g.strokeStyle = UI.INK; g.lineWidth = 3.4; g.fillStyle = '#ffffff';
  // Finger, drei Knöchel, Daumen, Handfläche: erst alle Umrisse, dann alle Flächen (so bleibt nur der Außenrand)
  const parts = [[-7, -2, 15, 36, 7.5], [8, 17, 12, 22, 6], [19, 20, 11, 20, 5.5], [-19, 22, 14, 20, 6.5], [-12, 26, 42, 30, 12]];
  for (const q of parts) { rrect(q[0], q[1], q[2], q[3], q[4]); g.stroke(); }
  for (const q of parts) { rrect(q[0], q[1], q[2], q[3], q[4]); g.fill(); }
  g.restore();
}

function drawGuide() {
  const sim = G.sim;
  if (G.state !== 'play' || !G.freeze) return;
  if (G.freeze === 'star') {
    const [cx, cy] = starPos();
    g.save(); g.fillStyle = col(UI.INK, 0.5); g.beginPath(); g.rect(0, 0, W, H); g.arc(cx, cy, 62 * hs, 0, 6.2832, true); g.fill('evenodd'); g.restore();
    drawStar();
    drawHint(true);
    const k = (G.freezeT % 0.9) / 0.9;
    const press = k > 0.45 && k < 0.75;
    // Unter dem Stern ist oft kein Platz: Die Hand kommt dann von links.
    if (cy + 76 * hs > H) drawHand(cx - 4 * hs - (press ? 0 : 16 * hs), cy + 4 * hs + (press ? 0 : 6 * hs), hs * 1.05, press, 1, 1.15);
    else drawHand(cx - 4 * hs + (press ? 0 : 10 * hs), cy + 6 * hs + (press ? 0 : 16 * hs), hs * 1.05, press, 1);
    return;
  }
  // Wisch-Hinweis: Die Hand fährt vom Spieler in die Schlagrichtung.
  const p = sim.players[0];
  const shot = G.ghostShot || botShot(sim);
  const from = Proj.point(p.x, p.y, 0.4), to = Proj.ground(shot.x, shot.y);
  let dx = to[0] - from[0], dy = to[1] - from[1];
  const l = Math.hypot(dx, dy) || 1, len = Math.min(170 * hs, H * 0.3);
  dx = dx / l * len; dy = dy / l * len;
  const sx = clamp(from[0] + 26 * hs, 40 * hs, W - 50 * hs), sy = Math.min(from[1] + 34 * hs, H - 96 * hs);
  const period = G.auto && G.taughtSwipe ? 0.5 : 0.95;
  const k = (G.freezeT % period) / period;
  const a = k < 0.12 ? k / 0.12 : (k > 0.82 ? Math.max(0, (1 - k) / 0.18) : 1);
  const m = smoothstep(0.18, 0.72, k);
  const hx = sx + dx * m, hy = sy + dy * m;
  if (m > 0.02) {
    const gr = g.createLinearGradient(sx, sy, hx, hy);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,' + (0.85 * a).toFixed(3) + ')');
    g.strokeStyle = gr; g.lineWidth = 12 * hs; g.lineCap = 'round'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(hx, hy); g.stroke();
  }
  drawHand(hx, hy, hs * 1.1, k > 0.12 && k < 0.8, a);
}

function drawIntro() {
  const sim = G.sim;
  const a = clamp(G.introT / 0.22, 0, 1) * clamp((VARIANT.intro - G.introT) / 0.14, 0, 1);
  const pop = 0.9 + 0.1 * backOut(clamp((VARIANT.intro - G.introT) / 0.24, 0, 1));
  const w = Math.min(330 * hs, W - 24), h = (sim.mode === 'cans' ? 104 : 150) * hs;
  g.save(); g.globalAlpha = a; g.translate(W / 2, lerp(Proj.yFar, Proj.yNear, 0.42)); g.scale(pop, pop);
  panel(-w / 2, -h / 2, w, h, 24 * hs);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (sim.mode === 'cans') {
    g.font = F(24 * hs); g.fillStyle = UI.INK; g.fillText(T.cansTitle, 0, -h * 0.2, w - 20);
    g.font = F(17 * hs); g.fillStyle = UI.BLUE; g.fillText(T.cansGoal, 0, h * 0.18, w - 20);
  } else {
    g.font = F(19 * hs); g.fillStyle = UI.BLUE; g.fillText(sim.court[LANG], 0, -h / 2 + 22 * hs, w - 20);
    const r = 34 * hs, fy = 4 * hs;
    face(sim.players[0].ch.id, -w * 0.28, fy, r, false, '#c8edff');
    face(sim.players[1].ch.id, w * 0.28, fy, r, true, '#ffe6be');
    g.fillStyle = UI.SUN; rrect(-27 * hs, fy - 18 * hs, 54 * hs, 36 * hs, 18 * hs); g.fill();
    g.font = F(24 * hs); g.fillStyle = UI.INK; g.fillText(T.vs, 0, fy + 1);
    g.font = F(16 * hs);
    g.fillText(sim.players[0].ch.name, -w * 0.28, fy + r + 15 * hs, w * 0.4);
    g.fillText(sim.players[1].ch.name, w * 0.28, fy + r + 15 * hs, w * 0.4);
  }
  g.restore();
}

function render() {
  const sim = G.sim, view = G.view;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.clearRect(0, 0, W, H);
  if (!sim) return;
  g.save();
  const zoom = 1 + 0.035 * G.punch + (G.shake > 0 ? 0.02 : 0) + 0.02 * (1 - G.ts);
  const sx = G.shake > 0 ? (Math.random() - 0.5) * G.shake * hs : 0, sy = G.shake > 0 ? (Math.random() - 0.5) * G.shake * hs : 0;
  g.translate(W / 2 + sx, H * 0.55 + sy); g.scale(zoom, zoom); g.translate(-W / 2, -H * 0.55);
  view.draw();
  g.restore();
  // Zeitlupe: Ränder leicht abdunkeln
  const slow = G.freeze ? 1 : clamp((1 - G.ts) * 1.4, 0, 1);
  if (slow > 0.02 && G.state === 'play' && G.freeze !== 'star') {
    const vg = g.createRadialGradient(W / 2, H * 0.6, Math.min(W, H) * 0.35, W / 2, H * 0.6, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(20,41,86,0)'); vg.addColorStop(1, 'rgba(20,41,86,' + (0.34 * slow).toFixed(3) + ')');
    dRect(0, 0, W, H, vg);
  }
  if (G.flash > 0) dRect(0, 0, W, H, 'rgba(255,255,255,' + Math.min(0.8, G.flash).toFixed(3) + ')');
  if (G.state !== 'pick' && G.state !== 'picked') {
    drawBoard();
    if (VARIANT.sim.special && G.freeze !== 'star') drawStar();
    if (G.freeze !== 'star') drawHint();
    drawToast();
    if (G.state === 'intro') drawIntro();
    drawGuide();
  }
  for (const c of G.confetti) { g.save(); g.translate(c.x, c.y); g.rotate(c.rot); g.globalAlpha = Math.min(1, c.life); dRect(-c.s / 2, -c.s * 0.3, c.s, c.s * 0.6, c.c); g.restore(); }
  g.globalAlpha = 1;
}

let last = 0, lastPaint = -Infinity;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000 || 0, 0.05);
  last = now;
  if (G.paused || document.hidden) return;
  // Spiellogik bleibt bei jedem Tick aktiv. Hinter der Endkarte wird nicht weiter gezeichnet.
  if (G.shown && G.state === 'over' && G.endT <= 0 && lastPaint !== -Infinity) return;
  update(dt);
  const interval = G.freeze && !G.touch || G.state === 'pick' ? 1000 / 30 : 1000 / 60;
  if (now - lastPaint < interval - 1) return;
  lastPaint = now;
  render();
  if (!G.shown && imgPending <= 0) { G.shown = true; sendReady(); }
}

// ---------------------------------------------------------------- Start
function boot() {
  $('footName').textContent = T.name; $('footAd').textContent = T.ad;
  document.querySelectorAll('[data-cta]').forEach((b) => { b.textContent = T.cta; b.addEventListener('click', (e) => { e.stopPropagation(); openStore(); }); });
  $('replay').textContent = T.replay;
  $('replay').addEventListener('click', () => { userInput(); Snd.play('ui_tap', 0.9); Music.fade(0.5, 0.6); if (VARIANT.picks) { openPick(); } else newGame(); });
  $('endChips').innerHTML = T.chips.map((c) => '<span>' + c + '</span>').join('');
  drawSound();
  resize();
  if (VARIANT.picks) openPick(); else newGame();
  if (QS.get('end') === '1') { G.state = 'over'; G.won = true; showEnd(); }
  if (document.fonts && document.fonts.load) document.fonts.load('900 20px RO').catch(() => {});
  setTimeout(sendReady, 1500);
  requestAnimationFrame(frame);
}
function openPick() {
  $('end').classList.add('hidden');
  // Hinter der Auswahl steht schon der Platz mit der Gegnerin.
  G.playerId = VARIANT.picks[0];
  G.runs++;
  G.sim = createSim(Object.assign({}, VARIANT.sim, { player: G.playerId, seed: VARIANT.seed }));
  G.runs--;
  G.view = createView(G.sim); G.view.backdrop = IMG.backdrop;
  buildPick();
  $('pickRow').classList.remove('done');
  $('pick').classList.remove('hidden');
  G.state = 'pick'; G.idle = Math.min(G.idle, 0.01);
}
window.__ro = {
  G,
  state: () => ({ variant: VARIANT.key, state: G.state, done: G.state === 'over', won: G.won, auto: G.auto, cleared: G.cleared, points: G.sim ? G.sim.points.slice() : [], score: G.sim ? G.sim.score : 0, hits: G.sim ? G.sim.stats.hits : 0, endShown: !$('end').classList.contains('hidden') }),
  swing: (x, y) => trySwing({ kind: 'drive', x, y }), star: tryStar, choose,
};
boot();
