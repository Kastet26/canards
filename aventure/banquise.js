/* La banquise : de grandes plaques de glace défilent au-dessus d'une eau noire et bleue.
   Crevasses à sauter, trous de phoque à éviter, glace fendue à casser du talon, ombre de l'orque : plus personne ne bouge. */
'use strict';
jeu('banquise',{nom:'La banquise',mot:'La glace défile et se casse : saute les crevasses, brise la glace fendue à coups de talon, et plus un geste quand l’orque passe dessous.',
  regles:['Chacun se place dans sa case en pointillé, face au haut de l’image.','Crevasse : saute par-dessus. Glace fendue : tape du talon pour la casser. Trou d’eau : change de côté.','Quand l’ombre de l’orque glisse sous la glace, le décor s’arrête : ne bouge plus du tout.','Cinq niveaux, environ quatre minutes, puis une nouvelle partie repart toute seule.'],
  bpm:80,pas:1.75,fin:'Terre ferme !',compteur:metres,finTxt:()=>'Vous avez traversé '+metres()+' de banquise. Nouvelle partie dans un instant.',
  niveaux:[
    {titre:'Saute les crevasses !',txt:'La glace s’ouvre sur l’eau : quand la crevasse arrive dans ta case, saute de l’autre côté.',picto:'saute',n:7},
    {titre:'Casse la glace !',txt:'Une plaque fendue arrive sous tes pieds : un grand coup de talon dessus.',picto:'casse',n:8},
    {titre:'Évite les trous d’eau !',txt:'Un phoque a percé la glace : passe vite dans un couloir libre.',picto:'bouge',n:9},
    {titre:'L’orque est là !',txt:'Quand son ombre glisse sous la glace, ne bouge plus et ne parle plus.',picto:'statue',n:9},
    {titre:'La débâcle !',txt:'Tout craque en même temps : enchaîne les sauts et les coups de talon.',picto:'casse',n:11}],
  monte(){const n=1024;this.temps={value:0};this.orq={value:new T.Vector4(0,0,0,0)};
    /* neige tassée et glace vive, avec de fines fractures bleues */
    {const a=nuage(n,4,6,.55,2),b=nuage(n,14,5,.6,8),w=nuage(n,5,4,.5,3),C=cellules(n,5,5,.95,.95,12,0,w,.05),D=cellules(n,14,14,.95,.95,15,0,w,.03),h=new Float32Array(n*n),gl=new Float32Array(n*n);
      for(let k=0;k<h.length;k++){gl[k]=lisse((a[k]+.05)*3.2);h[k]=lerp(b[k]*2.4+a[k]*5,a[k]*1.2+Math.min(C.B[k]*14,1)*.8,gl[k])}
      const neige=[238,244,250],ombre=[196,214,232],vive=[120,176,206],prof=[62,128,170],o=[0,0,0],q=[0,0,0];
      this.glace=varie(matStd(matiere({n,h,force:1.25,col(k,x,y,s){mel(ombre,neige,b[k]*.7+.6,o);mel(prof,vive,b[k]*.6+.55+D.P[D.I[k]][2]*.25,q);const f=Math.max(1-C.B[k]*18,(1-D.B[k]*22)*.55,0);q[0]+=f*95;q[1]+=f*70;q[2]+=f*52;mel(o,q,gl[k]*.86,s)},rug:k=>lerp(.8,.14+b[k]*.12,gl[k])}),{envMapIntensity:.75}),.12,.09);
      const m=this.glace,av=m.onBeforeCompile;m.onBeforeCompile=s=>{av(s);s.uniforms.orq=this.orq;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMo;').replace('#include <project_vertex>','#include <project_vertex>\nvMo=(modelMatrix*vec4(transformed,1.)).xyz;');
        /* l'orque : une grande ombre fuselée qui passe sous la glace */
        s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vMo;uniform vec4 orq;
float corps(vec2 p){float w=.95*sqrt(max(0.,1.-pow(abs(p.y-.35)/3.05,2.)))*smoothstep(-3.1,.6,p.y);float d=abs(p.x)-w;
 vec2 q=vec2(abs(p.x)-.75,p.y-.75);q=vec2(q.x*.78+q.y*.62,-q.x*.62+q.y*.78);d=min(d,length(q*vec2(1.,2.4)-vec2(.55,0.))-.72);
 vec2 k=vec2(abs(p.x)-.5,p.y+2.85+abs(p.x)*.35);d=min(d,length(k*vec2(1.,2.6))-.62);return d;}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
{if(orq.z>.001){vec2 p=vMo.xz-orq.xy;p.x+=sin(p.y*.9+orq.w)*.16;float s=1.-smoothstep(-.3,.24,corps(p*.8));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.004,.035,.075),s*.965*orq.z);}}`)};m.customProgramCacheKey=()=>'glace'}
    this.tranche=new T.MeshStandardMaterial({color:0x4fb4d8,roughness:.18,envMapIntensity:.9,emissive:0x0a4a66,emissiveIntensity:.55});
    eclaire({ciel:0xd6e8ff,sol:0x3a5f78,hemi:.5,soleil:0xffe6c8,force:2.05,pos:[-10,11,-7],env:ciel({haut:'#5d92c9',bas:'#eadfd8',sol:'#7fa4bd',dens:.42,soleil:[.3,.36,.1,'#ffe9c4']})});
    /* océan : houle, reflets, bancs de glace pilée */
    this.mer=new T.Mesh(new T.PlaneGeometry(48,34),ocean(this.temps));this.mer.rotation.x=-Math.PI/2;this.mer.position.y=-.95;sc.add(this.mer);
    /* glace fendue : translucide, étoile de fissures */
    this.mFendue=new T.MeshStandardMaterial({map:peinte(512,512,(c,w)=>{const g=c.createRadialGradient(256,256,20,256,256,260);g.addColorStop(0,'#bfe8f6');g.addColorStop(1,'#6fbcd8');c.fillStyle=g;c.fillRect(0,0,w,w);const r=graine(4);c.lineCap='round';
      const fis=(x,y,a,l,e)=>{c.lineWidth=e;c.beginPath();c.moveTo(x,y);const n=5+l/22|0;for(let i=0;i<n;i++){a+=(r()-.5)*.75;x+=Math.cos(a)*l/n;y+=Math.sin(a)*l/n;c.lineTo(x,y);if(r()<.4&&e>1.5)fisl.push([x,y,a+(r()<.5?.8:-.8),l*.45,e*.55])}c.stroke()};let fisl=[];for(let k=0;k<11;k++)fisl.push([256,256,k/11*TAU+r()*.4,300,6]);
      for(let i=0;i<fisl.length&&i<150;i++){c.strokeStyle='rgba(255,255,255,.95)';fis(...fisl[i])}for(let R=50;R<250;R+=58){c.lineWidth=3;c.strokeStyle='rgba(255,255,255,.8)';c.beginPath();for(let a=0;a<=TAU+.01;a+=TAU/16){const q=R+(r()-.5)*24;c.lineTo(256+Math.cos(a)*q,256+Math.sin(a)*q)}c.stroke()}}),transparent:true,opacity:.86,roughness:.08,envMapIntensity:1.1,emissive:0x1a5a72,emissiveIntensity:.35});
    this.gEclat=(()=>{const g=new T.ExtrudeGeometry(forme([[-.5,-.4],[.45,-.5],[.6,.2],[.05,.6],[-.55,.3]]),{depth:.22,bevelEnabled:false});g.translate(0,0,-.11);return g})();this.mEclat=new T.MeshStandardMaterial({color:0xbfe9f7,roughness:.08,transparent:true,opacity:.88,envMapIntensity:1.4,emissive:0x1c5d78,emissiveIntensity:.3});
    this.gGoutte=new T.SphereGeometry(1,8,6);this.mGoutte=new T.MeshStandardMaterial({color:0xd6ecf6,roughness:.05,transparent:true,opacity:.8,envMapIntensity:1.5});
    this.mNoir=new T.MeshStandardMaterial({color:0x15181c,roughness:.42});this.mVentre=new T.MeshStandardMaterial({color:0xf3f2ec,roughness:.6});this.mBec=new T.MeshStandardMaterial({color:0xe89a2c,roughness:.5});this.mPhoque=new T.MeshStandardMaterial({color:0x6e7378,roughness:.28,envMapIntensity:1.1});this.mOeil=new T.MeshStandardMaterial({color:0x050505,roughness:.05});
    this.mBloc=new T.MeshStandardMaterial({map:this.glace.map,normalMap:this.glace.normalMap,roughness:.5,color:0xf0f8ff})},
  /* bords de la glace à gauche et à droite, visibles si l'image est large */
  /* tirets creusés dans la neige : un bord éclairé, un fond bleu */
  cases:{force:.8,peint(c,w,h){const t=(col,y,a)=>{c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.roundRect(8,y,w-16,h*.5,h*.25);c.fill()};t('#ffffff',h*.36,1);t('#3f8cba',h*.2,1);t('#1f6591',h*.2,.35);c.globalAlpha=.5;c.fillStyle='#7cc3e4';c.beginPath();c.roundRect(20,h*.44,w-40,h*.18,h*.09);c.fill();c.globalAlpha=1}},
  vide(x,d){return this.vides.some(v=>v.w?Math.abs(d-v.d)<v.w/2+.16:G.beat>=v.b&&((x-v.x)/v.rx)**2+((d-v.d)/v.rz)**2<1)},
  debut(){this.vides=[];this.bas=-14;this.prec=null;this.trous=[];this.fin2=0;this.orques=[];this.orq.value.z=0;this.lar=Math.max(V.WH/2+1,8)},
  bord(){const L=this.lar*2,n=46,r=graine(ent(1e6)),a=r()*9,b=r()*9;return Array.from({length:n+1},(_,i)=>{const x=-L/2+L*i/n;return[x,Math.sin(x*.7+a)*.16+Math.sin(x*1.9+b)*.09+(r()-.5)*.13]})},
  /* une plaque de d0 à d1 : contour ondulé, trous éventuels, tranche turquoise */
  plaque(d0,d1,av,ap,trous){const s=new T.Shape(),o=(d0+d1)/2;av.forEach(([x,y],i)=>i?s.lineTo(x,d0-o+y):s.moveTo(x,d0-o+y));for(let i=ap.length-1;i>=0;i--)s.lineTo(ap[i][0],d1-o+ap[i][1]);s.closePath();
    for(const t of trous)s.holes.push(forme(t.c.map(([x,y])=>[t.x+x*t.r,t.d-o+y*t.r*t.k]),1,1,T.Path));
    const g=new T.ExtrudeGeometry(s,{depth:.5,bevelEnabled:true,bevelThickness:.07,bevelSize:.05,bevelSegments:2,curveSegments:1}),uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/7,(p.getY(i)+o)/7);
    const m=new T.Mesh(g,[this.glace,this.tranche]);m.rotation.x=-Math.PI/2;m.position.y=-.57;m.receiveShadow=m.castShadow=true;m.userData.propre=1;const gr=new T.Group();gr.add(m);const q=pose(gr,o,0,q=>{if(q.d+(d1-d0)/2-G.D<V.zP-V.zB-1.5)q.fini=1});q.marge=99;return q},
  /* la glace est fabriquée d'une crevasse à la suivante, une fois les trous connus */
  coupe(d,w){const av=this.prec||this.bord(),ap=this.bord(),T0=this.trous.filter(t=>t.d>this.bas&&t.d<d);this.trous=this.trous.filter(t=>t.d>=d);this.plaque(this.bas,d-w/2,av,ap,T0);this.bas=d+w/2;this.prec=ap.map(([x,y])=>[x,y+rnd(.1,-.1)])},
  image(dt){this.temps.value+=dt;this.vides=this.vides.filter(v=>v.d>G.D-5);this.mer.material.uniforms.d.value=G.D;
    /* assez de glace devant : on ferme la plaque en cours par une simple fissure quand aucune crevasse n'est prévue */
    const loin=G.D+(V.zP-V.zH)+3;while(this.bas<loin){const c=G.ev.filter(e=>e.crev&&!e.coupe).map(e=>({e,d:defil(e.b)})).filter(c=>c.d>this.bas).sort((a,b)=>a.d-b.d)[0];if(c&&c.d-this.bas<16){c.e.coupe=1;this.coupe(c.d,c.e.crev)}else{let d=this.bas+(c?Math.min(9,(c.d-this.bas)/2):9);for(let k=0;k<4;k++)for(const t of this.trous)if(Math.abs(t.d-d)<2)d=t.d-2.05;this.coupe(d,.07)}}
    let z=0;for(const e of G.ev)if(e.orque){const t=G.beat-e.b+1;if(t>-1.5&&t<e.orque+1){const k=(t+1)/(e.orque+1.6);this.orq.value.set(e.x0+Math.sin(k*5)*.8,lerp(V.zH-4,V.zB+4,k),lisse((t+1.5)*2),G.clock*3.2);z=1}}if(!z)this.orq.value.z*=.9},
  decor(d){if(d<-3||G.ev.some(e=>e.crev&&Math.abs(defil(e.b)-d-.5)<2.2))return;const m=V.W/2-V.n*V.LV/2;
    if(Math.random()<.16){/* manchots au bord */const s=un([-1,1]),x=m>1.2?s*(V.n*V.LV/2+rnd(m-.4,.6)):s*(V.W/2-.35),k=m>1.2?ent(3)+1:1;for(let i=0;i<k;i++)this.manchot(d+rnd(1.2),x+rnd(.7,-.7))}
    if(m>1.5&&Math.random()<.22){const s=un([-1,1]),b=objet(bossele(new T.IcosahedronGeometry(rnd(.75,.3),2),.16,1.5,rnd(9)),this.mBloc,0,.1,0);b.material.flatShading=false;b.scale.y=.75;b.userData.propre=1;const g=new T.Group();g.add(b);pose(g,d,s*(V.n*V.LV/2+rnd(m,.9)))}},
  manchot(d,x){const g=new T.Group(),c=objet(new T.SphereGeometry(.27,24,18),this.mNoir,0,.42,0);c.scale.set(1,1.6,.86);const v=objet(new T.SphereGeometry(.245,20,16),this.mVentre,0,.4,.075);v.scale.set(.86,1.5,.8);const t=objet(new T.SphereGeometry(.17,20,16),this.mNoir,0,.93,.03);const b=objet(new T.ConeGeometry(.05,.22,10),this.mBec,0,.92,.24);b.rotation.x=Math.PI/2;
    g.add(c,v,t,b);for(const s of[-1,1]){const a=objet(new T.SphereGeometry(.2,14,10),this.mNoir,s*.27,.45,0);a.scale.set(.28,1.35,.62);a.rotation.z=s*.35;a.name='aile'+s;g.add(a);const p=objet(new T.SphereGeometry(.1,10,8),this.mBec,s*.12,.05,.14);p.scale.set(.9,.4,1.5);g.add(p)}g.children.forEach(q=>q.userData.propre=1);g.scale.setScalar(1.15);const f=rnd(TAU),a0=rnd(1.2,-1.2);
    pose(g,d,x,()=>{g.rotation.z=Math.sin(G.beat*Math.PI+f)*.13;g.rotation.y=a0+Math.sin(G.beat*.4+f)*.4;for(const s of[-1,1])g.getObjectByName('aile'+s).rotation.z=s*(.35+Math.abs(Math.sin(G.beat*Math.PI+f))*.5)})},
  motifs:[
    {niv:1,p:2,f(b,lv){J.crevasse(b);if(lv>2)J.crevasse(b+2);return lv>2?5:4}},
    {niv:2,p:2.2,f(b,lv){J.fendue(b);if(lv>2)J.crevasse(b+2);return lv>2?5:4}},
    {niv:3,p:1.8,min:2,f(b,lv){const L=[ent(V.n)];if(V.n>2&&lv>3)L.push((L[0]+1+ent(V.n-1))%V.n);J.phoque(b+1,L);return 4}},
    {niv:4,p:1.5,f(b){J.orque(b+1);return 9}},
    {niv:5,p:1.8,f(b){J.crevasse(b);J.fendue(b+2);J.crevasse(b+4);J.fendue(b+6);return 9}}],
  crevasse(b){const w=rnd(1.35,1.1);J.vides.push({d:defil(b),w});ev({b,crev:w,picto:'saute',verbe:'Saute la crevasse !',voies:tous('saute'),action(){SON.saut();vent(.8,.12,500,0,.8,'lowpass',200)}})},
  fendue(b){ev({b,picto:'casse',verbe:'Casse la glace !',voies:tous('casse'),cree(e){e.o=[];const d=defil(b);for(let i=0;i<V.n;i++){const r=Math.min(V.LV*.42,1.45),c=contour(30,.22),t={x:voie(i),d,r,k:.86,c};J.trous.push(t);J.vides.push({x:t.x,d,rx:r,rz:r*.86,b});const g=new T.ShapeGeometry(forme(c,r*1.04,r*.86*1.04)),u=g.attributes.uv,p=g.attributes.position;for(let k=0;k<u.count;k++)u.setXY(k,p.getX(k)/r/2.4+.5,p.getY(k)/r/2.4+.5);const m=new T.Mesh(g,J.mFendue);m.rotation.x=-Math.PI/2;m.position.y=-.06;m.receiveShadow=true;m.userData.propre=1;const q=new T.Group();q.add(m);e.o.push(pose(q,d,t.x))}},
      action(e){SON.glace();SON.plouf(.6);G.choc=1.1;e.o.forEach((o,i)=>{jette(o);gerbe({geo:J.gEclat,mat:J.mEclat,n:46,x:voie(i),y:.05,ray:1.2,v:[.8,4.2],vy:[2,6.5],t:[.18,.62],vie:1.9,rebond:.25});gerbe({geo:J.gGoutte,mat:J.mGoutte,n:110,x:voie(i),ray:.9,v:[1,4.6],vy:[2,6],t:[.015,.05],eau:1,vie:1.4,ombre:false})})}})},
  phoque(b,L){ev({b,picto:'bouge',verbe:'Change de côté !',sous:'Trou d’eau !',voies:tous('ok').map((a,i)=>L.includes(i)?'bouge':a),cree(e){const d=defil(b);for(const i of L){const r=Math.min(V.LV*.4,1.35);J.trous.push({x:voie(i),d,r,k:.95,c:contour(34,.13)});J.vides.push({x:voie(i),d,rx:r+.1,rz:r+.05,b:0});
        const g=new T.Group(),t=objet(new T.SphereGeometry(.44,30,22),J.mPhoque,0,.12,0);t.scale.set(.9,1,1.08);const mu=objet(new T.SphereGeometry(.24,20,14),J.mPhoque,0,.2,.36);mu.scale.set(1.15,.75,.8);const ne=objet(new T.SphereGeometry(.07,12,10),J.mOeil,0,.32,.53);const co=objet(new T.SphereGeometry(.62,28,18),J.mPhoque,0,-.55,-.3);g.add(t,mu,ne,co);for(const s of[-1,1])g.add(objet(new T.SphereGeometry(.085,14,12),J.mOeil,s*.22,.42,.24));g.children.forEach(q=>q.userData.propre=1);const f=rnd(TAU),w=new T.Group();w.add(g);
        pose(w,d,voie(i),()=>{g.position.y=-.32+Math.sin(G.clock*1.6+f)*.13;g.rotation.y=Math.sin(G.clock*.9+f)*.6})}},action(){SON.plouf(.5)}})},
  orque(b){const l=5;gele(b,l);ev({b,orque:l,x0:rnd(1.5,-1.5),reste:l+2,picto:'statue',verbe:'Ne bouge plus !',sous:'L’orque passe dessous…',tient:l-.7,voies:tous('statue'),action(){son(196,2.6,.12,'sine',0,392);son(294,2.2,.08,'sine',.5,175);vent(2.5,.1,200,0,.6,'lowpass')}});
    ev({b:b+l,picto:'bravo',verbe:'C’est reparti !',annonce:.6,action(){SON.gong()}})},
  /* célesta et nappes froides, basse ronde */
  musique(s,m,a,d,lv){const A=[[45,64,69,72],[41,60,65,69],[48,64,67,72],[43,62,67,71]][m>>1&3];if(s===0&&!(m&1))for(const n of A.slice(1))INS.nappe(a,n,d*31,.035);
    if([0,6,8,14].includes(s))INS.basse(a,A[0]-12+(s===14?7:0),d*2.4,.5);if(s===0||s===8)INS.pied(a,.7);if(s===4||s===12)souf(mus,a,.09,.22,5200,1.2);if(s%2===0)INS.char(a,.05);
    const q=[0,,2,,1,,3,,2,,1,,3,,2,][s];if(q!=null)INS.cloche(a,A[q]+12,(m&3)===3&&s>8?.02:.06);if((m&7)>3&&[76,,,,74,,,,72,,,,71,,72,][s])INS.cloche(a,[76,,,,74,,,,72,,,,71,,72][s]+(m&1?-3:0)+12,.09)}});
