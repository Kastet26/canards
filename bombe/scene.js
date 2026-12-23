/* Le décor en 3D : une énorme bombe en acier vue de dessus, posée sur du béton.
   Une ou deux baies fermées par des volets s'ouvrent sur les épreuves ; écran et compte à rebours sont doublés, tête-bêche,
   pour être lus des deux côtés de l'image (au mur ou sur une télé, MUR, les deux se lisent à l'endroit). Tout est modélisé ou peint ici, sans image à télécharger. */
const SCENE=(()=>{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),PI=Math.PI;
const POCHOIR='Pochoir,"Arial Black",Impact,sans-serif',BARLOW='Barlow,"Arial Narrow",system-ui,sans-serif',SEG='Seg,ui-monospace,monospace';
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.92;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene();sc.background=new THREE.Color(0x050505);const Lw=10,HC=15,cam=new THREE.PerspectiveCamera(37,1,2,60);cam.up.set(0,0,-1);
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv},tex=(cv,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};

/* ---------- lumière ---------- */
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#cfd6dc');g.addColorStop(.35,'#6d757c');g.addColorStop(.6,'#33383c');g.addColorStop(1,'#101214');x.fillStyle=g;x.fillRect(0,0,w,h);for(const[a,b,l,k]of[[40,12,110,'#ffffff'],[230,26,70,'#ffe6bf'],[390,10,90,'#e4efff']]){x.fillStyle=k;x.fillRect(a,b,l,26)}});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
const ciel=new THREE.HemisphereLight(0xf2f6ff,0x4a4640,.3);sc.add(ciel);
const lampe=new THREE.DirectionalLight(0xfff1dc,1.35);lampe.position.set(-9,17,-9);lampe.castShadow=true;lampe.shadow.mapSize.set(2048,2048);lampe.shadow.bias=-.0004;lampe.shadow.normalBias=.025;lampe.shadow.radius=4;Object.assign(lampe.shadow.camera,{left:-12,right:12,top:8,bottom:-8,near:1,far:50});lampe.shadow.camera.updateProjectionMatrix();sc.add(lampe);
const rouge=[-1,1].map(s=>{const l=new THREE.PointLight(0xff2a14,0,14,2);l.position.set(s*5,2.2,0);sc.add(l);return l});

/* ---------- matières ---------- */
const bruit=(x,w,h,n,a,g=[0,255])=>{for(let i=0;i<n;i++){const v=rnd(...g)|0;x.fillStyle=`rgba(${v},${v},${v},${a*Math.random()})`;const r=Math.random()*3+.5;x.fillRect(Math.random()*w,Math.random()*h,r,r)}};
const taches=(x,w,h,n,c,r0,r1)=>{for(let i=0;i<n;i++){const r=rnd(r0,r1),X=Math.random()*w,Y=Math.random()*h;for(const dx of[-w,0,w])for(const dy of[-h,0,h]){if(X+dx+r<0||X+dx-r>w||Y+dy+r<0||Y+dy-r>h)continue;const g=x.createRadialGradient(X+dx,Y+dy,0,X+dx,Y+dy,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(X+dx-r,Y+dy-r,2*r,2*r)}}};
const rayures=(x,w,h,n,c,l=90)=>{x.strokeStyle=c;for(let i=0;i<n;i++){const a=Math.random()*TAU,X=Math.random()*w,Y=Math.random()*h,L=Math.random()*l;x.lineWidth=Math.random()*1.3+.3;x.globalAlpha=Math.random();x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(a)*L,Y+Math.sin(a)*L);x.stroke()}x.globalAlpha=1};
const rep=(t,k)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(k,k);return t};
const betonT=rep(tex(toile(1024,1024,(x,w,h)=>{x.fillStyle='#5b5a56';x.fillRect(0,0,w,h);taches(x,w,h,60,'rgba(30,29,27,.22)',60,220);taches(x,w,h,40,'rgba(150,146,136,.13)',50,200);bruit(x,w,h,26000,.16);x.strokeStyle='rgba(20,18,16,.5)';for(let i=0;i<5;i++){let X=Math.random()*w,Y=Math.random()*h,a=Math.random()*TAU;x.lineWidth=1.2;x.beginPath();x.moveTo(X,Y);for(let k=0;k<30;k++){a+=rnd(-.5,.5);X+=Math.cos(a)*14;Y+=Math.sin(a)*14;x.lineTo(X,Y)}x.stroke()}})),.12);
/* peinture d'atelier vert-de-gris, usée : les éclats laissent voir l'acier */
const peintT=rep(tex(toile(1024,1024,(x,w,h)=>{x.fillStyle='#59635a';x.fillRect(0,0,w,h);taches(x,w,h,50,'rgba(28,32,28,.16)',50,200);taches(x,w,h,40,'rgba(150,162,146,.10)',40,180);bruit(x,w,h,16000,.09);rayures(x,w,h,120,'rgba(190,196,188,.35)',60);rayures(x,w,h,80,'rgba(18,20,18,.5)',80);
  for(let i=0;i<46;i++){const X=Math.random()*w,Y=Math.random()*h,r=rnd(2,8);x.fillStyle='#a5a8a4';x.beginPath();for(let k=0;k<8;k++){const a=k/8*TAU,q=r*rnd(.4,1.2);x.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q)}x.fill()}})),.13);
const brosseT=rep(tex(toile(1024,1024,(x,w,h)=>{x.fillStyle='#a9adae';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=Math.random()*255|0,y=Math.random()*h,l=60+Math.random()*500,a=Math.random()*w;x.fillStyle=`rgba(${v},${v},${v},.07)`;x.fillRect(a,y,l,1);x.fillRect(a-w,y,l,1)}taches(x,w,h,20,'rgba(40,42,44,.10)',60,200);rayures(x,w,h,60,'rgba(40,40,40,.35)',70)})),.17);
const M={beton:new THREE.MeshStandardMaterial({map:betonT,roughness:.95,envMapIntensity:.25}),
  peint:new THREE.MeshStandardMaterial({map:peintT,roughness:.58,metalness:.25,envMapIntensity:.7}),
  acier:new THREE.MeshStandardMaterial({map:brosseT,roughness:.42,metalness:.85,envMapIntensity:.95}),
  face:new THREE.MeshStandardMaterial({map:brosseT,color:lin(0xc4c8c8),roughness:.5,metalness:.55,envMapIntensity:.8}),
  sombre:new THREE.MeshStandardMaterial({color:lin(0x23272a),roughness:.5,metalness:.5}),
  noir:new THREE.MeshPhysicalMaterial({color:lin(0x121315),roughness:.45,clearcoat:.4}),
  mat:new THREE.MeshStandardMaterial({color:lin(0x141618),roughness:.95}),
  chrome:new THREE.MeshStandardMaterial({color:lin(0xe6e8ea),metalness:1,roughness:.16}),
  or:new THREE.MeshStandardMaterial({color:lin(0xd9ab4a),metalness:1,roughness:.3}),
  cuivre:new THREE.MeshStandardMaterial({color:lin(0xe08a4e),metalness:1,roughness:.3}),
  gaine:Object.fromEntries(Object.entries(TEINTES).map(([k,v])=>[k,new THREE.MeshPhysicalMaterial({color:lin(v),roughness:.38,clearcoat:.55,clearcoatRoughness:.3,envMapIntensity:.8})]))};
const partages=new Set([M.beton,M.peint,M.acier,M.face,M.sombre,M.noir,M.mat,M.chrome,M.or,M.cuivre,...Object.values(M.gaine)]);
function boite(w,h,r,e,bv=.05){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,PI*1.5);
  return new THREE.ExtrudeGeometry(s,{depth:e,bevelEnabled:bv>0,bevelSize:bv,bevelThickness:bv,bevelSegments:3,curveSegments:8}).rotateX(-PI/2)}
function cadreGeo(w,h,l,r,e){const f=(a,b,q,C)=>{const s=new C(),x=-a/2,y=-b/2;s.moveTo(x+q,y);s.lineTo(x+a-q,y);s.absarc(x+a-q,y+q,q,-PI/2,0);s.lineTo(x+a,y+b-q);s.absarc(x+a-q,y+b-q,q,0,PI/2);s.lineTo(x+q,y+b);s.absarc(x+q,y+b-q,q,PI/2,PI);s.lineTo(x,y+q);s.absarc(x+q,y+q,q,PI,PI*1.5);return s};
  const s=f(w+2*l,h+2*l,r+l*.6,THREE.Shape);s.holes.push(f(w,h,r,THREE.Path));return new THREE.ExtrudeGeometry(s,{depth:e,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:3,curveSegments:8}).rotateX(-PI/2)}
const pose=(g,geo,mat,x=0,y=0,z=0,o=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=o;m.receiveShadow=true;g.add(m);return m};
const vis=(g,x,z,y,r=.13)=>{const a=Math.random()*3;pose(g,new THREE.CylinderGeometry(r*1.35,r*1.4,.03,24),M.acier,x,y+.015,z);const b=pose(g,new THREE.CylinderGeometry(r,r,.09,6),M.chrome,x,y+.07,z);b.rotation.y=a};
const plan=(g,w,h,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h).rotateX(-PI/2),mat);m.position.set(x,y,z);g.add(m);return m};
/* étiquette ou écran peint : lum = il éclaire (écran), sinon il reçoit la lumière (plaque) */
function peint(g,w,h,px,f,x,y,z,lum){const cv=toile(Math.round(w*px),Math.round(h*px),f),t=tex(cv),mat=lum?new THREE.MeshBasicMaterial({map:t,toneMapped:false}):new THREE.MeshStandardMaterial({map:t,roughness:.6,metalness:.1,envMapIntensity:.5,transparent:true,depthWrite:false});const m=plan(g,w,h,mat,x,y,z);m.receiveShadow=!lum;m.cv=cv;m.c=cv.getContext('2d');m.t=t;return m}
const rondT=tex(toile(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(.6,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}),false);
partages.add(rondT);
const halo=(g,col,t,x,y,z,o=.6)=>{const m=plan(g,t,t,new THREE.MeshBasicMaterial({map:rondT,color:lin(col),blending:THREE.AdditiveBlending,transparent:true,opacity:o,depthWrite:false,toneMapped:false}),x,y,z);m.renderOrder=3;return m};
const zebre=(x,w,h,p)=>{x.save();x.fillStyle='#e0a512';x.fillRect(0,0,w,h);x.fillStyle='#191a1b';for(let a=-h-p;a<w+h;a+=p*2){x.beginPath();x.moveTo(a,h);x.lineTo(a+p,h);x.lineTo(a+p+h,0);x.lineTo(a+h,0);x.fill()}x.restore()};
const ecrit=(x,s,X,Y,z,col,max,f=POCHOIR,al='center')=>{x.font=(f===BARLOW?'600 ':'400 ')+z+'px '+f;if(max){const w=x.measureText(s).width;if(w>max){z*=max/w;x.font=(f===BARLOW?'600 ':'400 ')+z+'px '+f}}x.textAlign=al;x.textBaseline='middle';x.fillStyle=col;x.fillText(s,X,Y);return z};
function jette(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m&&!Array.isArray(m)&&!partages.has(m)){if(m.map&&!partages.has(m.map))m.map.dispose();m.dispose()}});g.removeFromParent()}

/* ---------- étincelles et vapeur ---------- */
const NP=700,pp=new Float32Array(NP*3),pc=new Float32Array(NP*3),pt=new Float32Array(NP),P=[...Array(NP)].map(()=>({v:0,x:0,y:0,z:0,a:0,b:0,c:0,q:null,t:.1,g:9,d:1,gr:0})),pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));pg.setAttribute('taille',new THREE.BufferAttribute(pt,1));
const pm=new THREE.ShaderMaterial({uniforms:{uT:{value:rondT},uH:{value:800}},vertexShader:'attribute float taille;attribute vec3 color;varying vec3 vC;uniform float uH;void main(){vC=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=taille*uH/-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform sampler2D uT;varying vec3 vC;void main(){gl_FragColor=vec4(vC*texture2D(uT,gl_PointCoord).a,1.);}',blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
const pts=new THREE.Points(pg,pm);pts.frustumCulled=false;pts.renderOrder=5;sc.add(pts);let ip=0;
function etincelles(x,y,z,n,col,o={}){const q=lin(col);for(let i=0;i<n;i++){const p=P[ip++%NP],a=Math.random()*TAU,f=(o.f||4)*(.25+Math.random());Object.assign(p,{x:x+rnd(-1,1)*(o.e||0),y,z:z+rnd(-1,1)*(o.e2??o.e??0),a:Math.cos(a)*f,b:(o.h??3)*Math.random(),c:Math.sin(a)*f,q,t:(o.t||.13)*(.6+.8*Math.random()),g:o.g??9,d:(o.d||.7)*(.5+Math.random()),v:1,gr:o.gr||0})}}
function particules(dt){for(let i=0;i<NP;i++){const p=P[i];if(p.v>0){p.v-=dt/p.d;p.b-=p.g*dt;p.x+=p.a*dt;p.y+=p.b*dt;p.z+=p.c*dt;p.a*=1-dt*1.5;p.c*=1-dt*1.5;if(p.y<.2){p.y=.2;p.b*=-.35}p.t+=p.gr*dt;const k=Math.max(0,p.v);pp[i*3]=p.x;pp[i*3+1]=p.y;pp[i*3+2]=p.z;pc[i*3]=p.q.r*k;pc[i*3+1]=p.q.g*k;pc[i*3+2]=p.q.b*k;pt[i]=p.t}else pt[i]=0}for(const k of['position','color','taille'])pg.attributes[k].needsUpdate=true}

/* ---------- la carcasse ---------- */
let Ww=17.8,nB=0,bombe=null,baies=[],ecrans=[],chronos=[],gyros=[],fluides=[],serieP=null;const YF=.62;/* dessus de la carcasse */
const tntT=tex(toile(512,1024,(x,w,h)=>{x.fillStyle='#a82a1e';x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,w,0);for(let i=0;i<=12;i++)g.addColorStop(i/12,i%2?'rgba(60,8,4,.18)':'rgba(255,150,120,.08)');x.fillStyle=g;x.fillRect(0,0,w,h);taches(x,w,h,30,'rgba(70,12,6,.25)',30,120);bruit(x,w,h,9000,.1);x.strokeStyle='rgba(60,8,4,.35)';for(let i=0;i<26;i++){x.lineWidth=rnd(.5,2);const y=Math.random()*h;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(w*.3,y+rnd(-14,14),w*.7,y+rnd(-14,14),w,y);x.stroke()}
  for(const u of[.25,.75]){x.save();x.translate(w*u,h/2);x.rotate(-PI/2);x.fillStyle='#ead9b4';x.fillRect(-h*.33,-62,h*.66,124);x.strokeStyle='#2a1a12';x.lineWidth=4;x.strokeRect(-h*.33+9,-53,h*.66-18,106);ecrit(x,'DYNAMITE',0,-10,88,'#2a1a12',h*.58);ecrit(x,'EXPLOSIF · NE PAS SECOUER',0,38,27,'#a3241c',h*.58,BARLOW);x.restore()}})),tntM=new THREE.MeshStandardMaterial({map:tntT,roughness:.62,envMapIntensity:.5});partages.add(tntM);partages.add(tntT);
const kraft=new THREE.MeshStandardMaterial({color:lin(0xb79a68),roughness:.9}),bandeM=new THREE.MeshPhysicalMaterial({color:lin(0x1b1c1e),roughness:.32,clearcoat:.5});partages.add(kraft);partages.add(bandeM);
function dynamite(g,x,z,n,L,r){for(let i=0;i<n;i++){const X=x+(i-(n-1)/2)*r*2.02,b=pose(g,new THREE.CylinderGeometry(r,r,L,40,1).rotateX(PI/2),[tntM,kraft,kraft],X,YF+r*.9,z+rnd(-.05,.05));b.rotation.z=PI/2+rnd(-.16,.16)+(i%2?PI:0);for(const s of[-1,1])pose(g,new THREE.TorusGeometry(r*.8,r*.13,10,30),kraft,X,YF+r*.9,z+s*L/2)}
  /* deux larges bandes adhésives */
  for(const s of[-1,1]){const w=n*r*2.02,q=new THREE.Shape(),e=.035;q.moveTo(-w/2-e,0);q.lineTo(-w/2-e,r);q.absarc(-w/2+r,r*.95,r+e,PI,PI/2,true);q.lineTo(w/2-r,r*1.95+e);q.absarc(w/2-r,r*.95,r+e,PI/2,0,true);q.lineTo(w/2+e,0);const m=pose(g,new THREE.ExtrudeGeometry(q,{depth:.42,bevelEnabled:false,curveSegments:16}),bandeM,x,YF,z+s*L*.36-.21)}}
function cable(g,pts,coul,r=.055){return pose(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),48,r,10),M.gaine[coul])}
/* tube de verre rempli d'un liquide lumineux */
function fiole(g,x,z,L,r){const liq=new THREE.MeshStandardMaterial({color:lin(0x159a48),emissive:lin(0x1fd45a),emissiveIntensity:.55,roughness:.3,transparent:true,opacity:.92});const l=pose(g,new THREE.CylinderGeometry(r*.8,r*.8,L-.3,28).rotateX(PI/2),liq,x,YF+r,z);l.castShadow=false;
  pose(g,new THREE.CylinderGeometry(r,r,L-.2,32,1,true).rotateX(PI/2),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.22,roughness:.05,clearcoat:1,envMapIntensity:2}),x,YF+r,z,false);for(const s of[-1,1]){pose(g,new THREE.CylinderGeometry(r*1.18,r*1.18,.34,32).rotateX(PI/2),M.acier,x,YF+r,z+s*L/2);pose(g,new THREE.TorusGeometry(r*1.1,.035,8,32),M.noir,x,YF+r,z+s*(L/2-.24))}
  const h=halo(g,0x2aff6a,L*.8,x,YF+r*2+.02,z,.16);h.scale.x=.5;fluides.push({liq,h})}
function gyro(g,x,z){pose(g,new THREE.CylinderGeometry(.34,.38,.12,36),M.sombre,x,YF+.06,z);const m=new THREE.MeshPhysicalMaterial({color:lin(0xd01a10),emissive:lin(0xff2010),emissiveIntensity:.15,roughness:.15,clearcoat:1,transparent:true,opacity:.93});const d=pose(g,new THREE.SphereGeometry(.27,32,20,0,TAU,0,PI/2),m,x,YF+.12,z);const h=halo(g,0xff2a14,3.4,x,YF+.5,z,0);gyros.push({m,h})}

/* écran du haut (et son double retourné) : bandeau de texte ambré + chronomètre à diodes */
const LC=1500,HB=1.62;let largE=11,textE='',texteC='';
function bandeau(g,r){const b=new THREE.Group(),w=largE,wc=3.5,wt=w-wc-.35;b.position.z=r?Lw/2-.32-HB/2:-(Lw/2-.32-HB/2);b.rotation.y=r&&!MUR?PI:0;g.add(b);
  pose(b,boite(w,HB,.14,.34,.05),M.sombre,0,YF-.1,0);
  const xt=-w/2+wt/2+.13,xc=w/2-wc/2-.13,e=peint(b,wt,HB-.26,LC/wt,()=>{},xt,YF+.3,0,true),c=peint(b,wc,HB-.26,170,()=>{},xc,YF+.3,0,true);
  pose(b,cadreGeo(wt,HB-.26,.045,.05,.04),M.noir,xt,YF+.27,0);pose(b,cadreGeo(wc,HB-.26,.045,.05,.04),M.noir,xc,YF+.27,0);for(const s of[-1,1])for(const t of[-1,1])vis(b,s*(w/2+.02-.05),t*(HB/2-.04),YF+.24,.05);
  const h=halo(b,0xff2a10,4.6,xc,YF+.34,0,.18);h.scale.z=.6;ecrans.push({e,r});chronos.push({c,h})}
function layout(ww,n,serie){Ww=ww;nB=n;if(bombe)jette(bombe);bombe=new THREE.Group();sc.add(bombe);baies=[];ecrans=[];chronos=[];gyros=[];fluides=[];textE=texteC='';
  const g=bombe,W=Ww-.5,L=Lw-.5;plan(g,Ww+4,Lw+4,M.beton,0,0,0).receiveShadow=true;
  /* marquage au sol sous la bombe */
  pose(g,boite(W-.2,L-.2,.5,YF-.12,.1),M.peint,0,0,0);pose(g,cadreGeo(W-.95,L-.95,.16,.3,.05),M.acier,0,YF-.03,0);
  for(const s of[-1,1])for(const t of[-1,1])vis(g,s*(W/2-.32),t*(L/2-.32),YF-.02,.15);
  largE=Math.min(W-1.1,12.6);bandeau(g,0);bandeau(g,1);
  const zh=Lw-2*(.32+HB)-.34,/* hauteur libre entre les bandeaux */ marge=.27;let k,xs;
  if(n===1){k=Math.min((zh-2*marge)/5,(W-1.6)/6);xs=[0]}else{k=Math.min((zh-2*marge)/5,(W-1.5-3*marge)/12.2);const e=Math.min(6*k/2+marge+.5,W/2-.5-marge-3*k);xs=[-Math.max(3*k+marge+.02,e),Math.max(3*k+marge+.02,e)]}
  xs.forEach((x,i)=>baies.push(baie(g,x,k,n===1?'':'AB'[i])));
  /* ce qui reste de place : dynamite, fioles, gyrophares, câbles */
  const bord=W/2-.62,lib=n===1?bord-(3*k+marge+.1):bord-(xs[1]+3*k+marge+.1);
  if(n===1&&lib>1.1){for(const s of[-1,1]){const x0=3*k+marge+.12,avecF=lib>3.2,lf=avecF?1:0,ld=lib-lf,nd=Math.max(1,Math.min(4,Math.floor(ld/.86))),r=Math.min(.46,ld/nd/2.08);dynamite(g,s*(x0+ld/2),0,nd,zh-.7,r);if(avecF)fiole(g,s*(bord-.36),0,zh-.9,.3);
      cable(g,[[s*(x0+ld*.3),YF+.75,-zh/2+.5],[s*(x0+ld*.2),YF+.95,-zh/2+.1],[s*(x0-.3),YF+.6,-zh/2-.02],[s*(x0-1.6),YF+.25,-zh/2-.05]],s>0?'rouge':'jaune');cable(g,[[s*(x0+ld*.7),YF+.75,zh/2-.5],[s*(x0+ld*.55),YF+1,zh/2-.05],[s*(x0+.1),YF+.55,zh/2+.02],[s*(x0-1.2),YF+.2,zh/2+.05]],s>0?'bleu':'noir')}}
  else if(n===2){const c=xs[1]-3*k-marge;if(c>.36)fiole(g,0,0,zh-.8,Math.min(.3,c*.6));if(lib>.95)for(const s of[-1,1])dynamite(g,s*(bord-lib/2+.05),0,Math.max(1,Math.floor(lib/.95)),zh-.7,Math.min(.46,lib/Math.max(1,Math.floor(lib/.95))/2.1))}
  const cb=(W-largE)/2;if(cb>1)for(const s of[-1,1])for(const t of[-1,1])gyro(g,s*(W/2-cb/2-.1),t*(Lw/2-.32-HB/2));
  /* plaque du numéro de série, sur le cadre de chaque baie */
  sieste=serie;cam.aspect=Ww/Lw;cam.position.set(0,HC+.6,0);cam.lookAt(0,0,0);cam.fov=2*Math.atan(Lw/2/HC)*180/PI;cam.updateProjectionMatrix();rouge.forEach((l,i)=>l.position.x=(i?1:-1)*(W/2-1.4))}
let sieste='';
/* une baie : fond, cadre, deux volets à chevrons et la plaque du numéro de série */
const voletT=tex(toile(600,1000,(x,w,h)=>{x.fillStyle='#8d9292';x.fillRect(0,0,w,h);for(let i=0;i<4000;i++){const v=Math.random()*255|0;x.fillStyle=`rgba(${v},${v},${v},.06)`;x.fillRect(Math.random()*w-200,Math.random()*h,100+Math.random()*400,1)}rayures(x,w,h,70,'rgba(30,30,30,.4)',120);taches(x,w,h,14,'rgba(20,20,20,.16)',60,180);x.save();x.translate(w-84,0);zebre(x,84,h,42);x.fillStyle='rgba(0,0,0,.4)';x.fillRect(-4,0,4,h);x.restore();bruit(x,w,h,4000,.14)}));
const voletM=()=>{const t=voletT.clone();t.needsUpdate=true;t.wrapS=THREE.RepeatWrapping;return new THREE.MeshStandardMaterial({map:t,roughness:.45,metalness:.55,envMapIntensity:.8})};
function baie(g,x,k,nom){const b=new THREE.Group();b.position.set(x,YF-.06,0);b.scale.setScalar(k);g.add(b);const l=.3/k;
  pose(b,cadreGeo(6,5,l,.16,.26/k),M.acier,0,0,0);pose(b,boite(6,5,.1,.02,0),M.sombre,0,0,0);for(const s of[-1,1])for(const t of[-1,0,1])vis(b,s*(3+l/2),t*(2.5+l/2-.02),.29/k,.075/k);
  const vo=[-1,1].map((s,i)=>{const v=new THREE.Group();v.position.y=.17/k;b.add(v);const p=plan(v,3,5,voletM(),0,.05,0);p.receiveShadow=true;p.castShadow=true;return{v,s,p}});
  const pl=(r)=>{const w=2.1,h=.3,m=peint(b,w,h,220,(c,W,H)=>{c.fillStyle='#0d0e0f';c.beginPath();c.roundRect(2,2,W-4,H-4,8);c.fill();c.strokeStyle='#c9ccca';c.lineWidth=3;c.stroke()},0,.31/k,(r?-1:1)*-(2.5+l/2));m.rotation.y=r&&!MUR?PI:0;return m};
  const B={g:b,k:0,vise:0,vo,contenu:null,maj:null,M:null,nom,x,s:k,plaques:[pl(0),pl(1)],serie:''};return B}
function serieBaie(B,s){if(B.serie===s)return;B.serie=s;for(const m of B.plaques){const c=m.c,W=m.cv.width,H=m.cv.height;c.clearRect(0,0,W,H);c.fillStyle='#0d0e0f';c.beginPath();c.roundRect(2,2,W-4,H-4,8);c.fill();c.strokeStyle='#c9ccca';c.lineWidth=3;c.stroke();ecrit(c,(B.nom?'PANNEAU '+B.nom+'  ·  ':'')+'N° '+s,W/2,H*.54,H*.68,'#f1efe6',W*.92);m.t.needsUpdate=true}}
/* découpe des volets : ils rentrent dans le cadre (on rétrécit la tôle visible) */
function volets(B,dt){B.k+=clamp(B.vise-B.k,-dt*1.25,dt*1.25);const e=B.k*B.k*(3-2*B.k),l=Math.max(.0001,1-e);for(const{v,s,p}of B.vo){v.visible=l>.01;p.scale.x=l;p.position.x=s*(1.5+1.5*e);const t=p.material.map;/* la tôle glisse : son bord rayé reste entier */t.repeat.x=s<0?l:-l;t.offset.x=s<0?1-l:1}
  if(B.k<=0&&B.vise===0&&B.contenu){jette(B.contenu);B.contenu=null;B.maj=null;B.M=null}}
const versMonde=(B,x,z)=>[B.x+x*B.s,YF+.4,z*B.s];

/* ---------- les épreuves, dans une baie de 6 × 5 ---------- */
const D={};
D.Fils=(m,g,B)=>{const n=m.n,W=2.35,fils=[],ec=Math.min(.78,4.3/(n-1)),z0=i=>(i-(n-1)/2)*ec;pose(g,boite(5.8,4.8,.12,.03,.02),M.face,0,.02,0);
  for(const s of[-1,1]){pose(g,boite(.62,4.6,.08,.24,.03),M.noir,s*W,.05,0);for(let i=0;i<n;i++){pose(g,new THREE.CylinderGeometry(.13,.13,.1,28),M.or,s*(W-.12),.36,z0(i));const f=pose(g,new THREE.BoxGeometry(.2,.03,.035),M.noir,s*(W-.12),.42,z0(i),false);f.rotation.y=rnd(0,3);
      const et=peint(g,.42,.42,150,(c,w)=>{c.fillStyle='#f3efe2';c.beginPath();c.arc(w/2,w/2,w*.47,0,TAU);c.fill();c.strokeStyle='#17171b';c.lineWidth=3;c.stroke();ecrit(c,String(i+1),w/2,w*.54,w*.72,'#17171b')},s*(W+.16+.13),.345,z0(i));et.position.x=s*(W+.2);et.rotation.y=s>0?PI:0}}
  const pt=(i,k)=>{const a=m.graine%7+i*2.3,x=mix(-(W-.18),W-.18,k),h=Math.sin(k*PI);return[x,.36+h*.38,z0(i)+Math.sin(k*PI*2+a)*.13*h+Math.sin(k*PI+a*2)*.1*h]};
  for(let i=0;i<n;i++){const c=new THREE.CatmullRomCurve3([...Array(13)].map((_,k)=>new THREE.Vector3(...pt(i,k/12))));fils.push(pose(g,new THREE.TubeGeometry(c,60,.115,14),M.gaine[m.f[i]]))}
  let coupe=false,te=0;return T=>{if(m.coupe>=0&&!coupe){coupe=true;const i=m.coupe;fils[i].visible=false;for(const s of[0,1]){const P=[...Array(9)].map((_,k)=>{const u=s?1-k/8*.43:k/8*.43,p=pt(i,u);p[1]+=(k/8)**2*.35;p[2]+=(s?1:-1)*(k/8)**2*.3;return new THREE.Vector3(...p)}),c=new THREE.CatmullRomCurve3(P);pose(g,new THREE.TubeGeometry(c,30,.115,14),M.gaine[m.f[i]]);const e=c.getPoint(1),d=c.getTangent(1),b=pose(g,new THREE.CylinderGeometry(.055,.055,.24,10),M.cuivre,e.x+d.x*.1,e.y+d.y*.1,e.z+d.z*.1);b.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d)}
      const q=versMonde(B,0,z0(i));etincelles(...q,60,0xffd890,{f:5,t:.14})}
    if(m.rate&&m.rate[1]!==te){te=m.rate[1];etincelles(...versMonde(B,0,z0(m.rate[0])),50,0xff5a30,{f:4})}}};
D.Bouton=(m,g,B)=>{pose(g,boite(5.8,4.8,.12,.03,.02),M.face,0,.02,0);const zb=peint(g,5.5,4.5,110,(c,w,h)=>{zebre(c,w,h,46);c.globalCompositeOperation='destination-out';c.beginPath();c.roundRect(26,26,w-52,h-52,30);c.fill()},0,.075,0);
  pose(g,new THREE.CylinderGeometry(2.05,2.12,.2,72),M.sombre,0,.16,0);const an=new THREE.MeshBasicMaterial({color:0x222426,toneMapped:false});pose(g,new THREE.TorusGeometry(1.86,.13,18,96).rotateX(PI/2),an,0,.3,0,false);const hl=halo(g,0xffffff,7,0,.5,0,0);
  const c1=new THREE.MeshPhysicalMaterial({color:lin(0xc01a10),roughness:.28,clearcoat:.8,clearcoatRoughness:.15}),pro=[[0,.62],[.9,.6],[1.3,.52],[1.52,.38],[1.6,.2],[1.6,0]].map(p=>new THREE.Vector2(...p)),d=pose(g,new THREE.LatheGeometry(new THREE.SplineCurve(pro).getPoints(40).reverse(),96),c1,0,.2,0);
  const et=peint(g,2.7,1.1,220,()=>{},0,.85,0);et.material.depthTest=true;let vu='',cv=0;return(T,dt)=>{const k=m.mot+m.capot;if(k!==vu){vu=k;c1.color.copy(lin(TEINTES[m.capot]));const c=et.c;c.clearRect(0,0,et.cv.width,et.cv.height);ecrit(c,m.mot,et.cv.width/2,et.cv.height/2,150,m.capot==='blanc'?'#17171b':'#ffffff',et.cv.width*.94);et.t.needsUpdate=true}
    cv+=((m.bas?1:0)-cv)*Math.min(1,dt*18);d.position.y=.2-.2*cv;et.position.y=.85-.2*cv;const q=m.anneau&&m.bas?TEINTES[m.anneau]:'';if(q){an.color.copy(lin(q));hl.material.color.copy(lin(q));hl.material.opacity=.5+.1*Math.sin(T*9)}else{an.color.set(0x1c1e20);hl.material.opacity=0}}};
D.Symboles=(m,g,B)=>{pose(g,boite(5.8,4.8,.12,.03,.02),M.face,0,.02,0);const T4=m.k.map((s,i)=>{const x=(i%2?1:-1)*1.28,z=(i>1?1:-1)*1.14,q=new THREE.Group();q.position.set(x,0,z);g.add(q);pose(q,boite(2.16,1.96,.14,.12,.03),M.noir,0,.05,0);const mt=new THREE.MeshPhysicalMaterial({color:lin(0xe9e2cf),roughness:.4,clearcoat:.3,emissive:0x000000}),t=pose(q,boite(1.78,1.6,.16,.2,.05),mt,0,.14,0);
    const e=peint(q,1.5,1.5,200,(c,w)=>traceGlyphe(c,s,w/2,w/2,w*.86,'#1a1712',9),0,.4,0);const h=halo(q,0x2aff60,3.6,0,.5,0,0);return{s,q,mt,t,e,h}});
  return T=>{const ok=m.ordre.slice(0,m.fait);for(const k of T4){const f=ok.includes(k.s),r=m.rate&&m.rate[0]===k.s&&T-m.rate[1]<1;k.mt.emissive.copy(lin(f?0x1fae45:r?0xd01c10:0x000000));k.mt.emissiveIntensity=f?.75:r?.9*(Math.sin(T*30)>0?1:.3):0;k.h.material.color.copy(lin(r?0xff2a14:0x2aff60));k.h.material.opacity=f?.28:r?.4:0;k.t.position.y=f?.08:.14;k.e.position.y=f?.34:.4}}};
D.Leviers=(m,g,B)=>{pose(g,boite(5.8,4.8,.12,.03,.02),M.face,0,.02,0);const n=m.n,ec=5.5/n,H=3.3,zz=v=>-(v-5)/8*H,L=m.c.map((c,i)=>{const x=(i-(n-1)/2)*ec;pose(g,boite(Math.min(1.02,ec*.86),4.25,.1,.06,.02),M.sombre,x,.05,.02);
    peint(g,Math.min(1,ec*.84),4.2,150,(q,w,h)=>{for(let v=1;v<=9;v++){const y=h/2+zz(v)*150;q.fillStyle='#d9d6c8';q.fillRect(w*.2,y-2.5,w*.6,5);ecrit(q,String(v),w*.115,y+2,34,'#fff',w*.2);q.save();q.translate(w*.885,y-2);q.rotate(PI);ecrit(q,String(v),0,2,34,'#fff',w*.2);q.restore()}},x,.145,.02);
    pose(g,boite(.17,H+.35,.07,.05,.01),M.mat,x,.12,.02);const b=new THREE.Group();g.add(b);b.position.set(x,.16,zz(m.v[i]));pose(b,new THREE.CylinderGeometry(.07,.09,.3,16),M.chrome,0,.15,0);pose(b,boite(Math.min(.66,ec*.55),.44,.12,.16,.05),M.gaine[c],0,.3,0);pose(b,new THREE.BoxGeometry(Math.min(.5,ec*.42),.02,.05),new THREE.MeshBasicMaterial({color:c==='blanc'||c==='jaune'?0x17171b:0xffffff}),0,.52,0,false);return b});
  const h=halo(g,0x2aff60,9,0,.7,0,0);return(T,dt)=>{L.forEach((b,i)=>b.position.z+=(zz(m.v[i])-b.position.z)*Math.min(1,dt*14));h.material.opacity=m.ok>0||m.fini?.22:0}};
D.Code=(m,g,B)=>{pose(g,boite(5.8,4.8,.12,.03,.02),M.face,0,.02,0);const xs=[-2.07,-.69,.69,2.07];m.p.forEach((s,i)=>{pose(g,boite(1.24,1.5,.08,.1,.03),M.noir,xs[i],.05,-1.2);peint(g,1.2,1.42,190,(c,w,h)=>{c.fillStyle='#d8b266';c.beginPath();c.roundRect(4,4,w-8,h-8,14);c.fill();bruit(c,w,h,900,.12);traceGlyphe(c,s,w/2,h/2,w*.78,'#1c140a',9)},xs[i],.195,-1.2);const f=pose(g,new THREE.ConeGeometry(.12,.22,3),M.sombre,xs[i],.1,-.12);f.rotation.set(PI/2,0,0)});
  pose(g,boite(5.5,1.75,.12,.14,.03),M.noir,0,.05,1.16);const e=peint(g,5.3,1.55,180,()=>{},0,.235,1.16,true);let vu=null;
  const la=m.lampe?[-1,1].map(s=>{const mt=new THREE.MeshPhysicalMaterial({color:lin(TEINTES[m.lampe]),emissive:lin(TEINTES[m.lampe]),emissiveIntensity:.55,roughness:.2,clearcoat:1});pose(g,new THREE.TorusGeometry(.2,.045,12,36).rotateX(PI/2),M.chrome,s*2.62,.08,.1);pose(g,new THREE.SphereGeometry(.17,28,16,0,TAU,0,PI/2),mt,s*2.62,.06,.1,false);return halo(g,TEINTES[m.lampe],1.9,s*2.62,.32,.1,.75)}):[];
  return T=>{const r=m.rate&&T-m.rate[1]<1.2,s=r?'----':m.fini?m.but:m.s,k=s+(r?'r':m.fini?'v':'');if(k!==vu){vu=k;const c=e.c,w=e.cv.width,h=e.cv.height;c.fillStyle='#0a0606';c.fillRect(0,0,w,h);const col=m.fini?'#48ff7e':'#ff4a26';for(let i=0;i<4;i++){const x=w*(.13+.247*i);c.save();ecrit(c,'8',x,h*.52,h*.72,m.fini?'rgba(72,255,126,.09)':'rgba(255,74,38,.10)',0,SEG);if(s[i]){c.shadowColor=col;c.shadowBlur=26;ecrit(c,s[i],x,h*.52,h*.72,col,0,SEG)}c.restore()}e.t.needsUpdate=true}for(const q of la)q.material.opacity=.65+.12*Math.sin(T*5)}};
D.Laby=(m,g,B)=>{pose(g,boite(5.8,4.8,.12,.03,.02),M.noir,0,.02,0);const N=m.N,e=peint(g,4.9,4.9,200,()=>{},0,.12,0,true);e.scale.set(.96,1,.96);const px=980,o=58,u=(px-2*o)/N;for(const s of[-1,1]){pose(g,boite(.34,4.5,.06,.1,.02),M.acier,s*2.66,.05,0);for(const z of[-1.9,0,1.9])vis(g,s*2.66,z,.16,.06)}let x=m.x,y=m.y;
  return(T,dt)=>{const f=Math.min(1,dt*12);x+=(m.x-x)*f;y+=(m.y-y)*f;const c=e.c;c.fillStyle='#07100e';c.fillRect(0,0,px,px);for(const[k,X,Y,w,h]of[['jaune',o,8,px-2*o,34],['rouge',px-42,o,34,px-2*o],['bleu',o,px-42,px-2*o,34],['vert',8,o,34,px-2*o]]){c.fillStyle=TEINTES[k];c.beginPath();c.roundRect(X,Y,w,h,8);c.fill()}
    c.strokeStyle='rgba(120,220,190,.28)';c.lineWidth=2;for(let i=0;i<=N;i++){c.beginPath();c.moveTo(o+i*u,o);c.lineTo(o+i*u,px-o);c.moveTo(o,o+i*u);c.lineTo(px-o,o+i*u);c.stroke()}
    c.strokeStyle='rgba(150,255,220,.5)';c.lineWidth=u*.13;c.lineCap=c.lineJoin='round';c.beginPath();m.trace.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](o+(a+.5)*u,o+(b+.5)*u));c.stroke();
    const P=.5+.5*Math.sin(T*5),X=o+(m.sx+.5)*u,Y=o+(m.sy+.5)*u;c.save();c.shadowColor='#3dff7a';c.shadowBlur=20+20*P;c.fillStyle='#2fe86a';c.beginPath();c.roundRect(X-u*.32,Y-u*.32,u*.64,u*.64,10);c.fill();c.fillStyle='#07100e';c.beginPath();c.roundRect(X-u*.17,Y-u*.17,u*.34,u*.34,6);c.fill();c.restore();
    if(m.rate&&T-m.rate[1]<1.8){const[a,b,i,j]=m.rate[0],q=1-(T-m.rate[1])/1.8,cx=o+(a+.5+i*.5)*u,cy=o+(b+.5+j*.5)*u;c.strokeStyle='rgba(255,60,30,'+q+')';c.lineWidth=14;c.beginPath();c.moveTo(cx-j*u*.5,cy-i*u*.5);c.lineTo(cx+j*u*.5,cy+i*u*.5);c.stroke()}
    c.save();c.shadowColor='#fff';c.shadowBlur=34;c.fillStyle='#fff';c.beginPath();c.arc(o+(x+.5)*u,o+(y+.5)*u,u*.23,0,TAU);c.fill();c.restore();e.t.needsUpdate=true}};
D.Chaud=(m,g,B)=>{const fo=new THREE.MeshStandardMaterial({color:lin(0x3a3a3c),emissive:lin(0xff3a08),emissiveIntensity:1,roughness:.6,metalness:.6});pose(g,boite(5.8,4.8,.12,.03,.02),fo,0,.02,0);for(let i=0;i<11;i++)for(const s of[-1,1])pose(g,boite(.92,.2,.05,.34,.02),fo,s*2.36,.05,(i-5)*.42);
  pose(g,new THREE.CylinderGeometry(2.02,2.08,.24,80),M.sombre,0,.16,0);pose(g,new THREE.TorusGeometry(1.95,.12,18,96).rotateX(PI/2),M.chrome,0,.28,0);const A=k=>-PI*.75+k*PI*1.5;
  peint(g,3.8,3.8,230,(c,w)=>{c.translate(w/2,w/2);c.fillStyle='#f4f0e4';c.beginPath();c.arc(0,0,w*.49,0,TAU);c.fill();c.lineWidth=w*.07;for(const[a,b,k]of[[0,.4,'#22a94a'],[.4,.7,'#ffb01a'],[.7,1,'#d8261a']]){c.strokeStyle=k;c.beginPath();c.arc(0,0,w*.38,A(a)-PI/2,A(b)-PI/2);c.stroke()}for(let i=0;i<=20;i++){c.save();c.rotate(A(i/20));c.fillStyle='#17171b';c.fillRect(-w*(i%5?.003:.007),-w*.46,w*(i%5?.006:.014),w*(i%5?.05:.1));c.restore()}ecrit(c,'TEMPÉRATURE',0,w*.2,w*.065,'#17171b');ecrit(c,'°C',0,w*.3,w*.1,'#a3241c')},0,.292,0);
  const ai=new THREE.Group();g.add(ai);ai.position.y=.36;pose(ai,new THREE.ConeGeometry(.09,1.5,4).rotateX(-PI/2),M.gaine.rouge,0,0,-.62);pose(g,new THREE.CylinderGeometry(.2,.22,.14,32),M.chrome,0,.4,0);const h=halo(g,0xff4a10,11,0,.8,0,.4);let k=1,tv=0;
  return(T,dt)=>{k+=(m.k-k)*Math.min(1,dt*9);ai.rotation.y=-(A(k)+Math.sin(T*34)*.02*k);fo.emissiveIntensity=k*k*(.5+.08*Math.sin(T*7));h.material.opacity=.2*k;tv+=dt*(6+60*(m.force||0));while(tv>1){tv--;const s=Math.random()<.5?-1:1,q=versMonde(B,s*2.36,rnd(-2.2,2.2));etincelles(...q,1,m.force>.15?0x3c464c:0x2a1a12,{f:.7,h:1,g:-.5,t:.35,d:1.3,gr:1.1})}}};
D.Fige=(m,g,B,J)=>{pose(g,boite(5.8,4.8,.12,.03,.02),M.noir,0,.02,0);const e=peint(g,5.6,4.6,170,()=>{},0,.12,0,true),w=e.cv.width,h=e.cv.height;return T=>{const c=e.c,n=m.ids.length;c.fillStyle='#efe8d2';c.fillRect(0,0,w,h);c.strokeStyle='rgba(190,70,50,.22)';c.lineWidth=1;const d=(T*60)%28;for(let x=-d;x<w;x+=28){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}for(let y=0;y<h;y+=28){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
    const hb=96,H=(h-hb)/Math.max(1,n);m.ids.forEach((id,i)=>{const p=J.get(id);if(!p)return;const y=(i+.5)*H,L=m.hist.get(id)||[],dx=(w*.66)/120;c.strokeStyle='#17171b';c.lineWidth=3;c.lineJoin='round';c.beginPath();L.forEach((v,k)=>{const a=clamp(v*2.4,0,1)*H*.46*(k%2?1:-1)+Math.sin(k*1.7)*.8;c.lineTo(w*.3+k*dx,y+a)});c.stroke();const lx=w*.3+L.length*dx;c.fillStyle='#d8261a';c.beginPath();c.arc(lx,y,7,0,TAU);c.fill();c.fillStyle=COULEURS[p.c][1];c.strokeStyle='#17171b';c.lineWidth=2;c.beginPath();c.arc(30,y,Math.min(15,H*.3),0,TAU);c.fill();c.stroke();ecrit(c,p.n,56,y+2,Math.min(38,H*.62),'#17171b',w*.22,BARLOW,'left')});
    c.fillStyle='#17171b';c.fillRect(0,h-hb,w,hb);c.fillStyle='#22c152';c.fillRect(12,h-hb+12,(w-24)*clamp(m.k,0,1),hb-24);ecrit(c,m.calme?'NE BOUGEZ PLUS':'EN POSITION…',w/2,h-hb/2+3,50,'#fff');e.t.needsUpdate=true}};
function empreinte(c,x,y,r,col){c.save();c.translate(x,y);c.scale(.78,1);c.strokeStyle=col;c.lineCap='round';c.lineWidth=r*.085;for(let i=1;i<=6;i++){const q=r*i/6.4,t=(i*1.9)%1.1;c.beginPath();c.arc(0,r*.12,q,PI*(.98-.05*i)-.1,PI*2+.25-.03*i+t*.15);c.stroke();if(i>1){c.beginPath();c.arc(0,r*.12,q,.45+.1*t,PI-.5-t*.35);c.stroke()}}c.restore()}
D.Final=(m,g,B,J)=>{pose(g,boite(5.8,4.8,.12,.03,.02),M.noir,0,.02,0);const e=peint(g,5.6,4.6,190,()=>{},0,.12,0,true),w=e.cv.width,h=e.cv.height;let vu='';return T=>{const n=m.ids.length,k=m.ids.map(i=>i+(m.bas.has(i)?1:0)+(m.lache.has(i)?1:0)).join()+m.arme+m.fini+(m.arme?Math.floor(T*4)%2:0);if(k===vu)return;vu=k;const c=e.c,co=Math.max(1,Math.ceil(Math.sqrt(n*1.25))),li=Math.ceil(n/co),W=w/co,H=h/Math.max(1,li);
    const f=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.6);f.addColorStop(0,m.arme?'#3a0b06':'#12201c');f.addColorStop(1,'#060808');c.fillStyle=f;c.fillRect(0,0,w,h);
    m.ids.forEach((id,i)=>{const p=J.get(id);if(!p)return;const L=Math.floor(i/co),nl=L===li-1?n-L*co:co,x=w/2+(i%co-(nl-1)/2)*W,y=(L+.5)*H,r=Math.min(W,H)*.36,on=m.bas.has(id),la=m.lache.has(id)||m.fini,col=la?'#48ff7e':on?'#ffc61a':'#5f6f6a';c.save();c.fillStyle='rgba(255,255,255,.05)';c.beginPath();c.roundRect(x-W*.45,y-H*.45,W*.9,H*.9,20);c.fill();c.strokeStyle=COULEURS[p.c][1];c.lineWidth=6;c.stroke();if(on||la){c.shadowColor=col;c.shadowBlur=24}empreinte(c,x,y-r*.24,r*.92,col);c.restore();ecrit(c,p.n,x,y+H*.33,Math.min(44,H*.16),'#fff',W*.8,BARLOW)});e.t.needsUpdate=true}};

function ouvre(i,m,J){const B=baies[i];if(!B)return;if(B.contenu)jette(B.contenu);B.contenu=new THREE.Group();B.g.add(B.contenu);B.maj=D[m.constructor.name](m,B.contenu,B,J);B.M=m;B.vise=1}
const ferme=i=>{if(baies[i])baies[i].vise=0};

/* ---------- textes des deux bandeaux ---------- */
function bandeauTexte(o){const k=JSON.stringify(o);if(k===textE)return;textE=k;for(const{e,r}of ecrans){const c=e.c,w=e.cv.width,h=e.cv.height;c.fillStyle='#0b0903';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,180,40,.035)';for(let y=0;y<h;y+=5)c.fillRect(0,y,w,2);const A=o.alerte?'#ff5a36':o.vert?'#58ff8a':'#ffbe3a',cl=o.alerte?'#ffd9cc':'#fff0cf';
    /* sur la ligne du titre : à gauche les voyants des épreuves, à droite la bombe et les vies */
    const lg=r&&o.bas?[o.bas]:o.lignes||[],d=lg.length>1,yt=h*(d?.215:lg.length?.33:.5),z=h*.12,pr=o.prog||[],cp=Math.max(4,Math.ceil(pr.length/2));pr.forEach((q,i)=>{c.fillStyle=q===2?'#3dff7a':q===1?'#ffbe3a':'#4a3f22';c.beginPath();c.roundRect(w*.02+(i%cp)*z*1.75,h*.09+(i/cp|0)*z*1.45,z*1.45,z,z*.25);c.fill()});
    if(o.droite)ecrit(c,o.droite,w*.98,h*.16,h*.17,A,w*.17,BARLOW,'right');
    c.save();c.shadowColor=A;c.shadowBlur=10;ecrit(c,o.titre,w/2,yt,h*(d?.29:.36),A,w*(pr.length&&lg.length?.6:.95));c.shadowBlur=0;const t2=h*(d?.245:.3);lg.forEach((l,i)=>ecrit(c,l,w/2,d?h*(.55+i*.28):h*.74,t2,cl,w*.965,BARLOW));c.restore();e.t.needsUpdate=true}}
/* coupe un texte en deux lignes équilibrées si elle ne tient pas en une */
function lignes(s,max=56){s=s.replace(/« /g,'«\u00a0').replace(/ ([»!?:;])/g,'\u00a0$1');if(s.length<=max)return[s];const m=s.length/2;let b=-1;for(let i=0;i<s.length;i++)if(s[i]===' '&&(b<0||Math.abs(i-m)<Math.abs(b-m)))b=i;return[s.slice(0,b),s.slice(b+1)]}
function chrono(t,etat){const k=t+etat;if(k===texteC)return;texteC=k;for(const{c:e,h:hl}of chronos){const c=e.c,w=e.cv.width,h=e.cv.height,col=etat==='vert'?'#48ff7e':etat==='blanc'?'#fff1e8':'#ff3a1c';c.fillStyle='#0c0303';c.fillRect(0,0,w,h);const z=h*.66;ecrit(c,t.replace(/\d/g,'8'),w*.5,h*.53,z,etat==='vert'?'rgba(72,255,126,.08)':'rgba(255,58,28,.11)',w*.9,SEG);c.save();c.shadowColor=col;c.shadowBlur=30;ecrit(c,t,w*.5,h*.53,z,col,w*.9,SEG);c.restore();e.t.needsUpdate=true;hl.material.color.copy(lin(etat==='vert'?0x2aff60:0xff2a10))}}

/* ---------- l'explosion ---------- */
const BRUIT=`float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*no(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}`;
const feuM=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{uK:{value:0},uT:{value:0}},vertexShader:'varying vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:BRUIT+`varying vec2 vP;uniform float uK,uT;
void main(){float r=length(vP),a=atan(vP.y,vP.x);vec2 d=vP/(r+.001);
  /* le sol calciné : suie rayonnante et fissures de braise qui s'éteignent */
  float rai=fb(vec2(cos(a),sin(a))*4.+r*.12),n=fb(vP*1.1),n2=fb(vP*3.2+9.);float ck=abs(fb(vP*.9+n*.8+20.)-.5);float fis=smoothstep(.035,.0,ck)*smoothstep(8.5,1.5,r+n*3.);
  vec3 sol=vec3(.055,.05,.047)*(.5+n+n2*.6)+vec3(.09,.08,.07)*smoothstep(3.,9.,r+rai*3.);sol*=.55+.45*smoothstep(0.,3.2,r+n);
  float br=(.55+.45*sin(uT*2.+n*20.))*exp(-uK*.12);sol+=vec3(1.,.24,.03)*fis*br*1.6+vec3(1.,.55,.15)*fis*fis*br;sol+=vec3(.5,.09,.01)*exp(-r*r*.12)*br*.55;
  /* la boule de feu */
  float R=13.*(1.-exp(-uK*3.2));vec2 q=vP*(1.1/(1.+uK*1.3))+3.;float f=fb(q*1.5+vec2(0.,uK*.6)),f2=fb(q*3.4-f*1.7+uK*.5);float bord=smoothstep(R,R-3.5,r+(f-.5)*6.);
  float ch=clamp(1.35-uK*.52+(f2-.5)*1.7-r*.035,0.,1.6);vec3 feu=mix(vec3(.045,.04,.04),vec3(.75,.12,.015),smoothstep(.12,.5,ch));feu=mix(feu,vec3(1.,.52,.08),smoothstep(.45,.85,ch));feu=mix(feu,vec3(1.,.95,.72),smoothstep(.85,1.3,ch));feu*=.72+.6*f;
  float voile=clamp(1.-(uK-1.7)/2.6-(f2-.5)*1.1,0.,1.)*bord;float fumee=smoothstep(.42,.75,fb(vP*.42+vec2(uT*.07,-uT*.05)+f*.4))*.4*smoothstep(1.,3.,uK);
  sol=mix(sol,vec3(.075,.07,.068),fumee*.8);vec3 c=mix(sol,feu,voile);float A=max(bord,smoothstep(.35,.7,uK));c=mix(c,vec3(1.,.97,.9),exp(-uK*uK*42.));A=max(A,exp(-uK*uK*42.));gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),A);}`});
const feu=new THREE.Mesh(new THREE.PlaneGeometry(60,40).rotateX(-PI/2),feuM);feu.position.y=1.2;feu.renderOrder=20;feu.visible=false;sc.add(feu);
const NE=70,ecM=new THREE.MeshStandardMaterial({color:lin(0x3c403c),roughness:.7,metalness:.6,transparent:true,depthTest:true}),eclats=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.16,.7),ecM,NE);eclats.renderOrder=21;eclats.visible=false;eclats.frustumCulled=false;eclats.castShadow=false;sc.add(eclats);let Ec=[];const mt4=new THREE.Matrix4(),qa=new THREE.Quaternion(),eu=new THREE.Euler();
let boumT=-1;function explose(T){boumT=T;feu.visible=eclats.visible=true;Ec=[...Array(NE)].map(()=>{const a=Math.random()*TAU,r=rnd(1.6,1)*rnd(1.2,Ww*.42),t=rnd(.5,1.6);return{x:Math.cos(a)*r,z:Math.sin(a)*Math.min(r,4.6),t,h:rnd(2,6),r:[rnd(3,12),rnd(3,12),rnd(0,6)],s:rnd(.12,.55)}});etincelles(0,2,0,260,0xffa040,{f:11,h:6,t:.22,d:2.2,g:3})}
function finExplose(){boumT=-1;feu.visible=eclats.visible=false}
function majBoum(T){if(boumT<0)return;const k=T-boumT;feuM.uniforms.uK.value=k;feuM.uniforms.uT.value=T;Ec.forEach((e,i)=>{const u=Math.min(1,k/e.t),v=1-(1-u)**2;eu.set(u<1?e.r[0]*u:0,e.r[1]*u,u<1?e.r[2]*u:0);qa.setFromEuler(eu);mt4.compose(new THREE.Vector3(e.x*v,1.35+e.h*4*u*(1-u),e.z*v),qa,new THREE.Vector3(e.s*1.3,e.s,e.s));eclats.setMatrixAt(i,mt4)});eclats.instanceMatrix.needsUpdate=true}

/* ---------- une image ---------- */
/* o : {alarme 0-1, vert 0-1, secousse 0-1, serie} */
function rendu(T,dt,o){const b=.5+.5*Math.sin(T*(3+7*o.alarme)),r=o.alarme*(.35+.65*b),v=o.vert||0;ciel.intensity=.3*(1-.45*o.alarme)*(1-.2*v);lampe.intensity=1.35*(1-.3*o.alarme);for(const l of rouge){l.color.setHex(v>.1?0x2aff60:0xff2a14);l.intensity=v>.1?11*v:13*r}
  for(const g of gyros){const c=lin(v>.1?0x22ff5a:0xff2010);g.m.emissive.copy(c);g.m.emissiveIntensity=.15+2.2*Math.max(r,v);g.h.material.color.copy(c);g.h.material.opacity=.7*Math.max(r,v)}
  for(const f of fluides){f.liq.emissiveIntensity=.2+.1*Math.sin(T*1.7);f.h.material.opacity=.13+.05*Math.sin(T*1.7)}
  for(const B of baies){serieBaie(B,o.serie);volets(B,dt);if(B.maj&&B.k>0)B.maj(T,dt)}
  const s=o.secousse||0;cam.position.x=Math.sin(T*61)*.09*s;cam.position.z=Math.cos(T*53)*.09*s;
  particules(dt);majBoum(T);R.render(sc,cam)}
function taille(w,h){R.setSize(w,h,false);pm.uniforms.uH.value=h*1.5*R.getPixelRatio()}
return{R,taille,layout,ouvre,ferme,bandeauTexte,lignes,chrono,explose,finExplose,rendu,etincelles,ecrit,zebre,get baies(){return baies},get nB(){return nB},POCHOIR,BARLOW,rafraichit(){textE=texteC='';for(const B of baies)B.serie=''}}
})();
