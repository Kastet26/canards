/* Le décor vu de dessus : une scène de théâtre en bois ciré, un micro posé au milieu d'une couronne d'ampoules.
   La couronne sert de compte à rebours, puis d'applaudimètre. */
const SCENE=(()=>{
const TAU=Math.PI*2,HM=9,CY=.585,N=48,R1=2.12,lin=h=>new THREE.Color(h).convertSRGBToLinear(),rnd=(a,b)=>a+Math.random()*(b-a);
const R=new THREE.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,powerPreference:'high-performance'});
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.physicallyCorrectLights=true;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(20,1,1,60);cam.position.set(0,HM/2/Math.tan(10*Math.PI/180),0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
const tex=(cv,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};
/* reflets : une salle sombre avec quelques projecteurs chauds */
{const t=tex(toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#4a3a3c');g.addColorStop(.5,'#1a0e12');g.addColorStop(1,'#080405');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(const[a,b,l,e,k]of[[40,10,110,26,'#fff'],[230,34,60,20,'#ffdca8'],[360,14,100,22,'#fff1dc'],[150,70,30,30,'#ff9ab0']]){x.fillStyle=k;x.fillRect(a,b,l,e)}}));t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
/* plancher : lames de chêne ciré, joints et têtes de vis */
const relief=toile(2048,1024,(x,w,h)=>{x.fillStyle='#999';x.fillRect(0,0,w,h)}),bx=relief.getContext('2d');
const bois=toile(2048,1024,(x,w,h)=>{const n=9,e=h/n;for(let j=0;j<n;j++){let a=-rnd(0,500);const y=j*e;while(a<w){const l=rnd(620,1050),c=rnd(0,1);x.fillStyle=`hsl(${20+c*7},${46+c*8}%,${21+c*9}%)`;x.fillRect(a,y,l,e);
    x.save();x.beginPath();x.rect(a,y,l,e);x.clip();const cy=y+rnd(.2,.8)*e;
    for(let k=0;k<44;k++){const o=(k-22)*rnd(2.4,3.6),v=rnd(6,16),q=a+l*rnd(.3,.7);x.strokeStyle=k%3?`rgba(20,7,2,${rnd(.08,.3)})`:`rgba(255,190,120,${rnd(.03,.09)})`;x.lineWidth=rnd(.6,2);x.beginPath();x.moveTo(a,cy+o);x.bezierCurveTo(q-l*.25,cy+o,q-l*.1,cy+o*1.5+Math.sign(o)*v,q,cy+o*1.5+Math.sign(o)*v);x.bezierCurveTo(q+l*.1,cy+o*1.5+Math.sign(o)*v,q+l*.25,cy+o,a+l,cy+o*.9);x.stroke()}
    x.restore();x.fillStyle='rgba(8,2,1,.85)';x.fillRect(a+l-2,y,3,e);bx.fillStyle='#111';bx.fillRect(a+l-2,y,4,e);
    for(const s of[.2,.8])for(const f of[14,-16]){x.fillStyle='#0e0605';x.beginPath();x.arc(a+(f>0?f:l+f),y+e*s,4,0,TAU);x.fill();x.fillStyle='rgba(255,210,160,.35)';x.beginPath();x.arc(a+(f>0?f:l+f)-1,y+e*s-1,1.6,0,TAU);x.fill()}
    a+=l}
  x.fillStyle='rgba(8,2,1,.9)';x.fillRect(0,y,w,3);bx.fillStyle='#111';bx.fillRect(0,y,w,4)}});
const boisT=tex(bois),relT=tex(relief,false);for(const t of[boisT,relT]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.15,1.22)}
const sol=new THREE.Mesh(new THREE.PlaneGeometry(20.7,11),new THREE.MeshStandardMaterial({map:boisT,bumpMap:relT,bumpScale:.02,roughness:.42,envMapIntensity:.35}));sol.rotation.x=-Math.PI/2;sol.receiveShadow=true;sc.add(sol);
/* tapis rond de velours rouge, liseré doré */
const tapisT=tex(toile(1024,1024,(x,w)=>{const c=w/2;x.fillStyle='#6d0f24';x.beginPath();x.arc(c,c,c,0,TAU);x.fill();for(let i=0;i<26000;i++){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*c;x.fillStyle=Math.random()<.5?'rgba(255,120,140,.10)':'rgba(20,0,6,.16)';x.fillRect(c+Math.cos(a)*r,c+Math.sin(a)*r,2.4,2.4)}
  x.strokeStyle='#c99236';x.lineWidth=7;for(const r of[.655,.625]){x.beginPath();x.arc(c,c,c*r,0,TAU);x.stroke()}x.fillStyle='#c99236';for(let i=0;i<40;i++){const a=i/40*TAU;x.beginPath();x.arc(c+Math.cos(a)*c*.64,c+Math.sin(a)*c*.64,4.5,0,TAU);x.fill()}}));
const tapis=new THREE.Mesh(new THREE.CircleGeometry(R1+.02,96),new THREE.MeshStandardMaterial({map:tapisT,roughness:.95,envMapIntensity:.15}));tapis.rotation.x=-Math.PI/2;tapis.position.y=.02;tapis.receiveShadow=true;sc.add(tapis);
/* la couronne : gorge laquée entre deux joncs de laiton, une ampoule par graduation */
const laiton=new THREE.MeshStandardMaterial({color:lin('#d9a441'),metalness:1,roughness:.24,envMapIntensity:1.5}),laque=new THREE.MeshPhysicalMaterial({color:lin('#4a0716'),roughness:.35,clearcoat:.8,envMapIntensity:.7});
const prof=(L,m)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(L.map(p=>new THREE.Vector2(p[0],p[1])),160),m);o.castShadow=o.receiveShadow=true;sc.add(o)};
prof([[R1,.02],[R1,.16],[R1+.42,.16],[R1+.42,0]],laque);for(const r of[R1,R1+.42]){const t=new THREE.Mesh(new THREE.TorusGeometry(r,.055,14,160),laiton);t.rotation.x=Math.PI/2;t.position.y=.16;t.castShadow=true;sc.add(t)}
const amp=new THREE.InstancedMesh(new THREE.SphereGeometry(.088,18,12),new THREE.MeshBasicMaterial({toneMapped:false}),N),doui=new THREE.InstancedMesh(new THREE.CylinderGeometry(.105,.115,.05,20),laiton,N);
const haloT=tex(toile(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.16,'rgba(255,255,255,.42)');g.addColorStop(.45,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}));
const halo=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.05,1.05).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:haloT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),N);
{const m=new THREE.Matrix4();for(let i=0;i<N;i++){const a=i/N*TAU-Math.PI/2,x=Math.cos(a)*(R1+.21),z=Math.sin(a)*(R1+.21);m.makeTranslation(x,.24,z);amp.setMatrixAt(i,m);m.makeTranslation(x,.18,z);doui.setMatrixAt(i,m);m.makeTranslation(x,.36,z);halo.setMatrixAt(i,m);amp.setColorAt(i,lin('#fff'));halo.setColorAt(i,lin('#fff'))}sc.add(amp,doui,halo);amp.frustumCulled=halo.frustumCulled=doui.frustumCulled=false}
/* le micro : grille d'acier tressé, bague, manche noir satiné, câble qui serpente */
const micro=new THREE.Group();{
  const gr=toile(256,256,(x,w)=>{x.fillStyle='#050505';x.fillRect(0,0,w,w);x.lineWidth=11;for(let i=-256;i<512;i+=32){x.strokeStyle='#e8e8e8';x.beginPath();x.moveTo(i,0);x.lineTo(i+256,256);x.stroke();x.strokeStyle='#a8a8a8';x.beginPath();x.moveTo(i+256,0);x.lineTo(i,256);x.stroke()}}),g1=tex(gr),g2=tex(gr,false);for(const t of[g1,g2]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(9,5)}
  const tete=new THREE.Mesh(new THREE.SphereGeometry(.5,64,40),new THREE.MeshStandardMaterial({map:g1,bumpMap:g2,bumpScale:.03,metalness:.9,roughness:.3,envMapIntensity:1.7}));tete.rotation.z=Math.PI/2;tete.scale.set(1,1.08,1);
  const chrome=new THREE.MeshStandardMaterial({color:lin('#dfe3e8'),metalness:1,roughness:.16,envMapIntensity:1.6}),noir=new THREE.MeshPhysicalMaterial({color:lin('#1b1b20'),metalness:.5,roughness:.36,clearcoat:.35,envMapIntensity:1.1});
  const tour=(L,m)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(L.map(p=>new THREE.Vector2(p[0],p[1])),64),m);o.rotation.z=-Math.PI/2;return o};
  const bague=tour([[.44,-.09],[.525,-.075],[.535,0],[.525,.075],[.44,.09]],chrome),corps=tour([[0,-3.02],[.2,-3.02],[.215,-2.96],[.23,-2.5],[.3,-1.2],[.37,-.72],[.41,-.42],[.43,-.3]],noir),col=tour([[.4,-.5],[.432,-.47],[.438,-.34],[.42,-.3]],chrome),bout=tour([[.05,-3.3],[.13,-3.28],[.15,-3.02],[.12,-3]],chrome);
  const inter=new THREE.Mesh(new THREE.BoxGeometry(.34,.07,.13),chrome);inter.position.set(-1.35,.3,0);micro.add(tete,bague,corps,col,bout,inter);
  micro.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});const ang=.62;micro.rotation.y=ang;micro.position.set(1.12,.56,-.8);sc.add(micro);
  const v=(x,z,y=.09)=>new THREE.Vector3(x,y,z),q=new THREE.Vector3(-3.25,-.02,0).applyAxisAngle(new THREE.Vector3(0,1,0),ang).add(micro.position),q2=new THREE.Vector3(-3.6,-.18,0).applyAxisAngle(new THREE.Vector3(0,1,0),ang).add(micro.position);
  const cable=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([q,q2,v(-2.35,1.75,.3),v(-3.4,2.1),v(-4.3,1.3),v(-3.7,.3),v(-2.95,.9,.12),v(-3.5,2.3,.24),v(-5.2,3.1),v(-7.2,2.3),v(-9.6,2.9)]),260,.062,12),new THREE.MeshStandardMaterial({color:lin('#141416'),roughness:.55}));cable.castShadow=true;sc.add(cable)}
/* éclairage : une douche chaude qui porte les ombres et quatre projecteurs de couleur qui balaient le plancher */
sc.add(new THREE.AmbientLight(lin('#ffd9c0'),.35));
const cle=new THREE.SpotLight(lin('#ffe2b8'),900,40,.36,.75,2);cle.position.set(3.4,14,-4);cle.castShadow=true;cle.shadow.mapSize.set(2048,2048);cle.shadow.bias=-.0004;cle.shadow.radius=5;cle.shadow.camera.near=6;cle.shadow.camera.far=24;sc.add(cle,cle.target);
const POUR=['#ff3d6e','#ffb02e','#7a4dff','#22c3e6'],poursuites=POUR.map((h,i)=>{const s=new THREE.SpotLight(lin(h),700,40,.13,.55,2);s.position.set(i%2?6:-6,12,i<2?-5:5);sc.add(s,s.target);return s});
let W=0,H=0,larg=14,fin=1;
function taille(w,h){W=w;H=h;R.setPixelRatio(fin);R.setSize(w,h,false);cam.aspect=w/h;/* la couronne est un peu plus bas que le milieu : le grand panneau occupe le haut */cam.setViewOffset(w,h,0,-h*(CY-.5),w,h);larg=HM*w/h;sol.scale.x=Math.max(1,larg/20.5)}
/* ordinateur modeste : on calcule le décor moins finement, les textes et la vidéo restent nets */
function allege(){if(fin>.5){fin=Math.max(.5,fin-.17);R.setPixelRatio(fin);R.setSize(W,H,false)}}
const c1=new THREE.Color(),eteint=lin('#3a2412'),niv=new Float32Array(N);
/* f(i) : lumière voulue de l'ampoule i (0 à 1) ; teinte : sa couleur */
function rend(T,dt,f,teinte,fete){const base=lin(teinte);
  for(let i=0;i<N;i++){const v=f(i);niv[i]+=(v-niv[i])*Math.min(1,dt*(v>niv[i]?18:7));c1.copy(eteint).lerp(base,niv[i]);amp.setColorAt(i,c1);c1.copy(base).multiplyScalar(niv[i]*.85);halo.setColorAt(i,c1)}
  amp.instanceColor.needsUpdate=halo.instanceColor.needsUpdate=true;
  poursuites.forEach((s,i)=>{const a=T*(.24+.05*i)*(i%2?-1:1)*(fete?1.9:1)+i*1.6;s.target.position.set(Math.cos(a)*larg*.36,0,Math.sin(a*1.3+i)*3.1);s.intensity=(fete?1050:640)*(.85+.15*Math.sin(T*2+i))});
  R.render(sc,cam)}
return{N,CY,rend,taille,allege,get rayon(){return(R1+.48)/HM}};
})();
