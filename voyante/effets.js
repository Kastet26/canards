/* La voyante : les prophéties qui s'accomplissent. Un effet par prophétie, joué sur toute la table.
   creeEffet(cle, durée) rend {t, d, maj(dt), dessine(c), fin()} ; SC est la scène (jeu.js), SON les bruitages. */
'use strict';
const alea=(a,b)=>a+Math.random()*(b-a);
const SPR={};
function sprite(nom,t,dessin){const k=nom+'/'+t;if(SPR[k])return SPR[k];const c=toile(t,t),x=c.getContext('2d');x.translate(t/2,t/2);x.scale(t/100,t/100);x.lineJoin='round';x.lineCap='round';dessin(x);return SPR[k]=c}
const sprIcone=(cle,t)=>sprite('i'+cle,t,x=>ICONES[cle](x));
const sprCoeur=col=>sprite('c'+col,96,x=>CO(x,0,3,1.3,col,'#4a0d1c',2.6));
const sprPiece=()=>sprite('piece',96,x=>{C(x,0,0,45,OR1,'#7a4d0a',3);C(x,0,0,35,null,'rgba(122,77,10,.6)',2.4);PT(x,0,0,22,5,.46,OR2,'rgba(122,77,10,.5)',1.6);P(x,'M-31,-18 Q-23,-33 -6,-38',null,'rgba(255,255,255,.8)',4.5)});
const sprEtoile=()=>sprite('etoile',64,x=>PT(x,0,0,44,5,.46,'#ffe9a0','#a8741a',3));
const sprFeuille=col=>sprite('f'+col,48,x=>{P(x,'M-40,0 Q0,-34 40,0 Q0,34 -40,0 Z',col,'rgba(40,20,10,.6)',3);P(x,'M-34,0 L34,0',null,'rgba(40,20,10,.45)',2.4)});
function image(c,s,x,y,t,rot,a,sx){c.save();c.translate(x,y);if(rot)c.rotate(rot);if(sx!=null)c.scale(sx,1);c.globalAlpha=a==null?1:Math.max(0,Math.min(1,a));c.drawImage(s,-t/2,-t/2,t,t);c.restore()}

/* le chat vu de dessus : il marche, s'assoit, lève la tête */
function dessineChat(c,x,y,a,s,ph,assis,t){
  const N='#15101f',Lc='rgba(196,172,255,.9)';c.save();c.translate(x,y);
  c.fillStyle='rgba(0,0,0,.42)';c.beginPath();c.ellipse(s*.07,s*.11,s*.52,s*.36,a,0,TAU);c.fill();
  c.rotate(a);c.lineJoin='round';c.lineCap='round';
  const q=Math.sin(t*3.1),qx=assis?-s*.3:-s*.4,queue=()=>{c.beginPath();c.moveTo(qx,0);if(assis)c.bezierCurveTo(-s*.62,s*.05,-s*.66,s*.34+s*.05*q,-s*.2,s*.4+s*.04*q);else c.bezierCurveTo(-s*.66,s*.12*q,-s*.82,-s*.2*q,-s*1.02,s*.16*q)};
  queue();c.strokeStyle=Lc;c.lineWidth=s*.105;c.stroke();queue();c.strokeStyle=N;c.lineWidth=s*.08;c.stroke();
  const patte=(px,py)=>{c.beginPath();c.ellipse(px,py,s*.085,s*.058,0,0,TAU);c.fillStyle=N;c.fill();c.strokeStyle=Lc;c.lineWidth=s*.012;c.stroke()};
  if(assis){patte(s*.3,s*.085);patte(s*.3,-s*.085)}else for(const[fx,fy,d]of[[.3,.17,0],[.3,-.17,Math.PI],[-.27,.17,Math.PI],[-.27,-.17,0]])patte(s*(fx+.11*Math.sin(ph+d)),s*fy);
  const rx=s*(assis?.31:.42),ry=s*(assis?.27:.2);c.beginPath();c.ellipse(0,0,rx,ry,0,0,TAU);c.fillStyle=N;c.fill();c.strokeStyle=Lc;c.lineWidth=s*.014;c.stroke();
  const g=c.createRadialGradient(-s*.05,-ry*.2,0,0,0,rx);g.addColorStop(0,'rgba(130,108,176,.32)');g.addColorStop(1,'rgba(130,108,176,0)');c.fillStyle=g;c.beginPath();c.ellipse(0,0,rx*.8,ry*.7,0,0,TAU);c.fill();
  const hx=s*(assis?.27:.47),r=s*(assis?.2:.17);
  for(const k of[-1,1]){c.beginPath();c.moveTo(hx-r*.35,k*r*.72);c.lineTo(hx+r*.3,k*r*1.5);c.lineTo(hx+r*.62,k*r*.5);c.closePath();c.fillStyle=N;c.fill();c.strokeStyle=Lc;c.lineWidth=s*.014;c.stroke();
    c.beginPath();c.moveTo(hx-r*.05,k*r*.82);c.lineTo(hx+r*.28,k*r*1.22);c.lineTo(hx+r*.42,k*r*.68);c.closePath();c.fillStyle='rgba(224,130,160,.55)';c.fill()}
  c.beginPath();c.arc(hx,0,r,0,TAU);c.fillStyle=N;c.fill();c.strokeStyle=Lc;c.lineWidth=s*.014;c.stroke();
  if(assis){const cl=Math.sin(t*1.9)>.985||Math.sin(t*.83+1)>.992?.12:1; // il te regarde, et cligne des yeux
    for(const k of[-1,1]){c.save();c.translate(hx+r*.22,k*r*.43);c.scale(1,1);c.beginPath();c.ellipse(0,0,r*.2*cl+r*.02,r*.27,0,0,TAU);c.fillStyle='#ffd84a';c.fill();c.beginPath();c.ellipse(0,0,r*.2*cl+r*.02,r*.06,0,0,TAU);c.fillStyle=N;c.fill();c.restore()}
    c.beginPath();c.moveTo(hx+r*.62,-r*.1);c.lineTo(hx+r*.62,r*.1);c.lineTo(hx+r*.78,0);c.closePath();c.fillStyle='#e58aa0';c.fill();
    c.strokeStyle='rgba(255,244,214,.7)';c.lineWidth=s*.008;c.beginPath();for(const k of[-1,1])for(const d of[.25,.5]){c.moveTo(hx+r*.62,k*r*.22);c.lineTo(hx+r*(.95-d*.3),k*r*(1.1+d))}c.stroke()}
  c.restore()}
function empreinte(c,x,y,a,s,al){c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=al;c.fillStyle='#f6d98a';c.beginPath();c.ellipse(0,0,s*.5,s*.42,0,0,TAU);c.fill();for(const[dx,dy]of[[.62,-.5],[.82,0],[.62,.5]]){c.beginPath();c.arc(s*dx,s*dy,s*.2,0,TAU);c.fill()}c.restore();c.globalAlpha=1}

/* éclair : une ligne brisée avec des branches */
function foudre(x0,y0,x1,y1,dep,n){let P=[[x0,y0],[x1,y1]];for(let k=0;k<n;k++){const Q=[P[0]];for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,o=(Math.random()-.5)*dep;Q.push([(a[0]+b[0])/2-dy/l*o,(a[1]+b[1])/2+dx/l*o],b)}P=Q;dep*=.55}return P}
const trace=(c,P)=>{c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]))};

const EFFETS={
/* ---- La pluie d'or : les pièces tombent sur toute la table ---- */
pieces(S){const Z=SC.L.zone,u=SC.L.u,spr=sprPiece(),K=[];let cumul=0;SC.boule.pal='parle';
  S.maj=dt=>{cumul+=dt*(S.t<S.d-3.2?19:0);while(cumul>1){cumul--;const a=alea(0,TAU),r=Math.sqrt(Math.random());K.push({x:Z.cx+Math.cos(a)*r*Z.w*.48,y:Z.cy+Math.sin(a)*r*Z.h*.47,t:0,s:alea(3.4,5)*u,rot:alea(0,TAU),ph:alea(0,TAU),son:0})}
    for(const p of K){p.t+=dt;if(!p.son&&p.t>.5){p.son=1;if(Math.random()<.5)SON.tinte()}}};
  S.dessine=c=>{const fin=borne((S.d-S.t)/1.1,0,1);c.globalCompositeOperation='lighter';pose(c,[255,196,84],Z.cx,Z.cy,Z.h*1.1,.3*fin*borne(S.t,0,1));c.globalCompositeOperation='source-over';
    for(const p of K){const k=borne(p.t/.5,0,1),h=(1-k)*(1-k),tt=Math.max(0,p.t-.5),reb=1+.24*Math.exp(-tt*7)*Math.abs(Math.sin(tt*17)),tour=Math.pow(1-Math.min(1,tt/.8),2)*7,sx=Math.max(.14,Math.abs(Math.cos(tour))),t=p.s*(1+1.9*h)*reb,al=Math.min(1,k*3)*fin;
      c.globalAlpha=.4*al;c.fillStyle='#000';c.beginPath();c.ellipse(p.x+u*(.3+h*3),p.y+u*(.35+h*4),t*.5*sx,t*.5,p.rot,0,TAU);c.fill();c.globalAlpha=1;
      image(c,spr,p.x,p.y-h*7*u-(1-fin)*3*u,t,p.rot,al,sx);
      const gl=Math.sin(p.ph+S.t*2.6);if(tt>.6&&gl>.93){c.globalCompositeOperation='lighter';pose(c,[255,255,230],p.x-t*.2,p.y-t*.2,t*.7*(gl-.93)/.07,.9*fin);c.globalCompositeOperation='source-over'}}}},
/* ---- Le chat noir traverse la table et s'assoit au milieu ---- */
chat(S){const L=SC.L,Z=L.zone,u=L.u,s=Math.min(24*u,Z.h*.42),E=[],tA=3.8,tB=S.d-3.4;let dist=0,cote=1,der=null,mi=0;SC.nuitC=.28;
  const A=[-s,Z.cy+Z.h*.3],M=[Z.cx,Z.cy+Z.h*.02],B=[L.W+s,Z.cy-Z.h*.26];
  const pos=t=>{if(t<tA){const k=sortie(borne(t/tA,0,1));return[mel(A[0],M[0],k),mel(A[1],M[1],k)-Math.sin(k*Math.PI)*Z.h*.2]}if(t<tB)return M;const k=entree(borne((t-tB)/(S.d-tB),0,1));return[mel(M[0],B[0],k),mel(M[1],B[1],k)+Math.sin(k*Math.PI)*Z.h*.16]};
  S.maj=dt=>{const p=pos(S.t);if(der){const d=Math.hypot(p[0]-der[0],p[1]-der[1]);dist+=d;if(d>.01&&dist>s*.3){dist=0;cote=-cote;const a=Math.atan2(p[1]-der[1],p[0]-der[0]);E.push({x:p[0]-Math.sin(a)*cote*s*.16,y:p[1]+Math.cos(a)*cote*s*.16,a,t:S.t})}}der=p;
    if(S.t>tA+.3&&S.t<tB-1&&S.t>mi){mi=S.t+alea(2.6,3.6);SON.miaou()}};
  S.dessine=c=>{const p=pos(S.t),q=pos(S.t+.05),assis=S.t>=tA&&S.t<tB,a=assis?Math.PI/2:Math.atan2(q[1]-p[1],q[0]-p[0]);
    c.globalCompositeOperation='lighter';for(const e of E){const al=borne(1-(S.t-e.t)/7,0,1)*borne((S.d-S.t)/1,0,1);pose(c,[255,200,90],e.x,e.y,s*.16,.5*al);empreinte(c,e.x,e.y,e.a,s*.06,.85*al)}
    pose(c,[190,150,255],p[0],p[1],s*1.1,(assis?.34:.24)+.06*Math.sin(S.t*2));c.globalCompositeOperation='source-over';
    dessineChat(c,p[0],p[1],a,s,S.t*11,assis,S.t)}},
/* ---- La comète : des étoiles filantes traversent la table ---- */
comete(S){const L=SC.L,Z=L.zone,u=L.u,K=[],E=[],R=graine(5),F=[];for(let i=0;i<60;i++)F.push([R()*L.W,L.hB+R()*(L.H-L.hB),R()*TAU,.5+R()]);let pro=.3;SC.nuitC=.5;
  S.maj=dt=>{if(S.t>pro&&S.t<S.d-2.2){pro=S.t+alea(.75,1.25);const g=Math.random()<.5;K.push({x:g?-6*u:L.W+6*u,y:alea(Z.y-2*u,Z.y+Z.h*.62),vx:(g?1:-1)*alea(72,98)*u,vy:alea(8,30)*u,r:alea(1.7,2.7)*u});SON.souffle()}
    for(const k of K){k.x+=k.vx*dt;k.y+=k.vy*dt;let q=dt*70;while(q>0&&Math.random()<q--){const f=Math.random();E.push({x:k.x-k.vx*dt*f,y:k.y-k.vy*dt*f,vx:alea(-5,5)*u-k.vx*.08,vy:alea(-5,5)*u,t:0,v:alea(.5,1.2)})}}
    for(const e of E){e.t+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt}if(E.length>400)E.splice(0,E.length-400)};
  S.dessine=c=>{const al=borne(S.t/1,0,1)*borne((S.d-S.t)/1,0,1);c.globalCompositeOperation='lighter';
    for(const f of F)pose(c,[226,232,255],f[0],f[1],u*f[3]*.75,al*(.35+.5*Math.sin(S.t*(1.5+f[3])+f[2])));
    for(const e of E){const k=1-e.t/e.v;if(k>0)pose(c,[255,226,150],e.x,e.y,u*.9*k,k)}
    for(const k of K){const a=Math.atan2(k.vy,k.vx),lg=k.r*19,sc=.9+.1*Math.sin(S.t*31+k.r);c.save();c.translate(k.x,k.y);c.rotate(a);
      for(const[l,h,col,al2]of[[lg,k.r*1.9,'120,150,255',.38],[lg*.72,k.r*1.15,'255,214,130',.6],[lg*.4,k.r*.55,'255,255,255',.9]]){const g=c.createLinearGradient(0,0,-l,0);g.addColorStop(0,`rgba(${col},${al2*al})`);g.addColorStop(.35,`rgba(${col},${al2*.45*al})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.beginPath();c.moveTo(h*.4,0);c.quadraticCurveTo(0,-h,-l*.16,-h*.92);c.lineTo(-l,0);c.lineTo(-l*.16,h*.92);c.quadraticCurveTo(0,h,h*.4,0);c.fill()}
      c.restore();pose(c,[255,236,190],k.x,k.y,k.r*3.4*sc,.55*al);pose(c,[255,255,255],k.x,k.y,k.r*1.5*sc,al);c.fillStyle=`rgba(255,255,255,${.9*al})`;etincelle(c,k.x,k.y,k.r*3*sc,S.t*.8);c.fill()}
    c.globalCompositeOperation='source-over'}},
/* ---- La couronne : rayons d'or et couronne géante au milieu ---- */
couronne(S){const Z=SC.L.zone,u=SC.L.u,spr=sprIcone('couronne',512),K=[];let cumul=0;SC.boule.pal='parle';SON.fanfare();
  S.maj=dt=>{cumul+=dt*26;while(cumul>1){cumul--;K.push({x:Z.cx+alea(-.5,.5)*Z.w,y:Z.cy+alea(-.55,.55)*Z.h,t:0,v:alea(1.4,2.6),rot:alea(0,TAU),vr:alea(-4,4),s:alea(.7,1.5)*u,ph:alea(0,TAU)})}
    for(const k of K){k.t+=dt;k.y+=dt*3*u;k.rot+=k.vr*dt}while(K.length&&K[0].t>K[0].v)K.shift()};
  S.dessine=c=>{const k=borne(S.t/.9,0,1),fin=borne((S.d-S.t)/1,0,1),Rr=Math.max(Z.w,Z.h)*.75;c.save();c.translate(Z.cx,Z.cy);c.globalCompositeOperation='lighter';
    c.rotate(S.t*.22);for(let i=0;i<14;i++){c.rotate(TAU/14);const g=c.createLinearGradient(0,0,0,-Rr);g.addColorStop(0,`rgba(255,214,120,${.34*k*fin})`);g.addColorStop(1,'rgba(255,214,120,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(-Rr*.115,-Rr);c.lineTo(Rr*.115,-Rr);c.fill()}
    c.restore();c.globalCompositeOperation='lighter';pose(c,[255,206,110],Z.cx,Z.cy,Z.h*.62,.55*k*fin);
    for(const p of K){const a=Math.sin(Math.PI*p.t/p.v)*fin;c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.scale(1,Math.cos(p.ph+p.t*7));c.fillStyle=`rgba(255,226,140,${a})`;c.fillRect(-p.s,-p.s*.5,p.s*2,p.s);c.restore()}
    c.globalCompositeOperation='source-over';const t=Math.min(Z.h*.72,Z.w*.4)*ressort(k)*(1+.025*Math.sin(S.t*3));
    c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=2*u;c.shadowOffsetY=u;image(c,spr,Z.cx,Z.cy,t,Math.sin(S.t*1.3)*.04,fin);c.restore()}},
/* ---- Le coup de foudre : éclairs, puis une gerbe de cœurs ---- */
eclair(S){const L=SC.L,Z=L.zone,u=L.u,B=[],H=[],T=[.35,1.5,2.4,4,5.6,7.4,9.2],sp=[sprCoeur(ROUGE),sprCoeur('#f08aa6')];let n=0;SC.nuitC=.5;SC.boule.pal='orage';
  S.maj=dt=>{if(n<T.length&&S.t>T[n]&&S.t<S.d-1.8){n++;const tx=Z.cx+alea(-9,9)*u,ty=Z.cy+alea(-5,5)*u,cote=Math.floor(alea(0,3)),x0=cote===0?alea(.15,.85)*L.W:cote===1?-2*u:L.W+2*u,y0=cote===0?L.hB:alea(Z.y,Z.y+Z.h*.5);
      const P=foudre(x0,y0,tx,ty,26*u,6),br=[];for(let i=0;i<3;i++){const p=P[Math.floor(alea(.2,.8)*P.length)];br.push(foudre(p[0],p[1],p[0]+alea(-22,22)*u,p[1]+alea(4,18)*u,10*u,4))}
      B.push({P,br,t:0,tx,ty});SON.tonnerre();SC.flash=.7;for(let i=0;i<16;i++){const a=alea(0,TAU),v=alea(8,30)*u;H.push({x:tx,y:ty,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,v:alea(1.8,3),s:alea(3,6.5)*u,rot:alea(-.5,.5),k:i%2})}}
    for(const b of B)b.t+=dt;for(const h of H){h.t+=dt;h.x+=h.vx*dt;h.y+=h.vy*dt;h.vx*=1-dt*1.2;h.vy*=1-dt*1.2}};
  S.dessine=c=>{c.globalCompositeOperation='lighter';c.lineJoin='round';c.lineCap='round';
    for(const b of B){if(b.t>.5)continue;const a=(1-b.t/.5)*(.55+.45*Math.sin(b.t*95));for(const[w,col]of[[2.2*u,`rgba(90,140,255,${.3*a})`],[.9*u,`rgba(190,215,255,${.7*a})`],[.32*u,`rgba(255,255,255,${a})`]]){c.strokeStyle=col;c.lineWidth=w;trace(c,b.P);c.stroke();c.lineWidth=w*.55;for(const r of b.br){trace(c,r);c.stroke()}}
      pose(c,[200,220,255],b.tx,b.ty,16*u,a)}
    pose(c,[255,110,150],Z.cx,Z.cy,Z.h*.7,.22*borne(S.t-1.4,0,1)*borne((S.d-S.t)/1,0,1));c.globalCompositeOperation='source-over';
    for(const h of H){const k=h.t/h.v;if(k<1)image(c,sp[h.k],h.x,h.y,h.s*(.5+.9*sortie(Math.min(1,k*3))),h.rot,1-k*k)}}},
/* ---- La danse : une boule à facettes éclabousse la table de lumière ---- */
facettes(S){const Z=SC.L.zone,u=SC.L.u,D=[],col=[[255,110,180],[90,215,255],[255,220,110],[190,140,255],[255,255,255]],rb=Math.min(7.5*u,Z.h*.17),H=graine(21),T=[];for(let i=0;i<200;i++)T.push(H());
  for(let i=0;i<110;i++)D.push({r:.14+Math.sqrt(Math.random())*1.02,a:alea(0,TAU),d:i%2?1:-1,c:col[i%5],s:alea(1.5,3.3)*u,v:alea(.45,.9)});
  SC.nuitC=.66;SON.disco(S.d-1);
  S.dessine=c=>{const al=borne(S.t/.6,0,1)*borne((S.d-S.t)/.8,0,1),bat=1-(S.t*2%1),lg=Math.hypot(Z.w,Z.h)*.62;c.globalCompositeOperation='lighter';
    for(let i=0;i<3;i++){const cl=col[(i+Math.floor(S.t*2))%4];pose(c,cl,Z.cx+Math.cos(S.t*.9+i*2.1)*Z.w*.3,Z.cy+Math.sin(S.t*1.3+i*1.7)*Z.h*.3,32*u,al*(.24+.16*bat))}
    /* faisceaux colorés qui tournent autour de la boule */
    for(let i=0;i<6;i++){const a=S.t*.55*(i%2?1:-1.3)+i*TAU/6,cl=col[(i+Math.floor(S.t))%4],g=c.createLinearGradient(0,0,lg,0);g.addColorStop(0,rgba(cl,.5*al));g.addColorStop(.5,rgba(cl,.2*al));g.addColorStop(1,rgba(cl,0));c.save();c.translate(Z.cx,Z.cy);c.rotate(a);c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(lg,-lg*.085);c.lineTo(lg,lg*.085);c.closePath();c.fill();c.restore()}
    for(const d of D){const a=d.a+d.d*S.t*d.v,x=Z.cx+Math.cos(a)*d.r*Z.w*.56,y=Z.cy+Math.sin(a)*d.r*Z.h*.68;pose(c,d.c,x,y,d.s*(1+.35*bat),al*(.6+.4*Math.sin(S.t*5+d.a*7)))}
    c.globalCompositeOperation='source-over';
    /* la boule à facettes, vue du dessus */
    const r=rb*sortie(borne(S.t/.7,0,1))*borne((S.d-S.t)/.6,0,1);if(r<1)return;c.save();c.translate(Z.cx,Z.cy);c.globalAlpha=.5;c.fillStyle='#07030d';c.beginPath();c.arc(r*.16,r*.2,r*1.06,0,TAU);c.fill();c.globalAlpha=1;
    c.beginPath();c.arc(0,0,r,0,TAU);c.clip();const g=c.createRadialGradient(-r*.32,-r*.36,r*.05,0,0,r);g.addColorStop(0,'#c9cfe8');g.addColorStop(.55,'#5d6488');g.addColorStop(1,'#15172b');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
    const n=9,dec=S.t*.22;for(let i=0;i<n;i++){const y0=-r+2*r*i/n,h=2*r/n,ym=y0+h/2,lw=Math.sqrt(Math.max(0,r*r-ym*ym)),m=Math.max(3,Math.round(lw/r*11)),fr=dec*m%1,k0=Math.floor(dec*m);
      for(let j=-1;j<m;j++){const q0=borne((j+fr)/m,0,1)*Math.PI,q1=borne((j+1+fr)/m,0,1)*Math.PI,x0=-lw*Math.cos(q0),x1=-lw*Math.cos(q1);if(x1-x0<.6)continue;const id=(i*23+((j-k0)%m+m)%m*7)%200,v=T[id],ecl=Math.pow(Math.max(0,Math.sin(S.t*(3+v*5)+v*40)),6),cl=col[(id+Math.floor(S.t*2))%5];
        c.fillStyle=rgba(v<.3?cl:[235,240,255],.16+.5*v*v+.5*ecl);c.fillRect(x0+.6,y0+.6,x1-x0-1.2,h-1.2)}}
    const g2=c.createRadialGradient(0,0,r*.55,0,0,r);g2.addColorStop(0,'rgba(8,6,20,0)');g2.addColorStop(1,'rgba(8,6,20,.62)');c.fillStyle=g2;c.fillRect(-r,-r,2*r,2*r);c.restore();
    c.globalCompositeOperation='lighter';pose(c,[255,255,255],Z.cx-r*.34,Z.cy-r*.38,r*.75,.8*al);c.fillStyle=`rgba(255,255,255,${.9*al*(.5+.5*bat)})`;etincelle(c,Z.cx-r*.34,Z.cy-r*.38,r*.62,S.t*.6);c.fill();
    for(let i=0;i<4;i++){const a=S.t*1.7+i*1.9,k=Math.pow(Math.max(0,Math.sin(S.t*4.3+i*2.4)),4);if(k>.05){c.fillStyle=`rgba(255,255,255,${k*al})`;etincelle(c,Z.cx+Math.cos(a)*r*.6,Z.cy+Math.sin(a)*r*.6,r*.4*k,a);c.fill()}}
    c.globalCompositeOperation='source-over'}},
/* ---- Le grand voyage : on suit la montgolfière tout autour de la table ---- */
montgolfiere(S){const L=SC.L,Z=L.zone,u=L.u,spr=sprIcone('montgolfiere',512),ros=sprIcone('boussole',384),m=7.5*u,X=Z.x+m-3*u,Y=Z.y+m,Wd=Z.w-2*m+6*u,Hd=Z.h-2*m,r=Math.min(9*u,Hd/2,Wd/2);
  const per=2*(Wd-2*r)+2*(Hd-2*r)+TAU*r;
  /* départ en bas au milieu, puis vers la gauche : on échantillonne le rectangle arrondi une fois pour toutes */
  const PTS=[];(function(){const N=260,add=(x,y)=>PTS.push([x,y]);const cx=X+Wd/2;
    const coins=[[X+r,Y+Hd-r,Math.PI/2,Math.PI],[X+r,Y+r,Math.PI,Math.PI*1.5],[X+Wd-r,Y+r,Math.PI*1.5,TAU],[X+Wd-r,Y+Hd-r,0,Math.PI/2]];
    const cotes=[[cx,Y+Hd,X+r,Y+Hd],null,[X,Y+Hd-r,X,Y+r],null,[X+r,Y,X+Wd-r,Y],null,[X+Wd,Y+r,X+Wd,Y+Hd-r],null,[X+Wd-r,Y+Hd,cx,Y+Hd]];
    let ci=0;for(const s of cotes){if(s){const l=Math.hypot(s[2]-s[0],s[3]-s[1]),n=Math.max(2,Math.round(l/per*N));for(let i=0;i<n;i++)add(mel(s[0],s[2],i/n),mel(s[1],s[3],i/n))}
      else{const q=coins[ci++],n=Math.max(4,Math.round(Math.PI*r/2/per*N));for(let i=0;i<n;i++){const a=mel(q[2],q[3],i/n);add(q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r)}}}add(cx,Y+Hd)})();
  const N=[];for(let i=0;i<6;i++)N.push({x:alea(Z.x,Z.x+Z.w),y:alea(Z.y,Z.y+Z.h),v:alea(1.5,4)*u,s:alea(7,12)*u});SC.boule.pal='parle';SON.envol();
  S.dessine=c=>{const al=borne(S.t/.8,0,1)*borne((S.d-S.t)/.9,0,1),p=borne((S.t-1.2)/(S.d-3.4),0,1),n=Math.max(1,Math.floor(p*(PTS.length-1))),B=PTS[n];
    image(c,ros,Z.cx,Z.cy,Math.min(Z.h*.56,26*u),S.t*.12,.5*al);
    c.globalCompositeOperation='lighter';for(const k of N){const x=((k.x+k.v*S.t-Z.x)%(Z.w+k.s*2))+Z.x-k.s;c.save();c.translate(x,k.y);c.scale(1.9,1);pose(c,[255,255,255],0,0,k.s*.5,.16*al);c.restore()}c.globalCompositeOperation='source-over';
    c.save();c.lineCap='round';c.setLineDash([u*.2,u*2.1]);c.lineWidth=u*.85;c.strokeStyle=`rgba(40,20,6,${.6*al})`;c.beginPath();for(let i=0;i<=n;i++)i?c.lineTo(PTS[i][0],PTS[i][1]):c.moveTo(PTS[i][0],PTS[i][1]);c.stroke();c.lineWidth=u*.6;c.strokeStyle=`rgba(255,220,130,${al})`;c.stroke();c.restore();
    const t=15*u*(1+.04*Math.sin(S.t*2.6));c.fillStyle=`rgba(0,0,0,${.38*al})`;c.beginPath();c.ellipse(B[0]+2.2*u,B[1]+3*u,t*.3,t*.22,0,0,TAU);c.fill();
    c.globalCompositeOperation='lighter';pose(c,[255,220,140],B[0],B[1],t*.8,.35*al);c.globalCompositeOperation='source-over';image(c,spr,B[0],B[1]-u*.6*Math.sin(S.t*2.6),t,Math.sin(S.t*1.7)*.06,al)}},
/* ---- Les bisous : ils arrivent de tous les côtés vers le milieu ---- */
levres(S){const L=SC.L,Z=L.zone,u=L.u,K=[],M=[],lv=sprIcone('levres',256),sp=[sprCoeur(ROUGE),sprCoeur('#f08aa6')];let cumul=0;SC.boule.pal='rouge';
  S.maj=dt=>{cumul+=dt*(S.t<S.d-1.8?5.5:0);while(cumul>1){cumul--;const a=alea(0,TAU),x0=Z.cx+Math.cos(a)*Z.w*.58,y0=Z.cy+Math.sin(a)*Z.h*.62;K.push({x0,y0,x1:Z.cx+alea(-9,9)*u,y1:Z.cy+alea(-6,6)*u,t:0,rot:alea(-.5,.5),s:alea(7,10.5)*u,k:Math.random()<.6?0:1,c:alea(-1,1)})}
    for(const k of K){k.t+=dt;if(!k.fini&&k.t>.95){k.fini=1;SON.bisou();for(let i=0;i<6;i++){const a=alea(0,TAU),v=alea(6,16)*u;M.push({x:k.x1,y:k.y1,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,v:alea(.7,1.3),s:alea(1.6,3)*u,k:i%2})}}}
    for(const m of M){m.t+=dt;m.x+=m.vx*dt;m.y+=m.vy*dt}if(M.length>260)M.splice(0,M.length-260)};
  S.dessine=c=>{const fin=borne((S.d-S.t)/1,0,1);c.globalCompositeOperation='lighter';pose(c,[255,110,160],Z.cx,Z.cy,Z.h*.75,.3*fin*borne(S.t,0,1));c.globalCompositeOperation='source-over';
    for(const m of M){const k=m.t/m.v;if(k<1)image(c,sp[m.k],m.x,m.y,m.s,0,(1-k)*fin)}
    for(const k of K){if(k.fini)continue;const f=doux(borne(k.t/.95,0,1)),dx=k.x1-k.x0,dy=k.y1-k.y0,l=Math.hypot(dx,dy),o=Math.sin(f*Math.PI)*k.c*9*u,x=mel(k.x0,k.x1,f)-dy/l*o,y=mel(k.y0,k.y1,f)+dx/l*o;
      image(c,k.k?sp[0]:lv,x,y,k.s*(1.15-.4*f)*(k.k?.7:1),k.rot,Math.min(1,k.t*5)*fin)}}},
/* ---- La gloire : projecteur et crépitement de flashs ---- */
laurier(S){const L=SC.L,Z=L.zone,u=L.u,F=[],E=[],et=sprEtoile(),cou=sprIcone('laurier',640);let cumul=0,ce=0;SC.nuitC=.55;SC.boule.pal='parle';
  S.maj=dt=>{cumul+=dt*(S.t>.6&&S.t<S.d-1.2?9:0);while(cumul>1){cumul--;const k=Math.random(),h=Math.random()<.5;F.push({x:h?Z.x+k*Z.w:(Math.random()<.5?Z.x-3*u:Z.x+Z.w+3*u),y:h?(Math.random()<.5?Z.y+2*u:Z.y+Z.h-2*u):Z.y+k*Z.h,t:0,s:alea(7,11)*u,rot:alea(0,.8)});SON.clic()}
    ce+=dt*12;while(ce>1){ce--;const a=alea(0,TAU);E.push({x:Z.cx,y:Z.cy,vx:Math.cos(a)*alea(6,22)*u,vy:Math.sin(a)*alea(6,22)*u,t:0,v:alea(1.2,2.4),s:alea(1.4,3.2)*u,rot:alea(0,TAU)})}
    for(const f of F)f.t+=dt;while(F.length&&F[0].t>.3)F.shift();for(const e of E){e.t+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.rot+=dt*2}while(E.length&&E[0].t>E[0].v)E.shift()};
  S.dessine=c=>{const al=borne(S.t/.7,0,1)*borne((S.d-S.t)/.9,0,1),sx=Z.cx+Math.sin(S.t*.9)*3*u,sy=Z.cy+Math.cos(S.t*1.2)*1.6*u;c.globalCompositeOperation='lighter';
    pose(c,[255,240,200],sx,sy,Z.h*.56,.8*al);pose(c,[255,255,255],sx,sy,Z.h*.3,.4*al);
    c.globalCompositeOperation='source-over';{const k=sortie(borne((S.t-.5)/.9,0,1)),t=Math.min(Z.h*.7,Z.w*.5)*(.6+.4*k)*(1+.02*Math.sin(S.t*3));image(c,cou,Z.cx,Z.cy+t*.02,t,Math.sin(S.t*.7)*.04,k*al)}c.globalCompositeOperation='lighter';
    for(const f of F){const k=1-f.t/.3;pose(c,[255,255,255],f.x,f.y,f.s*(1.4-k*.4),k);c.fillStyle=`rgba(255,255,255,${k})`;etincelle(c,f.x,f.y,f.s*1.15*k,f.rot);c.fill()}
    c.globalCompositeOperation='source-over';for(const e of E)image(c,et,e.x,e.y,e.s,e.rot,Math.sin(Math.PI*e.t/e.v)*al)}},
/* ---- La vague : elle balaie la table, on lève les bras à son passage ---- */
vague(S){const L=SC.L,u=L.u,E=[],per=3.3,dur=2.5;let der=-1;SC.boule.pal='calme';SC.nuitC=.2;
  const etat=()=>{const tt=S.t-1.1;if(tt<0||S.t>S.d-.4)return null;const n=Math.floor(tt/per),k=(tt-n*per)/dur;return k>1?null:{n,x:mel(-30*u,L.W+30*u,k)}};
  S.maj=dt=>{const e=etat();if(e){if(e.n!==der){der=e.n;SON.vague()}for(let i=0;i<4;i++)E.push({x:e.x+alea(-2,1)*u,y:alea(L.hB,L.H),t:0,v:alea(.5,1.1),s:alea(.5,1.3)*u})}for(const p of E)p.t+=dt;while(E.length&&E[0].t>E[0].v)E.shift()};
  S.dessine=c=>{const e=etat();if(e){const X=e.x,y0=L.hB-2*u,cr=y=>X+2.6*u*Math.sin(y*.011+S.t*4)+1.2*u*Math.sin(y*.031-S.t*6);
      c.save();c.beginPath();c.moveTo(X-34*u,y0);for(let y=y0;y<=L.H+12;y+=12)c.lineTo(cr(y),y);c.lineTo(X-34*u,L.H+12);c.closePath();c.clip();
      const g=c.createLinearGradient(X-34*u,0,X+3*u,0);g.addColorStop(0,'rgba(20,110,170,0)');g.addColorStop(.45,'rgba(26,140,190,.3)');g.addColorStop(.82,'rgba(70,200,225,.62)');g.addColorStop(.95,'rgba(190,245,250,.85)');g.addColorStop(1,'rgba(255,255,255,.95)');c.fillStyle=g;c.fillRect(X-34*u,y0,40*u,L.H);
      c.globalCompositeOperation='lighter';for(let i=1;i<4;i++){c.strokeStyle=`rgba(200,245,255,${.16/i})`;c.lineWidth=u*.5;c.beginPath();for(let y=y0;y<=L.H+12;y+=12){const x=cr(y+i*90)-i*7*u;y===y0?c.moveTo(x,y):c.lineTo(x,y)}c.stroke()}c.restore();
      c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=u*.7;c.lineJoin='round';c.beginPath();for(let y=y0;y<=L.H+12;y+=12)y===y0?c.moveTo(cr(y),y):c.lineTo(cr(y),y);c.stroke();c.globalCompositeOperation='source-over'}
    c.globalCompositeOperation='lighter';for(const p of E)pose(c,[235,252,255],p.x-p.t*9*u,p.y,p.s*2,(1-p.t/p.v)*.8);c.globalCompositeOperation='source-over'}},
/* ---- L'éclipse : la nuit tombe d'un coup, plus personne ne bouge ---- */
eclipse(S){const L=SC.L,Z=L.zone,u=L.u,R=graine(8),F=[];for(let i=0;i<90;i++)F.push([R()*L.W,L.hB+R()*(L.H-L.hB),R()*TAU,.4+R()]);SC.nuitC=.93;SC.boule.pal='calme';SC.boule.eC=.05;for(const b of SC.bougies)b.feuC=0;SON.gong();
  S.fin=()=>{for(const b of SC.bougies)b.feuC=1;SC.flash=.5};
  S.dessine=c=>{const k=doux(borne(S.t/1.6,0,1)),s=doux(borne((S.d-S.t)/1.4,0,1)),cv=Math.min(k,s),Rr=Math.min(Z.h*.3,13*u),dx=(1-k)*Rr*2.6-(1-s)*Rr*2.6*(k>=1?1:0);
    c.globalCompositeOperation='lighter';for(const f of F)pose(c,[226,232,255],f[0],f[1],u*f[3]*.8,cv*(.4+.5*Math.sin(S.t*(1.4+f[3])+f[2])));
    pose(c,[255,236,190],Z.cx,Z.cy,Rr*(2.6+.2*Math.sin(S.t*2)),.75);pose(c,[255,255,255],Z.cx,Z.cy,Rr*1.5,.9);
    c.save();c.translate(Z.cx,Z.cy);c.rotate(S.t*.07);for(let i=0;i<28;i++){c.rotate(TAU/28);const l=Rr*(1.7+.9*Math.abs(Math.sin(i*2.3+S.t*.7)));c.fillStyle=`rgba(255,238,200,${.26*cv})`;c.beginPath();c.moveTo(-Rr*.09,-Rr*.9);c.lineTo(0,-l);c.lineTo(Rr*.09,-Rr*.9);c.fill()}c.restore();
    c.globalCompositeOperation='source-over';c.fillStyle='#fff3cf';c.beginPath();c.arc(Z.cx,Z.cy,Rr,0,TAU);c.fill();
    c.fillStyle='#07030d';c.beginPath();c.arc(Z.cx+dx,Z.cy-dx*.25,Rr*1.03,0,TAU);c.fill();
    if(cv>.85){c.globalCompositeOperation='lighter';const a=-.8+S.t*.05;pose(c,[255,255,255],Z.cx+Math.cos(a)*Rr*1.02,Z.cy+Math.sin(a)*Rr*1.02,Rr*.5,(cv-.85)/.15);c.globalCompositeOperation='source-over'}}},
/* ---- La tempête : le vent couche les flammes, à la table de souffler les bougies ---- */
tempete(S){const L=SC.L,Z=L.zone,u=L.u,T=[],F=[],Fu=[],sp=[sprFeuille('#e08a3a'),sprFeuille('#3fa860'),sprFeuille('#e2bb5c')];for(let i=0;i<46;i++)T.push({x:alea(0,L.W),y:alea(L.hB,L.H),l:alea(14,34)*u,v:alea(90,170)*u,a:alea(1,4)*u,ph:alea(0,TAU)});
  for(let i=0;i<26;i++)F.push({x:alea(0,L.W),y:alea(L.hB,L.H),v:alea(40,95)*u,vy:alea(-10,10)*u,rot:alea(0,TAU),vr:alea(-7,7),s:alea(2,3.6)*u,k:i%3});
  let n=0;const B=SC.bougies;SC.nuitC=.3;SC.tremble=1;SON.vent(S.d-1.5);for(const b of B){b.vent=.1;b.souffle=1}
  S.maj=dt=>{for(const t of T){t.x+=t.v*dt;if(t.x>L.W+2*u){t.x=-t.l;t.y=alea(L.hB,L.H)}}for(const f of F){f.x+=f.v*dt;f.y+=f.vy*dt+Math.sin(S.t*3+f.rot)*u*.2;f.rot+=f.vr*dt;if(f.x>L.W+4*u){f.x=-4*u;f.y=alea(L.hB,L.H)}}
    if(n<B.length&&S.t>S.d*(.34+.12*n)){const b=B[n++];b.feuC=0;b.feu=Math.min(b.feu,.25);SON.pouf();for(let i=0;i<7;i++)Fu.push({x:b.x,y:b.y,vx:alea(4,12)*u,vy:alea(-4,1)*u,t:0,v:alea(1.2,2.2),s:alea(1.5,3)*u})}
    for(const f of Fu){f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt}if(S.t>S.d-1.6)SC.tremble=0};
  S.fin=()=>{SC.tremble=0;for(const b of B){b.vent=null;b.souffle=0;b.feuC=1}};
  S.dessine=c=>{const al=borne(S.t/.6,0,1)*borne((S.d-1.2-S.t)/.8,0,1);c.lineCap='round';
    for(const t of T){const g=c.createLinearGradient(t.x,0,t.x+t.l,0);g.addColorStop(0,'rgba(235,240,255,0)');g.addColorStop(.6,`rgba(235,240,255,${.34*al})`);g.addColorStop(1,'rgba(235,240,255,0)');c.strokeStyle=g;c.lineWidth=u*.32;c.beginPath();c.moveTo(t.x,t.y);c.quadraticCurveTo(t.x+t.l*.5,t.y+t.a*Math.sin(S.t*2+t.ph),t.x+t.l,t.y);c.stroke()}
    for(const f of Fu){const k=f.t/f.v;if(k<1){c.fillStyle=`rgba(190,190,205,${.4*(1-k)})`;c.beginPath();c.arc(f.x,f.y,f.s*(1+k*2.4),0,TAU);c.fill()}}
    for(const f of F)image(c,sp[f.k],f.x,f.y,f.s,f.rot,al)}}
/* ---- La grande prédiction : rayons d'or et pluie d'étoiles sur toute la table ---- */
,final(S){const L=SC.L,Z=L.zone,u=L.u,E=[],et=sprEtoile();let ce=0;
  S.maj=dt=>{ce+=dt*22;while(ce>1){ce--;E.push({x:alea(0,L.W),y:alea(L.hB,L.H),t:0,v:alea(1.2,2.6),s:alea(1.4,3.6)*u,rot:alea(0,TAU),vr:alea(-2,2)})}for(const e of E){e.t+=dt;e.rot+=e.vr*dt;e.y+=dt*2*u}while(E.length&&E[0].t>E[0].v)E.shift()};
  S.dessine=c=>{const al=borne(S.t/.8,0,1)*borne((S.d-S.t)/1,0,1),Rr=Math.max(Z.w,Z.h)*.8;c.save();c.translate(Z.cx,Z.cy);c.globalCompositeOperation='lighter';c.rotate(S.t*.16);
    for(let i=0;i<16;i++){c.rotate(TAU/16);const g=c.createLinearGradient(0,0,0,-Rr);g.addColorStop(0,`rgba(255,214,120,${.2*al})`);g.addColorStop(1,'rgba(255,214,120,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(-Rr*.1,-Rr);c.lineTo(Rr*.1,-Rr);c.fill()}c.restore();
    c.globalCompositeOperation='lighter';for(const e of E)pose(c,[255,226,150],e.x,e.y,e.s*1.3,.5*Math.sin(Math.PI*e.t/e.v)*al);c.globalCompositeOperation='source-over';
    for(const e of E)image(c,et,e.x,e.y,e.s,e.rot,Math.sin(Math.PI*e.t/e.v)*al)}}
};
function creeEffet(cle,d){const S={cle,t:0,d,maj(){},dessine(){},fin(){}};EFFETS[cle](S);return S}
