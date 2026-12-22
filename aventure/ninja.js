/* Parcours ninja : une course de sept ceintures sur les toits d'une vieille ville japonaise, du couchant à l'aube.
   Un ninja court devant et montre le geste un peu avant les joueurs : il saute, change de couloir, se fige.
   Le sol est bâti d'un trou au suivant (toit, pont, dojo, pierre, laque) au-dessus d'une rue qui vit en contrebas. */
'use strict';
Object.assign(PICTO,{
  tourne:bonhomme([50,20],['M50 35V58','M50 40L30 34','M50 40L70 46','M50 58L42 82','M50 58L58 82'],'<path d="M20 74A34 14 0 1 0 80 70M80 70L90 78M80 70L70 80" stroke-width="6"/>'),
  equilibre:bonhomme([50,17],['M50 32V56','M50 38L14 32','M50 38L86 32','M50 56L46 84','M50 56L56 84'],'<path d="M30 92H70" stroke-width="9"/>')});
Object.assign(COUL,{tourne:'#c3a8ff',equilibre:'#7fe08a'});
/* avance du ninja sur les joueurs, en unités (1 unité = 25 cm sur une image de 2,5 m) */
const DN=3.5;
const CEINTURES=[['blanche','#f4f1ea'],['jaune','#f5c518'],['orange','#ee7a1c'],['verte','#2f9e4f'],['bleue','#2a62c9'],['marron','#7a4a26'],['noire','#17181c']];
jeu('ninja',{nom:'Parcours ninja',mot:'Cours sur les toits du couchant à l’aube : saute les ruelles, fuis les shurikens, casse les planches, traverse sur les bambous et gagne ta ceinture noire.',
  regles:['Chacun se place dans un couloir, sur ses empreintes, face au haut de l’image. Le ninja qui court devant montre le geste.','Ruelle et sabre : saute. Shuriken et lame géante : quitte le couloir rouge. Planches : casse-les d’un coup de talon.','Bambous : avance un pied devant l’autre sans tomber. Lanterne du garde : ne bouge plus. Fumigène : un tour sur toi-même.','Sept ceintures, de la blanche à la noire, environ cinq minutes, puis une nouvelle course repart toute seule.'],
  sansVoyants:1,bpm:82,pas:1.75,incl:19,LVmax:4,fin:'Ceinture noire !',compteur:()=>'Ceinture '+CEINTURES[clamp(G.lv,1,7)-1][0],finTxt:()=>'Le jour se lève et la ville vous salue, maîtres ninjas. Nouvelle course dans un instant.',
  niveaux:[
    {titre:'Saute les ruelles !',txt:'Ceinture blanche. Quand le vide arrive à tes pieds, saute d’un toit à l’autre.',picto:'saute',n:6},
    {titre:'Gare aux shurikens !',txt:'Ceinture jaune. Une étoile d’acier file dans le couloir rouge : change de côté.',picto:'bouge',n:7},
    {titre:'Casse les planches !',txt:'Ceinture orange. Dans le dojo, un grand coup de talon quand la pile arrive.',picto:'casse',n:7},
    {titre:'Traverse sur les bambous !',txt:'Ceinture verte. Un pied devant l’autre, bras écartés, au-dessus du vide.',picto:'equilibre',n:7},
    {titre:'La ronde du garde !',txt:'Ceinture bleue. Quand sa lanterne fouille le toit, ne bouge plus et retiens ton souffle.',picto:'statue',n:7},
    {titre:'Le sabre et la fumée !',txt:'Ceinture marron. Saute par-dessus le sabre, et tourne sur toi-même dans la fumée.',picto:'tourne',n:8},
    {titre:'L’épreuve du maître !',txt:'Ceinture noire. Sa lame géante fend le palais : quitte le rouge, puis enchaîne tout.',picto:'bouge',n:12}],
  /* l'heure avance à chaque ceinture : soleil, ciel, brume, force des lanternes */
  heures:[
    {s:'#ffd9ae',f:2.4,c:'#ffd9c0',h:.62,b:'#b98a78',l:3},{s:'#ffb072',f:2.4,c:'#f3c3c0',h:.62,b:'#a06a6c',l:7},{s:'#ffd2a0',f:2,c:'#ffe0c0',h:.72,b:'#6b4a58',l:12},
    {s:'#f0b8a8',f:1.75,c:'#c3bfe6',h:.8,b:'#4a4470',l:15},{s:'#a9c4ff',f:1.45,c:'#8fa8e8',h:.8,b:'#1f2b52',l:19},{s:'#b4ccff',f:1.5,c:'#90a4e4',h:.85,b:'#262a54',l:19},{s:'#ffd0b0',f:2.2,c:'#ffd2dc',h:.7,b:'#a77a92',l:9}],
  sols:['toit','pont','dojo','pierre','toit','pont','laque'],
  monte(){this.temps={value:0};this.matieres();this.modeles();
    this.soleil=eclaire({ciel:0xffd9c0,sol:0x4a3a3c,hemi:.62,soleil:0xffc98a,force:2.5,pos:[-9,12,-6],flou:3,env:ciel({haut:'#5a6ea6',bas:'#f2b58c',sol:'#4b3a3f',nuages:'#ffd8c4',dens:.5,soleil:[.3,.34,.1,'#ffd39a']})});
    this.hemi=sc.children.find(o=>o.isHemisphereLight);sc.fog=new T.Fog(0xb98a78,22.5,37);
    this.rue=new T.Mesh(new T.PlaneGeometry(46,46),this.mRue);this.rue.rotation.x=-Math.PI/2;this.rue.position.y=-9;sc.add(this.rue);
    /* passants sous leurs ombrelles, tout en bas */
    this.ombrelles=new T.InstancedMesh(this.gOmbrelle,this.mOmbrelle,34);this.ombrelles.frustumCulled=false;this.pas0=Array.from({length:34},(_,i)=>{this.ombrelles.setColorAt(i,_c.set(un(['#c8362c','#e9dcc0','#d98a2b','#7b4a86','#3f6f8c','#e6a3ac'])));return{x:rnd(11,-11),d:rnd(26),v:rnd(.7,-.7)||.3,r:rnd(TAU)}});sc.add(this.ombrelles);
    this.lampes=Array.from({length:4},()=>{const l=new T.PointLight(0xff9a48,0,7.5,2);l.position.set(0,-20,0);sc.add(l);return l});this.nl=0;
    this.garde=new T.SpotLight(0xffdc9a,0,40,.13,.45,1);this.garde.position.set(0,17,-9);sc.add(this.garde,this.garde.target);
    /* couloirs rouges */
    this.mZone=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:this.temps,a:{value:new T.Vector4},l:{value:4},n:{value:2}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`varying vec3 w;uniform float t,l,n;uniform vec4 a;void main(){float u=w.x/l+n*.5,i=floor(u);if(i<0.||i>=n)discard;float al=i<.5?a.x:i<1.5?a.y:i<2.5?a.z:a.w,d=(.5-abs(fract(u)-.5))*l-.1;if(d<0.||al<.01)discard;float h=smoothstep(.46,.5,abs(fract((w.x+w.z)*.62-t*.35)-.5)+.23);
       gl_FragColor=vec4(.86,.05,.03,(mix(.3,.62,h)+.3*(1.-smoothstep(.08,.14,d)))*al);
       #include <encodings_fragment>
      }`});this.zone=new T.Mesh(new T.PlaneGeometry(30,30),this.mZone);this.zone.rotation.x=-Math.PI/2;this.zone.position.y=.07;this.zone.renderOrder=2;sc.add(this.zone);
    /* feuilles d'érable et pétales portés par le vent */
    this.feuilles=new T.InstancedMesh(this.gFeuille,this.mFeuille,46);this.feuilles.castShadow=true;this.feuilles.frustumCulled=false;this.fe=Array.from({length:46},(_,i)=>{this.feuilles.setColorAt(i,_c.set(un(['#c22d1c','#e0552a','#d98324','#f0b7c0','#f4ccd2'])));return[rnd(),rnd(),rnd(),rnd(.6,.25),rnd(TAU)]});sc.add(this.feuilles);
    /* fumée : volutes qui gonflent au-dessus du sol */
    this.fumee=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),this.mFumee,64);this.fumee.frustumCulled=false;this.fumee.renderOrder=3;this.fumee.visible=false;this.fu=Array.from({length:64},()=>[rnd(1,-1),rnd(1,-1),rnd(),rnd(TAU),rnd(1,-1)]);sc.add(this.fumee);
    this.heros=this.ninja();sc.add(this.heros);this.traces=[]},

  matieres(){const n=1024;
    {/* toit de tuiles : canaux creux, couvre-joints ronds, rangs qui se chevauchent, usure et mousse */
      const g=nuage(n,5,6,.6,21),f=nuage(n,60,3,.6,22),h=new Float32Array(n*n),r=graine(5),P=Array.from({length:64},()=>r()),X=new Float32Array(n*n),Y=new Float32Array(n*n);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,u=(x/128)%1,v=1-(y/128)%1,c=Math.abs(u-.5);X[k]=c;Y[k]=v;h[k]=c<.2?30*Math.sqrt(1-(c/.2)**2)+9+v*7:((c-.2)/.3)*((c-.2)/.3-1)*4*-3-6+((v+.0)%1)*8;h[k]+=f[k]*.35}
      const base=[46,56,76],clair=[92,106,130],terre=[112,84,68],mousse=[84,96,52];
      this.toit=varie(matStd(matiere({n,h,force:.42,col(k,x,y,o){const id=(x>>7)+(y>>7)*8,t=P[id];mel(base,clair,t*.55+f[k]*.14+g[k]*.25+.2,o);if(t>.92)mel(o,terre,.3,o);mel(o,mousse,lisse((g[k]-.18)*3)*(X[k]>.16&&X[k]<.34?.75:.18),o);const s=(X[k]>.19&&X[k]<.225?.42:1)*(Y[k]<.05?.22:Y[k]<.13?.62:Y[k]>.93?1.25:1);for(let j=0;j<3;j++)o[j]*=s},rug:k=>clamp(.36+g[k]*.25+f[k]*.08,.2,.8)}),{envMapIntensity:.8}),.3,.12)}
    {/* pont et galerie : larges planches de cèdre patinées */
      const C=rectangles(n,2,9,31,.41),g=nuage(n,4,5,.6,32),f=nuage(n,90,3,.7,33),h=new Float32Array(n*n),v=new Float32Array(n*n);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,i=C.I[k];v[k]=Math.sin(y*.24+g[k]*9+i*5)*.5+f[((y*3+i*57)%n)*n+(x>>4)]*.8;h[k]=lisse(C.B[k]*40)*6+v[k]*.6}
      this.pont=varie(matStd(matiere({n,h,force:.8,col(k,x,y,o){const p=C.P[C.I[k]];mel([112,62,34],[196,130,78],v[k]*.28+.3+p[2]*.5,o);const b=lisse(C.B[k]*44);for(let j=0;j<3;j++)o[j]*=.14+.86*b},rug:k=>clamp(.42+g[k]*.3+v[k]*.08,.18,.8)}),{envMapIntensity:.7}),.3,.12)}
    {/* tatamis : paille tressée, lisières de tissu vert et or */
      const f=nuage(n,120,2,.7,41),g=nuage(n,4,4,.6,42),h=new Float32Array(n*n),L=new Float32Array(n*n),r=graine(9),P=Array.from({length:16},()=>r());
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x,j=y>>8,yy=(y&255),xx=(x+(j&1?256:0))&511,by=Math.min(yy,255-yy),bx=Math.min(xx,511-xx);L[k]=by<20?1:0;const nat=Math.sin(x*TAU/8)*.8+Math.sin(y*TAU/16+(x>>3&1)*Math.PI)*.5;h[k]=(Math.min(by,bx,5)/5)*7+(L[k]?Math.sin((x+y)*TAU/6)*.4:nat)}
      this.dojo=varie(matStd(matiere({n,h,force:.55,col(k,x,y,o){const j=y>>8,i=((x+(j&1?256:0))>>9)&1,t=P[j*2+i],bx=Math.min((x+(j&1?256:0))&511,511-((x+(j&1?256:0))&511)),by=Math.min(y&255,255-(y&255));mel([172,160,96],[216,200,138],.4+t*.35+f[k]*.4+g[k]*.25+Math.sin(x*TAU/8)*.08,o);
          if(L[k]){const m=((x%32)-16)**2+(((by-10))*1.6)**2;m<46?mel([190,146,66],[222,180,92],f[k]+.5,o):mel([24,54,44],[38,76,60],f[k]+.5,o)}const s=Math.min(by,bx)<2.5?.3:1;for(let q=0;q<3;q++)o[q]*=s},rug:k=>L[k]?.6:.78}),{envMapIntensity:.4}),.25,.06)}
    {/* cour du temple : dalles de granit, mousse dans les joints */
      const w=nuage(n,5,4,.5,51),C=cellules(n,5,5,.75,.75,52,1,w,.012),g=nuage(n,6,6,.6,53),f=nuage(n,110,3,.75,54),h=new Float32Array(n*n);for(let k=0;k<h.length;k++)h[k]=lisse(C.B[k]*7)*15+g[k]*4+f[k]*1.3;
      this.pierre=varie(matStd(matiere({n,h,force:.55,col(k,x,y,o){mel([84,88,92],[142,144,142],C.P[C.I[k]][2]*.6+f[k]*.5+.2+g[k]*.2,o);const m=clamp(lisse(1-C.B[k]*6.5+g[k]*.5)*1.1+lisse((g[k]-.3)*4)*.55);mel(o,[74+f[k]*26,100+f[k]*34,40],m,o)},rug:k=>clamp(.62+g[k]*.3+(1-lisse(C.B[k]*7))*.3,.35,.95)}),{envMapIntensity:.6}),.25,.12)}
    {/* palais : laque sombre et vagues d'or (seigaiha) */
      const g=nuage(n,5,5,.6,61),h=new Float32Array(n*n),O=new Float32Array(n*n),R=128;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){const k=y*n+x;let q=0;/* l'écaille du dessus est celle de la rangée la plus basse qui couvre le point */
          for(let j=3;j>=0&&!q;j--){const l=(y>>6)+j,cy=l*64,dx=((x+((l&1)?64:0))%128)-64,d=Math.hypot(dx,y-cy);if(d<64){const u=d/64;q=u>.92?1:u>.66&&u<.74?.8:u>.42&&u<.5?.6:u<.2?.5:.001}}O[k]=q>.01?q:0;h[k]=(O[k]>0?3:0)+g[k]*.8}
      this.laque=varie(matStd(matiere({n,h,force:.5,col(k,x,y,o){mel([66,8,12],[112,18,20],g[k]*.6+.5,o);if(O[k])mel(o,[232,176,76],O[k]*.92*clamp(1.05-Math.max(0,g[k])*.7),o)},rug:k=>O[k]?.34:.16+Math.max(0,g[k])*.14}),{envMapIntensity:.85}),.2,.06)}
    const bois=(c,r=.55)=>new T.MeshStandardMaterial({color:c,roughness:r,map:this.grain,envMapIntensity:.6});
    this.grain=peinte(256,1024,(c,w,h)=>{c.fillStyle='#d8d2ca';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){c.globalAlpha=rnd(.3,.05);c.fillStyle=un(['#8a7f74','#fffaf0','#6b5f55']);c.fillRect(rnd(w),rnd(h),rnd(3,1),rnd(400,40))}c.globalAlpha=1},1);
    this.mSombre=bois(0x4a2f20);this.mVermillon=bois(0xc2321c,.4);this.mPin=bois(0xf0cc94,.6);this.mTuile=new T.MeshStandardMaterial({color:0x47536a,roughness:.38,envMapIntensity:.8});this.mSocle=new T.MeshStandardMaterial({color:0x7d7a78,roughness:.85});
    this.mOr=new T.MeshStandardMaterial({color:0xe0a848,metalness:.95,roughness:.28,envMapIntensity:1.3});this.mAcier=new T.MeshStandardMaterial({color:0xc3ccd6,metalness:.92,roughness:.2,envMapIntensity:1.7});this.mFil=new T.MeshStandardMaterial({color:0xf4f8fc,metalness:.6,roughness:.12,envMapIntensity:1.8,emissive:0x8fa8c0,emissiveIntensity:.25});this.mAcierNoir=new T.MeshStandardMaterial({color:0x2b3038,metalness:.8,roughness:.4,envMapIntensity:1.1});this.mCorde=new T.MeshStandardMaterial({color:0xc9a468,roughness:.9});
    /* façade éclairée de l'intérieur : panneaux de papier, bois sombre */
    const fac=(em)=>peinte(1024,512,(c,w,h)=>{c.fillStyle=em?'#000':'#2c1c14';c.fillRect(0,0,w,h);for(let k=0;k<4;k++)for(const y of[40,290]){const x=k*256+22,L=212,H=190,g=c.createRadialGradient(x+L/2,y+H/2,10,x+L/2,y+H/2,190);g.addColorStop(0,'#ffe2a6');g.addColorStop(1,em?'#7a3f14':'#d99a55');c.fillStyle=g;c.fillRect(x,y,L,H);c.fillStyle=em?'#000':'#2c1c14';for(let i=1;i<4;i++)c.fillRect(x+i*L/4-3,y,6,H);for(let i=1;i<4;i++)c.fillRect(x,y+i*H/4-3,L,6)}},1);
    this.mMur=new T.MeshStandardMaterial({map:fac(0),emissiveMap:fac(1),emissive:0xffb060,emissiveIntensity:.5,roughness:.8});
    /* la rue, vue de très haut : pavés, flaques de lumière chaude, étals */
    this.mRue=new T.MeshBasicMaterial({map:peinte(1024,1024,(c,w,h)=>{c.fillStyle='#3a3340';c.fillRect(0,0,w,h);for(let i=0;i<5200;i++){c.globalAlpha=rnd(.45,.1);c.fillStyle=un(['#544a56','#2a2530','#665a60','#4a3f45']);c.fillRect(rnd(w),rnd(h),rnd(17,8),rnd(10,6))}
      for(let i=0;i<26;i++){const x=rnd(w),y=rnd(h),r=rnd(110,50);for(const dx of[-w,0,w])for(const dy of[-h,0,h]){const g=c.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);g.addColorStop(0,'rgba(255,186,96,.85)');g.addColorStop(.12,'rgba(255,160,70,.5)');g.addColorStop(1,'rgba(255,130,50,0)');c.globalAlpha=1;c.fillStyle=g;c.fillRect(0,0,w,h)}}
      for(let i=0;i<18;i++){const x=rnd(w-90),y=rnd(h-60);c.globalAlpha=1;c.fillStyle='rgba(0,0,0,.4)';c.fillRect(x+6,y+8,70,40);for(let k=0;k<7;k++){c.fillStyle=k%2?'#e4d9c4':un(['#a8322a','#2c5b78','#8a6a2a']);c.fillRect(x+k*10,y,10,40)}}},1)});this.mRue.map.repeat.set(3,3);
    this.mOmbrelle=new T.MeshStandardMaterial({map:peinte(256,256,(c,w)=>{c.fillStyle='#fff';c.fillRect(0,0,w,w);for(let i=0;i<24;i++){c.fillStyle='rgba(40,20,10,.35)';c.fillRect(i*w/24,0,2,w)}c.fillStyle='rgba(30,15,10,.75)';c.fillRect(0,0,w,14);c.fillStyle='rgba(255,255,255,.95)';c.fillRect(0,w*.58,w,24)}),roughness:.7,emissive:0x2a1a12});
    this.mFeuille=new T.MeshStandardMaterial({roughness:.6,side:T.DoubleSide});
    this.mPapier=new T.MeshStandardMaterial({color:0xc02c1a,emissive:0xff5a20,emissiveIntensity:.5,roughness:.7,map:peinte(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#b88');g.addColorStop(.5,'#fff');g.addColorStop(1,'#b88');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='rgba(60,5,0,.5)';for(let y=8;y<h;y+=20)c.fillRect(0,y,w,3)})});
    this.mPapier.emissiveMap=this.mPapier.map;
    /* bambou : fibres, vert doré */
    this.mBambou=new T.MeshStandardMaterial({vertexColors:true,roughness:.32,envMapIntensity:.9});
    this.mTissu=new T.MeshStandardMaterial({color:0x20222b,roughness:.82});this.mPeau=new T.MeshStandardMaterial({color:0xd9a37c,roughness:.6});this.mCeinture=new T.MeshStandardMaterial({color:0xf4f1ea,roughness:.65,side:T.DoubleSide,emissiveIntensity:.18});
    this.mFumee=new T.MeshBasicMaterial({map:peinte(256,256,(c,w)=>{const F=nuage(256,4,5,.6,71),d=c.createImageData(w,w);for(let y=0;y<w;y++)for(let x=0;x<w;x++){const k=y*w+x,r=Math.hypot(x-128,y-128)/128,q=clamp(.62+F[k]*.55);d.data[k*4]=d.data[k*4+1]=d.data[k*4+2]=170+85*q;d.data[k*4+3]=255*lisse((1-r)*1.7)*clamp(q*1.2-.1)}c.putImageData(d,0,0)}),color:0xd9d2ea,transparent:true,depthWrite:false,opacity:0});
    this.mEclair=new T.MeshBasicMaterial({color:0xffd27a,toneMapped:false});
    this.mTraine=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{a:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float a;void main(){float b=smoothstep(0.,.08,u.x)*smoothstep(1.,.9,u.x);gl_FragColor=vec4(vec3(.62,.82,1.)*pow(u.y,2.2)*b*.3*a,1.);}'})},

  modeles(){this.gTuile=new T.CylinderGeometry(.165,.165,.5,18).rotateX(Math.PI/2);this.gCache=new T.CylinderGeometry(.2,.2,.07,24).rotateX(Math.PI/2);
    this.gOmbrelle=new T.ConeGeometry(.62,.3,24);
    this.gFeuille=(()=>{const P=[];for(const[a,r]of[[0,1],[.32,.5],[.75,.95],[1.1,.42],[1.62,.72],[2.1,.3],[2.95,.34],[3.08,.75],[3.2,.75],[3.33,.34],[4.18,.3],[4.66,.72],[5.18,.42],[5.53,.95],[5.96,.5]])P.push([Math.cos(a)*r*.15,Math.sin(a)*r*.15]);return new T.ShapeGeometry(forme(P))})();
    this.gEclat=new T.BoxGeometry(1,.12,.16);this.gEtincelle=new T.SphereGeometry(1,6,4);
    /* étoile d'acier à quatre branches, percée */
    {const P=[];for(let i=0;i<4;i++){const a=i/4*TAU;for(const[r,b]of[[1,0],[.42,.28],[.3,.785],[.62,1.2]])P.push([Math.cos(a+b)*r,Math.sin(a+b)*r])}const s=forme(P),t=new T.Path;t.absarc(0,0,.13,0,TAU,true);s.holes.push(t);this.gShuriken=new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelThickness:.05,bevelSize:.075,bevelOffset:-.075,bevelSegments:1,curveSegments:20}).rotateX(-Math.PI/2);this.gMoyeu=new T.TorusGeometry(.21,.045,8,30).rotateX(-Math.PI/2)}
    /* lame de sabre, longueur 1 : dos, puis fil clair ; courbure douce */
    const co=x=>.055*x*x,lame=(a,b,pt)=>{const P=[];for(let i=0;i<=24;i++)P.push([i/24*.955,co(i/24)+a]);P.push([1,co(1)+pt]);for(let i=24;i>=0;i--)P.push([i/24*(b<0?.965:.955),co(i/24)+b]);return forme(P)};
    this.gLame=new T.ExtrudeGeometry(lame(.022,-.006,.02),{depth:.01,bevelEnabled:true,bevelThickness:.004,bevelSize:.003,bevelSegments:1}).rotateX(-Math.PI/2);this.gFil=new T.ExtrudeGeometry(lame(-.006,-.026,.02),{depth:.006,bevelEnabled:true,bevelThickness:.003,bevelSize:.002,bevelSegments:1}).rotateX(-Math.PI/2);
    this.mTresse=new T.MeshStandardMaterial({map:peinte(512,128,(c,w,h)=>{c.fillStyle='#e8dfcb';c.fillRect(0,0,w,h);c.fillStyle='#16203c';for(let i=-1;i<9;i++)for(const s of[1,-1]){c.beginPath();const x=i*64;c.moveTo(x,s>0?0:h);c.lineTo(x+34,s>0?0:h);c.lineTo(x+98,s>0?h:0);c.lineTo(x+64,s>0?h:0);c.fill()}},1),roughness:.75});
    const L=[],vert=new T.Color('#8fa03a'),or=new T.Color('#c9ab4c'),noeud=new T.Color('#e4d58e');/* tige de bambou, longueur 1 selon z, rayon 1 */
    const P=[],C=[],N=9;for(let i=0;i<=N*8;i++){const f=(i/8)%1,e=Math.min(f,1-f);P.push(new T.Vector2(1+(e<.02?.13:e<.13?.05:0),i/(N*8)));C.push(e<.02?noeud:e<.13?new T.Color('#5f6b28'):vert.clone().lerp(or,(Math.floor(i/8)*.37%1)*.7+.15))}
    const g=new T.LatheGeometry(P,20),q=[],nb=P.length;for(let k=0;k<g.attributes.position.count;k++){const c=C[k%nb];q.push(c.r,c.g,c.b)}g.setAttribute('color',new T.Float32BufferAttribute(q,3));g.translate(0,-.5,0);g.rotateX(Math.PI/2);this.gBambou=g},

  sabre(L){const g=new T.Group(),k=L*.8;for(const[a,m]of[[this.gLame,this.mAcier],[this.gFil,this.mFil]]){const o=objet(a,m);o.scale.setScalar(k);g.add(o)}
    const t=objet(new T.CylinderGeometry(.052*k,.052*k,.012*k,32),this.mOr,-.004*k,0,0);t.rotation.z=Math.PI/2;const h=objet(new T.CylinderGeometry(.021*k,.023*k,.25*k,20),this.mTresse,-.135*k,0,0);h.rotation.z=Math.PI/2;const b=objet(new T.SphereGeometry(.025*k,16,12),this.mOr,-.262*k,0,0);for(const o of[t,h,b]){o.userData.propre=1;g.add(o)}
    const e=new T.Group();g.position.x=-L*.5+.262*k+.01*k;e.add(g);return e},

  /* repère de chaque joueur : deux semelles peintes à la craie, l'une devant l'autre sur les bambous ; elles s'effacent quand le vide passe dessous */
  empreintes(){for(const g of this.traces){sc.remove(g);g.userData.m.dispose()}this.gSemelle=this.gSemelle||new T.PlaneGeometry(.62,1.3).rotateX(-Math.PI/2);
    this.tSemelle=this.tSemelle||peinte(256,512,(c,w,h)=>{c.fillStyle='#fff';c.beginPath();c.moveTo(118,24);c.bezierCurveTo(196,20,232,96,214,196);c.bezierCurveTo(204,256,186,280,190,340);c.bezierCurveTo(196,436,166,490,118,490);c.bezierCurveTo(66,490,48,430,60,350);c.bezierCurveTo(68,290,34,250,34,170);c.bezierCurveTo(34,80,62,28,118,24);c.fill();
      c.globalCompositeOperation='destination-out';c.lineWidth=9;for(let y=70;y<230;y+=30){c.beginPath();c.moveTo(20,y+14);c.quadraticCurveTo(126,y-12,236,y+14);c.stroke()}c.fillRect(30,282,200,16);for(let y=372;y<460;y+=30)c.fillRect(30,y,200,8);const r=graine(8);for(let i=0;i<900;i++){c.globalAlpha=r()*.5;c.beginPath();c.arc(r()*w,r()*h,r()*4+1,0,TAU);c.fill()}});
    this.traces=tous(0).map((_,i)=>{const g=new T.Group(),m=new T.MeshBasicMaterial({map:this.tSemelle,transparent:true,depthWrite:false,toneMapped:false,color:0xfff3d6});for(const s of[-1,1]){const p=new T.Mesh(this.gSemelle,m);p.scale.x=-s;p.renderOrder=4;g.add(p)}g.userData.m=m;g.userData.a=1;g.userData.l=0;g.position.set(voie(i),.1,V.zP);sc.add(g);return g})},
  majEmpreintes(dt){const teinte=this.sols[this.niv(G.D)-1]==='dojo'?0x1f4336:0xfff3d6;const f=G.ev.find(e=>e.long&&G.beat>e.b-.5&&G.beat<e.b+e.long-.2),d=G.D,vide=!f&&this.vides.some(([a,b])=>d>a-.55&&d<b+.55),plein=G.ev.some(e=>e.pile&&Math.abs(defil(e.b)-d)<1.1);this.vides=this.vides.filter(v=>v[1]>d-3);
    for(const g of this.traces){const u=g.userData;u.a+=((vide||plein||G.ph==='fin'?0:1)-u.a)*Math.min(1,dt*14);u.l+=((f?1:0)-u.l)*Math.min(1,dt*7);u.m.opacity=u.a*.82;u.m.color.lerp(_c.set(teinte),Math.min(1,dt*3));g.position.y=.1+u.l*.14;g.children.forEach((p,k)=>{const s=k?1:-1;p.position.set(s*lerp(.42,.04,u.l),0,s*-lerp(0,.72,u.l));p.rotation.y=-s*lerp(.1,.02,u.l)})}},

  /* le ninja qui montre l'exemple */
  ninja(){const g=new T.Group(),c=new T.Group(),M=this.mTissu,cap=(r,l)=>new T.CapsuleGeometry(r,l,6,14);g.add(c);
    const tr=objet(new T.SphereGeometry(.36,24,18),M,0,1.02,0);tr.scale.set(1.12,1.15,.72);const te=objet(new T.SphereGeometry(.27,28,20),M,0,1.62,-.1);te.scale.set(.95,1.05,1.05);
    const ba=objet(new T.TorusGeometry(.262,.045,8,34),this.mCeinture,0,1.66,-.1);ba.rotation.x=Math.PI/2+.12;const vi=objet(new T.SphereGeometry(.2,18,12),this.mPeau,0,1.58,-.2);vi.scale.set(.95,.4,.9);const ce=objet(new T.TorusGeometry(.33,.07,10,34),this.mCeinture,0,.76,0);ce.rotation.x=Math.PI/2;ce.scale.y=.75;c.add(tr,te,ba,vi,ce);
    const sa=this.sabre(1.7);sa.rotation.set(0,Math.PI*.3,.12);sa.position.set(0,1.2,.33);c.add(sa);
    const m={};for(const s of[-1,1]){const b=new T.Group(),j=new T.Group();b.position.set(s*.4,1.3,0);const h=objet(cap(.115,.3),M,s*.05,-.18,0),a=objet(cap(.1,.28),M,s*.06,-.42,-.17),ma=objet(new T.SphereGeometry(.1,12,10),this.mPeau,s*.05,-.46,-.38);a.rotation.x=1.25;b.add(h,a,ma);
      j.position.set(s*.17,.75,0);const cu=objet(cap(.145,.3),M,0,-.22,0),mo=objet(cap(.115,.3),M,0,-.52,.12);mo.rotation.x=.5;const p=objet(new T.SphereGeometry(.13,14,10),M,0,-.7,.1);p.scale.set(.85,.6,1.6);j.add(cu,mo,p);c.add(b,j);m['b'+s]=b;m['j'+s]=j}
    /* écharpe : deux rubans qui flottent derrière */
    m.r=[-1,1].map(s=>{const n=14,q=new T.PlaneGeometry(.17,1,1,n),o=objet(q,this.mCeinture);o.frustumCulled=false;g.add(o);return{o,s,n}});g.userData=m;m.c=c;g.traverse(o=>{if(o.isMesh)o.receiveShadow=false});g.scale.setScalar(.95);return g},
  menerNinja(dt){const H=this.heros,m=H.userData,zN=V.zP-DN,av=DN/G.pas,b=G.beat+av;/* ce qui est sous ses pieds arrive av temps plus tard chez les joueurs */
    const arret=G.ev.some(e=>e.fige&&G.beat>=e.b-.4&&G.beat<e.b+e.fige);let y=0,danger=[],saute=0,poutre=0;
    for(const e of G.ev){if(e.trou&&!e.long||e.saute){const t=(b-e.b)/(e.saute?1.5:1);const q=e.saute?(G.beat-(e.b-DN/e.saute))/.8:t/.75;if(Math.abs(q)<1){y=Math.max(y,(1-q*q)*1.15);saute=1}}if(e.long&&b>e.b-1&&b<e.b+e.long+.6)poutre=1;if(e.rouge&&G.beat>e.b-4.2&&G.beat<e.b+(e.apres||.4))danger=e.rouge}
    if(danger.includes(this.voieN)||this.voieN>=V.n)this.voieN=un(Array.from({length:V.n},(_,i)=>i).filter(i=>!danger.includes(i))||[0])||0;
    else if(!poutre&&!danger.length&&!arret&&Math.random()<dt*.12)this.voieN=ent(V.n);
    const x=voie(this.voieN),dx=x-this.xN;if(!arret)this.xN+=dx*Math.min(1,dt*4.2);H.position.set(this.xN,y+(poutre?.1:0),zN);H.visible=G.ph!=='demo'||1;
    const ph=G.D*2.1,k=arret?0:saute?.25:1,s=Math.sin(ph);m.c.position.y=arret?lerp(m.c.position.y,-.42,.12):Math.abs(Math.cos(ph))*.09*k;m.c.rotation.set(arret?-.05:-.3-saute*.12,0,clamp(-dx*.16,-.35,.35));m.c.rotation.y=clamp(-dx*.3,-.5,.5)+(this.tourneN||0);
    for(const q of[-1,1]){m['b'+q].rotation.x=poutre||arret?0:saute?-1.5:-q*s*1.05;m['b'+q].rotation.z=poutre?q*1.35:saute?q*.7:arret?q*.35:q*.18;m['j'+q].rotation.x=arret?q*1.1:saute?(q>0?-1.2:.9):q*s*.95}
    m.r.forEach(({o,s,n})=>{const p=o.geometry.attributes.position,f=arret?.3:1;for(let i=0;i<=n;i++){const u=i/n,w=Math.sin(G.clock*(arret?1.6:7)-u*5+s)*.22*u*f,z=.18+u*(arret?.9:1.65),hy=1.6-u*(arret?1.1:.45)+Math.cos(G.clock*6-u*6+s*2)*.09*u;p.setXYZ(i*2,s*.05+s*u*.22+w-.085,hy+.02,z);p.setXYZ(i*2+1,s*.05+s*u*.22+w+.085,hy-.02,z)}p.needsUpdate=true;o.geometry.computeVertexNormals()})},

  debut(){$('etat').classList.add('serre');this.vides=[];this.empreintes();this.bas=-14;this.lp=Math.min(V.n*V.LV/2+.32,V.W/2+2);this.trous=[];this.dl=null;this.h=null;this.xN=0;this.voieN=0;this.tourneN=0;this.nuit=0;this.mZone.uniforms.l.value=V.LV;this.mZone.uniforms.n.value=V.n;this.mZone.uniforms.a.value.set(0,0,0,0);this.fumee.visible=false;for(const l of this.lampes)l.userData.o=null},
  taille(){this.lp=Math.min(V.n*V.LV/2+.32,V.W/2+2);this.mZone.uniforms.l.value=V.LV;this.empreintes()},
  niv(d){let n=1;for(const i of G.intros){if(i.d==null)i.d=defil(i.b);if(i.d<=d+.01)n=Math.max(n,J.niveaux.indexOf(i.N)+1)}return n},
  /* un morceau de bâtiment de d0 à d1 ; av / ap : ce bout donne sur le vide */
  morceau(d0,d1,s,av,ap){const l=d1-d0,o=(d0+d1)/2,L=this.lp,g=new T.Group(),q=new T.BoxGeometry(2*L,.4,l),uv=q.attributes.uv,p=q.attributes.position;for(let i=0;i<uv.count;i++)if(i>=8&&i<12)uv.setXY(i,p.getX(i)/7,(o-p.getZ(i))/7);
    const add=(ge,m,x,y,z,pr=1)=>{const e=objet(ge,m,x,y,z);if(pr)e.userData.propre=1;g.add(e);return e},bord=s==='pont'||s==='laque'?this.mVermillon:s==='pierre'?this.mSocle:s==='toit'?this.mTuile:this.mSombre;
    add(q,[this.mSombre,this.mSombre,this[s],this.mSombre,this.mSombre,this.mSombre],0,-.2,0);
    for(const k of[-1,1])s==='toit'?add(new T.CylinderGeometry(.2,.2,l,16).rotateX(Math.PI/2),bord,k*L,.06,0):add(new T.BoxGeometry(.24,.3,l),bord,k*L,.04,0);
    /* bout de toit : une tuile ronde au bout de chaque rang ; ailleurs, une poutre de rive */
    const rive=(z,k)=>{if(s==='toit'){const n=Math.floor(2*L/.875)+1,x0=Math.ceil((-L-.4375)/.875)*.875+.4375,A=[],B=new T.InstancedMesh(this.gTuile,this.mTuile,n),D=new T.InstancedMesh(this.gCache,this.mTuile,n);let c=0;for(let x=x0;x<L-.05&&c<n;x+=.875){B.setMatrixAt(c,_m.makeTranslation(x,.0,z+k*.02));D.setMatrixAt(c++,_m.makeTranslation(x,.0,z+k*.27))}B.count=D.count=c;B.castShadow=D.castShadow=true;B.frustumCulled=D.frustumCulled=false;g.add(B,D);add(new T.BoxGeometry(2*L,.22,.16),this.mSombre,0,-.3,z+k*.12)}
        else{add(new T.BoxGeometry(2*L+.3,.3,.3),bord,0,-.09,z-k*.02);if(s==='laque'||s==='pont')for(let i=0;i<=V.n;i++)add(new T.BoxGeometry(.34,.34,.36),this.mOr,clamp((i-V.n/2)*V.LV,-L,L),-.08,z-k*.02)}
        for(let x=-L+.5;x<L;x+=1.1)add(new T.BoxGeometry(.2,.26,.5),this.mSombre,x,-.55,z-k*.1)};
    if(av){rive(l/2,1);const w=new T.PlaneGeometry(2*L-.3,8),u=w.attributes.uv;for(let i=0;i<4;i++)u.setX(i,u.getX(i)*L/3.4);const m=add(w,this.mMur,0,-4.6,l/2-.3);m.castShadow=false}if(ap)rive(-l/2,-1);
    const e=pose(g,o,0,e=>{if(e.d+l/2-G.D<V.zP-V.zB-1.5)e.fini=1});e.marge=99},
  seuil(d,s){const g=new T.Group(),m=s==='laque'?this.mOr:this.mSombre,b=objet(new T.BoxGeometry(2*this.lp+.3,.16,.5),m,0,.03,0);b.userData.propre=1;g.add(b);pose(g,d,0)},
  image(dt){this.temps.value+=dt;const loin=G.D+(V.zP-V.zH)+4;
    while(this.bas<loin){const lv=this.niv(this.bas),s=this.sols[lv-1];if(this.dl&&this.dl!==s&&!this.av)this.seuil(this.bas,s);let f=this.bas+7,t=null;for(const i of G.intros)if(i.d>this.bas+.02&&i.d<f)f=i.d;for(const q of this.trous)if(q[0]>this.bas&&q[0]<=f){f=q[0];t=q}
      this.morceau(this.bas,f,s,!!this.av,!!t);this.dl=s;this.av=t;this.bas=t?t[1]:f;if(t)this.trous=this.trous.filter(q=>q!==t)}
    this.mRue.map.offset.y=(G.D%46)/46*3;
    this.pas0.forEach((p,i)=>{p.x+=p.v*dt*.5;if(Math.abs(p.x)>11)p.v*=-1;const z=((V.zP-(p.d-G.D)+13)%26+26)%26-13;_p.set(p.x,-8.3,z);_e.set(0,p.r+G.clock*.1,0);this.ombrelles.setMatrixAt(i,_m.compose(_p,_q.setFromEuler(_e),_s.setScalar(1)))});this.ombrelles.instanceMatrix.needsUpdate=true;
    /* l'heure qui passe */
    const h=this.heures[clamp(G.lv,1,7)-1],n=!this.h,H=this.h||(this.h={s:new T.Color,c:new T.Color,b:new T.Color,f:0,h:0,l:0}),k=n?1:Math.min(1,dt*.5);for(const a of'scb')H[a].lerp(_c.set(h[a]),k);for(const a of'fhl')H[a]+=(h[a]-H[a])*k;
    const gu=G.ev.find(e=>e.fige&&e.ronde&&G.beat>e.b-1.2&&G.beat<e.b+e.fige);this.nuit+=((gu?1:0)-this.nuit)*Math.min(1,dt*3);const q=1-this.nuit*.72;this.soleil.color.copy(H.s);this.soleil.intensity=H.f*q;this.hemi.color.copy(H.c);this.hemi.intensity=H.h*q;sc.fog.color.copy(H.b).multiplyScalar(q);this.mMur.emissiveIntensity=.25+H.l*.045;this.mPapier.emissiveIntensity=.35+H.l*.05;
    this.garde.intensity=this.nuit*62;if(gu){const t=(G.beat-gu.b)/gu.fige*TAU;this.garde.target.position.set(Math.sin(t*1.5)*V.W*.36,0,V.zP-1.6+Math.sin(t*2.2+1)*2.6);this.garde.position.x=Math.sin(t*.7)*3}
    for(const l of this.lampes){const o=l.userData.o;if(o&&!o.fini){l.position.set(o.lx,1.1,o.obj.position.z);l.intensity=H.l*(1+Math.sin(G.clock*9+o.lx+o.d)*.06)}else l.intensity=0}
    this.mCeinture.color.lerp(_c.set(CEINTURES[clamp(G.lv,1,7)-1][1]),Math.min(1,dt*2));this.mCeinture.emissive.copy(this.mCeinture.color);
    /* couloirs rouges */
    const A=[0,0,0,0];for(const e of G.ev)if(e.rouge){const t=G.beat-e.b,a=lisse((t+4.4)*2)*lisse(1-(t-.4)*3);for(const i of e.rouge)A[i]=Math.max(A[i],a)}this.mZone.uniforms.a.value.set(...A);
    /* fumée */
    const fu=G.ev.find(e=>e.fumee&&G.beat>e.b-.05&&G.beat<e.b+e.fumee+2.4);this.fumee.visible=!!fu;this.tourneN=0;if(fu){const t=G.beat-fu.b;this.tourneN=lisse(t/fu.fumee)*TAU*2;this.mFumee.opacity=lisse(t*3)*lisse((fu.fumee+2.2-t)/2.4)*.62;this.fu.forEach((p,i)=>{const e=lisse((t-p[2]*.5)/1.4),r=e*(2.4+p[2]*2.2)+t*.22;_p.set(p[0]*this.lp*(.55+e*.5),.7+p[2]*1.2,p[1]*V.H*.42*(.6+e*.5));_e.set(0,p[3]+t*p[4]*.35,0);this.fumee.setMatrixAt(i,_m.compose(_p,_q.setFromEuler(_e),_s.setScalar(r+.001)))});this.fumee.instanceMatrix.needsUpdate=true}
    /* feuilles au vent */
    const W=V.WH+3,HH=V.H+4,gel=gu?.25:1;this.fe.forEach((p,i)=>{p[1]+=dt*.07*gel;p[0]+=dt*.05*gel;p[2]+=dt*.05*gel;if(p[1]>1){p[1]=0;p[0]=rnd();p[2]=rnd()}const y=(1-p[1])*5+.05,z=(((p[2]+G.D/HH)%1)-.5)*HH;_p.set(((p[0]%1)-.5)*W+Math.sin(G.clock*1.4+p[4])*.4,y,z);_e.set(-1.2+Math.sin(G.clock*2+p[4])*.8,p[4]+G.clock*.7,Math.sin(G.clock*1.6+p[4])*.8);this.feuilles.setMatrixAt(i,_m.compose(_p,_q.setFromEuler(_e),_s.setScalar(p[3]*2)))});this.feuilles.instanceMatrix.needsUpdate=true;
    this.majEmpreintes(dt);this.menerNinja(dt)},

  decor(d){if(d<-4)return;const k=Math.round(d),L=this.lp,m=V.WH/2-L;
    /* lanternes de papier au bord, alternées ; elles pendent d'une potence posée hors des couloirs */
    if(((k%9)+9)%9===0)for(const s of[-1,1])this.lanterne(d+(s>0?4.5:0),s,L);
    /* toits voisins, plus bas */
    if(m>-.5&&((k%7)+7)%7===3)for(const s of[-1,1])this.voisin(d+rnd(1.5),s,L);
    if(m>1.4&&((k%8)+8)%8===5){const s=un([-1,1]);this.erable(d,s*(L+rnd(m*.7+.6,1.6)))}},
  lanterne(d,s,L){const g=new T.Group(),x=s*(L+.42),add=(ge,m,X,y,z)=>{const o=objet(ge,m,X,y,z);o.userData.propre=1;g.add(o);return o};const b=add(new T.SphereGeometry(.3,24,18),this.mPapier,x,.62,0);b.scale.y=1.25;for(const y of[.27,.98])add(new T.CylinderGeometry(.15,.15,.08,20),this.mSombre,x,y,0);add(new T.BoxGeometry(.7,.09,.09),this.mSombre,s*(L+.2),1.12,0);add(new T.BoxGeometry(.13,1.3,.13),this.mSombre,s*(L-.02),.5,0);const p=add(new T.ConeGeometry(.05,.3,8),this.mVermillon,x,.08,0);p.rotation.x=Math.PI;
    const o=pose(g,d,0,()=>{g.rotation.z=Math.sin(G.clock*1.3+d)*.012});o.lx=x+s*.35;const l=this.lampes[this.nl++%4];l.userData.o=o},
  voisin(d,s,L){const g=new T.Group(),w=rnd(6,4.6),l=rnd(5.6,4.6),h=.85,a=Math.atan2(h,w/2),c=Math.hypot(h,w/2)+.2;for(const k of[-1,1]){const ge=new T.PlaneGeometry(l,c),u=ge.attributes.uv,p=ge.attributes.position;for(let i=0;i<4;i++)u.setXY(i,p.getX(i)/7,p.getY(i)/7);ge.rotateZ(-k*Math.PI/2);ge.rotateX(-Math.PI/2);const m=objet(ge,this.toit,k*w/4,h/2,0);m.rotation.z=-k*a;m.userData.propre=1;g.add(m)}
    const f=objet(new T.CylinderGeometry(.22,.22,l+.2,14).rotateX(Math.PI/2),this.mTuile,0,h+.08,0);f.userData.propre=1;const b=objet(new T.BoxGeometry(w-.9,5,l-.7),this.mMur,0,-2.6,0);b.userData.propre=1;g.add(f,b);g.position.y=rnd(-2.6,-3.8);const o=pose(g,d,s*(L+w/2+rnd(1.6,1)));o.marge=6},
  erable(d,x){const g=new T.Group(),n=170,im=new T.InstancedMesh(this.gFeuille,this.mFeuille,n),P=Array.from({length:7},()=>[rnd(1.1,-1.1),rnd(.5,-.3),rnd(1.1,-1.1)]);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;const pal=un([['#b8281a','#d6442a','#8e1c16','#e2702c'],['#f0b4c0','#f7d3da','#e592a6','#fbe6ea']]);
    for(let i=0;i<n;i++){const c=un(P),a=rnd(TAU),r=rnd(.75);_p.set(c[0]+Math.cos(a)*r,c[1]+rnd(.4,-.4),c[2]+Math.sin(a)*r);_e.set(-Math.PI/2+rnd(.7,-.7),rnd(.6,-.6),rnd(TAU));im.setMatrixAt(i,_m.compose(_p,_q.setFromEuler(_e),_s.setScalar(rnd(2.3,1.3))));im.setColorAt(i,_c.set(un(pal)))}g.add(im);const t=objet(new T.CylinderGeometry(.12,.2,5,10),this.mSombre,0,-2.7,0);t.userData.propre=1;g.add(t);g.position.y=-.5;const o=pose(g,d,x,()=>{g.rotation.y=Math.sin(G.clock*.6+d)*.05});o.marge=5},

  motifs:[
    {niv:1,p:2,f(b,lv){J.ruelle(b);if(lv>1){J.ruelle(b+2);return 5}return 4}},
    {niv:2,p:2,min:2,f(b,lv){const a=ent(V.n),L=[a];if(V.n>2)L.push((a+1+ent(V.n-1))%V.n);J.shuriken(b+1,L);if(lv>3){const c=V.n>2?L:[1-a];J.shuriken(b+6,V.n>2?[un(tous(0).map((_,i)=>i).filter(i=>!c.includes(i)))]:c);return 9}return 5}},
    {niv:3,p:1.9,f(b,lv){J.planches(b);if(lv>4){J.ruelle(b+2);return 6}return 4}},
    {niv:4,p:1.5,f(b){J.bambous(b,6);return 9}},
    {niv:5,p:1.4,f(b){J.ronde(b+1);return 9}},
    {niv:6,p:1.7,f(b){J.sabreVole(b+1);return 5}},
    {niv:6,p:1.3,f(b){J.fumigene(b);return 7}},
    {niv:7,p:2.2,min:2,f(b){const a=ent(V.n);J.tranche(b+2,a);if(Math.random()<.5){J.tranche(b+7,(a+1)%V.n);return 11}return 6}},
    {niv:7,p:1.4,f(b){J.ruelle(b);J.planches(b+2);J.sabreVole(b+5);J.ruelle(b+7.5);return 10}}],
  trou(a,b){this.vides.push([a,b]);this.trous.push([a,b]);this.trous.sort((x,y)=>x[0]-y[0])},
  ruelle(b){const w=rnd(1.5,1.25),d=defil(b);J.trou(d-w/2,d+w/2);ev({b,trou:1,picto:'saute',verbe:'Saute la ruelle !',voies:tous('saute'),action(){SON.saut();vent(.5,.1,420,0,.8,'lowpass',200)}})},
  shuriken(b,L){const v=3.6;ev({b,rouge:L,picto:'bouge',verbe:'Quitte le rouge !',sous:'Shuriken !',annonce:4.6,voies:tous('ok').map((a,i)=>L.includes(i)?'bouge':a),tard:2.8,reste:4,
      cree(e){const r=Math.min(V.LV*.36,1.25);e.o=[];for(const i of L)for(let k=0;k<2;k++){const g=new T.Group(),c=new T.Group();const m=objet(J.gShuriken,J.mAcier),y=objet(J.gMoyeu,J.mAcierNoir,0,.07,0);c.add(m,y);c.scale.setScalar(r);g.add(c);g.position.y=.55;const o=pose(g,G.D,voie(i));o.marge=99;e.o.push({o,g,c,k})}vent(.9,.16,3000,0,2.5,'bandpass',5200,.2)},
      maj(e){if(!e.o)return;for(const q of e.o){if(q.o.fini)continue;const z=V.zP+(G.beat-b-q.k*.75)*v;q.o.d=G.D+V.zP-z;q.g.position.z=z;q.c.rotation.y=-G.clock*13;q.c.rotation.x=Math.sin(G.clock*5+q.k)*.1;if(z>V.zB+2)jette(q.o)}},
      action(){for(let k=0;k<2;k++){vent(.3,.4,4200,k*.45,3,'bandpass',1500,.05);son(2600,.35,.05,'triangle',k*.45,1500)}}})},
  planches(b){ev({b,pile:1,picto:'casse',verbe:'Casse tout !',sous:'Un grand coup de talon',voies:tous('casse'),cree(e){const d=defil(b),w=Math.min(V.LV*.66,2.3);e.w=w;if(J.wDemi!==w){J.gDemi&&J.gDemi.dispose();J.gDemi=new T.BoxGeometry(w/2,.085,1.05);J.wDemi=w}e.o=tous(0).map((_,i)=>{const g=new T.Group();for(const s of[-1,1]){const c=objet(new T.BoxGeometry(.34,.26,1.25),J.mSocle,s*(w/2-.17),.13,0);c.userData.propre=1;g.add(c)}
          const p=new T.Group();for(let k=0;k<3;k++){const c=objet(new T.BoxGeometry(w,.085,1.08),J.mPin,rnd(.03,-.03),.31+k*.1,rnd(.03,-.03));c.rotation.y=rnd(.03,-.03);const u=c.geometry.attributes.uv,q=c.geometry.attributes.position;for(let j=8;j<12;j++)u.setXY(j,q.getZ(j)/1.6+k*.3,q.getX(j)/3.2);c.userData.propre=1;p.add(c)}
          const r=objet(new T.RingGeometry(.27,.36,40).rotateX(-Math.PI/2),J.mVermillon,0,.558,0,0);r.userData.propre=1;p.add(r);g.add(p);g.userData.p=p;return pose(g,d,voie(i))})},
      action(e){SON.boum(.5);vent(.09,.8,2200,0,.8);vent(.2,.5,900,.02,1.2,'bandpass',300);for(let k=0;k<5;k++)vent(.05,.3,rnd(3200,1200),.03+k*.035,3);G.choc=1.3;
        e.o.forEach((o,i)=>{o.obj.remove(o.obj.userData.p);const P=[];o.obj.userData.p.traverse(c=>c.isMesh&&P.push(c));P.forEach(c=>c.geometry.dispose());/* six demi-planches qui basculent, puis les éclats */
          for(const s of[-1,1]){gerbe({geo:J.gDemi,mat:J.mPin,n:3,x:voie(i),ray:.01,v:[0,.1],vy:[1.6,3.6],t:[1,1.001],vie:1.9,rebond:.2,y0:.06,init(p,k){p.x=voie(i)+s*e.w/4;p.y=.3+k*.1;p.r=[0,0,-s*.5];p.w=[rnd(1.5,-1.5),rnd(2,-2),s*rnd(4,1.5)];p.vx=s*rnd(2.4,.8);p.vz=rnd(1.2,-1.2)}})}
          gerbe({geo:J.gEclat,mat:J.mPin,n:60,x:voie(i),y:.35,ray:.6,v:[1,5],vy:[2,6.5],t:[.08,.42],vie:1.8,rebond:.25})})}})},
  bambous(b,l){const d0=defil(b)+.25,d1=defil(b+l)-.1;J.trou(d0,d1);ev({b,trou:1,long:l,tient:l,reste:l+2,picto:'equilibre',verbe:'En équilibre !',sous:'Un pied devant l’autre sur les bambous',voies:tous('equilibre'),
      cree(){const L=d1-d0+1.5;for(let i=0;i<V.n;i++){const g=new T.Group();for(const k of[-1,0,1]){const t=objet(J.gBambou,J.mBambou,k*.46,-.1+(k?0:.03),rnd(.12,-.12));t.scale.set(.235,.235,L);g.add(t)}for(let z=-L/2+.9;z<L/2;z+=2.05)for(const e of[-.07,.07]){const c=objet(new T.BoxGeometry(1.5,.06,.1),J.mCorde,0,.17,z+e);c.userData.propre=1;g.add(c)}const o=pose(g,(d0+d1)/2,voie(i),o=>{if(o.d+L/2-G.D<V.zP-V.zB-1)o.fini=1});o.marge=99}},
      action(){vent(4.5,.09,320,0,.6,'lowpass',160,.5);for(let k=0;k<5;k++){son(rnd(210,150),.35,.05,'sawtooth',.4+k*.8,rnd(260,180))}}})},
  ronde(b){const l=5;gele(b,l);ev({b,fige:l,ronde:1,reste:l+2,picto:'statue',verbe:'Ne bouge plus !',sous:'La lanterne du garde fouille le toit…',tient:l-.7,voies:tous('statue'),action(){vent(2.8,.1,240,0,.6,'lowpass');for(let k=0;k<6;k++)son(92,.1,.22,'sine',.25+k*.55,60)}});
    ev({b:b+l,picto:'bravo',verbe:'Il est parti, cours !',annonce:.6,action(){SON.gong()}})},
  sabreVole(b){const v=2.7;ev({b,saute:v,picto:'saute',verbe:'Saute le sabre !',voies:tous('saute'),tard:3.6,reste:5,cree(e){const g=new T.Group(),L=2*J.lp+1.6,s=J.sabre(L);s.rotation.y=Math.PI;s.scale.z=1.5;s.position.y=.42;g.add(s);const t=new T.Mesh(new T.PlaneGeometry(L*.78,2.6).rotateX(-Math.PI/2),J.mTraine);t.position.set(-L*.1,.36,-1.5);t.rotation.y=Math.PI;t.renderOrder=3;t.userData.propre=1;g.add(t);e.s=s;e.o=pose(g,G.D,0);e.o.marge=99;vent(1.4,.2,1600,0,2,'bandpass',4200,.7)},
      maj(e){if(!e.o||e.o.fini)return;const z=V.zP+(G.beat-b)*v;e.o.d=G.D+V.zP-z;e.o.obj.position.z=z;e.s.rotation.x=Math.sin(G.clock*4)*.12;if(z>V.zB+3)jette(e.o)},
      action(){SON.saut();vent(.5,.5,5200,0,2.2,'bandpass',1800,.06);son(3100,.9,.05,'triangle',.02,2700);son(4650,.7,.03,'sine',.02)}})},
  fumigene(b){ev({b,fumee:4,picto:'tourne',verbe:'Un tour complet !',sous:'Tourne sur toi-même dans la fumée',tient:4,reste:7,voies:tous('tourne'),action(){SON.boum(.45);vent(2.2,.45,700,0,.5,'lowpass',160);for(let k=0;k<6;k++)vent(.05,.2,rnd(5000,2500),k*.05,2);G.choc=.8;gerbe({geo:J.gEtincelle,mat:J.mEclair,n:70,ray:1,lx:3,v:[2,6],vy:[2,7],t:[.02,.05],vie:1,ombre:false,d:G.D})}})},
  /* la lame du maître tombe dans l'axe d'un couloir et ouvre une fente incandescente */
  tranche(b,i){ev({b,rouge:[i],apres:2.4,picto:'bouge',verbe:'Quitte le rouge !',sous:'La lame du maître va tomber !',annonce:4.6,voies:tous('ok').map((a,k)=>k===i?'bouge':a),tard:4,reste:6,cree(e){const g=new T.Group(),s=J.sabre(V.H+3.2);s.rotation.set(0,Math.PI/2,0);s.scale.z=2.1;const p=new T.Group();p.add(s);g.add(p);e.p=p;e.o=pose(g,G.D,voie(i));e.o.marge=99;son(180,1.8,.1,'sawtooth',0,320)},
      maj(e){if(!e.o||e.o.fini)return;const t=G.beat-b;e.o.d=G.D+V.zP;e.o.obj.position.z=0;const f=t<-.32?0:t<0?((t+.32)/.32)**2:1,r=lisse((t-1.3)/1.2);e.p.position.y=lerp(7.5+Math.sin(G.clock*2)*.25,.12,f)+r*9;/* en hauteur, un objet paraît plus loin du centre : on le recentre sur son couloir */e.p.position.x=-voie(i)*Math.max(0,e.p.position.y)/V.cam.y;e.p.position.z=(1-lisse((t+4)/1.4))*-14-r*8;e.p.rotation.z=lerp(.55,.12,f)+(f===1?Math.sin(t*40)*.03*Math.exp(-t*7):0);if(t>2.6)jette(e.o)},
      action(){G.choc=2.6;SON.boum();vent(.4,.7,3600,0,1.4,'bandpass',900);son(2200,1.6,.09,'triangle',0,2050);son(3370,1.3,.05,'sine',.01);const x=voie(i),r=graine(ent(1e6)),A=[],B=[],n=30,H=V.H+3;for(let k=0;k<=n;k++){const y=-H/2+H*k/n,w=.05+.1*r()*Math.sin(k/n*Math.PI)+.03;const c=(r()-.5)*.14;A.push([c-w,y]);B.unshift([c+w,y])}const g=new T.Group(),m=J.mBraise=J.mBraise||new T.MeshBasicMaterial({color:0xffa030}),f=new T.Mesh(new T.ShapeGeometry(forme([...A,...B])).rotateX(-Math.PI/2),m),n2=new T.Mesh(new T.ShapeGeometry(forme([...A,...B],1.9,1)).rotateX(-Math.PI/2),J.mAcierNoir);f.position.y=.06;n2.position.y=.045;f.userData.propre=n2.userData.propre=1;g.add(f,n2);m.color.set('#ffb648');const q=pose(g,G.D+V.zP,x,(o,dt)=>m.color.lerp(_c.set('#6a1408'),Math.min(1,dt*.9)));q.marge=9;
        for(const z of[-4,-1.5,1,3.4])gerbe({geo:J.gEtincelle,mat:J.mEclair,n:50,x,ray:.3,lz:4,v:[2,7],vy:[2,8],t:[.02,.06],vie:1.3,rebond:.4,ombre:false,d:G.D+V.zP-z});gerbe({geo:J.gEclat,mat:J.mVermillon,n:34,x,ray:.4,lz:9,v:[1,4],vy:[3,7],t:[.12,.45],vie:2,rebond:.3,d:G.D+V.zP})}})},
  /* final : pluie de pétales et de feuilles d'or */
  bravo(){for(let k=0;k<5;k++)gerbe({geo:J.gFeuille,mat:J.mFeuille,n:70,x:rnd(J.lp,-J.lp)*.8,y:.2,ray:1.2,v:[1,4.5],vy:[7,13],g:5,frein:.6,plane:1,plat:1,t:[.8,1.9],vie:9,fond:1.5,cols:['#f7ccd4','#e8a13a','#c8301e','#fbe9ec','#ffd35c'],d:G.D+rnd(5,-1)})},
  /* tambours taiko, shamisen sur gamme miyako, flûte sur les niveaux de nuit */
  musique(s,m,a,d,lv){const B=[38,38,43,45][m&3],ta=(v,f=92)=>{osc(mus,a,f,.42,v,'sine',f*.48,1);souf(mus,a,.05,v*.35,420,.8,'lowpass')},ki=v=>{osc(mus,a,880,.05,v,'square',660);souf(mus,a,.03,v,3400,2)};
    const T0=[1,0,0,.5,0,0,.7,0,.9,0,.45,0,.7,0,.35,.35],T1=[1,0,.4,0,.7,0,.4,.4,1,0,.4,.4,.8,.4,.6,.6];const v=(lv>4?T1:T0)[s];if(v)ta(v*.85,s%8?112:86);if(s===4||s===12)ki(.07);if(lv>2&&s%4===2)INS.char(a,.05);
    const sh=(n,v=.15)=>{osc(mus,a,HZ(n),.26,v,'sawtooth',null,1);osc(mus,a,HZ(n)*2.01,.09,v*.5,'triangle');souf(mus,a,.02,v*.7,2800,1.5)};
    if([0,6,8,14].includes(s))INS.basse(a,B,d*2.6,.42);
    const M=[[62,,,63,,67,,,69,,67,,63,,62,],[74,,70,,69,,67,,69,,,67,63,,62,],[67,,69,,70,,,69,67,,63,,62,,63,],[57,,62,,63,,67,,63,,62,,,,57,]][m&3];if((m&7)>1&&M[s])sh(M[s]);else if((m&7)<=1&&s%4===0)sh(s?50:38,.12);
    if((lv>3&&(m&3)===0||(m&7)===6)&&s===0)[[74,4],[75,2],[74,2],[70,3],[69,5]].reduce((t,[n,l])=>{const o=ac.createOscillator(),g=ac.createGain(),z=a+t*d;o.type='sine';o.frequency.setValueAtTime(HZ(n)*.985,z);o.frequency.linearRampToValueAtTime(HZ(n),z+.12);g.gain.setValueAtTime(0,z);g.gain.linearRampToValueAtTime(.075,z+.09);g.gain.linearRampToValueAtTime(0,z+l*d);o.connect(g).connect(mus);g.connect(echo);o.start(z);o.stop(z+l*d+.05);souf(mus,z,l*d*.8,.018,HZ(n)*2,3);return t+l},0)}});
