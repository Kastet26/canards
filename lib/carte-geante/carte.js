/* Carte géante : l'affichage de la carte (WebGL). Commun à La France géante et à L'Europe géante.
   Toutes les positions sont en « unités de carte » : x et y de 0 à 1 dans le carré de l'image de base, origine en haut à gauche.
   Une seule image plein écran, calculée au pixel : couleur peinte à l'avance, mer qui bouge, fleuves, nuit avec les villes allumées,
   projecteur de recherche, phare qui éclaire le relief en lumière rasante, zone éclairée (cercles, pays, fleuve) et nuages. */
'use strict';
const CARTE=(()=>{
const E={nuit:0,fleuves:0,zone:0,nuages:0,aube:0,ax:-1,ay:-.2,angle:0,spot:{x:.5,y:.5,r:.07,i:0},phare:{x:.5,y:.5,r:.2,i:0,c:[1,.86,.55]},sombre:0};
const VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;
uniform vec2 uRes,uC,uPiv,uRot,uAube;uniform float uEch,uEx,uT,uNuit,uFl,uZk,uNua,uAubK,uSombre;uniform vec4 uW,uSp,uPh;uniform vec3 uPhC;
uniform sampler2D uBase,uAut,uMas,uPen,uLum,uZon;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){
  vec2 p=vec2(gl_FragCoord.x/uEx,uRes.y-gl_FragCoord.y),d=(p-uC)/uEch;d=vec2(uRot.x*d.x+uRot.y*d.y,-uRot.y*d.x+uRot.x*d.y);vec2 q=d+uPiv;
  vec2 b=min(q,1.-q);float in1=smoothstep(.002,.035,min(b.x,b.y));
  vec2 ua=(q-uW.xy)/(uW.zw-uW.xy),bu=min(ua,1.-ua);vec3 loin=mix(vec3(.035,.13,.26),texture2D(uAut,ua).rgb,smoothstep(0.,.16,min(bu.x,bu.y)));
  vec3 col=mix(loin,texture2D(uBase,q).rgb,in1);
  vec3 m=mix(vec3(1.,0.,0.),texture2D(uMas,q).rgb,in1),nn=mix(vec3(0,0,1),texture2D(uPen,q).rgb*2.-1.,in1);
  float cote=(m.r*255.-128.)/255.*2.,mer=smoothstep(.05,.13,col.b-col.r),pays=smoothstep(.46,.54,m.b);
  /* la mer vit : la houle vient mourir sur la côte */
  float o=n(q*38.+uT*.12),v=sin(cote*34.+uT*.85+o*5.),ec=smoothstep(.80,1.,v)*smoothstep(.02,.10,cote)*(1.-smoothstep(.45,.98,cote))*in1;
  vec3 jour=col+mer*(ec*.16*vec3(.8,1.,1.)+(o-.5)*.04);
  /* fleuves dessinés */
  jour=mix(jour,vec3(.20,.62,.93),m.g*uFl*.95);
  /* lumière du matin, rasante */
  if(uAubK>.003){float l=max(dot(normalize(nn*vec3(1.6,1.6,1.)),normalize(vec3(uAube,.42))),0.);jour=mix(jour,jour*(vec3(.30,.32,.52)+vec3(1.55,1.18,.80)*l),uAubK);}
  /* la nuit : relief bleuté, villes allumées */
  float L=texture2D(uLum,q).r*in1*mix(.30,1.,pays);
  vec3 nuit=jour*vec3(.085,.125,.25)+vec3(.004,.008,.022)+L*L*vec3(1.6,1.02,.46)*1.25+L*vec3(.34,.19,.06)+in1*(1.-smoothstep(.02,.2,abs(texture2D(uMas,q).b*2.-1.)))*vec3(.09,.20,.40);
  /* ce qui reste au jour : la zone éclairée et le rond du projecteur */
  float z=texture2D(uZon,q).r*uZk*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.),ds=length(q-uSp.xy),sp=uSp.w*(1.-smoothstep(uSp.z*.5,uSp.z*1.08,ds));
  float k=uNuit*(1.-clamp(max(z,sp*.96),0.,1.));vec3 c=mix(jour,nuit,k);
  c+=uSp.w*uNuit*(1.-smoothstep(uSp.z*.3,uSp.z*2.4,ds))*vec3(.13,.12,.08);
  /* phare de la réponse : le relief prend la lumière depuis le point */
  if(uPh.w>.003){vec2 e=uPh.xy-q;float r=length(e),at=exp(-r*r/(uPh.z*uPh.z)),l=max(dot(normalize(nn*vec3(1.8,1.8,1.)),normalize(vec3(e,.045+r*.25))),0.);c+=uPh.w*at*(jour*.9+.10)*(.25+1.5*l)*uPhC;}
  if(uNua>.003){vec2 w=q*3.1+vec2(uT*.012,uT*.004);float f=smoothstep(.50,.78,fbm(w)+.38*(uNua-.5)),s=smoothstep(.50,.80,fbm(w+vec2(-.07,-.09))+.38*(uNua-.5));c*=1.-.42*s*(1.-f);c=mix(c,vec3(.97,.98,1.)*(.80+.22*fbm(w*3.)),f*min(1.,uNua*1.5));}
  c*=1.-uSombre;
  gl_FragColor=vec4(c+(h(p)-.5)/255.,1.);}`;
let gl,pr,U={},tex={},zc,zx,zonesale=true,P,L=null;
const cadre=()=>P.cadre||[0,0,1,1];
function compile(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
const image=src=>new Promise((ok,non)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>non(new Error('image '+src));i.src=src});
function texture(nom,unite,img,mips){const t=tex[nom]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unite);gl.bindTexture(gl.TEXTURE_2D,t);
  /* carte graphique modeste : l'image est réduite à la taille qu'elle accepte */
  const max=gl.getParameter(gl.MAX_TEXTURE_SIZE),w=img.width,h=img.height;if(Math.max(w,h)>max){const r=max/Math.max(w,h),c=document.createElement('canvas');c.width=w*r|0;c.height=h*r|0;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img=c}
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
  const deux=!!gl.createVertexArray;if(mips&&deux)gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips&&deux?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
async function init(cv,pays){
  P=pays;const o={antialias:false,alpha:false,preserveDrawingBuffer:!!pays.banc,powerPreference:'high-performance'};gl=cv.getContext('webgl2',o)||cv.getContext('webgl',o);if(!gl)throw new Error('WebGL absent');
  const C=P.carte,[a,b,c,d,e]=await Promise.all([C.base,C.autour.src,C.masques,C.pentes,C.lumieres].map(image));
  pr=gl.createProgram();gl.attachShader(pr,compile(gl.VERTEX_SHADER,VS));gl.attachShader(pr,compile(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const l=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  for(const n of'uRes uC uPiv uRot uAube uEch uEx uT uNuit uFl uZk uNua uAubK uSombre uW uSp uPh uPhC uBase uAut uMas uPen uLum uZon'.split(' '))U[n]=gl.getUniformLocation(pr,n);
  texture('base',0,a,1);texture('aut',1,b,1);texture('mas',2,c,0);texture('pen',3,d,1);texture('lum',4,e,1);
  zc=document.createElement('canvas');zc.width=zc.height=768;zx=zc.getContext('2d');zx.fillRect(0,0,768,768);texture('zon',5,zc,0);
  ['uBase','uAut','uMas','uPen','uLum','uZon'].forEach((n,i)=>gl.uniform1i(U[n],i));gl.uniform4fv(U.uW,C.autour.boite);
  cv.addEventListener('webglcontextlost',ev=>{ev.preventDefault();setTimeout(()=>location.reload(),600)})}
/* place = {W,H,ex,dpr,cx,cy,ech} : centre du cadre à l'écran et nombre de pixels par unité de carte */
function pose(place){L=place}
const pivot=()=>{const c=cadre();return[(c[0]+c[2])/2,(c[1]+c[3])/2]};
function versEcran(x,y){const[px,py]=pivot(),a=(x-px)*L.ech,b=(y-py)*L.ech,c=Math.cos(E.angle),s=Math.sin(E.angle);return[L.cx+c*a-s*b,L.cy+s*a+c*b]}
/* la zone éclairée : on dessine en blanc sur noir, en unités de carte ; f(c) reçoit un contexte 2D où la carte mesure 1 × 1 */
function eclaire(f){zx.setTransform(1,0,0,1,0,0);zx.globalCompositeOperation='source-over';zx.globalAlpha=1;zx.fillStyle='#000';zx.fillRect(0,0,768,768);zx.setTransform(768,0,0,768,0,0);zx.fillStyle=zx.strokeStyle='#fff';zx.lineJoin=zx.lineCap='round';if(f)f(zx);zonesale=true}
function dessine(t){
  const W=Math.round(L.W*L.ex*L.dpr),H=Math.round(L.H*L.dpr),[px,py]=pivot(),D=L.dpr;gl.viewport(0,0,W,H);
  if(zonesale){gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex.zon);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,zc);zonesale=false}
  gl.uniform2f(U.uRes,W,H);gl.uniform2f(U.uC,L.cx*D,L.cy*D);gl.uniform2f(U.uPiv,px,py);gl.uniform2f(U.uRot,Math.cos(E.angle),Math.sin(E.angle));gl.uniform1f(U.uEch,L.ech*D);gl.uniform1f(U.uEx,L.ex);gl.uniform1f(U.uT,t%4000);
  gl.uniform1f(U.uNuit,E.nuit);gl.uniform1f(U.uFl,E.fleuves);gl.uniform1f(U.uZk,E.zone);gl.uniform1f(U.uNua,E.nuages);gl.uniform1f(U.uAubK,E.aube);gl.uniform2f(U.uAube,E.ax,E.ay);gl.uniform1f(U.uSombre,E.sombre);
  gl.uniform4f(U.uSp,E.spot.x,E.spot.y,E.spot.r,E.spot.i);gl.uniform4f(U.uPh,E.phare.x,E.phare.y,E.phare.r,E.phare.i);gl.uniform3fv(U.uPhC,E.phare.c);gl.drawArrays(gl.TRIANGLES,0,3)}
return{E,init,pose,versEcran,eclaire,dessine,cadre,get place(){return L}}})();
