/* La bille géante : le décor en 3D (three.js), vu de dessus.
   Un coffret en noyer, et dedans un plateau en érable verni qui penche pour de bon : baguettes et plots en relief, trous percés,
   coupelle en laiton pour l'arrivée, trappes à charnière, grosse bille en verre. Le plateau se retourne pour montrer le suivant.
   Tout ce qui touche au plateau se mesure en cases (voir laby.js) ; le reste en unités d'écran (l'image fait 10 unités de haut). */
const SCENE=(()=>{
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,rnd=(a,b)=>a+Math.random()*(b-a);
const HC=17,PROF=.8,MONTE=.5,BORD=.2,EP=.5,HM=.21,HB=.27,HP=.25,JEU=.07,WM=LABY.W_MUR,RB=LABY.R_BILLE,RP=LABY.R_POT;
const COTES=[['Rouge','#e0382e'],['Bleu','#2f78ea'],['Vert','#2fae55'],['Jaune','#f4c21c']],EMAIL=[0xb81a14,0x1648b8,0x147a34,0xc89400];
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
let R,sc,cam,cle,hemi,lanterne,envC,envS,pivot,cadreG=null,geo=null,Vw=16,face=null,dessous=null,flip=null,noirV=0,BASE=null,BASEN=null;const MAT={};

/* ---------- toiles et bruit ---------- */
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
const tex=(cv,rep,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
const P=new Float32Array(65536).map(()=>Math.random());
function VN(x,y,px,py){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),g=(a,b)=>P[((((b%py)+py)%py)&255)*256+((((a%px)+px)%px)&255)];
  return mix(mix(g(xi,yi),g(xi+1,yi),u),mix(g(xi,yi+1),g(xi+1,yi+1),u),v)}
function fbm(x,y,px,py,o){let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*VN(x,y,px,py);n+=a;x*=2;y*=2;px*=2;py*=2;a*=.5}return s/n}
/* bruit en volume, pour peindre une sphère sans couture */
function N3(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf),h=(a,b,c)=>P[((a*73+b*179+c*283)&0xffff)];
  return mix(mix(mix(h(xi,yi,zi),h(xi+1,yi,zi),u),mix(h(xi,yi+1,zi),h(xi+1,yi+1,zi),u),v),mix(mix(h(xi,yi,zi+1),h(xi+1,yi,zi+1),u),mix(h(xi,yi+1,zi+1),h(xi+1,yi+1,zi+1),u),v),w)}
const F3=(x,y,z)=>(N3(x,y,z)+.5*N3(x*2+7,y*2+3,z*2+11)+.25*N3(x*4+1,y*4+9,z*4+5))/1.75;
/* carte de relief tirée de la clarté d'une toile */
function relief(cv,k){const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data;return toile(w,h,x=>{const im=x.createImageData(w,h),d=im.data,L=i=>(src[i*4]*.3+src[i*4+1]*.59+src[i*4+2]*.11)/255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=L(j*w+(i+1)%w)-L(j*w+(i-1+w)%w),b=L(((j+1)%h)*w+i)-L(((j-1+h)%h)*w+i),nx=-a*k,ny=-b*k,l=Math.hypot(nx,ny,1),q=(j*w+i)*4;d[q]=(nx/l*.5+.5)*255;d[q+1]=(-ny/l*.5+.5)*255;d[q+2]=(1/l*.5+.5)*255;d[q+3]=255}
  x.putImageData(im,0,0)})}

/* du bois : des planches dans la longueur, des cernes qui ondulent, des fibres fines, des taches douces */
function bois(w,h,o){return toile(w,h,x=>{const im=x.createImageData(w,h),d=im.data,np=o.planches||1,pl=[...Array(np)].map(()=>[Math.random()*40|0,Math.random()*40|0,rnd(.94,1.05),Math.random()]),[c1,c2]=[o.clair,o.fonce];
  for(let j=0;j<h;j++){const pv=j/h*np,pi=Math.min(np-1,pv|0),b=pv-pi,[ox,oy,te,ph]=pl[pi];
    for(let i=0;i<w;i++){const a=i/w,wp=fbm(a*o.fw[0]+ox,b*o.fw[1]+oy,o.fw[0],o.fw[1],3)*2-1,t=b*o.cernes+wp*o.ondule+ph*5;let c=.5+.5*Math.cos(t*TAU);c=c*c*c;
      const fi=fbm(a*o.ff[0]+oy,b*o.ff[1]+ox,o.ff[0],o.ff[1],3),ta=fbm(a*o.ft[0]+ox,b*o.ft[1]+oy,o.ft[0],o.ft[1],2),k=clamp(.16+.5*c*(.55+.45*fi)+.42*(fi-.5)+.4*(ta-.5),0,1),q=(j*w+i)*4;
      d[q]=mix(c1[0],c2[0],k)*te;d[q+1]=mix(c1[1],c2[1],k)*te;d[q+2]=mix(c1[2],c2[2],k)*te;d[q+3]=255}}
  x.putImageData(im,0,0);
  if(np>1){x.strokeStyle='rgba(60,34,14,.4)';x.lineWidth=Math.max(1,h/700);for(let k=1;k<np;k++){x.beginPath();x.moveTo(0,k*h/np);x.lineTo(w,k*h/np);x.stroke()}}})}

/* ---------- géométrie à la main ---------- */
/* un tas de triangles : quad(a,b,c,d,vers) pose une face tournée vers « vers » */
function tas(){const p=[],n=[],u=[];const A=V3(),B=V3(),N=V3();
  return{p,n,u,quad(a,b,c,d,vers,uv){A.subVectors(b,a);B.subVectors(d,a);N.crossVectors(A,B).normalize();let L=[a,b,c,a,c,d],U=uv?[uv[0],uv[1],uv[2],uv[0],uv[2],uv[3]]:null;
      if(N.dot(vers)<0){N.negate();L=[a,c,b,a,d,c];if(U)U=[uv[0],uv[2],uv[1],uv[0],uv[3],uv[2]]}
      L.forEach((v,i)=>{p.push(v.x,v.y,v.z);n.push(N.x,N.y,N.z);u.push(U?U[i][0]:0,U?U[i][1]:0)})},
    geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));return g}}}
/* baguette à arêtes chanfreinées, de (x1,z1) à (x2,z2) ; « onglet » coupe les bouts à 45° (pour la bordure) */
function baguette(T,x1,z1,x2,z2,sec,onglet){const dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux,pt=(s,t,y)=>V3(x1+ux*s+nx*t,y,z1+uz*s+nz*t);let cx=0,cy=0;for(const q of sec){cx+=q[0];cy+=q[1]}cx/=sec.length;cy/=sec.length;let per=0;
  for(let i=0;i<sec.length-1;i++){const[t1,y1]=sec[i],[t2,y2]=sec[i+1],s1a=onglet?t1:0,s1b=onglet?L-t1:L,s2a=onglet?t2:0,s2b=onglet?L-t2:L,l=Math.hypot(t2-t1,y2-y1),mt=(t1+t2)/2-cx,my=(y1+y2)/2-cy;
    T.quad(pt(s1a,t1,y1),pt(s1b,t1,y1),pt(s2b,t2,y2),pt(s2a,t2,y2),V3(nx*mt,my,nz*mt),[[s1a*.5,per],[s1b*.5,per],[s2b*.5,per+l],[s2a*.5,per+l]]);per+=l}}
function fusion(L){const p=[],n=[],u=[];for(const g0 of L){const g=g0.index?g0.toNonIndexed():g0;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);u.push(...g.attributes.uv.array)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));return g}

/* ---------- mise en route ---------- */
function init(canvas){R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.92;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
  sc=new THREE.Scene();sc.background=new THREE.Color(0x080504);cam=new THREE.PerspectiveCamera(30,1,3,60);cam.up.set(0,0,-1);
  hemi=new THREE.HemisphereLight(lin(0xfff3e2),lin(0x6a4c34),.5);sc.add(hemi);
  cle=new THREE.DirectionalLight(lin(0xfff0da),1.9);cle.position.copy(V3(-.4,1,-.36).normalize().multiplyScalar(40));cle.castShadow=true;cle.shadow.mapSize.set(2048,2048);cle.shadow.bias=-.0004;cle.shadow.normalBias=.012;cle.shadow.radius=3.5;sc.add(cle);sc.add(cle.target);
  /* la lanterne de la « panne de courant » : une lumière chaude qui suit la bille et fait tourner les ombres des baguettes */
  lanterne=new THREE.PointLight(lin(0xffc47e),0,7,1.4);lanterne.castShadow=true;lanterne.shadow.mapSize.set(1024,1024);lanterne.shadow.bias=-.004;lanterne.shadow.normalBias=.03;lanterne.shadow.camera.near=.05;lanterne.shadow.camera.far=10;lanterne.visible=false;sc.add(lanterne);
  /* les reflets : une pièce chaude avec de grandes lampes douces au plafond, comme pour une photo d'objet */
  const piece=k=>toile(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#75654f');g.addColorStop(.3,'#5a4a3a');g.addColorStop(.5,'#3a2c20');g.addColorStop(.52,'#241a12');g.addColorStop(1,'#120c08');x.fillStyle=g;x.fillRect(0,0,w,h);
      const lampe=(u,v,lu,lv,col,f)=>{x.save();x.filter=`blur(${f}px)`;x.fillStyle=col;x.beginPath();x.ellipse(u*w,v*h,lu*w,lv*h,0,0,TAU);x.fill();x.restore()};
      lampe(.2,.085,.1,.035,'#fff4e2',12);lampe(.2,.085,.15,.06,'rgba(255,230,190,.35)',28);lampe(.66,.13,.07,.045,'#ffe2b0',8);lampe(.9,.3,.035,.07,'#cfe0ff',10);lampe(.45,.33,.03,.05,'#ffd9a0',12);
      if(k<1){x.fillStyle=`rgba(0,0,0,${1-k})`;x.fillRect(0,0,w,h)}});
  const pm=new THREE.PMREMGenerator(R);for(const[k,nom]of[[1,'c'],[.05,'s']]){const t=tex(piece(k));t.mapping=THREE.EquirectangularReflectionMapping;const e=pm.fromEquirectangular(t).texture;if(nom==='c')envC=e;else envS=e;t.dispose()}pm.dispose();sc.environment=envC;
  matieres();pivot=new THREE.Group();sc.add(pivot);etincellesInit()}

/* si l'ordinateur peine, l'image 3D est calculée un peu moins fine (et étirée) pour que la bille reste vive */
let fin=1,Wc=1,Hc=1;function finesse(f){fin=f;R.setSize(Math.round(Wc*fin),Math.round(Hc*fin),false)}
function taille(W,H){Wc=W;Hc=H;R.setSize(Math.round(W*fin),Math.round(H*fin),false);Vw=10*W/H;cam.aspect=W/H;cam.fov=2*Math.atan(5/HC)*180/Math.PI;cam.position.set(0,HC,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  Object.assign(cle.shadow.camera,{left:-Vw/2-1.5,right:Vw/2+1.5,top:7.5,bottom:-7.5,near:5,far:80});cle.shadow.camera.updateProjectionMatrix()}

/* ---------- matières ---------- */
function matieres(){
  const noyer=bois(1024,512,{clair:[104,62,36],fonce:[38,20,11],planches:3,cernes:7,ondule:1.1,fw:[5,2],ff:[26,90],ft:[7,3]}),nT=tex(noyer,1),nN=tex(relief(noyer,2.2),1,false);
  MAT.cadre=new THREE.MeshPhysicalMaterial({map:nT,normalMap:nN,normalScale:new THREE.Vector2(.5,.5),roughness:.55,clearcoat:.22,clearcoatRoughness:.35,envMapIntensity:.4});
  const bag=bois(512,256,{clair:[128,78,44],fonce:[58,31,16],planches:1,cernes:6,ondule:1.1,fw:[3,2],ff:[14,60],ft:[4,3]});
  MAT.bag=new THREE.MeshPhysicalMaterial({map:tex(bag,1),roughness:.45,clearcoat:.45,clearcoatRoughness:.25,envMapIntensity:.6});
  MAT.plot=new THREE.MeshPhysicalMaterial({side:THREE.DoubleSide,color:lin(0x4a2a15),roughness:.38,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:.9});
  MAT.laiton=new THREE.MeshStandardMaterial({color:lin(0xd9aa4c),metalness:1,roughness:.3,envMapIntensity:1});
  MAT.laitonMat=new THREE.MeshStandardMaterial({color:lin(0xb88a38),metalness:1,roughness:.48,envMapIntensity:.8});
  /* les équerres sont à plat face à la lampe : laiton brossé, sinon elles virent au blanc */
  MAT.equerre=new THREE.MeshStandardMaterial({color:lin(0xa87c30),metalness:1,roughness:.62,envMapIntensity:.42});
  MAT.or=new THREE.MeshStandardMaterial({color:lin(0xffd35a),metalness:1,roughness:.18,envMapIntensity:1.5,emissive:lin(0x6a4200),emissiveIntensity:.6});
  MAT.feutre=new THREE.MeshStandardMaterial({color:lin(0x1c5a38),roughness:1,metalness:0,envMapIntensity:.1});
  MAT.fond=new THREE.MeshStandardMaterial({color:lin(0x0c0806),roughness:1,envMapIntensity:0});
  MAT.noir=new THREE.MeshBasicMaterial({color:0x020101});
  MAT.cache=new THREE.MeshBasicMaterial({visible:false});
  MAT.email=EMAIL.map(c=>new THREE.MeshStandardMaterial({color:lin(c),roughness:.6,envMapIntensity:.15,emissive:lin(c),emissiveIntensity:.22}));
  /* paroi des trous : le bois s'assombrit vite vers le fond */
  MAT.paroi=new THREE.MeshStandardMaterial({map:tex(toile(8,64,(x)=>{const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#a8773f');g.addColorStop(.12,'#6a431f');g.addColorStop(.5,'#22130a');g.addColorStop(1,'#050302');x.fillStyle=g;x.fillRect(0,0,8,64)})),side:THREE.BackSide,roughness:.9,envMapIntensity:.15});
  /* chant du plateau : du contreplaqué, en fines couches */
  MAT.chant=new THREE.MeshStandardMaterial({map:tex(toile(8,64,(x)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#c99a62':'#8a5c32';x.fillRect(0,i*8,8,8)}})),roughness:.6,envMapIntensity:.3});
  /* la bille : un gros calot de verre bleu de cobalt, veines blanches et un filet d'or */
  const bil=toile(1024,512,(x,w,h)=>{const im=x.createImageData(w,h),d=im.data;for(let j=0;j<h;j++){const la=(j/h-.5)*Math.PI,cy=Math.sin(la),cr=Math.cos(la);for(let i=0;i<w;i++){const lo=i/w*TAU,px=cr*Math.cos(lo),pz=cr*Math.sin(lo),
        wx=F3(px*1.6+3,cy*1.6,pz*1.6)-.5,wy=F3(px*1.6,cy*1.6+5,pz*1.6)-.5,v=Math.sin((cy*2.2+px*1.1+wx*5+wy*3)*3.2),v2=Math.sin((pz*2.6-cy*1.2+wy*6)*2.6+1),f=F3(px*5,cy*5,pz*5),
        bl=clamp((v-.8)*6,0,1),cl=clamp((v2-.62)*3,0,1)*(1-bl),or=clamp(1-Math.abs(v+.25)*22,0,1)*.9,q=(j*w+i)*4;let r=10+f*14,g=44+f*36,b=165+f*60;
        r=mix(r,60,cl);g=mix(g,170,cl);b=mix(b,235,cl);r=mix(r,246,bl);g=mix(g,248,bl);b=mix(b,255,bl);r=mix(r,240,or);g=mix(g,186,or);b=mix(b,60,or);d[q]=r;d[q+1]=g;d[q+2]=b;d[q+3]=255}}x.putImageData(im,0,0)});
  const tb=tex(bil);MAT.bille=new THREE.MeshPhysicalMaterial({map:tb,roughness:.16,metalness:0,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5,emissive:0xffffff,emissiveMap:tb,emissiveIntensity:0});
  MAT.ombre=new THREE.MeshBasicMaterial({map:tex(toile(64,64,x=>{const g=x.createRadialGradient(32,32,6,32,32,31);g.addColorStop(0,'rgba(20,10,4,.6)');g.addColorStop(.6,'rgba(20,10,4,.25)');g.addColorStop(1,'rgba(20,10,4,0)');x.fillStyle=g;x.fillRect(0,0,64,64)})),transparent:true,depthWrite:false});
  /* étoile des repères : gravée, puis dorée quand la bille est passée */
  const etoile=(plein)=>toile(128,128,x=>{x.translate(64,64);x.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?19:46;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.closePath();
    if(plein){x.fillStyle='#fff';x.fill()}else{x.strokeStyle='rgba(70,36,12,.85)';x.lineWidth=5;x.lineJoin='round';x.stroke()}});
  MAT.etoile=new THREE.MeshBasicMaterial({map:tex(etoile(false)),transparent:true,depthWrite:false});
  MAT.etoileOr=new THREE.MeshStandardMaterial({alphaMap:tex(etoile(true),0,false),transparent:true,depthWrite:false,color:lin(0xffd35a),metalness:1,roughness:.2,envMapIntensity:1.6,emissive:lin(0x7a4c00),emissiveIntensity:.8});
  /* dessus des trappes : laiton brossé, liseré rouge et blanc, deux vis */
  MAT.trappeT=tex(toile(256,256,x=>{const g=x.createLinearGradient(0,0,256,256);g.addColorStop(0,'#c99a3e');g.addColorStop(.5,'#9a6f22');g.addColorStop(1,'#be9038');x.fillStyle=g;x.fillRect(0,0,256,256);
    x.globalAlpha=.25;for(let i=0;i<70;i++){x.strokeStyle=i%2?'#fff':'#5a3a10';x.lineWidth=rnd(.5,1.5);x.beginPath();x.arc(128,128,rnd(8,120),rnd(0,TAU),rnd(0,TAU));x.stroke()}x.globalAlpha=1;
    for(let i=0;i<16;i++){x.strokeStyle=i%2?'#e8dcc4':'#b01810';x.lineWidth=20;x.beginPath();x.arc(128,128,108,i*TAU/16,(i+1)*TAU/16);x.stroke()}
    x.strokeStyle='rgba(60,36,8,.7)';x.lineWidth=3;x.beginPath();x.arc(128,128,95,0,TAU);x.stroke();
    for(const s of[-1,1]){x.fillStyle='#8a6420';x.beginPath();x.arc(128+s*58,128,11,0,TAU);x.fill();x.strokeStyle='#3a2606';x.lineWidth=3;x.beginPath();x.moveTo(128+s*58-7,128-5);x.lineTo(128+s*58+7,128+5);x.stroke()}
    x.fillStyle='rgba(60,36,8,.8)';x.font='900 84px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('!',128,134)}))}

/* ---------- le coffret ---------- */
const MH=1.75,MB=1.15,MC=.66,LEV_C=.1,LEV_P=.12;
/* place disponible pour le plateau (en unités d'écran), une fois retirés le fronton, le rappel du bas et les bandes des prénoms */
const place=()=>({aw:Vw-2*MC-2*JEU,ah:10-MH-MB-2*JEU});
function cadre(C,Rr){const T=MH,B=MB,S=MC,aw=Vw-2*S-2*JEU,ah=10-T-B-2*JEU,k=Math.min(aw/(C+2*BORD),ah/(Rr+2*BORD)),hx=(C+2*BORD)*k/2,hz=(Rr+2*BORD)*k/2,cz=(T-B)/2,ox=hx+JEU,oz=hz+JEU;
  geo={C,R:Rr,k,hx,hz,cz,ox,oz,Vw,lev:LEV_C+LEV_P,ax:Math.min(.16,Math.asin(MONTE/hx)),az:Math.min(.16,Math.asin(MONTE/hz))};pivot.position.set(0,-PROF-EP*k/2,cz);
  if(cadreG){sc.remove(cadreG);cadreG.traverse(o=>{if(o.geometry)o.geometry.dispose()})}cadreG=new THREE.Group();sc.add(cadreG);
  const c=LEV_C,li=LEV_P,e=4,x0=ox+c+li,z0=oz+c+li,haut=tas(),UP=V3(0,1,0);
  /* quatre traverses coupées d'onglet, le fil du bois dans leur longueur */
  const coin=(sx,sz,d)=>V3(sx*(x0+d),0,cz+sz*(z0+d)),uvx=v=>[v.x/9,v.z/4.5],uvz=v=>[v.z/9+.37,v.x/4.5];
  for(const[a,b,uv]of[[[-1,-1],[1,-1],uvx],[[1,1],[-1,1],uvx],[[1,-1],[1,1],uvz],[[-1,1],[-1,-1],uvz]]){const q=[coin(a[0],a[1],0),coin(b[0],b[1],0),coin(b[0],b[1],e),coin(a[0],a[1],e)];haut.quad(q[0],q[1],q[2],q[3],UP,q.map(uv))}
  const mh=new THREE.Mesh(haut.geo(),MAT.cadre);mh.receiveShadow=true;cadreG.add(mh);
  /* la lèvre du cadre, émaillée d'une couleur par côté : 0 en bas de l'image, 1 à droite, 2 en haut, 3 à gauche */
  const levre=(i,sx,sz,vert)=>{const t=tas(),a=vert?V3(sx*x0,0,cz-z0):V3(-x0,0,cz+sz*z0),b=vert?V3(sx*x0,0,cz+z0):V3(x0,0,cz+sz*z0),ai=a.clone(),bi=b.clone(),ac=a.clone(),bc=b.clone();
    if(vert){ai.x=bi.x=sx*(ox+c);ai.z+=li;bi.z-=li;ac.x=bc.x=sx*ox;ac.z+=li+c;bc.z-=li+c}else{ai.z=bi.z=cz+sz*(oz+c);ai.x+=li;bi.x-=li;ac.z=bc.z=cz+sz*oz;ac.x+=li+c;bc.x-=li+c}ac.y=bc.y=-c;
    t.quad(a,b,bi,ai,UP);t.quad(ai,bi,bc,ac,V3(vert?-sx:0,1,vert?0:-sz));const m=new THREE.Mesh(t.geo(),MAT.email[i]);m.receiveShadow=true;cadreG.add(m)};
  levre(0,0,1,false);levre(1,1,0,true);levre(2,0,-1,false);levre(3,-1,0,true);
  /* parois intérieures et fond du coffret */
  const par=tas(),bas=-PROF-EP*k-1.2;for(const[a,b,n]of[[[-ox,-oz],[ox,-oz],[0,1]],[[ox,-oz],[ox,oz],[-1,0]],[[ox,oz],[-ox,oz],[0,-1]],[[-ox,oz],[-ox,-oz],[1,0]]]){
    par.quad(V3(a[0],-c,cz+a[1]),V3(b[0],-c,cz+b[1]),V3(b[0],bas,cz+b[1]),V3(a[0],bas,cz+a[1]),V3(n[0],0,n[1]),[[0,0],[2,0],[2,.3],[0,.3]])}
  const mp=new THREE.Mesh(par.geo(),MAT.cadre);mp.receiveShadow=true;mp.castShadow=true;cadreG.add(mp);
  const f=new THREE.Mesh(new THREE.PlaneGeometry(2*ox+.2,2*oz+.2).rotateX(-Math.PI/2),MAT.fond);f.position.set(0,bas,cz);f.receiveShadow=true;cadreG.add(f);
  /* équerres en laiton vissées aux quatre coins */
  const eq=[],vis=[];for(const sx of[-1,1])for(const sz of[-1,1]){const s=new THREE.Shape(),L=.78,w=.3,d=.06,P=(a,b)=>[sx*a,-sz*b];s.moveTo(...P(d,d));for(const q of[[L,d],[L,w],[w,w],[w,L],[d,L]])s.lineTo(...P(q[0],q[1]));s.closePath();
      const g=new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2}).rotateX(-Math.PI/2);g.translate(sx*x0,.012,cz+sz*z0);eq.push(g);
      for(const[a,b]of[[L-.13,(w+d)/2],[(w+d)/2,L-.13],[(w+d)/2+.01,(w+d)/2+.01]]){const v=new THREE.CylinderGeometry(.045,.045,.02,14);v.translate(sx*(x0+a),.058,cz+sz*(z0+b));vis.push(v)}}
  const me=new THREE.Mesh(fusion(eq),MAT.equerre);me.receiveShadow=true;cadreG.add(me);cadreG.add(new THREE.Mesh(fusion(vis),MAT.laitonMat));
  /* le bois du plateau, peint une fois pour la taille de ce plateau */
  const px=pxCase(C),w=Math.round((C+2*BORD)*px),h=Math.round((Rr+2*BORD)*px);
  BASE=bois(w,h,{clair:[226,184,128],fonce:[170,116,64],planches:4,cernes:6,ondule:1.5,fw:[4,2],ff:[30,110],ft:[9,3]});if(BASEN)BASEN.dispose();BASEN=tex(relief(BASE,1.6),0,false);
  return geo}
const pxCase=C=>Math.min(190,Math.floor(2048/(C+2*BORD)));

/* ---------- le dessus d'un plateau, peint : bois, ombres de contact, tracé pyrogravé ---------- */
function peint(niv){const C=niv.C,Rr=niv.R,px=pxCase(C),w=BASE.width,h=BASE.height;
  return toile(w,h,x=>{x.drawImage(BASE,0,0);const cases=()=>x.setTransform(px,0,0,px,BORD*px,BORD*px),plat=()=>x.setTransform(1,0,0,1,0,0);
    /* tapis de feutre sous le QR code de la salle d'attente */
    if(niv.x0){cases();const a=.16,b=niv.x0-WM/2-.16;x.fillStyle='#1d5236';x.beginPath();x.roundRect(a,a,b-a,Rr-2*a,.12);x.fill();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=.05;x.stroke();x.strokeStyle='#caa24a';x.lineWidth=.022;x.beginPath();x.roundRect(a+.07,a+.07,b-a-.14,Rr-2*a-.14,.08);x.stroke()}
    /* ombres de contact au pied des baguettes, des plots et de la bordure */
    for(const[flou,alpha,ep]of[[.17,.4,.09],[.045,.5,.015]]){const o=toile(w>>1,h>>1,y=>{y.fillStyle='#fff';y.fillRect(0,0,w,h);y.setTransform(px/2,0,0,px/2,BORD*px/2,BORD*px/2);y.strokeStyle=y.fillStyle='#000';y.lineCap='round';y.lineWidth=WM+ep*2;
        for(const m of niv.murs){y.beginPath();y.moveTo(m.x1,m.z1);y.lineTo(m.x2,m.z2);y.stroke()}for(const p of niv.plots){y.beginPath();y.arc(p.x,p.z,RP+ep,0,TAU);y.fill()}y.lineCap='butt';y.lineWidth=2*(BORD+WM/2+ep);y.strokeRect(-BORD,-BORD,C+2*BORD,Rr+2*BORD)});
      plat();x.filter=`blur(${(flou*px).toFixed(1)}px)`;x.globalCompositeOperation='multiply';x.globalAlpha=alpha;x.drawImage(o,0,0,w,h);x.filter='none';x.globalAlpha=1;x.globalCompositeOperation='source-over'}
    cases();x.globalCompositeOperation='multiply';const BRUN='rgba(104,58,24,.9)';x.strokeStyle=BRUN;x.fillStyle=BRUN;x.lineCap='round';x.lineJoin='round';
    /* filet décoratif le long de la bordure */
    x.lineWidth=.014;x.strokeRect(WM/2+.07,WM/2+.07,C-WM-.14,Rr-WM-.14);
    /* le chemin, en pointillés brûlés au fer, avec des chevrons dans les lignes droites */
    const r=niv.route,n=r.length;x.lineWidth=.042;x.setLineDash([.15,.13]);x.beginPath();x.moveTo(r[0].x,r[0].z);for(let i=1;i<n-1;i++)x.quadraticCurveTo(r[i].x,r[i].z,(r[i].x+r[i+1].x)/2,(r[i].z+r[i+1].z)/2);x.lineTo(r[n-1].x,r[n-1].z);x.stroke();x.setLineDash([]);
    x.lineWidth=.045;for(let i=2;i<n-2;i+=2){const dx=r[i+1].x-r[i-1].x,dz=r[i+1].z-r[i-1].z,l=Math.hypot(dx,dz);if(l<1.9)continue;const a=Math.atan2(dz,dx);x.save();x.translate(r[i].x,r[i].z);x.rotate(a);x.beginPath();x.moveTo(-.09,-.14);x.lineTo(.05,0);x.lineTo(-.09,.14);x.stroke();x.restore()}
    /* départ : deux cercles et une rose des vents */
    const d=niv.depart;x.lineWidth=.03;x.beginPath();x.arc(d.x,d.z,.3,0,TAU);x.stroke();x.lineWidth=.014;x.beginPath();x.arc(d.x,d.z,.25,0,TAU);x.stroke();for(let i=0;i<8;i++){const a=i*TAU/8;x.beginPath();x.moveTo(d.x+Math.cos(a)*.25,d.z+Math.sin(a)*.25);x.lineTo(d.x+Math.cos(a)*(i%2?.2:.13),d.z+Math.sin(a)*(i%2?.2:.13));x.stroke()}
    /* arrivée : une couronne de points autour de la coupelle */
    const b=niv.but;for(let i=0;i<20;i++){const a=i*TAU/20;x.beginPath();x.arc(b.x+Math.cos(a)*(b.r+.13),b.z+Math.sin(a)*(b.r+.13),.017,0,TAU);x.fill()}
    /* bord des trous : le bois noirci, avec une arête claire du côté de la lumière */
    for(const t of niv.trous){const g=x.createRadialGradient(t.x,t.z,t.r-.005,t.x,t.z,t.r+.075);g.addColorStop(0,'rgba(52,26,8,.95)');g.addColorStop(.35,'rgba(90,50,20,.5)');g.addColorStop(1,'rgba(120,70,30,0)');x.fillStyle=g;x.beginPath();x.arc(t.x,t.z,t.r+.08,0,TAU);x.fill()}
    x.globalCompositeOperation='screen';x.strokeStyle='rgba(255,226,170,.5)';x.lineWidth=.016;for(const t of niv.trous){x.beginPath();x.arc(t.x,t.z,t.r+.012,.35,2.1);x.stroke()}
    x.globalCompositeOperation='source-over';plat()})}

/* ---------- un plateau complet ---------- */
function construit(niv){const C=niv.C,Rr=niv.R,k=geo.k,g=new THREE.Group(),inn=new THREE.Group(),jet=[];g.add(inn);inn.position.set(-C/2,0,-Rr/2);g.scale.setScalar(k);
  const aj=(geom,mat,ombre=true,recoit=true)=>{const m=new THREE.Mesh(geom,mat);m.castShadow=ombre;m.receiveShadow=recoit;inn.add(m);jet.push(geom);return m};
  /* le dessus, percé */
  const sh=new THREE.Shape();sh.moveTo(-BORD,BORD);sh.lineTo(C+BORD,BORD);sh.lineTo(C+BORD,-Rr-BORD);sh.lineTo(-BORD,-Rr-BORD);sh.closePath();
  for(const t of niv.trous){const p=new THREE.Path();p.absarc(t.x,-t.z,t.r,0,TAU,true);sh.holes.push(p)}{const p=new THREE.Path();p.absarc(niv.but.x,-niv.but.z,niv.but.r-.012,0,TAU,true);sh.holes.push(p)}
  const gd=new THREE.ShapeGeometry(sh,26).rotateX(-Math.PI/2),pos=gd.attributes.position,uv=gd.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+BORD)/(C+2*BORD),1-(pos.getZ(i)+BORD)/(Rr+2*BORD));
  const carte=tex(peint(niv)),md=new THREE.MeshPhysicalMaterial({map:carte,normalMap:BASEN,normalScale:new THREE.Vector2(.35,.35),roughness:.48,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:.42,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide});
  aj(gd,md,true,true);jet.push(carte,md);
  /* chants du plateau */
  {const t=tas(),a=-BORD,b=C+BORD,c=-BORD,d=Rr+BORD,y=-EP/2;for(const[p,q,n]of[[[a,c],[b,c],[0,-1]],[[b,c],[b,d],[1,0]],[[b,d],[a,d],[0,1]],[[a,d],[a,c],[-1,0]]])t.quad(V3(p[0],0,p[1]),V3(q[0],0,q[1]),V3(q[0],y,q[1]),V3(p[0],y,p[1]),V3(n[0],0,n[1]),[[0,1],[4,1],[4,0],[0,0]]);aj(t.geo(),MAT.chant,true,false)}
  /* bordure et baguettes */
  {const t=tas(),tb=BORD+WM/2,sec=[[0,0],[0,HB-.02],[.02,HB],[tb-.035,HB],[tb,HB-.035],[tb,0]],L1=C+2*BORD,L2=Rr+2*BORD;
    baguette(t,-BORD,-BORD,C+BORD,-BORD,sec,true);baguette(t,C+BORD,-BORD,C+BORD,Rr+BORD,sec,true);baguette(t,C+BORD,Rr+BORD,-BORD,Rr+BORD,sec,true);baguette(t,-BORD,Rr+BORD,-BORD,-BORD,sec,true);aj(t.geo(),MAT.cadre)}
  {const t=tas(),w=WM/2,ch=.028,sec=[[-w,0],[-w,HM-ch],[-w+ch,HM],[w-ch,HM],[w,HM-ch],[w,0]];for(const m of niv.murs)baguette(t,m.x1,m.z1,m.x2,m.z2,sec,false);if(niv.murs.length)aj(t.geo(),MAT.bag)}
  /* plots tournés, coiffés d'un clou de laiton */
  if(niv.plots.length){const prof=[[.0001,0],[RP,0],[RP,HP-.05],[RP-.022,HP],[.0001,HP]].map(q=>new THREE.Vector2(q[0],q[1])),L=[],Cl=[];
    for(const p of niv.plots){const a=new THREE.LatheGeometry(prof,18);a.translate(p.x,0,p.z);L.push(a);const c=new THREE.SphereGeometry(.042,12,5,0,TAU,0,Math.PI/2);c.scale(1,.5,1);c.translate(p.x,HP-.002,p.z);Cl.push(c)}
    aj(fusion(L),MAT.plot);aj(fusion(Cl),MAT.laiton,false)}
  /* trous : paroi sombre et fond noir */
  {const L=[],F=[],pr=EP*.84;for(const t of niv.trous){const c=new THREE.CylinderGeometry(t.r,t.r,pr,30,1,true);c.translate(t.x,-pr/2,t.z);L.push(c);const f=new THREE.CircleGeometry(t.r,24).rotateX(-Math.PI/2);f.translate(t.x,-pr,t.z);F.push(f)}
    if(L.length){aj(fusion(L),MAT.paroi,false,true);aj(fusion(F),MAT.noir,false,false)}}
  /* arrivée : coupelle de laiton à fond de feutre */
  {const b=niv.but,r=b.r,prof=[[r+.085,.002],[r+.06,.034],[r+.005,.04],[r-.03,.02],[r-.05,-.03],[r-.075,-.118],[.0001,-.125]].map(q=>new THREE.Vector2(q[0],q[1])),c=new THREE.LatheGeometry(prof,44);c.translate(b.x,0,b.z);
    const m=aj(c,MAT.laiton,false,true);m.material=MAT.laiton.clone();m.material.side=THREE.DoubleSide;jet.push(m.material);const f=new THREE.CircleGeometry(r-.07,32).rotateX(-Math.PI/2);f.translate(b.x,-.114,b.z);aj(f,MAT.feutre,false,true)}
  /* trappes : un couvercle de laiton sur charnière, qui bascule dans le trou */
  const trappes=[];for(const t of niv.trous){if(!t.trappe)continue;const ch=new THREE.Group();ch.position.set(t.x-t.r,-.014,t.z);inn.add(ch);const gc=new THREE.CylinderGeometry(t.r-.008,t.r-.008,.024,36);gc.translate(t.r,-.012,0);
    const mt=new THREE.MeshStandardMaterial({map:MAT.trappeT,metalness:.35,roughness:.5,envMapIntensity:.5,emissive:lin(0xff2a10),emissiveIntensity:0}),m=new THREE.Mesh(gc,[MAT.laitonMat,mt,MAT.laitonMat]);m.receiveShadow=true;ch.add(m);jet.push(gc,mt);trappes.push({t,ch,mt})}
  /* repères : anneau de laiton incrusté et étoile */
  const reperes=niv.reperes.map(p=>{const a=new THREE.RingGeometry(.235,.29,44).rotateX(-Math.PI/2);a.translate(p.x,.004,p.z);const an=aj(a,MAT.laitonMat,false,true),me=new THREE.Mesh(new THREE.PlaneGeometry(.44,.44).rotateX(-Math.PI/2),MAT.etoile);me.position.set(p.x,.005,p.z);inn.add(me);jet.push(me.geometry);return{an,me,ok:false}});
  /* la bille et son ombre de contact */
  const bille=new THREE.Mesh(new THREE.SphereGeometry(RB,48,32),MAT.bille);bille.castShadow=true;bille.receiveShadow=true;bille.visible=false;inn.add(bille);jet.push(bille.geometry);
  const ombre=new THREE.Mesh(new THREE.PlaneGeometry(RB*3.1,RB*3.1).rotateX(-Math.PI/2),MAT.ombre);ombre.visible=false;inn.add(ombre);jet.push(ombre.geometry);
  const axe=V3(),qt=new THREE.Quaternion(),v=V3();
  return{g,inn,niv,bille,trappes,reperes,
    /* place la bille (x, z en cases ; y = hauteur de son centre) */
    pose(x,z,y,vis,ech=1){bille.visible=vis;bille.position.set(x,y,z);bille.scale.setScalar(ech);ombre.visible=vis&&y>RB*.55&&y<RB*1.6&&noirV<.5;ombre.position.set(x+.02,.006,z+.02);ombre.material.opacity=clamp(1.6-y/RB,0,1)},
    roule(dx,dz){const l=Math.hypot(dx,dz);if(l<1e-6)return;axe.set(dz/l,0,-dx/l);qt.setFromAxisAngle(axe,l/RB);bille.quaternion.premultiply(qt)},
    trappe(i,ouv,alerte){const o=trappes[i];o.ch.rotation.z=-ouv*1.5;o.mt.emissiveIntensity=alerte},
    repere(i,ok){const o=reperes[i];if(o.ok===ok)return;o.ok=ok;o.me.material=ok?MAT.etoileOr:MAT.etoile;o.an.material=ok?MAT.or:MAT.laitonMat},
    /* position à l'écran (en pixels du canvas) d'un point du plateau */
    ecr(x,z,y=0){v.set(x,y,z);inn.localToWorld(v);v.project(cam);return[(v.x+1)/2*Wc,(1-v.y)/2*Hc]},
    monde(x,z,y=0){v.set(x,y,z);inn.localToWorld(v);return v},
    jette(){for(const o of jet)o.dispose()}}}

function monte(f,dessus){f.g.position.y=(dessus?1:-1)*EP*geo.k/2;f.g.rotation.x=dessus?0:Math.PI}
/* installe un plateau tout de suite, sans effet */
function pose(niv){for(const f of[face,dessous])if(f){pivot.remove(f.g);f.jette()}dessous=null;flip=null;face=construit(niv);monte(face,true);pivot.add(face.g);pivot.rotation.set(0,0,0);return face}
/* construit le plateau suivant au dos, puis retourne le tout ; rend le nouveau plateau */
function retourne(niv,duree,fin){if(!face)return pose(niv);if(dessous){pivot.remove(face.g);face.jette();face=dessous;monte(face,true)}dessous=construit(niv);monte(dessous,false);pivot.add(dessous.g);flip={t:0,d:duree,fin};return dessous}
let incl=[0,0];
function incline(tx,tz){incl=[tx,tz]}
function anime(dt){let a=0;if(flip){flip.t+=dt;const q=clamp(flip.t/flip.d,0,1),e=q<.5?4*q*q*q:1-Math.pow(-2*q+2,3)/2;a=e*Math.PI+Math.sin(q*Math.PI)*0;
    if(q>=1){const f=flip.fin;flip=null;pivot.remove(face.g);face.jette();face=dessous;dessous=null;monte(face,true);a=0;if(f)f()}}
  pivot.rotation.set(incl[1]*geo.az+a,0,-incl[0]*geo.ax);
  if(face)face.bille.castShadow=noirV<=0;if(noirV>0&&face&&face.bille.visible){pivot.updateMatrixWorld(true);const p=face.monde(face.bille.position.x,face.bille.position.z,face.bille.position.y+.75);lanterne.position.copy(p)}
  etincellesMaj(dt)}
const enRetournement=()=>!!flip;

/* panne de courant : 0 = plein jour, 1 = seule la lanterne de la bille éclaire */
function noir(v){v=clamp(v,0,1);if(v===noirV)return;const avant=noirV>0;noirV=v;cle.intensity=mix(2.0,.0,v);hemi.intensity=mix(.58,.03,v);lanterne.intensity=v*2.6;MAT.bille.emissiveIntensity=v*.5;lanterne.distance=4.6*geo.k;
  if((v>0)!==avant){lanterne.visible=v>0;sc.environment=v>0?envS:envC}}

/* ---------- étincelles de laiton quand la bille tombe dans la coupelle ---------- */
let etin=null;const NE=90;
function etincellesInit(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(NE*3),3));
  const m=new THREE.PointsMaterial({size:.16,map:tex(toile(32,32,x=>{const gr=x.createRadialGradient(16,16,0,16,16,15);gr.addColorStop(0,'#fff8d8');gr.addColorStop(.4,'#ffd25a');gr.addColorStop(1,'rgba(255,170,40,0)');x.fillStyle=gr;x.fillRect(0,0,32,32)})),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.visible=false;sc.add(p);etin={p,g,m,v:new Float32Array(NE*3),t:9}}
function etincelles(x,z){if(!face)return;const w=face.monde(x,z,.1).clone(),a=etin.g.attributes.position.array;for(let i=0;i<NE;i++){const an=Math.random()*TAU,vi=rnd(.6,3.2);a[i*3]=w.x;a[i*3+1]=w.y;a[i*3+2]=w.z;etin.v[i*3]=Math.cos(an)*vi;etin.v[i*3+1]=rnd(2,6);etin.v[i*3+2]=Math.sin(an)*vi}
  etin.t=0;etin.p.visible=true;etin.g.attributes.position.needsUpdate=true}
function etincellesMaj(dt){if(!etin.p.visible)return;etin.t+=dt;if(etin.t>1.3){etin.p.visible=false;return}const a=etin.g.attributes.position.array,v=etin.v;for(let i=0;i<NE;i++){v[i*3+1]-=9*dt;a[i*3]+=v[i*3]*dt;a[i*3+1]+=v[i*3+1]*dt;a[i*3+2]+=v[i*3+2]*dt}
  etin.g.attributes.position.needsUpdate=true;etin.m.opacity=clamp(1.3-etin.t,0,1)}

/* petite bille dessinée à plat, pour les textes (billes de réserve) */
function icone(t){return toile(t,t,x=>{const c=t/2,g=x.createRadialGradient(c*.75,c*.7,t*.05,c,c,c*.96);g.addColorStop(0,'#8fc0ff');g.addColorStop(.35,'#2c6be0');g.addColorStop(.8,'#123a9a');g.addColorStop(1,'#0a1f5a');x.fillStyle=g;x.beginPath();x.arc(c,c,c*.94,0,TAU);x.fill();
  x.save();x.beginPath();x.arc(c,c,c*.94,0,TAU);x.clip();x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=t*.09;x.beginPath();x.moveTo(-t*.1,t*.75);x.bezierCurveTo(t*.3,t*.35,t*.6,t*.95,t*1.1,t*.4);x.stroke();x.strokeStyle='rgba(240,190,70,.9)';x.lineWidth=t*.03;x.beginPath();x.moveTo(-t*.1,t*.9);x.bezierCurveTo(t*.35,t*.5,t*.6,t*1.08,t*1.1,t*.56);x.stroke();x.restore();
  const h=x.createRadialGradient(c*.68,c*.6,0,c*.68,c*.6,c*.4);h.addColorStop(0,'rgba(255,255,255,.95)');h.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=h;x.beginPath();x.arc(c*.68,c*.6,c*.4,0,TAU);x.fill()})}

/* position à l'écran d'un point du plateau quand il est à plat (pour poser le QR code sur le feutre) */
function repos(x,z){const f=HC/(HC+PROF),un=Hc/10;return[Wc/2+(x-geo.C/2)*geo.k*f*un,Hc/2+(geo.cz+(z-geo.R/2)*geo.k)*f*un]}
const rendu=()=>R.render(sc,cam);
return{init,taille,finesse,place,cadre,repos,pose,retourne,incline,anime,noir,etincelles,rendu,icone,enRetournement,COTES,HC,get geo(){return geo},get face(){return face},get suivant(){return dessous||face},get cam(){return cam}}})();
