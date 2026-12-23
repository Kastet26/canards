/* La bataille de châteaux : l'image. Le paysage est calculé d'avance avec Blender (outils/paysage.py) ; par-dessus, en temps réel
   et avec exactement le même cadrage, les châteaux, les catapultes, les projectiles, la poussière, l'eau et le feu (three.js r147). */
const SCENE=(()=>{
const {TAU,PI,clamp,lisse,EQUIPES}=CH,V3=THREE.Vector3,rn=a=>(Math.random()*2-1)*a,mix=(a,b,k)=>a+(b-a)*k;
/* cadrage commun avec paysage.py : 84 x 57 unités à la distance du centre */
const PW=84,PH=57,CAM=new V3(0,27,108),VIS=new V3(0,11.8,0),DIST=CAM.distanceTo(VIS);
let R,fond,oFond,sc,cam,soleil,ciel,W=1,Hh=1,man=0,T=0,ventAff=0,dossier='img/',secousse=0,qual=1;
const LV=69,YV=-1.7,vue={x:0,y:0,w:76},but={x:0,y:0,w:76,v:3};let vBase=76;
const LUM=[
  {dir:[-.46,.70,.55],c:'#fff0d6',i:1.42,ciel:'#c4dcf7',terre:'#8b8a58',h:.46,ombre:.5,env:.5,pierre:'#fbf3e2',haut:'#2c66b0',expo:1.02,air:'#d9e4ea',poussiere:'#cdbfa3'},
  {dir:[-.80,.36,.48],c:'#ffcb92',i:1.55,ciel:'#cdb9bd',terre:'#8d7446',h:.44,ombre:.46,env:.5,pierre:'#f6e6cd',haut:'#56698f',expo:1.02,air:'#e6c8a4',poussiere:'#cbb08a'},
  {dir:[.52,.62,.58],c:'#a6c4ff',i:.62,ciel:'#5b7cb4',terre:'#56688c',h:.42,ombre:.5,env:.3,pierre:'#cfd8e8',haut:'#070d1d',expo:1.05,air:'#31456b',poussiere:'#8d9bb5'}];

/* ---------- textures ---------- */
const TL=new THREE.TextureLoader(),tex=(n,srgb,rep)=>{const t=TL.load(dossier+n);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4}return t};
let TX={};
const toile=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tcanv=(c,rep)=>{const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
/* les rangs d'ardoises d'un toit pointu */
function texArdoise(){return tcanv(toile(1024,512,(x,w,h)=>{const nr=11,nc=26,rh=h/nr,cw=w/nc;x.fillStyle='#777';x.fillRect(0,0,w,h);for(let j=nr-1;j>=0;j--)for(let i=-1;i<=nc;i++){const X=(i+(j%2)*.5)*cw,Y=j*rh,v=150+Math.random()*70|0;x.save();x.beginPath();x.moveTo(X+1,Y-2);x.lineTo(X+cw-1,Y-2);x.lineTo(X+cw-1,Y+rh*.72);x.quadraticCurveTo(X+cw/2,Y+rh*1.22,X+1,Y+rh*.72);x.closePath();x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=5;x.shadowOffsetY=4;const g=x.createLinearGradient(0,Y,0,Y+rh);g.addColorStop(0,`rgb(${v*.62|0},${v*.62|0},${v*.64|0})`);g.addColorStop(1,`rgb(${v},${v},${v+4})`);x.fillStyle=g;x.fill();x.restore()}}),true)}
/* emblème d'un camp : tracé dans un carré de 512 */
function dessineIcone(x,nom,cx,cy,t,col){x.save();x.translate(cx-t/2,cy-t/2);x.scale(t/512,t/512);x.fillStyle=col;x.fill(new Path2D(ICONES[nom]));x.restore()}
const BLASON=['lion','loup'];
function texBanniere(eq){const E=EQUIPES[eq];return tcanv(toile(256,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,E.fonce);g.addColorStop(.18,E.c);g.addColorStop(.5,E.c);g.addColorStop(.86,E.c);g.addColorStop(1,E.fonce);x.beginPath();x.moveTo(0,0);x.lineTo(w,0);x.lineTo(w,h*.84);x.lineTo(w/2,h);x.lineTo(0,h*.84);x.closePath();x.fillStyle=g;x.fill();x.strokeStyle='#e9c46a';x.lineWidth=13;x.stroke();dessineIcone(x,BLASON[eq],w/2,h*.4,205,'#f3d183');
  for(let i=0;i<5000;i++){x.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},0,.03)`;x.fillRect(Math.random()*w,Math.random()*h,3,1)}}))}
function texFanion(eq){const E=EQUIPES[eq];return tcanv(toile(256,128,(x,w,h)=>{x.beginPath();x.moveTo(0,0);x.lineTo(w,h*.5);x.lineTo(0,h);x.closePath();x.fillStyle=E.c;x.fill();x.beginPath();x.moveTo(0,h*.36);x.lineTo(w*.7,h*.5);x.lineTo(0,h*.64);x.closePath();x.fillStyle='#f0cd78';x.fill()}))}

/* ---------- matières : texture posée selon les trois axes, sans déplier les formes ----------
   aL : position dans la matière ; aNl : normale dans la matière ; aO : creux sombre près des arêtes ; par pierre : aDec décalage, aFente fissures */
const uni={uT:{value:0},uNeige:{value:0}};
function matiere(nomTex,o={}){const m=new THREE.MeshStandardMaterial({color:o.c||'#fff',roughness:o.r??1,metalness:o.m||0,envMapIntensity:o.env??1}),inst=o.inst!==false;
  m.onBeforeCompile=s=>{s.uniforms.tA={value:TX[nomTex]};s.uniforms.tR={value:TX[nomTex+'_r']};s.uniforms.uE={value:o.e||.28};s.uniforms.uB={value:o.b??.09};s.uniforms.uNeige=o.neige===false?{value:0}:uni.uNeige;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aL;attribute vec3 aNl;attribute float aO;'+(inst?'attribute vec3 aDec;attribute float aFente;':'')+'varying vec3 vL;varying vec3 vNl;varying float vO;varying float vF;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvL=aL'+(inst?'+aDec':'')+';vNl=aNl;vO=aO;vF='+(inst?'aFente':'0.')+';');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D tA,tR;uniform float uE,uB,uNeige;varying vec3 vL;varying vec3 vNl;varying float vO;varying float vF;vec3 gR;
vec3 pert(vec3 sp,vec3 n,vec2 d){vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);vec3 g=sign(det)*(d.x*r1+d.y*r2);return normalize(abs(det)*n-g);}`)
     .replace('#include <map_fragment>',`vec3 w3=pow(abs(normalize(vNl)),vec3(6.));w3/=w3.x+w3.y+w3.z;vec2 uX=vL.zy*uE,uY=vL.xz*uE,uZ=vL.xy*uE;
vec3 ta=texture2D(tA,uX).rgb*w3.x+texture2D(tA,uY).rgb*w3.y+texture2D(tA,uZ).rgb*w3.z;gR=texture2D(tR,uX).rgb*w3.x+texture2D(tR,uY).rgb*w3.y+texture2D(tR,uZ).rgb*w3.z;
float fis=smoothstep(1.-vF*1.05,1.12-vF*.95,gR.g*step(.02,vF)*1.15);float ng=uNeige*smoothstep(.5,.8,vNl.y+(gR.r-.5)*.5)*step(.5,vO+.3);
diffuseColor.rgb*=ta*mix(.42,1.,vO)*(1.-.8*fis);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.9,1.),ng);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(clamp(roughness*(gR.b+.12),.05,1.),.7,ng);')
     .replace('#include <normal_fragment_maps>','{float hh=(gR.r-fis*.5)*uB*(1.-.7*ng);normal=pert(-vViewPosition,normal,vec2(dFdx(hh),dFdy(hh)));}')};
  m.customProgramCacheKey=()=>'mat'+(inst?1:0);return m}
let MAT={};

/* ---------- formes ---------- */
/* boîte aux arêtes adoucies ; (l,h,e) en unités, pas = longueur d'une facette */
function boite(l,h,e,r=.075,o={}){r=Math.min(r,l*.3,h*.3,e*.3);const axe=(t,n)=>{const a=[-t/2,-t/2+r];for(let i=1;i<n;i++)a.push(-t/2+r+(t-2*r)*i/n);a.push(t/2-r,t/2);return a};
  const nx=o.nx||1,ny=o.ny||1,nz=o.nz||1,X=axe(l,nx),Y=axe(h,ny),Z=axe(e,nz),P=[],N=[],O=[],I=[];
  const pt=(x,y,z)=>{const ix=clamp(x,-l/2+r,l/2-r),iy=clamp(y,-h/2+r,h/2-r),iz=clamp(z,-e/2+r,e/2-r);let dx=x-ix,dy=y-iy,dz=z-iz;const m=Math.hypot(dx,dy,dz)||1,k=(Math.abs(dx)>1e-6)+(Math.abs(dy)>1e-6)+(Math.abs(dz)>1e-6);dx/=m;dy/=m;dz/=m;P.push(ix+dx*r,iy+dy*r,iz+dz*r);N.push(dx,dy,dz);O.push(k>1?0:.86);return P.length/3-1};
  const face=(A,B,f,inv)=>{const g=A.map((a,i)=>B.map((b,j)=>{const k=pt(...f(a,b));if(O[k]>.5&&i>1&&i<A.length-2&&j>1&&j<B.length-2)O[k]=1;return k}));for(let i=0;i<A.length-1;i++)for(let j=0;j<B.length-1;j++){const a=g[i][j],b=g[i+1][j],c=g[i+1][j+1],d=g[i][j+1];inv?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d)}};
  face(X,Y,(a,b)=>[a,b,e/2]);face(X,Y,(a,b)=>[a,b,-e/2],true);face(Z,Y,(a,b)=>[l/2,b,a],true);face(Z,Y,(a,b)=>[-l/2,b,a]);face(X,Z,(a,b)=>[a,h/2,b],true);face(X,Z,(a,b)=>[a,-h/2,b]);
  return{P,N,O,I}}
function geo(d,o={}){const g=new THREE.BufferGeometry(),f=a=>new THREE.Float32BufferAttribute(a,3);g.setAttribute('position',f(d.P));g.setAttribute('normal',f(d.N));g.setAttribute('aL',f(d.L||d.P));g.setAttribute('aNl',f(d.Nl||d.N));g.setAttribute('aO',new THREE.Float32BufferAttribute(d.O,1));if(d.U)g.setAttribute('uv',new THREE.Float32BufferAttribute(d.U,2));g.setIndex(d.I);return g}
/* taille à la main : de très légères bosses, les mêmes pour deux points confondus */
function cabosse(d,k){for(let i=0;i<d.P.length;i+=3){const[x,y,z]=[d.P[i],d.P[i+1],d.P[i+2]],b=k*(Math.sin(x*3.1+y*5.3+1.7)*Math.cos(z*4.1-y*2.2)+.6*Math.sin(x*7.3-z*5.9+y*3.7));d.P[i]+=d.N[i]*b;d.P[i+1]+=d.N[i+1]*b*.3;d.P[i+2]+=d.N[i+2]*b}return d}
function quartier(p){const Rm=(p.R+p.Ri)/2,arc=p.A*Rm,n=Math.max(2,Math.ceil(p.A/.22)),d=boite(arc,p.h,p.R-p.Ri,.07,{nx:n});
  for(let i=0;i<d.P.length;i+=3){const a=-d.P[i]/Rm,r=Rm+d.P[i+2],c=Math.cos(a),s=Math.sin(a),nu=d.N[i],nw=d.N[i+2];d.P[i]=r*c;d.P[i+2]=r*s;d.N[i]=nw*c+nu*s;d.N[i+2]=nw*s-nu*c}
  return cabosse(d,.022)}
function fusionne(L){const o={P:[],N:[],L:[],Nl:[],O:[],I:[],U:null};for(const d of L){const b=o.P.length/3;o.P.push(...d.P);o.N.push(...d.N);o.L.push(...(d.L||d.P));o.Nl.push(...(d.Nl||d.N));o.O.push(...d.O);for(const i of d.I)o.I.push(i+b)}return o}
function bouge(d,M){d.L=d.L||[...d.P];d.Nl=d.Nl||[...d.N];const v=new V3(),n=new THREE.Matrix3().getNormalMatrix(M);for(let i=0;i<d.P.length;i+=3){v.set(d.P[i],d.P[i+1],d.P[i+2]).applyMatrix4(M).toArray(d.P,i);v.set(d.N[i],d.N[i+1],d.N[i+2]).applyMatrix3(n).normalize().toArray(d.N,i)}return d}
const M4=()=>new THREE.Matrix4();
/* une poutre d'un point à un autre, fil du bois dans sa longueur */
function poutre(a,b,l=.26,h=.26,r=.035){const A=new V3(...a),B=new V3(...b),D=B.clone().sub(A),n=D.length(),d=boite(n,h,l,r,{nx:Math.max(1,Math.round(n/1.2))});const dec=Math.random()*20;d.L=d.P.map((v,i)=>i%3===0?v+dec:v+dec*.37);
  const q=new THREE.Quaternion().setFromUnitVectors(new V3(1,0,0),D.normalize());return bouge(d,M4().compose(A.add(B).multiplyScalar(.5),q,new V3(1,1,1)))}
/* solide de révolution autour de y : profil [rayon, hauteur] de bas en haut */
function tourne(pr,n=20,ech=1){const P=[],N=[],O=[],I=[],U=[],m=pr.length;for(let i=0;i<=n;i++){const a=i/n*TAU,c=Math.cos(a),s=Math.sin(a);for(let j=0;j<m;j++){const[r,y]=pr[j],p=pr[Math.max(0,j-1)],q=pr[Math.min(m-1,j+1)];let nr=q[1]-p[1],ny=-(q[0]-p[0]);const l=Math.hypot(nr,ny)||1;nr/=l;ny/=l;P.push(r*c,y,r*s);N.push(nr*c,ny,nr*s);O.push(1);U.push(i/n,j/(m-1))}}
  for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+m;I.push(a,a+1,b,b,a+1,b+1)}return{P,N,O,I,U}}
const cylZ=(cx,cy,cz,r,l,n=16)=>bouge(tourne([[0,-l/2],[r*.92,-l/2],[r,-l/2+.04],[r,l/2-.04],[r*.92,l/2],[0,l/2]],n),M4().compose(new V3(cx,cy,cz),new THREE.Quaternion().setFromAxisAngle(new V3(1,0,0),PI/2),new V3(1,1,1)));

/* ---------- la catapulte (vers +x) ---------- */
const PIVOT=[-.25,1.12],BRAS=3.75,ARME=166*PI/180,TIRE=80*PI/180;
function roue(x,z){const y=.72,L=[];for(let i=0;i<10;i++){const a=i/10*TAU,b=(i+1)/10*TAU;L.push(poutre([x+Math.cos(a)*.62,y+Math.sin(a)*.62,z],[x+Math.cos(b)*.62,y+Math.sin(b)*.62,z],.2,.17,.02))}for(let i=0;i<4;i++){const a=i/4*PI+.3;L.push(poutre([x-Math.cos(a)*.58,y-Math.sin(a)*.58,z],[x+Math.cos(a)*.58,y+Math.sin(a)*.58,z],.1,.12,.02))}return L}
function formesCatapulte(){const b=[],f=[],k=[];
  for(const z of[1.02,-1.02]){b.push(poutre([-2.45,.86,z],[2.3,.86,z],.28,.36));b.push(poutre([.42,1.0,z],[.42,3.2,z],.28,.3));b.push(poutre([1.95,1.0,z],[.5,2.75,z],.2,.22));b.push(poutre([-1.35,1.0,z],[.34,2.35,z],.18,.2));b.push(...roue(-1.65,z*1.26),...roue(1.55,z*1.26));f.push(cylZ(-1.65,.72,z*1.4,.13,.16),cylZ(1.55,.72,z*1.4,.13,.16),cylZ(PIVOT[0],PIVOT[1],z*1.17,.27,.12));
    for(const x of[-1.0,1.0])f.push(bouge(boite(.12,.42,.34,.02),M4().makeTranslation(x,.86,z)))}
  b.push(poutre([2.1,.86,-1.1],[2.1,.86,1.1],.26,.3),poutre([-2.3,.86,-1.1],[-2.3,.86,1.1],.26,.3),poutre([.42,3.24,-1.3],[.42,3.24,1.3],.36,.34));
  b.push(cylZ(-1.65,.72,0,.09,2.7),cylZ(1.55,.72,0,.09,2.7),cylZ(-1.95,1.22,0,.17,2.3));for(const s of[1,-1])for(let i=0;i<3;i++){const a=i/3*PI+.4;b.push(poutre([-1.95-Math.cos(a)*.6,1.22-Math.sin(a)*.6,s*1.24],[-1.95+Math.cos(a)*.6,1.22+Math.sin(a)*.6,s*1.24],.08,.09,.015))}
  k.push(cylZ(PIVOT[0],PIVOT[1],0,.24,2.1,14),cylZ(-1.95,1.22,0,.23,.7,14),cylZ(.27,3.24,0,.27,1.0,14));
  /* le bras, dessiné couché vers +x depuis son pivot */
  const br=[poutre([-.35,0,0],[BRAS-.35,0,0],.24,.28)],bf=[];for(const x of[.9,1.8,2.7])bf.push(bouge(boite(.11,.33,.29,.02),M4().makeTranslation(x,0,0)));
  const bol=bouge(tourne([[0,-.42],[.3,-.36],[.56,-.16],[.7,.12],[.72,.2],[.62,.2],[.5,-.04],[.28,-.22],[0,-.27]],18),M4().makeTranslation(BRAS,.34,0));br.push(bol);
  return{b:fusionne(b),f:fusionne(f),k:fusionne(k),br:fusionne(br),bf:fusionne(bf)}}

/* ---------- munitions ---------- */
const FMUN={
  boulet:()=>[['pierre',cabosse(tourne([...Array(11)].map((_,i)=>{const a=-PI/2+i/10*PI;return[Math.max(0,Math.cos(a)*.62),Math.sin(a)*.62]}),18),.03)]],
  grappe:()=>[['pierre',cabosse(tourne([...Array(8)].map((_,i)=>{const a=-PI/2+i/7*PI;return[Math.max(0,Math.cos(a)*.38),Math.sin(a)*.33]}),10),.05)]],
  baril:()=>{const f=y=>.44+.12*(1-y*y/.36),pr=[[0,-.6],[.4,-.6]];for(let i=0;i<=8;i++){const y=-.6+1.2*i/8;pr.push([f(y),y])}pr.push([.4,.6],[0,.6]);return[['bois',tourne(pr,18)],['fer',fusionne([-.38,.38,-.12,.12].map(y=>tourne([[f(y)+.005,y-.05],[f(y)+.025,y-.045],[f(y)+.025,y+.045],[f(y)+.005,y+.05]],18)))],['meche',bouge(tourne([[.03,0],[.03,.3]],6),M4().makeTranslation(.12,.6,0))]]},
  meule:()=>{const M=new THREE.Matrix4().makeRotationX(PI/2);return[['croute',bouge(tourne([[0,-.36],[.86,-.36],[.95,-.3],[.98,0],[.95,.3],[.86,.36],[0,.36]],26),M)],['cire',fusionne([.366,-.366].map(y=>bouge(tourne(y>0?[[.5,y],[.5,y+.012],[0,y+.012]]:[[0,y-.012],[.5,y-.012],[.5,y]],22),M)))]]},
  ruche:()=>{const pr=[[0,-.55]];for(let i=0;i<7;i++){const t=i/7,r=.62*Math.sqrt(1-Math.pow(t,2.2));pr.push([r*.93,-.55+t*1.15],[r,-.55+(t+.05)*1.15],[r*.99,-.55+(t+.1)*1.15])}pr.push([0,.66]);return[['paille',tourne(pr,20)],['noir',bouge(boite(.3,.22,.1,.04),M4().makeTranslation(0,-.38,.58))]]}};
let GMUN={};

/* ---------- mise en route ---------- */
async function init(canvas,o={}){THREE.ColorManagement.legacyMode=false;if(o.dossier)dossier=o.dossier;
  R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.autoClear=false;
  TX={pierre:tex('pierre.jpg',1,1),pierre_r:tex('pierre_r.jpg',0,1),bois:tex('bois.jpg',1,1),bois_r:tex('bois_r.jpg',0,1),fumee:tex('fumee.webp',0)};TX.toit=texArdoise();TX.ban=[texBanniere(0),texBanniere(1)];TX.fan=[texFanion(0),texFanion(1)];
  sc=new THREE.Scene();cam=new THREE.PerspectiveCamera(2*Math.atan(PH/2/DIST)*180/PI,PW/PH,20,400);cam.position.copy(CAM);cam.lookAt(VIS);cam.updateMatrixWorld();
  soleil=new THREE.DirectionalLight('#fff',2);soleil.castShadow=true;soleil.shadow.mapSize.set(2048,2048);const S=soleil.shadow.camera;S.left=-46;S.right=46;S.top=30;S.bottom=-24;S.near=10;S.far=190;soleil.shadow.bias=-.0006;soleil.shadow.normalBias=.06;sc.add(soleil,soleil.target);ciel=new THREE.HemisphereLight('#fff','#888',.7);sc.add(ciel);
  MAT={pierre:matiere('pierre'),dalle:matiere('pierre',{c:'#d9d2c4',e:.4}),bois:matiere('bois',{e:.42,b:.07}),fer:new THREE.MeshStandardMaterial({color:'#5b5f66',metalness:.75,roughness:.48}),corde:matiere('bois',{c:'#ffe9bd',e:1.6,b:.05,neige:false}),or:new THREE.MeshStandardMaterial({color:'#ffc83d',metalness:1,roughness:.2,envMapIntensity:1.6}),velours:new THREE.MeshStandardMaterial({color:'#8e1020',roughness:.95}),
    pierreM:matiere('pierre',{c:'#b9b2a6',inst:false,neige:false,e:.5}),boisM:matiere('bois',{inst:false,neige:false,e:.7}),croute:matiere('pierre',{c:'#f7b43a',inst:false,neige:false,e:.6,b:.05,r:.7}),cire:new THREE.MeshStandardMaterial({color:'#c22a1c',roughness:.4}),paille:matiere('bois',{c:'#ffd27a',inst:false,neige:false,e:1.4,b:.05}),noir:new THREE.MeshStandardMaterial({color:'#120c06',roughness:1}),meche:new THREE.MeshStandardMaterial({color:'#d8c79a',roughness:1})};
  /* chaque camp a ses toits */
  MAT.toit=EQUIPES.map((e,i)=>new THREE.MeshStandardMaterial({map:TX.toit,color:i?'#6f93c8':'#c8695a',roughness:.62,bumpMap:TX.toit,bumpScale:.05}));
  for(const k in FMUN)GMUN[k]=FMUN[k]().map(([m,d])=>[m,geo(d)]);
  decor();terrainOmbre();catapultes();particules();gravats();eau();return SCENE}
const matMun=m=>({pierre:MAT.pierreM,bois:MAT.boisM,fer:MAT.fer,croute:MAT.croute,cire:MAT.cire,paille:MAT.paille,noir:MAT.noir,meche:MAT.meche})[m];

/* le fond : le ciel qui dérive, puis le paysage calculé d'avance */
let qCiel,qHaut,qPays,tCiel=[],tPays=[];
function decor(){fond=new THREE.Scene();oFond=new THREE.OrthographicCamera(-1,1,1,-1,-10,10);const q=(w,h,x,y,m,o)=>{const g=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);g.position.set(x,y,0);g.renderOrder=o;fond.add(g);return g},b=o=>new THREE.MeshBasicMaterial(Object.assign({toneMapped:false,depthTest:false,depthWrite:false},o));
  qHaut=q(PW*2,120,0,30+60,b({color:'#2c66b0'}),0);qCiel=q(PW*2,30,0,15.02,b({}),1);qPays=q(PW,PH,0,0,b({transparent:true}),2);
  /* sous le paysage (images très hautes) : la même herbe, dans l'ombre */
  q(PW*2,60,0,-PH/2-29.9,b({color:'#10160a'}),0)}
const NOMS=['midi','vent','neige'];
function charge(k){if(tCiel[k])return;const a=TL.load(dossier+'ciel-'+NOMS[k]+'.jpg');a.encoding=THREE.sRGBEncoding;a.wrapS=THREE.RepeatWrapping;a.repeat.x=2;tCiel[k]=a;const p=TL.load(dossier+'paysage-'+NOMS[k]+'.webp');p.encoding=THREE.sRGBEncoding;p.anisotropy=4;p.generateMipmaps=true;tPays[k]=p}
/* le relief invisible : il cache ce qui passe derrière lui et reçoit les ombres */
function terrainOmbre(){const nx=150,nz=76,x0=-60,x1=60,z0=-24,z1=34,g=new THREE.PlaneGeometry(1,1,nx,nz),p=g.attributes.position;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;p.setXYZ(j*(nx+1)+i,x,Math.max(CH.RIVIERE,CH.relief(x,z)),z)}g.computeVertexNormals();
  const cache=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false}));cache.position.y=-.12;cache.renderOrder=-2;sc.add(cache);const mo=new THREE.ShadowMaterial({opacity:.45,color:'#0c1420'});
  /* l'eau ne garde presque pas les ombres : elles s'effacent en descendant vers la rivière */
  mo.onBeforeCompile=s=>{s.vertexShader='varying float vYm;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n\tvYm=(modelMatrix*vec4(position,1.)).y;');s.fragmentShader='varying float vYm;\n'+s.fragmentShader.replace('( 1.0 - getShadowMask() )','( 1.0 - getShadowMask() ) * smoothstep('+(CH.RIVIERE+.2).toFixed(2)+','+(CH.RIVIERE+2.2).toFixed(2)+',vYm)')};
  om=new THREE.Mesh(g,mo);om.receiveShadow=true;om.renderOrder=-1;sc.add(om)}
let om,mEau;
/* des reflets qui courent sur la rivière */
function eau(){mEau=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:uni.uT,uC:{value:new THREE.Color('#dff0ff')},uF:{value:.5}},vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uT,uF;uniform vec3 uC;varying vec3 vP;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vec2(vP.x*2.6,vP.z*.55+uT*.7);float a=n(p*1.9+vec2(uT*.3,0.))*n(p*4.7-vec2(uT*.4,uT*.35))*(.55+.9*n(p*.35));a=smoothstep(.40,.70,a);gl_FragColor=vec4(uC,a*uF*(1.-smoothstep(4.6,7.5,abs(vP.x))));}`});
  const g=new THREE.PlaneGeometry(20,56,1,1);g.rotateX(-PI/2);g.translate(0,0,6);const m=new THREE.Mesh(g,mEau);m.position.y=CH.RIVIERE+.02;m.renderOrder=1;sc.add(m)}

/* ---------- les châteaux ---------- */
let gr=null,lots=new Map(),drapeaux=[],bannieres=[],fentes=null,torches=[];const O3=new THREE.Object3D(),MM=M4(),QQ=new THREE.Quaternion(),VV=new V3(),UN=new V3(1,1,1),NUL=M4().makeScale(0,0,0);
const cle=p=>p.f+'|'+p.m+'|'+[p.l,p.h,p.e,p.R,p.Ri,p.A].map(v=>v===undefined?'':v.toFixed(2)).join(',')+(p.f==='c'?p.eq:'');
function forme(p){if(p.f==='q')return geo(quartier(p));
  if(p.f==='c'){const pr=[[0,-p.h/2-.01],[p.R*.98,-p.h/2]];for(let i=0;i<=8;i++){const t=i/8;pr.push([p.R*(Math.pow(1-t,1.12)*.93+.07*Math.pow(1-t,6)),-p.h/2+.12+t*(p.h-.12)])}const d=tourne(pr,34);d.U=d.U.map((v,i)=>i%2?1-(v-.2)/.8:v);return geo(d)}
  if(p.f==='t'){return GMUN.baril[0][1]}
  if(p.f==='o')return geo(couronneForme());
  const n=v=>Math.max(1,Math.round(v/.9));return geo(cabosse(boite(p.l,p.h,p.e,p.m==='bois'?.04:.085,{nx:n(p.l),ny:1,nz:n(p.e)}),p.m==='bois'?.012:.03))}
/* la couronne : un cercle d'or, huit pointes à boule */
function couronneForme(){const L=[tourne([[.78,-.7],[.98,-.7],[1.0,-.62],[.93,-.55],[.93,-.2],[1.0,-.13],[.98,-.05],[.86,-.05],[.8,-.12],[.8,-.62],[.78,-.7]],40)];for(let i=0;i<8;i++){const a=i/8*TAU,c=Math.cos(a),s=Math.sin(a),h=i%2?.42:.72;const d=boite(.4,h,.09,.03);for(let k=0;k<d.P.length;k+=3){const t=(d.P[k+1]+h/2)/h;d.P[k]*=1-t*.86}const M=M4().makeRotationY(-a+PI/2);M.setPosition(c*.9,-.08+h/2,s*.9);L.push(bouge(d,M));L.push(bouge(tourne([...Array(7)].map((_,j)=>{const b=-PI/2+j/6*PI;return[Math.max(0,Math.cos(b)*.11),Math.sin(b)*.11]}),10),M4().makeTranslation(c*.9,h,s*.9)))}return fusionne(L)}
function vide(){if(gr){sc.remove(gr);gr.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.garde)o.geometry.dispose()})}lots=new Map();drapeaux=[];bannieres=[];torches=[];gr=new THREE.Group();sc.add(gr)}
function monte(B,k){vide();man=k;const L=LUM[k];
  const parCle=new Map();for(const b of B){const c=cle(b.p)+(b.p.f==='c'?'|'+b.eq:'');if(!parCle.has(c))parCle.set(c,[]);parCle.get(c).push(b)}
  const teinte=new THREE.Color();
  for(const[c,L2]of parCle){const p=L2[0].p,g=forme(p).clone(),n=L2.length,m=p.f==='c'?MAT.toit[L2[0].eq]:MAT[p.m==='baril'?'bois':p.m]||MAT.pierre,I=new THREE.InstancedMesh(g,m,n);I.castShadow=I.receiveShadow=true;I.frustumCulled=false;I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const dec=new Float32Array(n*3),fe=new THREE.InstancedBufferAttribute(new Float32Array(n),1);fe.setUsage(THREE.DynamicDrawUsage);
    L2.forEach((b,i)=>{b.lot=I;b.iL=i;b.vf=0;dec[i*3]=Math.random()*9;dec[i*3+1]=Math.random()*9;dec[i*3+2]=Math.random()*9;I.setMatrixAt(i,MM.compose(VV.set(b.p.x,b.p.y,b.p.z),QQ.set(b.q.x,b.q.y,b.q.z,b.q.w),UN));
      const v=(p.m==='pierre'||p.m==='dalle'?.86:.92)+Math.random()*.2,bas=clamp(.8+b.c[1]*.05,.8,1);teinte.set(p.m==='or'||p.f==='c'?'#fff':LUM[k].pierre);teinte.multiplyScalar(p.m==='or'?1:v*bas);if(p.m==='pierre'&&Math.random()<.16)teinte.multiply(new THREE.Color('#f2e6d0'));I.setColorAt(i,teinte)});
    g.setAttribute('aDec',new THREE.InstancedBufferAttribute(dec,3));g.setAttribute('aFente',fe);I.fe=fe;gr.add(I);lots.set(c,I);
    if(p.f==='o'){/* velours et pierres précieuses */L2.forEach(b=>{b.bijoux=new THREE.Group();const v=new THREE.Mesh(new THREE.SphereGeometry(.78,20,10,0,TAU,0,PI/2),MAT.velours);v.scale.y=.62;v.position.y=-.3;v.castShadow=true;b.bijoux.add(v);for(let i=0;i<8;i++){const a=(i+.5)/8*TAU,j=new THREE.Mesh(new THREE.OctahedronGeometry(.13,0),new THREE.MeshStandardMaterial({color:['#e0203a','#2a66ff','#17b35c','#ffffff'][i%4],roughness:.06,metalness:.1,envMapIntensity:2.2,emissive:['#5a0010','#001a66','#003a18','#444'][i%4]}));j.position.set(Math.cos(a)*.97,-.38,Math.sin(a)*.97);b.bijoux.add(j)}b.bijoux.position.set(b.p.x,b.p.y,b.p.z);gr.add(b.bijoux)})}
    if(p.f==='t'){/* cerclages des barils cachés dans les murs */L2.forEach(b=>{const f=new THREE.Mesh(GMUN.baril[1][1],MAT.fer);f.garde=1;f.position.set(b.p.x,b.p.y,b.p.z);gr.add(f);b.suite=[f]})}}
  /* fanions des toits */
  for(const b of B)if(b.p.drapeau){const G=new THREE.Group(),h=b.p.h/2,mat=new THREE.Mesh(new THREE.CylinderGeometry(.05,.06,2,6),MAT.fer);mat.position.y=h+.7;const bo=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),MAT.or);bo.position.y=h+1.75;const f=tissu(2.1,1.05,10,TX.fan[b.eq],0);f.position.y=h+1.12;G.add(mat,bo,f);G.position.set(b.p.x,b.p.y,b.p.z);gr.add(G);b.suite=[G];drapeaux.push(f);G.traverse(o=>{o.castShadow=true})}
  /* grande bannière sur la façade du donjon, meurtrières */
  const noires=[];for(const eq of[0,1]){const D=PHYS.chateaux[eq].filter(b=>b.p.part==='donjon'&&b.p.m==='pierre'),h=Math.max(...D.map(b=>b.p.rang)),xc=-EQUIPES[eq].sens*(CH.XC)+0,F=D.filter(b=>b.p.rang===h-1).sort((a,b)=>b.c[2]-Math.abs(b.c[0]-PHYS.couronnes[eq].p.x)*.6-(a.c[2]-Math.abs(a.c[0]-PHYS.couronnes[eq].p.x)*.6))[0];
    const f=tissu(2.1,4.3,8,TX.ban[eq],1),zf=PHYS.couronnes[eq].p.z+(F.p.f==='q'?F.p.R:F.c[2]-PHYS.couronnes[eq].p.z+F.p.e/2)+.1,G=new THREE.Group();G.position.set(PHYS.couronnes[eq].p.x,F.c[1]+.45,zf);const t=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.5,6),MAT.fer);t.rotation.z=PI/2;G.add(f,t);G.traverse(o=>{o.castShadow=true});gr.add(G);bannieres.push({G,b:F,f});
    /* sur chaque tour : la pierre la plus proche du spectateur, à certains rangs */
    const par=new Map();for(const b of PHYS.chateaux[eq])if(b.p.f==='q'&&b.p.m==='pierre'&&b.p.h>1&&b.p.rang>=2){const c=b.p.x.toFixed(1)+b.p.rang;if(b.p.rang%3===2&&(!par.has(c)||par.get(c).c[2]<b.c[2]))par.set(c,b)}for(const b of par.values())if(b!==F&&b.p.part!=='donjon')noires.push(b)}
  const gf=new THREE.BoxGeometry(.2,.86,.05),mf=new THREE.MeshBasicMaterial({color:k===2?'#ffb14a':'#0d0b09',toneMapped:false});for(const b of noires){const m=new THREE.Mesh(gf,mf);const a=Math.atan2(b.c[2]-b.p.z,b.c[0]-b.p.x),r=b.p.R+.005;m.userData.l=new THREE.Matrix4().compose(new V3(r,0,0),new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0),PI/2),UN);m.matrixAutoUpdate=false;b.suiteM=[m];gr.add(m);suitM(b,m)}
  eclaire(k)}
const suitM=(b,m)=>{const[x,y,z]=PHYS.pose3(b);m.matrix.compose(VV.set(x,y,z),QQ.set(b.q.x,b.q.y,b.q.z,b.q.w),UN).multiply(m.userData.l);m.matrixWorldNeedsUpdate=true};
/* tissu qui ondule : fanion (0, à l'horizontale) ou bannière (1, pendue) */
function tissu(l,h,n,map,pend){const g=new THREE.PlaneGeometry(l,h,pend?4:n,pend?n*2:2);g.translate(pend?0:l/2,pend?-h/2:0,0);const m=new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.85,alphaTest:.5});m.uV={value:0};m.uP={value:Math.random()*9};
  m.onBeforeCompile=s=>{s.uniforms.uT=uni.uT;s.uniforms.uV=m.uV;s.uniforms.uP=m.uP;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uV,uP;').replace('#include <begin_vertex>',pend?`vec3 transformed=position;{float k=-position.y/${h.toFixed(1)};float o=sin(uT*1.9+uP+k*4.)*.10+sin(uT*3.3+k*7.+position.x*1.5)*.04;transformed.z+=k*(.12+o*(1.+abs(uV)*.25));transformed.x+=k*k*uV*.09;}`:`vec3 transformed=position;{float k=position.x/${l.toFixed(1)},v=uV,a=abs(v),s=v<0.?-1.:1.;transformed.x*=s*mix(.62,1.,min(1.,a/3.));transformed.y-=k*k*mix(.75,.08,min(1.,a/3.5));transformed.z+=sin(k*7.-uT*(4.+a*2.2)+uP)*k*.26;}`)};
  m.customProgramCacheKey=()=>'tissu'+pend+l+h;const o=new THREE.Mesh(g,m);o.mat=m;return o}

let envs=[];
function eclaire(k){const L=LUM[k];soleil.position.set(L.dir[0]*90,L.dir[1]*90,L.dir[2]*90+2);soleil.target.position.set(0,4,2);soleil.color.set(L.c);soleil.intensity=L.i;ciel.color.set(L.ciel);ciel.groundColor.set(L.terre);ciel.intensity=L.h;om.material.opacity=L.ombre;R.toneMappingExposure=L.expo;uni.uNeige.value=k===2?1:0;mEau.uniforms.uF.value=[.42,.38,.2][k];mEau.uniforms.uC.value.set(['#e8f6ff','#ffe6c0','#8fb4ff'][k]);
  if(!envs[k]){const s=new THREE.Scene(),m=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{h:{value:new THREE.Color(L.haut)},b:{value:new THREE.Color(L.ciel)},t:{value:new THREE.Color(L.terre)},d:{value:new V3(...L.dir).normalize()},c:{value:new THREE.Color(L.c)}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 h,b,t,d,c;varying vec3 v;void main(){vec3 n=normalize(v);vec3 k=n.y>0.?mix(b,h,pow(n.y,.6)):mix(b*.7,t*.5,min(1.,-n.y*4.));k+=c*pow(max(0.,dot(n,d)),90.)*14.;gl_FragColor=vec4(k,1.);}'});s.add(new THREE.Mesh(new THREE.SphereGeometry(10,32,16),m));const pm=new THREE.PMREMGenerator(R);envs[k]=pm.fromScene(s,.02).texture;pm.dispose()}
  sc.environment=envs[k];for(const m of[MAT.pierre,MAT.dalle,MAT.bois,MAT.pierreM,MAT.boisM,MAT.corde,MAT.croute,MAT.paille,...MAT.toit])m.envMapIntensity=L.env*.35;MAT.fer.envMapIntensity=L.env*1.4;MAT.or.envMapIntensity=k===2?2.4:1.7;
  charge(k);qCiel.material.map=tCiel[k];qCiel.material.needsUpdate=true;qPays.material.map=tPays[k];qPays.material.needsUpdate=true;qHaut.material.color.set(['#2f6cb8','#5a6f97','#070d1d'][k]);
  /* torches de la nuit : flammes sur les remparts, quatre vraies lumières */
  for(const l of feux)l.intensity=0;torches=[];if(k===2)for(const eq of[0,1]){const s=EQUIPES[eq].sens,X=-s*CH.XC;for(const[x,y,z,l]of[[-2.6,3.4,4.3,1],[3.2,3.4,4.3,1],[-6.6,5.2,2.75,0],[6.7,4.1,3.8,0]])torches.push({x:X+s*x,y,z,l,eq})}
  let i=0;for(const t of torches)if(t.l&&feux[i]){feux[i].position.set(t.x,t.y+.8,t.z+1.6);t.f=feux[i++]}}
const feux=[];

/* ---------- catapultes ---------- */
let CA=null;const NC=12;
function catapultes(){const F=formesCatapulte(),mk=(d,m)=>{const g=geo(d),I=new THREE.InstancedMesh(g,m,NC);g.setAttribute('aDec',new THREE.InstancedBufferAttribute(new Float32Array(NC*3).map(()=>Math.random()*7),3));g.setAttribute('aFente',new THREE.InstancedBufferAttribute(new Float32Array(NC),1));I.castShadow=I.receiveShadow=true;I.frustumCulled=false;I.count=0;sc.add(I);return I};
  CA={b:mk(F.b,MAT.bois),f:mk(F.f,MAT.fer),k:mk(F.k,MAT.corde),br:mk(F.br,MAT.bois),bf:mk(F.bf,MAT.fer)};
  /* l'écu du tireur, à sa couleur, sur le flanc de sa catapulte */
  const s=new THREE.Shape();s.moveTo(-.42,.45);s.lineTo(.42,.45);s.lineTo(.42,0);s.quadraticCurveTo(.38,-.42,0,-.62);s.quadraticCurveTo(-.38,-.42,-.42,0);const ge=new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.05,bevelThickness:.04,bevelSegments:2});CA.e=new THREE.InstancedMesh(ge,new THREE.MeshStandardMaterial({color:'#fff',roughness:.45,metalness:.15}),NC);CA.e.castShadow=true;CA.e.frustumCulled=false;CA.e.count=0;for(let i=0;i<NC;i++)CA.e.setColorAt(i,new THREE.Color('#fff'));sc.add(CA.e);
  for(let i=0;i<4;i++){const l=new THREE.PointLight('#ff9a3c',0,16,1.6);feux.push(l);sc.add(l)}for(let i=0;i<2;i++){const l=new THREE.PointLight('#ffb060',0,22,1.7);l.vol=1;eclairs.push(l);sc.add(l)}}
const eclairs=[],charges=[];
/* L : liste de {x,y,z,s (sens),bras (0 armé, 1 lâché),c couleur,mun,cassee} */
const mCata=(c)=>M4().compose(VV.set(c.x,c.y+(c.cassee?-.12:0),c.z),QQ.setFromEuler(new THREE.Euler(c.cassee?.1:0,c.s>0?0:PI,c.cassee?.09*c.s:0)),UN);
function poseCatapultes(L){const n=Math.min(NC,L.length);for(const k of['b','f','k','br','bf','e'])CA[k].count=n;const col=new THREE.Color();
  for(let i=0;i<n;i++){const c=L[i],M=mCata(c).clone();for(const k of['b','f','k'])CA[k].setMatrixAt(i,M);const a=ARME+(TIRE-ARME)*c.bras,Ma=M.clone().multiply(MM.compose(VV.set(PIVOT[0],PIVOT[1],0),QQ.setFromAxisAngle(new V3(0,0,1),a),UN));CA.br.setMatrixAt(i,Ma);CA.bf.setMatrixAt(i,Ma);
    CA.e.setMatrixAt(i,M.clone().multiply(MM.compose(VV.set(.1,1.62,c.s>0?1.22:-1.22),QQ.setFromAxisAngle(new V3(0,1,0),c.s>0?0:PI),new V3(1.12,1.12,1.12))));CA.e.setColorAt(i,col.set(c.c));
    /* la munition posée dans la cuillère */
    let g=charges[i];if(!g){g=charges[i]={t:'',o:new THREE.Group()};sc.add(g.o)}const t=c.mun&&c.bras<.5?c.mun:'';if(g.t!==t){g.t=t;g.o.clear();if(t)for(const o of modeleMun(t).children.slice())g.o.add(o)}if(t){g.o.matrixAutoUpdate=false;g.o.matrix.copy(Ma).multiply(MM.compose(VV.set(BRAS,.62,0),QQ.setFromAxisAngle(new V3(0,0,1),-ARME),UN));g.o.matrixWorldNeedsUpdate=true}}
  for(let i=n;i<charges.length;i++)if(charges[i].t){charges[i].t='';charges[i].o.clear()}
  for(const k of['b','f','k','br','bf','e'])CA[k].instanceMatrix.needsUpdate=true;CA.e.instanceColor.needsUpdate=true}
/* d'où part le projectile, bras relevé */
const depart=c=>({x:c.x+c.s*(PIVOT[0]+Math.cos(TIRE)*BRAS),y:c.y+PIVOT[1]+Math.sin(TIRE)*BRAS+.3,z:c.z});
function modeleMun(t){const g=new THREE.Group(),un=k=>{for(const[m,ge]of GMUN[k]){const o=new THREE.Mesh(ge,matMun(m));o.castShadow=true;g.add(o)}};if(t==='grappe'){for(let i=0;i<5;i++){const o=new THREE.Mesh(GMUN.grappe[0][1],MAT.pierreM);o.castShadow=true;o.position.set(Math.cos(i*1.26)*.36*(i?1:0),i?0:.3,Math.sin(i*1.26)*.36*(i?1:0));g.add(o)}}else un(t);return g}

/* ---------- projectiles en vol ---------- */
const vols=new Map();
function poseTirs(L,dt){const vus=new Set();let ie=0;for(const q of L){vus.add(q);let g=vols.get(q);if(!g){if(q.type==='grappe'){g=new THREE.Group();const o=new THREE.Mesh(GMUN.grappe[0][1],MAT.pierreM);o.castShadow=true;g.add(o)}else g=modeleMun(q.type);sc.add(g);vols.set(q,g)}
    g.position.set(q.x,q.y,q.z);g.quaternion.set(q.q.x,q.q.y,q.q.z,q.q.w);const v=Math.hypot(q.vx,q.vy);
    /* traînée à la couleur du tireur, ou de feu */
    if(!q.touche&&v>4&&!q.sol){const n=q.type==='grappe'?1:2;for(let i=0;i<n;i++){const k=Math.random()*dt;if(q.feu){P({x:q.x-q.vx*k+rn(.25),y:q.y-q.vy*k+rn(.25),z:q.z+rn(.25),vx:q.vx*.08,vy:q.vy*.08+1,s:.95,s2:.2,v:.42,c:'#ff9a2c',c2:'#c81e00',a:.85,add:1,f:1});if(Math.random()<.35)P({x:q.x,y:q.y,z:q.z,vy:.6,s:.7,s2:2.2,v:1.3,c:'#4a4440',a:.35})}else P({x:q.x-q.vx*k,y:q.y-q.vy*k,z:q.z,s:.62*(q.type==='grappe'?.6:1),s2:.12,v:.55,c:q.coul||'#fff',a:.62,add:.4,f:1})}
      if(q.type==='baril')P({x:q.x+rn(.2),y:q.y+.6,z:q.z,vx:rn(2),vy:rn(2)+1,s:.22,s2:.02,v:.35,c:'#ffd27a',a:1,add:1,f:1});if(q.type==='ruche'&&Math.random()<.6)P({x:q.x+rn(.8),y:q.y+rn(.8),z:q.z+rn(.6),vx:rn(4),vy:rn(4),s:.2,s2:.2,v:.6,c:'#2a1c00',a:1,f:1})}
    if(q.feu&&!q.touche&&ie<eclairs.length&&eclairs[ie].t<=0){eclairs[ie].position.set(q.x,q.y,q.z+1.5);eclairs[ie++].cible=2.2}}
  for(;ie<eclairs.length;ie++)eclairs[ie].cible=0;
  for(const[q,g]of vols)if(!vus.has(q)){sc.remove(g);vols.delete(q)}}

/* ---------- particules (une seule planche de fumée, tout en un seul dessin) ---------- */
const NP=1400;let PA=[],ip=0,gP,bufs;
function particules(){const g=gP=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);const at=(n,k)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(NP*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);return a.array};bufs={iP:at('iP',4),iC:at('iC',4),iD:at('iD',3)};g.instanceCount=0;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{t:{value:TX.fumee}},
    vertexShader:'attribute vec4 iP;attribute vec4 iC;attribute vec3 iD;varying vec2 vU;varying vec4 vC;varying vec3 vD;varying vec2 vB;void main(){float c=cos(iD.x),s=sin(iD.x);vec2 p=mat2(c,s,-s,c)*position.xy*iP.w;vec4 m=viewMatrix*vec4(iP.xyz,1.);m.xy+=p;gl_Position=projectionMatrix*m;vB=position.xy*2.;float k=iD.y;vU=(position.xy+.5)*.49+.005+vec2(mod(k,2.),floor(k/2.))*.5;vC=iC;vD=iD;}',
    fragmentShader:'uniform sampler2D t;varying vec2 vU;varying vec4 vC;varying vec3 vD;varying vec2 vB;void main(){float add=fract(vD.z*.5)*2.;bool net=vD.z>=1.99;vec4 k;if(net){float r=length(vB);k=vec4(vec3(1.),smoothstep(1.,.35,r));}else k=texture2D(t,vU);float a=k.a*vC.a;if(a<.004)discard;vec3 c=vC.rgb*mix(k.rgb*1.25,vec3(1.),net?1.:min(1.,add));gl_FragColor=vec4(LinearTosRGB(vec4(c,1.)).rgb*a,a*(1.-min(1.,add)));}'});
  m.toneMapped=false;const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=5;sc.add(o)}
const colC=new Map(),col=h=>{let c=colC.get(h);if(!c){const k=new THREE.Color(h);c=[k.r,k.g,k.b];colC.set(h,c)}return c};
/* x y z, vx vy vz, s taille au début, s2 à la fin, v durée, c c2 couleurs, a opacité, add 0 à 1 (lumière), f 1 = rond net, g pesanteur, fr freinage */
function P(o){const q=PA[ip]||(PA[ip]={});ip=(ip+1)%NP;q.x=o.x;q.y=o.y;q.z=o.z;q.vx=o.vx||0;q.vy=o.vy||0;q.vz=o.vz||0;q.s=o.s;q.s2=o.s2??o.s;q.v=o.v;q.t=0;q.c=col(o.c);q.c2=o.c2?col(o.c2):q.c;q.a=o.a??1;q.add=Math.min(.99,o.add||0);q.f=o.f||0;q.g=o.g||0;q.fr=o.fr||0;q.r=Math.random()*TAU;q.vr=rn(o.vr??.6);q.k=Math.random()*4|0;q.vent=o.vent||0;q.eau=o.eau||0;q.mont=o.mont??.06;q.vie=1}
function majP(dt){let n=0;const{iP,iC,iD}=bufs;for(const q of PA){if(!q.vie)continue;q.t+=dt;if(q.t>=q.v||(q.eau&&q.y<CH.RIVIERE)){q.vie=0;continue}const f=q.fr?Math.exp(-q.fr*dt):1;q.vx=q.vx*f+q.vent*ventAff*dt;q.vy=q.vy*f-q.g*dt;q.vz*=f;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.r+=q.vr*dt;
    const u=q.t/q.v,al=q.a*Math.min(1,u/q.mont)*(1-u*u),i4=n*4;iP[i4]=q.x;iP[i4+1]=q.y;iP[i4+2]=q.z;iP[i4+3]=q.s+(q.s2-q.s)*(q.g||q.f?u:Math.sqrt(u));iC[i4]=mix(q.c[0],q.c2[0],u);iC[i4+1]=mix(q.c[1],q.c2[1],u);iC[i4+2]=mix(q.c[2],q.c2[2],u);iC[i4+3]=al;iD[n*3]=q.r;iD[n*3+1]=q.k;iD[n*3+2]=q.f?2+q.add:q.add;n++}
  gP.instanceCount=n;for(const k of['iP','iC','iD']){const a=gP.attributes[k];a.needsUpdate=true;a.updateRange.count=n*a.itemSize}}

/* ---------- gravats : petits éclats qui volent et rebondissent ---------- */
const NG=260;let GV=[],ig=0,mG;
function gravats(){const d=cabosse(tourne([[0,-.5],[.42,-.34],[.5,0],[.36,.36],[0,.5]],7),.16),g=geo(d);g.setAttribute('aDec',new THREE.InstancedBufferAttribute(new Float32Array(NG*3).map(()=>Math.random()*5),3));g.setAttribute('aFente',new THREE.InstancedBufferAttribute(new Float32Array(NG),1));mG=new THREE.InstancedMesh(g,MAT.dalle,NG);mG.frustumCulled=false;mG.castShadow=true;mG.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<NG;i++)mG.setMatrixAt(i,NUL);sc.add(mG)}
function eclat(x,y,z,vx,vy,vz,s){const q=GV[ig]||(GV[ig]={});q.i=ig;ig=(ig+1)%NG;Object.assign(q,{x,y,z,vx,vy,vz,s,rx:Math.random()*6,ry:Math.random()*6,wx:rn(12),wy:rn(12),t:0,v:5+Math.random()*5,vie:1})}
const EU=new THREE.Euler();
function majG(dt){let ch=false;for(const q of GV){if(!q.vie)continue;ch=true;q.t+=dt;q.vy-=CH.G*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.rx+=q.wx*dt;q.ry+=q.wy*dt;const s=CH.relief(q.x,q.z)+q.s*.3;if(q.y<s){if(s<CH.RIVIERE){if(q.y<CH.RIVIERE)q.t=99}else{q.y=s;q.vy=Math.abs(q.vy)*.3;q.vx*=.5;q.vz*=.5;q.wx*=.4;q.wy*=.4}}
    if(q.t>q.v){q.vie=0;mG.setMatrixAt(q.i,NUL);continue}const e=q.s*Math.min(1,(q.v-q.t)*1.5);mG.setMatrixAt(q.i,MM.compose(VV.set(q.x,q.y,q.z),QQ.setFromEuler(EU.set(q.rx,q.ry,0)),new V3(e,e*.8,e)))}if(ch)mG.instanceMatrix.needsUpdate=true}

/* ---------- effets ---------- */
const fx={
  poussiere(x,y,z,n,f=1,vx=0){const c=LUM[man].poussiere;for(let i=0;i<n;i++)P({x:x+rn(.8*f),y:y+rn(.7*f),z:z+rn(.8*f)+.6,vx:rn(3*f)+vx*.12,vy:rn(1.6*f)+1.2,vz:rn(1.5),s:1.1*f+Math.random()*.6,s2:3.4*f+Math.random()*2.2,v:1.3+Math.random()*1.5,c,a:.5,fr:1.7,vent:.22})},
  choc(x,y,z,k,vx,vy){fx.poussiere(x,y,z,7+9*k|0,.6+.55*k,-vx);for(let i=0;i<5+14*k;i++)eclat(x,y,z,-vx*.22+rn(6),2+Math.random()*8*k+Math.abs(vy)*.1,rn(6),.12+Math.random()*.26);for(let i=0;i<4;i++)P({x,y,z:z+1,vx:rn(8),vy:rn(8),s:.3,s2:.05,v:.25,c:'#fff3cf',a:.9,add:1,f:1});secousse=Math.max(secousse,.16+.3*k)},
  explose(x,y,z,r){P({x,y,z:z+2,s:r*1.4,s2:r*3.4,v:.2,c:'#ffe0a0',a:.9,add:.8,f:1,mont:.01});for(let i=0;i<26;i++){const a=Math.random()*TAU,v=3+Math.random()*13;P({x:x+rn(.7),y:y+rn(.7),z:z+rn(.7)+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.8+3,vz:rn(4),s:1.2+Math.random()*1.4,s2:3+Math.random()*2,v:.4+Math.random()*.5,c:'#ff9a34',c2:'#a01c00',a:.8,add:.5,fr:3.4,mont:.02})}
    for(let i=0;i<20;i++)P({x:x+rn(1.6),y:y+rn(1.4),z:z+rn(1.2),vx:rn(5),vy:1.5+Math.random()*4.5,s:1.8,s2:5.5+Math.random()*3,v:1.8+Math.random()*1.7,c:'#3a3431',c2:'#7a726a',a:.72,fr:1.2,vent:.3});for(let i=0;i<30;i++){const a=Math.random()*TAU,v=6+Math.random()*15;P({x,y,z:z+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v+4,s:.24,s2:.04,v:.5+Math.random()*.8,c:'#ffb84a',c2:'#ff4a08',a:1,add:.8,f:1,g:13})}for(let i=0;i<20;i++)eclat(x,y,z,rn(13),4+Math.random()*10,rn(8),.14+Math.random()*.3);secousse=Math.max(secousse,.85);const l=eclairs.find(l=>l.t<=0)||eclairs[0];if(l){l.position.set(x,y+1,z+4);l.t=.4;l.intensity=9}},
  plouf(x,z,k=1){const y=CH.RIVIERE,c=['#e9f5fb','#f6e4cc','#9db8e6'][man];for(let i=0;i<22*k;i++){const a=Math.random()*TAU,v=Math.random()*2.6*k;P({x:x+Math.cos(a)*.4,y:y+.1,z:z+Math.sin(a)*.4,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:4+Math.random()*7.5*k,s:.3+Math.random()*.35,s2:.12,v:1.5,c,a:.85,f:1,g:15,eau:1})}for(let i=0;i<8;i++)P({x:x+rn(.8),y:y+.6+Math.random(),z:z+rn(.5),vx:rn(1.4),vy:2+Math.random()*3.5*k,s:1,s2:2.8,v:.8,c,a:.45,fr:2})},
  etincelles(x,y,z,c='#ffe08a',n=26){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=2+Math.random()*8;P({x,y,z:z+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v+2,s:.26,s2:.04,v:.6+Math.random()*.7,c,a:1,add:.95,f:1,g:7,fr:1})}},
  tir(c){const d=depart(c);fx.poussiere(c.x,c.y+.4,c.z+.6,5,.5);if(man===2)fx.etincelles(d.x,d.y,d.z,'#ffb04a',12)},
  abeilles(x,y,z,n=40){for(let i=0;i<n;i++)P({x:x+rn(1.6),y:y+rn(1.6),z:z+rn(1.2)+1,vx:rn(5),vy:rn(4)+1,s:.22,s2:.22,v:1.6+Math.random()*1.6,c:i%2?'#ffc21a':'#241600',a:1,f:1,fr:.7})},
  fumee(x,y,z){P({x:x+rn(.3),y,z:z+.6,vx:rn(.4),vy:1.6,s:.5,s2:2.6,v:2,c:'#4a4540',a:.5,vent:.3})},
  confettis(eq){const E=EQUIPES[eq];for(let i=0;i<90;i++)P({x:rn(40),y:26+Math.random()*12,z:12+rn(6),vx:rn(1.5),vy:-1-Math.random()*2,s:.34+Math.random()*.2,v:4.5+Math.random()*3,c:[E.c,E.clair,'#ffd35a','#fff'][i&3],a:1,f:1,g:.6,fr:.5,vr:6,vent:.2})}};
/* ce qui flotte dans l'air selon la manche : feuilles mortes, flocons, pollen */
let resteAir=0;
function ambiance(dt){const n=[3,16,46][man];resteAir+=n*dt*qual;while(resteAir>1){resteAir--;const v=ventAff;
    if(man===1)P({x:rn(46)-v*3,y:4+Math.random()*28,z:rn(16)+4,vx:v*1.1+rn(1),vy:-1-Math.random()*1.4,vz:rn(.6),s:.24+Math.random()*.16,v:7,c:['#c9641c','#d99a2a','#9c3a18'][Math.random()*3|0],a:.95,f:1,vr:5,vent:.35,fr:.25,g:.25,mont:.08});
    else if(man===2)P({x:rn(48)-v*2,y:30+Math.random()*6,z:rn(22)+8,vx:v*.6+rn(.8),vy:-2.6-Math.random()*1.8,vz:rn(.4),s:.16+Math.random()*.2,v:11,c:'#e6eeff',a:.75,f:1,vent:.08,mont:.05});
    else P({x:rn(40),y:2+Math.random()*18,z:16+rn(6),vx:.5+rn(.4),vy:rn(.3),s:.13,v:6,c:'#fff6cf',a:.5,f:1,mont:.3})}
  for(const t of torches){if(Math.random()<dt*26)P({x:t.x+rn(.1),y:t.y+.4,z:t.z,vx:rn(.3)+ventAff*.15,vy:1.8+Math.random(),s:.62,s2:.1,v:.45+Math.random()*.25,c:'#ffb038',c2:'#d83a00',a:.9,add:.95});if(t.f)t.f.intensity=1.5+.35*Math.sin(T*11+t.x)+.25*Math.sin(T*23.7+t.x*3)}}

/* ---------- caméra : on recadre dans l'image, sans changer de point de vue ---------- */
function taille(w,h){W=w;Hh=h;const r=w/h;vBase=r<16/9?LV:Math.min(PW,LV*9/16*r);but.w=vue.w=vBase;but.x=vue.x=0;but.y=vue.y=yBase(vBase);R.setPixelRatio(Math.min(devicePixelRatio||1,1.5)*qual);R.setSize(w,h,false);cadre()}
/* centre vertical : si l'image est très haute, le surplus va au ciel */
const yBase=w=>{const h=w*Hh/W;return Math.max(YV,h/2-PH/2)};
function vise(x,y,w,v=3){if(x===undefined){but.x=0;but.w=vBase;but.y=yBase(vBase);but.v=v;return}but.w=w;const h=w*Hh/W;but.x=clamp(x,-PW/2+w/2,PW/2-w/2);but.y=clamp(y-VIS.y,-PH/2+h/2,60);but.v=v}
let ox=0,oy=0;
function cadre(){const w=vue.w,h=w*Hh/W,x=vue.x+ox,y=vue.y+oy;cam.setViewOffset(PW,PH,x-w/2+PW/2,PH/2-(y+h/2),w,h);oFond.left=x-w/2;oFond.right=x+w/2;oFond.top=y+h/2;oFond.bottom=y-h/2;oFond.updateProjectionMatrix()}
const pr=new V3();
/* un point du jeu vers l'écran, en pixels de page */
function ecran(x,y,z){pr.set(x,y,z).project(cam);return[(pr.x+1)/2*W,(1-pr.y)/2*Hh]}
const echelle=()=>W/vue.w;

/* ---------- une image ---------- */
function synchro(){const chg=new Set();for(const b of PHYS.B){if(!b.lot)continue;if(b.fixe){if(b.fente&&Math.abs(b.fente-b.vf)>.03){b.vf=b.fente;b.lot.fe.setX(b.iL,Math.min(1,b.fente));b.lot.fe.needsUpdate=true}if(b.branle!==undefined&&b.bijoux){const a=PHYS.T-b.branle;if(a<1.6){const k=Math.exp(-a*3)*.16*Math.sin(a*26);QQ.setFromAxisAngle(new V3(0,0,1),k);b.lot.setMatrixAt(b.iL,MM.compose(VV.set(b.p.x,b.p.y,b.p.z),QQ,UN));b.bijoux.quaternion.copy(QQ);chg.add(b.lot)}}continue}
    if(b.mort){if(!b.cache){b.cache=true;b.lot.setMatrixAt(b.iL,NUL);chg.add(b.lot);if(b.bijoux)b.bijoux.visible=false;for(const s of b.suite||[])s.visible=false;for(const s of b.suiteM||[])s.visible=false}continue}
    if(b.rb.isSleeping()&&b.pose)continue;b.pose=b.rb.isSleeping();const[x,y,z]=PHYS.pose3(b);b.lot.setMatrixAt(b.iL,MM.compose(VV.set(x,y,z),QQ.set(b.q.x,b.q.y,b.q.z,b.q.w),UN));chg.add(b.lot);if(b.bijoux){b.bijoux.position.set(x,y,z);b.bijoux.quaternion.set(b.q.x,b.q.y,b.q.z,b.q.w)}for(const s of b.suite||[]){s.position.set(x,y,z);s.quaternion.set(b.q.x,b.q.y,b.q.z,b.q.w)}for(const m of b.suiteM||[])suitM(b,m)}
  for(const l of chg)l.instanceMatrix.needsUpdate=true;
  for(const q of bannieres){if(q.b.fixe)continue;if(!q.l){q.l=true;q.d=q.G.position.clone().sub(new V3(...q.b.c));q.v=0}if(q.b.mort){q.G.visible=false;continue}/* la bannière tombe avec sa pierre */q.G.position.set(q.b.x+q.d.x,q.b.y+q.d.y,Math.max(q.b.z+q.d.z,q.G.position.z));q.G.rotation.z+=.004}}
function image(dt,vent=0){T+=dt;uni.uT.value=T;ventAff+=(vent-ventAff)*Math.min(1,dt*1.4);for(const f of drapeaux)f.mat.uV.value=Math.abs(ventAff)<.35?.35*(f.mat.uP.value>4?1:-1):ventAff;for(const q of bannieres)q.f.mat.uV.value=ventAff;
  const k=1-Math.exp(-but.v*dt);vue.x+=(but.x-vue.x)*k;vue.y+=(but.y-vue.y)*k;vue.w+=(but.w-vue.w)*k;secousse*=Math.exp(-dt*5.5);const a=secousse*vue.w/76;ox=a*(Math.sin(T*71)+Math.sin(T*113))*.42;oy=a*(Math.sin(T*83+1)+Math.sin(T*127))*.42;cadre();
  for(const l of eclairs){if(l.t>0){l.t-=dt;l.intensity*=Math.exp(-dt*8);if(l.t<=0)l.intensity=0}else l.intensity+=((l.cible||0)-l.intensity)*Math.min(1,dt*14)}
  if(tCiel[man]){tCiel[man].offset.x=(T*(.0006+Math.abs(ventAff)*.0004)*(ventAff<0?1:-1))%1}
  ambiance(dt);majP(dt);majG(dt);rend()}
function rend(){R.clear();R.render(fond,oFond);R.clearDepth();R.render(sc,cam)}
/* image moins fine si l'ordinateur peine */
function finesse(q){qual=q;R.setPixelRatio(Math.min(devicePixelRatio||1,1.5)*q);if(q<.8&&soleil.shadow.mapSize.x>1024){soleil.shadow.mapSize.set(1024,1024);if(soleil.shadow.map){soleil.shadow.map.dispose();soleil.shadow.map=null}}}
/* fait charger d'avance les images des manches suivantes */
const pretes=()=>tPays[man]&&tPays[man].image&&tCiel[man].image;
return{init,taille,monte,synchro,image,rend,ecran,echelle,vise,fx,P,poseCatapultes,poseTirs,depart,charge,pretes,finesse,dessineIcone,BLASON,get vue(){return vue},get cam(){return cam},get R(){return R},get base(){return vBase},secoue(k){secousse=Math.max(secousse,k)},get qual(){return qual}}})();
