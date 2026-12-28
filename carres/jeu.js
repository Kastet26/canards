/* Saute-carrés : un quadrillage de feuilles projeté au sol, qu'on traverse à la queue leu leu en sautant en musique.
   Le jeu ne voit personne : des paires de baskets montrent le pas, une couleur par joueur, et le tempo monte par paliers.
   Tout tourne seul, sans arbitre. Les pas et les textes sont en tête de ce fichier : c'est là qu'on les change. */
'use strict';
const $=id=>document.getElementById(id);
const TAU=Math.PI*2,borne=(v,a,b)=>Math.max(a,Math.min(b,v)),mel=(a,b,k)=>a+(b-a)*k,doux=k=>k*k*(3-2*k);

/* ---------- les pas ----------
   Une pose : g et d = [côté, rangée] de chaque pied (côté -1 = feuille de gauche, 1 = feuille de droite, 0 = entre les deux ;
   rangée 0 = première rangée de feuilles, 0.5 = entre deux rangées), a = demi-tours (0 face à l'avant, 1 dos à l'avant).
   Un pied absent est levé. « avance » : de combien de rangées on a progressé quand la suite recommence. */
const E=(y,a)=>a?{g:[1,y],d:[-1,y],a:1}:{g:[-1,y],d:[1,y],a:0},S=(y,a)=>a?{g:[.3,y],d:[-.3,y],a:1}:{g:[-.3,y],d:[.3,y],a:0};
const C=(x,y)=>({g:[x-.27,y],d:[x+.27,y],a:0});
const PAS=[
  {nom:'Le change-côté',court:'à gauche, à droite, on avance',texte:'Pieds joints sur la feuille de gauche, puis sur celle de droite : on change de côté à chaque temps, et on avance.',poses:[C(-1,0),C(1,0)],avance:1},
  {nom:'L’écart-serré',court:'écarté, serré',texte:'Pieds écartés sur les deux feuilles, puis pieds joints entre les feuilles. Et on avance !',poses:[E(0),S(.5)],avance:1},
  {nom:'Le pas du crabe',court:'deux en avant, un en arrière',texte:'Deux sauts en avant, un saut en arrière : écarté, serré, écarté… et on recule d’un cran.',poses:[E(0),S(.5),E(1),S(.5)],avance:1},
  {nom:'Le cloche-pied',court:'un pied par feuille',texte:'Un seul pied à la fois : pied gauche sur la feuille de gauche, pied droit sur celle de droite.',poses:[{g:[-1,0],d:null,a:0},{g:null,d:[1,1],a:0}],avance:2},
  {nom:'Le croisé',court:'une fois écarté, une fois croisé',texte:'Écarté, serré, puis jambes croisées sur les feuilles, serré. Attention aux nœuds !',poses:[E(0),S(.5),{g:[1,1],d:[-1,1],a:0},S(1.5)],avance:2},
  {nom:'Le tourniquet',court:'un demi-tour à chaque rangée',texte:'Écarté, serré, puis demi-tour en l’air : la rangée suivante se fait dos à l’avant. Et on se retourne encore !',poses:[E(0),S(.5),E(1,1),S(1.5,1)],avance:2}];
const PALIERS=['Promenade','Footing','Course','Sprint','Turbo','Fusée'];
const COUL=[['Rouges','#ff4a3d'],['Bleues','#3d8bff'],['Jaunes','#ffd23c'],['Vertes','#3ddc7a'],['Roses','#ff5fb7'],['Orange','#ff9a2e'],['Violettes','#a070ff'],['Turquoise','#2fd6d0'],['Blanches','#f4f4f4'],['Citron vert','#b6ec3a']];
const REGL=[
  ['n','Nombre de joueurs',[2,3,4,5,6,7,8,9,10].map(v=>[v,String(v)])],
  ['files','Files côte à côte',[[1,'Une'],[2,'Deux'],[3,'Trois']]],
  ['rangs','Rangées de feuilles',[[4,'4'],[5,'5'],[6,'6']]],
  ['paliers','Paliers par pas',[[3,'3'],[4,'4'],[5,'5'],[6,'6']]],
  ['vitesse','Vitesse',[[0,'Douce'],[1,'Normale'],[2,'Folle']]],
  ['lecture','Temps de lecture',[[1,'Normal'],[1.35,'Long'],[1.7,'Très long']]],
  ['forme','Forme de l’image au sol',[['c','Carrée'],['e','Comme l’écran']]],
  ['rappel','Rappel retourné en bas',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique',[[1,'Oui'],[0,'Non']]]];
const CFG={n:6,files:2,rangs:5,paliers:4,vitesse:1,lecture:1,forme:'c',rappel:1,musique:1};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('carres_reg')||'{}'))}catch(e){}
const URLP=new URLSearchParams(location.search);
for(const k of['n','files','rangs','paliers','vitesse','rappel','musique'])if(URLP.get(k)!=null)CFG[k]=+URLP.get(k);if(URLP.get('forme'))CFG.forme=URLP.get('forme');
CFG.n=borne(Math.round(CFG.n)||6,2,10);CFG.files=borne(Math.round(CFG.files)||2,1,3);CFG.rangs=borne(Math.round(CFG.rangs)||5,4,6);CFG.paliers=borne(Math.round(CFG.paliers)||4,3,6);
const BASE=[80,92,104];
let VIT=+(URLP.get('vit')||1),DPR=1,GEN=0,pret=false;
/* B : le temps compté en battements ; P : les paires de baskets en route ; F : le pas en cours */
const SC={L:null,t:0,B:0,bpm:92,F:PAS[0],niv:1,P:[],semis:false,proch:0,K:4,rang:0,enJeu:false,etape:'',sol:null,sprites:{},pal:0};
const cv=$('scene'),cx=cv.getContext('2d');
const HT={el:$('haut'),small:$('haut').querySelector('small'),b:$('haut').querySelector('b'),p:$('haut').querySelector('p'),n:$('haut').querySelector('.droite span'),i:$('haut').querySelector('.droite i')},BS={el:$('bas'),b:$('bas').querySelector('b'),span:$('bas').querySelector('span')};

/* ---------- attendre, en secondes ou en battements ---------- */
let attentes=[];
const att=s=>new Promise(res=>attentes.push({t:SC.t+s,res})),attB=n=>new Promise(res=>attentes.push({b:SC.B+n,res}));
function avance(){for(let i=attentes.length-1;i>=0;i--){const a=attentes[i];if(a.t!=null?SC.t>=a.t:SC.B>=a.b){attentes.splice(i,1);a.res()}}}

/* ---------- le son : une petite boîte à rythmes, fabriquée sur place ---------- */
const SON={ac:null,sortie:null,init(){if(this.ac){this.ac.resume&&this.ac.resume();return}try{const A=window.AudioContext||window.webkitAudioContext;this.ac=new A();const c=this.ac.createDynamicsCompressor();this.sortie=this.ac.createGain();this.sortie.gain.value=.8;this.sortie.connect(c);c.connect(this.ac.destination)}catch(e){}},
  env(g,t,v,d){g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d)},
  ton(f,d,v,type,f2){const a=this.ac;if(!a||!CFG.musique)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);this.env(g,t,v,d);o.connect(g);g.connect(this.sortie);o.start(t);o.stop(t+d+.02)},
  bruit(d,v,fq){const a=this.ac;if(!a||!CFG.musique)return;const t=a.currentTime,n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;
    const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='highpass';f.frequency.value=fq;this.env(g,t,v,d);s.connect(f);f.connect(g);g.connect(this.sortie);s.start(t)},
  /* un demi-battement : grosse caisse sur le temps, claquement un temps sur deux, charleston, basse et petit motif qui changent avec le pas */
  demi(k){const temps=k%2===0,b=Math.floor(k/2),G=[55,55,65.4,49][Math.floor(b/8)%4]*[1,1,1.5,1,2,1,1.5,1.335][b%8];
    if(temps){this.ton(150,.22,.9,'sine',42);this.ton(G,.2,.32,'sawtooth');if(b%2)this.bruit(.14,.4,1500)}else{this.bruit(.04,.16,7000);if(SC.pal>0)this.ton(G*2,.1,.14,'square')}
    if(SC.pal>1&&temps&&b%4===3)this.ton(G*4,.16,.12,'triangle')},
  monte(){for(let i=0;i<5;i++)setTimeout(()=>this.ton(330*Math.pow(1.19,i),.14,.2,'square'),i*70)},
  fin(){[262,330,392,523].forEach((f,i)=>setTimeout(()=>this.ton(f,.5,.25,'triangle'),i*110));this.bruit(.8,.25,3000)}};

/* ---------- mise en place ---------- */
function calcule(){
  /* image carrée au sol sur un écran large : on compose pour un carré, étiré ensuite de « ex » en largeur */
  const H=innerHeight,W=CFG.forme==='c'&&innerWidth>H?H:innerWidth,ex=innerWidth/W,u=Math.min(W,H)/100;
  const pan={x:2*u,y:2*u,w:W-4*u,h:19*u},hB=CFG.rappel?6.5*u:0,z={x:2*u,y:pan.y+pan.h+1.5*u};z.w=W-2*z.x;z.h=H-z.y-hB-(CFG.rappel?2.5*u:1.5*u);
  const R=CFG.rangs,Lf=CFG.files,py=z.h/R,px=Math.min(z.w/(2*Lf+.4),py*1.5),fw=Math.min(px*.7,py*.64*1.414),fh=fw/1.414;
  return{W,H,ex,u,pan,hB,z,R,Lf,py,px,fw,fh,xc:l=>z.x+z.w/2+(l-(Lf-1)/2)*2*px*1.08,yr:r=>z.y+z.h-(r+.5)*py}}
/* un hasard qu'on peut rejouer : les feuilles gardent leur place d'une image à l'autre */
function graine(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fabSol(L){/* la moquette sombre de la salle et les feuilles blanches, posées un peu de travers */
  const c=document.createElement('canvas');c.width=Math.round(L.W*DPR);c.height=Math.round(L.H*DPR);const x=c.getContext('2d');x.scale(DPR,DPR);const R=graine(7);
  const g=x.createRadialGradient(L.W/2,L.H*.55,0,L.W/2,L.H*.55,Math.max(L.W,L.H)*.75);g.addColorStop(0,'#3a2f3d');g.addColorStop(1,'#17131b');x.fillStyle=g;x.fillRect(0,0,L.W,L.H);
  for(let i=0;i<9000;i++){x.fillStyle=`rgba(${R()<.5?'255,235,255':'0,0,0'},${.03+R()*.07})`;const s=L.u*(.15+R()*.5);x.fillRect(R()*L.W,R()*L.H,s,s*(.4+R()))}
  L.feuilles=[];
  for(let l=0;l<L.Lf;l++)for(let r=0;r<L.R;r++)for(const s of[-1,1]){const f={x:L.xc(l)+s*L.px/2+(R()-.5)*L.u*.9,y:L.yr(r)+(R()-.5)*L.u*.9,rot:(R()-.5)*.16,l,r,s};L.feuilles.push(f);
    x.save();x.translate(f.x,f.y);x.rotate(f.rot);x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=L.u*1.2;x.shadowOffsetY=L.u*.35;x.fillStyle='#f1eee6';x.fillRect(-L.fw/2,-L.fh/2,L.fw,L.fh);x.shadowColor='transparent';
    const gg=x.createLinearGradient(-L.fw/2,-L.fh/2,L.fw/2,L.fh/2);gg.addColorStop(0,'rgba(255,255,255,.5)');gg.addColorStop(.5+R()*.2,'rgba(255,255,255,0)');gg.addColorStop(1,'rgba(120,110,130,.22)');x.fillStyle=gg;x.fillRect(-L.fw/2,-L.fh/2,L.fw,L.fh);
    if(R()<.4){x.strokeStyle='rgba(90,85,100,.25)';x.lineWidth=L.u*.08;x.beginPath();x.moveTo(-L.fw/2,(R()-.5)*L.fh);x.lineTo(L.fw/2,(R()-.5)*L.fh);x.stroke()}x.restore()}
  return c}
/* une basket vue de dessus (pied droit ; le gauche est son reflet), pointe vers le haut */
function fabBasket(coul,t){const c=document.createElement('canvas'),w=Math.ceil(t*.46),h=Math.ceil(t*1.06);c.width=w;c.height=h;const x=c.getContext('2d');x.translate(w/2,h/2);x.scale(t/100,t/100);
  const forme=k=>{x.beginPath();x.moveTo(-4,-48*k);x.bezierCurveTo(14*k,-50*k,20*k,-30*k,19*k,-8);x.bezierCurveTo(18*k,14,17*k,34*k,13*k,44*k);x.bezierCurveTo(8*k,51*k,-8*k,51*k,-13*k,44*k);x.bezierCurveTo(-17*k,30*k,-15*k,10,-17*k,-10);x.bezierCurveTo(-19*k,-32*k,-14*k,-47*k,-4,-48*k);x.closePath()};
  forme(1);x.fillStyle='#f7f5ef';x.fill();x.lineWidth=1.2;x.strokeStyle='rgba(0,0,0,.35)';x.stroke();
  forme(.86);const g=x.createLinearGradient(-18,0,18,0);g.addColorStop(0,'rgba(0,0,0,.35)');g.addColorStop(.3,'rgba(0,0,0,0)');g.addColorStop(.75,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(0,0,0,.3)');x.fillStyle=coul;x.fill();x.fillStyle=g;x.fill();
  /* le bout en caoutchouc, la languette et les lacets, puis l'ouverture */
  x.save();forme(1);x.clip();x.beginPath();x.ellipse(1,-47,19,17,0,0,TAU);x.fillStyle='#fbfaf6';x.fill();x.strokeStyle='rgba(0,0,0,.2)';x.lineWidth=.8;x.stroke();x.restore();
  x.fillStyle='rgba(0,0,0,.22)';x.beginPath();x.moveTo(-7,-27);x.lineTo(8,-27);x.lineTo(7,12);x.lineTo(-6,12);x.closePath();x.fill();
  x.strokeStyle='#fff';x.lineWidth=2.2;x.lineCap='round';for(let i=0;i<5;i++){const y=-23+i*7.5;x.beginPath();x.moveTo(-7,y);x.lineTo(8,y+3);x.moveTo(8,y);x.lineTo(-7,y+3);x.stroke()}
  x.beginPath();x.ellipse(0,28,9.5,14,0,0,TAU);const o=x.createRadialGradient(0,30,2,0,28,15);o.addColorStop(0,'#0a0a0c');o.addColorStop(1,'#2a2a30');x.fillStyle=o;x.fill();x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1.6;x.stroke();
  return c}
function monte(){DPR=Math.min(2,window.devicePixelRatio||1);const L=SC.L=calcule();cv.width=Math.round(L.W*L.ex*DPR);cv.height=Math.round(L.H*DPR);{const h=$('hud').style;h.width=L.W+'px';h.transform=L.ex>1.001?`scaleX(${L.ex})`:''}
  SC.sol=fabSol(L);L.tb=Math.min(L.py*.74,L.px*.8);SC.sprites={};for(const[,c]of COUL)SC.sprites[c]=fabBasket(c,Math.round(L.tb*DPR));
  let s=HT.el.style;s.left=L.pan.x+'px';s.top=L.pan.y+'px';s.width=L.pan.w+'px';s.height=L.pan.h+'px';s=BS.el.style;s.display=CFG.rappel?'':'none';s.left=L.pan.x+'px';s.width=L.pan.w+'px';s.height=L.hB+'px';s.top=L.H-L.hB-1.5*L.u+'px'}

/* ---------- textes ---------- */
const typo=t=>(t||'').replace(/ ([!?;:»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
function haut(o){HT.small.textContent=typo(o.sous);HT.b.textContent=typo(o.titre);HT.p.textContent=typo(o.texte);HT.n.textContent=o.n||'';HT.i.textContent=o.i||'';HT.el.classList.add('vu')}
function bas(a,b){BS.b.textContent=typo(a);BS.span.textContent=typo(b);BS.el.classList.toggle('vu',!!CFG.rappel)}
function cache(){HT.el.classList.remove('vu');BS.el.classList.remove('vu')}

/* ---------- les baskets ---------- */
/* la pose du saut numéro k d'une paire, sur le pas F (avant l'entrée : pieds joints au bord ; après la dernière rangée : sortie) */
function pose(F,k,R){if(k<0)return{g:[-.3,-1],d:[.3,-1],a:0,hors:1};const n=F.poses.length,p=F.poses[k%n],b=Math.floor(k/n)*F.avance,y=(p.g||p.d)[1]+b;
  if(y>R-.4)return{g:[-.3,R],d:[.3,R],a:0,hors:1};return{g:p.g&&[p.g[0],p.g[1]+b],d:p.d&&[p.d[0],p.d[1]+b],a:p.a}}
function dessinePaire(c,L,P){
  const s=SC.B-P.s,k=Math.floor(s),f=s-k,A=pose(P.F,k,L.R),Bp=pose(P.F,k+1,L.R);if(A.hors&&Bp.hors&&k>=0)return k>2;
  /* en l'air pendant la fin du battement : on retombe pile sur le temps */
  const air=Math.min(.55,.3*SC.bpm/60),v=f>1-air?(f-(1-air))/air:0,e=doux(v),h=Math.sin(v*Math.PI),xc=L.xc(P.l),sp=SC.sprites[P.c],t=L.tb,al=A.hors?mel(0,1,k<0?borne(s+2,0,1):1-e):Bp.hors?1-e*.9:1;
  /* les feuilles s'allument à l'atterrissage */
  if(!A.hors&&f<.6)for(const p of[A.g,A.d])if(p&&Math.abs(p[0])>.6&&p[1]%1===0){const fe=L.feuilles.find(q=>q.l===P.l&&q.r===p[1]&&q.s===Math.sign(p[0]));if(fe){c.save();c.translate(fe.x,fe.y);c.rotate(fe.rot);c.globalAlpha=(1-f/.6)*.75;c.fillStyle=P.c;c.shadowColor=P.c;c.shadowBlur=L.u*3;c.fillRect(-L.fw/2,-L.fh/2,L.fw,L.fh);c.restore()}}
  for(const cote of['g','d']){let a=A[cote],b=Bp[cote];if(!a&&!b)continue;const leve=!a?1-e:!b?e:0;a=a||b;b=b||a;
    const x=xc+mel(a[0],b[0],e)*L.px/2,y=L.yr(mel(a[1],b[1],e)),rot=mel(A.a,Bp.a,e)*Math.PI,H=Math.max(h,leve*.8),ech=1+.16*H;
    c.save();c.globalAlpha=al*.45*(1-.4*H);c.fillStyle='#000';c.beginPath();c.ellipse(x+L.u*(.5+2.2*H),y+L.u*(.7+2.6*H),t*.2*(1+.3*H),t*.46*(1+.2*H),rot,0,TAU);c.fill();
    c.globalAlpha=al*(1-.35*leve);c.translate(x,y-L.u*1.2*H);c.rotate(rot);c.scale(cote==='g'?-ech:ech,ech);c.drawImage(sp,-t*.23,-t*.53,t*.46,t*1.06);c.restore()}
  return false}
function dessine(){const c=cx,L=SC.L;c.setTransform(DPR*L.ex,0,0,DPR,0,0);c.globalAlpha=1;c.drawImage(SC.sol,0,0,L.W,L.H);
  /* la salle bat avec la musique */
  const f=SC.B-Math.floor(SC.B);if(SC.enJeu&&SC.semis){c.globalAlpha=.1*(1-f);c.fillStyle='#ff7ad9';c.fillRect(0,0,L.W,L.H);c.globalAlpha=1}
  for(let i=SC.P.length-1;i>=0;i--)if(dessinePaire(c,L,SC.P[i]))SC.P.splice(i,1);c.globalAlpha=1}
let demiVu=-1;
function maj(d){SC.B+=d*SC.bpm/60;avance();
  /* une nouvelle paire entre tous les K battements, chaque couleur à son tour, une file après l'autre */
  if(SC.semis)while(SC.B>=SC.proch){const i=SC.rang++;SC.P.push({s:SC.proch+2,l:i%SC.L.Lf,c:COUL[i%CFG.n][1],F:SC.F});SC.proch+=SC.K}
  const k=Math.floor(SC.B*2);if(k!==demiVu){demiVu=k;if(SC.enJeu&&SC.etape==='pas')SON.demi(k)}}
let der=0;function trame(m){const dt=Math.min(.05,(m-der)/1000||0);der=m;if(pret){const d=dt*VIT;SC.t+=d;maj(d);dessine()}requestAnimationFrame(trame)}

/* ---------- le déroulé ---------- */
/* battements pour traverser, et écart entre deux paires : chaque couleur doit avoir le temps de revenir en bas */
const traverse=F=>Math.ceil(CFG.rangs/F.avance)*F.poses.length;
const ecart=F=>Math.max(4,2*Math.ceil((traverse(F)+10)/CFG.n/2));
const nomPal=p=>PALIERS[Math.min(PALIERS.length-1,p+CFG.vitesse)];
async function intro(){SC.etape='intro';SC.semis=false;const t='Choisis une couleur de baskets et range-toi en bas de l’image. Tes baskets entrent : tu entres avec elles !';
  haut({sous:'Saute-carrés',titre:'À la queue leu leu',texte:t,n:CFG.n,i:'couleurs'});bas('Saute-carrés','chacun derrière ses baskets');
  /* les couleurs de la partie défilent une fois, pour que chacun choisisse la sienne */
  SC.bpm=BASE[CFG.vitesse];SC.F=PAS[0];SC.K=2;SC.rang=0;SC.proch=SC.B;SC.semis=true;await att(Math.max(GEOGAME.annonce(t,CFG.lecture),CFG.n*2*60/SC.bpm+1));SC.semis=false}
async function manche(niv,i,n){const F=PAS[niv-1];SC.niv=niv;SC.F=F;SC.pal=0;SC.etape='pas';SC.bpm=BASE[CFG.vitesse];SC.K=ecart(F);SC.proch=Math.ceil(SC.B)+1;SC.semis=true;
  for(let p=0;p<CFG.paliers;p++){SC.pal=p;SC.bpm=Math.round(BASE[CFG.vitesse]*Math.pow(1.12,p));if(p)SON.monte();if(window.LUM&&LUM.tempo)try{LUM.tempo(SC.bpm)}catch(e){}
    haut({sous:`Pas ${i+1} sur ${n} · ${p?'plus vite !':'on apprend'}`,titre:F.nom,texte:p?'Raté ? Sors, et reprends au prochain passage de tes baskets.':F.texte,n:p+1,i:nomPal(p)});bas(F.nom,F.court+' · '+nomPal(p).toLowerCase());
    await attB(p?16:Math.max(24,traverse(F)+SC.K*Math.min(CFG.n,4)))}
  /* les dernières paires finissent leur traversée */
  SC.semis=false;await attB(traverse(F)+3);SC.etape='pause'}
async function finale(){SC.etape='fin';SON.fin();const t='Tout le monde a traversé ! Applaudissez celui ou celle qui n’a pas raté une feuille.';
  haut({sous:'Fin de la partie',titre:'Bravo les sauteurs',texte:t,n:'',i:''});bas('Bravo','nouvelle partie dans un instant');await att(GEOGAME.annonce(t,CFG.lecture)+2);
  for(let s=12;s>0;s--){HT.n.textContent=s;HT.i.textContent='nouvelle partie';await att(1)}}
async function partie(dep){SC.P=[];if(dep<=1)await intro();for(let n=dep;n<=PAS.length;n++)await manche(n,n-dep,PAS.length-dep+1);await finale()}
function stoppe(){GEN++;attentes=[];SC.P=[];SC.semis=false}
async function boucle(dep){const g=++GEN;attentes=[];SC.P=[];try{while(g===GEN){await partie(dep);dep=1}}catch(e){console.error(e)}}
function vitrine(){stoppe();SC.etape='vitrine';cache();SC.bpm=92;SC.F=PAS[0];SC.K=4;SC.rang=0;SC.proch=SC.B;SC.semis=true}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(document.body.classList.contains('jeu'))document.body.classList.add('calme')},3000)}
function lance(plein){if(!pret||SC.enJeu)return;SON.init();if(plein!==false)try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  document.body.classList.remove('fiche');document.body.classList.add('jeu');SC.enJeu=true;stoppe();boucle(borne(+(URLP.get('niv')||GEOGAME.dep.n)||1,1,PAS.length));calme()}
function arret(){if(!SC.enJeu)return;SC.enJeu=false;document.body.classList.remove('jeu','calme');document.body.classList.add('fiche');vitrine()}
function suite(){if(!SC.enJeu)return;const n=SC.etape==='fin'||SC.niv>=PAS.length?1:SC.etape==='intro'?1:SC.niv+1;const fin=SC.etape!=='fin'&&SC.etape!=='intro'&&SC.niv>=PAS.length;stoppe();if(fin){const g=++GEN;attentes=[];(async()=>{await finale();if(g===GEN)boucle(1)})()}else boucle(SC.etape==='intro'?1.5:n)}
function recule(){if(!SC.enJeu)return;const n=Math.max(1,SC.niv-1);stoppe();boucle(n)}
/* durée d'une partie avec ces réglages : la même addition que le déroulé */
function estime(){let s=20;for(const F of PAS)for(let p=0;p<CFG.paliers;p++)s+=(p?16:Math.max(24,traverse(F)+ecart(F)*Math.min(CFG.n,4)))*60/(BASE[CFG.vitesse]*Math.pow(1.12,p))+(p?0:(traverse(F)+3)*60/BASE[CFG.vitesse]);return Math.max(2,Math.round(s/60))}
function majFiche(){const L=calcule();$('fDuree').textContent=`Une partie dure environ ${estime()} minutes avec ces réglages, puis elle recommence toute seule. Sur une image de 2,50 m de large, deux rangées de feuilles sont à ${Math.round(L.py/(L.W/2.5)*100)} cm l’une de l’autre.`;
  $('fRegl').innerHTML=REGL.map(([k,nom,Li])=>`<div class="ligne"><span>${nom}</span><div class="choix" data-k="${k}">${Li.map(([v,t],i)=>`<button type="button" data-i="${i}" aria-pressed="${CFG[k]===v}">${t}</button>`).join('')}</div></div>`).join('');
  GEOGAME.depart(PAS.map(F=>F.nom+' : '+F.court),$('fRegl'))}
async function demarre(){majFiche();
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];try{localStorage.setItem('carres_reg',JSON.stringify(CFG))}catch(x){}majFiche();$('fRegl').querySelector(`[data-k="${k}"] [aria-pressed=true]`).focus();if('files rangs forme rappel n'.includes(k)){monte();vitrine()}};
  $('go').onclick=()=>lance();$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});
  GEOGAME.commandes({actif:()=>SC.enJeu,suite,retour:recule,nom:()=>SC.etape==='fin'?'Rejouer':'Pas suivant',nomRetour:()=>'Pas précédent'});addEventListener('mousemove',calme);
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  let tr=0;addEventListener('resize',()=>{clearTimeout(tr);tr=setTimeout(()=>{if(pret)monte()},150)});
  try{await Promise.race([Promise.all(['40px Bebas','600 40px Barlow'].map(f=>document.fonts.load(f,'Aé'))),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  monte();pret=true;vitrine();requestAnimationFrame(trame);if(URLP.get('auto')){window.__banc=true;lance(false)}}
/* pour les bancs : V.pas(n) avance l'horloge de n pas de 1/20 s */
window.V={SC,CFG,PAS,get vit(){return VIT},set vit(v){VIT=v},lance,arret,estime,pas(n,d=.05){for(let i=0;i<n;i++){SC.t+=d;maj(d)}dessine()}};
demarre();
