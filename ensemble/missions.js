/* La maison réagit aux missions secrètes (missions/) : quand le mur annonce une réussite, les lampes le saluent et l'annonce descend en haut des
   autres écrans de la soirée, sur un petit tableau à volets. Greffé sur ensemble.js (ENSEMBLE.greffe) sans rien y changer.

   DU MUR DES MISSIONS (missions/ecran.js, dans un cadre ou tout seul), sur …/f/mission : {mi:1,x:chiffré({k,ty,tb,lu,ec,e})}, coffre « maison »
     k  le numéro de l'annonce (elle arrive par plusieurs relais : une seule compte)       ty  ok, contact, grille, niveau, op, signal, fin
     tb les lignes du tableau [[texte, encre]…]     lu  les étapes du signe pour les lampes     ec  1 : à montrer sur les autres écrans     e  les étoiles gagnées
   AU MUR DES MISSIONS, toutes les cinq secondes et quand cela change, sur …/a/maison : {j:'maison/',x:chiffré({jeu,lu})}
     jeu  un jeu occupe un écran (pas d'opération générale automatique)       lu  un écran de la soirée se charge des lampes
   L'ÉTAT PUBLIÉ EN PLUS    mr : cet écran connaît tout ceci      ml : il est relié aux lampes, et visible

   LES LAMPES. Un seul écran leur parle. Jamais pendant un jeu : là, une couleur a un sens. LA BANDE, sans bruit, ne paraît ni pendant un jeu, une
   alerte, minuit, les Oscars, le QR code ou un vote, ni sur un écran qui montre déjà les missions. Ce qui arrive pendant un jeu est résumé après lui. */
(()=>{
const E=window.ENSEMBLE;if(!E||typeof creeTableau==='undefined'||!window.APPLIS)return;
const T=()=>Date.now(),RANG={salon:0,tele:1,tout:2,sol:3},DUREE={ok:10,contact:11,grille:12,niveau:12,op:11,signal:11,fin:12,resume:10},COLS=22,vus=[],file=[];
let cours=null,manques={n:0,e:0},finJeu=0,police=null;
const s=document.createElement('style');s.textContent=`@font-face{font-family:Volet;font-weight:600;src:url(../missions/polices/volet.woff2) format("woff2")}
.bmi{position:fixed;left:50%;top:0;z-index:17;pointer-events:none;padding:2.2vmin 1.2vmin 1.2vmin;border-radius:0 0 1.6vmin 1.6vmin;background:linear-gradient(#0b0d11,#1b1f26);box-shadow:inset 0 0 0 .22vmin #05060a,inset 0 -.15vmin 0 .22vmin #ffffff1f,0 2vmin 5vmin #000b;transform:translate(-50%,-112%);transition:transform .7s cubic-bezier(.25,.9,.3,1)}
.bmi.la{transform:translate(-50%,0)}.bmi.dos{top:auto;bottom:0;transform:translate(-50%,112%) rotate(180deg)}.bmi.dos.la{transform:translate(-50%,0) rotate(180deg)}
.bmi canvas{display:block}@media (prefers-reduced-motion:reduce){.bmi{transition:none}}`;document.head.append(s);
const vifs=()=>E.autres.filter(e=>T()-e.vu<9e3),deco=()=>{try{return!!(window.__ensemble&&__ensemble.etat().v.deco)}catch(e){return false}},
  jeuIci=()=>E.jeu&&!deco(),jeuMaison=()=>jeuIci()||vifs().some(e=>e.v&&e.v.j&&!e.v.deco),
  lampes=()=>!!(window.LUM&&LUM.vivant&&document.visibilityState==='visible'),
  /* de deux écrans qui savent faire, le mieux placé */
  premier=(r,id,L)=>!L.some(e=>{const a=RANG[e.r]??9,b=RANG[r]??9;return a<b||a===b&&e.id<id}),
  pilote=()=>{try{const P=window.PILOTE,p=P&&P.etat().pj;return!!P&&(!!P.voteEnCours||!!(p&&/^(ouvre|fiche|hall|jeu|fin)$/.test(p.ph)))}catch(e){return false}},
  grand=()=>!!(window.ALERTES&&ALERTES.cours)||!!(window.MINUIT&&MINUIT.occupe)||!!(window.__boutonE&&__boutonE.cours),
  occupe=()=>grand()||E.qr||pilote()||E.jeu||(E.role==='tele'&&E.vue==='oscars/'),
  /* le mur des missions est déjà devant, ou dans sa zone au salon */
  dejaLa=()=>E.vue==='missions/'||(!E.vue&&!!(window.__ensemble&&__ensemble.zones&&__ensemble.zones.includes('missions/')));

/* ---------- la bande ---------- */
function toile(L,dos){const el=document.createElement('div'),cv=document.createElement('canvas'),B=creeTableau(COLS,L.length);el.className='bmi'+(dos?' dos':'');el.setAttribute('role','status');el.setAttribute('aria-label',L.map(l=>l[0].trim()).join(' '));el.append(cv);document.body.append(el);
  const large=innerWidth/innerHeight>1.2,l=Math.min(innerWidth*(large?E.role==="sol"?.56:.46:.9),innerHeight*(L.length>4?.34:.3)/B.ratio);B.pose(cv);B.taille(l);return{el,B}}
async function montre(a){if(cours)return;const c=cours={k:a.k,ty:a.ty,L:a.tb,R:[],t:0};police=police||document.fonts.load('600 40px Volet').catch(()=>{});await Promise.race([police,new Promise(f=>setTimeout(f,1500))]);if(cours!==c)return;
  if(occupe()||dejaLa()){cours=null;return}
  c.R=[toile(a.tb),...(E.role==='sol'?[toile(a.tb,true)]:[])];c.R[0].el.offsetWidth;for(const r of c.R)r.el.classList.add('la');setTimeout(()=>{if(cours===c)for(const r of c.R)r.B.montre(a.tb)},450);c.t=setTimeout(()=>ferme(c),(DUREE[a.ty]||10)*1000)}
function ferme(c=cours){if(!c||cours!==c)return;clearTimeout(c.t);for(const r of c.R){r.el.classList.remove('la');setTimeout(()=>{r.B.vue(false);r.el.remove()},900)}setTimeout(()=>{if(cours===c)cours=null},900)}
const centre=t=>' '.repeat(Math.max(0,(COLS-[...t].length)>>1))+t;
function resume(){const{n,e}=manques;manques={n:0,e:0};if(!n)return;
  montre({k:'r'+T(),ty:'resume',tb:[[centre('PENDANT LE JEU'),'j'],[centre(n>1?n+' MISSIONS RÉUSSIES':'1 MISSION RÉUSSIE'),'c'],...(e?[[centre('+'+e+" ★ POUR L'AGENCE"),'j']]:[])]})}

/* ---------- une annonce arrive ---------- */
const lignes=tb=>Array.isArray(tb)?tb.filter(l=>Array.isArray(l)&&typeof l[0]==='string'&&typeof l[1]==='string'&&l[0].trim()).slice(0,5).map(l=>[l[0].slice(0,COLS),/^[cjgr ]{1,22}$/.test(l[1])?l[1]:'c']):[];
async function recu({t,m}){if(t!==E.SUJ+'/f/mission'||!m||m.mi!==1||typeof m.x!=='string'||m.x.length>4000||!E.pret)return;const C=await APPLIS.coffre('maison'),o=C&&await C.lit(m.x);if(!o||typeof o.k!=='string'||vus.includes(o.k))return;vus.push(o.k);if(vus.length>60)vus.shift();
  if(Array.isArray(o.lu)&&lampes()&&!jeuMaison()&&!grand()&&premier(E.role,E.sid,vifs().filter(e=>e.ml)))try{LUM.signe(o.lu.slice(0,10))}catch(e){}
  if(!o.ec||!E.role)return;const tb=lignes(o.tb);if(!tb.length||dejaLa()&&!E.jeu)return;
  if(jeuIci()){if(o.ty==='ok'||o.ty==='contact'){manques.n+=1;manques.e+=Math.max(0,Math.min(9,+o.e||0))}return}
  /* un signal ne se dit pas en retard : il passe devant ce qui attend */
  if(o.ty==='signal'||o.ty==='op'){file.length=0;if(cours&&cours.R.length)ferme()}file.push({k:o.k,ty:String(o.ty),tb,t:T()});if(file.length>3)file.shift()}
setInterval(()=>{if(jeuIci())finJeu=T();if(cours){if(cours.R.length&&(occupe()||dejaLa()))ferme();return}
  if(occupe()||document.hidden||document.getElementById('soif')?.classList.contains('la'))return;
  if(file.length){const a=file.shift();if(T()-a.t<(a.ty==='signal'?6e3:45e3)&&!dejaLa())montre(a);return}
  if(manques.n&&T()-finJeu>4000)dejaLa()?manques={n:0,e:0}:resume()},400);

/* ---------- ce que la maison dit au mur ---------- */
let derD='',tD=0;
async function dit(){const R=E.R;if(!R||!E.pret||!premier(E.role,E.sid,vifs().filter(e=>e.mr)))return;const d={jeu:jeuMaison()?1:0,lu:lampes()||vifs().some(e=>e.ml)?1:0},k=JSON.stringify(d);if(k===derD&&T()-tD<4800)return;derD=k;tD=T();
  try{const C=await APPLIS.coffre('maison');if(C)R.dit(E.SUJ+'/a/maison',{j:'maison/',x:await C.ecrit(d)})}catch(e){}}
setInterval(dit,1000);
E.greffe({etat:()=>({mr:1,ml:lampes()?1:0}),autre:recu});
window.__missionsE={get cours(){return cours&&{k:cours.k,ty:cours.ty,L:cours.L.map(l=>l[0].trim()),la:cours.R.length}},file,get manques(){return manques},occupe,dejaLa,jeuMaison,lampes,montre,ferme};
})();
