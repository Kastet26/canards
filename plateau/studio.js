/* Le studio de télévision : trois plans calculés d'avance (outils/studio.py), un par groupe de lumières, en niveaux de gris.
   Le programme les additionne en direct dans la carte graphique, chacun avec sa couleur et sa force : les éclairages changent comme sur un vrai plateau,
   le mur d'écran se reflète dans le sol laqué, et des faisceaux balaient la fumée. Le contenu du mur est dessiné par ecran.js, par-dessus.
   STUDIO.plan('face'|'large'|'finale') ; STUDIO.lumiere(nom, durée) ; STUDIO.eclair(couleur, force) ; STUDIO.cuves(gauche, droite) */
const STUDIO=(()=>{
const cv=document.getElementById('scene'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const GROUPES={face:['amb','led','mur','dos','face','pub'],large:['amb','led','mur','dos','face','pub'],finale:['amb','led','mur','dos','face','cuveG','cuveD']},IMG=.75; // hauteur / largeur des images
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
/* ambiances : couleur et force de chaque groupe, puis les faisceaux [couleurs, force, mouvement] */
const A={
 attente:{amb:['#3a55c8',.9],led:['#ffb648',.6],mur:1,dos:['#4a6cff',1.1],face:['#ffd9a0',.35],pub:['#ff9a4a',.25],f:[['#5b7dff','#ffb648'],.55,'lent']},
 generique:{amb:['#2a3fae',.8],led:['#ffc24d',1],mur:1.1,dos:['#6f8cff',1.7],face:['#ffe2b0',.9],pub:['#ffb060',.8],f:[['#ffffff','#ffc24d','#5b7dff'],1.3,'balaye']},
 m1:{amb:['#2c49c4',.75],led:['#ffb648',.8],mur:1,dos:['#3f7bff',1.35],face:['#ffd9a0',.4],pub:['#5b7dff',.25],f:[['#3f7bff','#ffb648'],.5,'lent']},
 m2:{amb:['#5a1a2c',.8],led:['#ff4a3a',.85],mur:1,dos:['#ff3b30',1.2],face:['#ffd0a8',.4],pub:['#ff3b30',.2],f:[['#ff3b30','#ff9a5a'],.5,'croise']},
 m3:{amb:['#0d4a6a',.8],led:['#5be4ff',1],mur:1.05,dos:['#22c8ff',1.6],face:['#e8fbff',.4],pub:['#22c8ff',.4],f:[['#22d3ff','#ffffff'],1,'nerveux']},
 m4:{amb:['#0c4a3c',.85],led:['#ffcf5a',.7],mur:1,dos:['#23d18b',1.15],face:['#fff0c8',.4],pub:['#23d18b',.2],f:[['#23d18b','#ffcf5a'],.5,'lent']},
 m5:{amb:['#3a1a72',.85],led:['#ffb648',.6],mur:1,dos:['#9a4dff',1.25],face:['#ffd0e8',.35],pub:['#9a4dff',.2],f:[['#b265ff','#ff6ad0'],.45,'croise']},
 finale:{amb:['#2a1a3e',.6],led:['#ffd9a0',.55],mur:.95,dos:['#ffffff',.55],face:['#ffd9b0',.55],pub:['#ff5a2a',.2],f:[['#ff5038','#4a8cff'],.65,'duel']},
 suspense:{amb:['#1a2458',.35],led:['#8aa0ff',.18],mur:.75,dos:['#3a55c8',.35],face:['#ffffff',.3],pub:['#3a55c8',.05],f:[['#ffffff'],.7,'centre']},
 bon:{amb:['#2c6a4a',.9],led:['#8dffb0',1.1],mur:1.1,dos:['#3dff9a',1.7],face:['#fff4d0',.8],pub:['#ffdf9a',.7],f:[['#5dffa8','#ffd76a'],1,'balaye']},
 faux:{amb:['#4a1212',.55],led:['#ff3a2a',.6],mur:.8,dos:['#c81e1e',.8],face:['#ffb0a0',.25],pub:['#c81e1e',.12],f:[['#ff3a2a'],.4,'tombe']},
 fete:{amb:['#6a4a1a',.9],led:['#ffd76a',1.2],mur:1.1,dos:['#ffb23d',1.9],face:['#fff0c8',1.1],pub:['#ffc070',1.2],f:[['#ffd76a','#ff5a8a','#5bc8ff','#ffffff'],1.4,'folie']}};
const etat={nom:'attente',plan:'large',pret:false,c:{},f:null,ecl:[1,1,1],eclF:0,zoom:1,zoomV:1,zT:0,cuves:[0,0],cv:[0,0],secousse:0};
const T={},INFO={};let prog=null,U={},texMur=null,VAO=null;
const VS=`#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS=`#version 300 es
precision highp float;in vec2 q;out vec4 o;
uniform sampler2D g0,g1,g2,g3,g4,g5,g6,tm,ms;uniform vec3 c0,c1,c3,c4,c5,c6;uniform float fm,nb,tps,ecl;uniform vec3 eclC;
uniform vec2 res;uniform vec4 vue;uniform vec4 mur,ban;uniform vec2 sol;uniform vec4 fx[14];uniform vec4 fc[14];uniform int nf;uniform vec2 niv,niA;uniform vec4 cu0,cu1;uniform float fin;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.6+n(p*2.1+7.)*.3+n(p*4.3+3.)*.1;}
float L(sampler2D s,vec2 u){float v=texture(s,u).r;return v*v*(v*.3+.7);}
vec3 lin(vec3 c){return c*c;}
vec3 dalle(vec2 u,float l){return lin(textureLod(tm,vec2(clamp(u.x,.004,.996),clamp(u.y,.004,.996)*.82),l).rgb);}
vec3 bande(vec2 u,float l){return lin(textureLod(tm,vec2(clamp(u.x,.004,.996),.86+clamp(u.y,.03,.97)*.14),l).rgb);}
vec3 liquide(vec2 u,vec4 r,float nv,float ag,vec3 col){vec2 k=(u-r.xy)/(r.zw-r.xy);float x=k.x*2.-1.;if(abs(x)>1.||k.y<-.06||k.y>1.06)return vec3(0);
  float R=sqrt(max(0.,1.-x*x)),y=1.-k.y,w=sin(x*5.+tps*4.)*.006+sin(x*11.-tps*7.)*.004;w*=1.+ag*5.;float ha=nv+w*step(.01,nv);
  /* l'œil est à mi-hauteur : sous lui on voit la surface du dessus, au-dessus de lui le bord avant la cache */
  float ss=.033*(1.-ha/.396)*R,av=ha-ss,m=smoothstep(av+.004,av-.004,y)*step(-.031*R,y),su=ss>0.?smoothstep(ha+ss+.003,ha+ss-.003,y)*step(av,y):0.;
  float b=0.;for(int i=0;i<3;i++){float f=float(i);vec2 g=vec2(x*(5.+f*3.)+sin(y*14.+tps*2.+f)*.25,(y*2.6-tps*(.16+.09*f)*(1.+ag*2.))*(5.+f*3.));vec2 ii=floor(g),ff=fract(g)-.5;float r0=h(ii+f*17.);ff+=vec2(r0-.5,fract(r0*7.)-.5)*.5;float d=length(ff);b+=smoothstep(.16*r0+.03,.02,d)*step(.45,r0)*.8;}
  float nu=fb(vec2(x*2.2+tps*.2,y*5.-tps*(.35+ag)));vec3 c=col*(.28+.75*R)*(.55+.75*nu)*(1.05-.35*y);c+=col*1.4*b*R*.6+vec3(1.)*b*.16*R;c+=(col+.25)*exp(-abs(y-av)*70.)*.8*R;
  c=c*m+(col*1.1+.18)*su;m=1.;
  float refl=exp(-pow((x+.62)*7.,2.))*.35+exp(-pow((x-.74)*12.,2.))*.22;return c*step(.004,nv)+vec3(refl)*.10*step(0.,y)*step(y,1.);}
void main(){vec2 s=vec2(q.x,1.-q.y),u=(s-vue.xy)/vue.zw;vec2 bo=smoothstep(vec2(-.002),vec2(.10,.05),u)*smoothstep(vec2(1.002),vec2(.90,.93),u);float bord=(vue.x>.001?bo.x:1.)*(vue.y>.001?smoothstep(-.002,.10,u.y):1.)*(vue.y+vue.w<.999?smoothstep(1.002,.88,u.y):1.);
  vec2 t=clamp(u,vec2(.001),vec2(.999));vec3 c=L(g0,t)*c0+L(g1,t)*c1+L(g3,t)*c3+L(g4,t)*c4+L(g5,t)*c5;if(nb>6.5)c+=L(g6,t)*c6;
  /* le mur d'écran éclaire le studio, et se reflète dans le sol */
  float gm=L(g2,t)*fm;vec2 mu=(t-mur.xy)/(mur.zw-mur.xy);vec3 lm;
  if(t.y>sol.x){float a=(t.y-sol.x)/(1.-sol.x),vb=2.*sol.x-t.y;vec2 ub=vec2((t.x-ban.x)/(ban.z-ban.x),(vb-ban.y)/(ban.w-ban.y));vec2 um=vec2(mu.x,(2.*sol.y-t.y-mur.y)/(mur.w-mur.y));lm=vec3(0);
    float li=1.6+a*7.;for(int i=-2;i<3;i++){float d=float(i)*(.012+a*.05);vec2 x=ub+vec2(0.,d*2.);vec3 k=x.y>0.?(x.y<1.?bande(x,li*.7):vec3(0)):vec3(0);vec2 y=um+vec2(0.,d);if(x.y<=0.&&y.y<1.)k=dalle(y,li);lm+=k*.2;}
    float hors=smoothstep(.0,.05,max(ub.x-1.,-ub.x));lm=mix(lm,dalle(vec2(mu.x,.6),7.),hors)*1.5+dalle(vec2(.5),8.)*.12;}
  else lm=dalle(mu,6.8)*.8+dalle(vec2(.5),9.)*.5;
  c+=gm*lm*1.9;
  float dm=step(mur.x,t.x)*step(t.x,mur.z)*step(mur.y,t.y)*step(t.y,mur.w);
  /* halo du mur dans la fumée */
  vec2 e=max(max(mur.xy-t,t-mur.zw),0.)*vec2(1.,.75);c+=dalle(mu,7.5)*exp(-length(e)*16.)*.10*(1.-dm);
  /* les cuves de la finale */
  if(fin>.5){float m=1.-texture(ms,t).r;c+=liquide(t,cu0,niv.x,niA.x,vec3(1.,.10,.035))*m+liquide(t,cu1,niv.y,niA.y,vec3(.05,.28,1.))*m;}
  /* les faisceaux */
  vec2 a=u*vec2(1.,.75);float fu=.55+.75*fb(vec2(a.x*5.-tps*.05,a.y*6.+tps*.03));vec3 F=vec3(0);
  for(int i=0;i<14;i++){if(i>=nf)break;vec2 d=a-fx[i].xy,k=vec2(sin(fx[i].z),cos(fx[i].z));float al=dot(d,k),pe=abs(dot(d,vec2(k.y,-k.x)));vec3 fi=fc[i].rgb*fc[i].a;F+=fi*(exp(-dot(d,d)*1.5e4)*2.2+exp(-length(d)*52.)*.26);if(al<=0.)continue;
    float w=.004+al*fx[i].w;float v=exp(-pow(pe/w,2.)*1.6)*(.004/w*.75+.10)*exp(-al*1.9);F+=fi*v*fu*2.1*smoothstep(0.,.006,al);}
  c+=F*(1.-dm*.94)*(t.y>sol.x?exp(-(t.y-sol.x)*7.):1.);
  c+=eclC*ecl*(.05+gm*.0+L(g3,t)*.8+L(g0,t)*.5);
  c*=bord;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));
  vec2 vg=s-.5;c*=1.-dot(vg,vg)*.55;c+=(h(q*res+fract(tps)*97.)-.5)*.012;o=vec4(c,1.);}`;
function shader(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error('Studio : '+gl.getShaderInfoLog(o));return o}
function texture(im,mip){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(im)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,im);
  for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
const image=u=>new Promise((ok,non)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>non(new Error('image absente : '+u));i.src=u});
const NT=512,mini=document.createElement('canvas');mini.width=mini.height=NT;const mc=mini.getContext('2d',{alpha:false});
async function charge(){
  Object.assign(INFO,window.SCENE||{});if(!gl)return false;
  prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,VS));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(prog,0,'p');gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('Studio : '+gl.getProgramInfoLog(prog));
  const nu=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);for(let i=0;i<nu;i++){const a=gl.getActiveUniform(prog,i).name;U[a.replace('[0]','')]=gl.getUniformLocation(prog,a)}
  VAO=gl.createVertexArray();gl.bindVertexArray(VAO);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  texMur=texture(null,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,NT,NT,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.generateMipmap(gl.TEXTURE_2D);
  const un=async p=>{T[p]=await Promise.all(GROUPES[p].map(async g=>texture(await image('img/'+p+'-'+g+'.webp'))));if(p==='finale')T.masque=texture(await image('img/finale-masque.webp'))};
  await un('large');etat.pret=true;await un('face');await un('finale');return true}
/* où tombe l'image dans la fenêtre : la bande 16/9 remplit la largeur ; une fenêtre plus haute montre davantage de plafond et de sol */
function cadre(W,H){const r=H/W;let w=1,z=1;if(r<.5625)w=r/.5625;else if(etat.plan!=='finale')z=1+clamp((r-.5625)*.32,0,.1);w*=z*etat.zoom;const h=w*IMG/r,I=INFO[etat.plan],fx=.5,fy=I?(I.mur[1]+I.mur[3])/2:.5,base=.5,y0=base-h/2+(etat.zoom-1)*h/etat.zoom*(.5-fy);return[.5-w*fx,y0,w,h]}
const dans=(v,r,W,H)=>[(v[0]+r[0]*v[2])*W,(v[1]+r[1]*v[3])*H,(r[2]-r[0])*v[2]*W,(r[3]-r[1])*v[3]*H];
function geometrie(W,H){const v=cadre(W,H),I=INFO[etat.plan];return{v,mur:dans(v,I.mur,W,H),ban:dans(v,I.bandeau,W,H),cuves:(I.cuves||[]).map(r=>dans(v,r,W,H)),plaques:(I.plaques||[]).map(r=>dans(v,r,W,H)),sol:(v[1]+I.sol*v[3])*H}}
/* passage doux d'une ambiance à l'autre */
function cible(nom){const a=A[nom],o={};for(const g of['amb','led','dos','face','pub']){const k=hex(a[g][0]);o[g]=k.map(v=>v*a[g][1])}o.mur=a.mur;o.ff=a.f[1];return o}
etat.c=cible('attente');
function lumiere(nom,vite=2.6){if(!A[nom])return;etat.nom=nom;etat.vite=vite;maison(nom)}
/* les lampes de la maison (lib/lumieres.js) suivent les projecteurs du studio */
function maison(nom){const L=window.LUM;if(!L)return;if(nom==='bon')L.signe('bravo');else if(nom==='faux')L.signe('erreur');else if(nom==='suspense')L.ambiance('sombre');else if(nom==='fete'||nom==='finale')L.ambiance('or');else L.auto()}
function bouge(dt){const k=1-Math.exp(-dt*(etat.vite||2.6)),b=cible(etat.nom),c=etat.c;for(const g of['amb','led','dos','face','pub'])for(let i=0;i<3;i++)c[g][i]=mix(c[g][i],b[g][i],k);c.mur=mix(c.mur,b.mur,k);c.ff=mix(c.ff,b.ff,k);
  etat.eclF*=Math.exp(-dt*3.2);etat.zoom=mix(etat.zoom,etat.zoomV,1-Math.exp(-dt*1.1));for(let i=0;i<2;i++)etat.cv[i]=mix(etat.cv[i],etat.cuves[i],1-Math.exp(-dt*3))}
const FX=new Float32Array(56),FC=new Float32Array(56);
function faisceaux(t){const a=A[etat.nom].f,I=INFO[etat.plan],cols=a[0].map(hex),m=a[2];let P=(I.lyres||[]).filter(p=>p[1]>.0&&p[0]>.02&&p[0]<.98);if(P.length>14){const pas=P.length/14;P=[...Array(14)].map((_,i)=>P[i*pas|0])}
  P.forEach((p,i)=>{const x=(p[0]-.5)*2,s=i%2?1:-1;let an=0,w=.05,f=1,k=i;
    if(m==='lent')an=-x*.35+Math.sin(t*.32+i*1.3)*.32;else if(m==='balaye')an=Math.sin(t*1.25+i*.42)*.75;else if(m==='croise')an=-x*.75+Math.sin(t*.55+i)*.16*s;
    else if(m==='nerveux'){an=Math.sin(t*3.1+i*2.1)*.55;f=.55+.45*Math.sin(t*9+i*2.6)}else if(m==='duel'){an=-x*.25+Math.sin(t*.9+i)*.2;k=x<0?0:1}
    else if(m==='centre'){an=-Math.atan2(p[0]-.5,.62-p[1]*.75);w=.035;f=.8+.2*Math.sin(t*2+i)}else if(m==='tombe'){an=-x*.1;f=.6}else{an=Math.sin(t*2+i*.9)*.8;f=.65+.35*Math.sin(t*6+i*1.9);k=i+Math.floor(t*2)}
    const col=cols[k%cols.length];FX.set([p[0],p[1]*.75,an,w],i*4);FC.set([col[0],col[1],col[2],etat.c.ff*f*.62],i*4)});return P.length}
let derMini=0,dernier=0;
function dessine(t,hud){const W=innerWidth,H=innerHeight,dt=Math.min(.1,t-dernier||.016);dernier=t;bouge(dt);
  if(!gl||!etat.pret||!T[etat.plan]){return}
  const e=Math.min(1,1600/W)*(window.__banc?.6:1),w=Math.round(W*e),h=Math.round(H*e);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const I=INFO[etat.plan],G=GROUPES[etat.plan],v=cadre(W,H),E=I.ech,c=etat.c;gl.viewport(0,0,w,h);gl.useProgram(prog);gl.bindVertexArray(VAO);
  if(hud&&t-derMini>.045){derMini=t;const g=geometrie(hud.width,hud.height);mc.fillStyle='#000';mc.fillRect(0,0,NT,NT);try{mc.drawImage(hud,g.mur[0],g.mur[1],g.mur[2],g.mur[3],0,0,NT,NT*.82);mc.drawImage(hud,g.ban[0],g.ban[1],g.ban[2],g.ban[3],0,NT*.86,NT,NT*.14)}catch(x){}
    gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,texMur);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,mini);gl.generateMipmap(gl.TEXTURE_2D)}
  G.forEach((g,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T[etat.plan][i]);gl.uniform1i(U['g'+i],i)});if(G.length<7){gl.uniform1i(U.g6,0)}
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,texMur);gl.uniform1i(U.tm,7);gl.uniform1i(U.ms,8);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,T.masque||texMur);
  const fin=etat.plan==='finale',k3=(o,m)=>o.map(x=>x*m);
  gl.uniform3fv(U.c0,k3(c.amb,E.amb*2.2));gl.uniform3fv(U.c1,k3(c.led,E.led*.9));gl.uniform3fv(U.c3,k3(c.dos,E.dos*1.25));gl.uniform3fv(U.c4,k3(c.face,E.face));
  if(fin){gl.uniform3fv(U.c5,k3([1,.10,.04],E.cuveG*(.05+etat.cv[0]*1.1)));gl.uniform3fv(U.c6,k3([.06,.28,1],E.cuveD*(.05+etat.cv[1]*1.1)))}else gl.uniform3fv(U.c5,k3(c.pub,E.pub*1.1));
  gl.uniform1f(U.fm,E.mur*c.mur);gl.uniform1f(U.nb,G.length);gl.uniform1f(U.tps,t%1000);gl.uniform1f(U.ecl,etat.eclF);gl.uniform3fv(U.eclC,etat.ecl);gl.uniform2f(U.res,w,h);
  const sx=etat.secousse*Math.sin(t*61)*.004,sy=etat.secousse*Math.cos(t*53)*.006;etat.secousse*=Math.exp(-dt*2.4);gl.uniform4f(U.vue,v[0]+sx,v[1]+sy,v[2],v[3]);gl.uniform4fv(U.mur,I.mur);gl.uniform4fv(U.ban,I.bandeau);gl.uniform2f(U.sol,I.sol,I.mur[3]+(I.mur[3]-I.mur[1])*.24);
  const n=faisceaux(t);gl.uniform4fv(U.fx,FX);gl.uniform4fv(U.fc,FC);gl.uniform1i(U.nf,n);gl.uniform1f(U.fin,fin?1:0);if(fin){gl.uniform4fv(U.cu0,I.cuves[0]);gl.uniform4fv(U.cu1,I.cuves[1]);gl.uniform2f(U.niv,etat.cv[0]*.97,etat.cv[1]*.97);gl.uniform2f(U.niA,clamp((etat.cv[0]-.5)*2,0,1),clamp((etat.cv[1]-.5)*2,0,1))}
  gl.drawArrays(gl.TRIANGLES,0,3)}
return{charge,dessine,geometrie,lumiere,etat,A,plan(p){if(T[p]&&etat.plan!==p){etat.plan=p;etat.zoom=1.05;etat.zoomV=1}},zoom(z){etat.zoomV=z},eclair(col,f=1){etat.ecl=hex(col);etat.eclF=f;if(window.LUM&&f>=.5&&/^#[0-9a-f]{6}$/i.test(col))LUM.signe([{c:col,l:1,f:.25,d:.45}])},cuves(a,b){etat.cuves=[clamp(a,0,1),clamp(b,0,1)]},secoue(f=1){etat.secousse=f},possible:()=>!!gl,charges:()=>Object.keys(T)}
})();
