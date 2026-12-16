/**
 * Baut playables/bellmoor-silhouetten.html – spielbare Anzeige „Nur Umrisse“ für „Das Fundbüro von Bellmoor“
 * (Bellmoor Lost & Found).
 *
 *   node playables/src/bellmoor-silhouetten/build.cjs ["D:/Claude/Fundbuero Bellmoor"]
 *
 * Gespielt wird die Raumphase „Umsteigezeit“ des Wartesaals aus data/variety.json (mode "silhouette", Tönung,
 * Abdeckung „Tuch anheben“, genau ihre fünf Funde). Aus dem Spielprojekt kommen außerdem: die Kulisse
 * (assets/locations/wartesaal/plate.webp) mit den Verstecken aus data/spots/wartesaal.json, die Fundstücke
 * (assets/objects), Kater Pip und Ivy (assets/characters), Pfote und Dank-Herz (assets/ui), das Store-Symbol,
 * die Schriften Fraunces und Nunito (OFL, gekürzt), 16 Klänge und die Bahnhofs-Atmosphäre (assets/audio/sfx)
 * sowie ein Ausschnitt des Radiosenders „Regennacht-Jazz“ (assets/audio/music/radio_1.ogg). Alle Spieltexte
 * stammen aus data/world.json, data/objects.json, data/variety.json und data/en.json.
 *
 * Braucht ffmpeg im PATH und Python mit fontTools + brotli. Ergebnis: eine einzelne HTML-Datei ohne
 * Netzwerkzugriffe. Das Symbol für die Configs ist das vorhandene images/icons/bellmoor.png.
 * Zwischendateien landen in BM_TMP (sonst im System-Temp).
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GAME = process.argv[2] || 'D:/Claude/Fundbuero Bellmoor';
const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(REPO, 'playables', 'bellmoor-silhouetten.html');
const LANGS = ['de', 'en'];

/** Die Szene der Anzeige: Wartesaal, Raumphase 1 „Umsteigezeit“ (Silhouetten). */
const LOCATION = 'wartesaal';
const PHASE = 1;
/** Ausschnitt der Kulisse, der beim Start den Blick füllt (Anteile der Bildhöhe); dort liegen alle Verstecke. */
const BAND = [0.39, 0.91];

/** Spieltexte: deutscher Schlüssel = Text im Spiel, Englisch aus data/en.json. */
const GAME_TEXT = {
  stop: 'Haltestelle',
  finds: 'Funde',
  attempts: '%d / 5 Versuche',
  found: 'GEFUNDEN',
  dank: 'Dank',
  chain: 'Funkenkette',
  left: 'Noch %d Versuche',
  whole: 'Ganze Szene',
  complete: 'Szene geschafft!',
  lostHead: 'Fünf Fehlversuche',
  lostSub: 'Runde vorbei. Deine Funde bleiben dir.',
  reveal: 'Hier waren die übrigen Funde',
  cont: 'Weiter',
  shape: 'Welche Form ist das?',
  modeLine: 'Silhouetten · Karte antippen hilft',
  already: 'Schon gefunden ✓',
};

/** Texte nur für die Anzeige (Herausforderung, Anleitung, Endkarte). */
const AD = {
  de: {
    challenge: 'Erkennst du sie nur am Umriss?',
    coach1: 'Tippe in der Szene an, was zu einem Umriss passt. Eine Karte antippen verrät den Namen.',
    coach2: 'Gefunden! Ziehen verschiebt die Szene, zwei Finger zoomen.',
    coachPip: 'Nicht weiter? Tippe auf Pip – er zeigt dir den Weg.',
    endWin: 'Alle Umrisse erkannt!',
    endWinText: 'Im Wartesaal bleibt noch viel mehr liegen: Silhouetten, Rätsel-Beschreibungen, verdeckte Verstecke – und Odettes Geheimnis.',
    endLose: 'Fast geschafft!',
    endLoseText: 'Pip findet, du hast ein Auge für Formen. In der App gibt es kein Zeitlimit und kein Verlieren.',
    stats: '{n}/{t} Funde · +{d} Dank',
    cta: 'Jetzt spielen',
    again: 'Noch einmal suchen',
    adLabel: 'Spielbare Anzeige · JOCULUS',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    pipLabel: 'Pip zeigt den Weg',
  },
  en: {
    challenge: 'Can you spot them by shape alone?',
    coach1: 'Tap whatever in the scene fits a shape. Tap a card to reveal its name.',
    coach2: 'Found it! Drag to look around, use two fingers to zoom.',
    coachPip: 'Stuck? Tap Pip – he will show you the way.',
    endWin: 'Every shape spotted!',
    endWinText: 'Much more gets left behind in the Waiting Hall: silhouettes, riddle descriptions, covered hiding spots – and Odette’s secret.',
    endLose: 'So close!',
    endLoseText: 'Pip thinks you have an eye for shapes. In the app there are no timers and no losing.',
    stats: '{n}/{t} finds · +{d} thanks',
    cta: 'Play now',
    again: 'Search again',
    adLabel: 'Playable ad · JOCULUS',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    pipLabel: 'Pip shows the way',
  },
};

/** Klänge des Spiels (assets/audio/sfx). Pegel setzt die Anzeige wie search_screen.gd / search_discovery.gd. */
const SFX = ['tap', 'find', 'miss', 'stamp', 'chain_1', 'chain_2', 'chain_3', 'chain_4', 'paper_rustle', 'card_flip', 'scene_complete', 'hint_meow', 'paw_steps', 'zoom', 'button', 'lantern_out'];

const tmp = fs.mkdtempSync(path.join(process.env.BM_TMP || os.tmpdir(), 'bellmoor-silhouetten-'));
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

function phaseData() {
  const p = readJson('data/variety.json').rooms[LOCATION][PHASE];
  if (p.mode !== 'silhouette') throw new Error(`Phase ${LOCATION}/${PHASE} ist nicht im Silhouetten-Modus: ${p.mode}`);
  return p;
}

function strings(world, objects, phase) {
  const en = readJson('data/en.json');
  const loc = world.locations.find((l) => l.id === LOCATION);
  const store = readJson('Play Store/listing-master-fundbuero.json');
  const out = {};
  for (const lang of LANGS) {
    const t = { title: store[lang === 'de' ? 'de-DE' : 'en-US'].title, location: loc[lang], phase: phase.name[lang], ...AD[lang], names: {}, colors: {} };
    const tr = (de) => { const v = lang === 'de' ? de : en[de]; if (typeof v !== 'string' || !v) throw new Error(`Spieltext fehlt: ${lang} ${de}`); return v; };
    for (const [key, de] of Object.entries(GAME_TEXT)) t[key] = tr(de);
    t.cover = tr(phase.cover);
    for (const id of phase.items) t.names[id] = objects[id][lang];
    for (const [k, c] of Object.entries(world.colors)) t.colors[k] = c[lang];
    for (const key of Object.keys(AD.de)) if (!t[key]) throw new Error(`Anzeigentext fehlt: ${lang} ${key}`);
    out[lang] = t;
  }
  return out;
}

function scene(world, objects, phase) {
  const spots = readJson(`data/spots/${LOCATION}.json`);
  /* Reihenfolge der Fundkarten wie ticket_rank: Story zuerst, sonst Reihenfolge der Phase (keine Story hier). */
  const items = phase.items.map((id) => {
    const s = spots.find((p) => p.id === id);
    if (!s) throw new Error(`Kein Versteck für ${id} in ${LOCATION}`);
    const o = objects[id];
    return {
      id, x: s.x, y: s.y, s: s.s, rot: s.rot || 0, squash: s.squash || 1, tint: '#' + (s.tint || 'e9d8c0'),
      native: !!s.native, bounds: s.native ? s.bounds : null,
      color: o.color, hex: world.colors[o.color].hex, story: !!o.story,
    };
  });
  return { id: LOCATION, phase: PHASE, mode: phase.mode, tint: '#' + phase.tint, plate: { w: 1024, h: 1536 }, band: BAND, items };
}

function fonts() {
  const text = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8') + JSON.stringify(AD) + JSON.stringify(readJson('data/en.json'));
  const chars = Array.from(new Set(text + 'ÄÖÜäöüß’“”„–—…×·✓0123456789')).filter((c) => c.codePointAt(0) >= 32).join('');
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
  const phase = phaseData();
  const i18n = strings(world, objects, phase);
  const sc = scene(world, objects, phase);

  const img = {
    plate: webp(game(`assets/locations/${LOCATION}/plate.webp`), 'scale=880:-1', 64),
    pip: webp(game('assets/characters/pip_sit.webp'), 'scale=-1:300', 80),
    ivy: webp(game('assets/characters/ivy_happy.webp'), 'scale=-1:460', 78),
    icon: webp(game('Play Store/graphics/app-icon-512.png'), 'scale=144:144', 84),
    dank: webp(game('assets/ui/icon_dank.webp'), 'scale=72:-1', 86),
    paw: webp(game('assets/ui/icon_pfote.webp'), 'scale=64:-1', 86),
  };
  for (const id of phase.items) img['obj_' + id] = webp(game(`assets/objects/${id}.webp`), "scale='if(gt(iw,ih),200,-1)':'if(gt(iw,ih),-1,200)'", 84);

  const snd = {};
  for (const name of SFX) snd[name] = mp3(game(`assets/audio/sfx/${name}.ogg`), [], 48);
  /** Musik: 22 s „Regennacht-Jazz“ ab 0:12, weich ein- und ausgeblendet, auf ~ -36 LUFS wie die übrigen Anzeigen. */
  const music = mp3(game('assets/audio/music/radio_1.ogg'), ['-af', 'atrim=start=12:duration=22,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=20.4:d=1.6,loudnorm=I=-36:TP=-6:LRA=11'], 48);
  /** Bahnhofs-Atmosphäre des Wartesaals (world.json: ambience amb_station) wie Sfx.ambient (-8 dB): 12 s Schleife. */
  const amb = mp3(game('assets/audio/sfx/amb_station.ogg'), ['-t', '12', '-af', 'afade=t=in:d=0.6,afade=t=out:st=11.2:d=0.8,loudnorm=I=-34:TP=-8:LRA=11'], 32);

  const data = { i18n, scene: sc, img, snd, music, amb, fonts: fonts() };
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(data));
  fs.writeFileSync(OUT, html);

  fs.rmSync(tmp, { recursive: true, force: true });
  const kb = (s) => (s.length / 1024).toFixed(0);
  console.log(`playables/bellmoor-silhouetten.html: ${kb(html)} KB (Kulisse ${kb(img.plate)} KB, Klänge ${kb(Object.values(snd).join(''))} KB, Musik ${kb(music)} KB, Atmosphäre ${kb(amb)} KB) · ${LANGS.length} Sprachen`);
}

main();
