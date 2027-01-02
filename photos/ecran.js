/* Le mur de photos : ce fichier relie les morceaux. Affichage dans mur.js, album dans album.js, échanges chiffrés dans tuyau.js.

   Le mur d'une soirée : le code de salle est le code de la soirée, donc tous les écrans de la même soirée (lib/applis.js) montrent le même mur.
   - Un écran « tient » le mur : il répond aux téléphones et reçoit leurs photos. C'est le premier ouvert ; s'il s'éteint, un autre prend sa place.
   - Les autres recopient : ils réclament au premier les photos qui leur manquent, et lui donnent celles qu'il n'aurait pas.
   Chaque écran garde donc sa copie de l'album. Une photo retirée l'est partout, et ne revient pas.

   Sujets (tout y est chiffré) : …/j/<id> présence d'un téléphone, …/a/<id> ses demandes, …/r/<id> les réponses, …/e l'état du mur,
   …/s/<id> appel pour la liaison directe, …/q/<id> et …/d/<id> les tranches des photos. */
{
const $=i=>document.getElementById(i),el=MUR.el,pl=MUR.pl,ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}},
  now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),propre=IMAGE.propre,enc=new TextEncoder(),dec=new TextDecoder();
const PARAM=new URLSearchParams(location.search),CADRE=window!==parent,MOI='mur'+Math.random().toString(36).slice(2,9).padEnd(7,'0'),code=APPLIS.soiree,SUJ=SUJET+code,MAXI=600,POIDS=1.8e6;
if(location.hash)history.replaceState(null,'',location.pathname+location.search);
let APPLI=PARAM.has('appli');try{APPLI=APPLI||!!sessionStorage.getItem('jb_appli');if(APPLI)sessionStorage.setItem('jb_appli','1')}catch(e){}
const QUOI=/Android|iPhone|iPad/.test(navigator.userAgent)?(Math.min(screen.width,screen.height)>=600?'tablette':'téléphone'):'ordinateur';
let REG={taille:0,rythme:1,son:1,gal:1};try{REG={...REG,...JSON.parse(ls('ph_reg')||'{}')}}catch(e){}
let role='cherche',chef=null,depuis=Date.now(),relaisOk=-1,pret=false,n=0,cache=false,lache=[];const ver=()=>MOI.slice(3,7)+n;
const clients=[],J=new Map(),presents=()=>[...J.values()].filter(p=>now()-p.vu<16);

/* ---------- ce que cet écran peut donner : la liste, une photo, sa petite image ---------- */
const court=f=>[f.id,f.pid,f.n,f.c,f.leg,f.w,f.h,f.t,f.co||[]],fiche=a=>({id:a[0],pid:a[1],n:propre(a[2],12)||'Invité',c:clamp(a[3]|0,0,COULEURS.length-1),leg:propre(a[4],60),w:+a[5]||4,h:+a[6]||3,t:+a[7]||Date.now(),co:Array.isArray(a[8])?a[8].filter(x=>typeof x==='string').slice(0,80):[]}),bonId=id=>typeof id==='string'&&/^[a-z0-9]{6,14}$/.test(id);
/* réglage « les invités voient le mur » sur Non : un téléphone n'obtient que ses propres photos */
const peut=(nom,de)=>{if(String(de).startsWith('mur')||nom==='liste'||REG.gal)return true;const f=ALBUM.F.get(nom.slice(2));return!!f&&f.pid===de};
async function sert(nom,de){
  if(nom==='liste')return enc.encode(JSON.stringify({al:ALBUM.courant,nom:ALBUM.nom,l:[...ALBUM.F.values()].map(court),x:ALBUM.retirees.slice(-300)}));
  const id=nom.slice(2),f=ALBUM.F.get(id);if(!f)return local.has(id)&&nom[0]==='p'?new Uint8Array(await local.get(id).blob.arrayBuffer()):null;
  const b=nom[0]==='v'?f.mini:nom[0]==='p'?await ALBUM.image(id):null;return b?new Uint8Array(await b.arrayBuffer()):null}

/* ---------- ranger une photo reçue ---------- */
const enRoute=new Set();
async function range(o,f,neuve){if(!IMAGE.estJpeg(o)||o.length>POIDS)return null;const im=new Blob([o],{type:'image/jpeg'}),m=await IMAGE.reduit(im,560,.8);if(!m)return null;
  const r=await ALBUM.ajoute({...f,w:m.w,h:m.h},im,m.blob);if(!r)return null;change();arrivee(r,neuve);return r}
function change(){n++;TUYAU.oublie('liste');MUR.compte();etat(true);if($('album').open)grille();if($('fiche').open)peint()}
async function arrivee(f,neuve){if(!neuve)return MUR.arrive(f,true);
  /* dans la page qui réunit les applis, on demande à passer devant */
  if(CADRE&&cache){try{parent.postMessage({geogame:'regarde',s:14},location.origin)}catch(e){}await new Promise(r=>setTimeout(r,1300))}
  MUR.arrive(f,cache)}
async function enleve(id){if(!ALBUM.F.has(id)&&ALBUM.retiree(id))return;await ALBUM.retire(id);TUYAU.oublie('p:'+id);TUYAU.oublie('v:'+id);MUR.retire(id);change()}

/* ---------- le relais ---------- */
const lien=()=>{if(relaisOk<0)return;const r=PARAM.get('relais');MUR.qr(adresse=ICIURL()+'m.html'+paramsManette(r)+APPLIS.ancre(code,relaisOk))};let adresse='';
const ICIURL=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'');
function relie(){listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJ+'/j/+',SUJ+'/a/+',SUJ+'/e',SUJ+'/s/+',SUJ+'/q/'+MOI,SUJ+'/d/'+MOI,SUJ+'/r/'+MOI],recoit,e=>{if(e!=='ok')return;if(relaisOk<0||i<relaisOk)relaisOk=i;lien();if(role==='cherche')setTimeout(devientChef,3200);else etat(true)})));
  setTimeout(devientChef,9000)}
async function recoit(t,m,c){const g=t.slice(SUJ.length);if(await TUYAU.recoit(g,m,c))return;const o=await TUYAU.lit(m);if(!o||typeof o!=='object')return;
  if(g==='/e'){if(o.id!==MOI&&bonId(o.id))voisin(o,c);return}
  if(g==='/r/'+MOI){if(o.t==='reponse')TUYAU.reponse(o);else{const a=attente.get(o.k);if(a){attente.delete(o.k);a.fin(o)}}return}
  if(g.startsWith('/s/')){if(role==='chef')TUYAU.decroche(o,c);return}
  const id=g.slice(3);if(!bonId(id)||o.id!==id)return;TUYAU.vu(id,c);let p;
  if(id.startsWith('mur'))p={id,ecran:1,n:'',c:0,fait:faits};
  else{p=J.get(id);if(!p){if(J.size>=200)return;p={id,fait:new Map()};J.set(id,p)}p.vu=now();p.n=propre(o.n,12)||'Invité';p.c=clamp(o.c|0,0,COULEURS.length-1)}
  if(g[1]==='a'&&role==='chef'&&typeof o.k==='string'&&o.k.length<20)commande(p,o)}
const faits=new Map();

/* ---------- celui qui tient le mur : les demandes ---------- */
/* une demande est répétée tant qu'elle n'a pas de réponse : on n'agit qu'une fois, mais on répond à chaque fois */
async function commande(p,m){if(p.fait.has(m.k)){const r=p.fait.get(m.k);if(r)TUYAU.dit('/r/'+p.id,r);return}
  p.fait.set(m.k,null);if(p.fait.size>80)p.fait.delete(p.fait.keys().next().value);let r;try{r=await(Object.hasOwn(ACTIONS,m.t)?ACTIONS[m.t](p,m):{err:'inconnu'})}catch(e){console.warn(e);r={err:'souci'}}r={k:m.k,...r};p.fait.set(m.k,r);TUYAU.dit('/r/'+p.id,r)}
const ACTIONS={
  photo(p,m){const id=m.i;if(!bonId(id))return{err:'inconnu'};if(ALBUM.F.has(id))return{ok:1,recu:1};if(ALBUM.retiree(id))return{err:'retiree'};if(ALBUM.F.size>=MAXI)return{err:'plein'};if(!(m.o>200&&m.o<=POIDS))return{err:'lourd'};
    if(!enRoute.has(id)){enRoute.add(id);recoitPhoto(p,m).finally(()=>enRoute.delete(id))}return{ok:1}},
  async retire(p,m){const f=ALBUM.F.get(m.i);if(!f)return{ok:1};/* l'auteur, un autre écran, ou l'hôte : sa télécommande sait fabriquer la preuve (lib/applis.js) */
    const hote=f.pid!==p.id&&!p.ecran&&typeof m.h==='string'&&m.h.length===20&&m.h===await APPLIS.preuve('retire '+f.id);
    if(f.pid!==p.id&&!p.ecran&&!hote)return{err:'pas à toi'};await enleve(f.id);if(!p.ecran&&!hote)MUR.annonce(p.n+' a retiré une photo');return{ok:1}},
  async coeur(p,m){const f=ALBUM.F.get(m.i);if(!f)return{err:'inconnu'};if(f.pid===p.id)return{err:'sien'};const i=f.co.indexOf(p.id);if(m.o&&i<0){f.co.push(p.id);coeurs(f.id,p.c,2)}else if(!m.o&&i>=0)f.co.splice(i,1);else return{ok:1,n:f.co.length};await ALBUM.modifie(f);MUR.change(f);n++;TUYAU.oublie('liste');etat(true);return{ok:1,n:f.co.length}},
  envol(p,m){const f=ALBUM.F.get(m.i);if(f)coeurs(f.id,p.c,clamp(m.n|0,1,4));return{ok:1}},
  /* un écran qui recopie a des photos que ce mur n'a pas : on va les chercher chez lui */
  aussi(p,m){if(!p.ecran||!Array.isArray(m.l))return{err:'inconnu'};for(const a of m.l.slice(0,40)){const f=fiche(a);if(bonId(f.id)&&!ALBUM.F.has(f.id)&&!ALBUM.retiree(f.id)&&!enRoute.has(f.id)&&ALBUM.F.size<MAXI){enRoute.add(f.id);tire(p.id,f,false).finally(()=>enRoute.delete(f.id))}}return{ok:1}}};
async function recoitPhoto(p,m){const o=await TUYAU.prend(p.id,'p:'+m.i);if(!o)return;const f=await range(o,{id:m.i,pid:p.ecran?'ici'+propre(m.n,12).toLowerCase().replace(/[^a-z0-9]/g,''):p.id,n:p.ecran?propre(m.n,12)||'Le mur':p.n,c:p.ecran?clamp(m.c|0,0,11):p.c,leg:propre(m.leg,60),t:Date.now(),co:[]},true);
  TUYAU.dit('/r/'+p.id,f?{t:'recu',i:m.i}:{t:'recu',i:m.i,err:'illisible'})}
function coeurs(id,c,k){for(let i=0;i<k;i++)setTimeout(()=>MUR.coeur(id,MUR.coul(c)),i*230);lache.push([id,c,k]);if(lache.length>14)lache.shift()}

/* ---------- l'état du mur, dit à tous ---------- */
let derE=0;function etat(force){if(role!=='chef'||!pret)return;const T=now();if(!force&&T-derE<2.4)return;derE=T;TUYAU.dit('/e',{id:MOI,chef:1,d:depuis,al:ALBUM.courant,nom:ALBUM.nom,v:ver(),nb:ALBUM.F.size,np:presents().length,gal:REG.gal,cc:lache});lache=[]}
function devientChef(){if(role!=='cherche'&&role!=='orphelin')return;role='chef';APPLIS.copie=false;chef=null;depuis=Date.now();etat(true);lien();if($('fiche').open)peint()}
/* un autre écran de la soirée parle */
let vuV='';function voisin(o,c){TUYAU.vu(o.id,c);if(!o.chef)return;
  if(role==='chef'){if(o.d<depuis||(o.d===depuis&&o.id<MOI)){role='copie';APPLIS.copie=true;premiere=true}else return etat(true)}
  if(role==='cherche'||role==='orphelin'){role='copie';APPLIS.copie=true;premiere=true}
  if(!chef||chef.id!==o.id){chef={id:o.id};vuV='';if(TUYAU.possible)setTimeout(()=>{if(chef&&chef.id===o.id&&!TUYAU.direct(o.id))TUYAU.appelle(o.id)},400+Math.random()*600)}
  chef.t=now();chef.E=o;for(const[id,k,q]of Array.isArray(o.cc)?o.cc.slice(0,14):[])for(let i=0;i<clamp(q|0,1,4);i++)setTimeout(()=>MUR.coeur(id,MUR.coul(k)),i*230);
  if(o.v!==vuV){vuV=o.v;synchro()}if($('fiche').open&&$('copieT').hidden)peint()}

/* ---------- l'écran qui recopie ---------- */
const attente=new Map();
function demande(m,s=14){if(role==='chef')return new Promise(async fin=>{let r;try{r=await ACTIONS[m.t]({id:MOI,ecran:1,n:'',c:0},m)}catch(e){r={err:'souci'}}fin(r)});
  return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12),f=()=>TUYAU.dit('/a/'+MOI,{id:MOI,...m,k});attente.set(k,{fin,e:now()+s,t:now(),f});f()})}
let synchroEnCours=false,encore=false,premiere=true;
async function synchro(){if(synchroEnCours){encore=true;return}if(!chef)return;synchroEnCours=true;const de=chef.id;try{const o=await TUYAU.prend(de,'liste');let L=null;try{L=o&&JSON.parse(dec.decode(o))}catch(e){}
    if(L&&typeof L.al==='string'&&Array.isArray(L.l)&&role==='copie'){if(await ALBUM.passe(L.al,propre(L.nom,60))){MUR.pose([...ALBUM.F.values()]);MUR.compte();premiere=true}
      for(const id of ALBUM.retireAussi((L.x||[]).filter(bonId)))await enleve(id);const la=new Set;
      for(const a of L.l.slice(0,MAXI)){const f=fiche(a);if(!bonId(f.id))continue;la.add(f.id);const j=ALBUM.F.get(f.id);if(j){if(j.leg!==f.leg||j.co.length!==f.co.length){j.leg=f.leg;j.co=f.co;await ALBUM.modifie(j);MUR.change(j)}}else if(!ALBUM.retiree(f.id)&&chef&&chef.id===de)await tire(de,f,!premiere)}
      const plus=[...ALBUM.F.values()].filter(f=>!la.has(f.id));if(plus.length)demande({t:'aussi',l:plus.slice(0,40).map(court)});premiere=false}
    else if(!o)encore=true}finally{synchroEnCours=false;if(encore){encore=false;setTimeout(synchro,1500)}}}
async function tire(de,f,neuve){const o=await TUYAU.prend(de,'p:'+f.id);return o?range(o,f,neuve):null}

/* plus aucun relais ne répond (Internet coupé ?) : on le dit, les photos déjà là restent affichées */
let sansLien=0,ditLien=false;function liaison(T){if(!pret)return;if(clients.some(c=>c.connected)){sansLien=0;if(ditLien){ditLien=false;MUR.muet('')}}else if(!sansLien)sansLien=T;else if(T-sansLien>12&&!ditLien){ditLien=true;MUR.muet('Les téléphones ne peuvent pas joindre ce mur','Vérifie la connexion Internet de cet appareil.')}}
setInterval(()=>{const T=now();liaison(T);for(const[k,a]of attente)if(T>a.e){attente.delete(k);a.fin({err:'muet'})}else if(T-a.t>2.5){a.t=T;a.f()}
  if(role==='chef')etat();
  /* celui qui tenait le mur ne dit plus rien : le plus ancien des autres prend sa place */
  else if(role==='copie'&&chef&&T-chef.t>11+(depuis%5000)/1000){role='orphelin';TUYAU.raccroche(chef.id);chef=null;depuis=Date.now();devientChef();MUR.annonce('Cet écran tient maintenant le mur')}
  else if(role==='copie'&&chef&&!TUYAU.direct(chef.id)&&TUYAU.possible&&!TUYAU.appel(chef.id)&&T-(chef.appel||0)>40){chef.appel=T;TUYAU.appelle(chef.id)}},500);

/* ---------- son : le déclic ---------- */
const SON={ac:null,ouvre(){try{this.ac=this.ac||new(window.AudioContext||webkitAudioContext)();this.ac.resume()}catch(e){}},
  clic(){const a=this.ac;if(!a||a.state!=='running'||!REG.son)return;const t=a.currentTime,n=a.sampleRate*.09|0,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/n*7)*(i<n*.12||i>n*.45&&i<n*.6?1:.25);
    const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=2600;f.Q.value=.7;g.gain.value=.5;s.connect(f).connect(g).connect(a.destination);s.start(t);
    for(const[fr,q]of[[1568,.12],[2093,.2]]){const o=a.createOscillator(),k=a.createGain();o.type='sine';o.frequency.value=fr;k.gain.setValueAtTime(0,t+q);k.gain.linearRampToValueAtTime(.05,t+q+.01);k.gain.exponentialRampToValueAtTime(.0004,t+q+.7);o.connect(k).connect(a.destination);o.start(t+q);o.stop(t+q+.8)}}};
MUR.surVedette=(f,neuve)=>{if(neuve)SON.clic()};
MUR.grande=async id=>{const b=await ALBUM.image(id);return b?URL.createObjectURL(b):''};

/* ---------- toucher le mur ---------- */
let tT=0;const dit=(t,d=4.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(dit.t);dit.t=setTimeout(()=>$('dit').hidden=true,d*1000)};
function reveille(s=6){document.body.classList.add('touche');document.body.classList.remove('calme');clearTimeout(tT);tT=setTimeout(()=>{if($('commandes').matches(':hover')&&matchMedia('(hover:hover)').matches)return reveille(2);document.body.classList.remove('touche');document.body.classList.add('calme')},s*1000)}
/* au doigt, un appui montre ou range les commandes ; à la souris, elles suivent le mouvement (un appui au doigt ne compte pas pour un mouvement) */
let genre='mouse';addEventListener('pointerdown',e=>{genre=e.pointerType||'mouse'},true);
$('mur').addEventListener('click',()=>{if($('carte').classList.contains('devant'))return carte(false);genre!=='mouse'&&document.body.classList.contains('touche')?document.body.classList.remove('touche'):reveille()});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&(e.movementX||e.movementY))reveille(4)});$('commandes').addEventListener('pointerdown',()=>reveille(8));addEventListener('contextmenu',e=>{if(e.target.closest('#mur'))e.preventDefault()});
addEventListener('pointerdown',()=>SON.ouvre());
/* toucher la carte du QR code : elle vient au milieu, en grand, le temps de la scanner */
let tCarte=0;function carte(v){const c=$('carte');clearTimeout(tCarte);c.classList.toggle('devant',v);if(!v){c.style.transform='';return}
  const k=Math.min(innerHeight*.9/c.offsetHeight,innerWidth*.9/c.offsetWidth,2.6);c.style.transform=`translate(${innerWidth/2-c.offsetLeft-c.offsetWidth/2}px,${innerHeight/2-c.offsetTop-c.offsetHeight/2}px) scale(${k})`;tCarte=setTimeout(()=>carte(false),30e3)}
$('carte').addEventListener('click',e=>{e.stopPropagation();carte(!$('carte').classList.contains('devant'))});addEventListener('resize',()=>carte(false));
$('bPlein').onclick=()=>plein(document.fullscreenElement);
async function plein(sort){try{if(sort)return await document.exitFullscreen();await document.documentElement.requestFullscreen({navigationUI:'hide'});if(QUOI==='téléphone')await screen.orientation.lock('landscape')}catch(e){}}
if(CADRE)$('bPlein').hidden=true;
for(const d of document.querySelectorAll('.fiche'))d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-ferme]'))d.close()});
addEventListener('keydown',e=>{if(e.target.closest('input,dialog'))return;if(e.key==='Escape'&&!document.getElementById('imsol'))ouvre()});
/* la page qui réunit les applis dit quand ce mur est devant */
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data)return;if(e.data.geogame==='cache'){cache=true;MUR.fige(true)}else if(e.data.geogame==='montre'){cache=false;MUR.fige(false)}});

/* ---------- ajouter une photo depuis cet écran (l'appareil photo de la tablette, ou un fichier du PC) ---------- */
const local=new Map();let pile=[];
$('bAjout').onclick=()=>{document.body.classList.remove('touche');$('fichier').value='';$('fichier').click()};
$('fichier').onchange=async()=>{pile=[...$('fichier').files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|gif)$/i.test(f.name)).slice(0,30);if(!pile.length)return;$('ajoutQui').value=ls('ph_ici')||'';$('ajoutLeg').value='';
  const u=URL.createObjectURL(pile[0]);$('ajoutI').onload=()=>URL.revokeObjectURL(u);$('ajoutI').src=u;$('ajoutN').textContent=pile.length>1?pile.length+' photos choisies. La légende ira sur toutes.':'';$('ajoutOk').disabled=false;$('ajoutOk').textContent='Accrocher au mur';$('ajout').showModal()};
$('ajoutOk').onclick=async()=>{const qui=propre($('ajoutQui').value,12)||'Le mur',leg=propre($('ajoutLeg').value,60);ls('ph_ici',qui==='Le mur'?'':qui);$('ajoutOk').disabled=true;let bon=0,k=0;const c=[...qui].reduce((s,x)=>s+x.charCodeAt(0),0)%COULEURS.length;
  for(const fi of pile){$('ajoutOk').textContent=pile.length>1?'Photo '+(++k)+' sur '+pile.length+'…':'Un instant…';const r=await IMAGE.reduit(fi);if(!r)continue;const id=Math.random().toString(36).slice(2,12).padEnd(10,'0');local.set(id,r);
    if(role==='chef'){if(ALBUM.F.size<MAXI&&await range(new Uint8Array(await r.blob.arrayBuffer()),{id,pid:'ici'+qui.toLowerCase().replace(/[^a-z0-9]/g,''),n:qui,c,leg,t:Date.now(),co:[]},true))bon++;local.delete(id);continue}
    const rep=await demande({t:'photo',i:id,o:r.blob.size,n:qui,c,leg},20);if(rep&&rep.ok){bon++;setTimeout(()=>local.delete(id),120e3)}else local.delete(id)}
  $('ajout').close();dit(bon?(bon>1?bon+' photos partent au mur.':'La photo part au mur.'):'La photo n’a pas pu être ajoutée. Réessaie.')};
if(matchMedia('(pointer:coarse)').matches)$('aide').textContent='Scanne, ou touche l’écran';

/* ---------- l'album ---------- */
function grille(){const L=[...ALBUM.F.values()].reverse();$('albumN').textContent=L.length?pl(L.length,'photo')+', de la plus récente à la plus ancienne.':'Aucune photo pour l’instant.';
  $('grille').replaceChildren(...L.map(f=>{const g=el('figure'),im=el('img'),b=el('button','','Retirer');im.src=f.url;im.alt='Photo de '+f.n;im.loading='lazy';b.type='button';let sur=0;
    b.onclick=async()=>{if(now()-sur>4){sur=now();b.textContent='Sûr ?';b.classList.add('rouge');setTimeout(()=>{if(b.isConnected){b.textContent='Retirer';b.classList.remove('rouge')}},4000);return}b.disabled=true;const r=await demande({t:'retire',i:f.id});if(r&&r.err)dit('Le mur n’a pas répondu. Réessaie.');else if(role!=='chef')await enleve(f.id)};
    g.append(im,el('figcaption','',f.n+(f.leg?' · '+f.leg:'')),b);return g}))}
$('bAlbum').onclick=$('voirAlbum').onclick=()=>{$('fiche').close();document.body.classList.remove('touche');grille();$('album').showModal();$('album').firstElementChild.scrollTop=0};
async function telecharge(al,b){const t=b.textContent;b.disabled=true;try{const z=await ALBUM.zip(al,p=>b.textContent='Préparation… '+Math.round(p*100)+' %');if(!z.n){dit('Cet album est vide.');return}const a=el('a'),u=URL.createObjectURL(z.blob);a.href=u;a.download=z.nom;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60e3);
    dit(pl(z.n,'photo')+' dans « '+z.nom+' », rangé dans les téléchargements.',7)}catch(e){console.warn(e);dit('Le fichier n’a pas pu être préparé.')}finally{b.disabled=false;b.textContent=t}}
for(const b of document.querySelectorAll('[data-zip]'))b.onclick=()=>telecharge(ALBUM.courant,b);

/* ---------- réglages ---------- */
function ouvre(){$('fiche').showModal();document.body.classList.remove('touche');$('fiche').firstElementChild.scrollTop=0;peint()}
$('bReglages').onclick=ouvre;
async function peint(){const copie=role==='copie',nb=ALBUM.F.size;$('copieT').hidden=!copie;$('copieT').textContent='Cet écran recopie le mur tenu par un autre écran de la soirée. Il garde aussi sa copie de l’album, et prendra le relais si l’autre s’éteint.';
  $('souciT').hidden=!!TUYAU_OK;$('souciT').textContent='Ce navigateur ne sait pas chiffrer sur cette adresse : les photos ne peuvent pas arriver. Ouvre le mur par son adresse en https.';
  $('albumEtat').textContent=nb?pl(nb,'photo')+' de '+pl(new Set([...ALBUM.F.values()].map(f=>f.pid)).size,'photographe')+'.':'Aucune photo pour l’instant.';if(document.activeElement!==$('albumNom'))$('albumNom').value=ALBUM.nom;$('albumNom').disabled=copie;$('neuf').hidden=copie||!nb;$('invitesB').hidden=copie;
  for(const g of document.querySelectorAll('.pastilles[data-k]'))for(const b of g.children)b.setAttribute('aria-pressed',String(+b.dataset.v===(REG[g.dataset.k]||0)));
  const A=ALBUM.albums.filter(a=>a.al!==ALBUM.courant),C=await Promise.all(A.map(a=>ALBUM.compte(a.al)));$('anciensB').hidden=!A.length;
  $('anciens').replaceChildren(...A.map((a,i)=>{const d=el('div','rangee'),t=el('span','',a.nom),z=el('button','','Télécharger'),x=el('button','','Supprimer');t.append(el('small','',pl(C[i],'photo')));z.type=x.type='button';z.onclick=()=>telecharge(a.al,z);z.disabled=!C[i];let sur=0;
    x.onclick=async()=>{if(now()-sur>4){sur=now();x.textContent='Sûr ? Photos perdues';x.classList.add('rouge');setTimeout(()=>{if(x.isConnected){x.textContent='Supprimer';x.classList.remove('rouge')}},4000);return}await ALBUM.efface(a.al);peint()};d.append(t,z,x);return d}));
  const r=PARAM.get('relais'),u=ICIURL()+(r?'?relais='+encodeURIComponent(r):'')+'#'+APPLIS.lien();peint.lien=u;MUR.dessineQr($('qr2'),u);installation()}
for(const g of document.querySelectorAll('.pastilles[data-k]'))g.onclick=e=>{const b=e.target.closest('button');if(!b)return;REG[g.dataset.k]=+b.dataset.v;ls('ph_reg',JSON.stringify(REG));MUR.regle(REG);etat(true);peint()};
$('albumNom').onchange=()=>{const t=propre($('albumNom').value,60);if(t&&role==='chef'){ALBUM.renomme(t);change()}};
let surNeuf=0;$('neuf').onclick=async()=>{if(now()-surNeuf>5){surNeuf=now();$('neuf').textContent='Touche encore : l’album actuel sera gardé à part';setTimeout(()=>$('neuf').textContent='Commencer un nouvel album',5000);return}surNeuf=0;$('neuf').textContent='Commencer un nouvel album';
  MUR.pose(await ALBUM.nouveau());TUYAU.oublie('liste');change();dit('Nouvel album. L’ancien est gardé plus bas, dans « Les autres albums ».',7)};
$('copier').onclick=()=>navigator.clipboard?.writeText(peint.lien).then(()=>{$('copier').textContent='Lien copié';setTimeout(()=>$('copier').textContent='Copier le lien pour un autre PC',3000)});
let invite=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;if($('fiche').open)installation()});addEventListener('appinstalled',()=>{invite=null;dit('Le mur de photos est installé : cherche son icône.');installation()});
function installation(){$('installe').hidden=CADRE||APPLI&&matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;$('insB').hidden=!invite;$('insT').textContent=invite?'Il aura sa propre icône et s’ouvrira en plein écran.':QUOI==='ordinateur'?'Dans Chrome ou Edge, clique sur l’icône d’installation, à droite de la barre d’adresse.':'Dans Chrome, touche les trois points en haut à droite, puis « Ajouter à l’écran d’accueil ». Si Chrome propose seulement d’ouvrir GeoBoum perso, choisis « Créer un raccourci ».'}
$('insB').onclick=async()=>{if(!invite)return;invite.prompt();await invite.userChoice;invite=null;installation()};
navigator.getBattery?.().then(b=>{let t=-1e9;const f=()=>{if(!b.charging&&b.level<.21&&now()-t>600){t=now();MUR.annonce('Batterie '+Math.round(b.level*100)+' % · branche-moi','#ffb4a8')}};f();b.addEventListener('levelchange',f);b.addEventListener('chargingchange',f)}).catch(()=>{});

/* ---------- en route ---------- */
let TUYAU_OK=true;
(async()=>{MUR.regle(REG);MUR.mesure();let L=[];try{navigator.storage?.persist?.().catch(()=>{})}catch(e){}   /* que le navigateur ne vide pas l'album pour faire de la place */
  try{L=await ALBUM.ouvre()}catch(e){console.warn(e);dit('Ce navigateur refuse de garder les photos (navigation privée ?). Elles seront perdues à la fermeture.',12)}
  /* un album d'une autre soirée : on en commence un neuf, l'ancien reste dans les réglages */
  if(L.length&&Date.now()-Math.max(...L.map(f=>f.t))>18*3600e3)L=await ALBUM.nouveau();
  MUR.pose(L);MUR.compte();const C=await APPLIS.coffre('photos');
  if(!C){TUYAU_OK=false;MUR.muet('Ce mur ne peut pas recevoir de photos ici','Ouvre-le par son adresse en https.');return}
  TUYAU.ouvre({moi:MOI,sujet:SUJ,coffre:C,sert,peut,clients:()=>clients});pret=true;relie()})();
if(!CADRE&&QUOI==='téléphone'&&!matchMedia('(display-mode:fullscreen)').matches){$('grand').hidden=false;$('grand').onclick=()=>{$('grand').hidden=true;plein()}}
document.body.classList.add('calme');
window.__ecran={J,ALBUM,MUR,TUYAU,REG,presents,ouvre,get role(){return role},get code(){return code},get relaisOk(){return relaisOk},get adresse(){return adresse},get chef(){return chef},get moi(){return MOI},get lienEcran(){return peint.lien}};
}
