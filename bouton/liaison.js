/* Le bouton interdit : ce qui le relie au reste de la maison, les autres écrans et les lampes. Tout est facultatif : seul sur sa tablette, il marche aussi.

   LES ÉCRANS. S'il partage la soirée des autres écrans (demarrer/ la range dans localStorage geogame_soiree), il écoute leur état et leur donne un ordre par la
   liaison chiffrée de ensemble/regie.js : {c:'bouton', k (numéro), e:'noir'|'alarme'|'final', d (ms), f (clignotement rapide permis), lu (les lampes, voir plus bas), x:1 pour arrêter}.
   C'est ensemble/bouton.js qui le reçoit. Il ne publie pas d'état : il n'est pas un écran de la soirée.
   Un jeu, une alerte, la cérémonie des Oscars ou le compte à rebours de minuit en cours quelque part : occupe() dit vrai, et il garde ses bêtises pour sa tablette.

   LES LAMPES. Il ne demande jamais une ambiance, seulement un « signe » (lib/lumieres.js) : une suite d'étapes que le programme du PC joue seul, puis les lampes
   reviennent d'elles-mêmes, même si la tablette s'éteint au milieu. Si cette tablette n'est pas reliée aux lumières, un écran de la soirée qui l'est (lu dans son état)
   transmet le signe. Un signe dure trente secondes au plus, et le noir quinze.

     LIAISON.ouvre()   LIAISON.ecrans → [{r,…}]   LIAISON.occupe()   LIAISON.lampes → 'ici', 'ecran' ou ''   LIAISON.lance({e,d,lu,seulLampes})   LIAISON.arrete() */
'use strict';
const LIAISON=(()=>{const vus=new Map();let R=null,dernier='',ouverte=false;const NOM={salon:'l’écran du salon',tele:'la télé',sol:'le vidéoprojecteur',tout:'l’écran en plus'};
const lis=()=>{try{const s=JSON.parse(localStorage.getItem('geogame_soiree'));return s&&/^[A-Z]{4}$/.test(s.code||'')&&s.k&&s.g?s:null}catch(e){return null}};
/* ouvert par la télécommande dans un écran de la soirée : cet écran-là est la tablette elle-même */
const hote=()=>{try{return window!==parent&&parent.ENSEMBLE?parent.ENSEMBLE.sid:''}catch(e){return''}};
const vifs=()=>[...vus.values()].filter(e=>Date.now()-e.vu<9500&&e.r&&e.id!==hote()),lum=()=>window.LUM&&LUM.vivant;
async function ouvre(){if(ouverte)return;ouverte=true;const s=lis();if(!s||!window.REGIE||!window.mqtt)return;
  R=await REGIE.canal({code:s.code,k:s.k,g:s.g,surEtat(o){const a=vus.get(o.id);if(a&&!(o.q>a.q))return;if(!a&&vus.size>16)return;vus.set(o.id,{...o,vu:Date.now()})}}).catch(()=>null)}
function occupe(){return vifs().some(e=>(e.v&&((e.v.j&&!e.v.deco)||(e.r==='tele'&&e.v.d==='oscars/')))||e.al||(e.mi&&/^(approche|minute|dix|fete)$/.test(e.mi.ph||'')))}
/* mi.r : les secondes avant le rendez-vous de minuit que suivent les écrans, un autre soir que le 31 */
function lance({e,d=0,lu=null,seulLampes=false}){const G=window.REGL||{},libre=!occupe();if(!libre)return false;const V=vifs();let r=false,relais=null;
  if(lu&&G.lampes){if(lum())r=LUM.signe(lu);else relais=V.find(x=>x.lu)}
  if(!R)return r;dernier=REGIE.hasard(8);for(const x of V){const mien=relais&&x.id===relais.id;if(!mien&&(seulLampes||!G.ecrans||!x.bo))continue;
    R.ordre({a:x.id,j:x.jt,c:'bouton',k:dernier,e:seulLampes||!G.ecrans?'':e,d,f:G.flash?1:0,...(mien?{lu}:{})});if(mien)r=true}return r}
function arrete(){if(!R||!dernier)return;for(const x of vifs())if(x.bo)R.ordre({a:x.id,j:x.jt,c:'bouton',k:dernier,x:1})}
return{ouvre,occupe,lance,arrete,get ecrans(){return vifs()},get lampes(){return lum()?'ici':vifs().some(e=>e.lu)?'ecran':''},get lie(){return!!(R&&R.lie)},
  /* les deux lignes que montrent l'accueil et les coulisses : [genre, texte, lien ou rien] */
  bilan(){const V=vifs(),L=[],l=this.lampes;L.push(l?['ok','Lampes : reliées'+(l==='ici'?'.':', par '+(NOM[(vifs().find(e=>e.lu)||{}).r]||'un écran')+'.')]:
      window.LUM&&LUM.reliee?['moyen','Lampes : cette tablette a la clé, mais le programme du PC fixe ne répond pas.']:['','Lampes : pas encore reliées. ',['../lumieres/','Relier cette tablette aux lampes']]);
    L.push(V.length?['ok','Écrans : il peut s’afficher sur '+V.map(e=>NOM[e.r]||'un écran').join(', ')+'.']:['','Autres écrans : aucun en vue. ',['../demarrer/?change','Relier cette tablette à la maison']]);return L}}})();
