/* NULL SIGNAL – gemeinsame Mini-Engine der spielbaren Anzeigen (WebGL, ohne Bibliotheken).
   Kulisse: Zylinder-Panorama aus dem Spiel mit Entfernungskarte, Gegner als aufgenommene Bildfolgen im 3D-Raum.
   Brücke wie bei den übrigen Anzeigen: wm:ready / wm:cleared / wm:cta hinaus, wm:mute / wm:pause / wm:resume herein. */
var NS = (function () {
'use strict';
var A = window.__NS__, M = A.meta, QS = new URLSearchParams(location.search);
var STORE = 'https://play.google.com/store/apps/details?id=com.nullsignal.prototype', GAME = 'null-signal';
var $ = function (id) { return document.getElementById(id); };
var lang = /^de/.test((QS.get('lang') || navigator.language || 'en').toLowerCase()) ? 'de' : 'en';
document.documentElement.lang = lang;
var L = function (de, en) { return lang === 'de' ? de : en; };
var TAU = Math.PI * 2, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, lerp = function (a, b, k) { return a + (b - a) * k; };
var rnd = function (a, b) { return a + Math.random() * (b - a); };
var MINT = '#7ee7d3', GOLD = '#ffd27a', RED = '#ff5a3c', PAPER = '#eef3f1';

/* ---------- Brücke ---------- */
function post(msg) {
  msg.game = GAME; msg.variant = M.variant;
  try {
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); return true; }
    if (window.parent && window.parent !== window) { window.parent.postMessage(msg, '*'); return true; }
  } catch (e) {}
  return false;
}
function cta() {
  if (post({ type: 'wm:cta', url: STORE })) return;
  var w = window;
  if (w.mraid && w.mraid.open) return w.mraid.open(STORE);
  if (w.FbPlayableAd && w.FbPlayableAd.onCTAClick) return w.FbPlayableAd.onCTAClick();
  if (w.dapi && w.dapi.openStoreUrl) return w.dapi.openStoreUrl();
  window.open(STORE, '_blank');
}
var sent = {};
function once(type) { if (sent[type]) return; sent[type] = 1; post({ type: type }); }
var hostMuted = QS.get('muted') === '1', hostPaused = false, soundOn = true;
function onMsg(e) {
  var d = e && e.data;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
  if (!d || typeof d !== 'object') return;
  if (d.type === 'wm:mute') { hostMuted = d.muted !== false; syncAudio(); }
  else if (d.type === 'wm:pause') { hostPaused = true; cancelAim(); syncAudio(); }
  else if (d.type === 'wm:resume') { hostPaused = false; last = 0; syncAudio(); }
}
window.addEventListener('message', onMsg); document.addEventListener('message', onMsg);

/* ---------- Ton (erst nach der ersten Berührung) ---------- */
var ac = null, bus = null, musicGain = null, buf = {}, touched = false, lastPlay = {};
function unlock() {
  touched = true;
  if (!ac) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { return; }
    var comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(ac.destination);
    bus = ac.createGain(); bus.connect(comp); bus.gain.value = 0;
    musicGain = ac.createGain(); musicGain.gain.value = M.musicGain; musicGain.connect(bus);
    Object.keys(A.snd).forEach(function (k) {
      var bin = atob(A.snd[k]), a = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      ac.decodeAudioData(a.buffer, function (b) {
        buf[k] = b;
        if (k === 'music') { var s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .1; s.connect(musicGain); s.start(0, .06); }
      }, function () {});
    });
  }
  syncAudio();
}
function audible() { return touched && soundOn && !hostMuted && !hostPaused && !document.hidden; }
function syncAudio() {
  if (!ac) return;
  var on = audible();
  if (on && ac.state !== 'running') ac.resume().catch(function () {});
  bus.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .04);
  if (!on) setTimeout(function () { if (!audible() && ac.state === 'running') ac.suspend().catch(function () {}); }, 260);
}
function sfx(name, vol, rate, yaw) {
  if (!ac || !buf[name] || !audible()) return;
  var now = ac.currentTime; if (now - (lastPlay[name] || -1) < .035) return; lastPlay[name] = now;
  var s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[name]; s.playbackRate.value = rate || 1; g.gain.value = vol === undefined ? .6 : vol;
  s.connect(g);
  if (yaw !== undefined && ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = clamp(Math.sin(yaw - cam.yaw) * .8, -1, 1); g.connect(p); p.connect(bus); } else g.connect(bus);
  s.start();
}
document.addEventListener('visibilitychange', function () { if (document.hidden) cancelAim(); last = 0; syncAudio(); });

/* ---------- Bühne: 16:9 (1280 x 720) oder 9:16 (720 x 1280), je nach Fenster; ?format=16x9|9x16 legt sie fest ----------
   S: Maße der Bühne in Entwurfspixeln (w, h), Mitte (x, y), p = Hochformat, top = Abstand unter der eigenen Kopfzeile */
var stage = $('stage'), glc = $('gl'), hudc = $('hud'), hx = hudc.getContext('2d'), W = 1280, H = 720, U = 1;
var S = { w: 1280, h: 720, x: 640, y: 360, p: false, top: 0 }, ASP = 16 / 9, TANV = .5317, FORMAT = QS.get('format');
function resize() {
  if (ptr) cancelAim();
  var iw = window.innerWidth, ih = window.innerHeight, d = Math.min(window.devicePixelRatio || 1, 2), p = FORMAT === '9x16' || (FORMAT !== '16x9' && ih > iw);
  S.p = p; S.w = p ? 720 : 1280; S.h = p ? 1280 : 720; S.x = S.w / 2; S.y = S.h / 2; S.top = p && !window.WM_EMBED ? 76 : 0; ASP = S.w / S.h; TANV = p ? .76 : .5317;
  document.documentElement.classList.toggle('portrait', p);
  var w = Math.min(iw, ih * ASP), h = w / ASP; stage.style.width = w + 'px'; stage.style.height = h + 'px'; stage.style.fontSize = h / S.h * 16 + 'px';
  U = Math.min(w * d / S.w, 1.25); W = Math.round(S.w * U); H = Math.round(S.h * U);
  var g = Math.min(1, 1 / U); glc.width = Math.round(W * g); glc.height = Math.round(H * g); hudc.width = W; hudc.height = H;
}
window.addEventListener('resize', resize);

/* ---------- WebGL ---------- */
var gl, tex = {}, progPano, progQuad, vbo, verts = new Float32Array(17 * 6 * 400), nv = 0, curTex = null;
var cam = { yaw: 0, pitch: 0, roll: 0, zoom: 1, shake: 0, kick: 0, dx: 0, dy: 0 };
var fxState = { hurt: 0, flash: 0, vig: .55, gray: 0, bolt: 0 };
function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function program(v, f) {
  var p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, v)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  var u = {}; for (var i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p: p, u: u };
}
var HEAD = 'precision highp float;uniform vec4 uP;vec2 puv(vec3 d){return vec2(atan(d.x,d.z)/uP.x*.5+.5,(uP.z-d.y/length(d.xz))/(uP.z-uP.y));}';
function initGL() {
  var o = { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' };
  gl = glc.getContext('webgl', o) || glc.getContext('experimental-webgl', o); if (!gl) throw new Error('WebGL');
  progPano = program('attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}',
    HEAD + 'varying vec2 v;uniform sampler2D t;uniform vec4 c;uniform vec4 s;uniform vec4 e;void main(){' +
    'vec2 q=mat2(cos(s.z),sin(s.z),-sin(s.z),cos(s.z))*(v*vec2(s.w,1.))+s.xy;vec3 r=vec3(q*c.z,1.);' +
    'float cp=cos(c.y),sp=sin(c.y);r=vec3(r.x,r.y*cp+sp,cp-r.y*sp);float cy=cos(c.x),sy=sin(c.x);r=vec3(r.x*cy+r.z*sy,r.y,r.z*cy-r.x*sy);' +
    'vec2 uv=puv(r);float o=max(-uv.y,uv.y-1.);uv.y=1.-abs(1.-abs(uv.y));uv=clamp(uv,.001,.999);vec3 k=texture2D(t,uv).rgb*(1.-clamp(o*2.5,0.,.6));k+=k*e.x*vec3(.8,.9,1.2)*(1.-uv.y);k=mix(k,vec3(dot(k,vec3(.3,.6,.1))),e.y);gl_FragColor=vec4(k,1.);}');
  /* Ein Viereck-Shader für alles: m.x Modus (0 Textur, 1 Scheibe, 2 Ring, 3 Strahl, 4 Vollbild-Rand), m.y additiv, m.z Aufblitzen, m.w Auflösen */
  progQuad = program('attribute vec4 a;attribute vec2 b;attribute vec3 d;attribute vec4 c;attribute vec4 m;varying vec2 u;varying vec3 w;varying vec4 k;varying vec4 n;void main(){u=b;w=d;k=c;n=m;gl_Position=a;}',
    HEAD + 'varying vec2 u;varying vec3 w;varying vec4 k;varying vec4 n;uniform sampler2D t;uniform sampler2D z;' +
    'float h(vec2 p){return fract(sin(dot(floor(p),vec2(12.9,78.2)))*43758.5);}' +
    'void main(){vec4 c;float r=length(u*2.-1.);if(n.x<.5){c=texture2D(t,u);}else if(n.x<1.5){float a=smoothstep(1.,0.,r);c=vec4(a*a);}' +
    'else if(n.x<2.5){float a=smoothstep(.7,.9,r)*smoothstep(1.,.93,r);c=vec4(a);}else if(n.x<3.5){float a=1.-abs(u.y*2.-1.);c=vec4(a*a*smoothstep(0.,.15,u.x));}' +
    'else{float a=smoothstep(.55,1.45,length((u*2.-1.)*vec2(1.,.95)));c=vec4(a);}' +
    'float l=length(w);if(l>.01){float s=exp2(texture2D(z,puv(w)).r*7.);c*=smoothstep(-.75,-.35,s-l);}' +
    'if(n.w>0.){float g=h(u*vec2(620.,610.))*.55+h(u*vec2(180.,170.))*.45;float e=g-n.w;if(e<0.)c=vec4(0.);else{c.rgb=mix(c.rgb,c.rgb*.18,min(1.,n.w*2.5));c.rgb+=c.a*vec3(1.6,.55,.1)*smoothstep(.12,0.,e);}}' +
    'c.rgb=mix(c.rgb*k.rgb,vec3(1.,.93,.82)*c.a,n.z);c*=k.a;gl_FragColor=vec4(c.rgb,c.a*(1.-n.y));}');
  vbo = gl.createBuffer(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
function makeTex(name, im, premul) {
  var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!premul);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  tex[name] = { t: t, w: im.width, h: im.height };
}
function flush() {
  if (!nv) return;
  var P = progQuad.p; gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, nv * 17), gl.DYNAMIC_DRAW);
  var off = 0; [['a', 4], ['b', 2], ['d', 3], ['c', 4], ['m', 4]].forEach(function (x) { var l = gl.getAttribLocation(P, x[0]); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, x[1], gl.FLOAT, false, 68, off); off += x[1] * 4; });
  gl.uniform4f(progQuad.u.uP, M.yaw, M.t[0], M.t[1], 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.depth.t); gl.uniform1i(progQuad.u.z, 1);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (curTex || tex.fx).t); gl.uniform1i(progQuad.u.t, 0);
  gl.drawArrays(gl.TRIANGLES, 0, nv); nv = 0;
}
var IDX = [0, 1, 2, 2, 1, 3], WHITE = [1, 1, 1, 1];
/* c: vier Ecken (Clip x,y,w), d: vier Richtungen (Meter, relativ zum Auge) oder null */
function quad(t, c, uv, d, col, mode, add, flash, burn) {
  if (t && t !== curTex) { flush(); curTex = t; }
  if (nv > 2380) flush();
  for (var i = 0; i < 6; i++) {
    var k = IDX[i], o = nv * 17, p = c[k];
    verts[o] = p[0]; verts[o + 1] = p[1]; verts[o + 2] = 0; verts[o + 3] = p[2];
    verts[o + 4] = uv[k & 1 ? 2 : 0]; verts[o + 5] = uv[k & 2 ? 3 : 1];
    if (d) { verts[o + 6] = d[k][0]; verts[o + 7] = d[k][1]; verts[o + 8] = d[k][2]; } else verts[o + 6] = verts[o + 7] = verts[o + 8] = 0;
    verts[o + 9] = col[0]; verts[o + 10] = col[1]; verts[o + 11] = col[2]; verts[o + 12] = col[3];
    verts[o + 13] = mode || 0; verts[o + 14] = add || 0; verts[o + 15] = flash || 0; verts[o + 16] = burn || 0; nv++;
  }
}
var view = {};
function setView() {
  var sh = cam.shake * cam.shake, t = realT * 31;
  cam.dx = Math.sin(t * 1.3) * sh * .05; cam.dy = Math.sin(t * 1.7 + 1) * sh * .05; cam.roll = Math.sin(t) * sh * .03;
  view.cy = Math.cos(cam.yaw); view.sy = Math.sin(cam.yaw); var p = cam.pitch + cam.kick; view.p = p; view.cp = Math.cos(p); view.sp = Math.sin(p);
  view.tan = TANV / cam.zoom; view.cr = Math.cos(cam.roll); view.sr = Math.sin(cam.roll);
}
/* Welt (relativ zum Auge) → Clip */
function proj(x, y, z) {
  var x1 = x * view.cy - z * view.sy, z1 = x * view.sy + z * view.cy, y2 = y * view.cp - z1 * view.sp, z2 = y * view.sp + z1 * view.cp;
  var a = x1 / view.tan - cam.dx * z2, b = y2 / view.tan - cam.dy * z2;
  return [(a * view.cr + b * view.sr) / ASP, b * view.cr - a * view.sr, z2];
}
function toScreen(x, y, z) { var c = proj(x, y, z); return c[2] < .1 ? null : [(c[0] / c[2] * .5 + .5) * W, (.5 - c[1] / c[2] * .5) * H, H * .5 / (view.tan * c[2])]; }
/* Aufrechtes Schild am Punkt (x, h über Boden, z) */
function board(t, uv, x, y, z, l, b, w, h, col, o) {
  o = o || {}; var r = Math.hypot(x, z) || 1, rx = z / r, rz = -x / r, e = y - M.eye, s = o.spin || 0, cs = Math.cos(s), sn = Math.sin(s), c = [], d = [];
  for (var i = 0; i < 4; i++) {
    var px = l + (i & 1 ? w : 0), py = b + (i & 2 ? 0 : h);
    if (s) { var q = px * cs - py * sn; py = px * sn + py * cs; px = q; }
    var X = x + rx * px, Y = e + py, Z = z + rz * px; c.push(proj(X, Y, Z)); d.push([X, Y, Z]); if (c[i][2] < .15) return;
  }
  quad(t, c, uv, o.over ? null : d, col || WHITE, o.mode, o.add, o.flash, o.burn);
}
function ground(x, z, rad, col, mode, add) {
  var c = [], d = [];
  for (var i = 0; i < 4; i++) { var X = x + (i & 1 ? rad : -rad), Z = z + (i & 2 ? -rad : rad); var q = proj(X, -M.eye, Z); if (q[2] < .2) return; c.push(q); d.push([X, -M.eye, Z]); }
  quad(null, c, [0, 0, 1, 1], d, col, mode, add);
}
function screenQuad(t, x, y, w, h, uv, col, mode, add, rot) {
  var c = [], cs = Math.cos(rot || 0), sn = Math.sin(rot || 0);
  for (var i = 0; i < 4; i++) { var a = i & 1 ? w / 2 : -w / 2, b = i & 2 ? h / 2 : -h / 2; c.push([((x + a * cs - b * sn) / S.w) * 2 - 1, 1 - ((y + a * sn + b * cs) / S.h) * 2, 1]); }
  quad(t, c, uv, null, col || WHITE, mode, add);
}

/* ---------- Entfernungskarte für die Spiellogik ---------- */
var dmap = null;
function sceneDist(x, y, z) {
  if (!dmap) return 99;
  var u = Math.atan2(x, z) / M.yaw * .5 + .5, v = (M.t[1] - y / Math.hypot(x, z)) / (M.t[1] - M.t[0]);
  if (u < 0 || u > 1 || v < 0 || v > 1) return 99;
  return Math.pow(2, dmap.data[((Math.min(dmap.height - 1, v * dmap.height) | 0) * dmap.width + Math.min(dmap.width - 1, u * dmap.width | 0)) * 4] / 255 * 7);
}

/* ---------- Gegner ---------- */
var KIND = {
  crawler: { h: .72, w: 1.25, core: [0, .3], hp: 70, speed: 4.4, reach: 2.7, fps: 13, dieFps: 9, hud: .95 },
  stahlwolf: { h: 1.4, w: .95, core: [0, .95], hp: 115, speed: 5.4, reach: 2.9, fps: 11, dieFps: 9, hud: 1.6 },
  kreuzlauf: { h: 1.45, w: 1.15, core: [0, 1.12], hp: 155, speed: 2.5, reach: 5.5, fps: 9, dieFps: 6, hud: 1.65 },
  flimmer: { h: 1.95, w: .95, core: [0, 1.72], hp: 90, speed: 3.4, reach: 2.8, fps: 11, dieFps: 7, hud: 2.15 }
};
var foes = [], parts = [], pops = [], beams = [], score = { kills: 0, shots: 0, hits: 0, heads: 0 };
function spawn(kind, deg, dist, o) {
  var k = KIND[kind], a = deg * (S.p ? .66 : 1) * Math.PI / 180, f = { kind: kind, k: k, x: Math.sin(a) * dist, z: Math.cos(a) * dist, scale: 1, hp: k.hp, speed: k.speed * rnd(.92, 1.08), state: 'run', t: 0, anim: rnd(0, 1), flash: 0, flinch: 0, push: 0, seed: rnd(0, 99), cd: 0, clip: 'locomotion', face: 1, weave: rnd(.2, .7), born: gameT };
  for (var n in o || {}) f[n] = o[n];
  f.max = f.hp; foes.push(f); return f;
}
function alive() { return foes.filter(function (f) { return f.state !== 'die'; }); }
function yawOf(f) { return Math.atan2(f.x, f.z); }
function hurt(f, dmg, o) {
  if (f.state === 'die' || f.immune) return false;
  o = o || {}; f.hp -= dmg; f.flash = 1; f.flinch = 1; f.push = f.boss ? .02 : .12 * (o.push || 1);
  if (o.number !== false) pop(Math.round(dmg), f.x, f.k.hud * f.scale, f.z, o.head ? GOLD : PAPER, o.head ? 34 : 25);
  if (f.onHurt) f.onHurt(f, dmg, o);
  if (f.hp <= 0) { kill(f, o); return true; }
  return false;
}
function kill(f, o) {
  f.hp = 0; f.state = 'die'; f.t = 0; f.anim = 0; f.clip = 'death'; score.kills++;
  if (!f.boss) { boom(f.x, f.k.h * .5 * f.scale, f.z, 1.5 * f.scale); sfx('boom', .5, rnd(.92, 1.12), yawOf(f)); sfx('down', .35, rnd(.9, 1.1), yawOf(f)); cam.shake = Math.max(cam.shake, .35); streak(f); }
  if (api.onKill) api.onKill(f, o || {});
}
var chain = { n: 0, t: 0 };
function streak(f) {
  chain.n = gameT - chain.t < 2.6 ? chain.n + 1 : 1; chain.t = gameT;
  var row = { 2: L('DOPPELKILL', 'DOUBLE KILL'), 3: L('DREIFACHKILL', 'TRIPLE KILL'), 5: L('AMOKLAUF', 'RAMPAGE'), 8: L('UNAUFHALTSAM', 'UNSTOPPABLE'), 12: L('LEGENDÄR', 'LEGENDARY') }[chain.n];
  if (row && !api.noStreak) stamp(row, chain.n > 4 ? '#ff9a4a' : GOLD);
}
function boom(x, y, z, size, quiet) {
  parts.push({ type: 'boom', x: x, y: y, z: z, s: size * 1.5, t: 0, life: .75, rot: rnd(0, TAU) });
  parts.push({ type: 'glow', x: x, y: y, z: z, s: size * 3.2, t: 0, life: .35, c: [1, .6, .25] });
  sparks(x, y, z, Math.round(5 + size * 3), size);
}
function sparks(x, y, z, n, v) { for (var i = 0; i < n; i++) parts.push({ type: 'spark', x: x, y: y, z: z, vx: rnd(-3, 3) * v, vy: rnd(1, 5) * v, vz: rnd(-3, 3) * v, t: 0, life: rnd(.35, .8) }); }
function burst(x, y, z, s, c) { parts.push({ type: 'hit', x: x, y: y, z: z, s: s, t: 0, life: .11, rot: rnd(0, TAU), cell: Math.random() * 4 | 0, c: c }); }
function pop(text, x, y, z, color, size) { pops.push({ text: String(text), x: x + rnd(-.25, .25), y: y, z: z, c: color, s: size, t: 0 }); if (pops.length > 26) pops.shift(); }
var stampNow = null;
function stamp(text, color, sub, life, size) { stampNow = { text: text, c: color || GOLD, sub: sub, t: 0, life: life || 1.15, size: size || 62 }; sfx('stamp', .55); }

function drawFoe(f) {
  var clips = A.meta.atlas[f.kind], fr = clips.clips[f.clip] || clips.clips.locomotion, i;
  if (f.clip === 'death') i = Math.min(fr.length - 1, f.anim * f.k.dieFps | 0);
  else if (f.clip === 'attack') i = clamp(f.anim * fr.length | 0, 0, fr.length - 1);
  else i = (f.anim * f.k.fps | 0) % fr.length;
  var q = fr[i], s = f.scale / clips.ppm, aw = M.atlasSize[0], ah = M.atlasSize[1], flip = f.face < 0;
  var uv = [q[0] / aw, q[1] / ah, (q[0] + q[2]) / aw, (q[1] + q[3]) / ah]; if (flip) uv = [uv[2], uv[1], uv[0], uv[3]];
  var l = flip ? -(q[4] + q[2]) * s : q[4] * s, jit = f.flinch * .05 * Math.sin(realT * 70), r = Math.hypot(f.x, f.z), far = clamp((r - 12) / 60, 0, .35), g = api.haze || [1, 1, 1];
  var burn = f.state === 'die' ? clamp((f.t - (f.boss ? 2.2 : .75)) / .9, 0, 1) : 0;
  board(tex.atlas, uv, f.x, 0, f.z, l + jit, (q[5] - q[3]) * s, q[2] * s, q[3] * s, [lerp(1, g[0], far), lerp(1, g[1], far), lerp(1, g[2], far), 1], { flash: f.flash * .8, burn: burn > 0 ? .001 + burn : 0 });
}

/* ---------- Zielen und Eingabe ---------- */
var LIM = M.variant === 'lanze' ? [-.5, .5, -.52, .06] : [-.72, .72, -.32, .3];
var ptr = null, idle = 0, bot = QS.get('auto') === '1', everTouched = false, snap = null, hand = { x: 640, y: 560, a: 0 };
/* Tiefster Blick: höchstens knapp unter den aufgenommenen Bildrand */
function floorPitch() { return Math.max(LIM[2], Math.atan(M.t[0]) + Math.atan(TANV / cam.zoom) - .12); }
function look(dx, dy) { cam.yaw = clamp(cam.yaw + dx, LIM[0], LIM[1]); cam.pitch = clamp(cam.pitch + dy, floorPitch(), LIM[3]); }
function aimErr(x, y, z) { var a = Math.atan2(x, z) - cam.yaw, p = Math.atan2(y - M.eye, Math.hypot(x, z)) - cam.pitch; return [a, p, Math.hypot(a, p)]; }
/* Punkt der Fadenkreuz-Linie auf Höhe des Gegners: Versatz in Metern */
function offsetAt(f) { var r = Math.hypot(f.x, f.z), a = cam.yaw - yawOf(f); return Math.abs(a) > 1 ? null : { x: Math.tan(a) * r, y: M.eye + Math.tan(cam.pitch) * r / Math.cos(a), r: r }; }
function corePos(f) { return [f.x, f.k.core[1] * f.scale, f.z]; }
function visible(f, y) { return sceneDist(f.x, y - M.eye, f.z) > Math.hypot(f.x, y - M.eye, f.z) - .6; }
function under(f, extra) {
  var o = offsetAt(f); if (!o) return null; var e = (extra === undefined ? .16 + o.r * .012 : extra), w = f.k.w * .5 * f.scale + e;
  if (Math.abs(o.x) > w || o.y < -.1 - e || o.y > f.k.h * f.scale + e) return null;
  o.head = Math.hypot(o.x, o.y - f.k.core[1] * f.scale) < .24 * f.scale + o.r * .004; return o;
}
function nearest(maxAng, pt) {
  var best = null, bd = maxAng;
  alive().forEach(function (f) { if (f.immune) return; var c = corePos(f), a = Math.atan2(c[0], c[2]) - (pt ? pt[0] : cam.yaw), p = Math.atan2(c[1] - M.eye, Math.hypot(c[0], c[2])) - (pt ? pt[1] : cam.pitch), d = Math.hypot(a, p * .7); if (d < bd && visible(f, c[1])) { bd = d; best = f; } });
  return best;
}
function stagePos(e) { var r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r.height]; }
function pointAngles(p) { var x = (p[0] * 2 - 1) * ASP * TANV / cam.zoom, y = (1 - p[1] * 2) * TANV / cam.zoom; return [cam.yaw + Math.atan(x), cam.pitch + Math.atan(y)]; }
function touch() { idle = 0; everTouched = true; if (bot && QS.get('auto') !== '1') { bot = false; if (api.onTake) api.onTake(); } unlock(); }
glc.addEventListener('pointerdown', function (e) {
  e.preventDefault(); if (hostPaused || document.hidden || state !== 'play' || ptr || e.button > 0) return; touch(); try { glc.setPointerCapture(e.pointerId); } catch (x) {}
  var p = stagePos(e); ptr = { id: e.pointerId, x: p[0], y: p[1], sx: p[0], sy: p[1], t: realT, moved: 0 }; snap = null; if (api.onDown) api.onDown(p);
});
window.addEventListener('pointermove', function (e) {
  if (!ptr || e.pointerId !== ptr.id) return; idle = 0;
  var p = stagePos(e), dx = p[0] - ptr.x, dy = p[1] - ptr.y; ptr.x = p[0]; ptr.y = p[1]; ptr.moved = Math.max(ptr.moved, Math.hypot((p[0] - ptr.sx) * ASP, p[1] - ptr.sy));
  if (state !== 'play') return;
  var g = 2 * TANV / cam.zoom * (api.sens || 1.25), n = nearest(.09 / cam.zoom), slow = n ? .72 : 1; look(dx * ASP * g * slow, -dy * g * slow);
});
function up(e) {
  if (!ptr || e.pointerId !== ptr.id) return; var q = ptr; ptr = null; idle = 0;
  var tap = q.moved < .03 && realT - q.t < .3; if (state !== 'play') return;
  if (api.onUp && api.onUp(tap, q)) return;
  if (tap) tapAim([q.x, q.y]);
}
function cancelAim() {
  ptr = null; snap = null; idle = 0;
  if (api && api.onTake) api.onTake();
}
window.addEventListener('pointerup', up);
window.addEventListener('pointercancel', function (e) { if (ptr && e.pointerId === ptr.id) cancelAim(); });
function tapAim(p) { var a = pointAngles(p), f = nearest(.2, a); snap = f ? { f: f, t: 0 } : { a: a, t: 0 }; }
glc.addEventListener('contextmenu', function (e) { e.preventDefault(); });
window.addEventListener('keydown', function (e) { if (e.key === ' ' && api.onAction && !$('action').hidden) { touch(); api.onAction(); } });

function steer(target, dt, rate) { /* target: [x, y über Boden, z] */
  var e = aimErr(target[0], target[1], target[2]), k = 1 - Math.exp(-dt * rate); look(e[0] * k, e[1] * k); return e[2];
}

/* ---------- Waffen (Automatikfeuer, sobald ein Gegner im Fadenkreuz ist) ---------- */
var GUNS = {
  0: { name: L('PULSKARABINER', 'PULSE CARBINE'), rate: .115, dmg: 32, mag: 30, reload: .75, snd: 'shot', vol: .42, kick: .006, range: 60, tip: [.606, .60], beam: [.65, .95, 1] },
  1: { name: L('ECHO-STREUWERFER', 'ECHO SCATTERGUN'), rate: .3, dmg: 26, pellets: 5, cone: .085, mag: 12, reload: .9, snd: 'echo', vol: .5, kick: .018, range: 26, tip: [.604, .60], beam: [1, .7, .35] },
  3: { name: L('BREACH S12', 'BREACH S12'), rate: .5, dmg: 46, pellets: 7, cone: .06, mag: 8, reload: 1, snd: 'echo', srate: .78, vol: .62, kick: .032, range: 22, tip: [.60, .53], beam: [1, .85, .55] }
};
var gun = null;
function equip(id) { gun = Object.assign({ id: id, ammo: GUNS[id] ? GUNS[id].mag : 0, cd: .3, rel: 0, back: 0, flash: 0, draw: 0 }, GUNS[id]); }
function fire(target) {
  gun.cd = gun.rate; gun.ammo--; gun.back = 1; gun.flash = .05; gun.cell = Math.random() * 4 | 0; gun.rot = rnd(0, TAU); cam.kick += gun.kick; score.shots++; sfx(gun.snd, gun.vol, (gun.srate || 1) * rnd(.96, 1.05));
  var list = [target];
  if (gun.pellets) alive().forEach(function (f) { if (f !== target && Math.abs(yawOf(f) - cam.yaw) < gun.cone + f.k.w * .4 * f.scale / Math.hypot(f.x, f.z) && Math.hypot(f.x, f.z) < gun.range * .6 && visible(f, f.k.core[1] * f.scale)) list.push(f); });
  list.forEach(function (f, i) {
    var u = under(f), r = Math.hypot(f.x, f.z), n = gun.pellets ? Math.max(1, Math.round(gun.pellets * (i ? .5 : 1) * clamp(1.25 - r / gun.range, .25, 1))) : 1, head = !!(u && u.head), d = gun.dmg * n * (head ? (api.coreMul || 1.6) : 1) * rnd(.93, 1.07);
    var hy = u ? clamp(u.y, .1, f.k.h * f.scale) : f.k.core[1] * f.scale, k = .3 / r;
    for (var j = 0; j < (gun.pellets ? 3 : 1); j++) { burst(f.x * (1 - k) + rnd(-.2, .2) * (gun.pellets ? 1 : 0), hy + rnd(-.15, .15), f.z * (1 - k), rnd(.5, .8) * (gun.pellets ? 1.2 : 1) * Math.sqrt(f.scale)); }
    beams.push({ x: f.x + rnd(-.1, .1), y: hy, z: f.z, t: 0, c: gun.beam }); score.hits++; if (head) score.heads++;
    sfx(head ? 'core' : 'hit', .3, rnd(.92, 1.1), yawOf(f)); mark = { t: 0, head: head, kill: hurt(f, d, { head: head, push: gun.pellets ? 2.4 : 1 }) };
  });
  if (gun.ammo <= 0) { gun.rel = gun.reload; sfx('reload', .5); }
}
var mark = null;
function gunTick(dt) {
  if (!gun) return; gun.draw = Math.min(1, gun.draw + dt * 4); gun.back = Math.max(0, gun.back - dt / Math.max(.1, gun.rate * .8)); gun.flash -= dt; gun.cd -= dt;
  if (gun.rel > 0) { gun.rel -= dt; if (gun.rel <= 0) { gun.ammo = gun.mag; sfx('reload', .5, 1.15); } return; }
  if (gun.manual || gun.cd > 0 || gun.draw < 1 || api.hold) return;
  var best = null, br = 1e9; alive().forEach(function (f) { if (f.immune) return; var o = under(f); if (o && o.r < br && o.r < (gun.range || 99) && visible(f, clamp(o.y, .15, f.k.h * f.scale))) { br = o.r; best = f; } });
  if (best) fire(best);
}
/* Waffenbild: im Querformat aufgenommen, im Hochformat an der unteren Bildkante verankert */
function gx(x) { return S.p ? S.x + (x - 640) * 1.2 - 40 : x; }
function gy(y) { return S.p ? S.h + (y - 720) * 1.2 : y; }
function drawGun() {
  if (!gun || api.scope > .55) return;
  var b = M.guns[gun.id], w = b[2] * 1280 * 1.16, h = b[3] * 720 * 1.16, e = gun.back * gun.back, d = 1 - gun.draw, rl = gun.rel > 0 ? Math.sin(clamp(1 - gun.rel / gun.reload, 0, 1) * Math.PI) : 0;
  var bob = Math.sin(realT * 1.9) * 3, x = (b[0] + b[2] * .5) * 1280 + 36 + e * 16 + (api.scope || 0) * -170, y = 722 - h * .5 + 8 + bob + e * 13 + d * d * 260 + rl * 150 + (api.scope || 0) * 60 - cam.kick * 500;
  if (gun.flash > 0) {
    var fx = gx(gun.tip[0] * 1280 - 6), fy = gy(gun.tip[1] * 720 + 8 + bob), c = gun.cell, u = .5 + (c % 2) * .125, v = (c >> 1) * .25;
    screenQuad(null, fx, fy, 420, 420, [0, 0, 1, 1], [1, .6, .3, .5], 1, 1); screenQuad(tex.fx, fx, fy, gun.pellets ? 330 : 230, gun.pellets ? 330 : 230, [u, v, u + .125, v + .25], [1, 1, 1, 1], 0, 1, gun.rot);
  }
  screenQuad(tex['gun' + gun.id], gx(x), gy(y), S.p ? w * 1.2 : w, S.p ? h * 1.2 : h, [0, 0, 1, 1], gun.flash > 0 ? [1.35, 1.2, 1.1, 1] : WHITE, 0, 0, -e * .035 + rl * .35 + d * .2);
}

/* ---------- Wetter ---------- */
var drops = []; for (var i = 0; i < 70; i++) drops.push([Math.random(), Math.random(), rnd(.5, 1)]);
function weather(dt) {
  var snow = api.weather === 'snow', shift = -cam.yaw * 1.1;
  drops.forEach(function (d) {
    d[1] += dt * d[2] * (snow ? .16 : 1.9); d[0] += dt * d[2] * (snow ? .05 : -.12); if (d[1] > 1.05) { d[1] = -.05; d[0] = Math.random(); }
    var x = (((d[0] + shift * d[2]) % 1) + 1) % 1 * (S.w + 120) - 60, y = d[1] * (S.h + 40) - 20;
    if (snow) { var s = 3 + d[2] * 6; screenQuad(null, x, y, s, s, [0, 0, 1, 1], [.9, .97, 1, .75], 1); }
    else screenQuad(null, x, y, 34 * d[2] + 12, 1.8, [0, 0, 1, 1], [.75, .82, .9, .26 * d[2]], 3, 0, 1.63);
  });
}

/* ---------- Hauptschleife ---------- */
var state = 'load', gameT = 0, realT = 0, last = 0, timeScale = 1, wantScale = 1, slowLeft = 0, hp = 100, tasks = [], hintText = '', hintA = 0, cleared = false;
var api = { sens: 1.25, scope: 0, haze: [1, 1, 1], update: null };
function after(t, fn) {
  var at = gameT + t, i = tasks.length;
  while (i && tasks[i - 1][0] > at) i--;
  tasks.splice(i, 0, [at, fn]);
}
function slow(scale, dur) { timeScale = scale; wantScale = scale; slowLeft = dur; }
function damagePlayer(n, f) { hp = Math.max(12, hp - n); fxState.hurt = 1; cam.shake = Math.max(cam.shake, .6); sfx('hurt', .5, rnd(.9, 1.05)); }

function tickFoes(dt) {
  for (var i = foes.length - 1; i >= 0; i--) {
    var f = foes[i], r = Math.hypot(f.x, f.z); f.t += dt; f.flash = Math.max(0, f.flash - dt * 11); f.flinch = Math.max(0, f.flinch - dt * 6);
    if (f.push > 0) { var p = Math.min(f.push, dt * 1.6); f.x += f.x / r * p; f.z += f.z / r * p; f.push -= p; }
    if (f.state === 'die') { f.anim += dt; if (f.tick) f.tick(f, dt); if (f.t > (f.boss ? 3.2 : 1.7)) foes.splice(i, 1); continue; }
    if (f.tick) { f.tick(f, dt); continue; }
    f.anim += dt * (f.state === 'run' ? 1 : 1.35);
    if (f.state === 'run') {
      f.clip = 'locomotion';
      if (r > Math.max(f.k.reach, api.minReach || 0) * (f.scale > 1 ? 1.6 : 1)) { var a = yawOf(f), side = Math.sin(gameT * 1.7 + f.seed) * f.weave; f.x += (-Math.sin(a) * f.speed + Math.cos(a) * side) * dt; f.z += (-Math.cos(a) * f.speed - Math.sin(a) * side) * dt; }
      else { f.cd -= dt; if (f.cd <= 0) { f.state = 'hit'; f.anim = 0; f.clip = 'attack'; f.did = false; } }
    } else if (f.state === 'hit') {
      if (!f.did && f.anim > .55) { f.did = true; damagePlayer(f.bite || 7, f); }
      if (f.anim >= 1) { f.state = 'run'; f.cd = rnd(.7, 1.3); f.anim = 0; }
    }
  }
}
function tickParts(dt) {
  for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.t += dt; if (p.type === 'spark') { p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .03) { p.y = .03; p.vy *= -.35; } } if (p.t > p.life) parts.splice(i, 1); }
  for (i = beams.length - 1; i >= 0; i--) { beams[i].t += dt; if (beams[i].t > (beams[i].life || .07)) beams.splice(i, 1); }
  for (i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > .75) pops.splice(i, 1); }
}
function drawParts() {
  parts.forEach(function (p) {
    var k = p.t / p.life;
    if (p.type === 'boom') { var n = Math.min(15, k * 16 | 0), u = (n % 4) * .125, v = (n >> 2) * .25; board(tex.fx, [u + .001, v + .002, u + .124, v + .248], p.x, p.y, p.z, -p.s, -p.s, p.s * 2, p.s * 2, [1.15, 1.1, 1.05, 1], { add: 1, spin: p.rot, over: true }); }
    else if (p.type === 'glow') board(null, [0, 0, 1, 1], p.x, p.y, p.z, -p.s, -p.s, p.s * 2, p.s * 2, [p.c[0], p.c[1], p.c[2], (1 - k) * .75], { mode: 1, add: 1, over: true });
    else if (p.type === 'hit') { var hu = .75 + (p.cell % 2) * .125, hv = (p.cell >> 1) * .25; board(tex.fx, [hu, hv, hu + .125, hv + .25], p.x, p.y, p.z, -p.s, -p.s, p.s * 2, p.s * 2, p.c || [1.3, 1.2, 1, 1], { add: 1, spin: p.rot, over: true }); }
    else if (p.type === 'spark') board(null, [0, 0, 1, 1], p.x, p.y, p.z, -.05, -.05, .1, .1, [2, 1.1, .4, 1 - k], { mode: 1, add: 1, over: true });
    else if (p.type === 'ring') ground(p.x, p.z, p.s * Math.sqrt(k), [p.c[0], p.c[1], p.c[2], (1 - k)], 2, 1);
    else if (p.type === 'flame') { var fn = (p.t * 14 | 0) % 16, fu = .5 + (fn % 4) * .0625, fv = .5 + (fn >> 2) * .125; board(tex.fx, [fu, fv, fu + .062, fv + .124], p.x, p.y, p.z, -p.s, -p.s * .4, p.s * 2, p.s * 2, [1, 1, 1, Math.min(1, (1 - k) * 3)], { add: 1, over: true }); }
  });
}
function beamDraw(b) {
  /* Mündung auf dem Bildschirm, Ziel aus der Welt */
  var e = proj(b.x, b.y - M.eye, b.z), f = b.from; if (e[2] < .3) return;
  var x0 = f ? (f[0] / (ASP * view.tan) / f[2] * .5 + .5) * S.w : gx(gun.tip[0] * 1280), y0 = f ? (.5 - f[1] / view.tan / f[2] * .5) * S.h : gy(gun.tip[1] * 720);
  var x1 = (e[0] / e[2] * .5 + .5) * S.w, y1 = (.5 - e[1] / e[2] * .5) * S.h, k = 1 - b.t / (b.life || .07), len = Math.hypot(x1 - x0, y1 - y0);
  screenQuad(null, (x0 + x1) / 2, (y0 + y1) / 2, len, b.w || 7, [1, 0, 0, 1], [b.c[0], b.c[1], b.c[2], k], 3, 1, Math.atan2(y1 - y0, x1 - x0));
}
function render(dt) {
  setView(); gl.viewport(0, 0, glc.width, glc.height); curTex = null; nv = 0;
  gl.useProgram(progPano.p); gl.bindBuffer(gl.ARRAY_BUFFER, panoBuf); for (var i = 1; i < 8; i++) gl.disableVertexAttribArray(i);
  var loc = gl.getAttribLocation(progPano.p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.pano.t); gl.uniform1i(progPano.u.t, 0);
  gl.uniform4f(progPano.u.uP, M.yaw, M.t[0], M.t[1], 0); gl.uniform4f(progPano.u.c, cam.yaw, view.p, view.tan, 0); gl.uniform4f(progPano.u.s, cam.dx, cam.dy, cam.roll, ASP); gl.uniform4f(progPano.u.e, fxState.bolt, fxState.gray, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  var list = foes.slice().sort(function (a, b) { return b.x * b.x + b.z * b.z - a.x * a.x - a.z * a.z; });
  list.forEach(function (f) { ground(f.x, f.z, f.k.w * .85 * f.scale, [0, 0, 0, .62 * (f.state === 'die' ? clamp(1.6 - f.t, 0, 1) : 1)], 1); });
  if (api.under) api.under();
  list.forEach(function (f) { drawFoe(f); if (f.draw) f.draw(f); });
  drawParts(); beams.forEach(beamDraw); if (api.over) api.over(); weather(dt); drawGun();
  screenQuad(null, S.x, S.y, S.w, S.h, [0, 0, 1, 1], [0, 0, 0, fxState.vig], 4);
  if (fxState.hurt > .01) screenQuad(null, S.x, S.y, S.w, S.h, [0, 0, 1, 1], [1, .08, .03, fxState.hurt * .5], 4);
  if (fxState.flash > .01) screenQuad(null, S.x, S.y, S.p ? 2400 : 3600, S.p ? 3000 : 2000, [.45, .45, .55, .55], [1, .95, .85, fxState.flash], 1, 1);
  flush();
}
var panoBuf;

/* ---------- HUD ---------- */
function text(s, x, y, size, color, align, alpha, stroke) {
  hx.globalAlpha = alpha === undefined ? 1 : alpha; hx.font = '700 ' + size * U + 'px NS,"Arial Narrow",sans-serif'; hx.textAlign = align || 'left'; hx.textBaseline = 'middle';
  if (stroke !== 0) { hx.lineWidth = (stroke || size * .16) * U; hx.lineJoin = 'round'; hx.strokeStyle = 'rgba(4,10,14,.78)'; hx.strokeText(s, x * U, y * U); }
  hx.fillStyle = color; hx.fillText(s, x * U, y * U); hx.globalAlpha = 1;
}
/* Schriftgröße, mit der s in max Pixel passt */
function fit(s, size, max) { hx.font = '700 ' + size * U + 'px NS,"Arial Narrow",sans-serif'; return size * Math.min(1, max * U / hx.measureText(s).width); }
function panel(x, y, w, h, a) { hx.fillStyle = 'rgba(7,16,21,' + (a || .62) + ')'; hx.beginPath(); if (hx.roundRect) hx.roundRect(x * U, y * U, w * U, h * U, 7 * U); else hx.rect(x * U, y * U, w * U, h * U); hx.fill(); }
function bar(x, y, w, h, k, c) { hx.fillStyle = 'rgba(255,255,255,.16)'; hx.fillRect(x * U, y * U, w * U, h * U); hx.fillStyle = c; hx.fillRect(x * U, y * U, w * clamp(k, 0, 1) * U, h * U); }
function line(x0, y0, x1, y1, w, c) { hx.strokeStyle = c; hx.lineWidth = w * U; hx.beginPath(); hx.moveTo(x0 * U, y0 * U); hx.lineTo(x1 * U, y1 * U); hx.stroke(); }
var hpShown = 100;
function drawHud(dt) {
  hx.clearRect(0, 0, W, H); if (state !== 'play') return;
  if (api.hud) api.hud(dt);
  pops.forEach(function (p) { var s = toScreen(p.x, p.y - M.eye + p.t * .9, p.z); if (s) text(p.text, s[0] / U, s[1] / U, p.s * (1 + .5 * Math.max(0, .12 - p.t) / .12), p.c, 'center', clamp((.75 - p.t) * 4, 0, 1)); });
  /* kleine Lebensbalken verletzter Gegner */
  alive().forEach(function (f) { if (f.boss || f.hp >= f.max) return; var s = toScreen(f.x, f.k.hud * f.scale - .12 - M.eye, f.z); if (!s) return; var w = clamp(s[2] / U * .7, 26, 90); bar(s[0] / U - w / 2, s[1] / U, w, 5, f.hp / f.max, RED); });
  if (!api.scope || api.scope < .5) {
    var gap = 9 + (gun ? gun.back * 9 : 0), hot = mark && mark.t < .16, cc = nearest(.03) ? '#ff8a5a' : '#ffffff';
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { line(S.x + d[0] * gap, S.y + d[1] * gap, S.x + d[0] * (gap + 13), S.y + d[1] * (gap + 13), 5, 'rgba(0,0,0,.45)'); line(S.x + d[0] * gap, S.y + d[1] * gap, S.x + d[0] * (gap + 13), S.y + d[1] * (gap + 13), 2.6, cc); });
    if (hot) { var hc = mark.kill ? RED : mark.head ? GOLD : '#fff', q = 13 + mark.t * 50; [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (d) { line(S.x + d[0] * q, S.y + d[1] * q, S.x + d[0] * (q + 12), S.y + d[1] * (q + 12), mark.kill ? 5 : 3.5, hc); }); }
  }
  if (mark) mark.t += dt;
  hpShown = lerp(hpShown, hp, 1 - Math.exp(-dt * 8));
  if (!api.noStatus) {
    var by = S.h - 86; panel(24, by, 236, 62); text('+', 42, by + 32, 34, MINT, 'left', 1, 0); text(String(Math.round(hpShown)), 68, by + 32, 34, PAPER, 'left', 1, 0); bar(128, by + 25, 114, 13, hpShown / 100, hpShown < 35 ? RED : MINT);
    if (gun) { var rx = S.w - 240; panel(rx, by, 216, 62); var low = gun.ammo <= gun.mag * .25; text(gun.rel > 0 ? '--' : String(gun.ammo), rx + 18, by + 32, 40, low ? '#ff8a5a' : PAPER, 'left', 1, 0); text(gun.name, rx + 200, by + 32, 21, '#bcd0ce', 'right', 1, 0); }
  }
  if (stampNow) {
    stampNow.t += dt; var k = stampNow.t, a = clamp((stampNow.life - k) * 5, 0, 1), zi = S.p ? .25 : .9, z = k < .12 ? 1 + zi - k / .12 * zi : 1, sy = S.p ? 350 + S.top * .35 : stampNow.size < 50 ? 164 : 190; text(stampNow.text, S.x, sy, fit(stampNow.text, stampNow.size, S.w - 70) * z, stampNow.c, 'center', a); if (stampNow.sub) text(stampNow.sub, S.x, sy + 50, fit(stampNow.sub, 30, S.w - 50), PAPER, 'center', a);
    if (k > stampNow.life) stampNow = null;
  }
  hintA = clamp(hintA + (hintText ? dt : -dt) * 5, 0, 1); if (hintText) hintLast = hintText;
  if (hintA > 0) { var hs = fit(hintLast, 33, S.w - 90), hw = hx.measureText(hintLast).width / U * hs / 33 + 48, hy = S.h - (S.p ? 158 : 80); hx.globalAlpha = hintA; panel(S.x - hw / 2, hy, hw, 54, .78); text(hintLast, S.x, hy + 28, hs, PAPER, 'center', hintA, 0); }
  if (hand.a > .01) drawHand(hand.x, hand.y, hand.a, hand.down);
}
var hintLast = '';
function hint(s) { hintText = s || ''; }
var HAND = null;
function drawHand(x, y, a, down) {
  if (!HAND) HAND = new Path2D('M9 1.5a2.4 2.4 0 0 1 4.8 0V11l1.2-.1c.8-.7 2.6-.5 3.1.6 1-.5 2.6-.2 3 1 1.200-.3 2.800.4 2.900 2.100V20c0 5-3.200 8.500-8 8.500h-2.500c-3 0-4.700-1.200-6.300-3.700L1.700 17.500c-1.300-2.200 1.400-4.100 3.200-2.300L9 18.800z');
  if (down) { hx.globalAlpha = a * .5; hx.fillStyle = MINT; hx.beginPath(); hx.arc(x * U, y * U, 34 * U, 0, TAU); hx.fill(); }
  hx.save(); hx.globalAlpha = a; hx.translate((x - 24) * U, (y - 4) * U); hx.scale(2.5 * U * (down ? .94 : 1), 2.5 * U * (down ? .94 : 1)); hx.lineWidth = 1.4; hx.strokeStyle = '#071015'; hx.fillStyle = '#fff'; hx.fill(HAND); hx.stroke(HAND); hx.restore(); hx.globalAlpha = 1;
}

/* ---------- Vorführ-Hand: zielt selbst, wenn niemand spielt ---------- */
var botT = 0, botYaw = 0;
function botTick(dt) {
  botT += dt; var ox = cam.yaw, op = cam.pitch;
  if (api.bot) api.bot(dt); else {
    var best = null, bs = 1e9; alive().forEach(function (f) { if (f.immune) return; var r = Math.hypot(f.x, f.z), c = corePos(f), s = r + Math.abs(yawOf(f) - cam.yaw) * 14; if (s < bs && visible(f, c[1])) { bs = s; best = f; } });
    if (best) steer([best.x, best.k.core[1] * best.scale * .95, best.z], dt, 6.5);
  }
  hand.a = Math.min(1, hand.a + dt * 4); var rx = S.p ? 230 : 340, y0 = S.p ? 850 : 430, y1 = S.p ? 1010 : 575; hand.x = clamp(hand.x + (cam.yaw - ox) * 620, S.x - rx, S.x + rx); hand.y = clamp(hand.y - (cam.pitch - op) * 620, y0, y1);
  hand.x = lerp(hand.x, S.x, dt * .5); hand.y = lerp(hand.y, S.p ? 930 : 520, dt * .5); if (!api.bot) hand.down = true;
}

function step(rdt) {
  realT += rdt; if (slowLeft > 0) { slowLeft -= rdt; if (slowLeft <= 0) wantScale = 1; } timeScale = lerp(timeScale, wantScale, 1 - Math.exp(-rdt * (wantScale > timeScale ? 6 : 30)));
  var dt = rdt * timeScale;
  if (state === 'play') {
    if (!ptr) idle += rdt; if (!bot && idle > (everTouched ? 13 : 4.2)) { bot = true; if (api.onBot) api.onBot(); }
    gameT += dt; while (tasks.length && tasks[0][0] <= gameT) tasks.shift()[1]();
    if (snap) { snap.t += rdt; var tgt = snap.f ? corePos(snap.f) : null; if (tgt) steer(tgt, rdt, 20); else { var k = 1 - Math.exp(-rdt * 20); look((snap.a[0] - cam.yaw) * k, (snap.a[1] - cam.pitch) * k); } if (snap.t > (snap.f ? .9 : .25) || (snap.f && snap.f.state === 'die')) snap = null; }
    else if (!bot && ptr && !api.noMagnet) { var n = nearest(.075 / cam.zoom); if (n) steer([n.x, n.k.core[1] * n.scale * .9, n.z], rdt, 3.2); }
    if (bot) botTick(rdt); else hand.a = Math.max(0, hand.a - rdt * 6);
    if (hp < 100) hp = Math.min(100, hp + rdt * 2.5);
    if (api.update) api.update(dt, rdt);
    gunTick(dt); cam.pitch = Math.max(cam.pitch, floorPitch());
  }
  tickFoes(state === 'cards' ? 0 : dt); tickParts(dt);
  cam.shake = Math.max(0, cam.shake - rdt * 1.7); cam.kick *= Math.exp(-rdt * 13); fxState.hurt = Math.max(0, fxState.hurt - rdt * 1.6); fxState.flash = Math.max(0, fxState.flash - rdt * 2.4); fxState.bolt = Math.max(0, fxState.bolt - rdt * 3);
}
function frame(t) {
  requestAnimationFrame(frame); if (hostPaused || document.hidden || state === 'load') { last = 0; return; }
  if (last && t - last < (state === 'cards' ? 65 : 15)) return;
  var dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; dt *= +(QS.get('speed') || 1);
  if (state === 'end') return; step(dt); render(dt); drawHud(dt);
}

/* ---------- Kartenwahl und Endkarte ---------- */
function choose(title, cards, done) {
  state = 'cards'; ptr = null; snap = null; hintText = ''; var box = $('cards'), t0 = Date.now(), picked = false, timer; box.innerHTML = '<h2></h2><div class="row"></div>'; box.firstChild.textContent = title;
  cards.forEach(function (c, i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'card ' + (c.cls || ''); b.innerHTML = '<b></b><img alt=""><i></i><u></u>'; b.children[0].textContent = c.name; b.children[1].src = A.img[c.img]; b.children[2].textContent = c.text; b.children[3].textContent = L('WÄHLEN', 'SELECT');
    b.onclick = function (e) { if (picked || hostPaused || document.hidden || Date.now() - t0 < 170) return; if (e && e.isTrusted) touch(); picked = true; clearTimeout(timer); sfx('perk', .6); sfx('click', .5); b.classList.add('picked'); [].forEach.call(box.lastChild.children, function (n) { if (n !== b) n.classList.add('dim'); }); setTimeout(function () { box.hidden = true; state = 'play'; last = 0; idle = bot ? 9 : 0; done(c.id); }, 420); };
    box.lastChild.appendChild(b);
  });
  box.hidden = false; hudc.getContext('2d').clearRect(0, 0, W, H);
  /* Ohne Auswahl entscheidet die Vorführung. */
  var remain = bot ? 2100 : 7000, checkAt = performance.now();
  function wait() {
    if (picked || state !== 'cards' || (everTouched && !bot)) return;
    var now = performance.now();
    if (!hostPaused && !document.hidden) remain -= Math.min(300, now - checkAt);
    checkAt = now;
    if (remain > 0) timer = setTimeout(wait, 200);
    else box.lastChild.children[Math.min(cards.length - 1, api.autoPick || 0)].click();
  }
  wait();
}
function action(label, svg, fn) { var b = $('action'); if (!label) { b.hidden = true; api.onAction = null; return; } b.innerHTML = svg + '<span></span>'; b.lastChild.textContent = label; b.hidden = false; api.onAction = fn; }
$('action').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (hostPaused || document.hidden || state !== 'play') return; touch(); if (api.onAction) api.onAction(); });
function finish(o) {
  if (state === 'end') return; state = 'end'; action(null); $('rank').src = A.img['rank' + (o.rank || 'S')]; $('endTitle').textContent = o.title; $('endText').textContent = o.text; $('end').hidden = false; hx.clearRect(0, 0, W, H); sfx('clear', .7); win();
}
function win() { if (!cleared) { cleared = true; once('wm:cleared'); } }
function reset() {
  foes = []; parts = []; pops = []; beams = []; tasks = []; score = { kills: 0, shots: 0, hits: 0, heads: 0 }; api.score = score; hp = hpShown = 100; gameT = 0; chain = { n: 0, t: 0 }; stampNow = null; mark = null; snap = null; ptr = null; hintText = ''; timeScale = wantScale = 1; slowLeft = 0; idle = 0; last = 0;
  cam.yaw = 0; cam.pitch = M.variant === 'lanze' ? -.2 : -.02; cam.zoom = 1; cam.shake = cam.kick = 0; fxState.hurt = fxState.flash = fxState.gray = 0; $('end').hidden = true; $('cards').hidden = true; action(null); state = 'play'; api.start();
}
$('ctaTop').textContent = L('Gratis laden', 'Get it free'); $('ctaEnd').textContent = L('KOSTENLOS SPIELEN', 'PLAY FOR FREE'); $('replay').textContent = L('Nochmal spielen', 'Play again');
$('endFacts').textContent = L('Offline spielbar · 3 Karten · Endlose Wellen', 'Play offline · 3 maps · Endless waves');
$('ctaTop').onclick = $('ctaEnd').onclick = cta; $('replay').onclick = function () { touch(); bot = QS.get('auto') === '1'; reset(); };
var SP = '<svg viewBox="0 0 24 24" fill="none" stroke="#eef3f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#eef3f1"/>';
function soundIcon() { $('sound').innerHTML = SP + (soundOn ? '<path d="M16.500 8.500a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>') + '</svg>'; $('sound').setAttribute('aria-pressed', String(soundOn)); }
$('sound').onclick = function () { if (soundOn && !touched) { touch(); return; } soundOn = !soundOn; soundIcon(); unlock(); }; soundIcon();

/* ---------- Start ---------- */
function boot() {
  resize(); $('outer').style.backgroundImage = $('end').style.backgroundImage = 'url(' + A.img.art + ')';
  var names = Object.keys(A.img).filter(function (k) { return /^(pano|depth|atlas|fx|gun\d)$/.test(k); }), left = names.length, ims = {};
  setTimeout(function () { once('wm:ready'); }, 1500);
  names.forEach(function (n) {
    var im = new Image(); im.onload = function () { ims[n] = im; if (--left) return;
      try { initGL(); } catch (e) { /* ohne WebGL direkt zur Endkarte */ once('wm:ready'); finish({ rank: 'S', title: L('HALTE DIE STELLUNG', 'HOLD THE LINE'), text: L('Überlebe endlose Roboterwellen.', 'Survive endless robot waves.') }); return; }
      upload(ims); glc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); state = 'load'; }); glc.addEventListener('webglcontextrestored', function () { initGL(); upload(ims); state = $('end').hidden ? 'play' : 'end'; });
      var c = document.createElement('canvas'); c.width = ims.depth.width; c.height = ims.depth.height; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(ims.depth, 0, 0); try { dmap = x.getImageData(0, 0, c.width, c.height); } catch (e) {}
      var go = function () { reset(); step(.016); render(.016); drawHud(.016); once('wm:ready'); if (QS.get('end') === '1') finish(api.demoEnd); requestAnimationFrame(frame); }, started = false, startOnce = function () { if (!started) { started = true; go(); } };
      if (document.fonts && document.fonts.load) { document.fonts.load('700 20px NS').then(startOnce, startOnce); setTimeout(startOnce, 800); } else startOnce();
    }; im.src = A.img[n];
  });
}
function upload(ims) { for (var n in ims) makeTex(n, ims[n], n === 'atlas' || /^gun/.test(n)); panoBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, panoBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); }

Object.assign(api, { S: S, fit: fit, M: M, L: L, cam: cam, fx: fxState, KIND: KIND, GUNS: GUNS, MINT: MINT, GOLD: GOLD, RED: RED, PAPER: PAPER, clamp: clamp, lerp: lerp, rnd: rnd, spawn: spawn, alive: alive, hurt: hurt, kill: kill, boom: boom, sparks: sparks, burst: burst, pop: pop, stamp: stamp, hint: hint, after: after, slow: slow, equip: equip, sfx: sfx, look: look, steer: steer, hitTest: under, offsetAt: offsetAt, visible: visible, yawOf: yawOf, nearest: nearest, tapAim: tapAim, pointAngles: pointAngles, damagePlayer: damagePlayer, choose: choose, action: action, finish: finish, win: win, text: text, panel: panel, bar: bar, line: line, toScreen: toScreen, board: board, ground: ground, parts: function () { return parts; }, addPart: function (p) { parts.push(p); }, addBeam: function (b) { beams.push(b); }, hx: hx, hand: hand,
  gun: function () { return gun; }, bot_on: function () { return bot; }, ptr: function () { return ptr; }, time: function () { return gameT; }, real: function () { return realT; }, U: function () { return U; }, foes: function () { return foes; }, setMark: function (m) { mark = m; }, hp: function () { return hp; }, boot: boot });
/* Prüf-Haken */
window.__ns = { state: function () { return { state: state, t: +gameT.toFixed(2), kills: score.kills, shots: score.shots, foes: alive().map(function (f) { return [f.kind, +(yawOf(f) * 57.3).toFixed(0), +Math.hypot(f.x, f.z).toFixed(1), Math.round(f.hp)]; }), hp: Math.round(hp), bot: bot, yaw: +cam.yaw.toFixed(3), pitch: +cam.pitch.toFixed(3), audio: ac ? ac.state : 'none', portrait: S.p, stage: [stage.clientWidth, stage.clientHeight], extra: api.info ? api.info() : null }; },
  step: function (s, draw) { for (var i = 0; i < s * 60 && state === 'play'; i++) step(1 / 60); if (draw !== false && state !== 'end') { render(.016); drawHud(.016); } return this.state(); } };
return api;
})();
