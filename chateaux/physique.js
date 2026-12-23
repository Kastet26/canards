/* La bataille de châteaux : la physique. Aucun affichage : elle tourne aussi sous Node pour les réglages.
   Les pierres d'un château debout sont scellées (corps fixes) et coûtent très peu. Un choc entame la solidité des pierres voisines ;
   celles qui cèdent deviennent de vraies pierres qui tombent. Ensuite, toute pierre qui n'est plus portée par en dessous
   finit par lâcher à son tour : le mur s'écroule pierre par pierre. Moteur de corps rigides : Rapier (Apache 2.0). */
const PHYS=(()=>{
const {TAU,PI,clamp}=CH;let R=null;
let ampleur=1;/* rayon des chocs, plus large quand on est peu nombreux */
const ev={impact(){},pierre(){},plouf(){},eboulis(){},couronne(){},ding(){},abat(){},broie(){},explose(){},fin(){}};
let W=null,file=null,B=[],chateaux=[[],[]],tirs=[],T=0,resist=1,vent=0,deH=new Map(),aTester=new Map(),nTir=0,couronnes=[null,null],prochainBoum=[];
const tot=[1,1],debout=[1,1],effondre=[0,0];
/* un château rend les armes quand il ne lui reste que cette part de ses pierres : le donjon s'effondre et la couronne tombe */
const SEUIL=.56,SEUILD=.5,SEUILR=.36,totD=[1,1],deboutD=[1,1],rangs=[new Map(),new Map()];

/* points d'un quartier de tour, dans son repère (l'axe de la tour à l'origine, arc centré sur +x) */
function pointsQuartier(p,n=3){const P=[];for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*p.A;for(const r of[p.R,p.Ri])for(const y of[-p.h/2,p.h/2])P.push(r*Math.cos(a),y,r*Math.sin(a))}return P}
/* le point (x,z) est-il au-dessus de la pierre p ? */
function couvre(p,x,z,g=.02){const c=Math.cos(p.ry),s=Math.sin(p.ry),dx=x-p.x,dz=z-p.z,u=c*dx-s*dz,v=s*dx+c*dz;
  if(p.f==='q'){const r=Math.hypot(u,v),a=Math.atan2(v,u);return r>p.Ri-g&&r<p.R+g&&Math.abs(a)<p.A/2+g/Math.max(r,.5)}
  if(p.f==='c'||p.f==='t')return Math.hypot(u,v)<p.R;return Math.abs(u)<p.l/2+g&&Math.abs(v)<p.e/2+g}
/* quelques points de sa base (en repère du monde), pour savoir qui la porte */
function semelle(p){const c=Math.cos(p.ry),s=Math.sin(p.ry),L=[],pt=(u,v)=>L.push([p.x+c*u+s*v,p.z-s*u+c*v]);
  if(p.f==='q'){for(const a of[-.36,-.12,.12,.36])for(const r of[.2,.5,.8]){const q=p.Ri+(p.R-p.Ri)*r;pt(q*Math.cos(a*p.A),q*Math.sin(a*p.A))}}
  else if(p.f==='c'){for(let i=0;i<24;i++)pt((p.R-.75)*.51*Math.cos(i*TAU/24),(p.R-.75)*.51*Math.sin(i*TAU/24))}
  else if(p.f==='t'){for(let i=0;i<6;i++)pt(p.R*.6*Math.cos(i*TAU/6),p.R*.6*Math.sin(i*TAU/6))}
  else for(const a of[-.42,-.14,.14,.42])for(const b of[-.4,0,.4])pt(a*p.l,b*p.e);return L}
const centre=p=>{if(p.f!=='q')return[p.x,p.y,p.z];const r=(p.R+p.Ri)/2;return[p.x+Math.cos(p.ry)*r,p.y,p.z-Math.sin(p.ry)*r]};
const volume=p=>p.f==='q'?p.A/2*(p.R*p.R-p.Ri*p.Ri)*p.h:p.f==='c'?PI*p.R*p.R*p.h/3*.35:p.f==='t'?PI*p.R*p.R*p.h:p.l*p.h*p.e;
const DENS={pierre:1,dalle:1,bois:.45,ardoise:.5,baril:.6,or:2.2};
function forme(p){const C=R.ColliderDesc,g=.985;let d;
  if(p.f==='q')d=C.convexHull(new Float32Array(pointsQuartier(p).map((v,i)=>i%3===1?v*.995:v*.995)));
  else if(p.f==='c')d=C.cone(p.h/2,p.R);else if(p.f==='t')d=C.cylinder(p.h/2,p.R);else if(p.f==='o')d=C.cylinder(p.h/2,p.l/2);
  else d=C.cuboid(p.l/2*g,p.h/2*.995,p.e/2*g);
  return d.setDensity(DENS[p.m]||1).setFriction(p.m==='ardoise'?.5:.75).setRestitution(p.m==='or'?.35:.05)}

async function charge(rapier){R=rapier;if(R.init)await R.init()}

/* ---------- monter le décor ---------- */
function terrain(){const nx=100,nz=56,x0=-62,x1=62,z0=-22,z1=34,h=new Float32Array((nx+1)*(nz+1));
  /* champ de hauteurs de Rapier : lignes le long de z, colonnes le long de x, rangé colonne par colonne */
  for(let j=0;j<=nx;j++)for(let i=0;i<=nz;i++)h[j*(nz+1)+i]=CH.relief(x0+(x1-x0)*j/nx,z0+(z1-z0)*i/nz);
  const b=W.createRigidBody(R.RigidBodyDesc.fixed().setTranslation((x0+x1)/2,0,(z0+z1)/2));W.createCollider(R.ColliderDesc.heightfield(nz,nx,h,{x:x1-x0,y:1,z:z1-z0}).setFriction(.95).setRestitution(.06),b)}
function monte(manche,resistance=1){if(W){W.free();W=null}W=new R.World({x:0,y:-CH.G,z:0});file=new R.EventQueue(true);B=[];tirs=[];deH=new Map();aTester=new Map();chateaux=[[],[]];prochainBoum=[];T=0;resist=resistance;couronnes=[null,null];terrain();
  for(const eq of[0,1])for(const p of CH.chateau(manche,eq))pose(p,eq);liens();
  for(const eq of[0,1]){tot[eq]=chateaux[eq].reduce((s,b)=>s+b.vol,0);debout[eq]=tot[eq];effondre[eq]=0;totD[eq]=deboutD[eq]=chateaux[eq].reduce((s,b)=>s+(b.p.part==='donjon'?b.vol:0),0);rangs[eq].clear();for(const b of chateaux[eq])if(porteur(b)){const r=rangs[eq].get(b.p.rang);if(r){r[0]++;r[1]++}else rangs[eq].set(b.p.rang,[1,1])}}return B}
const porteur=b=>b.p.part==='donjon'&&b.p.m==='pierre'&&b.p.rang>=0,
/* la terrasse et le socle de la couronne se fendent mais ne cassent pas : ils tombent avec le donjon */
  tenace=b=>b.p.part==='donjon'&&b.p.m==='dalle'&&!effondre[b.eq];
function pose(p,eq){const b={p,eq,n:B.length,c:centre(p),vol:volume(p),pv:p.k,fixe:true,mort:false,porte:[],sur:[],cote:[],x:p.x,y:p.y,z:p.z,q:{x:0,y:Math.sin(p.ry/2),z:0,w:Math.cos(p.ry/2)},calme:0,qui:-1,tL:0};
  const rb=W.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(p.x,p.y,p.z).setRotation(b.q));b.rb=rb;b.col=W.createCollider(forme(p),rb);deH.set(b.col.handle,b);B.push(b);chateaux[eq].push(b);if(p.f==='o')couronnes[eq]=b;return b}
/* qui porte qui : on regarde sous chaque pierre (12 points de sa base) */
function liens(){for(const L of chateaux){for(const b of L){const bas=b.p.y-b.p.h/2;b.sol=bas<CH.BASE+.06;const S=semelle(b.p);b.appui=[];
      for(const a of L){if(a===b)continue;const haut=a.p.y+a.p.h/2;if(Math.abs(haut-bas)<.09&&Math.hypot(a.c[0]-b.c[0],a.c[2]-b.c[2])<7){let n=0;for(const[x,z]of S)if(couvre(a.p,x,z))n++;if(n){b.appui.push([a,n/S.length]);a.sur.push(b)}}
        /* voisines de côté, au même rang : elles se retiennent un moment */
        if(Math.abs(a.p.y-b.p.y)<(b.p.pont?.75:.35)&&Math.hypot(a.c[0]-b.c[0],a.c[2]-b.c[2])<(lx(a)+lx(b))/2+(b.p.pont?.7:.35)){b.cote.push(a);if(b.p.pont&&!a.p.pont)a.sur.push(b)}}}}}
const lx=b=>b.p.f==='q'?Math.min(3,(b.p.R+b.p.Ri)/2*b.p.A+.3):Math.max(b.p.l||b.p.R*2,.5);
/* part de la base encore portée. Un toit repose sur quelques poteaux ; une passerelle tient par ses deux bouts */
const porteDe=b=>{if(b.sol)return 1;if(b.p.pont){let g=0,d=0;for(const a of b.cote)if(a.fixe&&!a.p.pont){if(a.c[0]<b.c[0])g=1;else d=1}return g&&d?1:0}let f=0;for(const[a,k]of b.appui)if(a.fixe)f+=k;return b.p.f==='c'?f*2.2:f};
/* part de base portée en dessous de laquelle une pierre ne tient plus ; les dalles du donjon, agrafées, tiennent sur bien moins */
const TIENT=.3,assise=b=>b.p.part==='donjon'&&b.p.m==='dalle'&&!effondre[b.eq]?.13:TIENT;

/* ---------- une pierre se descelle ---------- */
function lache(b,ix=0,iy=0,iz=0,qui=-1){if(!b.fixe||b.mort)return;b.fixe=false;b.qui=qui;b.tL=T;debout[b.eq]-=b.vol;if(b.p.part==='donjon'){deboutD[b.eq]-=b.vol;if(porteur(b))rangs[b.eq].get(b.p.rang)[1]--}b.rb.setBodyType(R.RigidBodyType.Dynamic,true);b.rb.setLinearDamping(.05);b.rb.setAngularDamping(.25);if(effondre[b.eq]&&b.p.part==='donjon'){b.col.setFriction(.3);ix+=rn(1.6);iz+=rn(1.6)}
  b.col.setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS);b.col.setContactForceEventThreshold(260);
  if(ix||iy||iz)b.rb.setLinvel({x:ix,y:iy,z:iz},true);b.rb.setAngvel({x:rn(.9),y:rn(.6),z:rn(.9)},true);ev.pierre(b,qui);if(b.p.f==='o'){b.tombe=T;ev.couronne(b,qui)}
  for(const s of b.sur)examine(s,qui);if(b.p.m==='baril'&&qui>=-1&&!b.boum)prochainBoum.push([T+.12,b,qui])}
const rn=a=>(Math.random()*2-1)*a;
/* une pierre qui a perdu son appui : elle tient encore un instant si ses voisines la coincent, puis lâche */
function examine(b,qui){if(!b.fixe||b.mort||aTester.has(b))return;if(porteDe(b)>=assise(b))return;let v=0;for(const a of b.cote)if(a.fixe&&porteDe(a)>=TIENT)v++;
  const vite=effondre[b.eq]&&b.p.part==='donjon';
  aTester.set(b,[T+(vite?.05+Math.random()*.1:b.p.f==='c'||b.p.f==='o'?.1+Math.random()*.15:v>1?.5+Math.random()*2.2:v?.2+Math.random()*.9:.05+Math.random()*.14),qui])}

/* ---------- un choc : F casse au centre, rayon Ry ; dir = sens de la poussée ---------- */
function choc(x,y,z,F,Ry,vx,vy,qui,cible){Ry*=ampleur;let n=0;const force=F/resist,l=Math.hypot(vx,vy)||1;
  for(const b of B){if(b.mort)continue;const c=b.fixe?b.c:[b.x,b.y,b.z],d=Math.max(0,Math.hypot(c[0]-x,c[1]-y,c[2]-z)-.55);if(d>Ry)continue;const k=1-d/Ry;
    if(b.fixe){if(b.p.f==='o')continue;b.pv-=force*k*(b===cible?1.25:1);if(tenace(b))b.pv=Math.max(b.pv,.35*b.p.k);if(b.pv<=0){n++;const e=(2.2+5*k)*Math.min(1.5,F);lache(b,vx/l*e*.75+rn(1.4),Math.max(.4,vy/l*e*.35)+Math.random()*2.6*k,rn(2.6)*k,qui)}else b.fente=1-b.pv/b.p.k}
    else{const m=b.rb.mass();b.rb.applyImpulse({x:vx/l*m*3.2*k*F,y:m*1.8*k*F,z:rn(1.4)*m*k},true)}}
  return n}
function explose(x,y,z,F,Ry,qui){Ry*=ampleur;let n=0;const force=F/resist;ev.explose(x,y,z,Ry,qui);
  for(const b of B){if(b.mort)continue;const c=b.fixe?b.c:[b.x,b.y,b.z],dx=c[0]-x,dy=c[1]-y,dz=c[2]-z,D=Math.hypot(dx,dy,dz)||1,d=Math.max(0,D-.55);if(d>Ry)continue;const k=1-d/Ry;
    if(b.fixe){if(b.p.f==='o'){if(k>.45)ding(b,qui,2);continue}b.pv-=force*k;if(tenace(b))b.pv=Math.max(b.pv,.35*b.p.k);if(b.pv<=0){n++;const e=4+8*k;lache(b,dx/D*e,Math.abs(dy/D)*e*.6+3.5*k,dz/D*e*.7,qui)}else b.fente=1-b.pv/b.p.k}
    else{const m=b.rb.mass(),e=(5+7*k)*m*.7;b.rb.applyImpulse({x:dx/D*e,y:Math.abs(dy/D)*e+3*m*k,z:dz/D*e},true)}}
  return n}
/* la couronne est rivée à son socle : un boulet en plein dedans la fait tinter et trembler, c'est tout. Il faut abattre le donjon */
function ding(b,qui){if(!b.fixe||T-(b.branle??-9)<.4)return;b.branle=T;ev.ding(b,qui)}
/* le donjon s'effondre par la base ; le reste suit, rang après rang */
function abat(eq,qui=-1){if(effondre[eq])return;effondre[eq]=T||.001;ev.abat(eq,qui);const D=chateaux[eq].filter(b=>b.p.part==='donjon'&&b.fixe&&b.p.m==='pierre'&&b.p.rang>=0),bas=Math.min(...D.map(b=>b.p.rang)),c=-CH.EQUIPES[eq].sens*CH.XC;
  /* la base éclate : une pierre sur deux part en poussière, les autres giclent, et tout ce qui est au-dessus descend */
  for(const b of D){const r=b.p.rang-bas;if(r>2)continue;const dx=Math.sign(b.c[0]-c||1),dz=Math.sign(b.c[2]||1);
    lache(b,dx*(3+Math.random()*4),1+Math.random()*2,dz*(2+Math.random()*4),qui);if(b.p.f!=='o'&&(b.n*7+r*3)%5<(r?3:4)){ev.broie(b);meurt(b)}}}
/* tant que la couronne n'est pas descendue, le donjon continue de se disloquer */
function disloque(eq){const o=couronnes[eq];if(!o||o.mort||T-effondre[eq]<.35||T-effondre[eq]>7||o.y<o.p.y-5||T-(o.pousse||0)<.25)return;o.pousse=T;const s=CH.EQUIPES[eq].sens;
  for(const b of chateaux[eq]){if(b.mort||b.p.part!=='donjon')continue;if(b.fixe){if(b!==o)lache(b,rn(2),0,rn(2),-2);continue}const m=b.rb.mass(),k=Math.max(.2,b.y/13),f=b===o?1.5:1;b.rb.applyImpulse({x:m*(s*3.4*k*f+rn(2.6)),y:0,z:m*(rn(3)+1.2*k)},true)}}

/* ---------- les tirs ---------- */
/* p de 0 à 1, a en radians ; part de la catapulte vers le camp d'en face, à travers la profondeur jusqu'à l'axe du château visé */
function tire(o){const{eq,x,y,z,p,a,type='boulet',qui=-1,feu=false}=o,M=CH.MUNITIONS[type],s=CH.EQUIPES[eq].sens,[vx,vy]=CH.vitesse(p,a),out=[];
  /* durée du vol jusqu'au château d'en face, pour viser son axe */
  const dx=Math.abs(CH.XC*s-x)-3,t=Math.max(.6,dx/Math.max(4,vx)),zc=(o.zc??(Math.random()*2.6-1.3)),vz=(zc-z)/t;
  for(let i=0;i<M.n;i++){const e=M.n>1?.055:0,k=1+rn(e),vv=[s*vx*k+rn(e*18),vy*k+rn(e*18),vz+rn(e*26)];
    const rb=W.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,y,z).setLinvel(vv[0],vv[1],vv[2]).setCcdEnabled(true).setAngvel({x:rn(3),y:rn(3),z:-s*(type==='meule'?9:4)}));
    let d=type==='meule'?R.ColliderDesc.cylinder(.36,M.r).setRotation({x:Math.SQRT1_2,y:0,z:0,w:Math.SQRT1_2}):type==='baril'?R.ColliderDesc.cylinder(.6,M.r*.8):R.ColliderDesc.ball(M.r);
    d=d.setMass(M.m).setFriction(.6).setRestitution(M.reb).setActiveEvents(R.ActiveEvents.COLLISION_EVENTS);const col=W.createCollider(d,rb),q={n:nTir++,eq,qui,type,M,rb,col,feu,x,y,z,q:{x:0,y:0,z:0,w:1},vx:vv[0],vy:vv[1],vz:vv[2],t0:T,vie:M.n>1?2:type==='meule'?7:4,casse:0,touche:false,fini:false,der:0};
    deH.set(col.handle,q);tirs.push(q);out.push(q)}
  return out}
function heurt(q,b){const v=Math.hypot(q.vx,q.vy,q.vz),k=clamp((v-4)/20,0,1.35),x=q.x,y=q.y,z=q.z;if(q.fini)return;
  if(b&&b.p){/* une pierre */
    if(b.p.f==='o'&&b.fixe&&v>5){ding(b,q.qui);q.rb.setLinvel({x:-q.vx*.3,y:Math.abs(q.vy)*.3+3,z:rn(3)},true);q.vie--;return}
    if(T-q.der<.05||q.vie<=0||k<=.05)return;q.der=T;q.vie--;const premier=!q.touche;q.touche=true;
    if(q.type==='baril'){q.fini=true;q.casse+=explose(x,y,z,q.M.F,q.M.R,q.qui);ev.impact(q,b,x,y,z,k,premier);return}
    const n=choc(x+q.vx/v*q.M.r,y+q.vy/v*q.M.r,z,q.M.F*(.35+.75*k)*(q.feu?1.12:1),q.M.R,q.vx,q.vy,q.qui,b);q.casse+=n;ev.impact(q,b,x,y,z,k,premier,n);
    if(q.type==='ruche'){q.fini=true;return}
    /* s'il a percé, il garde une partie de son élan */
    if(n&&q.type!=='meule')q.rb.setLinvel({x:q.vx*.42,y:q.vy*.42,z:q.vz*.42},true);
    else if(q.type==='meule')q.rb.setLinvel({x:q.vx*(n?.62:-.35),y:Math.abs(q.vy)*.4+4.5,z:q.vz*.5+rn(2)},true)}
  else{/* le sol */if(q.type==='baril'&&k>.05){q.fini=true;explose(x,y,z,q.M.F,q.M.R,q.qui);ev.impact(q,null,x,y,z,k,!q.touche)}
    else if(q.type==='ruche'){q.fini=true;ev.impact(q,null,x,y,z,k,!q.touche)}else if(!q.sol||T-q.sol>.4){ev.impact(q,null,x,y,z,k,!q.touche);if(q.type==='meule'&&q.vie>0){q.vie--;q.rb.setLinvel({x:q.vx*.8,y:Math.abs(q.vy)*.55+1.5,z:q.vz*.6},true)}}q.sol=T}}
function retireTir(q){q.mort=true;deH.delete(q.col.handle);W.removeRigidBody(q.rb)}

/* solidité affichée, de 1 à 0 : le pire des trois entre le château entier, son donjon, et le rang le plus entamé du donjon */
const rangMin=eq=>{let m=1;for(const[n,k]of rangs[eq].values())m=Math.min(m,k/n);return m};
const sante=eq=>effondre[eq]?0:clamp(Math.min((debout[eq]/tot[eq]-SEUIL)/(1-SEUIL),(deboutD[eq]/totD[eq]-SEUILD)/(1-SEUILD),(rangMin(eq)-SEUILR)/(1-SEUILR)),0,1);

/* ---------- un pas ---------- */
function pas(dt){T+=dt;W.timestep=dt;
  if(vent)for(const q of tirs){const m=q.rb.mass();if(!q.touche&&!q.sol)q.rb.applyImpulse({x:vent*m*dt,y:0,z:0},true)}
  for(const q of tirs){const v=q.rb.linvel();q.vx=v.x;q.vy=v.y;q.vz=v.z}
  W.step(file);
  const H1=[];file.drainCollisionEvents((a,b,deb)=>{if(deb)H1.push([a,b])});
  for(const[a,b]of H1){const A=deH.get(a),C=deH.get(b);if(A&&A.M&&!(C&&C.M))heurt(A,C);else if(C&&C.M&&!(A&&A.M))heurt(C,A)}
  const F1=[];file.drainContactForceEvents(e=>F1.push([e.collider1(),e.collider2(),e.maxForceMagnitude()]));
  /* une pierre qui tombe entame celles qu'elle percute */
  for(const[a,b,f]of F1){const A=deH.get(a),C=deH.get(b);if(!A||!C||!A.p||!C.p)continue;const X=A.fixe?A:C.fixe?C:null,D=X===A?C:A;if(X&&X.p.f!=='o'&&!D.fixe&&T-D.tL>.12){X.pv-=Math.min(.35,f/5200)/Math.sqrt(resist);if(X.pv<=0&&!tenace(X))lache(X,rn(1),0,rn(1),D.qui)}
    if(f>700)ev.eboulis(D.x,D.y,D.z,f)}
  for(const[b,[t,qui]]of aTester)if(T>=t){aTester.delete(b);if(b.fixe&&porteDe(b)<assise(b))lache(b,rn(.25),0,rn(.25),qui)}
  for(let i=prochainBoum.length-1;i>=0;i--)if(T>=prochainBoum[i][0]){const[,b,qui]=prochainBoum[i];prochainBoum.splice(i,1);if(!b.mort){b.boum=true;const{x,y,z}=b;meurt(b);explose(x,y,z,2.4,4.2,qui)}}
  for(const eq of[0,1])if(effondre[eq])disloque(eq);else if(sante(eq)<=0)abat(eq,-2);
  /* positions, pierres à l'eau */
  for(const b of B){if(b.fixe||b.mort||b.rb.isSleeping())continue;const t=b.rb.translation(),r=b.rb.rotation();b.x=t.x;b.y=t.y;b.z=t.z;b.q=r;if(b.p.f==='q'){/* le repère d'un quartier est l'axe de sa tour : on suit son centre de masse */const c=b.rb.worldCom();b.x=c.x;b.y=c.y;b.z=c.z;b.ax=t.x;b.ay=t.y;b.az=t.z}
    if(b.y<CH.RIVIERE-.5){ev.plouf(b.x,CH.RIVIERE,b.z,b.vol);if(b.p.f==='o')b.noyee=true;meurt(b)}else if(b.z>36||b.y<-30)meurt(b)}
  for(let i=tirs.length-1;i>=0;i--){const q=tirs[i],t=q.rb.translation();q.x=t.x;q.y=t.y;q.z=t.z;q.q=q.rb.rotation();const v=q.rb.linvel(),l=Math.hypot(v.x,v.y,v.z);
    if(q.y<CH.RIVIERE-.4){if(!q.fini){ev.plouf(q.x,CH.RIVIERE,q.z,2);ev.fin(q,'eau')}q.fini=true}
    else if(Math.abs(q.x)>70||q.y<-30||T-q.t0>14||(l<.6&&T-q.t0>2&&(q.lent=(q.lent||0)+dt)>1.2)){if(!q.fini)ev.fin(q,'sol');q.fini=true}
    if(q.fini){tirs.splice(i,1);retireTir(q)}}}
function meurt(b){if(b.mort)return;b.mort=true;b.fixe=false;deH.delete(b.col.handle);W.removeRigidBody(b.rb)}

/* un corps posé sur un quartier est donné par l'axe de la tour ; pour l'affichage on rend position d'axe et rotation */
const pose3=b=>b.p.f==='q'&&!b.fixe?[b.ax??b.x,b.ay??b.y,b.az??b.z]:[b.x,b.y,b.z];

/* ---------- viser : la force à donner pour un angle fixé, en tenant compte du vent (robots) ---------- */
function solution(x,y,cx,cy,s,a){const dx=Math.abs(cx-x),f=v=>{const vx=v*Math.cos(a),vy=v*Math.sin(a),w=vent*s;let t;if(Math.abs(w)<.01)t=dx/vx;else{const D=vx*vx+2*w*dx;if(D<0)return-99;t=(-vx+Math.sqrt(D))/w}return y+vy*t-.5*CH.G*t*t-cy};
  let lo=CH.VMIN,hi=CH.VMAX;if(f(hi)<0)return null;for(let i=0;i<26;i++){const m=(lo+hi)/2;if(f(m)<0)lo=m;else hi=m}return((lo+hi)/2-CH.VMIN)/(CH.VMAX-CH.VMIN)}

return{ev,charge,monte,tire,pas,solution,choc,explose,ding,lache,pose3,semelle,couvre,porteDe,
  get B(){return B},get tirs(){return tirs},get T(){return T},get chateaux(){return chateaux},get couronnes(){return couronnes},get monde(){return W},
  abat,sante,get effondre(){return effondre},get vent(){return vent},set vent(v){vent=v},get ampleur(){return ampleur},set ampleur(v){ampleur=v},get resist(){return resist},set resist(v){resist=v},
  actifs:()=>{let n=0;for(const b of B)if(!b.fixe&&!b.mort&&!b.rb.isSleeping())n++;return n}}})();
if(typeof module!=='undefined')module.exports=PHYS;
