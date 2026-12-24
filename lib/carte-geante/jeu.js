/* Carte géante : le déroulé du jeu, commun à La France géante et à L'Europe géante. Le contenu vient de trois fichiers du jeu :
   pays.js (PAYS : cadre, images, distances, textes), questions.js (QUESTIONS) et traces.js (TRACES : fleuves et contours).
   Tout tourne seul, sans arbitre et sans capteur : question, compte à rebours pour poser les ballotins, « Stop ! », la nuit tombe,
   un projecteur cherche la réponse, puis les ronds d'or, d'argent et de bronze s'allument et chacun lit ses points. */
'use strict';
const LIB=new URL('.',document.currentScript.src).href;
const $=id=>document.getElementById(id),P=window.PAYS,QS=window.QUESTIONS,TR=window.TRACES||{},MUR=!!(window.ECRAN&&ECRAN.mur),URLP=new URLSearchParams(location.search),BANC=!!URLP.get('banc');
const TAU=Math.PI*2,borne=(v,a,b)=>Math.min(b,Math.max(a,v)),mel=(a,b,k)=>a+(b-a)*k,alea=(a,b)=>a+Math.random()*(b-a);
const doux=k=>k*k*(3-2*k),sortie=k=>1-Math.pow(1-k,3),entree=k=>k*k*k,ressort=k=>{k-=1;return k*k*(2.70158*k+1.70158)+1};
const rebond=k=>{const n=7.5625,d=2.75;return k<1/d?n*k*k:k<2/d?n*(k-=1.5/d)*k+.75:k<2.5/d?n*(k-=2.25/d)*k+.9375:n*(k-=2.625/d)*k+.984375};
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* Espaces insécables du français : jamais de « ? », « ! » ou « : » seul en début de ligne. */
const typo=t=>(t||'').replace(/ ([!?;:»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/(\d) (points?|mètres|kilomètres|ans|jours|°C)/g,'$1\u00a0$2');
const REGL=[
  ['public','Pour qui ?',[['e','Enfants'],['f','Famille'],['x','Experts']]],
  ['nq','Questions par manche',[[3,'3'],[4,'4'],[5,'5'],[6,'6']]],
  ['temps','Temps pour poser',[[10,'10 s'],[15,'15 s'],[20,'20 s'],[30,'30 s']]],
  ['lecture','Temps de lecture',[[1,'Normal'],[1.35,'Long'],[1.7,'Très long']]],
  ['surprises','Surprises (nuit, carte à l’envers)',[[1,'Oui'],[0,'Non']]],
  ['forme','Forme de l’image au sol',[['e','Comme l’écran'],['c','Carrée']]],
  ['rappel','Rappel retourné en bas',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique',[[1,'Oui'],[0,'Non']]],
  ['sons','Bruitages',[[1,'Oui'],[0,'Non']]]];
const CFG={public:'f',nq:4,temps:15,lecture:1,surprises:1,forme:'e',rappel:1,musique:1,sons:1,sans:[]};
try{Object.assign(CFG,JSON.parse(localStorage.getItem(P.cle+'_reg')||'{}'))}catch(e){}
for(const k of['nq','temps','lecture','surprises','rappel'])if(URLP.get(k))CFG[k]=+URLP.get(k);for(const k of['forme','public'])if(URLP.get(k))CFG[k]=URLP.get(k);
if(!Array.isArray(CFG.sans))CFG.sans=[];CFG.sans=CFG.sans.filter(k=>P.cats.some(c=>c[0]===k));if(CFG.sans.length>=P.cats.length)CFG.sans=[];
/* qui joue : niveau des questions de chaque manche, et taille des cibles */
const PUB={e:{niv:[1,1,2],k:1.3},f:{niv:[1,2,3],k:1},x:{niv:[2,3,3],k:.75}},pub=()=>PUB[CFG.public]||PUB.f;
const MET=[['#ffd24a','#5c3d00'],['#eef3f8','#39434d'],['#e8a468','#55300f']];
let VIT=+(URLP.get('vit')||1),DPR=1,QUAL=1,GEN=0,pret=false,tReel=0;
const E=CARTE.E,SC={L:null,t:0,etape:'',enJeu:false,passe:null,P:[],feu:0,manche:0};
const R={q:null,g:null,a:0,an:0,pin:0,sg:0,rep:0,riv:0,deco:null,sign:null,path:null,plen:0,dbl:1,jetons:[],noms:[]};
const cv=$('carte'),cd=$('dessus'),dx=cd.getContext('2d');
const HT={el:$('haut')},BS={el:$('bas')};for(const[k,s]of[['ico','.ico'],['cat','.cat'],['mots','.mots'],['b','.mots b'],['ville','.ville'],['p','.mots p'],['em','.mots em'],['sec','.sec'],['vue','.vue'],['vimg','.vue img']])HT[k]=HT.el.querySelector(s);
for(const[k,s]of[['b','b'],['span','span'],['sec','.sec']])BS[k]=BS.el.querySelector(s);

/* ---------- attendre et animer, sur l'horloge du jeu ---------- */
let attentes=[],tweens=[];
const att=s=>new Promise(r=>attentes.push({t:SC.t+s,r}));
function anime(o,cibles,dur,ease,retard,pas){return new Promise(r=>tweens.push({o,cibles,dep:null,t0:SC.t+(retard||0),dur:Math.max(.001,dur),ease:ease||doux,r,pas}))}
function avance(){
  for(let i=attentes.length-1;i>=0;i--){const a=attentes[i];if(SC.t>=a.t){attentes.splice(i,1);a.r()}}
  for(let i=tweens.length-1;i>=0;i--){const w=tweens[i];if(SC.t<w.t0)continue;if(!w.dep){w.dep={};for(const k in w.cibles)w.dep[k]=w.o[k]}
    const k=Math.min(1,(SC.t-w.t0)/w.dur),e=w.ease(k);for(const c in w.cibles)w.o[c]=mel(w.dep[c],w.cibles[c],e);if(w.pas)w.pas(e);if(k>=1){tweens.splice(i,1);w.r()}}}
const lecture=t=>Math.max(6,1.2+.5*String(t).trim().split(/\s+/).length)*CFG.lecture;

/* ---------- mise en place selon la taille de l'image ---------- */
function calcule(){
  /* « Forme de l'image au sol : carrée » : l'écran est large mais l'image projetée est écrasée en carré. On compose alors pour un carré
     (W = H) et tout est étiré de « ex » en largeur : au sol, les ronds restent ronds.
     Écran large : la carte prend toute la hauteur, à droite, et les textes vont en haut à gauche, sur la mer. Sinon : bandeau en haut. */
  const H=innerHeight,W=CFG.forme==='c'&&innerWidth>H?H:innerWidth,ex=innerWidth/W,u=Math.min(W,H)/100,m=1.4*u,c=P.cadre,cw=c[2]-c[0],ch=c[3]-c[1],rap=CFG.rappel&&!MUR,large=W/H>=1.5;
  let pan,zone,ech;
  if(large){ech=Math.min((H-2*m)/ch,W*.6/cw);const lw=cw*ech;zone={x:W-m-lw,y:(H-ch*ech)/2,w:lw,h:ch*ech};pan={x:m,y:m,w:W-lw-3.2*m,max:H-2*m-(rap?9.5*u:0)}}
  else{const hP=20*u,hS=rap&&!P.rappelSurCarte?7.4*u:u,y=m+hP+u;ech=Math.min(W/cw,(H-y-hS)/ch);zone={x:(W-cw*ech)/2,y:y+(H-y-hS-ch*ech)/2,w:cw*ech,h:ch*ech};pan={x:m,y:m,w:W-2*m,h:hP}}
  return{W,H,ex,u,m,dpr:Math.min(1.5,window.devicePixelRatio||1)*QUAL,large,pan,zone,ech,cx:zone.x+zone.w/2,cy:zone.y+zone.h/2}}
function monte(){
  DPR=Math.min(2,window.devicePixelRatio||1);const L=SC.L=calcule();cv.width=Math.round(L.W*L.ex*L.dpr);cv.height=Math.round(L.H*L.dpr);cd.width=Math.round(L.W*L.ex*DPR);cd.height=Math.round(L.H*DPR);
  {const h=$('hud').style;h.width=L.W+'px';h.transform=L.ex>1.001?`scaleX(${L.ex})`:''}
  const s=HT.el.style;s.left=L.pan.x+'px';s.top=L.pan.y+'px';s.width=L.pan.w+'px';s.height=L.large?'':L.pan.h+'px';s.maxHeight=L.large?L.pan.max+'px':'';document.body.classList.toggle('large',L.large);
  const b=BS.el.style;b.display=CFG.rappel&&!MUR?'':'none';b.left=(L.large?L.pan.x+L.pan.w/2:L.W/2)+'px';b.maxWidth=(L.large?L.pan.w:L.W*(P.rappelSurCarte?.56:.94))+'px';
  const f=$('fin').style;f.left=L.pan.x+'px';f.top=L.pan.y+'px';f.width=(L.large?L.pan.w:L.pan.w)+'px';
  CARTE.pose(L);if(R.q)prepare(R.q);if(HT.el.classList.contains('vu'))ajuste()}

/* ---------- textes : panneau du haut (bleu, comme sur l'autoroute), rappel retourné du bas ---------- */
function haut(o){
  HT.cat.textContent=typo(o.cat);HT.b.textContent=typo(o.titre);HT.ville.textContent=o.ville||'';HT.p.textContent=typo(o.texte);HT.em.textContent=typo(o.note);HT.sec.textContent=o.sec!=null?o.sec:'';
  /* une image (un drapeau, qui garde ses proportions) remplace le pictogramme quand la question en a une */
  if(o.img||o.ico){const src=o.img||(o.ico[0]==='@'?LIB+'ico/'+o.ico.slice(1)+'.webp':P.ico+o.ico+'.webp');if(HT.ico.dataset.src!==src){HT.ico.dataset.src=src;HT.ico.src=src}HT.ico.classList.toggle('drapeau',!!o.img);HT.ico.hidden=false}else HT.ico.hidden=true;
  if(o.vue){HT.vimg.src=o.vue;HT.vue.hidden=false}else HT.vue.hidden=true;
  HT.el.className='panneau vu '+(o.mode||'annonce');ajuste();if(HT.mots.animate)HT.mots.animate([{opacity:0,transform:'translateY(.8vmin)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'})}
/* le texte rétrécit jusqu'à tenir dans le panneau (on mesure calé en haut : ce qui dépasse vers le haut ne se mesure pas) */
function ajuste(){const e=HT.el;let k=1;e.classList.add('mesure');for(;;){e.style.setProperty('--k',k);if(e.scrollHeight<=e.clientHeight+1||k<=.5)break;k-=.04}e.classList.remove('mesure')}
function bas(titre,txt){BS.b.textContent=typo(titre);BS.span.textContent=typo(txt);BS.el.classList.toggle('vu',!!(titre||txt)&&!!CFG.rappel&&!MUR)}
function sec(v){HT.sec.textContent=v;BS.sec.textContent=v}
function cache(){HT.el.classList.remove('vu');BS.el.classList.remove('vu');$('fin').classList.remove('vu');sec('')}
async function compte(d,tic){for(let s=d;s>0;s--){sec(s);if(tic&&s<=3)SON.tic(s===1);await att(1)}sec('')}

/* ---------- géométrie d'une réponse : un point, un tracé (fleuve) ou un contour (zone) ---------- */
function sur(g,k){const d=k*g.len;let i=1;while(i<g.cum.length-1&&g.cum[i]<d)i++;const a=g.pts[i-1],b=g.pts[i],t=(d-g.cum[i-1])/((g.cum[i]-g.cum[i-1])||1);return[mel(a[0],b[0],t),mel(a[1],b[1],t)]}
const paires=f=>{const p=[];for(let i=0;i<f.length;i+=2)p.push([f[i],f[i+1]]);return p};
function geo(q){
  if(q.type==='fleuve'){const pts=paires(TR.fleuves[q.fleuve]),cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    const g={pts,cum,len:cum[cum.length-1]};g.foyer=pts[0];g.milieu=sur(g,.5);return g}
  if(q.type==='zone'){const an=TR.zones[q.zone].map(paires),p=an[0];let A=0,x=0,y=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],k=a[0]*b[1]-b[0]*a[1];A+=k;x+=(a[0]+b[0])*k;y+=(a[1]+b[1])*k}
    return{an,foyer:[x/(3*A),y/(3*A)]}}
  return{foyer:[q.x,q.y]}}
const px=km=>km/P.km*SC.L.ech,ecr=p=>CARTE.versEcran(p[0],p[1]);
function coupe(c,t,max){ // coupe un nom en lignes, aux espaces ou après un trait d'union
  const mots=[];for(const m of t.split(' '))m.split(/(?<=-)/).forEach((x,i)=>mots.push([i?'':' ',x]));const L=[];let l='';
  for(const[sp,x]of mots){const e=l?l+sp+x:x;if(l&&c.measureText(e).width>max){L.push(l);l=x}else l=e}if(l)L.push(l);return L}
function jeton(c,x,y,n,m,u,s){const Z=SC.L.zone;x=borne(x,Z.x+2.2*u,Z.x+Z.w-2.2*u);y=borne(y,Z.y+2.2*u,Z.y+Z.h-2.2*u);u*=s||1;R.jetons.push([x,y]);const r=1.85*u,g=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.35,m[0]);g.addColorStop(1,m[0]);
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=g;c.fill();c.lineWidth=.32*u;c.strokeStyle=m[1];c.stroke();c.beginPath();c.arc(x,y,r*.76,0,TAU);c.lineWidth=.12*u;c.strokeStyle=m[1];c.globalAlpha=.5;c.stroke();c.globalAlpha=1;
  c.fillStyle=m[1];c.font=`900 ${2.3*u}px Overpass,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(n,x,y+.12*u)}
/* le dessin fixe d'une réponse (ronds, bandes, contour), fait une fois puis posé sur la carte */
function fabDeco(q,g,dessous){
  const L=SC.L,u=L.u,D=DPR,k=pub().k,neuf=()=>{const c=document.createElement('canvas');c.width=Math.round(L.W*D);c.height=Math.round(L.H*D);const x=c.getContext('2d');x.setTransform(D,0,0,D,0,0);x.lineJoin=x.lineCap='round';return[c,x]};
  R.jetons=[];const[c,x]=neuf(),trace=(y,pts,ferme)=>{pts.forEach((p,i)=>{const e=ecr(p);i?y.lineTo(e[0],e[1]):y.moveTo(e[0],e[1])});if(ferme)y.closePath()};
  /* liseré : le bord d'une forme épaissie de w (un trait large, dont on creuse l'intérieur) */
  const lisere=(dessine,w,col,ep)=>{const[t,y]=neuf();y.strokeStyle=col;y.beginPath();dessine(y);y.lineWidth=w+ep;y.stroke();y.globalCompositeOperation='destination-out';y.lineWidth=Math.max(.1,w-ep);y.stroke();x.drawImage(t,0,0,L.W,L.H)};
  const pts=n=>n*R.dbl;
  if(q.type==='lieu'){const[cx,cy]=ecr(g.foyer);
    P.cercles.slice().reverse().forEach(([km],j)=>{const i=P.cercles.length-1-j,r=px(km*k);x.beginPath();x.arc(cx,cy,r,0,TAU);if(!i){x.fillStyle='rgba(255,210,74,.17)';x.fill()}x.strokeStyle='rgba(4,12,24,.6)';x.lineWidth=1.05*u;x.stroke();x.strokeStyle=MET[i][0];x.lineWidth=.55*u;x.stroke()});
    const s=borne(px((P.cercles[1][0]-P.cercles[0][0])*k)/(3.9*u),.7,1);P.cercles.forEach(([km,n],i)=>{const r=px(km*k),a=dessous?-.12:Math.PI/4;jeton(x,cx+Math.cos(a)*r,cy+Math.sin(a)*r,pts(n),MET[i],u,s)})}
  else if(q.type==='fleuve'){const d=y=>trace(y,g.pts);
    P.bandes.slice().reverse().forEach(([km],j)=>{const i=P.bandes.length-1-j,w=2*px(km*k);lisere(d,w,'rgba(4,12,24,.6)',1.0*u);lisere(d,w,MET[i][0],.5*u)});
    x.beginPath();d(x);x.strokeStyle='rgba(255,210,74,.2)';x.lineWidth=2*px(P.bandes[0][0]*k);x.stroke();
    const S=R.sign,pas=Math.min(.12,4.3*u/(R.plen||1));let sb=.5,db=-1;for(let s=.14;s<=.861;s+=.03){const e=ecr(sur(g,s)),dd=Math.hypot(e[0]-S.x,e[1]-S.y);if(dd>db){db=dd;sb=s}}
    const nor=s=>{const a=ecr(sur(g,Math.max(0,s-.035))),b=ecr(sur(g,Math.min(1,s+.035))),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]};
    const m0=ecr(sur(g,sb)),n0=nor(sb),cote=(m0[0]-S.x)*n0[0]+(m0[1]-S.y)*n0[1]<0?-1:1;
    P.bandes.forEach(([km,n],i)=>{const s=borne(sb+(i-1)*pas,.03,.97),m=ecr(sur(g,s)),v=nor(s),r=(px(km*k)+(i?0:1.1*u))*cote;jeton(x,m[0]+v[0]*r,m[1]+v[1]*r,pts(n),MET[i],u)})}
  else{const d=y=>{for(const a of g.an)trace(y,a,true)},w=2*px(P.pres[0]*k);lisere(d,w,'rgba(4,12,24,.6)',1.0*u);lisere(d,w,MET[2][0],.5*u);
    x.globalCompositeOperation='destination-out';x.beginPath();d(x);x.fill();x.globalCompositeOperation='source-over';
    x.beginPath();d(x);x.fillStyle='rgba(255,210,74,.13)';x.fill();x.strokeStyle='rgba(4,12,24,.6)';x.lineWidth=1.05*u;x.stroke();x.strokeStyle=MET[0][0];x.lineWidth=.55*u;x.stroke();
    const sy=dessous?-1:1;let best=null;for(const p of g.an[0]){const e=ecr(p);if(!best||e[0]+sy*e[1]>best[0]+sy*best[1])best=e}const r=Math.max(px(P.pres[0]*k),4*u)*.7071;
    jeton(x,best[0],best[1],pts(3),MET[0],u);jeton(x,best[0]+r,best[1]+sy*r,pts(P.pres[1]),MET[2],u)}
  return c}
/* les villes repères : leur nom se range là où il ne cache ni la réponse, ni son panneau, ni un nom déjà posé (à droite du point, sinon à gauche, dessous, dessus) */
function noms(q,g){const L=SC.L,u=L.u,Z=L.zone,S=R.sign,k=pub().k,out=[];if(!P.reperes)return out;dx.font=`700 ${2.15*u}px Overpass,sans-serif`;let dans;
  if(q.type==='lieu'){const[cx,cy]=ecr(g.foyer),r=px(P.cercles[0][0]*k)+1.6*u;dans=(x,y)=>Math.hypot(x-cx,y-cy)<r||(Math.abs(x-cx)<2.4*u&&y<cy&&y>cy-6.8*u)}
  else if(q.type==='fleuve'){const pa=R.path,r=px(P.bandes[0][0]*k)+1.2*u;dans=(x,y)=>{for(let i=1;i<pa.length;i++){const a=pa[i-1],b=pa[i],vx=b[0]-a[0],vy=b[1]-a[1],t=borne(((x-a[0])*vx+(y-a[1])*vy)/(vx*vx+vy*vy||1),0,1);if(Math.hypot(x-a[0]-vx*t,y-a[1]-vy*t)<r)return true}return false}}
  else{const po=g.an.map(a=>a.map(ecr));dans=(x,y)=>{let c=false;for(const p of po)for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}}
  const sous=(x0,x1,y)=>S&&x0<S.x+S.w/2+u&&x1>S.x-S.w/2-u&&Math.abs(y-S.y)<S.h/2+1.6*u;
  for(const[nom,x,y]of P.reperes){if(q.type==='lieu'&&Math.hypot(x-q.x,y-q.y)<.05)continue;const e=ecr([x,y]),w=dx.measureText(nom).width,h=2.5*u;if(sous(e[0]-u,e[0]+u,e[1]))continue;let best=null;
    [[e[0]+1.1*u,e[1]],[e[0]-1.1*u-w,e[1]],[e[0]-w/2,e[1]+2.5*u],[e[0]-w/2,e[1]-2.5*u]].forEach(([tx,ty],i)=>{let s=i*.3;if(tx<Z.x||tx+w>Z.x+Z.w||ty-h/2<Z.y||ty+h/2>Z.y+Z.h||sous(tx,tx+w,ty)||out.some(o=>tx<o.tx+o.w+.6*u&&tx+w>o.tx-.6*u&&Math.abs(ty-o.ty)<h))s+=50;for(let j=0;j<=4;j++)if(dans(tx+w*j/4,ty))s+=2;for(const[jx,jy]of R.jetons)if(jx>tx-2*u&&jx<tx+w+2*u&&Math.abs(jy-ty)<3.2*u)s+=3;if(!best||s<best.s)best={s,tx,ty}});
    if(best.s<50&&(best.s<2||dans(e[0],e[1])))out.push({nom,e,tx:best.tx,ty:best.ty,w})}
  return out}
/* tout ce qui dépend de la place à l'écran : dessin fixe, tracé du fleuve, panneau du nom */
function prepare(q){
  const L=SC.L,u=L.u,Z=L.zone,g=R.g=geo(q),k=pub().k;let fx,fy,yh,yb,fxb;
  if(q.type==='lieu'){[fx,fy]=ecr(g.foyer);yh=fy-6.4*u;yb=fy+1.8*u}
  else if(q.type==='fleuve'){R.path=g.pts.map(ecr);R.plen=0;for(let i=1;i<R.path.length;i++)R.plen+=Math.hypot(R.path[i][0]-R.path[i-1][0],R.path[i][1]-R.path[i-1][1]);let hi=R.path[0],lo=R.path[0];for(const e of R.path){if(e[1]<hi[1])hi=e;if(e[1]>lo[1])lo=e}const r=px(P.bandes[1][0]*k)+.7*u;fx=hi[0];fxb=lo[0];yh=hi[1]-r;yb=lo[1]+r}
  else{let y0=1e9,y1=-1e9,x0=1e9,x1=-1e9;for(const a of g.an)for(const p of a){const e=ecr(p);x0=Math.min(x0,e[0]);x1=Math.max(x1,e[0]);y0=Math.min(y0,e[1]);y1=Math.max(y1,e[1])}fx=(x0+x1)/2;yh=y0-1.4*u;yb=y1+1.4*u}
  dx.font=`800 ${3.1*u}px Overpass,sans-serif`;const lignes=coupe(dx,q.rep.toUpperCase(),34*u),w=Math.max(...lignes.map(l=>dx.measureText(l).width))+3.4*u,h=lignes.length*3.6*u+1.7*u;
  let y=yh-h/2,dessous=false;if(y-h/2<Z.y+.4*u){y=yb+h/2;dessous=true;if(fxb!=null)fx=fxb}y=borne(y,Z.y+h/2+.4*u,Z.y+Z.h-h/2-.4*u);R.sign={lignes,w,h,x:borne(fx,Z.x+w/2+u,Z.x+Z.w-w/2-u),y};R.deco=fabDeco(q,g,dessous);R.noms=noms(q,g);
  /* ce que la carte éclaire comme en plein jour */
  CARTE.eclaire(c=>{c.filter='blur(5px)';c.beginPath();
    if(q.type==='lieu'){c.arc(q.x,q.y,P.cercles[P.cercles.length-1][0]*k/P.km,0,TAU);c.fill()}
    else if(q.type==='fleuve'){g.pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineWidth=2*P.bandes[P.bandes.length-1][0]*k/P.km;c.stroke()}
    else{for(const a of g.an){a.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath()}c.lineWidth=2*P.pres[0]*k/P.km;c.fill();c.stroke()}
    c.filter='none'})}

/* ---------- dessin par-dessus la carte ---------- */
const rectRond=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
function rose(c){ // la rose des vents tourne avec la carte : on sait toujours où est le nord
  if(!P.rose)return;const u=SC.L.u,[x,y]=CARTE.versEcran(P.rose[0],P.rose[1]),r=4.4*u;c.save();c.translate(x,y);c.rotate(E.angle);c.globalAlpha=.92;
  c.beginPath();c.arc(0,0,r*.62,0,TAU);c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=.16*u;c.stroke();
  for(let i=0;i<8;i++){const a=i*TAU/8,l=i%2?r*.5:r*(i?.86:1.08),w=i%2?r*.1:r*.17;c.save();c.rotate(a);
    c.beginPath();c.moveTo(0,-l);c.lineTo(w,0);c.lineTo(0,0);c.closePath();c.fillStyle=i?'#f4f1e6':'#e63946';c.fill();c.beginPath();c.moveTo(0,-l);c.lineTo(-w,0);c.lineTo(0,0);c.closePath();c.fillStyle=i?'#0c2a4d':'#9c1c27';c.fill();c.restore()}
  c.beginPath();c.arc(0,0,r*.09,0,TAU);c.fillStyle='#f4f1e6';c.fill();c.translate(0,-r*1.42);c.rotate(-E.angle);c.font=`900 ${2.5*u}px Overpass,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=.5*u;c.strokeStyle='rgba(4,14,28,.8)';c.strokeText('N',0,0);c.fillStyle='#fff';c.fillText('N',0,0);c.restore()}
function dessus(){
  const c=dx,L=SC.L,u=L.u;c.setTransform(DPR*L.ex,0,0,DPR,0,0);c.clearRect(0,0,L.W,L.H);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.lineJoin=c.lineCap='round';rose(c);
  const q=R.q;if(q&&R.a>.01){const g=R.g,S=R.sign;
    if(R.deco&&R.an>.01){c.globalAlpha=R.a*Math.min(1,R.an);const[fx,fy]=q.type==='lieu'?ecr(g.foyer):[0,0],s=q.type==='lieu'?.55+.45*R.an:1;c.save();c.translate(fx,fy);c.scale(s,s);c.translate(-fx,-fy);c.drawImage(R.deco,0,0,L.W,L.H);c.restore()}
    if(q.type==='fleuve'&&R.riv>.001){c.globalAlpha=R.a;c.beginPath();R.path.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.setLineDash([R.plen*R.riv,R.plen*2]);
      for(const[w,col]of[[1.5*u,'rgba(4,20,48,.75)'],[.95*u,'#2f9bff'],[.3*u,'#e6f6ff']]){c.lineWidth=w;c.strokeStyle=col;c.stroke()}c.setLineDash([]);
      if(R.riv<.999){const h=ecr(sur(g,R.riv));c.globalCompositeOperation='lighter';for(const[r,a]of[[3*u,.25],[1.5*u,.5],[.6*u,1]]){c.beginPath();c.arc(h[0],h[1],r,0,TAU);c.fillStyle=`rgba(170,225,255,${a})`;c.fill()}c.globalCompositeOperation='source-over'}}
    if(R.rep>.01&&P.reperes){c.font=`700 ${2.15*u}px Overpass,sans-serif`;c.textBaseline='middle';
      c.globalAlpha=R.a*R.rep;c.textAlign='left';for(const{nom,e,tx,ty}of R.noms||[]){
        c.beginPath();c.arc(e[0],e[1],.55*u,0,TAU);c.fillStyle='#fff';c.fill();c.lineWidth=.22*u;c.strokeStyle='#0a1a2c';c.stroke();c.lineWidth=.6*u;c.strokeStyle='rgba(4,14,28,.85)';c.strokeText(nom,tx,ty+.1*u);c.fillStyle='#fff';c.fillText(nom,tx,ty+.1*u)}}
    if(q.type==='lieu'&&R.pin>.001){const[x,y]=ecr(g.foyer),k=R.pin,yy=y-(1-k)*34*u;c.globalAlpha=R.a*Math.min(1,k*4);
      c.beginPath();c.ellipse(x+(1-k)*6*u,y+.2*u,1.5*u*(.4+.6*k),.55*u*(.4+.6*k),0,0,TAU);c.fillStyle='rgba(0,0,0,.45)';c.fill();
      const r=1.75*u,hy=yy-4.3*u,gr=c.createRadialGradient(x-r*.4,hy-r*.4,r*.1,x,hy,r*1.2);gr.addColorStop(0,'#ff8a8f');gr.addColorStop(.45,'#e63946');gr.addColorStop(1,'#a3141f');
      c.beginPath();c.arc(x,hy,r,Math.PI*.82,Math.PI*.18);c.lineTo(x,yy);c.closePath();c.fillStyle=gr;c.fill();c.lineWidth=.28*u;c.strokeStyle='#5d0b12';c.stroke();c.beginPath();c.arc(x,hy,r*.42,0,TAU);c.fillStyle='#fff';c.fill()}
    if(S&&R.sg>.01){c.save();c.globalAlpha=R.a*Math.min(1,R.sg*1.5);c.translate(S.x,S.y);c.scale(R.sg,R.sg);const w=S.w,h=S.h;
      c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=1.6*u;c.shadowOffsetY=.5*u;rectRond(c,-w/2,-h/2,w,h,.9*u);c.fillStyle='#fff';c.fill();c.shadowColor='transparent';
      rectRond(c,-w/2+.42*u,-h/2+.42*u,w-.84*u,h-.84*u,.6*u);c.lineWidth=.5*u;c.strokeStyle='#d5202a';c.stroke();
      c.fillStyle='#111';c.font=`800 ${3.1*u}px Overpass,sans-serif`;c.textAlign='center';c.textBaseline='middle';S.lignes.forEach((l,i)=>c.fillText(l,0,(i-(S.lignes.length-1)/2)*3.6*u+.15*u));c.restore()}}
  c.globalAlpha=1;c.globalCompositeOperation='lighter';for(const p of SC.P){const k=1-p.t/p.v;if(k<=0)continue;let a=Math.min(1,k*1.8);if(k<.45)a*=.55+.45*Math.sin(p.t*38+p.x);
    if(p.f){c.fillStyle=`rgba(${p.col},${k*k*.5})`;c.beginPath();c.arc(p.x,p.y,p.r*(1.3-k),0,TAU);c.fill();continue}
    c.fillStyle=`rgba(${p.col},${a*.13})`;c.beginPath();c.arc(p.x,p.y,p.r*3.2,0,TAU);c.fill();c.strokeStyle=`rgba(${p.col},${a})`;c.lineWidth=p.r*(.55+.5*k);c.beginPath();c.moveTo(p.x-p.vx*.11,p.y-p.vy*.11);c.lineTo(p.x,p.y);c.stroke();c.fillStyle=`rgba(255,255,255,${a*.9})`;c.beginPath();c.arc(p.x,p.y,p.r*.42,0,TAU);c.fill()}
  c.globalCompositeOperation='source-over'}
function gerbe(x,y,n,col,v,g){const u=SC.L.u;for(let i=0;i<n;i++){const a=alea(0,TAU),s=(g?Math.sqrt(alea(.3,1)):alea(.25,1))*v*u;SC.P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,v:g?alea(1,1.9):alea(.6,1.5),r:alea(.2,.36)*u,col,g:(g||0)*u})}if(g)SC.P.push({x,y,vx:0,vy:0,t:0,v:.35,r:9*u,col,g:0,f:1})}
function maj(d){avance();
  for(const p of SC.P){p.t+=d;p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=p.g*d;p.vx*=1-d*1.5;p.vy*=1-d*1.5}for(let i=SC.P.length-1;i>=0;i--)if(SC.P[i].t>SC.P[i].v)SC.P.splice(i,1);if(SC.P.length>700)SC.P.splice(0,SC.P.length-700);
  if(SC.etape==='fin'&&SC.t>SC.feu){SC.feu=SC.t+alea(.5,1.1);const Z=SC.L.zone;gerbe(Z.x+alea(.12,.88)*Z.w,Z.y+alea(.1,.75)*Z.h,120,['255,196,70','255,84,96','96,170,255','120,255,150','255,232,170','214,130,255'][Math.floor(Math.random()*6)],30,7);SON.fusee()}}
let der=0,lent=0,vus=0;
function trame(m){const dt=Math.min(.05,(m-der)/1000||0);der=m;if(pret){if(SC.passe&&SC.passe!==SC.etape)SC.passe=null;for(let i=SC.passe?14:1;i>0;i--){const d=dt*VIT;SC.t+=d;maj(d)}tReel+=dt;CARTE.dessine(tReel);dessus();
    /* carte graphique trop lente : on calcule l'image de la carte un peu moins fine */
    if(vus<150){vus++;if(vus>30&&dt>.034)lent++;if(vus===150&&lent>60&&QUAL>.6){QUAL*=.7;vus=lent=0;monte()}}}
  requestAnimationFrame(trame)}

/* ---------- le tirage des questions ---------- */
function tire(niv,n,pris){
  let vu=[];try{vu=JSON.parse(localStorage.getItem(P.cle+'_vus')||'[]')}catch(e){}
  const ok=q=>!CFG.sans.includes(q.cat)&&!pris.has(q.id);let c=QS.filter(q=>ok(q)&&q.niv===niv&&!vu.includes(q.id));
  if(c.length<n){const ids=new Set(QS.filter(q=>q.niv===niv).map(q=>q.id));vu=vu.filter(i=>!ids.has(i));c=QS.filter(q=>ok(q)&&q.niv===niv)}
  c=melange(c);if(c.length<n)c=c.concat(melange(QS.filter(q=>ok(q)&&q.niv!==niv)).sort((a,b)=>Math.abs(a.niv-niv)-Math.abs(b.niv-niv)));
  const out=[],nc={},nt={},lc=Math.max(1,Math.ceil(n/3));
  for(let tour=0;out.length<n&&tour<3;tour++)for(const q of c){if(out.length>=n)break;if(out.includes(q))continue;if(tour<1&&(nc[q.cat]||0)>=lc)continue;if(tour<2&&q.type!=='lieu'&&(nt[q.type]||0)>=((P.parType||{})[q.type]||1))continue;out.push(q);nc[q.cat]=(nc[q.cat]||0)+1;nt[q.type]=(nt[q.type]||0)+1}
  try{localStorage.setItem(P.cle+'_vus',JSON.stringify(vu.concat(out.map(q=>q.id))))}catch(e){}return melange(out)}
function plan(dep){
  const pris=new Set(),force=(URLP.get('q')||'').split(',').filter(Boolean).map(i=>QS.find(q=>q.id===i)).filter(Boolean),M=[];
  for(let m=dep;m<P.manches.length;m++){const L=(force.length?force.splice(0,CFG.nq):tire(pub().niv[m],CFG.nq,pris)),its=L.map(q=>({q}));L.forEach(q=>pris.add(q.id));
    if(CFG.surprises&&its.length>1&&!URLP.get('q')){
      if(m===1){const i=its.length-1;its[i].twist='envers'}
      if(m===2&&P.nuit&&!CFG.sans.includes(P.nuit)){let i=its.findIndex(t=>t.q.cat===P.nuit&&t.q.type==='lieu');if(i<0){const c=melange(QS.filter(q=>q.cat===P.nuit&&q.type==='lieu'&&!pris.has(q.id)&&q.niv<=pub().niv[m]));if(c.length){i=Math.min(1,its.length-2);its[i]={q:c[0]};pris.add(c[0].id)}}if(i>=0&&i<its.length-1)its[i].twist='nuit'}}
    if(m===P.manches.length-1&&its.length)its[its.length-1].dbl=true;M.push({m,its})}
  if(URLP.get('twist')&&M[0]&&M[0].its[0])M[0].its[0].twist=URLP.get('twist');return M}
const maxi=M=>M.reduce((s,x)=>s+x.its.reduce((a,t)=>a+3*(t.dbl?2:1),0),0);
const catNom=k=>(P.cats.find(c=>c[0]===k)||[0,''])[1];

/* ---------- la partie ---------- */
async function intro(){
  SC.etape='intro';R.q=null;E.nuit=0;E.zone=0;E.spot.i=0;E.phare.i=0;E.angle=0;E.sombre=0;E.nuages=1;E.aube=1;E.ax=1;E.ay=-.25;E.fleuves=0;
  const t=P.textes.intro;haut({cat:P.textes.sous,titre:P.titre,texte:t,ico:P.picto});bas(P.titre,'approchez de la carte');SON.fanfare();
  anime(E,{nuages:0},3.4,doux);anime(E,{aube:0},5,doux,.6);await att(GEOGAME.annonce(t,CFG.lecture))}
async function annonceManche(m,its){
  SC.etape='manche';const D=P.manches[m],t=D.mot;haut({cat:`Manche ${m+1} sur ${P.manches.length}`,titre:D.nom,texte:t,ico:'@1f6a9'});bas(`Manche ${m+1}`,D.nom);SON.gare();await att(GEOGAME.annonce(t,CFG.lecture))}
function leurres(f,n){const c=melange((P.reperes||[]).map(r=>[r[1],r[2]]).filter(p=>Math.hypot(p[0]-f[0],p[1]-f[1])>.22));return c.slice(0,n)}
async function question(it,i,n,m){
  const q=it.q,cat=it.dbl?'Points doublés':catNom(q.cat),D=CFG.temps;R.q=null;R.dbl=it.dbl?2:1;
  if(it.twist==='envers'){SC.etape='tourne';const t='Le nord passe en bas. Suivez la rose des vents !';haut({cat:'Surprise',titre:'La carte tourne !',texte:t,ico:'@1f9ed'});bas('La carte tourne !','');SON.tourne();await anime(E,{angle:Math.PI},2.4,doux);await att(2.2*CFG.lecture)}
  if(it.twist==='nuit'){SC.etape='nuit';const t='Il ne reste que les lumières des villes…';haut({cat:'Surprise',titre:'La nuit tombe',texte:t,ico:'@1f319'});bas('La nuit tombe','');SON.nuit();await anime(E,{nuit:1},1.8,doux);await att(2.2*CFG.lecture)}
  if(it.dbl){SC.etape='double';const t='La dernière question compte double : 6, 4 et 2 points.';haut({cat:'Finale',titre:'Points doublés',texte:t,ico:'@1f3c6'});bas('Points doublés','dernière question');SON.gare();await att(GEOGAME.annonce(t,CFG.lecture))}
  SC.etape='question';const consigne=P.textes.pose;haut({mode:'question',cat,titre:q.q,note:`Question ${i+1} sur ${n}. ${consigne}`,ico:q.ico,img:q.img,sec:D});bas(q.court,'');sec(D);SON.question();
  await att(Math.min(4,1.2+.3*q.q.split(' ').length)*CFG.lecture);await compte(D,true);
  SC.etape='stop';haut({titre:'Stop !',texte:'Plus personne ne touche aux ballotins.',ico:'@270b'});bas('Stop !','on ne touche plus');SON.stop();await att(2.2);
  /* la nuit tombe, le projecteur cherche */
  SC.etape='cherche';const g=geo(q),S=E.spot,L=leurres(g.foyer,2),d0=L[0]||[.5,.5];haut({mode:'question',cat,titre:q.q,note:'La nuit tombe : le projecteur cherche…',ico:q.ico,img:q.img});bas(q.court,'');SON.bas();
  S.x=d0[0];S.y=d0[1];S.r=.085;anime(E,{nuit:1},.9,doux);SON.roulement(.6+L.length*1.05+1.2);await anime(S,{i:1},.6);
  for(let j=1;j<L.length;j++){await anime(S,{x:L[j][0],y:L[j][1]},.8,doux);SON.hop();await att(.25)}
  await anime(S,{x:g.foyer[0],y:g.foyer[1],r:.055},1.2,doux);
  /* la réponse */
  SC.etape='reponse';R.q=q;R.a=1;R.an=0;R.pin=0;R.sg=0;R.rep=0;R.riv=0;prepare(q);SON.trouve();const[fx,fy]=ecr(R.g.foyer),k=pub().k;gerbe(fx,fy,60,'255,226,140',30);
  let regle;
  if(q.type==='lieu'){const c=P.cercles;regle=`Rond d’or : ${c[0][1]*R.dbl} points. Argent : ${c[1][1]*R.dbl}. Bronze : ${c[2][1]*R.dbl}.`;E.phare.x=q.x;E.phare.y=q.y;E.phare.r=c[2][0]*k/P.km*.8;
    anime(E.phare,{i:1.25},.35,sortie).then(()=>anime(E.phare,{i:.5},1.6,doux));anime(E,{zone:1},.6);anime(S,{i:0},.5);anime(R,{pin:1},.7,rebond);anime(R,{an:1},.8,sortie,.25);
    for(let j=0;j<3;j++)att(.3+j*.22).then(()=>SON.rond(j))}
  else if(q.type==='fleuve'){const b=P.bandes;regle=`Sur le tracé doré : ${b[0][1]*R.dbl} points. Argent : ${b[1][1]*R.dbl}. Bronze : ${b[2][1]*R.dbl}.`;const d=borne(R.g.len*3.2,1.8,3.2);SON.eau(d);
    await anime(R,{riv:1},d,doux,0,e=>{const p=sur(R.g,e);S.x=p[0];S.y=p[1]});anime(E,{zone:1},.6);anime(S,{i:0},.5);anime(R,{an:1},.7,sortie);for(let j=0;j<3;j++)att(.1+j*.22).then(()=>SON.rond(j))}
  else{regle=`Dedans : ${3*R.dbl} points. Dans la bande de bronze, tout près : ${P.pres[1]*R.dbl}.`;anime(E,{zone:1},.7);anime(S,{i:0},.6);anime(R,{an:1},.7,sortie);SON.rond(0)}
  anime(R,{sg:1},.5,ressort,.35);anime(R,{rep:1},.9,doux,.8);await att(q.type==='fleuve'?.5:1.1);
  haut({mode:'reponse',cat,ville:q.rep,texte:q.info,note:regle,ico:q.ico,img:q.img,vue:q.vue?P.vues+q.id+'.webp':''});bas(q.rep,'');
  await att(lecture(q.info)+4.5*CFG.lecture);
  /* on reprend les ballotins */
  SC.etape='ramasse';const suite=i<n-1?'Question suivante dans un instant.':'Fin de la manche.';haut({titre:'Reprenez vos ballotins',texte:suite,ico:'@1f9fa',sec:6});bas('Reprenez vos ballotins','');SON.haut();
  anime(E,{nuit:0,zone:0},1.1,doux);anime(E.phare,{i:0},.8);anime(R,{a:0},.7).then(()=>{if(R.q===q)R.q=null});if(it.twist==='envers')anime(E,{angle:0},2,doux,.8);await compte(6,false)}
async function scores(m,pts,fin){
  SC.etape='scores';const t=`Dites vos points à voix haute. Le maximum était de ${pts} points.`;haut({cat:`Fin de la manche ${m+1}`,titre:'Comptez vos points !',texte:t,ico:'@1f3c5'});bas('Comptez vos points','');SON.gare();await att(lecture(t)*.85)}
async function finale(max){
  SC.etape='fin';cache();SC.feu=SC.t+.3;anime(E,{nuit:1},1.6,doux);anime(E,{fleuves:1},2,doux);SON.fanfare();
  const T=P.textes.titres,F=$('fin');F.innerHTML=`<h3>${P.textes.fin}</h3><p>${typo(`Comptez vos points : le maximum était de ${max} points.`)}</p><ol>`+T.map(([f,nom,ico],i)=>{const a=Math.ceil(f*max),b=i?Math.ceil(T[i-1][0]*max)-1:max;
    return`<li><img src="${P.ico}${ico}.webp" alt=""><i>${i===T.length-1?'Moins de '+(b+1):!i?a+' et plus':a>=b?a:`${a} à ${b}`}</i><b>${nom}</b></li>`}).join('')+'</ol><div class="suite"></div>';
  F.classList.add('vu');bas('Comptez vos points','');await att(9*CFG.lecture);
  const s=F.querySelector('.suite');for(let d=12;d>0;d--){s.textContent=`Nouvelle partie dans ${d} s`;await att(1)}
  F.classList.remove('vu');await anime(E,{nuit:0,fleuves:0},1,doux)}
async function partie(dep,direct){
  const M=plan(dep),max=maxi(M);SC.plan=M;SON.musique(true);if(!dep&&!direct)await intro();else{E.nuages=0;E.aube=0;E.nuit=0;E.angle=0}
  for(const{m,its}of M){SC.manche=m;if(window.GEOGAME&&GEOGAME.maj)GEOGAME.maj();await annonceManche(m,its);for(let i=0;i<its.length;i++)await question(its[i],i,its.length,m);if(m<P.manches.length-1)await scores(m,its.length*3)}
  await finale(max)}

/* ---------- lancement, arrêt, fiche des réglages ---------- */
function stoppe(){GEN++;attentes=[];tweens=[];SC.passe=null;SC.P=[];R.q=null;E.nuit=0;E.zone=0;E.spot.i=0;E.phare.i=0;E.angle=0;E.nuages=0;E.aube=0;E.fleuves=0;E.sombre=0;cache();SON.haut()}
function vitrine(){stoppe();SC.etape='vitrine';E.fleuves=1;E.sombre=.25}
async function boucle(dep,direct){const g=++GEN;attentes=[];tweens=[];let d=dep||0;try{while(g===GEN){await partie(d,direct);d=0;direct=false}}catch(e){console.error(e)}}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(document.body.classList.contains('jeu'))document.body.classList.add('calme')},3000)}
function lance(plein){if(!pret||SC.enJeu)return;SON.init();if(plein!==false)try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  document.body.classList.remove('fiche');document.body.classList.add('jeu');SC.enJeu=true;stoppe();boucle(Math.max(0,(GEOGAME.dep.n||1)-1)+(+URLP.get('manche')||0));calme()}
function arret(){if(!SC.enJeu)return;SC.enJeu=false;SON.musique(false);document.body.classList.remove('jeu','calme');document.body.classList.add('fiche');vitrine()}
function estime(){const q=3.5+CFG.temps+2.2+4.5+(9+4.5)*CFG.lecture+6;return Math.max(3,Math.round((P.manches.length*CFG.nq*q+50)/60))}
function majFiche(){
  $('fDuree').textContent=`Une partie dure environ ${estime()} minutes avec ces réglages : ${P.manches.length*CFG.nq} questions en ${P.manches.length} manches. Ensuite, une nouvelle partie démarre toute seule, avec d’autres questions.`;
  const ligne=(k,nom,L,pres)=>`<div class="ligne"><span>${nom}</span><div class="choix" data-k="${k}">${L.map(([v,t],i)=>`<button type="button" data-i="${i}" aria-pressed="${pres(v)}">${t}</button>`).join('')}</div></div>`;
  $('fRegl').innerHTML=REGL.filter(l=>!(MUR&&l[0]==='rappel')).map(([k,nom,L])=>ligne(k,nom,L,v=>CFG[k]===v)).join('')+ligne('sans','Thèmes',P.cats.map(c=>[c[0],c[1]]),v=>!CFG.sans.includes(v))}
async function demarre(){
  majFiche();const D=GEOGAME.depart(P.manches.map(m=>m.nom),$('fRegl'),true);
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k,i=+b.dataset.i;
    if(k==='sans'){const c=P.cats[i][0],j=CFG.sans.indexOf(c);if(j>=0)CFG.sans.splice(j,1);else if(CFG.sans.length<P.cats.length-1)CFG.sans.push(c)}else CFG[k]=REGL.find(l=>l[0]===k)[2][i][0];
    try{localStorage.setItem(P.cle+'_reg',JSON.stringify(CFG))}catch(x){}majFiche();const f=$('fRegl').querySelector(`[data-k="${k}"] [data-i="${i}"]`);if(f)f.focus();if(k==='forme'||k==='rappel')monte()};
  $('go').onclick=()=>lance();$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});addEventListener('mousemove',calme);
  /* → : l'étape en cours défile en accéléré jusqu'à la suivante ; ← : on reprend à la manche d'avant */
  GEOGAME.commandes({actif:()=>SC.enJeu,suite(){SC.passe=SC.etape},retour(){const m=Math.max(0,SC.manche-(SC.etape==='manche'?1:0));stoppe();boucle(m,true)},nom:()=>'Passer',nomRetour:()=>'Manche précédente'});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  let tr=0;addEventListener('resize',()=>{clearTimeout(tr);tr=setTimeout(()=>{if(pret)monte()},150)});
  $('go').disabled=true;$('go').textContent='Chargement de la carte…';
  try{P.banc=BANC;await Promise.all([CARTE.init(cv,P),Promise.race([Promise.all(['800 40px Overpass','600 40px Overpass','900 40px Overpass'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))])])}
  catch(e){console.error(e);$('go').textContent='La carte ne s’affiche pas sur cet appareil';return}
  $('go').disabled=false;$('go').textContent='Lancer la partie';monte();pret=true;vitrine();if(!BANC)requestAnimationFrame(trame);
  if(URLP.get('auto')){window.__banc=true;lance(false)}}
/* pour les bancs d'essai (?banc=1 : pas de boucle d'affichage, on avance l'horloge à la main puis on dessine une image) */
window.G={SC,CFG,R,E,get vit(){return VIT},set vit(v){VIT=v},lance,arret,plan,tire,geo,prepare,
  montre(q){stoppe();SC.etape='essai';R.q=q;R.dbl=1;R.a=R.an=R.pin=R.sg=R.rep=R.riv=1;E.nuit=1;E.zone=1;prepare(q)},
  async avance(s,pas){pas=pas||1/20;for(let t=0;t<s;t+=pas){SC.t+=pas;maj(pas);await null;await null}},
  async jusqu(et,max){for(let t=0;t<(max||120)&&SC.etape!==et;t+=.05){SC.t+=.05;maj(.05);await null;await null}return SC.etape},
  rend(){tReel+=.4;CARTE.dessine(tReel);dessus()}};
demarre();
