/* Les yeux dans le noir : le pont avec la table du repas (nappe/visite.js). Un œil, la langue ou les petits yeux quittent la hotte et apparaissent entre les assiettes, puis reviennent.
   Les deux pages se parlent sur jeuxausol-hotte-v1/<code>/<clé de l'hôte>/p ; « de » dit qui parle : h la hotte, t la table. C'est le téléphone de l'hôte qui donne cette adresse à la table (lib/paire.js).
   Un voyage : demande → prêt → (la scène se joue ici) → part, répété jusqu'au premier « vu » → la table joue → fini → reçu. Rien n'est garanti par le relais : tout message peut se perdre ou arriver
   trois fois, donc chacun porte le numéro du voyage. Si la table se tait plus de 12 secondes, ce qui était parti rentre tout seul. */
'use strict';
const PONT=(()=>{
const SCENE={oeil:'evasion',langue:'langueT',petits:'petits'},REPLI={oeil:'chute',langue:'lecher',petits:'yeux'},RETOUR={oeil:'revient',petits:'rentrent'};
let envoie=()=>{},marche=()=>true,vu=0,libre=false,dit=0,v=null,nE=0,surEtat=()=>{};
const t=()=>Date.now(),env=m=>envoie({de:'h',...m}),yx=()=>{const Y=VIE.YEUX[VIE.etat.reg.yeux]||VIE.YEUX.dragon,P=VIE.PEAUX[VIE.etat.reg.peau]||VIE.PEAUX.nuit;return{f:Y.f,c1:Y.c1,c2:Y.c2,b:Y.b,p:P.p}};
const vue=()=>t()-vu<13e3,prete=()=>vue()&&libre&&!v&&marche();
function phase(p){v.ph=p;v.t=t();surEtat()}
/* rend faux si la table n'est pas là : à l'appelant de jouer autre chose */
function lance(q){if(!SCENE[q]||!prete())return false;v={id:t().toString(36)+(Math.random()*1296|0).toString(36),q,ph:'demande',t:t(),vu:t()};env({k:'demande',id:v.id,q});surEtat();return true}
function part(){if(!v||v.ph!=='scene')return;v.vu=t();phase('dehors');dit=0;tic()}
function rentre(){if(!v)return;const q=v.q;v=null;if(RETOUR[q])VIE.rentre(q,RETOUR[q]);surEtat()}
function rappelle(){if(!v)return;env({k:'rappel',id:v.id});if(v.ph==='demande'||v.ph==='scene'){v=null;surEtat()}}
function oublie(){if(v){env({k:'rappel',id:v.id});v=null;surEtat()}}
function recoit(m){if(m.de!=='t')return;const av=vue()&&libre;if(m.k==='la'){vu=t();libre=!!m.l;if(av!==(vue()&&libre))surEtat();return}
  /* la table demande : elle est donc là, même si son premier bonjour s'est perdu */if(m.k==='veut'){vu=t();libre=!!m.l;if(typeof m.v==='string')lance(m.v);return}if(m.k==='fini'&&typeof m.id==='string'){env({k:'recu',id:m.id});if(v&&v.id===m.id&&v.ph==='dehors')rentre();return}if(!v||m.id!==v.id)return;
  if(m.k==='pret'&&v.ph==='demande'){phase('scene');VIE.moment(SCENE[v.q])}
  else if(m.k==='vu'){vu=v.vu=t();v.sur=true;const a=Number(m.x),b=Number(m.y);if(isFinite(a)&&isFinite(b))v.p=[Math.max(-1,Math.min(1,a)),Math.max(-1,Math.min(1,b))]}
  else if(m.k==='ev'&&v.ph==='dehors')VIE.ressent(String(m.n))}
/* ce qu'elle mange se voit aussi dans l'œil resté sur la table */
function effet(n){if(v&&v.ph==='dehors')env({k:'effet',id:v.id,n,i:++nE})}
function tic(){const n=t();if(v){const d=n-v.t;
    if(v.ph==='demande'){if(d>1700){const q=v.q;v=null;libre=false;VIE.moment(REPLI[q]);surEtat()}else env({k:'demande',id:v.id,q:v.q})}
    else if(v.ph==='scene'){if(VIE.etat.acte!==SCENE[v.q]&&d>800||d>25e3)oublie()}
    else if(!v.sur)env({k:'part',id:v.id,q:v.q,o:yx(),dans:Math.max(0,.9-d/1000)});
    if(v&&v.ph==='dehors'&&(n-v.vu>12e3||d>200e3)){env({k:'rappel',id:v.id});rentre()}}
  if(n-dit>3800){dit=n;env({k:'la',m:marche(),v:v?v.id:'',o:yx()})}}
setInterval(tic,350);
return{lance,part,recoit,effet,rappelle,oublie,rentre,init(e,m,s){envoie=e;marche=m;surEtat=s},prete,dehors:q=>!!v&&v.ph==='dehors'&&(!q||v.q===q),get voyage(){return v},get etat(){return{sait:vu>0,vue:vue(),libre,q:v?v.q:''}}}})();
