/* node playables/src/ludo-pop/browser-test.cjs [--dir playables] [--out Pruefung/Nachher] [--quick]
 * Benötigt Playwright und Chrome. Alle Dokumente kommen aus dem Speicher, externe Anfragen
 * werden blockiert. Der Test-Wirt fängt auch den Store-Knopf ab. --quick prüft nur Deutsch.
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { chromium } = require('playwright');
const { values } = parseArgs({options: {
  dir: {type:'string', default:path.resolve(__dirname, '../..')},
  out: {type:'string', default:'Pruefung/Nachher'}, quick: {type:'boolean'}
}});
const modes = {klassisch:'classic', turbo:'turbo', jahrmarkt:'fair'};
const langs = values.quick ? ['de'] : ['de','en','es','fr','it','nl','pt'];
const sizes = [[390,844],[360,640],[320,480],[844,390]];
const origin = 'https://ludo.test';
const store = 'https://play.google.com/store/apps/details?id=com.patrickuhl.poporder';
const state = f => f.evaluate(() => window.__lp.state());
const settle = f => f.evaluate(async () => {
  await document.fonts.ready;
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
});

// Prüft sichtbare Inhalte, ohne die Layoutberechnung der Anzeige zu übernehmen.
function geometry({lang, chrome, end, dice}) {
  const issues = [], $ = s => document.querySelector(s), box = el => el.getBoundingClientRect();
  const visible = el => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const name = el => el.id || el.className || el.tagName;
  if(document.documentElement.lang !== lang) issues.push('Sprache');
  if(!!visible($('.footer')) !== chrome) issues.push('Install-Leiste');
  if(document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth)
    issues.push('Seite scrollt');
  const required = end ? ['#endTitle','#endCta','#endAgain'] : ['#board','#modeTitle','#status','#soundBtn','#restartBtn','.die'];
  for(const s of required) if(!visible($(s))) issues.push('Fehlt: '+s);
  if(document.querySelectorAll('.die').length !== dice) issues.push('Würfelzahl');
  const items = end ? '#end button,#end h2,#end p,.card,#endStats,#endHero,#end .logo' :
    '#app button,#board,#logo,#modeTitle,#modeSub,#status,.wm-brand,.footer small,#hand.on';
  const rects = [];
  for(const el of document.querySelectorAll(items)) {
    if(!visible(el)) continue;
    const r = box(el), label = name(el);
    if(r.left < -1 || r.top < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1)
      issues.push(label+' außerhalb');
    if(el.matches('button') && Math.min(el.offsetWidth,el.offsetHeight) < 44)
      issues.push(label+' Tippfläche '+el.offsetWidth+'×'+el.offsetHeight);
    // Beim Kippen überragen die Würfelecken die Tasten. Die Strahlen hinter der
    // jubelnden Figur überragen den Bildrahmen. Beide Motive haben Platz im Spiel.
    if(el.matches('.die,#endHero')) {
      const art=box(el.querySelector('img')), region=box(el.closest('#tray,.card'));
      if(art.left<region.left-1 || art.right>region.right+1 || art.top<region.top-1 || art.bottom>region.bottom+1)
        issues.push(label+' Bild außerhalb der Schale oder Karte');
    } else if(el.clientWidth && el.clientHeight && (el.scrollWidth > el.clientWidth+1 || el.scrollHeight > el.clientHeight+1))
      issues.push(label+' Überlauf '+el.scrollWidth+'×'+el.scrollHeight+' in '+el.clientWidth+'×'+el.clientHeight);
    if(el.matches('#board,#logo,#modeTitle,#modeSub,#status,.wm-brand,button,#endTitle,#endStats')) rects.push([label,r]);
  }
  rects.forEach(([a,r],i) => {
    for(const [b,s] of rects.slice(i+1)) {
      const dx = Math.min(r.right,s.right)-Math.max(r.left,s.left);
      const dy = Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);
      if(dx>2 && dy>2) issues.push(a+' überlappt '+b+' ('+Math.round(dx)+'×'+Math.round(dy)+')');
    }
  });
  return issues;
}

async function check(browser, mode) {
  const file = 'ludo-pop-'+mode+'.html', src = fs.readFileSync(path.join(values.dir,file));
  assert(src.length <= 900000, file+' über 900 KB');
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
    locale:'de-DE',serviceWorkers:'block'});
  const issues = new Set();
  let where = mode, matches = 0, wins = 0, taps = 0;
  const problem = msg => issues.add(where+' '+msg);
  page.on('console',m => {if(m.type()==='error') problem(m.text().slice(0,250));});
  page.on('pageerror',e => problem(e.message));
  page.on('popup',() => problem('Neues Fenster'));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    const send = body => route.fulfill({contentType:'text/html; charset=utf-8',body});
    if(u.origin===origin && u.pathname==='/'+file) return send(src);
    if(u.origin===origin && u.pathname==='/host') return send(
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+
      '<style>body{margin:0}iframe{display:block;width:100vw;height:100vh;border:0}</style>'+
      '<script>window.msgs=[];addEventListener("message",e=>msgs.push(e.data))</script>'+
      '<iframe allow="autoplay" src="/'+file+u.search+'"></iframe>');
    problem('Netzabruf '+u.href.slice(0,160));
    return route.abort();
  });
  async function layout(f, size, lang, chrome, shot, end=false) {
    const [width,height] = size;
    where = [mode,size.join('x'),lang,chrome?'voll':'App',end?'Ende':'Start'].join(' ');
    await page.setViewportSize({width,height});
    await settle(f);
    const errs = await f.evaluate(geometry,{lang,chrome,end,dice:mode==='turbo'?2:1});
    errs.forEach(problem);
    if(shot) await page.screenshot({path:path.join(values.out,[mode,size.join('x'),shot].join('-')+'.png')});
  }
  const host = data => page.evaluate(m => document.querySelector('iframe').contentWindow.postMessage(m,'*'),data);
  const events = type => page.evaluate(t => window.msgs.filter(m=>m.type===t),type);
  const tap = async el => {
    const b = await el.boundingBox();
    assert(b,'Unsichtbarer Knopf');
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
  };
  try {
    for(const lang of langs) for(const chrome of [false,true]) {
      where = mode+' '+lang+' chrome='+Number(chrome);
      await page.goto(origin+'/'+file+'?lang='+lang+'&muted=1&chrome='+Number(chrome));
      await page.waitForFunction(()=>window.__lp?.state().waiting==='roll');
      assert.equal((await state(page)).muted,true,'muted=1');
      await page.evaluate(()=>window.postMessage({type:'wm:pause'},'*'));
      for(const size of sizes) await layout(page,size,lang,chrome,lang==='de'&&chrome?'standalone':null);
    }
    console.log(mode,langs.length*2*sizes.length,'Layoutprüfungen');
    // Mindestens eine Partie in jeder Größe. Für die Vergleichsbilder dieselbe siegreiche
    // Endkarte in allen vier Ansichten zeigen, unabhängig von zufälligen Würfen.
    while(matches<sizes.length || (!wins && matches<16)) {
      const i = matches++, size = sizes[i%sizes.length], [width,height] = size;
      where = mode+' Partie '+matches+' '+size.join('x');
      await page.setViewportSize({width,height});
      await page.goto(origin+'/host?lang=de'+(i ? '&chrome=0':''));
      const f = page.frames()[1];
      await f.waitForFunction(()=>window.__lp?.state().waiting==='roll');
      const ready = await events('wm:ready');
      assert.equal(ready.length,1); assert.equal(ready[0].mode,modes[mode]); assert.equal(ready[0].game,'ludo-pop');
      if(i<sizes.length) {
        await f.waitForSelector('#hand.on',{timeout:3500});
        await layout(f,size,'de',false,'start');
      }
      await host({type:'wm:mute',muted:true});
      await f.waitForFunction(()=>window.__lp.state().muted);
      if(!i) {
        await host({type:'wm:pause'});
        await settle(f);
        const paused = (await state(f)).clock;
        await page.waitForTimeout(170);
        assert.equal((await state(f)).clock,paused,'Pause');
        await host({type:'wm:resume'});
        await f.waitForFunction(t=>window.__lp.state().clock>t,paused);
        await host({type:'wm:mute',muted:false});
        await f.waitForFunction(()=>!window.__lp.state().muted);
        await tap(f.locator('#soundBtn'));
        await f.waitForFunction(()=>window.__lp.state().muted);
        await tap(f.locator('#restartBtn'));
        await f.waitForFunction(()=>window.__lp.state().waiting==='roll');
        await page.waitForTimeout(1600);
        assert.equal(await f.locator('#hand.on').count(),0,'Hand nach Neustart');
      }
      if(i===1) { // Echter Leerlauf ohne QA-Hilfe
        await f.waitForFunction(()=>window.__lp.state().waiting!=='roll',{},{timeout:13000});
      } else {
        await tap(f.locator('.die').first());
        await f.waitForFunction(()=>window.__lp.state().waiting!=='roll',{},{timeout:1500});
        assert.equal(await f.locator('#hand.on').count(),0,'Hand nach erstem Wurf');
        await f.waitForFunction(()=>{const s=window.__lp.state();return s.plies>0 || s.targets?.length;});
        const s = await state(f);
        if(s.targets?.length) {
          const [x,y] = s.targets[0], b = await f.locator('#board').boundingBox();
          await page.touchscreen.tap(b.x+x,b.y+y);
          await f.waitForFunction(n=>window.__lp.state().plies>n,s.plies,{timeout:2000});
          taps++;
        }
      }
      await f.evaluate(()=>{window.__lpSpeed=90; window.__lpAuto='hint';});
      await f.waitForSelector('#end.on',{timeout:90000});
      await page.waitForTimeout(620);
      const result = await state(f), cleared = await events('wm:cleared');
      assert(result.plies>0 && [0,1].includes(result.winner));
      assert.equal(cleared.length,Number(result.winner===0));
      await layout(f,size,'de',false,null,true);
      if(result.winner===0) {
        assert.equal(cleared[0].moves,result.plies); assert.equal(cleared[0].level,1);
        assert.equal(cleared[0].mode,modes[mode]); assert.equal(cleared[0].game,'ludo-pop');
        if(++wins===1) for(const sz of sizes) await layout(f,sz,'de',false,'ende',true);
      }
      await tap(f.locator('#endCta'));
      await page.waitForFunction(()=>window.msgs.some(m=>m.type==='wm:cta'),null,{timeout:2500});
      assert.deepEqual((await events('wm:cta')).map(m=>m.url),[store]);
      await f.evaluate(()=>{window.__lpSpeed=1;window.__lpAuto=null;});
      await tap(f.locator('#endAgain'));
      await f.waitForFunction(()=>window.__lp.state().waiting==='roll');
      assert.equal((await state(f)).plies,0,'Neue Partie');
      assert.equal(await f.locator('#end.on').count(),0);
    }
    assert(wins>0,'Kein Sieg nach 16 Partien');
    console.log(mode,src.length,'Bytes,',matches,'Partien,',wins,'Siege,',taps,'Figurentipps');
  } catch(e) {problem(e.stack);}
  finally {await page.close();}
  return [...issues];
}

(async()=>{
  fs.mkdirSync(values.out,{recursive:true});
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    console.log('Chrome',browser.version());
    const all = await Promise.all(Object.keys(modes).map(mode=>check(browser,mode)));
    const issues = all.flat();
    if(issues.length) throw Error(issues.length+' Probleme\n'+issues.join('\n'));
    console.log('Alle Browserprüfungen bestanden. Bilder in',path.resolve(values.out));
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
