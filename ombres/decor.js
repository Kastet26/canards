/* Ombres chinoises : le décor. Un écran de papier de riz tendu dans un cadre de bois et éclairé par-derrière,
   la lampe qui vacille, les bâtons d'encens qui comptent le temps, et la « lanterne » qui change les marionnettes
   en ombres : un cœur sombre et net, une pénombre douce autour, et des ombres pâles et floues quand la marionnette
   s'éloigne de l'écran. Tout est calculé une fois à la taille de l'image, puis recopié à chaque image. */
'use strict';
const toile=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};

/* l'écran et son cadre, à la taille de l'image (L : mise en page calculée par jeu.js) */
function fabEcran(L){const W=Math.round(L.W*L.dpr),H=Math.round(L.H*L.dpr),cv=toile(W,H),c=cv.getContext('2d'),u=L.u*L.dpr,R=graine(77),lx=L.lampe.x*L.dpr,ly=L.lampe.y*L.dpr;
  c.fillStyle='#f6e6c2';c.fillRect(0,0,W,H);
  /* marbrures du papier */
  for(let i=0;i<110;i++){const x=R()*W,y=R()*H,r=(5+R()*24)*u,g=c.createRadialGradient(x,y,0,x,y,r),cl=R()<.5?'255,248,222':'190,142,78';g.addColorStop(0,`rgba(${cl},${.05+R()*.07})`);g.addColorStop(1,`rgba(${cl},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
  /* fibres : longues et claires, courtes et sombres */
  c.lineCap='round';for(let i=0;i<3200;i++){const x=R()*W,y=R()*H,a=R()*TAU,l=(1.2+R()*R()*11)*u,k=(R()-.5)*1.4,clair=R()<.5;
    c.strokeStyle=clair?`rgba(255,251,232,${.1+R()*.2})`:`rgba(112,70,26,${.05+R()*.1})`;c.lineWidth=(.04+R()*.11)*u;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+k)*l*.5,y+Math.sin(a+k)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
  for(let i=0;i<260;i++){c.fillStyle=`rgba(96,58,22,${.1+R()*.2})`;c.beginPath();c.ellipse(R()*W,R()*H,(.08+R()*.2)*u,(.05+R()*.1)*u,R()*3,0,TAU);c.fill()}
  /* grain fin */
  {const n=128,t=toile(n,n),tc=t.getContext('2d'),im=tc.createImageData(n,n);for(let i=0;i<n*n;i++){const v=R()*255;im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v;im.data[i*4+3]=255}tc.putImageData(im,0,0);
    c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=.16;c.fillStyle=c.createPattern(t,'repeat');c.fillRect(0,0,W,H);c.restore()}
  /* les lés de papier : deux coutures à peine visibles */
  c.strokeStyle='rgba(120,76,30,.1)';c.lineWidth=.22*u;for(const f of[.335,.668]){c.beginPath();c.moveTo(W*f,0);c.lineTo(W*f+u*.4,H);c.stroke()}
  /* la lampe, derrière : un cœur presque blanc, de l'ambre sur les bords */
  {const d=Math.hypot(Math.max(lx,W-lx),Math.max(ly,H-ly)),g=c.createRadialGradient(lx,ly,0,lx,ly,d);g.addColorStop(0,'#ffffff');g.addColorStop(.22,'#fff6da');g.addColorStop(.5,'#fbdca0');g.addColorStop(.78,'#e7ab5c');g.addColorStop(1,'#b97334');
    c.save();c.globalCompositeOperation='multiply';c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()}
  /* le cadre : bois sombre, filet doré, et son ombre portée sur le papier */
  const e=L.cadre*L.dpr;
  for(const[x0,y0,x1,y1]of[[0,0,0,1],[0,0,1,0],[1,0,-1,0],[0,1,0,-1]]){const hz=!x1,g=hz?c.createLinearGradient(0,y0?H-e:e,0,y0?H-e-4.5*u:e+4.5*u):c.createLinearGradient(x0?W-e:e,0,x0?W-e-4.5*u:e+4.5*u,0);
    g.addColorStop(0,'rgba(52,22,6,.62)');g.addColorStop(.35,'rgba(70,32,8,.2)');g.addColorStop(1,'rgba(70,32,8,0)');c.fillStyle=g;hz?c.fillRect(0,y0?H-e-4.5*u:e,W,4.5*u):c.fillRect(x0?W-e-4.5*u:e,0,4.5*u,H)}
  const bois=(pts,gx0,gy0,gx1,gy1,hz)=>{const g=c.createLinearGradient(gx0,gy0,gx1,gy1);g.addColorStop(0,'#120604');g.addColorStop(.3,'#3a180d');g.addColorStop(.55,'#5a2a18');g.addColorStop(.8,'#34150b');g.addColorStop(1,'#150705');
    c.save();c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=g;c.fill();c.clip();
    for(let i=0;i<46;i++){c.strokeStyle=R()<.5?`rgba(0,0,0,${.1+R()*.16})`:`rgba(190,120,70,${.04+R()*.07})`;c.lineWidth=(.03+R()*.08)*u;const v=R()*e,o=(R()-.5)*e*.3;c.beginPath();if(hz){const y=gy0<gy1?gy0+v:gy1+v;c.moveTo(0,y);c.bezierCurveTo(W*.3,y+o,W*.7,y-o,W,y+o*.5)}else{const x=gx0<gx1?gx0+v:gx1+v;c.moveTo(x,0);c.bezierCurveTo(x+o,H*.3,x-o,H*.7,x+o*.5,H)}c.stroke()}
    c.restore()};
  bois([[0,0],[W,0],[W-e,e],[e,e]],0,0,0,e,true);bois([[0,H],[W,H],[W-e,H-e],[e,H-e]],0,H,0,H-e,true);bois([[0,0],[e,e],[e,H-e],[0,H]],0,0,e,0,false);bois([[W,0],[W-e,e],[W-e,H-e],[W,H]],W,0,W-e,0,false);
  c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.1*u;for(const[a,b,x,y]of[[0,0,e,e],[W,0,W-e,e],[0,H,e,H-e],[W,H,W-e,H-e]]){c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}
  c.strokeStyle='#d5a445';c.lineWidth=.2*u;c.strokeRect(e-.1*u,e-.1*u,W-2*e+.2*u,H-2*e+.2*u);c.strokeStyle='rgba(60,26,8,.8)';c.lineWidth=.1*u;c.strokeRect(e+.12*u,e+.12*u,W-2*e-.24*u,H-2*e-.24*u);
  /* ferrures de laiton aux quatre coins */
  for(const[x,y,sx,sy]of[[0,0,1,1],[W,0,-1,1],[0,H,1,-1],[W,H,-1,-1]]){c.save();c.translate(x,y);c.scale(sx,sy);const g=c.createLinearGradient(0,0,e*2.6,e*2.6);g.addColorStop(0,'#f2cf78');g.addColorStop(.5,'#b78328');g.addColorStop(1,'#7a5214');c.fillStyle=g;
    c.beginPath();c.moveTo(0,0);c.lineTo(e*3.4,0);c.lineTo(e*3.4,e*.5);c.quadraticCurveTo(e*1.5,e*.6,e,e);c.quadraticCurveTo(e*.6,e*1.5,e*.5,e*3.4);c.lineTo(0,e*3.4);c.closePath();c.fill();c.strokeStyle='rgba(60,34,6,.7)';c.lineWidth=.08*u;c.stroke();
    c.fillStyle='#5a3a0c';for(const[a,b]of[[.5,.5],[2.6,.26],[.26,2.6]]){c.beginPath();c.arc(e*a,e*b,.2*u,0,TAU);c.fill()}c.restore()}
  return cv}

/* ---------- la lanterne : des marionnettes à l'ombre ---------- */
const OMB={net:null,flou:null,tmp:null,trait:null,W:0,H:0,k:7};
function monteOmbres(L){const W=Math.round(L.W*L.dpr),H=Math.round(L.H*L.dpr);OMB.W=W;OMB.H=H;OMB.net=toile(W,H);OMB.tmp=toile(W,H);OMB.trait=toile(W,H);OMB.flou=toile(W/OMB.k,H/OMB.k);OMB.aTrait=false}
/* une marionnette : {f, o, x, y, s, rot, mx, ox, oy, prof, a}. prof = éloignement de l'écran (0 collée, 1 loin) :
   l'ombre grandit autour de la lampe, pâlit et devient floue. */
function traceMar(c,m,L,prof){const z=1+.7*prof,lx=L.lampe.x,ly=L.lampe.y;c.save();c.setTransform(L.dpr,0,0,L.dpr,0,0);
  if(z!==1){c.translate(lx,ly);c.scale(z,z);c.translate(-lx,-ly)}
  c.translate(m.x,m.y);if(m.rot)c.rotate(m.rot);c.scale((m.mx||1)*m.s,m.s);if(m.ox||m.oy)c.translate(-m.ox,-m.oy);
  c.fillStyle=c.strokeStyle=ENCRE;c.lineCap='butt';c.lineJoin='miter';c.globalAlpha=1;c.globalCompositeOperation='source-over';m.f(c,m.o);c.restore()}
function rendOmbres(c,L,liste,profG,force,contour){const{net,flou,tmp,W,H,k}=OMB,nc=net.getContext('2d'),fc=flou.getContext('2d'),tc=tmp.getContext('2d');
  nc.setTransform(1,0,0,1,0,0);nc.globalAlpha=1;nc.clearRect(0,0,W,H);fc.setTransform(1,0,0,1,0,0);fc.globalAlpha=1;fc.clearRect(0,0,flou.width,flou.height);
  /* les ombres éloignées de l'écran passent par un calque à part, groupées quand elles partagent éloignement et pâleur */
  const loin=new Map();for(const m of liste){if(m.a<=.004)continue;const p=Math.max(profG,m.prof||0);
    if(p>.002||m.a<.996){const k=Math.round(p*250)+'|'+Math.round(m.a*250);let G=loin.get(k);if(!G)loin.set(k,G={p,a:m.a,L:[]});G.L.push(m)}else traceMar(nc,m,L,0)}
  fc.drawImage(net,0,0,flou.width,flou.height);
  for(const G of loin.values()){tc.setTransform(1,0,0,1,0,0);tc.clearRect(0,0,W,H);for(const m of G.L)traceMar(tc,m,L,G.p);const n=(1-G.p)**3*G.a;
    if(n>.01){nc.globalAlpha=n;nc.drawImage(tmp,0,0)}fc.globalAlpha=G.a*(1-.72*G.p);fc.drawImage(tmp,0,0,flou.width,flou.height)}
  nc.globalAlpha=1;fc.globalAlpha=1;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';c.globalCompositeOperation='multiply';
  c.globalAlpha=.62*force;c.drawImage(flou,0,0,L.W,L.H);c.globalAlpha=.95*force;c.drawImage(net,0,0,L.W,L.H);
  if(contour>.01&&OMB.aTrait){c.globalAlpha=.9*contour;c.drawImage(OMB.trait,0,0,L.W,L.H)}c.restore()}
/* le contour à l'encre de l'ombre telle qu'elle est (au moment du gong) : ce qui reste quand la lumière revient */
function fixeContour(L){const{net,tmp,trait,W,H}=OMB,tc=tmp.getContext('2d'),rc=trait.getContext('2d'),e=Math.max(2,Math.round(.36*L.u*L.dpr));
  /* la silhouette pleine : les parties ajourées (cratères de la lune, écailles) comptent comme de l'ombre */
  rc.setTransform(1,0,0,1,0,0);rc.globalAlpha=1;rc.globalCompositeOperation='source-over';rc.clearRect(0,0,W,H);for(let i=0;i<6;i++)rc.drawImage(net,0,0);
  /* la même, rognée de l'épaisseur du trait */
  tc.setTransform(1,0,0,1,0,0);tc.globalAlpha=1;tc.globalCompositeOperation='source-over';tc.clearRect(0,0,W,H);tc.drawImage(trait,0,0);tc.globalCompositeOperation='destination-in';
  for(let i=0;i<8;i++)tc.drawImage(trait,Math.round(Math.cos(i*TAU/8)*e),Math.round(Math.sin(i*TAU/8)*e));tc.globalCompositeOperation='source-over';
  rc.globalCompositeOperation='destination-out';rc.drawImage(tmp,0,0);
  rc.globalCompositeOperation='source-in';rc.fillStyle='#2a1008';rc.fillRect(0,0,W,H);rc.globalCompositeOperation='source-over';OMB.aTrait=true}

/* ---------- la lampe : elle vacille, baisse entre deux actes, et se rallume en grand pour juger ---------- */
/* la flamme qui vacille : un halo posé sur l'écran (#lueur, dans la page), dont seule l'opacité change d'une image à l'autre */
const vacille=(t,niv)=>Math.max(0,.06*(.5+.2*Math.sin(t*7.3)+.16*Math.sin(t*12.7+1)+.14*Math.sin(t*3.1+2))*Math.min(1,niv));
/* après les ombres : la lampe baissée (niv < 1) assombrit tout l'écran, la lumière de la salle (eclat) le blanchit */
function voileLampe(c,L,niv,eclat){const e=L.cadre;
  if(niv<.995){c.fillStyle=`rgba(22,8,3,${(1-niv)*.9})`;c.fillRect(e,e,L.W-2*e,L.H-2*e)}
  if(eclat>.005){c.save();c.globalCompositeOperation='screen';c.globalAlpha=Math.min(1,eclat);c.fillStyle='rgba(255,240,208,.6)';c.fillRect(e,e,L.W-2*e,L.H-2*e);c.globalAlpha=Math.min(1,eclat)*.5;c.fillStyle=L.gLampe;c.fillRect(e,e,L.W-2*e,L.H-2*e);c.restore()}}

/* ---------- les bâtons d'encens : le temps qui reste. p = part déjà brûlée (0 à 1) ---------- */
/* L.encens : deux bâtons [x du support, y du support, x du bout, y du bout], dressés de chaque côté du terrain des ombres */
function dessineEncens(c,L,t,p,a){if(a<=.01)return;const u=L.u;
  for(const[ax,ay,bx,by]of L.encens){const lon=Math.hypot(bx-ax,by-ay),xe=lon*(1-p),b=.5+.5*Math.sin(t*9+ax);
    c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));c.globalAlpha=a;c.lineCap='round';
    /* le support de laiton et la tige de bambou */
    c.strokeStyle='#6b4a1c';c.lineWidth=.26*u;c.beginPath();c.moveTo(-2.2*u,0);c.lineTo(0,0);c.stroke();
    c.fillStyle='#b8872e';c.beginPath();c.ellipse(-2.4*u,0,.95*u,.7*u,0,0,TAU);c.fill();c.fillStyle='#7a5214';c.beginPath();c.ellipse(-2.4*u,0,.5*u,.34*u,0,0,TAU);c.fill();
    if(p<.999){c.strokeStyle='#4a1710';c.lineWidth=.9*u;c.beginPath();c.moveTo(0,0);c.lineTo(xe,0);c.stroke();c.strokeStyle='rgba(150,70,40,.5)';c.lineWidth=.2*u;c.beginPath();c.moveTo(0,-.22*u);c.lineTo(xe,-.22*u);c.stroke();
      /* la cendre, la braise et son filet de fumée */
      c.strokeStyle='rgba(150,140,128,.85)';c.lineWidth=.74*u;c.beginPath();c.moveTo(xe,0);c.lineTo(xe+Math.min(1.5*u,lon-xe),.12*u);c.stroke();
      c.globalCompositeOperation='lighter';const g=c.createRadialGradient(xe,0,0,xe,0,3.2*u);g.addColorStop(0,`rgba(255,170,60,${.75+.2*b})`);g.addColorStop(.3,'rgba(255,90,20,.32)');g.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=g;c.fillRect(xe-3.2*u,-3.2*u,6.4*u,6.4*u);
      c.globalCompositeOperation='source-over';c.fillStyle='#ffd27a';c.beginPath();c.arc(xe,0,.44*u,0,TAU);c.fill();
      c.strokeStyle='rgba(70,40,20,.16)';c.lineWidth=.5*u;c.beginPath();c.moveTo(xe+.3*u,0);const d=Math.sin(t*1.7+ax)*1.2*u;c.bezierCurveTo(xe+1.6*u,d,xe+3*u,-d*1.4+u,xe+4.6*u,d*.6+2.2*u);c.stroke()}
    c.restore()}}
