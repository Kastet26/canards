/* Ombres chinoises : le déroulé du spectacle. Tout tourne seul, sans arbitre et sans capteur :
   quatre actes ; à chaque ombre, l'annonce, le temps de l'encens, le gong, puis la lumière qui revient et qui juge. */
'use strict';
const $=id=>document.getElementById(id);
const REGL=[
  ['n','Nombre de joueurs',[2,3,4,5,6,7,8,9,10].map(v=>[v,v===10?'10 et plus':String(v)])],
  ['duree','Spectacle',[[2,'Court'],[3,'Normal'],[4,'Long']]],
  ['dif','Ombres',[[0,'Larges'],[1,'Normales'],[2,'Étroites']]],
  ['gages','Gages',[[1,'Oui'],[0,'Non']]],
  ['lecture','Temps de lecture',[[1,'Normal'],[1.35,'Long'],[1.7,'Très long']]],
  ['forme','Forme de l’image au sol',[['e','Comme l’écran'],['c','Carrée']]],
  ['rappel','Rappel retourné en bas',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique d’ambiance',[[1,'Oui'],[0,'Non']]],
  ['sons','Bruitages',[[1,'Oui'],[0,'Non']]]];
/* réglage « Ombres » : la surface offerte à chacun et le temps laissé */
const DIF=[{ech:1.3,tps:1.2},{ech:1,tps:1},{ech:.8,tps:.85}];
const CFG={n:5,duree:3,dif:1,gages:1,lecture:1,forme:'e',rappel:1,musique:1,sons:1};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('ombres_reg')||'{}'))}catch(e){}
const URLP=new URLSearchParams(location.search);
for(const k of['n','duree','dif','gages','lecture','rappel'])if(URLP.get(k)!=null)CFG[k]=+URLP.get(k);if(URLP.get('forme'))CFG.forme=URLP.get('forme');
CFG.n=borne(Math.round(CFG.n)||5,2,10);CFG.duree=borne(Math.round(CFG.duree)||3,2,4);CFG.dif=borne(Math.round(CFG.dif),0,2)||0;if(!(CFG.lecture>=1))CFG.lecture=1;
const ROM=['I','II','III','IV'];
let VIT=+(URLP.get('vit')||1),DPR=1,GEN=0,pret=false;
/* S : ce qui joue sur l'écran (un tableau ou un emblème) ; niv : la lampe ; eclat : la lumière qui revient ;
   profG : éloignement de toutes les ombres (1 = parties) ; force et contour : l'ombre pleine, puis son trait */
const SC={L:null,t:0,ecran:null,S:null,niv:1,eclat:0,profG:0,force:1,contour:0,enc:0,fixe:false,P:[],etape:'',enJeu:false,acte:1,gage:null,nGong:0,nVerdict:0,parties:0,passe:null};
const cv=$('scene'),cx=cv.getContext('2d'),LUEUR=$('lueur');
const HT={el:$('haut'),med:$('haut').querySelector('.medaillon'),mots:$('haut').querySelector('.mots'),b:$('haut').querySelector('b'),small:$('haut').querySelector('small'),p:$('haut').querySelector('p'),em:$('haut').querySelector('em'),sec:$('haut').querySelector('.sec')};
const BS={el:$('bas'),b:$('bas').querySelector('b'),span:$('bas').querySelector('span')};

/* ---------- attendre et animer, sur l'horloge du jeu ---------- */
let attentes=[],tweens=[];
const att=s=>new Promise(res=>attentes.push({t:SC.t+s,res}));
function anime(o,cibles,dur,ease,retard){return new Promise(res=>tweens.push({o,cibles,dep:null,t0:SC.t+(retard||0),dur:Math.max(.001,dur),ease:ease||doux,res}))}
function avance(){
  for(let i=attentes.length-1;i>=0;i--){const a=attentes[i];if(SC.t>=a.t){attentes.splice(i,1);a.res()}}
  for(let i=tweens.length-1;i>=0;i--){const w=tweens[i];if(SC.t<w.t0)continue;if(!w.dep){w.dep={};for(const k in w.cibles)w.dep[k]=w.o[k]}
    const k=Math.min(1,(SC.t-w.t0)/w.dur),e=w.ease(k);for(const c in w.cibles)w.o[c]=mel(w.dep[c],w.cibles[c],e);if(k>=1){tweens.splice(i,1);w.res()}}}
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* un texte qu'il faut lire en entier (un gage) : au moins six secondes */
const lecture=t=>Math.max(6,1.2+.55*t.trim().split(/\s+/).length)*CFG.lecture;
/* tirer sans répétition d'un spectacle à l'autre */
function pioche(cle,liste,n){let vus=[];try{vus=JSON.parse(localStorage.getItem('ombres_vus_'+cle)||'[]')}catch(e){}
  const id=x=>Array.isArray(x)?x[0]+'|'+x[1]:String(x);let dispo=liste.filter(x=>!vus.includes(id(x)));if(dispo.length<n){vus=[];dispo=liste.slice()}
  const pris=melange(dispo).slice(0,n);try{localStorage.setItem('ombres_vus_'+cle,JSON.stringify(vus.concat(pris.map(id))))}catch(e){}return pris}

/* ---------- mise en place selon la taille de l'image ---------- */
function calcule(){
  /* « Forme de l'image au sol : carrée » : l'écran est large mais l'image projetée est écrasée en carré.
     On compose alors pour un carré (W = H) et tout est étiré de « ex » en largeur : au sol, les ronds restent ronds. */
  const H=innerHeight,W=CFG.forme==='c'&&innerWidth>H?H:innerWidth,ex=innerWidth/W,u=Math.min(W,H)/100,cadre=2.7*u,etroit=W/H<1.3;
  /* l'enseigne du haut : moins haute sur une image large, où une consigne tient sur une ligne */
  const pan={x:cadre+1.5*u,y:cadre+1.2*u,w:W-2*(cadre+1.5*u),h:W/H>=1.5?18.5*u:etroit?23*u:20.5*u},hS=CFG.rappel?8.4*u:0;
  /* le terrain des ombres, entre deux bâtons d'encens dressés à gauche et à droite (ils brûlent du bas vers le haut) */
  const zone={x:cadre+6.2*u,y:pan.y+pan.h+2.4*u};zone.w=W-2*zone.x;zone.h=H-cadre-hS-2.2*u-zone.y;zone.cx=zone.x+zone.w/2;zone.cy=zone.y+zone.h/2;
  const ex0=cadre+2.9*u,enc=[[ex0,zone.y+zone.h-1.2*u,ex0,zone.y+1.5*u],[W-ex0,zone.y+zone.h-1.2*u,W-ex0,zone.y+1.5*u]];
  /* les ombres sont taillées en mètres : l'image fait environ 2,50 m de large */
  return{W,H,ex,u,dpr:DPR,cadre,pan,zone,lampe:{x:W/2,y:zone.cy},encens:enc,ppm:W/2.5,etroit}}
function monte(){
  DPR=Math.min(2,window.devicePixelRatio||1);const L=SC.L=calcule();cv.width=Math.round(L.W*L.ex*DPR);cv.height=Math.round(L.H*DPR);{const h=$('hud').style;h.width=L.W+'px';h.transform=L.ex>1.001?`scaleX(${L.ex})`:''}
  SC.ecran=fabEcran(L);monteOmbres(L);LUEUR.style.setProperty('--lx',(L.lampe.x/L.W*100).toFixed(2)+'%');LUEUR.style.setProperty('--ly',(L.lampe.y/L.H*100).toFixed(2)+'%');
  {const g=cx.createRadialGradient(L.lampe.x,L.lampe.y,0,L.lampe.x,L.lampe.y,Math.max(L.W,L.H)*.62);g.addColorStop(0,'rgba(255,238,196,1)');g.addColorStop(.5,'rgba(255,214,150,.45)');g.addColorStop(1,'rgba(255,196,120,0)');L.gLampe=g}
  const s=HT.el.style;s.left=L.pan.x+'px';s.top=L.pan.y+'px';s.width=L.pan.w+'px';s.height=L.pan.h+'px';s.setProperty('--med',L.pan.h*(L.etroit?.8:1.34)+'px');HT.el.classList.toggle('etroit',L.etroit);BS.el.style.display=CFG.rappel?'':'none';
  /* l'ombre en cours reprend sa place à la nouvelle taille, là où elle en était */
  const S=SC.S;if(S){if(S.emb!=null)SC.S=embleme(S.emb);else{const tau=S.tau;poseTab(S);for(let x=Math.min(0,tau);x<tau;x+=.05)S.T.vie(S,x,SC.t-(tau-x),.05);S.T.vie(S,tau,SC.t,0);S.iev=S.ev.filter(e=>e[0]<=tau).length;if(S.gele)SC.fixe=true}}
  if(HT.el.classList.contains('vu'))ajuste()}

/* ---------- textes : grande enseigne du haut, rappel retourné du bas ---------- */
/* Espaces insécables du français : jamais de « ! », « ? » ou « : » seul en début de ligne, ni de mot coupé à son trait d'union.
   Les points de suspension sont écrits en trois points : ceux de la police, d'origine japonaise, flottent à mi-hauteur. */
const typo=t=>(t||'').replace(/ ([!?;:»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/(\p{L})-(\p{L})/gu,'$1-\u2060$2').replace(/…/g,'...');
function haut(o){
  HT.b.textContent=typo(o.titre);HT.small.textContent=typo(o.sous);HT.p.textContent=typo(o.texte);HT.em.textContent=typo(o.note);HT.sec.textContent=o.sec!=null?o.sec:'';
  HT.el.classList.toggle('centre',!o.med);HT.el.classList.toggle('med',!!o.med);
  const m=HT.med;if(o.med){m.hidden=false;const t=Math.round(SC.L.pan.h*(SC.L.etroit?.8:1.34)*DPR);m.width=m.height=t;dessineGage(m,o.med)}else m.hidden=true;
  HT.el.classList.add('vu');ajuste();if(HT.mots.animate)HT.mots.animate([{opacity:0,transform:'translateY(.8vmin)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})}
function ajuste(){let t=4.4;const lim=HT.mots.clientHeight;for(;;){HT.p.style.fontSize=t+'vmin';HT.em.style.fontSize=Math.min(3,t*.72)+'vmin';let h=0,n=0;for(const e of HT.mots.children){if(e.offsetHeight){h+=e.offsetHeight;n++}}h+=(n-1)*SC.L.u*.5;if(h<=lim||t<=3)break;t-=.2}}
function bas(titre,txt){BS.b.textContent=typo(titre);BS.span.textContent=typo(txt);BS.el.classList.toggle('vu',!!(titre||txt)&&!!CFG.rappel)}
function cache(){HT.el.classList.remove('vu');BS.el.classList.remove('vu')}

/* ---------- dessin ---------- */
function dessine(){
  const c=cx,L=SC.L,t=SC.t,S=SC.S;c.setTransform(DPR*L.ex,0,0,DPR,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  c.drawImage(SC.ecran,0,0,L.W,L.H);LUEUR.style.opacity=vacille(t,SC.niv).toFixed(3);
  if(S&&S.mar.length){rendOmbres(c,L,S.mar,SC.profG,SC.force*(1-SC.profG*SC.profG),SC.contour);if(SC.fixe){fixeContour(L);SC.fixe=false}}
  voileLampe(c,L,SC.niv,SC.eclat);
  if(S&&S.T&&SC.enc>.01)dessineEncens(c,L,t,borne(S.tau/S.D,0,1),SC.enc);
  /* les papiers rouges des pétards */
  for(const p of SC.P){const k=1-p.t/p.v;if(k<=0)continue;c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.globalAlpha=Math.min(1,k*2.2);c.fillStyle=p.col;c.fillRect(-p.w/2,-p.h/2,p.w,p.h*Math.abs(Math.cos(p.t*p.vr*1.3))+.1*p.h);c.restore()}
  c.globalAlpha=1}
function maj(d){
  avance();const S=SC.S;
  if(S&&!S.gele){S.tau=Math.min(S.D,SC.t-S.t0);S.vie(S.tau,SC.t,d);
    while(S.iev<S.ev.length&&S.ev[S.iev][0]<=S.tau){const f=S.ev[S.iev++][1];if(S.court)try{f()}catch(e){console.error(e)}}
    /* le temps qui reste s'entend : le bloc de bois presse le pas, puis les cinq dernières secondes s'affichent */
    if(S.court){const r=Math.ceil(S.D-S.tau);if(r!==S.r&&r>0){S.r=r;if(r<=5){HT.sec.textContent=r;SON.tic()}else if(r<=10)SON.bois(.5,760);else if(r%2===0)SON.bois(.3,620)}}}
  for(const p of SC.P){p.t+=d;p.x+=p.vx*d;p.y+=p.vy*d;p.rot+=p.vr*d;p.vx*=1-Math.min(1,d*2.2);p.vy*=1-Math.min(1,d*2.2)}
  for(let i=SC.P.length-1;i>=0;i--)if(SC.P[i].t>SC.P[i].v)SC.P.splice(i,1)}
let der=0;
function trame(maintenant){const dt=Math.min(.05,(maintenant-der)/1000||0);der=maintenant;if(pret){if(SC.passe&&SC.passe!==SC.etape){SC.passe=null;SON.muet(false)}
  for(let i=SC.passe?14:1;i>0;i--){const d=dt*VIT;SC.t+=d;maj(d)}dessine()}requestAnimationFrame(trame)}

/* ---------- les ombres ---------- */
/* un tableau du catalogue, à la taille du groupe. Le hasard d'un tableau tient dans sa graine : on peut le reposer à l'identique. */
function creeTab(cle){const T=TAB[cle],d=DIF[CFG.dif]||DIF[1],S={cle,T,N:CFG.n,ech:d.ech,seed:1+Math.floor(Math.random()*4e9),tau:-9,t0:SC.t+9,iev:0,r:0,court:false,gele:false};
  S.D=Math.round(T.duree(S)*d.tps);S.vie=(tau,t,dd)=>T.vie(S,tau,t,dd);poseTab(S);return S}
function poseTab(S){S.L=SC.L;S.R=graine(S.seed);S.mar=[];S.ev=[];S.T.debut(S);S.ev.sort((a,b)=>a[0]-b[0])}
/* un emblème : la petite ombre qui accompagne un titre (0 accueil, 1 à 4 les actes, 5 le salut, 6 l'entracte) */
const entrePoses=(A,B,k)=>{const P={};for(const c of['x','y','torse','tete','pg','pd'])P[c]=mel(A[c]||(c==='pg'?-80:c==='pd'?80:0),B[c]!=null?B[c]:(c==='pg'?-80:c==='pd'?80:0),k);
  for(const[c,d]of[['bg',[-18,-8]],['bd',[18,8]],['jg',[-7,-3]],['jd',[7,3]]]){const a=A[c]||d,b=B[c]||d;P[c]=[mel(a[0],b[0],k),mel(a[1],b[1],k)]}return P};
function embleme(k){const L=SC.L,Z=L.zone,c=Math.min(Z.w,Z.h),S={emb:k,mar:[],ev:[],iev:0,tau:0,t0:SC.t,D:1e9,vie(){}};
  const un=(nom,o,frac,P)=>{const m=mesure(nom,o);return marion(nom,o,Object.assign({x:Z.cx,y:Z.cy,s:c*frac/Math.max(m.w,m.h),ox:m.cx,oy:m.cy},P))};
  if(k===0){const pas=Math.min(Z.w*.3,c*.62);S.mar=[-1,0,1].map(i=>un('lanterne',{},i?.6:.74,{x:Z.cx+i*pas,y:Z.cy+(i?.04:0)*c,ph:i*1.9}));S.vie=(tau,t)=>{for(const m of S.mar)m.rot=Math.sin(t*1.05+m.ph)*.05}}
  else if(k===1){S.mar=[un('pagode',{},.86)];S.vie=(tau,t)=>{S.mar[0].rot=Math.sin(t*.8)*.012}}
  else if(k===2){S.mar=[un('papillon',{k:1},.9)];S.vie=(tau,t)=>{const m=S.mar[0];m.o.k=.7+.3*Math.sin(t*2.3);m.rot=Math.sin(t*.9)*.05}}
  else if(k===3){S.mar=[un('globe',{g:1,t:0},.82)];S.vie=(tau,t)=>{const m=S.mar[0];m.o.g=.62+.38*Math.sin(t*1.7);m.o.t=t;m.rot=Math.sin(t*1.1)*.04}}
  else if(k===4){S.mar=[marion('perle',{t:0},{x:Z.cx,y:Z.cy,s:c*.36})];S.vie=(tau,t)=>{S.mar[0].o.t=t}}
  else if(k===5){/* la troupe salue : un pantin par joueur, en vague */
    const n=CFG.n,pas=Math.min(Z.w/(n+.4),c*.52),e=Math.min(pas/.86,Z.h*.84/1.62);
    S.mar=Array.from({length:n},(_,i)=>marion('pantin',{P:{}},{f:(q,o)=>pantin(q,o.P),x:Z.cx+(i-(n-1)/2)*pas,y:Z.cy+.1*e,s:e,ph:i*.55}));
    S.vie=(tau,t)=>{for(const m of S.mar)m.o.P=entrePoses(POSES.debout,POSES.salut,doux(borne(.5+.75*Math.sin(t*1.5-m.ph),0,1)))};S.vie(0,SC.t)}
  else{S.mar=[un('theiere',{},.8)];S.vie=(tau,t)=>{S.mar[0].rot=Math.sin(t*.7)*.03}}
  return S}
function petards(duree){const g=GEN,L=SC.L,u=L.u,fin=SC.t+duree;(async()=>{while(g===GEN&&SC.t<fin){
  const x=alea(L.zone.x,L.zone.x+L.zone.w),y=alea(L.zone.y,L.zone.y+L.zone.h);SON.petard(alea(.6,1));
  for(let i=0;i<26;i++){const a=alea(0,TAU),v=alea(8,44)*u;SC.P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,rot:alea(0,TAU),vr:alea(-7,7),t:0,v:alea(1.4,3),w:alea(1,2)*u,h:alea(1.5,3.2)*u,col:['#b3261a','#8e1a10','#cf3a22','#d5a445'][Math.floor(Math.random()*4)]})}
  await att(alea(.22,.6))}})()}

/* ---------- le spectacle ---------- */
async function intro(){
  SC.etape='intro';SC.niv=.12;anime(SC,{niv:1},1.8,doux);SC.S=embleme(0);SC.profG=1;SC.force=1;anime(SC,{profG:0},1.5,sortie,.5);
  haut({sous:ACCUEIL.sous,titre:ACCUEIL.titre,texte:ACCUEIL.texte});bas(ACCUEIL.titre,'tous dans l’ombre avant le gong');SON.arpege();
  await att(GEOGAME.annonce(ACCUEIL.texte,CFG.lecture));await anime(SC,{profG:1},.6,entree);SC.S=null}

async function acte(a){
  SC.etape='acte';SC.acte=a;const A=ACTES[a-1],nom='Acte '+ROM[a-1];
  /* la lampe baisse un instant : on change de décor */
  anime(SC,{niv:.5},.45,doux).then(()=>anime(SC,{niv:1},1.5,doux));SON.tambour();SON.cymbales();
  SC.S=embleme(a);SC.profG=1;SC.force=1;anime(SC,{profG:0},1.3,sortie,.3);
  haut({sous:nom,titre:A.nom,texte:A.texte});bas(nom,A.nom);
  await att(GEOGAME.annonce(A.texte,CFG.lecture));await anime(SC,{profG:1},.6,entree);SC.S=null}

async function tableau(cle,a,i,n,dernier){
  const X=TEXTES[cle],S=creeTab(cle),G=CFG.gages?SC.gage:null,dA=GEOGAME.annonce(X.consigne,CFG.lecture);
  /* l'ombre arrive pendant l'annonce : on peut déjà s'y glisser */
  SC.etape='annonce';S.t0=SC.t+dA;S.tau=-dA;SC.S=S;SC.profG=1;SC.force=1;SC.contour=0;SC.eclat=0;SC.enc=0;
  haut({sous:n>1?`Acte ${ROM[a-1]} · ombre ${i+1} sur ${n}`:'Acte '+ROM[a-1],titre:X.nom,texte:X.consigne,note:[S.note,G?'Pris tout à l’heure ? Tu joues '+G[1]+' !':''].filter(Boolean).join(' '),med:G?G[0]:null});bas(X.nom,X.court);
  SON.petitGong();anime(SC,{profG:0},1.5,sortie);anime(SC,{enc:1},.8,doux,.5);
  await att(dA);
  /* l'encens brûle */
  SC.etape='jeu';S.court=true;SON.tambour();
  await att(S.D);
  /* le gong : l'ombre se fige, son contour est relevé à l'encre */
  SC.etape='gong';S.court=false;S.gele=true;SC.fixe=true;SON.gong();anime(SC,{enc:0},.7);
  haut({titre:GONG[SC.nGong++%GONG.length]});bas('Plus un geste !','');
  await att(2.3);
  /* la lumière revient : l'ombre pâlit, il ne reste que le trait. La première fois on explique ; ensuite le gage arrive tout de suite. */
  SC.etape='lumiere';const prem=!SC.nVerdict,V=S.T.verdict?[S.T.verdict(S),'Et vous, tous dans l’ombre ? Qui dépasse du trait est pris !']:prem?PREMIER_VERDICT:VERDICTS[(SC.nVerdict-1)%VERDICTS.length];SC.nVerdict++;
  SON.carillon();anime(SC,{eclat:.8},.35,sortie).then(()=>anime(SC,{eclat:.26},1.3,doux));anime(SC,{force:.2,contour:1},1.1,doux);
  /* le gage : on le fera pendant l'ombre suivante */
  const g=SC.gage=CFG.gages&&!dernier?pioche('gages',GAGES,1)[0]:null;
  if(!g||prem){haut({titre:V[0],texte:V[1]});bas(V[0],'qui dépasse du trait ?');await att(GEOGAME.annonce(V[1],CFG.lecture))}
  if(g){SC.etape='gage';const t=(prem?'À':'Pris ? À')+' la prochaine ombre, tu joues '+g[1]+' !';
    haut({sous:'Gage',titre:prem?PRIS:V[0],texte:t,note:SANS_GAGE[SC.nVerdict%SANS_GAGE.length],med:g[0]});bas('Gage',g[1]);if(prem)SON.bois(1,880);
    await att(lecture(t)+(prem?0:1.5))}
  SC.etape='sortie';anime(SC,{eclat:0,contour:0,force:.85},.5,doux);await anime(SC,{profG:1},.85,entree);SC.S=null}

async function finale(){
  SC.etape='final';SC.S=embleme(5);SC.profG=1;SC.force=1;SC.contour=0;SC.eclat=0;anime(SC,{profG:0},1.1,sortie);
  haut({sous:FINAL.sous,titre:FINAL.titre,texte:FINAL.texte});bas(FINAL.titre,'on s’incline bien bas');
  SON.cymbales();SON.arpege();SON.applaudit(7);petards(6.5);
  await att(Math.max(7,GEOGAME.annonce(FINAL.texte,CFG.lecture)+2));
  if(CFG.gages){SC.etape='grandgage';const g=pioche('grands',GRANDS_GAGES,1)[0];
    haut({sous:GRAND_GAGE.sous,titre:GRAND_GAGE.titre,texte:g[1],med:g[0]});bas('Le grand gage','pour qui a le plus traîné dans la lumière');SON.petitGong();
    await att(lecture(g[1])+5*CFG.lecture)}
  await anime(SC,{profG:1},.7,entree);
  /* entracte : la lampe baisse, on boit le thé, et le théâtre rouvre tout seul */
  SC.etape='entracte';SC.S=embleme(6);anime(SC,{profG:0},1.2,sortie);anime(SC,{niv:.55},1.6,doux);const d=12;
  haut({sous:ENTRACTE.sous,titre:ENTRACTE.titre,texte:ENTRACTE.texte,sec:d});bas(ENTRACTE.sous,'nouveau spectacle dans un instant');
  for(let s=d;s>0;s--){HT.sec.textContent=s;await att(1)}HT.sec.textContent='';
  await anime(SC,{profG:1},.6,entree);SC.S=null;anime(SC,{niv:1},1,doux)}

/* les ombres du spectacle, acte par acte : jamais deux fois la même, et pas les mêmes qu'au spectacle d'avant */
function programme(dep){const plan=[],force=URLP.get('tab');
  for(let a=dep;a<=4;a++){const pool=TROUPE[a-1].filter(k=>!(TAB[k].max&&CFG.n>TAB[k].max)),n=Math.min(a===4?1:CFG.duree,pool.length);let tabs=pioche('acte'+a,pool,n);
    /* le tout premier spectacle s'ouvre sur l'ombre la plus simple : la pleine lune */
    if(a===1&&!SC.parties){tabs=tabs.filter(k=>k!=='lune');tabs.length=Math.min(tabs.length,n-1);tabs.unshift('lune')}
    if(force&&TAB[force]&&TAB[force].acte===a)tabs=[force];plan.push({a,tabs})}
  return plan}
async function partie(dep){
  const plan=programme(dep);SC.gage=null;SC.nVerdict=0;SON.musique(true);
  if(dep<=1)await intro();
  /* après l'accueil, la première ombre arrive tout de suite : l'acte I n'a pas besoin de son carton */
  for(const{a,tabs}of plan){SC.acte=a;if(a>1||dep>1)await acte(a);for(let i=0;i<tabs.length;i++)await tableau(tabs[i],a,i,tabs.length,a===4&&i===tabs.length-1)}
  SC.parties++;await finale()}

/* ---------- lancement, arrêt, fiche des réglages ---------- */
function stoppe(){GEN++;attentes=[];tweens=[];SC.S=null;SC.P=[];SC.passe=null;SC.niv=1;SC.eclat=0;SC.contour=0;SC.force=1;SC.profG=0;SC.enc=0;SC.fixe=false;HT.sec.textContent='';SON.muet(false)}
function vitrine(){/* derrière la fiche : l'écran éclairé et ses trois lanternes */
  stoppe();SC.etape='vitrine';cache();SC.S=embleme(0)}
async function boucle(dep){const g=++GEN;attentes=[];tweens=[];try{while(g===GEN){await partie(dep);dep=1}}catch(e){console.error(e)}}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(document.body.classList.contains('jeu'))document.body.classList.add('calme')},3000)}
function lance(plein){if(!pret||SC.enJeu)return;SON.init();SON.regle(CFG);if(plein!==false)try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  document.body.classList.remove('fiche');document.body.classList.add('jeu');SC.enJeu=true;stoppe();boucle(borne(+(URLP.get('acte')||GEOGAME.dep.n)||1,1,4));calme()}
function arret(){if(!SC.enJeu)return;SC.enJeu=false;SON.musique(false);document.body.classList.remove('jeu','calme');document.body.classList.add('fiche');vitrine()}
/* → : l'étape en cours défile en accéléré jusqu'à la suivante, sans ses bruitages. ← : on reprend à l'acte d'avant. */
function passe(){SC.passe=SC.etape;SON.muet(true)}
function recule(){if(!SC.enJeu)return;const a=Math.max(1,SC.acte-(SC.etape==='acte'||SC.etape==='intro'?1:0));stoppe();cache();SC.acte=a;boucle(a)}
/* Durée d'un spectacle avec ces réglages : la même addition que le déroulé. */
function estime(){const d=DIF[CFG.dif]||DIF[1],N={N:CFG.n},k=CFG.lecture;let s=6+5*k+8+(CFG.gages?14*k:0)+13;
  for(let a=1;a<=4;a++){const pool=TROUPE[a-1].filter(c=>!(TAB[c].max&&CFG.n>TAB[c].max)),n=Math.min(a===4?1:CFG.duree,pool.length),moy=pool.reduce((x,c)=>x+TAB[c].duree(N),0)/pool.length;
    s+=(a>1?5.6*k:0)+n*(5.2*k+moy*d.tps+2.3+(CFG.gages&&a<4?8.4*k:4.8*k)+1)}
  return Math.max(2,Math.round(s/60))}
function majFiche(){$('fDuree').textContent=`Un spectacle dure environ ${estime()} minutes avec ces réglages. Après le salut, le théâtre fait un court entracte et recommence tout seul, avec d’autres ombres.`;
  $('fRegl').innerHTML=REGL.map(([k,nom,L])=>`<div class="ligne"><span>${nom}</span><div class="choix" data-k="${k}">${L.map(([v,t],i)=>`<button type="button" data-i="${i}" aria-pressed="${CFG[k]===v}">${t}</button>`).join('')}</div></div>`).join('');
  GEOGAME.depart(ACTES.map((A,i)=>'Acte '+ROM[i]+' : '+A.nom.toLowerCase()),$('fRegl'))}
async function demarre(){
  if(window.ECRAN&&ECRAN.mur)document.body.classList.add('mur');
  majFiche();
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];try{localStorage.setItem('ombres_reg',JSON.stringify(CFG))}catch(x){}majFiche();$('fRegl').querySelector(`[data-k="${k}"] [aria-pressed=true]`).focus();SON.regle(CFG);if(k==='n'||k==='rappel'||k==='forme'){monte();vitrine()}};
  $('go').onclick=()=>lance();$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});
  GEOGAME.commandes({actif:()=>SC.enJeu,suite:passe,retour:recule,nom:()=>SC.etape==='entracte'?'Rejouer':'Passer',nomRetour:()=>'Acte précédent'});addEventListener('mousemove',calme);
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  let tr=0;addEventListener('resize',()=>{clearTimeout(tr);tr=setTimeout(()=>{if(pret)monte()},150)});
  try{await Promise.race([Promise.all(['800 40px Shippori','600 40px Shippori','400 40px Sceau'].map(f=>document.fonts.load(f,'Aé皮影戏'))),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  monte();pret=true;vitrine();requestAnimationFrame(trame);
  if(URLP.get('auto')){window.__banc=true;lance(false)}}
/* pour les bancs d'essai : V.pose('crabe', 8, 'jeu') montre une ombre à un instant donné, horloge arrêtée */
window.V={SC,CFG,TAB,get vit(){return VIT},set vit(v){VIT=v},lance,arret,estime,
  /* banc : n pas d'horloge d'un coup (V.vit = 0 arrête l'horloge réelle) */
  pas(n,d=.05){for(let i=0;i<n;i++){SC.t+=d;maj(d)}},
  pose(cle,tau,phase){window.__banc=true;stoppe();document.body.classList.remove('fiche');document.body.classList.add('jeu');SC.enJeu=true;VIT=0;
    if(typeof cle==='number'){SC.S=embleme(cle);SC.etape='embleme';const A=ACTES[cle-1];if(A)haut({sous:'Acte '+ROM[cle-1],titre:A.nom,texte:A.texte});else if(cle===5)haut({sous:FINAL.sous,titre:FINAL.titre,texte:FINAL.texte});else if(cle===6)haut({sous:ENTRACTE.sous,titre:ENTRACTE.titre,texte:ENTRACTE.texte,sec:9});else haut({sous:ACCUEIL.sous,titre:ACCUEIL.titre,texte:ACCUEIL.texte});bas('Ombres chinoises','');SC.S.vie(0,SC.t,0);return}
    const X=TEXTES[cle],S=creeTab(cle);SC.S=S;if(tau==null)tau=S.D*.5;tau=Math.min(tau,S.D);for(let x=-2;x<tau;x+=.05)S.T.vie(S,x,SC.t-(tau-x),.05);S.T.vie(S,tau,SC.t,0);S.tau=tau;S.t0=SC.t-tau;S.iev=1e9;SC.enc=1;SC.etape=phase||'jeu';
    const g=GAGES[Math.floor(tau*7)%GAGES.length];
    if(phase==='lumiere'){S.gele=true;SC.fixe=true;SC.force=.2;SC.contour=1;SC.eclat=.26;SC.enc=0;const V=S.T.verdict?[S.T.verdict(S),'Et vous, tous dans l’ombre ? Qui dépasse du trait est pris !']:PREMIER_VERDICT;haut({titre:V[0],texte:V[1]});bas(V[0],'qui dépasse du trait ?')}
    else if(phase==='gage'){S.gele=true;SC.fixe=true;SC.force=.2;SC.contour=1;SC.eclat=.26;SC.enc=0;haut({sous:'Gage',titre:VERDICTS[1][0],texte:'Pris ? À la prochaine ombre, tu joues '+g[1]+' !',note:SANS_GAGE[0],med:g[0]});bas('Gage',g[1])}
    else if(phase==='gong'){S.gele=true;SC.enc=0;haut({titre:GONG[0]});bas('Plus un geste !','')}
    else{haut({sous:'Acte '+ROM[S.T.acte-1]+' · ombre 2 sur 3',titre:X.nom,texte:X.consigne,note:[S.note,phase==='note'?'Pris tout à l’heure ? Tu joues '+g[1]+' !':''].filter(Boolean).join(' '),med:phase==='note'?g[0]:null,sec:S.D-tau<=5?Math.ceil(S.D-tau):null});bas(X.nom,X.court)}
    return S.D}};
demarre();
