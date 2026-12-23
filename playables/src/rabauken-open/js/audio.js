/* ===== Ton =====
 * Geräusche: die Klänge aus dem Spiel (assets/sfx), als MP3 eingebettet. Musik: Das Spiel hat noch keine,
 * deshalb spielt die Anzeige ein eigenes Stück, das der Browser live erzeugt (Schlagzeug, Bass, Akkorde, Melodie).
 * Ton startet erst nach der ersten Berührung und verstummt bei Pause, Stummschaltung und im Hintergrund.
 */
const Snd = (() => {
  const A = { ctx: null, on: true, paused: false, ready: false };
  let master, sfxBus, musicBus, drumBus, echo, noiseBuf;
  const buffers = {};

  function b64(uri) { const s = atob(uri.slice(uri.indexOf(',') + 1)); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }

  function init() {
    if (A.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = A.ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    master = ctx.createGain(); master.gain.value = 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 1.0; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.0; musicBus.connect(master);
    drumBus = ctx.createGain(); drumBus.gain.value = 0.9; drumBus.connect(musicBus);
    // Echo für die Melodie
    const d = ctx.createDelay(1); const fb = ctx.createGain(); const wet = ctx.createGain(); const lp = ctx.createBiquadFilter();
    d.delayTime.value = 0.3; fb.gain.value = 0.28; wet.gain.value = 0.22; lp.type = 'lowpass'; lp.frequency.value = 2600;
    d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(musicBus);
    echo = d;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    for (const name in ASSETS.sfx) {
      buffers[name] = [];
      ASSETS.sfx[name].forEach((uri, i) => {
        try {
          const done = (buf) => { buffers[name][i] = buf; };
          const p = ctx.decodeAudioData(b64(uri), done, () => {});
          if (p && p.catch) p.catch(() => {});
        } catch (e) {}
      });
    }
    A.ready = true;
  }

  A.unlock = function () {
    if (!A.on) return;
    init();
    if (!A.ctx) return;
    if (A.ctx.state !== 'running' && !A.paused && !document.hidden) A.ctx.resume().catch(() => {});
    Music.start();
  };
  A.setOn = function (on) { A.on = on; if (!A.ctx) { if (on) return; return; } if (!on) A.ctx.suspend().catch(() => {}); else A.unlock(); };
  A.setPaused = function (p) { A.paused = p; if (!A.ctx) return; if (p || document.hidden) A.ctx.suspend().catch(() => {}); else if (A.on) A.ctx.resume().catch(() => {}); };
  document.addEventListener('visibilitychange', () => A.setPaused(A.paused));

  /** Klang aus dem Spiel abspielen; wie dort mit leicht schwankender Tonhöhe. */
  A.play = function (name, vol, pitchVar, rate, delay) {
    if (!A.ctx || !A.on || A.ctx.state !== 'running') return;
    const list = (buffers[name] || []).filter(Boolean);
    if (!list.length) return;
    const ctx = A.ctx;
    const src = ctx.createBufferSource();
    src.buffer = list[(Math.random() * list.length) | 0];
    const pv = pitchVar == null ? 0.06 : pitchVar;
    src.playbackRate.value = (rate || 1) * (1 + (Math.random() * 2 - 1) * pv);
    const gn = ctx.createGain();
    gn.gain.value = (vol == null ? 1 : vol) * (ASSETS.sfxGain[name] || 1);
    src.connect(gn); gn.connect(sfxBus);
    src.start(ctx.currentTime + (delay || 0));
  };

  /** Kurzer Glockenton, der mit jeder Stufe höher wird (Trefferfolgen). */
  A.ding = function (stepNo, vol) {
    if (!A.ctx || !A.on || A.ctx.state !== 'running') return;
    const ctx = A.ctx, t = ctx.currentTime;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const f = 659.25 * Math.pow(2, scale[Math.min(stepNo, scale.length - 1)] / 12);
    for (const [mul, v, dur] of [[1, 0.22, 0.32], [2, 0.09, 0.2], [3.01, 0.04, 0.12]]) {
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * mul;
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(v * (vol || 1), t + 0.006); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(gn); gn.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
    }
  };

  /** Anschwellendes Rauschen, z. B. vor dem Spezialschlag. */
  A.riser = function (dur, vol) {
    if (!A.ctx || !A.on || A.ctx.state !== 'running') return;
    const ctx = A.ctx, t = ctx.currentTime;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(5200, t + dur);
    const gn = ctx.createGain(); gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.22 * (vol || 1), t + dur * 0.9); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
    s.connect(f); f.connect(gn); gn.connect(sfxBus); s.start(t); s.stop(t + dur + 0.1);
  };

  // ---------------------------------------------------------------- Musik
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
  function hz(n) { const m = /^([A-G][#b]?)(\d)$/.exec(n); return 440 * Math.pow(2, (NOTE[m[1]] + (m[2] - 4) * 12 - 9) / 12); }
  const CHORD = {
    C: { root: 'C3', notes: ['E4', 'G4', 'C5'] }, Am: { root: 'A2', notes: ['E4', 'A4', 'C5'] },
    F: { root: 'F2', notes: ['F4', 'A4', 'C5'] }, G: { root: 'G2', notes: ['D4', 'G4', 'B4'] },
    Dm: { root: 'D3', notes: ['F4', 'A4', 'D5'] }, Bb: { root: 'Bb2', notes: ['F4', 'Bb4', 'D5'] },
    Em: { root: 'E3', notes: ['E4', 'G4', 'B4'] },
  };
  /** Drei Stücke, je acht Takte. Muster in Sechzehnteln: x = Schlag, o = offene Hi-Hat. Melodie in Achteln. */
  const SONGS = {
    // Dorfplatz: fröhlicher Disco-Funk in C-Dur
    A: {
      bpm: 122, swing: 0.1, lead: 'pluck',
      chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G'],
      kick: 'x...x...x...x.x.', clap: '....x.......x...', hat: 'x.o.x.o.x.o.x.oo', shaker: '..x...x...x...x.',
      bass: [0, null, null, 0, null, null, 12, null, 0, null, 7, null, null, 12, null, 7],
      comp: '..x..x....x..x..', compLen: 0.11,
      melody: [
        'E5 G5 A5 G5 E5 - C5 D5', 'E5 - A4 C5 E5 D5 C5 A4', 'F5 A5 C6 A5 F5 - A4 C5', 'D5 - G5 - B4 D5 G5 -',
        'E5 G5 A5 G5 C6 - A5 G5', 'A5 - E5 C5 A4 C5 E5 -', 'F5 - D5 F5 A5 - F5 D5', 'G5 A5 B5 D6 C6 - - -',
      ],
    },
    // Eishalle: verspielter Shuffle in F-Dur mit Marimba
    B: {
      bpm: 138, swing: 0.3, lead: 'marimba',
      chords: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C'],
      kick: 'x.......x.....x.', clap: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', shaker: '................',
      bass: [0, null, null, null, 7, null, null, null, 0, null, null, null, 7, null, 12, null],
      comp: '....x.x.....x.x.', compLen: 0.09,
      melody: [
        'C5 F5 A5 F5 C6 - A5 -', 'D5 F5 A5 F5 D6 - A5 -', 'Bb4 D5 F5 D5 Bb5 - F5 D5', 'C5 E5 G5 E5 C6 Bb5 G5 E5',
        'F5 - A5 C6 A5 - F5 -', 'F5 - A5 D6 A5 - F5 -', 'D5 F5 Bb5 F5 D5 F5 Bb5 -', 'G5 E5 C5 E5 G5 Bb5 C6 -',
      ],
    },
    // Kuhwiese: treibender Elektro-Pop in a-Moll
    C: {
      bpm: 128, swing: 0, lead: 'saw',
      chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'G'],
      kick: 'x...x...x...x...', clap: '....x.......x..x', hat: 'xxoxxxoxxxoxxxox', shaker: '................',
      bass: [null, null, 0, null, null, null, 0, null, null, null, 0, null, null, null, 0, 12],
      comp: 'arp', compLen: 0.1,
      melody: [
        'A4 - C5 E5 A5 - G5 E5', 'F5 - A5 C6 A5 - F5 -', 'E5 - G5 C6 G5 - E5 C5', 'D5 - G5 B5 D6 - B5 G5',
        'A5 - - E5 C6 - B5 A5', 'A5 - - F5 C6 - A5 F5', 'G5 - - E5 C6 - G5 E5', 'B5 - D6 - G5 A5 B5 D6',
      ],
    },
  };

  const Music = (() => {
    const M = { song: null, level: 3, vol: 0.5 };
    let timer = null, stepNo = 0, nextT = 0, started = false;

    function env(gn, t, peak, a, dur) {
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.linearRampToValueAtTime(peak, t + a);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    function osc(type, f, t, dur, peak, dest, opts) {
      const ctx = A.ctx, o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (opts && opts.detune) o.detune.value = opts.detune;
      if (opts && opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + (opts.slideT || dur));
      env(gn, t, peak, (opts && opts.a) || 0.004, dur);
      let node = o;
      if (opts && opts.lp) {
        const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = opts.q || 1;
        fl.frequency.setValueAtTime(opts.lp, t);
        if (opts.lpEnd) fl.frequency.exponentialRampToValueAtTime(opts.lpEnd, t + dur);
        node.connect(fl); node = fl;
      }
      node.connect(gn); gn.connect(dest);
      if (opts && opts.echo) gn.connect(echo);
      o.start(t); o.stop(t + dur + 0.03);
      return o;
    }
    function noise(t, dur, peak, type, freq, q) {
      const ctx = A.ctx, s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q || 0.7;
      const gn = ctx.createGain(); env(gn, t, peak, 0.001, dur);
      s.connect(fl); fl.connect(gn); gn.connect(drumBus);
      s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
    }
    const kick = (t) => { osc('sine', 165, t, 0.24, 0.95, drumBus, { slide: 48, slideT: 0.12, a: 0.002 }); osc('triangle', 330, t, 0.05, 0.3, drumBus, { slide: 110, a: 0.001 }); };
    const clap = (t) => { for (const d of [0, 0.011, 0.023]) noise(t + d, 0.09, 0.34, 'bandpass', 1500, 0.9); noise(t, 0.16, 0.14, 'highpass', 3000); };
    const hat = (t, open) => noise(t, open ? 0.16 : 0.035, open ? 0.11 : 0.085, 'highpass', 7600);
    const shaker = (t) => noise(t, 0.05, 0.05, 'bandpass', 5200, 1.2);
    function bass(t, f, dur) {
      osc('sawtooth', f, t, dur, 0.26, musicBus, { lp: 1100, lpEnd: 320, q: 3 });
      osc('square', f, t, dur, 0.1, musicBus, { lp: 700 });
      osc('sine', f * 2, t, dur * 0.8, 0.1, musicBus);
    }
    function stab(t, notes, dur) {
      for (const n of notes) {
        const f = hz(n);
        osc('sawtooth', f, t, dur, 0.055, musicBus, { lp: 2600, lpEnd: 900, detune: -7 });
        osc('square', f, t, dur, 0.03, musicBus, { lp: 2000, detune: 7 });
      }
    }
    function lead(kind, t, f, dur) {
      if (kind === 'marimba') {
        osc('sine', f, t, Math.max(dur, 0.28), 0.3, musicBus, { a: 0.002, echo: true });
        osc('sine', f * 4, t, 0.07, 0.1, musicBus, { a: 0.001 });
        osc('triangle', f * 2, t, 0.16, 0.06, musicBus, { a: 0.001 });
      } else if (kind === 'saw') {
        osc('sawtooth', f, t, dur, 0.085, musicBus, { lp: 4200, lpEnd: 1500, detune: -9, echo: true });
        osc('sawtooth', f, t, dur, 0.085, musicBus, { lp: 4200, lpEnd: 1500, detune: 9 });
        osc('square', f / 2, t, dur, 0.035, musicBus, { lp: 1500 });
      } else {
        osc('square', f, t, dur, 0.1, musicBus, { lp: 3200, lpEnd: 1300, q: 2, echo: true });
        osc('triangle', f * 2, t, dur * 0.7, 0.07, musicBus);
        osc('sine', f, t, dur, 0.09, musicBus);
      }
    }

    function schedule(i, t, s16) {
      const S = M.song;
      const bar = Math.floor(i / 16) % 8, st = i % 16;
      const ch = CHORD[S.chords[bar]];
      const lv = M.level;
      if (lv >= 1) {
        if (S.kick[st] === 'x') kick(t);
        if (S.clap[st] === 'x') clap(t);
        if (S.hat[st] === 'x') hat(t, false); else if (S.hat[st] === 'o') hat(t, true);
        if (S.shaker[st] === 'x') shaker(t);
        const b = S.bass[st];
        if (b != null) bass(t, hz(ch.root) * Math.pow(2, b / 12), s16 * 1.7);
        // Wirbel am Ende jedes achten Takts
        if (bar === 7 && st >= 12) noise(t, 0.08, 0.22 + 0.04 * (st - 12), 'bandpass', 900 + 260 * (st - 12), 1.1);
      }
      if (lv >= 2) {
        if (S.comp === 'arp') {
          const seq = [ch.notes[0], ch.notes[1], ch.notes[2], ch.notes[1]];
          const f = hz(seq[st % 4]) * (st % 8 >= 4 ? 2 : 1);
          osc('sawtooth', f, t, s16 * 0.9, 0.05, musicBus, { lp: 3000, lpEnd: 800, q: 4 });
        } else if (S.comp[st] === 'x') stab(t, ch.notes, S.compLen + s16);
      }
      if (lv >= 3 && st % 2 === 0) {
        const toks = S.melody[bar].split(' ');
        const k = st / 2, n = toks[k];
        if (n && n !== '-') {
          let len = 1;
          while (k + len < 8 && toks[k + len] === '-') len++;
          lead(S.lead, t, hz(n), Math.min(len, 3) * s16 * 2 * 0.92);
        }
      }
    }

    function tick() {
      if (!A.ctx || A.ctx.state !== 'running' || !M.song) return;
      const ctx = A.ctx;
      const s16 = 60 / M.song.bpm / 4;
      if (nextT < ctx.currentTime - 0.2) nextT = ctx.currentTime + 0.06;
      while (nextT < ctx.currentTime + 0.14) {
        const sw = stepNo % 2 === 1 ? M.song.swing * s16 : 0;
        schedule(stepNo, nextT + sw, s16);
        stepNo++; nextT += s16;
      }
    }

    M.start = function () {
      if (started || !A.ctx) return;
      started = true;
      M.song = SONGS[VARIANT.music] || SONGS.A;
      echo.delayTime.value = 60 / M.song.bpm * 0.75;
      nextT = A.ctx.currentTime + 0.08; stepNo = 0;
      musicBus.gain.setValueAtTime(0.0001, A.ctx.currentTime);
      musicBus.gain.exponentialRampToValueAtTime(M.vol, A.ctx.currentTime + 0.5);
      timer = setInterval(tick, 25);
      tick();
    };
    /** Lautstärke weich ändern, z. B. leiser auf der Endkarte. */
    M.fade = function (v, sec) { M.vol = v; if (A.ctx && started) { const g0 = musicBus.gain; g0.cancelScheduledValues(A.ctx.currentTime); g0.setTargetAtTime(Math.max(v, 0.0001), A.ctx.currentTime, (sec || 0.4) / 3); } };
    M.SONGS = SONGS; M.hz = hz; M.CHORD = CHORD;
    return M;
  })();
  A.Music = Music;
  const Music_ = Music;
  A.music = Music_;
  return A;
})();
const Music = Snd.Music;
