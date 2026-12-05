"use strict";
/* Sonnenacker · Spielzeit-Uhr */

/* ---------- Spielzeit: das Spiel schaut für dich auf die Uhr ---------- */
let playEnd=0,playLen=0,playWarned=false;
/* Die Uhr übersteht Neuladen: Ende und Länge liegen im Gerätespeicher (für alle Spieler gleich).
   Ist die Zeit um, bleibt der Hinweis eine Minute lang stehen, auch nach Neuladen; weiter geht es danach
   nur, wenn das Spiel neu geladen bzw. neu geöffnet wird. */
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
/* Besuche: Beim Öffnen fragt das Spiel nach der Spielzeit und sagt, zum wievielten Mal es heute geöffnet wird.
   Wer weniger als 5 Minuten weg war (Neuladen, kurz eine Nachricht lesen), öffnet es nicht neu. Gilt für das ganze Gerät. */
const VISIT_KEY=SAVE_BASE+'-besuche',VISIT_GAP=5*MIN;
let visitN=0,playAsk=false;
function visitGet(){let v=null;try{v=JSON.parse(localStorage.getItem(VISIT_KEY));}catch(e){}return v&&typeof v==='object'?v:{};}
function visitPut(v){try{localStorage.setItem(VISIT_KEY,JSON.stringify(v));}catch(e){}}
/* Merkt sich, dass das Spiel gerade offen ist; nach Ablauf der Spielzeit zählt das nächste Öffnen wieder neu */
function visitSeen(force){if(document.hidden&&force!==true)return;const v=visitGet();v.last=$('#timeup')?0:now();visitPut(v);}
/* Zählt ein neues Öffnen; true, wenn gefragt werden soll */
function visitStart(){const t=now(),v=visitGet(),d=dayKey(new Date(t));
  if(Number.isFinite(v.last)&&t>=v.last&&t-v.last<VISIT_GAP){visitSeen();return false;}
  v.n=(v.d===d&&Number.isFinite(v.n)&&v.n>0?Math.floor(v.n):0)+1;v.d=d;v.last=t;visitPut(v);visitN=v.n;return true;}
/* Prüft, ob das Spiel gerade neu geöffnet wurde, und fragt dann. Läuft beim Start, beim Zurückkommen und alle 15 Sekunden:
   Was nach einer Pause zuerst läuft, merkt die Lücke (am iPhone kommen Zeitgeber manchmal vor dem Sichtbar-Ereignis). */
function visitOpen(){if(document.hidden||!S||$('#timeup'))return;if(visitStart()&&!S.fresh&&!loadProblem){playAsk=true;askPlay();}}
function askPlay(){if(!playAsk)return;if(playEnd||$('#timeup')||$('#sheet').classList.contains('nox'))return;playAsk=false;openPlay(true);}
/* Großes Hinweisfeld über allem, ohne Knopf */
function showTimeUp(end){let el=$('#timeup');if(!el){el=document.createElement('div');el.id='timeup';document.body.appendChild(el);}
  closeSheet();visitSeen(true);const t=()=>{const rest=end+PLAY_PAUSE-now();
    el.innerHTML=`<div class="box">${ic('uhr')}<h2>Die Spielzeit ist um</h2><p>Schluss für jetzt. Dein Hof arbeitet weiter, bis du wiederkommst, und es verdirbt nichts.</p>`+
      (rest>0?`<p class="hint">Noch ${Math.ceil(rest/1000)} Sekunden Pause.</p>`:'<p class="hint">Zum Weiterspielen das Spiel neu öffnen.</p>')+'</div>';
    if(rest>0)setTimeout(t,1000);};t();}
