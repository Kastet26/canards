/* Vaisseau en détresse : le décor, vu de dessus.
   Le vaisseau est une image calculée d'avance avec Blender (plein soleil, hublots, gyrophares), découpée en éclats pour pouvoir exploser ;
   tout le reste est vivant : étoiles et nébuleuse qui défilent, menaces en 3D, tirs, impacts, incendies, saut hyperspatial. */
const SCENE=(()=>{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,PI=Math.PI,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0],lisse=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const T3=THREE,MW=14.4,MH=21.6,K=.265;   /* l'image du vaisseau couvre MW × MH mètres du modèle ; K = mètres du modèle vers unités de l'écran (hauteur de l'écran = 10) */
const R=new T3.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});R.setPixelRatio(1);R.setClearColor(0,1);
const sc=new T3.Scene(),cam=new T3.OrthographicCamera(-8,8,5,-5,1,200);cam.position.set(0,0,80);
let LW=16,PXU=100,PX=1;const LH=10;
const comp=new T3.EffectComposer(R,new T3.WebGLRenderTarget(64,64,{samples:4})),bloom=new T3.UnrealBloomPass(new T3.Vector2(256,256),.62,.55,.86);comp.addPass(new T3.RenderPass(sc,cam));comp.addPass(bloom);
const charge=new T3.TextureLoader(),img=(u,f)=>{const t=charge.load('img/'+u,f,undefined,()=>{t.absente=true});t.anisotropy=4;return t};
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
const rondT=new T3.CanvasTexture(toile(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,.62)');g.addColorStop(.5,'rgba(255,255,255,.17)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}));
const BRUIT=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return br(p)*.5+br(p*2.03+7.1)*.25+br(p*4.01+3.3)*.125+br(p*8.1+1.7)*.0625;}
vec3 feu(float t){return clamp(vec3(t*2.3,t*t*1.75,t*t*t*t*2.1),0.,1.);}`;
const VS='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const add=(u,fs,o={})=>new T3.ShaderMaterial(Object.assign({uniforms:u,vertexShader:VS,fragmentShader:'precision highp float;varying vec2 v;'+BRUIT+fs,blending:T3.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false},o));
const plan=(w,h,mat,ordre=0)=>{const m=new T3.Mesh(new T3.PlaneGeometry(w,h),mat);m.renderOrder=ordre;m.frustumCulled=false;return m};
const halo=(g,col,t,x,y,ordre=6)=>{const m=plan(t,t,new T3.MeshBasicMaterial({map:rondT,color:col,blending:T3.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false}),ordre);m.position.set(x,y,1.5);g.add(m);return m};

/* ---------- le fond : nébuleuse et trois couches d'étoiles ---------- */
const tNeb=img('nebuleuse.webp');tNeb.wrapS=tNeb.wrapT=T3.RepeatWrapping;
const fondU={tN:{value:tNeb},uA:{value:1.6},uT:{value:0},uD:{value:0},uF:{value:0},uLum:{value:1},uEclat:{value:0},uC1:{value:new T3.Vector3(.16,.3,.55)},uC2:{value:new T3.Vector3(.5,.26,.14)}};
const fond=new T3.Mesh(new T3.PlaneGeometry(2,2),new T3.ShaderMaterial({uniforms:fondU,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 v;uniform sampler2D tN;uniform float uA,uT,uD,uF,uLum,uEclat;uniform vec3 uC1,uC2;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 et(vec2 uv,float ech,float seuil,float vit){uv.y+=uD*vit;vec2 g=uv*ech,id=floor(g),f=fract(g);vec3 c=vec3(0.);
  for(int j=-2;j<=2;j++){vec2 k=id+vec2(0.,float(j));float n=h21(k);if(n<seuil)continue;
    vec2 o=vec2(.15+.7*h21(k+7.1),h21(k+3.7)),d=f-vec2(0.,float(j))-o;float b=(n-seuil)/(1.-seuil),s=.016+.034*b*b*b;d.x*=1.+uF*1.4;d.y/=1.+uF*min(.85/s,16.+30.*h21(k+5.3));float e=dot(d,d)/(s*s);
    c+=mix(mix(vec3(.7,.82,1.),vec3(1.,.86,.7),h21(k+9.9)),vec3(.55,.75,1.),uF*.75)*(exp(-e)*.7+exp(-e*7.)*.9)*(.8+.2*sin(uT*(1.5+5.*h21(k+1.3))+n*40.))*(.3+1.7*b*b);}
  return c;}
void main(){vec2 p=vec2((v.x-.5)*uA,v.y-.5),q=p*.5+vec2(0.,uD*.012);
  vec3 a=texture2D(tN,q).rgb,b=texture2D(tN,q*1.9+vec2(.37,.11+uD*.02)).rgb;float g1=a.r*.9+b.r*.35,g2=a.g*.9+b.g*.3,ps=clamp(a.b*.9+b.b*.3,0.,1.);
  vec3 c=vec3(.008,.011,.022)+uC1*g1*g1*2.1+uC2*g2*g2*1.75+vec3(1.,.92,.84)*pow(g1*g2,1.4)*.95;c*=1.-.8*clamp(ps*1.25-.12,0.,1.);c*=uLum;
  c+=(et(p,7.,.5,.05)*.55+et(p+3.1,15.,.6,.09)*.42+et(p+7.7,29.,.68,.16)*.32)*(1.-.6*ps)*(1.+uF*1.2);
  if(uF>.01){float cl=h21(vec2(floor(p.x*170.),3.)),yv=fract(p.y*(.5+cl)+uD*(.011+.03*cl)+cl*7.);c=c*(1.-.45*uF)+vec3(.3,.55,1.)*pow(cl,7.)*smoothstep(0.,.08,yv)*smoothstep(1.,.25,yv)*uF*.9+vec3(.03,.07,.2)*uF*(1.-smoothstep(0.,.9,abs(p.x)));}
  c+=vec3(.55,.78,1.)*uEclat;c*=1.-.3*smoothstep(.35,1.05,length(p*vec2(1.25/uA,1.25)));gl_FragColor=vec4(c,1.);}`}));fond.frustumCulled=false;fond.renderOrder=-100;sc.add(fond);

/* les grands décors lointains : planètes calculées d'avance, étoile vivante.
   Ils testent la profondeur : dessinés après les menaces (objets opaques), ils doivent pourtant rester derrière elles. */
const decors=new T3.Group();sc.add(decors);const DEC=[];
function planete(f,taille,x,y,sect){const t=img(f),m=plan(taille,taille,new T3.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,depthTest:true,premultipliedAlpha:false,opacity:0}),-50);m.position.set(x,y,-20);m.userData={sect,x,y,t,dy:0};decors.add(m);DEC.push(m);return m}
planete('p_anneaux.webp',7.4,-.8,-2.6,0);planete('p_glace.webp',4.4,.86,1.9,1);planete('p_rouge.webp',3.8,-.85,1.3,2);planete('p_verte.webp',5.6,.87,-2.7,3);planete('p_terre.webp',8.4,-.5,-3.3,5);for(const m of DEC)if(m.userData.sect<5)m.material.color.setScalar(.8);
const soleilU={uT:{value:0},uI:{value:0}};
const astre=plan(13,13,add(soleilU,`uniform float uT,uI;void main(){vec2 p=(v-.5)*2.;float r=length(p),a=atan(p.y,p.x);
  float n=fbm(p*5.+vec2(uT*.05,-uT*.03))*.6+fbm(p*11.-vec2(uT*.07,uT*.02))*.4,d=smoothstep(.36,.345,r);
  vec3 c=feu(.62+.5*n-.25*r*r*6.)*d*1.15;float co=exp(-max(r-.34,0.)*5.5)*(.45+.75*fbm(vec2(a*2.5+sin(r*9.-uT*.4)*.3,r*5.-uT*.25)));
  c+=vec3(1.,.42,.1)*co*(1.-d)*.95+vec3(1.,.75,.4)*exp(-max(r-.34,0.)*16.)*(1.-d)*.8;gl_FragColor=vec4(c*uI*smoothstep(1.,.6,r),1.);}`),-49);astre.material.depthTest=true;astre.position.z=-20;decors.add(astre);

/* ---------- le vaisseau : une image en éclats ---------- */
const nef=new T3.Group();sc.add(nef);
const IMP=[...Array(10)].map(()=>new T3.Vector4(0,0,0,0)),LUM=[...Array(4)].map(()=>new T3.Vector4(0,0,0,0)),LUMC=[...Array(4)].map(()=>new T3.Vector3());
const nefU={tA:{value:img('vaisseau.webp')},tB:{value:img('vaisseau_feux.webp')},tC:{value:img('vaisseau_alarme.webp')},uSol:{value:.96},uFeux:{value:1},uAl:{value:0},uFlash:{value:0},uT:{value:0},uOp:{value:1},uImp:{value:IMP},uLum:{value:LUM},uLumC:{value:LUMC}};
const nefM=new T3.ShaderMaterial({uniforms:nefU,transparent:true,premultipliedAlpha:true,depthWrite:false,vertexShader:VS,fragmentShader:`precision highp float;varying vec2 v;uniform sampler2D tA,tB,tC;uniform float uSol,uFeux,uAl,uFlash,uT,uOp;uniform vec4 uImp[10],uLum[4];uniform vec3 uLumC[4];${BRUIT}
void main(){vec4 a=texture2D(tA,v);if(a.a<.004)discard;vec2 m=(v-.5)*vec2(${MW},${MH});float brule=0.,braise=0.;
  for(int i=0;i<10;i++){vec4 q=uImp[i];if(q.z<=0.)continue;float d=distance(m,q.xy)/q.z,n=br(m*2.3+float(i)*7.3)*.65+br(m*7.+float(i))*.35;
    brule=max(brule,smoothstep(1.05,.3,d+n*.55-.2));braise+=smoothstep(.85,.15,d+n*.5)*q.w*(.35+.65*br(m*5.+vec2(uT*.35,-uT*.6)+float(i)*3.));}
  vec3 c=a.rgb*uSol*mix(1.,.1,brule*.93);c+=texture2D(tB,v).rgb*uFeux*(1.-brule);c+=texture2D(tC,v).rgb*uAl;
  c+=vec3(1.,.3,.04)*braise*braise*1.5;
  for(int i=0;i<4;i++){vec4 l=uLum[i];if(l.z<=0.)continue;float d=distance(m,l.xy)/l.z;c+=(a.rgb*.9+.05)*uLumC[i]*l.w/(1.+d*d*3.);}
  c+=a.rgb*uFlash;gl_FragColor=vec4(c*a.a*uOp,a.a*uOp);}`});
/* découpe en cellules (Voronoï) autour de germes semés sur la coque */
const ECLATS=[];{let g=7;const al=()=>(g=(g*16807)%2147483647)/2147483647,S=[];for(let j=0;j<7;j++)for(let i=0;i<4;i++)S.push([(i+.2+al()*.6)/4*MW-MW/2,(j+.2+al()*.6)/7*MH-MH/2]);
  const coupe=(P,a,b)=>{const nx=b[0]-a[0],ny=b[1]-a[1],c=(nx*(a[0]+b[0])+ny*(a[1]+b[1]))/2,d=p=>nx*p[0]+ny*p[1]-c,O=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],dp=d(p),dq=d(q);if(dp<=0)O.push(p);if((dp<0)!==(dq<0)&&dp!==dq){const t=dp/(dp-dq);O.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return O};
  for(const s of S){let P=[[-MW/2,-MH/2],[MW/2,-MH/2],[MW/2,MH/2],[-MW/2,MH/2]];for(const o of S)if(o!==s&&P.length)P=coupe(P,s,o);if(P.length<3)continue;
    let cx=0,cy=0;for(const p of P){cx+=p[0];cy+=p[1]}cx/=P.length;cy/=P.length;const pos=[],uv=[];for(let i=1;i<P.length-1;i++)for(const p of[P[0],P[i],P[i+1]]){pos.push((p[0]-cx)*K,(p[1]-cy)*K,0);uv.push(p[0]/MW+.5,p[1]/MH+.5)}
    const ge=new T3.BufferGeometry();ge.setAttribute('position',new T3.Float32BufferAttribute(pos,3));ge.setAttribute('uv',new T3.Float32BufferAttribute(uv,2));const m=new T3.Mesh(ge,nefM);m.renderOrder=2;m.frustumCulled=false;m.position.set(cx*K,cy*K,0);m.userData={x:cx*K,y:cy*K,vx:0,vy:0,w:0};nef.add(m);ECLATS.push(m)}}
/* repères du modèle (écrits par outils/vaisseau.py) */
const REP={tourelles:[[-1.02,5.75],[1.02,5.75],[-2.78,-2.05],[2.78,-2.05]],ailes:[[-6.78,0],[6.78,0]],tuyeres:[[-3.95,-10.15,1],[3.95,-10.15,1],[0,-10,1.25],[-1.25,-9.1,.5],[1.25,-9.1,.5]],gyros:[[0,6.85],[-2.78,2.05],[2.78,0],[0,-1.2],[0,-5.35],[-3.95,-7.6],[3.95,-7.6],[0,8.6]],radar:[0,4.3]};
/* l'antenne du radar tourne */
const antenne=plan(2.4*K,2.4*K,new T3.MeshBasicMaterial({map:img('antenne.webp'),transparent:true,depthWrite:false,depthTest:false}),3);antenne.position.set(REP.radar[0]*K,REP.radar[1]*K,.1);nef.add(antenne);
/* flammes des moteurs */
const tuyU={uT:{value:0},uP:{value:.5}};
const flammes=REP.tuyeres.map(([x,y,r],i)=>{const u={uT:tuyU.uT,uP:tuyU.uP,uG:{value:i*3.7}},L=r*K*7.5,m=plan(r*K*2.6,L,add(u,`uniform float uT,uP,uG;void main(){float y=1.-v.y,x=(v.x-.5)*2.,lg=mix(.4,1.,uP),yy=y/lg;if(yy>1.){gl_FragColor=vec4(0.);return;}
  float w=mix(.5,.1,pow(yy,.55)),co=exp(-x*x/(w*w)),n=br(vec2(x*2.5+uG,y*7.-uT*11.)),losange=.75+.35*sin(yy*26.-uT*30.)*exp(-yy*3.);
  float I=co*pow(1.-yy,1.5)*smoothstep(0.,.05,y)*(.7+.6*n)*losange*(.35+uP);gl_FragColor=vec4(mix(vec3(.16,.4,1.),vec3(.8,.93,1.),co*(1.-yy))*I*1.5,1.);}`),1);m.position.set(x*K,y*K-L/2+.04,-.1);nef.add(m);
  return{m,h:halo(nef,0x4488ff,r*K*5,x*K,y*K-.05,1)}});
/* feux de position (rouge à bâbord, vert à tribord), gyrophares d'alarme */
const feuxNav=[halo(nef,0xff2a1a,.5,REP.ailes[0][0]*K,0),halo(nef,0x22ff66,.5,REP.ailes[1][0]*K,0),halo(nef,0xffffff,.55,0,10*K),halo(nef,0xffffff,.45,0,-8.3*K)];
const gyros=REP.gyros.map(([x,y])=>halo(nef,0xff2010,.8,x*K,y*K));
/* pluie de météores : traits obliques, deux nappes */
const pluieU={uT:{value:0},uI:{value:0},uA:{value:1.6}};
const pluie=new T3.Mesh(new T3.PlaneGeometry(2,2),new T3.ShaderMaterial({uniforms:pluieU,blending:T3.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 v;uniform float uT,uI,uA;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nappe(vec2 q,float n,float vit,float lon,float part){float col=floor(q.x*n),h=h21(vec2(col,n)),y=q.y*(1.1+.9*h)+uT*vit*(.7+.6*h)+h*31.,c=fract(y),id=floor(y);
  float on=step(1.-part*uI,h21(vec2(col,id)+n)),dx=abs(fract(q.x*n)-.5-(h21(vec2(id,col)+3.)-.5)*.7);return on*smoothstep(.07,.015,dx)*smoothstep(0.,.03,c)*pow(max(0.,1.-c/lon),1.6);}
void main(){vec2 p=vec2((v.x-.5)*uA,v.y-.5),d=normalize(vec2(-.42,-1.)),q=vec2(p.x*d.y-p.y*d.x,-dot(p,d));
  float a=nappe(q,34.,2.6,.5,.5)*.55+nappe(q+3.7,19.,3.4,.62,.42);gl_FragColor=vec4(mix(vec3(1.,.62,.3),vec3(1.,.9,.75),a)*a*uI*.9,1.);}`}));pluie.frustumCulled=false;pluie.renderOrder=7;pluie.visible=false;sc.add(pluie);
/* bouclier d'énergie (pluie de météores) */
const boucU={uT:{value:0},uI:{value:0},uH:{value:[...Array(6)].map(()=>new T3.Vector3(0,0,9))}};
const bouclier=plan(5.4,7.4,add(boucU,`uniform float uT,uI;uniform vec3 uH[6];float hx(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
void main(){vec2 p=(v-.5)*2.;float r=length(p);if(r>1.||uI<=.001){gl_FragColor=vec4(0.);return;}float bord=pow(r,5.)*smoothstep(1.,.93,r),l=smoothstep(.1,.0,hx(p*vec2(8.,11.))),I=bord*.75+l*(.1+.35*r*r)+.04;
  float on=0.;for(int i=0;i<6;i++){vec3 h=uH[i];float d=distance(p,h.xy);on+=exp(-pow((d-h.z*1.1)*8.,2.))*max(0.,1.-h.z*1.4)*.8+exp(-d*d*110.)*max(0.,1.-h.z*3.)*1.1;}
  gl_FragColor=vec4((vec3(.2,.62,1.)*I*(.75+.25*sin(uT*5.+r*9.))+vec3(.6,.9,1.)*on*(.4+l))*uI,1.);}`),5);bouclier.position.z=1.2;nef.add(bouclier);

/* la silhouette du vaisseau, pour savoir où une menace touche la coque */
let masque=null;{const im=new Image();im.onload=()=>{const cv=toile(144,216,x=>x.drawImage(im,0,0,144,216));masque=cv.getContext('2d').getImageData(0,0,144,216).data};im.src='img/vaisseau.webp'}
const plein=(xm,ym)=>{const i=Math.floor((xm/MW+.5)*144),j=Math.floor((.5-ym/MH)*216);if(i<0||j<0||i>143||j>215)return false;if(!masque)return Math.abs(xm)<1.9&&Math.abs(ym)<9;return masque[(j*144+i)*4+3]>120};

/* ---------- particules : étincelles (qui s'ajoutent) et fumées (qui cachent), dans un seul nuage ---------- */
const NP=1800,pPos=new Float32Array(NP*3),pCol=new Float32Array(NP*4),pTai=new Float32Array(NP),PA=[...Array(NP)].map(()=>({on:0})),pGeo=new T3.BufferGeometry();
pGeo.setAttribute('position',new T3.BufferAttribute(pPos,3));pGeo.setAttribute('coul',new T3.BufferAttribute(pCol,4));pGeo.setAttribute('taille',new T3.BufferAttribute(pTai,1));
const pMat=new T3.ShaderMaterial({uniforms:{tS:{value:rondT},uP:{value:100}},vertexShader:'attribute vec4 coul;attribute float taille;varying vec4 c;uniform float uP;void main(){c=coul;gl_PointSize=taille*uP;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'precision highp float;uniform sampler2D tS;varying vec4 c;void main(){float a=texture2D(tS,gl_PointCoord).a;gl_FragColor=c.a>=0.?vec4(c.rgb*a,0.):vec4(c.rgb*a*-c.a,a*-c.a);}',transparent:true,premultipliedAlpha:true,depthWrite:false,depthTest:false,blending:T3.CustomBlending,blendSrc:T3.OneFactor,blendDst:T3.OneMinusSrcAlphaFactor});
const nuage=new T3.Points(pGeo,pMat);nuage.frustumCulled=false;nuage.renderOrder=8;sc.add(nuage);let ip=0;
/* une particule : position, vitesse, durée, taille début/fin, couleur, fumée (opacité) ou lumière (0), frein */
function grain(x,y,vx,vy,d,s0,s1,r,g,b,fum=0,frein=0){const p=PA[ip=(ip+1)%NP];p.on=1;p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.t=0;p.d=d;p.s0=s0;p.s1=s1;p.r=r;p.g=g;p.b=b;p.f=fum;p.fr=frein}
function majGrains(dt){for(let i=0;i<NP;i++){const p=PA[i];if(!p.on){pTai[i]=0;continue}p.t+=dt;if(p.t>=p.d){p.on=0;pTai[i]=0;continue}const k=p.t/p.d,f=Math.exp(-p.fr*dt);p.vx*=f;p.vy*=f;p.x+=p.vx*dt;p.y+=p.vy*dt;
    pPos[i*3]=p.x;pPos[i*3+1]=p.y;pPos[i*3+2]=2;pTai[i]=mix(p.s0,p.s1,k);if(p.f){const a=p.f*Math.min(1,k*6)*(1-k);pCol[i*4]=p.r;pCol[i*4+1]=p.g;pCol[i*4+2]=p.b;pCol[i*4+3]=-a}else{const a=(1-k)*(1-k);pCol[i*4]=p.r*a;pCol[i*4+1]=p.g*a;pCol[i*4+2]=p.b*a;pCol[i*4+3]=0}}
  pGeo.attributes.position.needsUpdate=pGeo.attributes.coul.needsUpdate=pGeo.attributes.taille.needsUpdate=true}

/* boules de feu, ondes de choc, rayons : des réserves qu'on réemploie */
const BOULES=[...Array(12)].map(()=>{const u={uA:{value:1},uG:{value:Math.random()*50},uC:{value:new T3.Vector3(1,1,1)}},m=plan(1,1,add(u,`uniform float uA,uG;uniform vec3 uC;void main(){vec2 p=(v-.5)*2.;float r=length(p),n=fbm(p*2.6+uG+vec2(0.,uA*1.5)),ray=mix(.16,.92,1.-pow(1.-uA,3.)),d=r/ray+(n-.45)*.85;
  float corps=smoothstep(1.,.5,d),ch=corps*(1.-uA*.85)*(1.55-.6*r/ray);vec3 c=feu(ch)*uC+vec3(1.,.95,.85)*exp(-r*r*18.)*max(0.,1.-uA*5.)*2.;gl_FragColor=vec4(c*(1.-smoothstep(.55,1.,uA))*smoothstep(1.,.85,r),1.);}`),7);m.visible=false;m.position.z=2.2;sc.add(m);return{m,u,t:9,d:1}});
const ONDES=[...Array(8)].map(()=>{const u={uA:{value:1},uC:{value:new T3.Vector3(.6,.8,1)}},m=plan(1,1,add(u,`uniform float uA;uniform vec3 uC;void main(){float r=length(v-.5)*2.,q=mix(.1,.96,1.-pow(1.-uA,2.5));gl_FragColor=vec4(uC*exp(-pow((r-q)*mix(26.,9.,uA),2.))*(1.-uA)*(1.-uA)*1.6*smoothstep(1.,.9,r),1.);}`),7);m.visible=false;m.position.z=2.1;sc.add(m);return{m,u,t:9,d:1}});
const RAYONS=[...Array(8)].map(()=>{const u={uA:{value:1},uC:{value:new T3.Vector3(.4,.9,1)}},m=plan(1,1,add(u,`uniform float uA;uniform vec3 uC;void main(){float x=(v.x-.5)*2.,I=exp(-x*x*40.)*2.+exp(-x*x*5.)*.45;gl_FragColor=vec4((uC*I+vec3(1.)*exp(-x*x*160.))*(1.-uA)*(1.-uA)*smoothstep(0.,.03,v.y)*smoothstep(1.,.97,v.y)*(.8+.2*sin(v.y*90.-uA*40.)),1.);}`),7);m.visible=false;m.position.z=2.15;sc.add(m);return{m,u,t:9,d:1}});
let iB=0,iO=0,iR=0,secousse=0;
function boule(x,y,taille,d=.9,c=[1,1,1]){const b=BOULES[iB=(iB+1)%BOULES.length];b.t=0;b.d=d;b.m.visible=true;b.m.position.x=x;b.m.position.y=y;b.m.scale.set(taille,taille,1);b.m.rotation.z=Math.random()*TAU;b.u.uG.value=Math.random()*50;b.u.uC.value.set(...c)}
function onde(x,y,taille,d=.7,c=[.6,.8,1]){const o=ONDES[iO=(iO+1)%ONDES.length];o.t=0;o.d=d;o.m.visible=true;o.m.position.x=x;o.m.position.y=y;o.m.scale.set(taille,taille,1);o.u.uC.value.set(...c)}
function rayon(x0,y0,x1,y1,larg=.5,d=.22,c=[.4,.9,1]){const r=RAYONS[iR=(iR+1)%RAYONS.length],L=Math.hypot(x1-x0,y1-y0);r.t=0;r.d=d;r.m.visible=true;r.m.position.x=(x0+x1)/2;r.m.position.y=(y0+y1)/2;r.m.scale.set(larg,L,1);r.m.rotation.z=Math.atan2(y1-y0,x1-x0)-PI/2;r.u.uC.value.set(...c)}
/* une explosion complète : éclair, boule de feu, onde, étincelles, fumée, débris */
function explosion(x,y,t=1,o={}){const c=o.c||[1,1,1];boule(x,y,2.2*t,.85+.25*t,c);if(o.onde!==false)onde(x,y,3.4*t,.6+.2*t,o.co||[1,.8,.55]);
  for(let i=0;i<26*t;i++){const a=Math.random()*TAU,s=rnd(1.5,7)*t;grain(x,y,Math.cos(a)*s,Math.sin(a)*s,rnd(.35,.9),rnd(.05,.11),.01,1.6*c[0],rnd(.7,1.2)*c[1],.35*c[2],0,2.2)}
  for(let i=0;i<9*t;i++){const a=Math.random()*TAU,s=rnd(.2,1.1)*t;grain(x+Math.cos(a)*.1,y+Math.sin(a)*.1,Math.cos(a)*s,Math.sin(a)*s-.25,rnd(1.2,2.4),.3*t,rnd(.9,1.5)*t,.05,.05,.06,rnd(.25,.45),1.2)}
  if(o.debris)for(let i=0;i<14*t;i++){const a=Math.random()*TAU,s=rnd(.6,3.2)*t;grain(x,y,Math.cos(a)*s,Math.sin(a)*s,rnd(.8,1.7),rnd(.05,.13),.03,...o.debris,.95,.6)}
  secousse=Math.max(secousse,(o.choc??.35)*t)}

/* ---------- les menaces en 3D ---------- */
const soleil=new T3.DirectionalLight(0xfff2e2,1.75);soleil.position.set(-.47,.6,.64);sc.add(soleil);const ambiance=new T3.AmbientLight(0x5a6a88,.55);sc.add(ambiance);
const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)},L3=(a,b,t)=>a+(b-a)*t;
const b3=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=x-X,fy=y-Y,fz=z-Z,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz);return L3(L3(L3(h3(X,Y,Z),h3(X+1,Y,Z),u),L3(h3(X,Y+1,Z),h3(X+1,Y+1,Z),u),v),L3(L3(h3(X,Y,Z+1),h3(X+1,Y,Z+1),u),L3(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),u),v),w)};
function rocher(gr,rugo=.42,aplati=[1,1,1]){const W=30,H=22,g=new T3.SphereGeometry(1,W,H),p=g.attributes.position,cr=[...Array(6)].map((_,i)=>{const a=h3(gr,i,1)*TAU,b=Math.acos(2*h3(gr,i,2)-1);return[Math.sin(b)*Math.cos(a),Math.sin(b)*Math.sin(a),Math.cos(b),.28+.32*h3(gr,i,3)]});
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;let d=1+rugo*1.7*(b3(x*1.25+gr,y*1.25,z*1.25)-.5)+rugo*.5*(b3(x*3.1,y*3.1+gr,z*3.1)-.5)+rugo*.2*(b3(x*7.3,y*7.3,z*7.3+gr)-.5);
    for(const[cx,cy,cz,r]of cr){const q=Math.acos(clamp(x*cx+y*cy+z*cz,-1,1));if(q<r)d-=.15*(1-(q/r)**2)**2}p.setXYZ(i,x*d*aplati[0],y*d*aplati[1],z*d*aplati[2])}
  g.computeVertexNormals();const n=g.attributes.normal;
  for(let j=0;j<=H;j++){const a=j*(W+1),b=a+W,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}
  for(const j of[0,H]){let x=0,y=0,z=0;for(let i=0;i<=W;i++){const k=j*(W+1)+i;x+=n.getX(k);y+=n.getY(k);z+=n.getZ(k)}const l=Math.hypot(x,y,z)||1;for(let i=0;i<=W;i++)n.setXYZ(j*(W+1)+i,x/l,y/l,z/l)}
  return g}
const pierreT=new T3.CanvasTexture(toile(256,256,(x,w,h)=>{x.fillStyle='#8a8580';x.fillRect(0,0,w,h);for(let i=0;i<260;i++){const r=rnd(4,26),X=Math.random()*w,Y=Math.random()*h,g=x.createRadialGradient(X,Y,0,X,Y,r),c=Math.random()<.5?'20,18,16':'210,200,190';g.addColorStop(0,`rgba(${c},${rnd(.1,.35)})`);g.addColorStop(1,`rgba(${c},0)`);x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)}for(let i=0;i<5000;i++){const v=Math.random()*255|0;x.fillStyle=`rgba(${v},${v},${v},.16)`;x.fillRect(Math.random()*w,Math.random()*h,1.6,1.6)}}));pierreT.wrapS=pierreT.wrapT=T3.RepeatWrapping;
const GEO={roche:[1,2,3,4].map(i=>rocher(i*3.7,.44,[1,rnd(.75,.95),rnd(.7,.9)])),glace:[1,2,3].map(i=>rocher(40+i*5.1,.62,[1,.8,.7])),braise:[1,2].map(i=>rocher(90+i*2.3,.3))};
const MAT={roche:[0x8d8377,0x77706a,0x9a8468].map(c=>new T3.MeshStandardMaterial({color:c,map:pierreT,bumpMap:pierreT,bumpScale:.05,roughness:1,metalness:0})),
  glace:new T3.MeshStandardMaterial({color:0xcfeeff,map:pierreT,bumpMap:pierreT,bumpScale:.03,roughness:.22,metalness:.1,emissive:0x16506e}),
  acier:new T3.MeshStandardMaterial({color:0x6d737c,roughness:.42,metalness:.55}),sombre:new T3.MeshStandardMaterial({color:0x33373e,map:pierreT,roughness:.5,metalness:.6}),rougeM:new T3.MeshStandardMaterial({color:0xb5261c,roughness:.5,metalness:.2}),
  oeil:new T3.MeshBasicMaterial({color:0xff3018})};
const laveU={uT:{value:0}},laveM=new T3.ShaderMaterial({uniforms:laveU,vertexShader:'varying vec3 p;varying vec3 n;void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`precision highp float;varying vec3 p;varying vec3 n;uniform float uT;${BRUIT}
void main(){float a=fbm(p.xy*2.6+p.z*1.7+uT*.25),b=fbm(p.yz*5.-uT*.4+a*2.);float t=.14+.6*pow(a,1.3)+.3*b+.2*(1.-abs(normalize(n).z));gl_FragColor=vec4(feu(t),1.);}`});
const G={cylX:(r,l,n=16)=>new T3.CylinderGeometry(r,r,l,n).rotateZ(-PI/2),coneX:(r,l,n=16)=>new T3.ConeGeometry(r,l,n).rotateZ(-PI/2),sphere:new T3.SphereGeometry(1,24,16),pic:new T3.ConeGeometry(.055,.24,8).translate(0,.12,0),ail:new T3.BoxGeometry(.2,.015,.17)};
const DIRS=(()=>{const t=(1+Math.sqrt(5))/2,L=[];for(const[a,b,c]of[[0,1,t],[1,t,0],[t,0,1]])for(const s of[1,-1])for(const u of[1,-1])L.push(new T3.Vector3(a,b*s,c*u).normalize(),new T3.Vector3(a*-1,b*s,c*u).normalize());const S=[];for(const v of L)if(!S.some(q=>q.distanceTo(v)<.01))S.push(v);return S})();
const haut=new T3.Vector3(0,1,0);
const FABRIQUE={
  roche(m){const o=new T3.Mesh(hasard(GEO.roche),hasard(MAT.roche));m.ray=rnd(.4,.52);o.scale.setScalar(m.ray);m.g.add(o);const ax=new T3.Vector3(rnd(-1,1),rnd(-1,1),rnd(-.4,.4)).normalize(),w=rnd(.4,1.1);o.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6));m.maj=(T,dt)=>o.rotateOnWorldAxis(ax,w*dt);m.debris=[.42,.38,.34];m.feu=[1,.8,.6]},
  glace(m){const o=new T3.Mesh(hasard(GEO.glace),MAT.glace);m.ray=rnd(.36,.46);o.scale.setScalar(m.ray);m.g.add(o);const ax=new T3.Vector3(rnd(-1,1),rnd(-1,1),rnd(-.4,.4)).normalize();o.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6));
    const q=plan(1.1,3.4,add({uT:laveU.uT},`uniform float uT;void main(){float x=(v.x-.5)*2.,y=v.y,w=mix(.12,.55,y);float I=exp(-x*x/(w*w))*pow(y,1.6)*(.6+.5*br(vec2(x*3.,y*5.+uT*3.)));gl_FragColor=vec4(vec3(.35,.75,1.)*I*.95+vec3(.8,.95,1.)*I*I*.5,1.);}`),4);q.position.z=-.2;m.g.add(q);m.queue=q;
    m.maj=(T,dt)=>{o.rotateOnWorldAxis(ax,.9*dt);if(Math.random()<dt*14){const a=m.dir+PI+rnd(-.35,.35);grain(m.x+rnd(-.2,.2),m.y+rnd(-.2,.2),Math.cos(a)*rnd(.5,1.4),Math.sin(a)*rnd(.5,1.4),rnd(.5,1.1),rnd(.04,.09),.01,.5,.9,1.3,0,.5)}};m.debris=[.75,.9,1];m.feu=[.55,.85,1.2]},
  missile(m){const o=new T3.Group();o.add(new T3.Mesh(G.cylX(.085,.66),MAT.acier));const n=new T3.Mesh(G.coneX(.085,.24),MAT.rougeM);n.position.x=.45;o.add(n);const b=new T3.Mesh(G.cylX(.09,.07),MAT.rougeM);b.position.x=.1;o.add(b);const c=new T3.Mesh(G.cylX(.06,.08),MAT.sombre);c.position.x=-.36;o.add(c);
    for(let i=0;i<4;i++){const a=new T3.Mesh(G.ail,MAT.sombre);a.position.x=-.24;a.rotation.x=i*PI/2+PI/4;a.position.y=Math.sin(i*PI/2+PI/4)*.1;a.position.z=Math.cos(i*PI/2+PI/4)*.1;a.rotation.x=i*PI/2+PI/4+PI/2;o.add(a)}
    m.ray=.36;o.scale.setScalar(1.15);m.g.add(o);const h=halo(m.g,0xffa040,.9,0,0,4),h2=halo(m.g,0xff2a1a,.42,0,0,9);m.oriente=o;
    m.maj=(T,dt)=>{o.rotation.set(T*1.6,0,m.dir);const cx=Math.cos(m.dir),sy=Math.sin(m.dir);h.position.set(-cx*.5,-sy*.5,.2);h.scale.setScalar(.8+.3*Math.random());h2.position.set(cx*.2,sy*.2,.5);h2.visible=T*3%1<.5;
      if(Math.random()<dt*40)grain(m.x-cx*.5,m.y-sy*.5,-cx*rnd(.6,1.6)+rnd(-.15,.15),-sy*rnd(.6,1.6)+rnd(-.15,.15),rnd(.25,.5),.14,.03,1.6,.75,.2,0,1);if(Math.random()<dt*16)grain(m.x-cx*.55,m.y-sy*.55,-cx*.3+rnd(-.1,.1),-sy*.3+rnd(-.1,.1),rnd(.9,1.6),.12,.5,.4,.4,.42,.2,.5)};m.debris=[.3,.3,.33];m.feu=[1,.75,.5]},
  mine(m){const o=new T3.Group(),s=new T3.Mesh(G.sphere,MAT.sombre);s.scale.setScalar(.27);o.add(s);for(const d of DIRS){const p=new T3.Mesh(G.pic,MAT.acier);p.position.copy(d).multiplyScalar(.24);p.quaternion.setFromUnitVectors(haut,d);o.add(p)}
    const e=new T3.Mesh(G.sphere,MAT.oeil);e.scale.setScalar(.085);e.position.z=.26;m.g.add(e);m.ray=.42;m.g.add(o);const h=halo(m.g,0xff2a14,1.1,0,0,9);h.position.z=.6;const ax=new T3.Vector3(rnd(-1,1),rnd(-1,1),.3).normalize();
    m.maj=(T,dt,u)=>{o.rotateOnWorldAxis(ax,.5*dt);const f=2+u*u*9,k=.5+.5*Math.sin(T*f*TAU*.5);h.scale.setScalar(.5+k*.9);e.visible=k>.35};m.debris=[.25,.26,.3];m.feu=[1,.7,.5]},
  feu(m){const o=new T3.Mesh(hasard(GEO.braise),laveM);m.ray=rnd(.34,.42);o.scale.setScalar(m.ray);m.g.add(o);const h=halo(m.g,0xb0501a,2.1,0,0,4);h.position.z=-.3;const ax=new T3.Vector3(rnd(-1,1),rnd(-1,1),rnd(-.4,.4)).normalize();
    m.maj=(T,dt)=>{o.rotateOnWorldAxis(ax,.7*dt);h.scale.setScalar(2+.35*Math.sin(T*9+m.k));const cx=Math.cos(m.dir),sy=Math.sin(m.dir);if(Math.random()<dt*46)grain(m.x-cx*.2+rnd(-.15,.15),m.y-sy*.2+rnd(-.15,.15),-cx*rnd(.4,1.2)+rnd(-.2,.2),-sy*rnd(.4,1.2)+rnd(-.2,.2),rnd(.3,.75),rnd(.16,.3),.04,1.5,rnd(.45,.8),.12,0,.8);
      if(Math.random()<dt*10)grain(m.x-cx*.4,m.y-sy*.4,-cx*.4+rnd(-.1,.1),-sy*.4+rnd(-.1,.1),rnd(1,1.8),.2,.6,.12,.1,.1,.22,.5)};m.debris=[1,.5,.15];m.feu=[1,.8,.55]}};
const MEN=new Map();let genre='roche';
const NX=0,NY=-.2;                       /* où se tient le vaisseau pendant la partie */
/* une menace arrive par un côté (cote = -1 ou 1) et vise le point ty de la coque ; elle touche à la fin de d secondes */
function menace(k,o){const T=o.t0,m={k,t0:T,d:o.d,coul:o.coul,g:new T3.Group(),etat:'vol',cote:o.cote,ty:o.ty};
  const bx=o.sx??o.cote*(LW/2+.35),pente=o.pente||0,by=o.sy??clamp(o.ty+pente*(LW/2),-3.5,3.1);let ex=bx,ey=by;const dx=-bx,dy=o.ty-by,L=Math.hypot(dx,dy);
  for(let s=0;s<=1;s+=.004){ex=bx+dx*s;ey=by+dy*s;if(plein((ex-NX)/K,(ey-NY)/K))break}
  m.sx=bx;m.sy=by;m.ex=ex;m.ey=ey;m.dir=Math.atan2(dy,dx);m.x=bx;m.y=by;m.u=0;FABRIQUE[genre](m);m.genre=genre;if(m.queue)m.queue.rotation.z=m.dir+PI/2,m.queue.position.set(-Math.cos(m.dir)*1.5,-Math.sin(m.dir)*1.5,-.2);
  m.g.position.set(bx,by,.9);sc.add(m.g);MEN.set(k,m);return m}
function jette(m){m.g.traverse(o=>{if(o.material&&o.material.map===rondT)o.material.dispose();if(o===m.queue)o.material.dispose()});sc.remove(m.g);MEN.delete(m.k)}
/* ordre exécuté à temps : la tourelle la plus proche tire, la menace vole en éclats */
function tir(k){const m=MEN.get(k);if(!m)return;let b=null,bd=1e9;for(const[x,y]of REP.tourelles){const X=NX+x*K,Y=NY+y*K,d=Math.hypot(X-m.x,Y-m.y);if(d<bd){bd=d;b=[X,Y]}}
  rayon(b[0],b[1],m.x,m.y,.5,.26);halo2(b[0],b[1],.9,[.5,.9,1]);explosion(m.x,m.y,.8,{debris:m.debris,c:m.feu,choc:.08});jette(m)}
/* trop tard : elle frappe la coque. Renvoie le point d'impact (repère du modèle). */
function impact(k,gros=1){const m=MEN.get(k);if(!m)return null;const p=[(m.ex-NX)/K,(m.ey-NY)/K];explosion(m.ex,m.ey,1.25*gros,{debris:m.debris,choc:.6});blesse(p[0]+rnd(-.3,.3)-m.cote*.5,p[1]+rnd(-.3,.3),rnd(1.5,2.1)*gros);jette(m);return p}
function ote(k){const m=MEN.get(k);if(m){m.etat='part';m.tp=0}}
function oteTout(){for(const m of MEN.values()){m.etat='part';m.tp=0}}
const eclairs=[];function halo2(x,y,t,c){eclairs.push({x,y,t,c,a:0})}
/* blessures de la coque : brûlure dans l'image, incendie par-dessus */
const FEUX=[];let iImp=0;
function blesse(xm,ym,r){if(!plein(xm,ym)){for(let q=0;q<12&&!plein(xm,ym);q++){xm*=.85;ym=ym*.97}}const v=IMP[iImp=(iImp+1)%IMP.length];v.set(xm,ym,r,1);FEUX[iImp]={xm,ym,r,f:1,n:iImp};nefU.uFlash.value=.7}
function repare(part=1){/* part = 1 : tout neuf ; sinon on éteint une partie des incendies */for(let i=0;i<IMP.length;i++){if(part>=1){IMP[i].set(0,0,0,0);FEUX[i]=null}else if(FEUX[i]&&Math.random()<part){FEUX[i].f=0;IMP[i].w=.12}}}

/* ---------- alertes : météores, pirates, éruption ---------- */
const AL={met:0,pir:0,pirY:9,pirC:1,eru:-1,eruI:0};
const pirate=plan(3.2,4.8,new T3.MeshBasicMaterial({map:img('pirate.webp'),transparent:true,depthWrite:false,depthTest:false}),4);pirate.visible=false;pirate.position.z=.5;sc.add(pirate);
const phareU={uT:{value:0},uI:{value:1},uR:{value:0}};const phare=plan(1,1,add(phareU,`uniform float uT,uI,uR;void main(){float y=v.y,x=(v.x-.5)*2.,w=.06+y*.5,c=exp(-x*x/(w*w));vec3 col=mix(vec3(1.,.93,.75),vec3(1.,.15,.08),uR);gl_FragColor=vec4(col*c*smoothstep(0.,.05,y)*pow(1.-y,.7)*.8*uI*(.9+.1*sin(uT*30.)),1.);}`),5);phare.visible=false;phare.position.z=1.9;sc.add(phare);
const eruU={uY:{value:2},uT:{value:0},uI:{value:0},uA:{value:1.6}};
const eruption=new T3.Mesh(new T3.PlaneGeometry(2,2),new T3.ShaderMaterial({uniforms:eruU,blending:T3.AdditiveBlending,transparent:true,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 v;uniform float uY,uT,uI,uA;${BRUIT}
void main(){vec2 p=vec2((v.x-.5)*uA,v.y);float n=fbm(vec2(p.x*2.2,p.y*3.+uT*.6)),n2=fbm(vec2(p.x*5.+uT*.3,p.y*4.-uT*2.6)),n3=fbm(vec2(p.x*13.,p.y*5.-uT*4.5)),y=p.y-uY+(n-.5)*.36;
  float front=exp(-pow(y*5.5,2.)),queue=smoothstep(-.04,.3,y)*exp(-max(y,0.)*1.25),t=clamp(front*(.5+.6*n2)+queue*(.12+1.5*n2*n2)*(.55+.8*n3),0.,1.);vec3 c=feu(.16+.46*t)*(.22+.85*t)*smoothstep(0.,.12,t);
  c+=vec3(1.,.5,.15)*uI*smoothstep(.55,1.,v.y)*(.25+.3*n);gl_FragColor=vec4(c*step(-1.,uY),1.);}`}));eruption.frustumCulled=false;eruption.renderOrder=6;eruption.visible=false;sc.add(eruption);

/* ---------- déroulé : cadrage, vitesse, saut, destruction ---------- */
const E={cadre:'attente',nx:0,ny:0,ns:1,vit:.1,vitC:.1,file:0,fileC:0,eclat:0,puiss:.4,puissC:.4,alarme:0,sect:0,c1:new T3.Vector3(.16,.3,.55),c2:new T3.Vector3(.5,.26,.14),mort:-1,mortB:0,hyper:-1,feux:1,T:0,lum:1,derive:0};
function cadre(c){E.cadre=c}
function secteur(i,vite){const s=VAISSEAU.SECTEURS[clamp(i,0,VAISSEAU.SECTEURS.length-1)];if(i!==E.sect)for(const m of DEC)m.userData.dy=0;E.arrive=E.hyper>=0;E.sect=i;genre=s.menace;E.c1.set(...s.c1);E.c2.set(...s.c2);if(vite){fondU.uC1.value.copy(E.c1);fondU.uC2.value.copy(E.c2)}}
function saut(T){E.hyper=T}
function detruit(T){E.mort=T;E.mortB=0}
function neuf(){E.mort=-1;E.hyper=-1;repare(1);for(const m of ECLATS){const u=m.userData;m.position.set(u.x,u.y,0);m.rotation.z=0;u.vx=u.vy=u.w=0}nefU.uOp.value=1;antenne.visible=true;oteTout()}
function taille(w,h){PX=clamp(PX,.5,1);R.setPixelRatio(PX);R.setSize(w,h,false);comp.setPixelRatio(PX);comp.setSize(w,h);LW=LH*w/h;cam.left=-LW/2;cam.right=LW/2;cam.top=LH/2;cam.bottom=-LH/2;cam.updateProjectionMatrix();PXU=h/LH;pMat.uniforms.uP.value=PXU*PX;fondU.uA.value=eruU.uA.value=pluieU.uA.value=w/h}
function finesse(k){PX=k;taille(innerWidth,innerHeight)}
const xy=(x,y)=>[(x/LW+.5)*innerWidth,(.5-y/LH)*innerHeight];

function rendu(T,dt,o={}){E.T=T;const jeu=E.cadre!=='attente',brf=E.cadre==='brief';
  /* cadrage : à l'accueil le vaisseau se range à droite, le QR code prend la gauche */
  const large=LW>12.5,cx=jeu?NX:large?LW*.25:LW*.23,sau=E.cadre==='saut',cy=brf?-1.55:sau?-.95:jeu?NY:large?-.35:-1.1,cs=brf?.76:sau?.8:jeu?1:large?.86:.6,q=1-Math.exp(-dt*2.2);E.nx=mix(E.nx,cx,q);E.ny=mix(E.ny,cy,q);E.ns=mix(E.ns,cs,q);
  let hx=0,hy=0,hs=1,vit=o.vit??(jeu?.36:.1),file=0,ecl=0,puiss=o.puiss??(jeu?.55:.25);
  /* saut hyperspatial : 0 à 1,3 s on pousse les moteurs, éclair, les étoiles filent, puis on freine */
  if(E.hyper>=0){const t=T-E.hyper;if(t<1.3){const k=t/1.3;puiss=mix(puiss,1.6,k);vit=mix(vit,3,k*k);hy=-k*.35;file=k*k*.25}else if(t<4.8){const k=(t-1.3)/3.5;vit=mix(34,22,k);file=1;puiss=1.5;ecl=Math.max(0,1-(t-1.3)*1.4)+Math.max(0,1-Math.abs(t-4.75)*5)*.7;hy=-.35+Math.min(1,(t-1.3)*3)*.95;hs=1+.05*Math.sin(Math.min(1,(t-1.3)*2)*PI)}
    else if(t<6.4){const k=(t-4.8)/1.6,e=1-(1-k)*(1-k);vit=mix(22,.36,e);file=(1-e)*(1-e);puiss=mix(1.5,.55,e);hy=.6*(1-e);ecl=Math.max(0,.7-k*3)}else{E.hyper=-1;E.arrive=false}}
  E.vit=mix(E.vit,vit,1-Math.exp(-dt*6));E.derive+=E.vit*dt;E.puiss=mix(E.puiss,puiss,1-Math.exp(-dt*4));
  fondU.uT.value=T;fondU.uD.value=E.derive;fondU.uF.value=file;fondU.uEclat.value=ecl;fondU.uC1.value.lerp(E.c1,1-Math.exp(-dt*1.2));fondU.uC2.value.lerp(E.c2,1-Math.exp(-dt*1.2));
  /* décors lointains */
  for(const m of DEC){const u=m.userData,vu=u.sect===E.sect&&!m.material.map.absente;m.material.opacity=mix(m.material.opacity,vu?1:0,1-Math.exp(-dt*(E.hyper>=0?6:1.5)));m.visible=m.material.opacity>.01;if(vu)u.dy+=Math.min(E.vit,1.2)*dt*.03;m.position.set(u.x*LW/2,u.y-u.dy+Math.max(0,E.vit-1)*.19*(E.arrive?1:-1),-20)}
  const st=VAISSEAU.SECTEURS[E.sect]&&VAISSEAU.SECTEURS[E.sect].menace==='feu'?1:0;soleilU.uI.value=mix(soleilU.uI.value,st,1-Math.exp(-dt*(E.hyper>=0?6:1.5)));soleilU.uT.value=T;astre.visible=soleilU.uI.value>.01;astre.position.set(-LW/2+.6,LH/2-.2,-20);
  /* le vaisseau */
  const mort=E.mort>=0?T-E.mort:-1,sw=mort<0?1:0;nef.position.set(E.nx+hx+Math.sin(T*.43)*.05*sw,E.ny+hy+Math.sin(T*.31+1)*.045*sw,0);nef.rotation.z=Math.sin(T*.27)*.012*sw+(o.gite||0);nef.scale.setScalar(E.ns*hs);
  E.alarme=mix(E.alarme,o.alarme||0,1-Math.exp(-dt*5));const gy=E.alarme*(.5+.5*Math.sin(T*7.5));nefU.uAl.value=gy*1.6;nefU.uT.value=T;nefU.uFlash.value*=Math.exp(-dt*7);
  const panne=o.panne?(br1(T*9)>.45?1:.15):1;nefU.uFeux.value=mix(nefU.uFeux.value,(mort>=0?0:.78)*panne,1-Math.exp(-dt*20));nefU.uSol.value=.96-.25*E.alarme*(1-gy)*.6;
  gyros.forEach((g,i)=>{const k=E.alarme*(.5+.5*Math.sin(T*7.5+i*.9));g.scale.setScalar(.3+k*1.3);g.visible=k>.03&&mort<0});
  feuxNav.forEach((f,i)=>{f.visible=mort<0&&(i<2?true:T*1.1%1<(i===2?.12:.08))});antenne.rotation.z=-T*1.3;
  tuyU.uT.value=T;tuyU.uP.value=mort>=0?0:E.puiss;for(const f of flammes){f.m.visible=mort<0;f.h.visible=mort<0;f.h.scale.setScalar((.5+E.puiss*.9)*(.92+.16*Math.random()))}
  /* incendies */
  let nl=0;for(let i=0;i<FEUX.length;i++){const f=FEUX[i];if(!f)continue;const v=IMP[i];v.w=mix(v.w,f.f?.55+.45*br1(T*3+i*5):.1,1-Math.exp(-dt*3));if(!f.f||mort>2.2)continue;const w=new T3.Vector3(f.xm*K,f.ym*K,0).applyMatrix4(nef.matrixWorld);
    if(Math.random()<dt*30)grain(w.x+rnd(-.12,.12),w.y+rnd(-.12,.12),rnd(-.25,.25),rnd(-.9,-.2),rnd(.3,.7),rnd(.2,.36),.05,1.5,rnd(.45,.85),.12,0,.5);
    if(Math.random()<dt*9)grain(w.x+rnd(-.1,.1),w.y,rnd(-.2,.2),rnd(-1.5,-.8),rnd(1.3,2.4),.22,rnd(.8,1.3),.07,.07,.08,rnd(.25,.4),.25);
    if(Math.random()<dt*2.5){const a=Math.random()*TAU;grain(w.x,w.y,Math.cos(a)*rnd(1,3),Math.sin(a)*rnd(1,3),rnd(.3,.6),.07,.01,1.6,1.1,.5,0,1.5)}
    if(nl<4){LUM[nl].set(f.xm,f.ym,2.6,.5+.3*br1(T*11+i));LUMC[nl].set(1,.42,.1);nl++}}
  for(;nl<4;nl++)LUM[nl].z=0;
  /* fin du vaisseau : explosions en chaîne, puis les éclats se séparent */
  if(mort>=0){const nb=Math.floor(mort/.28);while(E.mortB<nb&&E.mortB<8){E.mortB++;let xm,ym,z=0;do{xm=rnd(-4,4);ym=rnd(-9,9)}while(!plein(xm,ym)&&z++<30);const w=new T3.Vector3(xm*K,ym*K,0).applyMatrix4(nef.matrixWorld);explosion(w.x,w.y,rnd(.7,1.2),{choc:.5});blesse(xm,ym,rnd(1.6,2.4))}
    if(mort>2.3&&E.mortB<9){E.mortB=9;const c=nef.position;explosion(c.x,c.y,3.3,{choc:1.6,debris:[.3,.3,.33]});onde(c.x,c.y,LW*1.3,1.5,[1,.85,.6]);E.eclat=1;antenne.visible=false;for(const m of ECLATS){const u=m.userData,a=Math.atan2(u.y,u.x)+rnd(-.5,.5),s=rnd(.35,1.7);u.vx=Math.cos(a)*s;u.vy=Math.sin(a)*s;u.w=rnd(-.9,.9)}}
    if(mort>2.3){for(const m of ECLATS){const u=m.userData,f=Math.exp(-dt*.25);u.vx*=f;u.vy*=f;m.position.x+=u.vx*dt;m.position.y+=u.vy*dt;m.rotation.z+=u.w*dt;if(Math.random()<dt*1.6){const w=m.getWorldPosition(new T3.Vector3());grain(w.x+rnd(-.3,.3),w.y+rnd(-.3,.3),u.vx*.5,u.vy*.5,rnd(.5,1.1),rnd(.15,.3),.04,1.5,.6,.12,0,.6)}}nefU.uOp.value=clamp(1-(mort-9)/5,0,1);nefU.uSol.value=mix(.96,.4,clamp((mort-2.3)/4,0,1))}}
  E.eclat*=Math.exp(-dt*2.2);fondU.uEclat.value=Math.max(fondU.uEclat.value,E.eclat);
  /* menaces */
  laveU.uT.value=T;for(const m of [...MEN.values()]){if(m.etat==='part'){m.tp+=dt;m.g.scale.setScalar(Math.max(.001,1-m.tp*3.5));if(m.tp>.28){boule(m.x,m.y,.9,.5,[.5,.8,1.2]);jette(m)}continue}
    const u=clamp((T-m.t0)/m.d,0,1),e=Math.pow(u,1.18);m.u=u;m.x=mix(m.sx,m.ex,e);m.y=mix(m.sy,m.ey,e);m.g.position.set(m.x,m.y,.9);if(m.maj)m.maj(T,dt,u)}
  /* alertes */
  const met=o.meteores||0;AL.met=mix(AL.met,met,1-Math.exp(-dt*3));boucU.uI.value=Math.max(AL.met*(.45+.55*(o.bouclier||0)),o.onde||0);boucU.uT.value=T;bouclier.visible=boucU.uI.value>.01;pluieU.uT.value=T;pluieU.uI.value=AL.met;pluie.visible=AL.met>.02;for(const h of boucU.uH.value)h.z+=dt*1.3;
  if(met>0){const n=dt*(26+50*met);for(let i=0;i<n;i++)if(Math.random()<n-i){const x=rnd(-LW/2,LW/2+4),v=rnd(7,12);grain(x,LH/2+.3,-v*.42,-v,rnd(.5,1),rnd(.05,.14),.03,1.5,.95,.5,0,0)}
    if(Math.random()<dt*(5+9*met)){const a=Math.random()*TAU,hx=Math.cos(a)*rnd(.3,.95),hy=Math.sin(a)*rnd(.3,.95),h=boucU.uH.value[Math.random()*6|0];h.set(hx,hy,0);const w=new T3.Vector3(hx*2.7,hy*3.7,0).applyMatrix4(nef.matrixWorld);for(let i=0;i<5;i++){const b=Math.random()*TAU;grain(w.x,w.y,Math.cos(b)*rnd(1,3),Math.sin(b)*rnd(1,3),rnd(.2,.5),.07,.01,.7,1.1,1.6,0,2)}}}
  /* patrouille pirate : elle traverse l'image, son projecteur balaie le vaisseau */
  if(o.pirates!==undefined&&o.pirates>=0&&!pirate.material.map.absente){const k=o.pirates,px=AL.pirC*(Math.min(LW/2-1.9,LW*.36)),py=mix(LH/2+2.6,-LH/2-2.6,k);pirate.visible=true;pirate.position.set(px,py,.5);pirate.rotation.z=PI;phare.visible=true;
    const tx=nef.position.x+Math.sin(T*1.1)*.8,ty=nef.position.y+Math.sin(T*.7)*2.2,L=Math.hypot(tx-px,ty-py)*1.25;phare.position.set((px+tx)/2-(tx-px)*.0,(py+ty)/2,1.9);phare.position.set(px+(tx-px)*.625,py+(ty-py)*.625,1.9);phare.scale.set(L*.9,L,1);phare.rotation.z=Math.atan2(ty-py,tx-px)+PI/2;phareU.uT.value=T;phareU.uR.value=mix(phareU.uR.value,o.repere?1:0,1-Math.exp(-dt*8));AL.px=px;AL.py=py}else{pirate.visible=false;phare.visible=false}
  /* éruption solaire : le front de feu descend sur l'image */
  if(o.eruption!==undefined&&o.eruption>-2){eruption.visible=true;eruU.uT.value=T;eruU.uY.value=o.eruption<0?-2:mix(1.25,-.6,o.eruption);eruU.uI.value=o.eruption<0?o.eruption+2:1}else eruption.visible=false;
  /* effets en cours */
  for(const L of[BOULES,ONDES,RAYONS])for(const b of L){if(!b.m.visible)continue;b.t+=dt;const a=b.t/b.d;if(a>=1){b.m.visible=false;continue}b.u.uA.value=a}
  for(let i=eclairs.length-1;i>=0;i--){const e=eclairs[i];e.a+=dt*5;if(e.a>=1){eclairs.splice(i,1);continue}for(let j=0;j<2;j++)grain(e.x,e.y,rnd(-.4,.4),rnd(-.4,.4),.12,e.t*(1-e.a),.05,...e.c,0,0)}
  majGrains(dt);
  secousse*=Math.exp(-dt*5.5);const s=Math.min(secousse,1.4)*.16+(o.tremble||0)*.03;cam.position.x=(Math.random()-.5)*s;cam.position.y=(Math.random()-.5)*s;
  bloom.strength=.62+ecl*.5;comp.render(dt)}
const br1=x=>{const i=Math.floor(x),f=x-i,h=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};return mix(h(i),h(i+1),f*f*(3-2*f))};
/* tir d'un pirate sur le vaisseau */
function tirPirate(){const c=nef.position,x=c.x+rnd(-.4,.4),y=c.y+rnd(-2,2);rayon(AL.px||0,AL.py||0,x,y,.55,.4,[1,.25,.15]);explosion(x,y,1,{choc:.6});blesse((x-c.x)/K,(y-c.y)/K,rnd(1.5,2))}
function coupPirate(c){AL.pirC=c}
/* météores passés : quelques impacts au hasard sur la coque */
function grele(n){for(let i=0;i<n;i++){let xm,ym,z=0;do{xm=rnd(-3,3);ym=rnd(-8,8)}while(!plein(xm,ym)&&z++<30);const w=new T3.Vector3(xm*K,ym*K,0).applyMatrix4(nef.matrixWorld);explosion(w.x,w.y,.9,{choc:.5});blesse(xm,ym,rnd(1.4,1.9))}}
function pulse(){const c=nef.position;onde(c.x,c.y,LW*1.1,.9,[.5,.85,1.2]);oteTout()}
return{R,taille,rendu,finesse,cadre,secteur,saut,detruit,neuf,repare,menace,tir,impact,ote,oteTout,pulse,explosion,tirPirate,coupPirate,grele,planete,xy,MEN,E,K,get LW(){return LW},LH,NX,NY,nef,get PXU(){return PXU},get nbFeux(){return FEUX.filter(f=>f&&f.f).length}}})();
