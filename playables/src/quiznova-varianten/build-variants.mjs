// Baut die fünf zusätzlichen spielbaren QuizNova-Anzeigen im Look des Spiels.
//
//   node scripts/playable/build-variants.mjs          -> playable/quiznova-<variante>.html
//
// Eine Vorlage (scripts/playable/game-template.html) mit fünf Spielarten aus dem Spiel:
//   wow       Klassisch: Timer-Ring um die Karte, Zeitbonus, Professor Eule erklärt
//   blitz     Blitz: die Uhr läuft, jede richtige Antwort gibt +3 s, Combo
//   wo-bin-ich Bildrätsel „Wo bin ich?“: Hinweise aufdecken kostet je 20 % Punkte
//   zoom      Bildrätsel „Zoom-Detektiv“: herauszoomen kostet je 20 % Punkte (Kinderbilder)
//   joker     Marathon-Look mit 3 Leben und den vier Jokern des Spiels
// Fragen, Bilder, Begriffe, Klänge (je Kategorie wie im Spiel) und Musik kommen direkt aus dem Spiel.
// Ins Werbemodul/GitHub übernimmt sie D:\Claude\Werbemodul\scripts\build-playables.mjs.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'playable');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'quiznova-variants-'));
const LOCALES = ['en', 'de', 'es', 'fr', 'it', 'th'];
const only = process.argv[2];

// `at`: auf welcher Antwortkarte (A–D) die richtige Antwort liegt – im Spiel werden sie gemischt.
const VARIANTS = [
  {
    slug: 'wow', mode: 'classic', music: 'adventure', seconds: 12, perRound: 3,
    questions: [['science-184', 0], ['history-131', 2], ['science-190', 3], ['history-111', 1], ['science-138', 2], ['science-198', 0]],
    text: {
      de: { hook: 'Unglaublich, aber wahr?', hookSub: 'Drei Fragen zum Staunen – wie viele schaffst du?', endSub: 'Über 1.500 weitere Aha-Momente warten auf dich – kostenlos und offline.' },
      en: { hook: 'Unbelievable, but true?', hookSub: 'Three questions that will amaze you – how many can you get?', endSub: '1,500+ more aha moments are waiting for you – free and offline.' },
      es: { hook: '¿Increíble pero cierto?', hookSub: 'Tres preguntas para alucinar: ¿cuántas aciertas?', endSub: 'Te esperan más de 1500 momentos de asombro, gratis y sin conexión.' },
      fr: { hook: 'Incroyable mais vrai ?', hookSub: 'Trois questions étonnantes : combien en trouveras-tu ?', endSub: 'Plus de 1 500 autres moments d’étonnement t’attendent – gratuit et hors ligne.' },
      it: { hook: 'Incredibile ma vero?', hookSub: 'Tre domande sorprendenti: quante ne indovini?', endSub: 'Ti aspettano oltre 1.500 momenti di stupore, gratis e offline.' },
      th: { hook: 'ไม่น่าเชื่อ แต่จริง?', hookSub: 'สามคำถามชวนทึ่ง คุณจะตอบถูกได้กี่ข้อ?', endSub: 'ยังมีคำถามชวนทึ่งอีกกว่า 1,500 ข้อรอคุณอยู่ ฟรีและเล่นออฟไลน์ได้' },
    },
  },
  {
    slug: 'blitz', mode: 'blitz', music: 'sport', seconds: 30, perRound: 10,
    questions: [['history-203', 0], ['geography-249', 2], ['gaming-92', 1], ['sport-171', 3], ['history-202', 1], ['sport-151', 0], ['gaming-52', 3], ['history-218', 2], ['geography-54', 1], ['gaming-132', 0]],
    text: {
      de: { hook: 'Blitzrunde!', hookSub: 'Tippe so schnell du kannst – jede richtige Antwort gibt +3 Sekunden.', endSub: 'Im Spiel warten {{blitz}}, {{marathon}}, {{daily}} und über 1.500 Fragen – kostenlos.' },
      en: { hook: 'Blitz round!', hookSub: 'Tap as fast as you can – every right answer adds +3 seconds.', endSub: '{{blitz}}, {{marathon}}, {{daily}} and 1,500+ questions are waiting in the game – free.' },
      es: { hook: '¡Ronda relámpago!', hookSub: 'Toca lo más rápido que puedas: cada acierto suma +3 segundos.', endSub: 'En el juego te esperan {{blitz}}, {{marathon}}, {{daily}} y más de 1500 preguntas, gratis.' },
      fr: { hook: 'Manche éclair !', hookSub: 'Tape le plus vite possible : chaque bonne réponse ajoute +3 secondes.', endSub: 'Dans le jeu : {{blitz}}, {{marathon}}, {{daily}} et plus de 1 500 questions – gratuit.' },
      it: { hook: 'Round lampo!', hookSub: 'Tocca più veloce che puoi: ogni risposta giusta vale +3 secondi.', endSub: 'Nel gioco ti aspettano {{blitz}}, {{marathon}}, {{daily}} e oltre 1.500 domande, gratis.' },
      th: { hook: 'รอบสายฟ้า!', hookSub: 'แตะให้เร็วที่สุด ตอบถูกแต่ละข้อได้เวลาเพิ่ม +3 วินาที', endSub: 'ในเกมมีโหมด{{blitz}} {{marathon}} {{daily}} และคำถามกว่า 1,500 ข้อ ฟรี' },
    },
  },
  {
    slug: 'wo-bin-ich', mode: 'where', music: 'geography', seconds: 20, perRound: 3,
    questions: [['where-06', 3], ['where-30', 1], ['where-33', 1], ['where-98', 0], ['where-21', 0], ['where-83', 2]],
    text: {
      de: { hook: '{{where}}', hookSub: 'Erkenne den Ort – mit weniger Hinweisen gibt es mehr Punkte.', endSub: '100 Bildrätsel aus aller Welt und über 1.500 Fragen – kostenlos und offline.' },
      en: { hook: '{{where}}', hookSub: 'Spot the place – fewer clues, more points.', endSub: '100 picture riddles from around the world and 1,500+ questions – free and offline.' },
      es: { hook: '{{where}}', hookSub: 'Reconoce el lugar: con menos pistas, más puntos.', endSub: '100 acertijos con imágenes de todo el mundo y más de 1500 preguntas, gratis y sin conexión.' },
      fr: { hook: '{{where}}', hookSub: 'Reconnais le lieu : moins d’indices, plus de points.', endSub: '100 énigmes en images du monde entier et plus de 1 500 questions – gratuit et hors ligne.' },
      it: { hook: '{{where}}', hookSub: 'Riconosci il luogo: meno indizi, più punti.', endSub: '100 indovinelli illustrati da tutto il mondo e oltre 1.500 domande, gratis e offline.' },
      th: { hook: '{{where}}', hookSub: 'ทายสถานที่ให้ถูก ยิ่งใช้คำใบ้น้อย ยิ่งได้แต้มมาก', endSub: 'ปริศนาภาพจากทั่วโลก 100 ข้อ และคำถามกว่า 1,500 ข้อ ฟรีและเล่นออฟไลน์ได้' },
    },
  },
  {
    slug: 'zoom', mode: 'zoom', music: 'menu', seconds: 20, perRound: 3,
    questions: [['zoom-42', 1], ['zoom-24', 3], ['zoom-59', 0], ['zoom-71', 0], ['zoom-74', 3], ['zoom-21', 0]],
    text: {
      de: { hook: '{{zoom}}', hookSub: 'Was steckt im Bildausschnitt? Rätselspaß für die ganze Familie.', endSub: 'Mit eigenen Kategorien für Kinder unter 3 und unter 6 Jahren – kostenlos und offline.' },
      en: { hook: '{{zoom}}', hookSub: 'What’s hiding in the close-up? Puzzle fun for the whole family.', endSub: 'With dedicated categories for kids under 3 and under 6 – free and offline.' },
      es: { hook: '{{zoom}}', hookSub: '¿Qué se esconde en el detalle? Diversión para toda la familia.', endSub: 'Con categorías propias para niños menores de 3 y de 6 años, gratis y sin conexión.' },
      fr: { hook: '{{zoom}}', hookSub: 'Que cache ce gros plan ? Du plaisir pour toute la famille.', endSub: 'Avec des catégories pour les enfants de moins de 3 ans et de moins de 6 ans – gratuit et hors ligne.' },
      it: { hook: '{{zoom}}', hookSub: 'Cosa si nasconde nel dettaglio? Divertimento per tutta la famiglia.', endSub: 'Con categorie dedicate ai bambini sotto i 3 e sotto i 6 anni, gratis e offline.' },
      th: { hook: '{{zoom}}', hookSub: 'ในภาพซูมนี้คืออะไร? สนุกได้ทั้งครอบครัว', endSub: 'มีหมวดเฉพาะสำหรับเด็กอายุต่ำกว่า 3 ปีและต่ำกว่า 6 ปี ฟรีและเล่นออฟไลน์ได้' },
    },
  },
  {
    slug: 'joker', mode: 'joker', music: 'film', seconds: 15, perRound: 3,
    questions: [['film-112', 2], ['gaming-134', 3], ['film-121', 3], ['gaming-58', 1], ['film-150', 2], ['gaming-176', 2]],
    text: {
      de: { hook: 'Popkultur-Profi?', hookSub: 'Film- und Gaming-Fragen für Kenner – zum Glück hast du Joker.', endSub: 'Vier Joker, drei Leben und über 1.500 Fragen – kostenlos und offline.' },
      en: { hook: 'Pop culture pro?', hookSub: 'Film and gaming trivia for insiders – luckily you have jokers.', endSub: 'Four jokers, three lives and 1,500+ questions – free and offline.' },
      es: { hook: '¿Experto en cultura pop?', hookSub: 'Preguntas de cine y videojuegos para entendidos: por suerte tienes comodines.', endSub: 'Cuatro comodines, tres vidas y más de 1500 preguntas, gratis y sin conexión.' },
      fr: { hook: 'Pro de la pop culture ?', hookSub: 'Des questions ciné et jeux vidéo pour connaisseurs – heureusement, tu as des jokers.', endSub: 'Quatre jokers, trois vies et plus de 1 500 questions – gratuit et hors ligne.' },
      it: { hook: 'Esperto di cultura pop?', hookSub: 'Domande su film e videogiochi per intenditori: per fortuna hai i jolly.', endSub: 'Quattro jolly, tre vite e oltre 1.500 domande, gratis e offline.' },
      th: { hook: 'เซียนป๊อปคัลเจอร์?', hookSub: 'คำถามหนังและเกมสำหรับตัวจริง โชคดีที่คุณมีตัวช่วย', endSub: 'ตัวช่วย 4 แบบ 3 ชีวิต และคำถามกว่า 1,500 ข้อ ฟรีและเล่นออฟไลน์ได้' },
    },
  },
];

// Texte, die alle fünf Anzeigen teilen.
const COMMON = {
  en: { tag: 'PLAYABLE AD', cta: 'Free on Google Play', again: 'Play another round', perfect: 'Perfect round!', good: 'Nice one!', try: 'Good try!', right: 'correct', tapToStart: 'Tap to play', pills: ['10 categories', '6 languages', 'Play offline', 'Kids mode'] },
  de: { tag: 'SPIELBARE WERBUNG', cta: 'Kostenlos bei Google Play', again: 'Noch eine Runde', perfect: 'Perfekte Runde!', good: 'Stark!', try: 'Guter Versuch!', right: 'richtig', tapToStart: 'Tippen zum Spielen', pills: ['10 Kategorien', '6 Sprachen', 'Offline spielbar', 'Für Kinder'] },
  es: { tag: 'ANUNCIO JUGABLE', cta: 'Gratis en Google Play', again: 'Otra ronda', perfect: '¡Ronda perfecta!', good: '¡Muy bien!', try: '¡Buen intento!', right: 'aciertos', tapToStart: 'Toca para jugar', pills: ['10 categorías', '6 idiomas', 'Sin conexión', 'Para niños'] },
  fr: { tag: 'PUB JOUABLE', cta: 'Gratuit sur Google Play', again: 'Encore une manche', perfect: 'Manche parfaite !', good: 'Bien joué !', try: 'Bel essai !', right: 'bonnes réponses', tapToStart: 'Touche pour jouer', pills: ['10 catégories', '6 langues', 'Hors ligne', 'Pour enfants'] },
  it: { tag: 'ANNUNCIO GIOCABILE', cta: 'Gratis su Google Play', again: 'Un altro round', perfect: 'Round perfetto!', good: 'Ottimo!', try: 'Bel tentativo!', right: 'giuste', tapToStart: 'Tocca per giocare', pills: ['10 categorie', '6 lingue', 'Offline', 'Per bambini'] },
  th: { tag: 'โฆษณาที่เล่นได้', cta: 'ฟรีบน Google Play', again: 'เล่นอีกรอบ', perfect: 'รอบสมบูรณ์แบบ!', good: 'เยี่ยมมาก!', try: 'พยายามได้ดี!', right: 'ข้อถูก', tapToStart: 'แตะเพื่อเล่น', pills: ['10 หมวด', '6 ภาษา', 'เล่นออฟไลน์', 'สำหรับเด็ก'] },
};

// Farben und Symbole wie in constants/categories.ts; die Klänge folgen wie im Spiel der Kategorie
// (assets/audio/manifest.ts: Bildrätsel und Kinder klingen wie Wissenschaft).
const CATS = {
  science: { emoji: '🔬', gradient: ['#0fd6b4', '#1fa36f'], accent: '#4cf5d2', sfx: 'science' },
  history: { emoji: '🏛️', gradient: ['#c98a4a', '#7a4b21'], accent: '#f2c17d', sfx: 'history' },
  geography: { emoji: '🌍', gradient: ['#2d8cff', '#0b3d91'], accent: '#7cc4ff', sfx: 'geography' },
  film: { emoji: '🎬', gradient: ['#8a3ffc', '#e0129b'], accent: '#f08dff', sfx: 'film' },
  sport: { emoji: '⚽', gradient: ['#ff8a00', '#e52e2e'], accent: '#ffc26b', sfx: 'sport' },
  gaming: { emoji: '🎮', gradient: ['#00f0ff', '#1b1f4b'], accent: '#7ff9ff', sfx: 'gaming' },
  where: { emoji: '🧭', gradient: ['#29b6a8', '#126c75'], accent: '#80edcc', sfx: 'science' },
  zoom: { emoji: '🔎', gradient: ['#e8ad57', '#a75266'], accent: '#ffdb97', sfx: 'science' },
};
const SFX_NAMES = ['correct', 'wrong', 'streak', 'warn', 'levelup', 'badge', 'tap'];

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const b64 = (file) => fs.readFileSync(file).toString('base64');
const dataUrl = (file, mime) => `data:${mime};base64,${b64(file)}`;
const fill = (s, vars) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
const sentences = (s) => s.split(/(?<!\d\.)(?<=[.!?。])\s+(?=\S)/u).map((x) => x.trim()).filter(Boolean);

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const cine = read('components/illustrations/cinematicAssets.ts');
const kids = read('components/illustrations/kidsAssets.ts');
const visual = read('components/illustrations/visualAssets.ts');
function artFile(questionId) {
  let key = questionId;
  const v = visual.match(new RegExp(`'${questionId}': (CINEMATIC|KIDS)_ASSETS\\['([^']+)'\\]`));
  if (v) key = v[2];
  const m = (cine + kids).match(new RegExp(`'${key}': require\\('\\.\\./\\.\\./assets/([^']+)'\\)`));
  if (!m) throw new Error(`no artwork for ${questionId}`);
  return path.join(ROOT, 'assets', m[1]);
}
function webp(src, width, quality, name) {
  const out = path.join(TMP, `${name}.webp`);
  ff(['-i', src, '-vf', `scale=${width}:-1`, '-c:v', 'libwebp', '-quality', String(quality), out]);
  return dataUrl(out, 'image/webp');
}

const locales = Object.fromEntries(LOCALES.map((l) => [l, JSON.parse(read(`i18n/locales/${l}.json`))]));
const banks = {};
function question(lang, id) {
  const cat = id.split('-')[0];
  banks[lang] ??= {};
  banks[lang][cat] ??= Object.fromEntries(JSON.parse(read(`data/questions/${lang}/${cat}.json`)).map((q) => [q.id, q]));
  const q = banks[lang][cat][id];
  if (!q) throw new Error(`${lang}/${id} missing`);
  return q;
}

function gameText(l) {
  const d = locales[l], g = d.game, v = d.visualRiddle;
  return {
    modes: { classic: d.modes.classic, blitz: d.modes.blitz, marathon: d.modes.marathon },
    cats: Object.fromEntries(Object.keys(CATS).map((c) => [c, d.categories[c]])),
    question: g.question, score: g.score, next: g.next, correct: g.correct, wrong: g.wrong, timeUp: g.timeUp,
    combo: g.combo, onFire: g.onFire, timeBonus: g.timeBonus, diff: g.difficulty, jokers: g.jokers,
    audience: g.audienceTitle, frozen: g.frozen, shieldSaved: g.shieldSaved,
    whereHelp: v.whereHelp, zoomHelp: v.zoomHelp, nextClue: v.nextClue, zoomOut: v.zoomOut,
    pct: v.points, nextPct: v.nextPoints, allRevealed: v.allRevealed,
    cheer: d.trainer.correctCheer, comfort: d.trainer.wrongCheer, coins: d.world.coins,
  };
}

// 18-s-Schleife aus der Spielmusik: das Ende blendet über 2 s in den Anfang über, damit die Schleife nahtlos ist.
function musicLoop(track) {
  const out = path.join(TMP, `${track}.mp3`);
  const S = 6, L = 18, X = 2;
  ff(['-i', path.join(ROOT, `assets/audio/music/${track}.m4a`), '-filter_complex',
    `[0:a]atrim=${S}:${S + L + X},asetpts=PTS-STARTPTS,aformat=channel_layouts=mono,asplit[a][b];` +
    `[a]atrim=${X}:${L + X},asetpts=PTS-STARTPTS,afade=t=out:st=${L - X}:d=${X}[body];` +
    `[b]atrim=0:${X},asetpts=PTS-STARTPTS,afade=t=in:d=${X},adelay=${(L - X) * 1000}[tail];` +
    `[body][tail]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-16.5:TP=-1.5:LRA=11[o]`,
    '-map', '[o]', '-ar', '24000', '-ac', '1', '-b:a', '40k', out]);
  return b64(out);
}

const sfxCache = {};
function sfxSet(cat) {
  if (sfxCache[cat]) return sfxCache[cat];
  const set = {};
  for (const n of SFX_NAMES) {
    const out = path.join(TMP, `${cat}_${n}.mp3`);
    ff(['-i', path.join(ROOT, `assets/audio/sfx/${cat}_${n}.wav`), '-ac', '1', '-ar', '22050', '-b:a', '48k', out]);
    set[n] = b64(out);
  }
  return (sfxCache[cat] = set);
}

ff(['-i', path.join(ROOT, 'assets/icon.png'), '-vf', 'scale=96:96', path.join(TMP, 'icon.png')]);
const icon = dataUrl(path.join(TMP, 'icon.png'), 'image/png');
const owl = webp(path.join(ROOT, 'assets/world/heroes/tawnyowl.webp'), 220, 72, 'owl');
const tpl = read('scripts/playable/game-template.html').replace(/\r\n/g, '\n');
fs.mkdirSync(OUT, { recursive: true });

for (const v of VARIANTS) {
  if (only && v.slug !== only) continue;
  const cats = {};
  const questions = v.questions.map(([id, at]) => {
    const cat = id.split('-')[0];
    cats[cat] = { emoji: CATS[cat].emoji, accent: CATS[cat].accent, gradient: CATS[cat].gradient, sfx: CATS[cat].sfx };
    const base = question('de', id);
    const t = {};
    for (const l of LOCALES) {
      const q = question(l, id);
      const answers = q.answers.slice();
      const [right] = answers.splice(q.correctIndex, 1);
      answers.splice(at, 0, right);
      let parts = sentences(q.explanation);
      const fact = (cat === 'zoom' || parts[0].length < 70) && parts[1] ? `${parts[0]} ${parts[1]}` : parts[0];
      t[l] = { q: q.question, a: answers, fact, ...(q.visual ? { clues: q.visual.clues } : {}) };
    }
    const kind = base.visual?.kind;
    const img = kind === 'zoom' ? webp(artFile(id), 1024, 70, id) : webp(artFile(id), kind === 'where' ? 760 : 640, kind === 'where' ? 64 : 62, id);
    return { id, cat, diff: base.difficulty, correct: at, img, ...(kind ? { kind, focus: base.visual.focus } : {}), t };
  });
  const sfx = {};
  for (const c of Object.values(cats)) sfx[c.sfx] ??= sfxSet(c.sfx);
  const text = {};
  for (const l of LOCALES) {
    const g = gameText(l);
    const vars = { blitz: g.modes.blitz, marathon: g.modes.marathon, daily: locales[l].modes.daily, where: g.cats.where, zoom: g.cats.zoom };
    const own = Object.fromEntries(Object.entries(v.text[l]).map(([k, s]) => [k, fill(s, vars)]));
    text[l] = { ...g, ...COMMON[l], ...own };
  }
  const data = { slug: v.slug, mode: v.mode, seconds: v.seconds, perRound: v.perRound, icon, owl, cats, sfx, text, questions };
  const html = tpl
    .replace('__DATA__', () => JSON.stringify(data).replace(/</g, '\\u003c'))
    .replace('__MUSIC__', () => musicLoop(v.music));
  const file = `quiznova-${v.slug}.html`;
  fs.writeFileSync(path.join(OUT, file), html);
  console.log(`playable/${file}  ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB  (${questions.length} Fragen × ${LOCALES.length} Sprachen, Musik ${v.music})`);
}

// Prüf-Wirt für alle Anzeigen: ?src=quiznova-blitz.html&size=360x470&lang=de
fs.writeFileSync(path.join(OUT, 'qa-host.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>QuizNova playable – QA host</title>
<style>body{margin:0;background:#222;color:#ddd;font:13px system-ui;display:flex;gap:16px;padding:16px;flex-wrap:wrap}iframe{border:0;background:#000;box-shadow:0 0 0 1px #555}pre{flex:1;min-width:260px;white-space:pre-wrap}</style>
<iframe id="ad" sandbox="allow-scripts allow-same-origin"></iframe><pre id="log"></pre>
<script>
const p=new URLSearchParams(location.search);const [w,h]=(p.get('size')||'390x780').split('x').map(Number);
const f=document.getElementById('ad');f.width=w;f.height=h;f.src=(p.get('src')||'quiznova.html')+(p.get('lang')?'?lang='+p.get('lang'):'');
window.qaLog=[];addEventListener('message',e=>{if(e.source!==f.contentWindow)return;window.qaLog.push(e.data);document.getElementById('log').textContent+=new Date().toISOString().slice(11,23)+'  '+JSON.stringify(e.data)+'\\n';});
</script>`);
fs.rmSync(TMP, { recursive: true, force: true });
