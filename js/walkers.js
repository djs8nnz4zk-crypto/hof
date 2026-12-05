"use strict";
/* Sonnenacker · Dorfleute auf den Wegen */

/* ---------- Dorfleute: laufen nur auf Wegen, kommen von links und gehen wieder ---------- */
const walkers=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function shopAdj(){const a={};for(const k in S.tiles)if(S.tiles[k].t==='shop'){const[x,y]=k.split(',').map(Number);for(const[dx,dy]of[[-1,0],[-1,1],[2,0],[2,1],[0,-1],[1,-1],[0,2],[1,2]])a[(x+dx)+','+(y+dy)]=1;}return a;}
function walkRoute(toShop){const P={};for(const k in S.tiles)if(S.tiles[k].t==='path')P[k]=1;const ent=Object.keys(P).filter(k=>k.startsWith('0,'));if(!ent.length)return null;
  const start=ent[rnd(0,ent.length-1)],prev={[start]:null},q=[start],adj=shopAdj();let goal=null;
  for(let i=0;i<q.length;i++){const k=q[i];if(toShop&&adj[k]&&!goal)goal=k;const[x,y]=k.split(',').map(Number);for(const n of[(x+1)+','+y,(x-1)+','+y,x+','+(y+1),x+','+(y-1)])if(P[n]&&!(n in prev)){prev[n]=k;q.push(n);}}
  if(!goal)goal=toShop?q[q.length-1]:q[rnd(Math.floor(q.length/2),q.length-1)];
  const r=[];for(let k=goal;k;k=prev[k])r.unshift(k);return r.length>1?r:null;}
async function spawnWalker(npc,toShop){if(walkers.length>=4||document.hidden)return;const r=walkRoute(toShop);if(!r)return;
  const el=document.createElement('div');el.className='walker';el.innerHTML='<div class="in">'+ic('npc'+npcId(npc))+'</div>';walkers.push(el);
  const pos=k=>{const[x,y]=k.split(',').map(Number);return[x*(TS+GAP),(y-S.b.y0)*(TS+GAP)];};
  const put=(q,inst)=>{el.style.transition=inst?'none':'';el.style.transform='translate('+q[0]+'px,'+q[1]+'px)';};
  const p0=pos(r[0]);put([p0[0]-TS-GAP,p0[1]],true);$('#walk').appendChild(el);await sleep(60);
  for(const k of r){put(pos(k));await sleep(STEP);}
  await sleep(1200);if(toShop)el.querySelector('.in').insertAdjacentHTML('beforeend','<span class="bag">'+ic('kiste')+'</span>');el.classList.add('l');
  for(const k of r.slice(0,-1).reverse()){put(pos(k));await sleep(STEP);}
  const pe=pos(r[0]);put([pe[0]-TS-GAP,pe[1]]);await sleep(STEP);el.remove();walkers.splice(walkers.indexOf(el),1);}
function walkTick(){let n=0;for(const k in S.tiles){const o=S.tiles[k];if(o.t!=='shop')continue;for(const x of o.slots)if(x&&now()>=x.sellAt&&!x.w){x.w=1;if(n<3){const i=BUYERS.indexOf(x.buyer);setTimeout(()=>spawnWalker(i>=0?i:rnd(0,BUYERS.length-1),true),n*2600);}n++;}}
  /* Spaziergänger ohne Einkauf: selten (im Schnitt alle zweieinhalb Minuten) und nur, wenn gerade niemand unterwegs ist */
  if(!n&&!walkers.length&&Math.random()<1/150)spawnWalker(rnd(0,BUYERS.length-1),false);}
