/* Le bouton interdit : une tablette au mur, un gros bouton rouge, « Ne pas appuyer ». Chaque appui déclenche autre chose.

   CE FICHIER : la scène (le bouton, l'afficheur, le compteur), l'appui, le repos, le choix de la bêtise suivante, le 31 décembre, l'accueil et les coulisses.
   AILLEURS : effets.js (chaque bêtise est une fonction : c'est là qu'on en ajoute une), textes.js (tout ce qu'il dit), partage.js (les dessins), sons.js,
   bougie.js (la flamme et le micro), liaison.js (les autres écrans, les lampes), ../ensemble/bouton.js (ce que montrent les autres écrans).

   UNE BÊTISE est une fonction async d'effets.js. Elle attend avec J.attend(ms), J.appui(ms) (rend vrai si on appuie, faux si le temps passe) ; si l'hôte l'arrête,
   ces attentes sont abandonnées et tout est remis en place par J.range(). Une bêtise courte rend la main tout de suite et laisse son texte (J.trace).

   Mémoire (localStorage) : bt_regl les réglages, bt_etat {n, t, h:{heure:nombre}, p (premier appui), g (dernier grand moment), an}. Quatorze heures sans appui : nouvelle soirée, compteur à zéro.
   Pour les essais : ?essai (pas d'accueil), ?marche=1 (lancé par la télécommande), ?vite=5, ?date=2026-12-31T23:55:00, ?effet=noir ; window.__bt. */
'use strict';
const J=(()=>{
const $=i=>document.getElementById(i),PARAM=new URLSearchParams(location.search),VITE=Math.max(.2,+PARAM.get('vite')||1),DECAL=PARAM.get('date')?new Date(PARAM.get('date')).getTime()-Date.now():0;
const lis=(k,d)=>{try{return{...d,...JSON.parse(localStorage.getItem(k))}}catch(e){return d}},garde=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const G=window.REGL=lis('bt_regl',{flash:true,son:true,lampes:true,ecrans:true,gros:4,final:100,micro:null}),NEUF={n:0,t:0,h:{},p:0,g:0,an:0};let E=lis('bt_etat',NEUF);
const mt=()=>Date.now()+DECAL,mur=$('mur'),B=$('bouton'),hasard=a=>a[Math.random()*a.length|0],dort=ms=>new Promise(f=>setTimeout(f,ms/VITE));
if(mt()-E.t>14*3600e3)E={...NEUF,h:{},an:E.an};
let L=0,H=0,debout=false,geo={},jeton=0,enCours='',marche=false,nerfs=0,tNerfs=0,tAppui=mt(),tTexte=0,ecoute=null,derniers=[];

/* ---------- la mise en page : tablette couchée (le bouton à gauche, l'afficheur à droite) ou debout (l'afficheur en haut) ---------- */
function place(){L=innerWidth;H=innerHeight;debout=H>L;const d=debout?Math.min(L*.86,H*.52):Math.min(H*.86,L*.53),cx=debout?L/2:Math.max(d*.56,L*.29),cy=debout?H*.60:H*.5,p=d*11/10.24,n=debout?H*1.1:Math.max(2*(L-cx)+4,L*1.4);
  geo={d,cx,cy,p,b:p*.56};const ex=debout?L*.04:cx+d*.5+L*.03,S={'--cx':cx,'--cy':cy,'--d':d,'--p':p,'--b':p*.56,'--fond':Math.max(L,H)*1.02,'--ex':ex,'--ey':debout?H*.03:H*.11,'--el':debout?L*.92:L*.97-ex,'--eh':debout?H*.25:H*.60,
    '--kx':debout?L/2:(ex+L*.97)/2,'--ky':debout?H*.945:H*.85,'--kt':Math.min(L,H)*.055,'--n':n,'--nx':cx-n/2,'--ny':debout?0:H*.57-n*.4625,'--fl':debout?n*.205:Math.min(n*.23,H*.57)};
  for(const k in S)mur.style.setProperty(k,S[k].toFixed(1)+'px');mur.classList.toggle('debout',debout);const q=Math.min(devicePixelRatio||1,1400/Math.max(L,H)*1.0);const t=$('toile');t.width=Math.round(L*q);t.height=Math.round(H*q);J_.q=q;const f=$('flamme'),c=Math.min(420,Math.round(n*.23*Math.min(1.25,devicePixelRatio||1)));f.width=f.height=c;ajuste()}
addEventListener('resize',place);

/* ---------- l'afficheur ---------- */
let aff={};
function ajuste(){const e=$('eCorps'),m=$('eMots');if(!e.clientHeight)return;const seul=(aff.g||'').length<3;let a=14,b=seul?Math.min(e.clientHeight*.95,e.clientWidth*.9):Math.min(e.clientHeight*.62,e.clientWidth*.30,230);e.parentNode.classList.toggle('haute',e.clientHeight>e.clientWidth*.7);const st=getComputedStyle(e),hm=(e.clientHeight-parseFloat(st.paddingTop)*2)*($('pose').hidden||e.clientHeight<=e.clientWidth*.7?1:.53);
  for(let i=0;i<8;i++){const x=(a+b)/2;m.style.fontSize=x+'px';if(m.offsetHeight<=hm&&m.scrollWidth<=m.clientWidth+1)a=x;else b=x}m.style.fontSize=a+'px'}
const met=s=>String(s||'').replace(/ ([?!:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/%n/g,E.n).replace(/%f/g,G.final);
/* o : {ton, titre, pose, dure (secondes avant que le repos reprenne)} ; t : une phrase, ou [grand, petit] */
function dit(t,o={}){const[g,p]=Array.isArray(t)?t:[t,''];aff={g:met(g),p:met(p),...o};$('eGrand').textContent=aff.g;$('ePetit').textContent=aff.p;$('eTitre').textContent=o.titre||'';$('eTitre').hidden=!o.titre;$('ecran').dataset.ton=o.ton||'';$('eChoix').hidden=!o.choix;
  const c=$('pose');c.hidden=!o.pose;ajuste();if(o.pose)dessinePose(o.pose);if(o.choix)$('eChoix').replaceChildren(...o.choix.map(([n,f])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.onclick=f;return b})),ajuste();
  tTexte=mt()+(o.dure||lecture(aff.g+' '+aff.p))*1000/VITE}
/* le temps de lire en entier, de loin */
const lecture=s=>Math.max(5,3+.5*s.trim().split(/\s+/).length);
function dessinePose(k){const c=$('pose'),r=c.getBoundingClientRect(),q=devicePixelRatio||1;c.width=Math.round(r.width*q);c.height=Math.round(r.height*q);const x=c.getContext('2d'),e=Math.min(c.width/1.3,c.height/1.78);x.translate(c.width/2,c.height*.95);x.scale(e,e);
  try{ALERTES.outils.pantin(x,ALERTES.POSES[k]||{},{corps:'#ffb35c'})}catch(z){c.hidden=true}}

/* ---------- le son ---------- */
let AC=null,SO=null,BR=null;function audio(){try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();const k=AC.createDynamicsCompressor();SO=AC.createGain();SO.connect(k);k.connect(AC.destination);SO.gain.value=1;BR=BRUITS(AC,SO)}if(AC.state==='suspended')AC.resume().catch(()=>{})}catch(e){}}
const son=(n,...a)=>{if(G.son&&BR&&AC.state==='running')try{BR[n](...a)}catch(e){console.warn(e)}};
/* tout couper d'un coup (une bêtise arrêtée en pleine sirène) */
function muet(){if(!SO)return;const s=SO;s.gain.linearRampToValueAtTime(.0001,AC.currentTime+.08);setTimeout(()=>s.disconnect(),200);SO=AC.createGain();SO.connect(AC.destination);BR=BRUITS(AC,SO)}
const vibre=m=>{try{if(G.son&&navigator.vibrate)navigator.vibrate(m)}catch(e){}};

/* ---------- la toile : elle ne tourne que lorsqu'il y a quelque chose à dessiner ---------- */
const peintres=new Map();let boucle=0,tb=0;
function peint(nom,f){if(f){peintres.set(nom,{f,t0:performance.now()});if(!boucle){$('toile').hidden=false;tb=performance.now();boucle=requestAnimationFrame(image)}}else peintres.delete(nom)}
function image(T){const t=$('toile'),c=t.getContext('2d'),dt=Math.min(.06,Math.max(0,(T-tb)/1000));tb=T;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,t.width,t.height);c.setTransform(J_.q,0,0,J_.q,0,0);
  for(const[n,p]of peintres)try{if(p.f(c,dt,Math.max(0,(T-p.t0)/1000))===false)peintres.delete(n)}catch(e){console.warn(e);peintres.delete(n)}
  if(peintres.size)boucle=requestAnimationFrame(image);else{boucle=0;t.hidden=true}}

/* ---------- le bouton ---------- */
const etatB=n=>{B.dataset.etat=n};let relache=0;etatB(0);B.classList.add('respire');
async function enfonce(){clearTimeout(relache);son('clac');vibre(35);etatB(1);await dort(28);etatB(2);await dort(28);etatB(3)}
function remonte(){clearTimeout(relache);relache=setTimeout(()=>{etatB(2);setTimeout(()=>etatB(1),35);setTimeout(()=>{etatB(0);son('relache')},75)},110)}
function bouge(x,y,{k=1,rot=0,ms=280,courbe='cubic-bezier(.3,1.3,.5,1)'}={},e=B){e.style.transition='transform '+ms/VITE+'ms '+courbe+',opacity .3s,filter .4s';e.style.transform=x||y||k!==1||rot?'translate('+(x-geo.cx)+'px,'+(y-geo.cy)+'px) rotate('+rot+'deg) scale('+k+')':''}
const chezLui=(o)=>bouge(geo.cx,geo.cy,o);
function compteur(){$('cN').textContent=String(E.n).padStart(3,'0')}

/* ---------- les attentes : abandonnées si la bêtise est arrêtée ---------- */
class Arret extends Error{}
const verifie=j=>{if(j!==jeton)throw new Arret('arrêt')};
async function attend(ms){const j=jeton;await dort(ms);verifie(j)}
/* attend un appui (sur le bouton, ou sur ce que donne la bêtise), ms au plus */
async function appui(ms){const j=jeton,r=await new Promise(f=>{const t=setTimeout(()=>{ecoute=null;f(null)},ms/VITE);ecoute=v=>{clearTimeout(t);ecoute=null;f(v||true)}});verifie(j);return r}
const sonne=v=>{if(ecoute){const f=ecoute;f(v);return true}return false};

/* ---------- le clignotement rapide : seulement si l'hôte le permet ; sinon une lueur qui monte et redescend une fois ---------- */
let tE=0;function eclairs(d,coul='#fff',force=.75,hz=7){const e=$('eclair');clearInterval(tE);e.style.background=coul;const fin=performance.now()+d;
  if(!G.flash){e.style.transition='opacity .6s';e.style.opacity=force*.35;setTimeout(()=>{e.style.opacity=0},700);return}
  e.style.transition='none';let k=0;tE=setInterval(()=>{if(performance.now()>fin){clearInterval(tE);e.style.opacity=0;return}k^=1;e.style.opacity=k?force:0},500/hz)}
const noir=(v,s=.25)=>{$('noir').style.transition='opacity '+s+'s';$('noir').style.opacity=v};
function secoue(){mur.classList.remove('secoue');mur.offsetWidth;mur.classList.add('secoue')}

/* ---------- tout remettre en place ---------- */
function range(){ecoute=null;clearInterval(tE);$('eclair').style.opacity=0;noir(0);peintres.clear();mur.className=debout?'debout':'';$('ruban').hidden=$('gyro').hidden=$('cloche').hidden=true;$('nuit').hidden=true;for(const c of document.querySelectorAll('.clone'))c.remove();
  B.className='respire';B.style.cssText='';etatB(0);$('ecran').className='';$('ecran').style.opacity='';$('eChoix').hidden=true;SOUFFLE.sur=null;SOUFFLE.ferme();J_.fuite=null;ajuste()}
async function joue(nom,...a){const j=++jeton;enCours=nom;derniers=[nom,...derniers].slice(0,3);try{await EFFETS[nom](...a)}catch(e){if(!(e instanceof Arret))console.error(e)}if(j===jeton){enCours='';if(!EFFETS[nom].court)range();tRepos=mt()+1500}}
function arrete(){jeton++;enCours='';LIAISON.arrete();muet();range();dit('NE PAS APPUYER')}

/* ---------- le choix de la bêtise ---------- */
const PETITES={supplie:6,gage:5,fuit:2.4,double:2.2,deguise:2,annule:1.8,boude:1.4,cloche:1.7,panne:1.6},GROSSES=['noir','bougie','alarme'];
function choisit(){const n=E.n,f=G.final,calme=minuit();if(calme){if(n%f===0)E.du=1;return'supplie'}if(E.du||n%f===0){E.du=0;return'final'}if(n<=3)return'supplie';if(n===4)return'gage';if(n%f===f-10||n%f===f-1)return'supplie';
  if(n>=5&&mt()-E.g>G.gros*60e3){const r=GROSSES.filter(k=>k!==E.gk);if(n===5||Math.random()<.6)return n===5?'noir':hasard(r)}
  const L=Object.entries(PETITES).filter(([k])=>k==='supplie'?derniers[0]!==k||derniers[1]!==k:!derniers.includes(k)),t=L.reduce((s,x)=>s+x[1],0);let r=Math.random()*t;for(const[k,p]of L)if((r-=p)<=0)return k;return'supplie'}
function compte(){const T=mt(),d=new Date(T);E.n++;E.t=T;if(!E.p)E.p=T;E.h[d.getHours()]=(E.h[d.getHours()]||0)+1;nerfs=Math.min(1,Math.max(0,nerfs-(T-tNerfs)/110e3)+.13);tNerfs=T;tAppui=T;if(E.n%G.final===0&&enCours)E.du=1;compteur();const c=$('compteur');c.classList.remove('plus');c.offsetWidth;c.classList.add('plus');garde('bt_etat',E)}
/* un appui sur le bouton : la bêtise en cours l'attendait peut-être ; sinon il compte, et en déclenche une */
let tDernier=0;function surAppui(){const T=performance.now();if(T-tDernier<140)return;tDernier=T;audio();enfonce();if(!marche)return;if(ecoute){if(!EFFETS[enCours]?.sansCompte)compte();sonne('bouton');return}if(enCours){compte();return}
  compte();const e=choisit();if(GROSSES.includes(e)||e==='final'){E.g=mt();E.gk=e;garde('bt_etat',E)}setTimeout(()=>{if(!enCours)joue(e)},150)}
B.addEventListener('pointerdown',e=>{e.preventDefault();if(B.dataset.fuite&&FUITE&&FUITE(e))return;surAppui()});for(const k of['pointerup','pointercancel','pointerleave'])B.addEventListener(k,()=>{if(B.dataset.etat!=='0')remonte()});
/* au clavier, ou depuis la télécommande (miroir.js) : un appui bref */
B.addEventListener('click',e=>{if(e.detail===0){surAppui();setTimeout(remonte,160)}});let FUITE=null;
mur.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- le 31 décembre : il se tient tranquille de 23 h 50 à minuit dix ---------- */
function minuit(){const d=new Date(mt()),h=d.getHours(),m=d.getMinutes();if(d.getMonth()===11&&d.getDate()===31&&h===23&&m>=50)return{avant:Math.ceil((new Date(d.getFullYear()+1,0,1)-d)/1000),an:d.getFullYear()+1};
  if(d.getMonth()===0&&d.getDate()===1&&h===0&&m<10)return{apres:m*60+d.getSeconds(),an:d.getFullYear()};return null}

/* ---------- le repos ---------- */
let tRepos=0,tSeul=0,nRepos=0,fete=0;const sac=[];
function repos(){if(!marche||enCours||!$('coulisses').hidden)return;const T=mt(),M=minuit();
  if(M){if(M.avant){if(T<tTexte&&M.avant>60)return;const s=M.avant,t=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(aff.g!==t)dit([t,TEXTES.minuitAvant],{titre:'Minuit dans',dure:.1});return}
    if(fete!==M.an){fete=M.an;dit([TEXTES.annee[0].replace('%a',M.an),TEXTES.annee[1]],{dure:60});if(M.apres<20){const C=DESSINS.confettis(170,L,H);peint('conf',(c,dt)=>C.peint(c,dt));son('fanfare')}}return}
  if(E.du&&T>tRepos){E.du=0;E.g=T;return void joue('final')}
  if(T<tTexte||T<tRepos)return;nRepos++;
  const m=Math.floor((T-tAppui)/60e3);if(m>=5&&T-tSeul>300e3&&E.n){tSeul=T;const[a,b]=hasard(TEXTES.seul);dit([a.replace('%d',m),b],{dure:9});B.classList.remove('gigote');B.offsetWidth;B.classList.add('gigote');son('hop');return}
  if(nRepos%2){if(!sac.length)sac.push(...TEXTES.repos.slice().sort(()=>Math.random()-.5));dit(sac.pop(),{dure:8});if(Math.random()<.4){B.classList.remove('gigote');B.offsetWidth;B.classList.add('gigote')}}
  else dit('NE PAS APPUYER',{dure:11})}
setInterval(repos,400);

/* ---------- l'accueil, les coulisses ---------- */
function etats(){for(const i of['aEtats','cEtats']){const u=$(i);if(u.closest('[hidden]'))continue;const B_=LIAISON.bilan(),k=JSON.stringify(B_);if(u.dataset.k===k)continue;u.dataset.k=k;u.replaceChildren(...B_.map(([c,t,l])=>{const x=document.createElement('li');x.className=c;const s=document.createElement('span');s.textContent=t;if(l){const a=document.createElement('a');a.href=l[0];a.textContent=l[1];s.append(a)}x.append(s);return x}))}}
setInterval(etats,1000);
for(const e of document.querySelectorAll('[data-regl]')){const k=e.dataset.regl;if(e.type==='checkbox')e.checked=!!G[k];else e.value=String(G[k]);e.addEventListener('change',()=>{G[k]=e.type==='checkbox'?e.checked:+e.value;garde('bt_regl',G);for(const x of document.querySelectorAll('[data-regl="'+k+'"]'))if(x!==e&&x.type==='checkbox')x.checked=e.checked})}
async function plein(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}}
function demarre(){$('accueil').hidden=true;document.documentElement.classList.add('pose');marche=true;tAppui=mt();dit('NE PAS APPUYER',{dure:12});if(PARAM.get('effet')&&EFFETS[PARAM.get('effet')])joue(PARAM.get('effet'))}
$('bAvec').onclick=async()=>{audio();if(!document.fullscreenElement)await plein();G.micro=await SOUFFLE.demande();garde('bt_regl',G);demarre()};
$('bSans').onclick=async()=>{audio();if(!document.fullscreenElement)await plein();G.micro=false;garde('bt_regl',G);demarre()};
/* un appui long sur le compteur ouvre les coulisses */
{const c=$('compteur');let t=0;const fin=()=>clearTimeout(t);c.addEventListener('pointerdown',e=>{e.preventDefault();fin();t=setTimeout(ouvreCoulisses,1100)});for(const k of['pointerup','pointercancel','pointerleave'])c.addEventListener(k,fin);c.addEventListener('click',e=>{if(e.detail===0)ouvreCoulisses()})}
function ouvreCoulisses(){if(!marche)return;if(enCours)arrete();$('coulisses').hidden=false;etats()}
$('bFerme').onclick=()=>{$('coulisses').hidden=true;dit('NE PAS APPUYER')};$('bPlein').onclick=plein;
let sur=-1e5;$('bZero').onclick=()=>{const b=$('bZero');if(performance.now()-sur>4000){sur=performance.now();b.textContent='Sûr ? Appuie encore';setTimeout(()=>{b.textContent='Remettre le compteur à zéro'},4000);return}sur=-1e5;E={...NEUF,h:{}};garde('bt_etat',E);compteur();b.textContent='C’est fait'};
addEventListener('load',()=>{const N={supplie:'Il supplie',gage:'Un gage',fuit:'Il fuit',double:'Il se dédouble',deguise:'Il se déguise',annule:'Les questions',boude:'Il boude',cloche:'La cloche',panne:'La fausse panne',noir:'Le noir total',alarme:'L’alarme générale',bougie:'La bougie',final:'Le grand final'};
  $('essais').replaceChildren(...Object.entries(N).map(([k,n])=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.dataset.e=k;b.onclick=()=>{audio();$('coulisses').hidden=true;joue(k)};return b}))});

const J_={q:1,dit,attend,appui,sonne,peint,son,vibre,bouge,chezLui,enfonce,remonte,noir,eclairs,secoue,range,hasard,lecture,compteur,minuit,etatB,joue,arrete,plein,VITE,B,mur,$,G,
  get L(){return L},get H(){return H},get debout(){return debout},get geo(){return geo},get E(){return E},get nerfs(){return nerfs},get enCours(){return enCours},get aff(){return aff},get marche(){return marche},mt,
  set fuite(f){FUITE=f;if(f)B.dataset.fuite=1;else delete B.dataset.fuite},surAppui,demarre,choisit,garde:()=>garde('bt_etat',E)};
/* la lettre de la police d'abord, pour que l'afficheur se mesure juste */
compteur();place();if(document.fonts)document.fonts.load('700 40px Bt').then(()=>place(),()=>{});LIAISON.ouvre();
addEventListener('load',()=>{if(PARAM.has('essai')||PARAM.has('marche'))demarre();else if(G.micro!==null)$('bAvec').textContent='Raccrocher le bouton'});
return J_})();
window.__bt=J;
