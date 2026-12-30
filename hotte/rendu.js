/* Les yeux dans le noir : le dessin, en WebGL 1 et sans calque caché, pour rester léger (il tourne sur un Fire Stick).
   Le repère est toujours 16 × 9 unités, quelle que soit la taille de l'image. Cinq petits programmes : la peau (les deux pans de la hotte), un œil, la bouche (en deux couches,
   pour que la nourriture passe entre les deux), le givre, et les lutins (nourriture, vapeur, flammes, langue…). Tout ce qui n'est pas dessiné reste noir. */
'use strict';
const RENDU=(()=>{
let gl,cv,W=0,H=0,A=null,prog={},tex={},tampon,finesse=1,pret=false;const N=16,M=9;
const PRE='precision highp float;\n#define ST(a,b,x) smoothstep(a,b,x)\n';
const VS='attribute vec4 a;varying vec2 p;varying vec2 m;uniform vec4 z;void main(){p=a.xy;m=a.zw;gl_Position=vec4(a.x/8.-1.,1.-a.y/4.5,0.,1.);}';
/* la peau : la planche d'écailles donne la pente (rg) et le ton (b) */
const PEAU='uniform sampler2D tp;uniform vec3 cp,cr;vec3 ecail(vec2 u){return texture2D(tp,u).rgb;}\nvec3 eclaire(vec3 n,vec3 t,float ton){float d=max(dot(n,vec3(-.38,-.58,.72)),0.),r=pow(1.-max(n.z,0.),2.);return t*(.22+1.15*d)*(.45+1.1*ton)+cr*(r*.75*max(.3,n.x*.6+.5)+pow(d,18.)*.30);}\n';
const FS={
peau:PRE+'varying vec2 p;uniform vec4 o1,o2;uniform vec4 h;uniform float t,cl;'+PEAU+`
void main(){vec2 u=p/3.6;vec3 e=ecail(u);float gros=ecail(u*.21+.3).b,tac=ST(.42,.62,gros+.25*(ecail(u*.09).b-.4));
 vec2 g=(e.rg-.5)*2.4;float li=0.,creux=1.;
 for(int i=0;i<2;i++){vec4 o=i==0?o1:o2;vec2 d=(p-o.xy)/o.z;float s=i==0?1.:-1.,r=length(d)+.001,k=(r-1.30)/.15,b=exp(-k*k);vec2 q=d/r;
  g+=q*b*-k*1.15*(.75+.25*q.y);
  /* l'arcade : une grosse bosse au-dessus de l'œil, qui descend et s'incline avec l'humeur */
  float ya=-1.52+h.x*.34+d.x*s*h.y*.42+d.x*d.x*.26,ka=(d.y-ya)/.20,ba=exp(-ka*ka)*ST(1.55,.7,abs(d.x));g+=vec2(-d.x*.5,1.)*ba*-ka*1.5;
  float kp=(r-1.62)/.05,po=exp(-kp*kp)*ST(-.1,.6,q.y);g+=q*po*-kp*.9;creux*=1.-.42*po;
  float kc=(r-1.085)/.045;creux*=1.-.72*exp(-kc*kc);li+=exp(-max(r-1.,0.)*1.25)*(1.+o.w);}
 /* les plis entre les deux yeux */
 vec2 c=(o1.xy+o2.xy)*.5;float R=o1.z;vec2 d=(p-c)/R;float pl=exp(-d.x*d.x*7.)*ST(.35,-.9,d.y)*ST(-2.1,-1.,d.y)*h.z;g.x+=cos(d.x*26.)*pl*1.1;creux*=1.-.35*pl*ST(.2,.9,sin(d.x*26.));
 vec3 n=normalize(vec3(-g,1.05));vec3 col=mix(cp,cp*vec3(.55,.50,.62),tac);col=eclaire(n,col,e.b)*creux*min(1.,.20+li*1.02)*(1.+.05*sin(t*1.3));gl_FragColor=vec4(col*cl*h.w,1.);}`,
/* un œil. e : le repère de l'œil (rayon 1). pose : paupière du haut, du bas, inclinaison, plissement ; reg : regard x, y, taille de la pupille, forme ; bou : 1 = boule seule, vide = orbite sans œil */
oeil:PRE+'varying vec2 p,m;uniform vec4 pose,reg,plus;uniform vec4 geo;uniform vec3 c1,c2,cb;uniform vec2 aig;uniform float t,cl,bou,vide;uniform sampler2D ti;'+PEAU+`
void main(){vec2 e=m;float r2=dot(e,e),r=sqrt(r2);if(r>1.12)discard;float hx=sqrt(max(0.,1.02-e.x*e.x)),yU=-hx*pose.x+e.x*pose.z*.55*hx,yL=hx*pose.y+e.x*pose.w*.3*hx;
 float dh=e.y-yU,db=yL-e.y,d=min(dh,db);if(bou>.5)d=1.;float aa=1.6*geo.w;float ou=ST(-aa,aa,d)*ST(1.,.985,r);
 vec3 col=vec3(0.);float al=bou>.5?ST(1.,.975,r):1.;
 if(ou<.999&&bou<.5){/* la paupière, tendue sur le globe */float haut=step(db,dh)<.5?1.:0.;float q=-d;vec2 u=(p+vec2(0.,haut>.5?(pose.x-.6)*-geo.z*.75:(pose.y-.6)*geo.z*.75))/2.4;vec3 s=ecail(u);
  float z=sqrt(max(.03,1.-r2*.86));vec3 n=vec3(e.x*.85,e.y*.85,z);float f1=(q-.17)/.030,f2=(q-.33)/.036,b1=exp(-f1*f1),b2=exp(-f2*f2)*.7,le=exp(-pow((q-.03)/.045,2.));float sg=haut>.5?-1.:1.;
  n.xy+=(s.rg-.5)*-1.5;n.y+=sg*(b1*f1+b2*f2)*.75;n=normalize(n);vec3 tt=mix(cp*.92,cp*vec3(.95,.62,.72),.35);col=eclaire(n,tt,s.b)*(1.-.55*b1-.4*b2);col+=(cp*.35+cr*.5+.05)*le*(.5+.5*haut);col*=.80+.35*z;col*=1.+plus.x*.25;al=ST(1.12,1.02,r);col*=mix(.45,1.,ST(1.08,.98,r));}
 if(ou>.001){vec3 b;float z=sqrt(max(0.,1.-r2));vec3 n=vec3(e,z);
  if(vide>.5){b=mix(vec3(.22,.02,.03),vec3(.012,.002,.004),ST(1.,.35,r));}
  else{vec3 G=normalize(vec3(reg.xy,1.));vec3 X=normalize(vec3(G.z,0.,-G.x)),Y=cross(G,X);float cz=dot(n,G);vec2 q=vec2(dot(n,X),dot(n,Y));float ro=length(q);if(cz<0.)ro=2.-ro;float ir=plus.w;float R=ro/ir,an=atan(q.y,q.x);
   float ve=ecail(q*.33+.1).b,vn=pow(1.-abs(2.*fract(an*2.4+ve*1.3+.6*sin(ro*7.+an*3.))-1.),14.)+pow(1.-abs(2.*fract(an*4.7-ve*1.7+.4*sin(ro*11.))-1.),18.);
   b=cb*(.80+.35*ve);b=mix(b,vec3(.70,.08,.05),clamp(vn*ST(1.05,2.1,R)*(.30+plus.y),0.,.9));b=mix(b,vec3(.62,.16,.12),plus.y*.45);
   if(R<1.12&&cz>0.){vec2 k=q/ir;/* la profondeur de l'iris : la pupille glisse un peu sous la cornée */vec2 kk=k+reg.xy*.10*(1.-R*R);float RR=length(kk),fo=reg.w,ta=reg.z,pu;
     if(fo<.5)pu=RR/ta;else if(fo<1.5)pu=pow(pow(abs(kk.x)/(ta*.62),1.5)+pow(abs(kk.y)/.88,2.4),.55);else if(fo<2.5)pu=pow(pow(abs(kk.y)/(ta*.55),2.)+pow(abs(kk.x)/.80,3.),.5);
     else if(fo<3.5){vec2 c=vec2(abs(kk.x),-kk.y)/(ta*1.9);c.y+=.10;pu=sqrt(max(0.,c.x*c.x+pow(c.y*1.06-.62*sqrt(c.x),2.)))/.72;}
     else if(fo<4.5)pu=ST(.0,.25,abs(fract(RR*2.1-an/6.2832-t*.55)-.5)-.10)*2.4;else pu=RR/.10;
     float fr=clamp((RR-min(ta,.8)*.55)/(1.-min(ta,.8)*.55),0.,1.);vec3 T=texture2D(ti,vec2(an/6.28318*1.,1.-fr*.98)).rgb;vec3 ic=mix(c2,c1,ST(.05,.85,fr))*(.35+1.35*T.r);ic*=1.-.55*T.b;ic*=1.15+.75*ST(.1,1.,dot(normalize(kk+.001),vec2(.5,.8)))*fr-.45*ST(.80,1.02,RR);ic*=1.+plus.z*1.3;
     if(fo>4.5){/* l'horloge */ic=mix(vec3(.96,.93,.84),c1*.6,ST(.90,.94,RR));float h=abs(fract(an/6.28318*12.+.5)-.5)/12.*6.28318*RR;ic=mix(ic,vec3(.08,.06,.05),ST(.035,.020,h)*ST(.68,.70,RR)*ST(.88,.86,RR));
      vec2 a=vec2(sin(aig.x),-cos(aig.x)),b2=vec2(sin(aig.y),-cos(aig.y));float l=dot(kk,a),l2=dot(kk,b2);ic=mix(ic,vec3(.05,.04,.04),ST(.075,.055,abs(kk.x*a.y-kk.y*a.x))*step(0.,l)*ST(.48,.46,l));ic=mix(ic,vec3(.05,.04,.04),ST(.050,.032,abs(kk.x*b2.y-kk.y*b2.x))*step(0.,l2)*ST(.76,.74,l2));}
     ic=mix(ic,vec3(.006,.004,.006),ST(1.12,.92,pu));b=mix(ic,b,ST(.97,1.05,R));b*=1.-.55*exp(-pow((R-1.01)/.07,2.));}
   b*=.42+.66*max(0.,dot(n,normalize(vec3(-.25,-.45,.85))));}
  if(bou<.5){b*=1.-.78*exp(-max(dh,0.)*5.5)*(vide>.5?.4:1.);b*=1.-.40*exp(-max(db,0.)*8.);b+=vec3(.9,.95,1.)*exp(-pow((db-.022)/.014,2.))*.35*(1.-vide);}else{al=ST(1.,.975,r);}
  if(vide<.5){vec2 k=e-vec2(-.30,-.36)-reg.xy*.10;float w=ST(.18,.12,max(abs(k.x*1.02+k.y*.12),abs(k.y-k.x*.1)*1.12))*(1.-.8*ST(.018,.008,min(abs(k.x),abs(k.y))));b+=vec3(.92,.97,1.)*(w*.55+.30*ST(.11,.02,length(e-vec2(.36,.40))));}
  col=mix(col,b,ou);if(bou<.5)al=mix(al,1.,ou);}
 gl_FragColor=vec4(col*cl,al);}`,
/* la bouche. m : x de -r/2 à r/2, y de 0 (sous le bandeau) à 1 (plan de travail). b1 : ouverture des lèvres, des mâchoires, sourire, largeur ; b2 : décalage x, hauteur, langue, étape ; couche 0 = le fond et la langue, 1 = dents et lèvres */
bouche:PRE+'varying vec2 p,m;uniform vec4 b1,b2,b3;uniform float t,cl,couche;uniform sampler2D td,tl;'+PEAU+`
void main(){vec2 q=m;q.x-=b2.x;float w=b1.w,X=q.x/w,f=pow(max(0.,1.-X*X),.62);float yc=b2.y+b1.z*.20*(.55-X*X)+b3.x*.10*X+.012*sin(X*17.+t*9.)*b3.y,yU=yc-f*(.004+b1.x*.33),yL=yc+f*(.004+b1.x*.45),de=step(yU,q.y)*step(q.y,yL)*step(abs(X),1.);
 if(couche<.5){if(de<.5)discard;float pr=min(q.y-yU,yL-q.y);vec2 c=vec2(X*1.15,(q.y-yc-.04*b1.x)/(.26+.2*b1.x));float R=length(c);vec3 s=ecail(q*.9);vec3 col=mix(vec3(.012,.001,.002),vec3(.46,.05,.07)*(.5+s.b),ST(.25,1.15,R)*.85);col*=.75+.5*ST(.02,.2,pr);col+=vec3(1.,.30,.05)*b3.z*exp(-R*1.7);
  float lh=(.10+.20*b1.x)*b2.z,ly=yL-lh*sqrt(max(0.,1.-pow(X/.66,2.)));float dl=q.y-ly;if(dl>0.&&abs(X)<.66&&b2.z>.01){vec4 T=texture2D(tl,vec2(.5+X*.72,.12+q.y*.5));col=mix(col,T.rgb*(.35+.75*ST(0.,.10,dl))*vec3(.95,.8,.85),ST(0.,.012,dl));}
  gl_FragColor=vec4(col*cl,1.);return;}
 vec4 o=vec4(0.);
 if(de>.5){float th=asin(clamp(X*.96,-1.,1.)),L=.33,g=b1.y*f;float bU=yc-.215-g*(.33-.15),bL=yc+.185+g*(.45-.12);float so=.42+.58*cos(th);
  float vU=(q.y-bU)/L,vL=(bL-q.y)/(L*.86);vec4 T=vec4(0.);if(vU<0.)T=texture2D(td,vec2(th*.42+.06,.03));else if(vU<1.)T=texture2D(td,vec2(th*.42+.06,vU));vec4 B=vec4(0.);if(vL<0.)B=texture2D(td,vec2(th*.44+.53,.03));else if(vL<1.)B=texture2D(td,vec2(th*.44+.53,vL));
  o=vec4(B.rgb*so*.92*B.a,B.a);o=mix(o,vec4(T.rgb*so*1.18,1.),T.a);o.rgb*=.30+.70*ST(-.01,.10,q.y-yU);o.rgb*=.45+.55*ST(-.01,.07,yL-q.y);o.rgb*=1.+b3.z*vec3(.5,.1,0.);
 }
 /* les lèvres : deux bourrelets, puis la peau qui se perd dans le noir */
 float eh=(.075+.02*b1.x)*(.45+.55*f),eb=(.095+.02*b1.x)*(.45+.55*f);float dx=max(0.,abs(X)-1.)*w;float dU=yU-q.y,dL=q.y-yL;bool hau=dU>-abs(dL)&&q.y<yc;float dd=hau?dU:dL,ep=hau?eh:eb;dd=length(vec2(max(dd,0.),dx*1.2))*sign(dd+dx+.0001);
 if(de<.5){vec3 s=ecail(q*vec2(1.05,1.35)+.2);float v=clamp(dd/ep,0.,1.),sg=hau?-1.:1.;vec3 n;float lev=ST(1.12,.96,dd/ep);n=vec3(0.,sg*(v*2.-1.)*.95,1.);float k=(dd-ep)/.05;vec3 n2=vec3(0.,sg*-exp(-k*k)*.6,1.);n=mix(n2,n,lev);n.xy+=(s.rg-.5)*-1.7*(1.-.45*lev);n.x+=.5*sin(X*38.+s.b*3.)*lev*.35;n=normalize(n);
  vec3 tt=mix(cp,mix(cp,vec3(.55,.16,.20),.55),lev);vec3 c=eclaire(n,tt,s.b);c*=mix(1.,.45,exp(-pow((dd-ep)/.012,2.)));c*=mix(1.,.55,ST(.12,0.,v)*lev);c+=vec3(.9,.85,.9)*pow(max(0.,dot(n,vec3(-.2,-.62,.76))),30.)*.35*lev;float fo=ST(.34,.02,dd-ep*.6);c*=fo;c*=.85+.3*ST(1.4,.2,abs(X));o=vec4(c,fo);}
 /* rien ne déborde du carreau : la bouche finit dans le noir */
 float mb=ST(1.,.93,q.y)*ST(0.,.02,m.y)*ST(b2.w,b2.w-.12,abs(m.x));o*=vec4(vec3(mb),mb);gl_FragColor=vec4(o.rgb*cl,o.a);}`,
givre:PRE+'varying vec2 p;uniform vec4 o1,o2;uniform float g,cl;uniform sampler2D tg;'+`void main(){vec3 s=texture2D(tg,p/6.5).rgb;float r=min(length(p-o1.xy)/o1.z,length(p-o2.xy)/o2.z);float s0=s.g*.55+ST(2.6,.2,r)*.45,k=ST(s0,s0+.10,g*1.12),li=exp(-pow((g*1.12-s0)/.05,2.));float a=k*(.26+.60*s.r)*(.42+.58*ST(.75,1.12,r));gl_FragColor=vec4((vec3(.62,.82,.98)*(.25+1.0*s.r)*a+vec3(.7,.95,1.)*li*.5)*cl,a);}`};
FS.lutin=PRE+'varying vec2 m;varying vec4 k;uniform sampler2D ts;uniform float cl;void main(){vec4 c=texture2D(ts,m);float ad=step(1.5,k.a),a=c.a*(k.a-ad*2.);gl_FragColor=vec4(c.rgb*k.rgb*a*cl,a*(1.-ad));}';
const VL='attribute vec4 a;attribute vec4 c;varying vec2 m;varying vec4 k;void main(){m=a.zw;k=c;gl_Position=vec4(a.x/8.-1.,1.-a.y/4.5,0.,1.);}';
function fais(n,vs,fs){const s=(t,c)=>{const o=gl.createShader(t);gl.shaderSource(o,c);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(n+' : '+gl.getShaderInfoLog(o));return o},p=gl.createProgram();gl.attachShader(p,s(gl.VERTEX_SHADER,vs));gl.attachShader(p,s(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,0,'a');gl.bindAttribLocation(p,1,'c');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(n+' : '+gl.getProgramInfoLog(p));
  const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const x=gl.getActiveUniform(p,i);u[x.name]={l:gl.getUniformLocation(p,x.name),t:x.type}}prog[n]={p,u}}
let cour=null;const UNI={};let unite={};
function use(n,o={}){const P=prog[n];if(cour!==P){gl.useProgram(P.p);cour=P}for(const k in P.u){const v=k in o?o[k]:UNI[k];if(v===undefined)continue;const{l,t}=P.u[k];if(t===gl.SAMPLER_2D){const i={tp:0,ti:1,td:2,tl:3,tg:4,ts:5}[k];gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[v]);gl.uniform1i(l,i)}else if(t===gl.FLOAT)gl.uniform1f(l,v);else if(t===gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(l,v);else gl.uniform4fv(l,v)}}
function tris(a){gl.bindBuffer(gl.ARRAY_BUFFER,tampon);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.disableVertexAttribArray(1);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);gl.drawArrays(gl.TRIANGLES,0,a.length/4)}
const charge=(n,u,rep,mip=true)=>new Promise((ok,ko)=>{const i=new Image;i.onload=()=>{const x=tex[n]=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);const w=rep?gl.REPEAT:gl.CLAMP_TO_EDGE,p2=!(i.width&i.width-1)&&!(i.height&i.height-1);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,p2?w:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,rep===2&&p2?gl.REPEAT:gl.CLAMP_TO_EDGE);if(p2&&mip)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,p2&&mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);ok()};i.onerror=()=>ko(Error('image '+u));i.src=u});
/* le petit calque des mots et des chiffres */
let tc,tx,dernier='';
function mots(cle,f){if(cle===dernier)return;dernier=cle;tx.clearRect(0,0,512,512);f(tx);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,tex.mots);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc)}
async function init(c){cv=c;const op={alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false};gl=c.getContext('webgl',op)||c.getContext('experimental-webgl',op);if(!gl)throw Error('webgl');
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();pret=false});c.addEventListener('webglcontextrestored',()=>prepare().catch(()=>location.reload()));await prepare()}
async function prepare(){prog={};tex={};cour=null;dernier='';for(const n in FS)fais(n,n==='lutin'?VL:VS,FS[n]);tampon=gl.createBuffer();
  await Promise.all([charge('peau','img/peau.webp',2),charge('iris','img/iris.webp',1,false),charge('dents','img/dents.webp',1),charge('langue','img/langue.webp',0),charge('givre','img/givre.webp',2),charge('effets','img/effets.webp',0),charge('bouchees','img/bouchees.webp',0)]);
  tc=document.createElement('canvas');tc.width=tc.height=512;tx=tc.getContext('2d');tex.mots=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex.mots);for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc);
  Object.assign(UNI,{tp:'peau',ti:'iris',td:'dents',tl:'langue',tg:'givre'});gl.enable(gl.BLEND);taille();pret=true}
/* un téléphone couché est plus allongé que l'image d'un projecteur : on garde les 16 × 9 unités sur toute la largeur, et ce qui dépasse en haut et en bas n'est pas montré. Sinon la créature serait aplatie. */
function boite(){const w=innerWidth,h=innerHeight,b=w/h>1.84?w*9/16:h;return{w,h:b,y:(h-b)/2,haut:4.5-4.5*h/b,bas:4.5+4.5*h/b}}
function taille(){const bo=boite();cv.style.top=bo.y+'px';cv.style.height=bo.h+'px';const l=Math.min(1280,innerWidth*Math.min(devicePixelRatio||1,1.5))*finesse,w=Math.max(320,Math.round(l)),h=Math.round(w*bo.h/bo.w);if(w!==W||h!==H||cv.width!==w){W=cv.width=w;H=cv.height=h}gl.viewport(0,0,W,H)}
/* ---------- une image ---------- */
function debut(u){Object.assign(UNI,u);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
const poly=L=>{const a=[];for(let i=1;i<L.length-1;i++)for(const q of[L[0],L[i],L[i+1]])a.push(q[0],q[1],0,0);return a};
function peau(L,u,assombri=1){gl.disable(gl.BLEND);use('peau',{...u,h:[u.h[0],u.h[1],u.h[2],u.h[3]*assombri]});tris(poly(L));gl.enable(gl.BLEND)}
function givre(L,u){use('givre',u);tris(poly(L))}
/* un œil : o = {x,y,r,a (penché),haut,bas,inc,pli,rx,ry,pu,forme,c1,c2,cb,rouge,lueur,iris,boule,vide,sx} */
function oeil(o){const c=Math.cos(o.a||0),s=Math.sin(o.a||0),R=o.r*1.13,sx=o.sx||1,sy=o.sy||1,a=[];for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])a.push(o.x+(u*c*sx-v*s*sy)*R,o.y+(u*s*sx+v*c*sy)*R,u*1.13,v*1.13);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);use('oeil',{pose:[o.haut,o.bas,o.inc||0,o.pli||0],reg:[o.rx,o.ry,o.pu,o.forme||0],plus:[o.clair||0,o.rouge||0,o.lueur||0,o.iris||.56],geo:[o.x,o.y,o.r,N/(W*o.r)],c1:o.c1,c2:o.c2,cb:o.cb,aig:o.aig||[0,0],bou:o.boule?1:0,vide:o.vide?1:0,cl:UNI.cl*(o.cl??1)});tris(a);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
/* la bouche, posée par perspective sur quatre coins */
function bouche(Q,r,b,couche){const h=homog(Q),a=[],n=8;const P=(u,v)=>{const w=h[6]*u+h[7]*v+1;return[(h[0]*u+h[1]*v+h[2])/w,(h[3]*u+h[4]*v+h[5])/w,(u-.5)*r,v]};for(let i=0;i<n;i++)for(let j=0;j<4;j++){const A_=P(i/n,j/4),B=P((i+1)/n,j/4),C=P((i+1)/n,(j+1)/4),D=P(i/n,(j+1)/4);a.push(...A_,...B,...C,...A_,...C,...D)}
  use('bouche',{...b,couche});tris(a)}
function homog(q){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,a1=x1-x2,a2=x3-x2,sx=x0-x1+x2-x3,b1=y1-y2,b2=y3-y2,sy=y0-y1+y2-y3,D=a1*b2-a2*b1||1e-9,g=(sx*b2-a2*sy)/D,k=(a1*sy-sx*b1)/D;return[x1-x0+g*x1,x3-x0+k*x3,x0,y1-y0+g*y1,y3-y0+k*y3,y0,g,k]}
/* ---------- les lutins : une pile de triangles, envoyée d'un coup à chaque changement d'image ---------- */
const F=new Float32Array(4000*48);let nf=0,ici='effets',envois=0;
function vide(){if(!nf)return;envois++;gl.bindBuffer(gl.ARRAY_BUFFER,tampon);gl.bufferData(gl.ARRAY_BUFFER,F.subarray(0,nf),gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);use('lutin',{ts:ici});gl.drawArrays(gl.TRIANGLES,0,nf/8);nf=0}
function s(x,y,u,v,c){F[nf++]=x;F[nf++]=y;F[nf++]=u;F[nf++]=v;F[nf++]=c[0];F[nf++]=c[1];F[nf++]=c[2];F[nf++]=c[3]}
function image(n){if(n!==ici||nf>F.length-400){vide();ici=n}}
/* img : planche, i : case (4 par ligne) ; c = [r,v,b,opacité], +2 à l'opacité = lumière ajoutée */
function lutin(img,i,x,y,l,h,a,c){image(img);const k=img==='bouchees'?[4,3]:[4,4],e=.004,u0=(i%4)/4+e,v0=(i/4|0)/k[1]+e,u1=u0+.25-2*e,v1=v0+1/k[1]-2*e,C=Math.cos(a)*.5,S=Math.sin(a)*.5,X=(u,v)=>x+u*l*C-v*h*S,Y=(u,v)=>y+u*l*S+v*h*C;
  const A_=[X(-1,-1),Y(-1,-1)],B=[X(1,-1),Y(1,-1)],D=[X(1,1),Y(1,1)],E=[X(-1,1),Y(-1,1)];s(...A_,u0,v0,c);s(...B,u1,v0,c);s(...D,u1,v1,c);s(...A_,u0,v0,c);s(...D,u1,v1,c);s(...E,u0,v1,c)}
function carre(img,x,y,l,h,u0,v0,u1,v1,c){image(img);l/=2;h/=2;s(x-l,y-h,u0,v0,c);s(x+l,y-h,u1,v0,c);s(x+l,y+h,u1,v1,c);s(x-l,y-h,u0,v0,c);s(x+l,y+h,u1,v1,c);s(x-l,y+h,u0,v1,c)}
/* un ruban : L = points [x,y], de la racine à la pointe ; la = demi-largeur */
function ruban(img,L,la,c,ombre=.25){image(img);const n=L.length-1;let av=null;for(let i=0;i<=n;i++){const p=L[Math.max(0,i-1)],q=L[Math.min(n,i+1)],d=Math.hypot(q[0]-p[0],q[1]-p[1])||1,nx=-(q[1]-p[1])/d,ny=(q[0]-p[0])/d,w=la*(1-.25*i/n),v=i/n,f=Math.max(0,Math.min(1,ombre+v*3)),k=[c[0]*f,c[1]*f,c[2]*f,ombre<0?c[3]*f:c[3]],P=[L[i][0]+nx*w,L[i][1]+ny*w,L[i][0]-nx*w,L[i][1]-ny*w,v,k];
  if(av){const[a,b,c_,d_,v0,k0]=av;s(a,b,0,v0,k0);s(P[0],P[1],0,v,k);s(P[2],P[3],1,v,k);s(a,b,0,v0,k0);s(P[2],P[3],1,v,k);s(c_,d_,1,v0,k0)}av=P}}
return{init,boite,debut,peau,givre,oeil,bouche,homog,lutin,carre,ruban,vide,mots,taille,get pret(){return pret},get finesse(){return finesse},set finesse(v){finesse=v;if(gl)taille()},get taille_(){return[W,H]},get gl(){return gl}}})();
