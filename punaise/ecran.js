/* Le défi Geopix : l'écran du jeu (une télé, un mur, ou une tablette posée au milieu de la table pour 2 à 4 joueurs).
   Une grande carte en relief, une question. Chacun pose sa punaise sur la carte de son téléphone (ou de sa tablette). « Stop ! » : la nuit
   tombe, un projecteur cherche, la réponse s'allume, puis les punaises tombent sur la carte, de la plus lointaine à la plus proche, et la caméra
   plonge sur les meilleures. 100 points dans le mille, moins quand on s'éloigne, un bonus pour le plus près. Ensuite : « Le savais-tu ? ».
   Trois manches (France, Europe, finale), des surprises (carte à l'envers, question de nuit, finale qui compte double), un joker par joueur.
   Personne à l'ordinateur : les téléphones lancent, passent et relancent.

   Les cartes, les questions et leur moteur d'affichage sont ceux de La France géante et de L'Europe géante (france/, europe/,
   lib/carte-geante/carte.js, chargé ici une fois par carte). Les règles de points sont dans regles.js, les textes dans textes.js,
   l'allure dans ecran.css. */
'use strict';
var CFG={sons:1,musique:1};   // lu par sons.js
{
const MUR=!!(window.ECRAN&&ECRAN.mur),URLP=new URLSearchParams(location.search),BANC=!!URLP.get('banc'),LIB='../lib/carte-geante/ico/';
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const TAU=Math.PI*2,borne=(v,a,b)=>Math.min(b,Math.max(a,v)),mel=(a,b,k)=>a+(b-a)*k,alea=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const doux=k=>k*k*(3-2*k),sortie=k=>1-Math.pow(1-k,3),ressort=k=>{k-=1;return k*k*(2.70158*k+1.70158)+1};
const rebond=k=>{const n=7.5625,d=2.75;return k<1/d?n*k*k:k<2/d?n*(k-=1.5/d)*k+.75:k<2.5/d?n*(k-=2.25/d)*k+.9375:n*(k-=2.625/d)*k+.984375};
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* espaces insécables du français */
const typo=t=>String(t||'').replace(/ ([!?;:»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/(\d) (points?|km|s)\b/g,'$1\u00a0$2');
const nb=n=>Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g,'\u00a0'),plur=(n,m)=>n+'\u00a0'+m+(n>1?'s':'');
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e};
const reel=()=>performance.now()/1000;
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('pu_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('pu_code',code)}

/* ---------- réglages (gardés d'une soirée à l'autre ; les trois premiers se changent aussi depuis un téléphone, dans le salon) ---------- */
const NMAX=12,ZMAX=3.2;
const MODES=[['France et Europe','deux'],['France','france'],['Europe','europe']];
const DUREES=[['Express',3],['Normale',4],['Grand soir',5]];                        // questions par manche (trois manches)
const PUBS=[['Famille','f'],['Enfants','e'],['Experts','x']];
const TEMPS=[20,30,45,15];                                                          // secondes pour poser sa punaise
const T_FIN=90,T_CLAS=8;
const REGL={c:0,d:1,p:0,t:0,s:1,m:1,b:1};try{Object.assign(REGL,JSON.parse(ls('pu_regl')||'{}'))}catch(e){}
for(const[k,n]of[['c',3],['d',3],['p',3],['t',4],['s',2],['m',2],['b',2]])REGL[k]=borne(REGL[k]|0,0,n-1);
for(const k of['c','d','p','t','s'])if(URLP.get(k)!=null)REGL[k]=+URLP.get(k)|0;
const garde=()=>{ls('pu_regl',JSON.stringify(REGL));CFG.sons=REGL.b;CFG.musique=REGL.m};garde();
const pub=()=>REGLES.PUBLICS[PUBS[REGL.p][1]],mode=()=>MODES[REGL.c][1],LECT=1;
const lecture=t=>Math.max(6,1.2+.5*String(t).trim().split(/\s+/).length)*LECT;

/* ---------- les deux cartes ---------- */
const C={};for(const nom of['france','europe']){const d=window['DEFI_'+nom.toUpperCase()],b='../'+nom+'/',K=d.P.carte;
  C[nom]={nom,b,titre:nom==='france'?'France':'Europe',QS:d.QS,TR:d.TR,inst:null,cv:null,pret:null,lieux:null,
    P:{...d.P,carte:{base:b+K.base,masques:b+K.masques,pentes:b+K.pentes,lumieres:b+K.lumieres,autour:{src:b+K.autour.src,boite:K.autour.boite}},ico:b+d.P.ico,vues:b+d.P.vues}}}
const image=src=>new Promise((ok,non)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>non(new Error('image '+src));i.src=src});
/* lib/carte-geante/carte.js ne sait montrer qu'une carte : on le lit une fois et on en fabrique un exemplaire par carte, chacun sur sa toile */
let fabrique=null;
function ouvre(nom){const M=C[nom];if(M.pret)return M.pret;return M.pret=(async()=>{
  if(!fabrique)fabrique=fetch('../lib/carte-geante/carte.js').then(r=>{if(!r.ok)throw new Error('carte.js');return r.text()}).then(t=>new Function(t+'\n;return CARTE'));
  const f=await fabrique,cv=el('canvas','carte');$('cartes').append(cv);M.cv=cv;M.inst=f();M.P.banc=BANC;await M.inst.init(cv,M.P);
  /* où est la mer, où est le pays : une petite image, lue une fois (rouge : mer, vert : dans le pays) */
  try{const im=await image('cartes/'+nom+'-lieux.png'),k=el('canvas');k.width=k.height=256;const x=k.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,256,256);M.lieux=x.getImageData(0,0,256,256).data}catch(e){}
  return M})()}
function lieu(M,x,y){if(!M.lieux||x<0||x>=1||y<0||y>=1)return'';const i=((y*256|0)*256+(x*256|0))*4;return M.lieux[i]>127?'mer':M.nom==='france'&&M.lieux[i+1]<128?'etr':''}
let A=null,E=null,AV=null,avT=0;   // la carte montrée, son état (nuit, projecteur…), et celle qu'on quitte pendant un fondu

/* ---------- joueurs ---------- */
const J=new Map(),PARTIS=new Map();let relaisOk=-1;
const S={ph:'charge',k:1,d:{}};                 // l'étape en cours : nom, numéro (les téléphones le renvoient), données
const SC={L:null,t:0,passe:null,P:[],rev:null,q:null,plan:null,manche:0,feu:0,cam:{z:1,x:.5,y:.5}};
const G={departA:0,vainq:null,prix:[],gage:null,dern:null};
const tousJ=()=>[...J.values()].sort((a,b)=>a.arr-b.arr),la=()=>tousJ().filter(p=>!p.abs),classes=(L=tousJ())=>L.slice().sort((a,b)=>b.sc-a.sc||a.arr-b.arr);
const coul=p=>COULEURS[p.c][1],initiale=p=>(p.n.trim()[0]||'?').toUpperCase();
const lum=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255},clair=h=>lum(h)>.62,sombre=h=>lum(h)<.3;
function neuf(p){Object.assign(p,{sc:0,gm:0,jk:1,pin:null,val:false,ju:false,res:null,st:{mille:0,mer:0,pres:0,best:null,pire:null}});return p}
function nouveau(id,n){return neuf({id,n,c:0,cd:-1,vu:reel(),arr:reel(),cl:null,ack:0,pret:false,abs:false,envoye:0,su:0,essai:null,pt:0,ptA:0})}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Joueur';
function couleurLibre(c,id){const prises=new Set(tousJ().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=reel();let p=J.get(m.id),arrive=false;
  if(!p){if(J.size>=NMAX){const v=tousJ().find(q=>q.abs);if(v)part(v);else{cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'clap',ti:'La salle est pleine',tx:'Douze joueurs au plus. Tu entreras dès qu’une place se libère.',k:0}),{qos:0});return}}
    p=PARTIS.get(m.id);if(p){PARTIS.delete(m.id);p.abs=false;p.pret=false}else{p=nouveau(m.id,nettoieNom(m.n));if(S.ph!=='attente'){const L=la();p.sc=L.length?Math.min(...L.map(q=>q.sc)):0}}
    p.c=couleurLibre(borne(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);arrive=true;SON.entree()}
  if(cl)p.cl=cl;p.vu=T;if(p.abs){p.abs=false;arrive=true}
  if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(borne(m.c|0,0,COULEURS.length-1),p.id);arrive=true}
  if(typeof m.n==='string'){const n=nettoieNom(m.n);if(n!==p.n){p.n=n;arrive=true}}
  if(typeof m.t==='number'){p.pt=m.t;p.ptA=T}
  let change=false;if(Array.isArray(m.x))for(const x of m.x.slice(0,24)){if(!Array.isArray(x)||!(x[0]>p.ack))continue;p.ack=x[0];change=true;geste(p,x[1]|0,String(x[2]||''),x[3])}
  if(arrive||change)sale=true;
  if(change||arrive||T-p.envoye>(S.ph==='question'?.5:.9))envoie(p)}
function part(p){J.delete(p.id);if(S.ph!=='attente')PARTIS.set(p.id,p);sale=true}
const point=v=>Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==='number'&&x>=0&&x<=1)?[+v[0].toFixed(4),+v[1].toFixed(4)]:null;
/* un geste venu d'un téléphone : k = numéro de l'étape qu'il voyait */
function geste(p,k,a,b){
  if(a==='P'){if(S.ph==='attente')p.pret=!!b;return}
  if(a==='R'){if(S.ph==='attente'){const c={c:'c',d:'d',p:'p'}[b];if(c){REGL[c]=(REGL[c]+1)%3;garde();G.departA=0;barre();if(c==='c')vitrine()}}return}
  if(a==='N'){if(S.ph==='fin'&&S.d.go)S.d.go();return}
  if(a==='S'){if(k===S.k)p.su=1;return}
  const Q=SC.q;
  if(a==='X'){const v=point(b);if(!v)return;if(S.ph==='attente'){p.essai=v;p.essaiK=0;anime(p,{essaiK:1},.5,rebond);return}
    if(Q&&Q.ouvert&&!p.val&&(k===S.k&&S.ph==='question'||S.ph==='stop'&&k===S.k-1))p.pin=v;return}
  if(!Q||!Q.ouvert||!(k===S.k&&S.ph==='question'||S.ph==='stop'&&k===S.k-1))return;
  if(a==='J'){if(p.jk&&!p.val)p.ju=!!b}
  else if(a==='V'){if(p.pin&&!p.val){p.val=true;SON.valide()}}}

/* ---------- ce que voit un téléphone ---------- */
const reglTel=()=>[MODES[REGL.c][0],DUREES[REGL.d][0],PUBS[REGL.p][0]];
function envoie(p){if(!p.cl||!p.cl.connected)return;const T=p.envoye=reel(),L=classes(),rg=L.indexOf(p)+1,Q=SC.q,
    m={ph:'clap',k:S.k,e:+T.toFixed(3),ack:p.ack,co:p.c,sc:p.sc,rg,nj:J.size,jk:p.jk};
  const suite=()=>{if(S.d.su){m.su=1;m.sv=p.su;m.ns=la().filter(q=>q.su).length;m.nl=la().length}},rang=rg===1?'1er':rg+'e';
  if(S.ph==='attente'||S.ph==='charge'){m.ph='att';m.pr=p.pret?1:0;m.npr=la().filter(q=>q.pret).length;m.np=la().length;m.R=reglTel();m.d=G.departA?+Math.max(0,G.departA-SC.t).toFixed(1):0;m.ca=A?A.nom:'france';m.kc=A?A.P.km:1200;m.pin=p.essai}
  else if(S.ph==='intro'){m.ti='C’est parti !';m.tx='Tout se passe sur le grand écran. Garde ton téléphone en main.'}
  else if(S.ph==='manche'||S.ph==='carte'||S.ph==='surprise'){m.ti=S.d.ti;m.tx=S.d.tx;m.gros=S.d.gros||''}
  else if(S.ph==='question'){m.ph='jeu';m.ca=Q.carte;m.kc=C[Q.carte].P.km;m.nu=Q.nu?1:0;m.env=Q.env?1:0;m.q=Q.q.q;m.cat=Q.cat;m.ic=Q.ico;m.im=Q.img;m.i=Q.num;m.tot=Q.tot;m.re=+Math.max(0,Q.fin-SC.t).toFixed(2);m.D=Q.D;m.x2=Q.dbl?1:0;
    m.ju=p.ju?1:0;m.pin=p.pin;m.va=p.val?1:0;m.nv=la().filter(q=>q.val).length;m.np=la().length}
  else if(S.ph==='stop'||S.ph==='cherche'||S.ph==='reponse'){m.ti=S.ph==='stop'?'Stop !':'Regarde l’écran';m.tx=p.pin?(S.ph==='reponse'?'Les punaises tombent…':'Ta punaise est partie.'):'Tu n’as pas posé de punaise cette fois.';m.vib=S.ph==='stop'?1:0}
  else if(S.ph==='savais'){const r=p.res,V=SC.rev;m.ph='rep';m.ca=Q.carte;m.kc=C[Q.carte].P.km;m.r0=+REGLES.rayon(Q.carte,Q.q.type,100,pub().k).toFixed(1);m.q=Q.q.court||Q.q.q;m.rp=Q.q.rep;m.ty=Q.q.type;m.a=Q.foyer;m.fo=Q.forme;m.info=Q.q.info;m.x2=Q.dbl?1:0;m.np=V?V.res.length:0;
    if(r){m.pin=[r.x,r.y];m.pr=r.pr.map(v=>+v.toFixed(4));m.km=+r.km.toFixed(1);m.pts=r.pts;m.bon=r.bonus;m.tt=r.total;m.rq=r.rg;m.mi=r.mille?1:0;m.de=r.dedans?1:0;m.no=r.note;m.j2=r.x2?1:0}
    suite()}
  else if(S.ph==='ramasse'){m.ti=S.d.ti||'';m.tx=S.d.tx||''}
  else if(S.ph==='classement'){m.gros=rang+' sur '+J.size;m.ti=plur(p.sc,'point');m.tx=L[0]===p?(J.size>1?'Tu mènes la partie.':'Continue comme ça.'):'À '+plur(L[0].sc-p.sc,'point')+' de '+L[0].n+'.';suite()}
  else if(S.ph==='fin'){m.ph='fin';m.gros=plur(p.sc,'point');m.ti=G.vainq===p&&J.size>1?'Tu as gagné !':J.size>1?rang+' sur '+J.size:'Partie finie';m.tx=p.titre||'';m.ic=p.titreIco||'';m.px=G.prix.filter(x=>x.p===p).map(x=>x.t);if(G.dern===p&&G.gage)m.gage=G.gage}
  p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const tous=()=>{for(const p of J.values())envoie(p)};
function etape(ph,d){S.ph=ph;S.k++;S.d=d||{};for(const p of J.values())p.su=0;document.body.dataset.ph=ph;sale=true;tous();if(window.GEOGAME&&GEOGAME.maj)GEOGAME.maj()}

/* ---------- attendre et animer, sur l'horloge du jeu ---------- */
let attentes=[],tweens=[],GEN=0,VIT=+(URLP.get('vit')||1),DPR=1,QUAL=1,pret=false,tReel=0,sale=true;
const att=s=>new Promise(r=>attentes.push({t:SC.t+s,r}));
function anime(o,cibles,dur,ease,retard,pas){return new Promise(r=>tweens.push({o,cibles,dep:null,t0:SC.t+(retard||0),dur:Math.max(.001,dur),ease:ease||doux,r,pas}))}
function avance(){
  for(let i=attentes.length-1;i>=0;i--){const a=attentes[i];if(SC.t>=a.t){attentes.splice(i,1);a.r()}}
  for(let i=tweens.length-1;i>=0;i--){const w=tweens[i];if(SC.t<w.t0)continue;if(!w.dep){w.dep={};for(const k in w.cibles)w.dep[k]=w.o[k]}
    const k=Math.min(1,(SC.t-w.t0)/w.dur),e=w.ease(k);for(const c in w.cibles)w.o[c]=mel(w.dep[c],w.cibles[c],e);if(w.pas)w.pas(e);if(k>=1){tweens.splice(i,1);w.r()}}}
/* une pause de s secondes, écourtée dès que tous les joueurs présents ont touché « Suite » sur leur téléphone */
async function pause(s){const fin=SC.t+s;S.d.su=1;tous();while(SC.t<fin){await att(.2);const L=la();if(L.length&&L.every(p=>p.su))break}}

/* ---------- mise en place selon la taille de l'écran ---------- */
const cv2=$('dessus'),dx=cv2.getContext('2d'),HT={el:$('haut')};
for(const[k,s]of[['cat','.cat'],['num','.num'],['ico','.ico'],['h','h2'],['p','.mots p'],['chrono','.chrono'],['arc','.arc'],['sec','.chrono b'],['savais','.savais'],['info','.savais p'],['vue','.savais figure'],['vimg','.savais img'],['aide','.aide']])HT[k]=HT.el.querySelector(s);
function calcule(){
  /* écran large (télé, tablette couchée) : la carte prend toute la hauteur, à droite, et les textes vont dans une colonne à gauche, sur la mer.
     Sinon (tablette debout ou presque carrée) : un bandeau en haut, la carte dessous, les joueurs en une ligne tout en bas. */
  const W=innerWidth,H=innerHeight,u=Math.min(W,H)/100,m=1.6*u,c=A.P.cadre,cw=c[2]-c[0],ch=c[3]-c[1],large=W/H>=1.25;let zone,ech,col;
  if(large){ech=Math.min((H-2*m)/ch,W*.62/cw);const lw=cw*ech;zone={x:W-m-lw,y:(H-ch*ech)/2,w:lw,h:ch*ech};col={x:m,y:m,w:W-lw-3*m,h:H-2*m}}
  else{const hP=Math.max(27*u,H*.2),hB=7.5*u;ech=Math.min((W-2*m)/cw,(H-hP-hB-3*m)/ch);zone={x:(W-cw*ech)/2,y:2*m+hP+(H-hP-hB-3*m-ch*ech)/2,w:cw*ech,h:ch*ech};col={x:m,y:m,w:W-2*m,h:hP}}
  /* ce qu'on voit de la carte, textes exclus : là où peuvent se poser panneau et étiquettes */
  const vis=large?{x:col.x+col.w+m,y:m,w:W-col.x-col.w-2*m,h:H-2*m}:{x:m,y:col.y+col.h+m,w:W-2*m,h:H-col.h-7.5*u-3*m};
  return{W,H,ex:1,u,m,dpr:Math.min(1.5,window.devicePixelRatio||1)*QUAL,large,zone,col,vis,ech0:ech,ech,zx:zone.x+zone.w/2,zy:zone.y+zone.h/2,cx:zone.x+zone.w/2,cy:zone.y+zone.h/2}}
const pivot=()=>{const c=A.P.cadre;return[(c[0]+c[2])/2,(c[1]+c[3])/2]};
function monte(){
  if(!A)return;DPR=Math.min(2,window.devicePixelRatio||1);const L=SC.L=calcule(),cv=A.cv;cv.width=Math.round(L.W*L.dpr);cv.height=Math.round(L.H*L.dpr);cv2.width=Math.round(L.W*DPR);cv2.height=Math.round(L.H*DPR);
  document.documentElement.style.setProperty('--u',L.u+'px');document.body.classList.toggle('large',L.large);document.body.classList.toggle('etroit',!L.large);document.body.classList.toggle('mince',L.large&&L.col.w<58*L.u);
  const s=$('col').style;s.left=L.col.x+'px';s.top=L.col.y+'px';s.width=L.col.w+'px';s.height=L.large?L.col.h+'px':'';s.minHeight=L.large?'':L.col.h+'px';
  const t=$('tampon').style;t.left=(L.vis.x+L.vis.w/2)+'px';t.top=L.zy+'px';t.setProperty('--hy',(L.vis.y+7*L.u)+'px');A.inst.pose(L);camera();if(SC.rev)prepare(SC.rev);ajuste();sale=true}
/* la caméra : z = 1 et le centre du cadre au milieu de la zone, ou un grossissement centré sur un point de la carte */
function camera(){const L=SC.L,K=SC.cam,pv=pivot();if(!L)return;L.ech=L.ech0*K.z;L.cx=L.zx-(K.x-pv[0])*L.ech*(K.z>1.001?1:0);L.cy=L.zy-(K.y-pv[1])*L.ech*(K.z>1.001?1:0)}
const ecr=p=>A.inst.versEcran(p[0],p[1]);
/* la même chose pour une caméra donnée (celle de la fin du zoom), carte à l'endroit */
function ecrCam(K,p){const L=SC.L,pv=pivot(),e=L.ech0*K.z,z=K.z>1.001?1:0;return[L.zx-(K.x-pv[0])*e*z+(p[0]-pv[0])*e,L.zy-(K.y-pv[1])*e*z+(p[1]-pv[1])*e]}
const px=km=>km/A.P.km*SC.L.ech;
function active(nom){const M=C[nom];if(A&&A!==M){AV=A;avT=tReel}A=M;E=M.inst.E;for(const X of Object.values(C))if(X.cv)X.cv.classList.toggle('vu',X===M);SC.cam={z:1,x:pivot()[0],y:pivot()[1]};monte()}
function jour(){E.nuit=0;E.zone=0;E.spot.i=0;E.phare.i=0;E.angle=0;E.sombre=0;E.nuages=0;E.aube=0;E.fleuves=0}

/* ---------- textes : le carton de la question, la colonne des joueurs, le tampon ---------- */
function haut(o){
  HT.cat.textContent=typo(o.cat);HT.num.textContent=typo(o.num);HT.h.textContent=typo(o.titre);HT.p.textContent=typo(o.texte);HT.p.hidden=!o.texte;HT.aide.textContent=typo(o.aide);HT.aide.hidden=!o.aide;
  const src=o.img||o.ico||'';if(src){if(HT.ico.dataset.src!==src){HT.ico.dataset.src=src;HT.ico.src=src}HT.ico.classList.toggle('drapeau',!!o.img);HT.ico.hidden=false}else HT.ico.hidden=true;
  HT.chrono.hidden=!o.chrono;HT.savais.hidden=!o.info;HT.info.textContent=typo(o.info);if(o.vue){HT.vimg.src=o.vue;HT.vue.hidden=false}else HT.vue.hidden=true;
  HT.el.className='carton vu '+(o.mode||'annonce');ajuste();if(HT.el.animate&&!BANC)HT.el.querySelector('.corps').animate([{opacity:0,transform:'translateY(.8vmin)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})}
/* le texte rétrécit jusqu'à tenir dans la place du carton */
function ajuste(){const e=HT.el,L=SC.L;if(!L||!e.classList.contains('vu'))return;const max=L.large?L.col.h*(e.classList.contains('reponse')?.62:.5):L.col.h;let k=1;for(;;){e.style.setProperty('--k',k);if(e.scrollHeight<=max+1||k<=.55)break;k-=.05}}
function cache(){HT.el.classList.remove('vu');$('tableau').classList.remove('vu')}
let tT=0;function tampon(t,cl){const e=$('tampon');e.textContent=typo(t);e.className='vu '+(cl||'');tT=SC.t+1.7}
function pion(p,petit){const i=el('i','pion'+(petit?' petit':''),initiale(p));i.style.setProperty('--c',coul(p));if(sombre(coul(p)))i.classList.add('sombre');return i}
const kmTxt=r=>r.dedans?'dedans\u00a0!':r.mille?'dans le mille\u00a0!':nb(Math.max(1,r.km))+'\u00a0km';
/* la colonne : pendant la question, qui a validé ; à la réponse, les punaises tombées, de la plus proche à la plus lointaine */
function majCote(){const e=$('cote'),V=SC.rev,rev=V&&(S.ph==='reponse'||S.ph==='savais');e.className=(rev?'res':'')+(la().length>7?' serre':'');
  if(rev){const L=V.res.filter(r=>r.pose),sans=V.fini?la().filter(p=>!p.res):[];
    e.replaceChildren(...L.map(r=>{const d=el('div','ligne'+(r.mille?' mille':'')+(r.bonus&&V.fini?' premier':'')+(r.neuf?' neuf':''));r.neuf=false;const n=el('span','nom',r.p.n);
      const note=[r.bonus&&V.fini?'le plus près\u00a0: +'+REGLES.BONUS:'',r.x2?'joker ×2':'',r.note==='mer'?'à l’eau':r.note==='etr'?'à l’étranger':''].filter(Boolean).join(' · ');if(note)n.append(el('small','',note));
      d.append(el('em','',r.rg),pion(r.p),n,el('span','km',kmTxt(r)),el('b','','+'+r.total));return d}),
      ...sans.map(p=>{const d=el('div','ligne sans');d.append(el('em','','–'),pion(p),el('span','nom',p.n),el('span','km','pas de punaise'),el('b','','0'));return d}));return}
  if(S.ph==='attente'||S.ph==='fin'||S.ph==='classement'||S.ph==='charge'){e.replaceChildren();return}
  const q=S.ph==='question';e.replaceChildren(...classes(la()).map(p=>{const d=el('div','ligne'+(q&&p.val?' valide':''));d.append(pion(p),el('span','nom',p.n),el('span','etat',q?(p.val?'punaise posée':''):''),el('b','',nb(p.sc)));return d}))}
function majSalon(){const e=$('s_joueurs'),L=la();e.replaceChildren(...L.map(p=>{const d=el('div','joueur'+(p.pret?' pret':''));d.append(pion(p),el('span','',p.n));return d}));
  const n=L.length,pr=L.filter(p=>p.pret).length;$('s_etat').textContent=typo(!n?'En attente du premier joueur…':G.departA?'C’est parti dans '+Math.max(1,Math.ceil(G.departA-SC.t))+'…':pr<n?plur(pr,'joueur')+' sur '+n+' : touchez « Je suis prêt » sur vos téléphones.':'Tout le monde est prêt !');
  $('s_code').textContent='Partie '+code}
let QRcle='';function qr(){const r=URLP.get('relais'),u=new URL('m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk),location.href).href;if(u===QRcle)return;QRcle=u;window.__lien=u;
  const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),m=2,k=$('qr'),c=8;k.width=k.height=(n+m*2)*c;const x=k.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,k.width,k.width);x.fillStyle='#071426';
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect((j+m)*c,(i+m)*c,c,c)}

/* ---------- la réponse : ce qui se prépare une fois (cadrage de la caméra, panneau, côté des étiquettes, zone éclairée) ---------- */
function prepare(V){
  const L=SC.L,u=L.u,q=V.q,M=V.M,k=pub().k,km=M.P.km,pv=pivot(),vis=L.vis;
  /* les punaises « proches » : celles que la caméra va cadrer avec la réponse */
  const R25=REGLES.rayon(M.nom,q.type,25,k);V.res.forEach((r,i)=>{r.pres=r.km<=R25*1.15||i<3&&r.km<=R25*2.6});
  let[x0,y0,x1,y1]=REGLES.boite(q,M.TR);for(const r of V.res)if(r.pres){x0=Math.min(x0,r.x);x1=Math.max(x1,r.x);y0=Math.min(y0,r.y);y1=Math.max(y1,r.y)}
  const min=REGLES.rayon(M.nom,q.type,50,k)/km*1.1;let bw=Math.max(x1-x0,min),bh=Math.max(y1-y0,min),z=Math.min(vis.w*.58/(bw*L.ech0),vis.h*.52/(bh*L.ech0),ZMAX);
  V.cam=z<1.3?{z:1,x:pv[0],y:pv[1]}:{z,x:(x0+x1)/2+(L.zx-(vis.x+vis.w/2))/(L.ech0*z),y:(y0+y1)/2-2.5*u/(L.ech0*z)+(L.zy-(vis.y+vis.h/2))/(L.ech0*z)};
  if(V.cam.z===1)for(const r of V.res)r.pres=true;
  const K=V.cam,e=p=>ecrCam(K,p);
  /* le panneau du nom : au-dessus de la réponse, sinon dessous */
  dx.font=`800 ${3*u}px Overpass,sans-serif`;const lignes=coupe(dx,q.rep,30*u),w=Math.max(...lignes.map(l=>dx.measureText(l).width))+3.6*u,h=lignes.length*3.5*u+1.8*u;
  const f=e(V.f),haut0=q.type==='lieu'?f[1]-7.6*u:Math.min(e([x0,REGLES.boite(q,M.TR)[1]])[1],f[1])-1.6*u,bas0=q.type==='lieu'?f[1]+1.6*u:e([x0,REGLES.boite(q,M.TR)[3]])[1]+1.6*u;
  let sy=haut0-h/2,dessous=false;if(sy-h/2<vis.y+.5*u){sy=bas0+h/2;dessous=true}
  V.sign={lignes,w,h,dx:borne(f[0],vis.x+w/2+u,vis.x+vis.w-w/2-u)-f[0],dy:borne(sy,vis.y+h/2+.5*u,vis.y+vis.h-h/2-.5*u)-f[1],dessous};
  /* les étiquettes : toutes si l'on est peu nombreux, sinon les cinq plus proches et la plus lointaine ; chacune du côté où elle gêne le moins */
  const n=V.res.length,S0={x:f[0]+V.sign.dx-w/2,y:f[1]+V.sign.dy-h/2,w,h},poses=[];dx.font=`700 ${2.1*u}px Overpass,sans-serif`;
  V.res.forEach((r,i)=>{r.lab=n<=8||i<5||i===n-1;const t=e([r.x,r.y]);r.ex=t[0];r.ey=t[1]});
  const R=1.6*u,touche=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  for(const r of V.res){if(!r.lab)continue;r.t1=r.p.n;r.t2=kmTxt(r);const w1=dx.measureText(r.t1).width,w2=dx.measureText(' '+r.t2).width,lw=w1+w2+2.2*u,lh=3.3*u,hy=r.ey-3.75*R;let best=null;
    [[r.ex+R+.6*u,hy-lh/2],[r.ex-R-.6*u-lw,hy-lh/2],[r.ex-lw/2,r.ey+.8*u],[r.ex-lw/2,hy-R-lh-.5*u]].forEach(([x,y],j)=>{const b={x,y,w:lw,h:lh};let s=j*.4;
      if(x<vis.x||x+lw>vis.x+vis.w||y<vis.y||y+lh>vis.y+vis.h)s+=30;if(touche(b,S0))s+=20;for(const o of poses)if(touche(b,o))s+=12;
      for(const o of V.res)if(o!==r&&touche(b,{x:o.ex-R,y:o.ey-4.8*R,w:2*R,h:4.8*R}))s+=4;if(touche(b,{x:f[0]-2*u,y:f[1]-8*u,w:4*u,h:8*u}))s+=6;if(!best||s<best.s)best={s,b}});
    r.lx=best.b.x-r.ex;r.ly=best.b.y-r.ey;r.lw=lw;r.lh=lh;r.w1=w1;poses.push(best.b)}
  /* le panneau gêne-t-il une punaise proche ? Il s'effacera avant qu'elle tombe (le nom reste écrit dans le carton) */
  V.gene=V.res.some(r=>r.pres&&touche({x:r.ex-R-u,y:r.ey-5.6*R,w:2*R+2*u,h:5.6*R+u},S0));
  /* ce que la carte éclaire comme en plein jour */
  M.inst.eclaire(c=>{c.filter='blur(5px)';c.beginPath();
    if(q.type==='lieu'){c.arc(V.f[0],V.f[1],R25/km,0,TAU);c.fill()}
    else if(q.type==='fleuve'){V.g.pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineWidth=2*REGLES.rayon(M.nom,q.type,50,k)/km;c.stroke()}
    else{for(const a of V.g.an){a.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath()}c.lineWidth=2*REGLES.rayon(M.nom,q.type,60,k)/km;c.fill();c.stroke()}
    c.filter='none'})}
function coupe(c,t,max){const mots=[];for(const m of t.split(' '))m.split(/(?<=-)/).forEach((x,i)=>mots.push([i?'':' ',x]));const L=[];let l='';
  for(const[sp,x]of mots){const e=l?l+sp+x:x;if(l&&c.measureText(e).width>max){L.push(l);l=x}else l=e}if(l)L.push(l);return L}

/* ---------- dessin par-dessus la carte ---------- */
const rectRond=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
const fonce=(h,k)=>{const n=parseInt(h.slice(1),16);return`rgb(${(n>>16)*k|0},${(n>>8&255)*k|0},${(n&255)*k|0})`};
/* une punaise : la pointe en (x, y), une aiguille, une tête ronde à la couleur du joueur avec son initiale. k : la chute, de 0 (en l'air) à 1 (plantée) */
function punaise(c,x,y,R,col,txt,k,o){o=o||{};const u=SC.L.u,a=(o.a==null?1:o.a)*Math.min(1,k*4),h=(1-k)*38*u,ty=y-h,hy=ty-2.75*R;if(a<=.01)return;
  c.globalAlpha=a*.42*Math.min(1,.35+k);c.beginPath();c.ellipse(x+(1-k)*7*u+.5*R,y+.12*R,R*(.55+.45*k),R*.3*(.55+.45*k),0,0,TAU);c.fillStyle='#000';c.fill();c.globalAlpha=a;
  c.beginPath();c.moveTo(x,ty);c.lineTo(x,hy);c.lineWidth=.3*R;c.strokeStyle='#1b2430';c.stroke();c.lineWidth=.14*R;c.strokeStyle='#dfe7f1';c.stroke();
  const g=c.createRadialGradient(x-R*.38,hy-R*.42,R*.08,x,hy,R*1.05);g.addColorStop(0,'#fff');g.addColorStop(.28,col);g.addColorStop(1,fonce(col,.62));
  c.beginPath();c.arc(x,hy,R,0,TAU);c.fillStyle=g;c.fill();c.lineWidth=.16*R;c.strokeStyle=clair(col)?'#3a3320':'#fff';c.globalAlpha=a*.9;c.stroke();c.globalAlpha=a;
  if(o.etoile){c.fillStyle='#5c3d00';etoile(c,x,hy,R*.62)}else{c.fillStyle=clair(col)?'#221a08':'#fff';c.font=`800 ${1.25*R}px Overpass,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,hy+.09*R)}
  if(o.x2){c.fillStyle='#ff8a1f';c.beginPath();c.arc(x+R*.85,hy+R*.75,R*.58,0,TAU);c.fill();c.fillStyle='#fff';c.font=`800 ${.72*R}px Overpass,sans-serif`;c.fillText('×2',x+R*.85,hy+R*.8)}
  if(o.cr>0.01){c.save();c.translate(x,hy-R*1.05);c.scale(o.cr,o.cr);couronne(c,R*.95);c.restore()}
  c.globalAlpha=1}
function etoile(c,x,y,r){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,l=i%2?r*.45:r;c[i?'lineTo':'moveTo'](x+Math.cos(a)*l,y+Math.sin(a)*l)}c.closePath();c.fill()}
function couronne(c,r){c.beginPath();c.moveTo(-r,0);c.lineTo(-r*1.1,-r*.95);c.lineTo(-r*.5,-r*.45);c.lineTo(0,-r*1.2);c.lineTo(r*.5,-r*.45);c.lineTo(r*1.1,-r*.95);c.lineTo(r,0);c.closePath();c.fillStyle='#ffd24a';c.fill();c.lineWidth=r*.12;c.strokeStyle='#5c3d00';c.lineJoin='round';c.stroke()}
function jeton(c,x,y,t,col,u){c.font=`800 ${1.7*u}px Overpass,sans-serif`;const w=c.measureText(t).width+1.5*u;rectRond(c,x-w/2,y-1.25*u,w,2.5*u,1.25*u);c.fillStyle='rgba(7,20,38,.9)';c.fill();c.lineWidth=.22*u;c.strokeStyle=col;c.stroke();c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+.12*u)}
function etiquette(c,x,y,r,a,u){c.globalAlpha=a;rectRond(c,x,y,r.lw,r.lh,r.lh/2);c.fillStyle='rgba(7,20,38,.92)';c.fill();c.lineWidth=.26*u;c.strokeStyle=coul(r.p);c.stroke();
  c.font=`700 ${2.1*u}px Overpass,sans-serif`;c.textAlign='left';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(r.t1,x+1.1*u,y+r.lh/2+.12*u);c.fillStyle=r.mille||r.dedans?'#ffd24a':'#a9c4e6';c.fillText(' '+r.t2,x+1.1*u+r.w1,y+r.lh/2+.12*u);c.globalAlpha=1}
function dessus(){
  const c=dx,L=SC.L,u=L.u;c.setTransform(DPR,0,0,DPR,0,0);c.clearRect(0,0,L.W,L.H);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.lineJoin=c.lineCap='round';const R=1.6*u;
  if(S.ph==='attente'){   /* dans le salon : les punaises d'essai des joueurs, avec leur prénom */
    c.font=`700 ${2.1*u}px Overpass,sans-serif`;for(const p of la()){if(!p.essai)continue;const[x,y]=ecr(p.essai);punaise(c,x,y,R,coul(p),initiale(p),p.essaiK);
      const r={p,t1:p.n,t2:'',w1:c.measureText(p.n).width,lh:3.3*u};r.lw=r.w1+2.2*u;etiquette(c,x+R+.6*u,y-3.75*R-r.lh/2,r,Math.min(1,p.essaiK*2),u)}}
  const V=SC.rev;if(V&&V.a>.01){const q=V.q,M=V.M,k=pub().k,f=ecr(V.f);
    /* la cible : les cercles du barème (100, 50 et 25 points) autour d'un lieu, le tracé d'un fleuve, le contour d'une zone */
    if(q.type==='lieu'&&V.an>.01){c.save();c.globalAlpha=V.a*Math.min(1,V.an);c.translate(f[0],f[1]);const s=.55+.45*V.an;c.scale(s,s);
      [[25,'#e8a468'],[50,'#eef3f8'],[100,'#ffd24a']].forEach(([n,col])=>{const r=px(REGLES.rayon(M.nom,'lieu',n,k));c.beginPath();c.arc(0,0,r,0,TAU);if(n===100){c.fillStyle='rgba(255,210,74,.2)';c.fill()}c.strokeStyle='rgba(4,12,24,.6)';c.lineWidth=.75*u;c.stroke();c.strokeStyle=col;c.lineWidth=.36*u;if(n<100)c.setLineDash([1.2*u,1.1*u]);c.stroke();c.setLineDash([])});
      [[25,'#e8a468'],[50,'#eef3f8']].forEach(([n,col])=>{const r=px(REGLES.rayon(M.nom,'lieu',n,k));jeton(c,Math.cos(.7)*r,Math.sin(.7)*r,n+' pts',col,u)});c.restore()}
    if(q.type==='zone'&&V.an>.01){c.globalAlpha=V.a*Math.min(1,V.an);c.beginPath();for(const a of V.g.an){a.forEach((p,i)=>{const e=ecr(p);i?c.lineTo(e[0],e[1]):c.moveTo(e[0],e[1])});c.closePath()}
      c.fillStyle='rgba(255,210,74,.16)';c.fill();c.strokeStyle='rgba(4,12,24,.6)';c.lineWidth=1.0*u;c.stroke();c.strokeStyle='#ffd24a';c.lineWidth=.5*u;c.stroke()}
    if(q.type==='fleuve'&&V.riv>.001){c.globalAlpha=V.a;const P=V.g.pts.map(ecr);let len=0;for(let i=1;i<P.length;i++)len+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.setLineDash([len*V.riv,len*2]);
      for(const[w,col]of[[1.5*u,'rgba(4,20,48,.75)'],[.95*u,'#2f9bff'],[.3*u,'#e6f6ff']]){c.lineWidth=w;c.strokeStyle=col;c.stroke()}c.setLineDash([])}
    /* les traits vers la réponse, puis les punaises (les plus basses devant), puis les étiquettes */
    const poses=V.res.filter(r=>r.k>.001);
    for(const r of poses){if(r.li<=.01||r.dedans)continue;const a=ecr([r.x,r.y]),b=ecr(r.pr),t=r.li;c.globalAlpha=V.a*.9;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(mel(a[0],b[0],t),mel(a[1],b[1],t));c.setLineDash([.9*u,.9*u]);c.lineWidth=.42*u;c.strokeStyle='rgba(4,12,24,.55)';c.stroke();c.lineWidth=.24*u;c.strokeStyle=r.bonus&&V.fini?'#ffd24a':'#fff';c.stroke();c.setLineDash([])}
    if(q.type==='lieu'&&V.pin>.001)punaise(c,f[0],f[1],1.75*u,'#ffc83a','',V.pin,{a:V.a,etoile:1});
    for(const r of poses.slice().sort((a,b)=>a.y-b.y)){const e=ecr([r.x,r.y]);r.sx=e[0];r.sy=e[1];punaise(c,e[0],e[1],R,coul(r.p),initiale(r.p),r.k,{a:V.a,x2:r.x2,cr:r.cr})}
    for(const r of poses)if(r.lab&&r.et>.01)etiquette(c,r.sx+r.lx,r.sy+r.ly,r,V.a*r.et,u);
    /* le panneau du nom de la réponse */
    const G0=V.sign;if(G0&&V.sg>.01){c.save();c.globalAlpha=V.a*Math.min(1,V.sg*1.5);c.translate(f[0]+G0.dx,f[1]+G0.dy);c.scale(V.sg,V.sg);const w=G0.w,h=G0.h;
      c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=1.6*u;c.shadowOffsetY=.5*u;rectRond(c,-w/2,-h/2,w,h,1.1*u);c.fillStyle='#fff';c.fill();c.shadowColor='transparent';
      rectRond(c,-w/2+.42*u,-h/2+.42*u,w-.84*u,h-.84*u,.75*u);c.lineWidth=.5*u;c.strokeStyle='#ff8a1f';c.stroke();
      c.fillStyle='#0b1f3a';c.font=`800 ${3*u}px Overpass,sans-serif`;c.textAlign='center';c.textBaseline='middle';G0.lignes.forEach((l,i)=>c.fillText(l,0,(i-(G0.lignes.length-1)/2)*3.5*u+.15*u));c.restore()}}
  /* étincelles et ondes */
  c.globalAlpha=1;c.globalCompositeOperation='lighter';for(const p of SC.P){const k=1-p.t/p.v;if(k<=0)continue;
    if(p.o){c.globalCompositeOperation='source-over';const e=ecr(p.m);c.strokeStyle=`rgba(${p.col},${k*.8})`;c.lineWidth=.3*u;c.beginPath();c.ellipse(e[0],e[1],p.r*(1-k)+.4*u,(p.r*(1-k)+.4*u)*.45,0,0,TAU);c.stroke();c.globalCompositeOperation='lighter';continue}
    let a=Math.min(1,k*1.8);if(k<.45)a*=.55+.45*Math.sin(p.t*38+p.x);
    if(p.f){c.fillStyle=`rgba(${p.col},${k*k*.5})`;c.beginPath();c.arc(p.x,p.y,p.r*(1.3-k),0,TAU);c.fill();continue}
    c.fillStyle=`rgba(${p.col},${a*.13})`;c.beginPath();c.arc(p.x,p.y,p.r*3.2,0,TAU);c.fill();c.strokeStyle=`rgba(${p.col},${a})`;c.lineWidth=p.r*(.55+.5*k);c.beginPath();c.moveTo(p.x-p.vx*.11,p.y-p.vy*.11);c.lineTo(p.x,p.y);c.stroke();c.fillStyle=`rgba(255,255,255,${a*.9})`;c.beginPath();c.arc(p.x,p.y,p.r*.42,0,TAU);c.fill()}
  c.globalCompositeOperation='source-over'}
function gerbe(x,y,n,col,v,g){const u=SC.L.u;for(let i=0;i<n;i++){const a=alea(0,TAU),s=(g?Math.sqrt(alea(.3,1)):alea(.25,1))*v*u;SC.P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,v:g?alea(1,1.9):alea(.6,1.5),r:alea(.2,.36)*u,col,g:(g||0)*u})}if(g)SC.P.push({x,y,vx:0,vy:0,t:0,v:.35,r:9*u,col,g:0,f:1})}
const onde=(m,col)=>SC.P.push({o:1,m,x:0,y:0,vx:0,vy:0,g:0,t:0,v:.7,r:3.2*SC.L.u,col});

/* ---------- à chaque image ---------- */
function maj(d){avance();if(tT&&SC.t>=tT){tT=0;$('tampon').className=''}
  for(const p of SC.P){p.t+=d;p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=p.g*d;p.vx*=1-d*1.5;p.vy*=1-d*1.5}for(let i=SC.P.length-1;i>=0;i--)if(SC.P[i].t>SC.P[i].v)SC.P.splice(i,1);if(SC.P.length>700)SC.P.splice(0,SC.P.length-700);
  if(S.ph==='attente'){const L=la();if(L.length&&L.every(p=>p.pret)){if(!G.departA){G.departA=SC.t+3;sale=true;tous()}}else if(G.departA&&!G.force){G.departA=0;sale=true;tous()}
    if(G.departA&&SC.t>=G.departA&&L.length&&S.d.go){G.departA=0;G.force=0;S.d.go()}}
  if(S.ph==='fin'){if(SC.t>SC.feu){SC.feu=SC.t+alea(.5,1.1);const Z=SC.L.vis;gerbe(Z.x+alea(.12,.88)*Z.w,Z.y+alea(.1,.7)*Z.h,120,hasard(['255,196,70','255,84,96','96,170,255','120,255,150','255,232,170','214,130,255']),30,7);SON.fusee()}
    if(S.d.finT&&SC.t>=S.d.finT&&S.d.go)S.d.go()}}
let secVu=-1;function chrono(){const Q=SC.q;if(S.ph!=='question'||!Q)return;const r=Math.max(0,Q.fin-SC.t),s=Math.ceil(r);HT.arc.style.strokeDashoffset=100*(1-borne(r/Q.D,0,1));if(s!==secVu){secVu=s;HT.sec.textContent=s;HT.chrono.classList.toggle('fin',s<=5)}}
let der=0,lent=0,vus=0,salT=0;
function rend(){camera();if(AV){const k=(tReel-avT)/.9;if(k>=1){AV.cv.classList.remove('part');AV=null}else{AV.cv.classList.add('part');AV.inst.dessine(tReel)}}A.inst.dessine(tReel);dessus();chrono();
  if(sale||tReel-salT>1){sale=false;salT=tReel;if(S.ph==='attente'){majSalon();qr()}majCote()}}
function trame(ms){const dt=Math.min(.05,(ms-der)/1000||0);der=ms;if(pret){if(SC.passe&&SC.passe!==S.ph)SC.passe=null;for(let i=SC.passe?14:1;i>0;i--){const d=dt*VIT;SC.t+=d;maj(d)}tReel+=dt;rend();
    /* appareil trop lent (une tablette modeste) : la carte est calculée un peu moins fine */
    if(vus<150){vus++;if(vus>30&&dt>.034)lent++;if(vus===150&&lent>60&&QUAL>.5){QUAL*=.7;vus=lent=0;monte()}}}
  requestAnimationFrame(trame)}
setInterval(()=>{const T=reel();for(const p of[...J.values()]){const abs=T-p.vu>9;if(abs!==p.abs){p.abs=abs;sale=true}if(S.ph==='attente'&&T-p.vu>25)part(p)}},1000);

/* ---------- le tirage d'une partie ---------- */
const catNom=(M,k)=>(M.P.cats.find(c=>c[0]===k)||[0,''])[1];
function plan(){
  const MM=TEXTES.manches[mode()],nq=DUREES[REGL.d][1],P=pub(),pris=new Set(),M=[];
  const force=(URLP.get('q')||'').split(',').filter(Boolean).map(i=>{for(const X of Object.values(C)){const q=X.QS.find(q=>q.id===i);if(q)return{q,carte:X.nom}}}).filter(Boolean);
  MM.forEach((D,m)=>{let its=[];
    if(force.length)its=force.splice(0,nq);
    else D.cartes.forEach((nom,ci)=>{const n=Math.round(nq*(ci+1)/D.cartes.length)-Math.round(nq*ci/D.cartes.length),X=C[nom];if(!n)return;let vus=[];try{vus=JSON.parse(ls('pu_vus_'+nom)||'[]')}catch(e){}
      const t=REGLES.tire(X.QS,{niv:P.niv[m],n,pris,vus,parType:X.P.parType});ls('pu_vus_'+nom,JSON.stringify(t.vus));for(const q of t.liste){pris.add(q.id);its.push({q,carte:nom})}});
    if(REGL.s&&its.length>1&&!URLP.get('q')){
      if(m===1)its[its.length-1].twist='envers';
      if(m===2){let i=its.findIndex((t,j)=>j<its.length-1&&t.q.type==='lieu'&&t.q.cat===C[t.carte].P.nuit);
        if(i<0){const X=C[its[0].carte],c=melange(X.QS.filter(q=>q.cat===X.P.nuit&&q.type==='lieu'&&!pris.has(q.id)&&q.niv<=P.niv[m]));if(c.length){i=0;its[0]={q:c[0],carte:X.nom};pris.add(c[0].id)}}
        if(i>=0)its[i].twist='nuit'}}
    if(m===MM.length-1&&its.length)its[its.length-1].dbl=true;if(its.length)M.push({m,D,its})});
  if(URLP.get('twist')&&M[0])M[0].its[0].twist=URLP.get('twist');if(URLP.get('dbl')&&M[0])M[0].its[0].dbl=true;return M}

/* ---------- la partie ---------- */
function vitrine(){const nom=mode()==='europe'?'europe':'france';if(!C[nom].inst){ouvre(nom).then(()=>{if(S.ph==='attente')vitrine()});return}if(A!==C[nom])active(nom);jour();E.fleuves=1;E.sombre=SC.L&&SC.L.large?.1:.45}
async function salon(){SC.rev=null;SC.q=null;cache();G.departA=0;G.force=0;for(const p of J.values()){p.pret=false;p.essai=null;p.essaiK=null}etape('attente');vitrine();SON.haut();
  await new Promise(r=>{S.d.go=r})}
function lance(){if(S.ph==='attente'&&la().length){G.force=1;G.departA=SC.t+.01}}
async function versCarte(nom,dit){const M=await ouvre(nom);if(A===M)return;
  if(dit){const[ti,tx]=TEXTES.versCarte[nom];etape('carte',{ti,tx});haut({cat:'Changement de carte',titre:ti,texte:tx,ico:M.P.ico+M.P.picto+'.webp'});SON.gare()}
  await anime(E,{nuages:1,sombre:.5},1.1,doux);active(nom);jour();E.nuages=1;E.sombre=.5;anime(E,{sombre:0},.9,doux);await anime(E,{nuages:0},1.6,doux);if(dit)await pause(1.2)}
async function intro(){etape('intro');jour();E.nuages=1;E.aube=1;E.ax=1;E.ay=-.25;const t=TEXTES.intro;haut({cat:'Le défi Geopix',titre:'C’est parti !',texte:t,ico:A.P.ico+A.P.picto+'.webp'});SON.fanfare();if(window.LUM&&LUM.signe)LUM.signe('depart');
  anime(E,{nuages:0},3,doux);anime(E,{aube:0},4.5,doux,.5);await pause(GEOGAME.annonce(t)+1)}
async function annonceManche(X,n){const D=X.D,gros=`Manche ${X.m+1} sur ${n}`;etape('manche',{ti:D.nom,tx:D.mot,gros});haut({cat:gros,titre:D.nom,texte:D.mot,ico:LIB+'1f6a9.webp'});majCote();SON.gare();await pause(GEOGAME.annonce(D.mot))}
async function surprise(cle,ico,fait){const[ti,tx]=TEXTES.surprises[cle];etape('surprise',{ti,tx,gros:'Surprise'});haut({cat:cle==='double'?'Finale':'Surprise',titre:ti,texte:tx,ico:LIB+ico+'.webp'});if(fait)await fait();await pause(cle==='double'?GEOGAME.annonce(tx):2.4)}
function chute(r,V){anime(r,{k:1},.55,rebond).then(()=>{if(SC.rev!==V)return;r.pose=true;r.neuf=true;sale=true;SON.ploc(1-(r.rg-1)/Math.max(1,V.res.length-1||1));onde([r.x,r.y],r.mille?'255,210,74':'255,255,255');
    if(r.mille){const e=ecr([r.x,r.y]);gerbe(e[0],e[1],70,'255,214,110',26);SON.mille();if(window.LUM&&LUM.signe)LUM.signe('bravo')}else if(r.note==='mer')SON.plouf()});
  anime(r,{li:1},.45,doux,.5);anime(r,{et:1},.3,doux,.5)}
async function question(it,num,tot){
  const q=it.q,M=C[it.carte],P=pub(),cat=it.dbl?'Points doublés':catNom(M,q.cat),ico=M.P.ico+q.ico+'.webp',img=q.img?M.b+q.img:'',nume=`Question ${num} sur ${tot}`;
  if(A!==M)await versCarte(it.carte,true);
  if(it.twist==='envers')await surprise('envers','1f9ed',()=>{SON.tourne();return anime(E,{angle:Math.PI},2.2,doux)});
  if(it.twist==='nuit')await surprise('nuit','1f319',()=>{SON.nuit();return anime(E,{nuit:1},1.6,doux)});
  if(it.dbl)await surprise('double','1f3c6');
  /* la question : chacun pose sa punaise */
  for(const p of J.values()){p.pin=null;p.val=false;p.ju=false;p.res=null}
  const D=TEMPS[REGL.t]+Math.min(4,1.2+.3*q.q.split(' ').length),f=REGLES.foyer(q,M.TR);
  const Q=SC.q={it,q,carte:it.carte,cat,ico:ico.slice(3),img:img.slice(3),num,tot,D,fin:SC.t+D,ouvert:true,env:it.twist==='envers',nu:it.twist==='nuit',dbl:!!it.dbl,foyer:f.map(v=>+v.toFixed(4)),forme:REGLES.forme(q,M.TR)};
  secVu=-1;etape('question');haut({mode:'question',cat,num:nume,titre:q.q,ico,img,chrono:1,aide:'Pose ta punaise sur la carte de ton téléphone'});SON.question();
  let tic=99;while(SC.t<Q.fin){await att(.1);const r=Q.fin-SC.t,s=Math.ceil(r);if(s<tic){tic=s;if(s<=3&&s>0)SON.tic(s===1)}const L=la();if(L.length&&L.every(p=>p.val)&&r>1.2)Q.fin=SC.t+1.2}
  /* stop : les retardataires ont une demi-seconde, puis plus rien ne bouge */
  etape('stop');tampon('Stop\u00a0!','stop');SON.stop();haut({mode:'question',cat,num:nume,titre:q.q,ico,img,aide:'Les punaises sont posées. Regardez la carte !'});if(it.twist==='envers')anime(E,{angle:0},1.2,doux,.3);await att(.7);Q.ouvert=false;await att(it.twist==='envers'?1:.6);
  /* la nuit tombe, le projecteur cherche */
  etape('cherche');const Sp=E.spot,leurres=melange((M.P.reperes||[]).map(r=>[r[1],r[2]]).filter(p=>Math.hypot(p[0]-f[0],p[1]-f[1])>.22)).slice(0,2),d0=leurres[0]||[.5,.5];SON.bas();if(window.LUM&&LUM.signe)LUM.signe('suspense');
  Sp.x=d0[0];Sp.y=d0[1];Sp.r=.085;anime(E,{nuit:1},.9,doux);SON.roulement(.5+leurres.length*.95+1.1);await anime(Sp,{i:1},.5);
  for(let j=1;j<leurres.length;j++){await anime(Sp,{x:leurres[j][0],y:leurres[j][1]},.75,doux);SON.hop();await att(.2)}
  await anime(Sp,{x:f[0],y:f[1],r:.055},1.1,doux);
  /* la réponse s'allume */
  const joueurs=[...J.values()].filter(p=>p.pin),res=REGLES.classe(q,M.TR,M.nom,M.P.km,P.k,joueurs.map(p=>({id:p.id,x:p.pin[0],y:p.pin[1]})),it.dbl?2:1,new Set(joueurs.filter(p=>p.ju).map(p=>p.id)));
  res.forEach((r,j)=>{r.p=J.get(r.id);r.rg=j+1;r.k=0;r.li=0;r.et=0;r.cr=0;r.pose=false;r.note=r.pts<35&&!r.dedans?lieu(M,r.x,r.y):'';r.p.res=r;if(r.x2)r.p.jk=0});
  const g=q.type==='fleuve'?{pts:REGLES.paires(M.TR.fleuves[q.fleuve])}:q.type==='zone'?{an:M.TR.zones[q.zone].map(REGLES.paires)}:{};
  const V=SC.rev={q,M,f,g,res,a:1,an:0,pin:0,sg:0,riv:0,fini:false};prepare(V);etape('reponse');haut({mode:'reponse',cat,num:nume,titre:q.rep,ico,img,aide:res.length?'Les punaises tombent, de la plus lointaine à la plus proche.':'Personne n’a posé de punaise.'});
  SON.trouve();{const e=ecr(f);gerbe(e[0],e[1],60,'255,226,140',30)}anime(E,{zone:1},.6);anime(Sp,{i:0},.5);
  if(q.type==='lieu'){E.phare.x=f[0];E.phare.y=f[1];E.phare.r=REGLES.rayon(M.nom,'lieu',25,P.k)/M.P.km*.8;anime(E.phare,{i:1.25},.35,sortie).then(()=>anime(E.phare,{i:.5},1.6,doux));anime(V,{pin:1},.7,rebond);anime(V,{an:1},.8,sortie,.25)}
  else if(q.type==='fleuve'){SON.eau(1.8);await anime(V,{riv:1},1.8,doux,0,e=>{const p=g.pts[Math.min(g.pts.length-1,e*g.pts.length|0)];Sp.x=p[0];Sp.y=p[1]});anime(V,{an:1},.6,sortie)}
  else anime(V,{an:1},.7,sortie);
  anime(V,{sg:1},.5,ressort,.35);await att(1.4);
  /* les punaises : les lointaines d'abord, vues de haut ; puis la caméra plonge sur les plus proches */
  const ordre=res.slice().reverse(),loin=ordre.filter(r=>!r.pres),pres=ordre.filter(r=>r.pres);
  for(const r of loin){chute(r,V);await att(Math.min(.32,2.4/loin.length))}if(loin.length)await att(.7);
  if(V.cam.z>1.01){SON.plonge(1.3);await anime(SC.cam,{z:V.cam.z,x:V.cam.x,y:V.cam.y},1.4,doux);await att(.25)}
  if(V.gene&&pres.length)anime(V,{sg:0},.35,doux);
  for(let j=0;j<pres.length;j++){const r=pres[j],dernier=j===pres.length-1&&res.length>1;if(dernier)await att(.6);chute(r,V);await att(dernier?.95:Math.min(.5,3.6/pres.length))}
  await att(.35);V.fini=true;const tete=res.filter(r=>r.bonus);if(tete.length){SON.bonus();for(const r of tete)anime(r,{cr:1},.5,ressort);tampon(tete.length>1?'Égalité en tête\u00a0!':tete[0].p.n+', le plus près\u00a0!','or')}
  else if(res.length===1&&res[0].mille)tampon('Dans le mille\u00a0!','or');
  for(const r of res){const p=r.p,st=p.st;p.sc+=r.total;p.gm+=r.total;if(r.mille)st.mille++;if(r.note==='mer')st.mer++;if(r.bonus)st.pres++;
    if(q.type==='lieu'&&!r.mille&&(!st.best||r.km<st.best.km))st.best={km:r.km,rep:q.rep};if(!st.pire||r.km>st.pire.km)st.pire={km:r.km,rep:q.rep}}
  sale=true;tous();await att(1.9);
  /* le savais-tu ? */
  etape('savais');haut({mode:'reponse',cat,num:nume,titre:q.rep,ico,img,info:q.info,vue:q.vue?M.P.vues+q.id+'.webp':''});SON.haut();await pause(lecture(q.info)+3.5);
  /* on range : la caméra remonte, le jour revient */
  etape('ramasse',{ti:num<tot?'Question suivante':'Fin des questions',tx:'Regarde le grand écran.'});cache();const pv=pivot();anime(SC.cam,{z:1,x:pv[0],y:pv[1]},1,doux);anime(E,{nuit:0,zone:0},1,doux);anime(E.phare,{i:0},.7);await anime(V,{a:0},.7);if(SC.rev===V)SC.rev=null;SC.q=null;await att(.45)}
function ligneRang(p,i,max,gain){const d=el('div','rang'+(i===0?' un':''));const b=el('span','barre');b.append(el('i'));b.firstChild.style.width=(max>0?Math.max(2,p.sc/max*100):2)+'%';b.firstChild.style.background=coul(p);
  d.append(el('em','',i+1),pion(p),el('span','nom',p.n),b,el('b','',nb(p.sc)));if(gain)d.append(el('small','','+'+nb(p.gm)));return d}
async function classement(X,n){etape('classement');cache();const L=classes(),max=Math.max(1,...L.map(p=>p.sc)),T=$('tableau');
  T.replaceChildren(el('h3','',typo(`Classement après la manche ${X.m+1}`)),...L.map((p,i)=>ligneRang(p,i,max,true)));T.className='carton vu rangs';SON.classement();await pause(T_CLAS);T.classList.remove('vu')}
async function finale(M){
  const L=classes(),maxi=M.reduce((s,x)=>s+x.its.reduce((a,t)=>a+REGLES.MAX*(t.dbl?2:1),0),0),TT=(C[mode()==='europe'?'europe':'france']).P,n=L.length;
  G.vainq=L[0]||null;G.dern=n>1?L[n-1]:null;G.gage=G.dern?hasard(TEXTES.gages):null;G.prix=[];
  for(const p of L){const part=maxi?p.sc/maxi:0,t=TT.textes.titres.find(x=>part>=x[0])||TT.textes.titres[TT.textes.titres.length-1];p.titre=t[1];p.titreIco=(TT.ico+t[2]+'.webp').slice(3)}
  /* les récompenses */
  const X=TEXTES.prix,meil=(f,min)=>{let b=null;for(const p of L){const v=f(p);if(v!=null&&v>=min&&(!b||v>b.v))b={p,v}}return b};
  let a=meil(p=>p.st.mille,1);if(a)G.prix.push({p:a.p,t:X.mille,x:a.p.n+', '+a.v+' fois'});
  a=meil(p=>p.st.best?-p.st.best.km:null,-1e9);if(a)G.prix.push({p:a.p,t:X.precis,x:a.p.n+', à '+nb(Math.max(1,a.p.st.best.km))+' km près ('+a.p.st.best.rep+')'});
  a=meil(p=>p.st.pire?p.st.pire.km:null,1);if(a&&n>1)G.prix.push({p:a.p,t:X.egare,x:a.p.n+', à '+nb(a.p.st.pire.km)+' km du but ('+a.p.st.pire.rep+')'});
  a=meil(p=>p.st.mer,2);if(a)G.prix.push({p:a.p,t:X.marin,x:a.p.n+', '+a.v+' punaises à l’eau'});
  a=meil(p=>p.st.pres,3);if(a&&n>2)G.prix.push({p:a.p,t:X.pres,x:a.p.n+', '+a.v+' fois'});
  etape('fin',{finT:SC.t+T_FIN});cache();SC.feu=SC.t+.3;jour();anime(E,{nuit:1},1.6,doux);anime(E,{fleuves:1},2,doux);SON.fanfare();if(window.LUM&&LUM.signe)LUM.signe('gagne');
  const T=$('tableau'),pod=el('ol','podium');[1,0,2].forEach(i=>{const p=L[i];if(!p)return;const li=el('li','p'+(i+1));li.append(pion(p),el('b','',p.n),el('span','',plur(p.sc,'point')),el('em','',i+1));pod.append(li)});
  const reste=el('div','reste');L.slice(3).forEach((p,i)=>{const d=el('div');d.append(el('em','',i+4),pion(p,true),el('span','nom',p.n),el('b','',nb(p.sc)));reste.append(d)});
  const prix=el('ul','prix');for(const x of G.prix.slice(0,4)){const li=el('li');li.append(el('b','',x.t),el('span','',typo(x.x)));prix.append(li)}
  const bloc=[el('h3','',n>1?typo(G.vainq.n+' gagne le défi !'):'Bravo !'),pod];if(L.length>3)bloc.push(reste);if(G.prix.length)bloc.push(prix);
  if(G.gage){const g=el('p','gage');g.append(el('b','',typo('Le gage de '+G.dern.n+' : '+G.gage[0])),el('span','',typo(G.gage[1])));bloc.push(g)}
  const suite=el('div','suite');bloc.push(suite);T.replaceChildren(...bloc);T.className='carton vu fin';
  const finT=S.d.finT,maj0=setInterval(()=>{if(S.ph!=='fin'){clearInterval(maj0);return}suite.textContent=typo('Pour rejouer : touchez « Nouvelle partie » sur un téléphone. Retour au salon dans '+Math.max(0,Math.ceil(finT-SC.t))+' s.')},500);
  await new Promise(r=>{S.d.go=r});clearInterval(maj0);T.classList.remove('vu');await anime(E,{nuit:0,fleuves:0},.8,doux)}
async function partie(){
  const M=plan(),tot=M.reduce((s,x)=>s+x.its.length,0);SC.plan=M;for(const p of J.values())neuf(p);PARTIS.clear();SON.musique(true);
  const un=M[0].its[0].carte;if(A!==C[un])await versCarte(un,false);await intro();let num=0;
  for(const X of M){SC.manche=X.m;for(const p of J.values())p.gm=0;await annonceManche(X,M.length);for(const it of X.its)await question(it,++num,tot);if(X!==M[M.length-1]&&J.size>1)await classement(X,M.length)}
  await finale(M)}
async function boucle(){const g=++GEN;attentes=[];tweens=[];try{while(g===GEN){await salon();await partie()}}catch(e){console.error(e)}}

/* ---------- les boutons du bas de l'écran (souris), les touches communes, le lancement ---------- */
function barre(){$('b_c').textContent='Cartes : '+MODES[REGL.c][0];$('b_d').textContent='Partie : '+DUREES[REGL.d][0]+' ('+DUREES[REGL.d][1]*3+' questions)';$('b_p').textContent='Pour qui : '+PUBS[REGL.p][0];
  $('b_t').textContent='Temps : '+TEMPS[REGL.t]+' s';$('b_s').textContent='Surprises : '+(REGL.s?'oui':'non');$('b_m').textContent='Son : '+(REGL.m&&REGL.b?'musique et bruitages':REGL.b?'bruitages':'coupé');sale=true;tous()}
for(const[id,k,n]of[['b_c','c',3],['b_d','d',3],['b_p','p',3],['b_t','t',4],['b_s','s',2]])$(id).onclick=()=>{REGL[k]=(REGL[k]+1)%n;garde();barre();if(k==='c'&&S.ph==='attente')vitrine()};
$('b_m').onclick=()=>{const e=REGL.m&&REGL.b?1:REGL.b?2:0;REGL.m=e===0?1:0;REGL.b=e===2?0:1;garde();barre();SON.init();SON.musique(S.ph!=='charge')};
$('nouveau').onclick=()=>{ls('pu_code',gen());location.reload()};
$('plein').onclick=()=>{SON.init();SON.musique(true);try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}};
addEventListener('pointerdown',()=>{SON.init();if(S.ph!=='charge')SON.musique(true)},{once:true});
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>document.body.classList.add('calme'),3500)}addEventListener('mousemove',calme);addEventListener('pointerdown',calme);calme();
function saute(){if(S.ph==='question'&&SC.q)SC.q.fin=SC.t;else if(S.ph==='fin'&&S.d.go)S.d.go();else SC.passe=S.ph}
const geogame=()=>{if(window.GEOGAME&&GEOGAME.salon)GEOGAME.salon({ph:()=>S.ph,n:()=>la().length,passe:'intro manche carte surprise question stop cherche reponse savais ramasse classement fin',lance,saute})};geogame();addEventListener('load',geogame,{once:true});
async function demarre(){
  barre();listeRelais().forEach((u,i)=>brancheRelais(u,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'){if(relaisOk<0||i<relaisOk){relaisOk=i;sale=true}}else if(e==='coupe'&&relaisOk===i)relaisOk=-1}));
  let tr=0;addEventListener('resize',()=>{clearTimeout(tr);tr=setTimeout(()=>{if(pret)monte()},150)});
  const un=mode()==='europe'?'europe':'france';
  try{await Promise.all([ouvre(un),Promise.race([Promise.all(['800 40px Overpass','700 40px Overpass','500 40px Overpass'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))])])}
  catch(e){console.error(e);$('charge').textContent='La carte ne s’affiche pas sur cet appareil.';return}
  active(un);pret=true;$('charge').remove();boucle();if(!BANC)requestAnimationFrame(trame);
  /* l'autre carte se prépare pendant que les joueurs arrivent */
  if(mode()==='deux')setTimeout(()=>ouvre('europe').catch(e=>console.error(e)),1500)}
/* pour les bancs d'essai (?banc=1 : pas d'affichage continu, on avance l'horloge à la main puis on dessine une image) */
window.G={S,SC,J,C,REGL,CFG,G,code,recoit,lance,saute,plan,envoie,get A(){return A},get E(){return E},get vit(){return VIT},set vit(v){VIT=v},
  async avance(s,pas){pas=pas||1/20;for(let t=0;t<s;t+=pas){SC.t+=pas;maj(pas);await null;await null;await null}},
  async jusqu(ph,max){let t=0;for(;t<(max||200)&&S.ph!==ph;t+=.05){SC.t+=.05;maj(.05);await null;await null;await null;if(t%2<.05)await new Promise(r=>setTimeout(r,0))}return S.ph},
  rend(){tReel+=.4;sale=true;rend()}};
demarre();
}
