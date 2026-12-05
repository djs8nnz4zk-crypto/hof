/* Hofcafé (Schritt 7.7, Schritt 8: Gäste laufen, Möbel ziehen): Innenraum als eigene Ansicht über der Karte.
   S.cafe = {f:{'x,y':möbelId}, g:[{k:'x,y', p:dorfbewohner, w:wunsch}], next:zeitpunkt nächster Gast}
   Ein Stuhl oder eine Bank direkt links oder rechts neben einem Tisch ist ein Sitzplatz. Gäste warten nie ungeduldig. */
let cafeEdit=false,cafeSel=null,cafePick=null;
const cafeOwned=()=>Object.values(S.tiles).some(o=>o.t==='cafe');
const cxy=k=>k.split(',').map(Number);
const ckind=k=>S.cafe&&CAFE.furn[S.cafe.f[k]];
function cafeStart(){if(!S.cafe)S.cafe={f:{'1,1':'birkenstuhl','2,1':'eichentisch','3,1':'birkenstuhl','5,2':'birkenstuhl','6,2':'eichentisch','7,2':'birkenstuhl'},g:[],next:now()+2*MIN};}
function seatCap(){let n=CAFE.seats[0][1];for(const[l,c]of CAFE.seats)if(S.level>=l)n=c;return n;}
/* Blickrichtung: 1 = Tisch rechts (Bild wie gemalt), -1 = Tisch links (gespiegelt), 0 = kein Sitzplatz */
function seatDir(k){if(ckind(k)!=='stuhl')return 0;const[x,y]=cxy(k);return ckind((x+1)+','+y)==='tisch'?1:ckind((x-1)+','+y)==='tisch'?-1:0;}
function seatsAll(){return Object.keys(S.cafe.f).filter(seatDir).sort((a,b)=>{const[ax,ay]=cxy(a),[bx,by]=cxy(b);return ay-by||ax-bx;});}
function freeSeats(){const used=new Set(S.cafe.g.map(g=>g.k));return seatsAll().slice(0,seatCap()).filter(k=>!used.has(k));}
/* Was Gäste sich wünschen können: nur, was du schon herstellen kannst */
function cafeMenu(){const own={};for(const k in S.tiles){const o=S.tiles[k];if(o.t==='m')own[o.kind]=1;}
  const ok=new Set(orderable().map(x=>x[0]));
  return CAFE.menu.filter(id=>ITEM[id]&&(ok.has(id)||(REC[id]&&REC[id].cafe&&own[REC[id].m]&&unlocked(REC[id].lv,'r_'+id))));}
const pickR=a=>a[Math.floor(Math.random()*a.length)];
function tickCafe(t){const c=S.cafe;if(!c||!cafeOwned())return false;let ch=false,n=0;
  while(c.next<=t&&n++<20){const fr=freeSeats(),m=cafeMenu();if(!fr.length||!m.length){c.next=t+5*MIN;break;}
    const da=m.filter(i=>have(i)>0),used=new Set(c.g.map(g=>g.p)),ps=[...Array(18).keys()].filter(p=>!used.has(p));
    c.g.push({k:pickR(fr),p:pickR(ps),w:pickR(da.length&&Math.random()<.6?da:m)});
    c.next=Math.max(c.next,t-60*MIN)+(4+Math.random()*6)*MIN;ch=true;}
  return ch;}
const cafeWaiting=()=>S.cafe?S.cafe.g.filter(g=>have(g.w)>0).length:0;
const cafePay=id=>Math.round(ITEM[id].v*1.6)+5;
/* Ein Möbelstück ist besetzt, wenn ein Gast darauf sitzt oder an diesem Tisch */
function cafeBusy(k){const g=S.cafe.g.map(x=>x.k);if(g.includes(k))return true;if(ckind(k)!=='tisch')return false;const[x,y]=cxy(k);
  return g.includes((x-1)+','+y)||g.includes((x+1)+','+y);}

/* --- Ansicht ---
   Das Gerüst (#cafe mit .ctop, .croom > .cfurn + .cwalk, .cpanel) bleibt stehen; neu gezeichnet werden nur
   Kopf, Möbel und Tresen. So laufen Gäste in .cwalk ungestört weiter. */
const CX=x=>3+x*9.4,CY=y=>46+y*12.75,CAFE_DOOR=[11,40];
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const gid=g=>g.k+'/'+g.p;
let cafeKnown=null,cafeDrag=null,cafeSkip=0;const cafeWalk=new Set();
function topHtml(){const n=S.cafe.g.length;return`<b>${CAFE.n}</b><span>${n?n+(n>1?' Gäste':' Gast'):''}</span>`+
  (cafeEdit?'<button class="btn" data-c="done">Fertig</button>':'')+'<button class="x" data-c="close" aria-label="Schließen">✕</button>';}
function roomHtml(){const c=S.cafe,gi={};c.g.forEach((g,i)=>{if(!cafeWalk.has(gid(g)))gi[g.k]=i;});let room='';
  for(const k in c.f){const[x,y]=cxy(k),id=c.f[k],g=c.g[gi[k]];
    room+=`<button class="cf ${CAFE.furn[id]}${(id==='birkenstuhl'&&seatDir(k)>0)||(id==='schaukelstuhl'&&seatDir(k)<0)?' sp':''} ${cafeEdit&&cafeSel===k?'on':''}" data-c="cell" data-v="${k}" style="left:${CX(x)}%;top:${CY(y)}%;z-index:${y*3+1}" aria-label="${ITEM[id].n}">${ic(id)}`+
      (g?`<span class="gast${seatDir(k)<0?' l':''}">${ic('sitz'+g.p)}</span><span class="wunsch${seatDir(k)<0?' l':''}">${ic('gedanke')}${ic(g.w)}</span>`:'')+'</button>';}
  if(cafeEdit)for(let y=0;y<CAFE.rows;y++)for(let x=0;x<CAFE.cols;x++){const k=x+','+y;if(!c.f[k])room+=`<button class="cf frei ${cafePick||cafeSel?'ziel':''}" data-c="empty" data-v="${k}" style="left:${CX(x)}%;top:${CY(y)}%" aria-label="freies Feld"></button>`;}
  return room;}
function panelHtml(){const c=S.cafe,se=seatsAll(),cap=seatCap();let p='';
  if(!cafeEdit){const sit=c.g.map((g,i)=>[g,i]).filter(([g])=>!cafeWalk.has(gid(g)));
    if(sit.length)p+='<p><b>Bestellungen am Tresen</b></p><div class="clist">'+sit.map(([g,i])=>`<div class="row">${ic('sitz'+g.p)}<div class="tx"><b>${ITEM[g.w].n}</b><small>Du hast ${have(g.w)} · Lohn ${cafePay(g.w)} Münzen</small></div>`+
      `<button class="btn ${have(g.w)?'':'off'}" data-c="serve" data-v="${i}">Servieren</button><button class="x" data-c="bye" data-v="${i}" aria-label="Gast verabschieden">✕</button></div>`).join('')+'</div>';
    else p+=c.g.length?'<p>Gerade kommt jemand herein.</p>':cafeMenu().length?'<p>Gerade ist niemand da. Gäste kommen von allein.</p>':'<p>Gäste wünschen sich Kaffee, Säfte, Kuchen, Burger und Salate. Sobald du etwas davon herstellen kannst, kommen sie.</p>';
    const nx=CAFE.seats.find(s=>s[0]>S.level);
    p+=`<p class="hint">${Math.min(se.length,cap)} von ${cap} Sitzplätzen eingerichtet${nx?', ab Level '+nx[0]+' passen '+nx[1]+' Gäste hinein':''}. Gast antippen oder hier servieren.</p>`+
      '<div class="acts"><button class="btn sec" data-c="edit">Einrichten</button><button class="btn sec" data-c="move">Café umstellen</button></div>';}
  else if(cafeSel)p+=`<p><b>${ITEM[c.f[cafeSel]].n}</b> ausgewählt. Tippe auf ein freies Feld oder ziehe es dorthin.</p><div class="acts"><button class="btn sec" data-c="back">In die Scheune</button><button class="btn sec" data-c="desel">Fertig</button></div>`;
  else{const ids=Object.keys(CAFE.furn).filter(i=>have(i)>0);
    p+=ids.length?'<p>Ziehe ein Möbelstück aus der Scheune auf ein freies Feld (oder antippen, dann Feld antippen). Aufgestelltes ziehst du einfach an einen neuen Platz.</p><div class="grid">'+
      ids.map(i=>`<button class="cell ${cafePick===i?'on':''}" data-c="pick" data-v="${i}">${ic(i)}${ITEM[i].n}<b>${have(i)}</b></button>`).join('')+'</div>'
      :'<p>In der Scheune sind keine Möbel. Tische, Stühle, Bänke und Regale baust du in der Schreinerei. Aufgestelltes ziehst du an einen neuen Platz oder tippst es an.</p>';
    p+='<p class="hint">Ein Stuhl oder eine Bank direkt neben einem Tisch ist ein Sitzplatz. Grün heißt: passt.</p>';}
  return p;}
function openCafe(){if(!S.cafe)cafeStart();cafeEdit=false;cafeSel=cafePick=null;let e=$('#cafe');
  if(!e){e=document.createElement('div');e.id='cafe';
    e.innerHTML='<div class="ctop"></div><div class="cscroll"><div class="croom"><div class="cfurn"></div><div class="cwalk"></div></div></div><div class="cpanel"></div>';
    document.body.appendChild(e);e.addEventListener('click',cafeClick);e.addEventListener('pointerdown',cafeDown);}
  cafeKnown=null;e.classList.add('on');drawCafe();const sc=e.querySelector('.cscroll');sc.scrollLeft=(sc.scrollWidth-sc.clientWidth)/2;}
function closeCafe(){const e=$('#cafe');if(e)e.classList.remove('on');cafeEdit=false;cafeSel=cafePick=null;cafeKnown=null;}
function drawCafe(){const e=$('#cafe');if(!e||!e.classList.contains('on'))return;if(!S.cafe||!cafeOwned()){closeCafe();return;}
  if(cafeDrag)return;
  if(cafeKnown&&!calm())for(const g of S.cafe.g)if(!cafeKnown.has(gid(g)))walkIn(g);
  cafeKnown=new Set(S.cafe.g.map(gid));
  const put=(sel,h)=>{const x=e.querySelector(sel);if(x._h!==h){x._h=h;const st=x.scrollTop;x.innerHTML=h;x.scrollTop=st;}};
  put('.ctop',topHtml());put('.cfurn',roomHtml());put('.cpanel',panelHtml());e.querySelector('.croom').classList.toggle('edit',cafeEdit);}

/* --- Gäste kommen herein und gehen wieder (nur Ansicht, der Spielstand ändert sich sofort) --- */
function seatFoot(k){const[x,y]=cxy(k);return[CX(x)+4.7,CY(y)+11.5];}
function walkEl(p){const el=document.createElement('div');el.className='cgeh';el.innerHTML='<div class="in">'+ic('npc'+npcId(p))+'</div>';$('#cafe .cwalk').appendChild(el);return el;}
function walkTo(el,pt,jump){const p0=el._p;el._p=pt;
  if(jump||!p0){el.style.transition='none';el.style.left=pt[0]+'%';el.style.top=pt[1]+'%';return sleep(40);}
  const ms=Math.max(250,Math.hypot(pt[0]-p0[0],(pt[1]-p0[1])*2/3)*110);el.classList.toggle('l',pt[0]<p0[0]-.5);
  el.style.transition=`left ${ms}ms linear,top ${ms}ms linear`;el.style.left=pt[0]+'%';el.style.top=pt[1]+'%';return sleep(ms);}
async function walkIn(g){const id=gid(g),f=seatFoot(g.k);cafeWalk.add(id);const el=walkEl(g.p);
  try{await walkTo(el,CAFE_DOOR,true);await walkTo(el,[CAFE_DOOR[0],f[1]]);await walkTo(el,f);}finally{el.remove();cafeWalk.delete(id);drawCafe();}}
async function walkOut(g){if(calm()||!$('#cafe .cwalk'))return;const f=seatFoot(g.k),el=walkEl(g.p);el.classList.add('l');
  await walkTo(el,f,true);await sleep(300);await walkTo(el,[CAFE_DOOR[0],f[1]]);await walkTo(el,CAFE_DOOR);
  el.style.transition='opacity .5s';el.style.opacity=0;await sleep(500);el.remove();}
function cafeFloat(el,html){if(!el)return;const r=el.getBoundingClientRect(),f=document.createElement('div');f.className='float cfloat';f.innerHTML=html;
  f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top-10)+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),1100);}
function cafeServe(i){const c=S.cafe,g=c.g[i];if(!g||cafeWalk.has(gid(g)))return;if(have(g.w)<1){toast(ITEM[g.w].n+' hast du gerade nicht in der Scheune.');return;}
  const coins=cafePay(g.w),xp=Math.round(coins*ORDER_XP)+2;
  cafeFloat($('#cafe .cf[data-v="'+g.k+'"]'),'+'+coins+' '+ic('muenze','small'));
  add(g.w,-1);S.coins+=coins;inc('muenzen',coins);inc('gaeste');c.g.splice(i,1);walkOut(g);addXp(xp);done();drawCafe();}

/* --- Einrichten durch Ziehen: Aufgestelltes umstellen oder aus der Scheune holen. Grün = passt, rot = passt nicht --- */
function cellAt(px,py){const r=$('#cafe .croom').getBoundingClientRect(),x=Math.floor(((px-r.left)/r.width*100-3)/9.4),y=Math.floor(((py-r.top)/r.height*100-46)/12.75);
  return x>=0&&x<CAFE.cols&&y>=0&&y<CAFE.rows?x+','+y:null;}
function cafeDown(e){if(!cafeEdit||e.button>0)return;const b=e.target.closest('.cf[data-c="cell"],.cell[data-c="pick"]');if(!b)return;
  cafeDrag={src:b.dataset.c==='cell'?{k:b.dataset.v,id:S.cafe.f[b.dataset.v]}:{id:b.dataset.v},b,x0:e.clientX,y0:e.clientY,pid:e.pointerId,on:false};}
document.addEventListener('pointermove',e=>{const d=cafeDrag;if(!d||e.pointerId!==d.pid)return;
  if(!d.on){if(Math.hypot(e.clientX-d.x0,e.clientY-d.y0)<8)return;
    if(d.src.k&&cafeBusy(d.src.k)){cafeDrag=null;toast('Hier sitzt gerade ein Gast.');return;}
    d.on=true;const w=$('#cafe .croom').getBoundingClientRect().width*.12;
    d.g=document.createElement('div');d.g.className='cghost';d.g.style.width=d.g.style.height=w+'px';d.g.innerHTML=ic(d.src.id);document.body.appendChild(d.g);
    d.t=document.createElement('div');d.t.className='cziel';$('#cafe .croom').appendChild(d.t);d.b.classList.add('weg');}
  e.preventDefault();d.g.style.left=e.clientX+'px';d.g.style.top=e.clientY+'px';
  const sc=$('#cafe .cscroll'),r=sc.getBoundingClientRect();if(e.clientX<r.left+40)sc.scrollLeft-=12;else if(e.clientX>r.right-40)sc.scrollLeft+=12;
  const k=cellAt(e.clientX,e.clientY);d.k=k;d.ok=!!k&&(!S.cafe.f[k]||k===d.src.k);
  if(k){const[x,y]=cxy(k);d.t.style.cssText=`left:${CX(x)}%;top:${CY(y)}%`;d.t.classList.toggle('no',!d.ok);}else d.t.style.display='none';},{passive:false});
function cafeUp(e){const d=cafeDrag;if(!d||e.pointerId!==d.pid)return;cafeDrag=null;if(!d.on)return;
  cafeSkip=now()+400;d.g.remove();d.t.remove();d.b.classList.remove('weg');const c=S.cafe;
  if(e.type==='pointerup'&&d.ok&&d.k!==d.src.k){
    if(d.src.k){c.f[d.k]=c.f[d.src.k];delete c.f[d.src.k];cafeSel=null;save(true);}
    else if(have(d.src.id)>0){add(d.src.id,-1);c.f[d.k]=d.src.id;cafePick=null;save(true);}}
  drawCafe();}
document.addEventListener('pointerup',cafeUp);document.addEventListener('pointercancel',cafeUp);
function cafeClick(e){if(now()<cafeSkip)return;const b=e.target.closest('[data-c]');if(!b)return;tickAll();const c=S.cafe,v=b.dataset.v;
  switch(b.dataset.c){
    case'close':closeCafe();return;
    case'move':closeCafe();ACT.move();return;
    case'edit':cafeEdit=true;cafeSel=cafePick=null;break;
    case'done':cafeEdit=false;cafeSel=cafePick=null;break;
    case'desel':cafeSel=null;break;
    case'serve':cafeServe(+v);return;
    case'bye':{const g=c.g[+v];if(!g||cafeWalk.has(gid(g)))return;c.g.splice(+v,1);walkOut(g);save(true);render();break;}
    case'pick':cafePick=cafePick===v?null:v;cafeSel=null;break;
    case'cell':if(cafeEdit){cafeSel=cafeSel===v?null:v;cafePick=null;break;}
      {const i=c.g.findIndex(g=>g.k===v&&!cafeWalk.has(gid(g)));if(i<0)return;if(have(c.g[i].w)>0){cafeServe(i);return;}toast('Wünscht sich: '+ITEM[c.g[i].w].n);return;}
    case'empty':
      if(cafePick){if(have(cafePick)<1){cafePick=null;break;}add(cafePick,-1);c.f[v]=cafePick;if(have(cafePick)<1)cafePick=null;save(true);break;}
      if(cafeSel){if(cafeBusy(cafeSel)){toast('Hier sitzt gerade ein Gast.');return;}c.f[v]=c.f[cafeSel];delete c.f[cafeSel];cafeSel=v;save(true);break;}
      return;
    case'back':if(!cafeSel)return;if(cafeBusy(cafeSel)){toast('Hier sitzt gerade ein Gast.');return;}add(c.f[cafeSel],1);delete c.f[cafeSel];cafeSel=null;save(true);break;
  }
  drawCafe();}
