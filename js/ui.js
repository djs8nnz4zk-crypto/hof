"use strict";
/* Sonnenacker · Bottom-Sheets und Aktionen (ACT) */

/* ---------- Bottom-Sheets ---------- */
let sheetFn=null,sheetStatic=false,sheetModal=false;
function openSheet(title,fn,stat,modal){sheetFn=fn;sheetStatic=!!stat;sheetModal=!!modal;$('#sheetBody')._h=null;$('#sheetTitle').textContent=title;$('#sheetBody').scrollTop=0;drawSheet();$('#ov').classList.add('on');}
function drawSheet(){if(!sheetFn)return;const b=$('#sheetBody'),h=sheetFn();if(b._h===h)return;const neu=b._h==null;b._h=h;const st=b.scrollTop;if(neu)b.innerHTML=h;else morph(b,h);b.scrollTop=st;}
function closeSheet(){if($('#sheet').classList.contains('nox'))return;sheetFn=null;$('#ov').classList.remove('on');if(playAsk)setTimeout(askPlay,0);}
$('#sheetX').addEventListener('click',closeSheet);
$('#ov').addEventListener('click',e=>{if(e.target.id==='ov'&&!sheetModal)closeSheet();});
function needs(inp,mult){return Object.keys(inp).map(i=>{const n=inp[i]*(mult||1);return`<span class="need ${have(i)>=n?'ok':'no'}">${ic(i)} ${have(i)}/${n} ${ITEM[i].n}</span>`;}).join('');}
function fieldCost(){let n=0;for(const k in S.tiles)if(S.tiles[k].t==='field')n++;return 8+2*n;}

let buildCat='land';
const BUILD_CATS=[['land','Felder'],['tiere','Tiere'],['baeume','Bäume'],['gebaeude','Gebäude']];
/* Lager: abgebaute Gebäude und Gatter (S.lager, so wie sie standen) und Wege (S.wege, Anzahl). Aufstellen kostet nichts. */
const lagerName=o=>o.t==='pen'?ANIMALS[o.animal].pen:MACH[o.kind].n;
const lagerIc=o=>o.t==='pen'?o.animal:'m_'+o.kind;
function lagerSub(o){const st=stage(o)>1?' · Ausbaustufe '+stage(o):'';return o.t==='pen'?o.n+' '+(o.n===1?ANIMALS[o.animal].n:ANIMALS[o.animal].pl)+(o.fed.length?', '+o.fed.length+' Portionen im Trog':'')+st:'Leer, bereit zum Arbeiten'+st;}
function openBuild(){if(buildCat==='lager'&&!(S.lager||[]).length)buildCat='land';openSheet('Bauen',()=>{
  const cats=(S.lager||[]).length?[['lager','Lager'],...BUILD_CATS]:BUILD_CATS;
  let h='<div class="seg">'+cats.map(([k,n])=>`<button class="${buildCat===k?'on':''}" data-a="bcat" data-v="${k}">${n}</button>`).join('')+'</div>';
  const row=(id,name,sub,cost,lv,act,key)=>{const lock=!unlocked(lv,key);return`<div class="row" ${lock?'style="opacity:.55"':''}>${ic(id)}<div class="tx"><b>${name}</b><small>${lock?'ab Level '+lv:sub}</small></div>${lock?'':`<button class="btn ${S.coins<cost?'off':''}" data-a="build" data-v="${act}">${cost} Münzen</button>`}</div>`;};
  if(buildCat==='lager'){h+=(S.lager||[]).map((o,i)=>`<div class="row">${ic(lagerIc(o))}<div class="tx"><b>${lagerName(o)}</b><small>${lagerSub(o)}</small></div><button class="btn" data-a="build" data-v="lager:${i}">Aufstellen</button></div>`).join('');
    h+='<p class="hint">Was du abgebaut hast, wartet hier. Aufstellen kostet nichts.</p>';}
  if(buildCat==='land'){h+=row('weizen','Feld','Zum Säen und Ernten',fieldCost(),1,'field');
    for(const k in WEGE){const W=WEGE[k],n=S.wege[k]||0;
      h+=n?`<div class="row">${ic(W.img)}<div class="tx"><b>${W.n}</b><small>${n} im Lager, danach ${W.c} Münzen pro Stück</small></div><button class="btn" data-a="build" data-v="path:${k}">Legen</button></div>`
        :row(W.img,W.n,k==='erde'?'Zum Gestalten, zum Beispiel zum Hofladen':'Zum Gestalten',W.c,1,'path:'+k);}
    h+='<p class="hint">Mehr Land kaufst du über die Plus-Knöpfe am Rand des Hofs.</p>';}
  if(buildCat==='tiere')for(const k in ANIMALS){const a=ANIMALS[k];h+=row(k,a.pen,'Gatter mit 2 Tieren, Platz für '+MAXANI+'. Liefert '+ITEM[a.out].n,a.pc,a.lv,'pen:'+k,'a_'+k);}
  if(buildCat==='baeume'||buildCat==='tiere')for(const k of Object.keys(TREES).sort((x,y)=>TREES[x].lv-TREES[y].lv)){const T=TREES[k];if((T.cat==='tiere')!==(buildCat==='tiere'))continue;h+=row(k+'_bf',T.tn,'Trägt alle '+dur(T.t)+' 3 '+T.n+', immer wieder',T.c,T.lv,'tree:'+k,'t_'+k);}
  if(buildCat==='baeume')for(const k in WOOD){const W=WOOD[k];h+=row(k,W.n+' (Waldbaum)','Wächst in '+dur(W.t)+' heran, gibt beim Fällen '+W.q+' '+ITEM[W.out].n+'. Wächst nicht nach.',W.c,W.lv,'wald:'+k,'w_'+k);}
  if(buildCat==='gebaeude'){h+=row('m_laden',SHOP.n,'Regal füllen, das Dorf kauft ein',SHOP.c,SHOP.lv,'shop','laden');
    for(const k of Object.keys(MACH).sort((x,y)=>MACH[x].lv-MACH[y].lv)){const m=MACH[k];const rs=Object.keys(REC).filter(r=>REC[r].m===k).sort((x,y)=>REC[x].lv-REC[y].lv).map(r=>REC[r].n).slice(0,3).join(', ');h+=row('m_'+k,m.n,rs,m.c,m.lv,'m:'+k,'m_'+k);}
    if(Object.values(S.tiles).some(o=>o.t==='cafe'))h+=`<div class="row">${ic('hofcafe')}<div class="tx"><b>${CAFE.n}</b><small>Steht schon auf deinem Hof</small></div></div>`;
    else h+=row('hofcafe',CAFE.n,'Gäste bewirten, mit 2 Tischen und 4 Stühlen',CAFE.c,CAFE.lv,'cafe','cafe');}
  if(buildCat!=='land')h+='<p class="hint">Gatter und Gebäude brauchen 2×2 freie Felder. Umstellen geht später jederzeit.</p>';
  return h;});}
function openCrops(){openSheet('Was säen?',()=>{
  let h='<div class="grid">';for(const k in CROPS){const c=CROPS[k],lock=!unlocked(c.lv,k);
    h+=`<button class="cell ${lock?'lock':''}" data-a="${lock?'locked':'plant'}" data-v="${k}">${ic(k)}${c.n}<b>${lock?'Level '+c.lv:dur(c.t)}</b></button>`;}
  return h+`</div><p class="hint">Jedes Feld bringt 2 Stück. Nichts verdirbt, die Ernte wartet auf dich.</p><div class="acts"><button class="btn sec" data-a="move">Feld umstellen</button></div>`;});}
function openPen(){abArm=false;const o0=S.tiles[cur];openSheet(ANIMALS[o0.animal].pen,()=>{const o=S.tiles[cur],a=ANIMALS[o.animal],t=now();
  let h=`<div class="row">${ic(o.animal)}<div class="tx"><b>${o.n} ${o.n===1?a.n:a.pl}</b><small>${ITEM[a.out].n} alle ${dur(prodMin(o,a.t))} pro Fütterung</small></div></div>`;
  h+=`<p>Im Trog: <b>${o.fed.length} von ${MAXFEED}</b> Portionen${o.fed.length?' · nächste '+ITEM[a.out].n+' in '+fmt(o.end-t):''}</p>`;
  h+=`<p>${needs({[a.feed]:o.n})}</p>`;
  const kurz=penShort(o);if(kurz)h+=`<p class="hint">Nicht alle Tiere fressen bei den Portionen im Trog mit. Nachfüttern kostet ${kurz} ${ITEM[a.feed].n}, du hast ${have(a.feed)}.</p>`;
  h+=`<div class="acts"><button class="btn ${o.fed.length>=MAXFEED||!can({[a.feed]:o.n})?'off':''}" data-a="feed">Füttern</button>`;
  if(kurz)h+=`<button class="btn ${have(a.feed)?'':'off'}" data-a="nachfeed">Nachfüttern</button>`;
  if(o.ready)h+=`<button class="btn" data-a="cpen">${o.ready} ${ITEM[a.out].n} einsammeln</button>`;
  if(o.n<MAXANI)h+=`<button class="btn sec ${S.coins<a.ac?'off':''}" data-a="buyani">${a.n} kaufen · ${a.ac} Münzen</button>`;
  h+=`<button class="btn sec" data-a="move">Umstellen</button>${abBtn()}</div>`+upgRow(o);
  return h+`<p class="hint">${ITEM[a.feed].n} stellst du in der Futtermühle her. Du kannst bis zu ${MAXFEED} Portionen vorlegen, dann arbeiten die Tiere auch weiter, wenn du länger weg bist.</p>`;});}
function openMach(){abArm=false;const o0=S.tiles[cur];openSheet(MACH[o0.kind].n,()=>{const o=S.tiles[cur],t=now();
  const all=[...o.run.map(j=>j.r),...o.queue],n=slots(o);let h='<div class="q">';for(let i=0;i<MAXQ;i++){const r=all[i];h+=`<span class="${r?(i<o.run.length?'f on':'f'):''}">${r?ic(r):''}</span>`;}
  h+=`</div><p>${o.run.length?'In Arbeit: '+o.run.map(j=>'<b>'+ITEM[j.r].n+'</b> noch '+fmt(j.end-t)).join(' · ')+'<br>'+all.length+' von '+MAXQ+' Aufträgen belegt':'Die Maschine ist frei. Du kannst bis zu '+MAXQ+' Aufträge einreihen.'}</p>`+
    (n>1?`<p class="hint">Hier arbeiten ${n} Sachen gleichzeitig.</p>`:'');
  const dn=Object.keys(o.done);if(dn.length)h+=`<div class="acts"><button class="btn" data-a="cmach">Einsammeln: ${dn.map(r=>o.done[r]+'× '+ITEM[r].n).join(', ')}</button></div>`;
  for(const k of Object.keys(REC).sort((x,y)=>REC[x].lv-REC[y].lv)){const r=REC[k];if(r.m!==o.kind)continue;const lock=!unlocked(r.lv,'r_'+k);
    h+=`<div class="row" ${lock?'style="opacity:.55"':''}>${ic(k)}<div class="tx"><b>${r.q>1?r.q+'× ':''}${r.n} · ${dur(prodMin(o,r.t))}</b><small>${lock?'ab Level '+r.lv:needs(r.in)}</small></div>${lock?'':`<button class="btn ${can(r.in)&&o.run.length+o.queue.length<MAXQ?'':'off'}" data-a="make" data-v="${k}">Los</button>`}</div>`;}
  return h+`<div class="acts"><button class="btn sec" data-a="move">Umstellen</button>${abBtn()}</div>`+upgRow(o);});}
const abBtn=()=>`<button class="btn ${abArm?'red':'sec'}" data-a="abbau">${abArm?'Wirklich abbauen?':'Abbauen ins Lager'}</button>`;
/* Ausbau: eine ruhige Zeile unten im Fenster von Gebäude oder Gatter */
function upgRow(o){if(!UPG[upgKey(o)])return'';const s=stage(o),n=nextStage(o),pc=x=>Math.round((1-UPG_SPEED[x])*100)+' %',m=o.t==='m';
  const was=x=>m?x+' Sachen gleichzeitig':'alles '+pc(x)+' schneller';
  if(!n)return`<p class="hint">Ausbaustufe 3 von 3: ${m?'Hier arbeiten 3 Sachen gleichzeitig.':'Hier geht alles '+pc(3)+' schneller, Langes dauert aber mindestens 3 Stunden.'}</p>`;
  const lock=S.level<n.lv,img=o.t==='pen'?'gatter_'+o.animal+'_'+n.s:'m_'+o.kind+'_'+n.s;
  return`<div class="row" ${lock?'style="opacity:.55"':''}>${ic(img)}<div class="tx"><b>Ausbaustufe ${s} von 3</b><small>${lock?'Stufe '+n.s+' ab Level '+n.lv:'Stufe '+n.s+': '+was(n.s)+' · '+n.c+' Münzen'}</small></div>${lock?'':`<button class="btn ${S.coins<n.c?'off':''}" data-a="upg">Ausbauen</button>`}</div>`;}
let ordSel=null;
function openOrders(){ordSel=null;openSheet('Auftragstafel',()=>{const t=now();
  let h='<div class="board">';S.orders.forEach((o,i)=>{
    if(!o.need)h+=`<div class="note wait">${o.done?'<b class="tick">✓</b>':''}<small>neuer Auftrag in ${fmt(o.next-t)}</small></div>`;
    else h+=`<button class="note ${can(o.need)?'ok':''} ${ordSel===i?'on':''}" data-a="osel" data-v="${i}">${Object.keys(o.need).map(id=>`<span class="nd">${ic(id)}<i class="${have(id)>=o.need[id]?'y':'n'}">${Math.min(have(id),o.need[id])}/${o.need[id]}</i></span>`).join('')}<b>${COIN()} ${o.coins}</b></button>`;});
  h+='</div>';const o=ordSel!=null?S.orders[ordSel]:null;
  if(o&&o.need)h+=`<p>${needs(o.need)}</p><p>Lohn: <b>${o.coins} Münzen</b> und ${o.xp} Erfahrung</p><div class="acts"><button class="btn ${can(o.need)?'':'off'}" data-a="deliver" data-v="${ordSel}">Liefern</button><button class="btn sec" data-a="discard" data-v="${ordSel}">Zettel abnehmen</button></div>`;
  else h+='<p class="hint">Tippe einen Zettel an. Aufträge laufen nie ab. Für jeden erledigten oder abgenommenen Zettel hängt nach einer Weile ein neuer da.</p>';
  return h+'<div class="acts"><button class="btn sec" data-a="move">Tafel umstellen</button></div>';});}
/* Scheune: feste Reihenfolge, alles bis zum aktuellen Level erscheint, auch mit 0 */
function storeGroups(){const g=[['Feldfrüchte',[]],['Tierprodukte',[]],['Obst',[]],['Holz',[]],['Futter',[]],['Verarbeitete Waren',[]]];
  const put=(n,id,lv,key)=>{if(unlocked(lv,key)||have(id)>0)g[n][1].push(id);};
  for(const k in CROPS)put(0,k,CROPS[k].lv,k);
  for(const a in ANIMALS)put(1,ANIMALS[a].out,ANIMALS[a].lv,'a_'+a);
  for(const k in TREES)put(TREES[k].cat==='tiere'?1:2,k,TREES[k].lv,'t_'+k);
  for(const k in WOOD)put(3,WOOD[k].out,WOOD[k].lv,'w_'+k);
  for(const k in REC)put(REC[k].feed?4:5,k,REC[k].lv,'r_'+k);
  return g.filter(x=>x[1].length);}
function openStore(){openSheet('Scheune',()=>
  storeGroups().map(([t,ids])=>`<p class="gh">${t}</p><div class="grid">`+ids.map(i=>`<div class="cell ${have(i)?'':'zero'}">${ic(i)}${ITEM[i].n}<b>${have(i)}</b></div>`).join('')+'</div>').join('')+
  '<p class="hint">Die Scheune ist unbegrenzt. Überschüsse verkaufst du im Hofladen.</p><div class="acts"><button class="btn sec" data-a="move">Scheune umstellen</button></div>');}
function openTree(){openSheet(TREES[S.tiles[cur].kind].tn,()=>{const o=S.tiles[cur],T=TREES[o.kind],t=now(),r=treeReady(o,t);
  return`<div class="row">${ic(o.kind)}<div class="tx"><b>3 ${T.n} alle ${dur(T.t)}</b><small>${r?r*3+' Stück sind reif':'Nächste Ernte in '+fmt(o.start+T.t*MIN-t)}</small></div></div>
  <p class="hint">${T.cat==='tiere'?'Die Bienen brauchen kein Futter und sammeln':'Es trägt immer wieder und sammelt'} bis zu 3 Ernten, wenn du länger weg bist.</p><div class="acts"><button class="btn sec" data-a="move">Umstellen</button></div>`;});}
function openWald(){openSheet(WOOD[S.tiles[cur].kind].n,()=>{const o=S.tiles[cur],W=WOOD[o.kind];
  return`<div class="row">${ic(W.out)}<div class="tx"><b>${W.q} ${ITEM[W.out].n} beim Fällen</b><small>Fertig gewachsen in ${fmt(o.end-now())}</small></div></div>
  <p class="hint">Waldbäume wachsen einmal heran. Nach dem Fällen ist der Platz frei, dann pflanzt du neu.</p><div class="acts"><button class="btn sec" data-a="move">Umstellen</button></div>`;});}
let shopPick=null,shopSel=null;
function openShop(){shopPick=null;shopSel=null;openSheet(SHOP.n,()=>{const o=S.tiles[cur],t=now();
  let h='<p class="hint">Tippe eine Kiste an, um sie zu füllen. In jede passen bis zu '+SHOP.per+' Stück. Leute aus dem Dorf kaufen kistenweise zum vollen Warenwert, auch wenn du weg bist.</p><div class="grid">';
  o.slots.forEach((x,i)=>{
    if(!x)h+=`<button class="crate ${shopSel===i?'on':''}" data-a="ssel" data-v="${i}"><span class="plus">+</span><small>leer</small></button>`;
    else if(t>=x.sellAt)h+=`<button class="crate sold" data-a="scollect"><b>+${x.price}</b><small>${x.buyer}</small></button>`;
    else h+=`<button class="crate ${shopSel===i?'on':''}" data-a="ssel" data-v="${i}">${ic(x.id)}<b>${x.n}×</b></button>`;});
  if(o.slots.length<SHOP.max)h+=`<button class="crate add" data-a="sadd"><span class="plus">+</span><small>neue Kiste<br>${crateCost(o)} Münzen</small></button>`;
  h+='</div>';const x=shopSel!=null?o.slots[shopSel]:null;
  if(x&&t<x.sellAt)h+=`<p>${x.n}× ${ITEM[x.id].n} für ${x.price} Münzen</p><div class="acts"><button class="btn sec" data-a="sback">Zurück ins Lager</button></div>`;
  else if(shopSel!=null&&!x){const ids=Object.keys(ITEM).filter(i=>have(i)>0&&ITEM[i].v>0);
    h+=ids.length?'<p><b>Was soll in die Kiste?</b></p><div class="grid">'+ids.map(i=>`<button class="cell ${shopPick===i?'on':''}" data-a="spick" data-v="${i}">${ic(i)}${ITEM[i].n}<b>${have(i)}</b></button>`).join('')+'</div>':'<p class="hint">Im Lager ist gerade nichts zum Verkaufen.</p>';
    if(shopPick&&have(shopPick)){const mx=Math.min(SHOP.per,have(shopPick));const ns=[1,5,10].filter(n=>n<mx).concat([mx]);
      h+='<div class="acts">'+ns.map(n=>`<button class="btn" data-a="sput" data-v="${n}">${n}× · ${n*ITEM[shopPick].v} Münzen</button>`).join('')+'</div>';}}
  return h+'<div class="acts"><button class="btn sec" data-a="move">Umstellen</button></div>';});}
/* Tempo: Erfahrung heute und im Schnitt der letzten 7 Spieltage (ohne heute, solange es frühere gibt) */
function tempo(row){const t=(S.st&&S.st.tag)||{},k=dayKey(),ks=Object.keys(t).filter(x=>x!==k).sort().slice(-7),h=(t[k]||[0,0]);
  let r=row('Erfahrung heute',h[0]||0)+row('Münzen heute',h[1]||0);if(!ks.length)return r;
  const xp=Math.round(ks.reduce((s,x)=>s+(+t[x][0]||0),0)/ks.length),mz=Math.round(ks.reduce((s,x)=>s+(+t[x][1]||0),0)/ks.length);
  return r+row('Erfahrung pro Spieltag',xp)+row('Münzen pro Spieltag',mz);}
function openHouse(){resetArm=false;openSheet('Dein Wohnhaus',()=>{const z=S.st||{},d=z.seit?new Date(z.seit).toLocaleDateString('de-DE'):'heute';
  const row=(a,b)=>`<div class="row"><div class="tx">${a}</div><b>${b}</b></div>`;
  const lb=S.lastBackup?new Date(S.lastBackup).toLocaleDateString('de-DE'):'noch keine';
  const p=me(),many=players().length>1;
  return`<div class="row">${ic('npc'+p.b)}<div class="tx"><b>${many?'Hof von '+p.n:p.n}</b><small>${many?players().length+' Spieler auf diesem Gerät':'Hier können auch andere mit eigenem Hof spielen'}</small></div><button class="btn sec" data-a="players">Spieler</button></div>`+
  '<p><b>Aussehen</b></p><div class="grid haeuser">'+Object.keys(HAUS).map(k=>`<button class="cell ${(S.haus||'hallen')===k?'on':''}" data-a="hstil" data-v="${k}">${ic(HAUS[k].img)}${HAUS[k].n}</button>`).join('')+'</div>'+
  '<p><b>Deine Hofstatistik</b></p>'+row('Level',S.level)+row('Münzen verdient',z.muenzen||0)+row('Aufträge erledigt',z.auftraege||0)+row('Ernten eingebracht',z.ernten||0)+row('Produkte eingesammelt',z.produkte||0)+row('Kisten im Hofladen verkauft',z.verkauft||0)+row('Hindernisse weggeräumt',z.geraeumt||0)+(z.gaeste?row('Gäste im Café bewirtet',z.gaeste):'')+row('Hof besteht seit',d)+tempo(row)+
  `<p><b>Sicherung</b></p>${row('Letzte Sicherung',lb)}<p class="hint">${storeHint()}</p>
  <div class="acts"><button class="btn" data-a="backup">Sicherung speichern</button><button class="btn sec" data-a="restore">Sicherung laden</button></div>
  <p><b>Mehr</b></p><div class="acts"><button class="btn" data-a="help">Hofbuch</button><button class="btn" data-a="playmenu">Spielzeit einstellen</button><button class="btn sec" data-a="transfer">Spielstand übertragen</button><button class="btn sec" data-a="move">Haus umstellen</button></div>
  <p><b>Abstand um Gebäude</b></p><div class="seg">${[['1','schmal'],['2','mittel'],['3','breit']].map(([v,n])=>`<button class="${rand()===v?'on':''}" data-a="rand" data-v="${v}">${n}</button>`).join('')}</div><div class="acts"><button class="btn red" data-a="reset">${resetArm?'Wirklich alles löschen?':'Neu anfangen'}</button></div>`;});}

/* ---------- Sicherung als Datei ---------- */
const inApp=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const iosTab=()=>navigator.standalone===false;
let persisted=false;
function storeHint(){
  if(iosTab())return'Du spielst im Safari-Tab. Dort kann iOS deinen Hof nach 7 Tagen ohne Besuch löschen. Spiel lieber über das Symbol auf dem Home-Bildschirm.';
  return(persisted?'Der Browser hält deinen Hof dauerhaft fest. ':'')+'Wenn du das Spiel vom Home-Bildschirm löschst, ist auch der Hof weg. Eine Sicherung als Datei (zum Beispiel in „Dateien“ oder Notizen) schützt davor.';}
const day=t=>new Date(t).toISOString().slice(0,10);
async function shareFile(name,text){const f=new File([text],name,{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return true;}catch(e){if(e&&e.name==='AbortError')return false;}}
  const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),10000);return true;}
async function backupNow(){S.lastBackup=now();const ok=await shareFile(fileBase()+day(now())+'.json',JSON.stringify(S));
  if(ok){save(true);toast('Sicherung erstellt');}else delete S.lastBackup;drawSheet();}
/* Datei wählen → Vorschau → erst nach Bestätigung laden */
let pendingLoad=null;
const fileIn=document.createElement('input');fileIn.type='file';fileIn.style.display='none';document.body.appendChild(fileIn);
fileIn.addEventListener('change',async()=>{const f=fileIn.files&&fileIn.files[0];fileIn.value='';if(!f)return;
  if(f.size>2e6){toast('Diese Datei ist zu groß für einen Spielstand.');return;}
  const c=parseSave(await f.text()),r=upgrade(c);
  if(r.err){toast(r.err==='neuer'?'Diese Sicherung stammt aus einer neueren Fassung. Bitte erst das Spiel aktualisieren.':'Das ist keine gültige Sicherung.');return;}
  pendingLoad=r.s;openSheet('Sicherung laden',()=>`<p>Sicherung vom <b>${pendingLoad.savedAt?new Date(pendingLoad.savedAt).toLocaleString('de-DE'):'unbekannt'}</b>, Level <b>${+pendingLoad.level||1}</b>.</p><p>Laden ersetzt den Hof, der hier gerade läuft.</p><div class="acts"><button class="btn red" data-a="restoreGo">Diese Sicherung laden</button><button class="btn sec" data-a="close">Abbrechen</button></div>`);});
function loadFrom(c){const err=takeOver(c);if(err){toast(err==='neuer'?'Dieser Spielstand stammt aus einer neueren Fassung des Spiels.':'Das ist kein gültiger Spielstand.');return false;}
  if(loadProblem){saveBlocked=false;loadProblem=null;}tool=null;moveSrc=null;closeSheet();save(true);toast('Spielstand geladen');return true;}
function openLoadProblem(){openSheet('Gespeicherter Hof nicht geladen',()=>`<p>${loadProblem==='neuer'?'Dein Hof wurde mit einer neueren Fassung des Spiels gespeichert. Wahrscheinlich ist hier noch eine alte Fassung geladen.':'Dein gespeicherter Hof konnte nicht gelesen werden.'}</p>
  <p>Er ist nicht verloren: Er bleibt im Speicher aufgehoben, und solange du nichts anderes wählst, wird nichts überschrieben.</p>
  <div class="acts"><button class="btn" data-a="reload">Neu laden</button><button class="btn sec" data-a="rawsave">Alten Stand als Datei sichern</button><button class="btn red" data-a="unblock">Neu anfangen</button>${players().length>1?'<button class="btn sec" data-a="plchoose">Anderer Spieler</button>':''}</div>`,true,true);$('#sheet').classList.add('nox');}
/* ---------- Spieler ---------- */
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* Dateiname der Sicherung, bei mehreren Spielern mit Namen */
const fileBase=()=>'sonnenacker-'+(players().length>1?me().n.replace(/[^\p{L}\p{N}-]+/gu,'_')+'-':'');
let plForm=null,plDel=null;
/* start=true: Auswahl beim Start, muss beantwortet werden */
function openPlayers(start){plDel=null;$('#sheet').classList.toggle('nox',!!start);openSheet(start?'Wer spielt?':'Spieler',()=>{const ps=players();
  let h='<div class="players">'+ps.map(p=>`<button class="pl ${p.id===PID?'on':''}" data-a="plpick" data-v="${p.id}">${ic('npc'+p.b)}<b>${p.n}</b></button>`).join('')+'</div>';
  if(!start){h+='<p class="hint">Jeder Spieler hat seinen eigenen Hof und seine eigene Sicherung. Gibt es mehr als einen Spieler, fragt das Spiel beim Start, wer spielt.</p><div class="acts">';
    if(ps.length<PL_MAX)h+='<button class="btn" data-a="plnew">Neuer Spieler</button>';
    h+='<button class="btn sec" data-a="pledit">Meinen Namen und mein Bild ändern</button></div>';
    const others=ps.filter(p=>p.id!==1&&p.id!==PID);
    if(others.length)h+='<p><b>Spieler entfernen</b></p><div class="acts">'+others.map(p=>`<button class="btn red" data-a="pldel" data-v="${p.id}">${plDel===p.id?'Wirklich? Der Hof von '+p.n+' wird gelöscht.':p.n+' entfernen'}</button>`).join('')+'</div>';}
  return h;},!!start,!!start);}
function openPlayerForm(id){const p=id?players().find(x=>x.id===id):null;plForm={id:id||0,n:p?p.n:'',b:p?p.b:Math.floor(Math.random()*18)};$('#sheet').classList.remove('nox');
  openSheet(id?'Name und Bild':'Neuer Spieler',()=>{let h=`<p><b>Name</b></p><input id="plName" maxlength="16" autocomplete="off" value="${esc(plForm.n)}" style="width:100%;font:inherit;font-size:18px;padding:8px;border-radius:10px;border:2px solid #ecd9a6">
    <p><b>Bild</b></p><div class="players small">`;
    for(let i=0;i<18;i++)h+=`<button class="pl ${plForm.b===i?'on':''}" data-a="plpic" data-v="${i}">${ic('npc'+i)}</button>`;
    return h+`</div><p class="hint">Erlaubt sind Buchstaben, Ziffern, Leerzeichen, Punkt und Bindestrich.</p><div class="acts"><button class="btn" data-a="plsave">${id?'Speichern':'Anlegen und losspielen'}</button><button class="btn sec" data-a="players">Abbrechen</button></div>`;},true);}
function openInstall(){openSheet('Als App auf den Home-Bildschirm',()=>`<p>Damit dein Hof sicher gespeichert bleibt, installiere das Spiel einmal:</p>
  <p>1. Unten in Safari auf <b>Teilen</b> tippen (Quadrat mit Pfeil).<br>2. <b>Zum Home-Bildschirm</b> wählen und hinzufügen.<br>3. Das Spiel ab jetzt <b>nur noch über das neue Symbol</b> öffnen.</p>
  <p class="hint">Im Safari-Tab und in der App hat das Spiel getrennte Spielstände. Im Safari-Tab kann iOS den Hof nach 7 Tagen ohne Besuch löschen.</p>
  <div class="acts"><button class="btn" data-a="close">Verstanden</button></div>`);}
function saveCode(){return btoa(unescape(encodeURIComponent(JSON.stringify(S))));}
function openTransfer(){const code=saveCode();openSheet('Spielstand übertragen',()=>`
  <p>So ziehst du deinen Hof in eine andere Fassung des Spiels um, zum Beispiel aus einer älteren Fassung oder auf ein anderes Gerät.</p>
  <p><b>1. Code hier kopieren</b></p><textarea id="expTxt" readonly rows="4" style="width:100%;font:12px monospace">${code}</textarea>
  <div class="acts"><button class="btn sec" data-a="copy">Code kopieren</button></div>
  <p><b>2. Im anderen Spiel einfügen und laden</b></p><textarea id="impTxt" rows="4" style="width:100%;font:12px monospace" placeholder="Code hier einfügen"></textarea>
  <div class="acts"><button class="btn red" data-a="imp">Diesen Code laden</button></div>
  <p class="hint">Laden ersetzt den Hof, der hier gerade läuft.</p>`,true);}
let resetArm=false,abArm=false;
/* Hofbuch: Hilfe und alle Spielwerte, direkt aus den Spieldaten. Noch Gesperrtes steht blass mit „ab Level“ dabei. */
let hbTab='spiel',hbM=null;
const HB_TABS=[['spiel','Spiel'],['felder','Felder'],['tiere','Tiere'],['baeume','Bäume'],['gebaeude','Gebäude'],['level','Level']];
function hbRow(id,name,lv,key,lines){const lock=!unlocked(lv,key);return`<div class="row hb" ${lock?'style="opacity:.55"':''}>${ic(id)}<div class="tx"><b>${name}</b><small>${lock?'ab Level '+lv+' · ':''}${lines}</small></div></div>`;}
function hbBody(){
  if(hbTab==='felder')return Object.keys(CROPS).sort((a,b)=>CROPS[a].lv-CROPS[b].lv).map(k=>{const c=CROPS[k];return hbRow(k,c.n,c.lv,k,`Wächst ${dur(c.t)} · 2 Stück je Feld · Wert ${c.v} · ${c.xp} Erfahrung je Ernte`);}).join('')+
    '<p class="hint">Samen kosten nichts. Ein neues Feld kostet '+fieldCost()+' Münzen.</p>';
  if(hbTab==='tiere')return Object.keys(ANIMALS).map(k=>{const a=ANIMALS[k];return hbRow(k,a.pen,a.lv,'a_'+k,`${a.pc} Münzen mit 2 ${a.pl}, jedes weitere ${a.ac} (bis ${MAXANI}) · frisst ${REC[a.feed].n} · ${ITEM[a.out].n} alle ${dur(a.t)} je Portion · Wert ${ITEM[a.out].v}`);}).join('')+
    Object.keys(TREES).filter(k=>TREES[k].cat==='tiere').map(k=>{const T=TREES[k];return hbRow(k+'_bf',T.tn,T.lv,'t_'+k,`${T.c} Münzen · 3 ${T.n} alle ${dur(T.t)}, ohne Futter · Wert ${T.v}`);}).join('')+
    `<p class="hint">Bis zu ${MAXFEED} Portionen passen in den Trog. So arbeiten die Tiere weiter, wenn du länger weg bist.</p>`;
  if(hbTab==='baeume')return Object.keys(TREES).filter(k=>TREES[k].cat!=='tiere').sort((a,b)=>TREES[a].lv-TREES[b].lv).map(k=>{const T=TREES[k];return hbRow(k+'_bf',T.tn,T.lv,'t_'+k,`${T.c} Münzen · 3 ${T.n} alle ${dur(T.t)}, immer wieder · Wert ${T.v}`);}).join('')+
    Object.keys(WOOD).map(k=>{const W=WOOD[k];return hbRow(k,W.n+' (Waldbaum)',W.lv,'w_'+k,`${W.c} Münzen · wächst ${dur(W.t)}, gibt beim Fällen ${W.q} ${ITEM[W.out].n}`);}).join('')+
    '<p class="hint">Ein Baum speichert bis zu 3 Ernten. Waldbäume wachsen nicht nach.</p>';
  if(hbTab==='gebaeude'){if(hbM&&MACH[hbM]){const m=MACH[hbM];
      return`<div class="acts"><button class="btn sec" data-a="hbm" data-v="">← Alle Gebäude</button></div>`+hbRow('m_'+hbM,m.n,m.lv,'m_'+hbM,m.c+' Münzen · 2×2 Felder')+
        Object.keys(REC).filter(r=>REC[r].m===hbM).sort((a,b)=>REC[a].lv-REC[b].lv).map(r=>{const R=REC[r];
          return hbRow(r,(R.q>1?R.q+'× ':'')+R.n,R.lv,'r_'+r,`${Object.keys(R.in).map(i=>R.in[i]+' '+ITEM[i].n).join(', ')} · ${dur(R.t)} · ${R.feed?'Futter':'Wert '+ITEM[r].v}`);}).join('');}
    return hbRow('m_laden',SHOP.n,SHOP.lv,'laden',`${SHOP.c} Münzen · Waren in Kisten stellen, das Dorf kauft sie`)+
      Object.keys(MACH).sort((a,b)=>MACH[a].lv-MACH[b].lv).map(k=>{const m=MACH[k],n=Object.keys(REC).filter(r=>REC[r].m===k).length;
        return`<button class="row hb tap" data-a="hbm" data-v="${k}" ${unlocked(m.lv,'m_'+k)?'':'style="opacity:.55"'}>${ic('m_'+k)}<div class="tx"><b>${m.n}</b><small>${unlocked(m.lv,'m_'+k)?'':'ab Level '+m.lv+' · '}${m.c} Münzen · ${n} ${n===1?'Rezept':'Rezepte'}</small></div><span class="mehr">›</span></button>`;}).join('')+
      hbRow('hofcafe',CAFE.n,CAFE.lv,'cafe',`${CAFE.c} Münzen · 3×2 Felder · Gäste bewirten`)+'<p class="hint">Gebäude antippen: alles, was man dort herstellen kann.</p>';}
  if(hbTab==='level'){let h='';for(let l=1;l<=100;l++){const u=unlocksAt(l);if(!u.length)continue;
      h+=`<div class="row hb ${l===S.level+1?'nx':''}" ${l<=S.level?'style="opacity:.55"':''}><b class="lvn">${l}</b><div class="tx"><small>${u.map(x=>x[1]).join(' · ')}</small></div></div>`;}
    return`<p>Du bist auf Level <b>${S.level}</b>. Bis Level ${S.level+1} fehlen noch ${xpNeed(S.level)-S.xp} Erfahrung.</p>`+h;}
  return hbText();}
function openHelp(){hbM=null;openSheet('Hofbuch',()=>'<div class="seg">'+HB_TABS.map(([k,n])=>`<button class="${hbTab===k?'on':''}" data-a="hbtab" data-v="${k}">${n}</button>`).join('')+'</div>'+hbBody());}
const hbText=()=>`
  <p><b>Münzen</b> bekommst du für erledigte Aufträge an der Tafel, für Verkäufe im Hofladen, bei jedem Levelaufstieg und manchmal unter Hindernissen.</p>
  <p><b>Erfahrung</b> bekommst du fürs Ernten, Einsammeln, Liefern und Wegräumen. Tippe oben auf den Stern, um zu sehen, was das nächste Level bringt.</p>
  <p><b>Felder:</b> leeres Feld antippen, Saat wählen, dann über weitere Felder wischen. Reife Felder antippen oder darüberwischen. Samen kosten nichts.</p>
  <p><b>Tiere:</b> leben im Gatter. Füttern, warten, einsammeln. Futter kommt aus der Futtermühle. Weitere Tiere kaufst du, indem du das Gatter antippst, bis zu 6 pro Gatter. Liegt schon Futter im Trog, nimmst du neue Tiere mit „Nachfüttern“ gleich dazu.</p>
  <p><b>Gebäude:</b> Zutaten einreihen, fertige Ware einsammeln.</p>
  <p><b>Hofcafé:</b> Gäste setzen sich an die Tische und wünschen sich etwas. Am Tresen unten servierst du es. Unter „Einrichten“ stellst du Tische und Stühle aus der Schreinerei auf; ein Stuhl direkt neben einem Tisch ist ein Sitzplatz.</p>
  <p><b>Ausbauen:</b> Gebäude und Gatter haben drei Stufen. Jede Stufe kostet Münzen und sieht anders aus. Gebäude bekommen je Stufe einen Platz mehr, der gleichzeitig arbeitet: auf Stufe 2 zwei Sachen, auf Stufe 3 drei. Gatter arbeiten schneller, was Stunden dauert, braucht aber immer mindestens 3 Stunden. Den Knopf findest du unten im Fenster.</p>
  <p><b>Bäume und Beerensträucher:</b> einmal pflanzen, immer wieder ernten. <b>Waldbäume</b> wachsen einmal heran und werden gefällt; die Stämme gehen ins Sägewerk.</p>
  <p><b>Land:</b> Hindernisse antippen und wegräumen: sofort gegen Münzen oder kostenlos mit Zeit.</p>
  <p><b>Scheune:</b> dein Lager, unbegrenzt.</p>
  <p><b>Mehr Land:</b> kaufst du über die Plus-Knöpfe am Rand dazu, nach oben, unten oder rechts. Ist eine Seite 12 Felder oder länger, kaufst du sie in Stücken.</p>
  <p><b>Wege:</b> Erdweg, Kiesweg, Trittsteine, Holzscheiben und Pflaster, jeweils teurer. Wischst du beim Wegelegen über einen Weg anderer Art, wird er ersetzt und der alte kommt ins Lager.</p>
  <p><b>Dorfleute:</b> laufen nur auf Wegen. Führt ein Weg vom linken Rand bis an den Hofladen, holen sie ihre Einkäufe dort ab.</p>
  <p><b>Kurz und lang:</b> Manches ist in Sekunden oder wenigen Minuten fertig, damit du in einer kurzen Runde etwas schaffst. Alles andere braucht Stunden und arbeitet, während du weg bist. Am Ende einer Runde lohnt es sich, Felder und Maschinen mit langen Sachen zu füllen.</p>
  <p><b>Spielzeit:</b> Beim Öffnen fragt das Spiel, wie lange du spielen möchtest, und sagt dir, zum wievielten Mal du es heute öffnest. Schließt du das Fenster, läuft keine Uhr. Im Wohnhaus kannst du die Spielzeit jederzeit einstellen. Oben läuft dann eine Uhr mit.</p>
  <p><b>Umstellen:</b> Etwas antippen und festhalten, dann an den neuen Platz ziehen. Grün heißt: passt. Auch Felder mit Pflanzen ziehen mit um.</p>
  <p><b>Kein Druck:</b> nichts verdirbt, nichts läuft ab.</p>
  <p><b>Sicherung:</b> Dein Hof liegt nur auf diesem Gerät. Im Wohnhaus kannst du ihn als Datei sichern und wieder laden.</p>
  <p><b>Abbauen:</b> Gebäude und Gatter (samt Tieren) kannst du abbauen, Wege ins Lager legen. Unter Bauen → Lager stellst du sie kostenlos wieder auf.</p>
  <p><b>Zoomen:</b> mit zwei Fingern auf der Karte, am Rechner mit den Knöpfen unten links.</p>
  <p><b>Mehrere Spieler:</b> Im Wohnhaus unter „Spieler“ bekommt jeder seinen eigenen Hof. Dann fragt das Spiel beim Start, wer spielt.</p>`;
function openWelcome(){openSheet('Willkommen auf deinem Hof',()=>'<p>Du startest mit sechs Feldern, einer Scheune und der Auftragstafel. Alles Weitere kaufst du dir über <b>Bauen</b>.</p><p>Hilfe und deine Statistik findest du im <b>Wohnhaus</b> am Ende des Wegs.</p><div class="acts"><button class="btn" data-a="close">Los geht es</button></div>');}
function openLevel(){openSheet('Level '+S.level,()=>{let n=S.level+1,u=unlocksAt(n);while(!u.length&&n<100){n++;u=unlocksAt(n);}
  return`<p>Dir fehlen noch <b>${xpNeed(S.level)-S.xp} Erfahrung</b> bis Level ${S.level+1}.</p><p class="hint">Erfahrung gibt es fürs Ernten, Einsammeln und Wegräumen, am meisten für erledigte Aufträge. Zum Aufstieg gibt es ${20*(S.level+1)} Münzen.</p>`+
  (u.length?`<p><b>Neu ab Level ${n}:</b></p><div class="grid">${u.map(x=>`<div class="cell">${ic(x[0])}${x[1]}</div>`).join('')}</div>`:'');});}

const ACT={
  close(){closeSheet();},
  locked(v){toast(CROPS[v].n+' gibt es ab Level '+CROPS[v].lv+'.');},
  build(v){if(v.startsWith('path')){const a=WEGE[v.slice(5)]?v.slice(5):'erde',here=cur&&!occMap()[cur];closeSheet();tool=null;pathTool=a;if(here&&placePath(cur))save(true);cur=null;render();return;}
    let cost,obj;if(v==='field'){cost=fieldCost();obj={t:'field',crop:null,end:0};}
    else if(v.startsWith('lager:')){const L=S.lager||[],i=+v.slice(6);if(!L[i])return;cost=0;obj=L[i];}
    else if(v==='shop'){cost=SHOP.c;obj={t:'shop',slots:Array(SHOP.start).fill(null)};}
    else if(v==='cafe'){if(Object.values(S.tiles).some(o=>o.t==='cafe'))return;cost=CAFE.c;obj={t:'cafe'};}
    else if(v.startsWith('wald:')){const a=v.slice(5);cost=WOOD[a].c;obj={t:'wald',kind:a,end:now()+WOOD[a].t*MIN};}
    else if(v.startsWith('tree:')){const a=v.slice(5);cost=TREES[a].c;obj={t:'tree',kind:a,start:now()};}
    else if(v.startsWith('pen:')){const a=v.slice(4);cost=ANIMALS[a].pc;obj={t:'pen',animal:a,n:2,fed:[],end:0,ready:0};}
    else{const m=v.slice(2);cost=MACH[m].c;obj={t:'m',kind:m,queue:[],run:[],done:{}};}
    if(S.coins<cost){toast('Dafür fehlen dir '+(cost-S.coins)+' Münzen.');return;}
    const z=DIM(obj),here=cur&&!occMap()[cur],k=here?spotNear(cur,z):findSpot(z);
    if(!k){toast(here&&z[0]>1?'Hier ist zu wenig Platz. Gebäude brauchen 2×2 freie Felder.':'Kein freier Platz. Räume erst etwas Land frei.');return;}
    S.coins-=cost;S.tiles[k]=obj;if(obj.t==='cafe')cafeStart();
    if(v.startsWith('lager:')){S.lager.splice(+v.slice(6),1);if(obj.t==='pen'&&obj.fed.length)obj.end=now()+prodMin(obj,ANIMALS[obj.animal].t)*MIN;toast(lagerName(obj)+' steht wieder.');}
    cur=null;closeSheet();done();},
  /* Abbauen ins Lager: erst fragen, dann Fertiges einsammeln, Zutaten aus der Warteschlange zurück, Futter bleibt im Trog */
  abbau(){const o=S.tiles[cur];if(!o||(o.t!=='m'&&o.t!=='pen'))return;if(!abArm){abArm=true;drawSheet();return;}abArm=false;
    if(o.t==='m'){if(Object.keys(o.done).length)collectMach(cur);for(const r of [...o.run.map(j=>j.r),...o.queue])for(const i in REC[r].in)add(i,REC[r].in[i]);o.queue=[];o.run=[];o.done={};}
    else{if(o.ready)collectPen(cur);o.end=0;}
    delete S.tiles[cur];(S.lager=S.lager||[]).push(o);cur=null;closeSheet();toast(lagerName(o)+' liegt jetzt im Lager. Aufstellen über Bauen → Lager.');done();},
  plant(v){if(plant(cur,v)){tool=emptyField()?v:null;closeSheet();done();}},
  rand(v){setRand(v);drawSheet();},
  hstil(v){if(!HAUS[v])return;S.haus=v;save(true);render();drawSheet();},
  bcat(v){buildCat=v;$('#sheetBody').scrollTop=0;drawSheet();},
  move(){moveSrc=cur;tool=null;closeSheet();render();},
  feed(){const o=S.tiles[cur],a=ANIMALS[o.animal];if(o.fed.length>=MAXFEED){toast('Der Trog ist voll.');return;}
    if(!can({[a.feed]:o.n})){toast('Es fehlt: '+missing({[a.feed]:o.n})+'. Stell es in der Futtermühle her.');return;}
    add(a.feed,-o.n);if(!o.fed.length)o.end=now()+prodMin(o,a.t)*MIN;o.fed.push(o.n);done();},
  nachfeed(){const o=S.tiles[cur],a=ANIMALS[o.animal],kurz=penShort(o);if(!kurz)return;
    let r=have(a.feed);if(!r){toast('Es fehlt: '+ITEM[a.feed].n+'. Stell es in der Futtermühle her.');return;}
    let used=0;for(let i=0;i<o.fed.length&&r;i++){const d=Math.min(r,Math.max(0,o.n-o.fed[i]));o.fed[i]+=d;r-=d;used+=d;}
    add(a.feed,-used);toast(used<kurz?'Das Futter hat für einen Teil gereicht. Es fehlen noch '+(kurz-used)+' '+ITEM[a.feed].n+'.':'Jetzt fressen alle Tiere mit.');done();},
  cpen(){collectPen(cur);done();},
  buyani(){const o=S.tiles[cur],a=ANIMALS[o.animal];if(S.coins<a.ac){toast('Dafür fehlen dir '+(a.ac-S.coins)+' Münzen.');return;}S.coins-=a.ac;o.n++;if(o.fed.length)toast('Mit „Nachfüttern“ frisst das neue Tier gleich mit.');done();},
  make(v){const o=S.tiles[cur],r=REC[v];if(o.run.length+o.queue.length>=MAXQ){toast('Alle '+MAXQ+' Plätze sind belegt.');return;}
    if(!can(r.in)){toast('Es fehlt: '+missing(r.in));return;}
    for(const i in r.in)add(i,-r.in[i]);o.queue.push(v);machFill(o,now());done();},
  upg(){const o=S.tiles[cur],n=o&&nextStage(o);if(!n)return;if(S.level<n.lv){toast('Stufe '+n.s+' gibt es ab Level '+n.lv+'.');return;}
    if(S.coins<n.c){toast('Dafür fehlen dir '+(n.c-S.coins)+' Münzen.');return;}S.coins-=n.c;o.st=n.s;if(o.t==='m'){tickMach(o,now());machFill(o,now());}toast('Ausgebaut auf Stufe '+n.s+'. '+(o.t==='m'?'Jetzt arbeiten hier '+n.s+' Sachen gleichzeitig.':'Ab jetzt geht es schneller.'));done();},
  cmach(){collectMach(cur);done();},
  osel(v){ordSel=ordSel===+v?null:+v;drawSheet();},
  deliver(v){const o=S.orders[+v];if(!o||!o.need)return;if(!can(o.need)){toast('Es fehlt: '+missing(o.need));return;}
    for(const i in o.need)add(i,-o.need[i]);S.coins+=o.coins;inc('auftraege');inc('muenzen',o.coins);S.orders[+v]={next:now()+5*MIN,done:1};ordSel=null;toast('Geliefert: +'+o.coins+' Münzen');addXp(o.xp);done();},
  discard(v){const o=S.orders[+v];if(!o||!o.need)return;S.orders[+v]={next:now()+10*MIN};ordSel=null;done();},
  oclear(v){const o=S.tiles[cur];if(!o||o.t!=='obs')return;const O=OBS[o.kind];
    if(v==='coin'){if(S.coins<O.c){toast('Dafür fehlen dir '+(O.c-S.coins)+' Münzen.');return;}S.coins-=O.c;if(S.job&&S.job.k===cur)S.job=null;closeSheet();finishObs(cur);return;}
    if(S.job){toast('Du räumst gerade schon etwas weg.');return;}S.job={k:cur,end:now()+O.m*MIN};closeSheet();done();},
  ofin(){closeSheet();finishObs(cur);},
  expmenu(){openExpand();},
  play(v){setPlay(+v);},
  playstop(){stopPlay();},
  playmenu(){openPlay();},
  expand(v){const e=expInfo(v),c=landCost(e.n);if(!e.ok)return;if(S.coins<c){toast('Dafür fehlen dir '+(c-S.coins)+' Münzen.');return;}
    S.coins-=c;S.land=(S.land||0)+e.n;if(v.startsWith('zu:'))buyZu(v.slice(3));else{const[d,i]=v.split(':');expand(d,+i);}
    closeSheet();save(true);buildMap();render();const w=$('#mapWrap'),d=v.split(':')[0];if(d==='up')w.scrollTop=0;else if(d==='down')w.scrollTop=w.scrollHeight;else if(d==='right')w.scrollLeft=w.scrollWidth;toast('Dein Hof ist größer geworden.');},
  pmore(){const o=S.tiles[cur];closeSheet();tool=null;pathTool=wegArt(o&&o.t==='path'?o:null);render();},
  pdel(){if(S.tiles[cur]&&S.tiles[cur].t==='path'){const a=wegArt(S.tiles[cur]);delete S.tiles[cur];S.wege[a]=(S.wege[a]||0)+1;}closeSheet();done();},
  ssel(v){shopSel=shopSel===+v?null:+v;shopPick=null;drawSheet();},
  spick(v){shopPick=shopPick===v?null:v;drawSheet();},
  sput(v){const o=S.tiles[cur],n=Math.min(+v,SHOP.per,have(shopPick||''));if(shopSel==null||o.slots[shopSel]||!shopPick||n<1)return;const price=n*ITEM[shopPick].v;
    add(shopPick,-n);const mins=Math.max(2,Math.min(180,price/3))*(0.6+Math.random()*0.8);
    o.slots[shopSel]={id:shopPick,n,price,sellAt:now()+mins*MIN,buyer:BUYERS[rnd(0,BUYERS.length-1)]};shopSel=null;shopPick=null;done();},
  sback(){const o=S.tiles[cur],x=o.slots[shopSel];if(!x||now()>=x.sellAt)return;add(x.id,x.n);o.slots[shopSel]=null;shopSel=null;done();},
  scollect(){collectShop(cur);done();},
  sadd(){const o=S.tiles[cur],c=crateCost(o);if(o.slots.length>=SHOP.max)return;if(S.coins<c){toast('Dafür fehlen dir '+(c-S.coins)+' Münzen.');return;}S.coins-=c;o.slots.push(null);done();},
  transfer(){openTransfer();},
  help(){openHelp();},
  hbtab(v){hbTab=v;hbM=null;$('#sheetBody').scrollTop=0;drawSheet();},
  hbm(v){hbM=v||null;$('#sheetBody').scrollTop=0;drawSheet();},
  copy(){const t=$('#expTxt');t.focus();t.select();try{navigator.clipboard.writeText(t.value).then(()=>toast('Code kopiert'),()=>toast('Bitte den markierten Text von Hand kopieren.'));}catch(e){toast('Bitte den markierten Text von Hand kopieren.');}},
  imp(){const c=parseSave($('#impTxt').value);if(!c){toast('Das ist kein gültiger Spielstand-Code.');return;}loadFrom(c);},
  backup(){backupNow();},
  restore(){fileIn.click();},
  restoreGo(){if(pendingLoad){const c=pendingLoad;pendingLoad=null;loadFrom(c);}},
  reload(){location.reload();},
  rawsave(){let j=null;try{j=localStorage.getItem(SAVE+'-gesichert')||(PID===1&&localStorage.getItem(OLD_SAVE+'-gesichert'))||localStorage.getItem(SAVE)||(PID===1&&localStorage.getItem(OLD_SAVE));}catch(e){}if(j)shareFile(fileBase()+'alt-'+day(now())+'.json',j);},
  unblock(){saveBlocked=false;loadProblem=null;$('#sheet').classList.remove('nox');closeSheet();save(true);render();if(S.fresh)openWelcome();},
  players(){openPlayers(false);},
  plchoose(){openPlayers(true);},
  plpick(v){const id=+v;markPlayer(id);if(id===PID){if(loadProblem){openLoadProblem();return;}$('#sheet').classList.remove('nox');closeSheet();if(S.fresh)openWelcome();else askPlay();return;}
    if(!S.fresh)saveLocal();visitKeepAsk();location.reload();},
  plnew(){openPlayerForm(0);},
  pledit(){openPlayerForm(PID);},
  plpic(v){plForm.n=$('#plName').value;plForm.b=+v;drawSheet();},
  plsave(){const n=$('#plName').value.trim().replace(/\s+/g,' ');if(!PL_NAME.test(n)){toast('Bitte einen Namen mit höchstens 16 Zeichen eingeben.');return;}
    const ps=players();if(ps.some(p=>p.n.toLowerCase()===n.toLowerCase()&&p.id!==plForm.id)){toast('Diesen Namen gibt es schon.');return;}
    if(plForm.id){const p=ps.find(x=>x.id===plForm.id);p.n=n;p.b=plForm.b;savePlayers(ps);openPlayers(false);return;}
    if(ps.length>=PL_MAX)return;const id=Math.max(...ps.map(p=>p.id))+1;
    /* Reste eines früher entfernten Spielers mit derselben Nummer beiseitelegen, damit der neue Hof leer beginnt */
    try{const old=localStorage.getItem(saveKey(id));if(old){localStorage.setItem(saveKey(id)+'-entfernt',old);localStorage.removeItem(saveKey(id));}}catch(e){}
    ps.push({id,n,b:plForm.b});savePlayers(ps);markPlayer(id);if(!S.fresh)saveLocal();visitKeepAsk();location.reload();},
  pldel(v){const id=+v;if(id===1||id===PID)return;if(plDel!==id){plDel=id;drawSheet();return;}
    try{const k=saveKey(id),j=localStorage.getItem(k);if(j)localStorage.setItem(k+'-entfernt',j);localStorage.removeItem(k);}catch(e){}
    savePlayers(players().filter(p=>p.id!==id));plDel=null;toast('Spieler entfernt');drawSheet();},
  reset(){if(!resetArm){resetArm=true;drawSheet();return;}S=newGame();delete S.fresh;adopt();tool=null;moveSrc=null;closeSheet();save(true);buildMap();render();}
};
$('#sheetBody').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;tickAll();ACT[b.dataset.a](b.dataset.v);});
