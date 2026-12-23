/* Le détecteur de mensonges : la machine. Les images (img/machine-*.webp, calculées par outils/machine.py) sont prises bien en face :
   tout ce qui vit est dessiné par-dessus, en direct : cadran, aiguilles, encre sur le papier, lampes, fumée, étincelles.
   Unités = celles de outils/machine.py : x vers la droite, y vers le haut, l'image couvre 15 x 11 autour de (0, 0). */
const MACHINE=(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a);
const CAD={x:0,y:.625,w:5,h:2.35,bande:-.195,px:0,py:-1.35,R:2.68,A:46*Math.PI/180},JAUGE={x:3.56,y:1.12,r:.53},PAP={x:0,y:-1.86,w:4.98,h:1.36},LAMPES={y:-.865,x0:-2.42,l:4.84,n:20};
const IMG={};let pretes=0;for(const n of['normal','rouge','vert']){const i=new Image();i.onload=()=>pretes++;i.src='img/machine-'+n+'.webp';IMG[n]=i}
let W=0,H=0,k=100,oy=0,c=null;
/* un ressort amorti : l'aiguille a du poids, elle dépasse un peu puis revient */
const ressort=(r,a)=>({v:0,p:0,va:0,cible:0,r,a,pas(dt){const n=Math.max(1,Math.ceil(dt/.008)),d=dt/n;for(let i=0;i<n;i++){this.va+=((this.cible-this.p)*this.r-this.va*this.a)*d;this.p+=this.va*d;if(this.p>1.06){this.p=1.06;this.va*=-.45}else if(this.p<-1.06){this.p=-1.06;this.va*=-.45}}}});
const aig=ressort(95,8.5),jp=ressort(60,9),js=ressort(60,9);
/* état voulu par le jeu */
const E={cible:0,agit:.06,pouls:72,salle:0,main:0,temps:1,sombre:0,rouge:0,vert:0,clig:0,secoue:0,course:0,echelle:'verite',vitesse:1,fumee:0,tempete:0};
const lisse={sombre:0,rouge:0,vert:0};
const X=u=>W/2+u*k,Y=v=>H/2-(v-oy)*k;

/* ---------- le papier : un tampon qui défile, trois plumes ---------- */
const papier=document.createElement('canvas'),px=papier.getContext('2d');let ppu=0,av=0,quad=0;const plume=[{y:0},{y:0},{y:0}],mainFile=[];let phase=0,notesP=[];
const LIGNES=[.27,.55,.83],PLUME=.86;/* place des trois tracés dans la hauteur, et de la pointe des plumes dans la largeur */
function taillePapier(){const p=Math.round(k);if(p===ppu)return;const vieux=papier.width>1?papier.cloneNode():null;if(vieux)vieux.getContext('2d').drawImage(papier,0,0);ppu=p;papier.width=Math.round(PAP.w*p);papier.height=Math.round(PAP.h*p);if(vieux)px.drawImage(vieux,0,0,papier.width,papier.height);for(const q of plume)q.y=0}
function quadrille(x0,x1){const h=papier.height,pas=ppu*.125;px.lineWidth=Math.max(1,ppu*.007);for(let i=Math.floor((x0+quad)/pas);i<=Math.ceil((x1+quad)/pas);i++){const x=i*pas-quad;if(x<x0-1||x>x1+1)continue;px.strokeStyle=i%4?'rgba(150,84,60,.13)':'rgba(150,84,60,.3)';px.beginPath();px.moveTo(x,0);px.lineTo(x,h);px.stroke()}
  for(let j=0;j*pas<h;j++){px.strokeStyle=j%4?'rgba(150,84,60,.13)':'rgba(150,84,60,.3)';px.beginPath();px.moveTo(x0,j*pas);px.lineTo(x1,j*pas);px.stroke()}}
/* un battement : la petite bosse, le pic, le creux, la bosse de repos */
const battement=f=>{const g=(m,s,a)=>a*Math.exp(-((f-m)**2)/(2*s*s));return g(.18,.028,.16)+g(.285,.011,-.2)+g(.315,.013,1)+g(.35,.015,-.34)+g(.55,.045,.27)};
function defile(dt){const vit=ppu*.62*E.vitesse;av+=vit*dt;const dx=Math.floor(av);const h=papier.height,w=papier.width,xp=w*PLUME;
  const n=Math.max(1,dx);if(dx>0){av-=dx;quad+=dx;px.globalCompositeOperation='copy';px.drawImage(papier,-dx,0);px.globalCompositeOperation='source-over';px.clearRect(w-dx,0,dx,h);quadrille(w-dx-1,w);for(const m of notesP)m.x-=dx}
  const pas=Math.max(1,Math.min(8,Math.ceil(n/3)));let ax=xp-dx;px.lineCap='round';px.lineJoin='round';
  for(let i=1;i<=pas;i++){const x=xp-dx+dx*i/pas,d=dt/pas;const avant=phase;phase+=d*E.pouls/60;if(Math.floor(phase)!==Math.floor(avant))API.surBattement&&API.surBattement(E.pouls);
    const am=E.agit,bruit=(q)=>Math.sin(phase*q*7.3+q)*.5+Math.sin(phase*q*13.7+2*q)*.35+(Math.random()-.5)*.5;
    let vMain=mainFile.length?mainFile.shift()/60:null;if(vMain===null)vMain=E.main*bruit(3.1)*.8;
    const cib=[-battement(phase%1)*(.75+am*.5)+bruit(.6)*am*.18,clamp(vMain*.9+bruit(2.2)*am*.55+Math.sin(phase*1.3)*.05,-1.05,1.05),clamp(-E.salle*.85+bruit(1.4)*am*.6+Math.sin(phase*.8)*.05,-1.05,1.05)];
    cib.forEach((v0,j)=>{const v=clamp(v0*(1+E.tempete*.5)+E.tempete*(Math.sin(phase*(19+j*5)+j)*.5+(Math.random()-.5)*1.3),-1.25,1.25),p=plume[j],y0=h*LIGNES[j],a=h*(j?.115:.17),av_=p.y||y0;p.y=y0+v*a;px.strokeStyle=['#1c1a22','#8d1b14','#17408a'][j];px.lineWidth=ppu*.017;px.beginPath();px.moveTo(ax,av_);px.lineTo(x,p.y);px.stroke()});ax=x}
  notesP=notesP.filter(m=>m.x>-ppu*4)}
/* une annotation tapée à la machine, qui part avec le papier */
function annote(t,rouge){if(!ppu)return;const w=papier.width;if(notesP.some(m=>m.x+m.l>w*.72))return;const z=ppu*.165;px.font=`${z}px "Special Elite",monospace`;const l=px.measureText(t).width,x=Math.min(w*PLUME-l-ppu*.06,w*.74);px.save();px.fillStyle='rgba(232,219,184,.86)';px.fillRect(x-ppu*.05,papier.height*.018,l+ppu*.1,z*1.12);px.fillStyle=rouge?'#a01c14':'#2a2018';px.textBaseline='top';px.fillText(t,x,papier.height*.03);px.restore();notesP.push({x,l})}

/* ---------- le cadran ---------- */
const cadrans=new Map();
function cadran(){const cle=E.echelle+'/'+k.toFixed(1);if(cadrans.has(cle))return cadrans.get(cle);if(cadrans.size>6)cadrans.clear();
  const w=Math.round(CAD.w*k),h=Math.round(CAD.h*k),cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d'),ox=w/2+(CAD.px-CAD.x)*k,oY=h/2-(CAD.py-CAD.y)*k,R=CAD.R*k,ang=t=>-Math.PI/2+t*CAD.A;
  const arc=(a,b,r,l,col)=>{x.strokeStyle=col;x.lineWidth=l*k;x.beginPath();x.arc(ox,oY,r*R,ang(a),ang(b));x.stroke()},trait=(t,r0,r1,l)=>{const a=ang(t);x.strokeStyle='#241a10';x.lineWidth=l*k;x.beginPath();x.moveTo(ox+Math.cos(a)*r0*R,oY+Math.sin(a)*r0*R);x.lineTo(ox+Math.cos(a)*r1*R,oY+Math.sin(a)*r1*R);x.stroke()};
  const mot=(t,u,v,z,col,rot=0,f='"Bebas Neue"')=>{x.save();x.translate(w/2+(u-CAD.x)*k,h/2-(v-CAD.y)*k);x.rotate(rot);x.font=`${z*k}px ${f},sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillStyle=col;x.fillText(t,0,0);x.restore()};
  if(E.echelle==='verite'){arc(-1,-.34,.952,.13,'#2f7d45');arc(-.32,.32,.952,.13,'#c99326');arc(.34,1,.952,.13,'#b3261c');arc(-1.01,1.01,.918,.014,'#241a10');for(let i=-20;i<=20;i++)trait(i/20,.918,i%5?.885:.858,i%5?.013:.026);
    mot('VÉRITÉ',-1.72,1.42,.42,'#1f6a37');mot('MENSONGE',1.62,1.42,.42,'#a8211a');mot('DOUTE',0,.86,.2,'#5a3f16')}
  else if(E.echelle.startsWith('n')){const n=+E.echelle.slice(1);arc(-1.01,1.01,.952,.05,'#1d56b8');for(let i=0;i<=n;i++){const t=-1+2*i/n,a=ang(t),r=.845*R;trait(t,.965,.9,.028);x.save();x.translate(ox+Math.cos(a)*r,oY+Math.sin(a)*r);x.font=`${(n>9?.27:.33)*k}px "Bebas Neue",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#241a10';x.fillText(String(i),0,0);x.restore()}
    mot('COMBIEN ONT RÉPONDU OUI ?',0,1.62,.2,'#1d4a96')}
  cadrans.set(cle,cv);return cv}
function aiguille(ox,oy_,R,t,A,l,col,ep){const a=-Math.PI/2+t*A,dx=Math.cos(a),dy=Math.sin(a);const lame=(ex,ey,al,cc)=>{c.globalAlpha=al;c.fillStyle=cc;c.beginPath();c.moveTo(ox+ex-dy*ep,oy_+ey+dx*ep);c.lineTo(ox+ex+dx*R*l,oy_+ey+dy*R*l);c.lineTo(ox+ex+dy*ep,oy_+ey-dx*ep);c.closePath();c.fill()};
  lame(k*.05,k*.07,.28,'#2a1605');lame(0,0,1,col);c.globalAlpha=.6;c.strokeStyle='#ff7a60';c.lineWidth=ep*.3;c.beginPath();c.moveTo(ox-dy*ep*.35,oy_+dx*ep*.35);c.lineTo(ox+dx*R*l*.97,oy_+dy*R*l*.97);c.stroke();c.globalAlpha=1}

/* ---------- fumée et étincelles ---------- */
let bouffees=[],eclats=[];const tache=document.createElement('canvas');tache.width=tache.height=128;{const g=tache.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(206,196,178,.6)');q.addColorStop(.5,'rgba(196,186,168,.24)');q.addColorStop(1,'rgba(190,180,162,0)');g.fillStyle=q;g.fillRect(0,0,128,128)}
const halo=(col)=>{const h=document.createElement('canvas');h.width=h.height=128;const g=h.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,col+'ff');q.addColorStop(.18,col+'b0');q.addColorStop(.5,col+'30');q.addColorStop(1,col+'00');g.fillStyle=q;g.fillRect(0,0,128,128);return h},HA=halo('#ffab3d'),HR=halo('#ff3a24'),HV=halo('#46ff8c');
const pose=(h,u,v,r,al)=>{if(al<=.01)return;c.globalAlpha=al;c.drawImage(h,X(u)-r*k,Y(v)-r*k,2*r*k,2*r*k)};
function etincelles(n=46){for(let i=0;i<n;i++){const g=Math.random()<.5?-1:1,a=rnd(.2,2.9);eclats.push({x:g*rnd(2.4,4.2),y:rnd(-.6,2),vx:Math.cos(a)*rnd(1.5,6),vy:Math.sin(a)*rnd(2,7),v:rnd(.4,1.1),t:0})}}

/* ---------- dessin ---------- */
function dessine(ctx,T,dt){c=ctx;for(const n of['sombre','rouge','vert'])lisse[n]+=(E[n]-lisse[n])*(1-Math.exp(-dt*(n==='sombre'?4:9)));
  taillePapier();
  /* l'aiguille : la cible, plus un frisson dont la force dépend de l'agitation */
  aig.cible=clamp(E.cible+E.agit*(Math.sin(T*7.1)*.5+Math.sin(T*12.7+1)*.3+Math.sin(T*3.3+2)*.45+(Math.random()-.5)*.5),-1.05,1.05);aig.pas(dt);jp.cible=clamp((E.pouls-100)/60,-1,1)+Math.sin(T*9)*.015;jp.pas(dt);js.cible=clamp(E.salle,-1,1);js.pas(dt);if(E.vitesse>0)defile(dt);
  const sx=E.secoue?rnd(-1,1)*E.secoue*k*.05:0,sy=E.secoue?rnd(-1,1)*E.secoue*k*.05:0;c.save();c.translate(sx,sy);
  c.fillStyle='#0b0907';c.fillRect(-9,-9,W+18,H+18);const iw=15*k,ih=11*k,ix=X(-7.5),iy=Y(5.5);if(IMG.normal.complete&&IMG.normal.naturalWidth)c.drawImage(IMG.normal,ix,iy,iw,ih);
  for(const n of['rouge','vert'])if(lisse[n]>.01&&IMG[n].complete&&IMG[n].naturalWidth){c.globalAlpha=Math.min(1,lisse[n]);c.drawImage(IMG[n],ix,iy,iw,ih);c.globalAlpha=1}
  if(W>iw){for(const s of[0,1]){const a=s?X(7.5):X(-7.5),g=c.createLinearGradient(a,0,a+(s?-1:1)*k*1.6,0);g.addColorStop(0,'rgba(11,9,7,1)');g.addColorStop(1,'rgba(11,9,7,0)');c.fillStyle=g;c.fillRect(s?a-k*1.6:a-1,0,k*1.6+1,H)}}
  /* la pièce s'assombrit, la machine reste seule dans la lumière */
  if(lisse.sombre>.01){const g=c.createRadialGradient(X(0),Y(.3),k*1.6,X(0),Y(.1),k*6.4);g.addColorStop(0,'rgba(5,4,6,0)');g.addColorStop(.45,`rgba(5,4,6,${.42*lisse.sombre})`);g.addColorStop(1,`rgba(5,4,6,${.96*lisse.sombre})`);c.fillStyle=g;c.fillRect(-9,-9,W+18,H+18)}
  /* cadran */
  const x0=X(CAD.x-CAD.w/2),y0=Y(CAD.y+CAD.h/2),cw=CAD.w*k,ch=CAD.h*k;c.save();c.beginPath();c.roundRect(x0,y0,cw,Y(CAD.bande)-y0,[k*.1,k*.1,0,0]);c.clip();c.globalCompositeOperation='multiply';c.drawImage(cadran(),x0,y0,cw,ch);c.globalCompositeOperation='source-over';
  aiguille(X(CAD.px),Y(CAD.py),CAD.R*k,aig.p,CAD.A,.985,'#8a0f0a',k*.055);
  /* le reflet de la vitre */
  const g=c.createLinearGradient(x0,y0,x0+cw*.55,y0+ch);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(.3,'rgba(255,255,255,.05)');g.addColorStop(.31,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x0,y0,cw,ch);
  const o=c.createLinearGradient(0,y0,0,y0+k*.3);o.addColorStop(0,'rgba(30,16,4,.5)');o.addColorStop(1,'rgba(30,16,4,0)');c.fillStyle=o;c.fillRect(x0,y0,cw,k*.3);c.restore();
  /* jauges du pouls et de la salle */
  for(const s of[-1,1]){const jx=X(s*JAUGE.x),jy=Y(JAUGE.y-.08),r=JAUGE.r*k;c.save();c.beginPath();c.arc(jx,Y(JAUGE.y),r,0,TAU);c.clip();c.strokeStyle='rgba(40,26,12,.85)';for(let i=0;i<=8;i++){const a=-Math.PI/2+(-1+i/4)*2.1;c.lineWidth=k*(i%4?.012:.022);c.beginPath();c.moveTo(jx+Math.cos(a)*r*.88,jy+Math.sin(a)*r*.88);c.lineTo(jx+Math.cos(a)*r*.72,jy+Math.sin(a)*r*.72);c.stroke()}
    c.lineWidth=k*.045;c.strokeStyle='#b3261c';c.beginPath();c.arc(jx,jy,r*.8,-Math.PI/2+.95,-Math.PI/2+2.1);c.stroke();if(s>0){c.strokeStyle='#2f7d45';c.beginPath();c.arc(jx,jy,r*.8,-Math.PI/2-2.1,-Math.PI/2-.95);c.stroke()}
    if(s<0){c.font=`${k*.2}px "Bebas Neue",sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#3a2814';c.fillText(Math.round(E.pouls),jx,jy+r*.55)}
    aiguille(jx,jy,r,s<0?jp.p:js.p,2.1,.78,'#1a120c',k*.022);c.fillStyle='#14100c';c.beginPath();c.arc(jx,jy,k*.075,0,TAU);c.fill();c.restore()}
  /* papier et plumes */
  const pxx=X(PAP.x-PAP.w/2),pyy=Y(PAP.y+PAP.h/2),pw=PAP.w*k,ph=PAP.h*k;c.globalCompositeOperation='multiply';c.drawImage(papier,pxx,pyy,pw,ph);c.globalCompositeOperation='source-over';
  for(const p of plume){if(!p.y)continue;const ax=pxx+pw*PLUME,ay=pyy+p.y*ph/papier.height,bx=pxx+pw+k*.02,by=pyy+ph/2+(ay-pyy-ph/2)*.55;c.lineCap='round';c.strokeStyle='rgba(30,18,6,.28)';c.lineWidth=k*.04;c.beginPath();c.moveTo(ax+k*.05,ay+k*.06);c.lineTo(bx,by+k*.07);c.stroke();c.strokeStyle='#3a3f44';c.lineWidth=k*.04;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();c.strokeStyle='#c4cbd0';c.lineWidth=k*.012;c.beginPath();c.moveTo(ax,ay-k*.008);c.lineTo(bx,by-k*.008);c.stroke();c.fillStyle='#17120d';c.beginPath();c.arc(ax,ay,k*.028,0,TAU);c.fill()}
  /* lampes : le temps qui reste, ou un chenillard */
  c.globalCompositeOperation='lighter';for(let i=0;i<LAMPES.n;i++){const u=LAMPES.x0+LAMPES.l*i/(LAMPES.n-1),on=E.course?((i+Math.floor(T*E.course))%4<2?1:.05):clamp(E.temps*LAMPES.n-i,0,1);pose(HA,u,LAMPES.y+.02,.17,on*.95)}
  const cl=E.clig?(.5+.5*Math.sin(T*E.clig)):0;pose(HV,-3.56,-.14,.5,Math.max(lisse.vert,cl*.9));pose(HR,3.56,-.14,.5,Math.max(lisse.rouge,(1-cl)*(E.clig?.9:0)));
  if(E.clig){pose(HV,-3.56,2.35,1.3,cl*.75);pose(HR,3.56,2.35,1.3,(1-cl)*.75)}
  if(lisse.rouge>.05)pose(HR,3.56,2.35,1.7+.3*Math.sin(T*9),lisse.rouge*.8);if(lisse.vert>.05)pose(HV,-3.56,2.35,1.7,lisse.vert*.7);c.globalCompositeOperation='source-over';c.globalAlpha=1;
  /* fumée, étincelles */
  if(E.fumee&&Math.random()<dt*34*E.fumee){const g=Math.random()<.5?-1:1,h=Math.random()<.55;bouffees.push(h?{x:g*rnd(4.2,4.5),y:rnd(-1,1.6),r:rnd(.25,.5),t:0,v:rnd(.6,1.2),d:g*rnd(.1,.5)}:{x:rnd(-3.6,3.6),y:rnd(1.9,2.2),r:rnd(.3,.55),t:0,v:rnd(.4,.9),d:rnd(-.4,.4)})};
  bouffees=bouffees.filter(b=>(b.t+=dt)<2.6);for(const b of bouffees){const q=b.t/2.6;pose(tache,b.x+b.d*b.t,b.y+b.v*b.t,b.r*(1.5+q*3),.42*Math.sin(Math.PI*Math.min(1,q*1.05)))}c.globalAlpha=1;
  eclats=eclats.filter(e=>(e.t+=dt)<e.v);c.globalCompositeOperation='lighter';c.lineCap='round';for(const e of eclats){e.vy-=11*dt;const nx=e.x+e.vx*dt,ny=e.y+e.vy*dt;c.globalAlpha=1-e.t/e.v;c.strokeStyle=e.t<e.v*.4?'#fff2c4':'#ff9a3a';c.lineWidth=k*.022;c.beginPath();c.moveTo(X(e.x),Y(e.y));c.lineTo(X(nx+e.vx*.02),Y(ny+e.vy*.02));c.stroke();e.x=nx;e.y=ny}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';c.restore()}
function taille(w,h,unitesH=8.3,haut=0){W=w;H=h;k=Math.max(Math.min(h/unitesH,w/9.4),h/11);oy=haut}
const API={E,dessine,taille,annote,etincelles,X,Y,get k(){return k},get pret(){return pretes>=1},aig,main:L=>{for(const v of L)mainFile.push(clamp(+v||0,-99,99));if(mainFile.length>50)mainFile.splice(0,mainFile.length-50)},surBattement:null,refait(){cadrans.clear()},vide(){px.clearRect(0,0,papier.width,papier.height);quadrille(0,papier.width);notesP=[]}};
return API})();
