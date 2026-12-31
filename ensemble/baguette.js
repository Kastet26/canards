/* La baguette magique, sur les écrans de la soirée. Les six sorts, leur dessin et leurs sons sont dans lib/baguette.js ; le téléphone qu'on agite est
   baguette/m.html ; ici, on décide si un sort part et on le fait partir partout à la fois : tous les écrans, le son et les lampes.
   Ce fichier se greffe sur ensemble.js (ENSEMBLE.greffe) sans rien y changer.

   QUI FAIT QUOI
     Chaque sort reçu d'un téléphone est jugé par un seul écran, le chef (le salon d'abord, puis la télé, puis les autres). Il répond au téléphone, passe
     l'ordre aux autres écrans et tient les lampes. Le son sort du mieux placé des écrans dont le son est ouvert.
   LES RÈGLES (pour que la maison ne parte pas dans tous les sens quand huit invités agitent leur téléphone)
     Un seul grand sort à la fois. Pendant qu'il dure, les autres sorts donnent une petite étincelle signée, sans conséquence.
     Le même sort lancé par un autre invité dans les trois secondes s'y ajoute : les deux noms, le dessin redouble.
     « Toutvabienum » est le contre-sort : il range le sort en cours (après deux secondes et demie, le temps de le voir).
     Huit secondes de repos par invité ; entre deux grands sorts, le repos choisi par l'hôte (3 s, 30 s ou 2 min).
     Les baguettes dorment pendant un jeu, la cérémonie des Oscars, une alerte, le bouton interdit, le QR code affiché, une annonce du pilote automatique, et de deux minutes
     avant minuit jusqu'à la fin du feu d'artifice. Un sort en cours s'efface alors tout de suite. Un écran qui montre un décor (la table, la hotte) n'est pas touché.

   LES ORDRES (par la liaison de regie.js, donc réservés à qui tient la clé de l'hôte)
     {c:'baguette',on,lampes,rythme,sans,q}   les réglages, toujours entiers : baguettes distribuées ou non, lampes, repos entre deux grands sorts (secondes),
                                        sorts retirés ; q : l'heure du réglage (le plus récent l'emporte)
     {c:'baguette',x:1}                 tout s'arrête, la lumière revient       {c:'baguette',le:1 ou 0}   la leçon sur les écrans       {c:'baguette',essai:'casse'}   un sort d'essai
     {c:'sort',s,k,g,qui,r}             d'un écran aux autres : le grand sort k part (r : il range d'abord ce qui est en cours)
     {c:'sort',k,qui}                   un sorcier de plus dans le sort k        {c:'sort',e:{n,c}}   une étincelle
   L'ÉTAT PUBLIÉ EN PLUS
     bg    {on,lampes,rythme,sans,q, son (cet écran a le son), c (le sort en cours : {s,k,r,qui}), d (pourquoi les baguettes dorment), le (la leçon est à l'écran), n (baguettes en main, vu du chef)}
   DES TÉLÉPHONES, sur …/f/<id> : {b:1,x:chiffré({id,n,c,s,k,v})}, le sort s numéro k (sans s : « je tiens une baguette ») ; v : un seul écran, sinon partout.
   AUX TÉLÉPHONES, toutes les trois secondes et après chaque sort, sur …/a/baguette : {j:'baguette/',c:soirée,x:chiffré({q,sans,ec,c,d,rep})} ; {j,fin:1} quand
   l'hôte les a rangées. rep : {id:[k,réponse]}, réponse parmi oui, avec, petit, attend, dodo, non. Coffre « baguette » (lib/applis.js). */
(()=>{
const E=window.ENSEMBLE,B=window.BAGUETTE,X=window.__ensemble;if(!E||!B||!X||!window.REGIE||!window.APPLIS)return;
const T=()=>Date.now(),RANG={salon:0,tele:1,tout:2,sol:3},NOMS={salon:'Le salon',tele:'La télé',tout:'L’écran',mur:'La tablette',sol:'Le sol'},RYTHMES=[3,30,120],REPOS=8000,ENSEMBLE_=3200,VOIR=2500;
const lis=k=>{try{const o=JSON.parse(localStorage.getItem(k));return o&&typeof o==='object'?o:{}}catch(e){return{}}},garde=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const txt=(s,n)=>String(s==null?'':s).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n),est=s=>typeof s==='string'&&Object.hasOwn(B.SORTS,s);
const propre=o=>({on:o.on===0?0:1,lampes:o.lampes===0?0:1,rythme:RYTHMES.includes(+o.rythme)?+o.rythme:3,sans:(Array.isArray(o.sans)?o.sans:[]).filter(est).slice(0,5),q:+o.q||0});
const lum=f=>{try{if(window.LUM)return f(window.LUM)}catch(e){}};
let regl=propre(lis('ens_baguette')),grand=null,libre=0,dormait='';const main=new Map();
const vifs=()=>E.autres.filter(e=>e.r&&T()-e.vu<9e3),magiques=()=>vifs().filter(e=>e.bg),sonIci=()=>!!(E.ac&&E.ac.state==='running');
/* le chef et l'écran qui sonne se choisissent parmi les écrans qui connaissent la baguette (leur état porte bg) */
const premier=L=>L.sort((a,b)=>(RANG[a.r]??9)-(RANG[b.r]??9)||(a.id<b.id?-1:1))[0],tous=()=>[{id:E.sid,r:E.role,son:sonIci()?1:0},...magiques().map(e=>({id:e.id,r:e.r,son:e.bg.son}))],
  chef=()=>!!E.role&&premier(tous()).id===E.sid,sonneur=()=>{if(!E.role||!sonIci())return false;return premier(tous().filter(e=>e.son)).id===E.sid};

/* ---------- pourquoi les baguettes dorment ('' : elles sont réveillées) ---------- */
const deco=()=>{const v=E.jeu&&X.etat().v;return!!(v&&v.deco)};
const pilote=()=>{try{const P=window.PILOTE;return!!P&&(!!P.voteEnCours||!!(P.vues&&P.vues.some(v=>T()<(+v.fin||0)+3e3)))}catch(e){return false}};
function dodo(){if(!regl.on)return'range';
  const c=window.MINUIT&&MINUIT.cours;if(c&&(c.ph==='minute'||c.ph==='dix'||c.ph==='fete'||(c.ph==='approche'&&c.r<120)))return'minuit';
  if((window.ALERTES&&ALERTES.cours)||vifs().some(e=>e.al))return'alerte';
  if(window.__boutonE&&__boutonE.cours)return'bouton';                 // le bouton interdit (bouton.js) occupe les écrans et les lampes
  if((E.jeu&&!deco())||vifs().some(e=>e.v&&e.v.j&&!e.v.deco))return'jeu';
  if((E.role==='tele'&&E.vue==='oscars/')||vifs().some(e=>e.r==='tele'&&e.v&&e.v.d==='oscars/'))return'oscars';
  if(E.qr||vifs().some(e=>e.qr>0))return'qr';
  if(pilote()||vifs().some(e=>e.pj&&/^(ouvre|fiche|hall|jeu)$/.test(e.pj.ph)))return'pilote';return''}

/* ---------- sur cet écran ---------- */
/* ce que l'écran montre vraiment, pour le faire trembler ou le retourner : la mosaïque du salon, l'appli de devant, la leçon */
const cibles=()=>[...document.querySelectorAll('#zones iframe,#pleins iframe.vue,#lecon')].filter(x=>x.offsetWidth>0&&!x.inert),peut=()=>E.pret&&E.role&&!E.jeu,mode=()=>E.role==='sol'?'sol':'mur';
function sort(o){if(!est(o.s)||!o.k||!peut())return;if(o.r)B.range();
  B.montre({s:o.s,k:o.k,g:+o.g||1,qui:(Array.isArray(o.qui)?o.qui:[]).map(n=>txt(n,12)).slice(0,8),gr:0,rep:o.r},{mode:mode(),ac:(o.v?sonIci():sonneur())?E.audio():null,cibles,surFin:()=>E.publie()});E.publie()}
function stop(){B.arrete();lampes(null);if(grand){grand=null;libre=T()+1500}E.publie()}
function lecon(on){if(!on||!peut())return B.lecon(null);const R=E.R,u=new URL('baguette/m.html',REGIE.RACINE);u.search='?p='+APPLIS.soiree+(REGIE.ESSAI?'&relais='+encodeURIComponent(REGIE.ESSAI):'');u.hash=APPLIS.ancre(APPLIS.soiree,R?R.relais:0).slice(1);
  B.lecon({s:60,url:u.href,qr:REGIE.qr,mode:mode(),ac:sonneur()?E.audio():null,sorts:B.ORDRE.filter(i=>!regl.sans.includes(i)),surFin:()=>E.publie()});E.publie()}

/* ---------- les lampes : le chef seul, un accent puis l'ambiance du sort, et la soirée reprend ses couleurs ---------- */
let minut=[];function lampes(s){for(const t of minut)clearTimeout(t);const tenait=minut.length;minut=[];if(!s){if(tenait)lum(L=>L.auto());return}if(!regl.lampes)return;
  for(const[t,k,v]of B.SORTS[s].lampes)minut.push(setTimeout(()=>lum(L=>k==='signe'?L.signe(v):k==='ambiance'?L.ambiance(v,3):L.auto()),t*1000));
  minut.push(setTimeout(()=>{minut=[]},B.SORTS[s].d*1000))}

/* ---------- le chef : un sort arrive ---------- */
const aux=(v,o)=>{if(E.R)for(const e of magiques())if(!v||v===e.id)E.R.ordre({a:e.id,j:e.jt,c:'sort',...o})},ici=v=>!v||v===E.sid;
function juge(p,o){const t=T(),D=dodo();if(D)return D==='range'?'non':'dodo';if(!est(o.s)||regl.sans.includes(o.s))return'non';
  const g=grand&&t<grand.fin?grand:null,v=typeof o.v==='string'&&vifs().some(e=>e.id===o.v)?o.v:o.v===E.sid?E.sid:'';
  if(g&&g.s===o.s&&t-g.t<ENSEMBLE_&&g.qui.length<8&&!g.ids.includes(p.id)){g.qui.push(p.n);g.ids.push(p.id);p.dernier=t;aux(g.v,{k:g.k,qui:g.qui});if(ici(g.v))B.joint(g.k,g.qui);return'avec'}
  if(t-p.dernier<REPOS-600)return'attend';
  const contre=g&&o.s==='lumiere'&&g.s!=='lumiere'&&t-g.t>VOIR;
  if((g&&!contre)||(!g&&t<libre)){if(t-p.etin<1500)return'attend';p.etin=t;const e={n:p.n,c:p.c};aux(v,{e});if(ici(v)&&peut())B.etincelle(e,{ac:sonneur()?E.audio():null});return'petit'}
  p.dernier=t;part(o.s,[p.n],[p.id],contre?g.v:v,contre);return'oui'}
function part(s,qui,ids,v,contre){const t=T(),k=REGIE.hasard(8),o={s,k,g:1+Math.random()*1e9|0,qui,v:v||'',r:contre?1:0},fin=t+B.SORTS[s].d*1000;grand={s,k,t,fin,qui:[...qui],ids:[...ids],v:v||''};libre=fin+regl.rythme*1000;
  aux(v,o);lampes(s);if(ici(v))setTimeout(()=>sort(o),180)}           // le temps que l'ordre arrive aux autres écrans : tout le monde part à peu près ensemble
let file=Promise.resolve();
function recu({t,m}){if(!m||m.b!==1||typeof m.x!=='string'||m.x.length>900||!E.pret||!chef())return;file=file.then(async()=>{const C=await APPLIS.coffre('baguette'),o=C&&await C.lit(m.x);if(!o||typeof o.id!=='string'||t!==E.SUJ+'/f/'+o.id)return;
    let p=main.get(o.id);if(!p){if(main.size>60)return;p={id:o.id,k:0,dernier:0,etin:0,rep:null};main.set(o.id,p)}p.n=txt(o.n,12)||'Quelqu’un';p.c=/^#[0-9a-f]{6}$/i.test(o.c)?o.c:'#ffd45e';const neuf=!p.vu;p.vu=T();
    if(o.fin){main.delete(o.id);return E.publie()}
    if(!o.s){if(neuf){E.publie();annonce()}return}
    /* le téléphone répète tant qu'il n'a pas sa réponse : un sort déjà jugé n'est pas rejoué */
    if(!(+o.k>p.k)){if(+o.k===p.k)annonce();return}p.k=+o.k;p.rep=[p.k,juge(p,o),T()];annonce();E.publie()}).catch(e=>console.warn(e))}

/* ---------- les téléphones ---------- */
async function annonce(){const R=E.R;if(!R||!E.pret||!chef())return;const S=E.SUJ+'/a/baguette';if(!regl.on)return R.dit(S,{j:'baguette/',fin:1});const t=T(),rep={};for(const p of main.values())if(p.rep&&t-p.rep[2]<5000)rep[p.id]=p.rep.slice(0,2);
  const g=grand&&t<grand.fin?{s:grand.s,k:grand.k,r:Math.round((grand.fin-t)/100)/10,qui:grand.qui}:0,o={q:t,sans:regl.sans,c:g,d:dodo(),rep,ec:tous().filter(e=>e.id===E.sid?!deco():1).map(e=>[e.id,NOMS[e.r]||'Un écran']).slice(0,6)};
  try{const C=await APPLIS.coffre('baguette');if(C)R.dit(S,{j:'baguette/',c:APPLIS.soiree,x:await C.ecrit(o)})}catch(e){}}
setInterval(annonce,3000);

/* ---------- ce qui doit s'effacer tout seul, et les baguettes reposées ---------- */
setInterval(()=>{if(!E.pret)return;const d=dodo();if(d&&(B.cours||B.lecture||grand)){if(B.cours||B.lecture||minut.length)stop();grand=null}
  if(grand&&T()>=grand.fin)grand=null;for(const[i,p]of main)if(T()-p.vu>25e3)main.delete(i);if(d!==dormait){dormait=d;annonce();E.publie()}},500);

E.greffe({
  etat(){const c=B.cours;return{bg:{on:regl.on,lampes:regl.lampes,rythme:regl.rythme,sans:regl.sans,q:regl.q,son:sonIci()?1:0,le:B.lecture?1:0,n:main.size,d:E.pret?dodo():'',c:grand&&T()<grand.fin?{s:grand.s,k:grand.k,r:Math.ceil((grand.fin-T())/1000),qui:grand.qui}:c?{s:c.s,k:c.k,r:Math.ceil(c.d-c.t),qui:c.qui}:0}}},
  ordre(o){if(o.c==='sort'){if(o.e){if(peut())B.etincelle({n:txt(o.e.n,12),c:o.e.c},{ac:sonneur()?E.audio():null})}else if(o.s)sort(o);else if(Array.isArray(o.qui))B.joint(o.k,o.qui.map(n=>txt(n,12)).slice(0,8));return}
    if(o.c!=='baguette')return;if(o.x)stop();else if(o.le!==undefined)lecon(!!o.le);else if(o.essai){if(chef()&&est(o.essai)&&!dodo()){const g=grand&&T()<grand.fin?grand:null;part(o.essai,['Le maître de maison'],[],'',!!g&&o.essai==='lumiere')}}
    else if(o.on!==undefined){const avant=regl;regl=propre({...o,q:+o.q||T()});garde('ens_baguette',regl);if(avant.on&&!regl.on)stop();annonce();E.publie()}},
  surEtat(o){const r=o.bg;if(r&&typeof r==='object'&&(+r.q||0)>regl.q){const avant=regl;regl=propre(r);garde('ens_baguette',regl);if(avant.on&&!regl.on)stop()}},
  autre:recu});

/* la carte graphique se prépare une fois la page posée ; ?magie (la carte « La baguette magique » de l'accueil) ouvre la leçon d'emblée */
const debut=setInterval(()=>{if(!E.pret)return;clearInterval(debut);setTimeout(()=>B.prechauffe(),4000);if(new URLSearchParams(location.search).has('magie'))setTimeout(()=>lecon(true),1200)},400);
/* pour les bancs */
window.__baguette={get regl(){return regl},get grand(){return grand},main,chef,dodo,part,sort,stop,lecon,annonce};
})();
