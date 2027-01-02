/* Geogame, les lumières connectées : les lampes de la maison (Philips Hue, Tuya / Smart Life) suivent les jeux et la musique.

   Les lampes sont pilotées par un petit programme sur le PC fixe (lumieres/programme/). Ce fichier, chargé par lib/app.js sur chaque page
   d'écran, lui dit ce que l'écran montre. Sans la clé des lumières dans ce navigateur (donnée une fois par la page lumieres/), il ne fait rien :
   aucune connexion, aucun calcul.

   CE QU'UN JEU PEUT DIRE (tout est facultatif : chaque page a déjà son ambiance, d'après son dossier, voir PAGES plus bas)
     LUM.ambiance('lave')                 une ambiance du catalogue (AMBIANCES), tenue jusqu'à la suivante
     LUM.ambiance({c:['#ff7a00','#ffd23f'],l:.7,m:'derive',p:12})     ou la sienne : c couleurs (8 au plus), l clarté de 0 à 1,
                                          m mouvement ('fixe','derive','respire','feu','musique','vague' : une crête qui court de lampe en lampe), p période en secondes,
                                          u:1 avec 'musique' : toutes les lampes ensemble
     LUM.auto()                           retour à l'ambiance de la page
     LUM.signe('gagne')                   un court moment (SIGNES : gagne, bravo, perdu, erreur, alerte, boum, buzz, depart, noir, suspense, minuit),
                                          puis les lampes reviennent à l'ambiance ; ou ses propres étapes [{c,l,f:fondu,d:tenue}]
     LUM.musique(urlPochette,joue)        la musique joue : couleurs de la pochette, pas de couleur sur le rythme
     LUM.tempo(bpm)                       le jeu joue sa propre musique et en connaît le tempo (0 : elle s'arrête)

   CONFORT. Rien de ce que dit un jeu ne peut faire clignoter les lampes : le programme du PC lisse tout (fondus, au plus une pulsation marquée par
   seconde, aucune en mode calme). Inutile donc d'y penser ici, mais inutile aussi d'envoyer des signes en rafale : ils seraient espacés.

   LA LIAISON. Relais MQTT publics, messages chiffrés de bout en bout (AES-GCM) avec la clé des lumières : jeuxausol-lumieres-v1/<condensé>/
     c  les écrans (ambiances, signes)      q  la page des lumières (questions)      e  le programme (état détaillé, réponses)      p  le programme (présence)
   La clé ne quitte jamais la maison : elle arrive par l'ancre d'un lien (#l=…) ou par un code de liaison tapé à la main. */
(()=>{
if(window.LUM)return;
const moi=document.currentScript,RACINE=new URL('../',moi?.src||location.href).href,PARAM=new URLSearchParams(location.search),ESSAI=PARAM.get('relais'),
  RELAIS=ESSAI?[ESSAI]:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'],
  GARDE='geogame_lumieres',CLE=/^[A-Za-z0-9]{20}$/,BASE='jeuxausol-lumieres-v1/',T=new TextEncoder(),D=new TextDecoder();
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},deb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const hasard=(n=8,A='abcdefghijkmnpqrstuvwxyz23456789')=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>A[x%32]).join('');
const lit=()=>{try{const o=JSON.parse(localStorage.getItem(GARDE));return o&&CLE.test(o.l||'')?o.l:''}catch(e){return''}};

/* ---------- le catalogue : les ambiances ---------- */
const AMBIANCES={
  accueil:{c:['#ffb347','#ff7a59','#ffcf50'],l:.45,m:'derive',p:16},
  fete:{c:['#ff9a3c','#ff5f9e','#8a5cff','#3cc8ff'],l:.7,m:'derive',p:10},
  danse:{c:['#ff9a3c','#ff5f9e','#8a5cff','#3cc8ff'],l:.75,m:'musique',p:8},
  neon:{c:['#ff2bd6','#00e5ff','#7c4dff','#39ff14'],l:.7,m:'musique',p:8},
  cirque:{c:['#ffd23f','#ff6b6b','#4dd0e1','#8bc34a'],l:.7,m:'derive',p:10},
  prairie:{c:['#3fae49','#ffd23f','#7ad1ff'],l:.7,m:'derive',p:14},
  mare:{c:['#2e8b57','#7fdbff','#b8e986'],l:.6,m:'derive',p:14},
  jungle:{c:['#2e8b57','#c9a227','#8fbc5a'],l:.55,m:'derive',p:14},
  ocean:{c:['#1e90ff','#00c2c7','#2a52be','#7fdbff'],l:.6,m:'derive',p:12},
  tempete:{c:['#2a52be','#4b6ea8','#9fb8d8'],l:.4,m:'respire',p:7,amp:.2},
  banquise:{c:['#bfe9ff','#7ad1ff','#e8f8ff','#4aa8ff'],l:.7,m:'derive',p:16},
  ciel:{c:['#7ad1ff','#ffffff','#4aa8ff'],l:.7,m:'derive',p:16},
  carte:{c:['#4aa8ff','#3fae49','#ffd27a'],l:.6,m:'derive',p:16},
  lave:{c:['#ff3d00','#ff7a00','#ffb300'],l:.7,m:'feu',p:6,amp:.2},
  torches:{c:['#e0a040','#c97b2b','#ffd27a'],l:.5,m:'feu',p:8,amp:.15},
  bois:{c:['#e0a040','#ffd27a','#c97b2b'],l:.6,m:'derive',p:18},
  dojo:{c:['#ff5a2b','#ffcf50','#ffe9c8'],l:.55,m:'derive',p:14},
  manoir:{c:['#6a3fa0','#b8860b','#3b2a66'],l:.35,m:'respire',p:10,amp:.12},
  mystere:{c:['#7b2cbf','#c77dff','#5a3fd6'],l:.35,m:'respire',p:9,amp:.12},
  enquete:{c:['#2f5fa8','#9fb8d8','#4b6ea8'],l:.4,m:'derive',p:18},
  musee:{c:['#1b3b6f','#3a6ea5','#2a52be'],l:.25,m:'derive',p:16},
  suspense:{c:['#ff5a2b','#c9452b'],l:.4,m:'respire',p:6,amp:.2},
  laser:{c:['#ff3355','#3d5afe','#7c4dff'],l:.35,m:'derive',p:10},
  nuit:{c:['#243b8a','#3a2f7a','#1c4f8a'],l:.2,m:'respire',p:12,amp:.1},
  espace:{c:['#3d5afe','#00e5ff','#b388ff'],l:.45,m:'derive',p:12},
  hopital:{c:['#e8f6ff','#8fd3ff','#c8ffe8'],l:.7,m:'derive',p:20},
  or:{c:['#ffcf50','#ff9d2e','#fff0b3'],l:.65,m:'derive',p:12},
  plateau:{c:['#3a7bff','#ff4fa3','#ffffff','#7c4dff'],l:.7,m:'derive',p:9},
  cabaret:{c:['#d4213d','#ffcf50','#ffe9a8'],l:.55,m:'derive',p:14},
  bal:{c:['#7b2cbf','#ffcf50','#d4213d'],l:.5,m:'derive',p:12},
  hypnose:{c:['#7c4dff','#ff2bd6','#00e5ff'],l:.5,m:'derive',p:6},
  photo:{c:['#ffd9a8','#fff1dc','#ffc98a'],l:.55,m:'derive',p:20},
  espion:{c:['#39d98a','#1f8f6a','#b8ffd9'],l:.4,m:'derive',p:16},
  bar:{c:['#ff9d2e','#ff5f6d','#ffc371'],l:.5,m:'derive',p:14},
  bestiole:{c:['#ff8fd0','#ffd23f','#9be7ff'],l:.6,m:'respire',p:8,amp:.12},
  jukebox:{c:['#d9412f','#f08a24','#f7c342','#2c9c8f'],l:.5,m:'derive',p:14},
  /* les ambiances de la soirée, à lancer depuis la page des lumières (ça bouge, mais toujours en fondu) */
  arcenciel:{c:['#ff3b30','#ff9500','#ffe600','#34c759','#00b7ff','#af52de'],l:.75,m:'derive',p:4},
  tropiques:{c:['#ff7a00','#ff2b8a','#00c2a8','#ffd23f'],l:.75,m:'derive',p:5},
  bonbon:{c:['#ff8fd0','#9be7ff','#fff27a','#b8a6ff'],l:.75,m:'derive',p:4},
  aurore:{c:['#39ff9a','#00e5ff','#7c4dff','#b388ff'],l:.55,m:'derive',p:6},
  galaxie:{c:['#3d5afe','#ff2bd6','#00e5ff','#7c4dff'],l:.6,m:'derive',p:5},
  disco:{c:['#ff2bd6','#00e5ff','#ffe600','#7c4dff','#39ff14'],l:.8,m:'musique',p:6},
  boite:{c:['#3d5afe','#ff2bd6','#7c4dff'],l:.6,m:'musique',p:6},
  champagne:{c:['#ffcf50','#fff6dc','#ff9d2e','#ffe08a'],l:.8,m:'musique',p:6},
  latino:{c:['#ff3b30','#ff9500','#ffd23f','#ff2b8a'],l:.75,m:'musique',p:6},
  /* les effets : une crête de lumière qui court d'une lampe à l'autre (vague), ou toutes les lampes ensemble sur le rythme (u) */
  chenillard:{c:['#ff3b30','#ff9500','#ffe600','#34c759','#00b7ff','#af52de'],l:1,m:'vague',p:3},
  comete:{c:['#e8f6ff','#4aa8ff','#b388ff'],l:1,m:'vague',p:2.5},
  artifice:{c:['#ffcf50','#ff2b8a','#00e5ff','#39ff14','#ffffff'],l:1,m:'vague',p:2},
  incendie:{c:['#ff7a00','#ffb300','#ff5a1f'],l:1,m:'vague',p:2.5},
  unisson:{c:['#ff2bd6','#00e5ff','#ffe600','#7c4dff','#39ff14','#ff7a00'],l:1,m:'musique',p:6,amp:.3,u:1},
  club:{c:['#3d5afe','#ff2bd6','#00e5ff','#ffffff'],l:1,m:'musique',p:6,amp:.35,u:1},
  diner:{c:['#ffd9a8','#ffc98a','#ffe9c8'],l:.5,m:'derive',p:20},
  coucher:{c:['#ff7a3c','#ff4f7a','#7b2cbf','#ffb347'],l:.5,m:'derive',p:12},
  cheminee:{c:['#ff6a00','#ffb300','#ff3d00'],l:.45,m:'feu',p:8,amp:.18},
  slow:{c:['#ff5f9e','#b8a6ff','#ff9a3c'],l:.35,m:'respire',p:8,amp:.15},
  veilleur:{c:['#ffe2b8','#ffd2a2'],l:.7,m:'fixe',tr:1.5}, // les surprises de la tablette (bouton interdit, distributeur) au repos : un blanc chaud, qui laisse la place à tout autre écran
  cinema:{c:['#243b8a','#3a2f7a'],l:.15,m:'respire',p:12,amp:.08},
  /* 1, 2, 3 soleil : on avance, on ne bouge plus (un rouge orangé, plus doux qu'un rouge vif) */
  vert:{c:['#35d46a','#8be36b'],l:.75,m:'fixe',tr:.5},
  orange:{c:['#ffb300','#ffc94d'],l:.7,m:'fixe',tr:.4},
  rouge:{c:['#ff4b2b','#ff6a3d'],l:.6,m:'fixe',tr:.5},
  /* la musique s'arrête : la lumière revient */
  stop:{c:['#fff1dc','#ffe9c8'],l:.9,m:'fixe',tr:.4},
  sombre:{c:['#3a7bff','#7c4dff'],l:.28,m:'respire',p:7,amp:.12}};
/* ---------- chaque page a son ambiance : 'dossier' ou 'dossier?jeu' → [ambiance, rang] (0 accueil, 1 appli de soirée, 2 musique, 3 jeu) ---------- */
const A0='bouton:veilleur distributeur:veilleur devin:veilleur scanner:veilleur ascenseur:veilleur',A1='ensemble:fete salon:accueil jukebox:jukebox photos:photo missions:espion bar:bar oscars:cabaret bestiole:bestiole nappe:sombre baguette:fete',
  A3='ombres:torches carres:danse canards:cirque ballons:cirque dragon:nuit voitures:cirque dj:danse rythmes:danse karaoke:fete serveur:bar soleil:prairie tombeau:torches bombe:suspense imposteur:bal manoir:manoir fantome:manoir balle:fete '+
  'bille:bois vaisseau:espace chateaux:prairie braquage:or urgences:hopital tueur:enquete lac:enquete plateau:plateau sondage:or cachee:plateau punaise:carte crime:enquete bac:plateau mensonge:plateau '+
  'ouinon:plateau bruitages:cabaret repondeur:plateau journal:plateau traducteur:plateau bazar:or statues:neon blindtest:danse chaises:danse france:carte europe:carte flipper:neon '+
  'casse:musee hypno:hypnose pensees:mystere voyante:mystere monstre:nuit chifoumi:plateau preferes:fete aquarium:ocean musique:fete aventure:jungle soiree:fete '+
  'musique?lave:lave musique?rail:neon musique?temple3d:jungle musique?haie3d:prairie musique?mur3d:neon musique?vague3d:ocean musique?lasers:laser musique?geant:prairie '+
  'musique?vertige:ciel musique?route:accueil musique?arcade:neon musique?saute:neon musique?temple:jungle musique?laser:laser musique?dalles:banquise musique?lave3d:lave '+
  'musique?nenuphar:mare musique?pont:banquise musique?corde3d:fete musique?marelle:cirque musique?echo:neon musique?cible:cirque musique?peche:ocean musique?vraifaux:plateau '+
  'musique?monde:carte musique?cherche:cirque musique?enquete:enquete musique?noeuds:fete musique?canards:cirque musique?studio:photo '+
  'aventure?fragile:banquise aventure?ninja:dojo aventure?flaques:ocean aventure?banquise:banquise aventure?fruits:cirque aventure?tempete:tempete aventure?popcorn:or '+
  'soiree?statues:danse soiree?cercle:danse soiree?minuit:or soiree?piste:neon soiree?patate:danse soiree?tableaux:photo soiree?defile:cabaret soiree?fleches:neon '+
  'soiree?radeau:jungle soiree?chiffre:plateau',
  PAGES={};for(const[L,g]of[[A0,0],[A1,1],[A3,3]])for(const x of L.split(' ')){const[k,v]=x.split(':');PAGES[k]=[v,g]}
/* ---------- les signes : au plus dix étapes {c couleur, l clarté, f fondu, d tenue (secondes)} ---------- */
const SIGNES={
  gagne:[{c:'#ffcf50',l:1,f:.35,d:.7},{c:'#ffffff',l:.9,f:.6,d:.5}],
  bravo:[{c:'#5dff8a',l:.9,f:.3,d:.6}],
  perdu:[{c:'#ff5a2b',l:.25,f:.6,d:1.2}],
  erreur:[{c:'#ff4b2b',l:.6,f:.3,d:.5}],
  alerte:[{c:'#ff7a00',l:.9,f:.4,d:.8},{c:'#ff7a00',l:.35,f:.8,d:.2}],
  boum:[{c:'#ffffff',l:1,f:.25,d:.25},{c:'#ff7a00',l:.7,f:.6,d:.6},{c:'#c9452b',l:.2,f:1.5,d:1}],
  buzz:[{c:'#ffffff',l:1,f:.25,d:.35}],
  depart:[{c:'#ffffff',l:.9,f:.3,d:.4}],
  noir:[{l:.04,f:.8,d:2}],
  suspense:[{l:.15,f:2,d:3}],
  minuit:[{c:'#ffcf50',l:1,f:.3,d:.7},{c:'#ff5f9e',l:.9,f:.5,d:.7},{c:'#3cc8ff',l:.9,f:.5,d:.7},{c:'#ffffff',l:1,f:.5,d:.8}]};

/* ---------- où est-on ? ---------- */
const chemin=location.pathname.slice(new URL(RACINE).pathname.length).replace(/index\.html$/,''),dossier=chemin==='menu.html'?'menu':chemin===''?'canards':chemin.split('/')[0],
  jeu=PARAM.get('jeu')||'',ICI=dossier+(jeu?'?'+jeu:''),PAR_DEFAUT=dossier==='menu'?['accueil',0]:dossier==='lumieres'?null:PAGES[ICI]||PAGES[dossier]||['fete',/^[a-z0-9-]+$/.test(dossier)?3:0];

/* ---------- la clé : elle arrive par l'ancre du lien que le programme ouvre (#l=…), sur la page des lumières seulement ---------- */
let cle=lit();
if(dossier==='lumieres'){const m=/(?:^#|&)l=([A-Za-z0-9]{20})(?:&|$)/.exec(location.hash);addEventListener('hashchange',()=>{if(/(?:^#|&)l=[A-Za-z0-9]{20}(?:&|$)/.test(location.hash))location.reload()});
  if(m){cle=m[1];try{localStorage.setItem(GARDE,JSON.stringify({l:cle,t:Date.now()}))}catch(e){}history.replaceState(null,'',location.pathname+location.search)}}

/* ---------- le chiffrement ---------- */
async function coffre(secret,sel,tours){const base=await crypto.subtle.importKey('raw',T.encode(secret),'PBKDF2',false,['deriveKey']),
    K=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:T.encode(sel),iterations:tours},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  return{async ferme(o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},K,T.encode(JSON.stringify({...o,i:hasard(10),t:Date.now()})))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return b64(r)},
    /* un message rejoué plus tard, ou reçu deux fois par deux relais, est écarté */
    vus:new Map(),async ouvre(t){try{const o=deb64(String(t));if(o.length<28)return null;const m=JSON.parse(D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.subarray(0,12)},K,o.subarray(12))));
      if(!m||typeof m!=='object'||typeof m.i!=='string'||Math.abs(Date.now()-m.t)>600e3||this.vus.has(m.i))return null;this.vus.set(m.i,Date.now());if(this.vus.size>600)for(const[i,d]of this.vus)if(Date.now()-d>600e3)this.vus.delete(i);return m}catch(e){return null}}}}
const condense=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',T.encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('');
let mq=null;const mqtt_=()=>mq||(mq=window.mqtt?Promise.resolve():new Promise((ok,non)=>{const s=document.createElement('script');s.src=RACINE+'lib/mqtt.min.js';s.onload=ok;s.onerror=()=>{mq=null;non()};document.head.append(s)}));
/* les relais : le programme les écoute tous les trois, un seul suffit donc ici. On n'ouvre le suivant que si le premier tarde,
   ou (plus()) si le programme ne s'y montre pas : il n'a peut-être pas pu s'y brancher. */
function branche(sujets,surMessage,surLien){const C=[];let fini=false;
  const ouvre=i=>{if(fini||i>=RELAIS.length||i!==C.length)return;const c=mqtt.connect(RELAIS[i],{clientId:'gl'+hasard(8),clean:true,connectTimeout:12000,reconnectPeriod:3000,keepalive:20});C.push(c);
    c.on('connect',()=>{if(sujets.length)c.subscribe(sujets,{qos:0});surLien&&surLien(true)});c.on('close',()=>surLien&&surLien(false));c.on('error',()=>{});c.on('message',(t,p)=>surMessage(t,p.toString()));
    setTimeout(()=>{if(!C.some(x=>x.connected))ouvre(i+1)},4000)};ouvre(0);
  return{dit(s,t){let n=0;for(const c of C)if(c.connected&&!c.disconnecting){c.publish(s,t,{qos:0});n++}return n},ecoute(s){sujets.push(s);for(const c of C)if(c.connected)c.subscribe(s,{qos:0})},
    get lie(){return C.some(c=>c.connected)},plus(){ouvre(C.length)},etat(){return C.map((c,i)=>{let h=RELAIS[i];try{h=new URL(h).host}catch(e){}return h+(c.connected?' relié':' NON RELIÉ')})},
    ferme(){fini=true;for(const c of C)try{c.end(true)}catch(e){}}}}

/* ---------- la liaison avec le programme ---------- */
const SRC=hasard(8),suivis={etat:new Set(),presence:new Set()},attentes=new Map();
let souci='',L=null,pret=null,vu=0,presence=null,amb=null,rang=0,dernier='',tDernier=0,regarde=false,tLie=0;
const visible=()=>document.visibilityState==='visible',vivant=()=>Date.now()-vu<16e3;
function demarre(){if(pret||!CLE.test(cle)||!crypto.subtle)return pret;
  return pret=(async()=>{await mqtt_();const K=await coffre(cle,'geogame lumieres v1',60000),B=BASE+(await condense('geogame lumieres '+cle)).slice(0,24)+'/';
    const R=branche([B+'p'],async(t,p)=>{const m=await K.ouvre(p);if(!m)return;
      if(t===B+'p'){const avant=vivant();if(m.k==='x'){vu=0;presence=null}else{vu=Date.now();presence=m}for(const f of suivis.presence)try{f(presence)}catch(e){}if(!avant&&vivant())redit(true);return}
      if(m.k==='r'){const a=attentes.get(m.r);if(a){attentes.delete(m.r);a(m)}}else if(m.k==='e')for(const f of suivis.etat)try{f(m)}catch(e){}},
      ok=>{if(ok){tLie=Date.now();redit(true);if(regarde)L.dit('q',{q:'regard'})}});
    setInterval(()=>{if(!vivant()&&R.lie&&Date.now()-tLie>5000)R.plus()},5000);
    /* les messages partent un par un : le chiffrement est asynchrone, et deux ambiances demandées coup sur coup doivent arriver dans l'ordre */
    let file=Promise.resolve();L={K,B,R,dit(canal,o){const p=file.then(async()=>R.dit(B+canal,await K.ferme(o)));file=p.catch(()=>0);return p}};return L})().catch(e=>{pret=null;souci=String(e&&e.message||e||'?');return null})}
/* l'ambiance est redite toutes les 5 secondes : le programme rend les lampes quand plus aucun écran ne parle */
function redit(force){if(!L||!amb||!visible())return;if(!force&&!vivant()&&Date.now()-tLie>12e3)return;
  const m={k:'a',s:SRC,g:rang,j:ICI,a:amb},k=JSON.stringify(m);if(!force&&k===dernier&&Date.now()-tDernier<4500)return;dernier=k;tDernier=Date.now();L.dit('c',{...m,o:++numero}).then(n=>{if(n)partis++},()=>0);bat();L.K.ferme({k:'f',s:SRC}).then(x=>{adieu=x})}
/* l'au revoir est chiffré d'avance : quand la page se ferme, il n'y a plus le temps de le faire */
let adieu='',numero=0,partis=0; // chaque ambiance est numérotée : arrivée en retard par un autre relais, une ancienne ne remplace pas la nouvelle
/* le tempo d'un jeu : redit avec l'ambiance, avec l'âge du dernier battement (le programme l'oublie au bout de six secondes) */
let tempo=null;function bat(){if(!L||!tempo||!visible()||!vivant())return;const b=60/tempo.bpm;L.dit('c',{k:'t',s:SRC,bpm:tempo.bpm,age:((performance.now()-tempo.t)/1000)%b})}
setInterval(()=>{if(!L&&!pret&&amb&&cle)demarre()?.then(()=>redit(true));else redit(false)},5000); // une liaison qui n'a pas pu s'ouvrir est retentée
document.addEventListener('visibilitychange',()=>{if(!L)return;if(visible())redit(true);else if(amb){dernier='';L.dit('c',{k:'f',s:SRC})}});
addEventListener('pagehide',()=>{if(L&&amb&&adieu)L.R.dit(L.B+'c',adieu)});
const propre=a=>typeof a==='string'?AMBIANCES[a]?{n:a,...AMBIANCES[a]}:null:a&&typeof a==='object'?a:null;
function pose(a,g){a=propre(a);if(!a)return false;amb=a;rang=g;if(!cle)return false;if(L)redit(false);else demarre()?.then(()=>redit(true));return true}

/* ---------- les couleurs d'une image (la pochette qui joue) : jusqu'à quatre teintes vives ---------- */
const pochettes=new Map();
function palette(url){if(pochettes.has(url))return pochettes.get(url);const p=new Promise(ok=>{const i=new Image();i.crossOrigin='anonymous';i.onerror=()=>ok(null);
  i.onload=()=>{try{const k=document.createElement('canvas');k.width=k.height=24;const g=k.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,24,24);const P=g.getImageData(0,0,24,24).data,B=Array.from({length:12},()=>[0,0,0,0]);
      for(let q=0;q<P.length;q+=4){const r=P[q]/255,v=P[q+1]/255,b=P[q+2]/255,M=Math.max(r,v,b),m=Math.min(r,v,b),d=M-m;if(M<.22||d/M<.28)continue;
        const h=((M===r?(v-b)/d:M===v?2+(b-r)/d:4+(r-v)/d)*60+360)%360,w=d*M,o=B[(h/30)|0];o[0]+=w;o[1]+=Math.cos(h*Math.PI/180)*w;o[2]+=Math.sin(h*Math.PI/180)*w;o[3]+=d/M*w}
      const tri=B.map((o,j)=>({j,w:o[0],h:(Math.atan2(o[2],o[1])*180/Math.PI+360)%360,s:o[0]?o[3]/o[0]:0})).sort((a,b)=>b.w-a.w),C=[];
      for(const o of tri){if(o.w<tri[0].w*.14||o.w<.4||C.length>=4)break;if(C.some(c=>Math.min(Math.abs(c.h-o.h),360-Math.abs(c.h-o.h))<28))continue;C.push(o)}
      if(!C.length)return ok(null);if(C.length===1)C.push({h:(C[0].h+32)%360,s:C[0].s},{h:(C[0].h+328)%360,s:C[0].s});
      ok(C.map(o=>{const s=Math.min(1,Math.max(.6,o.s*1.15)),f=n=>{const k=(n+o.h/60)%6;return Math.round(255*(1-s*Math.max(0,Math.min(k,4-k,1))))};return'#'+[f(5),f(3),f(1)].map(x=>x.toString(16).padStart(2,'0')).join('')}))}catch(e){ok(null)}};i.src=url});
  pochettes.set(url,p);if(pochettes.size>40)pochettes.delete(pochettes.keys().next().value);return p}

/* ---------- relier un autre écran par un code tapé à la main (dix caractères, valable dix minutes, une seule fois) ---------- */
const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',netCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').replace(/[I1]/g,'L').replace(/0/g,'Q');
async function liaison(code){await mqtt_();return{K:await coffre(code,'geogame lumieres liaison',200000),S:BASE+'l/'+(await condense('geogame lumieres liaison '+code)).slice(0,24)}}
async function invite(){if(!CLE.test(cle))return null;const code=hasard(10,ALPHA),{K,S}=await liaison(code);let fait=false;
  const R=branche([S],async(t,p)=>{const m=await K.ouvre(p);if(!m||m.d!=='cle'||fait)return;fait=true;R.dit(S,await K.ferme({l:cle}));setTimeout(async()=>R.dit(S,await K.ferme({l:cle})),700);if(o.surFait)o.surFait();setTimeout(()=>R.ferme(),3000)}),
    o={code:code.slice(0,5)+'-'+code.slice(5),surFait:null,ferme(){fait=true;R.ferme()}};setTimeout(()=>o.ferme(),600e3);return o}
async function rejoint(saisie){const code=netCode(saisie);if(code.length!==10||!crypto.subtle)return false;const{K,S}=await liaison(code);
  return new Promise(ok=>{let n=0,fini=false;const fin=v=>{if(fini)return;fini=true;clearInterval(ti);setTimeout(()=>R.ferme(),500);ok(v)},
    R=branche([S],async(t,p)=>{const m=await K.ouvre(p);if(!m||!CLE.test(m.l||''))return;cle=m.l;try{localStorage.setItem(GARDE,JSON.stringify({l:cle,t:Date.now()}))}catch(e){}pret=null;L=null;fin(true)}),
    ti=setInterval(async()=>{if(++n>12)return fin(false);if(R.lie)R.dit(S,await K.ferme({d:'cle'}))},1500)})}

window.LUM={AMBIANCES,SIGNES,PAGES,RACINE,ESSAI,ici:ICI,
  get cle(){return cle},get reliee(){return CLE.test(cle)},get vivant(){return vivant()},get presence(){return vivant()?presence:null},get lie(){return!!L&&L.R.lie},get souci(){return souci},
  /* pour le bouton « Diagnostic » de la page des lumières : ce que cet écran sait de sa liaison (aucune clé) */
  diagnostic(){return['écran : '+ICI+', '+(visible()?'visible':'CACHÉ (un écran caché ne demande rien aux lampes)'),
    'relais : '+(L?L.R.etat().join(' ; ')||'aucun ouvert':'liaison pas encore ouverte'+(souci?' ('+souci+')':'')),
    'programme : '+(vivant()?'vu il y a '+Math.round((Date.now()-vu)/1000)+' s'+(presence?' (version '+presence.v+', '+presence.lampes+' lampe(s) choisie(s), interrupteur '+(presence.actif?'allumé':'COUPÉ')+', lampes '+(presence.tenu?'tenues':'au repos')+')':''):'PAS VU'),
    'ambiance de cet écran : '+(amb?'« '+(amb.n||'sur mesure')+' », rang '+rang+', '+partis+' envoi(s), le dernier il y a '+(tDernier?Math.round((Date.now()-tDernier)/1000)+' s':'jamais'):'aucune')]},
  ambiance:(a,g=PAR_DEFAUT?Math.max(PAR_DEFAUT[1],dossier==='lumieres'?3:0):3)=>pose(a,g),
  auto(){if(PAR_DEFAUT)return pose(PAR_DEFAUT[0],PAR_DEFAUT[1]);if(amb&&L)L.dit('c',{k:'f',s:SRC});amb=null;dernier='';return true},
  /* deux signes coup sur coup : le second est écarté (le programme les espacerait d'une seconde, le moment serait passé) */
  signe(s){const e=typeof s==='string'?SIGNES[s]:s;if(!Array.isArray(e)||!L||!visible()||!vivant()||Date.now()-this._s<900)return false;this._s=Date.now();L.dit('c',{k:'s',s:SRC,e});return true},
  musique(url,joue){const k=(joue?'1':'0')+(url||'');if(k===this._m)return;this._m=k;if(!joue)return void this.auto();const base=AMBIANCES.danse;pose({...base,n:'Musique'},Math.max(2,PAR_DEFAUT?PAR_DEFAUT[1]:2));
    if(url&&cle)palette(url).then(c=>{if(c&&this._m===k)pose({...base,n:'Musique',c},Math.max(2,PAR_DEFAUT?PAR_DEFAUT[1]:2))})},
  tempo(bpm){bpm=+bpm||0;if(bpm>=40&&bpm<=220){if(!tempo||tempo.bpm!==bpm){tempo={bpm,t:performance.now()};bat()}}else if(tempo){tempo=null;if(L&&vivant())L.dit('c',{k:'t',s:SRC,bpm:0})}},
  palette,
  /* pour la page des lumières */
  demarre:()=>demarre()||Promise.resolve(null),
  suis(quoi,f){suivis[quoi].add(f);return()=>suivis[quoi].delete(f)},
  async regarde(){const l=await demarre();if(!l)return false;if(!regarde){regarde=true;l.R.ecoute(l.B+'e');setInterval(()=>{if(visible()&&l.R.lie)l.dit('q',{q:'regard'})},7000)}l.dit('q',{q:'regard'});return true},
  async demande(q,plus={},attente=20e3){const l=await demarre();if(!l)return null;const n=hasard(8);return new Promise(ok=>{const t=setTimeout(()=>{attentes.delete(n);ok(null)},attente);attentes.set(n,m=>{clearTimeout(t);ok(m)});
    const va=async e=>{if(!attentes.has(n))return;if(!(await l.dit('q',{...plus,q,n}))&&e<10)setTimeout(()=>va(e+1),500)};va(0)})},
  lien:()=>CLE.test(cle)?RACINE+'lumieres/'+(ESSAI?'?relais='+encodeURIComponent(ESSAI):'')+'#l='+cle:'',invite,rejoint,
  oublie(){if(L){if(amb)L.dit('c',{k:'f',s:SRC});L.R.ferme()}cle='';L=null;pret=null;vu=0;try{localStorage.removeItem(GARDE)}catch(e){}}};
if(cle&&PAR_DEFAUT)LUM.auto();
})();
