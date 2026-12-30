/* Le bouton interdit : la flamme de la bougie, et l'oreille qui entend souffler.
     FLAMME.ouvre(toile) → vrai si WebGL répond ; FLAMME.peint(t,force,vent)   force : 0 éteinte, 1 vive ; vent : de -1 à 1
     SOUFFLE.demande() → promesse : le micro est-il permis ? (demandé une fois, au départ)      SOUFFLE.ouvre() → promesse      SOUFFLE.ferme()
     SOUFFLE.etat = {actif, force (0 à 1 : le courant d'air ressenti), permis}     SOUFFLE.sur = appelée quand quelqu'un souffle pour de bon
   Le micro n'est ouvert que pendant que la bougie est à l'écran. On n'y mesure que la force et le grain du bruit : rien n'est gardé, rien n'est envoyé.
   UN SOUFFLE, PAS UNE CHANSON : l'air qui frappe le micro fait un grondement grave, fort et continu. La musique bat, la voix a des trous. Il faut donc un bruit
   nettement plus fort que l'ambiance, surtout grave, et sans trou pendant plus d'un tiers de seconde. */
'use strict';
const FLAMME=(()=>{let g=null,U={},cv=null;
/* highp : sur une tablette, mediump n'a que seize bits, et le bruit qui fait danser la flamme se fige au bout de quelques secondes */
const F=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;uniform float t,k,w;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float b(vec2 p){return n(p)*.6+n(p*2.1+7.)*.4;}
void main(){vec2 u=gl_FragCoord.xy/r;float y=u.y/.92,x=(u.x-.5)*1.6*r.x/r.y*1.5;
 float a=max(abs(w),.0);float d=(b(vec2(3.,y*2.2-t*1.5))-.5)*.20*y*(1.+3.*a)+(n(vec2(t*.9,1.))-.5)*.10*y*y;
 x-=d+w*.75*y*y;y/=mix(.35,1.,k)*(1.-.35*a)*(.965+.05*n(vec2(t*2.3,9.)));
 float L=.155*sqrt(max(0.,y+.012))*pow(max(0.,1.-y),.74)*2.05*mix(.55,1.,k);
 float s=L-abs(x);float c=smoothstep(-.012,.075,s)*step(y,1.);
 float o=smoothstep(.05,.42,y)*smoothstep(1.03,.62,y);
 vec3 C=mix(vec3(1.,.42,.05),vec3(1.,.86,.46),smoothstep(0.,.085,s));C=mix(C,vec3(1.,.97,.84),smoothstep(.04,.12,s)*o);
 float m=exp(-pow(length(vec2(x*2.2,(y-.10)*1.5))/.13,2.));C=mix(C,vec3(.42,.20,.10),m*.62);
 float bl=smoothstep(.17,.0,y)*smoothstep(-.02,.03,s);C=mix(C,vec3(.10,.24,.95),bl*.75);float A=c*(1.-.45*bl-.25*m);
 float hal=exp(-pow(length(vec2(x*1.15,(y-.46)*.62))/.30,2.))*.42*k*smoothstep(0.,.3,u.y);
 vec3 Z=C*A*1.12+vec3(1.,.46,.12)*hal*(1.-A);float e=max(A,hal*.9);float bord=smoothstep(0.,.1,u.x)*smoothstep(1.,.9,u.x)*smoothstep(1.,.93,u.y);gl_FragColor=vec4(Z,e*.92)*smoothstep(0.,.12,k)*bord;}`;
function ouvre(c){cv=c;if(g)return true;g=c.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false});if(!g)return false;const P=g.createProgram();
  for(const[T,s]of[[g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[g.FRAGMENT_SHADER,F]]){const o=g.createShader(T);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)){console.warn(g.getShaderInfoLog(o));g=null;return false}g.attachShader(P,o)}
  g.linkProgram(P);g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');const l=g.getAttribLocation(P,'p');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,2,g.FLOAT,false,0,0);
  for(const k of['r','t','k','w'])U[k]=g.getUniformLocation(P,k);c.addEventListener('webglcontextlost',e=>{e.preventDefault();g=null});return true}
return{ouvre,peint(t,k,w){if(!g)return;g.viewport(0,0,cv.width,cv.height);g.uniform2f(U.r,cv.width,cv.height);g.uniform1f(U.t,t%600);g.uniform1f(U.k,k);g.uniform1f(U.w,w);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3)},get prete(){return!!g}}})();

const SOUFFLE=(()=>{const etat={actif:false,force:0,permis:null};let flux=null,ac=null,an=null,mi=0,td,fd,tp=0,A=null;
const VEUT={video:false,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}},peut=()=>!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
/* l'oreille, sans micro : e = énergie efficace (0 à 1), gr = part des graves (0 à 1), dt en secondes → vrai au moment où c'est un souffle */
function oreille(){let fond=.02,moy=0,dure=0,trou=0,age=0;return{get fond(){return fond},entend(e,gr,dt){age+=dt;const seuil=Math.max(.06,fond*2.6),fort=e>seuil&&gr>.5;
    /* l'ambiance s'apprend vite au début, puis lentement ; un bruit fort et grave ne la relève presque pas */
    fond+=(e-fond)*(1-Math.exp(-dt/(age<.8?.25:e<fond?.5:fort?12:2.5)));moy+=((fort?DESSINS.borne((e-seuil*.6)/(seuil*1.4),0,1):0)-moy)*(1-Math.exp(-dt/.07));etat.force=moy;
    if(age<.9)return false;if(fort){dure+=dt;trou=0}else{trou+=dt;if(trou>.045)dure=0}if(dure>.36){dure=0;return true}return false}}}
function tour(){if(!an)return;if(ac.state==='suspended')ac.resume().catch(()=>{});const T=performance.now(),dt=Math.min(.2,(T-tp)/1000);tp=T;an.getFloatTimeDomainData(td);let s=0;for(const v of td)s+=v*v;const e=Math.min(1,Math.sqrt(s/td.length)*3);
  an.getFloatFrequencyData(fd);const pas=ac.sampleRate/an.fftSize;let g=0,to=1e-12;for(let i=1;i<fd.length;i++){const p=Math.pow(10,fd[i]/10);if(!isFinite(p))continue;to+=p;if(i*pas<420)g+=p}
  if(A.entend(e,g/to,dt)&&api.sur)api.sur()}
async function ouvre(){if(etat.actif)return true;if(!peut())return false;try{flux=await navigator.mediaDevices.getUserMedia(VEUT);etat.permis=true}catch(x){etat.permis=false;return false}
  try{ac=new(window.AudioContext||window.webkitAudioContext)();const s=ac.createMediaStreamSource(flux);an=ac.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=0;s.connect(an);td=new Float32Array(an.fftSize);fd=new Float32Array(an.frequencyBinCount)}catch(x){ferme();return false}
  A=oreille();tp=performance.now();etat.actif=true;mi=setInterval(tour,25);return true}
function ferme(){clearInterval(mi);if(flux)for(const p of flux.getTracks())p.stop();flux=null;if(ac)ac.close().catch(()=>{});ac=an=null;etat.actif=false;etat.force=0}
const api={etat,oreille,ouvre,ferme,sur:null,async demande(){if(!peut())return etat.permis=false;try{const f=await navigator.mediaDevices.getUserMedia(VEUT);for(const p of f.getTracks())p.stop();return etat.permis=true}catch(x){return etat.permis=false}}};return api})();
