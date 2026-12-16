/**
 * Baut playables/bellmoor-taschenlampe.html – spielbare Anzeige „Licht aus im Leuchtturm“ für
 * „Das Fundbüro von Bellmoor“ (Bellmoor Lost & Found).
 *
 *   node playables/src/bellmoor-taschenlampe/build.cjs ["D:/Claude/Fundbuero Bellmoor"]
 *
 * Aus dem Spielprojekt kommen: die Kulisse Leuchtturm (assets/locations/leuchtturm/plate.webp) mit den
 * Verstecken aus data/spots/leuchtturm.json, die fünf Fundstücke (assets/objects; die Sturmlaterne ist wie im
 * Spiel ins Bild gemalt), die Kuriosität Taschenlampe (data/world.json, assets/ui/curio_taschenlampe.webp,
 * Dunkelheit wie scripts/ui/torch.gdshader), Kater Pip und Ivy (assets/characters), Pfote und Dank-Herz
 * (assets/ui), das Store-Symbol, die Schriften Fraunces und Nunito (OFL, gekürzt), die Klänge (assets/audio/sfx),
 * die Regen-Atmosphäre (amb_rain) und ein Ausschnitt des Radiosenders „Regennacht-Jazz“ (radio_1).
 * Alle Spieltexte stammen aus data/world.json, data/objects.json und data/en.json.
 *
 * Braucht ffmpeg im PATH und Python mit fontTools + brotli. Ergebnis: eine einzelne HTML-Datei ohne
 * Netzwerkzugriffe. Das Symbol images/icons/bellmoor.png wird wiederverwendet (nicht neu geschrieben).
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const GAME = process.argv[2] || 'D:/Claude/Fundbuero Bellmoor';
const HERE = __dirname;
const REPO = path.resolve(HERE, '..', '..', '..');
const OUT = path.join(REPO, 'playables', 'bellmoor-taschenlampe.html');
const LANGS = ['de', 'en'];

/** Die Szene: Leuchtturm, fünf Funde. Reihenfolge = Fundkarten (Story-Fund zuerst wie ticket_rank). */
const LOCATION = 'leuchtturm';
const CURIO = 'taschenlampe';
const TARGETS = ['s_laterne', 'oelkaennchen', 'fernglas', 'kapitaensmuetze', 'sturmlaterne'];
/** Ausschnitt der Kulisse (Anteile der Bildhöhe), der beim Start den Blick füllt; dort liegen alle Verstecke. */
const BAND = [0.25, 1.0];
/** Lampen im Bild (Anteile der Bildbreite/-höhe, Radius × Bildbreite), die beim Szenenende angehen. */
const LAMPS = [
  { x: 0.07, y: 0.27, r: 0.22, kind: 'lens' },
  { x: 0.143, y: 0.104, r: 0.17 },
  { x: 0.596, y: 0.256, r: 0.11 },
  { x: 0.85, y: 0.424, r: 0.08 },
  { x: 0.075, y: 0.895, r: 0.11 },
  { x: 0.93, y: 0.262, r: 0.035, kind: 'far' },
];

/** Spieltexte: deutscher Schlüssel = Text im Spiel, Englisch aus data/en.json. */
const GAME_TEXT = {
  stop: 'Haltestelle',
  finds: 'Funde',
  attempts: '%d / 5 Versuche',
  found: 'GEFUNDEN',
  already: 'Schon gefunden ✓',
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

/** Texte nur für die Anzeige (Hinweise, Endkarte). */
const AD = {
  de: {
    coach1: 'Licht aus im Leuchtturm! Zieh den Lichtkegel – findest du alle 5?',
    coach2: 'Gefunden! Tippst du ins Dunkel, wandert das Licht dorthin.',
    coachPip: 'Nicht weiter? Tippe auf Pip – seine Pfoten führen das Licht.',
    endWin: 'Licht an im Leuchtturm!',
    endWinText: 'Der Leuchtturm ist nur einer von zehn Orten: Wartesaal, Kino, Bäckerei und mehr warten – und Odettes Geheimnis.',
    endLose: 'Fast geschafft!',
    endLoseText: 'Pip findet, du bist ein Naturtalent. In der App suchst du ohne Zeitdruck – und Pip hilft dir.',
    stats: '{n}/{t} Funde · +{d} Dank',
    cta: 'Jetzt spielen',
    again: 'Noch einmal suchen',
    adLabel: 'Spielbare Anzeige · JOCULUS',
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
    pipLabel: 'Pip zeigt den Weg',
  },
  en: {
    coach1: 'Lights out in the lighthouse! Drag the beam – can you find all 5?',
    coach2: 'Found it! Tap into the dark and the light moves there.',
    coachPip: 'Stuck? Tap Pip – his paws lead the light.',
    endWin: 'Lights on in the lighthouse!',
    endWinText: 'The lighthouse is just one of ten places: the waiting hall, cinema, bakery and more await – and Odette’s secret.',
    endLose: 'So close!',
    endLoseText: 'Pip thinks you are a natural. In the app you search without time pressure – and Pip helps you.',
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
const SFX = ['tap', 'find', 'miss', 'stamp', 'chain_1', 'chain_2', 'chain_3', 'chain_4', 'paper_rustle', 'scene_complete', 'hint_meow', 'paw_steps', 'zoom', 'button', 'lantern_out', 'lantern_flicker', 'popup_open'];

/** Zwischendateien: BM_TMP, sonst D:/Claude/_tmp (C: ist knapp), sonst das System-Temp. */
const TMP_ROOT = process.env.BM_TMP || (fs.existsSync('D:/Claude/_tmp') ? 'D:/Claude/_tmp' : os.tmpdir());
const tmp = fs.mkdtempSync(path.join(TMP_ROOT, 'bellmoor-taschenlampe-'));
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
  const curio = world.curios.find((c) => c.id === CURIO);
  const store = readJson('Play Store/listing-master-fundbuero.json');
  const out = {};
  for (const lang of LANGS) {
    const t = { title: store[lang === 'de' ? 'de-DE' : 'en-US'].title, location: loc[lang], curio: curio[lang], curioText: curio['text_' + lang], ...AD[lang], names: {}, colors: {} };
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
    const it = { id, x: s.x, y: s.y, s: s.s, rot: s.rot || 0, squash: s.squash || 1, tint: '#' + (s.tint || 'e9d8c0'), color: o.color, hex: world.colors[o.color].hex, story: !!o.story };
    if (s.native) { it.native = true; it.bounds = s.bounds; }
    return it;
  });
  return { id: LOCATION, plate: { w: 1024, h: 1536 }, band: BAND, items, lamps: LAMPS };
}

function fonts() {
  const text = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8') + JSON.stringify(AD) + JSON.stringify(readJson('data/en.json')) + JSON.stringify(readJson('data/world.json').curios);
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
    plate: webp(game(`assets/locations/${LOCATION}/plate.webp`), 'scale=860:-1', 64),
    pip: webp(game('assets/characters/pip_sit.webp'), 'scale=-1:300', 80),
    ivy: webp(game('assets/characters/ivy_happy.webp'), 'scale=-1:460', 78),
    icon: webp(game('Play Store/graphics/app-icon-512.png'), 'scale=144:144', 84),
    dank: webp(game('assets/ui/icon_dank.webp'), 'scale=72:-1', 86),
    paw: webp(game('assets/ui/icon_pfote.webp'), 'scale=64:-1', 86),
    curio: webp(game(`assets/ui/curio_${CURIO}.webp`), 'scale=96:-1', 86),
  };
  for (const id of TARGETS) img['obj_' + id] = webp(game(`assets/objects/${id}.webp`), "scale='if(gt(iw,ih),200,-1)':'if(gt(iw,ih),-1,200)'", 84);

  const snd = {};
  for (const name of SFX) snd[name] = mp3(game(`assets/audio/sfx/${name}.ogg`), [], 48);
  /** Musik: 22 s „Regennacht-Jazz“ ab 0:08, weich ein- und ausgeblendet, auf ~ -36 LUFS wie die übrigen Anzeigen. */
  const music = mp3(game('assets/audio/music/radio_1.ogg'), ['-af', 'atrim=start=8:duration=22,asetpts=PTS-STARTPTS,afade=t=in:d=1.2,afade=t=out:st=20.4:d=1.6,loudnorm=I=-36:TP=-6:LRA=11'], 48);
  /** Regen hinter dem Fenster wie Sfx.ambient (-8 dB): 10 s Schleife, auf -36 LUFS, gespielt mit -8 dB. */
  const amb = mp3(game('assets/audio/sfx/amb_rain.ogg'), ['-af', 'atrim=start=3:duration=10,asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=9.2:d=0.8,loudnorm=I=-36:TP=-8:LRA=11'], 32);

  const data = { i18n, scene: sc, img, snd, music, amb, fonts: fonts() };
  const tpl = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace(/\r\n/g, '\n');
  const html = tpl.replace('/*__DATA__*/null', () => JSON.stringify(data));
  fs.writeFileSync(OUT, html);

  fs.rmSync(tmp, { recursive: true, force: true });
  const kb = (s) => (s.length / 1024).toFixed(0);
  console.log(`playables/bellmoor-taschenlampe.html: ${kb(html)} KB (Kulisse ${kb(img.plate)} KB, Klänge ${kb(Object.values(snd).join(''))} KB, Musik ${kb(music)} KB, Atmosphäre ${kb(amb)} KB) · ${LANGS.length} Sprachen`);
}

main();
