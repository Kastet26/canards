/* Aquarium sous un plancher de verre : décor animé pour vidéoprojecteur au sol. Aucun jeu, aucune saisie.
   Le bassin est profond (perspective réelle) : sable ondulé, rochers, coraux, algues, rayons de lumière et reflets dansants,
   un banc de sardines, des poissons de récif, un mérou, une raie manta et une tortue qui passent de temps en temps. */
{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);
let graine=11;const rr=()=>{graine=(graine*16807)%2147483647;return(graine-1)/2147483646},rb=(a,b)=>a+rr()*(b-a);
const cadreOn=new URLSearchParams(location.search).get('cadre')!=='0';

/* ---------- rendu ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const sc=new THREE.Scene(),Lw=10,H=14,PROF=5,cam=new THREE.PerspectiveCamera(40,1,1,60);cam.up.set(0,0,-1);let Ww=10;
const EAU=lin(0x0a7ea4);sc.background=EAU;const UEAU={value:lin(0x0a6f8e)};
const LUM=V3(.36,1,-.26).normalize();
sc.add(new THREE.HemisphereLight(lin(0xa8e4ff),lin(0x3a6a60),.55));
const soleil=new THREE.DirectionalLight(lin(0xfff6e6),2.3);soleil.position.copy(LUM).multiplyScalar(30);soleil.castShadow=true;soleil.shadow.mapSize.set(2048,2048);soleil.shadow.bias=-.0005;soleil.shadow.normalBias=.03;sc.add(soleil);
const tex=(cv,rep,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t},
  toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffffff');g.addColorStop(.3,'#9fe0ee');g.addColorStop(.55,'#2a8aa0');g.addColorStop(1,'#0c3a48');x.fillStyle=g;x.fillRect(0,0,w,h)});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
function relief(cv,k){const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data,o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d'),im=x.createImageData(w,h),d=im.data,L=i=>(src[i*4]*.3+src[i*4+1]*.59+src[i*4+2]*.11)/255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=L(j*w+(i+1)%w)-L(j*w+(i-1+w)%w),b=L(((j+1)%h)*w+i)-L(((j-1+h)%h)*w+i),nx=-a*k,ny=-b*k,l=Math.hypot(nx,ny,1),q=(j*w+i)*4;d[q]=(nx/l*.5+.5)*255;d[q+1]=(-ny/l*.5+.5)*255;d[q+2]=(1/l*.5+.5)*255;d[q+3]=255}
  x.putImageData(im,0,0);return o}
const VN=(()=>{const P=new Float32Array(65536).map(()=>Math.random());return(x,y,per)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),g=(a,b)=>P[(((b%per)+per)%per)*256+(((a%per)+per)%per)];
  return mix(mix(g(xi,yi),g(xi+1,yi),u),mix(g(xi,yi+1),g(xi+1,yi+1),u),v)}})();
const fbm=(x,y,per,o=4)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*VN(x*f,y*f,per*f);f*=2;a*=.5}return s};
const H3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)},
  N3=(x,y,z)=>{const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf),h=(i,j,k)=>H3(xi+i,yi+j,zi+k);
    return mix(mix(mix(h(0,0,0),h(1,0,0),u),mix(h(0,1,0),h(1,1,0),u),v),mix(mix(h(0,0,1),h(1,0,1),u),mix(h(0,1,1),h(1,1,1),u),v),w)},
  F3=(x,y,z)=>N3(x,y,z)*.5+N3(x*2.1,y*2.1,z*2.1)*.27+N3(x*4.3,y*4.3,z*4.3)*.14;

/* ---------- l'eau : reflets dansants (caustiques), ondulation des poissons, balancement des algues ---------- */
const UT={value:0};
const CAUS=`vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float vor(vec2 p,float t){vec2 i=floor(p),f=fract(p);float d1=9.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=h2(i+g);o=.5+.42*sin(t+6.2831*o);float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return d2-d1;}
float caus(vec2 p,float t){p+=.32*vec2(sin(p.y*1.3+t*.5),sin(p.x*1.1-t*.4));float a=vor(p,t*.55),b=vor(p*1.63+3.1,t*.75);return pow(1.-smoothstep(0.,.2,a),2.2)*.75+pow(1.-smoothstep(0.,.15,b),2.2)*.45;}
`;
function eau(m,o={}){const c=o.c??1,ond=o.ond||0,alg=o.alg||0,lon=o.lon||1,vit=o.vit||6,f=v=>v.toFixed(3);
  m.onBeforeCompile=s=>{s.uniforms.uT=UT;s.uniforms.uEau=UEAU;
    s.vertexShader='uniform float uT;\nvarying vec3 vWP;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(position);float ph=0.;
#ifdef USE_INSTANCING
ph=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7;
#endif
${ond?`{float zz=position.z/${f(lon)};transformed.x+=sin(zz*3.2-uT*${f(vit)}+ph)*${f(ond*lon)}*.2*(1.-smoothstep(-1.3,.7,zz));}`:''}
${alg?`{float hh=max(position.y,0.);transformed.x+=sin(uT*1.1+ph+hh*1.7)*hh*hh*${f(alg)};transformed.z+=cos(uT*.9+ph*1.3+hh*1.2)*hh*hh*${f(alg*.7)};}`:''}`)
      .replace('#include <project_vertex>',`#include <project_vertex>
{vec4 w=vec4(transformed,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
vWP=(modelMatrix*w).xyz;}`);
    s.fragmentShader='uniform float uT;uniform vec3 uEau;\nvarying vec3 vWP;\n'+CAUS+s.fragmentShader.replace('#include <output_fragment>',`outgoingLight+=diffuseColor.rgb*caus(vWP.xz*1.2+vWP.y*.12,uT)*${f(c)}*vec3(.9,1.,.95)*(.3+.7*clamp(normal.z,0.,1.));
{float dd=max(-vWP.y,0.)*2.+.4;outgoingLight=outgoingLight*exp(-vec3(.17,.05,.038)*dd)+uEau*(1.-exp(-.066*dd));}
#include <output_fragment>`)};
  m.customProgramCacheKey=()=>['eau',c,ond,alg,lon,vit].join('_');return m}

/* ---------- textures ---------- */
const sableCv=toile(512,512,(x,w)=>{const im=x.createImageData(w,w),d=im.data;for(let j=0;j<w;j++)for(let i=0;i<w;i++){const u=i/w*6,v=j/w*6,n=fbm(u,v,6),wv=fbm(u*.5+3,v*.5+7,3,3),
    r=Math.sin((u+wv*2.4)*7.5+Math.sin(v*1.7)*1.2)*.5+.5,g=Math.random(),k=(j*w+i)*4,c=.8+(n-.5)*.45+r*.16+(g<.05?-.25:g*.08);d[k]=clamp(178*c,0,255);d[k+1]=clamp(160*c,0,255);d[k+2]=clamp(122*c,0,255);d[k+3]=255}x.putImageData(im,0,0);
  for(let k=0;k<500;k++){const g=Math.random()<.5;x.fillStyle=g?'rgba(90,80,60,.5)':'rgba(255,250,235,.55)';x.beginPath();x.arc(Math.random()*w,Math.random()*w,.6+Math.random()*1.3,0,TAU);x.fill()}});
const rocheCv=toile(256,256,(x,w)=>{const im=x.createImageData(w,w),d=im.data;for(let j=0;j<w;j++)for(let i=0;i<w;i++){const u=i/w*5,v=j/w*5,n=fbm(u,v,5),m=fbm(u*3+9,v*3+2,15,3),k=(j*w+i)*4,c=.62+(n-.5)*.9+(m-.5)*.5+Math.random()*.1;
    d[k]=clamp(150*c,0,255);d[k+1]=clamp(136*c,0,255);d[k+2]=clamp(116*c,0,255);d[k+3]=255}x.putImageData(im,0,0);for(let i=0;i<700;i++){x.fillStyle=`rgba(40,30,25,${rnd(.25,.6)})`;x.beginPath();x.arc(Math.random()*w,Math.random()*w,rnd(.8,2.6),0,TAU);x.fill()}});
const murCv=toile(256,512,(x,w,h)=>{const im=x.createImageData(w,h),d=im.data;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const u=i/w*4,v=j/h*8,n=fbm(u,v,4),m=fbm(u*.6+5,v*2,3,3),k=(j*w+i)*4,c=.42+(n-.5)*.6+Math.random()*.05,al=clamp((m-.45)*3,0,1);
    d[k]=clamp(120*c*(1-al*.5),0,255);d[k+1]=clamp(122*c*(1+al*.3),0,255);d[k+2]=clamp(110*c*(1-al*.3),0,255);d[k+3]=255}x.putImageData(im,0,0)});
const TX={sable:tex(sableCv,1),sableN:tex(relief(sableCv,3),1,false),roche:tex(rocheCv,1),rocheN:tex(relief(rocheCv,4),1,false),mur:tex(murCv,1),murN:tex(relief(murCv,3),1,false),
  bulle:tex(toile(64,64,(x)=>{const g=x.createRadialGradient(32,32,18,32,32,31);g.addColorStop(0,'rgba(255,255,255,.04)');g.addColorStop(.75,'rgba(230,250,255,.35)');g.addColorStop(.92,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
    x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.ellipse(23,21,6,4,-.6,0,TAU);x.fill()}),0,false)};
TX.mur.repeat.set(2,1);TX.murN.repeat.set(2,1);

/* ---------- géométrie : fusion, roches lissées ---------- */
function fusion(list){const pos=[],nor=[],uv=[],col=[];let couleur=list.some(g=>g.attributes.color);for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color;
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));uv.push(u?u.getX(i):0,u?u.getY(i):0);if(couleur)col.push(c?c.getX(i):1,c?c.getY(i):1,c?c.getZ(i):1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(couleur)g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g}
function lisse(g){g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,acc=new Map(),key=i=>Math.round(p.getX(i)*1e3)+','+Math.round(p.getY(i)*1e3)+','+Math.round(p.getZ(i)*1e3);
  for(let i=0;i<p.count;i++){const k=key(i),a=acc.get(k)||[0,0,0];a[0]+=n.getX(i);a[1]+=n.getY(i);a[2]+=n.getZ(i);acc.set(k,a)}for(let i=0;i<p.count;i++){const a=acc.get(key(i)),l=Math.hypot(...a)||1;n.setXYZ(i,a[0]/l,a[1]/l,a[2]/l)}return g}
function rocheGeo(s){const g=new THREE.IcosahedronGeometry(1,4),p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const n=F3(x*1.4+s,y*1.4+s*.7,z*1.4-s)+N3(x*7+s,y*7,z*7)*.12,k=.68+n*.72;x*=k;y*=k;z*=k;if(y<-.15)y=-.15+(y+.15)*.25;p.setXYZ(i,x,y,z)}
  lisse(g);const nn=g.attributes.normal;for(let i=0;i<p.count;i++){const up=clamp(nn.getY(i),0,1),m=clamp((F3(p.getX(i)*3+s,p.getY(i)*3,p.getZ(i)*3)-.33)*3,0,1)*up;const pk=clamp((F3(p.getX(i)*2.2-s,p.getY(i)*2.2+s,p.getZ(i)*2.2)-.45)*4,0,1)*(1-m);col[i*3]=mix(mix(1,.55,m),.85,pk);col[i*3+1]=mix(mix(.97,.62,m),.6,pk);col[i*3+2]=mix(mix(.93,.36,m),.72,pk)}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));return g}
const ROCHES=[0,1,2,3,4].map(i=>rocheGeo(i*3.7+1));
TX.roche.repeat.set(3,3);TX.rocheN.repeat.set(3,3);const rocheM=eau(new THREE.MeshStandardMaterial({map:TX.roche,normalMap:TX.rocheN,normalScale:new THREE.Vector2(1.6,1.6),vertexColors:true,roughness:.95}),{c:.65});
const murM=eau(new THREE.MeshStandardMaterial({map:TX.mur,normalMap:TX.murN,roughness:.95}),{c:.45});
const sableM=eau(new THREE.MeshStandardMaterial({map:TX.sable,normalMap:TX.sableN,normalScale:new THREE.Vector2(1.1,1.1),roughness:.95,vertexColors:true}),{c:2.4});

/* ---------- le fond : relief du sable ---------- */
let bosses=[];
function fond(x,z){let y=-PROF+(fbm(x*.18+20,z*.18+20,64,3)-.5)*.5;for(const b of bosses){const d=Math.hypot(x-b.x,z-b.z);if(d<b.r)y+=b.h*Math.cos(d/b.r*Math.PI/2)**2}return y}

/* ---------- coraux, anémones, algues, étoiles de mer ---------- */
function branche(list,o,d,r,len,niv,coul){const q=new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d),c=new THREE.CylinderGeometry(r*.72,r,len,7,1,true);c.translate(0,len/2,0);c.applyQuaternion(q);c.translate(o.x,o.y,o.z);list.push(c);
  const f=o.clone().addScaledVector(d,len);if(niv<=0){const s=new THREE.SphereGeometry(r*.85,8,6);s.translate(f.x,f.y,f.z);list.push(s);return}
  const nb=2+(rr()<.4?1:0);for(let k=0;k<nb;k++){const nd=d.clone().add(V3(rb(-.8,.8),rb(.1,.6),rb(-.8,.8))).normalize();branche(list,f,nd,r*.75,len*rb(.7,.9),niv-1,coul)}}
function corne(coul){const l=[];for(let k=0;k<3;k++)branche(l,V3(rb(-.1,.1),0,rb(-.1,.1)),V3(rb(-.5,.5),1,rb(-.5,.5)).normalize(),.07,rb(.26,.36),3,coul);
  const g=fusion(l),pp=g.attributes.position,cc=new Float32Array(pp.count*3);let ymax=0;for(let i=0;i<pp.count;i++)ymax=Math.max(ymax,pp.getY(i));for(let i=0;i<pp.count;i++){const k=clamp(pp.getY(i)/ymax,0,1)**2;cc[i*3]=mix(.75,1.25,k);cc[i*3+1]=mix(.72,1.2,k);cc[i*3+2]=mix(.72,1.15,k)}g.setAttribute('color',new THREE.BufferAttribute(cc,3));
  const m=new THREE.Mesh(g,eau(new THREE.MeshStandardMaterial({color:lin(coul),vertexColors:true,roughness:.75}),{c:.8}));m.castShadow=m.receiveShadow=true;return m}
function cerveau(){const g=new THREE.IcosahedronGeometry(1,4),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const sl=Math.sin((x*9+Math.sin(z*7)*1.5)+Math.sin(y*8))*.03;
    const k=1+sl*2;y=Math.max(y,-.1);p.setXYZ(i,x*k,y*k*.7,z*k)}lisse(g);const pq=g.attributes.position,cq=new Float32Array(pq.count*3);for(let i=0;i<pq.count;i++){const x=pq.getX(i),y=pq.getY(i),z=pq.getZ(i),v=Math.sin((x*9+Math.sin(z*7)*1.5)+Math.sin(y*8))>.2?.55:1;cq[i*3]=cq[i*3+1]=cq[i*3+2]=v}g.setAttribute('color',new THREE.BufferAttribute(cq,3));
  const m=new THREE.Mesh(g,eau(new THREE.MeshStandardMaterial({color:lin([0xa89060,0x7a9058,0xb88a60][rr()*3|0]),vertexColors:true,roughness:.85}),{c:.8}));m.castShadow=m.receiveShadow=true;return m}
const tableT=tex(toile(256,256,(x)=>{x.translate(128,128);const g=x.createRadialGradient(0,0,10,0,0,128);g.addColorStop(0,'#8a7450');g.addColorStop(.75,'#b89a68');g.addColorStop(1,'#d8c08a');x.fillStyle=g;x.fillRect(-128,-128,256,256);
  for(let k=0;k<160;k++){const a=Math.random()*TAU;x.strokeStyle=`rgba(60,70,50,${rnd(.15,.35)})`;x.lineWidth=1;x.beginPath();x.moveTo(Math.cos(a)*10,Math.sin(a)*10);x.lineTo(Math.cos(a+rnd(-.05,.05))*128,Math.sin(a)*128);x.stroke()}
  for(let k=0;k<2600;k++){x.fillStyle=`rgba(${Math.random()<.5?'240,235,200':'90,70,40'},${rnd(.2,.45)})`;x.beginPath();x.arc(rnd(-128,128),rnd(-128,128),rnd(.8,1.8),0,TAU);x.fill()}}));
function table(){const g=new THREE.CircleGeometry(1,48,0,TAU);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),a=Math.atan2(y,x),r=Math.hypot(x,y),k=1+.09*Math.sin(a*3+1.7)+.07*Math.sin(a*7+.4)+.04*Math.sin(a*13);p.setXYZ(i,x*k,y*k,-r*r*.12)}
  g.rotateX(-Math.PI/2);g.computeVertexNormals();const m=new THREE.Mesh(g,eau(new THREE.MeshStandardMaterial({map:tableT,color:lin(0x9c8c70),roughness:.8,side:THREE.DoubleSide}),{c:.8}));m.castShadow=m.receiveShadow=true;
  const pied=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,.5,10),eau(new THREE.MeshStandardMaterial({color:lin(0xc8b088),roughness:.8}),{c:.6}));pied.position.y=-.27;const gr=new THREE.Group();gr.add(m,pied);m.position.y=0;return gr}
function anemone(){const gr=new THREE.Group(),l=[];for(let k=0;k<70;k++){const a=k*2.39996,r=Math.sqrt(k/70)*.22,h=rb(.16,.3),c=new THREE.CylinderGeometry(.006,.016,h,5,4);c.translate(0,h/2,0);c.rotateZ(rb(-.5,.5)*(r+.1)*3);c.rotateY(a);c.translate(Math.cos(a)*r,0,Math.sin(a)*r);l.push(c)}
  const t=new THREE.InstancedMesh(fusion(l),eau(new THREE.MeshStandardMaterial({color:lin(0xe8a0c8),emissive:lin(0x401028),roughness:.5}),{c:.5,alg:.9}),1);t.setMatrixAt(0,new THREE.Matrix4().makeTranslation(rb(-.5,.5),0,rb(-.5,.5)));t.castShadow=true;
  const pied=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.08,16),eau(new THREE.MeshStandardMaterial({color:lin(0xc86a40),roughness:.6}),{c:.6}));pied.position.y=-.02;gr.add(pied,t);return gr}
const etoileG=(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,r=i%2?.045:.13;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r)}const g=new THREE.ExtrudeGeometry(s,{depth:.015,bevelEnabled:true,bevelThickness:.015,bevelSize:.012,bevelSegments:2});g.rotateX(-Math.PI/2);return g})();
function herbier(cx,cz,n,rayon){const pts=[];for(let k=0;k<n;k++){const a=rr()*TAU,r=Math.sqrt(rr())*rayon,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;pts.push([x,fond(x,z),z,rb(.4,1.1),rr()*TAU])}
  const g=new THREE.PlaneGeometry(.08,1,1,8);g.translate(0,.5,0);const m=eau(new THREE.MeshStandardMaterial({color:lin(0xc8d0a8),roughness:.75,side:THREE.DoubleSide}),{c:.6,alg:.2});
  const im=new THREE.InstancedMesh(g,m,n),o=new THREE.Object3D(),col=new THREE.Color();im.castShadow=true;pts.forEach(([x,y,z,h,a],i)=>{o.position.set(x,y-.02,z);o.rotation.set(rb(-.15,.15),a,rb(-.15,.15));o.scale.set(1,h,1);o.updateMatrix();im.setMatrixAt(i,o.matrix);
    im.setColorAt(i,col.setHSL(rb(.16,.23),rb(.3,.48),rb(.24,.36)).convertSRGBToLinear())});return im}

/* ---------- poissons : corps fusionné (corps, queue en V, nageoires), texture par espèce ---------- */
function poissonGeo(L,Hh,W){const g=new THREE.SphereGeometry(1,22,14);g.rotateX(Math.PI/2);const p=g.attributes.position,u=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),t=p.getZ(i),k=t<0?1+t*.74:1-Math.pow(t,5)*.3;p.setXYZ(i,x*W/2*k,y*Hh/2*k,t*L/2);u.setY(i,.25+u.getY(i)*.75)}g.computeVertexNormals();
  const parts=[g];for(const s of[-1,1]){const sh=new THREE.Shape();sh.moveTo(0,0);sh.quadraticCurveTo(-L*.18,Hh*.12,-L*.34,Hh*.46);sh.quadraticCurveTo(-L*.25,0,-L*.34,-Hh*.46);sh.quadraticCurveTo(-L*.18,-Hh*.12,0,0);
    const q=new THREE.ShapeGeometry(sh,6);q.rotateY(-Math.PI/2);q.rotateZ(s*.32);q.translate(0,0,-L*.44);const qu=q.attributes.uv;for(let i=0;i<qu.count;i++)qu.setXY(i,.5,.1);parts.push(q)}
  for(const s of[-1,1]){const n=new THREE.CircleGeometry(L*.12,10);n.scale(1,.5,1);n.rotateX(-Math.PI/2);n.rotateZ(s*.4);n.rotateY(s*.7);n.translate(s*W*.45,-Hh*.12,L*.12);const nu=n.attributes.uv;for(let i=0;i<nu.count;i++)nu.setXY(i,.5,.1);parts.push(n)}
  return fusion(parts)}
/* texture : u=0,25 ventre, 0,75 dos ; haut de la toile = tête ; bande du bas = nageoires */
function espece(dessin){return tex(toile(256,256,(x,w,h)=>{dessin(x,w,h*.75);x.save();x.translate(0,h*.75);dessin.nag?dessin.nag(x,w,h*.25):(x.fillStyle='rgba(255,255,255,.5)',x.fillRect(0,0,w,h*.25));x.restore()}))}
const dos=(x,w,h,c1,c2,c3)=>{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,c2);g.addColorStop(.25,c3);g.addColorStop(.5,c2);g.addColorStop(.75,c1);g.addColorStop(1,c2);x.fillStyle=g;x.fillRect(0,0,w,h)};
const ESP={
  sardine:{L:.42,H:.1,W:.09,vit:9,t:espece(Object.assign((x,w,h)=>{dos(x,w,h,'#1c3c5e','#b8c8d4','#f4f6f8');for(let i=0;i<40;i++){x.fillStyle='rgba(255,255,255,.25)';x.fillRect(Math.random()*w,Math.random()*h,2,6)}},{nag:(x,w,h)=>{x.fillStyle='#8aa0b0';x.fillRect(0,0,w,h)}}))},
  jaune:{L:.75,H:.5,W:.22,vit:5,t:espece(Object.assign((x,w,h)=>{dos(x,w,h,'#f0c010','#ffd828','#fff0a0');x.fillStyle='rgba(255,255,255,.8)';x.fillRect(0,h*.9,w,h*.1)},{nag:(x,w,h)=>{x.fillStyle='#f8d020';x.fillRect(0,0,w,h)}}))},
  bleu:{L:.72,H:.4,W:.2,vit:5,t:espece(Object.assign((x,w,h)=>{dos(x,w,h,'#10208a','#2a5ae8','#6aa0ff');x.strokeStyle='#0a0a20';x.lineWidth=10;x.beginPath();x.moveTo(w*.55,h*.15);x.quadraticCurveTo(w*.9,h*.5,w*.6,h*.9);x.stroke();x.beginPath();x.moveTo(w*.95,h*.15);x.quadraticCurveTo(w*.6,h*.5,w*.9,h*.9);x.stroke()},{nag:(x,w,h)=>{x.fillStyle='#ffd020';x.fillRect(0,0,w,h)}}))},
  clown:{L:.32,H:.16,W:.14,vit:7,t:espece(Object.assign((x,w,h)=>{x.fillStyle='#ff7a10';x.fillRect(0,0,w,h);for(const v of[.18,.5,.8]){x.fillStyle='#111';x.fillRect(0,h*v-9,w,18);x.fillStyle='#fff';x.fillRect(0,h*v-6,w,12)}},{nag:(x,w,h)=>{x.fillStyle='#ff8a20';x.fillRect(0,0,w,h);x.fillStyle='#111';x.fillRect(0,h*.6,w,h*.4)}}))},
  merou:{L:2.1,H:.7,W:.55,vit:2.6,t:espece(Object.assign((x,w,h)=>{dos(x,w,h,'#5a4a32','#7a6648','#c8b088');for(let i=0;i<220;i++){x.fillStyle=`rgba(${Math.random()<.5?'40,30,20':'230,220,190'},${rnd(.2,.5)})`;x.beginPath();x.arc(Math.random()*w,Math.random()*h,rnd(2,6),0,TAU);x.fill()}},{nag:(x,w,h)=>{x.fillStyle='#5a4a32';x.fillRect(0,0,w,h)}}))}};
for(const k in ESP){const e=ESP[k];e.geo=poissonGeo(e.L,e.H,e.W);e.mat=eau(new THREE.MeshStandardMaterial({map:e.t,roughness:k==='sardine'?.25:.45,metalness:k==='sardine'?.6:0,envMapIntensity:k==='sardine'?1.4:.8,side:THREE.DoubleSide}),{c:.45,ond:1,lon:e.L,vit:e.vit})}
const nageurs=[],bancs=[];
function nageur(esp,n,zone,vmax){const im=new THREE.InstancedMesh(ESP[esp].geo,ESP[esp].mat,n);im.castShadow=true;im.frustumCulled=false;sc.add(im);const L=[];
  for(let i=0;i<n;i++){const p=dansZone(zone);L.push({p,v:V3(rnd(-1,1),0,rnd(-1,1)).setLength(vmax*.5),but:dansZone(zone),vmax:vmax*rnd(.8,1.1),ech:rnd(.85,1.15)})}nageurs.push({im,L,zone,esp});return L}
function dansZone(z){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*z.r;const x=clamp(z.x+Math.cos(a)*r,-Ww/2-.5,Ww/2+.5),zz=clamp(z.z+Math.sin(a)*r,-Lw/2-.5,Lw/2+.5);return V3(x,Math.max(fond(x,zz)+.35,rnd(z.y0,z.y1)),zz)}
const M4=new THREE.Matrix4(),OR=V3(0,0,0),HAUT=V3(0,1,0),tmp=V3(0,0,0),tmp2=V3(0,0,0);
function place(im,i,p,v,e){const d=tmp.copy(v);if(d.lengthSq()<1e-6)d.set(0,0,1);d.normalize();d.y=clamp(d.y,-.5,.5);d.normalize();M4.lookAt(d,OR,HAUT);M4.scale(tmp2.set(e,e,e));M4.setPosition(p);im.setMatrixAt(i,M4)}
function nage(dt,T){for(const g of nageurs){g.L.forEach((f,i)=>{const z=g.zone;if(f.p.distanceTo(f.but)<.3||Math.random()<dt*.05)f.but=dansZone(z);
    const want=tmp.copy(f.but).sub(f.p).setLength(f.vmax);const lim=-.6;if(f.p.x<-Ww/2+lim)want.x+=1;if(f.p.x>Ww/2-lim)want.x-=1;if(f.p.z<-Lw/2+lim)want.z+=1;if(f.p.z>Lw/2-lim)want.z-=1;
    f.v.lerp(want,Math.min(1,dt*.9));f.p.addScaledVector(f.v,dt);const fy=fond(f.p.x,f.p.z)+.25;if(f.p.y<fy)f.p.y=fy;place(g.im,i,f.p,f.v,f.ech)});g.im.instanceMatrix.needsUpdate=true}
  for(const b of bancs){const c=b.chef;if(c.p.distanceTo(c.but)<.6)c.but=dansZone(b.zone);const want=tmp.copy(c.but).sub(c.p).setLength(c.vmax);c.v.lerp(want,Math.min(1,dt*.5));c.p.addScaledVector(c.v,dt);
    const a=T*.15,ca=Math.cos(a),sa=Math.sin(a);b.L.forEach((f,i)=>{const o=f.o,want2=tmp2.set(c.p.x+o.x*ca-o.z*sa,c.p.y+o.y+Math.sin(T*.7+i)*.05,c.p.z+o.x*sa+o.z*ca);const prev=tmp.copy(f.p);f.p.lerp(want2,Math.min(1,dt*f.k));
      const vv=prev.subVectors(f.p,prev).divideScalar(Math.max(dt,1e-3));f.v.lerp(vv.lengthSq()>.01?vv:c.v,Math.min(1,dt*4));place(b.im,i,f.p,f.v,f.e)});b.im.instanceMatrix.needsUpdate=true}}

/* ---------- raie manta et tortue : grands passages de temps en temps ---------- */
const mantaT=tex(toile(256,256,(x,w,h)=>{x.fillStyle='#101317';x.fillRect(0,0,w,h);
  /* toile : x = envergure, haut = bord d'attaque. Taches blanches des épaules (chevron), bords flous */
  x.filter='blur(4px)';for(const s of[-1,1]){x.fillStyle='rgba(200,206,210,.85)';x.beginPath();x.moveTo(w/2+s*w*.08,h*.16);x.quadraticCurveTo(w/2+s*w*.17,h*.05,w/2+s*w*.27,h*.05);x.lineTo(w/2+s*w*.22,h*.16);x.quadraticCurveTo(w/2+s*w*.16,h*.24,w/2+s*w*.12,h*.38);x.closePath();x.fill()}
  x.fillStyle='rgba(16,19,23,.85)';x.beginPath();x.ellipse(w/2,h*.25,w*.07,h*.3,0,0,TAU);x.fill();x.filter='none';
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.8,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(70,80,88,.5)');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<1400;i++){x.fillStyle=Math.random()<.6?`rgba(0,0,0,${rnd(.08,.25)})`:`rgba(120,130,140,${rnd(.05,.14)})`;x.fillRect(Math.random()*w,Math.random()*h,rnd(1,3),rnd(1,3))}}));
const manta=(()=>{const NU=48,NV=18,S=4.4,pos=new Float32Array((NU+1)*(NV+1)*3),uv=new Float32Array((NU+1)*(NV+1)*2),idx=[];
  for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const k=j*(NU+1)+i;uv[k*2]=i/NU;uv[k*2+1]=1-j/NV}
  for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i,b=a+1,c=a+NU+1,d=c+1;idx.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);
  const mat=eau(new THREE.MeshStandardMaterial({map:mantaT,roughness:.8,envMapIntensity:.35,side:THREE.DoubleSide}),{c:.3});
  const m=new THREE.Mesh(g,mat);m.castShadow=true;const gr=new THREE.Group();gr.add(m);
  /* queue fine et nageoires céphaliques (les deux « cornes » devant la tête) */
  const queue=new THREE.Mesh(new THREE.CylinderGeometry(.006,.032,1.15,6).rotateX(Math.PI/2).translate(0,.03,-1.48),mat);queue.castShadow=true;gr.add(queue);
  for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.035,.075,.4,8).rotateX(Math.PI/2).translate(0,0,.2),mat);c.scale.set(1.5,.45,1);c.position.set(s*.4,.05,.86);c.rotation.y=-s*.22;c.castShadow=true;gr.add(c)}
  gr.visible=false;sc.add(gr);
  /* contour : bord d'attaque convexe, ailes en pointe rejetées vers l'arrière, bord de fuite creusé */
  function forme(t){for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const u=i/NU*2-1,v=j/NV,au=Math.abs(u),zl=.45-.75*au*au,zt=-.42+.3*Math.pow(au,.7)-.18*Math.pow(au,6),z=mix(zl,zt,v),k=(j*(NU+1)+i)*3;
    const ail=Math.pow(au,1.5)*.5*Math.sin(t*1.2-au*1.3),corps=(.2*Math.exp(-u*u/.07)+.03)*Math.sin(Math.PI*Math.min(1,v*1.1));pos[k]=u*S/2;pos[k+1]=ail+corps;pos[k+2]=z*S/2}
    g.attributes.position.needsUpdate=true;g.computeVertexNormals()}
  return{gr,forme,actif:false,t:0,att:12}})();
function voro(x,w,h,pts,f){const im=x.createImageData(w,h),d=im.data;for(let j=0;j<h;j++)for(let i=0;i<w;i++){let a=1e9,b=1e9,ci=0;for(let n=0;n<pts.length;n++){const dx=pts[n][0]-i,dy=pts[n][1]-j,dd=dx*dx+dy*dy;if(dd<a){b=a;a=dd;ci=n}else if(dd<b)b=dd}
  const c=f(Math.sqrt(b)-Math.sqrt(a),ci,i,j,Math.sqrt(a)),k=(j*w+i)*4;d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=255}x.putImageData(im,0,0)}
const peauT=tex(toile(128,128,(x,w)=>{const P=[];for(let i=0;i<9;i++)for(let j=0;j<9;j++)P.push([(i+.5+rnd(-.35,.35))/9*w,(j+.5+rnd(-.35,.35))/9*w]);
  voro(x,w,w,P,(e,ci)=>{const t=(ci*53%10)/10,bord=e<1.6;return bord?[178,166,128]:[58+t*14,52+t*10,36+t*6]})}),1);
const tortue=(()=>{const gr=new THREE.Group(),ecT=tex(toile(256,256,(x,w,h)=>{
      /* vue de dessus (haut = tête) : 5 écailles centrales, 4 de chaque côté, une couronne de petites écailles au bord */
      const P=[];for(let i=0;i<5;i++)P.push([w/2+rnd(-4,4),h*(.15+i*.165)]);for(const s of[-1,1])for(let i=0;i<4;i++)P.push([w/2+s*w*(.27-(i==3?.04:0)),h*(.27+i*.165)]);
      voro(x,w,h,P,(e,ci,i,j,da)=>{const dx=(i-w/2)/(w/2),dy=(j-h/2)/(h/2),r=Math.hypot(dx,dy);let t=(ci*37%10)/10,c=e<2.2?.45:1,st=1;
        if(r>.84){const an=Math.atan2(dy,dx),q=an/TAU*26,fr=Math.abs(q-Math.round(q));c=r<.87||fr<.06?.5:1;t=.6}
        else{const p=P[ci];st=.86+.14*Math.sin(Math.atan2(j-p[1],i-p[0])*11+da*.15)*Math.min(1,da/14)}
        const l=c*st;return[(66+30*t)*l,(56+20*t)*l,(34+10*t)*l]})})),
    peauM=eau(new THREE.MeshStandardMaterial({map:peauT,roughness:.75}),{c:.4}),ec=new THREE.Mesh((g=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)*.48,.5+p.getZ(i)*.48);return g})(new THREE.SphereGeometry(1,40,20)),eau(new THREE.MeshStandardMaterial({map:ecT,roughness:.82}),{c:.5}));
  ec.scale.set(.42,.15,.55);ec.castShadow=true;gr.add(ec);const tete=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),peauM);tete.scale.set(.11,.09,.15);tete.position.set(0,.02,.62);tete.castShadow=true;gr.add(tete);
  const pal=[];for(const[s,av]of[[-1,1],[1,1],[-1,0],[1,0]]){const pv=new THREE.Group();pv.position.set(s*.32*(av?1:.8),0,av?.3:-.38);const f=new THREE.Mesh(new THREE.SphereGeometry(1,14,8),peauM);f.scale.set(av?.36:.16,.035,av?.11:.08);f.position.x=s*(av?.32:.13);f.rotation.y=s*(av?-.35:.5);f.castShadow=true;pv.add(f);gr.add(pv);pal.push({pv,s,av})}
  gr.scale.setScalar(1.6);gr.visible=false;sc.add(gr);return{gr,pal,actif:false,t:0,att:30}})();
function trajet(o,vit,y){const cote=Math.random()*4|0,ent=[[-Ww/2-2.5,rnd(-Lw/3,Lw/3)],[Ww/2+2.5,rnd(-Lw/3,Lw/3)],[rnd(-Ww/3,Ww/3),-Lw/2-2.5],[rnd(-Ww/3,Ww/3),Lw/2+2.5]][cote],sor=[-ent[0]*rnd(.6,1),-ent[1]*rnd(.6,1)];if(cote<2)sor[0]=-ent[0];else sor[1]=-ent[1];
  const mil=[rnd(-Ww/5,Ww/5),rnd(-Lw/5,Lw/5)];o.c=new THREE.QuadraticBezierCurve3(V3(ent[0],y,ent[1]),V3(mil[0],y+rnd(-.3,.3),mil[1]),V3(sor[0],y,sor[1]));o.long=o.c.getLength();o.d=0;o.vit=vit;o.actif=true;o.gr.visible=true}
function passages(dt,T){for(const[o,vit,y,att]of[[manta,.55,-2.1,[28,50]],[tortue,.32,-1.15,[35,60]]]){if(!o.actif){o.att-=dt;if(o.att<=0)trajet(o,vit,y);continue}
    o.d+=o.vit*dt;const k=o.d/o.long;if(k>=1){o.actif=false;o.gr.visible=false;o.att=rnd(att[0],att[1]);continue}const p=o.c.getPointAt(k),t=o.c.getTangentAt(k);o.gr.position.copy(p);o.gr.rotation.set(0,Math.atan2(t.x,t.z),0);o.gr.rotation.z=Math.sin(T*.5)*.08}
  if(manta.actif){manta.forme(T);manta.gr.position.y+=Math.sin(T*1.25)*.08}
  if(tortue.actif){const w=Math.sin(T*1.6);for(const p of tortue.pal){p.pv.rotation.z=p.s*(p.av?w*.55:Math.sin(T*1.6+1)*.25);p.pv.rotation.y=p.s*(p.av?-w*.35:0)}}}

/* ---------- bulles ---------- */
const bulles=[...Array(90)].map(()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TX.bulle,transparent:true,depthWrite:false,opacity:.9}));s.visible=false;sc.add(s);return{s,actif:false}});let sources=[];
function bulle(x,y,z,r){const b=bulles.find(b=>!b.actif);if(!b)return;Object.assign(b,{actif:true,x,y,z,r,v:rnd(.45,.8),ph:Math.random()*9,colle:0});b.s.visible=true}
function bullage(dt,T){for(const s of sources){s.t-=dt;if(s.t<=0){s.t=s.rafale>0?rnd(.08,.2):rnd(1.5,4);if(s.rafale<=0)s.rafale=rnd(4,14)|0;else s.rafale--;bulle(s.x+rnd(-.04,.04),s.y,s.z+rnd(-.04,.04),rnd(.035,.08))}}
  for(const b of bulles){if(!b.actif)continue;if(b.y<-.07){b.y+=b.v*dt;b.x+=Math.sin(T*3+b.ph)*.15*dt;b.z+=Math.cos(T*2.6+b.ph)*.15*dt}else{b.colle+=dt;b.x+=Math.sin(b.ph)*.05*dt;if(b.colle>rnd(1.5,4)){b.actif=false;b.s.visible=false;continue}}
    const k=b.r*(1+(-b.y)*-.06+.25);b.s.position.set(b.x,b.y,b.z);b.s.scale.set(k*2,k*2,1)}}

/* ---------- rayons de lumière dans l'eau ---------- */
const rayonM=new THREE.ShaderMaterial({uniforms:{uT:UT},transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending,
  vertexShader:'attribute vec2 aR;attribute float aP;varying vec2 vR;varying float vP;void main(){vR=aR;vP=aP;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uT;varying vec2 vR;varying float vP;void main(){float a=pow(1.-vR.y,1.6)*pow(1.-vR.x*vR.x,2.)*(.55+.45*sin(uT*.35+vP*6.2831))*(.6+.4*sin(uT*1.1+vP*20.));gl_FragColor=vec4(vec3(1.,.97,.86)*a*.09,1.);}'});
let rayons=null;
function construitRayons(){if(rayons){sc.remove(rayons);rayons.geometry.dispose()}const Ld=V3(-.16,-1,.12).normalize(),pos=[],aR=[],aP=[],idx=[];let n=0;
  for(let i=0;i<16;i++){const T=V3(rnd(-Ww/2+.5,Ww/2-.5),-.05,rnd(-Lw/2+.5,Lw/2-.5)),len=PROF*rnd(.8,1.05),B=T.clone().addScaledVector(Ld,len),mid=T.clone().lerp(B,.5),side=Ld.clone().cross(cam.position.clone().sub(mid)).normalize(),w=rnd(.25,.7);
    for(const[P,k,y]of[[T,1,0],[B,1.8,1]])for(const s of[-1,1]){const q=P.clone().addScaledVector(side,s*w/2*k);pos.push(q.x,q.y,q.z);aR.push(s,y);aP.push(i/16)}idx.push(n,n+1,n+2,n+1,n+3,n+2);n+=4}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(aR,2));g.setAttribute('aP',new THREE.Float32BufferAttribute(aP,1));g.setIndex(idx);
  rayons=new THREE.Mesh(g,rayonM);rayons.renderOrder=5;rayons.frustumCulled=false;sc.add(rayons)}

/* ---------- le plancher de verre : cadre en acier brossé, joints, rayures et poussière ---------- */
const acierT=tex(toile(256,32,(x,w,h)=>{x.fillStyle='#8c9298';x.fillRect(0,0,w,h);for(let i=0;i<220;i++){x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'0,0,0'},${rnd(.03,.12)})`;x.fillRect(0,Math.random()*h,w,1)}}),1);
const acierM=new THREE.MeshStandardMaterial({map:acierT,metalness:.85,roughness:.38,envMapIntensity:.9}),jointM=new THREE.MeshStandardMaterial({color:lin(0x111214),roughness:.6});
const verreCv=toile(1024,1024,(x,w)=>{x.clearRect(0,0,w,w);for(let i=0;i<70;i++){x.strokeStyle=`rgba(255,255,255,${rnd(.06,.18)})`;x.lineWidth=rnd(.5,1.2);const px=Math.random()*w,py=Math.random()*w,a=Math.random()*TAU,l=rnd(20,140);x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+Math.cos(a)*l/2+rnd(-8,8),py+Math.sin(a)*l/2+rnd(-8,8),px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}
  for(let i=0;i<900;i++){x.fillStyle=`rgba(255,255,255,${rnd(.05,.22)})`;x.beginPath();x.arc(Math.random()*w,Math.random()*w,rnd(.4,1.4),0,TAU);x.fill()}
  for(let i=0;i<6;i++){const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');x.save();x.translate(Math.random()*w,Math.random()*w);x.scale(rnd(40,120),rnd(30,90));x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,TAU);x.fill();x.restore()}});
const verreM=new THREE.MeshBasicMaterial({map:tex(verreCv,1),transparent:true,depthWrite:false,fog:false,opacity:.38});
const reflet=new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,uniforms:{uA:{value:1}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float uA;varying vec2 vU;void main(){vec2 p=vU-vec2(.78,.82);float a=smoothstep(.55,0.,length(p*vec2(1.,1.6)))*.05+smoothstep(.02,0.,abs(vU.x+vU.y*.35-.9))*.0;float b=smoothstep(.7,0.,length(vU-vec2(.15,.2)))*.025;gl_FragColor=vec4(vec3(1.),(a+b)*uA);}'});
const plancher=new THREE.Group();sc.add(plancher);
function construitPlancher(){plancher.traverse(o=>{if(o.isMesh&&o.userData.own)o.geometry.dispose()});plancher.clear();
  const v=new THREE.Mesh(new THREE.PlaneGeometry(Ww,Lw).rotateX(-Math.PI/2),verreM);v.position.y=.002;v.renderOrder=8;v.userData.own=1;verreM.map.repeat.set(Ww/5,Lw/5);plancher.add(v);
  const rf=new THREE.Mesh(new THREE.PlaneGeometry(Ww,Lw).rotateX(-Math.PI/2),reflet);rf.position.y=.003;rf.renderOrder=9;rf.userData.own=1;plancher.add(rf);
  if(!cadreOn)return;const nx=Math.max(1,Math.round(Ww/3.4)),nz=Math.max(1,Math.round(Lw/3.4)),poutre=(x,z,lx,lz,l)=>{const j=new THREE.Mesh(new THREE.BoxGeometry(lx+.03,.01,lz+.03),jointM);j.position.set(x,.004,z);j.userData.own=1;plancher.add(j);
    const m=new THREE.Mesh(new THREE.BoxGeometry(lx,.05,lz),acierM);m.position.set(x,.03,z);m.castShadow=true;m.receiveShadow=true;m.userData.own=1;acierT.repeat.set(l/2,1);plancher.add(m)};
  for(let i=1;i<nx;i++)poutre(-Ww/2+i*Ww/nx,0,.07,Lw,Lw);for(let k=1;k<nz;k++)poutre(0,-Lw/2+k*Lw/nz,Ww,.07,Ww);
  const b=.14;poutre(0,-Lw/2+b/2,Ww,b,Ww);poutre(0,Lw/2-b/2,Ww,b,Ww);poutre(-Ww/2+b/2,0,b,Lw,Lw);poutre(Ww/2-b/2,0,b,Lw,Lw)}

/* ---------- construction du bassin (dépend de la forme de l'image) ---------- */
const decor=new THREE.Group();sc.add(decor);let sol=null;
function vide(){decor.traverse(o=>{if((o.isMesh||o.isInstancedMesh)&&o.userData.own)o.geometry.dispose()});decor.clear();for(const g of nageurs)sc.remove(g.im);nageurs.length=0;for(const b of bancs)sc.remove(b.im);bancs.length=0}
function construit(){graine=11;vide();const X=f=>f*Ww/2,Z=f=>f*Lw/2;
  /* massifs de récif : coins et bords, un petit au milieu */
  const recifs=[[-.82,-.78,1.7],[.84,.7,1.8],[.66,-.86,1.2],[-.86,.66,1.3],[-.14,.24,.95],[.34,-.08,.6],[1.15,-.1,1.4],[-1.15,-.05,1.3],[.05,1.1,1.2],[-.2,-1.12,1.2]].map(([x,z,r])=>({x:X(x),z:Z(z),r}));
  bosses=recifs.map(r=>({x:r.x,z:r.z,r:r.r*1.6,h:r.r*.5}));
  const sg=new THREE.PlaneGeometry(Ww*1.7,Lw*1.7,170,170);sg.rotateX(-Math.PI/2);const p=sg.attributes.position,vc=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,fond(x,z));const n=fbm(x*.25+40,z*.25+40,64,3),m=clamp((fbm(x*.6+9,z*.6+3,64,3)-.52)*4,0,1);vc[i*3]=(.82+n*.3)*(1-m*.25);vc[i*3+1]=(.82+n*.3)*(1-m*.12);vc[i*3+2]=(.8+n*.28)*(1-m*.3)}sg.setAttribute('color',new THREE.BufferAttribute(vc,3));sg.computeVertexNormals();
  sol=new THREE.Mesh(sg,sableM);sol.receiveShadow=true;sol.userData.own=1;decor.add(sol);TX.sable.repeat.set(Ww*1.7/3,Lw*1.7/3);TX.sableN.repeat.copy(TX.sable.repeat);
  /* parois du bassin, qui descendent du bord de l'image */
  const ajoute=(m,x,z,dy=0)=>{m.position.set(x,fond(x,z)+dy,z);m.userData.own=1;decor.add(m);return m};
  for(const r of recifs){const n=Math.round(r.r*3.5)+1;for(let k=0;k<n;k++){const a=rr()*TAU,d=rr()*r.r*.8,s=rb(.45,.95)*Math.min(1.2,r.r*.8+.2),m=new THREE.Mesh(ROCHES[rr()*5|0],rocheM);m.scale.set(s*rb(.9,1.4),s*rb(.6,1),s*rb(.9,1.4));m.rotation.y=rr()*TAU;m.castShadow=m.receiveShadow=true;m.userData.roche=1;ajoute(m,r.x+Math.cos(a)*d,r.z+Math.sin(a)*d,-s*.1)}}
  const rc=new THREE.Raycaster(),cibles=decor.children.filter(o=>o.userData.roche||o===sol);decor.updateMatrixWorld(true);
  const haut=(x,z)=>{rc.set(V3(x,2,z),V3(0,-1,0));const h=rc.intersectObjects(cibles,false)[0];return h?h.point.y:fond(x,z)};
  const pose=(m,x,z,dy=0)=>{m.position.set(x,haut(x,z)+dy,z);m.userData.own=1;decor.add(m);return m};
  const sur=(r,dy)=>{const a=rr()*TAU,d=rr()*r.r*.7,x=r.x+Math.cos(a)*d,z=r.z+Math.sin(a)*d;return[x,z,dy]};
  const COUL=[0xc89a6a,0xa88ab8,0xd8b070,0xc87a7a,0x8aa8b8,0xb8a090,0xd88a50];
  recifs.forEach((r,i)=>{for(let k=0;k<Math.round(r.r*1.8);k++){const[x,z]=sur(r);const c=corne(COUL[(i*3+k)%COUL.length]);c.scale.setScalar(rb(1.1,1.9));c.rotation.y=rr()*TAU;pose(c,x,z,-.03)}
    if(r.r>1.05){const[x,z]=sur(r);const t=table();t.scale.setScalar(rb(.4,.58));t.rotation.y=rr()*TAU;pose(t,x,z,.4)}
    for(let k=0;k<2;k++){const[x,z]=sur(r);const c=cerveau();c.scale.setScalar(rb(.25,.42));pose(c,x,z,-.02)}});
  const an=recifs[4],A=pose(anemone(),an.x+.15,an.z+.1,-.02);const anY=A.position.y;A.scale.setScalar(1.3);
  for(const[x,z,n,ra]of[[X(.1),Z(-.55),90,.75],[X(-.45),Z(-.05),80,.65],[X(.5),Z(.2),70,.6],[X(-.32),Z(.72),60,.55]]){const h=herbier(x,z,n,ra);h.userData.own=1;decor.add(h)}
  for(let k=0;k<9;k++){const x=rb(-Ww/2+.8,Ww/2-.8),z=rb(-Lw/2+.8,Lw/2-.8),e=new THREE.Mesh(etoileG,eau(new THREE.MeshStandardMaterial({color:lin([0xe8602a,0xd8402a,0xf0a040][k%3]),roughness:.7}),{c:.8}));e.rotation.y=rr()*TAU;e.castShadow=true;e.scale.setScalar(rb(.8,1.2));ajoute(e,x,z,.01)}
  sources=[{x:recifs[0].x+.4,z:recifs[0].z+.3},{x:recifs[1].x-.3,z:recifs[1].z-.2}].map(s=>({...s,y:fond(s.x,s.z)+.1,t:rr()*2,rafale:0}));
  /* poissons */
  nageur('jaune',5,{x:0,z:0,r:Math.max(Ww,Lw)*.55,y0:-3.6,y1:-2.2},.6);nageur('bleu',4,{x:recifs[1].x*.6,z:recifs[1].z*.6,r:3.5,y0:-3.8,y1:-2.6},.55);
  const cl=nageur('clown',3,{x:an.x+.15,z:an.z+.1,r:.35,y0:anY+.25,y1:anY+.5},.25);nageur('merou',1,{x:0,z:0,r:Math.max(Ww,Lw)*.45,y0:-4.3,y1:-3.9},.3);
  for(let b=0;b<2;b++){const n=b?45:70,im=new THREE.InstancedMesh(ESP.sardine.geo,ESP.sardine.mat,n);im.castShadow=true;im.frustumCulled=false;sc.add(im);const zone={x:0,z:0,r:Math.min(Ww,Lw)*.36,y0:b?-3.4:-2.6,y1:b?-2.6:-1.5};
    const chef={p:dansZone(zone),v:V3(.5,0,0),vmax:b?.6:.75,but:dansZone(zone)},L=[];for(let i=0;i<n;i++){const o=V3(rnd(-1,1),rnd(-.3,.3),rnd(-1,1));o.multiplyScalar(Math.cbrt(Math.random())*(b?1.1:1.4));L.push({o,p:chef.p.clone().add(o),v:V3(0,0,0),k:rnd(1.2,2.6),e:rnd(.85,1.15)})}
    bancs.push({im,chef,L,zone})}
  construitRayons();construitPlancher();
  const sh=soleil.shadow.camera;Object.assign(sh,{left:-(Ww/2+2.5),right:Ww/2+2.5,top:Lw/2+2.5,bottom:-(Lw/2+2.5),near:1,far:60});sh.updateProjectionMatrix()}

function layout(){const a=innerWidth/innerHeight;Ww=Lw*a;cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();construit()}
R.setSize(innerWidth,innerHeight,false);layout();let wa=innerWidth/innerHeight;
addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight,false);clearTimeout(layout.t);layout.t=setTimeout(()=>{const a=innerWidth/innerHeight;if(Math.abs(a-wa)>.02){wa=a;layout()}else{cam.aspect=a;cam.updateProjectionMatrix()}},300)});

/* ---------- son d'ambiance (après un clic) : grondement sourd de l'eau et bulles ---------- */
let ac=null,sortie=null,bruitB=null,prochaine=0;
function audio(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();sortie=ac.createGain();sortie.gain.value=.5;sortie.connect(ac.destination);bruitB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bruitB.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3.5}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruitB;s.loop=true;f.type='lowpass';f.frequency.value=380;g.gain.value=.35;s.connect(f).connect(g).connect(sortie);s.start();
  const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.07;lg.gain.value=.12;l.connect(lg).connect(g.gain);l.start()}catch(e){ac=null}}
function bloop(){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),f=rnd(260,620);o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*rnd(1.8,2.6),t+.07);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(rnd(.03,.08),t+.005);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g).connect(sortie);o.start(t);o.stop(t+.12)}

/* ---------- boucle ---------- */
let tp=performance.now()/1000;
function boucle(){const T=performance.now()/1000,dt=Math.min(.05,T-tp);tp=T;UT.value=T;nage(dt,T);passages(dt,T);bullage(dt,T);
  if(ac&&T>prochaine){prochaine=T+rnd(.15,2.2);bloop();if(Math.random()<.3)setTimeout(bloop,rnd(60,160))}
  R.render(sc,cam);requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);

/* ---------- boutons ---------- */
let bouge=performance.now();addEventListener('mousemove',()=>{bouge=performance.now();document.body.classList.remove('calme')});setInterval(()=>{if(performance.now()-bouge>4000)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{audio();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('cadre').textContent=cadreOn?'Sans cadre':'Avec cadre';$('cadre').onclick=()=>{const u=new URL(location.href);u.searchParams.set('cadre',cadreOn?'0':'1');location.href=u.toString()};
window.__aqua={manta,tortue,bancs,nageurs,trajet,sc,cam,R,UT};
}
