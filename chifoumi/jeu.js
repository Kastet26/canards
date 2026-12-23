/* Pierre, feuille, ciseaux géant : un bureau géant vu du dessus, trois tapis, et le sol qui joue contre tout le monde.
   Le jeu ne voit pas les joueurs : il ne sait jamais combien il en reste. Le nombre de manches est donc fixé d'avance,
   la règle « plus personne en piste ? tout le monde revient » garantit qu'il reste toujours quelqu'un pour la finale,
   et face au boss chacun compte ses trois vies sur ses doigts.
   Étapes d'une manche : annonce → choix (chrono) → « Pierre… Feuille… Ciseaux ! » → duel sur chaque tapis → verdict → rangement.
   S'appuie sur ../aventure/kit.js (cadrage, lumière, sons, gerbes) et matieres.js, et sur ../soiree/listes.js (gages). */
'use strict';
(()=>{
const T2=Math.PI/2;
/* ---------- réglages ---------- */
const CFG={n:2,mode:'elim',diff:'normal',coups:1,gages:'famille',musique:1,lect:1,deux:1,bruit:1};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('chifoumi_reg')||'{}'))}catch(e){}
const REGL=[
  ['n','Joueurs',[[1,'2 à 4'],[2,'5 à 7'],[3,'8 à 11'],[4,'12 et plus']]],
  ['mode','Formule',[['elim','Élimination'],['gages','Gages']]],
  ['diff','Temps pour choisir',[['doux','Tranquille'],['normal','Normal'],['vif','Rapide']]],
  ['coups','Coups tordus du sol',[[1,'Oui'],[0,'Non']]],
  ['gages','Liste des gages',[['famille','Pour tous'],['adultes','Avec des gages pour adultes']]],
  ['musique','Musique du jeu',[[1,'Oui'],[0,'Non']]],
  ['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],
  ['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]],
  ['bruit','Bruitages',[[1,'Oui'],[0,'Non']]]];
const FORMULES={elim:'Battu par le sol ? Tu sors. S’il n’y a plus personne en piste, tout le monde revient. Ceux qui restent après la dernière manche affrontent le boss.',
  gages:'Personne ne sort : ceux qui sont battus par le sol font un gage ensemble. À la fin, tout le monde affronte le boss.'};
const TEMPS={doux:10,normal:7.5,vif:5.5};
const VIES=3,COUPS=['boss','boss','double','boss','double'];

/* ---------- les trois signes ---------- */
const SIGNES=[
  {nom:'Pierre',le:'la pierre',seul:'Seule la pierre',cri:'La pierre !',c:'#7fb2ff',tapis:'#142c66',fil:'#d3dcf2'},
  {nom:'Feuille',le:'la feuille',seul:'Seule la feuille',cri:'La feuille !',c:'#74e09a',tapis:'#0f4d2c',fil:'#d9efd6'},
  {nom:'Ciseaux',le:'les ciseaux',seul:'Seuls les ciseaux',cri:'Les ciseaux !',pl:1,c:'#ff8573',tapis:'#70121d',fil:'#f3d6cc'}];
/* le camp z contre le signe f du sol : 1 gagne, 0 égalité, -1 perd */
const cmp=(z,f)=>[0,1,-1][(z-f+3)%3];
const svg=d=>'<svg viewBox="0 0 100 100" fill="none" stroke="#10181f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const ICO=[
  svg('<path d="M16 60C12 42 27 25 48 23C69 21 87 35 87 54C87 70 70 80 48 80C31 80 19 73 16 60Z" fill="rgba(16,24,31,.2)"/><path d="M33 43C40 35 51 33 60 36" stroke-width="5"/>'),
  svg('<path d="M26 13H61L77 29V87H26Z" fill="rgba(255,255,255,.6)"/><path d="M61 13V29H77M38 46H65M38 58H65M38 70H55" stroke-width="5"/>'),
  svg('<circle cx="30" cy="75" r="12"/><circle cx="70" cy="75" r="12"/><path d="M37 65L68 13M63 65L32 13"/>')];
const duo=(a,b)=>'<div class="duo">'+ICO[a]+ICO[b]+'</div>';

/* ---------- matières ---------- */
const MAT={nat:{},sol:{},boss:{}},TAMP={};
let gPlan,gGalet,gLame,gAnse,gVis,tLueur,mOmbre,mPous,mEtinc,mBout,mAcier;
const G_BILLE=new T.SphereGeometry(1,10,8),G_CUBE=new T.BoxGeometry(1,1,1),G_PAPIER=new T.PlaneGeometry(1,1.5);
function matieres(){
  const n=512,F=nuage(n,4,5,.55,21),K=nuage(n,64,3,.6,5);
  /* galet : grain serré et veine claire */
  const roche=(a,b,ve,rug,o)=>{const[A,B,Vn]=pal(a,b,ve);return matStd(matiere({n,h:K,force:.7,col(k,x,y,q){mel(A,B,F[k]*.7+.5,q);const g=K[k]>.3?.78:K[k]<-.42?1.12:1,w=lisse(1-Math.abs((x+y*.4)/n-.66+F[k]*.1)/.016);for(let i=0;i<3;i++)q[i]=lerp(q[i]*g,Vn[i],w)},rug:k=>rug+K[k]*.08}),o)};
  MAT.nat.pierre=roche('#70767f','#b3b6b9','#f2efe6',.5,{envMapIntensity:.55});
  MAT.sol.pierre=roche('#15161b','#35373f','#d9a440',.26,{envMapIntensity:1});
  MAT.boss.pierre=roche('#c98a14','#f3c84a','#fff3c2',.3,{metalness:.9,envMapIntensity:1.5,emissive:0x5a3200,emissiveIntensity:.5});
  /* feuille de cahier */
  const page=(fond,trait,marge,trou)=>peinte(512,672,(c,w,h)=>{c.fillStyle=fond;c.fillRect(0,0,w,h);c.strokeStyle=trait;c.lineWidth=2.6;for(let y=80;y<h-16;y+=33){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
    c.strokeStyle=marge;c.lineWidth=3.2;c.beginPath();c.moveTo(80,0);c.lineTo(80,h);c.stroke();c.fillStyle=trou;for(const y of[.13,.5,.87]){c.beginPath();c.arc(36,h*y,11,0,TAU);c.fill()}});
  MAT.nat.papier=new T.MeshStandardMaterial({map:page('#fbf9f0','#8ab6e6','#ef8686','#3d2a1c'),roughness:.86,side:T.DoubleSide,envMapIntensity:.3});
  MAT.sol.papier=new T.MeshStandardMaterial({map:page('#17181e','#caa04c','#caa04c','#60421f'),roughness:.55,side:T.DoubleSide,envMapIntensity:.6});
  MAT.boss.papier=new T.MeshStandardMaterial({map:page('#e6b33a','#8a5a10','#8a5a10','#4a300f'),roughness:.3,metalness:.85,side:T.DoubleSide,envMapIntensity:1.5,emissive:0x5a3200,emissiveIntensity:.45});
  /* ciseaux */
  const metal=(c,r,o)=>new T.MeshStandardMaterial({color:c,metalness:1,roughness:r,envMapIntensity:1.15,...o}),laque=(c,o)=>new T.MeshPhysicalMaterial({color:c,roughness:.24,clearcoat:.85,clearcoatRoughness:.1,envMapIntensity:.7,...o});
  MAT.nat.lame=metal(0xc9ced4,.2);MAT.nat.anse=laque(0xa60b14);MAT.nat.vis=metal(0xd6a040,.3);
  MAT.sol.lame=metal(0x34373e,.3);MAT.sol.anse=metal(0xd6a040,.28);MAT.sol.vis=MAT.nat.vis;
  MAT.boss.lame=metal(0xf2c244,.2,{emissive:0x5a3200,emissiveIntensity:.5,envMapIntensity:1.5});MAT.boss.anse=laque(0x1c1410);MAT.boss.vis=MAT.boss.lame;
  mAcier=MAT.nat.lame;
  mPous=new T.MeshStandardMaterial({color:0xcbb894,roughness:1,transparent:true,opacity:.5});mEtinc=new T.MeshBasicMaterial({color:0xffd870,toneMapped:false});mBout=new T.MeshStandardMaterial({color:0xffffff,roughness:.85,side:T.DoubleSide});
  /* étiquettes du verdict */
  const etiquette=(txt,encre)=>peinte(640,232,(c,w,h)=>{c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.roundRect(10,12,w-14,h-14,26);c.fill();c.fillStyle='#f8f4e9';c.beginPath();c.roundRect(4,4,w-14,h-14,26);c.fill();
    c.strokeStyle=encre;c.lineWidth=9;c.beginPath();c.roundRect(20,20,w-46,h-46,15);c.stroke();c.lineWidth=3;c.beginPath();c.roundRect(34,34,w-74,h-74,8);c.stroke();
    c.fillStyle=encre;c.font='400 120px "Lilita One",sans-serif';c.textAlign='center';c.textBaseline='middle';const m=c.measureText(txt).width;c.translate(w/2-3,h/2+5);if(m>w-120)c.scale((w-120)/m,1);c.fillText(txt,0,0)});
  Object.assign(TAMP,{gagne:etiquette('GAGNÉ','#13803a'),perdu:etiquette('PERDU','#c61f1f'),egal:etiquette('ÉGALITÉ','#1c4da0'),gage:etiquette('GAGE !','#c2410c'),vie:etiquette('− 1 VIE','#c61f1f'),champion:etiquette('CHAMPION','#a86a08')});
  tLueur=peinte(256,256,(c,w)=>{c.strokeStyle='#fff';c.filter='blur(9px)';c.lineWidth=18;c.beginPath();c.roundRect(30,30,w-60,w-60,24);c.stroke();c.filter='none';c.lineWidth=5;c.beginPath();c.roundRect(30,30,w-60,w-60,24);c.stroke()});
  mOmbre=new T.MeshBasicMaterial({map:peinte(128,128,(c,w)=>{c.filter='blur(6px)';c.fillStyle='#000';c.beginPath();c.roundRect(14,14,w-28,w-28,10);c.fill()}),transparent:true,opacity:.5,depthWrite:false});
  /* formes */
  gPlan=new T.PlaneGeometry(1,1).rotateX(-T2);
  gGalet=bossele(new T.SphereGeometry(1,56,36),.06,1.25,4);gGalet.scale(1.12,.52,.9);gGalet.translate(0,.5,0);{const p=gGalet.attributes.position,u=gGalet.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)*.42+.5,p.getZ(i)*.42+.5)}
  const Kc=.9;
  gLame=[1,-1].map(s=>{const sh=new T.Shape,Q=[[-.045,-.18],[.2,-.16],[.26,.3],[.19,.85],[.05,1.42],[-.045,1.45]];Q.forEach(([x,y],i)=>i?sh.lineTo(x*s,y):sh.moveTo(x*s,y));sh.closePath();
    const e=new T.ExtrudeGeometry(sh,{depth:.035,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2});e.rotateX(-T2);e.translate(0,.02,0);e.scale(Kc,Kc,Kc);return e});
  gAnse=[1,-1].map(s=>fusion([[new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(s*.06,.04,.05),new T.Vector3(-s*.05,.04,.42),new T.Vector3(-s*.3,.04,.82)]),10,.1,8),mat4(0,0,0,0,0,0,Kc,Kc*.7,Kc)],
    [new T.TorusGeometry(.33,.105,14,44),mat4(-s*.42*Kc,.035*Kc,1.16*Kc,T2,0,0,Kc*.9,Kc*1.15,Kc*.75)]]));
  gVis=new T.CylinderGeometry(.09,.09,.05,18)}

/* ---------- les objets : galet, feuille, ciseaux ---------- */
const ROT=[.5,-.12,.3],APP=[.48,.13,.2],GR=1.3;
function galet(){const g=new T.Group,m=objet(gGalet,MAT.nat.pierre);m.userData.role='pierre';g.add(m);return{g,t:0}}
const FW=1.9,FH=2.5,NX=9,NZ=24;
function feuille(){const g=new T.Group,dem=[-1,1].map(s=>{const Q=[],U=[],I=[],bx=[],bz=[];for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=s*i/NX*FW/2,z=(j/NZ-.5)*FH;bx.push(x);bz.push(z);Q.push(x,0,z);U.push(x/FW+.5,.5-z/FH)}
    for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+NX+1;s>0?I.push(a,b,a+1,a+1,b,b+1):I.push(a,a+1,b,a+1,b+1,b)}
    const geo=new T.BufferGeometry;geo.setAttribute('position',new T.Float32BufferAttribute(Q,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);
    const m=new T.Mesh(geo,MAT.nat.papier);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData.role='papier';const piv=new T.Group;piv.add(m);g.add(piv);return{s,m,piv,bx,bz}});
  const o={g,t:1,dem};plie(o);return o}
/* k : la feuille épouse le galet posé dessous (0 à 1) ; coupe : les deux moitiés s'écartent */
function plie(o,k=0,coupe=0){for(const d of o.dem){const p=d.m.geometry.attributes.position;for(let i=0;i<d.bx.length;i++){const x=d.bx[i],z=d.bz[i],c=Math.max(0,x/FW-z/FH-.52);let y=.05+.022*Math.sin(x*2.3+1)*Math.sin(z*1.9+.5)+c*c*1.5,X=x,Z=z;
      if(k>0){X=x*(1-.15*k)+k*.05*Math.sin(z*8+x*3);Z=z*(1-.22*k)+k*.045*Math.sin(x*10+z*2);const q=1-(X/1.2)**2-(Z/.98)**2,pli=.03*(1+Math.sin(x*9+z*5))*(q<.1?1:.35);y=lerp(y,.04+pli+(q>0?.5*lisse(q/.18)+.56*Math.sqrt(q):0),k)}p.setXYZ(i,X,y,Z)}
    p.needsUpdate=true;d.m.geometry.computeVertexNormals();d.piv.position.set(d.s*coupe*.3,0,d.s*coupe*.1);d.piv.rotation.y=-d.s*coupe*.17}}
function ciseaux(){const g=new T.Group,dem=[1,-1].map((s,i)=>{const d=new T.Group,l=objet(gLame[i],MAT.nat.lame),a=objet(gAnse[i],MAT.nat.anse);l.userData.role='lame';a.userData.role='anse';d.add(l,a);d.position.y=i*.05;g.add(d);return{s,g:d,v:null}});
  const v=objet(gVis,MAT.nat.vis,0,.1,0);v.userData.role='vis';g.add(v);const o={g,t:2,dem,vis:v};ouvre(o,.5);return o}
const ouvre=(o,a)=>{for(const d of o.dem)d.g.rotation.y=-d.s*a/2};
const habille=(o,sk)=>o.g.traverse(m=>{if(m.isMesh&&m.userData.role)m.material=MAT[sk][m.userData.role]});
function raz(o){o.g.rotation.set(0,ROT[o.t],0);o.g.position.set(0,0,0);o.casse=0;if(o.t===1)plie(o);if(o.t===2){ouvre(o,.5);o.dem.forEach((d,i)=>{d.g.position.set(0,i*.05,0);d.v=null});o.vis.visible=true}}

/* ---------- le décor : un bureau, trois sous-main en cuir ---------- */
const COL=[],L={},DEC={},LUM={};
function peintTapis(S,w,h){return peinte(w,h,c=>{const r=w*.065,m=w*.05,rr=(a,l)=>{c.beginPath();c.roundRect(a,a,w-2*a,h-2*a,Math.max(4,r-a*.6));l?c.stroke():c.fill()};
    c.save();c.beginPath();c.roundRect(2,2,w-4,h-4,r);c.clip();c.fillStyle=S.tapis;c.fillRect(0,0,w,h);
    /* grain du cuir, usure claire au centre */
    const d=c.getImageData(0,0,w,h),D=d.data,g=DEC.grain;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=(y*w+x)*4,k=(y&511)*512+(x&511),v=1+g[k]*.2+DEC.vague[((y>>2)&511)*512+((x>>2)&511)]*.16;D[p]*=v;D[p+1]*=v;D[p+2]*=v}c.putImageData(d,0,0);
    const q=c.createRadialGradient(w/2,h/2,w*.2,w/2,h/2,h*.62);q.addColorStop(0,'rgba(255,255,255,.03)');q.addColorStop(1,'rgba(0,0,0,.3)');c.fillStyle=q;c.fillRect(0,0,w,h);
    c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=w*.022;rr(0,1);c.strokeStyle='rgba(255,255,255,.16)';c.lineWidth=2;rr(w*.014,1);
    /* piqûre sellier */
    c.setLineDash([w*.024,w*.015]);c.lineCap='round';c.lineWidth=w*.008;c.strokeStyle='rgba(0,0,0,.45)';c.translate(1.5,2.5);rr(m,1);c.translate(-1.5,-2.5);c.strokeStyle=S.fil;rr(m,1);c.setLineDash([]);
    /* nom doré à chaud, en haut et retourné en bas */
    c.font='400 '+w*.15+'px "Lilita One",sans-serif';c.textAlign='center';c.textBaseline='middle';const nom=S.nom.toUpperCase(),y=m+w*.14,or=c.createLinearGradient(0,-w*.07,0,w*.07);or.addColorStop(0,'#fff0b8');or.addColorStop(.5,'#e5b54a');or.addColorStop(1,'#b07a1c');
    for(const[px,py,a]of[[w/2,y,0],[w/2,h-y,Math.PI]]){c.save();c.translate(px,py);c.rotate(a);c.fillStyle='rgba(0,0,0,.5)';c.fillText(nom,2,4);c.fillStyle=or;c.fillText(nom,0,0);c.restore()}c.restore()})}
function colonne(i){const S=SIGNES[i],g=new T.Group;sc.add(g);
  const tapis=new T.Mesh(gPlan,new T.MeshStandardMaterial({transparent:true,alphaTest:.03,roughness:1,envMapIntensity:.12}));tapis.receiveShadow=true;tapis.position.y=.012;tapis.renderOrder=.2;
  const ombre=new T.Mesh(gPlan,mOmbre);ombre.position.y=.005;ombre.renderOrder=.1;
  const lueur=new T.Mesh(gPlan,new T.MeshBasicMaterial({map:tLueur,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));lueur.position.y=.022;lueur.renderOrder=2;lueur.visible=false;
  const tamp=new T.Mesh(gPlan,new T.MeshBasicMaterial({map:TAMP.gagne,transparent:true,opacity:0,depthWrite:false}));tamp.position.y=.03;tamp.renderOrder=3;
  const E=[galet,feuille,ciseaux][i](),F=[galet(),feuille(),ciseaux()];raz(E);g.add(ombre,tapis,lueur,tamp,E.g);for(const o of F){habille(o,'sol');raz(o);o.g.visible=false;g.add(o.g)}
  return{g,S,signe:i,tapis,ombre,lueur,tamp,E,F,sombre:0,vSombre:0,lu:0,vLueur:0,saut:0,d:null}}
function crayon(coul){const g=new T.Group,in_=new T.Group,Lg=5.4,r=.17,lq=new T.MeshPhysicalMaterial({color:coul,roughness:.3,clearcoat:.6,flatShading:true,envMapIntensity:.6});
  in_.add(objet(new T.CylinderGeometry(r,r,Lg,6),lq),objet(new T.CylinderGeometry(.045,r,.62,6),new T.MeshStandardMaterial({color:0xe6c08c,roughness:.8,flatShading:true}),0,Lg/2+.31,0),objet(new T.CylinderGeometry(.004,.05,.17,8),new T.MeshStandardMaterial({color:0x2a2a2e,roughness:.4}),0,Lg/2+.69,0),
    objet(new T.CylinderGeometry(r*1.05,r*1.05,.4,14),new T.MeshStandardMaterial({color:0xc9b070,metalness:1,roughness:.32}),0,-Lg/2-.2,0),objet(new T.CylinderGeometry(r,r*.96,.36,14),new T.MeshStandardMaterial({color:0xe58a92,roughness:.9}),0,-Lg/2-.58,0));
  in_.rotation.x=-T2;in_.position.y=r*.87;g.add(in_);sc.add(g);return g}
function monteDecor(){
  /* plateau en noyer : larges planches, fil du bois étiré */
  const n=1024,F=nuage(n,4,5,.55,11),K=nuage(n,64,3,.6,5),h=new Float32Array(n*n),ton=[.2,.75,.45,.95],pl=n/4;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const j=y/pl|0,v=y/pl-j,fib=K[((y*3)%n)*n+(((x>>2)+j*97)%n)],joint=Math.min(1,Math.min(v,1-v)*pl/2.4);h[y*n+x]=joint+fib*.22}
  const bois=matiere({n,h,force:1,col(k,x,y,o){const j=y/pl|0,v=y/pl-j,fib=K[((y*3)%n)*n+(((x>>2)+j*97)%n)],cer=Math.sin((v*5+F[((y>>1)%n)*n+(((x>>3)+j*313)%n)]*2.6+ton[j])*TAU)*.5+.5;
      mel([70,42,24],[136,88,50],ton[j]*.35+cer*.38+fib*.3+.08,o);const q=.84+Math.min(1,h[k])*.16;for(let i=0;i<3;i++)o[i]*=q},rug:k=>.36+.3*(1-Math.min(1,h[k]))+K[k]*.05});
  DEC.sol=sol(varie(matStd(bois,{envMapIntensity:.38}),.2),10,48,32);
  LUM.s=eclaire({ciel:0xfff1dc,sol:0x6a4a30,hemi:.5,soleil:0xffe6c4,force:2.05,pos:[-6,14,-6],flou:4,env:ciel({haut:'#7d94a8',bas:'#f6e6c8',sol:'#6e4f34',dens:.5,nuages:'#fff8ea',soleil:[.3,.24,.11,'#fff2d0']})});
  LUM.h=sc.children.find(o=>o.isHemisphereLight);LUM.c0=new T.Color(0xffe6c4);LUM.c1=new T.Color(0xffcc92);
  DEC.grain=nuage(512,64,3,.6,8);DEC.vague=nuage(512,8,4,.5,3);
  for(let i=0;i<3;i++)COL.push(colonne(i));
  /* accessoires du bureau */
  DEC.crayons=[crayon(0xf0b400),crayon(0x2f7d4a)];
  const lq=c=>new T.MeshPhysicalMaterial({color:c,roughness:.22,clearcoat:.8,envMapIntensity:.7}),fer=new T.MeshStandardMaterial({color:0xbfc4ca,metalness:1,roughness:.25,envMapIntensity:1.1});
  const gTete=new T.SphereGeometry(.2,18,10);gTete.scale(1,.5,1);gTete.translate(0,.13,0);const gPied=new T.CylinderGeometry(.21,.21,.03,18);gPied.translate(0,.015,0);
  DEC.punaises=['#d3202a','#f0b400','#1f62c9','#19934a','#f4f1ea','#7a35c0','#d3202a','#1f62c9'].map(c=>{const g=new T.Group;g.add(objet(gTete,lq(c)),objet(gPied,fer));sc.add(g);return g});
  const clip=new T.TubeGeometry(new T.CatmullRomCurve3([[-.12,.45],[-.12,-.35],[0,-.48],[.12,-.35],[.12,.3],[.02,.41],[-.07,.3],[-.07,-.2],[0,-.29],[.06,-.2],[.06,.15]].map(([x,z])=>new T.Vector3(x*1.15,.03,z*1.15))),70,.026,6);
  DEC.trombones=[0,1,2,3].map(()=>{const m=objet(clip,fer);sc.add(m);return m});
  const gomme=new T.Group;gomme.add(objet(new T.BoxGeometry(1.25,.3,.62),new T.MeshStandardMaterial({color:0xf1efe8,roughness:.9}),0,.15,0),objet(new T.BoxGeometry(.62,.31,.63),new T.MeshStandardMaterial({color:0x2a5fb8,roughness:.7}),.32,.15,0));sc.add(gomme);DEC.gomme=gomme;
  DEC.cafe=new T.Mesh(new T.PlaneGeometry(2.6,2.6).rotateX(-T2),new T.MeshBasicMaterial({map:peinte(256,256,(c,w)=>{c.filter='blur(2px)';c.strokeStyle='rgba(38,18,6,.75)';c.lineWidth=9;c.beginPath();c.arc(w/2,w/2,w*.36,.3,TAU-.5);c.stroke();c.lineWidth=3;c.strokeStyle='rgba(38,18,6,.5)';c.beginPath();c.arc(w/2+3,w/2+2,w*.33,0,TAU);c.stroke()}),transparent:true,opacity:.42,depthWrite:false}));DEC.cafe.position.y=.006;sc.add(DEC.cafe);
  const tR=peinte(2048,96,(c,w,hh)=>{c.fillStyle='#e7c98e';c.fillRect(0,0,w,hh);for(let i=0;i<260;i++){c.fillStyle='rgba(120,80,30,'+Math.random()*.1+')';c.fillRect(0,Math.random()*hh,w,1+Math.random()*2)}c.fillStyle='#2a1c10';c.font='700 27px Nunito,sans-serif';
    for(let i=0;i<=200;i++){const x=14+i*10.1;c.fillRect(x,0,i%10?1.6:2.6,i%10===0?42:i%5===0?30:18);if(i%10===0&&i<200)c.fillText(i/10,x+6,70)}});
  const mR=new T.MeshStandardMaterial({color:0xcfae72,roughness:.6});DEC.regle=new T.Mesh(new T.BoxGeometry(1,.05,.74),[mR,mR,new T.MeshStandardMaterial({map:tR,roughness:.55,envMapIntensity:.4}),mR,mR,mR]);DEC.regle.castShadow=DEC.regle.receiveShadow=true;DEC.regle.position.y=.025;sc.add(DEC.regle)}
const xSlot=s=>(s-1)*(L.mw+L.gap);
/* tout se place selon la forme de l'image : trois tapis sous le panneau de texte, les accessoires dans les marges */
function place(){cadre();V.zP=0;const z0=V.zH+(innerWidth/innerHeight<1.25?3.5:2.7),z1=V.zB-1.15,Wm=Math.min(V.W,V.WH)-.8;L.gap=.3;L.mw=Math.min(4.7,(Wm-2*L.gap)/3);L.md=z1-z0;L.zc=(z0+z1)/2;L.so=clamp(Math.min(L.mw/2.55,L.md/7),.6,1.05);L.dz=1.38*L.so;
  const w=640,h=Math.min(1600,Math.round(w*L.md/L.mw)),cle=w+'x'+h;
  COL.forEach((C,i)=>{if(L.cle!==cle){if(C.tapis.material.map)C.tapis.material.map.dispose();C.tapis.material.map=peintTapis(C.S,w,h);C.tapis.material.needsUpdate=true}
    C.tapis.scale.set(L.mw,1,L.md);C.ombre.scale.set(L.mw*1.3,1,L.md*1.3);C.lueur.scale.set(L.mw*1.306,1,L.md*1.306);C.tamp.scale.set(2.2*L.so,1,.8*L.so);C.g.position.set(xSlot(P.slot[i]),0,L.zc);C.g.scale.setScalar(1);for(const o of[C.E,...C.F])o.g.scale.setScalar(L.so)});L.cle=cle;
  const bord=1.5*L.mw+L.gap,mg=V.W/2-bord,large=mg>1.3,xm=bord+mg/2,r=graine(5);
  DEC.crayons[0].position.set(-(large?xm+.2:V.W/2+.05),0,L.zc+.4);DEC.crayons[0].rotation.y=.07;DEC.crayons[1].position.set(large?xm-.1:V.W/2+.05,0,L.zc-.3);DEC.crayons[1].rotation.y=Math.PI-.12;
  DEC.punaises.forEach((p,i)=>{p.visible=large;const s=i%2?1:-1;p.position.set(s*(bord+mg*(i%4<2?.2:.82)+(r()-.5)*.12),0,L.zc+((i>>1)/3-.5+(r()-.5)*.2)*L.md*.8)});
  DEC.trombones.forEach((p,i)=>{p.visible=V.WH>15;const s=i%2?-1:1;p.position.set(s*(V.WH/2-(s<0?3.3:4.3)-(i>>1)*.75),0,V.zH+.75+(i>>1)*.55+r()*.3);p.rotation.y=r()*TAU});
  DEC.gomme.position.set(-V.WH/2+1.6,0,V.zH+1.15);DEC.gomme.rotation.y=.35;DEC.gomme.visible=V.WH>15;DEC.cafe.position.set(V.WH/2-1.9,.006,V.zH+1.5);DEC.cafe.visible=V.WH>15;
  DEC.regle.scale.x=Math.min(V.W*.9,3*L.mw+2*L.gap+1.2);DEC.regle.position.set(.2,.025,V.zB-.52);DEC.regle.rotation.y=.008;DEC.regle.material[2].map.repeat.x=1}

/* ---------- effets ---------- */
const eclats=(x,z,o)=>gerbe({g:14,vie:1.6,...o,init(p){p.x+=x;p.z+=z;if(o.init)o.init(p)}});
const monde=(C,z)=>[C.g.position.x,C.g.position.z+z];
const poussiere=(C,z,gs)=>eclats(...monde(C,z),{geo:G_BILLE,mat:mPous,n:14,ray:.95*gs,v:[.8,2.4],vy:[.3,1.4],t:[.05,.13],g:3,frein:2.2,vie:1,ombre:false});
const etincelles=(C,z)=>eclats(...monde(C,z),{geo:G_BILLE,mat:mEtinc,n:16,ray:.15,v:[2,5.5],vy:[1.5,5],t:[.03,.06],g:12,vie:.55,fond:.3,ombre:false});
const PAPIERS={nat:['#fbf9f0','#ece8da'],sol:['#17181e','#caa04c','#24252c'],boss:['#e6b33a','#f6d880']};
const bouts=(C,z,sk)=>eclats(...monde(C,z),{geo:G_PAPIER,mat:mBout,cols:PAPIERS[sk],n:16,ray:.25,lz:4,v:[.4,2],vy:[2,4.4],t:[.07,.14],g:7,frein:1.1,plane:1,plat:1,vie:2.6});
const ferraille=(C,z)=>eclats(...monde(C,z),{geo:G_CUBE,mat:mAcier,n:22,ray:.5,v:[1.5,5],vy:[2,6],t:[.04,.11],rebond:.35,vie:2.3});
const tambour=v=>{son(92,.4,.6*v,'sine',0,46);vent(.14,.32*v,380,0,.8,'lowpass')},snip=()=>{vent(.05,.5,5200,0,2);son(1900,.045,.1,'square',0,2700)},tampon=v=>{son(105,.15,.5*v,'sine',0,52);vent(.06,.34*v,850,0,.8,'lowpass')},
  toc=()=>{son(500,.09,.3,'triangle',0,250);vent(.035,.3,2300)},fracas=()=>{SON.glace(.55);son(1500,.32,.1,'square',0,640);son(2300,.22,.07,'square',.04,900)};

/* ---------- musique : pizzicati de bureau, puis le thème du boss ---------- */
const AIRS={
  bureau:{bpm:108,f(p,m,a,d){const A=[[48,55,60,64],[45,52,57,60],[41,53,57,60],[43,55,59,62]][m%4];if(p%8===0)INS.pied(a,.7);if(p%8===4)INS.caisse(a,.2);if(p%2===0)INS.char(a,p%4===2?.1:.045,.03);
      if(p%4===0)INS.basse(a,A[0]-12+(p===8?7:0),d*3,.4);if(p===6||p===14)INS.basse(a,A[0]-5,d*1.5,.28);if(p===2||p===10)for(const q of A.slice(1))INS.corde(a,q+12,.05,.18);
      const r=[[72,,76,,79,,76,,72,,,,67,,,],[69,,72,,76,,72,,69,,,,64,,,],[65,,69,,72,,77,,76,,72,,69,,,],[67,,71,,74,,79,,77,,74,,71,,74,]][m%4][p];if(r&&m%8>1)INS.bois(a,r,.17);else if(r&&p%4===0)INS.cloche(a,r,.06)}},
  boss:{bpm:124,f(p,m,a,d){const A=[[38,50,53,57],[38,50,53,57],[34,46,50,53],[33,45,49,52]][m%4];if(p%4===0)INS.pied(a,.95);if(p%8===4)INS.caisse(a,.4);if(p%2)INS.char(a,.06,.02);if(p===10||p===13)INS.pied(a,.55);
      INS.basse(a,A[0]+(p%4===3?12:0),d*1.1,p%2?.2:.44);if(p===0)for(const q of A.slice(1))INS.nappe(a,q+12,d*16,.022);
      const r=[[74,,,77,,,81,,,,79,,77,,76,],[74,,,,,,,,69,,,,72,,,],[70,,,74,,,77,,,,76,,74,,72,],[73,,,,76,,,,81,,,,,,,]][m%4][p];if(r)INS.cuivre(a,r,d*2.2,.05)}}};
const ZIK={on:false,p:0,q:0,bpm:108,air:'bureau',
  tic(){if(!this.on||!sonOn())return;const d=15/this.bpm;if(this.q<ac.currentTime-.3)this.q=ac.currentTime+.05;while(this.q<ac.currentTime+.12){AIRS[this.air].f(this.p%16,this.p>>4,this.q,d);this.p++;this.q+=d}},
  joue(air){if(!sonOn())return;this.on=!!CFG.musique;this.air=air;this.bpm=AIRS[air].bpm;this.p=0;this.q=ac.currentTime+.05;this.vol(.42)},
  vol(v){if(ac)mus.gain.setTargetAtTime(this.on?v:0,ac.currentTime,.06)},
  coupe(){this.on=false;if(ac)mus.gain.setTargetAtTime(0,ac.currentTime,.03)}};

/* ---------- la partie ---------- */
const P={on:false,pret:false,ph:'demo',t:0,dur:0,plan:[],i:-1,R:null,slot:[0,1,2],slot0:[0,1,2],f:[0],hist:[],duel:0,u:0,boss:0,nuit:0,gros:1,txt:null,etat:''};
const va=(ph,dur)=>{P.ph=ph;P.t=0;P.dur=dur};
/* espaces insécables devant la ponctuation : jamais de « ! » seul à la ligne */
const fine=t=>String(t||'').replace(/ ([!?:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
function dit(o){for(const k of['b','t','s','bas'])o[k]=fine(o[k]);P.txt=o;P.neuf=1}
const OR='#ffcf50',ROUGE='#ff6a4a',gages=()=>CFG.mode==='gages';
/* le programme : manches d'élimination, puis les cinq coups du boss */
function programme(){const Tn=CFG.n+2,sac=CFG.coups?melange(['bluff','envers','demenage']):[],Q=[];
  for(let i=0;i<Tn;i++){let k='classique';if(CFG.coups&&i===Tn-1&&Tn>=4)k='pitie';else if(i>0&&sac.length&&!(Tn===6&&i===3))k=sac.pop();Q.push({k,i,T:Tn})}
  COUPS.forEach((k,i)=>Q.push({k,i,T:COUPS.length,boss:1}));return Q}
const tire=()=>{let f;do f=ent(3);while(P.hist.length>1&&P.hist[0]===f&&P.hist[1]===f);P.hist.unshift(f);return f};
const ANNONCES={
  bluff:['🤥','Le sol bluffe',()=>'Il annonce ce qu’il va jouer… mais il ment une fois sur deux. À toi de deviner !'],
  envers:['🙃','Le monde à l’envers',()=>'Cette fois, il faut PERDRE contre le sol. Ceux qui le battent '+(gages()?'ont un gage !':'sortent !')],
  demenage:['🔀','Les tapis déménagent',()=>'Choisis ton tapis, puis suis-le : il change de place au dernier moment !'],
  pitie:['💀','Sans pitié',()=>'Dernière manche avant le boss : il faut BATTRE le sol. Égalité ? '+(gages()?'Un gage aussi !':'Tu sors aussi !')],
  double:['⚔️','Double coup !',()=>'Le boss joue deux objets à la fois. Un seul tapis est sûr : trouve-le !']};
const titre=R=>R.boss?'Coup '+(R.i+1)+' sur '+R.T:'Manche '+(R.i+1)+' sur '+R.T;
function manche(R){P.R=R;const k=R.k;P.etat=R.boss?'Boss · coup '+(R.i+1)+' / '+R.T:'Manche '+(R.i+1)+' / '+R.T;
  if(k==='double'){const a=ent(3);P.f=[a,(a+1+ent(2))%3]}else P.f=[tire()];
  P.dit=k==='bluff'?(Math.random()<.5?P.f[0]:(P.f[0]+1+ent(2))%3):null;
  for(const C of COL){const z=C.signe;let o=0,f=P.f[0];for(const q of P.f){const r=cmp(z,q);if(r<0){o=-1;f=q;break}if(r>0){o=1;f=q}}C.d={z,f,o,aff:k==='envers'?-o:k==='pitie'?(o>0?1:-1):o}}
  if(k==='classique'||R.boss&&!(k==='double'&&!P.vuDouble)){choix();return}if(k==='double')P.vuDouble=1;
  const[e,t,x]=ANNONCES[k],tx=x();dit({long:1,p:e,c:R.boss?ROUGE:OR,s:titre(R),b:t,t:tx,bas:t});SON.gong();ZIK.vol(.42);va('annonce',bref(t+' '+tx))}
function choix(){const R=P.R,k=R.k,o={p:'👣',c:R.boss?ROUGE:OR,s:titre(R),b:'Choisis ton tapis !',bas:'Choisis ton tapis !',k:1};
  if(k==='bluff'){const S=SIGNES[P.dit];Object.assign(o,{p:ICO[P.dit],c:S.c,s:'Le sol annonce… vrai ou bluff ?',b:'« Je joue '+S.le+' ! »',bas:'Vrai ou bluff ?'})}
  else if(k==='envers')Object.assign(o,{p:'🙃',s:'Monde à l’envers : il faut perdre'});else if(k==='pitie')Object.assign(o,{p:'💀',s:'Sans pitié : il faut battre le sol'});
  else if(k==='double')Object.assign(o,{p:'⚔️',s:titre(R)+' · le boss joue deux objets',b:'Un seul tapis est sûr !',bas:'Un seul tapis est sûr !'});else if(R.boss)o.s=titre(R)+' · le boss frappe';
  dit(o);P.bip=-1;ZIK.vol(.42);va('choix',TEMPS[CFG.diff]-(R.boss?1:0)+(k==='bluff'||k==='double'?1.5:0))}
function bouge(){P.slot0=P.slot.slice();const d=1+ent(2);P.slot=P.slot0.map(s=>(s+d)%3);dit({p:'🔀',c:OR,s:'Les tapis déménagent',b:'Suis ton tapis !',bas:'Suis ton tapis !'});vent(3.2,.16,500,0,.8,'bandpass',1400,.6);va('bouge',4.3)}
function chant(){P.mot=-1;ZIK.vol(0);va('chant',2.45)}
function duel(){const R=P.R,f=P.f,b=R.boss;P.duel=1;P.u=0;P.gros=b?1.14:1;for(const C of COL){const F=C.F[C.d.f];raz(F);F.g.rotation.y=0;habille(F,b?'boss':'sol')}
  const s=(P.dit==null?'':P.dit===f[0]?'Il disait vrai ! ':'Il bluffait ! ')+(b?'Le boss joue…':'Le sol joue…');
  if(f.length>1)dit({p:duo(f[0],f[1]),c:ROUGE,s,b:SIGNES[f[0]].nom+' et '+SIGNES[f[1]].nom.toLowerCase()+' !',bas:SIGNES[f[0]].nom+' + '+SIGNES[f[1]].nom.toLowerCase()});
  else dit({p:ICO[f[0]],c:SIGNES[f[0]].c,s,b:SIGNES[f[0]].cri,bas:SIGNES[f[0]].cri});va('duel',3.9)}
function verdict(){const R=P.R,k=R.k,b=R.boss,g=gages(),per=COL.filter(C=>C.d.aff<0).map(C=>C.S),res=COL.filter(C=>C.d.aff>=0).map(C=>C.S);
  const joue=(b?'Le boss a joué ':'Le sol a joué ')+P.f.map(f=>SIGNES[f].le).join(' et '),retour=' Plus personne en piste ? Tout le monde revient !',net=t=>t.trim();let o;
  if(per.length===1){const S=per[0];o={p:ICO[SIGNES.indexOf(S)],c:S.c,b:'Sur '+S.le+' ? '+(b?'Une vie en moins !':g?'Un gage !':'Tu sors !'),
    t:b?(R.i?'Baisse un doigt.':'Baisse un doigt. Plus de doigt levé ? Tu sors.'):g?'Les autres sont tranquilles… pour cette fois.':(k==='envers'?'Il fallait perdre ou faire égalité.':'')+retour,bas:b?S.nom+' : une vie en moins':g?S.nom+' : un gage !':S.nom+' : tu sors !'}}
  else{const S=res[0];o={p:ICO[SIGNES.indexOf(S)],c:S.c,b:S.seul+(b?(S.pl?' sont saufs !':' est sauve !'):g?(S.pl?' évitent le gage !':' évite le gage !'):(S.pl?' restent en jeu !':' reste en jeu !')),
    t:b?'Tous les autres : baissez un doigt.':g?'Tous les autres ont un gage.':'Tous les autres sortent.'+retour,bas:S.seul+(S.pl?' restent !':' reste !')}}
  o.long=1;o.t=net(o.t);o.s=(k==='envers'?'Monde à l’envers · ':b?titre(R)+' · ':'')+joue;dit(o);ZIK.vol(.3);va('verdict',bref(o.b+' '+o.t))}
function gage(){const Q=P.sacG=P.sacG&&P.sacG.length?P.sacG:melange((CFG.gages==='adultes'?GAGES.concat(GAGES_ADULTES):GAGES).filter(g=>!/patate/.test(g[1]))),g=P.gage=Q.pop();
  dit({long:1,gage:1,p:g[0],c:'#ffb12e',s:'Le gage des perdants, tous ensemble',b:g[1],t:'Lisez bien : le chrono démarre ensuite.',bas:'Le gage !'});SON.gong();va('gage',lecture(g[1])+1)}
function fin(){ZIK.joue('bureau');const t='Tu as battu le boss : monte sur le tapis du milieu, tout le monde t’acclame ! Plus personne debout ? Le boss a gagné… revanche !';
  dit({long:1,p:'🏆',c:OR,s:'Fin du combat',b:'Encore un doigt levé ? Champion !',t,bas:'Bravo !'});P.etat='';P.boss=0;P.duel=0;P.fete=0;SON.bravo();
  COL.forEach((C,i)=>{C.vLueur=1;C.lueur.material.color.set('#ffd23c');if(P.slot[i]===1){C.tamp.material.map=TAMP.champion;C.tamp.position.z=0;C.tamp.rotation.y=-.07;C.tamp.scale.set(3.9*L.so,1,1.42*L.so);C.tamp.material.opacity=1;C.cache=1}});va('fin',Math.max(12,lecture(t)+2))}
function suivant(){const R=P.plan[++P.i];if(!R){fin();return}
  if(R.boss&&!P.boss){P.boss=1;P.etat='Le boss';ZIK.joue('boss');SON.tonnerre();G.choc=.5;const t=gages()?'Tout le monde l’affronte en même temps !':'Tous ceux qui sont encore en jeu l’affrontent. Les autres, encouragez-les !';
    dit({long:1,p:'😈',c:ROUGE,s:'La finale',b:'Voici le boss du bureau !',t,bas:'Le boss arrive !'});va('boss0',bref(t));return}
  manche(R)}
function lancePartie(){for(const C of COL)range(C);P.plan=programme();P.i=clamp(GEOGAME.dep.n,1,CFG.n+3)-2;P.boss=0;P.duel=0;P.vuDouble=0;P.hist=[];P.sacG=null;P.slot=[0,1,2];place();ZIK.joue('bureau');P.etat='';
  const t='Choisis ton tapis, puis le sol dévoile son jeu. Battu ? '+(gages()?'Un gage ! Sinon, tranquille. À la fin, tout le monde affronte le boss.':'Tu sors. Égalité ou victoire : tu restes, jusqu’au duel contre le boss !');
  dit({long:1,p:'✌️',c:OR,s:'Sans arbitre : le sol joue contre tout le monde',b:'Pierre, feuille, ciseaux géant',t,bas:'Pierre, feuille, ciseaux'});va('entree',bref(t))}
/* → : l'étape en cours se termine tout de suite */
function saute(){if(P.on)P.t=P.dur}
function range(C){if(C.d){const F=C.F[C.d.f];F.g.visible=false;raz(F)}raz(C.E);C.E.g.scale.setScalar((L.so||1)*GR);C.d=null;C.net=0;C.cache=0;C.vSombre=0;C.vLueur=0;C.tamp.material.opacity=0;C.saut=0}

function deroule(dt){P.t+=dt;const fini=P.t>=P.dur,R=P.R;
  switch(P.ph){
    case'entree':if(fini)suivant();break;
    case'annonce':if(fini)choix();break;
    case'choix':{const n=Math.ceil(P.dur-P.t);if(n!==P.bip){P.bip=n;if(n<=3&&n>0)son(n===1?880:660,.12,.2,'triangle')}if(fini)R.k==='demenage'?bouge():chant();break}
    case'bouge':{const a=lisse(clamp(P.t/3.6)),e=Math.min(1,Math.sin(a*Math.PI)*1.7);COL.forEach((C,i)=>{C.g.position.set(lerp(xSlot(P.slot0[i]),xSlot(P.slot[i]),a),0,L.zc+e*(P.slot[i]>P.slot0[i]?-1:1)*L.md*.27);C.g.scale.setScalar(1-.45*e)});if(fini)chant();break}
    case'chant':{const m=Math.min(2,Math.floor(P.t/.8));if(m!==P.mot){P.mot=m;const S=SIGNES[m];dit({p:ICO[m],c:S.c,s:'Plus personne ne bouge !',b:['Pierre…','Feuille…','Ciseaux !'][m],bas:['Pierre…','Feuille…','Ciseaux !'][m]});tambour(.75+m*.15);COL[m].saut=1;COL[m].lueur.material.color.set('#ffffff');COL[m].lu=1}if(fini)duel();break}
    case'duel':if(fini)verdict();break;
    case'verdict':if(fini){if(gages()&&!R.boss)gage();else{P.duel=0;va('range',1.5)}}break;
    case'gage':if(fini){dit({long:1,gage:1,p:P.gage[0],c:'#ffb12e',s:'C’est parti, les perdants !',b:P.gage[1],t:'',bas:'C’est parti !',k:1});va('action',18)}break;
    case'action':if(fini){SON.bravo();P.duel=0;va('range',1.5)}break;
    case'range':if(fini){for(const C of COL)range(C);suivant()}break;
    case'boss0':if(fini){const t='Le boss frappe '+COUPS.length+' fois. Battu ? Baisse un doigt. Plus de doigt levé ? Tu sors !';dit({long:1,p:'❤️',c:ROUGE,s:'Tu as '+VIES+' vies',b:'Lève trois doigts !',t,bas:'Lève trois doigts !'});SON.gong();va('boss1',bref(t)+1)}break;
    case'boss1':if(fini)manche(P.plan[P.i]);break;
    case'fin':if((P.fete-=dt)<=0&&P.t<P.dur-4){P.fete=.5;eclats(rnd(V.W*.4,-V.W*.4),L.zc+rnd(2.5,-2.5),{geo:G_PAPIER,mat:mBout,cols:['#e0342c','#1f62c9','#f0b90b','#19934a','#ffd23c','#ffffff'],n:40,ray:.3,v:[.5,3.4],vy:[6,10],t:[.09,.17],g:6,frein:.9,plane:1,plat:1,vie:4.5});SON.pop(.5);COL[ent(3)].saut=1}if(fini)lancePartie();break}
  if(P.duel)P.u+=dt}

/* ---------- les duels, tapis par tapis ---------- */
function majDuel(C,i,u,dt){const D=C.d,E=C.E,F=C.F[D.f],so=L.so,dz=L.dz,gs=so*P.gros;F.g.visible=true;F.g.scale.setScalar(gs);E.g.scale.setScalar(so*lerp(GR,1,lisse(u/.45)));
  const ch=clamp(u/.55),a=clamp((u-1.35)/1.2),W=D.o>0?E:D.o<0?F:null;let zE=lisse(u/.45)*dz,zF=-dz,yE=0,yF=9*so*(1-ch*ch),rE=ROT[E.t]*(1-lisse(u/.45)),rF=0;
  if(!D.pose&&ch>=1){D.pose=1;poussiere(C,-dz,gs);if(!i){G.choc=.45;SON.boum(.7)}}
  if(!W){/* égalité : ils se cognent, puis s'écartent */const ap=APP[E.t]*so,q=a<.3?lisse(a/.3)*ap:ap-lisse((a-.3)/.5)*(ap+.5*so);zE-=q;zF+=q;if(!D.fait&&a>=.3){D.fait=1;etincelles(C,0);if(!i)toc()}}
  else if(a>0){const Lo=W===E?F:E,z0=W===E?dz:-dz,zL=-z0,dir=zL>z0?1:-1;let zW=z0,yW=0,rW=W===E?0:rF;
    if(W.t===0){/* la pierre bondit et casse les ciseaux */const h=clamp(a/.5);zW=lerp(z0,zL,lisse(h));yW=1.9*so*4*h*(1-h);
      if(h>=1){const q=(a-.5)/.5;yW=Math.abs(Math.sin(q*Math.PI*2))*.16*so*(1-q);if(!D.fait){D.fait=1;Lo.casse=1;Lo.vis.visible=false;for(const d of Lo.dem)d.v=[d.s*rnd(5.6,4.4),rnd(1.6,-1.6),d.s*rnd(8,5)];ferraille(C,zL);poussiere(C,zL,gs);if(!i){G.choc=.85;SON.boum(1);fracas()}}}}
    else if(W.t===2){/* les ciseaux avancent et coupent la feuille en deux */const q=lisse(clamp((a-.12)/.82)),n=Math.floor(q*4.999);rW=(dir>0?Math.PI:0)*lisse(a/.14);zW=lerp(z0,zL+dir*.15*so,q);yW=.09*so;ouvre(W,.16+.64*Math.abs(Math.cos(q*Math.PI*5)));
      if(q>0&&q<1&&n!==D.snip){D.snip=n;if(!i)snip()}plie(Lo,0,lisse(clamp((a-.42)/.5)));if(!D.fait&&a>.5){D.fait=1;bouts(C,zL,Lo===E?'nat':P.R.boss?'boss':'sol')}}
    else{/* la feuille s'envole et enveloppe la pierre */const k=lisse(clamp((a-.5)/.45));zW=lerp(z0,zL,lisse(clamp(a/.5)));yW=1.2*so*lisse(clamp(a/.22))*(1-k);W.g.rotation.z=Math.sin(a*22)*.05*(1-k);plie(W,k);if(!D.fait&&a>.5){D.fait=1;if(!i){SON.feuilles();son(140,.18,.25,'sine',.25,60)}}}
    if(W===E){zE=zW;yE=yW;rE=rW}else{zF=zW;yF=yW;rF=rW}}
  E.g.position.set(0,yE,zE);F.g.position.set(0,yF,zF);E.g.rotation.y=rE;F.g.rotation.y=rF;
  for(const o of[E,F])if(o.casse)for(const d of o.dem){d.g.position.x+=d.v[0]*dt;d.g.position.z+=d.v[1]*dt;d.g.rotation.y+=d.v[2]*dt;const f=Math.exp(-dt*3.2);d.v[0]*=f;d.v[1]*=f;d.v[2]*=f}
  /* l'étiquette claque sur la moitié libre du tapis */
  const ts=u-2.75-P.slot[i]*.1;if(ts>0){if(!D.tamp){D.tamp=1;C.tamp.material.map=TAMP[D.aff>0?'gagne':D.aff===0?'egal':P.R.boss?'vie':gages()?'gage':'perdu'];C.tamp.position.z=W?(W===E?dz:-dz)*1.02:0;C.tamp.rotation.y=rnd(.1,-.1);
      C.vSombre=D.aff<0?1:0;C.vLueur=D.aff>0?1:D.aff<0?.55:0;C.lueur.material.color.set(D.aff>0?'#ffd23c':'#ff3b24');tampon(P.slot[i]?.6:1)}
    const q=clamp(ts/.14),e=1.9-.9*q;C.tamp.material.opacity=q;C.tamp.scale.set(2.2*so*e,1,.8*so*e)}}
function majColonne(C,i,dt){const t=G.clock,E=C.E,so=L.so;
  C.sombre+=(C.vSombre-C.sombre)*Math.min(1,dt*5);C.tapis.material.color.setScalar(lerp(1,.3,C.sombre));C.lu+=(C.vLueur-C.lu)*Math.min(1,dt*6);C.lueur.visible=C.lu>.01;C.lueur.material.opacity=C.lu*(.72+.28*Math.sin(t*6+i));
  if(P.duel&&C.d)majDuel(C,i,P.u,dt);
  else if(P.ph==='range'&&C.d){const r=P.t/1.5,F=C.F[C.d.f],k=1-lisse(r/.35);F.g.scale.setScalar(so*P.gros*Math.max(.001,k));if(k<=0)F.g.visible=false;C.vSombre=0;C.vLueur=0;C.tamp.material.opacity=Math.min(C.tamp.material.opacity,1-clamp(r/.3));
    if(r<.42)E.g.scale.setScalar(so*Math.max(.001,k));else{if(!C.net){C.net=1;raz(E);if(!i)SON.pop(.5)}const q=clamp((r-.45)/.35);E.g.scale.setScalar(so*GR*Math.max(.001,lisse(q)*(1+.22*Math.sin(q*Math.PI))))}}
  else{/* au repos : l'emblème respire, et bondit quand on dit son nom */C.saut=Math.max(0,C.saut-dt*2.1);const b=ZIK.on&&P.on?Math.pow(Math.abs(Math.cos(t*ZIK.bpm/60*Math.PI)),6)*.03:0,s=C.saut>0?Math.sin((1-C.saut)*Math.PI):0;
    C.vu=(C.vu==null?1:C.vu)+((C.cache?0:1)-(C.vu==null?1:C.vu))*Math.min(1,dt*6);E.g.position.set(0,s*.85*so,0);E.g.scale.setScalar(Math.max(.001,so*GR*(1+b)*C.vu));E.g.rotation.y=ROT[E.t]+Math.sin(t*.8+i*2)*.04+(E.t===0?s*.5:0);if(E.t===2)ouvre(E,.5+s*.4*Math.sin(C.saut*Math.PI*4)+.05*Math.sin(t*1.7))}}
/* la finale : la pièce s'éteint, la lampe du bureau chauffe */
function ambiance(dt){P.nuit+=((P.boss&&P.on?1:0)-P.nuit)*Math.min(1,dt*1.6);const n=P.nuit;LUM.h.intensity=lerp(.5,.2,n);LUM.s.intensity=lerp(2.05,2.7,n);LUM.s.color.lerpColors(LUM.c0,LUM.c1,n);$('lampe').style.opacity=n<.01?0:n}

/* ---------- textes ---------- */
function texte(){const h=$('haut'),b=$('bas'),c=$('chrono'),o=P.on&&P.txt;if(!o){h.classList.remove('vu');b.classList.remove('vu');c.classList.remove('vu');return}
  if(P.neuf){P.neuf=0;h.classList.toggle('long',!!o.long);h.classList.toggle('gage',!!o.gage||o.b.length>24);h.classList.toggle('fourni',o.b.length>62);for(const e of[h,b]){e.style.setProperty('--c',o.c);e.querySelector('.picto').innerHTML=o.p}
    h.querySelector('small').textContent=o.s||'';h.querySelector('b').textContent=o.b;h.querySelector('span').textContent=o.t||'';b.querySelector('b').textContent=o.bas;h.querySelector('.sec').textContent=''}
  h.classList.add('vu');b.classList.toggle('vu',!!CFG.deux);const r=P.dur-P.t;c.classList.toggle('vu',!!o.k);if(o.k){const s=String(Math.max(1,Math.ceil(r))),e=h.querySelector('.sec');if(e.textContent!==s)e.textContent=s;c.querySelector('.p').style.strokeDashoffset=clamp(1-r/P.dur);c.classList.toggle('fin',r<3)}
  if($('etat').textContent!==P.etat)$('etat').textContent=P.etat;$('etat').style.display=P.etat?'':'none'}

/* ---------- boucle ---------- */
function pas(dt){G.clock+=dt;G.D=0;if(P.on)deroule(dt);COL.forEach((C,i)=>majColonne(C,i,dt));ambiance(dt);for(const g of G.gerbes)majGerbe(g,dt);G.gerbes=G.gerbes.filter(g=>!g.fini);
  G.choc*=Math.exp(-dt*6);CAM.position.copy(V.cam);if(G.choc>.01){CAM.position.x+=Math.sin(G.clock*71)*G.choc*.14;CAM.position.z+=Math.sin(G.clock*57+1)*G.choc*.14}ZIK.tic()}
let vu=0,l0=0,nb0=0;
function boucle(ms){requestAnimationFrame(boucle);const t=ms/1000,dr=clamp(t-vu,0,.25);vu=t;if(!P.pret||window.__banc)return;l0+=dr;if(++nb0>=90){if(l0/nb0>.024&&ppx>.55){ppx*=.85;cadre();V.zP=0}l0=nb0=0}
  /* onglet ralenti : on rattrape le temps par petits pas, pour que le jeu reste à l'heure */
  for(let r=dr;r>0;r-=.05)pas(Math.min(.05,r));texte();R.render(sc,CAM)}

/* ---------- fiche et réglages ---------- */
function vitrine(){for(const g of G.gerbes){sc.remove(g.im);g.im.dispose()}G.gerbes=[];P.on=false;P.ph='demo';G.ph='demo';P.boss=0;P.duel=0;P.txt=null;P.slot=[0,1,2];for(const C of COL)range(C);place()}
function majFiche(){GEOGAME.depart([...Array.from({length:CFG.n+2},(_,i)=>'Manche '+(i+1)),'Le boss du bureau'],$('fRegl'));$('fRegl').innerHTML=REGL.filter(l=>l[0]!=='gages'||gages()).map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(CFG[k]===c[0])+'">'+c[1]+'</button>').join('')+'</div></div>'+(k==='mode'?'<p class="doux">'+FORMULES[CFG.mode]+'</p>':k==='n'?'<p class="doux">'+(CFG.n+2)+' manches, puis les '+COUPS.length+' coups du boss : environ '+Math.round(4.4+CFG.n*.7+(gages()?(CFG.n+2)*.45:0))+' minutes.</p>':'')).join('');REG.lect=CFG.lect;REG.bruit=CFG.bruit}
function lance(){if(!P.pret)return;audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}G.ph='jeu';document.body.className='jeu';P.on=true;lancePartie();calme()}
function arret(){if(!P.on)return;ZIK.coupe();document.body.className='fiche';vitrine();ambiance(9);texte();majFiche()}
async function demarre(){majFiche();
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];localStorage.setItem('chifoumi_reg',JSON.stringify(CFG));majFiche();$('fRegl').querySelector('[data-k='+k+'] [data-i="'+b.dataset.i+'"]').focus()};
  $('go').onclick=lance;$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});GEOGAME.commandes({actif:()=>P.on,suite:saute,nom:()=>P.ph==='fin'?'Rejouer':'Passer'});addEventListener('mousemove',calme);addEventListener('resize',()=>{if(P.pret)place()});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});
  const go=$('go');go.disabled=true;go.textContent='Préparation du bureau…';
  try{await Promise.race([document.fonts.load('400 80px "Lilita One"'),new Promise(r=>setTimeout(r,2500))]);await new Promise(r=>setTimeout(r,30));if(!rendu())throw new Error('WebGL');
    J={incl:9};sc=J.scene=new T.Scene();G.gerbes=[];matieres();monteDecor();place();
    /* une image avec toutes les matières dès maintenant : pas d'à-coup au premier duel */
    for(const sk of['boss','sol']){for(const C of COL)for(const o of C.F){habille(o,sk);o.g.visible=true}R.render(sc,CAM)}for(const C of COL)for(const o of C.F)o.g.visible=false;
    P.pret=true;vitrine();go.disabled=false;go.textContent='Plein écran et son'}catch(e){console.error(e);$('panne').hidden=false;go.textContent='3D indisponible'}
  requestAnimationFrame(boucle)}
window.PFC={P,CFG,COL,L,pas,texte,lancePartie,manche,suivant,vitrine,programme};
demarre();
})();
