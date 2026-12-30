/* La hotte qui n'existe plus : l'espace. Le fond est une vraie image du télescope James Webb, gaz et étoiles séparés (outils/ciel/) :
   le gaz a un relief, chaque étoile vive a sa profondeur, et le regard avance lentement dedans. Devant : une planète gazeuse (écoulement calculé),
   ses anneaux, une lune, et en bas la Terre photographiée par le satellite GOES-19.
   Repère : p = (x, y) de la direction du regard à la profondeur 1, y vers le bas ; un objet à la profondeur inverse w se voit en (q - c.xy w) / (1 - c.z w). */
'use strict';
window.CIEL=(()=>{
let K,U,g,neb,sys,terre,ast,pous,prets=[],enCours={},ici=-1;
const NOMS=['cliffs','pil','ori','tar'],EXPO=[[.98,.35,.40],[.98,.35,.40],[.72,.85,.10],[.80,.75,.14]],V2=(x=0,y=0)=>({value:new THREE.Vector2(x,y)}),V3=(x=0,y=0,z=0)=>({value:new THREE.Vector3(x,y,z)});
const u={cGaz:{value:null},cRel:{value:null},cam3:V3(),expo:V3(.95,.32,.4),tG:{value:null},tV:{value:null},tL:{value:null},tT:{value:null},tA:{value:null},pix:{value:1},ech:{value:1},vit:{value:1},tour:{value:0},axe:V2(.30,-.36),graine:{value:0},fondu:{value:1}};
/* un rectangle du ciel, donné en p */
const VS_CARRE='uniform vec4 cadre;varying vec2 p;void main(){p=mix(cadre.xy,cadre.zw,position.xy*.5+.5);gl_Position=projectionMatrix*viewMatrix*vec4(p.x*9.,-p.y*9.,-9.,1.);}';
/* ---------- le gaz ---------- */
const FS_GAZ=()=>COMMUN+`varying vec2 p;uniform sampler2D cGaz,cRel;uniform vec3 cam3,expo;uniform float fondu;
vec2 uvC(vec2 q){return vec2(q.x+.47,1.-(q.y+.17)/.48177);}
void main(){float w=.7;vec2 q=p;for(int i=0;i<4;i++){q=p*(1.-cam3.z*w)+cam3.xy*w;w=mix(w,.55+.45*texture2D(cRel,uvC(q)).r,.75);}
 vec2 f=fb4(q*9.+vec2(t*.010,-t*.007)).rg-.47;q+=f*.0024;
 vec2 e=uvC(q);vec3 c=texture2D(cGaz,e).rgb;float l=max(c.r,max(c.g,c.b));
 c*=1.+.30*(fb4(q*62.).g-.47)*smoothstep(.04,.4,l);c*=.94+.18*fb4(q*3.+vec2(-t*.016,t*.011)).b*smoothstep(.1,.6,l);
 vec2 b=smoothstep(vec2(-.004),vec2(.03),e)*smoothstep(vec2(1.004),vec2(.97),e);c*=.35+.65*b.x*b.y;
 l=max(c.r,max(c.g,c.b));c*=expo.x*pow(max(l,1e-3),expo.y);c+=c*c*c*expo.z;gl_FragColor=vec4(c*fondu+eclat*vec3(1.,.95,.9)*.9,1.);}`;
/* ---------- les étoiles : la forme est celle que donne le miroir hexagonal du télescope ---------- */
const VS_AST=`attribute vec3 st;attribute vec4 te;uniform vec3 cam3;uniform float pix,ech,t,fondu;varying vec2 q;varying vec3 C;varying float E;varying float R;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float w=te.w;vec2 a=vec2(st.x-.47,st.y*.48177-.17);float f=1.-cam3.z*w;vec2 p=(a-cam3.xy*w)/f;float e=st.z;
 float sc=1.+.10*sin(t*(.6+1.7*h(st.x*91.))+st.y*60.);E=smoothstep(.62,.92,e);R=(2.2+2.6*e+150.*ech*pow(max(e-.46,0.)/.54,2.7))/sqrt(f);q=position.xy;C=te.rgb*sc*fondu*(.10+2.1*pow(e,2.)+2.0*E);
 vec4 v=projectionMatrix*viewMatrix*vec4(p.x*9.,-p.y*9.,-9.,1.);v.xy+=position.xy*R*pix*vec2(9./16.,1.)*v.w;gl_Position=v;}`;
const FS_AST=`precision highp float;varying vec2 q;varying vec3 C;varying float E,R;
void main(){float r=length(q)*R;float s=.82+1.1*E;float I=exp(-r*r/(2.*s*s))*1.25+.10*exp(-r/(2.2+3.*E))*step(4.,R);vec2 a=q*R;vec3 c=C*I;
 if(R>9.){float g=0.;for(int k=0;k<3;k++){float an=1.5708+float(k)*1.0472;vec2 d=vec2(cos(an),sin(an));float l=abs(dot(a,d)),e=abs(dot(a,vec2(-d.y,d.x)));g+=exp(-e*e/(.55+.010*l))*exp(-l/(R*.20))*(.75+.25*cos(l*.9));}
  g+=.45*exp(-a.y*a.y/.5)*exp(-abs(a.x)/(R*.07));float z=exp(-r/(R*.09))*.35;c+=C*(g*.55+z)*mix(vec3(1.),vec3(.75,.88,1.25),smoothstep(0.,R*.6,r));}
 float b=smoothstep(1.,.75,length(q));gl_FragColor=vec4(c*b,1.);}`;
/* des poussières proches, qui passent : c'est elles qui donnent la profondeur */
const VS_POUS=`attribute vec4 gr;uniform vec3 cam3;uniform float pix,t,fondu;varying vec2 q;varying float I;
void main(){float w=1.6+5.5*gr.w*gr.w;vec2 a=vec2(fract(gr.x+cam3.x*-.9*w-t*.0011*w)*1.15-.55,fract(gr.y-cam3.y*1.4*w+t*.0006*w*(gr.z-.4))*.56-.22);q=position.xy;float s=1.2+.55*w;I=(.05+.16*gr.z)*fondu*smoothstep(-.55,-.48,a.x)*smoothstep(.60,.53,a.x);
 vec4 v=projectionMatrix*viewMatrix*vec4(a.x*9.,-a.y*9.,-9.,1.);v.xy+=position.xy*s*pix*vec2(9./16.,1.)*v.w;gl_Position=v;}`;
/* ---------- la planète, ses anneaux et sa lune ---------- */
const FS_SYS=()=>COMMUN+`varying vec2 p;uniform vec2 pl,incl,axe;uniform float zoomP,anneau,vit,graine,fondu;uniform vec3 pa1,pa2,pa3,pa4;uniform sampler2D tG,tV,tL,tA;
vec2 sph(vec3 d,vec3 c,float r){float b=dot(c,d),e=b*b-dot(c,c)+r*r;if(e<0.)return vec2(-1.);e=sqrt(e);return vec2(b-e,b+e);}
vec4 ann(float r){return r<1.2||r>2.38?vec4(0.):texture2D(tA,vec2((r-1.2)/1.18,.5));}
vec3 nuage(vec2 v){vec2 vi=(texture2D(tV,v).rg-.5)*vec2(1.,-2.);float T=t*.055*vit,a=fract(T),b=fract(T+.5);vec3 x=texture2D(tG,v-vi*(a-.5)*.022).rgb,y=texture2D(tG,v-vi*(b-.5)*.022).rgb;return mix(x,y,abs(1.-2.*a));}
void main(){vec3 d=normalize(vec3(p,1.));vec3 sol=normalize(vec3(-.66,-.34,-.46));vec3 ce=normalize(vec3(pl,1.))*10.;float R=.86*zoomP;vec3 ax=normalize(vec3(axe.x+incl.x,-.88,axe.y+incl.y));
 vec2 h=sph(d,ce,R);float ta=dot(ce,ax)/dot(d,ax);vec3 pa=d*ta;float ra=length(pa-ce)/R;vec4 A=ta>0.?ann(ra)*anneau:vec4(0.);bool dev=h.x>0.&&ta<h.x;
 float px=fwidth(p.x)*10.;
 vec3 c=vec3(0.);float al=0.;
 vec3 e1=normalize(cross(ax,vec3(0,0,1))),e2=cross(ax,e1);
 /* les anneaux : grains de glace en orbite, ombre douce de la planète, lumière qui traverse */
 if(A.a>.002){vec3 v=pa-ce;float an=atan(dot(v,e1),dot(v,e2));float so=dot(v,sol);float omb=so<0.?smoothstep(R*.965,R*1.045,length(v-sol*so)):1.;float om=.30/pow(ra,1.5);float k1=fract(t*.02),k2=fract(t*.02+.5);
  float g1=texture2D(nT,vec2(an*1.2732+om*(k1-.5)*18.,ra*3.7)).g,g2=texture2D(nT,vec2(an*1.2732+om*(k2-.5)*18.+.4,ra*9.+.3)).g;float gr=mix(g1,g2,abs(1.-2.*k1))-.48;
  vec3 te=mix(pa1*.55+pa4*.30,pa2*.35+pa3*.68,smoothstep(.02,.85,A.r));float ph=.80+.35*pow(max(dot(normalize(v),normalize(sol-ax*dot(sol,ax))),0.),2.);
  vec3 L=te*(.10+1.02*omb*ph)*(1.+.42*gr*smoothstep(.1,.6,A.a));L+=pa2*.10*(1.-omb)*smoothstep(2.4,1.2,ra);A.a*=1.+.18*gr;A.a=clamp(A.a,0.,1.);A.rgb=L;}
 if(A.a>.002&&!dev){c=A.rgb*A.a;al=A.a;}
 /* le bord : l'air de la planète, éclairé par derrière */
 {float b=dot(ce,d);float dm=length(ce-b*d);vec3 nn=normalize(d*b-ce);float j=dot(nn,sol);float o=(dm-R)/R;if(o>0.){float hz=exp(-o*42.)*.85+exp(-o*11.)*.20;vec3 at=mix(vec3(.45,.65,1.),pa2,.45)*hz*smoothstep(-.42,.65,j);c+=at*(1.-.8*al)*.85;}}
 float bord=h.x>0.?1.:0.;if(h.x<=0.){float b=dot(ce,d);bord=clamp(1.-(length(ce-b*d)-R)/px,0.,1.);if(b<0.)bord=0.;if(bord>0.)h.x=b-.001;}
 if(bord>0.){vec3 pt=d*h.x,n=normalize(pt-ce);float la=dot(n,ax);float lo=atan(dot(n,e1),dot(n,e2));vec2 v=vec2(lo/6.28318+t*.0016+graine,.5+asin(clamp(la,-.9999,.9999))/3.14159);
  vec2 gx=dFdx(v),gy=dFdy(v);
  vec3 q=nuage(v);vec3 qx=nuage(v+vec2(.0016,0.)),qy=nuage(v+vec2(0.,.0024));
  float T=q.r;vec3 co=mix(pa1,pa4,smoothstep(.04,.36,T));co=mix(co,pa2,smoothstep(.30,.62,T));co=mix(co,pa3,smoothstep(.58,.95,T));co*=.80+.42*q.g;
  float tb=smoothstep(.80,.95,q.b);co=mix(co,mix(pa1,pa4,.55)*vec3(1.18,.72,.62)*(.72+.55*q.g),tb*.85);
  co=mix(co,(pa4+pa2)*.42,smoothstep(.72,.98,abs(la))*.7);
  /* léger relief des nuages, visible près de la nuit */
  vec3 ee=normalize(cross(n,ax)),no=cross(ee,n);vec2 pe=vec2(q.r+.7*q.g-qx.r-.7*qx.g,q.r+.7*q.g-qy.r-.7*qy.g);vec3 nb=normalize(n+(ee*pe.x+no*pe.y)*.55*(1.-smoothstep(.75,.97,abs(la))));
  float l0=dot(n,sol),l=dot(nb,sol);float li=smoothstep(-.10,.95,l)*smoothstep(-.12,.10,l0);
  float tr=dot(ce-pt,ax)/dot(sol,ax);if(tr>0.&&anneau>.5){vec4 o=ann(length(pt+sol*tr-ce)/R);li*=1.-.58*o.a;}
  float bo=max(dot(n,-d),0.);vec3 s=co*sqrt(co)*li*(.40+.72*pow(bo,.55))*1.38;
  /* le crépuscule rougit, l'air bleuit le bord éclairé */
  s*=mix(vec3(1.25,.72,.45),vec3(1.),smoothstep(-.05,.35,l0));s+=mix(vec3(.40,.62,1.),pa2,.5)*pow(1.-bo,3.2)*.75*smoothstep(-.12,.55,l0);
  /* la nuit : la lumière des anneaux, quelques éclairs, une aurore */
  float nu=smoothstep(.06,-.14,l0);s+=co*nu*.05*(1.+1.6*anneau*smoothstep(-.2,.6,-la))*(.5+.5*bo);s+=vec3(.16,.26,.55)*nu*pow(1.-bo,3.)*.35;
  {vec2 e=v*vec2(26.,15.);vec2 i=floor(e);float tt=floor(t*1.3);float k=h21(i+tt*.37);if(k>.985){float f=fract(t*1.3);float fl=exp(-f*9.)+.7*exp(-abs(f-.22)*30.);vec2 o=fract(e)-.3-.4*h22(i+tt);s+=nu*vec3(.75,.82,1.)*fl*exp(-dot(o,o)*22.)*1.1*(.3+q.g);}}
  {float co2=abs(la)-(.885+.018*sin(lo*3.+t*.10)+.010*sin(lo*7.-t*.16));float ri=pow(texture2D(nT,vec2(lo*1.1,t*.012)).r+.35,5.);s+=smoothstep(.25,-.2,l0)*vec3(.20,1.,.62)*(exp(-pow(co2*60.,2.))+.4*exp(-abs(co2)*24.)*step(0.,co2))*ri*.55;}
  c=mix(c,s,bord);al=mix(al,1.,bord);}
 if(A.a>.002&&dev){c=c*(1.-A.a)+A.rgb*A.a;al=al*(1.-A.a)+A.a;}
 /* la lune, dans le plan des anneaux */
 {float an2=t*.018+graine*9.;vec3 cl=ce+(e1*sin(an2)+e2*cos(an2))*R*3.05+ax*.10;float rl=.125;vec2 m=sph(d,cl,rl);float b=dot(cl,d);float cou=clamp(.5-(length(cl-b*d)-rl)/px,0.,1.);bool vu=h.x<=0.||b<h.x||bord<=0.;if(cou>0.&&vu){vec3 n=m.x>0.?normalize(d*m.x-cl):normalize(d*b-cl);
   float lo=atan(n.x,-n.z),la=asin(clamp(-n.y,-.9999,.9999));vec3 k=texture2D(tL,vec2(lo/6.28318+.5+.1*sin(t*.01),.5+la/3.14159)).rgb;vec3 ee=normalize(cross(vec3(0,1,0),n)),no=-normalize(cross(n,ee))*1.;if(no.y>0.)no=-no;vec3 nb=normalize(n-(ee*(k.g-.5)*-1.+no*(k.b-.5))*1.55);
   float li=max(dot(nb,sol),0.)*smoothstep(-.02,.12,dot(n,sol));vec3 s=vec3(1.,.97,.93)*k.r*k.r*li*3.0+pa2*.012;c=mix(c,s,cou);al=mix(al,1.,cou);}}
 gl_FragColor=vec4(c*fondu,al);}`;
/* ---------- la Terre ---------- */
const FS_TERRE=()=>COMMUN+`varying vec2 p;uniform sampler2D tT;uniform vec3 cam3;uniform vec2 deriv;uniform float tour,fondu;
void main(){vec3 d=normalize(vec3(p+cam3.xy*.15,1.));vec3 ce=normalize(vec3(.06,1.43,1.))*9.;float R=6.1;vec3 sol=normalize(vec3(-.50,-.80,.10));
 float b=dot(ce,d),dm=length(ce-b*d),o=(dm-R);vec3 nn=normalize(d*b-ce);float px=fwidth(p.y)*7.;float jo=smoothstep(-.12,.55,dot(nn,sol));
 float e=b*b-dot(ce,ce)+R*R;vec3 c=vec3(0.);float al=0.;
 /* l'air : une ligne fine et vive, puis un voile bleu qui s'éteint */
 if(o>0.){float x=o/R;c=vec3(.24,.55,1.)*(.95*exp(-x*230.)+.30*exp(-x*70.)+.07*exp(-x*17.))*jo+vec3(.8,.92,1.)*.45*exp(-x*600.)*jo;al=clamp(1.1*exp(-x*230.),0.,1.);}
 float cou=clamp(1.-o/px,0.,1.);
 if(cou>0.){float h=b-sqrt(max(e,0.));vec3 n=normalize(d*h-ce);
  /* le morceau photographié est posé sous l'horizon et défile vers nous */
  vec3 c0=normalize(-ce);vec3 ex=normalize(cross(vec3(0,1,0),c0));vec3 ho=normalize(cross(ex,c0));if(ho.y>0.)ho=-ho;float ph=.555-tour*.0024;vec3 m=c0*cos(ph)+ho*sin(ph),ey=ho*cos(ph)-c0*sin(ph);if(ex.x<0.)ex=-ex;
  float ct=dot(n,m),th=acos(clamp(ct,-1.,1.));vec2 a=vec2(dot(n,ex),dot(n,ey));a*=th/max(length(a),1e-5)*57.29578;a+=vec2(2.+tour*.02,1.);vec2 v=vec2((a.x+36.)/72.,(a.y+24.)/54.);vec3 k=texture2D(tT,v).rgb;k*=k;
  float l0=dot(n,sol);float li=smoothstep(-.06,.85,l0);float bo=max(dot(n,-d),0.);
  float nua=smoothstep(.10,.45,min(k.r,min(k.g,k.b)));float mer=smoothstep(.02,.0,k.r-k.b*.9)*(1.-nua);
  vec3 s=k*li*1.9;s=s/(1.+.32*max(s.r,max(s.g,s.b)));vec3 hh=normalize(sol-d);float br=pow(max(dot(n,hh),0.),42.);s+=mer*br*vec3(1.,.86,.62)*1.25*li;
  s*=mix(vec3(1.5,.75,.42),vec3(1.),smoothstep(-.04,.34,l0));
  float air=pow(1.-bo,2.4);s=mix(s,vec3(.22,.48,1.)*(.12+.74*li),clamp(air*1.02,0.,.93)*smoothstep(-.12,.4,l0));s+=vec3(.50,.78,1.)*pow(1.-bo,16.)*.38*jo;
  c=mix(c,s,cou);al=mix(al,1.,cou);}
 gl_FragColor=vec4(c*fondu,al);}`;
/* les anneaux, d'après ceux de Saturne : C pâle, B dense, la division de Cassini, A avec ses deux fentes, F tout mince. r : teinte, a : épaisseur */
function anneaux(){const n=2048,b=new Uint8Array(n*4),s=K.ss,br=(x,f,g)=>{const y=x*f,i=Math.floor(y),k=y-i,t=k*k*(3-2*k);return K.hz(i+g*131)*(1-t)+K.hz(i+1+g*131)*t};
 for(let i=0;i<n;i++){const r=1.2+1.18*(i+.5)/n,f=.5*br(r,62,1)+.3*br(r,160,2)+.2*br(r,420,3),z=(a,c,e=.004)=>s(a-e,a+e,r)*(1-s(c-e,c+e,r));let a=0,t=.5;
  a+=z(1.235,1.525,.012)*(.10+.16*f+.20*Math.pow(br(r,48,5),6));a+=z(1.525,1.95)*(.50+.60*f)*(1-.55*s(.55,.8,br(r,34,6)));a+=z(1.95,2.03)*(.07+.12*f);a+=z(2.03,2.27)*(.50+.26*f)*(1-.93*z(2.2115,2.2165,.0012))*(1-.9*z(2.263,2.2655,.0008));a+=z(2.322,2.332,.003)*.35;
  t=z(1.525,1.95,.03)*(.30+.85*Math.pow(br(r,30,8)*.55+f*.45,1.5))+z(1.235,1.525,.02)*(.12+.25*f)+z(2.03,2.4,.02)*(.38+.35*f)+z(1.95,2.03,.01)*.25;b[i*4]=b[i*4+1]=b[i*4+2]=255*K.cl(t);b[i*4+3]=255*K.cl(a)}
 const T=new THREE.DataTexture(b,n,1,THREE.RGBAFormat);T.minFilter=THREE.LinearMipmapLinearFilter;T.magFilter=THREE.LinearFilter;T.generateMipmaps=true;T.anisotropy=8;T.needsUpdate=true;return T}
/* le Wi-Fi peut hoqueter : trois essais */
const prend=(f,n=0)=>fetch(new URL('img/'+f,document.baseURI)).then(r=>{if(!r.ok)throw Error(f);return r}).catch(e=>{if(n>1)throw e;return new Promise(s=>setTimeout(s,1500*(n+1))).then(()=>prend(f,n+1))});
const image=(f,o={})=>prend(f).then(r=>r.blob()).then(b=>createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})).then(b=>{const t=new THREE.Texture(b);t.flipY=false;t.format=THREE.RGBAFormat;t.wrapS=o.tour?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.minFilter=o.lisse?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;t.generateMipmaps=!o.lisse;t.anisotropy=o.lisse?1:4;t.needsUpdate=true;t.onUpdate=()=>{b.close?.();t.onUpdate=null};K.R.initTexture(t);return t});
/* les étoiles vives : six octets de place et d'éclat, trois de couleur */
function etoiles(b){const v=new DataView(b),n=b.byteLength/9|0,s=new Float32Array(n*3),t=new Float32Array(n*4);for(let i=0;i<n;i++){const o=i*9;for(let k=0;k<3;k++){s[i*3+k]=v.getUint16(o+k*2,true)/65535;t[i*4+k]=v.getUint8(o+6+k)/255}const h=K.hz(i*3.7+1.3);t[i*4+3]=s[i*3+2]>.75?.55+.5*h:.35+1.35*h*h}return[s,t,n]}
const CARRE=()=>{const q=new THREE.InstancedBufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));q.setIndex([0,1,2,0,2,3]);return q};
const CIELS=[];
/* un ciel : son image, son relief, ses étoiles */
function charge(k){if(prets[k])return Promise.resolve(true);if(enCours[k])return enCours[k];const n=NOMS[k];return enCours[k]=Promise.all([image('ciel_'+n+'.webp'),image('ciel_'+n+'_r.webp',{lisse:true}),prend('ciel_'+n+'.bin').then(r=>r.arrayBuffer())]).then(([a,b,c])=>{const[s,t,nb]=etoiles(c),q=CARRE();q.setAttribute('st',new THREE.InstancedBufferAttribute(s,3));q.setAttribute('te',new THREE.InstancedBufferAttribute(t,4));q.instanceCount=nb;CIELS[k]={a,b,q};prets[k]=true;return true}).finally(()=>delete enCours[k])}
const commun=()=>Promise.all([image('geante.webp',{tour:true}),image('geante_v.png',{lisse:true,tour:true}),image('lune.webp',{tour:true}),image('terre.webp')]).then(([a,b,c,d])=>{u.tG.value=a;u.tV.value=b;u.tL.value=c;u.tT.value=d});
function init(k){K=k;U=K.U;g=new THREE.Group();K.X.add(g);u.tA.value=anneaux();
 const M=(vs,fs,o,uu={})=>new THREE.ShaderMaterial(Object.assign({vertexShader:vs,fragmentShader:fs,uniforms:Object.assign({},U,u,uu),side:THREE.DoubleSide,depthTest:false,depthWrite:false},K.PAREIL,o,{transparent:false})),A=(q,m,o)=>{const x=new THREE.Mesh(q,m);x.renderOrder=o;x.frustumCulled=false;g.add(x);return x},SUR={transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
 neb=A(K.PLEIN,M(VS_CARRE,FS_GAZ(),{},{cadre:{value:new THREE.Vector4(-.5,-.24,.62,.44)}}),2);
 ast=A(CARRE(),M(VS_AST,FS_AST,K.ADD),2.1);const q=CARRE(),n=170,s=new Float32Array(n*4);for(let i=0;i<n*4;i++)s[i]=K.hz(i*1.91+7.);q.setAttribute('gr',new THREE.InstancedBufferAttribute(s,4));q.instanceCount=n;pous=A(q,M(VS_POUS,'precision highp float;varying vec2 q;varying float I;void main(){float r=length(q);gl_FragColor=vec4(vec3(.8,.9,1.)*I*smoothstep(1.,.2,r),1.);}',K.ADD),2.3);
 sys=A(K.PLEIN,M(VS_CARRE,FS_SYS(),SUR,{cadre:{value:new THREE.Vector4()}}),2.2);terre=A(K.PLEIN,M(VS_CARRE,FS_TERRE(),SUR,{cadre:{value:new THREE.Vector4(-.5,.03,.62,.46)}}),2.25)}
/* e : l'état (vie.js) ; vu : quelque chose est ouvert */
function anime(e,vu){const ok=vu&&!e.dim&&prets.some(Boolean)&&!!u.tT.value;g.visible=ok;if(!ok)return ok;const p=e.palette||{};let k=p.ciel_||0;if(!prets[k])k=ici>=0?ici:prets.findIndex(Boolean);
 if(k!==ici){ici=k;const c=CIELS[k];u.expo.value.set(...EXPO[k]);u.cGaz.value=c.a;u.cRel.value=c.b;ast.geometry=c.q}
 const T=e.t,s=Math.sin,z=.5-.5*Math.cos(T*.0165),o=e.oeil||[0,0],i=e.incl||[0,0];u.cam3.value.set(.045*s(T*.0121)+.055*(e.penche?.[0]||0),.022*s(T*.0173+1)+.030*(e.penche?.[1]||0),.02+.25*z);
 u.pix.value=2/K.H();u.ech.value=Math.min(1.2,K.H()/1080);u.tour.value=((T*.55)%60);u.graine.value=p.graine||0;u.vit.value=1;u.axe.value.set(...(p.axe||[.30,-.36]));u.fondu.value=1;
 const c=sys.material.uniforms.cadre.value,r=.086*(e.zoomP||1)*Math.max(3.35,1),x=e.pl[0],y=e.pl[1];c.set(Math.max(-.5,x-r-.02),Math.max(-.24,y-r-.02),Math.min(.62,x+r+.02),Math.min(.46,y+r+.02));sys.visible=c.x<c.z&&!e.sansPlanete;
 terre.visible=!!e.trous;pous.visible=!K.leger;return ok}
return{init,anime,charge,commun,NOMS,get pret(){return !!u.tT.value&&prets.some(Boolean)},get prets(){return NOMS.map((_,i)=>!!prets[i])},get ici(){return ici},u}})();
