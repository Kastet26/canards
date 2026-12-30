/* La pièce hantée que montre cet écran.
   Chaque pièce est une vraie scène 3D calculée d'avance (outils/piece.py), une image par groupe de lumières : la lune, le feu, et trois lueurs de
   fantôme (gauche, centre, droite). La carte graphique les additionne à chaque image, chacune avec sa couleur et sa force : le feu vacille, l'éclair
   claque, et le fantôme éclaire vraiment les meubles près desquels il passe. Le fantôme, lui, est dessiné en direct : un drap de brume qui ondule,
   déforme ce qu'il y a derrière lui, et s'étire quand on l'aspire. Les meubles hantés tremblent grâce à l'image de leurs silhouettes.

   SCENE.charge('salon') → promesse ; SCENE.dessine(etat) ; SCENE.vers(u,v) → [x,y] en pixels de la fenêtre ; SCENE.cadre → la zone de l'image */
const SCENE=(()=>{
const cv=document.getElementById('gl'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
const GR=['lune','feu','g0','g1','g2'],MINL=.67,MINH=.72;
let geo=null,piece='',prog=null,U={},tex={},pret=false,fin=1,lent=0,W=1,H=1;
const cadre={x:0,y:0,w:1,h:1,u0:0,v0:0,fw:1,fh:1};
const VS=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS=`#version 300 es
precision highp float;out vec4 o;
uniform sampler2D tL,tF,tG0,tG1,tG2,tI;
uniform vec3 cL,cF,cG0,cG1,cG2,obc,folc;
uniform vec4 vue,port,gp,gv,gt,gq,ob[2],obp[2],fol[6];
uniform vec2 res;uniform float tps,asp,noir,flash,rouge;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec2(17.1,9.3);a*=.5;}return s;}
vec3 dec(sampler2D s,vec2 u){vec3 v=texture(s,u).rgb;v=pow(v,vec3(2.2));return v/(1.004-v);}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
/* la pièce : ses cinq lumières, et les meubles hantés qui tremblent */
vec3 piece(vec2 u){
  float id=floor(texture(tI,u).r*6.375+.5);
  for(int i=0;i<2;i++)if(ob[i].x>.5&&abs(id-ob[i].x)<.5)u+=vec2(sin(tps*61.+float(i)*2.),cos(tps*47.))*ob[i].y*.0024*vec2(1./asp,1.)*(.55+.45*sin(tps*8.3+float(i)));
  u=clamp(u,vec2(.001),vec2(.999));
  return dec(tL,u)*cL+dec(tF,u)*cF+dec(tG0,u)*cG0+dec(tG1,u)*cG1+dec(tG2,u)*cG2;}
/* le fantôme : distance à sa silhouette (négative dedans), dans son repère (tête en haut, environ 2 de haut) */
float corps(vec2 q,float t){
  float k=smoothstep(.45,-1.05,q.y),sd=gt.w;
  q.x+=gv.x*k*k*.9+sin(q.y*3.1-t*2.3+sd)*.075*k+sin(q.y*6.7-t*3.6+sd*2.)*.028*k;
  q.y+=gv.y*k*.45;
  q.x*=1.+gq.y*k*1.6;q.y+=gq.y*k*.2;                                   // aspiré : le bas s'étire et se resserre
  float dh=length((q-vec2(0.,.62))*vec2(1.,.8))-.245;
  float yy=clamp((.5-q.y)/1.55,0.,1.),w=mix(.2,.5,pow(yy,.85));
  float db=abs(q.x)-w;db=max(db,q.y-.5);
  float bas=-1.05+.12*sin(q.x*11.+t*1.4+sd)+.08*sin(q.x*25.-t*2.1)+.05*sin(q.x*47.+t*3.)-gq.y*.5;
  db=max(db,bas-q.y);
  vec2 a=vec2(abs(q.x),q.y);float po=gv.z,bz=.05*sin(t*2.2+sd);
  vec2 ep=vec2(.19,.3),ma=vec2(.47+.14*po,-.2+.95*po+bz);vec2 pa=a-ep,ba=ma-ep;float hh=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
  float da=length(pa-ba*hh)-mix(.085,.04,hh);
  return smin(smin(dh,db,.2),da,.1);}
void main(){
  vec2 f=gl_FragCoord.xy;f.y=res.y-f.y;vec2 s=(f-port.xy)/port.zw;
  if(s.x<0.||s.x>1.||s.y<0.||s.y>1.){o=vec4(0.,0.,0.,1.);return;}
  vec2 uv=vue.xy+s*vue.zw,dec2=vec2(0.);float t=tps;
  /* ---- le fantôme ---- */
  vec4 fa=vec4(0.);float halo=0.;
  if(gp.w>.003){
    vec2 q=(uv-gp.xy)*vec2(asp,-1.)/gp.z;
    if(abs(q.x)<1.7&&q.y>-2.3&&q.y<1.4){
      float n=fbm(q*3.1+vec2(gt.w,t*.5)),en=gq.x;
      float d=corps(q,t)+(n-.5)*(.17+.2*(1.-en))*(.45+smoothstep(.4,-1.,q.y));
      float dens=smoothstep(.05,-.09,d),coeur=smoothstep(.0,-.3,d),bord=smoothstep(-.2,-.02,d)*dens;
      halo=(exp(-max(d,0.)*3.4)*.5+exp(-max(d,0.)*.9)*.12)*smoothstep(1.7,1.1,abs(q.x))*smoothstep(-2.3,-1.7,q.y)*smoothstep(1.4,1.,q.y);
      dec2=(vec2(fbm(q*3.3+vec2(t*.4,gt.w)),fbm(q*3.3+vec2(7.3,-t*.4)))-.5)*dens*.03*vec2(1./asp,1.);
      /* un voile : plus clair sur les bords et dans les plis, presque transparent au milieu */
      float bas=smoothstep(.35,-.9,q.y),pli=sin(q.x*19.+sin(q.y*3.6+t*.9)*1.7+n*6.)*.5+.5,fum=fbm(q*vec2(5.,2.4)+vec2(gt.w,t*.8));
      float voile=.24+.5*bord+.3*pli*bas*(.4+.6*fum)+.22*pow(coeur,2.)*(1.-bas);
      vec3 c=gt.rgb*(.5+.75*bord+.35*pli*bas)+vec3(1.)*(.28*bord+.3*pow(coeur,3.)*(1.-bas));
      /* le visage : deux orbites penchées, une bouche qui s'ouvre quand il crie */
      float cri=gv.w;vec2 rg=gq.zw*.03,ey=vec2(abs(q.x-rg.x)-.105,q.y-.635-rg.y);ey=vec2(ey.x*.92+ey.y*.38,ey.y*.92-ey.x*.38);
      float de=length(ey*vec2(1.,.66-.1*cri))-.056*(1.+.3*cri);
      float dm=length((q-vec2(rg.x,.43-.06*cri))*vec2(1.,1./(.55+1.7*cri)))-.04*(1.+1.1*cri);
      float trou=max(smoothstep(.022,-.022,de),smoothstep(.02,-.02,dm))*smoothstep(.03,-.03,length((q-vec2(0.,.62))*vec2(1.,.8))-.225);
      float pu=smoothstep(.02,.003,length(vec2(abs(q.x-rg.x*1.6)-.108,q.y-.625-rg.y*1.6)))*(.18+.8*cri);
      c=c*(1.-trou*.96)+mix(gt.rgb,vec3(1.),.6)*pu;
      float al=dens*clamp(voile,0.,1.)*(.6+.4*en);al=max(al,trou*dens*.92);
      fa=vec4(c*1.1,al)*gp.w;halo*=gp.w;}}
  vec3 c=piece(uv+dec2*gp.w)*(1.-noir);
  /* ---- les meubles hantés : une lueur dans la silhouette, une brume autour, des yeux qui s'ouvrent ---- */
  float id=floor(texture(tI,uv).r*6.375+.5);
  for(int i=0;i<2;i++)if(ob[i].x>.5){
    vec2 d=(uv-obp[i].xy)*vec2(asp,1.);float r=obp[i].z,dd=length(d)/r,dans=step(abs(id-ob[i].x),.5),pul=.6+.4*sin(t*5.+obp[i].w);
    c+=obc*ob[i].z*(dans*(.07+.24*fbm(uv*vec2(asp,1.)*13.+vec2(0.,-t*.7)))*pul+exp(-dd*dd*1.7)*.07*fbm(uv*vec2(asp,1.)*7.+t*.25));
    if(ob[i].w>.01){vec2 e=vec2(abs(d.x)-r*.17,d.y);float cl=smoothstep(.02,.3,abs(sin(t*.8+obp[i].w*3.))-.04);
      float ey=length(e*vec2(1.,1.7/max(cl,.1)))/(r*.1);
      c=mix(c,vec3(0.),ob[i].w*smoothstep(1.5,1.,ey)*.6);c+=mix(obc,vec3(1.),.55)*ob[i].w*smoothstep(1.,.5,ey)*2.2*cl;
      c*=1.-ob[i].w*smoothstep(.34,.2,length(e*vec2(2.2,1.))/(r*.1))*.9;}}
  /* ---- feux follets ---- */
  for(int i=0;i<6;i++)if(fol[i].w>.004){float d=length((uv-fol[i].xy)*vec2(asp,1.))/fol[i].z;c+=folc*fol[i].w*(exp(-d*d*3.)*1.3+exp(-d*1.6)*.16);}
  /* le fantôme par-dessus, et son halo */
  c=mix(c,fa.rgb,fa.a)+gt.rgb*halo*.34*(.75+.25*sin(t*3.+gt.w));
  c+=vec3(.75,.85,1.)*flash;
  /* rendu : courbe de film, vignette, grain */
  vec2 v=s-.5;float vg=dot(v,v);
  c+=vec3(.5,.02,.0)*rouge*smoothstep(.12,.5,vg);
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
  c*=1.-vg*.55;c+=(h1(f*.71+t)-.5)*.022;
  o=vec4(c,1.);}`;
function sh(t,s){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x}
function init(){if(!gl)return;prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const n of['tL','tF','tG0','tG1','tG2','tI','cL','cF','cG0','cG1','cG2','obc','folc','vue','port','gp','gv','gt','gq','ob','obp','fol','res','tps','asp','noir','flash','rouge'])U[n]=gl.getUniformLocation(prog,n);
  ['tL','tF','tG0','tG1','tG2','tI'].forEach((n,i)=>gl.uniform1i(U[n],i))}
init();
function image(src){return new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ko(new Error(src));i.src=src})}
/* une pièce : six images, mises en textures (deux fois plus petites sur un appareil modeste) */
async function charge(k){if(!gl||!FANTOME.GEO[k])return false;if(k===piece&&pret)return true;pret=false;piece=k;geo=FANTOME.GEO[k];
  const noms=[...GR,'id'],L=await Promise.all(noms.map(n=>image('img/'+k+'-'+n+(n==='id'?'.png':'.webp'))));if(piece!==k)return false;
  const petit=(navigator.deviceMemory||8)<=3||Math.max(screen.width,screen.height)*(devicePixelRatio||1)<1500||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096;
  L.forEach((im,i)=>{let s=im;if(petit&&i<5){const c=document.createElement('canvas');c.width=im.width>>1;c.height=im.height>>1;c.getContext('2d').drawImage(im,0,0,c.width,c.height);s=c}
    if(tex[i])gl.deleteTexture(tex[i]);const t=tex[i]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,i<5?gl.RGB8:gl.R8,i<5?gl.RGB:gl.RED,gl.UNSIGNED_BYTE,s);const f=i<5?gl.LINEAR:gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)});
  pret=true;taille();return true}
/* la part de l'image que montre la fenêtre : on rogne les côtés (les cachettes tiennent dans le milieu), jamais plus ; au-delà, des bandes noires */
function taille(){const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2)*fin;W=Math.max(2,Math.round(w*dpr));H=Math.max(2,Math.round(h*dpr));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  if(!geo)return;const As=w/h,Ai=geo.l/geo.h;let fw=1,fh=1;if(As<Ai)fw=Math.max(MINL,As/Ai);else fh=Math.max(MINH,Ai/As);
  const Av=Ai*fw/fh;let vw=w,vh=h;if(As>Av)vw=h*Av;else vh=w/Av;
  Object.assign(cadre,{x:(w-vw)/2,y:(h-vh)/2,w:vw,h:vh,u0:(1-fw)/2,v0:(1-fh)/2,fw,fh,asp:Ai})}
addEventListener('resize',taille);
const vers=(u,v)=>[cadre.x+(u-cadre.u0)/cadre.fw*cadre.w,cadre.y+(v-cadre.v0)/cadre.fh*cadre.h];
/* e : {tps, lune:[r,v,b], feu:[r,v,b], amb, lueur:[r,v,b] (couleur du fantôme), g:{x,y,t,a,vx,vy,pose,cri,en,asp,rx,ry,sd}|null, lg:force de sa lumière,
        objets:[{i,x,y,r,tremble,lueur,yeux,ph}], follets:[{x,y,r,a}], noir, flash, rouge} */
let dernier=0,nImg=0,tLent=0;
function dessine(e){if(!gl||!pret)return;const t0=performance.now();
  /* si l'image traîne, on baisse la finesse (jusqu'à la moitié) */
  if(dernier){const dt=t0-dernier;lent+=((dt>45?1:0)-lent)*.03;if(++nImg>120&&lent>.5&&fin>.5&&t0-tLent>4000){fin=Math.max(.5,fin-.17);tLent=t0;lent=0;taille()}}dernier=t0;
  const dpr=W/innerWidth,E=geo.ech,g=e.g,col=e.lueur||[.5,.9,1];
  gl.viewport(0,0,W,H);gl.useProgram(prog);
  for(let i=0;i<6;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[i])}
  const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
  gl.uniform3fv(U.cL,mul(e.lune,E.lune));gl.uniform3fv(U.cF,mul(e.feu,E.feu));
  /* la lueur du fantôme se répartit entre les trois lampes selon l'endroit où il flotte */
  const lg=(g?g.a:0)*(e.lg==null?1:e.lg),gx=g?g.x:.5,p=[.22,.5,.78].map(c=>Math.max(0,1-Math.abs(gx-c)/.3)),sp=p[0]+p[1]+p[2]||1;
  /* amb : un peu de clarté partout, pour qu'on lise les meubles d'une pièce où le fantôme n'est pas */
  ['cG0','cG1','cG2'].forEach((n,i)=>{const k=lg*p[i]/sp*E['g'+i]*.7,a=(e.amb||0)*E['g'+i];gl.uniform3f(U[n],col[0]*k+.5*a,col[1]*k+.62*a,col[2]*k+.9*a)});
  gl.uniform3fv(U.obc,col);gl.uniform3fv(U.folc,e.folc||col);
  gl.uniform4f(U.vue,cadre.u0,cadre.v0,cadre.fw,cadre.fh);gl.uniform4f(U.port,cadre.x*dpr,cadre.y*dpr,cadre.w*dpr,cadre.h*dpr);gl.uniform2f(U.res,W,H);
  gl.uniform1f(U.tps,e.tps%1000);gl.uniform1f(U.asp,cadre.asp);gl.uniform1f(U.noir,e.noir||0);gl.uniform1f(U.flash,e.flash||0);gl.uniform1f(U.rouge,e.rouge||0);
  if(g&&g.a>.003){gl.uniform4f(U.gp,g.x,g.y,g.t,g.a);gl.uniform4f(U.gv,g.vx||0,g.vy||0,g.pose||0,g.cri||0);gl.uniform4f(U.gt,col[0],col[1],col[2],g.sd||0);gl.uniform4f(U.gq,g.en==null?1:g.en,g.asp||0,g.rx||0,g.ry||0)}
  else{gl.uniform4f(U.gp,0,0,1,0);gl.uniform4f(U.gt,col[0],col[1],col[2],0)}
  const ob=new Float32Array(8),obp=new Float32Array(8);(e.objets||[]).slice(0,2).forEach((o,i)=>{ob.set([o.i,o.tremble||0,o.lueur||0,o.yeux||0],i*4);obp.set([o.x,o.y,o.r,o.ph||0],i*4)});
  gl.uniform4fv(U.ob,ob);gl.uniform4fv(U.obp,obp);
  const fo=new Float32Array(24);(e.follets||[]).slice(0,6).forEach((o,i)=>fo.set([o.x,o.y,o.r,o.a],i*4));gl.uniform4fv(U.fol,fo);
  gl.drawArrays(gl.TRIANGLES,0,3)}
return{charge,dessine,vers,cadre,taille,get pret(){return pret},get piece(){return piece},get ok(){return!!gl},get geo(){return geo}};
})();
