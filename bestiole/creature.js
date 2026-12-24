/* La bestiole en 3D : son corps, sa fourrure, ses yeux, ses gestes. Aucune règle ici : moteur.js décide de ce qu'elle ressent,
   ce fichier le montre. three.js r147 (../lib/three.min.js).

   Fourrure : la même forme est dessinée en couches (« coquilles ») de plus en plus loin de la peau ; chaque couche ne garde que les
   poils assez longs pour l'atteindre. Les poils retombent sous leur poids et suivent les mouvements avec un temps de retard (uPli).
   Les poils sont semés dans l'espace (pas besoin de dépliage) : une case du quadrillage 3D = un poil. */
(()=>{
const T=THREE,V3=(x,y,z)=>new T.Vector3(x,y,z),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},TAU=Math.PI*2;
const PARAM=new URLSearchParams(location.search);

/* ---------- les pelages ---------- */
const PELAGES={
  roux:{a:'#b8501c',b:'#fff6e6',d:'#33160d',oeil:['#ffb22e','#8a3a05'],nom:'Roux'},
  neige:{a:'#b9bcc4',b:'#fbf8f2',d:'#4a4852',oeil:['#6fd0f2','#0f5c8a'],nom:'Neige'},
  nuit:{a:'#2f3f6e',b:'#e9e4f2',d:'#12142a',oeil:['#ffd45a','#a05a08'],nom:'Bleu nuit'},
  miel:{a:'#d49a3a',b:'#fff3d8',d:'#5a3312',oeil:['#8fe07a','#1f6a2a'],nom:'Miel'}};

/* ---------- lumière commune (fourrure, yeux) ---------- */
const LUM={uCle:{value:V3(-.45,.72,.55).normalize()},uCleC:{value:new T.Color(1.0,.92,.8)},uHaut:{value:new T.Color(.34,.33,.42)},uBas:{value:new T.Color(.16,.1,.1)},
  uBord:{value:new T.Color(.55,.5,.75)},uPli:{value:V3(0,0,0)},uRouge:{value:0},uNoir:{value:1},uTemps:{value:0}};

const FOUR_V=`
attribute float aLong;attribute vec3 aMotif;
uniform float uH,uLong;uniform vec3 uPli;
varying vec3 vRepos,vN,vM,vV;varying float vLong;
void main(){
  vRepos=position;vM=aMotif;vLong=aLong;
  vec3 n=normalize(mat3(modelMatrix)*normal);
  float l=aLong*uLong*uH;
  vec4 w=modelMatrix*vec4(position+normal*l,1.);
  /* le poil retombe, et traîne derrière le mouvement */
  w.xyz+=(vec3(0.,-.42,0.)+uPli)*l*uH;
  vN=normalize(n+(vec3(0.,-.42,0.)+uPli)*uH*.8);
  vV=cameraPosition-w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FOUR_F=`
uniform float uH,uDens,uCoupe,uRouge,uNoir;
uniform vec3 uA,uB,uD,uCle,uCleC,uHaut,uBas,uBord;
varying vec3 vRepos,vN,vM,vV;varying float vLong;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float bruit(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
  vec3 q=vRepos*uDens;q+=.33*sin(q.yzx*1.31);
  vec3 c=floor(q),f=fract(q)-.5;
  float r1=h13(c),r2=h13(c+19.19);
  float d=length(f-(vec3(r2,fract(r2*7.31),fract(r2*13.7))-.5)*.42);
  float haut=mix(.42,1.,r1)*min(1.,vLong*4.+.25);
  float a=1.;
  if(uH>.001){float ray=.66*(1.-uH/haut);a=uH>haut?0.:smoothstep(-.03,.06+fwidth(d),ray-d);}
  if(a<uCoupe)discard;
  /* le motif du pelage, au bord déchiqueté */
  float b=bruit(vRepos*5.)*.6+bruit(vRepos*13.)*.4;
  float creme=smoothstep(.38,.62,vM.x+(b-.5)*.5);
  float sombre=smoothstep(.4,.6,vM.y+(b-.5)*.35);
  float raie=smoothstep(.5,.75,bruit(vec3(vRepos.x*1.3,vRepos.y*4.2+vRepos.z*1.1,vRepos.z*1.4)))*(1.-creme)*.28;
  vec3 col=mix(uA*(1.-raie),uB,creme);col=mix(col,uD,sombre);
  col*=.84+.34*r2;
  col=mix(col,col*1.18+.03,uH*uH);
  col=mix(col,vec3(.95,.2,.12),uRouge*(.35+.3*creme));
  float ao=mix(.4,1.,smoothstep(0.,.8,uH))*vM.z;ao=mix(ao,1.,.3*creme);
  vec3 n=normalize(vN),v=normalize(vV);
  float dif=max(0.,(dot(n,uCle)+.35)/1.35);
  float ciel=n.y*.5+.5;
  vec3 lum=mix(uBas,uHaut,ciel)+uCleC*dif*1.55;
  float bord=pow(1.-max(dot(n,v),0.),3.)*(.25+.75*uH);
  /* reflet le long du poil */
  vec3 t=normalize(n+vec3(0.,-.5,0.)),hh=normalize(uCle+v);float st=sqrt(max(0.,1.-pow(dot(t,hh),2.)));
  float spec=pow(st,26.)*.22*uH*dif;
  col=col*lum*ao+uBord*bord*(.35+.65*ao)*(.5+col)+uCleC*spec;
  col*=uNoir;
  col=col/(1.+col*.28);
  gl_FragColor=vec4(pow(col,vec3(1./2.2)),a);
}`;

const OEIL_V=`varying vec3 vP,vN,vV;void main(){vP=normalize(position);vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const OEIL_F=`
uniform vec3 uI1,uI2,uCle,uCleC,uHaut,uBas;uniform float uPup,uLueur,uNoir,uEtoile;
varying vec3 vP,vN,vV;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec3 n=normalize(vN),v=normalize(vV);
  float r=length(vP.xy)/max(.001,sqrt(1.-min(.999,0.*vP.z)));           /* distance au centre de l'iris */
  if(vP.z<0.)r=2.-r;
  float ang=atan(vP.y,vP.x);
  float IR=.95,pup=uPup;
  vec3 blanc=vec3(.9,.86,.82)*(1.-.5*smoothstep(IR,1.25,r));
  /* iris : fibres rayonnantes, couronne claire autour de la pupille, bord sombre */
  float fib=br(vec2(ang*9.,r*3.))*.5+br(vec2(ang*23.,r*7.+3.))*.5;
  float t=clamp((r-pup)/(IR-pup),0.,1.);
  vec3 iris=mix(uI1*1.25,uI2,pow(t,1.3));
  iris*=.62+.75*fib;
  iris=mix(iris,uI1*1.5,.5*exp(-pow((t-.12)/.12,2.)));
  iris*=1.-.85*smoothstep(.72,1.,t);
  /* la lumière traverse la cornée et éclaire le côté opposé de l'iris */
  vec2 l2=normalize(uCle.xy+1e-4);iris*=.75+.9*max(0.,dot(normalize(vP.xy+1e-4),-l2))*t;
  vec3 col=mix(iris,blanc,smoothstep(IR-.03,IR+.03,r));
  col=mix(vec3(.012,.01,.014),col,smoothstep(pup-.025,pup+.03,r));
  float dif=max(0.,dot(n,uCle))*.75+.3;
  col*=mix(uBas,uHaut,n.y*.5+.5)*1.2+uCleC*dif;
  col+=uI1*uLueur*(1.-smoothstep(IR-.1,IR,r))*smoothstep(pup-.02,pup+.1,r)*1.6;
  col*=mix(uNoir,1.,min(1.,uLueur));
  /* cornée : deux reflets nets (la lumière principale, une fenêtre), et le ciel sur le bord */
  vec3 hh=normalize(uCle+v);float s1=smoothstep(.9925,.9965,dot(n,hh));
  vec3 h2=normalize(normalize(vec3(.5,.15,.8))+v);float s2=smoothstep(.9972,.999,dot(n,h2))*.7;
  float fr=pow(1.-max(dot(n,v),0.),4.);
  col+=(vec3(1.)*s1*1.6+vec3(.8,.9,1.)*s2)*max(uNoir,.25)+uHaut*fr*.9*uNoir;
  /* étoiles dans les yeux quand elle adore */
  if(uEtoile>0.){vec2 e=vP.xy-vec2(-.22,.26);float a2=atan(e.y,e.x),rr=length(e);float st=smoothstep(.2*uEtoile,.0,rr*(1.+.9*abs(cos(a2*2.))));col+=vec3(1.,.97,.85)*st*1.5;}
  col=col/(1.+col*.25);
  gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);
}`;

/* ---------- la forme du corps : deux boules fondues (ventre, tête) ---------- */
const O=V3(0,.1,0),CA=V3(0,-.38,0),RA=1.0,CB=V3(0,.60,.08),RB=.78;
function loin(d,C,R){const oc=O.clone().sub(C),b=oc.dot(d),c=oc.dot(oc)-R*R;return -b+Math.sqrt(Math.max(0,b*b-c))}
function peau(d){const k=7,ta=loin(d,CA,RA),tb=loin(d,CB,RB),t=Math.log(Math.exp(k*ta)+Math.exp(k*tb))/k;const p=O.clone().addScaledVector(d,t);
  p.x*=1.05;if(p.y<-1.1)p.y=-1.1+(p.y+1.1)*.3;return p}
const OEIL_R=.215,OEILS=[-1,1].map(s=>V3(s*.30,.675,.705)),MUSEAU=V3(0,.37,.80);

function corpsGeo(){
  const g=new T.SphereGeometry(1,112,84),P=g.attributes.position,n=P.count,L=new Float32Array(n),M=new Float32Array(n*3),d=V3(),q=V3();
  for(let i=0;i<n;i++){d.fromBufferAttribute(P,i).normalize();const p=peau(d);P.setXYZ(i,p.x,p.y,p.z);
    const f=q.copy(p).sub(CB).normalize(),tete=sst(-.05,.25,p.y);
    let long=1,creme=0,sombre=0,ao=1;
    /* le masque clair du visage, le plastron, le ventre */
    const face=sst(.35,.8,f.z)*tete*sst(-.75,-.2,f.y+.9*Math.abs(f.x)-.55)*-1+sst(.35,.8,f.z)*tete;
    const masque=sst(.5,.86,f.z-.15*Math.abs(f.y-.05))*tete;
    creme=Math.max(masque*1.0,sst(.25,.75,p.z)*sst(.35,-.25,p.y)*sst(1.0,.45,Math.abs(p.x))*.95);
    /* sourcils clairs au-dessus des yeux, joues */
    long=lerp(1,.5,masque);
    const joue=sst(.45,.85,Math.abs(f.x))*sst(.3,-.5,f.y)*sst(-.3,.4,f.z)*tete;long+=joue*.75;creme=Math.max(creme,joue*.8);
    long+=sst(.3,.9,p.z)*sst(.25,-.35,p.y)*sst(-.9,-.3,p.y)*.45;                 /* plastron fourni */
    long+=sst(.75,1.,f.y)*tete*.25;                                              /* dessus de la tête */
    /* autour des yeux : poil ras et cerné de sombre ; autour du museau : ras */
    for(const e of OEILS){const de=p.distanceTo(e);long*=lerp(.06,1,sst(OEIL_R*.9,OEIL_R*1.75,de));sombre=Math.max(sombre,sst(OEIL_R*1.42,OEIL_R*1.08,de)*.8);ao*=lerp(.55,1,sst(OEIL_R,OEIL_R*1.5,de))}
    const dm=Math.hypot((p.x-MUSEAU.x)/.26,(p.y-MUSEAU.y)/.2,(p.z-MUSEAU.z)/.2);long*=lerp(.2,1,sst(.8,1.6,dm));
    /* ombres propres : le pli du cou, le dessous */
    ao*=lerp(.62,1,sst(0,.2,Math.abs(p.y-.02)+.25*(1-sst(.2,.9,Math.hypot(p.x,p.z)))));
    ao*=lerp(.5,1,sst(-1.12,-.6,p.y));
    long*=lerp(.55,1,sst(-1.1,-.8,p.y));
    sombre=Math.max(sombre,sst(-.75,-1.1,p.y)*sst(.2,-.3,p.z)*.0);
    L[i]=long;M[i*3]=creme;M[i*3+1]=sombre;M[i*3+2]=ao}
  g.setAttribute('aLong',new T.BufferAttribute(L,1));g.setAttribute('aMotif',new T.BufferAttribute(M,3));g.computeVertexNormals();
  /* la couture de la sphère : mêmes normales des deux côtés */
  const N=g.attributes.normal,W=113;for(let j=0;j<=84;j++){const a=j*W,b=a+112,x=(N.getX(a)+N.getX(b))/2,y=(N.getY(a)+N.getY(b))/2,z=(N.getZ(a)+N.getZ(b))/2,l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}
  return g}

/* une forme simple (ovale, cône…) avec ses attributs de fourrure */
function vet(g,f){const P=g.attributes.position,n=P.count,L=new Float32Array(n),M=new Float32Array(n*3),p=V3();
  for(let i=0;i<n;i++){p.fromBufferAttribute(P,i);const r=f(p,i);L[i]=r[0];M[i*3]=r[1];M[i*3+1]=r[2];M[i*3+2]=r[3]}
  g.setAttribute('aLong',new T.BufferAttribute(L,1));g.setAttribute('aMotif',new T.BufferAttribute(M,3));g.computeVertexNormals();return g}

function creeBete(pelage,qual){
  const P=PELAGES[pelage]||PELAGES.roux,A=new T.Color(P.a).convertSRGBToLinear(),B=new T.Color(P.b).convertSRGBToLinear(),D=new T.Color(P.d).convertSRGBToLinear();
  const coques=[];
  function fourrure(geo,o){const gr=new T.Group(),n=Math.max(4,Math.round(o.n*qual));
    for(let i=0;i<n;i++){const m=new T.ShaderMaterial({vertexShader:FOUR_V,fragmentShader:FOUR_F,extensions:{derivatives:true},
        uniforms:{...LUM,uH:{value:i/(n-1)},uLong:{value:o.long},uDens:{value:o.dens||46},uCoupe:{value:.5},uA:{value:o.a||A},uB:{value:B},uD:{value:D}}});
      m.alphaToCoverage=true;m.uniforms.uCoupe.value=.12;
      const me=new T.Mesh(geo,m);me.frustumCulled=false;me.renderOrder=i;gr.add(me);coques.push(me)}
    return gr}
  const bete=new T.Group(),corps=new T.Group();bete.add(corps);corps.position.y=1.2;
  const tronc=fourrure(corpsGeo(),{n:34,long:.2,dens:44});corps.add(tronc);

  /* ----- yeux ----- */
  const yeux=[],I1=new T.Color(P.oeil[0]).convertSRGBToLinear(),I2=new T.Color(P.oeil[1]).convertSRGBToLinear();
  const oeilMat=()=>new T.ShaderMaterial({vertexShader:OEIL_V,fragmentShader:OEIL_F,uniforms:{...LUM,uI1:{value:I1},uI2:{value:I2},uPup:{value:.4},uLueur:{value:0},uEtoile:{value:0}}});
  const peauMat=(c)=>new T.ShaderMaterial({vertexShader:FOUR_V,fragmentShader:FOUR_F,extensions:{derivatives:true},uniforms:{...LUM,uH:{value:.8},uLong:{value:0},uDens:{value:44},uCoupe:{value:0},uA:{value:c},uB:{value:B},uD:{value:D}}});
  OEILS.forEach((c,k)=>{const s=k?1:-1,g=new T.Group();g.position.copy(c);corps.add(g);
    const globe=new T.Mesh(new T.SphereGeometry(OEIL_R,40,32),oeilMat());g.add(globe);
    /* paupières : deux calottes à peine plus grandes que l'œil, couleur du cerne, qui tournent autour de lui */
    const pg=(a0,a1)=>vet(new T.SphereGeometry(OEIL_R*1.06,28,14,0,TAU,a0,a1),p=>[1,0,Math.max(.3,sst(OEIL_R*.3,OEIL_R*.04,Math.abs(p.y))*.97),.9]);
    const haut=new T.Mesh(pg(0,Math.PI*.5),peauMat(A)),bas=new T.Mesh(pg(Math.PI*.5,Math.PI*.5),peauMat(A));
    const ph=new T.Group(),pb=new T.Group();ph.add(haut);pb.add(bas);g.add(ph,pb);
    yeux.push({g,globe,ph,pb,s,u:globe.material.uniforms})});

  /* ----- museau, truffe, bouche ----- */
  const museau=new T.Group();museau.position.copy(MUSEAU);corps.add(museau);
  const mg=vet(new T.SphereGeometry(1,36,26),p=>[.5+.5*sst(.2,-.6,p.y),1,0,lerp(.7,1,sst(-.9,-.2,p.y))]);mg.scale(.25,.185,.19);
  const mf=fourrure(mg,{n:10,long:.045,dens:60});museau.add(mf);
  const truffe=new T.Mesh(new T.SphereGeometry(1,24,18),new T.MeshStandardMaterial({color:0x1d0f0c,roughness:.22,metalness:0}));truffe.scale.set(.075,.052,.05);truffe.position.set(0,.085,.168);museau.add(truffe);
  const levreMat=new T.MeshBasicMaterial({color:0x1a0b08});
  const sillon=new T.Mesh(new T.CylinderGeometry(.008,.008,.06,6),levreMat);sillon.position.set(0,.012,.196);museau.add(sillon);
  const levres=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.052,-.018,.186);g.rotation.y=s*.28;museau.add(g);
    const a=new T.Mesh(new T.TorusGeometry(.052,.0085,6,16,Math.PI),levreMat);a.rotation.z=Math.PI;g.add(a);return g});
  const gueule=new T.Group();gueule.position.set(0,-.05,.17);museau.add(gueule);
  const trou=new T.Mesh(new T.SphereGeometry(1,20,14),new T.MeshBasicMaterial({color:0x2a0a0c}));trou.scale.set(.085,.07,.05);gueule.add(trou);
  const langue=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({color:0xe8687a,roughness:.45}));langue.scale.set(.055,.03,.05);langue.position.set(0,-.035,.02);gueule.add(langue);
  /* moustaches */
  {const pts=[];for(const s of[-1,1])for(let i=0;i<4;i++){const a=(i-1.5)*.2;pts.push(s*.17,-.01+i*.012,.1, s*(.62+.06*Math.cos(i*2.)),-.02+Math.sin(a)*.36,.02)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:0xfff4e0,transparent:true,opacity:.55}));museau.add(l)}

  /* ----- oreilles : pointues, pinceau de poils au bout ----- */
  const oreilles=[-1,1].map(s=>{const piv=new T.Group();piv.position.set(s*.47,1.06,.04);corps.add(piv);
    const g=new T.ConeGeometry(.3,.86,28,14,false);g.translate(0,.36,0);
    const P0=g.attributes.position;for(let i=0;i<P0.count;i++){const y=P0.getY(i),x=P0.getX(i),z=P0.getZ(i),u=clamp((y+.07)/.86,0,1);P0.setXYZ(i,x*(1+.3*Math.sin(u*3.1)),y,z*.42-.1*u*u+(z>0?-.07*(1-u)*(1-Math.abs(x)/.3):0))}
    vet(g,p=>{const u=clamp((p.y+.07)/.86,0,1),devant=p.z>-.1*u*u+.0?1:0;return[.7+2.2*sst(.75,1,u)+.3*(1-devant),devant*sst(.75,.2,u)*sst(.24,.1,Math.abs(p.x)),sst(.62,.95,u),lerp(.6,1,sst(0,.3,u))*(devant?.85:1)]});
    const f=fourrure(g,{n:12,long:.095,dens:56});piv.add(f);return{piv,s}});

  /* ----- pattes ----- */
  const ovale=(rx,ry,rz,motif)=>{const g=new T.SphereGeometry(1,28,20);g.scale(rx,ry,rz);return vet(g,motif)};
  const bras=[-1,1].map(s=>{const piv=new T.Group();piv.position.set(s*.9,-.1,.46);corps.add(piv);
    const g=ovale(.17,.3,.18,p=>[1,0,sst(.1,-.25,p.y),lerp(.6,1,sst(.25,-.1,p.y))]);g.translate(0,-.24,.03);piv.add(fourrure(g,{n:10,long:.08,dens:54}));return{piv,s}});
  const pieds=[-1,1].map(s=>{const piv=new T.Group();piv.position.set(s*.43,-1.1,.66);corps.add(piv);
    piv.add(fourrure(ovale(.23,.14,.3,p=>[.9,0,.9,lerp(.55,1,sst(-.1,.1,p.y))]),{n:8,long:.06,dens:54}));return{piv,s}});

  /* ----- queue : touffue, annelée, enroulée sur le côté ----- */
  const qp=new T.Group();qp.position.set(.45,-.92,-.62);corps.add(qp);
  {const courbe=new T.CatmullRomCurve3([V3(0,0,0),V3(.6,0,.15),V3(1.12,.02,.45),V3(1.5,.12,.72),V3(1.7,.42,.84),V3(1.58,.74,.8)]),SEG=40,RAD=18;
    const g=new T.TubeGeometry(courbe,SEG,1,RAD,false),Pq=g.attributes.position,c=V3(),p=V3(),U=new Float32Array(Pq.count);
    for(let i=0;i<=SEG;i++){const u=i/SEG;courbe.getPointAt(u,c);const r=.02+.24*Math.pow(Math.sin(Math.PI*Math.pow(u,.62)),.7)*(1-.35*u);
      for(let j=0;j<=RAD;j++){const k=i*(RAD+1)+j;p.fromBufferAttribute(Pq,k).sub(c).multiplyScalar(r).add(c);Pq.setXYZ(k,p.x,p.y,p.z);U[k]=u}}
    vet(g,(p,i)=>{const u=U[i];return[.8+.6*Math.sin(Math.PI*u),u>.93?1:0,(Math.sin(u*TAU*3.1+.6)>.35&&u<.93)?.85:0,lerp(.6,1,sst(0,.2,u))]});
    qp.add(fourrure(g,{n:16,long:.17,dens:40}))}

  return{bete,corps,tronc,yeux,museau,levres,gueule,langue,oreilles,bras,pieds,queue:qp,coques,truffe}}

/* ---------- accessoires gagnés dans la soirée ---------- */
function accessoires(c){
  const A={},std=(col,r=.6,m=0,e)=>new T.MeshStandardMaterial({color:col,roughness:r,metalness:m,emissive:e||0});
  {const g=new T.Group();g.position.set(0,.0,1.06);const rouge=std(0x9a0c22,.42);
    for(const s of[-1,1]){const a=new T.Mesh(new T.ConeGeometry(.2,.36,24),rouge);a.rotation.z=s*Math.PI/2;a.position.x=s*.2;a.scale.z=.55;g.add(a)}
    const n=new T.Mesh(new T.SphereGeometry(.085,16,12),rouge);n.scale.z=.9;g.add(n);g.rotation.x=-.2;A.noeud=g}
  {const g=new T.Group();g.position.set(.1,1.34,.16);g.rotation.z=-.2;g.rotation.x=.1;
    const cv=document.createElement('canvas');cv.width=256;cv.height=256;const x=cv.getContext('2d');x.fillStyle='#16385e';x.fillRect(0,0,256,256);
    for(let i=0;i<70;i++){x.fillStyle=['#ffd23a','#fff','#ff7ac0','#59d6c9'][i%4];x.beginPath();x.arc(Math.random()*256,Math.random()*256,3+Math.random()*5,0,TAU);x.fill()}
    const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;
    const k=new T.Mesh(new T.ConeGeometry(.27,.72,40,1,true),new T.MeshStandardMaterial({map:t,roughness:.55,side:T.DoubleSide}));k.position.y=.36;g.add(k);
    const p=new T.Mesh(new T.SphereGeometry(.085,16,12),std(0xffd23a,.9));p.position.y=.74;g.add(p);
    const b=new T.Mesh(new T.TorusGeometry(.27,.03,8,40),std(0xffd23a,.8));b.rotation.x=Math.PI/2;g.add(b);A.chapeau=g}
  {const g=new T.Group();g.position.set(0,1.36,.1);const or=std(0xf2b53a,.28,.85,0x3a2400);
    const b=new T.Mesh(new T.CylinderGeometry(.3,.3,.14,40,1,true),or);b.material.side=T.DoubleSide;g.add(b);
    for(let i=0;i<7;i++){const a=i/7*TAU,p=new T.Mesh(new T.ConeGeometry(.07,.2,4),or);p.position.set(Math.cos(a)*.3,.16,Math.sin(a)*.3);p.rotation.y=-a;g.add(p);
      const j=new T.Mesh(new T.SphereGeometry(.035,10,8),std([0xd81e4a,0x1e8ad8,0x28b862][i%3],.15,.2,[0x500010,0x001850,0x003010][i%3]));j.position.set(Math.cos(a)*.31,.0,Math.sin(a)*.31);g.add(j)}
    g.rotation.z=.12;A.couronne=g}
  {const g=new T.Group();const or=std(0xe8b84a,.3,.8,0x2a1a00);
    for(const s of[-1,1]){const r=new T.Mesh(new T.TorusGeometry(.2,.014,8,40),or);r.position.copy(OEILS[s<0?0:1]).add(V3(s*.03,0,.19));r.rotation.y=s*.4;g.add(r)}
    const p=new T.Mesh(new T.CylinderGeometry(.012,.012,.2,6),or);p.rotation.z=Math.PI/2;p.position.set(0,.7,.93);g.add(p);A.lunettes=g}
  {const g=new T.Group();g.position.set(0,-.02,0);const N=16,amp=[];
    const fil=new T.Mesh(new T.TorusGeometry(.93,.012,6,60),std(0x1c2a1c,.8));fil.rotation.x=Math.PI/2+.22;fil.position.z=.06;g.add(fil);
    for(let i=0;i<N;i++){const a=i/N*TAU+.2,col=[0xff4d4d,0xffd23a,0x4dd2ff,0x7dff6a,0xff7ac0][i%5],m=new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.4,roughness:.3});
      const b=new T.Mesh(new T.SphereGeometry(.045,10,8),m);b.position.set(Math.cos(a)*.95,-Math.sin(a)*.2-.03,Math.sin(a)*.93+.06);g.add(b);amp.push(m)}
    g.userData.amp=amp;A.guirlande=g}
  for(const k in A){A[k].visible=false;c.add(A[k])}
  return A}

/* ---------- ce qu'on lui donne à manger ---------- */
const std=(col,r=.6)=>new T.MeshStandardMaterial({color:col,roughness:r});
const METS={
  clementine(){const g=new T.Group(),f=new T.Mesh(new T.SphereGeometry(.2,20,16),std(0xf58a12,.55));f.scale.y=.86;g.add(f);const l=new T.Mesh(new T.SphereGeometry(.09,8,6),std(0x2f7a2a,.6));l.scale.set(1,.15,.5);l.position.set(.07,.18,0);g.add(l);return g},
  chocolat(){const g=new T.Group(),m=std(0x4a2612,.35);for(let i=0;i<2;i++)for(let j=0;j<3;j++){const c=new T.Mesh(new T.BoxGeometry(.13,.06,.13),m);c.position.set((i-.5)*.14,0,(j-1)*.14);g.add(c)}return g},
  fromage(){const s=new T.Shape();s.moveTo(0,0);s.lineTo(.42,0);s.lineTo(.42,.2);s.lineTo(0,0);const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:false}),std(0xf5c33b,.5));m.geometry.center();return m},
  carotte(){const g=new T.Group(),c=new T.Mesh(new T.ConeGeometry(.09,.48,14),std(0xf07a1a,.6));c.rotation.z=Math.PI;g.add(c);const f=new T.Mesh(new T.ConeGeometry(.08,.2,8),std(0x3d9a35,.7));f.position.y=.32;g.add(f);return g},
  piment(){const g=new T.Group(),c=new T.Mesh(new T.ConeGeometry(.075,.46,14),std(0xd8141c,.25));c.rotation.z=Math.PI;g.add(c);const f=new T.Mesh(new T.CylinderGeometry(.02,.03,.1,6),std(0x2f7a2a,.6));f.position.y=.27;g.add(f);g.rotation.z=.5;return g},
  fraise(){const g=new T.Group(),c=new T.Mesh(new T.SphereGeometry(.17,16,14),std(0xe0203a,.35));c.scale.set(1,1.2,1);g.add(c);const f=new T.Mesh(new T.ConeGeometry(.12,.07,7),std(0x2f8a2a,.6));f.position.y=.2;g.add(f);return g},
  biscuit(){const g=new T.Group(),c=new T.Mesh(new T.CylinderGeometry(.21,.21,.06,22),std(0xc98d4a,.8));g.add(c);for(let i=0;i<7;i++){const p=new T.Mesh(new T.SphereGeometry(.03,6,5),std(0x3a1c0c,.4));const a=i*2.4;p.position.set(Math.cos(a)*.12*(i%3?.9:.3),.035,Math.sin(a)*.12*(i%3?.9:.3));g.add(p)}g.rotation.x=1.2;return g},
  popcorn(){const g=new T.Group();for(let i=0;i<7;i++){const p=new T.Mesh(new T.SphereGeometry(.07+.03*(i%3),8,7),std(i%2?0xfff4d8:0xf7e6b0,.9));p.position.set(Math.cos(i*2.4)*.1,Math.sin(i*1.7)*.08,Math.sin(i*2.4)*.1);g.add(p)}return g},
  sucette(){const g=new T.Group(),b=new T.Mesh(new T.SphereGeometry(.16,18,14),std(0xff5a9a,.15));b.position.y=.18;g.add(b);const t=new T.Mesh(new T.CylinderGeometry(.015,.015,.4,6),std(0xffffff,.6));t.position.y=-.1;g.add(t);return g},
  cornichon(){const m=new T.Mesh(new T.SphereGeometry(.1,14,12),std(0x5f8a2a,.4));m.scale.set(1,2.3,1);m.rotation.z=.9;return m},
  balle(){return new T.Mesh(new T.SphereGeometry(.2,20,16),std(0x3aa0e8,.4))}};

/* ---------- petites images qui volent (cœurs, larmes, notes…) ---------- */
function dessins(){
  const fait=(f,s=96)=>{const c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');x.translate(s/2,s/2);x.scale(s/100,s/100);f(x);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t};
  const halo=(x,col,r)=>{const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-50,-50,100,100)};
  return{
    coeur:fait(x=>{const g=x.createLinearGradient(0,-35,0,40);g.addColorStop(0,'#ff8fb0');g.addColorStop(1,'#e01e55');x.fillStyle=g;x.beginPath();x.moveTo(0,36);x.bezierCurveTo(-52,2,-36,-40,0,-16);x.bezierCurveTo(36,-40,52,2,0,36);x.fill();x.fillStyle='rgba(255,255,255,.55)';x.beginPath();x.ellipse(-17,-14,8,5,-.6,0,TAU);x.fill()}),
    larme:fait(x=>{const g=x.createRadialGradient(-6,8,2,0,8,30);g.addColorStop(0,'rgba(235,250,255,.98)');g.addColorStop(1,'rgba(90,170,240,.85)');x.fillStyle=g;x.beginPath();x.moveTo(0,-40);x.bezierCurveTo(26,-4,24,34,0,34);x.bezierCurveTo(-24,34,-26,-4,0,-40);x.fill()}),
    etoile:fait(x=>{halo(x,'rgba(255,240,180,.9)',46);x.fillStyle='#fff';x.beginPath();for(let i=0;i<8;i++){const r=i%2?7:44,a=i*Math.PI/4;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.fill()}),
    note:fait(x=>{x.fillStyle='#fff';x.beginPath();x.ellipse(-12,26,15,11,-.4,0,TAU);x.fill();x.fillRect(-1,-36,6,62);x.beginPath();x.moveTo(-1,-36);x.quadraticCurveTo(30,-30,30,-4);x.quadraticCurveTo(22,-18,5,-20);x.fill()}),
    rond:fait(x=>halo(x,'rgba(255,255,255,1)',48),64),
    bulle:fait(x=>{halo(x,'rgba(255,255,255,.75)',44)},64),
    flamme:fait(x=>{halo(x,'rgba(255,200,80,1)',46);halo(x,'rgba(255,90,20,.8)',34)},64),
    confetti:fait(x=>{x.fillStyle='#fff';x.fillRect(-30,-16,60,32)},32),
    zed:fait(x=>{x.fillStyle='#fff';x.font='900 84px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('Z',0,4)}),
    eclair:fait(x=>{x.strokeStyle='#fff';x.lineWidth=9;x.lineCap='round';for(let i=0;i<3;i++){x.beginPath();x.moveTo(-30+i*30,-34);x.lineTo(-38+i*30,30);x.stroke()}}),
    ombre:fait(x=>{const g=x.createRadialGradient(0,0,4,0,0,48);g.addColorStop(0,'rgba(0,0,0,.78)');g.addColorStop(.55,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-50,-50,100,100)},128)}}

/* ====================================================================================================================== */
const B={pret:false,PELAGES,METS:Object.keys(METS).filter(k=>k!=='balle')};window.BETE=B;
let rendu,scene,cam,M,ACC,DES,toile,qualite=1,visible=true,horloge=0,dernier=0,pelage='roux';
let cadre={dx:0,dy:0,zoom:1},W=1,H=1;
const pose={},cible={},vit={};                           /* la posture, lissée */
const POSE0={lidH:.08,lidB:0,pup:.42,rx:0,ry:0,or:0,orTwist:0,bouche:.25,ouvre:0,langue:0,brasG:0,brasD:0,brasAv:0,lacet:0,roulis:0,tangage:0,ecrase:0,saut:0,queue:.25,tremble:0,fronce:0,rouge:0,etoile:0,lueur:0,noir:1,avance:0};
Object.assign(pose,POSE0);Object.assign(cible,POSE0);
const RAIDEUR={lidH:26,lidB:16,pup:7,rx:22,ry:22,or:9,orTwist:9,bouche:9,ouvre:22,langue:12,brasG:11,brasD:11,brasAv:9,lacet:5.5,roulis:7,tangage:7,ecrase:16,saut:30,queue:4,tremble:8,fronce:10,rouge:2.5,etoile:8,lueur:3,noir:2.2,avance:3.5};
let nuit=0,humeur='content',anims=[],parts=[],vols=[],decor={},ambiance={},ambCible=null,danse=0,danseVu=-9,bpm=116,phase=0,clin=2,regard={x:0,y:0,t:0,fixe:0},calin={x:0,f:0},portes=[];
const pli=V3(),pliV=V3(),posPrec=V3(),velPrec=V3();

const AMB={
  doux:{haut:'#2c2150',bas:'#120b14',cle:'#ffe9cc',h:'#5a5872',b:'#3c2a26',bord:'#8c80c0',guir:1},
  rose:{haut:'#4a1f48',bas:'#170a14',cle:'#ffe2d8',h:'#6a5068',b:'#2c1a20',bord:'#ff90c0',guir:1},
  triste:{haut:'#16223a',bas:'#080b12',cle:'#c4d4f0',h:'#3a4460',b:'#141820',bord:'#5a78b0',guir:.35},
  boude:{haut:'#1e2a2c',bas:'#0a0e0e',cle:'#d8e0d0',h:'#404c48',b:'#181c18',bord:'#6a9088',guir:.5},
  fete:{haut:'#3a1458',bas:'#12061c',cle:'#fff0e0',h:'#5c4a78',b:'#2a1430',bord:'#ff70d0',guir:1.6},
  noir:{haut:'#030306',bas:'#010102',cle:'#30384a',h:'#0c0e14',b:'#040406',bord:'#1a2238',guir:.0}};

B.init=function(canvas,opt={}){
  toile=canvas;pelage=opt.pelage||'roux';
  rendu=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});rendu.outputEncoding=T.sRGBEncoding;
  scene=new T.Scene();scene.fog=new T.Fog(0x0c0810,9,24);cam=new T.PerspectiveCamera(30,1,.5,60);
  DES=dessins();
  /* ----- le fond : dégradé de nuit, guirlandes floues au loin ----- */
  decor.fond=new T.Mesh(new T.PlaneGeometry(60,34),new T.ShaderMaterial({depthWrite:false,uniforms:{uHaut:{value:new T.Color()},uBas:{value:new T.Color()},uT:{value:0}},
    vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 uHaut,uBas;uniform float uT;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){vec2 p=vU-.5;float v=smoothstep(.75,.1,length(p*vec2(1.,1.25)));vec3 c=mix(uBas,uHaut,smoothstep(.12,.82,vU.y+.1*sin(vU.x*5.+uT*.05)))*(.35+.75*v);c+=(h(vU*900.)-.5)*.012;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`}));
  decor.fond.position.set(0,2.2,-14);decor.fond.renderOrder=-10;scene.add(decor.fond);
  decor.lucioles=[];const cols=['#ffb44a','#ffd98a','#ff7a5a','#ffe9c0','#7ad0ff','#ff8ad0','#9dff9a'];
  for(let i=0;i<46;i++){const m=new T.SpriteMaterial({map:DES.bulle,color:new T.Color(cols[i%cols.length]),transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.4}),s=new T.Sprite(m);
    const z=-4-Math.random()*8,k=.5+Math.random()*1.5;s.position.set((Math.random()-.5)*26,-.5+Math.random()*7.5,z);s.scale.setScalar(k*(1+(-z)*.12));s.userData={o:.2+Math.random()*.5,p:Math.random()*9,v:.2+Math.random()*.8,x:s.position.x,y:s.position.y};
    s.renderOrder=-5;scene.add(s);decor.lucioles.push(s)}
  /* ----- le coussin de velours sur son plateau ----- */
  {const g=new T.SphereGeometry(1,64,32),P=g.attributes.position;for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const r=Math.hypot(x,z),a=Math.atan2(z,x);const pl=1+.035*Math.cos(a*8)*r*r;y=Math.sign(y)*Math.pow(Math.abs(y),.75)*.26*(1-.25*Math.exp(-r*r*3.5))*pl;P.setXYZ(i,x*2.15,y,z*1.65)}g.computeVertexNormals();
    decor.coussin=new T.Mesh(g,new T.MeshStandardMaterial({color:0x0b3540,roughness:.92}));decor.coussin.position.y=.12;scene.add(decor.coussin);
    const lis=new T.Mesh(new T.TorusGeometry(1,.028,8,80),new T.MeshStandardMaterial({color:0xd9a441,roughness:.35,metalness:.7,emissive:0x2a1800}));lis.scale.set(2.15,1.65,1);lis.rotation.x=Math.PI/2;lis.position.y=.12;scene.add(lis);
    const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const x=cv.getContext('2d');x.fillStyle='#20130c';x.fillRect(0,0,1024,512);
    for(let i=0;i<900;i++){const y=Math.random()*512,l=120+Math.random()*500,x0=Math.random()*1024;x.strokeStyle=`rgba(${Math.random()<.5?'10,5,2':'90,58,30'},${.04+Math.random()*.09})`;x.lineWidth=.6+Math.random()*2.2;x.beginPath();x.moveTo(x0,y);x.bezierCurveTo(x0+l*.3,y+(Math.random()-.5)*8,x0+l*.6,y+(Math.random()-.5)*8,x0+l,y+(Math.random()-.5)*5);x.stroke()}
    
    const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);t.anisotropy=8;
    decor.sol=new T.Mesh(new T.PlaneGeometry(40,16),new T.MeshStandardMaterial({map:t,roughness:.5,metalness:.05}));decor.sol.rotation.x=-Math.PI/2;decor.sol.position.set(0,-.1,-1);scene.add(decor.sol);
    const om=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:DES.ombre,transparent:true,depthWrite:false}));om.rotation.x=-Math.PI/2;om.position.set(0,-.09,.1);om.scale.set(7.2,5.2,1);scene.add(om);
    decor.ombre=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:DES.ombre,transparent:true,depthWrite:false,opacity:.8}));decor.ombre.rotation.x=-Math.PI/2;decor.ombre.position.set(0,.385,.15);decor.ombre.renderOrder=1;scene.add(decor.ombre)}
  /* ----- lumières des objets (la fourrure a les siennes, accordées) ----- */
  decor.cle=new T.DirectionalLight(0xffffff,1.5);decor.cle.position.copy(LUM.uCle.value).multiplyScalar(10);scene.add(decor.cle);
  decor.ciel=new T.HemisphereLight(0x8080a0,0x30201c,.85);scene.add(decor.ciel);
  decor.contre=new T.PointLight(0xa090ff,1.1,30);decor.contre.position.set(3,4,-5);scene.add(decor.contre);
  decor.spots=[0,1,2].map(i=>{const l=new T.PointLight(0xffffff,0,26);scene.add(l);return l});
  construit();
  Object.assign(ambiance,lisAmb(AMB.doux));ambCible=lisAmb(AMB.doux);
  B.taille();B.pret=true;dernier=performance.now();requestAnimationFrame(boucle);
  if(opt.qualite)qualite=opt.qualite};

function construit(){if(M){scene.remove(M.bete)}
  const q=+PARAM.get('q')||qualite;M=creeBete(pelage,q);M.bete.position.y=.42;scene.add(M.bete);ACC=accessoires(M.corps);B.porte(portes)}
B.pelage=p=>{if(p!==pelage&&PELAGES[p]){pelage=p;construit()}};
B.porte=l=>{portes=l||[];if(!ACC)return;for(const k in ACC)ACC[k].visible=portes.includes(k)&&!(k==='chapeau'&&portes.includes('couronne'))};

const lisAmb=a=>({haut:new T.Color(a.haut).convertSRGBToLinear(),bas:new T.Color(a.bas).convertSRGBToLinear(),cle:new T.Color(a.cle).convertSRGBToLinear(),h:new T.Color(a.h).convertSRGBToLinear(),b:new T.Color(a.b).convertSRGBToLinear(),bord:new T.Color(a.bord).convertSRGBToLinear(),guir:a.guir});
B.ambiance=n=>{ambCible=lisAmb(AMB[n]||AMB.doux)};

B.cadre=c=>{Object.assign(cadre,c);B.taille()};
B.taille=function(){if(!rendu)return;W=toile.clientWidth||innerWidth;H=toile.clientHeight||innerHeight;const dpr=Math.min(devicePixelRatio||1,qualite>=1?2:qualite>=.7?1.5:1.1)*(+PARAM.get('ech')||1);
  rendu.setPixelRatio(dpr);rendu.setSize(W,H,false);cam.aspect=W/H;
  /* la bête fait environ 3,4 de haut et 3,6 de large (queue comprise) : elle doit tenir dans la place qu'on lui laisse */
  const tv=Math.tan(cam.fov*Math.PI/360),hautVu=4.9/cadre.zoom,largVu=4.7/cadre.zoom,d=Math.max(hautVu/(2*tv),largVu/(2*tv*cam.aspect));
  cam.userData.d=d;cam.updateProjectionMatrix();cam.setViewOffset(W,H,-cadre.dx*W,-cadre.dy*H,W,H)};
B.montre=v=>{const avant=visible;visible=!!v;if(visible&&!avant){dernier=performance.now();requestAnimationFrame(boucle)}};
B.humeur=h=>{humeur=h};B.nuit=f=>{nuit=clamp(f,0,1)};
B.bpm=x=>{if(x>60&&x<200)bpm=x};
B.dansePulse=n=>{danseVu=horloge;danse=Math.max(danse,clamp(n/3,.34,1))};
/* où se pose son regard : x, y de −1 à 1 dans l'image, pendant s secondes */
B.regarde=(x,y,s=2)=>{regard.x=x;regard.y=y;regard.fixe=horloge+s};

/* ---------- animations ponctuelles ---------- */
const joue=(dur,fn,fin)=>{const a={t0:horloge,dur,fn,fin};anims.push(a);return a};
B.joue=function(nom,o={}){const f=GESTES[nom];if(f)f(o)};
const part=(tex,pos,o={})=>{if(parts.length>150)return;const m=new T.SpriteMaterial({map:DES[tex],color:o.col||0xffffff,transparent:true,depthWrite:false,blending:o.add?T.AdditiveBlending:T.NormalBlending,rotation:o.rot||0}),s=new T.Sprite(m);
  s.position.copy(pos);s.scale.setScalar(o.s||.3);s.renderOrder=50;scene.add(s);parts.push({s,v:o.v||V3(0,.6,0),g:o.g||0,vie:o.vie||1.6,age:0,s0:o.s||.3,gros:o.gros||0,tourne:o.tourne||0,balance:o.balance||0,fr:o.fr||0})};
const mond=(x,y,z)=>M.corps.localToWorld(V3(x,y,z)),bouche=()=>mond(0,.3,1.0),alea=(a,b)=>a+Math.random()*(b-a);
const coeurs=(n,col)=>{for(let i=0;i<n;i++)setTimeout(()=>part('coeur',mond(alea(-.8,.8),alea(.6,1.3),.6),{s:alea(.22,.42),v:V3(alea(-.2,.2),alea(.7,1.1),0),vie:2.2,balance:alea(1,2.5),col:col||0xffffff}),i*110)};
const etoiles=(n)=>{for(let i=0;i<n;i++)part('etoile',mond(alea(-1.3,1.3),alea(-.6,1.6),alea(.2,1)),{s:alea(.15,.4),v:V3(0,.15,0),vie:alea(.6,1.3),add:1,tourne:alea(-2,2)})};
const confettis=(n)=>{const C=[0xffd23a,0xff4d6d,0x4dd2ff,0x7dff6a,0xff7ac0,0xffffff];for(let i=0;i<n;i++)part('confetti',V3(alea(-3.2,3.2),alea(4.6,6.5),alea(-.5,1.6)),{s:alea(.09,.17),v:V3(alea(-.5,.5),alea(-1.6,-.6),0),g:-.9,vie:alea(3,5),col:C[i%C.length],tourne:alea(-7,7),balance:alea(1,3)})};
B.coeurs=coeurs;B.confettis=confettis;

const GESTES={
  /* on lui lance quelque chose : met ∈ METS, gout : 'adore' | 'bon' | 'beurk' | 'piment' | 'plein' */
  mange(o){const g=(METS[o.met]||METS.biscuit)();g.scale.setScalar(.01);scene.add(g);const d=V3(alea(-2.6,2.6),-.6,5.2),v={g,t:0,dur:.95,d,rot:V3(alea(-6,6),alea(-6,6),alea(-4,4))};vols.push(v);
    joue(.95,(u,p)=>{p.ouvre=sst(.35,.8,u)*.95;p.rx=clamp(d.x/3*(1-u),-1,1);p.ry=-.5*(1-u);p.pup=.5;p.lidH=0;p.or=.25},()=>{
      scene.remove(g);for(let i=0;i<5;i++)part('rond',bouche(),{s:.06,v:V3(alea(-.6,.6),alea(.2,.9),alea(.2,.6)),g:-2.5,vie:.6,col:0xf2d9a0});
      if(o.gout==='plein'){joue(1.9,(u,p)=>{p.ouvre=0;p.bouche=-.4;p.lacet=Math.sin(u*TAU*2.5)*.38*(1-u);p.lidB=.35;p.fronce=.3},null);const s=(METS[o.met]||METS.biscuit)();scene.add(s);vols.push({g:s,t:0,dur:1.1,d:V3(d.x*-1.4,-1.2,5.5),retour:1,rot:v.rot});return}
      /* elle mâche */
      joue(1.5,(u,p)=>{const m=Math.abs(Math.sin(u*Math.PI*5.5));p.ouvre=m*.42*(1-u*.4);p.ecrase=m*.035;p.lidB=.25;p.bouche=.5;p.roulis=Math.sin(u*TAU*2.7)*.035},()=>{
        if(o.gout==='adore'){joue(2.6,(u,p)=>{p.etoile=sst(0,.15,u)*sst(1,.8,u);p.pup=.62;p.bouche=1;p.saut=Math.abs(Math.sin(u*Math.PI*4))*.3*(1-u);p.or=.4;p.brasG=p.brasD=.75*sst(0,.2,u)*sst(1,.7,u);p.queue=1;p.lidB=.3});coeurs(7);etoiles(8)}
        else if(o.gout==='beurk'){joue(2.4,(u,p)=>{p.langue=sst(0,.12,u)*sst(1,.8,u);p.ouvre=.55*sst(0,.12,u)*sst(1,.8,u);p.lidH=.55;p.lidB=.5;p.bouche=-1;p.lacet=Math.sin(u*TAU*4)*.3*(1-u);p.or=-.8;p.tremble=.4*(1-u);p.fronce=.7});
          const s=(METS[o.met]||METS.biscuit)();scene.add(s);s.scale.setScalar(.5);vols.push({g:s,t:0,dur:.9,d:V3(alea(-3,3),-1.2,5.5),retour:1,rot:v.rot})}
        else if(o.gout==='piment'){joue(4.2,(u,p)=>{const f=sst(.12,.25,u)*sst(1,.82,u);p.rouge=sst(0,.2,u)*sst(1,.75,u);p.pup=.2;p.lidH=0;p.ouvre=.9*f;p.langue=f;p.tremble=.8*sst(0,.2,u)*(1-u);p.or=.5;p.brasG=p.brasD=.9*f;p.saut=f*Math.abs(Math.sin(u*40))*.12;
            if(f>.5&&Math.random()<.75){const b=bouche();part('flamme',b,{s:alea(.25,.5),v:V3(alea(-.7,.7),alea(-.1,.5),alea(2.5,4)),vie:.55,add:1,gros:2.2})}
            if(u<.3&&Math.random()<.3)part('bulle',mond(alea(-.5,.5),1.5,0),{s:.3,v:V3(0,1,0),vie:1,col:0xdddddd,gros:1})})}
        else{joue(1.4,(u,p)=>{p.bouche=.9;p.lidB=.45*sst(0,.2,u)*sst(1,.7,u);p.saut=Math.sin(u*Math.PI)*.12;p.queue=.7});coeurs(2)}})})},
  /* une caresse : x de −1 (gauche) à 1 */
  calin(o){calin.x=o.x||0;calin.f=1;if(Math.random()<.4)part('coeur',mond(calin.x*.7+alea(-.2,.2),1.25,.7),{s:alea(.16,.26),v:V3(alea(-.15,.15),.7,0),vie:1.8,balance:2,col:o.col||0xffffff})},
  chatouille(){joue(1.1,(u,p)=>{p.lidH=.9;p.lidB=.6;p.ouvre=.5+.2*Math.sin(u*60);p.bouche=1;p.tremble=.9*(1-u);p.roulis=Math.sin(u*TAU*3)*.2*(1-u);p.ecrase=Math.sin(u*50)*.03;p.brasG=p.brasD=.4;p.or=-.3})},
  saute(){joue(.9,(u,p)=>{p.ecrase=u<.15?-.16*Math.sin(u/.15*Math.PI):0;p.saut=u>.12?Math.sin((u-.12)/.88*Math.PI)*.9:0;p.brasG=p.brasD=.9*sst(.1,.3,u)*sst(1,.8,u);p.bouche=1;p.or=.5})},
  /* fête : un vœu exaucé, un niveau gagné */
  bravo(o){GESTES.saute();setTimeout(()=>GESTES.saute(),950);confettis(o.n||60);etoiles(14);coeurs(5)},
  non(){joue(1.5,(u,p)=>{p.lacet=Math.sin(u*TAU*2.5)*.4*(1-u*.5);p.bouche=-.8;p.lidH=.45;p.fronce=.8;p.or=-.6})},
  baille(){joue(2.6,(u,p)=>{const f=sst(0,.3,u)*sst(1,.7,u);p.ouvre=f;p.lidH=.55+.45*f;p.lidB=.3*f;p.tangage=-.12*f;p.brasG=.55*f;p.or=-.4*f;p.langue=.3*f})},
  gargouille(){joue(1.6,(u,p)=>{p.tremble=.5*Math.sin(u*Math.PI);p.ry=-.9;p.bouche=-.5;p.brasAv=.7*Math.sin(u*Math.PI);p.ecrase=.03*Math.sin(u*30)})},
  soupir(){joue(2.2,(u,p)=>{p.ecrase=-.05*Math.sin(u*Math.PI)+.07*sst(.5,1,u)*sst(1,.9,u);p.lidH=.6;p.ry=-.5;p.or=-.9;p.bouche=-.7})},
  coucou(){joue(2.2,(u,p)=>{p.brasD=.95;p.roulis=.08;p.bouche=1;p.lidB=.25;M.bras[1].piv.rotation.x=Math.sin(u*TAU*3.5)*.5;p.rx=0;p.ry=0})},
  /* elle s'approche de la vitre et gribouille dessus */
  gribouille(){joue(6,(u,p)=>{const f=sst(0,.12,u)*sst(1,.9,u);p.avance=f;p.brasD=.75*f+.2*Math.sin(u*70)*f;p.brasAv=.5*f;p.bouche=1;p.lidH=.4;p.fronce=.5;p.rx=.5+.4*Math.sin(u*31);p.ry=.3*Math.sin(u*23);p.langue=.5*f;p.ouvre=.2*f})},
  renifle(){joue(.9,(u,p)=>{p.ecrase=.05*Math.sin(u*TAU*2);p.tangage=.05*Math.sin(u*TAU*2);p.lidH=.6})},
  /* par-dessus l'épaule, quand elle boude */
  coupdoeil(){joue(2.4,(u,p)=>{const f=sst(0,.2,u)*sst(1,.75,u);p.lacet=lerp(2.55,1.55,f);p.rx=-1*f;p.lidH=.5;p.fronce=.9})},
  eternue(){joue(1.3,(u,p)=>{const a=sst(0,.6,u),k=u>.62?sst(.62,.7,u)*sst(1,.8,u):0;p.tangage=-.2*a*(1-k)+.5*k;p.lidH=.4*a+.6*k;p.ouvre=.3*a+.5*k;p.ecrase=.1*k});setTimeout(()=>{for(let i=0;i<10;i++)part('rond',bouche(),{s:.05,v:V3(alea(-1,1),alea(-.2,.8),alea(1.5,3)),g:-1.5,vie:.7,col:0xe8f4ff})},820)},
  rot(){joue(1.1,(u,p)=>{const k=sst(.3,.4,u)*sst(1,.6,u);p.ouvre=.7*k;p.ecrase=-.08*k;p.lidH=.3*k;p.bouche=.8});setTimeout(()=>part('bulle',bouche(),{s:.2,v:V3(0,.5,.6),vie:1,gros:1.5,col:0xc8ffb0}),400)}};

/* ---------- la posture de fond, selon l'humeur ---------- */
function fond(p,t,dt){
  const h=humeur,sn=Math.sin;
  /* respiration, clignements, petits regards */
  p.ecrase=.012*sn(t*1.7);
  clin-=dt;if(clin<0){clin=alea(1.8,6);joue(.16,(u,p)=>{p.lidH=1;p.lidB=.3});if(Math.random()<.25)setTimeout(()=>joue(.14,(u,p)=>{p.lidH=1}),260)}
  if(t>regard.fixe&&t>regard.t){regard.t=t+alea(1.2,4.5);const loin=Math.random()<.35;regard.x=loin?alea(-.9,.9):alea(-.25,.25);regard.y=loin?alea(-.4,.5):alea(-.15,.15)}
  p.rx=regard.x;p.ry=regard.y;
  p.or=.08*sn(t*.7)+(sn(t*.31+2)>.93?.5*sn(t*22):0);
  if(h==='joie'){p.bouche=.85;p.queue=.8;p.lidB=.12;p.pup=.5;p.roulis=.03*sn(t*1.9);p.saut=Math.max(0,sn(t*3.2))*.03;p.or+=.25}
  else if(h==='content'){p.bouche=.45;p.queue=.35;p.pup=.44}
  else if(h==='faim'){p.bouche=-.25;p.queue=.1;p.pup=.5;p.lidH=.2;p.or-=.25;p.ry-=.12;p.ouvre=.12+.1*Math.max(0,sn(t*5.5));p.langue=.4*Math.max(0,sn(t*.9))}
  else if(h==='ennui'){p.bouche=-.3;p.queue=.05;p.lidH=.5;p.or-=.55;p.tangage=-.06;p.roulis=.1*sn(t*.4);p.pup=.36}
  else if(h==='seule'){p.bouche=-.35;p.queue=.08;p.pup=.6;p.lidH=.12;p.or-=.6;p.brasAv=.35+.1*sn(t*1.3);p.tangage=.06;p.rx*=.3;p.ry=.1}
  else if(h==='pleure'){p.bouche=-1;p.queue=0;p.lidH=.55;p.lidB=.4;p.or-=1.05;p.tangage=-.16;p.ry=-.6;p.pup=.5;p.tremble=.12;p.ecrase+=.03*Math.max(0,sn(t*7))*Math.max(0,sn(t*.9));
    if(Math.random()<dt*2.6){const y=M.yeux[Math.random()<.5?0:1];part('larme',y.g.localToWorld(V3(y.s*.05,-.16,.2)),{s:.13,v:V3(y.s*.25,-.1,.3),g:-2.6,vie:1.1})}}
  else if(h==='boude'){p.lacet=2.55;p.bouche=-.9;p.lidH=.5;p.fronce=1;p.or-=.85;p.queue=.0;p.tangage=-.05;M.queue.rotation.x=.2*Math.max(0,sn(t*2.4))*Math.max(0,sn(t*.5))}
  else if(h==='dort'){p.lidH=1;p.lidB=.2;p.bouche=.2;p.or-=.7;p.tangage=-.1;p.ecrase=.03*sn(t*1.1);p.queue=0;if(Math.random()<dt*.5)part('zed',mond(.5,1.6,.3),{s:.2,v:V3(.25,.55,0),vie:2.6,gros:.8,col:0xc8d8ff,balance:1})}
  else if(h==='malice'){p.bouche=1;p.lidH=.42;p.fronce=.55;p.pup=.34;p.queue=.9;p.or+=.3;p.rx=.8*sn(t*1.3);p.brasAv=.3}
  /* une main la caresse : elle ferme les yeux et se penche vers la main */
  if(calin.f>.02){const f=calin.f;p.lidH=Math.max(p.lidH,.94*f);p.lidB=Math.max(p.lidB,.3*f);p.bouche=lerp(p.bouche,1,f);p.roulis+=-calin.x*.16*f;p.tremble=Math.max(p.tremble,.1*f);p.or=lerp(p.or,-.35,f);p.queue=Math.max(p.queue,.6*f);if(p.lacet>1)p.lacet=lerp(p.lacet,.5,f)}
  calin.f=Math.max(0,calin.f-dt*.6);
  if(nuit>.01){p.noir=lerp(1,.04,nuit);p.lueur=nuit;p.pup=.6}
  /* elle danse : plus il y a de téléphones, plus elle se donne */
  const d=danse;if(d>.02&&h!=='boude'){phase+=dt*bpm/60;const b=phase%1,a=Math.abs(sn(phase*Math.PI)),cote=sn(phase*Math.PI),k=d;
    p.saut=a*.26*k;p.ecrase=(b<.18?-.09*sn(b/.18*Math.PI):0)*k;p.roulis=cote*.15*k;p.lacet=sn(phase*Math.PI/4)*.55*k;p.brasG=(.5+.45*cote)*k;p.brasD=(.5-.45*cote)*k;p.bouche=1;p.queue=1;p.lidB=.3*k;p.or=.35*cote*k+.2;p.pup=.5;
    if(Math.random()<dt*3.5*k)part('note',mond(alea(-1.4,1.4),alea(.6,1.7),.3),{s:alea(.2,.32),v:V3(alea(-.3,.3),.8,0),vie:1.7,balance:2,col:[0xffd23a,0xff7ac0,0x6ad8ff,0xffffff][Math.random()*4|0]})}
  if(horloge-danseVu>1.6)danse=Math.max(0,danse-dt*.9)}

/* ---------- une image ---------- */
function boucle(now){if(!visible)return;requestAnimationFrame(boucle);const dt=Math.min(.12,(now-dernier)/1000)*(window.__vit||1);dernier=now;if(dt<=0)return;horloge+=dt;const t=horloge;LUM.uTemps.value=t;
  mesure(now);
  /* posture voulue */
  Object.assign(cible,POSE0);M.queue.rotation.x=0;M.bras[1].piv.rotation.x=0;fond(cible,t,dt);
  for(let i=anims.length-1;i>=0;i--){const a=anims[i],u=(t-a.t0)/a.dur;if(u>=1){anims.splice(i,1);if(a.fin)a.fin();continue}a.fn(u,cible)}
  for(const k in POSE0){const r=1-Math.exp(-dt*RAIDEUR[k]);pose[k]+= (cible[k]-pose[k])*r}
  const p=pose,sn=Math.sin;
  /* corps */
  const tr=p.tremble*.02;M.bete.position.set(sn(t*61)*tr,.42+p.saut+p.ecrase*-.6,sn(t*47)*tr+p.avance*2.6);
  M.bete.rotation.set(p.tangage,p.lacet,p.roulis);const e=1-p.ecrase*1.6;M.bete.scale.set(1/Math.sqrt(e),e,1/Math.sqrt(e));
  /* yeux, paupières */
  for(const y of M.yeux){y.globe.rotation.set(-p.ry*.42,p.rx*.5,0);y.u.uPup.value=p.pup;y.u.uEtoile.value=p.etoile;y.u.uLueur.value=p.lueur;
    y.ph.rotation.set(lerp(-1.32,1.2,p.lidH),0,y.s*-.32*p.fronce+y.s*.1);y.pb.rotation.set(lerp(1.3,-.15,p.lidB),0,0)}
  /* bouche */
  for(const l of M.levres){l.scale.y=lerp(-.75,1,(p.bouche+1)/2)||.01;l.position.y=-.018+(p.bouche<0?-.02*-p.bouche:0)-p.ouvre*.008}
  M.gueule.scale.set(.75+.5*p.ouvre,Math.max(.001,p.ouvre*1.25),1);M.gueule.visible=p.ouvre>.03;M.langue.position.set(0,-.035-p.langue*.03,.02+p.langue*.07);M.langue.scale.set(.055,.03,.05+.03*p.langue);
  /* oreilles : dressées, couchées, qui suivent les bonds */
  M.oreilles.forEach(o=>{o.piv.rotation.set(-.12+Math.min(0,p.or)*.25-velPrec.y*.06,o.s*.3,-o.s*(.42+(-p.or)*.62)+p.roulis*-.4)});
  /* pattes avant */
  M.bras.forEach((b,i)=>{const lev=i?p.brasD:p.brasG;b.piv.rotation.z=b.s*(.15+lev*2.3);b.piv.rotation.x+=-p.brasAv*1.1-lev*.25});
  M.pieds.forEach((f,i)=>{f.piv.rotation.x=danse>.1?sn(phase*Math.PI+i*Math.PI)*.18*danse:0});
  /* queue */
  M.queue.rotation.y=sn(t*(2+p.queue*9))*(.05+.3*p.queue);M.queue.rotation.z=.06*sn(t*1.3);
  /* le poil traîne derrière le mouvement (ressort amorti) */
  const pos=M.bete.position,vel=V3().subVectors(pos,posPrec).divideScalar(dt);posPrec.copy(pos);
  const acc=V3().subVectors(vel,velPrec).divideScalar(dt);velPrec.lerp(vel,.5);
  const veut=V3(-vel.x*.22-p.roulis*-.5+calin.f*calin.x*-.0,-vel.y*.3,-vel.z*.2).clampLength(0,1.1);
  pliV.addScaledVector(V3().subVectors(veut,pli),dt*90).multiplyScalar(Math.exp(-dt*9));pli.addScaledVector(pliV,dt);pli.clampLength(0,1.3);
  LUM.uPli.value.copy(pli);LUM.uPli.value.x+=calin.f*.5*sn(t*5+calin.x*2)*.6+.04*sn(t*.8);LUM.uRouge.value=p.rouge;LUM.uNoir.value=p.noir;
  /* ombre au sol */
  const o=decor.ombre;o.scale.set(3.3*(1-p.saut*.3),2.5*(1-p.saut*.3),1);o.material.opacity=.85*(1-p.saut*.45)*Math.min(1,p.noir+.2);o.position.x=pos.x;
  ambiant(dt,t);vole(dt);particules(dt,t);
  /* caméra : un souffle de mouvement */
  const d=cam.userData.d||12;cam.position.set(sn(t*.11)*.25,2.3+sn(t*.17)*.08,d);cam.lookAt(0,1.98,0);
  rendu.render(scene,cam)}

function ambiant(dt,t){const k=1-Math.exp(-dt*1.6),a=ambiance,c=ambCible;for(const n of['haut','bas','cle','h','b','bord'])a[n].lerp(c[n],k);a.guir=lerp(a.guir,c.guir,k);
  LUM.uCleC.value.copy(a.cle);LUM.uHaut.value.copy(a.h);LUM.uBas.value.copy(a.b);LUM.uBord.value.copy(a.bord);
  const f=decor.fond.material.uniforms;f.uHaut.value.copy(a.haut);f.uBas.value.copy(a.bas);f.uT.value=t;
  scene.fog.color.copy(a.bas);const n=pose.noir;decor.cle.color.copy(a.cle);decor.cle.intensity=1.5*n;decor.ciel.intensity=.85*n;decor.contre.color.copy(a.bord);decor.contre.intensity=1.1*n;
  for(const s of decor.lucioles){const u=s.userData;s.material.opacity=u.o*a.guir*(.55+.45*Math.sin(t*u.v+u.p))*(danse>.1?1+.8*Math.max(0,Math.sin(phase*Math.PI*2+u.p)):1);s.position.x=u.x+Math.sin(t*.07*u.v+u.p)*.5;s.position.y=u.y+Math.sin(t*.09*u.v+u.p*2)*.25}
  /* projecteurs de fête quand elle danse */
  decor.spots.forEach((l,i)=>{const on=danse>.1?danse:0;l.intensity=on*2.6;if(on){const h=(t*.22+i/3)%1;l.color.setHSL(h,1,.55);l.position.set(Math.sin(t*1.3+i*2.1)*4,3+Math.sin(t*.9+i)*1.2,3+Math.cos(t*1.1+i*2.1)*1.5)}});
  if(danse>.1){const h=(t*.22)%1,c2=new T.Color().setHSL(h,.9,.6);LUM.uBord.value.lerp(c2,.7*danse);LUM.uBord.value.multiplyScalar(1+.8*danse)}
  if(ACC&&ACC.guirlande.visible){ACC.guirlande.userData.amp.forEach((m,i)=>{m.emissiveIntensity=.5+1.5*Math.max(0,Math.sin(t*2.2+i*1.7))})}}

function vole(dt){for(let i=vols.length-1;i>=0;i--){const v=vols[i];v.t+=dt;const u=Math.min(1,v.t/v.dur),b=bouche(),a=v.retour?b:v.d,z=v.retour?v.d:b;
    v.g.position.lerpVectors(a,z,u);v.g.position.y+=Math.sin(u*Math.PI)*(v.retour?1.2:2.3);v.g.rotation.set(v.rot.x*v.t,v.rot.y*v.t,v.rot.z*v.t);v.g.scale.setScalar(v.retour?1:Math.min(1,u*5+.3)*lerp(1,.55,sst(.8,1,u)));
    if(u>=1){vols.splice(i,1);if(v.retour)scene.remove(v.g)}}}
function particules(dt,t){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.age+=dt;const u=p.age/p.vie;if(u>=1){scene.remove(p.s);p.s.material.dispose();parts.splice(i,1);continue}
    p.v.y+=p.g*dt;p.s.position.addScaledVector(p.v,dt);if(p.balance)p.s.position.x+=Math.sin(t*p.balance*2+i)*dt*.35;
    p.s.material.opacity=Math.min(1,u*8)*(1-sst(.6,1,u));p.s.scale.setScalar(p.s0*(1+p.gros*u));if(p.tourne)p.s.material.rotation+=p.tourne*dt}}

/* ---------- la machine suit-elle ? sinon on allège : moins de couches, image moins fine ---------- */
let mes={n:0,t:0,lent:0};
function mesure(now){if(PARAM.get('q'))return;mes.n++;if(!mes.t)mes.t=now;if(now-mes.t<2500)return;const ips=mes.n*1000/(now-mes.t);mes.n=0;mes.t=now;
  if(ips<27&&qualite>.4){if(++mes.lent>=2){mes.lent=0;qualite=qualite>.8?.7:qualite>.55?.5:.38;construit();B.taille()}}else mes.lent=0}
B.etat=()=>({qualite,humeur,danse,parts:parts.length,pose});
addEventListener('resize',()=>B.taille());
})();
