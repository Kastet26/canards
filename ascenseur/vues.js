/* Ce qu'il y a derrière les portes : une photo que l'on fait vivre, sur un canevas WebGL.
   VUES.ouvre(canevas) → vrai si WebGL répond      VUES.charge(clé) → promesse (la photo est prête sur la carte graphique)      VUES.montre(étage)      VUES.arrete()
   VUES.peint(secondes depuis l'ouverture)      VUES.touche(x,y,dx,dy) / VUES.lache() : on tire sur l'image, elle s'étire comme du caoutchouc et revient.

   Une photo bouge par « poignées » : autour d'un point, un morceau de l'image se déplace, tourne ou gonfle, et le reste suit en douceur. Une mâchoire, une trompe, un aileron
   suffisent. Chaque étage (etages.js) a sa fonction anime(t,k) qui pose les siennes :
     k.h(cx,cy,rx,ry, dx,dy, tour,gonfle, px,py)    centre et rayons en fraction de l'image ; déplacement ; rotation (radians) autour du pivot px,py ; gonfle (0,1 = 10 %)
     k.vue = {x,y,z,r}  le point regardé, le zoom (1 = l'image remplit l'ouverture), le roulis            k.lueur = {g,s}  les zones plus claires que s brillent de g en plus
     k.onde = {x,y,k,v,y0,y1}  une houle : force en x et y, nombre de vagues, vitesse, entre deux hauteurs            k.jour  la clarté (1 = normale)
   Les particules (neige, braises, confettis, bulles…) sont des points dessinés dans le même canevas. */
'use strict';
const VUES=(()=>{let g=null,cv=null,Pi=null,Pp=null,U={},V={},tampon=null,texs={},E=null,ar=1,vp=1;const N=8,al=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
const VS='attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}';
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 u;uniform sampler2D T;uniform vec4 A,O,Z;uniform vec4 C[${N}],D[${N}];uniform vec3 G;uniform float R,t;
void main(){vec2 q=u-.5;q.x*=A.w;float c=cos(R),s=sin(R);q=vec2(q.x*c-q.y*s,q.x*s+q.y*c);q.x/=A.w;vec2 p=A.xy+q*vec2(A.z*Z.z,A.z*Z.w);vec2 d=vec2(0.);
 for(int i=0;i<${N};i++){vec2 e=p-C[i].xy;vec2 k=e/C[i].zw;float w=exp(-dot(k,k));e.x*=G.z;vec2 r=vec2(-e.y,e.x)*D[i].z+e*D[i].w;r.x/=G.z;d+=w*(D[i].xy+r);}
 float y=smoothstep(Z.x-.08,Z.x+.08,p.y)*(1.-smoothstep(Z.y-.08,Z.y+.08,p.y));d+=O.xy*y*vec2(sin(p.y*O.z*1.7+t*O.w),sin(p.x*O.z+t*O.w*1.13));
 vec3 x=texture2D(T,clamp(p-d,.002,.998)).rgb;float l=max(x.r,max(x.g,x.b));x+=x*smoothstep(G.y,1.,l)*G.x;gl_FragColor=vec4(x,1.);}`;
const VSP='attribute vec4 a;attribute vec4 b;uniform vec2 r;varying vec4 c;varying float o;void main(){gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);gl_PointSize=max(1.,a.z*r.y);c=b;o=a.w;}';
const FSP=`precision mediump float;varying vec4 c;varying float o;uniform vec2 m;
void main(){vec2 q=gl_PointCoord-.5;float a;vec3 k=c.rgb;
 if(m.x<.5)a=smoothstep(.5,.08,length(q));
 else if(m.x<1.5){float s=sin(o),n=cos(o);q=vec2(q.x*n-q.y*s,(q.x*s+q.y*n)/max(.16,abs(sin(o*1.7))));a=step(abs(q.x),.27)*step(abs(q.y),.36);k*=.72+.4*abs(sin(o*1.7));}
 else if(m.x<2.5){float d=length(q);a=smoothstep(.5,.46,d)*(.16+.75*smoothstep(.32,.47,d))+.9*smoothstep(.10,.04,length(q-vec2(-.17,-.18)));}
 else{float d=length(q);a=smoothstep(.5,0.,d)*.5+smoothstep(.10,0.,abs(q.x*q.y)*30.)*smoothstep(.5,.05,d);}
 a*=c.a;gl_FragColor=vec4(k*a,a*(1.-m.y));}`;
function prog(v,f){const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o)||'nuanceur');g.attachShader(p,o)}g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('liaison');return p}
let coins=null;
function monte(){Pi=prog(VS,FS);Pp=prog(VSP,FSP);U={};V={};for(const n of['T','A','O','Z','C','D','G','R','t'])U[n]=g.getUniformLocation(Pi,n);for(const n of['r','m'])V[n]=g.getUniformLocation(Pp,n);coins=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,coins);g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);tampon=g.createBuffer();g.disable(g.DEPTH_TEST);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);texs={}}
function ouvre(c){cv=c;try{g=c.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!g)return false;monte();
  /* la carte graphique d'une tablette lâche parfois tout : on recommence proprement */
  c.addEventListener('webglcontextlost',e=>{e.preventDefault();texs={}});c.addEventListener('webglcontextrestored',()=>{try{monte();if(E)charge(E.cle)}catch(e){}});return true}catch(e){console.warn('vues',e);g=null;return false}}
const attente={};
function charge(k){if(texs[k])return Promise.resolve(texs[k]);if(attente[k])return attente[k];return attente[k]=new Promise((bon,mal)=>{const i=new Image();i.decoding='async';i.onload=()=>{delete attente[k];if(!g||g.isContextLost())return mal(Error('webgl'));const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
    const mx=g.getParameter(g.MAX_TEXTURE_SIZE);let s=i;if(Math.max(i.naturalWidth,i.naturalHeight)>mx){s=document.createElement('canvas');const q=mx/Math.max(i.naturalWidth,i.naturalHeight);s.width=i.naturalWidth*q|0;s.height=i.naturalHeight*q|0;s.getContext('2d').drawImage(i,0,0,s.width,s.height)}
    g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,s);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);
    /* pas plus de cinq photos en mémoire */
    const L=Object.keys(texs);if(L.length>=5){const v=L.find(x=>!E||x!==E.cle);if(v){g.deleteTexture(texs[v].t);delete texs[v]}}bon(texs[k]={t,ar:i.naturalWidth/i.naturalHeight})};i.onerror=()=>{delete attente[k];mal(Error('photo '+k))};i.src=`img/etages/${k}.webp`})}
/* ---------- les particules : x, y (0 à 1), vitesse, taille (fraction de la hauteur), tour, vie */
let S=[];
function naitre(p,s,neuf){const z=p.d||[0,1,-.05,1.05];s.x=al(z[0],z[1]);s.y=neuf?al(z[2],z[3]):p.vy[0]<0?z[3]:z[2];if(p.foyers){const f=p.foyers[Math.random()*p.foyers.length|0];s.x=f[0]+al(-.02,.02);s.y=f[1]}s.vx=al(...p.vx);s.vy=al(...p.vy);s.s=al(...p.t);s.o=al(0,TAU);s.w=al(-3,3);s.q=al(0,TAU);s.a=al(...(p.a||[.6,1]));s.c=p.c[Math.random()*p.c.length|0];s.vie=0;s.dur=p.dur?al(...p.dur):1e9;if(neuf&&p.dur)s.vie=al(0,s.dur);return s}
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function montre(e){E=e;if(e.part&&!e.part._){e.part.c=e.part.c.map(rgb);e.part._=1}S=e.part?Array.from({length:e.part.n},()=>naitre(e.part,{},true)):[];tire={x:.5,y:.5,dx:0,dy:0,vx:0,vy:0,on:false};der=0}
let tire={x:.5,y:.5,dx:0,dy:0,vx:0,vy:0,on:false},der=0;const Ch=new Float32Array(N*4),Dh=new Float32Array(N*4);
/* où tombe un point de l'ouverture (0 à 1) sur la photo */
let W={x:.5,y:.5,sx:1,sy:1};
function touche(x,y,dx,dy){if(!tire.on){tire.on=true;tire.x=W.x+(x-.5)*W.sx;tire.y=W.y+(y-.5)*W.sy}tire.dx=dx*W.sx;tire.dy=dy*W.sy;const l=Math.hypot(tire.dx,tire.dy),m=.16;if(l>m){tire.dx*=m/l;tire.dy*=m/l}tire.vx=tire.vy=0}
function lache(){tire.on=false}
function peint(t){if(!g||!E||g.isContextLost())return false;const X=texs[E.cle];if(!X)return false;const dt=Math.min(.05,der?Math.max(0,t-der):.016);der=t;ar=cv.width/cv.height;vp=cv.height;
  let n=0;const k={vue:{x:.5,y:.5,z:1,r:0},lueur:{g:0,s:.6},onde:{x:0,y:0,k:10,v:2,y0:-1,y1:2},jour:1,
    h(cx,cy,rx,ry,dx=0,dy=0,to=0,go=0,px=cx,py=cy){if(n>=N-1)return;const i=n*4;n++;Ch.set([cx,cy,rx,ry],i);const ex=(cx-px)*X.ar,ey=cy-py;Dh.set([dx+(-ey*to+ex*go)/X.ar,dy+ex*to+ey*go,to,go],i)}};
  Ch.fill(1);Dh.fill(0);for(let i=0;i<N;i++)Ch[i*4]=-9;E.anime&&E.anime(t,k);
  /* le caoutchouc : un ressort ramène ce qu'on a tiré */
  if(!tire.on){for(const c of['x','y']){const d='d'+c,v='v'+c;tire[v]+=(-tire[d]*260-tire[v]*9)*dt;tire[d]+=tire[v]*dt}}
  if(tire.on||Math.abs(tire.dx)+Math.abs(tire.dy)>.0006){const i=(N-1)*4;Ch.set([tire.x+tire.dx*.55,tire.y+tire.dy*.55,.13,.13*X.ar],i);Dh.set([tire.dx,tire.dy,0,0],i)}
  let sx=1,sy=1;if(X.ar>ar)sx=ar/X.ar;else sy=X.ar/ar;const z=1/Math.max(1,k.vue.z),hx=sx*z/2,hy=sy*z/2,mx=Math.max(0,.5-hx),my=Math.max(0,.5-hy),x=.5+Math.max(-mx,Math.min(mx,k.vue.x-.5)),y=.5+Math.max(-my,Math.min(my,k.vue.y-.5));W={x,y,sx:sx*z,sy:sy*z};
  g.viewport(0,0,cv.width,cv.height);g.useProgram(Pi);g.disable(g.BLEND);g.bindTexture(g.TEXTURE_2D,X.t);g.uniform1i(U.T,0);g.uniform4f(U.A,x,y,z,ar);g.uniform4f(U.Z,k.onde.y0,k.onde.y1,sx,sy);g.uniform4f(U.O,k.onde.x,k.onde.y,k.onde.k,k.onde.v);g.uniform4fv(U.C,Ch);g.uniform4fv(U.D,Dh);g.uniform3f(U.G,k.lueur.g,k.lueur.s,X.ar);g.uniform1f(U.R,k.vue.r);g.uniform1f(U.t,t%1000);
  g.bindBuffer(g.ARRAY_BUFFER,coins);const ap=g.getAttribLocation(Pi,'p');g.enableVertexAttribArray(ap);g.vertexAttribPointer(ap,2,g.FLOAT,false,0,0);g.drawArrays(g.TRIANGLE_STRIP,0,4);
  if(S.length){const p=E.part,B=new Float32Array(S.length*8);S.forEach((s,i)=>{s.vie+=dt;s.q+=dt*2.1;s.o+=s.w*dt;s.vx+=(p.ax||0)*dt;s.vy+=(p.ay||0)*dt;s.x+=(s.vx+Math.sin(s.q)*(p.vague||0))*dt/ar*1.2;s.y+=s.vy*dt;
      if(s.vie>s.dur||s.y>1.08&&s.vy>0||s.y<-.08&&s.vy<0||!p.foyers&&(s.x<-.1||s.x>1.1)){naitre(p,s);if(!p.foyers&&Math.abs(p.vx[0]+p.vx[1])>.3){s.y=al(-.05,1.05);s.x=p.vx[0]+p.vx[1]>0?-.05:1.05}}
      const f=s.dur<1e8?Math.min(1,s.vie*5)*Math.min(1,(s.dur-s.vie)/s.dur*2.2):1,cl=p.scintille?.35+.65*Math.max(0,Math.sin(s.q*p.scintille+i))**2:1;B.set([s.x,s.y,s.s,s.o,s.c[0],s.c[1],s.c[2],Math.max(0,s.a*f*cl)],i*8)});
    g.useProgram(Pp);g.enable(g.BLEND);g.bindBuffer(g.ARRAY_BUFFER,tampon);g.bufferData(g.ARRAY_BUFFER,B,g.DYNAMIC_DRAW);const a=g.getAttribLocation(Pp,'a'),b=g.getAttribLocation(Pp,'b');for(const[l,o]of[[a,0],[b,16]]){g.enableVertexAttribArray(l);g.vertexAttribPointer(l,4,g.FLOAT,false,32,o)}g.uniform2f(V.r,cv.width,cv.height);g.uniform2f(V.m,{point:0,confetti:1,bulle:2,eclat:3}[p.genre]||0,p.add?1:0);g.drawArrays(g.POINTS,0,S.length);for(const l of[a,b])if(l!==ap)g.disableVertexAttribArray(l)}
  return true}
return{ouvre,charge,montre,peint,touche,lache,arrete(){E=null;S=[]},get actif(){return!!g},get cle(){return E&&E.cle},get tire(){return tire}}})();
