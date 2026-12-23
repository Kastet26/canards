/* Les urgences : le patient géant vu au scanner (radio du corps entier), dessiné une fois dans une toile puis recopié à chaque image.
   Unités du corps : x de 0 (sommet du crâne) à 1 (plante des pieds), y de part et d'autre de l'axe, dans la même unité (L = longueur du corps).
   Chairs en voile bleuté plus dense là où le corps est épais, os creux aux bords clairs, comme sur une vraie radio.
   ZONES : où le scanner montre chaque mal (centre, rayon de l'anneau, places des intrus). */
const CORPS=(()=>{
const TAU=Math.PI*2,HAUT=.47,MARGE=.014;
const toile=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(2,Math.round(w));c.height=Math.max(2,Math.round(h));return c};
/* courbe lisse passant par les points */
function lisse(c,P,ferme=true){const n=P.length,g=i=>ferme?P[(i%n+n)%n]:P[Math.max(0,Math.min(n-1,i))];c.moveTo(P[0][0],P[0][1]);for(let i=0;i<(ferme?n:n-1);i++){const a=g(i-1),b=g(i),d=g(i+1),e=g(i+2);c.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}if(ferme)c.closePath()}
const miroir=P=>P.concat(P.slice().reverse().map(p=>[p[0],-p[1]]));
/* les contours du corps (moitié droite) */
const TRONC=[[.116,.03],[.150,.034],[.172,.082],[.193,.128],[.232,.121],[.300,.118],[.400,.112],[.470,.121],[.530,.127],[.565,.06]];
const JAMBE=[[.50,.125],[.60,.119],[.70,.095],[.745,.087],[.80,.092],[.86,.08],[.925,.058],[.955,.067],[.985,.101],[1.004,.109],[1.013,.093],[1.0,.063],[.986,.037],[.963,.02],[.925,.024],[.86,.02],[.80,.026],[.745,.03],[.65,.016],[.548,.004],[.50,.03]];
const BRAS=[[.180,.10],[.192,.136],[.215,.153],[.28,.166],[.355,.177],[.43,.187],[.49,.189],[.522,.203],[.548,.225],[.559,.213],[.546,.198],[.585,.204],[.604,.188],[.606,.166],[.595,.148],[.55,.145],[.50,.148],[.43,.146],[.36,.133],[.29,.123],[.235,.108],[.20,.09]];
function masque(c){c.fillStyle='#fff';c.beginPath();lisse(c,miroir([[-.006,.012],[.004,.036],[.03,.054],[.066,.057],[.098,.052],[.122,.038],[.138,.016]]));c.fill();c.beginPath();lisse(c,miroir(TRONC));c.fill();
  for(const s of[1,-1]){c.save();c.scale(1,s);c.beginPath();c.ellipse(.07,.056,.012,.009,0,0,TAU);c.fill();c.beginPath();lisse(c,JAMBE);c.fill();c.beginPath();lisse(c,BRAS);c.fill();c.restore()}}

/* ---------- les os ---------- */
const OS='#eaf5ff';
/* un os long : deux têtes rondes, un fût plus fin, la moelle plus sombre au milieu */
function os(c,x1,y1,x2,y2,r1,r2,rm,a=.6){const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,nx=-uy,ny=ux,k=.22;
  const P=[[x1+nx*r1*.9,y1+ny*r1*.9],[x1+ux*l*k+nx*rm,y1+uy*l*k+ny*rm],[x2-ux*l*k+nx*rm,y2-uy*l*k+ny*rm],[x2+nx*r2*.9,y2+ny*r2*.9],[x2-nx*r2*.9,y2-ny*r2*.9],[x2-ux*l*k-nx*rm,y2-uy*l*k-ny*rm],[x1+ux*l*k-nx*rm,y1+uy*l*k-ny*rm],[x1-nx*r1*.9,y1-ny*r1*.9]];
  /* même sens de tracé que les arcs, sinon les têtes feraient des trous dans le fût */
  let s=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];s+=p[0]*q[1]-q[0]*p[1]}if(s<0)P.reverse();
  c.globalAlpha=a;c.fillStyle=OS;c.beginPath();lisse(c,P);c.moveTo(x1+r1,y1);c.arc(x1,y1,r1,0,TAU);c.moveTo(x2+r2,y2);c.arc(x2,y2,r2,0,TAU);c.fill();
  c.globalCompositeOperation='destination-out';c.globalAlpha=.42;c.lineCap='round';c.lineWidth=rm*1.05;c.strokeStyle='#000';c.beginPath();c.moveTo(x1+ux*l*.14,y1+uy*l*.14);c.lineTo(x2-ux*l*.14,y2-uy*l*.14);c.stroke();c.globalCompositeOperation='source-over';c.globalAlpha=1}
const rond=(c,x,y,r,a=.5)=>{c.globalAlpha=a;c.fillStyle=OS;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.globalAlpha=1};
const trou=(c,x,y,rx,ry,a=.8,rot=0)=>{c.globalCompositeOperation='destination-out';c.globalAlpha=a;c.beginPath();c.ellipse(x,y,rx,ry,rot,0,TAU);c.fill();c.globalCompositeOperation='source-over';c.globalAlpha=1};
function squelette(c){c.lineCap='round';c.lineJoin='round';c.fillStyle=OS;c.strokeStyle=OS;
  /* omoplates, sternum : derrière, à peine visibles */
  for(const s of[1,-1]){c.save();c.scale(1,s);c.globalAlpha=.16;c.beginPath();lisse(c,[[.196,.066],[.203,.118],[.232,.112],[.268,.086],[.235,.07]]);c.fill();c.restore()}
  c.globalAlpha=.15;c.beginPath();c.roundRect(.187,-.011,.095,.022,.01);c.fill();c.globalAlpha=1;
  /* colonne : 7 cervicales, 12 dorsales, 5 lombaires */
  const V=[];for(let i=0;i<7;i++)V.push([.130+i*.0056,.0105+i*.0005,.0042]);for(let i=0;i<12;i++)V.push([.173+i*.0158,.0135+i*.0004,.0118]);for(let i=0;i<5;i++)V.push([.364+i*.0222,.0195+i*.0011,.0168]);
  V.forEach(([x,w,e],i)=>{c.globalAlpha=.5;c.beginPath();c.roundRect(x-e/2,-w,e,w*2,e*.28);c.fill();
    if(i>=7){/* pédicules (les « yeux » de la vertèbre) et apophyses */c.globalCompositeOperation='destination-out';c.globalAlpha=.5;for(const s of[1,-1]){c.beginPath();c.ellipse(x-e*.08,s*w*.52,e*.2,w*.2,0,0,TAU);c.fill()}c.globalCompositeOperation='source-over';
      c.globalAlpha=.6;c.beginPath();c.ellipse(x+e*.12,0,e*.3,w*.13,0,0,TAU);c.fill()}
    if(i>=19){c.globalAlpha=.34;for(const s of[1,-1]){c.beginPath();c.ellipse(x,s*(w+.008),e*.24,.009,0,0,TAU);c.fill()}}});c.globalAlpha=1;
  /* côtes : l'arc du dos, net, puis le retour vers le sternum, plus pâle */
  const LC=[.046,.063,.076,.086,.093,.098,.101,.102,.100,.095,.08,.058];
  for(const s of[1,-1]){c.save();c.scale(1,s);
    LC.forEach((w,i)=>{const x=.173+i*.0158;c.globalAlpha=.46;c.lineWidth=.0052;c.beginPath();c.moveTo(x,.013);c.quadraticCurveTo(x-.008,w*.6,x+.011+i*.0012,w);c.stroke();
      if(i<10){c.globalAlpha=.2;c.lineWidth=.0048;c.beginPath();c.moveTo(x+.011+i*.0012,w);c.quadraticCurveTo(x+.036+i*.001,w*.97,x+.05+i*.0015,Math.max(.02,w*.42-i*.002));c.stroke()}});
    /* clavicule */
    c.globalAlpha=.55;c.lineWidth=.0085;c.beginPath();c.moveTo(.181,.012);c.bezierCurveTo(.172,.045,.19,.08,.184,.116);c.stroke();c.restore()}
  c.globalAlpha=1;
  /* bassin et sacrum */
  c.globalAlpha=.42;c.beginPath();lisse(c,miroir([[.462,.002],[.468,.03],[.498,.016],[.518,.003]]));c.fill();c.globalAlpha=1;
  for(let i=0;i<3;i++)for(const s of[1,-1])trou(c,.474+i*.011,s*(.014-i*.003),.003,.0028,.6);
  for(const s of[1,-1]){c.save();c.scale(1,s);
    /* aile iliaque, puis l'anneau du pubis autour du trou obturateur */
    c.globalAlpha=.36;c.beginPath();lisse(c,[[.471,.022],[.451,.03],[.436,.055],[.438,.09],[.452,.108],[.473,.113],[.491,.105],[.505,.094],[.499,.07],[.491,.045],[.483,.03]]);c.fill();
    c.globalAlpha=.34;c.lineWidth=.0042;c.beginPath();c.moveTo(.45,.031);c.quadraticCurveTo(.428,.06,.44,.094);c.quadraticCurveTo(.452,.112,.474,.113);c.stroke();
    c.globalAlpha=.44;c.lineWidth=.0088;c.beginPath();c.ellipse(.5235,.039,.0165,.0205,-.25,0,TAU);c.stroke();c.globalAlpha=1;
    /* jambe : fémur, rotule, tibia, péroné */
    rond(c,.506,.088,.0155,.5);os(c,.508,.09,.522,.106,.0105,.0105,.009,.45);os(c,.523,.107,.733,.059,.0115,.017,.0094,.6);rond(c,.738,.047,.0118,.36);rond(c,.738,.07,.0118,.36);rond(c,.742,.058,.0105,.26);
    os(c,.758,.056,.926,.042,.017,.012,.0086,.6);os(c,.761,.078,.933,.058,.0062,.0072,.0036,.5);
    /* pied tourné vers l'extérieur */
    const a=.66,ux=Math.cos(a),uy=Math.sin(a),nx=-uy,ny=ux,A=[.943,.047];rond(c,A[0],A[1],.0145,.52);rond(c,.958,.029,.013,.48);
    for(let j=0;j<3;j++)rond(c,A[0]+ux*.02+nx*(j-1)*.0085,A[1]+uy*.02+ny*(j-1)*.0085,.0062,.48);
    for(let j=0;j<5;j++){const d=(j-2),bx=A[0]+ux*.03+nx*d*.0068,by=A[1]+uy*.03+ny*d*.0068,l=.034-Math.abs(d)*.002,g=j===0?1.5:1,ex=bx+ux*l+nx*d*.0036,ey=by+uy*l+ny*d*.0036;
      os(c,bx,by,ex,ey,.0036*g,.0038*g,.0023*g,.55);let px=ex+ux*.003+nx*d*.0004,py=ey+uy*.003+ny*d*.0004;for(const lp of(j===0?[.011,.008]:[.007,.0045])){const qx=px+ux*lp+nx*d*.0008,qy=py+uy*lp+ny*d*.0008;os(c,px,py,qx,qy,.0031*g,.0029*g,.002*g,.55);px=qx+ux*.0026;py=qy+uy*.0026}}
    /* bras : humérus, cubitus, radius, main paume vers le haut */
    rond(c,.198,.126,.0165,.5);os(c,.2,.128,.352,.152,.013,.0135,.0078,.62);os(c,.36,.145,.488,.16,.009,.0055,.0042,.58);os(c,.362,.159,.488,.177,.0066,.0086,.0042,.58);
    for(let i=0;i<4;i++){rond(c,.497,.1575+i*.0078,.0043,.5);rond(c,.5065,.1565+i*.008,.0044,.5)}
    for(let j=0;j<4;j++){const an=(j-1.3)*.075,ux2=Math.cos(an),uy2=Math.sin(an),k=[.82,.96,1,.9][j];let px=.514,py=.1565+j*.0083;for(const lp of[.033,.02,.013,.009]){const qx=px+ux2*lp*k,qy=py+uy2*lp*k;os(c,px,py,qx,qy,.0036,.0034,.0022,.56);px=qx+ux2*.0026;py=qy+uy2*.0026}}
    {const an=.78,ux2=Math.cos(an),uy2=Math.sin(an);let px=.508,py=.188;for(const lp of[.02,.014,.011]){const qx=px+ux2*lp,qy=py+uy2*lp;os(c,px,py,qx,qy,.004,.0037,.0024,.56);px=qx+ux2*.0026;py=qy+uy2*.0026}}
    c.restore()}
  /* crâne, de face : voûte élargie en haut, tempes, pommettes ; orbites, nez, dents avec leurs racines, mâchoire en fer à cheval */
  const VOUTE=miroir([[.0005,.012],[.007,.033],[.024,.047],[.045,.051],[.062,.0475],[.074,.0495],[.087,.049],[.096,.042],[.103,.03],[.1055,.013]]);
  c.globalAlpha=.25;c.beginPath();lisse(c,VOUTE);c.fill();c.globalAlpha=.46;c.lineWidth=.0026;c.beginPath();lisse(c,VOUTE);c.stroke();
  c.globalAlpha=.13;c.lineWidth=.0015;c.beginPath();c.moveTo(.03,-.045);c.bezierCurveTo(.037,-.016,.031,.012,.031,.045);c.moveTo(.002,0);c.bezierCurveTo(.012,.004,.02,-.004,.031,.001);c.stroke();
  /* mâchoire */
  const MACH=[[.083,.051],[.104,.0475],[.123,.034],[.134,.013],[.1355,0],[.134,-.013],[.123,-.034],[.104,-.0475],[.083,-.051],[.087,-.037],[.099,-.032],[.113,-.023],[.1205,-.011],[.1215,0],[.1205,.011],[.113,.023],[.099,.032],[.087,.037]];
  c.globalAlpha=.36;c.beginPath();lisse(c,MACH);c.fill();c.globalAlpha=.3;c.lineWidth=.002;c.beginPath();lisse(c,MACH);c.stroke();c.globalAlpha=1;
  for(const s of[1,-1]){const O=[[.058,.022],[.0615,.0335],[.0715,.0385],[.0815,.034],[.0835,.021],[.0805,.0095],[.0705,.0065],[.061,.0105]].map(p=>[p[0],p[1]*s]);
    c.globalCompositeOperation='destination-out';c.globalAlpha=.9;c.beginPath();lisse(c,O);c.fill();c.globalCompositeOperation='source-over';c.globalAlpha=.46;c.lineWidth=.0024;c.beginPath();lisse(c,O);c.stroke();
    /* pommette */c.globalAlpha=.32;c.lineWidth=.0052;c.beginPath();c.moveTo(.0855,s*.03);c.quadraticCurveTo(.093,s*.043,.083,s*.0495);c.stroke();c.globalAlpha=1}
  c.globalCompositeOperation='destination-out';c.globalAlpha=.86;c.beginPath();lisse(c,[[.079,0],[.0865,.0042],[.0945,.009],[.0985,.0045],[.0975,0],[.0985,-.0045],[.0945,-.009],[.0865,-.0042]]);c.fill();c.globalCompositeOperation='source-over';
  c.globalAlpha=.4;c.lineWidth=.0014;c.beginPath();c.moveTo(.081,0);c.lineTo(.097,0);c.stroke();
  for(let i=0;i<10;i++){const d=Math.abs(i-4.5),y=(i-4.5)*.0054,l=d<1?.0098:d<3?.0086:.0072;c.globalAlpha=.8;c.beginPath();c.roundRect(.1108-l,y-.0023,l,.0046,[.0022,.0012,.0012,.0022]);c.fill();c.beginPath();c.roundRect(.1122,y*.92-.0021,l*.84,.0042,[.0012,.0021,.0021,.0012]);c.fill()}c.globalAlpha=1}

/* le corps entier, dans une toile de L×1,03 sur L×0,47 : l'axe du corps est au milieu de la hauteur, le crâne à gauche */
const cache=new Map();
function peint(L){L=Math.round(L);if(cache.has(L))return cache.get(L);const W=L*(1+MARGE*2+.01),H=L*HAUT,pose=c=>{c.setTransform(L,0,0,L,MARGE*L,H/2)};
  const M=toile(W,H),m=M.getContext('2d');pose(m);masque(m);
  /* chairs : plus claires là où le corps est épais */
  const C=toile(W,H),c=C.getContext('2d');c.filter='blur('+(L*.03).toFixed(1)+'px)';c.drawImage(M,0,0);c.filter='none';c.globalCompositeOperation='destination-in';c.drawImage(M,0,0);
  c.globalCompositeOperation='source-in';c.fillStyle='#7fb4e6';c.fillRect(0,0,W,H);
  /* les poumons, pleins d'air, sont plus sombres ; le cœur un peu plus dense */
  c.globalCompositeOperation='destination-out';c.filter='blur('+(L*.012).toFixed(1)+'px)';pose(c);c.globalAlpha=.5;for(const s of[1,-1]){c.beginPath();c.ellipse(.262,s*.058,.062,.036,s*-.1,0,TAU);c.fill()}c.filter='none';c.globalAlpha=1;c.globalCompositeOperation='source-over';c.setTransform(1,0,0,1,0,0);
  /* le liseré de la peau */
  const R=toile(W,H),r=R.getContext('2d');r.drawImage(M,0,0);r.globalCompositeOperation='destination-out';r.filter='blur('+(L*.006).toFixed(1)+'px)';r.drawImage(M,0,0);r.filter='none';r.globalCompositeOperation='source-in';r.fillStyle='#bfe0ff';r.fillRect(0,0,W,H);
  const B=toile(W,H),b=B.getContext('2d');pose(b);squelette(b);
  const F=toile(W,H),f=F.getContext('2d');f.globalAlpha=.34;f.drawImage(C,0,0);f.globalAlpha=.75;f.drawImage(R,0,0);f.globalAlpha=1;f.filter='blur('+Math.max(.4,L*.0007).toFixed(2)+'px)';f.drawImage(B,0,0);f.filter='none';
  /* halo doux des os */
  f.globalCompositeOperation='lighter';f.globalAlpha=.22;f.filter='blur('+(L*.006).toFixed(1)+'px)';f.drawImage(B,0,0);f.filter='none';f.globalAlpha=1;f.globalCompositeOperation='source-over';
  const o={cv:F,L,W,H,ox:MARGE*L,oy:H/2};cache.set(L,o);if(cache.size>4)cache.delete(cache.keys().next().value);return o}

/* où le scanner montre chaque mal : centre, rayon de l'anneau, taille d'un intrus seul, et où ranger plusieurs intrus */
const ZONES={tete:{x:.056,y:0,r:.05,t:.066},gorge:{x:.147,y:0,r:.036,t:.05},coeur:{x:.262,y:.03,r:.045,t:.062},ventre:{x:.392,y:0,r:.062,t:.085},
  bassin:{x:.496,y:0,r:.05,t:.066},main:{x:.548,y:.176,r:.04,t:.052},jambes:{x:.69,y:0,r:.09,t:.075,deux:.062},pieds:{x:.962,y:0,r:.085,t:.07,deux:.068}};
/* place du k-ième intrus sur n dans la zone : [x, y, taille] */
function place(z,k,n){const Z=ZONES[z];if(Z.deux){if(n===1)return[Z.x,Z.deux,Z.t];const cote=k%2?-1:1,i=k>>1,m=Math.ceil(n/2),t=Math.min(Z.t,.2/m);return[Z.x+(i-(m-1)/2)*t*.95+(cote>0?0:t*.3),cote*Z.deux,t*.8]}
  if(n===1)return[Z.x,Z.y,Z.t];const t=Z.t*(n<=3?.62:.5),a=k*2.4+.6,d=Z.r*(n<=3?.52:.3+.42*(k/(n-1)));return[Z.x+Math.cos(a)*d,Z.y+Math.sin(a)*d,t]}
/* le cœur et le foyer des poumons, pour les animer par-dessus */
return{peint,ZONES,place,COEUR:[.266,.026],HAUT,MARGE}})();
