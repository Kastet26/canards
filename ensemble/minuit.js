/* Minuit partout, sur les écrans de la soirée. Le ciel, le compte à rebours, le feu d'artifice et les sons sont dans lib/minuit.js ; ici, on décide
   de l'heure et on fait basculer la maison entière : tous les écrans, les téléphones des invités, le son, la musique et les lampes.
   Ce fichier se greffe sur ensemble.js (ENSEMBLE.greffe) sans rien y changer.

   LE RENDEZ-VOUS
     Une seule heure, t0, que tous les écrans se passent (le réglage le plus récent l'emporte, et il est gardé dans chaque navigateur). Chaque écran
     compte de son côté sur l'heure exacte (MINUIT.heure) : rien ne dépend d'un message qui arriverait en retard, et un écran rallumé en route
     retombe au bon endroit. Le 31 décembre, passé midi, le rendez-vous de minuit se prend tout seul ; l'hôte peut le refuser sur sa télécommande.
     La répétition générale est un rendez-vous d'essai : zéro dans une minute et quart, une minute de feu d'artifice.

   QUI FAIT QUOI
     Chaque écran montre le ciel, arrête son jeu à moins une et baisse le juke-box qu'il porte (à moitié pendant la dernière minute, presque rien
     pendant les dix secondes, puis comme avant une fois la fanfare passée). Un seul écran sonne : le mieux placé de ceux dont le son est ouvert
     (le salon d'abord). Un seul écran, le chef (le salon, puis la télé, puis les autres), prévient les téléphones et tient les lampes : bleu nuit
     pendant la dernière minute, un battement d'or par seconde pendant les dix dernières, puis les couleurs du feu d'artifice.

   LES ORDRES (par la liaison de regie.js, donc réservés à qui tient la clé de l'hôte)
     {c:'minuit',p:{t0,non,mot,sous,fin,es},q}   les réglages, toujours entiers : t0 l'heure du rendez-vous (0 : aucun) ; non : le rendez-vous de
                                       minuit que l'hôte a refusé ; mot, sous : son message à la place de « Bonne année » ; fin : la durée du feu
                                       d'artifice (180, 300 ou 600 s) ; es : l'heure du zéro de la répétition (0 : aucune) ; q : l'heure du réglage
     {c:'minuit',f:{id,n,c,k,u,t}}     la fusée que l'hôte tire de sa télécommande
   L'ÉTAT PUBLIÉ EN PLUS
     mi    {t0,non,mot,sous,fin,es,q, n (le rendez-vous suivi, '' sinon), ph (veille, approche, minute, dix, fete), r (secondes avant le zéro),
            h, hq (l'heure exacte de cet écran et sa qualité : un écran qui n'a pas pu la demander au site prend celle d'un autre), ch (c'est le chef)}
   AUX TÉLÉPHONES, toutes les trois secondes, sur …/a/minuit : {j:'minuit/',x:chiffré({n,t0,av,fin,mot,sous,es,tv,h,hq})} ; {n,x:1} pour arrêter.
   DES TÉLÉPHONES, sur …/f/<id> : {x:chiffré({id,n,c,k,u,t})}, la fusée d'un invité (lib/minuit.js). Coffre « minuit » (lib/applis.js).

   POUR LE PILOTE AUTOMATIQUE (pilote.js) : MINUIT_E.rendezVous(t0) prend le rendez-vous, MINUIT_E.attendu(t0) dit s'il tient toujours. */
(()=>{
const E=window.ENSEMBLE,M=window.MINUIT,X=window.__ensemble;if(!E||!M||!X||!window.REGIE||!window.APPLIS)return;
const RANG={salon:0,tele:1,tout:2,sol:3},H12=12*3600e3,DUREES=[180,300,600];
const lis=k=>{try{const o=JSON.parse(localStorage.getItem(k));return o&&typeof o==='object'?o:{}}catch(e){return{}}},garde=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const txt=(s,n)=>String(s==null?'':s).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n),heureDe=v=>Math.max(0,Math.round(+v)||0);
const propre=o=>({t0:heureDe(o.t0),non:heureDe(o.non),mot:txt(o.mot,34),sous:txt(o.sous,44),fin:DUREES.includes(+o.fin)?+o.fin:300,es:heureDe(o.es),q:+o.q||0});
const lum=f=>{try{if(window.LUM)f(window.LUM)}catch(e){}};

let regl=propre(lis('ens_minuit')),vol=null,volK=1,lumMis='',coupe={n:'',t:0},tente=false;const vues=new Map(),recus=new Set();
const vifs=()=>E.autres.filter(e=>e.r&&Date.now()-e.vu<9e3);
/* le chef et l'écran qui sonne se choisissent parmi les écrans qui connaissent Minuit partout (leur état porte mi) */
const premier=L=>L.sort((a,b)=>(RANG[a.r]??9)-(RANG[b.r]??9)||(a.id<b.id?-1:1))[0],sonIci=()=>!!(E.ac&&E.ac.state==='running'),
  tous=()=>[{id:E.sid,r:E.role,son:sonIci()?1:0},...vifs().filter(e=>e.mi)],chef=()=>!!E.role&&premier(tous()).id===E.sid,
  sonneur=()=>{if(!E.role||!sonIci())return false;return premier(tous().filter(e=>e.son)).id===E.sid};

/* ---------- le rendez-vous du moment ---------- */
/* des réglages au plan à suivre : lib/minuit.js, que la télécommande lit aussi */
const voulu=T=>M.voulu(regl,T),reveillon=M.reveillon;
function pose(o){const avant=voulu(M.heure());regl=propre(o);garde('ens_minuit',regl);const P=voulu(M.heure());
  /* le rendez-vous qu'on suivait n'est plus voulu : on le dit aux téléphones */
  if(avant&&(!P||P.n!==avant.n))coupe={n:avant.n,t:Date.now()};tique();E.publie()}

/* ---------- le volume du juke-box de cet écran ---------- */
const volDe=(ph,r)=>ph==='minute'?.45:ph==='dix'||(ph==='fete'&&r>-9)?.12:ph==='fete'&&r>-13?.5:1;
function volume(k){const m=E.musique(),lu=!!m&&m.vo>=0,T=Date.now();
  /* quelqu'un a touché au volume : la valeur lue n'est plus la nôtre. Mais pendant quelques secondes après un ordre, le juke-box peut encore
     montrer l'ancienne (il relit Spotify, qui répond avec retard) : on attend que cela se pose avant de conclure. */
  const frais=!!vol&&T-vol.to<7000,autre=lu&&!!vol&&Math.abs(m.vo-vol.mis)>3;
  if(k>=1){if(!vol){volK=1;return}
    /* le juke-box est en pause (un jeu vient de finir, une chanson change) : on attend qu'il reparte pour lui rendre son volume */
    if(!lu){if(T-vol.t<900e3)return}
    else if(autre&&frais)return;
    /* et on ne le rend que si personne n'y a touché entre-temps */
    else if(!autre)E.musOrdre({k:'vol',v:vol.avant});
    vol=null;volK=1;try{sessionStorage.removeItem('mi_vol')}catch(e){}return}
  if(!lu)return;
  if(autre){if(!frais){volK=k;return}
    /* l'ordre s'est peut-être perdu : on le redit une fois, trois secondes après */
    if(T-vol.to>3000&&!vol.redit){vol.redit=1;E.musOrdre({k:'vol',v:vol.mis})}return}
  if(k===volK)return;if(!vol)vol={avant:m.vo,mis:m.vo,t:0,to:0};
  volK=k;const v=Math.round(Math.max(3,vol.avant*k));vol.t=T;if(v===m.vo)return;vol.mis=v;vol.to=T;vol.redit=0;try{sessionStorage.setItem('mi_vol',JSON.stringify(vol))}catch(e){}E.musOrdre({k:'vol',v})}
/* la page a été rechargée en plein compte à rebours : le volume retrouve sa place */
try{const o=JSON.parse(sessionStorage.getItem('mi_vol'));if(o&&o.avant>=0){let n=0;const t=setInterval(()=>{if(++n>20)return clearInterval(t);const m=E.musique();if(!m||!(m.vo>=0))return;clearInterval(t);
  const c=M.cours;if(c&&volDe(c.ph,c.r)<1){vol={...o,t:Date.now()};volK=-1}else{sessionStorage.removeItem('mi_vol');if(Math.abs(m.vo-o.mis)<=3)E.musOrdre({k:'vol',v:o.avant})}},1500)}}catch(e){}

/* ---------- les lampes : le chef seul, d'après le moment ---------- */
const NUIT={c:['#1b2a6b','#2a1c5e','#ffb347'],l:.3,m:'respire',p:6,amp:.25,n:'Minuit approche'};
function lampes(c){const veut=!c||!chef()?'':c.ph==='minute'||c.ph==='dix'?'nuit':c.ph==='fete'?(c.r>-78||c.es?'artifice':'champagne'):'';if(veut===lumMis)return;const avant=lumMis;lumMis=veut;
  lum(L=>{if(!veut)L.auto();else{if(veut==='artifice'&&avant==='nuit')L.signe('minuit');L.ambiance(veut==='nuit'?NUIT:veut,3)}})}

/* ---------- ce que le ciel nous dit ---------- */
function surPhase(ph){if(ph==='minute'||ph==='dix'||ph==='fete'){
    /* moins une : le jeu de cet écran s'arrête, l'alerte en cours aussi */
    if(E.jeu)try{X.finJeu()}catch(e){}try{if(window.ALERTES&&ALERTES.cours&&window.__alertes)__alertes.coupe()}catch(e){}}
  suis();E.publie();setTimeout(E.publie,400)}
/* les dix dernières secondes : un battement d'or par seconde sur les lampes */
/* comptés par une minuterie à part : le dessin peut sauter une seconde sur un écran lent, les lampes non */
let battu=0;function surSeconde(){}
setInterval(()=>{const c=M.cours;if(!c||!(c.r>0&&c.r<=10)||!chef())return;const n=Math.ceil(c.r);if(n>=1&&n<=10&&n!==battu){battu=n;lum(L=>L.signe([{c:'#ffb030',l:1,f:.25,d:.4}]))}},100);
function surFin(){suis();E.publie()}
function suis(){const c=M.cours;volume(c?volDe(c.ph,c.r):1);lampes(c)}

/* ---------- l'horloge de cet écran : deux fois par seconde ---------- */
function tique(){const T=M.heure();
  /* le 31 décembre, le rendez-vous de minuit se prend tout seul */
  const nv=reveillon(T);if(nv&&regl.non!==nv&&regl.t0!==nv&&!(regl.t0>T)&&T<nv-20e3&&E.role){regl={...regl,t0:nv,q:Math.max(regl.q+1,nv-H12)};garde('ens_minuit',regl);E.publie()}
  const P=E.pret&&E.role?voulu(T):null,mode=E.role==='sol'?'sol':'mur';let c=M.cours;
  if(!P){if(c)M.plan(null);return suis()}
  /* le portable a changé de place (télé ou image au sol) : le ciel se refait pour lui */
  if(c&&c.n===P.n&&c.mode!==mode)M.plan(null);
  M.plan(P,{mode,plein:()=>!E.jeu&&!X.zones.length&&!X.applis.length,ac:()=>sonneur()?E.ac:null,surPhase,surSeconde,surFin});c=M.cours;
  /* un écran dont le son n'a jamais été ouvert tente sa chance une fois (certains navigateurs le laissent passer) ; sinon son bouton revient */
  if(c&&c.ph!=='veille'&&!tente&&!E.ac&&E.role!=='sol'){tente=true;try{E.audio()}catch(e){}setTimeout(()=>{const b=document.getElementById('bSon');if(b&&!sonIci())b.hidden=false},800)}
  suis()}
setInterval(tique,500);
/* l'heure exacte est demandée dès l'arrivée de l'écran, au calme, puis lib/minuit.js la redemande de loin en loin tant qu'un rendez-vous approche */
setTimeout(()=>M.synchro(),1500);

/* ---------- les téléphones des invités ---------- */
async function annonce(){const R=E.R;if(!R||!chef())return;const T=M.heure(),P=E.pret?voulu(T):null;let o=null;
  if(P&&T>P.t0-(P.av+40)*1000)o={...P,h:0,hq:M.horloge.q};else if(coupe.n&&Date.now()-coupe.t<8000)o={n:coupe.n,x:1};if(!o)return;
  try{const C=await APPLIS.coffre('minuit');if(!C)return;if(!o.x)o.h=Math.round(M.heure());R.dit(E.SUJ+'/a/minuit',{j:'minuit/',x:await C.ecrit(o)})}catch(e){}}
setInterval(annonce,3000);
/* la fusée d'un invité : une par seconde et par téléphone au plus, et une seule fois même si elle arrive par deux relais */
function fuseeDe(o,id){if(!o||typeof o!=='object'||String(o.id)!==id||!/^[a-z0-9]{4,16}$/i.test(id))return;const T=Date.now(),v=vues.get(id);if(v&&(v.k===o.k||T-v.t<900))return;
  vues.set(id,{k:o.k,t:T});if(vues.size>80)vues.delete(vues.keys().next().value);M.fusee({id,n:txt(o.n,12),c:o.c|0,k:o.k|0,u:+o.u,t:+o.t})}

E.greffe({
  etat(){const c=M.cours,h=M.horloge;return{mi:{...regl,n:c?c.n:'',ph:c?c.ph:'',r:c?Math.round(c.r):0,h:Math.round(M.heure()),hq:h.q,ch:chef()?1:0}}},
  ordre(o){if(o.c!=='minuit')return;if(o.f)return fuseeDe(o.f,String(o.f.id||''));if(o.p&&typeof o.p==='object'&&(+o.q||0)>=regl.q)pose({...o.p,q:+o.q||Date.now()})},
  surEtat(o){const m=o.mi;if(!m||typeof m!=='object')return;
    /* un écran resté éteint pendant un réglage le reprend des autres */
    if((+m.q||0)>regl.q)pose(m);
    /* l'heure exacte d'un écran qui l'a eue du site, à défaut celle du chef */
    if(+m.h>0&&((m.hq|0)>=2||m.ch))M.pair(+m.h,m.hq|0)},
  autre({t,m}){const p=E.SUJ+'/f/';if(!t.startsWith(p)||!m||typeof m.x!=='string'||m.x.length>600||!M.cours||M.cours.ph!=='fete'||recus.has(m.x))return;const id=t.slice(p.length);
    /* le même message arrive parfois deux fois (deux relais, deux abonnements) */
    recus.add(m.x);if(recus.size>60)recus.delete(recus.values().next().value);
    APPLIS.coffre('minuit').then(C=>C&&C.lit(m.x)).then(o=>fuseeDe(o,id)).catch(()=>{})}});

window.MINUIT_E={
  /* le pilote automatique prend le rendez-vous de minuit ; refusé si l'hôte l'a décliné ou en a choisi un autre */
  rendezVous(t0){t0=heureDe(t0);const T=M.heure();if(!t0||regl.non===t0||T>t0)return false;if(regl.t0===t0)return true;if(regl.t0>T)return false;pose({...regl,t0,q:Date.now()});return true},
  attendu(t0){return regl.t0===heureDe(t0)&&M.heure()<regl.t0+regl.fin*1000},
  /* pour les bancs */
  get regl(){return regl},get chef(){return chef()},get sonneur(){return sonneur()},get vol(){return vol},voulu:()=>voulu(M.heure()),pose,tique};
tique();
})();
