"use strict";
/* Sonnenacker · Start */

$('#buildBtn').innerHTML=ic('bauen')+'<span>Bauen</span>';
$('#timerIc').innerHTML=ic('uhr');$('#timer').addEventListener('click',openPlay);
$('#buildBtn').addEventListener('click',()=>{cur=null;openBuild();});
$('#lv').addEventListener('click',openLevel);$('.xp').addEventListener('click',openLevel);

/* ---------- Start ---------- */
/* Startet mit dem gespeicherten Hof. Bricht er beim Aufbauen ab, wird er aufgehoben statt überschrieben. */
function startBroken(){try{keepRaw(localStorage.getItem(SAVE));}catch(e){}saveBlocked=true;loadProblem='kaputt';S=newGame();adopt();}
S=loadLocal()||newGame();try{adopt();}catch(e){startBroken();}
if(ASSETS.has('feld')){document.documentElement.style.setProperty('--feld','url("'+cssSrc('feld')+'")');document.body.classList.add('hasfeld');}
if(ASSETS.has('stern')){const l=$('#lv');l.style.background='url("'+cssSrc('stern')+'") center/contain no-repeat';l.style.border='0';l.style.borderRadius='0';l.style.width='56px';l.style.height='56px';l.style.fontSize='22px';l.style.fontWeight='800';l.style.color='#fff';l.style.paddingTop='4px';l.style.textShadow='-2px 0 #0a2f66,2px 0 #0a2f66,0 -2px #0a2f66,0 2px #0a2f66,-1px -1px #0a2f66,1px 1px #0a2f66,-1px 1px #0a2f66,1px -1px #0a2f66';}
if(ASSETS.has('muenze'))$('.coin').outerHTML='<img class="coinimg" src="'+src('muenze')+'" alt="Münzen">';
sizeMap();window.addEventListener('resize',sizeMap);
/* Wegarten: Bild und Fugenfarbe je Art; fehlt ein Bild, bleibt die schlichte Farbe */
{let css='';for(const k in WEGE){const W=WEGE[k];if(ASSETS.has(W.img))css+=`.tile.path.w-${k}{background:url("${cssSrc(W.img)}") center/100% 100%;box-shadow:0 0 0 2px ${W.fuge}}`;}
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);}
if(ASSETS.has('gatter')){document.documentElement.style.setProperty('--gatter','url("'+cssSrc('gatter')+'")');document.body.classList.add('hasgatter');}
if(ASSETS.has('zettel')){document.documentElement.style.setProperty('--zettel','url("'+cssSrc('zettel')+'")');document.body.classList.add('haszettel');}
if(ASSETS.has('kiste')){document.documentElement.style.setProperty('--kiste','url("'+cssSrc('kiste')+'")');document.body.classList.add('haskiste');}
try{tickAll();buildMap();render();}catch(e){startBroken();tickAll();buildMap();render();}
playLoad();updTimer();setRand(rand());playAsk=visitBoot()&&!S.fresh;
if(loadProblem)openLoadProblem();else if(iosTab())openInstall();else if(mustChoose())openPlayers(true);else if(S.fresh)openWelcome();else askPlay();
setInterval(visitSeen,15000);window.addEventListener('pageshow',e=>{if(e.persisted)visitTick();});
setInterval(()=>{visitTick();const ch=tickAll();if(ch)save(false);walkTick();updTimer();render();if(sheetFn&&!sheetStatic)drawSheet();drawCafe();},1000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!S.fresh)saveLocal();visitSeen(true);}else{visitTick();tickAll();render();}});
window.addEventListener('pagehide',()=>visitSeen(true));

/* ---------- Speicher und Sicherung ---------- */
/* Bittet den Browser, den Hof nicht bei Platzmangel zu löschen (iOS gewährt das für Home-Bildschirm-Apps) */
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().then(p=>{persisted=!!p;}).catch(()=>{});
/* Freundliche Erinnerung, wenn die letzte Sicherung über eine Woche her ist */
setTimeout(()=>{if(loadProblem||S.fresh||iosTab())return;const ref=S.lastBackup||(S.st&&S.st.seit)||now();
  if(now()-ref>7*24*60*MIN)bigToast('Schon länger keine Sicherung: Wohnhaus → „Sicherung speichern“.');},6000);

/* ---------- Offline-Betrieb und Updates ---------- */
/* Der Service Worker hält das Spiel offline bereit. Kommt eine neue Fassung, erscheint ein Hinweis zum Neuladen. */
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){
  const hadCtrl=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadCtrl)$('#upd').classList.add('on');});
  navigator.serviceWorker.register('sw.js').then(reg=>{
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{});});}).catch(()=>{});}
$('#upd').addEventListener('click',()=>{if(!S.fresh)saveLocal();visitKeepAsk();location.reload();});
