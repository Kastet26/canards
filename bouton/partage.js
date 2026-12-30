/* Le bouton interdit : ce que la tablette et les écrans de la soirée dessinent tous (ensemble/bouton.js), sur une toile 2D ordinaire.
     DESSINS.yeux(c,L,H,t,{x,y,ouvert,graine,paires,haut})   des yeux dans le noir : x, y le regard (-1 à 1), ouvert de 0 à 1
     DESSINS.rayons(c,L,H,t,{x,y,k})                    les deux faisceaux d'un gyrophare qui tourne, depuis (x,y), force k
     DESSINS.confettis(n,L,H,{x,y,force})               rend {peint(c,dt) → vrai tant qu'il en reste}
     DESSINS.fissures(L,H,x,y,graine)                   rend une toile : une vitre fendue depuis (x,y) */
'use strict';
const DESSINS=(()=>{
const TAU=Math.PI*2,borne=(x,a,b)=>Math.max(a,Math.min(b,x)),alea=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},toile=(l,h)=>{const k=document.createElement('canvas');k.width=Math.max(1,Math.round(l));k.height=Math.max(1,Math.round(h));return k};
/* l'iris, dessiné une fois : des fibres, un anneau sombre, une pupille */
let IR=null;function iris(){if(IR)return IR;const n=256,k=toile(n,n),c=k.getContext('2d'),r=alea(7);c.translate(n/2,n/2);let g=c.createRadialGradient(0,0,20,0,0,124);g.addColorStop(0,'#ffe27a');g.addColorStop(.45,'#f29a1c');g.addColorStop(.85,'#a83f07');g.addColorStop(1,'#2a0d02');c.fillStyle=g;c.beginPath();c.arc(0,0,124,0,TAU);c.fill();
  for(let i=0;i<420;i++){const a=r()*TAU,d=44+r()*22,e=80+r()*40;c.strokeStyle=r()<.5?'rgba(255,226,130,'+(.12+r()*.3)+')':'rgba(70,18,0,'+(.12+r()*.3)+')';c.lineWidth=.6+r()*1.8;c.beginPath();c.moveTo(Math.cos(a)*d,Math.sin(a)*d);const b=a+(r()-.5)*.16;c.lineTo(Math.cos(b)*e,Math.sin(b)*e);c.stroke()}
  g=c.createRadialGradient(0,0,30,0,0,60);g.addColorStop(0,'#000');g.addColorStop(.82,'#050100');g.addColorStop(1,'rgba(20,4,0,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,60,0,TAU);c.fill();return IR=k}
let BL=null;function blanc(){if(BL)return BL;const k=toile(256,256),c=k.getContext('2d'),r=alea(3),g=c.createRadialGradient(120,110,10,128,128,128);g.addColorStop(0,'#fff6e2');g.addColorStop(.6,'#e3d2b4');g.addColorStop(1,'#7c5c46');c.fillStyle=g;c.fillRect(0,0,256,256);
  c.lineCap='round';for(let i=0;i<16;i++){let a=r()*TAU,x=128+Math.cos(a)*126,y=128+Math.sin(a)*126;c.strokeStyle='rgba(170,30,18,.38)';for(let j=0;j<9;j++){c.lineWidth=2.2*(1-j/10);c.beginPath();c.moveTo(x,y);a+=(r()-.5)*.9;x-=Math.cos(a)*7;y-=Math.sin(a)*7;c.lineTo(x,y);c.stroke()}}return BL=k}
/* un œil de largeur 2R, centré sur 0,0 ; m : 1 à gauche, -1 à droite (le coin extérieur remonte) */
function oeil(c,R,x,y,ouv,m,bas){if(ouv<.02)return;const h=R*.86*ouv,hb=R*.62*Math.min(1,ouv*(bas||1));c.save();
  c.beginPath();c.moveTo(-R,m*R*.10);c.bezierCurveTo(-R*.62,-h*1.18-m*R*.10,R*.55,-h*1.18+m*R*.10,R,-m*R*.10);c.bezierCurveTo(R*.55,hb,-R*.55,hb,-R,m*R*.10);c.closePath();
  c.save();c.shadowColor='rgba(255,150,40,.55)';c.shadowBlur=R*.5;c.fillStyle='#2a1206';c.fill();c.restore();c.clip();
  c.drawImage(blanc(),-R,-R,2*R,2*R);const ri=R*.60,ix=x*R*.40,iy=y*R*.26;c.drawImage(iris(),ix-ri,iy-ri,2*ri,2*ri);
  c.fillStyle='rgba(255,255,255,.92)';c.beginPath();c.ellipse(ix*.8-ri*.34,iy*.8-ri*.36,ri*.17,ri*.13,-.5,0,TAU);c.fill();c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.arc(ix*.8+ri*.3,iy*.8+ri*.32,ri*.07,0,TAU);c.fill();
  const g=c.createLinearGradient(0,-h,0,hb);g.addColorStop(0,'rgba(8,2,0,.92)');g.addColorStop(.38,'rgba(8,2,0,.15)');g.addColorStop(.75,'rgba(8,2,0,0)');g.addColorStop(1,'rgba(8,2,0,.5)');c.fillStyle=g;c.fillRect(-R,-R*1.2,2*R,2.4*R);c.restore();
  c.save();c.lineWidth=R*.05;c.strokeStyle='#1c0a04';c.beginPath();c.moveTo(-R,m*R*.10);c.bezierCurveTo(-R*.62,-h*1.18-m*R*.10,R*.55,-h*1.18+m*R*.10,R,-m*R*.10);c.stroke();c.restore()}
/* un clignement naturel : 0 (fermé) à 1, d'après l'heure et la graine */
function cligne(t,g){const p=3.1+(g%7)*.37,u=(t+g*1.7)%p;return u<.2?Math.abs(u-.1)/.1:1}
/* les paires de la foule sont posées une fois pour toutes, d'après la graine : loin les unes des autres, et hors du bandeau du haut (haut : sa part de l'écran) */
const places=new Map();function foule(n,L,H,g,haut){const k=[n,L|0,H|0,g,haut].join();if(places.has(k))return places.get(k);const r=alea(g),R0=Math.min(L*.17,H*.24),P=[{x:L/2,y:H*(.5+haut*.35),R:R0,d:0}];
  for(let i=1;i<n;i++)for(let e=0;e<60;e++){const R=R0*(.17+r()*.33),x=R*2.6+r()*(L-R*5.2),y=H*haut+R*1.3+r()*(H*(1-haut)-R*2.6);if(P.every(p=>Math.abs(p.x-x)>(p.R+R)*2.5||Math.abs(p.y-y)>(p.R+R)*1.15)){P.push({x,y,R,d:.5+r()*2.4});break}}
  if(places.size>8)places.clear();places.set(k,P);return P}
function yeux(c,L,H,t,o){foule(o.paires||1,L,H,o.graine||5,o.haut||0).forEach(({x,y,R,d},i)=>{const ouv=o.ouvert*borne((t-d)*2.4,0,1)*cligne(t,i*3+1);if(ouv<=0)return;const gx=borne(o.x+(i?(L/2-x)/L*.6:0),-1,1);
    for(const m of[1,-1]){c.save();c.translate(x-m*R*1.28,y);oeil(c,R,gx,o.y,ouv,m);c.restore()}})}
function rayons(c,L,H,t,{x=L/2,y=H/2,k=1}={}){const R=Math.hypot(L,H),a=t*2.5;c.save();c.globalCompositeOperation='lighter';for(const s of[0,Math.PI]){const b=a+s,g=c.createRadialGradient(x,y,R*.02,x,y,R*.95);g.addColorStop(0,'rgba(255,70,30,'+.85*k+')');g.addColorStop(.35,'rgba(255,30,10,'+.42*k+')');g.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=g;
    for(const o of[.42,.26,.12]){c.globalAlpha=.42;c.beginPath();c.moveTo(x,y);c.arc(x,y,R,b-o,b+o);c.closePath();c.fill()}}c.restore()}
const COUL=['#ff3b30','#ffcf50','#3cc8ff','#5dff8a','#ff5f9e','#ffffff','#ff9a3c','#b388ff'];
function confettis(n,L,H,{x=L/2,y=H*.55,force=1}={}){const P=[],m=Math.min(L,H);for(let i=0;i<n;i++){const a=-Math.PI/2+(Math.random()-.5)*2.5,v=m*(.7+Math.random()*1.5)*force;P.push({x,y,vx:Math.cos(a)*v*1.15,vy:Math.sin(a)*v,a:Math.random()*TAU,va:(Math.random()-.5)*11,p:Math.random()*TAU,vp:4+Math.random()*9,s:m*(.011+Math.random()*.014),c:COUL[i%COUL.length],f:Math.random()<.3})}
  return{peint(c,dt){let la=0;for(const p of P){if(p.y>H+30)continue;la++;const f=Math.exp(-1.5*dt);p.vx*=f;p.vy=p.vy*f+m*1.05*dt;p.x+=(p.vx+Math.sin(p.p*.6)*m*.05)*dt;p.y+=p.vy*dt;p.a+=p.va*dt;p.p+=p.vp*dt;const k=Math.cos(p.p);c.save();c.translate(p.x,p.y);c.rotate(p.a);c.scale(1,k);c.fillStyle=p.c;if(p.f){c.beginPath();c.arc(0,0,p.s*.6,0,TAU);c.fill()}else c.fillRect(-p.s/2,-p.s*.8,p.s,p.s*1.6);if(k<0){c.fillStyle='rgba(0,0,0,.25)';if(p.f)c.fill();else c.fillRect(-p.s/2,-p.s*.8,p.s,p.s*1.6)}c.restore()}return la>0}}}
function fissures(L,H,x,y,g){const k=toile(L,H),c=k.getContext('2d'),r=alea(g|0||1),R=Math.hypot(L,H),B=[],nb=15;for(let i=0;i<nb;i++){let a=(i+r()*.7)/nb*TAU,px=x,py=y,d=0;const P=[[x,y]];while(d<R*(.35+r()*.8)){const s=R*(.02+r()*.045);a+=(r()-.5)*.42;px+=Math.cos(a)*s;py+=Math.sin(a)*s;d+=s;P.push([px,py])}B.push(P)}
  const trait=(P,e)=>{for(const[o,w,co]of[[1.6*e,2.6*e,'rgba(0,0,0,.6)'],[-.8*e,1.3*e,'rgba(255,255,255,.85)'],[0,.7*e,'rgba(190,225,240,.95)']]){c.strokeStyle=co;c.lineWidth=w;c.beginPath();P.forEach(([a,b],i)=>i?c.lineTo(a+o,b+o):c.moveTo(a+o,b+o));c.stroke()}};const e=Math.max(1,Math.min(L,H)/700);
  /* les éclats, entre deux fentes : un voile plus clair ou plus sombre */
  for(let i=0;i<nb;i++){const A=B[i],D=B[(i+1)%nb],n=Math.min(A.length,D.length);for(let j=1;j<n-1;j++)if(r()<.6){c.fillStyle=r()<.5?'rgba(255,255,255,'+r()*.10+')':'rgba(0,0,0,'+r()*.24+')';c.beginPath();c.moveTo(...A[j]);c.lineTo(...A[j+1]);c.lineTo(...D[j+1]);c.lineTo(...D[j]);c.fill();if(r()<.5&&j<9)trait([A[j],[(A[j][0]+D[j][0])/2+(r()-.5)*14*e,(A[j][1]+D[j][1])/2+(r()-.5)*14*e],D[j]],e*.7)}}
  for(const P of B)trait(P,e);const G=c.createRadialGradient(x,y,0,x,y,R*.05);G.addColorStop(0,'rgba(255,255,255,.95)');G.addColorStop(.5,'rgba(220,240,250,.35)');G.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=G;c.fillRect(0,0,L,H);return k}
return{yeux,rayons,confettis,fissures,alea,borne,toile}})();
