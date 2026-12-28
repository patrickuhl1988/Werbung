// Schale und Zeigehand sind Vektoren. Die sechs Seiten kommen aus dem Spiel.
var DiceArt = (function () {
  const tray = document.getElementById('tray');
  const hand = tray.querySelector('#hand'), diceEl = tray.querySelector('#dice');
  const style = document.createElement('style');
  style.textContent = `
    #tray {isolation:isolate;touch-action:manipulation}
    #tray .saucer, #tray #hand {position:absolute;display:block;overflow:visible;pointer-events:none}
    #tray .saucer {left:50%;top:50%;transform:translate(-50%,-50%);filter:drop-shadow(0 var(--dy) var(--blur) #0b1c4966)}
    #tray .saucer ellipse {pointer-events:painted;cursor:pointer}
    #tray #dice {position:absolute;inset:0;display:block;width:auto;height:auto;pointer-events:none}
    #tray #dice .die {position:absolute;display:grid;place-items:center;transform:translate(-50%,-50%);padding:0;
      margin:0;border:0;border-radius:22%;appearance:none;background:transparent;cursor:pointer;pointer-events:auto;
      transition:opacity .15s;animation:none;box-shadow:none;overflow:visible;touch-action:manipulation}
    #tray #dice .die>* {position:absolute;pointer-events:none}
    #tray #dice .die img {display:block;width:var(--size);height:var(--size);transform:rotate(var(--tilt));
      filter:drop-shadow(0 var(--ds) var(--ds) #7736149c);animation:none}
    #tray #dice .die.invite img {animation:askRoll 1.4s ease-in-out infinite}
    #tray #dice .die:nth-child(2).invite img {animation-delay:-.22s}
    @keyframes askRoll {
      0%,100% {transform:rotate(var(--tilt))}
      50% {transform:translateY(-3%) rotate(calc(var(--tilt) + 3deg)) scale(1.025)}
    }
    #tray #dice .die.used {opacity:.45}
    #tray #dice .die.used img {transform:rotate(var(--tilt)) scale(.82)}
    #tray #dice .die::before {content:"";position:absolute;top:76%;left:10%;width:80%;height:28%;border-radius:50%;
      background:radial-gradient(ellipse,#862b0a7d,#ad551a00 72%);transform:scale(var(--contact,1))}
    #tray #dice .die::after {display:none}
    #tray #dice .die.sel::after {content:"";display:block;position:absolute;inset:50% auto auto 50%;box-sizing:border-box;
      width:var(--outline);height:var(--outline);border:var(--ring) solid var(--dc);border-radius:25%;
      transform:translate(-50%,-50%) rotate(var(--tilt));
      box-shadow:0 0 0 2px #fffad1,0 1px 9px #b6540c80;opacity:1}
    #tray #dice .cube {display:none;transform-style:preserve-3d;width:var(--edge);height:var(--edge)}
    #tray #dice .cube i {position:absolute;inset:-.2%;border-radius:9%;backface-visibility:hidden;
      background:#f7ecdf center/121% 121% no-repeat;box-shadow:inset 0 0 0 1px #e6d6c1a8}
    #tray #dice .cube i.core {inset:3%;border-radius:0;background:#e6d7c4;box-shadow:none}
    #tray #dice .cube b {position:absolute;inset:0;border-radius:inherit;background:#6c4a3b}
    #tray #dice .spinning .cube {display:block}
    #tray #dice .spinning img {visibility:hidden}
    #tray #hand {z-index:3;display:none;filter:drop-shadow(0 var(--ds) var(--ds) #512e455e);transform-origin:25% 25%}
    #tray #hand.on {display:block;animation:tapOnce 1.02s ease-in-out infinite}
    #tray #hand svg {display:block;width:100%;height:100%;overflow:visible}
    #tray #hand.on .tapLight {animation:tapLight 1.02s ease-in-out infinite}
    @keyframes tapOnce {0%,75%,100% {transform:none} 35% {transform:translate(6%,7%) scale(1.045)}}
    @keyframes tapLight {0%,80%,100% {opacity:1} 20%,60% {opacity:0}}
  `;
  document.head.appendChild(style);

  const ns = 'http://www.w3.org/2000/svg';
  const dish = document.createElementNS(ns,'svg');
  dish.setAttribute('class','saucer');
  dish.setAttribute('aria-hidden','true');
  dish.setAttribute('viewBox','-86 -71 172 142');
  dish.setAttribute('preserveAspectRatio','none');
  function gradient(id,colors,coords) {
    const tag = id===6 ? 'radialGradient' : 'linearGradient';
    const stops = colors.split(' ');
    return '<'+tag+' id="dish'+id+'" '+(coords || 'x2="0" y2="1"')+'>'+
      stops.map((c,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="#'+c+'"/>').join('')+'</'+tag+'>';
  }
  dish.innerHTML = '<defs>'+
    gradient(1,'ffb030 ff9116 f38a12 da610a f19721','x2="1" y2="0"')+
    gradient(2,'ff7819 ff9b1e ffcc38','x2="0" y1=".45" y2="1"')+
    gradient(3,'ffffb9 ffe44c ffb920 ffb710','x1=".2" y1=".1" x2=".8" y2="1"')+
    gradient(4,'ffb314 fff585 ffd932')+gradient(5,'c45b1a ef7b0b ffad0f fff279')+
    gradient(6,'ffdf47 ff9e14 ec660b','cx=".5" cy=".78" r=".92"')+'</defs>'+
    '<ellipse rx="86" ry="63" cy="8" fill="#b85616"/>'+
    [[86,62,7],[86,63,3],[86,63,0],[82,59,0],[76,53,-.5],[72,49,1]].map(([x,y,d],i)=>
      '<ellipse rx="'+x+'" ry="'+y+'" cy="'+d+'" fill="url(#dish'+(i+1)+')"'+
      (i===2?' stroke="#fff59b" stroke-width="1.8"':'')+'/>').join('')+
    [[-84,-21,6],[78,-53,8],[-60,43,4],[97,3,3],[-69,-54,4]].map(([x,y,r])=>
      '<path transform="translate('+x+' '+y+') scale('+r+') rotate(6)" fill="#fff29a" d="M0 -1Q.1 -.16 .77 0Q.1 .14 0 1Q-.1 .14 -.77 0Q-.1 -.16 0 -1"/>').join('');
  tray.insertBefore(dish,diceEl);
  dish.addEventListener('pointerdown',function(e) {
    if(!paused && waiting && waiting.kind==='roll') {e.preventDefault();unlock();onDieTap(0);}
  });
  hand.setAttribute('aria-hidden','true');
  hand.innerHTML = `<svg viewBox="-25 -25 100 100">
    <defs>
      <linearGradient id="glove" x1="0" y1=".2" x2=".65" y2=".95">
        <stop stop-color="#fff"/><stop offset=".6" stop-color="#fffefa"/><stop offset="1" stop-color="#dce2f2"/>
      </linearGradient>
      <linearGradient id="cuff" x2="0" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#c6d3e6"/></linearGradient>
    </defs>
    <g transform="rotate(-24.6)" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-7 0C-7 -10 6 -10 6 -1L6 15Q10 11 15 14L18 17Q22 14 26 17L29 21Q37 18 39 27L39 37Q39 47 33 54L31 58L4 58Q3 51 -3 45L-18 29Q-23 23 -18 19Q-14 16 -9 20L-7 22Z" fill="url(#glove)" stroke="#192e55" stroke-width="3.4"/>
      <path d="M6 15V22M18 17V23M29 21V26M-6 28L-7 22" fill="none" stroke="#526180" stroke-width="2.6"/>
      <rect x="1" y="52" width="35" height="13" rx="6" fill="url(#cuff)" stroke="#192e55" stroke-width="3.15"/>
      <path class="tapLight" d="M-14 4L-21 2M2 -14L3 -21M12 -8L18 -13" stroke="white" stroke-width="3.4"/>
    </g>
  </svg>`;

  // Gegenüberliegende Augen ergänzen sich zu sieben, alle Flächen schauen nach außen.
  const faces = [[0,0],[0,90],[90,0],[-90,0],[0,-90],[0,180]];
  const normals = [[0,0,1],[1,0,0],[0,-1,0],[0,1,0],[-1,0,0],[0,0,-1]];
  const rad=Math.PI/180;
  const px = v=>v.toFixed(2)+'px';
  let pieces=[], size=0, edge=0, offset=0;
  function init() {
    pieces = dieEls.map((button,i)=>{
      const cube = document.createElement('span');
      const shades=[];
      cube.className='cube';
      cube.setAttribute('aria-hidden','true');
      faces.forEach(([ax,ay],f)=>{
        const transform='rotateX('+ax+'deg) rotateY('+ay+'deg)';
        const surface = document.createElement('i');
        surface.style.transform=transform+' translateZ(var(--half))';
        surface.style.backgroundImage='url("'+A.dice[f]+'")';
        shades.push(surface.appendChild(document.createElement('b')));
        cube.appendChild(surface);
        // Ein innenliegender Kern schließt die Lücken hinter den gerundeten Kanten.
        const core = document.createElement('i');
        core.className='core';
        core.style.transform=transform+' translateZ(var(--inside))';
        cube.appendChild(core);
      });
      button.appendChild(cube);
      const tilt=i?8:-9;
      button.style.setProperty('--tilt',tilt+'deg');
      return {button,cube,shades,image:button.querySelector('img'),tilt};
    });
    layout();
  }
  function layout() {
    const w=tray.clientWidth, h=tray.clientHeight, pair=pieces.length===2;
    if(!w||!h)return;
    size=Math.min(h*.625,w/(pair?2.97:1.9));
    edge=.823*size;
    const tap=Math.max(44,size), gap=pair?Math.max(.54*size,tap*.54):0;
    offset=Math.min(.175*size,(h-tap)/2);
    const center=h*.5-offset;
    const vars={'--size':size,'--edge':edge,'--half':edge*.5,'--inside':edge*.47,'--outline':size*.95,
      '--dy':size*.076,'--blur':size*.11,'--ds':size*.041,'--ring':Math.max(2,size*.044)};
    Object.keys(vars).forEach(n=>tray.style.setProperty(n,px(vars[n])));
    dish.style.width=px(size*1.46+gap*1.94);
    dish.style.height=px(size*1.20);
    pieces.forEach(({button},i)=>{
      button.style.width=button.style.height=px(tap);
      button.style.left=px(w*.5+(i?gap:-gap));
      button.style.top=px(center);
    });
    const handSize=Math.min(.88*size,Math.max(1,(h-center-.30*size)/.85),
      (w*.5-gap-.376*size-3)/.86);
    hand.style.width=hand.style.height=px(handSize);
    hand.style.left=px(w*.5+gap+.376*size-handSize*.25);
    hand.style.top=px(center+.30*size-handSize*.25);
  }
  // Licht von links oben. Die Lichtquelle wird in das Koordinatensystem des Würfels gedreht.
  function light(shades,x,y,z) {
    const lx=-.44*Math.cos(z)-.58*Math.sin(z),ly=.44*Math.sin(z)-.58*Math.cos(z);
    const depth=-ly*Math.sin(x)+.68*Math.cos(x);
    const dx=lx*Math.cos(y)-depth*Math.sin(y),dy=ly*Math.cos(x)+.68*Math.sin(x);
    const dz=lx*Math.sin(y)+depth*Math.cos(y);
    normals.forEach(([a,b,c],f)=>{
      shades[f].style.opacity=Math.max(0,.68-(dx*a+dy*b+dz*c))*.30;
    });
  }
  function roll(k,idxs,values) {
    idxs.forEach((i,j)=>{
      const obj=pieces[i], {button,cube,image,tilt}=obj;
      if(!obj.from)obj.from=faces[A.dice.indexOf(image.src)]||faces[0];
      const dir=i?1:-1, to=faces[values[j]-1];
      const start=.23, impact=.75+i*.045;
      // Vor dem Abwurf kippt die bisherige Seite hin und her.
      if(k<start) {
        const u=k/start, shake=Math.sin(u*Math.PI*4)*Math.sin(u*Math.PI);
        image.style.transform='translate('+px(.08*size*shake)+','+px(offset*u)+') rotate('+(tilt+shake*16)+'deg)';
        return;
      }
      if(k<impact) {
        button.classList.add('spinning');
        const u=(k-start)/(impact-start), t=u*(1.55-.55*u), lift=4*u*(1-u);
        const turn=n=>-obj.from[n]+t*(obj.from[n]-to[n]+(n?dir:1)*360);
        const angle=tilt+dir*24*lift;
        const x=dir*(pieces.length===2 ? .22 : .25)*size*lift;
        const y=offset-size*.154*lift;
        const zoom=1-.19*lift;
        light(obj.shades,turn(0)*rad,turn(1)*rad,angle*rad);
        cube.style.transform='translate('+px(x)+','+px(y)+') perspective('+px(6*edge)+') '+
          'rotateZ('+angle+'deg) scale3d('+zoom+','+zoom+','+zoom+') translateZ('+px(-edge/2)+') '+
          'rotateX('+turn(0)+'deg) rotateY('+turn(1)+'deg)';
        button.style.setProperty('--contact',String(1-.38*lift));
        return;
      }
      // Die Vorderseite der letzten Drehung entspricht exakt dem erwürfelten Wert.
      if(button.classList.contains('spinning')){
        image.src=A.dice[values[j]-1];
        button.classList.remove('spinning');
        button.style.removeProperty('--contact');
      }
      const t=(k-impact)/(1-impact), squash=Math.sin(Math.PI*Math.min(1,t*5));
      const bounce=Math.abs(Math.sin(2*Math.PI*t))*(1-t);
      const y=offset*(1-t)*(1-t)-size*.18*bounce+size*.06*squash;
      image.style.transform='translateY('+px(y)+') rotate('+(tilt-dir*7*bounce)+'deg) scale('+
        (1+.10*squash)+','+(1-.14*squash)+')';
    });
  }
  function rest() {
    pieces.forEach(o=>{
      o.from=null;
      o.image.style.removeProperty('transform');
      o.button.classList.remove('spinning');
      o.button.style.removeProperty('--contact');
      o.cube.style.removeProperty('transform');
    });
  }
  return {init,layout,roll,rest};
})();
