/* Les missions secrètes, sans l'affichage : les agents, leurs missions, les étoiles et l'agence. Tout se passe sur l'écran du mur,
   les téléphones ne font que demander. L'état est gardé dans ce navigateur (mi_etat) : une page rechargée, une tablette qui
   redémarre ou un détour par un autre jeu ne font rien perdre, et un téléphone qui revient retrouve sa mission.

   - Chaque invité devient un agent avec un nom de code. Le mur ne montre que les noms de code, jamais qui se cache derrière.
   - Une mission à la fois. Réussie : des étoiles pour l'agent et pour l'agence, qui monte en grade tous ensemble.
   - Pas d'arbitre : l'agent dit lui-même qu'il a réussi et qui s'est fait avoir. Le mur l'annonce, la victime est donc au courant.
   - Quelqu'un devine la mission et le dit tout haut : l'agent est démasqué, il le reconnaît sur son téléphone et en reçoit une autre.
   - De temps en temps, une opération générale : le mur donne le signal et tous les agents font la même chose en même temps.
   - Le dévoilement final montre qui était qui.
   Durées en secondes, en tête du fichier. */
function creeAgence(o={}){
const L=o.listes||LISTES,now=o.now||(()=>Date.now()),rnd=o.rand||Math.random,lit=o.lit||(()=>null),ecrit=o.ecrit||(()=>{});
const D={
  MINI:90,          // temps minimum avant de pouvoir dire « réussie » : une mission se mérite
  MINI_GRILLE:20,
  PAUSE:120,        // repos entre une réussite et la mission suivante
  PAUSE_GRILLE:60,  // après avoir été démasqué
  JOKER:300,        // « une autre mission » : une fois toutes les cinq minutes
  ANNONCE:120,      // opération générale : temps laissé pour lire l'ordre avant le signal
  SIGNAL:25,BILAN:18,
  OP_1:[20,40,55],  // « parfois » : la première après 20 minutes, puis toutes les 40 à 55 minutes
  OP_2:[10,18,28],  // « souvent »
  SOIREE:14*3600,MAX:60};
const SEUILS=[2,5,9,13,18,24]; // étoiles par agent pour chaque grade de l'agence
/* lam, ecr : une réussite fait réagir les lampes, et passe sur les autres écrans de la soirée */
const REG={ton:0,ops:1,son:1,lam:1,ecr:1};try{Object.assign(REG,JSON.parse(lit('mi_reg')||'{}'))}catch(e){}
const neuf=()=>({v:1,t0:now(),vu:now(),n:1,np:1,tot:0,niv:0,A:{},J:[],faites:[],op:null,opn:0,opVu:[],opT:0,ctVu:[],fin:null,dv:[]});
let S=neuf();try{const e=JSON.parse(lit('mi_etat')||'null');if(e&&e.v===1&&e.A&&now()-e.vu<D.SOIREE*1000)S={...neuf(),...e}}catch(e){}
const sur=[],dit=(e,d)=>{for(const f of sur)try{f(e,d)}catch(x){console.error(x)}};
let sale=false;const garde=()=>{sale=false;S.vu=now();ecrit('mi_etat',JSON.stringify(S))};
const tire=T=>T[rnd()*T.length|0],agents=()=>Object.values(S.A),parP=p=>agents().find(a=>a.p===p)||null,sec=t=>Math.max(0,Math.ceil((t-now())/1000));
const maj=t=>t?t[0].toUpperCase()+t.slice(1):t;
function journal(x,e){S.J.push({t:now(),x,e:e||0});if(S.J.length>30)S.J.shift()}

/* ---------- les agents ---------- */
function voit(id,n,c){let a=S.A[id];n=String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12);c=Math.max(0,Math.min(11,c|0));
  if(!a){if(!n||agents().length>=D.MAX)return null;const pris=new Set(agents().map(a=>a.nom)),libres=L.NOMS.filter(x=>!pris.has(x));
    a=S.A[id]={id,p:S.np++,n,c,nom:libres.length?tire(libres):tire(L.NOMS)+' '+S.np,e:0,ok:0,gr:0,dm:0,pg:0,m:null,pro:now(),jok:0,vus:[],h:[],cons:null,av:[],fa:[],v:1,t0:now(),vu:now(),op:0,dty:''};
    if(!S.opT&&REG.ops&&agents().length>=3)S.opT=now()+D['OP_'+REG.ops][0]*60e3;
    donne(a);dit('agent',a);sale=true;return a}
  if(n&&(a.n!==n||a.c!==c)){a.n=n;a.c=c;sale=true;dit('liste')}a.vu=now();return a}

/* ---------- choisir une mission ---------- */
const actifs=m=>agents().filter(a=>now()-a.vu<m*60e3);
function choisit(a){const fe=L.fetes(now()),tenues=new Set(agents().map(x=>x.m&&x.m.k).filter(Boolean));
  /* deux agents qui doivent se reconnaître : il faut du monde, et un contact libre */
  if(agents().length>=4&&a.ok>=1&&!a.cons&&a.dty!=='contact'&&rnd()<.2){
    const libres=actifs(30).filter(b=>b!==a&&!b.cons&&!(b.m&&b.m.ty==='contact')),idx=[...L.CONTACTS.keys()].filter(i=>!S.ctVu.includes(i));
    if(libres.length&&idx.length){const b=tire(libres),i=tire(idx);S.ctVu.push(i);b.cons={i,avec:a.p};b.v++;return{k:'c:'+i,ty:'contact',e:2,i,avec:b.p}}}
  const bon=m=>m.ton<=REG.ton&&(!m.fe||fe)&&!tenues.has(m.k);let C=[...L.cat.values()].filter(m=>bon(m)&&!a.vus.includes(m.k));
  const frais=C.filter(m=>!S.faites.includes(m.k));if(frais.length>=6)C=frais;
  if(!C.length){a.vus=[];C=[...L.cat.values()].filter(bon)}if(!C.length)return null;
  /* la première est facile ; plus un agent réussit, plus on lui en donne des corsées. Les trois genres reviennent aussi souvent l'un que l'autre. */
  const debut=!a.ok&&!a.gr,etoiles=e=>debut?+(e===1):e===1?Math.max(1,4-a.ok):e===2?2+Math.min(a.ok,3):Math.min(a.ok,4),GENRE={dire:5,faire:5,soi:3},nb={};
  for(const m of C)nb[m.ty]=(nb[m.ty]||0)+1;
  let W=C.map(m=>GENRE[m.ty]/nb[m.ty]*etoiles(m.e)*(m.ty===a.dty?.35:1)*(m.fe?2:1)),tot=W.reduce((x,y)=>x+y,0);if(!tot){W=C.map(()=>1);tot=C.length}
  let r=rnd()*tot;for(let i=0;i<C.length;i++){r-=W[i];if(r<=0)return C[i]}return C[C.length-1]}
function donne(a){const m=choisit(a);if(!m)return;a.m={k:m.k,n:S.n++,t:now(),ty:m.ty,e:m.e};if(m.ty==='contact'){a.m.i=m.i;a.m.avec=m.avec}else a.vus.push(m.k);a.dty=m.ty;a.pro=0;a.v++;sale=true}
const court=M=>M.ty==='contact'?'TROUVER SON CONTACT':L.cat.get(M.k)?.s||'MISSION';
/* la mission s'arrête : le contact qui attendait une phrase n'attend plus */
function libere(a){const M=a.m;if(M&&M.ty==='contact'){const b=parP(M.avec);if(b&&b.cons&&b.cons.avec===a.p){b.cons=null;b.v++}}}

/* ---------- l'agence ---------- */
const seuil=k=>SEUILS[k]*Math.max(3,agents().length);
function niveau(){let monte=false;while(S.niv<SEUILS.length&&S.tot>=seuil(S.niv)){S.niv++;monte=true}
  if(monte){journal('L’agence devient « '+L.NIVEAUX[S.niv]+' »');dit('annonce',{ty:'niveau',niv:S.niv,nom:L.NIVEAUX[S.niv],tot:S.tot})}}
function gagne(a,e){a.e+=e;S.tot+=e;a.v++}

/* ---------- ce que demandent les téléphones ---------- */
/* mn : le numéro de la mission dont parle le téléphone (n et c sont déjà pris par son prénom et sa couleur) */
const bonne=(a,m,mini)=>{const M=a.m;if(!M||M.n!==(m.mn|0))return{err:'vieux'};const s=sec(M.t+mini*1000);return s?{err:'tot',s}:null};
const ACTIONS={
  reussi(a,m){const non=bonne(a,m,D.MINI);if(non)return non;const M=a.m;
    if(M.ty==='contact')return ACTIONS.contact(a,m);
    const c=L.cat.get(M.k);if(!c){a.m=null;a.pro=now();return{err:'vieux'}}let x,vic=null;
    if(!c.cb)x=maj(c.w);else if(m.v==='*')x='Quelqu’un '+c.w;else{vic=parP(m.v|0);if(!vic||vic===a)return{err:'qui'};x=vic.n+' '+c.w}
    gagne(a,M.e);a.ok++;a.h.push([c.s,M.e,1]);S.faites.push(M.k);journal(x,M.e);
    if(vic){vic.pg++;vic.av.push({t:now(),g:'piege',x});if(vic.av.length>6)vic.av.shift();vic.v++}
    a.m=null;a.pro=now()+D.PAUSE*1000;dit('annonce',{ty:'ok',x,e:M.e,s:c.s});niveau();return{ok:1,e:M.e,x}},
  /* « Contact établi » : l'un des deux désigne l'autre, et le mur vérifie tout seul */
  contact(a,m){const b=parP(m.v|0),M=a.m&&a.m.ty==='contact'?a.m:null;let ini,rep;
    if(M&&b&&b.p===M.avec){ini=a;rep=b}else if(a.cons&&b&&b.p===a.cons.avec&&b.m&&b.m.ty==='contact'&&b.m.avec===a.p){ini=b;rep=a}else return{err:'contact'};
    const i=ini.m.i,x='Deux agents se sont reconnus';for(const q of[ini,rep]){gagne(q,2);q.ok++;q.h.push(['TROUVER SON CONTACT',2,1])}
    rep.cons=null;ini.m=null;ini.pro=now()+D.PAUSE*1000;journal(x,4);dit('annonce',{ty:'contact',x,e:4,i});niveau();return{ok:1,e:2}},
  grille(a,m){const non=bonne(a,m,D.MINI_GRILLE);if(non)return non;const M=a.m,q=m.v==='*'?null:parP(m.v|0);if(m.v!=='*'&&(!q||q===a))return{err:'qui'};
    libere(a);a.gr++;a.h.push([court(M),0,0]);if(M.ty!=='contact')S.faites.push(M.k);a.m=null;a.pro=now()+D.PAUSE_GRILLE*1000;a.v++;
    const x=q?q.n+' a démasqué un agent':'Un agent a été démasqué';
    if(q){gagne(q,1);q.dm++;q.av.push({t:now(),g:'bravo',x:'Tu as démasqué un agent : une étoile pour toi.'});if(q.av.length>6)q.av.shift()}
    journal(x,q?1:0);dit('annonce',{ty:'grille',x,s:court(M)});niveau();return{ok:1}},
  autre(a,m){const non=bonne(a,m,0);if(non)return non;const s=sec(a.jok);if(s)return{err:'joker',s};libere(a);a.jok=now()+D.JOKER*1000;a.m=null;donne(a);return{ok:1}},
  /* l'ordre de l'opération générale a été lu */
  recu(a,m){if(S.op&&S.op.n===(m.o|0)&&S.op.ph!=='bilan'&&a.op!==S.op.n){a.op=S.op.n;a.v++}return{ok:1}},
  /* la chemise a été ouverte : le mur sait qui n'a pas encore vu sa mission, et le rappelle à la ronde, sans nommer personne */
  ouvre(a,m){if(a.m&&a.m.n===(m.mn|0))a.m.lu=1;return{ok:1}},
  vu(a,m){const n=a.av.length;a.av=a.av.filter(x=>x.t!==m.a);if(a.av.length!==n)a.v++;return{ok:1}},
  /* le dévoilement final se vote : la moitié des téléphones présents, deux au moins */
  devoile(a,m,ctx){if(S.fin)return{err:'fin'};if(!peutDevoiler())return{err:'tot'};const i=S.dv.indexOf(a.id);if(m.o&&i<0)S.dv.push(a.id);else if(!m.o&&i>=0)S.dv.splice(i,1);
    if(S.dv.length>=besoin(ctx&&ctx.np))devoile();return{ok:1}}};
const besoin=np=>Math.max(2,Math.ceil((np||agents().length)/2)),peutDevoiler=()=>agents().length>=2&&now()-S.t0>20*60e3;
/* un téléphone répète sa demande tant qu'il n'a pas de réponse, même après une page rechargée : on n'agit qu'une fois */
function agit(id,m,ctx){const a=S.A[id];if(!a)return{err:'inconnu'};if(typeof m.k!=='string'||m.k.length>20)return{err:'inconnu'};const d=a.fa.find(x=>x[0]===m.k);if(d)return d[1];
  let r;try{r=Object.hasOwn(ACTIONS,m.t)?ACTIONS[m.t](a,m,ctx):{err:'inconnu'}}catch(e){console.error(e);r={err:'inconnu'}}
  a.fa.push([m.k,r]);if(a.fa.length>12)a.fa.shift();garde();return r}

/* ---------- l'opération générale ---------- */
function lanceOp(){if(S.op||(S.fin&&!S.fin.fait)||agents().length<2)return false;const A=actifs(20).length>=4?actifs(20):agents(),vedette=agents().length>=4&&rnd()<.4,T=vedette?L.VEDETTES:L.OPERATIONS,cle=vedette?'v':'o';
  let idx=[...T.keys()].filter(i=>!S.opVu.includes(cle+i));if(!idx.length){S.opVu=S.opVu.filter(x=>x[0]!==cle);idx=[...T.keys()]}const i=tire(idx);S.opVu.push(cle+i);
  S.op={n:++S.opn,g:cle,i,ved:vedette?tire(A).p:0,t0:now(),ts:now()+D.ANNONCE*1000,ph:'annonce'};for(const a of agents())a.v++;
  if(REG.ops){const d=D['OP_'+REG.ops];S.opT=now()+(d[1]+rnd()*(d[2]-d[1]))*60e3}garde();dit('op',S.op);return true}
function ordre(a){const O=S.op;if(!O)return'';if(O.g==='o')return L.OPERATIONS[O.i][0];if(a&&a.p===O.ved)return L.LEURRE;return L.VEDETTES[O.i][0].replaceAll('{V}',parP(O.ved)?.n||'la vedette')}
const faitOp=()=>{const O=S.op;return O?(O.g==='o'?L.OPERATIONS[O.i][1]:L.VEDETTES[O.i][1].replaceAll('{V}',parP(O.ved)?.n||'la vedette')):''};
function tourneOp(){const O=S.op;if(!O)return;
  if(O.ph==='annonce'&&now()>=O.ts){O.ph='signal';for(const a of agents())a.v++;dit('op',O)}
  else if(O.ph==='signal'&&now()>=O.ts+D.SIGNAL*1000){O.ph='bilan';O.nb=0;for(const a of agents()){if(a.op===O.n){gagne(a,1);O.nb++}a.v++}
    journal('Opération générale : '+faitOp(),O.nb);garde();dit('op',O);niveau()}
  else if(O.ph==='bilan'&&now()>=O.ts+(D.SIGNAL+D.BILAN)*1000){S.op=null;for(const a of agents())a.v++;garde();dit('op',null)}}
/* passer l'attente : le signal dans dix secondes */
function presse(){const O=S.op;if(O&&O.ph==='annonce'&&O.ts-now()>10e3){O.ts=now()+10e3;for(const a of agents())a.v++;dit('op',O)}}

/* ---------- le dévoilement final ---------- */
function classement(){return agents().slice().sort((a,b)=>b.e-a.e||b.ok-a.ok||a.nom.localeCompare(b.nom))}
function devoile(){if(S.fin&&!S.fin.fait)return false;const C=classement().filter(a=>a.e>0||a.ok>0||agents().length<=12).slice(0,12).reverse();if(!C.length)return false;
  const x=['meilleur'],pg=agents().slice().sort((a,b)=>b.pg-a.pg)[0],dm=agents().slice().sort((a,b)=>b.dm-a.dm)[0];if(pg&&pg.pg>=2)x.push('pigeon');if(dm&&dm.dm>=1)x.push('detective');x.push('merci');
  if(S.op){S.op=null;dit('op',null)}S.fin={t0:now(),o:C.map(a=>a.id),q:C.length>8?4:5,r:C.length>8?6:7,x,fait:0};S.dv=[];for(const a of agents())a.v++;garde();dit('fin',etapeFin());return true}
function etapeFin(){const F=S.fin;if(!F||F.fait)return null;let t=(now()-F.t0)/1000;if(t<9)return{ph:'intro',k:'i'};t-=9;const d=F.q+F.r,i=Math.floor(t/d);
  if(i<F.o.length){const a=S.A[F.o[i]],q=t-i*d<F.q;return{ph:q?'q':'r',k:(q?'q':'r')+i,a,rg:F.o.length-i}}t-=F.o.length*d;const j=Math.floor(t/11);
  if(j<F.x.length){const ph=F.x[j],a=ph==='meilleur'?classement()[0]:ph==='pigeon'?agents().slice().sort((a,b)=>b.pg-a.pg)[0]:ph==='detective'?agents().slice().sort((a,b)=>b.dm-a.dm)[0]:null;return{ph,k:ph,a}}return null}
let derFin='';
function tourneFin(){const F=S.fin;if(!F||F.fait)return;const e=etapeFin();if(!e){F.fait=1;derFin='';for(const a of agents())a.v++;garde();dit('fin',null);return}if(e.k!==derFin){derFin=e.k;dit('fin',e)}}

/* ---------- chaque seconde ---------- */
/* jeu : un jeu occupe un écran de la soirée. L'opération générale attend qu'il soit fini. */
function tic(jeu){const fin=S.fin&&!S.fin.fait;tourneOp();tourneFin();
  if(!fin)for(const a of agents())if(!a.m&&a.pro&&now()>=a.pro)donne(a);
  /* l'opération générale part toute seule, s'il y a du monde */
  if(REG.ops&&S.opT&&now()>=S.opT&&!S.op&&!fin){if(jeu)S.opT=now()+3*60e3;else if(agents().length>=3&&actifs(20).length>=2)lanceOp();else S.opT=now()+10*60e3}
  if(sale)garde()}

/* ---------- ce que voient les téléphones ---------- */
/* à tous : rien de secret ici */
function publique(){const N=agents().length,k=S.niv,O=S.op,fin=S.fin?(S.fin.fait?2:1):0;
  return{n:N,tot:S.tot,niv:k,nn:L.NIVEAUX[k],s0:k?Math.min(S.tot,seuil(k-1)):0,s1:k<SEUILS.length?seuil(k):0,ns:k<SEUILS.length?L.NIVEAUX[k+1]:'',
    op:O?{n:O.n,ph:O.ph,s:O.ph==='annonce'?sec(O.ts):O.ph==='signal'?sec(O.ts+D.SIGNAL*1000):sec(O.ts+(D.SIGNAL+D.BILAN)*1000)}:null,fin,dv:peutDevoiler()&&!S.fin?[S.dv.length]:null}}
/* les agents (pour désigner une victime), le classement par nom de code et les nouvelles. Les deux listes ne sont pas dans le même ordre. */
function liste(){const su=S.fin&&S.fin.fait;return{ag:agents().sort((a,b)=>a.n.localeCompare(b.n)).map(a=>[a.p,a.n,a.c]),cl:classement().map(a=>su?[a.nom,a.e,a.n]:[a.nom,a.e]),jr:S.J.slice(-8).map(j=>[j.t,j.x,j.e])}}
/* à un seul téléphone : sa mission */
function prive(a){const M=a.m,O=S.op,C=classement(),su=S.fin&&S.fin.fait;
  return{p:1,v:a.v,pn:a.p,nom:a.nom,e:a.e,ok:a.ok,gr:a.gr,rg:C.indexOf(a)+1,de:C.length,
    m:M?{n:M.n,k:M.k,ty:M.ty,e:M.e,at:sec(M.t+D.MINI*1000),ag:sec(M.t+D.MINI_GRILLE*1000),...(M.ty==='contact'?{i:M.i}:{})}:null,
    att:!M&&a.pro?sec(a.pro):0,jok:sec(a.jok),cons:a.cons?{i:a.cons.i}:null,
    op:O&&O.ph!=='bilan'?{n:O.n,ph:O.ph,s:O.ph==='annonce'?sec(O.ts):sec(O.ts+D.SIGNAL*1000),t:ordre(a),ok:a.op===O.n?1:0}:null,
    av:a.av.slice(-4),h:a.h.slice(-10),dv:S.dv.includes(a.id)?1:0,su:su?1:0}}
/* les agents dont la mission attend dans la chemise depuis un moment */
const nonLus=()=>agents().filter(a=>a.m&&!a.m.lu&&now()-a.m.t>40e3&&now()-a.m.t<20*60e3).length;
/* un indice pour le mur, sur une mission en cours depuis un moment */
function indice(){const C=actifs(40).filter(a=>a.m&&now()-a.m.t>180e3);if(!C.length)return'';const M=tire(C).m;return M.ty==='contact'?'Deux agents se cherchent : écoutez les phrases bizarres':'Un agent '+(L.cat.get(M.k)?.i||'prépare quelque chose')}

return{D,REG,SEUILS,sur:f=>sur.push(f),voit,agit,tic,publique,liste,prive,indice,nonLus,lanceOp,presse,devoile,etapeFin,faitOp,classement,besoin,
  regle(k,v){REG[k]=v;ecrit('mi_reg',JSON.stringify(REG));if(k==='ops')S.opT=v&&agents().length>=3?now()+D['OP_'+v][0]*60e3:0;garde();dit('liste')},
  neuve(){S=neuf();derFin='';garde();dit('neuve')},
  get S(){return S},get agents(){return agents()},garde}}
if(typeof module!=='undefined')module.exports=creeAgence;
