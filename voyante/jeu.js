/* La voyante : le déroulé de la séance. Tout tourne seul, sans arbitre et sans capteur :
   tirages (donne, choix, cartes retournées une à une), prophéties qui s'accomplissent plus tard, grande prédiction finale. */
'use strict';
const $=id=>document.getElementById(id);
const REGL=[
  ['n','Nombre de cartes (joueurs)',[2,3,4,5,6,7,8,9,10].map(v=>[v,String(v)])],
  ['duree','Séance',[[2,'Courte (2 tirages)'],[3,'Normale (3 tirages)'],[4,'Longue (4 tirages)']]],
  ['lecture','Temps de lecture',[[1,'Normal'],[1.35,'Long'],[1.7,'Très long']]],
  ['forme','Forme de l’image au sol',[['e','Comme l’écran'],['c','Carrée']]],
  ['rappel','Rappel retourné en bas',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique d’ambiance',[[1,'Oui'],[0,'Non']]],
  ['sons','Bruitages',[[1,'Oui'],[0,'Non']]]];
const CFG={n:6,duree:3,lecture:1,forme:'e',rappel:1,musique:1,sons:1};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('voyante_reg')||'{}'))}catch(e){}
const URLP=new URLSearchParams(location.search);
for(const k of['n','duree','lecture'])if(URLP.get(k))CFG[k]=+URLP.get(k);if(URLP.get('forme'))CFG.forme=URLP.get('forme');
CFG.n=borne(Math.round(CFG.n)||6,2,10);CFG.duree=borne(Math.round(CFG.duree)||3,2,4);
let VIT=+(URLP.get('vit')||1),DPR=1,GEN=0,pret=false;
const SC={L:null,t:0,nappe:null,bougies:[],boule:{e:.15,eC:.15,pal:'calme'},nuit:0,nuitC:0,tremble:0,flash:0,brille:0,cartes:[],orb:[],P:[],effet:null,follet:{x:0,y:0,a:0,tr:[]},grande:null,etape:'',enJeu:false,attente:[]};
const cv=$('table'),cx=cv.getContext('2d');
const HT={el:$('haut'),med:$('haut').querySelector('.medaillon'),mots:$('haut').querySelector('.mots'),b:$('haut').querySelector('b'),small:$('haut').querySelector('small'),p:$('haut').querySelector('p'),em:$('haut').querySelector('em'),sec:$('haut').querySelector('.sec')};
const BS={el:$('bas'),b:$('bas').querySelector('b'),span:$('bas').querySelector('span')};

/* ---------- attendre et animer, sur l'horloge du jeu ---------- */
let attentes=[],tweens=[];
const att=s=>new Promise(res=>attentes.push({t:SC.t+s,res}));
function anime(o,cibles,dur,ease,retard,pas){return new Promise(res=>tweens.push({o,cibles,dep:null,t0:SC.t+(retard||0),dur:Math.max(.001,dur),ease:ease||doux,res,pas}))}
function avance(){
  for(let i=attentes.length-1;i>=0;i--){const a=attentes[i];if(SC.t>=a.t){attentes.splice(i,1);a.res()}}
  for(let i=tweens.length-1;i>=0;i--){const w=tweens[i];if(SC.t<w.t0)continue;if(!w.dep){w.dep={};for(const k in w.cibles)w.dep[k]=w.o[k]}
    const k=Math.min(1,(SC.t-w.t0)/w.dur),e=w.ease(k);for(const c in w.cibles)w.o[c]=mel(w.dep[c],w.cibles[c],e);if(w.pas)w.pas(e);if(k>=1){tweens.splice(i,1);w.res()}}}
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const auHasard=L=>L[Math.floor(Math.random()*L.length)];
const lecture=t=>Math.max(6,1.2+.5*t.trim().split(/\s+/).length)*CFG.lecture;
/* tirer sans répétition d'une séance à l'autre */
function pioche(cle,liste,n,id){let vus=[];try{vus=JSON.parse(localStorage.getItem('voyante_vus_'+cle)||'[]')}catch(e){}
  let dispo=liste.filter(x=>!vus.includes(id(x)));if(dispo.length<n){vus=[];dispo=liste.slice()}
  const pris=melange(dispo).slice(0,n);try{localStorage.setItem('voyante_vus_'+cle,JSON.stringify(vus.concat(pris.map(id))))}catch(e){}return pris}

/* ---------- mise en place selon la taille de l'image ---------- */
function calcule(){
  /* « Forme de l'image au sol : carrée » : l'écran est large mais l'image projetée est écrasée en carré.
     On compose alors pour un carré (W = H) et tout est étiré de « ex » en largeur : au sol, les ronds restent ronds. */
  const H=innerHeight,W=CFG.forme==='c'&&innerWidth>H?H:innerWidth,ex=innerWidth/W,u=Math.min(W,H)/100,m=2.2*u,N=CFG.n,etroit=W/H<1.3;
  const hB=borne(H*.27,22*u,30*u),rB=hB*.3,boule={x:1.4*u+rB*2.06,y:hB*.5+.5*u,r:rB};
  const px=boule.x+rB*1.24+2.4*u,pan={x:px,y:m*.95,w:W-px-m*1.15,h:hB-m*1.25};
  const hS=CFG.rappel?7.6*u:1.4*u,cb=7*u,zx=m+cb+1.4*u,zone={x:zx,y:hB+1.5*u,w:W-2*zx,h:H-hB-hS-2.8*u};zone.cx=zone.x+zone.w/2;zone.cy=zone.y+zone.h/2;
  let mieux=null;for(let r=1;r<=3&&r<=N;r++){if(N>=6&&r===1&&zone.w/zone.h<3.4)continue;const cols=Math.ceil(N/r),gap=2.8*u,gv=4.2*u,w=Math.min((zone.w-(cols-1)*gap)/cols,((zone.h-(r-1)*gv)/r)/1.5,zone.h*.86/1.5);if(!mieux||w>mieux.w*1.02)mieux={r,cols,w}}
  const cw=mieux.w,ch=cw*1.5,places=[],R=graine(N*7+3);let reste=N;
  for(let k=0;k<mieux.r;k++){const nk=Math.ceil(reste/(mieux.r-k));reste-=nk;const pas=Math.min(zone.w/mieux.cols,cw*2.7);for(let i=0;i<nk;i++)places.push({x:zone.cx+(i-(nk-1)/2)*pas,y:zone.cy+(k-(mieux.r-1)/2)*(ch+4.2*u),rot:(R()-.5)*.07})}
  const by=[zone.y+zone.h*.2,zone.y+zone.h*.8],bx=[m+cb*.5+.7*u,W-m-cb*.5-.7*u],bougies=[];for(const y of by)for(const x of bx)bougies.push({x,y,r:3.5*u});
  return{W,H,ex,u,dpr:DPR,hB,boule,pan,zone,carte:{w:cw,h:ch},places,bougies,etroit}}
const FACES={};
function face(a,proph,w,h){const k=a.cle+(proph?'P':'')+Math.round(w);return FACES[k]||(FACES[k]=fabFace(a,w*DPR*1.16,h*DPR*1.16,proph))}
function monte(){
  DPR=Math.min(2,window.devicePixelRatio||1);const L=SC.L=calcule();cv.width=Math.round(L.W*L.ex*DPR);cv.height=Math.round(L.H*DPR);{const h=$('hud').style;h.width=L.W+'px';h.transform=L.ex>1.001?`scaleX(${L.ex})`:''}
  for(const k in FACES)delete FACES[k];SC.nappe=fabNappe(L);SC.dos=fabDos(L.carte.w*DPR*1.16,L.carte.h*DPR*1.16);SC.ombre=fabOmbre(160,240);
  const anciennes=SC.bougies;SC.bougies=L.bougies.map((b,i)=>Object.assign({k:i+1,feu:1,feuC:1,vent:null,souffle:0},anciennes[i]?{feu:anciennes[i].feu,feuC:anciennes[i].feuC}:{},b));
  const s=HT.el.style;s.left=L.pan.x+'px';s.top=L.pan.y+'px';s.width=L.pan.w+'px';s.height=L.pan.h+'px';HT.el.classList.toggle('etroit',L.etroit);BS.el.style.display=CFG.rappel?'':'none';
  for(const k of SC.cartes){if(k.pl!=null&&L.places[k.pl]){const p=L.places[k.pl];k.x=p.x;k.y=p.y;k.rot=p.rot}k.w=L.carte.w;k.h=L.carte.h;k.dos=SC.dos;if(k.d)k.face=face(k.d.a,k.d.proph,k.w,k.h)}}

/* ---------- textes : grand panneau du haut, rappel retourné du bas ---------- */
/* Espaces insécables du français : jamais de « ! », « ? » ou « : » seul en début de ligne. */
const typo=t=>(t||'').replace(/ ([!?;:»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
function haut(o){
  HT.b.textContent=typo(o.titre);HT.small.textContent=typo(o.sous);HT.p.textContent=typo(o.texte);HT.em.textContent=typo(o.note);HT.sec.textContent=o.sec!=null?o.sec:'';
  HT.el.classList.toggle('rouge',!!o.rouge);HT.el.classList.toggle('centre',!!o.centre||!o.med);
  const m=HT.med;if(o.med&&!SC.L.etroit){m.hidden=false;const t=Math.round(SC.L.pan.h*.86*DPR);m.width=m.height=t;m.getContext('2d').drawImage(o.med,0,0,t,t)}else m.hidden=true;
  HT.el.classList.add('vu');ajuste();if(HT.mots.animate)HT.mots.animate([{opacity:0,transform:'translateY(.8vmin)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})}
function ajuste(){let t=4.6;const lim=HT.mots.clientHeight;for(;;){HT.p.style.fontSize=t+'vmin';HT.em.style.fontSize=Math.min(3.1,t*.72)+'vmin';let h=0,n=0;for(const e of HT.mots.children){if(e.offsetHeight){h+=e.offsetHeight;n++}}h+=(n-1)*SC.L.u*.5;if(h<=lim||t<=2.6)break;t-=.2}}
function bas(titre,txt,rouge){BS.b.textContent=typo(titre);BS.span.textContent=typo(txt);BS.el.classList.toggle('rouge',!!rouge);BS.el.classList.toggle('vu',!!(titre||txt)&&!!CFG.rappel)}
function cache(){HT.el.classList.remove('vu');BS.el.classList.remove('vu')}

/* ---------- dessin ---------- */
function gerbe(x,y,n,col,v){const u=SC.L.u;for(let i=0;i<n;i++){const a=alea(0,TAU),s=alea(.25,1)*v*u;SC.P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,v:alea(.5,1.2),r:alea(.5,1.4)*u,col})}}
function dessineCarte(c,k){
  const u=SC.L.u,w=k.w,h=k.h,s=k.ech*(1+.13*k.haut),rot=k.rot+(SC.tremble?Math.sin(SC.t*23+k.i*1.7)*.025*SC.tremble:0);if(k.a<=.01)return;
  const o=SC.ombre,dec=(.3+k.haut*2.4)*u;c.save();c.translate(k.x+dec*.7,k.y+dec);c.rotate(rot);c.globalAlpha=k.a*(.62-.22*k.haut);const os=w*s/160*(1+k.haut*.06);c.drawImage(o,-o.width/2*os,-o.height/2*os,o.width*os,o.height*os);c.restore();
  if(k.lum>.01){const col=k.d&&k.d.proph?[255,110,90]:[255,214,120];c.globalCompositeOperation='lighter';pose(c,col,k.x,k.y,h*s*.95,.5*k.lum*(.85+.15*Math.sin(SC.t*4)));c.globalCompositeOperation='source-over'}
  let yy=k.y-k.haut*1.3*u;if(k.plaf){const d=SC.L.hB+.3*u-(yy-h*s/2);if(d>0)yy+=d}/* une carte qu'on retourne ne passe pas sous le panneau du haut */
  c.save();c.translate(k.x,yy);c.rotate(rot);const cs=Math.cos(k.tour*Math.PI),sx=Math.max(.025,Math.abs(cs));c.scale(s*sx,s);c.globalAlpha=k.a;
  c.drawImage(cs>=0?k.dos:k.face,-w/2,-h/2,w,h);
  if(sx<.98){c.fillStyle=`rgba(0,0,0,${.5*(1-sx)})`;rectRond(c,-w/2,-h/2,w,h,w*.07);c.fill()}
  if(k.sombre>.01){c.fillStyle=`rgba(10,3,18,${.62*k.sombre})`;rectRond(c,-w/2,-h/2,w,h,w*.07);c.fill()}
  if(SC.brille>.01&&k.tour===0&&k.haut===0){ // reflet qui court sur la dorure
    const ph=((SC.t*.42+k.i*.19)%1.6)/1,x0=mel(-w*1.2,w*1.2,ph);if(ph<1){c.save();rectRond(c,-w/2,-h/2,w,h,w*.07);c.clip();c.globalCompositeOperation='lighter';const g=c.createLinearGradient(x0-w*.3,-h*.2,x0+w*.3,h*.2);g.addColorStop(0,'rgba(255,240,190,0)');g.addColorStop(.5,`rgba(255,240,190,${.34*SC.brille})`);g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);c.restore()}}
  if(k.lum>.01){const col=k.d&&k.d.proph?'255,150,120':'255,232,160';c.globalCompositeOperation='lighter';for(const[lw,a]of[[2.4*u,.1],[1.2*u,.22],[.4*u,.85]]){c.strokeStyle=`rgba(${col},${a*k.lum})`;c.lineWidth=lw/s;rectRond(c,-w/2,-h/2,w,h,w*.07);c.stroke()}c.globalCompositeOperation='source-over'}
  c.restore()}
function dessine(){
  const c=cx,L=SC.L,u=L.u,t=SC.t;c.setTransform(DPR*L.ex,0,0,DPR,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  c.drawImage(SC.nappe,0,0,L.W,L.H);
  const tri=SC.cartes.slice().sort((a,b)=>a.haut-b.haut||a.z-b.z);for(const k of tri)dessineCarte(c,k);
  c.globalCompositeOperation='lighter';for(const b of SC.bougies)lueurBougie(c,b,t,1);c.globalCompositeOperation='source-over';
  for(const b of SC.bougies)dessineBougie(c,b,t);
  if(SC.nuit>.005){c.fillStyle=`rgba(5,2,14,${SC.nuit})`;c.fillRect(0,0,L.W,L.H)}
  if(SC.effet)SC.effet.dessine(c);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  if(SC.grande)dessineCarte(c,SC.grande);
  dessineBoule(c,L.boule,t,SC.boule);
  for(const o of SC.orb){if(o.a<=.01)continue;const d=L.boule.r*.64*o.ech;c.globalCompositeOperation='lighter';pose(c,[255,120,90],o.x,o.y,d*1.1,.5*o.a*(.8+.2*Math.sin(t*3+o.ph)));c.globalCompositeOperation='source-over';c.globalAlpha=o.a;c.drawImage(o.spr,o.x-d/2,o.y-d/2,d,d);c.globalAlpha=1}
  c.globalCompositeOperation='lighter';
  for(const p of SC.P){const k=1-p.t/p.v;if(k>0)pose(c,p.col,p.x,p.y,p.r*(.6+k),k)}
  const F=SC.follet;if(F.a>.01){for(let i=F.tr.length-1;i>=0;i--){const p=F.tr[i],f=1-i/F.tr.length;pose(c,i<5?[255,240,200]:[190,130,255],p[0],p[1],u*(.8+2.2*f),.55*f*F.a)}
    pose(c,[200,150,255],F.x,F.y,u*6.5,.6*F.a);pose(c,[255,236,170],F.x,F.y,u*3.4,.9*F.a);pose(c,[255,255,255],F.x,F.y,u*1.5,F.a)}
  if(SC.flash>.01){c.fillStyle=`rgba(226,232,255,${SC.flash*.5})`;c.fillRect(0,0,L.W,L.H)}
  c.globalCompositeOperation='source-over'}
function maj(d){
  const L=SC.L,B=L.boule;avance();
  SC.nuit+=(SC.nuitC-SC.nuit)*Math.min(1,d*3.2);SC.boule.e+=(SC.boule.eC-SC.boule.e)*Math.min(1,d*2.5);SC.flash=Math.max(0,SC.flash-d*2.6);
  for(const b of SC.bougies)b.feu+=(b.feuC-b.feu)*Math.min(1,d*(b.feuC>b.feu?2.2:6));
  for(const p of SC.P){p.t+=d;p.x+=p.vx*d;p.y+=p.vy*d;p.vx*=1-d*1.6;p.vy*=1-d*1.6}if(SC.P.length>600)SC.P.splice(0,SC.P.length-600);for(let i=SC.P.length-1;i>=0;i--)if(SC.P[i].t>SC.P[i].v)SC.P.splice(i,1);
  const F=SC.follet;if(F.a>.01){F.tr.unshift([F.x,F.y]);if(F.tr.length>26)F.tr.pop();if(Math.random()<d*30)SC.P.push({x:F.x,y:F.y,vx:alea(-3,3)*L.u,vy:alea(-3,3)*L.u,t:0,v:alea(.4,.9),r:alea(.3,.8)*L.u,col:[255,226,160]})}else F.tr.length=0;
  SC.orb.forEach((o,i)=>{if(o.libre)return;const n=SC.orb.filter(q=>!q.libre).length,j=SC.orb.filter((q,m)=>!q.libre&&m<i).length,a=Math.PI+(j-(n-1)/2)*.52+Math.sin(SC.t*.8+o.ph)*.05,hx=B.x+Math.cos(a)*B.r*1.72,hy=B.y+Math.sin(a)*B.r*1.72,v=Math.min(1,d*3.5);o.x+=(hx-o.x)*v;o.y+=(hy-o.y)*v;o.ech+=(1-o.ech)*v});
  if(SC.effet){SC.effet.t+=d;SC.effet.maj(d)}}
let der=0;
function trame(maintenant){const dt=Math.min(.05,(maintenant-der)/1000||0);der=maintenant;if(pret){if(SC.passe&&SC.passe!==SC.etape)SC.passe=null;
  for(let i=SC.passe?14:1;i>0;i--){const d=dt*VIT;SC.t+=d;maj(d)}dessine()}requestAnimationFrame(trame)}

/* ---------- la séance ---------- */
function carteNeuve(d,i,x,y){const L=SC.L;return{i,z:i,d,pl:null,x,y,rot:alea(-.05,.05),ech:1,haut:0,tour:0,a:0,lum:0,sombre:0,w:L.carte.w,h:L.carte.h,dos:SC.dos,face:d?face(d.a,d.proph,L.carte.w,L.carte.h):SC.dos}}
function eclaire(actif){for(const c of SC.cartes)anime(c,{sombre:c===actif?0:c.tour>=1?.48:actif?.26:0},.4)}
function vole(F,x1,y1,dur){const x0=F.x,y0=F.y,dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,o=alea(-.3,.3)*l,o2={k:0};return anime(o2,{k:1},dur,doux,0,e=>{const s=Math.sin(e*Math.PI)*o;F.x=mel(x0,x1,e)-dy/l*s;F.y=mel(y0,y1,e)+dx/l*s})}

async function intro(){
  SC.etape='intro';for(const b of SC.bougies){b.feu=0;b.feuC=0}SC.boule.eC=.1;SC.boule.pal='calme';SC.cartes=[];SC.orb=[];SC.attente=[];SC.grande=null;
  const txt=auHasard(ACCUEILS);haut({centre:true,sous:'Voyante extralucide',titre:'Madame Irma',texte:txt});bas('La voyante','approchez de la table');
  await att(.8);for(const b of SC.bougies){b.feuC=1;SON.allume();gerbe(b.x,b.y,8,[255,200,110],6);await att(.55)}
  SC.boule.eC=.45;SON.mystere();await att(Math.max(3,lecture(txt)-5))}

async function donne(t,T,th,liste){
  SC.etape='donne';const L=SC.L,Z=L.zone,N=liste.length,u=L.u,an=THEMES[th].annonce;
  haut({centre:true,sous:`Tirage ${t+1} sur ${T}`,titre:THEMES[th].titre,texte:an});bas(THEMES[th].titre,`tirage ${t+1} sur ${T}`);SC.boule.eC=.4;SC.boule.pal='calme';
  SC.cartes=liste.map((d,i)=>carteNeuve(d,i,Z.cx-i*.09*u,Z.cy-i*.13*u));SON.glisse();
  await Promise.all(SC.cartes.map(k=>anime(k,{a:1},.4)));
  for(let p=0;p<2;p++){SON.glisse();SC.cartes.forEach((k,i)=>anime(k,{rot:(i-(N-1)/2)*.9/Math.max(3,N)*(p?-1:1),x:Z.cx+(i-(N-1)/2)*1.3*u*(p?-1:1)},.3));await att(.36);SC.cartes.forEach((k,i)=>anime(k,{rot:alea(-.04,.04),x:Z.cx-i*.09*u},.26));await att(.34)}
  await att(lecture(an)*.5);
  for(let i=N-1;i>=0;i--){const k=SC.cartes[i],p=L.places[i];k.pl=i;k.rot=p.rot+Math.PI*(i%2?1:-1);SON.glisse();anime(k,{x:p.x,y:p.y,rot:p.rot},.62,sortie);anime(k,{haut:.9},.22,sortie).then(()=>anime(k,{haut:0},.4,entree));await att(.17)}
  await att(.7)}

async function choix(t){
  SC.etape='choix';const d=Math.round((t?11:15)*Math.sqrt(CFG.lecture))+(CFG.n>6?2:0);
  haut({titre:'Choisis ta carte',sous:'Une personne par carte',texte:'Pose un pied sur la carte qui t’appelle. Fais confiance à ton instinct !',sec:d});bas('Choisis une carte','pose un pied dessus');
  SC.brille=1;for(let s=d;s>0;s--){HT.sec.textContent=s;if(s<=3)SON.tic();await att(1)}HT.sec.textContent='';SC.brille=0;
  SC.etape='faits';haut({centre:true,titre:'Les jeux sont faits',texte:'Reste sur ta carte. Madame Irma interroge sa boule de cristal…'});bas('Reste sur ta carte','les cartes vont parler');SON.gong();SC.boule.eC=.8;SC.boule.pal='parle';
  await att(3.2*CFG.lecture)}

async function retourne(k){SON.retourne();k.plaf=true;await anime(k,{haut:1},.24,sortie);await anime(k,{tour:1},.56,doux);await anime(k,{haut:0},.26,entree);k.plaf=false;const pr=k.d&&k.d.proph;gerbe(k.x,k.y,pr?40:26,pr?[255,130,100]:[255,220,130],pr?26:19)}

async function revele(k,j,N,th){
  SC.etape='revele';const L=SC.L,F=SC.follet,B=L.boule,d=k.d,a=d.a;SC.boule.eC=.85;SC.boule.pal='parle';
  if(F.a<.5){F.x=B.x;F.y=B.y;F.tr.length=0}anime(F,{a:1},.3);SON.follet();
  const autres=SC.cartes.filter(c=>c!==k&&c.tour===0);
  if(j<2&&autres.length){const f=auHasard(autres);await vole(F,f.x,f.y,.8);anime(f,{lum:.5},.2).then(()=>anime(f,{lum:0},.35));await att(.5)} // il hésite sur une autre carte
  await vole(F,k.x,k.y,.8);
  eclaire(k);k.z=100+j;anime(k,{lum:1},.3);anime(F,{a:0},.4);await retourne(k);
  if(d.proph){const p=d.p;SC.etape='prophetie';SC.flash=.35;SON.mystere();
    haut({rouge:true,sous:'Prophétie',titre:a.nom,texte:p.annonce,note:p.groupe?'Elle concerne toute la table. Patience…':'Retiens bien ta carte : elle s’accomplira avant la fin du jeu.',med:fabMedaillon(a,256,true)});bas(a.nom,'prophétie à suivre…',true);
    await att(lecture(p.annonce)+3.5*CFG.lecture);
    const o={p,spr:fabMedaillon(a,160,true),x:k.x,y:k.y,ech:.3,a:0,ph:alea(0,TAU),libre:true};SC.orb.push(o);SON.follet();
    await anime(o,{a:1,ech:2.4,y:k.y-L.u*3},.45,sortie);o.libre=false;SC.attente.push(p);await att(.9)}
  else{SON.carillon();haut({sous:`${THEMES[th].titre} · carte ${j+1} sur ${N}`,titre:a.nom,texte:d.texte,med:fabMedaillon(a,256,false)});bas(a.nom,d.court);
    await att(lecture(d.texte))}
  anime(k,{lum:0},.4);SC.boule.eC=.5}

async function accomplit(p){
  SC.etape='tonnerre';const L=SC.L,Z=L.zone,a=ARCANES[p.cle],o=SC.orb.find(q=>q.p===p),F=SC.follet;anime(F,{a:0},.3);
  SON.tonnerre();SC.flash=.9;SC.nuitC=.5;SC.boule.pal='orage';SC.boule.eC=1;for(const c of SC.cartes)anime(c,{sombre:.6,lum:0},.4);
  const t1='Je sens quelque chose… Une prophétie est sur le point de s’accomplir !';haut({rouge:true,centre:true,titre:'Attendez !',texte:t1});bas('Une prophétie s’accomplit !','',true);
  await att(1.1);SON.tonnerre();SC.flash=.6;await att(3.6*CFG.lecture);
  /* le médaillon quitte la boule et devient une grande carte au milieu de la table */
  SC.etape='appel';const gh=Math.min(Z.h*.9,Z.w*.42*1.5),gw=gh/1.5,G={i:0,z:0,d:{a,proph:true},x:Z.cx,y:Z.cy,rot:0,ech:.05,haut:0,tour:1,a:0,lum:0,sombre:0,w:gw,h:gh,dos:SC.dos,face:fabFace(a,gw*DPR,gh*DPR,true)};
  if(o){o.libre=true;SON.follet();await anime(o,{x:Z.cx,y:Z.cy,ech:3},.7,doux);SC.orb.splice(SC.orb.indexOf(o),1)}
  SC.grande=G;SON.mystere();gerbe(Z.cx,Z.cy,50,[255,130,100],34);await anime(G,{ech:1,a:1,lum:1},.6,ressort);
  const rappel='Il était écrit : « '+p.annonce+' »',note=p.groupe?'Elle est pour toute la table : préparez-vous !':'Qui a tiré cette carte ? Avance au milieu de la table !';
  haut({rouge:true,sous:'La prophétie s’accomplit',titre:a.nom,texte:rappel,note,med:fabMedaillon(a,256,true)});bas(a.nom,p.groupe?'pour toute la table':'qui a tiré cette carte ?',true);
  await att(lecture(rappel)+3.5*CFG.lecture);
  /* l'effet */
  SC.etape='effet:'+p.cle;gerbe(Z.cx,Z.cy,40,[255,220,130],30);await anime(G,{ech:.3,a:0,lum:0},.4,entree);SC.grande=null;
  const D=Math.round(p.duree*(1+(CFG.lecture-1)*.5));SC.nuitC=0;SC.effet=creeEffet(p.cle,D);
  haut({rouge:true,titre:a.nom,texte:p.action,sec:D,med:fabMedaillon(a,256,true)});bas(a.nom,p.court,true);
  for(let s=D;s>0;s--){HT.sec.textContent=s;await att(1)}HT.sec.textContent='';
  SC.effet.fin();SC.effet=null;SC.nuitC=0;SC.tremble=0;for(const b of SC.bougies){b.feuC=1;b.vent=null;b.souffle=0}
  SC.etape='verdict';SON.bravo();SC.boule.pal='parle';SC.boule.eC=.7;for(const b of SC.bougies)gerbe(b.x,b.y,6,[255,200,110],6);
  haut({centre:true,titre:'Madame Irma ne se trompe jamais',texte:auHasard(VERDICTS)});bas('Prophétie accomplie','');
  await att(3.2*CFG.lecture);eclaire(null);SC.boule.eC=.5}

async function ramasse(){
  SC.etape='ramasse';cache();const Z=SC.L.zone,u=SC.L.u;anime(SC.follet,{a:0},.3);
  SC.cartes.forEach((k,i)=>{k.pl=null;anime(k,{x:Z.cx-i*.09*u,y:Z.cy-i*.13*u,rot:alea(-.08,.08),sombre:0,lum:0},.55,doux,i*.05)});SON.glisse();
  await att(.6+SC.cartes.length*.05);SON.glisse();await Promise.all(SC.cartes.map(k=>anime(k,{a:0,ech:.85},.35)));SC.cartes=[]}

async function finale(){
  SC.etape='finale';const L=SC.L,Z=L.zone,a=ARCANES.bonne,txt=pioche('fin',FINALES,1,x=>x)[0];SC.boule.eC=.9;SC.boule.pal='parle';
  const t0='Une dernière carte… Celle-ci est pour toute la table.';haut({centre:true,sous:'Pour finir',titre:'La grande prédiction',texte:t0});bas('La grande prédiction','pour toute la table');
  const gh=Math.min(Z.h*.92,Z.w*.42*1.5),gw=gh/1.5,G={i:0,z:0,d:{a},x:Z.cx,y:Z.cy,rot:-.5,ech:.2,haut:0,tour:0,a:0,lum:0,sombre:0,w:gw,h:gh,dos:fabDos(gw*DPR,gh*DPR),face:fabFace(a,gw*DPR,gh*DPR,false)};
  SC.grande=G;SON.glisse();await anime(G,{ech:1,a:1,rot:0},.7,ressort);SC.brille=1;await att(lecture(t0)*.55);SC.brille=0;
  const F=SC.follet;F.x=L.boule.x;F.y=L.boule.y;F.tr.length=0;anime(F,{a:1},.3);SON.follet();await vole(F,Z.cx,Z.cy,1);anime(F,{a:0},.4);anime(G,{lum:1},.3);
  await retourne(G);SC.etape='destin';SON.bravo();SON.fanfare();SC.effet=creeEffet('final',lecture(txt)+4);gerbe(Z.cx,Z.cy,70,[255,220,130],40);
  haut({sous:'Pour toute la table',titre:a.nom,texte:txt,med:fabMedaillon(a,256,false)});bas(a.nom,'pour toute la table');
  await att(lecture(txt)+4*CFG.lecture);
  SC.effet.fin();SC.effet=null;anime(G,{a:0,ech:.8,lum:0},.6).then(()=>{if(SC.grande===G)SC.grande=null});
  SC.etape='pause';SC.boule.eC=.2;SC.boule.pal='calme';const d=12;haut({centre:true,sous:'Merci d’être venus',titre:'Madame Irma se repose',texte:'Les cartes reviennent sur la table dans quelques instants. Reprenez vos places !',sec:d});bas('Nouvelle séance','dans quelques instants');
  for(let s=d;s>0;s--){HT.sec.textContent=s;await att(1)}HT.sec.textContent=''}

function compose(th,N,props){ // les cartes d'un tirage : les prophéties, puis des prédictions aux arcanes tous différents
  const pred=pioche(th,PREDICTIONS[th],N-props.length,x=>x[0]).map(x=>({a:ARCANES[x[0]],texte:x[1],court:x[2]}));
  return melange(props.map(p=>({a:ARCANES[p.cle],proph:true,p})).concat(pred))}
function choisitProph(n){
  const force=(URLP.get('proph')||'').split(',').filter(Boolean).map(k=>PROPHETIES.find(p=>p.cle===k)).filter(Boolean);if(force.length>=n)return force.slice(0,n);
  /* un mélange : les prophéties pour une personne d'abord, une pour toute la table de temps en temps */
  const seul=pioche('seul',PROPHETIES.filter(p=>!p.groupe),n,p=>p.cle),tous=pioche('tous',PROPHETIES.filter(p=>p.groupe),Math.max(1,Math.round(n/3)),p=>p.cle),L=force.slice();
  for(let i=0;L.length<n;i++)L.push(i%3===1&&tous.length?tous.shift():seul.shift()||tous.shift());return L}
async function partie(){
  const N=CFG.n,T=CFG.duree,themes=T===2?['soir','demain']:T===3?['soir','secret','demain']:['soir','secret','talent','demain'],nP=N>=5?2:1,props=choisitProph((T-1)*nP);
  SON.musique(true);await intro();
  for(let t=0;t<T;t++){
    const liste=compose(themes[t],N,t<T-1?props.slice(t*nP,(t+1)*nP):[]),dus=SC.attente.slice();
    await donne(t,T,themes[t],liste);await choix(t);
    const ordre=melange(SC.cartes),mi=Math.ceil(N/2);
    for(let j=0;j<N;j++){if(j===mi&&dus.length){const p=dus.shift();SC.attente.splice(SC.attente.indexOf(p),1);await accomplit(p)}await revele(ordre[j],j,N,themes[t])}
    while(dus.length){const p=dus.shift();SC.attente.splice(SC.attente.indexOf(p),1);await att(1.2);await accomplit(p)}
    await att(.8);await ramasse()}
  await finale()}

/* ---------- lancement, arrêt, fiche des réglages ---------- */
function stoppe(){GEN++;attentes=[];tweens=[];if(SC.effet){try{SC.effet.fin()}catch(e){}SC.effet=null}SC.nuitC=0;SC.tremble=0;SC.brille=0;SC.flash=0;SC.grande=null;SC.orb=[];SC.attente=[];SC.follet.a=0;SC.P=[];for(const b of SC.bougies){b.feuC=1;b.vent=null;b.souffle=0}}
function vitrine(){ // derrière la fiche : la table dressée, cartes posées face cachée
  stoppe();SC.etape='vitrine';SC.boule.eC=.3;SC.boule.pal='calme';cache();const L=SC.L;SC.cartes=L.places.map((p,i)=>{const k=carteNeuve(null,i,p.x,p.y);k.pl=i;k.rot=p.rot;k.a=1;return k});SC.brille=1}
async function boucle(){const g=++GEN;attentes=[];tweens=[];SC.brille=0;try{while(g===GEN)await partie()}catch(e){console.error(e)}}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(document.body.classList.contains('jeu'))document.body.classList.add('calme')},3000)}
function lance(plein){if(!pret||SC.enJeu)return;SON.init();if(plein!==false)try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  document.body.className='jeu';SC.enJeu=true;stoppe();SC.cartes=[];boucle();calme()}
function arret(){if(!SC.enJeu)return;SC.enJeu=false;SON.musique(false);document.body.className='fiche';vitrine()}
/* Durée estimée d'une séance, d'après les mesures du banc (duree.mjs). */
function estime(){const N=CFG.n,T=CFG.duree,nP=(T-1)*(N>=5?2:1);return Math.max(3,Math.round((T*(.55+.27*N)+nP*.65)*(.4+.6*CFG.lecture)))}
function majFiche(){$('fDuree').textContent=`Une séance dure environ ${estime()} minutes avec ces réglages. Ensuite, Madame Irma fait une courte pause et recommence toute seule.`;$('fRegl').innerHTML=REGL.map(([k,nom,L])=>`<div class="ligne"><span>${nom}</span><div class="choix" data-k="${k}">${L.map(([v,t],i)=>`<button type="button" data-i="${i}" aria-pressed="${CFG[k]===v}">${t}</button>`).join('')}</div></div>`).join('')}
async function demarre(){
  majFiche();
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];try{localStorage.setItem('voyante_reg',JSON.stringify(CFG))}catch(x){}majFiche();$('fRegl').querySelector(`[data-k="${k}"] [aria-pressed=true]`).focus();if(k==='n'||k==='rappel'||k==='forme'){monte();vitrine()}};
  $('go').onclick=()=>lance();$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});
  /* → : l'étape en cours défile en accéléré jusqu'à la suivante */
  GEOGAME.commandes({actif:()=>SC.enJeu,suite(){SC.passe=SC.etape},nom:()=>'Passer'});addEventListener('mousemove',calme);
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  let tr=0;addEventListener('resize',()=>{clearTimeout(tr);tr=setTimeout(()=>{if(!pret)return;monte();if(!SC.enJeu)vitrine()},150)});
  try{await Promise.race([Promise.all(['900 40px Cinzel','700 40px Cinzel','600 40px Lora','italic 600 40px Lora','700 40px "Cinzel Decorative"'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  monte();pret=true;vitrine();requestAnimationFrame(trame);
  if(URLP.get('auto')){window.__banc=true;lance(false)}}
window.V={SC,CFG,get vit(){return VIT},set vit(v){VIT=v},lance,arret};
demarre();
