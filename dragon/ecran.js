/* Ne réveillez pas le dragon : l'écran projeté au sol, ou au mur et sur une télé, voir MUR (grotte au trésor vue de dessus).
   Chaque invité scanne le QR code : sa main gantée part de son coffre, au bord de l'image. On la guide en penchant doucement son téléphone,
   on attrape l'or du dragon endormi et on le rapporte au coffre. Un geste brusque fait grogner le dragon ; quand il ouvre l'œil,
   tout le monde se fige, sinon jet de flammes et la main repart à vide. Tout tourne seul, sans personne à l'ordinateur. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur),$=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),FONT='system-ui,"Segoe UI",Roboto,sans-serif';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('dr_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('dr_code',code)}
const NMAX=12,BOTS=['Tonton','Mamie','Le clown'],DUREE=150,RP=2.15,VMAX=1.35;

/* ---------- joueurs et déroulé ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,jeu=[],plein=false,relaisOk=-1;
const DR={etat:'dort',t:0,dw:1,A:0,prochain:20,cibles:[],feu:null,vus:new Set()};
function now(){return performance.now()/1000}
function retire(id){const p=J.get(id);if(p&&p.v)detruit(p.v);J.delete(id)}
function humains(){return[...J.values()].filter(p=>!p.bot)}
function couleurLibre(c,id){const prises=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function nettoieNom(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Voleur'}
function nouveau(id,n,c,bot){return{id,n,c,E:0,h:[],rate:0,vu:now(),arr:now(),bot,tx:0,ty:0,hx:0,hz:0,vx:0,vz:0,sp:0,porte:null,score:0,stun:0,saisie:0,rang:0,part:false,bruit:0}}
function recoit(t,m){if(!m||typeof m.id!=='string'||m.id.length>12)return;let p=J.get(m.id);const T=now();
  if(!p){if(humains().length>=NMAX){plein=true;return}p=nouveau(m.id,nettoieNom(m.n),couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),false);J.set(m.id,p);tinte();if(ph==='attente'&&departA&&departA-T<8)departA=T+8}
  p.vu=T;if(typeof m.n==='string')p.n=nettoieNom(m.n);if(m.c!==p.cDem&&!p.part){p.cDem=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}
  if(isFinite(+m.tx)&&isFinite(+m.ty)){p.tx=clamp(+m.tx,-1,1);p.ty=clamp(+m.ty,-1,1)}
  const e=+m.e;if(isFinite(e)){if(e<p.E-1)p.h=[];p.E=e;p.h.push([T,e]);while(p.h.length>2&&p.h[0][0]<T-.7)p.h.shift()}}
function majRythme(p,dt){if(p.bot)return;const h=p.h,r=h.length>1&&h[h.length-1][0]>now()-.9?(h[h.length-1][1]-h[0][1])/Math.max(.25,h[h.length-1][0]-h[0][0]):0;p.rate+=(r-p.rate)*Math.min(1,dt*5)}

function phase(n){ph=n;t0=now();if(n==='intro')prepare();if(n==='jeu'){DR.etat='dort';DR.A=0;DR.prochain=rnd(13,18)}if(n==='final'){rugit();DR.etat='final';DR.t=t0}if(n==='fin'){classe();fanfare();pluieOr()}diffuse(true)}
function partie(){for(const[id,p]of J)if(p.bot)retire(id);const H=humains().sort((a,b)=>a.arr-b.arr).slice(0,NMAX);
  let k=0;while(H.length<3){const p=nouveau('bot'+k,BOTS[k],couleurLibre(0,'bot'+k),true);p.arr=now()+k;p.prudent=rnd(.6,.95);J.set(p.id,p);H.push(p);k++}
  for(const p of J.values()){p.part=H.includes(p)}jeu=H;phase('intro')}
function prepare(){for(const p of jeu){p.score=0;p.porte=null;p.stun=0;p.saisie=0;p.rang=0;p.vx=p.vz=0;p.home=true}tresors();DR.etat='dort';DR.A=0;DR.cibles=[];DR.feu=null}
function classe(){[...jeu].sort((a,b)=>b.score-a.score).forEach((p,i)=>p.rang=i+1)}
function base(p){const s=p.v&&p.v.spot;return s?{x:s.P.x+s.d.x*.32,z:s.P.z+s.d.z*.32}:{x:0,z:4}}
function brule(p){p.stun=2.6;if(p.porte){chute(p);p.porte=null}flotte(p,'Brûlé ! Retour au coffre','#fff','rgba(200,60,20,.92)',2);aie()}
function chute(p){const it=p.porte;if(it.obj){it.obj.pris=false;it.obj.m.visible=true}for(let k=0;k<6;k++)etincelle(p.hx,.4,p.hz,rnd(-1,1),rnd(1,2),rnd(-1,1),.6)}
function tick(dt){const T=now();
  for(const p of J.values())majRythme(p,dt);
  if(ph==='attente'){for(const[id,p]of J)if(!p.bot&&T-p.vu>9)retire(id);const n=humains().length;plein=n>=NMAX;
    if(n===0)departA=0;else{if(!departA)departA=T+(n>=2?20:30);if(n>=2&&departA-T>20)departA=T+20}if(departA&&T>=departA&&n>0)partie()}
  else if(ph==='intro'){const k=Math.ceil(5-(T-t0));if(k!==tick.k){tick.k=k;if(k>0&&k<4)bip(k)}if(T-t0>=5)phase('jeu')}
  else if(ph==='jeu'){const a=T-t0;let somme=0;
    for(const p of jeu){mains(p,dt,T);somme+=p.bruit}
    DR.A=Math.max(0,DR.A+somme*.2*dt-.045*dt);dragon(T,dt,a);
    if(a>=DUREE)phase('final')}
  else if(ph==='final'){for(const p of jeu){const b=base(p);p.hx+=(b.x-p.hx)*Math.min(1,dt*3);p.hz+=(b.z-p.hz)*Math.min(1,dt*3);p.porte=null}if(T-t0>4.5)phase('fin')}
  else if(ph==='fin'){if(T-t0>12){departA=humains().length?T+8:0;phase('attente')}}
  diffuse(false)}
/* une main : vitesse donnée par l'inclinaison du téléphone, dans le repère du joueur (devant = vers le trésor) */
function mains(p,dt,T){const s=p.v&&p.v.spot;if(!s)return;const b=base(p);
  if(p.bot)ia(p,T);
  let vx=0,vz=0;if(p.stun>0){p.stun-=dt;p.hx+=(b.x-p.hx)*Math.min(1,dt*4);p.hz+=(b.z-p.hz)*Math.min(1,dt*4);p.vx=p.vz=0;p.sp=0;p.bruit=0;return}
  if(p.bot){vx=p.bvx;vz=p.bvz}else{const ax=MUR?0:s.d.x,az=MUR?-1:s.d.z,rx=-az,rz=ax,k=VMAX*(p.porte&&p.porte.val>1?.75:1);vx=(p.tx*rx+p.ty*ax)*k;vz=(p.tx*rz+p.ty*az)*k} // au mur, tout le monde regarde l'écran : « en avant » fait monter la main
  p.vx+=(vx-p.vx)*Math.min(1,dt*6);p.vz+=(vz-p.vz)*Math.min(1,dt*6);p.hx=clamp(p.hx+p.vx*dt,-Ww/2+.2,Ww/2-.2);p.hz=clamp(p.hz+p.vz*dt,-Lw/2+.2,Lw/2-.2);p.sp=Math.hypot(p.vx,p.vz);
  const tete=D.teteXZ(),pres=Math.hypot(p.hx-tete.x,p.hz-tete.z)<.65,dessus=D.surCorps(p.hx,p.hz);
  p.bruit=clamp((p.rate-1.2)/6,0,1.5)+Math.max(0,p.sp-.85)*.9+(pres?.6:0)+(dessus&&p.sp>.1?.15:0);
  if(!p.porte){const r=Math.hypot(p.hx,p.hz);if(r<RP&&p.sp<.38&&!dessus){p.saisie+=dt;if(p.saisie>.45){p.saisie=0;prend(p)}}else p.saisie=Math.max(0,p.saisie-dt*2)}
  else if(Math.hypot(p.hx-b.x,p.hz-b.z)<.55){p.score+=p.porte.val;depose(p);p.porte=null}}
function prend(p){let best=null,bd=.32;for(const o of objets)if(!o.pris){const d=Math.hypot(o.x-p.hx,o.z-p.hz);if(d<bd){bd=d;best=o}}
  if(best){best.pris=true;best.m.visible=false;p.porte={val:best.val,type:best.type,obj:best};if(best.type==='couronne')DR.A+=.45;flotte(p,best.type==='couronne'?'La couronne ! +10':'Un rubis ! +3','#1a1208','rgba(255,210,60,.95)',1.4)}
  else p.porte={val:1,type:'piece'};ting(p.porte.val)}
function ia(p,T){if(!p.but||Math.random()<.003){for(let k=0;k<30;k++){const a=Math.random()*TAU,r=rnd(.4,RP*.9);p.but={x:Math.cos(a)*r,z:Math.sin(a)*r};if(!D.surCorps(p.but.x,p.but.z))break}}
  const g=p.porte?base(p):p.but,dx=g.x-p.hx,dz=g.z-p.hz,d=Math.hypot(dx,dz)||1;let k=d<.2?0:.62;
  if(DR.etat==='grogne'||DR.etat==='eveil'){if(p.figeE!==DR.t){p.figeE=DR.t;p.fige=Math.random()<p.prudent}if(p.fige)k=0}
  if(!p.porte&&d<.25){k=0}p.bvx=dx/d*k;p.bvz=dz/d*k;p.rate=k?1:0}
/* le dragon : dort, grogne (on se fige), ouvre l'œil (qui bouge se fait souffler dessus), se rendort */
function dragon(T,dt,a){const E=DR.etat;
  if(E==='dort'){if(DR.A>=1){DR.etat='grogne';DR.t=T;DR.dw=.75;grogne()}else if(a>DR.prochain&&a<DUREE-6){DR.etat='grogne';DR.t=T;DR.dw=1.5;grogne()}}
  else if(E==='grogne'){if(T-DR.t>DR.dw){DR.etat='eveil';DR.t=T;DR.vus=new Set();DR.cibles=[];oeilSon()}}
  else if(E==='eveil'){const e=T-DR.t;
    if(e>.8&&e<3)for(const p of jeu)if(p.stun<=0&&!DR.vus.has(p)&&(p.sp>.14||p.rate>2.2)){DR.vus.add(p);DR.cibles.push(p);flotte(p,'Il t’a vu !','#fff','rgba(200,30,26,.92)',1.2)}
    if(!DR.feu&&DR.cibles.length){DR.feu={p:DR.cibles.shift(),t:T,ok:false};souffleFeu()}
    if(DR.feu){const f=DR.feu;if(!f.ok&&T-f.t>.5){f.ok=true;brule(f.p);brulure(f.p.hx,f.p.hz)}if(T-f.t>1.05)DR.feu=null}
    if(e>3.2&&!DR.feu&&!DR.cibles.length){DR.etat='dort';DR.A=.3;DR.prochain=a+rnd(13,21)}}}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<.2)return;derDiff=T;
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu,
    t=ph==='attente'?(departA?departA-T:0):ph==='intro'?5-(T-t0):ph==='jeu'?DUREE-(T-t0):ph==='final'?0:12-(T-t0),
    m={ph,t:+t.toFixed(1),n:humains().length,plein,dr:DR.etat,A:+Math.min(1,DR.A).toFixed(2),j:list.map(p=>[p.id,p.n,p.c,p.score,p.porte?p.porte.val:0,p.stun>0?1:0,p.rang,+p.saisie.toFixed(2)])};
  const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+'/e',s,{qos:0})}

/* ---------- relais : l'écran écoute sur tous les relais à la fois ---------- */
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,(e)=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}
relais();

/* ---------- sons (après un clic sur « Plein écran et son ») ---------- */
let ac=null,sortie=null,bruitB=null,amb=null;
function audio(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.65;sortie.connect(k).connect(ac.destination);
  bruitB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  /* nappe grave de la grotte */
  const f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=180;g.gain.value=.05;for(const fr of[55,55.4,82.6]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=fr;o.connect(f);o.start()}f.connect(g).connect(sortie);amb={g}}catch(e){ac=null}}
function ton(type,f,t,d,v,f2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(sortie);o.start(t);o.stop(t+d+.02)}
function souffle(t,d,v,f0,f1,type,att){if(!ac)return;const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruitB;b.loop=true;f.type=type||'bandpass';f.Q.value=1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(att||Math.min(.02,d*.2)));g.gain.exponentialRampToValueAtTime(.0005,t+d);b.connect(f).connect(g).connect(sortie);b.start(t,Math.random()*.5);b.stop(t+d+.05)}
function grondement(t,d,v,f0){if(!ac)return;const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f0*1.25,t+d*.4);o.frequency.linearRampToValueAtTime(f0*.9,t+d);
  l.frequency.value=11;lg.gain.value=v*.6;l.connect(lg).connect(g.gain);f.type='lowpass';f.frequency.value=420;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.12);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(f).connect(g).connect(sortie);o.start(t);l.start(t);o.stop(t+d+.05);l.stop(t+d+.05)}
function tinte(){if(!ac)return;const t=ac.currentTime;ton('sine',2637,t,.18,.06);ton('sine',3520,t+.06,.2,.04)}
function bip(k){if(!ac)return;ton('triangle',k>1?440:660,ac.currentTime,.22,.1)}
function ting(v){if(!ac)return;const t=ac.currentTime;ton('sine',2637,t,.12,.05);ton('sine',3951,t+.03,.1,.03);if(v>1){ton('triangle',1319,t+.08,.4,.06);ton('triangle',1976,t+.16,.5,.05)}}
function depose(p){if(!ac)return;const t=ac.currentTime;for(let i=0;i<4;i++){ton('sine',2200+Math.random()*1600,t+i*.06,.1,.05);ton('sine',3000+Math.random()*1600,t+i*.06+.02,.08,.025)}}
function grogne(){if(!ac)return;const t=ac.currentTime;grondement(t,1.3,.3,58);souffle(t,1.2,.05,300,150,'lowpass',.3)}
function oeilSon(){if(!ac)return;const t=ac.currentTime;souffle(t,.6,.35,180,60,'lowpass');[147,208,311,415].forEach(f=>ton('triangle',f,t,1.2,.06));ton('sine',55,t,1,.25,40)}
function souffleFeu(){if(!ac)return;const t=ac.currentTime;souffle(t,1.1,.4,400,1500,'bandpass',.1);souffle(t,1,.2,120,80,'lowpass',.05);grondement(t,1,.18,70);for(let i=0;i<10;i++)souffle(t+Math.random()*.9,.03,.12,4000,3000,'highpass')}
function aie(){if(!ac)return;const t=ac.currentTime+.5;souffle(t,.5,.12,5000,3000,'highpass');ton('sine',700,t,.4,.07,260)}
function rugit(){if(!ac)return;const t=ac.currentTime;grondement(t,2.4,.45,52);grondement(t+.1,2.2,.25,78);souffle(t,2.2,.3,300,1200,'bandpass',.2)}
function fanfare(){if(!ac)return;const t=ac.currentTime;[[523,0],[659,.15],[784,.3],[1047,.45],[784,.7],[1047,.85]].forEach(([f,d])=>{ton('triangle',f,t+d,.35,.12);ton('square',f/2,t+d,.2,.03)})}
/* ronflement et petite musique à pas de loup (pizzicati en ré mineur, originale) */
let mPas=-1,rPas=-1;const MEL=[62,-1,65,-1,69,-1,65,-1,62,-1,61,-1,62,-1,-1,-1,62,-1,65,-1,70,-1,69,-1,67,-1,65,-1,64,-1,-1,-1],BAS=[38,45,38,45,34,41,33,40];
function musique(T){if(!ac)return;amb.g.gain.setTargetAtTime(ph==='attente'?.025:.05,ac.currentTime,.5);
  const r=Math.floor(T/4.2);if(r!==rPas&&(ph==='jeu'||ph==='intro'||ph==='attente')&&DR.etat==='dort'){rPas=r;const t=ac.currentTime;souffle(t,1.7,.05,250,520,'bandpass',1.2);souffle(t+1.9,2,.07,160,90,'lowpass',.3);grondement(t+1.9,1.8,.03,48)}
  if(ph!=='jeu'||DR.etat!=='dort'){if(ph==='jeu'&&(DR.etat==='grogne'||DR.etat==='eveil')){const c=Math.floor(T/.75);if(c!==mPas){mPas=c;const t=ac.currentTime;ton('sine',62,t,.18,.3,45);ton('sine',58,t+.2,.16,.22,42)}}return}
  const st=60/100/2,pos=Math.floor((T-t0)/st);if(pos===mPas)return;mPas=pos;const t=ac.currentTime+.03,mf=m=>440*2**((m-69)/12),n=MEL[pos%32];
  if(n>0){ton('triangle',mf(n),t,.16,.05);ton('sine',mf(n)*2,t,.09,.015)}if(pos%4===0)ton('triangle',mf(BAS[(pos>>3)%8]),t,.25,.09);if(Math.random()<.02)ton('sine',rnd(1400,2200),t,.05,.02,rnd(1800,2600))}

/* ---------- rendu 3D ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.15;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),Lw=10,H=14,cam=new THREE.PerspectiveCamera(40,1,4,60);cam.up.set(0,0,-1);
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),V3=(x,y,z)=>new THREE.Vector3(x,y,z),LUM=V3(-.22,1,-.3).normalize();
sc.add(new THREE.HemisphereLight(lin(0xa8b4c8),lin(0x4a3420),.32));
const cle=new THREE.DirectionalLight(lin(0xfff2dc),2.3);cle.position.copy(LUM).multiplyScalar(30);cle.castShadow=true;cle.shadow.mapSize.set(2048,2048);cle.shadow.bias=-.0004;cle.shadow.normalBias=.02;
Object.assign(cle.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:70});cle.shadow.camera.updateProjectionMatrix();sc.add(cle);
const orL=new THREE.PointLight(lin(0xffb040),1.1,7,1.6);orL.position.set(0,1.3,0);sc.add(orL);
const feuL=new THREE.PointLight(lin(0xff7a20),0,9,1.4);sc.add(feuL);
const tex=(cv,rep,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t},
  toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffffff');g.addColorStop(.18,'#b8a68a');g.addColorStop(.5,'#4a3a2a');g.addColorStop(1,'#20160e');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<10;i++){const r=x.createRadialGradient(i*52+20,128+Math.random()*30,0,i*52+20,128,30);r.addColorStop(0,'rgba(255,170,70,.9)');r.addColorStop(1,'rgba(255,170,70,0)');x.fillStyle=r;x.fillRect(0,0,w,h)}});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
function relief(cv,k){const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data,o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d'),im=x.createImageData(w,h),d=im.data,L=i=>(src[i*4]*.3+src[i*4+1]*.59+src[i*4+2]*.11)/255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=L(j*w+(i+1)%w)-L(j*w+(i-1+w)%w),b=L(((j+1)%h)*w+i)-L(((j-1+h)%h)*w+i),nx=-a*k,ny=-b*k,l=Math.hypot(nx,ny,1),q=(j*w+i)*4;d[q]=(nx/l*.5+.5)*255;d[q+1]=(-ny/l*.5+.5)*255;d[q+2]=(1/l*.5+.5)*255;d[q+3]=255}
  x.putImageData(im,0,0);return o}
/* bruit de valeur raccordable, pour la roche */
const VN=(()=>{const P=new Float32Array(65536).map(()=>Math.random());return(x,y,per)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),g=(a,b)=>P[(((b%per)+per)%per)*256+(((a%per)+per)%per)];
  return mix(mix(g(xi,yi),g(xi+1,yi),u),mix(g(xi,yi+1),g(xi+1,yi+1),u),v)}})();
const fbm=(x,y,per,o=5)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*VN(x*f,y*f,per*f);f*=2;a*=.5}return s};
const roche=toile(512,512,(x,w,h)=>{const im=x.createImageData(w,h),d=im.data,S=8;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=i/w*S,v=j/h*S,n=fbm(u,v,S),m=fbm(u*2.3+7,v*2.3+3,S*2.3|0||18,3),k=(j*w+i)*4,
    c=.6+(n-.5)*.75+(m-.5)*.3,t=fbm(u*.5+11,v*.5+5,S/2,3);d[k]=clamp((96+30*t)*c,0,255);d[k+1]=clamp((84+18*t)*c,0,255);d[k+2]=clamp((72+6*t)*c,0,255);d[k+3]=255}x.putImageData(im,0,0);
  for(let i=0;i<26;i++){let px=Math.random()*w,py=Math.random()*h,a=Math.random()*6;x.strokeStyle=`rgba(20,14,10,${.35+Math.random()*.4})`;x.lineWidth=.8+Math.random()*1.8;x.beginPath();x.moveTo(px,py);for(let s=0;s<14;s++){a+=rnd(-.9,.9);const l=rnd(4,12);px+=Math.cos(a)*l;py+=Math.sin(a)*l;x.lineTo(px,py)}x.stroke()}
  for(let i=0;i<55;i++){const px=Math.random()*w,py=Math.random()*h,r=1.5+Math.random()*4;{const g=38+Math.random()*34;x.fillStyle=`rgba(${g+8},${g+2},${g-6},.85)`};x.beginPath();x.ellipse(px,py,r*1.3,r,Math.random()*3,0,TAU);x.fill();x.fillStyle='rgba(255,240,220,.07)';x.beginPath();x.ellipse(px-r*.3,py-r*.3,r*.5,r*.35,0,0,TAU);x.fill()}});
const ecailles=toile(512,256,(x,w,h)=>{x.fillStyle='#24452c';x.fillRect(0,0,w,h);const S=16;for(let j=-1;j<h/S*2+1;j++)for(let i=-1;i<w/S+1;i++){const cx=i*S+(j%2)*S/2,cy=j*S/2,g=x.createRadialGradient(cx,cy-S*.15,1,cx,cy,S*.62);
    const v=Math.abs(cy/h-.5)*2,l=26+v*14+Math.random()*6;g.addColorStop(0,`hsl(${128+Math.random()*16},${34+v*10}%,${l+12}%)`);g.addColorStop(.75,`hsl(130,34%,${l}%)`);g.addColorStop(1,'hsl(140,40%,9%)');x.fillStyle=g;x.beginPath();x.arc(cx,cy,S*.58,0,Math.PI);x.lineTo(cx-S*.58,cy);x.fill()}
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(200,150,70,.0)');g.addColorStop(.62,'rgba(200,150,70,0)');g.addColorStop(.78,'rgba(205,160,80,.75)');g.addColorStop(.9,'rgba(205,160,80,.75)');g.addColorStop(1,'rgba(200,150,70,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='rgba(10,20,12,.35)';x.fillRect(0,h*.2,w,h*.1)});
const TX={roche:tex(roche,1),rocheN:tex(relief(roche,4),1,false),ec:tex(ecailles,1),ecN:tex(relief(ecailles,3),1,false),
  rond:tex(toile(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),0,false),
  etoile:tex(toile(64,64,(x)=>{x.translate(32,32);for(const[a,l]of[[0,30],[Math.PI/2,30],[Math.PI/4,14],[-Math.PI/4,14]]){x.save();x.rotate(a);const g=x.createLinearGradient(-l,0,l,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(-l,-1.5,2*l,3);x.restore()}}),0,false),
  oeil:tex(toile(128,128,(x)=>{const g=x.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'#fff3a0');g.addColorStop(.5,'#ffb020');g.addColorStop(1,'#a03a08');x.fillStyle=g;x.fillRect(0,0,128,128);x.fillStyle='#120804';x.beginPath();x.ellipse(64,64,9,46,0,0,TAU);x.fill()})),
  bois:tex(toile(256,128,(x,w,h)=>{x.fillStyle='#6a4428';x.fillRect(0,0,w,h);for(let i=0;i<90;i++){x.strokeStyle=`rgba(${40+Math.random()*30},${24+Math.random()*20},12,.4)`;x.lineWidth=1+Math.random()*2;const y=Math.random()*h;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(w*.3,y+rnd(-3,3),w*.7,y+rnd(-3,3),w,y);x.stroke()}
    x.fillStyle='#2c2a28';x.fillRect(0,0,w,10);x.fillRect(0,h-10,w,10);x.fillRect(w*.2,0,10,h);x.fillRect(w*.78,0,10,h);x.fillStyle='rgba(200,190,170,.6)';for(const[a,b]of[[w*.2+5,5],[w*.78+5,5],[w*.2+5,h-5],[w*.78+5,h-5]]){x.beginPath();x.arc(a,b,2.5,0,TAU);x.fill()}}),1),
  aile:tex(toile(256,256,(x,w,h)=>{const g=x.createRadialGradient(128,128,10,128,128,180);g.addColorStop(0,'#3d5a3a');g.addColorStop(1,'#1d3324');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle='rgba(10,20,12,.45)';for(let i=0;i<40;i++){x.lineWidth=.6+Math.random()*1.2;x.beginPath();x.moveTo(128,128);const a=Math.random()*TAU;x.quadraticCurveTo(128+Math.cos(a+.3)*60,128+Math.sin(a+.3)*60,128+Math.cos(a)*140,128+Math.sin(a)*140);x.stroke()}}),1),
  manche:tex(toile(64,64,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='rgba(0,0,0,.22)';for(let i=0;i<w;i+=16)x.fillRect(i,0,7,h)}),1,false)};
TX.ec.repeat.set(10,1);TX.ecN.repeat.set(10,1);

/* ---------- sol de la grotte, tas d'or ---------- */
const solM=new THREE.MeshStandardMaterial({map:TX.roche,normalMap:TX.rocheN,normalScale:new THREE.Vector2(.85,.85),roughness:.92,envMapIntensity:.4});
const solMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),solM);solMesh.rotation.x=-Math.PI/2;solMesh.receiveShadow=true;sc.add(solMesh);
const butte=r=>r>=RP?0:.3*Math.pow(1-(r/RP)**2,.8);
const orM=new THREE.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.3,envMapIntensity:1.4});
{const g=new THREE.CircleGeometry(RP+.08,96,0,TAU);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getZ(i));p.setY(i,butte(r)*.82-.01)}g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:lin(0xb07818),metalness:.9,roughness:.5}));m.receiveShadow=true;sc.add(m);
  const N=2800,piece=new THREE.CylinderGeometry(.06,.06,.012,18),im=new THREE.InstancedMesh(piece,orM,N),o=new THREE.Object3D(),c=new THREE.Color();
  for(let i=0;i<N;i++){const a=Math.random()*TAU,r=RP*Math.pow(Math.random(),.62)*1.04,h=butte(Math.min(r,RP-.01));o.position.set(Math.cos(a)*r,h*rnd(.82,1.02)+.005,Math.sin(a)*r);o.rotation.set(rnd(-.6,.6),Math.random()*6,rnd(-.6,.6));if(Math.random()<.05)o.rotation.x=Math.PI/2*rnd(.6,1);o.updateMatrix();im.setMatrixAt(i,o.matrix);
    const k=Math.random();im.setColorAt(i,c.copy(lin(k<.82?[0xffc94a,0xf2b437,0xffd76a][i%3]:k<.93?0xd8dde2:0xd08a52)))}
  im.castShadow=im.receiveShadow=true;sc.add(im)}
const scintille=[...Array(26)].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.etoile,color:lin(0xfff0c0),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));s.renderOrder=5;sc.add(s);s.userData={t:Math.random()*3,d:rnd(.5,1.2)};return s});
function placeEtincelle(s){const a=Math.random()*TAU,r=RP*Math.sqrt(Math.random())*.95;s.position.set(Math.cos(a)*r,butte(r)+.05,Math.sin(a)*r)}scintille.forEach(placeEtincelle);
/* trésors à prendre : rubis près du dragon, une couronne juste sous son museau */
const objets=[],gemG=new THREE.OctahedronGeometry(.085,0);gemG.scale(1,.75,1);
const couronneG=(()=>{const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:lin(0xffcf50),metalness:1,roughness:.22});const b=new THREE.Mesh(new THREE.CylinderGeometry(.16,.15,.1,28,1,true),m);b.material.side=THREE.DoubleSide;g.add(b);
  for(let i=0;i<7;i++){const a=i/7*TAU,s=new THREE.Mesh(new THREE.ConeGeometry(.035,.1,8),m);s.position.set(Math.cos(a)*.155,.1,Math.sin(a)*.155);g.add(s);const j=new THREE.Mesh(new THREE.SphereGeometry(.022,8,6),new THREE.MeshPhysicalMaterial({color:lin([0xe02030,0x2060e0,0x20c060][i%3]),roughness:.05,clearcoat:1}));j.position.set(Math.cos(a)*.16,.03,Math.sin(a)*.16);g.add(j)}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g})();
function tresors(){for(const o of objets)sc.remove(o.m);objets.length=0;const T0=D.teteXZ(),dir=D.teteDir();
  {const m=couronneG.clone();const x=T0.x+dir.x*.62,z=T0.z+dir.z*.62;m.position.set(x,butte(Math.hypot(x,z))+.05,z);m.rotation.z=.2;sc.add(m);objets.push({m,x,z,val:10,type:'couronne',pris:false})}
  const cols=[0xe0202c,0x2a60e8,0x20b060,0xb030d0];for(let i=0;i<9;i++){let x,z;for(let k=0;k<40;k++){const a=Math.random()*TAU,r=rnd(.5,RP*.92);x=Math.cos(a)*r;z=Math.sin(a)*r;if(Math.hypot(x-T0.x,z-T0.z)<1.7&&objets.every(o=>Math.hypot(o.x-x,o.z-z)>.35))break}
    const m=new THREE.Mesh(gemG,new THREE.MeshPhysicalMaterial({color:lin(cols[i%4]),roughness:.04,metalness:.1,clearcoat:1,emissive:lin(cols[i%4]),emissiveIntensity:.25,envMapIntensity:2}));m.position.set(x,butte(Math.hypot(x,z))+.06,z);m.rotation.set(rnd(-.4,.4),Math.random()*6,0);m.castShadow=true;sc.add(m);objets.push({m,x,z,val:3,type:'rubis',pris:false})}}

/* ---------- le dragon : corps balayé le long d'une spirale, écailles, piquants, ailes repliées, pattes, tête ---------- */
function balaye(curve,N,M,rf,ay,oy,poids){const pos=[],nor=[],uv=[],aw=[],idx=[],L=curve.getLength();
  for(let i=0;i<=N;i++){const t=i/N,C=curve.getPointAt(t),T=curve.getTangentAt(t),Nh=V3(T.z,0,-T.x).normalize(),r=rf(t),yo=oy(t,r);
    for(let j=0;j<=M;j++){const th=j/M*TAU,c=Math.cos(th),s=Math.sin(th);pos.push(C.x+Nh.x*r*c,C.y+yo+r*ay*s,C.z+Nh.z*r*c);const n=V3(Nh.x*c*ay,s,Nh.z*c*ay).normalize();nor.push(n.x,n.y,n.z);uv.push(t*L/.9,1-j/M);aw.push(poids?poids(t):0)}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1,c=a+1,d=b+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('aW',new THREE.Float32BufferAttribute(aw,1));g.setIndex(idx);return g}
const D=(()=>{const grp=new THREE.Group();sc.add(grp);const souffleU={value:0},ECH=.82,ROT=-.55;grp.scale.setScalar(ECH);grp.rotation.y=ROT;
  const peau=new THREE.MeshPhysicalMaterial({map:TX.ec,normalMap:TX.ecN,normalScale:new THREE.Vector2(1.1,1.1),roughness:.4,clearcoat:.4,clearcoatRoughness:.35,envMapIntensity:.8});
  peau.onBeforeCompile=sh=>{sh.uniforms.uB=souffleU;sh.vertexShader='attribute float aW;uniform float uB;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=objectNormal*aW*uB;')};
  const corne=new THREE.MeshStandardMaterial({color:lin(0xe8dcbc),roughness:.4}),sombre=new THREE.MeshStandardMaterial({color:lin(0x14241a),roughness:.55}),
    aileM=new THREE.MeshStandardMaterial({map:TX.aile,color:0xffffff,roughness:.6,side:THREE.DoubleSide,envMapIntensity:.5});
  /* le sol sous le dragon, en coordonnées locales (le groupe est tourné et réduit) */
  const mond=(x,z)=>{const c=Math.cos(ROT),s=Math.sin(ROT),wx=(x*c+z*s)*ECH,wz=(-x*s+z*c)*ECH;return butte(Math.hypot(wx,wz))/ECH};
  const pts=[[0,-.78],[0,-.5],[.03,-.15],[.04,.2],[0,.5],[-.22,.82],[-.65,1.08],[-1.15,1.05],[-1.55,.72],[-1.72,.22],[-1.62,-.3],[-1.3,-.72],[-.9,-.95]].map(([x,z])=>V3(x,mond(x,z)-.06,z));
  const cv=new THREE.CatmullRomCurve3(pts),rB=t=>t<.05?mix(.15,.22,t/.05):t<.12?mix(.22,.36,(t-.05)/.07):t<.24?.36+.03*Math.sin((t-.12)/.12*Math.PI):t<.3?mix(.37,.28,(t-.24)/.06):.04+.24*Math.pow(Math.max(0,1-(t-.3)/.7),1.1),ay=.78,oy=(t,r)=>.6*r;
  const corps=new THREE.Mesh(balaye(cv,260,30,rB,ay,oy,t=>t>.06&&t<.3?Math.sin((t-.06)/.24*Math.PI):0),peau);corps.castShadow=corps.receiveShadow=true;grp.add(corps);
  /* piquants du dos */
  const pq=[];for(let t=.0;t<.97;t+=.014)pq.push([t,rB(t)]);const pi=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,7),corne,pq.length),o=new THREE.Object3D();
  pq.forEach(([t,r],i)=>{const C=cv.getPointAt(t),T=cv.getTangentAt(t),h=.05+.22*r/.38;o.position.set(C.x,C.y+oy(t,r)+r*ay+h*.3,C.z);o.quaternion.setFromUnitVectors(V3(0,1,0),V3(0,1,0).addScaledVector(T,.8).normalize());o.scale.set(.025+.05*r/.38,h,.04+.06*r/.38);o.updateMatrix();pi.setMatrixAt(i,o.matrix)});pi.castShadow=true;grp.add(pi);
  /* bout de queue en fer de lance */
  {const s=new THREE.Shape();s.moveTo(0,-.04);s.lineTo(.15,-.02);s.quadraticCurveTo(.26,.12,0,.4);s.quadraticCurveTo(-.26,.12,-.15,-.02);s.lineTo(0,-.04);const g=new THREE.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2});g.rotateX(Math.PI/2);
    const m=new THREE.Mesh(g,sombre),C=cv.getPointAt(1),T=cv.getTangentAt(1);m.position.set(C.x,C.y+.08,C.z);m.rotation.y=Math.atan2(T.x,T.z)+Math.PI;m.castShadow=true;grp.add(m)}
  /* ailes de chauve-souris à demi ouvertes, posées sur l'or : bras, doigts, membrane festonnée */
  const ailesPoly=[];
  for(const sg of[1,-1]){const S=V3(sg*.2,0,-.36),Wr=V3(sg*.98,0,-.66),tips=[[1.62,-.36],[1.78,.14],[1.52,.62],[.96,.86]].map(([x,z])=>V3(sg*x,0,z)),Hp=V3(sg*.27,0,.3),hy=(p,k)=>mix(.5,mond(p.x,p.z)+.05,k);
    S.y=.5;Wr.y=.42;tips.forEach(p=>p.y=mond(p.x,p.z)+.05);Hp.y=.36;
    const bord=[S,Wr];let prev=tips[0];bord.push(prev);for(let i=1;i<tips.length;i++){const a=prev,b=tips[i],m=a.clone().lerp(b,.5).lerp(Wr,.28);for(let k=1;k<=8;k++){const u=k/8,p=a.clone().multiplyScalar((1-u)*(1-u)).addScaledVector(m,2*u*(1-u)).addScaledVector(b,u*u);p.y=mond(p.x,p.z)+.05;bord.push(p)}prev=b}
    {const a=prev,b=Hp,m=a.clone().lerp(b,.5).lerp(Wr,.22);for(let k=1;k<=10;k++){const u=k/10,p=a.clone().multiplyScalar((1-u)*(1-u)).addScaledVector(m,2*u*(1-u)).addScaledVector(b,u*u);p.y=mix(mond(p.x,p.z)+.05,.36,u*u);bord.push(p)}}
    const pos=[Wr.x,Wr.y,Wr.z],uv=[.5,.5],idx=[];bord.forEach((p,i)=>{pos.push(p.x,p.y,p.z);uv.push(.5+(p.x-Wr.x)*.3,.5+(p.z-Wr.z)*.3);if(i)idx.push(0,i,i+1)});idx.push(0,bord.length,1);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const mb=new THREE.Mesh(g,aileM);mb.castShadow=mb.receiveShadow=true;grp.add(mb);ailesPoly.push(bord.map(p=>V3(p.x,0,p.z)));
    const os=(a,b,r0,lift)=>{const m=a.clone().lerp(b,.5);m.y+=lift;const t=new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,m,b),16,r0,7),peau);t.castShadow=true;grp.add(t)};
    os(S,Wr,.06,.12);for(const tp of tips)os(Wr,V3(tp.x,tp.y+.02,tp.z),.028,.1);const pc=new THREE.Mesh(new THREE.ConeGeometry(.04,.16,8),corne);pc.position.copy(Wr).add(V3(sg*.05,.05,-.08));pc.rotation.set(-1.2,0,-sg*.4);pc.castShadow=true;grp.add(pc)}
  /* pattes avec griffes : avant de chaque côté de la tête, arrière près des hanches */
  for(const[tp,gr,av]of[[.07,.11,.42],[.25,.14,.32]])for(const sg of[1,-1]){const C=cv.getPointAt(tp),r=rB(tp),Pw=V3(C.x+sg*(r+.14),0,C.z-av);Pw.y=mond(Pw.x,Pw.z)+.05;const Sh=V3(C.x+sg*r*.6,C.y+oy(tp,r),C.z);
    const jambe=new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(Sh,Sh.clone().lerp(Pw,.5).add(V3(sg*.08,.16,0)),Pw),12,gr,10),peau);jambe.castShadow=true;grp.add(jambe);
    const pd=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),peau);pd.scale.set(gr*1.3,gr*.6,gr*1.5);pd.position.copy(Pw);pd.castShadow=true;grp.add(pd);
    for(let k=-1;k<=1;k++){const cg=new THREE.Mesh(new THREE.ConeGeometry(.022,.1,8),corne),dir=V3(k*.35,-.3,-1).normalize();cg.position.copy(Pw).add(V3(k*gr*.7,0,-gr*1.4));cg.quaternion.setFromUnitVectors(V3(0,1,0),dir);cg.castShadow=true;grp.add(cg)}}
  /* tête posée entre les pattes avant : crâne, long museau, mâchoire, naseaux, arcades, yeux et paupières, cornes, collerette */
  const C0=cv.getPointAt(0),cou=new THREE.Group();cou.position.set(C0.x,C0.y+.06,C0.z);cou.rotation.y=Math.PI;grp.add(cou);const tete=new THREE.Group();tete.scale.setScalar(1.25);cou.add(tete);
  const ad=(geo,mat,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;tete.add(m);return m},Sph=new THREE.SphereGeometry(1,28,20);
  const peauT=new THREE.MeshPhysicalMaterial({map:TX.ec,normalMap:TX.ecN,roughness:.4,clearcoat:.4,envMapIntensity:.8});
  ad(Sph,peauT,0,.12,.12,.24,.16,.27);ad(Sph,peauT,0,.09,.42,.15,.1,.3);ad(Sph,peauT,0,.02,.38,.13,.07,.28);ad(Sph,sombre,0,.13,.68,.075,.05,.06);
  for(const s of[1,-1]){ad(Sph,sombre,s*.05,.16,.7,.022,.016,.02);ad(Sph,peauT,s*.12,.22,.18,.075,.045,.15);
    const dent=ad(new THREE.ConeGeometry(.016,.07,6),corne,s*.1,0,.5,1,1,1);dent.rotation.x=Math.PI;
    for(const[a,b,c,d,r]of[[[.09,.2,0],[.17,.26,-.25],[.24,.27,-.5],[.27,.22,-.68],.042],[[.17,.12,.02],[.27,.12,-.18],[.34,.08,-.36],[.36,.04,-.46],.026]]){
      const h=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a,b,c,d].map(v=>V3(s*v[0],v[1],v[2]))),20,r,8),corne);h.castShadow=true;tete.add(h);const pt=new THREE.Mesh(new THREE.ConeGeometry(r,r*3,8),corne);pt.position.set(s*d[0],d[1],d[2]-r);pt.rotation.x=-Math.PI/2;tete.add(pt)}
    for(let k=0;k<3;k++){const f=new THREE.Mesh(new THREE.ConeGeometry(.025,.14,6),corne);f.position.set(s*(.22+k*.015),.06,.06-k*.08);f.rotation.set(-Math.PI/2+.25,0,s*-.95);f.castShadow=true;tete.add(f)}}
  for(let k=0;k<4;k++){const f=new THREE.Mesh(new THREE.ConeGeometry(.022,.09,6),corne);f.position.set(0,.27,.2-k*.09);f.rotation.x=-.5;f.castShadow=true;tete.add(f)}
  const oeilM=new THREE.MeshStandardMaterial({map:TX.oeil,emissive:0xffffff,emissiveMap:TX.oeil,emissiveIntensity:1.2,roughness:.2}),yeux=[],paup=[],lueurs=[];
  for(const s of[1,-1]){const e=ad(new THREE.SphereGeometry(.055,20,14),oeilM,s*.15,.17,.24,1,1,1);e.rotation.set(0,0,Math.PI/2-s*.6);yeux.push(e);
    const lu=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.rond,color:lin(0xffa020),blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true,opacity:0}));lu.position.set(s*.16,.22,.26);lu.renderOrder=7;tete.add(lu);lueurs.push(lu);
    const pg=new THREE.Group();pg.position.set(s*.15,.17,.24);tete.add(pg);const pp=new THREE.Mesh(new THREE.SphereGeometry(.061,20,10,0,TAU,0,Math.PI/2),peauT);pp.rotation.z=-s*.6;pp.castShadow=true;pg.add(pp);paup.push(pg)}
  const bouche=new THREE.Object3D();bouche.position.set(0,.05,.66);tete.add(bouche);const narine=new THREE.Object3D();narine.position.set(0,.16,.7);tete.add(narine);
  const teteXZ=()=>{tete.updateWorldMatrix(true,false);const p=V3(0,0,.3);tete.localToWorld(p);return{x:p.x,z:p.z}},teteDir=()=>{const q=V3(0,0,1).applyQuaternion(tete.getWorldQuaternion(new THREE.Quaternion()));return{x:q.x,z:q.z}};
  grp.updateMatrixWorld(true);const versM=p=>p.clone().applyMatrix4(grp.matrixWorld);
  const ech=[];for(let i=0;i<=120;i++){const t=i/120,C=versM(cv.getPointAt(t));ech.push([C.x,C.z,(rB(t)+.06)*ECH])}const tp0=versM(V3(0,0,-1.1));ech.push([tp0.x,tp0.z,.42]);
  const polys=ailesPoly.map(pl=>pl.map(p=>{const w=versM(p);return[w.x,w.z]})),dans=(x,z,pl)=>{let c=false;for(let i=0,j=pl.length-1;i<pl.length;j=i++){const[a,b]=pl[i],[e,f]=pl[j];if(((b>z)!==(f>z))&&x<(e-a)*(z-b)/(f-b)+a)c=!c}return c};
  const surCorps=(x,z)=>ech.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)||polys.some(pl=>dans(x,z,pl));
  return{grp,souffleU,tete,cou,paup,yeux,lueurs,oeilM,bouche,narine,teteXZ,teteDir,surCorps,yaw:0,lift:0,ouvre:0}})();

/* ---------- feu, fumée, braises, brûlures ---------- */
function particules(N,frag,blend){const g=new THREE.BufferGeometry(),P=new Float32Array(N*3),S=new Float32Array(N),A=new Float32Array(N),V=new Float32Array(N*3),L=new Float32Array(N),T=new Float32Array(N).fill(9);
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aS',new THREE.BufferAttribute(S,1));g.setAttribute('aA',new THREE.BufferAttribute(A,1));
  const m=new THREE.ShaderMaterial({uniforms:{tM:{value:TX.rond},uPx:{value:500}},transparent:true,depthWrite:false,vertexShader:'attribute float aS,aA;uniform float uPx;varying float vA;void main(){vA=aA;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aS*uPx/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader:frag,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:blend});const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=6;sc.add(pts);return{g,m,P,S,A,V,L,T,N,i:0}}
const feu=particules(1400,'uniform sampler2D tM;varying float vA;void main(){float a=texture2D(tM,gl_PointCoord).a;vec3 c=mix(vec3(1.,.95,.7),mix(vec3(1.,.5,.08),vec3(.7,.12,.02),smoothstep(.45,.9,vA)),smoothstep(0.,.4,vA));gl_FragColor=vec4(c*a*(1.-vA)*1.4,0.);}',THREE.OneFactor),
  fumee=particules(700,'uniform sampler2D tM;varying float vA;void main(){float a=texture2D(tM,gl_PointCoord).a*vA;gl_FragColor=vec4(vec3(.32,.3,.29)*a,a);}',THREE.OneMinusSrcAlphaFactor);
function emet(s,x,y,z,vx,vy,vz,sz,l){const i=s.i;s.i=(s.i+1)%s.N;s.P.set([x,y,z],i*3);s.V.set([vx,vy,vz],i*3);s.S[i]=sz;s.L[i]=l;s.T[i]=0}
function anime(s,dt,fn){for(let i=0;i<s.N;i++){if(s.T[i]>=s.L[i]){s.A[i]=s===feu?1:0;if(s===feu)s.S[i]=0;continue}s.T[i]+=dt;const k=i*3;s.P[k]+=s.V[k]*dt;s.P[k+1]+=s.V[k+1]*dt;s.P[k+2]+=s.V[k+2]*dt;fn(s,i,s.T[i]/s.L[i],dt)}
  s.g.attributes.position.needsUpdate=s.g.attributes.aS.needsUpdate=s.g.attributes.aA.needsUpdate=true}
function etincelle(x,y,z,vx,vy,vz,l){emet(feu,x,y,z,vx,vy,vz,.08,l)}
const brulures=[];function brulure(x,z){const m=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:TX.rond,color:0x000000,transparent:true,opacity:.6,depthWrite:false}));m.position.set(x,butte(Math.hypot(x,z))+.012,z);m.renderOrder=1;sc.add(m);brulures.push({m,t:now()})}

/* ---------- les joueurs : coffre au bord, main gantée au bout d'une manche ---------- */
const GM={paume:new THREE.SphereGeometry(1,20,14),doigt:new THREE.CapsuleGeometry(.032,.11,4,10).rotateX(Math.PI/2).translate(0,0,.075),pouce:new THREE.CapsuleGeometry(.034,.08,4,10).rotateX(Math.PI/2).translate(0,0,.06),
  coffre:new THREE.BoxGeometry(.6,.3,.38),couvercle:new THREE.BoxGeometry(.6,.05,.38).translate(0,0,.19),or:new THREE.PlaneGeometry(.5,.28).rotateX(-Math.PI/2),fond:new THREE.PlaneGeometry(.52,.3).rotateX(-Math.PI/2),pieceP:new THREE.CylinderGeometry(.055,.055,.012,16)};
const boisM=new THREE.MeshStandardMaterial({map:TX.bois,roughness:.7}),fondM=new THREE.MeshStandardMaterial({color:lin(0x24160c),roughness:.9}),orTasM=new THREE.MeshStandardMaterial({color:lin(0xe8ac30),metalness:1,roughness:.35});
function visuel(p){const base=lin(COULEURS[p.c][1]),gant=new THREE.MeshPhysicalMaterial({color:base.clone(),roughness:.55,clearcoat:.25,sheen:.5}),manM=new THREE.MeshStandardMaterial({map:TX.manche,color:base.clone().multiplyScalar(.8),roughness:.85}),
  main=new THREE.Group(),add=(geo,mat,x,y,z,par)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
  const paume=add(GM.paume,gant,0,0,0,main);paume.scale.set(.15,.06,.17);const doigts=[];for(let i=0;i<4;i++){const d=add(GM.doigt,gant,-.09+i*.06,0,.13,main);d.rotation.y=(i-1.5)*.09;doigts.push(d)}const po=add(GM.pouce,gant,.15,0,.02,main);po.rotation.y=.9;
  const poignet=add(new THREE.CylinderGeometry(.11,.11,.1,16).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:lin(0x2a2420),roughness:.7}),0,0,-.18,main);
  const tenu=new THREE.Group();tenu.position.set(0,-.04,.05);main.add(tenu);main.scale.setScalar(1.35);sc.add(main);
  const coffre=new THREE.Group(),cb=add(GM.coffre,boisM,0,.15,0,coffre),cv=add(GM.couvercle,boisM,0,.3,-.19,coffre);add(GM.fond,fondM,0,.301,0,coffre).castShadow=false;const or=add(GM.or,orTasM,0,.303,0,coffre);cb.receiveShadow=true;sc.add(coffre);
  const lien=new THREE.Mesh(new THREE.BufferGeometry(),manM);lien.castShadow=true;sc.add(lien);
  return{main,paume,doigts,tenu,coffre,couv:cv,or,lien,gant,manM,ci:p.c,spot:null,hy:.55,porte:-1,flash:0}}
function detruit(v){for(const o of[v.main,v.coffre,v.lien])sc.remove(o);v.lien.geometry.dispose();v.gant.dispose();v.manM.dispose()}
function teinte(v,ci){v.ci=ci;const b=lin(COULEURS[ci][1]);v.gant.color.copy(b);v.manM.color.copy(b).multiplyScalar(.8)}

/* ---------- décor : torches, cristaux, stalagmites, là où il y a de la place ---------- */
const decor=new THREE.Group();sc.add(decor);const torches=[];
function meubles(){decor.traverse(o=>{if(o.isMesh&&o.userData.own)o.geometry.dispose()});decor.clear();for(const t of torches)sc.remove(t.l);torches.length=0;
  const libre=(x,z,r)=>{if(Math.abs(x)>Ww/2-r-.1||Math.abs(z)>Lw/2-r-.1||Math.hypot(x,z)<RP+.35+r)return false;for(const s of spots){if(Math.hypot(x-s.P.x,z-s.P.z)<.75+r)return false;const mx=s.P.x+s.d.x*1.1,mz=s.P.z+s.d.z*1.1;if(Math.hypot(x-mx,z-mz)<.5+r)return false}
      for(const o of decor.children)if(Math.hypot(x-o.position.x,z-o.position.z)<r+(o.userData.r||.3))return false;return true},
    cherche=r=>{for(let i=0;i<300;i++){const x=rnd(-Ww/2,Ww/2),z=rnd(-Lw/2,Lw/2);if(libre(x,z,r))return[x,z]}return null},mesh=(geo,mat)=>{const o=new THREE.Mesh(geo,mat);o.userData.own=1;o.castShadow=o.receiveShadow=true;return o};
  const rocM=new THREE.MeshStandardMaterial({map:TX.roche,normalMap:TX.rocheN,roughness:.9});
  for(let k=0;k<4;k++){const q=cherche(.25);if(!q)break;const g=new THREE.Group();g.userData.r=.25;g.position.set(q[0],0,q[1]);const s=mesh(new THREE.CylinderGeometry(.03,.05,.5,8),boisM);s.rotation.z=Math.PI/2;s.position.y=.06;g.add(s);const tete=mesh(new THREE.CylinderGeometry(.07,.05,.12,10),new THREE.MeshStandardMaterial({color:0x2a2018,roughness:.9}));tete.rotation.z=Math.PI/2;tete.position.set(.25,.07,0);g.add(tete);g.rotation.y=Math.random()*6;
    const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.rond,color:lin(0xff9030),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));fl.scale.set(.55,.55,1);const fp=V3(.3,.15,0).applyAxisAngle(V3(0,1,0),g.rotation.y);fl.position.copy(fp);g.add(fl);decor.add(g);
    const l=new THREE.PointLight(lin(0xff8a30),.9,4.5,1.6);l.position.set(q[0]+fp.x,.6,q[1]+fp.z);sc.add(l);torches.push({l,fl,ph:Math.random()*9})}
  for(let k=0;k<2;k++){const q=cherche(.35);if(!q)break;const g=new THREE.Group();g.userData.r=.35;g.position.set(q[0],0,q[1]);const cm=new THREE.MeshPhysicalMaterial({color:lin(0x60c8ff),emissive:lin(0x2070c0),emissiveIntensity:.8,roughness:.1,clearcoat:1,transparent:true,opacity:.85});
    for(let i=0;i<6;i++){const h=rnd(.2,.55),c=mesh(new THREE.CylinderGeometry(.0,.06+h*.08,h,6),cm);c.position.set(rnd(-.15,.15),h*.4,rnd(-.15,.15));c.rotation.set(rnd(-.6,.6),Math.random()*6,rnd(-.6,.6));g.add(c)}decor.add(g)}
  for(let k=0;k<6;k++){const q=cherche(.25);if(!q)break;const h=rnd(.25,.6),s=mesh(new THREE.ConeGeometry(rnd(.12,.22),h,9),rocM);s.position.set(q[0],h/2,q[1]);s.userData.r=.25;decor.add(s)}
  for(let k=0;k<30;k++){const q=cherche(.05);if(!q)break;const m=mesh(GM.pieceP,orTasM);m.position.set(q[0],.01,q[1]);m.rotation.set(rnd(-.2,.2),Math.random()*6,rnd(-.2,.2));m.userData.r=.06;decor.add(m)}}

/* ---------- mise en page : coffres répartis tout autour, au bord de l'image ---------- */
let Ww=10,spots=[],nL=-1,qrUrl=null,qrCv=null;
function places(n){const a=Ww/2-.7,b=Lw/2-1.2,E=6,N=1440,pts2=[],cum=[0];for(let i=0;i<=N;i++){const t=Math.PI/2+i/N*TAU,c=Math.cos(t),s=Math.sin(t);pts2.push([a*Math.sign(c)*Math.pow(Math.abs(c),2/E),b*Math.sign(s)*Math.pow(Math.abs(s),2/E)]);if(i)cum.push(cum[i-1]+Math.hypot(pts2[i][0]-pts2[i-1][0],pts2[i][1]-pts2[i-1][1]))}
  const Lt=cum[N],out=[];for(let i=0;i<n;i++){const L=i/n*Lt;let j=0;while(j<N&&cum[j]<L)j++;const[x,z]=pts2[j];let nx=Math.pow(Math.abs(x)/a,E-1)*Math.sign(x)/a,nz=Math.pow(Math.abs(z)/b,E-1)*Math.sign(z)/b;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
    out.push({P:{x,z},n:{x:nx,z:nz},d:{x:-nx,z:-nz},rot:Math.atan2(-nx,nz)})}return out}
function layout(n){const a=innerWidth/innerHeight;Ww=Lw*a;cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();const px=innerHeight/(2*Math.tan(cam.fov*Math.PI/360));feu.m.uniforms.uPx.value=fumee.m.uniforms.uPx.value=px;
  solMesh.scale.set(Ww+1,Lw+1,1);TX.roche.repeat.set((Ww+1)/5,(Lw+1)/5);TX.rocheN.repeat.copy(TX.roche.repeat);spots=places(Math.max(1,n));nL=n;meubles();qrUrl=null}
addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout(nL<0?1:nL)});

/* ---------- HUD 2D ---------- */
const hud=$('hud'),c=hud.getContext('2d');R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout(1);tresors();
const v3=new THREE.Vector3(),ecr=(x,y,z)=>{v3.set(x,y,z).project(cam);return[(v3.x+1)/2*hud.width,(1-v3.y)/2*hud.height]};
function texte(s,x,y,z,col,max,poids=800){c.font=`${poids} ${z}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=z*.16;c.strokeStyle='rgba(0,0,0,.5)';c.lineJoin='round';c.strokeText(s,x,y,max);c.fillStyle=col||'#fff';c.fillText(s,x,y,max)}
function pastille(s,x,y,z,col,fond,max){c.font=`800 ${z}px ${FONT}`;const w=Math.min(max||1e9,c.measureText(s).width)+z*1.1;c.fillStyle=fond||'rgba(16,12,10,.75)';c.beginPath();c.roundRect(x-w/2,y-z*.8,w,z*1.6,z*.8);c.fill();c.textAlign='center';c.textBaseline='middle';c.fillStyle=col||'#fff';c.fillText(s,x,y+z*.04,max||1e9);return w}
function bandes(s,col,fond){const W=hud.width,L=hud.height,bh=Math.round(L*(MUR?.08:.07));for(const r of MUR?[2]:[0,1]){c.save();c.translate(W/2,r?bh/2:L-bh/2);if(r===1)c.rotate(Math.PI);c.fillStyle=fond||'rgba(16,12,10,.78)';c.fillRect(-W/2,-bh/2,W,bh);texte(s,0,0,bh*.42,col||'#fff',W*.9,700);c.restore()}}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=4;qrCv=toile((n+2*m)*k,(n+2*m)*k,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k)});return qrCv}
function panneau(x,y,w,h){const s=Math.min(hud.width,hud.height);c.fillStyle='rgba(16,12,10,.82)';c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,s*.03);c.fill()}
function salle(T){const W=hud.width,L=hud.height,s=Math.min(W,L),q=qr(),qs=s*.3,x=W/2,y=L*.47;
  panneau(x,y+qs*.13,qs*1.5,qs*1.75);c.imageSmoothingEnabled=false;c.drawImage(q,x-qs/2,y-qs/2-qs*.08,qs,qs);c.imageSmoothingEnabled=true;
  texte('Scanne pour jouer !',x,y+qs*.6,s*.032,'#ffcf50',qs*1.4);texte('Code de la partie : '+code,x,y+qs*.8,s*.02,'#fff',qs*1.4,600);
  texte(relaisOk<0?'Connexion au relais…':'Ne réveillez pas le dragon',x,y-qs*.64,s*.02,'rgba(255,255,255,.85)',qs*1.4,600);
  const n=humains().length,t=departA?Math.ceil(departA-T):0;bandes(n===0?'Scannez le QR code avec votre téléphone pour jouer':plein?'Partie pleine : douze voleurs !':'Départ dans '+t+' s · '+n+' joueur'+(n>1?'s':'')+(MUR?' · Repérez votre coffre à sa couleur':' · Placez-vous devant votre coffre'));
  if(!ac)texte('Clique sur « Plein écran et son » pour activer le son',W/2,L*.86,s*.018,'rgba(255,255,255,.85)',W*.8,500)}
const fx=[];function flotte(p,txt,col,fond,dur=1.6){fx.push({p,txt,col,fond,t:now(),dur})}
/* où poser le nom d'un joueur : au sol, tourné vers lui au bord de l'image ; au mur, toujours à l'endroit
   (sur les côtés il passe au-dessus ou au-dessous) et jamais hors de l'image ni sous la bande du haut */
function etiquette(sp,dist){if(!MUR){const[x,y]=ecr(sp.P.x+sp.n.x*dist,0,sp.P.z+sp.n.z*dist);return[x,y,sp.rot]}
  const cote=Math.abs(sp.n.x)>Math.abs(sp.n.z),sg=sp.P.z>=0?1:-1,[x,y]=cote?ecr(sp.P.x,0,sp.P.z+sg*(dist+.15)):ecr(sp.P.x,0,sp.P.z+Math.sign(sp.n.z)*dist),W=hud.width,L=hud.height,m=Math.min(W,L)*.15;
  return[clamp(x,m,W-m),clamp(y,L*.115,L-L*.03),0]}
function noms(T,list){const s=Math.min(hud.width,hud.height),z=s*.021;
  for(const p of list){const v=p.v,sp=v&&v.spot;if(!sp)continue;const[x,y,rot]=etiquette(sp,.5);c.save();c.translate(x,y);c.rotate(rot);
    const txt=ph==='attente'?p.n:p.n+' · '+p.score,w=pastille(txt,z*.5,0,z,'#fff',p.stun>0?'rgba(170,50,20,.88)':'rgba(16,12,10,.75)',s*.26);c.fillStyle=COULEURS[p.c][1];c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=z*.12;c.beginPath();c.arc(z*.1-w/2,0,z*.42,0,TAU);c.fill();c.stroke();c.restore()}
  for(const f of fx){const a=T-f.t,v=f.p.v;if(a>f.dur||!v||!v.spot)continue;const[x,y]=ecr(f.p.hx,.6,f.p.hz),k=Math.min(1,a*5),sc2=k<1?1+.3*Math.sin(k*Math.PI):1;
    c.save();c.translate(MUR?clamp(x,s*.23,hud.width-s*.23):x,MUR?Math.max(y,hud.height*.2):y);c.rotate(MUR?0:v.spot.rot);c.translate(0,-s*.05-a*s*.03);c.scale(sc2,sc2);c.globalAlpha=clamp((f.dur-a)*3,0,1);pastille(f.txt,0,0,z*1.15,f.col,f.fond,s*.42);c.restore()}
  c.globalAlpha=1;for(let i=fx.length-1;i>=0;i--)if(T-fx[i].t>fx[i].dur)fx.splice(i,1)}
function zzz(T){if(DR.etat!=='dort'||ph==='fin'||ph==='final')return;const s=Math.min(hud.width,hud.height),p=V3(0,.4,.5);D.tete.localToWorld(p);const[x,y]=ecr(p.x,p.y,p.z);
  for(let i=0;i<3;i++){const a=((T*.45+i/3)%1);c.globalAlpha=Math.sin(a*Math.PI)*.85;texte('z',x+a*s*.05+Math.sin(a*6)*s*.008,y-a*s*.07,s*(.02+a*.025),'#e8f0ff',s,800)}c.globalAlpha=1}
function cercle(k,f,x,y,r){const s=Math.min(hud.width,hud.height);r*=1.1-.1*Math.min(1,f*4);c.fillStyle='rgba(16,12,10,.6)';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.strokeStyle='#ffcf50';c.lineWidth=s*.008;c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*(1-f));c.stroke();texte(k,x,y+s*.004,r*1.05,'#fff',r*1.7)}
function tableau(T,titre){const W=hud.width,L=hud.height,s=Math.min(W,L),a=T-t0,list=[...jeu].sort((x,y)=>x.rang-y.rang),deux=list.length>6,rows=deux?Math.ceil(list.length/2):list.length,pw=Math.min(W*.86,s*(deux?1.2:.9)),hh=s*.2+rows*s*.064,x=W/2,y=L/2;
  c.globalAlpha=clamp(a*3,0,1);panneau(x,y,pw,hh);texte(titre,x,y-hh/2+s*.075,s*.055,'#ffcf50',pw*.9);
  list.forEach((p,i)=>{const col2=deux&&i>=rows?1:0,r=deux?i%rows:i,cx=deux?x+(col2?pw*.25:-pw*.25):x,cw=deux?pw*.48:pw*.9,cy=y-hh/2+s*.165+r*s*.064,z=s*(i<3?.034:.028);
    c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(cx-cw*.44,cy,z*.36,0,TAU);c.fill();c.textAlign='left';c.font=`${i<3?800:600} ${z}px ${FONT}`;c.fillStyle=i===0?'#ffcf50':'#fff';c.fillText((i===0?'1er':(i+1)+'e')+'  '+p.n,cx-cw*.38,cy,cw*.55);
    c.textAlign='right';c.font=`800 ${z}px ${FONT}`;c.fillStyle='#fff';c.fillText(p.score+' pièce'+(p.score>1?'s':''),cx+cw*.46,cy,cw*.3)});c.textAlign='center';c.globalAlpha=1}
let pluie=[];function pluieOr(){const s=Math.min(hud.width,hud.height);pluie=[...Array(120)].map(()=>({x:Math.random()*hud.width,y:-Math.random()*hud.height*.6,v:s*rnd(.25,.5),r:Math.random()*6,w:rnd(.6,1)}))}

/* ---------- boucle ---------- */
let tp=now(),rp=0;
function majJoueur(p,T,dt,sp){const v=p.v;if(v.ci!==p.c)teinte(v,p.c);if(v.spot!==sp){v.spot=sp;v.coffre.position.set(sp.P.x+sp.n.x*.05,0,sp.P.z+sp.n.z*.05);v.coffre.rotation.y=Math.atan2(sp.d.x,sp.d.z);if(ph==='attente'||p.home){const b=base(p);p.hx=b.x;p.hz=b.z;p.home=false}}
  if(ph==='attente'||ph==='intro'){const b=base(p);p.hx+=(b.x-p.hx)*Math.min(1,dt*4);p.hz+=(b.z-p.hz)*Math.min(1,dt*4)}
  const r=Math.hypot(p.hx,p.hz),sol=butte(Math.min(r,RP)),cible=sol+(p.saisie>0?.12+.25*(1-p.saisie/.45):p.stun>0?.9:.5);v.hy+=(cible-v.hy)*Math.min(1,dt*8);
  const b=base(p),dx=p.hx-b.x,dz=p.hz-b.z,an=Math.hypot(dx,dz)>.15?Math.atan2(dx,dz):Math.atan2(v.spot.d.x,v.spot.d.z);v.main.position.set(p.hx,v.hy,p.hz);v.main.rotation.y+=(((an-v.main.rotation.y)%TAU+TAU*1.5)%TAU-Math.PI)*Math.min(1,dt*8);
  v.main.rotation.z=Math.sin(T*3+p.arr)*.06;const ferme=p.porte||p.saisie>.2?1:0;for(const d of v.doigts)d.rotation.x+=(ferme*.9-d.rotation.x)*Math.min(1,dt*10);
  if(p.stun>0){v.gant.emissive.setRGB(.25,.05,0);if(Math.random()<dt*12)emet(fumee,p.hx,v.hy+.1,p.hz,rnd(-.1,.1),.5,rnd(-.1,.1),.25,1.2)}else v.gant.emissive.setRGB(0,0,0);
  const pv=p.porte?p.porte.val:0;if(pv!==v.porte){v.porte=pv;v.tenu.clear();if(pv===1){for(let k=0;k<3;k++){const m=new THREE.Mesh(GM.pieceP,orM);m.position.y=k*.014;m.rotation.y=k;v.tenu.add(m)}}else if(pv===3){v.tenu.add(new THREE.Mesh(gemG,new THREE.MeshPhysicalMaterial({color:lin(0xe0202c),roughness:.04,clearcoat:1,emissive:lin(0xe0202c),emissiveIntensity:.3})))}else if(pv===10){const m=couronneG.clone();m.scale.setScalar(.7);v.tenu.add(m)}}
  /* la manche : un tube du coffre jusqu'au poignet */
  const w=V3(0,0,-.3).applyAxisAngle(V3(0,1,0),v.main.rotation.y).add(v.main.position),a0=V3(b.x-v.spot.d.x*.25,.25,b.z-v.spot.d.z*.25),mid=a0.clone().lerp(w,.5);mid.y=Math.max(a0.y,w.y)+.25+Math.min(.6,a0.distanceTo(w)*.1);
  v.lien.geometry.dispose();v.lien.geometry=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a0,mid,w),28,.05,10);TX.manche.repeat.set(Math.max(1,a0.distanceTo(w)*3),1);
  v.or.visible=p.score>0;v.or.scale.setScalar(.55+.45*clamp(p.score/20,0,1));v.couv.rotation.x=-1.9}
function boucle(){const T=now(),dt=Math.min(.05,T-tp);tp=T;tick(dt);musique(T);
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu;if(list.length!==nL&&list.length)layout(list.length);
  for(const p of J.values()){const on=list.includes(p);if(!p.v&&on)p.v=visuel(p);if(!p.v)continue;for(const o of[p.v.main,p.v.coffre,p.v.lien])o.visible=on;if(on)majJoueur(p,T,dt,spots[list.indexOf(p)])}
  /* le dragon respire, ouvre l'œil, tourne la tête, crache */
  const E=DR.etat,eveil=E==='eveil'||E==='final',cib=DR.feu?DR.feu.p:null;D.souffleU.value=(.5+.5*Math.sin(T*TAU/4.2))*.05*(E==='dort'?1:.4);
  D.ouvre+=((eveil?1:E==='grogne'?.25+.2*Math.sin(T*20):0)-D.ouvre)*Math.min(1,dt*(eveil?10:5));D.paup.forEach((g,i)=>g.rotation.x=-D.ouvre*1.3);D.oeilM.emissiveIntensity=.4+D.ouvre*2.2;for(const l of D.lueurs){const k=Math.max(0,D.ouvre-.1);l.material.opacity=Math.min(1,k*1.4);l.scale.setScalar(.12+k*.38+(eveil?.04*Math.sin(T*9):0))}
  let yaw=0,lift=eveil?.25:E==='grogne'?.08:0;if(cib){const cp=V3(0,0,0);D.cou.getWorldPosition(cp);const want=Math.atan2(cib.hx-cp.x,cib.hz-cp.z)-D.cou.rotation.y;yaw=clamp(((want%TAU)+TAU*1.5)%TAU-Math.PI,-.9,.9);lift=.35}else if(E==='final')yaw=Math.sin(T*2.2)*.8;
  D.yaw+=(yaw-D.yaw)*Math.min(1,dt*7);D.lift+=(lift-D.lift)*Math.min(1,dt*6);D.tete.rotation.set(-D.lift*.6,D.yaw,E==='grogne'?Math.sin(T*30)*.03:0);D.tete.position.y=D.lift*.5;
  if(E==='dort'&&Math.sin(T*TAU/4.2)<-.6&&Math.random()<dt*14){const n=V3(0,0,0);D.narine.getWorldPosition(n);const f=V3(0,0,1).applyQuaternion(D.tete.getWorldQuaternion(new THREE.Quaternion()));emet(fumee,n.x,n.y,n.z,f.x*.5,.15,f.z*.5,.18,1.6)}
  feuL.intensity=0;const crache=(DR.feu&&T-DR.feu.t<.95)||(E==='final'&&T-t0>.6&&T-t0<3.6);
  if(crache){const m=V3(0,0,0);D.bouche.getWorldPosition(m);let tx,tz;if(cib){tx=cib.hx;tz=cib.hz}else{const f=V3(0,0,1).applyQuaternion(D.tete.getWorldQuaternion(new THREE.Quaternion()));tx=m.x+f.x*4;tz=m.z+f.z*4}
    const dx=tx-m.x,dz=tz-m.z,dl=Math.hypot(dx,dz)||1,sp=8;for(let k=0;k<14;k++){const a=rnd(-.13,.13),ca=Math.cos(a),sa=Math.sin(a),vx=(dx*ca-dz*sa)/dl*sp*rnd(.85,1.1),vz=(dx*sa+dz*ca)/dl*sp*rnd(.85,1.1);emet(feu,m.x,m.y,m.z,vx,rnd(-.4,.6),vz,rnd(.25,.45),dl/sp*rnd(.9,1.25))}
    if(Math.random()<dt*30)emet(fumee,tx+rnd(-.2,.2),.5,tz+rnd(-.2,.2),rnd(-.3,.3),.9,rnd(-.3,.3),.6,1.6);feuL.position.set(mix(m.x,tx,.4),1,mix(m.z,tz,.4));feuL.intensity=6+Math.random()*3}
  anime(feu,dt,(s,i,a)=>{s.A[i]=a;s.S[i]*=1+dt*1.6;s.V[i*3+1]+=dt*1.5});anime(fumee,dt,(s,i,a)=>{s.A[i]=Math.sin(Math.PI*a)*.5;s.S[i]+=dt*.35});
  for(let i=brulures.length-1;i>=0;i--){const b=brulures[i],a=T-b.t;b.m.material.opacity=.6*clamp(1-(a-4)/4,0,1);if(a>8){sc.remove(b.m);b.m.material.dispose();brulures.splice(i,1)}}
  for(const s of scintille){s.userData.t+=dt;const k=s.userData.t/s.userData.d;if(k>1){s.userData.t=-Math.random()*1.5;placeEtincelle(s)}const o=k<0?0:Math.sin(k*Math.PI);s.material.opacity=o;s.scale.setScalar(.18*o+.01)}
  for(const t of torches){const f=1+Math.sin(T*13+t.ph)*.1+Math.sin(T*23+t.ph*2)*.07;t.l.intensity=.9*f;t.fl.scale.setScalar(.55*f)}
  orL.intensity=1.1+Math.sin(T*1.3)*.08;
  const sec=crache?.06:E==='grogne'?.025:0;cam.position.set((Math.random()-.5)*sec,H,(Math.random()-.5)*sec);
  R.render(sc,cam);c.clearRect(0,0,hud.width,hud.height);const W=hud.width,L=hud.height,s=Math.min(W,L);
  if(ph==='attente'){zzz(T);noms(T,list);salle(T)}
  else if(ph==='intro'){zzz(T);noms(T,list);const a=T-t0,k=Math.floor(a);panneau(W/2,L/2,s*.7,s*.42);texte('Chut… le dragon dort',W/2,L/2-s*.13,s*.055,'#ffcf50',s*.64);texte('Penchez doucement le téléphone pour avancer la main',W/2,L/2-s*.065,s*.024,'#fff',s*.64,600);
    texte('Prenez l’or, ramenez-le au coffre. S’il ouvre l’œil : on ne bouge plus !',W/2,L/2-s*.025,s*.022,'#fff',s*.64,600);if(a>1)cercle(k<4?String(4-k):'Go !',a-k,W/2,L/2+s*.08,s*.065);bandes('Chut… on avance tout doucement')}
  else if(ph==='jeu'){zzz(T);noms(T,list);const r=Math.max(0,Math.ceil(DUREE-(T-t0))),mn=Math.floor(r/60)+':'+String(r%60).padStart(2,'0');
    if(E==="eveil"){const k=.07+.05*Math.sin(T*8);c.fillStyle=`rgba(190,20,10,${k})`;c.fillRect(0,0,W,L);const g=c.createRadialGradient(W/2,L/2,s*.3,W/2,L/2,s*.85);g.addColorStop(0,'rgba(120,0,0,0)');g.addColorStop(1,'rgba(120,0,0,.55)');c.fillStyle=g;c.fillRect(0,0,W,L);
      bandes('IL OUVRE L’ŒIL ! NE BOUGEZ PLUS !','#fff','rgba(170,20,14,.9)')}
    else if(E==='grogne')bandes('Il grogne… figez-vous !','#ffd9a0','rgba(110,50,10,.85)');
    else bandes(mn+' · Le dragon dort… avancez tout doucement',r<=10?'#ffcf50':'#fff');
    if(T-t0<1.3)pastille('Allez-y… doucement !',W/2,L/2+s*.28,s*.04,'#1a1208','rgba(255,207,80,.94)')}
  else if(ph==='final'){noms(T,list);const k=.08+.06*Math.sin(T*10);c.fillStyle=`rgba(200,40,10,${k})`;c.fillRect(0,0,W,L);bandes('Le dragon se réveille ! Tout le monde recule !','#fff','rgba(170,20,14,.9)')}
  else if(ph==='fin'){noms(T,list);const g=[...jeu].sort((x,y)=>x.rang-y.rang)[0];
    for(const q of pluie){q.y+=q.v/60;q.r+=.1;c.save();c.translate(q.x,q.y%(L+30));c.scale(Math.abs(Math.cos(q.r))*q.w+.08,q.w);c.fillStyle='#f2b437';c.beginPath();c.arc(0,0,s*.012,0,TAU);c.fill();c.fillStyle='#ffe08a';c.beginPath();c.arc(-s*.003,-s*.003,s*.006,0,TAU);c.fill();c.restore()}
    tableau(T,g?'Le plus grand voleur : '+g.n+' !':'Bravo !');bandes('Bravo à tous ! Nouvelle partie dans '+Math.max(0,Math.ceil(12-(T-t0)))+' s')}
  requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);

/* ---------- boutons ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{audio();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('dr_code',code);for(const id of[...J.keys()])retire(id);jeu=[];phase('attente');departA=0;relais()};
GEOGAME.salon({ph:()=>ph,n:()=>humains().length,passe:'intro fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,DR,D,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},phase,get jeu(){return jeu},objets,avance(s){t0-=s;if(departA)departA-=s},brule};
}
