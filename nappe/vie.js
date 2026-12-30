/* La nappe vivante : tout ce qui vit sur la rivière. VIE.installe(terrain) sème la berge et peuple l'eau ; VIE.pas(dt) fait vivre ; VIE.dessine() remplit les listes de RENDU.
   Les moments (VIE.moment('averse') …) : ronde, saut, averse, floraison, bateau, papillons, lanternes. Le metteur en scène en choisit un toutes les 35 à 80 secondes. */
'use strict';
const VIE=(()=>{
const R=RENDU,L=R.L,PI2=Math.PI*2,al=(a,b)=>a+(b-a)*Math.random(),pris=T=>T[Math.random()*T.length|0],borne=(v,a,b)=>v<a?a:v>b?b:v,lisse=(a,b,v)=>{v=borne((v-a)/(b-a),0,1);return v*v*(3-2*v)},ecart=(a,b)=>{let d=(b-a)%PI2;if(d>Math.PI)d-=PI2;if(d<-Math.PI)d+=PI2;return d};
let g=null,T=0,reg={poissons:1,messages:true,surprises:true,assiettes:'lumiere',verres:true},pluie=0,pluieB=0,prochain=26,dernier='';
let koi=[],vairons=[],feuilles=[],fleurs=[],petales=[],bateaux=[],lanternes=[],papillons=[],libellules=[],miettes=[],gouttes=[],lucioles=[],mots=[],ronds=[];
const NOIR=[0,0,0];
/* un point d'eau au hasard, à au moins m cm de tout, et assez calme si on le demande */
function eau(m=4,calme=99,essais=300){for(let k=0;k<essais;k++){const x=al(-TABLE.F.long/2,TABLE.F.long/2),y=al(-TABLE.F.large/2,TABLE.F.large/2);if(TABLE.bord(x,y)>-m||g.d(x,y)<m)continue;const v=g.v(x,y);if(Math.hypot(v[0],v[1])<=calme)return[x,y]}return m>1.5?eau(m*.6,99,essais):[0,0]}
const surTable=(x,y,m=0)=>TABLE.bord(x,y)<-m;
const loin=(x,y)=>{let d=99;for(const o of g.objets)d=Math.min(d,Math.hypot(o.x-x,o.y-y)-o.r);return d};

/* ---------- la berge : semée une fois pour toutes, toujours de la même façon pour une même table ---------- */
function seme(){let s=1;const r=()=>TABLE.hasard(++s,77),rr=(a,b)=>a+(b-a)*r(),S=[],P=[],bas=new R.Liste(6000),haut=new R.Liste(20000),A=TABLE.F.long,B=TABLE.F.large,N=A*B;
  const libre=(x,y,d,t)=>P.every(p=>p.t!==t||Math.hypot(p.x-x,p.y-y)>d);
  for(let k=0;k<N*.5&&P.length<520;k++){const x=rr(-A/2,A/2),y=rr(-B/2,B/2),b=TABLE.bord(x,y),d=g.dr(x,y),l=loin(x,y);if(b>0)continue;
    if(d>-1.4&&d<.9&&l>1.6&&libre(x,y,4.6,'g')){P.push({t:'g',n:'galets'+(r()*6|0),x,y,r:rr(0,PI2),e:rr(.42,.82)*Math.min(1,l/4+.35)})}
    else if(d<-.5&&d>-6&&l>3&&libre(x,y,6.4,'t')&&TABLE.bruit(x*.07+9,y*.07)>.36){P.push({t:'t',n:'touffe'+(r()*4|0),x,y,r:rr(0,PI2),e:Math.min(rr(.42,.74),l/7)})}
    else if(d<-1.2&&l>5&&libre(x,y,15,'f')){P.push({t:'f',n:'fougere'+(r()*3|0),x,y,r:rr(0,PI2),e:Math.min(rr(.42,.66),l/12)})}
    else if(d>2&&d<9&&libre(x,y,9,'r')&&r()<.4){P.push({t:'r',n:r()<.5?'pierre'+(r()*6|0):'galets'+(r()*6|0),x,y,r:rr(0,PI2),e:rr(.2,.5)})}}
  for(const p of P)if(p.t==='r'){R.quad(bas,p.n,p.x+.5,p.y+.5,{r:p.r,e:p.e*1.04,c:NOIR,a:.42,flou:2});R.quad(bas,p.n,p.x,p.y,{r:p.r,e:p.e,c:[.80,.84,.78]})}
  const om=(p,h)=>R.quad(haut,p.n,p.x+h,p.y+h,{r:p.r,e:p.e,c:NOIR,a:.40,flou:1.6});
  for(const o of g.objets)if(o.t==='v'){const p={n:'pierre'+((o.n||r()*6|0)*5%6),x:o.x,y:o.y,r:rr(0,PI2),e:(o.r+2.5)/6.6};om(p,.55);R.quad(haut,p.n,p.x,p.y,p)}
  for(const t of['g','t','f'])for(const p of P)if(p.t===t){om(p,t==='g'?.35:t==='t'?.6:.8);R.quad(haut,p.n,p.x,p.y,p)}
  R.decor(bas,haut);semis=P}
let semis=[];

/* ---------- les habitants ---------- */
function peuple(){let s=5;const r=()=>TABLE.hasard(++s,31),rr=(a,b)=>a+(b-a)*r(),A=TABLE.F.long,B=TABLE.F.large;feuilles=[];fleurs=[];
  const veut=Math.round(A*B/1500)+2;for(let k=0;k<5200&&feuilles.length<veut;k++){const x=rr(-A/2,A/2),y=rr(-B/2,B/2),d=g.d(x,y);if(d<2.6||!surTable(x,y,4))continue;const v=g.v(x,y),sp=Math.hypot(...v);if(sp>4.6)continue;const e=borne(Math.min(d-.4,rr(2.9,6.3)),2.4,6.3);if(d<e*.82+.4||feuilles.some(f=>Math.hypot(f.x0-x,f.y0-y)<(f.t+e)*.95))continue;
    if(feuilles.length&&r()<.55&&!feuilles.some(f=>Math.hypot(f.x0-x,f.y0-y)<(f.t+e)*1.5))continue;feuilles.push({n:'feuille'+(r()*4|0),x0:x,y0:y,x,y,vx:0,vy:0,t:e,r0:rr(0,PI2),ph:rr(0,9)})}
  for(let k=0;k<4000&&fleurs.length<Math.max(3,Math.round(veut*.55));k++){const f=feuilles[r()*feuilles.length|0];if(!f)break;const a=rr(0,PI2),e=rr(.50,.80),x=f.x0+Math.cos(a)*(f.t+e*2.6),y=f.y0+Math.sin(a)*(f.t+e*2.6);if(g.d(x,y)<e*3.6||!surTable(x,y,4)||fleurs.some(q=>Math.hypot(q.x0-x,q.y0-y)<7)||feuilles.some(q=>Math.hypot(q.x0-x,q.y0-y)<q.t*.72))continue;
    fleurs.push({n:r()<.62?'fleurR':'fleurB',x0:x,y0:y,x,y,vx:0,vy:0,e,r0:rr(0,PI2),ph:rr(0,9),o:rr(0,.25),vers:1,t:-rr(2,30)})}
  const nk=[0,Math.round(A/24),Math.round(A/15)][reg.poissons]??6,nv=[0,Math.round(A/9),Math.round(A/5)][reg.poissons]??16,V=[0,4,1,2,6,3,5,0,6,1,4,2];
  koi=[];for(let k=0;k<nk;k++)koi.push(nouveauKoi('koi'+V[k%V.length]));vairons=[];const c=[eau(5),eau(5)];for(let k=0;k<nv;k++){const q=c[k%2];vairons.push({n:k%2?'petit1':'petit0',x:q[0]+al(-3,3),y:q[1]+al(-3,3),a:al(0,PI2),v:al(5,9),ph:al(0,9),e:al(.55,.82),b:k%2})}
  papillons=[];libellules=[];bateaux=[];lanternes=[];petales=[];miettes=[];gouttes=[];mots=[];ronds=[];bancs=[eau(6),eau(6)];
  for(let k=0;k<2;k++)papillons.push({n:'aile'+k,x:al(-A/2,A/2),y:-B/2-20,z:9,a:0,ph:al(0,9),but:null,pose:0,abs:al(4,20)});libellules.push({x:A/2+20,y:al(-20,20),a:Math.PI,z:8,but:null,att:0,abs:al(10,30)});
  lucioles=[...Array(18)].map(()=>({x:al(-A/2,A/2),y:al(-B/2,B/2),a:al(0,PI2),ph:al(0,9),v:al(2,5)}))}
function nouveauKoi(n){const[x,y]=eau(6),a=al(0,PI2),L_=al(13.5,20);const k={n,L:L_,x,y,a,v:5,vc:al(5,8.5),ph:al(0,9),but:eau(4.5),tb:0,trace:[],saut:null,faim:0};for(let i=0;i<60;i++)k.trace.push([x-Math.cos(a)*i*.6,y-Math.sin(a)*i*.6]);return k}
let bancs=[[0,0],[0,0]];
function rond(x,y,f=1){R.onde(x,y,1.5,.55*f);ronds.push({x,y,t:0,f})}
function pousse(x,y,f){for(const L_ of[feuilles,fleurs])for(const q of L_){const d=Math.hypot(q.x-x,q.y-y);if(d<22){const k=f*(1-d/22)/(d+2);q.vx+=(q.x-x)*k;q.vy+=(q.y-y)*k}}}
function eclabousse(x,y,n,f=1){for(let k=0;k<n;k++){const a=al(0,PI2),v=al(5,26)*f;gouttes.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,z:.5,vz:al(18,46)*f,e:al(.35,1)})}}

/* nager : on vise un but, on contourne les pierres, les assiettes et les autres */
function nage(k,dt){k.tb-=dt;let bx=k.but[0],by=k.but[1],vm=k.vc;
  if(k.saut){const s=k.saut;s.t+=dt;const u=s.t/s.d;if(!s.parti){k.a+=ecart(k.a,s.a)*Math.min(1,dt*5);k.v+=(22-k.v)*Math.min(1,dt*3);avance(k,dt);if(s.t>.5){s.parti=1;s.t=0;s.x=k.x;s.y=k.y;k.a=s.a;rond(k.x,k.y,1.5);eclabousse(k.x,k.y,16,.8);pousse(k.x,k.y,30);VIE.son('plouf',.5)}return}
    if(u>=1){k.z=0;k.saut=null;k.but=eau(4.5);k.tb=8;k.v=16;rond(k.x,k.y,2.4);eclabousse(k.x,k.y,34,1.1);pousse(k.x,k.y,70);VIE.son('plouf',1);return}
    k.x=s.x+Math.cos(s.a)*s.l*u;k.y=s.y+Math.sin(s.a)*s.l*u;k.z=s.h*4*u*(1-u);suit(k);k.ph+=dt*13;return}
  /* miettes : les poissons accourent */
  let m=null,dm=70;for(const q of miettes)if(!q.z){const d=Math.hypot(q.x-k.x,q.y-k.y);if(d<dm){dm=d;m=q}}
  if(m){bx=m.x;by=m.y;vm=dm>8?21:11;if(dm<1.6){m.fini=1;rond(m.x,m.y,.55);VIE.son('gloup',.5);k.v*=.4}}
  else if(k.ronde){const c=k.ronde;c.t-=dt;const a=Math.atan2(k.y-c.y,k.x-c.x)+.65;bx=c.x+Math.cos(a)*c.r;by=c.y+Math.sin(a)*c.r;vm=11;if(c.t<0)k.ronde=null}
  else if(k.tb<0||Math.hypot(bx-k.x,by-k.y)<5){k.but=eau(4.5);k.tb=al(7,16);k.vc=Math.random()<.22?al(2.2,3.5):al(5,9.5)}
  let vx=bx-k.x,vy=by-k.y,l=Math.hypot(vx,vy)||1;vx/=l;vy/=l;
  const av=4+k.v*.35,px=k.x+Math.cos(k.a)*av,py=k.y+Math.sin(k.a)*av,d=Math.min(g.d(px,py),g.d(k.x,k.y)+1),hors=TABLE.bord(px,py);
  if(d<4){const[qx,qy]=g.pente(px,py),f=(4-d)*.62;vx+=qx*f;vy+=qy*f}if(hors>-4){const[ix,iy]=TABLE.dedans(px,py);vx+=ix*(hors+4)*.7;vy+=iy*(hors+4)*.7}
  for(const o of koi)if(o!==k&&!o.saut){const e=Math.hypot(o.x-k.x,o.y-k.y);if(e<9){const f=(9-e)*.13;vx+=(k.x-o.x)/(e+.1)*f;vy+=(k.y-o.y)/(e+.1)*f}}
  const veut=Math.atan2(vy,vx),e=ecart(k.a,veut);k.a+=borne(e*1.4,-1,1)*dt*Math.min(2.6,.28+k.v*.155);k.v+=(vm*(1-.12*Math.min(1,Math.abs(e)))-k.v)*Math.min(1,dt*1.6);avance(k,dt)}
function avance(k,dt){const f=g.v(k.x,k.y);k.x+=(Math.cos(k.a)*k.v+f[0]*.22)*dt;k.y+=(Math.sin(k.a)*k.v+f[1]*.22)*dt;const d=g.d(k.x,k.y);if(d<1.6){const[qx,qy]=g.pente(k.x,k.y),q=(1.6-d)*Math.min(1,dt*7);k.x+=qx*q;k.y+=qy*q}
  const b=TABLE.bord(k.x,k.y);if(b>-2){const[ix,iy]=TABLE.dedans(k.x,k.y);k.x+=ix*(b+2)*.2;k.y+=iy*(b+2)*.2}k.ph+=dt*(2.6+k.v*.62);suit(k)}
function suit(k){const t=k.trace,p=t[0],d=Math.hypot(k.x-p[0],k.y-p[1]);if(d>8){t.length=0;for(let i=0;i<60;i++)t.push([k.x-Math.cos(k.a)*i*.6,k.y-Math.sin(k.a)*i*.6]);return}if(d>.6){t.unshift([k.x,k.y]);if(t.length>64)t.pop()}}
/* le corps suit le chemin de la tête, et ondule de plus en plus vers la queue */
function corps(k){const e=k.L/22,lg=25*e,n=13,t=k.trace,P=[];let i=0,ax=k.x,ay=k.y,s=0;const vig=(.5+Math.min(1.1,k.v*.055))*(k.z?1.5:1);
  for(let j=0;j<=n;j++){const but=j/n*lg;let bx=t[i][0],by=t[i][1],d=Math.hypot(bx-ax,by-ay);while(s+d<but&&i<t.length-1){s+=d;ax=bx;ay=by;i++;bx=t[i][0];by=t[i][1];d=Math.hypot(bx-ax,by-ay)}
    const u=d>1e-4?(but-s)/d:0,x=ax+(bx-ax)*u,y=ay+(by-ay)*u,q=j/n;P.push([x,y,6.25*e,(.012+.085*q*q)*lg*vig*Math.sin(k.ph-q*4.6)])}
  return P.map((p,j)=>{const a=P[Math.max(0,j-1)],b=P[Math.min(n,j+1)],x=a[0]-b[0],y=a[1]-b[1],m=Math.hypot(x,y)||1;return[p[0]-y/m*p[3],p[1]+x/m*p[3],p[2]]})}
/* ce qui flotte : porté par le courant, repoussé par les bords */
function flotte(o,dt,k,rayon){const f=g.v(o.x,o.y),d=g.d(o.x,o.y),b=TABLE.bord(o.x,o.y);let vx=f[0]*k,vy=f[1]*k;if(b>-6&&Math.hypot(...f)<2){vx+=(g.sortie[0]-o.x)*.05;vy+=(g.sortie[1]-o.y)*.05}
  if(d<rayon&&b<-3){const[qx,qy]=g.pente(o.x,o.y),q=(rayon-d)*2.4;vx+=qx*q;vy+=qy*q}o.vx+=(vx-o.vx)*Math.min(1,dt*2.2);o.vy+=(vy-o.vy)*Math.min(1,dt*2.2);o.x+=o.vx*dt;o.y+=o.vy*dt}

/* ---------- le temps qui passe ---------- */
function pas(dt){if(!g)return;T+=dt;pluie+=(pluieB-pluie)*Math.min(1,dt*.8);
  for(const k of koi)nage(k,dt);
  /* les vairons vont en bande */
  for(let b=0;b<2;b++){const V=vairons.filter(v=>v.b===b);if(!V.length)continue;let cx=0,cy=0,sx=0,sy=0;for(const v of V){cx+=v.x;cy+=v.y;sx+=Math.cos(v.a);sy+=Math.sin(v.a)}cx/=V.length;cy/=V.length;const B=bancs[b];if(Math.hypot(B[0]-cx,B[1]-cy)<7||Math.random()<dt*.05)bancs[b]=eau(5);
    for(const v of V){let vx=(B[0]-v.x)*.05+(cx-v.x)*.10+sx/V.length,vy=(B[1]-v.y)*.05+(cy-v.y)*.10+sy/V.length;for(const o of V)if(o!==v){const d=Math.hypot(o.x-v.x,o.y-v.y);if(d<3.2){vx+=(v.x-o.x)*(3.2-d)*.35;vy+=(v.y-o.y)*(3.2-d)*.35}}
      let peur=0;for(const k of koi){const d=Math.hypot(k.x-v.x,k.y-v.y);if(d<11){vx+=(v.x-k.x)*(11-d)*.05;vy+=(v.y-k.y)*(11-d)*.05;peur=1}}
      const px=v.x+Math.cos(v.a)*4,py=v.y+Math.sin(v.a)*4,d=g.d(px,py);if(d<3){const[qx,qy]=g.pente(px,py);vx+=qx*(3-d)*1.3;vy+=qy*(3-d)*1.3}const h=TABLE.bord(px,py);if(h>-3){const[ix,iy]=TABLE.dedans(px,py);vx+=ix*(h+3);vy+=iy*(h+3)}
      v.a+=borne(ecart(v.a,Math.atan2(vy,vx)),-1,1)*dt*4.5;v.v+=((peur?17:7.5)-v.v)*Math.min(1,dt*3);v.x+=Math.cos(v.a)*v.v*dt;v.y+=Math.sin(v.a)*v.v*dt;const e=g.d(v.x,v.y);if(e<.8){const[qx,qy]=g.pente(v.x,v.y);v.x+=qx*(.8-e)*.5;v.y+=qy*(.8-e)*.5}v.ph+=dt*(6+v.v)}}
  for(const f of[...feuilles,...fleurs]){f.vx+=((f.x0-f.x)*1.6-f.vx*1.1)*dt;f.vy+=((f.y0-f.y)*1.6-f.vy*1.1)*dt;f.x+=f.vx*dt;f.y+=f.vy*dt}
  for(const f of fleurs){f.t+=dt;if(f.t>0){f.o=borne(f.o+f.vers*dt/9,0,1);if(f.vers>0&&f.o>=1&&f.t>70){f.vers=-1;f.t=0}else if(f.vers<0&&f.o<=.05&&f.t>30){f.vers=1;f.t=-al(3,25)}}}
  /* pétales : ils tombent, puis dessinent le courant */
  if(petales.length<34&&Math.random()<dt*(reg.petales===false?0:.75)){const s=Math.random()<.6,p=s?[g.source[0]+al(-6,6),g.source[1]+al(-5,5)]:eau(2);petales.push({n:Math.random()<.86?'petale'+(Math.random()*3|0):'erable'+(Math.random()*2|0),x:p[0],y:p[1],vx:0,vy:0,z:al(9,16),r:al(0,PI2),vr:al(-.6,.6),e:al(.42,.72),a:0,t:0})}
  for(const p of petales){p.t+=dt;p.a=Math.min(1,p.t*1.5);if(p.z>0){p.z-=dt*4.2;p.x+=Math.sin(p.t*2.1+p.r)*dt*2.4;p.r+=dt*1.1*Math.sin(p.t*1.7);if(p.z<=0){p.z=0;R.onde(p.x,p.y,.8,.10);if(g.d(p.x,p.y)<0)p.posee=1}}else if(p.posee){if(p.t>28)p.fini=1}else{flotte(p,dt,.95,1);p.r+=(p.vr*.5+Math.sin(T+p.t)*.1)*dt*Math.hypot(p.vx,p.vy)*.3;if(p.t>75||!surTable(p.x,p.y,-1))p.fini=1}}
  petales=petales.filter(p=>!p.fini);
  for(const b of bateaux){b.t+=dt;if(b.arret>0){b.arret-=dt;b.vx*=1-dt*2;b.vy*=1-dt*2;b.x+=b.vx*dt;b.y+=b.vy*dt}else{flotte(b,dt,.8,4.2);const v=Math.hypot(b.vx,b.vy);if(v<2.2){const l=Math.hypot(g.sortie[0]-b.x,g.sortie[1]-b.y)||1;b.vx+=(g.sortie[0]-b.x)/l*dt*4;b.vy+=(g.sortie[1]-b.y)/l*dt*4}
      if(b.cible&&!b.dit){const c=b.cible,d=Math.hypot(c.x-b.x,c.y-b.y);if(d>b.dp&&b.dp<62){b.dit=1;b.arret=16;const L_=reg.nuit&&Math.random()<.3?TEXTES.nuit:TEXTES.bateau;parle(b,c,pris(L_))}b.dp=Math.min(b.dp,d)}}
    if(Math.hypot(b.vx,b.vy)>1)b.a+=ecart(b.a,Math.atan2(b.vy,b.vx))*Math.min(1,dt*1.1);if((b.rd=(b.rd||0)-dt)<0){b.rd=.5;R.onde(b.x-Math.cos(b.a)*6,b.y-Math.sin(b.a)*6,1.4,.10)}if(b.t>120||!surTable(b.x,b.y,-9))b.fini=1}
  bateaux=bateaux.filter(b=>!b.fini);
  for(const l of lanternes){l.t+=dt;if(l.t<0)continue;flotte(l,dt,.62,3.6);l.r+=dt*.12*Math.sin(l.ph+T*.3);const v=Math.hypot(l.vx,l.vy);if(v<1.2){l.vx+=(g.sortie[0]-l.x)*dt*.05;l.vy+=(g.sortie[1]-l.y)*dt*.05}for(const o of lanternes)if(o!==l&&o.t>0){const d=Math.hypot(o.x-l.x,o.y-l.y);if(d<8.5){l.x+=(l.x-o.x)/(d+.1)*(8.5-d)*dt*1.4;l.y+=(l.y-o.y)/(d+.1)*(8.5-d)*dt*1.4}}if(l.t>150||!surTable(l.x,l.y,-6))l.fini=1}lanternes=lanternes.filter(l=>!l.fini);
  for(const p of papillons){p.ph+=dt;if(p.abs>0){p.abs-=dt;continue}if(p.pose>0){p.pose-=dt;if(p.pose<=0)p.but=null;continue}
    if(!p.but){const c=[...fleurs.filter(f=>f.o>.6).map(f=>[f.x,f.y]),...semis.filter(s=>s.t==='t').map(s=>[s.x,s.y])];p.but=Math.random()<.14||!c.length?[al(-1,1)*TABLE.F.long,-TABLE.F.large,1]:pris(c)}
    const dx=p.but[0]-p.x,dy=p.but[1]-p.y,d=Math.hypot(dx,dy);const a=Math.atan2(dy,dx)+Math.sin(p.ph*2.3)*.9;p.a+=ecart(p.a,a)*Math.min(1,dt*3);const v=Math.min(13,4+d*.6);p.x+=Math.cos(p.a)*v*dt;p.y+=Math.sin(p.a)*v*dt;p.z+=((d<9?0:7)-p.z)*dt*1.5;if(d<1.2){if(p.but[2]){p.abs=al(15,50);p.but=null}else{p.pose=al(5,14);p.z=.4}}}
  for(const l of libellules){if(l.abs>0){l.abs-=dt;continue}l.att-=dt;if(!l.but||l.att<0){const s=Math.random()<.16;l.but=s?[TABLE.F.long*pris([-1,1]),al(-30,30),1]:eau(3);l.att=al(1.6,4.5)}const dx=l.but[0]-l.x,dy=l.but[1]-l.y,d=Math.hypot(dx,dy);l.vx=(l.vx||0)+(dx*3.2-(l.vx||0)*3.4)*dt;l.vy=(l.vy||0)+(dy*3.2-(l.vy||0)*3.4)*dt;const v=Math.hypot(l.vx,l.vy);if(v>60){l.vx*=60/v;l.vy*=60/v}l.x+=l.vx*dt;l.y+=l.vy*dt;if(v>6)l.a+=ecart(l.a,Math.atan2(l.vy,l.vx))*Math.min(1,dt*8);if(l.but[2]&&d<6){l.abs=al(25,70);l.but=null}}
  for(const m of miettes){if(m.z>0){m.vz-=60*dt;m.z+=m.vz*dt;if(m.z<=0){m.z=0;rond(m.x,m.y,.3)}}else{flotte(m,dt,.5,.6);m.t+=dt;if(m.t>30)m.fini=1}}miettes=miettes.filter(m=>!m.fini);
  for(const q of gouttes){q.vz-=120*dt;q.z+=q.vz*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.z<=0){q.fini=1;if(Math.random()<.5&&g.d(q.x,q.y)>0)R.onde(q.x,q.y,.6,.10*q.e)}}gouttes=gouttes.filter(q=>!q.fini);
  if(pluie>.02){const n=pluie*TABLE.F.long*TABLE.F.large/22700*230*dt;for(let k=0;k<n+Math.random()-.5;k++){const x=al(-.5,.5)*TABLE.F.long,y=al(-.5,.5)*TABLE.F.large;if(TABLE.bord(x,y)>0)continue;if(g.d(x,y)>0)k%4||R.onde(x,y,.7,.2);ronds.push({x,y,t:0,f:g.d(x,y)>0?1:.35,p:1})}}
  for(const r of ronds)r.t+=dt/(r.p?.62:1.3);ronds=ronds.filter(r=>r.t<1);
  for(const l of lucioles){l.ph+=dt;l.a+=al(-3,3)*dt*2;if(!surTable(l.x,l.y,3)){const[ix,iy]=TABLE.dedans(l.x,l.y);l.a+=ecart(l.a,Math.atan2(iy,ix))*dt*3}l.x+=Math.cos(l.a)*l.v*dt;l.y+=Math.sin(l.a)*l.v*dt}
  for(const m of mots)m.t+=dt;mots=mots.filter(m=>m.t<m.d);
  if(reg.surprises&&(prochain-=dt)<0){prochain=al(35,80);const M=['saut','saut','ronde','floraison','averse','papillons'];if(!bateaux.length)M.push('bateau','bateau','bateau');if(reg.nuit)M.push('lanternes','lanternes','lanternes','lanternes');let m;do m=pris(M);while(m===dernier);moment(m)}}

/* le mot du petit bateau, tourné vers la personne à qui il s'adresse */
function parle(b,c,texte){const[ix,iy]=TABLE.dedans(c.x,c.y),k=[c.x+ix*(c.r+6.6)+iy*5,c.y+iy*(c.r+6.6)-ix*5];mots.push({x:k[0],y:k[1],r:Math.atan2(iy,ix)+Math.PI/2,texte,t:0,d:16,slot:RENDU.ecrit?RENDU.ecrit(texte):0});VIE.son('carillon',.6)}

function moment(m,o={}){dernier=m;
  if(m==='ronde'){let c=[0,0],d=0;for(let k=0;k<60;k++){const p=eau(5),e=Math.min(g.d(...p),20);if(e>d){d=e;c=p}}for(const k of koi)k.ronde={x:c[0],y:c[1],r:Math.max(5,d*.72),t:al(13,17)}}
  if(m==='saut'){const S=koi.filter(k=>!k.saut&&g.d(k.x,k.y)>2.5);let best=null;for(const k of S)for(let j=0;j<36;j++){const a=al(0,PI2),l=al(26,52),x=k.x+Math.cos(a)*l,y=k.y+Math.sin(a)*l;if(!surTable(x,y,7)||g.d(x,y)<3.2)continue;let sur=0;for(let u=.15;u<.9;u+=.08)if(g.dr(k.x+Math.cos(a)*l*u,k.y+Math.sin(a)*l*u)<0)sur+=1;const s=Math.min(sur,5)+Math.random()-Math.abs(ecart(k.a,a))*.8;if(!best||s>best.s)best={k,a,l,s}}
    if(best){best.k.ronde=null;best.k.saut={t:0,a:best.a,l:best.l,d:.62+best.l*.011,h:9+best.l*.12,parti:0}}}
  if(m==='averse'){pluieB=1;clearTimeout(moment.p);moment.p=setTimeout(()=>{pluieB=0},(o.duree||16)*1000);VIE.son('pluie',1)}
  if(m==='floraison')fleurs.forEach((f,i)=>{f.vers=1;f.o=Math.min(f.o,.1);f.t=-i*.7});
  if(m==='bateau'&&!bateaux.length){const s=g.source,[ix,iy]=TABLE.dedans(s[0],s[1]),C=g.objets.filter(q=>q.t==='a');bateaux.push({x:s[0]-ix*7,y:s[1]-iy*7,vx:ix*5,vy:iy*5,a:Math.atan2(iy,ix),t:0,arret:0,dp:1e9,cible:reg.messages&&C.length?(o.n?C.find(q=>q.n===o.n)||pris(C):pris(C)):null})}
  if(m==='papillons'){for(const p of papillons)p.abs=Math.min(p.abs,1);for(const l of libellules)l.abs=Math.min(l.abs,2)}
  if(m==='lanternes'){const n=o.n||Math.round(TABLE.F.long/24),s=g.source,[ix,iy]=TABLE.dedans(s[0],s[1]);for(let k=0;k<n;k++)lanternes.push({n:'lanterne'+pris([0,1,2,2]),x:s[0]-ix*3+al(-3,3),y:s[1]-iy*3+al(-3,3),vx:ix*4,vy:iy*4,r:al(0,PI2),ph:al(0,9),t:-k*al(3.2,5.2),e:al(.62,.8)})}}
/* jeter des miettes à un endroit de la table (depuis le téléphone ou d'un clic) */
function miette(x,y,n=5){for(let k=0;k<n&&miettes.length<60;k++){const a=al(0,PI2),d=al(0,3);miettes.push({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,vx:0,vy:0,z:al(6,11),vz:0,t:0,e:al(.5,.95),r:al(0,PI2)})}for(const m of miettes)if(g.d(m.x,m.y)<.6){const p=g.pente(m.x,m.y);m.x+=p[0]*(1-g.d(m.x,m.y));m.y+=p[1]*(1-g.d(m.x,m.y))}}

/* ---------- le dessin ---------- */
function dessine(j){ // j : la lumière du moment (sol, nuit)
  if(!g)return;const q=R.quad,D=.72*j.sol+.16;
  for(const v of vairons){const e=v.e,P=[];for(let i=0;i<=5;i++){const s=i/5*7*e,o=Math.sin(v.ph-i*.8)*.13*i*e;P.push([v.x-Math.cos(v.a)*s-Math.sin(v.a)*o,v.y-Math.sin(v.a)*s+Math.cos(v.a)*o,1.75*e])}v.P=P;R.ruban(L.sous,v.n,P,{c:NOIR,a:.34*D,flou:1.6,dx:.9,dy:1.1})}
  for(const k of koi)if(!(k.z>0)){k.P=corps(k);R.ruban(L.sous,k.n,k.P,{c:NOIR,a:.46*D,flou:2.2,dx:1.5,dy:1.9})}
  for(const v of vairons)R.ruban(L.sous,v.n,v.P,{a:.92});for(const k of koi)if(!(k.z>0))R.ruban(L.sous,k.n,k.P);
  const S=L.sur;
  for(const r of ronds){const u=r.t;if(r.p){if(r.f===1)q(S,'rondpluie',r.x,r.y,{e:.24+u*.95,a:(1-u)*.85,c:[.88,.97,1]});if(u<.35)q(S,'goutte',r.x,r.y,{e:.42+.9*u,a:1-u*2.8})}else q(S,'anneau',r.x,r.y,{e:(.35+r.f*.4)*(.25+u*1.5),a:(1-u)*(1-u)*.5*Math.min(1,r.f),c:[.9,.97,1]})}
  const fl=f=>[f.x+Math.sin(T*.45+f.ph)*.22,f.y+Math.cos(T*.37+f.ph*1.7)*.22,f.r0+Math.sin(T*.21+f.ph)*.07];
  for(const f of feuilles){const[x,y,r]=fl(f);q(S,f.n,x+.75,y+.85,{r,e:f.t/6.9,c:NOIR,a:.50*D,flou:2.2})}
  for(const f of feuilles){const[x,y,r]=fl(f),b=1+.035*Math.sin(T*.8+f.ph);q(S,f.n,x,y,{r,e:f.t/6.9,c:[b,b,b]})}
  for(const p of petales){const k=1+p.z*.045,e=p.e*k*(p.n[0]==='e'?.62:.62);q(S,p.n,p.x+.25+p.z*.5,p.y+.3+p.z*.5,{r:p.r,e,c:NOIR,a:p.a*.34*D/(1+p.z*.12),flou:1.2+p.z*.12});q(S,p.n,p.x,p.y,{r:p.r,e,a:p.a,ex:p.z>0?.55+.45*Math.abs(Math.cos(p.t*2.6)):1})}
  for(const f of fleurs){const[x,y,r]=fl(f),im=f.o*15,i=Math.floor(im),u=im-i,n=k=>f.n+String(Math.min(15,k)).padStart(2,'0'),e=f.e*(.86+.14*f.o);q(S,n(i),x+.9,y+1,{r,e,c:NOIR,a:.46*D,flou:2});q(S,n(i),x,y,{r,e});if(u>.02&&i<15)q(S,n(i+1),x,y,{r,e,a:u})}
  for(const m of miettes){q(S,'miette',m.x+.15+m.z*.5,m.y+.2+m.z*.5,{r:m.r,e:m.e,c:NOIR,a:.3*D,flou:.6});q(S,'miette',m.x,m.y,{r:m.r,e:m.e*(1+m.z*.05)})}
  for(const b of bateaux){const w=Math.sin(T*1.4)*.05;q(S,'bateau',b.x+1.1,b.y+1.3,{r:b.a+w,e:.92,c:NOIR,a:.48*D,flou:2.4});q(S,'bateau',b.x,b.y,{r:b.a+w,e:.92,ey:1+Math.sin(T*1.1)*.03})}
  for(const l of lanternes)if(l.t>0){const a=Math.min(1,l.t),v=.92+.08*Math.sin(T*9+l.ph)+.05*Math.sin(T*23+l.ph*3),h=j.nuit*.55+.45;q(S,l.n,l.x+.6,l.y+.7,{r:l.r,e:l.e,c:NOIR,a:.4*a*D,flou:2});q(S,l.n,l.x,l.y,{r:l.r,e:l.e,a,c:[1+.5*j.nuit,1+.5*j.nuit,1+.5*j.nuit]});
    q(L.lampes,'halo',l.x,l.y,{e:3.6,add:1,a,c:[1.15*h*v,.62*h*v,.24*h*v]});q(L.lampes,'halo',l.x,l.y,{e:1.25,add:1,a,c:[2.2*h*v,1.35*h*v,.6*h*v]});q(L.fin,'halo',l.x,l.y,{e:.8,add:1,a:.5*a*v*(.3+.7*j.nuit),c:[1,.68,.3]})}
  /* les couverts : de la lumière sous l'assiette pour voir ce qu'on mange, une lueur sous chaque verre */
  for(const o of g.objets){if(o.t==='v'){if(reg.verres){const v=.75+.25*Math.sin(T*.6+o.x),c=j.nuit>.5?[1,.66,.34]:[.55,.95,1];q(L.fin,'disque',o.x,o.y,{e:o.r/9.6,add:1,a:.09*v,c});q(L.fin,'halo',o.x,o.y,{e:o.r/3.4,add:1,a:.34*v,c})}}
    else if(reg.assiettes==='lumiere'){const k=1-.30*j.nuit;q(L.fin,'disque',o.x,o.y,{e:(o.r+.25)/9.6,a:1,c:[k,k*.955,k*.86]})}else if(reg.assiettes==='noir')q(L.fin,'disque',o.x,o.y,{e:(o.r+.25)/9.6,a:1,c:NOIR})}
  /* ce qui vole passe au-dessus des assiettes : la carpe qui saute, l'écume, les papillons, les libellules. L.fin est peint après la lumière du moment, d'où la teinte tj */
  const haut=reg.assiettes==='lumiere',tj=haut?(j.amb||[1,1,1]).map(v=>Math.min(1.08,v)):[1,1,1],air=(x,y)=>haut&&TABLE.bord(x,y)<-5?L.fin:S,tt=(x,y,k=1)=>air(x,y)===S?[k,k,k]:tj.map(v=>v*k);
  for(const k of koi)if(k.z>0){k.P=corps(k);const S=air(k.x,k.y),K=tt(k.x,k.y,1.06);const z=k.z;R.ruban(S,k.n,k.P,{c:NOIR,a:.42*D/(1+z*.05),flou:1.4+z*.13,dx:z*.62+.6,dy:z*.7+.8});R.ruban(S,k.n,k.P.map(p=>[p[0],p[1],p[2]*(1+z*.022)]),{c:K})}
  for(const d of gouttes)q(air(d.x,d.y),'goutte',d.x,d.y,{e:d.e*(1+d.z*.03),a:.9,c:tt(d.x,d.y)});
  for(const p of papillons)if(p.abs<=0){const S=air(p.x,p.y),K=tt(p.x,p.y),o=p.pose>0?.55+.45*Math.sin(p.ph*1.6)**2:.22+.78*Math.abs(Math.sin(p.ph*10)),r=p.a+Math.PI/2,e=.62*(1+p.z*.02);for(const s of[1,-1])q(S,p.n,p.x+p.z*.55+.3,p.y+p.z*.6+.3,{r,e,ex:s*o,c:NOIR,a:.32*D,flou:1+p.z*.12});for(const s of[1,-1])q(S,p.n,p.x,p.y,{r,e,ex:s*o,c:K});q(S,'papillon',p.x,p.y,{r,e,c:K})}
  for(const l of libellules)if(l.abs<=0){const S=air(l.x,l.y),K=tt(l.x,l.y),o=.55+.45*Math.random();q(S,'libellule',l.x+4,l.y+4.6,{r:l.a,e:.82,c:NOIR,a:.26*D,flou:2.2});q(S,'libellule',l.x,l.y,{r:l.a+Math.sin(T*40)*.01,e:.82,ey:.93+.07*o,c:K})}
  if(j.nuit>.05)for(const l of lucioles){const a=j.nuit*Math.max(0,Math.sin(l.ph*1.3))**3;if(a<.02)continue;q(L.fin,'halo',l.x,l.y,{e:.16,add:1,a,c:[1,1,.55]});q(L.fin,'halo',l.x,l.y,{e:.5,add:1,a:a*.35,c:[.7,1,.25]});q(L.lampes,'halo',l.x,l.y,{e:1.1,add:1,a,c:[.35,.5,.12]})}
  if(j.nuit>.05)for(const f of fleurs){const a=j.nuit*f.o*.5;q(L.lampes,'halo',f.x,f.y,{e:1.3,add:1,a,c:f.n==='fleurR'?[1,.45,.8]:[.8,.85,1]})}}
return{pas,dessine,moment,miette,rond:(x,y)=>{rond(x,y,1);pousse(x,y,14)},son(){},regle(o){const p=reg.poissons;Object.assign(reg,o);if(g&&o.poissons!==undefined&&o.poissons!==p)peuple()},
  installe(t){g=t;seme();peuple()},get mots(){return mots},get pluie(){return pluie},get reg(){return reg},get etat(){return{koi,vairons,feuilles,fleurs,petales,bateaux,lanternes,papillons,libellules,miettes,ronds,mots,gouttes}},get T(){return T}}})();
