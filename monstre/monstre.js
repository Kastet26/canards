/* Le monstre qui dort : la clairière et le monstre, vus du dessus.
   Repère de kit.js : sol y=0, 10 unités sur le petit côté de l'image. Le monstre est couché sur le dos, tête en haut (z négatif).
   La fourrure et l'herbe sont des mèches instanciées (une seule géométrie, un seul dessin par morceau) animées dans le shader :
   respiration, frisson quand on fait du bruit, poils hérissés, empreintes de pas creusées par le masque. */
'use strict';
const bruitT=nuage(256,4,5,.55,11),bru=(x,z,e=.1)=>bruitT[(((z*e*256|0)%256+256)%256)*256+(((x*e*256|0)%256+256)%256)];
/* uniformes partagés par toutes les mèches */
const FU={t:{value:0},souffle:{value:0},onde:{value:0},heris:{value:0},masque:{value:null},mt:{value:new T.Vector2(20,12)}};

/* ---------- le masque : rouge = empreintes de pas, vert = bouche ouverte (les poils s'effacent) ---------- */
const MASQUE={c:document.createElement('canvas'),pas:[],bouche:null,sale:1,
  init(){this.c.width=1280;this.c.height=768;this.x=this.c.getContext('2d');const t=this.t=new T.CanvasTexture(this.c);t.generateMipmaps=false;t.minFilter=T.LinearFilter;FU.masque.value=t},
  peint(){if(!this.sale)return;this.sale=0;const x=this.x,e=64;x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,1280,768);x.globalCompositeOperation='lighter';x.setTransform(e,0,0,e,640,384);
    for(const p of this.pas)if(p.a>.02){x.save();x.translate(p.x,p.z);x.rotate(p.r);x.scale(1.3,p.g?-1.3:1.3);x.fillStyle='rgb('+Math.round(255*p.a)+',0,0)';PIED[p.f](x);x.restore()}
    if(this.bouche){x.fillStyle=x.strokeStyle='#0f0';x.lineWidth=.17;x.lineJoin='round';x.beginPath();this.bouche.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();x.stroke()}
    this.t.needsUpdate=true}};
/* empreintes dessinées pointées vers +x, environ 0,95 unité de long (24 cm) */
const rond=(x,a,b,r,s=r,t=0)=>{x.beginPath();x.ellipse(a,b,r,s,t,0,TAU);x.fill()};
const orteils=x=>{rond(x,.47,-.13,.095);rond(x,.5,.02,.066);rond(x,.46,.12,.058);rond(x,.4,.2,.052);rond(x,.33,.26,.046)};
const PIED={
  pied(x){rond(x,.2,.02,.2,.23);rond(x,-.05,.06,.26,.13);rond(x,-.33,.03,.17,.15);orteils(x)},
  pointe(x){rond(x,.2,.02,.2,.23);orteils(x)},
  main(x){rond(x,-.12,0,.2,.2);for(const[a,l]of[[-.42,.3],[-.14,.36],[.12,.36],[.38,.3]]){x.save();x.rotate(a);rond(x,.1+l*.6,0,.17,.055);x.restore()}x.save();x.rotate(-1.15);rond(x,.24,0,.15,.06);x.restore()},
  coussinet(x){rond(x,-.08,0,.2,.23);for(const a of[-.75,-.26,.26,.75])rond(x,.27*Math.cos(a)+.02,.36*Math.sin(a),.1,.075,a)}};

/* ---------- mèches ---------- */
const GM=(()=>{const y=[0,.3,.62,1],w=[.75,1,.62,0],P=[],I=[];for(let i=0;i<4;i++){if(i<3)P.push(-w[i],y[i],0,w[i],y[i],0);else P.push(0,1,0)}for(let i=0;i<2;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}I.push(4,5,6);return{P:new Float32Array(P),I}})();
const GL_RESP='vec3 resp(vec3 p){float b=exp(-(p.x*p.x/7.+(p.z-1.7)*(p.z-1.7)/4.5));p.y+=souffle*.4*b;p.x+=p.x*souffle*.075*b;p.z+=(p.z-1.7)*souffle*.06*b;return p;}';
const MECHES=[];
function matMeche({corps=0,poil=1,masque=0,vent=1,racine=.3,dessus=1.15}){const m=new T.MeshLambertMaterial({side:T.DoubleSide});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,FU);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 aP,aN,aD,aC,aR;varying vec3 vC;varying vec2 vM;varying float vK;uniform float t,souffle,onde,heris;uniform sampler2D masque;uniform vec2 mt;${GL_RESP}vec3 mN,mP;`)
    .replace('#include <beginnormal_vertex>',`vec3 P=aP;${corps?'P=resp(P);':''}
float k=position.y;vec4 M=${masque?'texture2D(masque,vec2(P.x/mt.x+.5,.5-P.z/mt.y))':'vec4(0.)'};
float lg=aR.x*(1.-.62*M.r)*(1.-M.g)*(1.+heris*${poil?'.45':'0.'});
float fr=sin(length(P.xz)*2.6-t*15.+aR.z)*onde*${poil?'.5':'.15'}+sin(t*1.25+P.x*.8+P.z*.55+aR.z*.35)*.07*${vent.toFixed(2)};
vec3 d=normalize(mix(aD,aN,.34+heris*${poil?'.42':'0.'}-M.r*.3)+vec3(fr,0.,fr*.6));
vec3 co=cross(d,vec3(0.,1.,.28));vec3 cote=normalize(co+vec3(.0001,0.,0.));
mP=P+d*lg*k+aD*lg*.34*k*k*(1.-heris*.7)+cote*position.x*aR.y*(1.-.5*M.g);
mN=normalize(aN*.8+d*.35+cote*sign(position.x)*.42);
vC=aC*mix(${racine.toFixed(2)},${dessus.toFixed(2)},k)*(1.+fr*.5);vK=k;vM=vec2(mP.x/mt.x+.5,.5-mP.z/mt.y);
vec3 objectNormal=mN;`).replace('#include <begin_vertex>','vec3 transformed=mP;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vC;varying vec2 vM;varying float vK;uniform sampler2D masque;').replace('#include <color_fragment>','diffuseColor.rgb*=vC;'+(masque?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01,.3,.5)*(.5+.7*vK),texture2D(masque,vM).r*.93);':'')).replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};
  m.customProgramCacheKey=()=>'meche'+[corps,poil,masque,vent,racine,dessus];return m}
function meches(L,mat){const n=L.length,g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.BufferAttribute(GM.P,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(21),3));g.setIndex(GM.I);
  const A={aP:0,aN:3,aD:6,aC:9,aR:12};for(const k in A){const f=new Float32Array(n*3),o=A[k];for(let i=0;i<n;i++){f[i*3]=L[i][o];f[i*3+1]=L[i][o+1];f[i*3+2]=L[i][o+2]}g.setAttribute(k,new T.InstancedBufferAttribute(f,3))}
  g.instanceCount=n;const m=new T.Mesh(g,mat);m.frustumCulled=false;m.receiveShadow=true;m.userData.n=n;MECHES.push(m);return m}
/* tire n mèches sur une géométrie. col(p,n) → couleur, dir(p,n) → sens du poil, sauf(p) → pas de poil ici */
function poils(geo,n,{l=.3,w=.035,col,dir,sauf,bas=-.3,mat}){geo=geo.index?geo.toNonIndexed():geo;const p=geo.attributes.position,q=geo.attributes.normal,A=[],v=[0,1,2].map(()=>new T.Vector3),u=[0,1,2].map(()=>new T.Vector3),a=new T.Vector3,b=new T.Vector3;let s=0;
  for(let i=0;i<p.count;i+=3){for(let k=0;k<3;k++)v[k].fromBufferAttribute(p,i+k);a.subVectors(v[1],v[0]);b.subVectors(v[2],v[0]);s+=a.cross(b).length();A.push(s)}
  const L=[],P=new T.Vector3,N=new T.Vector3,D=new T.Vector3;let g=0;
  while(L.length<n&&g++<n*4){const r=Math.random()*s;let lo=0,hi=A.length-1;while(lo<hi){const m=lo+hi>>1;A[m]<r?lo=m+1:hi=m}let e=Math.random(),f=Math.random();if(e+f>1){e=1-e;f=1-f}
    for(let k=0;k<3;k++){v[k].fromBufferAttribute(p,lo*3+k);u[k].fromBufferAttribute(q,lo*3+k)}
    P.copy(v[0]).multiplyScalar(1-e-f).addScaledVector(v[1],e).addScaledVector(v[2],f);N.copy(u[0]).multiplyScalar(1-e-f).addScaledVector(u[1],e).addScaledVector(u[2],f).normalize();
    if(N.y<bas||sauf&&sauf(P))continue;const dd=dir(P,N);D.set(dd[0]+rnd(.3,-.3),dd[1],dd[2]+rnd(.3,-.3)).addScaledVector(N,-D.dot(N));D.addScaledVector(N,-D.dot(N)).normalize();const c=col(P,N),z=rnd(1.14,.84);
    L.push([P.x,P.y,P.z,N.x,N.y,N.z,D.x,D.y,D.z,c[0]*z,c[1]*z,c[2]*z,l*rnd(1.25,.7),w*rnd(1.25,.75),rnd(TAU)])}
  return meches(L,mat)}
const lin=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]},mel3=(a,b,t)=>{t=clamp(t);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
/* roux, roux foncé, roux clair, ventre crème, pointes brunes */
const ROUX=lin('#cf4e12'),FONCE=lin('#7a220a'),CLAIR=lin('#ee8526'),CREME=lin('#f3d9a4'),BRUN=lin('#4a1a10');

/* ---------- forme du corps : un dôme en poire ---------- */
const CO={z0:.35,rx:3.15,rz:3.75,h:1.75},larg=t=>CO.rx*(1+.1*t);
const rho=(x,z)=>{const t=(z-CO.z0)/CO.rz;return Math.hypot(x/larg(t),t)};
const surf=(x,z)=>{const r=Math.min(1,rho(x,z));return CO.h*Math.pow(1-r*r,.55)+.16*Math.exp(-(x*x/3+(z-1.9)**2/2.2))-.1*Math.exp(-(x*x/6+(z+.05)**2/.5))};
const VENTRE=(x,z)=>1-lisse((Math.hypot(x/2.05,(z-2.05)/1.62)+bru(x,z,.16)*.22-.86)/.22);
function coulCorps(p){const x=p.x,z=p.z,n=bru(x,z,.12);let c=mel3(ROUX,CLAIR,.35+n*.9);const r=rho(x,z);
  /* rayures sur les flancs et le front */
  const ray=lisse((Math.sin((z*1.5+Math.abs(x)*.75+n*1.6)*2.1)-.35)*2.4)*lisse((r-.52)/.18);c=mel3(c,FONCE,ray*.85);
  /* masque plus clair autour des yeux et du museau */
  c=mel3(c,CLAIR,.75*(1-lisse((Math.hypot(x/2.35,(z+1)/1.35)-.8)/.25)));c=mel3(c,CREME,.8*(1-lisse((Math.hypot(x/1.75,(z-.05)/.72)-.8)/.3)));
  return mel3(c,CREME,VENTRE(x,z))}
function geoCorps(){const N=72,M=40,P=[],I=[];for(let j=0;j<=M;j++){const r=Math.sin(j/M*Math.PI/2);for(let i=0;i<=N;i++){const a=i/N*TAU,t=r*Math.sin(a),x=larg(t)*r*Math.cos(a),z=CO.z0+CO.rz*t;P.push(x,j===M?0:surf(x,z),z)}}
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;I.push(a,a+1,b,a+1,b+1,b)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}

/* ---------- le monstre ---------- */
const YX=1.12,YZ=-1.38,YR=.8,BZ=.12;
const MON={yeux:[],bras:[],pieds:[],oreilles:[],o:{g:0,d:0},etat:{ouvG:0,ouvD:0,bou:0,sou:1,pup:.3,rx:0,rz:0,col:0,peur:0,grat:0,ech:1},cible:{}};
function monteMonstre(){const g=MON.g=new T.Group;sc.add(g);
  const peau=(c,corps)=>{const m=new T.MeshStandardMaterial({color:c,roughness:.95});if(corps){m.onBeforeCompile=s=>{Object.assign(s.uniforms,FU);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float souffle;'+GL_RESP).replace('#include <begin_vertex>','vec3 transformed=resp(position);')};m.customProgramCacheKey=()=>'peauCorps'}return m};
  const mPeau=peau('#6b2510'),mC=matMeche({corps:1,masque:1}),mP=matMeche({}),mCourt=matMeche({racine:.55,vent:.4});
  const mCorne=new T.MeshStandardMaterial({color:'#e8d3a6',roughness:.42}),mGriffe=new T.MeshStandardMaterial({color:'#2c1a16',roughness:.3}),mDent=new T.MeshPhysicalMaterial({color:'#fff4d8',roughness:.25,clearcoat:.6}),mCouss=new T.MeshStandardMaterial({color:'#8d3a45',roughness:.6});
  /* corps */
  const gc=geoCorps(),corps=objet(gc,peau('#7a2f12',1));g.add(corps);
  g.add(poils(gc,64000,{l:.36,w:.034,mat:mC,bas:-1,col:coulCorps,sauf:p=>[-1,1].some(s=>Math.hypot(p.x-s*YX,p.z-YZ)<YR*.84)||Math.hypot(p.x/.5,(p.z+.62)/.34)<.8,
    dir:(p,n)=>{const r=rho(p.x,p.z),k=r*r*r*1.3,y=Math.hypot(p.x,p.z+.6);const f=p.z<.7?[p.x*.55/(y+.3)+p.x*k*.5,0,(p.z+.6)*.9/(y+.3)+(p.z-CO.z0)*k*.4]:[p.x*.2+p.x*k*.4,0,.9];return[f[0],-r*.8,f[2]]}}));
  /* membres : boudin de fourrure à partir d'un ellipsoïde */
  const boule=(par,x,y,z,rx,ry,rz,n,o={})=>{const q=new T.SphereGeometry(1,28,20);q.scale(rx,ry,rz);q.computeVertexNormals();const m=objet(q,mPeau,x,y,z);if(o.ry)m.rotation.y=o.ry;m.add(poils(q,n,{l:o.l||.3,w:o.w||.032,mat:o.mat||mP,bas:-.25,col:o.col||(p=>{const b=bru(p.x+x*3,p.z+z*3,.13);return mel3(mel3(ROUX,CLAIR,.3+b),FONCE,o.ray?lisse((Math.sin((p.z+z)*4.2+b*2)-.35)*2.4)*.85:0)}),dir:o.dir||((p,v)=>[p.x*.5,-.25,.9])}));par.add(m);return m};
  const griffe=(par,x,y,z,l,ang,mat=mGriffe)=>{const c=new T.ConeGeometry(l*.3,l,12);c.translate(0,l/2,0);c.rotateX(Math.PI/2-.25);const m=objet(c,mat,x,y,z);m.rotation.y=ang;par.add(m);return m};
  for(const s of[-1,1]){const b=new T.Group;b.position.set(s*2.75,1.05,-.05);g.add(b);boule(b,0,0,.95,.62,.6,1.35,5200,{ray:1});boule(b,s*.04,.02,2.25,.72,.6,.72,4600,{l:.26});
    [-.44,-.02,.4].forEach((x,i)=>{const a=x*.55;boule(b,x*1.05,.06,2.82-Math.abs(x)*.25,.24,.25,.36,900,{l:.17,ry:a});griffe(b,x*1.05+Math.sin(a)*.25,.14,3.06-Math.abs(x)*.25,.38,a)});MON.bras.push({g:b,s});
    const p=new T.Group;p.position.set(s*1.55,.75,3.72);g.add(p);boule(p,0,0,0,.92,.85,.7,5200,{l:.27,dir:(q,v)=>[q.x*.8,-.2,q.z+.4]});
    p.add(objet(bossele(new T.SphereGeometry(.4,24,16),.02),mCouss,0,.72,.3)).children.slice(-1)[0].scale.set(1.15,.42,.8);[-.55,0,.55].forEach(x=>{const c=objet(new T.SphereGeometry(.19,18,12),mCouss,x,.66-Math.abs(x)*.18,.66-Math.abs(x)*.22);c.scale.y=.6;p.add(c);boule(p,x*1.15,.25,.66-Math.abs(x)*.2,.27,.34,.28,800,{l:.16});griffe(p,x*1.2,.4,.84-Math.abs(x)*.2,.34,x*.5)});MON.pieds.push({g:p,s});
    /* oreille tombante */
    const o=new T.Group;o.position.set(s*2.15,.95,-2.35);o.rotation.set(0,s*-1.05,0);g.add(o);boule(o,0,.05,-.75,.46,.22,1,3000,{l:.34,dir:(q,v)=>[q.x,-.1,-1],col:p=>mel3(FONCE,ROUX,.2+bru(p.x,p.z,.2))});const inte=objet(new T.SphereGeometry(1,20,14),new T.MeshStandardMaterial({color:'#e08a72',roughness:.8}),0,.2,-.72);inte.scale.set(.2,.14,.62);o.add(inte);MON.oreilles.push({g:o,s});
    /* corne annelée, qui s'enroule vers l'extérieur */
    const cb=new T.CatmullRomCurve3([[0,0,0],[.12,.5,-.45],[.42,.95,-.75],[.9,1.2,-.72],[1.15,1.22,-.35]].map(v=>new T.Vector3(v[0]*s,v[1],v[2]))),tb=new T.TubeGeometry(cb,70,1,18),v=new T.Vector3,c=new T.Vector3,pp=tb.attributes.position;
    for(let i=0;i<pp.count;i++){const k=Math.floor(i/19)/70;cb.getPointAt(k,c);v.fromBufferAttribute(pp,i).sub(c).multiplyScalar(.31*Math.pow(1-k,.7)*(1+.1*Math.abs(Math.sin(k*46))*(1-k))+.012).add(c);pp.setXYZ(i,v.x,v.y,v.z)}tb.computeVertexNormals();
    g.add(objet(tb,mCorne,s*1.15,.75,-2.75));
    /* œil : globe peint, pupille réglable, deux paupières poilues */
    const oe=new T.Group,y0=surf(YX,YZ)-.12;oe.position.set(s*YX,y0,YZ);g.add(oe);const go=new T.SphereGeometry(YR,48,32),up=go.attributes.position,uv=go.attributes.uv;for(let i=0;i<up.count;i++)uv.setXY(i,.5+up.getX(i)/YR/2,.5-up.getZ(i)/YR/2);
    const pup={value:.3},mo=new T.MeshPhysicalMaterial({map:texOeil(),roughness:.16,clearcoat:1,clearcoatRoughness:.04,emissive:'#ffffff',emissiveIntensity:.32});mo.emissiveMap=mo.map;
    mo.onBeforeCompile=q=>{q.uniforms.pup=pup;q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform float pup;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{vec2 e=(vUv-.5)*2.;float a=length(e),f=smoothstep(pup,pup+.035,a);diffuseColor.rgb*=f;totalEmissiveRadiance*=f;}')};
    const glo=objet(go,mo,0,0,0,0);oe.add(glo);const ecl=new T.Mesh(new T.SphereGeometry(.105,14,10),new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}));ecl.position.set(-.27,.73,-.27);ecl.scale.y=.3;oe.add(ecl);
    const pau=(haut)=>{const q=new T.SphereGeometry(YR*1.05,32,16,0,TAU,0,Math.PI/2),m=objet(q,peau('#a3441a'),0,0,0);m.add(poils(q,2600,{l:.15,w:.026,mat:mCourt,bas:-2,col:p=>mel3(ROUX,CLAIR,.25+bru(p.x+s,p.z,.2)),dir:p=>[p.x*.3,0,haut?1:-1]}));
      const cil=new T.TorusGeometry(YR*1.055,.05,8,40);cil.rotateX(Math.PI/2);m.add(objet(cil,mGriffe,0,0,0,0));
      if(haut)for(let i=-4;i<=4;i++){const a=i*.2,k=new T.ConeGeometry(.035,.3,6);k.translate(0,.15,0);k.rotateX(Math.PI/2);const e=objet(k,mGriffe,Math.sin(a)*YR*1.05,.03,Math.cos(a)*YR*1.05,0);e.rotation.set(-.35,a*1.25,0);m.add(e)}oe.add(m);return m};
    const so=boule(g,s*YX,y0+.62,YZ-.98,.74,.2,.2,1700,{l:.3,w:.036,col:p=>mel3(BRUN,FONCE,.2+bru(p.x,p.z,.3)),dir:(q,v)=>[s*.9,.1,-.55]});
    MON.yeux.push({s,oe,glo,ecl,pup,h:pau(1),b:pau(0),so,sz:YZ-.98})}
  /* houppette au sommet du crâne */
  boule(g,0,.95,-3.1,.55,.32,.5,2600,{l:.62,w:.04,dir:(q,v)=>[q.x*1.2,.2,-1],col:p=>mel3(FONCE,ROUX,.3+bru(p.x,p.z,.3))});
  /* truffe */
  const nz=new T.Group;nz.position.set(0,surf(0,-.62)+.1,-.62);g.add(nz);MON.nez=nz;const mN=new T.MeshPhysicalMaterial({color:'#3a1420',roughness:.32,clearcoat:.9,clearcoatRoughness:.2});const n1=objet(new T.SphereGeometry(1,32,24),mN);n1.scale.set(.5,.3,.33);nz.add(n1);for(const s of[-1,1]){const n2=objet(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({color:'#0c0306',roughness:1}),s*.2,.2,.13,0);n2.scale.set(.1,.1,.075);nz.add(n2)}
  /* bulle qui gonfle au rythme du ronflement */
  const bu=MON.bulle=new T.Mesh(new T.SphereGeometry(1,40,28),new T.MeshPhysicalMaterial({color:'#bfe9ff',transparent:true,opacity:.34,roughness:.03,clearcoat:1,envMapIntensity:2.6,depthWrite:false}));const be=new T.Mesh(new T.SphereGeometry(.13,12,8),new T.MeshBasicMaterial({color:'#fff',toneMapped:false}));be.position.set(-.45,.7,-.42);be.scale.y=.4;bu.add(be);g.add(bu);
  monteBouche(g,mDent)}
let _to;function texOeil(){return _to||(_to=peinte(1024,1024,(c,w)=>{const m=w/2,R=w/2;let q=c.createRadialGradient(m,m,0,m,m,R);q.addColorStop(0,'#fffdf4');q.addColorStop(.7,'#fff6df');q.addColorStop(1,'#d79a78');c.fillStyle=q;c.fillRect(0,0,w,w);
    c.lineCap='round';for(let i=0;i<46;i++){let a=rnd(TAU),r=R*rnd(1,.88);c.strokeStyle='rgba(205,60,40,'+rnd(.4,.12)+')';c.lineWidth=rnd(4,1.5);c.beginPath();c.moveTo(m+Math.cos(a)*r,m+Math.sin(a)*r);while(r>R*rnd(.72,.6)){a+=rnd(.09,-.09);r-=R*.05;c.lineTo(m+Math.cos(a)*r,m+Math.sin(a)*r)}c.stroke()}
    const ri=R*.56;q=c.createRadialGradient(m,m,ri*.2,m,m,ri);q.addColorStop(0,'#f8ff7a');q.addColorStop(.4,'#7be04a');q.addColorStop(.78,'#128a63');q.addColorStop(1,'#06382f');c.fillStyle=q;c.beginPath();c.arc(m,m,ri,0,TAU);c.fill();
    for(let i=0;i<260;i++){const a=rnd(TAU),r0=ri*rnd(.5,.2),r1=ri*rnd(.97,.6);c.strokeStyle=Math.random()<.5?'rgba(255,255,170,'+rnd(.4,.1)+')':'rgba(0,60,50,'+rnd(.4,.1)+')';c.lineWidth=rnd(5,1);c.beginPath();c.moveTo(m+Math.cos(a)*r0,m+Math.sin(a)*r0);c.lineTo(m+Math.cos(a+.05)*r1,m+Math.sin(a+.05)*r1);c.stroke()}
    c.strokeStyle='#04241f';c.lineWidth=w*.014;c.beginPath();c.arc(m,m,ri,0,TAU);c.stroke()}))}

/* ---------- la bouche : une surface recalculée quand elle s'ouvre ---------- */
const BO={U:44,Vn:10,cle:''};
function monteBouche(g0,mDent){const g=BO.g=new T.Group;g0.add(g);const{U,Vn}=BO,I=[];for(let j=0;j<Vn;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;I.push(a,b,a+1,a+1,b,b+1)}
  const gi=BO.gi=new T.BufferGeometry;gi.setAttribute('position',new T.BufferAttribute(new Float32Array((U+1)*(Vn+1)*3),3));gi.setAttribute('color',new T.BufferAttribute(new Float32Array((U+1)*(Vn+1)*3),3));gi.setIndex(I);const mi=new T.Mesh(gi,new T.MeshBasicMaterial({vertexColors:true}));mi.frustumCulled=false;g.add(mi);BO.mi=mi;
  const S=BO.S=96,Q=8,J2=[];for(let i=0;i<S;i++)for(let k=0;k<Q;k++){const a=i*Q+k,b=((i+1)%S)*Q+k,c=i*Q+(k+1)%Q,d=((i+1)%S)*Q+(k+1)%Q;J2.push(a,c,b,b,c,d)}BO.Q=Q;const gl=BO.gl=new T.BufferGeometry;gl.setAttribute('position',new T.BufferAttribute(new Float32Array(S*Q*3),3));gl.setIndex(J2);
  const ml=new T.Mesh(gl,new T.MeshPhysicalMaterial({color:'#3d1118',roughness:.55,clearcoat:.25,side:T.DoubleSide}));ml.frustumCulled=false;ml.castShadow=true;g.add(ml);
  const la=BO.la=new T.Group;const l1=objet(new T.SphereGeometry(1,30,20),new T.MeshPhysicalMaterial({color:'#e8606e',roughness:.4,clearcoat:.5}));l1.scale.set(.62,.17,.52);la.add(l1);const l2=objet(new T.CapsuleGeometry(.03,.62,4,8),new T.MeshStandardMaterial({color:'#a93848',roughness:.7}),0,.16,-.02,0);l2.rotation.x=Math.PI/2;la.add(l2);g.add(la);
  const dent=(u,haut,l,r)=>{const c=new T.ConeGeometry(r,l,14);c.translate(0,l/2-.05,0);c.rotateX(haut?Math.PI/2-.12:-Math.PI/2+.32);const m=objet(c,mDent);m.scale.y=.75;g.add(m);return{m,u,haut}};
  BO.dents=[...[-.78,-.5,-.2,.2,.5,.78].map(u=>dent(u,1,Math.abs(u)===.5?.44:.27,.13)),dent(-.56,0,.52,.15),dent(.56,0,.52,.15),...[-.24,0,.24].map(u=>dent(u,0,.2,.1))]}
function formeBouche(o,s,tr){const cle=[o.toFixed(2),s.toFixed(2),tr.toFixed(2)].join();if(cle===BO.cle)return;BO.cle=cle;const{U,Vn,S,Q}=BO,w=1.42-.22*o,f=u=>Math.pow(Math.max(0,1-u*u),.62);
  const zU=u=>BZ+.3*s*(1-u*u)-.18*o*f(u)+tr*.05*Math.sin(u*17),zL=u=>zU(u)+.02+o*1.72*f(u)*(1+tr*.05*Math.sin(u*13)),hy=(x,z)=>surf(x,z)+.27;
  const p=BO.gi.attributes.position,c=BO.gi.attributes.color;for(let j=0;j<=Vn;j++)for(let i=0;i<=U;i++){const u=i/U*2-1,v=j/Vn,x=u*w,z=lerp(zU(u),zL(u),v),k=j*(U+1)+i,b=Math.min(v*1.6,(1-v)*1.1,(1-Math.abs(u))*1.4),q=.22+.78*Math.pow(1-clamp(b*1.9),2);p.setXYZ(k,x,hy(x,z),z);c.setXYZ(k,.36*q,.035*q,.055*q)}
  p.needsUpdate=c.needsUpdate=true;BO.mi.visible=o>.03;
  const C=[];for(let i=0;i<S;i++){const a=i/S*TAU,u=Math.cos(a),x=u*w,z=Math.sin(a)>0?zL(u):zU(u);C.push([x,hy(x,z)-.02,z])}const q=BO.gl.attributes.position,r0=.055+.035*o;
  C.forEach((e,i)=>{const a=C[(i+S-1)%S],b=C[(i+1)%S];let tx=b[0]-a[0],tz=b[2]-a[2],l=Math.hypot(tx,tz);if(l<.01){tx=0;tz=1;l=1}for(let k=0;k<Q;k++){const t=k/Q*TAU,n=Math.cos(t)*r0;q.setXYZ(i*Q+k,e[0]-tz/l*n,e[1]+Math.sin(t)*r0,e[2]+tx/l*n)}});q.needsUpdate=true;BO.gl.computeVertexNormals();
  for(const d of BO.dents){const x=d.u*w,z=d.haut?zU(d.u)+.02:zL(d.u)-.02;d.m.position.set(x,hy(x,z)-(d.haut?0:-.02),z);d.m.visible=!d.haut&&Math.abs(d.u)>.5||o>.16;const k=d.haut||Math.abs(d.u)<.5?lisse(o*2.4):1;d.m.scale.set(k||.01,.75*(k||.01),k||.01)}
  const zl=zL(0)-.52*lisse(o*1.4);BO.la.position.set(0,hy(0,zl)+.02,zl);const k=lisse((o-.12)*2);BO.la.visible=k>.02;BO.la.scale.set(k*.95,k,k);
  MASQUE.bouche=C.map(e=>[e[0],e[2]]);MASQUE.sale=1}

/* applique l'état du monstre (yeux, bouche, bras, respiration) à chaque image */
function majMonstre(dt){const E=MON.etat,C=MON.cible;for(const k in C)E[k]+=(C[k]-E[k])*Math.min(1,dt*(MON.vit&&MON.vit[k]||6));const t=G.clock;
  FU.t.value=t;FU.onde.value+=((MON.onde||0)-FU.onde.value)*Math.min(1,dt*9);FU.heris.value+=((MON.heris||0)-FU.heris.value)*Math.min(1,dt*8);FU.souffle.value=MON.souffle||0;const b=FU.souffle.value;
  for(const y of MON.yeux){const o=clamp(y.s<0?E.ouvG:E.ouvD,0,1.15);y.h.rotation.x=lerp(-1.18,-2.62,o);y.b.rotation.x=lerp(1.96,2.6,o);y.glo.rotation.set(E.rz,0,-E.rx);y.glo.scale.setScalar(1);y.pup.value=E.pup*(1+.03*Math.sin(t*2.3));y.ecl.visible=o>.25;
    y.oe.position.z=YZ-.03*b;y.oe.scale.setScalar(1+.12*E.peur);y.so.position.z=y.sz-.1*o-.12*E.peur-.03*b;y.so.position.y=surf(YX,YZ)+.5+.16*E.col;y.so.rotation.y=y.s*(-.12+.5*E.col-.42*E.peur)}
  formeBouche(clamp(E.bou+(MON.parle||0)),E.sou,E.peur*(.6+.4*Math.sin(t*40)));
  BO.g.position.set(0,.27*b,-.05*b);
  MON.nez.position.z=-.62-.04*b;MON.nez.scale.set(1+.07*b,1,1+.05*b);
  const lg=V.W>12;for(const B of MON.bras){const ea=(lg?.72:.2)+.03*b,dr=B.s>0;let a=B.s*ea,y=1.05,rx=.16;if(dr&&E.grat>.01){const q=lisse(E.grat);a=lerp(a,-.86+.17*Math.sin(t*9)*q,q);y=lerp(y,2.55,q);rx=lerp(rx,.1,q)}if(E.peur>.01){a+=B.s*E.peur*(.5+.35*Math.sin(t*22+B.s));}B.g.rotation.set(rx,a,0);B.g.position.y=y}
  for(const P of MON.pieds)P.g.rotation.set(0,P.s*.14+(E.grat>.3?P.s*.05*Math.sin(t*9):0)+E.peur*.3*Math.sin(t*24+P.s),0);
  for(const O of MON.oreilles){O.v=(O.v||0)*Math.exp(-dt*3.5);O.g.rotation.y=O.s*(-1.05+.22*Math.sin(t*26)*O.v+.45*E.col-.3*E.peur);O.g.rotation.x=.12*O.v}
  /* bulle du nez */
  const bu=MON.bulle,k=MON.bul||0;bu.visible=k>.03;if(bu.visible){const r=.62*k;bu.position.set(.34+r*.55,surf(.3,-.6)+.25+r*.7,-.5+r*.35);bu.scale.set(r,r*(1+.03*Math.sin(t*7)),r)}
  if(!MON.fuit){const e=E.ech*MON.taille;MON.g.scale.setScalar(e);const j=E.peur*.05;MON.g.position.set(rnd(j,-j),0,rnd(j,-j)+MON.dz+(1-E.ech)*.4)}
  MASQUE.peint()}

/* ---------- la clairière ---------- */
const DEC={};
function monteClairiere(){
  sc.background=new T.Color('#0b1a1c');eclaire({ciel:'#a8d4ea',sol:'#33502c',hemi:.62,soleil:'#ffeccb',force:1.62,pos:[-7,13,-6],flou:4,env:ciel({haut:'#16324a',bas:'#7fa9b5',sol:'#1d2a1a',nuages:'#d5e6ee',dens:.35,soleil:[.3,.2,.06,'#fff3d0']})});
  /* terre et mousse */
  const n=512,h=nuage(n,6,6,.58,3),h2=nuage(n,4,4,.5,8),A=pal('#1c2a16','#33441f','#4b3b26','#5d4a30');const m=varie(matStd(matiere({n,h,force:3.2,col:(k,x,y,o)=>{const a=clamp(h2[k]*1.6+.5);mel(A[0],A[1],h[k]*.6+.5,o);const t=[0,0,0];mel(A[2],A[3],h[k]*.6+.5,t);mel(o,t,lisse((a-.5)*3),o)},rug:()=>.95})),.4,.11);const s=sol(m,5,46,26);
  /* nid de terre battue sous le monstre */
  const nid=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshStandardMaterial({map:peinte(512,512,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,w*.1,w/2,w/2,w/2);g.addColorStop(0,'rgba(92,66,40,1)');g.addColorStop(.78,'rgba(74,54,32,.95)');g.addColorStop(1,'rgba(60,50,30,0)');c.fillStyle=g;c.fillRect(0,0,w,w);for(let i=0;i<900;i++){c.globalAlpha=rnd(.35,.05);c.fillStyle=un(['#2e2012','#7d5d38','#a07a4a','#493420']);const a=rnd(TAU),r=Math.sqrt(Math.random())*w*.44;c.beginPath();c.ellipse(w/2+Math.cos(a)*r,w/2+Math.sin(a)*r,rnd(9,2),rnd(5,1),rnd(TAU),0,TAU);c.fill()}}),transparent:true,roughness:1}));nid.rotation.x=-Math.PI/2;nid.scale.set(3.9,4.3,1);nid.position.set(0,.02,.35);nid.receiveShadow=true;sc.add(nid);
  /* herbe : même technique que la fourrure, en touffes */
  const V1=lin('#2f6b2c'),V2=lin('#6fa838'),V3=lin('#1d5146'),V4=lin('#a9c455'),L=[];let g=0;while(L.length<46000&&g++<2e5){const x=rnd(10.5,-10.5),z=rnd(6.2,-6.8),r=rho(x*.93,CO.z0+(z-CO.z0)*.92),q=bru(x,z,.09);if(r<.98||Math.random()>.55+q*1.3+.25)continue;const a=q*7+rnd(.9,-.9),c=mel3(mel3(V1,V2,.45+q*1.1+rnd(.25,-.25)),q<-.1?V3:V4,rnd(.4)),k=rnd(1.1,.85)*(r<1.12?1.25:1);const dx=Math.cos(a)+(r<1.25?x*.35:0),dz=Math.sin(a)+(r<1.25?(z-.3)*.35:0),l=Math.hypot(dx,dz)||1;L.push([x,0,z,0,1,0,dx/l,0,dz/l,c[0]*k,c[1]*k,c[2]*k,rnd(.62,.3)*(1+q*.4),rnd(.052,.03),rnd(TAU)])}
  sc.add(meches(L,matMeche({masque:1,poil:0,vent:2.2,racine:.22,dessus:1.2})));
  /* fougères : frondes en mèches larges disposées le long d'une nervure */
  const F=[],fou=(x,z,r,n)=>{for(let k=0;k<n;k++){const a=k/n*TAU+rnd(.3),lo=r*rnd(1.1,.8);for(let i=2;i<26;i++){const u=i/26,X=x+Math.cos(a)*lo*u,Z=z+Math.sin(a)*lo*u,Y=.1+Math.sin(u*2.5)*r*.42;for(const s of[-1,1]){const b=a+s*(1.25-.5*u),c=mel3(lin('#23682f'),lin('#8cc04a'),u*.8+rnd(.2,-.1));F.push([X,Y,Z,0,1,0,Math.cos(b),-.15,Math.sin(b),...c,r*.34*Math.sin(Math.PI*(u*.86+.12)),r*.05,rnd(TAU)])}}}};
  DEC.fougeres=[[-7.9,-3.4,1.9,9],[8,-3.7,2,9],[-8.2,3.9,1.8,8],[7.7,4.2,1.7,8],[-5.9,4.7,1.2,7],[5.8,-4.6,1.3,7],[-4.6,-4.7,.9,6],[4.6,4.9,.8,6]];for(const f of DEC.fougeres)fou(...f);sc.add(meches(F,matMeche({poil:0,vent:1.6,racine:.55,dessus:1.1})));
  /* pierres moussues */
  const mPi=matStd(matiere({n:256,h:nuage(256,5,6,.6,21),force:3,col:(k,x,y,o)=>mel([84,90,92],[146,150,146],bruitT[k]*.7+.5,o),rug:()=>.9}));for(const[x,z,r]of[[-4.55,3.1,.42],[-4.8,2.5,.26],[4.7,-3.3,.4],[-6.6,1.9,.6],[6.9,-1.9,.7],[7.5,-1.3,.35],[-7.2,-1.4,.5],[6.3,3.1,.5],[-4.5,-3.6,.3]]){const p=objet(bossele(new T.IcosahedronGeometry(r,5),r*.13,2/r,x),mPi,x,r*.25,z);p.scale.y=.62;sc.add(p)}
  /* repères des deux bords : champignons bleus à gauche, souche et lanterne à droite */
  const ch=DEC.gauche=new T.Group,mCh=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.45,clearcoat:.15,envMapIntensity:.4,emissive:'#0a6cff',emissiveIntensity:.2}),mTi=new T.MeshStandardMaterial({color:'#dff3f5',roughness:.7,emissive:'#5fd0ff',emissiveIntensity:.18});
  const cham=(x,z,r,hh)=>{const pr=[[0,.62],[.25,.6],[.55,.46],[.82,.2],[1,-.08],[.96,-.16],[.7,-.1],[.2,-.06]].map(p=>new T.Vector2(p[0]*r,p[1]*r)),q=new T.LatheGeometry(new T.SplineCurve(pr).getPoints(26),36),c=[],o=new T.Color;for(let i=0;i<q.attributes.position.count;i++){const X=q.attributes.position.getX(i)/r,Z=q.attributes.position.getZ(i)/r,d=Math.hypot(X,Z);let k=0;for(let j=0;j<11;j++){const a=j*2.4,e=j?.3+.055*j:0;if(Math.hypot(X-Math.cos(a)*e,Z-Math.sin(a)*e)<.1)k=1}o.set(k?'#eaffff':'#0f6fd0').lerp(new T.Color('#49e0ff'),k?0:d*d*.8);c.push(o.r,o.g,o.b)}q.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=objet(q,mCh,x,hh,z);m.rotation.set(rnd(.2,-.1),rnd(TAU),rnd(.2,-.2));ch.add(m);const t=objet(new T.CylinderGeometry(r*.2,r*.28,hh+.1,14),mTi,x,hh/2,z);ch.add(t)};
  cham(0,0,.62,1);cham(-.75,.55,.4,.7);cham(.6,.72,.34,.6);cham(-.35,-.8,.3,.55);cham(.15,1.15,.24,.42);sc.add(ch);const lb=new T.PointLight('#4cc4ff',.7,5.5,1.6);lb.position.set(0,2,.3);ch.add(lb);
  const so=DEC.droite=new T.Group,mE=new T.MeshStandardMaterial({color:'#5a3d26',roughness:.95});so.add(objet(bossele(new T.CylinderGeometry(.82,1.02,.7,40,3),.07,1.5,4),mE,0,.35,0));const bois=objet(new T.CircleGeometry(.79,48),new T.MeshStandardMaterial({roughness:.8,map:peinte(512,512,(c,w)=>{c.fillStyle='#c99a5e';c.fillRect(0,0,w,w);for(let i=1;i<24;i++){c.strokeStyle='rgba(110,66,30,'+rnd(.65,.25)+')';c.lineWidth=rnd(6,2);c.beginPath();for(let a=0;a<=TAU+.05;a+=.1){const r=i*10.5*(1+.03*Math.sin(a*3+1)+.015*Math.sin(a*7+i*.3));c.lineTo(w/2+Math.cos(a)*r,w/2+Math.sin(a)*r)}c.stroke()}for(let i=0;i<7;i++){const a=rnd(TAU);c.strokeStyle='rgba(60,34,16,.7)';c.lineWidth=3;c.beginPath();c.moveTo(w/2,w/2);c.lineTo(w/2+Math.cos(a)*w*rnd(.42,.2),w/2+Math.sin(a)*w*rnd(.42,.2));c.stroke()}})}),0,.72,0);bois.rotation.x=-Math.PI/2;so.add(bois);
  for(let i=0;i<6;i++){const a=i/6*TAU+.3,r=objet(new T.ConeGeometry(.22,1.1,10),mE,Math.cos(a)*1.15,.1,Math.sin(a)*1.15);r.rotation.set(0,-a,-1.45,'YXZ');so.add(r)}
  const la=new T.Group;la.position.set(.05,.74,-.02);la.scale.setScalar(.8);so.add(la);const lt=new T.MeshStandardMaterial({color:'#b8863a',metalness:.9,roughness:.32});la.add(objet(new T.CylinderGeometry(.36,.42,.12,28),lt,0,.06,0),objet(new T.CylinderGeometry(.12,.38,.24,28),lt,0,1.02,0));const ve=new T.Mesh(new T.CylinderGeometry(.3,.33,.78,28),new T.MeshBasicMaterial({color:'#ffd27a',toneMapped:false}));ve.position.y=.51;la.add(ve);for(let i=0;i<4;i++){const a=i/4*TAU+.4;la.add(objet(new T.CylinderGeometry(.03,.03,.86,8),lt,Math.cos(a)*.36,.5,Math.sin(a)*.36))}const an=objet(new T.TorusGeometry(.26,.03,8,28),lt,0,1.24,.05);an.rotation.x=Math.PI/2-.4;la.add(an);
  const ll=DEC.lampe=new T.PointLight('#ffb04a',2.6,6.5,1.5);ll.position.set(0,2.1,0);so.add(ll);const hl=new T.Mesh(new T.PlaneGeometry(4.4,4.4),new T.MeshBasicMaterial({map:halo(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:'#ffb85a',opacity:.5}));hl.rotation.x=-Math.PI/2;hl.position.y=2;so.add(hl);sc.add(so);
  /* feuilles tombées, petites fleurs */
  const gf=new T.ShapeGeometry(forme(Array.from({length:20},(_,i)=>{const a=i/20*TAU;return[Math.cos(a)*(1-.25*Math.cos(a)),Math.sin(a)*.5]}))),mf=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8,color:0xffffff}),fe=new T.InstancedMesh(gf,mf,130),M=new T.Matrix4;for(let i=0;i<130;i++){let x,z;do{x=rnd(10,-10);z=rnd(5.4,-5.6)}while(rho(x,z)<1.12);M.copy(mat4(x,rnd(.34,.2),z,-Math.PI/2+rnd(.5,-.5),rnd(.5,-.5),rnd(TAU),rnd(.2,.11)));fe.setMatrixAt(i,M);fe.setColorAt(i,new T.Color(un(['#c8541c','#e09a2a','#a8331c','#d8b13a','#8a5a22'])))}fe.castShadow=fe.receiveShadow=true;sc.add(fe);
  const ge=fusion([0,1,2,3,4].map(i=>[new T.SphereGeometry(1,10,6),mat4(Math.cos(i*TAU/5)*.8,0,Math.sin(i*TAU/5)*.8,0,-i*TAU/5,0,.62,.14,.4),'#ffffff']).concat([[new T.SphereGeometry(.42,10,8),mat4(0,.12,0),'#ffc928']])),fl=new T.InstancedMesh(ge,new T.MeshStandardMaterial({vertexColors:true,roughness:.7}),90);for(let i=0;i<90;i++){let x,z;const c=[rnd(9.5,-9.5),rnd(5,-5)];x=c[0];z=c[1];while(rho(x,z)<1.15){x=rnd(9.5,-9.5);z=rnd(5,-5)}fl.setMatrixAt(i,mat4(x,rnd(.5,.38),z,rnd(.3,-.3),rnd(TAU),rnd(.3,-.3),rnd(.12,.07)));fl.setColorAt(i,new T.Color(un(['#ffffff','#ffe3f1','#d9e6ff'])))}fl.castShadow=true;sc.add(fl);
  /* lucioles */
  const nl=46,lu=DEC.luc=new T.Points(new T.BufferGeometry,new T.PointsMaterial({map:halo(),size:.62,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,color:'#e9ff8a',vertexColors:true}));lu.userData.b=Array.from({length:nl},()=>[rnd(9.5,-9.5),rnd(5,-5),rnd(TAU),rnd(1.4,.6)]);lu.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(nl*3),3));lu.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(nl*3),3));lu.frustumCulled=false;sc.add(lu);
  /* les Z du dormeur */
  DEC.z=Array.from({length:4},()=>{const p=new T.Sprite(new T.SpriteMaterial({map:texZ(),transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));p.visible=false;p.renderOrder=8;sc.add(p);return p});DEC.iz=0;
  monteChaussettes()}
let _ha;const halo=()=>_ha||(_ha=peinte(128,128,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}));
let _tz;const texZ=()=>_tz||(_tz=peinte(256,256,(c,w)=>{c.font='220px "Lilita One",system-ui';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=26;c.strokeStyle='#173b54';c.strokeText('Z',w/2,w/2+8);c.fillStyle='#fff';c.fillText('Z',w/2,w/2+8)}));
function lanceZ(){const p=DEC.z[DEC.iz++%4];p.userData={t:0,x:.75,z:-.35};p.visible=true}
function majClairiere(dt){const t=G.clock,l=DEC.luc,p=l.geometry.attributes.position,c=l.geometry.attributes.color;l.userData.b.forEach(([x,z,f,v],i)=>{const k=Math.pow(.5+.5*Math.sin(t*v*1.7+f),3);p.setXYZ(i,x+Math.sin(t*.31*v+f)*.9,2.6,z+Math.cos(t*.27*v+f*2)*.8);c.setXYZ(i,k,k,k)});p.needsUpdate=c.needsUpdate=true;
  DEC.lampe.intensity=2.6+.25*Math.sin(t*9)*Math.sin(t*5.3);
  for(const z of DEC.z)if(z.visible){const u=z.userData;u.t+=dt;const k=u.t/3.4;if(k>=1){z.visible=false;continue}z.position.set(u.x+1.5*k+.18*Math.sin(u.t*3),3,u.z-1.5*k);z.scale.setScalar(.35+.65*k);z.material.opacity=Math.min(1,k*6,(1-k)*2.5);z.material.rotation=-.2+.25*Math.sin(u.t*2)}
  for(const s of CHAU.L)majChau(s,dt)}
/* met les repères à leur place selon la forme de l'image */
function placeDecor(){const w=V.W/2,lg=V.W>12;MON.taille=lg?1:.93;MON.dz=lg?.1:.42;DEC.gauche.position.set(-w+(lg?1.5:.85),0,lg?.4:-1.75);DEC.droite.position.set(w-(lg?1.6:.85),0,lg?.4:-1.9);const e=lg?1.15:.74;DEC.gauche.scale.setScalar(e);DEC.droite.scale.setScalar(e)}

/* ---------- les chaussettes ---------- */
const MOTIFS=[['rose à rayures','#ff5c9a','#fff1d8','r'],['bleue à pois','#1f7ae0','#ffe14d','p'],['verte à rayures','#19a05a','#d8ff6a','r'],['violette à étoiles','#7a3fd0','#ffd84d','e'],['rouge à pois','#e0332c','#ffffff','p'],['jaune à zigzags','#ffc21f','#d2401e','z'],['turquoise à cœurs','#12b5b0','#ff4f7d','c'],['orange à zigzags','#ff7a1f','#3a1f6b','z']];
const CHAU={L:[],tas:null};
function texChau([,a,b,m]){const t=peinte(512,512,(c,w)=>{c.fillStyle=a;c.fillRect(0,0,w,w);c.fillStyle=c.strokeStyle=b;const e=w/8;if(m==='r')for(let i=0;i<8;i+=1)c.fillRect(0,i*e,w,e*.42);
    if(m==='z'){c.lineWidth=e*.3;for(let j=0;j<8;j++){c.beginPath();for(let i=-1;i<=16;i++)c.lineTo(i*e/2,j*e+(i%2?e*.42:0)+e*.2);c.stroke()}}
    if(m==='p'||m==='e'||m==='c')for(let j=0;j<8;j++)for(let i=0;i<8;i++){const x=(i+(j%2?.5:0)+.25)*e,y=(j+.5)*e,r=e*.27;c.beginPath();if(m==='p')c.arc(x,y,r,0,TAU);else if(m==='e')for(let k=0;k<10;k++){const q=k%2?r*.5:r*1.25,f=k*TAU/10-TAU/4;c.lineTo(x+Math.cos(f)*q,y+Math.sin(f)*q)}else{c.moveTo(x,y-r);c.bezierCurveTo(x-r*1.7,y+r*.2,x-r*.7,y+r*1.3,x,y+r*.35);c.bezierCurveTo(x+r*.7,y+r*1.3,x+r*1.7,y+r*.2,x,y-r)}c.fill()}
    /* mailles */
    c.globalAlpha=.16;for(let j=0;j<64;j++)for(let i=0;i<64;i++){c.fillStyle=(i+j)%2?'#000':'#fff';c.beginPath();c.ellipse(i*8+4,j*8+4,1.6,4,(i%2?.5:-.5),0,TAU);c.fill()}},1);t.repeat.set(.62,.62);return t}
function geoChau(){const s=new T.Shape;s.moveTo(-.3,.95);s.lineTo(.3,.95);s.lineTo(.3,.1);s.bezierCurveTo(.3,-.15,.42,-.22,.72,-.28);s.bezierCurveTo(1.12,-.36,1.12,-.86,.72,-.86);s.lineTo(.05,-.84);s.bezierCurveTo(-.3,-.82,-.42,-.55,-.34,-.25);s.lineTo(-.3,.95);
  const f=new T.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelThickness:.09,bevelSize:.07,bevelSegments:5,curveSegments:18});f.translate(-.2,0,-.03);
  const b=new T.CapsuleGeometry(.13,.56,6,14);b.rotateZ(Math.PI/2);b.translate(-.2,.98,0);b.scale(1,1,1);const ta=new T.SphereGeometry(.2,18,12);ta.scale(1,1.15,.62);ta.translate(-.44,-.58,.03);const bo=new T.SphereGeometry(.27,20,14);bo.scale(1,1,.5);bo.translate(.55,-.57,.03);return{f,x:fusion([[b],[ta],[bo]])}}
function monteChaussettes(){const g=geoChau();CHAU.m=MOTIFS.map(q=>{const o=new T.Group,a=new T.Mesh(g.f,new T.MeshStandardMaterial({map:texChau(q),color:'#dcdcdc',roughness:.92,envMapIntensity:.35})),b=new T.Mesh(g.x,new T.MeshStandardMaterial({color:q[2],roughness:.92}));a.castShadow=b.castShadow=true;a.receiveShadow=b.receiveShadow=true;o.add(a,b);return o});
  /* le butin caché sous le monstre */
  const t=CHAU.tas=new T.Group;for(let i=0;i<84;i++){const q=CHAU.m[i%8].clone(),a=i*2.4,r=Math.sqrt(i/84)*2.5;const k=1-r/2.5;q.position.set(Math.cos(a)*r*.95,.12+k*.75+rnd(.1),.45+Math.sin(a)*r);q.rotation.set(-Math.PI/2+rnd(.35,-.35),rnd(.35,-.35),rnd(TAU));q.scale.setScalar(rnd(.72,.56));t.add(q)}regroupe(t);t.visible=false;sc.add(t)}
function majChau(s,dt){s.t+=dt;const m=s.m;if(s.ph==='ventre'){const k=lisse(s.t*1.6);m.position.set(s.x,surf(s.x,s.z)+.5+FU.souffle.value*.4,s.z);m.rotation.set(-Math.PI/2+.05,0,.35+.05*Math.sin(G.clock*1.5));m.scale.setScalar(.72*k)}
  else if(s.ph==='vole'){const k=lisse(s.t/1.7);m.position.set(lerp(s.x0,s.x1,k),lerp(2.4,.66,k)+Math.sin(k*Math.PI)*2.2,lerp(s.z0,s.z1,k));m.rotation.set(-Math.PI/2,0,.35+k*TAU+s.r*k);m.scale.setScalar(lerp(.72,s.e,k)*(1+.35*Math.sin(k*Math.PI)))}
  else if(s.ph==='rend'){m.scale.multiplyScalar(Math.exp(-dt*5));if(s.t>1){sc.remove(m);s.fini=1}}}
function poseChau(i){const m=CHAU.m[i%8].clone();m.scale.setScalar(.01);sc.add(m);const s={m,i,t:0,ph:'ventre',x:.1,z:1.62};CHAU.L.push(s);return s}
/* rangée des chaussettes sauvées : le long des deux bords, dans l'herbe */
function range(s,cote,k){const w=V.W/2,lg=V.W>12,p=lg?[[1,2.3],[2,3.3],[.9,-1.9],[2.1,-2.7]][k%4]:[.55,.35+.95*(k%4)];Object.assign(s,{ph:'vole',t:0,x0:s.x,z0:s.z,x1:cote*(w-p[0]),z1:p[1],r:rnd(.5,-.5),e:lg?.62:.48})}
function videChau(){for(const s of CHAU.L)sc.remove(s.m);CHAU.L.length=0}
/* finesse : moins de mèches si le PC peine */
function densite(q){for(const m of MECHES)m.geometry.instanceCount=Math.round(m.userData.n*q)}
