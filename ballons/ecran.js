/* Le ballon qui gonfle : l'écran projeté au sol, ou au mur et sur une télé, voir MUR (goûter sur la terrasse, vu de dessus, en plein jour).
   Chaque invité scanne le QR code, choisit un prénom et une couleur : son ballon l'attend au bord de l'image, juste devant lui.
   On secoue le téléphone pour pomper, le ballon grossit… et peut éclater à tout moment. « Je noue ! » met les centimètres à l'abri.
   3 manches : normale, ballons fragiles, puis la guêpe (points doublés). Tout tourne seul, sans personne à l'ordinateur. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur),$=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),FONT='system-ui,"Segoe UI",Roboto,sans-serif';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('bl_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('bl_code',code)}
const NMAX=12,BOTS=['Tonton','Mamie','Le clown'],S0=.08,DUREE=25,BILAN=6.5,cm=s=>Math.round(18+s*42);
const MANCHES=[{t:'Manche 1',s:'Gonflez sans faire éclater !',lim:[.5,1],x:1},{t:'Manche 2',s:'Ballons fragiles : doucement…',lim:[.3,.88],x:1},{t:'Manche 3',s:'Attention à la guêpe ! Points doublés',lim:[.5,1],x:2,guepe:1}];

/* ---------- joueurs et déroulé ---------- */
const J=new Map();let np=Math.random()*1000|0,ph='attente',t0=now(),departA=0,jeu=[],mi=0,plein=false,relaisOk=-1;
function now(){return performance.now()/1000}
function retire(id){const p=J.get(id);if(p&&p.v)detruit(p.v);J.delete(id)}
function humains(){return[...J.values()].filter(p=>!p.bot)}
function couleurLibre(c,id){const prises=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function nettoieNom(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Ballon'}
function nouveau(id,n,c,bot){return{id,n,c,E:0,h:[],rate:0,cr:0,vu:now(),arr:now(),bot,s:S0,L:1,w:.08,etat:0,gr:false,tot:0,pm:0,res:[],rang:0,nq:0,part:false}}
function recoit(t,m){if(!m||typeof m.id!=='string'||m.id.length>12)return;let p=J.get(m.id);const T=now();
  if(!p){if(humains().length>=NMAX){plein=true;return}p=nouveau(m.id,nettoieNom(m.n),couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),false);J.set(m.id,p);coin();if(ph==='attente'&&departA&&departA-T<8)departA=T+8}
  p.vu=T;if(typeof m.n==='string')p.n=nettoieNom(m.n);if(m.c!==p.cDem&&!p.part){p.cDem=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}
  if(typeof m.nq==='number')p.nq=m.nq|0;
  const e=+m.e;if(isFinite(e)){if(e<p.E-1)p.h=[];p.E=e;p.h.push([T,e]);while(p.h.length>2&&p.h[0][0]<T-.7)p.h.shift()}}
function majRythme(p,dt){if(p.bot){p.rate+=(p.cr-p.rate)*Math.min(1,dt*3);return}
  const h=p.h,r=h.length>1&&h[h.length-1][0]>now()-.9?(h[h.length-1][1]-h[0][1])/Math.max(.25,h[h.length-1][0]-h[0][0]):0;p.rate+=(r-p.rate)*Math.min(1,dt*5)}

function phase(n){ph=n;t0=now();if(n==='intro')manche();if(n==='gonfle')trompette();if(n==='bilan'){classe();carillon()}if(n==='fin'){classe();fanfare();fete()}diffuse(true)}
function partie(){for(const[id,p]of J)if(p.bot)retire(id);const H=humains().sort((a,b)=>a.arr-b.arr).slice(0,NMAX);
  let k=0;while(H.length<3){const p=nouveau('bot'+k,BOTS[k],couleurLibre(0,'bot'+k),true);p.arr=now()+k;J.set(p.id,p);H.push(p);k++}
  for(const p of J.values()){p.part=H.includes(p);p.tot=0;p.res=[];p.rang=0}jeu=H;mi=0;np++;sol.vide();phase('intro')}
function manche(){const M=MANCHES[mi];for(const p of jeu){if(p.v&&p.etat===1)envole(p);p.s=S0;p.L=rnd(...M.lim);p.w=rnd(.04,.12);p.etat=0;p.gr=false;p.pm=0;p.cible=rnd(.3,.85);p.tN=0;p.cr=0}gp.reset()}
function classe(){[...jeu].sort((a,b)=>b.tot-a.tot).forEach((p,i)=>p.rang=i+1)}
function noue(p,auto){if(p.etat)return;p.etat=1;const M=MANCHES[mi];p.res[mi]=cm(p.s);p.pm=cm(p.s)*M.x;p.tot+=p.pm;p.gr=false;
  if(p.v){const v=p.v;v.tNoue=now();flotte(p,'+'+p.pm+(M.x>1?' (×2)':''),'#fff','rgba(24,120,60,.9)')}if(!auto)sonNoue()}
function eclate(p,cause){if(p.etat)return;p.etat=2;p.res[mi]=0;p.pm=0;p.gr=false;const v=p.v;if(!v)return;
  const col=lin(COULEURS[p.c][1]);boum(v.cx,v.cy,v.cz,v.R,col);flotte(p,cause==='guepe'?'Piqué !':'BOUM !','#fff','rgba(200,30,26,.92)',1.3);sonBoum()}
function tick(dt){const T=now();
  for(const p of J.values())majRythme(p,dt);
  if(ph==='attente'){for(const[id,p]of J)if(!p.bot&&T-p.vu>9)retire(id);const n=humains().length;plein=n>=NMAX;
    if(n===0)departA=0;else{if(!departA)departA=T+(n>=2?20:30);if(n>=2&&departA-T>20)departA=T+20}if(departA&&T>=departA&&n>0)partie()}
  else if(ph==='intro'){const k=Math.ceil(4-(T-t0));if(k!==tick.k){tick.k=k;if(k>0&&k<4)bip(k)}if(T-t0>=4)phase('gonfle')}
  else if(ph==='gonfle'){const a=T-t0,M=MANCHES[mi];
    for(const p of jeu){if(p.etat)continue;
      if(p.bot){if(p.s<p.cible)p.cr=9+Math.sin(T*2+p.arr)*3;else{p.cr=0;if(!p.tN)p.tN=T+rnd(.3,1.4);if(T>p.tN)p.nq=np*10+mi+1}if(gp.cible===p&&gp.etat!=='loin'&&Math.random()<dt*.8)p.nq=np*10+mi+1}
      if(p.nq===np*10+mi+1){noue(p);continue}
      const f=clamp(p.rate/16,0,1);if(f>.06)p.s+=.075*Math.pow(f,.8)*dt;else p.s=Math.max(S0,p.s-.012*dt);
      p.gr=p.s>p.L-p.w;if(p.s>=p.L){p.s=p.L;eclate(p)}}
    if(M.guepe)gp.tick(T,dt,a);
    if(jeu.every(p=>p.etat)||a>=DUREE){for(const p of jeu)if(!p.etat)noue(p,true);phase('bilan')}}
  else if(ph==='bilan'){if(T-t0>=BILAN){if(mi<2){mi++;phase('intro')}else phase('fin')}}
  else if(ph==='fin'){if(T-t0>12){departA=humains().length?T+8:0;phase('attente')}}
  diffuse(false)}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<.2)return;derDiff=T;
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu,
    t=ph==='attente'?(departA?departA-T:0):ph==='intro'?4-(T-t0):ph==='gonfle'?DUREE-(T-t0):ph==='bilan'?BILAN-(T-t0):12-(T-t0),
    m={ph,t:+t.toFixed(1),mi,q:np*10+mi+1,n:humains().length,plein,gp:gp.etat!=='loin'&&gp.cible?gp.cible.id:'',j:list.map(p=>[p.id,p.n,p.c,p.etat,cm(p.s),p.pm,p.tot,p.rang,p.gr?1:0])};
  const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+'/e',s,{qos:0})}

/* ---------- relais : l'écran écoute sur tous les relais à la fois ---------- */
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,(e)=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}
relais();

/* ---------- sons (après un clic sur « Plein écran et son ») ---------- */
let ac=null,sortie=null,bruitB=null,bz=null,derPff=0,derCouine=0;
function audio(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.6;sortie.connect(k).connect(ac.destination);
  bruitB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.value=205;l.frequency.value=31;lg.gain.value=14;l.connect(lg).connect(o.frequency);
  f.type='bandpass';f.frequency.value=950;f.Q.value=.9;g.gain.value=0;o.connect(f).connect(g).connect(sortie);o.start();l.start();bz={o,g}}catch(e){ac=null}}
function ton(type,f,t,d,v,f2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(sortie);o.start(t);o.stop(t+d+.02)}
function souffle(t,d,v,f0,f1,type){if(!ac)return;const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruitB;b.loop=true;f.type=type||'bandpass';f.Q.value=1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.02,d*.2));g.gain.exponentialRampToValueAtTime(.0005,t+d);b.connect(f).connect(g).connect(sortie);b.start(t,Math.random()*.5);b.stop(t+d+.05)}
function coin(){if(!ac)return;const t=ac.currentTime;ton('sine',700,t,.12,.08,1100);ton('sine',1100,t+.1,.14,.07,1500)}
function bip(k){if(!ac)return;ton('triangle',k>1?660:880,ac.currentTime,.18,.1)}
function pff(f){if(!ac)return;const T=now();if(T-derPff<.07)return;derPff=T;souffle(ac.currentTime,.13,.03+.04*f,1500,600)}
function couine(){if(!ac)return;const T=now();if(T-derCouine<.18)return;derCouine=T;const t=ac.currentTime,f=rnd(650,1100);ton('sine',f,t,.14,.05,f*rnd(.6,1.5));ton('square',f*2,t,.08,.012,f*1.7)}
function sonNoue(){if(!ac)return;const t=ac.currentTime;ton('sine',900,t,.07,.07,1400);ton('sine',1200,t+.08,.07,.07,1700);ton('triangle',520,t+.17,.12,.1,260);ton('triangle',1319,t+.22,.35,.05)}
function sonBoum(){if(!ac)return;const t=ac.currentTime;souffle(t,.09,.95,4000,2500,'highpass');ton('sine',150,t,.28,.55,38);ton('triangle',90,t,.2,.25,40);souffle(t+.04,1.3,.07,7000,2600)}
function trompette(){if(!ac)return;const t=ac.currentTime;ton('sawtooth',466,t,.55,.09,494);ton('square',470,t,.55,.04,498);souffle(t,.5,.05,1800,3200)}
function carillon(){if(!ac)return;const t=ac.currentTime;[784,988,1175].forEach((f,i)=>ton('triangle',f,t+i*.1,.5,.08))}
function fanfare(){if(!ac)return;const t=ac.currentTime;[[523,0],[659,.15],[784,.3],[1047,.45],[784,.7],[1047,.85]].forEach(([f,d])=>{ton('triangle',f,t+d,.35,.12);ton('square',f/2,t+d,.2,.03)})}
function toc(){if(!ac)return;const t=ac.currentTime;ton('square',1400,t,.05,.06,900);ton('sine',300,t,.1,.1,200)}
/* musique de la fête : glockenspiel, ukulélé et contrebasse, originale, en fa majeur. Elle s'accélère dans les 8 dernières secondes. */
let mPas=-1;const MEL=[72,69,72,77,76,72,74,-1,70,74,77,74,72,-1,69,-1,72,69,72,77,79,77,76,74,72,74,76,77,72,-1,-1,-1],ACC=[[53,57,60],[53,57,60],[58,62,65],[60,64,67],[53,57,60],[50,53,57],[58,62,65],[60,64,67]];
function musique(){if(!ac||ph!=='gonfle')return;const a=now()-t0,vite=a>DUREE-8,st=60/(vite?150:118)/2,pos=Math.floor(a/st);if(pos===mPas)return;mPas=pos;const t=ac.currentTime+.03,bar=(pos>>3)%8,q=pos%8,A=ACC[bar],mf=m=>440*2**((m-69)/12);
  if(q%4===0)ton('triangle',mf(A[0]-12),t,st*1.7,.17);if(q%4===2)ton('triangle',mf(A[2]-24),t,st*1.5,.13);
  if(q%2===1){A.forEach((n,i)=>ton('triangle',mf(n),t+i*.012,st*.9,.03))}if(q===2||q===6)souffle(t,.07,.13,1600,1100);
  const n=MEL[pos%32];if(n>0){ton('sine',mf(n+12),t,.6,.05);ton('sine',mf(n+12)*4.2,t,.12,.012)}if(vite&&q%2===0)ton('square',1900,t,.03,.025)}

/* ---------- rendu 3D ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),Lw=10,H=14,cam=new THREE.PerspectiveCamera(40,1,4,60);cam.up.set(0,0,-1);
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),BLANC=new THREE.Color(1,1,1),SUN=new THREE.Vector3(-.45,.82,-.36).normalize(),OMB=[-SUN.x/SUN.y,-SUN.z/SUN.y];
sc.add(new THREE.HemisphereLight(lin(0xdfeeff),lin(0x8a6a48),.28));const sun=new THREE.DirectionalLight(lin(0xfff0d8),2.5);sun.position.copy(SUN).multiplyScalar(30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;
Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:70});sun.shadow.camera.updateProjectionMatrix();sc.add(sun);
const tex=(cv,rep,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t},
  toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
/* reflets : un ciel d'été en panorama, pour le brillant du latex */
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5f97d6');g.addColorStop(.45,'#cfe2f0');g.addColorStop(.5,'#e9e4d8');g.addColorStop(.56,'#9a8060');g.addColorStop(1,'#6a5236');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){x.fillStyle='rgba(255,255,255,.5)';x.beginPath();x.ellipse(Math.random()*w,30+Math.random()*70,30+Math.random()*50,8+Math.random()*10,0,0,TAU);x.fill()}
  const s=x.createRadialGradient(w*.36,h*.18,0,w*.36,h*.18,26);s.addColorStop(0,'#fff');s.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=s;x.fillRect(0,0,w,h)});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
function relief(cv,k){const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data,o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d'),im=x.createImageData(w,h),d=im.data,L=i=>(src[i*4]*.3+src[i*4+1]*.59+src[i*4+2]*.11)/255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=L(j*w+(i+1)%w)-L(j*w+(i-1+w)%w),b=L(((j+1)%h)*w+i)-L(((j-1+h)%h)*w+i),nx=-a*k,ny=-b*k,l=Math.hypot(nx,ny,1),q=(j*w+i)*4;d[q]=(nx/l*.5+.5)*255;d[q+1]=(-ny/l*.5+.5)*255;d[q+2]=(1/l*.5+.5)*255;d[q+3]=255}
  x.putImageData(im,0,0);return o}
const planches=toile(1024,1024,(x,w,h)=>{const P=8,ph=h/P;
  for(let k=0;k<P;k++){const y0=k*ph,hu=26+Math.random()*8,sa=30+Math.random()*12,li=36+Math.random()*10,cut=Math.random()*w;
    x.fillStyle=`hsl(${hu},${sa}%,${li}%)`;x.fillRect(0,y0,w,ph);x.fillStyle=`hsla(${hu+5},${sa}%,${li-8}%,.3)`;x.fillRect(cut,y0,w-cut,ph);
    for(let i=0;i<34;i++){x.fillStyle=`hsla(${hu},${sa}%,${li+(Math.random()-.5)*14}%,.25)`;x.fillRect(Math.random()*w,y0,40+Math.random()*200,ph)}
    for(let i=0;i<80;i++){const yy=y0+5+Math.random()*(ph-10),am=Math.random()*2.5,cy=1+Math.floor(Math.random()*4),phs=Math.random()*6;x.strokeStyle=`hsla(${hu-4},${sa+8}%,${li-12-Math.random()*12}%,${.12+Math.random()*.3})`;x.lineWidth=.5+Math.random()*1.4;x.beginPath();x.moveTo(0,yy+Math.sin(phs)*am);for(let X=16;X<=w;X+=16)x.lineTo(X,yy+Math.sin(X/w*TAU*cy+phs)*am);x.stroke()}
    if(Math.random()<.7){const kx=Math.random()*w,ky=y0+14+Math.random()*(ph-28);for(let r=12;r>1;r-=2){x.strokeStyle=`hsla(${hu-6},${sa+10}%,${li-18}%,.35)`;x.lineWidth=1.2;x.beginPath();x.ellipse(kx,ky,r*2.6,r,0,0,TAU);x.stroke()}x.fillStyle=`hsla(${hu-8},40%,${li-24}%,.7)`;x.beginPath();x.ellipse(kx,ky,6,3,0,0,TAU);x.fill()}
    x.fillStyle='#1c130b';x.fillRect(cut-1.5,y0,3,ph);
    for(const sx of[cut-12,cut+12,(cut+w/2)%w])for(const sy of[y0+ph*.25,y0+ph*.75]){x.fillStyle='rgba(30,26,22,.85)';x.beginPath();x.arc(sx,sy,3.4,0,TAU);x.fill();x.fillStyle='rgba(160,150,140,.5)';x.beginPath();x.arc(sx-.8,sy-.8,1.4,0,TAU);x.fill()}}
  for(let k=0;k<=P;k++){const y=k*ph;const g=x.createLinearGradient(0,y-4,0,y+4);g.addColorStop(0,'rgba(20,13,8,0)');g.addColorStop(.35,'#160f08');g.addColorStop(.65,'#160f08');g.addColorStop(1,'rgba(20,13,8,0)');x.fillStyle=g;x.fillRect(0,y-4,w,8)}
  for(let i=0;i<40;i++){const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(90,80,70,.12)');g.addColorStop(1,'rgba(90,80,70,0)');x.save();x.translate(Math.random()*w,Math.random()*h);x.scale(60+Math.random()*120,20+Math.random()*40);x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()}});
const TX={
  bois:tex(planches,1),boisN:tex(relief(planches,3.2),1,false),
  rond:tex(toile(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),0,false),
  gateauC:tex(toile(1024,128,(x,w,h)=>{x.fillStyle='#4a2a18';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=16){x.fillStyle='rgba(255,220,190,.06)';x.fillRect(i,0,7,h)}
    for(let i=0;i<w;i+=20){for(const y of[14,h-12]){const g=x.createRadialGradient(i+10,y-3,1,i+10,y,10);g.addColorStop(0,'#fffaf0');g.addColorStop(1,'#e8d8c4');x.fillStyle=g;x.beginPath();x.arc(i+10,y,9,0,TAU);x.fill()}}
    for(let i=0;i<w;i+=48){x.fillStyle=['#e8423a','#ffd23a','#3fbf5a','#3a7be8'][i/48%4];x.beginPath();x.arc(i+24,h*.5,6,0,TAU);x.fill()}})),
  gateauD:tex(toile(512,512,(x,w,h)=>{const gg=x.createRadialGradient(230,220,10,256,256,260);gg.addColorStop(0,'#5e3620');gg.addColorStop(1,'#3a1f10');x.fillStyle=gg;x.fillRect(0,0,w,h);for(let r=250;r>222;r-=7){x.strokeStyle='rgba(30,14,6,.5)';x.lineWidth=3;x.beginPath();x.arc(256,256,r,0,TAU);x.stroke()}
    for(let i=0;i<36;i++){const a=i/36*TAU;const g=x.createRadialGradient(256+Math.cos(a)*236,256+Math.sin(a)*236,1,256+Math.cos(a)*236,256+Math.sin(a)*236,15);g.addColorStop(0,'#fffaf0');g.addColorStop(1,'#e6d2bc');x.fillStyle=g;x.beginPath();x.arc(256+Math.cos(a)*236,256+Math.sin(a)*236,14,0,TAU);x.fill()}
    for(let i=0;i<260;i++){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*200;x.save();x.translate(256+Math.cos(a)*r,256+Math.sin(a)*r);x.rotate(Math.random()*6);x.fillStyle=['#e8423a','#3a7be8','#ffd23a','#3fbf5a','#ff7ac0','#9a5ae8'][i%6];x.fillRect(-5,-1.6,10,3.2);x.restore()}})),
  bougie:tex(toile(64,128,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);x.fillStyle='#000';for(let i=-8;i<12;i++){x.beginPath();x.moveTo(0,i*16);x.lineTo(w,i*16+40);x.lineTo(w,i*16+48);x.lineTo(0,i*16+8);x.fill()}}),1,false),
  rayures:tex(toile(32,256,(x,w,h)=>{x.fillStyle='#f2c20f';x.fillRect(0,0,w,h);x.fillStyle='#1d1608';for(const[a,b]of[[0,40],[78,104],[134,158],[186,206],[226,256]])x.fillRect(0,a,w,b-a)})),
  aile:tex(toile(128,48,(x,w,h)=>{x.fillStyle='rgba(225,235,240,.55)';x.beginPath();x.ellipse(64,24,62,20,0,0,TAU);x.fill();x.strokeStyle='rgba(60,50,40,.55)';x.lineWidth=1.3;for(let i=0;i<5;i++){x.beginPath();x.moveTo(4,24);x.quadraticCurveTo(60,8+i*8,124,12+i*6);x.stroke()}}),0,false),
  pois:tex(toile(128,128,(x,w,h)=>{x.fillStyle='#2f6fd0';x.fillRect(0,0,w,h);x.fillStyle='#fff';for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.beginPath();x.arc(i*32+16+(j%2)*16,j*32+16,7,0,TAU);x.fill()}}),1),
  cornet:tex(toile(128,128,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#ffd23a':'#e8423a';x.fillRect(i*16,0,16,h)}x.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<30;i++){x.beginPath();x.arc(Math.random()*w,Math.random()*h,2.5,0,TAU);x.fill()}}),1),
  gobelet:tex(toile(128,64,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=16){x.fillStyle='#3fbf5a';x.fillRect(i,0,8,h)}}),1)};
TX.bougie.repeat.set(1,1);

/* ---------- terrasse, gâteau-chrono, décor ---------- */
const solM=new THREE.MeshStandardMaterial({map:TX.bois,normalMap:TX.boisN,normalScale:new THREE.Vector2(.9,.9),roughness:.78,envMapIntensity:.5});
const solMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),solM);solMesh.rotation.x=-Math.PI/2;solMesh.receiveShadow=true;sc.add(solMesh);
/* feuillage hors champ : son ombre tachetée tombe sur un coin de la terrasse */
{const cv=toile(512,512,(x,w,h)=>{for(let i=0;i<900;i++){const a=Math.random()*TAU,r=Math.pow(Math.random(),.6)*240;x.fillStyle='#fff';x.save();x.translate(256+Math.cos(a)*r,256+Math.sin(a)*r);x.rotate(Math.random()*6);x.beginPath();x.ellipse(0,0,14+Math.random()*10,6+Math.random()*4,0,0,TAU);x.fill();x.restore()}}),t=tex(cv,0,false);
  const m=new THREE.MeshBasicMaterial({alphaMap:t,transparent:true,alphaTest:.5,side:THREE.DoubleSide,colorWrite:false,depthWrite:false});
  for(const[px,pz,s]of[[-9.2,-6.4,6.5],[-7.6,-8.4,5],[-10.6,-3.6,4.5]]){const f=new THREE.Mesh(new THREE.PlaneGeometry(s,s),m);f.rotation.x=-Math.PI/2;f.rotation.z=Math.random()*6;f.position.set(px,5.6,pz);f.castShadow=true;
    f.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaMap:t,alphaTest:.5});sc.add(f)}}
const gateau=new THREE.Group();sc.add(gateau);const bougies=[];
{const add=(geo,mat,x,y,z,par=gateau)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;par.add(o);return o};
  add(new THREE.CylinderGeometry(.86,.78,.04,64),new THREE.MeshPhysicalMaterial({color:0xf4f4f2,roughness:.25,clearcoat:1}),0,.02,0);
  add(new THREE.CylinderGeometry(.62,.62,.34,64,1,true),new THREE.MeshPhysicalMaterial({map:TX.gateauC,roughness:.45,clearcoat:.6}),0,.21,0);
  const dessus=new THREE.CircleGeometry(.62,64);dessus.rotateX(-Math.PI/2);add(dessus,new THREE.MeshPhysicalMaterial({map:TX.gateauD,roughness:.35,clearcoat:.8,clearcoatRoughness:.2}),0,.38,0);
  const fr=new THREE.MeshPhysicalMaterial({color:lin(0xd0202a),roughness:.3,clearcoat:.8}),fe=new THREE.MeshStandardMaterial({color:lin(0x3f8a2a),roughness:.7}),gF=new THREE.SphereGeometry(.055,16,12),gV=new THREE.ConeGeometry(.04,.03,6);gF.scale(1,.8,1.25);
  for(let i=0;i<10;i++){const a=(i+.5)/10*TAU;add(gF,fr,Math.cos(a)*.53,.41,Math.sin(a)*.53).rotation.y=-a;add(gV,fe,Math.cos(a)*.53,.45,Math.sin(a)*.53)}
  const gB=new THREE.CylinderGeometry(.045,.045,.3,16),gM=new THREE.SphereGeometry(.04,12,10),flM=new THREE.MeshBasicMaterial({color:0xfff4d0}),hal=new THREE.SpriteMaterial({map:TX.rond,color:lin(0xff8a20),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});gM.scale(1,2,1);
  for(let i=0;i<12;i++){const a=i/12*TAU-Math.PI/2,x=Math.cos(a)*.4,z=Math.sin(a)*.4,col=['#ff7ac0','#3a7be8','#ffd23a','#3fbf5a','#9a5ae8','#ff8f2a'][i%6];
    const b=add(gB,new THREE.MeshStandardMaterial({map:TX.bougie,color:lin(col),roughness:.6}),x,.53,z);const fl=add(gM,flM,x,.75,z);fl.castShadow=false;const h=new THREE.Sprite(hal);h.scale.set(.24,.24,1);h.position.set(x,.76,z);gateau.add(h);bougies.push({b,fl,h,on:true,x,z})}}
const decor=new THREE.Group();sc.add(decor);
/* ---------- ballon : forme en goutte (tour), pompe, tuyau, ruban ---------- */
const GB={ballon:(()=>{const P=[[0,0],[.08,.02],[.11,.07],[.1,.14],[.055,.2],[.065,.3],[.15,.45],[.4,.63],[.67,.86],[.88,1.13],[.98,1.4],[1,1.6],[.96,1.85],[.84,2.08],[.64,2.28],[.4,2.42],[.16,2.5],[0,2.52]].map(([r,y])=>new THREE.Vector2(r,y));
    const g=new THREE.LatheGeometry(new THREE.SplineCurve(P).getPoints(70),56);g.computeVertexNormals();return g})(),
  baril:new THREE.CylinderGeometry(.065,.065,.62,20).rotateZ(Math.PI/2),embout:new THREE.CylinderGeometry(.075,.075,.05,20).rotateZ(Math.PI/2),tige:new THREE.CylinderGeometry(.014,.014,.42,8).rotateZ(Math.PI/2),
  poignee:new THREE.CapsuleGeometry(.035,.22,6,12).rotateX(Math.PI/2),
  tuyau:new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.34,.07,-.4],[-.47,.04,-.28],[-.38,.03,-.09],[-.16,.05,-.01],[-.03,.09,0],[0,.1,.02]].map(a=>new THREE.Vector3(...a))),40,.018,8),
  ruban:new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(60)].map((_,i)=>{const t=i/59;return new THREE.Vector3(.16*t+.07*Math.sin(t*17),t<.06?.1-t*1.4:.014,-.03-.78*t+.05*Math.cos(t*17))})),160,.009,6),
  reste:new THREE.SphereGeometry(.06,12,8).scale(1,.6,1.5),plan:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
const plastM=new THREE.MeshPhysicalMaterial({color:lin(0x9fb3c2),roughness:.32,clearcoat:.6}),noirM=new THREE.MeshStandardMaterial({color:lin(0x2a2e33),roughness:.5}),metalM=new THREE.MeshStandardMaterial({color:0xd8dce0,metalness:.9,roughness:.25}),
  tuyauM=new THREE.MeshPhysicalMaterial({color:lin(0x404850),roughness:.3,clearcoat:.8}),rubanM=new THREE.MeshStandardMaterial({color:lin(0xe8b84a),metalness:.85,roughness:.28});
function visuel(p){const base=lin(COULEURS[p.c][1]),g=new THREE.Group(),m=new THREE.MeshPhysicalMaterial({color:base.clone(),roughness:.3,clearcoat:.85,clearcoatRoughness:.14,envMapIntensity:1.2}),pm=new THREE.MeshPhysicalMaterial({color:base.clone(),roughness:.35,clearcoat:.5}),
  add=(geo,mat,x,y,z,par)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};
  const corps=add(GB.ballon,m,0,.1,0,g),pompe=new THREE.Group();pompe.position.z=-.4;g.add(pompe);
  add(GB.baril,plastM,0,.07,0,pompe);add(GB.embout,noirM,-.31,.07,0,pompe);add(GB.embout,noirM,.31,.07,0,pompe);const tige=add(GB.tige,metalM,.5,.07,0,pompe),poig=add(GB.poignee,pm,.72,.07,0,pompe);
  const tuyau=add(GB.tuyau,tuyauM,0,0,0,g),ruban=add(GB.ruban,rubanM,0,0,0,g),reste=add(GB.reste,m,0,.05,.05,g);ruban.visible=reste.visible=false;
  const lum=new THREE.Mesh(GB.plan,new THREE.MeshBasicMaterial({map:TX.rond,color:base.clone(),transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));lum.renderOrder=2;sc.add(lum);sc.add(g);
  return{g,corps,m,pm,tige,poig,tuyau,ruban,reste,lum,base,ci:p.c,ph:0,sA:S0,R:.3,cx:0,cy:0,cz:0,spot:null,k0:0}}
function detruit(v){sc.remove(v.g);sc.remove(v.lum);v.m.dispose();v.pm.dispose();v.lum.material.dispose()}
function teinte(v,ci){v.ci=ci;v.base.copy(lin(COULEURS[ci][1]));v.pm.color.copy(v.base);v.lum.material.color.copy(v.base)}

/* ---------- confettis et lambeaux de latex (restent sur la terrasse), onde de choc, éclair ---------- */
function pool(N,geo,mat,colFn){const m=new THREE.InstancedMesh(geo,mat,N),cc=new THREE.Color();for(let i=0;i<N;i++){m.setColorAt(i,cc.copy(colFn(i)));m.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0))}m.castShadow=true;m.receiveShadow=true;sc.add(m);
  return{m,N,i:0,P:new Float32Array(N*3),V:new Float32Array(N*3),A:new Float32Array(N*3),W:new Float32Array(N*3),S:new Uint8Array(N),vol:0}}
const VIVES=[0xe8423a,0x3a7be8,0xffd23a,0x3fbf5a,0xff7ac0,0xff8f2a,0x9a5ae8,0x2ec8c0,0xffffff];
const confs=pool(3200,new THREE.PlaneGeometry(.085,.05),new THREE.MeshStandardMaterial({roughness:.55,side:THREE.DoubleSide,envMapIntensity:.6}),i=>lin(VIVES[i%VIVES.length]));
const lambs=pool(420,new THREE.SphereGeometry(.11,5,3,0,1.3,0,1),new THREE.MeshPhysicalMaterial({roughness:.3,clearcoat:.7,side:THREE.DoubleSide}),()=>new THREE.Color(1,1,1));
const o3=new THREE.Object3D(),c3=new THREE.Color();
function pose(pl,i,poser){const k=i*3;o3.position.set(pl.P[k],pl.P[k+1],pl.P[k+2]);o3.rotation.set(pl.A[k],pl.A[k+1],pl.A[k+2]);o3.scale.setScalar(1);o3.updateMatrix();pl.m.setMatrixAt(i,o3.matrix)}
function lance(pl,x,y,z,vx,vy,vz,col){const i=pl.i;pl.i=(pl.i+1)%pl.N;const k=i*3;pl.P.set([x,y,z],k);pl.V.set([vx,vy,vz],k);pl.A.set([Math.random()*6,Math.random()*6,Math.random()*6],k);pl.W.set([rnd(-14,14),rnd(-14,14),rnd(-14,14)],k);pl.S[i]=1;if(col){pl.m.setColorAt(i,col);pl.m.instanceColor.needsUpdate=true}pose(pl,i)}
function anime(pl,dt,g,frein,flotte){let n=0;for(let i=0;i<pl.N;i++){if(!pl.S[i])continue;n++;const k=i*3,P=pl.P,V=pl.V;V[k+1]-=g*dt;const e=Math.exp(-frein*dt);V[k]*=e;V[k+2]*=e;if(flotte&&V[k+1]<-1.3)V[k+1]=-1.3;
    P[k]+=V[k]*dt+(flotte?Math.sin(now()*7+i)*.3*dt:0);P[k+1]+=V[k+1]*dt;P[k+2]+=V[k+2]*dt;for(let a=0;a<3;a++)pl.A[k+a]+=pl.W[k+a]*dt;
    if(P[k+1]<=.004&&V[k+1]<0){P[k+1]=.003+(i%50)*.00006;pl.A[k]=-Math.PI/2+rnd(-.15,.15);pl.A[k+1]=0;pl.A[k+2]=Math.random()*6;pl.S[i]=0}pose(pl,i)}
  if(n||pl.vol)pl.m.instanceMatrix.needsUpdate=true;pl.vol=n}
const sol={vide(){for(const pl of[confs,lambs]){for(let i=0;i<pl.N;i++){pl.S[i]=0;pl.m.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0))}pl.m.instanceMatrix.needsUpdate=true}semis()}};
function semis(){for(let k=0;k<420;k++){const x=rnd(-Ww/2,Ww/2),z=rnd(-Lw/2,Lw/2);if(Math.hypot(x,z)<1)continue;const i=confs.i;confs.i=(i+1)%confs.N;const q=i*3;confs.P.set([x,.003+(i%50)*.00006,z],q);confs.A.set([-Math.PI/2,0,Math.random()*6],q);confs.S[i]=0;pose(confs,i)}confs.m.instanceMatrix.needsUpdate=true}
const anneaux=[...Array(4)].map(()=>{const r=new THREE.Mesh(new THREE.RingGeometry(.86,1,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));r.renderOrder=3;sc.add(r);return{r,t:9}}),
  eclairs=[...Array(3)].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.rond,color:0xffffff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));sc.add(s);return{s,t:9}});
let ia=0,secousse=0;
/* fumée des bougies et petites bouffées d'air */
const NP=600,pg=new THREE.BufferGeometry(),pP=new Float32Array(NP*3),pS=new Float32Array(NP),pA=new Float32Array(NP),pV=new Float32Array(NP*3),pL=new Float32Array(NP),pT=new Float32Array(NP).fill(9);let pi=0;
pg.setAttribute('position',new THREE.BufferAttribute(pP,3));pg.setAttribute('aS',new THREE.BufferAttribute(pS,1));pg.setAttribute('aA',new THREE.BufferAttribute(pA,1));
const pM=new THREE.ShaderMaterial({uniforms:{tM:{value:TX.rond},uPx:{value:500}},transparent:true,depthWrite:false,
  vertexShader:'attribute float aS,aA;uniform float uPx;varying float vA;void main(){vA=aA;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aS*uPx/-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D tM;varying float vA;void main(){float a=texture2D(tM,gl_PointCoord).a*vA;gl_FragColor=vec4(vec3(.86,.86,.84)*a,a);}',blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
const pts=new THREE.Points(pg,pM);pts.frustumCulled=false;pts.renderOrder=4;sc.add(pts);
function fume(x,y,z,vx,vy,vz,s,l){const i=pi;pi=(pi+1)%NP;pP.set([x,y,z],i*3);pV.set([vx,vy,vz],i*3);pS[i]=s;pL[i]=l;pT[i]=0}
function boum(x,y,z,Rb,col){const cl=col.clone(),cc=new THREE.Color();
  for(let k=0;k<380;k++){const a=Math.random()*TAU,u=rnd(-1,1),q=Math.sqrt(1-u*u),sp=rnd(2,7),r=Rb*Math.random();const j=Math.random();cc.copy(j<.55?cl:j<.75?cl.clone().lerp(BLANC,.5):lin(VIVES[Math.random()*VIVES.length|0]));
    lance(confs,x+Math.cos(a)*q*r,y+u*r*.6,z+Math.sin(a)*q*r,Math.cos(a)*q*sp,Math.abs(u)*sp*.6+rnd(1.5,4),Math.sin(a)*q*sp,cc)}
  for(let k=0;k<28;k++){const a=Math.random()*TAU,sp=rnd(2,6.5);lance(lambs,x+Math.cos(a)*Rb*.6,y,z+Math.sin(a)*Rb*.6,Math.cos(a)*sp,rnd(1,4),Math.sin(a)*sp,cl)}
  const A=anneaux[ia++%4];A.t=0;A.R=Rb;A.r.position.set(x,.02,z);const E=eclairs[ia%3];E.t=0;E.R=Rb;E.s.position.set(x,y,z);secousse=Math.min(1,secousse+.6);traits.push({x,y,z,t:now(),R:Rb})}
const traits=[];
/* ---------- la guêpe (manche 3) ---------- */
const gpG=(()=>{const g=new THREE.Group(),c=new THREE.Group(),noir=new THREE.MeshPhysicalMaterial({color:lin(0x1d1610),roughness:.45,clearcoat:.5}),jaune=new THREE.MeshPhysicalMaterial({color:lin(0xe8b80c),roughness:.4,clearcoat:.6}),
  ab=new THREE.SphereGeometry(1,28,18);ab.rotateX(Math.PI/2);const add=(geo,mat,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;c.add(o);return o};
  add(ab,new THREE.MeshPhysicalMaterial({map:TX.rayures,roughness:.4,clearcoat:.6}),0,0,.14,.075,.065,.14);add(new THREE.SphereGeometry(1,20,14),noir,0,.005,0,.062,.058,.07);add(new THREE.SphereGeometry(1,20,14),jaune,0,0,-.1,.05,.045,.045);
  const oe=new THREE.SphereGeometry(1,12,10);add(oe,noir,.03,.012,-.12,.022,.03,.025);add(oe,noir,-.03,.012,-.12,.022,.03,.025);add(new THREE.ConeGeometry(.012,.06,8).rotateX(Math.PI/2),noir,0,0,.3,1,1,1);
  const am=new THREE.MeshBasicMaterial({map:TX.aile,transparent:true,depthWrite:false,side:THREE.DoubleSide}),ag=new THREE.PlaneGeometry(.24,.09);ag.translate(.12,0,0);ag.rotateX(-Math.PI/2);const ailes=[];
  for(const s of[1,-1])for(const d of[0,1]){const w=new THREE.Mesh(ag,am);w.position.set(0,.05,-.01+d*.035);w.rotation.y=s>0?(d?-.35:-.1):Math.PI+(d?.35:.1);w.renderOrder=5;c.add(w);ailes.push({w,s})}
  c.scale.setScalar(1.7);g.add(c);g.visible=false;sc.add(g);g.userData.ailes=ailes;return g})();
const gp={etat:'loin',cible:null,n:0,tn:0,t:0,pos:new THREE.Vector3(),vel:new THREE.Vector3(),ang:0,
  reset(){this.etat='loin';this.cible=null;this.n=0;this.tn=4;gpG.visible=false},
  tick(T,dt,a){const s=this;
    if(s.etat==='loin'){if(a>s.tn&&s.n<3&&a<DUREE-4){const c=jeu.filter(p=>!p.etat&&p.s>.22).sort((x,y)=>y.s-x.s)[0];if(c&&c.v){s.cible=c;s.n++;s.etat='vient';s.t=T;const an=Math.random()*TAU;s.pos.set(Math.cos(an)*(Ww/2+2),1.4,Math.sin(an)*(Lw/2+2));s.vel.set(0,0,0);gpG.visible=true;flotte(c,'La guêpe arrive ! Nouez vite !','#1d1608','rgba(255,205,40,.95)',2.4)}}return}
    const c=s.cible,v=c.v,cx=v.cx,cz=v.cz,cy=Math.max(.3,v.cy);let goal=null;
    if(s.etat==='vient'){goal=new THREE.Vector3(cx+Math.sin(T*3)*.4,.9,cz+Math.cos(T*2.3)*.4);if(T-s.t>1.6){s.etat='tourne';s.t=T;s.ang=Math.atan2(s.pos.z-cz,s.pos.x-cx)}}
    else if(s.etat==='tourne'){s.ang+=dt*2.8;const r=v.R+.45;goal=new THREE.Vector3(cx+Math.cos(s.ang)*r,.75+Math.sin(T*5)*.12,cz+Math.sin(s.ang)*r);if(c.etat){s.etat='part';s.t=T;if(c.etat===1)flotte(c,'Sauvé !','#fff','rgba(24,120,60,.9)')}else if(T-s.t>2.3){s.etat='pique';s.t=T;s.p0=s.pos.clone()}}
    else if(s.etat==='pique'){const k=Math.min(1,(T-s.t)/.32);s.pos.lerpVectors(s.p0,new THREE.Vector3(cx,cy,cz),k*k);if(k>=1){if(!c.etat)eclate(c,'guepe');else{toc();flotte(c,'Sauvé !','#fff','rgba(24,120,60,.9)')}s.etat='part';s.t=T;s.vel.set(0,2,0)}}
    else if(s.etat==='part'){const an=Math.atan2(s.pos.z,s.pos.x);goal=new THREE.Vector3(Math.cos(an)*(Ww/2+3),1.6,Math.sin(an)*(Lw/2+3));if(T-s.t>1.6){s.etat='loin';s.cible=null;s.tn=a+rnd(1.2,2.5);gpG.visible=false}}
    if(goal){s.vel.addScaledVector(goal.sub(s.pos),dt*14).multiplyScalar(Math.exp(-dt*4.5));s.pos.addScaledVector(s.vel,dt)}}};

/* ---------- mise en page : ballons répartis tout autour, au bord de l'image ---------- */
let Ww=10,spots=[],Rmax=1,nL=-1,qrUrl=null,qrCv=null;
function places(n){const a=Ww/2-1.15,b=Lw/2-1.55,E=6,N=1440,pts2=[],cum=[0];for(let i=0;i<=N;i++){const t=Math.PI/2+i/N*TAU,c=Math.cos(t),s=Math.sin(t);pts2.push([a*Math.sign(c)*Math.pow(Math.abs(c),2/E),b*Math.sign(s)*Math.pow(Math.abs(s),2/E)]);if(i)cum.push(cum[i-1]+Math.hypot(pts2[i][0]-pts2[i-1][0],pts2[i][1]-pts2[i-1][1]))}
  const Lt=cum[N],out=[];for(let i=0;i<n;i++){const L=i/n*Lt;let j=0;while(j<N&&cum[j]<L)j++;const[x,z]=pts2[j];let nx=Math.pow(Math.abs(x)/a,E-1)*Math.sign(x)/a,nz=Math.pow(Math.abs(z)/b,E-1)*Math.sign(z)/b;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
    out.push({P:{x,z},n:{x:nx,z:nz},d:{x:-nx,z:-nz},rot:Math.atan2(-nx,nz)})}
  let r=1.35;const ok=r=>{const C=out.map(s=>[s.P.x+s.d.x*1.45*r,s.P.z+s.d.z*1.45*r]);for(let i=0;i<n;i++){if(Math.hypot(...C[i])<r+.95)return false;for(let j=i+1;j<n;j++)if(Math.hypot(C[i][0]-C[j][0],C[i][1]-C[j][1])<2.08*r)return false}return true};
  while(r>.35&&!ok(r))r-=.02;Rmax=r;return out}
function layout(n){const a=innerWidth/innerHeight;Ww=Lw*a;cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();pM.uniforms.uPx.value=innerHeight/(2*Math.tan(cam.fov*Math.PI/360));
  solMesh.scale.set(Ww+1,Lw+1,1);TX.bois.repeat.set((Ww+1)/4.6,(Lw+1)/4.6);TX.boisN.repeat.copy(TX.bois.repeat);
  spots=places(Math.max(1,n));nL=n;meubles();qrUrl=null}
/* quelques objets de fête là où les ballons ne vont pas */
function meubles(){decor.traverse(o=>{if(o.isMesh&&o.userData.own)o.geometry.dispose()});decor.clear();
  const libre=(x,z,r)=>{if(Math.abs(x)>Ww/2-r-.15||Math.abs(z)>Lw/2-r-.15||Math.hypot(x,z)<1+r)return false;for(const s of spots){if(Math.hypot(x-s.P.x,z-s.P.z)<1+r)return false;const cx=s.P.x+s.d.x*1.45*Rmax,cz=s.P.z+s.d.z*1.45*Rmax;if(Math.hypot(x-cx,z-cz)<Rmax*1.25+r)return false;
      const mx=s.P.x+s.d.x*.6*Rmax,mz=s.P.z+s.d.z*.6*Rmax;if(Math.hypot(x-mx,z-mz)<Rmax*.7+r)return false}for(const o of decor.children)if(Math.hypot(x-o.position.x,z-o.position.z)<r+(o.userData.r||.3))return false;return true},
    cherche=r=>{for(let i=0;i<300;i++){const x=rnd(-Ww/2,Ww/2),z=rnd(-Lw/2,Lw/2);if(libre(x,z,r))return[x,z]}return null},
    mesh=(geo,mat)=>{const o=new THREE.Mesh(geo,mat);o.userData.own=1;o.castShadow=o.receiveShadow=true;return o};
  for(let k=0;k<2;k++){const q=cherche(.4);if(!q)break;const g=new THREE.Group();g.userData.r=.4;g.position.set(q[0],0,q[1]);g.rotation.y=Math.random()*3;
    const b=mesh(new THREE.BoxGeometry(.5,.34,.5),new THREE.MeshStandardMaterial({map:TX.pois,color:k?lin(0xff8fb8):0xffffff,roughness:.6}));b.position.y=.17;g.add(b);
    const rm=new THREE.MeshStandardMaterial({color:lin(k?0x3a7be8:0xe8423a),roughness:.35,metalness:.2});for(const r of[0,1]){const f=mesh(new THREE.BoxGeometry(r?.08:.52,.352,r?.52:.08),rm);f.position.y=.17;g.add(f)}
    for(const s of[1,-1]){const n=mesh(new THREE.TorusGeometry(.07,.025,8,20),rm);n.position.set(s*.07,.37,0);n.rotation.set(Math.PI/2,0,s*.5);n.scale.set(1,1.3,1);g.add(n)}decor.add(g)}
  for(let k=0;k<2;k++){const q=cherche(.3);if(!q)break;const g=new THREE.Group();g.userData.r=.3;g.position.set(q[0],0,q[1]);g.rotation.y=Math.random()*6;
    const c=mesh(new THREE.ConeGeometry(.15,.42,28,1,true),new THREE.MeshStandardMaterial({map:TX.cornet,roughness:.6,side:THREE.DoubleSide}));c.rotation.z=Math.PI/2-.36;c.position.set(0,.14,0);g.add(c);
    const pp=mesh(new THREE.SphereGeometry(.055,14,10),new THREE.MeshStandardMaterial({color:lin(0xffffff),roughness:.95}));pp.position.set(-.22,.06,0);g.add(pp);decor.add(g)}
  for(let k=0;k<3;k++){const q=cherche(.12);if(!q)break;const g=new THREE.Group();g.userData.r=.12;g.position.set(q[0],0,q[1]);
    const c=mesh(new THREE.CylinderGeometry(.09,.065,.22,28,1,true),new THREE.MeshStandardMaterial({map:TX.gobelet,roughness:.5,side:THREE.DoubleSide}));c.position.y=.11;g.add(c);
    const j=mesh(new THREE.CircleGeometry(.08,24).rotateX(-Math.PI/2),new THREE.MeshPhysicalMaterial({color:lin(k%2?0xff8f1a:0xc8202a),roughness:.1,clearcoat:1}));j.position.y=.15;g.add(j);decor.add(g)}
  for(let k=0;k<7;k++){const q=cherche(.25);if(!q)break;const pts3=[...Array(40)].map((_,i)=>{const t=i/39;return new THREE.Vector3(Math.cos(t*14)*.06+t*.5,.01,Math.sin(t*14)*.06)}),
    s=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts3),120,.012,5),new THREE.MeshStandardMaterial({color:lin(VIVES[k%8]),roughness:.5}));s.position.set(q[0],0,q[1]);s.rotation.y=Math.random()*6;s.userData.r=.25;decor.add(s)}}
addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout(nL<0?1:nL)});

/* ---------- HUD 2D : textes, QR code, tableau des scores ---------- */
const hud=$('hud'),c=hud.getContext('2d');R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout(1);semis();
const v3=new THREE.Vector3(),ecr=(x,y,z)=>{v3.set(x,y,z).project(cam);return[(v3.x+1)/2*hud.width,(1-v3.y)/2*hud.height]};
function texte(s,x,y,z,col,max,poids=800){c.font=`${poids} ${z}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=z*.16;c.strokeStyle='rgba(0,0,0,.45)';c.lineJoin='round';c.strokeText(s,x,y,max);c.fillStyle=col||'#fff';c.fillText(s,x,y,max)}
function pastille(s,x,y,z,col,fond,max){c.font=`800 ${z}px ${FONT}`;const w=Math.min(max||1e9,c.measureText(s).width)+z*1.1;c.fillStyle=fond||'rgba(10,22,26,.72)';c.beginPath();c.roundRect(x-w/2,y-z*.8,w,z*1.6,z*.8);c.fill();c.textAlign='center';c.textBaseline='middle';c.fillStyle=col||'#fff';c.fillText(s,x,y+z*.04,max||1e9);return w}
function bandes(s,col){const W=hud.width,L=hud.height,bh=Math.round(L*(MUR?.08:.07));for(const r of MUR?[2]:[0,1]){c.save();c.translate(W/2,r?bh/2:L-bh/2);if(r===1)c.rotate(Math.PI);c.fillStyle='rgba(26,18,12,.72)';c.fillRect(-W/2,-bh/2,W,bh);texte(s,0,0,bh*.42,col||'#fff',W*.9,700);c.restore()}}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=4;qrCv=toile((n+2*m)*k,(n+2*m)*k,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k)});return qrCv}
function panneau(x,y,w,h){const s=Math.min(hud.width,hud.height);c.fillStyle='rgba(26,18,12,.8)';c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,s*.03);c.fill()}
function salle(T){const W=hud.width,L=hud.height,s=Math.min(W,L),q=qr(),qs=s*.3,x=W/2,y=L*.47;
  panneau(x,y+qs*.13,qs*1.5,qs*1.75);c.imageSmoothingEnabled=false;c.drawImage(q,x-qs/2,y-qs/2-qs*.08,qs,qs);c.imageSmoothingEnabled=true;
  texte('Scanne pour jouer !',x,y+qs*.6,s*.032,'#ffd23a',qs*1.4);texte('Code de la partie : '+code,x,y+qs*.8,s*.02,'#fff',qs*1.4,600);
  texte(relaisOk<0?'Connexion au relais…':'Le ballon qui gonfle',x,y-qs*.64,s*.02,'rgba(255,255,255,.8)',qs*1.4,600);
  const n=humains().length,t=departA?Math.ceil(departA-T):0;bandes(n===0?'Scannez le QR code avec votre téléphone pour jouer':plein?'Partie pleine : douze ballons !':'Départ dans '+t+' s · '+n+' joueur'+(n>1?'s':'')+(MUR?' · Repérez votre ballon à sa couleur':' · Placez-vous devant votre ballon'));
  if(!ac)texte('Clique sur « Plein écran et son » pour activer le son',W/2,L*.86,s*.018,'rgba(255,255,255,.8)',W*.8,500)}
const fx=[];
function flotte(p,txt,col,fond,dur=1.6){fx.push({p,txt,col,fond,t:now(),dur})}
/* où poser le nom d'un joueur : au sol, tourné vers lui au bord de l'image ; au mur, toujours à l'endroit
   (sur les côtés il passe au-dessus ou au-dessous) et jamais hors de l'image ni sous la bande du haut */
function etiquette(sp,dist){if(!MUR){const[x,y]=ecr(sp.P.x+sp.n.x*dist,0,sp.P.z+sp.n.z*dist);return[x,y,sp.rot]}
  const cote=Math.abs(sp.n.x)>Math.abs(sp.n.z),sg=sp.P.z>=0?1:-1,[x,y]=cote?ecr(sp.P.x,0,sp.P.z+sg*(dist+.15)):ecr(sp.P.x,0,sp.P.z+Math.sign(sp.n.z)*dist),W=hud.width,L=hud.height,m=Math.min(W,L)*.15;
  return[clamp(x,m,W-m),clamp(y,L*.115,L-L*.03),0]}
function noms(T,list){const s=Math.min(hud.width,hud.height),z=s*.021;
  for(const p of list){const v=p.v,sp=v&&v.spot;if(!sp)continue;const[x,y,rot]=etiquette(sp,.72);c.save();c.translate(x,y);c.rotate(rot);
    let txt=p.n,fond='rgba(26,18,12,.72)';if(ph!=='attente'&&p.etat===1){txt=p.n+' · '+cm(p.s)+' cm';fond='rgba(24,120,60,.88)'}else if(ph!=='attente'&&p.etat===2){txt=p.n+' · éclaté';fond='rgba(170,30,26,.85)'}
    const w=pastille(txt,z*.5,0,z,'#fff',fond,s*.26);c.fillStyle=COULEURS[p.c][1];c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=z*.12;c.beginPath();c.arc(z*.5-w/2+z*.15-z*.55,0,z*.42,0,TAU);c.fill();c.stroke();c.restore()}
  for(const f of fx){const a=T-f.t,v=f.p.v;if(a>f.dur||!v||!v.spot)continue;const[x,y]=ecr(v.cx,v.cy,v.cz),k=Math.min(1,a*5),sc2=k<1?1+.35*Math.sin(k*Math.PI):1;
    c.save();c.translate(MUR?clamp(x,s*.22,hud.width-s*.22):x,y);c.rotate(MUR?0:v.spot.rot);c.translate(0,-a*s*.035);c.scale(sc2,sc2);c.globalAlpha=clamp((f.dur-a)*3,0,1);pastille(f.txt,0,0,z*1.25,f.col,f.fond,s*.4);c.restore()}
  c.globalAlpha=1;for(let i=fx.length-1;i>=0;i--)if(T-fx[i].t>fx[i].dur)fx.splice(i,1);
  for(let i=traits.length-1;i>=0;i--){const t=traits[i],a=(T-t.t)/.28;if(a>1){traits.splice(i,1);continue}const[x,y]=ecr(t.x,t.y,t.z),[x2]=ecr(t.x+t.R,t.y,t.z),r=Math.abs(x2-x);c.strokeStyle=`rgba(255,250,235,${.9*(1-a)})`;c.lineCap='round';c.lineWidth=r*.07*(1-a)+1;
    for(let k=0;k<16;k++){const an=k/16*TAU+t.t,r0=r*(1+a*1.6),r1=r*(1.5+a*2.2)*(k%2?.8:1);c.beginPath();c.moveTo(x+Math.cos(an)*r0,y+Math.sin(an)*r0);c.lineTo(x+Math.cos(an)*r1,y+Math.sin(an)*r1);c.stroke()}}}
function cercle(k,f,x,y,r){const s=Math.min(hud.width,hud.height);r*=1.1-.1*Math.min(1,f*4);c.fillStyle='rgba(26,18,12,.6)';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.strokeStyle='#ffd23a';c.lineWidth=s*.008;c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*(1-f));c.stroke();texte(k,x,y+s*.004,r*1.05,'#fff',r*1.7)}
function intro(T){const W=hud.width,L=hud.height,s=Math.min(W,L),a=T-t0,M=MANCHES[mi],k=Math.floor(a);c.globalAlpha=clamp(a*4,0,1);panneau(W/2,L/2,s*.62,s*.42);
  texte(M.t,W/2,L/2-s*.13,s*.07,'#ffd23a',s*.56);texte(M.s,W/2,L/2-s*.06,s*.03,'#fff',s*.56,700);cercle(k<3?String(3-k):'Go !',a-k,W/2,L/2+s*.07,s*.075);c.globalAlpha=1;bandes(M.t+' · '+M.s)}
function tableau(T,titre,final){const W=hud.width,L=hud.height,s=Math.min(W,L),a=T-t0,list=[...jeu].sort((x,y)=>x.rang-y.rang),deux=list.length>6,rows=deux?Math.ceil(list.length/2):list.length,pw=Math.min(W*.86,s*(deux?1.2:.9)),hh=s*.2+rows*s*.064,x=W/2,y=L/2;
  c.globalAlpha=clamp(a*3,0,1);panneau(x,y,pw,hh);texte(titre,x,y-hh/2+s*.075,s*.055,'#ffd23a',pw*.9);
  list.forEach((p,i)=>{const col2=deux&&i>=rows?1:0,r=deux?i%rows:i,cx=deux?x+(col2?pw*.25:-pw*.25):x,cw=deux?pw*.48:pw*.9,cy=y-hh/2+s*.165+r*s*.064,z=s*(i<3?.034:.028),res=p.res[mi];
    c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(cx-cw*.44,cy,z*.36,0,TAU);c.fill();c.textAlign='left';c.font=`${i<3?800:600} ${z}px ${FONT}`;c.fillStyle=i===0?'#ffd23a':'#fff';c.fillText((i===0?'1er':(i+1)+'e')+'  '+p.n,cx-cw*.38,cy,cw*.5);
    c.textAlign='right';if(!final){c.font=`600 ${z*.85}px ${FONT}`;c.fillStyle=res?'#bfe8c8':'#ffb0a8';c.fillText(res?res+' cm':'éclaté',cx+cw*.2,cy,cw*.24)}c.font=`800 ${z}px ${FONT}`;c.fillStyle='#fff';c.fillText(p.tot+' pts',cx+cw*.46,cy,cw*.24)});
  c.textAlign='center';c.globalAlpha=1}
function fete(){for(const[x,z]of[[-1,-1],[1,-1],[-1,1],[1,1]])for(let k=0;k<90;k++)lance(confs,x*(Ww/2-.3),.2,z*(Lw/2-.3),-x*rnd(1,4.5),rnd(4,8),-z*rnd(1,4),lin(VIVES[Math.random()*VIVES.length|0]))}

/* ---------- boucle ---------- */
let tp=now(),gpB=0;const volants=[];
function envole(p){const v=p.v;if(!v)return;const m=v.m.clone(),f=new THREE.Mesh(GB.ballon,m);v.corps.updateWorldMatrix(true,false);v.corps.matrixWorld.decompose(f.position,f.quaternion,f.scale);f.castShadow=true;sc.add(f);volants.push({f,m,t:now(),n:v.spot.n,w:rnd(-.6,.6)})}
function majBallon(p,T,dt,sp){const v=p.v;if(v.ci!==p.c)teinte(v,p.c);if(v.spot!==sp){v.spot=sp;v.g.position.set(sp.P.x,0,sp.P.z);v.g.rotation.y=Math.atan2(sp.d.x,sp.d.z)}
  const enJeu=ph==='gonfle'&&p.etat===0,f=ph==='attente'||enJeu?clamp(p.rate/16,0,1):0,cible=ph==='attente'?S0+.1*f:p.s;v.sA+=(cible-v.sA)*Math.min(1,dt*(ph==='intro'?3:9));
  const avant=Math.sin(v.ph);v.ph+=f*dt*9;const k=.5-.5*Math.cos(v.ph);if(f>.06&&avant<0&&Math.sin(v.ph)>=0){pff(f);if(Math.random()<.5)fume(v.g.position.x+v.spot.n.x*.1,.12,v.g.position.z+v.spot.n.z*.1,rnd(-.2,.2),.25,rnd(-.2,.2),.18,.5)}
  let Rb=Rmax*(.22+.78*v.sA)*(1+.022*Math.max(0,Math.sin(v.ph))*f);const nou=v.tNoue&&p.etat===1?T-v.tNoue:9;if(nou<.5)Rb*=1+.06*Math.sin(nou*28)*(1-nou*2);
  let jx=0;if(p.gr&&enJeu){jx=Math.sin(T*47)*.035;Rb*=1+.012*Math.sin(T*61);if(Math.random()<dt*5)couine()}
  const al=.24;v.corps.rotation.set(Math.PI/2-al,0,jx);v.corps.scale.setScalar(Rb);v.R=Rb;
  v.tige.position.x=.5-k*.2;v.poig.position.x=.72-k*.2;v.m.color.copy(v.base).lerp(BLANC,.15*v.sA*v.sA);
  const vis=!(ph!=='attente'&&p.etat===2);v.corps.visible=v.lum.visible=vis;v.reste.visible=!vis;v.tuyau.visible=ph==='attente'||p.etat===0;v.ruban.visible=ph!=='attente'&&p.etat===1;
  const dl=1.6*Rb*Math.cos(al);v.cx=v.spot.P.x+v.spot.d.x*dl;v.cz=v.spot.P.z+v.spot.d.z*dl;v.cy=.1+1.6*Rb*Math.sin(al);
  v.lum.position.set(v.cx+OMB[0]*v.cy*.85,.006,v.cz+OMB[1]*v.cy*.85);v.lum.scale.set(Rb*1.5,1,Rb*1.5)}
function boucle(){const T=now(),dt=Math.min(.05,T-tp);tp=T;tick(dt);musique();
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu;if(list.length!==nL&&list.length)layout(list.length);
  for(const p of J.values()){const on=list.includes(p);if(!p.v&&on)p.v=visuel(p);if(!p.v)continue;p.v.g.visible=on;p.v.lum.visible=on;if(on)majBallon(p,T,dt,spots[list.indexOf(p)])}
  for(let i=volants.length-1;i>=0;i--){const o=volants[i],a=T-o.t;o.f.position.y+=dt*(1.5+a*a*6);o.f.position.x+=o.n.x*dt*(.5+a);o.f.position.z+=o.n.z*dt*(.5+a);o.f.rotation.z+=o.w*dt;if(a>2.4){sc.remove(o.f);o.m.dispose();volants.splice(i,1)}}
  /* bougies : le chrono de la manche */
  const allume=ph==='gonfle'?Math.ceil(12*(1-(T-t0)/DUREE)):ph==='bilan'||ph==='fin'?0:12;bougies.forEach((b,i)=>{const on=i<allume;if(b.on&&!on)for(let k=0;k<8;k++)fume(b.x,.78,b.z,rnd(-.08,.08),rnd(.3,.6),rnd(-.08,.08),.12+Math.random()*.1,1.4);b.on=on;b.fl.visible=b.h.visible=on;
    if(on){const fl=1+Math.sin(T*23+i*3)*.08+Math.sin(T*37+i)*.05;b.fl.scale.set(1,fl,1);b.h.scale.setScalar(.24*fl)}});
  /* la guêpe */
  if(gpG.visible){const g=gpG;g.position.copy(gp.pos);const vv=gp.vel;if(vv.lengthSq()>.01){const d=((Math.atan2(-vv.x,-vv.z)-g.rotation.y)%TAU+TAU*1.5)%TAU-Math.PI;g.rotation.y+=clamp(d,-dt*9,dt*9)}
    for(const a of g.userData.ailes)a.w.rotation.z=a.s*Math.sin(T*90)*.5;g.position.y+=Math.sin(T*11)*.02}
  if(bz){const on=gpG.visible&&ph==='gonfle',f=gp.etat==='pique'?320:gp.etat==='tourne'?240:205;bz.g.gain.setTargetAtTime(on?(gp.etat==='pique'?.11:.06):0,ac.currentTime,.06);bz.o.frequency.setTargetAtTime(f,ac.currentTime,.1)}
  anime(confs,dt,3.2,1.8,true);anime(lambs,dt,9.8,.6,false);
  for(const A of anneaux){A.t+=dt;const k=A.t/.45;A.r.visible=k<1;if(k<1){A.r.scale.setScalar(A.R*(1+k*2.6));A.r.material.opacity=.55*(1-k)}}
  for(const E of eclairs){E.t+=dt;const k=E.t/.14;E.s.visible=k<1;if(k<1){E.s.scale.setScalar(E.R*5*(1+k));E.s.material.opacity=1-k}}
  for(let i=0;i<NP;i++){if(pT[i]>=pL[i]){pA[i]=0;continue}pT[i]+=dt;const k=i*3;pP[k]+=pV[k]*dt;pP[k+1]+=pV[k+1]*dt;pP[k+2]+=pV[k+2]*dt;pS[i]+=dt*.12;pA[i]=Math.sin(Math.PI*pT[i]/pL[i])*.4}
  pg.attributes.position.needsUpdate=pg.attributes.aS.needsUpdate=pg.attributes.aA.needsUpdate=true;
  secousse=Math.max(0,secousse-dt*2.5);cam.position.set((Math.random()-.5)*secousse*.12,H,(Math.random()-.5)*secousse*.12);
  R.render(sc,cam);c.clearRect(0,0,hud.width,hud.height);const W=hud.width,L=hud.height,s=Math.min(W,L);
  if(ph==='attente'){noms(T,list);salle(T)}
  else if(ph==='intro'){noms(T,list);intro(T)}
  else if(ph==='gonfle'){noms(T,list);const a=T-t0,r=Math.max(0,Math.ceil(DUREE-a));bandes(a<2.5?'Secouez pour gonfler ! « Je noue ! » garde vos centimètres':MANCHES[mi].guepe?'Encore '+r+' s · La guêpe pique les ballons pas noués !':'Encore '+r+' s · Nouez avant que ça éclate !',r<=5?'#ffd23a':'#fff');
    if(a<1.2)pastille('Gonflez !',W/2,L/2,s*.06,'#1a1a1a','rgba(255,210,58,.94)')}
  else if(ph==='bilan'){noms(T,list);if(T-t0>1.2)tableau(T,'Fin de la '+MANCHES[mi].t.toLowerCase(),false);bandes(mi<2?'Prochaine manche dans '+Math.max(0,Math.ceil(BILAN-(T-t0)))+' s':'Résultats dans '+Math.max(0,Math.ceil(BILAN-(T-t0)))+' s')}
  else if(ph==='fin'){noms(T,list);const g=[...jeu].sort((x,y)=>x.rang-y.rang)[0];tableau(T,g?'Bravo '+g.n+' !':'Bravo !',true);bandes('Bravo à tous ! Nouvelle partie dans '+Math.max(0,Math.ceil(12-(T-t0)))+' s')}
  requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);

/* ---------- boutons ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{audio();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('bl_code',code);for(const id of[...J.keys()])retire(id);jeu=[];phase('attente');departA=0;relais()};
GEOGAME.salon({ph:()=>ph,n:()=>humains().length,passe:'intro bilan fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},phase,get jeu(){return jeu},get mi(){return mi},set mi(v){mi=v},gp,eclate,noue,avance(s){t0-=s;if(departA)departA-=s}};
}
