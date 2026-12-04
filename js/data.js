"use strict";
/* Sonnenacker · Bilder und Spieldaten (Pflanzen, Tiere, Bäume, Gebäude, Rezepte) */

/* ---------- Bilder: img/<id>.png, sofern die ID in js/assets.js steht. Sonst Platzhalter-Emoji. ---------- */
const ASSETS=new Set(window.HOF_ASSETS||[]);
const src=id=>'img/'+id+'.png';
/* Für CSS-Variablen: absolute Adresse, sonst würde der Pfad relativ zu css/ aufgelöst */
const cssSrc=id=>new URL(src(id),document.baseURI).href;
const COIN=()=>ASSETS.has('muenze')?'<img class="cn" src="'+src('muenze')+'" alt="Münzen">':'<span class="coin cn"></span>';

/* ---------- Spieldaten ---------- */
const MIN=60000, COLS=8, MAXQ=9, MAXFEED=3, MAXORD=6, MAXANI=6, SAVE_BASE='sonnenacker';
/* Früherer Speicher-Schlüssel (vor Dezember 2026): Stände von dort werden einmal übernommen */
const OLD_SAVE='hannas-hof-v1';
const CROPS={
  weizen:{n:'Weizen',e:'🌾',lv:1,t:2,v:2,xp:1},
  mais:{n:'Mais',e:'🌽',lv:1,t:5,v:4,xp:1},
  karotte:{n:'Karotten',e:'🥕',lv:3,t:10,v:6,xp:2},
  soja:{n:'Soja',e:'🫘',lv:5,t:20,v:9,xp:3},
  zuckerrohr:{n:'Zuckerrohr',e:'🎋',lv:7,t:30,v:12,xp:3},
  kuerbis:{n:'Kürbisse',e:'🎃',lv:9,t:180,v:30,xp:6},
  kartoffel:{n:'Kartoffeln',e:'🥔',lv:11,t:220,v:35,xp:7},
  erdbeere:{n:'Erdbeeren',e:'🍓',lv:13,t:480,v:60,xp:10},
  tomate:{n:'Tomaten',e:'🍅',lv:15,t:360,v:50,xp:9}
};
const ANIMALS={
  huhn:{n:'Huhn',pl:'Hühner',pen:'Hühnergatter',e:'🐔',lv:1,feed:'hfutter',out:'ei',t:10,pc:30,ac:15,xp:1},
  kuh:{n:'Kuh',pl:'Kühe',pen:'Kuhweide',e:'🐄',lv:4,feed:'kfutter',out:'milch',t:60,pc:90,ac:45,xp:2},
  schwein:{n:'Schwein',pl:'Schweine',pen:'Schweinegatter',e:'🐖',lv:8,feed:'sfutter',out:'speck',t:240,pc:220,ac:110,xp:3},
  schaf:{n:'Schaf',pl:'Schafe',pen:'Schafweide',e:'🐑',lv:12,feed:'schfutter',out:'wolle',t:360,pc:380,ac:190,xp:4},
  ziege:{n:'Ziege',pl:'Ziegen',pen:'Ziegengatter',e:'🐐',lv:16,feed:'zfutter',out:'zmilch',t:480,pc:600,ac:300,xp:5}
};
const GOODS={
  ei:{n:'Eier',e:'🥚',v:15}, milch:{n:'Milch',e:'🥛',v:28}, speck:{n:'Speck',e:'🥓',v:45},
  wolle:{n:'Wolle',e:'🧶',v:55}, zmilch:{n:'Ziegenmilch',e:'🍼',v:70}
};
const TREES={
  apfel:{n:'Äpfel',tn:'Apfelbaum',e:'🍎',lv:6,t:90,v:14,c:80,xp:3},
  kirsche:{n:'Kirschen',tn:'Kirschbaum',e:'🍒',lv:9,t:150,v:20,c:150,xp:4},
  birne:{n:'Birnen',tn:'Birnbaum',e:'🍐',lv:12,t:240,v:26,c:250,xp:5},
  pflaume:{n:'Pflaumen',tn:'Pflaumenbaum',e:'🟣',lv:14,t:300,v:30,c:350,xp:6},
  kakao:{n:'Kakao',tn:'Kakaobaum',e:'🍫',lv:17,t:480,v:45,c:600,xp:8}
};
const BUYERS=['Bäuerin Marta','Opa Willi','Lehrerin Jule','Bäcker Tom','Nachbarin Rosa','Wanderer Finn','Imkerin Lotte','Koch Emil','Postbote Karl',
  'Försterin Ida','Schüler Max','Oma Hilde','Radler Jonas','Malerin Greta','Tierärztin Nora','Handwerker Paul','Studentin Mia','Spaziergänger Otto'];
const npcId=i=>ASSETS.has('npc'+i)?i:i%9;
const SHOP={n:'Hofladen',lv:1,c:20,start:4,max:12,per:10};
const crateCost=o=>40+20*(o.slots.length-SHOP.start);
const OBS={moos:{n:'Moos',e:'🍀',c:2,m:5},busch:{n:'Busch',e:'🌿',c:4,m:15},stamm:{n:'Baumstamm',e:'🪵',c:6,m:30},stein:{n:'Stein',e:'🪨',c:10,m:60},
  totholz:{n:'Umgestürzter Baum',e:'🌲',c:40,m:120,big:1},fels:{n:'Felsbrocken',e:'⛰️',c:60,m:240,big:1}};
const PATHC=2;
/* Land: jedes gekaufte Feld kostet LAND.b + LAND.p × (schon gekaufte Felder); eine Erweiterung kostet die Summe ihrer Felder */
const LAND={b:6,p:1};
const MACH={
  muehle:{n:'Futtermühle',e:'⚙️',lv:1,c:30},
  baeckerei:{n:'Bäckerei',e:'🥖',lv:2,c:40},
  molkerei:{n:'Molkerei',e:'🧈',lv:5,c:120},
  zuckermuehle:{n:'Zuckermühle',e:'🍬',lv:7,c:200},
  popcorn:{n:'Popcornmaschine',e:'🍿',lv:9,c:300},
  grill:{n:'Grill',e:'🔥',lv:10,c:350},
  kuchenofen:{n:'Kuchenofen',e:'🎂',lv:12,c:500},
  webstuhl:{n:'Webstuhl',e:'🧵',lv:14,c:700},
  saftpresse:{n:'Saftpresse',e:'🧃',lv:16,c:900},
  einkochen:{n:'Einkochküche',e:'🫕',lv:8,c:250},
  schoko:{n:'Schokoladenküche',e:'🍫',lv:18,c:900}
};
/* Ausbaustufen: ab welchem Level Stufe 2 und Stufe 3 kommen (Blatt „Levelplan“ der Tabelle).
   Jede Stufe macht die Arbeit schneller (Dauer × UPG_SPEED). Preis = Level der Stufe × UPG_PRICE.
   Tempo und Preise sind vorläufig, eingestellt wird in Schritt 6 (Balance). Hofladen hat keine Stufen. */
const UPG={a_huhn:[20,62],m_muehle:[20,64],m_baeckerei:[20,66],a_kuh:[20,68],m_molkerei:[20,70],m_zuckermuehle:[22,72],a_schwein:[23,74],
  m_einkochen:[24,76],m_popcorn:[26,78],m_grill:[28,80],a_schaf:[34,82],m_kuchenofen:[35,84],m_webstuhl:[40,86],a_ziege:[47,88],
  m_saftpresse:[47,90],m_schoko:[54,92]};
const UPG_SPEED={1:1,2:.8,3:.6}, UPG_PRICE={2:100,3:200};
const REC={
  hfutter:{n:'Hühnerfutter',e:'🥣',m:'muehle',lv:1,in:{weizen:2,mais:1},t:5,q:3,feed:1},
  kfutter:{n:'Kuhfutter',e:'🥣',m:'muehle',lv:4,in:{mais:2,karotte:1},t:10,q:3,feed:1},
  sfutter:{n:'Schweinefutter',e:'🥣',m:'muehle',lv:8,in:{karotte:2,soja:1},t:20,q:3,feed:1},
  schfutter:{n:'Schaffutter',e:'🥣',m:'muehle',lv:12,in:{weizen:3,soja:1},t:30,q:3,feed:1},
  zfutter:{n:'Ziegenfutter',e:'🥣',m:'muehle',lv:16,in:{mais:2,karotte:2},t:40,q:3,feed:1},
  brot:{n:'Brot',e:'🍞',m:'baeckerei',lv:2,in:{weizen:3},t:5},
  maisbrot:{n:'Maisbrot',e:'🫓',m:'baeckerei',lv:6,in:{mais:2,ei:2},t:30},
  sahne:{n:'Sahne',e:'🍶',m:'molkerei',lv:5,in:{milch:1},t:20},
  butter:{n:'Butter',e:'🧈',m:'molkerei',lv:6,in:{milch:2},t:30},
  kaese:{n:'Käse',e:'🧀',m:'molkerei',lv:8,in:{milch:3},t:60},
  zkaese:{n:'Ziegenkäse',e:'🧀',m:'molkerei',lv:17,in:{zmilch:2},t:90},
  zucker:{n:'Zucker',e:'🍬',m:'zuckermuehle',lv:7,in:{zuckerrohr:1},t:20},
  sirup:{n:'Sirup',e:'🍯',m:'zuckermuehle',lv:10,in:{zuckerrohr:4},t:90},
  keks:{n:'Kekse',e:'🍪',m:'baeckerei',lv:10,in:{weizen:2,ei:2,zucker:1},t:60},
  popcorn:{n:'Popcorn',e:'🍿',m:'popcorn',lv:9,in:{mais:2},t:30},
  bpopcorn:{n:'Butterpopcorn',e:'🍿',m:'popcorn',lv:11,in:{mais:2,butter:1},t:60},
  spiegelei:{n:'Speck mit Ei',e:'🍳',m:'grill',lv:10,in:{ei:4,speck:2},t:60},
  ofenkartoffel:{n:'Ofenkartoffel',e:'🍠',m:'grill',lv:11,in:{kartoffel:2,kaese:1},t:90},
  kkuchen:{n:'Karottenkuchen',e:'🍰',m:'kuchenofen',lv:12,in:{karotte:3,sahne:1,zucker:1},t:120},
  kukuchen:{n:'Kürbiskuchen',e:'🥧',m:'kuchenofen',lv:13,in:{kuerbis:3,weizen:2,ei:2},t:120},
  schal:{n:'Schal',e:'🧣',m:'webstuhl',lv:14,in:{wolle:2},t:120},
  pullover:{n:'Pullover',e:'🧥',m:'webstuhl',lv:15,in:{wolle:4},t:240},
  ksaft:{n:'Karottensaft',e:'🧃',m:'saftpresse',lv:16,in:{karotte:3},t:60},
  tsaft:{n:'Tomatensaft',e:'🍹',m:'saftpresse',lv:16,in:{tomate:2},t:90},
  esaft:{n:'Erdbeersaft',e:'🥤',m:'saftpresse',lv:17,in:{erdbeere:2},t:120},
  marmelade:{n:'Erdbeermarmelade',e:'🫙',m:'einkochen',lv:13,in:{erdbeere:2,zucker:1},t:240},
  muffin:{n:'Muffins',e:'🧁',m:'baeckerei',lv:8,in:{weizen:2,ei:1,zucker:1},t:45},
  apfelkuchen:{n:'Apfelkuchen',e:'🥧',m:'baeckerei',lv:9,in:{apfel:3,weizen:2,ei:2},t:120},
  kirschkuchen:{n:'Kirschkuchen',e:'🍰',m:'baeckerei',lv:11,in:{kirsche:3,weizen:2,ei:2,sahne:1},t:150},
  schokomuffin:{n:'Schokomuffins',e:'🧁',m:'baeckerei',lv:17,in:{kakao:1,weizen:2,ei:1,zucker:1},t:60},
  schokokuchen:{n:'Schokoladenkuchen',e:'🎂',m:'baeckerei',lv:18,in:{kakao:2,weizen:2,ei:2,butter:1},t:180},
  apfelmus:{n:'Apfelmus',e:'🫙',m:'einkochen',lv:8,in:{apfel:3,zucker:1},t:60},
  kuerbissuppe:{n:'Kürbissuppe',e:'🥣',m:'einkochen',lv:9,in:{kuerbis:2,sahne:1},t:90},
  kirschmarmelade:{n:'Kirschmarmelade',e:'🫙',m:'einkochen',lv:10,in:{kirsche:3,zucker:1},t:120},
  kartoffeleintopf:{n:'Kartoffeleintopf',e:'🍲',m:'einkochen',lv:11,in:{kartoffel:3,karotte:2,speck:1},t:150},
  birnenglas:{n:'Eingekochte Birnen',e:'🫙',m:'einkochen',lv:12,in:{birne:3,zucker:1},t:150},
  pflaumenmus:{n:'Pflaumenmus',e:'🫙',m:'einkochen',lv:14,in:{pflaume:3,zucker:1},t:180},
  schokomilch:{n:'Schokomilch',e:'🧋',m:'molkerei',lv:17,in:{kakao:1,milch:2},t:45},
  schokolade:{n:'Schokolade',e:'🍫',m:'schoko',lv:18,in:{kakao:2,zucker:1,milch:1},t:120},
  pralinen:{n:'Pralinen',e:'🍬',m:'schoko',lv:19,in:{kakao:2,sahne:1,zucker:1},t:180},
  bohneneintopf:{n:'Bohneneintopf',e:'🍲',m:'einkochen',lv:15,in:{soja:3,tomate:2,speck:1},t:180}
};
/* Gemeinsames Verzeichnis aller Waren mit Name, Platzhalter und Wert */
const ITEM={};
for(const k in CROPS) ITEM[k]={n:CROPS[k].n,e:CROPS[k].e,v:CROPS[k].v};
for(const k in GOODS) ITEM[k]={...GOODS[k]};
for(const k in TREES) ITEM[k]={n:TREES[k].n,e:TREES[k].e,v:TREES[k].v};
for(const k in REC){const r=REC[k];r.q=r.q||1;let s=0;for(const i in r.in)s+=ITEM[i].v*r.in[i];
  ITEM[k]={n:r.n,e:r.e,v:r.feed?0:Math.round((s*1.2+r.t*0.4)/r.q)};}
const EM={};for(const k in ITEM)EM[k]=ITEM[k].e;for(const k in ANIMALS)EM[k]=ANIMALS[k].e;for(const k in MACH)EM['m_'+k]=MACH[k].e;
for(const k in CROPS){EM[k+'_j']=EM[k+'_r']=CROPS[k].e;}
for(const k in TREES){EM[k+'_b']='🌳';EM[k+'_bf']='🌳';}
EM.keim='🌱';EM.m_laden='🏪';for(let i=0;i<18;i++)EM['npc'+i]='🚶';EM.uhr='⏱️';EM.haus='🏡';EM.post='📮';EM.weg='🟫';EM.scheune='🛖';EM.tafel='📋';EM.bauen='🔨';for(const k in OBS)EM['o_'+k]=OBS[k].e;
