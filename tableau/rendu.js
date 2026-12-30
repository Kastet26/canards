/* Le tableau vivant : le rendu (WebGL 1, pour tenir sur une tablette modeste).
   Le tableau est une vraie peinture (Bronzino, vers 1530). Pour lui donner vie :
   1. la tête est recomposée à chaque image dans une image à part : le visage peint, puis pour chaque œil
      un globe, un iris et son reflet qui se déplacent, et par-dessus une paupière choisie parmi huit ouvertures ;
      viennent ensuite les accessoires posés sur la tête (nez rouge, lunettes…) ;
   2. le tableau entier et cette tête passent par un filet de points que l'on déplace : la tête tourne,
      les sourcils montent, la bouche sourit, le buste respire, la toile fait ressort sous le doigt.
   Toutes les mesures sont en pixels du tableau d'origine (2936 x 3722).

   RENDU.cree(canvas, rig, images) rend un objet :
     .dessine(e)   e = état du moment (voir ETAT ci-dessous)
     .cadre(l, h)  fixe la taille du dessin et rend le recadrage choisi
     .versToile(x, y)  point de l'écran (pixels CSS du canvas) -> point du tableau
     .versEcran(x, y)  l'inverse                                                            */
window.RENDU=(()=>{
'use strict';
const lisse=(a,b,x)=>{let t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t)};
const gauss=(x,y,cx,cy,sx,sy)=>Math.exp(-((x-cx)*(x-cx)/(2*sx*sx)+(y-cy)*(y-cy)/(2*sy*sy)));

/* Repères du visage, relevés sur l'original. */
const V={
  centre:[1445,660],rx:470,ry:570,           // la tête, béret compris
  pivot:[1470,1130],                         // le cou : la tête penche autour de ce point
  nez:[1372,786],boucheG:[1290,897],boucheD:[1455,893],bouche:[1371,897],
  jouesG:[1235,800],jouesD:[1530,795],
  sourcilG:[1288,580],sourcilD:[1492,572],entre:[1404,590],menton:[1392,1030],
  oeilG:[1260,650],oeilD:[1492,646]};

/* L'état que l'on passe à dessine(). Tout est facultatif ; ce qui manque vaut zéro. */
const ETAT=()=>({
  regard:[0,0],          // -1..1 : où il regarde (x vers la droite de l'écran, y vers le bas)
  louche:0,              // 0 = les deux yeux visent le même point ; 1 = pose d'origine du tableau (un œil part de côté) ; -1 = il louche
  paupG:0,paupD:0,       // ouverture de chaque œil : -0.6 écarquillé, 0 = tableau, 1 = fermé
  tx:0,ty:0,rot:0,yaw:0,pitch:0, // la tête : pixels, radians, puis -1..1
  souffle:0,sourire:0,sourcilG:0,sourcilD:0,fronce:0,joues:0,nezPince:0,moue:0,
  zoom:0,                // 0 = cadrage normal, 1 = il se penche vers nous
  secousses:[],          // [{x,y,dx,dy,r}] : la toile repoussée sous le doigt
  surTete:[],            // accessoires posés sur la tête : {t:[x,y,l,h] dans la planche, x,y,l,h en pixels du tableau, a, rot}
  surToile:[],           // objets posés sur la toile, hors de la tête : mêmes champs, plus 'suit' (0..1 : suit-il la tête ?)
  teinte:[1,1,1]});

function cree(cv,RIG,IMG){
  const gl=cv.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!gl)return null;
  const prog=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}
    return{p,u,a:n=>gl.getAttribLocation(p,n)}};
  /* les calques : un rectangle, pris dans une planche, posé (et tourné) dans une cible */
  const PC=prog(`attribute vec2 aP;uniform vec4 uD;uniform vec2 uCible;uniform vec4 uA;uniform vec4 uB;uniform vec2 uRot;uniform float uSens;varying vec2 vA;varying vec2 vB;
    void main(){vec2 c=(aP-0.5)*uD.zw;c=vec2(c.x*uRot.x-c.y*uRot.y,c.x*uRot.y+c.y*uRot.x);vec2 p=uD.xy+uD.zw*0.5+c;
      vA=uA.xy+aP*uA.zw;vB=uB.xy+aP*uB.zw;gl_Position=vec4(p.x/uCible.x*2.0-1.0,(p.y/uCible.y*2.0-1.0)*uSens,0.0,1.0);}`,
    `precision mediump float;uniform sampler2D uT;uniform float uM;uniform float uAl;uniform vec3 uTe;varying vec2 vA;varying vec2 vB;
    void main(){vec4 c=mix(texture2D(uT,vA),texture2D(uT,vB),uM);gl_FragColor=vec4(c.rgb*uTe,c.a)*uAl;}`);
  /* le filet : des points déplacés, une image tendue dessus */
  const PF=prog(`attribute vec2 aP;attribute vec3 aU;uniform vec4 uVue;varying vec2 vU;varying float vA;
    void main(){vU=aU.xy;vA=aU.z;gl_Position=vec4((aP.x-uVue.x)*uVue.z*2.0-1.0,1.0-(aP.y-uVue.y)*uVue.w*2.0,0.0,1.0);}`,
    `precision mediump float;uniform sampler2D uT;uniform vec3 uTe;varying vec2 vU;varying float vA;
    void main(){vec4 c=texture2D(uT,vU);gl_FragColor=vec4(c.rgb*uTe,1.0)*vA;}`);
  const tex=(img,l,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    if(img)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,l,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return{t,l:img?img.naturalWidth||img.width:l,h:img?img.naturalHeight||img.height:h}};
  const T={toile:tex(IMG.toile),tete:tex(IMG.tete),yeux:tex(IMG.yeux),acc:IMG.acc?tex(IMG.acc):null};
  const TL=T.tete.l,TH=T.tete.h,ET=RIG.ech_tete,[TX0,TY0,TX1,TY1]=RIG.tete;
  const compo=tex(null,TL,TH),fbo=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,compo.t,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  const carre=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,carre);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);

  /* ---- les filets ---- */
  function filet(x0,y0,x1,y1,nx,ny,fondu){
    const n=(nx+1)*(ny+1),base=new Float32Array(n*2),uv=new Float32Array(n*3),idx=new Uint16Array(nx*ny*6);
    for(let j=0,k=0;j<=ny;j++)for(let i=0;i<=nx;i++,k++){base[k*2]=x0+(x1-x0)*i/nx;base[k*2+1]=y0+(y1-y0)*j/ny;uv[k*3]=i/nx;uv[k*3+1]=j/ny;
      uv[k*3+2]=fondu?Math.min(1,Math.min(i,nx-i,j,ny-j)/fondu):1}
    for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;idx[q++]=a;idx[q++]=b;idx[q++]=c;idx[q++]=b;idx[q++]=d;idx[q++]=c}
    /* ce que chaque point doit à chaque mouvement, calculé une fois */
    const P=new Float32Array(n*NB);
    for(let k=0;k<n;k++)poids(base[k*2],base[k*2+1],P,k*NB);
    const bu=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bu);gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);
    const bi=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
    const bp=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,base,gl.DYNAMIC_DRAW);
    return{n,base,pos:new Float32Array(n*2),P,bu,bi,bp,ni:idx.length}}
  /* Les mouvements de base. Pour chaque point : combien il suit la tête, sa « profondeur » (le nez avance plus que les oreilles), etc. */
  const NB=20;
  function poids(x,y,P,o){
    const d=Math.hypot((x-V.centre[0])/V.rx,(y-V.centre[1])/V.ry);
    let w=1-lisse(.92,1.42,d);w*=1-lisse(1040,1330,y)*(1-.0);              // la tête, qui s'efface vers les épaules
    const cou=lisse(1330,1040,y)*lisse(1.5,1.0,Math.abs(x-1450)/330);       // le col suit un peu
    w=Math.max(w,cou*lisse(1300,1100,y)*.9);
    P[o]=w;
    P[o+1]=gauss(x,y,V.nez[0],V.nez[1]-30,190,250)*w;                        // profondeur
    const buste=lisse(1120,1500,y);P[o+2]=buste*(1-lisse(2500,3500,y));P[o+3]=(x-1470)*buste*(1-lisse(2300,3400,y));
    P[o+4]=gauss(x,y,V.boucheG[0],V.boucheG[1],46,40);P[o+5]=gauss(x,y,V.boucheD[0],V.boucheD[1],46,40);
    P[o+6]=gauss(x,y,V.jouesG[0],V.jouesG[1],75,60);P[o+7]=gauss(x,y,V.jouesD[0],V.jouesD[1],75,60);
    P[o+8]=gauss(x,y,V.sourcilG[0],V.sourcilG[1],80,26);P[o+9]=gauss(x,y,V.sourcilD[0],V.sourcilD[1],76,26);
    P[o+10]=gauss(x,y,V.entre[0]-42,V.entre[1],40,30);P[o+11]=gauss(x,y,V.entre[0]+40,V.entre[1]-4,40,30);
    P[o+12]=gauss(x,y,V.nez[0],V.nez[1],52,48);
    P[o+13]=gauss(x,y,V.bouche[0],V.bouche[1],70,34);
    P[o+14]=gauss(x,y,V.bouche[0],V.bouche[1]+22,60,26);                     // lèvre du bas
    P[o+15]=gauss(x,y,V.menton[0],V.menton[1]-20,120,70)*w;                  // mâchoire
    P[o+16]=gauss(x,y,V.oeilG[0],V.oeilG[1]+26,56,16);P[o+17]=gauss(x,y,V.oeilD[0],V.oeilD[1]+26,56,16); // paupières du bas
    P[o+18]=gauss(x,y,V.bouche[0],V.bouche[1]-18,62,22);                     // lèvre du haut
    P[o+19]=gauss(x,y,1440,330,330,150)*w;                                   // le béret
  }
  function deplace(F,e){
    const{base,pos,P,n}=F,px=V.pivot[0],py=V.pivot[1],s=e.sourire||0,sp=Math.max(s,0),sn=Math.max(-s,0),
      tx=e.tx||0,ty=e.ty||0,rot=e.rot||0,yaw=e.yaw||0,pit=e.pitch||0,b=e.souffle||0,sg=e.sourcilG||0,sd=e.sourcilD||0,fr=e.fronce||0,jo=e.joues||0,
      nz=e.nezPince||0,mo=e.moue||0,ma=e.machoire||0,be=e.beret||0,sec=e.secousses||[];
    for(let k=0,o=0;k<n;k++,o+=NB){
      const x=base[k*2],y=base[k*2+1],w=P[o],z=P[o+1];
      let dx=(tx-rot*(y-py)+yaw*(26*z+5))*w,dy=(ty+rot*(x-px)+pit*(20*z+4)-b*1.6)*w;
      dy-=b*5.5*P[o+2];dx+=b*.007*P[o+3];
      // sourire : les coins de la bouche montent et s'écartent, les joues remontent, les paupières du bas aussi
      dx+=(-11*P[o+4]+10*P[o+5])*s-2.5*(P[o+6]-P[o+7])*sp;dy+=(-13*sp+11*sn)*(P[o+4]+P[o+5])-6*sp*(P[o+6]+P[o+7])-3.2*sp*(P[o+16]+P[o+17]);
      dy+=-13*sg*P[o+8]-13*sd*P[o+9];
      dx+=fr*(7*P[o+10]-7*P[o+11]);dy+=fr*8*(P[o+10]+P[o+11]);
      if(jo){const gx=x-V.jouesG[0],gy=y-V.jouesG[1],hx=x-V.jouesD[0],hy=y-V.jouesD[1];dx+=jo*.20*(gx*P[o+6]+hx*P[o+7]);dy+=jo*.16*(gy*P[o+6]+hy*P[o+7])}
      if(nz){const gx=x-V.nez[0],gy=y-V.nez[1];dx-=nz*.30*gx*P[o+12];dy-=nz*.34*gy*P[o+12]}
      if(mo){dx-=mo*.30*(x-V.bouche[0])*P[o+13];dy-=mo*5*P[o+13]}
      if(ma){dy+=ma*(26*P[o+14]+22*P[o+15]);dx+=ma*(3.5*P[o+4]-3.5*P[o+5])}
      if(be){dy-=be*16*P[o+19];dx+=be*5*P[o+19]}
      for(let i=0;i<sec.length;i++){const q=sec[i],g=Math.exp(-((x-q.x)*(x-q.x)+(y-q.y)*(y-q.y))/(2*q.r*q.r));dx+=q.dx*g;dy+=q.dy*g}
      pos[k*2]=x+dx;pos[k*2+1]=y+dy}
    gl.bindBuffer(gl.ARRAY_BUFFER,F.bp);gl.bufferSubData(gl.ARRAY_BUFFER,0,pos)}
  /* le déplacement en un point quelconque (pour poser un objet sur la toile ou retrouver ce que touche un doigt) */
  const UN={base:new Float32Array(2),pos:new Float32Array(2),P:new Float32Array(NB),n:1,bp:null};
  function champ(x,y,e){UN.base[0]=x;UN.base[1]=y;poids(x,y,UN.P,0);const bp=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    const{base,pos,P}=UN;UN.bp=bidon;deplace(UN,e);gl.bindBuffer(gl.ARRAY_BUFFER,bp);return[pos[0]-x,pos[1]-y]}
  const bidon=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bidon);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(2),gl.DYNAMIC_DRAW);
  const FT=filet(0,0,RIG.src[0],RIG.src[1],30,38,0),FH=filet(TX0,TY0,TX1,TY1,30,40,2);

  /* ---- recadrage ---- */
  let L=1,H=1,dpr=1,vue=[500,110,1900,3040],vue0=vue;
  function cadre(l,h,ratio){dpr=ratio||1;L=Math.max(1,Math.round(l*dpr));H=Math.max(1,Math.round(h*dpr));if(cv.width!==L)cv.width=L;if(cv.height!==H)cv.height=H;
    // debout : du béret à la taille (le visage reste grand) ; couché : en buste
    const a=L/H;let cl=a<1?Math.max(1300,2575*a):Math.min(2856,Math.max(1900,1420*a)),ch=cl/a;if(ch>3560){ch=3560;cl=ch*a}
    let x0=1450-cl/2;x0=Math.max(40,Math.min(2896-cl,x0));
    let y0=a<1?16:14;if(y0+ch>3682)y0=3682-ch;
    vue0=[x0,y0,cl,ch];return vue0}
  function vueDe(e){const z=e.zoom||0;if(!z)return vue0;
    // il se penche : on resserre le cadrage sur le visage
    const a=vue0[2]/vue0[3],cl1=Math.max(760,Math.min(vue0[2],a<1?980:1500)),ch1=cl1/a;
    let x1=1410-cl1/2,y1=700-ch1*(a<1?.46:.5);y1=Math.max(40,y1);
    const k=z;return[vue0[0]+(x1-vue0[0])*k,vue0[1]+(y1-vue0[1])*k,vue0[2]+(cl1-vue0[2])*k,vue0[3]+(ch1-vue0[3])*k]}

  /* ---- dessin ---- */
  function calque(t,src,src2,m,dx,dy,dl,dh,cl,chh,sens,al,rot,te){
    gl.uniform4f(PC.u.uD,dx,dy,dl,dh);gl.uniform2f(PC.u.uCible,cl,chh);gl.uniform1f(PC.u.uSens,sens);
    gl.uniform4f(PC.u.uA,src[0]/t.l,src[1]/t.h,src[2]/t.l,src[3]/t.h);const s2=src2||src;gl.uniform4f(PC.u.uB,s2[0]/t.l,s2[1]/t.h,s2[2]/t.l,s2[3]/t.h);
    gl.uniform1f(PC.u.uM,m||0);gl.uniform1f(PC.u.uAl,al==null?1:al);gl.uniform2f(PC.u.uRot,Math.cos(rot||0),Math.sin(rot||0));
    const c=te||BLANC;gl.uniform3f(PC.u.uTe,c[0],c[1],c[2]);
    gl.bindTexture(gl.TEXTURE_2D,t.t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  const BLANC=[1,1,1],OUV=RIG.ouvertures;
  function paupiere(c){c=Math.max(OUV[0],Math.min(OUV[OUV.length-1],c));let i=0;while(i<OUV.length-2&&c>OUV[i+1])i++;return[i,(c-OUV[i])/(OUV[i+1]-OUV[i])]}
  /* Les yeux : le regard -1..1 devient un déplacement de l'iris, limité pour qu'il ne sorte pas de l'œil. */
  const COURSE={g:[-11,19,-5,6],d:[-22,12,-5,6]};  // pixels du tableau : gauche, droite, haut, bas à partir de la pose d'origine
  const DROIT={g:0,d:-17};                         // où est l'iris quand l'œil regarde droit devant (l'œil de droite part de côté sur le tableau)
  function iris(nom,e){const c=COURSE[nom],gx=e.regard?e.regard[0]:0,gy=e.regard?e.regard[1]:0,lo=e.louche||0;
    let x=DROIT[nom]*(1-Math.max(lo,0))+(gx<0?-gx*c[0]:gx*c[1])*(nom==='d'&&gx>0?.9:1);
    if(lo<0)x+=(nom==='g'?1:-1)*-lo*15;      // il louche : les deux iris vers le nez
    x=Math.max(c[0]-2,Math.min(c[1]+3,x));
    return[x,gy<0?-gy*c[2]:gy*c[3]]}
  function dessine(e){
    e=e||{};
    /* 1. la tête */
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,TL,TH);gl.disable(gl.BLEND);
    gl.useProgram(PC.p);gl.bindBuffer(gl.ARRAY_BUFFER,carre);const ap=PC.a('aP');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
    gl.activeTexture(gl.TEXTURE0);gl.uniform1i(PC.u.uT,0);
    calque(T.tete,[0,0,TL,TH],null,0,0,0,TL,TH,TL,TH,1);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for(const nom of['g','d']){const y=RIG.yeux[nom],z=y.zone,[ix,iy]=iris(nom,e),o=nom==='g'?(e.paupG||0):(e.paupD||0);
      // l'œil est dessiné dans sa zone seulement : l'iris ne déborde pas sur la joue
      gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.floor(z[0]),Math.floor(z[1]),Math.ceil(z[2]),Math.ceil(z[3]));
      calque(T.yeux,y.globe,null,0,z[0],z[1],z[2],z[3],TL,TH,1);
      const ti=y.iris[2],k=e.pupille||1;
      calque(T.yeux,y.iris,null,0,y.centre[0]+ix*ET-ti/2,y.centre[1]+iy*ET-ti/2,ti,ti,TL,TH,1,1,0,e.iris||null);
      if(e.irisAlt>.01&&y.irisAlt)calque(T.yeux,y.irisAlt,null,0,y.centre[0]+ix*ET-ti/2,y.centre[1]+iy*ET-ti/2,ti,ti,TL,TH,1,Math.min(1,e.irisAlt));
      const tr=y.reflet[2];calque(T.yeux,y.reflet,null,0,y.pos_reflet[0]+ix*ET*.45-tr/2,y.pos_reflet[1]+iy*ET*.45-tr/2,tr,tr,TL,TH,1);
      const[i,m]=paupiere(o);calque(T.yeux,y.paup[i],y.paup[i+1],m,z[0],z[1],z[2],z[3],TL,TH,1);
      gl.disable(gl.SCISSOR_TEST)}
    if(T.acc&&e.surTete)for(const a of e.surTete){if(!(a.a>0))continue;
      calque(T.acc,a.t,null,0,(a.x-TX0)*ET,(a.y-TY0)*ET,a.l*ET,a.h*ET,TL,TH,1,a.a,a.rot||0,a.te)}
    /* 2. l'écran */
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,L,H);gl.disable(gl.BLEND);
    vue=vueDe(e);
    deplace(FT,e);deplace(FH,e);
    gl.useProgram(PF.p);gl.uniform4f(PF.u.uVue,vue[0],vue[1],1/vue[2],1/vue[3]);gl.uniform1i(PF.u.uT,0);
    const te=e.teinte||BLANC;gl.uniform3f(PF.u.uTe,te[0],te[1],te[2]);
    const a1=PF.a('aP'),a2=PF.a('aU');gl.enableVertexAttribArray(a1);gl.enableVertexAttribArray(a2);
    for(const[F,t]of[[FT,T.toile],[FH,compo]]){
      if(F===FH){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
      gl.bindBuffer(gl.ARRAY_BUFFER,F.bp);gl.vertexAttribPointer(a1,2,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,F.bu);gl.vertexAttribPointer(a2,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,F.bi);gl.bindTexture(gl.TEXTURE_2D,t.t);gl.drawElements(gl.TRIANGLES,F.ni,gl.UNSIGNED_SHORT,0)}
    gl.disableVertexAttribArray(a2);
    /* 3. les objets posés sur la toile */
    if(T.acc&&e.surToile&&e.surToile.length){gl.useProgram(PC.p);gl.bindBuffer(gl.ARRAY_BUFFER,carre);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
      const kx=L/vue[2],ky=H/vue[3];
      for(const a of e.surToile){if(!(a.a>0))continue;let dx=0,dy=0;if(a.suit){const d=champ(a.x+a.l/2,a.y+a.h/2,e);dx=d[0]*a.suit;dy=d[1]*a.suit}
        calque(T.acc,a.t,null,0,(a.x+dx-vue[0])*kx,(a.y+dy-vue[1])*ky,a.l*kx,a.h*ky,L,H,-1,a.a,a.rot||0,a.te)}}
  }
  const versToile=(x,y)=>[vue[0]+x*dpr/L*vue[2],vue[1]+y*dpr/H*vue[3]];
  const versEcran=(x,y)=>[(x-vue[0])/vue[2]*L/dpr,(y-vue[1])/vue[3]*H/dpr];
  return{dessine,cadre,versToile,versEcran,champ,gl,get vue(){return vue},
    accessoires(img){T.acc=tex(img)},perdu:()=>gl.isContextLost()}}
return{cree,ETAT,V}})();
