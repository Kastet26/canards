/* Le sol qui lit dans les pensées : les dalles de pierre gravées d'or, l'abîme et l'œil qui regarde d'en dessous.
   S'appuie sur ../aventure/kit.js (rendu, sons, gerbes) et ../aventure/matieres.js (bruit).
   Repère : le dessus des dalles est le plan y = 0, vu de dessus ; 10 unités sur le petit côté de l'image.
   Rien, dans l'aspect d'une dalle, ne dépend de sa couleur de damier : le tour ne doit pas se voir. */
'use strict';
const T2=Math.PI/2,EP=.46,PROF=30,POLICE='Cinzel,"Palatino Linotype","Book Antiqua",Georgia,serif';

/* ---------- symboles : dessinés en blanc dans un carré de -1 à 1 ---------- */
const creux=(c,f)=>{c.save();c.globalCompositeOperation='destination-out';f();c.restore()};
const poly=(c,P)=>{c.beginPath();P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()};
const rond=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU)};
const branches=(c,x,y,R,r,n,a0=-T2)=>{c.beginPath();for(let i=0;i<2*n;i++){const a=a0+i*Math.PI/n,q=i%2?r:R;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath()};
const trait=(c,l,...P)=>{c.lineWidth=l;c.lineCap='round';c.lineJoin='round';c.beginPath();P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
/* le nombre de lettres du nom fait le tour : pair pour les uns, impair pour les autres (contrôlé au chargement) */
const SYMB={
  lune:{nom:'LUNE',le:'la Lune',f(c){rond(c,-.1,0,.86);c.fill();creux(c,()=>{rond(c,.3,-.17,.71);c.fill()});branches(c,.52,-.2,.27,.09,4);c.fill()}},
  etoile:{nom:'ÉTOILE',le:'l’Étoile',f(c){branches(c,0,.06,.99,.41,5);c.fill();creux(c,()=>{for(let i=0;i<10;i++){const a=-T2+i*Math.PI/5,q=i%2?.33:.84;trait(c,.03,[0,.06],[Math.cos(a)*q,.06+Math.sin(a)*q])}})}},
  soleil:{nom:'SOLEIL',le:'le Soleil',f(c){rond(c,0,0,.41);c.fill();for(let i=0;i<16;i++){const a=i*TAU/16,R=i%2?.74:.99,d=i%2?.1:.14;poly(c,[[Math.cos(a-d)*.51,Math.sin(a-d)*.51],[Math.cos(a)*R,Math.sin(a)*R],[Math.cos(a+d)*.51,Math.sin(a+d)*.51]]);c.fill()}
    creux(c,()=>{c.lineWidth=.04;rond(c,0,0,.27);c.stroke()})}},
  flamme:{nom:'FLAMME',le:'la Flamme',f(c){c.beginPath();c.moveTo(0,.96);c.bezierCurveTo(-.56,.96,-.74,.46,-.52,.06);c.bezierCurveTo(-.37,-.22,-.08,-.45,.05,-.99);c.bezierCurveTo(.12,-.6,.43,-.35,.57,.02);c.bezierCurveTo(.76,.5,.5,.96,0,.96);c.fill();
    creux(c,()=>{c.beginPath();c.moveTo(.02,.8);c.bezierCurveTo(-.26,.8,-.34,.52,-.2,.32);c.bezierCurveTo(-.1,.17,.02,.1,.05,-.14);c.bezierCurveTo(.1,.1,.25,.22,.29,.43);c.bezierCurveTo(.33,.64,.21,.8,.02,.8);c.fill()})}},
  eclair:{nom:'ÉCLAIR',le:'l’Éclair',f(c){poly(c,[[.26,-.99],[-.56,.13],[-.08,.13],[-.36,.99],[.6,-.27],[.1,-.27],[.54,-.99]]);c.fill()}},
  couronne:{nom:'COURONNE',le:'la Couronne',f(c){poly(c,[[-.8,.4],[-.93,-.4],[-.45,.04],[0,-.62],[.45,.04],[.93,-.4],[.8,.4]]);c.fill();c.beginPath();c.roundRect(-.82,.5,1.64,.3,.07);c.fill();for(const[x,y]of[[-.93,-.5],[0,-.73],[.93,-.5]]){rond(c,x,y,.13);c.fill()}
    creux(c,()=>{for(const x of[-.5,0,.5]){rond(c,x,.65,.075);c.fill()}poly(c,[[0,-.3],[.14,-.02],[0,.26],[-.14,-.02]]);c.fill()})}},
  trefle:{nom:'TRÈFLE',le:'le Trèfle',f(c){for(const[x,y]of[[0,-.5],[-.45,.1],[.45,.1]]){rond(c,x,y,.38);c.fill()}rond(c,0,-.05,.24);c.fill();c.beginPath();c.moveTo(-.07,.1);c.quadraticCurveTo(-.08,.7,-.34,.97);c.lineTo(.34,.97);c.quadraticCurveTo(.08,.7,.07,.1);c.fill()}},
  cloche:{nom:'CLOCHE',le:'la Cloche',f(c){c.beginPath();c.moveTo(-.76,.52);c.bezierCurveTo(-.5,.38,-.53,-.1,-.47,-.3);c.bezierCurveTo(-.41,-.7,-.2,-.8,0,-.8);c.bezierCurveTo(.2,-.8,.41,-.7,.47,-.3);c.bezierCurveTo(.53,-.1,.5,.38,.76,.52);c.lineTo(.76,.66);c.lineTo(-.76,.66);c.closePath();c.fill();
    rond(c,0,.82,.15);c.fill();c.lineWidth=.08;rond(c,0,-.88,.1);c.stroke();creux(c,()=>trait(c,.045,[-.56,.4],[.56,.4]))}},
  cle:{nom:'CLÉ',le:'la Clé',f(c){c.rotate(.7);rond(c,0,-.6,.37);c.fill();creux(c,()=>{rond(c,0,-.6,.19);c.fill()});c.fillRect(-.075,-.28,.15,1.24);c.fillRect(.07,.56,.3,.13);c.fillRect(.07,.78,.22,.13)}},
  sablier:{nom:'SABLIER',le:'le Sablier',f(c){c.beginPath();c.roundRect(-.64,-.97,1.28,.16,.05);c.fill();c.beginPath();c.roundRect(-.64,.81,1.28,.16,.05);c.fill();
    c.beginPath();c.moveTo(-.5,-.82);c.lineTo(.5,-.82);c.bezierCurveTo(.5,-.4,.1,-.2,.08,0);c.bezierCurveTo(.1,.2,.5,.4,.5,.82);c.lineTo(-.5,.82);c.bezierCurveTo(-.5,.4,-.1,.2,-.08,0);c.bezierCurveTo(-.1,-.2,-.5,-.4,-.5,-.82);c.fill();
    creux(c,()=>{poly(c,[[-.37,-.72],[.37,-.72],[.3,-.5],[-.3,-.5]]);c.fill();c.beginPath();c.moveTo(0,.14);c.bezierCurveTo(.06,.3,.36,.46,.38,.72);c.lineTo(-.38,.72);c.bezierCurveTo(-.36,.46,-.06,.3,0,.14);c.fill()});
    c.beginPath();c.moveTo(-.34,.72);c.quadraticCurveTo(0,.34,.34,.72);c.fill();c.fillRect(-.02,-.1,.04,.6)}},
  diamant:{nom:'DIAMANT',le:'le Diamant',f(c){poly(c,[[-.93,-.26],[-.5,-.74],[.5,-.74],[.93,-.26],[0,.94]]);c.fill();creux(c,()=>{trait(c,.04,[-.93,-.26],[.93,-.26]);trait(c,.04,[-.5,-.74],[-.31,-.26],[0,.94]);trait(c,.04,[.5,-.74],[.31,-.26],[0,.94]);trait(c,.04,[-.31,-.26],[0,-.74],[.31,-.26])})}},
  planete:{nom:'PLANÈTE',le:'la Planète',f(c){c.rotate(-.35);c.lineWidth=.1;c.beginPath();c.ellipse(0,0,.98,.3,0,0,TAU);c.stroke();creux(c,()=>{rond(c,0,0,.6);c.fill()});rond(c,0,0,.52);c.fill();
    creux(c,()=>{c.lineWidth=.24;c.beginPath();c.ellipse(0,0,.98,.3,0,.12,Math.PI-.12);c.stroke()});c.lineWidth=.1;c.beginPath();c.ellipse(0,0,.98,.3,0,0,Math.PI);c.stroke()}},
  pique:{nom:'PIQUE',le:'le Pique',f(c){c.beginPath();c.moveTo(0,-.97);c.bezierCurveTo(.2,-.55,.93,-.15,.93,.3);c.bezierCurveTo(.93,.68,.4,.78,.1,.42);c.bezierCurveTo(.12,.7,.2,.86,.36,.97);c.lineTo(-.36,.97);c.bezierCurveTo(-.2,.86,-.12,.7,-.1,.42);c.bezierCurveTo(-.4,.78,-.93,.68,-.93,.3);c.bezierCurveTo(-.93,-.15,-.2,-.55,0,-.97);c.fill()}},
  ancre:{nom:'ANCRE',le:'l’Ancre',f(c){c.lineWidth=.09;rond(c,0,-.8,.15);c.stroke();c.fillRect(-.065,-.66,.13,1.5);c.beginPath();c.roundRect(-.42,-.52,.84,.13,.06);c.fill();c.lineWidth=.14;c.lineCap='round';c.beginPath();c.arc(0,.16,.68,.42,Math.PI-.42);c.stroke();
    poly(c,[[-.92,.5],[-.58,.1],[-.42,.56]]);c.fill();poly(c,[[.92,.5],[.58,.1],[.42,.56]]);c.fill();poly(c,[[0,.98],[.13,.8],[-.13,.8]]);c.fill()}},
  plume:{nom:'PLUME',le:'la Plume',f(c){c.rotate(.62);c.beginPath();c.moveTo(0,-.99);c.bezierCurveTo(.46,-.6,.5,.1,.13,.56);c.lineTo(0,.46);c.lineTo(-.13,.56);c.bezierCurveTo(-.5,.1,-.46,-.6,0,-.99);c.fill();c.fillRect(-.032,.3,.064,.69);
    creux(c,()=>{trait(c,.035,[0,-.82],[0,.44]);for(const y of[-.42,-.14,.14])for(const s of[-1,1])trait(c,.045,[s*.07,y+.02],[s*.44,y+.24])})}},
  fiole:{nom:'FIOLE',le:'la Fiole',f(c){rond(c,0,.36,.58);c.fill();c.fillRect(-.18,-.7,.36,.62);c.beginPath();c.roundRect(-.28,-.8,.56,.14,.05);c.fill();poly(c,[[-.15,-.8],[.15,-.8],[.2,-.99],[-.2,-.99]]);c.fill();
    creux(c,()=>{rond(c,0,.36,.45);c.fill();c.fillRect(-.085,-.64,.17,.66)});c.save();rond(c,0,.36,.45);c.clip();c.fillRect(-.6,.3,1.2,.7);c.restore();creux(c,()=>{for(const[x,y,r]of[[-.14,.5,.06],[.12,.62,.045],[.2,.44,.035]]){rond(c,x,y,r);c.fill()}})}}};
const lettres=s=>[...s].length;
const S_PAIRS=Object.keys(SYMB).filter(k=>lettres(SYMB[k].nom)%2===0),S_IMPAIRS=Object.keys(SYMB).filter(k=>lettres(SYMB[k].nom)%2===1);
if(S_PAIRS.length<8||S_IMPAIRS.length<8)console.error('Il faut huit symboles au nom pair et huit au nom impair.');
const _sym={};
function symbole(k,S=256){const id=k+S;if(_sym[id])return _sym[id];const cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d');c.fillStyle=c.strokeStyle='#fff';c.translate(S/2,S/2);c.scale(S*.46,S*.46);SYMB[k].f(c);return _sym[id]=cv}

/* ---------- pierres ---------- */
const PIERRES={
  lapis:{nom:'lapis-lazuli',a:[9,20,92],b:[44,84,222],veine:[218,226,250],or:.8,iris:['#38e8d4','#5a34ff'],ciel:'#3a2a8a'},
  malachite:{nom:'malachite',a:[2,40,34],b:[14,124,88],bandes:6,veine:[120,220,180],or:.3,iris:['#ffd34a','#ff5a1e'],ciel:'#0f5a50'},
  grenat:{nom:'grenat',a:[62,5,24],b:[196,32,66],veine:[252,200,176],or:.5,iris:['#ff7ab8','#8a2cff'],ciel:'#6a1038'},
  amethyste:{nom:'améthyste',a:[38,13,92],b:[146,84,232],veine:[238,224,255],or:.6,iris:['#84fbff','#2c6bff'],ciel:'#4a1c8a'}};
function champ(cle){const p=PIERRES[cle];if(p.col)return p;const n=512,s=cle.length*7+cle.charCodeAt(0),A=nuage(n,2,4,.5,s),B=nuage(n,5,3,.5,s+3),W=nuage(n,3,2,.5,s+5),K=nuage(n,64,2,.5,s+7);
  p.col=new Uint8ClampedArray(n*n*3);p.h=new Float32Array(n*n);p.m=new Float32Array(n*n);p.k=K;
  for(let k=0;k<n*n;k++){let t=p.bandes?Math.pow(.5+.5*Math.sin((A[k]*1.3+B[k]*.12)*p.bandes*Math.PI),.6)*.8+.1:clamp(.5+A[k]*.8+B[k]*.2);t=t*t*(3-2*t);
    const v=clamp(1-Math.abs(W[k]+B[k]*.1)/.014),q=v*(p.bandes?.22:.5)*clamp(.6+A[k]),gr=.93+.14*K[k],f=clamp((K[k]-.52)*16)*clamp(B[k]*5+.3)*p.or;
    for(let j=0;j<3;j++)p.col[k*3+j]=lerp(lerp(p.a[j],p.b[j],t),p.veine[j],q)*gr;p.m[k]=f;p.h[k]=K[k]*.4-v*.5+f}
  return p}

/* ---------- la face gravée d'une dalle : couleur, relief, et une image « lueur / rugosité / métal » ---------- */
const POINTS={1:[[0,0]],2:[[-.5,-.5],[.5,.5]],3:[[-.58,-.58],[0,0],[.58,.58]],4:[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]],5:[[-.58,-.58],[.58,-.58],[0,0],[-.58,.58],[.58,.58]],6:[[-.5,-.66],[.5,-.66],[-.5,0],[.5,0],[-.5,.66],[.5,.66]]};
const POINTS_L={1:[[0,0]],2:[[-1,0],[1,0]],3:[[-2,0],[0,0],[2,0]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-2,-1],[2,-1],[0,0],[-2,1],[2,1]],6:[[-2,-1],[0,-1],[2,-1],[-2,1],[0,1],[2,1]]};
const JOYAUX=[350,150,212,282,36,182,322];
function gemme(c,x,y,r,h){const P=i=>[x+Math.cos((i+.5)*TAU/8)*r,y+Math.sin((i+.5)*TAU/8)*r],Q=i=>[x+Math.cos((i+.5)*TAU/8)*r*.56,y+Math.sin((i+.5)*TAU/8)*r*.56],L=[66,46,30,22,34,50,72,84];
  for(let i=0;i<8;i++){poly(c,[P(i),P(i+1),Q(i+1),Q(i)]);c.fillStyle=`hsl(${h} 92% ${L[i]}%)`;c.fill();c.strokeStyle=`hsl(${h} 92% ${L[i]}%)`;c.lineWidth=.6;c.stroke()}
  poly(c,[0,1,2,3,4,5,6,7].map(Q));const g=c.createLinearGradient(x-r*.5,y-r*.5,x+r*.5,y+r*.5);g.addColorStop(0,`hsl(${h} 96% 88%)`);g.addColorStop(.45,`hsl(${h} 94% 56%)`);g.addColorStop(1,`hsl(${h} 96% 34%)`);c.fillStyle=g;c.fill();
  poly(c,[[x-r*.36,y-r*.3],[x-r*.05,y-r*.42],[x-r*.3,y-r*.02]]);c.fillStyle='rgba(255,255,255,.75)';c.fill()}
function faceDalle(d,W,H,pierre){const P=champ(pierre),mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},cOr=mk(),x=cOr.getContext('2d',{willReadFrequently:true}),m=Math.min(W,H),sym=d.sym&&SYMB[d.sym];let cG=null;
  x.strokeStyle=x.fillStyle='#fff';const rr=(i,r,l)=>{x.lineWidth=l;x.beginPath();x.roundRect(i,i,W-2*i,H-2*i,r);x.stroke()};rr(m*.05,m*.08,m*.02);rr(m*.086,m*.055,m*.007);
  for(const s of[-1,1]){const u=W/2+s*(W/2-m*.086),q=m*.028;poly(x,[[u-q,H/2],[u,H/2-q*1.5],[u+q,H/2],[u,H/2+q*1.5]]);x.fill()}
  if(sym){const S=Math.min(H*.49,W*.5),n=lettres(sym.nom),fs=Math.min(H*.132,W*.74/(n*.98));x.drawImage(symbole(d.sym),W/2-S/2,H/2-S/2,S,S);
    x.font='900 '+fs+'px '+POLICE;x.textAlign='center';x.textBaseline='middle';try{x.letterSpacing=fs*.16+'px'}catch(e){}
    const ty=H-m*.086-fs*.8;x.fillText(sym.nom,W/2+fs*.08,ty);x.save();x.translate(W/2,H/2);x.rotate(Math.PI);x.fillText(sym.nom,fs*.08,ty-H/2);x.restore()}
  else{cG=mk();const g=cG.getContext('2d',{willReadFrequently:true}),large=W>H*1.35,L=(large?POINTS_L:POINTS)[d.val],A=Math.min(H,W)*.64,r=large?H*.128:A*(d.val>4?.16:.19),pu=large?r*1.45:A*.5;
    for(const[u,v]of L){const px=W/2+u*pu,py=H/2+v*pu;gemme(g,px,py,r,d.teinte);x.lineWidth=r*.2;rond(x,px,py,r*1.16);x.stroke()}}
  /* relief doux : le masque flouté sert de hauteur, l'or est en léger relief, les pierres précieuses bombées */
  const flou=(src,px)=>{const c=mk(),f=c.getContext('2d',{willReadFrequently:true});f.filter='blur('+px+'px)';f.drawImage(src,0,0);return f.getImageData(0,0,W,H).data};
  const dO=x.getImageData(0,0,W,H).data,dF=flou(cOr,m*.007),dG=cG&&cG.getContext('2d').getImageData(0,0,W,H).data,dGF=cG&&flou(cG,m*.02);
  const cA=mk(),cN=mk(),cR=mk(),iA=new ImageData(W,H),iN=new ImageData(W,H),iR=new ImageData(W,H),hh=new Float32Array(W*H),ox=ent(512),oy=ent(512);
  for(let y=0;y<H;y++)for(let u=0;u<W;u++){const k=y*W+u,p=k*4,ks=((y+oy)&511)*512+((u+ox)&511),mo=dO[p+3]/255,gm=dG?dG[p+3]/255:0,fl=P.m[ks]*(1-mo),K=P.k[ks];
    const vig=.72+.28*clamp(Math.min(u,y,W-1-u,H-1-y)/(m*.1)),om=(.8+.2*(1-y/H))*(.93+.14*K),mt=Math.max(mo,fl);
    for(let j=0;j<3;j++){let v=lerp(P.col[ks*3+j]*vig,[255,202,96][j]*om,mt);if(gm)v=lerp(v,dG[p+j],gm);iA.data[p+j]=v}iA.data[p+3]=255;
    iR.data[p]=Math.max(mo,gm)*255;iR.data[p+1]=lerp(lerp(.2+.14*clamp(.5+K),.3,mt),.06,gm)*255;iR.data[p+2]=mt*(1-gm)*255;iR.data[p+3]=255;
    hh[k]=dF[p+3]/255*1.1+(dGF?dGF[p+3]/255*2.2:0)+P.h[ks]*.035*(1-mo)}
  for(let y=0;y<H;y++)for(let u=0;u<W;u++){const k=y*W+u,p=k*4,dx=(hh[y*W+Math.min(W-1,u+1)]-hh[y*W+Math.max(0,u-1)])*3.2,dy=(hh[Math.max(0,y-1)*W+u]-hh[Math.min(H-1,y+1)*W+u])*3.2,l=1/Math.hypot(dx,dy,1);iN.data[p]=(-dx*l*.5+.5)*255;iN.data[p+1]=(-dy*l*.5+.5)*255;iN.data[p+2]=(l*.5+.5)*255;iN.data[p+3]=255}
  cA.getContext('2d').putImageData(iA,0,0);cN.getContext('2d').putImageData(iN,0,0);cR.getContext('2d').putImageData(iR,0,0);
  const t=(c,srgb)=>{const e=new T.CanvasTexture(c);e.anisotropy=4;if(srgb)e.encoding=T.sRGBEncoding;return e};return{map:t(cA,1),normalMap:t(cN),orm:t(cR),image:cA}}
function matDalle(tx){const m=new T.MeshStandardMaterial({map:tx.map,normalMap:tx.normalMap,roughnessMap:tx.orm,metalnessMap:tx.orm,roughness:1,metalness:1,envMapIntensity:1.15,emissive:0xffbe58,emissiveIntensity:.3});
  /* la lueur ne sort que de l'or et des pierres précieuses (canal rouge de l'image de rugosité), teintée par leur couleur */
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=texelRoughness.r*(diffuseColor.rgb*1.5+.05);')};m.customProgramCacheKey=()=>'dalle';return m}

/* ---------- géométrie : dalle biseautée, et ses morceaux quand elle se brise ---------- */
function uvDalle(g,w,h,cx=0,cz=0){const p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+cx+w/2)/w,(h/2-p.getZ(i)-cz)/h);return g}
function geoDalle(w,h){const b=.055,a=w/2-b,c=h/2-b,r=Math.min(w,h)*.1,s=new T.Shape;s.moveTo(-a+r,-c);s.lineTo(a-r,-c);s.absarc(a-r,-c+r,r,-T2,0);s.lineTo(a,c-r);s.absarc(a-r,c-r,r,0,T2);s.lineTo(-a+r,c);s.absarc(-a+r,c-r,r,T2,Math.PI);s.lineTo(-a,-c+r);s.absarc(-a+r,-c+r,r,Math.PI,Math.PI*1.5);
  const g=new T.ExtrudeGeometry(s,{depth:EP-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:8});g.rotateX(T2);g.translate(0,-b,0);return uvDalle(g,w,h)}
/* découpe le rectangle en n morceaux par des droites au hasard ; renvoie aussi les traits de cassure */
function morceaux(w,h,n=7){let L=[[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]];const C=[],aire=P=>{let s=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];s+=p[0]*q[1]-q[0]*p[1]});return Math.abs(s)/2};
  for(let g=0;L.length<n&&g<60;g++){L.sort((a,b)=>aire(b)-aire(a));const P=L[0],cx=P.reduce((s,p)=>s+p[0],0)/P.length+rnd(-.12,.12)*w,cz=P.reduce((s,p)=>s+p[1],0)/P.length+rnd(-.12,.12)*h,a=rnd(Math.PI),nx=Math.cos(a),nz=Math.sin(a),A=[],B=[],X=[];
    P.forEach((p,i)=>{const q=P[(i+1)%P.length],dp=(p[0]-cx)*nx+(p[1]-cz)*nz,dq=(q[0]-cx)*nx+(q[1]-cz)*nz;(dp>=0?A:B).push(p);if(dp>=0!==dq>=0){const t=dp/(dp-dq),I=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];A.push(I);B.push(I);X.push(I)}});
    if(X.length===2&&aire(A)>w*h*.04&&aire(B)>w*h*.04){L.splice(0,1,A,B);C.push(X)}}
  return{L,C}}
function geoMorceau(P,w,h){const cx=P.reduce((s,p)=>s+p[0],0)/P.length,cz=P.reduce((s,p)=>s+p[1],0)/P.length,s=new T.Shape;P.forEach((p,i)=>i?s.lineTo(p[0]-cx,p[1]-cz):s.moveTo(p[0]-cx,p[1]-cz));s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:EP,bevelEnabled:false});g.rotateX(T2);return{g:uvDalle(g,w,h,cx,cz),cx,cz}}

/* ---------- petites images lumineuses ---------- */
const lueurRonde=peinteUne(()=>peinte(128,128,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#fff');g.addColorStop(.18,'rgba(255,255,255,.75)');g.addColorStop(.5,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}));
const anneauTex=peinteUne(()=>peinte(256,256,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,w*.3,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.72,'rgba(255,255,255,.9)');g.addColorStop(.86,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}));
const rayonsTex=peinteUne(()=>peinte(512,512,(c,w)=>{c.translate(w/2,w/2);for(let i=0;i<18;i++){const a=i*TAU/18+rnd(-.05,.05),l=w*.5*rnd(1,.6),d=rnd(.09,.04),g=c.createLinearGradient(0,0,Math.cos(a)*l,Math.sin(a)*l);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;poly(c,[[0,0],[Math.cos(a-d)*l,Math.sin(a-d)*l],[Math.cos(a+d)*l,Math.sin(a+d)*l]]);c.fill()}}));
function peinteUne(f){let t=null;return()=>t||(t=f())}
/* contour lumineux d'une dalle (aura) et voile sur toute sa face */
function texAura(w,h,mg){const k=96,W=Math.round((w+2*mg)*k),H=Math.round((h+2*mg)*k);return peinte(W,H,c=>{c.strokeStyle='#fff';c.shadowColor='#fff';for(const[l,b,a]of[[.16,.34,.55],[.1,.16,.8],[.05,.05,1]]){c.globalAlpha=a;c.lineWidth=l*k;c.shadowBlur=b*k;c.beginPath();c.roundRect(mg*k,mg*k,w*k,h*k,Math.min(w,h)*.1*k);c.stroke()}})}
function texVoile(w,h){const k=64,W=Math.round(w*k),H=Math.round(h*k);return peinte(W,H,c=>{c.filter='blur('+k*.07+'px)';c.fillStyle='#fff';c.beginPath();c.roundRect(k*.1,k*.1,W-k*.2,H-k*.2,Math.min(w,h)*.1*k);c.fill()})}
const plat=(w,h,tex,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,opacity:0,...o}));m.rotation.x=-T2;m.userData.propre=2;return m};

/* ---------- l'abîme : nébuleuse, étoiles, et l'œil du Sol ---------- */
const ABIME={u:{t:{value:0},ech:{value:.4},centre:{value:new T.Vector2},demi:{value:7},ouv:{value:0},pup:{value:.34},reg:{value:new T.Vector2},force:{value:1},i1:{value:new T.Color('#38e8d4')},i2:{value:new T.Color('#5a34ff')},ciel:{value:new T.Color('#3a2a8a')}}};
function abime(){const m=new T.Mesh(new T.PlaneGeometry(150,110),new T.ShaderMaterial({uniforms:ABIME.u,fog:false,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec3 w;uniform float t,ech,demi,ouv,pup,force;uniform vec2 centre,reg;uniform vec3 i1,i2,ciel;
   float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   float F(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*N(p);p=p*2.03+vec2(3.1,1.7);a*=.5;}return s;}
   void main(){vec2 p=w.xz*ech;
    /* nébuleuse qui dérive lentement, étoiles qui scintillent */
    vec2 q=p*.2;float n=F(q+vec2(t*.012,-t*.007)),n2=F(q*2.1-vec2(t*.016,0.)+n*1.4);
    vec3 col=mix(vec3(.006,.004,.016),ciel*.5,smoothstep(.32,.84,n))+vec3(.02,.13,.17)*smoothstep(.48,.95,n2)*.7+vec3(.3,.1,.02)*smoothstep(.62,1.,n*n2*2.)*.45;
    for(float k=0.;k<2.;k++){float e=3.+k*4.;vec2 g=floor(p*e),f=fract(p*e)-.5;float s=h(g+k*17.);col+=mix(vec3(.75,.85,1.),vec3(1.,.9,.7),h(g+3.3))*step(.955,s)*smoothstep(.07+.07*h(g+9.),0.,length(f-(vec2(h(g+1.7),h(g+5.1))-.5)*.7))*(.55+.45*sin(t*(1.+s*4.)+s*60.))*(1.2-.5*k);}
    /* l'œil : une amande qui s'ouvre, un iris fibreux, une pupille */
    vec2 e=(p-centre)/demi;float ax=clamp(abs(e.x),0.,1.),am=pow(1.-ax*ax,.78),y=e.y-.1*am*(1.-ouv),haut=ouv*.56*am,bas=ouv*.47*am,dl=y<0.?haut+y:bas-y,dans=smoothstep(0.,.02,dl)*step(ax,.9999);
    vec2 ic=reg*vec2(.3,.14)*ouv;vec2 d=vec2(e.x-ic.x,y-ic.y);float r=length(d)/.44,an=atan(d.y,d.x);
    float fib=N(vec2(an*22.,r*2.2+t*.05))*.6+N(vec2(an*61.,r*5.))*.4,pu=pup*(1.+.04*sin(t*1.7));fib=pow(fib,1.4);
    vec3 ir=mix(i1,i2,smoothstep(.25,1.,r+fib*.2-.1))*(.16+1.25*fib);ir+=vec3(1.,.8,.4)*smoothstep(.13,0.,abs(r-pu-.07))*.5*(.5+.7*fib);ir*=1.-smoothstep(.8,1.,r)*.88;ir=mix(ir,vec3(.004,.002,.01),smoothstep(pu+.035,pu-.02,r));
    vec3 scl=mix(vec3(.05,.045,.1),ciel*.55+vec3(.1),smoothstep(2.3,1.,r))+vec3(.5,.08,.12)*smoothstep(.55,.8,F(vec2(an*3.,r*.8)*2.+7.))*smoothstep(1.,1.5,r)*.25;
    vec3 oe=mix(scl,ir*1.05,smoothstep(1.03,.97,r));oe+=vec3(1.,.97,.92)*(smoothstep(.13,0.,length(d-vec2(-.15,-.13)))*.9+smoothstep(.05,0.,length(d-vec2(.13,.12)))*.5);
    oe*=.25+.75*smoothstep(0.,.2,dl);
    float bord=exp(-abs(dl)*(30.-12.*ouv))*step(ax,.9999)*am;
    col=mix(col,oe*force,dans)+mix(i2,i1,.4)*bord*(.5+.5*ouv)*force*1.4;gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
   }`}));m.rotation.x=-T2;m.position.y=-PROF;m.frustumCulled=false;return m}

/* poussières d'étoiles qui montent du gouffre, visibles dans les vides */
function poussieres(n=90){const im=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-T2),new T.MeshBasicMaterial({map:lueurRonde(),transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,color:0xcfd8ff}),n),P=Array.from({length:n},()=>({x:rnd(-1,1),z:rnd(-1,1),y:rnd(),v:rnd(.5,.15),s:rnd(.2,.07),p:rnd(TAU)}));im.frustumCulled=false;
  im.maj=(dt,t)=>{P.forEach((p,i)=>{p.y+=p.v*dt*.09;if(p.y>1){p.y=0;p.x=rnd(-1,1);p.z=rnd(-1,1)}const k=1+(1-p.y)*.5;_p.set(p.x*V.WH*.5*k+Math.sin(t*.4+p.p)*.3,-14+p.y*13.4,p.z*(V.zB-V.zH)*.5*k);_s.setScalar(p.s*(.5+.5*Math.sin(t*2.3+p.p*7))*Math.min(1,p.y*6,(1-p.y)*6));im.setMatrixAt(i,_m.compose(_p,_q.identity(),_s))});im.instanceMatrix.needsUpdate=true};return im}

/* reflets : un ciel peint très sombre avec quelques lueurs, pour que l'or brille */
function reflets(){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'#ffe9c4');g.addColorStop(.1,'#b99ad8');g.addColorStop(.32,'#2c2052');g.addColorStop(.5,'#0a0716');g.addColorStop(1,'#020106');x.fillStyle=g;x.fillRect(0,0,1024,512);
  for(const[u,v,r,col]of[[150,60,150,'#fff6dc'],[420,90,120,'#8fb0ff'],[690,50,170,'#ffcf8a'],[900,110,120,'#d58cff'],[560,170,90,'#6fffe6'],[60,190,80,'#ff9a6a']]){const q=x.createRadialGradient(u,v,0,u,v,r);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(u-r,v-r,2*r,2*r)}
  const t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.encoding=T.sRGBEncoding;const p=new T.PMREMGenerator(R),e=p.fromEquirectangular(t).texture;p.dispose();t.dispose();return e}
