/* Le décor vu de dessus : le sol de marbre d'un palais vénitien un soir de bal masqué. Un masque par joueur, posé sur l'anneau noir ;
   au centre, une aiguille dorée désigne celui qui joue et une couronne de pierres sert de compte à rebours.
   Les masques sont modelés ici (relief calculé, contour en passementerie, plumes), sans aucun fichier d'image. */
const SCENE=(()=>{
const TAU=Math.PI*2,HM=9,CY=.572,NG=60,RC=1.5,lin=h=>new THREE.Color(h).convertSRGBToLinear(),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),doux=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const VIG=!!window.__vignettes;
const R=new THREE.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,alpha:VIG,preserveDrawingBuffer:VIG,powerPreference:'high-performance'});
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.1;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.physicallyCorrectLights=true;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(20,1,1,60),HCAM=HM/2/Math.tan(10*Math.PI/180);cam.position.set(0,HCAM,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
const tex=(cv,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};

/* reflets : un salon sombre, des lustres et des fenêtres bleutées */
{const t=tex(toile(1024,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5a4a3e');g.addColorStop(.5,'#1d1420');g.addColorStop(1,'#070509');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(const[a,b,l,e,k]of[[70,30,200,44,'#fff4dc'],[430,60,120,40,'#ffd9a0'],[720,26,190,40,'#fff'],[300,150,40,70,'#9cc4ff'],[620,150,40,70,'#9cc4ff'],[930,150,40,70,'#9cc4ff']]){x.fillStyle=k;x.fillRect(a,b,l,e)}
  for(let i=0;i<90;i++){x.fillStyle=`rgba(255,${rnd(200,240)|0},${rnd(140,200)|0},.95)`;x.beginPath();x.arc(rnd(0,w),rnd(10,150),rnd(1.5,4.5),0,TAU);x.fill()}}));
  t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}

/* ---------- marbres ---------- */
const PERM=new Uint16Array(65536).map(()=>Math.random()*65536);
function bruit(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),g=(p,q)=>PERM[(PERM[p&65535]+q*131)&65535]/65535;return(g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b}
const fbm=(x,y,n=5)=>{let s=0,a=.5,t=0;for(let i=0;i<n;i++){s+=a*bruit(x,y);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.01+9.7}return s/t};
/* fond, nuage, veine : trois teintes ; f : échelle, n : finesse des veines */
function marbre(z,[A,B,V],f,n,force){return toile(z,z,(x)=>{const d=x.createImageData(z,z),p=d.data,h=k=>[1,3,5].map(i=>parseInt(k.slice(i,i+2),16)),a=h(A),b=h(B),v=h(V),o=rnd(0,900);
  for(let j=0;j<z;j++)for(let i=0;i<z;i++){const u=i/z*f+o,w=j/z*f+o,q=fbm(u,w,4),r=fbm(u+q*2.6+3,w+q*2.2+8,5);let k=1-Math.abs(r*2-1)*n;k=k>0?k*k:0;const s=fbm(u*2.4+q*3+40,w*2.4+20,4);let m=1-Math.abs(s*2-1)*n*2.2;m=m>0?m*m*.4:0;const ve=Math.min(1,(k+m)*force*(.35+q)),nu=doux(.25,.8,r),e=(j*z+i)*4;
    for(let c=0;c<3;c++)p[e+c]=(a[c]+(b[c]-a[c])*nu)*(1-ve)+v[c]*ve;p[e+3]=255}
  x.putImageData(d,0,0)})}
const M=VIG?null:{noir:marbre(640,['#0b0b10','#1c1b24','#d9d2c8'],3.2,13,.75),creme:marbre(640,['#d8c6a4','#b99f78','#7d5a37'],3,9,.55),rouge:marbre(512,['#5a1016','#7f1f20','#e3b9a0'],3.4,10,.6),vert:marbre(512,['#0b2c26','#17493c','#a9cdb4'],3.4,10,.55)};

/* ---------- le sol, dessiné d'une pièce pour la forme de l'image ---------- */
const solMat=new THREE.MeshPhysicalMaterial({roughness:.3,metalness:0,envMapIntensity:.42,clearcoat:.35,clearcoatRoughness:.12}),sol=new THREE.Mesh(new THREE.PlaneGeometry(1,1),solMat);sol.rotation.x=-Math.PI/2;sol.receiveShadow=true;if(!VIG)sc.add(sol);
let larg=16,EA=6.6,EB=2.12;
function dessineSol(){const lw=larg+1.6,lh=HM+2.4,E=Math.min(190,3400/lw),decale=(CY-.5)*HM;
  const dess=(metal)=>toile(lw*E|0,lh*E|0,(x,w,h)=>{x.scale(E,E);x.translate(lw/2,lh/2);
    /* une dalle taillée dans un bloc : chacune prend un autre morceau du marbre */
    const pose=(m,chemin,ton=0)=>{x.save();x.beginPath();chemin();if(metal){x.fillStyle='rgb(0,78,0)';x.fill()}else{x.clip();const q=1/150;x.save();x.translate(pose.x||0,pose.y||0);x.rotate(rnd(0,TAU));const z=m.width*q;for(let i=-3;i<3;i++)for(let j=-3;j<3;j++)if(pose.g||(Math.abs(i+.5)<1&&Math.abs(j+.5)<1))x.drawImage(m,i*z,j*z,z+.01,z+.01);x.restore();if(ton){x.fillStyle=ton>0?`rgba(255,240,215,${ton})`:`rgba(6,3,10,${-ton})`;x.fill()}}x.restore()};
    const filet=(chemin,l=.045)=>{x.beginPath();chemin();x.lineWidth=l;x.strokeStyle=metal?'rgb(0,80,255)':'#c99a45';x.stroke();if(!metal){x.lineWidth=l*.25;x.strokeStyle='rgba(255,236,178,.8)';x.stroke()}};
    /* damier en losange, cabochons rouges aux croisements */
    const P=1.5,nx=Math.ceil(lw/P)+2,ny=Math.ceil(lh/P)+2;pose.g=false;
    for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++){const cx=i*P+(j&1?P/2:0),cy=j*P/2;if(Math.abs(cx)>lw/2+P||Math.abs(cy)>lh/2+P)continue;pose.x=cx;pose.y=cy;const lo=(r)=>()=>{x.moveTo(cx,cy-r);x.lineTo(cx+r,cy);x.lineTo(cx,cy+r);x.lineTo(cx-r,cy);x.closePath()};pose(j&1?M.vert:M.creme,lo(P/2),j&1?rnd(-.3,-.1):rnd(-.42,-.3));x.beginPath();lo(P/2)();x.lineWidth=.018;x.strokeStyle=metal?'rgb(0,170,0)':'rgba(20,10,8,.75)';x.stroke()}
    for(let j=-ny;j<=ny;j++)for(let i=-nx;i<=nx;i++){const cx=i*P+(j&1?0:P/2),cy=j*P/2;if(Math.abs(cx)>lw/2+P||Math.abs(cy)>lh/2+P)continue;pose.x=cx;pose.y=cy;const c=()=>x.arc(cx,cy,.16,0,TAU);pose(M.rouge,c);filet(c,.028)}
    const ell=(a,b,s)=>()=>x.ellipse(0,0,Math.max(.1,EA+a),Math.max(.1,EB+b),0,0,TAU,s);
    pose.g=true;pose.x=pose.y=0;
    /* l'anneau noir où reposent les masques, bordé de rouge et de laiton */
    pose(M.rouge,ell(1.5,1.5));pose(M.noir,ell(1.3,1.3));filet(ell(1.5,1.5),.05);filet(ell(1.3,1.3),.03);
    /* frise de laiton : une volute tous les pas, le long de l'anneau */
    const n=Math.round(Math.PI*(EA+EB+2.3)/.42);for(let i=0;i<n;i++){const a=i/n*TAU,px=Math.cos(a)*(EA+1.4),py=Math.sin(a)*(EB+1.4);filet(()=>x.arc(px,py,.045,0,TAU),.02)}
    const ia=Math.max(1.75,EA-1.02),ib=Math.max(1.75,EB-.42);
    const inn=()=>x.ellipse(0,0,ia,ib,0,0,TAU);pose(M.creme,inn,-.05);filet(inn,.05);const in2=()=>x.ellipse(0,0,ia-.14,ib-.14,0,0,TAU);filet(in2,.022);
    /* rayons : une étoile de marbres alternés sort du centre et remplit l'ovale */
    x.save();x.beginPath();x.ellipse(0,0,ia-.14,ib-.14,0,0,TAU);x.clip();const K=16;for(let i=0;i<K*2;i++){const a=i/K/2*TAU,b=(i+1)/K/2*TAU,L=lw;const t=()=>{x.moveTo(0,0);x.lineTo(Math.cos(a)*L,Math.sin(a)*L);x.lineTo(Math.cos(b)*L,Math.sin(b)*L);x.closePath()};pose(M.creme,t,i&1?-.34:-.16);filet(t,.018)}x.restore();
    const rd=r=>()=>x.arc(0,0,r,0,TAU);pose(M.noir,rd(RC+.24));filet(rd(RC+.24),.05);pose(M.vert,rd(RC-.16));filet(rd(RC-.16),.03);
    for(let k=0;k<2;k++)for(let i=0;i<8;i++){const a=(i+k*.5)/8*TAU,r=k?1.02:1.3,s=k?.2:.24,t=()=>{x.moveTo(Math.cos(a)*r,Math.sin(a)*r);x.lineTo(Math.cos(a+TAU/16)*s*1.7,Math.sin(a+TAU/16)*s*1.7);x.lineTo(0,0);x.lineTo(Math.cos(a-TAU/16)*s*1.7,Math.sin(a-TAU/16)*s*1.7);x.closePath()};pose(k?M.rouge:M.creme,t);filet(t,.016)}
    if(!metal){/* assombri vers les bords : le regard reste sur les masques */const g=x.createRadialGradient(0,0,1,0,0,1);g.addColorStop(0,'rgba(5,2,10,0)');g.addColorStop(.62,'rgba(5,2,10,.05)');g.addColorStop(1,'rgba(5,2,10,.62)');x.save();x.scale(EA+2.6,EB+3.4);x.fillStyle=g;x.fillRect(-3,-3,6,6);x.restore()}});
  for(const k of['map','metalnessMap'])solMat[k]?.dispose();const G=tex(dess(true),false);solMat.map=tex(dess(false));solMat.metalnessMap=solMat.roughnessMap=G;solMat.metalness=1;solMat.roughness=1;solMat.needsUpdate=true;sol.scale.set(lw,lh,1)}

/* ---------- métaux ---------- */
const or=new THREE.MeshStandardMaterial({color:lin('#e2aa48'),metalness:1,roughness:.24,envMapIntensity:1.7}),argent=new THREE.MeshStandardMaterial({color:lin('#dfe2ea'),metalness:1,roughness:.22,envMapIntensity:1.5});
const ajoute=(g,geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};

/* ---------- la couronne de pierres ---------- */
const centre=new THREE.Group();if(!VIG)sc.add(centre);
for(const[r,e]of[[RC-.13,.035],[RC+.13,.045]]){const t=ajoute(centre,new THREE.TorusGeometry(r,e,12,140),or,0,.05,0);t.rotation.x=Math.PI/2}
const gem=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.072,0).scale(1,.75,1),new THREE.MeshPhysicalMaterial({roughness:.05,metalness:0,clearcoat:1,envMapIntensity:2.2,flatShading:true}),NG),
  lueurT=tex(toile(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(.2,'rgba(255,255,255,.3)');g.addColorStop(.5,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)})),
  lueur=new THREE.InstancedMesh(new THREE.PlaneGeometry(.52,.52).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:lueurT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),NG);
{const m=new THREE.Matrix4(),q=new THREE.Quaternion(),u=new THREE.Vector3(1,1,1),y=new THREE.Vector3(0,1,0);for(let i=0;i<NG;i++){const a=i/NG*TAU-Math.PI/2,p=new THREE.Vector3(Math.cos(a)*RC,.07,Math.sin(a)*RC);m.compose(p,q.setFromAxisAngle(y,-a),u);gem.setMatrixAt(i,m);p.y=.17;m.compose(p,q,u);lueur.setMatrixAt(i,m);gem.setColorAt(i,lin('#fff'));lueur.setColorAt(i,lin('#000'))}gem.frustumCulled=lueur.frustumCulled=false;centre.add(gem,lueur)}

/* ---------- l'aiguille ---------- */
const aig=new THREE.Group();centre.add(aig);{
  const s=new THREE.Shape();s.moveTo(1.3,0);s.lineTo(1.0,.17);s.quadraticCurveTo(1.02,.07,.9,.055);s.lineTo(.72,.05);s.quadraticCurveTo(.62,.17,.5,.05);s.lineTo(.2,.075);s.lineTo(-.45,.05);s.quadraticCurveTo(-.55,.24,-.86,.27);s.quadraticCurveTo(-.72,.12,-.74,0);
  s.quadraticCurveTo(-.72,-.12,-.86,-.27);s.quadraticCurveTo(-.55,-.24,-.45,-.05);s.lineTo(.2,-.075);s.lineTo(.5,-.05);s.quadraticCurveTo(.62,-.17,.72,-.05);s.lineTo(.9,-.055);s.quadraticCurveTo(1.02,-.07,1.0,-.17);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:.02,bevelEnabled:true,bevelThickness:.045,bevelSize:.03,bevelSegments:4,curveSegments:20});g.rotateX(-Math.PI/2);ajoute(aig,g,or,0,.2,0);
  ajoute(aig,new THREE.LatheGeometry([[0,.42],[.09,.41],[.16,.36],[.19,.3],[.27,.28],[.29,.22],[.24,.18],[.3,.12],[.34,.04],[.34,0]].map(p=>new THREE.Vector2(...p)),48),or);
  const r=ajoute(aig,new THREE.SphereGeometry(.125,32,20).scale(1,.6,1),new THREE.MeshPhysicalMaterial({color:lin('#b00a22'),roughness:.04,clearcoat:1,envMapIntensity:2.6}),0,.43,0);r.castShadow=false}
let angA=0,vA=0;

/* ---------- les masques ---------- */
/* contours : moitié droite, du haut au bas (x vers la droite, y vers le front) */
const FORMES=[
 {/* colombine */pts:[[0,.34],[.22,.43],[.55,.47],[.98,.66],[.95,.3],[.84,-.04],[.62,-.3],[.36,-.33],[.2,-.22],[.11,-.36],[0,-.39]],oeil:[.41,.06,.2,.09,.22],plumes:'centre',e:.86,dy:-.22},
 {/* chat */pts:[[0,.33],[.2,.4],[.3,.5],[.52,1.0],[.74,.52],[.88,.28],[.9,-.02],[.72,-.3],[.42,-.36],[.2,-.22],[.1,-.35],[0,-.37]],oeil:[.41,.07,.2,.1,.38],plumes:'',e:.86,dy:-.18},
 {/* papillon */pts:[[0,.16],[.16,.4],[.5,.74],[.93,.84],[1.05,.56],[.88,.22],[.99,-.1],[.86,-.44],[.52,-.5],[.26,-.24],[.11,-.35],[0,-.36]],oeil:[.42,.08,.21,.1,.3],plumes:'',e:.84,dy:-.12},
 {/* volto */pts:[[0,.8],[.34,.76],[.62,.5],[.71,.1],[.65,-.28],[.45,-.64],[.2,-.83],[0,-.86]],oeil:[.29,.13,.165,.075,.12],plumes:'volto',e:.75,dy:-.1}];
const RX=1.12,RY=1.06;
function relief(k,x,y){const ax=Math.abs(x),[ex,ey]=FORMES[k].oeil,g=(u,v,a,b)=>Math.exp(-((u/a)**2)-((v/b)**2)),volto=k===3;
  let h=.5-.36*x*x-(volto?.3:.1)*y*y;h+=.25*Math.exp(-((x/(.085+.06*doux(.1,-.25,y)))**2))*doux(.32,-.2,y)*(volto?1-doux(-.24,-.34,y):1);
  h-=.13*g(ax-ex,y-ey,.25,.14);h+=.07*g(ax-ex*1.02,y-ey-.2-.1*(ax-ex),.3,.06);h+=.05*g(ax-ex*1.15,y-ey+.24,.2,.13);
  if(volto){h+=.075*g(x,y+.47,.17,.035)+.085*g(x,y+.55,.14,.04)-.05*g(x,y+.51,.19,.014)+.06*g(x,y+.74,.18,.09)}
  if(k===2)h+=.03*Math.cos(Math.atan2(y-ey,ax-.2)*9)*doux(.55,.95,Math.hypot(ax,y));
  if(k===1)h-=.07*g(ax-.52,y-.7,.09,.17);return h}
const boucle2=k=>{const P=FORMES[k].pts,L=[...P.map(p=>[p[0],p[1]]),...P.slice(1,-1).reverse().map(p=>[-p[0],p[1]])];return new THREE.CatmullRomCurve3(L.map(p=>new THREE.Vector3(p[0],p[1],0)),true,'centripetal').getSpacedPoints(260)};
const oeil=(k,s,m=1)=>{const[ex,ey,a,b,t]=FORMES[k].oeil,L=[];for(let i=0;i<64;i++){const u=i/64*TAU,px=Math.cos(u)*a*m,py=Math.sin(u)*b*m*(1-.25*Math.cos(u))+(Math.cos(u)*.5)*t*a*m;L.push(new THREE.Vector3(s*(ex+px),ey+py,0))}return L};
const melange=(a,b,k)=>'#'+new THREE.Color(a).lerp(new THREE.Color(b),k).getHexString();
/* peinture d'un masque : laque de la couleur du joueur, motifs, et la même dorure dans la carte des métaux */
function peinture(k,col,arg){const Z=460,w=RX*2*Z|0,h=RY*2*Z|0,cont=boucle2(k),clair=melange(col,'#ffffff',.38),sombre=melange(col,'#0a0410',.62),mi=melange(col,'#0a0410',.3);
  const fond=(x,met)=>{x.translate(w/2,h/2);x.scale(Z,-Z);const ch=L=>{L.forEach((p,i)=>i?x.lineTo(p.x,p.y):x.moveTo(p.x,p.y));x.closePath()};
    x.save();x.beginPath();x.rect(-RX,-RY,RX*2,RY*2);if(met)x.fillStyle='rgb(0,96,0)';else{const g=x.createRadialGradient(0,.1,.05,0,.05,1.15);g.addColorStop(0,clair);g.addColorStop(.32,col);g.addColorStop(1,mi);x.fillStyle=g}x.fill();
    const dor=(l,f)=>{x.beginPath();f();x.lineWidth=l;x.lineCap='round';x.strokeStyle=met?'rgb(0,66,255)':arg?'#e6e9f0':'#eab650';x.stroke()},perle=(a,b,r)=>{x.beginPath();x.arc(a,b,r,0,TAU);x.fillStyle=met?'rgb(0,60,255)':arg?'#f1f3f8':'#f3c566';x.fill()};
    const vol=(cx,cy,r,a0,tours,s)=>()=>{for(let i=0;i<=60;i++){const t=i/60,a=a0+s*t*tours*TAU,q=r*(1-t*.88);x[i?'lineTo':'moveTo'](cx+Math.cos(a)*q,cy+Math.sin(a)*q)}};
    if(k===2||k===3){/* losanges d'Arlequin */const p=k===2?.24:.2;for(let j=-9;j<9;j++)for(let i=-9;i<9;i++){const cx=i*p+(j&1?p/2:0),cy=j*p*.62;if(k===3&&cx<.0)continue;x.beginPath();x.moveTo(cx,cy-p*.62);x.lineTo(cx+p/2,cy);x.lineTo(cx,cy+p*.62);x.lineTo(cx-p/2,cy);x.closePath();if(!met){x.fillStyle=j&1?(k===3?'#f3e9da':clair):(k===3?col:sombre);x.globalAlpha=k===3?1:.55;x.fill();x.globalAlpha=1}dor(.007,()=>{x.moveTo(cx,cy-p*.62);x.lineTo(cx+p/2,cy);x.lineTo(cx,cy+p*.62);x.lineTo(cx-p/2,cy);x.closePath()})}
      if(k===3){/* l'autre moitié du visage : porcelaine craquelée */if(!met){x.fillStyle='#f1e7d8';x.fillRect(-RX,-RY,RX,RY*2);x.strokeStyle='rgba(120,90,60,.2)';x.lineWidth=.003;for(let i=0;i<90;i++){let a=rnd(-RX,0),b=rnd(-RY,RY),d=rnd(0,TAU);x.beginPath();x.moveTo(a,b);for(let q=0;q<5;q++){d+=rnd(-.8,.8);a+=Math.cos(d)*.05;b+=Math.sin(d)*.05;x.lineTo(Math.min(-.005,a),b)}x.stroke()}}dor(.018,()=>{x.moveTo(0,1);x.lineTo(0,-1)});
        x.beginPath();x.ellipse(0,-.505,.155,.07,0,0,TAU);if(!met){x.fillStyle=col;x.fill()}else{x.fillStyle='rgb(0,40,0)';x.fill()}if(!met){x.strokeStyle=sombre;x.lineWidth=.012;x.beginPath();x.moveTo(-.15,-.505);x.quadraticCurveTo(-.05,-.49,0,-.515);x.quadraticCurveTo(.05,-.49,.15,-.505);x.stroke()}}}
    for(const s of[-1,1]){
      if(k===0){dor(.02,vol(s*.66,.36,.15,s>0?-1.6:Math.PI+1.6,1.6,s));dor(.016,vol(s*.4,.32,.085,s>0?2.6:Math.PI-2.6,1.4,-s));dor(.016,vol(s*.66,-.14,.12,s>0?1.4:Math.PI-1.4,1.5,-s));dor(.013,()=>{x.moveTo(s*.06,.26);x.quadraticCurveTo(s*.3,.36,s*.52,.32);x.quadraticCurveTo(s*.8,.3,s*.9,.52)});dor(.013,()=>{x.moveTo(s*.8,.02);x.quadraticCurveTo(s*.72,-.02,s*.78,.26)});for(let i=0;i<5;i++)perle(s*(.12+i*.035),.2-i*.05-.02,.012);perle(s*.86,.5,.022)}
      if(k===1){if(!met){x.fillStyle=sombre;x.globalAlpha=.75;x.beginPath();x.moveTo(s*.4,.55);x.quadraticCurveTo(s*.5,.8,s*.52,.9);x.quadraticCurveTo(s*.62,.7,s*.66,.52);x.closePath();x.fill();x.globalAlpha=1}for(let i=0;i<4;i++)dor(.013,()=>{x.moveTo(s*.2,-.1-i*.028);x.quadraticCurveTo(s*.5,-.13-i*.055,s*(.84-i*.05),-.02-i*.09)});dor(.018,vol(s*.72,.24,.1,s>0?-.4:Math.PI+.4,1.5,s));for(let i=0;i<3;i++)dor(.016,()=>{x.moveTo(s*(.05+i*.055),.3+i*.02);x.quadraticCurveTo(s*(.06+i*.05),.22,s*(.04+i*.03),.14)});for(let i=0;i<3;i++)perle(s*(.24+i*.06),-.17-(i&1)*.035,.011)}
      if(k===2){dor(.02,()=>{x.moveTo(s*.12,.2);x.quadraticCurveTo(s*.4,.5,s*.92,.7)});dor(.02,()=>{x.moveTo(s*.62,-.02);x.quadraticCurveTo(s*.8,.0,s*.9,-.14)});dor(.018,vol(s*.82,.55,.12,s>0?-.8:Math.PI+.8,1.5,s));dor(.018,vol(s*.72,-.28,.11,s>0?.8:Math.PI-.8,1.5,-s));for(let i=0;i<6;i++)perle(s*(.42+i*.09),.6+i*.028,.014)}}
    if(k===3){/* paupières et arabesques sur la porcelaine */if(!met){x.fillStyle=col;x.globalAlpha=.8;x.beginPath();x.ellipse(-.29,.13,.24,.17,0,0,TAU);x.fill();x.globalAlpha=1}dor(.016,vol(-.42,.42,.13,2.4,1.6,-1));dor(.014,vol(-.24,.5,.08,.4,1.4,1));dor(.014,vol(-.48,-.2,.1,-2.6,1.5,1));dor(.012,()=>{x.moveTo(-.29,-.02);x.quadraticCurveTo(-.36,-.2,-.29,-.36)});perle(-.29,-.4,.018)}
    /* liseré intérieur, qui suit le contour */
    dor(.012,()=>cont.forEach((p,i)=>{const a=p.x*.945,b=p.y*(p.y>0?.93:.9);i?x.lineTo(a,b):x.moveTo(a,b)}));for(const s of[-1,1])dor(.02,()=>ch(oeil(k,s,1.22)));
    x.restore();
    if(!met){/* ombre douce au bord, pour le modelé, puis découpe */x.beginPath();ch(cont);x.lineWidth=.12;x.strokeStyle='rgba(8,2,12,.16)';x.stroke();x.lineWidth=.06;x.stroke();x.globalCompositeOperation='destination-in';x.beginPath();ch(cont);x.fill();x.globalCompositeOperation='destination-out';for(const s of[-1,1]){x.beginPath();ch(oeil(k,s));x.fill()}x.globalCompositeOperation='source-over'}};
  return[tex(toile(w,h,x=>fond(x,false))),tex(toile(w,h,x=>fond(x,true)),false)]}
/* une plume d'autruche : tige et barbes souples, teintée ensuite par le matériau */
const plumeT=[0,1].map(()=>tex(toile(256,512,(x)=>{x.lineCap='round';const tige=t=>[128+Math.sin(t*2.2)*16,500-t*470];
  for(let i=0;i<1500;i++){const t=Math.pow(Math.random(),.85),[a,b]=tige(t),s=Math.random()<.5?-1:1,l=(26+92*Math.pow(Math.sin(Math.min(1,t*1.02+.06)*Math.PI*.86),.7))*rnd(.42,1.12),g=120+Math.random()*135|0;x.strokeStyle=`rgba(${g},${g},${g},${rnd(.35,.85)})`;x.lineWidth=rnd(.8,1.9);x.beginPath();x.moveTo(a,b);x.bezierCurveTo(a+s*l*.5,b-l*.42,a+s*l*.95,b-l*.3,a+s*l*rnd(.8,1),b+l*rnd(.02,.3));x.stroke()}
  x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();for(let i=0;i<=30;i++){const[a,b]=tige(i/30);x[i?'lineTo':'moveTo'](a,b)}x.stroke()})));
function plume(g,col,x,y,z,ang,l,i){const geo=new THREE.PlaneGeometry(l*.5,l,4,14);geo.translate(0,l/2,0);const p=geo.attributes.position;for(let q=0;q<p.count;q++){const v=p.getY(q)/l,u=p.getX(q);p.setZ(q,Math.sin(v*2.5)*l*.22-u*u*.6);p.setX(q,u+Math.sin(v*1.4)*l*.1*(i&1?1:-1))}geo.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({map:plumeT[i&1],color:lin(col),transparent:true,depthWrite:false,side:THREE.DoubleSide,roughness:.8,envMapIntensity:.5}),o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=ang;o.castShadow=true;o.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:plumeT[i&1],alphaTest:.5});o.renderOrder=2+i*.01;g.add(o);return o}
function ruban(g,col,s,x0,y0,z0){/* satin : un ruban étroit qui ondule sur le côté */const n=60,P=[],I=[],c=new THREE.CatmullRomCurve3([[x0,y0,z0],[x0+s*.18,y0-.05,.1],[x0+s*.12,y0-.34,.13],[x0+s*.3,y0-.5,.05],[x0+s*.16,y0-.78,.1]].map(p=>new THREE.Vector3(...p)));
  for(let i=0;i<=n;i++){const t=i/n,p=c.getPoint(t),d=c.getTangent(t),v=new THREE.Vector3(-d.y,d.x,Math.sin(t*9)*1.1).normalize().multiplyScalar(.05);P.push(p.x+v.x,p.y+v.y,Math.max(.012,p.z+v.z),p.x-v.x,p.y-v.y,Math.max(.012,p.z-v.z));if(i<n){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setIndex(I);geo.computeVertexNormals();const o=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:lin(col),side:THREE.DoubleSide,roughness:.36,sheen:1,sheenColor:lin('#ffffff'),sheenRoughness:.4,envMapIntensity:1.1}));o.castShadow=o.receiveShadow=true;g.add(o)}
/* forme et métal de chaque couleur de COULEURS (relais.js) */
const TYPE=[1,0,2,3,0,1,2,3,0,1,2,3],METAL=[1,0,0,0,0,1,0,0,1,0,0,0];
function masque(c){const k=TYPE[c],F=FORMES[k],brut=COULEURS[c][1],col=c===1?'#c9141f':c===5?'#ff7d12':c===0?'#ffc414':c===9?'#26262e':c===7?'#e9e2d4':c===11?'#66727f':brut,arg=METAL[c],met=arg?argent:or,g=new THREE.Group(),v=new THREE.Group();/* v : modelé debout (x, y, relief z), couché ensuite */
  const[map,mr]=peinture(k,col,arg),geo=new THREE.PlaneGeometry(RX*2,RY*2,150,140),p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,relief(k,p.getX(i),p.getY(i)));geo.computeVertexNormals();
  const mat=new THREE.MeshPhysicalMaterial({map,metalnessMap:mr,roughnessMap:mr,metalness:1,roughness:1,clearcoat:.55,clearcoatRoughness:.18,envMapIntensity:1.15,alphaTest:.5,alphaToCoverage:true,side:THREE.DoubleSide});ajoute(v,geo,mat);
  /* passementerie : un cordon torsadé autour du masque et des yeux */
  const cordon=(L,r)=>{const pts=L.map(q=>new THREE.Vector3(q.x,q.y,relief(k,q.x,q.y)+.005)),cu=new THREE.CatmullRomCurve3(pts,true),t=ajoute(v,new THREE.TubeGeometry(cu,L.length*2,r,8,true),met),pp=t.geometry.attributes.position,no=t.geometry.attributes.normal,nr=9;for(let i=0;i<pp.count;i++){const a=Math.floor(i/nr),b=i%nr,h=.2*r*Math.sin(a*.9+b/8*TAU*2);pp.setXYZ(i,pp.getX(i)+no.getX(i)*h,pp.getY(i)+no.getY(i)*h,pp.getZ(i)+no.getZ(i)*h)}t.geometry.computeVertexNormals()};
  cordon(boucle2(k),.027);cordon(oeil(k,1,1.04),.014);cordon(oeil(k,-1,1.04),.014);
  /* pierre du front, dans sa griffe */
  const py=k===3?.52:k===2?.12:.24,pz=relief(k,0,py),pier=ajoute(v,new THREE.IcosahedronGeometry(.082,1).scale(1,1.25,.6),new THREE.MeshPhysicalMaterial({color:lin(c===1||c===4||c===5?'#0fae7c':'#d0102e'),roughness:.03,clearcoat:1,envMapIntensity:3,flatShading:true}),0,py,pz+.03),gr=ajoute(v,new THREE.TorusGeometry(.088,.018,8,30).scale(1,1.22,1),met,0,py,pz+.015);
  for(const s of[-1,1])for(let i=0;i<2;i++){const a=s*(.13+i*.075),b=py+.02+i*.03;ajoute(v,new THREE.SphereGeometry(.026-i*.006,14,10),met,a,b,relief(k,a,b)+.012)}
  const pc=c===7?'#f6efe2':c===9?'#3a3a48':c===11?'#aeb6be':col;
  if(F.plumes==='centre'){for(const[i,[a,l]]of[[.95,.82],[-.95,.82],[.5,.98],[-.5,.98],[0,1.08]].entries())plume(v,i===4?melange(pc,'#ffffff',.35):i>1?pc:melange(pc,'#0a0410',.25),-Math.sin(a)*.1,.3,.44+i*.012,a,l,i)}
  else if(F.plumes==='volto'){for(const[i,[a,l]]of[[1.0,.6],[-1.0,.6],[.52,.72],[-.52,.72],[0,.78]].entries())plume(v,i>1?pc:melange(pc,'#ffffff',.3),-Math.sin(a)*.34,.66+Math.cos(a)*.1,.2+i*.012,a,l,i)}
  else if(k===1){plume(v,pc,.78,.36,.24,-.95,.72,0);plume(v,melange(pc,'#ffffff',.3),.74,.42,.26,-.55,.66,1)}
  else for(const s of[-1,1]){plume(v,pc,s*.08,.3,.4,-s*.32,.74,s>0?0:1)}
  if(k!==3)for(const s of[-1,1])ruban(v,k===1?melange(pc,'#ffffff',.15):pc,s,s*F.pts[k===2?6:5][0]*.96,F.pts[k===2?6:5][1]+.06,.16);
  v.scale.setScalar(F.e);v.position.y=0;v.children.forEach(o=>o.position.y+=F.dy);const co=new THREE.Group();co.rotation.x=-Math.PI/2;co.add(v);g.add(co);g.userData={c,co,v};return g}

/* ---------- cachets de cire (les votes) ---------- */
const cireB=toile(256,256,(x)=>{x.fillStyle='#888';x.fillRect(0,0,256,256);x.fillStyle='#4a4a4a';x.beginPath();x.arc(128,128,84,0,TAU);x.fill();x.strokeStyle='#eee';x.lineWidth=6;x.beginPath();x.arc(128,128,74,0,TAU);x.stroke();x.fillStyle='#f4f4f4';/* un loup, en creux */x.beginPath();x.moveTo(72,104);x.quadraticCurveTo(128,122,184,104);x.quadraticCurveTo(188,156,150,156);x.quadraticCurveTo(134,154,128,138);x.quadraticCurveTo(122,154,106,156);x.quadraticCurveTo(68,156,72,104);x.fill();x.fillStyle='#4a4a4a';for(const s of[-1,1]){x.beginPath();x.ellipse(128+s*28,130,15,8,s*.2,0,TAU);x.fill()}}),cireT=tex(cireB,false);
const cireG=(()=>{const n=72,m=9,P=[],U=[],I=[];const pr=[[0,.075],[.55,.075],[.7,.078],[.76,.12],[.86,.135],[.95,.11],[1,.06],[1.02,.02],[1,0]];for(let j=0;j<m;j++)for(let i=0;i<=n;i++){const a=i/n*TAU,w=j>3?1+(.07*Math.sin(a*3+1)+.05*Math.sin(a*5+2)+.03*Math.sin(a*9))*(j-3)/5:1,r=pr[j][0]*w;P.push(Math.cos(a)*r*.2,pr[j][1],-Math.sin(a)*r*.2);U.push(.5+Math.cos(a)*r*.46,.5+Math.sin(a)*r*.46);if(j<m-1&&i<n){const q=j*(n+1)+i;I.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g})();
const sceaux=new Map();/* par votant : {o, de, a, t0} */
function sceau(c){let s=sceaux.get(c);if(!s){const o=new THREE.Mesh(cireG,new THREE.MeshPhysicalMaterial({color:lin(c===9?'#33333c':COULEURS[c][1]),bumpMap:cireT,bumpScale:.012,roughness:.34,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:1.1}));o.castShadow=o.receiveShadow=true;o.rotation.y=rnd(-.5,.5);s={o,p:new THREE.Vector3(),de:new THREE.Vector3(),a:null,t0:0,sur:null};sceaux.set(c,s);sc.add(o)}return s}

/* ---------- la médaille de vérité et la carte du mot ---------- */
const PT='"Abril Fatface",Georgia,serif',EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"';
const RM=1.36,medG=new THREE.CylinderGeometry(RM,RM,.1,96).rotateY(Math.PI/2),medT={};
function medaille(imp){if(medT[imp])return medT[imp];const cv=toile(1024,1024,(x,w)=>{const c=w/2,g=x.createRadialGradient(c,c*.8,40,c,c,c);if(imp){g.addColorStop(0,'#e2263a');g.addColorStop(.7,'#8f0a1d');g.addColorStop(1,'#4a0510')}else{g.addColorStop(0,'#23a884');g.addColorStop(.7,'#0c6350');g.addColorStop(1,'#05332b')}x.fillStyle=g;x.fillRect(0,0,w,w);
    x.save();x.translate(c,c);x.strokeStyle='rgba(255,225,150,.2)';x.lineWidth=5;for(let i=0;i<72;i++){x.rotate(TAU/72);x.beginPath();x.moveTo(150,0);x.lineTo(430,0);x.stroke()}x.restore();
    x.strokeStyle='#f0c465';x.lineWidth=14;x.beginPath();x.arc(c,c,440,0,TAU);x.stroke();x.lineWidth=5;x.beginPath();x.arc(c,c,412,0,TAU);x.stroke();
    const loup=(y,z,r)=>{x.save();x.translate(c,y);x.rotate(r);x.scale(z,z);x.fillStyle='#ffe3a0';x.beginPath();x.moveTo(-120,-46);x.quadraticCurveTo(0,-8,120,-46);x.quadraticCurveTo(130,66,48,62);x.quadraticCurveTo(12,58,0,26);x.quadraticCurveTo(-12,58,-48,62);x.quadraticCurveTo(-130,66,-120,-46);x.fill();x.fillStyle=imp?'#7a0a19':'#0a5143';for(const s of[-1,1]){x.beginPath();x.ellipse(s*58,8,34,imp?15:20,imp?s*.38:-s*.12,0,TAU);x.fill()}x.restore()};loup(300,1.25,0);loup(724,1.25,Math.PI);
    x.fillStyle=imp?'#4a0510':'#05332b';x.fillRect(60,412,904,200);x.fillStyle='#f0c465';x.fillRect(60,412,904,8);x.fillRect(60,604,904,8);x.textAlign='center';x.textBaseline='middle';let z=190;x.font=`400 ${z}px ${PT}`;const t=imp?'Imposteur':'Innocent';z*=Math.min(1,840/x.measureText(t).width);x.font=`400 ${z}px ${PT}`;x.fillStyle='#fff3d6';x.fillText(t,c,508)});return medT[imp]=tex(cv)}
const medM=new THREE.MeshPhysicalMaterial({roughness:.28,clearcoat:.9,clearcoatRoughness:.08,envMapIntensity:.7}),med=new THREE.Mesh(medG,[or,medM,or]);med.castShadow=true;const medB=new THREE.Mesh(new THREE.TorusGeometry(RM,.07,14,100).rotateX(Math.PI/2),or);medB.castShadow=true;
const piv=new THREE.Group(),medPos=new THREE.Group();medPos.add(med,medB);medPos.rotation.z=Math.PI;piv.add(medPos);piv.visible=false;sc.add(piv);
const CL=3.5,CH=2.46,carteM=new THREE.MeshPhysicalMaterial({roughness:.5,clearcoat:.4,clearcoatRoughness:.25,envMapIntensity:.45}),carte=new THREE.Group();{const s=new THREE.Shape(),r=.16,a=CL/2,b=CH/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const g=new THREE.ShapeGeometry(s,10),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/CL+.5,p.getY(i)/CH+.5);const f=new THREE.Mesh(g,carteM);f.position.z=.031;f.receiveShadow=true;const d=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:lin('#c79a48'),metalness:.9,roughness:.35}));d.position.z=-.021;d.castShadow=true;const h=new THREE.Group();h.rotation.x=-Math.PI/2;h.add(d,f);carte.add(h);carte.visible=false;sc.add(carte)}
/* la carte se lit des deux côtés, comme une carte à jouer */
function faceCarte(mot,emo,sous){const cv=toile(1400,984,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#fff8e8');g.addColorStop(1,'#efdfbf');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle='#8e1224';x.lineWidth=12;x.strokeRect(34,34,w-68,h-68);x.strokeStyle='#c0913e';x.lineWidth=5;x.strokeRect(54,54,w-108,h-108);
    for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){x.save();x.translate(a?w-54:54,b?h-54:54);x.scale(a?-1:1,b?-1:1);x.strokeStyle='#c0913e';x.lineWidth=6;for(const[r,q]of[[74,0],[46,0]]){x.beginPath();x.arc(0,0,r,0,Math.PI/2);x.stroke()}x.fillStyle='#8e1224';x.beginPath();x.arc(24,24,11,0,TAU);x.fill();x.restore()}
    /* au mur ou sur une télé, les deux moitiés se lisent à l'endroit */
    for(const r of[0,1]){const mur=!!(window.ECRAN&&ECRAN.mur),k=mur&&r?-1:1;x.save();x.translate(w/2,h/2);if(!mur)x.rotate(r*Math.PI);x.textAlign='center';x.textBaseline='middle';let z=212;x.font=`400 ${z}px ${PT}`;z*=Math.min(1,1160/x.measureText(mot).width);x.font=`400 ${z}px ${PT}`;x.fillStyle='#2a0c18';x.fillText(mot,0,-240*k);x.font='700 52px Nunito,sans-serif';x.fillStyle='#8e1224';x.fillText(sous,0,-378*k);x.restore()}
    x.fillStyle='#8e1224';x.fillRect(120,h/2-3,w-240,6);x.fillStyle='#f7ecd5';x.beginPath();x.arc(w/2,h/2,104,0,TAU);x.fill();x.strokeStyle='#c0913e';x.lineWidth=7;x.stroke();x.fillStyle='#000';x.textAlign='center';x.textBaseline='middle';x.font=`128px ${EMO}`;x.fillText(emo,w/2,h/2+8)});carteM.map?.dispose();carteM.map=tex(cv);carteM.needsUpdate=true}

/* ---------- lumières ---------- */
const amb=new THREE.AmbientLight(lin('#ffe6d2'),.7);sc.add(amb);
const cle=new THREE.SpotLight(lin('#ffe8c8'),2900,60,.4,.7,2);cle.position.set(13,16,-14);cle.castShadow=true;cle.shadow.mapSize.set(2048,2048);cle.shadow.bias=-.0004;cle.shadow.normalBias=.012;cle.shadow.radius=5;cle.shadow.camera.near=8;cle.shadow.camera.far=44;sc.add(cle,cle.target);
const poursuite=new THREE.SpotLight(lin('#fff0d0'),0,50,.066,.45,2);poursuite.position.set(-9,17,13);sc.add(poursuite,poursuite.target);
const douche=new THREE.SpotLight(lin('#ffe9c4'),0,50,.1,.5,2);douche.position.set(9,17,13);sc.add(douche,douche.target);

/* ---------- places autour de la piste ---------- */
let W=0,H=0,fin=1,liste=[];const masques=new Map(),V3=()=>new THREE.Vector3();
/* n places réparties sur les deux côtés de l'ovale, dans le sens de l'horloge en partant du haut à droite */
/* le haut et le bas du centre restent libres (grand panneau, QR code, aiguille) tant que les masques ont assez de place sur les côtés */
function places(n){if(!n)return[];const arc=g=>{const a0=Math.acos(clamp(g/EA,0,1)),K=360,L=[0],P=[];let s=0,ax,ay;for(let i=0;i<=K;i++){const a=-a0+2*a0*i/K,x=Math.cos(a)*EA,y=Math.sin(a)*EB;if(i){s+=Math.hypot(x-ax,y-ay);L.push(s)}P.push([x,y]);ax=x;ay=y}return{L,P,s}};
  const nd=Math.ceil(n/2),ng=n-nd;let g=Math.max(1.75,Math.min(2.5,EA*.5)),A=arc(g);while(g>1.75&&A.s/Math.max(1,nd-1)<2.02){g-=.1;A=arc(g)}
  const pose=(k,q,s)=>{const m=q>1&&q<4?A.s*(q===2?.16:.05):0,v=q>1?m+(A.s-2*m)*k/(q-1):A.s/2;let i=0;while(i<A.L.length-1&&A.L[i]<v)i++;return[s*A.P[i][0],A.P[i][1]]},r=[];
  for(let k=0;k<nd;k++)r.push(pose(k,nd,1));for(let k=ng-1;k>=0;k--)r.push(pose(k,ng,-1));r.pas=Math.max(1.3,nd>1?A.s/(nd-1):4);return r}
function joueurs(L){const cle=L.join();if(cle===liste.join()&&masques.size===L.length)return;liste=[...L];const P=places(L.length),e=clamp((P.pas||4)/2.2,.66,1);
  for(const[c,m]of masques)if(!L.includes(c)&&!m.part){m.part=true;m.ech=0}
  L.forEach((c,i)=>{let m=masques.get(c);if(!m){m={g:masque(c),p:V3().set(P[i][0]*1.7,3,P[i][1]*1.7),b:V3(),e:.01,ech:e,y:0};masques.set(c,m);sc.add(m.g);m.g.position.copy(m.p)}m.part=false;m.b.set(P[i][0],0,P[i][1]);m.ech=e})}
function taille(w,h){W=w;H=h;R.setPixelRatio(fin);R.setSize(w,h,false);cam.aspect=w/h;cam.setViewOffset(w,h,0,-h*(CY-.5),w,h);larg=HM*w/h;EA=Math.max(3,larg/2-1.18);if(!VIG)dessineSol();const l=liste;liste=[];joueurs(l)}
function allege(){if(fin>.5){fin=Math.max(.5,fin-.17);R.setPixelRatio(fin);R.setSize(W,H,false);if(fin<.7&&cle.shadow.mapSize.x>1024){cle.shadow.mapSize.set(1024,1024);cle.shadow.map?.dispose();cle.shadow.map=null}}}
const px=(x,z)=>[W/2+x/HM*H,H*CY+z/HM*H];
/* place à l'écran d'un masque : centre, demi-hauteur, échelle */
const ou=c=>{const m=masques.get(c);if(!m)return null;const[x,y]=px(m.b.x,m.b.z);return{x,y,e:m.ech,u:H/HM}};

/* ---------- vote et révélation ---------- */
/* cinq cachets par rangée au plus, les rangées se chevauchent un peu */
const rangVote=(c,i,n)=>{const m=masques.get(c),r=Math.floor(i/5),q=Math.min(5,n-r*5);return V3().set(m.b.x+(i%5-(q-1)/2)*.36*m.ech,.62+i*.012,m.b.z+(.4-r*.33)*m.ech)};
function aVote(c,T){if(sceaux.has(c)||!masques.has(c))return;const s=sceau(c),m=masques.get(c);s.a=V3().set(m.b.x+.86*m.ech,.02,m.b.z+.12*m.ech);s.de.copy(s.a).setY(3.2);s.t0=T;s.d=.45}
function depose(c,cible,i,n,T){const s=sceau(c);if(!masques.has(cible))return;s.de.copy(s.p);s.a=rangVote(cible,i,n);s.t0=T;s.d=.8;s.sur=cible}
function effaceVotes(){for(const s of sceaux.values()){sc.remove(s.o);s.o.material.dispose()}sceaux.clear()}
let rev=null;/* {c, imp, t0} : le masque s'envole au centre, tournoie et montre son revers */
const DR={vol:1.1,tour:3.4};
function revele(c,imp,T){if(rev)finRevele();if(!masques.has(c))return;rev={c,imp,t0:T};medM.map=medaille(imp);medM.needsUpdate=true}
function finRevele(){if(!rev)return;const m=masques.get(rev.c);if(m){m.g.rotation.set(0,0,0);m.p.set(0,.6,0)}piv.visible=false;rev=null}
let cT=-1,cOn=false;
function carteOn(mot,emo,sous,T){faceCarte(mot,emo,sous);cOn=true;cT=T}
const carteOff=T=>{if(cOn){cOn=false;cT=T}};

/* ---------- une image ---------- */
const niv=new Float32Array(NG),c1=new THREE.Color(),c2=new THREE.Color(),eteint=lin('#241a26');let sombre=0,nT=0;
/* e : {vise (couleur du joueur désigné), errance (l'aiguille tourne), sombre 0..1, gemmes i => 0..1, teinte, douche 0..1, aiguille} */
function rend(T,dt,e){nT=T;
  for(let i=0;i<NG;i++){const v=e.gemmes?e.gemmes(i):0;niv[i]+=(v-niv[i])*Math.min(1,dt*(v>niv[i]?16:7));c2.copy(lin(e.teinte||'#ffd27a'));c1.copy(eteint).lerp(c2,niv[i]);gem.setColorAt(i,c1);c1.copy(c2).multiplyScalar(niv[i]*niv[i]*.8);lueur.setColorAt(i,c1)}gem.instanceColor.needsUpdate=lueur.instanceColor.needsUpdate=true;
  /* l'aiguille : un ressort amorti, elle dépasse un peu puis se cale */
  const cib=masques.get(e.vise);if(cib&&!cib.part){const a=Math.atan2(-cib.b.z,cib.b.x);let d=((a-angA)%TAU+TAU*1.5)%TAU-Math.PI;vA+=(d*34-vA*6.4)*dt}else if(e.errance)vA+=(e.errance-vA)*Math.min(1,dt*2);else vA*=Math.exp(-dt*2);angA+=vA*dt;aig.rotation.y=angA;
  aig.visible=e.aiguille!==false&&!rev;
  sombre+=((e.sombre||0)-sombre)*Math.min(1,dt*3);const lum=1-sombre*.8;cle.intensity=2900*lum;amb.intensity=.7*lum;solMat.envMapIntensity=.42*lum+.03;
  for(const[c,m]of masques){const vu=c===e.vise&&!rev,k=1-Math.exp(-dt*6);m.e+=((m.part?0:m.ech*(vu?1.14:1))-m.e)*k;if(m.part&&m.e<.03){sc.remove(m.g);m.g.traverse(o=>{o.geometry?.dispose()});masques.delete(c);continue}
    if(rev&&rev.c===c)continue;const y=vu?.22+.05*Math.sin(T*2.4):0;m.p.x+=(m.b.x-m.p.x)*k;m.p.z+=(m.b.z-m.p.z)*k;m.p.y+=(y-m.p.y)*(1-Math.exp(-dt*5));m.g.position.copy(m.p);m.g.scale.setScalar(m.e);m.g.rotation.z=vu?.05*Math.sin(T*1.7):m.g.rotation.z*(1-k);m.g.rotation.x=vu?.05*Math.sin(T*2.1+1):m.g.rotation.x*(1-k)}
  let foyer=cib&&!cib.part?cib.b:null;
  if(rev){const m=masques.get(rev.c),t=T-rev.t0;if(m){const u=doux(0,DR.vol,t),b=m.b,x=b.x*(1-u),z=b.z*(1-u),y=.2+Math.sin(u*Math.PI)*2.2+u*1.5,g=clamp((t-DR.vol)/DR.tour,0,1),ang=Math.PI*7*(1-Math.pow(1-g,2.2)),fin2=t>DR.vol?ang:0,ec=m.ech+(1.55-m.ech)*u;
      /* l'angle finit sur un demi-tour impair : le revers face au public */m.g.position.set(x,y,z);m.g.scale.setScalar(ec);m.g.rotation.set(0,0,fin2);piv.visible=t>DR.vol*.8;piv.position.set(x,y-.02,z);piv.rotation.set(0,0,fin2);piv.scale.setScalar(doux(DR.vol*.8,DR.vol+.5,t));m.g.visible=Math.cos(fin2)>-.02||g<.05;foyer=null}}
  for(const m of masques.values())if(!rev||m!==masques.get(rev.c))m.g.visible=true;
  poursuite.intensity+=((foyer?2300:0)-poursuite.intensity)*Math.min(1,dt*6);if(foyer)poursuite.target.position.lerp(foyer,1-Math.exp(-dt*7));
  douche.intensity+=((rev?2100:(e.douche||0)*1700)-douche.intensity)*Math.min(1,dt*4);
  for(const s of sceaux.values()){if(!s.a)continue;const u=clamp((T-s.t0)/s.d,0,1),v=doux(0,1,u);s.p.lerpVectors(s.de,s.a,v);if(s.sur!==null)s.p.y+=Math.sin(v*Math.PI)*1.6;if(rev&&s.sur===rev.c)s.p.y=.02;s.o.position.copy(s.p);const m=masques.get(s.sur??-1);s.o.scale.setScalar((m?m.ech:.9)*(1+.35*Math.sin(v*Math.PI)))}
  {const t=T-cT,u=cOn?doux(0,.9,t):1-doux(0,.4,t);carte.visible=cT>=0&&u>.01;if(carte.visible){carte.position.set(0,.75+Math.sin(u*Math.PI)*1.2,0);carte.rotation.set(0,0,(1-u)*Math.PI*1.5);carte.scale.setScalar(.25+.75*u)}}
  R.render(sc,cam)}
/* vignette d'un masque seul, sur fond transparent (page des téléphones) */
function portrait(c,z){const g=masque(c);sc.add(g);g.position.y=0;R.setPixelRatio(1);R.setSize(z,z,false);R.setClearColor(0,0);const k=new THREE.PerspectiveCamera(20,1,1,60);k.position.set(0,6.9,0);k.up.set(0,0,-1);k.lookAt(0,0,-.08);cle.intensity=1700;R.render(sc,k);const u=R.domElement.toDataURL('image/webp',.9);sc.remove(g);return u}
return{CY,HM,RC,places,taille,allege,joueurs,ou,rend,aVote,depose,effaceVotes,revele,finRevele,carteOn,carteOff,portrait,get revT(){return rev?nT-rev.t0:-1},DR:DR.vol+DR.tour-.5,rayon:(RC+.25)/HM,get carteVisible(){return cOn}};
})();
