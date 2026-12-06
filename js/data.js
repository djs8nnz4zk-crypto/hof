"use strict";
/* Sonnenacker · Bilder und Spieldaten (Pflanzen, Tiere, Bäume, Gebäude, Rezepte) */

/* ---------- Bilder: img/<id>.png, sofern die ID in js/assets.js steht. Sonst Platzhalter-Emoji. ---------- */
const ASSETS=new Set(window.HOF_ASSETS||[]);
const src=id=>'img/'+id+'.png';
/* Für CSS-Variablen: absolute Adresse, sonst würde der Pfad relativ zu css/ aufgelöst */
const cssSrc=id=>new URL(src(id),document.baseURI).href;
const COIN=()=>ASSETS.has('muenze')?'<img class="cn" src="'+src('muenze')+'" alt="Münzen">':'<span class="coin cn"></span>';

/* ---------- Spieldaten ---------- */
/* Freischalt-Level (lv) aller Inhalte folgen dem Blatt „Levelplan“ der Tabelle „Sonnenacker – Spielwerte“ (Stand Dezember 2026).
   Erfahrung bis zum nächsten Level: XP_F × Level ^ XP_E. Aufträge geben ORDER_XP ihrer Münzen als Erfahrung. */
const XP_F=25, XP_E=1.6, ORDER_XP=.2;
const MIN=60000, COLS=8, MAXQ=9, MAXFEED=3, MAXORD=6, MAXANI=6, SAVE_BASE='sonnenacker';
/* Früherer Speicher-Schlüssel (vor Dezember 2026): Stände von dort werden einmal übernommen */
const OLD_SAVE='hannas-hof-v1';
/* Zeiten (t, in Minuten) liegen in drei Bändern, damit eine kurze Sitzung reicht und niemand nach einer halben Stunde
   wieder nachschauen muss (Bauplan „Zeitbänder“):
   sofort 20–90 Sekunden (in der Sitzung mehrmals) · diese Sitzung 3–8 Minuten · bis später ab 3 Stunden.
   Zwischen 10 Minuten und 3 Stunden liegt nichts. Ausbaustufen machen Langes nie kürzer als 3 Stunden (prodMin). */
const CROPS={
  weizen:{n:'Weizen',e:'🌾',lv:1,t:0.5,v:2,xp:1},
  mais:{n:'Mais',e:'🌽',lv:1,t:1,v:4,xp:1},
  karotte:{n:'Karotten',e:'🥕',lv:4,t:1.5,v:6,xp:2},
  soja:{n:'Soja',e:'🫘',lv:6,t:4,v:9,xp:3},
  zuckerrohr:{n:'Zuckerrohr',e:'🎋',lv:8,t:6,v:12,xp:3},
  kuerbis:{n:'Kürbisse',e:'🎃',lv:11,t:180,v:30,xp:6},
  kartoffel:{n:'Kartoffeln',e:'🥔',lv:15,t:240,v:35,xp:7},
  erdbeere:{n:'Erdbeeren',e:'🍓',lv:22,t:480,v:60,xp:10},
  tomate:{n:'Tomaten',e:'🍅',lv:27,t:360,v:50,xp:9},
  salat:{n:'Salat',e:'🥬',lv:21,t:5,v:24,xp:5},
  flachs:{n:'Flachs',e:'🌾',lv:43,t:240,v:40,xp:8},
  baumwolle:{n:'Baumwolle',e:'☁️',lv:45,t:300,v:45,xp:9},
  /* Schritt 9: Level 61–100 */
  zwiebel:{n:'Zwiebeln',e:'🧅',lv:64,t:300,v:48,xp:9},
  sonnenblume:{n:'Sonnenblumen',e:'🌻',lv:70,t:420,v:58,xp:11},
  lavendel:{n:'Lavendel',e:'💜',lv:82,t:540,v:70,xp:13}
};
const ANIMALS={
  huhn:{n:'Huhn',pl:'Hühner',pen:'Hühnergatter',e:'🐔',lv:2,feed:'hfutter',out:'ei',t:1,pc:30,ac:15,xp:1},
  kuh:{n:'Kuh',pl:'Kühe',pen:'Kuhweide',e:'🐄',lv:5,feed:'kfutter',out:'milch',t:5,pc:90,ac:45,xp:2},
  schwein:{n:'Schwein',pl:'Schweine',pen:'Schweinegatter',e:'🐖',lv:10,feed:'sfutter',out:'speck',t:240,pc:220,ac:110,xp:3},
  schaf:{n:'Schaf',pl:'Schafe',pen:'Schafweide',e:'🐑',lv:19,feed:'schfutter',out:'wolle',t:360,pc:380,ac:190,xp:4},
  ziege:{n:'Ziege',pl:'Ziegen',pen:'Ziegengatter',e:'🐐',lv:32,feed:'zfutter',out:'zmilch',t:480,pc:600,ac:300,xp:5}
};
const GOODS={
  ei:{n:'Eier',e:'🥚',v:15}, milch:{n:'Milch',e:'🥛',v:28}, speck:{n:'Speck',e:'🥓',v:45},
  wolle:{n:'Wolle',e:'🧶',v:55}, zmilch:{n:'Ziegenmilch',e:'🍼',v:70}
};
const TREES={
  apfel:{n:'Äpfel',tn:'Apfelbaum',e:'🍎',lv:4,t:180,v:14,c:80,xp:3},
  kirsche:{n:'Kirschen',tn:'Kirschbaum',e:'🍒',lv:12,t:240,v:20,c:150,xp:4},
  birne:{n:'Birnen',tn:'Birnbaum',e:'🍐',lv:19,t:240,v:26,c:250,xp:5},
  pflaume:{n:'Pflaumen',tn:'Pflaumenbaum',e:'🟣',lv:24,t:300,v:30,c:350,xp:6},
  kakao:{n:'Kakao',tn:'Kakaobaum',e:'🍫',lv:34,t:480,v:45,c:600,xp:8},
  /* Beerensträucher: wie Obstbäume, einmal pflanzen, tragen immer wieder */
  brombeere:{n:'Brombeeren',tn:'Brombeerstrauch',e:'🫐',lv:18,t:180,v:22,c:200,xp:4},
  himbeere:{n:'Himbeeren',tn:'Himbeerstrauch',e:'🍓',lv:26,t:180,v:30,c:400,xp:5},
  johannisbeere:{n:'Johannisbeeren',tn:'Johannisbeerstrauch',e:'🍒',lv:38,t:240,v:38,c:700,xp:6},
  /* Bienenstock: steht wie ein Obstbaum, liefert Honig ohne Futter; im Baumenü unter Tiere (cat) */
  honig:{n:'Honig',tn:'Bienenstock',e:'🍯',lv:30,t:240,v:32,c:500,xp:5,cat:'tiere'},
  kaffeekirsche:{n:'Kaffeekirschen',tn:'Kaffeestrauch',e:'☕',lv:58,t:300,v:40,c:800,xp:7},
  /* Schritt 9 */
  heidelbeere:{n:'Heidelbeeren',tn:'Heidelbeerstrauch',e:'🫐',lv:61,t:300,v:44,c:900,xp:8},
  walnuss:{n:'Walnüsse',tn:'Walnussbaum',e:'🌰',lv:76,t:420,v:55,c:1100,xp:10},
  pfirsich:{n:'Pfirsiche',tn:'Pfirsichbaum',e:'🍑',lv:88,t:480,v:62,c:1300,xp:11}
};
const BUYERS=['Bäuerin Marta','Opa Willi','Lehrerin Jule','Bäcker Tom','Nachbarin Rosa','Wanderer Finn','Imkerin Lotte','Koch Emil','Postbote Karl',
  'Försterin Ida','Schüler Max','Oma Hilde','Radler Jonas','Malerin Greta','Tierärztin Nora','Handwerker Paul','Studentin Mia','Spaziergänger Otto'];
const npcId=i=>ASSETS.has('npc'+i)?i:i%9;
const SHOP={n:'Hofladen',lv:4,c:20,start:4,max:12,per:10};
const crateCost=o=>40+20*(o.slots.length-SHOP.start);
const OBS={moos:{n:'Moos',e:'🍀',c:2,m:0.5},busch:{n:'Busch',e:'🌿',c:4,m:1},stamm:{n:'Baumstamm',e:'🪵',c:6,m:3},stein:{n:'Stein',e:'🪨',c:10,m:5},
  totholz:{n:'Umgestürzter Baum',e:'🌲',c:40,m:180,big:1},fels:{n:'Felsbrocken',e:'⛰️',c:60,m:360,big:1}};
/* Wegarten (Schritt 10): Erdweg wie bisher, die anderen nur zum Gestalten und teurer. Alle ohne Richtung, damit
   Ecken passen. fuge = Farbe der schmalen Lücke zwischen zwei Wegstücken */
const WEGE={erde:{n:'Erdweg',img:'weg',c:2,fuge:'#d2803b'},kies:{n:'Kiesweg',img:'weg_kies',c:4,fuge:'#9c8572'},
  tritt:{n:'Trittsteine',img:'weg_tritt',c:6,fuge:'#6f8a1e'},holz:{n:'Holzscheiben',img:'weg_holz',c:8,fuge:'#7a4420'},
  pflaster:{n:'Pflaster',img:'weg_pflaster',c:12,fuge:'#8f8a5a'}};
/* Aussehen des Wohnhauses, frei wählbar im Wohnhaus (S.haus); alle 2×3 Felder */
const HAUS={hallen:{n:'Hallenhaus',img:'haus'},alpen:{n:'Alpenhaus',img:'haus_alpen'},bunt:{n:'Fachwerkhaus',img:'haus_bunt'}};
const hausImg=()=>{const h=HAUS[S.haus]||HAUS.hallen;return ASSETS.has(h.img)?h.img:'haus';};
const wegArt=o=>o&&WEGE[o.w]?o.w:'erde';
/* Land: jedes gekaufte Feld kostet LAND.b + LAND.p × (schon gekaufte Felder); eine Erweiterung kostet die Summe ihrer Felder */
const LAND={b:6,p:1};
const MACH={
  muehle:{n:'Futtermühle',e:'⚙️',lv:2,c:30},
  baeckerei:{n:'Bäckerei',e:'🥖',lv:3,c:40},
  molkerei:{n:'Molkerei',e:'🧈',lv:6,c:120},
  zuckermuehle:{n:'Zuckermühle',e:'🍬',lv:9,c:200},
  popcorn:{n:'Popcornmaschine',e:'🍿',lv:13,c:300},
  grill:{n:'Grill',e:'🔥',lv:15,c:350},
  kuchenofen:{n:'Kuchenofen',e:'🎂',lv:20,c:500},
  webstuhl:{n:'Webstuhl',e:'🧵',lv:25,c:700},
  saftpresse:{n:'Saftpresse',e:'🧃',lv:32,c:900},
  einkochen:{n:'Einkochküche',e:'🫕',lv:12,c:250},
  schoko:{n:'Schokoladenküche',e:'🍫',lv:39,c:1200},
  saegewerk:{n:'Sägewerk',e:'🪚',lv:50,c:2500},
  schreinerei:{n:'Schreinerei',e:'🪑',lv:53,c:3000},
  roesterei:{n:'Rösterei',e:'☕',lv:59,c:3500}
};
/* Ausbaustufen: ab welchem Level Stufe 2 und Stufe 3 kommen (Blatt „Levelplan“ der Tabelle,
   die fünf Stufen von Level 20 auf 20–23 verteilt).
   Gatter: jede Stufe macht die Arbeit schneller (Dauer × UPG_SPEED). Gebäude: jede Stufe gibt einen Platz mehr,
   der gleichzeitig arbeitet (seit 06.12.2026, vorher auch schneller). Preis = Level der Stufe × UPG_PRICE.
   Molkerei und Einkochküche Stufe 2 früher (12 und 15 statt 23 und 24): dort ist fast alles lang.
   Tempo und Preise sind vorläufig, eingestellt wird in Schritt 6 (Balance). Hofladen hat keine Stufen. */
const UPG={a_huhn:[20,62],m_muehle:[20,64],m_baeckerei:[21,66],a_kuh:[22,68],m_molkerei:[12,70],m_zuckermuehle:[22,72],a_schwein:[23,74],
  m_einkochen:[15,76],m_popcorn:[26,78],m_grill:[28,80],a_schaf:[34,82],m_kuchenofen:[35,84],m_webstuhl:[40,86],a_ziege:[47,88],
  m_saftpresse:[47,90],m_schoko:[54,92],m_saegewerk:[65,94],m_schreinerei:[68,96],m_roesterei:[74,98]};
/* Waldbäume (Schritt 7.5): stehen frei auf dem Rasen, wachsen einmal heran (t Minuten) und geben beim Fällen
   q Stämme. Danach ist der Platz wieder frei, man pflanzt neu. */
const WOOD={
  birke:{n:'Birke',lv:49,t:360,c:40,out:'birkenstamm',q:3,xp:8},
  kiefer:{n:'Kiefer',lv:49,t:480,c:50,out:'kiefernstamm',q:3,xp:9},
  eiche:{n:'Eiche',lv:52,t:720,c:80,out:'eichenstamm',q:3,xp:12}
};
const LOGS={birkenstamm:{n:'Birkenstämme',e:'🪵',v:30},kiefernstamm:{n:'Kiefernstämme',e:'🪵',v:36},eichenstamm:{n:'Eichenstämme',e:'🪵',v:50}};
const UPG_SPEED={1:1,2:.8,3:.6}, UPG_PRICE={2:100,3:200};
const REC={
  hfutter:{n:'Hühnerfutter',e:'🥣',m:'muehle',lv:2,in:{weizen:2,mais:1},t:0.5,q:3,feed:1},
  kfutter:{n:'Kuhfutter',e:'🥣',m:'muehle',lv:5,in:{mais:2,karotte:1},t:1,q:3,feed:1},
  sfutter:{n:'Schweinefutter',e:'🥣',m:'muehle',lv:10,in:{karotte:2,soja:1},t:1,q:3,feed:1},
  schfutter:{n:'Schaffutter',e:'🥣',m:'muehle',lv:19,in:{weizen:3,soja:1},t:1.5,q:3,feed:1},
  zfutter:{n:'Ziegenfutter',e:'🥣',m:'muehle',lv:32,in:{mais:2,karotte:2},t:1.5,q:3,feed:1},
  brot:{n:'Brot',e:'🍞',m:'baeckerei',lv:3,in:{weizen:3},t:1},
  maisbrot:{n:'Maisbrot',e:'🫓',m:'baeckerei',lv:7,in:{mais:2,ei:2},t:5},
  sahne:{n:'Sahne',e:'🍶',m:'molkerei',lv:6,in:{milch:1},t:3},
  butter:{n:'Butter',e:'🧈',m:'molkerei',lv:8,in:{milch:2},t:4},
  kaese:{n:'Käse',e:'🧀',m:'molkerei',lv:10,in:{milch:3},t:180},
  zkaese:{n:'Ziegenkäse',e:'🧀',m:'molkerei',lv:35,in:{zmilch:2},t:240},
  zucker:{n:'Zucker',e:'🍬',m:'zuckermuehle',lv:9,in:{zuckerrohr:1},t:1.5},
  sirup:{n:'Sirup',e:'🍯',m:'zuckermuehle',lv:14,in:{zuckerrohr:4},t:180},
  keks:{n:'Kekse',e:'🍪',m:'baeckerei',lv:16,in:{weizen:2,ei:2,zucker:1},t:6},
  popcorn:{n:'Popcorn',e:'🍿',m:'popcorn',lv:13,in:{mais:2},t:1},
  bpopcorn:{n:'Butterpopcorn',e:'🍿',m:'popcorn',lv:16,in:{mais:2,butter:1},t:5},
  spiegelei:{n:'Speck mit Ei',e:'🍳',m:'grill',lv:15,in:{ei:4,speck:2},t:5},
  ofenkartoffel:{n:'Ofenkartoffel',e:'🍠',m:'grill',lv:16,in:{kartoffel:2,kaese:1},t:180},
  kkuchen:{n:'Karottenkuchen',e:'🍰',m:'kuchenofen',lv:20,in:{karotte:3,sahne:1,zucker:1},t:240},
  kukuchen:{n:'Kürbiskuchen',e:'🥧',m:'kuchenofen',lv:22,in:{kuerbis:3,weizen:2,ei:2},t:240},
  schal:{n:'Schal',e:'🧣',m:'webstuhl',lv:25,in:{wolle:2},t:240},
  pullover:{n:'Pullover',e:'🧥',m:'webstuhl',lv:28,in:{wolle:4},t:360},
  ksaft:{n:'Karottensaft',e:'🧃',m:'saftpresse',lv:32,in:{karotte:3},t:5},
  tsaft:{n:'Tomatensaft',e:'🍹',m:'saftpresse',lv:33,in:{tomate:2},t:180},
  esaft:{n:'Erdbeersaft',e:'🥤',m:'saftpresse',lv:36,in:{erdbeere:2},t:180},
  marmelade:{n:'Erdbeermarmelade',e:'🫙',m:'einkochen',lv:23,in:{erdbeere:2,zucker:1},t:360},
  muffin:{n:'Muffins',e:'🧁',m:'baeckerei',lv:11,in:{weizen:2,ei:1,zucker:1},t:6},
  apfelkuchen:{n:'Apfelkuchen',e:'🥧',m:'baeckerei',lv:14,in:{apfel:3,weizen:2,ei:2},t:240},
  kirschkuchen:{n:'Kirschkuchen',e:'🍰',m:'baeckerei',lv:17,in:{kirsche:3,weizen:2,ei:2,sahne:1},t:300},
  schokomuffin:{n:'Schokomuffins',e:'🧁',m:'baeckerei',lv:36,in:{kakao:1,weizen:2,ei:1,zucker:1},t:8},
  schokokuchen:{n:'Schokoladenkuchen',e:'🎂',m:'baeckerei',lv:40,in:{kakao:2,weizen:2,ei:2,butter:1},t:360},
  apfelmus:{n:'Apfelmus',e:'🫙',m:'einkochen',lv:12,in:{apfel:3,zucker:1},t:180},
  kuerbissuppe:{n:'Kürbissuppe',e:'🥣',m:'einkochen',lv:13,in:{kuerbis:2,sahne:1},t:180},
  kirschmarmelade:{n:'Kirschmarmelade',e:'🫙',m:'einkochen',lv:17,in:{kirsche:3,zucker:1},t:240},
  kartoffeleintopf:{n:'Kartoffeleintopf',e:'🍲',m:'einkochen',lv:18,in:{kartoffel:3,karotte:2,speck:1},t:300},
  birnenglas:{n:'Eingekochte Birnen',e:'🫙',m:'einkochen',lv:20,in:{birne:3,zucker:1},t:300},
  pflaumenmus:{n:'Pflaumenmus',e:'🫙',m:'einkochen',lv:26,in:{pflaume:3,zucker:1},t:300},
  schokomilch:{n:'Schokomilch',e:'🧋',m:'molkerei',lv:37,in:{kakao:1,milch:2},t:5},
  schokolade:{n:'Schokolade',e:'🍫',m:'schoko',lv:39,in:{kakao:2,zucker:1,milch:1},t:240},
  pralinen:{n:'Pralinen',e:'🍬',m:'schoko',lv:40,in:{kakao:2,sahne:1,zucker:1},t:300},
  bohneneintopf:{n:'Bohneneintopf',e:'🍲',m:'einkochen',lv:29,in:{soja:3,tomate:2,speck:1},t:300},
  /* Schritt 7.1: Brötchen, Pommes, Burger (Levelplan) */
  broetchen:{n:'Brötchen',e:'🥯',m:'baeckerei',lv:9,in:{weizen:2},t:1},
  pommes:{n:'Pommes',e:'🍟',m:'grill',lv:17,in:{kartoffel:2},t:4},
  speckburger:{n:'Speckburger',e:'🍔',m:'grill',lv:28,in:{broetchen:1,speck:1,tomate:1},t:6},
  kaeseburger:{n:'Käseburger',e:'🍔',m:'grill',lv:34,in:{broetchen:1,speck:1,kaese:1},t:6},
  sojaburger:{n:'Sojaburger',e:'🍔',m:'grill',lv:42,in:{broetchen:1,soja:2,tomate:1},t:6},
  hofburger:{n:'Hofburger',e:'🍔',m:'grill',lv:48,in:{broetchen:1,speck:1,kaese:1,ei:1},t:8},
  /* Schritt 7.2: Salatteller und Obstsalat (Einkochküche = Hofküche) */
  salatteller:{n:'Salatteller',e:'🥗',m:'einkochen',lv:30,in:{salat:2,tomate:1,karotte:1},t:4},
  obstsalat:{n:'Obstsalat',e:'🥣',m:'einkochen',lv:38,in:{apfel:1,birne:1,himbeere:1,johannisbeere:1},t:4},
  /* Schritt 7.3: Karamell (Zuckermühle) */
  karamell:{n:'Karamell',e:'🟫',m:'zuckermuehle',lv:24,in:{zucker:2,butter:1},t:6},
  honigkaramell:{n:'Honigkaramell',e:'🍯',m:'zuckermuehle',lv:31,in:{karamell:1,honig:1},t:180},
  bonbons:{n:'Karamellbonbons',e:'🍬',m:'zuckermuehle',lv:41,in:{karamell:2,zucker:1},t:180},
  /* Schritt 7.4: Stoffe und Kleidung (Webstuhl) */
  leinen:{n:'Leinen',e:'🧻',m:'webstuhl',lv:43,in:{flachs:3},t:8},
  leinenhose:{n:'Leinenhose',e:'👖',m:'webstuhl',lv:44,in:{leinen:2},t:300},
  leinenkleid:{n:'Leinenkleid',e:'👗',m:'webstuhl',lv:45,in:{leinen:3},t:360},
  bwstoff:{n:'Baumwollstoff',e:'🧻',m:'webstuhl',lv:46,in:{baumwolle:3},t:8},
  tshirt:{n:'T-Shirt',e:'👕',m:'webstuhl',lv:47,in:{bwstoff:2},t:300},
  bluse:{n:'Baumwollbluse',e:'👚',m:'webstuhl',lv:47,in:{bwstoff:3},t:360},
  /* Schritt 7.5: Holzkette. Sägewerk macht aus Stämmen Bretter und Balken, die Schreinerei Möbel (moebel: fürs Hofcafé,
     nicht in Aufträgen) und Spielzeug */
  birkenbrett:{n:'Birkenbretter',e:'🪵',m:'saegewerk',lv:50,in:{birkenstamm:1},t:3,q:2},
  kiefernbrett:{n:'Kiefernbretter',e:'🪵',m:'saegewerk',lv:51,in:{kiefernstamm:1},t:4,q:2},
  kiefernbalken:{n:'Kiefernbalken',e:'🪵',m:'saegewerk',lv:51,in:{kiefernstamm:2},t:8},
  eichenbrett:{n:'Eichenbretter',e:'🪵',m:'saegewerk',lv:53,in:{eichenstamm:1},t:6,q:2},
  birkenstuhl:{n:'Birkenstuhl',e:'🪑',m:'schreinerei',lv:53,in:{birkenbrett:3},t:240,moebel:1},
  bauklotz:{n:'Bauklötze',e:'🧱',m:'schreinerei',lv:54,in:{birkenbrett:2},t:180},
  kiefernbank:{n:'Kiefernbank',e:'🪑',m:'schreinerei',lv:55,in:{kiefernbrett:3,kiefernbalken:1},t:300,moebel:1},
  holzpferd:{n:'Holzpferd',e:'🐴',m:'schreinerei',lv:55,in:{birkenbrett:3},t:300},
  eichentisch:{n:'Eichentisch',e:'🪵',m:'schreinerei',lv:56,in:{eichenbrett:4},t:360,moebel:1},
  kiefernregal:{n:'Kiefernregal',e:'🗄️',m:'schreinerei',lv:57,in:{kiefernbrett:4,kiefernbalken:1},t:360,moebel:1},
  eisenbahn:{n:'Holzeisenbahn',e:'🚂',m:'schreinerei',lv:57,in:{birkenbrett:4},t:360},
  /* Schritt 7.6: Kaffee */
  roestkaffee:{n:'Röstkaffee',e:'☕',m:'roesterei',lv:59,in:{kaffeekirsche:3},t:180},
  /* Nur fürs Hofcafé (cafe: nicht in Aufträgen) */
  kaffee:{n:'Kaffee',e:'☕',m:'roesterei',lv:59,in:{roestkaffee:1},t:1,cafe:1},
  milchkaffee:{n:'Milchkaffee',e:'☕',m:'roesterei',lv:60,in:{roestkaffee:1,milch:1},t:1.5,cafe:1},
  /* Schritt 9: Level 61–100. Zutaten kommen später in neuen Rezepten wieder (Heidelbeeren bis zur Torte). */
  hmuffin:{n:'Heidelbeermuffins',e:'🧁',m:'baeckerei',lv:63,in:{heidelbeere:2,weizen:2,ei:1,zucker:1},t:8},
  zsuppe:{n:'Zwiebelsuppe',e:'🥣',m:'einkochen',lv:66,in:{zwiebel:3,sahne:1},t:180},
  pizza:{n:'Pizza',e:'🍕',m:'kuchenofen',lv:67,in:{weizen:2,tomate:2,kaese:1,zwiebel:1},t:180},
  hmarmelade:{n:'Heidelbeermarmelade',e:'🫙',m:'einkochen',lv:69,in:{heidelbeere:3,zucker:1},t:240},
  soel:{n:'Sonnenblumenöl',e:'🫒',m:'saftpresse',lv:71,in:{sonnenblume:2},t:180},
  wollmuetze:{n:'Wollmütze',e:'🧶',m:'webstuhl',lv:73,in:{wolle:3},t:300},
  hpfannkuchen:{n:'Heidelbeerpfannkuchen',e:'🥞',m:'grill',lv:75,in:{weizen:2,ei:2,milch:1,heidelbeere:2,sirup:1},t:8},
  sbrot:{n:'Sonnenblumenbrot',e:'🍞',m:'baeckerei',lv:77,in:{weizen:3,sonnenblume:1},t:8},
  schaukelstuhl:{n:'Schaukelstuhl',e:'🪑',m:'schreinerei',lv:78,in:{kiefernbrett:4,birkenbrett:2},t:360,moebel:1},
  wkuchen:{n:'Walnusskuchen',e:'🍰',m:'kuchenofen',lv:79,in:{walnuss:3,weizen:2,ei:2,butter:1},t:300},
  bratkartoffeln:{n:'Bratkartoffeln',e:'🥔',m:'grill',lv:81,in:{kartoffel:3,zwiebel:1,soel:1},t:8},
  lkeks:{n:'Lavendelkekse',e:'🍪',m:'baeckerei',lv:83,in:{lavendel:1,weizen:2,butter:1,zucker:1},t:6},
  heisseschoko:{n:'Heiße Schokolade',e:'☕',m:'schoko',lv:85,in:{kakao:1,milch:2,zucker:1},t:4},
  wpralinen:{n:'Walnusspralinen',e:'🍫',m:'schoko',lv:86,in:{walnuss:2,schokolade:1,sahne:1},t:300},
  lsirup:{n:'Lavendelsirup',e:'🍶',m:'zuckermuehle',lv:87,in:{lavendel:2,zucker:2},t:240},
  psaft:{n:'Pfirsichsaft',e:'🧃',m:'saftpresse',lv:89,in:{pfirsich:2},t:180},
  puppenhaus:{n:'Puppenhaus',e:'🏠',m:'schreinerei',lv:90,in:{birkenbrett:4,kiefernbrett:2,kiefernbalken:1},t:420},
  pmarmelade:{n:'Pfirsichmarmelade',e:'🫙',m:'einkochen',lv:91,in:{pfirsich:3,zucker:1},t:300},
  sommersalat:{n:'Sommersalat',e:'🥗',m:'einkochen',lv:93,in:{salat:2,pfirsich:1,walnuss:1,soel:1},t:5},
  lkissen:{n:'Lavendelkissen',e:'🛏️',m:'webstuhl',lv:94,in:{leinen:1,lavendel:2},t:300},
  hkaesekuchen:{n:'Heidelbeer-Käsekuchen',e:'🍰',m:'kuchenofen',lv:96,in:{kaese:1,heidelbeere:2,ei:2,weizen:1},t:300},
  muesli:{n:'Müsliriegel',e:'🥜',m:'baeckerei',lv:97,in:{sonnenblume:1,walnuss:1,heidelbeere:1,honig:1},t:6},
  zbrot:{n:'Zwiebelbrot',e:'🍞',m:'baeckerei',lv:99,in:{weizen:3,zwiebel:2},t:8},
  torte:{n:'Sonnenacker-Torte',e:'🎂',m:'kuchenofen',lv:100,in:{erdbeere:2,heidelbeere:2,sahne:2,schokolade:1,weizen:2},t:480},
  /* Popcornmaschine (06.12.2026): drei kurze, ein langes für über Nacht */
  zpopcorn:{n:'Zuckerpopcorn',e:'🍿',m:'popcorn',lv:18,in:{mais:2,zucker:1},t:1.5},
  kpopcorn:{n:'Käsepopcorn',e:'🍿',m:'popcorn',lv:21,in:{mais:2,kaese:1},t:6},
  karpopcorn:{n:'Karamellpopcorn',e:'🍿',m:'popcorn',lv:25,in:{mais:2,karamell:1},t:6},
  hpopcorn:{n:'Honig-Popcornbällchen',e:'🍿',m:'popcorn',lv:31,in:{mais:3,honig:1,butter:1},t:180}
};
/* Hofcafé (Schritt 7.7): 3×2 Felder wie die Scheune. Innen ein Raster (cols × rows) für Tische und Stühle aus der
   Schreinerei. Ein Stuhl oder eine Bank direkt neben einem Tisch ist ein Sitzplatz; wie viele genutzt werden, hängt
   vom Level ab (seats: [ab Level, Plätze]). Gäste sind die 18 Dorfleute, sie warten nie ungeduldig. */
const CAFE={n:'Hofcafé',lv:59,c:5000,cols:10,rows:4,seats:[[59,4],[65,6],[75,8],[85,10],[95,12]],
  furn:{eichentisch:'tisch',birkenstuhl:'stuhl',kiefernbank:'stuhl',schaukelstuhl:'stuhl',kiefernregal:'regal'},
  menu:['kaffee','milchkaffee','schokomilch','milch','ksaft','tsaft','esaft','kkuchen','kukuchen','apfelkuchen','kirschkuchen',
    'schokokuchen','speckburger','kaeseburger','sojaburger','hofburger','obstsalat','salatteller',
    'pizza','hpfannkuchen','wkuchen','heisseschoko','psaft','hkaesekuchen','torte']};
/* Gemeinsames Verzeichnis aller Waren mit Name, Platzhalter und Wert */
const ITEM={};
for(const k in CROPS) ITEM[k]={n:CROPS[k].n,e:CROPS[k].e,v:CROPS[k].v};
for(const k in GOODS) ITEM[k]={...GOODS[k]};
for(const k in TREES) ITEM[k]={n:TREES[k].n,e:TREES[k].e,v:TREES[k].v};
for(const k in LOGS) ITEM[k]={...LOGS[k]};
for(const k in REC){const r=REC[k];r.q=r.q||1;let s=0;for(const i in r.in)s+=ITEM[i].v*r.in[i];
  ITEM[k]={n:r.n,e:r.e,v:r.feed?0:Math.round((s*1.2+r.t*0.4)/r.q)};}
const EM={};for(const k in ITEM)EM[k]=ITEM[k].e;for(const k in ANIMALS)EM[k]=ANIMALS[k].e;for(const k in MACH)EM['m_'+k]=MACH[k].e;
for(const k in CROPS){EM[k+'_j']=EM[k+'_r']=CROPS[k].e;}
for(const k in TREES){EM[k+'_b']='🌳';EM[k+'_bf']='🌳';}
for(const k in WOOD){EM[k]='🌲';EM[k+'_s']='🌱';}
EM.keim='🌱';EM.m_laden='🏪';for(let i=0;i<18;i++)EM['npc'+i]='🚶';EM.uhr='⏱️';EM.haus='🏡';EM.post='📮';EM.weg='🟫';EM.scheune='🛖';EM.tafel='📋';EM.bauen='🔨';for(const k in OBS)EM['o_'+k]=OBS[k].e;
