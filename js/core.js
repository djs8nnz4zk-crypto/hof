"use strict";
/* Sonnenacker · Helfer, Spielstand, Speichern, Zeit, Level */

/* ---------- Helfer ---------- */
const $=s=>document.querySelector(s);
const now=()=>Date.now();
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function ic(id,cls){return ASSETS.has(id)?`<img class="ic ${cls||''}" src="${src(id)}" alt="">`:`<span class="ic em ${cls||''}">${EM[id]||'❔'}</span>`;}
function fmt(ms){if(ms<=0)return'fertig';const s=Math.ceil(ms/1000);if(s<60)return s+' s';const m=Math.ceil(s/60);if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+String(r).padStart(2,'0'):'');}
/* Neu zeichnen ohne Flackern: nur geänderte Texte und Attribute anfassen, Bilder und Animationen bleiben stehen.
   Nur wo sich der Aufbau ändert (andere Elemente, anderes Bild), wird das Stück ersetzt. */
function morph(el,html){const t=document.createElement('template');t.innerHTML=html;patchKids(el,t.content);}
function patchKids(a,b){const an=[...a.childNodes],bn=[...b.childNodes];
  bn.forEach((y,i)=>{const x=an[i];if(!x){a.appendChild(y);return;}
    if(x.nodeType!==y.nodeType||x.nodeName!==y.nodeName||x.nodeType!==1&&x.nodeType!==3||x.nodeName==='IMG'&&x.getAttribute('src')!==y.getAttribute('src')){a.replaceChild(y,x);return;}
    if(x.nodeType===3){if(x.nodeValue!==y.nodeValue)x.nodeValue=y.nodeValue;return;}
    for(const at of [...x.attributes])if(!y.hasAttribute(at.name))x.removeAttribute(at.name);
    for(const at of y.attributes)if(x.getAttribute(at.name)!==at.value)x.setAttribute(at.name,at.value);
    patchKids(x,y);});
  for(let i=an.length-1;i>=bn.length;i--)a.removeChild(an[i]);}
function dur(min){const s=Math.round(min*60);if(s<60)return s+' s';if(s<3600){const m=Math.floor(s/60),r=s%60;return m+' min'+(r?' '+r+' s':'');}const m=Math.round(s/60),h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+r+' min':'');}
const xpNeed=l=>Math.round(XP_F*Math.pow(l,XP_E));
const rowsFor=l=>Math.min(22,10+Math.floor((l-1)/2));
const have=id=>S.items[id]||0;
function add(id,n){S.items[id]=have(id)+n;if(S.items[id]<=0)delete S.items[id];}
function can(inp,mult){for(const i in inp)if(have(i)<inp[i]*(mult||1))return false;return true;}
function missing(inp,mult){const a=[];for(const i in inp){const d=inp[i]*(mult||1)-have(i);if(d>0)a.push(d+'× '+ITEM[i].n);}return a.join(', ');}
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2200);}
function floatAt(k,html){const t=tileEl[k];if(!t||!t.getBoundingClientRect)return;const r=t.getBoundingClientRect();const f=document.createElement('div');f.className='float';f.innerHTML=html;
  f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top+4)+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),1100);}

/* Grüner Rand um Gebäude: wie groß die Bilder ihr Feld füllen (Einstellung im Wohnhaus, gilt fürs Gerät) */
const RAND={'1':.94,'2':.86,'3':.78};
function rand(){let v='2';try{v=localStorage.getItem(SAVE_BASE+'-rand')||'2';}catch(e){}return RAND[v]?v:'2';}
function setRand(v){if(!RAND[v])return;try{localStorage.setItem(SAVE_BASE+'-rand',v);}catch(e){}document.documentElement.style.setProperty('--fill',RAND[v]);}

/* ---------- Spielstand ---------- */
let S;
function newGame(){
  const t={'6,4':{t:'house'},'1,4':{t:'board'},'2,3':{t:'barn'}};
  for(let x=0;x<6;x++)t[x+',5']={t:'path'};
  for(const k of['0,6','1,6','2,6','0,7','1,7','2,7'])t[k]={t:'field',crop:null,end:0};
  return{v:SAVE_V,map:2,b:{y0:0,y1:10,x1:COLS},genRows:8,topGen:1,fresh:true,coins:50,xp:0,level:1,items:{},tiles:t,orders:[],st:{seit:now()},savedAt:0};
}
const inc=(k,n)=>{if(!S.st)S.st={seit:now()};S.st[k]=(S.st[k]||0)+(n==null?1:n);if(k==='muenzen')dayAdd(1,n);};
/* Erfahrung und Münzen je Kalendertag (S.st.tag['2026-12-04']=[Erfahrung, Münzen]), die letzten 60 Spieltage.
   Grundlage, um die Erfahrungskurve nach echtem Spielen einzustellen. */
const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function dayAdd(i,n){if(!S.st)S.st={seit:now()};const t=S.st.tag&&typeof S.st.tag==='object'&&!Array.isArray(S.st.tag)?S.st.tag:(S.st.tag={}),k=dayKey();
  if(!Array.isArray(t[k])){t[k]=[0,0];const ks=Object.keys(t).sort();while(ks.length>60)delete t[ks.shift()];}t[k][i]=(+t[k][i]||0)+(+n||0);}
/* Ist etwas freigeschaltet? Level erreicht oder aus der Zeit vor dem Levelplan schon frei (S.frei).
   Schlüssel: Pflanze = id, Tiere a_, Bäume t_, Gebäude m_, Rezepte r_ */
function newLv(k){if(k==='laden')return SHOP.lv;if(k==='cafe')return CAFE.lv;const[p,id]=k.includes('_')?[k.slice(0,2),k.slice(2)]:['',k];
  const o=p==='a_'?ANIMALS[id]:p==='t_'?TREES[id]:p==='w_'?WOOD[id]:p==='m_'?MACH[id]:p==='r_'?REC[id]:CROPS[id];return o?o.lv:999;}
const unlocked=(lv,k,s=S)=>lv<=s.level||!!(s.frei&&s.frei[k]);
/* Größen in Feldern: Scheune und Café 3×2, Wohnhaus 2×3 (seit 05.12.2026, vorher 2×2), Gebäude, Ställe, Hofladen
   und große Hindernisse 2×2, alles andere 1×1 */
const DIM=o=>o.t==='barn'||o.t==='cafe'?[3,2]:o.t==='house'?[2,3]:(o.t==='m'||o.t==='pen'||o.t==='shop'||(o.t==='obs'&&OBS[o.kind].big))?[2,2]:[1,1];
function occMap(skip){const m={};for(const k in S.tiles){if(k===skip)continue;const[x,y]=k.split(',').map(Number),[w,h]=DIM(S.tiles[k]);for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)m[(x+dx)+','+(y+dy)]=k;}return m;}
function fits(x,y,d,m){const b=S.b;if(x<0||y<b.y0||x+d[0]>b.x1||y+d[1]>b.y1)return false;for(let dy=0;dy<d[1];dy++)for(let dx=0;dx<d[0];dx++)if(m[(x+dx)+','+(y+dy)])return false;return true;}
function spotNear(k,d,skip){const m=occMap(skip),[x,y]=k.split(',').map(Number);for(let dy=0;dy<d[1];dy++)for(let dx=0;dx<d[0];dx++)if(fits(x-dx,y-dy,d,m))return(x-dx)+','+(y-dy);return null;}
function findSpot(d){const m=occMap(),b=S.b;for(let y=b.y0;y<b.y1;y++)for(let x=0;x<b.x1;x++)if(fits(x,y,d,m))return x+','+y;return null;}
/* Neues Land ist verwildert und muss erst freigeräumt werden */
function placeBig(xa,xb,ya,yb){if(xb<xa||yb<ya)return false;const m=occMap(),b=S.b;for(let i=0;i<12;i++){const x=rnd(xa,xb),y=rnd(ya,yb);let ok=x>=0&&x+2<=b.x1&&y>=b.y0&&y+2<=b.y1;
    for(let dy=0;dy<2&&ok;dy++)for(let dx=0;dx<2;dx++){const a=m[(x+dx)+','+(y+dy)];if(a&&!(S.tiles[a].t==='obs'&&!OBS[S.tiles[a].kind].big&&!S.tiles[a].done&&!(S.job&&S.job.k===a)))ok=false;}
    if(!ok)continue;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)delete S.tiles[(x+dx)+','+(y+dy)];S.tiles[x+','+y]={t:'obs',kind:Math.random()<.5?'fels':'totholz'};return true;}return false;}
function wild(xa,xb,ya,yb){const m=occMap();for(let y=ya;y<yb;y++)for(let x=xa;x<xb;x++){const k=x+','+y;if(m[k]||Math.random()>.6)continue;const r=Math.random();S.tiles[k]={t:'obs',kind:r<.3?'moos':r<.6?'busch':r<.8?'stamm':'stein'};}}
function ensureLand(){const b=S.b;if(S.genRows==null)S.genRows=b.y1;
  if(S.topGen){delete S.topGen;wild(0,b.x1,0,3);}
  if(S.genRows<b.y1){wild(0,b.x1,S.genRows,b.y1);S.genRows=b.y1;}
  if(!S.big){S.big=1;placeBig(0,b.x1-2,8,b.y1-2);}}
/* Land dazukaufen: nach oben, unten oder rechts. Links bleibt der Zugang über den Weg. */
const MAXW=16,MAXH=26;
/* Erweiterungen: Ein neuer Streifen ist 2 Felder tief. Ab 12 Feldern Seitenlänge wird er in Stücke von höchstens
   11 Feldern Länge geteilt, jedes mit eigenem Plus. Gekauft wird Stück für Stück; die übrigen Stücke des Streifens
   liegen als gesperrtes Land daneben ({t:'zu',d:Richtung,p:Stück}) und tragen selbst ein Plus. In eine Richtung
   geht es erst weiter, wenn ihr Streifen ganz gekauft ist. Preis: jedes gekaufte Feld macht das nächste teurer. */
const EXP_SPLIT=12,EXP_PIECE=11;
function pieceLens(L){if(L<EXP_SPLIT)return[L];const k=Math.ceil(L/EXP_PIECE),b=Math.floor(L/k),r=L%k;return Array.from({length:k},(_,i)=>b+(i<r?1:0));}
/* Stücke des nächsten Streifens: Anfang (a) und Länge entlang der Seite (rechts: Reihen, oben/unten: Spalten) */
function edgePieces(dir){let a=dir==='right'?S.b.y0:0;return pieceLens(dir==='right'?S.b.y1-S.b.y0:S.b.x1).map(len=>{const p={a,len};a+=len;return p;});}
const zuOpen=dir=>Object.values(S.tiles).some(o=>o.t==='zu'&&o.d===dir);
const zuCells=id=>Object.keys(S.tiles).filter(k=>S.tiles[k].t==='zu'&&S.tiles[k].p===id);
const canExpand=dir=>(dir==='right'?S.b.x1<MAXW:S.b.y1-S.b.y0<MAXH)&&!zuOpen(dir);
function landCost(n){const i=S.land||0;return n*LAND.b+LAND.p*(n*i+n*(n-1)/2);}
/* Neu gekauftes Land ist verwildert */
function openLand(cells){if(!cells.length)return;const xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]),xa=Math.min(...xs),xb=Math.max(...xs)+1,ya=Math.min(...ys),yb=Math.max(...ys)+1;
  wild(xa,xb,ya,yb);if(Math.random()<.4)placeBig(xa,xb-2,ya,yb-2);}
/* Neuen Streifen anlegen und Stück i davon kaufen */
function expand(dir,i){const b=S.b,P=edgePieces(dir),id='e'+((S.exp||0)+1);
  if(dir==='up')b.y0-=2;else if(dir==='down'){b.y1+=2;S.genRows=b.y1;}else b.x1+=2;
  const cells=p=>{const c=[];for(let j=p.a;j<p.a+p.len;j++)for(let t=0;t<2;t++)c.push(dir==='right'?[b.x1-2+t,j]:[j,(dir==='up'?b.y0:b.y1-2)+t]);return c;};
  P.forEach((p,j)=>{if(j!==i)for(const[x,y]of cells(p))S.tiles[x+','+y]={t:'zu',d:dir,p:id+'_'+j};});
  openLand(cells(P[i]||P[0]));S.exp=(S.exp||0)+1;}
/* Ein gesperrtes Stück kaufen */
function buyZu(id){const ks=zuCells(id);for(const k of ks)delete S.tiles[k];openLand(ks.map(k=>k.split(',').map(Number)));return ks.length;}
/* Gekaufte Felder zählen; ältere Stände: alles über die Startfläche 8×10 gilt als gekauft */
function countLand(){if(!Number.isFinite(S.land))S.land=Math.max(0,S.b.x1*(S.b.y1-S.b.y0)-80);}
/* Ältere Spielstände auf die größere Karte mit großen Gebäuden umziehen */
function migrate(){if(S.map===2)return;const old=S.tiles,big=[];S.tiles={};
  for(const k in old){const o=old[k];if(o.t==='shop'){o.slots=(o.slots||[]).slice();while(o.slots.length<SHOP.start)o.slots.push(null);}
    if(DIM(o)[0]>1)big.push([k,o]);else S.tiles[k]=o;}
  for(const[k,o]of big){const d=spotNear(k,DIM(o))||findSpot(DIM(o));if(d)S.tiles[d]=o;}
  S.genRows=0;S.map=2;}
/* Das Wohnhaus ist seit 05.12.2026 2×3 statt 2×2 groß. Passt es nicht mehr, wo es steht: eine Reihe höher,
   sonst Wege (ins Lager) und kleine Hindernisse in der neuen Reihe wegräumen, sonst der nächste freie Platz. */
function houseFit(){const k=Object.keys(S.tiles).find(q=>S.tiles[q].t==='house');if(!k)return;const d=DIM(S.tiles[k]),m=occMap(k),[x,y]=k.split(',').map(Number);
  const moveTo=n=>{if(n!==k){S.tiles[n]=S.tiles[k];delete S.tiles[k];}};
  if(fits(x,y,d,m))return;if(fits(x,y-1,d,m))return moveTo(x+','+(y-1));
  const low=[x+','+(y+2),(x+1)+','+(y+2)],own=low.map(c=>m[c]).filter(Boolean);
  if(y+3<=S.b.y1&&x+2<=S.b.x1&&own.every(q=>{const o=S.tiles[q];return o.t==='path'||(o.t==='obs'&&DIM(o)[0]===1);})){
    for(const q of own){const o=S.tiles[q];if(o.t==='path'){const a=wegArt(o);S.wege[a]=(S.wege[a]||0)+1;}delete S.tiles[q];}return;}
  let best=null,bd=1e9;for(let yy=S.b.y0;yy<S.b.y1;yy++)for(let xx=0;xx<S.b.x1;xx++)if(fits(xx,yy,d,m)){const e=Math.abs(xx-x)+Math.abs(yy-y);if(e<bd){bd=e;best=xx+','+yy;}}
  if(best)moveTo(best);}
function adopt(){const first=S.map!==2;if(!S.b)S.b={y0:0,y1:Math.max(rowsFor(S.level),S.genRows||0),x1:COLS};migrate();
  for(const k in S.tiles)if(S.tiles[k].t==='mail')delete S.tiles[k];
  countLand();
  /* Hofcafé: nur gültige Möbel im Raster, nur gültige Gäste */
  if(S.cafe){const c=S.cafe;if(typeof c!=='object'||Array.isArray(c))delete S.cafe;else{const f={};
    if(c.f&&typeof c.f==='object')for(const k in c.f){const[x,y]=k.split(',').map(Number);
      if(CAFE.furn[c.f[k]]&&Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<CAFE.cols&&y>=0&&y<CAFE.rows)f[x+','+y]=c.f[k];}
    c.f=f;const seen={};c.g=(Array.isArray(c.g)?c.g:[]).filter(g=>g&&typeof g.k==='string'&&CAFE.furn[f[g.k]]==='stuhl'&&!seen[g.k]&&(seen[g.k]=1)&&ITEM[g.w]&&Number.isInteger(g.p)&&g.p>=0&&g.p<18).slice(0,18);
    c.next=Number.isFinite(c.next)?c.next:0;}}
  /* Lager: nur gültige Gebäude und Gatter, Wege als Anzahl */
  S.lager=(Array.isArray(S.lager)?S.lager:[]).filter(o=>o&&typeof o==='object'&&((o.t==='m'&&MACH[o.kind])||(o.t==='pen'&&ANIMALS[o.animal]))).slice(0,100).map(o=>{
    if(o.t==='m'){o.queue=[];o.run=[];o.done={};delete o.end;}else{o.n=Math.max(1,Math.min(MAXANI,Math.floor(+o.n)||1));o.fed=(Array.isArray(o.fed)?o.fed:[]).map(n=>Math.max(0,Math.floor(+n)||0)).slice(0,MAXFEED);o.ready=0;o.end=0;}
    if('st' in o&&o.st!==2&&o.st!==3)delete o.st;return o;});
  /* Wege im Lager je Art; alte Spielstände hatten nur eine Zahl (Erdwege) */
  {const w=S.wege,n={};if(typeof w==='number')n.erde=w;else if(w&&typeof w==='object')for(const k in WEGE)n[k]=w[k];
    S.wege={};for(const k in WEGE){const v=Math.max(0,Math.floor(+n[k])||0);if(v)S.wege[k]=v;}}
  /* Futter im Trog muss eine Liste aus Tierzahlen sein (siehe tickPen) */
  for(const k in S.tiles){const o=S.tiles[k];if(o.t==='pen')o.fed=(Array.isArray(o.fed)?o.fed:[]).map(n=>Math.max(0,Math.floor(+n)||0)).slice(0,MAXFEED);
    if(o.t==='m'&&MACH[o.kind])machNorm(o);
    if(o.t==='path'&&'w' in o&&(o.w==='erde'||!WEGE[o.w]))delete o.w;
    if('st' in o&&((o.t!=='pen'&&o.t!=='m')||(o.st!==2&&o.st!==3)))delete o.st;}
  houseFit();if(S.haus!==undefined&&!HAUS[S.haus])delete S.haus;
  for(const t of['house','barn','board']){let hasIt=false;for(const k in S.tiles)if(S.tiles[k].t===t)hasIt=true;if(!hasIt){const d=findSpot(DIM({t}));if(d)S.tiles[d]={t};}}
  if(first){let my=4;for(const k in S.tiles){const y=+k.split(',')[1]+DIM(S.tiles[k])[1]-1;if(y>my)my=y;}S.genRows=Math.min(S.b.y1,my+1);}
  ensureLand();
  const base=S.nextOrderAt||now();delete S.nextOrderAt;S.orders=(S.orders||[]).filter(Boolean).slice(0,MAXORD);
  if(!S.orders.length)S.orders=[makeOrder(),makeOrder(),makeOrder()];
  for(let i=S.orders.length;i<MAXORD;i++)S.orders.push({next:base+(i-2)*10*MIN});}
/* ---------- Spielstand prüfen und auf die aktuelle Fassung bringen ----------
   Jeder Stand von außen (Browser-Speicher, Übertragungs-Code, Sicherungsdatei) läuft durch upgrade().
   Regeln für künftige Änderungen:
   - SAVE (der Speicher-Schlüssel) bleibt ab jetzt gleich, die Fassung steht nur im Feld v.
     (Einmal umbenannt: OLD_SAVE wird gelesen, solange unter SAVE noch nichts liegt, und bleibt als Kopie liegen.)
   - Ändert sich das Format, SAVE_V erhöhen und in MIGR einen Schritt von der alten Fassung eintragen.
   - IDs in data.js (Pflanzen, Waren, Gebäude …) nie umbenennen oder löschen, ohne einen MIGR-Schritt. */
const SAVE_V=6;
/* Frühere Freischalt-Level, nur für die Migration: OLD_LV bis November 2026 (MIGR 2 → 3),
   LV3 = Levelplan vom 04.12.2026, bevor die ersten Level gestreckt wurden (MIGR 3 → 4) */
const LV3='laden:1 weizen:1 mais:1 karotte:2 soja:3 zuckerrohr:6 kuerbis:10 kartoffel:15 erdbeere:22 tomate:27 a_huhn:1 a_kuh:3 a_schwein:8 a_schaf:19 a_ziege:32 t_apfel:4 t_kirsche:10 t_birne:19 t_pflaume:24 t_kakao:34 m_muehle:1 m_baeckerei:2 m_molkerei:4 m_zuckermuehle:7 m_popcorn:11 m_grill:13 m_kuchenofen:20 m_webstuhl:25 m_saftpresse:32 m_einkochen:9 m_schoko:39 r_hfutter:1 r_kfutter:3 r_sfutter:8 r_schfutter:19 r_zfutter:32 r_brot:2 r_maisbrot:5 r_sahne:4 r_butter:6 r_kaese:8 r_zkaese:35 r_zucker:7 r_sirup:13 r_keks:14 r_popcorn:11 r_bpopcorn:16 r_spiegelei:13 r_ofenkartoffel:16 r_kkuchen:20 r_kukuchen:22 r_schal:25 r_pullover:28 r_ksaft:32 r_tsaft:33 r_esaft:36 r_marmelade:23 r_muffin:9 r_apfelkuchen:12 r_kirschkuchen:17 r_schokomuffin:36 r_schokokuchen:40 r_apfelmus:9 r_kuerbissuppe:12 r_kirschmarmelade:14 r_kartoffeleintopf:18 r_birnenglas:20 r_pflaumenmus:26 r_schokomilch:37 r_schokolade:39 r_pralinen:40 r_bohneneintopf:29';
const OLD_LV='weizen:1 mais:1 karotte:3 soja:5 zuckerrohr:7 kuerbis:9 kartoffel:11 erdbeere:13 tomate:15 a_huhn:1 a_kuh:4 a_schwein:8 a_schaf:12 a_ziege:16 t_apfel:6 t_kirsche:9 t_birne:12 t_pflaume:14 t_kakao:17 m_muehle:1 m_baeckerei:2 m_molkerei:5 m_zuckermuehle:7 m_popcorn:9 m_grill:10 m_kuchenofen:12 m_webstuhl:14 m_saftpresse:16 m_einkochen:8 m_schoko:18 r_hfutter:1 r_kfutter:4 r_sfutter:8 r_schfutter:12 r_zfutter:16 r_brot:2 r_maisbrot:6 r_sahne:5 r_butter:6 r_kaese:8 r_zkaese:17 r_zucker:7 r_sirup:10 r_keks:10 r_popcorn:9 r_bpopcorn:11 r_spiegelei:10 r_ofenkartoffel:11 r_kkuchen:12 r_kukuchen:13 r_schal:14 r_pullover:15 r_ksaft:16 r_tsaft:16 r_esaft:17 r_marmelade:13 r_muffin:8 r_apfelkuchen:9 r_kirschkuchen:11 r_schokomuffin:17 r_schokokuchen:18 r_apfelmus:8 r_kuerbissuppe:9 r_kirschmarmelade:10 r_kartoffeleintopf:11 r_birnenglas:12 r_pflaumenmus:14 r_schokomilch:17 r_schokolade:18 r_pralinen:19 r_bohneneintopf:15';
const MIGR={
  /* 1 → 2: Futter im Trog war eine Zahl; jetzt merkt sich jede Portion, für wie viele Tiere sie reicht */
  1:s=>{for(const k in s.tiles){const o=s.tiles[k];if(o&&o.t==='pen'&&!Array.isArray(o.fed)){
    const f=Math.max(0,Math.min(MAXFEED,Math.floor(Number(o.fed)||0)));o.fed=Array(f).fill(o.n);}}},
  /* 2 → 3: Der Levelplan schiebt vieles auf spätere Level. Was der Hof schon freigeschaltet hatte, bleibt frei (s.frei). */
  2:s=>keepFree(s,OLD_LV),
  /* 3 → 4: Die ersten Level sind gestreckt (Level 1 nur Felder). Auch hier bleibt Freigeschaltetes frei. */
  3:s=>keepFree(s,LV3),
  /* Neue Höfe starteten bis Fassung 4 versehentlich mit v:1 und liefen so durch 2 und 3: Wer nach dem Strecken
     der ersten Level (05.12.2026, 06:25) neu angefangen hat, bekam Hühner, Futtermühle und Hofladen geschenkt. */
  4:s=>{if(s.st&&+s.st.seit>=1796448308000)delete s.frei;},
  /* 5 → 6: Zeitbänder. Bäume rechnen ab dem Pflanzzeitpunkt; damit reife Ernten nicht verschwinden, wird der
     Startpunkt so verschoben, dass Reifes und Fortschritt gleich bleiben. Felder, Tiere und Maschinen haben Endzeiten. */
  5:s=>{const alt={apfel:90,kirsche:150,brombeere:120},t=now();for(const k in s.tiles){const o=s.tiles[k];
    if(!o||o.t!=='tree'||!alt[o.kind]||!TREES[o.kind]||!Number.isFinite(o.start)||o.start>t)continue;
    const a=alt[o.kind],n=TREES[o.kind].t,e=t-o.start,r=Math.min(3,Math.floor(e/(a*MIN)));
    o.start=r>=3?t-3*n*MIN:t-(r+(e-r*a*MIN)/(a*MIN))*n*MIN;}}
};
function keepFree(s,table){const L=Number(s.level)||1,f=s.frei&&typeof s.frei==='object'&&!Array.isArray(s.frei)?s.frei:{};
  for(const x of table.split(' ')){const[k,v]=x.split(':');if(+v<=L&&!unlocked(newLv(k),k,{level:L}))f[k]=1;}
  if(Object.keys(f).length)s.frei=f;}
/* Spielstände enthalten nur Zahlen, Wahrheitswerte, null und kurze Texte aus Buchstaben, Ziffern und
   wenigen Satzzeichen. Alles andere (z. B. spitze Klammern) wird abgelehnt: so kann ein präparierter
   Code kein Skript in die Seite schleusen. */
const SAFE_TXT=/^[\p{L}\p{N} _,.:\-]{0,80}$/u, BAD_KEY=new Set(['__proto__','constructor','prototype']);
function safeData(x,d){if(d>12)return false;if(x===null||typeof x==='boolean')return true;
  if(typeof x==='number')return Number.isFinite(x);if(typeof x==='string')return SAFE_TXT.test(x);
  if(typeof x!=='object')return false;
  if(Array.isArray(x))return x.length<=500&&x.every(v=>safeData(v,d+1));
  const ks=Object.keys(x);if(ks.length>2000)return false;
  return ks.every(k=>!BAD_KEY.has(k)&&SAFE_TXT.test(k)&&safeData(x[k],d+1));}
/* ---------- Mehrere Spieler auf einem Gerät ----------
   Liste unter sonnenacker-spieler: [{id, n: Name, b: Bild = Nummer eines Dorfbewohners}].
   Spieler 1 speichert unter SAVE_BASE (wie vor der Spielerauswahl), alle anderen unter SAVE_BASE-<id>.
   Wer spielt, steht für diese Sitzung in sessionStorage; beim nächsten Start der App wird neu gefragt,
   sobald es mehr als einen Spieler gibt. Spieler 1 lässt sich nicht entfernen. */
const PL_KEY=SAVE_BASE+'-spieler',PL_LAST=SAVE_BASE+'-zuletzt',PL_NOW=SAVE_BASE+'-aktiv',PL_MAX=8;
const PL_NAME=/^[\p{L}\p{N} .\-]{1,16}$/u;
function players(){let a=null;try{a=JSON.parse(localStorage.getItem(PL_KEY));}catch(e){}
  a=(Array.isArray(a)?a:[]).filter(p=>p&&Number.isInteger(p.id)&&p.id>=1&&p.id<1000&&typeof p.n==='string'&&PL_NAME.test(p.n))
    .map(p=>({id:p.id,n:p.n,b:Number.isInteger(p.b)&&p.b>=0&&p.b<18?p.b:0}));
  if(!a.some(p=>p.id===1))a.unshift({id:1,n:'Spieler 1',b:0});
  return a.slice(0,PL_MAX);}
function savePlayers(a){try{localStorage.setItem(PL_KEY,JSON.stringify(a));}catch(e){}}
const saveKey=id=>id===1?SAVE_BASE:SAVE_BASE+'-'+id;
const PID=(()=>{let id=1;try{id=+sessionStorage.getItem(PL_NOW)||+localStorage.getItem(PL_LAST)||1;}catch(e){}return players().some(p=>p.id===id)?id:1;})();
const SAVE=saveKey(PID);
const me=()=>players().find(p=>p.id===PID);
function mustChoose(){try{return players().length>1&&!sessionStorage.getItem(PL_NOW);}catch(e){return false;}}
function markPlayer(id){try{sessionStorage.setItem(PL_NOW,id);localStorage.setItem(PL_LAST,id);}catch(e){}}

/* Gibt {s} zurück oder {err:'kaputt'|'unsicher'|'neuer'} */
function upgrade(s){
  if(!s||typeof s!=='object'||Array.isArray(s)||!s.tiles||typeof s.tiles!=='object'||typeof s.v!=='number')return{err:'kaputt'};
  if(!safeData(s,0))return{err:'unsicher'};
  if(s.v>SAVE_V)return{err:'neuer'};
  while(s.v<SAVE_V){if(!MIGR[s.v])return{err:'kaputt'};MIGR[s.v](s);s.v++;}
  if(!s.items||typeof s.items!=='object')s.items={};
  return{s};}
/* Text (JSON oder Übertragungs-Code) → Spielstand-Objekt oder null */
function parseSave(txt){txt=String(txt||'').trim();if(!txt)return null;
  try{return JSON.parse(txt);}catch(e){}
  try{return JSON.parse(decodeURIComponent(escape(atob(txt))));}catch(e){}return null;}
/* Übernimmt einen fremden Stand. Klappt etwas nicht, bleibt der bisherige Hof unverändert. */
function takeOver(c){const r=upgrade(c);if(r.err)return r.err;const old=S;
  try{S=r.s;delete S.fresh;adopt();tickAll();buildMap();render();}catch(e){S=old;buildMap();render();return'kaputt';}
  return null;}

/* Speichern. Konnte ein vorhandener Stand nicht gelesen werden, wird nie darübergeschrieben. */
let saveBlocked=false,loadProblem=null;
function loadLocal(){let j=null;try{j=localStorage.getItem(SAVE)||(PID===1?localStorage.getItem(OLD_SAVE):null);}catch(e){return null;}if(!j)return null;
  const r=upgrade(parseSave(j));if(!r.err)return r.s;
  keepRaw(j);saveBlocked=true;loadProblem=r.err;return null;}
/* Unlesbaren Stand unter eigenem Schlüssel aufheben, ohne frühere Sicherungen zu überschreiben */
function keepRaw(j){try{const k=SAVE+'-gesichert';if(localStorage.getItem(k)!==j)localStorage.setItem(k+(localStorage.getItem(k)?'-'+now():''),j);}catch(e){}}
function saveLocal(){if(saveBlocked)return;try{localStorage.setItem(SAVE,JSON.stringify(S));}catch(e){}}
function save(user){if(user)delete S.fresh;if(S.fresh)return;S.savedAt=now();saveLocal();}
/* Läuft das Spiel in einem zweiten Fenster und speichert dort einen neueren Stand, nicht mehr von hier aus
   überschreiben. (Nur neuere Stände zählen: beim Neuladen speichert die alte Seite noch einmal ihren Stand.) */
window.addEventListener('storage',e=>{if(e.key!==SAVE||saveBlocked||!e.newValue)return;let o=null;try{o=JSON.parse(e.newValue);}catch(x){}
  if(!o||!((o.savedAt||0)>(S.savedAt||0)))return;saveBlocked=true;
  openSheet('Spiel ist noch woanders offen',()=>'<p>Dein Hof wurde gerade in einem anderen Fenster gespeichert. Damit nichts verloren geht, speichert dieses Fenster nicht mehr.</p><div class="acts"><button class="btn" data-a="reload">Neu laden</button></div>',true,true);});

/* ---------- Zeit: alles rechnet mit Endzeitpunkten, läuft also auch bei geschlossener Seite weiter ---------- */
/* o.fed: eine Zahl je Portion im Trog = Tiere, für die sie bezahlt wurde. Später gekaufte Tiere lassen sich mit
   „Nachfüttern“ in die schon vorgelegten Portionen nehmen (penShort = fehlendes Futter dafür). */
const penShort=o=>o.fed.reduce((s,f)=>s+Math.max(0,o.n-f),0);
/* Ausbaustufe eines Gebäudes oder Gatters (Feld st, fehlt = 1) */
const stage=o=>o.st===2||o.st===3?o.st:1;
const upgKey=o=>o.t==='pen'?'a_'+o.animal:'m_'+o.kind;
const stageImg=(base,o)=>{const s=stage(o),id=base+'_'+s;return s>1&&ASSETS.has(id)?id:base;};
function nextStage(o){const u=UPG[upgKey(o)],s=stage(o);if(!u||s>=3)return null;const lv=u[s-1];return{s:s+1,lv,c:lv*UPG_PRICE[s+1]};}
/* Dauer in Minuten mit Ausbaustufe, auf Sekunden gerundet, mindestens 10 Sekunden.
   Lange Sachen (ab 3 Stunden) werden durch Ausbau nie kürzer als 3 Stunden: sonst landen sie in der Mitte (Zeitbänder). */
const LANG_MIN=180;
const prodMin=(o,m)=>{const sp=o&&o.t==='pen'?UPG_SPEED[stage(o)]:1,r=Math.max(1/6,Math.round(m*sp*60)/60);return m>=LANG_MIN?Math.max(LANG_MIN,r):r;};
function tickPen(o,t){const d=prodMin(o,ANIMALS[o.animal].t)*MIN;let ch=false;while(o.fed.length&&t>=o.end){o.ready+=o.fed.shift();o.end+=d;ch=true;}return ch;}
/* Gebäude: o.run = was gerade gleichzeitig läuft ({r: Rezept, end}), o.queue = was wartet; zusammen höchstens MAXQ.
   So viele Plätze arbeiten gleichzeitig, wie die Ausbaustufe angibt. Wird ein Platz frei, beginnt dort sofort das
   nächste aus der Warteschlange, auch wenn das Spiel zu war (gerechnet ab dem Ende des vorigen). */
const slots=o=>stage(o);
const machEnd=o=>Math.min(...o.run.map(j=>j.end));
function machFill(o,t){while(o.run.length<slots(o)&&o.queue.length){const r=o.queue.shift();o.run.push({r,end:t+prodMin(o,REC[r].t)*MIN});}}
function tickMach(o,t){let ch=false;for(;;){let i=-1;o.run.forEach((j,n)=>{if(j.end<=t&&(i<0||j.end<o.run[i].end))i=n;});if(i<0)break;
  const j=o.run[i];o.done[j.r]=(o.done[j.r]||0)+REC[j.r].q;
  if(o.queue.length){const r=o.queue.shift();o.run[i]={r,end:j.end+prodMin(o,REC[r].t)*MIN};}else o.run.splice(i,1);ch=true;}return ch;}
/* Ältere Stände hatten nur queue (das erste lief bis o.end); prüfen und auf run/queue bringen */
function machNorm(o){const t=now();if(!Array.isArray(o.run)){const q=Array.isArray(o.queue)?o.queue.filter(r=>REC[r]):[];o.run=[];
    if(q.length)o.run.push({r:q.shift(),end:Number.isFinite(o.end)?o.end:t});o.queue=q;}
  o.run=o.run.filter(j=>j&&REC[j.r]&&Number.isFinite(j.end)).slice(0,3);o.queue=(Array.isArray(o.queue)?o.queue:[]).filter(r=>REC[r]);delete o.end;
  if(!o.done||typeof o.done!=='object'||Array.isArray(o.done))o.done={};o.queue=o.queue.slice(0,Math.max(0,MAXQ-o.run.length));tickMach(o,t);machFill(o,t);}
function orderable(){/* nur Freigeschaltetes, Waren aus Gebäuden nur, wenn das Gebäude steht */
  const own={};for(const k in S.tiles){const o=S.tiles[k];if(o.t==='pen')own['a_'+o.animal]=1;else if(o.t==='m')own['m_'+o.kind]=1;else if(o.t==='tree')own['t_'+o.kind]=1;}
  const a=[];for(const k in CROPS)if(unlocked(CROPS[k].lv,k))a.push([k,'c']);
  for(const k in ANIMALS)if(own['a_'+k])a.push([ANIMALS[k].out,'g']);
  for(const k in TREES)if(own['t_'+k])a.push([k,'g']);
  for(const k in WOOD)if(unlocked(WOOD[k].lv,'w_'+k))a.push([WOOD[k].out,'x']);  /* Stämme: nur als Zutat, nicht selbst bestellt */
  for(const k in REC)if(unlocked(REC[k].lv,'r_'+k)&&!REC[k].feed&&!REC[k].moebel&&!REC[k].cafe&&own['m_'+REC[k].m]&&Object.keys(REC[k].in).every(i=>CROPS[i]||a.some(x=>x[0]===i)))a.push([k,'p']);return a;}
function makeOrder(){const pool=orderable().filter(x=>x[1]!=='x');const r=Math.random();let cnt=r<.5?1:r<.85?2:3;cnt=Math.min(cnt,pool.length);
  const need={};let total=0;while(Object.keys(need).length<cnt){const[p,ty]=pool[rnd(0,pool.length-1)];if(need[p])continue;
    const q=ty==='c'?rnd(4,10):ty==='g'?rnd(2,5):rnd(1,3);need[p]=q;total+=q*ITEM[p].v;}
  const coins=Math.round(total*1.3)+3;return{need,coins,xp:Math.round(coins*ORDER_XP)+2};}
function tickOrders(t){let ch=false;S.orders.forEach((o,i)=>{if(o.next!=null&&t>=o.next){S.orders[i]=makeOrder();ch=true;}});return ch;}
function tickAll(){const t=now();let ch=false;if(S.job&&t>=S.job.end){const o=S.tiles[S.job.k];if(o&&o.t==='obs')o.done=1;S.job=null;ch=true;}for(const k in S.tiles){const o=S.tiles[k];if(o.t==='pen')ch=tickPen(o,t)||ch;else if(o.t==='m')ch=tickMach(o,t)||ch;}
  ch=tickOrders(t)||ch;if(typeof tickCafe==='function')ch=tickCafe(t)||ch;return ch;}

/* ---------- Level ---------- */
/* Was mit Level l neu dazukommt (ohne das, was der Hof schon vor dem Levelplan hatte) */
function unlocksAt(l){const a=[],fr=k=>!!(S.frei&&S.frei[k]);if(SHOP.lv===l&&!fr('laden'))a.push(['m_laden',SHOP.n]);
  for(const[sl,n]of CAFE.seats)if(sl===l)a.push(['hofcafe',sl===CAFE.lv?CAFE.n:CAFE.n+': '+n+' Sitzplätze']);for(const k in CROPS)if(CROPS[k].lv===l&&!fr(k))a.push([k,CROPS[k].n]);
  for(const k in ANIMALS)if(ANIMALS[k].lv===l&&!fr('a_'+k))a.push([k,ANIMALS[k].pen]);
  for(const k in TREES)if(TREES[k].lv===l&&!fr('t_'+k))a.push([k+'_bf',TREES[k].tn]);
  for(const k in WOOD)if(WOOD[k].lv===l&&!fr('w_'+k))a.push([k,WOOD[k].n+' (Waldbaum)']);
  for(const k in MACH)if(MACH[k].lv===l&&!fr('m_'+k))a.push(['m_'+k,MACH[k].n]);
  for(const k in REC)if(REC[k].lv===l&&MACH[REC[k].m].lv<l&&!fr('r_'+k))a.push([k,REC[k].n]);
  for(const k in UPG)UPG[k].forEach((v,i)=>{if(v!==l)return;const id=k.slice(2),pen=k[0]==='a';
    a.push([(pen?'gatter_'+id:'m_'+id)+'_'+(i+2),(pen?ANIMALS[id].pen:MACH[id].n)+': Stufe '+(i+2)]);});
  return a;}
function addXp(n){S.xp+=n;dayAdd(0,n);let ups=[];while(S.xp>=xpNeed(S.level)){S.xp-=xpNeed(S.level);S.level++;S.coins+=20*S.level;ups.push(S.level);}
  if(ups.length){const l=ups[ups.length-1];let u=[];for(const x of ups)u=u.concat(unlocksAt(x));const bonus=ups.reduce((s,x)=>s+20*x,0);
    setTimeout(()=>openSheet('Level '+l+' erreicht',()=>`<p>Glückwunsch! Du bekommst <b>${bonus} Münzen</b>.</p>`+
      (u.length?`<p><b>Neu für dich:</b></p><div class="grid">${u.map(x=>`<div class="cell">${ic(x[0])}${x[1]}</div>`).join('')}</div>`:'')+
      '<p class="hint">Schließen mit dem ✕ oben rechts.</p>',false,true),350);}}
