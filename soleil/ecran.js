/* 1, 2, 3 soleil : l'écran projeté au sol, ou au mur et sur une télé, voir MUR (un jardin vu de dessus, un tournesol géant au milieu).
   Chaque invité scanne le QR code : sa coccinelle part du bord de l'image. On danse, téléphone en main, pour la faire avancer.
   « 1, 2, 3… SOLEIL ! » : le tournesol s'ouvre, le jour se lève, plus personne ne bouge. Le téléphone qui bouge renvoie sa coccinelle au départ.
   Tout tourne seul, sans personne à l'ordinateur. */
{
/* MUR : l'image est au mur ou sur une télé. Tout se lit dans un seul sens ; les départs se rapprochent du centre (DM) pour écrire les prénoms à l'horizontale. */
const MUR=!!(window.ECRAN&&ECRAN.mur),DM=MUR?1.5:0;
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,lisse=x=>x*x*(3-2*x),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);
const EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"',FT='Lilita,"Arial Black",system-ui,'+EMO+',sans-serif',FN='Nunito,system-ui,"Segoe UI",'+EMO+',sans-serif';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('so_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('so_code',code)}
const NMAX=12,BOTS=['Tonton','Mamie','Le clown'],DUREE=170,INTRO=9,FIN=12,
  RH=.6,EF=1.24,RL=2.32,   /* cœur du tournesol, taille de la fleur, arrivée des coccinelles */
  VB=1/24,                 /* un chemin complet en 24 s de danse à fond */
  GRACE=1,SEUIL=.3;        /* délai pour se figer, puis mouvement toléré */

/* ---------- joueurs et déroulé ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,jeu=[],plein=false,relaisOk=-1,premier=0;
const S={e:'danse',t:0,dur:8,r:0,d:0,k:0,pas:.6,mot:0,leurre:false,ordre:[],io:0};
function now(){return performance.now()/1000}
function retire(id){const p=J.get(id);if(p&&p.v)detruit(p.v);J.delete(id)}
function humains(){return[...J.values()].filter(p=>!p.bot)}
function couleurLibre(c,id){const prises=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function nettoieNom(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Coccinelle'}
function nouveau(id,n,c,bot){return{id,n,c,E:0,h:[],rate:0,vu:now(),arr:now(),bot,prog:0,dp:0,de:0,rang:0,fini:0,pris:0,part:false,r:-1,b:0,niv:rnd(4.5,8),gaffe:0}}
function recoit(t,m){if(!m||typeof m.id!=='string'||m.id.length>12)return;let p=J.get(m.id);const T=now();
  if(!p){if(humains().length>=NMAX){plein=true;return}p=nouveau(m.id,nettoieNom(m.n),couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),false);J.set(m.id,p);tinte();if(ph==='attente'&&departA&&departA-T<8)departA=T+8}
  p.vu=T;if(typeof m.n==='string')p.n=nettoieNom(m.n);if(m.c!==p.cDem&&!p.part){p.cDem=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}
  p.r=m.r|0;const b=+m.b;p.b=isFinite(b)?b:0;
  const e=+m.e;if(isFinite(e)){if(e<p.E-1)p.h=[];p.E=e;p.h.push([T,e]);while(p.h.length>2&&p.h[0][0]<T-.7)p.h.shift()}}
function majRythme(p,dt){if(p.bot)return;const h=p.h,r=h.length>1&&h[h.length-1][0]>now()-.9?(h[h.length-1][1]-h[0][1])/Math.max(.25,h[h.length-1][0]-h[0][0]):0;p.rate+=(r-p.rate)*Math.min(1,dt*5)}

function phase(n){ph=n;t0=now();
  if(n==='intro')for(const p of jeu){p.prog=p.dp=0;p.rang=0;p.fini=0;p.pris=0}
  if(n==='jeu'){S.r=0;S.leurre=false;premier=0;danseSuivante();etape('danse',8.5);reprise()}
  if(n==='fin'){classe();fanfare();pluie();window.LUM&&LUM.signe('gagne')}
  diffuse(true);lampes()}
/* les lampes de la maison (lib/lumieres.js) : vertes quand on danse, orangées au « 1, 2, 3 », rouge orangé quand le tournesol regarde */
function lampes(){const L=window.LUM;if(!L)return;if(ph!=='jeu')L.auto();else L.ambiance(S.e==='soleil'?'rouge':S.e==='compte'?'orange':'vert')}
function partie(){for(const[id,p]of J)if(p.bot)retire(id);const H=humains().sort((a,b)=>a.arr-b.arr).slice(0,NMAX);
  let k=0;while(H.length<3){const p=nouveau('bot'+k,BOTS[k],couleurLibre([1,0,5][k],'bot'+k),true);p.arr=now()+k;J.set(p.id,p);H.push(p);k++}
  for(const p of J.values())p.part=H.includes(p);jeu=H;phase('intro')}
function classe(){[...jeu].sort((a,b)=>(a.fini||1e9)-(b.fini||1e9)||b.prog-a.prog).forEach((p,i)=>p.rang=i+1)}
function etape(e,dur){S.e=e;S.t=now();S.dur=dur;diffuse(true);lampes()}
function danseSuivante(){if(S.io>=S.ordre.length){S.ordre=DANSES.map((_,i)=>i).sort(()=>Math.random()-.5);S.io=0}S.d=S.ordre[S.io++]}
function attrape(p,T){p.pris=T;p.de=p.prog;p.prog=0;flotte(p,'Repéré !','#fff','rgba(196,40,26,.94)',2.6);zap()}
function tick(dt){const T=now();
  for(const p of J.values())majRythme(p,dt);
  if(ph==='attente'){for(const[id,p]of J)if(!p.bot&&T-p.vu>9)retire(id);const n=humains().length;plein=n>=NMAX;
    if(n===0)departA=0;else{if(!departA)departA=T+(n>=2?20:30);if(n>=2&&departA-T>20)departA=T+20}if(departA&&T>=departA&&n>0)partie()}
  else if(ph==='intro'){const k=Math.ceil(INTRO-(T-t0));if(k!==tick.k){tick.k=k;if(k>0&&k<4)bip(k)}if(T-t0>=INTRO)phase('jeu')}
  else if(ph==='jeu'){const a=T-S.t;
    /* le tournesol : il dort (on danse), il compte, puis il s'ouvre… ou c'était une fausse alerte */
    if(S.e==='danse'){if(a>=S.dur){S.k=0;S.pas=rnd(.42,.85);etape('compte',S.pas*3.35)}}
    else if(S.e==='compte'){const k=Math.min(3,Math.floor(a/S.pas)+1);if(k!==S.k){S.k=k;toc(k)}
      if(a>=S.dur){if(S.r>=1&&!S.leurre&&Math.random()<.28){S.leurre=true;S.mot=Math.random()*LEURRES.length|0;etape('leurre',2.8);couac()}
        else{S.leurre=false;S.r++;etape('soleil',rnd(4.4,5.6));for(const p of jeu)if(p.bot)p.gaffe=Math.random()<.16?S.t+rnd(1.3,3.2):0;soleilSon()}}}
    else if(S.e==='leurre'){if(a>=S.dur)etape('danse',rnd(2.8,4.5))}
    else if(a>=S.dur){danseSuivante();etape('danse',rnd(6.5,10));reprise()}
    let tete=0;for(const p of jeu)tete=Math.max(tete,p.fini?1:p.prog);
    for(const p of jeu){if(p.bot)p.rate=S.e==='soleil'?0:p.niv*(.75+.25*Math.sin(T*1.3+p.arr));
      if(p.fini)continue;if(p.pris){if(T-p.pris>1.75)p.pris=0;continue}
      if(S.e!=='soleil'){const f=clamp((p.rate-1.5)/8,0,1);p.prog+=dt*VB*f*(1+.6*(tete-p.prog));   /* les derniers rattrapent un peu */
        if(p.prog>=1){p.prog=1;p.fini=T;if(!premier)premier=T;classe();flotte(p,p.rang===1?'Premier au tournesol !':'Arrivé !','#2a1a04','rgba(255,201,58,.96)',2.6);arriveSon()}}
      else if(a>GRACE&&a<S.dur-.25&&p.prog>.01&&(p.bot?p.gaffe&&T>p.gaffe:p.r===S.r&&p.b>SEUIL))attrape(p,T)}
    const dernier=Math.max(...jeu.map(p=>p.fini||0));
    if(jeu.every(p=>p.fini)?T-dernier>2.5:S.e==='danse'&&(premier?T-premier>32:T-t0>DUREE))phase('fin')}
  else if(ph==='fin'){if(T-t0>FIN){departA=humains().length?T+8:0;phase('attente')}}
  diffuse(false)}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<.2)return;derDiff=T;if(ph==='jeu')classe();
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu,t=ph==='attente'?(departA?departA-T:0):ph==='intro'?INTRO-(T-t0):ph==='fin'?FIN-(T-t0):0,
    m={ph,t:+t.toFixed(1),n:humains().length,plein,e:S.e,r:S.r,d:S.d,j:list.map(p=>[p.id,p.n,p.c,Math.round(p.prog*100),p.rang,p.fini?1:0,p.pris?1:0])};
  const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+'/e',s,{qos:0})}

/* ---------- relais : l'écran écoute sur tous les relais à la fois ---------- */
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}
relais();

/* ---------- sons (après un clic sur « Plein écran et son ») ---------- */
let ac=null,sortie=null,bruitB=null,zik=null;
function audio(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.7;sortie.connect(k).connect(ac.destination);
  zik=ac.createGain();zik.gain.value=0;zik.connect(sortie);
  bruitB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ac=null}}
function ton(type,f,t,d,v,f2,vers){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(vers||sortie);o.start(t);o.stop(t+d+.02)}
function souffle(t,d,v,f0,f1,type,vers){if(!ac)return;const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruitB;b.loop=true;f.type=type||'bandpass';f.Q.value=1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.02,d*.2));g.gain.exponentialRampToValueAtTime(.0005,t+d);b.connect(f).connect(g).connect(vers||sortie);b.start(t,Math.random()*.5);b.stop(t+d+.05)}
const mf=m=>440*2**((m-69)/12);
function tinte(){if(!ac)return;const t=ac.currentTime;ton('sine',1568,t,.2,.07);ton('sine',2093,t+.07,.25,.05)}
function bip(k){if(!ac)return;ton('triangle',k>1?523:784,ac.currentTime,.25,.12)}
function toc(k){if(!ac)return;const t=ac.currentTime,f=[523,622,740][k-1];ton('sine',f*2,t,.09,.22);ton('triangle',f,t,.16,.16);souffle(t,.03,.12,2500,1800)}
function soleilSon(){if(!ac)return;const t=ac.currentTime;[72,76,79,84,88].forEach((m,i)=>{ton('sine',mf(m),t+i*.035,2.2,.09);ton('triangle',mf(m+12),t+i*.035,1.1,.025)});souffle(t,1.4,.1,5000,9000,'highpass');
  if(window.VOIX&&VOIX.naturelle())VOIX.dit('Soleil !')}
function couac(){if(!ac)return;const t=ac.currentTime;ton('sawtooth',233,t,.28,.07,196);ton('sawtooth',196,t+.3,.5,.07,147);if(window.VOIX&&VOIX.naturelle())VOIX.dit(LEURRES[S.mot].toLowerCase()+' !')}
function zap(){if(!ac)return;const t=ac.currentTime;ton('square',880,t,.4,.06,110);souffle(t,.25,.12,3000,600);ton('sine',180,t+.42,.25,.12,90)}
function arriveSon(){if(!ac)return;const t=ac.currentTime;[72,76,79,84].forEach((m,i)=>ton('triangle',mf(m),t+i*.08,.3,.1))}
function reprise(){if(!ac)return;const t=ac.currentTime;souffle(t,.35,.08,600,5000,'bandpass')}
function fanfare(){if(!ac)return;const t=ac.currentTime;[[72,0],[76,.15],[79,.3],[84,.45],[79,.7],[84,.85],[88,1.05]].forEach(([m,d])=>{ton('triangle',mf(m),t+d,.4,.12);ton('square',mf(m-12),t+d,.22,.03)})}
/* musique de danse du jeu (originale) : elle joue tant que le tournesol dort et se tait au « Soleil ! » */
const BPM=124,PAS=60/BPM/4,ACC=[[48,0],[45,1],[41,0],[43,0]],BAS=[0,-1,0,-1,12,-1,0,7,-1,0,-1,12,10,-1,7,-1],
  MEL=[72,-1,76,79,-1,76,-1,72,74,-1,-1,76,-1,-1,-1,-1,72,-1,76,79,-1,81,-1,79,76,-1,74,-1,72,-1,-1,-1];
let mPas=-1;
function musique(T){if(!ac)return;const joue=ph==='jeu'&&S.e!=='soleil',doux=ph==='intro'||ph==='fin';zik.gain.setTargetAtTime(joue?1:doux?.45:0,ac.currentTime,joue?.05:.03);
  const pos=Math.floor(T/PAS);if(pos===mPas)return;mPas=pos;const t=ac.currentTime+.03;
  if(!joue&&!doux){if((ph==='jeu'||ph==='attente')&&Math.random()<.05){const f=rnd(2600,4200);ton('sine',f,t,.07,.03,f*1.25);ton('sine',f*1.1,t+.09,.06,.025,f*1.3)}return}
  const p16=pos%16,[rac,min]=ACC[(pos>>4)%4];
  if(p16%4===0){ton('sine',150,t,.17,.5,45,zik);souffle(t,.02,.1,3000,800,'bandpass',zik)}
  if(p16%8===4)souffle(t,.1,.22,1900,1300,'bandpass',zik);
  if(p16%2===1)souffle(t,.035,p16%4===3?.07:.04,8500,7500,'highpass',zik);
  if(BAS[p16]>=0)ton('triangle',mf(rac-12+BAS[p16]),t,.17,.2,0,zik);
  if(p16%8===2||p16%8===5)for(const i of[0,min?3:4,7])ton('square',mf(rac+12+i),t,.09,.022,0,zik);
  const n=MEL[pos%32];if(n>0&&joue){const tr=rac===45?-3:rac===41?5:rac===43?-5:0,m=n+(tr===5?-7:tr===-5?-5:tr===-3?-3:0);ton('triangle',mf(m),t,.16,.07,0,zik);ton('sine',mf(m+12),t,.1,.02,0,zik)}}
function battement(T){return Math.pow(1-((T/PAS/4)%1),2)}

/* ---------- rendu 3D ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),Lw=10,H=14,cam=new THREE.PerspectiveCamera(40,1,4,60);cam.up.set(0,0,-1);
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const hemi=new THREE.HemisphereLight(0xffffff,0xffffff,1);sc.add(hemi);
const astre=new THREE.DirectionalLight(0xffffff,1);astre.castShadow=true;astre.shadow.mapSize.set(2048,2048);astre.shadow.bias=-.0004;astre.shadow.normalBias=.02;astre.shadow.radius=3;
Object.assign(astre.shadow.camera,{left:-12,right:12,top:8,bottom:-8,near:1,far:70});astre.shadow.camera.updateProjectionMatrix();sc.add(astre);
const coeurL=new THREE.PointLight(lin(0xffc850),0,8,1.5);coeurL.position.set(0,1.9,0);sc.add(coeurL);
/* nuit bleutée (on danse) et plein soleil (on se fige) : on passe de l'une à l'autre */
const AMB={nuit:{ciel:lin(0x7f9fe8),sol:lin(0x1c4038),hi:.62,astre:lin(0xa8c4ff),ai:1.05,pos:V3(-.42,1,.3),expo:1.02},
  jour:{ciel:lin(0xfff2d0),sol:lin(0x6a8a34),hi:.48,astre:lin(0xffeec4),ai:1.6,pos:V3(.34,1,-.4),expo:.94}};
function ambiance(j){const a=AMB.nuit,b=AMB.jour;hemi.color.copy(a.ciel).lerp(b.ciel,j);hemi.groundColor.copy(a.sol).lerp(b.sol,j);hemi.intensity=mix(a.hi,b.hi,j);
  astre.color.copy(a.astre).lerp(b.astre,j);astre.intensity=mix(a.ai,b.ai,j);astre.position.copy(a.pos).lerp(b.pos,j).normalize().multiplyScalar(30);R.toneMappingExposure=mix(a.expo,b.expo,j);coeurL.intensity=j*.5}
const tex=(cv,rep,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t},
  toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffffff');g.addColorStop(.3,'#cfe2f4');g.addColorStop(.52,'#8fae8a');g.addColorStop(1,'#2a4a24');x.fillStyle=g;x.fillRect(0,0,w,h);
    const r=x.createRadialGradient(360,40,0,360,40,90);r.addColorStop(0,'rgba(255,250,220,1)');r.addColorStop(1,'rgba(255,250,220,0)');x.fillStyle=r;x.fillRect(0,0,w,h)});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
function relief(cv,k){const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data,o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d'),im=x.createImageData(w,h),d=im.data,L=i=>(src[i*4]*.3+src[i*4+1]*.59+src[i*4+2]*.11)/255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=L(j*w+(i+1)%w)-L(j*w+(i-1+w)%w),b=L(((j+1)%h)*w+i)-L(((j-1+h)%h)*w+i),nx=-a*k,ny=-b*k,l=Math.hypot(nx,ny,1),q=(j*w+i)*4;d[q]=(nx/l*.5+.5)*255;d[q+1]=(-ny/l*.5+.5)*255;d[q+2]=(1/l*.5+.5)*255;d[q+3]=255}
  x.putImageData(im,0,0);return o}
/* bruit de valeur raccordable */
const VN=(()=>{const P=new Float32Array(65536).map(()=>Math.random());return(x,y,per)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),g=(a,b)=>P[(((b%per)+per)%per)*256+(((a%per)+per)%per)];
  return mix(mix(g(xi,yi),g(xi+1,yi),u),mix(g(xi,yi+1),g(xi+1,yi+1),u),v)}})();
const fbm=(x,y,per,o=5)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*VN(x*f,y*f,per*f);f*=2;a*=.5}return s};

/* ---------- la pelouse ---------- */
const herbe=toile(1024,1024,(x,w,h)=>{const im=x.createImageData(w,h),d=im.data,S2=6;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=i/w*S2,v=j/h*S2,n=fbm(u,v,S2,4),m=fbm(u*3+5,v*3+9,S2*3,3),k=(j*w+i)*4,cl=.7+(n-.5)*.8;d[k]=(46+44*m)*cl;d[k+1]=(104+40*m)*cl;d[k+2]=(30+16*m)*cl;d[k+3]=255}x.putImageData(im,0,0);
  x.lineCap='round';for(let i=0;i<34000;i++){const px=Math.random()*w,py=Math.random()*h,a=Math.random()*TAU,l=5+Math.random()*14,dx=Math.cos(a)*l,dy=Math.sin(a)*l,q=Math.random();
    x.strokeStyle=`hsla(${72+q*46},${36+Math.random()*30}%,${14+Math.random()*36}%,.8)`;x.lineWidth=.7+Math.random()*1.4;
    for(const ox of px<20?[0,w]:px>w-20?[0,-w]:[0])for(const oy of py<20?[0,h]:py>h-20?[0,-h]:[0]){x.beginPath();x.moveTo(px+ox,py+oy);x.quadraticCurveTo(px+ox+dx*.5+dy*.25,py+oy+dy*.5-dx*.25,px+ox+dx,py+oy+dy);x.stroke()}}});
const TX={herbe:tex(herbe,1),herbeN:tex(relief(herbe,3),1,false),
  rond:tex(toile(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),0,false),
  taches:tex(toile(256,256,(x,w,h)=>{const im=x.createImageData(w,h),d=im.data;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const n=fbm(i/w*5+3,j/h*5+7,64,4),k=(j*w+i)*4;d[k]=8;d[k+1]=30;d[k+2]=14;d[k+3]=clamp((n-.42)*5,0,1)*70}x.putImageData(im,0,0)})),
  petale:tex(toile(128,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#f7bc00');g.addColorStop(.45,'#f2a300');g.addColorStop(.82,'#e07c00');g.addColorStop(1,'#a85000');x.fillStyle=g;x.fillRect(0,0,w,h);
    for(let i=0;i<15;i++){const u=(i+.5)/15;x.strokeStyle=`rgba(176,96,0,${.14+Math.random()*.2})`;x.lineWidth=1+Math.random()*1.3;x.beginPath();x.moveTo(mix(w*.5,u*w,.45),h);x.quadraticCurveTo(u*w,h*.5,mix(w*.5,u*w,.75),0);x.stroke()}
    x.strokeStyle='rgba(150,80,0,.35)';x.lineWidth=2.5;x.beginPath();x.moveTo(w/2,h);x.lineTo(w/2,h*.08);x.stroke()})),
  feuille:tex(toile(256,256,(x,w,h)=>{const g=x.createLinearGradient(0,h,0,0);g.addColorStop(0,'#27601e');g.addColorStop(1,'#3c8a2a');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.strokeStyle='rgba(176,214,110,.55)';x.lineWidth=4;x.beginPath();x.moveTo(w/2,h);x.lineTo(w/2,0);x.stroke();x.lineWidth=1.8;
    for(let i=1;i<10;i++){const y=h-i*h/10.5;for(const s of[-1,1]){x.beginPath();x.moveTo(w/2,y);x.quadraticCurveTo(w/2+s*w*.2,y-h*.03,w/2+s*w*.5,y-h*.16);x.stroke()}}
    for(let i=0;i<900;i++){x.fillStyle=`rgba(${20+Math.random()*30},${70+Math.random()*60},20,.18)`;x.fillRect(Math.random()*w,Math.random()*h,3,3)}})),
  fleur:tex(toile(64,64,x=>{x.translate(32,32);x.fillStyle='#fff';for(let i=0;i<13;i++){x.save();x.rotate(i/13*TAU);x.beginPath();x.ellipse(0,-18,5.2,12,0,0,TAU);x.fill();x.restore()}x.fillStyle='#f2b21a';x.beginPath();x.arc(0,0,8.5,0,TAU);x.fill();x.fillStyle='#d88a10';x.beginPath();x.arc(1.5,1.5,5,0,TAU);x.fill()})),
  trait:tex(toile(64,64,x=>{const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'rgba(255,240,170,0)');g.addColorStop(.5,'rgba(255,252,230,1)');g.addColorStop(1,'rgba(255,240,170,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),0,false),
  rayon:tex(toile(256,256,x=>{const g=x.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,244,190,1)');g.addColorStop(.3,'rgba(255,226,130,.6)');g.addColorStop(1,'rgba(255,214,110,0)');x.fillStyle=g;x.fillRect(0,0,256,256)}),0,false)};
const solM=new THREE.MeshStandardMaterial({map:TX.herbe,normalMap:TX.herbeN,normalScale:new THREE.Vector2(.9,.9),roughness:.95,envMapIntensity:.25});
const solMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),solM);solMesh.rotation.x=-Math.PI/2;solMesh.receiveShadow=true;sc.add(solMesh);
const tachesMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:TX.taches,transparent:true,depthWrite:false}));tachesMesh.rotation.x=-Math.PI/2;tachesMesh.position.y=.006;sc.add(tachesMesh);

/* ---------- le tournesol : grandes feuilles, sépales, deux couronnes de pétales qui se replient, cœur en spirale de graines ---------- */
/* une lame (pétale ou feuille) : base à l'origine, pointe vers +z, face vers le haut */
function lame(L,Wd,prof,arc,creux,nu=14,nv=6){const pos=[],uv=[],idx=[];for(let i=0;i<=nu;i++){const u=i/nu,w=Wd*prof(u);for(let j=0;j<=nv;j++){const v=j/nv*2-1,x=v*w;pos.push(x,arc*L*Math.sin(Math.PI*u)-creux*x*x/Wd,u*L);uv.push(v*.5+.5,u)}}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,a+1,b,b+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
const FL=new THREE.Group();FL.scale.setScalar(EF);sc.add(FL);const PET=[];
const petM=new THREE.MeshStandardMaterial({map:TX.petale,roughness:.58,side:THREE.DoubleSide,envMapIntensity:.3}),
  vertM=new THREE.MeshStandardMaterial({map:TX.feuille,roughness:.62,side:THREE.DoubleSide,envMapIntensity:.4}),
  sepM=new THREE.MeshStandardMaterial({color:lin(0x4f8a2c),roughness:.7,side:THREE.DoubleSide});
{const terre=new THREE.Mesh(new THREE.CircleGeometry(1.15,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:TX.rond,color:0x120c06,transparent:true,opacity:.75,depthWrite:false}));terre.position.y=.012;FL.add(terre);
  const fg=lame(1.5,.5,u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.55)),.8),.1,.22,16,8);
  for(let i=0;i<5;i++){const a=i/5*TAU+.45+rnd(-.12,.12),p=new THREE.Group(),m=new THREE.Mesh(fg,vertM);m.castShadow=m.receiveShadow=true;p.add(m);p.rotation.order='YXZ';p.rotation.set(rnd(-.03,.06),a,rnd(-.15,.15));p.position.set(Math.sin(a)*.28,.05+i*.012,Math.cos(a)*.28);p.scale.setScalar(rnd(.92,1.08));FL.add(p)}
  const pose=(geo,mat,n,ray,y,dec,ferme,ouvert,ech)=>{for(let i=0;i<n;i++){const a=(i+dec)/n*TAU+rnd(-.03,.03),p=new THREE.Group(),m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;p.add(m);p.rotation.order='YXZ';p.rotation.y=a;p.position.set(Math.sin(a)*ray,y,Math.cos(a)*ray);
      p.scale.set(rnd(.9,1.08),1,ech*rnd(.93,1.05));FL.add(p);PET.push({p,ferme:ferme+rnd(-.08,.08),ouvert:ouvert+rnd(-.07,.07),ph:Math.random(),w:Math.random()*TAU})}};
  const prof=u=>.22*(1-u)+.78*Math.pow(Math.sin(Math.PI*Math.pow(u,.8)),.9),pg=lame(.95,.2,prof,.07,.3);
  pose(lame(.5,.1,u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.5)),.7),.05,.3,8,4),sepM,17,RH*.95,.13,.25,1.15,.18,1);
  pose(pg,petM,24,RH*.9,.2,0,2.25,-.07,1);pose(pg,petM,24,RH*.84,.26,.5,2.1,.05,.86)}
const coeurM=new THREE.MeshStandardMaterial({color:lin(0x2a1808),roughness:.9,emissive:lin(0xff8a10),emissiveIntensity:0});
{const d=new THREE.Mesh(new THREE.SphereGeometry(RH,48,14,0,TAU,0,Math.PI/2),coeurM);d.scale.y=.4;d.position.y=.19;d.castShadow=d.receiveShadow=true;FL.add(d);
  const N=760,im=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),new THREE.MeshStandardMaterial({roughness:.6,envMapIntensity:.6}),N),o=new THREE.Object3D(),cc=new THREE.Color(),c1=lin(0xa2a63a),c2=lin(0x4a2c10),c3=lin(0x2c1608),c4=lin(0xe0a020);
  for(let i=0;i<N;i++){const t=Math.sqrt((i+.5)/N),r=RH*.985*t,a=i*2.399963;o.position.set(Math.cos(a)*r,.19+.4*Math.sqrt(Math.max(0,RH*RH-r*r))+.004,Math.sin(a)*r);const s=.017+.013*t;o.scale.set(s,s*.8,s);o.updateMatrix();im.setMatrixAt(i,o.matrix);
    if(t<.34)cc.copy(c1).lerp(c2,t/.34);else if(t<.8)cc.copy(c2).lerp(c3,Math.random());else cc.copy(c3).lerp(c4,clamp((t-.8)/.1,0,1)*rnd(.75,1));im.setColorAt(i,cc)}
  im.castShadow=true;FL.add(im)}
/* les rayons du soleil qui balaient la pelouse quand le tournesol regarde */
const rayons=new THREE.Group();rayons.position.y=.04;sc.add(rayons);const rayM=new THREE.MeshBasicMaterial({map:TX.rayon,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.CircleGeometry(13,10,i/7*TAU+rnd(-.1,.1),rnd(.16,.4)).rotateX(-Math.PI/2),rayM);m.renderOrder=3;rayons.add(m)}
let jourV=1,ouvV=1,ouvVit=0;
function fleurit(T,dt,cible){ouvVit+=((cible-ouvV)*70-ouvVit*10)*dt;ouvV=clamp(ouvV+ouvVit*dt,-.05,1.2);
  for(const q of PET){const o=clamp(ouvV*1.45-q.ph*.45,-.1,1.15),k=o<=0?0:o>=1?1+(o-1)*.5:lisse(o);q.p.rotation.x=-(mix(q.ferme,q.ouvert,k)+Math.sin(T*1.1+q.w)*.025)}
  coeurM.emissiveIntensity=jourV*.08;FL.rotation.y=Math.sin(T*.2)*.04;rayons.rotation.y=T*.16;rayM.opacity=.14*jourV*clamp(ouvV,0,1)}

/* ---------- les coccinelles ---------- */
const moitie=s=>{const g=new THREE.SphereGeometry(1,18,14,s<0?-Math.PI/2:Math.PI/2,Math.PI,0,Math.PI/2),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*.5+.5,p.getZ(i)*.5+.5);g.translate(0,0,-.8);return g};
const GB={eg:moitie(-1),ed:moitie(1),boule:new THREE.SphereGeometry(1,16,12),patte:new THREE.CapsuleGeometry(.011,.15,3,6).rotateZ(Math.PI/2),ant:new THREE.CylinderGeometry(.006,.006,.13,5).translate(0,.065,0),
  aile:new THREE.PlaneGeometry(.2,.52).rotateX(-Math.PI/2).translate(0,0,-.26),sol:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)};
const noirM=new THREE.MeshPhysicalMaterial({color:lin(0x15110f),roughness:.3,clearcoat:.8,clearcoatRoughness:.2}),blancM=new THREE.MeshStandardMaterial({color:lin(0xf6f0e4),roughness:.5}),
  aileM=new THREE.MeshBasicMaterial({color:0xe6eef4,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}),pierreG=new THREE.IcosahedronGeometry(1,1);
function robe(ci){const col=COULEURS[ci][1],k=new THREE.Color(col),sombre=k.r*.3+k.g*.59+k.b*.11<.3,pt=sombre?'#ff5a44':'#15110f';
  return tex(toile(256,256,(x,w,h)=>{x.fillStyle=col;x.fillRect(0,0,w,h);const g=x.createRadialGradient(w*.5,h*.45,10,w*.5,h*.5,w*.62);g.addColorStop(0,'rgba(255,255,255,.06)');g.addColorStop(1,'rgba(0,0,0,.3)');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.fillStyle=pt;x.fillRect(w/2-3,0,6,h);for(const[a,b,r]of[[.3,.3,.085],[.7,.3,.085],[.2,.56,.075],[.8,.56,.075],[.34,.8,.06],[.66,.8,.06],[.5,.13,.075]]){x.beginPath();x.arc(a*w,b*h,r*w,0,TAU);x.fill()}}))}
function visuel(p){const g=new THREE.Group(),add=(geo,mat,x,y,z,par=g)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
  const mat=new THREE.MeshPhysicalMaterial({map:robe(p.c),roughness:.28,clearcoat:1,clearcoatRoughness:.1,envMapIntensity:.45}),dos=new THREE.Group();dos.position.y=.05;dos.scale.set(.2,.17,.25);g.add(dos);
  const el=[-1,1].map(s=>{const piv=new THREE.Group();piv.position.z=.8;add(s<0?GB.eg:GB.ed,mat,0,0,0,piv);dos.add(piv);return piv});
  add(GB.boule,noirM,0,.045,0).scale.set(.185,.05,.235);add(GB.boule,noirM,0,.07,.2).scale.set(.15,.1,.1);add(GB.boule,noirM,0,.06,.3).scale.setScalar(.068);
  for(const s of[-1,1]){add(GB.boule,blancM,s*.085,.135,.235).scale.set(.04,.02,.035);const a=add(GB.ant,noirM,s*.035,.07,.35);a.rotation.set(1.15,0,-s*.55)}
  const pattes=[];for(const s of[-1,1])for(const z of[-.1,.04,.18]){const piv=new THREE.Group();piv.position.set(s*.15,.03,z);add(GB.patte,noirM,s*.09,0,0,piv);g.add(piv);pattes.push(piv)}
  const ailes=[-1,1].map(s=>{const piv=new THREE.Group();piv.position.set(s*.04,.16,.12);const m=new THREE.Mesh(GB.aile,aileM);piv.add(m);piv.visible=false;g.add(piv);return piv});
  const halo=new THREE.Mesh(GB.sol,new THREE.MeshBasicMaterial({map:TX.rond,color:new THREE.Color(COULEURS[p.c][1]),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));halo.renderOrder=2;sc.add(halo);
  const trait=new THREE.Mesh(GB.sol,new THREE.MeshBasicMaterial({map:TX.trait,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));trait.renderOrder=4;trait.visible=false;sc.add(trait);
  sc.add(g);return{g,mat,el,pattes,ailes,halo,trait,ci:p.c,spot:null,vol:0,cap:null}}
function detruit(v){for(const o of[v.g,v.halo,v.trait])sc.remove(o);v.mat.map.dispose();v.mat.dispose();v.halo.material.dispose();v.trait.material.dispose()}
function teinte(v,ci){v.ci=ci;v.mat.map.dispose();v.mat.map=robe(ci);v.halo.material.color.set(COULEURS[ci][1])}

/* ---------- mise en page : départs à gauche et à droite, chemins de galets vers le tournesol, décor ---------- */
let Ww=10,spots=[],nL=-1,qrUrl=null,qrCv=null,galets=null;const decor=new THREE.Group();sc.add(decor);
function places(n){const out=[],m=[Math.ceil(n/2),Math.floor(n/2)],amp=Lw-4.4;
  for(let i=0;i<n;i++){const s=i%2,k=i>>1,mm=m[s],f=mm>1?k/(mm-1)-.5:0,cote=s?1:-1,z=f*Math.min(amp,(mm-1)*1.6),an=f*Math.min(2.1,(mm-1)*.5);
    out.push({cote,A:{x:cote*(Ww/2-1.05-DM),z},B:{x:cote*Math.cos(an)*RL,z:Math.sin(an)*RL},E:{x:cote*(Ww/2-(MUR?(.6+DM)/2:.3)),z},esp:mm>1?Math.min(amp,(mm-1)*1.6)/(mm-1):3})}return out}
const dSeg=(x,z,a,b)=>{const vx=b.x-a.x,vz=b.z-a.z,t=clamp(((x-a.x)*vx+(z-a.z)*vz)/(vx*vx+vz*vz),0,1);return Math.hypot(x-a.x-vx*t,z-a.z-vz*t)};
function jardin(){decor.traverse(o=>{if(o.isMesh&&o.userData.own)o.geometry.dispose()});decor.clear();if(galets){sc.remove(galets);galets.material.dispose()}
  /* galets plats le long de chaque chemin */
  {const P=[];for(const s of spots){const L=Math.hypot(s.B.x-s.A.x,s.B.z-s.A.z),n=Math.max(3,Math.round(L/.4));for(let i=1;i<n;i++){const t=i/n;P.push([mix(s.A.x,s.B.x,t)+rnd(-.03,.03),mix(s.A.z,s.B.z,t)+rnd(-.03,.03)])}}
    galets=new THREE.InstancedMesh(pierreG,new THREE.MeshStandardMaterial({roughness:.85,flatShading:true}),Math.max(1,P.length));const o=new THREE.Object3D(),cc=new THREE.Color();
    P.forEach(([x,z],i)=>{const r=rnd(.06,.095);o.position.set(x,.005,z);o.scale.set(r*rnd(1,1.4),r*.28,r);o.rotation.y=Math.random()*6;o.updateMatrix();galets.setMatrixAt(i,o.matrix);galets.setColorAt(i,cc.copy(lin([0xb4ad9c,0x9a9488,0xc4beae,0x847f76][i%4])))});
    galets.count=P.length;galets.receiveShadow=galets.castShadow=true;sc.add(galets)}
  const pris=[],libre=(x,z,r)=>{if(Math.abs(x)>Ww/2-r-.15||Math.abs(z)>Lw/2-r-.15||Math.hypot(x,z)<RL+.45+r)return false;for(const s of spots)if(dSeg(x,z,s.E,s.B)<.42+r)return false;for(const q of pris)if(Math.hypot(x-q[0],z-q[1])<r+q[2])return false;return true},
    cherche=r=>{for(let i=0;i<200;i++){const x=rnd(-Ww/2,Ww/2),z=rnd(-Lw/2,Lw/2);if(libre(x,z,r)){pris.push([x,z,r]);return[x,z]}}return null};
  {const N=110,im=new THREE.InstancedMesh(GB.sol,new THREE.MeshStandardMaterial({map:TX.fleur,alphaTest:.5,roughness:.8}),N),o=new THREE.Object3D(),cc=new THREE.Color();let k=0;
    for(let i=0;i<N;i++){const q=cherche(.07);if(!q)break;const s=rnd(.15,.26);o.position.set(q[0],.03+Math.random()*.03,q[1]);o.scale.set(s,1,s);o.rotation.set(rnd(-.15,.15),Math.random()*6,rnd(-.15,.15));o.updateMatrix();im.setMatrixAt(k,o.matrix);im.setColorAt(k,cc.copy(lin(i%4===3?0xffd83a:i%9===5?0xf0b8e0:0xffffff)));k++}
    im.count=k;decor.add(im)}
  {const N=14,im=new THREE.InstancedMesh(pierreG,new THREE.MeshStandardMaterial({roughness:.9,flatShading:true}),N),o=new THREE.Object3D(),cc=new THREE.Color();let k=0;
    for(let i=0;i<N;i++){const r=rnd(.06,.15),q=cherche(r);if(!q)break;o.position.set(q[0],r*.12,q[1]);o.scale.set(r*rnd(1,1.5),r*.5,r);o.rotation.set(0,Math.random()*6,0);o.updateMatrix();im.setMatrixAt(k,o.matrix);im.setColorAt(k,cc.copy(lin([0x8a8478,0x6e6a62,0xa39c8c][i%3])));k++}
    im.count=k;im.castShadow=im.receiveShadow=true;decor.add(im)}
  const chapM=new THREE.MeshPhysicalMaterial({color:lin(0xc02a1c),roughness:.35,clearcoat:.5});
  for(let i=0;i<5;i++){const q=cherche(.2);if(!q)break;const g=new THREE.Group();g.position.set(q[0],0,q[1]);const r=rnd(.11,.17),ch=new THREE.Mesh(GB.boule,chapM);ch.scale.set(r,r*.6,r);ch.position.y=.12;ch.castShadow=true;g.add(ch);
    for(let k=0;k<7;k++){const a=k/7*TAU+Math.random(),d=k?r*rnd(.4,.75):0,b=new THREE.Mesh(GB.boule,blancM);b.scale.setScalar(r*rnd(.1,.16));b.position.set(Math.cos(a)*d,.12+r*.6*Math.sqrt(1-(d/r)**2),Math.sin(a)*d);g.add(b)}decor.add(g)}}
function layout(n){const a=innerWidth/innerHeight;Ww=Lw*a;cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  solMesh.scale.set(Ww+1,Lw+1,1);TX.herbe.repeat.set((Ww+1)/3.4,(Lw+1)/3.4);TX.herbeN.repeat.copy(TX.herbe.repeat);tachesMesh.scale.set(Ww+1,Lw+1,1);spots=places(Math.max(1,n));nL=n;jardin();qrUrl=null}
addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout(nL<0?1:nL)});
/* lucioles de la nuit */
const lucioles=[...Array(46)].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.rond,color:lin(0xd8ff6a),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));s.renderOrder=5;sc.add(s);s.userData={x:rnd(-.5,.5),z:rnd(-.5,.5),a:Math.random()*TAU,v:rnd(.2,.5),w:rnd(1.5,4)};return s});

/* ---------- HUD 2D : le texte à lire reste en haut de l'image, un rappel retourné en bas ---------- */
const hud=$('hud'),c=hud.getContext('2d');R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout(1);
try{document.fonts.load('400 20px Lilita');document.fonts.load('700 20px Nunito')}catch(e){}
const v3=new THREE.Vector3(),ecr=(x,y,z)=>{v3.set(x,y,z).project(cam);return[(v3.x+1)/2*hud.width,(1-v3.y)/2*hud.height]};
const OR='#ffc93a',NUIT='rgba(8,30,26,.9)';
function ecrit(s,x,y,z,col,max,f=FT,poids=400){c.font=`${poids} ${z}px ${f}`;if(max){const w=c.measureText(s).width;if(w>max){z*=max/w;c.font=`${poids} ${z}px ${f}`}}c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)}
function boite(x,y,w,h,r,fond,bord){c.fillStyle=fond;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill();if(bord){c.strokeStyle=bord;c.lineWidth=Math.max(2,Math.min(hud.width,hud.height)*.005);c.stroke()}}
function pastille(s,x,y,z,col,fond,max){c.font=`700 ${z}px ${FN}`;const w=Math.min(max||1e9,c.measureText(s).width)+z*1.1;boite(x,y,w,z*1.65,z*.83,fond||NUIT);ecrit(s,x,y+z*.05,z,col||'#fff',w-z*.9,FN,700);return w}
const PAL={nuit:{f:NUIT,b:'rgba(255,201,58,.9)',t:OR,s:'#fff'},soleil:{f:'rgba(255,198,34,.97)',b:'#fff6c8',t:'#3a1c00',s:'#4a2600'}};
function annonce(titre,sous,rappel,style){const W=hud.width,L=hud.height,s=Math.min(W,L),P=PAL[style||'nuit'],w=Math.min(W*.94,s*1.6),lg=sous?[].concat(sous):[],h=s*(.105+lg.length*.042),y=h/2+s*.016;
  boite(W/2,y,w,h,s*.034,P.f,P.b);ecrit(titre,W/2,y-h/2+s*.056,s*.072,P.t,w*.93);lg.forEach((l,i)=>ecrit(l,W/2,y-h/2+s*.123+i*s*.042,s*.031,P.s,w*.93,FN,700));
  if(MUR)return; // au mur, tout le monde lit le panneau du haut
  const w2=Math.min(W*.8,s*1.25),h2=s*.09;c.save();c.translate(W/2,L-h2/2-s*.016);c.rotate(Math.PI);boite(0,0,w2,h2,s*.03,P.f,P.b);ecrit(rappel||titre,0,s*.004,s*.052,P.t,w2*.92);c.restore()}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=4;qrCv=toile((n+2*m)*k,(n+2*m)*k,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k)});return qrCv}
/* salle d'attente : un QR code en haut et le même, retourné, en bas, pour laisser voir le tournesol */
function salle(T){const W=hud.width,L=hud.height,s=Math.min(W,L),q=qr(),qs=s*.222,w=qs*1.5,h=qs*1.43,n=humains().length,t=departA?Math.ceil(departA-T):0,
    l2=relaisOk<0?'Connexion au relais…':!ac&&T%8<3?'Clique sur « Plein écran et son »':n===0?'1, 2, 3 soleil · code '+code:plein?'Partie pleine : douze coccinelles !':'Départ dans '+t+' s · '+n+' joueur'+(n>1?'s':'');
  for(const r of MUR?[0]:[0,1]){c.save();c.translate(W/2,r?L-h/2-s*.016:h/2+s*.016);if(r)c.rotate(Math.PI);boite(0,0,w,h,s*.03,NUIT,'rgba(255,201,58,.9)');c.imageSmoothingEnabled=false;c.drawImage(q,-qs/2,-h/2+qs*.06,qs,qs);c.imageSmoothingEnabled=true;
    ecrit('Scanne pour jouer !',0,h/2-qs*.255,qs*.135,OR,w*.9);ecrit(l2,0,h/2-qs*.1,qs*.078,'#fff',w*.9,FN,700);c.restore()}}
const fx=[];function flotte(p,txt,col,fond,dur=2){fx.push({p,txt,col,fond,t:now(),dur})}
const rg=r=>r===1?'1er':r+'e';
function etiquettes(T,list){const s=Math.min(hud.width,hud.height),z=s*.024,px=hud.height/Lw;
  for(const p of list){const sp=p.v&&p.v.spot;if(!sp)continue;const[x,y]=ecr(sp.E.x,0,sp.E.z);c.save();c.translate(x,y);c.rotate(MUR?0:sp.cote<0?Math.PI/2:-Math.PI/2);
    const txt=ph==='fin'?rg(p.rang)+' · '+p.n:p.n,or=p.fini||(ph==='fin'&&p.rang===1),w=pastille(txt,z*.45,0,z,or?'#2a1a04':'#fff',p.pris?'rgba(196,40,26,.94)':or?'rgba(255,201,58,.96)':NUIT,MUR?(.4+DM)*px-z*1.7:Math.min(s*.2,sp.esp*px*.86-z*1.6));
    c.fillStyle=COULEURS[p.c][1];c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=z*.12;c.beginPath();c.arc(z*.05-w/2,0,z*.44,0,TAU);c.fill();c.stroke();c.restore()}
  for(const f of fx){const a=T-f.t,v=f.p.v;if(a>f.dur||!v||!v.spot)continue;const[x,y]=ecr(v.g.position.x,.4,v.g.position.z),k=Math.min(1,a*5),e=k<1?1+.3*Math.sin(k*Math.PI):1;
    c.save();c.translate(MUR?clamp(x,s*.27,hud.width-s*.27):x,y);c.rotate(MUR?0:v.spot.cote<0?Math.PI/2:-Math.PI/2);c.translate(0,-s*.06);c.scale(e,e);c.globalAlpha=clamp((f.dur-a)*3,0,1);pastille(f.txt,0,0,z*1.15,f.col,f.fond,s*.5);c.restore()}
  c.globalAlpha=1;for(let i=fx.length-1;i>=0;i--)if(T-fx[i].t>fx[i].dur)fx.splice(i,1)}
function cercle(k,f){const W=hud.width,L=hud.height,s=Math.min(W,L),r=s*.085*(1.1-.1*Math.min(1,f*4));c.fillStyle='rgba(8,30,26,.78)';c.beginPath();c.arc(W/2,L/2,r,0,TAU);c.fill();c.strokeStyle=OR;c.lineWidth=s*.009;c.beginPath();c.arc(W/2,L/2,r,-Math.PI/2,-Math.PI/2+TAU*(1-f));c.stroke();ecrit(k,W/2,L/2+s*.004,r*1.1,'#fff',r*1.7)}
let petales=[];function pluie(){const s=Math.min(hud.width,hud.height);petales=[...Array(90)].map(()=>({x:Math.random()*hud.width,y:-Math.random()*hud.height,v:s*rnd(.12,.3),r:Math.random()*6,w:rnd(.7,1.3)}))}
function lumiere(T){const W=hud.width,L=hud.height,s=Math.min(W,L);
  if(jourV<.98){const g=c.createRadialGradient(W/2,L/2,s*.3,W/2,L/2,Math.hypot(W,L)*.55);g.addColorStop(0,'rgba(4,12,30,0)');g.addColorStop(1,`rgba(4,12,30,${.5*(1-jourV)})`);c.fillStyle=g;c.fillRect(0,0,W,L)}
  if(jourV>.02){c.globalCompositeOperation='lighter';const g=c.createRadialGradient(W/2,L/2,0,W/2,L/2,s*.75);g.addColorStop(0,`rgba(255,226,130,${.2*jourV})`);g.addColorStop(1,'rgba(255,226,130,0)');c.fillStyle=g;c.fillRect(0,0,W,L);c.globalCompositeOperation='source-over'}
  if(ph==='jeu'&&S.e==='soleil'){const a=T-S.t;if(a<.5){c.fillStyle=`rgba(255,246,200,${.55*(1-a/.5)})`;c.fillRect(0,0,W,L)}}}

/* ---------- boucle ---------- */
let tp=now();
function majJoueur(p,T,dt,sp){const v=p.v,g=v.g,A=sp.A,B=sp.B,ech=nL>8?1.08:1.25;if(v.ci!==p.c)teinte(v,p.c);v.spot=sp;
  let k,y=0,vol=0,cap=Math.atan2(B.x-A.x,B.z-A.z),f=0,tremble=0;const a=p.pris?T-p.pris:0;
  if(ph==='attente'||ph==='intro')p.dp=0;
  if(p.pris){if(a<.45){k=p.de;tremble=1}else{const q=lisse(clamp((a-.45)/1.15,0,1));k=p.de*(1-q);y=Math.sin(Math.PI*q)*1.2;vol=q<1?1:0;cap+=Math.PI*Math.min(1,q*3)}p.dp=k}
  else{p.dp+=((p.fini?1:p.prog)-p.dp)*Math.min(1,dt*8);k=p.dp;if(ph==='jeu'&&S.e!=='soleil')f=p.fini?.8:clamp((p.rate-1.5)/8,0,1);if(ph==='fin')f=p.rang===1?1:.5}
  const x=mix(A.x,B.x,k),z=mix(A.z,B.z,k),bat=T*TAU*BPM/60;
  g.position.set(x+(tremble?Math.sin(T*70)*.03:0),y+Math.abs(Math.sin(bat/2+p.arr))*.07*f,z);g.scale.setScalar(ech*(1+vol*.15));
  const vise=cap+Math.sin(bat/2+p.arr)*.3*f+(p.fini&&ph!=='fin'?Math.sin(T*1.7+p.arr)*.5:0);if(v.cap===null)v.cap=vise;v.cap+=(((vise-v.cap)%TAU+TAU*1.5)%TAU-Math.PI)*Math.min(1,dt*10);g.rotation.set(0,v.cap,Math.sin(bat+p.arr)*.09*f);
  v.pattes.forEach((q,i)=>q.rotation.y=Math.sin(T*17+i*2.1)*.45*(f>.03?1:0)+(i%3-1)*-.25*(i<3?-1:1));
  v.vol+=(vol-v.vol)*Math.min(1,dt*12);v.el.forEach((q,i)=>{const s=i?1:-1;q.rotation.y=s*v.vol*.95;q.rotation.z=s*v.vol*.5});v.ailes.forEach((q,i)=>{const s=i?1:-1;q.visible=v.vol>.1;q.rotation.y=s*(.75+Math.sin(T*60)*.35);q.scale.setScalar(v.vol)});
  v.halo.position.set(x,.02,z);v.halo.scale.setScalar(ech*(1.25+.25*battement(T)*f));v.halo.material.opacity=mix(.5,.1,jourV)*(1+.4*f);
  if(p.pris&&a<.55){v.trait.visible=true;const L=Math.hypot(x,z);v.trait.position.set(x/2,.55,z/2);v.trait.rotation.y=-Math.atan2(z,x);v.trait.scale.set(L,1,.5*(1-a/.55)+.06);v.trait.material.opacity=.95*(1-a/.55)}else v.trait.visible=false}
function boucle(){const T=now(),dt=Math.min(.05,T-tp);tp=T;tick(dt);musique(T);
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu;if(list.length!==nL&&list.length)layout(list.length);
  /* jour ou nuit : le tournesol s'ouvre au soleil, se referme quand on danse */
  const cible=ph==='attente'||ph==='fin'?1:ph==='intro'?(T-t0<INTRO-4.2?1:0):S.e==='soleil'?1:0;jourV+=(cible-jourV)*Math.min(1,dt*(cible?7:2.4));ambiance(jourV);fleurit(T,dt,cible);
  for(const p of J.values()){const on=list.includes(p);if(!p.v&&on)p.v=visuel(p);if(!p.v)continue;p.v.g.visible=p.v.halo.visible=on;if(on)majJoueur(p,T,dt,spots[list.indexOf(p)]);else p.v.trait.visible=false}
  for(const l of lucioles){const u=l.userData;u.a+=dt*u.v*rnd(-1,2);u.x+=Math.cos(u.a)*dt*.03;u.z+=Math.sin(u.a)*dt*.03;if(Math.abs(u.x)>.5)u.x*=-.98;if(Math.abs(u.z)>.5)u.z*=-.98;l.position.set(u.x*Ww,.5,u.z*Lw);
    const o=(1-jourV)*(.35+.65*Math.pow(.5+.5*Math.sin(T*u.w+u.a),2));l.material.opacity=o;l.scale.setScalar(.1+.12*o+(ph==='jeu'?.06*battement(T):0))}
  R.render(sc,cam);c.clearRect(0,0,hud.width,hud.height);const W=hud.width,L=hud.height,s=Math.min(W,L);lumiere(T);
  if(ph==='attente'){etiquettes(T,list);salle(T)}
  else if(ph==='intro'){etiquettes(T,list);const a=T-t0,r=INTRO-a;
    annonce('1, 2, 3 soleil',['Dansez, téléphone en main : votre coccinelle avance vers le tournesol.','Au « Soleil ! », plus un geste : celui qui bouge repart du début.'],r<4.2?'Le tournesol s’endort…':'Dansez pour avancer');
    if(r<3){const k=Math.ceil(r);cercle(k>0?String(k):'Go !',1-(r-Math.floor(r)))}}
  else if(ph==='jeu'){etiquettes(T,list);const D=DANSES[S.d],a=T-S.t;
    if(S.e==='soleil')annonce('☀️  SOLEIL !  ☀️','Plus personne ne bouge !','SOLEIL ! On ne bouge plus','soleil');
    else if(S.e==='compte')annonce(['1…','1…  2…','1…  2…  3…'][clamp(S.k,1,3)-1],'Attention, le tournesol se réveille…');
    else if(S.e==='leurre')annonce('1…  2…  3…  '+LEURRES[S.mot]+' !','Fausse alerte ! On continue de danser.',LEURRES[S.mot]+' ! Fausse alerte');
    else annonce(D[0]+'  Dansez '+D[1],'Le tournesol dort : plus on danse, plus la coccinelle avance.',D[0]+'  Dansez '+D[1]);
    if(S.r===0&&S.e==='danse'&&a<1.4)cercle('Go !',a/1.4)}
  else if(ph==='fin'){etiquettes(T,list);const o=[...jeu].sort((x,y)=>x.rang-y.rang),g=o[0],r=Math.max(0,Math.ceil(FIN-(T-t0)));
    for(const q of petales){q.y+=q.v/60;q.r+=.05;c.save();c.translate(q.x+Math.sin(q.r)*s*.02,q.y%(L+40));c.rotate(q.r);c.fillStyle='#ffcb1c';c.beginPath();c.ellipse(0,0,s*.008*q.w,s*.022*q.w,0,0,TAU);c.fill();c.fillStyle='rgba(200,110,0,.5)';c.fillRect(-.6,-s*.018*q.w,1.2,s*.036*q.w);c.restore()}
    annonce(g?'🏆  Bravo '+g.n+' !':'Bravo !',[o.slice(1,4).map(p=>rg(p.rang)+' '+p.n).join('   ·   '),'Nouvelle partie dans '+r+' s'],g?'Bravo '+g.n+' !':'Bravo !')}
  requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);

/* ---------- boutons ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{audio();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('so_code',code);for(const id of[...J.keys()])retire(id);jeu=[];phase('attente');departA=0;relais()};
GEOGAME.salon({ph:()=>ph,n:()=>humains().length,passe:'intro fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,S,attrape,recoit,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},phase,etape,get jeu(){return jeu},avance(s){t0-=s;S.t-=s;if(departA)departA-=s}};
}
