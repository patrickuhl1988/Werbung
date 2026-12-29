/* Stromauf – gemeinsamer Unterbau der drei spielbaren Anzeigen (Tile Reef – Stromauf Poker, de.patrickuhl.tiefseetempel).
   Flussszene und Karten sind Portierungen von godot/scripts/river.gd und card.gd, die Wertung von voyage.gd. */
(function () {
  'use strict';
  var DATA = /*__DATA__*/null;
  var AD = DATA.ad, GAME = 'stromauf-' + AD;
  var STORE = 'https://play.google.com/store/apps/details?id=de.patrickuhl.tiefseetempel';
  var Q = new URLSearchParams(location.search);
  var QA = Q.get('qa') === 'auto';
  var SPEED = Math.max(.1, parseFloat(Q.get('speed')) || 1);
  var LANGS = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pt'];
  var lang = (Q.get('lang') || navigator.language || 'en').toLowerCase().split(/[-_]/)[0];
  if (LANGS.indexOf(lang) < 0) lang = 'en';
  var LI = LANGS.indexOf(lang);
  document.documentElement.lang = lang;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Texte ---------- */
  var TEXT = {
    hands: [
      ['Hohe Karte', 'High Card', 'Carta alta', 'Carte haute', 'Carta alta', 'Hoge kaart', 'Carta alta'],
      ['Paar', 'Pair', 'Pareja', 'Paire', 'Coppia', 'Paar', 'Par'],
      ['Zwei Paare', 'Two Pair', 'Doble pareja', 'Double paire', 'Doppia coppia', 'Twee paren', 'Dois pares'],
      ['Drilling', 'Three of a Kind', 'Trío', 'Brelan', 'Tris', 'Drieling', 'Trinca'],
      ['Straße', 'Straight', 'Escalera', 'Quinte', 'Scala', 'Straat', 'Sequência'],
      ['Flush', 'Flush', 'Color', 'Couleur', 'Colore', 'Flush', 'Flush'],
      ['Full House', 'Full House', 'Full', 'Full', 'Full', 'Full house', 'Full house'],
      ['Vierling', 'Four of a Kind', 'Póker', 'Carré', 'Poker', 'Carré', 'Quadra'],
      ['Straight Flush', 'Straight Flush', 'Escalera de color', 'Quinte flush', 'Scala colore', 'Straight flush', 'Straight flush'],
      ['Royal Flush', 'Royal Flush', 'Escalera real', 'Quinte flush royale', 'Scala reale', 'Royal flush', 'Royal flush']
    ],
    logs: ['Treibholz', 'Driftwood', 'Troncos', 'Bois flotté', 'Tronchi', 'Drijfhout', 'Troncos'],
    rapids: ['Stromschnelle', 'Rapids', 'Rápidos', 'Rapides', 'Rapide', 'Stroomversnelling', 'Corredeira'],
    whirl: ['Strudel', 'Whirlpool', 'Remolino', 'Tourbillon', 'Vortice', 'Draaikolk', 'Redemoinho'],
    narrows: ['Felsenge', 'Narrows', 'Desfiladero', 'Goulet', 'Strettoia', 'Rotsengte', 'Desfiladeiro'],
    falls: ['Katarakt', 'Cataract', 'Catarata', 'Cataracte', 'Cateratta', 'Cataract', 'Catarata'],
    thrust: ['Schub', 'Thrust', 'Empuje', 'Poussée', 'Spinta', 'Stuwkracht', 'Impulso'],
    hull: ['Rumpf', 'Hull', 'Casco', 'Coque', 'Scafo', 'Romp', 'Casco'],
    beaten: ['Strömung bezwungen!', 'Current beaten!', '¡Corriente superada!', 'Courant vaincu !', 'Corrente superata!', 'Stroming bedwongen!', 'Corrente vencida!'],
    short: ['{0} Schub zu wenig', '{0} thrust short', 'Faltan {0} de empuje', 'Il manque {0} de poussée', 'Mancano {0} di spinta', '{0} stuwkracht te weinig', 'Faltam {0} de impulso'],
    go: ['Volldampf', 'Full steam', 'A toda máquina', 'À toute vapeur', 'A tutto vapore', 'Volle kracht', 'A todo vapor'],
    play: ['Spielen', 'Play', 'Jugar', 'Jouer', 'Gioca', 'Spelen', 'Jogar'],
    cta: ['Jetzt spielen', 'Play now', 'Jugar ahora', 'Jouer maintenant', 'Gioca ora', 'Nu spelen', 'Jogar agora'],
    again: ['Nochmal', 'Play again', 'Otra vez', 'Rejouer', 'Ancora', 'Nog eens', 'De novo'],
    ad: ['Spielbare Anzeige · JOCULUS', 'Playable ad · JOCULUS', 'Anuncio jugable · JOCULUS', 'Pub jouable · JOCULUS', 'Annuncio giocabile · JOCULUS', 'Speelbare advertentie · JOCULUS', 'Anúncio jogável · JOCULUS'],
    sound: ['Ton', 'Sound', 'Sonido', 'Son', 'Audio', 'Geluid', 'Som'],
    best: ['Bestes Blatt: {0} · {1} Schub', 'Best hand: {0} · {1} thrust', 'Mejor mano: {0} · {1} de empuje', 'Meilleure main : {0} · {1} de poussée', 'Mano migliore: {0} · {1} di spinta', 'Beste hand: {0} · {1} stuwkracht', 'Melhor mão: {0} · {1} de impulso'],
    arrived: ['Angekommen!', 'You made it!', '¡Llegaste!', 'Arrivé !', 'Arrivato!', 'Aangekomen!', 'Chegou!']
  };
  function L(key) {
    var row = TEXT[key], s = row ? row[LI] : key;
    for (var i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]);
    return s;
  }
  function handName(type) { return TEXT.hands[type][LI]; }

  /* ---------- Hilfen ---------- */
  var PI = Math.PI, TAU = PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mod(a, n) { return ((a % n) + n) % n; }
  var seed = 7;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  function rr(a, b) { return a + (b - a) * Math.random(); }
  var EASE = {
    lin: function (t) { return t; },
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    in: function (t) { return t * t * t; },
    io: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    inq: function (t) { return t * t; },
    outq: function (t) { return 1 - (1 - t) * (1 - t); },
    back: function (t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    elastic: function (t) { return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (TAU / 3)) + 1; }
  };

  /* ---------- Zeit, Tweens, Zeitgeber ---------- */
  var clock = 0, tweens = [], timers = [], paused = false, epoch = 0;
  function tw(obj, to, dur, o) {
    o = o || {};
    var start = clock + (o.delay || 0);
    Object.keys(to).forEach(function (key, n) {
      tweens.push({ obj: obj, key: key, to: to[key], from: o.from && key in o.from ? o.from[key] : null, t0: start, dur: Math.max(.0001, dur), ease: EASE[o.ease || 'out'], done: n === 0 ? o.done : null, live: false });
    });
  }
  function after(delay, fn) { timers.push({ at: clock + delay, fn: fn }); }
  function stepTime() {
    var i, t;
    for (i = 0; i < timers.length; i++) {
      if (timers[i].at <= clock) { t = timers[i]; timers.splice(i, 1); i--; t.fn(); }
    }
    for (i = 0; i < tweens.length; i++) {
      t = tweens[i];
      if (clock < t.t0) continue;
      if (!t.live) {
        t.live = true;
        if (t.from === null) t.from = t.obj[t.key];
        // Ein neuer Tween löst ältere auf demselben Wert ab.
        for (var j = 0; j < tweens.length; j++) if (j !== i && tweens[j].live && tweens[j].obj === t.obj && tweens[j].key === t.key) { tweens.splice(j, 1); if (j < i) i--; j--; }
      }
      var p = clamp((clock - t.t0) / t.dur, 0, 1);
      t.obj[t.key] = lerp(t.from, t.to, t.ease(p));
      if (p >= 1) { tweens.splice(i, 1); i--; if (t.done) t.done(); }
    }
  }
  function clearTime() { tweens.length = 0; timers.length = 0; epoch++; }

  /* ---------- Brücke zur App (wie die anderen spielbaren Anzeigen) ---------- */
  function send(m) {
    try {
      if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(m)); return true; }
      if (parent !== window) { parent.postMessage(m, '*'); return true; }
    } catch (e) {}
    return false;
  }
  var readySent = false, clearedSent = false, ended = false;
/* wm-autoplay: Ton startet in der App von selbst – sobald der Wirt wm:mute mit muted=false schickt, spätestens 0,5 s nach
   wm:ready, wenn er sich nicht meldet. Mit muted=true bleibt es still. Im Browser gilt weiter: erst nach der ersten Berührung. */
var wmTold = false;
function wmAuto() { if (window.WM_EMBED) setTimeout(function () { if (!wmTold && !paused) { wake(); } }, 500); }
  function ready() { if (readySent) return; readySent = true; send({ type: 'wm:ready', game: GAME }); wmAuto(); }
  function cleared(extra) {
    if (clearedSent) return;
    clearedSent = true;
    var m = { type: 'wm:cleared', game: GAME };
    Object.keys(extra || {}).forEach(function (k) { m[k] = extra[k]; });
    send(m);
  }
  function openStore() {
    play('tap', 1);
    if (send({ type: 'wm:cta', url: STORE })) return;
    var w = window;
    if (w.mraid && w.mraid.open) { w.mraid.open(STORE); return; }
    if (w.FbPlayableAd && w.FbPlayableAd.onCTAClick) { w.FbPlayableAd.onCTAClick(); return; }
    if (w.dapi && w.dapi.openStoreUrl) { w.dapi.openStoreUrl(); return; }
    window.open(STORE, '_blank', 'noopener');
  }

  /* ---------- Ton: Klänge und Musik des Spiels, dazu Synthesizer-Akzente. In der App sofort, im Browser erst nach der ersten Berührung. ---------- */
  var ctx = null, master = null, sfxBus = null, musicBus = null, buffers = {}, soundOn = Q.get('muted') !== '1', musicNode = null, noiseBuf = null;
  var SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];   /* Dur-Pentatonik für steigende Zähltöne */
  function b64(data) {
    var bin = atob(data.slice(data.indexOf(',') + 1)), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }
  function wake() {
    if (ctx) { if (ctx.state === 'suspended' && !paused && !document.hidden) ctx.resume().catch(function () {}); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = soundOn ? 1 : 0;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = .85; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = .0001; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    Object.keys(DATA.snd).forEach(function (name) {
      try {
        ctx.decodeAudioData(b64(DATA.snd[name]), function (buf) { buffers[name] = buf; if (name === 'music') startMusic(); }, function () {});
      } catch (e) {}
    });
  }
  function startMusic() {
    if (!ctx || musicNode || !buffers.music) return;
    musicNode = ctx.createBufferSource();
    musicNode.buffer = buffers.music; musicNode.loop = true;
    musicNode.connect(musicBus); musicNode.start();
    musicBus.gain.setTargetAtTime(.5, ctx.currentTime, .6);
  }
  function duck(depth, hold) {
    if (!ctx) return;
    var t = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setTargetAtTime(.5 * depth, t, .04);
    musicBus.gain.setTargetAtTime(.5, t + hold, .35);
  }
  function setSound(on) {
    soundOn = on;
    $('snd').classList.toggle('off', !on);
    if (ctx) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .03);
  }
  function play(name, vol, rate, delay) {
    if (!ctx || !buffers[name] || ctx.state !== 'running') return;
    var s = ctx.createBufferSource(), gn = ctx.createGain();
    s.buffer = buffers[name]; s.playbackRate.value = rate || 1;
    gn.gain.value = vol === undefined ? 1 : vol;
    s.connect(gn); gn.connect(sfxBus); s.start(ctx.currentTime + (delay || 0));
  }
  function tone(f, dur, type, vol, delay, o) {
    if (!ctx || ctx.state !== 'running') return;
    o = o || {};
    var t = ctx.currentTime + (delay || 0), osc = ctx.createOscillator(), gn = ctx.createGain(), out = gn;
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(o.f0 || f, t);
    if (o.f0) osc.frequency.exponentialRampToValueAtTime(f, t + (o.bend || dur));
    gn.gain.setValueAtTime(.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol, t + (o.attack || .006));
    if (o.hold) gn.gain.setValueAtTime(vol, t + (o.attack || .006) + o.hold);
    gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(gn);
    if (o.lp) { var f1 = ctx.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = o.lp; gn.connect(f1); out = f1; }
    out.connect(sfxBus);
    osc.start(t); osc.stop(t + dur + .05);
  }
  function noise(dur, vol, delay, o) {
    if (!ctx || ctx.state !== 'running') return;
    o = o || {};
    var t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gn = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f0 || 1000, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    gn.gain.setValueAtTime(.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol, t + (o.attack || .01));
    gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(gn); gn.connect(sfxBus);
    s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  }
  var SYN = {
    /* Marimba-Zählton, mit jedem Schritt höher */
    tick: function (i, vol, delay) {
      var f = 392 * Math.pow(2, SCALE[clamp(i, 0, SCALE.length - 1)] / 12);
      tone(f, .22, 'sine', (vol || .5), delay);
      tone(f * 4, .07, 'sine', (vol || .5) * .35, delay);
    },
    /* Wucht, wenn der Name des Blatts aufschlägt */
    slam: function (big) {
      tone(42, big ? .5 : .34, 'sine', big ? 1 : .8, 0, { f0: big ? 190 : 150, bend: .16 });
      noise(.16, big ? .5 : .32, 0, { type: 'lowpass', f0: 900, f1: 200 });
      if (big) { tone(84, .42, 'triangle', .35, 0, { f0: 240, bend: .2 }); }
      if (navigator.vibrate) try { navigator.vibrate(big ? [28, 30, 40] : 22); } catch (e) {}
    },
    /* Dampfpfeife: kurzer Stoß, langer Stoß, dreistimmig mit Atem */
    whistle: function (delay, long) {
      var d = delay || 0;
      [[0, .16], [.22, long ? .95 : .6]].forEach(function (p) {
        [311.1, 392, 466.2].forEach(function (f, k) {
          tone(f, p[1], 'square', .11 - k * .02, d + p[0], { f0: f * .93, bend: .09, attack: .04, hold: p[1] * .62, lp: 1700 });
          tone(f * 1.003, p[1], 'triangle', .13, d + p[0], { f0: f * .93, bend: .09, attack: .04, hold: p[1] * .62 });
        });
        noise(p[1], .09, d + p[0], { f0: 1500, f1: 1100, q: .7, attack: .03 });
      });
    },
    splash: function (delay, vol) {
      noise(.55, vol || .5, delay, { f0: 3200, f1: 500, q: .6 });
      noise(.28, (vol || .5) * .7, delay, { type: 'highpass', f0: 2500 });
      tone(60, .3, 'sine', .5, delay, { f0: 130, bend: .2 });
    },
    crack: function (delay) {
      noise(.3, .7, delay, { type: 'lowpass', f0: 1400, f1: 180 });
      tone(48, .4, 'sine', .9, delay, { f0: 120, bend: .25 });
      tone(180, .12, 'square', .18, delay, { f0: 420, bend: .1, lp: 900 });
      if (navigator.vibrate) try { navigator.vibrate([40, 40, 60]); } catch (e) {}
    },
    whoosh: function (delay, vol) { noise(.2, vol || .16, delay, { f0: 500, f1: 2600, q: 1.4, attack: .05 }); },
    /* Klingeln, wenn ein Bauteil Schub gibt */
    coin: function (i, delay) {
      var f = 988 * Math.pow(2, SCALE[clamp(i, 0, 6)] / 12);
      tone(f, .09, 'square', .14, delay, { lp: 5000 });
      tone(f * 1.335, .34, 'square', .13, (delay || 0) + .07, { lp: 5200 });
      tone(f * 2.67, .3, 'sine', .08, (delay || 0) + .07);
    },
    ratchet: function (delay) {
      for (var i = 0; i < 6; i++) noise(.035, .32, (delay || 0) + i * .055, { type: 'highpass', f0: 1800 + i * 300 });
      tone(170, .18, 'triangle', .4, (delay || 0) + .36, { f0: 90, bend: .1 });
    },
    sparkle: function (delay) {
      [1319, 1661, 1976, 2637, 3322].forEach(function (f, i) { tone(f, .5, 'sine', .13, (delay || 0) + i * .055); });
    },
    fanfare: function (delay) {
      var d = delay || 0;
      [523.3, 659.3, 784, 1046.5].forEach(function (f, i) {
        tone(f, .2, 'sawtooth', .13, d + i * .11, { lp: 2600, attack: .012 });
        tone(f / 2, .2, 'triangle', .16, d + i * .11);
      });
      [523.3, 659.3, 784, 1046.5, 1318.5].forEach(function (f) {
        tone(f, 1.1, 'sawtooth', .075, d + .46, { lp: 2400, attack: .02, hold: .5 });
        tone(f, 1.1, 'triangle', .09, d + .46, { attack: .02, hold: .5 });
      });
    },
    buzz: function (delay) {
      tone(110, .26, 'sawtooth', .2, delay, { f0: 150, bend: .2, lp: 900 });
      tone(116, .26, 'sawtooth', .2, delay, { f0: 158, bend: .2, lp: 900 });
    },
    pop: function (i, delay) { tone(520 + i * 70, .09, 'sine', .3, delay, { f0: 260 + i * 40, bend: .05 }); }
  };

  /* ---------- Bilder ---------- */
  var IMG = {};
  function loadImages() {
    return Promise.all(Object.keys(DATA.img).map(function (name) {
      return new Promise(function (res) { var im = new Image(); im.onload = im.onerror = res; im.src = DATA.img[name]; IMG[name] = im; });
    }));
  }
  function loadFonts() {
    if (!window.FontFace) return Promise.resolve();
    var faces = [new FontFace('Fraunces', 'url(' + DATA.font.fraunces + ') format("woff2")', { weight: '900' }),
      new FontFace('Outfit', 'url(' + DATA.font.outfit + ') format("woff2")', { weight: '500 800' })];
    return Promise.all(faces.map(function (f) { return f.load().then(function (x) { document.fonts.add(x); }, function () {}); }));
  }

  /* ---------- Fläche und Aufteilung: oben (quer: links) der Fluss, unten (rechts) der Kartentisch 540 × 600 ---------- */
  var cv = $('cv'), g = cv.getContext('2d'), dpr = 1, W = 0, H = 0, land = false;
  var TW = 540, TH = 600, T = { x: 0, y: 0, s: 1 }, PANEL = { x: 0, y: 0, w: 0, h: 0 }, S = { x: 0, y: 0, w: 0, h: 0 }, M = {};
  function layout() {
    W = window.innerWidth; H = window.innerHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1400000 / (W * H)));
    last = 0;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    land = W > H * 1.12;
    if (land) {
      T.s = Math.min(H / TH, W * .54 / TW);
      PANEL = { x: W - TW * T.s, y: 0, w: TW * T.s, h: H };
      T.x = PANEL.x; T.y = (H - TH * T.s) / 2;
      S = { x: 0, y: 0, w: PANEL.x, h: H };
    } else {
      T.s = Math.min(W / TW, H * .62 / TH);
      PANEL = { x: 0, y: H - TH * T.s, w: W, h: TH * T.s };
      T.x = (W - TW * T.s) / 2; T.y = PANEL.y;
      S = { x: 0, y: 0, w: W, h: PANEL.y };
    }
    $('top').style.right = land ? PANEL.w + 'px' : '0';
    var k = Math.max(S.w / 1440, S.h / 880);
    M.k = k;
    M.ox = S.x + (S.w - 1440 * k) * .5;
    M.oy = S.y + (S.h - 880 * k) * .8;
    M.water = M.oy + 592 * k;
    M.kb = Math.min(k, S.w * .7 / 1030);
    M.home = S.x + S.w * .38;
    M.spot = S.x + S.w - Math.max(60, S.w * .165);
    M.hs = clamp(S.w / 540, .62, 1.2);
  }
  function toTable(px, py) { return { x: (px - T.x) / T.s, y: (py - T.y) / T.s }; }
  function toScreen(x, y) { return { x: T.x + x * T.s, y: T.y + y * T.s }; }

  /* ---------- Zeichenhilfen ---------- */
  function rrect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function poly(c, pts, color, ox, oy) {
    ox = ox || 0; oy = oy || 0;
    c.beginPath(); c.moveTo(pts[0] + ox, pts[1] + oy);
    for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i] + ox, pts[i + 1] + oy);
    c.closePath(); c.fillStyle = color; c.fill();
  }
  function disc(c, x, y, r, color) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = color; c.fill(); }
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function font(size, display, weight) {
    return display ? '900 ' + size + 'px Fraunces,Georgia,"Times New Roman",serif' : (weight || 600) + ' ' + size + 'px Outfit,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  }
  /* o: d (Fraunces), w (Gewicht), c (Farbe), al, a, max (Breite, verkleinert die Schrift), ls (Sperrung), stroke, sw */
  function txt(c, s, x, y, size, o) {
    o = o || {};
    s = String(s);
    c.font = font(size, o.d, o.w);
    if ('letterSpacing' in c) c.letterSpacing = (o.ls || 0) + 'px';
    if (o.max) { var m = c.measureText(s).width; if (m > o.max) { size = size * o.max / m; c.font = font(size, o.d, o.w); } }
    c.textAlign = o.al || 'center'; c.textBaseline = 'alphabetic';
    var prev = c.globalAlpha; c.globalAlpha = prev * (o.a === undefined ? 1 : o.a);
    if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.sw || size * .16; c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
    c.fillStyle = o.c || '#fff3d4'; c.fillText(s, x, y);
    c.globalAlpha = prev;
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    return size;
  }

  /* ---------- Karten: 100 × 146, alle Zeichen als Vektoren (card.gd) ---------- */
  var DARK = '#122f3a', RED = '#c23e34', GOLD = '#ffce72', IVORY = '#fff3d4', MINT = '#a9d2c5', CORAL = '#ff9f87', GREEN = '#9ef0b9';
  function suit(c, kind, x, y, s, ink) {
    c.save(); c.translate(x, y); c.scale(s, s);
    if (kind === 'd') poly(c, [0, -11, 8, 0, 0, 11, -8, 0], ink);
    else if (kind === 'h') { disc(c, -4.6, -3.3, 5.5, ink); disc(c, 4.6, -3.3, 5.5, ink); poly(c, [-9.7, -1, 0, 10, 9.7, -1, 0, -4], ink); }
    else if (kind === 's') { disc(c, -4.4, 2, 5.1, ink); disc(c, 4.4, 2, 5.1, ink); poly(c, [-9, 0, 0, -10, 9, 0, 0, 4], ink); poly(c, [0, 0, -3.6, 10, 3.6, 10], ink); }
    else { disc(c, 0, -5, 5.25, ink); disc(c, -5, 2, 5.25, ink); disc(c, 5, 2, 5.25, ink); poly(c, [0, -2, -3.5, 10, 3.5, 10], ink); }
    c.restore();
  }
  function anchorMark(c, x, y, f, color) {
    c.save(); c.translate(x, y); c.scale(f, f);
    c.strokeStyle = color; c.lineCap = 'round';
    c.lineWidth = 2.5; c.beginPath(); c.arc(0, -9, 4, 0, TAU); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(0, -5); c.lineTo(0, 11); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.moveTo(-7, -3); c.lineTo(7, -3); c.stroke();
    c.lineWidth = 2.8; c.beginPath(); c.arc(0, 0, 11, .22, PI - .22); c.stroke();
    poly(c, [7, 4, 12, 0, 14, 6], color); poly(c, [-7, 4, -12, 0, -14, 6], color);
    c.restore();
  }
  function royal(c, code, ink) {
    c.save(); c.translate(50, 72);
    var accent = '#d89943', skin = '#f5cd91';
    poly(c, [-18, 3, -15, -24, 14, -24, 18, 3, 14, 24, -15, 24], DARK);
    poly(c, [-20, 19, 0, 11, 20, 19, 20, 36, -20, 36], ink);
    poly(c, [-17, 18, 0, 30, 17, 18, 0, 37], accent);
    poly(c, [-13, -21, 13, -21, 12, 4, 0, 16, -12, 4], skin);
    if (code[0] === 'K') poly(c, [-13, -7, -7, 4, 0, 0, 7, 4, 13, -7, 13, 12, 0, 22, -13, 12], '#62342b');
    if (code[0] !== 'J') {
      poly(c, [-16, -18, -21, -38, -9, -31, 0, -43, 9, -31, 21, -38, 16, -18], DARK);
      poly(c, [-14, -20, -17, -33, -8, -27, 0, -39, 8, -27, 17, -33, 14, -20], GOLD);
      poly(c, [0, -33, -4, -27, 0, -22, 4, -27], RED);
    } else {
      disc(c, 2, -24, 14, ink);
      c.strokeStyle = accent; c.lineWidth = 6; c.beginPath(); c.moveTo(-17, -20); c.lineTo(18, -20); c.stroke();
    }
    [-1, 1].forEach(function (i) {
      disc(c, i * 6, -7, 2, DARK);
      c.strokeStyle = DARK; c.lineWidth = 2; c.beginPath(); c.moveTo(i * 3, -11); c.lineTo(i * 10, -13); c.stroke();
    });
    c.strokeStyle = code[0] === 'K' ? skin : RED; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, 7); c.lineTo(4, 7); c.stroke();
    poly(c, [0, -9, -3, 1, 1, 1], accent);
    c.restore();
  }
  var faces = {}, FR = 3;
  function face(code) {
    if (faces[code]) return faces[code];
    var cvs = document.createElement('canvas'); cvs.width = 100 * FR; cvs.height = 146 * FR;
    var c = cvs.getContext('2d'); c.scale(FR, FR);
    if (code === '') {
      rrect(c, 0, 0, 100, 146, 10); c.fillStyle = '#174459'; c.fill();
      rrect(c, 1, 1, 98, 144, 9); c.strokeStyle = '#d8bd87'; c.lineWidth = 2; c.stroke();
      rrect(c, 7, 7, 86, 132, 6); c.fillStyle = '#1a5060'; c.fill(); c.strokeStyle = '#55908b'; c.lineWidth = 2; c.stroke();
      for (var y = 18; y < 138; y += 18) for (var x = 18; x < 92; x += 16) poly(c, [x, y - 6, x + 6, y, x, y + 6, x - 6, y], '#28636d');
      poly(c, [50, 28, 84, 73, 50, 118, 16, 73], GOLD);
      poly(c, [50, 33, 80, 73, 50, 113, 20, 73], DARK);
      anchorMark(c, 50, 73, 1.25, GOLD);
      return (faces[code] = cvs);
    }
    var ink = code[1] === 'd' || code[1] === 'h' ? RED : DARK;
    rrect(c, 0, 0, 100, 146, 10); c.fillStyle = '#fff7e2'; c.fill();
    rrect(c, .5, .5, 99, 145, 10); c.strokeStyle = '#f6e1ba'; c.lineWidth = 1; c.stroke();
    rrect(c, 5, 5, 90, 136, 6); c.strokeStyle = '#e4cca1'; c.lineWidth = 1; c.stroke();
    var rank = code[0] === 'T' ? '10' : code[0];
    for (var i = 0; i < 2; i++) {
      c.save(); c.translate(100 * i, 146 * i); c.rotate(PI * i);
      c.font = font(rank === '10' ? 22 : 30, true); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = ink;
      if ('letterSpacing' in c) c.letterSpacing = rank === '10' ? '-1.5px' : '0px';
      c.fillText(rank, 17.5, 31);
      c.restore();
    }
    suit(c, code[1], 17, 45, .85, ink);
    suit(c, code[1], 83, 101, .85, ink);
    if ('JQK'.indexOf(code[0]) >= 0) royal(c, code, ink);
    else if (code[0] === 'A') suit(c, code[1], 50, 73, 2.1, ink);
    else {
      var n = parseInt(rank, 10);
      if (n <= 3) { for (i = 0; i < n; i++) suit(c, code[1], 50, 39 + 68 * i / (n - 1 || 1), 1.12, ink); }
      else {
        var rows = n < 6 ? 2 : n < 9 ? 3 : 4;
        for (i = 0; i < rows; i++) { suit(c, code[1], 38, 31 + 84 * i / (rows - 1), .83, ink); suit(c, code[1], 62, 31 + 84 * i / (rows - 1), .83, ink); }
        if (n === 5 || n === 9) suit(c, code[1], 50, 73, .8, ink);
        if (n === 7 || n === 8 || n === 10) suit(c, code[1], 50, n === 10 ? 45 : 52, .77, ink);
        if (n === 8 || n === 10) suit(c, code[1], 50, n === 10 ? 101 : 94, .77, ink);
      }
    }
    return (faces[code] = cvs);
  }
  /* Eine Karte auf dem Tisch. x, y: linke obere Ecke, sc: 1 = 100 breit. */
  function Card(code, x, y, sc) {
    return { code: code, x: x, y: y, sc: sc || 1, rot: 0, a: 1, flip: 0, lit: 0, dim: 0, badge: '', lift: 0, pop: 0, z: 0, frame: 0 };
  }
  function drawCard(c, k) {
    if (k.a <= .01) return;
    var s = k.sc * (1 + k.pop), turn = Math.cos(k.flip * PI), back = turn < 0;
    c.save();
    c.globalAlpha *= k.a;
    c.translate(k.x + 50 * k.sc, k.y + 73 * k.sc - k.lift);
    c.rotate(k.rot);
    c.scale(s * Math.max(.02, Math.abs(turn)), s);
    c.translate(-50, -73);
    rrect(c, 0, 4 + k.lift * .25, 100, 146, 11); c.fillStyle = 'rgba(0,21,30,.5)'; c.fill();
    if (k.lit > 0) for (var i = 0; i < 3; i++) { rrect(c, -4 - i * 4, -4 - i * 4, 108 + i * 8, 154 + i * 8, 13 + i * 4); c.fillStyle = 'rgba(255,206,114,' + (.2 * k.lit) + ')'; c.fill(); }
    c.drawImage(face(back ? '' : k.code), 0, 0, 100, 146);
    if (!back) {
      var fr = Math.max(k.frame, k.lit, k.badge ? 1 : 0);
      if (fr > 0) { rrect(c, 2, 2, 96, 142, 9); c.lineWidth = 4; c.strokeStyle = 'rgba(255,206,114,' + fr + ')'; c.stroke(); }
      if (k.dim > 0) { rrect(c, 0, 0, 100, 146, 10); c.fillStyle = 'rgba(16,46,52,' + (k.dim * .6) + ')'; c.fill(); }
      if (k.badge) {
        disc(c, 50, 142, 19, DARK); disc(c, 50, 142, 16, GOLD);
        if (k.badge === 'pin') { disc(c, 50, 142, 14, DARK); anchorMark(c, 50, 142, .72, GOLD); }
        else { c.strokeStyle = DARK; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(42, 142); c.lineTo(48, 148); c.lineTo(59, 136); c.stroke(); }
      }
    }
    c.restore();
  }
  function drawCards(c, list) {
    list.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (k) { drawCard(c, k); });
  }
  function inCard(k, p) { return p.x >= k.x - 4 && p.x <= k.x + 100 * k.sc + 4 && p.y >= k.y - 8 && p.y <= k.y + 146 * k.sc + 8; }

  /* ---------- Pokerwertung (voyage.gd) ---------- */
  var RANKS = '23456789TJQKA', SUITS = 'shdc', VALUES = [1, 2, 4, 5, 6, 7, 9, 12, 16, 20], USED = [1, 2, 4, 3, 5, 5, 5, 4, 5, 5];
  function rank(card) { return RANKS.indexOf(card[0]) + 2; }
  function classify(cards) {
    var counts = {}, flush = true, n = 0, max = 0;
    cards.forEach(function (card) {
      var r = rank(card);
      if (!counts[r]) { counts[r] = 0; n++; }
      counts[r]++; max = Math.max(max, counts[r]);
      if (card[1] !== cards[0][1]) flush = false;
    });
    if (n === 2) return max === 4 ? 7 : 6;
    if (n === 3) return max === 3 ? 3 : 2;
    if (n === 4) return 1;
    var rs = Object.keys(counts).map(Number).sort(function (a, b) { return a - b; });
    var straight = rs[4] - rs[0] === 4 || rs.join() === '2,3,4,5,14';
    if (straight && flush) return rs[0] === 10 ? 9 : 8;
    if (flush) return 5;
    return straight ? 4 : 0;
  }
  /* Dieselben Karten, die zählenden zuerst: Gruppen, dann hoch nach niedrig. */
  function arranged(cards) {
    var counts = {}, n = 0;
    cards.forEach(function (card) { var r = rank(card); if (!counts[r]) { counts[r] = 0; n++; } counts[r]++; });
    var type = classify(cards), wheel = n === 5 && counts[14] && counts[5] && (type === 4 || type === 8);
    function weight(card) { var r = rank(card); return counts[r] * 1000 + (wheel && r === 14 ? 1 : r) * 10 + SUITS.indexOf(card[1]); }
    return cards.slice().sort(function (a, b) { return weight(b) - weight(a); });
  }

  /* ---------- Flussszene (river.gd) ---------- */
  var CHIMNEYS = [[-158, -219], [-93, -247]], BOW = 327;
  var SCARS = [[150, -4], [30, 2], [228, -22], [-28, -8], [96, 6], [190, 10], [-70, 8]];
  var FIT_ORDER = ['twins', 'suit', 'both', 'pair', 'hold', 'royal', 'low', 'store', 'amp', 'heal', 'winch', 'drift'];
  var FITTINGS = { twins: [-42, -133, 62], suit: [184, -133, 88], both: [220, -68, 50], pair: [-205, -133, 64], hold: [-296, 30, 62], royal: [-295, -48, 88], low: [120, 38, 150], store: [-6, -193, 52], amp: [50, -193, 54], heal: [104, -193, 50], winch: [268, -72, 50], drift: [272, -2, 64] };
  var HIT = .52, MARK = .6, COAL = '#0d2232', CREAM = '#fff2bf', FOAM = '#64bba9', DEEP = '#071f2b';
  var SC = {}, spin = 0, flow = 0, puffs = 0, streaks = [];
  (function () {
    for (var i = 0; i < 30; i++) {
      var depth = Math.pow(rnd(), 1.6);
      streaks.push({ x: rnd() * 1500, y: 548 + depth * 240, length: 40 + depth * 150 + rnd() * 60, tall: 2.5 + depth * 5, speed: 70 + depth * 190, tint: rgba(['#84e0bc', CREAM, '#7ecab6'][i % 3], .16 + rnd() * .3) });
    }
  })();
  function sceneReset(hp) {
    SC = { lunge: 0, heel: 0, sink: 0, steam: 1, drift: 0, presence: 0, fill: 0, shown: -1, jolt: 0, glow: 0, planks: hp, hp: hp, kind: 'logs', need: 1, mods: [], lit: [], pops: {}, sparks: [], flash: 0, bad: 0, dock: 0 };
  }
  /* Das nächste Hindernis kommt den Fluss herunter. */
  function hazardIn(kind, need) {
    SC.kind = kind; SC.need = need; SC.shown = -1;
    SC.drift = (S.x + S.w - M.spot) / M.kb + 260; SC.presence = 0;
    tw(SC, { drift: 0 }, .8, { ease: 'out' });
    tw(SC, { presence: 1 }, .3);
    tw(SC, { fill: 0 }, .3);
    tw(SC, { steam: 1 }, .4);
  }
  /* Mit gewählten Karten zeigt die Maschine schon, wie gut das Blatt trägt. thrust < 0: noch offen. */
  function preview(thrust) {
    SC.shown = thrust;
    tw(SC, { fill: thrust < 0 ? 0 : thrust / SC.need }, .28);
    tw(SC, { steam: thrust < 0 ? 1 : clamp(.7 + .8 * thrust / SC.need, .7, 2.2) }, .3);
  }
  function rock(c, x, wide, tall, lean) {
    poly(c, [x - wide / 2, 10, x - wide * .3, -tall * .55, x + lean, -tall, x + wide * .24, -tall * .5, x + wide / 2, 10], COAL);
    poly(c, [x - wide / 2, 10, x - wide * .3, -tall * .55, x + lean, -tall, x - wide * .04, -tall * .4, x - wide * .2, 10], '#b9614c');
  }
  function foam(c, from, to) {
    var edge = [], teeth = Math.max(4, Math.floor((to - from) / 20)), j;
    for (j = 0; j <= teeth; j++) edge.push(from + (to - from) * j / teeth, 3 - (j % 2 ? 7 + 6 * Math.sin(clock * 4.2 + j * 1.9) : -1));
    edge.push(to + 10, 14, from - 10, 14);
    poly(c, edge, FOAM, 9, 6);
    poly(c, edge, CREAM);
  }
  function drawHazard(c) {
    var j;
    if (SC.kind === 'logs') {
      [[-52, -8, 118, -13], [30, 2, 132, 9], [-6, -28, 96, 4]].forEach(function (trunk, i) {
        var long = trunk[2];
        c.save(); c.translate(trunk[0], trunk[1] + Math.sin(clock * 2.1 + i * 2) * 3); c.rotate((trunk[3] + Math.sin(clock * 1.4 + i) * 3) * PI / 180);
        c.fillStyle = '#4b2a25'; c.fillRect(-long / 2, -11, long, 22);
        c.fillStyle = '#a0603a'; c.fillRect(-long / 2, -11, long, 8);
        c.fillStyle = '#2c1a1c'; c.fillRect(-long / 2 + 14, -1, long * .3, 3);
        disc(c, -long / 2, 0, 11, '#e9b06b'); disc(c, -long / 2, 0, 5, '#a0603a');
        c.restore();
      });
      foam(c, -112, 104);
    } else if (SC.kind === 'rapids') {
      rock(c, -50, 52, 60, -4); rock(c, 12, 66, 88, 6); rock(c, 62, 46, 48, 3); foam(c, -98, 100);
    } else if (SC.kind === 'narrows') {
      rock(c, -62, 58, 132, -8); rock(c, 54, 68, 156, 10); rock(c, -4, 38, 36, 2); foam(c, -108, 108);
    } else if (SC.kind === 'whirl') {
      c.save(); c.translate(0, 2); c.scale(1, .36);
      disc(c, 0, 0, 112, '#0a3242');
      c.lineCap = 'round';
      for (var ring = 0; ring < 4; ring++) {
        var r = 26 + ring * 27, start = clock * (3.2 - ring * .55) + ring * 1.7;
        c.strokeStyle = ring % 2 ? CREAM : FOAM; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, r, start, start + 3.9); c.stroke();
        c.strokeStyle = rgba(CREAM, .6); c.lineWidth = 6; c.beginPath(); c.arc(0, 0, r, start + 4.5, start + 5.6); c.stroke();
      }
      disc(c, 0, 0, 13, '#04121c');
      c.restore();
    } else {
      poly(c, [-120, 10, -120, -58, -74, -72, 38, -78, 126, -62, 126, 10], '#15374b');
      poly(c, [-116, 10, -116, -54, -58, -62, 34, -64, 122, -55, 122, 10], '#dff3df');
      c.fillStyle = rgba(FOAM, .85);
      for (j = 0; j < 15; j++) for (var step = 0; step < 2; step++) c.fillRect(-110 + j * 16 + (j % 3) * 2, mod(clock * 120 + j * 37 + step * 33, 62) - 58, 4, 20);
      poly(c, [-116, -54, -58, -62, 34, -64, 122, -55, 122, -62, 34, -72, -58, -70, -116, -62], '#2f8f8c');
      rock(c, -128, 48, 104, -4); rock(c, 132, 54, 122, 6);
      foam(c, -124, 128);
      for (j = 0; j < 5; j++) { var p = mod(clock * .7 + j * .2, 1); disc(c, -90 + j * 45, 2 - p * 30, 10 + p * 16, rgba(CREAM, (1 - p) * .45)); }
    }
  }
  function hazardScale() { return M.kb * (1.05 + .035 * Math.min(SC.need, 12)); }
  function drawScene(c) {
    var k = M.k, kb = M.kb, i, wound = 8 - SC.hp;
    c.save();
    c.beginPath(); c.rect(S.x, S.y, S.w, S.h); c.clip();
    c.fillStyle = DEEP; c.fillRect(S.x, S.y, S.w, S.h);
    c.save();
    c.translate(Math.sin(clock * 71) * SC.jolt * 9 * M.hs, Math.cos(clock * 83) * SC.jolt * 9 * M.hs);
    c.drawImage(IMG.back, M.ox, M.oy, 1440 * k, 880 * k);
    streaks.forEach(function (s) {
      var x = mod(s.x - flow * s.speed, 1440 + s.length) - s.length;
      poly(c, [M.ox + x * k, M.oy + s.y * k, M.ox + (x + s.length) * k, M.oy + (s.y - s.tall) * k, M.ox + (x + s.length * .38) * k, M.oy + (s.y + s.tall) * k], s.tint);
    });
    if (SC.presence > 0) {
      c.save(); c.globalAlpha = SC.presence;
      c.translate(M.spot + SC.drift * kb, M.water + 14 * kb); var hz = hazardScale(); c.scale(hz, hz);
      drawHazard(c);
      c.restore();
    }
    /* Der Dampfer */
    c.save();
    c.translate(M.home + SC.lunge * kb, M.water + (Math.sin(clock * 1.7) * 3.5 + wound * 1.6 + SC.sink) * kb);
    c.rotate((Math.sin(clock * 1.1) * .8 + wound * .3 + SC.heel) * PI / 180);
    c.scale(kb, kb);
    for (i = 0; i < 2; i++) {
      var grown = [.87, 1.16][i] * (1 + .12 * (SC.steam - 1));
      c.save(); c.translate(CHIMNEYS[i][0], CHIMNEYS[i][1]); c.rotate(Math.sin(clock * .9 + i) * 2.5 * PI / 180);
      c.scale(grown * (1 + Math.sin(clock * 1.3 + i * 2) * .05), grown * (1 + Math.sin(clock * 1.9 + i) * .08));
      c.globalAlpha = .92; c.drawImage(IMG.smoke, -286, -97); c.globalAlpha = 1;
      for (var j = 0; j < 4; j++) { var p = mod(puffs * .45 + j / 4 + i * .13, 1); disc(c, -235 * p, -62 * p - 22 * Math.sin(p * PI), 6 + 20 * p, rgba('#fff0b6', (1 - p) * Math.min(1, p * 6) * .6)); }
      c.restore();
    }
    c.drawImage(IMG.hull, -560, -306);
    c.save(); c.beginPath(); c.rect(-254, -115, 203, 151); c.clip();   /* das Wasser verdeckt die unteren Schaufeln */
    c.translate(-152, -12); c.rotate(spin); c.drawImage(IMG.wheel, -90, -90);
    c.restore();
    c.drawImage(IMG.arch, -252, -110);
    for (i = 0; i < Math.min(8 - Math.ceil(SC.planks), SCARS.length); i++) {
      var hole = [-13, -3, -4, -9, 2, -4, 11, -8, 14, 2, 5, 8, -3, 4, -10, 8];
      poly(c, hole, '#04121c', SCARS[i][0], SCARS[i][1]);
      c.strokeStyle = '#ffd9a0'; c.lineWidth = 2.4; c.stroke();
    }
    if (IMG.fit) SC.mods.forEach(function (id) {
      var index = FIT_ORDER.indexOf(id), seat = FITTINGS[id];
      if (index < 0) return;
      var shine = SC.lit.indexOf(id) >= 0 ? SC.glow : 0, pop = SC.pops[id] === undefined ? 1 : SC.pops[id];
      var side = seat[2] * 1.3 * (1 + shine * .45) * pop;
      if (side <= 0) return;
      c.drawImage(IMG.fit, index % 4 * 128, Math.floor(index / 4) * 128, 128, 128, seat[0] - side / 2, seat[1] - side, side, side);
      if (shine > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = shine * .55; c.drawImage(IMG.fit, index % 4 * 128, Math.floor(index / 4) * 128, 128, 128, seat[0] - side / 2, seat[1] - side, side, side); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    });
    c.save(); c.scale(1 + Math.sin(clock * 5.3) * .025 + (SC.steam - 1) * .04, 1 + Math.sin(clock * 7.1) * .07 + (SC.steam - 1) * .13);
    c.drawImage(IMG.wake, -560, -306);
    c.restore();
    c.restore();
    /* Gischt und Planken */
    SC.sparks.forEach(function (s) {
      if (s.age < 0) return;
      var t = s.age / s.life, x = s.x + s.vx * s.age, y = s.y + s.vy * s.age + s.fall * s.age * s.age;
      if (s.turn !== undefined) {
        c.save(); c.translate(x, y); c.rotate(s.turn * s.age); c.fillStyle = rgba(s.tint, 1 - t * t); c.fillRect(-s.size, -s.size * .3, s.size * 2, s.size * .6); c.restore();
      } else disc(c, x, y, s.size * (1 - t * .6), rgba(s.tint, 1 - t * t));
    });
    c.restore();
    if (SC.dock > 0 && IMG.yard) {   /* die Werft blendet über den Fluss */
      var ky = Math.max(S.w / IMG.yard.width, S.h / IMG.yard.height);
      c.globalAlpha = SC.dock;
      c.drawImage(IMG.yard, S.x + (S.w - IMG.yard.width * ky) * .42, S.y + (S.h - IMG.yard.height * ky) * .62, IMG.yard.width * ky, IMG.yard.height * ky);
      c.globalAlpha = 1;
    }
    if (SC.flash > 0) { c.fillStyle = rgba(SC.bad ? '#ff9f87' : '#ffe2a6', SC.flash); c.fillRect(S.x, S.y, S.w, S.h); }
    var hs = M.hs, grad = c.createLinearGradient(0, S.y, 0, S.y + 110 * hs);
    grad.addColorStop(0, 'rgba(17,47,63,.92)'); grad.addColorStop(1, 'rgba(4,25,41,0)');
    c.fillStyle = grad; c.fillRect(S.x, S.y, S.w, 110 * hs);
    grad = c.createLinearGradient(0, S.y + S.h - 96 * hs, 0, S.y + S.h);
    grad.addColorStop(0, 'rgba(7,31,43,0)'); grad.addColorStop(1, 'rgba(7,31,43,.96)');
    c.fillStyle = grad; c.fillRect(S.x, S.y + S.h - 96 * hs, S.w, 96 * hs);
    drawHud(c);
    c.restore();
  }
  function drawHud(c) {
    var hs = M.hs, y0 = S.y + S.h - 30 * hs, x0 = S.x + 14 * hs, i, a = 1 - SC.dock;
    if (a <= 0) return;
    c.save(); c.globalAlpha = a;
    /* Schild und eine Planke je Punkt Rumpf */
    c.save(); c.translate(x0 + 8 * hs, y0 + 9 * hs); c.scale(hs, hs);
    c.beginPath(); c.moveTo(0, -11); c.lineTo(9, -7); c.lineTo(9, 1); c.quadraticCurveTo(8, 8, 0, 12); c.quadraticCurveTo(-8, 8, -9, 1); c.lineTo(-9, -7); c.closePath();
    c.strokeStyle = IVORY; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    c.beginPath(); c.moveTo(0, -5); c.lineTo(0, 5); c.moveTo(-4.5, -.5); c.lineTo(4.5, -.5); c.stroke();
    c.restore();
    for (i = 0; i < 8; i++) {
      var px = x0 + (24 + i * 13) * hs, left = clamp(SC.planks - i, 0, 1);
      c.fillStyle = '#0a2a36'; c.fillRect(px, y0, 10 * hs, 19 * hs);
      c.strokeStyle = '#35605c'; c.lineWidth = 1; c.strokeRect(px + .5, y0 + .5, 10 * hs - 1, 19 * hs - 1);
      if (left <= 0) continue;
      c.save(); c.translate(px + 5 * hs, y0 + 9.5 * hs + (1 - left) * 18 * hs); c.rotate((1 - left) * 1.1);
      c.fillStyle = rgba(SC.planks < 3 ? '#ff9f87' : '#fff3d4', left); c.fillRect(-5 * hs, -9.5 * hs, 10 * hs, 19 * hs);
      c.fillStyle = rgba('#a66530', left * .55); c.fillRect(-5 * hs, 6 * hs, 10 * hs, 3.5 * hs);
      c.restore();
    }
    /* Schub gegen die Strömung */
    var bx = x0 + 140 * hs, bw = S.x + S.w - 14 * hs - bx, by = y0 + 4 * hs, bh = 12 * hs;
    rrect(c, bx, by, bw, bh, bh / 2); c.fillStyle = 'rgba(4,22,31,.85)'; c.fill(); c.strokeStyle = '#35605c'; c.lineWidth = 1; c.stroke();
    var share = clamp(SC.fill * MARK, 0, 1);
    if (share > .005) {
      var tint = SC.fill >= 1 ? GREEN : SC.shown < 0 ? MINT : CORAL;
      rrect(c, bx, by, Math.max(bh, bw * share), bh, bh / 2); c.fillStyle = tint; c.fill();
      if (SC.fill >= 1) { c.fillStyle = 'rgba(255,255,255,' + (.25 + .25 * Math.sin(clock * 6)) + ')'; c.fill(); }
    }
    var mark = bx + bw * MARK;
    c.fillStyle = IVORY; c.fillRect(mark - 1.5 * hs, by - 4 * hs, 3 * hs, bh + 8 * hs);
    poly(c, [mark - 6 * hs, by - 10 * hs, mark + 6 * hs, by - 10 * hs, mark, by - 3 * hs], IVORY);
    txt(c, L('thrust') + ' ' + (SC.shown < 0 ? '–' : SC.shown) + ' / ' + SC.need, bx, by - 8 * hs, 13.5 * hs, { al: 'left', w: 700, c: IVORY });
    /* Das Hindernis trägt Namen und Stärke. */
    if (SC.presence > 0) {
      var title = L(SC.kind), num = String(SC.need), size = 15 * hs;
      c.font = font(size, false, 700); var nw = c.measureText(title).width;
      c.font = font(size * 1.2, false, 800); var vw = c.measureText(num).width;
      var wide = nw + vw + 30 * hs, clear = SC.presence * clamp(1 + SC.drift / 260, 0, 1);
      var x = clamp(M.spot + SC.drift * M.kb - wide / 2, S.x + 8, S.x + S.w - 8 - wide);
      var top = Math.max(S.y + 50, M.water - 170 * hazardScale() - 34 * hs);
      rrect(c, x, top, wide, 26 * hs, 13 * hs); c.fillStyle = 'rgba(7,38,48,' + (.87 * clear) + ')'; c.fill();
      txt(c, title, x + 11 * hs, top + 18 * hs, size, { al: 'left', w: 700, c: IVORY, a: clear });
      txt(c, num, x + 19 * hs + nw, top + 19 * hs, size * 1.2, { al: 'left', w: 800, c: GOLD, a: clear });
    }
    c.restore();
  }
  function burst(broken) {
    var kb = M.kb, u = kb * 1.15, bx = M.home + (SC.lunge + BOW - 30) * kb, by = M.water - 14 * kb, bad = broken > 0, i;
    SC.bad = bad; SC.flash = bad ? .42 : .3; tw(SC, { flash: 0 }, .4);
    for (i = 0; i < (bad ? 30 : 26); i++) SC.sparks.push({ x: bx + rr(-40, 60) * u, y: by + rr(-10, 16) * u, vx: rr(-430, 190) * u, vy: rr(-560, -150) * u, fall: 620 * u, life: rr(.5, .95), age: 0, size: rr(4, 11) * u * 1.3, tint: [CREAM, FOAM, '#fff9cf'][i % 3] });
    for (i = 0; i < broken * 2; i++) SC.sparks.push({ x: bx + rr(-90, 10) * u, y: by + rr(-50, 0) * u, vx: rr(-520, -60) * u, vy: rr(-640, -300) * u, fall: 760 * u, life: rr(.7, 1.05), age: 0, size: rr(12, 22) * u, turn: rr(-11, 11), tint: [IVORY, '#b33024', '#a0603a'][i % 3] });
  }
  /* Die Fahrt gegen das Hindernis, wenn das Blatt gezählt ist. after: der Rumpf, der bleibt. */
  function sail(power, loss, hpAfter) {
    var kb = M.kb, reach = Math.max(60, (M.spot - M.home) / kb - BOW - 120), past = -((M.spot - S.x) / kb + 420);
    SC.shown = power; SC.fill = 0;
    tw(SC, { fill: power / SC.need }, .45);
    tw(SC, { steam: 4.5 }, .2);
    tw(SC, { lunge: -26 }, .16);
    if (SC.lit.length) { tw(SC, { glow: 1 }, .16, { delay: .1, ease: 'back' }); tw(SC, { glow: 0 }, .45, { delay: HIT + .1 }); }
    play('sail', 1);
    if (loss <= 0) {
      SYN.whistle(.02, power >= SC.need * 1.6);
      tw(SC, { lunge: reach * .55 }, HIT - .16, { delay: .16, ease: 'in' });
      tw(SC, { heel: -3.5 }, .3, { delay: .16 });
      tw(SC, { drift: past }, .8, { delay: HIT - .22, ease: 'inq' });
      after(HIT, function () { burst(0); SYN.splash(0, .5); });
      tw(SC, { heel: 0 }, .5, { delay: HIT + .1, ease: 'back' });
      tw(SC, { lunge: 0 }, .75, { delay: HIT + .1 });
      tw(SC, { steam: 1.4 }, .5, { delay: HIT + .5 });
    } else {
      tw(SC, { lunge: reach }, HIT - .16, { delay: .16, ease: 'in' });
      after(HIT, function () { burst(Math.min(loss, 6)); play('damage', 1); SYN.crack(); SC.hp = hpAfter; SC.jolt = 1; tw(SC, { jolt: 0 }, .45); });
      tw(SC, { steam: .5 }, .1, { delay: HIT });
      tw(SC, { planks: hpAfter }, .45, { delay: HIT, ease: 'inq' });
      tw(SC, { heel: 6 }, .1, { delay: HIT });
      tw(SC, { heel: 0 }, .6, { delay: HIT + .1, ease: 'elastic' });
      tw(SC, { lunge: reach - 120 }, .28, { delay: HIT });
      tw(SC, { drift: past }, .7, { delay: HIT + .32, ease: 'inq' });
      tw(SC, { lunge: 0 }, .6, { delay: HIT + .4 });
      tw(SC, { steam: 1.4 }, .4, { delay: HIT + .45 });
    }
    after(HIT + .95, function () { SC.presence = 0; });
  }

  /* ---------- Tisch: Hintergrund, Knopf, Beschriftung ---------- */
  var zones = [];
  function zone(x, y, w, h, fn) { zones.push({ x: x, y: y, w: w, h: h, fn: fn }); }
  function drawPanel(c) {
    var grad = c.createLinearGradient(0, PANEL.y, 0, PANEL.y + PANEL.h);
    grad.addColorStop(0, '#12494a'); grad.addColorStop(.55, '#0c3340'); grad.addColorStop(1, '#071f2b');
    c.fillStyle = grad; c.fillRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    c.fillStyle = 'rgba(255,206,114,.55)';
    if (land) c.fillRect(PANEL.x, 0, 1.5, H); else c.fillRect(0, PANEL.y, W, 1.5);
  }
  var btnDown = 0;
  function button(c, x, y, w, h, label, on, fn) {
    var press = btnDown > 0 ? 3 : 0, pulse = on ? .5 + .5 * Math.sin(clock * 5) : 0;
    if (on) {
      rrect(c, x - 5 - pulse * 4, y - 5 - pulse * 4, w + 10 + pulse * 8, h + 14 + pulse * 8, 26); c.fillStyle = 'rgba(255,206,114,' + (.1 + .1 * pulse) + ')'; c.fill();
      rrect(c, x, y + 6, w, h, 20); c.fillStyle = '#a8642f'; c.fill();
      rrect(c, x, y + press, w, h, 20); c.fillStyle = GOLD; c.fill();
      rrect(c, x + 3, y + press + 3, w - 6, h * .42, 16); c.fillStyle = 'rgba(255,255,255,.22)'; c.fill();
      txt(c, label, x + w / 2, y + press + h / 2 + 9, 27, { w: 800, c: '#0b1f2a', max: w - 40 });
      zone(x, y, w, h + 6, fn);
    } else {
      rrect(c, x, y, w, h, 20); c.fillStyle = 'rgba(9,42,52,.75)'; c.fill(); c.strokeStyle = '#2f6a66'; c.lineWidth = 1.5; c.stroke();
      txt(c, label, x + w / 2, y + h / 2 + 9, 27, { w: 700, c: MINT, a: .55, max: w - 40 });
    }
  }
  function pressButton() { btnDown = 1; after(.12, function () { btnDown = 0; }); }
  function divider(c, y, label, a) {
    c.font = font(15, false, 700);
    if ('letterSpacing' in c) c.letterSpacing = '1.6px';
    var w = c.measureText(label).width + 28;
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.fillStyle = rgba('#4f8a84', .6 * a);
    c.fillRect(28, y - 5, (TW - 56 - w) / 2, 1.2); c.fillRect(TW - 28 - (TW - 56 - w) / 2, y - 5, (TW - 56 - w) / 2, 1.2);
    txt(c, label, TW / 2, y, 15, { w: 700, c: GOLD, ls: 1.6, a: a });
  }

  /* ---------- Auswertung eines Blatts: Karten in die Reihe, Name, Schub, Boni, Fahrt ---------- */
  var SP = null, best = { type: -1, thrust: 0 }, total = 0;
  /* o: cards (Kartenobjekte, zählende zuerst), type, bonuses [{id, label, val}], need, hp, rowY, onBonus(i), done(result) */
  function score(o) {
    var base = VALUES[o.type], sum = base, used = USED[o.type], e = epoch, rowY = o.rowY === undefined ? 58 : o.rowY;
    (o.bonuses || []).forEach(function (b) { sum += b.val; });
    var loss = Math.max(0, o.need - sum), hpAfter = Math.max(1, o.hp - loss), big = o.type >= 6;
    SP = { name: handName(o.type), nameS: 2.6, nameA: 0, num: 0, numA: 0, pop: 0, chips: [], verdict: '', sub: '', vA: 0, good: loss === 0, a: 1, rowY: rowY, big: big };
    o.cards.forEach(function (k, i) {
      k.z = 20 + i; k.badge = ''; k.frame = 0;
      tw(k, { x: 33 + i * 96, y: rowY + Math.abs(i - 2) * 5, sc: .9, rot: (i - 2) * .04, lift: 0, a: 1 }, .36, { delay: i * .04, ease: 'out' });
      after(i * .04, function () { play('card', .8, 1 + i * .04); });
    });
    SYN.whoosh(0, .14);
    var t = .5;
    o.cards.forEach(function (k, i) {
      if (i < used) {
        after(t + i * .11, function () { k.lit = 1; k.pop = .16; tw(k, { pop: 0 }, .3, { ease: 'back' }); SYN.tick(i + (o.type >= 4 ? 2 : 0), .5); });
      } else tw(k, { dim: 1 }, .25, { delay: t });
    });
    t += used * .11 + .14;
    after(t, function () {
      tw(SP, { nameS: 1 }, .24, { ease: 'back' }); tw(SP, { nameA: 1 }, .1);
      SYN.slam(big); duck(.35, .7); shake(big ? 1 : .55);
      if (big) { SYN.sparkle(.1); confetti(toScreen(TW / 2, rowY + 150), 18, .6); }
    });
    t += .34;
    var stepT = Math.min(.075, .5 / base);
    after(t, function () { tw(SP, { numA: 1 }, .12); });
    for (var v = 1; v <= base; v++) (function (v) {
      after(t + v * stepT, function () { SP.num = v; SP.pop = .18; tw(SP, { pop: 0 }, .16); SYN.tick(Math.round(v / base * 8), .34); });
    })(v);
    t += base * stepT + .3;
    (o.bonuses || []).forEach(function (b, i) {
      after(t, function () {
        var chip = { label: '+' + b.val + ' ' + b.label, a: 0, s: 1.5 };
        SP.chips.push(chip); tw(chip, { a: 1, s: 1 }, .22, { ease: 'back' });
        SP.num += b.val; SP.pop = .36; tw(SP, { pop: 0 }, .28, { ease: 'back' });
        SYN.coin(i + 1); shake(.4 + i * .15);
        SC.lit = [b.id]; SC.glow = 1; tw(SC, { glow: 0 }, .4, { delay: .1 });
        if (o.onBonus) o.onBonus(i, b);
      });
      t += .44;
    });
    if ((o.bonuses || []).length) t += .1;
    after(t, function () {
      SC.lit = (o.bonuses || []).map(function (b) { return b.id; });
      sail(sum, loss, hpAfter);
      if (sum > best.thrust) best = { type: o.type, thrust: sum };
      total += sum;
    });
    after(t + HIT, function () {
      SP.verdict = loss ? L('short', loss) : L('beaten');
      SP.sub = loss ? '−' + (o.hp - hpAfter) + ' ' + L('hull') : sum + ' ' + L('thrust') + ' · ' + L(SC.kind) + ' ' + o.need;
      tw(SP, { vA: 1 }, .2);
      if (!loss) { play('win', .55); confetti({ x: M.spot, y: M.water - 30 * M.hs }, big ? 26 : 12, .8); }
    });
    after(t + HIT + 1.25, function () { if (e === epoch && o.done) o.done({ thrust: sum, loss: loss, hp: hpAfter, type: o.type }); });
  }
  function scoreOut(cb) { if (!SP) { if (cb) cb(); return; } tw(SP, { a: 0 }, .22, { done: function () { SP = null; if (cb) cb(); } }); }
  function drawScore(c) {
    if (!SP) return;
    var y = SP.rowY + 190;
    c.save(); c.globalAlpha *= SP.a;
    if (SP.nameA > 0) {
      c.save(); c.translate(TW / 2, y); c.scale(SP.nameS, SP.nameS);
      txt(c, SP.name, 0, 0, 52, { d: true, c: GOLD, a: SP.nameA, max: 490, stroke: 'rgba(6,26,36,.9)', sw: 9 });
      c.restore();
    }
    if (SP.numA > 0) {
      c.save(); c.translate(TW / 2, y + 88); c.scale(1 + SP.pop, 1 + SP.pop);
      txt(c, SP.num, 0, 0, 88, { d: true, c: '#ff9a7a', a: SP.numA, stroke: 'rgba(6,26,36,.9)', sw: 10 });
      c.restore();
      txt(c, L('thrust').toUpperCase(), TW / 2, y + 114, 17, { w: 800, c: MINT, ls: 2, a: SP.numA });
    }
    var cy = y + 146;
    SP.chips.forEach(function (chip) {
      c.save(); c.translate(TW / 2, cy); c.scale(chip.s, chip.s);
      txt(c, chip.label, 0, 0, 20, { w: 800, c: GOLD, a: chip.a, max: 470 });
      c.restore(); cy += 27;
    });
    if (SP.vA > 0) {
      txt(c, SP.verdict, TW / 2, cy + 14, 25, { w: 800, c: SP.good ? GREEN : CORAL, a: SP.vA, max: 490 });
      txt(c, SP.sub, TW / 2, cy + 40, 16.5, { w: 600, c: SP.good ? MINT : CORAL, a: SP.vA, max: 490 });
    }
    c.restore();
  }

  /* ---------- Effekte über allem: Konfetti, fliegende Bilder, Wackeln, Texte ---------- */
  var fx = [], fliers = [], floats = [], jolt = 0;
  function shake(v) { jolt = Math.max(jolt, v); }
  function confetti(at, n, power) {
    for (var i = 0; i < n; i++) {
      var ang = rr(-PI, 0), sp = rr(120, 420) * (power || 1) * Math.max(.6, T.s);
      fx.push({ x: at.x, y: at.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 80, g: 620, life: rr(.8, 1.5), age: 0, size: rr(4, 8) * Math.max(.7, T.s), rot: rr(0, TAU), vr: rr(-9, 9), color: [GOLD, CREAM, '#ff9a7a', GREEN, '#64bba9'][i % 5], round: i % 3 === 0 });
    }
  }
  /* Ein Bild (oder Ausschnitt) fliegt in Bildschirmpunkten. o: img, sx, sy, sw, sh, from, to, size, size2, dur, done */
  function fly(o) {
    var f = { img: o.img, src: o.src, x: o.from.x, y: o.from.y, size: o.size, a: 1, rot: 0, lift: 0 };
    fliers.push(f);
    tw(f, { x: o.to.x, y: o.to.y, size: o.size2 || o.size }, o.dur || .55, { ease: 'io', delay: o.delay || 0, done: function () { fliers.splice(fliers.indexOf(f), 1); if (o.done) o.done(); } });
    tw(f, { lift: 1 }, (o.dur || .55) / 2, { ease: 'outq', delay: o.delay || 0 });
    tw(f, { lift: 0 }, (o.dur || .55) / 2, { ease: 'inq', delay: (o.delay || 0) + (o.dur || .55) / 2 });
  }
  function floatText(s, x, y, color, size) {
    var f = { s: s, x: x, y: y, a: 1, color: color || GOLD, size: size || 24, sc: 1.6 };
    floats.push(f);
    tw(f, { sc: 1 }, .2, { ease: 'back' });
    tw(f, { y: y - 46 }, .9, { ease: 'out' });
    tw(f, { a: 0 }, .3, { delay: .65, done: function () { floats.splice(floats.indexOf(f), 1); } });
  }
  function drawFx(c, dt) {
    fliers.forEach(function (f) {
      var s = f.size, y = f.y - f.lift * 46 * Math.max(.7, T.s);
      c.save(); c.translate(f.x, y);
      if (f.src) c.drawImage(f.img, f.src[0], f.src[1], f.src[2], f.src[3], -s / 2, -s / 2, s, s);
      else c.drawImage(f.img, -s / 2, -s / 2, s, s);
      c.restore();
    });
    for (var i = 0; i < fx.length; i++) {
      var p = fx[i]; p.age += dt;
      if (p.age >= p.life) { fx.splice(i, 1); i--; continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      var a = Math.min(1, (p.life - p.age) * 3);
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = a; c.fillStyle = p.color;
      if (p.round) { c.beginPath(); c.arc(0, 0, p.size * .55, 0, TAU); c.fill(); } else c.fillRect(-p.size, -p.size * .45, p.size * 2, p.size * .9);
      c.restore();
    }
  }
  function drawFloats(c) {
    floats.forEach(function (f) {
      c.save(); c.translate(f.x, f.y); c.scale(f.sc, f.sc);
      txt(c, f.s, 0, 0, f.size, { w: 800, c: f.color, a: f.a, stroke: 'rgba(6,26,36,.85)', sw: 5 });
      c.restore();
    });
  }

  /* ---------- Zeigefinger: zeigt den nächsten Zug und spielt ihn, wenn niemand tippt ---------- */
  var finger = { x: 0, y: 0, a: 0, press: 0, tx: 0, ty: 0, on: false, ring: 0 };
  var lastInput = 0, touched = false, autoBusy = false, autoAt = 0;
  function drawFinger(c) {
    if (finger.a <= .01) return;
    var s = Math.max(.62, Math.min(1.05, T.s * 1.15)), bob = finger.on && !autoBusy ? Math.sin(clock * 5.2) * 5 : 0;
    c.save(); c.globalAlpha = finger.a;
    if (finger.ring > 0) { c.beginPath(); c.arc(finger.x, finger.y, (1 - finger.ring) * 34 * s + 8, 0, TAU); c.strokeStyle = rgba(GOLD, finger.ring); c.lineWidth = 4 * s; c.stroke(); }
    c.translate(finger.x, finger.y + bob * s + (1 - finger.press) * 10 * s);
    c.rotate(-.3); c.scale(s * (1 - finger.press * .08), s * (1 - finger.press * .08));
    c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = '#0b1f2a'; c.fillStyle = IVORY;
    c.beginPath();
    c.moveTo(-9, 8); c.quadraticCurveTo(-9, -1, 0, -1); c.quadraticCurveTo(9, -1, 9, 8);
    c.lineTo(9, 30); c.quadraticCurveTo(15, 24, 21, 30); c.quadraticCurveTo(27, 26, 32, 33); c.quadraticCurveTo(39, 31, 41, 40);
    c.lineTo(41, 62); c.quadraticCurveTo(40, 82, 20, 84); c.lineTo(8, 84); c.quadraticCurveTo(-6, 82, -14, 66);
    c.lineTo(-25, 46); c.quadraticCurveTo(-28, 37, -19, 37); c.quadraticCurveTo(-13, 37, -9, 46); c.closePath();
    c.fill(); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.moveTo(9, 30); c.lineTo(9, 44); c.moveTo(21, 31); c.lineTo(21, 45); c.moveTo(32, 34); c.lineTo(32, 46); c.stroke();
    c.restore();
  }
  function stepFinger(dt) {
    if (ended || !ad || !ad.next) { finger.a = Math.max(0, finger.a - dt * 5); return; }
    var idle = clock - lastInput, n = autoBusy ? null : ad.next();
    var hintAfter = touched ? 5 : 1.7, autoAfter = QA ? .45 : 6.5;
    if (n && !autoBusy) {
      var p = toScreen(n.x, n.y);
      finger.tx = p.x; finger.ty = p.y;
      if (idle > hintAfter) {
        if (!finger.on) { finger.on = true; if (finger.a < .05) { finger.x = p.x + 60 * T.s; finger.y = p.y + 90 * T.s; } }
      } else finger.on = false;
      if ((!touched || QA) && idle > autoAfter && clock > autoAt) {
        autoBusy = true; finger.on = true;
        var e = epoch;
        after(QA ? .12 : .42, function () {
          if (!autoBusy || (touched && !QA)) return;
          if (e !== epoch) { autoBusy = false; return; }
          finger.press = 1; finger.ring = 1; tw(finger, { press: 0 }, .25, { delay: .1 }); tw(finger, { ring: 0 }, .45);
          n.fn();
          autoAt = clock + (QA ? .25 : .75); autoBusy = false;
        });
      }
    } else if (!autoBusy) finger.on = false;
    finger.a = clamp(finger.a + (finger.on ? dt * 5 : -dt * 6), 0, 1);
    var kf = 1 - Math.pow(.0005, dt);
    finger.x = lerp(finger.x, finger.tx, kf); finger.y = lerp(finger.y, finger.ty, kf);
  }

  /* ---------- Endkarte ---------- */
  function finish(o) {
    if (ended) return;
    ended = true;
    cleared(o.extra);
    var e = epoch;
    after(o.wait === undefined ? 1.95 : o.wait, function () {
      if (e !== epoch) return;
      $('r-stat').textContent = o.stat || '';
      $('r-pitch').textContent = o.pitch || '';
      $('result').classList.add('in');
    });
  }
  function cheer() {
    play('win', 1); SYN.fanfare(.05); SYN.whistle(.5, true); duck(.4, 1.6);
    for (var i = 0; i < 4; i++) (function (i) { after(i * .22, function () { confetti({ x: W * (.2 + .2 * i), y: H * .42 }, 26, 1.1); }); })(i);
  }
  function restart() {
    $('result').classList.remove('in');
    clearTime(); ended = false; SP = null; fx.length = 0; fliers.length = 0; floats.length = 0; jolt = 0;
    best = { type: -1, thrust: 0 }; total = 0; autoBusy = false; finger.on = false; finger.a = 0;
    lastInput = clock; touched = false;
    ad.reset();
  }

  /* ---------- Schleife ---------- */
  var ad = null, last = 0, frames = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (paused || document.hidden) { last = 0; return; }
    if (last && now - last < (ended && $('result').classList.contains('in') ? 80 : 15)) return;
    var dt = last ? Math.min(.09, (now - last) / 1000) : 0;
    last = now;
    dt *= SPEED;
    if (SP && SP.quick && !SP.verdict) dt *= 2;
    advance(dt);
    draw(dt);
    if (++frames === 2) ready();
  }
  function advance(dt) {
    clock += dt;
    stepTime();
    spin += dt * 2.4 * SC.steam; flow += dt * (.7 + .5 * SC.steam); puffs += dt * (.45 + .55 * SC.steam);
    for (var i = 0; i < SC.sparks.length; i++) { SC.sparks[i].age += dt; if (SC.sparks[i].age >= SC.sparks[i].life) { SC.sparks.splice(i, 1); i--; } }
    jolt = Math.max(0, jolt - dt * 3.2);
    stepFinger(dt);
    if (ad && ad.step) ad.step(dt);
  }
  function draw(dt) {
    if (!W) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    drawScene(g);
    drawPanel(g);
    zones.length = 0;
    g.save();
    g.translate(T.x + Math.sin(clock * 67) * jolt * 7 * T.s, T.y + Math.cos(clock * 79) * jolt * 7 * T.s); g.scale(T.s, T.s);
    ad.draw(g);
    drawFloats(g);
    g.restore();
    drawFx(g, dt);
    drawFinger(g);
  }
  function pointer(ev) {
    ev.preventDefault();
    if (ended || paused || document.hidden || ev.isPrimary === false || ev.button > 0) return;
    wake();
    lastInput = clock; touched = true; finger.on = false; autoBusy = false;
    var r = cv.getBoundingClientRect(), p = toTable(ev.clientX - r.left, ev.clientY - r.top);
    for (var i = zones.length - 1; i >= 0; i--) {
      var z = zones[i];
      if (p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) { z.fn(p); return; }
    }
    // Tapping the score speeds up this tally only.
    if (SP && !SP.verdict) SP.quick = true;
    else if (ad.tap) ad.tap(p);
  }

  var E = window.SE = {
    AD: AD, L: L, TEXT: TEXT, handName: handName, TW: TW, TH: TH, IMG: IMG, QA: QA,
    clamp: clamp, lerp: lerp, rr: rr, tw: tw, after: after,
    play: play, SYN: SYN, duck: duck,
    Card: Card, drawCard: drawCard, drawCards: drawCards, inCard: inCard,
    rank: rank, classify: classify, arranged: arranged, VALUES: VALUES, USED: USED,
    txt: txt, rrect: rrect, poly: poly, disc: disc, rgba: rgba, button: button, pressButton: pressButton, divider: divider, zone: zone,
    COLORS: { DARK: DARK, RED: RED, GOLD: GOLD, IVORY: IVORY, MINT: MINT, CORAL: CORAL, GREEN: GREEN, CREAM: CREAM },
    sceneReset: sceneReset, hazardIn: hazardIn, preview: preview, scene: function () { return SC; }, metrics: function () { return M; },
    score: score, scoreOut: scoreOut, drawScore: drawScore, scoring: function () { return !!SP; },
    confetti: confetti, fly: fly, floatText: floatText, shake: shake, toScreen: toScreen, cheer: cheer, finish: finish,
    best: function () { return best; }, total: function () { return total; }, now: function () { return clock; },
    epoch: function () { return epoch; },
    start: function (make) {
      Object.keys(make.text || {}).forEach(function (k) { TEXT[k] = make.text[k]; });
      Promise.all([loadImages(), loadFonts()]).then(function () {
        var icon = 'url(' + DATA.img.icon + ')';
        $('brand').firstElementChild.style.backgroundImage = icon; $('r-icon').style.backgroundImage = icon;
        $('cta-top').firstElementChild.textContent = L('play'); $('cta-top').setAttribute('aria-label', L('cta'));
        $('r-cta').textContent = L('cta'); $('r-again').textContent = L('again');
        $('ad').textContent = L('ad'); $('snd').setAttribute('aria-label', L('sound'));
        document.title = 'Tile Reef – Stromauf Poker · ' + L('cta');
        setSound(soundOn);
        layout();
        sceneReset(8);
        ad = make.create(E);
        ad.reset();
        cv.addEventListener('pointerdown', pointer);
        window.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        $('snd').addEventListener('click', function () { wake(); setSound(!soundOn); });
        $('cta-top').addEventListener('click', openStore); $('r-cta').addEventListener('click', openStore);
        $('r-again').addEventListener('click', function () { wake(); play('tap', 1); restart(); touched = true; });
        window.addEventListener('resize', layout);
        document.addEventListener('visibilitychange', function () { if (document.hidden) { if (ctx) ctx.suspend(); } else if (!paused && ctx) ctx.resume().catch(function () {}); last = 0; });
        window.addEventListener('pagehide', function () { if (ctx) ctx.suspend(); });
        window.addEventListener('message', function (ev) {
          if (ev.source !== parent) return;
          var m = ev.data;
          try { if (typeof m === 'string') m = JSON.parse(m); } catch (e) { return; }
          if (!m) return;
          if (m.type === 'wm:mute') { wmTold = true; setSound(!m.muted); if (!m.muted && !paused) wake(); }
          if (m.type === 'wm:pause') { paused = true; if (ctx) ctx.suspend(); }
          if (m.type === 'wm:resume') { paused = false; last = 0; if (ctx && !document.hidden) ctx.resume().catch(function () {}); }
        });
        setTimeout(ready, 300);
        requestAnimationFrame(frame);
        window.__ppQA = {
          state: function () { var s = ad.qa ? ad.qa() : {}; s.ad = AD; s.clock = Math.round(clock * 10) / 10; s.ended = ended; s.cleared = clearedSent; s.lang = lang; s.sounds = Object.keys(buffers).length; s.soundOn = soundOn; s.paused = paused; s.land = land; return s; },
          advance: function (sec) { for (var t = 0; t < sec; t += 1 / 60) advance(1 / 60); draw(0); },
          next: function () { var n = !ended && ad.next ? ad.next() : null; if (!n) return null; var p = toScreen(n.x, n.y); return { x: p.x, y: p.y }; },
          audio: function () { return ctx ? ctx.state : "none"; },
          restart: restart
        };
      });
    }
  };
})();
