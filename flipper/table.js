/* Le flipper géant : la table. Mesures, dessin du plateau (fête foraine), lampes, bille d'acier, champignons, battes, gants à ressort, aimant.
   Repère : le plateau est le plan y=0 vu de dessus, 10 unités sur la hauteur de l'image, x vers la droite, z vers le bas de l'image. */
'use strict';
const TB={r:.82},FLIP={incl:8,zP:0};
const T2=Math.PI/2,std=o=>new T.MeshStandardMaterial(o);
const ENCRE='#140d12',CREME='#f6e7c3',VERM='#d63a1e',OR='#f2ab2c',NUIT='#0c1d3a',BLEU='#143f69',CANARD='#0f6672';

/* ---------- cadrage et mesures ---------- */
function vu(x,y){const p=new T.Vector3(x,y,.5).unproject(CAM).sub(CAM.position);return CAM.position.clone().addScaledVector(p,-CAM.position.y/p.y)}
function cadreF(){cadre();const as=innerWidth/innerHeight,c=CFG.forme==='c'&&as>1.02,h=document.documentElement;h.classList.toggle('carre',c);h.style.setProperty('--ex',as.toFixed(4));if(c){CAM.aspect=1;CAM.updateProjectionMatrix()}V.zP=0;return c?1:as}
function mesure(){const as=cadreF(),hg=vu(1,1),bd=vu(1,-1);
  Object.assign(TB,{as,zH:hg.z,zB:bd.z,xH:hg.x,xB:bd.x,X:Math.min(hg.x,bd.x)-.46,zh:hg.z+1.66,zb:bd.z-.66});
  const X=TB.X;TB.r=as>1.25?.82:.72;TB.R=as>1.25?1.62:1.35;TB.RC=Math.min(2.5,X*.45);
  TB.PX=clamp(X*.4,2.25,3.4);TB.zp=TB.zb-1.02;TB.zg=TB.zp-Math.max(.5,.12*(X-TB.PX));TB.th0=-.46;TB.Lb=(TB.PX-TB.r-.14)/Math.cos(TB.th0);
  TB.am={x:0,z:lerp(TB.zh,TB.zg,.49)};
  /* grandes battes : le pivot est dans le coin, la longueur s'arrête avant le haut de la table et avant l'autre pivot. L'aimant soulève la bille
     pendant qu'elles balaient. Sur une image étroite, elles se croisent au repos : celle de droite est alors un étage plus haut */
  TB.GX=X-.62;TB.gz=TB.zp+.42;TB.Lg=Math.min(TB.GX*2-1,TB.gz-TB.zh-.45);TB.croise=TB.Lg>TB.GX-.35;
  TB.nR=4;TB.hR=(TB.zg-.05-TB.zh)/TB.nR;TB.rang=i=>TB.zh+TB.hR*(i+.5);
  const zz=(a)=>TB.am.z+a;TB.spots=as>1.25?[[-.74*X,zz(-1.35)],[.74*X,zz(-1.35)],[-.41*X,zz(-1.75)],[.41*X,zz(-1.75)],[-.56*X,zz(1.75)],[.56*X,zz(1.75)]]:[[-.63*X,zz(-1.75)],[.63*X,zz(-1.75)],[-.63*X,zz(1.55)],[.63*X,zz(1.55)]];
  TB.spots=TB.spots.map(([x,z])=>({x,z}));TB.rc=as>1.25?.92:.8}

/* ---------- le plateau peint ---------- */
const etoilePts=(n,r,k=.45,a0=-T2)=>Array.from({length:n*2},(_,i)=>{const a=a0+i*Math.PI/n,q=i%2?r*k:r;return[Math.cos(a)*q,Math.sin(a)*q]});
function peintPlateau(c,w,h,x0,z0,k){
  const {X,am,zh,zb,zg,spots}=TB,dans=(x,z,f)=>{c.save();c.translate(x,z);f();c.restore()},rond=(r,f,s,l)=>{c.beginPath();c.arc(0,0,r,0,TAU);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=l;c.stroke()}},
    trace=(P,f,s,l)=>{c.beginPath();P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=l;c.lineJoin='round';c.stroke()}},
    etoile=(x,z,r,f,a=0,n=5,q=.42)=>dans(x,z,()=>{c.rotate(a);trace(etoilePts(n,r,q),f,ENCRE,.055)}),
    part=(r,a,b,f)=>{c.beginPath();c.moveTo(0,0);c.arc(0,0,r,a,b);c.closePath();c.fillStyle=f;c.fill()};
  c.setTransform(k,0,0,k,-x0*k,-z0*k);
  let g=c.createRadialGradient(am.x,am.z,1,am.x,am.z,Math.max(X,6));g.addColorStop(0,'#1c6a86');g.addColorStop(.45,BLEU);g.addColorStop(1,NUIT);c.fillStyle=g;c.fillRect(x0,z0,w/k,h/k);
  /* rayons du grand soleil */
  dans(am.x,am.z,()=>{const n=36;for(let i=0;i<n;i++){c.globalAlpha=i%2?.0:.5;const q=c.createRadialGradient(0,0,1.4,0,0,Math.max(X,6)*1.1);q.addColorStop(0,'#2c8c97');q.addColorStop(1,'#0c2b55');part(30,i*TAU/n,(i+1)*TAU/n,q)}c.globalAlpha=1;
    for(const[r,l,co]of[[2.72,.07,OR],[2.86,.03,CREME],[4.62,.05,OR],[4.75,.025,CREME],[6.9,.05,OR],[7.02,.025,CREME]])rond(r,null,co,l)});
  /* montagnes russes : un ruban de rails qui serpente autour des attractions */
  {const L=[[-X-.6,zg+.2],[-X*.88,.2*zg+.8*zh+1.4],[-X*.58,am.z+.1],[-X*.33,zg-.5],[-1.2,zg+.15],[1.6,zg-.05],[X*.34,zg-.7],[X*.58,am.z+.15],[X*.9,zh+1.5],[X+.8,zh+.3]],S=new T.SplineCurve(L.map(p=>new T.Vector2(...p))),N=170,P=S.getSpacedPoints(N),tr=(d,co,l)=>{c.beginPath();P.forEach((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(N,i+1)],q=Math.hypot(b.x-a.x,b.y-a.y)||1,x=p.x-(b.y-a.y)/q*d,y=p.y+(b.x-a.x)/q*d;i?c.lineTo(x,y):c.moveTo(x,y)});c.strokeStyle=co;c.lineWidth=l;c.stroke()};
    c.globalAlpha=.4;c.save();c.translate(.1,.14);tr(0,'#04101f',.74);c.restore();c.globalAlpha=1;for(let i=2;i<N;i+=2){const a=P[i-1],b=P[Math.min(N,i+1)],q=Math.hypot(b.x-a.x,b.y-a.y)||1,nx=-(b.y-a.y)/q,ny=(b.x-a.x)/q;c.strokeStyle=ENCRE;c.lineWidth=.13;c.beginPath();c.moveTo(P[i].x-nx*.36,P[i].y-ny*.36);c.lineTo(P[i].x+nx*.36,P[i].y+ny*.36);c.stroke();c.strokeStyle='#c98a3a';c.lineWidth=.075;c.stroke()}
    for(const d of[-.22,.22]){tr(d,ENCRE,.15);tr(d,CREME,.085)}tr(0,ENCRE,.11);tr(0,VERM,.06)}
  /* une attraction vue du ciel autour de chaque champignon : chapiteau, grande roue, manège, soleil */
  spots.forEach((s,i)=>dans(s.x,s.z,()=>{const R=TB.rc+.62,t=[0,1,2,3,3,2][i%6];c.globalAlpha=.42;c.beginPath();c.arc(.12,.16,R+.05,0,TAU);c.fillStyle='#04101f';c.fill();c.globalAlpha=1;
    if(t===0||t===2){const n=t?20:16,A=t?[OR,CREME]:[VERM,CREME];for(let j=0;j<n;j++){const a=j*TAU/n;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*R,Math.sin(a)*R);c.quadraticCurveTo(Math.cos(a+TAU/n/2)*R*1.13,Math.sin(a+TAU/n/2)*R*1.13,Math.cos(a+TAU/n)*R,Math.sin(a+TAU/n)*R);c.closePath();c.fillStyle=A[j%2];c.fill();c.strokeStyle=ENCRE;c.lineWidth=.045;c.stroke()}rond(R*.8,null,ENCRE,.03)}
    else if(t===1){rond(R,'#0b2748',ENCRE,.07);for(let j=0;j<12;j++){const a=j*TAU/12;c.strokeStyle=CREME;c.lineWidth=.05;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*R,Math.sin(a)*R);c.stroke()}rond(R*.96,null,CREME,.07);rond(R*.82,null,OR,.045);for(let j=0;j<12;j++){const a=j*TAU/12;dans(Math.cos(a)*R,Math.sin(a)*R,()=>{c.beginPath();c.arc(0,0,.17,0,TAU);c.fillStyle=[VERM,OR,'#2fa39a',CREME][j%4];c.fill();c.strokeStyle=ENCRE;c.lineWidth=.045;c.stroke()})}}
    else{trace(etoilePts(18,R*1.08,.76),OR,ENCRE,.05);trace(etoilePts(18,R*.96,.8,-T2+.17),'#f7cf63',ENCRE,.03)}
    const co=[[VERM,CREME],[CANARD,CREME],[OR,VERM],['#7a1f4f',OR]][i%4],r=TB.rc;rond(r+.1,ENCRE);rond(r,co[0]);for(let j=0;j<16;j++){c.beginPath();c.moveTo(0,0);c.arc(0,0,r,j*TAU/16,(j+.5)*TAU/16);c.closePath();c.fillStyle='rgba(0,0,0,.16)';c.fill()}rond(r*.86,null,co[1],.035);trace(etoilePts(8,r*.8,.6),co[1],ENCRE,.03);rond(r*.42,co[0],ENCRE,.03);trace(etoilePts(5,r*.3,.44),CREME);rond(r,'rgba(4,10,24,.34)')}));
  /* la couronne de l'aimant, lisible de tous les côtés */
  dans(am.x,am.z,()=>{c.globalAlpha=.4;c.beginPath();c.arc(.1,.14,2.4,0,TAU);c.fillStyle='#04101f';c.fill();c.globalAlpha=1;trace(etoilePts(24,2.5,.91),OR,ENCRE,.05);rond(2.18,VERM,ENCRE,.05);rond(1.58,CREME,ENCRE,.05);for(let i=0;i<32;i+=2){c.beginPath();c.arc(0,0,1.58,i*TAU/32,(i+1)*TAU/32);c.arc(0,0,1.4,(i+1)*TAU/32,i*TAU/32,true);c.closePath();c.fillStyle=ENCRE;c.fill()}rond(1.4,'#0d2a4a',ENCRE,.05);
    const mot='LUNA PARK ★ LUNA PARK ★ LUNA PARK ★ ',n=mot.length;c.textAlign='center';c.textBaseline='middle';for(let i=0;i<n;i++)dans(0,0,()=>{c.rotate(i*TAU/n);c.translate(0,-1.875);c.scale(.01,.01);c.font='400 43px "Lilita One",sans-serif';c.lineWidth=7;c.strokeStyle=ENCRE;c.lineJoin='round';c.strokeText(mot[i],0,2);c.fillStyle=mot[i]==='★'?OR:CREME;c.fillText(mot[i],0,2)})});
  /* étoiles dans le ciel */
  {const r=graine(31);for(let i=0,n=0;i<900&&n<X*7;i++){const x=(r()*2-1)*X,z=lerp(zh,zb,r()),q=r()<.16?.24+r()*.14:.05+r()*.05;if(Math.hypot(x-am.x,z-am.z)<2.8||spots.some(s=>Math.hypot(x-s.x,z-s.z)<TB.rc+.95))continue;n++;if(q>.2)etoile(x,z,q,r()<.5?CREME:OR,r()*TAU);else dans(x,z,()=>rond(q,CREME))}}
  /* flèches des ressorts le long des murs, damier devant les battes */
  for(const s of[-1,1])for(let i=0;i<TB.nR;i++)dans(s*(X-.42),TB.rang(i),()=>{c.scale(-s,1);trace([[-.36,-.42],[.05,-.42],[.4,0],[.05,.42],[-.36,.42],[-.02,0]],i%2?OR:VERM,ENCRE,.05)});
  {const q=.3;c.save();c.beginPath();c.moveTo(-X,zg+.12);c.lineTo(-TB.PX,TB.zp+.12);c.lineTo(0,TB.zp+1.15);c.lineTo(TB.PX,TB.zp+.12);c.lineTo(X,zg+.12);c.lineTo(X,zb+1);c.lineTo(-X,zb+1);c.closePath();c.fillStyle='#0b1426';c.fill();c.clip();for(let x=-Math.ceil(X/q),j;x<X/q;x++)for(j=0;j<14;j++)if((x+j)%2){c.fillStyle='rgba(246,231,195,.13)';c.fillRect(x*q,zg+j*q,q,q)}c.restore()}
  /* vernis usé : fines rayures claires, comme sur une vraie table */
  {const r=graine(8);c.lineCap='round';for(let i=0;i<X*46;i++){const x=(r()*2-1)*X,z=lerp(zh,zb,r()),a=r()*TAU,l=.1+r()*.6;c.strokeStyle='rgba(255,250,235,'+(.02+r()*.05)+')';c.lineWidth=.008+r()*.012;c.beginPath();c.moveTo(x,z);c.quadraticCurveTo(x+Math.cos(a)*l*.5+r()*.05,z+Math.sin(a)*l*.5+r()*.05,x+Math.cos(a)*l,z+Math.sin(a)*l);c.stroke()}}}

/* ---------- matières ---------- */
const M={},RACINE=new T.Group();
function salleArcade(){return(c=>{const x=c.getContext('2d'),w=c.width=1024,h=c.height=512;let g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5a4a3c');g.addColorStop(.3,'#3a2c26');g.addColorStop(.5,'#1c1518');g.addColorStop(1,'#2a1d14');x.fillStyle=g;x.fillRect(0,0,w,h);
  const r=graine(12);for(let i=0;i<9;i++){const u=i/9*w+30,q=x.createLinearGradient(u,60,u,150);q.addColorStop(0,'#fff4da');q.addColorStop(1,'#ffc772');x.fillStyle=q;x.fillRect(u,62+(i%2)*46,66,54)}
  for(let i=0;i<70;i++){x.fillStyle=['#ffb347','#ff6a3c','#ffe9b8','#59c7d8'][i%4];x.globalAlpha=.8;x.beginPath();x.arc(r()*w,190+r()*46,2+r()*5,0,TAU);x.fill()}x.globalAlpha=1;return c})(document.createElement('canvas'))}
function matieresTable(){
  M.chrome=std({color:0xe9edf2,metalness:1,roughness:.16,envMapIntensity:1.5});M.acier=std({color:0xaeb4bd,metalness:1,roughness:.34,envMapIntensity:1.3});M.laiton=std({color:0xe0ac4e,metalness:1,roughness:.26,envMapIntensity:1.4});
  M.caout=std({color:0xb4150c,roughness:.62});M.noir=std({color:0x14161b,roughness:.55});M.creme=std({color:0xeadcbc,roughness:.45,envMapIntensity:.45});M.rouge=std({color:0xa81a0e,roughness:.45,envMapIntensity:.6});
  {const n=512,a=nuage(n,3,5,.5,21),b=nuage(n,16,4,.55,22),h=new Float32Array(n*n);const v=(x,y)=>{const e=(y>>3)*n+x,q=a[((y>>2)%n)*n+x];return clamp(Math.sin((x/n*9+q*1.5)*TAU)*.28+.5+b[e]*.55)};
    M.bois=matStd(matiere({n,h:h.map((_,k)=>v(k%n,k/n|0)*.35+b[k]*.2),force:.8,col(k,x,y,s){const t=v(x,y)*.8+b[(y>>4)*n+x]*.25+.1;mel([44,19,12],[112,54,29],t,s)},rug:k=>.5}),{envMapIntensity:.45})}
  {const n=256,a=nuage(n,24,4,.6,33);M.cuir=matStd({normalMap:matiere({n,h:a,force:1.4,col(k,x,y,s){s[0]=s[1]=s[2]=255}}).normalMap},{color:0xc21a10,roughness:.36,envMapIntensity:.8});M.cuir.normalMap.repeat.set(3,3)}}

/* ---------- la bille d'acier : elle reflète vraiment le plateau (rayon réfléchi jusqu'au plan du sol) et le plafond de la salle ---------- */
function matBille(){return new T.ShaderMaterial({uniforms:{tab:M.uTab,ori:M.uOri,rot:{value:new T.Matrix3},r:{value:1},lum:M.uLum,feu:{value:0}},
  vertexShader:'varying vec3 vN,vP,vL;void main(){vL=normalize(position);vN=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec3 vN,vP,vL;uniform sampler2D tab;uniform vec4 ori;uniform float r,lum,feu;
  float boite(vec2 p,vec2 c,vec2 b,float f){vec2 d=abs(p-c)-b;return 1.-smoothstep(-f,f,max(d.x,d.y));}
  vec3 plafond(vec3 d){vec2 p=d.xz/max(d.y,.06);float q=length(p-vec2(-.1,-.12));vec3 c=mix(vec3(.66,.68,.72),vec3(.10,.085,.09),smoothstep(.1,1.5,q));c*=1.-.5*smoothstep(.5,.62,abs(p.x-.15))*smoothstep(.95,.8,abs(p.x-.15));
    c+=vec3(1.,.93,.8)*1.5*boite(p,vec2(-.75,-.62),vec2(.42,.2),.05);c+=vec3(1.,.8,.55)*.9*boite(p,vec2(1.25,-.5),vec2(.16,.75),.06);c+=vec3(.55,.8,1.)*.55*boite(p,vec2(.2,1.7),vec2(1.1,.16),.08);
    float a=atan(d.z,d.x)*22./6.2832;c+=vec3(1.,.62,.25)*1.1*smoothstep(.16,.24,d.y)*smoothstep(.34,.26,d.y)*smoothstep(.32,.1,abs(fract(a)-.5));return c;}
  void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP);
    /* gravure : une étoile et deux filets, pour voir la bille rouler */
    float e=abs(vL.y),g=smoothstep(.035,.02,abs(e-.62))+smoothstep(.02,.008,abs(e-.70))+smoothstep(.022,.01,abs(vL.y));float an=atan(vL.z,vL.x),st=length(vL.xz)*(1.+.42*cos(an*5.));g+=smoothstep(.02,.0,abs(st-.36))*step(.5,e);g=clamp(g,0.,1.);
    n=normalize(n+vL*g*.05);vec3 d=reflect(-v,n),c;
    if(d.y<-.004){float t=vP.y/-d.y;vec2 h=vP.xz+d.xz*t,u=(h-ori.xy)/ori.zw;vec3 s=texture2D(tab,vec2(u.x,1.-u.y)).rgb;s=pow(s,vec3(2.2))*1.15;float de=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.);s=mix(vec3(.10,.045,.02),s,de);s*=mix(.12,1.,smoothstep(0.,1.5,length(h-vP.xz)/r));c=s*lum;c=mix(c,vec3(.09,.05,.03),smoothstep(.0,-.12,-abs(d.y))*0.);}
    else c=plafond(d)*mix(.35,1.,lum);
    float f=pow(1.-max(dot(n,v),0.),4.);c=mix(c*vec3(.86,.89,.95),c,f)+f*.05;c*=1.-g*.45;c+=vec3(1.,.35,.08)*feu*(.35+f);
    c=c/(1.+max(c-.8,0.)*.5);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`})}
const gBille=new T.SphereGeometry(1,64,48),gOmbre=new T.PlaneGeometry(1,1).rotateX(-T2);let mOmbre;
function corpsBille(){const g=new T.Group,m=new T.Mesh(gBille,matBille());m.castShadow=true;mOmbre=mOmbre||new T.MeshBasicMaterial({map:peinte(128,128,(c,w)=>{const q=c.createRadialGradient(64,64,8,64,64,64);q.addColorStop(0,'rgba(0,0,0,.95)');q.addColorStop(.45,'rgba(0,0,0,.55)');q.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=q;c.fillRect(0,0,w,w)}),transparent:true,depthWrite:false});
  const o=new T.Mesh(gOmbre,mOmbre.clone());o.position.y=.03;o.renderOrder=3;g.add(m,o);g.boule=m;g.ombre=o;return g}

/* ---------- lampes ---------- */
const LP={n:0,L:[],I:null,C:null};
const LAMPES_VS='attribute vec3 aC;attribute vec2 aI;varying vec3 vC;varying vec2 vI,vU;void main(){vC=aC;vI=aI;vU=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}';
function lampes(){const{X,zh,zg,zp,am,spots,RC}=TB,L=[],teintes=[[1,.6,.14],[1,.76,.36],[.95,.22,.1],[.2,.72,.68]];
  const libre=(x,z)=>{if(Math.abs(x)>X-.4||z<zh+.42)return false;const cx=X-RC,cz=zh+RC;if(Math.abs(x)>cx&&z<cz&&Math.hypot(Math.abs(x)-cx,z-cz)>RC-.4)return false;const ax=Math.abs(x),zl=ax>TB.PX?lerp(zp,zg,(ax-TB.PX)/(X-TB.PX)):zp+.2;return z<zl-.36};
  const met=(x,z,s,t,d=.62)=>{if(libre(x,z)&&(d<.5||!spots.some(s=>Math.hypot(x-s.x,z-s.z)<TB.rc+.6))&&!L.some(l=>Math.hypot(l.x-x,l.z-z)<d))L.push({x,z,s,t,k:0,a:Math.atan2(z-am.z,x-am.x),d:Math.hypot(x-am.x,z-am.z)})};
  for(let i=0;i<18;i++){const x=am.x+Math.cos(i*TAU/18)*2.62,z=am.z+Math.sin(i*TAU/18)*2.62;if(!spots.some(s=>Math.hypot(x-s.x,z-s.z)<TB.rc+.25))met(x,z,.2,0,.3)};
  spots.forEach((s,k)=>{for(let i=0;i<12;i++)met(s.x+Math.cos(i*TAU/12)*(TB.rc+.36),s.z+Math.sin(i*TAU/12)*(TB.rc+.36),.15,k%4,.24)});
  for(let q=1,r=3.55;r<X*1.5+3;r+=.93,q++){const n=Math.round(TAU*r/.96);for(let i=0;i<n;i++){const a=(i+(q%2)*.5)*TAU/n;met(am.x+Math.cos(a)*r,am.z+Math.sin(a)*r,q%3===1?.3:.25,q%4,.7)}}
  spots.forEach((s,k)=>{for(let i=0;i<6;i++)met(s.x+Math.cos((i+.5)*TAU/6)*TB.rc*.62,s.z+Math.sin((i+.5)*TAU/6)*TB.rc*.62,.13,1,.1)});
  for(let z=zh+.5;z<zp;z+=.17)for(let x=.0;x<X;x+=.17)for(const e of[-1,1])if(Math.hypot(x*e-am.x,z-am.z)>2.7&&!spots.some(s=>Math.hypot(x*e-s.x,z-s.z)<TB.rc+.75))met(x*e,z,.2,1,.8);
  /* rampe d'ampoules sous le fronton */
  LP.sol=L.length;const nb=Math.round((X-RC)*2/.62);for(let i=0;i<=nb;i++)L.push({x:lerp(-(X-RC),X-RC,i/nb),z:zh-.17,s:.17,t:1,k:0,a:0,d:0,y:.68,rampe:i});
  LP.L=L;LP.n=L.length;LP.tei=teintes;LP.I=new T.InstancedBufferAttribute(new Float32Array(LP.n*2),2);LP.C=new T.InstancedBufferAttribute(new Float32Array(LP.n*3),3);
  const g=new T.PlaneGeometry(2,2).rotateX(-T2);g.setAttribute('aI',LP.I);g.setAttribute('aC',LP.C);
  const lum=new T.ShaderMaterial({vertexShader:LAMPES_VS,transparent:true,depthWrite:false,fragmentShader:`varying vec3 vC;varying vec2 vI,vU;void main(){float d=length(vU);if(d>1.)discard;float a=atan(vU.y,vU.x),f=.5+.5*cos(a*14.);vec3 b=vC*(.40+.10*f*smoothstep(1.,.3,d)-.10*d*d);b+=.16*smoothstep(.42,.0,length(vU-vec2(-.35,.4)));
      vec3 h=mix(vC,vec3(1.,.97,.88),smoothstep(.85,.05,d)*(.35+.6*vI.y))*(1.05+.12*f);vec3 c=mix(b,h,vI.x);c=mix(vec3(.07,.045,.04),c,smoothstep(.95,.84,d));gl_FragColor=vec4(c,smoothstep(1.,.95,d));}`});
  const halo=new T.ShaderMaterial({vertexShader:LAMPES_VS.replace('vec4(position,1.)','vec4(position*3.9,1.)'),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fragmentShader:'varying vec3 vC;varying vec2 vI,vU;void main(){float d=length(vU);if(d>1.||vI.x<.01)discard;float g=exp(-d*d*4.2)*(1.-d);gl_FragColor=vec4(vC*g*vI.x*(.42+.3*vI.y),1.);}'});
  const a=new T.InstancedMesh(g,lum,LP.n),b=new T.InstancedMesh(g,halo,LP.n);L.forEach((l,i)=>{const m=mat4(l.x,l.y||.012,l.z,0,-l.a,0,l.s);a.setMatrixAt(i,m);b.setMatrixAt(i,mat4(l.x,(l.y||.012)+.006,l.z,0,0,0,l.s))});a.frustumCulled=b.frustumCulled=false;a.renderOrder=1;b.renderOrder=2;RACINE.add(a,b)}

/* le chemin de la bille : un ruban de lumière sous le vernis, du blanc chaud (tout de suite) à l'ambre (bientôt) */
const RN=40;let mRuban;
function ruban(){mRuban=mRuban||new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'attribute vec2 k;varying vec2 v;void main(){v=k;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;void main(){float b=smoothstep(1.,.72,abs(v.x)),l=smoothstep(.72,.86,abs(v.x))*b;gl_FragColor=vec4(mix(vec3(1.,.55,.08),vec3(1.,.88,.45),v.y),(b*.6+l*.34)*smoothstep(0.,.3,v.y)*(.6+.4*v.y));}'});
  const g=new T.BufferGeometry,I=[];for(let i=0;i<RN-1;i++){const a=i*4;I.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(I);g.setAttribute('position',new T.BufferAttribute(new Float32Array(RN*12),3));g.setAttribute('k',new T.BufferAttribute(new Float32Array(RN*8),2));const m=new T.Mesh(g,mRuban);m.frustumCulled=false;m.renderOrder=.8;m.position.y=.008;m.material.side=T.DoubleSide;return m}

/* ---------- zones rouges rayées : le même signe pour tous les pièges ---------- */
const ZONES=[];
function zone(k,x,z,q,rot=0){const m=ZONES.find(o=>!o.visible)||(()=>{const o=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-T2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:0},q:{value:new T.Vector4},o:{value:0},t:M.uT,e:{value:1}},
    vertexShader:'uniform float e;varying vec2 p,w;void main(){p=vec2(position.x,-position.z)*e;vec4 a=modelMatrix*vec4(position.x*e,position.y,position.z*e,1.);w=a.xz;gl_Position=projectionMatrix*viewMatrix*a;}',
    fragmentShader:`uniform int k;uniform vec4 q;uniform float o,t;varying vec2 p,w;float sd(){if(k==0){vec2 d=abs(p)-q.xy+.16;return length(max(d,0.))+min(max(d.x,d.y),0.)-.16;}if(k==1)return length(p)-q.x;return max(length(p)-q.x,max(dot(p,vec2(sin(q.y),-cos(q.y))),dot(p,vec2(-sin(q.z),cos(q.z)))));}
      void main(){float d=sd();if(d>0.)discard;float s=smoothstep(.42,.5,abs(fract((w.x+w.y)*.95-t*.55)-.5)*2.);vec3 c=mix(vec3(.86,.07,.03),vec3(.42,.015,.02),s);float b=smoothstep(-.13,-.1,d);c=mix(c,vec3(1.,.86,.7),b);gl_FragColor=vec4(c,o*mix(.78,1.,b));}`}));o.position.y=.045;o.renderOrder=2.5;o.frustumCulled=false;RACINE.add(o);ZONES.push(o);return o})();
  const u=m.material.uniforms;u.k.value=k;u.q.value.set(...q,...Array(4-q.length).fill(0));u.e.value=Math.max(q[0],k?0:q[1])+.05;u.o.value=0;m.position.x=x;m.position.z=z;m.rotation.y=rot;m.visible=true;return m}

/* ---------- pièces ---------- */
const extr=(s,d,b=.05,seg=20)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:3,curveSegments:seg});g.rotateX(-T2);return g};
function formeBatte(L,r0,r1){const a=Math.acos((r0-r1)/L),s=new T.Shape;s.absarc(0,0,r0,a,TAU-a,false);s.absarc(L,0,r1,-a,a,false);s.closePath();return s}
function batte(L,r0,r1,h,geante){const g=new T.Group,b=new T.Mesh(extr(formeBatte(L,r0-.06,r1-.06),h-.1,.05,28),M.creme),c=new T.Mesh(extr(formeBatte(L,r0+.045,r1+.045),h*.4,.04,28),M.caout);b.position.y=.06;c.position.y=h*.26;
  const s=new T.ShapeGeometry(formeBatte(L,r0-.13,r1-.13),28),uv=s.attributes.uv,p=s.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(p.getX(i)+r0)/(L+r0+r1),p.getY(i)/r0/2+.5);s.rotateX(-T2);
  const W=1024,H=Math.max(64,Math.round(W*2*r0/(L+r0+r1))),k=W/(L+r0+r1),t=new T.Mesh(s,std({roughness:.24,envMapIntensity:.55,map:peinte(W,H,c=>{c.fillStyle='#f6ead0';c.fillRect(0,0,W,H);c.translate(r0*k,H/2);c.scale(k,k);const N=geante?Math.floor(L/1.15):1;c.fillStyle=VERM;c.beginPath();c.moveTo(r0*.9,-r0*.32);c.lineTo(L,-r1*.3);c.lineTo(L,r1*.3);c.lineTo(r0*.9,r0*.32);c.fill();
      if(geante)for(let i=1;i<N;i++){const x=i*1.15+.2,q=lerp(r0,r1,x/L)*.62;c.save();c.translate(x,0);c.beginPath();etoilePts(5,q,.44,0).forEach(([a,b],j)=>j?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=OR;c.fill();c.strokeStyle=ENCRE;c.lineWidth=.035;c.stroke();c.restore()}
      c.beginPath();c.arc(0,0,r0*.66,0,TAU);c.fillStyle=CANARD;c.fill();c.strokeStyle=ENCRE;c.lineWidth=.04;c.stroke();c.beginPath();etoilePts(5,r0*.5,.44,0).forEach(([a,b],j)=>j?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=CREME;c.fill()})}));t.position.y=h+.075;t.receiveShadow=true;
  const v=new T.Mesh(new T.CylinderGeometry(r0*.16,r0*.16,.1,20),M.chrome);v.position.y=h+.1;b.castShadow=c.castShadow=true;b.receiveShadow=true;g.add(b,c,t,v);return g}
const CH=[];
function champignon(s,i){const r=TB.rc,g=new T.Group,co=[[VERM,CREME],[CANARD,CREME],[OR,VERM],['#7a1f4f',OR]][i%4];
  const j=new T.Mesh(new T.CylinderGeometry(r*.72,r*.86,.75,48),M.creme);j.position.y=.42;const an=new T.Mesh(new T.TorusGeometry(r*.8,.075,14,56).rotateX(T2),M.chrome);an.position.y=.62;
  const P=[[0,1.3],[r*.5,1.27],[r*.84,1.17],[r*.98,1.03],[r,.94],[r*.95,.88],[0,.88]].map(([x,y])=>new T.Vector2(x,y)),chap=new T.LatheGeometry(new T.SplineCurve(P.slice(0,5)).getPoints(22).concat(P.slice(5)),64),uv=chap.attributes.uv,p=chap.attributes.position;for(let k=0;k<uv.count;k++)uv.setXY(k,p.getX(k)/r/2+.5,.5-p.getZ(k)/r/2);
  const t=peinte(512,512,c=>{c.translate(256,256);c.scale(256,256);c.fillStyle=co[0];c.fillRect(-1,-1,2,2);for(let k=0;k<16;k++){c.beginPath();c.moveTo(0,0);c.arc(0,0,1.1,k*TAU/16,(k+.5)*TAU/16);c.closePath();c.fillStyle='rgba(0,0,0,.13)';c.fill()}c.lineWidth=.035;c.strokeStyle=co[1];c.beginPath();c.arc(0,0,.86,0,TAU);c.stroke();c.beginPath();etoilePts(8,.78,.6).forEach(([a,b],k)=>k?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=co[1];c.fill();c.strokeStyle=ENCRE;c.lineWidth=.03;c.stroke();c.beginPath();c.arc(0,0,.4,0,TAU);c.fillStyle=co[0];c.fill();c.stroke();
    c.scale(.01,.01);c.font='400 40px "Lilita One",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=5;c.lineJoin='round';c.strokeText('100',0,2);c.fillStyle='#fff6de';c.fillText('100',0,2)}),m=std({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.05,roughness:.2,envMapIntensity:.8}),ch=new T.Mesh(chap,m);
  for(const o of[j,an,ch])o.castShadow=o.receiveShadow=true;g.add(j,an,ch);g.position.set(s.x,-1.31,s.z);RACINE.add(g);
  const tr=new T.Mesh(new T.TorusGeometry(r+.07,.055,12,64).rotateX(T2),M.chrome);tr.position.set(s.x,.02,s.z);tr.receiveShadow=true;RACINE.add(tr);
  const h=new T.Mesh(gOmbre,new T.MeshBasicMaterial({map:M.tHalo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,color:new T.Color(co[0]).lerp(new T.Color('#ffb060'),.4)}));h.scale.setScalar(6.2);h.position.set(s.x,.03,s.z);h.renderOrder=2;RACINE.add(h);
  CH.push({x:s.x,z:s.z,r,g,m,h,feu:0,choc:0,plan:[]})}
/* ressort de longueur variable : les sommets sont recalculés quand il bouge */
const TOURS=13,SEG=15,COTE=7;
function ressort(R,f,mat){const n=TOURS*SEG+1,g=new T.BufferGeometry,p=new Float32Array(n*COTE*3),q=new Float32Array(n*COTE*3),I=[];for(let i=0;i<n-1;i++)for(let j=0;j<COTE;j++){const a=i*COTE+j,b=i*COTE+(j+1)%COTE;I.push(a,b,a+COTE,b,b+COTE,a+COTE)}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(q,3));g.setIndex(I);
  const m=new T.Mesh(g,mat);m.castShadow=true;m.frustumCulled=false;m.long=L=>{if(Math.abs(L-m.l)<.002)return;m.l=L;let k=0;const pas=L/TOURS/TAU,h=Math.hypot(R,pas),cs=R/h,sn=pas/h;for(let i=0;i<n;i++){const a=i/SEG*TAU,c=Math.cos(a),s=Math.sin(a),x=L*i/(n-1);for(let j=0;j<COTE;j++){const b=j/COTE*TAU,u=Math.cos(b),v=Math.sin(b);/* u : vers l'extérieur, v : binormale */const nx=v*cs,ny=u*c+v*sn*s,nz=u*s-v*sn*c;p[k]=x+nx*f;p[k+1]=R*c+ny*f;p[k+2]=R*s+nz*f;q[k]=nx;q[k+1]=ny;q[k+2]=nz;k+=3}}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true};m.l=-1;return m}
const GANTS=[];
function gant(s,i){const e=Math.min(1,TB.hR/1.62),g=new T.Group,f=new T.Group,S=(sx,sy,sz,x,y,z,m=M.cuir,rz=0)=>{const o=new T.Mesh(new T.SphereGeometry(1,36,26),m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);o.rotation.y=rz;o.castShadow=o.receiveShadow=true;f.add(o);return o};
  /* le gant pointe vers -x local ; origine = le poing */
  S(.62,.56,.63,.0,.64,0);S(.42,.5,.56,-.36,.62,.0);S(.5,.5,.5,.42,.62,0);S(.44,.24,.2,-.05,.78,.55,M.cuir,.42);
  const P=[[.4,.42],[.36,.46],[.4,.5],[.5,.46],[.52,.44],[.52,0]],ma=new T.Mesh(new T.CylinderGeometry(.5,.43,.5,40).rotateZ(T2),M.creme);ma.position.set(.98,.62,0);const li=new T.Mesh(new T.TorusGeometry(.475,.05,10,40).rotateY(T2),M.rouge);li.position.set(.78,.62,0);const l2=li.clone();l2.position.x=1.22;l2.scale.setScalar(.95);
  const pl=new T.Mesh(new T.CylinderGeometry(.4,.4,.08,36).rotateZ(T2),M.chrome);pl.position.set(1.28,.62,0);for(const o of[ma,li,l2,pl]){o.castShadow=o.receiveShadow=true;f.add(o)}
  const c=new T.Mesh(new T.PlaneGeometry(.6,.6).rotateX(-T2).rotateY(s>0?0:Math.PI),new T.MeshBasicMaterial({map:M.tEtoile,transparent:true,depthWrite:false}));c.position.set(.08,1.215,0);f.add(c);
  const r=ressort(.33,.062,M.chrome),t=new T.Mesh(new T.CylinderGeometry(.1,.1,1,16).rotateZ(T2),M.acier);r.position.y=t.position.y=.62;g.add(f,r,t);g.scale.setScalar(e);g.rotation.y=s>0?0:Math.PI;g.position.set(s*TB.X,0,TB.rang(i));RACINE.add(g);
  const o={s,i,z:TB.rang(i),e,g,f,ext:-1,pose(d){/* d : avancée du poing depuis le mur, en unités de la table */if(Math.abs(d-o.ext)<.001)return;o.ext=d;const x=-d/e+.78;f.position.x=x;const L=Math.max(.5,-x+.9);r.position.x=x+1.3;r.long(L);t.scale.x=L;t.position.x=x+1.3+L/2;g.visible=d>-.35}};o.pose(-.4);GANTS.push(o)}

function decale(P,d){return P.map(([x,z])=>[x,z])}
function tube(P,r,mat,y,ferme){const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(([x,z])=>new T.Vector3(x,y,z)),!!ferme,'catmullrom',.15),P.length*8,r,12,!!ferme),mat);m.castShadow=m.receiveShadow=true;RACINE.add(m);return m}
const plot=(x,z,h=.62)=>{const g=new T.Group,a=new T.Mesh(new T.CylinderGeometry(.13,.16,h,20),M.chrome),b=new T.Mesh(new T.TorusGeometry(.17,.07,10,24).rotateX(T2),M.caout);a.position.y=h/2;b.position.y=.42;g.add(a,b);g.position.set(x,0,z);g.traverse(o=>{o.castShadow=o.receiveShadow=true});RACINE.add(g)};
const ELAS=[];
/* élastique tendu entre deux plots : il se déforme quand la bille le frappe */
function elastique(x1,z1,x2,z2,nx,nz){plot(x1,z1);plot(x2,z2);const n=24,m=new T.Mesh(new T.BufferGeometry,M.caout),o={x1,z1,x2,z2,nx,nz,m,a:0,u:.5,t:9,trace(){const P=[];for(let i=0;i<=n;i++){const k=i/n,q=Math.min(k/Math.max(.05,o.u),(1-k)/Math.max(.05,1-o.u)),d=o.a*lisse(q);P.push(new T.Vector3(lerp(x1,x2,k)+nx*(.16-d),.42,lerp(z1,z2,k)+nz*(.16-d)))}m.geometry.dispose();m.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(P),n,.07,8)}};o.trace();m.castShadow=true;m.frustumCulled=false;RACINE.add(m);ELAS.push(o);return o}

/* ---------- montage ---------- */
let BAT=[],GBAT=[],LANCE={},AIM={},PORTE=null,PLATEAU=null;
function vide3D(){const garde=new Set;for(const v of Object.values(M)){if(!v)continue;garde.add(v);if(v.isMaterial)garde.add(v.map)}RACINE.traverse(o=>{const t=o.material&&o.material.map;if(t&&!garde.has(t))t.dispose();if(o.geometry&&o.geometry!==gBille&&o.geometry!==gOmbre)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()});RACINE.clear();CH.length=GANTS.length=ELAS.length=ZONES.length=0;if(PLATEAU){PLATEAU.dispose();PLATEAU=null}}
function construit(){vide3D();const{X,zh,zb,zg,zp,zH,zB,PX,RC,am}=TB,q=.12;
  /* plateau */
  const x0=-X-q,z0=zh-q,w=2*(X+q),h=zb+1-z0,k=Math.min(112,4096/w),t=PLATEAU=peinte(Math.round(w*k),Math.round(h*k),(c,cw,ch)=>peintPlateau(c,cw,ch,x0,z0,k));M.uTab.value=t;M.uOri.value.set(x0,z0,w,h);
  const p=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-T2),std({map:t,roughness:.62,envMapIntensity:.16,color:0xe2e2e2}));p.position.set(0,0,z0+h/2);p.receiveShadow=true;RACINE.add(p);M.plateau=p.material;
  lampes();
  /* caisse en bois et fronton */
  const boite=(x,y,z,l,ha,pr,m)=>{const b=new T.Mesh(new T.BoxGeometry(l,ha,pr),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;RACINE.add(b);const u=b.geometry.attributes.uv,v=l>pr?l/4:pr/4;for(let i=0;i<u.count;i++)l>pr?u.setXY(i,u.getY(i)*.25,u.getX(i)*v):u.setXY(i,u.getX(i)*.25,u.getY(i)*v);return b};
  for(const s of[-1,1]){boite(s*(X+.72),.25,(zH+zB)/2,1.3,.66,zB-zH+4,M.bois);tube([[s*(X+.02),zh+RC],[s*(X+.02),zg-.05]],.075,M.chrome,.55)}
  boite(0,.25,(zH-3+zh-.3)/2,2*X+4,.62,zh-.3-zH+3,M.noir);
  {const l=2*X+3,p=1.9,k=96,n=Math.round(l/.62)|1,b=l/n,t=peinte(Math.round(l*k),Math.round(p*k),(c,w,h)=>{c.scale(k,k);for(let i=0;i<n;i++){const x=i*b;c.beginPath();c.moveTo(x,0);c.lineTo(x,p-.42);c.quadraticCurveTo(x+b/2,p+.24,x+b,p-.42);c.lineTo(x+b,0);c.closePath();c.fillStyle=i%2?CREME:'#b5230f';c.fill();c.strokeStyle='#e0a23a';c.lineWidth=.06;c.beginPath();c.moveTo(x,p-.42);c.quadraticCurveTo(x+b/2,p+.24,x+b,p-.42);c.stroke()}
      const g=c.createLinearGradient(0,0,0,p);g.addColorStop(0,'rgba(10,4,10,.62)');g.addColorStop(.55,'rgba(10,4,10,.18)');g.addColorStop(1,'rgba(10,4,10,.0)');c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(0,0,l,p)}),m=new T.Mesh(new T.PlaneGeometry(l,p).rotateX(-T2),std({map:t,transparent:true,roughness:.8,alphaTest:.5}));m.position.set(0,.6,zh-.3-p/2);m.castShadow=m.receiveShadow=true;RACINE.add(m)}
  /* coins arrondis : plaque peinte, rail de chrome */
  const A=n=>Array.from({length:n+1},(_,i)=>i/n*T2);
  for(const s of[-1,1]){const f=new T.Shape;f.moveTo(X+.1,-(zh-.4));f.lineTo(X+.1,-(zh+RC));for(const a of A(20))f.lineTo(X-RC+Math.cos(a)*RC,-(zh+RC-Math.sin(a)*RC));f.lineTo(X-RC,-(zh-.4));f.closePath();const g=extr(f,.42,.03,8);if(s<0){g.scale(-1,1,1);const I=g.index;if(!I){const P=g.attributes.position.array,N=g.attributes.normal.array;for(const a of[P,N])for(let i=0;i<a.length;i+=9)for(let j=0;j<3;j++){const v=a[i+j];a[i+j]=a[i+3+j];a[i+3+j]=v}}}
    const m=new T.Mesh(g,M.rouge);m.castShadow=m.receiveShadow=true;RACINE.add(m);tube(A(14).map(a=>[s*(X-RC+Math.cos(a)*RC),zh+RC-Math.sin(a)*RC]),.085,M.chrome,.55);
    const e=new T.Mesh(new T.ShapeGeometry(forme(etoilePts(5,.4,.44))).rotateX(-T2),M.laiton);e.position.set(s*(X-RC*.17),.47,zh+RC*.17);e.receiveShadow=true;RACINE.add(e)}
  tube([[-(X-RC),zh],[X-RC,zh]],.085,M.chrome,.55);
  /* boîtes des gants à ressort, le long des deux murs */
  for(const s of[-1,1])for(let i=0;i<TB.nR;i++){const z=TB.rang(i),b=boite(s*(X+.5),.72,z,.72,1.5,TB.hR*.84,M.rouge);b.castShadow=false;const l=new T.Mesh(new T.PlaneGeometry(.5,TB.hR*.66).rotateX(-T2),std({map:M.tBoite,roughness:.35}));l.position.set(s*(X+.48),1.475,z);l.rotation.y=s>0?0:Math.PI;l.receiveShadow=true;RACINE.add(l);boite(s*(X+2.4),.8,z,3.1,1.7,TB.hR,M.noir).castShadow=false;gant(s,i)}
  /* élastiques des murs, entre les boîtes : la bille y rebondit fort */
  TB.elas=[];
  /* bas de table : guides, tablier, battes, couloir du lanceur */
  const lc=2*TB.r+.2;TB.lc=lc;const gu=(s,xa)=>{const za=lerp(zp,zg,(xa-PX)/(X-PX)),d=Math.hypot(xa-PX,zp-za)||1;elastique(s*xa,za,s*(PX+.36),zp-.02,-s*(zp-za)/d,-(xa-PX)/d)};
  gu(-1,X-.18);if(X-lc>PX+.7)gu(1,X-lc-.12);
  for(const s of[-1,1]){const xa=s<0?X:X-lc,f=new T.Shape;f.moveTo(s*xa,-(lerp(zp,zg,(xa-PX)/(X-PX))+.3));f.lineTo(s*(PX+.25),-(zp+.42));f.lineTo(s*(PX-.2),-(zp+.95));f.lineTo(s*(PX-.2),-(zB+1));f.lineTo(s*xa,-(zB+1));f.closePath();const m=new T.Mesh(extr(f,.34,.04,4),M.bois);const u=m.geometry.attributes.uv,P=m.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,P.getZ(i)*.25,P.getX(i)*.25);m.castShadow=m.receiveShadow=true;RACINE.add(m)}
  boite(0,.17,zb+1.3,2*PX,.42,2,M.noir);
  BAT=[-1,1].map(s=>{const g=batte(TB.Lb,.42,.24,.62);g.position.set(s*PX,0,zp+.12);RACINE.add(g);return{s,g,t:-9,haut:0}});
  GBAT=[-1,1].map(s=>{const g=batte(TB.Lg,.62,.36,.72,1);g.position.set(s*TB.GX,0,TB.gz);g.visible=false;RACINE.add(g);return{s,g,t:-9}});
  {const g=new T.Group,a=new T.Mesh(new T.CylinderGeometry(.24,.28,.7,28),M.chrome),b=new T.Mesh(new T.TorusGeometry(.3,.11,12,32).rotateX(T2),M.caout);a.position.y=.35;b.position.y=.4;g.add(a,b);g.traverse(o=>{o.castShadow=true});g.position.set(0,0,TB.gz+.1);g.visible=false;RACINE.add(g);TB.butee=g}
  /* lanceur : ressort, tige, tête ; petite porte en fil d'acier */
  {const g=new T.Group,x=X-TB.r-.08,r=ressort(.3,.055,M.chrome),t=new T.Mesh(new T.CylinderGeometry(.13,.13,3,18).rotateZ(T2),M.acier),b=new T.Mesh(new T.CylinderGeometry(.42,.42,.24,32).rotateZ(T2),M.caout),z=TB.zz=zg+.95;t.position.x=1.6;g.add(r,t,b);g.traverse(o=>{o.castShadow=true});g.rotation.y=-T2;g.position.set(x,.5,z+TB.r+.12);r.position.x=.12;RACINE.add(g);LANCE={g,r,x,z,z0:z+TB.r+.12,tir:0};
    PORTE=new T.Group;const f=new T.Mesh(new T.TorusGeometry(.32,.035,8,30,Math.PI),M.chrome);f.scale.set(lc/.7,1,1);PORTE.add(f);PORTE.position.set(X-lc/2,.36,zg+.02);PORTE.rotation.x=-.5;RACINE.add(PORTE)}
  /* aimant */
  {const d=new T.Mesh(new T.CircleGeometry(1.32,64).rotateX(-T2),new T.MeshStandardMaterial({map:M.tAimant,roughness:.32,metalness:.55,envMapIntensity:1.1}));d.position.set(am.x,.014,am.z);d.receiveShadow=true;const c=new T.Mesh(new T.TorusGeometry(1.33,.05,12,64).rotateX(T2),M.chrome);c.position.set(am.x,.02,am.z);const h=new T.Mesh(gOmbre,new T.MeshBasicMaterial({map:M.tHalo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,color:0xff7a2a}));h.scale.setScalar(5.4);h.position.set(am.x,.035,am.z);h.renderOrder=2;RACINE.add(d,c,h);AIM={d,h,feu:0}}
  TB.spots.forEach(champignon)}
function images3D(){M.uTab={value:null};M.uOri={value:new T.Vector4};M.uLum={value:1};M.uT={value:0};
  M.tHalo=peinte(256,256,c=>{const g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,256,256)});
  M.tEtoile=peinte(128,128,c=>{c.translate(64,64);c.beginPath();etoilePts(5,58,.44).forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=CREME;c.fill()});
  M.tBoite=peinte(128,256,(c,w,h)=>{c.fillStyle='#e9ba55';c.fillRect(0,0,w,h);c.strokeStyle=ENCRE;c.lineWidth=8;c.strokeRect(8,8,w-16,h-16);c.save();c.beginPath();c.rect(18,18,w-36,h-36);c.clip();for(let i=-6;i<10;i++){c.fillStyle=i%2?VERM:CREME;c.beginPath();c.moveTo(0,i*40);c.lineTo(w,i*40+60);c.lineTo(w,i*40+100);c.lineTo(0,i*40+40);c.fill()}c.restore();c.translate(w/2,h/2);c.beginPath();c.arc(0,0,40,0,TAU);c.fillStyle=ENCRE;c.fill();c.beginPath();etoilePts(5,32,.44).forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=OR;c.fill()});
  M.tAimant=peinte(512,512,c=>{c.translate(256,256);const q=c.createLinearGradient(-256,-256,256,256);q.addColorStop(0,'#c9ced6');q.addColorStop(.5,'#8d949f');q.addColorStop(1,'#dfe3e8');c.fillStyle=q;c.fillRect(-256,-256,512,512);for(let r=10;r<250;r+=5){c.strokeStyle='rgba(20,24,30,'+(r%25?.13:.55)+')';c.lineWidth=r%25?1:4;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
    for(let i=0;i<8;i++){c.save();c.rotate(i*TAU/8);c.translate(0,-196);c.beginPath();c.arc(0,0,15,0,TAU);c.fillStyle='#5d646f';c.fill();c.lineWidth=3;c.strokeStyle='#23272e';c.stroke();c.fillStyle='#23272e';c.fillRect(-12,-2.5,24,5);c.restore()}c.beginPath();c.arc(0,0,60,0,TAU);c.fillStyle='#b01a10';c.fill();c.lineWidth=7;c.strokeStyle='#23272e';c.stroke();c.fillStyle='#f6e7c3';c.beginPath();etoilePts(5,42,.44).forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill()})}
