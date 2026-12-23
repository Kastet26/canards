/* Le tombeau du pharaon : le décor vu du dessus (three.js). Dallage gravé, braseros, sable qui monte, et le plateau 3D de chaque salle.
   Repère : x vers la droite, z vers le bas de l'image, 10 unités de haut. Le plateau est un carré de 7 unités centré en (0, ZC). */
'use strict';
const SCENE=(()=>{
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a),mix=(a,b,k)=>a+(b-a)*k,doux=k=>k*k*(3-2*k);
const HI='Hiero',ZC=.42,B=7,LH=10,HC=17;
const R=new THREE.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.86;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene();sc.background=new THREE.Color(0x0a0705);const cam=new THREE.PerspectiveCamera(30,1,2,60);cam.up.set(0,0,-1);
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv},tex=(cv,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};

/* ---------- lumières ---------- */
sc.add(new THREE.HemisphereLight(0xffe6c4,0x5a3a28,.42));
const jour=new THREE.DirectionalLight(0xffeccc,1.0);jour.position.set(-7,18,-9);jour.castShadow=true;jour.shadow.mapSize.set(2048,2048);jour.shadow.bias=-.0004;jour.shadow.normalBias=.02;jour.shadow.radius=5;Object.assign(jour.shadow.camera,{left:-11,right:11,top:8,bottom:-8,near:1,far:50});sc.add(jour);
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fff3d8');g.addColorStop(.3,'#d8a868');g.addColorStop(.55,'#6a4022');g.addColorStop(1,'#1c0f08');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(const[a,b,l,e,k]of[[40,14,110,26,'#fff'],[250,34,46,60,'#ffd890'],[390,16,90,22,'#fff6e0'],[180,60,30,40,'#ff9a40']]){x.fillStyle=k;x.fillRect(a,b,l,e)}});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
const rondT=tex(toile(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.13)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}),false);
const lueur=(col,t,op=1)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:rondT,color:col,blending:THREE.AdditiveBlending,transparent:true,opacity:op,depthTest:false,depthWrite:false,toneMapped:false}));s.scale.set(t,t,1);s.renderOrder=20;return s};

/* ---------- matières ---------- */
const orM=new THREE.MeshStandardMaterial({color:lin(0xffc65a),metalness:1,roughness:.27,envMapIntensity:1.25}),bronzeM=new THREE.MeshStandardMaterial({color:lin(0xa86a34),metalness:.95,roughness:.4}),lapisM=new THREE.MeshStandardMaterial({color:lin(0x1c4fc0),metalness:.45,roughness:.22,envMapIntensity:1.4}),noirM=new THREE.MeshStandardMaterial({color:lin(0x17120f),roughness:.75}),
  jaspeM=new THREE.MeshStandardMaterial({color:lin(0xb02a1c),metalness:.15,roughness:.25,envMapIntensity:1.3}),argentM=new THREE.MeshStandardMaterial({color:lin(0xeef4ff),metalness:1,roughness:.06,envMapIntensity:1.7});
/* bruit : petites toiles aléatoires agrandies et superposées */
function bruit(x,w,h,octaves,force){x.save();x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';for(const n of octaves){const c=toile(n,Math.max(2,Math.round(n*h/w)),(y,a,b)=>{const d=y.createImageData(a,b);for(let i=0;i<d.data.length;i+=4){const v=Math.random()<.5?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=Math.random()*255*force}y.putImageData(d,0,0)});x.drawImage(c,0,0,w,h)}x.restore()}
function relief(cv,k){const w=cv.width,h=cv.height,s=cv.getContext('2d').getImageData(0,0,w,h).data;return toile(w,h,x=>{const o=x.createImageData(w,h),d=o.data;for(let y=0;y<h;y++){const a=(y?y-1:y)*w,b=(y<h-1?y+1:y)*w,l=y*w;for(let i=0;i<w;i++){const g=i?i-1:i,r=i<w-1?i+1:i;
    let nx=(s[(l+g)*4]-s[(l+r)*4])*k,ny=(s[(b+i)*4]-s[(a+i)*4])*k;const n=1/Math.sqrt(nx*nx+ny*ny+1),j=(l+i)*4;d[j]=127.5+nx*n*127.5;d[j+1]=127.5+ny*n*127.5;d[j+2]=127.5+n*127.5;d[j+3]=255}}x.putImageData(o,0,0)})}
/* un hiéroglyphe tracé à la taille t (hauteur), centré en x,y, avec un trait d'épaisseur e */
function signe(x,g,cx,cy,t,e=.03){if(g==='\u{133FA}'||g==='\u{13386}')e*=2.4;/* les chiffres sont des traits fins : on les épaissit */x.save();x.translate(cx,cy);x.scale(t/100,t/100);x.font='100px '+HI;x.textAlign='center';x.textBaseline='alphabetic';const m=x.measureText(g),a=m.actualBoundingBoxAscent,d=m.actualBoundingBoxDescent,l=m.width,k=Math.min(1,100/Math.max(a+d,l*.86))*1.02;x.scale(k,k);x.translate(0,(a-d)/2);x.lineWidth=100*e;x.lineJoin='round';x.strokeText(g,0,0);x.fillText(g,0,0);x.restore()}
const PEINT={or:'#e0a838',turq:'#2f9a96',lapis:'#23509c',rouge:'#a83a22',noir:'#241a14',ivoire:'#ecdcb8'};
/* une dalle carrée : grès taillé, signe gravé (et sa version lumineuse) */
function matDalle(g,{ton='#c9a470',px=384,t=.62,bord=true,rond=false}={}){const alb=toile(px,px,(x,w)=>{x.fillStyle=ton;x.fillRect(0,0,w,w);bruit(x,w,w,[5,14,60,190],.1);x.strokeStyle='rgba(50,28,12,.85)';x.fillStyle='rgba(50,28,12,.85)';if(bord){x.lineWidth=w*.014;if(rond){x.beginPath();x.arc(w/2,w/2,w*.44,0,TAU);x.stroke()}else x.strokeRect(w*.075,w*.075,w*.85,w*.85)}if(g)signe(x,g,w/2,w/2,w*t)}),
    ht=toile(px,px,(x,w)=>{x.fillStyle='#b0b0b0';x.fillRect(0,0,w,w);bruit(x,w,w,[60,190],.06);x.filter='blur('+w*.004+'px)';x.strokeStyle=x.fillStyle='#202020';if(bord){x.lineWidth=w*.02;if(rond){x.beginPath();x.arc(w/2,w/2,w*.44,0,TAU);x.stroke()}else x.strokeRect(w*.075,w*.075,w*.85,w*.85)}if(g)signe(x,g,w/2,w/2,w*t,.04)}),
    em=toile(px,px,(x,w)=>{x.fillStyle='#000';x.fillRect(0,0,w,w);x.strokeStyle=x.fillStyle='#ff9a20';if(g){x.filter='blur('+w*.025+'px)';signe(x,g,w/2,w/2,w*t,.05);x.filter='none';signe(x,g,w/2,w/2,w*t,.03)}});
  const m=new THREE.MeshStandardMaterial({map:tex(alb),normalMap:tex(relief(ht,.03),false),emissiveMap:tex(em),emissive:0xffffff,emissiveIntensity:0,roughness:.86,envMapIntensity:.35});return m}
/* allume un signe : la pierre s'assombrit autour pour que l'or ressorte */
const allume=(m,e)=>{e=Math.max(0,e);m.emissiveIntensity=e*1.3;m.color.setScalar(1-.72*Math.min(1,e/1.3))};
function formeCarre(c,r){const s=new THREE.Shape(),a=c/2;s.moveTo(-a+r,-a);s.lineTo(a-r,-a);s.quadraticCurveTo(a,-a,a,-a+r);s.lineTo(a,a-r);s.quadraticCurveTo(a,a,a-r,a);s.lineTo(-a+r,a);s.quadraticCurveTo(-a,a,-a,a-r);s.lineTo(-a,-a+r);s.quadraticCurveTo(-a,-a,-a+r,-a);return s}
/* géométrie de dalle aux arêtes adoucies, texture posée à plat */
function geoDalle(c,h,rond){const f=rond?new THREE.Shape().absarc(0,0,c/2-.05,0,TAU):formeCarre(c-.1,c*.05),g=new THREE.ExtrudeGeometry(f,{depth:h-.1,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:4,curveSegments:rond?48:6});g.rotateX(-Math.PI/2);g.translate(0,.05,0);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)/c,.5-p.getZ(i)/c);return g}
const ajoute=(p,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};

/* ---------- le dallage de la salle, repeint à chaque changement de salle ---------- */
let W=10;const solM=new THREE.MeshStandardMaterial({roughness:.9,envMapIntensity:.3}),sol=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),solM);sol.receiveShadow=true;sc.add(sol);
/* tons de chaque salle : pierre, joints */
const TONS=[['#c79d68','#5e4024'],['#a98c6c','#3a2a1c'],['#bd9a76','#4c3524'],['#cfa669','#61421f'],['#b98a62','#4e2f1e'],['#a8825a','#3a2616']];
function peintSol(n,motif){const u=Math.min(200,2900/W),w=Math.round(W*u),h=Math.round(LH*u),[ton,joint]=TONS[n]||TONS[0];
  const alb=toile(w,h,()=>{}),ht=toile(w,h,()=>{}),a=alb.getContext('2d'),e=ht.getContext('2d');a.fillStyle=ton;a.fillRect(0,0,w,h);e.fillStyle='#a8a8a8';e.fillRect(0,0,w,h);
  for(const x of[a,e]){x.save();x.translate(w/2,h/2);x.scale(u,u)}
  /* grandes dalles à joints décalés */
  let z=-5,r=0;while(z<5){const hz=rnd(1.05,1.5);let x=-W/2-rnd(0,1.6);while(x<W/2){const lx=rnd(1.3,2.7),c=Math.random();a.fillStyle=c<.5?`rgba(60,34,14,${c*.42})`:`rgba(255,236,200,${(c-.5)*.36})`;a.fillRect(x,z,lx,hz);const v=150+Math.random()*46|0;e.fillStyle=`rgb(${v},${v},${v})`;e.fillRect(x,z,lx,hz);
      a.strokeStyle=joint;a.lineWidth=.035;a.strokeRect(x,z,lx,hz);e.strokeStyle='#282828';e.lineWidth=.05;e.strokeRect(x,z,lx,hz);
      if(Math.random()<.3){let X=x+rnd(.2,lx-.2),Z=z,an=rnd(.6,2.5);for(const q of[a,e]){q.beginPath();q.moveTo(X,Z)}for(let i=0;i<7;i++){an+=rnd(-.6,.6);X+=Math.cos(an)*.17;Z+=Math.abs(Math.sin(an))*.17;if(Z>z+hz)break;a.lineTo(X,Z);e.lineTo(X,Z)}a.strokeStyle='rgba(45,26,12,.7)';a.lineWidth=.014;a.stroke();e.strokeStyle='#4a4a4a';e.lineWidth=.022;e.stroke()}
      x+=lx}z+=hz;r++}
  a.restore();e.restore();bruit(a,w,h,[7,24,90,340],.09);bruit(e,w,h,[90,340,900],.05);
  for(const x of[a,e]){x.save();x.translate(w/2,h/2);x.scale(u,u)}
  /* les creux du relief se dessinent nets sur une toile à part, adoucis en une seule fois : un flou par signe figeait la page de longues secondes */
  e.creux=toile(w,h,()=>{}).getContext('2d');frise(a,e);motif&&motif(a,e,u);a.restore();e.restore();e.filter='blur(1px)';e.drawImage(e.creux.canvas,0,0);e.filter='none';
  for(const k of['map','normalMap'])if(solM[k])solM[k].dispose();solM.map=tex(alb);solM.normalMap=tex(relief(ht,.022),false);solM.needsUpdate=true}
const creuse=(a,e,f,col,al=1)=>{a.save();a.globalAlpha=al;a.strokeStyle=a.fillStyle=col;f(a);a.restore();const g=e.creux;g.save();g.setTransform(e.getTransform());g.strokeStyle=g.fillStyle='#2c2c2c';f(g);g.restore()};
/* la bordure peinte autour du plateau : blocs de couleur entre deux filets, comme dans les tombes de la vallée des Rois */
function frise(a,e){const D=B/2+.08,ep=.24,C=[PEINT.turq,PEINT.or,PEINT.rouge,PEINT.or,PEINT.lapis,PEINT.or],n=42,l=(2*D+ep)/n;
  for(let c=0;c<4;c++){for(const x of[a,e]){x.save();x.translate(0,ZC);x.rotate(c*Math.PI/2);x.translate(-D-ep/2,-D-ep/2)}
    for(let i=0;i<n;i++){a.globalAlpha=rnd(.82,1);a.fillStyle=C[i%6];a.fillRect(i*l+.012,.012,l-.024,ep-.024);e.fillStyle='#8c8c8c';e.fillRect(i*l+.012,.012,l-.024,ep-.024)}a.globalAlpha=.9;
    for(const y of[-.035,ep+.035]){a.strokeStyle=PEINT.noir;a.lineWidth=.03;a.beginPath();a.moveTo(-.03,y);a.lineTo(2*D+ep+.03,y);a.stroke();e.strokeStyle='#333';e.lineWidth=.035;e.beginPath();e.moveTo(-.03,y);e.lineTo(2*D+ep+.03,y);e.stroke()}
    a.restore();e.restore()}
  /* colonnes de signes gravés dans les marges */
  const S=[0x132F9,0x13080,0x131A3,0x13216,0x1339F,0x131F3,0x13153,0x132BD,0x13197,0x133CF,0x1309D,0x131CB,0x1315F,0x13254,0x1308B,0x130E0].map(h=>String.fromCodePoint(h));let i=0;
  for(let x=D+.72;x<W/2-.2;x+=.85)for(const s of[-1,1])for(let z=-3;z<4.4;z+=.8){const g=S[(i++*7+3)%S.length];creuse(a,e,y=>signe(y,g,s*x,z,.5,.035),'#4a2c14',.75)}}

/* ---------- braseros, colonnes ---------- */
const feux=[];{const bol=new THREE.LatheGeometry([[.06,0],[.3,.05],[.44,.24],[.5,.42],[.45,.44],[.38,.3],[.05,.24]].map(p=>new THREE.Vector2(...p)),36),br=new THREE.MeshStandardMaterial({color:0x140602,emissive:lin(0xff4a0a),emissiveIntensity:.9,roughness:1});
  for(let i=0;i<4;i++){const g=new THREE.Group();ajoute(g,bol,bronzeM);const t=ajoute(g,new THREE.TorusGeometry(.475,.035,10,40).rotateX(Math.PI/2),orM,0,.43);t.castShadow=false;for(let k=0;k<14;k++){const c=ajoute(g,new THREE.DodecahedronGeometry(rnd(.07,.12)),br,Math.cos(k*2.4)*Math.sqrt(k/14)*.34,.34,Math.sin(k*2.4)*Math.sqrt(k/14)*.34);c.castShadow=false}
    const fl=[...Array(6)].map((_,k)=>{const s=lueur([0xff4a08,0xff7a18,0xffa030,0xffd070][k%4],.7,.4);g.add(s);return s}),halo=lueur(0xff7a20,3.6,.22);halo.position.y=.6;g.add(halo);
    const l=new THREE.PointLight(0xff9440,1.5,10,1.5);l.position.y=1.5;g.add(l);g.position.y=.55;sc.add(g);feux.push({g,fl,l,halo,a:Math.random()*9})}}
const decor=new THREE.Group();sc.add(decor);
function colonne(x,z){const g=new THREE.Group(),m=toile(512,512,(c,w)=>{const C=w/2;c.fillStyle='#c79d68';c.fillRect(0,0,w,w);c.translate(C,C);for(let i=0;i<24;i++){c.save();c.rotate(i*TAU/24);c.beginPath();c.moveTo(0,-C*.3);c.quadraticCurveTo(C*.16,-C*.7,0,-C*.94);c.quadraticCurveTo(-C*.16,-C*.7,0,-C*.3);c.fillStyle=i%2?PEINT.turq:i%4?PEINT.rouge:PEINT.lapis;c.fill();c.strokeStyle=PEINT.noir;c.lineWidth=3;c.stroke();c.restore()}
      c.beginPath();c.arc(0,0,C*.32,0,TAU);c.fillStyle=PEINT.or;c.fill();c.lineWidth=5;c.stroke();c.fillStyle=c.strokeStyle='#4a2c14';signe(c,String.fromCodePoint(0x132F9),0,0,C*.42)});
    ajoute(g,new THREE.CylinderGeometry(.78,.6,1.3,48),[new THREE.MeshStandardMaterial({color:lin(0xb98f5c),roughness:.9}),new THREE.MeshStandardMaterial({map:tex(m),roughness:.75,envMapIntensity:.5}),noirM],0,.65);ajoute(g,new THREE.TorusGeometry(.78,.05,10,60).rotateX(Math.PI/2),orM,0,1.28);g.position.set(x,0,z);g.rotation.y=Math.PI;decor.add(g)}

/* ---------- le sable : une nappe calculée, qui avance depuis les murs ---------- */
const sableM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uF:{value:.3},uD:{value:new THREE.Vector2(5,5)},uT:{value:0},uP:{value:[0,0,0,0].map(()=>new THREE.Vector3())},uI:{value:1}},
  vertexShader:'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec2 p;uniform float uF,uT,uI;uniform vec2 uD;uniform vec3 uP[4];
  float h2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
  float n2(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 q){return n2(q)*.5+n2(q*2.03+7.)*.27+n2(q*4.1+3.)*.14+n2(q*8.3)*.09;}
  float smn(float a,float b){float k=1.1,h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
  float haut(vec2 q){float d=smn(uD.x-abs(q.x),uD.y-abs(q.y));float w=fb(q*.9)*1.1-.5;return uF-d+w*min(1.,uF*1.2);}
  float bosse(vec2 q,float h){float r=sin(q.x*7.+q.y*15.+fb(q*1.3)*9.)*.5+.5;return h*.55+r*.035*smoothstep(.05,.5,h)+n2(q*26.)*.012;}
  void main(){float h=haut(p);float al=smoothstep(0.,.05,h);float o=smoothstep(-.3,0.,h)*.45;if(o<=.01)discard;
    float e=.018,b=bosse(p,h),bx=bosse(p+vec2(e,0),haut(p+vec2(e,0))),bz=bosse(p+vec2(0,e),haut(p+vec2(0,e)));vec3 n=normalize(vec3(-(bx-b)/e,1.,-(bz-b)/e));
    vec3 c=mix(vec3(.60,.38,.16),vec3(.80,.56,.27),fb(p*3.)+.12*h2(floor(p*150.)));
    vec3 l=vec3(.24,.21,.19)+vec3(1.,.93,.8)*.66*max(0.,dot(n,normalize(vec3(-.42,.62,-.55))));
    for(int i=0;i<4;i++){vec3 v=uP[i]-vec3(p.x,.5,p.y);float d=length(v);l+=vec3(1.,.55,.22)*uI*1.1*max(0.,dot(n,v/d))/(1.+d*d*.32);}
    c*=l;c+=step(.9965,h2(floor(p*170.)))*vec3(1.,.8,.5)*.5;c=c/(c*.35+.82);
    gl_FragColor=vec4(pow(mix(vec3(.03,.015,.005),c,al),vec3(.4545)),mix(o,1.,al));}`});
const sable=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),sableM);sable.position.y=.42;sable.renderOrder=5;sc.add(sable);
/* grains : filets qui coulent des murs, et jaillissements quand on se trompe */
const NG=1500,gp=new Float32Array(NG*3),gv=[],gG=new THREE.BufferGeometry();gG.setAttribute('position',new THREE.BufferAttribute(gp,3));for(let i=0;i<NG;i++){gp[i*3+1]=-9;gv.push({v:0})}
const grains=new THREE.Points(gG,new THREE.PointsMaterial({color:lin(0xe8b468),size:.055,map:rondT,transparent:true,depthWrite:false}));grains.frustumCulled=false;grains.renderOrder=6;sc.add(grains);let gi=0;
function grain(x,z,vx,vz,vy,d){const i=gi++%NG;gp[i*3]=x;gp[i*3+1]=.6;gp[i*3+2]=z;gv[i]={v:d,vx,vz,vy}}
let sources=[];function jaillit(){for(let c=0;c<4;c++){const sx=c&1?1:-1,sz=c&2?1:-1;for(let i=0;i<150;i++){const a=rnd(0,1);grain(sx*(W/2-.1)*(a<.5?1:rnd(.5,1)),sz*(a<.5?rnd(2,4.9):4.9),-sx*rnd(1,5),-sz*rnd(.6,4),rnd(1,5),rnd(.6,1.4))}}secousse=1}
/* étincelles d'or */
const NE=700,ep=new Float32Array(NE*3),ec=new Float32Array(NE*3),ev=[],eG=new THREE.BufferGeometry();eG.setAttribute('position',new THREE.BufferAttribute(ep,3));eG.setAttribute('color',new THREE.BufferAttribute(ec,3));for(let i=0;i<NE;i++){ep[i*3+1]=-9;ev.push({v:0})}
const etin=new THREE.Points(eG,new THREE.PointsMaterial({size:.16,map:rondT,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}));etin.frustumCulled=false;etin.renderOrder=22;sc.add(etin);let ei=0;const tc=new THREE.Color();
function eclat(x,z,n=40,col=0xffc860,f=1){for(let k=0;k<n;k++){const i=ei++%NE,a=rnd(0,TAU),v=rnd(.4,2.6)*f;ep[i*3]=x;ep[i*3+1]=.8;ep[i*3+2]=z;ev[i]={v:rnd(.5,1.3),d:1,vx:Math.cos(a)*v,vz:Math.sin(a)*v,c:col}}}

/* ---------- objets sculptés ---------- */
function scarabee(){const g=new THREE.Group(),s=new THREE.SphereGeometry(1,28,20);const m=(x,y,z,a,b,c,mt)=>{const o=ajoute(g,s,mt,x,y,z);o.scale.set(a,b,c);return o};
  m(0,.16,.1,.33,.2,.4,orM);for(const k of[-1,1]){const o=m(k*.155,.2,.15,.165,.18,.35,lapisM);o.rotation.y=k*.08}
  m(0,.18,-.26,.27,.16,.15,orM);m(0,.15,-.43,.15,.1,.1,orM);for(const k of[-1,1]){m(k*.09,.2,-.44,.035,.035,.035,jaspeM);const L=[[-.32,-.55,-.62],[.05,-.52,-.1],[.38,-.46,.62]];for(const[z,x,z2]of L){const a=new THREE.Vector3(k*.22,.1,z*.6),b=new THREE.Vector3(k*-x,.12,z*.8),c=new THREE.Vector3(k*-x*.92,.03,z2);ajoute(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a,b,c]),12,.035,7),orM)}}
  const d=ajoute(g,s,jaspeM,0,.17,-.62);d.scale.set(.13,.06,.13);return g}
const JM=c=>new THREE.MeshPhysicalMaterial({color:lin(c),metalness:0,roughness:.1,envMapIntensity:.9,emissive:lin(c),emissiveIntensity:.3,clearcoat:1,flatShading:true});
function joyau(c){const g=new THREE.Group();ajoute(g,new THREE.CylinderGeometry(.37,.42,.16,8),orM,0,.08);const m=JM(c),o=ajoute(g,new THREE.CylinderGeometry(.17,.31,.18,8),m,0,.27);ajoute(g,new THREE.CylinderGeometry(.31,.26,.06,8),m,0,.16);const h=lueur(c,1.5,.35);h.position.y=.5;g.add(h);g.userData={m,o,h};return g}
/* le couvercle du sarcophage : une forme bombée, peinte à la main */
const CP=[[.1,.58],[.15,.575],[.2,.53],[.235,.6],[.275,.88],[.32,1],[.42,.985],[.6,.86],[.78,.69],[.88,.61],[.93,.64],[.955,.64]];
const large=t=>{if(t<=.1)return .58*Math.sqrt(Math.max(0,1-((.1-t)/.1)**2));if(t>=.955)return .64*Math.sqrt(Math.max(0,1-((t-.955)/.045)**2));let i=1;while(t>CP[i][0])i++;const[a,b]=CP[i-1],[c,d]=CP[i],k=(t-a)/(c-a),p=CP[Math.max(0,i-2)][1],q=CP[Math.min(CP.length-1,i+1)][1];return .5*(2*b+(d-p)*k+(2*p-5*b+4*d-q)*k*k+(3*b-p-3*d+q)*k*k*k)},serre=i=>(1-Math.cos(Math.PI*i))/2;
let peau=null;function peauCercueil(){if(peau)return peau;const w=760,h=1800,C=w/2,O='#e2aa3a',L='#1f47a0',T='#2a9c98',V='#a8321e',N='#20140e';
  const f=(x,rel)=>{const col=c=>rel?({[O]:'#909090',[L]:'#707070',[T]:'#787878',[V]:'#7c7c7c',[N]:'#282828'}[c]||'#a8a8a8'):c,F=(c,p)=>{x.fillStyle=col(c);x.beginPath();p();x.fill()},S=(c,l,p)=>{x.strokeStyle=col(c);x.lineWidth=l;x.lineCap='round';x.beginPath();p();x.stroke()};
    x.fillStyle=col(O);x.fillRect(0,0,w,h);
    /* corps : plumes en écailles, puis bandes de signes */
    for(let r=0;r<24;r++)for(let i=-1;i<17;i++){const X=i*50+(r%2)*25,Y=820+r*40;F([T,L,V][(r)%3],()=>{x.ellipse(X,Y,21,34,0,0,Math.PI)});S(N,2.5,()=>x.ellipse(X,Y,23,37,0,0,Math.PI))}
    /* coiffe rayée */
    x.save();x.beginPath();x.rect(0,0,w,560);x.clip();x.fillStyle=col(O);x.fillRect(0,0,w,560);for(let i=0;i<26;i++)S(L,11,()=>{x.arc(C,250,190+i*23-40,0,TAU)});x.restore();
    for(const k of[-1,1]){F(O,()=>{x.moveTo(C+k*105,330);x.lineTo(C+k*215,400);x.lineTo(C+k*200,690);x.lineTo(C+k*92,690);x.closePath()});for(let i=0;i<13;i++)S(L,10,()=>{x.moveTo(C+k*96,400+i*22);x.lineTo(C+k*208,400+i*22)})}
    /* grand collier */
    for(let i=7;i>=0;i--){F([L,O,T,O,V,O,L,O][i],()=>{x.ellipse(C,430,92+i*36,70+i*32,0,0,Math.PI)});if(i%2===0)for(let k=1;k<20;k++){const a=Math.PI*k/20,q=i*36+76,p=i*32+56;F(O,()=>x.arc(C+Math.cos(a)*q,430+Math.sin(a)*p,6,0,TAU))}}
    /* visage */
    F('#efbe52',()=>{x.moveTo(C-122,190);x.bezierCurveTo(C-132,330,C-90,420,C,428);x.bezierCurveTo(C+90,420,C+132,330,C+122,190);x.bezierCurveTo(C+90,120,C-90,120,C-122,190)});
    F(L,()=>{x.moveTo(C-130,200);x.bezierCurveTo(C-90,128,C+90,128,C+130,200);x.lineTo(C+124,172);x.bezierCurveTo(C+90,96,C-90,96,C-124,172)});F(O,()=>x.ellipse(C,112,26,40,0,0,TAU));F(V,()=>x.arc(C,96,12,0,TAU));S(N,5,()=>x.ellipse(C,112,26,40,0,0,TAU));
    for(const k of[-1,1]){F('#fff4dc',()=>x.ellipse(C+k*54,250,33,17,0,0,TAU));F(N,()=>x.arc(C+k*54,250,15,0,TAU));S(N,9,()=>{x.moveTo(C+k*20,254);x.quadraticCurveTo(C+k*54,222,C+k*90,250);x.lineTo(C+k*118,254)});S(N,6,()=>{x.moveTo(C+k*22,257);x.quadraticCurveTo(C+k*54,276,C+k*90,254)});S(L,11,()=>{x.moveTo(C+k*20,216);x.quadraticCurveTo(C+k*60,190,C+k*112,218)});F(O,()=>x.ellipse(C+k*130,270,15,32,0,0,TAU))}
    S('#a86f20',6,()=>{x.moveTo(C-10,240);x.lineTo(C-17,310);x.quadraticCurveTo(C,326,C+17,310)});F(V,()=>x.ellipse(C,356,33,11,0,0,TAU));S(N,3,()=>{x.moveTo(C-34,355);x.quadraticCurveTo(C,362,C+34,355)});
    F(L,()=>{x.moveTo(C-22,418);x.lineTo(C+22,418);x.lineTo(C+30,570);x.quadraticCurveTo(C,600,C-30,570)});for(let i=0;i<7;i++)S(O,6,()=>{x.moveTo(C-26,440+i*20);x.lineTo(C+26,440+i*20)});
    /* bras croisés, crosse et fléau */
    for(const k of[-1,1]){const X=q=>C+k*mix(262,-78,q),Y=q=>mix(800,706,q),br=(c,e)=>F(c,()=>{x.moveTo(X(0),Y(0)-46-e);x.lineTo(X(1),Y(1)-27-e);x.lineTo(X(1),Y(1)+27+e);x.lineTo(X(0)+k*20,Y(0)+50+e);x.quadraticCurveTo(X(0)+k*62,Y(0),X(0),Y(0)-46-e)});br(N,6);br('#efbe52',0);
      for(const q of[.12,.62,.7,.78])S([L,V,L,T][[.12,.62,.7,.78].indexOf(q)],14,()=>{const e=mix(44,30,q);x.moveTo(X(q),Y(q)-e);x.lineTo(X(q)+k*6,Y(q)+e)})}
    S(N,26,()=>{x.moveTo(C-46,850);x.lineTo(C-150,530);x.bezierCurveTo(C-190,440,C-90,430,C-104,500)});S(O,16,()=>{x.moveTo(C-46,850);x.lineTo(C-150,530);x.bezierCurveTo(C-190,440,C-90,430,C-104,500)});
    S(N,26,()=>{x.moveTo(C+46,850);x.lineTo(C+150,530)});S(O,16,()=>{x.moveTo(C+46,850);x.lineTo(C+150,530)});for(const q of[-1,0,1]){S(N,20,()=>{x.moveTo(C+150,530);x.quadraticCurveTo(C+215+q*20,550,C+226+q*30,670)});S([T,V,L][q+1],12,()=>{x.moveTo(C+150,530);x.quadraticCurveTo(C+215+q*20,550,C+226+q*30,670)})}
    for(const k of[-1,1]){F(N,()=>x.arc(C-k*92,702,41,0,TAU));F('#efbe52',()=>x.arc(C-k*92,702,35,0,TAU));for(let i=-1;i<2;i++)S(N,4,()=>{x.moveTo(C-k*92-22,702+i*15);x.lineTo(C-k*92+20,702+i*15)})}
    /* ailes d'Isis et colonne de signes */
    for(const k of[-1,1])for(let i=0;i<11;i++){F(i%2?L:T,()=>{x.moveTo(C+k*30,905);x.quadraticCurveTo(C+k*(150+i*16),880+i*22,C+k*(330-i*14),850+i*36);x.quadraticCurveTo(C+k*(160+i*10),935+i*26,C+k*30,945)});S(O,4,()=>{x.moveTo(C+k*30,905);x.quadraticCurveTo(C+k*(150+i*16),880+i*22,C+k*(330-i*14),850+i*36)})}
    F(O,()=>x.arc(C,905,52,0,TAU));F(V,()=>x.arc(C,905,38,0,TAU));F('#f0dca8',()=>x.rect(C-58,1010,116,640));for(const k of[-1,1])S(L,10,()=>{x.moveTo(C+k*58,1010);x.lineTo(C+k*58,1650)});
    x.fillStyle=x.strokeStyle=col(N);[0x132F9,0x13080,0x131A3,0x13216,0x13153,0x131F3,0x132BD].forEach((q,i)=>signe(x,String.fromCodePoint(q),C,1058+i*88,70,.04));
    for(const y of[1150,1330,1510])for(const k of[-1,1]){F(O,()=>x.rect(k<0?0:C+63,y,C-63,42));x.fillStyle=x.strokeStyle=col(L);for(let i=0;i<5;i++)signe(x,String.fromCodePoint([0x13171,0x1309D,0x133CF,0x13254,0x1308B][i]),C+k*(92+i*46),y+21,32,.05)}
    F(L,()=>x.rect(0,1660,w,16));F(O,()=>x.rect(0,1676,w,130));for(let i=0;i<16;i++)F(i%2?T:V,()=>{x.moveTo(i*50,1800);x.lineTo(i*50+25,1700);x.lineTo(i*50+50,1800)})};
  const m=toile(w,h,x=>{f(x,false);bruit(x,w,h,[30,160],.06)}),n=toile(w,h,x=>f(x,true)),r=toile(w,h,x=>{x.drawImage(n,0,0);x.filter='blur(1.5px)';x.drawImage(n,0,0)});return peau={map:tex(m),normalMap:tex(relief(r,.03),false)}}
function cercueil(L,l,bombe,mat){const nt=130,ns=36,P=[],U=[],I=[];for(let i=0;i<=nt;i++){const t=serre(i/nt),w=large(t)*l/2,hh=(t<.21?.75+.25*Math.sin(t/.21*Math.PI):t>.88?.8+.4*Math.sin((t-.88)/.12*Math.PI):1)*Math.min(1,large(t)*2.4);for(let j=0;j<=ns;j++){const s=j/ns*2-1,x=s*w;P.push(x,bombe*hh*Math.pow(1-Math.pow(Math.abs(s),2.6),.6),(t-.5)*L);U.push(.5+x/l,1-t)}}
  for(let i=0;i<nt;i++)for(let j=0;j<ns;j++){const a=i*(ns+1)+j,b=a+ns+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const o=new THREE.Mesh(g,mat);o.castShadow=o.receiveShadow=true;return o}
const contour=(L,l)=>{const s=new THREE.Shape();for(let i=0;i<=110;i++){const t=serre(i/110);s[i?'lineTo':'moveTo'](large(t)*l/2,(.5-t)*L)}for(let i=110;i>=0;i--){const t=serre(i/110);s.lineTo(-large(t)*l/2,(.5-t)*L)}return s};
function sarcophage(L){const g=new THREE.Group(),l=L*.4,cuve=new THREE.ExtrudeGeometry(contour(L*1.07,l*1.16),{depth:.4,bevelEnabled:true,bevelSize:.04,bevelThickness:.05,bevelSegments:3}).rotateX(-Math.PI/2);ajoute(g,cuve,new THREE.MeshStandardMaterial({color:lin(0x4a3a34),roughness:.35,metalness:.1}));
  const file=ajoute(g,new THREE.ExtrudeGeometry(contour(L*1.03,l*1.08),{depth:.02,bevelEnabled:false}).rotateX(-Math.PI/2),orM,0,.45);
  /* le trésor, visible quand le couvercle a glissé */
  const fond=ajoute(g,new THREE.ShapeGeometry(contour(L*.98,l*.98)).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x1a0d04,emissive:lin(0xc06a10),emissiveIntensity:.7}),0,.475),pg=new THREE.CylinderGeometry(.13,.13,.03,20),pieces=new THREE.InstancedMesh(pg,orM,420),M=new THREE.Object3D();
  for(let i=0;i<420;i++){const t=rnd(.05,.95);M.position.set(rnd(-1,1)*large(t)*l*.42,.5+rnd(0,.14),(t-.5)*L);M.rotation.set(rnd(-.5,.5),0,rnd(-.5,.5));M.updateMatrix();pieces.setMatrixAt(i,M.matrix)}pieces.receiveShadow=true;g.add(pieces);
  for(let i=0;i<26;i++){const t=rnd(.08,.92);ajoute(g,new THREE.OctahedronGeometry(rnd(.09,.17)),JM([0xff2038,0x18e070,0x2a6cff,0xb040ff][i%4]),rnd(-1,1)*large(t)*l*.36,.68,(t-.5)*L)}
  const p=peauCercueil(),lid=cercueil(L,l,.62,new THREE.MeshStandardMaterial({...p,metalness:.55,roughness:.36,envMapIntensity:.95}));lid.position.y=.48;g.add(lid);const lum=[0,1,2].map(i=>{const s=lueur(0xffb030,L*.75,0);s.position.set(0,1,(i-1)*L*.26);g.add(s);return s});g.userData={lid,lum,l};return g}

/* ---------- les plateaux des salles ---------- */
const plateau=new THREE.Group();plateau.position.z=ZC;sc.add(plateau);let P=null;
function vide(){plateau.traverse(o=>{if(o.geometry&&!o.isSprite)o.geometry.dispose();const m=o.material;if(m&&![orM,bronzeM,lapisM,noirM,jaspeM,argentM].includes(m))for(const q of[].concat(m)){for(const k of['map','normalMap','emissiveMap'])if(q[k]&&q[k]!==rondT&&!(peau&&(q[k]===peau.map||q[k]===peau.normalMap)))q[k].dispose();q.dispose()}});plateau.clear();P=null}
const soleilGrave=(a,e,r)=>{creuse(a,e,x=>{x.lineWidth=.045;for(const q of[r,r*.93]){x.beginPath();x.arc(0,0,q,0,TAU);x.stroke()}for(let i=0;i<32;i++){const t=i*TAU/32;x.beginPath();x.moveTo(Math.cos(t)*r*.88,Math.sin(t)*r*.88);x.lineTo(Math.cos(t+.05)*r*.6,Math.sin(t+.05)*r*.6);x.lineTo(Math.cos(t+.1)*r*.88,Math.sin(t+.1)*r*.88);x.stroke()}},'#5a3516',.8)};
const FAB={
  accueil(){peintSol(0,(a,e)=>{});const s=sarcophage(5.7);plateau.add(s);s.position.z=.25;return{s,maj(E,T){s.userData.lid.position.y=.48}}},
  ordre(E){const n=E.S.length,rr=n>6?2.62:2.5,t=n>6?1.62:1.75;peintSol(0,(a,e)=>{a.translate(0,ZC);e.translate(0,ZC);soleilGrave(a,e,1.5);for(let i=0;i<n;i++){const q=i*TAU/n-Math.PI/2;for(const x of[a,e]){x.save();x.translate(Math.cos(q)*rr,Math.sin(q)*rr);x.fillStyle=x===a?'rgba(20,10,4,.75)':'#181818';x.fillRect(-t*.54,-t*.54,t*1.08,t*1.08);x.restore()}}});
    const g=geoDalle(t,.34),D=E.S.map((s,i)=>{const q=i*TAU/n-Math.PI/2,o=ajoute(plateau,g,matDalle(s.g),Math.cos(q)*rr,0,Math.sin(q)*rr);o.userData={h:0,e:0};return o});
    const c=ajoute(plateau,geoDalle(1.9,.3,true),matDalle(String.fromCodePoint(0x13080),{rond:true,ton:'#d8b06c',t:.6})),L=[...Array(n)].map((_,i)=>{const q=i*TAU/n-Math.PI/2,o=ajoute(plateau,new THREE.SphereGeometry(.12,20,14),new THREE.MeshStandardMaterial({color:lin(0x5a3a1c),metalness:.6,roughness:.3,emissive:lin(0xffb030),emissiveIntensity:0}),Math.cos(q)*1.17,.1,Math.sin(q)*1.17);const l=lueur(0xffb030,.8,0);l.position.copy(o.position);plateau.add(l);o.userData={l};return o});
    return{D,pos:i=>D[i].position,noms:()=>E.S.map((s,i)=>({x:D[i].position.x,z:D[i].position.z+t*.5+.1,n:s.n})),maj(E,T,dt){D.forEach((o,i)=>{const f=E.ordre.indexOf(i)<E.fait,u=o.userData;u.h+=((f?-.2:0)-u.h)*Math.min(1,dt*9);o.position.y=u.h;const but=f?1.5:E.aide===i?.9+.8*Math.sin(T*6):0;u.e+=(but-u.e)*Math.min(1,dt*7);allume(o.material,Math.max(0,u.e))});
        L.forEach((o,i)=>{const on=i<E.fait?1:0;o.material.emissiveIntensity=on*2.4;o.userData.l.material.opacity=on*(.55+.1*Math.sin(T*5+i))});allume(c.material,E.fait/n*1.2)}}},
  pieges(E){const N=E.N,co=5.5/N,X=k=>(k%N-(N-1)/2)*co,Z=k=>((k/N|0)-(N-1)/2)*co;
    peintSol(1,(a,e)=>{a.translate(0,ZC);e.translate(0,ZC);const c=2.82;a.fillStyle='#0c0705';a.fillRect(-c,-c,2*c,2*c);e.fillStyle='#101010';e.fillRect(-c,-c,2*c,2*c);
      for(let i=0;i<N*N;i++){const x=X(i),z=Z(i);for(let p=0;p<9;p++){const u=x+(p%3-1)*co*.26,v=z+((p/3|0)-1)*co*.26;a.fillStyle='#6a5a48';a.beginPath();a.moveTo(u,v-.14);a.lineTo(u+.07,v+.08);a.lineTo(u-.07,v+.08);a.fill();a.fillStyle='#b8a68c';a.beginPath();a.moveTo(u,v-.14);a.lineTo(u+.015,v+.08);a.lineTo(u-.07,v+.08);a.fill()}}});
    const M=[0,1,2,3].map(()=>matDalle('',{ton:['#b89468','#ab8658','#c29c70','#a37e54'][Math.random()*4|0],bord:true,px:256})),rm=matDalle('',{ton:'#a35a3a',px:256}),g=geoDalle(co*.955,.3);
    const D=[...Array(N*N)].map((_,i)=>{const o=ajoute(plateau,g,M[(i*7+(i/N|0))%4],X(i),0,Z(i));o.userData={c:0};return o});
    const bois=TOMBEAU.MURS.map((m,d)=>{const o=ajoute(plateau,geoDalle(.72,.22,true),matDalle(m.g,{px:320,rond:true,ton:['#f0b43c','#3fb0a8','#a9bfe6','#8fb850'][d],t:.66}),[0,3.16,0,-3.16][d],0,[-3.16,0,3.16,0][d]);return o});
    const s=scarabee();s.scale.setScalar(co*.72);plateau.add(s);const li=lueur(0xffe0a0,co*2.4,.8);li.position.set(X(E.arr),.5,Z(E.arr));plateau.add(li);const li2=lueur(0xffc050,co*1.6,.5);li2.position.copy(li.position);plateau.add(li2);const ha=lueur(0xffc050,co*1.9,.35);plateau.add(ha);D[E.dep].material=M[2];
    return{D,maj(E,T,dt){for(const k of E.trous){const o=D[k],u=o.userData;if(u.c<1){u.c=Math.min(1,u.c+dt*1.5);const q=doux(u.c);o.scale.setScalar(1-.55*q);o.rotation.y=q*.7;o.position.y=-.02*q;o.castShadow=false;if(u.c>=1)o.visible=false}}for(const k of E.vus)if(D[k].material!==rm)D[k].material=rm;
        const chute=E.chute!==undefined&&T-E.t<.95,vers=chute?E.chute:E.pos,k=doux(clamp((T-E.t)/.36,0,1)),x=mix(X(E.de),X(vers),k),z=mix(Z(E.de),Z(vers),k);if(!chute&&E.chute!==undefined){E.chute=undefined;E.de=E.pos}s.position.set(x,.3+.12*Math.sin(k*Math.PI),z);
        if(E.de!==vers&&k<1){const a=Math.atan2(X(vers)-X(E.de),Z(vers)-Z(E.de))+Math.PI;s.rotation.y=a}const c=chute?clamp((T-E.t-.36)/.5,0,1):0;s.scale.setScalar(co*.72*(1-.8*c));ha.position.set(x,.2,z);ha.material.opacity=.3+.08*Math.sin(T*4);li.material.opacity=.6+.2*Math.sin(T*2.6);li.material.rotation=T*.2}}},
  balance(E){peintSol(2,(a,e)=>{a.translate(0,ZC);e.translate(0,ZC);creuse(a,e,x=>{x.lineWidth=.05;x.beginPath();x.arc(0,-.35,2.75,-Math.PI*.8,-Math.PI*.2);x.stroke();for(let i=-6;i<=6;i++){const t=-Math.PI/2+i*.15,r=i%3?2.6:2.45;x.beginPath();x.moveTo(Math.cos(t)*2.75,-.35+Math.sin(t)*2.75);x.lineTo(Math.cos(t)*r,-.35+Math.sin(t)*r);x.stroke()}},'#4a2c14',.9);
      a.fillStyle='rgba(40,22,10,.35)';a.fillRect(-3.4,1.72,6.8,1.72);creuse(a,e,x=>{x.lineWidth=.03;x.strokeRect(-3.4,1.72,6.8,1.72)},'#4a2c14',.9)});
    const n=E.S.length,rg=n>8?2:1,parR=Math.ceil(n/rg),t=rg>1?.8:Math.min(1.05,6.6/parR*.94),py=-.35;
    const col=ajoute(plateau,new THREE.CylinderGeometry(.34,.42,.7,32),orM,0,.35,py);ajoute(plateau,new THREE.SphereGeometry(.24,28,18),lapisM,0,1.1,py);
    const fl=new THREE.Group();fl.position.set(0,1.02,py);plateau.add(fl);ajoute(fl,new THREE.CapsuleGeometry(.085,4.3,6,16).rotateZ(Math.PI/2),orM);for(let i=-4;i<=4;i++)if(i)ajoute(fl,new THREE.TorusGeometry(.1,.03,8,20).rotateY(Math.PI/2),lapisM,i*.45);
    const pan=[-1,1].map(k=>{const g=new THREE.Group();ajoute(g,new THREE.LatheGeometry([[0,0],[.9,.03],[1.12,.12],[1.18,.2],[1.14,.21],[1.05,.14],[0,.06]].map(p=>new THREE.Vector2(...p)),56),bronzeM);ajoute(g,new THREE.TorusGeometry(1.165,.04,10,70).rotateX(Math.PI/2),orM,0,.2);for(let i=0;i<4;i++){const a=i*TAU/4+Math.PI/4,c=new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a)*1.15,.2,Math.sin(a)*1.15),new THREE.Vector3(Math.cos(a)*.3,.75,Math.sin(a)*.3-.15),new THREE.Vector3(0,.95,-.3)]);ajoute(g,new THREE.TubeGeometry(c,14,.018,6),orM)}g.position.set(k*2.15,.4,py+.3);plateau.add(g);return g});
    /* le cœur */const cs=new THREE.Shape();cs.moveTo(0,-.5);cs.bezierCurveTo(-.75,-.02,-.55,.55,-.2,.5);cs.quadraticCurveTo(-.02,.48,0,.3);cs.quadraticCurveTo(.02,.48,.2,.5);cs.bezierCurveTo(.55,.55,.75,-.02,0,-.5);const co=ajoute(pan[0],new THREE.ExtrudeGeometry(cs,{depth:.16,bevelEnabled:true,bevelSize:.1,bevelThickness:.13,bevelSegments:8,curveSegments:20}).rotateX(-Math.PI/2),jaspeM,0,.22,-.02);co.scale.setScalar(.95);
    const ai=new THREE.Group();ai.position.set(0,1.2,py);plateau.add(ai);const ag=new THREE.Shape();ag.moveTo(-.07,0);ag.lineTo(0,2.42);ag.lineTo(.07,0);ajoute(ai,new THREE.ExtrudeGeometry(ag,{depth:.04,bevelEnabled:false}).rotateX(-Math.PI/2),orM);const lj=lueur(0x60ff90,1.6,0);lj.position.set(0,1.4,py-2.6);plateau.add(lj);
    const g=geoDalle(t,.18,true),A=E.S.map((s,i)=>{const o=ajoute(plateau,g,matDalle(s.g,{px:256,rond:true,ton:['#e0b45a','#58aca4','#d08a5a','#9db0c8'][i%4],t:.66}));const r=i/parR|0,c=i%parR,m=r<rg-1||n%parR===0?parR:n%parR;o.userData={x:(c-(m-1)/2)*(rg>1?1.08:6.7/parR),z:rg>1?2.16+r*.85:2.58};o.position.set(o.userData.x,0,o.userData.z);return o});let pen=0;
    return{A,t,coeur:()=>pan[0].position,maj(E,T,dt){const s=E.mis.reduce((q,i)=>q+E.w[i],0),d=clamp((s-E.cible)/7,-1,1);pen+=((s===E.cible?0:Math.sign(d)*Math.max(.3,Math.abs(d)))-pen)*Math.min(1,dt*3.2);const v=pen+Math.sin(T*1.7)*.012;ai.rotation.y=-v*.72;fl.rotation.z=-v*.13;pan[0].position.y=.42+v*.4;pan[1].position.y=.42-v*.4;for(const[i,p]of pan.entries()){const k=1+(i?-v:v)*.07;p.scale.set(k,1,k)}
        lj.material.opacity+=(((s===E.cible&&E.mis.length)?.9:0)-lj.material.opacity)*Math.min(1,dt*5);
        A.forEach((o,i)=>{const k=E.mis.indexOf(i);let x=o.userData.x,y=0,z=o.userData.z,e=1;if(k>=0){const et=k/7|0,q=k%7,a=q*TAU/6+et*.5,r=q?.72:0;e=Math.min(1,.7/t);x=2.15+Math.cos(a)*r;z=py+.3+Math.sin(a)*r;y=pan[1].position.y+.14+et*.2}const f=Math.min(1,dt*7),l=Math.hypot(x-o.position.x,z-o.position.z);o.position.x+=(x-o.position.x)*f;o.position.z+=(z-o.position.z)*f;o.position.y+=(y+Math.min(1.2,l*.5)-o.position.y)*Math.min(1,dt*10);o.scale.setScalar(mix(o.scale.x,e,f));allume(o.material,E.aide===i?.7+.6*Math.sin(T*6):0)})}}},
  miroirs(E){const N=E.N,co=5.1/N,X=x=>(x-(N-1)/2)*co,bx=x=>x<0?-3.02:x>=N?3.02:X(x);peintSol(3,(a,e)=>{a.translate(0,ZC);e.translate(0,ZC);const c=2.6;a.fillStyle='rgba(70,36,12,.32)';a.fillRect(-c,-c,2*c,2*c);creuse(a,e,x=>{x.lineWidth=.022;for(let i=0;i<=N;i++){const q=-c+i*2*c/N;x.beginPath();x.moveTo(q,-c);x.lineTo(q,c);x.moveTo(-c,q);x.lineTo(c,q);x.stroke()}},'#5a3516',.55)});
    const bg=geoDalle(co*.86,.14,true),mi=new Map();for(const[k,i]of E.mir){const x=X(k%N),z=X(k/N|0);ajoute(plateau,bg,matDalle('',{px:256,rond:true,ton:'#8a6a48'}),x,0,z);const g=new THREE.Group();g.position.set(x,.14,z);ajoute(g,new THREE.BoxGeometry(co*.9,.34,.13),orM,0,.17);ajoute(g,new THREE.BoxGeometry(co*.82,.3,.15),argentM,0,.22);for(const s of[-1,1])ajoute(g,new THREE.SphereGeometry(.1,18,12),lapisM,s*co*.45,.3);g.rotation.y=E.etat[i]?-Math.PI/4:Math.PI/4;plateau.add(g);mi.set(i,{g,x,z})}
    const J=E.J.map(j=>{const g=joyau(TOMBEAU.JOYAUX[j.c].c);g.position.set(bx(j.x),0,bx(j.y));plateau.add(g);return g});
    /* la source : un disque solaire */const sx=bx(E.ent[0]),sz=bx(E.ent[1]);ajoute(plateau,new THREE.CylinderGeometry(.34,.4,.3,32),orM,sx,.15,sz);ajoute(plateau,new THREE.SphereGeometry(.24,24,16),new THREE.MeshBasicMaterial({color:0xfff0b0,toneMapped:false}),sx,.32,sz);const so=lueur(0xffc040,2.4,.9);so.position.set(sx,.6,sz);plateau.add(so);
    const rt=tex(toile(8,64,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.35,'rgba(255,255,255,.25)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(.65,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h)}),false),rm=(c,o)=>new THREE.MeshBasicMaterial({map:rt,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false}),m1=rm(0xffa030,.8),m2=rm(0xfff4d0,1),pg=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    const seg=[...Array(26)].map(()=>{const a=new THREE.Mesh(pg,m1),b=new THREE.Mesh(pg,m2);a.renderOrder=b.renderOrder=18;plateau.add(a,b);return[a,b]}),fx=[...Array(26)].map(()=>{const s=lueur(0xffd890,.9,.7);plateau.add(s);return s});let cle='',L=0,Pt=[];
    return{mi,co,maj(E,T,dt){for(const[i,m]of mi){const b=E.etat[i]?-Math.PI/4:Math.PI/4;m.g.rotation.y+=(b-m.g.rotation.y)*Math.min(1,dt*12)}
        const c=E.etat.join('');if(c!==cle){const p=TOMBEAU.trace(N,E.ent,E.mir,E.etat).P.map(q=>[bx(q[0]),bx(q[1])]);/* le rayon repart du premier miroir changé */let g=0;for(let i=1;i<p.length&&Pt[i];i++){if(p[i][0]!==Pt[i][0]||p[i][1]!==Pt[i][1])break;g+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])}L=cle?Math.min(L,g):0;Pt=p;cle=c}
        L+=dt*16;let r=L;for(let i=0;i<26;i++){const[a,b]=seg[i],A=Pt[i],Z=Pt[i+1];if(!Z||r<=0){a.visible=b.visible=fx[i].visible=false;continue}const l=Math.hypot(Z[0]-A[0],Z[1]-A[1]),k=Math.min(1,r/l),x=mix(A[0],Z[0],k),z=mix(A[1],Z[1],k),v=1+.09*Math.sin(T*23+i);for(const[o,e]of[[a,.62*v],[b,.16]]){o.visible=true;o.position.set((A[0]+x)/2,.42,(A[1]+z)/2);o.scale.set(Math.max(.01,Math.hypot(x-A[0],z-A[1])),1,e);o.rotation.y=-Math.atan2(z-A[1],x-A[0])}fx[i].visible=true;fx[i].position.set(x,.6,z);fx[i].scale.setScalar((k<1?.7:1)*v);r-=l}
        J.forEach((g,i)=>{const j=E.J[i],u=g.userData,on=E.sur===i;u.o.visible=!j.mort;g.children[1].visible=g.children[2].visible=!j.mort;if(j.mort){u.h.material.opacity=0;if(!u.x){u.x=1;eclat(g.position.x,g.position.z+ZC,70,TOMBEAU.JOYAUX[j.c].c,1.5)}return}u.m.emissiveIntensity=on?2.4:E.aide&&j.vrai?.8+.7*Math.sin(T*6):.3;u.h.material.opacity=on?1:E.aide&&j.vrai?.6+.3*Math.sin(T*6):.32;u.h.scale.setScalar(on?2.8+.3*Math.sin(T*20):1.5)});so.scale.setScalar(2.3+.2*Math.sin(T*9))}}},
  sceaux(E){const n=E.total;peintSol(4,(a,e)=>{a.translate(0,ZC);e.translate(0,ZC);creuse(a,e,x=>{x.lineWidth=.06;x.beginPath();x.arc(0,0,3.38,0,TAU);x.stroke()},'#4a2c14',.9)});
    const pm=matDalle('',{ton:'#a8764a',px:512,bord:false,rond:true}),po=ajoute(plateau,geoDalle(6.5,.3,true),pm);ajoute(plateau,new THREE.TorusGeometry(3.16,.075,12,120).rotateX(Math.PI/2),orM,0,.3);ajoute(plateau,new THREE.TorusGeometry(1.72,.05,12,100).rotateX(Math.PI/2),orM,0,.3);
    const oeil=ajoute(plateau,geoDalle(3.2,.2,true),matDalle(String.fromCodePoint(0x13080),{px:768,rond:true,ton:'#c99a5c',t:.62}),0,.22);
    const t=Math.min(1.12,2*2.44*Math.sin(Math.PI/n)*.9),S=[...Array(n)].map((_,i)=>{const q=i*TAU/n-Math.PI/2,x=Math.cos(q)*2.44,z=Math.sin(q)*2.44;ajoute(plateau,new THREE.CylinderGeometry(t/2,t/2,.02,40),noirM,x,.31,z);ajoute(plateau,new THREE.TorusGeometry(t/2,.035,8,44).rotateX(Math.PI/2),bronzeM,x,.32,z);return{x,z,o:null,k:0}});let aide=null,ag='';const g=geoDalle(t*.94,.16,true);
    return{S,maj(E,T,dt){E.trouve.forEach((f,i)=>{const s=S[i];if(!s)return;if(!s.o){s.o=ajoute(plateau,g,matDalle(f.g,{px:256,rond:true,ton:'#efc060',t:.68}),s.x,2,s.z);s.o.material.metalness=.55;s.o.material.roughness=.35;s.o.material.envMapIntensity=1;s.v=0;eclat(s.x,s.z+ZC,45)}s.k=Math.min(1,s.k+dt*2.6);const q=1-s.k;s.o.position.y=.32+2.6*q*q;s.o.rotation.y=q*3;allume(s.o.material,.35+1.6*q+.12*Math.sin(T*2+i))});
        const ga=E.aide&&!E.trouve.some(f=>f.g===E.aide)?E.aide:'';if(ga!==ag){ag=ga;if(aide){plateau.remove(aide);aide=null}if(ga){aide=ajoute(plateau,geoDalle(2.7,.16,true),matDalle(ga,{px:512,rond:true,ton:'#58aca4',t:.68}),0,.45)}}if(aide)allume(aide.material,.8+.5*Math.sin(T*4));allume(oeil.material,E.trouve.length/n*1.1)}}},
  nom(E){const n=E.G.length,pas=Math.min(.92,6.1/n),lg=n*pas+.5;peintSol(5,(a,e)=>{a.translate(0,ZC);e.translate(0,ZC)});
    const z0=-2.72,cr=new THREE.Shape(),r=.58,l2=lg/2-r;cr.moveTo(-l2,-r);cr.lineTo(l2,-r);cr.absarc(l2,0,r,-Math.PI/2,Math.PI/2);cr.lineTo(-l2,r);cr.absarc(-l2,0,r,Math.PI/2,Math.PI*1.5);const c3=new THREE.CatmullRomCurve3(cr.getSpacedPoints(90).slice(0,-1).map(p=>new THREE.Vector3(p.x,.16,p.y+z0)),true);
    ajoute(plateau,new THREE.ExtrudeGeometry(cr,{depth:.12,bevelEnabled:false}).rotateX(-Math.PI/2),noirM,0,0,z0);ajoute(plateau,new THREE.TubeGeometry(c3,240,.075,10,true),orM);ajoute(plateau,new THREE.CapsuleGeometry(.075,1.15,6,12).rotateX(Math.PI/2),orM,lg/2+.1,.16,z0);
    const g=geoDalle(pas*.93,.2),D=E.G.map((s,i)=>{const o=ajoute(plateau,g,matDalle(s,{px:320,t:.72,ton:'#d9b47a',bord:false}),(i-(n-1)/2)*pas,.08,z0);o.userData={e:0};return o});const s=sarcophage(5.35);s.position.z=.95;plateau.add(s);const cu=lueur(0xffc050,pas*2,.5);plateau.add(cu);let ouv=0;
    return{D,s,pas,z0,maj(E,T,dt,fin){D.forEach((o,i)=>{const u=o.userData,b=i<E.fait?1.5:i===E.fait?.45+.35*Math.sin(T*5):0;u.e+=(b-u.e)*Math.min(1,dt*6);allume(o.material,u.e)});cu.visible=!E.souffle&&E.fait<n;if(cu.visible)cu.position.set(D[E.fait].position.x,.4,z0);
        ouv=fin?Math.min(1,ouv+dt/3.2):0;const q=doux(ouv),u=s.userData,tr=E.pret&&!fin?.02:0;u.lid.position.set(q*u.l*1.02+rnd(-tr,tr),.48+.35*Math.sin(q*Math.PI)*.6,rnd(-tr,tr));u.lid.rotation.y=-q*.14;u.lum.forEach((m,i)=>m.material.opacity=fin?q*(.42+.06*Math.sin(T*3+i)):E.pret?.22+.08*Math.sin(T*9):0);if(fin&&Math.random()<.5)eclat(rnd(-1,1),ZC+.95+rnd(-2.3,2.3),3,[0xffc850,0xfff0c0,0xff9030][Math.random()*3|0],1.4)}}}};

/* ---------- cadrage, animation ---------- */
let secousse=0,zoom=0,front=.3,cle='';
function taille(w,h){R.setSize(w,h,false);const a=w/h;W=LH*a;cam.aspect=a;cam.fov=2*Math.atan(LH/2/HC)*180/Math.PI;cam.updateProjectionMatrix();cam.position.set(0,HC,0);cam.lookAt(0,0,0);cam.updateMatrixWorld();
  sol.scale.set(W,1,LH);sable.scale.set(W+1,1,LH+1);sableM.uniforms.uD.value.set(W/2,5);const x=W/2-.62;[[-x,-2.95],[x,-2.95],[-x,3.75],[x,3.75]].forEach((p,i)=>{feux[i].g.position.x=p[0];feux[i].g.position.z=p[1]});
  decor.traverse(o=>{if(o.geometry)o.geometry.dispose()});decor.clear();if(W/2>5.9)for(const s of[-1,1])for(const z of[-1.1,1.9])colonne(s*Math.min(W/2-1.1,5.4+(W/2-5.4)*.45),z);sources=[...Array(6)].map((_,i)=>({x:(i%2?1:-1)*(W/2-.05),z:rnd(-3,4.6),a:rnd(0,9)}))}
const v=new THREE.Vector3(),ecr=(x,y,z)=>{v.set(x,y,z).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]};
function salle(k,E){vide();cle=k;P=FAB[k](E);return P}
/* s : montée du sable (0 à 1, plus de 1 = tout est enseveli) ; z : plongée de la caméra vers la salle suivante (0 à 1) */
function image(T,dt,{E,s,z=0,fin=false}){const but=s<=1?.3+s*1.15:1.45+(s-1)*7;front+=(but-front)*Math.min(1,dt*(s>1?3:1.5));sableM.uniforms.uF.value=front;
  let fl=0;feux.forEach((f,i)=>{const q=.82+.1*Math.sin(T*9+f.a)+.08*Math.sin(T*23.7+f.a*3);fl+=q/4;f.l.intensity=1.05*q;f.halo.material.opacity=.2*q;f.fl.forEach((o,k)=>{const h=(T*1.7+k/6+f.a)%1;o.position.set(Math.sin(k*2.4+T*3)*.17*(1-h),.42+h*.9,Math.cos(k*2.4+T*2.3)*.17*(1-h)-h*.16);o.scale.setScalar((.62-.42*h)*q+.1);o.material.opacity=.5*Math.sin(h*Math.PI)});sableM.uniforms.uP.value[i].set(f.g.position.x,1.6,f.g.position.z)});sableM.uniforms.uI.value=fl;
  for(const o of sources)for(let k=0;k<2;k++)if(Math.random()<.5+s*.5)grain(o.x,o.z+rnd(-.1,.1),-Math.sign(o.x)*rnd(.4,1.6),rnd(-.25,.25),rnd(0,.6),rnd(.4,.9));
  for(let i=0;i<NG;i++){const g=gv[i];if(g.v<=0)continue;g.v-=dt;g.vy-=6*dt;gp[i*3]+=g.vx*dt;gp[i*3+1]=Math.max(.5,gp[i*3+1]+g.vy*dt);gp[i*3+2]+=g.vz*dt;if(gp[i*3+1]<=.5){g.vx*=.9;g.vz*=.9}if(g.v<=0)gp[i*3+1]=-9}gG.attributes.position.needsUpdate=true;
  for(let i=0;i<NE;i++){const g=ev[i];if(g.v<=0)continue;g.v-=dt;ep[i*3]+=g.vx*dt;ep[i*3+2]+=g.vz*dt;g.vx*=1-1.6*dt;g.vz*=1-1.6*dt;tc.set(g.c).multiplyScalar(clamp(g.v*1.6,0,1));ec[i*3]=tc.r;ec[i*3+1]=tc.g;ec[i*3+2]=tc.b;if(g.v<=0)ep[i*3+1]=-9}eG.attributes.position.needsUpdate=eG.attributes.color.needsUpdate=true;
  if(P)P.maj(E,T,dt,fin);secousse=Math.max(0,secousse-dt*1.8);const q=secousse*secousse*.12;cam.position.set(rnd(-q,q),HC-z*13.5,rnd(-q,q)+z*ZC);cam.updateMatrixWorld();R.render(sc,cam)}
return{R,ZC,B,ecr,taille,salle,image,jaillit,eclat,signe,tremble:k=>{secousse=Math.max(secousse,k)},get W(){return W},get P(){return P},get cle(){return cle}}})();
