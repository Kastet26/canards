/* Écrase-fruits : un tapis roulant de marché. On écrase les fruits, on saute le rouleau à pâtisserie, on épargne le hérisson. */
'use strict';
jeu('fruits',{nom:'Écrase-fruits',mot:'Le tapis roulant du marché s’emballe : écrase pastèques, oranges et tomates, saute le rouleau, mais épargne le hérisson.',
  regles:['Chacun se place dans sa case en pointillé, face au haut de l’image.','Fruit : saute dessus à pieds joints pour l’écrabouiller. Rouleau à pâtisserie : saute par-dessus.','Hérisson : change de côté, on ne l’écrase pas ! Œufs : piétine à chaque temps.','Cinq niveaux, environ quatre minutes, puis une nouvelle partie repart toute seule.'],
  bpm:88,pas:1.7,fin:'Quel carnage !',compteur(){return G.ecr+(G.ecr>1?' fruits':' fruit')},finTxt:()=>G.ecr+' fruits sont passés sous vos pieds. Nouvelle partie dans un instant.',
  niveaux:[
    {titre:'Écrase les fruits !',txt:'Quand le fruit arrive dans ta case, saute dessus à pieds joints.',picto:'casse',n:7},
    {titre:'Saute le rouleau !',txt:'Un rouleau à pâtisserie traverse tout le tapis : saute par-dessus.',picto:'saute',n:8},
    {titre:'Pas le hérisson !',txt:'Il se promène sur le tapis : change de côté pour l’épargner.',picto:'bouge',n:9},
    {titre:'Une avalanche d’œufs !',txt:'Un œuf à chaque temps : piétine sans t’arrêter.',picto:'casse',n:8},
    {titre:'Tout le marché !',txt:'Fruits, rouleaux, œufs et hérissons arrivent en même temps.',picto:'casse',n:11}],
  monte(){const n=512;
    /* tapis de caoutchouc vert sombre à chevrons, usé */
    {const g=nuage(n,8,6,.6,3),f=nuage(n,40,3,.6,5),h=new Float32Array(n*n),R=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,u=x/n*4,v=y/n*8,z=Math.abs((u%1)-.5)*1.6,q=((v+z)%1+1)%1;R[k]=lisse((.5-Math.abs(q-.5)*2+.1)*5)*0+lisse((.24-Math.abs(q-.5))*14);h[k]=R[k]*4+f[k]*.5}
      this.tapis=varie(matStd(matiere({n,h,force:.9,col(k,x,y,o){mel([30,46,42],[58,84,76],R[k]*.55+g[k]*.45+.2,o)},rug:k=>.62-R[k]*.16+g[k]*.2}),{envMapIntensity:.6}),.3,.15)}
    /* plancher de bois des bords */
    {const g=nuage(n,3,5,.6,12),C=rectangles(n,1,4,7,.5),h=new Float32Array(n*n),v=new Float32Array(n*n);const f=nuage(n,64,3,.7,14);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,i=C.I[k];v[k]=Math.sin((y/n*90)+g[k]*5+i*9)*.5+f[(y*n+((x>>4)+i*31)%n)]*.8;h[k]=lisse(C.B[k]*60)*5+v[k]*.5}
      this.planche=matStd(matiere({n,h,force:.8,col(k,x,y,o){mel([92,60,34],[158,112,68],v[k]*.35+.35+C.P[C.I[k]][2]*.4,o);const b=lisse(C.B[k]*60);for(let j=0;j<3;j++)o[j]*=.25+.75*b},rug:k=>.62+v[k]*.1}),{envMapIntensity:.45})}
    this.bande=sol(this.tapis,3.4,60,30);this.inox=new T.MeshStandardMaterial({color:0xc4cace,metalness:.95,roughness:.28});
    eclaire({ciel:0xfff3e0,sol:0x6a5038,hemi:.55,soleil:0xffe8c4,force:2.2,pos:[-7,14,-6],env:ciel({haut:'#c9dcf0',bas:'#fff2da',sol:'#6d5a48',dens:.6,soleil:[.3,.25,.14,'#fff0cc']})});
    const S=(r,w=40,h=28)=>new T.SphereGeometry(r,w,h),peau=(o)=>new T.MeshPhysicalMaterial({roughness:.32,clearcoat:.5,clearcoatRoughness:.2,envMapIntensity:.7,...o}),tex=(w,h,f)=>peinte(w,h,f,1);
    const tige=new T.MeshStandardMaterial({color:0x5a7a2e,roughness:.7}),feuille=new T.MeshStandardMaterial({color:0x3c7a2a,roughness:.6,side:T.DoubleSide});
    const past=tex(1024,512,(c,w,h)=>{c.fillStyle='#2f7a34';c.fillRect(0,0,w,h);const F=nuage(512,6,5,.6,4);for(let k=0;k<10;k++){for(let y=0;y<h;y+=2){const e=14+14*(F[y*512+k*47]+1)*.9*Math.sin(y/h*Math.PI)+4,x=(k+.5)/10*w+F[((y*2)%512)*512+k*30]*16;c.fillStyle='rgba(14,54,24,.92)';c.fillRect(x-e,y,e*2,2)}}for(let i=0;i<900;i++){c.fillStyle='rgba(190,220,130,.16)';c.fillRect(rnd(w),rnd(h),rnd(9,2),2)}});
    const orange=nuage(256,60,2,.5,9),oM=matiere({n:256,h:orange,force:1.6,col(k,x,y,o){mel([214,92,10],[245,140,28],orange[k]*.5+.5,o)}});for(const t in oM)oM[t].repeat.set(3,2);
    const citr=S(1,72,30);{const p=citr.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),q=1-.11*Math.pow(Math.abs(Math.cos(a*5)),6),d=Math.hypot(p.getX(i),p.getZ(i));p.setXYZ(i,p.getX(i)*q,p.getY(i)*(.72-.16*Math.exp(-d*d*9)),p.getZ(i)*q)}citr.computeVertexNormals()}
    const calice=(n,l,c)=>{const g=new T.Group();for(let i=0;i<n;i++){const s=new T.Mesh(this.gCal=this.gCal||new T.ShapeGeometry(forme([[0,0],[.12,.25],[.07,.6],[0,1],[-.07,.6],[-.12,.25]])),c);s.rotation.set(-Math.PI/2+.25,0,i/n*TAU,'YXZ');s.rotation.y=i/n*TAU;s.rotation.z=0;s.scale.setScalar(l);s.castShadow=true;g.add(s)}return g};
    /* chaque fruit : modèle, taille, chair, jus */
    const G1=(...o)=>{const g=new T.Group();g.add(...o);return g},tg=(y,r=.07,h=.3)=>objet(new T.CylinderGeometry(r*.8,r,h,10),tige,0,y,0);
    const cal=calice(6,.62,feuille);cal.position.y=.86;const pa=objet(S(1),peau({map:past}));pa.scale.set(1.08,.94,.94);pa.rotation.z=Math.PI/2;
    const gr=[];{const b=S(.3,20,14),m=peau({color:0x4a1c5e,roughness:.38});for(const[y,N,r]of[[.25,9,.78],[.62,6,.46],[.9,1,0]])for(let i=0;i<N;i++){const a=i/N*TAU+y;gr.push(objet(b,m,Math.cos(a)*r,y+rnd(.06),Math.sin(a)*r*1.1))}gr.push(objet(b,m,0,.45,0),tg(1.25,.05,.35))}
    this.F=[
      {k:'pasteque',m:G1(pa),r:1,chair:[0xd5232f,0xe04048,0xf2ead0,0x2c6b30],jus:0x8c0a12,pep:1},
      {k:'orange',m:G1(objet(S(1),new T.MeshPhysicalMaterial({...oM,roughness:.45,clearcoat:.3,envMapIntensity:.6})),tg(.98,.06,.08)),r:.86,chair:[0xf08a1a,0xf6a835,0xfbe2b0],jus:0xc85c04},
      {k:'tomate',m:G1((()=>{const t=objet(S(1),peau({color:0xc4190e,roughness:.18,clearcoat:1}));t.scale.y=.84;return t})(),(()=>{cal.position.y=.8;return cal})(),tg(.92,.06,.2)),r:.88,chair:[0xc4190e,0xd8432a,0xe8a03a],jus:0x8a0d06},
      {k:'citrouille',m:G1(objet(citr,peau({color:0xd96a10,roughness:.42})),(()=>{const t=tg(.72,.14,.42);t.rotation.z=.25;return t})()),r:1.05,chair:[0xe8821e,0xf2a23c,0xf6d9a0],jus:0xb85c08},
      {k:'raisin',m:G1(...gr),r:.88,chair:[0x4a1c5e,0x6b3a78,0xb6c48a],jus:0x360c44}];
    const og=S(1,36,28);{const p=og.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);p.setXYZ(i,p.getX(i)*(1-.13*z)*.76,p.getY(i)*(1-.13*z)*.76,z)}og.computeVertexNormals()}
    this.oeuf={k:'oeuf',m:G1(objet(og,new T.MeshStandardMaterial({color:0xe6c39c,roughness:.5,envMapIntensity:.5}))),r:.6,chair:[0xeed3b2,0xe2bd94,0xfaf2e4],jus:0xf5e9c8,jaune:1};
    /* taches de jus : bavures rayonnantes */
    this.taches=[1,2,3].map(s=>{const r=graine(s*77);const t=peinte(512,512,(c)=>{c.fillStyle='#fff';c.translate(256,256);c.beginPath();const N=110,A=Array.from({length:15},()=>[r()*TAU,.35+r()*.65,.05+r()*.07]);for(let i=0;i<=N;i++){const a=i/N*TAU;let q=118+14*Math.sin(a*3+s)+9*Math.sin(a*7+s*2);for(const[b,l,e]of A){const d=Math.abs(((a-b+Math.PI*3)%TAU)-Math.PI);q+=l*92*Math.exp(-(d*d)/(e*e))}c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.fill();for(const[b,l,e]of A){for(let k=0;k<3;k++){const q=150+l*70+r()*32,z=3+r()*11;c.beginPath();c.ellipse(Math.cos(b+r()*.12)*q,Math.sin(b+r()*.12)*q,z*1.4,z*.8,b,0,TAU);c.fill()}}});return t});
    this.gT=new T.PlaneGeometry(2,2);this.gT.rotateX(-Math.PI/2);this.mTache=(c,i)=>new T.MeshPhysicalMaterial({color:c,alphaMap:this.taches[i],transparent:true,opacity:.97,depthWrite:false,roughness:.22,clearcoat:.5,envMapIntensity:.45});
    for(const t of this.taches)t.encoding=T.LinearEncoding;
    this.gChair=bossele(new T.IcosahedronGeometry(1,1),.28,1.8,3);this.mChair=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.25,clearcoat:.6,envMapIntensity:.6});this.gCoq=new T.SphereGeometry(1,7,5,0,1.5,.6,.9);this.mCoq=new T.MeshStandardMaterial({color:0xffffff,roughness:.5,side:T.DoubleSide});
    this.gGo=new T.SphereGeometry(1,7,5);this.mPep=new T.MeshStandardMaterial({color:0x1a0d08,roughness:.3});
    /* rouleau à pâtisserie */
    this.mRoul=new T.MeshPhysicalMaterial({map:peinte(256,1024,(c,w,h)=>{c.fillStyle='#d09a5e';c.fillRect(0,0,w,h);for(let i=0;i<420;i++){c.globalAlpha=rnd(.22,.04);c.fillStyle=un(['#8a5a2c','#f0c890','#a06a34']);c.fillRect(rnd(w),rnd(h),rnd(3,1),rnd(500,60))}c.globalAlpha=1},1),roughness:.42,clearcoat:.35,envMapIntensity:.5});this.mManche=new T.MeshStandardMaterial({color:0xa8352a,roughness:.35});
    /* hérisson : quelques centaines de piquants */
    {const N=520,g=new T.ConeGeometry(.028,.36,5);g.translate(0,.16,0);const L=[],up=new T.Vector3(0,1,0),v=new T.Vector3,q=new T.Quaternion;for(let i=0;i<N;i++){const y=1-(i+.5)/N*1.02,a=i*2.39996,r=Math.sqrt(Math.max(0,1-y*y));v.set(r*Math.cos(a),y,r*Math.sin(a));if(v.z>.62&&v.y<.75)continue;const p=new T.Vector3(v.x*.62,v.y*.52+.4,v.z*.8);v.z-=.55;v.y+=.15;v.normalize();v.x+=rnd(.14,-.14);q.setFromUnitVectors(up,v.normalize());L.push([g,new T.Matrix4().compose(p,q,new T.Vector3(1,rnd(1.15,.8),1)),un([0x6a4a30,0x8a6644,0x4a3220,0xc9ab82])])}
      this.gPiq=fusion(L);this.mPiq=new T.MeshStandardMaterial({vertexColors:true,roughness:.7});this.mPoil=new T.MeshStandardMaterial({color:0xc79a6b,roughness:.8});this.mSombre=new T.MeshStandardMaterial({color:0x0c0806,roughness:.1})}
    this.gCaisse=new T.BoxGeometry(1,1,1)},
  cases:{couleur:0xfff0c2,force:.8},
  debut(){G.ecr=0;this.bords()},taille(){this.bords()},
  bords(){if(this.gB){sc.remove(this.gB);libere(this.gB)}const g=this.gB=new T.Group(),x0=this.x0=V.n*V.LV/2+.25;for(const s of[-1,1]){const r=objet(new T.BoxGeometry(.34,.4,30),this.inox,s*(x0+.17),.2,0);r.userData.propre=1;g.add(r);for(let z=-9;z<8;z+=1.6){const v=objet(new T.CylinderGeometry(.07,.07,.05,6),this.inox,s*(x0+.17),.42,z);v.userData.propre=1;g.add(v)}
      const w=V.WH/2-x0+1;const p=new T.Mesh(new T.PlaneGeometry(w,30),this.planche);p.userData.propre=1;p.rotation.x=-Math.PI/2;p.position.set(s*(x0+.34+w/2),.02,0);p.receiveShadow=true;const u=p.geometry.attributes.uv,q=p.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,q.getX(i)/11,q.getY(i)/4);g.add(p);
      /* cageots pleins de fruits */
      const pl=V.WH/2-x0-.5;if(pl>1.3)for(let z=-7.5,j=0;z<6;z+=2.7,j++){const f=this.F[(j*2+(s>0?1:0))%5],c=new T.Group(),l=Math.min(2.6,pl*.9);for(const[a,b,x,zz]of[[l,.1,0,-1.05],[l,.1,0,1.05],[.1,2.1,-l/2,0],[.1,2.1,l/2,0]])for(const y of[.12,.5]){const k=objet(new T.BoxGeometry(a,.3,b),this.planche,x,y,zz);k.userData.propre=1;c.add(k)}
          const r=.4,nx=Math.max(2,Math.round(l/.82));for(let i=0;i<nx;i++)for(let q=0;q<3;q++){const o=f.m.clone();o.scale.setScalar(r*f.r);o.position.set((i-(nx-1)/2)*(l-.35)/nx,.42+rnd(.1),(q-1)*.66);o.rotation.set(rnd(.5,-.5),rnd(TAU),rnd(.5,-.5));c.add(o)}
          c.position.set(s*(x0+.55+l/2),.0,z+(s>0?.8:0));c.rotation.y=rnd(.06,-.06);g.add(c)}}regroupe(g);sc.add(g)},
  fruit(d,i,f){const r=Math.min(V.LV*.4,1.12)*f.r,o=new T.Group(),m=f.m.clone();o.add(m);o.scale.setScalar(r);m.position.y=f===this.oeuf?.72:f.k==='citrouille'?.66:f.k==='raisin'?0:.9;const a=rnd(.35,-.35),b=rnd(TAU);m.rotation.set(a,f===this.oeuf?rnd(TAU):b,0);const q=pose(o,d,voie(i),()=>{o.position.y=Math.abs(Math.sin(G.beat*Math.PI))*.05});q.f=f;q.r=r;return q},
  crash(o,i,k=1){const f=o.f,r=o.r,x=voie(i);jette(o);G.ecr++;const t=new T.Mesh(this.gT,this.mTache(f.jus,ent(3)));t.userData.propre=0;t.position.y=.03+rnd(.012);t.rotation.y=rnd(TAU);t.renderOrder=1;const g=new T.Group();g.add(t);const s=r*1.75;pose(g,o.d,x,q=>{q.t=(q.t||0)+1/60;t.scale.setScalar(s*(.55+.45*lisse(q.t*9)))});
    if(f.jaune){const y=objet(new T.SphereGeometry(.42*r,28,16),this.mJaune=this.mJaune||new T.MeshPhysicalMaterial({color:0xf5a20a,roughness:.12,clearcoat:1}),rnd(.15,-.15),.02,0);y.scale.y=.42;y.userData.propre=1;g.add(y);gerbe({geo:this.gCoq,mat:this.mCoq,cols:f.chair,n:18,x,v:[.8,3],vy:[2,5],t:[r*.2,r*.5],vie:1.8,d:o.d})}
    else{gerbe({geo:this.gChair,mat:this.mChair,cols:f.chair,n:34*k|0,x,ray:r*.7,v:[1,5],vy:[2,7],t:[r*.07,r*.27],vie:2.3,rebond:.2,d:o.d})}
    if(f.pep)gerbe({geo:this.gGo,mat:this.mPep,n:34,x,ray:r*.6,v:[1,5],vy:[2,7],t:[.03,.06],vie:2.2,d:o.d});
    const jm=f.mj=f.mj||new T.MeshPhysicalMaterial({color:f.jus,roughness:.1,clearcoat:1,transparent:true,opacity:.9});gerbe({geo:this.gGo,mat:jm,n:90*k|0,x,ray:r*.8,v:[1.5,6.5],vy:[1.5,6],t:[.02,.075],eau:1,vie:1.3,ombre:false,d:o.d})},
  motifs:[
    {niv:1,p:2,f(b,lv){J.ecrase(b);if(lv>1)J.ecrase(b+2);return 4}},
    {niv:1,p:1,min:2,f(b){const i=ent(V.n);J.ecrase(b,[i]);J.ecrase(b+2,[(i+1)%V.n]);return 4}},
    {niv:2,p:1.8,f(b,lv){J.rouleau(b);if(lv>2)J.ecrase(b+2);return 4}},
    {niv:3,p:2,min:2,f(b,lv){const i=ent(V.n);J.herisson(b+1,i);if(lv>4)J.ecrase(b+3);return 4+(lv>4?1:0)}},
    {niv:4,p:1.7,f(b){for(let j=0;j<6;j++)J.oeufs(b+j,j);return 8}},
    {niv:5,p:1.6,f(b){J.ecrase(b);J.rouleau(b+2);J.ecrase(b+4);return 7}}],
  ecrase(b,L){const A=tous(null).map((_,i)=>!L||L.includes(i)?'casse':null);ev({b,picto:'casse',verbe:'Écrase !',voies:A,cree(e){const f=un(J.F);e.o=A.map((a,i)=>a&&J.fruit(defil(b),i,Math.random()<.6?f:un(J.F)))},action(e){SON.jus();G.choc=.8;e.o.forEach((o,i)=>o&&J.crash(o,i))}})},
  oeufs(b,j){ev({b,picto:'casse',verbe:j?'':'Piétine les œufs !',tient:j?0:5.2,voies:tous('casse'),cree(e){e.o=tous(0).map((_,i)=>J.fruit(defil(b),i,J.oeuf))},action(e){SON.jus(.6);son(1900,.05,.12,'square',0,900);G.choc=.4;e.o.forEach((o,i)=>J.crash(o,i,.4))}})},
  rouleau(b){ev({b,picto:'saute',verbe:'Saute le rouleau !',voies:tous('saute'),cree(e){const g=new T.Group(),l=J.x0*2-1.5,r=.42,c=objet(new T.CylinderGeometry(r,r,l,40),J.mRoul);c.userData.propre=1;const a=new T.Group();a.add(c);for(const s of[-1,1]){const m=objet(new T.SphereGeometry(.2,20,14),J.mManche,0,s*(l/2+.32),0);m.scale.y=1.7;m.userData.propre=1;a.add(m);const k=objet(new T.CylinderGeometry(.09,.09,.3,14),J.inox,0,s*(l/2+.05),0);k.userData.propre=1;a.add(k)}a.rotation.z=Math.PI/2;const p=new T.Group();p.add(a);p.position.y=r;g.add(p);const o=pose(g,defil(b),0,o=>{p.rotation.x=(G.D-o.d)*.7;/* il roule un peu plus vite que le tapis */const k=clamp((o.d-G.D)/8);g.position.z-=k*k*3})},action(){SON.saut();vent(.6,.2,160,0,.8,'lowpass')}})},
  herisson(b,i){const A=tous('casse').map((a,k)=>k===i?'bouge':a);ev({b,picto:'bouge',verbe:'Pas le hérisson !',sous:'Change de côté, écrase à côté',voies:A,cree(e){const d=defil(b),g=new T.Group(),H=new T.Group();const q=objet(J.gPiq,J.mPiq),co=objet(new T.SphereGeometry(.6,28,20),J.mPoil,0,.36,.05);co.scale.set(.95,.66,1.32);const mu=objet(new T.ConeGeometry(.24,.6,20),J.mPoil,0,.34,1.02);mu.rotation.x=Math.PI/2+.12;const ne=objet(new T.SphereGeometry(.085,14,10),J.mSombre,0,.32,1.34);H.add(q,co,mu,ne);
        for(const s of[-1,1]){H.add(objet(new T.SphereGeometry(.06,12,10),J.mSombre,s*.17,.5,.93));const o=objet(new T.SphereGeometry(.13,14,10),J.mPoil,s*.33,.62,.68);o.scale.z=.45;H.add(o);for(const z of[.45,-.5]){const p=objet(new T.SphereGeometry(.12,10,8),J.mPoil,s*.42,.06,z);p.name='p';p.userData.z=z;p.userData.f=s*z>0?0:Math.PI;H.add(p)}}
        H.children.forEach(c=>{if(c!==q)c.userData.propre=1});const k=Math.min(V.LV*.36,1.12);H.scale.setScalar(k);g.add(H);pose(g,d,voie(i),()=>{H.rotation.y=Math.sin(G.beat*1.4)*.3;H.children.forEach(c=>{if(c.name==='p')c.position.z=c.userData.z+Math.sin(G.beat*TAU+c.userData.f)*.13});H.position.y=Math.abs(Math.sin(G.beat*TAU))*.04});
        e.o=A.map((a,k)=>k!==i&&J.fruit(d,k,un(J.F)))},action(e){SON.jus(.8);son(1400,.12,.1,'sine',.1,2100);G.choc=.5;e.o.forEach((o,k)=>o&&J.crash(o,k))}})},
  image(){this.bande.defile()},
  /* fanfare de marché : tuba, banjo, claquettes */
  musique(s,m,a,d,lv){const A=[[43,55,59,62],[43,55,59,62],[48,55,60,64],[50,54,60,62]][m&3],R=[[74,,71,,67,,71,,74,,76,74,71,,,],[74,,71,,67,,71,,69,,71,69,67,,,],[76,,72,,67,,72,,76,,79,76,72,,,],[78,,74,,69,,72,,74,,72,,69,,66,]][m&3];
    if(s===0||s===8)INS.basse(a,A[0]-(s?5:0),d*2.6,.6);if(s%4===2)for(const n of A.slice(1))osc(mus,a,HZ(n+12),.13,.075,'triangle',null,1);if(s===0||s===8)INS.pied(a,.75);if(s===4||s===12)INS.caisse(a,.3);if(s%2===0)souf(mus,a,.03,.12,s%4?3600:2400,3);
    if((m&7)>1&&R[s])INS.bois(a,R[s],.2);if(lv>3&&s%2&&(m&1))INS.char(a,.06)}});
