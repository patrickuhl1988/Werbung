/* Ludo Pop · Spielbrett. Das Brett, die Sockelfiguren und die beiden
 * Spielstände sind getrennte Ebenen. Nur Bewegungen werden neu gezeichnet. */
function cellXY(c){
  var center=rules.arm+1;
  return [boardPx*.5+(c[0]-center)*cell,boardPx*.49+(c[1]-center)*cell];
}
function pieceCell(seat,progress,index){
  if(progress!==HOME)return rules.progressCell(seat,progress,index);
  // Die Häuser nutzen die ganze Ecke. Diese Zentren gelten auch für die Eingabe.
  var turbo=rules.piecesPer===2, center=(rules.arm-1)/2;
  var dx=turbo?.53:.67, dy=turbo?.48:.67;
  var x=center+(index%2?dx:-dx), y=center+(index>=rules.piecesPer/2?dy:-dy);
  return [seat?rules.grid-1-x:x,y];
}
function draw(){renderLudoBoard(g);}
var renderLudoBoard=(function(){
 const pi=Math.PI, turbo=MODE_KEY==='turbo', fair=MODE_KEY==='fair';
 const unit=31.8, design=374, img=IMG;
 let g,scale,base,spacing,ratio,corner,panel,center,cacheWidth=0,idleWait=null;
 let badges=[],sprites={};

function shades(a,col){col.forEach((v,i)=>Array.isArray(v)?a.addColorStop(v[0],v[1]):a.addColorStop(i/(col.length-1),v));return a}
function grad(x,y,u,v,...col){return shades(g.createLinearGradient(x,y,u,v),col)}
function vert(y,h,...col){return grad(0,y,0,y+h,...col)}
function radial(x,y,r,...col){return shades(g.createRadialGradient(x,y,0,x,y,r),col)}
function circle(x,y,r){let p=new Path2D();p.arc(x,y,r,0,2*pi);return p}
function oval(x,y,w,h){let p=new Path2D();p.ellipse(x,y,w,h,0,0,2*pi);return p}
function rect(x,y,w,h,r=0){
  const p=new Path2D();
  if(p.roundRect)p.roundRect(x,y,w,h,r);
  else{
   p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);
   p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();
  }
  return p;
 }
function path(d){return new Path2D(d)}
function ink(p,f,stroke,width=1){if(f){g.fillStyle=f;g.fill(p)}if(stroke){g.lineJoin='round';g.lineCap='round';g.lineWidth=width;g.strokeStyle=stroke;g.stroke(p)}}
function contain(p,fn){g.save();g.clip(p);fn();g.restore()}
function shadow(c,blur,y,fn,x=0){g.save();g.shadowColor=c;g.shadowBlur=blur*scale;g.shadowOffsetY=y*scale;g.shadowOffsetX=x*scale;fn();g.restore()}
function local(x,y,fn,a=0,s=1,t=s){g.save();g.translate(x,y);g.rotate(a);g.scale(s,t);fn();g.restore()}
function type(str,x,y,sz,c,f='Lilita',k=0,edge,w){
 g.save();g.fillStyle=c;g.font=f==='Lilita'?sz+'px "Lilita One",sans-serif':'900 '+sz+'px Nunito,sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.letterSpacing=k+'px';
 if(edge){g.lineJoin='round';g.strokeStyle=edge;g.lineWidth=w;g.strokeText(str,x,y,93)}
 g.fillText(str,x,y,93);g.restore()
}
function glint(x,y,r,c,a=0){
 local(x,y,()=>ink(path('M0 -1 Q.1 -.16 .77 0 Q.1 .14 0 1 Q-.1 .14 -.77 0 Q-.1 -.16 0 -1Z'),c),a,r)
}
function star(x,y,r,rot=0){
 const a=Array.from({length:10},(_,i)=>{let b=i*pi/5-pi/2+rot;let d=i%2?r*.56:r;return [x+Math.cos(b)*d,y+Math.sin(b)*d]});
 let p=new Path2D();let lerp=(i,t)=>[0,1].map(k=>a[i][k]*(1-t)+a[(i+1)%10][k]*t);
 p.moveTo(...lerp(9,.5));for(let i=0;i<10;i++){p.lineTo(...lerp((i+9)%10,i%2?.88:.73));p.quadraticCurveTo(...a[i],...lerp(i,i%2?.12:.27))}p.closePath();return p
}
function heart(x,y,r){const p=new Path2D();p.moveTo(x,y+r*.82);p.bezierCurveTo(x-r*1.98,y-r*.48,x-r*.57,y-r*1.28,x,y-r*.53);p.bezierCurveTo(x+r*.57,y-r*1.28,x+r*1.98,y-r*.48,x,y+r*.82);p.closePath();return p}
const red={name:'red',mid:'#E8504A',light:'#ff9890',hi:'#ffcab1',rim:'#ff8573',dark:'#ab2534',deep:'#791934',cast:'#c13031',mark:star},
 blue={name:'blue',mid:'#3D8BE0',light:'#80d2ff',hi:'#bce9ff',rim:'#6db9ff',dark:'#1856af',deep:'#163275',cast:'#1d68ba',mark:heart};
// Sattel, Nut, Kacheln und Kanten tragen jeweils denselben Farbton.
const skin=turbo?{
 side:['#e4cbff','#b698e8','#8868b9'],base:['#fff8ff','#e9d8fc','#d2bff8','#c0a3ed'],
 edge:['#fffaff','#fcf1ff','#ebdbff'],groove:['#8260a6','#a083be','#ba9bcc'],
 path:['#a284c0','#c7add9','#ae92ce'],face:['#fffaff','#fffaff','#f8efff'],under:'#ae93ca',arrow:'#b396c9',
 ribbon:['#ba9fd9','#e4d5fb','#eddffd']
}:fair?{
 side:['#baecdd','#65b6ad','#318e89'],base:['#e8fff8','#cbf6e8','#bfeede','#abdfd7'],
 edge:['#fcfffc','#edfff6','#d2f3e7'],groove:['#43787b','#6fa4a0','#95c1b6'],
 path:['#75a09c','#aacfc1','#8abbb8'],face:['#ffffff','#fffef2','#f0f8e9'],under:'#75a8a3',arrow:'#7bb1a7',
 ribbon:['#91bfb1','#c4f1e0','#defff5']
}:{
 side:['#fac288','#daa471','#a76d49'],base:['#ffefd2','#ffedcb','#f9e3be','#f5d6a5'],
 edge:['#fffff8','#fff8e0','#f6dfb9'],groove:['#957052','#be936e','#d1ab83'],
 path:['#bd9975','#d0af8b','#c3a382'],face:['#fffefa','#fffaf0','#ffeed3'],under:'#a27f61',arrow:'#dbbd94',
 ribbon:['#d7b486','#f3d9b2','#ffe9c2']
};
function plate(){
 const slab=(m=0,dy=0)=>rect(-186.5+m,-182.7+m+dy,373-m*2,365.5-m*2,32-m);
 ink(slab(0,7),grad(-180,-180,140,200,...skin.side));
 ink(slab(0,4),vert(-187,385,skin.edge[1],...skin.side.slice(0,2)));
 ink(slab(0,1.8),grad(-135,-180,145,185,skin.edge[1],skin.base[2],skin.side[1]));
 ink(slab(),grad(-144,-172,160,174,...skin.edge),skin.base[2],1);
 ink(slab(1.35),null,grad(-129,-172,177,200,'white',skin.edge[1],'#ffffff80'),2.1);
 ink(slab(6),null,'#ffffffaa',1.8);
 ink(slab(6.6),grad(-180,-180,125,187,skin.side[0],skin.edge[1],skin.base[1],skin.side[0]));
 ink(slab(8),grad(-124,-190,130,220,...skin.base));
  function channel(len,w,r){
   const z=new Path2D();const a=len,b=w;
   z.moveTo(-a+r,-b);z.arcTo(-b,-b,-b,-a,r);z.arcTo(-b,-a,b,-a,r);
   z.arcTo(b,-a,b,-b,r);z.arcTo(b,-b,a,-b,r);z.arcTo(a,-b,a,b,r);
   z.arcTo(a,b,b,b,r);z.arcTo(b,b,b,a,r);z.arcTo(b,a,-b,a,r);
   z.arcTo(-b,a,-b,b,r);z.arcTo(-b,b,-a,b,r);z.arcTo(-a,b,-a,-b,r);z.arcTo(-a,-b,-b,-b,r);
   z.closePath();return z
  }

 const length=spacing*rules.grid/2, arm=spacing*1.5;
 const route=channel(length+1.5,arm+1.6,11);
 local(0,1.3,()=>ink(route,skin.face[0],skin.face[0],1.6));
 ink(route,grad(-160,-160,145,154,...skin.groove),skin.path[0],.8);
 ink(channel(length+.2,arm+.4,10),vert(-180,360,...skin.path));
 // Kein drittes oder viertes Haus. In die unbenutzten Gassen ist nur ein Stern geprägt.
 for(let i=0;i<2;i++){
  local(0,0,()=>{
   const half=center*unit/2;
   ink(rect(13,-15,2*half-27,30,9),vert(-15,30,...skin.ribbon));
   for(let j=-2;j<=2;j++){
    const u=half+16*j;
    const m=dy=>j===0?star(u+dy*i,dy*(1-i),8.3,-i*pi/2):circle(u+dy*i,dy*(1-i),Math.abs(j)===1?2.3:1.55);
    ink(m(1.3),'#ffffffba');ink(m(0),skin.arrow);
   }
  },i*pi/2,ratio);
 }
 local(-corner,-corner,()=>home(red),0,panel);
 local(corner,-corner,()=>home(blue),0,panel);
 const ring=rules.ringCells();
 ring.forEach(([x,y],id)=>{
  const [u,v]=ring[(id+1)%ring.length], t=id===0?red:id===rules.startIndex(1)?blue:null;
  local((x-center)*spacing,(y-center)*spacing,()=>tile(t,id,Math.atan2(v-y,u-x)),0,ratio);
 });
 for(let seat=0;seat<2;seat++){
  for(let k=0;k<rules.piecesPer;k++){
   let c=rules.goalCell(seat,k);
   local((c[0]-center)*spacing,(c[1]-center)*spacing,()=>tile(seat?blue:red,-k-1,0),0,ratio);
  }
  if(turbo)local(0,0,()=>{
   const t=seat?blue:red;
   ink(rect(-48,-14,34,28,8),vert(-15,30,...skin.ribbon));
   ink(path('M-39 -5L-34 0L-39 5M-30 -5L-25 0L-30 5'),null,t.mid,3.8);
  },seat*pi/2,ratio);
 }
 local(0,0,prize,0,ratio);
}
function home(t){
 const q=(v,f=0)=>rect(v-55,v-55+f,110-2*v,110-2*v,23-v*.73);
 ink(q(-2,1),skin.face[0]);
 ink(q(-1),vert(-55,110,skin.path[0],skin.base[3]));
 shadow('#8e532e52',3.3,2,()=>ink(q(.2,2),t.dark));
 ink(q(0),grad(-30,-57,46,63,t.hi,t.mid,t.dark));
 ink(q(2),grad(-46,-55,38,53,t.light,t.mid,t.cast));
 ink(q(3),null,vert(-52,105,'#ffffff87','#ffffff22','#ffffff05'),1.4);
 ink(q(7),null,t.dark+'47',1.3);
 ink(q(8),null,t.hi+'6b',1.2);
 for(let i=0;i<rules.piecesPer;i++){
  const c=pieceCell(t===red?0:1,HOME,i);
  const x=((c[0]-center)*spacing+(t===red?corner:-corner))/panel;
  const y=((c[1]-center)*spacing+corner)/panel;
  local(x,y,()=>{
   ink(circle(0,.35,18.75),vert(-20,40,t.cast,t.mid,t.light,t.hi));
   ink(circle(0,-.4,17.4),vert(-17,35,t.deep,t.dark,t.mid));
   ink(circle(.6,1.6,15.9),radial(4,9,25,t.mid,t.cast,t.dark));
   ink(t.mark(0,1.45,8.9),'#ffefe532');ink(t.mark(0,.35,8.9),t.deep+'75')
  },0,turbo?1.19:1);
 }
}
function tile(t,id,a){
 const shape=(d,y)=>rect(-d,y-d,2*d,2*d,Math.min(8.5,d*.52));
 shadow('#593c3157',1.5,1.35,()=>ink(shape(14.75,.8),t?t.dark:skin.under));
 ink(shape(14.8,.2),vert(-14,28,t?t.hi:skin.face[1],t?t.mid:skin.edge[2],t?t.dark:skin.path[1]));
 ink(shape(14.6,-1.2),grad(-7,-16,11,15,...(t?[t.light,t.mid,t.cast]:skin.face)));
 ink(shape(14.05,-1.35),null,vert(-15,31,'#ffffffb3','#ffffff25','#ffffff1a'),1.15);
 if(t&&id<0){
  ink(t.mark(0,-.3,8.5),t.hi+'9e');ink(t.mark(0,-1.4,8.5),t.dark+'ce');
 }else if(t){
  local(0,-.7,()=>{
   shadow(t.dark,1,1.3,()=>ink(path('M-7 -3H-1V-7Q-1 -9 1 -7L8 -1Q10 0 8 1L1 7Q-1 9 -1 7V3H-7Q-9 3 -9 1V-1Q-9 -3 -7 -3Z'),'#fffdf3'))
  },a)
 }else if(rules.specials[id]){
   const icon=img['f_'+rules.specials[id]];
   if(icon)g.drawImage(icon,-15.5,-16.3,31,31);
 }else if(id%(rules.ringSize/4)===rules.arm-1 || id%(rules.ringSize/4)===rules.arm+3 || id===rules.startIndex(2) || id===rules.startIndex(3)){
   local(0,-1,()=>ink(path('M-2.5 -4.5 L2 0L-2.5 4.5'),null,skin.arrow,3),a)
 }
}
function prize(){
 shadow('#8a5037a3',2,1.3,()=>ink(circle(0,.3,15.8),'#ad6734'));
 ink(circle(0,-1,15.75),grad(-8,-15,5,15,'#fffac2','#ffda5f','#f79a14'));
 ink(circle(0,-1,13.4),vert(-14,28,'#b76417','#f79b1b','#ffbd27'),'#ffec82',.9);
 shadow('#a64913',1.2,1,()=>ink(star(0,-1.6,12.95),grad(-4,-10,5,9,'#fffdea','#ffef73','#ffc330'),'#fffecc',1));
 glint(11.9,-12,5,'#fffef3')
}
function pawn(t,face,s){
 const flip=t===blue?-1:1;
 const r=12.8*s;
 local(0,s===1?9.4:(s===1.09?10:11.3),()=>{
   ink(oval(0,0,13,4.45),t.deep);
   ink(oval(0,-1.1,13,4.6),vert(-6,10,t.light,t.mid,t.dark));
   ink(oval(0,-2.6,12.8,4.4),vert(-7,9,t.mid,t.light));
   ink(oval(0,-2.8,10.8,3.5),t.dark);
   const v=path('M-11 -3Q-10 -12 0 -12Q10 -12 11 -3 Q0 3 -11 -3Z');
   ink(v,grad(-11,0,11,0,t.mid,t.mid,t.cast,t.dark))
  });
 local(0,(s===1?9.75:8)-r,()=>{
   const head=oval(0,0,r,r*.953);
   shadow(t.deep+'99',1.3,1,()=>ink(head,t.deep,'#fffddeeb',1.35));
   const src=img[t.name+'_'+face];
   if(src){
    const k=src.naturalWidth/512;
    contain(head,()=>g.drawImage(src,155*k,45*k,195*k,184*k,-r,-r*.95,2*r,r*1.9));
   }else ink(head,t.mid);
  },0,flip,1)
}
function score(t,on,count){
 const shape=rect(-54,-54,108,108,23);
 shadow('#995e3054',3,2,()=>ink(rect(-55,-53,110,110,24),on?'#e68417':skin.side[1]));
 ink(rect(-56,-56,112,112,25),on?grad(-32,-58,17,53,'#fff797','#ffc51a','#ff9d1c','#ffda4a'):skin.base[3]);
 ink(shape,on?'#ffc634':skin.edge[1]);
 ink(rect(-52,-52,104,104,21),on?'#ffec80':skin.edge[0]);
 const inner=rect(-50,-50,100,100,19.5);
 ink(inner,radial(-7,-23,85,on?'#fffbd9':(t===blue?'#edfbff':'#fff6ed'),on?'#ffdf95':(t===blue?'#c3e4ff':'#ffd1c2')));
 contain(inner,()=>{
   for(let j=0;j<12;j++)local(0,0,()=>ink(path('M0 0 L-8 -90 L9 -90 Z'),'#ffffff30'),j*pi/6);
   for(let [x,y,r] of [[-35,-23,3],[32,-30,4],[-28,-36,3],[38,-14,2]])glint(x,y,r,'#fff8e9',.23);
   const src=img[t.name+'_'+(on?'happy':'idle')];
   if(src)local(0,-18,()=>shadow('#50282658',3,2,()=>g.drawImage(src,-64,-40,128,128)),t===red?.04:-.08,t===red?1:-1,1);
   const name=path('M-54 0 Q0 -11 54 0L54 57H-54 Z');
   shadow('#68351d3b',2,-1,()=>ink(name,vert(-5,57,t.light,t.mid,t.dark),'#fffdf4',1.8));
   type(t===red?T.you:T.bot,0,16.3,20.5,'#fffef8','Lilita',0,t.dark,2.4);
   type(count+'/'+rules.piecesPer+' '+(document.documentElement.lang==='de'?'im Ziel':T.home),0,36,13.6,'white','900 Nunito',-.15,t.dark,1.3);
   ink(rect(-57,-57,114,114,26),null,'#ffffff8c',2)
 });
 ink(inner,null,on?'#fffcdd':'#fffcf0',1.3);
}

// Pro Auflösung eine Platte und pro Spieler nur der aktuelle Spielstand.
// Die kleinen Figuren werden erst beim ersten Auftritt eines Gesichts gemalt.
function layer(width,density,paint){
 const previous=g, previousScale=scale, canvas=document.createElement('canvas');
 canvas.width=canvas.height=Math.round(width*density);
 scale=canvas.width/width;
 g=canvas.getContext('2d');g.scale(scale,scale);g.imageSmoothingQuality='high';
 paint();g=previous;scale=previousScale;
 return canvas;
}
function prepare(width){
 cacheWidth=width;idleWait=null;
 center=rules.arm+1;spacing=design/(rules.grid+.76);ratio=spacing/unit;
 corner=spacing*(rules.arm+3)/2;
 panel=(rules.arm*spacing-17)/110;
 badges=[];sprites={};
 base=layer(design,width/design,()=>local(design*.5,design*.49,plate));
}
function drawScore(seat){
 const t=seat===0?red:blue, active=seat===seatTurn&&!finishedGame;
 const count=rules.inGoal(seat),previous=badges[seat],size=124*panel;
 if(!previous||previous.count!==count||previous.active!==active){
  const badge=layer(124,Math.max(1.5,scale*panel),()=>local(62,62,()=>score(t,active,count)));
  badges[seat]={count,active,badge};
 }
 g.drawImage(badges[seat].badge,(seat?corner:-corner)-size/2,corner-size/2,size,size);
}
function faceOf(p){
 const {v,seat,prog,id}=p;
 if(v.scared>clock)return 'scared';
 if(prog===HOME&&!v.z)return 'sleep';
 if(prog>=rules.ringSize||happyUntil[id]>clock)return 'happy';
 if(prog>=0&&E.Bot.danger(rules,seat,rules.absField(seat,prog))>0)return 'scared';
 return 'idle';
}
function figure(p,list,pulse){
 const v=p.v, t=p.seat?blue:red, face=faceOf(p);
 // Bei senkrechten Nachbarn bleibt jeder Kopf mitsamt Sockel im eigenen Feld.
 const vertical=list.some(b=>b!==p&&Math.abs(v.x-b.v.x)<.8&&Math.abs(v.y-b.v.y)<1.17);
 const horizontal=list.some(b=>b!==p&&Math.abs(v.y-b.v.y)<.8&&Math.abs(v.x-b.v.x)<1.12);
 const s=vertical?1:horizontal?1.09:1.18, tag=t.name+face+s;
 if(!sprites[tag]){
  sprites[tag]=layer(52,Math.max(2,scale*ratio),()=>local(26,26,()=>pawn(t,face,s)));
 }
 const z=(v.z||0)*design/boardPx, lift=p.action?(vertical?1.2:4.2)*pulse:0;
 const squash=Math.max(-.95,Math.min(.95,v.sq||0));
 const size=ratio*(v.zoom==null?1:v.zoom), angle=v.turn||0;
 const sx=size*(1+.23*squash),sy=size*(1-.23*squash);
 const h=Math.min(1,z/spacing);
 const x=p.x,y=p.y;
 g.save();g.globalAlpha=.26-.18*h;
 ink(oval(x,y+11.5*ratio,ratio*(13.5-h*5),ratio*4.4),'#592f24');g.restore();
 // Auch bei einer Sechs am oberen Rand bleibt der Kopf sichtbar.
 const mx=Math.max(sx,sy)*(angle?24:16);
 const my=Math.max(sx,sy)*(angle?24:s===1?17:23);
 const px=Math.max(-design*.5+mx,Math.min(design*.5-mx,x));
 const dy=y-z-lift*ratio+14*(ratio-sy);
 const py=Math.max(-design*.49+my,Math.min(design*.51-(angle?my:16*sy),dy));
 g.save();g.translate(px,py);g.rotate(angle);g.scale(sx,sy);
 g.drawImage(sprites[tag],-26,-26,52,52);g.restore();

 // Bei einer besetzten Attraktion bleibt ihr Symbol neben dem Sockel erkennbar.
 if(fair&&p.prog>=0&&p.prog<rules.ringSize&&!z){
  const index=rules.absField(p.seat,p.prog), field=rules.specials[index];
  if(field&&img['f_'+field]){
   const c=rules.ringCells()[index];
   if(v.x===c[0]&&v.y===c[1]){
    const r=spacing*.23, xx=x+spacing*.31, yy=y+spacing*.29;
    ink(circle(xx,yy,r),'#fffdf3','#88682e',.9);
    g.drawImage(img['f_'+field],xx-r,yy-r,2*r,2*r);
   }
  }
 }
}
function halo(x,y,pulse,source,occupied){
 const r=spacing*(.495+.052*pulse),shape=circle(x,y,r);
 if(source){
  ink(shape,'#ffec6e94','#b8560a',5*ratio);
  ink(shape,null,'#ffcf11',3.3*ratio);
  ink(circle(x,y,r-2.2*ratio),null,'#fffde5',1.45*ratio);
 }else{
  const side=spacing*.45;
  const target=rect(x-side,y-side,2*side,2*side,spacing*.24);
  ink(target,occupied?null:'#ff774334','#ae273d',4*ratio);
  ink(target,null,'#ffeb83',2*ratio);
  if(!occupied){
   const dot=spacing*(.105+.065*pulse);
   ink(circle(x,y,dot),red.mid,'#fffcd7',1.5*ratio);
  }
 }
}
function drawFrame(ctx){
 if(!rules||!vis||!boardPx)return;
 const width=ctx.canvas.width;
 if(!width)return;
 if(width!==cacheWidth)prepare(width);
 const still=waiting&&waiting.kind==='roll';
 if(still&&idleWait===waiting)return;
 idleWait=still?waiting:null;
 g=ctx;scale=width/design;
 g.save();g.setTransform(1,0,0,1,0,0);
 g.clearRect(0,0,width,width);g.drawImage(base,0,0);
 g.setTransform(scale,0,0,scale,width*.5,width*.49);
 drawScore(0);drawScore(1);
 const choices=waiting&&(waiting.kind==='piece'||waiting.kind==='turbo')?movable:[];
 const pulse=.5+.5*Math.sin(clock*.008);
 const list=[];
 for(const seat of rules.seats){
  for(let i=0;i<rules.piecesPer;i++){
   const id=key(seat,i), v=vis[id];
   if(!v||v.hide)continue;
   const x=(v.x-center)*spacing, y=(v.y-center)*spacing;
   const action=choices.some(m=>m.seat===seat&&m.piece===i);
   list.push({id,v,seat,prog:rules.pos[seat][i],x,y,action});
   if(action)halo(x,y,pulse,true,false);
  }
 }
 for(const m of choices){
  const [col,row]=pieceCell(m.seat,m.to,m.piece);
  const x=(col-center)*spacing, y=(row-center)*spacing;
  const sp=m.to<rules.ringSize&&rules.specials[rules.absField(m.seat,m.to)];
  halo(x,y,pulse,false,m.capture||sp);
 }
 list.sort((a,b)=>Number(!!a.v.z)-Number(!!b.v.z)||a.y-b.y);
 for(const p of list)figure(p,list,pulse);
 // Ein Rauswurf bleibt auch bei einer Figur auf dem Zielfeld markiert.
 for(const m of choices)if(m.capture){
  const [col,row]=pieceCell(m.seat,m.to,m.piece);
  const x=(col-center)*spacing, y=(row-center)*spacing;
  ink(circle(x,y,spacing*(.50+.06*pulse)),null,'#fff7dd',3.6*ratio);
  ink(circle(x,y,spacing*(.50+.06*pulse)),null,'#e33736',2.2*ratio);
 }
 g.restore();
}
return drawFrame;
})();
