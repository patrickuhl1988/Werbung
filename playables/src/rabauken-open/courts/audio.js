// Nur eingebettete Aufnahmen. Eigene Busse für Musik und Effekte, kein Autoplay.
function mixer() {
  let ctx, musicBus, fxBus, loop, unlocked = false, paused = false, ended = false;
  let muted = new URLSearchParams(location.search).get('muted') === '1';
  const samples = {}, seq = {}, playing = new Set();
  const active = () => unlocked && !muted && !paused && !document.hidden;
  function decode(uri) {
    const bytes = Uint8Array.from(atob(uri.split(',')[1]), c => c.charCodeAt(0));
    return new Promise((ok, fail) => ctx.decodeAudioData(bytes.buffer, ok, fail));
  }
  function volume(level, seconds) {
    if (!ctx) return;
    const gain = musicBus.gain, t = ctx.currentTime;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(level, t, seconds);
  }
  function sync() {
    if (!ctx) return;
    if (active()) {
      ctx.resume().catch(() => {});
      volume(ended ? 0.095 : 0.32, 0.11);
    } else {
      for (const voice of playing) voice.stop();
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.value = 0;
      ctx.suspend().catch(() => {});
    }
  }
  function unlock() {
    if (muted || paused || document.hidden) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try { ctx = new Context({ latencyHint: 'interactive' }); } catch { return; }
      musicBus = ctx.createGain();
      fxBus = ctx.createGain();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -7;
      limiter.knee.value = 5;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.16;
      musicBus.gain.value = 0;
      fxBus.gain.value = 0.72;
      musicBus.connect(limiter);
      fxBus.connect(limiter);
      limiter.connect(ctx.destination);
      for (const [k, files] of Object.entries(ASSETS.sfx)) {
        samples[k] = Promise.all(files.map(decode)).catch(() => []);
        seq[k] = 0;
      }
      decode(ASSETS.music).then(buffer => {
        loop = ctx.createBufferSource();
        loop.buffer = buffer;
        loop.loop = true;
        loop.connect(musicBus);
        loop.start();
      }).catch(() => {});
    }
    if (!unlocked || ctx.state !== 'running') { unlocked = true; sync(); }
  }
  function play(key, gain = 1, x = 0, rate = 1, duck = false) {
    if (!active() || !samples[key]) return;
    samples[key].then(list => {
      if (!active() || !list.length) return;
      const voice = ctx.createBufferSource(), level = ctx.createGain();
      voice.buffer = list[seq[key]++ % list.length];
      voice.playbackRate.value = rate;
      level.gain.value = gain * (ASSETS.gain[key] || 1);
      voice.connect(level);
      if (x && ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = clamp(x * 0.105, -0.5, 0.5);
        level.connect(pan);
        pan.connect(fxBus);
      } else level.connect(fxBus);
      if (duck && !ended) {
        volume(0.13, 0.019);
        musicBus.gain.setTargetAtTime(0.32, ctx.currentTime + 0.21, 0.14);
      }
      playing.add(voice);
      voice.onended = () => playing.delete(voice);
      voice.start();
    });
  }
  document.addEventListener('visibilitychange', sync);
  return {
    unlock, play, mute(m) { muted = !!m; sync(); }, pause(p) { paused = p; sync(); },
    end(e) { ended = e; if (active()) volume(e ? 0.095 : 0.32, 0.18); },
    status: () => ({ muted, playing: playing.size, state: ctx ? ctx.state : 'locked', music: !!loop }),
  };
}
