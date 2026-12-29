/* Gezinkt – gemeinsamer Unterbau der drei spielbaren Anzeigen (com.patrickuhl.luckycatch).
   Karten, Kerze, Knöpfe und Farben sind Portierungen von godot/ui/components/art.gd. Zeit, Klang und Brücke stammen aus
   playables/src/stromauf/engine.js. Gezeichnet wird in Einheiten: 540 breit im Hochformat, 620 hoch im Querformat. */
(function () {
  'use strict';
  var DATA = /*__DATA__*/null;
  var AD = DATA.ad, GAME = 'gezinkt-' + AD, R = GZ_RULES, TEXT = GZ_TEXT;
  var STORE = 'https://play.google.com/store/apps/details?id=com.patrickuhl.luckycatch';
  var Q = new URLSearchParams(location.search);
  var QA = Q.get('qa') === 'auto';
  var SPEED = Math.max(.1, parseFloat(Q.get('speed')) || 1);
  var LANGS = ['de', 'en', 'es', 'fr', 'it', 'nl', 'pt'];
  var lang = (Q.get('lang') || navigator.language || 'en').toLowerCase().split(/[-_]/)[0];
  if (LANGS.indexOf(lang) < 0) lang = 'en';
  var LI = LANGS.indexOf(lang);
  document.documentElement.lang = lang;
  var $ = function (id) { return document.getElementById(id); };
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
    play('ui_tap', 1);
    if (send({ type: 'wm:cta', url: STORE })) return;
    var w = window;
    if (w.mraid && w.mraid.open) { w.mraid.open(STORE); return; }
    if (w.FbPlayableAd && w.FbPlayableAd.onCTAClick) { w.FbPlayableAd.onCTAClick(); return; }
    if (w.dapi && w.dapi.openStoreUrl) { w.dapi.openStoreUrl(); return; }
    window.open(STORE, '_blank', 'noopener');
  }

  /* ---------- Ton: Klänge und Musik des Spiels, dazu wenige erzeugte Akzente. In der App sofort, im Browser erst nach der ersten Berührung. ---------- */
  var ctx = null, master = null, sfxBus = null, musicBus = null, buffers = {}, soundOn = Q.get('muted') !== '1', musicNode = null, noiseBuf = null;
  var MUSIC = .55;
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
    musicBus.gain.setTargetAtTime(MUSIC, ctx.currentTime, .6);
  }
  function duck(depth, hold) {
    if (!ctx) return;
    var t = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setTargetAtTime(MUSIC * depth, t, .04);
    musicBus.gain.setTargetAtTime(MUSIC, t + hold, .35);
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
    /* Wucht beim Aufdecken */
    slam: function (big) {
      tone(42, big ? .5 : .34, 'sine', big ? 1 : .8, 0, { f0: big ? 190 : 150, bend: .16 });
      noise(.16, big ? .5 : .32, 0, { type: 'lowpass', f0: 900, f1: 200 });
      if (big) { tone(84, .42, 'triangle', .35, 0, { f0: 240, bend: .2 }); }
      if (navigator.vibrate) try { navigator.vibrate(big ? [28, 30, 40] : 22); } catch (e) {}
    },
    whoosh: function (delay, vol) { noise(.2, vol || .16, delay, { f0: 500, f1: 2600, q: 1.4, attack: .05 }); },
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
  /* ---------- Bilder und Schriften ---------- */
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

  /* ---------- Aufteilung. Hochformat: Gegner oben (A), Tisch unten (B). Querformat: links und rechts. ---------- */
  var cv = $('cv'), g = cv.getContext('2d'), dpr = 1, W = 0, H = 0;
  var BH = 620, AMIN = 300;
  var V = { s: 1, w: 540, h: 960, land: false, A: { x: 0, y: 0, w: 540, h: 340 }, B: { x: 0, y: 340, w: 540, h: 620 } };
  function layout() {
    W = window.innerWidth; H = window.innerHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(1400000 / (W * H)));
    last = 0;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    V.land = W > H * 1.12;
    if (V.land) {
      V.s = Math.min(H / BH, W * .52 / 540);
      V.w = W / V.s; V.h = H / V.s;
      V.B = { x: V.w - 548, y: (V.h - BH) / 2, w: 540, h: BH };
      V.A = { x: 0, y: 0, w: V.w - 548, h: V.h };
    } else {
      V.s = Math.min(W / 540, H / (BH + AMIN));
      V.w = W / V.s; V.h = H / V.s;
      V.B = { x: (V.w - 540) / 2, y: V.h - BH, w: 540, h: BH };
      V.A = { x: 0, y: 0, w: V.w, h: V.h - BH };
    }
    /* Im Duell quer: Tonknopf links vom Tisch, damit er keine Karte verdeckt */
    $('top').style.right = V.land && AD !== 'falschspieler' ? Math.round(W - V.A.w * V.s) + 'px' : '0';
    scenes = {};
  }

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
    c.fillStyle = o.c || CREAM; c.fillText(s, x, y);
    c.globalAlpha = prev;
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    return size;
  }

  /* ---------- Karten: 100 × 146, alle Zeichen als Vektoren (card.gd) ---------- */
  /* ---------- Farben und Karten: 100 × 140 Einheiten ---------- */
  var INK = '#06141c', NIGHT = '#0d232b', PLUM = '#183942', GOLD = '#ffbf4d', HONEY = '#cb8840', CREAM = '#ffe6b5', MUTED = '#bdc9c3', ROSE = '#ff8f70', JADE = '#89dfc2';
  var SUITC = { s: '#101c27', h: '#bb2f27', d: '#1a5891', c: '#12604e' };
  function star(c, x, y, r, color) { poly(c, [x, y - r, x + r * .23, y - r * .2, x + r * .7, y, x + r * .23, y + r * .2, x, y + r, x - r * .23, y + r * .2, x - r * .7, y, x - r * .23, y - r * .2], color); }
  function suit(c, k, x, y, r, color) {
    if (k === 's') {
      poly(c, [x, y - r, x + r * .88, y, x - r * .88, y], color);
      disc(c, x - r * .42, y + r * .1, r * .48, color); disc(c, x + r * .42, y + r * .1, r * .48, color);
      poly(c, [x, y, x + r * .36, y + r, x - r * .36, y + r], color);
    } else if (k === 'h') {
      disc(c, x - r * .43, y - r * .33, r * .53, color); disc(c, x + r * .43, y - r * .33, r * .53, color);
      poly(c, [x - r * .9, y - r * .08, x + r * .9, y - r * .08, x, y + r], color);
    } else if (k === 'd') poly(c, [x, y - r, x + r * .77, y, x, y + r, x - r * .77, y], color);
    else {
      disc(c, x, y - r * .48, r * .48, color); disc(c, x - r * .45, y + r * .12, r * .49, color); disc(c, x + r * .45, y + r * .12, r * .49, color);
      poly(c, [x, y - r * .2, x + r * .37, y + r, x - r * .37, y + r], color);
    }
  }
  function rankText(code) {
    var r = code[0];
    if (r === 'T') return '10';
    return lang === 'de' ? ({ J: 'B', Q: 'D' }[r] || r) : r;
  }
  var faces = {}, FS = 3;
  /* Vorderseite, einmal gezeichnet und dann als Bild verwendet */
  function face(code) {
    if (faces[code]) return faces[code];
    var o = document.createElement('canvas'), c, col = SUITC[code[1]], t = rankText(code);
    o.width = 100 * FS; o.height = 140 * FS; c = o.getContext('2d'); c.scale(FS, FS);
    rrect(c, 1, 1, 98, 138, 7); c.fillStyle = '#ffebc4'; c.fill(); c.strokeStyle = '#cc965c'; c.lineWidth = 2; c.stroke();
    rrect(c, 5, 5, 90, 130, 5); c.strokeStyle = '#d4a669'; c.lineWidth = 1; c.stroke();
    txt(c, t, 20, 30, 25, { d: true, c: col, max: 28 }); suit(c, code[1], 45, 21, 10, col);
    txt(c, t, 50, 83, 50, { d: true, c: col, max: 74 }); suit(c, code[1], 50, 108, 18, col);
    star(c, 14, 126, 5.5, HONEY); star(c, 86, 126, 5.5, HONEY);
    return faces[code] = o;
  }
  var backCv = null;
  function back() {
    if (backCv) return backCv;
    var o = document.createElement('canvas'), c;
    o.width = 100 * FS; o.height = 140 * FS; c = o.getContext('2d'); c.scale(FS, FS);
    rrect(c, 1, 1, 98, 138, 7); c.fillStyle = '#7e3227'; c.fill(); c.save(); c.clip();
    c.drawImage(IMG.back, 2.5, 2.5, 95, 135); c.restore();
    rrect(c, 1, 1, 98, 138, 7); c.strokeStyle = '#cc965c'; c.lineWidth = 2; c.stroke();
    return backCv = o;
  }
  /* Marke auf der Rückseite: Wert und Farbe in der Ecke */
  function mark(c, code, big) {
    var k = big || 1, col = SUITC[code[1]];
    rrect(c, 1, 1, 62 * k, 37 * k, 7); c.fillStyle = '#fff1cb'; c.fill(); c.strokeStyle = HONEY; c.lineWidth = 1.5; c.stroke();
    txt(c, rankText(code), 19 * k, 28 * k, 27 * k, { d: true, c: col, max: 29 * k }); suit(c, code[1], 46 * k, 19.5 * k, 11.5 * k, col);
  }
  /* Karte: x, y = linke obere Ecke, w = Breite. flip 0 = Rückseite, 1 = Vorderseite. */
  function Card(code, x, y, w, o) {
    var k = { code: code, x: x, y: y, w: w, flip: 1, a: 1, rot: 0, lift: 0, lit: 0, dim: 0, marked: '', markA: 1, big: 1, z: 0 };
    Object.keys(o || {}).forEach(function (n) { k[n] = o[n]; });
    return k;
  }
  function drawCard(c, k) {
    if (k.a <= .01) return;
    var f = k.flip, sx = Math.max(.02, Math.abs(Math.cos(f * PI))), front = f > .5, u = k.w / 100;
    c.save(); c.globalAlpha *= k.a;
    c.translate(k.x + k.w / 2, k.y + k.w * .7 - k.lift); c.rotate(k.rot); c.scale(u * sx, u); c.translate(-50, -70);
    rrect(c, 0, 5 + k.lift * .5 / u, 100, 140, 8); c.fillStyle = 'rgba(3,9,13,.5)'; c.fill();
    if (k.lit > 0) { rrect(c, -5, -5, 110, 150, 11); c.fillStyle = rgba(k.litC || JADE, k.lit); c.fill(); }
    c.drawImage(front ? face(k.code) : back(), 0, 0, 100, 140);
    if (!front && k.marked) { c.save(); c.globalAlpha *= k.markA; mark(c, k.marked, k.big); c.restore(); }
    if (k.dim > 0) { rrect(c, 0, 0, 100, 140, 7); c.fillStyle = 'rgba(6,20,28,' + k.dim + ')'; c.fill(); }
    c.restore();
  }
  function drawCards(c, list) { list.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (k) { drawCard(c, k); }); }

  /* ---------- Kerze: x = Mitte, y = Fuß, n = Lebenslicht (Zahl), show = gleitende Höhe ---------- */
  function Candle(n, total) { return { n: n, total: total, show: n, flame: n > 0 ? 1 : 0, pop: 0, smoke: 0, phase: Math.random() * 9 }; }
  function candle(c, k, x, y, u) {
    c.save(); c.translate(x, y); c.scale(u, u);
    var ht = 24 + 76 * Math.max(0, k.show) / k.total, top = -ht, fl = k.flame * (1 + .07 * Math.sin(clock * 9 + k.phase) + .05 * Math.sin(clock * 23 + k.phase * 2)), sway = Math.sin(clock * 3.1 + k.phase) * 3.4;
    if (fl > .03) {
      var gr = c.createRadialGradient(0, top - 26, 4, 0, top - 26, 88);
      gr.addColorStop(0, 'rgba(255,150,40,' + .42 * Math.min(1, fl) + ')'); gr.addColorStop(1, 'rgba(255,130,20,0)');
      c.fillStyle = gr; c.fillRect(-90, top - 116, 180, 180);
      var tear = function (w, h, col) {
        c.beginPath(); c.moveTo(-w, top - 20); c.bezierCurveTo(-w, top - 20 - h * .35, sway * .5 - w * .2, top - 20 - h * .6, sway, top - 20 - h * fl);
        c.bezierCurveTo(sway * .5 + w * .5, top - 20 - h * .55, w, top - 20 - h * .3, w, top - 20); c.arc(0, top - 20, w, 0, PI); c.closePath(); c.fillStyle = col; c.fill();
      };
      tear(15, 48, '#ff9c18'); tear(9.5, 29, '#fff29b'); disc(c, 0, top - 18, 5, '#fffbe4');
    }
    if (k.smoke > 0) for (var i = 0; i < 4; i++) { var p = (1 - k.smoke) * 1.4 + i * .16; if (p < 1) disc(c, Math.sin(p * 7 + i) * 9 * p, top - 14 - p * 74, 4 + p * 9, 'rgba(200,214,214,' + .32 * (1 - p) * k.smoke + ')'); }
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, top + 2); c.lineTo(-.5, top - 14); c.stroke();
    var box = function (bx, by, bw, bh, col, r) { rrect(c, bx, by, bw, Math.max(1, bh), r); c.fillStyle = col; c.fill(); };
    box(-28, top, 56, ht, '#ce6720', 7); box(-26, top, 43, ht, '#ffa820', 6); box(-18, top, 10, ht, '#ffcf55', 4); box(-28, top - 1, 56, 13, CREAM, 6);
    [23, 15, 34].forEach(function (d, i) { box(-26 + i * 18, top + 4, 11, Math.min(ht - 4, d), CREAM, 5); });
    box(-44, -5, 88, 13, '#964114', 6); box(-44, -6, 88, 7, GOLD, 4);
    var ps = 1 + k.pop * .5;
    c.save(); c.translate(0, 34); c.scale(ps, ps); txt(c, k.n, 0, 0, 34, { d: true, c: k.pop > .05 ? ROSE : CREAM, stroke: 'rgba(6,20,28,.85)', sw: 6 }); c.restore();
    c.restore();
  }
  /* Lebenslicht verlieren: Zahl springt, Kerze brennt herunter, bei 0 erlischt sie */
  function burn(k, by) {
    k.n = Math.max(0, k.n - by);
    k.pop = 1; tw(k, { pop: 0 }, .5);
    k.flame = 1.7; tw(k, { show: k.n }, .55, { ease: 'io' });
    play('candle_burn', 1);
    if (k.n > 0) tw(k, { flame: 1 }, .6);
    else { tw(k, { flame: 0 }, .3, { delay: .45 }); after(.6, function () { play('candle_out', 1.6); k.smoke = 1; tw(k, { smoke: 0 }, 1.6, { ease: 'lin' }); }); }
  }
  /* Eine Flamme fliegt vom Einsatz zur Kerze des Verlierers */
  var bolts = [];
  function bolt(from, to, done) {
    var b = { x: from.x, y: from.y, t: 0, trail: [] };
    bolts.push(b); play('raise', 1.2);
    tw(b, { x: to.x }, .42, { ease: 'in' }); tw(b, { y: to.y }, .42, { ease: 'inq', done: function () { bolts.splice(bolts.indexOf(b), 1); sparks(to.x, to.y, 16, GOLD); shake(.6); done(); } });
  }

  /* ---------- Hintergrund und Gegner ---------- */
  var scenes = {};
  function backdrop(c) {
    var im = IMG.tavern, k = Math.max(V.w / im.width, V.h / im.height), w = im.width * k, h = im.height * k;
    c.drawImage(im, (V.w - w) / 2, V.land ? (V.h - h) * .25 : 0, w, h);
    c.fillStyle = 'rgba(6,20,28,.36)'; c.fillRect(0, 0, V.w, V.h);
  }
  /* Porträt mit weichen Rändern, je Größe einmal vorbereitet. edge: welche Seiten auslaufen. */
  function soft(name, size, edge) {
    var key = name + Math.round(size) + edge, o = scenes[key];
    if (o) return o;
    var px = Math.round(size * V.s * dpr), c;
    o = document.createElement('canvas'); o.width = o.height = Math.max(2, Math.min(px, 1100)); px = o.width;
    c = o.getContext('2d'); c.drawImage(IMG[name], 0, 0, px, px); c.globalCompositeOperation = 'destination-in';
    var gr = c.createLinearGradient(0, 0, 0, px); gr.addColorStop(0, '#000'); gr.addColorStop(.66, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, px, px);
    if (edge.indexOf('r') >= 0) { gr = c.createLinearGradient(0, 0, px, 0); gr.addColorStop(0, '#000'); gr.addColorStop(.74, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, px, px); }
    return scenes[key] = o;
  }
  /* Gegner im Bereich A. f: { id, tell 0–1, hit 0–1 } */
  function foeArt(c, f, size, x, y) {
    var breathe = 1 + .008 * Math.sin(clock * 1.5), dx = f.hit ? Math.sin(clock * 60) * 9 * f.hit : 0, edge = V.land || size < V.w - 2 ? 'r' : '';
    c.save(); c.beginPath(); c.rect(V.A.x, V.A.y, V.A.w, V.A.h); c.clip();
    c.translate(x + size / 2 + dx, y + size); c.scale(breathe, breathe);
    c.drawImage(soft(f.id, size, edge), -size / 2, -size, size, size);
    if (f.tell > 0) { c.globalAlpha = f.tell; c.drawImage(soft(f.id + '_tell', size, edge), -size / 2, -size, size, size); c.globalAlpha = 1; }
    c.restore();
    var glow = .10 + .025 * Math.sin(clock * 7) + .02 * Math.sin(clock * 17), gr = c.createRadialGradient(V.A.x + V.A.w * .8, V.A.y + V.A.h * .8, 10, V.A.x + V.A.w * .8, V.A.y + V.A.h * .8, V.A.w * .8);
    gr.addColorStop(0, 'rgba(255,150,50,' + glow * 2 + ')'); gr.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = gr; c.fillRect(0, 0, V.w, V.h);
  }
  /* Maße des Gegnerbereichs: Karten und Kerze rechts unten, up = Anteil, um den das Gesicht nach oben rückt */
  function foePlaces() {
    var A = V.A, cw = V.land ? clamp(A.h * .22, 88, 128) : clamp(A.h * .205, 86, 108), base = A.y + A.h - 58, right = A.x + A.w - 14;
    return { cw: cw, y: base - cw * 1.4, base: base, cx: right - 48, c0: right - 106 - cw * 2 - 8, c1: right - 106 - cw,
      size: V.land ? Math.min(A.h, A.w) : Math.min(A.h * 1.04, A.w), u: clamp(cw / 112, .78, 1.05), up: V.land ? 0 : .085 };
  }
  function plate(c, s, x, y, size, o) {   /* kleine Plakette mit Text; o: c, bg, edge, max, al */
    o = o || {};
    c.font = font(size, o.d, 700);
    var w = Math.min(o.max || 400, c.measureText(s).width) + size * 1.4, h = size * 1.75, px = o.al === 'left' ? x : x - w / 2;
    rrect(c, px, y - h / 2, w, h, h / 2); c.fillStyle = o.bg || 'rgba(10,29,38,.92)'; c.fill(); c.lineWidth = 2; c.strokeStyle = o.edge || HONEY; c.stroke();
    txt(c, s, px + w / 2, y + size * .35, size, { d: o.d, w: 700, c: o.c || CREAM, max: o.max || 400 });
    return w;
  }

  /* ---------- Knöpfe ---------- */
  var zones = [], pressed = { id: '', t: 0 };
  function zone(x, y, w, h, fn, id) { zones.push({ x: x, y: y, w: w, h: h, fn: fn, id: id || '' }); }
  function octagon(c, x, y, w, h, cut, a, b) {
    c.beginPath(); c.moveTo(x + cut, y); c.lineTo(x + w - cut, y); c.lineTo(x + w, y + cut); c.lineTo(x + w, y + h - cut); c.lineTo(x + w - cut, y + h); c.lineTo(x + cut, y + h); c.lineTo(x, y + h - cut); c.lineTo(x, y + cut); c.closePath();
    var gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, a); gr.addColorStop(1, b); c.fillStyle = gr; c.fill();
  }
  /* style 1 = Gold, 2 = Rot, 3 = Grün */
  function button(c, id, s, sub, x, y, w, h, style, fn, icon) {
    var down = pressed.id === id && clock - pressed.t < .13 ? 4 : 0, ink = CREAM, tx = x + w / 2, room = w - 34;
    y += down;
    if (style === 1) {
      octagon(c, x, y + 7 - down, w, h, 17, INK, '#502610'); octagon(c, x, y, w, h, 17, '#ffe195', HONEY); octagon(c, x + 2.5, y + 2.5, w - 5, h - 5, 16, '#ffd76a', '#ee971e');
      octagon(c, x + 6, y + 6, w - 12, h - 12, 14, '#784011', '#9d5313'); octagon(c, x + 9, y + 9, w - 18, h - 18, 12, '#ffd46a', '#f5a421'); ink = INK;
    } else {
      var bg = style === 2 ? '#652c25' : '#104a46', edge = style === 2 ? ROSE : JADE;
      rrect(c, x, y + 6 - down, w, h, 18); c.fillStyle = 'rgba(6,20,28,.82)'; c.fill();
      rrect(c, x, y, w, h, 18); c.fillStyle = bg; c.fill(); c.lineWidth = 3; c.strokeStyle = edge; c.stroke();
      rrect(c, x + 6, y + 6, w - 12, h - 12, 13); c.lineWidth = 1; c.strokeStyle = rgba(edge, .45); c.stroke();
    }
    if (icon) { var iw = h * .74, ih = iw * icon.height / icon.width; c.drawImage(icon, x + 20, y + (h - ih) / 2, iw, ih); tx += iw / 2 + 6; room -= iw + 14; }
    if (sub) { txt(c, s, tx, y + h * .48, 27, { d: true, c: ink, max: room }); txt(c, sub, tx, y + h * .78, 18, { w: 700, c: ink, max: room, a: .92 }); }
    else txt(c, s, tx, y + h * .5 + 10, 28, { d: true, c: ink, max: room });
    if (fn) zone(x, y - 4, w, h + 12, fn, id);
  }

  /* ---------- Spruchband mit Strahlen, wie „Überführt!“ im Spiel ---------- */
  var band = { s: '', a: 0, k: 1, good: true, x: 0, y: 0, w: 480, rays: 0 };
  function say(s, x, y, o) {
    o = o || {};
    band.s = s; band.x = x; band.y = y; band.good = o.good !== false; band.w = o.w || 460; band.a = 1; band.k = 1.7; band.rays = o.rays === false ? 0 : 1;
    tw(band, { k: 1 }, .24, { ease: 'back' });
    tw(band, { a: 0 }, .22, { delay: o.hold || 1.25 });
    if (band.good) sparks(x, y, 22, GOLD);
    after(.1, function () { shake(.5); });
  }
  function drawBand(c) {
    if (band.a <= .01) return;
    c.save(); c.globalAlpha = band.a; c.translate(band.x, band.y);
    if (band.rays && band.good) {
      c.save(); c.rotate(clock * .22);
      for (var i = 0; i < 12; i++) { c.rotate(TAU / 12); var gr = c.createLinearGradient(0, 0, 0, -300); gr.addColorStop(0, 'rgba(255,191,77,.34)'); gr.addColorStop(1, 'rgba(255,191,77,0)'); c.beginPath(); c.moveTo(0, 0); c.lineTo(-42, -300); c.lineTo(42, -300); c.closePath(); c.fillStyle = gr; c.fill(); }
      c.restore();
    }
    c.rotate(-.045); c.scale(band.k, band.k);
    c.font = font(42, true); var tw0 = Math.min(band.w - 60, c.measureText(band.s).width), w = tw0 + 60;
    rrect(c, -w / 2 - 7, -43, w + 14, 86, 15); c.fillStyle = INK; c.fill(); c.lineWidth = 3; c.strokeStyle = GOLD; c.stroke();
    rrect(c, -w / 2, -36, w, 72, 10); c.fillStyle = band.good ? '#7a2320' : '#2a3338'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = HONEY; c.stroke();
    txt(c, band.s, 0, 14, 42, { d: true, c: band.good ? GOLD : MUTED, max: tw0, stroke: 'rgba(40,8,6,.8)', sw: 6 });
    c.restore();
  }

  /* ---------- Funken, Schwebetexte, Wackeln (alles in Einheiten) ---------- */
  var fx = [], floats = [], jolt = 0;
  function shake(v) { jolt = Math.max(jolt, v); }
  function sparks(x, y, n, color) {
    for (var i = 0; i < n; i++) { var an = rr(0, TAU), sp = rr(80, 330); fx.push({ x: x, y: y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 60, g: 260, life: rr(.5, 1.1), age: 0, size: rr(5, 13), color: i % 3 ? color || GOLD : i % 2 ? CREAM : JADE }); }
  }
  function rain() { for (var i = 0; i < 46; i++) fx.push({ x: rr(0, V.w), y: rr(-160, -10), vx: rr(-30, 30), vy: rr(120, 300), g: 90, life: rr(1.6, 2.8), age: 0, size: rr(6, 14), color: [GOLD, CREAM, ROSE, JADE][i % 4] }); }
  function floatText(s, x, y, color, size) {
    var f = { s: s, x: x, y: y, a: 1, color: color || GOLD, size: size || 26, sc: 1.6 };
    floats.push(f);
    tw(f, { sc: 1 }, .2, { ease: 'back' }); tw(f, { y: y - 54 }, 1.1);
    tw(f, { a: 0 }, .3, { delay: .85, done: function () { floats.splice(floats.indexOf(f), 1); } });
  }
  function drawFx(c, dt) {
    var i, p;
    bolts.forEach(function (b) {
      b.trail.unshift({ x: b.x, y: b.y }); if (b.trail.length > 9) b.trail.pop();
      b.trail.forEach(function (q, n) { disc(c, q.x, q.y, 17 - n * 1.7, 'rgba(255,' + (170 - n * 12) + ',40,' + (.6 - n * .06) + ')'); });
      disc(c, b.x, b.y, 10, '#fff29b');
    });
    for (i = 0; i < fx.length; i++) {
      p = fx[i]; p.age += dt;
      if (p.age >= p.life) { fx.splice(i, 1); i--; continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.min(1, (p.life - p.age) * 3); star(c, p.x, p.y, p.size * (.7 + .3 * Math.sin(p.age * 14)), p.color);
    }
    c.globalAlpha = 1;
    floats.forEach(function (f) { c.save(); c.translate(f.x, f.y); c.scale(f.sc, f.sc); txt(c, f.s, 0, 0, f.size, { d: true, c: f.color, a: f.a, stroke: 'rgba(6,20,28,.9)', sw: 7, max: 400 }); c.restore(); });
  }

  /* ---------- Zeigefinger: zeigt den nächsten Zug und spielt ihn, wenn lange niemand tippt ---------- */
  var finger = { x: 0, y: 0, a: 0, press: 0, tx: 0, ty: 0, on: false, ring: 0 };
  var lastInput = 0, touched = false, autoBusy = false, autoAt = 0, stepKey = '';
  function drawFinger(c) {
    if (finger.a <= .01) return;
    var bob = finger.on && !autoBusy ? Math.sin(clock * 5.2) * 6 : 0;
    c.save(); c.globalAlpha = finger.a;
    if (finger.ring > 0) { c.beginPath(); c.arc(finger.x, finger.y, (1 - finger.ring) * 44 + 8, 0, TAU); c.strokeStyle = rgba(GOLD, finger.ring); c.lineWidth = 5; c.stroke(); }
    c.translate(finger.x, finger.y + bob + (1 - finger.press) * 12);
    c.rotate(-.3); c.scale(1.12, 1.12);
    c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = INK; c.fillStyle = '#fff6dc';
    c.beginPath();
    c.moveTo(-9, 8); c.quadraticCurveTo(-9, -1, 0, -1); c.quadraticCurveTo(9, -1, 9, 8);
    c.lineTo(9, 30); c.quadraticCurveTo(15, 24, 21, 30); c.quadraticCurveTo(27, 26, 32, 33); c.quadraticCurveTo(39, 31, 41, 40);
    c.lineTo(41, 62); c.quadraticCurveTo(40, 82, 20, 84); c.lineTo(8, 84); c.quadraticCurveTo(-6, 82, -14, 66);
    c.lineTo(-25, 46); c.quadraticCurveTo(-28, 37, -19, 37); c.quadraticCurveTo(-13, 37, -9, 46); c.closePath();
    c.fill(); c.stroke();
    c.lineWidth = 2.5; c.beginPath(); c.moveTo(9, 30); c.lineTo(9, 44); c.moveTo(21, 31); c.lineTo(21, 45); c.moveTo(32, 34); c.lineTo(32, 46); c.stroke();
    c.restore();
  }
  /* ad.next() → { x, y, fn, key, hint, auto }: Sekunden bis Finger und bis Selbstspiel, gezählt ab dem Zug bzw. der letzten Berührung */
  function stepFinger(dt) {
    var n = ended || !ad || autoBusy ? null : ad.next();
    if (n && n.key !== stepKey) { stepKey = n.key; lastInput = clock; }
    if (n) {
      var idle = clock - lastInput;
      finger.tx = n.x; finger.ty = n.y;
      if (idle > (touched ? Math.max(6, n.hint || 0) : n.hint || 1)) { if (!finger.on) { finger.on = true; if (finger.a < .05) { finger.x = n.x + 60; finger.y = n.y + 90; } } } else finger.on = false;
      if ((!touched || QA) && idle > (QA ? .4 : n.auto || 7) && clock > autoAt) {
        autoBusy = true; finger.on = true;
        var e = epoch;
        after(QA ? .12 : .42, function () {
          if (!autoBusy || (touched && !QA)) return;
          if (e !== epoch) return;
          autoBusy = false; autoAt = clock + .6;
          finger.press = 1; finger.ring = 1; tw(finger, { press: 0 }, .25, { delay: .1 }); tw(finger, { ring: 0 }, .45);
          n.fn();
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
    if (o.won) { play('duel_win', 1.5); rain(); after(.35, rain); } else play('run_lost', 1.2);
    duck(.35, 1.8);
    after(o.wait === undefined ? 1.7 : o.wait, function () {
      if (e !== epoch) return;
      $('r-title').textContent = o.title; $('r-stat').textContent = o.stat || ''; $('r-pitch').textContent = o.pitch;
      $('result').classList.add('in');
    });
  }
  function restart() {
    $('result').classList.remove('in');
    clearTime(); ended = false; fx.length = 0; floats.length = 0; bolts.length = 0; jolt = 0; band.a = 0;
    autoBusy = false; autoAt = 0; finger.on = false; finger.a = 0; finger.press = 0; finger.ring = 0; stepKey = ''; lastInput = clock;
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
    // A second tap during the showdown speeds up the payout, never a choice.
    if (ad.fast && ad.fast()) dt *= 2;
    advance(dt); draw(dt);
    if (++frames === 2) ready();
  }
  function advance(dt) {
    clock += dt; stepTime();
    jolt = Math.max(0, jolt - dt * 3);
    stepFinger(dt);
  }
  function draw(dt) {
    if (!W) return;
    zones.length = 0;
    var k = dpr * V.s;
    g.setTransform(k, 0, 0, k, Math.sin(clock * 67) * jolt * 7 * k, Math.cos(clock * 79) * jolt * 7 * k);
    backdrop(g);
    ad.draw(g);
    drawFx(g, dt); drawBand(g);
    if (ad.over) ad.over(g);
    drawFinger(g);
  }
  function pointer(ev) {
    ev.preventDefault();
    if (ended || paused || document.hidden || ev.isPrimary === false || ev.button > 0) return;
    wake();
    lastInput = clock; touched = true; finger.on = false; autoBusy = false;
    var r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / V.s, y = (ev.clientY - r.top) / V.s;
    for (var i = zones.length - 1; i >= 0; i--) {
      var z = zones[i];
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) { pressed.id = z.id; pressed.t = clock; z.fn(); return; }
    }
    if (ad.tap) ad.tap();
  }

  window.GZ = {
    L: L, handName: handName, R: R, V: V, IMG: IMG, AD: AD, QA: QA, PI: PI,
    clamp: clamp, lerp: lerp, rr: rr, tw: tw, after: after, play: play, SYN: SYN, duck: duck,
    Card: Card, drawCard: drawCard, drawCards: drawCards, mark: mark, Candle: Candle, candle: candle, burn: burn, bolt: bolt,
    txt: txt, rrect: rrect, poly: poly, disc: disc, rgba: rgba, star: star, suit: suit, plate: plate, button: button, zone: zone, soft: soft,
    foeArt: foeArt, foePlaces: foePlaces, say: say, sparks: sparks, floatText: floatText, shake: shake, finish: finish,
    C: { INK: INK, NIGHT: NIGHT, PLUM: PLUM, GOLD: GOLD, HONEY: HONEY, CREAM: CREAM, MUTED: MUTED, ROSE: ROSE, JADE: JADE },
    now: function () { return clock; },
    start: function (create) {
      Promise.all([loadImages(), loadFonts()]).then(function () {
        $('brand').firstElementChild.style.backgroundImage = 'url(' + DATA.img.icon + ')';
        $('hero').style.backgroundImage = 'url(' + DATA.img.hero + ')';
        $('cta-top').firstElementChild.textContent = L('play'); $('cta-top').setAttribute('aria-label', L('cta'));
        $('r-cta').textContent = L('cta'); $('r-again').textContent = L('again'); $('r-note').textContent = L('nomoney');
        $('ad').textContent = L('ad'); $('snd').setAttribute('aria-label', L('sound'));
        document.title = 'Gezinkt · ' + L('cta');
        setSound(soundOn);
        layout();
        ad = create(window.GZ); ad.reset();
        cv.addEventListener('pointerdown', pointer);
        window.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        $('snd').addEventListener('click', function () { wake(); setSound(!soundOn); });
        $('cta-top').addEventListener('click', openStore); $('r-cta').addEventListener('click', openStore);
        $('r-again').addEventListener('click', function () { wake(); play('ui_tap', 1); restart(); touched = true; });
        window.addEventListener('resize', function () { layout(); if (ad.place) ad.place(); });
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
          state: function () { var s = ad.qa(); s.ad = AD; s.clock = Math.round(clock * 10) / 10; s.ended = ended; s.cleared = clearedSent; s.lang = lang; s.sounds = Object.keys(buffers).length; s.wanted = Object.keys(DATA.snd).length; s.soundOn = soundOn; s.paused = paused; s.land = V.land; return s; },
          next: function (wrong) { var n = ended ? null : wrong && ad.wrong ? ad.wrong() : ad.next(); return n ? { x: n.x * V.s, y: n.y * V.s, key: n.key } : null; },
          audio: function () { return ctx ? ctx.state : 'none'; },
          restart: restart
        };
      });
    }
  };
})();
