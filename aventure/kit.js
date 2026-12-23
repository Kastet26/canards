/* Jeux d'aventure au sol : moteur commun.
   Repère : le sol est le plan y=0, vu de dessus, 10 unités sur le petit côté de l'image (environ 25 cm l'unité).
   Le décor défile vers les joueurs (z croissant). Ils se tiennent sur la ligne z = V.zP, dans leur couloir.
   Tout est calé sur le temps musical G.beat : un événement posé au temps b passe sous les pieds exactement à ce temps.
   Le jeu ne voit pas les joueurs : il annonce, le décor réagit tout seul, chacun compte ses ratés.
   Textes : grand panneau en haut, rappel court en bas retourné, jamais rien au milieu. */
'use strict';
const $=i=>document.getElementById(i),T=THREE,TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,lisse=t=>{t=clamp(t);return t*t*(3-2*t)};
const rnd=(a=1,b=0)=>b+Math.random()*(a-b),ent=n=>Math.floor(Math.random()*n),un=L=>L[ent(L.length)];
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=ent(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
T.ColorManagement.legacyMode=false;

/* ---------- réglages ---------- */
const REG={couloirs:2,vitesse:'normal',lect:1,deux:1,bruit:1,musique:1,joueurs:4,casse:.46};
try{Object.assign(REG,JSON.parse(localStorage.getItem('aventure_reg')||'{}'))}catch(e){}
const LISTE_REG=[
  ['couloirs','Couloirs (joueurs de front)',[[1,'1'],[2,'2'],[3,'3'],[4,'4']]],
  ['vitesse','Vitesse',[['doux','Douce'],['normal','Normale'],['rapide','Rapide']]],
  ['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],
  ['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]],
  ['musique','Musique du jeu',[[1,'Oui'],[0,'Non']]],
  ['bruit','Bruitages',[[1,'Oui'],[0,'Non']]]];
/* un jeu peut avoir ses propres réglages (regl), montrés en premier */
const regDe=j=>[...(j&&j.regl||[]),...LISTE_REG];
const lecture=t=>clamp(3.5+String(t).split(/\s+/).length*.55,6,22)*REG.lect;

/* ---------- pictogrammes ---------- */
const bonhomme=(tete,traits,plus='')=>`<svg viewBox="0 0 100 100" fill="none" stroke="#10181f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><circle cx="${tete[0]}" cy="${tete[1]}" r="9" fill="#10181f" stroke="none"/>${traits.map(d=>`<path d="${d}"/>`).join('')}${plus}</svg>`;
const PICTO={
  saute:bonhomme([50,17],['M50 32V52','M50 36L30 22','M50 36L70 22','M50 52L34 60L42 74','M50 52L66 60L58 74'],'<path d="M22 90H78" stroke-width="7"/><path d="M16 74V52M9 60L16 51L23 60M84 74V52M77 60L84 51L91 60" stroke-width="5"/>'),
  plouf:bonhomme([50,15],['M50 30V50','M50 34L30 22','M50 34L70 22','M50 50L38 66','M50 50L62 66'],'<path d="M16 86Q33 78 50 86T84 86" stroke-width="7"/><path d="M22 70L14 56M78 70L86 56M32 74L27 62M68 74L73 62" stroke-width="5"/>'),
  casse:bonhomme([44,15],['M44 30V52','M44 35L26 44','M44 35L62 44','M44 52L30 64L32 84','M44 52L64 56L62 76'],'<path d="M50 88H76M80 78L92 72M82 88H94M46 80L40 74M76 68L82 58" stroke-width="5.5"/>'),
  bouge:bonhomme([50,18],['M50 33V56','M50 38L36 52','M50 38L64 52','M50 56L38 84','M50 56L62 84'],'<path d="M24 50H6M14 41L5 50L14 59M76 50H94M86 41L95 50L86 59" stroke-width="6"/>'),
  gauche:bonhomme([64,18],['M64 33V56','M64 38L50 50','M64 38L78 50','M64 56L48 82','M64 56L74 84'],'<path d="M42 40H8M22 25L7 40L22 55" stroke-width="8"/>'),
  droite:bonhomme([36,18],['M36 33V56','M36 38L22 50','M36 38L50 50','M36 56L26 84','M36 56L52 82'],'<path d="M58 40H92M78 25L93 40L78 55" stroke-width="8"/>'),
  statue:bonhomme([50,18],['M50 33V58','M50 38L36 56','M50 38L64 56','M50 58L42 86','M50 58L58 86'],'<path d="M15 34V66M25 34V66M75 34V66M85 34V66" stroke-width="7"/>'),
  shoote:bonhomme([38,16],['M38 31L42 54','M39 37L22 46','M39 37L58 30','M42 54L34 86','M42 54L72 62'],'<path d="M80 50L90 42M84 62H96M80 74L90 82" stroke-width="5.5"/>'),
  pied:bonhomme([50,17],['M50 32V54','M50 36L24 34','M50 36L76 34','M50 54V88','M50 54L68 64L58 78'],'<path d="M34 92H66" stroke-width="6"/>'),
  refuge:bonhomme([50,16],['M50 31V54','M50 36L36 50','M50 36L64 50','M50 54L42 76','M50 54L58 76'],'<ellipse cx="50" cy="82" rx="32" ry="9" stroke-width="6"/>'),
  bravo:bonhomme([50,24],['M50 39V62','M50 44L26 20','M50 44L74 20','M50 62L36 88','M50 62L64 88'],'<path d="M14 40L20 44M86 40L80 44M50 4V7" stroke-width="5"/>')};
const COUL={saute:'#53c6ff',plouf:'#3fe0cf',casse:'#ffb12e',shoote:'#ffb12e',bouge:'#ff6a5a',gauche:'#ff6a5a',droite:'#ff6a5a',statue:'#c3a8ff',pied:'#c3a8ff',refuge:'#ffd84d',ok:'#66e28c',bravo:'#ffcf50'};

/* ---------- sons ---------- */
let ac=null,sortie,mus,echo,souffle;
const sonOn=()=>ac&&ac.state==='running';
function audio(){try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();const co=ac.createDynamicsCompressor();co.threshold.value=-14;co.connect(ac.destination);
    sortie=ac.createGain();sortie.gain.value=.9;sortie.connect(co);mus=ac.createGain();mus.gain.value=.42;mus.connect(co);
    /* petite salle : une réverbération courte pour que rien ne sonne sec */
    const L=ac.sampleRate*1.4|0,b=ac.createBuffer(2,L,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)}
    echo=ac.createConvolver();echo.buffer=b;const g=ac.createGain();g.gain.value=.22;echo.connect(g).connect(co);
    souffle=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const s=souffle.getChannelData(0);for(let i=0;i<s.length;i++)s[i]=Math.random()*2-1}
  if(ac.state!=='running')ac.resume()}catch(e){}}
function osc(dest,a,f,d,v,type='sine',f2,rev){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,a);if(f2)o.frequency.exponentialRampToValueAtTime(f2,a+d);
  g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+.006);g.gain.exponentialRampToValueAtTime(.0004,a+d);o.connect(g).connect(dest);if(rev)g.connect(echo);o.start(a);o.stop(a+d+.05)}
function souf(dest,a,d,v,f,Q=.9,type='bandpass',f2,att=.004){const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=souffle;s.loop=true;q.type=type;q.frequency.setValueAtTime(f,a);if(f2)q.frequency.exponentialRampToValueAtTime(f2,a+d);q.Q.value=Q;
  g.gain.setValueAtTime(.0004,a);g.gain.linearRampToValueAtTime(v,a+att);g.gain.exponentialRampToValueAtTime(.0004,a+d);s.connect(q).connect(g).connect(dest);s.start(a,Math.random()*.8);s.stop(a+d+.05)}
const HZ=n=>440*Math.pow(2,(n-69)/12);
/* bruitages, joués tout de suite (q = retard en secondes) */
const ok=()=>sonOn()&&REG.bruit&&G.ph!=='demo';
const son=(f,d,v,type,q=0,f2)=>{if(ok())osc(sortie,ac.currentTime+q,f,d,v,type,f2,1)},vent=(d,v,f,q=0,Q,type,f2,att)=>{if(ok())souf(sortie,ac.currentTime+q,d,v,f,Q,type,f2,att)};
const SON={
  plouf(v=1){vent(.5,.5*v,900,0,.7,'lowpass',250);vent(.7,.3*v,3800,.05,.6,'bandpass',1500);son(160,.25,.35*v,'sine',0,60);for(let i=0;i<7;i++)son(rnd(1500,500),.07,.05*v,'sine',.12+rnd(.5),rnd(2400,1500))},
  saut(){vent(.28,.14,700,0,1.2,'bandpass',2200)},
  glace(v=1){vent(.12,.6*v,3200,0,.8);vent(.5,.25*v,6500,.02,.7,'highpass');son(210,.2,.4*v,'sine',0,55);for(let i=0;i<9;i++)son(rnd(5200,2200),rnd(.2,.06),.045*v,'sine',.03+rnd(.45))},
  craque(){for(let i=0;i<5;i++)vent(.04,.3,rnd(3000,900),i*rnd(.06,.02),3);son(120,.2,.16,'triangle',0,70)},
  jus(v=1){vent(.16,.6*v,520,0,1.1,'lowpass',180);vent(.25,.3*v,1700,.02,1.6,'bandpass',500);son(130,.13,.4*v,'sine',0,50)},
  boum(v=1){son(80,1,.6*v,'sine',0,30);vent(.8,.4*v,300,0,.6,'lowpass',80)},
  tonnerre(){vent(2.8,.6,180,0,.5,'lowpass',60,.05);vent(.3,.5,1500,0,.6,'bandpass',300);son(48,2,.35,'sine',.05,26)},
  feuilles(){for(let i=0;i<6;i++)vent(.12,.22,rnd(6000,2600),i*.05,1.2);vent(.5,.18,4200,0,.6)},
  pop(v=1){son(rnd(520,380),.07,.42*v,'sine',0,rnd(1100,800));vent(.03,.3*v,2600,0,1)},
  gong(){[523,784,1047].forEach((f,i)=>son(f,1.4,.14,'sine',i*.09));vent(.6,.05,6000,0,1)},
  bravo(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>son(f,.5,.18,'triangle',i*.14))}};
/* instruments pour les musiques */
const INS={
  pied:(a,v=.9)=>osc(mus,a,130,.2,v,'sine',42),caisse:(a,v=.4)=>{souf(mus,a,.14,v,1900,.8);osc(mus,a,190,.09,v*.6,'triangle',120)},char:(a,v=.12,d=.04)=>souf(mus,a,d,v,8500,.8,'highpass'),
  basse:(a,n,d,v=.45)=>{osc(mus,a,HZ(n),d,v,'triangle');osc(mus,a,HZ(n),d*.6,v*.18,'sawtooth')},
  bois:(a,n,v=.2)=>{osc(mus,a,HZ(n),.28,v,'sine',null,1);osc(mus,a,HZ(n)*3.93,.07,v*.35,'sine')},
  corde:(a,n,v=.15,d=.5)=>{osc(mus,a,HZ(n),d,v,'triangle',null,1);osc(mus,a,HZ(n)*2,d*.5,v*.3,'sine')},
  nappe:(a,n,d,v=.05)=>{for(const k of[.997,1.003]){const o=ac.createOscillator(),g=ac.createGain(),q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=1100;o.type='sawtooth';o.frequency.value=HZ(n)*k;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+d*.3);g.gain.linearRampToValueAtTime(0,a+d);o.connect(q).connect(g).connect(mus);g.connect(echo);o.start(a);o.stop(a+d+.05)}},
  cloche:(a,n,v=.1)=>{osc(mus,a,HZ(n),1.1,v,'sine',null,1);osc(mus,a,HZ(n)*2.76,.5,v*.3,'sine',null,1)},
  cuivre:(a,n,d,v=.1)=>{osc(mus,a,HZ(n),d,v,'sawtooth',null,1);osc(mus,a,HZ(n)*1.004,d,v*.7,'square')}};

/* ---------- la scène ---------- */
const V={W:10,H:10,zP:2.4,zH:-6,zB:5.5,LV:3.4,n:2},G={ph:'menu',beat:0,bps:1.4,D:0,ev:[],clock:0,choc:0,lv:0};
let R=null,CAM,J=null,sc=null;
const JEUX={},ORDRE=[];
function jeu(cle,o){o.cle=cle;JEUX[cle]=o;ORDRE.push(cle)}
function rendu(){if(R)return true;try{R=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:!!window.__banc})}catch(e){return false}
  R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.localClippingEnabled=true;
  CAM=new T.PerspectiveCamera(27,1,2,90);return true}
/* cadrage : la caméra regarde le sol d'en haut, légèrement en biais, pour garder du relief sans perspective gênante */
let ppx=1;
function cadre(){if(!R)return;const w=innerWidth,h=innerHeight,as=w/h,incl=(J&&J.incl!=null?J.incl:17)*Math.PI/180;R.setPixelRatio(Math.min(devicePixelRatio||1,1.5)*ppx);R.setSize(w,h,false);
  CAM.aspect=as;const tv=Math.tan(CAM.fov*Math.PI/360),dist=5/tv/Math.min(1,as)*(as<1?1:1);CAM.position.set(0,Math.cos(incl)*dist,Math.sin(incl)*dist);CAM.up.set(0,0,-1);CAM.lookAt(0,0,0);CAM.updateProjectionMatrix();CAM.updateMatrixWorld();V.cam=CAM.position.clone();
  const sol=(x,y)=>{const p=new T.Vector3(x,y,.5).unproject(CAM).sub(CAM.position);return CAM.position.clone().addScaledVector(p,-CAM.position.y/p.y)};
  V.zP=J&&J.zP!=null?sol(0,J.zP).z:sol(0,-.42).z;V.zH=sol(0,1).z;V.zB=sol(0,-1).z;V.W=2*Math.abs(sol(1,-.42).x);V.H=V.zB-V.zH;V.WH=2*Math.abs(sol(1,1).x);
  V.n=REG.couloirs;V.LV=clamp(V.W*.92/V.n,1.4,J&&J.LVmax||4)}
const voie=i=>(i-(V.n-1)/2)*V.LV;

/* lumière : un soleil avec ombres douces, un ciel, et des reflets précalculés à partir d'un ciel peint */
function eclaire(o){sc.add(new T.HemisphereLight(o.ciel,o.sol,o.hemi));const s=new T.DirectionalLight(o.soleil,o.force);s.position.set(...o.pos);s.castShadow=true;s.shadow.mapSize.set(2048,2048);const c=s.shadow.camera;c.left=-12;c.right=12;c.top=12;c.bottom=-12;c.near=1;c.far=60;s.shadow.bias=-.0006;s.shadow.normalBias=.03;s.shadow.radius=o.flou||3;sc.add(s,s.target);
  if(o.env){const t=new T.CanvasTexture(o.env);t.mapping=T.EquirectangularReflectionMapping;t.encoding=T.sRGBEncoding;const p=new T.PMREMGenerator(R);sc.environment=p.fromEquirectangular(t).texture;p.dispose();J.cielTex=t}return s}

/* ---------- défilement ---------- */
const RAMPE=.5;
/* chemin parcouru au temps b, en déduisant les arrêts (freinage et départ progressifs) */
function defil(b){let p=0;for(const[a,l]of G.gels){const t=b-a;if(t>0)p+=t<RAMPE?t*t/(2*RAMPE):t<l-RAMPE?t-RAMPE/2:t<l?l-RAMPE-(l-t)**2/(2*RAMPE):l-RAMPE}return(b-p)*G.pas}
const gele=(b,l)=>{G.gels.push([b,l])};
/* un objet posé sur le sol qui défile, à la distance d (en unités depuis le départ) */
function pose(obj,d,x=0,maj){sc.add(obj);const o={obj,d,maj,x};obj.position.x=x;obj.position.z=V.zP-(d-G.D);G.objets.push(o);return o}
const jette=o=>{o.fini=1};
function libere(obj){obj.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.userData.propre){m.geometry.dispose();if(m.userData.propre>1)m.material.dispose()}})}

/* ---------- gerbes de particules : un maillage instancié par gerbe, qui retombe et repose au sol ---------- */
const _m=new T.Matrix4,_q=new T.Quaternion,_e=new T.Euler,_p=new T.Vector3,_s=new T.Vector3,_c=new T.Color;
function gerbe(o){const n=o.n,im=new T.InstancedMesh(o.geo,o.mat,n);im.castShadow=o.ombre!==false;im.frustumCulled=false;const P=[];
  for(let i=0;i<n;i++){const a=o.angle?rnd(...o.angle):rnd(TAU),r=Math.sqrt(Math.random())*(o.ray||.5),v=rnd(o.v[1],o.v[0]);const p={x:(o.x||0)+Math.cos(a)*r*(o.lx||1),y:o.y||.1,z:Math.sin(a)*r*(o.lz||1),vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:rnd(o.vy[1],o.vy[0]),r:[rnd(TAU),rnd(TAU),rnd(TAU)],w:[rnd(9,-9),rnd(9,-9),rnd(9,-9)],s:rnd(o.t[1],o.t[0]),sol:0};
    if(o.init)o.init(p,i);P.push(p);if(o.cols)im.setColorAt(i,_c.set(un(o.cols)))}
  const g={im,P,t:0,o,d:o.d==null?G.D:o.d};sc.add(im);G.gerbes.push(g);majGerbe(g,0);return g}
function majGerbe(g,dt){const o=g.o,vie=o.vie||1.6;g.t+=dt;const f=clamp((vie-g.t)/(o.fond||.4));g.im.position.z=V.zP-(g.d-G.D);
  g.P.forEach((p,i)=>{if(!p.sol){p.vy-=(o.g==null?16:o.g)*dt;if(o.frein){const k=Math.exp(-o.frein*dt);p.vx*=k;p.vz*=k;p.vy*=k}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;for(let k=0;k<3;k++)p.r[k]+=p.w[k]*dt;
      if(o.plane){p.x+=Math.sin(g.t*3+i)*dt*.7}
      if(p.y<=(o.y0||.03)&&p.vy<0){if(o.rebond&&p.vy<-1.5){p.vy*=-o.rebond;p.vx*=.6;p.vz*=.6;p.y=o.y0||.03}else{p.y=o.y0||.03;p.sol=1;if(o.plat)p.r[0]=-Math.PI/2,p.r[1]=0}}}
    let s=p.s*f;if(p.sol&&o.eau)s*=clamp(1-(p.te=(p.te||0)+dt)*5);
    _e.set(p.r[0],p.r[1],p.r[2]);_q.setFromEuler(_e);_p.set(p.x,p.y,p.z);if(o.eau){_s.set(s,s*(1+Math.min(1.4,Math.abs(p.vy)*.12)),s);_q.identity()}else _s.setScalar(s);g.im.setMatrixAt(i,_m.compose(_p,_q,_s))});
  g.im.instanceMatrix.needsUpdate=true;if(g.t>=vie){sc.remove(g.im);g.im.dispose();g.fini=1}}

/* ---------- cases : un pointillé discret par couloir, dans la matière du jeu, pour dire où se tenir ----------
   J.cases = {couleur, force (opacité), large (épaisseur du trait), usure, peint(c,w,h) pour dessiner un tiret soi-même, relief : objet à répéter} ;
   J.vide(x,d) répond vrai là où le sol manque : les tirets s'y effacent au lieu de flotter */
const gTiret=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),TIRET=.36;
function tiret(c,w,h){const C=J.cases;if(C.peint)return C.peint(c,w,h);c.fillStyle='#fff';c.beginPath();c.roundRect(6,10,w-12,h-20,h*.3);c.fill();c.globalCompositeOperation='destination-out';const r=graine(7);for(let i=0;i<w*h*.03*(C.usure||1);i++){c.globalAlpha=r()*.8;c.beginPath();c.arc(r()*w,r()*h,r()*2+.6,0,TAU);c.fill()}}
function cases(){if(G.cas){G.cas.im.removeFromParent();G.cas.im.dispose();G.cas=null}const C=J.cases;if(!C)return;
  const l=Math.min(V.LV*.86,3.4)/2,p=Math.min(1.32,l*1.15),q=.4,S=new T.Shape();S.moveTo(0,-p);S.lineTo(l-q,-p);S.quadraticCurveTo(l,-p,l,-p+q);S.lineTo(l,p-q);S.quadraticCurveTo(l,p,l-q,p);S.lineTo(q-l,p);S.quadraticCurveTo(-l,p,-l,p-q);S.lineTo(-l,q-p);S.quadraticCurveTo(-l,-p,q-l,-p);S.lineTo(0,-p);
  const n=Math.round(S.getLength()/.62/2)*2,P=S.getSpacedPoints(n).slice(0,n),L=[];for(let i=0;i<V.n;i++)P.forEach((a,k)=>{const b=P[(k+1)%n],c=P[(k+n-1)%n];L.push({x:voie(i)+a.x,z:V.zP+a.y,r:-Math.atan2(b.y-c.y,b.x-c.x),a:0})});
  const m=J.mCase=J.mCase||C.matiere||new T.MeshBasicMaterial({map:peinte(256,64,tiret),color:C.couleur||0xffffff,transparent:true,opacity:C.force||.6,depthWrite:false,toneMapped:false});
  const im=new T.InstancedMesh(C.relief||gTiret,m,L.length);im.frustumCulled=false;im.renderOrder=.5;im.castShadow=im.receiveShadow=!!C.relief;sc.add(im);G.cas={im,L};majCases(1)}
function majCases(dt){if(!G.cas)return;const{im,L}=G.cas,C=J.cases;L.forEach((t,i)=>{const la=G.ph!=='fin'&&!(J.vide&&J.vide(t.x,G.D+V.zP-t.z));t.a+=((la?1:0)-t.a)*Math.min(1,dt*13);const a=t.a<.02?0:t.a;_e.set(0,t.r,0);
    im.setMatrixAt(i,_m.compose(_p.set(t.x,C.relief?.05:.026,t.z),_q.setFromEuler(_e),C.relief?_s.setScalar(a):_s.set(TIRET*a,1,C.large||.13)))});im.instanceMatrix.needsUpdate=true}

/* ---------- rythme, le même dans tous les jeux de Geogame ----------
   On ne fait pas attendre : la partie démarre au deuxième temps, l'annonce d'un niveau dure 8 temps (5 à 6 secondes) pendant
   lesquels le premier obstacle arrive déjà, et l'écran de fin relance la partie au bout de 12 secondes.
   « Temps de lecture » long ou très long : 12 ou 16 temps. Le niveau de départ se choisit sur la fiche ; pendant la partie,
   la touche → passe au niveau suivant et la touche ← revient au précédent (lib/app.js). */
const ANNONCE=()=>Math.ceil(8*REG.lect/4)*4,T_FIN=12;
let DEPART=1;
const jouables=()=>J.niveaux.map((_,k)=>k).filter(k=>jouable(k+1));

/* ---------- partition : niveaux, annonces, motifs ----------
   J.niveaux = [{titre, txt, picto, n}] ; J.motifs = [{niv, p (poids), f(b,lv) → nombre de temps occupés}] */
const VIS=8;
function ev(o){o.passe=0;G.ev.push(o);G.ev.sort((a,b)=>a.b-b.b);if(o.cree&&!o.tard)o.cree(o);return o}
const jouable=k=>J.motifs.some(m=>m.niv===k&&(!m.min||V.n>=m.min));
const tous=a=>Array(V.n).fill(a);
function plan(){while(G.nx<G.beat+VIS+6&&!G.finB){const b=G.nx;
    if(!G.reste){while(G.lvP<J.niveaux.length&&!jouable(G.lvP+1))G.lvP++;/* à un seul couloir, « change de côté » n'a pas de sens : niveau sauté */
      if(G.lvP>=J.niveaux.length){G.finB=b+3;break}
      const N=J.niveaux[G.lvP++],l=G.ph==='demo'?4:ANNONCE();G.reste=N.n;G.intros.push({b:b-(G.num?1:0),fin:b+l-1,N,lv:++G.num});G.nx=b+l;continue}
    let L=J.motifs.filter(m=>m.niv<=G.lvP&&(!m.min||V.n>=m.min));if(L.length>1)L=L.filter(m=>m!==G.der);let v=Math.random()*L.reduce((s,m)=>s+(m.p||1)*(m.niv===G.lvP?2.6:1),0),ch=L[0];
    for(const m of L)if((v-=(m.p||1)*(m.niv===G.lvP?2.6:1))<0){ch=m;break}
    if(G.reste===J.niveaux[G.lvP-1].n){const neuf=J.motifs.find(m=>m.niv===G.lvP&&(!m.min||V.n>=m.min));if(neuf)ch=neuf}
    G.der=ch;G.nx=b+ch.f(b,G.lvP);G.reste--}}

function vide(){if(J&&J.scene){for(const o of G.objets||[]){J.scene.remove(o.obj);libere(o.obj)}for(const g of G.gerbes||[]){J.scene.remove(g.im);g.im.dispose()}}G.objets=[];G.gerbes=[]}
const tempo=()=>J.bpm*{doux:.85,normal:1,rapide:1.15}[REG.vitesse]/60;
function partie(ph,niv){vide();G.ph=ph;Object.assign(G,{beat:0,D:0,bps:tempo(),ev:[],gels:[],intros:[],nx:ph==='demo'?3:1,lvP:0,num:0,lv:1,dep:0,reste:0,finB:0,der:null,choc:0,p16:-1,dec:-V.zB+V.zP-2,t0:G.clock,cle:'',tFin:0});
  G.pas=J.pas==null?1.7:J.pas;cadre();
  /* niveau de départ (compté parmi les niveaux jouables avec ce nombre de couloirs) : G.dep est sa place dans J.niveaux */
  if(ph==='jeu'){const L=jouables(),k=clamp(niv||DEPART,1,L.length)-1;G.dep=G.lvP=L[k]||0;G.num=k;G.lv=k+1}
  if(J.debut)J.debut();cases();decor()}
/* → : niveau suivant (ou nouvelle partie tout de suite sur l'écran de fin) ; ← : niveau précédent */
function saut(k){if(!J||(G.ph!=='jeu'&&G.ph!=='fin'))return;if(G.ph==='fin')return partie('jeu');const n=jouables().length,v=clamp(G.lv,1,n)+k;
  if(v>n){G.ev=G.ev.filter(e=>e.passe);G.finB=Math.max(.01,G.beat);return}partie('jeu',Math.max(1,v))}
function decor(){if(J.decor)while(G.dec<G.D+(V.zP-V.zH)+5){J.decor(G.dec);G.dec+=1}}

function avance(dt){G.clock+=dt;if(!J||!J.scene)return;
  if(G.ph==='fin'){if(G.clock>G.tFin){partie('jeu')}}
  const lvC=1+.03*(G.lv-1);G.bps+=(tempo()*lvC-G.bps)*Math.min(1,dt*.6);
  if(G.ph!=='fin'||!J.fige)G.beat+=dt*G.bps;G.D=defil(G.beat);if(G.ph!=='fin')plan();decor();
  for(const e of G.ev){if(e.cree&&e.tard&&!e.fait&&G.beat>=e.b-e.tard){e.fait=1;e.cree(e)}if(e.maj)e.maj(e,e.b-G.beat,dt);if(!e.passe&&G.beat>=e.b){e.passe=1;if(e.action)e.action(e)}}
  G.ev=G.ev.filter(e=>e.b>G.beat-(e.reste||Math.max(2,(e.tient||0)+.5)));
  for(const o of G.objets){o.obj.position.z=V.zP-(o.d-G.D);if(o.maj)o.maj(o,dt);if(o.obj.position.z>V.zB+(o.marge||3))o.fini=1;if(o.fini){sc.remove(o.obj);libere(o.obj)}}
  G.objets=G.objets.filter(o=>!o.fini);for(const g of G.gerbes)majGerbe(g,dt);G.gerbes=G.gerbes.filter(g=>!g.fini);
  for(const i of G.intros)if(!i.vu&&G.beat>=i.b){i.vu=1;G.lv=i.lv;if(i.lv>1)SON.gong()}
  if(G.ph!=='fin'&&G.finB&&G.beat>=G.finB){if(G.ph==='demo')partie('demo');else{G.ph='fin';G.tFin=G.clock+T_FIN;SON.bravo();if(J.bravo)J.bravo()}}
  if(J.image)J.image(dt);majCases(dt);G.choc*=Math.exp(-dt*6);
  CAM.position.copy(V.cam);if(G.choc>.01){CAM.position.x+=Math.sin(G.clock*71)*G.choc*.16;CAM.position.z+=Math.sin(G.clock*57+1)*G.choc*.16}if(J.camera)J.camera(dt);
  musique()}

function musique(){if(!sonOn()||!REG.musique||G.ph!=='jeu'||!J.musique)return;const d=1/(4*G.bps);let p=Math.max(G.p16+1,Math.floor(G.beat*4));
  while(p/4<G.beat+.13*G.bps){const a=ac.currentTime+Math.max(0,(p/4-G.beat)/G.bps);J.musique(p%16,p>>4,a,d,G.lv);G.p16=p;p++}}

/* ---------- textes ---------- */
const chiffre=n=>'<svg viewBox="0 0 100 100"><text x="50" y="83" text-anchor="middle" font-family="Lilita One" font-size="94" fill="#10181f">'+n+'</text></svg>';
PICTO.pret=PICTO.statue;
function texte(){if(G.ph==='demo'||G.ph==='menu')return;let o=null;const it=G.intros.find(i=>G.beat>=i.b&&G.beat<i.fin);
  if(G.ph==='fin')o={cle:'fin',long:1,p:'bravo',c:'#ffcf50',s:'Fin de la partie',b:J.fin||'Bravo à tous !',t:J.finTxt(),bas:'Bravo !'};
  else if(it)o={cle:'n'+it.lv,long:1,p:it.N.picto,c:COUL[it.N.picto],s:'Niveau '+it.lv+' sur '+J.niveaux.filter((_,k)=>jouable(k+1)).length,b:it.N.titre,t:it.N.txt,bas:it.N.titre};
  else{const e=G.ev.find(e=>e.verbe&&(!e.passe||G.beat<e.b+(e.tient||.35))&&e.b-G.beat<(e.annonce||6));if(e)o={cle:e.verbe+e.b,p:e.picto,c:e.coul||COUL[e.picto],s:'',b:e.verbe,t:e.sous||'',bas:e.verbe,k:e.b-G.beat};
    /* compte à rebours : le chiffre prend la place du pictogramme, l'ordre n'apparaît qu'au moment d'agir */
    if(e&&e.compte){const n=Math.ceil(e.b-G.beat);o.compte=1;if(n>0){o.cle+='c'+Math.min(n,4);o.b=o.bas=e.compte;o.t='';o.c='#ffcf50';o.p=n>3?e.pret||'pret':chiffre(n)}}}
  const h=$('haut'),b=$('bas');
  if(!o){h.classList.remove('vu');b.classList.remove('vu');G.cle=''}
  else{if(o.cle!==G.cle){G.cle=o.cle;h.classList.toggle('long',!!o.long);h.style.setProperty('--c',o.c);b.style.setProperty('--c',o.c);h.querySelector('.picto').innerHTML=b.querySelector('.picto').innerHTML=PICTO[o.p]||o.p;h.classList.toggle('compte',!!o.compte);
      h.querySelector('small').textContent=o.s;h.querySelector('b').textContent=o.b;h.querySelector('span').textContent=o.t;b.querySelector('b').textContent=o.bas}
    h.classList.add('vu');b.classList.toggle('vu',!!REG.deux);if(o.k!=null)h.querySelectorAll('.points i').forEach((p,i)=>p.classList.toggle('on',i<4-Math.ceil(o.k)+1&&o.k<4.02))}
  const t='Niveau '+Math.max(1,G.lv)+(J.compteur?' · '+J.compteur():'');if(G.txtEtat!==t){G.txtEtat=t;$('etat').textContent=t}}
const metres=()=>Math.max(0,Math.round(G.D*.25))+' m';

/* ---------- boucle : la finesse de l'image s'adapte toute seule à la puissance du PC ---------- */
let vrai=0,lent=0,nb=0;
function image(ms){requestAnimationFrame(image);const t=ms/1000,dr=clamp(t-vrai,0,.25);vrai=t;if(!J||!J.scene||window.__banc)return;
  lent+=dr;if(++nb>=90){const m=lent/nb;if(m>.024&&ppx>.55){ppx*=.85;cadre()}lent=nb=0}
  avance(Math.min(.05,dr));texte();R.render(J.scene,CAM)}

/* ---------- pages ---------- */
function monte(cle){J=JEUX[cle];if(!J.scene){sc=J.scene=new T.Scene();J.monte()}sc=J.scene;partie('demo')}
function fiche(cle){J=null;const j=JEUX[cle];document.body.className='fiche';$('fNom').textContent=j.nom;$('fMot').textContent=j.mot;$('fRegles').innerHTML=j.regles.map(r=>'<li>'+r+'</li>').join('');
  $('fRegl').innerHTML=regDe(j).filter(l=>!(j.sansReg||[]).includes(l[0])).map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(REG[k]===c[0])+'">'+c[1]+'</button>').join('')+'</div></div>').join('');
  DEPART=1;majDepart(j);history.replaceState(null,'','?jeu='+cle);const go=$('go');go.disabled=true;go.textContent='Préparation du décor…';
  setTimeout(()=>{try{if(!rendu())throw 0;monte(cle);avance(.01);R.render(J.scene,CAM);go.disabled=false;go.textContent='Plein écran et son'}catch(e){console.error(e);J=null;$('panne').hidden=false;go.textContent='3D indisponible'}},60)}
/* la ligne « Niveau de départ », en tête des réglages : un bouton par niveau, et le nom du niveau choisi */
function majDepart(j){let e=$('fDepart');if(!e){e=document.createElement('div');e.id='fDepart';$('fRegl').before(e)}const L=j.niveaux.map((_,k)=>k).filter(k=>j.motifs.some(m=>m.niv===k+1&&(!m.min||REG.couloirs>=m.min||(j.sansReg||[]).includes('couloirs'))));DEPART=clamp(DEPART,1,L.length);
  e.innerHTML='<div class="ligne"><span>Niveau de départ</span><div class="choix">'+L.map((_,i)=>'<button type="button" data-d="'+(i+1)+'" aria-pressed="'+(DEPART===i+1)+'">'+(i+1)+'</button>').join('')+'</div><small class="doux">'+j.niveaux[L[DEPART-1]].titre+'</small></div>';
  e.onclick=ev=>{const b=ev.target.closest('button[data-d]');if(b){DEPART=+b.dataset.d;majDepart(j)}}}
function menu(){J=null;G.ph='menu';document.body.className='menu';history.replaceState(null,'',location.pathname)}
function lance(){if(!J)return;audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}document.body.className='jeu';partie('jeu');calme()}
function arret(){if(G.ph!=='jeu'&&G.ph!=='fin')return;document.body.className='fiche';partie('demo')}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(document.body.classList.contains('jeu'))document.body.classList.add('calme')},3000)}
function demarre(){
  $('cartes').innerHTML=ORDRE.map(k=>'<button type="button" class="carte" data-k="'+k+'"><img src="vignette/'+k+'.jpg" alt="" loading="lazy"><b>'+JEUX[k].nom+'</b><small>'+JEUX[k].mot+'</small></button>').join('');
  $('cartes').onclick=e=>{const b=e.target.closest('.carte');if(b)fiche(b.dataset.k)};
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;REG[k]=regDe(JEUX[new URLSearchParams(location.search).get('jeu')]).find(l=>l[0]===k)[2][+b.dataset.i][0];localStorage.setItem('aventure_reg',JSON.stringify(REG));
    for(const c of b.parentNode.children)c.setAttribute('aria-pressed',String(c===b));if(J)partie('demo');majDepart(JEUX[new URLSearchParams(location.search).get('jeu')])};
  $('retour').onclick=menu;$('go').onclick=lance;$('reglages').onclick=arret;
  addEventListener('keydown',e=>{if(e.key==='Escape')arret()});addEventListener('mousemove',calme);
  if(window.GEOGAME)GEOGAME.commandes({actif:()=>!!J&&document.body.classList.contains('jeu')&&(G.ph==='jeu'||G.ph==='fin'),suite:()=>saut(1),retour:()=>saut(-1),nom:()=>G.ph==='fin'?'Rejouer':'Niveau suivant'});
  addEventListener('resize',()=>{if(!J)return;cadre();if(J.taille)J.taille();cases()});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  const k=new URLSearchParams(location.search).get('jeu');if(JEUX[k])fiche(k);requestAnimationFrame(image)}
