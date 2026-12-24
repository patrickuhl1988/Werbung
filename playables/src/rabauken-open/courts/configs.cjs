// Übernimmt die Verteilung des ersten Rabauken-Open-Sets, einschließlich rewarded.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const dir = path.resolve(__dirname, '../../../../config');
const taglines = {
  kirmes: {
    de: 'Vier goldene Ballons, sechs Bälle. Wie viele triffst du in Folge?',
    en: 'Four golden balloons, six balls. How long can you keep your streak?',
  },
  feuerwehr: {
    de: 'Wisch zum Wasserstreifen und lade Junas Eilzustellung auf!',
    en: 'Swipe for the water strip to charge Juna’s Express Delivery!',
  },
  saegewerk: {
    de: 'Ein Tipp im richtigen Moment schickt den Ball über die Rollen.',
    en: 'Time your tap to send the ball across the rollers.',
  },
};
const ids = Object.keys(taglines).map(k=>'rabauken-open-'+k+'-playable');
const check = process.argv.includes('--check');
const template = 'rabauken-open-match-playable';
const date = '2026-12-24';
const note = ' Seit 24.12.2026 drei weitere Rabauken-Open-Demos (Ballonblitz, Wasserduell, Rollentreffer, de.lumenfall.app).';
const changed=[];
const add = selected => {
  for (const id of ids) if (!selected.includes(id)) selected.push(id);
};
for (const name of fs.readdirSync(dir).filter(n=>n.endsWith('.json'))) {
  const file=path.join(dir,name);
  const raw=fs.readFileSync(file,'utf8');
  const doc=JSON.parse(raw);
  if (!doc.config.selectedIds.includes(template)) continue;
  const before=JSON.stringify(doc);
  const ref=doc.creatives.find(c=>c.id===template);
  if (!ref || ref.target.android!=='de.lumenfall.app') throw Error(name);
  add(doc.config.selectedIds);
  if (doc.rewarded?.selectedIds?.includes(template)) add(doc.rewarded.selectedIds);
  for (const [i,key] of Object.keys(taglines).entries()) {
    const id=ids[i];
    if (doc.creatives.some(c=>c.id===id)) continue;
    const c=structuredClone(ref);
    c.id=id;
    c.tagline=taglines[key];
    for (const format of ['portrait','landscape']) {
      c.media[format].src='https://patrickuhl1988.github.io/Werbung/playables/rabauken-open-'+key+'.html';
    }
    doc.creatives.push(c);
  }
  if (JSON.stringify(doc)===before) continue;
  doc.updatedAt=date;
  if (doc._hinweis && !doc._hinweis.includes(note)) doc._hinweis+=note;
  changed.push(name);
  if (!check) fs.writeFileSync(file,(JSON.stringify(doc,null,2)+'\n').replace(/\n/g,raw.includes('\r\n')?'\r\n':'\n'));
}
console.log(changed.length+' Configs'+(check?' ausstehend':' aktualisiert'),changed.join(', '));
if (check && changed.length) process.exitCode=1;
