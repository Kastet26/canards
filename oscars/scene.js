/* La scène des Oscars : la statuette devant son rideau, calculée d'avance (outils/scene.py), une image par groupe de lumières.
   Le navigateur les additionne en direct, chacune avec sa couleur et sa force : l'or vit toute la soirée, les guirlandes scintillent,
   et la cérémonie change d'éclairage (suspense, triomphe, couleur du lauréat) sans autre image.
   SCENE.charge() ; SCENE.ambiance(nom, vitesse) ; SCENE.teinte('#couleur' ou null) ; SCENE.eclair(force) ; SCENE.dessine(t en secondes) ; SCENE.cadre(L, H) */
const SCENE=(()=>{
const cv=document.getElementById('scene'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
const G=['amb','rideau','cle','gauche','droite','contre','guirl'],I=window.OSCARS_SCENE||{st:[.29,.88,.6],r:[2048,1536],ech:{}};
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2)),mix=(a,b,k)=>a+(b-a)*k,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* ambiances : couleur et force de chaque groupe ; f = faisceaux [force, mouvement] ; v = voile sombre derrière les textes */
const A={
 soiree:{amb:['#fff0dc',.36],rideau:['#ff8a78',.24],cle:['#fff2d8',.72],gauche:['#ffd49a',.5],droite:['#ffe9c8',.34],contre:['#ffdca0',.8],guirl:['#ffc98a',.95],f:[0,'lent'],v:.7},
 appel:{amb:['#fff0dc',.4],rideau:['#ff7a5c',.34],cle:['#fff2d8',.9],gauche:['#ffd49a',.7],droite:['#ffe9c8',.5],contre:['#ffdca0',1],guirl:['#ffd08a',1.3],f:[.35,'balaye'],v:.5},
 ouverture:{amb:['#fff0dc',.5],rideau:['#ff8466',.5],cle:['#fff6e2',1.1],gauche:['#ffd08a',.9],droite:['#ffe2b0',.7],contre:['#fff0c0',1.2],guirl:['#ffd690',1.6],f:[.7,'balaye'],v:.42},
 titre:{amb:['#f4e6ff',.3],rideau:['#e0607a',.26],cle:['#fff2d8',.8],gauche:['#ffd49a',.55],droite:['#ffe9c8',.4],contre:['#ffe2b0',.9],guirl:['#ffc98a',.8],f:[.25,'lent'],v:.55},
 suspense:{amb:['#8aa2ff',.2],rideau:['#5a48e8',.2],cle:['#cfd8ff',.26],gauche:['#7f96ff',.3],droite:['#7f96ff',.22],contre:['#b8c8ff',1.05],guirl:['#9ab0ff',.3],f:[.5,'centre'],v:.6},
 triomphe:{amb:['#fff0dc',.62],rideau:['#ff8a60',.62],cle:['#fff8e8',1.25],gauche:['#ffcf80',1],droite:['#ffdc9a',.9],contre:['#fff0c0',1.25],guirl:['#ffdc96',1.9],f:[1,'folie'],v:.4},
 discours:{amb:['#fff0dc',.4],rideau:['#f07a6a',.32],cle:['#fff4dc',.9],gauche:['#ffd49a',.6],droite:['#ffe9c8',.45],contre:['#ffe2b0',.9],guirl:['#ffc98a',1.1],f:[.3,'lent'],v:.5}};
const etat={nom:'soiree',vite:1.2,c:null,teinte:null,tk:0,ecl:0,pret:false};
const cible=n=>{const a=A[n],o={};for(const g of G){const k=hex(a[g][0]);o[g]=k.map(v=>v*a[g][1])}o.f=a.f[0];o.v=a.v;return o};
etat.c=cible('soiree');
const VS=`#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS=`#version 300 es
precision highp float;in vec2 q;out vec4 o;
uniform sampler2D g0,g1,g2,g3,g4,g5,g6;uniform vec3 c0,c1,c2,c3,c4,c5,c6;uniform vec4 vue;uniform vec2 res;uniform float tps,voile,vx,ecl,ff;uniform vec4 fx[5];uniform vec3 fc[5];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 L(sampler2D s,vec2 u){vec3 v=texture(s,u).rgb;return pow(v,vec3(2.2));}
void main(){vec2 s=vec2(q.x,1.-q.y),u=vue.xy+s*vue.zw;
  vec3 c=L(g0,u)*c0+L(g1,u)*c1+L(g2,u)*c2+L(g3,u)*c3+L(g4,u)*c4+L(g5,u)*c5;
  /* les ampoules des guirlandes ne scintillent pas ensemble */
  float d=smoothstep(vx-.04,vx+.2,s.x);
  vec2 ce=floor(u*vec2(15.,11.));float tw=.74+.26*sin(tps*(.7+h(ce)*1.8)+h(ce+3.)*40.);c+=L(g6,u)*c6*tw*(1.-.9*d*min(1.,voile*2.));
  /* faisceaux dans la fumée, pendant la cérémonie */
  if(ff>.01){vec2 a=s*vec2(res.x/res.y,1.);float fu=.6+.7*n(vec2(a.x*3.-tps*.04,a.y*4.+tps*.03));vec3 F=vec3(0);
    for(int i=0;i<5;i++){vec2 d=a-fx[i].xy*vec2(res.x/res.y,1.),k=vec2(sin(fx[i].z),cos(fx[i].z));float al=dot(d,k),pe=abs(dot(d,vec2(k.y,-k.x)));if(al<=0.)continue;
      float w=.012+al*fx[i].w;F+=fc[i]*exp(-pow(pe/w,2.)*1.5)*(.012/w+.12)*exp(-al*1.5);}
    c+=F*fu*ff;}
  c+=vec3(1.,.96,.9)*ecl*(.25+dot(c,vec3(.6)));
  /* le voile : la droite de l'image s'assombrit pour laisser lire les textes, et les ampoules s'y font discrètes */
  c*=1.-voile*d*(.8+.2*smoothstep(.0,.5,abs(s.y-.5)));
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));
  vec2 vg=s-.5;c*=1.-dot(vg,vg)*.5;c+=(h(q*res+fract(tps)*91.)-.5)*.014;o=vec4(c,1.);}`;
let prog=null,U={},T=[],dernier=0;
function shader(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error('Scène : '+gl.getShaderInfoLog(o));return o}
const image=u=>new Promise((ok,non)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>non(new Error('image absente : '+u));i.src=u});
async function charge(){if(!gl)return false;
  prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,VS));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(prog,0,'p');gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('Scène : '+gl.getProgramInfoLog(prog));
  const nu=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);for(let i=0;i<nu;i++){const a=gl.getActiveUniform(prog,i).name;U[a.replace('[0]','')]=gl.getUniformLocation(prog,a)}
  gl.bindVertexArray(gl.createVertexArray());gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  T=await Promise.all(G.map(async g=>{const im=await image('img/scene-'+g+'.webp'),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,im);
    /* au-delà du bord, le rideau continue en miroir (écrans très larges) */
    for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}));
  etat.pret=true;cv.classList.add('pret');return true}
/* Où tombe l'image dans la fenêtre. La statuette garde sa place : au tiers gauche d'un écran couché, au milieu d'un écran debout.
   Rend aussi sa boîte à l'écran, pour que les textes se rangent à côté. */
function cadre(W,H){const ai=I.r[0]/I.r[1],[sx,sy,sh]=I.st,debout=H>W*1.05;
  /* debout : l'image est posée en bas et le haut du rideau se prolonge (ses plis sont verticaux), la statuette laisse la moitié haute aux textes */
  let ih=Math.max(H,W/ai);if(!debout)ih=Math.min(ih,H*.8/sh);else ih=H*.62;
  const iw=ih*ai,fx=W/iw,fy=H/ih,tx=debout?.3:clamp(.19+(.24-.19)*clamp((1.6-W/H)/.3,0,1),.17,.24),u0=sx-tx*fx,v0=debout?1-fy:clamp(sy-.9*fy,0,1-fy);
  const pied=(sy-v0)/fy*H,h=sh*ih;return{u0,v0,fx,fy,debout,x:tx*W,pied,h,haut:pied-h,l:h*.33}}
function bouge(dt){const b=cible(etat.nom),c=etat.c,k=1-Math.exp(-dt*etat.vite);for(const g of G)for(let i=0;i<3;i++)c[g][i]=mix(c[g][i],b[g][i],k);c.f=mix(c.f,b.f,k);c.v=mix(c.v,b.v,k);
  etat.tk=mix(etat.tk,etat.teinte?1:0,1-Math.exp(-dt*2.5));etat.ecl*=Math.exp(-dt*5)}
const FX=new Float32Array(20),FC=new Float32Array(15),OR=hex('#ffd98a'),BL=hex('#fff6e6');
function faisceaux(t){const m=A[etat.nom].f[1],P=[.08,.3,.52,.74,.94];
  P.forEach((x,i)=>{let an=0,w=.07,f=1;const s=i%2?1:-1;
    if(m==='lent')an=(x-.5)*-.5+Math.sin(t*.3+i*1.3)*.28;else if(m==='balaye')an=Math.sin(t*.9+i*.6)*.7;else if(m==='centre'){an=(x-.5)*-1.1+Math.sin(t*1.6+i)*.05;w=.05;f=.8+.2*Math.sin(t*2.3+i)}
    else{an=Math.sin(t*1.7+i*.9)*.8*s;f=.7+.3*Math.sin(t*5+i*1.9)}
    const col=etat.teinte&&i%2?etat.teinte:(i%2?OR:BL);FX.set([x,-.06,an,w],i*4);FC.set(col.map(v=>v*f*.5),i*3)})}
function dessine(t){const W=innerWidth,H=innerHeight,dt=Math.min(.25,t-dernier||.016);dernier=t;bouge(dt);if(!gl||!etat.pret)return;
  const e=Math.min(1,1700/Math.max(W,H))*(window.__banc?.6:1)*Math.min(1.5,devicePixelRatio||1),w=Math.round(W*e),h=Math.round(H*e);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const k=cadre(W,H),c=etat.c,E=I.ech;gl.viewport(0,0,w,h);gl.useProgram(prog);
  /* l'or respire : les lumières de côté montent et descendent, chacune à son pas */
  const vie={cle:1+.1*Math.sin(t*.13),gauche:1+.5*Math.sin(t*.21),droite:1+.5*Math.sin(t*.29+2),contre:1+.28*Math.sin(t*.17+4)};
  G.forEach((g,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,T[i]);gl.uniform1i(U['g'+i],i);let col=c[g].map(v=>v*(E[g]||1)*(vie[g]||1));
    /* la couleur du lauréat passe dans le contre-jour et sur le rideau */
    if(etat.teinte&&etat.tk>.01){const tt=etat.teinte,l=(col[0]+col[1]+col[2])/3;if(g==='contre')col=col.map((v,j)=>mix(v,tt[j]*l*2.6,etat.tk*.85));if(g==='rideau')col=col.map((v,j)=>mix(v,tt[j]*l*2.2+v*.3,etat.tk*.5))}
    gl.uniform3fv(U['c'+i],col)});
  gl.uniform4f(U.vue,k.u0,k.v0,k.fx,k.fy);gl.uniform2f(U.res,w,h);gl.uniform1f(U.tps,t%4000);gl.uniform1f(U.voile,k.debout?c.v*.5:c.v);gl.uniform1f(U.vx,k.debout?2:(k.x+k.l*.5)/W);gl.uniform1f(U.ecl,etat.ecl);gl.uniform1f(U.ff,c.f);
  faisceaux(t);gl.uniform4fv(U.fx,FX);gl.uniform3fv(U.fc,FC);gl.drawArrays(gl.TRIANGLES,0,3)}
return{charge,dessine,cadre,A,etat,ambiance(n,v=1.6){if(A[n]){etat.nom=n;etat.vite=v}},teinte(h){etat.teinte=h?hex(h):null},eclair(f=1){etat.ecl=Math.max(etat.ecl,f)},possible:()=>!!gl}
})();
