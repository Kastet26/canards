/* La tablette du mur : l'écran de rôle « mur » (index.html?r=mur) fait défiler les surprises, une à la fois, au fil de la soirée.

   CE QU'ON VOIT. La surprise du moment (surprises.js : l'arrivée, le repas, la fête, la fin de nuit). De temps en temps, une autre fait une courte
   apparition. Entre deux surprises, un rideau de velours se ferme, annonce la suivante, et se rouvre quand elle est prête.
   ELLE NE CHANGE JAMAIS sous les doigts de quelqu'un : il faut deux minutes sans que personne la touche, et que la page dise que rien n'est en cours
   (SURPRISE.occupe). Rien ne bouge non plus pendant une alerte, le compte à rebours de minuit ou un jeu lancé sur cette tablette.
   Une seule page vit à la fois : l'ancienne est retirée derrière le rideau avant que la nouvelle se charge (une tablette a peu de mémoire).

   LES ORDRES DE LA TÉLÉCOMMANDE (tablette-tele.js), appliqués tout de suite :  {c:'tablette', q:…}
     suite              la surprise suivante            va, v:'bouton'     celle-ci, pendant un quart d'heure
     garde, v:1|0       ne plus en changer              moment, v:0 à 3    on passe à ce moment de la soirée
     prevu              retour aux heures prévues       heures, v:[…]      les heures de départ, en minutes depuis midi
   L'ÉTAT PUBLIÉ :  tb:{s: la surprise, r: rideau fermé, g: gardée, m: le moment, h: choisi à la main, su:[moment suivant, son heure], d:[celles du site], p: les heures,
                        vi: courte apparition ou choix de la télécommande, o: quelqu'un s'en sert}
   Les réglages restent dans la tablette (localStorage tab_regl). Pour les bancs : window.TABLETTE. */
(()=>{
const E=window.ENSEMBLE,X=window.__ensemble,S=window.SURPRISES;if(!E||!X||!S)return;
const{L,MOMENTS,R}=S,T=()=>Date.now()+decale,MIN=60e3,PARAM=new URLSearchParams(location.search),ESSAI=PARAM.get('relais'),LENT=matchMedia('(prefers-reduced-motion:reduce)').matches;let decale=0;
const lis=()=>{try{return JSON.parse(localStorage.getItem('tab_regl'))||{}}catch(e){return{}}},regl={p:null,main:null,garde:'',...lis()},sauve=()=>{try{localStorage.setItem('tab_regl',JSON.stringify(regl))}catch(e){}};
const attend=ms=>new Promise(f=>setTimeout(f,ms));
let cadre=null,etape='',visite=null,derVisite=0,derInvite='',iMoment=-1,tourI=0,tourT=0,dispo=null,tDispo=0,sig='',boite=null,rid=null,change1=0;

/* ---------- le rideau ---------- */
function monte(){document.body.classList.add('mur');const st=document.createElement('style');st.textContent=`body.mur:not(.touche)~#geogame-barre{display:none!important}
#mur iframe{position:fixed;inset:0;width:100%;height:100%;z-index:2;background:#0b0709}
#rideau{position:fixed;inset:0;z-index:4;overflow:hidden;visibility:hidden;contain:strict}#rideau.la{visibility:visible}
#rideau i{position:absolute;top:-1%;bottom:0;width:51.5%;height:102%;background:url(img/rideau.webp) 0 0/100% 100% no-repeat;will-change:transform;transform:translateX(-24%) scaleX(.17);transition:transform 1.5s cubic-bezier(.5,.02,.3,1)}
#rideau i:nth-child(1){left:-.5%;transform-origin:0 50%}#rideau i:nth-child(2){right:-.5%;transform-origin:100% 50%;transform:translateX(24%) scaleX(-1) translateX(-100%) scaleX(.17)}
#rideau i:nth-child(2){transform-origin:50% 50%;transform:translateX(66%) scaleX(-.17)}#rideau i:nth-child(1){transform-origin:50% 50%;transform:translateX(-66%) scaleX(.17)}
#rideau.ferme i:nth-child(1){transform:none}#rideau.ferme i:nth-child(2){transform:scaleX(-1)}
#rideau::before{content:"";position:absolute;inset:0;background:#060304;opacity:0;transition:opacity 1.1s .25s}#rideau.ferme::before{opacity:1}
#rideau p{position:absolute;left:50%;top:44%;width:92%;margin:0;transform:translate(-50%,-50%);text-align:center;color:#f3d08a;opacity:0;transition:opacity .5s;text-shadow:0 2px 3px #2a0208,0 0 40px #2a0208,0 0 12px #2a0208}
#rideau.dit p{opacity:1}#rideau p span{display:block;font:600 clamp(18px,3.6vmin,46px)/1.2 "Bricolage",sans-serif;opacity:.85}
#rideau p b{display:block;margin-top:.12em;font:800 clamp(34px,9.6vmin,130px)/.98 "Bricolage",sans-serif;font-stretch:78%;text-wrap:balance}
@media (prefers-reduced-motion:reduce){#rideau i{transition:none;transform:none!important;opacity:0;transition:opacity .5s}#rideau i:nth-child(2){transform:scaleX(-1)!important}#rideau.ferme i{opacity:1}}`;document.head.append(st);
  boite=document.createElement('div');boite.id='mur';rid=document.createElement('div');rid.id='rideau';rid.setAttribute('aria-live','polite');rid.innerHTML='<i></i><i></i><p><span></span><b></b></p>';document.getElementById('jeu').before(boite,rid);
  const im=new Image();im.src='img/rideau.webp'}
/* le frottement du velours, très doux */
function froisse(d){const a=E.ac;if(!a||a.state!=='running')return;const n=a.sampleRate*d|0,b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);let v=0;for(let i=0;i<n;i++){v+=.12*((Math.random()*2-1)-v);c[i]=v*Math.sin(Math.PI*i/n)*(.7+.3*Math.sin(i/n*38))}
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=900;f.Q.value=.6;g.gain.value=.22;s.connect(f);f.connect(g);g.connect(a.destination);s.start()}
async function ferme(){rid.classList.add('la');rid.offsetWidth;rid.classList.add('ferme');froisse(1.4);await attend(LENT?600:1550)}
async function ouvre(){rid.classList.remove('dit');await attend(350);rid.classList.remove('ferme');froisse(1.5);await attend(LENT?600:1550);rid.classList.remove('la')}

/* ---------- la page montrée ---------- */
const existe=d=>fetch('../'+d+'index.html',{method:'HEAD',cache:'no-store'}).then(r=>r.ok,()=>null);
async function cherche(){tDispo=T();const D=[];for(const k in L){const o=await existe(L[k].h);if(o||(o===null&&dispo&&dispo.includes(k)))D.push(k)}if(D.length||!dispo)dispo=D;publie()}
const fen=()=>{try{return cadre&&cadre.f.contentWindow.document.body?cadre.f.contentWindow:null}catch(e){return null}};
function enleve(){if(!cadre)return;if(cadre.k==='bestiole')X.rend('bestiole/');cadre.f.remove();cadre=null}
function pose(k){const f=document.createElement('iframe'),h=L[k].h,q=new URLSearchParams({marche:1,mur:1});if(ESSAI)q.set('relais',ESSAI);f.title=L[k].n;f.allow=X.ALLOW;f.src=k==='bestiole'?X.adresse(h):'../'+h+'?'+q;const a={k,f,t:T(),pret:0,copie:f.src.includes('#suit=')};cadre=a;
  if(k==='bestiole')X.prend(h);
  f.addEventListener('load',()=>{X.ecoute(f.contentWindow,f);a.pret=1;try{f.contentWindow.postMessage({geogame:'montre'},location.origin);f.contentWindow.addEventListener('pointerup',pleinEcran,{passive:true})}catch(e){}publie()});boite.append(f);return a}
/* au premier doigt posé, la page prend tout l'écran ; une fois seulement, pour qu'on puisse en sortir */
let pleinFait=false;function pleinEcran(){if(pleinFait||E.plein)return;pleinFait=true;try{const p=document.documentElement.requestFullscreen({navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{pleinFait=false})}catch(e){}}
async function change(k,sans){if(etape||!L[k])return;etape='ferme';try{
    if(await existe(L[k].h)===false){dispo=(dispo||[]).filter(x=>x!==k);return}
    rid.querySelector('span').textContent=change1?'Et maintenant…':'Ce soir, au mur…';rid.querySelector('b').textContent=L[k].n;publie();
    if(sans){rid.classList.add('la','ferme')}else await ferme();
    enleve();rid.classList.add('dit');const t0=performance.now(),a=pose(k);change1=1;
    /* le rideau attend que la page soit là (douze secondes au plus), et qu'on ait eu le temps de lire */
    for(;;){await attend(120);const x=performance.now()-t0;if((a.pret&&x>2600)||x>12e3)break}
    /* un jeu, minuit : ils passent devant de toute façon */
    await ouvre()}finally{etape='';publie()}}

/* ---------- le programme ---------- */
const ici=()=>dispo||[];
/* la liste du moment, ou à défaut celle du moment le plus proche qui a quelque chose à montrer */
function liste(i){for(let d=0;d<MOMENTS.length;d++)for(const j of[i-d,i+d])if(MOMENTS[j]){const D=MOMENTS[j].s.filter(k=>ici().includes(k));if(D.length)return D}return ici()}
function voulu(){const t=T(),M=S.moment(t,regl.p,regl.main);
  if(M.i!==iMoment){iMoment=M.i;tourI=0;tourT=t;derVisite=t;if(visite&&!visite.main)visite=null}
  if(regl.garde&&ici().includes(regl.garde))return regl.garde;
  if(visite){if(t<visite.fin&&ici().includes(visite.k))return visite.k;visite=null;derVisite=t;tourT=Math.max(tourT,t-(R.TOUR-4)*MIN)}
  const D=liste(M.i);if(!D.length)return'';
  if(D.length>1&&t-tourT>=R.TOUR*MIN){tourI++;tourT=t}
  if(t-derVisite>=R.ENTRE*MIN*(D.length>1?1.7:1)&&libre()){const V=ici().filter(k=>L[k].inv&&!D.includes(k)&&k!==derInvite),W=V.length?V:ici().filter(k=>L[k].inv&&!D.includes(k));derVisite=t;
    if(W.length){const k=W[Math.random()*W.length|0];derInvite=k;visite={k,fin:t+R.VISITE*MIN};return k}}
  return D[tourI%D.length]}
const occupee=()=>{const w=fen();if(!w)return false;try{if(w.SURPRISE&&w.SURPRISE.occupe&&w.SURPRISE.occupe())return true;const b=w.__bt;return!!b&&(!!b.enCours||!!w.document.querySelector('#coulisses:not([hidden])'))}catch(e){return false}};
const prise=()=>!!(window.ALERTES&&ALERTES.cours)||!!(window.MINUIT&&(MINUIT.occupe||(MINUIT.cours&&/^(approche|minute|dix|fete)$/.test(MINUIT.cours.ph))));
const seule=()=>E.sansGeste*1000>R.TRANQUILLE*1000/vite;let vite=1;
const libre=()=>seule()&&!occupee()&&!prise()&&!E.qr&&!document.hidden;
function tic(){if(E.role!=='mur'||!E.pret)return;if(!boite){monte();cherche()}if(!dispo||etape)return;
  /* un jeu lancé ici : la surprise laisse toute la tablette au jeu, et revient après */
  if(E.jeu){if(cadre){enleve();publie()}return}
  if(T()-tDispo>10*MIN)cherche();
  const k=voulu();if(!k)return;
  if(!cadre)return void change(k,true);
  if(k!==cadre.k){if(libre())change(k)}
  /* la bestiole qu'on recopie ne donne plus signe de vie (son écran est éteint) : la tablette la reprend, si personne n'est en train de la caresser */
  else if(cadre.copie&&!X.ailleurs('bestiole/')&&T()-cadre.t>30e3&&E.R&&E.R.lie&&seule())change(k);
  const s=JSON.stringify(etat());if(s!==sig){sig=s;publie()}}
setInterval(tic,500);

/* ---------- la télécommande ---------- */
const publie=()=>E.publie();
function etat(){if(E.role!=='mur')return{};const M=S.moment(T(),regl.p,regl.main);return{tb:{s:cadre?cadre.k:'',r:etape?1:0,g:regl.garde?1:0,m:M.i,h:M.main?1:0,su:M.suiv<0?[]:[M.suiv,Math.round(M.h)],d:ici(),p:S.heures(regl.p),vi:visite?visite.main?2:1:0,o:cadre&&(!seule()||occupee())?1:0}}}
function va(k){if(!L[k])return;if(E.jeu)X.finJeu();visite={k,fin:T()+15*MIN,main:1};if(regl.garde){regl.garde=k;sauve()}if(cadre&&cadre.k===k)return publie();force()}
/* un ordre de l'hôte n'attend pas que la tablette soit tranquille ; si le rideau est en train de bouger, juste après */
async function force(){for(let i=0;etape&&i<200;i++)await attend(100);if(E.jeu)return;const k=voulu();if(k&&cadre&&k!==cadre.k)change(k)}
E.greffe({etat,surface:()=>E.role==='mur'&&cadre?{L:[{z:'mur',n:L[cadre.k].n,f:cadre.f}]}:{},boutons:()=>E.role==='mur'?{L:[['Surprise suivante',suite]]}:{},
  ordre(o){if(o.c!=='tablette'||E.role!=='mur'||!dispo)return;const v=o.v;
    if(o.q==='suite')suite();else if(o.q==='va')va(String(v));
    else if(o.q==='garde'){regl.garde=v?(cadre?cadre.k:''):'';if(!v)visite=null;sauve();publie()}
    else if(o.q==='moment'&&MOMENTS[v|0]){regl.main={i:v|0,t:T()};regl.garde='';visite=null;iMoment=-1;sauve();publie();if(E.jeu)X.finJeu();force()}
    else if(o.q==='prevu'){regl.main=null;regl.garde='';visite=null;iMoment=-1;sauve();publie();force()}
    else if(o.q==='heures'&&Array.isArray(v)&&v.length===MOMENTS.length){regl.p=S.heures(v);sauve();publie()}}});
function suite(){const D=ici();if(!D.length)return;const i=D.indexOf(cadre?cadre.k:'');va(D[(i+1)%D.length])}
window.TABLETTE={get cadre(){return cadre},get etape(){return etape},get visite(){return visite},get regl(){return regl},get dispo(){return dispo},voulu,change,libre,occupee,suite,va,etat,get occupe(){return E.role==='mur'&&(!!etape||!seule()||occupee())},
  /* pour les bancs : avancer l'horloge, raccourcir l'attente de deux minutes */
  avance(ms){decale+=ms},get heure(){return T()},set vite(v){vite=v}};
})();
