// Alle Spielfeldmarken verwenden die gleiche Projektion wie Ball, Netz und Spieler.
const C = { navy:'#142653', gold:'#ffdb44', orange:'#ff9243', sky:'#55dcff', aqua:'#4ef2c0', pink:'#ff467d' };
const accent = fair ? '#9a56ee' : mill ? '#c1582b' : '#1269df';
function star(x,y,r,fill,edge) {
  const pts = [];
  for (let i=0;i<10;i++) {
    const a = i * Math.PI / 5 - Math.PI / 2, l = r * (i % 2 ? 0.53 : 1);
    pts.push([x + Math.cos(a)*l, y + Math.sin(a)*l]);
  }
  dPoly(pts, fill);
  if (edge) dPolyline(pts, edge, r*0.115, true);
}

function ferrisWheel(hz, bw) {
  const r = Math.min(hz*0.325, bw*0.121);
  if (r < 16) return;
  const x = W/2 + Math.min(W*0.16, bw*0.112), y = hz - r*1.22;
  g.save();
  g.translate(x,y);
  g.scale(r/100,r/100);
  for (const dir of [-1,1]) {
    dLine(0,0,dir*47,122,INK,10);
    dLine(0,0,dir*47,122,'#32d5cd',5);
  }
  for (const k of [83,98]) {
    dRing(0,0,k,k,INK,7);
    dRing(0,0,k,k,'#ffb355',3.3);
  }
  const cars = ['#fa596d','#fabe32','#40e7cf','#a077ff'];
  for (let i=0;i<12;i++) {
    const a = i*Math.PI/6 + time*0.21, dx = Math.cos(a), dy = Math.sin(a);
    dLine(0,0,dx*97,dy*97,INK,3);
    dCircle(dx*83,dy*83,4.2,'#fff6b8');
    const cx=dx*98, cy=dy*98;
    dLine(cx,cy,cx,cy+10,INK,5);
    dRect(cx-10,cy+5,20,15,'#fff5b9');
    dRing(cx,cy+15,12,12,INK,3);
    g.fillStyle=cars[i%4];rrect(cx-13,cy+12,26,17,7);g.fill();
    g.strokeStyle=INK;g.lineWidth=2.8;g.stroke();
    dLine(cx-12,cy+5,cx+12,cy+5,INK,8,'round');
    dLine(cx-12,cy+5,cx+12,cy+5,cars[i%4],4,'round');
  }
  dCircle(0,0,17,INK);dCircle(0,0,13,C.gold);star(0,0,9,'#ff6757');
  g.restore();
}

function drawSurface(quad) {
  const hw = DATA.K.HALF_W, hl = DATA.K.HALF_L;
  const ground = Proj.ground, k = Proj.k;
  const stripe = (x1,y1,x2,y2,c,w) => dLine(...ground(x1,y1),...ground(x2,y2),c,w*k,'round');
  if (fair) {
    for (let i=1;i<8;i++) {
      const y = hl*(i/4-1);
      stripe(-hw,y,hw,y,'#683797',5);stripe(-hw,y+0.12,hw,y+0.12,'#c396f8',2.4);
    }
    for (const side of [-1,1]) {
      const x = (hw+0.14)*side, y = (hl+0.21)*side;
      stripe(x,-hl,x,hl,'#603795',13);stripe(x,-hl,x,hl,'#e48cff',8);
      stripe(-hw-0.18,y,hw+0.18,y,'#603795',14);stripe(-hw-0.18,y,hw+0.18,y,'#db6def',10);
      for (let i=0;i<9;i++) {
        const pos = ground((i-4)*0.97,y);
        dCircle(...pos,4.5*k,'#7d4484');dCircle(...pos,3.3*k,(i+Math.floor(time*2))%2 ? '#fff8c0' : '#ffba44');
      }
    }
  } else if (duel) {
    for (const side of [-1,1]) {
      const a = side * DATA.K.SERVICE, b = side * DATA.K.WATER_END;
      quad(-hw,a,hw,b,'#1178c7');
      quad(-hw,a+side*0.08,hw,b-side*0.1,'#29bbed');
      stripe(-hw,b-side*0.16,hw,b-side*0.16,'#a9faff',2.8);
      for (let j=0;j<3;j++) {
        const pts=[];
        for (let i=0;i<=70;i++) {
          const x = hw*(i/35-1);
          pts.push(ground(x,a+side*(0.5+j*0.51+0.105*Math.sin(x*6+time*3+j*2))));
        }
        dPolyline(pts,'#cbf9ffac',Math.max(1,1.8*k));
      }
      for (let i=0;i<6;i++) for (const sx of [-1,1]) {
        quad(sx*(hw+0.08),a+side*i/3,sx*(hw+0.3),a+side*(i+1)/3,i%2 ? '#ffffff' : '#ed4249');
      }
    }
  } else {
    for (let i=0;i<20;i++) {
      const x = hw*(i/10-1), end = x+hw/10;
      quad(x,-hl,end,hl,'rgba(255,244,171,'+(i%4)*0.065+')');
      stripe(x,-hl,x,hl,'#9844105c',1.8);
      for (let y=-hl+1+(i*5)%7;y<hl;y+=7) {
        stripe(x,y,end,y,'#9b480859',1.5);
        stripe(x+0.1,y-0.2,x+0.1,Math.max(-hl,y-2.2),'#fff4bf72',1.5);
      }
    }
    const edge = hw-DATA.K.ROLLER_WIDTH;
    for (const sx of [-1,1]) for (const sy of [-1,1]) {
      const active = sy===-1 && sx===sim.lane;
      const turn = flashLane === sx && burst > 0;
      const x = edge*sx, y = sy*DATA.K.SERVICE;
      quad(x,y,hw*sx,sy*hl,active ? '#154657' : '#664f42');
      for (let i=0;i<5;i++) {
        const dx = x+sx*(0.07+i*0.245);
        quad(dx,y,dx+sx*0.198,sy*hl,active ? '#20bf9b' : '#a99380');
        const lx = dx+sx*(0.065+(turn ? Math.sin(burst*34)*0.06 : 0));
        stripe(lx,y,lx,sy*hl,active ? '#8bffe3' : '#fbe8c7',1.5);
      }
      for (let i=0;i<3;i++) {
        const my = sy*(7.35+i*1.8);
        const pts = [[-0.33,-0.56],[0.26,0],[-0.33,0.56]].map(p=>ground(x+sx*(0.72+p[0]),my+p[1]));
        dPolyline(pts,C.navy,9*k);
        dPolyline(pts,active ? '#d9ff4f' : '#fff1b1',4*k);
      }
      if (active) {
        const pts=[[x,y],[hw*sx,y],[hw*sx,sy*hl],[x,sy*hl]].map(p=>ground(...p));
        dPolyline(pts,'#f3ff7e',k*(3+1.6*Math.sin(time*8)),true);
      }
    }
  }
}

function balloonPos(x) {
  const p = Proj.ground(x,-7.6);
  return [p[0],p[1]-Proj.scaleAt(-7.6)*0.91+Math.sin(time*3+x)*2];
}
function drawTargets() {
  const k = Proj.k;
  if (fair) {
    for (const x of lanes) {
      const right = x === sim.lane, r = (right ? 29 : 23)*k;
      const [cx,cy] = balloonPos(x);
      const base = Proj.ground(x,-7.6);
      if (burst>0 && flashLane===x) continue;
      dEllipse(...base,r*0.86,r*0.26,'#32175655');
      if (right) {
        const pulse = r*(1.34+0.08*Math.sin(time*6));
        dRing(cx,cy,pulse,pulse,'#fff997ce',2.8*k);
        for (let j=0;j<4;j++) {
          const a=time*1.6+j*Math.PI/2;
          star(cx+pulse*Math.cos(a),cy+pulse*Math.sin(a),6*k,'#fffde5');
        }
      }
      const color = right ? '#ffda2e' : (x>0 ? '#3dceff' : '#ff6799');
      dLine(cx,cy+r*0.8,base[0],base[1]+r*0.33,INK,2*k);
      dPoly([[cx,cy+r*0.85],[cx-r*0.22,cy+r*1.24],[cx+r*0.2,cy+r*1.24]],INK);
      dEllipse(cx,cy,r+2.7*k,r*1.09+2.7*k,INK);
      dEllipse(cx,cy,r,r*1.09,darken(color,0.22));
      dEllipse(cx-r*0.05,cy-r*0.13,r*0.93,r*0.94,color);
      dEllipse(cx-r*0.37,cy-r*0.58,r*0.22,r*0.135,'#ffffffcd');
      if (right) star(cx,cy+r*0.05,r*0.63,'#fffdee','#bc6105');
    }
  } else if (mill) {
    const [cx,cy]=Proj.ground(sim.lane*3.4,-11.9);
    const r=23*k;
    if (burst>0 && flashLane===sim.lane) return;
    dCircle(cx,cy-r,r+3*k,INK);
    for(let i=0;i<5;i++)dCircle(cx,cy-r,r*(1-i*0.2),i%2 ? '#fffbdd':'#f55231');
    if (canAim()) {
      const x = cursorX();
      const p=Proj.ground(x,-8.85);
      const lit = x*sim.lane>2.75;
      dEllipse(...p,22*k,10*k,C.navy);
      dEllipse(...p,18*k,7*k,lit ? '#b5ff5a' : 'white');
      dCircle(p[0],p[1]-15*k,12*k,INK);
      dCircle(p[0],p[1]-15*k,9*k,lit ? C.aqua : C.gold);
    }
  }
}

function drawImpact() {
  if (!effect) return;
  const u = (time-effect.start)/effect.duration;
  if (u>1) { effect=null; return; }
  const [x,y]=Proj.ground(effect.x,effect.y);
  const k=Proj.scaleAt(effect.y);
  g.save();
  g.globalAlpha = 1-u*u;
  for(let i=0;i<16;i++){
    const dx = Math.sin(i*9.3)*(1.3+(i%4)*0.45)*u;
    const dy = -Math.sin(Math.PI*u)*(0.65+(i%5)*0.45)+u*0.5;
    const px=x+k*dx, py=y+k*(dy-(fair ? 0.9 : 0));
    if(duel) {
      dCircle(px,py,k*(1-u)*0.13,'#1479bf');dCircle(px,py,k*(1-u)*0.105,'#cbffff');
    } else if (i%2) star(px,py,k*0.19,C.gold,INK);
    else {
      g.save();g.translate(px,py);g.rotate(i+u*5);
      dRect(-k*0.14,-k*0.06,k*0.28,k*0.12,[C.pink,'#fff',C.aqua][i%3]);g.restore();
    }
  }
  g.restore();
}

// Fiete am Ballkorb und Schorsch auf dem Schiedsrichterstuhl.
function sideline() {
  const u = Proj.k;
  const happy = toast && toast.good && !reduce ? Math.sin(Math.min(1,(time-toast.start)*2)*Math.PI) : 0;
  for (const umpire of [false,true]) {
    const [x,y]=umpire ? Proj.ground(5.88,0.2) : Proj.ground(-5.96,-10.65);
    if (x<35*u || x>W-30*u) continue;
    const s = umpire ? u : u*0.78;
    g.save();
    g.translate(x,y);
    g.scale(umpire ? -s:s,s);
    dEllipse(0,0,29,6,'#1d2b5338');
    const skin='#ffd0a1', shirt=umpire ? '#2658a3':'#38dcbc', hat=umpire ? '#2e8af1':'#ffce32';
    const line=(x,y,a,b,w,c)=>{ dLine(x,y,a,b,INK,w+3,'round');dLine(x,y,a,b,c,w,'round'); };
    const dot=(x,y,r,c)=>{dCircle(x,y,r+1.6,INK);dCircle(x,y,r,c);};
    if (umpire) {
      for (let side of [-1,1]) line(18*side,0,12*side,-42,5,'#408df2');
      for (let i=0;i<3;i++) line(-14,-7-10*i,14,-7-10*i,3,'#b3d4ff');
      line(-16,-37,17,-37,7,'#448cff');
      line(-15,-37,-16,-58,6,'#3f7de2');
    } else {
      dPoly([[-42,-19],[-21,-19],[-25,-2],[-38,-2]],INK);
      dPoly([[-40,-17],[-23,-17],[-26,-4],[-37,-4]],'#ff5656');
      for(let i=0;i<3;i++) {
        dot(-39+i*7,-20-i%2*4,4,'#ffc844');
        dLine(-36+i*4,-15,-36+i*4,-6,'white',2);
      }
      line(-43,-18,-20,-18,3,'#ff6167');
    }
    g.translate(0,umpire ? -25:-happy*8);
    for (const side of [-1,1]) {
      line(side*5,-17,side*8,-6,6,'#295592');
      line(side*8,-5,side*8+3,-5,6,umpire ? '#56364b':'#ff5862');
    }
    line(0,-29,0,-18,16,shirt);
    for (const side of [-1,1]) {
      const reach=side===1 ? happy : 0;
      line(side*7,-27,side*(13+5*reach),-18-22*reach,6,shirt);
      dot(side*(13+5*reach),-17-22*reach,3.8,skin);
    }
    g.translate(0,-40+(reduce ? 0:Math.sin(time*3+Number(umpire))*0.9));
    dot(0,-1,15,umpire ? '#edf3ff':'#8c4925');
    dot(2,2,13,skin);
    for (const dx of [-3,8]) {
      if (happy>0.3) dArc(dx,2,2.4,Math.PI,Math.PI*2,INK,1.7);
      else dEllipse(dx+Math.sign(sim.ball.x)*0.7,1,1.55,2.55,INK);
    }
    dArc(3,5,4,0.24,2.9,INK,1.65);
    if (umpire) {
      for (const dx of [-1,7]) dEllipse(dx,6,5.4,3.1,'#fff');
      dCircle(0,-19,4,INK);
    }
    dEllipse(0,-10,17,10,INK);dEllipse(0,-10,15,8.5,hat);
    line(-12,-7,19,-7,4,hat);
    star(4,-13,4.7,umpire ? C.gold:'#fff9cb');
    g.restore();
  }
}
