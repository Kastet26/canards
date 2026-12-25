/* Le bazar de minuit : la boutique. Une seule image calculée d'avance (outils/boutique.py), en quatre lumières séparées :
   amb (les lampes de la boutique), spot (le projecteur du présentoir), lune (le bleu de la nuit), ens (la lueur de l'enseigne, blanche, teintée ici).
   La carte graphique les additionne à chaque instant, chacune avec sa couleur et sa force, puis pose l'objet du moment sur le velours.
   BOUTIQUE.lumiere(nom, vitesse) ; BOUTIQUE.vue({cx,cy,z,sx,sy}) ; BOUTIQUE.objet(image ou null) ; BOUTIQUE.place(u,v) -> pixels de l'écran */
const BOUTIQUE=(()=>{
const cv=document.getElementById('scene'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const GR=['amb','spot','lune','ens'],IMG=9/16,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
/* ambiances : [couleur, force] de chaque lumière */
const A={
 attente:{amb:['#ffe9d0',.8],spot:['#ffffff',.45],lune:['#ffffff',.8],ens:['#2ec4a6',.2]},
 noir:{amb:['#ffe0c0',.16],spot:['#ffffff',0],lune:['#ffffff',.55],ens:['#2ec4a6',.04]},
 objet:{amb:['#ffe6cc',.5],spot:['#ffffff',1],lune:['#ffffff',.6],ens:['#2ec4a6',.26]},
 suspense:{amb:['#ffd9b8',.2],spot:['#ffffff',1.1],lune:['#ffffff',.5],ens:['#2ec4a6',.07]},
 bon:{amb:['#fff0d0',.85],spot:['#fff6e0',1.1],lune:['#ffffff',.4],ens:['#ffc44d',.5]},
 trop:{amb:['#ffb0a0',.3],spot:['#ffd0c8',.85],lune:['#ffffff',.3],ens:['#ff3a2a',.42]},
 salle:{amb:['#ffe6cc',.42],spot:['#ffffff',.12],lune:['#ffffff',.6],ens:['#2ec4a6',.3]},
 fete:{amb:['#fff0d0',1],spot:['#fff6e0',.9],lune:['#ffffff',.5],ens:['#ffc44d',.7]}};
const etat={nom:'attente',vite:2.5,c:null,accent:'#2ec4a6',pret:false,vue:{cx:.5,cy:.5,z:1,sx:.5,sy:.5},vc:{cx:.5,cy:.5,z:1,sx:.5,sy:.5},ob:null,obA:0,obV:0,ecl:[1,1,1],eclF:0,secousse:0};
let prog=null,U={},T=[],texOb=null,VAO=null,INFO={},dernier=0,rect=[0,0,1,1];
const VS=`#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS=`#version 300 es
precision highp float;in vec2 q;out vec4 o;
uniform sampler2D g0,g1,g2,g3,ob;uniform vec3 c0,c1,c2,c3,obK,eclC;uniform vec4 vue,rect;uniform vec2 res,pied;uniform float obA,pla,tps,ecl,fsc;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 D(sampler2D s,vec2 u){return pow(texture(s,u).rgb,vec3(2.2))*pla;}
vec3 ton(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}
void main(){vec2 s=vec2(q.x,1.-q.y),u=clamp((s-vue.xy)/vue.zw,vec2(.0005),vec2(.9995));
  vec3 c=D(g0,u)*c0+D(g1,u)*c1+D(g2,u)*c2+D(g3,u)*c3;
  /* le faisceau du projecteur dans la poussière */
  vec2 a=vec2((u.x-pied.x)*1.7778,u.y-pied.y),ap=vec2(.085,-.86);float al=clamp(dot(a-ap,-ap)/dot(ap,ap),0.,1.),pe=length(a-ap-(-ap)*al),w=.012+al*.085;
  float f=exp(-pow(pe/w,2.)*1.5)*(.35+.65*n(vec2(u.x*7.-tps*.03,u.y*9.+tps*.05)))*smoothstep(0.,.25,al)*(1.-.55*al)*step(u.y,pied.y+.02);c+=c1*f*fsc;
  c+=eclC*ecl*(D(g0,u)*.6+D(g1,u)*.5+.02);
  c=ton(c);
  vec2 r=(u-rect.xy)/(rect.zw-rect.xy);if(obA>.001&&r.x>0.&&r.x<1.&&r.y>0.&&r.y<1.){vec4 sp=texture(ob,r);vec3 sc=pow(pow(sp.rgb,vec3(2.2))*obK,vec3(.4545));c=mix(c,sc,sp.a*obA);}
  vec2 vg=s-.5;c*=1.-dot(vg,vg)*.5;c+=(h(q*res+fract(tps)*97.)-.5)*.012;o=vec4(c,1.);}`;
function shader(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error('Boutique : '+gl.getShaderInfoLog(o));return o}
function texture(im){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);if(im)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
const image=u=>new Promise((ok,non)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>non(new Error('image absente : '+u));i.src=u});
async function charge(){Object.assign(INFO,window.SCENE||{});rect=INFO.rect||rect;if(!gl)return false;
  prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,VS));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(prog,0,'p');gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('Boutique : '+gl.getProgramInfoLog(prog));
  const nu=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);for(let i=0;i<nu;i++){const a=gl.getActiveUniform(prog,i).name;U[a]=gl.getUniformLocation(prog,a)}
  VAO=gl.createVertexArray();gl.bindVertexArray(VAO);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  texOb=texture(null);const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  T=await Promise.all(GR.map(async g=>{let im=await image('img/boutique-'+g+'.webp');if(im.naturalWidth>max){const k=document.createElement('canvas');k.width=max;k.height=Math.round(max*IMG);k.getContext('2d').drawImage(im,0,0,k.width,k.height);im=k}return texture(im)}));etat.pret=true;return true}
/* où tombe l'image dans la fenêtre : elle la couvre toujours ; z = grossissement, (cx,cy) = le point de la boutique amené en (sx,sy) de l'écran */
function cadre(W,H,v=etat.vc){const r=H/W;let w=1,h=IMG/r;if(h<1){w=1/h;h=1}w*=v.z;h*=v.z;return[clamp(v.sx-v.cx*w,1-w,0),clamp(v.sy-v.cy*h,1-h,0),w,h]}
function place(u,v,W=innerWidth,H=innerHeight){const c=cadre(W,H);return[(c[0]+u*c[2])*W,(c[1]+v*c[3])*H]}
const echelle=(W=innerWidth)=>cadre(W,innerHeight)[2]*W;       // largeur de l'image entière, en pixels d'écran
function cible(nom){const a=A[nom],o={};for(const g of GR){const k=hex(g==='ens'?etat.accent:a[g][0]);o[g]=k.map(v=>v*a[g][1])}o.f=a.spot[1];o.a=a.amb[1];return o}
etat.c=cible('attente');
function lumiere(nom,vite=2.5){if(A[nom]){etat.nom=nom;etat.vite=vite}}
function bouge(dt){const k=1-Math.exp(-dt*etat.vite),b=cible(etat.nom),c=etat.c;for(const g of GR)for(let i=0;i<3;i++)c[g][i]=mix(c[g][i],b[g][i],k);c.f=mix(c.f,b.f,k);c.a=mix(c.a,b.a,k);
  const kv=1-Math.exp(-dt*2.2);for(const x in etat.vue)etat.vc[x]=mix(etat.vc[x],etat.vue[x],kv);
  etat.obA=clamp(etat.obA+dt*(etat.obV>0?2.2:-3.2),0,1);etat.eclF*=Math.exp(-dt*3);etat.secousse*=Math.exp(-dt*3)}
function dessine(t){const W=innerWidth,H=innerHeight,dt=Math.min(.1,t-dernier||.016);dernier=t;bouge(dt);if(!gl||!etat.pret)return;
  const e=Math.min(1,1920/W)*(window.__banc?.6:1),w=Math.round(W*e),h=Math.round(H*e);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const c=etat.c,v=cadre(W,H),sx=etat.secousse*Math.sin(t*61)*.004,sy=etat.secousse*Math.cos(t*53)*.005;gl.viewport(0,0,w,h);gl.useProgram(prog);gl.bindVertexArray(VAO);
  T.forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(U['g'+i],i)});gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,texOb);gl.uniform1i(U.ob,4);
  GR.forEach((g,i)=>gl.uniform3fv(U['c'+i],c[g]));gl.uniform1f(U.pla,INFO.plafond||4);gl.uniform4f(U.vue,v[0]+sx,v[1]+sy,v[2],v[3]);gl.uniform4fv(U.rect,rect);gl.uniform2fv(U.pied,INFO.pied||[.5,.69]);gl.uniform2f(U.res,w,h);gl.uniform1f(U.tps,t%1000);
  const k=.3*c.a/.5+.7*c.f;gl.uniform3f(U.obK,k,k,k);gl.uniform1f(U.obA,etat.ob?etat.obA:0);gl.uniform1f(U.fsc,.05);gl.uniform1f(U.ecl,etat.eclF);gl.uniform3fv(U.eclC,etat.ecl);gl.drawArrays(gl.TRIANGLES,0,3)}
/* l'objet posé sur le présentoir : une image du catalogue, ou rien */
function objet(im){if(!gl)return;if(!im){etat.obV=0;return}if(etat.ob!==im){etat.ob=im;etat.obA=0;gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,texOb);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)}etat.obV=1}
return{charge,dessine,lumiere,place,echelle,cadre,objet,etat,A,get info(){return INFO},vue(v){Object.assign(etat.vue,{cx:.5,cy:.5,z:1,sx:.5,sy:.5},v)},saute(){Object.assign(etat.vc,etat.vue)},accent(c){etat.accent=c},eclair(col,f=1){etat.ecl=hex(col);etat.eclF=f},secoue(f=1){etat.secousse=f},possible:()=>!!gl}
})();
