"use strict";
/* Sonnenacker · Hofkarte und Aktionen auf der Karte */

/* ---------- Hofkarte ---------- */
const tileEl={};let tool=null,moveSrc=null,cur=null,obsSel=null,pathTool=false;
let TS=40;const GAP=3,STEP=700;
function sizeMap(){const w=($('#mapWrap').clientWidth||360)-16;TS=Math.max(30,Math.floor((w-(COLS-1)*GAP)/COLS));$('#mapBox').style.setProperty('--ts',TS+'px');}
const mapSig=()=>S.b.y0+','+S.b.y1+','+S.b.x1;
function buildMap(){const m=$('#map'),b=S.b;m.innerHTML='';for(const k in tileEl)delete tileEl[k];m.style.setProperty('--cols',b.x1);
  for(let y=b.y0;y<b.y1;y++)for(let x=0;x<b.x1;x++){const k=x+','+y;const d=document.createElement('div');d.className='tile';d.dataset.k=k;d._x=x;d._y=y;m.appendChild(d);tileEl[k]=d;}
  m.dataset.sig=mapSig();}
function tileView(k,o,t){
  if(!o)return['grass',''];
  if(o.t==='field'){if(!o.crop)return['field',''];const c=CROPS[o.crop],left=o.end-t;
    if(left<=0)return['field ripe',ic(o.crop+'_r','big')];
    const p=Math.max(0,Math.min(1,1-left/(c.t*MIN)));
    return['field',`<div class="prog"><i style="width:${Math.round(p*100)}%"></i></div>${p<.34?ic('keim','small'):ic(o.crop+'_j','big')}<span class="chip">${fmt(left)}</span>`];}
  if(o.t==='pen'){let h='<div class="herd">'+ic(o.animal).repeat(o.n)+'</div>';
    if(o.ready>0)h+=`<span class="prod">${ic(ANIMALS[o.animal].out)}</span><span class="badge">${o.ready}</span>`;
    if(o.fed.length)h+=`<span class="chip">${fmt(o.end-t)}</span>`;else if(!o.ready)h+=`<span class="chip warn">hungrig</span>`;
    return['pen'+(o.ready?' ripe':''),h];}
  if(o.t==='tree'){const r=treeReady(o,t);let h=ic(o.kind+(r?'_bf':'_b'),'big');
    h+=r?`<span class="badge">${r*3}</span>`:`<span class="chip">${fmt(o.start+TREES[o.kind].t*MIN-t)}</span>`;return['tree'+(r?' ripe':''),h];}
  if(o.t==='shop'){const sold=o.slots.filter(x=>x&&t>=x.sellAt).length;let h=ic('m_laden','big');
    h+=sold?`<span class="badge">${sold}</span>`:`<span class="chip">${o.slots.filter(x=>x).length}/${o.slots.length} Kisten</span>`;return['shop'+(sold?' ripe':''),h];}
  if(o.t==='obs'){if(o.done)return['obs ripe',ic('o_'+o.kind,'big')+'<span class="badge">✓</span>'];
    return['obs',ic('o_'+o.kind,'big')+(S.job&&S.job.k===k?`<span class="chip">${fmt(S.job.end-t)}</span>`:'')];}
  if(o.t==='path')return['path',''];
  if(o.t==='mail')return['house',ic('post','big')];
  if(o.t==='house')return['house',ic('haus','big')];
  if(o.t==='barn')return['house',ic('scheune','big')];
  if(o.t==='board'){const n=S.orders.filter(x=>x.need&&can(x.need)).length;return['house'+(n?' ripe':''),ic('tafel','big')+(n?`<span class="badge">${n}</span>`:'')];}
  if(!MACH[o.kind])return['grass',''];
  let h=ic('m_'+o.kind,'big');const dn=Object.values(o.done).reduce((a,b)=>a+b,0);
  if(dn)h+=`<span class="badge">${dn}</span>`;
  if(o.queue.length)h+=`<span class="chip">${fmt(o.end-t)}</span>`;else if(!dn)h+=`<span class="chip">frei</span>`;
  return['mach'+(dn?' ripe':''),h];}
function render(){
  if($('#map').dataset.sig!==mapSig())buildMap();
  ensureLand();const t=now(),oc=occMap();for(const k in tileEl){const el=tileEl[k],o=S.tiles[k];
    if(oc[k]&&oc[k]!==k){if(el._sig!=='hid'){el._sig='hid';el.style.display='none';}continue;}
    const d=o?DIM(o):[1,1];let[cls,h]=tileView(k,o,t);if(d[0]>1)cls+=' s2';if(k===moveSrc||k===obsSel)cls+=' sel';const sig=cls+'|'+h;
    if(el._sig!==sig){el._sig=sig;el.style.display='';el.style.gridColumn=(el._x+1)+' / span '+d[0];el.style.gridRow=(el._y-S.b.y0+1)+' / span '+d[1];el.className='tile '+cls;el.innerHTML=h;}}
  $('#lv').textContent=S.level;$('#coins').textContent=S.coins;
  $('#xpTxt').textContent='Noch '+(xpNeed(S.level)-S.xp)+' Erfahrung bis Level '+(S.level+1);
  $('#xpBar').style.width=Math.min(100,100*S.xp/xpNeed(S.level))+'%';
  const tb=$('#tool');if(moveSrc){tb.classList.add('on');$('#toolTxt').textContent='Umstellen: Tippe auf einen freien Platz.';$('#toolBtn').textContent='Abbrechen';}
  else if(pathTool){tb.classList.add('on');$('#toolTxt').textContent='Wege bauen: freie Plätze antippen oder darüberwischen. '+PATHC+' Münzen pro Stück.';$('#toolBtn').textContent='Fertig';}
  else if(tool){tb.classList.add('on');$('#toolTxt').innerHTML='Säen: <b>'+CROPS[tool].n+'</b>. Leere Felder antippen oder darüberwischen.';$('#toolBtn').textContent='Fertig';}
  else tb.classList.remove('on');
}

/* ---------- Aktionen auf der Karte ---------- */
function harvest(k){const o=S.tiles[k];if(!o||o.t!=='field'||!o.crop||o.end>now())return false;const c=CROPS[o.crop];add(o.crop,2);inc('ernten');floatAt(k,'+2 '+ic(o.crop));o.crop=null;o.end=0;addXp(c.xp);return true;}
function plant(k,crop){const o=S.tiles[k];if(!o||o.t!=='field'||o.crop)return false;o.crop=crop;o.end=now()+CROPS[crop].t*MIN;return true;}
function collectPen(k){const o=S.tiles[k],a=ANIMALS[o.animal];if(!o.ready)return false;inc('produkte',o.ready);add(a.out,o.ready);floatAt(k,'+'+o.ready+' '+ic(a.out));addXp(o.ready*a.xp);o.ready=0;return true;}
function collectMach(k){const o=S.tiles[k];let txt=[],xp=0;for(const r in o.done){const n=o.done[r];add(r,n);inc('produkte',n);txt.push('+'+n+' '+ic(r));xp+=REC[r].feed?1:n*Math.max(1,Math.round(ITEM[r].v/10));}
  if(!txt.length)return false;o.done={};floatAt(k,txt.join(' '));addXp(xp);return true;}
const treeReady=(o,t)=>Math.max(0,Math.min(3,Math.floor((t-o.start)/(TREES[o.kind].t*MIN))));
function harvestTree(k){const o=S.tiles[k],T=TREES[o.kind],t=now(),r=treeReady(o,t);if(!r)return false;inc('ernten',r);add(o.kind,r*3);floatAt(k,'+'+r*3+' '+ic(o.kind));
  o.start=r>=3?t:o.start+r*T.t*MIN;addXp(r*T.xp);return true;}
function collectShop(k){const o=S.tiles[k],t=now();let c=0,n=0;o.slots.forEach((x,i)=>{if(x&&t>=x.sellAt){c+=x.price;n++;o.slots[i]=null;}});
  if(!n)return false;S.coins+=c;inc('verkauft',n);inc('muenzen',c);floatAt(k,'+'+c+' Münzen');addXp(n);return true;}
function finishObs(k){const o=S.tiles[k];if(!o||o.t!=='obs')return;const O=OBS[o.kind],f=O.big?4:1;delete S.tiles[k];inc('geraeumt');let txt='frei';const r=Math.random();
  if(r<(O.big?.4:.25)){const n=O.big?rnd(40,120):O.c*rnd(1,3)+rnd(1,4);S.coins+=n;txt='+'+n+' Münzen';}
  else if(r<(O.big?.7:.45)){const n=rnd(2,8)*f;addXp(n);txt='+'+n+' Erfahrung';}
  else if(r<(O.big?1:.62)){const pool=Object.keys(CROPS).filter(i=>CROPS[i].lv<=S.level);for(const a in ANIMALS)if(ANIMALS[a].lv<=S.level)pool.push(ANIMALS[a].feed);
    const id=pool[rnd(0,pool.length-1)],n=rnd(2,4)*f;add(id,n);txt='+'+n+' '+ic(id);}
  addXp(O.big?5:1);floatAt(k,txt);done();}
function clearObs(k){const o=S.tiles[k];if(o.done){finishObs(k);return;}cur=k;openObs();}
function openObs(){openSheet(OBS[S.tiles[cur].kind].n,()=>{const o=S.tiles[cur];if(!o||o.t!=='obs')return'<p>Hier ist jetzt frei.</p>';
  if(o.done)return'<p>Fertig weggeräumt.</p><div class="acts"><button class="btn" data-a="ofin">Nachsehen, was darunter liegt</button></div>';
  const O=OBS[o.kind],t=now(),mine=S.job&&S.job.k===cur,busy=S.job&&!mine;
  let h=`<div class="row">${ic('o_'+o.kind)}<div class="tx"><b>${O.n} wegräumen</b><small>${mine?'Du räumst gerade. Fertig in '+fmt(S.job.end-t)+'.':'Mit Münzen geht es sofort, mit Zeit kostet es nichts.'}</small></div></div><div class="acts">`;
  h+=`<button class="btn ${S.coins<O.c?'off':''}" data-a="oclear" data-v="coin">Sofort · ${O.c} Münzen</button>`;
  if(!mine)h+=`<button class="btn sec ${busy?'off':''}" data-a="oclear" data-v="time">Mit Zeit · ${dur(O.m)}</button>`;
  h+='</div>';if(busy)h+=`<p class="hint">Du räumst gerade schon etwas anderes weg, noch ${fmt(S.job.end-t)}. Mit Zeit geht immer nur ein Hindernis gleichzeitig.</p>`;
  return h;});}
function placePath(k){if(S.tiles[k]||occMap()[k])return false;if(S.coins<PATHC){toast('Ein Stück Weg kostet '+PATHC+' Münzen.');return false;}S.coins-=PATHC;S.tiles[k]={t:'path'};return true;}
function openExpand(){openSheet('Land erweitern',()=>{const b=S.b,c=expCost(),w=b.x1,hh=b.y1-b.y0;
  const bt=(d,t,ok)=>ok?`<button class="btn ${S.coins<c?'off':''}" data-a="expand" data-v="${d}">${t} · ${c} Münzen</button>`:`<button class="btn off">${t}: größer geht es nicht</button>`;
  return`<p>Dein Hof ist ${w} Felder breit und ${hh} Felder hoch. Neues Land ist verwildert und muss freigeräumt werden. Jede Erweiterung kostet mehr als die vorige.</p><div class="acts">${bt('up','2 Reihen oben',hh<MAXH)}${bt('down','2 Reihen unten',hh<MAXH)}${bt('right','2 Spalten rechts',w<MAXW)}</div><p class="hint">Nach links geht es nicht, von dort kommt der Weg ins Dorf.</p>`;});}
function openPath(){openSheet('Weg',()=>'<p>Wege sind nur zum Gestalten da. Du kannst darauf nichts bauen.</p><div class="acts"><button class="btn sec" data-a="pmore">Mehr Wege bauen</button><button class="btn sec" data-a="pdel">Dieses Stück entfernen</button></div>');}
function openMail(){openSheet('Briefkasten',()=>'<p>Noch ist keine Post da.</p><div class="acts"><button class="btn sec" data-a="move">Umstellen</button></div>');}
function done(){save(true);render();drawSheet();}
function tapTile(k){
  tickAll();const o=S.tiles[k];if(obsSel&&obsSel!==k)obsSel=null;
  if(moveSrc){const mo=S.tiles[moveSrc],dm=DIM(mo),d=spotNear(k,dm,moveSrc);if(!d){toast(dm[0]>1?'Dort ist kein Platz für '+dm[0]+'×'+dm[1]+' Felder.':'Dieser Platz ist belegt.');return;}
    delete S.tiles[moveSrc];S.tiles[d]=mo;moveSrc=null;done();return;}
  if(o&&o.t==='obs'){clearObs(k);return;}
  if(o&&o.t==='house'){cur=k;openHouse();return;}
  if(o&&o.t==='barn'){cur=k;openStore();return;}
  if(o&&o.t==='board'){cur=k;openOrders();return;}
  if(!o){if(pathTool){if(placePath(k))done();return;}if(tool){tool=null;render();return;}cur=k;openBuild();return;}
  if(o.t==='path'){cur=k;openPath();return;}
  if(o.t==='mail'){cur=k;openMail();return;}
  if(o.t==='field'){
    if(!o.crop){if(tool){plant(k,tool);done();}else{cur=k;openCrops();}return;}
    if(harvest(k)){done();return;}
    toast(CROPS[o.crop].n+': noch '+fmt(o.end-now()));return;}
  if(o.t==='tree'){if(harvestTree(k)){done();return;}cur=k;openTree();return;}
  if(o.t==='shop'){if(collectShop(k)){done();return;}cur=k;openShop();return;}
  if(o.t==='pen'){if(collectPen(k)){done();return;}cur=k;openPen();return;}
  if(collectMach(k)){done();return;}cur=k;openMach();
}
/* Wischen über mehrere Felder: ernten oder säen, ohne dass die Karte scrollt */
let drag=null,skipClick=0;
function dragApply(k){if(!k||drag.seen[k])return;drag.seen[k]=1;if(drag.mode==='w'?placePath(k):drag.mode==='h'?harvest(k):plant(k,tool)){save(true);render();}}
const mapEl=$('#map');
mapEl.addEventListener('touchstart',e=>{if(moveSrc||e.touches.length>1)return;const el=e.target.closest('.tile');if(!el)return;const k=el.dataset.k,o=S.tiles[k];
  let mode=null;if(!o){if(pathTool)mode='w';}else if(o.t==='field'){if(o.crop&&o.end<=now())mode='h';else if(!o.crop&&tool)mode='p';}if(!mode)return;
  e.preventDefault();skipClick=now()+600;drag={mode,seen:{}};dragApply(k);},{passive:false});
mapEl.addEventListener('touchmove',e=>{if(!drag)return;e.preventDefault();const p=e.touches[0];const el=document.elementFromPoint(p.clientX,p.clientY);const t=el&&el.closest('.tile');if(t)dragApply(t.dataset.k);},{passive:false});
const endDrag=()=>{drag=null;};mapEl.addEventListener('touchend',endDrag);mapEl.addEventListener('touchcancel',endDrag);
mapEl.addEventListener('click',e=>{if(now()<skipClick)return;const el=e.target.closest('.tile');if(el)tapTile(el.dataset.k);});
$('#toolBtn').addEventListener('click',()=>{tool=null;moveSrc=null;pathTool=false;render();});
