function box(x,y,w,h,r,fill,edge,shadow=0) {
  g.save();
  if (shadow) {g.fillStyle=C.navy;rrect(x,y+shadow,w,h,r);g.fill();}
  rrect(x,y,w,h,r);g.fillStyle=fill;g.fill();
  if(edge) {g.strokeStyle=edge;g.lineWidth=2.3*k;g.stroke();}
  g.restore();
}
function label(text,x,y,size,color,maxWidth,align='center') {
  g.font='900 '+size+'px RO, "Trebuchet MS", sans-serif';
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;
  g.fillText(text,x,y+size*0.045,maxWidth);
}
function face(id,x,y,r) {
  const img=images[id];
  dCircle(x,y,r+2*k,C.navy);
  dCircle(x,y,r,'#ffecaa');
  if (img.naturalWidth) {
    g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.clip();
    g.drawImage(img,x-r,y-r,r*2,r*2);g.restore();
  }
}
function scoreboard() {
  const l=11*k,t=11*k, width=Math.min(W-l-65, (duel ? 263:251)*k), h=58*k;
  box(l,t,width,h,19*k,'#fffaf2',C.navy,3*k);
  if (duel) {
    face(V.player,l+26*k,t+29*k,20*k);
    face(V.opp,l+width-26*k,t+29*k,20*k);
    const mid=l+width/2;
    label(tr('WASSERDUELL','WATER RALLY'),mid,t+14*k,12.5*k,accent,width-96*k);
    const tennis=['0','15','30','40','✓'];
    const score=sim.points.map(p=>tennis[p]);
    for (const i of [0,1]) {
      const px=mid+(i ? 1:-1)*30*k;
      box(px-22*k,t+25*k,44*k,26*k,9*k,i ? '#ffd9c9':'#ccedff');
      label(score[i],px,t+38*k,21*k,C.navy,39*k);
    }
    label('–',mid,t+38*k,20*k,C.navy,15*k);
    return;
  }
  face(V.player,l+28*k,t+29*k,21*k);
  const x = l+56*k;
  label(fair ? tr('Ballonblitz','Balloon Blitz') : tr('Rollentreffer','Roller Rush'),x,t+18*k,18*k,C.navy,width-121*k,'left');
  const end=l+width-33*k;
  box(end-25*k,t+8*k,50*k,42*k,13*k,fair ? '#ffeb9d':'#b8f5d5');
  label(sim.score+' / '+V.goal,end,t+29*k,17*k,C.navy,45*k);
  const gap = Math.min(20*k,(width-119*k)/V.balls);
  for (let i=0;i<V.balls;i++) {
    const cx=x+(i+0.42)*gap,cy=t+40*k;
    if (marks[i]) star(cx,cy,gap*0.49,C.gold,C.navy);
    else if (marks[i]===false) {
      for (const d of [-1,1]) dLine(cx-4*k,cy+d*4*k,cx+4*k,cy-d*4*k,'#db4352',3*k,'round');
    } else {
      dCircle(cx,cy,7.3*k,C.navy);dCircle(cx,cy,5.6*k,i===marks.length ? BALL_COL:'#d7dfef');
      dArc(cx-7*k,cy,5.3*k,-0.85,0.85,'white',1.45*k);
    }
  }
}

function hand(x,y,s,turn=0) {
  g.save();g.translate(x,y);g.rotate(turn-0.31);g.scale(s,s);
  const parts=[[-6,0,12,35,6],[5,15,12,19,6],[16,18,11,18,5],[26,22,10,16,5],[-16,22,12,20,6],[-8,24,44,28,12]];
  g.lineJoin='round';g.lineWidth=4.5;g.strokeStyle=INK;g.fillStyle='#fffef6';
  for(const p of parts){rrect(...p);g.stroke();}
  for(const p of parts){rrect(...p);g.fill();}
  box(-4,46,33,10,4,C.gold,INK);
  g.restore();
}
function coaching() {
  if (!waiting || (!guide && !auto)) return;
  const phase = (waitT%1.35)/1.35;
  if (duel) {
    const dir=openSide(sim);
    const a=Proj.ground(sim.players[0].x,sim.players[0].y-0.6),b=Proj.ground(dir*2.9,-7.45);
    const r=16*k;
    dRing(...b,r,r*0.55,C.navy,6*k);dRing(...b,r,r*0.55,C.gold,3*k);
    g.save();
    g.setLineDash([6*k,9*k]);
    dLine(...a,...b,'#ffffffcd',3.6*k,'round');g.restore();
    const [x,y]=vLerp(a,b,0.24+smoothstep(0.06,0.86,phase)*0.7);
    hand(x,y,k*0.88,dir*0.19);
  } else {
    const [x,y]=fair ? balloonPos(sim.lane) : [W/2,H-91*k];
    const down = fair ? Math.sin(phase*Math.PI) : (cursorX()*sim.lane>2.75 ? 1:0);
    if (fair) {
      hand(x+7*k,y+(24-17*down)*k,0.87*k);
    } else if (down) {
      const pos=Proj.ground(sim.lane*3.4,-8.85);
      hand(pos[0],pos[1]+4*k,k*0.78);
    }
  }
}
function hint() {
  let text;
  if (fair) text=tr('Tippe auf den goldenen Ballon!','Tap the golden balloon!');
  if (duel) text=sim.players[0].armed ? tr('Eilzustellung! Jetzt wischen!','Express Delivery! Swipe now!') :
    tr('Wisch zum blauen Streifen!','Swipe to the blue strip!');
  if (mill) text=tr('Tippe, wenn der Ball Grün trifft!','Tap when the ball hits green!');
  const w=Math.min(W-24*k,328*k), x=(W-w)/2;
  const h=(mill ? 63:44)*k, y=H-h-Math.max(27,25*k);
  box(x,y,w,h,18*k,C.navy,'#ffffff',3*k);
  if (pending) text=tr('Ziel gewählt!','Target locked!');
  else if (mill && canAim() && cursorX()*sim.lane>=2.75) text=tr('Jetzt tippen!','Tap now!');
  else if (fair && !canAim()) text=tr('Nächster Ball …','Next ball …');
  label(text,W/2,y+21*k,17.5*k,pending ? C.aqua:'#ffffff',w-26*k);
  if (mill) {
    const half=(w-39*k)/2, cy=y+46*k, middle=W/2, sign=sim.lane;
    dLine(middle-half,cy,middle+half,cy,'#7084b5',10*k,'round');
    dLine(middle+half*sign*2.75/4.1,cy,middle+half*sign,cy,'#40ec97',11*k,'round');
    if (canAim()) {
      paintedX=cursorX();
      const cx=middle+paintedX*half/4.1;
      dCircle(cx,cy,10*k,C.navy);
      dCircle(cx,cy,8*k,'#ffec47');
      dArc(cx-11*k,cy,8*k,-0.83,0.83,'white',2*k);
    }
  }
  if (waiting && !guide && !auto) {
    const half=(w-39*k)/2;
    dLine(W/2-half,y+2*k,W/2+half*(1-2*clamp(waitT/limit(),0,1)),y+2*k,C.gold,4*k,'round');
  }
}
function drawHud() {
  scoreboard();
  if (won===null) {
    if (waiting) {
      const b=sim.ball,p=Proj.point(b.x,b.y,b.z),r=15*k*(1+0.09*Math.sin(time*8));
      dRing(...p,r,r,'#fffddf',2.4*k);
    }
    coaching();
    hint();
  }
  if (toast) {
    const age=time-toast.start, a=clamp((toast.duration-age)/0.17,0,1);
    const w=Math.min(W-24,Math.max(145,toast.text.length*11+34)*k);
    const y=Proj.ground(0,2.1)[1]-17*k;
    g.save();g.globalAlpha=a;
    box(W/2-w/2,y,w,36*k,16*k,toast.good ? '#ffdc50':'#ffd5c1',C.navy,3*k);
    label(toast.text,W/2,y+18*k,18*k,C.navy,w-18*k);
    g.restore();
  }
}
