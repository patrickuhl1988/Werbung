  /* ======== Baukasten der Pocket-Planet-Anzeigen (playables/src/pocket-planet-common/kit.js) ========
     Vor diesem Block definiert die Anzeige: DATA, GAME (game-Feld der Brücke), TEXT (je 7 Sprachen), LEVEL (Lautstärken).
     Danach ruft sie kit.run({ reset, step(dt), draw(), kitResize(), down(x,y), move(x,y), up(x,y), qa() }). */
  var STORE = "https://play.google.com/store/apps/details?id=de.bridgeroyale.app";
  var Q = new URLSearchParams(location.search);
  var LANGS = ["de", "en", "es", "fr", "it", "nl", "pt"];
  var lang = (Q.get("lang") || navigator.language || "en").toLowerCase().split(/[-_]/)[0];
  if (LANGS.indexOf(lang) < 0) lang = "en";
  document.documentElement.lang = lang;
  var COMMON_TEXT = {
    cta: ["Pocket Planet kostenlos spielen", "Play Pocket Planet for free", "Jugar gratis a Pocket Planet", "Jouer gratuitement à Pocket Planet", "Gioca gratis a Pocket Planet", "Speel Pocket Planet gratis", "Jogar Pocket Planet grátis"],
    play: ["Spielen", "Play", "Jugar", "Jouer", "Gioca", "Spelen", "Jogar"],
    again: ["Nochmal", "Play again", "Otra vez", "Encore une fois", "Ancora", "Nog een keer", "De novo"],
    ad: ["Spielbare Anzeige · JOCULUS", "Playable ad · JOCULUS", "Anuncio jugable · JOCULUS", "Publicité jouable · JOCULUS", "Annuncio giocabile · JOCULUS", "Speelbare advertentie · JOCULUS", "Anúncio jogável · JOCULUS"],
    now: ["Jetzt spielen", "Play now", "Jugar ahora", "Jouer", "Gioca ora", "Speel nu", "Jogar agora"],
    sound: ["Ton", "Sound", "Sonido", "Son", "Audio", "Geluid", "Som"]
  };
  Object.keys(COMMON_TEXT).forEach(function (k) { if (!TEXT[k]) TEXT[k] = COMMON_TEXT[k]; });
  function L(key) { return TEXT[key][LANGS.indexOf(lang)]; }
  var $ = function (id) { return document.getElementById(id); };
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function back(t) { t = clamp(t, 0, 1); var c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function outCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function bytes(b64) { var s = atob(b64), n = s.length, out = new Uint8Array(n); for (var i = 0; i < n; i++) out[i] = s.charCodeAt(i); return out; }
  function webp(k) { return "data:image/webp;base64," + DATA.img[k]; }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  var QA = Q.get("qa") === "auto" || Q.get("auto") === "1";
  var SPEED = clamp(parseFloat(Q.get("speed")) || 1, .1, 4);
  var IMG = {};

  /* ---------- Gerüst: Kopfzeile, Ziel, Bühne, JOCULUS, Hand, Banner, Endkarte ---------- */
  (function dom() {
    var main = $("main");
    var hud = document.createElement("div"); hud.id = "hud";
    hud.innerHTML = '<div id="top"><div id="brand"><i></i><span>Pocket Planet</span></div><div class="panel" id="head"><div id="h-title"></div><div id="h-text"></div></div><button class="pill" id="snd"></button><button class="pill" id="cta-top"><i></i><span></span></button></div>';
    document.body.insertBefore(hud, main);
    hud.appendChild(main);
    var foot = document.createElement("div"); foot.id = "foot"; foot.innerHTML = '<div id="brandslot"></div><div id="ad"></div>';
    hud.appendChild(foot);
    var bg = document.createElement("div"); bg.id = "bg"; document.body.insertBefore(bg, hud);
    var cv = document.createElement("canvas"); cv.id = "cv"; cv.setAttribute("aria-label", "Pocket Planet"); document.body.insertBefore(cv, hud);
    var extra = document.createElement("div");
    extra.innerHTML = '<canvas id="fx"></canvas><div id="hand"><img alt=""></div><div id="bubble"></div><div id="banner"></div><div id="flash"></div>' +
      '<div id="result"><div id="card"><div id="r-icon"></div><div id="r-title"></div><div id="r-thumbs"></div><div id="r-pitch"></div><button id="r-cta"></button><button id="r-again"></button></div></div>';
    while (extra.firstChild) document.body.appendChild(extra.firstChild);
  })();
  var cv = $("cv"), g = cv.getContext("2d"), fxc = $("fx"), fx = fxc.getContext("2d"), dpr = 1, W = 0, H = 0;

  /* ---------- Brücke zur App (wie die anderen spielbaren Anzeigen) ---------- */
  function send(m) {
    try {
      if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(m)); return true; }
      if (parent !== window) { parent.postMessage(m, "*"); return true; }
    } catch (e) {}
    return false;
  }
  var readySent = false, clearedSent = false;
/* wm-autoplay: Ton startet in der App von selbst – sobald der Wirt wm:mute mit muted=false schickt, spätestens 0,5 s nach
   wm:ready, wenn er sich nicht meldet. Mit muted=true bleibt es still. Im Browser gilt weiter: erst nach der ersten Berührung. */
var wmTold = false;
function wmAuto() { if (window.WM_EMBED) setTimeout(function () { if (!wmTold && !paused) { wake(); } }, 500); }
  function ready() { if (readySent) return; readySent = true; send({ type: "wm:ready", game: GAME }); wmAuto(); }
  function cleared(extra) {
    if (clearedSent) return;
    clearedSent = true;
    var m = { type: "wm:cleared", game: GAME };
    Object.keys(extra || {}).forEach(function (k) { m[k] = extra[k]; });
    send(m);
  }
  function openStore() {
    cue("ui_tap", 1, 2);
    if (send({ type: "wm:cta", url: STORE })) return;
    var w = window;
    if (w.mraid && w.mraid.open) { w.mraid.open(STORE); return; }
    if (w.FbPlayableAd && w.FbPlayableAd.onCTAClick) { w.FbPlayableAd.onCTAClick(); return; }
    if (w.dapi && w.dapi.openStoreUrl) { w.dapi.openStoreUrl(); return; }
    window.open(STORE, "_blank", "noopener");
  }

  /* ---------- Ton: Klänge des Spiels, Musik und kleine Synthesizer-Akzente. In der App sofort, im Browser erst nach der ersten Berührung. ---------- */
  var ctx = null, master = null, sfxBus = null, buffers = {}, soundOn = Q.get("muted") !== "1", paused = false, musicTimer = 0, musicAt = 0, loops = {};
  var SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];          /* Dur-Pentatonik für steigende Kombi-Töne */
  function kitDecode(name, b64) {
    try { ctx.decodeAudioData(bytes(b64).buffer, function (buf) { buffers[name] = buf; if (name === "music") loopMusic(); if (loops[name]) kitStartLoop(name); }, function () {}); } catch (e) {}
  }
  function wake() {
    if (paused) return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); master.gain.value = soundOn ? 1 : 0;
        var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .2;
        master.connect(comp); comp.connect(ctx.destination);
        sfxBus = ctx.createGain(); sfxBus.connect(master);
        Object.keys(DATA.sfx).forEach(function (k) { kitDecode(k, DATA.sfx[k]); });
        if (DATA.music) kitDecode("music", DATA.music);
      }
      if (ctx.state === "suspended") ctx.resume().catch(function () {});
    } catch (e) {}
  }
  function live() { return ctx && soundOn && !paused; }
  function cue(key, pitch, gain, delay) {
    if (!live() || !buffers[key]) return;
    var src = ctx.createBufferSource(), gg = ctx.createGain();
    src.buffer = buffers[key]; src.playbackRate.value = pitch || 1;
    gg.gain.value = (LEVEL[key] == null ? .7 : LEVEL[key]) * (gain == null ? 1 : gain);
    src.connect(gg); gg.connect(sfxBus); src.start(ctx.currentTime + (delay || 0));
  }
  /* Schleifen (Feuerknistern, Wasser …): loop(key, pegel 0..1, tempo). Pegel 0 = still. */
  function kitStartLoop(key) {
    var l = loops[key];
    if (!ctx || !buffers[key] || l.src) return;
    l.src = ctx.createBufferSource(); l.src.buffer = buffers[key]; l.src.loop = true;
    l.gain = ctx.createGain(); l.gain.gain.value = 0; l.src.connect(l.gain); l.gain.connect(sfxBus); l.src.start();
    l.set = -1; loop(key, l.level, l.rate);
  }
  function loop(key, level, rate) {
    var l = loops[key] || (loops[key] = { level: 0, rate: 1 });
    l.level = level; l.rate = rate || 1;
    if (!l.src) { if (ctx && buffers[key]) kitStartLoop(key); return; }
    var v = live() ? level * (LEVEL[key] == null ? .6 : LEVEL[key]) : 0;
    if (Math.abs(v - l.set) < .015) return;
    l.set = v; l.gain.gain.setTargetAtTime(v, ctx.currentTime, .08);
    l.src.playbackRate.setTargetAtTime(l.rate, ctx.currentTime, .1);
  }
  function silenceLoops() { Object.keys(loops).forEach(function (k) { var l = loops[k]; if (l.gain) { l.set = 0; l.gain.gain.setTargetAtTime(0, ctx.currentTime, .05); } }); }
  function loopMusic() {
    var buf = buffers.music;
    if (!buf || !ctx) return;
    var fade = 2.5, now = ctx.currentTime, at = Math.max(now + .05, musicAt);
    var src = ctx.createBufferSource(), gg = ctx.createGain();
    src.buffer = buf;
    gg.gain.setValueAtTime(0, at); gg.gain.linearRampToValueAtTime(LEVEL.music == null ? 1 : LEVEL.music, at + fade);
    gg.gain.setValueAtTime(LEVEL.music == null ? 1 : LEVEL.music, at + buf.duration - fade); gg.gain.linearRampToValueAtTime(0, at + buf.duration);
    src.connect(gg); gg.connect(master); src.start(at);
    musicAt = at + buf.duration - fade;
    clearTimeout(musicTimer);
    musicTimer = setTimeout(loopMusic, Math.max(500, (musicAt - now - 1) * 1000));
  }
  /* Synthesizer-Akzente: weich, kurz, in der Tonart der Musik (Grundton D). */
  var synth = {
    note: function (n, opt) {
      if (!live()) return;
      opt = opt || {};
      var t = ctx.currentTime + (opt.delay || 0), f = 293.66 * Math.pow(2, n / 12), dur = opt.dur || .32;
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), gg = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = opt.type || "triangle"; o.frequency.value = f; o2.type = "sine"; o2.frequency.value = f * 2.003;
      lp.type = "lowpass"; lp.frequency.value = opt.bright || 3200;
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime((opt.gain || .16), t + .012); gg.gain.exponentialRampToValueAtTime(.0008, t + dur);
      var g2 = ctx.createGain(); g2.gain.value = .35;
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(gg); gg.connect(sfxBus);
      o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
    },
    /* k-ter Ton der Pentatonik, für Kombis und Zähler. */
    step: function (k, opt) { synth.note(SCALE[clamp(k, 0, SCALE.length - 1)] + ((opt && opt.oct) || 0), opt); },
    chord: function (base, gain) { [0, 4, 7, 12].forEach(function (n, i) { synth.note(base + n, { delay: i * .07, dur: .9, gain: (gain || .12), bright: 2600 }); }); },
    noise: function (opt) {
      if (!live()) return;
      opt = opt || {};
      var t = ctx.currentTime + (opt.delay || 0), dur = opt.dur || .35, n = Math.ceil(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), gg = ctx.createGain();
      src.buffer = buf; f.type = opt.type || "bandpass"; f.Q.value = opt.q || 1.2;
      f.frequency.setValueAtTime(opt.from || 400, t); f.frequency.exponentialRampToValueAtTime(opt.to || 2400, t + dur);
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(opt.gain || .2, t + dur * (opt.attack || .3)); gg.gain.exponentialRampToValueAtTime(.0008, t + dur);
      src.connect(f); f.connect(gg); gg.connect(sfxBus); src.start(t);
    },
    whoosh: function (gain, up) { synth.noise({ from: up === false ? 2600 : 300, to: up === false ? 260 : 2800, dur: .42, gain: gain || .16, q: .9 }); },
    pop: function (k, gain) {
      if (!live()) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), gg = ctx.createGain(), f = 380 * Math.pow(2, (SCALE[clamp(k || 0, 0, 10)]) / 12);
      o.type = "sine"; o.frequency.setValueAtTime(f * .6, t); o.frequency.exponentialRampToValueAtTime(f * 1.6, t + .07);
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(gain || .22, t + .008); gg.gain.exponentialRampToValueAtTime(.0008, t + .16);
      o.connect(gg); gg.connect(sfxBus); o.start(t); o.stop(t + .2);
    },
    boom: function (gain) {
      if (!live()) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), gg = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + .5);
      gg.gain.setValueAtTime(gain || .5, t); gg.gain.exponentialRampToValueAtTime(.0008, t + .6);
      o.connect(gg); gg.connect(sfxBus); o.start(t); o.stop(t + .65);
      synth.noise({ type: "lowpass", from: 1800, to: 160, dur: .7, gain: (gain || .5) * .55, attack: .02 });
    },
    sparkle: function (gain) { for (var i = 0; i < 5; i++) synth.note(24 + SCALE[(Math.random() * 6) | 0], { delay: i * .045, dur: .25, gain: (gain || .06), type: "sine", bright: 6000 }); }
  };
  function setSound(on) {
    soundOn = on;
    if (master) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .03);
    if (!on && ctx) silenceLoops(); else Object.keys(loops).forEach(function (k) { if (loops[k].src) { loops[k].set = -1; loop(k, loops[k].level, loops[k].rate); } });
    drawSound();
  }
  function drawSound() {
    $("snd").innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" fill-opacity=".25"/>' + (soundOn ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M17 9.5l5 5M22 9.5l-5 5"/>') + "</svg>";
    $("snd").setAttribute("aria-pressed", soundOn ? "true" : "false");
  }

  /* ---------- Rückmeldung: Hand, Sprechblase, Schilder, Banner, Blitz, Wackeln, Partikel ---------- */
  var handState = { mode: "", x: 0, y: 0, x1: 0, y1: 0, t: 0, size: 80 };
  /* hand("") aus; hand("tap", x, y) tippt; hand("drag", x0, y0, x1, y1) zeigt einen Zug; hand("drive", x, y) folgt dem Selbstspiel. */
  function hand(mode, x, y, x1, y1) {
    var el = $("hand");
    if (!mode) { if (handState.mode) { el.classList.remove("on", "tap"); el.style.opacity = ""; handState.mode = ""; } return; }
    if (handState.mode !== mode) { handState.t = 0; el.classList.add("on"); el.classList.toggle("tap", mode === "tap"); }
    handState.mode = mode; handState.x = x; handState.y = y; handState.x1 = x1 == null ? x : x1; handState.y1 = y1 == null ? y : y1;
    kitPlaceHand();
  }
  function kitPlaceHand() {
    var h = handState, x = h.x, y = h.y, s = h.size, el = $("hand"), op = 1;
    if (h.mode === "drag") {
      var c = (h.t % 1.8) / 1.8, k = smooth((c - .15) / .6);
      x = lerp(h.x, h.x1, k); y = lerp(h.y, h.y1, k);
      op = c < .1 ? c / .1 : c > .88 ? (1 - c) / .12 : 1;
      el.style.opacity = op;
    } else el.style.opacity = "";
    el.style.width = el.style.height = s + "px";
    el.style.transform = "translate(" + (x - s * .3).toFixed(1) + "px," + (y - s * .1).toFixed(1) + "px)";
  }
  function bubble(text, x, y) {
    var b = $("bubble");
    if (!text) { b.classList.remove("on"); return; }
    if (b.textContent !== text) b.textContent = text;
    var bw = b.offsetWidth / 2 + 6;
    b.style.left = clamp(x, bw, Math.max(bw, W - bw)) + "px"; b.style.top = Math.max(b.offsetHeight + 8, y) + "px"; b.classList.add("on");
  }
  function tag(text, x, y, plain) {
    var el = document.createElement("div"); el.className = "tag" + (plain ? " plain" : ""); el.textContent = text;
    document.body.appendChild(el);
    var tw = el.offsetWidth / 2 + 8;
    el.style.left = clamp(x, tw, Math.max(tw, W - tw)) + "px"; el.style.top = clamp(y, 30, H - 20) + "px";
    setTimeout(function () { el.remove(); }, 1700);
  }
  function banner(text, small) {
    var b = $("banner"); b.textContent = text;
    if (small) { var s = document.createElement("small"); s.textContent = small; b.appendChild(s); }
    b.classList.remove("go"); void b.offsetWidth; b.classList.add("go");
  }
  var flashA = 0, flashCol = "#FFF8E0", shakeA = 0, shakeX = 0, shakeY = 0;
  function flash(a, col) { flashA = Math.max(flashA, a == null ? .7 : a); flashCol = col || "#FFF8E0"; $("flash").style.background = flashCol; }
  function shake(a) { shakeA = Math.max(shakeA, a); }
  var parts = [];
  /* burst(x, y, anzahl, {col, speed, size, grav, life, kind: "dot"|"star"|"glow"|"confetti"|"img", img}) – Bildschirmkoordinaten. */
  function burst(x, y, n, o) {
    o = o || {};
    for (var i = 0; i < n && parts.length < 420; i++) {
      var a = o.dir != null ? o.dir + (Math.random() - .5) * (o.spread || 1) : Math.random() * TAU, sp = (o.speed || 240) * (.3 + Math.random() * .7);
      var cols = o.cols || [o.col || "#F5C657"];
      parts.push({ x: x + (o.jit ? (Math.random() - .5) * o.jit : 0), y: y + (o.jit ? (Math.random() - .5) * o.jit : 0), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: (o.life || .9) * (.6 + Math.random() * .6),
        r: (o.size || 5) * (.5 + Math.random() * .8), col: cols[(Math.random() * cols.length) | 0], grav: o.grav == null ? 300 : o.grav, kind: o.kind || "dot", img: o.img, rot: Math.random() * TAU, vr: (Math.random() - .5) * 10, drag: o.drag || .985 });
    }
  }
  /* Etwas fliegt in einem Bogen zu einem Element der Leiste (Sammeln). */
  var flyers = [];
  function flyTo(img, x, y, el, size, done, dur) {
    var r = el.getBoundingClientRect();
    flyers.push({ img: img, x0: x, y0: y, x1: r.left + r.width / 2, y1: r.top + r.height / 2, s0: size, s1: Math.min(r.width, r.height) * .9, t: 0, dur: dur || .7, done: done });
  }
  function star(c, x, y, r, a, col) {
    c.globalAlpha = a; c.fillStyle = col || "#FFF6D6";
    c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill();
    c.globalAlpha = 1;
  }
  function glow(c, x, y, r, a, rgb) {
    if (a <= 0 || r <= 0) return;
    var gr = c.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(" + (rgb || "255,236,170") + "," + a + ")"); gr.addColorStop(1, "rgba(" + (rgb || "255,236,170") + ",0)");
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  function kitStepFx(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.life += dt;
      if (p.life >= p.max) { parts.splice(i, 1); continue; }
      p.vy += p.grav * dt; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    for (var j = flyers.length - 1; j >= 0; j--) { var f = flyers[j]; f.t += dt; if (f.t >= f.dur) { flyers.splice(j, 1); if (f.done) f.done(); } }
    handState.t += dt; if (handState.mode === "drag") kitPlaceHand();
    flashA = Math.max(0, flashA - dt * 2.2); $("flash").style.opacity = flashA.toFixed(3);
    shakeA = Math.max(0, shakeA - dt * 30);
    shakeX = shakeA ? (Math.random() - .5) * shakeA : 0; shakeY = shakeA ? (Math.random() - .5) * shakeA : 0;
    cv.style.transform = shakeA ? "translate(" + shakeX.toFixed(1) + "px," + shakeY.toFixed(1) + "px)" : "";
  }
  var fxVisible = false;
  function kitDrawFx() {
    var active = parts.length || flyers.length;
    if (!active && !fxVisible) return;
    fxVisible = !!active;
    fx.setTransform(dpr, 0, 0, dpr, 0, 0); fx.clearRect(0, 0, W, H);
    parts.forEach(function (p) {
      var a = 1 - p.life / p.max;
      if (p.kind === "glow") { fx.globalCompositeOperation = "lighter"; glow(fx, p.x, p.y, p.r * 3, a * .55, p.col); fx.globalCompositeOperation = "source-over"; return; }
      if (p.kind === "star") { star(fx, p.x, p.y, p.r * (0.6 + a * .6), Math.min(1, a * 1.4), p.col); return; }
      fx.globalAlpha = Math.min(1, a * 1.5);
      if (p.kind === "confetti") { fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot); fx.fillStyle = p.col; fx.fillRect(-p.r, -p.r * .45, p.r * 2, p.r * .9); fx.restore(); }
      else if (p.kind === "img" && p.img) { var s = p.r * 2; fx.save(); fx.translate(p.x, p.y); fx.rotate(p.rot * .3); fx.drawImage(p.img, -s / 2, -s / 2, s, s); fx.restore(); }
      else { fx.fillStyle = p.col; fx.beginPath(); fx.arc(p.x, p.y, p.r * (.4 + a * .6), 0, TAU); fx.fill(); }
      fx.globalAlpha = 1;
    });
    flyers.forEach(function (f) {
      var t = smooth(f.t / f.dur), cx = lerp(f.x0, f.x1, .5), cy = Math.min(f.y0, f.y1) - 80;
      var x = (1 - t) * (1 - t) * f.x0 + 2 * (1 - t) * t * cx + t * t * f.x1, y = (1 - t) * (1 - t) * f.y0 + 2 * (1 - t) * t * cy + t * t * f.y1, s = lerp(f.s0, f.s1, t);
      glow(fx, x, y, s * .8, .35);
      var im = f.img, w = s, h = s;
      if (im.width && im.height) { if (im.width > im.height) h = s * im.height / im.width; else w = s * im.width / im.height; }
      fx.drawImage(im, x - w / 2, y - h / 2, w, h);
    });
  }
  /* Bild proportional in eine Box (Mitte x/y, Kantenlänge s) zeichnen. */
  function drawFit(c, im, x, y, s, rot, alpha, flip) {
    if (!im || !im.width) return;
    var w = s, h = s;
    if (im.width > im.height) h = s * im.height / im.width; else w = s * im.width / im.height;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (flip) c.scale(-1, 1); if (alpha != null) c.globalAlpha = alpha;
    c.drawImage(im, -w / 2, -h / 2, w, h); c.restore();
  }
  /* Figur steht auf dem Punkt (x, y = Fußpunkt). */
  function drawStand(c, im, x, y, s, alpha, flip, squash) {
    if (!im || !im.width) return;
    var w = s, h = s;
    if (im.width > im.height) h = s * im.height / im.width; else w = s * im.width / im.height;
    var sq = squash || 0;
    c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); if (alpha != null) c.globalAlpha = alpha;
    c.scale(1 + sq, 1 - sq); c.drawImage(im, -w / 2, -h, w, h); c.restore();
  }

  /* ---------- Endkarte ---------- */
  var ended = false;
  function endCard(o) {
    if (ended) return;
    ended = true; hand(""); bubble("");
    var t = $("r-title"); t.textContent = ""; t.appendChild(document.createTextNode(o.title[0])); var b = document.createElement("b"); b.textContent = o.title[1]; t.appendChild(b);
    $("r-thumbs").innerHTML = o.thumbs || ""; $("r-pitch").textContent = o.pitch || "";
    $("result").classList.add("show"); requestAnimationFrame(function () { requestAnimationFrame(function () { $("result").classList.add("in"); }); });
    $("cta-top").classList.add("pulse");
    cue("goal_done", 1.12, .8); synth.chord(12, .08);
  }
  function hideEnd() { ended = false; $("result").classList.remove("in", "show"); $("cta-top").classList.remove("pulse"); }

  /* ---------- Ablauf, Eingabe, Fremdsteuerung ---------- */
  var game = null, clock = 0, lastInput = -1, touched = false, last = 0;
  function idle() { return clock - lastInput; }
  function kitResize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1400000 / (W * H)));
    cv.width = fxc.width = Math.round(W * dpr); cv.height = fxc.height = Math.round(H * dpr);
    handState.size = clamp(Math.min(W, H) * .2, 56, 120);
    if (game && game.resize) game.resize();
    if (ended) { g.setTransform(dpr,0,0,dpr,0,0); game.draw(); }
  }
  function kitFrame(ms) {
    requestAnimationFrame(kitFrame);
    if (paused || document.hidden || ended) { last = 0; return; }
    if (last && ms - last < 15) return;
    var dt = last ? Math.min(.05, (ms - last) / 1000) : .016; last = ms;
    kitAdvance(dt * SPEED);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    game.draw(); kitDrawFx();
    ready();
  }
  function kitAdvance(dt) { clock += dt; game.step(dt); kitStepFx(dt); }
  function kitBind() {
    function pos(ev) { return [ev.clientX, ev.clientY]; }
    var active = null;
    window.addEventListener("pointerdown", function (ev) {
      if (paused || active != null || (ev.target.closest && ev.target.closest("button"))) return;
      wake();
      if (ended) return;
      ev.preventDefault();
      touched = true; lastInput = clock; active = ev.pointerId;
      if (ev.isTrusted && ev.target.setPointerCapture) ev.target.setPointerCapture(active);
      var p = pos(ev); if (game.down) game.down(p[0], p[1], ev);
    }, { passive: false });
    window.addEventListener("pointermove", function (ev) {
      if (active !== ev.pointerId || paused || ended) return;
      ev.preventDefault(); lastInput = clock;
      var p = pos(ev); if (game.move) game.move(p[0], p[1], ev);
    }, { passive: false });
    function up(ev) { if (active !== ev.pointerId) return; active = null; lastInput = clock; var p = pos(ev); if (game.up && !ended) game.up(p[0], p[1], ev); }
    function cancel() { if (active != null) up({pointerId:active, type:"pointercancel"}); }
    window.addEventListener("blur", cancel);
    window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    window.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    $("snd").addEventListener("click", function () { wake(); setSound(!soundOn); });
    $("cta-top").addEventListener("click", openStore); $("r-cta").addEventListener("click", openStore);
    $("r-again").addEventListener("click", function () { wake(); cue("ui_tap", 1, 2); active = null; parts.length = flyers.length = 0; hideEnd(); game.reset(); lastInput = clock; touched = false; });
    window.addEventListener("resize", kitResize);
    document.addEventListener("visibilitychange", function () { if (document.hidden) { cancel(); if (ctx) ctx.suspend(); } else if (!paused && ctx) ctx.resume().catch(function () {}); last = 0; });
    window.addEventListener("pagehide", function () { if (ctx) ctx.suspend(); });
    window.addEventListener("message", function (ev) {
      if (ev.source !== parent) return;
      var m = ev.data;
      try { if (typeof m === "string") m = JSON.parse(m); } catch (e) { return; }
      if (!m) return;
      if (m.type === "wm:mute") { wmTold = true; setSound(!m.muted); if (!m.muted && !paused) wake(); }
      if (m.type === "wm:pause") { cancel(); paused = true; if (ctx) { silenceLoops(); ctx.suspend(); } }
      if (m.type === "wm:resume") { paused = false; last = 0; if (ctx) ctx.resume().catch(function () {}); setSound(soundOn); }
    });
  }
  function kitTexts() {
    var style = document.createElement("style");
    style.textContent = '@font-face{font-family:Nunito;font-weight:600 800;src:url(data:font/woff2;base64,' + DATA.font + ') format("woff2")}';
    document.head.appendChild(style);
    var icon = "url(" + webp("icon") + ")";
    $("brand").firstChild.style.backgroundImage = icon; $("cta-top").firstChild.style.backgroundImage = icon; $("r-icon").style.backgroundImage = icon;
    $("cta-top").lastChild.textContent = L("play"); $("cta-top").setAttribute("aria-label", L("cta"));
    $("hand").firstChild.src = webp("hand");
    $("r-cta").textContent = L("cta"); $("r-again").textContent = L("again");
    $("ad").textContent = L("ad"); $("snd").setAttribute("aria-label", L("sound"));
    document.title = "Pocket Planet · " + L("now");
    drawSound();
  }
  function head(title, text) { $("h-title").textContent = title; $("h-text").textContent = text || ""; }
  function kitLoadImages(cb) {
    var keys = Object.keys(DATA.img), left = keys.length;
    keys.forEach(function (k) { var im = new Image(); im.onload = im.onerror = function () { if (--left === 0) cb(); }; im.src = webp(k); IMG[k] = im; });
  }
  var kit = {
    run: function (gm) {
      game = gm;
      kitTexts();
      window.__ppQA = {
        state: function () { var s = game.qa ? game.qa() : {}; s.clock = clock; s.ended = ended; s.cleared = clearedSent; s.sounds = Object.keys(buffers).length; s.soundOn = soundOn; s.paused = paused; s.lang = lang; return s; },
        advance: function (sec) { for (var t = 0; t < sec; t += 1 / 30) kitAdvance(1 / 30); }
      };
      setTimeout(ready, 300);
      kitLoadImages(function () {
        kitBind(); kitResize(); game.reset(); kitResize();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(kitResize);
        if (QA) lastInput = -10;
        requestAnimationFrame(kitFrame);
      });
    }
  };
  /* ======== Ende Baukasten ======== */
