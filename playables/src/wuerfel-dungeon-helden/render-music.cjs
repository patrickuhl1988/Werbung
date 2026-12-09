/**
 * Rendert die prozedurale Spielmusik von Würfel Dungeon („Dungeon Original“, audio.js) als nahtlose Schleifen:
 *
 *   node playables/src/wuerfel-dungeon-helden/render-music.cjs "C:/Claude/Würfel Dungeon"
 *     -> <Temp>/wd-helden-music/fight.wav, boss.wav (je 8 Takte, Nachhall auf den Anfang gefaltet)
 *
 * Läuft in Chrome (puppeteer-core aus dem Spielprojekt), nutzt AudioEngine.renderOffline des Spiels.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const GAME = process.argv[2] || 'C:/Claude/Würfel Dungeon';
const OUT = process.argv[3] || path.join(require('node:os').tmpdir(), 'wd-helden-music');
const BARS = 8;
const puppeteer = require(path.join(GAME, 'node_modules', 'puppeteer-core'));
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe')].find((p) => fs.existsSync(p));

function wav(channels, sr) {
  const n = channels[0].length, data = Buffer.alloc(n * 2 * channels.length);
  for (let i = 0; i < n; i++) for (let c = 0; c < channels.length; c++) {
    const v = Math.max(-1, Math.min(1, channels[c][i]));
    data.writeInt16LE(Math.round(v * 32767), (i * channels.length + c) * 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(channels.length, 22); h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * 2 * channels.length, 28); h.writeUInt16LE(2 * channels.length, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><body></body></html>');
  await page.addScriptTag({ content: fs.readFileSync(path.join(GAME, 'audio.js'), 'utf8') });
  for (const state of ['fight', 'boss']) {
    const res = await page.evaluate(async (state, bars) => {
      const orig = OfflineAudioContext.prototype.startRendering;
      let captured = null;
      OfflineAudioContext.prototype.startRendering = function () { return orig.call(this).then((b) => { captured = b; return b; }); };
      await AudioEngine.renderOffline(state, bars);
      OfflineAudioContext.prototype.startRendering = orig;
      const bpm = AudioEngine.STATES[state].bpm;
      return { sr: captured.sampleRate, bpm, ch: [0, 1].map((c) => Array.from(captured.getChannelData(c))) };
    }, state, BARS);
    const loopLen = Math.round((60 / res.bpm / 4) * 16 * BARS * res.sr);
    const out = res.ch.map((d) => {
      const o = new Float32Array(loopLen);
      for (let i = 0; i < loopLen; i++) o[i] = d[i] || 0;
      for (let i = loopLen; i < d.length; i++) o[i - loopLen] += d[i]; // Nachhall des Endes in den Anfang falten
      return o;
    });
    let peak = 0; for (const o of out) for (const v of o) peak = Math.max(peak, Math.abs(v));
    const gain = peak > 0.95 ? 0.95 / peak : 1;
    for (const o of out) for (let i = 0; i < o.length; i++) o[i] *= gain;
    fs.writeFileSync(path.join(OUT, state + '.wav'), wav(out, res.sr));
    console.log(`${state}: ${(loopLen / res.sr).toFixed(2)} s, ${res.bpm} BPM, Spitze ${peak.toFixed(3)}`);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
