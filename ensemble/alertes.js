/* Les alertes surprises, sur les écrans de la soirée. Le catalogue, l'affichage et les sons sont dans lib/alertes.js (c'est là qu'on ajoute une alerte) ;
   ici, on décide quand une alerte part et on la fait partir partout à la fois : sur tous les écrans, sur les téléphones des invités, avec le son,
   la musique et les lumières. Ce fichier se greffe sur ensemble.js (ENSEMBLE.greffe) sans rien y changer.

   QUI FAIT QUOI
     L'écran qui reçoit « Alerte ! » de la télécommande tire l'alerte et ses paramètres, la donne aux autres écrans et la mène : c'est lui qui l'annonce
     aux téléphones. Chaque écran la montre de son côté, à partir de la même heure de départ ; un écran arrivé en retard la rattrape dans l'état des autres.
     Le son, le volume du juke-box, les lumières et les alertes au hasard sont l'affaire d'un seul écran, le chef : le salon d'abord, puis la télé,
     puis les autres (deux sirènes décalées, ou un volume baissé deux fois, feraient plus de mal que de bien).

   LES ORDRES (par la liaison de regie.js, donc réservés à qui tient la clé de l'hôte)
     {c:'alerte',i:'lave'}             de la télécommande à un écran : lance cette alerte (i absent ou inconnu : au hasard)
     {c:'alerte',i,k,p,v}              d'un écran aux autres : l'alerte k est partie avec les paramètres p ; v monte quand p change (l'hôte abrège)
     {c:'alerte',x:1,k}                arrête l'alerte k tout de suite        {c:'alerte',x:2}   la sirène de fin maintenant (alerte chuchotement)
     (k et non n : regie.js range dans n le numéro de chaque ordre)
     {c:'alertes',auto,ecart,sans,zik,q}   les réglages : alertes au hasard, toutes les « ecart » minutes environ, sans celles de la liste « sans » ;
                                       zik : la musique de danse de l'alerte quand rien ne joue ; q : l'heure du réglage (le plus récent l'emporte)
   L'ÉTAT PUBLIÉ EN PLUS
     al    l'alerte en cours {i,n,d (millisecondes passées),p,v,g (l'étape),r (secondes restantes),ab (on peut l'abréger),m (cet écran la mène)}, ou 0
     ax    l'alerte qu'on vient d'arrêter, pendant vingt secondes         alr   les réglages
   AUX TÉLÉPHONES, toutes les trois secondes, sur …/a/alerte : {j:'alerte/',x:chiffré({i,n,d,p,q})} ; {n,x:1,q} pour l'arrêter (lib/applis.js, lib/alertes.js). */
(()=>{
const E=window.ENSEMBLE,A=window.ALERTES;if(!E||!A||!window.REGIE||!window.APPLIS)return;
const T=()=>Date.now(),RANG={salon:0,tele:1,tout:2,sol:3},ECARTS=[15,30,45,60],H8=8*3600e3;
const lis=k=>{try{const o=JSON.parse(localStorage.getItem(k));return o&&typeof o==='object'?o:{}}catch(e){return{}}},garde=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const propre=o=>({auto:o.auto?1:0,ecart:ECARTS.includes(+o.ecart)?+o.ecart:30,sans:(Array.isArray(o.sans)?o.sans:[]).filter(i=>typeof i==='string'&&A.LISTE[i]).slice(0,30),zik:o.zik===0?0:1,depuis:+o.depuis||0,q:+o.q||0});
const lum=f=>{try{if(window.LUM)f(window.LUM)}catch(e){}};
/* sous le bandeau « J'ai soif ! » et le QR code quand l'alerte n'est plus qu'un bandeau */
{const s=document.createElement('style');s.textContent='#alerte[data-g=veille]{z-index:19}';document.head.append(s)}

let regl=propre(lis('ens_alertes')),cours=null,coupee={n:'',t:0},derniere={i:'',t:0},prochaine=0,lancement=0,mienne='',vol=null;
const vifs=()=>E.autres.filter(e=>e.r&&T()-e.vu<9e3);
/* le chef se choisit parmi les écrans qui connaissent les alertes (leur état porte alr) : un écran resté sur une ancienne version du site ne sonnerait pas */
const chef=()=>{if(!E.role)return false;const r=RANG[E.role]??9;return!vifs().some(e=>{if(!e.alr)return false;const q=RANG[e.r]??9;return q<r||(q===r&&e.id<E.sid)})};
/* de la musique quelque part ? (le juke-box d'un écran de la soirée) */
const joue=()=>{const m=E.musique();return!!(m&&m.s)||vifs().some(e=>e.mus&&e.mus.s)};
/* un moment à ne pas couper : un jeu, la cérémonie des Oscars, le QR code affiché, une annonce ou un vote du pilote automatique (pilote.js),
   l'approche de minuit et son feu d'artifice (minuit.js) */
const pilote=()=>{try{const P=window.PILOTE;return!!P&&(!!P.voteEnCours||!!(P.vues&&P.vues.some(v=>Date.now()<(+v.fin||0)+30e3)))}catch(e){return false}};
const occupe=()=>!!E.jeu||(E.role==='tele'&&E.vue==='oscars/')||E.qr||pilote()||!!(window.MINUIT&&MINUIT.occupe)||vifs().some(e=>(e.v&&((e.v.j&&!e.v.deco)||(e.r==='tele'&&e.v.d==='oscars/')))||e.qr>0||(e.pj&&/^(ouvre|fiche|hall|jeu)$/.test(e.pj.ph)));

/* ---------- le volume du juke-box : plus fort pour danser, tout bas pour chuchoter, puis comme avant ---------- */
function volume(D){if(!D.vol||!cours)return;const m=E.musique();if(!m||!(m.vo>=0))return;const v=Math.round(Math.max(D.vol<1?4:0,Math.min(100,m.vo*D.vol)));if(v===m.vo)return;
  vol={avant:m.vo,mis:v};try{sessionStorage.setItem('al_vol',JSON.stringify(vol))}catch(e){}E.musOrdre({k:'vol',v})}
/* on ne remet l'ancien volume que si personne n'y a touché entre-temps */
function rendVolume(){if(!vol)return;const o=vol,m=E.musique();vol=null;try{sessionStorage.removeItem('al_vol')}catch(e){}if(m&&m.vo>=0&&Math.abs(m.vo-o.mis)<=3)E.musOrdre({k:'vol',v:o.avant})}
/* la page a été rechargée en pleine alerte : le volume retrouve sa place */
try{const o=JSON.parse(sessionStorage.getItem('al_vol'));if(o&&o.avant>=0){let n=0;const t=setInterval(()=>{if(A.cours||++n>20)return clearInterval(t);const m=E.musique();if(m&&m.vo>=0){clearInterval(t);vol=o;rendVolume()}},1500)}}catch(e){}

/* ---------- une alerte, sur cet écran ---------- */
function demarre(o,moi){if(!E.pret||!E.role||!A.LISTE[o.i]||!o.n)return;const c=A.cours,v=o.v|0,p=o.p&&typeof o.p==='object'?o.p:{};
  if(c){if(cours&&c.n===o.n&&v>cours.v){cours.v=v;A.regle(o.n,p);E.publie()}return}
  if(coupee.n===o.n)return;const D=A.LISTE[o.i],sonne=chef();
  /* l'alerte que cet écran a lancée lui revient parfois d'abord par un autre écran : il la mène quand même */
  cours={i:o.i,n:o.n,v,moi:!!moi||o.n===mienne,sonne};
  if(!A.montre(o.i,o.n,p,{mode:E.role==='sol'?'sol':'mur',depuis:Math.max(0,+o.d||0),ac:sonne?E.audio():null,zik:()=>!!(regl.zik&&D.zik)&&!E.jeu&&!joue(),surZik:b=>lum(L=>L.tempo(b)),surEtape:etape,surFin:fin})){cours=null;return}
  derniere={i:o.i,t:T()};if(sonne){lum(L=>{if(!D.calme)L.signe('alerte');if(D.lum)L.ambiance(D.lum,3)});volume(D)}
  E.publie();if(cours.moi)annonce()}
/* la dernière étape (le gage) : la musique et les lampes reviennent déjà */
function etape(e,i,derniereEtape){if(derniereEtape&&cours&&cours.sonne){rendVolume();lum(L=>{L.tempo(0);L.auto()})}E.publie()}
function fin(){const c=cours;cours=null;if(c&&c.sonne){rendVolume();lum(L=>{L.tempo(0);L.auto()})}E.publie()}
function lance(i){if(!E.pret||!E.role||A.cours||T()-lancement<1500)return false;const L=Object.keys(A.LISTE);
  /* au hasard : parmi celles que l'hôte a gardées, et jamais deux fois la même de suite */
  if(!A.LISTE[i]){let P=L.filter(k=>!regl.sans.includes(k));if(!P.length)P=L;if(P.length>1)P=P.filter(k=>k!==derniere.i);i=P[Math.random()*P.length|0]}
  const o={i,n:REGIE.hasard(8),p:A.tire(i),v:0};lancement=T();mienne=o.n;
  if(E.R)for(const e of vifs())E.R.ordre({a:e.id,j:e.jt,c:'alerte',i,k:o.n,p:o.p,v:0});
  /* le temps que l'ordre arrive aux autres écrans : tout le monde part à peu près ensemble */
  setTimeout(()=>demarre({...o,d:0},true),250);return true}
function coupe(n){const c=A.cours;if(!c||(n&&c.n!==n))return;const dit=(cours&&cours.moi)||chef(),x={n:c.n,x:1,q:T()};coupee={n:c.n,t:T()};A.coupe(c.n);
  if(dit){annonce(x);setTimeout(()=>annonce(x),1500)}E.publie()}
/* la sirène de fin tout de suite : l'étape qui pouvait durer s'arrête là, et les autres écrans suivent */
function abrege(){const c=A.cours;if(!c||!cours)return;const p=A.abrege(c.n);if(!p)return;cours.v++;
  if(E.R)for(const e of vifs())E.R.ordre({a:e.id,j:e.jt,c:'alerte',i:c.id,k:c.n,p,v:cours.v});E.publie();annonce()}

/* ---------- les téléphones des invités ---------- */
async function annonce(x){const R=E.R;if(!R)return;let o=x;if(!o){const c=A.cours;if(!c||!cours||!cours.moi)return;o={i:c.id,n:c.n,d:Math.round(c.t*1000),p:c.p,q:T()}}
  try{const C=await APPLIS.coffre('alerte');if(C)R.dit(E.SUJ+'/a/alerte',{j:'alerte/',x:await C.ecrit(o)})}catch(e){}}
setInterval(()=>annonce(),3000);

/* ---------- les alertes au hasard pendant la soirée : le chef seul les lance, jamais pendant un jeu, et elles s'éteignent d'elles-mêmes au bout de huit heures ---------- */
setInterval(()=>{if(!regl.auto||!E.pret||!chef()){prochaine=0;return}
  if(T()-regl.depuis>H8){regl.auto=0;garde('ens_alertes',regl);return E.publie()}
  if(!prochaine){prochaine=T()+regl.ecart*60e3*(.6+.8*Math.random());return}
  if(T()<prochaine)return;
  if(A.cours||occupe()||T()-derniere.t<240e3){prochaine=T()+(60+60*Math.random())*1e3;return}
  prochaine=0;lance('')},5000);

E.greffe({
  etat(){const c=A.cours;return{al:c&&cours?{i:c.id,n:c.n,d:Math.round(c.t*1000),p:c.p,v:cours.v,g:c.g,r:Math.ceil(c.reste),ab:c.abrege?1:0,m:cours.moi?1:0}:0,ax:T()-coupee.t<20e3?coupee.n:'',
    alr:{auto:regl.auto,ecart:regl.ecart,sans:regl.sans,zik:regl.zik,depuis:regl.depuis,q:regl.q}}},
  ordre(o){if(o.c==='alerte'){if(o.x===1)coupe(String(o.k||''));else if(o.x===2)abrege();else if(o.k)demarre({i:String(o.i),n:String(o.k).slice(0,20),p:o.p,v:o.v,d:o.d});else lance(String(o.i||''))}
    else if(o.c==='alertes'){regl=propre({...o,depuis:o.auto?(regl.auto&&regl.depuis?regl.depuis:T()):0});garde('ens_alertes',regl);prochaine=0;E.publie()}},
  surEtat(o){const r=o.alr,a=o.al;
    /* un écran resté éteint pendant un réglage le reprend des autres */
    if(r&&typeof r==='object'&&(+r.q||0)>regl.q){regl=propre(r);garde('ens_alertes',regl);prochaine=0}
    if(typeof o.ax==='string'&&o.ax&&A.cours&&A.cours.n===o.ax)coupe(o.ax);
    /* une alerte en cours ailleurs et pas ici : on la rattrape ; ici mais en retard sur l'autre écran : on le rejoint */
    if(a&&typeof a==='object'&&typeof a.n==='string'){demarre({i:String(a.i),n:a.n.slice(0,20),p:a.p,v:a.v,d:(+a.d||0)+150});if(A.cours&&A.cours.n===a.n&&A.cale(a.n,(+a.d||0)+150))E.publie()}}});
/* pour les bancs */
window.__alertes={get regl(){return regl},get cours(){return cours},get prochaine(){return prochaine},set prochaine(v){prochaine=v},set derniere(t){derniere.t=t},chef,lance,coupe,occupe,joue};
})();
