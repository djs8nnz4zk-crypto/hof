"use strict";
/* Sonnenacker · Spielzeit-Uhr */

/* ---------- Spielzeit: das Spiel schaut für dich auf die Uhr ---------- */
let playEnd=0,playLen=0,playWarned=false;
/* Die Uhr übersteht Neuladen: Ende und Länge liegen im Gerätespeicher (für alle Spieler gleich).
   Ist die Zeit um, bleibt der Hinweis eine Minute lang stehen, auch nach Neuladen; danach geht es von selbst weiter
   (timeUpEnd), mit der Frage nach der Spielzeit. */
const PLAY_KEY=SAVE_BASE+'-spielzeit',PLAY_PAUSE=MIN;
function playStore(){try{if(playEnd)localStorage.setItem(PLAY_KEY,JSON.stringify({end:playEnd,len:playLen}));}catch(e){}}
function playLoad(){let p=null;try{p=JSON.parse(localStorage.getItem(PLAY_KEY));}catch(e){}
  if(!p||!Number.isFinite(p.end)||!Number.isFinite(p.len))return;const t=now();
  if(t<p.end){playEnd=p.end;playLen=p.len;playWarned=p.end-t<=MIN;}
  else if(t<p.end+PLAY_PAUSE)showTimeUp(p.end);
  else try{localStorage.removeItem(PLAY_KEY);}catch(e){}}
function setPlay(min){playLen=min*MIN;playEnd=now()+playLen;playWarned=false;playStore();closeSheet();updTimer();toast('Spielzeit läuft: '+min+' Minuten');}
function stopPlay(){playEnd=0;try{localStorage.removeItem(PLAY_KEY);}catch(e){}closeSheet();updTimer();}
function updTimer(){const el=$('#timer');if(!playEnd){el.classList.remove('on','warn');return;}const left=playEnd-now();
  if(left<=0){const end=playEnd;playEnd=0;el.classList.remove('on','warn');tool=null;moveSrc=null;pathTool=false;if(!S.fresh)saveLocal();showTimeUp(end);return;}
  const sec=Math.ceil(left/1000);el.classList.add('on');el.classList.toggle('warn',left<=MIN);$('#timerTxt').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  $('#timerBar').style.width=Math.max(0,Math.min(100,100*left/playLen))+'%';
  if(left<=MIN&&!playWarned){playWarned=true;if(playLen>MIN)bigToast('Gleich ist Schluss: noch eine Minute. Mach deine letzten Sachen fertig.');}}
function bigToast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),6000);}
const playBtns=l=>[5,10,15,20,30].map(m=>`<button class="btn ${l?'sec':''}" data-a="play" data-v="${m}">${m} Minuten</button>`).join('');
function openPlay(start){openSheet('Spielzeit',()=>(start?`<p class="besuch">${ic('uhr')}<span>${visitN>1?'Du öffnest das Spiel heute zum <b>'+visitN+'.</b> Mal.':'Du öffnest das Spiel heute zum ersten Mal.'}</span></p>`:'')+`<p>Wie lange möchtest du spielen? Oben läuft dann eine Uhr mit. Eine Minute vor Schluss sagt dir das Spiel Bescheid.</p><div class="acts">${playBtns()}</div>`+(playEnd?'<div class="acts"><button class="btn red" data-a="playstop">Uhr ausschalten</button></div>':'')+
  (start?'<p class="hint">Ohne Uhr spielen? Dann schließ einfach dieses Fenster.</p>':''));}
/* Besuche: Beim Öffnen fragt das Spiel nach der Spielzeit und sagt, zum wievielten Mal es heute geöffnet wird (für das ganze Gerät).
   Als Öffnen zählt: jeder Kaltstart der App (neue Sitzung im Browser), und das Zurückkommen nach mindestens 2 Minuten
   im Hintergrund. Neuladen (neue Version, anderer Spieler) zählt nur nach einer solchen Pause.
   Die Pause misst das Spiel selbst im Speicher: Der Sekundentakt merkt sich, wann das Spiel zuletzt sichtbar lief. Ist danach
   eine Lücke, war das Spiel weg, egal ob zuerst ein Zeitgeber oder das Sichtbar-Ereignis kommt. */
const VISIT_KEY=SAVE_BASE+'-besuche',VISIT_SS=SAVE_BASE+'-offen',VISIT_GAP=2*MIN;
let visitN=0,playAsk=false,visitAlive=0;
function visitGet(){let v=null;try{v=JSON.parse(localStorage.getItem(VISIT_KEY));}catch(e){}return v&&typeof v==='object'?v:{};}
function visitPut(v){try{localStorage.setItem(VISIT_KEY,JSON.stringify(v));}catch(e){}}
/* Für das Neuladen: wann das Spiel zuletzt offen war. Nach Ablauf der Spielzeit (0) zählt das nächste Öffnen wieder neu. */
function visitSeen(force){if(document.hidden&&force!==true)return;const v=visitGet();v.last=$('#timeup')?0:now();visitPut(v);}
function visitCount(){const t=now(),v=visitGet(),d=dayKey(new Date(t));
  v.n=(v.d===d&&Number.isFinite(v.n)&&v.n>0?Math.floor(v.n):0)+1;v.d=d;v.last=t;visitPut(v);visitN=v.n;}
/* Beim Laden der Seite; true, wenn gefragt werden soll */
function visitBoot(){let warm=false,ask=false;try{warm=!!sessionStorage.getItem(VISIT_SS);sessionStorage.setItem(VISIT_SS,'1');
    ask=!!sessionStorage.getItem(VISIT_SS+'-fragen');sessionStorage.removeItem(VISIT_SS+'-fragen');}catch(e){}
  const v=visitGet(),t=now();visitAlive=t;
  if(warm&&Number.isFinite(v.last)&&v.last>0&&t>=v.last&&t-v.last<VISIT_GAP){if(ask)visitN=v.n|0;return ask;}
  visitCount();return true;}
/* Jede Sekunde und beim Sichtbarwerden */
function visitTick(){if(document.hidden||!S)return;const t=now(),gap=visitAlive&&t-visitAlive>=VISIT_GAP;visitAlive=t;
  if(!gap||$('#timeup'))return;visitCount();if(!S.fresh&&!loadProblem){playAsk=true;askPlay();}}
/* Vor einem Neuladen, das das Spiel selbst auslöst: Eine noch offene Frage kommt danach wieder */
function visitKeepAsk(){if(playAsk||(sheetFn&&$('.besuch')))try{sessionStorage.setItem(VISIT_SS+'-fragen','1');}catch(e){}}
/* Fragt nur, wenn kein anderes Fenster offen ist (sonst gingen dort Eingaben verloren); dann kommt die Frage beim Schließen.
   Ist die Frage schon offen, zeigt sie einfach die neue Zahl. */
function askPlay(){if(!playAsk)return;if(sheetFn&&$('#sheetBody .besuch')){playAsk=false;return;}
  if(playEnd||$('#timeup')||sheetFn||$('#sheet').classList.contains('nox'))return;playAsk=false;openPlay(true);}
/* Großes Hinweisfeld über allem, ohne Knopf */
function showTimeUp(end){let el=$('#timeup');if(!el){el=document.createElement('div');el.id='timeup';document.body.appendChild(el);}
  closeSheet();visitSeen(true);
  /* Einmal aufbauen, danach nur die Sekunden ändern: ein neu gesetztes Bild lädt sonst jede Sekunde neu und blinkt */
  el.innerHTML=`<div class="box">${ic('uhr')}<h2>Die Spielzeit ist um</h2><p>Schluss für jetzt. Dein Hof arbeitet weiter, bis du wiederkommst, und es verdirbt nichts.</p>`+
    `<p class="hint">Noch <span class="rest"></span> Sekunden Pause.</p></div>`;
  const sec=el.querySelector('.rest'),t=()=>{const rest=end+PLAY_PAUSE-now();sec.textContent=Math.max(1,Math.ceil(rest/1000));
    if(rest>0)setTimeout(t,1000);else timeUpEnd();};t();}
/* Nach der Minute Pause geht es ganz normal weiter: Hinweis weg, neue Runde mit der Frage nach der Spielzeit.
   Wurde dieses Öffnen schon gezählt (Start während der Pause), wird nur noch gefragt. */
function timeUpEnd(){const el=$('#timeup');if(el)el.remove();try{localStorage.removeItem(PLAY_KEY);}catch(e){}
  visitAlive=now();if(!playAsk)visitCount();visitSeen();playAsk=!S.fresh&&!loadProblem;askPlay();}
