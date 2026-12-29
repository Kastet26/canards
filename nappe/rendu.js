/* La nappe vivante : le dessin (WebGL 2). Quatre passes à chaque image :
     1. sous l'eau  : le lit de galets, puis les ombres et les poissons (le canal alpha dit ce qui nage au-dessus du fond)
     2. la surface  : l'eau (courant, réfraction, caustiques, écume, reflets) et la berge, puis tout ce qui flotte, pousse ou vole
     3. les lampes  : une petite carte de lumière (lanternes, lucioles), utile le soir et la nuit
     4. l'image     : lumière du moment, couverts éclairés, coupe au bord de la table
   Une vaguelette (pluie, saut de poisson, miette) est un rond dans une petite simulation d'ondes, refaite 60 fois par seconde.
   RENDU.debut() … RENDU.quad(liste, lutin, x, y, {…}) … RENDU.fin(monde). Positions en cm, sur la table ; la matrice de calage (TABLE.matrice) fait le reste. */
'use strict';
const RENDU=(()=>{
let gl,cv,ok=false,W=0,H=0,q=1,prog={},tex={},fbo={},vao,vbo,M=[1,0,0,0,1,0,0,0,1],Mi=M,ter=null,ond=0,decor=null,decorSous=null;
const DE=typeof DECOR==='undefined'?null:DECOR; /* un autre décor que la rivière (voir ambiances.js, train/sol.js et craque/sol.js). DE.u() ajoute des réglages à la passe « sol » ; DE.dessous : L.sous est peint à part et lu par cette passe (sampler « sous »), et L.trous tombe dans les ouvertures */
const LM=[220,150]; // l'étendue des petites cartes (ondes, lumières), en cm
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`,
VQ=`#version 300 es
in vec2 p;in vec2 uv;in vec4 c;in float b;uniform mat3 M;out vec2 u;out vec4 k;out float lod;
void main(){vec3 q=M*vec3(p,1.);gl_Position=vec4(q.x*2.-q.z,q.z-q.y*2.,0.,q.z);u=uv;k=c;lod=b;}`,
FQ=`#version 300 es
precision highp float;in vec2 u;in vec4 k;in float lod;uniform sampler2D T;out vec4 o;void main(){o=texture(T,u,lod)*k;}`,
TETE=`#version 300 es
precision highp float;precision highp sampler2D;out vec4 o;uniform vec2 R;uniform mat3 Mi;uniform float t;uniform vec3 F;
vec2 ici(){vec2 f=gl_FragCoord.xy/R;f.y=1.-f.y;vec3 q=Mi*vec3(f,1.);return q.xy/q.z;}
float bord(vec2 p){vec2 a=abs(p)-vec2(F.x,F.y)*.5+F.z;return length(max(a,0.))+min(max(a.x,a.y),0.)-F.z;}
`,
FFOND=TETE+`uniform sampler2D fond;void main(){vec2 p=ici();o=vec4(texture(fond,p/vec2(200.,130.)+.5).rgb,0.);}`,
FEAU=TETE+`uniform sampler2D sous,mousse,eau,ref,terr,obst,onde;uniform mat3 M;uniform vec4 G;uniform vec2 LM;uniform vec4 V;/* V : vent, soleil, feuillage, pluie */
vec2 N(vec2 p){return texture(eau,p).rg*2.-1.;}
void main(){vec2 p=ici();float bt=bord(p);if(bt>2.5){o=vec4(0.);return;}
  vec2 g=(p-G.xy)/G.zw;vec4 T=texture(terr,g);float d=T.r,ob=texture(obst,g).r;vec2 v=T.gb;float sp=length(v);
  const vec2 S=vec2(-.707,-.707);
  vec3 col=vec3(0.);
  if(d>-2.6){
    float P=2.4,ph=t/P,a=fract(ph),b=fract(ph+.5),w=abs(2.*a-1.);vec2 ja=floor(ph)*vec2(.37,.71),jb=floor(ph+.5)*vec2(.63,.29);
    vec2 pa=p-v*(a-.5)*P,pb=p-v*(b-.5)*P;
    vec2 n1=mix(N(pa/26.+ja),N(pb/26.+jb),w),n2=mix(N(pa/8.3+jb),N(pb/8.3+ja),w),n3=N(p/33.+t*vec2(.011,.007))+N(p.yx/27.-t*vec2(.008,.012));
    float vif=.30+.85*smoothstep(1.,13.,sp);vec2 n=(n1*.62+n2*.50)*vif+n3*(.17+V.x*.2),nr=n1*.55*vif+n3*.16;
    vec2 lu=p/LM+.5,e=vec2(1.2)/LM;float hx=texture(onde,lu+vec2(e.x,0.)).r-texture(onde,lu-vec2(e.x,0.)).r,hy=texture(onde,lu+vec2(0.,e.y)).r-texture(onde,lu-vec2(0.,e.y)).r,hc=texture(onde,lu).r;
    vec2 on=vec2(hx,hy)*2.6;n+=on;nr+=on*.7;
    float dep=smoothstep(-.4,13.,min(d,ob+2.));
    vec2 p2=p+nr*(.20+.75*dep);vec3 z=M*vec3(p2,1.);vec2 u2=z.xy/z.z;u2.y=1.-u2.y;vec4 f=texture(sous,u2);
    float cw=t*.021;float c1=texture(ref,p2/27.+vec2(cw,-cw*.6)+n*.02).r,c2=texture(ref,vec2(p2.y,-p2.x)/22.+vec2(-cw*.8,cw)+n*.02).r;
    float cau=min(c1,c2);cau=cau*cau*5.+.16*(c1+c2);
    float lum=mix(1.,.82+cau*mix(1.,.62,dep),V.y*smoothstep(.0,.35,dep));
    vec3 lit=f.rgb*mix(lum,1.+(lum-1.)*.45,f.a);float ab=dep*(1.-.80*f.a),gr=dot(lit,vec3(.3,.6,.1));
    lit=mix(lit,vec3(gr)*vec3(1.02,1.,.92),.34*ab);col=mix(lit*exp(-ab*vec3(1.10,.27,.30)),vec3(.045,.345,.355)*(.60+.44*V.y),.46*ab);
    float h=dot(n,S);
    col=mix(col,vec3(.70,.87,.95)*(.35+.65*V.y),.035+.17*smoothstep(.05,.85,h));
    float ec=smoothstep(.62,.98,h+.22*(texture(ref,p/6.+n*.1).r-.3));col+=vec3(1.,.97,.88)*ec*(.25+.75*V.y)*.6;
    col+=vec3(.9,1.,1.)*smoothstep(.10,.5,abs(dot(on,S)))*.22;
    float fp=mix(texture(ref,pa/17.+ja).g,texture(ref,pb/17.+jb).g,w),fq=mix(texture(ref,pa/7.+jb).g,texture(ref,pb/7.+ja).g,w),em=clamp(T.a*1.05+smoothstep(-3.,0.,bt)*.55*smoothstep(3.,9.,sp),0.,1.);
    float mo=smoothstep(1.02-em*.92,1.22-em*.72,fp*.62+fq*.46)*step(.02,em);col=mix(col,vec3(.96,.99,1.)*(.45+.55*V.y),mo*.86);
    float br=texture(ref,p/19.).b,la=smoothstep(.55,0.,abs(d-.45-.35*sin(t*1.1+br*14.)))*(.4+.6*br);col=mix(col,vec3(.93,.98,1.)*(.5+.5*V.y),la*.30);
    float ds=texture(terr,(p+S*1.6-G.xy)/G.zw).r;col*=1.-.42*smoothstep(.7,-.5,ds)*V.y-.12*smoothstep(1.6,0.,d);
  }
  vec3 m=texture(mousse,p/vec2(200.,130.)+.5).rgb;float lm=dot(m,vec3(.3,.6,.1));
  float ma=smoothstep(-.28,.28,-d+(lm-.34)*2.6-.25);
  if(ma>0.){vec2 e=vec2(.9,0.);float gx=texture(terr,(p+e.xy-G.xy)/G.zw).r-texture(terr,(p-e.xy-G.xy)/G.zw).r,gy=texture(terr,(p+e.yx-G.xy)/G.zw).r-texture(terr,(p-e.yx-G.xy)/G.zw).r;
    float re=exp(min(d,0.)/1.9);m*=mix(1.12,.80,smoothstep(-1.5,.2,d));m*=1.+.26*dot(vec2(gx,gy),S)*re*V.y;col=mix(col,m,ma);}
  float fe=texture(ref,p/86.+vec2(t*.0035,t*.002)).b*.6+texture(ref,p.yx/41.-vec2(t*.004,0.)).b*.4;col*=mix(1.,.80+.42*smoothstep(.40,.60,fe),V.z);
  o=vec4(col,1.);}`,
FONDE=`#version 300 es
precision highp float;out vec4 o;uniform sampler2D onde,terr;uniform vec2 R,LM;uniform vec4 G;void main(){vec2 u=gl_FragCoord.xy/R,e=1./R;vec2 a=texture(onde,u).rg;
  float l=texture(onde,u+vec2(e.x,0.)).r+texture(onde,u-vec2(e.x,0.)).r+texture(onde,u+vec2(0.,e.y)).r+texture(onde,u-vec2(0.,e.y)).r-4.*a.r,h=(2.*a.r-a.g+l*.24)*.9925;
  vec2 p=(u-.5)*LM;float d=texture(terr,(p-G.xy)/G.zw).r;h*=smoothstep(-1.2,.6,d)*.35+.65;o=vec4(clamp(h,-1.5,1.5),a.r,0.,1.);}`,
FFIN=TETE+`uniform sampler2D scene,lampes;uniform vec2 LM;uniform vec3 amb;uniform vec4 reg;/* reg : clarté, contraste, voile de couleur, fondu */
void main(){vec2 p=ici();float b=bord(p);vec2 u=gl_FragCoord.xy/R;vec3 c=texture(scene,u).rgb,l=texture(lampes,p/LM+.5).rgb;
  c=c*(amb+l)+l*l*.05;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,reg.z);c=pow(max(c*reg.x,0.),vec3(reg.y));c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-1.)*.8);
  float px=max(fwidth(b),.02);o=vec4(c*smoothstep(px,-px,b)*reg.w,1.);}`;
function compile(vs,fs,nom){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(nom+' : '+gl.getShaderInfoLog(h));gl.attachShader(p,h)}
  ['a','uv','c','b'].forEach((n,i)=>{});gl.bindAttribLocation(p,0,vs===VS?'a':'p');gl.bindAttribLocation(p,1,'uv');gl.bindAttribLocation(p,2,'c');gl.bindAttribLocation(p,3,'b');
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(nom+' : '+gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const x=gl.getActiveUniform(p,i).name;u[x]=gl.getUniformLocation(p,x)}return prog[nom]={p,u}}
function image(src){return new Promise((oui,non)=>{const i=new Image();i.onload=()=>oui(i);i.onerror=()=>non(new Error('image '+src));i.src=src})}
function texture(img,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.alpha);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const w=o.repete?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);return t}
function cible(w,h,inte=gl.RGBA8,fmt=gl.RGBA,typ=gl.UNSIGNED_BYTE){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,inte,w,h,0,fmt,typ,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);const bon=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return{t,f,w,h,bon}}
const jette=c=>{if(c){gl.deleteTexture(c.t);gl.deleteFramebuffer(c.f)}};
function taille(){const w=Math.max(2,Math.round(innerWidth*Math.min(devicePixelRatio||1,1.5))),h=Math.max(2,Math.round(innerHeight*Math.min(devicePixelRatio||1,1.5)));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const a=Math.max(2,Math.round(w*q)),b=Math.max(2,Math.round(h*q));if(a!==W||b!==H){W=a;H=b;jette(fbo.sous);jette(fbo.scene);fbo.sous=cible(W,H);fbo.scene=cible(W,H)}}
let plein,tampons;
async function init(canvas,dossier=DE?DE.dossier:'img/'){cv=canvas;gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:/[?&]essai/.test(location.search)});if(!gl)throw new Error('webgl2');
  const flot=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
  if(DE)compile(VS,TETE+DE.sol,'sol');else{compile(VS,FFOND,'fond');compile(VS,FEAU,'eau');compile(VS,FONDE,'onde')}compile(VS,FFIN,'fin');compile(VQ,FQ,'quad');
  plein=gl.createVertexArray();gl.bindVertexArray(plein);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const nap=()=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);[[0,2,0],[1,2,8],[2,4,16],[3,1,32]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,o)});gl.bindVertexArray(null);return{v,b,n:0}};
  tampons={vif:nap(),decor:nap(),decorSous:nap()};
  if(DE){const I=await Promise.all([...DE.images,'lutins.webp'].map(f=>image(dossier+f)));tex.lutins=texture(I.pop(),{alpha:1});I.forEach((i,k)=>{tex['i'+k]=texture(i,{repete:1})})}
  else{const[fo,mo,ea,re,at]=await Promise.all(['fond.webp','mousse.webp','eau.png','reflets.png','lutins.webp'].map(f=>image(dossier+f)));tex.fond=texture(fo);tex.mousse=texture(mo);tex.eau=texture(ea,{repete:1});tex.ref=texture(re,{repete:1});tex.lutins=texture(at,{alpha:1})}
  tex.terr=gl.createTexture();tex.obst=gl.createTexture();fbo.o=[0,1].map(()=>flot?cible(420,286,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT):cible(4,4));ond=0;fbo.sansOnde=!flot||!fbo.o[0].bon;fbo.lampes=cible(220,150,...(flot&&fbo.o[0].bon?[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT]:[]));
  taille();addEventListener('resize',()=>{taille();RENDU.surTaille&&RENDU.surTaille()});ok=true;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false;setTimeout(()=>{if(cv.isConnected)location.reload()},1500)})}
function terrain(g){ter=g;const A=new Float32Array(g.nx*g.ny*4),B=new Float32Array(g.nx*g.ny),[C0,C1,C2,C3]=g.grille||[g.rive,g.vx,g.vy,g.ecume];for(let k=0;k<g.nx*g.ny;k++){A[4*k]=C0[k];A[4*k+1]=C1[k];A[4*k+2]=C2[k];A[4*k+3]=C3[k];B[k]=g.obst?g.obst[k]:0}
  const met=(t,i,f,d)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,i,g.nx,g.ny,0,f,gl.FLOAT,d);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)};
  met(tex.terr,gl.RGBA16F,gl.RGBA,A);met(tex.obst,gl.R16F,gl.RED,B)}
/* ----- les lutins : tout part dans une liste de triangles, dans l'ordre où on les pose ----- */
class Liste{constructor(n=60000){this.d=new Float32Array(n*9);this.n=0}
  vide(){this.n=0;return this}
  s(x,y,u,v,r,g,b,a,l){const d=this.d;let k=this.n*9;if(k+9>d.length)return;d[k]=x;d[k+1]=y;d[k+2]=u;d[k+3]=v;d[k+4]=r;d[k+5]=g;d[k+6]=b;d[k+7]=a;d[k+8]=l;this.n++}}
/* o : r rotation, e échelle, ex/ey étirements, a opacité, c couleur [r,v,b], add 1 = lumière ajoutée, flou, ax/ay point d'ancrage (fraction) */
function quad(L,nom,x,y,o={}){const S=LUTINS[nom];if(!S)return;const e=o.e??1,w=S.w*e*(o.ex??1),h=S.h*e*(o.ey??1),r=o.r||0,c=Math.cos(r),s=Math.sin(r),a=o.a??1,C=o.c||[1,1,1],A=o.add?0:a,l=o.flou||0,ax=o.ax??.5,ay=o.ay??.5;
  const x0=-w*ax,x1=w*(1-ax),y0=-h*ay,y1=h*(1-ay),P=(u,v)=>[x+u*c-v*s,y+u*s+v*c],p=[P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)],U=[[S.u0,S.v0],[S.u1,S.v0],[S.u1,S.v1],[S.u0,S.v1]];
  for(const i of[0,1,2,0,2,3])L.s(p[i][0],p[i][1],U[i][0],U[i][1],C[0]*a,C[1]*a,C[2]*a,A,l)}
/* un ruban : l'image pliée le long d'une ligne de points [x,y,demi-largeur] de la tête à la queue (les poissons) */
function ruban(L,nom,P,o={}){const S=LUTINS[nom];if(!S)return;const n=P.length-1,a=o.a??1,C=o.c||[1,1,1],A=a,l=o.flou||0,dx=o.dx||0,dy=o.dy||0,D=[];
  for(let i=0;i<=n;i++){const q=P[Math.max(0,i-1)],r=P[Math.min(n,i+1)],ux=q[0]-r[0],uy=q[1]-r[1],m=Math.hypot(ux,uy)||1,w=P[i][2]*(o.k||1);D.push([P[i][0]+dx-uy/m*-w,P[i][1]+dy+ux/m*-w,P[i][0]+dx+uy/m*-w,P[i][1]+dy-ux/m*-w])}
  for(let i=0;i<n;i++){const u0=S.u1+(S.u0-S.u1)*i/n,u1=S.u1+(S.u0-S.u1)*(i+1)/n,g=D[i],h=D[i+1],z=[C[0]*a,C[1]*a,C[2]*a,A,l];
    L.s(g[0],g[1],u0,S.v0,...z);L.s(g[2],g[3],u0,S.v1,...z);L.s(h[2],h[3],u1,S.v1,...z);L.s(g[0],g[1],u0,S.v0,...z);L.s(h[2],h[3],u1,S.v1,...z);L.s(h[0],h[1],u1,S.v0,...z)}}
const L={sous:new Liste(30000),sur:new Liste(60000),lampes:new Liste(6000),ondes:new Liste(6000),fin:new Liste(12000),mots:new Liste(120),trous:new Liste(DE&&DE.dessous?40000:1)};
/* quatre petites banderoles de papier où l'on écrit : ecrit(texte) rend leur numéro, mot(numéro, x, y, largeur en cm, angle, opacité) les pose */
const MW=1024,MH=256;let papier=null,rangM=0;
function ecrit(t){if(!papier){papier=document.createElement('canvas');papier.width=MW;papier.height=MH*4}const X=papier.getContext('2d'),k=rangM++%4,y=k*MH;X.clearRect(0,y,MW,MH);X.save();X.translate(0,y);X.beginPath();const b=22;X.moveTo(b,b+8);for(let i=0;i<=30;i++)X.lineTo(b+(MW-2*b)*i/30,b+6*Math.sin(i*1.7)*.6+4);for(let i=0;i<=8;i++)X.lineTo(MW-b-(i%2?16:0),b+(MH-2*b)*i/8);for(let i=30;i>=0;i--)X.lineTo(b+(MW-2*b)*i/30,MH-b+5*Math.sin(i*2.1)*.6);for(let i=8;i>=0;i--)X.lineTo(b+(i%2?16:0),b+(MH-2*b)*i/8);X.closePath();
  const g=X.createLinearGradient(0,0,0,MH);g.addColorStop(0,'#fffaf0');g.addColorStop(1,'#f1e4c8');X.shadowColor='rgba(0,0,0,.55)';X.shadowBlur=14;X.shadowOffsetY=6;X.fillStyle=g;X.fill();X.shadowColor='transparent';X.fillStyle='#2b2118';X.textAlign='center';X.textBaseline='middle';
  let px=74,L;const coupe=()=>{X.font='italic 600 '+px+'px Lora,Georgia,serif';L=[''];for(const m of t.split(' ')){const u=(L[L.length-1]+' '+m).trim();X.measureText(u).width>MW-130&&L[L.length-1]?L.push(m):L[L.length-1]=u}return L.length<=2};while(!coupe()&&px>40)px-=3;L.forEach((l,i)=>X.fillText(l,MW/2,MH/2+(i-(L.length-1)/2)*px*1.12));X.restore();
  gl.bindTexture(gl.TEXTURE_2D,tex.mots||(tex.mots=gl.createTexture()));gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,papier);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return k}
function mot(k,x,y,w,r,a){const h=w*MH/MW,c=Math.cos(r),s=Math.sin(r),P=(u,v)=>[x+(u*w)*c-(v*h)*s,y+(u*w)*s+(v*h)*c],p=[P(-.5,-.5),P(.5,-.5),P(.5,.5),P(-.5,.5)],U=[[0,k/4],[1,k/4],[1,(k+1)/4],[0,(k+1)/4]];for(const i of[0,1,2,0,2,3])L.mots.s(p[i][0],p[i][1],U[i][0],U[i][1],a,a,a,a,0)}
function envoie(T,L){gl.bindBuffer(gl.ARRAY_BUFFER,T.b);gl.bufferData(gl.ARRAY_BUFFER,L.d.subarray(0,L.n*9),T===tampons.vif?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);T.n=L.n}
const m3=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]; // par lignes -> par colonnes
const LMM=()=>[1/LM[0],0,.5,0,1/LM[1],.5,0,0,1];
/* trou : ne dessine que là où le sol est ouvert (canal alpha laissé par la passe « sol »), pour des images pleines */
function lutins(T,mat,add,retourne,img,trou){if(!T.n)return;const p=prog.quad;gl.useProgram(p.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,img||tex.lutins);gl.uniform1i(p.u.T,0);const m=mat.slice();if(retourne)for(let k=0;k<3;k++)m[3+k]=m[6+k]-m[3+k];gl.uniformMatrix3fv(p.u.M,false,m3(m));gl.bindVertexArray(T.v);gl.enable(gl.BLEND);trou?gl.blendFuncSeparate(gl.DST_ALPHA,gl.ONE_MINUS_DST_ALPHA,gl.ZERO,gl.ONE):add?gl.blendFunc(gl.ONE,gl.ONE):gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,T.n);gl.disable(gl.BLEND)}
function lie(p,o){let i=0;for(const k in o){const l=p.u[k];if(l==null)continue;const v=o[k];if(v&&v.tex){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,v.tex);gl.uniform1i(l,i++)}else if(typeof v==='number')gl.uniform1f(l,v);else if(v.length===9)gl.uniformMatrix3fv(l,false,m3(v));else gl['uniform'+v.length+'fv'](l,v)}}
function passe(nom,c,o){const p=prog[nom];gl.bindFramebuffer(gl.FRAMEBUFFER,c?c.f:null);gl.viewport(0,0,c?c.w:cv.width,c?c.h:cv.height);gl.useProgram(p.p);lie(p,{R:c?[c.w,c.h]:[cv.width,cv.height],...o});gl.bindVertexArray(plein);gl.drawArrays(gl.TRIANGLES,0,3)}
let reste=0;
/* amb couleur de la lumière ambiante ; sol 0..1 force du soleil ; reg [clarté, contraste, couleur, fondu] */
function fin(t,dt,o){if(!ok||!ter)return;taille();const F=[TABLE.F.long,TABLE.F.large,TABLE.F.coin],G=[ter.x0-ter.pas/2,ter.y0-ter.pas/2,ter.larg,ter.haut],b={Mi,M,t,F,G,LM};
  gl.disable(gl.BLEND);
  if(DE){const im={};DE.images.forEach((f,k)=>{im['im'+'abcdefgh'[k]]={tex:tex['i'+k]}});
    if(DE.dessous){gl.bindFramebuffer(gl.FRAMEBUFFER,fbo.sous.f);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);envoie(tampons.vif,L.sous);lutins(tampons.vif,M);im.sous={tex:fbo.sous.t}}
    passe('sol',fbo.scene,{...b,V:[o.vent||0,o.sol,o.feuillage||0,o.pluie||0],...im,terr:{tex:tex.terr},...(DE.u?DE.u():{})});
    if(DE.dessous){if(L.trous.n){envoie(tampons.vif,L.trous);lutins(tampons.vif,M,false,false,tex.i0,true)}}else{lutins(tampons.decorSous,M);envoie(tampons.vif,L.sous);lutins(tampons.vif,M)}}else{
  if(!fbo.sansOnde){reste=Math.min(reste+dt*60,4);while(reste>=1){reste--;const A=fbo.o[ond],B=fbo.o[1-ond];if(L.ondes.n){envoie(tampons.vif,L.ondes);gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,A.w,A.h);lutins(tampons.vif,LMM(),true,true);L.ondes.vide()}passe('onde',B,{onde:{tex:A.t},terr:{tex:tex.terr},...b,R:[B.w,B.h]});ond=1-ond}}
  passe('fond',fbo.sous,{...b,fond:{tex:tex.fond}});lutins(tampons.decorSous,M);envoie(tampons.vif,L.sous);lutins(tampons.vif,M);
  passe('eau',fbo.scene,{...b,V:[o.vent||0,o.sol,o.feuillage??.8,o.pluie||0],sous:{tex:fbo.sous.t},mousse:{tex:tex.mousse},eau:{tex:tex.eau},ref:{tex:tex.ref},terr:{tex:tex.terr},obst:{tex:tex.obst},onde:{tex:fbo.o[ond].t}})}
  lutins(tampons.decor,M);envoie(tampons.vif,L.sur);lutins(tampons.vif,M);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo.lampes.f);gl.viewport(0,0,fbo.lampes.w,fbo.lampes.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);envoie(tampons.vif,L.lampes);lutins(tampons.vif,LMM(),true,true);
  passe('fin',null,{...b,scene:{tex:fbo.scene.t},lampes:{tex:fbo.lampes.t},amb:o.amb,reg:o.reg});envoie(tampons.vif,L.fin);lutins(tampons.vif,M);if(L.mots.n){envoie(tampons.vif,L.mots);lutins(tampons.vif,M,false,false,tex.mots)}}
return{init,terrain,quad,ruban,fin,L,Liste,ecrit,mot,
  debut(){L.sous.vide();L.sur.vide();L.lampes.vide();L.fin.vide();L.mots.vide();L.trous.vide()},
  decor(sous,sur){envoie(tampons.decorSous,sous);envoie(tampons.decor,sur)},
  onde(x,y,r,f){if(!DE&&L.ondes.n<5900)quad(L.ondes,'halo',x,y,{e:r/5,c:[f,0,0],a:1,add:1})},
  cale(m){M=m;Mi=TABLE.inverse(m)},get finesse(){return q},set finesse(v){q=Math.max(.45,Math.min(1,v))},get pret(){return ok},get taille(){return[W,H]}}})();
