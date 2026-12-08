// Farbtürme: Soundeffekte per WebAudio statt der MP3-Schnipsel aus der App.
// Stimmung D-Dur-Pentatonik (D E F# A H) wie die Hintergrundmusik, weiche Einschwingzeit
// (kein Klicken), Tiefpass gegen Schärfe, leiser Raumhall, und jedes Mal ein wenig anders
// (Ton aus der Skala, Verstimmung um ein paar Cent, Lautstärke), damit Wiederholungen nicht nerven.
// Gleiche Schnittstelle wie vorher: sfx.play(name, {gain, rate, passive}), sfx.stop().
const sfx = (() => {
  const master = .55; // DEFAULT_SFX_VOLUME, lib/sound/volumeLevels.ts
  // Abgeglichen mit den alten Schnipseln: Spitzen etwa 60–75 % davon, damit die Musik hörbar bleibt.
  const levels = {pick:1.35,drop:1,invalid:1.5,tube:2,win:2,button:1.1,undo:2.4,combo:3.6};
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // MIDI-Nummern der D-Dur-Pentatonik
  const D4 = 62, E4 = 64, Fs4 = 66, A4 = 69, B4 = 71, D5 = 74, E5 = 76, Fs5 = 78, A5 = 81, B5 = 83, D6 = 86, E6 = 88, Fs6 = 90, A6 = 93, B6 = 95;
  const playing = new Set();
  let context = null, bus = null, enabled = true, epoch = 0, hostMuted = /[?&]muted=1/.test(location.search), paused = false;
  const last = {};
  const toggle = $('sound');
  function update() {
    toggle.setAttribute('aria-label', de ? 'Ton' : 'Sound');
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.setAttribute('title', de ? (enabled ? 'Ton ausschalten' : 'Ton einschalten') : (enabled ? 'Mute sound' : 'Enable sound'));
    toggle.className = 'sound' + (enabled ? '' : ' muted');
  }
  // Zufälliger Ton aus der Liste, aber nicht zweimal derselbe hintereinander.
  function pickNote(key, list) {
    let i = Math.floor(Math.random() * list.length);
    if (list.length > 1 && i === last[key]) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
    last[key] = i;
    return list[i];
  }
  const vary = (amount) => 1 + (Math.random() * 2 - 1) * amount;
  function build() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    context = new Audio();
    // Summe → Ausgang (die Pegel sind so gewählt, dass auch Landen + Turm + Sieg zusammen nicht übersteuern).
    const dest = context.destination;
    bus = context.createGain(); bus.gain.value = master;
    bus.connect(dest);
    // Kleiner Raum: zwei kurze Echos mit Tiefpass, sehr leise beigemischt.
    const send = context.createGain(); send.gain.value = .2;
    const d1 = context.createDelay(.5), d2 = context.createDelay(.5), fb = context.createGain(), damp = context.createBiquadFilter();
    d1.delayTime.value = .083; d2.delayTime.value = .131; fb.gain.value = .28; damp.type = 'lowpass'; damp.frequency.value = 2400;
    bus.connect(send); send.connect(damp); damp.connect(d1); damp.connect(d2); d1.connect(fb); d2.connect(fb); fb.connect(damp); d1.connect(dest); d2.connect(dest);
  }
  function unlock() {
    if (!context) build();
    if (!context) return null;
    return context.resume();
  }
  // Ein Ton: Sinus/Dreieck → Tiefpass → Hüllkurve (weicher Anstieg, exponentielles Ausklingen).
  function voice(out, t, freq, o) {
    const osc = context.createOscillator(), filter = context.createBiquadFilter(), env = context.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq * (o.from || 1), t);
    if (o.from) osc.frequency.exponentialRampToValueAtTime(freq, t + (o.glide || .03));
    if (o.to) osc.frequency.exponentialRampToValueAtTime(freq * o.to, t + (o.glide || o.dur));
    osc.detune.value = (Math.random() * 2 - 1) * 7;
    filter.type = 'lowpass'; filter.frequency.value = o.cutoff || 3200; filter.Q.value = .5;
    const a = o.attack || .006, peak = o.gain;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + a);
    env.gain.setTargetAtTime(0, t + a, o.dur / 4);
    osc.connect(filter); filter.connect(env); env.connect(out);
    osc.start(t); osc.stop(t + a + o.dur * 1.4 + .05);
    playing.add(osc);
    osc.onended = () => { playing.delete(osc); osc.disconnect(); filter.disconnect(); env.disconnect(); };
  }
  // Glöckchen/Marimba: Grundton + leiser Oberton (4×), der schneller verklingt.
  function bell(out, t, note, g, dur, cutoff) {
    const f = hz(note);
    voice(out, t, f, {gain: g, dur, attack: .005, cutoff: cutoff || 4200});
    voice(out, t, f * 4, {gain: g * .12, dur: dur * .3, attack: .004, cutoff: 9000});
  }
  // Weicher Plopp aus gefiltertem Rauschen (für das Feuerwerk), ohne Knacken.
  function puff(out, t, g) {
    const len = Math.floor(context.sampleRate * .25), buf = context.createBuffer(1, len, context.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = context.createBufferSource(), filter = context.createBiquadFilter(), env = context.createGain();
    src.buffer = buf; filter.type = 'lowpass'; filter.frequency.setValueAtTime(1400, t); filter.frequency.exponentialRampToValueAtTime(300, t + .2);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(g, t + .008); env.gain.setTargetAtTime(0, t + .008, .05);
    src.connect(filter); filter.connect(env); env.connect(out); src.start(t); src.stop(t + .26);
    playing.add(src);
    src.onended = () => { playing.delete(src); src.disconnect(); filter.disconnect(); env.disconnect(); };
  }
  const sounds = {
    // Kugel anheben: kurzer, heller Tupfer, der leicht nach oben gleitet.
    pick(out, t) { const n = pickNote('pick', [A5, B5, D6]); voice(out, t, hz(n), {gain: .2, dur: .09, attack: .006, from: .94, glide: .05, cutoff: 3600}); voice(out, t, hz(n) * 2, {gain: .03, dur: .05, attack: .005, cutoff: 6000}); },
    // Landen: runder, holziger Plopp mit kurzem Abwärtsgleiten (statt Klacken).
    drop(out, t) { const n = pickNote('drop', [D4, E4, Fs4, A4]); voice(out, t, hz(n), {gain: .34, dur: .11, attack: .004, from: 1.5, glide: .035, cutoff: 1800}); voice(out, t, hz(n + 12), {gain: .07, dur: .05, attack: .004, cutoff: 2600}); },
    // Geht nicht: zwei tiefe, gedämpfte Töne abwärts, freundlich statt Fehler-Summer.
    invalid(out, t) { voice(out, t, hz(57), {gain: .2, dur: .08, attack: .008, type: 'triangle', cutoff: 900}); voice(out, t + .09, hz(54), {gain: .18, dur: .12, attack: .008, type: 'triangle', cutoff: 800}); },
    // Turm fertig: kleines Arpeggio D-F#-A-D aufwärts.
    tube(out, t) { pickNote('tube', [[D5, Fs5, A5, D6], [A4, D5, Fs5, A5], [Fs5, A5, D6, Fs6]]).forEach((n, i) => bell(out, t + i * .055, n, .13, .32)); },
    // Rätsel gelöst: Arpeggio über zwei Oktaven, dann ein weicher D-Dur-Akkord.
    win(out, t) {
      [D5, Fs5, A5, D6, Fs6, A6].forEach((n, i) => bell(out, t + i * .07, n, .12, .4));
      [D4, A4, D5, Fs5].forEach(n => voice(out, t + .38, hz(n), {gain: .07, dur: 1, attack: .12, type: 'triangle', cutoff: 1600}));
      bell(out, t + .42, D6, .1, .9);
    },
    // Knöpfe: leises, weiches „Tock".
    button(out, t) { voice(out, t, hz(A5), {gain: .14, dur: .06, attack: .005, cutoff: 3000}); voice(out, t, hz(A4), {gain: .06, dur: .05, attack: .005, cutoff: 1500}); },
    // Zurück: zwei Töne abwärts.
    undo(out, t) { bell(out, t, A5, .12, .12, 3200); bell(out, t + .07, Fs5, .11, .16, 3000); },
    // Feuerwerk: gedämpfter Plopp plus zwei, drei Glitzertöne.
    combo(out, t, opts) {
      puff(out, t, .22);
      const high = [D6, E6, Fs6, A6, B6], k = (opts && opts.rate > 1.05) ? 1 : 0;
      const count = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count; i++) bell(out, t + .05 + i * (.06 + Math.random() * .03), pickNote('combo' + i, high.slice(k)), .07, .25, 6000);
    },
  };
  async function play(name, opts) {
    if (!enabled || hostMuted || paused || document.hidden || !sounds[name]) return;
    if (opts && opts.passive && (!context || context.state !== 'running')) return;
    const token = epoch;
    try {
      const resume = unlock();
      if (!context) return;
      await resume;
      if (!enabled || document.hidden || token !== epoch || context.state !== 'running') return;
      const out = context.createGain();
      out.gain.value = (levels[name] || 1) * (opts && opts.gain || 1) * vary(.08);
      out.connect(bus);
      sounds[name](out, context.currentTime + .005, opts);
      setTimeout(() => out.disconnect(), 2500);
      toggle.setAttribute('data-audio-state', context.state);
      toggle.setAttribute('data-last-sound', name);
    } catch { /* Audio restrictions must never interrupt gameplay. */ }
  }
  function stop() {
    epoch++;
    for (const node of playing) { try { node.stop(); } catch {} }
    playing.clear();
  }
  function leave() { stop(); if (context) context.suspend().catch(() => {}); }
  toggle.onclick = () => { enabled = !enabled; if (!enabled) stop(); update(); if (enabled) play('button'); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  window.addEventListener('pagehide', leave);
  // Wie die Musik: Host-Nachrichten wm:mute / wm:pause / wm:resume gelten auch für die Effekte.
  window.addEventListener('message', e => {
    let d = e && e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } }
    if (!d || typeof d !== 'object') return;
    if (d.type === 'wm:mute') hostMuted = !!d.muted; else if (d.type === 'wm:pause') paused = true; else if (d.type === 'wm:resume') paused = false; else return;
    if (hostMuted || paused) stop();
  });
  update();
  return {play, stop};
})();
