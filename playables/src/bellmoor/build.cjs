/**
 * Baut playables/bellmoor.html – die spielbare Anzeige für „Das Fundbüro von Bellmoor“ (Bellmoor Lost & Found).
 *
 *   node playables/src/bellmoor/build.cjs ["D:/Claude/Fundbuero Bellmoor"]
 *
 * Aus dem Spielprojekt kommen: die Kulisse Hafenkneipe (assets/locations/hafenkneipe/plate.webp) mit den
 * Verstecken aus data/spots/hafenkneipe.json, die sechs Fundstücke (assets/objects), Kater Pip und Ivy
 * (assets/characters), Pfote und Dank-Herz (assets/ui), das Store-Symbol (Play Store/graphics/app-icon-512.png),
 * die Schriften Fraunces und Nunito (OFL, auf die benötigten Zeichen gekürzt), zwölf Klänge und die
 * Kneipen-Atmosphäre (assets/audio/sfx) sowie ein Ausschnitt des Radiosenders „Klavier am Hafen“
 * (assets/audio/music/radio_2.ogg). Alle Spieltexte (Ort, Fundnamen, Farben, Anzeigen im HUD) stammen aus
 * data/world.json, data/objects.json und data/en.json.
 *
 * Braucht ffmpeg im PATH und Python mit fontTools + brotli. Ergebnis: eine einzelne HTML-Datei ohne
 * Netzwerkzugriffe, dazu images/icons/bellmoor.png (256 px) für die Configs.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GAME = process.argv[2] || 'D:/Claude/Fundbuero Bellmoor';
const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(REPO, 'playables', 'bellmoor.html');
const ICON_OUT = path.join(REPO, 'images', 'icons', 'bellmoor.png');
const LANGS = ['de', 'en'];

/** Die Szene der Anzeige: Hafenkneipe, sechs Funde. Reihenfolge = Reihenfolge der Fundkarten (Story-Fund zuerst, wie ticket_rank). */
const LOCATION = 'hafenkneipe';
const TARGETS = ['s_logbuch', 'flaschenpost', 'glaskugel', 'kompass', 'fischerhut', 'kapitaensmuetze'];
/** Ausschnitt der Kulisse, der beim Start den Blick füllt (Anteile der Bildhöhe); dort liegen alle Verstecke. */
const BAND = [0.2, 0.74];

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
};

/** Texte nur für die Anzeige (Anleitung, Endkarte). */
const AD = {
  de: {
    coach1: 'Willkommen in der Hafenkneipe! Finde die Dinge von den Fundkarten und tippe sie an.',
    coach2: 'Gefunden! Ziehen verschiebt die Szene, zwei Finger zoomen.',
    coachPip: 'Nicht weiter? Tippe auf Pip – er zeigt dir den Weg.',
    endWin: 'Alles gefunden!',
    endWinText: 'Die Hafenkneipe ist erst der Anfang: Wartesaal, Kino, Blumenladen und mehr warten – und Odettes Geheimnis.',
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
    coach1: 'Welcome to the Harbour Pub! Find the items on the cards and tap them.',
    coach2: 'Found it! Drag to look around, use two fingers to zoom.',
    coachPip: 'Stuck? Tap Pip – he will show you the way.',
    endWin: 'All found!',
    endWinText: 'The Harbour Pub is just the beginning: the waiting hall, cinema, flower shop and more await – and Odette’s secret.',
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

/** Klänge des Spiels (assets/audio/sfx). Pegel setzt die Anzeige wie search_screen.gd. */
const SFX = ['tap', 'find', 'miss', 'stamp', 'chain_1', 'chain_2', 'chain_3', 'chain_4', 'paper_rustle', 'scene_complete', 'hint_meow', 'paw_steps', 'zoom', 'button', 'lantern_out'];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bellmoor-playable-'));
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
  const i18n = strings(world, objects);
  const sc = scene(world, objects);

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
  /** Musik: 22 s „Klavier am Hafen“ ab 0:12, weich ein- und ausgeblendet, auf ~ -36 LUFS wie die übrigen Anzeigen. */
  const music = mp3(game('assets/audio/music/radio_2.ogg'), ['-af', 'atrim=start=12:duration=22,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=20.4:d=1.6,loudnorm=I=-36:TP=-6:LRA=11'], 48);
  /** Kneipen-Atmosphäre wie Sfx.ambient (-8 dB unter der Musik): 10 s Schleife, auf -34 LUFS, gespielt mit -8 dB. */
  const amb = mp3(game('assets/audio/sfx/amb_pub.ogg'), ['-t', '10', '-af', 'afade=t=in:d=0.6,afade=t=out:st=9.2:d=0.8,loudnorm=I=-34:TP=-8:LRA=11'], 32);

  const data = { i18n, scene: sc, img, snd, music, amb, fonts: fonts() };
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(data));
  fs.writeFileSync(OUT, html);

  /** App-Symbol für die Configs (256 px PNG wie die übrigen images/icons). */
  fs.writeFileSync(ICON_OUT, ffmpeg(['-i', game('Play Store/graphics/app-icon-512.png'), '-vf', 'scale=256:256:flags=lanczos'], 'png'));

  fs.rmSync(tmp, { recursive: true, force: true });
  const kb = (s) => (s.length / 1024).toFixed(0);
  console.log(`playables/bellmoor.html: ${kb(html)} KB (Kulisse ${kb(img.plate)} KB, Klänge ${kb(Object.values(snd).join(''))} KB, Musik ${kb(music)} KB, Atmosphäre ${kb(amb)} KB) · ${LANGS.length} Sprachen`);
  console.log(`images/icons/bellmoor.png geschrieben`);
}

main();
