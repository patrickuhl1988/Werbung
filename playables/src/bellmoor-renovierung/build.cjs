/**
 * Baut playables/bellmoor-renovierung.html – spielbare Anzeige „Bring das Fundbüro zum Leuchten“ für
 * „Das Fundbüro von Bellmoor“ (Bellmoor Lost & Found).
 *
 *   node playables/src/bellmoor-renovierung/build.cjs ["D:/Claude/Fundbuero Bellmoor"]
 *
 * Ablauf: Das staubige Fundbüro (assets/fundbuero/stage_0.webp) mit dem Dank-Balken zur ersten Renovierung
 * aus data/world.json (renovation[0] „Licht an“, 150 Dank), dann eine kurze Suche im Blumenladen
 * (assets/locations/blumenladen/plate.webp, Verstecke aus data/spots/blumenladen.json), zurück ins Büro und
 * Renovierung wie office_screen.gd → stage_1.webp, Vorteil „+10 Start-Öl“, Ivy und Pip, Endkarte.
 *
 * Aus dem Spielprojekt kommen außerdem: Kater Pip, Ivy (assets/characters), Pfote, Dank-Herz, Haus-Symbol
 * (assets/ui), das Store-Symbol, die Schriften Fraunces und Nunito (OFL, gekürzt), die Klänge
 * (assets/audio/sfx), die Büro-Atmosphäre (amb_office) und ein Ausschnitt des Radiosenders
 * „Regennacht-Jazz“ (assets/audio/music/radio_1.ogg). Spieltexte aus data/world.json, data/objects.json,
 * data/en.json. Braucht ffmpeg im PATH und Python mit fontTools + brotli.
 * Schreibt KEIN Icon: die Configs nutzen images/icons/bellmoor.png der ersten Bellmoor-Anzeige.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GAME = process.argv[2] || 'D:/Claude/Fundbuero Bellmoor';
const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(REPO, 'playables', 'bellmoor-renovierung.html');
const LANGS = ['de', 'en'];

/** Die Suche der Anzeige: Blumenladen, fünf rote Funde (Funkenkette möglich). Reihenfolge = Fundkarten (Story-Fund zuerst). */
const LOCATION = 'blumenladen';
const TARGETS = ['s_ringkaestchen', 'gartenschere', 'schleife', 'marienkaefer', 'pilz'];
/** Ausschnitt der Kulisse, der beim Start den Blick füllt (Anteile der Bildhöhe); dort liegen alle Verstecke. */
const BAND = [0.26, 0.84];
/**
 * Dank, den Ivy schon gespart hat, wenn die Anzeige öffnet (wie nach den ersten Haltestellen einer Nacht).
 * 60 + kleinstmögliche Ausbeute der fünf Funde (Story-Fund 50 + 4 × 10, ganz ohne Funkenkette) = 150 =
 * Kosten von „Licht an“: Wer alle fünf findet, erreicht das echte Ziel immer – mit echten Werten.
 */
const START_DANK = 60;

/** Spieltexte: deutscher Schlüssel = Text im Spiel, Englisch aus data/en.json. */
const GAME_TEXT = {
  stop: 'Haltestelle',
  finds: 'Funde',
  attempts: '%d / 5 Versuche',
  found: 'GEFUNDEN',
  dank: 'Dank',
  chain: 'Funkenkette',
  chainTip: 'Eine Funkenkette! Je länger sie wird, desto mehr Dank bekommst du.',
  left: 'Noch %d Versuche',
  whole: 'Ganze Szene',
  complete: 'Szene geschafft!',
  lostHead: 'Fünf Fehlversuche',
  lostSub: 'Runde vorbei. Deine Funde bleiben dir.',
  reveal: 'Hier waren die übrigen Funde',
  cont: 'Weiter',
  office: 'Das Fundbüro',
  renoTitle: 'Fundbüro renovieren',
  stage: 'Stufe',
  perk: 'Vorteil',
  renovate: 'Renovieren',
  need: 'Noch %d Dank sammeln',
  enough: 'Du hast genug Dank gesammelt. Renoviere das Licht!',
};

/** Texte nur für die Anzeige (Anleitung, Endkarte). */
const AD = {
  de: {
    coach1: 'Jeder Fund bringt Dank fürs Fundbüro. Finde die Dinge von den Fundkarten!',
    coachPip: 'Nicht weiter? Tippe auf Pip – er zeigt dir den Weg.',
    endWin: 'Richte dein Fundbüro ein',
    endWinText: 'Vier Stufen warten noch: {next}.',
    endLose: 'Fast geschafft!',
    endLoseText: 'Pip findet, du bist ein Naturtalent. In der App gibt es kein Zeitlimit und kein Verlieren.',
    stats: '{n}/{t} Funde · +{d} Dank',
    cta: 'Jetzt spielen',
    again: 'Noch einmal suchen',
    adLabel: 'Spielbare Anzeige · JOCULUS',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    pipLabel: 'Pip zeigt den Weg',
  },
  en: {
    coach1: 'Every find earns thanks for the office. Find the items on the cards!',
    coachPip: 'Stuck? Tap Pip – he will show you the way.',
    endWin: 'Restore your Lost & Found',
    endWinText: 'Four more stages await: {next}.',
    endLose: 'So close!',
    endLoseText: 'Pip thinks you are a natural. In the app there are no timers and no losing.',
    stats: '{n}/{t} finds · +{d} thanks',
    cta: 'Play now',
    again: 'Search again',
    adLabel: 'Playable ad · JOCULUS',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    pipLabel: 'Pip shows the way',
  },
};

/** Klänge des Spiels (assets/audio/sfx). Pegel setzt die Anzeige wie search_screen.gd / office_screen.gd. */
const SFX = ['tap', 'find', 'miss', 'stamp', 'chain_1', 'chain_2', 'chain_3', 'chain_4', 'paper_rustle', 'scene_complete', 'hint_meow', 'paw_steps', 'zoom', 'button', 'lantern_out', 'dank_gain', 'count_tick', 'renovate_dust', 'renovate_done', 'cat_purr', 'popup_open'];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bellmoor-reno-'));
const game = (p) => path.join(GAME, p);
const readJson = (p) => JSON.parse(fs.readFileSync(game(p), 'utf8'));
const dataUri = (mime, buf) => `data:${mime};base64,${buf.toString('base64')}`;
let n = 0;
function ffmpeg(args, ext) {
  const out = path.join(tmp, `f${n++}.${ext}`);
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args, out]);
  return fs.readFileSync(out);
}
const webp = (src, filter, quality) => dataUri('image/webp', ffmpeg(['-i', src, '-vf', filter, '-c:v', 'libwebp', '-quality', String(quality)], 'webp'));
const mp3 = (src, extra, kbps) => dataUri('audio/mpeg', ffmpeg(['-i', src, ...extra, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', `${kbps}k`], 'mp3'));

function strings(world, objects) {
  const en = readJson('data/en.json');
  const loc = world.locations.find((l) => l.id === LOCATION);
  const store = readJson('Play Store/listing-master-fundbuero.json');
  const out = {};
  for (const lang of LANGS) {
    const t = { title: store[lang === 'de' ? 'de-DE' : 'en-US'].title, location: loc[lang], ...AD[lang], names: {}, colors: {} };
    for (const [key, de] of Object.entries(GAME_TEXT)) {
      const v = lang === 'de' ? de : en[de];
      if (typeof v !== 'string' || !v) throw new Error(`Spieltext fehlt: ${lang} ${de}`);
      t[key] = v;
    }
    /** Renovierungsstufen aus world.json: Name und Vorteil der ersten, Namen der übrigen für die Endkarte. */
    t.reno = world.renovation.map((r) => ({ name: r[lang], perk: r['perk_' + lang] }));
    for (const id of TARGETS) t.names[id] = objects[id][lang];
    for (const [k, c] of Object.entries(world.colors)) t.colors[k] = c[lang];
    for (const key of Object.keys(AD.de)) if (!t[key]) throw new Error(`Anzeigentext fehlt: ${lang} ${key}`);
    out[lang] = t;
  }
  return out;
}

function scene(world, objects) {
  const spots = readJson(`data/spots/${LOCATION}.json`);
  const items = TARGETS.map((id) => {
    const s = spots.find((p) => p.id === id);
    if (!s) throw new Error(`Kein Versteck für ${id} in ${LOCATION}`);
    const o = objects[id];
    return { id, x: s.x, y: s.y, s: s.s, rot: s.rot || 0, squash: s.squash || 1, tint: '#' + (s.tint || 'e9d8c0'), color: o.color, hex: world.colors[o.color].hex, story: !!o.story };
  });
  return { id: LOCATION, plate: { w: 1024, h: 1536 }, band: BAND, items };
}

function fonts() {
  const text = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8') + JSON.stringify(AD) + JSON.stringify(readJson('data/en.json')) + JSON.stringify(readJson('data/world.json').renovation);
  const chars = Array.from(new Set(text + 'ÄÖÜäöüß’“”„–—…×·✓♥0123456789')).filter((c) => c.codePointAt(0) >= 32).join('');
  const textFile = path.join(tmp, 'chars.txt');
  fs.writeFileSync(textFile, chars, 'utf8');
  const sub = (name) => {
    const out = path.join(tmp, name + '.woff2');
    execFileSync('python', ['-m', 'fontTools.subset', game(`assets/fonts/${name}.ttf`), `--text-file=${textFile}`, '--flavor=woff2', '--layout-features=kern,liga', `--output-file=${out}`]);
    return fs.readFileSync(out).toString('base64');
  };
  return { serif: sub('Fraunces'), sans: sub('Nunito') };
}

function main() {
  const world = readJson('data/world.json');
  const objects = Object.fromEntries(readJson('data/objects.json').map((o) => [o.id, o]));
  const i18n = strings(world, objects);
  const sc = scene(world, objects);
  const reno = { start: START_DANK, cost: world.renovation[0].cost, next: world.renovation[1].cost, pip: [0.64, 0.433] };

  const img = {
    plate: webp(game(`assets/locations/${LOCATION}/plate.webp`), 'scale=800:-1', 50),
    stage0: webp(game('assets/fundbuero/stage_0.webp'), 'scale=700:-1', 48),
    stage1: webp(game('assets/fundbuero/stage_1.webp'), 'scale=700:-1', 48),
    pip: webp(game('assets/characters/pip_sit.webp'), 'scale=-1:260', 78),
    ivy: webp(game('assets/characters/ivy_happy.webp'), 'scale=-1:440', 76),
    icon: webp(game('Play Store/graphics/app-icon-512.png'), 'scale=120:120', 82),
    dank: webp(game('assets/ui/icon_dank.webp'), 'scale=72:-1', 86),
    paw: webp(game('assets/ui/icon_pfote.webp'), 'scale=64:-1', 86),
    haus: webp(game('assets/ui/icon_haus.webp'), 'scale=72:-1', 86),
  };
  for (const id of TARGETS) img['obj_' + id] = webp(game(`assets/objects/${id}.webp`), "scale='if(gt(iw,ih),180,-1)':'if(gt(iw,ih),-1,180)'", 82);

  const snd = {};
  for (const name of SFX) snd[name] = mp3(game(`assets/audio/sfx/${name}.ogg`), name === 'cat_purr' || name === 'renovate_done' ? ['-t', '1.8', '-af', 'afade=t=out:st=1.3:d=0.5'] : [], 32);
  /** Musik: 18 s „Regennacht-Jazz“ (radio_1) ab 0:08, weich ein- und ausgeblendet, auf ~ -36 LUFS wie die übrigen Anzeigen. */
  const music = mp3(game('assets/audio/music/radio_1.ogg'), ['-af', 'atrim=start=8:duration=18,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=16.6:d=1.4,loudnorm=I=-36:TP=-6:LRA=11'], 32);
  /** Büro-Atmosphäre (amb_office) wie Sfx.ambient, aber leiser: 6 s Schleife auf -34 LUFS, gespielt mit -12 dB. */
  const amb = mp3(game('assets/audio/sfx/amb_office.ogg'), ['-t', '6', '-af', 'afade=t=in:d=0.5,afade=t=out:st=5.4:d=0.6,loudnorm=I=-34:TP=-8:LRA=11'], 24);

  const data = { i18n, scene: sc, reno, img, snd, music, amb, fonts: fonts() };
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(data));
  fs.writeFileSync(OUT, html);

  fs.rmSync(tmp, { recursive: true, force: true });
  const kb = (s) => (s.length / 1024).toFixed(0);
  console.log(`playables/bellmoor-renovierung.html: ${kb(html)} KB (Kulisse ${kb(img.plate)} KB, Büro ${kb(img.stage0)}+${kb(img.stage1)} KB, Ivy ${kb(img.ivy)} KB, Klänge ${kb(Object.values(snd).join(''))} KB, Musik ${kb(music)} KB, Atmosphäre ${kb(amb)} KB, Schriften ${kb(data.fonts.serif + data.fonts.sans)} KB) · ${LANGS.length} Sprachen`);
}

main();
