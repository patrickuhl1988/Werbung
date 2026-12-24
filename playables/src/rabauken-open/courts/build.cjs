/* node playables/src/rabauken-open/courts/build.cjs
   Assets und Konstanten aus dem lokalen Spiel (RABAUKEN_GAME), keine externen Abrufe. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { GAME, TMP, A, gameData, webp, mp3, font, SFX_GAIN, gdNum } = require('../build.cjs');
const read = f => fs.readFileSync(path.resolve(__dirname, f), 'utf8');
const out = path.resolve(__dirname, '../../..');
const uri = f => 'data:audio/mpeg;base64,' + fs.readFileSync(f).toString('base64');
const courts = [
  { key: 'kirmes', title: 'Ballonblitz', player: 'timo', opp: 'juna', goal: 4, balls: 6,
    seed: 871, track: 'dorf', start: 8, duration: 16, effect: 'pop' },
  { key: 'feuerwehr', title: 'Wasserduell', player: 'juna', opp: 'kasimir', goal: 3,
    seed: 8338, track: 'dach', start: 9.14, duration: 18.28, effect: 'splash' },
  { key: 'saegewerk', title: 'Rollentreffer', player: 'brunhild', opp: 'hilde', goal: 3, balls: 5,
    seed: 615, track: 'wiese', start: 7.7, duration: 15.4, effect: 'wood' },
];

// Taktgenauer Ausschnitt mit überblendeter Naht aus dem jeweiligen Platzstück.
function loop(v) {
  const dst = path.join(TMP, v.track + '-loop.mp3');
  const filter = '[0:a]asplit=2[a][b];[a]atrim=start=0.12,asetpts=PTS-STARTPTS[body];' +
    '[b]atrim=end=0.12,asetpts=PTS-STARTPTS[head];[body][head]acrossfade=d=0.12';
  execFileSync('ffmpeg', ['-v','error','-y','-ss',String(v.start),'-t',String(v.duration + 0.12),
    '-i', A('music/' + v.track + '.ogg'), '-filter_complex',filter,'-ar','44100','-ac','2','-b:a','96k',dst]);
  return uri(dst);
}

function data() {
  const d = gameData();
  const src = read(path.join(GAME,'scripts/match/sim.gd'));
  for (const k of ['ROLLER_WIDTH','ROLLER_KICK','LINE_TOL']) d.K[k] = gdNum(src,k);
  d.K.WATER_END = d.K.SERVICE + Number(src.match(/WATER_END := SERVICE \+ ([\d.]+)/)[1]);
  return d;
}

function assets(v) {
  const img = { backdrop: webp(A('img/courts/' + v.key + '.png'), 'scale=960:-1:flags=lanczos', 81, 'court960') };
  for (const id of v.balls ? [v.player] : [v.player, v.opp]) {
    const crop = { juna:'238:238:98:0', brunhild:'212:212:113:0' }[id] || '264:264:76:0';
    img[id] = webp(A('img/chars/' + id + '.png'), 'crop=' + crop + ',scale=116:116:flags=lanczos', 88, 'portrait116');
  }
  const sfx = {};
  const sounds = ['ui_tap','toss','whoosh','perfect','win','lose','point_win','point_lose','special_ready','special_fire','net','out'];
  if (!v.balls) sounds.push('serve','hit_slice','aww');
  for (const k of sounds) sfx[k] = [mp3(k + '_1')];
  for (const k of ['bounce_hard','hit_hard','hit_soft','smash','cheer']) {
    sfx[k === 'bounce_hard' ? 'bounce' : k] = [1,2].map(n => mp3(k + '_' + n));
  }
  sfx[v.effect] = [uri(path.join(__dirname,'fx',v.effect+'.mp3'))];
  return { img, sfx, gain: SFX_GAIN, music: loop(v) };
}

function build() {
  const d = data();
  const scripts = ['../js/sim','../js/bot','../js/art','../js/view','rules','audio','scenery','hud','main'].map(n => read(n+'.js')).join('\n');
  const tpl = read('../template.html')
    .replace('__FONT__', () => font())
    .replace('__ICON__', () => webp(A('icons/juna.png'), 'scale=132:132:flags=lanczos',86,'icon132'))
    .replace('__LOGO__', () => webp(A('img/title.png'), 'scale=460:-1:flags=lanczos',84,'logo460'))
    .replace('__HERO__', () => webp(A('img/home.png'), 'crop=1254:1000:0:254,scale=520:-1:flags=lanczos',74,'hero520'))
    .replace('</head>', () => '<style>' + read('style.css') + '</style></head>');
  for (const v of courts) {
    const data = { ...d, CHARS: { [v.player]: d.CHARS[v.player], [v.opp]: d.CHARS[v.opp] }, COURTS: { [v.key]: d.COURTS[v.key] } };
    const js = 'const V=' + JSON.stringify(v) + ';\nconst DATA=' + JSON.stringify(data) +
      ';\nconst ASSETS=' + JSON.stringify(assets(v)) + ';\n' + scripts;
    const html = tpl.replace('__TITLE__', 'Rabauken Open – ' + v.title).replace('/*__SCRIPT__*/', () => js);
    const file = 'rabauken-open-' + v.key + '.html';
    if (Buffer.byteLength(html) > 1024*1024) throw Error('Zu groß: ' + file);
    fs.writeFileSync(path.join(out,file),html);
    console.log(file, Buffer.byteLength(html), 'Bytes');
  }
}
if (require.main === module) build();
module.exports = { courts, data, out };
