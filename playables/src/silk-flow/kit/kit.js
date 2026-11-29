(function () {
'use strict';
/* SILK FLOW – gemeinsamer Rahmen der spielbaren Anzeigen: Sprache, Host-Brücke (wm:*), Klänge, Lob-Stimme,
   Hinweisfinger und Endkarte. Das jeweilige Spiel (game.js) nutzt window.SF. */
var A = window.__SF_ASSETS__ || {};
var SND = window.__SF_SOUNDS__ || {};
var META = window.__SF_META__ || {};
var QS = new URLSearchParams(location.search);
var GAME = META.game || 'silk-flow';
var STORE = 'https://play.google.com/store/apps/details?id=com.silkflow.game';
var HAND_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 76 100"><path d="M18 46V12C18 1 34 1 34 12V37C39 30 47 33 48 41C55 36 63 41 62 48C72 46 76 55 71 65L60 87C57 94 51 98 44 98H33C25 98 19 94 15 87L4 66C0 58 9 51 16 58L18 61Z" fill="#fff3df" stroke="#102236" stroke-width="5" stroke-linejoin="round"/></svg>';

var COMMON = {
de: { cta: 'Gratis spielen', endCta: 'Kostenlos spielen', replay: 'Nochmal spielen', sOn: 'Ton an', sOff: 'Ton aus',
  endText: 'Löse Logikrätsel, entdecke 100 geheimnisvolle Etagen und finde deinen Flow.' },
en: { cta: 'Play free', endCta: 'Play for free', replay: 'Play again', sOn: 'Sound on', sOff: 'Sound off',
  endText: 'Solve logic puzzles, explore 100 mysterious floors and unwind at your own pace.' },
es: { cta: 'Jugar gratis', endCta: 'Jugar gratis', replay: 'Jugar otra vez', sOn: 'Sonido sí', sOff: 'Sonido no',
  endText: 'Resuelve puzles de lógica y descubre los secretos de una torre de 100 plantas.' },
fr: { cta: 'Jouer', endCta: 'Jouer gratuitement', replay: 'Rejouer', sOn: 'Son activé', sOff: 'Son coupé',
  endText: 'Résous des énigmes et explore les 100 étages d’une tour pleine de secrets.' },
it: { cta: 'Gioca gratis', endCta: 'Gioca gratis', replay: 'Gioca ancora', sOn: 'Audio sì', sOff: 'Audio no',
  endText: 'Risolvi rompicapi e scopri i segreti di una torre di 100 piani, al tuo ritmo.' },
nl: { cta: 'Gratis spelen', endCta: 'Gratis spelen', replay: 'Opnieuw spelen', sOn: 'Geluid aan', sOff: 'Geluid uit',
  endText: 'Los logicapuzzels op, ontdek 100 geheimzinnige verdiepingen en vind je flow.' },
pt: { cta: 'Jogar grátis', endCta: 'Jogar grátis', replay: 'Jogar de novo', sOn: 'Som ligado', sOff: 'Som desligado',
  endText: 'Resolva desafios de lógica e descubra os segredos de uma torre de 100 andares.' }
};
var lang = (QS.get('lang') || navigator.language || 'en').toLowerCase().split(/[-_]/)[0];
if (!COMMON[lang]) lang = 'en';
document.documentElement.lang = lang;

function $(id) { return document.getElementById(id); }
var SF = window.SF = {
  A: A, QS: QS, lang: lang, game: GAME, STORE: STORE, $: $,
  QA: QS.get('qa') === 'auto', DEBUG: QS.get('qa') === 'debug',
  L: null, onReplay: null, onPause: null, onResume: null
};
SF.SPEED = parseFloat(QS.get('speed')) || (SF.QA ? 2 : 1);

/** Texte: gemeinsame + spielspezifische (TEXT[lang], Fallback Englisch); füllt die festen Beschriftungen. */
SF.texts = function (TEXT) {
  var L = {}, k, parts = [COMMON.en, COMMON[lang], TEXT.en || {}, TEXT[lang] || {}];
  for (var i = 0; i < parts.length; i++) for (k in parts[i]) L[k] = parts[i][k];
  SF.L = L;
  document.title = 'SILK FLOW · ' + (L.title || '') + ' · ' + L.cta;
  $('ctaTop').textContent = L.cta;
  $('ctaEndLabel').textContent = L.endCta;
  $('replay').textContent = L.replay;
  $('gameName').textContent = L.title || '';
  $('endText').textContent = L.endText;
  renderSound();
  return L;
};
SF.fmt = function (s, n) { return String(s).replace('%d', n); };

// --- Host-Brücke --------------------------------------------------------------------------
var qaLog = [];
function post(msg) {
  msg.game = GAME;
  qaLog.push(msg.type);
  try {
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); return true; }
    if (window.parent && window.parent !== window) { window.parent.postMessage(msg, '*'); return true; }
  } catch (e) { /* Host nicht erreichbar */ }
  return false;
}
SF.post = post;
function cta() {
  ensureAudio(); sfx('ui', 0.5);
  if (post({ type: 'wm:cta', url: STORE })) return;
  var w = window;
  if (w.mraid && w.mraid.open) { w.mraid.open(STORE); return; }
  if (w.FbPlayableAd && w.FbPlayableAd.onCTAClick) { w.FbPlayableAd.onCTAClick(); return; }
  if (w.dapi && w.dapi.openStoreUrl) { w.dapi.openStoreUrl(); return; }
  window.open(STORE, '_blank', 'noopener');
}
SF.cta = cta;
var readySent = false, clearedSent = false;
SF.ready = function () { if (readySent) return; readySent = true; post({ type: 'wm:ready' }); };
SF.cleared = function (extra) {
  if (clearedSent) return; clearedSent = true;
  var m = { type: 'wm:cleared' }, k;
  for (k in (extra || {})) m[k] = extra[k];
  post(m);
};

// --- Ton ----------------------------------------------------------------------------------
var ac = null, soundOn = QS.get('muted') !== '1', hostPaused = false, buffers = {}, playing = [], lastSfx = {};
function ensureAudio() {
  if (!soundOn || hostPaused || document.hidden) return;
  try {
    if (!ac) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ac = new Ctx();
      Object.keys(SND).forEach(function (k) {
        var bin = atob(SND[k].split(',')[1]), u = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        ac.decodeAudioData(u.buffer, function (b) { buffers[k] = b; }, function () { /* Format nicht lesbar */ });
      });
    }
    if (ac.state === 'suspended') ac.resume().catch(function () {});
  } catch (e) { ac = null; }
}
function sfx(name, vol, rate) {
  if (!soundOn || hostPaused || document.hidden || !ac || !buffers[name]) return;
  var now = performance.now();
  if (lastSfx[name] && now - lastSfx[name] < 45) return;
  lastSfx[name] = now;
  try {
    var s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buffers[name];
    if (rate) s.playbackRate.value = rate;
    g.gain.value = vol == null ? 0.8 : vol;
    s.connect(g); g.connect(ac.destination);
    s.onended = function () { var i = playing.indexOf(s); if (i >= 0) playing.splice(i, 1); };
    playing.push(s); s.start();
  } catch (e) { /* ignorieren */ }
}
function stopAll() {
  playing.forEach(function (s) { try { s.stop(); } catch (e) { /* schon fertig */ } });
  playing = [];
}
SF.sfx = sfx; SF.ensureAudio = ensureAudio; SF.stopAll = stopAll;
SF.paused = function () { return hostPaused || document.hidden; };
var SOUND_ON = '<svg viewBox="0 0 24 24"><path d="M11 4 5 9H2v6h3l6 5Z"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';
var SOUND_OFF = '<svg viewBox="0 0 24 24"><path d="M11 4 5 9H2v6h3l6 5Z"/><path d="m16 9 6 6m0-6-6 6"/></svg>';
function renderSound() {
  var b = $('sound');
  b.innerHTML = soundOn ? SOUND_ON : SOUND_OFF;
  if (SF.L) b.setAttribute('aria-label', soundOn ? SF.L.sOn : SF.L.sOff);
  b.setAttribute('aria-pressed', String(soundOn));
}
function hostMsg(e) {
  if (e.source && e.source !== window.parent) return;
  var d = e.data;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
  if (!d || typeof d !== 'object') return;
  if (d.type === 'wm:mute') { soundOn = !d.muted; if (!soundOn) stopAll(); else ensureAudio(); renderSound(); }
  else if (d.type === 'wm:pause') { hostPaused = true; stopAll(); if (ac) ac.suspend().catch(function () {}); if (SF.onPause) SF.onPause(); }
  else if (d.type === 'wm:resume') { hostPaused = false; ensureAudio(); if (SF.onResume) SF.onResume(); }
}
window.addEventListener('message', hostMsg);
document.addEventListener('message', hostMsg);
document.addEventListener('visibilitychange', function () {
  if (document.hidden) { stopAll(); if (ac) ac.suspend().catch(function () {}); if (SF.onPause) SF.onPause(); }
  else { ensureAudio(); if (SF.onResume) SF.onResume(); }
});
window.addEventListener('pagehide', stopAll);
['pointerdown', 'touchend', 'keydown'].forEach(function (n) { window.addEventListener(n, ensureAudio, true); });

// --- Lob wie im Spiel: gesprochenes Wort (Stimme „Liam“) + Schleife oben ------------------
var PRAISE = {
  1: ['Nice', 'Lovely', 'Sweet'],
  2: ['Great', 'Super', 'Awesome', 'Brilliant', 'Wonderful'],
  3: ['Excellent', 'Amazing', 'Fantastic'],
  4: ['Incredible', 'Magnificent', 'Spectacular'],
  5: ['Legendary', 'Unbelievable']
};
var MULTI = ['Double', 'Triple'];
var bags = {}, recent = [], praiseT = 0, lastPraise = 0;
function pickWord(tier) {
  var bag = bags[tier];
  if (!bag || !bag.length) {
    bag = PRAISE[tier].slice();
    for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
    bags[tier] = bag;
  }
  var at = 0;
  for (var n = 0; n < bag.length; n++) if (recent.indexOf(bag[n]) < 0) { at = n; break; }
  var w = bag.splice(at, 1)[0];
  recent.push(w); if (recent.length > 4) recent.shift();
  return w;
}
/** Lob für einen echten Erfolg. tier 1–5; multi = so viele auf einmal (2 = Double, 3 = Triple). */
SF.praise = function (tier, multi, force) {
  var now = performance.now();
  if (!force && now - lastPraise < 1300) return;
  lastPraise = now;
  var word = multi >= 2 ? MULTI[Math.min(MULTI.length - 1, multi - 2)] : pickWord(Math.max(1, Math.min(5, tier || 2)));
  var r = $('ribbon');
  r.firstChild.textContent = word + '!';
  r.classList.remove('on'); void r.offsetWidth; r.classList.add('on');
  clearTimeout(praiseT); praiseT = setTimeout(function () { r.classList.remove('on'); }, 1600);
  sfx('v' + word, 0.9);
};

// --- Hinweis, Finger ----------------------------------------------------------------------
SF.hint = function (html) { var h = $('hint'); if (h.innerHTML !== html) h.innerHTML = html || ''; };
var hand = $('hand');
hand.innerHTML = HAND_SVG;
SF.handAt = function (x, y, tap) {
  hand.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  hand.classList.add('on');
  hand.classList.toggle('tap', tap !== false);
};
SF.handOff = function () { hand.classList.remove('on', 'tap'); };
SF.handSvg = HAND_SVG;

// --- Bilder -------------------------------------------------------------------------------
var IMG = SF.IMG = {};
SF.loadImages = function (done) {
  var keys = Object.keys(A), left = keys.length;
  if (!left) { done(); return; }
  keys.forEach(function (k) {
    var im = new Image();
    im.onload = im.onerror = function () { if (--left === 0) done(); };
    im.src = A[k];
    IMG[k] = im;
  });
};
SF.imgOk = function (k) { var im = IMG[k]; return !!(im && im.complete && im.naturalWidth > 0); };

// --- Endkarte -----------------------------------------------------------------------------
SF.showEnd = function (title) {
  var e = $('end');
  $('endTitle').textContent = title || '';
  e.classList.add('show'); e.setAttribute('aria-hidden', 'false');
  SF.handOff();
};
SF.hideEnd = function () { var e = $('end'); e.classList.remove('show'); e.setAttribute('aria-hidden', 'true'); };
SF.endShown = function () { return $('end').classList.contains('show'); };

function layout() {
  document.documentElement.classList.toggle('landscape', innerWidth > innerHeight * 1.15);
  if (SF.onResize) SF.onResize();
}
window.addEventListener('resize', layout);

function boot() {
  if (A.icon) { $('appIcon').src = A.icon; $('endIcon').src = A.icon; }
  if (A.endArt) $('endArt').src = A.endArt;
  $('ctaTop').addEventListener('click', cta);
  $('ctaEnd').addEventListener('click', cta);
  $('replay').addEventListener('click', function () { ensureAudio(); sfx('ui', 0.5); SF.hideEnd(); if (SF.onReplay) SF.onReplay(); });
  $('sound').addEventListener('click', function () {
    soundOn = !soundOn;
    if (soundOn) ensureAudio(); else stopAll();
    renderSound();
  });
  renderSound();
  layout();
  // Spätestens nach 400 ms gilt die Anzeige als bereit (das Werbemodul wartet bis zu 8 s).
  setTimeout(SF.ready, 400);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

window.__sfQA = { log: qaLog, state: null };
})();
