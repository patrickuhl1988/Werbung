/**
 * Baut playables/bellmoor-raetsel.html – die spielbare Anzeige „Rätsel & Doppelgänger“ für
 * „Das Fundbüro von Bellmoor“ (Bellmoor Lost & Found).
 *
 *   node playables/src/bellmoor-raetsel/build.cjs ["D:/Claude/Fundbuero Bellmoor"]
 *
 * Gespielt wird die Beschreibungsrunde „Endstation“ im Nachtbus (data/variety.json, rooms.nachtbus[2],
 * mode "description"): Die Fundkarten zeigen statt des Namens das Rätsel aus variety.clues, das Symbol nur
 * als Hauch (wie Ticket.apply_mode). Die fünf Funde sind genau die Dinge mit Rätsel, die Variety.preferred
 * für diese Runde nach vorne holt (Verstecke aus data/spots/nachtbus.json, der Strickschal ist dort ein
 * gemaltes Ziel mit „native“-Fußabdruck). Die Doppelgänger sind die in world.json `lookalikes.nachtbus`
 * genannten Dinge, die in die Kulisse gemalt sind: Im Spiel trifft ein Tipp darauf kein Ziel und zählt als
 * Fehlversuch (pick() findet nichts → miss()). Ihre Umrisse auf der Kulisse sind hier (LOOK_RECTS) von Hand
 * nachgemessen, weil das Spiel sie nicht als Flächen führt.
 *
 * Braucht ffmpeg im PATH und Python mit fontTools + brotli. Ergebnis: eine einzelne HTML-Datei ohne
 * Netzwerkzugriffe. Das Symbol images/icons/bellmoor.png gibt es schon (vom Bellmoor-Bau) und bleibt unberührt.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GAME = process.argv[2] || 'D:/Claude/Fundbuero Bellmoor';
const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(REPO, 'playables', 'bellmoor-raetsel.html');
const LANGS = ['de', 'en'];

const LOCATION = 'nachtbus';
/** Runde „Endstation“ (rooms.nachtbus[2]) im Beschreibungsmodus. */
const PHASE = 2;
/** Reihenfolge der Fundkarten. Im Spiel stehen diese fünf vorne (Variety.preferred, Phase 2); die Anzeige
 *  beginnt mit dem Taschenkompass, weil direkt daneben Doppelgänger gemalt sind (Notizbuch, Glas-Fischerkugel). */
const TARGETS = ['kompass', 'schal', 'handschuh', 'geldboerse', 'brille'];
/** Blickpunkt beim Start (Anteil der Bildhöhe): Tisch mit Kompass, Notizbuch und Kiste mit Glaskugel. */
const FOCUS_Y = 0.7;
/** Bereich, der beim Start höchstens den Blick füllen muss (Anteile der Bildhöhe). */
const BAND = [0.08, 0.92];
/** Doppelgänger, mit denen der Selbstlauf einmal absichtlich daneben tippt. */
const DEMO_LOOK = 'glaskugel';

/** Gemalte Doppelgänger in assets/locations/nachtbus/plate.webp: [x0, y0, x1, y1] als Anteile von Bildbreite/-höhe.
 *  Nur Namen aus world.json lookalikes.nachtbus. Der Strickschal-Fußabdruck selbst ist ein Ziel (native) – die
 *  übrigen gemalten Schals/Decken sind seine Doppelgänger. Das grüne Notizbuch auf dem Tisch fehlt mit Absicht: Es liegt
 *  im Fußabdruck des Strickschals (samt Toleranz), ein Tipp darauf findet im Spiel wie hier den Schal. */
const LOOK_RECTS = {
  koffer: [[0.255, 0.085, 0.405, 0.15], [0.605, 0.561, 0.678, 0.643], [0.385, 0.42, 0.44, 0.452], [0.80, 0.11, 0.84, 0.165]],
  thermoskanne: [[0.894, 0.789, 0.962, 0.889]],
  glaskugel: [[0.227, 0.797, 0.317, 0.852]],
  tauknoten: [[0.153, 0.808, 0.227, 0.845]],
  rotes_buch: [[0.651, 0.285, 0.695, 0.317]],
  schal: [[0.279, 0.113, 0.345, 0.18], [0.81, 0.806, 0.875, 0.89], [0.81, 0.89, 0.972, 0.982]],
};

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
  already: 'Schon gefunden ✓',
  modeDesc: 'Beschreibungen · Karte antippen hilft',
  notQuite: 'Das passt noch nicht ganz. Lies die Hinweise noch einmal.',
};
/** Vom Text „Das passt noch nicht ganz. Lies die Hinweise noch einmal.“ zeigt die Anzeige nur den ersten Satz. */
const FIRST_SENTENCE = ['notQuite'];

/** Texte nur für die Anzeige (Rätsel-Auftakt, Anleitung, Endkarte). */
const AD = {
  de: {
    hookHead: 'Was ist es?',
    lookHead: 'Doppelgänger!',
    coach1: 'Lies das Rätsel und tippe das passende Ding an. Vorsicht: Im Bus stehen Doppelgänger!',
    coach2: 'Richtig! Eine Karte antippen verrät den Namen. Ziehen verschiebt, zwei Finger zoomen.',
    coachPip: 'Nicht weiter? Tippe auf Pip – er zeigt dir den Weg.',
    endWin: 'Alle Rätsel gelöst!',
    endWinText: 'Im Nachtbus fängt es erst an: Wartesaal, Kino, Bibliothek und mehr warten – mit neuen Rätseln, Doppelgängern und Odettes Geheimnis.',
    endLose: 'Fast geschafft!',
    endLoseText: 'Doppelgänger erwischen jeden mal. In der App gibt es kein Zeitlimit und kein Verlieren.',
    stats: '{n}/{t} Funde · +{d} Dank',
    cta: 'Jetzt spielen',
    again: 'Noch einmal raten',
    adLabel: 'Spielbare Anzeige · JOCULUS',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    pipLabel: 'Pip zeigt den Weg',
  },
  en: {
    hookHead: 'What is it?',
    lookHead: 'Lookalike!',
    coach1: 'Read the riddle and tap the matching item. Careful: the bus is full of lookalikes!',
    coach2: 'Correct! Tap a card to reveal its name. Drag to look around, use two fingers to zoom.',
    coachPip: 'Stuck? Tap Pip – he will show you the way.',
    endWin: 'All riddles solved!',
    endWinText: 'The Night Bus is just the start: the waiting hall, cinema, library and more await – with new riddles, lookalikes and Odette’s secret.',
    endLose: 'So close!',
    endLoseText: 'Lookalikes fool everyone now and then. In the app there are no timers and no losing.',
    stats: '{n}/{t} finds · +{d} thanks',
    cta: 'Play now',
    again: 'Guess again',
    adLabel: 'Playable ad · JOCULUS',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    pipLabel: 'Pip shows the way',
  },
};

/** Klänge des Spiels (assets/audio/sfx). Pegel setzt die Anzeige wie search_screen.gd. */
const SFX = ['tap', 'find', 'miss', 'stamp', 'chain_1', 'chain_2', 'chain_3', 'chain_4', 'paper_rustle', 'scene_complete', 'hint_meow', 'paw_steps', 'zoom', 'button', 'lantern_out', 'card_flip'];

const tmp = fs.mkdtempSync(path.join(process.env.BM_TMP || os.tmpdir(), 'bellmoor-raetsel-'));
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

function strings(world, objects, variety) {
  const en = readJson('data/en.json');
  const loc = world.locations.find((l) => l.id === LOCATION);
  const phase = variety.rooms[LOCATION][PHASE];
  const store = readJson('Play Store/listing-master-fundbuero.json');
  const out = {};
  for (const lang of LANGS) {
    const t = { title: store[lang === 'de' ? 'de-DE' : 'en-US'].title, location: loc[lang], phase: phase.name[lang], ...AD[lang], names: {}, clues: {}, colors: {} };
    for (const [key, de] of Object.entries(GAME_TEXT)) {
      let v = lang === 'de' ? de : en[de];
      if (typeof v !== 'string' || !v) throw new Error(`Spieltext fehlt: ${lang} ${de}`);
      if (FIRST_SENTENCE.includes(key)) v = v.split(/(?<=[.!?])\s+/)[0];
      t[key] = v;
    }
    for (const id of TARGETS) {
      t.names[id] = objects[id][lang];
      if (!variety.clues[id]) throw new Error(`Kein Rätsel für ${id}`);
      t.clues[id] = variety.clues[id][lang];
    }
    for (const [k, c] of Object.entries(world.colors)) t.colors[k] = c[lang];
    for (const key of Object.keys(AD.de)) if (!t[key]) throw new Error(`Anzeigentext fehlt: ${lang} ${key}`);
    out[lang] = t;
  }
  return out;
}

function scene(world, objects, variety) {
  const spots = readJson(`data/spots/${LOCATION}.json`);
  const phase = variety.rooms[LOCATION][PHASE];
  if (phase.mode !== 'description') throw new Error('Phase ist keine Beschreibungsrunde');
  const items = TARGETS.map((id) => {
    const s = spots.find((p) => p.id === id && !p.variant_of);
    if (!s) throw new Error(`Kein Versteck für ${id} in ${LOCATION}`);
    const o = objects[id];
    const it = { id, x: s.x, y: s.y, s: s.s, rot: s.rot || 0, squash: s.squash || 1, tint: '#' + (s.tint || 'e9d8c0'), color: o.color, hex: world.colors[o.color].hex, story: !!o.story };
    if (s.native) { it.native = true; it.bounds = s.bounds; }
    return it;
  });
  const lookList = world.lookalikes[LOCATION];
  const looks = Object.entries(LOOK_RECTS).map(([id, rects]) => {
    if (!lookList.includes(id)) throw new Error(`${id} ist kein Doppelgänger in ${LOCATION}`);
    return { id, rects };
  });
  return { id: LOCATION, plate: { w: 1024, h: 1536 }, band: BAND, focusY: FOCUS_Y, phaseTint: '#' + phase.tint, items, looks, demoLook: DEMO_LOOK };
}

function fonts(variety) {
  const text = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8') + JSON.stringify(AD) + JSON.stringify(readJson('data/en.json')) + JSON.stringify(variety.clues) + JSON.stringify(variety.rooms[LOCATION]);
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
  const variety = readJson('data/variety.json');
  const objects = Object.fromEntries(readJson('data/objects.json').map((o) => [o.id, o]));
  const i18n = strings(world, objects, variety);
  const sc = scene(world, objects, variety);
  const ambience = world.locations.find((l) => l.id === LOCATION).ambience;

  const img = {
    plate: webp(game(`assets/locations/${LOCATION}/plate.webp`), 'scale=880:-1', 66),
    pip: webp(game('assets/characters/pip_sit.webp'), 'scale=-1:300', 80),
    ivy: webp(game('assets/characters/ivy_happy.webp'), 'scale=-1:460', 78),
    icon: webp(game('Play Store/graphics/app-icon-512.png'), 'scale=144:144', 84),
    dank: webp(game('assets/ui/icon_dank.webp'), 'scale=72:-1', 86),
    paw: webp(game('assets/ui/icon_pfote.webp'), 'scale=64:-1', 86),
  };
  for (const id of TARGETS) img['obj_' + id] = webp(game(`assets/objects/${id}.webp`), "scale='if(gt(iw,ih),200,-1)':'if(gt(iw,ih),-1,200)'", 84);

  const snd = {};
  for (const name of SFX) snd[name] = mp3(game(`assets/audio/sfx/${name}.ogg`), [], 48);
  /** Musik: 22 s „Regennacht-Jazz“ (radio_1) ab 0:24, weich ein- und ausgeblendet, auf ~ -36 LUFS wie die übrigen Anzeigen. */
  /* atrim im Filter (nicht -ss hinter -i): sonst laufen die Blenden auf der Zeitachse der Quelle und die Schleife wird stumm. */
  const music = mp3(game('assets/audio/music/radio_1.ogg'), ['-af', 'atrim=start=24:duration=22,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=20.4:d=1.6,loudnorm=I=-36:TP=-6:LRA=11'], 48);
  /** Nachtbus-Atmosphäre (world.json ambience = amb_bus): 10 s Schleife, auf -34 LUFS, gespielt mit -8 dB. */
  const amb = mp3(game(`assets/audio/sfx/${ambience}.ogg`), ['-af', 'atrim=start=2:duration=10,asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=9.2:d=0.8,loudnorm=I=-34:TP=-8:LRA=11'], 32);

  const data = { i18n, scene: sc, img, snd, music, amb, fonts: fonts(variety) };
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(data));
  fs.writeFileSync(OUT, html);

  fs.rmSync(tmp, { recursive: true, force: true });
  const kb = (s) => (s.length / 1024).toFixed(0);
  console.log(`playables/bellmoor-raetsel.html: ${kb(html)} KB (Kulisse ${kb(img.plate)} KB, Klänge ${kb(Object.values(snd).join(''))} KB, Musik ${kb(music)} KB, Atmosphäre ${kb(amb)} KB, Schriften ${kb(data.fonts.serif + data.fonts.sans)} KB) · ${LANGS.length} Sprachen`);
}

main();
