/* Hofcafé (Schritt 7.7): Innenraum als eigene Ansicht über der Karte.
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

/* --- Ansicht --- */
const CX=x=>3+x*9.4,CY=y=>46+y*12.75;
function cafeHtml(){const c=S.cafe,se=seatsAll(),cap=seatCap(),gi={};c.g.forEach((g,i)=>gi[g.k]=i);
  let room='';
  for(const k in c.f){const[x,y]=cxy(k),id=c.f[k],g=c.g[gi[k]];
    room+=`<button class="cf ${CAFE.furn[id]}${id==='birkenstuhl'&&seatDir(k)>0?' sp':''} ${cafeEdit&&cafeSel===k?'on':''}" data-c="cell" data-v="${k}" style="left:${CX(x)}%;top:${CY(y)}%;z-index:${y*3+1}" aria-label="${ITEM[id].n}">${ic(id)}`+
      (g?`<span class="gast${seatDir(k)<0?' l':''}">${ic('sitz'+g.p)}</span><span class="wunsch${seatDir(k)<0?' l':''}">${ic('gedanke')}${ic(g.w)}</span>`:'')+'</button>';}
  if(cafeEdit)for(let y=0;y<CAFE.rows;y++)for(let x=0;x<CAFE.cols;x++){const k=x+','+y;if(!c.f[k])room+=`<button class="cf frei ${cafePick||cafeSel?'ziel':''}" data-c="empty" data-v="${k}" style="left:${CX(x)}%;top:${CY(y)}%" aria-label="freies Feld"></button>`;}
  let p='';
  if(!cafeEdit){
    if(c.g.length)p+='<div class="clist">'+c.g.map((g,i)=>`<div class="row">${ic('sitz'+g.p)}<div class="tx"><b>${ITEM[g.w].n}</b><small>Du hast ${have(g.w)} · Lohn ${cafePay(g.w)} Münzen</small></div>`+
      `<button class="btn ${have(g.w)?'':'off'}" data-c="serve" data-v="${i}">Servieren</button><button class="x" data-c="bye" data-v="${i}" aria-label="Gast verabschieden">✕</button></div>`).join('')+'</div>';
    else p+=cafeMenu().length?'<p>Gerade ist niemand da. Gäste kommen von allein.</p>':'<p>Gäste wünschen sich Kaffee, Säfte, Kuchen, Burger und Salate. Sobald du etwas davon herstellen kannst, kommen sie.</p>';
    const nx=CAFE.seats.find(s=>s[0]>S.level);
    p+=`<p class="hint">${Math.min(se.length,cap)} von ${cap} Sitzplätzen eingerichtet${nx?', ab Level '+nx[0]+' passen '+nx[1]+' Gäste hinein':''}. Wünsche antippen oder unten servieren.</p>`+
      '<div class="acts"><button class="btn sec" data-c="edit">Einrichten</button><button class="btn sec" data-c="move">Café umstellen</button></div>';}
  else if(cafeSel)p+=`<p><b>${ITEM[c.f[cafeSel]].n}</b> ausgewählt. Tippe auf ein freies Feld, um es umzustellen.</p><div class="acts"><button class="btn sec" data-c="back">In die Scheune</button><button class="btn sec" data-c="desel">Fertig</button></div>`;
  else{const ids=Object.keys(CAFE.furn).filter(i=>have(i)>0);
    p+=ids.length?'<p>Wähle ein Möbelstück aus der Scheune und tippe dann auf ein freies Feld. Aufgestelltes tippst du an, um es umzustellen.</p><div class="grid">'+
      ids.map(i=>`<button class="cell ${cafePick===i?'on':''}" data-c="pick" data-v="${i}">${ic(i)}${ITEM[i].n}<b>${have(i)}</b></button>`).join('')+'</div>'
      :'<p>In der Scheune sind keine Möbel. Tische, Stühle, Bänke und Regale baust du in der Schreinerei. Aufgestelltes tippst du an, um es umzustellen.</p>';
    p+='<p class="hint">Ein Stuhl oder eine Bank direkt neben einem Tisch ist ein Sitzplatz.</p>';}
  return`<div class="ctop"><b>${CAFE.n}</b><span>${c.g.length?c.g.length+(c.g.length>1?' Gäste':' Gast'):''}</span>`+
    (cafeEdit?'<button class="btn" data-c="done">Fertig</button>':'')+'<button class="x" data-c="close" aria-label="Schließen">✕</button></div>'+
    `<div class="cscroll"><div class="croom ${cafeEdit?'edit':''}">${room}</div></div><div class="cpanel">${p}</div>`;}
function openCafe(){if(!S.cafe)cafeStart();cafeEdit=false;cafeSel=cafePick=null;let e=$('#cafe');
  if(!e){e=document.createElement('div');e.id='cafe';document.body.appendChild(e);e.addEventListener('click',cafeClick);}
  e._h=null;e.classList.add('on');drawCafe();const sc=e.querySelector('.cscroll');if(sc)sc.scrollLeft=(sc.scrollWidth-sc.clientWidth)/2;}
function closeCafe(){const e=$('#cafe');if(e)e.classList.remove('on');cafeEdit=false;cafeSel=cafePick=null;}
function drawCafe(){const e=$('#cafe');if(!e||!e.classList.contains('on'))return;if(!S.cafe||!cafeOwned()){closeCafe();return;}
  const h=cafeHtml();if(e._h===h)return;const o=e.querySelector('.cscroll'),sx=o?o.scrollLeft:0,op=e.querySelector('.cpanel'),sy=op?op.scrollTop:0;
  e._h=h;e.innerHTML=h;const n=e.querySelector('.cscroll');if(n)n.scrollLeft=sx;const np=e.querySelector('.cpanel');if(np)np.scrollTop=sy;}
function cafeFloat(el,html){if(!el)return;const r=el.getBoundingClientRect(),f=document.createElement('div');f.className='float cfloat';f.innerHTML=html;
  f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top-10)+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),1100);}
function cafeServe(i){const c=S.cafe,g=c.g[i];if(!g)return;if(have(g.w)<1){toast(ITEM[g.w].n+' hast du gerade nicht in der Scheune.');return;}
  const coins=cafePay(g.w),xp=Math.round(coins*ORDER_XP)+2;
  cafeFloat($('#cafe .cf[data-v="'+g.k+'"]'),'+'+coins+' '+ic('muenze','small'));
  add(g.w,-1);S.coins+=coins;inc('muenzen',coins);inc('gaeste');c.g.splice(i,1);addXp(xp);done();drawCafe();}
function cafeClick(e){const b=e.target.closest('[data-c]');if(!b)return;tickAll();const c=S.cafe,v=b.dataset.v;
  switch(b.dataset.c){
    case'close':closeCafe();return;
    case'move':closeCafe();ACT.move();return;
    case'edit':cafeEdit=true;cafeSel=cafePick=null;break;
    case'done':cafeEdit=false;cafeSel=cafePick=null;break;
    case'desel':cafeSel=null;break;
    case'serve':cafeServe(+v);return;
    case'bye':c.g.splice(+v,1);save(true);render();break;
    case'pick':cafePick=cafePick===v?null:v;cafeSel=null;break;
    case'cell':if(cafeEdit){cafeSel=cafeSel===v?null:v;cafePick=null;break;}
      {const i=c.g.findIndex(g=>g.k===v);if(i<0)return;if(have(c.g[i].w)>0){cafeServe(i);return;}toast('Wünscht sich: '+ITEM[c.g[i].w].n);return;}
    case'empty':
      if(cafePick){if(have(cafePick)<1){cafePick=null;break;}add(cafePick,-1);c.f[v]=cafePick;if(have(cafePick)<1)cafePick=null;save(true);break;}
      if(cafeSel){if(cafeBusy(cafeSel)){toast('Hier sitzt gerade ein Gast.');return;}c.f[v]=c.f[cafeSel];delete c.f[cafeSel];cafeSel=v;save(true);break;}
      return;
    case'back':if(!cafeSel)return;if(cafeBusy(cafeSel)){toast('Hier sitzt gerade ein Gast.');return;}add(c.f[cafeSel],1);delete c.f[cafeSel];cafeSel=null;save(true);break;
  }
  drawCafe();}
