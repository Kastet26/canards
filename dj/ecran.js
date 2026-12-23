/* Le DJ fou : l'écran projeté au sol, ou au mur et sur une télé, voir MUR (une platine vinyle géante vue de dessus).
   Chaque téléphone reçoit un ordre secret (saute, tourne, fige-toi, donne un coup…) à exécuter en rythme. Le disque enregistre tout :
   chaque joueur y a son sillon, et chaque geste posé sur le temps y grave un éclat de lumière. Le plus précis fait briller la piste à sa couleur.
   Le téléphone juge lui-même ses gestes, à l'heure de l'écran (horloges accordées en continu) : le réseau ne change donc rien à la note.
   Tout tourne seul, sans personne à l'ordinateur. */
{
/* MUR : l'image est au mur ou sur une télé. Tout se lit dans un seul sens, les touches se rapprochent du disque pour laisser la place des prénoms à l'horizontale (DM). */
const MUR=!!(window.ECRAN&&ECRAN.mur),DM=MUR?1.6:0,$=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,lisse=x=>x*x*(3-2*x),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0],melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
const EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"',FT='Lilita,"Arial Black",system-ui,'+EMO+',sans-serif',FN='Nunito,system-ui,"Segoe UI",'+EMO+',sans-serif';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('dj_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('dj_code',code)}
const NMAX=12,BOTS=['Tonton','Mamie','Le voisin'],INTRO=8,LECT=10.5,BILAN=10.5,FIN=15;
const GAGES=['fait une minute de DJ avec deux assiettes en carton','choisit quelqu’un et danse un slow avec, très sérieusement','mime la chanson de son choix jusqu’à ce qu’on la trouve','présente la prochaine partie avec une voix de radio','danse comme ses parents pendant trente secondes','garde un casque imaginaire sur l’oreille pendant toute la partie suivante',
  'fait le tour de la piste en marche arrière lunaire',MUR?'lance une chenille dans toute la pièce':'lance une chenille autour du disque','fait un solo de guitare à genoux sur la piste','apprend à tout le monde un pas de danse inventé à l’instant','va servir à boire en dansant','remercie son public comme à une remise de prix'];

/* ---------- joueurs ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,jeu=[],plein=false,relaisOk=-1;
/* G : la manche en cours, comptée en temps (battements) depuis b0 */
const G={mi:0,b0:0,per:.6,L:16,segs:[],fin:0,gagnant:null,duos:[],gage:'',dernier:null};
function now(){return performance.now()/1000}
const M=()=>MANCHES[G.mi],temps=T=>(T-G.b0)/G.per;
/* où en est la manche au temps k : lit, joue ou pause, et le morceau concerné */
function moment(k){for(let i=0;i<G.segs.length;i++){const[b,n]=G.segs[i];if(k<b)return{e:i?'pause':'lit',i,b,n,r:b-k};if(k<b+n)return{e:'joue',i,b,n,r:b+n-k}}return{e:'fini',i:G.segs.length-1,b:G.fin,n:0,r:0}}
function humains(){return[...J.values()].filter(p=>!p.bot)}
function couleurLibre(c,id){const prises=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function nettoieNom(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Danseur'}
function nouveau(id,n,c,bot){return{id,n,c,bot,vu:now(),arr:now(),s:-1,cap:0,amp:0,av:0,q:'',f:1,off:0,coh:0,ordres:[],vus:[],score:0,pct:0,rang:0,part:false,duo:null,direct:false,pc:null,dc:null,rtt:-1,vuD:0,sigK:'',tH:0,flash:0,fq:'3',ligne:-1,niv:rnd(.55,.9),hist:[]}}
function retire(id){const p=J.get(id);if(!p)return;fermeDirect(p);J.delete(id)}
function recoit(t,m,cl){if(!m)return;if(/\/s\/[^/]+$/.test(t))return signal(t.split('/').pop(),m,cl);if(typeof m.id!=='string'||m.id.length>12||m.id.startsWith('bot'))return;let p=J.get(m.id);const T=now();
  if(!p){if(humains().length>=NMAX){plein=true;return}p=nouveau(m.id,nettoieNom(m.n),couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),false);J.set(m.id,p);MUSIQUE.entre();if(ph==='attente'&&departA&&departA-T<8)departA=T+8}
  p.vu=T;if(typeof m.n==='string')p.n=nettoieNom(m.n);if(m.c!==p.cDem&&!p.part){p.cDem=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}
  p.cap=m.cap|0;if(isFinite(+m.off))p.off=clamp(+m.off,-.6,.6);p.coh=clamp(+m.coh||0,0,1);
  if(isFinite(+m.h)&&T-p.tH>.4&&cl&&cl.connected){p.tH=T;cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify({h:+m.h,e:Math.round(now()*1e4)/1e4}),{qos:0})}
  if(!p.direct)mesure(p,+m.s,+m.tr,+m.a,+m.f,String(m.q||''))}
/* une mesure du téléphone : numéro, manche, vigueur du geste (0 à 1), soin (baisse si on secoue sans arrêt), notes des temps déjà jugés */
function mesure(p,s,tr,a,f,q){if(!isFinite(s))return;if(s<=p.s&&s>p.s-400)return;p.s=s;if(isFinite(a))p.amp=clamp(a,0,1);
  if(ph!=='manche'||tr!==G.mi||!p.part||!q||!/^[0-3x._-]*$/.test(q)||q.length>90)return;if(isFinite(f))p.f=clamp(f,.2,1);juge(p,q)}
function juge(p,q){const T=now();for(let i=0;i<q.length;i++){const a=p.q[i]||'-',b=q[i];if(a===b||b==='-'||b==='_'||b==='.')continue;const k=G.segs[0][0]+i;if('123x'.includes(b)){p.flash=T;p.fq=b;MUSIQUE.touche(jeu.indexOf(p),b);if(b!=='x')grave(p,k,b);impulsion(p,b);if(b!=='1'||!p.fl||T-p.fl.t>.5)p.fl={t:T,b}}}p.q=q}
/* liaison directe : le téléphone propose, l'écran répond (voir serveur/direct.js) */
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(id,m,cl){const p=J.get(id);if(!p||p.bot||!directPossible||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;const ouvert=()=>{if(p.dc===dc){p.direct=true;p.vuD=now()}};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc)p.direct=false};dc.onmessage=e=>recoitDirect(p,String(e.data))});
    if(p.sigK!==m.k){o.pc.close();return}p.pc=o.pc;if(cl&&cl.connected)cl.publish(SUJET+code+'/r/'+id,JSON.stringify({sdp:o.sdp,k:m.k}),{qos:0})}catch(e){}}
function recoitDirect(p,d){const T=now();p.vuD=p.vu=T;
  if(d[0]==='h'){try{p.dc.send('h'+d.slice(1)+','+(now()).toFixed(4))}catch(e){}return}
  if(d[0]==='r'){p.rtt=clamp(+d.slice(1)||0,0,999);return}
  const a=d.slice(1).split(',');mesure(p,+a[0],+a[1],+a[2],+a[3],a[4]||'')}

/* ---------- déroulé ---------- */
let spotEn=false;/* si la playlist Spotify du site joue, on la coupe pendant la partie et on la rend ensuite */
async function silence(){try{if(SPOT.on){const m=await SPOT.morceau();if(m&&m.joue){spotEn=true;SPOT.voulu=true;SPOT.veut(false)}}}catch(e){}}
function rends(){if(spotEn){spotEn=false;SPOT.veut(true)}}
function phase(n){ph=n;t0=now();
  if(n==='intro'){silence();for(const p of jeu){p.score=0;p.rang=0;p.vus=[];p.hist=[];p.q=''}G.gagnant=null;efface()}
  if(n==='fin'){classe();G.gagnant=[...jeu].sort((a,b)=>a.rang-b.rang)[0];G.dernier=jeu.length>2?[...jeu].filter(p=>!p.bot).sort((a,b)=>b.rang-a.rang)[0]:null;if(G.dernier===G.gagnant)G.dernier=null;G.gage=hasard(GAGES);MUSIQUE.fin();confettis()}
  if(n==='attente')rends();diffuse(true)}
function partie(){for(const[id,p]of J)if(p.bot)retire(id);const H=humains().sort((a,b)=>a.arr-b.arr).slice(0,NMAX);
  let k=0;while(H.length<3){const p=nouveau('bot'+k,BOTS[k],couleurLibre([1,2,4][k],'bot'+k),true);p.arr=now()+k;p.cap=3;J.set(p.id,p);H.push(p);k++}
  for(const p of J.values())p.part=H.includes(p);jeu=H;phase('intro')}
function classe(){[...jeu].sort((a,b)=>b.score-a.score||b.pct-a.pct).forEach((p,i)=>p.rang=i+1)}
/* un ordre au hasard : adapté aux capteurs des joueurs, jamais deux fois le même, et varié d'une fois sur l'autre */
const POIDS={coup:5,saut:3,tour:2,fige:1.6,lent:1.6};
function tire(ps,pris,genres){const cap=ps.reduce((a,p)=>a&p.cap,3),vus=new Set(ps.flatMap(p=>p.vus)),der=new Set(ps.map(p=>p.vus.length?ORDRES[p.vus[p.vus.length-1]][3]:''));let L=[];
  ORDRES.forEach((o,i)=>{const g=o[3];if(genres&&!genres.includes(g)||g!=='coup'&&!(cap&1)||g==='tour'&&!(cap&2)||vus.has(i))return;L.push([i,POIDS[g]/ORDRES.filter(x=>x[3]===g).length*(pris.has(i)?.02:1)*(g!=='coup'&&der.has(g)?.1:1)])});
  if(!L.length)L=ORDRES.map((o,i)=>[i,o[3]==='coup'?1:0]);let s=Math.random()*L.reduce((a,x)=>a+x[1],0);for(const[i,w]of L){s-=w;if(s<=0){pris.add(i);for(const p of ps)p.vus.push(i);return i}}return L[0][0]}
function manche(i){G.mi=i;const m=M();G.per=60/m.bpm;G.L=Math.ceil(LECT/G.per/4)*4;G.b0=now()+.3;G.segs=[];let b=G.L;for(const n of m.s){G.segs.push([b,n]);b+=n+PAUSE}G.fin=b-PAUSE;G.gagnant=null;G.duos=[];
  for(const p of jeu){p.q='';p.f=1;p.pct=0;p.ordres=[];p.duo=null}
  if(m.duo){const L=melange(jeu);while(L.length){const g=L.splice(0,L.length===3?3:2);G.duos.push(g);for(const p of g)p.duo=g}}
  for(let k=0;k<m.s.length;k++){const pris=new Set();
    if(m.essai)for(const p of jeu)p.ordres.push(-1);
    else if(m.meme){const o=tire(jeu,pris,['coup','saut']);for(const p of jeu)p.ordres.push(o)}
    else if(m.duo)for(const g of G.duos){const o=tire(g,pris);for(const p of g)p.ordres.push(o)}
    else for(const p of jeu)p.ordres.push(tire([p],pris))}
  G.pos=null;phase('manche')}
const ordre=i=>i<0?ESSAI:ORDRES[i];
function bilan(){for(const p of jeu)p.pct=note(p.q)*p.f;
  if(M().duo)for(const g of G.duos){const v=g.reduce((s,p)=>s+p.pct,0)/g.length;for(const p of g)p.pct=v}
  if(!M().essai){for(const p of jeu){const v=Math.round(p.pct*100)*(M().x2?2:1);p.score+=v;p.gain=v}const net=p=>p.pct*1000+(p.q.split('3').length-1);G.gagnant=[...jeu].sort((a,b)=>net(b)-net(a))[0];if(G.gagnant.pct<.05)G.gagnant=null;classe()}
  phase('bilan');if(G.gagnant)MUSIQUE.gagne()}
/* robots : ils se trompent un peu, comme tout le monde */
function robot(p,k){const o=(i)=>ordre(p.ordres[i]);let q='';const d=G.segs[0][0];for(let b=d;b<G.fin;b++){const i=b-d;if(p.q[i]&&p.q[i]!=='-'){q+=p.q[i];continue}const m=moment(b+.01);if(m.e!=='joue'){q+='_';continue}if(k<b+.12){q+='-';continue}
    const O=o(m.i),mot=O[3]==='coup'||O[3]==='saut'?O[4][(b-m.b)%4]:'1',r=Math.random();q+=mot==='0'?(r<.06?'x':'.'):r<p.niv*.6?'3':r<p.niv?'2':r<p.niv+.12?'1':'0'}
  const m=moment(k);if(m.e==='joue'){const O=o(m.i),fr=k%1;p.amp=O[3]==='fige'?.03:O[3]==='lent'?.25+.1*Math.sin(k*2):O[3]==='tour'?.55:(O[4][Math.floor(k-m.b)%4]==='1'?Math.exp(-fr*5):.05)}else p.amp=.05;juge(p,q)}
function tick(dt){const T=now();
  for(const p of J.values()){p.av+=((p.bot||T-p.vu<1.2?p.amp:0)-p.av)*Math.min(1,dt*22);if(p.direct&&T-p.vuD>3)p.direct=false}
  if(ph==='attente'){for(const[id,p]of J)if(!p.bot&&T-p.vu>9)retire(id);const n=humains().length;plein=n>=NMAX;
    if(n===0)departA=0;else{if(!departA)departA=T+(n>=2?20:30);if(n>=2&&departA-T>20)departA=T+20}if(departA&&T>=departA&&n>0)partie()}
  else if(ph==='intro'){if(T-t0>=INTRO)manche(0)}
  else if(ph==='manche'){const k=temps(T);for(const p of jeu)if(p.bot)robot(p,k);if(T>G.b0+G.fin*G.per+1)bilan()}
  else if(ph==='bilan'){if(T-t0>=(M().essai?5:BILAN)){if(G.mi+1<MANCHES.length)manche(G.mi+1);else phase('fin')}}
  else if(ph==='fin'){if(T-t0>FIN){for(const[id,p]of J)if(p.bot)retire(id);else p.part=false;departA=humains().length?T+8:0;phase('attente')}}
  diffuse(false)}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<.2)return;derDiff=T;
  const L=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu,t=ph==='attente'?(departA?departA-T:0):ph==='intro'?INTRO-(T-t0):ph==='bilan'?BILAN-(T-t0):ph==='fin'?FIN-(T-t0):0,
    of=humains().filter(p=>p.coh>.5).map(p=>p.off).sort((a,b)=>a-b),
    m={ph,t:+t.toFixed(1),n:humains().length,plein,mi:G.mi,b0:+G.b0.toFixed(4),per:+G.per.toFixed(5),sg:G.segs,fin:G.fin,om:of.length?of[of.length>>1]:null,g:G.gagnant?G.gagnant.id:'',
      j:L.map(p=>[p.id,p.n,p.c,p.score,p.rang,p.ordres,Math.round(p.pct*100),M().duo&&p.duo&&ph==='bilan'?p.duo.filter(q=>q!==p).map(q=>q.n).join(' et '):''])};
  const s=JSON.stringify(m);for(const cl of clients)if(cl.connected)cl.publish(SUJET+code+'/e',s,{qos:0});
  for(const p of humains())if(p.direct&&p.dc)try{p.dc.send('s'+s)}catch(e){}}
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/s/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}

/* ---------- la musique suit la grille de la manche ---------- */
let mus={cle:'',i:0};
function musique(T){if(!MUSIQUE.ac)return;const cle=ph==='manche'||ph==='bilan'?'m'+G.b0:'a';
  let b0=G.b0,per=G.per,st=M().style;if(cle==='a'){per=.6;b0=0;st=0}
  if(cle!==mus.cle){mus={cle,i:Math.floor((T-b0)/(per/4))};if(cle!=='a')mus.i=Math.max(0,mus.i)}
  MUSIQUE.niveau(ph==='attente'?(spotEn||SPOT.on?0:.3):ph==='intro'?.45:ph==='fin'?.5:ph==='bilan'?.6:1);
  while(b0+mus.i*per/4<T+.18){const i=mus.i++,Tn=b0+i*per/4,t=MUSIQUE.instant(Tn),k=i/4;if(Tn<T-.05)continue;
    if(ph!=='manche'){MUSIQUE.note(st,i,t,'doux');continue}const m=moment(k+.001);
    if(m.e==='fini'){MUSIQUE.note(st,i,t,'doux');continue}
    if(m.e==='pause'&&i===(m.b-PAUSE)*4){MUSIQUE.scratch(t);MUSIQUE.montee(t+per*2,per*(PAUSE-2))}
    if(m.e!=='joue'&&i%4===0&&m.r<=4.01)MUSIQUE.decompte(t,Math.round(m.r)>1?1:0);
    MUSIQUE.note(st,i,t,m.e)}}

/* ---------- rendu 3D : la platine ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),Lw=10,H=14,cam=new THREE.PerspectiveCamera(40,1,4,60);cam.up.set(0,0,-1);
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),teinteLin=ci=>{const k=lin(COULEURS[ci][1]);if(ci===9)k.setRGB(.16,.17,.26);if(ci===11)k.setRGB(.36,.42,.5);return k};
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv},tex=(cv,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};
sc.add(new THREE.HemisphereLight(0xffffff,0x8a8894,.55));
const lampe=new THREE.DirectionalLight(0xfff4e6,1.5);lampe.position.set(-9,20,-11);lampe.castShadow=true;lampe.shadow.mapSize.set(2048,2048);lampe.shadow.bias=-.0004;lampe.shadow.normalBias=.02;lampe.shadow.radius=4;Object.assign(lampe.shadow.camera,{left:-12,right:12,top:8,bottom:-8,near:1,far:60});lampe.shadow.camera.updateProjectionMatrix();sc.add(lampe);
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f4f6ff');g.addColorStop(.35,'#9aa0b8');g.addColorStop(.6,'#4a4658');g.addColorStop(1,'#1a1622');x.fillStyle=g;x.fillRect(0,0,w,h);
    for(const[a,b,l,k]of[[60,18,90,'#fff'],[250,30,60,'#ffe8c8'],[400,14,80,'#dfe8ff']]){x.fillStyle=k;x.fillRect(a,b,l,22)}});const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
const rondT=tex(toile(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),false);
const NC=12,PI=Array.from({length:NC},()=>new THREE.Vector3(.5,.5,.5));
/* éclairage commun aux deux matières dessinées par calcul (métal brossé et vinyle) */
const LUX={uP:{value:[...Array(6)].map(()=>new THREE.Vector3())},uC:{value:[...Array(6)].map(()=>new THREE.Vector3())},uT:{value:0},uBat:{value:0},uOnde:{value:new THREE.Vector4(0,0,0,0)},uOc:{value:new THREE.Vector3()},uBoule:{value:0}};
const GL=`uniform vec3 uP[6];uniform vec3 uC[6];uniform float uT;uniform float uBat;uniform vec4 uOnde;uniform vec3 uOc;uniform float uBoule;varying vec2 vP;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
/* taches de la boule à facettes : une grille en éventail qui tourne lentement */
float facettes(vec2 p){float s=0.;for(int k=0;k<2;k++){float fk=float(k);vec2 q=p-vec2(fk*5.-2.5,fk*1.6-.8);float r=length(q)+.001,a=atan(q.y,q.x)+uT*(.16-.3*fk),n=floor(r*1.25);float m=floor(8.+n*6.);vec2 c=vec2(fract(a/6.2832*m)-.5,fract(r*1.25)-.5);float on=step(.42,hs(vec2(n+fk*31.,floor(a/6.2832*m))));c.x*=r*6.2832/m*1.25;s+=on*smoothstep(.22,.1,length(c));}return s;}
vec3 lumieres(vec2 p){vec3 s=vec3(0.);for(int i=0;i<6;i++){vec2 d=p-uP[i].xy;s+=uC[i]*exp(-dot(d,d)/(uP[i].z*uP[i].z));}
  float d=length(p-uOnde.xy),m=smoothstep(uOnde.z,uOnde.z-1.2,d)*uOnde.w;s=mix(s,s*.35+uOc*(1.05+.25*uBat),m);s+=uOc*1.6*exp(-pow((d-uOnde.z)*1.6,2.))*uOnde.w;
  s+=facettes(p)*uBoule*mix(vec3(1.,.95,.85),uOc*1.6+.35,m)*.8;return s;}
vec3 sort(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const VS='varying vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}';
/* le plateau en aluminium brossé */
const brosse=new THREE.CanvasTexture(toile(1024,512,(x,w,h)=>{x.fillStyle='#808080';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=Math.random()*255|0,y=Math.random()*h,l=80+Math.random()*700,a=Math.random()*w;x.fillStyle=`rgba(${v},${v},${v},.10)`;x.fillRect(a,y,l,.6+Math.random()*1.1);x.fillRect(a-w,y,l,1)}}));brosse.wrapS=brosse.wrapT=THREE.RepeatWrapping;brosse.anisotropy=8;
const socleM=new THREE.ShaderMaterial({uniforms:{...LUX,uB:{value:brosse},uR:{value:4},uW:{value:7}},vertexShader:VS,fragmentShader:GL+`uniform sampler2D uB;uniform float uR;uniform float uW;
void main(){vec2 p=vP;float b=texture2D(uB,p*vec2(.055,.16)).r,b2=texture2D(uB,p*vec2(.13,.41)+.3).r,g=(b-.5)*1.1+(b2-.5)*.7;
  float r=length(p),ao=smoothstep(uR-.1,uR+.75,r)*.55+.45;
  float reflet=exp(-pow((p.x+p.y*.18+2.6+g*1.4)/2.4,2.))+.7*exp(-pow((p.x+p.y*.18-4.4+g*1.4)/1.5,2.));
  vec3 L=lumieres(p);vec3 c=vec3(.30,.30,.33)*(.62+g*.42)+vec3(.30,.29,.28)*reflet*(.75+g*.5);
  c=c*(.55+L*1.5)+L*L*.22*(.7+g);
  float bord=min(uW-abs(p.x),5.-abs(p.y));c*=.6+.4*smoothstep(0.,.5,bord);gl_FragColor=vec4(sort(c*ao),1.);}`});
const socle=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),socleM);sc.add(socle);
const ombreM=new THREE.ShadowMaterial({opacity:.42});const ombre=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),ombreM);ombre.position.y=.004;ombre.receiveShadow=true;sc.add(ombre);
/* le disque : un sillon par joueur. Toile polaire de 1024 angles × 16 lignes : R vigueur du geste, V éclat (temps réussi), B finesse de l'éclat */
const NA=1024,dise=new Uint8Array(NA*16*4),disqueT=new THREE.DataTexture(dise,NA,16,THREE.RGBAFormat);disqueT.wrapS=THREE.RepeatWrapping;disqueT.magFilter=disqueT.minFilter=THREE.LinearFilter;
const vinylM=new THREE.ShaderMaterial({uniforms:{...LUX,uTx:{value:disqueT},uCol:{value:PI},uN:{value:3},uRot:{value:0},uR:{value:3.9},uGl:{value:1}},vertexShader:VS,fragmentShader:GL+`uniform sampler2D uTx;uniform vec3 uCol[12];uniform float uN;uniform float uRot;uniform float uR;uniform float uGl;
void main(){vec2 p=vP;float r=length(p)/uR,a=atan(p.y,p.x),ad=a-uRot;
  float s=hs(vec2(floor(r*230.),3.)),s2=hs(vec2(floor(r*61.),7.));float sil=.55+.45*s*mix(.7,1.,s2);
  vec3 c=vec3(.010,.010,.013)*(1.+s);
  /* reflets en sablier du vinyle : ils restent fixes pendant que le disque tourne */
  float vo=.022*sin(ad*2.+1.)+.012*sin(ad*5.);
  for(int i=0;i<4;i++){float la=.65+float(i)*.785+.05*sin(uT*.35+float(i)*2.);float k=abs(cos(a-la+vo));vec3 lc=i==0?vec3(1.,.97,.92)*.62:uC[i]*.55+uC[i+2]*.3;c+=lc*(pow(k,150.)*.55+pow(k,26.)*.16)*sil;}
  vec3 L=lumieres(p);c+=L*.035*sil+uOc*uOnde.w*smoothstep(uOnde.z,uOnde.z-1.2,length(p-uOnde.xy))*.045*(.6+.4*sil);
  float r0=.375,r1=.968,f=(r-r0)/(r1-r0)*uN;
  if(f>0.&&f<uN){float id=floor(f),v=abs(fract(f)-.5)*2.,u=ad/6.28318;vec4 t=texture2D(uTx,vec2(u,(id+.5)/16.));vec3 q=vec3(.5);for(int i=0;i<12;i++)if(float(i)==id)q=uCol[i];
    float am=t.r,w=.05+.8*am,o=.55+.45*sin(ad*900.*(.5+r*.5));
    c*=.75+.25*smoothstep(1.,.86,v);
    c+=q*uGl*((1.-smoothstep(w-.05,w+.05,v))*(.10+.55*am)*(.7+.3*o)+.035*(1.-v));
    float e=t.g;c+=q*uGl*e*(1.5*exp(-v*v*3.2)+.4)+vec3(1.,.97,.9)*uGl*e*e*t.b*exp(-v*v*9.)*1.5;
    c+=q*.10*uGl*smoothstep(.94,1.,v);}
  float bo=smoothstep(.985,1.,r);c+=vec3(.12)*bo*(.4+.6*pow(abs(cos(a-.8)),8.));
  gl_FragColor=vec4(sort(c*1.25),1.);}`});
const YD=.24,pivot=new THREE.Group();sc.add(pivot);
const disque=new THREE.Mesh(new THREE.CircleGeometry(1,160).rotateX(-Math.PI/2),vinylM);disque.position.y=YD;sc.add(disque);
const ombreD=new THREE.Mesh(new THREE.CircleGeometry(1,96).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.5}));ombreD.position.y=YD+.004;ombreD.receiveShadow=true;sc.add(ombreD);
/* l'étiquette du disque : le DJ fou, casque sur les oreilles ; il ouvre grand la bouche sur les temps */
function etiquette(ouvert){return tex(toile(768,768,(x,w)=>{const C=w/2;x.translate(C,C);x.save();x.beginPath();x.arc(0,0,C,0,TAU);x.clip();x.fillStyle='#f4c42c';x.fillRect(-C,-C,w,w);
  for(let i=0;i<24;i++){x.fillStyle=i%2?'#ee5a36':'#f4c42c';x.beginPath();x.moveTo(0,0);x.arc(0,0,C,i/24*TAU,(i+1)/24*TAU);x.fill()}
  const v=x.createRadialGradient(0,0,C*.2,0,0,C);v.addColorStop(0,'rgba(255,240,190,.55)');v.addColorStop(.6,'rgba(255,240,190,0)');v.addColorStop(1,'rgba(90,20,10,.35)');x.fillStyle=v;x.fillRect(-C,-C,w,w);
  x.lineWidth=C*.17;x.strokeStyle='#231a3a';x.beginPath();x.arc(0,0,C*.895,0,TAU);x.stroke();x.lineWidth=3;x.strokeStyle='#f4c42c';x.beginPath();x.arc(0,0,C*.8,0,TAU);x.stroke();
  x.fillStyle='#fff3d0';x.font=`400 ${C*.125}px Lilita,"Arial Black",sans-serif`;x.textAlign='center';x.textBaseline='middle';const s='LE DJ FOU  ★  FACE A  ★  LE DJ FOU  ★  FACE B  ★  ';for(let i=0;i<s.length;i++){x.save();x.rotate(i/s.length*TAU);x.fillText(s[i],0,-C*.893);x.restore()}
  /* cheveux électriques */
  x.translate(0,C*.06);x.fillStyle='#2ec8c0';x.strokeStyle='#231a3a';x.lineJoin='round';x.lineWidth=C*.028;x.beginPath();const N=15;for(let i=0;i<=N;i++){const a=Math.PI*1.03+i/N*Math.PI*.94,L=C*(.66+.1*Math.sin(i*2.4)),b=a+Math.PI*.94/N/2;x.lineTo(Math.cos(a)*L,Math.sin(a)*L);if(i<N)x.lineTo(Math.cos(b)*C*.44,Math.sin(b)*C*.44)}x.lineTo(C*.3,C*.1);x.lineTo(-C*.3,C*.1);x.closePath();x.fill();x.stroke();
  /* visage */
  x.fillStyle='#f0b48a';x.beginPath();x.ellipse(0,C*.08,C*.37,C*.45,0,0,TAU);x.fill();x.stroke();x.fillStyle='rgba(200,90,60,.28)';for(const k of[-1,1]){x.beginPath();x.ellipse(k*C*.22,C*.2,C*.08,C*.055,0,0,TAU);x.fill()}
  /* casque */
  x.strokeStyle='#231a3a';x.lineWidth=C*.085;x.beginPath();x.arc(0,-C*.02,C*.45,Math.PI*1.08,Math.PI*1.92);x.stroke();for(const k of[-1,1]){x.fillStyle='#231a3a';x.beginPath();x.roundRect(k*C*.44-C*.1,-C*.14,C*.2,C*.32,C*.08);x.fill();x.fillStyle='#ff4f8b';x.beginPath();x.roundRect(k*C*.47-C*.045,-C*.07,C*.09,C*.18,C*.04);x.fill()}
  /* lunettes rondes, regard qui part dans tous les sens */
  x.lineWidth=C*.03;for(const k of[-1,1]){x.fillStyle='#fff';x.strokeStyle='#231a3a';x.beginPath();x.arc(k*C*.155,-C*.03,C*.135,0,TAU);x.fill();x.stroke();x.fillStyle='#231a3a';x.beginPath();x.arc(k*C*.155+(k<0?C*.045:-C*.02),-C*.03+(k<0?-C*.04:C*.05),C*(k<0?.045:.065),0,TAU);x.fill();x.lineWidth=C*.035;x.beginPath();x.moveTo(k*C*.05,-C*(k<0?.2:.235));x.lineTo(k*C*.28,-C*(k<0?.27:.185));x.stroke();x.lineWidth=C*.03}
  x.beginPath();x.moveTo(-C*.02,-C*.03);x.lineTo(C*.02,-C*.03);x.stroke();
  /* moustache et bouche */
  x.fillStyle='#8e1f2c';x.beginPath();if(ouvert)x.ellipse(0,C*.335,C*.15,C*.125,0,0,TAU);else{x.moveTo(-C*.17,C*.29);x.quadraticCurveTo(0,C*.46,C*.17,C*.29);x.quadraticCurveTo(0,C*.34,-C*.17,C*.29)}x.fill();x.stroke();x.fillStyle='#fff';x.beginPath();x.roundRect(-C*.085,C*(ouvert?.225:.312),C*.17,C*.045,C*.015);x.fill();if(ouvert){x.fillStyle='#ff6f7f';x.beginPath();x.ellipse(0,C*.405,C*.08,C*.045,0,0,TAU);x.fill()}
  x.fillStyle='#231a3a';for(const k of[-1,1]){x.beginPath();x.moveTo(0,C*.17);x.bezierCurveTo(k*C*.1,C*.13,k*C*.2,C*.24,k*C*.29,C*.12);x.bezierCurveTo(k*C*.27,C*.3,k*C*.1,C*.28,0,C*.215);x.fill()}
  x.restore();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=4;x.beginPath();x.arc(0,0,C-3,0,TAU);x.stroke()}))}
let etiq=[etiquette(false),etiquette(true)];const etiqM=new THREE.MeshStandardMaterial({map:etiq[0],color:0xa8a8a8,roughness:.8,envMapIntensity:.15});
const etiqMesh=new THREE.Mesh(new THREE.CircleGeometry(1,96).rotateX(-Math.PI/2),etiqM);etiqMesh.position.y=YD+.006;etiqMesh.receiveShadow=true;pivot.add(etiqMesh);
const chrome=new THREE.MeshStandardMaterial({color:lin(0xe4e6ec),metalness:1,roughness:.18}),alu=new THREE.MeshStandardMaterial({color:lin(0xb4b6c0),metalness:.9,roughness:.38}),noirM=new THREE.MeshPhysicalMaterial({color:lin(0x16141c),roughness:.42,clearcoat:.5});
const axe=new THREE.Mesh(new THREE.SphereGeometry(.085,20,14),chrome);axe.position.y=YD+.03;axe.castShadow=true;pivot.add(axe);
/* couronne du plateau : aluminium et points stroboscopiques qui s'allument sur les temps */
const NP=90,couronne=new THREE.Mesh(new THREE.TorusGeometry(1,.052,12,160).rotateX(Math.PI/2),alu);couronne.castShadow=true;sc.add(couronne);
const pointM=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),points=new THREE.InstancedMesh(new THREE.CylinderGeometry(.042,.042,.03,10),pointM,NP);sc.add(points);points.frustumCulled=false;

/* ---------- bras de lecture ---------- */
const bras=new THREE.Group(),base=new THREE.Group();sc.add(base);sc.add(bras);
{const add=(g,geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m};
  add(base,new THREE.CylinderGeometry(.6,.64,.1,64),alu,0,.05,0);add(base,new THREE.TorusGeometry(.5,.035,10,64).rotateX(Math.PI/2),chrome,0,.11,0);add(base,new THREE.CylinderGeometry(.27,.3,.42,40),noirM,0,.25,0);
  const c=new THREE.CatmullRomCurve3([[0,.62,0],[-1.2,.62,0],[-2.3,.61,.05],[-3,.58,.24],[-3.55,.54,.3]].map(q=>new THREE.Vector3(...q)));add(bras,new THREE.TubeGeometry(c,50,.058,14),chrome,0,0,0);
  add(bras,new THREE.CylinderGeometry(.25,.25,.44,36).rotateZ(Math.PI/2),noirM,.62,.62,0);add(bras,new THREE.CylinderGeometry(.262,.262,.07,36).rotateZ(Math.PI/2),chrome,.5,.62,0);add(bras,new THREE.CylinderGeometry(.06,.06,.5,14).rotateZ(Math.PI/2),chrome,.25,.62,0);add(bras,new THREE.SphereGeometry(.2,28,18),chrome,0,.6,0);
  const t=new THREE.Group();t.position.set(-3.8,.45,.4);t.rotation.y=.3;bras.add(t);add(t,new THREE.BoxGeometry(.56,.1,.27),noirM,0,.06,0);add(t,new THREE.BoxGeometry(.3,.13,.2),new THREE.MeshStandardMaterial({color:lin(0xff4f8b),roughness:.35}),-.06,-.03,0);add(t,new THREE.BoxGeometry(.3,.02,.15),new THREE.MeshStandardMaterial({color:lin(0xc8235c),roughness:.6,envMapIntensity:.3}),-.04,.12,0);const a=add(t,new THREE.TorusGeometry(.13,.022,8,20,Math.PI),chrome,-.02,.07,.13);a.rotation.x=Math.PI/2}
const lueurAig=new THREE.Sprite(new THREE.SpriteMaterial({map:rondT,color:0xfff0c0,blending:THREE.AdditiveBlending,transparent:true,opacity:.6,depthTest:false,toneMapped:false}));sc.add(lueurAig);
/* bouton marche et potentiomètres */
const deco=new THREE.Group();sc.add(deco);

/* ---------- les places : une touche lumineuse et une fibre de lumière par joueur ---------- */
let Ww=13,Rd=3.9,spots=[],nL=-1,qrUrl=null,qrCv=null;const places=new THREE.Group();sc.add(places);
function rondBoite(w,h,r,e){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return new THREE.ExtrudeGeometry(s,{depth:e,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:4,curveSegments:8}).rotateX(-Math.PI/2)}
function poseSpots(n){places.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==noirM)o.material.dispose()});places.clear();spots=[];const m=[Math.ceil(n/2),Math.floor(n/2)],amp=Lw-4.8;
  for(let i=0;i<n;i++){const s=i%2,k=i>>1,mm=m[s],cote=s?1:-1,esp=mm>1?Math.min(amp/(mm-1),1.9):3,z=(k-(mm-1)/2)*esp+Math.min(.5,mm*.1),c=Math.min(1.2,esp*.8),x=cote*(Ww/2-.62-DM-c/2),g=new THREE.Group();g.position.set(x,0,z);places.add(g);
    const cadre=new THREE.Mesh(rondBoite(c+.12,c+.12,.2,.05),noirM);cadre.castShadow=true;g.add(cadre);
    const mat=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.6,clearcoat:.3,clearcoatRoughness:.45,envMapIntensity:.25,emissive:0xffffff,emissiveIntensity:.2});const t=new THREE.Mesh(rondBoite(c-.1,c-.1,.16,.16),mat);t.castShadow=true;g.add(t);
    const halo=new THREE.Mesh(new THREE.PlaneGeometry(c*2.9,c*2.9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:rondT,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));halo.position.y=.012;halo.renderOrder=1;g.add(halo);
    /* la fibre, de la touche au bord du disque */
    const x0=x-cote*(c/2+.1),d=Math.hypot(x0,z),R1=Rd+.16,xb=x0/d*R1,zb=z/d*R1,L=Math.max(.05,d-R1),an=Math.atan2(z,x0),f=new THREE.Mesh(new THREE.PlaneGeometry(L,.13).rotateX(-Math.PI/2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uC:{value:new THREE.Vector3()},uI:{value:0},uA:{value:0},uK:{value:0}},
      vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vU;uniform vec3 uC;uniform float uI,uA,uK;void main(){float v=abs(vU.y-.5)*2.,b=smoothstep(1.,.7,v),l=smoothstep(.7,.2,v);float p=exp(-pow((vU.x-(1.-uK*1.3))*5.,2.))*uI;vec3 c=mix(vec3(.02),uC*(.25+.9*uA)+(uC+.35)*p*1.6,l);gl_FragColor=vec4(pow(min(c,1.),vec3(1./2.2)),b);}'}));
    f.position.set((x0+xb)/2,.016,(z/1+zb)/2);f.rotation.y=-an;places.add(f);
    /* le trait de gravure, du bord jusqu'au sillon du joueur */
    const gr=new THREE.Mesh(new THREE.PlaneGeometry(1,.1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,map:rondT}));gr.position.y=YD+.02;gr.rotation.y=-an;gr.renderOrder=2;places.add(gr);
    spots.push({x,z,c,cote,an,mat,halo,f,gr,esp})}}
function layout(n){const a=innerWidth/innerHeight;Ww=Lw*a;cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  Rd=clamp(Ww/2-2.45-DM,2.4,3.85);socle.scale.set(Ww+1,1,Lw+1);ombre.scale.copy(socle.scale);socleM.uniforms.uR.value=Rd+.1;socleM.uniforms.uW.value=Ww/2;vinylM.uniforms.uR.value=Rd;disque.scale.set(Rd,1,Rd);ombreD.scale.copy(disque.scale);etiqMesh.scale.set(Rd*.3,1,Rd*.3);couronne.scale.set(Rd+.09,1.6,Rd+.09);couronne.position.y=.12;
  const o=new THREE.Object3D();for(let i=0;i<NP;i++){const an=i/NP*TAU;o.position.set(Math.cos(an)*(Rd+.09),.2,Math.sin(an)*(Rd+.09));o.updateMatrix();points.setMatrixAt(i,o.matrix)}points.instanceMatrix.needsUpdate=true;
  const bx=Math.min(Ww/2-2.5,Rd*.98+.85),bz=3.72;base.position.set(bx,0,bz);bras.position.set(bx,0,bz);bras.scale.set(Rd/3.85,1,1);
  deco.traverse(q=>{if(q.geometry)q.geometry.dispose()});deco.clear();const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;deco.add(m);return m};
  add(rondBoite(.95,.72,.08,.1),alu,-bx,0,bz+.1);add(rondBoite(.62,.4,.06,.05),noirM,-bx,.12,bz+.1);
  if(Ww>15&&!MUR)for(const s of[-1,1])for(const z of[-2.95,2.95]){const x=s*(Rd+1.7);add(new THREE.CylinderGeometry(.3,.34,.26,40),noirM,x,.13,z);add(new THREE.CylinderGeometry(.22,.24,.08,40),alu,x,.29,z);add(new THREE.BoxGeometry(.03,.02,.2),new THREE.MeshBasicMaterial({color:0xffffff}),x+.08,.34,z-.08)}
  poseSpots(n);nL=n;qrUrl=null}

/* ---------- la gravure du disque ---------- */
let rot=0,rotV=0,derT=now();const NAp=TAU/NA;
function efface(){for(let i=0;i<dise.length;i+=4){dise[i]=dise[i+1]=dise[i+2]=0}disqueT.needsUpdate=true}
function angle(T){return ph==='manche'||ph==='bilan'?temps(T)/16*TAU:T/9.6*TAU}
/* l'aiguille de chaque joueur dessine en continu la vigueur de ses gestes sous son trait de lumière */
function dessineSillons(T,da){if(ph!=='manche')return;const m=moment(temps(T));if(m.e!=='joue')return;jeu.forEach((p,i)=>{const sp=spots[i];if(!sp)return;const a1=(((sp.an-rot)%TAU)+TAU)%TAU,n=Math.min(60,Math.ceil(da/NAp)+1),k0=Math.floor(a1/NAp);
    for(let q=0;q<=n;q++){const k=((k0+q)%NA+NA)%NA,o=(i*NA+k)*4;if(q>n-1&&dise[o+1]>0)continue;dise[o]=clamp(p.av*(.8+.2*Math.random())*255,0,255);if(q<2)dise[o+1]=dise[o+2]=0}});disqueT.needsUpdate=true}
function grave(p,b,q){const i=jeu.indexOf(p),sp=spots[i];if(!sp)return;const an=(((sp.an-b/16*TAU)%TAU)+TAU)%TAU,c=an/NAp,w=q==='3'?7:q==='2'?9:6,v=q==='3'?255:q==='2'?150:70;
  for(let d=-22;d<=22;d++){const k=((Math.round(c)+d)%NA+NA)%NA,o=(i*NA+k)*4,g=Math.exp(-d*d/(w*w))*v;dise[o+1]=Math.max(dise[o+1],g);dise[o+2]=q==='3'?255:Math.max(dise[o+2],60)}disqueT.needsUpdate=true}
function impulsion(p,q){p.imp=now();p.iq=q}

/* ---------- textes : le grand panneau en haut, un rappel retourné en bas (au sol seulement) ---------- */
const hud=$('hud'),c=hud.getContext('2d');
function taille(){R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout(nL<0?1:nL)}addEventListener('resize',taille);
const v3=new THREE.Vector3(),ecr=(x,y,z)=>{v3.set(x,y,z).project(cam);return[(v3.x+1)/2*hud.width,(1-v3.y)/2*hud.height]};
const OR='#ffd23a',NUIT='rgba(20,15,32,.93)',ROSE='#ff4f8b';
function ecrit(s,x,y,z,col,max,f=FT,poids=400){c.font=`${poids} ${z}px ${f}`;if(max){const w=c.measureText(s).width;if(w>max){z*=max/w;c.font=`${poids} ${z}px ${f}`}}c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)}
function boite(x,y,w,h,r,fond,bord){c.fillStyle=fond;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill();if(bord){c.strokeStyle=bord;c.lineWidth=Math.max(2,Math.min(hud.width,hud.height)*.005);c.stroke()}}
function pastille(s,x,y,z,col,fond,max){c.font=`700 ${z}px ${FN}`;const w=Math.min(max||1e9,c.measureText(s).width)+z*1.1;boite(x,y,w,z*1.65,z*.83,fond||NUIT);ecrit(s,x,y+z*.05,z,col||'#fff',w-z*.9,FN,700);return w}
/* k : progression facultative (0 à 1), dessinée comme une barre au bas du panneau */
function annonce(titre,sous,rappel,o={}){const W=hud.width,L=hud.height,s=Math.min(W,L),w=Math.min(W*.94,s*1.6),lg=sous?[].concat(sous).filter(Boolean):[],h=s*(.11+lg.length*.045),y=h/2+s*.016,fond=o.fond||NUIT,bord=o.bord||ROSE,ct=o.titre||OR,cs=o.sous||'#fff';
  boite(W/2,y,w,h,s*.034,fond,bord);ecrit(titre,W/2,y-h/2+s*.058,s*.07,ct,w*.93);lg.forEach((l,i)=>ecrit(l,W/2,y-h/2+s*.126+i*s*.045,s*.034,cs,w*.93,FN,700));
  if(o.k!==undefined){const bw=w*.9;boite(W/2,y+h/2,bw,s*.014,s*.007,'#0c0914');c.fillStyle=bord;c.beginPath();c.roundRect(W/2-bw/2,y+h/2-s*.007,Math.max(s*.014,bw*clamp(o.k,0,1)),s*.014,s*.007);c.fill()}
  if(MUR)return; // au mur, tout le monde lit le panneau du haut : pas de rappel retourné
  const w2=Math.min(W*.8,s*1.25),h2=s*.09;c.save();c.translate(W/2,L-h2/2-s*.016);c.rotate(Math.PI);boite(0,0,w2,h2,s*.03,fond,bord);ecrit(rappel||titre,0,s*.004,s*.05,ct,w2*.92);c.restore()}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=4;qrCv=toile((n+2*m)*k,(n+2*m)*k,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k)});return qrCv}
function salle(T){const W=hud.width,L=hud.height,s=Math.min(W,L),q=qr(),qs=s*.235,w=qs*1.62,h=qs*1.44,n=humains().length,t=departA?Math.ceil(departA-T):0,
    l2=relaisOk<0?'Connexion au relais…':!MUSIQUE.ac&&T%8<4?'Clique sur « Plein écran et son »':n===0?'Le DJ fou · code '+code:plein?'Partie pleine : douze danseurs !':'Départ dans '+t+' s · '+n+' joueur'+(n>1?'s':'');
  for(const r of MUR?[0]:[0,1]){c.save();c.translate(W/2,r?L-h/2-s*.016:h/2+s*.016);if(r)c.rotate(Math.PI);boite(0,0,w,h,s*.03,NUIT,ROSE);c.imageSmoothingEnabled=false;c.drawImage(q,-qs/2,-h/2+qs*.06,qs,qs);c.imageSmoothingEnabled=true;
    ecrit('Scanne pour recevoir tes ordres',0,h/2-qs*.255,qs*.125,OR,w*.92);ecrit(l2,0,h/2-qs*.1,qs*.085,'#fff',w*.92,FN,700);c.restore()}}
const rg=r=>r===1?'1er':r+'e',JUG={3:['Parfait !','#221503','rgba(255,210,58,.97)'],2:['Bien !','#fff',NUIT],1:['Presque','#cfc8e0',NUIT],x:['Trop tôt !','#fff','rgba(196,40,46,.95)']};
/* sur chaque touche : l'ordre reste secret (?) jusqu'au bilan ; à l'extérieur, le prénom et les points */
function touches(T,L,mo){const s=Math.min(hud.width,hud.height),z=s*.024,px=hud.height/Lw;
  L.forEach((p,i)=>{const sp=spots[i];if(!sp)return;const col=COULEURS[p.c][1],k=new THREE.Color(col),clair=k.r*.3+k.g*.59+k.b*.11>.5;c.save();const[x,y]=ecr(sp.x,.2,sp.z);c.translate(x,y);c.rotate(MUR?0:sp.cote<0?Math.PI/2:-Math.PI/2);const t=sp.c*px,enc=clair?'#1a1208':'#fff';
    if(ph==='bilan'&&!M().essai){const m=1+.12*Math.max(0,1-(T-t0)*2.5),D=p.ordres,e=D.map(o=>ordre(o)[0]);c.scale(m,m);ecrit(e.join(''),0,-t*.14,t*(e.length>1?.3:.42),enc,t*.84);ecrit(Math.round(p.pct*100)+' %',0,t*.25,t*.27,enc,t*.8)}
    else if(ph==='fin'){ecrit(rg(p.rang),0,-t*.1,t*.4,enc,t*.8);ecrit(p.score+' pts',0,t*.24,t*.2,enc,t*.8)}
    else if(ph==='manche'){if(mo.e==='lit'||mo.e==='pause'){ecrit(M().essai?'🎧':'?',0,t*.02,t*.56,enc,t*.8)}}
    c.restore();
    const[x2,y2]=ecr(sp.cote*(Ww/2-(MUR?(.62+DM)/2:.3)),0,sp.z);c.save();c.translate(x2,y2);c.rotate(MUR?0:sp.cote<0?Math.PI/2:-Math.PI/2);const g=G.gagnant===p&&(ph==='bilan'||ph==='fin'),txt=(g?'👑 ':'')+p.n+((MUR||sp.esp>1.25)&&((ph==='manche'&&G.mi>1)||(ph==='bilan'&&!M().essai))?' · '+p.score:''),
      w=pastille(txt,z*.45,0,z,g?'#221503':'#fff',g?'rgba(255,210,58,.97)':NUIT,MUR?(.62+DM-.25)*px-z*1.7:Math.min(s*.24,sp.esp*px*.92-z*1.6));c.fillStyle=col;c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=z*.12;c.beginPath();c.arc(z*.05-w/2,0,z*.44,0,TAU);c.fill();c.stroke();
    if(!p.bot&&ph==='attente'){c.fillStyle=p.direct?'#4be06a':'#ff9a2a';c.beginPath();c.arc(w/2+z*.75,0,z*.22,0,TAU);c.fill()}c.restore();
    if(p.fl&&T-p.fl.t<.6&&ph==='manche'){const a=(T-p.fl.t)/.6,V=JUG[p.fl.b];const[x3,y3]=ecr(MUR||sp.esp<1.7?sp.x:sp.x-sp.cote*(sp.c*.5+.42+.25*a),.3,sp.z);c.save();c.globalAlpha=clamp((1-a)*3,0,1);c.translate(x3,y3-(MUR?a*s*.02:0));c.rotate(MUR?0:sp.cote<0?Math.PI/2:-Math.PI/2);const e=1+.35*Math.max(0,1-a*5);c.scale(e,e);pastille(V[0],0,0,z*1.12,V[1],V[2],MUR?s*.3:Math.min(s*.3,sp.esp*px*.94));c.restore()}});c.globalAlpha=1}
/* les quatre derniers temps avant de jouer, en grand sur l'étiquette du disque */
function decompte(m){const W=hud.width,L=hud.height,s=Math.min(W,L);if(m.r>4||m.r<=0)return;const n=Math.ceil(m.r),f=1-(m.r-Math.floor(m.r)),r=s*.115*(1.14-.14*Math.min(1,f*4));c.fillStyle='rgba(20,15,32,.9)';c.beginPath();c.arc(W/2,L/2,r,0,TAU);c.fill();c.strokeStyle=ROSE;c.lineWidth=s*.011;c.beginPath();c.arc(W/2,L/2,r,-Math.PI/2,-Math.PI/2+TAU*(1-f));c.stroke();ecrit(String(n),W/2,L/2+s*.006,r*1.25,'#fff',r*1.6)}
let conf=[];function confettis(){const s=Math.min(hud.width,hud.height);conf=[...Array(130)].map((_,i)=>({x:Math.random()*hud.width,y:Math.random()*hud.height,v:s*rnd(.05,.16),r:Math.random()*6,w:rnd(.7,1.4),c:COULEURS[i%9][1]}))}

/* ---------- boucle ---------- */
const PALETTES=[[0xff4f8b,0xffb02a,0x36c8ff],[0xff5a2a,0xffd23a,0xff3a9a],[0x9a5aff,0x2ee0c0,0xff4fa0],[0xff3a3a,0xffc02a,0x3ad86a],[0x3a7bff,0xff3aa0,0x5affea],[0xff2a6a,0x8a4aff,0x2ac8ff]].map(p=>p.map(lin));
let bouche=0,onde={r:0,w:0};
function lumieres(T,dt,bat,mo){const P=PALETTES[(ph==='manche'||ph==='bilan'?G.mi:0)%PALETTES.length],joue=ph==='manche'&&mo.e==='joue',calme=ph==='manche'&&mo.e==='lit',k=joue?1:calme?.55:.75;
  for(let i=0;i<6;i++){const a=T*(.22+.05*i)*(i%2?-1:1)+i*1.05,rx=Ww*.42,rz=3.7;LUX.uP.value[i].set(Math.cos(a)*rx,Math.sin(a*1.3+i)*rz,2.3+.5*Math.sin(T*.7+i));const q=P[i%3],v=k*(.55+.75*bat*((Math.floor(temps(T))+i)%2?1:.35));LUX.uC.value[i].set(q.r*v,q.g*v,q.b*v)}
  LUX.uT.value=T;LUX.uBat.value=bat;
  const g=(ph==='bilan'||ph==='fin')&&G.gagnant,i=g?jeu.indexOf(g):-1,sp=spots[i];if(g&&sp){const kc=teinteLin(g.c);onde.r+=dt*(3+onde.r*1.1);onde.w+=(1-onde.w)*Math.min(1,dt*6);LUX.uOnde.value.set(sp.x,sp.z,Math.min(onde.r,40),onde.w);LUX.uOc.value.set(kc.r,kc.g,kc.b)}else{onde.r=0;onde.w=0;LUX.uOnde.value.w=0;LUX.uOc.value.set(0,0,0)}
  const b=ph==='bilan'||ph==='fin'?(g?1:.3):ph==='attente'?.45:joue?.16:.3;LUX.uBoule.value+=(b-LUX.uBoule.value)*Math.min(1,dt*2.5)}
let nImg=0;
/* ordinateur modeste : si l'image saccade, on calcule la platine un peu moins finement (les textes restent nets) */
let fin3D=1,lent=0;function allege(d){if(d>.5)return;lent=d>.03?lent+1:Math.max(0,lent-2);if(lent>50&&fin3D>.5){lent=0;fin3D=Math.max(.5,fin3D-.17);R.setPixelRatio(fin3D)}}
function boucle(){const T=now(),dt=clamp(T-derT,0,.1);if(!window.__banc)allege(T-derT);derT=T;tick(dt);musique(T);nImg++;
  const L=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu;if(Math.max(1,L.length)!==nL)layout(Math.max(1,L.length));
  const grille=ph==='manche'||ph==='bilan',k=grille?temps(T):T/.6,bat=k<0?0:Math.pow(1-(k%1),2.2),mo=ph==='manche'?moment(k):{e:'',r:9},vise=angle(T);
  /* le disque tourne d'un tour en seize temps ; pendant un changement, le DJ le scratche d'avant en arrière */
  let r=vise;if(mo.e==='pause'){const q=PAUSE-mo.r;if(q<3)r+=Math.sin(q*Math.PI*2)*.32*Math.sin(q/3*Math.PI)}
  const av=rot;rot=r;const da=((rot-av)%TAU+TAU)%TAU;
  if(ph==='manche'&&mo.e==='lit'&&mo.r<G.L-1)for(let i=0;i<dise.length;i++)if(i%4!==3&&dise[i])dise[i]=dise[i]*.93|0,disqueT.needsUpdate=true;
  if(da<1)dessineSillons(T,da);
  vinylM.uniforms.uRot.value=rot;pivot.rotation.y=-rot;points.rotation.y=-rot;couronne.rotation.y=-rot;pointM.color.setScalar(.35+.65*bat);
  const o=bat>.45?1:0;if(o!==bouche){bouche=o;etiqM.map=etiq[o]}const e=1+.025*bat;etiqMesh.scale.set(Rd*.3*e,1,Rd*.3*e);
  /* le bras avance vers le centre au fil de la manche */
  const av2=ph==='manche'?clamp((k-G.L)/(G.fin-G.L),0,1):ph==='bilan'?1:0,leve=mo.e==='pause'||ph==='attente'||ph==='intro'||ph==='bilan'||ph==='fin';brasA+=((leve?0:1)-brasA)*Math.min(1,dt*4);const ab=mix(-.42,-.62-.16*av2,brasA);bras.rotation.set(0,ab,0);bras.position.y=.12*(1-brasA);
  {const x=-3.86*Rd/3.85,z=.42,ca=Math.cos(ab),sa=Math.sin(ab);lueurAig.position.set(bras.position.x+x*ca+z*sa,.7,bras.position.z-x*sa+z*ca);lueurAig.scale.setScalar(.7+.5*bat);lueurAig.material.opacity=.55*brasA}
  lumieres(T,dt,bat,mo);vinylM.uniforms.uN.value=Math.max(3,L.length);
  L.forEach((p,i)=>{const sp=spots[i];if(!sp)return;const q=teinteLin(p.c);PI[i].set(q.r,q.g,q.b);const im=p.imp?T-p.imp:9,fo=p.iq==='3'?1:p.iq==='2'?.65:.35,fl=Math.exp(-im*7)*fo,rouge=p.iq==='x'&&im<.35,g=G.gagnant===p&&(ph==='bilan'||ph==='fin')?1:0;
    sp.mat.color.copy(q).multiplyScalar(.42);sp.mat.emissive.copy(q);if(rouge)sp.mat.emissive.setRGB(1,.02,.02);sp.mat.emissiveIntensity=.12+.5*p.av+1.2*fl+.7*g*(.6+.4*bat)+(ph==='attente'?.25*bat:0);
    sp.halo.material.color.copy(rouge?sp.mat.emissive:q);sp.halo.material.opacity=clamp(.22+.6*p.av+.9*fl+.6*g,0,1);const h=1+.35*fl+.12*p.av;sp.halo.scale.set(h,1,h);
    const u=sp.f.material.uniforms;u.uC.value.set(q.r,q.g,q.b);u.uA.value=p.av*.9+.5*g+.15;u.uI.value=p.imp&&im<.5&&!rouge?fo:0;u.uK.value=clamp(im/.22,0,1.2);
    /* du bord du disque jusqu'au sillon */
    const n=Math.max(3,L.length),rs=(.375+(i+.5)/n*.593)*Rd,l=Rd-rs+.25,rm=(Rd+rs)/2;sp.gr.scale.set(l*1.25,1,1.6+3*fl);sp.gr.position.x=Math.cos(sp.an)*rm;sp.gr.position.z=Math.sin(sp.an)*rm;sp.gr.material.color.copy(q);sp.gr.material.opacity=ph==='manche'&&mo.e==='joue'?clamp(.25+.6*p.av+1.2*fl,0,1):0});
  R.render(sc,cam);textes(T,L,k,mo);requestAnimationFrame(boucle)}
let brasA=0;
function textes(T,L,k,mo){const W=hud.width,Lh=hud.height,s=Math.min(W,Lh);c.clearRect(0,0,W,Lh);touches(T,L,mo);
  if(ph==='attente')salle(T);
  else if(ph==='intro')annonce('🎧  Le DJ fou vous donne des ordres',['Chaque téléphone reçoit un ordre secret. On l’exécute pile sur les temps.','Gardez bien le téléphone en main : c’est lui qui sent vos gestes.'],'Un ordre secret, à faire en rythme',{k:(T-t0)/INTRO});
  else if(ph==='manche'){const m=M(),tt=m.essai?'🎧  '+m.nom:m.nom,num=m.essai?'':'Manche '+G.mi+' sur '+(MANCHES.length-1)+(m.x2?' · points doublés':'');
    if(mo.e==='lit'){annonce(tt,[m.txt,num],m.essai?'Un coup sec à chaque temps':'Lis ton ordre secret',{k:k/G.L});decompte(mo)}
    else if(mo.e==='joue')annonce(m.essai?'Un coup sec à chaque temps !':m.meme?ordre(L[0].ordres[mo.i])[0]+'  '+ordre(L[0].ordres[mo.i])[1]:mo.i?'Nouvel ordre : on reste en rythme !':'Exécutez votre ordre, en rythme !',m.essai?'Le DJ règle chaque téléphone sur la musique.':m.meme?ordre(L[0].ordres[mo.i])[2]:m.duo?'Cherche des yeux qui fait comme toi…':'Chaque geste juste grave un éclat dans ton sillon.',m.essai?'Un coup à chaque temps':'En rythme !',{k:1-mo.r/mo.n});
    else if(mo.e==='pause'){annonce('💥  Le DJ change d’avis !','Regarde vite ton téléphone : ton ordre change.','Nouvel ordre sur ton téléphone',{fond:'rgba(255,79,139,.96)',bord:'#fff',titre:'#fff',k:1-mo.r/PAUSE});decompte(mo)}
    else annonce('Et… stop !','Le DJ écoute le disque.','Stop !')}
  else if(ph==='bilan'){const m=M(),g=G.gagnant;if(m.essai)annonce('Tout le monde est calé !','Maintenant, les ordres seront secrets. Ne montre ton téléphone à personne.','Les téléphones sont réglés');
    else if(!g)annonce('Le disque est resté vide !','Personne n’a tenu le rythme. Le DJ boude.','Personne en rythme');
    else{const col=COULEURS[g.c][1],o=ordre(g.ordres[g.ordres.length-1]),du=m.duo&&g.duo.length>1;annonce('✨  '+(du?g.duo.map(p=>p.n).join(' et ')+' font':g.n+' fait')+' briller la piste !',[g.ordres.length>1?(g.ordres.length===2?'Deux':'Trois')+' ordres, '+Math.round(g.pct*100)+' % de précision : '+g.ordres.map(q=>ordre(q)[0]).join('  '):Math.round(g.pct*100)+' % de précision avec « '+o[1]+' »  '+o[0],'Les ordres de chacun sont dévoilés sur les touches.'],(du?g.duo.map(p=>p.n).join(' et '):g.n)+' : '+Math.round(g.pct*100)+' %',{bord:col})}}
  else if(ph==='fin'){const o=[...jeu].sort((x,y)=>x.rang-y.rang),g=o[0],r=Math.max(0,Math.ceil(FIN-(T-t0)));
    for(const q of conf){q.y+=q.v/60;q.r+=.05;c.save();c.translate(q.x+Math.sin(q.r)*s*.02,q.y%(Lh+30));c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-s*.006*q.w,-s*.011*q.w,s*.012*q.w,s*.022*q.w);c.restore()}
    annonce('🏆  '+g.n+', DJ de la soirée !',[o.slice(1,4).map(p=>rg(p.rang)+' '+p.n+' '+p.score).join('   ·   '),G.dernier?'Gage : '+G.dernier.n+' '+G.gage+'.':'','Nouvelle partie dans '+r+' s'],'🏆 '+g.n+' gagne',{bord:COULEURS[g.c][1]})}}

/* ---------- démarrage et boutons ---------- */
taille();relais();requestAnimationFrame(boucle);
try{Promise.all([document.fonts.load('400 20px Lilita'),document.fonts.load('700 20px Nunito')]).then(()=>{etiq=[etiquette(false),etiquette(true)];etiqM.map=etiq[bouche]})}catch(e){}
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{MUSIQUE.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('dj_code',code);for(const id of[...J.keys()])retire(id);jeu=[];departA=0;phase('attente');relais()};
GEOGAME.salon({ph:()=>ph,n:()=>humains().length,passe:'intro bilan fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,G,recoit,juge,moment,temps,partie,manche,bilan,phase,layout,get jeu(){return jeu},get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get nImg(){return nImg},avance(s){t0-=s;G.b0-=s;if(departA)departA-=s}};
}
