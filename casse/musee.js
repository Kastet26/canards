/* Le casse du siècle : le musée (matières, salles, œuvres, gardien, lumières).
   Repère d'une salle : x = sens de la traversée (la porte est en −La/2, le trésor en +La/2), z = largeur, y = hauteur.
   RACINE est tournée d'un quart de tour quand on traverse de bas en haut. 1 unité ≈ 25 cm au sol.
   La nuit est bleue et sombre ; tout ce qui surveille est une vraie lumière qui projette des ombres.
   S'appuie sur ../aventure/kit.js (sons, cadrage, gerbes) et ../aventure/matieres.js (bruits, textures). */
'use strict';
const HM=2.2,T2=Math.PI/2;
const SALLE={La:9,Lc:9,h:false,zE:1.15,zF:1.75};
const LUM={spots:[],gain:1,gainPh:1,gainEv:1,eclair:0,feu:0,rouge:0,art:1};
const MAT={sol:{}},TEX={mur:{}},GEO={},RACINE=new T.Group;
const std=o=>new T.MeshStandardMaterial(o);
const tour=(P,n=36)=>new T.LatheGeometry(P.map(p=>new T.Vector2(p[0],p[1])),n);
const boite=(l,h,p,m,x=0,y=0,z=0)=>objet(new T.BoxGeometry(l,h,p),m,x,y,z);
const aE=()=>-SALLE.La/2+SALLE.zE,aF=()=>SALLE.La/2-SALLE.zF,aC=()=>(aE()+aF())/2,Ld=()=>aF()-aE();
/* un membre arrondi entre deux points */
function membre(a,b,r,mat){const va=new T.Vector3(...a),d=new T.Vector3(...b).sub(va),l=d.length(),m=objet(new T.CapsuleGeometry(r,l,4,10),mat);m.position.copy(va).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}

/* ================= lumières ================= */
function gobos(){
  /* faisceau rond : un cœur très clair, une couronne, un bord net */
  TEX.rond=peinte(256,256,(c,w)=>{c.fillStyle='#000';c.fillRect(0,0,w,w);const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);g.addColorStop(0,'#fff');g.addColorStop(.5,'#f2f2f2');g.addColorStop(.78,'#dcdcdc');g.addColorStop(.97,'#cfcfcf');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,w,w)});
  /* rayons tournants : un ou deux secteurs partant du centre */
  const rayons=n=>peinte(512,512,(c,w)=>{c.fillStyle='#000';c.fillRect(0,0,w,w);c.filter='blur(5px)';c.fillStyle='#fff';for(let i=0;i<n;i++){const a=-T2+i*Math.PI,d=.3;c.beginPath();c.moveTo(w/2,w/2);c.arc(w/2,w/2,w*.5,a-d,a+d);c.fill()}
    c.filter='none';const g=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w*.07);g.addColorStop(0,'#000');g.addColorStop(.7,'#000');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
  TEX.rayon1=rayons(1);TEX.rayon2=rayons(2)}
function lumieres(){
  /* reflets : un ciel de nuit et quelques lueurs, pour l'or, le verre et le marbre */
  const env=peinte(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0c1436');g.addColorStop(.5,'#1c2a52');g.addColorStop(.52,'#0a0c14');g.addColorStop(1,'#050609');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(const[x,y,r,col]of[[.2,.25,.1,'rgba(255,214,150,.95)'],[.62,.18,.08,'rgba(190,215,255,.95)'],[.85,.3,.06,'rgba(255,240,210,.8)'],[.42,.08,.13,'rgba(150,175,255,.6)']]){const q=c.createRadialGradient(x*w,y*h,0,x*w,y*h,r*w);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=q;c.fillRect(0,0,w,h)}});
  env.mapping=T.EquirectangularReflectionMapping;const pm=new T.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(env).texture;pm.dispose();env.dispose();
  LUM.hemi=new T.HemisphereLight(0xa3b2dc,0x1c2030,.17);sc.add(LUM.hemi);
  const l=LUM.lune=new T.DirectionalLight(0xb0c2f5,.2);l.position.set(-6,16,7);l.castShadow=true;l.shadow.mapSize.set(2048,2048);const c=l.shadow.camera;c.left=-13;c.right=13;c.top=13;c.bottom=-13;c.near=1;c.far=50;l.shadow.bias=-.0006;l.shadow.normalBias=.03;l.shadow.radius=4;l.shadow.autoUpdate=false;sc.add(l,l.target);
  for(let i=0;i<4;i++){const s=new T.SpotLight(0xffffff,0,70,.3,.3,0);s.castShadow=true;s.shadow.mapSize.set(1024,1024);s.shadow.bias=-.0012;s.shadow.normalBias=.025;s.shadow.camera.near=.6;s.shadow.radius=2.5;s.shadow.autoUpdate=false;s.map=TEX.rond;RACINE.add(s,s.target);LUM.spots.push(s)}
  const a=LUM.pin=new T.SpotLight(0xffdfae,0,0,.2,.75,0);RACINE.add(a,a.target);
  LUM.c={ciel:new T.Color(0xa3b2dc),sol:new T.Color(0x1c2030),lune:new T.Color(0xb0c2f5),chaud:new T.Color(0xfff0d8),chaudSol:new T.Color(0x6a5a48),rouge:new T.Color(0xff2a1c)}}
/* règle un des quatre faisceaux : o = {x,y,z, tx,tz, ang, pen, c, I, gobo, rot} ; rien ou I = 0 l'éteint */
function faisceau(i,o){const s=LUM.spots[i];if(!o||!(o.I>0)||LUM.gain<.004){s.intensity=0;s.shadow.autoUpdate=false;return}
  s.position.set(o.x,o.y,o.z);s.target.position.set(o.tx,o.ty||0,o.tz);s.angle=o.ang;s.penumbra=o.pen==null?.22:o.pen;s.color.set(o.c||0xfff0d2);s.intensity=o.I*LUM.gain;s.map=o.gobo||TEX.rond;
  if(o.rot==null)s.shadow.camera.up.set(0,1,0);else s.shadow.camera.up.set(Math.sin(o.rot),0,Math.cos(o.rot));s.shadow.autoUpdate=true}
/* l'ambiance générale : nuit, éclair d'orage, plein feu, alarme */
function ambiance(){const e=LUM.eclair,f=LUM.feu,r=LUM.rouge,c=LUM.c,h=LUM.hemi,l=LUM.lune;
  h.color.copy(c.ciel).lerp(c.chaud,f).lerp(c.rouge,r*.8);h.groundColor.copy(c.sol).lerp(c.chaudSol,f);h.intensity=.17+e*2.7+f*1.5+r*.5;
  l.color.copy(c.lune).lerp(c.chaud,f);l.intensity=.2+e*5.7+f*1.8;
  LUM.pin.intensity=2*LUM.art}

/* ================= sols ================= */
function solHall(){const n=1024,A=nuage(n,4,6,.55,11),B=nuage(n,16,4,.55,23),h=new Float32Array(n*n),d=n/4,r=graine(5),ang=Array.from({length:16},()=>[r()*TAU,r()*9]),cl=pal('#f3eee2','#d8cfbd','#8d9aa0','#66747c');
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x%d,v=y%d;h[y*n+x]=Math.min(1,Math.min(u,d-u,v,d-v)/2.2)}
  return std({...matiere({n,h,force:.7,col(k,x,y,o){const cx=x/d|0,cy=y/d|0,s=(cx+cy)&1,[a,ph]=ang[cy*4+cx],w=Math.abs(Math.sin((x*Math.cos(a)+y*Math.sin(a))*.021+ph+A[k]*3.2)),ve=Math.pow(1-w,12)+.6*Math.pow(1-Math.abs(B[k]),16);
      mel(cl[s?2:0],cl[s?3:1],A[k]*.6+.5,o);const q=s?74:-50,j=.68+.32*h[k];for(let i=0;i<3;i++)o[i]=clamp(o[i]+ve*q,0,255)*j},rug:k=>.2+.3*(1-h[k])+.08*B[k]}),envMapIntensity:.35})}
function solGalerie(){const n=1024,F=nuage(n,6,5,.6,3),K=nuage(n,24,4,.6,9),h=new Float32Array(n*n),I=new Uint16Array(n*n),r=graine(12),ton=Array.from({length:512},()=>r()),cw=n/8,ph=n/16;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,c=x/cw|0,u=x/cw-c,yy=(y+(c%2?u:1-u)*cw+n)%n,j=yy/ph|0,v=yy/ph-j;I[k]=(c*31+j*7)%512;
    const joint=Math.min(1,Math.min(v,1-v)*ph/2.2)*Math.min(1,Math.min(u,1-u)*cw/2.2),fx=(yy*3|0)%n,fy=((x*.22|0)+c*97+j*53)%n;h[k]=joint*1.2+K[fy*n+fx]*.16}
  return varie(std({...matiere({n,h,force:1.1,col(k,x,y,o){const t=ton[I[k]];mel([146,92,48],[206,150,88],t*.75+F[k]*.25,o);const v=.84+h[k]*.13+K[k]*.05;for(let i=0;i<3;i++)o[i]*=v},rug:k=>.4+.3*(1-Math.min(1,h[k]))+F[k]*.06}),envMapIntensity:.3}),.2)}
function solEgypte(){const n=1024,F=nuage(n,6,5,.55,31),K=nuage(n,64,3,.5,7),Q=rectangles(n,4,6,9,.5),h=new Float32Array(n*n);for(let k=0;k<n*n;k++)h[k]=Math.min(1,Q.B[k]*34)+K[k]*.14;
  return varie(std({...matiere({n,h,force:1.3,col(k,x,y,o){const t=Q.P[Q.I[k]][2];mel([196,146,80],[242,204,138],t*.55+F[k]*.35+.22,o);const v=(.7+.3*Math.min(1,Q.B[k]*34))*(1+K[k]*.08);for(let i=0;i<3;i++)o[i]*=v},rug:k=>.82+K[k]*.1}),envMapIntensity:.12}),.25)}
function solTrone(){const n=1024,F=nuage(n,5,5,.55,41),K=nuage(n,64,3,.5,3),C=cellules(n,9,9,.7,.7,17,1,F,.008),h=new Float32Array(n*n);for(let k=0;k<n*n;k++)h[k]=Math.min(1,C.B[k]*6)+K[k]*.2;
  return varie(std({...matiere({n,h,force:1.6,col(k,x,y,o){const t=C.P[C.I[k]][2];mel([128,122,116],[190,182,168],t*.7+F[k]*.3+.15,o);const v=(.55+.45*Math.min(1,C.B[k]*6))*(1+K[k]*.09);for(let i=0;i<3;i++)o[i]*=v},rug:k=>.62+K[k]*.12+.2*(1-Math.min(1,C.B[k]*6))}),envMapIntensity:.18}),.2)}
function solCoffre(){const n=1024,A=nuage(n,4,6,.55,51),B=nuage(n,16,4,.55,13),h=new Float32Array(n*n),L=new Float32Array(n*n),d=n/4,cl=pal('#a9bcbf','#7b9499','#d2a94e','#1f3040');
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const p=(x+y)%d,q=((x-y)%d+d)%d,a=Math.min(p,d-p),b=Math.min(q,d-q);L[y*n+x]=a<16&&b<16?-1:Math.min(a,b);h[y*n+x]=Math.min(1,Math.min(a,b)/3)}
  return std({...matiere({n,h,force:.6,col(k,x,y,o){const l=L[k];if(l<0)mel(cl[3],cl[3],0,o);else if(l<3.4)mel(cl[2],cl[2],0,o);else{mel(cl[0],cl[1],A[k]*.6+.5,o);const ve=Math.pow(1-Math.abs(Math.sin(x*.014-y*.02+A[k]*3.4)),14)+.5*Math.pow(1-Math.abs(B[k]),16);for(let i=0;i<3;i++)o[i]=clamp(o[i]+ve*58,0,255)}},rug:k=>L[k]<3.4?.3:.24+.1*B[k]}),envMapIntensity:.4})}

/* ================= murs peints ================= */
function miniTableau(c,x,y,w,h,k){c.save();c.translate(x,y);const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#f6d98a');g.addColorStop(.5,'#b98a2e');g.addColorStop(1,'#e9c468');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#5a4012';c.fillRect(6,6,w-12,h-12);
  const m=10;c.beginPath();c.rect(m,m,w-2*m,h-2*m);c.clip();c.translate(m,m);const W=w-2*m,H=h-2*m,r=graine(k*31+7);
  if(k%5===0){const s=c.createLinearGradient(0,0,0,H);s.addColorStop(0,'#3b5c8c');s.addColorStop(.6,'#f0b46a');s.addColorStop(1,'#d9744a');c.fillStyle=s;c.fillRect(0,0,W,H);c.fillStyle='#ffe9b0';c.beginPath();c.arc(W*.68,H*.5,H*.14,0,TAU);c.fill();
    for(const[y0,col]of[[.62,'#5a6b4a'],[.74,'#3f5238'],[.86,'#2a3a28']]){c.fillStyle=col;c.beginPath();c.moveTo(0,H);for(let i=0;i<=10;i++)c.lineTo(i/10*W,H*(y0+.07*Math.sin(i*1.3+k+y0*9)));c.lineTo(W,H);c.fill()}}
  else if(k%5===1){c.fillStyle='#2a1c14';c.fillRect(0,0,W,H);c.fillStyle='#6b2a22';c.beginPath();c.ellipse(W/2,H*1.05,W*.4,H*.5,0,0,TAU);c.fill();c.fillStyle='#e2b48c';c.beginPath();c.ellipse(W/2,H*.4,W*.14,H*.2,0,0,TAU);c.fill();c.fillStyle='#3a2414';c.beginPath();c.ellipse(W/2,H*.3,W*.17,H*.15,0,Math.PI,TAU);c.fill()}
  else if(k%5===2){const s=c.createLinearGradient(0,0,0,H);s.addColorStop(0,'#bcd6e6');s.addColorStop(.5,'#e9eef0');s.addColorStop(.52,'#2f6a86');s.addColorStop(1,'#173a52');c.fillStyle=s;c.fillRect(0,0,W,H);c.fillStyle='#f4efe2';c.beginPath();c.moveTo(W*.45,H*.16);c.lineTo(W*.45,H*.56);c.lineTo(W*.72,H*.56);c.fill();c.fillStyle='#5a3420';c.fillRect(W*.32,H*.56,W*.42,H*.07)}
  else if(k%5===3){c.fillStyle='#1f2a24';c.fillRect(0,0,W,H);c.fillStyle='#6b4a2a';c.fillRect(0,H*.66,W,H*.34);for(const[fx,fy,fr,col]of[[.3,.6,.14,'#d2432e'],[.48,.55,.16,'#e9a52c'],[.66,.62,.12,'#7a9a3a'],[.56,.72,.09,'#6a2a5a']]){c.fillStyle=col;c.beginPath();c.arc(fx*W,fy*H,fr*H,0,TAU);c.fill()}}
  else{c.fillStyle='#efe8d8';c.fillRect(0,0,W,H);for(let i=0;i<7;i++){c.fillStyle=['#c8332a','#1e4fa0','#e9b520','#161616'][r()*4|0];c.fillRect(r()*W*.8,r()*H*.8,W*(.1+r()*.3),H*(.12+r()*.3))}}
  c.restore()}
function glyphe(c,x,y,s,k){c.save();c.translate(x,y);c.lineWidth=s*.13;c.lineCap='round';const A=()=>c.beginPath();
  switch(k%8){case 0:A();c.ellipse(0,0,s*.45,s*.2,0,0,TAU);c.stroke();A();c.arc(0,0,s*.11,0,TAU);c.fill();A();c.moveTo(-s*.1,s*.2);c.lineTo(-s*.2,s*.5);c.stroke();break;
    case 1:A();c.arc(0,-s*.25,s*.17,0,TAU);c.stroke();A();c.moveTo(0,-s*.08);c.lineTo(0,s*.5);c.moveTo(-s*.28,s*.08);c.lineTo(s*.28,s*.08);c.stroke();break;
    case 2:A();c.ellipse(0,0,s*.34,s*.2,-.3,0,TAU);c.fill();A();c.arc(s*.3,-s*.26,s*.12,0,TAU);c.fill();A();c.moveTo(-s*.06,s*.16);c.lineTo(-s*.06,s*.5);c.moveTo(s*.1,s*.14);c.lineTo(s*.1,s*.5);c.stroke();break;
    case 3:A();for(let i=0;i<=6;i++)c.lineTo(-s*.45+i*s*.15,i%2?-s*.12:s*.12);c.stroke();A();for(let i=0;i<=6;i++)c.lineTo(-s*.45+i*s*.15,s*.3+(i%2?-s*.12:s*.12));c.stroke();break;
    case 4:A();c.arc(0,0,s*.3,0,TAU);c.fill();break;
    case 5:A();c.moveTo(0,s*.5);c.lineTo(0,-s*.45);c.stroke();A();c.ellipse(s*.14,-s*.2,s*.14,s*.26,.5,0,TAU);c.fill();break;
    case 6:A();c.moveTo(-s*.4,s*.3);c.lineTo(0,-s*.4);c.lineTo(s*.4,s*.3);c.closePath();c.stroke();break;
    default:A();c.ellipse(0,0,s*.24,s*.34,0,0,TAU);c.fill();A();c.moveTo(-s*.4,-s*.2);c.lineTo(s*.4,-s*.2);c.moveTo(-s*.4,s*.14);c.lineTo(s*.4,s*.14);c.stroke()}c.restore()}
const MURS={
  hall(c,w,h){c.fillStyle='#6d1a26';c.fillRect(0,0,w,h);c.fillStyle='rgba(0,0,0,.13)';for(let j=0;j<6;j++)for(let i=0;i<44;i++){c.beginPath();c.ellipse(i*24+(j%2?12:0),j*30+12,5,9,0,0,TAU);c.fill()}
    c.fillStyle='#e9e2d2';c.fillRect(0,h*.7,w,h*.3);c.fillStyle='#c9bfa8';for(let i=0;i<8;i++)c.fillRect(i*128+12,h*.75,104,h*.17);c.fillStyle='#e9e2d2';for(let i=0;i<8;i++)c.fillRect(i*128+18,h*.775,92,h*.12);
    c.fillStyle='#c9a04e';c.fillRect(0,h*.68,w,5);for(let i=0;i<3;i++)miniTableau(c,54+i*342,22,232,132,i+(w>0?0:0))},
  galerie(c,w,h){c.fillStyle='#1c4a3c';c.fillRect(0,0,w,h);c.fillStyle='rgba(255,255,255,.045)';for(let i=0;i<64;i++)c.fillRect(i*16,0,7,h);c.fillStyle='#143429';c.fillRect(0,h*.74,w,h*.26);c.fillStyle='#c9a04e';c.fillRect(0,h*.72,w,5);c.fillRect(0,8,w,3);
    for(let i=0;i<4;i++)miniTableau(c,26+i*256,i%2?34:20,i%2?170:206,i%2?116:140,i+5)},
  egypte(c,w,h){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#d9b67a');g.addColorStop(1,'#b48c56');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<32;i++){c.fillStyle=i%2?'#1f5f8a':'#d6a53a';c.fillRect(i*32,0,32,22)}c.fillStyle='#8a3a1c';c.fillRect(0,22,w,6);
    for(let j=0;j<3;j++)for(let i=0;i<26;i++){c.fillStyle=c.strokeStyle=(i*7+j*3)%5===0?'#1f5f8a':(i+j)%4===0?'#8a3a1c':'#6b4520';glyphe(c,24+i*39.4,62+j*46,30,i*3+j*5+(i*i)%7)}
    c.fillStyle='#8a6a3c';c.fillRect(0,h*.78,w,h*.22);c.fillStyle='#d6a53a';c.fillRect(0,h*.78,w,4)},
  trone(c,w,h){c.fillStyle='#7d7a74';c.fillRect(0,0,w,h);const r=graine(8);for(let j=0;j<4;j++)for(let i=0;i<9;i++){const v=150+r()*46|0;c.fillStyle=`rgb(${v},${v-4},${v-12})`;c.fillRect(i*128-(j%2?64:0)+3,j*64+3,122,58)}
    for(let i=0;i<4;i++){const x=64+i*256;c.fillStyle='#3a2a14';c.fillRect(x-58,10,116,8);c.fillStyle=i%2?'#1f3f8a':'#a01c22';c.beginPath();c.moveTo(x-50,16);c.lineTo(x+50,16);c.lineTo(x+50,150);c.lineTo(x,186);c.lineTo(x-50,150);c.fill();c.fillStyle='#e6c15a';c.beginPath();c.moveTo(x-26,96);c.lineTo(x-26,62);c.lineTo(x-13,80);c.lineTo(x,56);c.lineTo(x+13,80);c.lineTo(x+26,62);c.lineTo(x+26,96);c.fill();c.fillRect(x-28,102,56,8)}},
  coffre(c,w,h){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#6f7c88');g.addColorStop(1,'#4a5560');c.fillStyle=g;c.fillRect(0,0,w,h);for(let j=0;j<4;j++)for(let i=0;i<16;i++){const x=i*64+5,y=j*54+16;c.fillStyle='#8894a0';c.fillRect(x,y,54,44);c.fillStyle='#5d6874';c.fillRect(x+3,y+3,48,38);c.fillStyle='#96a2ae';c.fillRect(x+5,y+5,44,3);c.fillStyle='#d6ad52';c.beginPath();c.arc(x+40,y+24,4.5,0,TAU);c.fill();c.fillStyle='#c4ccd4';c.fillRect(x+9,y+13,16,7)}
    c.fillStyle='#3a434c';c.fillRect(0,0,w,10);c.fillRect(0,h-22,w,22);c.fillStyle='#aab4be';for(let i=0;i<40;i++){c.beginPath();c.arc(i*26+8,5,2.4,0,TAU);c.fill()}}};

/* ================= matières communes ================= */
function matieresMusee(){
  MAT.marbre=std({color:0xe9e5dd,roughness:.36,envMapIntensity:.5});MAT.socle=std({color:0xb9b2a4,roughness:.5,envMapIntensity:.3});
  MAT.laiton=std({color:0xdcab4a,roughness:.3,metalness:1,envMapIntensity:1.5,emissive:0x2e1e06});MAT.or=std({color:0xffc64a,roughness:.26,metalness:1,envMapIntensity:1.9,emissive:0x553808});
  MAT.velours=std({color:0x93131f,roughness:.95});MAT.pourpre=std({color:0x4a1c6e,roughness:.95});MAT.nuit=std({color:0x07080b,roughness:1});
  MAT.verre=std({color:0xcfeaf2,roughness:.05,transparent:true,opacity:.17,envMapIntensity:2.6,depthWrite:false});MAT.arete=new T.LineBasicMaterial({color:0xe9c877});
  MAT.bois=std({color:0x5c3b22,roughness:.55,envMapIntensity:.3,emissive:0x070402});MAT.porte=std({color:0x5d3b22,roughness:.5});MAT.sombre=std({color:0x15171d,roughness:.6});
  MAT.acier=std({color:0xb9c4d0,roughness:.34,metalness:.62,envMapIntensity:1.2,emissive:0x0d1015});MAT.fonte=std({color:0x66727f,roughness:.5,metalness:.35,envMapIntensity:.8,emissive:0x07090c});
  MAT.gres=std({color:0xcfa76c,roughness:.9});MAT.cuir=std({color:0x8a3a2c,roughness:.45,envMapIntensity:.4});MAT.toile=std({color:0xb39a6a,roughness:1});
  MAT.uniforme=std({color:0x2f4a9a,roughness:.65,emissive:0x070b1a});MAT.peau=std({color:0xe2a67e,roughness:.6});MAT.blanc=std({color:0xe9ecef,roughness:.4});
  MAT.lentille=new T.MeshBasicMaterial({color:0xfff3c8,toneMapped:false});MAT.voyant=new T.MeshBasicMaterial({color:0xff2a1c,toneMapped:false});MAT.oeil=new T.MeshBasicMaterial({color:0xffc23a,toneMapped:false});
  MAT.murHaut=std({color:0x0b0d12,roughness:1});GEO.boule=new T.SphereGeometry(1,18,12);MAT.tiret=new T.MeshBasicMaterial({map:peinte(128,48,(c,w,h)=>{c.fillStyle='rgba(10,12,18,.55)';c.beginPath();c.roundRect(2,2,w-4,h-4,h/2-2);c.fill();c.fillStyle='#f7ead0';c.beginPath();c.roundRect(11,11,w-22,h-22,h/2-11);c.fill()}),transparent:true,opacity:.62,depthWrite:false,toneMapped:false})}

/* ================= mobilier ================= */
const colonne=()=>{const g=new T.Group;GEO.col=GEO.col||tour([[0,0],[.66,0],[.66,.12],[.54,.18],[.58,.28],[.45,.34],[.4,2.6],[.46,2.68],[.5,2.72],[.46,2.78],[.62,2.94],[.66,3],[.62,3.06],[.5,3.06],[.5,3.1],[.3,3.1],[.3,3.06],[0,3.06]],44);g.add(objet(GEO.col,MAT.marbre),boite(1.34,.1,1.34,MAT.marbre,0,3.03,0),boite(1.08,.05,1.08,MAT.socle,0,3.1,0),boite(.84,.04,.84,MAT.marbre,0,3.14,0));return g};
function buste(k=0){const g=new T.Group;g.add(boite(.95,1.25,.95,MAT.socle,0,.625,0),boite(1.08,.1,1.08,MAT.socle,0,1.3,0));GEO.buste=GEO.buste||tour([[0,0],[.3,0],[.36,.1],[.2,.2],[.16,.3],[.4,.42],[.44,.56],[.3,.68],[.12,.74],[.1,.84],[0,.84]],28);
  const b=objet(GEO.buste,MAT.marbre,0,1.35,0);b.scale.z=.78;GEO.tete=GEO.tete||new T.SphereGeometry(.21,20,14);const t=objet(GEO.tete,MAT.marbre,.03,2.32,0);t.scale.set(1,1.15,.9);g.add(b,t);
  if(k%2){GEO.laurier=GEO.laurier||new T.TorusGeometry(.2,.045,8,24);const l=objet(GEO.laurier,MAT.or,.02,2.42,0);l.rotation.x=T2;g.add(l)}else{const n=objet(new T.SphereGeometry(.07,10,8),MAT.marbre,.22,2.3,0);g.add(n)}return g}
function vitrine(obj,h=.85){const g=new T.Group;g.add(boite(1.15,h,1.15,MAT.bois,0,h/2,0),boite(1.24,.06,1.24,MAT.laiton,0,h+.03,0));GEO.verre=GEO.verre||new T.BoxGeometry(1.05,1.05,1.05);GEO.aretes=GEO.aretes||new T.EdgesGeometry(GEO.verre);
  const v=new T.Group;v.position.y=h+.585;const m=new T.Mesh(GEO.verre,MAT.verre);m.renderOrder=3;v.add(m,new T.LineSegments(GEO.aretes,MAT.arete));g.add(v);g.userData.verre=v;if(obj){obj.position.y+=h+.06;g.add(obj)}return g}
function rosace(){TEX.rosace=TEX.rosace||peinte(512,512,(c,w)=>{c.translate(w/2,w/2);const R=w/2-4;for(const[r,col]of[[R,'#3b4a55'],[R*.93,'#e9e2d2'],[R*.86,'#b08a3c'],[R*.82,'#efe9dc']]){c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,TAU);c.fill()}
    for(let i=0;i<16;i++){c.rotate(TAU/16);c.fillStyle=i%2?'#3b4a55':'#b08a3c';c.beginPath();c.moveTo(0,0);c.lineTo(R*.1,-R*.3);c.lineTo(0,-R*(i%2?.56:.8));c.lineTo(-R*.1,-R*.3);c.fill();c.fillStyle=i%2?'#66747c':'#d8b866';c.beginPath();c.moveTo(0,0);c.lineTo(R*.1,-R*.3);c.lineTo(0,-R*(i%2?.56:.8));c.fill()}
    c.fillStyle='#3b4a55';c.beginPath();c.arc(0,0,R*.1,0,TAU);c.fill();c.fillStyle='#d8b866';c.beginPath();c.arc(0,0,R*.05,0,TAU);c.fill()});
  const m=new T.Mesh(new T.CircleGeometry(1.7,64).rotateX(-T2),std({map:TEX.rosace,roughness:.26,envMapIntensity:.35,transparent:true,polygonOffset:true,polygonOffsetFactor:-2}));m.receiveShadow=true;m.userData.propre=1;return m}
const banc=()=>{const g=new T.Group;g.add(boite(2.3,.22,.8,MAT.cuir,0,.42,0),boite(2.36,.08,.86,MAT.bois,0,.28,0));for(const[x,z]of[[-1,-.3],[1,-.3],[-1,.3],[1,.3]])g.add(boite(.1,.26,.1,MAT.laiton,x,.13,z));return g};
/* cordon de velours entre deux potelets */
function cordon(g,x0,z0,x1,z1){GEO.potelet=GEO.potelet||tour([[0,0],[.2,0],[.2,.04],[.05,.08],[.045,.86],[.09,.9],[.1,.96],[.06,1.02],[0,1.02]],16);g.add(objet(GEO.potelet,MAT.laiton,x0,0,z0),objet(GEO.potelet,MAT.laiton,x1,0,z1));
  const c=new T.CatmullRomCurve3([new T.Vector3(x0,.92,z0),new T.Vector3((x0+x1)/2,.62,(z0+z1)/2),new T.Vector3(x1,.92,z1)]),t=objet(new T.TubeGeometry(c,16,.045,8),MAT.velours);t.userData.propre=1;g.add(t)}
function tapis(l,p,c1='#7a1420',c2='#c9a04e'){const t=peinte(1024,Math.max(64,Math.round(1024*p/l/16)*16),(c,w,h)=>{c.fillStyle=c1;c.fillRect(0,0,w,h);const u=w/l;c.strokeStyle=c2;c.lineWidth=u*.09;c.strokeRect(u*.14,u*.14,w-u*.28,h-u*.28);c.lineWidth=u*.03;c.strokeRect(u*.3,u*.3,w-u*.6,h-u*.6);
      c.fillStyle=c2;for(let x=u*.8;x<w-u*.5;x+=u*1.2){c.save();c.translate(x,h/2);c.rotate(Math.PI/4);c.globalAlpha=.55;c.fillRect(-u*.2,-u*.2,u*.4,u*.4);c.restore()}
      const d=c.getImageData(0,0,w,h),D=d.data;for(let i=0;i<D.length;i+=4){const v=.84+.16*((i>>2)%3===0)-.1*Math.random();D[i]*=v;D[i+1]*=v;D[i+2]*=v}c.putImageData(d,0,0)}),m=std({map:t,roughness:.96,envMapIntensity:.1});
  const o=new T.Mesh(new T.BoxGeometry(l,.035,p),[MAT.velours,MAT.velours,m,MAT.velours,MAT.velours,MAT.velours]);o.position.y=.018;o.receiveShadow=true;o.userData.propre=1;o.userData.tex=t;return o}
function sarcophage(){const P=[[-1.3,0],[-1.22,.3],[-1.02,.42],[-.72,.5],[-.5,.4],[.9,.3],[1.3,.24]],S=new T.Shape;S.moveTo(P[0][0],0);P.slice(1).forEach(p=>S.lineTo(p[0],p[1]));P.slice().reverse().forEach(p=>S.lineTo(p[0],-p[1]));
  GEO.sarco=GEO.sarco||(()=>{const e=new T.ExtrudeGeometry(S,{depth:.5,bevelEnabled:true,bevelSize:.06,bevelThickness:.08,bevelSegments:3,curveSegments:6});e.rotateX(-T2);const p=e.attributes.position,uv=e.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+1.36)/2.72,(-p.getZ(i)+.56)/1.12);return e})();
  TEX.sarco=TEX.sarco||peinte(1024,420,(c,w,h)=>{c.fillStyle='#d9a53a';c.fillRect(0,0,w,h);const X=x=>(x+1.36)/2.72*w,Y=y=>(y+.56)/1.12*h;
    /* némès rayé, visage, collier, bras croisés, bandes */
    for(let i=0;i<16;i++){c.fillStyle=i%2?'#1c4f86':'#e0b040';c.beginPath();c.ellipse(X(-.78),Y(0),w*(.2-i*.0115),h*(.56-i*.03),0,0,TAU);c.fill()}
    c.fillStyle='#e9bd58';c.beginPath();c.ellipse(X(-.84),Y(0),w*.068,h*.15,0,0,TAU);c.fill();c.fillStyle='#16130e';for(const s of[-1,1]){c.beginPath();c.ellipse(X(-.89),Y(s*.07),w*.012,h*.034,0,0,TAU);c.fill()}c.fillRect(X(-.76),Y(-.045),w*.006,h*.09);
    c.fillStyle='#1c4f86';c.fillRect(X(-.66),Y(-.03),w*.07,h*.06);for(let i=0;i<5;i++){c.strokeStyle=['#1c4f86','#b8321f','#2f8f7a','#1c4f86','#b8321f'][i];c.lineWidth=h*.035;c.beginPath();c.arc(X(-.72),Y(0),w*(.075+i*.018),-1.1,1.1);c.stroke()}
    c.strokeStyle='#8a5a14';c.lineWidth=h*.05;c.beginPath();c.moveTo(X(-.18),Y(-.3));c.lineTo(X(.06),Y(.16));c.moveTo(X(-.18),Y(.3));c.lineTo(X(.06),Y(-.16));c.stroke();
    for(let i=0;i<7;i++){c.fillStyle=i%2?'#1c4f86':'#b8321f';c.fillRect(X(.2+i*.15),0,w*.018,h)}c.fillStyle='#7a4a12';for(let i=0;i<12;i++)glyphe(c,X(.24+i*.085),Y(0),h*.09,i*5+2)});
  const m=std({map:TEX.sarco,roughness:.34,metalness:.75,envMapIntensity:1.3,emissive:0x1c1203});MAT.sarco=MAT.sarco||m;const g=new T.Group;g.add(boite(2.9,.22,1.3,MAT.gres,0,.11,0),objet(GEO.sarco,MAT.sarco,0,.24,0));return g}
const jarre=()=>{GEO.jarre=GEO.jarre||tour([[0,0],[.14,0],[.2,.14],[.22,.34],[.17,.5],[.12,.54],[.15,.6],[.13,.7],[0,.74]],18);return objet(GEO.jarre,MAT.gres)};
function obelisque(){const g=new T.Group,c=objet(new T.CylinderGeometry(.17,.34,2.6,4),MAT.gres,0,1.5,0),p=objet(new T.ConeGeometry(.24,.34,4),MAT.or,0,2.97,0);c.rotation.y=p.rotation.y=Math.PI/4;c.userData.propre=p.userData.propre=1;g.add(boite(.8,.2,.8,MAT.gres,0,.1,0),c,p);return g}
/* l'œil du pharaon : une pyramide dorée dont le sommet tourne */
function oeilPharaon(){const g=new T.Group,m=std({color:0xd8a23c,roughness:.42,metalness:.6,envMapIntensity:1.1,emissive:0x5a3c0c}),p=objet(new T.CylinderGeometry(.26,1.25,1.3,4),m,0,.65,0);p.rotation.y=Math.PI/4;p.userData.propre=2;
  const t=new T.Group;t.position.y=1.62;t.add(objet(new T.SphereGeometry(.3,24,16),MAT.oeil,0,0,0,0));const a=objet(new T.TorusGeometry(.33,.05,8,28),MAT.laiton);a.rotation.x=T2;t.add(a);
  for(const s of[-1,1]){const c=objet(new T.CylinderGeometry(.1,.2,.34,16,1,true),MAT.laiton,s*.42,0,0);c.rotation.z=-s*T2;c.material.side=T.DoubleSide;const l=objet(new T.CircleGeometry(.19,16),MAT.lentille,s*.6,0,0,0);l.rotation.y=s*T2;c.userData.propre=l.userData.propre=1;t.add(c,l);if(s<0)g.userData.second=[c,l]}
  g.add(boite(2,.16,2,MAT.gres,0,.08,0),p,t);g.userData.tete=t;return g}
function armure(k=0){const g=new T.Group,a=MAT.acier;GEO.cuirasse=GEO.cuirasse||tour([[0,0],[.24,0],[.2,.55],[.3,.95],[.38,1.3],[.3,1.5],[.12,1.56],[0,1.56]],20);
  const c=objet(GEO.cuirasse,a,0,.36,0);c.scale.z=1.2;g.add(boite(.95,.36,.95,MAT.bois,0,.18,0),c);GEO.boule=GEO.boule||new T.SphereGeometry(1,18,12);
  for(const s of[-1,1]){const e=objet(GEO.boule,a,0,1.72,s*.46);e.scale.set(.2,.15,.2);g.add(e,membre([0,1.66,s*.5],[.16,1.1,s*.48],.085,a))}
  const t=objet(GEO.boule,a,0,2.08,0);t.scale.set(.21,.24,.2);const pl=boite(.42,.16,.06,k%2?MAT.velours:MAT.pourpre,-.04,2.34,0);g.add(t,pl,boite(.06,1.25,.13,a,.4,.98,0),boite(.07,.07,.46,MAT.laiton,.4,1.6,0),boite(.06,.2,.07,MAT.bois,.4,1.74,0));return g}
function coffreFort(){const g=new T.Group;TEX.coffreHaut=TEX.coffreHaut||peinte(256,256,(c,w)=>{c.fillStyle='#7c8794';c.fillRect(0,0,w,w);c.strokeStyle='#49525d';c.lineWidth=12;c.strokeRect(6,6,w-12,w-12);c.strokeStyle='#aab5c1';c.lineWidth=3;c.strokeRect(26,26,w-52,w-52);c.strokeStyle='#5a646f';c.lineWidth=2;c.strokeRect(30,30,w-60,w-60);
    c.fillStyle='#d2d9e0';for(let i=0;i<6;i++)for(const[x,y]of[[20+i*43.2,13],[20+i*43.2,w-13],[13,20+i*43.2],[w-13,20+i*43.2]]){c.beginPath();c.arc(x,y,4.6,0,TAU);c.fill()}
    c.fillStyle='#4a3208';c.beginPath();c.roundRect(w*.27,w*.37,w*.46,w*.26,10);c.fill();c.fillStyle='#e0b452';c.beginPath();c.roundRect(w*.29,w*.39,w*.42,w*.22,7);c.fill();c.fillStyle='#7a5512';for(let i=0;i<3;i++)c.fillRect(w*.34,w*(.435+i*.05),w*(i==1?.32:.24),5)});
  MAT.coffreHaut=MAT.coffreHaut||std({map:TEX.coffreHaut,roughness:.46,metalness:.35,envMapIntensity:.8,emissive:0x07090c});const ht=new T.Mesh(new T.PlaneGeometry(1.2,1.3).rotateX(-T2),MAT.coffreHaut);ht.position.y=1.556;ht.receiveShadow=true;ht.userData.propre=1;g.add(ht);g.add(boite(1.2,1.55,1.3,MAT.fonte,0,.775,0),boite(.08,1.3,1.06,MAT.acier,.63,.8,0));GEO.volant=GEO.volant||new T.TorusGeometry(.26,.04,8,24);const v=objet(GEO.volant,MAT.laiton,.72,.86,0);v.rotation.y=T2;g.add(v,boite(.05,.5,.05,MAT.laiton,.72,.86,0),boite(.05,.05,.5,MAT.laiton,.72,.86,0),boite(.05,.14,.14,MAT.laiton,.69,1.28,.3));return g}
function lingots(){const g=new T.Group;GEO.lingot=GEO.lingot||(()=>{const e=new T.CylinderGeometry(.5,.62,.22,4,1);e.rotateY(Math.PI/4);e.scale(.95,1,.48);return e})();let y=.11;
  for(const[n,m]of[[3,3],[2,3],[1,2]]){for(let i=0;i<n;i++)for(let j=0;j<m;j++)g.add(objet(GEO.lingot,MAT.or,(i-(n-1)/2)*.86,y,(j-(m-1)/2)*.46));y+=.23}return g}
function sacOr(){const g=new T.Group;GEO.sac=GEO.sac||tour([[0,0],[.3,.02],[.4,.2],[.38,.42],[.22,.6],[.12,.66],[.2,.78],[0,.74]],16);g.add(objet(GEO.sac,MAT.toile));GEO.piece=GEO.piece||new T.CylinderGeometry(.09,.09,.025,14);
  for(let i=0;i<7;i++){const p=objet(GEO.piece,MAT.or,.4+Math.random()*.4,.02+i*.004,(Math.random()-.5)*.7);p.rotation.y=Math.random()*3;g.add(p)}return g}
function camera(){const g=new T.Group,t=new T.Group;g.add(boite(.5,.08,.08,MAT.sombre,.25,.14,0));t.position.set(.5,0,0);const c=boite(.78,.3,.34,MAT.blanc,.12,0,0),o=objet(new T.CylinderGeometry(.13,.15,.16,16),MAT.sombre,.56,0,0);o.rotation.z=T2;o.userData.propre=1;
  const l=objet(new T.CircleGeometry(.09,14),MAT.lentille,.645,0,0,0);l.rotation.y=T2;l.userData.propre=1;const v=objet(new T.SphereGeometry(.055,8,6),MAT.voyant,-.1,.17,.1,0);v.userData.propre=1;t.add(c,o,l,v,boite(.84,.04,.4,MAT.blanc,.14,.17,0));g.add(t);g.userData.tete=t;g.userData.voyant=v;return g}

/* ================= le gardien ================= */
const GARDE={g:null,x:0,z:0,cap:0,u:0,sens:1,pas:0,bulle:0};
function gardien(){const g=new T.Group,u=MAT.uniforme,n=MAT.sombre,c=objet(new T.CapsuleGeometry(.36,.6,6,16),u,0,1.36,0);c.scale.set(.74,1,1.2);g.add(c,boite(.56,.1,.9,n,0,1.02,0));
  const J=[-1,1].map(s=>{const p=new T.Group;p.position.set(0,.98,s*.2);p.add(membre([0,0,0],[0,-.72,0],.15,n));const so=objet(new T.SphereGeometry(.17,12,8),n,.1,-.9,0);so.scale.set(1.75,.6,1);p.add(so);g.add(p);return p});
  for(const s of[-1,1])g.add(boite(.3,.06,.26,MAT.or,0,1.95,s*.43),boite(.34,.03,.06,MAT.or,0,1.93,s*.57));
  const t=objet(new T.SphereGeometry(.25,20,14),MAT.peau,.02,2.14,0),k=objet(new T.CylinderGeometry(.3,.27,.16,24),u,0,2.36,0),d=objet(new T.CylinderGeometry(.34,.3,.06,24),u,0,2.47,0),v=objet(new T.CylinderGeometry(.3,.3,.03,20,1,false,0,Math.PI),n,.12,2.29,0),e=objet(new T.SphereGeometry(.06,10,8),MAT.or,.29,2.38,0);v.scale.x=1.45;const ga=objet(new T.TorusGeometry(.3,.028,8,28),MAT.or,0,2.505,0),bo=objet(new T.SphereGeometry(.07,10,8),MAT.or,0,2.5,0);ga.rotation.x=T2;bo.scale.y=.5;const co=objet(new T.TorusGeometry(.2,.045,8,20),MAT.blanc,.02,1.96,0);co.rotation.x=T2;g.add(t,k,d,v,e,ga,bo,co);
  const bg=new T.Group;bg.position.set(0,1.78,-.5);bg.add(membre([0,0,0],[.04,-.62,0],.1,u),objet(new T.SphereGeometry(.1,10,8),MAT.peau,.05,-.72,0));g.add(bg);
  g.add(membre([0,1.78,.5],[.22,1.42,.5],.1,u),membre([.22,1.42,.5],[.6,1.4,.44],.09,u),objet(new T.SphereGeometry(.1,10,8),MAT.peau,.66,1.4,.43));
  const la=objet(new T.CylinderGeometry(.085,.06,.44,14),n,.86,1.4,.42),le=objet(new T.CircleGeometry(.08,14),MAT.lentille,1.085,1.4,.42,0);la.rotation.z=-T2;le.rotation.y=T2;g.add(la,le);
  /* la bulle au-dessus de sa tête quand il entend quelque chose */
  const b=new T.Sprite(new T.SpriteMaterial({map:peinte(128,128,(c,w)=>{c.fillStyle='#ffd23c';c.beginPath();c.arc(w/2,w/2,w*.46,0,TAU);c.fill();c.fillStyle='#1a1206';c.font='900 96px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('?',w/2,w/2+6)}),depthTest:false,transparent:true,toneMapped:false}));b.position.set(0,3.3,0);b.renderOrder=9;g.add(b);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});const pz=new T.PlaneGeometry(1,1);pz.translate(.5,0,0);pz.rotateX(-T2);const pin=new T.Mesh(pz,new T.MeshBasicMaterial({map:peinte(256,128,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(255,236,190,.9)');q.addColorStop(.25,'rgba(255,236,190,.34)');q.addColorStop(1,'rgba(255,236,190,0)');c.fillStyle=q;c.beginPath();c.moveTo(0,h*.46);c.lineTo(w,h*.04);c.lineTo(w,h*.96);c.lineTo(0,h*.54);c.fill()}),transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));pin.renderOrder=2;pin.visible=false;RACINE.add(pin);GARDE.pinceau=pin;GARDE.g=g;GARDE.J=J;GARDE.bras=bg;GARDE.b=b;g.visible=false;RACINE.add(g)}
function poseGardien(dt,marche){const G0=GARDE,g=G0.g;g.position.set(G0.x,Math.abs(Math.sin(G0.pas))*.035,G0.z);g.rotation.y=-G0.cap;const s=Math.sin(G0.pas)*(marche?.5:0);G0.J[0].rotation.z=s;G0.J[1].rotation.z=-s;G0.bras.rotation.z=-s*.8;
  G0.bulle=Math.max(0,G0.bulle-dt);G0.b.visible=G0.bulle>0;G0.b.scale.setScalar(.95*Math.min(1,(1.1-G0.bulle)*8,G0.bulle*6))}

/* ================= les trésors ================= */
function peintJoconde(c,w,h){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#7f9a8a');g.addColorStop(.45,'#a9a67a');g.addColorStop(1,'#4a4a34');c.fillStyle=g;c.fillRect(0,0,w,h);
  /* paysage : montagnes bleutées, chemin qui serpente, pont */
  c.fillStyle='#5f8088';c.beginPath();c.moveTo(0,h*.42);for(let i=0;i<=12;i++)c.lineTo(i/12*w,h*(.34+.07*Math.sin(i*1.9)+.03*Math.sin(i*4.1)));c.lineTo(w,h*.56);c.lineTo(0,h*.56);c.fill();
  c.strokeStyle='#c9b98a';c.lineWidth=w*.03;c.beginPath();c.moveTo(w*.08,h*.62);c.bezierCurveTo(w*.3,h*.5,w*.02,h*.46,w*.2,h*.38);c.stroke();c.fillStyle='#3a4a3a';c.fillRect(0,h*.6,w,h*.4);
  /* la dame : robe sombre, châle, mains croisées (des ailes), tête de canard */
  c.fillStyle='#2c2a1e';c.beginPath();c.moveTo(w*.06,h);c.quadraticCurveTo(w*.12,h*.56,w*.4,h*.5);c.lineTo(w*.6,h*.5);c.quadraticCurveTo(w*.9,h*.56,w*.95,h);c.fill();
  c.fillStyle='#3c3a2a';c.beginPath();c.ellipse(w*.5,h*.47,w*.3,h*.26,0,Math.PI*.95,Math.PI*2.05);c.fill();
  c.fillStyle='#f3c63a';c.beginPath();c.moveTo(w*.42,h*.56);c.lineTo(w*.58,h*.56);c.lineTo(w*.56,h*.42);c.lineTo(w*.44,h*.42);c.fill();c.beginPath();c.ellipse(w*.5,h*.31,w*.165,h*.14,0,0,TAU);c.fill();
  c.fillStyle='#2a2216';c.beginPath();c.ellipse(w*.5,h*.27,w*.2,h*.14,0,Math.PI*1.02,Math.PI*1.98);c.lineTo(w*.69,h*.5);c.quadraticCurveTo(w*.6,h*.4,w*.64,h*.27);c.lineTo(w*.36,h*.27);c.quadraticCurveTo(w*.4,h*.4,w*.31,h*.5);c.fill();
  c.fillStyle='#16130e';for(const s of[-1,1]){c.beginPath();c.arc(w*(.5+s*.07),h*.295,w*.02,0,TAU);c.fill()}
  c.fillStyle='#ee7d1c';c.beginPath();c.ellipse(w*.5,h*.365,w*.095,h*.034,0,0,TAU);c.fill();c.strokeStyle='#8a3f08';c.lineWidth=w*.01;c.beginPath();c.arc(w*.5,h*.345,w*.085,.25,Math.PI-.25);c.stroke();
  c.fillStyle='#f3c63a';for(const s of[-1,1]){c.beginPath();c.ellipse(w*(.5+s*.1),h*.83,w*.17,h*.05,s*-.25,0,TAU);c.fill()}
  /* vernis jauni et craquelures */
  c.fillStyle='rgba(120,90,20,.22)';c.fillRect(0,0,w,h);c.strokeStyle='rgba(30,20,5,.18)';c.lineWidth=1;const r=graine(4);for(let i=0;i<90;i++){const x=r()*w,y=r()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*30,y+(r()-.5)*30);c.stroke()}}
function peintVase(c,w,h){c.fillStyle='#f4f6f8';c.fillRect(0,0,w,h);const b='#1c4fa8';c.fillStyle=b;c.fillRect(0,0,w,h*.05);c.fillRect(0,h*.2,w,h*.035);c.fillRect(0,h*.52,w,h*.03);c.fillRect(0,h*.84,w,h*.04);c.fillRect(0,h*.95,w,h*.05);
  c.strokeStyle=b;c.lineWidth=h*.022;for(let i=0;i<12;i++){const x=(i+.5)/12*w;c.beginPath();c.arc(x,h*.13,h*.045,0,TAU);c.stroke()}
  for(let i=0;i<6;i++){const x=(i+.5)/6*w;c.fillStyle=b;for(let k=0;k<7;k++){c.save();c.translate(x,h*.68);c.rotate(k/7*TAU);c.beginPath();c.ellipse(0,-h*.075,h*.028,h*.06,0,0,TAU);c.fill();c.restore()}c.fillStyle='#f4f6f8';c.beginPath();c.arc(x,h*.68,h*.03,0,TAU);c.fill()}
  c.lineWidth=h*.018;c.beginPath();for(let i=0;i<=48;i++)c.lineTo(i/48*w,h*(.37+.07*Math.sin(i/48*TAU*8)));c.stroke();c.beginPath();for(let i=0;i<=48;i++)c.lineTo(i/48*w,h*(.37-.07*Math.sin(i/48*TAU*8)));c.stroke()}
function peintMasque(c,w,h){const X=x=>w/2+x*w/2,Y=y=>h*(1-(y+1.05)/2.2);c.fillStyle='#e0ac3a';c.fillRect(0,0,w,h);
  /* némès rayé or et lapis autour du visage */
  for(let i=-14;i<=14;i++){c.fillStyle=i%2?'#1b4b94':'#e6b43e';c.beginPath();const a=i*.105;c.moveTo(X(0),Y(.55));c.lineTo(X(Math.sin(a)*2.2),Y(.55-Math.cos(a)*2.2+1.6*0));c.lineTo(X(Math.sin(a+.105)*2.2),Y(.55-Math.cos(a+.105)*2.2));c.fill()}
  for(let i=0;i<9;i++){c.fillStyle=i%2?'#1b4b94':'#e6b43e';c.beginPath();c.ellipse(X(0),Y(.42),w*(.47-i*.03),h*(.36-i*.02),0,Math.PI,TAU);c.fill()}
  /* visage */
  c.fillStyle='#f0c458';c.beginPath();c.moveTo(X(-.36),Y(.46));c.quadraticCurveTo(X(-.4),Y(-.2),X(0),Y(-.42));c.quadraticCurveTo(X(.4),Y(-.2),X(.36),Y(.46));c.quadraticCurveTo(X(0),Y(.62),X(-.36),Y(.46));c.fill();
  for(const s of[-1,1]){c.fillStyle='#14110c';c.beginPath();c.ellipse(X(s*.17),Y(.16),w*.062,h*.022,0,0,TAU);c.fill();c.fillStyle='#f7f3e6';c.beginPath();c.ellipse(X(s*.17),Y(.16),w*.042,h*.013,0,0,TAU);c.fill();c.fillStyle='#14110c';c.beginPath();c.arc(X(s*.17),Y(.16),w*.016,0,TAU);c.fill();
    c.strokeStyle='#1b4b94';c.lineWidth=w*.016;c.beginPath();c.moveTo(X(s*.07),Y(.27));c.quadraticCurveTo(X(s*.18),Y(.31),X(s*.33),Y(.25));c.stroke();c.strokeStyle='#14110c';c.lineWidth=w*.01;c.beginPath();c.moveTo(X(s*.23),Y(.16));c.lineTo(X(s*.36),Y(.15));c.stroke()}
  c.strokeStyle='#b07c1c';c.lineWidth=w*.012;c.beginPath();c.moveTo(X(-.02),Y(.12));c.lineTo(X(-.05),Y(-.08));c.lineTo(X(.05),Y(-.08));c.stroke();c.fillStyle='#a5521c';c.beginPath();c.ellipse(X(0),Y(-.2),w*.07,h*.014,0,0,TAU);c.fill();
  /* cobra au front, barbe tressée, collier */
  c.fillStyle='#1b4b94';c.beginPath();c.ellipse(X(0),Y(.56),w*.035,h*.05,0,0,TAU);c.fill();c.fillStyle='#c22a1c';c.beginPath();c.arc(X(0),Y(.58),w*.014,0,TAU);c.fill();
  for(let i=0;i<7;i++){c.fillStyle=i%2?'#1b4b94':'#e6b43e';c.fillRect(X(-.06),Y(-.44-i*.075),w*.06,h*.036)}
}
const TRESORS={
  tableau(){const g=new T.Group,p=new T.Group,w=1.25,h=1.6;TEX.joconde=TEX.joconde||peinte(384,512,peintJoconde);
    const cadre=boite(h+.3,.1,w+.3,MAT.or,0,0,0),bord=boite(h+.1,.14,w+.1,std({color:0x6a4a14,roughness:.5,metalness:.6}),0,0,0),t=new T.Mesh(new T.PlaneGeometry(w,h),std({map:TEX.joconde,roughness:.55,envMapIntensity:.2}));t.rotation.set(-T2,0,-T2);t.position.y=.075;t.receiveShadow=true;
    p.add(cadre,bord,t);p.rotation.z=.42;p.position.set(.05,.52,0);g.add(p,boite(.5,.5,.9,MAT.bois,.42,.25,0));g.userData.o=p;return g},
  vase(){const g=new T.Group;TEX.vase=TEX.vase||peinte(512,512,peintVase,1);const v=objet(tour([[0,0],[.22,0],[.24,.06],[.3,.3],[.43,.62],[.45,.86],[.35,1.08],[.2,1.2],[.17,1.3],[.25,1.42],[.21,1.44],[.13,1.33],[0,1.3]],40),std({map:TEX.vase,roughness:.16,envMapIntensity:.9}));v.scale.setScalar(1.12);g.add(v);g.userData.o=v;return g},
  masque(){const g=new T.Group,S=new T.Shape,P=[[0,1.05],[.42,.98],[.66,.7],[.78,.2],[.86,-.5],[.82,-.86],[.46,-.9],[.3,-.6],[.12,-.52],[.1,-1.05]];S.moveTo(P[0][0],P[0][1]);P.slice(1).forEach(p=>S.lineTo(p[0],p[1]));P.slice(0,-1).reverse().forEach(p=>S.lineTo(-p[0],p[1]));S.lineTo(-.1,-1.05);
    const e=new T.ExtrudeGeometry(S,{depth:.12,bevelEnabled:true,bevelSize:.07,bevelThickness:.12,bevelSegments:4,curveSegments:8});const po=e.attributes.position,uv=e.attributes.uv;for(let i=0;i<po.count;i++)uv.setXY(i,(po.getX(i)+1)/2,(po.getY(i)+1.05)/2.2);
    TEX.masque=TEX.masque||peinte(512,560,peintMasque);const m=new T.Mesh(e,std({map:TEX.masque,roughness:.4,metalness:.7,envMapIntensity:1.4,emissive:0x3a2606}));m.castShadow=true;m.scale.setScalar(.78);m.rotation.set(-T2,0,-T2);const p=new T.Group;p.add(m);p.rotation.z=.36;p.position.set(0,.5,0);
    const c=objet(GEO.boule,MAT.pourpre,.1,.12,0);c.scale.set(.86,.2,.78);g.add(p,c);g.userData.o=p;return g},
  couronne(){const g=new T.Group,k=new T.Group,c=objet(GEO.boule,MAT.pourpre,0,.14,0);c.scale.set(.86,.2,.86);const mo=MAT.or.clone();mo.side=T.DoubleSide;k.add(objet(new T.CylinderGeometry(.43,.4,.24,36,1,true),mo,0,.12,0));
    for(const y of[.01,.24]){const tq=objet(new T.TorusGeometry(y?.435:.405,.035,8,36),MAT.or,0,y,0);tq.rotation.x=T2;k.add(tq)}
    const cap=objet(new T.SphereGeometry(.38,20,12,0,TAU,0,T2),std({color:0x7a0f1c,roughness:.95}),0,.2,0);cap.scale.y=.55;k.add(cap);
    for(let i=0;i<2;i++){const ar=objet(new T.TorusGeometry(.41,.038,8,28,Math.PI),MAT.or,0,.24,0);ar.rotation.y=i*T2;k.add(ar)}k.add(objet(new T.SphereGeometry(.085,14,10),MAT.or,0,.7,0),boite(.04,.2,.04,MAT.or,0,.86,0),boite(.13,.04,.04,MAT.or,0,.88,0));
    for(let i=0;i<8;i++){const a=i/8*TAU,x=Math.cos(a)*.435,z=Math.sin(a)*.435;if(i%2)k.add(objet(new T.ConeGeometry(.07,.2,4),MAT.or,x,.36,z),objet(new T.SphereGeometry(.045,10,8),MAT.blanc,x,.48,z));
      k.add(objet(new T.SphereGeometry(.058,10,8),std({color:[0xd81c2a,0x1c6fd8,0x1cb04a][i%3],roughness:.1,envMapIntensity:2,emissive:[0x6a060a,0x06206a,0x064a18][i%3]}),Math.cos(a+.39)*.44,.12,Math.sin(a+.39)*.44))}
    k.position.y=.3;k.scale.setScalar(1.2);g.add(c,k);g.userData.o=k;return g},
  diamant(){const g=new T.Group,c=objet(GEO.boule,MAT.nuit,0,.1,0);c.scale.set(.7,.14,.7);c.material=std({color:0x16121e,roughness:.95});
    const d=objet(tour([[0,0],[.52,.5],[.52,.56],[.3,.78],[0,.78]],8),std({color:0xe4f6ff,roughness:.03,metalness:.95,envMapIntensity:4.2,flatShading:true,emissive:0x3f8fd0,emissiveIntensity:.7}));d.scale.setScalar(.82);d.position.y=.24;const k=new T.Group;k.add(d);
    TEX.etoile=TEX.etoile||peinte(128,128,(c,w)=>{const q=c.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);q.addColorStop(0,'#fff');q.addColorStop(.12,'rgba(210,235,255,.9)');q.addColorStop(.4,'rgba(140,200,255,.12)');q.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=q;c.fillRect(0,0,w,w);c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=2.5;c.beginPath();c.moveTo(4,w/2);c.lineTo(w-4,w/2);c.moveTo(w/2,4);c.lineTo(w/2,w-4);c.stroke()});
    g.userData.etoiles=[0,1,2,3].map(i=>{const s=new T.Sprite(new T.SpriteMaterial({map:TEX.etoile,blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}));s.position.set(Math.cos(i*1.7)*.34,.62+.2*(i%2),Math.sin(i*1.7)*.34);s.renderOrder=8;k.add(s);return s});
    g.add(c,k);g.userData.o=k;g.userData.tourne=d;return g}};
/* le présentoir du trésor, au bout de la salle : socle, cloche de verre, cordon, lumière */
function presentoir(g,D){const x=SALLE.La/2-(SALLE.h?.95:1.28),p=new T.Group,t=TRESORS[D.butin.cle](),verre=D.butin.cle==='diamant'||D.butin.cle==='couronne';p.position.set(x,0,0);
  p.add(boite(1.5,.5,1.5,MAT.socle,0,.25,0),boite(1.62,.08,1.62,MAT.laiton,0,.54,0));t.position.y=.58;p.add(t);let v=null;
  if(verre){v=new T.Group;const m=new T.Mesh(new T.BoxGeometry(1.3,1.25,1.3),MAT.verre);m.renderOrder=3;m.userData.propre=1;v.add(m,new T.LineSegments(new T.EdgesGeometry(m.geometry),MAT.arete));v.position.y=1.22;p.add(v)}
  if(!SALLE.h)p.scale.setScalar(.84);for(const s of[-1,1])cordon(g,x-.66,s*1.12,x+.56,s*1.12);g.add(p);const o=t.userData.o;return{g:p,t,o,v,x,y0:o.position.y,s0:o.scale.x,pris:0}}
/* u de 0 à 1 : la cloche se lève, le trésor monte, scintille et file dans le sac */
function animeTresor(tr,u,dt){const o=tr.o,a=lisse(u/.45),b=lisse((u-.55)/.45);o.position.y=tr.y0+a*1.5+b*3;o.rotation.y=(tr.ry||0)+a*a*5+b*9;o.scale.setScalar(tr.s0*(1+a*.25)*(1-b));if(tr.v){tr.v.position.y=1.22+lisse(u/.3)*5;tr.v.visible=u<.3}o.visible=u<.995;tr.pris=u}
function remetTresor(tr){tr.o.position.y=tr.y0;tr.o.scale.setScalar(tr.s0);tr.o.rotation.y=tr.ry||0;tr.o.visible=true;tr.pris=0;if(tr.v){tr.v.position.y=1.22;tr.v.visible=true}}

/* ================= les cinq salles ================= */
const SALLES=[
 {cle:'hall',nom:'Le grand hall',c:'#ffcf50',sys:'ronde',sol:'hall',mur:'hall',allure:'sur la pointe des pieds',butin:{cle:'tableau',le:'le tableau',nom:'Mona Coin-Coin',e:'🖼️'},
  meuble(g){const x=Ld()*.3,z=SALLE.Lc/2-1.25;for(const sx of[-1,1])for(const sz of[-1,1]){const c=colonne();c.scale.setScalar(.86);c.position.set(aC()+sx*x,0,sz*z);g.add(c)}const r=rosace();r.position.set(aC(),.012,0);g.add(r)}},
 {cle:'galerie',nom:'La galerie des antiques',c:'#7fe0b0',sys:'plafond',sol:'galerie',mur:'galerie',allure:'à pas de fourmi',butin:{cle:'vase',le:'le vase',nom:'le vase de l’empereur',e:'🏺'},
  meuble(g){const z=SALLE.Lc/2-1.15,l=Ld()+.6,t=tapis(l,2.5);t.position.x=aC();g.add(t);[-.34,.34].forEach((f,i)=>{for(const s of[-1,1]){const b=buste(i+(s>0));b.position.set(aC()+f*Ld(),0,s*z);b.rotation.y=s*T2;g.add(b)}});
    for(const s of[-1,1]){const j=jarre();j.scale.setScalar(.9);const v=vitrine(j);v.position.set(aC(),0,s*z);g.add(v)}}},
 {cle:'egypte',nom:'La salle d’Égypte',c:'#ffb347',sys:'phare',sol:'egypte',mur:'egypte',allure:'en crabe',butin:{cle:'masque',le:'le masque d’or',nom:'le masque du pharaon',e:'👑'},
  meuble(g,D){const z=SALLE.Lc/2-1.05,o=oeilPharaon();o.position.set(aC(),0,0);g.add(o);D.anim.oeil=o;[[-.26,1],[.26,-1]].forEach(([f,s])=>{const q=sarcophage();q.position.set(aC()+f*Ld(),0,s*z);q.rotation.y=s>0?0:Math.PI;g.add(q)});
    for(const s of[-1,1]){const ob=obelisque();ob.position.set(aF()+.25,0,s*(SALLE.Lc/2-.75));g.add(ob)}[[.3,1],[.38,1],[-.3,-1],[-.38,-1]].forEach(([f,s],i)=>{const j=jarre();j.position.set(aC()+f*Ld(),0,s*(z+.2+(i%2)*.1));g.add(j)})}},
 {cle:'trone',nom:'La salle du trône',c:'#c3a8ff',sys:'cameras',sol:'trone',mur:'trone',allure:'à reculons',butin:{cle:'couronne',le:'la couronne',nom:'la couronne du roi',e:'👑'},
  meuble(g,D){const z=SALLE.Lc/2-.85,l=Ld()+.6,t=tapis(l,2.3,'#5a1418','#d6ad52');t.position.x=aC();g.add(t);[-.36,-.12,.12,.36].forEach((f,i)=>{const s=i%2?1:-1,a=armure(i);a.position.set(aC()+f*Ld(),0,s*z);a.rotation.y=s*T2;g.add(a)});
    D.anim.cams=[[-.3,1],[.3,-1],[.32,1],[-.32,-1]].map(([f,s])=>{const c=camera();c.position.set(aC()+f*Ld(),1.9,s*(SALLE.Lc/2));c.rotation.y=s*T2;c.userData.cote=s;g.add(c);return c})}},
 {cle:'coffre',nom:'La chambre forte',c:'#7fd4ff',sys:'tout',sol:'coffre',mur:'coffre',allure:'à pas de géant',butin:{cle:'diamant',le:'le diamant',nom:'le diamant Étoile de minuit',e:'💎'},
  meuble(g,D){const z=SALLE.Lc/2-.8;[[-.3,-1],[.05,1],[.36,-1]].forEach(([f,s])=>{const c=coffreFort();c.position.set(aC()+f*Ld(),0,s*z);c.rotation.y=s*T2;g.add(c)});[[-.08,-1],[.3,1]].forEach(([f,s])=>{const l=lingots();l.position.set(aC()+f*Ld(),0,s*(z-.25));l.rotation.y=f*5;g.add(l)});
    [[-.32,1],[.14,-1],[-.2,1]].forEach(([f,s],i)=>{const q=sacOr();q.position.set(aC()+f*Ld(),0,s*(z-.1+i*.12));q.rotation.y=i*2.1;g.add(q)});
    D.anim.cams=[[.12,1]].map(([f,s])=>{const c=camera();c.position.set(aC()+f*Ld(),1.9,s*(SALLE.Lc/2));c.rotation.y=s*T2;c.userData.cote=s;g.add(c);return c})}}];

/* ================= construction ================= */
/* le cadrage du moteur, puis la forme de l'image au sol : si le projecteur écrase l'écran large en carré, on dessine pour un carré (ronds ronds, textes non écrasés) */
function cadreM(){cadre();const as=innerWidth/innerHeight,c=CFG.forme==='c'&&as>1.02,h=document.documentElement;h.classList.toggle('carre',c);h.style.setProperty('--ex',as.toFixed(4));if(!c)return as;CAM.aspect=1;CAM.updateProjectionMatrix();V.WH=V.W=V.zB-V.zH;return 1}
function mesure(){const as=cadreM(),Xe=V.WH/2,Ze=(V.zB-V.zH)/2,k=1-HM/V.cam.y;SALLE.h=CFG.sens==='h'||(CFG.sens==='auto'&&as>1.25);
  SALLE.La=2*(SALLE.h?Xe:Ze)*k;SALLE.Lc=2*(SALLE.h?Ze:Xe)*k;SALLE.zF=SALLE.h?1.7:2.1;SALLE.zE=SALLE.h?1.15:1;RACINE.rotation.y=SALLE.h?0:T2;RACINE.updateMatrixWorld(true);SALLE.dim=SALLE.La.toFixed(2)+'x'+SALLE.Lc.toFixed(2)}
function jetteGroupe(g){g.traverse(o=>{if(o.userData.propre&&o.geometry)o.geometry.dispose();if(o.userData.tex)o.userData.tex.dispose()});g.removeFromParent()}
function murs(g,D){const{La,Lc}=SALLE,E=7,face=len=>{const k=D.mur+len.toFixed(1),c=TEX.murs=TEX.murs||{};if(!c[k]){const t=TEX.mur[D.mur].clone();t.repeat.set(len/8.8,1);t.needsUpdate=true;c[k]=std({map:t,roughness:.9,envMapIntensity:.1,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.07})}return c[k]},h=MAT.murHaut;
  const mk=(l,p,x,z,i,len)=>{const M=[h,h,h,h,h,h];M[i]=face(len);const m=new T.Mesh(new T.BoxGeometry(l,HM,p),M);m.position.set(x,HM/2,z);m.receiveShadow=true;m.userData.propre=1;g.add(m)};
  mk(La+2*E,E,0,Lc/2+E/2,5,La+2*E);mk(La+2*E,E,0,-Lc/2-E/2,4,La+2*E);mk(E,Lc,La/2+E/2,0,1,Lc);mk(E,Lc,-La/2-E/2,0,0,Lc)}
function porte(g){const x=-SALLE.La/2,b=MAT.bois;g.add(boite(.06,1.95,2.3,MAT.nuit,x+.03,.975,0),boite(.14,2.05,.16,b,x+.07,1.02,-1.23),boite(.14,2.05,.16,b,x+.07,1.02,1.23),boite(.14,.16,2.62,b,x+.07,2.08,0));
  for(const s of[-1,1]){const v=new T.Group;v.position.set(x+.1,0,s*1.13);v.add(boite(1.05,1.9,.08,MAT.porte,.525,.95,0),objet(new T.SphereGeometry(.06,8,6),MAT.laiton,.92,.95,s*.08));v.rotation.y=-s*1.25;g.add(v)}}
function construit(i){const D=SALLES[i];if(D.g){RACINE.remove(D.g);jetteGroupe(D.g)}const g=D.g=new T.Group;D.dim=SALLE.dim;D.anim={};
  GEO.sol=GEO.sol||(()=>{const e=new T.PlaneGeometry(46,46);e.rotateX(-T2);const p=e.attributes.position,uv=e.attributes.uv;for(let k=0;k<p.count;k++)uv.setXY(k,p.getX(k)/8,p.getZ(k)/8);return e})();
  MAT.sol[D.sol]=MAT.sol[D.sol]||{hall:solHall,galerie:solGalerie,egypte:solEgypte,trone:solTrone,coffre:solCoffre}[D.sol]();TEX.mur[D.mur]=TEX.mur[D.mur]||peinte(1024,256,MURS[D.mur],1);
  const s=new T.Mesh(GEO.sol,MAT.sol[D.sol]);s.receiveShadow=true;g.add(s);murs(g,D);porte(g);D.meuble(g,D);D.tresor=presentoir(g,D);g.visible=false;RACINE.add(g);return g}
/* les cases en pointillé : la porte d'un côté, le trésor de l'autre. Dedans, on est à l'abri. */
function zones(){if(SALLE.zm){RACINE.remove(SALLE.zm,SALLE.dep);SALLE.zm.dispose()}const L=[],{La,Lc}=SALLE,m=.3;
  for(const[x0,x1]of[[-La/2+m,aE()],[aF(),La/2-m]]){const z0=-Lc/2+m,z1=Lc/2-m;for(const[ax,az,bx,bz]of[[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]]){const l=Math.hypot(bx-ax,bz-az),n=Math.max(2,Math.round(l/.58));for(let i=0;i<n;i++){const t=(i+.5)/n;L.push([ax+(bx-ax)*t,az+(bz-az)*t,Math.atan2(bz-az,bx-ax)])}}}
  GEO.tiret=GEO.tiret||new T.PlaneGeometry(.36,.135).rotateX(-T2);const im=SALLE.zm=new T.InstancedMesh(GEO.tiret,MAT.tiret,L.length);im.frustumCulled=false;im.renderOrder=1;L.forEach(([x,z,a],i)=>{_e.set(0,-a,0);im.setMatrixAt(i,_m.compose(_p.set(x,.022,z),_q.setFromEuler(_e),_s.set(1,1,1)))});RACINE.add(im);
  /* le mot « DÉPART », lisible depuis la porte */
  TEX.depart=TEX.depart||peinte(512,128,(c,w,h)=>{c.fillStyle='rgba(10,12,18,.6)';c.beginPath();c.roundRect(40,8,w-80,h-16,56);c.fill();c.font='400 86px "Lilita One",system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f7ead0';c.fillText('DÉPART',w/2,h/2+5)});
  if(!SALLE.dep){SALLE.dep=new T.Mesh(new T.PlaneGeometry(2.6,.65).rotateX(-T2).rotateY(-T2),new T.MeshBasicMaterial({map:TEX.depart,transparent:true,opacity:.9,depthWrite:false,toneMapped:false}));SALLE.dep.renderOrder=1}SALLE.dep.position.set(-La/2+SALLE.zE/2+.06,.024,0);SALLE.dep.scale.setScalar(SALLE.h?1:.86);RACINE.add(SALLE.dep)}
/* photo d'un trésor pour les panneaux : rendue par le même moteur que la salle */
function photo(cle){const s=new T.Scene,t=TRESORS[cle](),c=new T.PerspectiveCamera(30,1,.1,30);s.background=new T.Color(0x1b2438);s.environment=sc.environment;s.add(t,new T.HemisphereLight(0xfff4e0,0x39405a,1.3));const d=new T.DirectionalLight(0xfff0d6,2.4);d.position.set(-2,5,2);s.add(d);
  const b=new T.Box3().setFromObject(t),m=b.getCenter(new T.Vector3),r=b.getSize(new T.Vector3).length()*.56;c.position.set(m.x-r*1.9,m.y+r*2.3,m.z+r*.5);c.lookAt(m);if(t.userData.etoiles)t.userData.etoiles.forEach(e=>e.scale.setScalar(.5));
  R.setPixelRatio(1);R.setSize(256,256,false);R.render(s,c);const u=R.domElement.toDataURL('image/jpeg',.9);t.traverse(o=>{if(o.geometry&&!Object.values(GEO).includes(o.geometry))o.geometry.dispose()});return u}
