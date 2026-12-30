/* La baguette magique, sur le téléphone de l'invité. Le pouce sur la pierre, un geste, et la maison obéit.
   gestes.js reconnaît le geste ; lib/baguette.js porte la liste des sorts et leurs croquis ; ensemble/baguette.js (sur les écrans) décide si le sort part
   et répond. Le protocole est décrit en tête de ensemble/baguette.js.

   LE PRÉNOM ET LA BAGUETTE sont deux pages : après le prénom, la page se recharge. Sur iPhone, secouer un téléphone où l'on vient d'écrire fait paraître
   « Annuler la saisie » ; après un rechargement, il n'y a plus rien à annuler.
   SANS CAPTEURS (ordinateur, autorisation refusée) : on touche la pierre, et le sort affiché part. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},B=window.BAGUETTE,A=window.APPLIS,now=()=>performance.now()/1000;
const PARAM=new URLSearchParams(location.search),code=(PARAM.get('p')||'').toUpperCase(),moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);if(!COULEURS[moi.c])moi.c=0;
const hexa=()=>{const h=COULEURS[moi.c][1],[r,v,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return .3*r+.59*v+.11*b<90?'#cfc4e6':h};   // un prénom noir ne se lirait pas sur l'écran
const vibre=m=>{try{navigator.vibrate&&navigator.vibrate(m)}catch(e){}};
let sorts=B.ORDRE.slice(),i=0,connus=new Set(String(ls('bag_connus')||'').split(',').filter(s=>B.SORTS[s])),bois=+(ls('bag_bois')??[...moi.id].reduce((s,c)=>s+c.charCodeAt(0),0)%4)||0,cible='';

/* ---------- le prénom, puis la baguette ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,h],k)=>{const b=document.createElement('button');b.type='button';b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=k;peintC()};$('couleurs').append(b)});
const peintC=()=>[...$('couleurs').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===moi.c)));peintC();
$('nom').onkeydown=e=>{if(e.key==='Enter')$('ok').click()};
$('ok').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();$('nomAvis').textContent='Écris ton prénom.';return}ls('cn_nom',n);ls('cn_coul',moi.c);A.entree();location.reload()};
for(let k=0;k<4;k++){const b=document.createElement('button'),m=new Image();b.type='button';b.setAttribute('aria-label',['Noyer et laiton','Ébène et argent','Racine et fil de fer','Prunier et cuivre'][k]);m.src='img/baguette'+k+'.webp';m.alt='';m.draggable=false;b.append(m);b.onclick=()=>{bois=k;ls('bag_bois',k);peintB();vibre(15)};$('ratelier').append(b)}
const peintB=()=>[...$('ratelier').children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===bois)));peintB();
if(!/^[A-Z]{4}$/.test(code)||!A.cle){$('choix').hidden=false;$('prend').hidden=true;$('avis').textContent='Scanne le QR code de la soirée pour recevoir ta baguette.'}
else if(A.entre&&moi.n)$('choix').hidden=false;else $('prenom').hidden=false;

/* ---------- la liaison ---------- */
let coffre=null,dit={},dernierMot=0,envoi=null,rangee=false,recuA=0;const pret=A.coffre('baguette').then(c=>coffre=c);
const parle=async o=>{const S=window.SALON;if(!coffre)await pret;if(!coffre||!S||!S.dit)return 0;return S.dit('f/'+moi.id,JSON.stringify({b:1,x:await coffre.ecrit({id:moi.id,n:moi.n,c:hexa(),...o})}))};
A.surMagie=m=>{if(m.fin){if(!rangee)motFin=0;rangee=true;recuA=0;return etat()}if(typeof m.x!=='string'||m.x.length>2400)return;rangee=false;
  pret.then(()=>coffre&&coffre.lit(m.x)).then(o=>{if(!o||!(o.q>=(dit.q||0)-5000))return;if((dit.d||'')!==(o.d||''))motFin=0;dit=o;recuA=Date.now();const r=o.rep&&o.rep[moi.id];if(envoi&&r&&r[0]===envoi.k){const e=envoi;envoi=null;clearInterval(e.t);reponse(r[1],e.s)}
    const L=B.ORDRE.filter(s=>!(o.sans||[]).includes(s));if(L.length&&L.join()!==sorts.join()){const s=sorts[i];sorts=L;i=Math.max(0,L.indexOf(s));carte()}cibles();etat()})};
setInterval(()=>{if(dedans&&document.visibilityState==='visible')parle({})},8000);
addEventListener('pagehide',()=>{if(dedans)parle({fin:1})});
function jette(s){if(envoi)clearInterval(envoi.t);const e=envoi={k:Date.now(),s,n:0},o={s,k:e.k,v:cible};parle(o);
  e.t=setInterval(()=>{if(envoi!==e)return clearInterval(e.t);if(++e.n<6)return parle(o);clearInterval(e.t);envoi=null;charge(0);mot('La maison n’a pas entendu. Réessaie dans un instant.',4)},650)}
const JOUE={casse:'Bruit de verre dans toute la maison !',nuit:'La maison retient son souffle…',lumiere:'Et la lumière fut !',lierre:'La forêt se réveille !',envers:'Tout le monde penche la tête !',givre:'Brrr !'},
  DODO={jeu:'Les baguettes dorment pendant le jeu.',minuit:'Les baguettes regardent minuit arriver.',alerte:'Chut, il y a une alerte !',bouton:'Même les baguettes ont peur du bouton rouge.',oscars:'Les baguettes dorment pendant la cérémonie.',qr:'Un instant, un invité scanne le code.',pilote:'Un instant, la soirée fait une annonce.',range:'L’hôte a rangé les baguettes.'};
function reponse(r,s){if(r==='oui'||r==='avec'){if(!connus.has(s)){connus.add(s);ls('bag_connus',[...connus].join());points()}charge(8);vibre(r==='avec'?[60,50,60,50,160]:[40,40,140]);
    const q=(dit.c&&dit.c.qui||[]).filter(n=>n!==moi.n);mot(r==='avec'&&q.length?'Sort à plusieurs, avec '+q.join(' et ')+' !':JOUE[s],4)}
  else if(r==='petit'){charge(2.5);vibre(30);const q=dit.c&&dit.c.qui;mot(q&&q.length?'Le sort de '+q.join(' et ')+' tient encore : juste une étincelle.':'La magie reprend des forces : juste une étincelle.',4)}
  else if(r==='attend'){mot('Ta baguette se recharge.',2.5)}else{charge(0);mot(DODO[dit.d]||'Ce sort est interdit ce soir.',4)}}

/* ---------- la page : le sort expliqué, les mots, la recharge ---------- */
let motFin=0,chFin=0,chD=1,capteur=false,vuCapteur=0,dedans=false;
function mot(t,s=3){$('mot').firstChild.textContent=t;$('mot').hidden=!t;motFin=t?now()+s:0}
function carte(){const s=sorts[i],D=B.SORTS[s],R=document.documentElement.style;R.setProperty('--c1',D.c[0]);R.setProperty('--c2',D.c[1]);$('sNom').textContent=D.nom+'\u00a0!';$('sEffet').textContent=D.effet;$('sGeste').textContent=D.geste;t0=now();points()}
function points(){$('connus').textContent=connus.size?connus.size+(connus.size>1?' sorts réussis':' sort réussi')+' sur '+sorts.length:'Six sorts à apprendre'.replace('Six',({6:'Six',5:'Cinq',4:'Quatre',3:'Trois',2:'Deux',1:'Un'})[sorts.length]);
  $('points').replaceChildren(...sorts.map(s=>{const e=document.createElement('i');e.style.setProperty('--c',B.SORTS[s].c[0]);if(connus.has(s))e.className='su';return e}))}
const tourne=d=>{i=(i+d+sorts.length)%sorts.length;carte();vibre(8)};$('avant').onclick=()=>tourne(-1);$('apres').onclick=()=>tourne(1);
function cibles(){const L=dit.ec||[];$('cible').hidden=L.length<2;$('scene').classList.toggle('vise',L.length>1);if(!L.some(e=>e[0]===cible))cible='';const k=L.map(e=>e.join()).join('|')+cible;if($('cible').dataset.k===k)return;$('cible').dataset.k=k;
  const vus={};$('cible').replaceChildren(...[['','Partout'],...L].map(([id,n])=>{const b=document.createElement('button');b.type='button';vus[n]=(vus[n]||0)+1;b.textContent=vus[n]>1?n+' '+vus[n]:n;b.setAttribute('aria-pressed',String(id===cible));b.onclick=()=>{cible=id;cibles();vibre(8)};return b}))}
function charge(s){if(s){chD=s;chFin=now()+s}else chFin=0}
function etat(){const e=$('scene'),D=rangee?'range':dit.d||'',vieux=recuA&&Date.now()-recuA>12e3;e.classList.toggle('dort',!!D||(!rangee&&(vieux||!recuA)));e.classList.toggle('noir',!!(dit.c&&dit.c.s==='nuit'&&Date.now()-recuA<4000));
  if(motFin>now()||!dedans)return;if(D)mot(DODO[D]||DODO.jeu,1.2);else if(vieux||!recuA)mot('On cherche les écrans de la soirée…',1.2);else if(!pose)mot(chFin>now()?'':capteur?'Pose le pouce sur la pierre':'Touche la pierre pour jeter le sort',1.2)}
const dort=()=>rangee||!!dit.d||!recuA||Date.now()-recuA>12e3;

/* ---------- les capteurs ---------- */
const G=GESTES.suivi({voulu:()=>sorts[i]});
function sens(e){if(e.beta===null||e.beta===undefined)return;vuCapteur=now();if(!capteur){capteur=true;etat()}const g=G.ajoute((e.timeStamp||performance.now())/1000,e.alpha,e.beta,e.gamma);if(g&&pose&&!pose.fait)reconnu(g)}
async function permission(){const D=window.DeviceOrientationEvent;if(!D)return false;addEventListener('deviceorientation',sens);
  /* iPhone : sans ce oui, rien n'arrive. Chrome a parfois la même question, mais envoie les angles même sans réponse : on écoute dans tous les cas */
  if(typeof D.requestPermission==='function')try{return await D.requestPermission()==='granted'}catch(e){return false}return true}
$('prend').onclick=async()=>{const p=permission();son();$('avis').textContent='';
  /* plein écran et sens bloqué, là où c'est permis (Android) : un téléphone qu'on agite se croit vite couché */
  const E=document.documentElement;if(E.requestFullscreen&&matchMedia('(pointer:coarse)').matches)E.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('portrait')).catch(()=>{});
  const oui=await p;$('choix').hidden=true;$('scene').hidden=false;$('bois').src='img/baguette'+bois+'.webp';dedans=true;A.entree();carte();veille();parle({});place();boucle();
  setTimeout(()=>{if(!capteur){mot(oui?'Ce téléphone ne sent pas les gestes. Touche la pierre : le sort affiché partira.':'Sans l’accès aux mouvements, touche la pierre : le sort affiché partira.',7)}},1600);etat()};

/* ---------- le pouce ---------- */
let pose=null;const P=$('pierre');
function debut(){if(pose)return;if(dort()){motFin=0;etat();return vibre(20)}if(chFin>now()+.3){mot('Ta baguette se recharge, encore '+Math.ceil(chFin-now())+' s.',1.6);return vibre(20)}
  pose={t:now(),fait:false};$('scene').classList.add('pose');$('scene').classList.remove('repos');vibre(18);
  if(!capteur){pose.fait=true;return reconnu(sorts[i])}mot('',0);G.debut()}
function fin(){if(!pose)return;const p=pose;pose=null;$('scene').classList.remove('pose');$('scene').classList.add('repos');if(!p.fait){const r=G.fin();if(r.g)reconnu(r.g);else rate(r.mot)}else G.ferme();etat()}
const RATE={court:'Garde le pouce posé pendant tout le geste.',petit:'Plus grand, le geste !',sec:'Plus sec ! Comme pour lancer un caillou.',doux:'Plus doucement, comme on baisse un store.',bas:'Plus bas : la pointe vise le sol.',haut:'Plus haut : vise le plafond, et ne bouge plus.',rond:'Fais un rond entier, bien grand.',cle:'Tourne tout le poignet, d’un quart de tour au moins.',secoue:'Secoue plus fort, plusieurs fois.',encore:'Presque ! Réessaie.'};
function rate(m){vibre([20,60,20]);mot(RATE[m]||RATE.encore,3.4)}
function reconnu(s){if(pose)pose.fait=true;if(!sorts.includes(s))return mot('Ce sort est interdit ce soir.',3);const k=sorts.indexOf(s);if(k!==i){i=k;carte()}G.ferme();vibre([25,25,60]);eclat(s);chante(s);jette(s);charge(1.2);mot(B.SORTS[s].nom+'\u00a0!',2)}
P.addEventListener('pointerdown',e=>{e.preventDefault();try{P.setPointerCapture(e.pointerId)}catch(x){}debut()});for(const n of['pointerup','pointercancel','lostpointercapture'])P.addEventListener(n,fin);
P.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();debut()}});P.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' ')fin()});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(dedans)e.preventDefault()},{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')fin();else if(dedans){veille();parle({})}});
let verrou=null;async function veille(){try{if(navigator.wakeLock&&!verrou){verrou=await navigator.wakeLock.request('screen');verrou.addEventListener('release',()=>{verrou=null})}}catch(e){}}

/* ---------- un petit son au creux de la main ---------- */
let AC=null;function son(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}}
const NOTES={casse:[196,392,311.1],nuit:[392,293.7,196],lumiere:[523.3,659.3,784,1046.5],lierre:[293.7,440,587.3,698.5],envers:[330,466.2,659.3],givre:[1318.5,1244.5,1975.5]};
function chante(s){if(!AC||AC.state!=='running')return;const t=AC.currentTime+.01;NOTES[s].forEach((f,k)=>{for(const[m,v]of[[1,.16],[2.01,.05]]){const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f*m;g.gain.setValueAtTime(0,t+k*.07);g.gain.linearRampToValueAtTime(v,t+k*.07+.01);g.gain.exponentialRampToValueAtTime(.0001,t+k*.07+.9);o.connect(g);g.connect(AC.destination);o.start(t+k*.07);o.stop(t+k*.07+1)}})}

/* ---------- le feu au bout de la baguette ---------- */
const F=$('feu'),x=F.getContext('2d');let W=0,H=0,dp=1,pointe=[0,0],t0=0,avant=0,E=[],flash=0,grain=null;
/* l'image de la baguette : la pierre à 80 % de la hauteur, la pointe à 4,5 % (outils/baguettes.py) */
function place(){const s=$('scene'),b=$('bois'),R=s.clientHeight;dp=Math.min(2,devicePixelRatio||1);W=s.clientWidth;H=R;F.width=Math.round(W*dp);F.height=Math.round(H*dp);const h=b.offsetHeight||R*.86,y=b.offsetTop,cx=W/2,cy=y+h*.798,d=h*.098;pointe=[cx+(bois===2?-h*.004:0),y+h*.045];
  for(const[e,k]of[['gemme',.94],['anneau',1.15],['charge',1.75]]){const q=$(e).style;q.width=q.height=d*k+'px';q.left=cx-d*k/2+'px';q.top=cy-d*k/2+'px'}}
function couche(){const a=((screen.orientation&&screen.orientation.angle)||window.orientation||0)%360,c=innerWidth>innerHeight&&(a===90||a===270||a===-90)&&matchMedia('(pointer:coarse)').matches,t=$('tout');t.classList.toggle('couche',c);t.style.transform=c?(a===90?'translateY(100vh) rotate(-90deg)':'translateX(100vw) rotate(90deg)'):'';if(dedans)place()}
addEventListener('resize',couche);if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',couche);couche();$('bois').onload=place;
/* la barre du bas ou le choix de l'écran paraissent : la pierre bouge, son éclat la suit */
if(window.ResizeObserver){const o=new ResizeObserver(()=>{if(dedans){place();setTimeout(place,260)}});o.observe($('scene'));o.observe($('bois'))}
function point(c){const k=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d'),d=g.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,'#fff');d.addColorStop(.18,c);d.addColorStop(1,c+'00');g.fillStyle=d;g.fillRect(0,0,64,64);return k}
const grains={},grainDe=c=>grains[c]||(grains[c]=point(c));
function eclat(s){flash=now();const c=B.SORTS[s].c[0];for(let k=0;k<90;k++){const a=Math.random()*6.283,v=60+Math.random()*420;E.push({x:pointe[0],y:pointe[1],u:Math.cos(a)*v,v:Math.sin(a)*v,t:now(),d:.5+Math.random()*.9,r:3+Math.random()*8,c})}}
function boucle(){requestAnimationFrame(boucle);if($('scene').hidden)return;const t=now(),dt=Math.min(.05,t-avant);avant=t;if(motFin&&t>motFin){motFin=0;$('mot').hidden=true;etat()}else if(!motFin)etat();
  const r=Math.max(0,chFin-t);$('scene').classList.toggle('recharge',r>0);if(r>0)$('charge').style.setProperty('--p',(1-r/chD).toFixed(3));
  B.croquis($('dessin'),sorts[i],t-t0);x.setTransform(dp,0,0,dp,0,0);x.clearRect(0,0,W,H);x.globalCompositeOperation='lighter';const c=B.SORTS[sorts[i]].c[0],g=grainDe(c),noir=$('scene').classList.contains('noir'),D=$('scene').classList.contains('dort');
  const f=Math.max(0,1-(t-flash)/.9),v=Math.min(1,G.vitesse/420),b=(D?.0:.45)+(pose?.55+v*.8:0)+f*2.2+(noir?.9:0),R=26+b*34+Math.sin(t*9)*3;if(b>0){x.globalAlpha=Math.min(1,.55+b*.3);x.drawImage(g,pointe[0]-R,pointe[1]-R,R*2,R*2)}
  /* pendant la nuit, la baguette éclaire comme une torche */
  if(noir){x.globalAlpha=.5+.05*Math.sin(t*6);const q=W*.75;x.drawImage(grainDe('#ffd9a0'),pointe[0]-q,pointe[1]-q,q*2,q*2)}
  if(pose&&!D)for(let k=0;k<1+v*5;k++)E.push({x:pointe[0]+(Math.random()-.5)*8,y:pointe[1]+(Math.random()-.5)*8,u:(Math.random()-.5)*(50+v*260),v:-20-Math.random()*60+v*90*(Math.random()-.3),t,d:.4+Math.random()*.7,r:2+Math.random()*5,c});
  E=E.filter(p=>t-p.t<p.d);for(const p of E){const k=(t-p.t)/p.d;p.v+=220*dt;p.x+=p.u*dt;p.y+=p.v*dt;p.u*=1-dt*1.6;const q=p.r*(1-k*.6);x.globalAlpha=1-k;x.drawImage(grainDe(p.c),p.x-q,p.y-q,q*2,q*2)}
  x.globalAlpha=1;x.globalCompositeOperation='source-over'}
/* pour les bancs */
window.BAG={G,get etat(){return{i,sort:sorts[i],pose:!!pose,capteur,dit,mot:$('mot').hidden?'':$('mot').textContent,connus:[...connus],cible,charge:Math.max(0,chFin-now()),rangee,envoi:!!envoi}},reconnu,debut,fin,moi};
}
