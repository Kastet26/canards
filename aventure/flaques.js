/* Saute-flaques : une rue pavée après l'orage. Flaques où sauter, caniveau à enjamber, bouches d'égout à éviter, feuilles à shooter. */
'use strict';
jeu('flaques',{nom:'Saute-flaques',mot:'La rue pavée défile après l’orage : saute à pieds joints dans les flaques, enjambe le caniveau, évite les bouches d’égout.',
  regles:['Chacun se place dans sa case en pointillé, face au haut de l’image.','Le décor avance vers vous : on agit au moment où l’obstacle arrive dans la case, sous les pieds.','Flaque : saute dedans. Caniveau : saute par-dessus. Trou : change de côté. Feuilles : un grand coup de pied.','Cinq niveaux, environ quatre minutes, puis une nouvelle partie repart toute seule.'],
  bpm:84,pas:1.75,fin:'Trempés, mais bravo !',compteur:metres,finTxt:()=>'Vous avez parcouru '+metres()+' de rue. Nouvelle partie dans un instant.',
  niveaux:[
    {titre:'Saute dans les flaques !',txt:'Quand la flaque arrive dans ta case, saute dedans à pieds joints.',picto:'plouf',n:7},
    {titre:'Enjambe le caniveau !',txt:'Une rigole traverse la rue : saute par-dessus sans mouiller tes pieds.',picto:'saute',n:8},
    {titre:'Attention aux trous !',txt:'Une bouche d’égout est ouverte : passe vite dans un couloir libre.',picto:'bouge',n:9},
    {titre:'Shoote dans les feuilles !',txt:'Un tas de feuilles mortes arrive : donne un grand coup de pied dedans.',picto:'shoote',n:9},
    {titre:'Tout à la suite !',txt:'Flaques, caniveaux, trous et feuilles s’enchaînent plus vite.',picto:'plouf',n:11}],

  monte(){const n=1024,tx=this.tx={};
    /* pavés : dessus bombé, joints creux et mouillés */
    {const w=nuage(n,8,4,.5,3),C=cellules(n,12,12,.22,.16,4,1,w,.004),g=nuage(n,32,4,.6,9),h=new Float32Array(n*n);
      for(let k=0;k<h.length;k++){const b=lisse(C.B[k]*2.6);h[k]=b*5.5+g[k]*.55*b+C.P[C.I[k]][2]*1.2*b}
      const [a,b,c,j,m]=pal('#4d4a49','#6d6862','#3d4149','#15120f','#2b3019'),o=[0,0,0];
      this.pave=varie(matStd(matiere({n,h,force:1.1,col(k,x,y,q){const p=C.P[C.I[k]],e=lisse(C.B[k]*3.4);mel(p[3]<.5?a:c,b,p[2]*.9+g[k]*.35,o);mel(g[k]>.15?m:j,o,e,q)},rug:k=>lerp(.16,.4+g[k]*.25,lisse(C.B[k]*2.5))}),{envMapIntensity:.7,normalScale:new T.Vector2(1.1,1.1)}),.34,.11)}
    /* dalles de trottoir et granit de bordure */
    {const m=512,g=nuage(m,8,6,.6,21),C=rectangles(m,2,4,6),h=new Float32Array(m*m),[a,b,j]=pal('#5c5953','#77726a','#23201c'),o=[0,0,0];for(let k=0;k<h.length;k++)h[k]=lisse(C.B[k]*30)*3+g[k]*.7;
      this.dalle=varie(matStd(matiere({n:m,h,force:1,col(k,x,y,q){mel(a,b,C.P[C.I[k]][2]+g[k]*.5,o);mel(j,o,lisse(C.B[k]*34),q)},rug:k=>.45+g[k]*.3}),{envMapIntensity:.6}),.25,.2);
      const f=nuage(m,32,4,.75,31);this.granit=matStd(matiere({n:m,h:f,force:.8,col(k,x,y,q){mel([92,89,86],[142,138,132],f[k]*.7+.5,q)},rug:k=>.65}),{envMapIntensity:.4})}
    this.ch=sol(this.pave,5);
    eclaire({ciel:0xcfe0f5,sol:0x5a4c40,hemi:.5,soleil:0xffd9a6,force:2.3,pos:[-9,14,-6],env:ciel({haut:'#4f86c6',bas:'#f3d9b4',sol:'#4b4640',dens:.5,soleil:[.3,.32,.12,'#ffe2a8']})});
    /* ce que reflètent les flaques : un coin de ciel entre les toits */
    this.reflet=peinte(1024,1024,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#2f6fbd');g.addColorStop(.6,'#7fb1e2');g.addColorStop(1,'#f0cda0');c.fillStyle=g;c.fillRect(0,0,w,h);const F=nuage(512,3,6,.55,12),d=c.getImageData(0,0,w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=F[(y>>1)*512+(x>>1)],a=lisse((f*.8+.04)*2.4),s=.84+.16*lisse(F[((y+26>>1)%512)*512+((x+26>>1)%512)]*.9+.5),p=(y*w+x)*4;d.data[p]=lerp(d.data[p],255*s,a);d.data[p+1]=lerp(d.data[p+1],246*s,a);d.data[p+2]=lerp(d.data[p+2],236*s,a)}c.putImageData(d,0,0);
      for(const s of[0,1]){c.save();if(s){c.translate(w,0);c.scale(-1,1)}let y=0;const r=graine(5+s);while(y<h){const l=70+r()*110,e=70+r()*70;c.fillStyle=un(['#5d5a5e','#6b625c','#4d525c']);c.fillRect(0,y,e,l+1);c.fillStyle='rgba(20,18,20,.55)';c.fillRect(e-7,y,7,l+1);c.fillStyle='#a0583c';for(let k=0;k<3;k++)c.fillRect(e-4,y+18+k*22,20,12);y+=l}c.restore()}});
    this.temps={value:0};
    const eau=`varying vec2 u;varying vec3 w;uniform float t,ag,a;uniform sampler2D ref;uniform vec2 r;
      vec2 hh(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
      vec2 gouttes(vec2 p,float f){vec2 c=floor(p*f),s=vec2(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=c+vec2(i,j),q=hh(g);float T=t*.7+q.x*7.;float ph=fract(T);q=hh(g+floor(T)*3.1);if(q.y>.55)continue;vec2 d=p*f-g-q;float l=length(d)+1e-4,R=ph*1.1;s+=d/l*sin((l-R)*26.)*exp(-abs(l-R)*9.)*(1.-ph);}return s;}
      vec2 onde(vec2 p){return vec2(sin(p.x*3.1+t*1.3+sin(p.y*2.3+t)),cos(p.y*3.7-t*1.1+sin(p.x*1.9-t*.7)))*.012;}
      vec3 miroir(vec2 n){vec3 V=normalize(cameraPosition-w),N=normalize(vec3(n.x,1.,n.y)),q=reflect(-V,N);vec2 k=q.xz/q.y;vec2 u=vec2(.5)+vec2(k.x,-k.y)*.62+vec2(w.x,-w.z)*.075;return texture2D(ref,abs(fract(u*.5)*2.-1.)).rgb;}`;
    const vs='varying vec2 u;varying vec3 w;void main(){u=uv*2.-1.;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',fs2='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
    this.eau=(forme)=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:this.temps,ag:{value:9},a:{value:1},ref:{value:this.reflet},f:{value:forme},r:{value:new T.Vector2}},vertexShader:vs,
      fragmentShader:eau+`uniform sampler2D f;void main(){float h=texture2D(f,u*.5+.5).r,e=smoothstep(.36,.5,h);if(h<.3)discard;float l=length(u);vec2 n=onde(w.xz)+gouttes(w.xz,1.15)*.05;
        n+=u/(l+.01)*sin((l-ag*1.3)*30.)*exp(-abs(l-ag*1.3)*7.)*.3*exp(-ag*2.2)*step(ag,3.);
        vec3 c=miroir(n);float br=smoothstep(.5,.56,h);c=mix(vec3(.03,.028,.026),c,.22+.78*br);c+=vec3(1.,.9,.72)*smoothstep(.43,.5,h)*(1.-smoothstep(.5,.56,h))*.10;
        gl_FragColor=vec4(c,mix(smoothstep(.3,.42,h)*.62,.97,e)*a);${fs2}}`});
    this.courant=new T.ShaderMaterial({uniforms:{t:this.temps,ag:{value:9},a:{value:1},ref:{value:this.reflet},r:{value:new T.Vector2}},vertexShader:vs,
      fragmentShader:eau+`void main(){vec2 p=vec2(w.x*.9-t*2.6,u.y*1.6);vec2 n=vec2(sin(p.x*2.3+sin(p.y*3.+t*2.)*1.3),cos(p.x*3.7+p.y*4.))*.07+vec2(sin(p.x*7.1+p.y*5.),cos(p.x*9.3-p.y*7.))*.035;
        vec3 c=miroir(n)*.55+vec3(.02,.035,.03);float ec=smoothstep(.72,1.,sin(p.x*1.7+sin(p.x*.6)*2.+u.y*3.)*.5+.5)*smoothstep(.55,.95,abs(u.y));c=mix(c,vec3(.8,.85,.86),ec*.6);c*=.55+.45*smoothstep(1.,.7,abs(u.y));gl_FragColor=vec4(c,1.);${fs2}}`});
    /* quelques contours de flaques, réutilisés */
    this.formes=Array.from({length:7},(_,s)=>{const N=192,F=nuage(N,3,4,.5,60+s),t=new T.DataTexture(Uint8Array.from({length:N*N*4},(_,i)=>{const k=i>>2,x=(k%N)/N*2-1,y=(k/N|0)/N*2-1;return clamp(1.02-Math.pow(Math.hypot(x,y),1.6)+F[k]*.34*(1-Math.hypot(x,y)*.4)-Math.max(0,Math.hypot(x,y)-.86)*4)*.99*255|0}),N,N);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t});
    this.plan=new T.PlaneGeometry(2,2);this.plan.rotateX(-Math.PI/2);
    this.gGoutte=new T.SphereGeometry(1,8,6);this.mGoutte=new T.MeshStandardMaterial({color:0xcfe2ee,roughness:.05,metalness:.1,transparent:true,opacity:.75,envMapIntensity:1.6});
    /* feuilles mortes */
    {const P=[[0,-1],[.12,-.55],[.55,-.62],[.42,-.3],[.95,-.02],[.6,.12],[.66,.45],[.32,.36],[0,1],[-.32,.36],[-.66,.45],[-.6,.12],[-.95,-.02],[-.42,-.3],[-.55,-.62],[-.12,-.55]];this.gFeuille=new T.ShapeGeometry(forme(P));const p=this.gFeuille.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,(Math.abs(p.getX(i))**1.5+p.getY(i)**2)*.22);this.gFeuille.computeVertexNormals();
      this.mFeuille=new T.MeshStandardMaterial({color:0xffffff,roughness:.6,side:T.DoubleSide,envMapIntensity:.5});this.cFeuille=[0x8f3d12,0xb5651a,0xa8841c,0x6e2c10,0x7c5416,0x86230f,0x5a4a1c]}
    this.mFonte=new T.MeshStandardMaterial({map:peinte(512,512,(c,w)=>{c.fillStyle='#3c3d40';c.fillRect(0,0,w,w);c.translate(256,256);for(let r=40;r<250;r+=34)for(let a=0;a<r/7|0;a++){c.save();c.rotate(a/(r/7|0)*TAU);c.fillStyle=a%2?'#54565a':'#26272a';c.fillRect(r-11,-r*.055-3,22,r*.11);c.restore()}c.strokeStyle='#6a6c70';c.lineWidth=9;c.beginPath();c.arc(0,0,248,0,TAU);c.stroke()}),roughness:.45,metalness:.75});
    this.mPuits=new T.MeshBasicMaterial({toneMapped:true,map:peinte(512,512,(c,w)=>{c.fillStyle='#000';c.fillRect(0,0,w,w);c.translate(256,256);for(let k=0;k<26;k++){const r=256-k*6.2,l=Math.max(0,46-k*2.1);c.fillStyle=`rgb(${l+6},${l+3},${l})`;c.beginPath();c.arc(0,k*2.4,r,0,TAU);c.fill();if(k%4===3){c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=2;c.stroke()}}
      c.fillStyle='#020304';c.beginPath();c.arc(0,64,98,0,TAU);c.fill();c.strokeStyle='#8a8378';c.lineCap='round';for(let k=0;k<5;k++){c.globalAlpha=1-k*.19;c.lineWidth=11-k*1.6;const e=62-k*8,y=-222+k*31;c.beginPath();c.moveTo(-e,y);c.lineTo(-e,y+12);c.lineTo(e,y+12);c.lineTo(e,y);c.stroke()}})});
    this.mCone=new T.MeshStandardMaterial({color:0xf0531a,roughness:.5});this.mBlanc=new T.MeshStandardMaterial({color:0xf2f0ea,roughness:.55});
    this.mBois=new T.MeshStandardMaterial({color:0x7a4a28,roughness:.6});this.mFer=new T.MeshStandardMaterial({color:0x1f3a34,roughness:.4,metalness:.5});this.mTerre=new T.MeshStandardMaterial({color:0x3b2a1c,roughness:1});this.mFeuil=[0x3f6b2c,0x55813a,0x2f5626].map(c=>new T.MeshStandardMaterial({color:c,roughness:.7}))},

  cases:{couleur:0xfff1cf,force:.9,large:.16,usure:1.2},
  vide(x,d){return this.vides.some(v=>v.w?Math.abs(d-v.d)<v.w/2:((x-v.x)/v.rx)**2+((d-v.d)/v.rz)**2<1)},
  debut(){this.bords();G.ecume=0;this.vides=[]},
  /* trottoirs : seulement s'il reste de la place à côté des couloirs */
  bords(){if(this.gB){sc.remove(this.gB);libere(this.gB)}const g=this.gB=new T.Group(),x0=this.x0=V.n*V.LV/2+.3;this.dv=[];for(const s of[-1,1]){const l=12;const d=new T.Mesh(new T.PlaneGeometry(l,30),this.dalle);d.userData.propre=1;d.rotation.x=-Math.PI/2;d.position.set(s*(x0+.45+l/2),.32,0);d.receiveShadow=true;const u=d.geometry.attributes.uv,p=d.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/4,p.getY(i)/4);g.add(d)}sc.add(g);
    for(let k=0;k<22;k++)for(const s of[-1,1]){const b=objet(new T.BoxGeometry(.46,.36,1.72),this.granit,s*(x0+.22),.16,0);b.userData.propre=1;g.add(b);this.dv.push([b,k])}},
  taille(){this.bords()},
  flaque(e,i,r){const m=new T.Mesh(this.plan,this.eau(un(this.formes)));m.userData.propre=0;m.scale.set(r,1,r*rnd(.92,.74));m.rotation.y=0;m.position.y=.025;m.renderOrder=1;const o=pose(m,defil(e.b),voie(i)+rnd(.15,-.15));this.vides.push({x:o.x,d:o.d,rx:m.scale.x*.66,rz:m.scale.z*.66});return o},
  decor(d){/* flaques de décor, feuilles isolées, mobilier des trottoirs */
    if(Math.random()<.5){const n=ent(3)+1,g=new T.InstancedMesh(this.gFeuille,this.mFeuille,n);for(let i=0;i<n;i++){_e.set(-Math.PI/2+rnd(.3,-.3),0,rnd(TAU));g.setMatrixAt(i,_m.compose(_p.set(rnd(V.W/2,-V.W/2),.06,rnd()),_q.setFromEuler(_e),_s.setScalar(rnd(.17,.1))));g.setColorAt(i,_c.set(un(this.cFeuille)))}g.castShadow=true;g.frustumCulled=false;pose(g,d);if(Math.random()<.4)g.position.y=.3}
    const place=V.WH/2-this.x0;if(place<1.1||d<(this.prochain||-99)&&d>0)return;if(d<=-6)this.prochain=-99;if(Math.random()<.45){const s=un([-1,1]),x=s*(this.x0+.7+Math.min(place*.45,1.4)),g=new T.Group();g.position.y=.32;const q=ent(3);
      if(q===0){/* table de bistrot et ses chaises */g.add(objet(new T.CylinderGeometry(.62,.62,.06,40),this.mBlanc,0,1.5,0),objet(new T.CylinderGeometry(.05,.05,1.5,10),this.mFer,0,.75,0));g.add(objet(new T.CylinderGeometry(.11,.08,.13,18),this.mBlanc,.2,1.6,.1),objet(new T.CylinderGeometry(.2,.2,.02,24),this.mBlanc,.2,1.54,.1));
        for(const a of[.6,3.5]){const c=new T.Group();c.add(objet(new T.CylinderGeometry(.42,.4,.07,28),this.mBois,0,.9,0));const t=objet(new T.TorusGeometry(.42,.045,8,24,Math.PI),this.mFer,0,.95,-.1);t.rotation.x=-Math.PI/2+.7;c.add(t);c.position.set(Math.cos(a)*1.05,0,Math.sin(a)*1.05);c.rotation.y=-a-Math.PI/2;g.add(c)}}
      else if(q===1){/* bac à fleurs */g.add(objet(new T.BoxGeometry(1.1,.8,1.1),this.mFer,0,.4,0),objet(new T.BoxGeometry(.98,.05,.98),this.mTerre,0,.8,0));for(let i=0;i<34;i++){const a=rnd(TAU),r=rnd(.6),b=objet(new T.IcosahedronGeometry(rnd(.2,.1),1),un(this.mFeuil),Math.cos(a)*r,.9+rnd(.5),Math.sin(a)*r);b.userData.propre=1;g.add(b)}for(let i=0;i<14;i++){const a=rnd(TAU),r=rnd(.55),f=objet(new T.IcosahedronGeometry(.08,1),i%3?this.mCone:this.mBlanc,Math.cos(a)*r,1.42+rnd(.1),Math.sin(a)*r);f.userData.propre=1;g.add(f)}}
      else{/* parapluie oublié, ouvert */const c=un([0xb8232f,0x1f4f8f,0xe0a526]),geo=new T.ConeGeometry(1,.42,8,1,true),m=new T.MeshStandardMaterial({color:c,roughness:.45,side:T.DoubleSide,flatShading:true});const p=objet(geo,m,0,.5,0);p.userData.propre=2;p.rotation.set(.3,rnd(TAU),.25);p.add(objet(new T.SphereGeometry(.05,8,6),this.mFer,0,.24,0));g.add(p)}
      pose(g,d,x);this.prochain=d+4}},
  motifs:[
    {niv:1,p:2,f(b,lv){J.sauteFlaque(b);if(lv>1){J.sauteFlaque(b+2)}return 4}},
    {niv:1,p:1.2,min:2,f(b,lv){/* une grande flaque d'un côté, l'autre ensuite */const i=ent(V.n);J.sauteFlaque(b,[i]);J.sauteFlaque(b+2,[(i+1)%V.n]);return 4}},
    {niv:2,p:2,f(b,lv){J.caniveau(b);if(lv>3)J.sauteFlaque(b+2);return 4}},
    {niv:3,p:2,min:2,f(b,lv){const i=ent(V.n),L=[i];if(V.n>2&&lv>3)L.push((i+1+ent(V.n-1))%V.n);J.trou(b+1,L);if(lv>3)J.sauteFlaque(b+3,[...Array(V.n).keys()].filter(k=>!L.includes(k)));return lv>3?6:5}},
    {niv:4,p:2,f(b,lv){J.tas(b);if(lv>4)J.caniveau(b+2);return 4}},
    {niv:5,p:1.6,f(b){for(let j=0;j<4;j++)J.sauteFlaque(b+j*2);return 9}}],
  sauteFlaque(b,L){const A=tous(null).map((_,i)=>!L||L.includes(i)?'plouf':null),r=Math.min(V.LV*.62,2.35);
    ev({b,picto:'plouf',verbe:'Saute dedans !',voies:A,cree(e){e.f=A.map((a,i)=>a&&J.flaque(e,i,r*rnd(1.04,.9)))},
      action(e){SON.plouf();G.choc=.5;e.f.forEach((o,i)=>{if(!o)return;const u=o.obj.material.uniforms;u.ag.value=0;o.maj=(o,dt)=>{u.ag.value+=dt};J.eclabousse(voie(i),1)})}})},
  eclabousse(x,k){gerbe({geo:this.gGoutte,mat:this.mGoutte,n:230*k|0,x,ray:1,v:[1,5.4],vy:[2,7],t:[.014,.045],eau:1,vie:1.5,ombre:false});gerbe({geo:this.gGoutte,mat:this.mGoutte,n:34*k|0,x,ray:1.1,v:[2,4.4],vy:[1.5,4],t:[.045,.08],eau:1,vie:1.2,ombre:false})},
  caniveau(b){ev({b,picto:'saute',verbe:'Saute par-dessus !',voies:tous('saute'),cree(e){const g=new T.Group(),l=J.x0*2,w=1.25,m=new T.Mesh(new T.PlaneGeometry(l,w),J.courant);m.rotation.x=-Math.PI/2;m.position.y=.03;g.add(m);m.userData.propre=1;
        for(const s of[-1,1])for(let x=-l/2;x<l/2;x+=1.3){const c=objet(new T.BoxGeometry(1.27,.16,.34),J.granit,x+.65,.03,s*(w/2+.15));c.rotation.y=rnd(.012,-.012);c.userData.propre=1;g.add(c)}
        /* un bateau en papier emporté par l'eau */
        const bat=new T.Group(),M=J.mBlanc,c=new T.Shape();c.moveTo(-.42,.0);c.lineTo(.42,0);c.lineTo(.26,-.0);const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute([-.5,.22,0,0,.02,.16,.5,.22,0, -.5,.22,0,0,.02,-.16,.5,.22,0, -.5,.22,0,0,.24,.2,.5,.22,0, 0,.24,.2,0,.02,.0,.5,.22,0, -.5,.22,0,0,.24,-.2,.5,.22,0, -.2,.1,.02,.2,.1,.02,0,.62,0, -.2,.1,-.02,.2,.1,-.02,0,.62,0],3));q.computeVertexNormals();const pm=J.mPapier=J.mPapier||new T.MeshStandardMaterial({color:0xfbfaf4,roughness:.8,side:T.DoubleSide});const pb=objet(q,pm);pb.userData.propre=1;bat.add(pb);bat.scale.setScalar(1.15);bat.position.y=.06;g.add(bat);
        const x0=rnd(-1,-5);J.vides.push({d:defil(b),w:w+.5});e.o=pose(g,defil(b),0,(o)=>{bat.position.x=x0+(G.beat-b+6)*.95;bat.rotation.y=Math.sin(G.clock*2)*.3;bat.rotation.z=Math.sin(G.clock*3)*.1})},action(){SON.saut()}})},
  trou(b,L){const A=tous('ok').map((a,i)=>L.includes(i)?'bouge':a);ev({b,picto:'bouge',verbe:'Change de côté !',sous:'Trou !',voies:A,cree(e){for(const i of L){const g=new T.Group(),r=Math.min(V.LV*.36,1.15);
        const p=new T.Mesh(new T.CircleGeometry(r,56),J.mPuits);p.rotation.x=-Math.PI/2;p.position.y=.035;p.userData.propre=1;g.add(p);const an=objet(new T.TorusGeometry(r+.09,.1,10,64),J.mFonte,0,.03,0);an.rotation.x=-Math.PI/2;an.scale.z=.7;an.userData.propre=1;g.add(an);
        const c=objet(new T.CylinderGeometry(r*.98,r*.98,.1,56),J.mFonte,r*.9*(i?-1:1),.14,-r*1.75);c.rotation.z=.05;c.userData.propre=1;g.add(c);
        for(const s of[-1,1]){const k=new T.Group(),x=s*Math.min(r+.35,V.LV*.44);k.add(objet(new T.BoxGeometry(.5,.05,.5),J.mCone,0,.05,0),objet(new T.CylinderGeometry(.05,.2,.75,24),J.mCone,0,.42,0),objet(new T.CylinderGeometry(.105,.145,.2,24),J.mBlanc,0,.46,0));k.children.forEach(q=>q.userData.propre=1);k.position.set(x,0,-r*.75);k.rotation.y=rnd(1);g.add(k)}
        pose(g,defil(b),voie(i));J.vides.push({x:voie(i),d:defil(b),rx:r+.3,rz:r+.2})}},action(){vent(.7,.12,300,0,2,'bandpass',900,.2)}})},
  tas(b){ev({b,picto:'shoote',verbe:'Shoote dedans !',voies:tous('shoote'),cree(e){e.t=[];for(let i=0;i<V.n;i++){const n=210,g=new T.InstancedMesh(J.gFeuille,J.mFeuille,n),r=Math.min(V.LV*.44,1.55);for(let k=0;k<n;k++){const a=rnd(TAU),q=Math.sqrt(rnd()),h=(1-q*q)*.55;_e.set(-Math.PI/2+rnd(.8,-.8),rnd(.8,-.8),rnd(TAU));g.setMatrixAt(k,_m.compose(_p.set(Math.cos(a)*q*r,.07+rnd(h),Math.sin(a)*q*r*.75),_q.setFromEuler(_e),_s.setScalar(rnd(.27,.16))));g.setColorAt(k,_c.set(un(J.cFeuille)))}g.castShadow=g.receiveShadow=true;g.frustumCulled=false;e.t.push(pose(g,defil(b),voie(i)))}},
      action(e){SON.feuilles();e.t.forEach((o,i)=>{jette(o);gerbe({geo:J.gFeuille,mat:J.mFeuille,cols:J.cFeuille,n:190,x:voie(i),y:.2,ray:1.3,v:[.8,5],vy:[2.5,8],t:[.15,.26],g:7,frein:1.5,plane:1,plat:1,vie:4.5,fond:.8,y0:.06,angle:[Math.PI*.95,Math.PI*2.05]})})}})},
  image(dt){this.temps.value+=dt;this.vides=this.vides.filter(v=>v.d>G.D-5);this.ch.defile();this.dalle.map.offset.y=(G.D-V.zP)/4;for(const[b,k]of this.dv)b.position.z=((k*1.76+G.D)%38.72+38.72)%38.72-22},
  /* accordéon et contrebasse, valse à quatre temps légère */
  musique(s,m,a,d,lv){const A=[[45,57,60,64],[50,57,62,65],[43,55,59,65],[48,55,60,64]][m>>1&3],q=[[76,,,74,,,72,,,,71,,72,,,],[74,,,72,,,69,,,,,,,,,,],[71,,,72,,,74,,,,77,,74,,,],[72,,,,,,67,,,,69,,71,,,]][m&3];
    if(s%8===0)INS.basse(a,A[0]-(s?5:0),d*3,.5);if(s%4===2)for(const n of A.slice(1))INS.corde(a,n,.1,.16);if(s%8===4)INS.caisse(a,.2);if(s%2===0)INS.char(a,s%4?.09:.05);if(s===0||s===8)INS.pied(a,.55);
    if((m&7)>1&&q[s]){osc(mus,a,HZ(q[s]),d*2.4,.09,'sawtooth',null,1);osc(mus,a,HZ(q[s])*1.006,d*2.4,.07,'square',null,1)}}});
