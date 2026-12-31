/* L'intérieur de la boule (fumée, vieux visage, yeux) et le ciel (une étoile par personnage), en WebGL.
   BOULE(canevas, image du visage) → {humeur(nom), regarde(x,y), cligne(), image(t, dt), taille(px), libre}
   CIEL(canevas, nombre) → {poids(tableau 0 à 1), gagnante(i), image(t, dt), taille(), nombre}
   img/visage.webp (outils/visage.py) : six cases en gris. Neutre, doute, joie, surprise ; paupières closes, seuil des paupières. */
'use strict';
(()=>{
const compile=(g,v,f)=>{const s=(t,c)=>{const o=g.createShader(t);g.shaderSource(o,c);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o};const p=g.createProgram();g.attachShader(p,s(g.VERTEX_SHADER,v));g.attachShader(p,s(g.FRAGMENT_SHADER,f));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p};
/* un nuage de bruit qui se répète sans couture : trois tirages différents dans les trois couleurs */
function nuage(n=256){const d=new Uint8Array(n*n*4);for(let c=0;c<3;c++){const a=new Float32Array(n*n);let amp=1,f=4;for(let o=0;o<6;o++){const g=new Float32Array(f*f);for(let i=0;i<g.length;i++)g[i]=Math.random();for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0,s=u-i,t=v-j,ss=s*s*(3-2*s),tt=t*t*(3-2*t),I=(i+1)%f,J=(j+1)%f;a[y*n+x]+=amp*((g[j*f+i]*(1-ss)+g[j*f+I]*ss)*(1-tt)+(g[J*f+i]*(1-ss)+g[J*f+I]*ss)*tt)}amp*=.52;f*=2}
  let m=9,M=-9;for(const v of a){if(v<m)m=v;if(v>M)M=v}for(let i=0;i<n*n;i++)d[i*4+c]=255*(a[i]-m)/(M-m)}for(let i=0;i<n*n;i++)d[i*4+3]=255;return d}
const VS='attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 v;uniform sampler2D B,V;uniform float t,pres,cli,ent,lue,agi;uniform vec4 ex;uniform vec2 reg;uniform vec3 c1,c2,iris;uniform float px;
vec4 bruit(vec2 p){return texture2D(B,p);}
float casev(vec2 u,float x,float y){u=clamp(u,.004,.996);return texture2D(V,(u+vec2(x,y))*vec2(.25,.5)).r;}
void main(){float r=length(v);if(r>1.){gl_FragColor=vec4(0.);return;}
  float z=sqrt(max(0.,1.-r*r));vec2 p=v*(.80+.20*z);
  /* la fumée tourne lentement sur elle-même, plus vite au bord quand il s'agite */
  float an=t*.05+(1.-z)*(.7+agi*1.2);mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));
  vec2 q=R*p;vec4 n1=bruit(q*.23+vec2(t*.008,-t*.013));vec2 w=(n1.rg-.5);
  vec4 n2=bruit(p*.42+w*.55+vec2(-t*.011,-t*.024*(1.+agi)));vec4 n3=bruit(q*1.05+w*.9+vec2(t*.02,t*.016));
  float f=n2.r*.55+n3.g*.45;float vol=smoothstep(.27,1.02,f+.08*z);
  /* le visage : sa lumière, tordue par la fumée ; moins il est présent, plus il s'effiloche */
  vec2 u=vec2(p.x/1.58+.5,.392-(p.y-.13)/1.975);u.y+=.004*sin(t*.9);
  vec2 tw=(n2.rg-.5)*(.012+.20*(1.-pres))+w*(.008+.10*(1.-pres));vec2 uf=u+tw;
  float L=0.;if(ex.x>.004)L+=ex.x*casev(uf,0.,0.);if(ex.y>.004)L+=ex.y*casev(uf,1.,0.);if(ex.z>.004)L+=ex.z*casev(uf,2.,0.);if(ex.w>.004)L+=ex.w*casev(uf,3.,0.);
  vec2 g1=(u-vec2(.6362,.3884))*vec2(1.,1.25),g2=(u-vec2(.3638,.3884))*vec2(1.,1.25);vec2 ge=u.x>.5?g1:g2;float de=length(ge*vec2(.8,1.))/.0691;
  float zo=1.-smoothstep(1.0,1.75,de);if(cli>.02)L=mix(L,casev(uf,0.,1.),zo*smoothstep(.0,.85,cli));
  float ov=length((u-vec2(.5,.44))*vec2(2.55,1.75));float bord=1.-smoothstep(.46,.96,ov+(n2.b-.5)*.42);
  float mange=smoothstep(.0,.55,pres*1.25+(n3.r-.5)*.9*(1.-pres)-.12);float vis=bord*mange;vol*=1.-.45*bord*pres;
  /* la barbe : la même fumée, étirée vers le bas */
  float bx=abs(u.x-.5),by=u.y-.735+bx*.55;vec4 nb=bruit(vec2(u.x*1.7+w.x*.5,u.y*.36-t*.011));vec4 nc=bruit(vec2(u.x*4.3+w.y*.4,u.y*.62-t*.017));float barbe=smoothstep(-.03,.10,by+(n3.r-.5)*.07)*(1.-smoothstep(.13,.30,bx+(n2.g-.5)*.16+max(0.,u.y-.8)*.12))*(.30+.70*smoothstep(.32,.72,nb.r*.55+nc.g*.45))*pres;
  float face=L*vis*(.78+.55*vol);
  vec3 c=mix(c1*.10,c1,smoothstep(0.,1.,vol))*(.46+1.1*vol)+c2*pow(vol,3.)*.55;
  c*=1.-.72*vis*(1.-.4*vol);float fa=face*(.66+.25*lue);c+=c2*fa*fa*1.9+mix(c1,c2,.5)*fa*.5;float me=smoothstep(.25,.8,nc.g*.6+nb.b*.4);c=mix(c,mix(c1*.55,c2*(.62+.2*lue),me)*(1.-.35*smoothstep(.0,.30,by)),barbe*.80);
  /* les yeux */
  float s=casev(u,1.,1.),T=cli<0.?mix(.21,.05,-cli):.21+cli*.84;float o=smoothstep(T-.05,T+.06,s)*smoothstep(.05,.45,pres);
  vec2 ic=reg*vec2(.42,.26);vec2 d=(ge/.0691-ic);float ri=length(d)/.60,a=atan(d.y,d.x);
  if(o>.002){float ombre=smoothstep(T-.02,T+.42,s);vec3 sc=mix(c1*.5,vec3(.80,.84,.88),.55)*(.18+.55*ombre)*(1.-.35*length(ge/.0691));
    float fi=bruit(vec2(a*.4775,.10+ri*.07)).r,fj=bruit(vec2(a*1.592,.4)).g;float pu=.40+.16*ent;
    vec3 co=mix(iris*vec3(1.25,1.15,.9),iris*vec3(.55,.30,.16),smoothstep(.35,1.,ri))*(.45+1.15*pow(fi,1.4))*(.75+.5*fj);co+=iris*.9*exp(-8.*(ri-pu)*(ri-pu)*4.)*fi;co*=1.-.85*smoothstep(.86,1.02,ri);co*=smoothstep(pu-.05,pu+.05,ri);co*=(.55+1.25*lue)*(.45+.55*ombre);
    vec3 e=mix(co,sc,smoothstep(.97,1.05,ri));e+=vec3(1.,.97,.9)*(smoothstep(.17,.09,length(ge/.0691-vec2(-.20,-.24)))*.95+smoothstep(.09,.03,length(ge/.0691-vec2(.24,.20)))*.35)*ombre;c=mix(c,e,o);}
  /* leur lueur dans la fumée */
  float ha=exp(-dot(ge,ge)/.0062)*(1.-smoothstep(.3,1.,cli)*.85)*smoothstep(.05,.6,pres);c+=iris*ha*(.10+.55*lue)*(.45+.75*n3.r);
  /* le verre : plus sombre et plus dense au bord, un croissant de lumière en bas */
  float b=pow(r,5.);c*=1.-.72*b;c+=c2*pow(r,9.)*.30*smoothstep(-.2,.9,-v.y)+c1*pow(r,14.)*.5;
  float al=smoothstep(1.,1.-px*2.5,r);al*=.90+.10*vol;gl_FragColor=vec4(c*al,al);}`;
/* humeurs : présence du visage, paupières (-1 grand ouvert, 1 fermé), pupille, lueur, agitation, expression, couleurs */
const hx=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
const HUM={
  dort:{pres:.52,cli:1,ent:.2,lue:.10,agi:0,ex:[1,0,0,0],c1:'#2c479c',c2:'#8fb0e8',iris:'#ffb03a'},
  ecoute:{pres:.86,cli:.06,ent:.25,lue:.42,agi:.1,ex:[1,0,0,0],c1:'#274a9a',c2:'#a9c8f4',iris:'#ffb03a'},
  cherche:{pres:.72,cli:.52,ent:.1,lue:.35,agi:1,ex:[.6,.4,0,0],c1:'#3a3f9e',c2:'#a8b4f6',iris:'#ffb03a'},
  doute:{pres:.95,cli:.40,ent:0,lue:.45,agi:.35,ex:[0,1,0,0],c1:'#4a3a90',c2:'#bda9ee',iris:'#ff9a2e'},
  sent:{pres:.96,cli:-.25,ent:.6,lue:.8,agi:.3,ex:[.35,0,.1,.55],c1:'#1f6a8c',c2:'#a5e4ea',iris:'#ffc247'},
  tue:{pres:1,cli:-.9,ent:1,lue:1.25,agi:.6,ex:[.45,.55,0,0],c1:'#7a1c33',c2:'#f0a08c',iris:'#ffd23c'},
  vu:{pres:1,cli:-1,ent:1,lue:1.4,agi:.8,ex:[0,0,.1,.9],c1:'#8a5a12',c2:'#ffdc96',iris:'#ffe066'},
  gagne:{pres:1,cli:.12,ent:.5,lue:1.05,agi:.4,ex:[0,0,1,0],c1:'#96640f',c2:'#ffdf9e',iris:'#ffd75a'},
  perdu:{pres:.8,cli:.46,ent:0,lue:.18,agi:0,ex:[.5,.5,0,0],c1:'#2b3350',c2:'#8c9ab8',iris:'#c98a3a'}};
for(const k in HUM)for(const c of['c1','c2','iris'])HUM[k][c]=hx(HUM[k][c]);
window.BOULE=(cv,img)=>{const g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'high-performance'});if(!g)return null;const P=compile(g,VS,FS);g.useProgram(P);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'a');const la=g.getAttribLocation(P,'a');g.enableVertexAttribArray(la);g.vertexAttribPointer(la,2,g.FLOAT,false,0,0);
  const U={};for(const n of['t','pres','cli','ent','lue','agi','ex','reg','c1','c2','iris','px','B','V'])U[n]=g.getUniformLocation(P,n);
  const tex=(u,s)=>{g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,g.createTexture());s();g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)};
  tex(0,()=>{g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,256,0,g.RGBA,g.UNSIGNED_BYTE,nuage());g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.REPEAT)});
  tex(1,()=>{g.texImage2D(g.TEXTURE_2D,0,g.LUMINANCE,g.LUMINANCE,g.UNSIGNED_BYTE,img);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)});g.uniform1i(U.B,0);g.uniform1i(U.V,1);
  let H=HUM.dort,nom='dort',E={...H,ex:[...H.ex],c1:[...H.c1],c2:[...H.c2],iris:[...H.iris]},reg=[0,0],but=[0,0],T=Math.random()*90,clin=0,proch=2,sac=0;
  return{HUM,get nom(){return nom},humeur(n){if(HUM[n]){nom=n;H=HUM[n]}},regarde(x,y){but=[Math.max(-1,Math.min(1,x)),Math.max(-1,Math.min(1,y))];sac=1.6},cligne(){clin=.26},
    taille(n){n=Math.round(n);if(cv.width!==n){cv.width=cv.height=n}},get libre(){return g.isContextLost()},E,
    image(dt){dt=Math.min(dt,.12);T+=dt*(1+E.agi*1.6);const k=1-Math.exp(-dt*3.4),kv=1-Math.exp(-dt*7);for(const x of['pres','ent','lue','agi'])E[x]+=(H[x]-E[x])*k;E.cli+=(H.cli-E.cli)*kv;for(let i=0;i<4;i++)E.ex[i]+=(H.ex[i]-E.ex[i])*k*1.3;for(const c of['c1','c2','iris'])for(let i=0;i<3;i++)E[c][i]+=(H[c][i]-E[c][i])*k;
      /* des regards et des clignements, comme quelqu'un */
      sac-=dt;if(sac<0){sac=.8+Math.random()*2.6;but=nom==='cherche'?[Math.random()*2-1,-.5-Math.random()*.5]:nom==='perdu'?[Math.random()*.4-.2,.8]:[(Math.random()-.5)*.55,(Math.random()-.35)*.45]}const kr=1-Math.exp(-dt*16);reg[0]+=(but[0]-reg[0])*kr;reg[1]+=(but[1]-reg[1])*kr;
      proch-=dt;if(proch<0){proch=2+Math.random()*4.5;clin=.24}clin=Math.max(0,clin-dt);const c=clin>0?Math.sin(Math.PI*(1-clin/.25)):0,cl=E.cli+(1-E.cli)*Math.max(0,c);
      g.viewport(0,0,cv.width,cv.height);g.uniform1f(U.t,T);g.uniform1f(U.pres,E.pres);g.uniform1f(U.cli,cl);g.uniform1f(U.ent,E.ent);g.uniform1f(U.lue,E.lue);g.uniform1f(U.agi,E.agi);g.uniform4fv(U.ex,E.ex);g.uniform2f(U.reg,reg[0],reg[1]);g.uniform3fv(U.c1,E.c1);g.uniform3fv(U.c2,E.c2);g.uniform3fv(U.iris,E.iris);g.uniform1f(U.px,1/cv.width);g.drawArrays(g.TRIANGLES,0,3)}}};
/* ---------- le ciel */
const VC=`attribute vec4 a;attribute float e;uniform vec2 ech;uniform float t,dp,gi,gp;uniform vec2 but;varying float al;varying vec3 co;varying float gr;void main(){vec2 p=a.xy;float s=a.z,sc=.72+.28*sin(t*(.5+a.w*2.2)+a.w*40.);float G=step(abs(gi-a.w),.0000001)*step(0.,gi);
  al=e*sc*(.35+.65*fract(a.w*77.));gr=0.;vec3 c=mix(vec3(.72,.82,1.),vec3(1.,.86,.66),fract(a.w*13.7));co=c;float ps=s*dp*(.6+.9*e);
  if(G>.5){p=mix(p,but,gp*gp);al=1.;ps=dp*mix(9.,30.,smoothstep(0.,.5,gp))*(1.-.6*gp);co=vec3(1.,.9,.6);gr=1.;}
  gl_Position=vec4(p*ech,0.,1.);gl_PointSize=max(1.,ps);}`;
const FC=`precision mediump float;varying float al,gr;varying vec3 co;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);float k=exp(-r*(gr>.5?5.:3.2))*(1.-smoothstep(.6,1.,r));k+=gr*max(0.,1.-abs(d.x)*14.)*(1.-abs(d.y))*.8+gr*max(0.,1.-abs(d.y)*14.)*(1.-abs(d.x))*.8;gl_FragColor=vec4(co*k*al,0.);}`;
window.CIEL=(cv,N)=>{const g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)return null;const P=compile(g,VC,FC);g.useProgram(P);const A=new Float32Array(N*4),e=new Float32Array(N).fill(1),but=new Float32Array(N).fill(1);
  /* une voie lactée en travers, le reste semé */
  let s=20261231;const al=()=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);return((s^s>>>14)>>>0)/4294967296};
  for(let i=0;i<N;i++){let x,y;if(al()<.55){const u=al()*2.4-1.2,d=(al()+al()+al()-1.5)*.62;x=u-d*.25;y=.28+u*.42+d}else{x=al()*2-1;y=al()*2-1}if(y<-.75)y=-.75+al()*1.7;A.set([Math.max(-1,Math.min(1,x)),Math.max(-1,Math.min(1,y)),1.5+Math.pow(al(),7)*4.5,(i+.5)/N],i*4)}
  const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,A,g.STATIC_DRAW);const la=g.getAttribLocation(P,'a'),le=g.getAttribLocation(P,'e');g.enableVertexAttribArray(la);g.vertexAttribPointer(la,4,g.FLOAT,false,0,0);const c=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,c);g.bufferData(g.ARRAY_BUFFER,e,g.DYNAMIC_DRAW);g.enableVertexAttribArray(le);g.vertexAttribPointer(le,1,g.FLOAT,false,0,0);
  const U={};for(const n of['ech','t','dp','gi','gp','but'])U[n]=g.getUniformLocation(P,n);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);let gi=-1,gp=0,T=0,bouge=0,centre=[0,0];
  return{taille(w,h,dp,cx,cy){cv.width=Math.round(w*dp);cv.height=Math.round(h*dp);this.dp=dp;centre=[cx/w*2-1,1-cy/h*2]},dp:1,
    /* w : poids de chacun, 1 pour le plus probable. Rend le nombre d'étoiles encore allumées */
    poids(w){let n=0;for(let i=0;i<N;i++){const l=Math.log2(w[i]+1e-9),v=Math.max(0,Math.min(1,(l+6.2)/5));but[i]=v*v*(3-2*v);if(l>-5.4)n++}bouge=2.2;return n},
    gagnante(i){gi=i;gp=0},get chute(){return gi<0?0:gp},
    image(dt){dt=Math.min(dt,.12);T+=dt;if(bouge>0){bouge-=dt;const k=1-Math.exp(-dt*2.6);for(let i=0;i<N;i++)e[i]+=(but[i]-e[i])*k;g.bufferSubData(g.ARRAY_BUFFER,0,e)}if(gi>=0&&gp<1)gp=Math.min(1,gp+dt/1.5);
      g.viewport(0,0,cv.width,cv.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.uniform2f(U.ech,1,1);g.uniform1f(U.t,T);g.uniform1f(U.dp,this.dp);g.uniform1f(U.gi,gi<0?-1:(gi+.5)/N);g.uniform1f(U.gp,gp);g.uniform2f(U.but,centre[0],centre[1]);g.drawArrays(g.POINTS,0,N)}}};
})();
