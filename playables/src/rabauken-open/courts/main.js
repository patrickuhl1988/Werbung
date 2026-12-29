const $ = id => document.getElementById(id);
const qs = new URLSearchParams(location.search);
const de = (qs.get('lang') || navigator.language || 'en').toLowerCase().startsWith('de');
const tr = (a,b) => de ? a : b;
document.documentElement.lang = tr('de','en');
const url = 'https://play.google.com/store/apps/details?id=de.lumenfall.app';
const cv = $('cv'), snd = mixer();
g = cv.getContext('2d');
const images = {};
for (const [k,uri] of Object.entries(ASSETS.img)) {
  const img = new Image();
  img.src = uri;
  images[k] = img;
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W,H,k,dpr,sim,view,waitT,waiting,elapsed,acc,time=0,auto,idle,paused=false,run=0,cleared=false;
let pending,gesture,toast,effect,burst,flashLane,hitstop,shake,won,endT,guide,ready=false,marks,aimTime;
function resize() {
  W = Math.max(100,$('stage').clientWidth);
  H = Math.max(100,$('stage').clientHeight);
  dpr = Math.min(2,window.devicePixelRatio || 1,Math.sqrt(1400000/(W*H)));
  cv.width = Math.round(dpr*W);
  cv.height = Math.round(dpr*H);
  k = clamp(Math.min(W/390,H/565),0.72,1.42);
  Proj.fit(W,H,{ top:Math.max(H*0.242,82*k), bottom:Math.max(H*0.174,105*k) });
  gesture=null;
  if (view) { view.aim_line=pending; draw(); }
}
window.addEventListener('resize',resize);
function restart() {
  sim=startRound(run++);
  view=createView(sim);
  view.backdrop=images.backdrop;
  view.surface=drawSurface;
  if (fair) view.scenery=ferrisWheel;
  view.targets=drawTargets;
  waitT=elapsed=acc=idle=burst=hitstop=shake=endT=aimTime=0;
  paintedX=null;
  pending=gesture=toast=effect=won=null;
  marks=[];
  waiting=false;
  guide=true;
  auto=run===1 && qs.get('auto')==='1';
  $('end').classList.add('hidden');
  snd.end(false);
}

// Werbemodul, Android WebView und eigenständig geöffnete HTML-Datei.
function post(type,extra) {
  const msg={type,game:'rabauken-open',variant:V.key,...extra};
  try {
    if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); return true; }
    if (parent!==window) { parent.postMessage(msg,'*'); return true; }
  } catch {}
  return false;
}
function store() {
  if (paused || post('wm:cta',{url})) return;
  if (window.mraid?.open) window.mraid.open(url);
  else if (window.FbPlayableAd?.onCTAClick) window.FbPlayableAd.onCTAClick();
  else if (window.dapi?.openStoreUrl) window.dapi.openStoreUrl();
  else window.open(url,'_blank','noopener');
}
function volumeButton() {
  const m = snd.status().muted;
  $('sound').setAttribute('aria-pressed',String(!m));
  $('sound').setAttribute('aria-label',m ? tr('Ton an','Sound on') : tr('Ton aus','Sound off'));
  $('sound').innerHTML = '<svg viewBox="0 0 24 24"><path d="M11 4 5 9H2v6h3l6 5Z" fill="#142956"/>' +
    (m ? '<path d="m16 9 6 6m0-6-6 6"/>' : '<path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>')+'</svg>';
}
/* wm-autoplay: Ton startet in der App von selbst – sobald der Wirt wm:mute mit muted=false schickt, spätestens 0,5 s nach
   wm:ready, wenn er sich nicht meldet. Mit muted=true bleibt es still. Im Browser gilt weiter: erst nach der ersten Berührung. */
var wmTold = false;
function wmAuto() { if (window.WM_EMBED) setTimeout(function () { if (!wmTold && !paused) { snd.unlock(); } }, 500); }
function receive(ev) {
  if (ev.source && ev.source!==parent) return;
  let m=ev.data;
  if (typeof m==='string') { try { m=JSON.parse(m); } catch { return; } }
  if (m?.type==='wm:mute') { wmTold=true; snd.mute(m.muted); if (!m.muted && !paused) snd.unlock(); volumeButton(); }
  if (m?.type==='wm:pause' || m?.type==='wm:resume') {
    paused=m.type==='wm:pause';
    snd.pause(paused);
    gesture=null;
    view.aim_line=pending;
  }
}
window.addEventListener('message',receive);
document.addEventListener('message',receive);
document.addEventListener('visibilitychange',() => { gesture=null; view.aim_line=pending; });
$('sound').onclick=()=>{
  if (paused) return;
  snd.mute(!snd.status().muted);
  snd.unlock();
  snd.play('ui_tap');
  volumeButton();
};
function showEnd() {
  const title = won ? (fair ? tr('Alle Sterne!','All stars!') : mill ? tr('Volltreffer!','Bullseye!') : tr('Du gewinnst!','You win!'))
    : (duel ? tr('Kasimir gewinnt!','Kasimir wins!') : sim.score+' / '+V.goal+tr(' Treffer',' hits'));
  $('endTitle').textContent=title;
  $('endSub').textContent=won ? tr('Hol dir den Dorfpokal in Rabauken Open!','Win the Village Cup in Rabauken Open!')
    : (mill ? tr('Tippe, wenn der Ball im grünen Feld ist.','Tap when the ball is in the green zone.') :
    fair ? tr('Nur die goldenen Ballons zählen.','Only the golden balloons count.') :
    tr('Ziele aufs Wasser für Junas Eilzustellung.','Hit the water to charge Express Delivery.'));
  $('endChips').replaceChildren();
  const stats = !sim.stats.hits && won ? [tr('8 Plätze','8 courts'),tr('5 Figuren','5 characters')] :
    duel ? [sim.wetHits+tr(' Wassertreffer',' water hits'),sim.stats.hits+tr(' Schläge',' shots')]
    : [sim.score+tr(' Treffer',' hits'),tr('Beste Serie ','Best streak ')+sim.best];
  for (const text of stats) {
    const chip=document.createElement('span');
    chip.textContent=text;
    $('endChips').appendChild(chip);
  }
  $('end').classList.toggle('lost',!won);
  $('end').classList.remove('hidden');
}
function finish(success) {
  if (won!==null) return;
  won=success; endT=0.82;
  pending=gesture=null;
  waiting=false;
  snd.end(true);
  snd.play(won ? 'win':'lose');
  if (won) {
    sim.players[0].cheer=1.2;
    snd.play('cheer',0.7);
    if (!cleared) { cleared=true; post('wm:cleared',{level:1,moves:sim.stats.hits}); }
  }
}
function message(text,good=true,duration=0.82) { toast={text,good,start:time,duration}; }
function pop(x,y,duration) { effect={x,y,duration,start:time}; }
function handle(e) {
  handleCourt(sim,e);
  view.onEvent(e);
  switch(e.type) {
    case 'serve_ready': case 'feed':
      if (marks.length) aimTime=0;
      if (e.type==='feed') snd.play('toss');
      break;
    case 'toss': snd.play('toss'); break;
    case 'hit': {
      const me=e.side===0;
      const sound=e.kind==='serve' ? 'serve' : e.kind==='smash' ? 'smash' :
        e.kind==='drop' && duel ? 'hit_slice' : e.speed>17 ? 'hit_hard':'hit_soft';
      snd.play(sound,me ? 1:0.72,e.x,0.98+Math.min(e.speed,35)/520,me);
      if (me) {
        guide=false;
        if (e.special) {
          snd.play('special_fire',0.92,e.x);
          message(tr('Eilzustellung!','Express Delivery!'));
        } else if (e.q===PERFECT) snd.play('perfect',0.44,e.x);
        hitstop=e.special ? 0.095 : 0.042;
        shake=e.special ? 6 : 2;
      }
      break;
    }
    case 'bounce':
      if (e.surface==='water') {
        snd.play('splash',1.68,e.x,0.86,true);
        pop(e.x,e.y,0.45);
      } else if (e.surface==='rollers') snd.play('wood',1.58,e.x,1,true);
      else snd.play('bounce',e.first ? 0.7:0.31,e.x,fair ? 1.12:1);
      break;
    case 'armed':
      snd.play('special_ready',0.86);
      if (duel && e.side===0) message(tr('Wasser! Spezial bereit','Splash! Special ready'),true,0.75);
      break;
    case 'net': snd.play('net'); break;
    case 'whiff': snd.play('whoosh'); break;
    case 'fault': snd.play('out');message(tr('Zweiter Aufschlag','Second serve'),false);break;
    case 'point': {
      const good=e.winner===0;
      snd.play(good ? 'point_win':'point_lose',1,0,1,true);
      snd.play(good ? 'cheer':'aww',0.82);
      message(good ? tr('Punkt für Juna!','Point to Juna!') : tr('Punkt für Kasimir','Point to Kasimir'),good,1.32);
      pending=null;
      break;
    }
    case 'result': {
      marks.push(e.success);
      pending=null;
      if (fair && e.reason==='target') {
        flashLane=lanes.reduce((a,b)=>Math.abs(a-e.x)<Math.abs(b-e.x) ? a:b);
        burst=0.84;
        snd.play('pop',1.32,e.x,0.95+sim.chain*0.04,true);
      }
      if (e.success) {
        burst=0.84;flashLane=sim.lane;
        pop(e.x,e.y,0.58);
        shake=4;hitstop=0.06;
        snd.play('point_win',0.82);
        if (sim.chain>=2) snd.play('cheer',0.58);
        message(sim.chain>1 ? tr('Serie ×','Streak ×')+sim.chain : tr('Volltreffer!','Bullseye!'));
      } else {
        snd.play('point_lose',0.9);
        message(e.reason!=='target' ? tr('Zu spät!','Too late!') :
          fair ? tr('Nur Gold zählt!','Gold only!') : sim.lane*e.x<0 ? tr('Andere Seite!','Other side!') : tr('Weiter nach außen!','Aim farther out!'),false);
      }
      break;
    }
    case 'match_over': finish(e.winner===0); break;
  }
}

// Der Finger wählt die Richtung. Vor dem Kontakt darf das Ziel korrigiert werden.
function input() { idle=0; auto=false; snd.unlock(); }
function inFlight() { return sim.ball_live && sim.phase===RALLY && sim.last_hitter===1; }
function canAim() { return inFlight() || (!duel && !sim.ball_live && marks.length===0); }
function cursorX() { return pending ? pending.x : aimX(sim,aimTime); }
function shoot(shot) {
  if (!waiting || !sim.requestSwing(0,shot.kind,shot.x,shot.y)) return;
  waiting=false;pending=null;view.aim_line=null;
}
function choose(shot) {
  if (waiting) { shoot(shot); return; }
  if (canAim() || sim.phase===PRE_SERVE || sim.phase===TOSS) {
    pending=shot; view.aim_line=shot;
    snd.play('ui_tap',0.6);
  }
}
function shotAt(t) {
  const dx=t.x-t.sx,dy=t.y-t.sy;
  const swipe=Math.hypot(dx,dy)>20*k;
  const dir=swipe ? clamp(dx/Math.max(30*k,Math.abs(dy)*0.46),-1,1) : Proj.courtX(t.x,-7.5)/2.78;
  if (fair) {
    if (swipe) return drillShot(lanes[clamp(Math.round(dir)+1,0,2)]);
    // Jeweils die Mitte des sichtbaren Ballons treffen, auch in flachen Querformaten.
    const delta=lane=>Math.abs(balloonPos(lane)[0]-t.x);
    return drillShot(lanes.reduce((a,b)=>delta(a)<=delta(b)?a:b));
  }
  if (!swipe) return waterShot(Math.abs(dir)<0.3 ? openSide(sim) : Math.sign(dir));
  if (dy>35*k) return {kind:'lob',x:dir*2.7,y:-9.75};
  const len=Math.hypot(dx,dy)/k;
  if (len<49) return {kind:'drop',x:dir*2.9,y:-2.75};
  return {kind:len>210 ? 'topspin':'drive',x:dir*3.1,y:len>210 ? -10.25:-7.48};
}
cv.addEventListener('pointerdown',e=>{
  if (paused || won!==null || gesture || !e.isPrimary || e.button!==0) return;
  e.preventDefault();input();
  if (mill) {
    if (canAim() && !pending) {
      // Exakt den zuletzt gezeigten Zeiger werten, auch bei verspätetem Touch-Event.
      const x=paintedX ?? cursorX();
      choose(drillShot(sim.lane*x>=2.75 ? sim.lane*Math.max(Math.abs(x),2.86) : x));
    }
    return;
  }
  cv.setPointerCapture(e.pointerId);
  const rect=cv.getBoundingClientRect();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  gesture={sx:x,sy:y,x,y,id:e.pointerId};
});
function move(e) {
  if (!gesture || gesture.id!==e.pointerId) return false;
  const rect=cv.getBoundingClientRect();
  gesture.x=e.clientX-rect.left;gesture.y=e.clientY-rect.top;
  if (canAim()) view.aim_line=shotAt(gesture);
  return true;
}
cv.addEventListener('pointermove',move);
cv.addEventListener('pointerup',e=>{
  if (!move(e)) return;
  const shot=shotAt(gesture);
  gesture=null;view.aim_line=null;
  if (!paused && won===null) choose(shot);
});
cv.addEventListener('pointercancel',e=>{
  if (gesture && gesture.id===e.pointerId) { gesture=null;view.aim_line=pending; }
});
cv.addEventListener('contextmenu',e=>e.preventDefault());

function tick(dt) {
  time+=dt;elapsed+=dt;idle+=dt;
  burst=Math.max(0,burst-dt);
  shake=Math.max(0,shake-32*dt);
  if (toast && time-toast.start>=toast.duration) toast=null;
  if (won!==null) {
    if (endT>0 && (endT-=dt)<=0) showEnd();
    return;
  }
  if (hitstop>0) {hitstop-=dt;return;}
  if (mill && canAim() && !pending) aimTime+=dt;
  if (!gesture && idle>(guide ? 4.5:6.5)) auto=true;
  if (waiting) {
    waitT+=dt;
    if (pending) shoot(pending);
    else if (auto && waitT>0.54) {
      if (mill) {
        if (sim.lane*cursorX()>3.24) shoot(drillShot(cursorX()));
      } else shoot(fair ? drillShot(sim.lane) : waterShot(openSide(sim)));
    } else if (!guide && !gesture && !auto && waitT>limit()) {
      // Bei verpasstem Timing läuft der Ball tatsächlich durch.
      waiting=false;guide=false;sim.skipped=sim.hit_serial;
      snd.play('whoosh');
    }
    return;
  }
  acc+=dt;
  while (acc>=STEP) {
    acc-=STEP;
    sim.step(STEP); view.tick(STEP);
    while (sim.events.length) handle(sim.events.shift());
    if (botHittable(sim) && sim.skipped!==sim.hit_serial) {
      waiting=true;waitT=0;acc=0;
      if (pending) shoot(pending);
      break;
    }
    if (hitstop>0 || won!==null) {acc=0;break;}
  }
}
function limit() { return mill ? 3.25 : fair ? 2.45 : 1.7; }
function draw() {
  g.setTransform(dpr,0,0,dpr,0,0);
  g.save();
  if (!reduce && shake>0) {
    g.translate(W/2,H/2); g.scale(1+shake*0.004,1+shake*0.004);
    g.translate(-W/2+shake*Math.sin(time*142)*0.48,-H/2);
  }
  view.draw();
  sideline();
  drawImpact();
  g.restore();
  drawHud();
}
let last, paintedX=null, lastPaint=-Infinity;
function frame(now) {
  const dt=last ? clamp((now-last)/1000,0,0.067) : 0;
  last=now;
  if (!paused && !document.hidden) {
    tick(dt);
    const interval=waiting && !gesture && !mill ? 1000/30 : 1000/60;
    if (!ready || (endT>=0 && now-lastPaint>=interval-1)) {
      lastPaint=now;
      draw();
    }
    if (!ready && images.backdrop.complete) {ready=true;post('wm:ready');wmAuto();}
  }
  requestAnimationFrame(frame);
}

$('footAd').textContent=tr('Spielbare Anzeige','Playable ad');
for (const b of document.querySelectorAll('[data-cta]')) {
  b.textContent=tr('Jetzt spielen','Play now');b.onclick=store;
}
$('replay').textContent=tr('Nochmal','Play again');
$('replay').onclick=()=>{ if (!paused) {input();restart();snd.play('ui_tap');} };
volumeButton();
resize();
restart();
if (qs.get('end')==='1') {won=true;endT=-1;showEnd();}
window.__ro={state:()=>({
  variant:V.key,paused,auto,cleared,waiting,waitT,done:won!==null,won,endShown:!$('end').classList.contains('hidden'),
  points:sim.points.slice(),hits:sim.stats.hits,score:sim.score,attempts:marks.length,wetHits:sim.wetHits,
  target:fair ? balloonPos(sim.lane):mill ? Proj.ground(sim.lane*3.4,-8.85):Proj.ground(openSide(sim)*2.9,-7.5),
  lane:sim.lane,aim:cursorX(),audio:snd.status(),elapsed
})};
requestAnimationFrame(frame);
