/* Tu préfères ? : le décor.
   Deux plateaux peints flottent au-dessus de la campagne. Quand ils s'écartent, on voit les nuages et les champs loin dessous.
   Repère : le sol est le plan y = 0 vu de dessus, 10 unités sur le petit côté de l'image (environ 25 cm l'unité),
   x vers la droite, z vers le bas de l'image. Le plan du sol ne bouge jamais à l'écran : seul le point de vue se promène,
   ce qui fait glisser les parois et les nuages et donne la profondeur. Le jeu ne voit pas les joueurs. */
'use strict';
const T=THREE,TAU=Math.PI*2,$=i=>document.getElementById(i);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,lisse=t=>{t=clamp(t);return t*t*(3-2*t)};
const rnd=(a=1,b=0)=>b+Math.random()*(a-b),ent=n=>Math.floor(Math.random()*n),un=L=>L[ent(L.length)];
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=ent(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const graine=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rebond=t=>{t=clamp(t);const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
T.ColorManagement.legacyMode=false;

const COUL={a:'#ee5536',aClair:'#ff9a78',aSombre:'#96301c',b:'#2a5fe0',bClair:'#86abff',bSombre:'#163889',creme:'#fff3d6',nuit:'#121933',or:'#ffc53d'};
/* HAUT : hauteur du point de vue ; RP, RN : rayon du médaillon et de son encoche ; PROF : épaisseur des plateaux ;
   PX : finesse des textes peints (points par unité) ; DG : distance de la campagne ; LX, LZ : taille d'un plateau */
const HAUT=11,RP=1,RN=1.06,PROF=3.4,PX=150,DG=110,LX=12,LZ=11;
const V={hx:8.9,hz:5,gmax:2,xi:.62,xo:7,deux:1};
const D={t:0,gap:0,choc:0,guide:0,calme:1,pl:[],nuages:[],anims:[],dx:0,dz:0};
let R=null,CAM=null,SC=null,ppx=1;

const toile=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(2,Math.round(w));c.height=Math.max(2,Math.round(h));return c};
function texDe(c,o={}){const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;if(o.rep)t.wrapS=t.wrapT=o.rep;if(o.pre)t.premultiplyAlpha=true;return t}
const peint=(map,o={})=>new T.MeshBasicMaterial(Object.assign({map,transparent:true,depthWrite:false,toneMapped:false,premultipliedAlpha:true},o));

/* ---------- petites animations : anime(objet, clé, valeur, durée, courbe, retard) ---------- */
const COURBE={lin:t=>t,doux:lisse,sort:t=>1-Math.pow(1-t,3),entre:t=>t*t*t,rebond};
function anime(o,k,v,d=.5,c='doux',r=0,fin){D.anims=D.anims.filter(a=>a.o!==o||a.k!==k);if(d<=0&&r<=0){o[k]=v;if(fin)fin();return}D.anims.push({o,k,v,d:Math.max(d,.001),c:COURBE[c]||c,r,t:0,de:null,fin})}
function majAnims(dt){for(const a of D.anims){if(a.r>0){a.r-=dt;continue}if(a.de==null)a.de=a.o[a.k];a.t+=dt;const u=clamp(a.t/a.d);a.o[a.k]=a.de+(a.v-a.de)*a.c(u);if(u>=1){a.fini=1;if(a.fin)a.fin()}}D.anims=D.anims.filter(a=>!a.fini)}

/* ---------- textures peintes ---------- */
function peintTuile(base,clair){const N=1024,c=toile(N,N),x=c.getContext('2d'),r=graine(7);x.fillStyle=base;x.fillRect(0,0,N,N);
  /* chevrons ton sur ton, pointe vers l'extérieur de l'image */
  x.globalAlpha=.085;x.strokeStyle=clair;x.lineWidth=46;x.lineJoin='miter';x.miterLimit=8;
  for(let i=-2;i<5;i++){const X=i*256+40;x.beginPath();x.moveTo(X,-40);x.lineTo(X+270,512);x.lineTo(X,N+40);x.stroke()}
  /* grain de peinture de sol */
  x.globalAlpha=1;for(let i=0;i<26000;i++){x.fillStyle=r()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.045)';const s=1+r()*2.2;x.fillRect(r()*N,r()*N,s,s)}
  for(let i=0;i<70;i++){x.strokeStyle=r()<.5?'rgba(255,255,255,.03)':'rgba(0,0,0,.035)';x.lineWidth=1+r()*2;const y=r()*N,X=r()*N;x.beginPath();x.moveTo(X,y);x.lineTo(X+80+r()*260,y+(r()-.5)*8);x.stroke()}
  return c}
function peintDessus(sens,base,clair){const c=toile(LX*100,LZ*200),x=c.getContext('2d'),cy=LZ*100;
  if(sens<0){x.translate(c.width,0);x.scale(-1,1)}
  x.fillStyle=x.createPattern(peintTuile(base,clair),'repeat');x.fillRect(0,0,c.width,c.height);
  const g=x.createRadialGradient(0,cy,80,0,cy,1250);g.addColorStop(0,'rgba(255,255,255,.09)');g.addColorStop(.6,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.12)');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);
  const bord=d=>{const r=(RN+d)*100,X=d*100,a=Math.asin(Math.min(1,X/r));x.beginPath();x.moveTo(X,0);x.lineTo(X,cy-Math.cos(a)*r);x.arc(0,cy,r,-Math.PI/2+a,Math.PI/2-a);x.lineTo(X,c.height)};
  /* une ombre douce sous le filet, le filet crème, un trait fin, puis l'arête claire du bord */
  x.lineJoin='round';bord(.27);x.lineWidth=9;x.strokeStyle='rgba(0,0,0,.16)';x.stroke();
  bord(.25);x.lineWidth=7.5;x.strokeStyle=COUL.creme;x.stroke();
  bord(.4);x.lineWidth=2.4;x.strokeStyle='rgba(255,243,214,.6)';x.stroke();
  bord(0);x.lineWidth=11;x.strokeStyle=clair;x.stroke();
  return c}
/* le repère « tous sur la ligne » : une lueur le long du bord et des chevrons qui la montrent */
function peintGuide(sens){const c=toile(LX*50,LZ*100),x=c.getContext('2d');if(sens<0){x.translate(c.width,0);x.scale(-1,1)}
  const g=x.createLinearGradient(0,0,95,0);g.addColorStop(0,'rgba(255,243,214,.95)');g.addColorStop(.35,'rgba(255,243,214,.5)');g.addColorStop(1,'rgba(255,243,214,0)');x.fillStyle=g;x.fillRect(0,0,95,c.height);
  x.strokeStyle='rgba(255,243,214,.95)';x.lineWidth=9;x.lineCap='round';x.lineJoin='round';
  for(let y=30;y<c.height;y+=60)for(let k=0;k<3;k++){if(Math.abs(y-c.height/2)<RN*50+30)continue;const X=118+k*26;x.globalAlpha=1-k*.3;x.beginPath();x.moveTo(X+14,y-15);x.lineTo(X,y);x.lineTo(X+14,y+15);x.stroke()}
  return c}
function peintParoi(teinte){const W=512,H=1024,c=toile(W,H),x=c.getContext('2d'),r=graine(5);
  const P=['#9a7757','#7f6148','#b08a62','#6c5340','#94765a','#5e4939','#b9956c','#765b46','#a48363'];let y=0;
  while(y<H){const e=16+r()*64;x.fillStyle=P[r()*P.length|0];x.fillRect(0,y,W,e+1);x.fillStyle='rgba(40,28,20,.34)';const f=1+(r()*3|0),ph=r()*TAU;for(let X=0;X<W;X+=4)x.fillRect(X,y+Math.sin(X/W*TAU*f+ph)*2.4,4,2.2);y+=e}
  for(let i=0;i<9000;i++){x.fillStyle=r()<.5?'rgba(255,240,220,.07)':'rgba(30,20,15,.09)';x.fillRect(r()*W,r()*H,1+r()*3,1+r()*2)}
  for(let i=0;i<30;i++){let X=r()*W,Y=r()*880;x.strokeStyle='rgba(35,24,18,.5)';x.lineWidth=1+r()*1.6;x.beginPath();x.moveTo(X,Y);for(let k=0;k<6;k++){X+=(r()-.5)*14;Y+=10+r()*30;x.lineTo(X,Y)}x.stroke()}
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(14,18,40,0)');g.addColorStop(.4,'rgba(14,18,40,.42)');g.addColorStop(1,'rgba(14,18,40,.93)');x.fillStyle=g;x.fillRect(0,0,W,H);
  /* la tranche peinte du plateau, puis son ombre sur la roche */
  x.fillStyle=teinte;x.fillRect(0,0,W,58);x.fillStyle='rgba(255,255,255,.22)';x.fillRect(0,0,W,5);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,50,W,8);const o=x.createLinearGradient(0,58,0,130);o.addColorStop(0,'rgba(0,0,0,.6)');o.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=o;x.fillRect(0,58,W,72);
  /* dessous déchiqueté */
  x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(0,H);for(let X=0;X<=W;X+=6){const u=X/W*TAU;x.lineTo(X,H-70-38*Math.sin(u*3+1)-30*Math.sin(u*7+2)-22*Math.sin(u*13)-16*Math.abs(Math.sin(u*23+.5)))}x.lineTo(W,H);x.fill();
  return c}
/* la campagne vue de très haut : bocage, forêts, rivière, routes, village, ombres de nuages, brume */
function peintSol(){const N=2048,c=toile(N,N),x=c.getContext('2d'),r=graine(42);x.fillStyle='#86a85a';x.fillRect(0,0,N,N);
  const CH=['#8fb25e','#a4c268','#6f9a4c','#c9c77a','#e3d98a','#d9c06a','#b89a62','#a08556','#7aa84f','#5f8f48','#cfd58c','#a8b86a','#e8e2a0','#86a85a','#93b866','#d4b877'];
  const parc=(X,Y,W,H,n)=>{if(n>0&&(W>170||H>170||(r()<.45&&W>80&&H>80))){const k=.3+r()*.4;if(W>H){parc(X,Y,W*k,H,n-1);parc(X+W*k,Y,W*(1-k),H,n-1)}else{parc(X,Y,W,H*k,n-1);parc(X,Y+H*k,W,H*(1-k),n-1)}return}
    x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.fillStyle=CH[r()*CH.length|0];x.fillRect(X,Y,W,H);
    if(r()<.8){x.strokeStyle=r()<.5?'rgba(255,255,220,.16)':'rgba(40,50,20,.15)';x.lineWidth=1.3;const pas=4+r()*5;x.translate(X+W/2,Y+H/2);x.rotate((r()<.5?0:Math.PI/2)+(r()-.5)*.25);for(let k=-260;k<260;k+=pas){x.beginPath();x.moveTo(-360,k);x.lineTo(360,k);x.stroke()}}
    x.restore();x.strokeStyle='rgba(45,72,35,.6)';x.lineWidth=2.4;x.strokeRect(X,Y,W,H)};
  x.save();x.translate(N/2,N/2);x.rotate(.33);x.translate(-N*.8,-N*.8);parc(0,0,N*1.6,N*1.6,9);x.restore();
  /* forêts */
  for(let i=0;i<16;i++){const fx=r()*N,fy=r()*N,n=50+r()*130|0,e=50+r()*110;for(let k=0;k<n;k++){const a=r()*TAU,d=Math.sqrt(r())*e;x.fillStyle=['#3f6b34','#35602e','#4a7a3c','#2e5629'][r()*4|0];x.beginPath();x.arc(fx+Math.cos(a)*d*1.4,fy+Math.sin(a)*d,5+r()*9,0,TAU);x.fill()}}
  /* rivière bordée d'arbres */
  const riv=()=>{x.beginPath();x.moveTo(-40,N*.22);x.bezierCurveTo(N*.3,N*.02,N*.32,N*.55,N*.55,N*.5);x.bezierCurveTo(N*.8,N*.44,N*.72,N*.9,N+40,N*.82)};
  x.lineCap='round';riv();x.strokeStyle='#3f6b34';x.lineWidth=46;x.stroke();riv();x.strokeStyle='#5fa3c4';x.lineWidth=28;x.stroke();riv();x.strokeStyle='rgba(190,230,245,.55)';x.lineWidth=9;x.stroke();
  /* routes et village */
  const route=(p,l)=>{x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=4)x.quadraticCurveTo(p[i],p[i+1],p[i+2],p[i+3]);x.strokeStyle='#ece4cc';x.lineWidth=l;x.stroke()};
  route([-20,N*.62,N*.3,N*.7,N*.5,N*.3,N*.8,N*.05,N+20,N*.2],5.5);route([N*.5,N*.3,N*.6,N*.6,N*.42,N+20],4.5);route([N*.12,-20,N*.2,N*.4,N*.5,N*.3],4);route([N*.5,N*.3,N*.75,N*.38,N+20,N*.56],4);
  for(let i=0;i<150;i++){const a=r()*TAU,d=Math.pow(r(),.7)*150,w=6+r()*7,h=5+r()*6;x.save();x.translate(N*.5+Math.cos(a)*d*1.3,N*.3+Math.sin(a)*d);x.rotate(r()*TAU);x.fillStyle='rgba(30,30,20,.3)';x.fillRect(-w/2+2,-h/2+2,w,h);x.fillStyle=['#c9694a','#d98a5a','#ece4d6','#b5553c','#8d939a','#e0a070'][r()*6|0];x.fillRect(-w/2,-h/2,w,h);x.restore()}
  /* ombres des nuages, puis la brume de l'altitude */
  for(let i=0;i<12;i++){const X=r()*N,Y=r()*N,e=90+r()*170,g=x.createRadialGradient(X,Y,0,X,Y,e);g.addColorStop(0,'rgba(20,35,60,.3)');g.addColorStop(.6,'rgba(20,35,60,.22)');g.addColorStop(1,'rgba(20,35,60,0)');x.fillStyle=g;x.save();x.translate(X,Y);x.scale(1.5,1);x.translate(-X,-Y);x.fillRect(X-e,Y-e,2*e,2*e);x.restore()}
  x.fillStyle='rgba(150,198,238,.3)';x.fillRect(0,0,N,N);return c}
function peintNuage(s){const N=512,c=toile(N,N),x=c.getContext('2d'),r=graine(s),P=[],n=24+r()*16|0,al=r()*TAU,ell=.45+r()*.35;
  for(let i=0;i<n;i++){const a=r()*TAU,d=Math.sqrt(r())*150,u=Math.cos(a)*d,v=Math.sin(a)*d*ell;P.push([N/2+u*Math.cos(al)-v*Math.sin(al),N/2+u*Math.sin(al)+v*Math.cos(al),30+r()*52*(1-d/200)])}
  const bouf=(dx,dy,c0,c1,k)=>{for(const[px,py,R]of P){const g=x.createRadialGradient(px+dx,py+dy,0,px+dx,py+dy,R*k);g.addColorStop(0,c0);g.addColorStop(.5,c0);g.addColorStop(1,c1);x.fillStyle=g;x.beginPath();x.arc(px+dx,py+dy,R*k,0,TAU);x.fill()}};
  bouf(9,11,'rgba(146,170,206,.5)','rgba(146,170,206,0)',1.1);bouf(0,0,'rgba(255,255,255,.92)','rgba(255,255,255,0)',1);return c}
function peintPoint(){const c=toile(64,64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.4,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c}
function peintOmbre(){const c=toile(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,62);g.addColorStop(0,'rgba(4,6,24,.62)');g.addColorStop(.62,'rgba(4,6,24,.5)');g.addColorStop(1,'rgba(4,6,24,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return c}
function peintCiel(){const c=toile(256,128),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#bfe0ff');g.addColorStop(.45,'#f4f8ff');g.addColorStop(.52,'#d9c9a8');g.addColorStop(1,'#4a3c30');x.fillStyle=g;x.fillRect(0,0,256,128);
  const s=x.createRadialGradient(70,26,0,70,26,34);s.addColorStop(0,'rgba(255,250,235,1)');s.addColorStop(1,'rgba(255,250,235,0)');x.fillStyle=s;x.fillRect(0,0,256,128);return c}

/* ---------- textes peints sur les plateaux ---------- */
const INSEC=s=>String(s).replace(/ ([?!:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
/* coupe en lignes équilibrées : le moins de lignes possible, puis la largeur la plus courte qui garde ce nombre */
function lignes(x,mots,l){const L=[];let c='';for(const m of mots){const e=c?c+' '+m:m;if(c&&x.measureText(e).width>l){L.push(c);c=m}else c=e}if(c)L.push(c);return L}
function coupe(x,txt,l){const mots=INSEC(txt).split(' ');let L=lignes(x,mots,l);if(L.length>1){let a=l*.45,b=l;for(let i=0;i<9;i++){const m=(a+b)/2;lignes(x,mots,m).length<=L.length?b=m:a=m}L=lignes(x,mots,b)}return L}
/* écrit un texte centré, le plus gros possible, dans la toile entière */
function ecris(c,txt,o={}){const x=c.getContext('2d'),W=c.width,H=c.height,m=o.marge||10,pol=o.pol||'700 SZpx "Barlow Condensed","Arial Narrow",sans-serif',il=o.il||1.02;x.clearRect(0,0,W,H);if(!txt)return 0;
  let a=o.min||34,b=o.max||PX,L=[],sz=a;const tient=s=>{x.font=pol.replace('SZ',s);const l=coupe(x,txt,W-2*m);return l.length*s*il<=H-2*m&&l.every(t=>x.measureText(t).width<=W-2*m)?l:null};
  L=tient(a)||(x.font=pol.replace('SZ',a),coupe(x,txt,W-2*m));for(let i=0;i<8;i++){const s=(a+b)/2,l=tient(s);if(l){a=s;L=l}else b=s}sz=a;x.font=pol.replace('SZ',sz);
  x.textAlign='center';x.textBaseline='middle';const y0=H/2-(L.length-1)*sz*il/2+sz*.04;
  x.fillStyle=o.ombre||'rgba(0,0,0,.3)';L.forEach((t,i)=>x.fillText(t,W/2+sz*.035,y0+i*sz*il+sz*.07));
  x.fillStyle=o.coul||COUL.creme;L.forEach((t,i)=>x.fillText(t,W/2,y0+i*sz*il));return sz}

/* ---------- pictogrammes (Fluent Emoji de Microsoft, fichiers ico/<nom>.svg) ---------- */
const ICO={};
function charge(nom){if(!ICO[nom])ICO[nom]=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src='ico/'+nom+'.svg'});return ICO[nom]}

/* ---------- un plateau ---------- */
const geoPlan=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
function plateau(sens){const P={sens,g:new T.Group(),eclat:0,guide:0},cl=sens<0?[COUL.a,COUL.aClair,COUL.aSombre]:[COUL.b,COUL.bClair,COUL.bSombre];
  const S=new T.Shape();S.moveTo(0,-LZ);S.lineTo(sens*LX,-LZ);S.lineTo(sens*LX,LZ);S.lineTo(0,LZ);S.lineTo(0,RN);S.absarc(0,0,RN,Math.PI/2,sens>0?-Math.PI/2:Math.PI*1.5,sens>0);S.lineTo(0,-LZ);
  const geo=new T.ShapeGeometry(S,56).rotateX(-Math.PI/2),t=texDe(peintDessus(sens,cl[0],cl[1]));t.repeat.set(1/LX,1/(2*LZ));t.offset.set(sens>0?0:1,.5);
  P.g.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:t,toneMapped:false})));
  /* la paroi du bord intérieur : tranche peinte puis roche, jusqu'au dessous déchiqueté */
  const pos=[],nor=[],uv=[],idx=[];let len=0;const pt=(x,z,nx,nz)=>{for(const y of[0,-PROF]){pos.push(x,y,z);nor.push(nx,0,nz);uv.push(len/6,y?0:1)}};
  const quad=()=>{const n=pos.length/3-4;sens>0?idx.push(n,n+1,n+2,n+2,n+1,n+3):idx.push(n,n+2,n+1,n+2,n+3,n+1)};
  pt(0,-LZ,-sens,0);len+=LZ-RN;pt(0,-RN,-sens,0);quad();
  for(let i=0;i<=48;i++){const a=-Math.PI/2+Math.PI*i/48,cx=Math.cos(a)*sens,sz=Math.sin(a);pt(cx*RN,sz*RN,-cx,-sz);if(i)quad();len+=Math.PI*RN/48}
  pt(0,RN,-sens,0);len+=LZ-RN;pt(0,LZ,-sens,0);quad();
  const gp=new T.BufferGeometry();gp.setAttribute('position',new T.Float32BufferAttribute(pos,3));gp.setAttribute('normal',new T.Float32BufferAttribute(nor,3));gp.setAttribute('uv',new T.Float32BufferAttribute(uv,2));gp.setIndex(idx);
  const tp=texDe(peintParoi(cl[2]));tp.wrapS=T.RepeatWrapping;P.g.add(new T.Mesh(gp,new T.MeshStandardMaterial({map:tp,roughness:1,metalness:0,alphaTest:.5,envMapIntensity:.3})));
  /* le repère de la ligne et l'éclat : deux voiles posés sur le dessus */
  const tg=texDe(peintGuide(sens),{pre:1});tg.repeat.copy(t.repeat);tg.offset.copy(t.offset);P.mGuide=peint(tg,{opacity:0});const mg=new T.Mesh(geo,P.mGuide);mg.position.y=.004;mg.renderOrder=1;
  P.mEclat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});const me=new T.Mesh(geo,P.mEclat);me.position.y=.006;me.renderOrder=2;P.g.add(mg,me);
  P.tOmbre=texDe(peintOmbre(),{pre:1});P.mOmbre=peint(P.tOmbre,{opacity:0});const mb=new T.Mesh(geo,P.mOmbre);mb.position.y=.005;mb.renderOrder=1.5;P.g.add(mb);
  /* le texte du choix (à l'endroit en haut, retourné en bas) et son pictogramme */
  P.txt={a:0,cible:0,txt:'',o:null,suiv:null,m:[new T.Mesh(geoPlan,peint(null)),new T.Mesh(geoPlan,peint(null))]};P.txt.m[1].rotation.y=Math.PI;
  P.ico={a:0,cible:0,nom:'',suiv:null,c:toile(384,384),ph:rnd(TAU),m:new T.Mesh(geoPlan,peint(null))};P.ico.tex=texDe(P.ico.c,{pre:1});P.ico.m.material.map=P.ico.tex;
  for(const m of[...P.txt.m,P.ico.m]){m.renderOrder=3;m.visible=false;P.g.add(m)}P.txt.m[0].position.y=P.txt.m[1].position.y=.008;P.ico.m.position.y=.01;
  SC.add(P.g);return P}
/* place les textes selon la forme de l'image et le réglage « textes en double » */
function placePlateau(P){const s=P.sens,w0=V.xo-V.xi,large=w0>5.4,dx=V.deux?0:.45,w=w0-dx,h=V.deux?(large?1.62:1.77):2,B=P.txt;B.w=w;B.h=h;
  if(B.tex)B.tex.dispose();B.c=toile(w*PX,h*PX);B.tex=texDe(B.c,{pre:1});
  B.m.forEach((m,i)=>{m.material.map=B.tex;m.material.needsUpdate=true;m.position.x=s*(V.xi+dx+w/2);m.position.z=(V.deux?(large?1.94:1.735):1.78)*(i?1:-1)});
  const I=P.ico;I.s=V.deux?(large?2.05:1.5):Math.min(2.5,w0*.8);I.x=s*(V.deux?Math.max(V.xi+w0/2,RN+.34+I.s/2):V.xi+w0/2);I.z=V.deux?0:1.7;I.m.position.set(I.x,.01,I.z);
  if(B.txt)ecris(B.c,B.txt,B.o),B.tex.needsUpdate=true}
/* taille de lettre qu'un texte prendrait sur un plateau : sert à donner la même aux deux côtés */
function taille(txt,o){const B=D.pl[0].txt;if(!D.mes||D.mes.width!==B.c.width||D.mes.height!==B.c.height)D.mes=toile(B.c.width,B.c.height);return ecris(D.mes,txt,o)}
/* change le texte d'un plateau : l'ancien s'efface, le nouveau se pose */
function texte(cote,txt,o){const B=D.pl[cote].txt;if(B.txt===txt&&!B.suiv)return;if(B.a>.05&&B.txt){B.suiv={txt,o};B.cible=0}else{B.txt=txt;B.o=o||{};ecris(B.c,txt,B.o);B.tex.needsUpdate=true;B.a=0;B.cible=txt?1:0}}
function dessineIco(I,img){const x=I.c.getContext('2d');x.clearRect(0,0,384,384);if(!img)return;x.save();x.shadowColor='rgba(0,0,0,.38)';x.shadowBlur=16;x.shadowOffsetY=9;x.drawImage(img,34,26,316,316);x.restore();I.tex.needsUpdate=true}
function icone(cote,nom){const I=D.pl[cote].ico;if(I.nom===nom&&!I.suiv)return;const pose=n=>{I.nom=n;I.a=0;I.cible=0;dessineIco(I,null);if(n)charge(n).then(img=>{if(I.nom!==n)return;dessineIco(I,img);I.cible=img?1:0})};
  if(I.a>.05&&I.nom){I.suiv={nom};I.cible=0}else pose(nom);I.pose=pose}
function majPlateau(P,dt){const x=P.sens*D.gap/2;P.g.position.x=x;
  const B=P.txt;B.a+=(B.cible-B.a)*Math.min(1,dt*(B.cible?8:14));if(B.suiv&&B.a<.06){const n=B.suiv;B.suiv=null;B.txt=n.txt;B.o=n.o||{};ecris(B.c,B.txt,B.o);B.tex.needsUpdate=true;B.a=0;B.cible=B.txt?1:0}
  const vis=B.a>.01&&!!B.txt,e=.9+.1*lisse(B.a),att=B.o&&B.o.att!=null?B.o.att:1;B.m.forEach((m,i)=>{m.visible=vis&&(!i||!!V.deux);m.scale.set(B.w*e,1,B.h*e);m.material.opacity=B.a*att});
  const I=P.ico;I.a+=(I.cible-I.a)*Math.min(1,dt*(I.cible?5:14));if(I.suiv&&I.a<.06){const n=I.suiv;I.suiv=null;I.pose(n.nom)}
  const k=I.s*(I.cible?rebond(I.a):I.a)*(1+.03*Math.sin(D.t*1.7+I.ph))*(I.gros||1);I.m.visible=I.a>.01&&!!I.nom;I.m.scale.set(k,1,k);I.m.rotation.y=Math.sin(D.t*1.1+I.ph)*.06+(I.tremble||0)*Math.sin(D.t*38)*.16;I.m.material.opacity=clamp(I.a*1.6)*(I.att==null?1:I.att);
  {const h=MED.haut,S=2.5+h*2.4,t=P.tOmbre;t.repeat.set(1/S,1/S);t.offset.set(.5+(P.sens*D.gap/2+.3*h)/S,.5+.22*h/S);P.mOmbre.opacity=clamp(h*1.4);P.mOmbre.visible=h>.01}
  P.mGuide.opacity=D.guide*(.62+.38*Math.sin(D.t*5.2));P.mGuide.visible=D.guide>.01;P.mEclat.opacity=P.eclat;P.mEclat.visible=P.eclat>.004}

/* ---------- le médaillon : un disque de laiton qui flotte au centre, cadran peint, aiguille ---------- */
const MED={face:toile(512,512),ang:0,aig:0,haut:0};
function medaillon(){const g=MED.g=new T.Group(),laiton=new T.MeshStandardMaterial({color:'#e2ae45',metalness:1,roughness:.3,envMapIntensity:1.15}),sombre=new T.MeshStandardMaterial({color:'#232b4f',metalness:.35,roughness:.5});
  const pr=p=>p.map(([r,y])=>new T.Vector2(r,y));
  g.add(new T.Mesh(new T.LatheGeometry(pr([[0,-2.1],[.2,-1.7],[.62,-.9],[.9,-.42],[.985,-.16],[.985,-.05]]),72),sombre));
  g.add(new T.Mesh(new T.LatheGeometry(pr([[.985,-.07],[1,-.03],[1,.035],[.97,.062],[.93,.062],[.9,.03],[.9,-.02]]),72),laiton));
  MED.tex=texDe(MED.face);const f=new T.Mesh(new T.CircleGeometry(.905,72).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:MED.tex,toneMapped:false}));f.position.y=.03;g.add(f);
  /* l'aiguille de la roue et son ombre portée */
  const S=new T.Shape();S.moveTo(.8,0);S.lineTo(.5,.15);S.lineTo(.52,.055);S.lineTo(-.2,.05);S.absarc(-.3,0,.11,.45,TAU-.45,false);S.lineTo(-.2,-.05);S.lineTo(.52,-.055);S.lineTo(.5,-.15);S.lineTo(.8,0);
  const ga=new T.ExtrudeGeometry(S,{depth:.035,bevelEnabled:true,bevelThickness:.018,bevelSize:.016,bevelSegments:3,curveSegments:20}).rotateX(-Math.PI/2);
  const a=MED.aiguille=new T.Group(),om=toile(256,256),x=om.getContext('2d');x.translate(128,128);x.scale(120,-120);x.filter='blur(5px)';x.fillStyle='rgba(0,0,10,.6)';x.beginPath();const pts=S.getPoints(20);pts.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.fill();
  const mo=new T.Mesh(geoPlan,peint(texDe(om,{pre:1})));mo.scale.set(256/120,1,256/120);mo.position.set(.035,.034,.05);MED.ombre=mo;
  const corps=new T.Mesh(ga,laiton);corps.position.y=.085;const moyeu=new T.Mesh(new T.SphereGeometry(.15,32,16,0,TAU,0,Math.PI/2),laiton);moyeu.scale.y=.55;moyeu.position.y=.1;a.add(corps,moyeu);g.add(a,mo);a.visible=mo.visible=false;SC.add(g)}
function majMedaillon(dt){const k=MED.aig;MED.aiguille.visible=MED.ombre.visible=k>.01;MED.aiguille.rotation.y=MED.ombre.rotation.y=-MED.ang;MED.aiguille.scale.setScalar(Math.max(.001,rebond(k)));MED.ombre.material.opacity=k*.8;MED.g.position.y=Math.sin(D.t*.9)*.012+lisse(MED.haut)*3.3;D.calme+=((MED.haut>.05?.4:1)-D.calme)*Math.min(1,dt*2)}

/* ---------- sous les plateaux : la campagne qui défile, les nuages, les oiseaux ---------- */
function dessous(){const ts=texDe(peintSol(),{rep:T.MirroredRepeatWrapping});ts.repeat.set(700/240,700/240);D.sol=new T.Mesh(new T.PlaneGeometry(700,700).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:ts,toneMapped:false}));D.sol.position.y=-DG;SC.add(D.sol);
  const TN=[3,11,19,27].map(s=>texDe(peintNuage(s),{pre:1}));
  [[15,9,[3,7]],[25,10,[5,10]],[40,11,[8,15]],[62,12,[12,22]]].forEach(([d,n,[t0,t1]],c)=>{for(let i=0;i<n;i++){const m=new T.Mesh(geoPlan,peint(TN[(i+c)%4],{opacity:.96})),s=rnd(t1,t0);m.scale.set(s,1,s*rnd(1,.75));m.rotation.y=rnd(TAU);m.position.y=-d-rnd(3);m.renderOrder=-d;
      const N={m,d,fx:0,fz:0,u:Math.random(),v:(i+Math.random())/n,vit:rnd(1.25,.9)};D.nuages.push(N);SC.add(m)}});
  /* un vol d'oiseaux en V, de temps en temps, entre les plateaux et les nuages */
  const go=new T.BufferGeometry();go.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.5,0,.16,-.22,0,-.02, 0,0,0,.22,0,-.02,.5,0,.16],3));const mo=new T.MeshBasicMaterial({color:'#2b2f3a',side:T.DoubleSide,toneMapped:false});
  D.vol={g:new T.Group(),L:[],t:8};for(let i=0;i<7;i++){const o=new T.Mesh(go,mo),k=Math.ceil(i/2),c=i%2?1:-1;o.position.set(c*k*.55,0,k*.5);o.scale.setScalar(.62);D.vol.g.add(o);D.vol.L.push(o)}D.vol.g.position.y=-7;D.vol.g.visible=false;SC.add(D.vol.g)}
function majDessous(dt){const vz=1.05,vx=.13,t=D.sol.material.map;t.offset.x-=vx*dt/240;t.offset.y+=vz*dt/240;
  for(const N of D.nuages){N.v+=vz*N.vit*dt/(2*N.fz);N.u+=vx*N.vit*dt/(2*N.fx);if(N.v>1){N.v-=1;N.u=Math.random()}if(N.u>1)N.u-=1;N.m.position.x=(N.u*2-1)*N.fx;N.m.position.z=(N.v*2-1)*N.fz}
  const O=D.vol;O.t-=dt;if(O.t<0&&!O.g.visible&&D.gap>.5){O.g.visible=true;O.dir=Math.random()<.5?1:-1;O.p=-1;O.z0=rnd(V.hz*.7,-V.hz*.7);O.g.rotation.y=O.dir>0?-1.25:1.25+Math.PI*0}
  if(O.g.visible){O.p+=dt*.16;const e=(V.hz+3)*(HAUT+7)/HAUT;O.g.position.z=O.dir*O.p*e;O.g.position.x=Math.sin(O.p*2)*.5;O.g.rotation.y=O.dir>0?Math.PI:0;O.L.forEach((o,i)=>{o.scale.x=.62*(.55+.45*Math.cos(D.t*9+i*.7))});if(O.p>1){O.g.visible=false;O.t=rnd(34,18)}}}

/* ---------- éclats de roche, poussière, confettis ---------- */
const _m=new T.Matrix4,_q=new T.Quaternion,_e=new T.Euler,_p=new T.Vector3,_s=new T.Vector3,_c=new T.Color;
function particules(){
  const mk=(geo,mat,n)=>{const im=new T.InstancedMesh(geo,mat,n);im.frustumCulled=false;im.count=n;for(let i=0;i<n;i++)im.setMatrixAt(i,_m.makeScale(0,0,0));SC.add(im);return{im,P:Array.from({length:n},()=>({on:0})),n,k:0}};
  D.roche=mk(new T.DodecahedronGeometry(.075,0),new T.MeshStandardMaterial({color:'#a68b6c',roughness:1,flatShading:true}),150);
  D.fumee=mk(geoPlan,new T.MeshBasicMaterial({map:texDe(peintPoint()),transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}),90);D.fumee.im.renderOrder=4;
  D.conf=mk(new T.PlaneGeometry(.26,.13),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),260);D.conf.im.renderOrder=5;
  for(const S of[D.fumee,D.conf])for(let i=0;i<S.n;i++)S.im.setColorAt(i,_c.set('#000'))}
const prend=S=>{const p=S.P[S.k];p.i=S.k;S.k=(S.k+1)%S.n;p.on=1;p.t=0;return p};
/* des pierres se détachent des deux bords et tombent dans le vide */
function eboule(n=40){for(let i=0;i<n;i++){const s=i%2?1:-1,p=prend(D.roche);p.x=s*(D.gap/2+.02);p.y=-.05;p.z=rnd(V.hz,-V.hz);if(Math.abs(p.z)<RN)p.x=s*(D.gap/2+Math.sqrt(RN*RN-p.z*p.z));p.vx=-s*rnd(.9,.1);p.vy=rnd(1.6,-.2);p.vz=rnd(.5,-.5);p.s=rnd(2.2,.5);p.r=[rnd(TAU),rnd(TAU),rnd(TAU)];p.w=[rnd(7,-7),rnd(7,-7),rnd(7,-7)]}}
/* un nuage de poussière le long de la fente */
function poudre(n=46,f=1){for(let i=0;i<n;i++){const p=prend(D.fumee);p.x=rnd(.25,-.25)+(D.gap/2)*(i%2?1:-1)*rnd(1,.6);p.z=rnd(V.hz,-V.hz);p.y=.05;p.vx=rnd(.5,-.5)*f;p.vz=rnd(.3,-.3);p.s=rnd(.9,.4);p.vie=rnd(1.5,.8);p.f=rnd(.34,.16)*f}}
function confettis(n=240){const C=[COUL.a,COUL.b,COUL.or,COUL.creme,'#35c98a','#e754a5','#ffffff'];for(let i=0;i<n;i++){const p=prend(D.conf);p.x=rnd(V.hx,-V.hx)*.8;p.z=rnd(V.hz,-V.hz)*.8;p.y=rnd(9.4,3);p.vy=-rnd(3.2,1.8);p.vx=rnd(.6,-.6);p.vz=rnd(.6,-.6);p.r=[rnd(TAU),rnd(TAU),rnd(TAU)];p.w=[rnd(8,-8),rnd(8,-8),rnd(8,-8)];p.sol=0;p.s=rnd(1.3,.7);p.t=-rnd(2.2);D.conf.im.setColorAt(p.i,_c.set(un(C)))}D.conf.im.instanceColor.needsUpdate=true}
function majParticules(dt){let S=D.roche,ch=0;for(const p of S.P){if(!p.on)continue;ch=1;p.vy-=13*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;for(let k=0;k<3;k++)p.r[k]+=p.w[k]*dt;if(p.y<-48){p.on=0;S.im.setMatrixAt(p.i,_m.makeScale(0,0,0));continue}
    S.im.setMatrixAt(p.i,_m.compose(_p.set(p.x,p.y,p.z),_q.setFromEuler(_e.set(...p.r)),_s.setScalar(p.s)))}if(ch)S.im.instanceMatrix.needsUpdate=true;
  S=D.fumee;ch=0;for(const p of S.P){if(!p.on)continue;ch=1;p.t+=dt;const u=p.t/p.vie;if(u>=1){p.on=0;S.im.setMatrixAt(p.i,_m.makeScale(0,0,0));continue}p.x+=p.vx*dt;p.z+=p.vz*dt;const s=p.s*(1+u*2.4);
    S.im.setMatrixAt(p.i,_m.compose(_p.set(p.x,p.y,p.z),_q.identity(),_s.set(s,1,s)));S.im.setColorAt(p.i,_c.set('#f3e3c4').multiplyScalar(p.f*(1-u)*(1-u)))}if(ch){S.im.instanceMatrix.needsUpdate=true;S.im.instanceColor.needsUpdate=true}
  S=D.conf;ch=0;for(const p of S.P){if(!p.on)continue;ch=1;p.t+=dt;if(p.t<0)continue;let s=p.s;if(!p.sol){p.x+=(p.vx+Math.sin(p.t*3+p.i)*.5)*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;for(let k=0;k<3;k++)p.r[k]+=p.w[k]*dt;if(p.y<=.03){p.y=.03;p.sol=1;p.ts=p.t;p.r[0]=-Math.PI/2;p.r[1]=0;if(Math.abs(p.x)<D.gap/2&&p.x*p.x+p.z*p.z>RP*RP){p.sol=0;p.y=.02;p.vy=-4}}if(p.y<-40)p.on=0}
    else{const v=p.t-p.ts;if(v>5)s*=clamp(1-(v-5)*2);if(v>5.5)p.on=0}
    if(!p.on){S.im.setMatrixAt(p.i,_m.makeScale(0,0,0));continue}S.im.setMatrixAt(p.i,_m.compose(_p.set(p.x,p.y,p.z),_q.setFromEuler(_e.set(...p.r)),_s.setScalar(s)))}if(ch)S.im.instanceMatrix.needsUpdate=true}

/* ---------- montage, cadrage, image ---------- */
function monte(){try{R=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:!!window.__banc})}catch(e){return false}
  R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.setClearColor('#9cc3e6');
  CAM=new T.PerspectiveCamera(50,1,1,260);CAM.rotation.set(-Math.PI/2,0,0);CAM.matrixAutoUpdate=true;SC=new T.Scene();
  const tc=texDe(peintCiel());tc.mapping=T.EquirectangularReflectionMapping;const pm=new T.PMREMGenerator(R);SC.environment=pm.fromEquirectangular(tc).texture;pm.dispose();tc.dispose();
  SC.add(new T.HemisphereLight('#d6e9ff','#6b5a48',.5));const s=new T.DirectionalLight('#fff1d8',1.55);s.position.set(7,10,-5);SC.add(s);
  dessous();D.pl=[plateau(-1),plateau(1)];medaillon();particules();cadre();return true}
function cadre(){if(!R)return;const w=innerWidth,h=innerHeight,as=w/h;R.setPixelRatio(Math.min(devicePixelRatio||1,1.5)*ppx);R.setSize(w,h,false);
  if(as>=1){V.hz=5;V.hx=5*as}else{V.hx=5;V.hz=5/as}V.gmax=clamp(.2*V.hx+.3,1.3,2);V.xo=Math.min(V.hx,LX-1)-V.gmax/2-.5;V.xi=.62;
  D.pl.forEach(placePlateau);for(const N of D.nuages){const k=(HAUT+N.d)/HAUT;N.fx=(V.gmax/2+2.6)*k+10;N.fz=(V.hz+2)*k+10}}
/* le point de vue se promène lentement ; la fenêtre (le sol) reste fixe : projection décentrée */
function vue(){const t=D.t,k=D.calme,ex=(1.25*Math.sin(t*.29)+.4*Math.sin(t*.83+1))*k,ez=(1*Math.sin(t*.22+2)+.35*Math.sin(t*.71))*k,n=1,q=n/HAUT;
  const sx=D.choc>.004?Math.sin(t*73)*D.choc*.13:0,sz=D.choc>.004?Math.sin(t*59+1)*D.choc*.13:0;
  CAM.position.set(ex+sx,HAUT,ez+sz);CAM.updateMatrixWorld();CAM.projectionMatrix.makePerspective((-V.hx-ex)*q,(V.hx-ex)*q,(V.hz+ez)*q,(-V.hz+ez)*q,n,260);CAM.projectionMatrixInverse.copy(CAM.projectionMatrix).invert()}
function majDecor(dt){D.t+=dt;majAnims(dt);D.choc*=Math.exp(-dt*5);D.pl.forEach(P=>majPlateau(P,dt));majMedaillon(dt);majDessous(dt);majParticules(dt)}
function rend(){vue();R.render(SC,CAM)}
