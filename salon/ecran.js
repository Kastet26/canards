/* Le salon : l'écran d'accueil des invités. Un étang la nuit, vu de dessus ; le QR code de la soirée brille au milieu dans une grande
   lanterne, et chaque invité qui le scanne y dépose la sienne, à sa couleur et à son prénom. Les téléphones restent ensuite reliés :
   ils ouvrent tout seuls la manette de chaque jeu (lib/salon.js). Au sol, les textes se lisent des deux côtés ; au mur, en haut. */
{
const $=i=>document.getElementById(i),MUR=!!(window.ECRAN&&ECRAN.mur),hud=$('hud'),c=hud.getContext('2d'),eau=$('eau'),MAXL=24,now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let W=0,H=0,U=0,gl=null,pr=null,un={},invites=[],ondes=[],qrCv=null,qrUrl='',plaque=null,feuilles=null;
const posees=new Map();/* id -> lanterne à l'eau */

/* ---------- l'eau : rides, lune, et la lumière de chaque lanterne qui danse à la surface ---------- */
const FS=`precision highp float;uniform vec2 R;uniform float t;uniform int n;uniform vec4 L[${MAXL}];uniform vec3 C[${MAXL}];uniform vec4 O[4];uniform vec4 Q;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 g2(vec2 i){float a=h(i)*6.2832;return vec2(cos(a),sin(a));}
float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(g2(i),f),dot(g2(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(g2(i+vec2(0,1)),f-vec2(0,1)),dot(g2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
const mat2 M1=mat2(.8,.6,-.6,.8),M2=mat2(.28,.96,-.96,.28);
float s(vec2 p){vec2 w=vec2(gn(p*2.+t*.06),gn(p*2.+7.-t*.05))*.35;float a=.5+.4*gn(p*5.+w+vec2(t*.16,-t*.12))+.17*gn(M1*p*10.5-w+vec2(-t*.3,t*.22))+.055*gn(M2*p*22.+vec2(t*.5,t*.38))+.014*gn(M1*M2*p*47.+vec2(-t*.7,t*.6));
  for(int i=0;i<4;i++){float d=length(p-O[i].xy),v=O[i].z*.16;a+=O[i].w*.16*exp(-O[i].z*1.1)*exp(-pow((d-v)*17.,2.))*sin((d-v)*120.);}return a;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R.y;float e=.0028;float s0=s(p);vec2 g=vec2(s(p+vec2(e,0))-s0,s(p+vec2(0,e))-s0)/e;vec3 N=normalize(vec3(-g*.085,1.));
  float fond=no(p*2.3+3.)*.6+no(p*5.)*.4;vec3 col=mix(vec3(.0012,.008,.012),vec3(.003,.022,.027),fond)*(.6+.8*s0);
  vec3 ref=reflect(vec3(0,0,-1),N);float ciel=clamp(ref.x*.9-ref.y*1.1,0.,1.);col+=vec3(.012,.034,.046)*smoothstep(0.,.9,ciel);
  vec3 lune=normalize(vec3(.34,-.42,1.));col+=vec3(.55,.68,.78)*pow(max(dot(ref,lune),0.),700.)*.22;
  for(int i=0;i<${MAXL};i++){if(i>=n)break;vec2 d=L[i].xy-p;float r=length(d)+1e-4;float f=dot(N.xy,d/r);float a=L[i].z/(1.+pow(r/L[i].w,2.)*4.2);col+=C[i]*a*(.24+f*.5+smoothstep(.02,.34,f)*.42+pow(max(0.,f*2.6),4.)*1.6)*exp(-r/L[i].w*.5);}
  float r=max(abs(p.x-Q.x),abs(p.y-Q.y))-Q.z;vec2 d=Q.xy-p;float f=dot(N.xy,normalize(d));col+=vec3(1.,.76,.42)*Q.w*exp(-max(r,0.)*8.)*(.13+smoothstep(.02,.34,f)*.3+pow(max(0.,f*2.6),4.)*1.);
  vec2 v=gl_FragCoord.xy/R-.5;col*=1.-dot(v,v)*.9;col=col/(1.+col*.35);gl_FragColor=vec4(pow(col,vec3(.4545)),1.);}`;
function prepareEau(){gl=eau.getContext('webgl',{antialias:false,alpha:false});if(!gl)return;const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  try{pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr)}catch(e){console.warn(e);gl=null;return}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const k of['R','t','n','L','C','O','Q'])un[k]=gl.getUniformLocation(pr,k)}
prepareEau();

function taille(){W=hud.width=innerWidth;H=hud.height=innerHeight;U=Math.min(W,H);const k=Math.min(1,1280/Math.max(W,H));eau.width=W*k|0;eau.height=H*k|0;plaque=null;feuilles=null;place()}
addEventListener('resize',taille);

/* ---------- nénuphars des bords, dessinés une fois ---------- */
function feuille(x,X,Y,r,a,k){x.save();x.translate(X,Y);x.rotate(a);x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=r*.12;x.shadowOffsetX=r*.03;x.shadowOffsetY=r*.05;
  const g=x.createRadialGradient(-r*.25,-r*.2,r*.05,0,0,r);g.addColorStop(0,`rgb(${34+k*16},${78+k*22},${50+k*8})`);g.addColorStop(.75,`rgb(${17+k*10},${50+k*16},${36+k*6})`);g.addColorStop(1,`rgb(${40+k*20},${48+k*12},${30})`);
  x.fillStyle=g;x.beginPath();const N=60;for(let i=0;i<=N;i++){const t=.16+i/N*(6.283-.32),q=r*(1+.022*Math.sin(t*5+k*9)+.012*Math.sin(t*13));x[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q)}x.quadraticCurveTo(r*.3,0,r*.04,0);x.closePath();x.fill();
  x.shadowColor='transparent';x.clip();x.lineCap='round';for(let i=1;i<14;i++){const t=.16+i/14*(6.283-.32);x.strokeStyle='rgba(150,190,130,.17)';x.lineWidth=r*.018;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(Math.cos(t+.1)*r*.5,Math.sin(t+.1)*r*.5,Math.cos(t)*r,Math.sin(t)*r);x.stroke()}
  const b=x.createLinearGradient(-r,-r,r,r);b.addColorStop(0,'rgba(190,225,235,.2)');b.addColorStop(.45,'rgba(190,225,235,0)');b.addColorStop(1,'rgba(0,10,14,.45)');x.fillStyle=b;x.fillRect(-r,-r,r*2,r*2);x.restore()}
function dessineFeuilles(){const f=document.createElement('canvas');f.width=W;f.height=H;const x=f.getContext('2d'),u=U;
  for(const[a,b,r,t,k]of[[.012,.06,.15,.4,.3],[.085,-.02,.1,2.2,.8],[-.01,.22,.075,1,.1],[.985,.95,.16,3.6,.5],[.905,1.03,.1,5.2,.1],[1.005,.78,.08,2.7,.9],[.99,.05,.09,2.2,.2],[.01,.97,.11,5.6,.7]])feuille(x,a*W,b*H,r*u,t,k);return f}

/* ---------- la grande lanterne du QR code ---------- */
function dessinePlaque(){const u=window.SALON?SALON.lien():'';if(!u)return null;if(plaque&&qrUrl===u)return plaque;qrUrl=u;
  const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),qs=U*.4,k=Math.max(2,Math.floor(qs/(n+5))),in0=k*n,m=k*2.6,cad=U*.016,T=Math.round(in0+2*m+2*cad),cv=document.createElement('canvas'),mar=U*.05;
  cv.width=cv.height=T+mar*2;const x=cv.getContext('2d');x.translate(mar,mar);
  x.save();x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=mar*.7;x.shadowOffsetY=mar*.15;x.fillStyle='#3a2214';x.beginPath();x.roundRect(0,0,T,T,U*.012);x.fill();x.restore();
  const b=x.createLinearGradient(0,0,T,T);b.addColorStop(0,'#8a5a32');b.addColorStop(.5,'#5f3a1f');b.addColorStop(1,'#432712');x.fillStyle=b;x.beginPath();x.roundRect(0,0,T,T,U*.012);x.fill();
  x.fillStyle='#24140b';x.fillRect(cad*.82,cad*.82,T-cad*1.64,T-cad*1.64);
  const g=x.createRadialGradient(T/2,T/2,T*.1,T/2,T/2,T*.72);g.addColorStop(0,'#fffef8');g.addColorStop(.7,'#fff6df');g.addColorStop(1,'#ffe7b2');x.fillStyle=g;x.fillRect(cad,cad,T-cad*2,T-cad*2);
  x.fillStyle='#160d08';const o=Math.round(cad+m);for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect(o+j*k,o+i*k,k+.4,k+.4);
  plaque={cv,T,mar};return plaque}

/* ---------- où poser les lanternes : de chaque côté du QR code, au plus près d'abord ---------- */
const CY=()=>MUR?H*.55:H*.5;
function place(){const L=invites;if(!W)return;const n=Math.max(L.length,8),qs=U*.4,x0=W*.035,x1=W/2-qs*.72,y0=H*(MUR?.27:.22),y1=H*(MUR?.92:.78),lz=x1-x0,hz=y1-y0;
  let k=1,co=1,li=1;for(k=U*.24;k>U*.07;k*=.96){co=Math.floor(lz/(k*1.12));li=Math.floor(hz/k);if(co*li*2>=n)break}co=Math.max(1,co);li=Math.max(1,li);const S=[];
  for(let i=0;i<co;i++)for(let j=0;j<li;j++)for(const c of[-1,1]){const dx=(i+.5)*lz/co,y=y0+(j+.5)*hz/li+(i%2?1:-1)*(li>1?hz/li*.12:0);S.push({x:c<0?x1-dx:W-x1+dx,y,d:Math.hypot(dx,(y-CY())*1.1)+(c>0?.5:0)+(j*7%3)*.1})}
  S.sort((a,b)=>a.d-b.d);const pris=new Set();
  for(const p of L){const l=posees.get(p.id);if(l&&l.s!=null&&l.k===k&&S[l.s])pris.add(l.s)}
  for(const p of L){let l=posees.get(p.id);const neuve=!l;if(neuve)posees.set(p.id,l={id:p.id,x:0,y:0,ph:Math.random()*6.3,ne:now(),s:null});
    l.n=p.n||'Invité';l.c=COULEURS[p.c]?p.c:0;if(!(l.s!=null&&l.k===k&&S[l.s])){let i=0;while(pris.has(i)&&i<S.length-1)i++;pris.add(i);l.s=i}l.k=k;l.tx=S[l.s].x;l.ty=S[l.s].y;l.part=0;
    if(neuve){const g=l.tx<W/2;l.x=g?-k:W+k;l.y=l.ty+(Math.random()-.5)*H*.3}}
  for(const[id,l]of posees)if(!L.some(p=>p.id===id)&&!l.part)l.part=now()}

/* ---------- sons doux : une goutte et une note par arrivée ---------- */
let ac=null,vol=null;const GAMME=[523.25,587.33,659.25,783.99,880];let nNote=0;
function carillon(){if(!ac)return;const t=ac.currentTime,f=GAMME[nNote++%5];for(const[r,g,d]of[[1,.16,2.2],[2.01,.05,1.4],[3.02,.02,.8]]){const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=f*r;v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.012);v.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(v).connect(vol);o.start(t);o.stop(t+d)}
  const o=ac.createOscillator(),v=ac.createGain();o.frequency.setValueAtTime(900,t);o.frequency.exponentialRampToValueAtTime(240,t+.09);v.gain.setValueAtTime(.12,t);v.gain.exponentialRampToValueAtTime(.0004,t+.16);o.connect(v).connect(vol);o.start(t);o.stop(t+.2)}

/* ---------- textes ---------- */
function ligne(t,x,y,px,police,coul){c.font=police.replace('#',Math.round(px));c.textAlign='center';c.textBaseline='middle';const l=c.measureText(t).width;if(l>W*.92){px*=W*.92/l;c.font=police.replace('#',Math.round(px))}
  c.shadowColor='rgba(0,8,12,.9)';c.shadowBlur=px*.35;c.shadowOffsetY=px*.05;c.fillStyle=coul;c.fillText(t,x,y);c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0}
function bandeau(){ligne('Scannez une seule fois pour toute la soirée',W/2,H*.075,U*.082,'400 #px "Lilita One",system-ui,sans-serif','#ffcf50');
  ligne('Votre téléphone vous suivra tout seul de jeu en jeu. Gardez la page ouverte.',W/2,H*.075+U*.076,U*.04,'700 #px Nunito,system-ui,sans-serif','#f6eedd')}

/* ---------- image ---------- */
const Lu=new Float32Array(MAXL*4),Co=new Float32Array(MAXL*3),On=new Float32Array(16);let der=now();
function image(){const T=now(),dt=Math.min(.05,T-der);der=T;if(innerWidth!==W||innerHeight!==H)taille();const P=dessinePlaque(),cx=W/2,cy=CY();c.clearRect(0,0,W,H);
  let n=0;const L=[...posees.values()];
  for(const l of L){const e=1-Math.exp(-dt*(T-l.ne<6?1.1:1.8));if(l.part){l.y+=dt*U*.03;if(T-l.part>2.5){posees.delete(l.id);continue}}else{l.x+=(l.tx-l.x)*e;l.y+=(l.ty-l.y)*e}
    if(!l.arrivee&&Math.hypot(l.tx-l.x,l.ty-l.y)<U*.03){l.arrivee=T;ondes.push({x:l.x,y:l.y,t:T});carillon()}
    l.X=l.x+Math.sin(T*.31+l.ph)*U*.008;l.Y=l.y+Math.cos(T*.27+l.ph*2)*U*.008;l.f=.86+.09*Math.sin(T*7.3+l.ph*3)+.05*Math.sin(T*17+l.ph);l.o=l.part?Math.max(0,1-(T-l.part)/2.3):Math.min(1,(T-l.ne)/.8);
    if(n<MAXL){const k=LANTERNE.lueur(COULEURS[l.c][1]);Lu.set([l.X/H,l.Y/H,.62*l.f*l.o,l.k/H*1.05],n*4);Co.set(k.map(v=>Math.pow(v/255,1.6)),n*3);n++}}
  ondes=ondes.filter(o=>T-o.t<5).slice(-4);On.fill(0);for(let i=0;i<4;i++){const o=ondes[i];if(o)On.set([o.x/H,o.y/H,T-o.t,1],i*4);else On[i*4+2]=9}
  if(gl){gl.viewport(0,0,eau.width,eau.height);gl.uniform2f(un.R,eau.width,eau.height);gl.uniform1f(un.t,T%3600);gl.uniform1i(un.n,n);gl.uniform4fv(un.L,Lu);gl.uniform3fv(un.C,Co);gl.uniform4fv(un.O,On);gl.uniform4f(un.Q,cx/H,cy/H,(P?P.T:0)/2/H,P?.34+.02*Math.sin(T*5.1):0);gl.drawArrays(gl.TRIANGLES,0,3)}
  if(!feuilles)feuilles=dessineFeuilles();c.drawImage(feuilles,0,0);
  if(P){c.save();c.translate(cx,cy);c.rotate(Math.sin(T*.4)*.006);c.drawImage(P.cv,-P.T/2-P.mar,-P.T/2-P.mar);c.restore();
    const n=invites.length,t=n?(n>1?n+' invités sont là':'1 invité est là'):'Qui posera la première lanterne ?';ligne(t,cx,cy+P.T/2+U*.045,U*.036,'900 #px Nunito,system-ui,sans-serif','#ffe9b8')}
  for(const l of L){const im=LANTERNE.image(COULEURS[l.c][1]),k=l.k*.62,demi=!MUR&&l.Y<H/2;c.save();c.globalAlpha=l.o;c.translate(l.X,l.Y);if(demi)c.rotate(Math.PI);c.translate(0,-l.k*.1);
    c.globalCompositeOperation='lighter';c.globalAlpha=l.o*l.f*.8;const h=k*2.5;c.drawImage(im.halo,-h/2,-h/2,h,h);c.globalCompositeOperation='source-over';c.globalAlpha=l.o;
    c.save();c.rotate(Math.sin(T*.35+l.ph)*.13+(l.ph-3)*.12);c.drawImage(im.corps,-k/2,-k/2,k,k);c.restore();
    c.font='900 '+Math.round(Math.max(13,l.k*.17))+'px Nunito,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(0,8,12,.95)';c.shadowBlur=l.k*.07;c.fillStyle='#fff';c.fillText(l.n,0,k*.5+l.k*.1,l.k*1.08);c.restore()}
  bandeau();if(!MUR){c.save();c.translate(W,H);c.rotate(Math.PI);bandeau();c.restore()}
  requestAnimationFrame(image)}
taille();requestAnimationFrame(image);

/* ---------- la soirée ---------- */
const branche=()=>SALON.suit(L=>{invites=L;place()});if(window.SALON)branche();else addEventListener('salon',branche,{once:true});
$('plein').onclick=()=>{if(!ac)try{ac=new(window.AudioContext||webkitAudioContext)();vol=ac.createGain();vol.gain.value=.6;vol.connect(ac.destination);carillon()}catch(e){}ac?.resume?.();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
let sur=0;$('nouveau').onclick=e=>{const b=e.currentTarget;if(!sur){sur=setTimeout(()=>{sur=0;b.textContent='Nouveau code'},4000);b.textContent='Sûr ? Tout le monde devra rescanner';return}SALON.nouvelle()};
let cal=0;const reveille=()=>{document.body.classList.remove('calme');clearTimeout(cal);cal=setTimeout(()=>document.body.classList.add('calme'),4500)};addEventListener('mousemove',reveille);addEventListener('touchstart',reveille,{passive:true});addEventListener('keydown',reveille);reveille();
window.__ecran={get invites(){return invites},posees,recoit(L){invites=L;place()}};
}
