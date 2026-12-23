/* La voyante : outils de dessin et décor (nappe de velours brodée, bougies, boule de cristal).
   Tout est dessiné dans la page, aucune image n'est chargée. */
'use strict';
const TAU=Math.PI*2,RAD=Math.PI/180;
const borne=(v,a,b)=>v<a?a:v>b?b:v,mel=(a,b,t)=>a+(b-a)*t;
const doux=t=>t*t*(3-2*t),sortie=t=>1-Math.pow(1-t,3),entree=t=>t*t*t;
const ressort=t=>1+2.70158*Math.pow(t-1,3)+1.70158*Math.pow(t-1,2); // dépasse un peu puis se pose
function graine(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const toile=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
function rectRond(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
/* dorure : un dégradé à reflets, comme une feuille d'or */
function dorure(c,x0,y0,x1,y1){const g=c.createLinearGradient(x0,y0,x1,y1);
  [[0,'#b07d22'],[.16,'#f3d98c'],[.3,'#c9962f'],[.46,'#fff3c4'],[.6,'#d6a640'],[.76,'#f7e2a0'],[.9,'#a87420'],[1,'#e2bb5c']].forEach(s=>g.addColorStop(s[0],s[1]));return g}
function laiton(c,x,y,a){const g=c.createConicGradient(a||0,x,y);
  [[0,'#5c3d0e'],[.1,'#f6dd92'],[.22,'#8a6418'],[.36,'#fff2bd'],[.48,'#6b4a12'],[.6,'#e8c46a'],[.74,'#7a5514'],[.87,'#fbe6a2'],[1,'#5c3d0e']].forEach(s=>g.addColorStop(s[0],s[1]));return g}
/* petite étoile à quatre branches */
function etincelle(c,x,y,r,a){c.save();c.translate(x,y);if(a)c.rotate(a);c.beginPath();
  for(let i=0;i<8;i++){const q=i*TAU/8,k=i%2?r*.22:r;c.lineTo(Math.cos(q)*k,Math.sin(q)*k)}c.closePath();c.restore()}
function etoile(c,x,y,r,n,k,a){c.beginPath();for(let i=0;i<n*2;i++){const q=(a||0)-Math.PI/2+i*Math.PI/n,d=i%2?r*k:r;c.lineTo(x+Math.cos(q)*d,y+Math.sin(q)*d)}c.closePath()}
/* halos colorés tout prêts, à poser en lumière ajoutée */
const HALOS={};
function halo(col){const k=col.join();if(HALOS[k])return HALOS[k];const s=toile(128,128),x=s.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,rgba(col,1));g.addColorStop(.25,rgba(col,.55));g.addColorStop(.55,rgba(col,.16));g.addColorStop(1,rgba(col,0));x.fillStyle=g;x.fillRect(0,0,128,128);return HALOS[k]=s}
function pose(c,col,x,y,r,a){if(a<=0||r<=0)return;c.globalAlpha=Math.min(1,a);c.drawImage(halo(col),x-r,y-r,r*2,r*2);c.globalAlpha=1}
function grain(t,force,sd){const s=toile(t,t),x=s.getContext('2d'),d=x.createImageData(t,t),R=graine(sd||3);
  for(let i=0;i<d.data.length;i+=4){const v=R();d.data[i]=d.data[i+1]=d.data[i+2]=v<.5?0:255;d.data[i+3]=Math.abs(v-.5)*2*force}x.putImageData(d,0,0);return s}

/* ---------- la nappe : velours prune, plis, broderies au fil d'or ---------- */
function fil(x,trace,lw,alpha){
  x.save();x.lineCap='round';x.lineJoin='round';
  x.globalAlpha=alpha*.5;x.strokeStyle='#12040f';x.lineWidth=lw*1.7;x.translate(0,lw*.4);trace();x.stroke();x.translate(0,-lw*.4);
  x.globalAlpha=alpha;x.strokeStyle='#9c7220';x.lineWidth=lw;trace();x.stroke();
  x.strokeStyle='#f0d488';x.lineWidth=lw*.5;x.setLineDash([lw*1.5,lw*1.2]);trace();x.stroke();
  x.restore()}
function fabNappe(L){
  const {W,H,u,zone:Z}=L,k=L.dpr||1,c=toile(W*k,H*k),x=c.getContext('2d'),R=graine(11);x.scale(k,k);
  let g=x.createRadialGradient(Z.cx,Z.cy,0,Z.cx,Z.cy,Math.hypot(W,H)*.62);
  g.addColorStop(0,'#5a2069');g.addColorStop(.45,'#40154f');g.addColorStop(1,'#210b2c');x.fillStyle=g;x.fillRect(0,0,W,H);
  /* moirures du velours : le poil accroche la lumière par plaques */
  for(let i=0;i<46;i++){const px=R()*W,py=R()*H,r=(10+R()*26)*u,cl=R()<.5,q=x.createRadialGradient(px,py,0,px,py,r);
    q.addColorStop(0,cl?'rgba(214,132,232,.075)':'rgba(6,0,14,.15)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(px-r,py-r,2*r,2*r)}
  /* plis */
  for(let i=0;i<5;i++){const px=R()*W,py=R()*H,a=(R()-.5)*1.1+(i%2?Math.PI/2:0),w=(6+R()*8)*u;x.save();x.translate(px,py);x.rotate(a);
    const q=x.createLinearGradient(0,-w,0,w);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(.3,'rgba(4,0,10,.11)');q.addColorStop(.5,'rgba(228,160,240,.05)');q.addColorStop(.7,'rgba(4,0,10,.08)');q.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=q;x.fillRect(-W*2,-w,W*4,w*2);x.restore()}
  /* grain et sens du poil */
  const gr=grain(256,46,5);x.save();x.globalCompositeOperation='overlay';x.fillStyle=x.createPattern(gr,'repeat');x.fillRect(0,0,W,H);
  x.globalAlpha=.5;x.scale(7,1);x.fillRect(0,0,W/7,H);x.restore();

  /* broderies */
  const A=.7,lw=Math.max(1.4,u*.23);
  const m1=1.5*u,m2=2.7*u;
  fil(x,()=>rectRond(x,m1,m1,W-2*m1,H-2*m1,2.4*u),lw*1.3,A);
  fil(x,()=>rectRond(x,m2,m2,W-2*m2,H-2*m2,1.6*u),lw*.8,A*.8);
  for(const[cx,cy]of[[m1,m1],[W-m1,m1],[W-m1,H-m1],[m1,H-m1]]){ // éventails des angles
    for(const r of[7.5,9.6])fil(x,()=>{x.beginPath();x.arc(cx,cy,r*u,0,TAU)},lw,A*.75);
    x.save();x.beginPath();x.rect(m1,m1,W-2*m1,H-2*m1);x.clip();
    for(let k=0;k<12;k++){const q=k*TAU/12;fil(x,()=>{x.beginPath();x.moveTo(cx+Math.cos(q)*3*u,cy+Math.sin(q)*3*u);x.lineTo(cx+Math.cos(q)*7.5*u,cy+Math.sin(q)*7.5*u)},lw*.7,A*.6)}
    x.restore()}
  /* grande roue céleste au milieu de la table */
  const Rm=Math.min(Z.w*.34,Z.h*.56),cx=Z.cx,cy=Z.cy;
  for(const k of[1,.93,.6,.56])fil(x,()=>{x.beginPath();x.arc(cx,cy,Rm*k,0,TAU)},k===1?lw*1.4:lw*.9,A);
  for(let i=0;i<12;i++){const q=i*TAU/12+TAU/24;fil(x,()=>{x.beginPath();x.moveTo(cx+Math.cos(q)*Rm*.6,cy+Math.sin(q)*Rm*.6);x.lineTo(cx+Math.cos(q)*Rm*.93,cy+Math.sin(q)*Rm*.93)},lw*.8,A*.85);
    const q2=i*TAU/12,px=cx+Math.cos(q2)*Rm*.765,py=cy+Math.sin(q2)*Rm*.765;
    if(i%3===0)fil(x,()=>etoile(x,px,py,Rm*.085,5,.45,q2+Math.PI/2),lw*.8,A);
    else if(i%3===1)fil(x,()=>{x.beginPath();x.arc(px,py,Rm*.06,q2+.9,q2+TAU-.9);x.arc(px+Math.cos(q2)*Rm*.035,py+Math.sin(q2)*Rm*.035,Rm*.045,q2+TAU-1.25,q2+1.25,true);x.closePath()},lw*.8,A);
    else fil(x,()=>etincelle(x,px,py,Rm*.08,q2),lw*.8,A)}
  for(let i=0;i<16;i++){const q=i*TAU/16,r1=Rm*.2,r2=Rm*(i%2?.38:.5),w=TAU/50; // soleil central
    fil(x,()=>{x.beginPath();x.moveTo(cx+Math.cos(q-w*2.2)*r1,cy+Math.sin(q-w*2.2)*r1);x.lineTo(cx+Math.cos(q)*r2,cy+Math.sin(q)*r2);x.lineTo(cx+Math.cos(q+w*2.2)*r1,cy+Math.sin(q+w*2.2)*r1)},lw*.85,A)}
  fil(x,()=>{x.beginPath();x.arc(cx,cy,Rm*.17,0,TAU)},lw*1.1,A);fil(x,()=>{x.beginPath();x.arc(cx,cy,Rm*.11,0,TAU)},lw*.7,A*.8);
  for(let i=0;i<24;i++){const q=i*TAU/24,d=Rm*1.07;fil(x,()=>{x.beginPath();x.arc(cx+Math.cos(q)*d,cy+Math.sin(q)*d,i%2?u*.22:u*.42,0,TAU)},lw*.8,A*.8)}
  /* semis d'étoiles */
  for(let i=0;i<70;i++){const px=m2+R()*(W-2*m2),py=m2+R()*(H-2*m2),d=Math.hypot(px-cx,py-cy);if(d<Rm*1.16)continue;
    const r=(.5+R()*1.1)*u;if(R()<.55)fil(x,()=>etincelle(x,px,py,r,R()*.6),lw*.6,A*.55);else fil(x,()=>{x.beginPath();x.arc(px,py,r*.22,0,TAU)},lw*.6,A*.5)}
  /* bords dans l'ombre */
  g=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.hypot(W,H)*.56);g.addColorStop(0,'rgba(6,0,12,0)');g.addColorStop(1,'rgba(6,0,12,.62)');x.fillStyle=g;x.fillRect(0,0,W,H);
  return c}

/* ---------- bougie vue de dessus ---------- */
function vacille(t,k){return .78+.12*Math.sin(t*11.3+k*5)+.07*Math.sin(t*23.7+k*9)+.05*Math.sin(t*5.1+k*2.3)}
function lueurBougie(c,b,t,f){ // nappe de lumière chaude, à poser en lumière ajoutée
  if(b.feu<=.01)return;const v=vacille(t,b.k)*b.feu*f;pose(c,[255,150,60],b.x,b.y,b.r*9,.36*v);pose(c,[255,196,110],b.x,b.y,b.r*4,.26*v)}
function dessineBougie(c,b,t){
  const {x,y,r}=b;
  c.save();
  let g=c.createRadialGradient(x+r*.25,y+r*.35,r*.6,x+r*.25,y+r*.35,r*1.7);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x+r*.25,y+r*.35,r*1.7,0,TAU);c.fill();
  c.fillStyle=laiton(c,x,y,b.k);c.beginPath();c.arc(x,y,r,0,TAU);c.fill(); // coupelle
  c.lineWidth=r*.05;c.strokeStyle='rgba(40,22,4,.8)';c.stroke();
  g=c.createRadialGradient(x-r*.15,y-r*.2,r*.1,x,y,r*.84);g.addColorStop(0,'#7a5616');g.addColorStop(.7,'#4a3009');g.addColorStop(1,'#2a1a04');c.fillStyle=g;c.beginPath();c.arc(x,y,r*.82,0,TAU);c.fill();
  c.strokeStyle='rgba(255,236,170,.55)';c.lineWidth=r*.035;c.beginPath();c.arc(x,y,r*.82,0,TAU);c.stroke();
  /* cire : le bord de la bougie, la cire fondue au creux, la mèche */
  const R=graine(b.k*97+3);c.fillStyle='#d9c594';for(let i=0;i<3;i++){const q=R()*TAU,d=r*(.6+R()*.08);c.beginPath();c.ellipse(x+Math.cos(q)*d,y+Math.sin(q)*d,r*.13,r*.08,q,0,TAU);c.fill()} // coulures
  g=c.createRadialGradient(x-r*.14,y-r*.16,r*.1,x,y,r*.56);g.addColorStop(0,'#f4e6c0');g.addColorStop(.75,'#e2cd9a');g.addColorStop(1,'#b99a5e');c.fillStyle=g;c.beginPath();c.arc(x,y,r*.55,0,TAU);c.fill();
  c.strokeStyle='rgba(90,60,20,.55)';c.lineWidth=r*.03;c.stroke();
  const al=b.feu>.3;g=c.createRadialGradient(x,y,0,x,y,r*.4);g.addColorStop(0,al?'#ffcf7a':'#cdb37c');g.addColorStop(.7,al?'#e8a94e':'#bfa46c');g.addColorStop(1,al?'#b97a2c':'#a88c56');c.fillStyle=g;c.beginPath();c.arc(x,y,r*.39,0,TAU);c.fill();
  c.strokeStyle='rgba(255,246,220,.5)';c.lineWidth=r*.025;c.beginPath();c.arc(x,y,r*.39,3.6,5.4);c.stroke();
  c.strokeStyle='#2b1a12';c.lineWidth=r*.055;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x+r*.04,y-r*.1);c.stroke();
  /* flamme : vue de dessus, une goutte de lumière qui penche */
  if(b.feu>.01){const v=vacille(t,b.k),f=b.feu,a=b.vent!=null?b.vent:-Math.PI/2+.5*Math.sin(t*2.3+b.k*3)+.25*Math.sin(t*6.1+b.k),l=r*(.5+.14*v)*f*(1+(b.souffle||0)*1.5),w=r*.19*f;
    c.globalCompositeOperation='lighter';pose(c,[255,160,60],x,y,r*1.5,.42*v*f);c.globalCompositeOperation='source-over';
    c.translate(x,y-r*.02);c.rotate(a+Math.PI/2);
    const goutte=(k,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,-l*k);c.bezierCurveTo(w*k*1.25,-l*k*.35,w*k,w*k*.9,0,w*k);c.bezierCurveTo(-w*k,w*k*.9,-w*k*1.25,-l*k*.35,0,-l*k);c.fill()};
    goutte(1.3,'rgba(255,110,24,.75)');goutte(1,'rgba(255,186,60,.96)');goutte(.6,'rgba(255,248,216,.98)')}
  c.restore()}

/* ---------- boule de cristal sur son socle de laiton ---------- */
const PALETTES={
  calme:[[120,70,255],[60,170,255],[200,90,255],[40,90,220]],
  parle:[[255,214,120],[255,150,220],[150,120,255],[255,244,210]],
  orage:[[120,220,255],[255,255,255],[90,120,255],[200,240,255]],
  rouge:[[255,90,80],[255,180,90],[255,70,150],[255,230,200]]};
function dessineBoule(c,B,t,E){
  const {x,y,r}=B,e=E.e,pal=PALETTES[E.pal]||PALETTES.calme,p=.5+.5*Math.sin(t*1.7);
  c.save();
  /* lueur portée sur la nappe */
  c.globalCompositeOperation='lighter';pose(c,pal[0],x,y,r*(2.5+.9*e),.3+.4*e+.06*p);pose(c,pal[1],x+r*.5,y+r*.6,r*1.5,.18+.2*e);
  c.globalCompositeOperation='source-over';
  let g=c.createRadialGradient(x+r*.2,y+r*.3,r*.8,x+r*.2,y+r*.3,r*1.75);g.addColorStop(0,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x+r*.2,y+r*.3,r*1.75,0,TAU);c.fill();
  /* socle : couronne de laiton perlée */
  c.fillStyle=laiton(c,x,y,.7);c.beginPath();c.arc(x,y,r*1.24,0,TAU);c.arc(x,y,r*.96,0,TAU,true);c.fill('evenodd');
  c.strokeStyle='rgba(36,20,4,.85)';c.lineWidth=r*.03;c.beginPath();c.arc(x,y,r*1.24,0,TAU);c.stroke();
  c.strokeStyle='rgba(255,240,180,.5)';c.lineWidth=r*.02;c.beginPath();c.arc(x,y,r*1.19,0,TAU);c.stroke();
  c.strokeStyle='rgba(50,30,6,.7)';c.beginPath();c.arc(x,y,r*1.045,0,TAU);c.stroke();
  for(let i=0;i<20;i++){const q=i*TAU/20,px=x+Math.cos(q)*r*1.118,py=y+Math.sin(q)*r*1.118,pr=r*.048;
    g=c.createRadialGradient(px-pr*.4,py-pr*.4,0,px,py,pr);g.addColorStop(0,'#fff6cf');g.addColorStop(.5,'#d9aa45');g.addColorStop(1,'#5c3d0e');c.fillStyle=g;c.beginPath();c.arc(px,py,pr,0,TAU);c.fill()}
  /* le verre et ce qui tourne dedans */
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
  g=c.createRadialGradient(x-r*.2,y-r*.25,r*.05,x,y,r);g.addColorStop(0,'#3b2a86');g.addColorStop(.55,'#1b0f4c');g.addColorStop(1,'#07031c');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  c.globalCompositeOperation='lighter';
  for(let i=0;i<9;i++){const s=i%2?1:-1,a=t*(.22+.06*i)*s*(1+e*1.4)+i*2.1,rr=r*(.12+.5*Math.pow(Math.sin(t*.27+i*1.7),2)),px=x+Math.cos(a)*rr,py=y+Math.sin(a*1.27+i)*rr*.92;
    pose(c,pal[i%pal.length],px,py,r*(.5+.22*Math.sin(t*.45+i*2)),.32+.2*e)}
  pose(c,[255,255,255],x+Math.cos(t*.6)*r*.12,y+Math.sin(t*.8)*r*.12,r*(.26+.2*e+.05*p),.22+.3*e);
  const R=graine(41);for(let i=0;i<34;i++){const a=R()*TAU+t*(.05+R()*.12),d=Math.sqrt(R())*r*.9,tw=.5+.5*Math.sin(t*(2+R()*4)+i);
    pose(c,[255,246,230],x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.02+R()*.03),tw*(.5+.5*e))}
  c.globalCompositeOperation='source-over';
  g=c.createRadialGradient(x,y,r*.62,x,y,r);g.addColorStop(0,'rgba(4,0,16,0)');g.addColorStop(.86,'rgba(4,0,16,.42)');g.addColorStop(1,'rgba(4,0,16,.8)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  c.restore();
  /* reflets du verre */
  c.save();c.translate(x-r*.36,y-r*.42);c.rotate(-.7);g=c.createRadialGradient(0,0,0,0,0,r*.4);g.addColorStop(0,'rgba(255,255,255,.72)');g.addColorStop(.5,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');
  c.scale(1,.5);c.fillStyle=g;c.beginPath();c.arc(0,0,r*.4,0,TAU);c.fill();c.restore();
  c.fillStyle='rgba(255,255,255,.95)';c.beginPath();c.arc(x-r*.52,y-r*.5,r*.045,0,TAU);c.fill();
  c.lineCap='round';c.strokeStyle='rgba(214,196,255,.4)';c.lineWidth=r*.05;c.beginPath();c.arc(x,y,r*.86,.35,1.25);c.stroke();
  c.strokeStyle='rgba(232,220,255,.55)';c.lineWidth=r*.022;c.beginPath();c.arc(x,y,r*.99,0,TAU);c.stroke();
  c.restore()}
