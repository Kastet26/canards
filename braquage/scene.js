/* Le grand braquage : le décor en 3D, vu de dessus.
   Un puits creusé sous la banque : quatre portes blindées l'une sous l'autre, puis la salle de l'or.
   Autour de chaque porte, un boîtier par joueur (son verrou), relié à la porte par un câble qui s'allume quand il tient.
   Quand une porte s'ouvre, on voit l'étage du dessous, et la caméra y descend. Tout est modélisé et peint ici, sans image à télécharger. */
const SCENE=(()=>{
const $=i=>document.getElementById(i),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,PI=Math.PI,rnd=(a,b)=>a+Math.random()*(b-a),lisse=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
const TITRE='Titre,"Arial Narrow",Impact,sans-serif',TEXTE='Texte,"Arial Narrow",system-ui,sans-serif',MONO='Mono,ui-monospace,monospace';
const DZ=18,RP=3.2,RC=3.85,HC=16,NP=4,PX=150;
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene();sc.background=new THREE.Color(0x020304);sc.fog=new THREE.Fog(0x020304,26,74);
const cam=new THREE.PerspectiveCamera(35,1,1,140);cam.up.set(0,0,-1);
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
const toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv},tex=(cv,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t};
const Y=k=>-DZ*k;
let hv=5,hw=8.9;

/* ---------- lumière ---------- */
{const cv=toile(1024,512,(x,w,h)=>{x.fillStyle='#050607';x.fillRect(0,0,w,h);const g=x.createLinearGradient(0,0,0,h*.55);g.addColorStop(0,'#59616b');g.addColorStop(.3,'#2b3037');g.addColorStop(1,'#08090b');x.fillStyle=g;x.fillRect(0,0,w,h*.55);
    for(const[a,b,l,e,k]of[[40,14,190,40,'#d8ccb4'],[300,52,130,26,'#dcdcdc'],[520,10,230,36,'#b9c6dc'],[820,50,150,30,'#dcbc8c'],[180,120,90,14,'#ffffff'],[660,128,120,14,'#c8dcff'],[930,140,70,12,'#ffe9c8']]){x.fillStyle=k;x.fillRect(a,b,l,e)}});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
const ciel=new THREE.HemisphereLight(0xd3dcea,0x2b2723,.26);sc.add(ciel);
const lampe=new THREE.DirectionalLight(0xfff0dc,1.2);lampe.castShadow=true;lampe.shadow.mapSize.set(2048,2048);lampe.shadow.bias=-.0005;lampe.shadow.normalBias=.03;lampe.shadow.radius=5;Object.assign(lampe.shadow.camera,{left:-13,right:13,top:9,bottom:-9,near:1,far:25.5});lampe.shadow.camera.updateProjectionMatrix();sc.add(lampe,lampe.target);
const chaud=new THREE.PointLight(0xffc27a,.55,16,2);sc.add(chaud);
const gyro=[-1,1].map(s=>{const l=new THREE.PointLight(0xff2412,0,20,2);sc.add(l);return l});

/* ---------- matières ---------- */
const grain=(x,w,h,n,a,g=[0,255])=>{for(let i=0;i<n;i++){const v=rnd(...g)|0;x.fillStyle=`rgba(${v},${v},${v},${a*Math.random()})`;const r=Math.random()*2.6+.5;x.fillRect(Math.random()*w,Math.random()*h,r,r)}};
const taches=(x,w,h,n,c,r0,r1)=>{for(let i=0;i<n;i++){const r=rnd(r0,r1),X=Math.random()*w,Y=Math.random()*h,g=x.createRadialGradient(X,Y,0,X,Y,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(X-r,Y-r,2*r,2*r)}};
const rayures=(x,w,h,n,c,l=90)=>{x.strokeStyle=c;for(let i=0;i<n;i++){const a=Math.random()*TAU,X=Math.random()*w,Y=Math.random()*h,L=Math.random()*l;x.lineWidth=Math.random()*1.3+.3;x.globalAlpha=Math.random();x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.cos(a)*L,Y+Math.sin(a)*L);x.stroke()}x.globalAlpha=1};
const rep=(t,a,b=a)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(a,b);return t};
/* acier brossé droit, et acier « tourné » (stries qui font le tour : une fois enroulé sur un disque, il brille en rayons) */
const brosseT=rep(tex(toile(1024,1024,(x,w,h)=>{x.fillStyle='#a4a9ac';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=Math.random()*255|0,y=Math.random()*h,l=60+Math.random()*500,a=Math.random()*w;x.fillStyle=`rgba(${v},${v},${v},.07)`;x.fillRect(a,y,l,1);x.fillRect(a-w,y,l,1)}taches(x,w,h,24,'rgba(30,32,34,.10)',60,220);rayures(x,w,h,70,'rgba(30,30,30,.3)',70)})),.2);
const tourneT=(()=>{const t=tex(toile(2048,256,(x,w,h)=>{x.fillStyle='#9ea3a7';x.fillRect(0,0,w,h);let v=0;for(let i=0;i<w;i++){v=v*.9+(Math.random()-.5)*.5;const a=clamp(.5+v+.22*Math.sin(i/w*TAU*5)+.12*Math.sin(i/w*TAU*13+1),0,1);x.fillStyle=`rgba(${a>.5?255:0},${a>.5?255:0},${a>.5?255:0},${Math.abs(a-.5)*.62})`;x.fillRect(i,0,1,h)}
    for(let j=0;j<h;j+=2){x.fillStyle=`rgba(0,0,0,${Math.random()*.1})`;x.fillRect(0,j,w,1)}rayures(x,w,h,40,'rgba(20,20,20,.3)',40)}));t.wrapS=THREE.RepeatWrapping;return t})();
const coffrageT=rep(tex(toile(512,256,(x,w,h)=>{x.fillStyle='#3b4046';x.fillRect(0,0,w,h);grain(x,w,h,5000,.12);for(let i=0;i<4;i++){const X=i*w/4;x.fillStyle='rgba(0,0,0,.55)';x.fillRect(X,0,4,h);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(X+4,0,2,h);for(let j=0;j<5;j++){x.fillStyle='#8d949a';x.beginPath();x.arc(X+18,20+j*54,5,0,TAU);x.fill();x.beginPath();x.arc(X+w/4-14,20+j*54,5,0,TAU);x.fill()}}x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,h-26,w,26)})),4,1);
const M={acier:new THREE.MeshStandardMaterial({map:brosseT,roughness:.4,metalness:.9,envMapIntensity:1}),
  cadre:new THREE.MeshStandardMaterial({map:tourneT,color:lin(0x7d848b),roughness:.38,metalness:.92,envMapIntensity:1.05}),
  coque:new THREE.MeshStandardMaterial({map:brosseT,color:lin(0x4a5057),roughness:.46,metalness:.75,envMapIntensity:.9}),
  sombre:new THREE.MeshStandardMaterial({color:lin(0x1d2023),roughness:.5,metalness:.6}),
  chrome:new THREE.MeshStandardMaterial({color:lin(0xe8eaec),metalness:1,roughness:.14}),
  laiton:new THREE.MeshStandardMaterial({color:lin(0xd2a84e),metalness:1,roughness:.27,envMapIntensity:1.15}),
  or:new THREE.MeshStandardMaterial({color:lin(0xf6b53a),metalness:1,roughness:.28,envMapIntensity:1.5}),
  gomme:new THREE.MeshStandardMaterial({color:lin(0x0e0f11),roughness:.62,metalness:.1}),
  puits:new THREE.MeshStandardMaterial({map:coffrageT,roughness:.6,metalness:.5,side:THREE.BackSide,envMapIntensity:.4}),
  neon:new THREE.MeshBasicMaterial({color:new THREE.Color(1.7,1.35,.9),toneMapped:false,fog:false})};
function arrondi(C,w,h,r){const s=new C(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,PI*1.5);return s}
/* une plaque découpée dans une forme, posée à plat ; le dessin de la forme (x vers la droite, y vers le haut de l'image) sert aussi de repère à la peinture */
const plaque=(s,e,bv=.04,cs=40)=>new THREE.ExtrudeGeometry(s,{depth:e,bevelEnabled:bv>0,bevelSize:bv,bevelThickness:bv,bevelSegments:3,curveSegments:cs}).rotateX(-PI/2);
const boite=(w,h,r,e,bv=.05)=>plaque(arrondi(THREE.Shape,w,h,r),e,bv,8);
const pose=(g,geo,mat,x=0,y=0,z=0,o=true)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=o;m.receiveShadow=true;g.add(m);return m};
const plan=(g,w,h,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h).rotateX(-PI/2),mat);m.position.set(x,y,z);g.add(m);return m};
const rondT=tex(toile(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(.6,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}),false);
const halo=(g,col,t,x,y,z,o=.6)=>{const m=plan(g,t,t,new THREE.MeshBasicMaterial({map:rondT,color:lin(col),blending:THREE.AdditiveBlending,transparent:true,opacity:o,depthWrite:false,toneMapped:false,fog:false}),x,y,z);m.renderOrder=3;return m};
const ecrit=(x,s,X,Y,z,col,max,f=TITRE,al='center')=>{x.font=(f===TEXTE?'600 ':'400 ')+z+'px '+f;x.textAlign=al;x.textBaseline='middle';x.fillStyle=col;if(max){const w=x.measureText(s).width;if(w>max){x.save();x.translate(X,Y);x.scale(max/w,1);x.fillText(s,0,0);x.restore();return}}x.fillText(s,X,Y)};
function lignes(s,max=46){const L=[];let l='';for(const m of String(s).split(' ')){if(l&&(l+' '+m).length>max){L.push(l);l=m}else l=l?l+' '+m:m}if(l)L.push(l);return L}
const tete6=new THREE.CylinderGeometry(.1,.1,.07,6),rond=new THREE.CylinderGeometry(.14,.15,.03,20);

/* ---------- les étages ---------- */
const TEINTES=['#5d5e5c','#4b545c','#43474c','#393e45'];
function dalleT(k){const S=2048,u=S/24;const t=tex(toile(S,S,(x,w,h)=>{x.fillStyle=TEINTES[k];x.fillRect(0,0,w,h);taches(x,w,h,80,'rgba(14,14,14,.2)',80,320);taches(x,w,h,60,'rgba(170,170,160,.09)',60,260);grain(x,w,h,70000,.13);
    x.strokeStyle='rgba(8,8,8,.6)';x.lineWidth=3.5;for(let i=0;i<=24;i+=4){x.beginPath();x.moveTo(i*u,0);x.lineTo(i*u,h);x.moveTo(0,i*u);x.lineTo(w,i*u);x.stroke()}
    x.strokeStyle='rgba(255,255,255,.07)';x.lineWidth=1.5;for(let i=0;i<=24;i+=4){x.beginPath();x.moveTo(i*u+3,0);x.lineTo(i*u+3,h);x.moveTo(0,i*u+3);x.lineTo(w,i*u+3);x.stroke()}
    x.save();x.translate(w/2,h/2);const r0=(RC+.1)*u,r1=(RC+.66)*u,n=60;
    for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,s=.075;x.fillStyle=i%2?['#e2a914','#d8d8d2','#e2a914','#c7392c'][k]:'#151617';x.beginPath();x.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);x.lineTo(Math.cos(b)*r0,Math.sin(b)*r0);x.lineTo(Math.cos(b+s)*r1,Math.sin(b+s)*r1);x.lineTo(Math.cos(a+s)*r1,Math.sin(a+s)*r1);x.fill()}
    /* peinture usée, traînées d'huile, occlusion autour de la porte */
    for(let i=0;i<260;i++){const a=Math.random()*TAU,r=rnd(r0,r1);x.fillStyle=TEINTES[k];x.globalAlpha=rnd(.3,.9);x.beginPath();x.ellipse(Math.cos(a)*r,Math.sin(a)*r,rnd(2,14),rnd(1,6),a+rnd(-.5,.5),0,TAU);x.fill()}x.globalAlpha=1;
    let g=x.createRadialGradient(0,0,RC*u,0,0,(RC+2.4)*u);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,(RC+2.4)*u,0,TAU);x.fill();
    g=x.createRadialGradient(0,0,7*u,0,0,13.5*u);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.62)');x.fillStyle=g;x.fillRect(-w/2,-h/2,w,h);x.restore();
    rayures(x,w,h,160,'rgba(210,210,200,.22)',110);rayures(x,w,h,120,'rgba(10,10,10,.5)',140)}));t.repeat.set(1/24,1/24);t.offset.set(.5,.5);return t}
/* peinture d'une porte : un carré de 2 RP de côté, dans le sens de l'image */
const PP=1024/(2*RP);
function porteT(f,S=1024){const t=tex(toile(S,S,(x,w,h)=>{x.save();x.translate(w/2,h/2);x.scale(S/1024,S/1024);f(x);x.restore()}));t.repeat.set(1/(2*RP),1/(2*RP));t.offset.set(.5,.5);return t}
const chevrons=(x,X,Y,w,h,p,c1,c2)=>{x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();x.fillStyle=c1;x.fillRect(X,Y,w,h);x.fillStyle=c2;for(let a=X-h-p;a<X+w+h;a+=p*2){x.beginPath();x.moveTo(a,Y+h);x.lineTo(a+p,Y+h);x.lineTo(a+p+h,Y);x.lineTo(a+h,Y);x.fill()}x.restore()};
const usure=(x,n,c)=>{for(let i=0;i<n;i++){const X=rnd(-512,512),Y=rnd(-512,512),r=rnd(2,9);x.fillStyle=c;x.beginPath();for(let k=0;k<8;k++){const a=k/8*TAU,q=r*rnd(.4,1.2);x.lineTo(X+Math.cos(a)*q,Y+Math.sin(a)*q)}x.fill()}};
const rivets=(x,L)=>{for(const[X,Y]of L){x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.arc(X+2,Y+3,9,0,TAU);x.fill();const g=x.createRadialGradient(X-3,Y-3,1,X,Y,9);g.addColorStop(0,'#f2f4f5');g.addColorStop(1,'#6c7378');x.fillStyle=g;x.beginPath();x.arc(X,Y,8,0,TAU);x.fill()}};
function leds(g){const n=72,im=new THREE.InstancedMesh(new THREE.BoxGeometry(.2,.05,.085),new THREE.MeshBasicMaterial({toneMapped:false,fog:false}),n),o=new THREE.Object3D();for(let i=0;i<n;i++){const a=i/n*TAU-PI/2;o.position.set(Math.cos(a)*(RP+.36),.2,Math.sin(a)*(RP+.36));o.rotation.y=-a+PI/2;o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,new THREE.Color(.05,.04,.02))}g.add(im);im.n=n;return im}
const PORTE=[
  /* 0 : la trappe de service, deux volets jaunes qui glissent */
  g=>{const t=porteT(x=>{x.fillStyle='#d09a12';x.fillRect(-512,-512,1024,1024);for(let i=0;i<60;i++){const X=rnd(-512,512),Y=rnd(-512,512),r=rnd(40,160),q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,i%2?'rgba(255,214,90,.16)':'rgba(110,70,0,.16)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(X-r,Y-r,2*r,2*r)}
      chevrons(x,-74,-512,148,1024,46,'#e9b21e','#15161a');ecrit(x,'ACCÈS',-268,-150,150,'#17181b',330);ecrit(x,'TECHNIQUE',268,-150,150,'#17181b',350);ecrit(x,'NIVEAU',-268,120,118,'#17181b',300);ecrit(x,'− 1',268,120,150,'#17181b',300);
      ecrit(x,'DÉFENSE D’ENTRER',-268,250,44,'#17181b',300,TEXTE);ecrit(x,'BANQUE CENTRALE',268,250,44,'#17181b',300,TEXTE);
      for(const s of[-1,1]){x.fillStyle='#0d0e10';x.beginPath();x.roundRect(s*268-90,-372,180,54,27);x.fill();x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.roundRect(s*268-84,-336,168,8,4);x.fill()}
      usure(x,170,'#8f9498');usure(x,60,'#5b4a12');x.translate(-512,-512);rayures(x,1024,1024,130,'rgba(60,40,0,.5)',120);rayures(x,1024,1024,90,'rgba(240,240,240,.4)',70)}),mat=new THREE.MeshStandardMaterial({map:t,color:lin(0xd8d8d8),roughness:.62,metalness:.12,envMapIntensity:.3});
    const noir=new THREE.MeshStandardMaterial({color:lin(0x17181b),roughness:.5,metalness:.5}),jaune=new THREE.MeshStandardMaterial({color:lin(0xb88a12),roughness:.6,metalness:.15,envMapIntensity:.3});
    const V=[-1,1].map(s=>{const f=new THREE.Shape();f.absarc(0,0,RP-.03,s>0?-PI/2:PI/2,s>0?PI/2:PI*1.5);f.lineTo(s*.012,s>0?-RP:RP);const v=pose(g,plaque(f,.2),mat,0,-.34,0);
      for(const z of[-1.72,1.9]){const l=2*Math.sqrt(RP*RP-z*z)/2-.55;pose(v,boite(l,.16,.05,.07,.03),jaune,s*(.5+l/2),.24,z)}
      pose(v,boite(1.15,.36,.16,.05,.03),noir,s*1.68,.24,-2.16);pose(v,new THREE.TorusGeometry(.2,.045,10,24,PI).rotateX(-PI/2).rotateY(PI/2),M.chrome,s*1.68,.3,-2.16);
      for(let i=0;i<7;i++){const a=(i-3)/3*1.25+(s>0?0:PI);pose(v,tete6,M.acier,Math.cos(a)*(RP-.3),.26,Math.sin(a)*(RP-.3)).rotation.y=i}
      for(const z of[-2.4,-.8,.8,2.4])pose(v,rond,M.sombre,s*.34,.245,z);return v});
    return o=>{const e=lisse(o);V[0].position.x=-e*3.5;V[1].position.x=e*3.5}},
  /* 1 : le sas blindé, quatre quarts qui filent vers les coins */
  g=>{const t=porteT(x=>{x.fillStyle='#55626e';x.fillRect(-512,-512,1024,1024);for(let i=0;i<3200;i++){const v=Math.random()*255|0;x.fillStyle=`rgba(${v},${v},${v},.05)`;x.fillRect(rnd(-512,512),rnd(-512,512),rnd(40,300),1)}
      chevrons(x,-512,-46,1024,92,40,'#9aa0a4','#9c2b20');x.save();x.rotate(PI/2);chevrons(x,-512,-46,1024,92,40,'#9aa0a4','#9c2b20');x.restore();
      for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){ecrit(x,'SAS',a*250,b*285-20,120,'#d5dade',300);ecrit(x,'02',a*250,b*285+90,150,'#d5dade',300);x.strokeStyle='rgba(10,12,14,.6)';x.lineWidth=5;x.strokeRect(a*250-150,b*285-110,300,300)}
      rivets(x,[...Array(40)].map((_,i)=>{const a=i/40*TAU+.08;return[Math.cos(a)*468,Math.sin(a)*468]}));usure(x,50,'#8b9399');x.translate(-512,-512);rayures(x,1024,1024,120,'rgba(15,18,20,.5)',130);rayures(x,1024,1024,60,'rgba(240,240,240,.3)',60)}),mat=new THREE.MeshStandardMaterial({map:t,roughness:.42,metalness:.72,envMapIntensity:.8});
    const V=[0,1,2,3].map(i=>{const a=i*PI/2,f=new THREE.Shape();f.moveTo(0,0);f.lineTo(Math.cos(a)*(RP-.03),Math.sin(a)*(RP-.03));f.absarc(0,0,RP-.03,a,a+PI/2);f.lineTo(0,0);const m=pose(g,plaque(f,.22),mat,0,-.36,0);m.dx=Math.cos(a+PI/4);m.dz=-Math.sin(a+PI/4);return m});
    return o=>{const e=lisse(o)*4.7;for(const m of V){m.position.x=m.dx*e;m.position.z=m.dz*e}}},
  /* 2 : le diaphragme, huit lames qui tournent comme l'iris d'un appareil photo */
  g=>{const t=tex(toile(512,512,(x,w,h)=>{x.fillStyle='#2c3238';x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=Math.random()*255|0;x.fillStyle=`rgba(${v},${v},${v},.06)`;x.fillRect(rnd(0,w),rnd(0,h),rnd(30,220),1)}x.strokeStyle='#c9a04a';x.lineWidth=9;x.beginPath();x.arc(w/2,h/2,w/2-9,0,TAU);x.stroke();x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=3;x.beginPath();x.arc(w/2,h/2,w/2-20,0,TAU);x.stroke()}));
    const rl=RP*.95;t.repeat.set(1/(2*rl),1/(2*rl));t.offset.set(.5,.5);const mat=new THREE.MeshStandardMaterial({map:t,roughness:.36,metalness:.9,envMapIntensity:1.1}),tour=new THREE.Group();tour.position.y=-.3;g.add(tour);
    const f=new THREE.Shape();f.absarc(0,0,rl,0,TAU);const geo=plaque(f,.035,.012,56);
    const V=[...Array(8)].map((_,i)=>{const a=i/8*TAU,p=new THREE.Group(),m=pose(p,geo,mat);p.rotation.y=-a;m.rotation.x=.06;m.rotation.y=i*.8;tour.add(p);return m});
    const moy=new THREE.Group();moy.position.y=-.62;g.add(moy);pose(moy,new THREE.CylinderGeometry(.5,.56,.1,40),M.laiton);pose(moy,new THREE.SphereGeometry(.3,28,10,0,TAU,0,PI/2),M.chrome,0,.05,0).scale.y=.5;
    return o=>{const e=lisse(o);tour.rotation.y=e*1.1;for(const m of V)m.position.x=RP*(1.04+e*1.04);moy.scale.setScalar(Math.max(.001,1-o*6));moy.visible=o<.16}},
  /* 3 : la porte du coffre, ronde, avec son volant et ses huit pênes ; elle bascule sur sa charnière */
  g=>{const piv=new THREE.Group();piv.position.set(-RP-.12,-.34,0);g.add(piv);const d=new THREE.Group();d.position.x=RP+.12;piv.add(d);
    const mat=new THREE.MeshStandardMaterial({map:tourneT,color:lin(0xb4bac0),roughness:.36,metalness:.95,envMapIntensity:.78});
    const P=[[0,-.3],[RP-.04,-.3],[RP-.07,.06],[2.96,.14],[2.24,.14],[2.14,.22],[1.1,.22],[1.02,.3],[0,.3]].map(p=>new THREE.Vector2(p[0],p[1]));pose(d,new THREE.LatheGeometry(P,96),mat);
    /* gravure en couronne */
    const cv=toile(1024,1024,x=>{x.translate(512,512);const s='BANQUE CENTRALE  ✦  CHAMBRE FORTE N° 1  ✦  ',n=s.length,r=418;x.font='400 62px '+TITRE;x.textAlign='center';x.textBaseline='middle';for(let i=0;i<n;i++){const a=i/n*TAU-PI/2;x.save();x.rotate(a+PI/2);x.fillStyle='rgba(0,0,0,.55)';x.fillText(s[i],2,-r+3);x.fillStyle='#d9b45c';x.fillText(s[i],0,-r);x.restore()}
      for(const q of[.7,.345]){x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=4;x.beginPath();x.arc(0,0,q*512,0,TAU);x.stroke()}}),tg=tex(cv);
    const dec=plan(d,RP*2,RP*2,new THREE.MeshStandardMaterial({map:tg,transparent:true,depthWrite:false,roughness:.3,metalness:.9,polygonOffset:true,polygonOffsetFactor:-2}),0,.145,0);dec.receiveShadow=true;
    const vol=new THREE.Group();vol.position.y=.3;d.add(vol);pose(vol,new THREE.CylinderGeometry(.36,.44,.34,40),M.laiton,0,.17,0);pose(vol,new THREE.SphereGeometry(.3,32,12,0,TAU,0,PI/2),M.laiton,0,.34,0);pose(vol,new THREE.TorusGeometry(.98,.085,14,64).rotateX(PI/2),M.laiton,0,.4,0);
    for(let i=0;i<5;i++){const a=i/5*TAU,s=pose(vol,new THREE.CylinderGeometry(.055,.07,.98,12).rotateZ(PI/2),M.laiton,Math.cos(a)*.5,.4,Math.sin(a)*.5);s.rotation.y=-a;pose(vol,new THREE.SphereGeometry(.13,18,12),M.chrome,Math.cos(a)*1.12,.42,Math.sin(a)*1.12)}
    const pen=[...Array(8)].map((_,i)=>{const a=(i+.5)/8*TAU,p=new THREE.Group();p.rotation.y=-a;d.add(p);pose(p,new THREE.BoxGeometry(.5,.16,.5),M.sombre,2.56,.2,0);return pose(p,new THREE.CylinderGeometry(.13,.13,.9,20).rotateZ(PI/2),M.chrome,2.95,.2,0)});
    /* cadran à combinaison et charnière */
    pose(d,new THREE.CylinderGeometry(.34,.36,.1,40),M.laiton,1.62,.27,1.3);pose(d,new THREE.CylinderGeometry(.16,.2,.16,24),M.chrome,1.62,.36,1.3);
    for(const z of[-.9,.9]){pose(g,new THREE.BoxGeometry(.66,.2,.62),M.sombre,-RP-.36,.2,z);pose(g,new THREE.CylinderGeometry(.15,.15,.7,20).rotateX(PI/2),M.chrome,-RP-.1,.22,z)}
    return o=>{const a=lisse(o/.3),b=lisse((o-.08)/.5),c=lisse((o-.42)/.58);for(const p of pen)p.position.x=2.95-a*.72;vol.rotation.y=-b*TAU*1.6;piv.rotation.z=-c*1.52}}];
const etages=[];
function etage(k){const g=new THREE.Group();g.position.y=Y(k);sc.add(g);const E={g,k,o:0};
  if(k<NP){const f=arrondi(THREE.Shape,24,24,.01);const t=new THREE.Path();t.absarc(0,0,RP+.03,0,TAU,true);f.holes.push(t);
    const d=new THREE.Mesh(new THREE.ShapeGeometry(f,72).rotateX(-PI/2),new THREE.MeshStandardMaterial({map:dalleT(k),roughness:.88,metalness:.04,envMapIntensity:.3}));d.receiveShadow=true;g.add(d);
    const P=[[RC,0],[RC,.09],[RC-.1,.17],[RP+.52,.17],[RP+.48,.14],[RP+.24,.14],[RP+.2,.17],[RP+.1,.17],[RP+.03,.1],[RP+.03,-.62]].map(p=>new THREE.Vector2(p[0],p[1]));pose(g,new THREE.LatheGeometry(P,96),M.cadre);
    const b=new THREE.InstancedMesh(tete6,M.chrome,20),o=new THREE.Object3D();for(let i=0;i<20;i++){const a=(i+.5)/20*TAU;o.position.set(Math.cos(a)*(RC-.21),.2,Math.sin(a)*(RC-.21));o.rotation.y=i;o.updateMatrix();b.setMatrixAt(i,o.matrix)}b.castShadow=true;g.add(b);
    E.leds=leds(g);
    /* le col du puits sous la porte, avec ses rampes de lumière */
    const c=new THREE.Mesh(new THREE.CylinderGeometry(RP+.04,RP+.04,2.1,72,1,true),M.puits);c.position.y=-1.6;g.add(c);pose(g,new THREE.TorusGeometry(RP+.02,.07,8,72).rotateX(PI/2),M.sombre,0,-2.62,0,false);
    for(let i=0;i<6;i++){const a=(i+.5)/6*TAU,n=pose(g,new THREE.BoxGeometry(.16,1.2,.06),M.neon,Math.cos(a)*(RP-.02),-1.55,Math.sin(a)*(RP-.02),false);n.rotation.y=-a+PI/2;n.receiveShadow=false}
    E.anime=PORTE[k](g);E.anime(0)}
  else tresor(E);
  etages[k]=E;return E}

/* ---------- la salle de l'or ---------- */
const T={};
function tresor(E){const g=E.g;
  const sol=tex(toile(2048,2048,(x,w,h)=>{const u=w/24;x.fillStyle='#10201b';x.fillRect(0,0,w,h);taches(x,w,h,90,'rgba(40,90,70,.22)',80,300);taches(x,w,h,60,'rgba(0,0,0,.3)',60,260);
      x.lineCap='round';for(let i=0;i<120;i++){let X=Math.random()*w,Y=Math.random()*h,a=Math.random()*TAU;x.strokeStyle=`rgba(${190+Math.random()*60|0},${220+Math.random()*30|0},${200+Math.random()*40|0},${rnd(.05,.3)})`;x.lineWidth=rnd(.6,3);x.beginPath();x.moveTo(X,Y);for(let k=0;k<rnd(8,40);k++){a+=rnd(-.6,.6);X+=Math.cos(a)*rnd(8,30);Y+=Math.sin(a)*rnd(8,30);x.lineTo(X,Y)}x.stroke()}
      x.translate(w/2,h/2);for(const[r,l]of[[5.05,14],[5.3,4],[8.4,6]]){x.strokeStyle='#c7a04c';x.lineWidth=l;x.beginPath();x.arc(0,0,r*u,0,TAU);x.stroke()}
      for(let i=0;i<32;i++){const a=i/32*TAU;x.strokeStyle='rgba(199,160,76,.8)';x.lineWidth=i%4?3:7;x.beginPath();x.moveTo(Math.cos(a)*5.3*u,Math.sin(a)*5.3*u);x.lineTo(Math.cos(a)*(i%4?5.8:6.4)*u,Math.sin(a)*(i%4?5.8:6.4)*u);x.stroke()}
      const q=x.createRadialGradient(0,0,6*u,0,0,13.5*u);q.addColorStop(0,'rgba(0,0,0,0)');q.addColorStop(1,'rgba(0,0,0,.7)');x.fillStyle=q;x.fillRect(-w/2,-h/2,w,h)}));
  const d=plan(g,24,24,new THREE.MeshStandardMaterial({map:sol,roughness:.34,metalness:.2,envMapIntensity:.5}),0,0,0);d.receiveShadow=true;
  /* les palettes */
  const bois=new THREE.MeshStandardMaterial({color:lin(0x6a4a2c),roughness:.85});
  const palette=(x,z,w,h)=>{pose(g,new THREE.BoxGeometry(w,.14,h),bois,x,.07,z)};
  /* lingots : un tronc de pyramide */
  const lg=new THREE.BoxGeometry(.86,.2,.4),p=lg.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*.82);p.setZ(i,p.getZ(i)*.6)}lg.computeVertexNormals();T.lingot=lg;
  const orT=tex(toile(256,128,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);const q=x.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(1,'rgba(120,70,0,.28)');x.fillStyle=q;x.fillRect(0,0,w,h);ecrit(x,'999,9',w/2,h*.4,42,'rgba(110,60,0,.42)');ecrit(x,'BANQUE CENTRALE · 1 KG',w/2,h*.74,16,'rgba(110,60,0,.4)',w*.8,TEXTE);for(let i=0;i<400;i++){x.fillStyle=`rgba(90,50,0,${Math.random()*.1})`;x.fillRect(Math.random()*w,Math.random()*h,rnd(8,40),1)}}));
  const orC=new THREE.MeshStandardMaterial({color:lin(0xe9a520),metalness:.9,roughness:.34,envMapIntensity:1.2,emissive:lin(0x7a4a00),emissiveIntensity:.5});
  const orM=[orC,orC,new THREE.MeshStandardMaterial({map:orT,color:lin(0xf0ad28),metalness:1,roughness:.36,envMapIntensity:1.15,emissive:lin(0x5a3600),emissiveIntensity:.35}),orC,orC,orC];T.orM=orM;
  const L=[];palette(0,0,4.3,3.2);for(let e=0;e<5;e++){const nx=[4,4,3,3,2][e],nz=[6,5,4,3,2][e];for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)L.push([(i-(nx-1)/2)*.95+(e%2?.06:0),.14+.1+e*.205,(j-(nz-1)/2)*.47,rnd(-.035,.035)])}
  T.or=new THREE.InstancedMesh(lg,orM,L.length);const o=new THREE.Object3D();L.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3],0);o.updateMatrix();T.or.setMatrixAt(i,o.matrix);const e=Math.round((q[1]-.24)/.205);T.or.setColorAt(i,new THREE.Color().setScalar(.62+.095*e))});T.or.castShadow=T.or.receiveShadow=true;g.add(T.or);T.nOr=L.length;
  /* liasses : billets sous bande de papier */
  const billet=c=>tex(toile(256,128,(x,w,h)=>{x.fillStyle=c[0];x.fillRect(0,0,w,h);x.strokeStyle=c[1];x.lineWidth=5;x.strokeRect(9,9,w-18,h-18);x.beginPath();x.arc(w*.3,h/2,34,0,TAU);x.stroke();ecrit(x,c[2],w*.3,h/2+4,44,c[1]);x.fillStyle='#f3efe2';x.fillRect(w*.58,0,44,h);x.fillStyle=c[1];x.fillRect(w*.58+18,0,8,h)}));
  const cotes=new THREE.MeshStandardMaterial({color:lin(0xe9e6da),roughness:.9}),K=[['#7a5a9c','#2f1a47','500'],['#c2a040','#5a3d08','200'],['#5c9868','#173f22','100']].map(c=>{const t=new THREE.MeshStandardMaterial({map:billet(c),roughness:.75});return[cotes,cotes,t,cotes,cotes,cotes]});
  T.liasse=new THREE.BoxGeometry(.62,.2,.3);T.liasseM=K[0];T.liasses=[];
  [[-3.2,-2.4],[3.2,-2.4],[-3.2,2.4],[3.2,2.4]].forEach(([X,Z],n)=>{palette(X,Z,2.1,1.5);for(let i=0;i<3;i++)for(let j=0;j<4;j++){const ht=1+(Math.random()*3|0);for(let e=0;e<ht;e++){const m=pose(g,T.liasse,K[(n+i+e)%3],X+(i-1)*.68,.14+.1+e*.2,Z+(j-1.5)*.34);m.rotation.y=rnd(-.05,.05);T.liasses.push(m)}}});
  /* diamants sur velours */
  T.gemme=new THREE.OctahedronGeometry(.13,0);T.gemmeM=new THREE.MeshPhysicalMaterial({color:lin(0xdff6ff),roughness:.02,metalness:.2,reflectivity:1,envMapIntensity:3.2,flatShading:true,emissive:lin(0x2a5a78),emissiveIntensity:.6});
  const velours=new THREE.MeshStandardMaterial({color:lin(0x3a0a1c),roughness:1});T.gemmes=[];T.eclats=[];
  for(const X of[-1,1]){pose(g,boite(1.5,1.1,.1,.12),M.sombre,0,0,X*2.55);pose(g,new THREE.BoxGeometry(1.3,.02,.9),velours,0,.19,X*2.55,false);for(let i=0;i<12;i++){const m=pose(g,T.gemme,T.gemmeM,(i%4-1.5)*.3,.3,X*2.55+((i/4|0)-1)*.27);m.rotation.set(rnd(0,3),rnd(0,3),0);m.scale.setScalar(rnd(.7,1.15));T.gemmes.push(m);if(i%2)T.eclats.push(halo(g,0xcfeeff,.45,m.position.x,.5,m.position.z,0))}}
  /* pièces répandues */
  const pc=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.12,.03,20),new THREE.MeshStandardMaterial({color:lin(0xffcf5a),metalness:.6,roughness:.35,emissive:lin(0xb07a10),emissiveIntensity:.8}),70);for(let i=0;i<70;i++){const a=Math.random()*TAU,r=rnd(1.9,4.9);o.position.set(Math.cos(a)*r*1.25,.02+Math.random()*.02,Math.sin(a)*r*.62);o.rotation.set(rnd(-.1,.1),rnd(0,3),rnd(-.1,.1));o.updateMatrix();pc.setMatrixAt(i,o.matrix)}pc.receiveShadow=false;g.add(pc);
  for(let i=0;i<12;i++){const a=Math.random()*TAU,r=rnd(.4,2.2);T.eclats.push(halo(g,0xfff0b0,.55,Math.cos(a)*r,1.1,Math.sin(a)*r*.7,0))}
  T.lueur=halo(g,0xffb040,11,0,.5,0,.07);
  /* le butin qui vole vers les sacs */
  T.vol=[...Array(36)].map(()=>{const m=new THREE.Mesh(lg,orC);m.visible=false;g.add(m);return m});T.pris=0;T.nl=T.liasses.length;T.ng=T.gemmes.length}
/* un objet part de la pile vers le sac d'un joueur ; type 0 liasse, 1 lingot, 2 diamant */
function vole(id,type,T0){const b=boit.find(q=>q.id===id);if(!b||!T.vol)return;const m=T.vol.find(q=>!q.visible)||T.vol[0];m.visible=true;m.geometry=[T.liasse,T.lingot,T.gemme][type];m.material=[T.liasseM,T.orM,T.gemmeM][type];m.t0=T0;m.de=type===2?[rnd(-.5,.5),.4,(Math.random()<.5?-1:1)*2.55]:type?[rnd(-1.5,1.5),1,rnd(-1,1)]:[(Math.random()<.5?-1:1)*3.2+rnd(-.6,.6),.6,(Math.random()<.5?-1:1)*2.4];m.a=[b.x+rnd(-.3,.3)*b.w,.4,b.z+rnd(-.2,.2)*b.h];m.s=type===2?1.6:type?.8:.95;m.r=rnd(-3,3);
  T.pris++;if(type===1&&T.or.count>6)T.or.count--;else if(type===0&&T.nl>8&&T.pris%2===0)T.liasses[--T.nl].visible=false;else if(type===2&&T.ng>3&&T.pris%3===0)T.gemmes[--T.ng].visible=false}

/* ---------- les boîtiers des joueurs ---------- */
let boit=[],boitG=null;const ens=new Map();
const ETATS={attente:['#8a9199','EN ATTENTE'],travail:['#ffb020','EN COURS'],pret:['#39e27a','PRÊT'],tenu:['#7dffb0','TIENT !'],repere:['#ff3b2c','REPÉRÉ !'],veille:['#8a9199','BROUILLEUR'],brouille:['#5ab8ff','BROUILLE !'],absent:['#5a6068','…']};
function libere(g){g.traverse(o=>{if(o.isMesh&&o.geometry&&o.own)o.geometry.dispose();if(o.isMesh&&o.material&&o.material.own){if(o.material.map)o.material.map.dispose();o.material.dispose()}});sc.remove(g)}
/* place les boîtiers de l'étage k : deux colonnes, à gauche et à droite de la porte. mods = [{id,n,c,ta}] ; sac = vrai dans la salle de l'or */
function place(k,mods,sac){for(const[q,e]of ens)if(q===k||q<k-1||q>k){libere(e.g);ens.delete(q)}boitG=new THREE.Group();boitG.position.y=Y(k);sc.add(boitG);const n=mods.length,ng=Math.ceil(n/2),nd=n-ng;
  const w=clamp(hw-RC-.75,2.1,4.7),z0=-hv+hv*.31,z1=hv-hv*.2,xc=RC+.42+w/2;boit=[];
  mods.forEach((m,i)=>{const g=i%2===0,nc=g?ng:nd,r=i>>1,pas=(z1-z0)/nc,h=Math.min(1.85,pas-.28),x=(g?-1:1)*xc,z=nc===1?(z0+z1)/2-.1:z0+pas*(r+.5);boit.push(boitier(m,x,z,w,h,g?-1:1,sac))});ens.set(k,{g:boitG,L:boit});return boit.map(b=>({id:b.id,x:b.x/hw,z:b.z/hv,w:b.w/hw,h:b.h/hv,a:Math.atan2(b.z,b.x)}))}
function boitier(m,x,z,w,h,cote,sac){const g=new THREE.Group();g.position.set(x,0,z);boitG.add(g);const col=COULEURS[m.c][1],b={id:m.id,n:m.n,c:m.c,col,ta:m.ta,x,z,w,h,g,cote,sac,sig:'',e:{etat:'attente',pr:0},tenu:0,arr:performance.now()/1000};
  const coque=sac?new THREE.MeshStandardMaterial({color:lin(col).multiplyScalar(.55),roughness:.95,metalness:0}):M.coque;coque.own=!!sac;
  const c=pose(g,boite(w,h,sac?.3:.13,sac?.34:.24,sac?.09:.05),coque);c.own=true;const top=(sac?.34+.09:.24+.05)+.004,fw=w-(sac?.5:.22),fh=h-(sac?.42:.22);
  b.cv=toile(Math.round(fw*PX),Math.round(fh*PX),()=>{});b.cx=b.cv.getContext('2d');b.t=tex(b.cv);const mat=new THREE.MeshBasicMaterial({map:b.t,color:0xe6e6e6,toneMapped:false,fog:false,alphaTest:sac?.5:0});mat.own=true;
  b.face=plan(g,fw,fh,mat,0,top,0);b.face.own=true;
  if(!sac){for(const[a,c2]of[[-1,-1],[1,-1],[-1,1],[1,1]])pose(g,tete6,M.chrome,a*(w/2-.02),.2,c2*(h/2-.02)).scale.setScalar(.7);
    /* le câble jusqu'à la porte */
    const a=Math.atan2(z,x),p0=new THREE.Vector3(-cote*(w/2+.02),.1,0),p3=new THREE.Vector3(Math.cos(a)*(RC+.02)-x,.1,Math.sin(a)*(RC+.02)-z),mi=p0.clone().lerp(p3,.5);mi.z+=(z>0?-1:1)*.16*Math.min(1,p0.distanceTo(p3));mi.y=.085;
    const cb=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0,p0.clone().add(new THREE.Vector3(-cote*.12,0,0)),mi,p3.clone().add(new THREE.Vector3(Math.cos(a)*.1,0,Math.sin(a)*.1)),p3]),24,.07,8);
    b.cable=pose(g,cb,new THREE.MeshStandardMaterial({color:lin(0x101214),roughness:.55,metalness:.2,emissive:lin(col),emissiveIntensity:0}));b.cable.own=true;b.cable.material.own=true;
    const pr=pose(g,new THREE.CylinderGeometry(.13,.13,.2,16).rotateZ(PI/2),M.chrome,p3.x,.1,p3.z);pr.rotation.y=-a;pr.own=true;
    b.halo=halo(g,col,1.1,p3.x,.3,p3.z,0);b.halo.own=true;b.halo.material.own=true}
  peintFace(b);return b}
/* dessine l'icône d'un talent dans un carré de côté s */
const icones={};function icone(x,k,X,Y,s,col,ep=7){const p=icones[k]||(icones[k]=new Path2D(TALENTS[k].ico));x.save();x.translate(X-s/2,Y-s/2);x.scale(s/100,s/100);x.strokeStyle=col;x.lineWidth=ep;x.lineCap=x.lineJoin='round';x.stroke(p);x.restore()}
function peintFace(b){const x=b.cx,w=b.cv.width,h=b.cv.height,e=b.e,T=TALENTS[b.ta]||null,en=encre(b.col);x.clearRect(0,0,w,h);
  if(b.sac){/* un sac de sport ouvert, vu de dessus : le butin s'y entasse */
    const r=h*.17,u=h*.21;x.fillStyle='#0b0c0e';x.beginPath();x.roundRect(0,0,w,h,r);x.fill();let g=x.createRadialGradient(w/2,h/2,h*.1,w/2,h/2,w*.6);g.addColorStop(0,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
    const n=Math.min(64,e.n|0);let s=b.id.charCodeAt(0)*7+3;const al=()=>(s=(s*16807+11)%2147483647)/2147483647;
    x.save();x.beginPath();x.roundRect(h*.04,h*.04,w-h*.08,h*.92,r*.8);x.clip();x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=u*.3;x.shadowOffsetY=u*.12;
    for(let i=0;i<n;i++){const X=w*(.06+al()*.88),Yy=h*(.3+al()*.64),a=(al()-.5)*1.5,t=i%7===6?2:i%3?1:0;x.save();x.translate(X,Yy);x.rotate(a);
      if(t===1){g=x.createLinearGradient(0,-u*.36,0,u*.36);g.addColorStop(0,'#ffe9a0');g.addColorStop(.45,'#f0b434');g.addColorStop(1,'#a8740f');x.fillStyle=g;x.beginPath();x.roundRect(-u,-u*.36,u*2,u*.72,u*.08);x.fill();x.shadowColor='transparent';x.fillStyle='rgba(255,255,255,.35)';x.fillRect(-u*.8,-u*.24,u*1.6,u*.1)}
      else if(t===0){x.fillStyle=['#8e6bb0','#6fae7b','#d9b84a'][i%3];x.beginPath();x.roundRect(-u*.85,-u*.4,u*1.7,u*.8,u*.05);x.fill();x.shadowColor='transparent';x.fillStyle='#f3efe2';x.fillRect(-u*.16,-u*.4,u*.32,u*.8);x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=1.5;x.strokeRect(-u*.7,-u*.26,u*.4,u*.52)}
      else{x.fillStyle='#eafaff';x.beginPath();x.moveTo(0,-u*.42);x.lineTo(u*.36,0);x.lineTo(0,u*.42);x.lineTo(-u*.36,0);x.fill();x.shadowColor='transparent';x.fillStyle='#9fd8f0';x.beginPath();x.moveTo(0,-u*.42);x.lineTo(u*.36,0);x.lineTo(0,0);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(0,u*.42);x.lineTo(-u*.36,0);x.lineTo(0,0);x.fill()}x.restore()}
    x.restore();
    /* la fermeture éclair, le nom, le montant */
    x.strokeStyle='#7d858c';x.lineWidth=h*.028;x.setLineDash([h*.03,h*.03]);x.beginPath();x.roundRect(h*.03,h*.03,w-h*.06,h*.94,r*.85);x.stroke();x.setLineDash([]);
    const large=w>h*2.3,m=h*.075,th=h*(large?.36:.27),nw=large?w*.44:w-2*m,ax=large?m+nw+m*.7:m,aw=w-ax-m,ay=large?m:m+th+m*.5;
    x.fillStyle=b.col;x.beginPath();x.roundRect(m,m,nw,th,th*.2);x.fill();ecrit(x,b.n.toUpperCase(),m+nw/2,m+th*.56,th*.8,en,nw*.9);
    x.fillStyle='rgba(0,0,0,.82)';x.beginPath();x.roundRect(ax,ay,aw,th,th*.2);x.fill();x.strokeStyle='#c9a24b';x.lineWidth=Math.max(2,h*.013);x.stroke();ecrit(x,euros(e.v||0),ax+aw/2,ay+th*.56,th*.82,'#ffe7a0',aw*.9);
    if(e.etat==='tenu'){const y0=ay+th+m*.6,bh=h-y0-m;x.fillStyle='#39e27a';x.beginPath();x.roundRect(m,y0,w-2*m,bh,bh*.18);x.fill();ecrit(x,'ON FILE !',w/2,y0+bh*.55,bh*.82,'#06210f',w*.8)}return}
  const ic=Math.min(h,w*.3);x.fillStyle='#0d1013';x.fillRect(0,0,w,h);let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle=b.col;x.fillRect(0,0,ic,h);g=x.createLinearGradient(0,0,ic,h);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(0,0,0,.22)');x.fillStyle=g;x.fillRect(0,0,ic,h);
  if(T)icone(x,b.ta,ic/2,h/2,ic*.68,en,7.5);else ecrit(x,'?',ic/2,h*.54,h*.7,en);
  const X0=ic+h*.1,lw=w-X0-h*.08,[ce,te]=ETATS[e.etat]||ETATS.attente,petit=h<170;
  ecrit(x,b.n.toUpperCase(),X0,h*.24,h*.36,'#ffffff',lw,TITRE,'left');
  if(!petit)ecrit(x,T?T.nom+' · '+T.metier.toLowerCase():'Talent tiré au sort au départ',X0,h*.5,h*.15,'#aab3bb',lw,TEXTE,'left');
  /* bandeau d'état, avec la progression dedans */
  const by=petit?h*.5:h*.64,bh=h-by-h*.08,plein=e.etat==='tenu'||e.etat==='repere'||e.etat==='brouille';x.fillStyle=plein?ce:'#1c2126';x.beginPath();x.roundRect(X0,by,lw,bh,bh*.22);x.fill();
  if(!plein&&e.pr>0){x.save();x.beginPath();x.roundRect(X0,by,lw,bh,bh*.22);x.clip();x.fillStyle=e.etat==='pret'?'rgba(57,226,122,.32)':e.etat==='veille'?'rgba(90,184,255,.3)':'rgba(255,176,32,.3)';x.fillRect(X0,by,lw*clamp(e.pr,0,1),bh);x.restore()}
  ecrit(x,e.tx||te,X0+lw/2,by+bh*.54,bh*.78,plein?'#08110b':ce,lw*.92,e.mono?MONO:TITRE)}
/* l'écran dit où en est un joueur : {etat, pr, tx, mono, n, v} */
function maj(id,e){const b=boit.find(q=>q.id===id);if(!b)return;const s=e.etat+'|'+Math.round((e.pr||0)*50)+'|'+(e.tx||'')+'|'+(e.n|0)+'|'+(e.v|0);b.tenu=e.etat==='tenu'||e.etat==='brouille'?1:0;b.e=e;if(s===b.sig)return;b.sig=s;peintFace(b);b.t.needsUpdate=true}

/* ---------- effets ---------- */
/* le faisceau de la caméra, qu'on ne voit que lorsqu'il attrape quelqu'un */
const fais=(()=>{const n=24,d=.27,p=new Float32Array((n+2)*3);for(let i=0;i<=n;i++){const a=-d+2*d*i/n;p[(i+1)*3]=Math.cos(a)*22;p[(i+1)*3+2]=Math.sin(a)*22}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const ix=[];for(let i=1;i<=n;i++)ix.push(0,i+1,i);g.setIndex(ix);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,.12,.06),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side:THREE.DoubleSide}));m.renderOrder=4;m.visible=false;sc.add(m);return m})();
let flashT=-9;function flash(a,T0){fais.rotation.y=-a;flashT=T0}
/* étincelles (ouverture d'une porte, or qui brille) */
const NE=260,et={p:new Float32Array(NE*3),v:new Float32Array(NE*3),c:new Float32Array(NE*3),vie:new Float32Array(NE),i:0};
const etG=new THREE.BufferGeometry();etG.setAttribute('position',new THREE.BufferAttribute(et.p,3));etG.setAttribute('color',new THREE.BufferAttribute(et.c,3));
const etP=new THREE.Points(etG,new THREE.PointsMaterial({size:.22,map:rondT,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));etP.frustumCulled=false;etP.renderOrder=5;sc.add(etP);
function etincelles(k,n=120,col=[1.6,1.1,.4]){for(let j=0;j<n;j++){const i=et.i=(et.i+1)%NE,a=Math.random()*TAU,r=RP+rnd(0,.5),s=rnd(1,5);et.p[i*3]=Math.cos(a)*r;et.p[i*3+1]=Y(k)+.3;et.p[i*3+2]=Math.sin(a)*r;et.v[i*3]=Math.cos(a)*s;et.v[i*3+1]=rnd(1,6);et.v[i*3+2]=Math.sin(a)*s;et.vie[i]=rnd(.5,1.3);et.c[i*3]=col[0];et.c[i*3+1]=col[1];et.c[i*3+2]=col[2]}}

/* ---------- rendu ---------- */
let comp=null,bloom=null,fin=1,W=1,H=1,lueur=true;
function composeur(){if(!R.capabilities.isWebGL2||!THREE.UnrealBloomPass)return;const rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4});comp=new THREE.EffectComposer(R,rt);comp.addPass(new THREE.RenderPass(sc,cam));bloom=new THREE.UnrealBloomPass(new THREE.Vector2(W/2,H/2),.55,.55,.92);comp.addPass(bloom);
  comp.addPass(new THREE.ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D tDiffuse;varying vec2 v;void main(){vec4 c=texture2D(tDiffuse,v);gl_FragColor=LinearTosRGB(c);gl_FragColor.a=1.;}'}))}
function taille(w,h){W=w;H=h;R.setSize(w,h,false);const a=w/h;hv=Math.max(5,7.3/a);hw=hv*a;cam.aspect=a;cam.fov=2*Math.atan(hv/HC)*180/PI;cam.updateProjectionMatrix();if(comp)comp.setSize(w,h)}
function finesse(f){fin=f;R.setPixelRatio(f);if(comp){comp.setPixelRatio(f);comp.setSize(W,H)}}
const noirLed=new THREE.Color(.06,.045,.02),cl=new THREE.Color(),c2=new THREE.Color();
/* v = {niv (étage où est la caméra, peut être à virgule pendant la descente), ouv:[ouverture des portes], accord 0..1, alarme 0..1, police 0..1, tremble} */
function rendu(Tn,dt,v){const yc=Y(v.niv)+HC,tr=v.tremble||0;cam.position.set(tr*rnd(-.05,.05),yc,tr*rnd(-.05,.05));cam.lookAt(cam.position.x,yc-10,cam.position.z-.0001);
  lampe.position.set(-5,yc+8,-6);lampe.target.position.set(0,yc-HC,0);chaud.position.set(2.5,yc-HC+3.2,2);
  const nv=clamp(v.niv,0,NP),fo=clamp(nv-(NP-1),0,1);lampe.color.setRGB(1,mix(.94,.86,fo),mix(.86,.62,fo));lampe.intensity=mix(1.2,1.45,fo)*(1-.35*(v.alarme||0));ciel.intensity=.26*(1-.4*(v.alarme||0));
  /* gyrophares : rouges en alarme, bleu et rouge quand la police est là */
  const po=v.police||0,al=Math.max(v.alarme||0,po);gyro.forEach((l,i)=>{const a=Tn*(po?9:5.5)+i*PI;l.position.set(Math.cos(a)*6.5,yc-HC+2.4,Math.sin(a)*4);l.intensity=al*3.2*(.55+.45*Math.sin(a*1.3));l.color.setHex(po&&i?0x1a48ff:0xff2412)});
  for(const E of etages){if(!E)continue;const o=v.ouv[E.k]||0;if(E.anime&&o!==E.o){E.anime(o);E.o=o}E.g.visible=Y(E.k)<yc-.4&&E.k<=Math.floor(v.niv)+1;
    if(E.leds){const n=E.leds.n,cur=E.k===Math.round(v.niv),k=cur?v.accord||0:0;for(let i=0;i<n;i++){const on=i/n<k;if(on)cl.setRGB(.25,1.9,.6);else if(cur&&v.alarme>.5)cl.setRGB(1.5*(.5+.5*Math.sin(Tn*12)),.05,.03);else cl.copy(noirLed).multiplyScalar(cur?1+.6*Math.sin(Tn*2-i*.35):1);E.leds.setColorAt(i,cl)}
      if(ens.has(E.k))for(const b of ens.get(E.k).L){if(!b.tenu||b.sac)continue;const a=Math.atan2(b.z,b.x),i0=Math.round(((a+PI/2)/TAU+1)%1*n);c2.set(b.col).convertSRGBToLinear().multiplyScalar(2.2);for(let d=-2;d<=2;d++)E.leds.setColorAt((i0+d+n)%n,c2)}
      E.leds.instanceColor.needsUpdate=true}}
  for(const[q,e]of ens){e.g.visible=Y(q)<yc-.4;for(const b of e.L){const ap=clamp((Tn-b.arr)*3,0,1);b.g.scale.setScalar(.6+.4*lisse(ap));b.g.visible=ap>0;if(b.sac)continue;const k=b.tenu,ci=b.cable.material;ci.emissiveIntensity+=((k?2.3+.5*Math.sin(Tn*20):0)-ci.emissiveIntensity)*Math.min(1,dt*14);b.halo.material.opacity=ci.emissiveIntensity*.3}}
  /* butin en vol */
  if(T.vol){for(const m of T.vol){if(!m.visible)continue;const k=(Tn-m.t0)/.55;if(k>=1){m.visible=false;continue}if(k<0){m.position.y=-9;continue}const e=lisse(k);m.position.set(mix(m.de[0],m.a[0],e),mix(m.de[1],m.a[1],e)+Math.sin(k*PI)*1.3,mix(m.de[2],m.a[2],e));m.rotation.set(Math.sin(k*PI)*.2,k*m.r,0);m.scale.setScalar(m.s*(.85+Math.sin(k*PI)*.25)*Math.min(1,(1-k)*5))}
    T.eclats.forEach((h,i)=>{const s=Math.sin(Tn*(1.7+i*.37)+i*2.1);h.material.opacity=Math.max(0,s*s*s)*.6;h.scale.setScalar(.6+Math.max(0,s)*.7)});for(const m of T.gemmes)m.rotation.y+=dt*.8}
  /* faisceau et étincelles */
  const fk=1-(Tn-flashT)/1.3;fais.visible=fk>0;if(fk>0){fais.position.y=Y(Math.round(v.niv))+.45;fais.material.opacity=.5*fk*(.7+.3*Math.sin(Tn*40))}
  let vivant=false;for(let i=0;i<NE;i++){if(et.vie[i]<=0)continue;vivant=true;et.vie[i]-=dt;et.v[i*3+1]-=9*dt;for(let k=0;k<3;k++)et.p[i*3+k]+=et.v[i*3+k]*dt;if(et.vie[i]<=0)et.p[i*3+1]=1e4;else{const f=Math.min(1,et.vie[i]*2);et.c[i*3]*=.5+.5*f;et.c[i*3+1]*=.5+.5*f}}
  etP.visible=vivant;if(vivant){etG.attributes.position.needsUpdate=true;etG.attributes.color.needsUpdate=true}
  if(comp&&lueur)comp.render();else R.render(sc,cam)}
function construit(){for(let k=0;k<=NP;k++)etage(k);composeur()}
/* salle de l'or remise à neuf pour un nouveau casse */
function reinit(){if(T.or){T.or.count=T.nOr;T.pris=0;for(const m of T.vol)m.visible=false;for(const m of T.liasses)m.visible=true;for(const m of T.gemmes)m.visible=true;T.nl=T.liasses.length;T.ng=T.gemmes.length}for(const E of etages)if(E&&E.anime){E.anime(0);E.o=0}et.vie.fill(0);for(const e of ens.values())libere(e.g);ens.clear();boit=[]}
return{R,sc,cam,taille,finesse,construit,reinit,place,maj,rendu,flash,etincelles,vole,lignes,ecrit,toile,icone,TITRE,TEXTE,MONO,NP,RP,RC,get hv(){return hv},get hw(){return hw},get boit(){return boit},set lueur(x){lueur=x},get lueur(){return lueur},get comp(){return comp}}
})();
