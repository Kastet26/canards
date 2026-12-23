/* Course de canards à secouer : l'écran projeté au sol, ou au mur et sur une télé (ECRAN.mur : une seule bande de texte, en haut).
   Chaque invité scanne le QR code, choisit un prénom et une couleur, puis secoue son téléphone : plus il secoue,
   plus son canard en caoutchouc remonte vite la rivière. En route : « STOP ! » (celui qui bouge recule) et « TURBO ! ».
   Tout tourne seul : salle d'attente, départ automatique, classement, nouvelle course. Rendu three.js, vue de dessus. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur),$=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>k<0?0:k>1?1:k*k*(3-2*k),TAU=Math.PI*2,FONT='system-ui,"Segoe UI",Roboto,sans-serif';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('cn_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('cn_code',code)}
const NMAX=12,BOTS=['Colvert','Mandarin','Canard sauvage'];

/* ---------- joueurs et déroulé ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,course=[],ev=null,tEv=0,evFaits={},arrives=0,premier=0,plein=false,relaisOk=-1;
function now(){return performance.now()/1000}
function retire(id){const p=J.get(id);if(p&&p.g){sc.remove(p.g);p.g.userData.m.dispose()}J.delete(id)}
function humains(){return[...J.values()].filter(p=>!p.bot)}
function couleurLibre(c,id){const prises=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function nettoieNom(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Canard'}
function recoit(t,m){if(!m||typeof m.id!=='string'||m.id.length>12)return;let p=J.get(m.id);const T=now();
  if(!p){if(humains().length>=NMAX){plein=true;return}p={id:m.id,n:nettoieNom(m.n),c:couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),E:0,h:[],rate:0,vu:T,prog:0,fini:0,rang:0,part:false,bot:false,arr:T};J.set(m.id,p);coin(p);if(ph==='attente'&&departA&&departA-T<8)departA=T+8}
  p.vu=T;if(typeof m.n==='string')p.n=nettoieNom(m.n);if(m.c!==p.cDem){p.cDem=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}
  const e=+m.e;if(isFinite(e)){if(e<p.E-1)p.h=[];p.E=e;p.h.push([T,e]);while(p.h.length>2&&p.h[0][0]<T-.7)p.h.shift()}}
function majRythme(p,dt){if(p.bot){const cible=ev==='stop'?(p.triche?6:0):p.cible;p.rate+=(cible-p.rate)*Math.min(1,dt*2);if(Math.random()<dt*.5)p.cible=8+Math.random()*7;return}
  const h=p.h,r=h.length>1&&h[h.length-1][0]>now()-.9?(h[h.length-1][1]-h[0][1])/Math.max(.25,h[h.length-1][0]-h[0][0]):0;p.rate+=(r-p.rate)*Math.min(1,dt*5)}

function phase(n){ph=n;t0=now();if(n==='depart')prepare();if(n==='course'){ev=null;evFaits={};arrives=0;premier=0;klaxon()}if(n==='fin')fanfare();diffuse(true)}
function prepare(){for(const[id,p]of J)if(p.bot)retire(id);const H=humains().sort((a,b)=>a.arr-b.arr).slice(0,NMAX);
  let k=0;while(H.length<3){const c=couleurLibre(0,'bot'+k),p={id:'bot'+k,n:BOTS[k],c,E:0,h:[],rate:0,cible:9+Math.random()*5,triche:Math.random()<.3,vu:now(),prog:0,fini:0,rang:0,part:true,bot:true,arr:now()+k};J.set(p.id,p);H.push(p);k++}
  for(const p of J.values()){p.part=H.includes(p);p.prog=0;p.fini=0;p.rang=0;p.pen=0;p.spin=-9;p.tf=0}course=H}
function tick(dt){const T=now();
  for(const p of J.values())majRythme(p,dt);
  if(ph==='attente'){for(const[id,p]of J)if(!p.bot&&T-p.vu>9)retire(id);const n=humains().length;plein=n>=NMAX;
    if(n===0)departA=0;else{if(!departA)departA=T+(n>=2?20:30);if(n>=2&&departA-T>20)departA=T+20}if(departA&&T>=departA&&n>0)phase('depart')}
  else if(ph==='depart'){if(T-t0>=4)phase('course')}
  else if(ph==='course'){const a=T-t0,lead=Math.max(...course.map(p=>p.prog));
    if(!ev){for(const[k,at,d]of[['stop1',.33,2.6],['turbo',.55,4],['stop2',.8,2.6]])if(!evFaits[k]&&lead>=at){evFaits[k]=1;ev=k==='turbo'?'turbo':'stop';tEv=T;evD=d;sonEv(ev);for(const p of course)p.pen=0;break}}
    else if(T-tEv>evD)ev=null;
    for(const p of course){if(p.fini)continue;const f=clamp(p.rate/16,0,1);let v=.006+.034*Math.pow(f,.8);if(ev==='turbo')v*=1.7;
      if(ev==='stop'){v=.002;if(T-tEv>.6&&p.rate>4.5&&!p.pen){p.pen=1;p.prog=Math.max(0,p.prog-.06);p.spin=T;oups(p)}}
      if(T-p.spin<1)v=0;p.prog+=v*dt;if(p.prog>=1){p.prog=1;p.fini=1;p.tf=T;p.rang=++arrives;if(!premier)premier=T;arrivee(p)}}
    const tri=[...course].sort((a,b)=>(b.fini-a.fini)||(a.fini?a.tf-b.tf:b.prog-a.prog));tri.forEach((p,i)=>{if(!p.fini)p.rang=i+1});
    if(course.filter(p=>!p.bot).every(p=>p.fini)||(premier&&T-premier>10)||a>150){tri.forEach((p,i)=>p.rang=i+1);phase('fin')}}
  else if(ph==='fin'){if(T-t0>12){departA=humains().length?T+8:0;phase('attente')}}
  diffuse(false)}
let derDiff=0,evD=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<.25)return;derDiff=T;
  const list=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):course,
    t=ph==='attente'?(departA?departA-T:0):ph==='depart'?4-(T-t0):ph==='fin'?12-(T-t0):0,
    m={ph,t:+t.toFixed(1),ev,n:humains().length,plein,j:list.map(p=>[p.id,p.n,p.c,p.rang,+p.prog.toFixed(3),p.fini])};
  const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+'/e',s,{qos:0})}

/* ---------- relais : l'écran écoute sur tous les relais à la fois ---------- */
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,(e)=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}
relais();

/* ---------- sons (après un clic sur « Plein écran et son ») ---------- */
let ac=null,sortie=null,bruitB=null;
function audio(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.6;sortie.connect(k).connect(ac.destination);
  bruitB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ac=null}}
function ton(type,f,t,d,v,f2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(sortie);o.start(t);o.stop(t+d+.02)}
function souffle(t,d,v,f0,f1){if(!ac)return;const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruitB;b.loop=true;f.type='bandpass';f.Q.value=1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.05,d*.2));g.gain.exponentialRampToValueAtTime(.0005,t+d);b.connect(f).connect(g).connect(sortie);b.start(t);b.stop(t+d+.05)}
function coin(p){if(!ac)return;const t=ac.currentTime,f=520+Math.random()*160;for(const[dt,k]of[[0,1],[.13,.92]]){ton('sawtooth',f*k,t+dt,.11,.08,f*k*.7);ton('square',f*k*2,t+dt,.06,.02,f*k*1.4)}}
function klaxon(){if(!ac)return;const t=ac.currentTime;ton('sawtooth',392,t,.7,.12,380);ton('sawtooth',494,t,.7,.09,490);souffle(t,.6,.15,800,2400)}
function sonEv(e){if(!ac)return;const t=ac.currentTime;if(e==='stop'){ton('square',2100,t,.18,.08);ton('square',2100,t+.24,.45,.08,1900)}else{souffle(t,1.2,.2,300,3000);[523,659,784,1047].forEach((f,i)=>ton('triangle',f,t+i*.07,.3,.1))}}
function oups(p){fx.oups.push({p,t:now()});if(!ac)return;const t=ac.currentTime;ton('sine',600,t,.35,.12,180);ton('triangle',300,t+.05,.3,.06,90)}
function arrivee(p){eclabousse(p,40);if(!ac)return;const t=ac.currentTime;souffle(t,.4,.2,900,300);if(p.rang===1)[784,988,1175,1568].forEach((f,i)=>ton('triangle',f,t+i*.09,.4,.12));else ton('triangle',880,t,.25,.07)}
function fanfare(){if(!ac)return;const t=ac.currentTime;[[523,0],[659,.15],[784,.3],[1047,.45],[784,.7],[1047,.85]].forEach(([f,d])=>{ton('triangle',f,t+d,.35,.12);ton('square',f/2,t+d,.2,.03)})}
/* musique de course : banjo et contrebasse, originale, en sol majeur */
let mPas=-1;const MEL=[67,71,74,71,72,76,74,71,67,71,74,79,78,74,76,74,67,71,74,71,72,76,74,72,71,67,69,71,67,-1,67,-1],ACC=[[55,59,62],[55,59,62],[60,64,67],[55,59,62],[55,59,62],[62,66,69],[55,59,62],[62,66,69]];
function musique(){if(!ac||ph!=='course')return;const bpm=ev==='turbo'?168:138,st=60/bpm/2,pos=Math.floor((now()-t0)/st);if(pos===mPas)return;mPas=pos;const t=ac.currentTime+.03,bar=(pos>>3)%8,q=pos%8,A=ACC[bar],mf=m=>440*2**((m-69)/12);
  if(q%4===0)ton('triangle',mf(A[0]-12),t,st*1.6,.16);if(q%4===2)ton('triangle',mf(A[2]-24),t,st*1.4,.12);if(q%2===1){for(const n of A)ton('sawtooth',mf(n),t,st*.5,.018,mf(n)*.995);souffle(t,.05,.05,5000,6000)}
  const n=MEL[(pos%32)];if(n>0&&ev!=='stop'){ton('square',mf(n+12),t,st*.9,.035);ton('triangle',mf(n+12),t,st*1.2,.05)}if(q===0)souffle(t,.08,.12,120,90)}

/* ---------- rendu 3D ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),Lw=10,H=14,cam=new THREE.PerspectiveCamera(40,1,4,60);cam.up.set(0,0,-1);
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),SUN=new THREE.Vector3(-.42,.86,-.3).normalize();
sc.add(new THREE.HemisphereLight(lin(0xcfe4f4),lin(0x6a7a4a),.5));const sun=new THREE.DirectionalLight(lin(0xfff1dc),2.4);sun.position.copy(SUN).multiplyScalar(30);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;
Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:70});sc.add(sun);
const tex=(cv,rep,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t},
  toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
const TX={
  herbe:tex(toile(512,512,(x,w,h)=>{x.fillStyle='#4f7a32';x.fillRect(0,0,w,h);for(let i=0;i<26000;i++){const a=Math.random();x.fillStyle=`hsl(${80+Math.random()*30},${35+Math.random()*25}%,${18+Math.random()*26}%)`;x.fillRect(Math.random()*w,Math.random()*h,1.4,3+a*4)}
    for(let i=0;i<60;i++){x.fillStyle=['#ffffff','#ffe14a','#f6a6c8'][i%3];x.beginPath();x.arc(Math.random()*w,Math.random()*h,2.2,0,TAU);x.fill()}}),1),
  bois:tex(toile(256,256,(x,w,h)=>{x.fillStyle='#8a6038';x.fillRect(0,0,w,h);for(let i=0;i<220;i++){x.strokeStyle=`rgba(${60+Math.random()*50},${36+Math.random()*30},${18},.35)`;x.lineWidth=1+Math.random()*2;x.beginPath();const y=Math.random()*h;x.moveTo(0,y);x.bezierCurveTo(w*.3,y+Math.random()*6-3,w*.7,y+Math.random()*6-3,w,y);x.stroke()}}),1),
  damier:tex(toile(256,32,(x,w,h)=>{for(let i=0;i<16;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#111':'#f4f4f0';x.fillRect(i*16,j*16,16,16)}})),
  rond:tex(toile(64,64,(x,w,h)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),0,false)};
/* l'eau : courant, reflets du ciel, éclats du soleil, écume le long des berges */
const eauM=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uRW:{value:8},uSun:{value:SUN},uCam:{value:new THREE.Vector3(0,H,0)}},
  vertexShader:'varying vec2 vW;varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uT,uRW;uniform vec3 uSun,uCam;varying vec2 vW;varying vec3 vP;
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
    float Hh(vec2 p){vec2 q=p+vec2(0.,uT*.5);return fbm(q*vec2(.9,.45))*.6+fbm(q*vec2(2.6,1.3)+vec2(uT*.1,uT*.7))*.4;}
    void main(){vec2 p=vW;float e=.035,h0=Hh(p),hx=Hh(p+vec2(e,0.)),hz=Hh(p+vec2(0.,e));vec3 n=normalize(vec3((h0-hx)/e*.1,1.,(h0-hz)/e*.1));
      float ed=clamp(1.-abs(p.x)/(uRW*.5),0.,1.);vec3 V=normalize(uCam-vP);
      vec3 col=mix(vec3(.06,.17,.13),vec3(.012,.07,.075),smoothstep(0.,.5,ed))*(.82+.36*fbm(p*.3+vec2(0.,uT*.25)));
      float fl=smoothstep(.56,.78,fbm(p*vec2(5.,.55)+vec2(0.,uT*1.1)));col+=vec3(.045,.065,.065)*fl;
      float pb=vn(p*5.)*vn(p*11.+3.);col+=vec3(.07,.06,.04)*pb*(1.-smoothstep(0.,.35,ed));
      float fr=.04+.96*pow(1.-max(dot(n,V),0.),5.);col=mix(col,vec3(.42,.58,.72),clamp(fr*2.2,0.,.5));
      vec3 hv=normalize(uSun+V);col+=vec3(1.,.94,.82)*pow(max(dot(n,hv),0.),320.)*.35;
      float fo=smoothstep(.6,.82,fbm(p*vec2(3.5,1.2)+vec2(0.,uT*.9)))*(1.-smoothstep(0.,.06,ed));col=mix(col,vec3(.75,.8,.8),fo*.7);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`});
const eau=new THREE.Mesh(new THREE.PlaneGeometry(1,1),eauM);eau.rotation.x=-Math.PI/2;sc.add(eau);
const decor=new THREE.Group();sc.add(decor);
const feuilles=(()=>{const geo=new THREE.PlaneGeometry(.16,.1);geo.rotateX(-Math.PI/2);const m=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({map:tex(toile(64,40,(x)=>{x.fillStyle='#fff';x.beginPath();x.ellipse(32,20,30,17,0,0,TAU);x.fill()})),color:0xffffff,transparent:true,alphaTest:.5,roughness:.8,side:THREE.DoubleSide}),40),cc=new THREE.Color();
  for(let i=0;i<40;i++)m.setColorAt(i,cc.copy(lin([0xb8862e,0x9a6a26,0x7a8a30,0xc89a3a][i%4])));m.userData.f=[...Array(40)].map(()=>({x:Math.random(),z:Math.random()*12-6,r:Math.random()*6,v:.25+Math.random()*.2}));sc.add(m);return m})();
/* canard en caoutchouc : corps, tête, bec, queue, ailes, yeux */
const G={corps:new THREE.SphereGeometry(.24,32,20),tete:new THREE.SphereGeometry(.15,28,18),bec:new THREE.SphereGeometry(.09,20,12),queue:new THREE.ConeGeometry(.08,.18,14),aile:new THREE.SphereGeometry(.12,18,12),oeil:new THREE.SphereGeometry(.026,10,8),ombre:new THREE.PlaneGeometry(1,1)};
G.corps.scale(1,.68,1.3);G.bec.scale(1.15,.42,1.35);G.aile.scale(.42,.55,1.15);G.ombre.rotateX(-Math.PI/2);
const becM=new THREE.MeshPhysicalMaterial({color:lin(0xff8a1a),roughness:.35,clearcoat:.6}),oeilM=new THREE.MeshPhysicalMaterial({color:0x080808,roughness:.15,clearcoat:1}),ombreM=new THREE.MeshBasicMaterial({map:TX.rond,color:0x000000,transparent:true,opacity:.38,depthWrite:false});
function canard(ci){const g=new THREE.Group(),m=new THREE.MeshPhysicalMaterial({color:lin(COULEURS[ci][1]),roughness:.28,clearcoat:.45,clearcoatRoughness:.3}),add=(geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
  add(G.corps,m,0,.06,0);add(G.tete,m,0,.25,-.2);add(G.bec,becM,0,.22,-.36);const q=add(G.queue,m,0,.14,.3);q.rotation.x=-1.1;add(G.aile,m,.19,.1,.04);add(G.aile,m,-.19,.1,.04);add(G.oeil,oeilM,.085,.3,-.3);add(G.oeil,oeilM,-.085,.3,-.3);
  const o=new THREE.Mesh(G.ombre,ombreM);o.scale.set(.7,1,.9);o.position.set(.12,.004,.1);g.add(o);g.userData={m,ci};sc.add(g);return g}
/* sillage et éclaboussures : points de taille et d'opacité variables */
const NP=900,pg=new THREE.BufferGeometry(),pP=new Float32Array(NP*3),pS=new Float32Array(NP),pA=new Float32Array(NP),pV=new Float32Array(NP*3),pL=new Float32Array(NP),pT=new Float32Array(NP).fill(9),pG=new Float32Array(NP);let pi=0;
pg.setAttribute('position',new THREE.BufferAttribute(pP,3));pg.setAttribute('aS',new THREE.BufferAttribute(pS,1));pg.setAttribute('aA',new THREE.BufferAttribute(pA,1));
const pM=new THREE.ShaderMaterial({uniforms:{tM:{value:TX.rond},uPx:{value:500}},transparent:true,depthWrite:false,
  vertexShader:'attribute float aS,aA;uniform float uPx;varying float vA;void main(){vA=aA;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aS*uPx/-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D tM;varying float vA;void main(){float a=texture2D(tM,gl_PointCoord).a*vA;gl_FragColor=vec4(vec3(.93,.97,.97)*a,a);}',blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
const pts=new THREE.Points(pg,pM);pts.frustumCulled=false;pts.renderOrder=3;sc.add(pts);
function goutte(x,y,z,vx,vy,vz,s,l,g){const i=pi;pi=(pi+1)%NP;pP.set([x,y,z],i*3);pV.set([vx,vy,vz],i*3);pS[i]=s;pL[i]=l;pT[i]=0;pG[i]=g}
function eclabousse(p,n){const d=p.g;if(!d)return;for(let k=0;k<n;k++){const a=Math.random()*TAU,s=.5+Math.random()*1.6;goutte(d.position.x,.05,d.position.z,Math.cos(a)*s,1+Math.random()*2.5,Math.sin(a)*s,.07+Math.random()*.06,.5+Math.random()*.5,9)}}

/* ---------- mise en page : berges, ponton de départ, ligne d'arrivée, couloirs ---------- */
let Ww=10,RW=8,zA=3.7,zB=-3.9,lanes=null,fx={oups:[]},qrUrl=null,qrCv=null;
function layout(){const a=innerWidth/innerHeight;Ww=Lw*a;const bk=Math.max(.75,Ww*.075);RW=Ww-2*bk;zA=Lw/2-1.25;zB=-Lw/2+1.15;
  cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();pM.uniforms.uPx.value=innerHeight/(2*Math.tan(cam.fov*Math.PI/360));
  eau.scale.set(RW+.2,Lw+1,1);eauM.uniforms.uRW.value=RW;
  decor.traverse(o=>{if(o.isMesh&&o.userData.own){o.geometry.dispose()}});decor.clear();
  const own=o=>{o.userData.own=1;o.receiveShadow=true;return o};
  for(const s of[-1,1]){const g=new THREE.PlaneGeometry(bk+.6,Lw+1);g.rotateX(-Math.PI/2);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(bk+.6)/2.2,uv.getY(i)*(Lw+1)/2.2);
    const m=own(new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:TX.herbe,roughness:.95})));m.position.set(s*(RW/2+bk/2+.1),.06,0);decor.add(m);
    for(let z=-Lw/2-.3;z<Lw/2+.3;z+=.12+Math.random()*.3){const k=Math.random(),r=own(new THREE.Mesh(new THREE.IcosahedronGeometry(.06+k*k*.16,1),new THREE.MeshStandardMaterial({color:lin([0x6e6a60,0x5a564e,0x857e70,0x4e5a44][Math.random()*4|0]),roughness:.9})));
      r.position.set(s*(RW/2-.04+Math.random()*.22),.0,z);r.scale.set(1,.45+Math.random()*.25,.8+Math.random()*.5);r.rotation.y=Math.random()*6;r.castShadow=true;decor.add(r)}
    for(let k=0;k<10;k++){const z=(Math.random()-.5)*(Lw-2.5);for(let j=0;j<9;j++){const r=own(new THREE.Mesh(new THREE.ConeGeometry(.015,.45+Math.random()*.3,4),new THREE.MeshStandardMaterial({color:lin(0x5f7a32),roughness:.8})));r.position.set(s*(RW/2+.2+Math.random()*.35),.2,z+(Math.random()-.5)*.35);r.rotation.set((Math.random()-.5)*.5,0,(Math.random()-.5)*.5);r.castShadow=true;decor.add(r)}}
    const pt=own(new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.9,10),new THREE.MeshStandardMaterial({color:0xe8e8e8,roughness:.5})));pt.position.set(s*(RW/2+.25),.45,zB);pt.castShadow=true;decor.add(pt)}
  {const g=own(new THREE.Mesh(new THREE.BoxGeometry(Ww+.4,.12,.75),new THREE.MeshStandardMaterial({map:TX.bois,roughness:.75})));g.position.set(0,.08,zA+.85);g.castShadow=true;decor.add(g);
    for(let x=-Ww/2;x<Ww/2;x+=.32){const l=own(new THREE.Mesh(new THREE.BoxGeometry(.018,.125,.75),new THREE.MeshStandardMaterial({color:0x3a2818})));l.position.set(x,.082,zA+.85);decor.add(l)}}
  {const g=new THREE.PlaneGeometry(RW,.32);g.rotateX(-Math.PI/2);TX.damier.repeat.set(RW/.5,1);TX.damier.wrapS=THREE.RepeatWrapping;const m=own(new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:TX.damier,roughness:.6})));m.position.set(0,.012,zB);decor.add(m)}
  {const N=Math.floor(RW/.32),geo=new THREE.ConeGeometry(.09,.2,3);geo.rotateX(Math.PI/2);const fl=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,side:THREE.DoubleSide}),N);fl.userData.own=1;const o=new THREE.Object3D(),cc=new THREE.Color();
    for(let i=0;i<N;i++){o.position.set(-RW/2+(i+.5)*RW/N,.9,zB-.25);o.rotation.set(0,0,0);o.scale.set(1,.15,1);o.updateMatrix();fl.setMatrixAt(i,o.matrix);fl.setColorAt(i,cc.copy(lin(COULEURS[[1,0,2,3,4,5,8][i%7]][1])))}fl.castShadow=true;decor.add(fl);
    const c=own(new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,RW+.5,6),new THREE.MeshStandardMaterial({color:0x333333})));c.rotation.z=Math.PI/2;c.position.set(0,.9,zB-.32);c.castShadow=true;decor.add(c)}
  nB=-1;qrUrl=null}
let nB=-1;
function bouees(n){if(n===nB)return;nB=n;if(lanes){sc.remove(lanes);lanes.geometry.dispose();lanes.material.dispose();lanes=null}
  {const xs=[];for(let i=1;i<n;i++)xs.push(-RW/2+i*RW/n);const per=Math.floor((zA-zB+.6)/.3),N=Math.max(1,xs.length*per),geo=new THREE.SphereGeometry(.055,12,8);geo.scale(1,.7,1.4);
    const b=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45}),N),o=new THREE.Object3D(),cc=new THREE.Color();let k=0;
    for(const x of xs)for(let j=0;j<per;j++){o.position.set(x,.02,zB-.2+j*.3);o.updateMatrix();b.setMatrixAt(k,o.matrix);b.setColorAt(k,cc.copy(lin(j%2?0xf4f4f0:0xd8322a)));k++}b.count=k;b.castShadow=true;lanes=b;sc.add(b)}}
addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout()});

/* ---------- HUD 2D : textes, QR code, classement ---------- */
const hud=$('hud'),c=hud.getContext('2d');R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout();
const v3=new THREE.Vector3(),ecr=(x,y,z)=>{v3.set(x,y,z).project(cam);return[(v3.x+1)/2*hud.width,(1-v3.y)/2*hud.height]};
function texte(s,x,y,z,col,max,poids=800){c.font=`${poids} ${z}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=z*.16;c.strokeStyle='rgba(0,0,0,.45)';c.lineJoin='round';c.strokeText(s,x,y,max);c.fillStyle=col||'#fff';c.fillText(s,x,y,max)}
function pastille(s,x,y,z,col,fond,max){c.font=`800 ${z}px ${FONT}`;const w=Math.min(max||1e9,c.measureText(s).width)+z*1.1;c.fillStyle=fond||'rgba(10,22,26,.72)';c.beginPath();c.roundRect(x-w/2,y-z*.8,w,z*1.6,z*.8);c.fill();c.textAlign='center';c.textBaseline='middle';c.fillStyle=col||'#fff';c.fillText(s,x,y+z*.04,max||1e9)}
function bandes(s,col){const W=hud.width,L=hud.height,bh=Math.round(L*(MUR?.085:.07));for(const r of MUR?[2]:[0,1]){c.save();c.translate(W/2,r?bh/2:L-bh/2);if(r===1)c.rotate(Math.PI);c.fillStyle='rgba(8,18,22,.72)';c.fillRect(-W/2,-bh/2,W,bh);texte(s,0,0,bh*.42,col||'#fff',W*.9,700);c.restore()}}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=4;qrCv=toile((n+2*m)*k,(n+2*m)*k,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k)});return qrCv}
function salle(T){const W=hud.width,L=hud.height,s=Math.min(W,L),q=qr(),qs=s*.36,x=W/2,y=L*.43;
  c.fillStyle='rgba(8,18,22,.78)';c.beginPath();c.roundRect(x-qs*.82,y-qs*.74,qs*1.64,qs*1.9,qs*.08);c.fill();c.imageSmoothingEnabled=false;c.drawImage(q,x-qs/2,y-qs/2-qs*.08,qs,qs);c.imageSmoothingEnabled=true;
  texte('Scanne pour jouer !',x,y+qs*.58,s*.034,'#ffd23a',qs*1.5);texte('Code de la course : '+code,x,y+qs*.8,s*.022,'#fff',qs*1.5,600);
  texte(relaisOk<0?'Connexion au relais…':'',x,y-qs*.64,s*.018,'rgba(255,255,255,.7)',qs*1.5,500);
  const n=humains().length,t=departA?Math.ceil(departA-T):0;bandes(n===0?'Scannez le QR code avec votre téléphone pour jouer':plein?'Course pleine : douze canards au départ !':'Départ dans '+t+' s · '+n+' canard'+(n>1?'s':'')+' sur la ligne');
  if(!ac){texte('Clique sur « Plein écran et son » pour activer le son',W/2,L*.86,s*.018,'rgba(255,255,255,.75)',W*.8,500)}}
function noms(T){const s=Math.min(hud.width,hud.height),z=s*.022;
  for(const p of J.values()){if(!p.g||!p.g.visible)continue;const[x,y]=ecr(p.g.position.x,0,p.g.position.z+.42);const col=COULEURS[p.c][1];
    pastille(p.n,x,y,z,'#fff','rgba(10,22,26,.66)',s*.2);c.fillStyle=col;c.beginPath();c.arc(x-Math.min(s*.2,c.measureText(p.n).width)/2-z*.25,y,z*.22,0,TAU);c.fill();
    if(ph==='course'&&p.rang<=3&&p.part){const[a,b]=ecr(p.g.position.x,.5,p.g.position.z-.1);pastille(p.rang===1?'1er':p.rang+'e',a,b-z*1.2,z*.9,['#1a1a1a','#1a1a1a','#1a1a1a'][p.rang-1],['#ffd23a','#d8dde2','#e0a066'][p.rang-1])}}
  for(const o of fx.oups){const a=T-o.t;if(a>1.4||!o.p.g)continue;const[x,y]=ecr(o.p.g.position.x,.5,o.p.g.position.z-.3);c.globalAlpha=clamp((1.4-a)*3,0,1);pastille('Oups, tu as bougé !',x,y-a*s*.03,z*1.05,'#fff','rgba(200,30,26,.88)');c.globalAlpha=1}
  fx.oups=fx.oups.filter(o=>T-o.t<1.4)}
function cercle(k,f){const W=hud.width,L=hud.height,s=Math.min(W,L),r=s*.11*(1.1-.1*Math.min(1,f*4));c.fillStyle='rgba(8,18,22,.6)';c.beginPath();c.arc(W/2,L/2,r,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=s*.008;c.beginPath();c.arc(W/2,L/2,r,-Math.PI/2,-Math.PI/2+TAU*(1-f));c.stroke();texte(k,W/2,L/2+s*.004,s*.12,'#fff',r*1.7)}
const conf=[];
function podium(T){const W=hud.width,L=hud.height,s=Math.min(W,L),a=T-t0,list=[...course].sort((x,y)=>x.rang-y.rang),pw=Math.min(W*.8,s*1.1),rows=list.length>6?Math.ceil(list.length/2):list.length,ph2=s*.2+rows*s*.068,x=W/2,y=L/2;
  if(a<.1&&!conf.length)for(let i=0;i<160;i++)conf.push({x:Math.random()*W,y:-Math.random()*L*.5,v:s*(.15+Math.random()*.25),r:Math.random()*6,w:Math.random()*4+2,col:COULEURS[Math.random()*8|0][1]});
  for(const q of conf){q.y+=q.v/60;q.r+=.08;c.save();c.translate(q.x+Math.sin(q.r)*8,q.y%(L+20));c.rotate(q.r);c.fillStyle=q.col;c.fillRect(-q.w,-q.w*.4,q.w*2,q.w*.8);c.restore()}
  c.globalAlpha=clamp(a*3,0,1);c.fillStyle='rgba(8,18,22,.82)';c.beginPath();c.roundRect(x-pw/2,y-ph2/2,pw,ph2,s*.03);c.fill();texte('Arrivée !',x,y-ph2/2+s*.08,s*.065,'#ffd23a',pw*.9);
  list.forEach((p,i)=>{const col2=list.length>6?(i<rows?0:1):0,r=list.length>6?i%rows:i,cx=list.length>6?x+(col2?pw*.25:-pw*.25):x,cy=y-ph2/2+s*.17+r*s*.068,z=s*(i<3?.04:.032);
    c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(cx-pw*(list.length>6?.18:.3),cy,z*.35,0,TAU);c.fill();texte((i===0?'1er':(i+1)+'e')+'  '+p.n,cx+z*.4,cy,z,i===0?'#ffd23a':'#fff',pw*(list.length>6?.36:.6),i<3?800:600)});
  c.globalAlpha=1;bandes('Bravo à tous ! Nouvelle course dans '+Math.max(0,Math.ceil(15-a))+' s')}

/* ---------- boucle ---------- */
let tp=now();
function boucle(){const T=now(),dt=Math.min(.05,T-tp);tp=T;tick(dt);musique();eauM.uniforms.uT.value=T;
  const actifs=ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):course,n=Math.max(1,actifs.length),lw=RW/n,sc2=clamp(lw/.85,.45,1.5);
  bouees(n);
  for(const p of J.values()){const on=actifs.includes(p);if(!p.g&&on)p.g=canard(p.c);if(!p.g)continue;if(p.g.userData.ci!==p.c){p.g.userData.m.color.copy(lin(COULEURS[p.c][1]));p.g.userData.ci=p.c}p.g.visible=on;if(!on)continue;
    const i=actifs.indexOf(p),x=-RW/2+(i+.5)*lw,z=ph==='attente'||ph==='depart'?zA:mix(zA,zB,p.prog),d=p.g,sp=T-(p.spin??-9);
    d.position.x+=(x-d.position.x)*Math.min(1,dt*4);d.position.z+=(z-d.position.z)*Math.min(1,dt*6);d.position.y=Math.sin(T*2.2+i)*.015;d.scale.setScalar(sc2);
    d.rotation.y=sp<1?sp*TAU*2:Math.sin(T*1.3+i)*.08;d.rotation.z=Math.sin(T*2+i)*.05;const f=clamp(p.rate/16,0,1);d.rotation.x=ph==='course'?-f*.12:0;
    if(ph==='course'&&!p.fini&&Math.random()<dt*(6+f*30))goutte(d.position.x+(Math.random()-.5)*.2*sc2,.01,d.position.z+.3*sc2,(Math.random()-.5)*.35,0,.25+Math.random()*.2,.16+f*.12,.9+Math.random()*.6,0);
    if(f>.6&&Math.random()<dt*20)goutte(d.position.x+(Math.random()-.5)*.3,.08,d.position.z,(Math.random()-.5)*1.4,1+Math.random()*1.6,(Math.random()-.5)*1.4,.06,.5,9)}
  for(let i=0;i<NP;i++){if(pT[i]>=pL[i]){pA[i]=0;continue}pT[i]+=dt;const k=i*3;pV[k+1]-=pG[i]*dt;pP[k]+=pV[k]*dt;pP[k+1]=Math.max(.01,pP[k+1]+pV[k+1]*dt);pP[k+2]+=pV[k+2]*dt;if(pG[i]===0)pS[i]+=dt*.25;pA[i]=(1-pT[i]/pL[i])*(pG[i]?.9:.55)}
  pg.attributes.position.needsUpdate=pg.attributes.aS.needsUpdate=pg.attributes.aA.needsUpdate=true;
  {const o=new THREE.Object3D();feuilles.userData.f.forEach((f,i)=>{f.z-=f.v*dt;f.r+=dt*.3;if(f.z<-Lw/2-1){f.z=Lw/2+1;f.x=Math.random()}o.position.set((f.x-.5)*RW*.94,.006,f.z);o.rotation.y=f.r;o.updateMatrix();feuilles.setMatrixAt(i,o.matrix)});feuilles.instanceMatrix.needsUpdate=true}
  R.render(sc,cam);c.clearRect(0,0,hud.width,hud.height);
  if(ph==='attente'){noms(T);salle(T)}
  else if(ph==='depart'){noms(T);const a=T-t0,k=Math.floor(a);cercle(k<3?String(3-k):'Go !',a-k);bandes('Prêts ? Secouez votre téléphone dès le départ !')}
  else if(ph==='course'){noms(T);const W=hud.width,L=hud.height,s=Math.min(W,L);
    if(ev==='stop'){c.fillStyle='rgba(200,20,16,.16)';c.fillRect(0,0,W,L);pastille('STOP ! Ne secouez plus !',W/2,L/2,s*.06,'#fff','rgba(200,30,26,.9)',W*.9);bandes('STOP ! Celui qui bouge recule !','#ffd0cc')}
    else if(ev==='turbo'){pastille('TURBO ! Secouez à fond !',W/2,L/2,s*.06,'#1a1a1a','rgba(255,150,30,.92)',W*.9);bandes('TURBO ! Secouez à fond !','#ffd9a0')}
    else bandes('Secouez votre téléphone pour faire avancer votre canard !');if(T-t0<1.2)pastille('Partez !',W/2,L/2,s*.07,'#1a1a1a','rgba(255,210,58,.92)')}
  else if(ph==='fin'){noms(T);podium(T)}else conf.length=0;
  if(ph!=='fin')conf.length=0;
  requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);

/* ---------- boutons ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{audio();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('cn_code',code);J.clear();for(const o of[...sc.children])if(o.userData&&o.userData.ci!=null)sc.remove(o);phase('attente');departA=0;relais()};
GEOGAME.salon({ph:()=>ph,n:()=>humains().length,passe:'fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},phase,get course(){return course},avance(s){t0-=s;if(departA)departA-=s}};
}
