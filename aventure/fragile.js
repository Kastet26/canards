/* Le sol fragile : on saute tous ensemble et le sol se brise pile à l'atterrissage.
   Quatre sols l'un sous l'autre (lac gelé, verre au-dessus de la ville, béton de chantier, rochers dans le ciel), puis la poudreuse.
   Le jeu ne voit personne : le compte à rebours donne le départ, la cassure suit REG.casse secondes plus tard, sous les empreintes.
   Fissures : une image par sol, un canal par étape (rouge = étoiles sous les pieds, vert = grandes plaques, bleu = tous les morceaux) ;
   elles avancent depuis les empreintes grâce aux trois rayons « front ». */
'use strict';
Object.assign(PICTO,{
  tombe:bonhomme([50,40],['M50 54V70','M50 57L24 44','M50 57L76 44','M50 70L36 88','M50 70L64 88'],'<path d="M20 28V8M50 24V6M80 28V8" stroke-width="6"/>'),
  marche:bonhomme([46,15],['M46 30L44 54','M46 35L30 48','M46 35L62 46','M44 54L58 66L56 86','M44 54L34 68L20 78'],'<path d="M70 58H94M84 47L95 58L84 69" stroke-width="6"/>')});
Object.assign(COUL,{tombe:'#7fd0ff',marche:'#66e28c'});
const SOLS=['Glace','Verre','Béton','Vide','Neige'],TEINTES=[0xe5242f,0x1a6fe8,0xffbe0a,0x12a355,0x8a45dc,0xff6a10];
const BRUIT_GLSL=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float B(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*N(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}`;
const FINGLSL='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
/* ce que chaque sol fait de la fissure c (0..1) : couleur, transparence */
const ASPECT=[
  `if(vC<.5){float s=0.;for(int i=0;i<11;i++){float q=float(i);s=max(s,F1(vR+vec2(.017,.0105)*q)*(i==0?1.:.62-q*.055));}
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.95,1.),s*.92);diffuseColor.a=max(diffuseColor.a,s*.96);
   }else{diffuseColor.rgb=mix(vec3(.62,.9,.97),vec3(.05,.33,.44),clamp(-vY*1.9,0.,1.));diffuseColor.a=.95;}`,
  `if(vC<.5){float c=F1(vR),b=smoothstep(.35,.5,abs(fract((vR.x+vR.y*.6)*.085+.2)-.5));float j=0.;
     diffuseColor.rgb=mix(vec3(.5,.74,.74),vec3(.93,1.,.98),smoothstep(.15,.8,c));diffuseColor.a=.12+b*.07+smoothstep(.02,.75,c)*.88;
   }else{diffuseColor.rgb=mix(vec3(.75,1.,.92),vec3(.08,.42,.36),clamp(-vY*2.6,0.,1.));diffuseColor.a=.9;}`,
  `if(vC<.5){float c=F1(vR);diffuseColor.rgb*=1.+.35*smoothstep(.04,.26,c);diffuseColor.rgb*=1.-.97*smoothstep(.34,.72,c);}
   else diffuseColor.rgb*=.62+.25*N(vMo.xz*9.+vY*13.);`,
  `if(vC<.5){float c=F1(vR);diffuseColor.rgb*=1.+.3*smoothstep(.04,.26,c);diffuseColor.rgb*=1.-.96*smoothstep(.34,.72,c);}
   else diffuseColor.rgb=mix(vec3(.36,.27,.2),vec3(.17,.12,.1),clamp(-vY*.6,0.,1.))*(.6+.8*B(vec2(vMo.x+vMo.z,vY*2.6)*2.));`,
  `{float c=F1(vR);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.54,.84),c*.72);}`];
jeu('fragile',{nom:'Le sol fragile',mot:'3, 2, 1, sautez ! La glace se fend sous vos pieds, puis le verre, le béton… et enfin le vide.',
  regles:['Chacun se place sur une paire d’empreintes, face au haut de l’image, et retient sa couleur.','3, 2, 1 : sautez tous ensemble. Le sol se brise au moment où vous retombez.','Une zone rouge va s’effondrer : suis tes empreintes jusqu’à leur nouvelle place.','Attention au piège : si « Statue ! » s’affiche à la place de « Sautez ! », celui qui saute a un gage.','Quatre sols, trois minutes et demie, puis une nouvelle partie repart toute seule.'],
  sansReg:['couloirs'],
  regl:[['joueurs','Joueurs',[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5'],[6,'6']]],['casse','La cassure arrive',[[.34,'Plus tôt'],[.46,'Normal'],[.6,'Plus tard']]]],
  bpm:84,pas:0,incl:7,sansVoyants:1,fin:'Sauvés par la poudreuse !',compteur:()=>SOLS[J.k],finTxt:()=>'Quatre sols détruits. Celui qui a le moins de gages a gagné. Nouvelle partie dans un instant.',
  niveaux:[
    {titre:'Le lac gelé',txt:'Place-toi sur tes empreintes. Au compte à rebours, sautez tous ensemble !',picto:'saute',n:1},
    {titre:'Le verre incassable',txt:'300 mètres de vide. Si « Statue ! » s’affiche, surtout ne saute pas.',picto:'statue',n:1},
    {titre:'La dalle de béton',txt:'Celle-ci est solide… il va falloir sauter plus fort.',picto:'casse',n:1},
    {titre:'Le vide',txt:'Il ne reste que quelques rochers. Quitte vite ceux qui rougissent.',picto:'marche',n:1}],

  /* ---------- fabrication, une seule fois ---------- */
  monte(){const u=this.u={tF:{value:null},tD:{value:null},aire:{value:new T.Vector4(0,0,1,1)},front:{value:new T.Vector3()},pts:{value:Array.from({length:6},()=>new T.Vector2(99,99))},tps:{value:0}};
    this.cF=document.createElement('canvas');this.cD=document.createElement('canvas');u.tF.value=new T.CanvasTexture(this.cF);u.tD.value=new T.CanvasTexture(this.cD);u.tD.value.encoding=T.sRGBEncoding;for(const k of['tF','tD'])u[k].value.anisotropy=8;
    const n=1024,mat=(i,o,rel)=>{const f=al=>{const m=new T.MeshStandardMaterial(o);m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{alerte:{value:al}});
        s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 repos;attribute float cote;varying vec2 vR;varying float vC,vY;varying vec3 vMo;').replace('#include <project_vertex>','#include <project_vertex>\nvR=repos;vC=cote;vY=position.y;vMo=(modelMatrix*vec4(transformed,1.)).xyz;');
        s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vR;varying float vC,vY;varying vec3 vMo;uniform sampler2D tF,tD;uniform vec4 aire;uniform vec3 front;uniform vec2 pts[6];uniform float alerte,tps;
${BRUIT_GLSL}
float F1(vec2 p){vec2 q=(p-aire.xy)/aire.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;float d=99.;for(int i=0;i<6;i++)d=min(d,distance(p,pts[i]));d+=.35*sin(p.x*3.1+p.y*1.7)*sin(p.y*2.7);
 vec3 c=texture2D(tF,vec2(q.x,1.-q.y)).rgb*smoothstep(vec3(0.),vec3(.4),front-d);return max(c.r,max(c.g,c.b));}`)
         .replace('#include <map_fragment>',`#include <map_fragment>
 if(vC<.5){vec2 q=(vR-aire.xy)/aire.zw;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec4 e=texture2D(tD,vec2(q.x,1.-q.y));diffuseColor=mix(diffuseColor,vec4(e.rgb,1.),${i===1?'0.':'.9'}*e.a);}}
 ${ASPECT[i]}
 ${i===1?'if(vC<.5){vec2 q=(vR-aire.xy)/aire.zw;vec4 e=texture2D(tD,vec2(q.x,1.-q.y));diffuseColor=mix(diffuseColor,vec4(e.rgb,1.),.62*e.a);}':''}
 if(alerte>.5){float p=.5+.5*sin(tps*10.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.004,.004),.84+.13*p);diffuseColor.a=max(diffuseColor.a,.72);}`)
         .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(vC<.5){float e=.014;normal=normalize(normal+vec3(F1(vR+vec2(e,0.))-F1(vR-vec2(e,0.)),F1(vR-vec2(0.,e))-F1(vR+vec2(0.,e)),0.)*${rel.toFixed(2)});}`)
         .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 totalEmissiveRadiance+=diffuseColor.rgb*(${[.1,.42,0,0,0][i].toFixed(2)}*(1.-alerte*.6)+alerte*.3*(.5+.5*sin(tps*10.)));`)};
        m.customProgramCacheKey=()=>'fragile'+i+al;return m};return[f(0),f(1)]};
    this.mats=[];
    /* glace vive de grand lac : sombre, profonde, bulles de gaz prises dedans, voiles de neige soufflée */
    {const a=nuage(n,3,6,.55,21),b=nuage(n,12,5,.6,22),h=new Float32Array(n*n),ne=new Float32Array(n*n),bu=new Float32Array(n*n),r=graine(9);
      for(let g=0;g<26;g++){const gx=r()*n,gy=r()*n;for(let q=0;q<4+r()*13;q++){const x0=gx+(r()-.5)*130,y0=gy+(r()-.5)*130,R=3+r()*r()*17,f=.35+r()*.5;for(let y=-R-1|0;y<=R+1;y++)for(let x=-R-1|0;x<=R+1;x++){const d=Math.hypot(x,y)/R;if(d<1){const k=((y0+y+n|0)%n)*n+(x0+x+n|0)%n;bu[k]=Math.max(bu[k],f*(.35+.65*d*d)*clamp((1-d)*7))}}}}
      for(let k=0;k<h.length;k++){ne[k]=lisse((a[k]+b[k]*.45-.24)*2.6);h[k]=a[k]*2+ne[k]*(b[k]*2.2+1)}
      const P=pal('#04222f','#17657a','#eef6fb','#c9e6ef'),o=[0,0,0];
      this.mats.push(mat(0,{...matiere({n,h,force:1,col(k,x,y,s){mel(P[0],P[1],a[k]*.6+b[k]*.35+.42,o);mel(o,P[3],bu[k],o);mel(o,P[2],ne[k]*.92,s)},rug:k=>lerp(.07,.85,ne[k]),alpha:k=>clamp(.62+bu[k]*.4+ne[k]*.4)}),transparent:true,envMapIntensity:.8},1.3))}
    this.mats.push(mat(1,{color:0xffffff,roughness:.05,metalness:0,transparent:true,envMapIntensity:.9},1.6));
    /* béton banché : taches, bulles d'air, joints de coffrage, trous de tige */
    {const a=nuage(n,3,6,.6,31),b=nuage(n,24,5,.65,32),J1=rectangles(n,2,4,33,0),h=new Float32Array(n*n),po=new Float32Array(n*n),r=graine(34);
      for(let q=0;q<900;q++){const x0=r()*n,y0=r()*n,R=1+r()*r()*4.5;for(let y=-R|0;y<=R;y++)for(let x=-R|0;x<=R;x++)if(x*x+y*y<R*R)po[((y0+y+n|0)%n)*n+(x0+x+n|0)%n]=1}
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x0=(i+.5)*n/4,y0=(j+.5)*n/4;for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++)if(x*x+y*y<81)po[(y0+y)*n+x0+x]=1.6}
      const jo=k=>1-clamp(J1.B[k]*150);for(let k=0;k<h.length;k++)h[k]=b[k]*1.5+a[k]*.8-po[k]*2.4-jo(k)*2.5;
      const P=pal('#6f706d','#a9a69d','#4b4c4a'),o=[0,0,0];
      this.mats.push(mat(2,{...matiere({n,h,force:1.1,col(k,x,y,s){mel(P[0],P[1],a[k]*.75+.5+b[k]*.28+(J1.P[J1.I[k]][2]-.5)*.22,o);mel(o,P[2],Math.max(po[k]*.62,jo(k)*.8,lisse((-a[k]-.32)*3)*.5),s)},rug:k=>.86+b[k]*.1}),envMapIntensity:.5},3))}
    /* rochers : pierre claire, mousse et herbe rase */
    {const a=nuage(n,4,6,.55,41),b=nuage(n,20,5,.62,42),C=cellules(n,7,7,.95,.95,43,0,a,.04),h=new Float32Array(n*n),mo=new Float32Array(n*n);
      for(let k=0;k<h.length;k++){mo[k]=lisse((a[k]+b[k]*.4+.1)*3);h[k]=lerp(b[k]*2+Math.min(C.B[k]*9,1)*2.2,b[k]*3.4+2.6,mo[k])}
      const P=pal('#7d6f5e','#c3b194','#3f5a24','#83973f'),o=[0,0,0],q=[0,0,0];
      this.mats.push(mat(3,{...matiere({n,h,force:1.7,col(k,x,y,s){mel(P[0],P[1],Math.min(C.B[k]*5,1)*.5+b[k]*.5+C.P[C.I[k]][2]*.35,o);mel(P[2],P[3],b[k]*.9+.5,q);mel(o,q,mo[k]*.95,s)},rug:()=>.92}),envMapIntensity:.45},3))}
    {const a=nuage(n,4,5,.5,51),b=nuage(n,40,4,.6,52),h=new Float32Array(n*n);for(let k=0;k<h.length;k++)h[k]=a[k]*6+b[k]*1.1;const P=pal('#d3e0f0','#fbfdff');
      this.mats.push(mat(4,{...matiere({n,h,force:1,col(k,x,y,s){mel(P[0],P[1],a[k]*.6+.62+b[k]*.2,s)},rug:()=>.9}),envMapIntensity:.5},7))}

    /* lumières de chaque étage */
    this.soleil=eclaire({ciel:0xffffff,sol:0x334455,hemi:.4,soleil:0xffffff,force:2,pos:[-8,12,-7]});this.hemi=sc.children.find(o=>o.isHemisphereLight);
    const pm=new T.PMREMGenerator(R),env=o=>{const t=new T.CanvasTexture(ciel(o));t.mapping=T.EquirectangularReflectionMapping;t.encoding=T.sRGBEncoding;const e=pm.fromEquirectangular(t).texture;t.dispose();return e};
    this.lum=[
      {fond:0x031a26,h:[0xcfe6ff,0x2b5a70,.5],s:[0xffe9cf,2.1,-9,12,-7],env:env({haut:'#3f78b5',bas:'#e6dfdc',sol:'#234a5e',dens:.4,soleil:[.3,.34,.1,'#ffe9c4']}),nappe:[0x0b4358,0xd9f5ff]},
      {fond:0x05070f,h:[0x8fb0e6,0x20202c,.45],s:[0xd4e2ff,1.3,-7,13,-6],env:env({haut:'#0b1430',bas:'#4a4664',sol:'#0a0c14',dens:.3,nuages:'#3a4468',soleil:[.3,.25,.07,'#dfe8ff']}),nappe:[0x18233f,0x9fb2d8]},
      {fond:0x050403,h:[0xd8dce4,0x4a3a2a,.42],s:[0xfff0d8,2,-9,10,-8],env:env({haut:'#8d959e',bas:'#c9b99f',sol:'#3a322a',dens:.6,soleil:[.3,.3,.1,'#fff0d0']}),nappe:[0x4b4540,0xd8cfc2]},
      {fond:0x7fa3cf,h:[0xbcd4ff,0xe0a988,.6],s:[0xffd3a0,2.5,-11,9,-6],env:env({haut:'#4f86c8',bas:'#ffd9b5',sol:'#e9c3ae',dens:.5,soleil:[.3,.4,.12,'#ffd79a']}),nappe:[0xb9cdea,0xffffff]},
      {fond:0xdce8f6,h:[0xcfe0ff,0xb8c8e0,.5],s:[0xfff0d8,1.9,-11,7,-6],env:env({haut:'#5d92c9',bas:'#eadfd8',sol:'#c5d5e8',dens:.4,soleil:[.3,.36,.1,'#ffe9c4']}),nappe:[0xdfeaf8,0xffffff]}];pm.dispose();

    this.monde=new T.Group();this.dalle=new T.Group();this.monde.add(this.dalle);sc.add(this.monde);
    this.fonds=[this.fondLac(),this.fondVille(),this.fondPuits(),this.fondCiel(),new T.Group()];this.fonds.forEach(f=>this.monde.add(f));

    /* nappe de chute : mousse, nuages ou poussière qui montent vers nous */
    this.nappe=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{a:{value:0},t:{value:0},as:{value:1},c0:{value:new T.Color},c1:{value:new T.Color}},vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`varying vec2 u;uniform float a,t,as;uniform vec3 c0,c1;${BRUIT_GLSL}
       void main(){vec2 p=u*vec2(as,1.);float r=length(p)+.02;vec2 d=p/r;float z=log(r);
        float n=B(d*2.6+vec2(z*1.1-t*1.5,t*.15))*.6+B(d*7.+vec2(-t*2.6+z*2.2,z))*.4,s=smoothstep(.55,.8,N(d*13.+vec2(0.,z*.8-t*2.)))*smoothstep(.1,.9,r);
        vec3 c=mix(c0,c1,smoothstep(.25,.72,n)+s*.35);float k=clamp(a*1.9-(1.-n)*.9*(1.-a),0.,1.);gl_FragColor=vec4(c,k);${FINGLSL}}`}));this.nappe.frustumCulled=false;this.nappe.renderOrder=99;sc.add(this.nappe);

    /* empreintes : semelles peintes, avec leur ombre quand elles sautent */
    const sem=peinte(256,512,(c)=>{c.fillStyle='#fff';c.strokeStyle='#fff';const p=new Path2D('M120 22C178 14 214 70 210 142C207 196 180 226 178 276C177 312 192 340 188 394C184 452 158 490 122 490C84 490 62 456 62 402C62 350 74 322 66 272C58 224 40 196 42 138C44 74 70 28 120 22Z');c.fill(p);c.globalCompositeOperation='destination-out';c.lineWidth=9;c.lineCap='round';
      for(let y=66;y<250;y+=30){c.beginPath();c.moveTo(70,y+10);c.quadraticCurveTo(125,y-12,182,y+10);c.stroke()}for(let y=350;y<470;y+=28){c.beginPath();c.moveTo(86,y);c.lineTo(164,y);c.stroke()}});
    this.gSem=new T.PlaneGeometry(.46,.92);this.gSem.rotateX(-Math.PI/2);this.mPied=TEINTES.map(c=>new T.MeshBasicMaterial({map:sem,color:c,toneMapped:false,transparent:true,depthWrite:false}));
    this.mLis=new T.MeshBasicMaterial({map:sem,color:0xffffff,transparent:true,opacity:.92,depthWrite:false});this.mOmb=new T.MeshBasicMaterial({map:sem,color:0,transparent:true,opacity:.4,depthWrite:false});
    this.joueurs=TEINTES.map((c,i)=>{const g=new T.Group();g.p=[-1,1].map(s=>{const f=new T.Group(),o=new T.Mesh(this.gSem,this.mOmb),l=new T.Mesh(this.gSem,this.mLis),m=new T.Mesh(this.gSem,this.mPied[i]);l.scale.set(1.2,1,1.11);l.position.y=.004;m.position.y=.008;o.renderOrder=2;l.renderOrder=3;m.renderOrder=4;const h=new T.Group();h.add(l,m);if(s<0)h.scale.x=-1;o.scale.x=s;f.add(o,h);f.position.x=s*.29;f.rotation.y=-s*.1;f.o=o;f.h=h;f.s=s;g.add(f);return f});g.visible=false;this.monde.add(g);return g});

    /* éclats */
    const ec=(P,d)=>{const g=new T.ExtrudeGeometry(forme(P),{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g};
    this.gEcl=[ec([[-.5,-.4],[.45,-.5],[.6,.2],[.05,.6],[-.55,.3]],.3),ec([[-.5,-.5],[.7,-.2],[-.1,.7]],.08),bossele(new T.IcosahedronGeometry(.5,1),.14,2.4,3),bossele(new T.IcosahedronGeometry(.5,1),.14,2.4,5),new T.IcosahedronGeometry(.4,1)];
    this.mEcl=[new T.MeshStandardMaterial({color:0xc4ecf8,roughness:.08,transparent:true,opacity:.9,emissive:0x1c5d78,emissiveIntensity:.35}),new T.MeshStandardMaterial({color:0xd6fff4,roughness:.03,transparent:true,opacity:.75,envMapIntensity:2,emissive:0x5fa79a,emissiveIntensity:.35}),new T.MeshStandardMaterial({color:0x9c9992,roughness:.95}),new T.MeshStandardMaterial({color:0x8d7a63,roughness:.95}),new T.MeshStandardMaterial({color:0xffffff,roughness:.9})];
    /* poussière molle au ras du sol */
    this.mPous=[0xe8f6ff,0xdff7ff,0xb9b3a8,0xcbb896,0xffffff].map(c=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:.16,depthWrite:false,map:peinte(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.5,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)})}));
    this.bouffees=[];this.gPous=new T.PlaneGeometry(1,1);this.gPous.rotateX(-Math.PI/2);
    document.fonts.load('400 40px "Lilita One"').then(()=>{if(this.cells)this.marque()})},

  /* ---------- ce qu'on voit sous chaque sol ---------- */
  fondLac(){const g=new T.Group(),t=this.u.tps;
    const f=new T.Mesh(new T.PlaneGeometry(60,50),new T.ShaderMaterial({uniforms:{t},vertexShader:'varying vec2 w;void main(){w=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 w;uniform float t;${BRUIT_GLSL} float K(vec2 p){float a=1.;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.3+t*.5),cos(p.x*1.2-t*.4))*.7;a=min(a,abs(N(p*1.1+float(i)*7.)-.5)*3.4);}return pow(1.-clamp(a,0.,1.),5.);}
       void main(){float d=B(w*.16+2.);vec3 c=mix(vec3(.001,.012,.026),vec3(.005,.075,.1),smoothstep(.25,.75,d));c+=vec3(.05,.3,.32)*K(w*.42)*.5*smoothstep(.3,.7,d);c+=vec3(.02,.1,.12)*exp(-dot(w*vec2(.09,.12),w*vec2(.09,.12)));gl_FragColor=vec4(c,1.);${FINGLSL}}`}));f.rotation.x=-Math.PI/2;f.position.y=-10;g.add(f);
    /* truites sous la glace */
    const dos=new T.MeshStandardMaterial({color:0x7f9a5c,roughness:.35,emissive:0x1a2c1a}),or=new T.MeshStandardMaterial({color:0xff7a2a,roughness:.35,emissive:0x5a1c04}),gc=new T.SphereGeometry(1,20,14);gc.scale(.2,.2,.66);const gq=new T.ShapeGeometry(forme([[0,.05],[.26,-.42],[0,-.26],[-.26,-.42]]));gq.rotateX(-Math.PI/2);gq.rotateY(Math.PI);const gn=new T.ShapeGeometry(forme([[0,.12],[.36,-.1],[0,-.12]]));gn.rotateX(-Math.PI/2);
    this.poissons=Array.from({length:13},(_,i)=>{const p=new T.Group(),m=i%4===0?or:dos,q=new T.Group();q.add(new T.Mesh(gq,m));q.position.z=-.58;const n1=new T.Mesh(gn,m),n2=new T.Mesh(gn,m);n1.position.set(.14,0,.12);n2.position.set(-.14,0,.12);n2.scale.x=-1;m.side=T.DoubleSide;p.add(new T.Mesh(gc,m),q,n1,n2);p.q=q;p.scale.setScalar(rnd(1.5,.8));p.a={r:rnd(6.5,1.5),v:rnd(.32,.14)*un([-1,1]),f:rnd(TAU),x:rnd(3,-3),z:rnd(2,-2),y:rnd(-1.4,-4)};g.add(p);return p});
    /* surface de l'eau, visible dans les trous */
    const nn=256,h=nuage(nn,6,4,.5,61);this.eau=new T.MeshStandardMaterial({color:0x021c28,roughness:.06,transparent:true,opacity:.74,envMapIntensity:1.1,normalMap:matiere({n:nn,h,force:1.6,col(k,x,y,s){s[0]=s[1]=s[2]=255}}).normalMap});this.eau.normalMap.repeat.set(9,7);
    const e=new T.Mesh(new T.PlaneGeometry(40,30),this.eau);e.rotation.x=-Math.PI/2;e.position.y=-.62;e.receiveShadow=true;g.add(e);
    g.maj=()=>{const s=t.value;this.eau.normalMap.offset.set(s*.02,s*.013);for(const p of this.poissons){const a=p.a,w=s*a.v+a.f;p.position.set(a.x+Math.cos(w)*a.r*1.3,a.y,a.z+Math.sin(w)*a.r);const dx=-Math.sin(w)*1.3*a.v,dz=Math.cos(w)*a.v;p.rotation.y=Math.atan2(dx,dz)+Math.sin(s*5+a.f)*.1;p.q.rotation.y=Math.sin(s*5+a.f-1)*.5}};return g},
  fondVille(){const g=new T.Group(),t=this.u.tps,P=9,Y=-88;
    const rue=new T.Mesh(new T.PlaneGeometry(170,150),new T.ShaderMaterial({uniforms:{t},vertexShader:'varying vec2 w;void main(){w=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 w;uniform float t;${BRUIT_GLSL}
       vec3 voie(float l,float s,float id){/* l : écart à l'axe, s : le long de la rue */float a=abs(l),r=1.-smoothstep(1.15,1.3,a);vec3 c=vec3(.03,.028,.035)*r;float lam=smoothstep(.55,0.,length(vec2(a-1.2,mod(s,3.)-1.5)));c+=vec3(1.,.55,.2)*lam*1.1+vec3(.3,.15,.05)*r;
        for(float q=0.;q<2.;q++){float sg=q*2.-1.,x=s*sg+t*(3.2+h1(vec2(id,q))*2.)+h1(vec2(q,id))*50.,k=floor(x/2.2),f=fract(x/2.2);if(h1(vec2(k,id+q*7.))>.42){float d=length(vec2((f-.5)*2.2*.6,l-sg*.5));c+=(sg>0.?vec3(1.,.93,.75):vec3(1.,.08,.03))*(smoothstep(.2,.02,d)*2.4+smoothstep(.6,0.,d)*.25);}}return c;}
       void main(){vec2 i=floor(w/${P}.),f=(fract(w/${P}.)-.5)*${P}.;vec2 e=vec2(f.x<0.?f.x+${P/2}:f.x-${P/2},f.y<0.?f.y+${P/2}:f.y-${P/2});vec3 c=voie(e.x,w.y,floor(w.x/${P}.+.5))+voie(e.y,w.x,floor(w.y/${P}.+.5)+31.);c+=vec3(.02,.03,.05);c=pow(c,vec3(1.55))*1.5;gl_FragColor=vec4(c,1.);${FINGLSL}}`}));rue.rotation.x=-Math.PI/2;rue.position.y=Y;g.add(rue);
    const L=[],r=graine(77);for(let i=-9;i<9;i++)for(let j=-8;j<8;j++){const cx=(i+.5)*P,cz=(j+.5)*P,parc=r()<.09;if(parc)continue;const m=r()<.45?1:2;for(let a=0;a<m;a++)for(let b=0;b<m;b++){const w=(P-2.7)/m-(m>1?.35:0),c=Math.hypot(cx,cz),h=(6+r()*r()*(c<34?52:24))*(m>1?.8:1);L.push([cx+(a-(m-1)/2)*(P-2.7)/m,cz+(b-(m-1)/2)*(P-2.7)/m,w*(.8+r()*.2),w*(.8+r()*.2),h]);if(h>22&&r()<.7)L.push([cx+(a-(m-1)/2)*(P-2.7)/m,cz+(b-(m-1)/2)*(P-2.7)/m,w*.5,w*.5,h+3+r()*7])}}
    const bg=new T.BoxGeometry(1,1,1);bg.translate(0,.5,0);const im=new T.InstancedMesh(bg,new T.ShaderMaterial({uniforms:{t},vertexShader:`varying vec3 w,n;varying vec4 k;varying vec2 l;void main(){vec4 p=instanceMatrix*vec4(position,1.);w=p.xyz;n=normal;l=position.xz;k=vec4(instanceMatrix[3].xz,instanceMatrix[0].x,instanceMatrix[1].y);gl_Position=projectionMatrix*modelViewMatrix*p;}`,
      fragmentShader:`varying vec3 w,n;varying vec4 k;varying vec2 l;uniform float t;${BRUIT_GLSL}
       void main(){float id=h1(k.xy*.37+k.w);vec3 c;if(n.y>.5){float b=max(abs(l.x),abs(l.y));c=mix(vec3(.035,.042,.06),vec3(.075,.08,.1),id)*(.8+.4*N(w.xz*2.));c+=vec3(.12,.14,.18)*smoothstep(.45,.47,b);vec2 g=abs(l-vec2(.18,-.12));if(max(g.x,g.y)<.13)c*=1.9;
          if(id>.86){float q=length(l)*k.z;c+=vec3(.9,.95,1.)*(smoothstep(.12,.06,abs(q-1.2))+step(abs(abs(l.x)*k.z-.35),.09)*step(abs(l.y)*k.z,.6)+step(abs(l.x)*k.z,.35)*step(abs(l.y)*k.z,.09))*.7;}
          float bl=step(.5,fract(t*.45+id*3.));c+=vec3(1.6,.05,.02)*bl*smoothstep(.09,.0,length(l-vec2(.38,.38)))*step(.4,id);}
        else{vec2 u=vec2(abs(n.x)>.5?w.z:w.x,w.y)*vec2(1.7,1.15),i=floor(u),f=fract(u);float on=step(.52+.25*id,h1(i+k.xy)),wi=step(.18,f.x)*step(f.x,.82)*step(.25,f.y)*step(f.y,.8);vec3 te=mix(vec3(1.,.72,.36),vec3(.7,.86,1.),step(.6,h1(i.yy+id)));c=vec3(.016,.02,.032)+te*on*wi*.85+vec3(.012,.018,.03)*wi;}
        float br=clamp((w.y+4.)/60.,0.,1.);c=mix(c+vec3(.045,.03,.035)*(1.-br),c,br);c=pow(c,vec3(1.4))*1.5;gl_FragColor=vec4(c,1.);${FINGLSL}}`}),L.length);
    const m4=new T.Matrix4;L.forEach(([x,z,a,b,h],i)=>im.setMatrixAt(i,m4.compose(new T.Vector3(x,0,z),new T.Quaternion,new T.Vector3(a,h,b))));im.frustumCulled=false;im.position.y=Y;g.add(im);
    /* quelques nuages légers entre la tour et la ville */
    const mn=new T.MeshBasicMaterial({map:peinte(256,256,(c)=>{const q=nuage(256,3,5,.55,8),d=c.createImageData(256,256);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const k=y*256+x,e=Math.hypot(x-128,y-128)/128;d.data[k*4]=d.data[k*4+1]=d.data[k*4+2]=255;d.data[k*4+3]=255*lisse((q[k]*.5+.62-e)*1.6)}c.putImageData(d,0,0)}),color:0x8494b8,transparent:true,opacity:.3,depthWrite:false});
    const N=[0,1,2,3,4].map(i=>{const m=new T.Mesh(new T.PlaneGeometry(26,18),mn);m.rotation.set(-Math.PI/2,0,rnd(TAU));m.position.set(i*17-34,-34+i%3*5,rnd(16,-16));g.add(m);return m});g.maj=dt=>N.forEach(m=>{m.position.x+=dt*.9;if(m.position.x>45)m.position.x=-45});return g},
  fondPuits(){const g=new T.Group();this.puits=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({side:T.BackSide,uniforms:{t:this.u.tps},vertexShader:'varying vec3 w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=vec3(p.x,position.y*90.-45.,p.z);n=normal;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`varying vec3 w,n;uniform float t;${BRUIT_GLSL}
       void main(){vec3 c;if(abs(n.y)>.5){c=vec3(.05,.03,.015)*(1.+B(w.xz));}else{float s=abs(n.x)>.5?w.z:w.x,y=-w.y/7.,e=floor(y),f=fract(y);float be=B(vec2(s,w.y)*1.3);vec3 bt=mix(vec3(.2,.19,.175),vec3(.36,.34,.31),be);
          float dal=step(f,.2),pot=step(.86,abs(fract(s/5.)-.5)*2.);float lamp=smoothstep(1.3,0.,length(vec2((fract(s/5.+.5*mod(e,2.))-.5)*5.,(f-.42)*7.)));float on=step(.3,h1(vec2(floor(s/5.+.5*mod(e,2.)),e)));
          c=mix(vec3(.022,.018,.015),bt*.55,max(dal,pot));c+=vec3(1.,.6,.24)*lamp*on*(.5+.5*max(dal,pot));c+=vec3(1.5,1.1,.6)*smoothstep(.22,.1,length(vec2((fract(s/5.+.5*mod(e,2.))-.5)*5.,(f-.42)*7.)))*on;
          if(f<.2&&f>.16)c*=.45;c+=vec3(.9,.65,.05)*step(f,.035)*step(.5,fract(s*1.2))*.5;c*=exp(w.y*.026)*1.35;}gl_FragColor=vec4(c,1.);${FINGLSL}}`}));g.add(this.puits);
    const ac=new T.MeshStandardMaterial({color:0x4a1f10,roughness:.6,metalness:.3}),H=[];for(const[y,x,z,l,a]of[[-15,-3,0,30,.0],[-23,0,2,40,1.57],[-28,4,0,40,.25],[-40,0,-3,50,1.3]]){for(const[dy,w,h]of[[.45,.9,.12],[0,.14,.8],[-.45,.9,.12]]){const m=objet(new T.BoxGeometry(w,h,l),ac,x,y+dy,z,0);m.rotation.y=a;g.add(m)}}
    /* ferraillage : il reste en travers des trous */
    this.fer=new T.Group();const mf=new T.MeshStandardMaterial({color:0x8a4a2a,roughness:.75,metalness:.4}),gf=new T.CylinderGeometry(.045,.045,30,8),im=new T.InstancedMesh(gf,mf,44);let k=0;for(let i=-11;i<11;i++){im.setMatrixAt(k++,mat4(i*1.05+.5,-.28,0,Math.PI/2,0,rnd(.03,-.03)));im.setMatrixAt(k++,mat4(0,-.36,i*1.05+.5,0,rnd(.03,-.03),Math.PI/2))}im.castShadow=true;im.frustumCulled=false;this.fer.add(im);g.add(this.fer);return g},
  fondCiel(){const g=new T.Group(),m=new T.Mesh(new T.PlaneGeometry(130,110),new T.ShaderMaterial({uniforms:{t:this.u.tps},vertexShader:'varying vec2 w;void main(){w=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 w;uniform float t;${BRUIT_GLSL} float D(vec2 p){vec2 q=vec2(B(p+t*.012),B(p+5.2));return B(p*1.15+q*1.5+vec2(t*.02,0.));}
       void main(){vec2 p=w*.13;float d=D(p),e=D(p+vec2(-.09,-.075));float a=smoothstep(.5,.68,d),l=clamp(.62+(d-e)*4.2,0.,1.3);vec3 mer=mix(vec3(.02,.13,.27),vec3(.05,.25,.4),B(w*.25));mer=mix(mer,vec3(.12,.2,.1)*(.7+.6*B(w*.6)),smoothstep(.52,.56,B(w*.045+9.)));mer*=.62+.8*B(w*1.4);vec3 n=mix(vec3(.38,.46,.68),vec3(1.05,.86,.68),l)*(.72+.42*d);
        gl_FragColor=vec4(mix(pow(mer,vec3(1.35))*1.25+vec3(.01,.025,.05),n,a),1.);${FINGLSL}}`}));m.rotation.x=-Math.PI/2;m.position.y=-55;g.add(m);return g},

  /* ---------- casse : découpe du sol en morceaux ---------- */
  aireSol(k){const m=k===3?2.8:0,x=V.WH/2+1.2+m;return{x0:-x,z0:V.zH-1-m,w:2*x,h:V.H+2.2+2*m}},
  /* places des joueurs sur une ovale ; q = décalage d'un demi-rang */
  places(q){const n=REG.joueurs;if(n===1)return[{x:q?1.9:-1.9,z:.9}];const rx=Math.min(V.W/2-1.35,3.9),rz=2.15,a0=n===2?0:n===4?Math.PI/4:-Math.PI/2;return Array.from({length:n},(_,i)=>{const a=a0+(i+q)*TAU/n;return{x:Math.cos(a)*rx,z:.95+Math.sin(a)*rz}})},
  decoupe(k){const A=this.A=this.aireSol(k),S=[],vide=k===3,am=[.09,.025,.13,.12][k],pas=[1.18,1.12,1.22,2.5][k],bord=(x,z)=>x>A.x0&&x<A.x0+A.w&&z>A.z0&&z<A.z0+A.h;
    if(vide)for(const p of[...this.P[0],...this.P[1]])S.push([p.x,p.z]);
    for(let e=0;e<9000&&S.length<230;e++){const x=A.x0+rnd(A.w),z=A.z0+rnd(A.h);if(S.every(p=>Math.hypot(p[0]-x,p[1]-z)>pas*(vide&&S.length<2*REG.joueurs+1?.8:1)))S.push([x,z])}
    const aretes=new Map,cells=[];
    S.forEach((s,i)=>{let P=[[A.x0,A.z0,-1],[A.x0+A.w,A.z0,-1],[A.x0+A.w,A.z0+A.h,-1],[A.x0,A.z0+A.h,-1]];/* sommet + voisin de l'arête qui en part */
      S.forEach((o,j)=>{if(j===i||Math.hypot(o[0]-s[0],o[1]-s[1])>pas*5)return;const mx=(s[0]+o[0])/2,mz=(s[1]+o[1])/2,nx=o[0]-s[0],nz=o[1]-s[1],f=p=>(p[0]-mx)*nx+(p[1]-mz)*nz,Q=[];
        for(let a=0;a<P.length;a++){const p=P[a],q=P[(a+1)%P.length],u=f(p),v=f(q),c=()=>{const t=u/(u-v);return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]};if(u<=0){Q.push(p);if(v>0)Q.push([...c(),j])}else if(v<=0)Q.push([...c(),p[2]])}P=Q});
      const C=[];P.forEach((p,a)=>{const q=P[(a+1)%P.length],j=p[2];C.push([p[0],p[1]]);if(j<0)return;const cle=Math.min(i,j)+'_'+Math.max(i,j);let e=aretes.get(cle);
        if(!e){const l=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.round(l/.2)),nx=-(q[1]-p[1])/(l||1),nz=(q[0]-p[0])/(l||1);let w=0;e={i,j,p:[p,q],m:[]};for(let b=1;b<n;b++){w=w*.6+rnd(1,-1);const t=b/n,d=w*am*Math.sin(Math.PI*t)**.5;e.m.push([p[0]+(q[0]-p[0])*t+nx*d,p[1]+(q[1]-p[1])*t+nz*d])}aretes.set(cle,e);C.push(...e.m)}
        else C.push(...e.m.slice().reverse())});
      /* archipel : les rochers coupés net par le bord sont retirés */if(!vide||i<2*REG.joueurs||P.every(p=>p[2]>=0))cells.push({C,x:s[0],z:s[1],i})});
    /* grandes plaques : chaque morceau rejoint la graine la plus proche */
    const G0=Array.from({length:11},()=>[A.x0+rnd(A.w),A.z0+rnd(A.h)]);for(const c of cells){let m=99;G0.forEach((g,q)=>{const d=Math.hypot(g[0]-c.x,g[1]-c.z);if(d<m){m=d;c.pl=q}})}
    return{cells,aretes:[...aretes.values()]}},
  /* image des fissures */
  dessine(k,D){const A=this.A,w=2048,e=w/A.w,h=Math.round(A.h*e),c=this.cF.getContext('2d'),X=x=>(x-A.x0)*e,Z=z=>(z-A.z0)*e;this.cF.width=w;this.cF.height=h;c.fillStyle='#000';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';c.lineCap=c.lineJoin='round';
    const ligne=(P,l,can)=>{const t=v=>'rgb('+[0,1,2].map(i=>i===can?v:0).join()+')';for(const[q,v]of[[3.4,34],[2.1,52],[1,190]]){c.lineWidth=Math.max(1.1,l*q*e);c.strokeStyle=t(v);c.beginPath();P.forEach(([x,z],i)=>i?c.lineTo(X(x),Z(z)):c.moveTo(X(x),Z(z)));c.stroke()}};
    const L=[.028,.02,.034,.034][k]||0;
    const etoile=(x,z,can,lg)=>{const n=9+ent(4),F=[],rays=[];for(let i=0;i<n;i++)F.push([x,z,(i+rnd(.7))/n*TAU,lg*rnd(1.25,.5),1]);let q=0;
      while(q<F.length&&q<70){let[x1,z1,a,l,ep]=F[q++];const P=[[x1,z1]],m=Math.max(3,Math.round(l/.17));for(let i=0;i<m;i++){a+=rnd(1,-1)*(k===1?.13:.34);x1+=Math.cos(a)*l/m;z1+=Math.sin(a)*l/m;P.push([x1,z1]);if(Math.random()<.17&&ep>.45&&i>1)F.push([x1,z1,a+un([-1,1])*rnd(.95,.45),l*(1-i/m)*.75,ep*.6])}
        /* le trait s'affine en s'éloignant */for(let i=0;i<P.length-1;i+=3)ligne(P.slice(i,i+4),L*ep*(1-.75*i/P.length)*1.25,can);if(ep===1)rays.push(P)}
      if(k<2)for(const r0 of k===1?[.22,.42,.7,1.05,1.5]:[.35,.8])for(let i=0;i<rays.length;i++)if(Math.random()<.8){const p=(R,t)=>{const j=clamp(R*t,0,R.length-1)|0;return R[j]},r1=rays[i],r2=rays[(i+1)%rays.length],a=r1.find(q=>Math.hypot(q[0]-x,q[1]-z)>r0),b=r2.find(q=>Math.hypot(q[0]-x,q[1]-z)>r0*rnd(1.15,.9));if(a&&b)ligne([a,b],L*.5,can)}};
    const V2=e=>[e.p[0],...e.m,e.p[1]];
    if(k===4){/* des silhouettes tombées dans la neige fraîche */c.globalCompositeOperation='source-over';c.filter='blur('+(.045*e).toFixed(1)+'px)';c.strokeStyle=c.fillStyle='rgb(235,0,0)';for(const p of this.P[0]){c.save();c.translate(X(p.x*.95),Z(1.75+(p.z-.95)*.72));c.rotate(rnd(.45,-.45));c.scale(e*.88,e*.88);const tr=(l,...q)=>{c.lineWidth=l;c.beginPath();q.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()},s=rnd(.15,-.15);
        c.beginPath();c.arc(0,-.98,.27,0,TAU);c.fill();tr(.6,[0,-.42],[0,.12]);for(const v of[-1,1]){tr(.24,[v*.2,-.48],[v*.62,-.66+s*v],[v*.98,-1.02+s]);tr(.3,[v*.16,.2],[v*.36,.72],[v*(.6+s),1.2])}c.restore()}c.filter='none'}
    else if(k===3){for(const p of[...this.P[0],...this.P[1]])etoile(p.x,p.z,this.P[0].includes(p)?0:2,1.15)}
    else{for(const p of this.P[0])etoile(p.x,p.z,0,2.5);for(const p of this.P[1])etoile(p.x,p.z,2,1.6);for(const a of D.aretes)D.cells[a.i].pl!==D.cells[a.j].pl?ligne(V2(a),L*1.25,1):ligne(V2(a),L*.8,2)}
    c.globalCompositeOperation='source-over';this.u.tF.value.dispose();this.u.tF.value.needsUpdate=true;this.u.aire.value.set(A.x0,A.z0,A.w,A.h);this.marque()},
  /* l'inscription, prise dans la matière : elle se brise avec le sol */
  marque(){const A=this.A,w=2048,e=w/A.w,c=this.cD.getContext('2d');this.cD.width=w;this.cD.height=Math.round(A.h*e);c.translate((0-A.x0)*e,(.95-A.z0)*e);c.scale(e,e);c.textAlign='center';c.textBaseline='middle';const t=(s,y,g)=>{c.font='400 '+g*100+'px "Lilita One",sans-serif';c.save();c.translate(0,y);c.scale(.01,.01);c.fillText(s,0,0);c.restore()};
    if(REG.joueurs>1){if(this.k===0){c.rotate(-.06);c.lineJoin='round';c.lineWidth=.14;c.strokeStyle='#c92a2a';c.fillStyle='rgba(255,250,240,.92)';c.beginPath();c.moveTo(0,-1.15);c.lineTo(.85,.3);c.lineTo(-.85,.3);c.closePath();c.fill();c.stroke();c.fillStyle='#1b1f24';t('!',-.27,.95);c.fillStyle='#fff';t('GLACE MINCE',.72,.42)}
      if(this.k===1){c.fillStyle='#eafffb';c.strokeStyle='#eafffb';c.lineWidth=.035;c.beginPath();c.arc(0,0,1.18,0,TAU);c.stroke();c.beginPath();c.arc(0,0,1.08,0,TAU);c.stroke();t('VERRE',-.5,.42);t('INCASSABLE',-.02,.385);t('garanti à vie',.42,.26)}
      if(this.k===2){c.fillStyle='#e9b51c';c.fillRect(-1.45,-.95,2.9,1.9);c.fillStyle='#1c1c1a';c.fillRect(-1.36,-.86,2.72,1.72);c.fillStyle='#e9b51c';t('CHARGE MAXI',-.5,.42);t('1 CHAT',.22,.8);
        c.globalCompositeOperation='destination-out';const r=graine(5);for(let i=0;i<260;i++){c.globalAlpha=r()*.8;c.beginPath();c.arc((r()-.5)*3,(r()-.5)*2,r()*r()*.09,0,TAU);c.fill()}}}
    this.u.tD.value.dispose();this.u.tD.value.needsUpdate=true},
  attributs(g,x,z,tu){const p=g.attributes.position,n=g.attributes.normal,l=p.count,r=new Float32Array(l*2),c=new Float32Array(l),u=new Float32Array(l*2);for(let i=0;i<l;i++){const X=p.getX(i)+x,Z=p.getZ(i)+z,s=n.getY(i)<.5;r[i*2]=X;r[i*2+1]=Z;c[i]=s?1:0;u[i*2]=(s?X+Z:X)/tu;u[i*2+1]=(s?p.getY(i):-Z)/tu}g.setAttribute('repos',new T.BufferAttribute(r,2));g.setAttribute('cote',new T.BufferAttribute(c,1));g.setAttribute('uv',new T.BufferAttribute(u,2));return g},
  /* installe l'étage k, intact */
  etage(k){this.k=k;const d=this.dalle;while(d.children.length){const m=d.children.pop();m.geometry.dispose()}this.cells=[];this.casse=0;this.P=[this.places(k%2?.5:0),this.places(k%2?0:.5)];this.lieu=0;this.u.front.value.set(-1,-1,-1);this.vise(0);
    const D=k<4?this.decoupe(k):(this.A=this.aireSol(),{cells:[],aretes:[]}),ep=[.5,.3,.7,1.5][k],tu=[9,9,8,6,9][k],M=this.mats[k][0];
    this.dessine(k,D);this.marque();
    this.cells=D.cells.map(c=>{let sx=0,sz=0;for(const q of c.C){sx+=q[0];sz+=q[1]}sx/=c.C.length;sz/=c.C.length;const re=k===3?.8:1,s=forme(c.C.map(([x,z])=>[(x-sx)*re,-(z-sz)*re]));let g=new T.ExtrudeGeometry(s,{depth:ep,bevelEnabled:k===3,bevelThickness:.1,bevelSize:.07,bevelOffset:-.07,bevelSegments:2,steps:k===3?3:1});g.rotateX(-Math.PI/2);
      if(k===3){/* rocher : il se resserre vers le bas */const p=g.attributes.position;for(let i=0;i<p.count;i++){const t=clamp((ep-p.getY(i))/ep),f=1-.5*t*t-.1*Math.sin(p.getX(i)*7+p.getZ(i)*5)*t;p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}}
      const haut=k===3?ep+.1:ep;g.translate(0,-haut,0);if(k===3)g.computeVertexNormals();const m=new T.Mesh(this.attributs(g,sx,sz,tu),M);m.position.set(sx,0,sz);m.castShadow=m.receiveShadow=true;m.visible=k===3;d.add(m);return{m,x:sx,z:sz,ox:c.x,oz:c.z,pl:c.pl,y:0,etat:0,f:rnd(TAU),v:0,w:[0,0,0],cy:0,cr:[0,0]}});
    if(k!==3){const g=new T.PlaneGeometry(this.A.w*2.4,this.A.h*2.4);g.rotateX(-Math.PI/2);this.plan=new T.Mesh(this.attributs(g,0,0,tu),M);this.plan.receiveShadow=true;d.add(this.plan)}else this.plan=null;
    this.fonds.forEach((f,i)=>f.visible=i===k);if(k===2){this.puits.scale.set(this.A.w-.6,90,this.A.h-.6);this.puits.position.set(0,-45.7,this.A.z0+this.A.h/2);this.fer.position.y=0;this.fer.vy=0;this.fer.tombe=0}
    const L=this.lum[k];sc.background=new T.Color(L.fond);sc.environment=L.env;this.hemi.color.set(L.h[0]);this.hemi.groundColor.set(L.h[1]);this.hemi.intensity=L.h[2];const s=this.soleil;s.color.set(L.s[0]);s.intensity=L.s[1];s.position.set(L.s[2],L.s[3],L.s[4]);
    this.monde.position.y=0},
  vise(q){this.lieu=q;this.u.pts.value.forEach((v,i)=>{const p=this.P[q][i];p?v.set(p.x,p.z):v.set(99,99)})},
  /* passe de la surface d'un seul tenant aux morceaux */
  morceaux(){if(this.plan&&this.plan.visible){this.plan.visible=false;for(const c of this.cells)c.m.visible=true}},
  tasse(f,parPlaque){this.morceaux();const T0={};for(const c of this.cells)if(!c.etat){const r=parPlaque?(T0[c.pl]=T0[c.pl]||[rnd(1),rnd(1,-1),rnd(1,-1)]):[rnd(1),rnd(1,-1),rnd(1,-1)];c.cy=Math.min(c.cy,-r[0]*.13*f);c.cr=[r[1]*.055*f,r[2]*.055*f]}},
  alerte(L){this.morceaux();for(const c of L){c.etat=1;c.m.material=this.mats[this.k][1]}},
  lache(L,ret=0){this.morceaux();for(const c of L){c.etat=2;c.ret=ret+(c.del||0);c.v=0;c.m.material=this.mats[this.k][0];c.w=[rnd(2.2,-2.2),rnd(1,-1),rnd(2.2,-2.2)]}},

  /* ---------- image par image ---------- */
  debut(){CAM.far=190;CAM.updateProjectionMatrix();$('etat').classList.add('serre');this.chute=0;this.nap=0;this.att=[];this.fr=this.fr2=null;for(const b of this.bouffees)this.monde.remove(b.m);this.bouffees=[];this.saut=null;this.voile=G.ph==='demo'?0:1;this.etage(0);this.pas=null;this.pieds=1;this.nappeC(4)},
  taille(){CAM.far=190;CAM.updateProjectionMatrix();const l=this.lieu;this.etage(this.k);this.vise(l)},
  nappeC(k){const L=this.lum[k].nappe,U=this.nappe.material.uniforms;U.c0.value.set(L[0]);U.c1.value.set(L[1])},
  bouffee(x,z,n,k=this.k,v=1){if(this.bouffees.length>90)return;for(let i=0;i<n;i++){const a=rnd(TAU),m=new T.Mesh(this.gPous,this.mPous[k].clone());m.position.set(x+Math.cos(a)*.3,.12+rnd(.3),z+Math.sin(a)*.3);m.renderOrder=6;this.monde.add(m);this.bouffees.push({m,vx:Math.cos(a)*rnd(3.4,1.3)*v,vz:Math.sin(a)*rnd(3.4,1.3)*v,t:0,d:rnd(1.5,.8),s:rnd(1.5,.7)})}},
  image(dt){const U=this.u;U.tps.value+=dt;const f=this.fonds[this.k];if(f.maj)f.maj(dt);
    this.voile=Math.max(0,this.voile-dt*.9);const N=this.nappe.material.uniforms;N.t.value+=dt;N.as.value=V.WH/V.H;N.a.value=Math.max(this.voile,this.nap||0);this.nappe.visible=N.a.value>.01;
    for(const c of this.cells){const m=c.m;if(!m.visible)continue;
      if(c.etat<2){c.y+=(c.cy-c.y)*Math.min(1,dt*16);let y=c.y,rx=c.cr[0],rz=c.cr[1];if(this.k===3){y+=Math.sin(G.clock*1.1+c.f)*.09;rx+=Math.sin(G.clock*.8+c.f)*.018;rz+=Math.cos(G.clock*.7+c.f)*.018}
        if(c.etat===1){y-=.06+Math.random()*.05;rx+=rnd(.03,-.03);rz+=rnd(.03,-.03)}m.position.y=y;m.rotation.x+=(rx-m.rotation.x)*Math.min(1,dt*16);m.rotation.z+=(rz-m.rotation.z)*Math.min(1,dt*16)}
      else{if((c.ret-=dt)>0)continue;const lac=this.k===0&&!this.chute,av=m.position.y;c.v-=dt*(lac&&av<-.6?1.6:15);if(lac&&av<-.7)c.v=Math.max(c.v*Math.exp(-dt*5),-1.5);m.position.y+=c.v*dt;const q=lac&&av<-.7?.25:1;m.rotation.x+=c.w[0]*dt*q;m.rotation.y+=c.w[1]*dt*q;m.rotation.z+=c.w[2]*dt*q;
        if(lac&&av>-.6&&m.position.y<=-.6&&!c.pl2){c.pl2=1;if(Math.random()<.5)gerbe({geo:this.gEcl[4],mat:this.mEcl[0],n:14,x:c.x,d:V.zP-c.z,ray:.6,v:[.5,2],vy:[2,5],t:[.05,.13],vie:1,eau:1,ombre:false})}
        if(m.position.y<-85)m.visible=false}}
    if(this.fer.tombe&&this.k===2){this.fer.vy-=13*dt;this.fer.position.y+=this.fer.vy*dt}
    this.bouffees=this.bouffees.filter(b=>{b.t+=dt;const k=b.t/b.d;if(k>=1){this.monde.remove(b.m);b.m.material.dispose();return false}const q=Math.exp(-dt*2.4);b.vx*=q;b.vz*=q;b.m.position.x+=b.vx*dt;b.m.position.z+=b.vz*dt;b.m.scale.setScalar(b.s*(1+k*2.4));b.m.material.opacity=.3*(1-k)*Math.min(1,k*9);return true});
    this.majPieds(dt)},
  /* les empreintes montrent le geste : elles décollent au départ et claquent au sol au moment de la cassure */
  majPieds(dt){const s=this.saut,p0=G.beat-Math.floor(G.beat);this.vuP=(this.vuP||0)+((this.pieds?1:0)-(this.vuP||0))*Math.min(1,dt*9);
    this.joueurs.forEach((g,i)=>{const A=this.P[this.lieu][i];g.visible=!!A&&this.vuP>.03;if(!g.visible)return;let x=A.x,z=A.z,marche=0;
      if(this.pas){const B=this.P[1-this.lieu][i],k=clamp(this.pas.k),e=lisse(k);x=lerp(A.x,B.x,e);z=lerp(A.z,B.z,e);marche=k<1?1:0}
      const c=this.cells.length&&this.k===3?Math.sin(G.clock*1.1)*.05+.1:0;g.position.set(x,.05+c,z);
      g.p.forEach((f,j)=>{let h=0,pul=0;if(s){const t=G.clock-s.t;if(s.genre==='saut'){if(t<0)pul=Math.max(0,1-(G.beat%1)*2.5)*.1*(s.b-G.beat<3.05?1:0);else if(t<REG.casse){const q=t/REG.casse;h=4*q*(1-q)}else pul=-.1*Math.max(0,1-(t-REG.casse)*5)}
          else if(s.genre==='tape'&&j===1){const q=G.beat-(s.b-1);if(q>0&&q<s.n){const r=q%1;h=.7*Math.sin(Math.PI*Math.pow(r,.7))}}}
        let pz=0;if(marche){const w=this.pas.k*7+(j?.5:0);h=Math.max(0,Math.sin(w*TAU/1))*.35;pz=Math.cos(w*TAU)*.22}
        const e=(1+pul+h*.42)*this.vuP;f.scale.setScalar(1);f.position.z=pz;f.h.scale.set((f.s<0?-1:1)*e,1,e);f.h.position.y=h*.5;f.o.scale.set(f.s*(1+h*.15)*this.vuP,1,(1+h*.15)*this.vuP);f.o.position.set(h*.42+.03,0,h*.36+.03)})})},

  /* ---------- impacts ---------- */
  impact(force,o={}){const k=this.k,P=this.P[this.lieu];G.choc=.5+force*.8;SOLSON[k](force);for(const p of P){this.bouffee(p.x,p.z,3+force*3|0);gerbe({geo:this.gEcl[k],mat:this.mEcl[k],n:10+force*16|0,x:p.x,y:.1,d:V.zP-p.z,ray:.5,v:[1,3.6+force*2],vy:[1.5,3+force*3.5],t:k===1?[.05,.26]:[.05,.2+force*.08],vie:1.3,rebond:.25})}},
  pousse(can,r,dur){this.fr={can,de:this.u.front.value[can],a:r,t:G.clock,dur}},
  motifs:[1,2,3,4].map(niv=>({niv,f:b=>J.partition(b,niv)})),
  /* tout se joue ici : la suite des gestes d'un étage */
  partition(b,niv){const k=niv-1;let t=b;
    this.evSaut(t+=5,'Prêts ?',1,()=>{this.pousse('x',2,.22)});
    const milieu=melange(niv===1?['tape']:niv===2?['piege']:niv===3?['tape','piege']:['piege']);
    for(const m of milieu)if(m==='tape'){t+=6;this.evTape(t);t+=2}else{t+=7;this.evPiege(t)}
    if(k<3){this.evSaut(t+=7,'Plus haut !',1.25,()=>{this.pousse('x',9,.5);this.pousse2('y',99,.55);this.tasse(.45,1)});}
    t+=3;this.evBouge(t);t+=6;
    this.evSaut(t+=6,'Plus fort !',1.6,()=>{this.vise(this.lieu);this.pousse2('z',99,.5);if(k<3)this.tasse(1);else for(const c of this.cells)if(!c.etat){const d=this.pres(c,1);if(d>1.3&&Math.random()<.75){c.del=rnd(.6);this.lache([c])}}});
    if(niv!==1){this.evCalme(t+3);t+=6}
    this.evSaut(t+=7,'Énorme saut !',2.2,()=>this.effondre(),'SAUTEZ !');
    const l=niv===4?11:7.5;this.evChute(t+1.6,l,k+1);return Math.ceil(t+1.6+l+(niv===4?0:2)-b)},
  pres(c,q){return Math.min(...this.P[q].map(p=>Math.hypot(p.x-c.ox,p.z-c.oz)))},
  pousse2(can,r,dur){this.fr2={can,de:this.u.front.value[can],a:r,t:G.clock,dur}},
  evSaut(b,avant,force,fait,cri='SAUTEZ !'){ev({b,compte:avant,annonce:5,tient:1.3,reste:3,picto:'saute',verbe:cri,maj(e,k){if(k<3.6&&k>-2&&J.saut!==e.s)J.saut=e.s=e.s||{genre:'saut',b,t:1e9};if(e.s&&!e.s.ti)for(const n of[3,2,1])if(!e['c'+n]&&k<=n&&k>0){e['c'+n]=1;SONF.top(n)}
      if(e.s&&e.s.ti&&!e.imp&&G.clock-e.s.t>=REG.casse){e.imp=1;J.impact(force);fait()}},action(e){e.s=J.saut=e.s||{genre:'saut',b};e.s.t=G.clock;e.s.ti=1;SONF.top(0);SON.saut()}})},
  evTape(b){for(let i=0;i<3;i++)ev({b:b+i,annonce:i?1:4,court:1,tient:i===2?.7:0,picto:'casse',verbe:'Tape du pied !',sous:'Trois fois, en rythme',maj(e,k){if(!i&&k<1.05&&!e.s)J.saut=e.s={genre:'tape',b,n:3,t:0}},action(){J.impact(.45);J.pousse('x',2.6+i*.7,.2)}})},
  evPiege(b){ev({b,compte:'Prêts ?',annonce:5,tient:3,reste:4.5,picto:'statue',coul:COUL.statue,verbe:'STATUE !',sous:'Piège ! Tu as sauté ? Un gage pour toi.',maj(e,k){if(k<3.6&&k>0&&!e.s)J.saut=e.s={genre:'saut',b,t:1e9};for(const n of[3,2,1])if(!e['c'+n]&&k<=n&&k>0){e['c'+n]=1;SONF.top(n)}},action(){J.saut=null;SONF.piege()}})},
  /* la zone des anciennes places rougit, les empreintes partent, puis tout ce rouge tombe */
  evBouge(b){ev({b:b+4,annonce:4.3,tient:.2,picto:'marche',verbe:'Suis tes pas !',sous:'Le rouge va s’effondrer',reste:4,
      maj(e,k){if(k<4&&!e.d){e.d=1;const L=J.cells.filter(c=>!c.etat&&(J.k===3?J.P[0].some(p=>Math.hypot(p.x-c.ox,p.z-c.oz)<.01):J.pres(c,0)<1.3&&J.pres(c,1)>J.pres(c,0)+.25&&J.pres(c,1)>1.05));e.L=L;J.alerte(L);SONF.alarme()}
        if(k<3.4&&k>.0&&!e.fin){J.pas={k:(3.4-k)/3}}if(k<=.35&&!e.fin){e.fin=1;J.pas=null;J.vise(1)}},
      action(e){if(!e.fin){e.fin=1;J.pas=null;J.vise(1)}for(const c of e.L)c.del=rnd(.28);J.lache(e.L);G.choc=.9;SOLSON[J.k](1.3);if(J.k<3)for(const p of J.P[0])J.bouffee(p.x,p.z,5);J.u.front.value.x=99;J.u.front.value.z=-1}})},
  evCalme(b){ev({b,annonce:.9,tient:2.6,reste:4,picto:'statue',verbe:'Plus un geste…',sous:'Écoute, ça craque',action(){SONF.grince();J.saut=null},maj(e,k,dt){if(k<0&&k>-2.6&&Math.random()<dt*4){const c=un(J.cells.filter(c=>!c.etat));if(c){c.cy-=.07;c.cr=[rnd(.08,-.08),rnd(.08,-.08)];if(ok())SON.craque()}}}})},
  effondre(){this.morceaux();this.pieds=0;for(const c of this.cells)if(c.etat<2){c.del=this.pres(c,this.lieu)*.13+rnd(.12);this.lache([c])}G.choc=1.8;setTimeout0(()=>{this.fer.tombe=1},.35);
    for(const c of this.cells)if(Math.random()<.35)gerbe({geo:this.gEcl[this.k],mat:this.mEcl[this.k],n:6,x:c.x,d:V.zP-c.z,ray:.7,v:[.5,2.4],vy:[1,6],t:[.05,.34],vie:1.8,y0:-60,ombre:false});SOLSON[this.k](2.4);SON.boum(1)},
  /* chute de b à b+l : la nappe monte, l'étage change derrière elle, le sol suivant arrive et claque */
  evChute(b,l,k){ev({b:b+l,compte:k===4?'Tu voles !':'Tu tombes !',pret:'tombe',annonce:l-.4,tient:1.2,reste:3,picto:'refuge',coul:COUL.tombe,verbe:'ACCROUPI !',sous:'',chute:1,
      maj(e,q){const t=l-q;/* temps depuis le début de la chute */if(t<0||e.passe)return;J.saut=null;if(!e.d){e.d=1;J.chute=1;J.nappeC(J.k);SONF.vent(l/G.bps)}
        const mi=l-2.6;if(!e.sw){J.monde.position.y=Math.min(14,t*t*(k===4?.35:2.2));J.nap=lisse((t-(k===4?mi-2.4:.6))/1.9);if(k===4)J.fonds[3].position.y=t*t*.33;if(t>=mi){e.sw=1;J.nappeC(k===4?4:J.k);J.fonds[3].position.y=0;J.etage(k);J.pieds=0}}
        if(e.sw){const u=clamp((t-mi)/2.6);J.monde.position.y=-34*(1-u);J.nap=1-lisse((u-.12)/.6)}
        for(const n of[3,2,1])if(!e['c'+n]&&q<=n&&q>0){e['c'+n]=1;SONF.top(n)}},
      action(){J.nap=0;J.monde.position.y=0;J.chute=0;if(!J.casse)J.casse=0;G.choc=1.5;SON.boum(1);for(const p of J.P[0])J.bouffee(p.x,p.z,7,J.k,1.4);if(J.k<4)J.pieds=1;else{J.u.front.value.x=99;SOLSON[4](1);for(const p of J.P[0])gerbe({geo:J.gEcl[4],mat:J.mEcl[4],n:60,x:p.x,d:V.zP-p.z,ray:1,v:[1,4],vy:[2,8],t:[.05,.2],vie:2})}}})},
  camera(){/* avancée des fissures, à chaque image */for(const f of[this.fr,this.fr2])if(f){const k=clamp((G.clock-f.t)/f.dur);this.u.front.value[f.can]=lerp(f.de,Math.min(f.a,22),k);if(k>=1){if(f.a>22)this.u.front.value[f.can]=99;if(f===this.fr)this.fr=null;else this.fr2=null}}
    this.att=(this.att||[]).filter(a=>G.clock<a.t||(a.f(),false))},

  /* tambours sourds et basse, plus pressants d'étage en étage ; silence pendant le compte à rebours et la chute */
  musique(s,m,a,d,lv){if(this.chute)return;const s0=this.saut,cpt=s0&&s0.genre==='saut'&&s0.b-G.beat<3.2&&s0.b-G.beat>-1.5;const A=[[45,57,60,64],[43,55,58,62],[41,53,57,60],[38,50,53,57]][this.k]||[48,60,64,67],r=[0,0,-4,-2][m>>1&3];
    if(s===0&&!(m&1))for(const n of A.slice(1))INS.nappe(a,n+r+12,d*31,.03);if(cpt)return;
    if([0,3,6,10].includes(s))INS.basse(a,A[0]+r-(A[0]>40?12:0),d*2,.42);if(s===0||s===8||(lv>2&&s===14))INS.pied(a,.8);if(s===4||s===12)INS.caisse(a,.2);if(s%2===0||lv>2)INS.char(a,s%4===2?.07:.035);
    const q=[0,,,1,,,2,,3,,,2,,1,,,][s];if(q!=null&&(m&3)!==3)(this.k===1?INS.cloche:this.k===2?INS.bois:INS.corde)(a,A[q]+r+12,this.k===1?.07:.1)}});
const setTimeout0=(f,s)=>{(J.att=J.att||[]).push({t:G.clock+s,f})};
/* sons : compte à rebours aux tambours, et une cassure par matière */
const SONF={
  top(n){const f=n?[0,150,130,110][n]:210;son(f,.35,.55,'sine',0,f*.5);vent(.09,.3,n?1400:3200,0,1);if(!n)son(660,.18,.12,'triangle')},
  piege(){son(440,.5,.16,'square',0,110);son(311,.7,.12,'triangle',.08,80)},
  alarme(){for(let i=0;i<4;i++)son(i%2?587:740,.16,.12,'triangle',i*.2)},
  grince(){for(let i=0;i<5;i++)son(rnd(190,90),rnd(.9,.4),.07,'sawtooth',i*.38,rnd(120,60));vent(1.8,.12,260,0,4)},
  vent(d){vent(d,.42,300,0,.8,'bandpass',1500,d*.7);vent(d,.18,2400,0,.5,'highpass',5200,d*.8)}};
const SOLSON=[
  f=>{SON.glace(.5+f*.3);son(900,.5,.1*f,'sine',.02,140);son(1500,.35,.06*f,'sine',.05,260);son(70,.5,.35*f,'sine',0,32)},
  f=>{vent(.07,.6,5200,0,.7,'highpass');vent(.35+f*.3,.2*f,7500,.02,.6,'highpass');son(95,.3,.35*f,'sine',0,40);for(let i=0;i<8+f*12;i++)son(rnd(7800,2600),rnd(.35,.08),.035,'sine',.02+rnd(.25+f*.5))},
  f=>{SON.boum(.35+f*.28);vent(.18,.55,1100,0,.8,'lowpass',200);for(let i=0;i<4+f*7;i++)vent(rnd(.1,.03),.28,rnd(1900,300),.05+rnd(.3+f*.5),2)},
  f=>{SON.boum(.3+f*.25);for(let i=0;i<4+f*7;i++)vent(rnd(.12,.04),.26,rnd(1300,240),.03+rnd(.3+f*.5),1.6)},
  f=>{vent(.6,.5,500,0,.6,'lowpass',160);son(75,.4,.5,'sine',0,30)}];
