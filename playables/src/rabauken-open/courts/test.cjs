// Ohne lokales Godot-Projekt ausführbar. Prüft die tatsächlich ausgelieferten Skripte und Daten.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { courts, out } = require('./build.cjs');
const name = key => 'rabauken-open-' + key;
const html = key => fs.readFileSync(path.join(out,name(key)+'.html'),'utf8');
const api = key => {
  const page=html(key);
  const js=page.slice(page.indexOf('const V={'),page.indexOf('function mixer()'));
  return new Function(js + '\nreturn { V, startRound, handleCourt, surface, botHittable, drillShot, waterShot, openSide };')();
};

for (const v of courts) {
  test(v.key+': vollständige einzelne HTML-Datei mit Ton und WebView-Brücke', ()=>{
    const page=html(v.key);
    assert.ok(Buffer.byteLength(page)<1_000_000);
    assert.doesNotMatch(page,/fetch\(|XMLHttpRequest|sendBeacon|WebSocket\(|<script[^>]+src=|__[A-Z]+__/);
    assert.deepEqual(page.match(/https?:\/\/[^'" <)]+/g),['https://play.google.com/store/apps/details?id=de.lumenfall.app']);
    for (const msg of ['mute','pause','resume','cleared','cta','ready']) assert.ok(page.includes('wm:'+msg));
    const a=JSON.parse(page.match(/const ASSETS=(.*);/)[1]);
    assert.ok(a.music.startsWith('data:audio/mpeg;base64,'));
    for (const key of [v.effect,'hit_hard','hit_soft','cheer','bounce','smash','perfect','win','lose']) {
      assert.ok(a.sfx[key].every(x=>x.startsWith('data:audio/mpeg;base64,') && x.length>900));
    }
    assert.ok(a.img.backdrop.startsWith('data:image/webp;base64,'));
  });
  test(v.key+': Sieg mit gezielten Schlägen, Niederlage bei verpassten Bällen',()=>{
    const a=api(v.key);
    for (const aim of [true,false]) {
      const s=a.startRound(0);
      let specials=0;
      for(let i=0;i<60*60 && s.phase!==4;i++){
        s.step(1/60);
        for (const e of s.events) {
          a.handleCourt(s,e);
          if(e.type==='hit' && e.special==='express') specials++;
        }
        s.events.length=0;
        if(aim && a.botHittable(s)){
          const shot=v.balls ? a.drillShot(v.key==='kirmes'?s.lane:s.lane*3.4) : a.waterShot(a.openSide(s));
          assert.ok(s.requestSwing(0,shot.kind,shot.x,shot.y));
        }
      }
      assert.equal(s.match_winner,aim ? 0:1);
      if (v.balls) assert.equal(s.score,aim ? v.goal:0);
      if (aim && !v.balls) assert.ok(specials>0 && s.wetHits>0);
    }
  });
}

test('Aufsprung auf Wasser und Rollen, auch in der Flugbahnprognose',()=>{
  const wet=api('feuerwehr'), wood=api('saegewerk');
  const ball={x:3.3,y:-7.4,z:0.01,vx:0,vy:-10,vz:-4,age:0,g_mul:1,fr_mul:1,e_mul:1,curve:0,boost:1};
  assert.equal(wet.surface(ball,true),'');
  assert.equal(wet.surface({...ball,y:-8.5},false),'');
  assert.equal(wood.surface({...ball,x:0},false),'');
  assert.equal(wood.surface({...ball,bounced:true},false),'');
  for(const real of [true,false]){
    const b={...ball}, c={...ball};
    const s=wet.startRound(0);
    s.is_serve=false;
    s.stepBall(b,1/60,real);
    assert.equal(b.surface,'water');
    assert.ok(Math.abs(b.vy+9.2)<1e-6);
    wood.startRound(0).stepBall(c,1/60,real);
    assert.equal(c.surface,'rollers');
    assert.equal(c.vx,1.25);
    assert.ok(c.vz>b.vz);
  }
});

test('Alle aktiven Rabauken-Konfigurationen und Belohnungslisten enthalten die drei Anzeigen genau einmal',()=>{
  const dir=path.resolve(out,'../config');
  for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.json'))){
    const d=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
    const sel=d.config.selectedIds, reward=d.rewarded?.selectedIds || [];
    const includes=ids=>Number(ids.includes('rabauken-open-match-playable'));
    for(const v of courts) {
      const id=name(v.key)+'-playable';
      const matches=(d.creatives||[]).filter(c=>c.id===id);
      assert.equal(matches.length,includes(sel),file);
      for(const list of [sel,reward]) assert.equal(list.filter(item=>item===id).length,includes(list),file);
      if(!matches.length) continue;
      const c=matches[0];
      assert.equal(c.target.android,'de.lumenfall.app');
      assert.ok(c.tagline.de && c.tagline.en);
      for(const orientation of ['portrait','landscape']) {
        assert.deepEqual(c.media[orientation],{type:'playable',src:'https://patrickuhl1988.github.io/Werbung/playables/'+name(v.key)+'.html'});
      }
    }
  }
});
