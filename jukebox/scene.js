/* Le juke-box éclairé : des images calculées d'avance (outils/juke.py), une par groupe de lumières, que la carte graphique additionne en direct.
   Les tubes changent donc de couleur pour de vrai : leur lumière glisse sur le chrome, le cuir et les cartes. Les bulles et les cœurs qui
   montent dans les tubes sont dessinés ici. SCENE.couleurs(a, b) ; SCENE.eclat(force) ; SCENE.coeur(couleur) */
const SCENE=(()=>{
const cv=document.getElementById('scene'),gl=cv.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'}),NC=14,G=['base','montants','arche','disque'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
let P=PLACE['16x9'],forme='',U={},W=1,H=1,ca=hex('#ff7a2a'),cb=hex('#ff2f6a'),va=ca.slice(),vb=cb.slice(),flash=0,force=.8,vf=.8,coeurs=[],pret=0;
const VS='attribute vec2 a;varying vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0.,1.);}',FS=`precision highp float;varying vec2 q;uniform sampler2D g0,g1,g2,g3;uniform vec4 ech;uniform vec3 A,B;uniform float t,k,fl,sp;uniform vec4 geo;uniform vec4 C[${NC}];uniform vec3 D[${NC}];
/* geo : demi-largeur, marge du tube, rayon du tube, rayon du coin (hauteur de l'image = 1) */
float h(vec2 p){vec3 r=fract(vec3(p.xyx)*.1031);r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}
vec3 li(sampler2D s,float e){vec3 c=texture2D(s,q).rgb;return pow(c,vec3(2.2))*e;}
vec3 ton(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
/* le long du tube : s part du bas à gauche (ou à droite, en miroir) et finit au sommet de l'arche ; d est l'écart à l'axe */
vec3 axe(vec2 p){float X=geo.x-geo.y,Y=.5-geo.y,r=geo.w,x=abs(p.x);vec2 c=vec2(X-r,Y-r);float s,d;
  if(p.y<c.y){s=p.y+.5;d=x-X;}else if(x>c.x){vec2 v=vec2(x,p.y)-c;float a=atan(v.y,v.x);s=c.y+.5+a*r;d=length(v)-r;}else{s=c.y+.5+1.5708*r+(c.x-x);d=p.y-Y;}return vec3(s,d,sign(p.x));}
void main(){vec2 p=(q-.5)*vec2(geo.x*2.,1.);vec3 ax=axe(p);float L=.5-geo.y-geo.w+.5+1.5708*geo.w+(geo.x-geo.y-geo.w);
  float onde=.5+.5*sin(ax.x*3.2-t*.55+clamp(p.x*3.,-1.,1.)*.6),resp=k*(.93+.07*sin(t*1.7));vec3 ca=mix(A,B,.22+.2*sin(t*.31)),cb=mix(B,A,.22+.2*sin(t*.23+2.));
  vec3 c=li(g0,ech.x)*.80+li(g1,ech.y)*ca*resp*1.25+li(g2,ech.z)*cb*resp*1.25+li(g3,ech.w)*vec3(1.,.95,.88)*sp;c*=1.+fl*.35;
  float r=geo.z,u=ax.y/r;if(abs(u)<1.){float R=sqrt(1.-u*u);vec3 liq=mix(A,B,smoothstep(.1,.9,onde));float bord=smoothstep(1.,.86,abs(u));
    vec3 v=liq*(.42+1.75*R*R)*(.62+.5*onde)*resp*1.15+vec3(1.)*pow(R,5.)*.16*resp;
    /* les bulles : trois rideaux, de plus en plus fines */
    for(int i=0;i<3;i++){float f=float(i),e=r*(1.05-f*.27);vec2 g=vec2(u*r/e+f*3.7+ax.z*11.,(ax.x-t*(.055+.03*f))/e);vec2 ii=floor(g),ff=fract(g)-.5;float n=h(ii+f*19.);ff+=(vec2(n,fract(n*7.3))-.5)*.52;float z=.13+.2*fract(n*3.7),d=length(ff);
      if(n>.4){v+=(liq*.5+.5)*smoothstep(z,z*.72,d)*smoothstep(z*.35,z,d)*.85*R;v+=vec3(1.)*smoothstep(z*.36,0.,length(ff-vec2(-z*.34,z*.34)))*1.1*R;}}
    vec3 refl=li(g0,ech.x);v+=vec3(1.)*(exp(-pow((u+.5)*6.5,2.))*.32+exp(-pow((u-.68)*11.,2.))*.12)+refl*.06;
    /* les colliers de chrome restent devant */
    float col=smoothstep(.0135,.0115,min(min(abs(p.y-(.5-geo.y-geo.w)),abs(p.y+.02)),abs(p.y+.42)))*step(geo.x-geo.y-r*1.4,abs(p.x));c=mix(c,v,bord*(1.-col));}
  for(int i=0;i<${NC};i++){vec4 b=C[i];if(b.w<=0.)continue;vec2 z=(p-b.xy)/b.z;float d2=dot(z,z);if(d2>9.)continue;c+=D[i]*exp(-d2*1.3)*.5*b.w;
    vec2 e=vec2(abs(z.x),z.y*1.02+.18);e.y-=sqrt(e.x)*.42;float f=length(e*vec2(1.,1.12));float m=smoothstep(.80,.70,f);c=mix(c,D[i]*1.5+.12+vec3(.9)*smoothstep(.34,0.,length(z-vec2(-.3,.28)))*.8,m*b.w);}
  float vg=1.-.16*pow(length(p/vec2(geo.x,.5))*.72,3.);gl_FragColor=vec4(pow(ton(c*vg),vec3(.4545)),1.);}`;
let pr=null;
function prepare(){const sh=(ty,s)=>{const o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);for(const n of['ech','A','B','t','k','fl','sp','geo','C','D'])U[n]=gl.getUniformLocation(pr,n);G.forEach((g,i)=>gl.uniform1i(gl.getUniformLocation(pr,'g'+i),i))}
if(gl)try{prepare()}catch(e){console.error(e);pr=null}
function charge(f){forme=f;P=PLACE[f];pret=0;G.forEach((g,i)=>{const im=new Image();im.onload=()=>{if(forme!==f)return;if(pr){const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);
    for(const[k,v]of[['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v])}else if(!i)cv.style.background='url('+im.src+') center/100% 100%';pret++};im.src='img/'+f+'-'+g+'.webp'})}
function taille(w,h,fin){W=w;H=h;const f=w/h>1.52?'16x9':'4x3';if(f!==forme)charge(f);const e=Math.min(1,(fin||1920)/w);cv.width=Math.round(w*e);cv.height=Math.round(h*e);return P}
/* une position sur le tube : s de 0 (bas) à 1 (sommet), c = -1 à gauche, 1 à droite */
function surTube(s,c){const t=P.tube,X=P.A/2-t.m,Y=.5-t.m,r=t.coin,h=Y-r+.5,a=1.5708*r,l=h+a+X-r;let d=s*l;if(d<h)return[c*X,d-.5];d-=h;if(d<a)return[c*(X-r+Math.cos(d/r)*r),Y-r+Math.sin(d/r)*r];return[c*(X-r-(d-a)),Y]}
const Ca=new Float32Array(NC*4),Da=new Float32Array(NC*3);
function rend(T,dt){const e=1-Math.exp(-dt*1.6);for(let i=0;i<3;i++){va[i]+=(ca[i]-va[i])*e;vb[i]+=(cb[i]-vb[i])*e}vf+=(force-vf)*e;flash*=Math.exp(-dt*2.2);if(!pr||pret<4)return;
  coeurs=coeurs.filter(c=>T-c.t<c.d);Ca.fill(0);coeurs.slice(-NC).forEach((c,i)=>{const k=(T-c.t)/c.d;if(k<0)return;const[x,y]=surTube(k,c.c);Ca.set([x,y,P.tube.r*1.25*(1+.08*Math.sin(T*9+c.t)),Math.min(1,k*14,(1-k)*7)],i*4);Da.set(c.k,i*3)});
  gl.viewport(0,0,cv.width,cv.height);gl.uniform4fv(U.ech,P.ech);gl.uniform3fv(U.A,va);gl.uniform3fv(U.B,vb);gl.uniform1f(U.t,T%5000);gl.uniform1f(U.k,vf);gl.uniform1f(U.fl,flash);gl.uniform1f(U.sp,.6+vf*.7);gl.uniform4f(U.geo,P.A/2,P.tube.m,P.tube.r,P.tube.coin);gl.uniform4fv(U.C,Ca);gl.uniform3fv(U.D,Da);gl.drawArrays(gl.TRIANGLES,0,3)}
return{taille,rend,get P(){return P},get pret(){return pret>=4},couleurs(a,b){ca=hex(a);cb=hex(b)},force(f){force=f},eclat(f=1){flash=Math.max(flash,f)},coeur(col,T){for(const c of coeurs.length<NC-1?[-1,1]:[])coeurs.push({t:T+Math.random()*.25,d:6.5+Math.random()*1.5,c,k:hex(col)})}}
})();
