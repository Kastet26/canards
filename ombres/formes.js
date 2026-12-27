/* Ombres chinoises : les silhouettes, toutes dessinées par le code (aucune image).
   Une forme est une fonction F.nom(c, o) qui trace et remplit dans le contexte c, en « unités » (la forme tient à peu près
   dans un carré de -1 à 1). L'encre (couleur de l'ombre) est déjà réglée par l'appelant, pour fillStyle et strokeStyle.
   o porte les paramètres vivants de la forme : t (temps), ouverture des ailes, gonflement, etc.
   perce() découpe des jours dans le cuir (la lumière passe), teinte() le colore comme une vraie marionnette de peau. */
'use strict';
const TAU=Math.PI*2,RAD=Math.PI/180;
const borne=(v,a,b)=>Math.min(b,Math.max(a,v)),mel=(a,b,k)=>a+(b-a)*k;
const doux=k=>k*k*(3-2*k),sortie=k=>1-(1-k)**3,entree=k=>k*k*k,ressort=k=>1+2.7*(k-1)**3+1.7*(k-1)**2;
function graine(s){let a=(s>>>0)||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const alea=(a,b)=>a+Math.random()*(b-a);
const ENCRE='#1c0d07',ROUGE='#7d170c',OCRE='#93500f',VERT='#1d4a2b',BLEU='#1b3452';

/* courbe lisse passant par des points (Catmull-Rom). Un point [x, y, 1] est un angle vif. */
function lisse(c,P,ferme=true){const n=P.length,g=i=>P[(i%n+n)%n];c.moveTo(P[0][0],P[0][1]);
  for(let i=0;i<(ferme?n:n-1);i++){const p0=ferme||i>0?g(i-1):P[0],p1=g(i),p2=ferme?g(i+1):P[i+1],p3=ferme||i<n-2?g(i+2):p2;
    const ax=p1[2]?p1[0]:p1[0]+(p2[0]-p0[0])/6,ay=p1[2]?p1[1]:p1[1]+(p2[1]-p0[1])/6,bx=p2[2]?p2[0]:p2[0]-(p3[0]-p1[0])/6,by=p2[2]?p2[1]:p2[1]-(p3[1]-p1[1])/6;
    c.bezierCurveTo(ax,ay,bx,by,p2[0],p2[1])}
  if(ferme)c.closePath()}
/* contour symétrique : la moitié droite, de haut en bas, donne le contour entier */
const sym=P=>P.concat(P.slice().reverse().filter(p=>Math.abs(p[0])>1e-6).map(p=>[-p[0],p[1],p[2]]));
const plein=(c,P)=>{c.beginPath();lisse(c,P);c.fill()};
const rond=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fill()};
const trait=(c,l,P,ferme)=>{c.lineWidth=l;c.beginPath();lisse(c,P,!!ferme);c.stroke()};
function perce(c,a,f){c.save();c.globalCompositeOperation='destination-out';c.globalAlpha=a;c.fillStyle=c.strokeStyle='#000';f();c.restore()}
function teinte(c,coul,f){c.save();c.globalCompositeOperation='source-atop';c.fillStyle=c.strokeStyle=coul;f();c.restore()}

const F={};

/* ---------- acte I : les ombres sages ---------- */
F.lune=c=>{rond(c,0,0,1);
  perce(c,.17,()=>{for(const[x,y,r]of[[-.38,-.3,.27],[.3,-.48,.16],[.44,.2,.3],[-.2,.48,.2],[-.66,.2,.1],[.06,-.02,.12],[-.02,.78,.08]])rond(c,x,y,r)})};

F.eventail=c=>{const a0=-162*RAD,a1=-18*RAD,R=1.5,r=.5,n=12,pas=(a1-a0)/n;c.save();c.translate(0,.72);c.lineCap='round';
  c.beginPath();c.moveTo(Math.cos(a0)*R,Math.sin(a0)*R);
  for(let i=0;i<n;i++){const b1=a0+pas*(i+1),bm=b1-pas/2;c.quadraticCurveTo(Math.cos(bm)*(R+.075),Math.sin(bm)*(R+.075),Math.cos(b1)*R,Math.sin(b1)*R)}
  c.arc(0,0,r,a1,a0,true);c.closePath();c.fill();
  for(let i=0;i<=n;i++){const b=a0+pas*i,bord=i===0||i===n;c.lineWidth=bord?.09:.04;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(b)*(bord?R+.03:r+.1),Math.sin(b)*(bord?R+.03:r+.1));c.stroke()}
  rond(c,0,0,.085);
  /* cordon et gland */
  c.lineWidth=.028;c.beginPath();c.moveTo(0,.06);c.bezierCurveTo(.02,.2,.2,.16,.2,.32);c.stroke();rond(c,.2,.36,.05);
  plein(c,[[.15,.39,1],[.25,.39,1],[.3,.7,1],[.1,.7,1]]);
  teinte(c,ROUGE,()=>{c.beginPath();c.arc(0,0,R*.93,a0+.04,a1-.04);c.arc(0,0,r+.16,a1-.04,a0+.04,true);c.closePath();c.fill()});
  /* une branche de prunier peinte sur la feuille */
  c.lineWidth=.035;c.beginPath();c.moveTo(-.95,-.62);c.bezierCurveTo(-.5,-.95,-.1,-.75,.3,-1.08);c.moveTo(-.38,-.86);c.bezierCurveTo(-.2,-1.05,-.3,-1.15,-.12,-1.28);c.moveTo(.02,-.9);c.bezierCurveTo(.3,-.82,.5,-.9,.78,-.78);c.stroke();
  perce(c,.75,()=>{for(const[x,y]of[[-.7,-.86],[-.3,-1.02],[-.1,-1.3],[.3,-1.1],[.52,-.86],[.8,-.8],[.1,-.74],[-.95,-.6]]){for(let k=0;k<5;k++)rond(c,x+Math.cos(k*TAU/5)*.055,y+Math.sin(k*TAU/5)*.055,.036)}});
  perce(c,.5,()=>{c.lineWidth=.014;for(let i=1;i<n;i++){const b=a0+pas*i;c.beginPath();c.moveTo(Math.cos(b)*(r+.2),Math.sin(b)*(r+.2));c.lineTo(Math.cos(b)*(R-.04),Math.sin(b)*(R-.04));c.stroke()}
    c.lineWidth=.02;c.beginPath();c.arc(0,0,r+.1,a0+.05,a1-.05);c.stroke();rond(c,0,0,.03);
    for(let i=0;i<5;i++){c.beginPath();c.moveTo(.11+i*.04,.44);c.lineTo(.1+i*.05,.68);c.stroke()}});
  c.restore()};

F.theiere=c=>{c.lineCap='round';
  c.beginPath();c.ellipse(0,.12,.66,.5,0,0,TAU);c.fill();
  plein(c,[[-.34,.54,1],[.34,.54,1],[.42,.7,1],[-.42,.7,1]]);
  c.beginPath();c.moveTo(-.38,-.28);c.quadraticCurveTo(0,-.64,.38,-.28);c.closePath();c.fill();rond(c,0,-.57,.09);
  plein(c,[[.5,.38],[.8,.22],[.95,-.1],[1.0,-.46,1],[1.16,-.42,1],[1.09,-.04],[.93,.34],[.6,.52]]);
  c.lineWidth=.13;c.beginPath();c.moveTo(-.52,-.16);c.bezierCurveTo(-1.16,-.38,-1.2,.44,-.54,.4);c.stroke();
  teinte(c,BLEU,()=>{c.beginPath();c.ellipse(0,.12,.58,.42,0,0,TAU);c.fill()});
  perce(c,.6,()=>{c.lineWidth=.022;c.beginPath();c.ellipse(0,.12,.6,.44,0,0,TAU);c.stroke();c.beginPath();c.moveTo(-.33,-.3);c.lineTo(.33,-.3);c.stroke();
    /* un décor de fleurs sur la panse */
    for(const[x,y,s]of[[0,.12,1],[-.36,.2,.6],[.34,.02,.6]]){for(let k=0;k<6;k++){c.beginPath();c.ellipse(x+Math.cos(k*TAU/6)*.1*s,y+Math.sin(k*TAU/6)*.1*s,.07*s,.035*s,k*TAU/6,0,TAU);c.fill()}rond(c,x,y,.03*s)}});
  /* un filet de vapeur */
  for(const[x,k]of[[1.1,1],[1.22,-1]]){c.lineWidth=.03;c.beginPath();c.moveTo(x,-.56);c.bezierCurveTo(x+.1*k,-.68,x-.1*k,-.8,x+.02*k,-.94);c.stroke()}};

F.pagode=c=>{const T=[[-.6,.42,.2],[-.16,.6,.3],[.3,.8,.42]];c.lineJoin='round';
  plein(c,[[0,-1.14,1],[.04,-.84,1],[-.04,-.84,1]]);for(const[y,r]of[[-.95,.05],[-.88,.065],[-.81,.08]]){c.beginPath();c.ellipse(0,y,r,.034,0,0,TAU);c.fill()}
  T.forEach(([y,w,m],i)=>{const h=i?T[i-1][2]+.03:.08,yt=y-.2,bas=i<2?T[i+1][0]-.2:.64;
    plein(c,sym([[h,yt,1],[h+(w-h)*.5,y-.075],[w,y-.01],[w+.14,y-.13,1],[w+.03,y+.05],[m,y+.055,1]]));
    c.fillRect(-m,y+.03,2*m,bas-y);
    /* clochettes au bout des toits */
    for(const s of[-1,1]){c.lineWidth=.014;c.beginPath();c.moveTo(s*(w+.1),y-.08);c.lineTo(s*(w+.1),y+.04);c.stroke();rond(c,s*(w+.1),y+.06,.028)}});
  c.fillRect(-.6,.62,1.2,.11);c.fillRect(-.76,.72,1.52,.11);
  teinte(c,ROUGE,()=>{T.forEach(([y,w,m],i)=>{const bas=i<2?T[i+1][0]-.2:.62;c.fillRect(-m+.03,y+.08,2*m-.06,bas-y-.08)})});
  perce(c,.8,()=>{T.forEach(([y,w,m],i)=>{const bas=i<2?T[i+1][0]-.2:.62,hm=bas-y-.1,n=i+2;
      for(let k=0;k<n;k++){const x=(k-(n-1)/2)*(2*m-.1)/n,lw=Math.min(.085,(2*m-.14)/n*.62),porte=i===2&&k===1;
        if(porte){c.beginPath();c.moveTo(x-.09,bas);c.lineTo(x-.09,y+.2);c.arc(x,y+.2,.09,Math.PI,0);c.lineTo(x+.09,bas);c.closePath();c.fill()}
        else{c.beginPath();c.moveTo(x-lw/2,y+.1+hm*.85);c.lineTo(x-lw/2,y+.1+lw/2);c.arc(x,y+.1+lw/2+.02,lw/2,Math.PI,0);c.lineTo(x+lw/2,y+.1+hm*.85);c.closePath();c.fill()}}});
    c.lineWidth=.016;for(const y of[.675,.775]){c.beginPath();c.moveTo(-.7,y);c.lineTo(.7,y);c.stroke()}});
  perce(c,.4,()=>{c.lineWidth=.014;T.forEach(([y,w],i)=>{const h=i?T[i-1][2]+.03:.08;for(let k=-4;k<=4;k++){const x=k/4.6;c.beginPath();c.moveTo(x*h,y-.19);c.quadraticCurveTo(x*(h+(w-h)*.5),y-.09,x*w,y-.01);c.stroke()}})})};

F.lotus=(c,o)=>{const n=(o&&o.n)||6;
  const petale=(r1,w)=>{c.beginPath();c.moveTo(.08,0);c.bezierCurveTo(.26,-w*1.3,r1*.74,-w*1.15,r1,0);c.bezierCurveTo(r1*.74,w*1.15,.26,w*1.3,.08,0);c.fill()};
  const W=Math.min(.36,Math.tan(Math.PI/n)*.6);
  for(let i=0;i<n;i++){c.save();c.rotate(i*TAU/n-Math.PI/2);petale(1,W);c.restore()}
  teinte(c,ROUGE,()=>{for(let i=0;i<n;i++){c.save();c.rotate(i*TAU/n-Math.PI/2);c.beginPath();c.moveTo(.5,0);c.bezierCurveTo(.62,-W*.8,.84,-W*.6,.97,0);c.bezierCurveTo(.84,W*.6,.62,W*.8,.5,0);c.fill();c.restore()}});
  for(let i=0;i<n;i++){c.save();c.rotate((i+.5)*TAU/n-Math.PI/2);petale(.6,W*.62);c.restore()}
  rond(c,0,0,.2);teinte(c,OCRE,()=>rond(c,0,0,.16));
  perce(c,.55,()=>{c.lineWidth=.014;for(let i=0;i<n;i++){c.save();c.rotate(i*TAU/n-Math.PI/2);c.beginPath();c.moveTo(.64,0);c.lineTo(.93,0);c.stroke();c.restore()}
    for(let k=0;k<7;k++)rond(c,k?Math.cos(k*TAU/6)*.095:0,k?Math.sin(k*TAU/6)*.095:0,.028)})};

F.chat=c=>{c.lineCap='round';
  /* la queue, enroulée sur le côté */
  c.lineWidth=.14;c.beginPath();c.moveTo(.42,.86);c.bezierCurveTo(1.0,.98,1.18,.5,.98,.22);c.bezierCurveTo(.88,.06,.7,.12,.74,.28);c.stroke();
  plein(c,sym([[0,-.42],[.2,-.36],[.44,.02],[.6,.46],[.58,.82],[.34,.98],[0,1]]));
  rond(c,0,-.62,.32);
  for(const s of[-1,1])plein(c,[[s*.3,-.7,1],[s*.34,-1.1,1],[s*.05,-.9,1]]);
  /* les moustaches */
  c.lineWidth=.016;for(const s of[-1,1])for(const a of[-.22,0,.22]){c.beginPath();c.moveTo(s*.2,-.56);c.lineTo(s*(.2+.42*Math.cos(a)),-.56+.42*Math.sin(a)-.02);c.stroke()}
  perce(c,.7,()=>{for(const s of[-1,1]){c.beginPath();c.ellipse(s*.13,-.66,.06,.04,s*.5,0,TAU);c.fill();plein(c,[[s*.27,-.78,1],[s*.3,-.99,1],[s*.14,-.88,1]])}
    c.lineWidth=.03;c.beginPath();c.arc(0,-.62,.3,.25*Math.PI,.75*Math.PI);c.stroke();rond(c,0,-.27,.04)});
  perce(c,.3,()=>{c.lineWidth=.02;for(let k=0;k<4;k++){c.beginPath();c.arc(0,.2+k*.2,.26+k*.05,-.72*Math.PI,-.28*Math.PI);c.stroke()}})};

/* ---------- acte II : les ombres vivantes ---------- */
/* la carpe, vue de dessus : la tête est à droite, la queue ondule */
function echineCarpe(o){const t=(o&&o.t)||0,A=o&&o.amp!=null?o.amp:.13,ph=t*3.1,P=[[0,0],[.04,.13],[.12,.235],[.26,.3],[.45,.28],[.65,.2],[.82,.11],[.93,.066],[1,.05]];
  const larg=u=>{for(let i=1;i<P.length;i++)if(u<=P[i][0])return mel(P[i-1][1],P[i][1],doux((u-P[i-1][0])/(P[i][0]-P[i-1][0])));return .05};
  /* o.courbe : la carpe épouse le bord du bassin (1 / rayon du cercle, en unités ; le point d'ancrage est en x = 0,2) */
  const C=(o&&o.courbe)||0,dx=u=>.75-u*1.55,X=u=>.2+(Math.abs(C)>1e-4?Math.sin(C*dx(u))/C:dx(u)),Y=u=>A*Math.pow(u,1.6)*Math.sin(u*4.2-ph)+(Math.abs(C)>1e-4?(1-Math.cos(C*dx(u)))/C:0);
  const rep=u=>{const x=X(u),y=Y(u),dx=X(u+.01)-x,dy=Y(u+.01)-y,l=Math.hypot(dx,dy);return{x,y,tx:dx/l,ty:dy/l,nx:-dy/l,ny:dx/l,w:larg(u)}};
  return{rep,ph,A}}
F.carpe=(c,o)=>{const E=echineCarpe(o),M=26,G=[],D=[];c.lineCap='round';
  for(let i=0;i<=M;i++){const r=E.rep(i/M);G.push([r.x+r.nx*r.w,r.y+r.ny*r.w]);D.push([r.x-r.nx*r.w,r.y-r.ny*r.w])}
  /* nageoires, sous le corps */
  for(const[u,k,a]of[[.2,1,125],[.56,.62,138]])for(const s of[-1,1]){const r=E.rep(u);c.save();c.translate(r.x-s*r.nx*r.w*.8,r.y-s*r.ny*r.w*.8);c.rotate(Math.atan2(r.ty,r.tx)+Math.PI+s*(a+9*Math.sin(E.ph*.6+u*5))*RAD);c.scale(k,k);
    plein(c,[[0,-.07,1],[.2,-.13],[.43,-.02,1],[.24,.11],[0,.07,1]]);c.restore()}
  {const r=E.rep(1),a=Math.atan2(r.ty,r.tx)+.75*E.A/.13*Math.sin(4.2-E.ph-.9)*.55;c.save();c.translate(r.x,r.y);c.rotate(a);
    plein(c,[[-.08,.05,1],[.2,.17],[.5,.44],[.66,.42,1],[.44,.15],[.36,0],[.44,-.15],[.66,-.42,1],[.5,-.44],[.2,-.17],[-.08,-.05,1]]);
    perce(c,.4,()=>{c.lineWidth=.014;for(const y of[-.3,-.18,-.07,.07,.18,.3]){c.beginPath();c.moveTo(.1,y*.3);c.lineTo(.52,y);c.stroke()}});c.restore()}
  plein(c,G.concat(D.reverse()));
  {const r=E.rep(.012),hx=-r.tx,hy=-r.ty;c.lineWidth=.022;for(const s of[-1,1]){const x=r.x+s*r.nx*.06,y=r.y+s*r.ny*.06;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+hx*.13+s*r.nx*.06,y+hy*.13+s*r.ny*.06,x+hx*.11+s*r.nx*.2,y+hy*.11+s*r.ny*.2);c.stroke()}}
  /* les taches rouges de la carpe koï */
  teinte(c,ROUGE,()=>{for(const[u,v,rx,ry]of[[.13,.1,.13,.12],[.36,-.35,.2,.15],[.6,.3,.16,.1],[.8,-.1,.1,.06]]){const r=E.rep(u);c.beginPath();c.ellipse(r.x+r.nx*r.w*v,r.y+r.ny*r.w*v,rx,ry,Math.atan2(r.ty,r.tx),0,TAU);c.fill()}});
  perce(c,.36,()=>{c.lineWidth=.015;for(let i=0;i<9;i++){const u=.2+i*.068,r=E.rep(u),a=Math.atan2(r.ty,r.tx);for(const v of i%2?[-.5,.5]:[-.78,0,.78]){c.beginPath();c.arc(r.x+r.nx*r.w*v,r.y+r.ny*r.w*v,.058,a-1.15,a+1.15);c.stroke()}}
    c.lineWidth=.016;c.beginPath();for(let i=0;i<=10;i++){const r=E.rep(.3+i*.05);i?c.lineTo(r.x,r.y):c.moveTo(r.x,r.y)}c.stroke()});
  perce(c,.85,()=>{for(const s of[-1,1]){const r=E.rep(.075);rond(c,r.x+s*r.nx*r.w*.62,r.y+s*r.ny*r.w*.62,.028)}})};

/* le papillon : o.k = ouverture des ailes (1 grand ouvert, 0,3 presque fermé) */
F.papillon=(c,o)=>{const k=o&&o.k!=null?o.k:1;c.lineCap='round';
  const AV=[[.05,-.24,1],[.3,-.7],[.72,-.97],[1.07,-.88],[1.12,-.52],[.9,-.2],[.5,-.05],[.05,-.04,1]],AR=[[.05,0,1],[.5,.03],[.9,.2],[.99,.52],[.82,.8],[.63,.9],[.52,1.14,1],[.43,.82],[.22,.56],[.05,.3,1]];
  for(const s of[-1,1]){c.save();c.scale(s*k,1);plein(c,AR);plein(c,AV);
    teinte(c,OCRE,()=>{c.beginPath();c.ellipse(.64,-.54,.3,.2,-.5,0,TAU);c.fill()});teinte(c,ROUGE,()=>{c.beginPath();c.ellipse(.6,.44,.22,.2,.3,0,TAU);c.fill()});
    perce(c,.8,()=>{for(const[x,y,r]of[[.98,-.74,.04],[1.03,-.6,.035],[1.0,-.46,.03],[.9,-.86,.035],[.86,.56,.035],[.8,.7,.03],[.89,.4,.03],[.5,.98,.028]])rond(c,x,y,r);rond(c,.62,.44,.06)});
    perce(c,.45,()=>{c.lineWidth=.014;for(const[x,y]of[[.6,-.9],[.95,-.7],[1.0,-.4],[.7,-.15]]){c.beginPath();c.moveTo(.08,-.16);c.lineTo(x,y);c.stroke()}for(const[x,y]of[[.85,.25],[.85,.7],[.5,.85]]){c.beginPath();c.moveTo(.08,.12);c.lineTo(x,y);c.stroke()}});
    c.restore()}
  c.beginPath();c.ellipse(0,.03,.078,.43,0,0,TAU);c.fill();rond(c,0,-.46,.088);
  c.lineWidth=.02;for(const s of[-1,1]){const x=s*(.1+.2*k);c.beginPath();c.moveTo(s*.03,-.52);c.quadraticCurveTo(s*.06,-.86,x,-1);c.stroke();rond(c,x,-1,.035)}
  perce(c,.4,()=>{c.lineWidth=.014;for(let i=0;i<5;i++){c.beginPath();c.moveTo(-.07,-.16+i*.12);c.lineTo(.07,-.16+i*.12);c.stroke()}})};

/* le crabe, vu de dessus : o.marche (0 à 1) agite les pattes, o.pince ouvre les pinces */
F.crabe=(c,o)=>{const t=(o&&o.t)||0,m=(o&&o.marche)||0,pin=o&&o.pince!=null?o.pince:.5;c.lineCap='round';c.lineJoin='round';
  for(const s of[-1,1])for(let i=0;i<4;i++){const ph=t*9+i*1.7+(s>0?Math.PI:0),w=m*Math.sin(ph),hx=s*(.5+.03*i),hy=-.1+i*.14,kx=s*(.98+.07*i+.06*w),ky=hy-.22+i*.15+.05*Math.cos(ph)*m,fx=s*(1.26+.03*i+.11*w),fy=ky+.3+i*.07;
    c.lineWidth=.08-.007*i;c.beginPath();c.moveTo(hx,hy);c.lineTo(kx,ky);c.stroke();c.lineWidth=.052;c.beginPath();c.moveTo(kx,ky);c.lineTo(fx,fy);c.stroke()}
  for(const s of[-1,1]){c.lineWidth=.13;c.beginPath();c.moveTo(s*.48,-.26);c.lineTo(s*.92,-.5);c.lineTo(s*.84,-.8);c.stroke();
    c.save();c.translate(s*.84,-.84);c.scale(s,1);c.rotate(-.42);c.beginPath();c.ellipse(0,-.1,.2,.25,0,0,TAU);c.fill();
    for(const d of[-1,1]){c.save();c.translate(d*.09,-.28);c.rotate(d*(.05+.34*pin));c.scale(d,1);plein(c,[[-.08,.04,1],[-.1,-.2],[.0,-.46,1],[.07,-.22],[.07,.04,1]]);c.restore()}
    c.restore()}
  plein(c,sym([[0,-.38],[.34,-.42],[.62,-.25],[.73,.02],[.57,.31],[.28,.43],[0,.45]]));
  for(const s of[-1,1]){c.lineWidth=.045;c.beginPath();c.moveTo(s*.15,-.36);c.lineTo(s*.2,-.58);c.stroke();rond(c,s*.2,-.61,.058)}
  teinte(c,ROUGE,()=>plein(c,sym([[0,-.3],[.3,-.33],[.54,-.2],[.62,.02],[.48,.24],[.24,.34],[0,.36]])));
  perce(c,.5,()=>{c.lineWidth=.018;c.beginPath();c.arc(0,-.02,.2,.15*Math.PI,.85*Math.PI);c.stroke();for(const s of[-1,1]){c.beginPath();c.arc(s*.34,-.06,.14,.2*Math.PI,.8*Math.PI);c.stroke()}
    for(const[x,y]of[[-.2,-.22],[0,-.26],[.2,-.22],[-.42,-.14],[.42,-.14]])rond(c,x,y,.022)})};

/* la tortue, vue de dessus, tête à droite : o.rentre (0 à 1) la fait rentrer dans sa carapace */
F.tortue=(c,o)=>{const t=(o&&o.t)||0,m=(o&&o.marche)||0,r=(o&&o.rentre)||0,q=1-r;c.lineCap='round';
  if(q>.02){const patte=(x,y,a,L,ph)=>{c.save();c.translate(x*(1-r*.3),y*(1-r*.35));c.rotate(a+m*.3*Math.sin(t*3+ph));c.scale(q,q);plein(c,[[-.05,-.075,1],[L*.6,-.14],[L,-.1],[L+.1,.01],[L,.12],[L*.5,.11],[-.05,.075,1]]);c.restore()};
    patte(.36,-.4,-52*RAD,.36,0);patte(.36,.4,52*RAD,.36,Math.PI);patte(-.4,-.4,-132*RAD,.27,Math.PI);patte(-.4,.4,132*RAD,.27,0);
    c.save();c.translate(.56*(1-r*.4),0);c.scale(q,q);c.fillRect(0,-.085,.22,.17);c.beginPath();c.ellipse(.34+.02*Math.sin(t*1.3),.0,.2,.155,0,0,TAU);c.fill();
    perce(c,.8,()=>{for(const s of[-1,1])rond(c,.42,s*.085,.024)});c.restore();
    c.save();c.translate(-.6*(1-r*.4),0);c.scale(q,q);plein(c,[[0,-.07,1],[-.3,.02*Math.sin(t*2),1],[0,.07,1]]);c.restore()}
  c.beginPath();c.ellipse(0,0,.68,.53,0,0,TAU);c.fill();
  teinte(c,VERT,()=>{c.beginPath();c.ellipse(0,0,.59,.45,0,0,TAU);c.fill()});
  perce(c,.5,()=>{c.lineWidth=.02;c.beginPath();c.ellipse(0,0,.61,.47,0,0,TAU);c.stroke();
    const hexa=(x,y,rr)=>{c.beginPath();for(let k=0;k<6;k++){const a=k*TAU/6;k?c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.92):c.moveTo(x+rr,y)}c.closePath();c.stroke()};
    for(const x of[-.36,0,.36])hexa(x,0,.2);
    for(const s of[-1,1])for(const x of[-.36,0,.36]){c.beginPath();c.moveTo(x-.1,s*.185);c.lineTo(x-.15,s*.44);c.moveTo(x+.1,s*.185);c.lineTo(x+.15,s*.44);c.stroke()}})};

/* le moulin à vent en papier : o.n ailes */
F.moulin=(c,o)=>{const n=(o&&o.n)||6,st=TAU/n,a=st*.8;
  const aile=()=>{c.beginPath();c.moveTo(0,0);c.lineTo(1,0);c.quadraticCurveTo(.93*Math.cos(a*.5),.93*Math.sin(a*.5),.56*Math.cos(a),.56*Math.sin(a));c.closePath();c.fill()};
  for(let i=0;i<n;i++){c.save();c.rotate(i*st);aile();c.restore()}
  teinte(c,ROUGE,()=>{for(let i=0;i<n;i+=2){c.save();c.rotate(i*st);c.beginPath();c.moveTo(.2,.03);c.lineTo(.9,.03);c.quadraticCurveTo(.86*Math.cos(a*.5),.86*Math.sin(a*.5),.5*Math.cos(a*.92),.5*Math.sin(a*.92));c.closePath();c.fill();c.restore()}});
  rond(c,0,0,.11);
  perce(c,.5,()=>{c.lineWidth=.016;for(let i=0;i<n;i++){c.save();c.rotate(i*st);c.beginPath();c.moveTo(.14,.04);c.lineTo(.78*Math.cos(a*.55),.78*Math.sin(a*.55));c.stroke();c.restore()}});
  perce(c,.85,()=>rond(c,0,0,.04))};

/* le yin et le yang : la moitié noire, son œil de lumière, et le point noir de l'autre moitié */
F.yinyang=c=>{c.beginPath();c.moveTo(0,-1);c.arc(0,0,1,-Math.PI/2,Math.PI/2);c.arc(0,.5,.5,Math.PI/2,-Math.PI/2,true);c.arc(0,-.5,.5,Math.PI/2,Math.PI*1.5);c.closePath();c.fill();
  rond(c,0,.5,.23);c.lineWidth=.045;c.beginPath();c.arc(0,0,1.02,0,TAU);c.stroke();
  perce(c,.92,()=>rond(c,0,-.5,.17))};

/* ---------- acte III : les ombres farceuses ---------- */
/* la grenouille, vue de dessus, tête en haut : o.saut (0 assise, 1 en plein bond) */
F.grenouille=(c,o)=>{const j=(o&&o.saut)||0;c.lineCap='round';c.lineJoin='round';
  for(const s of[-1,1]){const kx=s*mel(.84,.52,j),ky=mel(.1,.9,j),ax=s*mel(.6,.46,j),ay=mel(.68,1.4,j),px=s*mel(1.02,.56,j),py=mel(.82,1.82,j);
    c.lineWidth=.24;c.beginPath();c.moveTo(s*.34,.36);c.lineTo(kx,ky);c.stroke();c.lineWidth=.17;c.beginPath();c.moveTo(kx,ky);c.lineTo(ax,ay);c.stroke();
    c.save();c.translate(ax,ay);c.rotate(Math.atan2(py-ay,px-ax));plein(c,[[0,-.07,1],[.4,-.22,1],[.46,-.07],[.5,0,1],[.46,.07],[.4,.22,1],[0,.07,1]]);for(const y of[-.22,0,.22])rond(c,.42+(y?0:.06),y,.05);c.restore();
    const ex=s*mel(.66,.5,j),ey=mel(-.3,-.66,j),mx=s*mel(.76,.46,j),my=mel(-.58,-1.04,j),da=Math.atan2(my-ey,mx-ex);
    c.lineWidth=.13;c.beginPath();c.moveTo(s*.34,-.2);c.lineTo(ex,ey);c.lineTo(mx,my);c.stroke();
    c.lineWidth=.05;for(const d of[-.6,0,.6]){const x=mx+Math.cos(da+d)*.17,y=my+Math.sin(da+d)*.17;c.beginPath();c.moveTo(mx,my);c.lineTo(x,y);c.stroke();rond(c,x,y,.042)}}
  plein(c,sym([[0,-.76],[.2,-.72],[.36,-.52],[.43,-.24],[.51,.06],[.45,.36],[.25,.57],[0,.62]]));
  for(const s of[-1,1])rond(c,s*.25,-.55,.145);
  teinte(c,VERT,()=>plein(c,sym([[0,-.5],[.22,-.34],[.4,.04],[.34,.34],[.18,.48],[0,.52]])));
  perce(c,.85,()=>{for(const s of[-1,1]){c.beginPath();c.ellipse(s*.25,-.57,.07,.05,0,0,TAU);c.fill()}});
  perce(c,.45,()=>{for(const[x,y,r]of[[-.18,-.12,.05],[.16,-.02,.06],[-.08,.18,.045],[.2,.26,.04],[-.24,.3,.04],[0,-.3,.035]])rond(c,x,y,r)})};

/* la lune qui décroît : o.d = écart du disque de lumière qui la grignote (2,2 pleine lune ; 0,5 fin croissant) */
F.croissant=(c,o)=>{const d=o&&o.d!=null?o.d:2.2;c.save();c.beginPath();c.arc(0,0,1,0,TAU);c.clip();
  c.beginPath();c.rect(-2,-2,4,4);c.arc(d,0,1.05,0,TAU,true);c.fill('evenodd');
  perce(c,.17,()=>{for(const[x,y,r]of[[-.42,-.3,.24],[-.7,.2,.12],[-.3,.5,.18],[-.72,-.42,.08],[-.55,.62,.07]])rond(c,x,y,r)});c.restore()};

/* le poisson-globe, de profil, tête à droite : o.g = gonflé (1) ou dégonflé (0) */
F.globe=(c,o)=>{const g=o&&o.g!=null?o.g:1,t=(o&&o.t)||0,R=.5+.5*g,n=20,l=.04+.2*g;
  for(let i=0;i<n;i++){const a=i*TAU/n+.16,da=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(da)<.42||Math.abs(Math.abs(da)-Math.PI)<.5)continue;const w=.09/R;
    c.beginPath();c.moveTo(Math.cos(a-w)*R*.97,Math.sin(a-w)*R*.9);c.lineTo(Math.cos(a)*(R+l),Math.sin(a)*(R*.94+l));c.lineTo(Math.cos(a+w)*R*.97,Math.sin(a+w)*R*.9);c.closePath();c.fill()}
  plein(c,[[-R*.86,-.1,1],[-R-.2,-.26-.04*Math.sin(t*5)],[-R-.34,-.2,1],[-R-.22,0],[-R-.34,.2,1],[-R-.2,.26+.04*Math.sin(t*5)],[-R*.86,.1,1]]);
  plein(c,[[-R*.56,-R*.74,1],[-R*.5,-R*.94-.16],[-R*.1,-R*.9-.05,1],[-R*.2,-R*.6,1]]);
  c.beginPath();c.ellipse(0,0,R,R*.94,0,0,TAU);c.fill();
  for(const s of[-1,1]){c.beginPath();c.ellipse(R+.015,.05+s*.05,.075,.05,0,0,TAU);c.fill()}
  teinte(c,OCRE,()=>{c.beginPath();c.ellipse(-R*.05,-R*.3,R*.86,R*.56,0,0,TAU);c.fill()});
  perce(c,.9,()=>rond(c,R*.5,-R*.34,.13+.03*g));rond(c,R*.52,-R*.34,.062);
  perce(c,.5,()=>{c.lineWidth=.018;for(const a of[-.5,0,.5]){c.beginPath();c.moveTo(-R*.05,R*.12);c.lineTo(-R*.05-Math.cos(a)*.24,R*.12+Math.sin(a)*.24);c.stroke()}
    for(const[x,y]of[[-.5,-.5],[-.15,-.66],[.2,-.62],[-.55,-.1],[.0,-.36],[-.3,-.3]])rond(c,x*R,y*R,.026+.014*g)})};

F.lanterne=c=>{c.lineCap='round';
  c.beginPath();c.ellipse(0,0,.52,.46,0,0,TAU);c.fill();c.fillRect(-.23,-.57,.46,.13);c.fillRect(-.21,.44,.42,.12);
  c.lineWidth=.03;c.beginPath();c.arc(0,-.6,.15,Math.PI,0);c.stroke();
  c.beginPath();c.moveTo(0,.55);c.lineTo(0,.7);c.stroke();rond(c,0,.73,.052);plein(c,[[-.06,.77,1],[.06,.77,1],[.1,1.08,1],[-.1,1.08,1]]);
  teinte(c,ROUGE,()=>{c.beginPath();c.ellipse(0,0,.47,.41,0,0,TAU);c.fill()});
  perce(c,.5,()=>{c.lineWidth=.016;for(const f of[.3,.62,.88]){c.beginPath();c.ellipse(0,0,.52*f,.46,0,0,TAU);c.stroke()}c.beginPath();c.moveTo(0,-.44);c.lineTo(0,.44);c.stroke();
    for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(i*.025,.8);c.lineTo(i*.04,1.06);c.stroke()}})};

/* le sablier : o.f = part du sable déjà tombée (0 à 1). L'ombre, c'est le sable. */
const SABLIER={H:.92,W:.64,table:null};
function ampoule(c,s){const{H,W}=SABLIER;c.beginPath();c.moveTo(-.05,0);c.bezierCurveTo(-.1,s*.3,-W,s*.42,-W,s*H*.84);c.quadraticCurveTo(-W,s*H,-W+.13,s*H);c.lineTo(W-.13,s*H);c.quadraticCurveTo(W,s*H,W,s*H*.84);c.bezierCurveTo(W,s*.42,.1,s*.3,.05,0);c.closePath()}
function tableSablier(){ // surface de l'ampoule en dessous d'une hauteur donnée, pour que le sable garde son volume
  const n=240,cv=document.createElement('canvas');cv.width=n;cv.height=n;const c=cv.getContext('2d');c.setTransform(n/2,0,0,n,n/2,0);ampoule(c,1);c.fill();
  const d=c.getImageData(0,0,n,n).data,cum=[0];for(let y=0;y<n;y++){let k=0;for(let x=0;x<n;x++)if(d[(y*n+x)*4+3]>127)k++;cum.push(cum[y]+k)}
  const tot=cum[n];SABLIER.aire=tot*2/(n*n);return SABLIER.table={n,cum:cum.map(v=>v/tot)}}
/* hauteur (depuis le col) sous laquelle se trouve la part p de la surface */
function niveauSablier(p){const T=SABLIER.table||tableSablier();let a=0,b=T.n;while(b-a>1){const m=(a+b)>>1;T.cum[m]<p?a=m:b=m}return b/T.n}
F.sablier=(c,o)=>{const f=borne((o&&o.f)||0,0,1),{H,W}=SABLIER;c.lineCap='round';
  const ht=niveauSablier(1-f),hb=niveauSablier(1-f*.985); // en haut : le sable restant, près du col ; en bas : le tas, depuis le fond
  if(f<.995){c.save();ampoule(c,-1);c.clip();c.beginPath();c.moveTo(-1,-ht);c.quadraticCurveTo(0,-ht+.2*Math.min(1,f*6)*ht,1,-ht);c.lineTo(1,.1);c.lineTo(-1,.1);c.closePath();c.fill();c.restore()}
  if(f>.004){c.save();ampoule(c,1);c.clip();c.beginPath();c.moveTo(-1,hb);c.quadraticCurveTo(0,hb-.24*Math.min(1,f*5)*(1-f*.6),1,hb);c.lineTo(1,1.1);c.lineTo(-1,1.1);c.closePath();c.fill();c.restore()}
  if(f>0&&f<.995){c.lineWidth=.03;c.beginPath();c.moveTo(0,-.02);c.lineTo(0,hb);c.stroke()}
  c.lineWidth=.035;ampoule(c,-1);c.stroke();ampoule(c,1);c.stroke();
  for(const s of[-1,1]){c.fillRect(-W-.14,s*H+(s<0?-.13:0),2*W+.28,.13);c.lineWidth=.06;c.beginPath();c.moveTo(s*(W+.08),-H);c.lineTo(s*(W+.08),H);c.stroke();rond(c,s*(W+.08),0,.06)}};

/* le tangram : sept pièces, dessinées telles quelles (les points sont déjà en place) */
function polygone(c,P){c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill()}
/* figures : [nom avec article, « c'était… », angle d'affichage, les 7 pièces sur un quadrillage (y vers le haut)]
   ordre des pièces : grand triangle, grand triangle, triangle moyen, carré, parallélogramme, petit triangle, petit triangle */
const TANGRAMS=[
  {nom:'la maison',rot:0,P:[[[0,2],[2,2],[2,4]],[[2,2],[4,2],[2,4]],[[1,2],[3,2],[2,1]],[[1,0],[2,0],[2,1],[1,1]],[[2,0],[3,1],[3,2],[2,1]],[[1,1],[2,1],[1,2]],[[2,0],[3,0],[3,1]]]},
  {nom:'la jonque',rot:0,P:[[[2,1],[4,1],[2,3]],[[2,2],[2,4],[0,2]],[[2,3],[2,5],[3,4]],[[1,0],[2,0],[2,1],[1,1]],[[2,0],[3,0],[4,1],[3,1]],[[0,1],[1,0],[1,1]],[[2,0],[3,1],[2,1]]]},
  {nom:'le poisson',rot:-45,P:[[[0,0],[2,0],[0,2]],[[2,2],[0,2],[2,0]],[[0,2],[2,2],[1,3]],[[-1,-1],[0,-1],[0,0],[-1,0]],[[2,1],[2,0],[3,-1],[3,0]],[[-1,0],[-1,-1],[-2,-1]],[[0,-1],[-1,-1],[-1,-2]]]}];
/* met une figure en place : pièces centrées sur l'origine, y vers le bas, tournées de rot. Rend [{P, cx, cy}] et la boîte. */
function figureTangram(F0){const a=-F0.rot*RAD,co=Math.cos(a),si=Math.sin(a);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  const P=F0.P.map(p=>p.map(([x,y])=>{const X=x*co-(-y)*si,Y=x*si+(-y)*co;x0=Math.min(x0,X);x1=Math.max(x1,X);y0=Math.min(y0,Y);y1=Math.max(y1,Y);return[X,Y]}));
  const mx=(x0+x1)/2,my=(y0+y1)/2;return{w:x1-x0,h:y1-y0,pieces:P.map(p=>{const q=p.map(([x,y])=>[x-mx,y-my]),cx=q.reduce((s,v)=>s+v[0],0)/q.length,cy=q.reduce((s,v)=>s+v[1],0)/q.length;return{cx,cy,P:q.map(([x,y])=>[x-cx,y-cy])}})}}

/* la perle du dragon : une boule entourée de flammes */
F.perle=(c,o)=>{const t=(o&&o.t)||0;for(let i=0;i<7;i++){c.save();c.rotate(i*TAU/7+t*.9);const l=.5+.12*Math.sin(t*5+i*2);plein(c,[[.3,-.2,1],[.62,-.16],[.62+l,.24,1],[.56,.1],[.3,.2,1]]);c.restore()}
  teinte(c,OCRE,()=>rond(c,0,0,1.3));rond(c,0,0,.5);teinte(c,ROUGE,()=>rond(c,0,0,.42));
  perce(c,.6,()=>{c.lineWidth=.05;c.beginPath();c.arc(0,0,.26,t*1.4,t*1.4+4);c.stroke();rond(c,0,0,.07)})};

/* ---------- acte IV : le grand dragon ----------
   P : les points de son échine, de la tête (P[0]) à la queue, en pixels. w : demi-largeur du corps. n : nombre d'anneaux (un par joueur). */
function dragon(c,P,w,n,t){const M=P.length-1;if(M<3)return;c.lineCap='round';c.lineJoin='round';
  const N=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(M,i+1)],dx=a.x-b.x,dy=a.y-b.y,l=Math.hypot(dx,dy)||1;return{tx:dx/l,ty:dy/l,nx:-dy/l,ny:dx/l}}); // t : vers la tête ; n : le dos
  const larg=i=>{const s=i/M;return w*(.6+.4*Math.sin(Math.min(1,s/.16)*Math.PI/2))*(1-.84*Math.pow(Math.max(0,s-.5)/.5,1.5))*(1-.1*(.5+.5*Math.cos(s*n*TAU)))};
  const pt=(i,v)=>[P[i].x+N[i].nx*v,P[i].y+N[i].ny*v];
  /* crête de flammes sur le dos, pattes sous le ventre */
  c.save();c.fillStyle=ROUGE;for(let i=3;i<M-2;i+=2){const s=i/M,h=w*(.62-.3*s)*(1+.12*Math.sin(t*6+i)),l=larg(i),[ax,ay]=pt(i-1,l*.8),[bx,by]=pt(i+1,l*.8),[tx,ty]=pt(i+1,l+h);c.beginPath();c.moveTo(ax,ay);c.quadraticCurveTo(ax+N[i].nx*h*.5,ay+N[i].ny*h*.5,tx-N[i].tx*h*.5,ty-N[i].ty*h*.5);c.quadraticCurveTo(bx+N[i].nx*h*.2,by+N[i].ny*h*.2,bx,by);c.closePath();c.fill()}c.restore();
  for(const[s0,ph]of[[.2,0],[.6,Math.PI]]){const i=Math.round(s0*M),l=larg(i),o=N[i],pas=.5*Math.sin(t*4+ph),[hx,hy]=pt(i,-l*.6),kx=hx-o.nx*w*.95+o.tx*w*(.25+.4*pas),ky=hy-o.ny*w*.95+o.ty*w*(.25+.4*pas),fx=kx-o.nx*w*.55+o.tx*w*(.7+.3*pas),fy=ky-o.ny*w*.55+o.ty*w*(.7+.3*pas);
    c.lineWidth=w*.42;c.beginPath();c.moveTo(hx,hy);c.lineTo(kx,ky);c.stroke();c.lineWidth=w*.3;c.beginPath();c.moveTo(kx,ky);c.lineTo(fx,fy);c.stroke();
    c.lineWidth=w*.12;const a=Math.atan2(fy-ky,fx-kx);for(const d of[-.7,-.1,.5]){c.beginPath();c.moveTo(fx,fy);c.quadraticCurveTo(fx+Math.cos(a+d)*w*.4,fy+Math.sin(a+d)*w*.4,fx+Math.cos(a+d+.5)*w*.6,fy+Math.sin(a+d+.5)*w*.6);c.stroke()}}
  /* le panache de la queue */
  {const o=N[M],p=P[M];c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(-o.ty,-o.tx));c.fillStyle=ROUGE;for(const[a,l]of[[-.55,1.5],[.5,1.4],[0,2]]){c.save();c.rotate(a+.12*Math.sin(t*5+a*3));plein(c,[[-w*.1,-w*.16,1],[w*l*.5,-w*.3],[w*l,w*.05,1],[w*l*.5,w*.2],[-w*.1,w*.16,1]]);c.restore()}c.restore()}
  /* le corps */
  const G=[],D=[];for(let i=0;i<=M;i++){const l=larg(i);G.push(pt(i,l));D.push(pt(i,-l))}
  c.beginPath();c.moveTo(G[0][0],G[0][1]);for(let i=1;i<=M;i++)c.lineTo(G[i][0],G[i][1]);for(let i=M;i>=0;i--)c.lineTo(D[i][0],D[i][1]);c.closePath();c.fill();
  /* écailles et plaques du ventre : des jours dans le cuir */
  perce(c,.34,()=>{c.lineWidth=w*.06;for(let i=2;i<M-1;i++){const l=larg(i),a=Math.atan2(N[i].ty,N[i].tx);for(const v of i%2?[.42,-.08]:[.68,.16]){const[x,y]=pt(i,l*v);c.beginPath();c.arc(x,y,l*.26,a-1.2,a+1.2);c.stroke()}}
    c.lineWidth=w*.05;for(let i=1;i<M-1;i++){const l=larg(i),[x,y]=pt(i,-l*.9),[x2,y2]=pt(i,-l*.45);c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}});
  /* la tête */
  {const o=N[0],p=P[0],u=w*2.05;c.save();c.translate(p.x,p.y);c.transform(o.tx,o.ty,o.nx,o.ny,0,0);c.scale(u,-u);
    /* y positif = côté du ventre après ce retournement : on dessine la tête de profil, museau vers +x, dos vers -y */
    c.save();c.fillStyle=ROUGE;for(const[y,a,l]of[[-.36,-2.7,.9],[-.1,-2.95,1.05],[.16,3.0,.95],[.36,2.75,.75]]){c.save();c.translate(-.3,y);c.rotate(a+.1*Math.sin(t*5+y*8));plein(c,[[0,-.11,1],[l*.5,-.2],[l,.04,1],[l*.5,.14],[0,.11,1]]);c.restore()}
    c.save();c.translate(.52,.3);c.rotate(1.9+.12*Math.sin(t*4));plein(c,[[0,-.08,1],[.3,-.12],[.62,.03,1],[.3,.1],[0,.08,1]]);c.restore();c.restore();
    c.lineWidth=.1;for(const[bx,by,k]of[[-.12,-.42,1],[.12,-.44,.8]]){c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(bx-.2*k,by-.42*k,bx-.72*k,by-.52*k);c.stroke();c.lineWidth=.07;c.beginPath();c.moveTo(bx-.3*k,by-.36*k);c.quadraticCurveTo(bx-.34*k,by-.62*k,bx-.2*k,by-.8*k);c.stroke();c.lineWidth=.1}
    plein(c,[[-.55,-.44],[-.1,-.52],[.36,-.46],[.74,-.36],[.98,-.46],[1.14,-.34],[1.1,-.16,1],[.8,-.1],[.5,-.03],[.06,.04,1],[.5,.12],[.84,.2,1],[.66,.34],[.3,.42],[-.12,.46],[-.55,.42]]);
    c.lineWidth=.035;for(const[k,ph]of[[1,0],[.8,1.3]]){c.beginPath();c.moveTo(1.02,-.36);c.bezierCurveTo(1.5,-.7*k,1.3,-1.15*k,.86+.14*Math.sin(t*3+ph),-1.34*k);c.stroke()}
    perce(c,.92,()=>{c.beginPath();c.ellipse(.3,-.26,.1,.07,-.2,0,TAU);c.fill();rond(c,.98,-.33,.03);for(let k=0;k<4;k++)plein(c,[[.72-k*.14,-.09+k*.014,1],[.67-k*.14,.02+k*.006,1],[.62-k*.14,-.075+k*.014,1]])});
    rond(c,.31,-.26,.036);
    perce(c,.4,()=>{c.lineWidth=.03;c.beginPath();c.arc(.3,-.26,.17,Math.PI*.9,Math.PI*1.9);c.stroke();c.beginPath();c.moveTo(-.5,-.2);c.quadraticCurveTo(-.2,-.1,-.5,.2);c.stroke()});
    c.restore()}}

/* ---------- le pantin : une petite marionnette articulée, pour montrer un gage ----------
   Angles en degrés : 0 = vers le bas, positif = vers la droite. bg, bd : bras gauche et droit [bras, avant-bras] ; jg, jd : jambes [cuisse, tibia]. */
function pantin(c,P){P=Object.assign({x:0,y:0,e:1,torse:0,tete:0,bg:[-18,-8],bd:[18,8],jg:[-7,-3],jd:[7,3],pg:-80,pd:80},P);const d=a=>[Math.sin(a*RAD),Math.cos(a*RAD)];
  c.save();c.translate(P.x,P.y);c.scale(P.e,P.e);c.lineCap='round';c.lineJoin='round';
  const[ux,uy]=d(180-P.torse),px=-uy,py=ux,cou=[ux*.5,uy*.5],J=[];
  const membre=(x,y,A,L,W,pied)=>{const[a,b]=d(A[0]),[e,f]=d(A[1]),x1=x+a*L[0],y1=y+b*L[0],x2=x1+e*L[1],y2=y1+f*L[1];c.lineWidth=W[0];c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();c.lineWidth=W[1];c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();J.push([x,y],[x1,y1]);
    if(pied!=null){const[g,h]=d(pied);c.lineWidth=.075;c.beginPath();c.moveTo(x2,y2);c.lineTo(x2+g*.13,y2+h*.13);c.stroke()}else rond(c,x2,y2,.058);return[x2,y2]};
  membre(-px*.085,-py*.085,P.jg,[.33,.33],[.14,.105],P.pg);membre(px*.085,py*.085,P.jd,[.33,.33],[.14,.105],P.pd);
  c.lineWidth=.07;c.beginPath();c.moveTo(cou[0]-px*.17,cou[1]-py*.17);c.lineTo(cou[0]+px*.17,cou[1]+py*.17);c.lineTo(px*.1,py*.1);c.lineTo(-px*.1,-py*.1);c.closePath();c.fill();c.stroke();
  const mg=membre(cou[0]-px*.17-ux*.03,cou[1]-py*.17-uy*.03,P.bg,[.27,.25],[.095,.078]),md=membre(cou[0]+px*.17-ux*.03,cou[1]+py*.17-uy*.03,P.bd,[.27,.25],[.095,.078]);
  const[hx,hy]=d(180-P.torse-P.tete);rond(c,cou[0]+hx*.19,cou[1]+hy*.19,.135);
  perce(c,.85,()=>{for(const[x,y]of J)rond(c,x,y,.02)});
  c.restore();return{mg:[P.x+mg[0]*P.e,P.y+mg[1]*P.e],md:[P.x+md[0]*P.e,P.y+md[1]*P.e]}}
/* les poses des gages */
const POSES={
  debout:{},
  cloche:{bg:[-82,-100],bd:[82,100],jd:[72,-8],torse:-3,y:-.03},
  tete:{bg:[-140,122],bd:[140,-122]},
  crapaud:{y:.22,jg:[-82,12],jd:[82,-12],bg:[-12,6],bd:[12,-6],pg:-90,pd:90,torse:0},
  pattes:{y:.1,x:-.2,torse:88,tete:-48,bg:[4,0],bd:[14,4],jg:[0,-88],jd:[12,-84],pg:-160,pd:-160},
  nez:{bd:[104,-150],bg:[-46,44]},
  croises:{bg:[-16,76],bd:[16,-76]},
  chasses:{jg:[-36,-26],jd:[36,26],bg:[-92,-90],bd:[92,90]},
  ralenti:{torse:8,jg:[-32,-6],jd:[34,-28],bg:[40,70],bd:[-34,-14],pg:60,pd:80},
  oreille:{bd:[124,-164],bg:[-18,-8],torse:5,tete:8},
  robot:{bg:[-90,180],bd:[90,0],jg:[-9,-9],jd:[9,9]},
  pointes:{y:-.06,bg:[-168,-174],bd:[168,174],jg:[-3,-2],jd:[3,2],pg:0,pd:0},
  dos:{bg:[-14,46],bd:[14,-46]},
  singe:{y:.08,torse:-8,jg:[-42,-6],jd:[42,6],bd:[146,-128],bg:[-64,62]},
  canard:{y:.2,jg:[-72,0],jd:[72,0],bg:[-74,104],bd:[74,-104],pg:-90,pd:90},
  heron:{jd:[56,-52],bg:[-104,-72],bd:[104,72],pd:-40},
  avion:{torse:16,tete:-10,bg:[-98,-94],bd:[98,94],jg:[-22,-8],jd:[26,34],pg:-60,pd:80},
  pingouin:{bg:[-7,-52],bd:[7,52],jg:[-5,-2],jd:[5,2],pg:-90,pd:90},
  geant:{y:-.04,jg:[-44,-18],jd:[44,18],bg:[-140,-160],bd:[140,160]},
  souris:{y:.22,torse:10,jg:[-62,22],jd:[62,-22],bg:[-34,150],bd:[34,-150]},
  salut:{x:-.12,torse:38,tete:14,bg:[-10,60],bd:[60,96],jg:[-6,-2],jd:[6,2]},
  dragon:{torse:16,bg:[-120,-150],bd:[120,150],jg:[-30,-4],jd:[26,40]},
  statue:{bg:[-96,-176],bd:[40,-40],jd:[40,-30],torse:-4},
  main:{bd:[96,150],bg:[-18,-8]}};
/* un gage dessiné : un ou deux pantins dans un disque de papier éclairé (c est un canvas carré de côté T) */
function dessineGage(cv,cle){const T=cv.width,c=cv.getContext('2d');c.clearRect(0,0,T,T);c.save();c.scale(T,T);
  const g=c.createRadialGradient(.5,.46,.05,.5,.5,.5);g.addColorStop(0,'#fff3cf');g.addColorStop(.6,'#f6d998');g.addColorStop(1,'#c98a3c');c.fillStyle=g;c.beginPath();c.arc(.5,.5,.47,0,TAU);c.fill();
  c.save();c.beginPath();c.arc(.5,.5,.455,0,TAU);c.clip();c.fillStyle=c.strokeStyle=ENCRE;c.translate(.5,.56);c.scale(.5,.5);
  const tiges=m=>{c.save();c.globalAlpha=.5;c.lineWidth=.016;for(const p of[m.mg,m.md]){c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(p[0]*.7,1.2);c.stroke()}c.restore()};
  const un=(cle,o)=>{const p=Object.assign({},POSES[cle]||{},o);p.y=(p.y||0)+.14;tiges(pantin(c,p))};
  if(cle==='deux'){un('debout',{x:-.3,e:.86,bd:[72,96]});un('debout',{x:.3,e:.86,bg:[-72,-96]})}
  else if(cle==='dosados'){un('croises',{x:-.2,e:.86,torse:-5});un('croises',{x:.2,e:.86,torse:5})}
  else if(cle==='recule'||cle==='tourne'){un(cle==='recule'?'ralenti':'chasses',{e:.9});c.lineWidth=.045;c.lineCap='round';
    if(cle==='recule'){c.beginPath();c.moveTo(.1,-.72);c.lineTo(-.5,-.72);c.stroke();plein(c,[[-.5,-.84,1],[-.72,-.72,1],[-.5,-.6,1]])}
    else{c.beginPath();c.arc(0,-.04,.74,-2.4,.6);c.stroke();c.save();c.translate(Math.cos(.6)*.74,-.04+Math.sin(.6)*.74);c.rotate(.6+Math.PI/2);plein(c,[[0,-.12,1],[.22,0,1],[0,.12,1]]);c.restore()}}
  else un(cle);
  c.restore();c.lineWidth=.022;c.strokeStyle='#3a1a0c';c.beginPath();c.arc(.5,.5,.462,0,TAU);c.stroke();c.lineWidth=.008;c.strokeStyle='#d9a441';c.beginPath();c.arc(.5,.5,.48,0,TAU);c.stroke();c.restore()}

/* ---------- mesure d'une forme : sa surface (en unités²) et sa boîte, pour la mettre à la taille des joueurs ---------- */
const MESURES={};
function mesure(nom,o){const cle=nom+JSON.stringify(o||{});if(MESURES[cle])return MESURES[cle];
  const n=420,e=70,cv=document.createElement('canvas');cv.width=cv.height=n;const c=cv.getContext('2d',{willReadFrequently:true});c.setTransform(e,0,0,e,n/2,n/2);c.fillStyle=c.strokeStyle='#000';F[nom](c,o||{});
  const d=c.getImageData(0,0,n,n).data;let k=0,x0=n,x1=0,y0=n,y1=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(d[(y*n+x)*4+3]>110){k++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const u=v=>(v-n/2)/e;return MESURES[cle]={aire:k/(e*e),x0:u(x0),x1:u(x1+1),y0:u(y0),y1:u(y1+1),cx:u((x0+x1+1)/2),cy:u((y0+y1+1)/2),w:(x1+1-x0)/e,h:(y1+1-y0)/e}}
