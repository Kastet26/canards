/* Course de petites voitures : l'écran projeté au sol, ou au mur et sur une télé, voir MUR (circuit vu de dessus, un après-midi d'été).
   Chaque invité scanne le QR code et pilote sa voiture en tournant son téléphone comme un volant. La voiture accélère toute seule :
   on choisit sa trajectoire pour passer sur les flèches turbo et éviter l'huile et les plots. Trois tours, classement, et ça repart seul. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur),$=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),FONT='system-ui,"Segoe UI",Roboto,sans-serif',
  angle=(a,b)=>((b-a)%TAU+TAU*1.5)%TAU-Math.PI;
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('vo_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('vo_code',code)}
const NMAX=12,BOTS=['Tonton','Mamie','Le clown'],NT=3,TW=.8,LAT=.56,VB=2.0,DMAX=150;

/* ---------- joueurs et déroulé ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,jeu=[],plein=false,relaisOk=-1,premier=0,arrives=0,feux=0;
function now(){return performance.now()/1000}
function retire(id){const p=J.get(id);if(p&&p.v)detruit(p.v);J.delete(id)}
function humains(){return[...J.values()].filter(p=>!p.bot)}
function couleurLibre(c,id){const prises=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function nettoieNom(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Pilote'}
function nouveau(id,n,c,bot){return{id,n,c,bot,vu:now(),arr:now(),st:0,s:0,lat:0,vit:0,vl:0,spin:0,sd:1,boost:0,air:0,airT:.6,choc:0,tour:0,fini:0,temps:0,rang:0,rl:1,part:false,evt:['',0],rot:0,yaw:0}}
function recoit(t,m){if(!m||typeof m.id!=='string'||m.id.length>12)return;let p=J.get(m.id);const T=now();
  if(!p){if(humains().length>=NMAX){plein=true;return}p=nouveau(m.id,nettoieNom(m.n),couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),false);J.set(m.id,p);tinte();if(ph==='attente'&&departA&&departA-T<8)departA=T+8}
  p.vu=T;if(typeof m.n==='string')p.n=nettoieNom(m.n);if(m.c!==p.cDem&&!p.part){p.cDem=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}
  if(isFinite(+m.st))p.st=clamp(+m.st,-1,1)}
function evt(p,k){p.evt=[k,p.evt[1]+1]}

function phase(n){ph=n;t0=now();if(n==='intro')prepare();if(n==='course'){feux=0;vroom()}if(n==='fin'){classe();fanfare();confettis();acclame(3)}if(n==='attente'&&TR.P.length)pieges();diffuse(true)}
function partie(){for(const[id,p]of J)if(p.bot)retire(id);const H=humains().sort((a,b)=>a.arr-b.arr).slice(0,NMAX);
  let k=0;while(H.length<3){const p=nouveau('bot'+k,BOTS[k],couleurLibre(0,'bot'+k),true);p.arr=now()+k;p.bv=rnd(.9,.96);p.dist=rnd(.15,.35);J.set(p.id,p);H.push(p);k++}
  for(const p of J.values())p.part=H.includes(p);jeu=H;phase('intro')}
function grille(i){return{s:S0-.75-Math.floor(i/2)*.8,lat:i%2?.27:-.27}}
function prepare(){jeu.forEach((p,i)=>{const g=grille(i);Object.assign(p,{s:g.s,lat:g.lat,vit:0,vl:0,spin:0,boost:0,air:0,choc:0,tour:0,fini:0,temps:0,rang:0,rl:i+1,st:p.bot?0:p.st})});premier=0;arrives=0;cloche.f=0;pieges()}
function classe(){[...jeu].sort((a,b)=>(b.fini-a.fini)||(a.fini?a.temps-b.temps:b.s-a.s)).forEach((p,i)=>p.rang=i+1)}

function tick(dt){const T=now();
  if(ph==='attente'){for(const[id,p]of J)if(!p.bot&&T-p.vu>9)retire(id);const n=humains().length;plein=n>=NMAX;
    if(n===0)departA=0;else{if(!departA)departA=T+(n>=2?20:30);if(n>=2&&departA-T>20)departA=T+20}if(departA&&T>=departA&&n>0)partie()}
  else if(ph==='intro'){const a=T-t0,k=clamp(Math.floor(a-.5),0,5);if(k!==feux){feux=k;if(k>0)bipFeu(false)}if(a>=6.3){bipFeu(true);phase('course')}}
  else if(ph==='course'){const a=T-t0;for(const p of jeu)conduit(p,dt,T);contacts(dt);touche(T);
    const live=[...jeu].sort((x,y)=>(y.fini-x.fini)||(x.fini?x.temps-y.temps:y.s-x.s));live.forEach((p,i)=>p.rl=i+1);
    const hs=jeu.filter(p=>!p.bot);if((hs.length&&hs.every(p=>p.fini))||(premier&&T-premier>15)||a>DMAX)phase('fin')}
  else if(ph==='fin'){for(const p of jeu)conduit(p,dt,T);if(T-t0>12){departA=humains().length?T+8:0;phase('attente')}}
  diffuse(false)}

/* une voiture : elle accélère seule, le volant donne la position dans la largeur de la piste */
function conduit(p,dt,T){const L=TR.L,roule=p.fini||ph!=='course';let st=p.bot?robot(p,T):p.st;if(roule)st=p.lat>0?-.3:.3;
  const cible=clamp(st,-1,1)*LAT,vmax=p.spin>0?.6:1.8;p.vl+=(clamp((cible-p.lat)*5,-vmax,vmax)-p.vl)*Math.min(1,dt*8);p.lat=clamp(p.lat+p.vl*dt,-LAT,LAT);
  const rattrape=roule?0:Math.min(.16,(p.rl-1)*.04),vc=roule?VB*.45:VB*(1+rattrape)*(p.bot?p.bv:1)*(p.boost>0?1.6:1)*(p.spin>0?.35:1)*(p.choc>0?.6:1);
  p.vit+=(vc-p.vit)*Math.min(1,dt*(p.vit<vc?1.2:4));p.spin=Math.max(0,p.spin-dt);p.boost=Math.max(0,p.boost-dt);p.choc=Math.max(0,p.choc-dt);p.s+=p.vit*dt;
  if(p.air>0){p.air-=dt;if(p.air<=0){p.air=0;atterrit(p)}}
  const d=p.s-S0,tr=d<0?0:Math.floor(d/L)+1;if(tr!==p.tour&&!roule){if(tr>NT){p.fini=1;p.temps=T-t0;arrives++;if(!premier)premier=T;evt(p,'arrivee');arrivee(p);flotte(p,arrives===1?'Victoire !':arrives+'e !','#1a1208','rgba(255,207,80,.95)',2.4)}
    else{p.tour=tr;if(tr>1){evt(p,tr===NT?'dernier':'tour');if(tr===NT&&!cloche.f){cloche.f=1;cloche()}}}}}
/* les robots regardent devant eux : évitent l'huile et les plots, visent les flèches (pas toujours) */
function robot(p,T){if(!p.choix||T>p.choix){p.choix=T+rnd(.3,.5);const L=TR.L;let best=p.but||0,bc=1e9;
    for(const c of[-.45,-.15,.15,.45]){let cost=Math.abs(c-p.lat)*.6+Math.random()*.3;for(const o of PG.list){if(!o.actif||o.k==='saut')continue;let ds=((o.s-p.s)%L+L)%L;if(ds<.2||ds>2.4)continue;
      if(Math.abs(o.lat-c)<.27){if(o.k==='turbo')cost-=Math.random()<.6?2:0;else if(Math.random()>p.dist*.6)cost+=8}}for(const q of jeu){if(q===p)continue;const ds=((q.s-p.s)%L+L)%L;if(ds<1.2&&Math.abs(q.lat-c)<.36)cost+=1.5}if(cost<bc){bc=cost;best=c}}p.but=best}
  return p.but/LAT}
function contacts(dt){const L=TR.L;for(const a of jeu)for(const b of jeu){if(a===b||a.air>0||b.air>0)continue;let ds=((b.s-a.s)%L+L)%L;if(ds>L/2)ds-=L;
  const dl=Math.abs(a.lat-b.lat);if(ds>.3&&ds<.75&&dl<.38){a.vit=Math.min(a.vit,b.vit*.98);a.lat=clamp(a.lat+(a.lat<b.lat?-1:1)*dt*.35,-LAT,LAT)}
  else if(Math.abs(ds)<=.3&&dl<.4){const k=(a.lat<b.lat||(a.lat===b.lat&&a.id<b.id)?-1:1)*(.4-dl)*3*dt;a.lat=clamp(a.lat+k,-LAT,LAT)}}}
function touche(T){const L=TR.L;for(const o of PG.list){if(!o.actif)continue;for(const p of jeu){if(p.air>0&&o.k!=='saut')continue;let ds=((p.s-o.s)%L+L)%L;if(ds>L/2)ds-=L;
  if(Math.abs(ds)<o.r&&Math.abs(p.lat-o.lat)<o.rl){const pas=Math.round((p.s-o.s)/L);if(o.vu.get(p.id)===pas)continue;o.vu.set(p.id,pas);declenche(o,p,T)}}}}
function declenche(o,p,T){
  if(o.k==='turbo'){p.boost=1.3;evt(p,'turbo');whoosh();if(!p.bot||Math.random()<.4)flotte(p,'Turbo !','#1a1208','rgba(255,207,80,.95)')}
  else if(o.k==='huile'){if(p.spin>0)return;p.spin=1;p.sd=Math.random()<.5?-1:1;p.vl+=rnd(-.6,.6);evt(p,'huile');derape();flotte(p,'Ça glisse !','#fff','rgba(30,30,36,.9)')}
  else if(o.k==='plot'){o.actif=false;const P=pose(p.s,p.lat);o.vol={vx:P.tx*p.vit*1.1+P.rx*rnd(-.8,.8),vy:2.4,vz:P.tz*p.vit*1.1+P.rz*rnd(-.8,.8),w:rnd(8,14)};p.choc=.5;p.vit*=.6;evt(p,'plot');boum();flotte(p,'Boum !','#fff','rgba(230,90,20,.92)')}
  else if(o.k==='saut'){if(p.air>0)return;p.airT=p.air=clamp(.42+p.vit*.08,.5,.75);hop()}}
function atterrit(p){const P=pose(p.s,p.lat);for(let i=0;i<8;i++)emet(fumee,P.x+rnd(-.15,.15),.05,P.z+rnd(-.15,.15),rnd(-.5,.5),.3,rnd(-.5,.5),.22,.9);pose_son()}

let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<.2)return;derDiff=T;
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu,
    t=ph==='attente'?(departA?departA-T:0):ph==='intro'?6.3-(T-t0):ph==='course'?(premier?15-(T-premier):0):12-(T-t0),
    m={ph,t:+t.toFixed(1),n:humains().length,plein,NT,f:feux,j:list.map(p=>[p.id,p.n,p.c,ph==='fin'?p.rang:p.rl,Math.min(p.tour,NT),p.fini,p.evt[0],p.evt[1],+p.temps.toFixed(1)])};
  const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+'/e',s,{qos:0})}

/* ---------- relais : l'écran écoute sur tous les relais à la fois ---------- */
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,(e)=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}
relais();

/* ---------- sons (après un clic sur « Plein écran et son ») ---------- */
let ac=null,sortie=null,bruitB=null,mot=null;
function audio(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.65;sortie.connect(k).connect(ac.destination);
  bruitB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  /* moteurs : trois voix en dents de scie, filtrées, qui suivent la vitesse moyenne */
  const f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=700;f.Q.value=2;g.gain.value=0;const os=[];for(const det of[1,1.013,1.51]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=60*det;o.connect(f);o.start();os.push([o,det])}
  const tr=ac.createOscillator(),tg=ac.createGain();tr.frequency.value=31;tg.gain.value=.35;tr.connect(tg).connect(g.gain);tr.start();f.connect(g).connect(sortie);mot={os,g,f}}catch(e){ac=null}}
function ton(type,f,t,d,v,f2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(sortie);o.start(t);o.stop(t+d+.02)}
function souffle(t,d,v,f0,f1,type,att,q){if(!ac)return;const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruitB;b.loop=true;f.type=type||'bandpass';f.Q.value=q||1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(att||Math.min(.02,d*.2)));g.gain.exponentialRampToValueAtTime(.0005,t+d);b.connect(f).connect(g).connect(sortie);b.start(t,Math.random()*.5);b.stop(t+d+.05)}
function tinte(){if(!ac)return;const t=ac.currentTime;ton('sine',1568,t,.15,.06);ton('sine',2093,t+.07,.2,.05)}
function bipFeu(go){if(!ac)return;const t=ac.currentTime;if(go){ton('square',880,t,.6,.07);ton('sine',1760,t,.5,.05)}else ton('square',440,t,.28,.06)}
function vroom(){if(!ac)return;const t=ac.currentTime;souffle(t,1.4,.12,300,1400,'bandpass',.3);for(const[o]of mot.os)o.frequency.setTargetAtTime(150,t,.4)}
function whoosh(){if(!ac)return;const t=ac.currentTime;souffle(t,.7,.16,500,3500,'bandpass',.05,2);ton('sawtooth',220,t,.5,.03,660)}
function derape(){if(!ac)return;const t=ac.currentTime;souffle(t,.9,.14,2200,1400,'bandpass',.04,6);ton('sine',1250,t,.8,.03,980);ton('sine',1320,t+.1,.6,.02,1050)}
function boum(){if(!ac)return;const t=ac.currentTime;ton('triangle',180,t,.18,.22,70);souffle(t,.12,.2,1800,600,'bandpass',.005);ton('square',95,t+.02,.1,.05,60)}
function hop(){if(!ac)return;const t=ac.currentTime;ton('triangle',300,t,.35,.06,700);souffle(t,.4,.06,800,2400,'bandpass',.1)}
function pose_son(){if(!ac)return;const t=ac.currentTime;ton('sine',90,t,.25,.25,45);souffle(t,.25,.08,600,200,'lowpass')}
function cloche(){if(!ac)return;const t=ac.currentTime;for(let i=0;i<3;i++){ton('sine',1318,t+i*.28,.5,.08);ton('sine',2636,t+i*.28,.3,.03)}}
function acclame(d){if(!ac)return;const t=ac.currentTime;souffle(t,d,.12,900,1300,'bandpass',.4,.7);souffle(t+.2,d*.8,.06,2200,2600,'bandpass',.5,.7);for(let i=0;i<10;i++)ton('sine',rnd(1800,2600),t+rnd(0,d*.6),.18,.012,rnd(2200,3000))}
function arrivee(p){if(!ac)return;const t=ac.currentTime;ton('triangle',784,t,.2,.08);ton('triangle',1047,t+.12,.35,.08);if(arrives===1)acclame(2.5)}
function fanfare(){if(!ac)return;const t=ac.currentTime;[[523,0],[659,.15],[784,.3],[1047,.45],[784,.7],[1047,.85]].forEach(([f,d])=>{ton('triangle',f,t+d,.35,.12);ton('square',f/2,t+d,.2,.03)})}
/* petite boucle rythmée pendant la course (originale) : grosse caisse, charleston, basse en la mineur */
let mPas=-1;const BASSE=[45,45,57,45,48,48,60,48,43,43,55,43,52,52,50,52];
function musique(T){if(!ac)return;const enCourse=ph==='course',vm=enCourse||ph==='fin'?jeu.reduce((a,p)=>a+p.vit,0)/Math.max(1,jeu.length):0,t=ac.currentTime;
  for(const[o,det]of mot.os)o.frequency.setTargetAtTime((55+vm*38)*det,t,.15);mot.f.frequency.setTargetAtTime(400+vm*260,t,.2);mot.g.gain.setTargetAtTime(enCourse?.05:ph==='intro'?.025:ph==='fin'?.02:0,t,.3);
  if(!enCourse)return;const st=60/126/2,pos=Math.floor((T-t0)/st);if(pos===mPas)return;mPas=pos;const tt=t+.03,mf=m=>440*2**((m-69)/12);
  if(pos%2===0)ton('sine',120,tt,.16,.16,48);else souffle(tt,.05,.035,7000,6000,'highpass');if(pos%4===2)souffle(tt,.12,.05,1800,1200,'bandpass');ton('triangle',mf(BASSE[pos%16]),tt,.2,.05)}

/* ---------- rendu 3D ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),Lw=10,H=14,cam=new THREE.PerspectiveCamera(40,1,4,60);cam.up.set(0,0,-1);let Ww=10;
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),V3=(x,y,z)=>new THREE.Vector3(x,y,z),LUM=V3(.45,1,-.38).normalize();
sc.add(new THREE.HemisphereLight(lin(0xcfe2ff),lin(0x5a6a3a),.5));
const sol=new THREE.DirectionalLight(lin(0xfff1d8),2.4);sol.position.copy(LUM).multiplyScalar(30);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.bias=-.0004;sol.shadow.normalBias=.02;
Object.assign(sol.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:70});sol.shadow.camera.updateProjectionMatrix();sc.add(sol);
const tex=(cv,rep,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t},
  toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#6fa8e8');g.addColorStop(.45,'#d8e6f2');g.addColorStop(.52,'#7a8a5a');g.addColorStop(1,'#3a4a2a');x.fillStyle=g;x.fillRect(0,0,w,h);
  const r=x.createRadialGradient(330,60,0,330,60,40);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,w,h)});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
function relief(cv,k){const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data,o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d'),im=x.createImageData(w,h),d=im.data,L=i=>(src[i*4]*.3+src[i*4+1]*.59+src[i*4+2]*.11)/255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=L(j*w+(i+1)%w)-L(j*w+(i-1+w)%w),b=L(((j+1)%h)*w+i)-L(((j-1+h)%h)*w+i),nx=-a*k,ny=-b*k,l=Math.hypot(nx,ny,1),q=(j*w+i)*4;d[q]=(nx/l*.5+.5)*255;d[q+1]=(-ny/l*.5+.5)*255;d[q+2]=(1/l*.5+.5)*255;d[q+3]=255}
  x.putImageData(im,0,0);return o}
/* motifs raccordables : herbe, bitume, gravier */
const bruitTuile=(w,f)=>toile(w,w,(x)=>{const im=x.createImageData(w,w),d=im.data;for(let i=0;i<w*w;i++){const c=f(i%w,i/w|0);d[i*4]=c[0];d[i*4+1]=c[1];d[i*4+2]=c[2];d[i*4+3]=255}x.putImageData(im,0,0)});
const VN=(()=>{const P=new Float32Array(65536).map(()=>Math.random());return(x,y,per)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),g=(a,b)=>P[(((b%per)+per)%per)*256+(((a%per)+per)%per)];
  return mix(mix(g(xi,yi),g(xi+1,yi),u),mix(g(xi,yi+1),g(xi+1,yi+1),u),v)}})();
const fbm=(x,y,per,o=4)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*VN(x*f,y*f,per*f);f*=2;a*=.5}return s};
const herbeT=toile(256,256,(x,w)=>{const b=bruitTuile(w,(i,j)=>{const n=fbm(i/w*6,j/w*6,6),r=Math.random();return[58+n*40+r*16,112+n*46+r*22,40+n*20+r*8]});x.drawImage(b,0,0);
    for(let k=0;k<1400;k++){const px=Math.random()*w,py=Math.random()*w,l=2+Math.random()*4,a=Math.random()*TAU;x.strokeStyle=`rgba(${Math.random()<.5?'200,230,120':'20,60,10'},${.12+Math.random()*.18})`;x.lineWidth=1;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}}),
  bitumeT=bruitTuile(256,(i,j)=>{const n=fbm(i/256*8,j/256*8,8),r=Math.random(),g=58+n*26+(r<.03?40:r*14);return[g,g,g+3]}),
  gravierT=toile(256,256,(x,w)=>{x.fillStyle='#c9b48a';x.fillRect(0,0,w,w);for(let k=0;k<2600;k++){const g=150+Math.random()*90;x.fillStyle=`rgb(${g},${g*.9|0},${g*.72|0})`;x.beginPath();x.arc(Math.random()*w,Math.random()*w,.6+Math.random()*1.8,0,TAU);x.fill()}});

/* ---------- le circuit : une boucle avec épingle, tracée d'après la forme de l'image ---------- */
const CTRL=[[-2,3.2],[0,3.25],[2,3.2],[3.15,2.65],[3.4,1],[3.3,-1],[3.1,-2.7],[2.3,-3.3],[1.45,-3],[.95,-1.25],[0,-.9],[-.95,-1.25],[-1.45,-3],[-2.3,-3.3],[-3.1,-2.7],[-3.35,-1],[-3.4,1],[-3.2,2.6]];
const TR={N:1000,L:30,P:[],Tg:[],K:[]};let S0=0,SR=0;
function trace(){const sx=(Ww/2-1.5)/3.5,sz=(Lw/2-1.5)/3.5,cv=new THREE.CatmullRomCurve3(CTRL.map(([x,z])=>V3(x*sx,0,z*sz)),true,'centripetal'),N=TR.N,pts=cv.getSpacedPoints(N);
  TR.L=cv.getLength();TR.P=pts.slice(0,N).map(p=>({x:p.x,z:p.z}));TR.Tg=TR.P.map((p,i)=>{const a=TR.P[(i+N-1)%N],b=TR.P[(i+1)%N],l=Math.hypot(b.x-a.x,b.z-a.z)||1;return{x:(b.x-a.x)/l,z:(b.z-a.z)/l}});
  TR.K=TR.Tg.map((t,i)=>{const u=TR.Tg[(i+4)%N],v=TR.Tg[(i+N-4)%N];return(v.x*u.z-v.z*u.x)/(8*TR.L/N)});
  let b=0,bz=-1e9,bx=1e9;TR.P.forEach((p,i)=>{if(p.z-Math.abs(p.x)*.2>bz){bz=p.z-Math.abs(p.x)*.2;b=i}});S0=b/N*TR.L;
  TR.P.forEach((p,i)=>{if(Math.abs(p.z)<1&&p.x<bx){bx=p.x;SR=i/N*TR.L}})}
function pose(s,lat){const L=TR.L,N=TR.N,u=((s%L)+L)%L/L*N,i=Math.floor(u)%N,j=(i+1)%N,f=u-Math.floor(u),A=TR.P[i],B=TR.P[j],ta=TR.Tg[i],tb=TR.Tg[j],tx=mix(ta.x,tb.x,f),tz=mix(ta.z,tb.z,f),l=Math.hypot(tx,tz)||1,
  rx=-tz/l,rz=tx/l;return{x:mix(A.x,B.x,f)+rx*lat,z:mix(A.z,B.z,f)+rz*lat,tx:tx/l,tz:tz/l,rx,rz}}
function distPiste(x,z){let m=1e9;for(let i=0;i<TR.N;i+=3){const p=TR.P[i],d=(p.x-x)**2+(p.z-z)**2;if(d<m)m=d}return Math.sqrt(m)}

/* le sol entier est peint dans une grande toile : herbe tondue, bacs à gravier, bitume, vibreurs, lignes, damier */
const solCv=document.createElement('canvas');solCv.width=solCv.height=2048;
const solM=new THREE.MeshStandardMaterial({roughness:.88,envMapIntensity:.5}),solMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),solM);solMesh.receiveShadow=true;sc.add(solMesh);
function peintSol(){const x=solCv.getContext('2d'),S=2048,W2=Ww+1,L2=Lw+1,kx=S/W2,kz=S/L2,N=TR.N,motif=(cv,u)=>{const p=x.createPattern(cv,'repeat');p.setTransform(new DOMMatrix().scale(u/cv.width,u/cv.width));return p};
  x.setTransform(kx,0,0,kz,S/2,S/2);x.fillStyle=motif(herbeT,1.6);x.fillRect(-W2/2,-L2/2,W2,L2);
  x.save();x.rotate(-.5);for(let i=-12;i<12;i++){x.fillStyle=i%2?'rgba(255,255,230,.07)':'rgba(0,30,0,.07)';x.fillRect(i*.75,-10,.75,20)}x.restore();
  const off=(i,l)=>{const p=TR.P[i%N],t=TR.Tg[i%N];return[p.x-t.z*l,p.z+t.x*l]},ligne=(l,i0=0,i1=N)=>{x.beginPath();for(let i=i0;i<=i1;i++){const[a,b]=off(i,l);i===i0?x.moveTo(a,b):x.lineTo(a,b)}};
  /* gravier à l'extérieur des virages serrés */
  x.strokeStyle=motif(gravierT,1.2);x.lineCap='round';x.lineJoin='round';for(let i=0;i<N;i++){const k=TR.K[i];if(Math.abs(k)<.6)continue;const sgn=k>0?-1:1;let j=i;while(j<i+N&&Math.abs(TR.K[j%N])>=.45&&Math.sign(TR.K[j%N])===Math.sign(k))j++;
    const l=sgn*(TW+.55),[a,b]=off(i,l);x.beginPath();x.moveTo(a,b);for(let q=i+1;q<=j+20;q++){const[e,f]=off(q,l);if(distPiste(e,f)<TW+.42)break;x.lineTo(e,f)}x.lineWidth=.62;x.stroke();i=j}x.lineCap='butt';
  /* bitume avec sa bordure claire */
  x.lineJoin='round';ligne(0);x.closePath();x.strokeStyle='#d8d2c4';x.lineWidth=2*TW+.08;x.stroke();x.strokeStyle=motif(bitumeT,2.2);x.lineWidth=2*TW;x.stroke();
  /* gomme sur la trajectoire et traces de freinage */
  x.globalAlpha=.16;x.strokeStyle='#111';for(const[l,w]of[[0,.5],[-.2,.25],[.2,.25]]){ligne(l);x.lineWidth=w;x.stroke()}x.globalAlpha=1;
  for(let k=0;k<26;k++){const i=Math.random()*N|0;if(Math.abs(TR.K[(i+20)%N])<.3)continue;const l=rnd(-.4,.4);x.strokeStyle=`rgba(15,15,15,${rnd(.15,.35)})`;x.lineWidth=.04;for(const e of[-.09,.09]){ligne(l+e,i,i+rnd(15,40)|0);x.stroke()}}
  /* lignes blanches de bord */
  x.strokeStyle='rgba(245,245,240,.92)';x.lineWidth=.05;for(const l of[-(TW-.08),TW-.08]){ligne(l);x.closePath();x.stroke()}
  /* vibreurs rouge et blanc dans les virages */
  const seg=Math.max(2,Math.round(.15/(TR.L/N)));for(let i=0;i<N;i+=seg){if(Math.abs(TR.K[i])<.42&&Math.abs(TR.K[(i+seg)%N])<.42)continue;for(const sgn of[-1,1]){const[a,b]=off(i,sgn*(TW+.02)),[c,d]=off(i+seg,sgn*(TW+.02)),[e,f]=off(i+seg,sgn*(TW+.12)),[g,h]=off(i,sgn*(TW+.12));
    x.fillStyle=(i/seg|0)%2?'#eceae4':'#b5170f';x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.lineTo(e,f);x.lineTo(g,h);x.closePath();x.fill()}}
  /* ligne d'arrivée en damier et cases de la grille */
  const P=pose(S0,0),ang=Math.atan2(P.tz,P.tx);x.save();x.translate(P.x,P.z);x.rotate(ang);const n=10,c=2*TW/n;for(let i=0;i<n;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#111':'#f6f6f2';x.fillRect(j*c-c,-TW+i*c,c,c)}x.restore();
  x.strokeStyle='rgba(245,245,240,.9)';x.lineWidth=.035;for(let i=0;i<NMAX;i++){const g=grille(i),Q=pose(g.s,g.lat),a=Math.atan2(Q.tz,Q.tx);x.save();x.translate(Q.x,Q.z);x.rotate(a);x.beginPath();x.moveTo(-.15,-.17);x.lineTo(.3,-.17);x.moveTo(.3,-.17);x.lineTo(.3,.17);x.lineTo(-.15,.17);x.stroke();x.restore()}
  x.setTransform(1,0,0,1,0,0);
  if(solM.map)solM.map.dispose();if(solM.normalMap)solM.normalMap.dispose();solM.map=tex(solCv,0);solM.normalMap=tex(relief(solCv,2.2),0,false);solM.normalScale.set(.7,.7);solM.needsUpdate=true}

/* ---------- les voitures ---------- */
const GV=(()=>{const s=new THREE.Shape();s.moveTo(-.13,-.28);s.lineTo(-.15,-.2);s.lineTo(-.15,.02);s.quadraticCurveTo(-.14,.18,-.07,.28);s.lineTo(.07,.28);s.quadraticCurveTo(.14,.18,.15,.02);s.lineTo(.15,-.2);s.lineTo(.13,-.28);s.closePath();
  const caisse=new THREE.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelThickness:.035,bevelSize:.028,bevelSegments:4,curveSegments:10});caisse.rotateX(Math.PI/2);caisse.translate(0,.165,0);
  return{caisse,bulle:new THREE.SphereGeometry(1,24,14),roue:new THREE.CylinderGeometry(.052,.052,.045,18).rotateZ(Math.PI/2),jante:new THREE.CylinderGeometry(.03,.03,.048,12).rotateZ(Math.PI/2),
    aileron:new THREE.BoxGeometry(.32,.014,.065),pied:new THREE.BoxGeometry(.014,.06,.025),phare:new THREE.CircleGeometry(.024,14).rotateX(-Math.PI/2),anneau:new THREE.PlaneGeometry(1.15,1.15).rotateX(-Math.PI/2)}})();
const pneuM=new THREE.MeshStandardMaterial({color:lin(0x1a1a1c),roughness:.85}),janteM=new THREE.MeshStandardMaterial({color:lin(0xc8ccd2),metalness:1,roughness:.3}),
  vitreM=new THREE.MeshPhysicalMaterial({color:lin(0x0c1218),roughness:.05,metalness:.3,clearcoat:1,clearcoatRoughness:.05}),phareM=new THREE.MeshBasicMaterial({color:lin(0xfff6d8)}),
  noirM=new THREE.MeshStandardMaterial({color:lin(0x222226),roughness:.5});
function livree(c,num){return tex(toile(128,256,(x,w,h)=>{x.fillStyle=COULEURS[c][1];x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(0,0,0,.25)');g.addColorStop(.3,'rgba(0,0,0,0)');g.addColorStop(.7,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.25)');x.fillStyle=g;x.fillRect(0,0,w,h);
  const bl=c===7?'#1a1a1a':'#f6f4ee';x.fillStyle=bl;x.fillRect(50,0,9,h);x.fillRect(69,0,9,h);x.beginPath();x.arc(64,58,22,0,TAU);x.fillStyle='#f6f4ee';x.fill();x.lineWidth=3;x.strokeStyle='#1a1a1a';x.stroke();
  x.fillStyle='#111';x.font='900 26px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(num),64,60)}))}
const anneauT=tex(toile(128,128,(x)=>{const g=x.createRadialGradient(64,64,30,64,64,62);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.55,'rgba(255,255,255,.9)');g.addColorStop(.75,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}),0,false);
const flammeT=tex(toile(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),0,false);
let numero=0;
function visuel(p){const g=new THREE.Group();g.rotation.order='YXZ';const corps=new THREE.Group();corps.scale.setScalar(1.35);g.add(corps);const num=(numero++%99)+1,lv=livree(p.c,num);
  const peint=new THREE.MeshPhysicalMaterial({map:lv,roughness:.32,metalness:.1,clearcoat:1,clearcoatRoughness:.08}),cote=new THREE.MeshPhysicalMaterial({color:lin(COULEURS[p.c][1]),roughness:.35,metalness:.1,clearcoat:1});
  lv.repeat.set(-1/.36,1/.64);lv.offset.set(.5,.5);const caisse=new THREE.Mesh(GV.caisse,[peint,cote]);caisse.castShadow=true;corps.add(caisse);
  const bulle=new THREE.Mesh(GV.bulle,vitreM);bulle.scale.set(.085,.055,.12);bulle.position.set(0,.165,-.04);bulle.castShadow=true;corps.add(bulle);
  for(const[x,z]of[[-.165,.16],[.165,.16],[-.17,-.18],[.17,-.18]]){const r=new THREE.Mesh(GV.roue,pneuM);r.position.set(x,.052,z);r.castShadow=true;corps.add(r);const j=new THREE.Mesh(GV.jante,janteM);j.position.copy(r.position);corps.add(j)}
  const ail=new THREE.Mesh(GV.aileron,noirM);ail.position.set(0,.23,-.27);ail.castShadow=true;corps.add(ail);for(const x of[-.08,.08]){const pd=new THREE.Mesh(GV.pied,noirM);pd.position.set(x,.2,-.26);corps.add(pd)}
  for(const x of[-.075,.075]){const ph=new THREE.Mesh(GV.phare,phareM);ph.position.set(x,.203,.24);corps.add(ph)}
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:flammeT,color:lin(0xff8a20),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));fl.position.set(0,.14,-.46);fl.visible=false;g.add(fl);
  const an=new THREE.Mesh(GV.anneau,new THREE.MeshBasicMaterial({map:anneauT,color:lin(COULEURS[p.c][1]),transparent:true,opacity:.75,depthWrite:false}));an.renderOrder=2;sc.add(an);
  sc.add(g);return{g,corps,fl,an,peint,cote,ci:p.c,num}}
function teinte(v,c){v.ci=c;v.peint.map.dispose();v.peint.map=livree(c,v.num);v.peint.map.repeat.set(-1/.36,1/.64);v.peint.map.offset.set(.5,.5);v.peint.needsUpdate=true;v.cote.color.copy(lin(COULEURS[c][1]));v.an.material.color.copy(lin(COULEURS[c][1]))}
function detruit(v){sc.remove(v.g);sc.remove(v.an);v.peint.map.dispose();v.peint.dispose();v.cote.dispose();v.an.material.dispose()}

/* ---------- flèches turbo, huile, plots, tremplin ---------- */
const TX={turbo:tex(toile(128,128,(x,w)=>{x.fillStyle='#22221f';x.beginPath();x.roundRect(4,4,120,120,14);x.fill();x.strokeStyle='#ffd23a';x.lineWidth=5;x.stroke();x.fillStyle='#ffd23a';
    for(const y of[22,58]){x.beginPath();x.moveTo(24,y+34);x.lineTo(64,y);x.lineTo(104,y+34);x.lineTo(104,y+48);x.lineTo(64,y+16);x.lineTo(24,y+48);x.closePath();x.fill()}})),
  huile:tex(toile(256,256,(x,w)=>{x.translate(128,128);for(let k=0;k<7;k++){const a=Math.random()*TAU,r=rnd(10,40);x.fillStyle='rgba(8,8,10,.92)';x.beginPath();x.ellipse(Math.cos(a)*r,Math.sin(a)*r,rnd(45,75),rnd(35,60),Math.random()*3,0,TAU);x.fill()}
    for(let k=0;k<5;k++){const g=x.createRadialGradient(rnd(-40,40),rnd(-40,40),2,0,0,90);g.addColorStop(0,`hsla(${rnd(0,360)},60%,55%,.13)`);g.addColorStop(1,'rgba(0,0,0,0)');x.globalCompositeOperation='source-atop';x.fillStyle=g;x.fillRect(-128,-128,256,256)}})),
  saut:tex(toile(256,96,(x,w,h)=>{x.fillStyle='#8a6440';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=`rgba(${60+Math.random()*30},${40+Math.random()*20},20,.35)`;x.fillRect(0,i*12,w,1.5)}x.fillStyle='#f0c020';x.fillRect(0,0,w,14);x.fillStyle='#1a1a1a';for(let i=-1;i<20;i++){x.beginPath();x.moveTo(i*16,14);x.lineTo(i*16+8,14);x.lineTo(i*16+16,0);x.lineTo(i*16+8,0);x.closePath();x.fill()}}))};
const turboM=new THREE.MeshStandardMaterial({map:TX.turbo,emissive:0xffffff,emissiveMap:TX.turbo,emissiveIntensity:.25,roughness:.6,transparent:true}),
  huileM=new THREE.MeshPhysicalMaterial({map:TX.huile,transparent:true,roughness:.18,metalness:0,clearcoat:.7,clearcoatRoughness:.1,envMapIntensity:.45,depthWrite:false}),
  plotM=new THREE.MeshStandardMaterial({color:lin(0xff5a14),roughness:.55}),blancM=new THREE.MeshStandardMaterial({color:lin(0xf2f2ee),roughness:.4}),
  rampeM=new THREE.MeshStandardMaterial({map:TX.saut,roughness:.5}),boisM=new THREE.MeshStandardMaterial({color:lin(0x7a5a3a),roughness:.8});
const plotG=new THREE.ConeGeometry(.075,.24,16),bandeG=new THREE.CylinderGeometry(.047,.056,.05,16),socleG=new THREE.BoxGeometry(.17,.025,.17);
const PG={list:[],grp:new THREE.Group()};sc.add(PG.grp);
function pieges(){PG.grp.clear();PG.list.length=0;const L=TR.L,pris=[],libre=s=>pris.every(q=>{let d=Math.abs(((s-q)%L+L)%L);d=Math.min(d,L-d);return d>1.25});
  const ajoute=(k,s,lat,m,r,rl)=>{const P=pose(s,lat);m.position.set(P.x,m.position.y,P.z);m.rotation.y=Math.atan2(P.tx,P.tz)+(k==='huile'?rnd(0,TAU):k==='turbo'?Math.PI:0);PG.grp.add(m);const o={k,s:((s%L)+L)%L,lat,m,r,rl,actif:true,vu:new Map(),x:P.x,z:P.z};PG.list.push(o);return o};
  /* tremplin dans la ligne droite de gauche */
  {const w=2*TW-.12,lg=.56,al=Math.atan2(.14,lg),m=new THREE.Group(),pe=new THREE.Mesh(new THREE.PlaneGeometry(w,Math.hypot(lg,.14)).rotateX(-Math.PI/2).rotateX(-al).translate(0,.07,-lg/2),rampeM);pe.castShadow=pe.receiveShadow=true;m.add(pe);
    const bo=new THREE.Mesh(new THREE.BoxGeometry(w,.14,.03),boisM);bo.position.set(0,.07,-.015);bo.castShadow=true;m.add(bo);for(const sx of[-1,1]){const co=new THREE.Mesh(new THREE.BoxGeometry(.03,.14,lg),boisM);co.scale.y=.5;co.position.set(sx*w/2,.035,-lg/2);m.add(co)}
    ajoute('saut',SR,0,m,.12,2);pris.push(SR)}
  for(let k=-2;k<=1;k++)pris.push(S0+k*1.2);
  const types=['turbo','huile','plot','turbo','huile','plot','turbo','huile','plot','turbo','huile'].sort(()=>Math.random()-.5),M=types.length;
  types.forEach((k,i)=>{let s=0,bon=false;for(let e=0;e<30&&!bon;e++){s=S0+2.2+(i+rnd(.1,.9))/M*(L-7.6);bon=libre(s)}if(!bon)return;pris.push(s);
    if(k==='turbo'){const m=new THREE.Mesh(new THREE.PlaneGeometry(.52,.52).rotateX(-Math.PI/2),turboM);m.position.y=.012;m.receiveShadow=true;ajoute(k,s,[-.36,0,.36][Math.random()*3|0],m,.28,.3)}
    else if(k==='huile'){const m=new THREE.Mesh(new THREE.PlaneGeometry(.66,.66).rotateX(-Math.PI/2),huileM);m.position.y=.011;m.renderOrder=1;ajoute(k,s,[-.32,0,.32][Math.random()*3|0],m,.28,.32)}
    else{const motifs=[[-.48,-.16],[.16,.48],[-.5,.5],[-.05,.3],[-.3,.05]],mm=motifs[Math.random()*motifs.length|0];
      mm.forEach((lat,j)=>{const g=new THREE.Group(),c=new THREE.Mesh(plotG,plotM);c.position.y=.145;c.castShadow=true;g.add(c);const b=new THREE.Mesh(bandeG,blancM);b.position.y=.14;g.add(b);const so=new THREE.Mesh(socleG,plotM);so.position.y=.013;so.castShadow=true;g.add(so);
        g.scale.setScalar(1.35);ajoute('plot',s+(j%2)*.3,lat,g,.22,.27)})}})}
function vols(dt){for(const o of PG.list){if(!o.vol)continue;const v=o.vol,m=o.m;v.vy-=9*dt;m.position.x+=v.vx*dt;m.position.y+=v.vy*dt;m.position.z+=v.vz*dt;m.rotation.x+=v.w*dt;m.rotation.z+=v.w*.6*dt;
  if(m.position.y<0&&v.vy<0){m.position.y=0;v.vy*=-.3;v.vx*=.5;v.vz*=.5;v.w*=.5;if(Math.abs(v.vy)<.3){o.vol=null;m.rotation.x=Math.PI/2;m.position.y=.07}}}}

/* ---------- décor : portique des feux, tribune et public, pneus, arbres ---------- */
const decor=new THREE.Group();sc.add(decor);let feuxM=[],foule=null,fouleBase=[];
function meubles(){decor.traverse(o=>{if(o.isMesh&&o.userData.own)o.geometry.dispose()});decor.clear();feuxM=[];
  const mesh=(geo,mat,ombre=true)=>{const o=new THREE.Mesh(geo,mat);o.userData.own=1;o.castShadow=ombre;o.receiveShadow=true;return o},gris=new THREE.MeshStandardMaterial({color:lin(0x8a8c90),roughness:.7}),blanc=new THREE.MeshStandardMaterial({color:lin(0xecebe6),roughness:.5});
  /* portique des feux au-dessus de la ligne */
  {const P=pose(S0,0),g=new THREE.Group();g.position.set(P.x,0,P.z);g.rotation.y=Math.atan2(P.tx,P.tz);for(const l of[-TW-.18,TW+.18]){const m=mesh(new THREE.CylinderGeometry(.035,.045,1.05,10),gris);m.position.set(l,.52,0);g.add(m)}
    const b=mesh(new THREE.BoxGeometry(2*TW+.5,.09,.14),new THREE.MeshStandardMaterial({color:lin(0x1c1d20),roughness:.4}));b.position.y=1.05;g.add(b);
    for(let i=0;i<5;i++){const m=new THREE.MeshStandardMaterial({color:lin(0x2a0606),emissive:lin(0xff1a10),emissiveIntensity:0});const d=mesh(new THREE.CircleGeometry(.05,16).rotateX(-Math.PI/2),m,false);d.position.set((i-2)*.24,1.1,0);g.add(d);feuxM.push(m)}decor.add(g)}
  /* tribune au milieu, face à la ligne droite du bas */
  {let bz=0,bd=0;for(let z=-1;z<=3;z+=.1){const d=distPiste(0,z);if(d>bd){bd=d;bz=z}}const lw=Math.min(3.4,Ww*.38),prof=Math.min(.9,bd*2-TW*2-.5);
    if(prof>.35){const g=new THREE.Group();g.position.set(0,0,bz);const nR=3,rh=prof/nR;fouleBase=[];
      for(let r=0;r<nR;r++){const m=mesh(new THREE.BoxGeometry(lw,.08+r*.1,rh),r%2?gris:blanc);m.position.set(0,(.08+r*.1)/2,prof/2-rh*(r+.5));g.add(m);
        for(let i=0;i<Math.floor(lw/.13);i++)if(Math.random()<.82)fouleBase.push([-lw/2+.07+i*.13+rnd(-.02,.02),.08+r*.1,prof/2-rh*(r+.5)+rnd(-.03,.03)])}
      const n=fouleBase.length,corpsG=new THREE.BoxGeometry(.1,.08,.065),teteG=new THREE.SphereGeometry(.032,10,8),cm=new THREE.MeshStandardMaterial({roughness:.8}),tm=new THREE.MeshStandardMaterial({roughness:.7});
      const ic=new THREE.InstancedMesh(corpsG,cm,n),it=new THREE.InstancedMesh(teteG,tm,n);ic.castShadow=it.castShadow=true;const col=new THREE.Color(),hab=[0xd8402a,0x2a6ad8,0xf2c23a,0x3aa85a,0xeeeeee,0x222222,0xe86aa8,0xf08a2a],peaux=[0xf0c8a0,0xd8a070,0x8a5a3a,0xf8dcc0];
      for(let i=0;i<n;i++){ic.setColorAt(i,col.set(hab[Math.random()*hab.length|0]).convertSRGBToLinear());it.setColorAt(i,col.set(Math.random()<.35?[0x3a2614,0x1a1410,0xc89a50][i%3]:peaux[i%4]).convertSRGBToLinear())}
      ic.userData.own=it.userData.own=1;g.add(ic,it);foule={ic,it,n,g};decor.add(g);majFoule(0,0)}else foule=null}
  /* piles de pneus à l'extérieur des virages, arbres là où il y a de la place */
  const pos=[];for(let i=0;i<TR.N;i+=6){const k=TR.K[i];if(Math.abs(k)<.4)continue;const sgn=k>0?-1:1,P=pose(i/TR.N*TR.L,sgn*(TW+1.05));if(Math.abs(P.x)>Ww/2-.15||Math.abs(P.z)>Lw/2-.85||distPiste(P.x,P.z)<TW+.95)continue;if(Math.abs(P.x)<Ww/2-1.4&&Math.abs(P.z)<Lw/2-1.7)continue;if(pos.some(q=>Math.hypot(q[0]-P.x,q[1]-P.z)<.2))continue;pos.push([P.x,P.z])}
  if(pos.length){const g=new THREE.TorusGeometry(.085,.042,8,16).rotateX(Math.PI/2),m=new THREE.MeshStandardMaterial({roughness:.9}),im=new THREE.InstancedMesh(g,m,pos.length*2),o=new THREE.Object3D(),col=new THREE.Color();im.castShadow=im.receiveShadow=true;
    pos.forEach(([x,z],i)=>{for(let k=0;k<2;k++){o.position.set(x,.045+k*.085,z);o.updateMatrix();im.setMatrixAt(i*2+k,o.matrix);im.setColorAt(i*2+k,col.set((i+k)%2?0xe8e6e0:0xc8281e).convertSRGBToLinear())}});im.userData.own=1;decor.add(im)}
  const arb=[];for(let e=0;e<900&&arb.length<40;e++){const x=rnd(-Ww/2-.1,Ww/2+.1),z=rnd(-Lw/2+.5,Lw/2-.5),r=rnd(.22,.42);if(distPiste(x,z)<TW+.22+r)continue;if(foule&&Math.abs(x)<Math.min(3.4,Ww*.38)/2+r&&Math.abs(z-foule.g.position.z)<.8)continue;
    if(arb.some(a=>Math.hypot(a[0]-x,a[1]-z)<a[2]+r))continue;if(pos.some(q=>Math.hypot(q[0]-x,q[1]-z)<r+.12))continue;arb.push([x,z,r])}
  if(arb.length){const g=new THREE.IcosahedronGeometry(1,2),pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),k=1+.12*(VN(x*3+5,z*3+5,256)-.5)+.08*Math.sin(y*7);pa.setXYZ(i,x*k,y*k*.8,z*k)}g.computeVertexNormals();
    const m=new THREE.MeshStandardMaterial({roughness:.85}),im=new THREE.InstancedMesh(g,m,arb.length*3),o=new THREE.Object3D(),col=new THREE.Color();im.castShadow=im.receiveShadow=true;
    arb.forEach(([x,z,r],i)=>{for(let k=0;k<3;k++){const a=k*2.1+i,d=k?r*.45:0,rr=k?r*.7:r;o.position.set(x+Math.cos(a)*d,r*1.2+k*.08,z+Math.sin(a)*d);o.scale.setScalar(rr);o.rotation.set(0,a,0);o.updateMatrix();im.setMatrixAt(i*3+k,o.matrix);
      im.setColorAt(i*3+k,col.setHSL(.24+Math.random()*.06,.45+Math.random()*.15,.2+Math.random()*.08+k*.03).convertSRGBToLinear())}});im.userData.own=1;decor.add(im)}}
function majFoule(T,joie){if(!foule)return;const o=new THREE.Object3D();for(let i=0;i<foule.n;i++){const[x,y,z]=fouleBase[i],h=joie?Math.max(0,Math.sin(T*9+i*1.7))*.06*joie:Math.sin(T*1.5+i)*.004;
  o.position.set(x,y+.04+h,z);o.rotation.set(0,Math.sin(i)*.3,0);o.scale.setScalar(1);o.updateMatrix();foule.ic.setMatrixAt(i,o.matrix);o.position.set(x,y+.1+h,z+.005);o.updateMatrix();foule.it.setMatrixAt(i,o.matrix)}
  foule.ic.instanceMatrix.needsUpdate=foule.it.instanceMatrix.needsUpdate=true}

/* ---------- fumée de pneus et poussière ---------- */
function particules(N,frag,blend){const g=new THREE.BufferGeometry(),P=new Float32Array(N*3),S=new Float32Array(N),A=new Float32Array(N),V=new Float32Array(N*3),L=new Float32Array(N),T=new Float32Array(N).fill(9);
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aS',new THREE.BufferAttribute(S,1));g.setAttribute('aA',new THREE.BufferAttribute(A,1));
  const m=new THREE.ShaderMaterial({uniforms:{tM:{value:flammeT},uPx:{value:500}},transparent:true,depthWrite:false,vertexShader:'attribute float aS,aA;uniform float uPx;varying float vA;void main(){vA=aA;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aS*uPx/-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader:frag,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:blend});const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=6;sc.add(pts);return{g,m,P,S,A,V,L,T,N,i:0}}
const fumee=particules(600,'uniform sampler2D tM;varying float vA;void main(){float a=texture2D(tM,gl_PointCoord).a*vA;gl_FragColor=vec4(vec3(.78,.77,.75)*a,a);}',THREE.OneMinusSrcAlphaFactor),
  feu=particules(400,'uniform sampler2D tM;varying float vA;void main(){float a=texture2D(tM,gl_PointCoord).a;vec3 c=mix(vec3(1.,.95,.75),vec3(1.,.4,.06),vA);gl_FragColor=vec4(c*a*(1.-vA)*1.3,0.);}',THREE.OneFactor);
function emet(s,x,y,z,vx,vy,vz,sz,l){const i=s.i;s.i=(s.i+1)%s.N;s.P.set([x,y,z],i*3);s.V.set([vx,vy,vz],i*3);s.S[i]=sz;s.L[i]=l;s.T[i]=0}
function anime(s,dt,fn){for(let i=0;i<s.N;i++){if(s.T[i]>=s.L[i]){s.A[i]=0;s.S[i]=0;continue}s.T[i]+=dt;const k=i*3;s.P[k]+=s.V[k]*dt;s.P[k+1]+=s.V[k+1]*dt;s.P[k+2]+=s.V[k+2]*dt;fn(s,i,s.T[i]/s.L[i],dt)}
  s.g.attributes.position.needsUpdate=s.g.attributes.aS.needsUpdate=s.g.attributes.aA.needsUpdate=true}

function layout(){const a=innerWidth/innerHeight;Ww=Lw*a;cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();const px=innerHeight/(2*Math.tan(cam.fov*Math.PI/360));fumee.m.uniforms.uPx.value=feu.m.uniforms.uPx.value=px;
  solMesh.scale.set(Ww+1,1,Lw+1);trace();peintSol();meubles();pieges();if(ph!=='attente')prepare();qrUrl=null}
let lw0=0,lh0=0;addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;clearTimeout(layout.t);layout.t=setTimeout(()=>{if(Math.abs(innerWidth/innerHeight-lw0/lh0)>.02){lw0=innerWidth;lh0=innerHeight;layout()}},300)});

/* ---------- HUD 2D ---------- */
const hud=$('hud'),c=hud.getContext('2d');R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;lw0=innerWidth;lh0=innerHeight;let qrUrl=null,qrCv=null;layout();
const v3=new THREE.Vector3(),ecr=(x,y,z)=>{v3.set(x,y,z).project(cam);return[(v3.x+1)/2*hud.width,(1-v3.y)/2*hud.height]};
function texte(s,x,y,z,col,max,poids=800){c.font=`${poids} ${z}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=z*.16;c.strokeStyle='rgba(0,0,0,.5)';c.lineJoin='round';c.strokeText(s,x,y,max);c.fillStyle=col||'#fff';c.fillText(s,x,y,max)}
function pastille(s,x,y,z,col,fond,max){c.font=`800 ${z}px ${FONT}`;const w=Math.min(max||1e9,c.measureText(s).width)+z*1.1;c.fillStyle=fond||'rgba(16,16,18,.75)';c.beginPath();c.roundRect(x-w/2,y-z*.8,w,z*1.6,z*.8);c.fill();c.textAlign='center';c.textBaseline='middle';c.fillStyle=col||'#fff';c.fillText(s,x,y+z*.04,max||1e9);return w}
function bandes(s,col,fond){const W=hud.width,L=hud.height,bh=Math.round(L*(MUR?.08:.07));for(const r of MUR?[2]:[0,1]){c.save();c.translate(W/2,r?bh/2:L-bh/2);if(r===1)c.rotate(Math.PI);c.fillStyle=fond||'rgba(16,16,18,.78)';c.fillRect(-W/2,-bh/2,W,bh);texte(s,0,0,bh*.42,col||'#fff',W*.9,700);c.restore()}}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=4;qrCv=toile((n+2*m)*k,(n+2*m)*k,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k)});return qrCv}
function panneau(x,y,w,h){const s=Math.min(hud.width,hud.height);c.fillStyle='rgba(16,16,18,.82)';c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,s*.03);c.fill()}
function salle(T){const W=hud.width,L=hud.height,s=Math.min(W,L),q=qr(),qs=s*.28,x=W/2,y=L*.47;
  panneau(x,y+qs*.13,qs*1.5,qs*1.75);c.imageSmoothingEnabled=false;c.drawImage(q,x-qs/2,y-qs/2-qs*.08,qs,qs);c.imageSmoothingEnabled=true;
  texte('Scanne pour jouer !',x,y+qs*.6,s*.032,'#ffcf50',qs*1.4);texte('Code de la course : '+code,x,y+qs*.8,s*.02,'#fff',qs*1.4,600);
  texte(relaisOk<0?'Connexion au relais…':'Course de petites voitures',x,y-qs*.64,s*.02,'rgba(255,255,255,.85)',qs*1.4,600);
  const n=humains().length,t=departA?Math.ceil(departA-T):0;bandes(n===0?'Scannez le QR code avec votre téléphone pour piloter une voiture':plein?'Course pleine : douze pilotes !':'Départ dans '+t+' s · '+n+' pilote'+(n>1?'s':'')+' · Le téléphone sert de volant');
  if(!ac)texte('Clique sur « Plein écran et son » pour activer le son',W/2,L*.86,s*.018,'rgba(255,255,255,.85)',W*.8,500)}
const fx=[];function flotte(p,txt,col,fond,dur=1.6){fx.push({p,txt,col,fond,t:now(),dur})}
const rangTxt=r=>r===1?'1er':r+'e';
function bord(x,z){if(MUR)return{nx:0,nz:1}; /* au mur, les noms restent à l'endroit, au-dessus de la voiture */const u=x/(Ww/2),w=z/(Lw/2);let nx=Math.sign(u)*Math.abs(u)**6,nz=Math.sign(w)*Math.abs(w)**6;const l=Math.hypot(nx,nz);if(l<1e-6)return{nx:0,nz:1};return{nx:nx/l,nz:nz/l}}
function noms(T,dt,list){const s=Math.min(hud.width,hud.height),z=s*.019;
  for(const p of list){const v=p.v;if(!v)continue;const x=v.g.position.x,zz=v.g.position.z,b=bord(x,zz),r=Math.atan2(-b.nx,b.nz);p.rot+=angle(p.rot,r)*Math.min(1,dt*3);
    const[sx,sy]=ecr(x-b.nx*.62,.3,zz-b.nz*.62);c.save();c.translate(sx,sy);c.rotate(p.rot);const txt=ph==='course'||ph==='fin'?rangTxt(ph==='fin'?p.rang:p.rl)+' · '+p.n:p.n;
    const w=pastille(txt,z*.5,0,z,'#fff',p.fini&&ph==='course'?'rgba(150,110,10,.9)':'rgba(16,16,18,.75)',s*.26);c.fillStyle=COULEURS[p.c][1];c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=z*.12;c.beginPath();c.arc(z*.1-w/2,0,z*.42,0,TAU);c.fill();c.stroke();c.restore()}
  for(const f of fx){const a=T-f.t,v=f.p.v;if(a>f.dur||!v)continue;const x=v.g.position.x,zz=v.g.position.z,[sx,sy]=ecr(x,.5,zz),k=Math.min(1,a*5),sc2=k<1?1+.3*Math.sin(k*Math.PI):1;
    c.save();c.translate(sx,sy);c.rotate(f.p.rot);c.translate(0,-s*.05-a*s*.025);c.scale(sc2,sc2);c.globalAlpha=clamp((f.dur-a)*3,0,1);pastille(f.txt,0,0,z*1.15,f.col,f.fond,s*.42);c.restore()}
  c.globalAlpha=1;for(let i=fx.length-1;i>=0;i--)if(T-fx[i].t>fx[i].dur)fx.splice(i,1)}
function feuxHud(k,go,a){const W=hud.width,L=hud.height,s=Math.min(W,L),pw=s*.56,x=W/2,y=L/2;panneau(x,y,pw,s*.3);texte(go?'Partez !':'Prêts ?',x,y-s*.09,s*.048,go?'#7dff7a':'#ffcf50',pw*.9);
  for(let i=0;i<5;i++){const cx=x+(i-2)*s*.095,cy=y+s*.025,on=!go&&i<k;c.fillStyle='#0c0c0e';c.beginPath();c.arc(cx,cy,s*.038,0,TAU);c.fill();const g=c.createRadialGradient(cx-s*.008,cy-s*.008,0,cx,cy,s*.032);
    if(go){g.addColorStop(0,'#d8ffd0');g.addColorStop(1,'#1aa82a')}else if(on){g.addColorStop(0,'#ffd0c8');g.addColorStop(.5,'#ff2a14');g.addColorStop(1,'#8a0a04')}else{g.addColorStop(0,'#3a2a2a');g.addColorStop(1,'#1a1212')}c.fillStyle=g;c.beginPath();c.arc(cx,cy,s*.03,0,TAU);c.fill()}
  texte('Tournez le téléphone comme un volant',x,y+s*.105,s*.02,'#fff',pw*.9,600)}
function tableau(T,titre){const W=hud.width,L=hud.height,s=Math.min(W,L),a=T-t0,list=[...jeu].sort((x,y)=>x.rang-y.rang),deux=list.length>6,rows=deux?Math.ceil(list.length/2):list.length,pw=Math.min(W*.86,s*(deux?1.2:.9)),hh=s*.2+rows*s*.064,x=W/2,y=L/2;
  c.globalAlpha=clamp(a*3,0,1);panneau(x,y,pw,hh);texte(titre,x,y-hh/2+s*.075,s*.052,'#ffcf50',pw*.9);
  list.forEach((p,i)=>{const col2=deux&&i>=rows?1:0,r=deux?i%rows:i,cx=deux?x+(col2?pw*.25:-pw*.25):x,cw=deux?pw*.48:pw*.9,cy=y-hh/2+s*.165+r*s*.064,z=s*(i<3?.034:.028);
    c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(cx-cw*.44,cy,z*.36,0,TAU);c.fill();c.textAlign='left';c.font=`${i<3?800:600} ${z}px ${FONT}`;c.fillStyle=i===0?'#ffcf50':'#fff';c.fillText(rangTxt(i+1)+'  '+p.n,cx-cw*.38,cy,cw*.55);
    c.textAlign='right';c.font=`800 ${z}px ${FONT}`;c.fillStyle='#fff';c.fillText(p.fini?chrono(p.temps):'tour '+Math.max(1,p.tour),cx+cw*.46,cy,cw*.3)});c.textAlign='center';c.globalAlpha=1}
const chrono=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
let conf=[];function confettis(){const s=Math.min(hud.width,hud.height),cols=['#ffd23a','#e8423a','#3a7be8','#3fbf5a','#ff7ac0','#ffffff'];conf=[...Array(160)].map(()=>({x:Math.random()*hud.width,y:-Math.random()*hud.height*.7,v:s*rnd(.15,.35),r:Math.random()*6,w:rnd(.6,1),c:cols[Math.random()*cols.length|0]}))}

/* ---------- boucle ---------- */
let tp=now();
function majVoiture(p,T,dt){const v=p.v;if(v.ci!==p.c)teinte(v,p.c);const P=pose(p.s,p.lat);let y=0,tang=0;
  if(p.air>0){const u=1-p.air/p.airT;y=4*.42*u*(1-u);tang=-(.5-u)*.55}
  const dir=Math.atan2(P.tx,P.tz)+Math.atan2(p.vl,Math.max(.6,p.vit))*.9,sp=p.spin>0?p.sd*TAU*(1-(p.spin)**2):0;v.g.position.set(P.x,y,P.z);v.g.rotation.set(tang,dir+sp,0);
  v.corps.rotation.z=-clamp(p.vl,-1,1)*.06;v.corps.position.y=p.choc>0?Math.sin(p.choc*40)*.012:0;v.an.position.set(P.x,.006,P.z);v.an.material.opacity=p.air>0?.35:.75;
  v.fl.visible=p.boost>0;if(p.boost>0){v.fl.scale.setScalar(.22+Math.random()*.12);if(Math.random()<dt*40){const b=pose(p.s-.3,p.lat);emet(feu,b.x,.1+y,b.z,-P.tx*.8,.1,-P.tz*.8,.13,.25)}}
  if(p.spin>0&&Math.random()<dt*30)emet(fumee,P.x+rnd(-.1,.1),.06,P.z+rnd(-.1,.1),rnd(-.2,.2),.25,rnd(-.2,.2),.32,1.2);
  if(Math.abs(p.lat)>LAT-.02&&p.vit>1&&Math.random()<dt*6)emet(fumee,P.x,.04,P.z,0,.15,0,.16,.6)}
function boucle(){const T=now(),dt=Math.min(.05,T-tp);tp=T;tick(dt);musique(T);
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu;
  if(ph==='attente')list.forEach((p,i)=>{const g=grille(i);p.s=g.s;p.lat=g.lat;p.vit=0;p.vl=0;p.air=p.spin=p.boost=0});
  for(const p of J.values()){const on=list.includes(p);if(!p.v&&on)p.v=visuel(p);if(!p.v)continue;p.v.g.visible=p.v.an.visible=on;if(on)majVoiture(p,T,dt)}
  vols(dt);anime(fumee,dt,(s,i,a)=>{s.A[i]=Math.sin(Math.PI*a)*.55;s.S[i]+=dt*.3});anime(feu,dt,(s,i,a)=>{s.A[i]=a;s.S[i]*=1-dt*1.5});
  for(const o of PG.list)if(o.k==='turbo')o.m.material.emissiveIntensity=.25+.2*Math.sin(T*6);
  feuxM.forEach((m,i)=>{m.emissiveIntensity=ph==='intro'&&i<feux?3:0});majFoule(T,ph==='fin'?1:premier&&ph==='course'?.6:0);
  R.render(sc,cam);c.clearRect(0,0,hud.width,hud.height);const W=hud.width,L=hud.height,s=Math.min(W,L);
  if(ph==='attente'){noms(T,dt,list);salle(T)}
  else if(ph==='intro'){noms(T,dt,list);feuxHud(feux,false,T-t0);bandes('Prêts ? La course part quand les feux s’éteignent')}
  else if(ph==='course'){noms(T,dt,list);const a=T-t0;if(a<1.2)feuxHud(5,true,a);const lead=[...jeu].sort((x,y)=>x.rl-y.rl)[0],tr=lead?Math.min(NT,Math.max(1,lead.tour)):1;
    if(premier)bandes(lead.n+' a gagné ! Fin dans '+Math.max(0,Math.ceil(15-(T-premier)))+' s','#ffcf50');else if(tr===NT)bandes('Dernier tour ! · En tête : '+(lead?lead.n:''),'#ffcf50');else bandes('Tour '+tr+' / '+NT+' · En tête : '+(lead?lead.n:''))}
  else if(ph==='fin'){noms(T,dt,list);const g=[...jeu].sort((x,y)=>x.rang-y.rang)[0];
    for(const q of conf){q.y+=q.v/60;q.r+=.12;c.save();c.translate(q.x+Math.sin(q.r)*8,q.y%(L+30));c.rotate(q.r);c.scale(Math.abs(Math.cos(q.r))*q.w+.1,q.w);c.fillStyle=q.c;c.fillRect(-s*.007,-s*.004,s*.014,s*.008);c.restore()}
    tableau(T,g?'Champion de la course : '+g.n+' !':'Bravo !');bandes('Bravo à tous ! Nouvelle course dans '+Math.max(0,Math.ceil(12-(T-t0)))+' s')}
  requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);

/* ---------- boutons ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{audio();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('vo_code',code);for(const id of[...J.keys()])retire(id);jeu=[];phase('attente');departA=0;relais()};
GEOGAME.salon({ph:()=>ph,n:()=>humains().length,passe:'fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,TR,partie,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},phase,get jeu(){return jeu},PG,pose,get S0(){return S0},get SR(){return SR},avance(s){t0-=s;if(departA)departA-=s;if(premier)premier-=s},distPiste};
}
