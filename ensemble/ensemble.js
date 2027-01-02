/* Les écrans de la soirée : cette page s'ouvre sur chaque écran de la maison, et chacun y reçoit son rôle (?r=…).
     salon   l'écran qui reste allumé toute la soirée : photos en grand, missions et juke-box à droite, chacun dans sa zone
     tele    la bestiole à l'accueil et aux pauses, les jeux lancés depuis la télécommande, la cérémonie des Oscars
     sol     le vidéoprojecteur : une veille sombre, puis les jeux au sol
     mur     la tablette accrochée au mur : les surprises (devin, bestiole, distributeur, bouton…) s'y relaient au fil de la soirée (tablette.js)
     tout    un écran en plus (tablette…) : toutes les applis, une à la fois, comme l'ancienne page « sur un seul écran » (le bar : avec &bar)
   Tous les écrans rejoignent la même soirée (lib/applis.js) et obéissent à la télécommande de l'hôte (m.html) : la liaison est dans regie.js.
   Une appli déjà tenue par un autre écran (annoncée sur …/a/<dossier>) s'ouvre ici en copie (#suit=CODE) : un seul écran tient ses comptes.

   Chaque appli et chaque jeu vit dans un cadre, à sa vraie taille. Ce que cette page dit à une appli (message de même origine) :
     {geogame:'montre'}  on te voit            {geogame:'cache'}  on ne te voit plus (elle continue de tourner)
     {geogame:'prise',on:1,a:'nom du jeu'}  (au juke-box) un jeu commence sur un écran de la soirée : la musique se tait ; on:0, elle reprend
   Ce qu'une appli en plein écran peut demander :
     parent.postMessage({geogame:'regarde',s:12},location.origin)            passe devant 12 s, si personne ne se sert de l'écran
     parent.postMessage({geogame:'regarde',s:40,urgent:1},location.origin)   passe devant tout de suite ; à redire avant la fin pour rester
     parent.postMessage({geogame:'regarde',s:0},location.origin)             c'est fini, on peut revenir à ce qu'il y avait
   Un jeu s'ouvre dans le cadre « geogame-jeu » : lib/salon.js l'y laisse annoncer son code, et les téléphones le suivent comme d'habitude.

   « J'ai soif ! » : les téléphones publient leur appel sur jeuxausol-soiree-v1/<soirée>/s/<id> (lib/applis.js). Chaque écran affiche un bandeau ;
   l'écran du salon sonne (ses enceintes sont celles de la musique) et répond « vu » au téléphone. La liste des assoiffés part dans l'état de l'écran.
   Pour ajouter une appli : son dossier dans DOSSIERS, son onglet dans lib/applis.js. Un dossier absent du site est laissé de côté. */
(()=>{
const DOSSIERS=['jukebox/','photos/','missions/','bar/','oscars/','bestiole/','boissons/'],NOMS={'jukebox/':'Juke-box','photos/':'Photos','missions/':'Missions','bar/':'Bar','oscars/':'Oscars','bestiole/':'Bestiole','boissons/':'Boissons'},
  SUIT={'jukebox/':'jb_suit','missions/':'mi_suit','oscars/':'os_suit','bestiole/':'be_suit','bar/':'bar_suit'},
  ROLES={salon:{n:'Écran du salon',zones:['photos/','missions/','jukebox/'],pleins:[],plus:['oscars/','bestiole/','boissons/']},tele:{n:'Télé',zones:[],pleins:['bestiole/','oscars/'],plus:['photos/','missions/','jukebox/','boissons/']},
    sol:{n:'Vidéoprojecteur au sol',zones:[],pleins:[],plus:[]},mur:{n:'Tablette du mur',zones:[],pleins:[],plus:[]},
    /* le bar ne fait plus partie de la soirée (les invités sonnent avec « J'ai soif ! ») : il ne revient qu'avec ?bar dans l'adresse */
    tout:{n:'Écran en plus',zones:[],pleins:DOSSIERS.filter(d=>d!=='boissons/'&&(d!=='bar/'||new URLSearchParams(location.search).has('bar'))),plus:['boissons/']}};
const TOURS=[0,20,40,60,120,300],REG={repos:20,ecart:25,maxi:120}; // secondes : écran laissé tranquille après un geste, écart entre deux demandes ordinaires, durée la plus longue d'une demande
const SOIFS=[['Alerte sécheresse !','Le verre %d est vide.'],['%n a soif !','Qui se dévoue ?'],['Urgence au salon','%n est à sec.'],['Ding ding !','Le verre %d sonne creux.'],['S.O.S.','%n n’a plus rien à boire.'],
  ['Avis de recherche','Une boisson pour %n, vite !'],['Verre vide en vue','%n agite le sien. Barman !'],['Panne sèche','Le verre %d réclame le plein.']];
/* une commande dans la liste des boissons (lib/boissons.js) : %n le prénom, %b la boisson */
const COMMANDES=[['Une commande !','%b pour %n.'],['Ding ding !','%n a choisi : %b.'],['Au comptoir','%b, c’est pour %n.'],['%n a soif !','Ce sera : %b.'],['Service !','%b pour %n.']];
const $=s=>document.querySelector(s),LS=localStorage,now=()=>performance.now()/1000,lis=(k,d)=>{try{const v=LS.getItem(k);return v===null?d:v}catch(e){return d}},garde=(k,v)=>{try{LS.setItem(k,v)}catch(e){}};
const PARAM=new URLSearchParams(location.search),ESSAI=REGIE.ESSAI,SOIREE=APPLIS.soiree,SUJ='jeuxausol-soiree-v1/'+SOIREE,sid=REGIE.hasard(6),choix=$('#choix'),avance=$('#avance');
const ALLOW='autoplay; encrypted-media; fullscreen; screen-wake-lock; camera; microphone; clipboard-write; gyroscope; accelerometer';
let role=ROLES[PARAM.get('r')]?PARAM.get('r'):'',zones=[],pleins=[],la=[],devant=-1,base=-1,jeu=null,R=null,pret=false,
  tour=+lis('ens_tour',40),geste=-1e9,tourne=now(),tenu=null,derniere=-1e9,tCache=0,jetons=[REGIE.hasard(8),''],qrFin=0,priseOn=0,regl={muet:lis('ens_muet','1')!=='0',jb:lis('ens_jb','0')==='1'};
const tenues=new Map(),miens=new Set(),copies=new Set(),autres=new Map(),soifs=new Map(),vusSoif=new Map(),file=[];
if(!TOURS.includes(tour))tour=40;

/* ---------- les cadres ---------- */
const dit=(a,m)=>{try{a.f.contentWindow.postMessage(typeof m==='string'?{geogame:m}:m,location.origin)}catch(e){}};
/* un autre écran tient-il cette appli en ce moment ? */
const tenueAilleurs=d=>{const t=tenues.get(d);return!!t&&(!miens.has(d)||copies.has(d))&&Date.now()-t.t<12e3&&!!SUIT[d]};
function adresse(d){const q=new URLSearchParams(),t=tenues.get(d),ailleurs=tenueAilleurs(d);if(ESSAI)q.set('relais',ESSAI);q.set('qr','0');if(role==='mur')q.set('mur','1');
  if(ailleurs)copies.add(d);else copies.delete(d);if(!ailleurs&&SUIT[d])try{sessionStorage.removeItem(SUIT[d])}catch(e){}
  return'../'+d+'?'+q+(ailleurs?'#suit='+t.c:'')}
function cree(d,ou){const f=document.createElement('iframe'),a={d,f,vu:null};f.title=NOMS[d];f.allow=ALLOW;f.src=adresse(d);miens.add(d);f.addEventListener('load',()=>{ecoute(f.contentWindow,f);a.vu=null;rafraichit()});ou.append(f);return a}
/* ce qu'on fait dans un cadre compte comme un geste sur l'écran */
function ecoute(w,f){try{for(const k of['pointerdown','pointermove','keydown'])w.addEventListener(k,e=>{if(k==='pointermove'&&e.pointerType!=='mouse')return;touche(k==='keydown'?null:f.getBoundingClientRect().top+e.clientY)},{capture:true,passive:true});
  w.addEventListener('keydown',clavier)}catch(e){}}
/* L'ÉCRAN DU SALON NE MONTRE QUE LES PHOTOS ET LES MISSIONS (31/12) : le juke-box est sur la tablette. Son cadre reste ici, invisible, si ce PC est relié à Spotify,
   car c'est peut-être lui qui tient la musique ; sans Spotify il n'est pas ouvert du tout. Case « Montrer le juke-box sur l'écran du salon » de la télécommande : ordre juke. */
const cachee=a=>a.d==='jukebox/'&&role==='salon'&&!regl.jb,visibles=()=>zones.filter(a=>!cachee(a)),
  spotifyIci=()=>{try{return!!JSON.parse(lis('st_tok','null')).refresh}catch(e){return false}};
function montreJuke(v){regl.jb=v;garde('ens_jb',v?'1':'0');if(role==='salon'&&v&&pret&&la.includes('jukebox/')&&!juke())zones.push(cree('jukebox/',$('#zones')));place();rafraichit()}
function vois(a,v){if(a.vu===v)return;a.vu=v;dit(a,v?'montre':'cache')}
function rafraichit(){const j=!!jeu;zones.forEach(a=>vois(a,devant<0&&!j&&!cachee(a)));pleins.forEach((a,i)=>{a.f.classList.toggle('vue',i===devant);vois(a,i===devant&&!j)});
  $('#veille').hidden=!(pret&&role==='sol'&&!j&&devant<0);document.title=(j?jeu.t:devant>=0?NOMS[pleins[devant].d]:ROLES[role]?ROLES[role].n:'Les écrans')+' · La soirée';boutons();publie()}
function montre(i,manuel){if(i<-1||i>=pleins.length)return;if(i!==devant){devant=i;if(i>=0&&role==='tout')garde('ens_vue',pleins[i].d)}if(manuel){base=i;tenu=null}tourne=now();rafraichit()}
/* la mosaïque du salon. Écran large : les photos sur la moitié gauche, les missions sur l'autre (avec le juke-box dessous s'il est montré : deux bandes panoramiques,
   que ces deux applis savent remplir). Plus étroit : les photos en haut. */
function place(){if(!zones.length)return;const W=innerWidth,H=innerHeight,r=W/H,a=d=>visibles().some(z=>z.d===d),P=a('photos/'),M=a('missions/'),J=a('jukebox/'),Z={};
  if(r>=1.45){const x=P?Math.round(W*(M||J?.5:1)):0,y=M&&J?Math.round(H/2):M?H:0;Z['photos/']=[0,0,x,H];Z['missions/']=[x,0,W-x,y];Z['jukebox/']=[x,y,W-x,H-y]}
  else if(r>=.9){const y=P?Math.round(H*(M||J?.5:1)):0,x=M&&J?Math.round(W/2):M?W:0;Z['photos/']=[0,0,W,y];Z['missions/']=[0,y,x,H-y];Z['jukebox/']=[x,y,W-x,H-y]}
  else{const y=P?Math.round(H*.4):0,v=M&&J?Math.round(y+(H-y)/2):M?H:y;Z['photos/']=[0,0,W,y];Z['missions/']=[0,y,W,v-y];Z['jukebox/']=[0,v,W,H-v]}
  for(const z of zones){const c=cachee(z),[x,y,w,h]=c?[0,0,Math.round(W/2),Math.round(H/2)]:Z[z.d];z.f.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`+(c?';z-index:0;opacity:0;pointer-events:none':'');z.f.inert=c}}
addEventListener('resize',place);
/* le choix du rôle, les réglages et la veille se lisent depuis un canapé comme depuis le bureau : ils grandissent avec la fenêtre */
const echelle=()=>document.documentElement.style.setProperty('--k',Math.max(1,Math.min(2.4,innerWidth/1500,innerHeight/820)).toFixed(3));echelle();addEventListener('resize',echelle);

/* ---------- la barre du haut ---------- */
const IC={plein:'M4 4h6v2.500H6.500V10H4zM14 4h6v6h-2.500V6.500H14zM4 14h2.500v3.500H10V20H4zM17.500 14H20v6h-6v-2.500h3.500z',regl:'M4 6h8.200a3 3 0 0 1 5.600 0H20v2.400h-2.200a3 3 0 0 1-5.600 0H4zM4 15.600h2.200a3 3 0 0 1 5.600 0H20V18h-8.200a3 3 0 0 1-5.600 0H4z',
  trois:'M3 4h10v16H3zM15 4h6v7h-6zM15 13h6v7h-6z',stop:'M6 6h12v12H6z',suite:'M5 5l9 7-9 7zM16 5h3v14h-3z'};
function bouton(nom,d,f,appuye){const b=document.createElement('button');b.type='button';b.innerHTML=(d?'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+d+'"/></svg>':'')+'<span></span>';b.querySelector('span').textContent=nom;
  if(appuye!==undefined)b.setAttribute('aria-pressed',String(!!appuye));b.onclick=()=>{f();touche(0)};return b}
function boutons(){const N=[];if(zones.length&&(pleins.length||jeu))N.push(bouton(visibles().map(a=>NOMS[a.d]).join(' et ').replace(/ et (?=.* et )/,', '),IC.trois,()=>{finJeu(true);montre(-1,true)},devant<0&&!jeu));
  pleins.forEach((a,i)=>{const b=bouton(NOMS[a.d],APPLIS.LISTE[a.d]&&APPLIS.LISTE[a.d][1],()=>{finJeu(true);montre(i,true)},i===devant&&!jeu);b.dataset.i=i;N.push(b)});
  if(jeu){const b=bouton('Arrêter « '+jeu.t+' »',IC.stop,()=>finJeu());b.className='stop';N.push(b)}
  for(const[n,f]of greffe('boutons').L||[])N.push(bouton(n,IC.suite,f));
  if(N.length)N.push(document.createElement('i'));
  if(role==='tout'&&pleins.length>1){const t=bouton('',null,()=>{tour=TOURS[(TOURS.indexOf(tour)+1)%TOURS.length];garde('ens_tour',tour);tourne=now();boutons()});t.id='tour';t.title='Régler le changement d’appli';
    t.querySelector('span').innerHTML=tour?'Change toutes les <b>'+(tour<60?tour+' s':tour/60+' min')+'</b>':'<b>Reste</b> sur cette appli';N.push(t)}
  N.push(bouton('Plein écran',IC.plein,plein),bouton('Réglages',IC.regl,()=>reglages()));choix.replaceChildren(...N)}
/* y : la hauteur du geste dans la fenêtre (null : le clavier). La barre ne descend que près du bord du haut, sauf sur l'écran en plus, que l'on touche partout. */
function touche(y){geste=now();audio();if(y===null||(role!=='tout'&&y>110)||(role==='mur'&&!barreMur(y)))return;document.body.classList.add('touche');clearTimeout(tCache);tCache=setTimeout(()=>document.body.classList.remove('touche'),5000)}
/* la tablette du mur est aux invités : la barre n'y descend que la première minute, puis en touchant trois fois de suite tout en haut de l'écran */
let coups=[];function barreMur(y){const T=now();if(y===0||T<75||document.body.classList.contains('touche'))return true;if(y>90||T-(coups[coups.length-1]||0)<.09)return false;coups=[...coups.filter(t=>T-t<1.8),T];if(coups.length<3)return false;coups=[];return true}
function clavier(e){if(role!=='tout'||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select'))return;const n=+e.key;if(n>=1&&n<=pleins.length){montre(n-1,true);touche(0)}}
for(const k of['pointerdown','pointermove'])addEventListener(k,e=>touche(e.clientY),{passive:true});addEventListener('keydown',e=>{touche(null);clavier(e)});
async function plein(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}publie()}
document.addEventListener('fullscreenchange',()=>publie());addEventListener('resize',()=>publie());
/* plein écran par le bouton, par la touche F11 ou par un raccourci de lancement (--kiosk) : pour la télécommande, c'est pareil */
const enPlein=()=>!!document.fullscreenElement||matchMedia('(display-mode:fullscreen)').matches||(innerWidth>=screen.width&&innerHeight>=screen.height);

/* ---------- une appli en plein écran demande à passer devant ---------- */
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||e.data.geogame!=='regarde'||jeu)return;const i=pleins.findIndex(a=>a.f.contentWindow===e.source);if(i<0)return;
  const s=Math.max(0,Math.min(REG.maxi,+e.data.s||0)),T=now();
  if(!s){if(tenu&&tenu.i===i){tenu=null;montre(base,false)}return}
  if(e.data.urgent){if(!tenu)base=devant;else if(!tenu.u&&tenu.i!==i)base=tenu.de;tenu={i,u:1,fin:T+s,de:base};montre(i,false);return}
  if(tenu&&tenu.i===i){tenu.fin=Math.max(tenu.fin,T+s);return}
  if(tenu||T-geste<REG.repos||T-derniere<REG.ecart)return;
  if(i===devant){tourne=T;return}
  derniere=T;base=devant;tenu={i,u:0,fin:T+s,de:devant};montre(i,false)});
setInterval(()=>{const T=now();if(tenu){if(T>=tenu.fin){const de=tenu.de;tenu=null;montre(de,false)}avance.classList.remove('va');return}
  const libre=role==='tout'&&tour&&pleins.length>1&&!jeu&&T-geste>REG.repos&&!document.hidden;avance.classList.toggle('va',!!libre);if(!libre){tourne=Math.max(tourne,T-tour*.5);return}
  avance.style.transform='scaleX('+Math.min(1,(T-tourne)/tour)+')';if(T-tourne>=tour){base=(devant+1)%pleins.length;montre(base,false)}},500);

/* ---------- les jeux ---------- */
async function lance(h,e){const c=(await REGIE.catalogue()).find(x=>x.h===h);if(!c||!pret)return;finJeu(true);const u=new URL(h,REGIE.RACINE);e=e==='sol'||(e!=='mur'&&role==='sol')?'sol':'mur';u.searchParams.set('ecran',e);if(c.deco)u.searchParams.set('marche','1');if(ESSAI)u.searchParams.set('relais',ESSAI);
  try{sessionStorage.setItem('geogame_carte',JSON.stringify([u.href,c.t]))}catch(x){}
  const f=document.createElement('iframe');f.name='geogame-jeu';f.title=c.t;f.allow=ALLOW;f.src=u.href;jeu={h,t:c.t,e,f,deco:!!c.deco};tenu=null;
  f.addEventListener('load',()=>{try{if(/\/menu\.html$/.test(f.contentWindow.location.pathname))return finJeu();if(jeu&&jeu.f===f&&jeu.deco){const l=f.contentWindow.location,a=new URLSearchParams(l.search).get('ambiance');jeu.h=l.pathname.slice(new URL(REGIE.RACINE).pathname.length)+(a?'?ambiance='+a:'');jeu.t=f.contentDocument.title||jeu.t;publie()}ecoute(f.contentWindow,f);f.contentWindow.focus()}catch(x){}});
  $('#jeu').append(f);rafraichit()}
function finJeu(muet){if(!jeu)return;jeu.f.remove();jeu=null;if(!muet)rafraichit()}
/* les deux commandes communes des jeux (GEOGAME, touches → et ←), et les deux boutons de la cérémonie des Oscars */
function commandes(){const L=[];try{if(jeu){const c=jeu.f.contentWindow.GEOGAME?.cmd;if(c&&(!c.actif||c.actif())){if(c.suite)L.push(['suite',String((c.nom&&c.nom())||'La suite')]);if(c.retour)L.push(['retour',String((c.nomRetour&&c.nomRetour())||'Niveau précédent')])}}
  else if(devant>=0&&pleins[devant].d==='oscars/'){const d=pleins[devant].f.contentDocument;for(const[k,i]of[['suite','bLance'],['retour','bRetour']]){const b=d.getElementById(i);if(b&&!b.hidden)L.push([k,b.textContent.replace(/[▶◀]/g,'').trim().slice(0,40)])}}}catch(e){}return L}
function appuie(k){if(k!=='suite'&&k!=='retour')return;try{if(jeu)jeu.f.contentWindow.GEOGAME?.fait(k);else if(devant>=0&&pleins[devant].d==='oscars/')pleins[devant].f.contentDocument.getElementById(k==='suite'?'bLance':'bRetour')?.click()}catch(e){}publie()}
/* un décor projeté (la table, la hotte) a son propre téléphone de réglage : le lien part dans l'état chiffré, pour la télécommande seulement */
function lienDeco(){if(!jeu||!jeu.deco)return'';try{const w=jeu.f.contentWindow,l=w.NAPPE?w.NAPPE.lien:w.HOTTE?w.HOTTE.lienHote:w.ESPACE?w.ESPACE.lienHote:'';return typeof l==='string'?l:''}catch(e){return''}}
/* un décor ne coupe pas la musique. Un jeu, ici ou sur un autre écran de la soirée : le juke-box se tait, puis reprend */
setInterval(()=>{const a=[...zones,...pleins].find(a=>a.d==='jukebox/');if(!a)return;const o=[...autres.values()].find(e=>Date.now()-e.vu<9e3&&e.v&&e.v.j&&!e.v.deco),t=jeu&&!jeu.deco?jeu.t:o?String(o.v.t||'Un jeu'):'';
  if(t&&regl.muet){priseOn=1;dit(a,{geogame:'prise',on:1,a:t})}else if(priseOn){priseOn=0;dit(a,{geogame:'prise',on:0})}},3000);

/* ---------- « J'ai soif ! » ---------- */
let AC=null;function audio(){try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();AC.onstatechange=()=>{if(AC.state==='running')$('#bSon').hidden=true;publie()}}if(AC.state==='suspended')AC.resume().catch(()=>{})}catch(e){}$('#bSon').hidden=true;return AC}
/* une sonnette de comptoir, deux fois deux coups */
function cloche(){const a=AC;if(!a||a.state!=='running')return false;const t0=a.currentTime+.04,s=a.createGain();s.gain.value=.5;s.connect(a.destination);
  for(const[dt,v]of[[0,1],[.2,.8],[.78,1],[.98,.8]])for(const[f,am,d]of[[2093,.55,1.2],[4186,.2,.5],[5587,.16,.3],[1046.500,.18,.9]]){const o=a.createOscillator(),g=a.createGain(),t=t0+dt;o.type='sine';o.frequency.value=f;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(am*v,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(s);o.start(t);o.stop(t+d+.05)}return true}
const sonneIci=()=>role==='salon'||role==='tout'||![...autres.values()].some(e=>Date.now()-e.vu<9e3&&(e.r==='salon'||e.r==='tout'));
const propre=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12);
async function buzz(t,m){if(typeof m.x!=='string'||m.x.length>600)return;const C=await APPLIS.coffre('soif'),o=C&&await C.lit(m.x);if(!o||typeof o.id!=='string'||t!==SUJ+'/s/'+o.id||!(o.k>0))return;
  const a=vusSoif.get(o.id),T=Date.now();if(a&&o.k<=a.k){/* une commande redite : le téléphone n'a pas reçu notre réponse */if(o.k===a.k&&(o.b||o.x)&&sonneIci()&&R)R.dit(SUJ+'/a/soif',{j:'soif/',x:await C.ecrit({vu:o.id,k:o.k})});return}if(vusSoif.size>80&&!a)return;
  /* le même invité ne fait pas sonner deux fois en 20 secondes */
  const n=propre(o.n),proche=a&&T-a.t<20e3,vu=async()=>{if(sonneIci()&&R)R.dit(SUJ+'/a/soif',{j:'soif/',x:await C.ecrit({vu:o.id,k:o.k})})};
  /* une boisson choisie dans la liste : elle part dans « Qui veut quoi » (deux commandes de suite sont permises, la seconde ne sonne pas) */
  const b=window.BOISSONS?BOISSONS.appel(o,n):null;if(b){vusSoif.set(o.id,{k:o.k,t:b.b&&!proche?T:a?a.t:0});if(b.b&&file.length<6){file.push({n:n||'Quelqu’un',b:b.b,muet:proche});bandeau()}return vu()}
  if(proche){vusSoif.set(o.id,{k:o.k,t:a.t});return}vusSoif.set(o.id,{k:o.k,t:T});
  soifs.delete(o.id);soifs.set(o.id,{id:o.id,n:n||'Quelqu’un',t:T});if(soifs.size>30)soifs.delete(soifs.keys().next().value);
  if(file.length<6)file.push({n});bandeau();publie();vu()}
let enCours=0,nSoif=Math.random()*SOIFS.length|0;
function bandeau(){if(enCours||!file.length)return;const{n,b,muet}=file.shift(),e=$('#soif'),P=b?COMMANDES[nSoif++%COMMANDES.length]:n?SOIFS[nSoif++%SOIFS.length]:['Ding ding !','Un verre est vide quelque part…'],de=/^[aeiouyhàâäéèêëîïôöùûü]/i.test(n)?'d’'+n:'de '+n,
    met=s=>s.replace('%d',()=>de).replace('%n',()=>n).replace('%b',()=>b);e.querySelector('b').textContent=met(P[0]);e.querySelector('span').textContent=met(P[1]);e.classList.add('la');enCours=1;if(!muet&&sonneIci())cloche();
  setTimeout(()=>{e.classList.remove('la');setTimeout(()=>{enCours=0;bandeau()},700)},6500)}
async function servi(p){if(!soifs.delete(p))return;publie();const C=await APPLIS.coffre('soif');if(C&&R&&sonneIci())R.dit(SUJ+'/a/soif',{j:'soif/',x:await C.ecrit({servi:p})})}
setInterval(()=>{const T=Date.now();for(const[k,s]of soifs)if(T-s.t>30*60e3)soifs.delete(k);if(R&&pret&&APPLIS.cle)R.dit(SUJ+'/a/soif',{j:'soif/'})},3000);

/* ---------- le miroir des commandes (miroir.js) : la télécommande appuie sur les boutons de ce qu'on voit ici ---------- */
let regard=0,regardZ='',uiSig='';
const surfaces=()=>jeu?[{z:'jeu',n:jeu.t,f:jeu.f}]:devant>=0?[{z:pleins[devant].d,n:NOMS[pleins[devant].d],f:pleins[devant].f}]:visibles().length?visibles().map(a=>({z:a.d,n:NOMS[a.d],f:a.f})):greffe('surface').L||[];
const fenetre=z=>{const s=surfaces().find(s=>s.z===z);try{return s&&s.f.contentWindow.document.body?s.f.contentWindow:null}catch(e){return null}};
/* s : ce qu'on voit sur cet écran, z : la partie dont voici les commandes L. Rien tant que la télécommande ne regarde pas. */
function miroir(){if(Date.now()>regard||!window.MIROIR){uiSig='';return undefined}const S=surfaces(),s=S.find(s=>s.z===regardZ)||S[0],w=s&&fenetre(s.z),u={s:S.map(s=>[s.z,s.n]),z:s?s.z:'',L:w?MIROIR.leve(w):[]};uiSig=JSON.stringify(u);return u}
setInterval(()=>{if(Date.now()>regard)return;const avant=uiSig;miroir();if(uiSig!==avant)publie()},600);
/* la musique : le juke-box de cet écran, pour les boutons « pause », « suivante » et le volume de la télécommande */
const juke=()=>[...zones,...pleins].find(a=>a.d==='jukebox/');
function musique(){const a=juke();if(!a)return undefined;try{const w=a.f.contentWindow,E=w.__ecran&&w.__ecran.E,v=w.document.getElementById('vol');if(!E)return undefined;
  const c=E.c||{},jo=E.ph==='joue'||E.ph==='autre',peut=jo||E.ph==='pause'||E.ph==='depart';
  return{ph:String(E.ph||''),ti:String(c.ti||'').slice(0,70),ar:String(c.ar||'').slice(0,50),p:peut?jo?'Pause':E.ph==='pause'?'Reprendre':'Lancer':'',s:jo?1:0,vo:jo&&E.vo>=0&&v?+v.value:-1}}catch(e){return undefined}}
function musOrdre(o){const a=juke();if(!a)return;try{const d=a.f.contentWindow.document;if(o.k==='pause')d.getElementById('bPause').click();else if(o.k==='suite')d.getElementById('bSuite').click();
  else if(o.k==='vol'){const v=d.getElementById('vol');v.value=Math.max(0,Math.min(100,Math.round(+o.v||0)));v.dispatchEvent(new Event('input',{bubbles:true}))}}catch(e){}for(const t of[400,1500])setTimeout(publie,t)}

/* ---------- le QR code de la soirée, quelques secondes ---------- */
function montreQr(s){qrFin=Date.now()+Math.max(0,Math.min(180,+s||0))*1000;const e=$('#qrc');if(qrFin<=Date.now()){e.hidden=true;return publie()}
  REGIE.qr($('#qrS'),APPLIS.lienSoiree(R?R.relais:0));e.hidden=false;const b=$('#qrBarre'),d=qrFin-Date.now();b.style.transition='none';b.style.transform='scaleX(1)';b.offsetWidth;b.style.transition='transform '+d+'ms linear';b.style.transform='scaleX(0)';publie()}
setInterval(()=>{if(qrFin&&Date.now()>=qrFin){qrFin=0;$('#qrc').hidden=true;publie()}},500);

/* ---------- la liaison avec la télécommande et les autres écrans ---------- */
/* les greffes : ce qui s'ajoute aux écrans sans alourdir ce fichier (les alertes surprises, alertes.js ; Minuit partout, minuit.js). Chacune peut
   compléter l'état publié (etat), recevoir les ordres que ce fichier ne connaît pas (ordre), ajouter des boutons à la barre du haut (boutons), dire ce qu'on voit quand ce fichier ne
   montre rien (surface), lire l'état des autres écrans (surEtat) et recevoir ce
   que les téléphones publient sur …/f/<id> (autre, avec {t: le sujet, m: le message}) : voir ENSEMBLE, tout en bas. */
const greffes=[],greffe=(k,o)=>{const r={};for(const g of greffes)if(g[k])try{Object.assign(r,g[k](o))}catch(e){console.warn(e)}return r};
function etat(){return{id:sid,q:Date.now(),jt:jetons[0],r:role,v:jeu?{j:jeu.h,t:jeu.t,e:jeu.e,...(jeu.deco?{deco:1,l:lienDeco()}:{})}:devant>=0?{d:pleins[devant].d}:{},cmd:commandes(),
  apps:[...pleins.map(a=>a.d),...(ROLES[role]?ROLES[role].plus.filter(d=>la.includes(d)&&!pleins.some(a=>a.d===d)):[])],zones:visibles().map(a=>a.d),...(role==='salon'?{jb:regl.jb?1:0}:{}),w:innerWidth,h:innerHeight,plein:enPlein()?1:0,son:AC&&AC.state==='running'?1:0,
  soifs:[...soifs.values()].slice(-12),qr:Math.max(0,Math.ceil((qrFin-Date.now())/1000)),muet:regl.muet?1:0,mus:musique(),ui:miroir(),...(cleYt()?{yt:1}:{}),...(window.PILOTE?PILOTE.etat():{}),...greffe('etat')}}
let tPub=0;function publie(){if(!R||tPub)return;tPub=setTimeout(()=>{tPub=0;R.etat(etat())},120)}
setInterval(publie,3000);setInterval(()=>{jetons=[REGIE.hasard(8),jetons[0]]},45e3);
/* LA CLÉ YOUTUBE DU KARAOKÉ, saisie une fois sur un écran de l'hôte, sert sur tous ses écrans : un écran qui ne l'a pas la demande à un écran qui l'annonce (yt dans son état).
   Elle ne voyage que par cette liaison chiffrée avec la clé de l'hôte, que les invités n'ont pas ; elle n'est jamais dans un QR code ni dans le dépôt. */
const CLE_YT=/^[\w-]{20,80}$/;function cleYt(){try{const k=localStorage.getItem('kr_cle')||'';return CLE_YT.test(k)?k:''}catch(e){return''}}
let tCleYt=0;function demandeCle(o){if(!R||!o.yt||!o.jt||cleYt()||Date.now()<tCleYt)return;tCleYt=Date.now()+60e3;R.ordre({a:o.id,j:o.jt,c:'cle?',de:sid})}
function ordre(o){if(o.a!==sid||!jetons.includes(o.j))return;
  if(o.c==='cle?'){const k=cleYt(),e=autres.get(String(o.de||''));if(k&&e&&Date.now()-e.vu<12e3&&R)R.ordre({a:e.id,j:e.jt,c:'cle',v:k});return}
  if(o.c==='cle'){if(!cleYt()&&CLE_YT.test(String(o.v||'')))try{localStorage.setItem('kr_cle',o.v)}catch(e){}publie();return}
  teleVue();const c=o.c;
  /* un écran sans rôle n'entend que ce qui lui en donne un */
  if(!role&&c!=='role'&&c!=='recharge'&&c!=='soiree')return;
  if(c==='montre'){finJeu(true);if(!o.d)return montre(role==='tout'||role==='tele'?Math.min(0,pleins.length-1):-1,true);let i=pleins.findIndex(a=>a.d===o.d);
    if(i<0&&ROLES[role]&&ROLES[role].plus.includes(o.d)&&la.includes(o.d)){pleins.push(cree(o.d,$('#pleins')));i=pleins.length-1}if(i>=0)montre(i,true);else rafraichit()}
  else if(c==='jeu')lance(String(o.h||''),o.e);else if(c==='fin')finJeu();else if(c==='touche')appuie(o.k);
  else if(c==='qr')montreQr(o.s);else if(c==='servi')servi(String(o.p||''));else if(c==='recharge')location.reload();
  else if(c==='regl'){regl.muet=!!o.muet;garde('ens_muet',regl.muet?'1':'0');publie()}
  else if(c==='juke')montreJuke(!!o.v)
  else if(c==='role')changeRole(o.r);else if(c==='soiree')rejoint(o)
  /* la télécommande regarde les commandes de ce qu'on voit (à redire toutes les 5 secondes), appuie sur l'une d'elles, frappe une touche, règle la musique */
  else if(c==='vois'){regard=Date.now()+15e3;regardZ=String(o.z||'');publie()}
  else if(c==='agit'){const w=fenetre(String(o.z||''));if(w&&o.q&&typeof o.q==='object')MIROIR.agit(w,o.q);regard=Math.max(regard,Date.now()+15e3);for(const d of[150,700,1600])setTimeout(publie,d)}
  else if(c==='clavier'){const S=surfaces(),w=fenetre(String(o.z||''))||(S[0]&&fenetre(S[0].z));if(w)MIROIR.touche(w,String(o.k));for(const d of[150,700])setTimeout(publie,d)}
  else if(c==='mus')musOrdre(o)
  /* le pilote automatique (pilote.js) : pilote, pvue, pjeu, posc, pfin, pplus */
  else{if(window.PILOTE)PILOTE.ordre(o);greffe('ordre',o)}}
/* le démarrage guidé (demarrer/) rouvrira cet écran dans le rôle qu'on vient de lui donner, d'ici ou de la télécommande */
function retient(){try{const p=JSON.parse(lis('geogame_poste','null'));if(p&&ROLES[p.r]&&p.r!==role)garde('geogame_poste',JSON.stringify({...p,r:role}))}catch(e){}}
function changeRole(r){if(!ROLES[r]||r===role)return;const u=new URL(location.href);u.searchParams.set('r',r);
  /* de la télé au vidéoprojecteur et retour : la même fenêtre, sans rien recharger (les Oscars continuent de recevoir les votes) */
  if(pret&&(role==='tele'||role==='sol')&&(r==='tele'||r==='sol')){role=r;retient();history.replaceState(null,'',u.href);if(r==='tele'){for(const d of ROLES.tele.pleins)if(la.includes(d)&&!pleins.some(a=>a.d===d))pleins.push(cree(d,$('#pleins')));base=pleins.length?0:-1}else base=-1;
    tenu=null;finJeu(true);montre(base,true);return}
  location.replace(u.href)}
/* un autre écran (« Nouvelle soirée ») ou la télécommande (« ajouter cet écran à ma soirée ») nous donne la soirée à rejoindre */
function rejoint(o){if(!REGIE.CODE.test(o.code||'')||!REGIE.CLE.test(o.k||'')||!REGIE.CLE.test(o.g||''))return;garde('geogame_soiree',JSON.stringify({code:o.code,k:o.k,g:o.g,vu:Date.now(),kt:Date.now()}));setTimeout(()=>location.reload(),300)}
function teleVue(){if(lis('ens_tele','')!==SOIREE)garde('ens_tele',SOIREE);if(reglAuto&&$('#regl').open){reglAuto=false;$('#regl').close()}}
function autre(t,m,url){if(t.startsWith(SUJ+'/f/'))return greffe('autre',{t,m});if(t.startsWith(SUJ+'/s/'))return role?buzz(t,m):0;if(t.startsWith(SUJ+'/v/'))return window.PILOTE&&PILOTE.vote(t,m);if(!t.startsWith(SUJ+'/a/'))return;if(t===SUJ+'/a/boissons')return window.BOISSONS&&BOISSONS.recoit(m);const d=t.slice(SUJ.length+3)+'/';if(m.j!==d||!NOMS[d])return;
  if(m.fin)tenues.delete(d);else if(REGIE.CODE.test(m.c||'')&&(!miens.has(d)||copies.has(d)))tenues.set(d,{c:m.c,t:Date.now()})}

/* ---------- les réglages de l'écran ---------- */
let reglAuto=false;
function reglages(auto){reglAuto=!!auto;const d=$('#regl');REGIE.qr($('#qrT'),REGIE.lienTele(SOIREE,APPLIS.cle,APPLIS.regie,R?R.relais:0));
  $('#rTitre').firstChild.textContent=ROLES[role].n;$('#bImprime').href='qr.html'+(ESSAI?'?relais='+encodeURIComponent(ESSAI):'');$('#bFerme').textContent=auto?'C’est parti':'Fermer';peintLien();if(!d.open)d.showModal()}
function peintLien(){$('#lienEtat').textContent='Soirée '+SOIREE+(R&&R.lie?' · reliée':' · on cherche le relais…')+(autres.size?' · '+(autres.size+1)+' écrans':'')}
setInterval(()=>{if($('#regl').open)peintLien()},1500);
$('#bFerme').onclick=()=>$('#regl').close();$('#bPlein').onclick=plein;$('#bQr').onclick=()=>{$('#regl').close();montreQr(30)};
$('#bRole').onclick=()=>{const u=new URL(location.href);u.searchParams.delete('r');location.replace(u.href)};
$('#regl').addEventListener('click',e=>{if(e.target===$('#regl'))$('#regl').close()});
let surNeuve=0;$('#bNeuve').onclick=async()=>{if(now()-surNeuve>5){surNeuve=now();$('#bNeuve').textContent='Sûr ? Les invités devront scanner le nouveau code';return}
  const h=(n,A)=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>A[x%A.length]).join(''),A='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789',o={c:'soiree',code:h(4,'ABCDEFGHJKLMNPQRSTUVWXYZ'),k:h(12,A),g:h(12,A)};
  /* les autres écrans et la télécommande suivent */
  if(R){for(const e of autres.values())if(Date.now()-e.vu<12e3)R.ordre({...o,a:e.id,j:e.jt});R.ordre({...o,a:'tele',de:sid,j:jetons[0]})}
  $('#bNeuve').textContent='Nouveau code : '+o.code+'…';setTimeout(()=>rejoint(o),1600)};

/* ---------- le démarrage ---------- */
/* la liaison s'ouvre dès que la page est là, avant même que l'écran ait un rôle : la télécommande peut le lui donner */
let lie=0,canalP=null;
const canal=()=>canalP||(canalP=REGIE.canal({code:SOIREE,k:APPLIS.cle,g:APPLIS.regie,sujets:[SUJ+'/a/+',SUJ+'/s/+',SUJ+'/v/+',SUJ+'/f/+'],surOrdre:ordre,surAutre:autre,surLien(){if(!lie)lie=Date.now();publie()},
    surEtat(o){if(o.id===sid)return;const a=autres.get(o.id);if(a&&!(o.q>a.q))return;autres.set(o.id,{...o,vu:Date.now()});demandeCle(o);if(autres.size>12)autres.delete(autres.keys().next().value);greffe('surEtat',o)}}).catch(()=>null).then(c=>{R=c;publie();return c}));
const existe=d=>fetch('../'+d+'index.html',{method:'HEAD',cache:'no-store'}).then(r=>r.ok,()=>false);
async function demarre(){$('#roles').hidden=true;$('#vide').hidden=false;$('#videP').textContent=ROLES[role].n;garde('ens_role',role);retient();
  /* Spotify se relie hors du cadre, puis lib/applis.js ramène la fenêtre ici */
  const retour=()=>{try{sessionStorage.setItem('ens_retour',JSON.stringify({u:location.href,t:Date.now()}))}catch(e){}};retour();setInterval(retour,300e3);
  const P=ROLES[role],veut=[...new Set([...P.zones,...P.pleins,...P.plus])],
    oui=Promise.all(DOSSIERS.map(d=>veut.includes(d)?existe(d):false));
  await canal();
  /* on écoute 3,4 secondes qui tient déjà quoi (chaque appli s'annonce toutes les 3 secondes), 7 au plus si aucun relais ne répond */
  const t0=Date.now();await new Promise(f=>{const t=setInterval(()=>{const T=Date.now();if(!R||(lie&&T-lie>3400)||T-t0>7000){clearInterval(t);f()}},100)});
  la=(await oui).map((o,i)=>o?DOSSIERS[i]:'').filter(Boolean);
  if(!la.length&&role!=='sol'&&role!=='mur'){$('#videP').innerHTML='Aucune appli de soirée n’est encore en ligne. <a href="../menu.html">Retour à GeoBoum perso</a>';return}
  zones=P.zones.filter(d=>la.includes(d)&&(d!=='jukebox/'||role!=='salon'||regl.jb||spotifyIci())).map(d=>cree(d,$('#zones')));pleins=P.pleins.filter(d=>la.includes(d)).map(d=>cree(d,$('#pleins')));
  base=role==='tout'?Math.max(0,pleins.findIndex(a=>a.d===lis('ens_vue',''))):role==='tele'&&pleins.length?0:-1;devant=base;pret=true;$('#vide').hidden=true;place();rafraichit();touche(0);
  $('#bSon').hidden=!!(AC&&AC.state==='running')||role==='sol';
  /* la première fois dans cette soirée : on montre comment relier la télécommande */
  if(lis('ens_tele','')!==SOIREE&&!PARAM.has('calme'))reglages(true)}
$('#bSon').onclick=()=>audio();
if(role)demarre();else{$('#rCode').textContent=SOIREE;$('#roles').hidden=false;canal();
  for(const b of document.querySelectorAll('#roles button'))b.onclick=()=>{role=b.dataset.r;audio();const u=new URL(location.href);u.searchParams.set('r',role);history.replaceState(null,'',u.href);demarre()}}
window.__ensemble={sid,get role(){return role},get zones(){return visibles().map(a=>a.d)},get applis(){return pleins.map(a=>a.d)},get vue(){return jeu?'jeu':devant<0?'':pleins[devant].d},get jeu(){return jeu&&jeu.h},get tenu(){return tenu},get soifs(){return[...soifs.values()]},
  get autres(){return[...autres.values()]},get lie(){return!!(R&&R.lie)},montre,lance,finJeu,REG,etat,
  /* pour le pilote automatique (pilote.js) : la liaison, le cadre du jeu, le cadre d'une appli, un ordre donné à cet écran sans passer par le relais */
  get R(){return R},get pret(){return pret},get cadre(){return jeu&&jeu.f},cadreDe:d=>{const a=[...pleins,...zones].find(a=>a.d===d);return a?a.f:null},ici:o=>ordre({...o,a:sid,j:jetons[0]}),publie,ALLOW,adresse,ecoute,ailleurs:tenueAilleurs,prend:d=>miens.add(d),rend:d=>{miens.delete(d);copies.delete(d);tenues.delete(d)},set tour(v){tour=v;boutons()},get tour(){return tour}};
/* pour les greffes */
window.ENSEMBLE={sid,SUJ,greffe(g){greffes.push(g);publie()},publie,audio,musique,musOrdre,sonne:sonneIci,get role(){return role},get pret(){return pret},get jeu(){return!!jeu},
  get vue(){return jeu?'jeu':devant<0?'':pleins[devant].d},get qr(){return qrFin>Date.now()},get autres(){return[...autres.values()]},get R(){return R},get ac(){return AC},get suivi(){return Date.now()<regard},/* secondes depuis le dernier geste sur cet écran */get sansGeste(){return now()-geste},get plein(){return enPlein()}};
})();
