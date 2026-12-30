/* Banc des gestes : des milliers de gestes fabriqués, avec des mains, des prises, des vitesses et des tremblements différents, passent par gestes.js.
     node baguette/outils/tgestes.mjs [nombre par geste]     MONTRE=casse : détaille ses ratés     MODE=''|juste|autre : un seul des trois tableaux
   Un geste est une suite de rotations de l'avant-bras et du poignet, à la vitesse douce d'un vrai mouvement (départ et arrêt progressifs). */
import{createRequire}from'node:module';const G=createRequire(import.meta.url)('../gestes.js');
const N=+process.argv[2]||600;let graine=12345;const al=()=>{graine=(graine*1664525+1013904223)>>>0;return graine/4294967296},entre=(a,b)=>a+(b-a)*al(),D=Math.PI/180;
/* quaternions [w,x,y,z] */
const qm=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const qa=(x,deg)=>{const h=deg*D/2,n=Math.hypot(...x)||1,s=Math.sin(h)/n;return[Math.cos(h),x[0]*s,x[1]*s,x[2]*s]},rot=(q,v)=>{const r=qm(qm(q,[0,...v]),[q[0],-q[1],-q[2],-q[3]]);return r.slice(1)};
/* les angles de l'événement deviceorientation */
const angles=q=>{const x=rot(q,[1,0,0]),y=rot(q,[0,1,0]),z=rot(q,[0,0,1]);let b=Math.asin(Math.max(-1,Math.min(1,y[2]))),a=Math.atan2(-y[0],y[1]),g=Math.atan2(-x[2],z[2]);
  /* gamma reste entre -90 et 90 : au-delà, beta passe de l'autre côté, comme sur un vrai téléphone */
  if(g>Math.PI/2||g<-Math.PI/2){b=Math.PI-b;if(b>Math.PI)b-=2*Math.PI;a+=Math.PI;g+=g>0?-Math.PI:Math.PI}return[((a/D)%360+360)%360,b/D,g/D].map(v=>Math.round(v*10)/10)};
const doux=k=>k*k*k*(10-15*k+6*k*k);
/* le geste : une liste d'étapes {d durée, f(k) → quaternion à appliquer dans le repère de la personne (x droite, y devant, z haut)} */
function joue(etapes,o){const hz=o.hz,cap=qa([0,0,1],o.cap),base=qm(qa([1,0,0],o.e),qa([0,1,0],o.roulis));/* e : hauteur de la pointe ; roulis : l'écran penché à gauche ou à droite */
  const T=[];let t=0,q=[1,0,0,0],i=0,te=0;const fin=etapes.reduce((s,e)=>s+e.d,0),ph=[al()*7,al()*7,al()*7],tr=o.trem;
  let avant=[1,0,0,0];while(t<fin){while(i<etapes.length-1&&t-te>=etapes[i].d){avant=qm(etapes[i].f(1,avant),avant);te+=etapes[i].d;i++}
    const k=Math.min(1,(t-te)/etapes[i].d);q=qm(etapes[i].f(k,avant),avant);
    const w=qm(qa([1,0,0],tr*Math.sin(t*50+ph[0])+tr*1.6*Math.sin(t*5+ph[1])),qa([0,0,1],tr*Math.sin(t*44+ph[2])+tr*1.6*Math.sin(t*4+ph[0])));
    T.push([t,...angles(qm(cap,qm(w,qm(q,base))))]);t+=1/hz*entre(.8,1.2)}return T}
const rien=d=>({d,f:()=>[1,0,0,0]}),tour=(axe,deg,d,prof=doux)=>({d,f:k=>qa(typeof axe==='function'?axe():axe,deg*prof(k))});
/* chaque geste, comme des gens différents le feraient */
const FAIT={
  casse(o){const vr=entre(-45,45),elan=al()<.7?entre(10,55):0,c=entre(55,115);return[rien(entre(.1,.6)),...(elan?[tour([1,0,0],elan,entre(.22,.5)),rien(entre(0,.12))]:[]),(z=>({d:z.d,f:k=>qm(qa([0,Math.cos(o.e*D),Math.sin(o.e*D)],vr*doux(k)),z.f(k))}))(tour([1,al()*.3-.15,al()*.5-.25],-(c+elan*.7),entre(.13,.26))),tour([1,0,0],entre(3,16),.12),rien(entre(.15,.5))]},
  nuit(o){return[rien(entre(.1,.6)),tour([1,0,al()*.3-.15],-(o.e+entre(38,75)),entre(.95,2.1)),rien(entre(.25,.7))]},
  lumiere(o){return[rien(entre(.1,.5)),tour([1,0,al()*.2-.1],Math.max(30,entre(72,96)-o.e),entre(.35,1.1)),rien(entre(.45,.9))]},
  lierre(o){const R=entre(14,34),n=entre(1.15,2),s=al()<.5?1:-1,d=entre(.55,1.2)*n,ec=entre(.7,1.3),p0=al()*7;
    return[rien(entre(.1,.4)),{d,f:k=>{const a=p0+s*2*Math.PI*n*(k<.12?k*k/.12*.5+k*.5:k);return qm(qa([1,0,0],R*ec*(Math.sin(a)-Math.sin(p0))),qa([0,0,1],R*(Math.cos(a)-Math.cos(p0))))}},rien(.15)]},
  envers(o){/* l'avant-bras tourne ; la baguette fait un angle avec lui */const an=entre(0,38),y=[Math.sin(o.lat*D)*Math.sin(an*D),Math.cos((o.e-an)*D),Math.sin((o.e-an)*D)];return[rien(entre(.1,.5)),tour(y,(al()<.5?1:-1)*entre(82,140),entre(.28,.8)),rien(entre(.15,.4))]},
  givre(o){const A=entre(18,38),f=entre(2.1,4.2),n=entre(2.6,4.5),v=entre(-.35,.35);return[rien(entre(.1,.4)),{d:n/f,f:k=>{const a=2*Math.PI*n*k,x=A*Math.sin(a)*Math.min(1,k*n*2+.3);return qm(qa([0,0,1],x),qa([1,0,0],v*x+3*Math.sin(a*2.1)))}},rien(.12)]},
  /* ce qui n'est pas un geste : on tient, on parle, on montre le téléphone au voisin */
  rien(o){return[rien(entre(.3,.9)),tour([al()-.5,al()-.5,al()-.5],entre(4,16),entre(.4,1)),rien(entre(.2,.5))]}};
const VOULU=process.env.VOULU||'';/* vide : le téléphone n'explique rien ; 'juste' : il explique ce geste ; 'autre' : un autre */
function essai(g,mode){const o={cap:entre(0,360),e:g==='lumiere'?entre(-5,55):entre(5,62),roulis:entre(-50,50),trem:entre(.2,1.1),hz:al()<.25?30:60,lat:entre(-90,90)},L=Object.keys(FAIT).filter(x=>x!=='rien'&&x!==g),v=mode==='juste'?g:mode==='autre'?L[al()*L.length|0]:'';
  const T=joue(FAIT[g](o),o),S=G.suivi({voulu:()=>v});let r='',tr=0;S.ajoute(-.02,...T[0].slice(1));S.debut();for(const p of T){r=S.ajoute(...p);if(r){tr=p[0];break}}const f=r?{g:r}:S.fin();return{g:f.g,mot:f.mot,tot:!!r,tr,dur:T[T.length-1][0],o,v,T}}
let souci=0;for(const mode of(process.env.MODE!==undefined?[process.env.MODE]:['','juste','autre'])){console.log('\n— le téléphone explique : '+(mode||'rien')+' —');const C={};for(const g in FAIT){if(g==='rien'&&mode==='juste')continue;C[g]={};let tot=0;for(let i=0;i<N;i++){const e=essai(g,mode);C[g][e.g||'(raté)']=(C[g][e.g||'(raté)']||0)+1;if(e.tot)tot++;if(process.env.MONTRE===g&&e.g!==g&&i<200)console.log(JSON.stringify([e.g,e.mot,e.v,e.o,e.tr,e.dur]))}
    const ok=(g==='rien'?C[g]['(raté)']||0:C[g][g]||0)/N,min=g==='rien'?.97:mode==='juste'?.97:mode===''?.95:.9;if(ok<min)souci++;console.log((ok<min?'✗ ':'✓ ')+g.padEnd(8),(ok*100).toFixed(1).padStart(5)+' %','reconnu avant que le pouce se lève : '+(tot/N*100).toFixed(0)+' %',JSON.stringify(C[g]))}}
console.log(souci?'\n'+souci+' geste(s) sous le seuil':'\nTout passe');process.exit(souci?1:0);
