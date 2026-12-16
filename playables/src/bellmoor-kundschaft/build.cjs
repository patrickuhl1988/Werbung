/**
 * Baut playables/bellmoor-kundschaft.html – spielbare Anzeige „Kundschaft wartet“ für
 * „Das Fundbüro von Bellmoor“ (Bellmoor Lost & Found).
 *
 *   node playables/src/bellmoor-kundschaft/build.cjs ["D:/Claude/Fundbuero Bellmoor"]
 *
 * Idee: der Haltestellen-Zusatz `kundin` („Kundschaft wartet“) mit echten Kundenaufträgen in der Bäckerei.
 * Die Ladenglocke läutet, Herr Albers, Greta und Jonas kommen nacheinander an die Theke und wollen etwas
 * zurück; dazwischen zwei gewöhnliche Funde. Gefundene Aufträge fliegen zur Kundschaft, die sich freut.
 *
 * Aus dem Spielprojekt kommen: Kulisse und Verstecke der Bäckerei (assets/locations/baeckerei/plate.webp,
 * data/spots/baeckerei.json), die fünf Fundstücke (assets/objects), die Kundschaft mit neutralem und
 * frohem Bild (assets/characters/<wer>_neutral|happy), Kater Pip, Pfote und Dank-Herz, das Store-Symbol,
 * die Schriften Fraunces und Nunito (gekürzt), Klänge (assets/audio/sfx) inkl. Ladenglocke, die
 * Ortsatmosphäre aus data/world.json und ein Ausschnitt des Radiosenders „Swing im Nebel“ (radio_3).
 * Texte: Ort, Zusatz, Fundnamen, Farben, HUD, „Auftrag“, „zurück bei …“ aus data/world.json,
 * data/objects.json, data/en.json; Namen der Kundschaft wie dialogue_box.gd / morning_screen.gd;
 * Herrn Albers' Bitte aus data/variety.json (people → albers → steps[0].request).
 *
 * Braucht ffmpeg im PATH und Python mit fontTools + brotli. Ergebnis: eine einzelne HTML-Datei.
 * Das Symbol images/icons/bellmoor.png wird NICHT neu geschrieben (gehört der Bellmoor-Anzeige).
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GAME = process.argv[2] || 'D:/Claude/Fundbuero Bellmoor';
const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(REPO, 'playables', 'bellmoor-kundschaft.html');
const LANGS = ['de', 'en'];

const LOCATION = 'baeckerei';
const MODIFIER = 'kundin';
/** Kundschaft in der Reihenfolge, in der sie an die Theke kommt, mit ihrem Auftrag (spec.orders[item] = wer). */
const CUSTOMERS = [
  { id: 'albers', item: 'teetasse', line: 'variety' },
  { id: 'greta', item: 'schluesselbund', line: 'ad' },
  { id: 'jonas', item: 'notizbuch', line: 'ad' },
];
/** Gewöhnliche Funde (Fundkarte ohne Auftrag). */
const PLAIN = ['zuckerdose', 'reisewecker'];
/** Reihenfolge für den Selbstlauf: Auftrag, dann ein gleichfarbiger Fund für die Funkenkette. */
const AUTO = ['teetasse', 'zuckerdose', 'schluesselbund', 'reisewecker', 'notizbuch'];
/** Bereich der Kulisse (Anteile der Bildhöhe), der beim Start über der Theke liegen soll. */
const BAND = [0.39, 0.84];

const GAME_TEXT = {
  finds: 'Funde',
  attempts: '%d / 5 Versuche',
  found: 'GEFUNDEN',
  dank: 'Dank',
  chain: 'Funkenkette',
  left: 'Noch %d Versuche',
  whole: 'Ganze Szene',
  lostHead: 'Fünf Fehlversuche',
  lostSub: 'Runde vorbei. Deine Funde bleiben dir.',
  reveal: 'Hier waren die übrigen Funde',
  cont: 'Weiter',
  order: 'Auftrag',
  backWith: 'zurück bei',
  shelf: '%d Fundstücke warten im Regal auf ihre Besitzer.',
};

/** Texte nur für die Anzeige. {item} = Fundname aus data/objects.json. */
const AD = {
  de: {
    ask_greta: 'Ich habe meinen {item} verloren! Hast du ihn gesehen?',
    ask_jonas: 'Mein {item} ist weg! Da stehen alle meine Ideen drin.',
    thanks_albers: 'Danke! Da ist sie ja.',
    thanks_greta: 'Wunderbar – danke, Liebes!',
    thanks_jonas: 'Danke! Du bist die Beste.',
    served: 'Kundschaft {n}/{t}',
    endWin: 'Alle Kunden zufrieden!',
    endWinText: 'In Bellmoor vermissen viele etwas: zehn Orte, acht Kapitel – und Odettes Geheimnis.',
    endLose: 'Fast geschafft!',
    endLoseText: 'Die Kundschaft wartet gern. In der App gibt es kein Zeitlimit und kein Verlieren.',
    cta: 'Jetzt spielen',
    again: 'Noch einmal suchen',
    adLabel: 'Spielbare Anzeige · JOCULUS',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    pipLabel: 'Pip zeigt den Weg',
  },
  en: {
    ask_greta: 'I have lost my {item}! Have you seen them?',
    ask_jonas: 'My {item} is gone! All my ideas are in it.',
    thanks_albers: 'Thank you! There it is.',
    thanks_greta: 'Wonderful – thank you, dear!',
    thanks_jonas: 'Thanks! You are the best.',
    served: 'Customers {n}/{t}',
    endWin: 'Every customer happy!',
    endWinText: 'Bellmoor is full of people missing something: ten places, eight chapters – and Odette’s secret.',
    endLose: 'So close!',
    endLoseText: 'Your customers are happy to wait. In the app there are no timers and no losing.',
    cta: 'Play now',
    again: 'Search again',
    adLabel: 'Playable ad · JOCULUS',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    pipLabel: 'Pip shows the way',
  },
};

/** Klänge des Spiels. */
const SFX = ['tap', 'find', 'miss', 'stamp', 'chain_1', 'chain_2', 'paper_rustle', 'hint_meow', 'paw_steps', 'zoom', 'button', 'lantern_out', 'door_bell', 'count_tick', 'dank_gain', 'scene_complete'];
const RADIO = 'radio_3';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bellmoor-kundschaft-'));
const game = (p) => path.join(GAME, p);
const readText = (p) => fs.readFileSync(game(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const dataUri = (mime, buf) => `data:${mime};base64,${buf.toString('base64')}`;
let n = 0;
function ffmpeg(args, ext) {
  const out = path.join(tmp, `f${n++}.${ext}`);
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...args, out]);
  return fs.readFileSync(out);
}
const webp = (src, filter, quality) => dataUri('image/webp', ffmpeg(['-i', src, '-vf', filter, '-c:v', 'libwebp', '-quality', String(quality)], 'webp'));
const mp3 = (src, extra, kbps) => dataUri('audio/mpeg', ffmpeg(['-i', src, ...extra, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', `${kbps}k`], 'mp3'));

/** Namen der Kundschaft: Sprecher wie dialogue_box.gd (NAMES), „zurück bei …“ wie morning_screen.gd (customer_name). */
function customerNames() {
  const en = readJson('data/en.json');
  const box = readText('scripts/ui/dialogue_box.gd');
  const morning = readText('scripts/screens/morning_screen.gd');
  const names = {}, back = {};
  for (const c of CUSTOMERS) {
    const m = box.match(new RegExp(`"${c.id}":"([^"]+)"`));
    if (!m) throw new Error('Kein Sprechername für ' + c.id);
    const mb = morning.match(new RegExp(`"${c.id}":"([^"]+)"`));
    if (!mb) throw new Error('Kein customer_name für ' + c.id);
    const enName = { albers: 'Mr Albers' }[c.id] || c.id[0].toUpperCase() + c.id.slice(1);
    names[c.id] = { de: m[1], en: en[m[1]] || m[1].split(' ')[0] };
    back[c.id] = { de: mb[1], en: enName };
  }
  return { names, back };
}

function strings(world, objects, variety) {
  const en = readJson('data/en.json');
  const loc = world.locations.find((l) => l.id === LOCATION);
  const mod = world.stops.find((s) => s.id === MODIFIER);
  const store = readJson('Play Store/listing-master-fundbuero.json');
  const albers = variety.people.find((p) => p.id === 'albers');
  const { names, back } = customerNames();
  const out = {};
  for (const lang of LANGS) {
    const t = { title: store[lang === 'de' ? 'de-DE' : 'en-US'].title, location: loc[lang], modifier: mod[lang], ...AD[lang], names: {}, colors: {}, people: {} };
    for (const [key, de] of Object.entries(GAME_TEXT)) {
      const v = lang === 'de' ? de : en[de];
      if (typeof v !== 'string' || !v) throw new Error(`Spieltext fehlt: ${lang} ${de}`);
      t[key] = v;
    }
    for (const id of [...CUSTOMERS.map((c) => c.item), ...PLAIN]) t.names[id] = objects[id][lang];
    for (const [k, c] of Object.entries(world.colors)) t.colors[k] = c[lang];
    for (const c of CUSTOMERS) {
      let ask;
      if (c.line === 'variety') {
        const step = albers.steps.find((s) => s.item === c.item);
        if (!step) throw new Error('Kein Auftrag von Albers für ' + c.item);
        ask = step.request[lang];
      } else {
        const name = objects[c.item][lang];
        ask = AD[lang]['ask_' + c.id].replace('{item}', lang === 'en' ? name.toLowerCase() : name);
      }
      t.people[c.id] = { name: names[c.id][lang], back: back[c.id][lang], ask, thanks: AD[lang]['thanks_' + c.id] };
    }
    for (const key of Object.keys(AD.de)) if (!t[key]) throw new Error(`Anzeigentext fehlt: ${lang} ${key}`);
    out[lang] = t;
  }
  return out;
}

function scene(world, objects) {
  const spots = readJson(`data/spots/${LOCATION}.json`);
  const orderOf = Object.fromEntries(CUSTOMERS.map((c) => [c.item, c.id]));
  const items = AUTO.map((id) => {
    const s = spots.find((p) => p.id === id);
    if (!s) throw new Error(`Kein Versteck für ${id} in ${LOCATION}`);
    if (s.native) throw new Error(`${id} ist in die Kulisse gemalt`);
    const o = objects[id];
    return { id, x: s.x, y: s.y, s: s.s, rot: s.rot || 0, squash: s.squash || 1, tint: '#' + (s.tint || 'e9d8c0'), color: o.color, hex: world.colors[o.color].hex, story: !!o.story, order: orderOf[id] || '' };
  });
  return { id: LOCATION, plate: { w: 1024, h: 1536 }, band: BAND, items, customers: CUSTOMERS.map((c) => ({ id: c.id, item: c.item })), plain: PLAIN, auto: AUTO };
}

function fonts() {
  const text = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8') + JSON.stringify(AD) + JSON.stringify(readJson('data/en.json')) + readText('data/variety.json') + readText('scripts/ui/dialogue_box.gd');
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
  const variety = readJson('data/variety.json');
  const i18n = strings(world, objects, variety);
  const sc = scene(world, objects);
  const loc = world.locations.find((l) => l.id === LOCATION);

  const img = {
    plate: webp(game(`assets/locations/${LOCATION}/plate.webp`), 'scale=880:-1', 62),
    pip: webp(game('assets/characters/pip_sit.webp'), 'scale=-1:240', 80),
    icon: webp(game('Play Store/graphics/app-icon-512.png'), 'scale=144:144', 84),
    dank: webp(game('assets/ui/icon_dank.webp'), 'scale=72:-1', 86),
    paw: webp(game('assets/ui/icon_pfote.webp'), 'scale=64:-1', 86),
    shelf: webp(game('assets/ui/icon_ticket.webp'), 'scale=64:-1', 86),
  };
  for (const id of AUTO) img['obj_' + id] = webp(game(`assets/objects/${id}.webp`), "scale='if(gt(iw,ih),200,-1)':'if(gt(iw,ih),-1,200)'", 84);
  for (const c of CUSTOMERS) {
    /* Brustbild für die Theke: obere 62 % des Porträts. */
    for (const mood of ['neutral', 'happy']) img[`${c.id}_${mood}`] = webp(game(`assets/characters/${c.id}_${mood}.webp`), 'crop=iw:ih*0.62:0:0,scale=-1:260', 64);
    /* Kopf-Ausschnitt wie Game.face_tex (froh, x .18·w, Quadrat .64·w). */
    img[`face_${c.id}`] = webp(game(`assets/characters/${c.id}_happy.webp`), 'crop=iw*0.64:iw*0.64:iw*0.18:0,scale=96:96', 80);
  }

  const snd = {};
  for (const name of SFX) snd[name] = mp3(game(`assets/audio/sfx/${name}.ogg`), [], 48);
  /** Musik: 20 s „Swing im Nebel“ ab 0:08, weich ein- und ausgeblendet, ~ -36 LUFS wie die übrigen Anzeigen. */
  const music = mp3(game(`assets/audio/music/${RADIO}.ogg`), ['-af', 'atrim=start=8:duration=20,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=18.5:d=1.5,loudnorm=I=-36:TP=-6:LRA=11'], 40);
  /** Ortsatmosphäre aus world.json (Bäckerei: amb_office), 8 s Schleife, auf -34 LUFS, gespielt mit -10 dB. */
  const amb = mp3(game(`assets/audio/sfx/${loc.ambience}.ogg`), ['-t', '8', '-af', 'afade=t=in:d=0.6,afade=t=out:st=7.3:d=0.7,loudnorm=I=-34:TP=-8:LRA=11'], 24);

  const data = { i18n, scene: sc, img, snd, music, amb, ambience: loc.ambience, fonts: fonts() };
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(data));
  fs.writeFileSync(OUT, html);

  fs.rmSync(tmp, { recursive: true, force: true });
  const kb = (s) => (s.length / 1024).toFixed(0);
  const people = Object.entries(img).filter(([k]) => /^(albers|greta|jonas|face)_/.test(k)).map(([, v]) => v).join('');
  console.log(`playables/bellmoor-kundschaft.html: ${kb(html)} KB (Kulisse ${kb(img.plate)} KB, Kundschaft ${kb(people)} KB, Klänge ${kb(Object.values(snd).join(''))} KB, Musik ${kb(music)} KB, Atmosphäre ${kb(amb)} KB) · ${LANGS.length} Sprachen`);
}

main();
