"use strict";
/* Sonnenacker · Spielzeit-Uhr */

/* ---------- Spielzeit: das Spiel schaut für dich auf die Uhr ---------- */
let playEnd=0,playLen=0,playWarned=false;
function setPlay(min){playLen=min*MIN;playEnd=now()+playLen;playWarned=false;$('#sheet').classList.remove('nox');closeSheet();updTimer();toast('Spielzeit läuft: '+min+' Minuten');}
function stopPlay(){playEnd=0;closeSheet();updTimer();}
function updTimer(){const el=$('#timer');if(!playEnd){el.classList.remove('on','warn');return;}const left=playEnd-now();
  if(left<=0){playEnd=0;el.classList.remove('on','warn');tool=null;moveSrc=null;pathTool=false;openTimeUp();return;}
  const sec=Math.ceil(left/1000);el.classList.add('on');el.classList.toggle('warn',left<=MIN);$('#timerTxt').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  $('#timerBar').style.width=Math.max(0,Math.min(100,100*left/playLen))+'%';
  if(left<=MIN&&!playWarned){playWarned=true;if(playLen>MIN)bigToast('Gleich ist Schluss: noch eine Minute. Mach deine letzten Sachen fertig.');}}
function bigToast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),6000);}
const playBtns=l=>[5,10,15,20,30].map(m=>`<button class="btn ${l?'sec':''}" data-a="play" data-v="${m}">${m} Minuten</button>`).join('');
function openPlay(){openSheet('Spielzeit',()=>`<p>Wie lange möchtest du spielen? Oben läuft dann eine Uhr mit. Eine Minute vor Schluss sagt dir das Spiel Bescheid.</p><div class="acts">${playBtns()}</div>`+(playEnd?'<div class="acts"><button class="btn red" data-a="playstop">Uhr ausschalten</button></div>':''));}
function openTimeUp(){openSheet('Die Spielzeit ist um',()=>`<p>Schluss für jetzt. Dein Hof arbeitet weiter, bis du wiederkommst, und es verdirbt nichts.</p><p class="hint">Wenn du weiterspielen möchtest, stell dir eine neue Spielzeit ein.</p><div class="acts">${playBtns(true)}</div>`,true,true);$('#sheet').classList.add('nox');}
