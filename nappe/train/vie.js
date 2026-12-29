/* Le train miniature : tout ce qui bouge. Même contrat que ../vie.js : VIE.installe(terrain), VIE.pas(dt), VIE.dessine(lumière), VIE.moment(nom), VIE.miette(x, y).
   Les moments : colis (arrêt devant un convive, avec un message), express, cerf, montgolfiere, neige, feu, aurore. Le metteur en scène en choisit un toutes les 40 à 85 secondes.
   Le train suit VOIE : sa tête est à la distance s sur la boucle, et chaque voiture est posée sur ses deux bogies, comme une vraie. Il s'arrête en gare tous les deux tours. */
'use strict';
const VIE=(()=>{
const R=RENDU,L=R.L,PI2=Math.PI*2,al=(a,b)=>a+(b-a)*Math.random(),pris=T=>T[Math.random()*T.length|0],borne=(v,a,b)=>v<a?a:v>b?b:v,lisse=(a,b,v)=>{v=borne((v-a)/(b-a),0,1);return v*v*(3-2*v)},ecart=(a,b)=>{let d=(b-a)%PI2;if(d>Math.PI)d-=PI2;if(d<-Math.PI)d+=PI2;return d},NOIR=[0,0,0],OMBRE=[.02,.05,.13];
const reg={poissons:1,messages:true,surprises:true,assiettes:'lumiere',verres:true};
let g=null,T=0,pluie=0,pluieB=0,prochain=24,dernier='';
let train=null,plan=null,bouffees=[],flocons=[],boules=[],eclats=[],traces=[],fumees=[],patineurs=[],gens=[],maisons=[],lampes=[],arbres=[],cerf=null,ballon=null,fusees=[],etincelles=[],aurore=0,auroreB=0,colis=[],mots=[],passage=null;
const surTable=(x,y,m=0)=>TABLE.bord(x,y)<-m,mod=s=>((s%g.T)+g.T)%g.T;
/* un point d'une image tournée : (u, v) en cm depuis son milieu */
const local=(x,y,r,u,v)=>[x+u*Math.cos(r)-v*Math.sin(r),y+u*Math.sin(r)+v*Math.cos(r)];

/* ---------- le village : semé une fois pour toutes ---------- */
const CHEMINEE={maison0:[1.7,-4.0],maison1:[-1.6,-4.8],maison2:[-2.6,-4.1],maison3:[1.4,-5.1],gare:[3.4,-4.1]};
function seme(){const bas=new R.Liste(30000),haut=new R.Liste(6000),q=R.quad;
  /* la voie : la même image de 7 cm, pliée le long de la boucle */
  const n=Math.max(4,Math.round(g.T/7)),l=g.T/n;for(const om of[1,0])for(let k=0;k<n;k++){const P=[];for(let i=0;i<=6;i++){const p=g.point((k+1-i/6)*l);P.push([p[0],p[1],2.7])}om?R.ruban(bas,'voie',P,{c:OMBRE,a:.34,flou:2.5,dx:.35,dy:.4}):R.ruban(bas,'voie',P)}
  maisons=[];lampes=[];gens=[];arbres=[];const M=g.maisons.slice().sort((a,b)=>({sapin:3,arbre:2,maison:1,gare:1,noel:1,marche:1}[a.t]||0)-({sapin:3,arbre:2,maison:1,gare:1,noel:1,marche:1}[b.t]||0));
  for(const m of M){const h={sapin:1.5,arbre:.7,maison:1.6,gare:1.6,noel:1.7,marche:1.0,lampe:.5,roche:.5,petit:.7,cloture:.4}[m.t]||.5;
    if(m.t==='gens'){gens.push({...m,ph:al(0,9),v:al(.35,.7),d:al(.6,1.7)});continue}
    const ex=m.t==='maison'&&m.m?-1:1;q(bas,m.n,m.x+h*m.e*.8,m.y+h*m.e*.9,{r:m.r,e:m.e*1.01,ex,c:OMBRE,a:m.t==='sapin'?.42:.50,flou:m.t==='lampe'?1.4:2.6});q(bas,m.n,m.x,m.y,{r:m.r,e:m.e,ex});
    if(['maison','gare','noel','marche'].includes(m.t)){const c=CHEMINEE[m.n];maisons.push({...m,ex,allume:1,l:1,ph:al(0,9),che:c&&local(m.x,m.y,m.r,c[0]*ex*m.e,c[1]*m.e),f:al(0,2)})}
    if(m.t==='lampe')lampes.push({...m,h:local(m.x,m.y,m.r,0,-1.5*m.e),ph:al(0,9)});if(m.t==='sapin')arbres.push(m)}
  for(const[a,b]of g.tunnels)for(const[s,sens]of[[a,Math.PI],[b,0]]){const p=g.point(s);q(haut,'portail',p[0]+.8,p[1]+.9,{r:p[2]+sens,c:OMBRE,a:.5,flou:2.6});q(haut,'portail',p[0],p[1],{r:p[2]+sens})}
  R.decor(bas,haut)}

/* ---------- le train ---------- */
const LONG={loco:[6.0,5.7],tender:[3.1,3.1],voiture:[5.5,5.5],cadeaux:[5.5,5.5],fourgon:[4.6,4.9]},genre=n=>n.replace(/\d/,'');
function forme(){let V=[['cadeaux'],['voiture0','voiture1','cadeaux'],['voiture0','voiture1','voiture2','voiture0','cadeaux','voiture1']][reg.poissons]||['voiture0','cadeaux'];
  const lg=N=>N.reduce((t,n)=>t+LONG[genre(n)][0]+LONG[genre(n)][1],0);let N;for(;;){N=['loco','tender',...V,'fourgon'];if(lg(N)<g.T*.45||V.length<=1)break;V=V.slice();V.splice(V.findIndex(n=>n!=='cadeaux'),1)}
  let d=0;const W=N.map(n=>{const[a,b]=LONG[genre(n)];d+=a;const w={n,d,b:genre(n)==='tender'?1.6:3.1};d+=b;return w}),s=train?train.s:g.gare?g.gare.s+20:0;
  train={W,L:d,s,v:train?train.v:6,vb:12,tours:0,dg:0,pf:0,pc:0,express:0,attente:0,fete:0};place()}
function place(){for(const w of train.W){const a=g.point(train.s-w.d+w.b),b=g.point(train.s-w.d-w.b);w.x=(a[0]+b[0])/2;w.y=(a[1]+b[1])/2;w.r=Math.atan2(a[1]-b[1],a[0]-b[0])}}
const wagon=n=>train.W.find(w=>w.n===n);
/* s'arrêter à la distance s (celle de la tête du train), puis faire f, et repartir après d secondes */
function prevoit(o){const d=mod(o.s-train.s),f=train.v*train.v/9+3;plan={...o,reste:d<f?d+g.T:d}}
function roule(dt){const t=train;let v=t.express>0?27:plan&&plan.vite?17:12;t.express-=dt;
  if(t.attente>0){t.attente-=dt;t.v=0;if((t.pr=(t.pr||0)-dt)<0){t.pr=.55;souffle(.35)}if(t.attente<=0){VIE.son('sifflet',.5);t.fete=0}return}
  if(!plan&&g.gare&&t.dg>g.T*2.1&&t.express<=0)prevoit({t:'gare',s:g.gare.s+t.L/2-2,d:9});
  if(plan)v=Math.min(v,Math.sqrt(Math.max(0,2*5*plan.reste))+.25);
  t.v+=borne(v-t.v,-14*dt,(t.v<6?2.6:4.5)*dt);const pas=t.v*dt;t.s=mod(t.s+pas);t.dg+=pas;t.pf+=pas;t.pc+=pas;place();
  if(plan){plan.reste-=pas;if(plan.reste<.12){const p=plan;plan=null;t.v=0;t.attente=p.d;if(p.t==='gare'){t.dg=0;VIE.son('cloche',.7);VIE.son('vapeur',.6);jets(26)}if(p.t==='colis')livre(p);if(p.t==='cerf')VIE.son('vapeur',.5)}}
  const k=borne(1-t.v/v,0,1);if(t.pf>1.5){t.pf=0;souffle(k)}if(t.pc>5.2){t.pc=0;VIE.son('tchou',(.22+.6*k)*(t.express>0?.7:1))}
  if(t.v>15)for(const w of t.W)if(Math.random()<dt*9)eclat(w.x+al(-4,4),w.y+al(-4,4)*.3,1,.4)}
/* la fumée de la cheminée */
function souffle(k=0){const w=train.W[0],[x,y]=local(w.x,w.y,w.r,3.95,0),c=Math.cos(w.r)*train.v,s=Math.sin(w.r)*train.v;bouffees.push({n:'fumee'+(Math.random()*3|0),x,y,vx:c*.42+al(-.5,.5),vy:s*.42+al(-.5,.5),r:al(0,PI2),vr:al(-.4,.4),t:0,d:al(2.6,3.8),e:al(.8,1.1)*(1+.35*k),c:.90-.26*k})}
function jets(n){const w=train.W[0];for(let k=0;k<n;k++){const c=k%2?1:-1,[x,y]=local(w.x,w.y,w.r,3.6+al(-.4,.4),c*1.8),a=w.r+c*Math.PI/2+al(-.35,.35),v=al(5,13);bouffees.push({n:'fumee'+(k%3),x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:al(0,PI2),vr:al(-1,1),t:-k*.03,d:al(1,1.9),e:al(.5,.85),c:1,bas:1})}}
function siffle(){VIE.son('sifflet',1);const w=train.W[0],[x,y]=local(w.x,w.y,w.r,.55,0);for(let k=0;k<12;k++)bouffees.push({n:'fumee'+(k%3),x,y,vx:al(-4,4),vy:al(-4,4),r:al(0,PI2),vr:al(-1,1),t:-k*.07,d:al(.9,1.5),e:al(.32,.55),c:1})}
/* le colis quitte le wagon, se pose au bord de l'assiette, et le mot se déplie, tourné vers la personne */
function livre(p){const w=wagon('cadeaux'),c=p.o,[ix,iy]=TABLE.dedans(c.x,c.y),r=Math.atan2(iy,ix)+Math.PI/2,d=c.r+2.6;colis.push({x0:w.x,y0:w.y,x1:c.x+ix*d-iy*7.2,y1:c.y+iy*d+ix*7.2,t:0,r,texte:p.texte,o:c,d:19});VIE.son('cloche',.6);jets(18)}

function peuple(){forme();bouffees=[];flocons=[];boules=[];eclats=[];traces=[];fumees=[];colis=[];mots=[];fusees=[];etincelles=[];cerf=null;ballon=null;plan=null;patineurs=[];
  if(g.lac){const l=g.lac,n=borne(Math.round((l.r*3+Math.hypot(l.b[0]-l.a[0],l.b[1]-l.a[1]))/9),2,8);for(let k=0;k<n;k++)patineurs.push({n:'patineur'+k%4,u:al(0,PI2),v:al(.16,.30)*(k%2?1:-1)*Math.min(1.6,11/l.r),k:al(.25,.72),m:al(1,2.4),ph:al(0,9),r:k%2?0:Math.PI,x:0,y:0,pt:0})}
  for(let k=0;k<70;k++)flocons.push(flocon(1));passage=g.passage?{...g.passage,f:0}:null}
function flocon(deb){const x=al(-.56,.56)*TABLE.F.long,y=al(-.56,.56)*TABLE.F.large;return{x,y,z:deb?al(0,26):al(20,28),v:al(4,8),e:al(.16,.42),ph:al(0,9),t:0}}
function eclat(x,y,n,f=1){for(let k=0;k<n;k++){const a=al(0,PI2),v=al(3,20)*f;eclats.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,z:.4,vz:al(12,34)*f,e:al(.2,.75),t:0})}}

/* ---------- le temps qui passe ---------- */
function pas(dt){if(!g)return;T+=dt;pluie+=(pluieB-pluie)*Math.min(1,dt*.5);aurore+=(auroreB-aurore)*Math.min(1,dt*.4);const vent=[2.2+Math.sin(T*.11)*1.6+pluie*17,1.3+Math.sin(T*.083+2)*1.2+pluie*5];
  roule(dt);
  for(const b of bouffees){b.t+=dt;if(b.t<0)continue;const k=Math.exp(-dt*(b.bas?2.4:1.3));b.vx=b.vx*k+vent[0]*(1-k);b.vy=b.vy*k+vent[1]*(1-k);b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=b.vr*dt}bouffees=bouffees.filter(b=>b.t<b.d);
  for(const m of maisons){m.l+=(m.allume-m.l)*Math.min(1,dt*4);if(m.che&&(m.f-=dt)<0){m.f=al(.7,1.2);fumees.push({n:'fumee'+(Math.random()*3|0),x:m.che[0],y:m.che[1],t:0,d:al(4,6),r:al(0,PI2),e:m.e*al(.8,1.2),vx:al(-.3,.3),vy:al(-.3,.3)})}}
  for(const f of fumees){f.t+=dt;const k=Math.min(1,f.t*.5);f.x+=(f.vx+vent[0]*.42*k)*dt;f.y+=(f.vy+vent[1]*.42*k)*dt;f.r+=dt*.15}fumees=fumees.filter(f=>f.t<f.d);
  for(const p of patineurs){const l=g.lac;p.u+=p.v*dt*(1+.35*Math.sin(T*.5+p.ph));const cx=(l.a[0]+l.b[0])/2,cy=(l.a[1]+l.b[1])/2,A=(l.b[0]-l.a[0])/2+l.r*p.k,B=l.r*p.k,x=cx+Math.cos(p.u)*A,y=cy+Math.sin(p.u)*B+Math.sin(p.u*p.m+p.ph)*l.r*.14;p.vx=(x-p.x)/dt;p.x=x;p.y=y;p.pt+=dt;if(p.pt>.16){p.pt=0;traces.push({x,y,t:0})}}
  for(const t of traces)t.t+=dt;traces=traces.filter(t=>t.t<9);
  /* la neige : toujours un peu, beaucoup pendant la tempête */
  const veut=Math.round((70+pluie*560)*TABLE.F.long*TABLE.F.large/22700);while(flocons.length<veut&&Math.random()<.9)flocons.push(flocon());
  flocons=flocons.filter(f=>{if(f.t){f.t+=dt;return f.t<1.6||(flocons.length<=veut&&(Object.assign(f,flocon()),1))}f.z-=f.v*(1+pluie)*dt;f.x+=(vent[0]*.8+Math.sin(T*1.3+f.ph)*1.5)*dt;f.y+=(vent[1]*.8+Math.cos(T*1.1+f.ph)*1.2)*dt;if(f.x>TABLE.F.long*.56)f.x-=TABLE.F.long*1.12;if(f.z<=0){f.z=0;f.t=.01}return true});
  for(const b of boules){b.t+=dt;if(b.t>=b.d&&!b.fini){b.fini=1;eclat(b.x1,b.y1,18,.8);VIE.son('boule',.7);for(const a of arbres)if(Math.hypot(a.x-b.x1,a.y-b.y1)<3.6)eclat(a.x,a.y,14,.5)}}boules=boules.filter(b=>!b.fini);
  for(const e of eclats){if(e.z>0){e.vz-=100*dt;e.z+=e.vz*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.z<=0)e.z=0}else e.t+=dt}eclats=eclats.filter(e=>e.t<1.2);
  for(const c of colis){const a=c.t;c.t+=dt;if(a<1.5&&c.t>=1.5){VIE.son('carillon',.6);const[ix,iy]=TABLE.dedans(c.o.x,c.o.y),a=g.arrets.find(q=>q.o===c.o),v=a?g.point(a.s):[c.o.x,c.o.y],d=Math.min(c.o.r+17,Math.max(c.o.r+6.6,Math.hypot(v[0]-c.o.x,v[1]-c.o.y)+6.4)); /* juste derrière le train, pour ne pas le cacher */mots.push({x:c.o.x+ix*d,y:c.o.y+iy*d,r:c.r,texte:c.texte,t:0,d:16,slot:R.ecrit?R.ecrit(c.texte):0})}}colis=colis.filter(c=>c.t<c.d);
  if(cerf)vaCerf(dt);
  if(ballon){const b=ballon;b.t+=dt;const u=b.t/b.d;b.x=b.a[0]+(b.b[0]-b.a[0])*u+Math.sin(b.t*.21)*4;b.y=b.a[1]+(b.b[1]-b.a[1])*u+Math.cos(b.t*.17)*3;if((b.f-=dt)<0){b.f=al(3,7);b.feu=1}b.feu=Math.max(0,(b.feu||0)-dt*.8);if(u>=1)ballon=null}
  for(const f of fusees){f.t+=dt;if(f.t>=0&&!f.fini){f.fini=1;eclate(f)}}fusees=fusees.filter(f=>!f.fini);
  for(const e of etincelles){e.t+=dt;const k=Math.exp(-dt*1.9);e.vx*=k;e.vy*=k;e.x+=e.vx*dt;e.y+=(e.vy+1.4)*dt}etincelles=etincelles.filter(e=>e.t<e.d);
  if(passage){const d=mod(passage.s-train.s),ferme=d<34||d>g.T-train.L-3;if(ferme&&!passage.ferme)VIE.son('cloche',.35);passage.ferme=ferme;passage.f+=((ferme?1:0)-passage.f)*Math.min(1,dt*1.8)}
  for(const m of mots)m.t+=dt;mots=mots.filter(m=>m.t<m.d);
  if(reg.surprises&&(prochain-=dt)<0){prochain=al(40,85);const M=['cerf','express','neige','montgolfiere'];if(reg.messages)M.push('colis','colis','colis','colis');if(reg.nuit)M.push('feu','feu','aurore','aurore');let m;do m=pris(M);while(m===dernier);moment(m)}}

/* le cerf : il sort du bois, s'arrête sur la voie, le train l'attend, puis il repart */
function vaCerf(dt){const c=cerf;c.t+=dt;const but=c.e===0?c.p:c.e===2?c.b:null;if(c.e===1){c.att-=dt;if(c.att<0&&(train.v<.1||mod(c.s-train.s)>40)){c.e=2}return}
  const dx=but[0]-c.x,dy=but[1]-c.y,d=Math.hypot(dx,dy),v=c.e===2?15:Math.min(9,2+d*1.4);if(d<.7){if(c.e===0){c.e=1;c.att=4.5}else cerf=null;return}const a=Math.atan2(dy,dx);c.r+=ecart(c.r,a)*Math.min(1,dt*4);c.x+=dx/d*v*dt;c.y+=dy/d*v*dt;c.ph+=v*dt;c.z=Math.abs(Math.sin(c.ph*.55))*(c.e===2?1.1:.3);
  if((c.pt=(c.pt||0)+v*dt)>1.3){c.pt=0;const s=(c.k=!c.k)?.35:-.35;traces.push({x:c.x-Math.sin(c.r)*s,y:c.y+Math.cos(c.r)*s,t:-14,pas:1})}
  c.a=lisse(0,5,Math.hypot(c.x-c.a0[0],c.y-c.a0[1]))*(c.e===2?lisse(0,5,d):1)}
function eclate(f){const n=f.n||64;VIE.son('feu',.7);for(let k=0;k<n;k++){const a=k/n*PI2+al(-.05,.05),v=f.type===1?f.v*(k%2?1:.55):f.type===2?f.v*(.72+.28*Math.cos(a*5)):f.v*Math.sqrt(al(.05,1));etincelles.push({x:f.x,y:f.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,d:al(1.3,2.3),c:f.type===1&&k%2?f.c2:f.c,ph:al(0,9)})}etincelles.push({x:f.x,y:f.y,vx:0,vy:0,t:0,d:1.5,c:f.c,flash:1})}

function moment(m,o={}){if(!g)return;dernier=m;
  if(m==='colis'){const C=g.arrets;if(!C.length)return;const a=(o.n&&C.find(q=>q.n===o.n))||pris(C),w=wagon('cadeaux');if(plan&&plan.t!=='gare')return;train.express=0;if(train.attente>1.2)train.attente=1.2;prevoit({t:'colis',s:a.s+w.d,d:17,vite:1,o:a.o,n:a.n,texte:o.texte||pris(reg.nuit&&Math.random()<.25?TEXTES.nuit:TEXTES.colis)})}
  if(m==='express'){train.express=g.T*1.6/27;if(train.attente>.6)train.attente=.6;siffle()}
  if(m==='cerf'&&!cerf){let best=null;for(let k=0;k<90;k++){const d=al(48,Math.min(130,g.T*.6)),s=mod(train.s+d),p=g.point(s);if(g.gare&&Math.abs(mod(s-g.gare.s+g.T/2)-g.T/2)<16)continue;const nx=-Math.sin(p[2]),ny=Math.cos(p[2]);let li=99;const q=[];for(const c of[1,-1])for(let h=3;h<=15;h+=3){const x=p[0]+nx*h*c,y=p[1]+ny*h*c;li=Math.min(li,g.libre(x,y),-TABLE.bord(x,y),-g.lacs(x,y)+1,...maisons.map(a=>Math.hypot(a.x-x,a.y-y)-a.q));if(h===15)q.push([x,y])}const v=Math.min(li,3)-d*.01+Math.random()*.5;if(!best||v>best.v)best={v,s,p,a:q[0],b:q[1]}}
    if(best){const a=Math.random()<.5,A=a?best.a:best.b,B=a?best.b:best.a;cerf={x:A[0],y:A[1],a0:A,p:[best.p[0],best.p[1]],b:B,s:best.s,r:Math.atan2(best.p[1]-A[1],best.p[0]-A[0]),e:0,t:0,ph:0,z:0,a:0};train.express=0;const garde=plan;plan=null;prevoit({t:'cerf',s:best.s-9,d:5.5});setTimeout(()=>VIE.son('sifflet',.8),900);if(garde&&garde.t==='colis')setTimeout(()=>{if(!plan)moment('colis',{n:garde.n,texte:garde.texte})},22000)}}
  if(m==='montgolfiere'&&!ballon){const a=al(0,PI2),l=TABLE.F.long*.5+16,h=TABLE.F.large*.5+16;ballon={a:[Math.cos(a)*l,Math.sin(a)*h],b:[-Math.cos(a+al(-.5,.5))*l,-Math.sin(a+al(-.5,.5))*h],t:0,d:38,x:999,y:0,f:2,r:al(-.25,.25)+(Math.random()<.5?Math.PI:0)}}
  if(m==='neige'){pluieB=1;clearTimeout(moment.p);moment.p=setTimeout(()=>{pluieB=0},(o.duree||18)*1000)}
  if(m==='aurore'){auroreB=1;clearTimeout(moment.a);moment.a=setTimeout(()=>{auroreB=0},(o.duree||34)*1000)}
  if(m==='feu'){const C=[[1,.35,.25],[1,.78,.35],[.35,.9,.5],[.45,.65,1],[1,.45,.85],[.9,.95,1]];for(let k=0;k<17;k++){let x,y,i=0;do{x=al(-.42,.42)*TABLE.F.long;y=al(-.40,.40)*TABLE.F.large}while(++i<20&&g.libre(x,y)<2);fusees.push({x,y,t:-k*.85-al(0,.5),type:k%3,c:pris(C),c2:pris(C),v:al(22,36),n:k===16?130:72})}}}
/* un doigt sur la table : siffler le train, éteindre ou rallumer une maison, ou lancer une boule de neige */
function miette(x,y){if(train.W.some(w=>Math.hypot(w.x-x,w.y-y)<4.6)){siffle();return}const m=maisons.find(m=>Math.hypot(m.x-x,m.y-y)<Math.max(3.4,m.q||4));if(m){m.allume=m.allume?0:1;VIE.son('tic',1);return}
  if(boules.length<14){const[ix,iy]=TABLE.dedans(x,y),c=al(-8,8);boules.push({x0:x-ix*24-iy*c,y0:y-iy*24+ix*c,x1:x,y1:y,t:0,d:.62})}}

/* ---------- le dessin ---------- */
function dessine(j){if(!g)return;const q=R.quad,D=.62*j.sol+.24,N=j.nuit,S=L.sous,U=L.sur,F=L.fin,P=L.lampes;
  const haut=reg.assiettes==='lumiere',tj=haut?(j.amb||[1,1,1]).map(v=>Math.min(1.08,v+.02)):[1,1,1],sur=(x,y,r=0)=>haut&&g.objets.some(o=>o.t!=='v'&&Math.hypot(o.x-x,o.y-y)<o.r+r),air=(x,y,r)=>sur(x,y,r)?F:U,tt=(l,k=1)=>l===F?tj.map(v=>v*k):[k,k,k];
  /* au sol : traces, promeneurs, patineurs, barrières */
  for(const t of traces)t.pas?q(S,'flocon',t.x,t.y,{e:.42,c:[.32,.42,.62],a:.5*borne((9-t.t)/6,0,1)}):q(S,'flocon',t.x,t.y,{e:.30,c:[.9,.97,1],a:.5*(1-t.t/9)});
  for(const p of gens){const u=Math.sin(T*p.v+p.ph),x=p.x+Math.cos(p.r)*u*p.d,y=p.y+Math.sin(p.r)*u*p.d,w=Math.sin(T*p.v*9+p.ph)*.05*Math.abs(Math.cos(T*p.v+p.ph));q(S,p.n,x+.55,y+.6,{r:p.r,e:p.e,c:OMBRE,a:.45*D,flou:1.6});q(S,p.n,x,y,{r:p.r+w,e:p.e,ex:Math.cos(T*p.v+p.ph)>0?1:-1})}
  for(const p of patineurs){const i=borne(p.vx*.03,-.22,.22)*(p.r?-1:1),n=p.n+(Math.sin(T*2.6+p.ph)>0?'a':'b');q(S,n,p.x+.7,p.y+.8,{r:p.r+i,c:OMBRE,a:.40*D,flou:1.8});q(S,n,p.x,p.y,{r:p.r+i})}
  if(passage)for(const c of[1,-1]){const p=passage,x=p.x+p.nx*c*3.7+p.ny*c*2.9,y=p.y+p.ny*c*3.7-p.nx*c*2.9,r=p.a+(c>0?0:Math.PI)-(1-p.f)*1.15,o={r,e:.8,ax:.06,ay:.55};q(S,'barriere',x+.6,y+.7,{...o,c:OMBRE,a:.4*D,flou:1.6});q(S,'barriere',x,y,o);if(p.ferme&&Math.sin(T*7+c)>0){q(F,'halo',x,y,{e:.16,add:1,a:.9,c:[1,.15,.1]});q(P,'halo',x,y,{e:.8,add:1,a:.5*N+.1,c:[1,.12,.08]})}}
  /* le train */
  for(const w of train.W)q(S,w.n,w.x+.95,w.y+1.05,{r:w.r,c:OMBRE,a:.62*D,flou:2.3});for(let k=train.W.length-1;k>=0;k--){const w=train.W[k];q(S,w.n,w.x,w.y,{r:w.r+(train.v>.5?Math.sin(T*11+k*2)*.004:0)})}
  if(cerf){const c=cerf,n='cerf'+(Math.sin(c.ph*1.1)>0?1:0);q(S,n,c.x+.6+c.z*.6,c.y+.7+c.z*.6,{r:c.r,e:1.05,c:OMBRE,a:.5*D*c.a,flou:1.6});q(S,n,c.x,c.y,{r:c.r,e:1.05*(1+c.z*.03),a:c.a})}
  /* les lumières du soir : fenêtres, lampadaires, phare */
  const nu=lisse(.12,.6,N);if(nu>.01){for(const m of maisons)if(m.l>.02){const v=nu*m.l*(m.t==='noel'?.82+.18*Math.sin(T*2.2+m.ph):1);q(F,m.n+'L',m.x,m.y,{r:m.r,e:m.e,ex:m.ex,add:1,a:v*.95});const b=local(m.x,m.y,m.r,0,m.t==='noel'?0:4.4*m.e);q(P,'halo',b[0],b[1],{r:m.r,e:(m.t==='gare'?2.6:1.75)*m.e,ex:m.t==='gare'?1.5:1.1,add:1,a:v,c:m.t==='noel'?[.75,.62,.40]:[.95,.55,.20]})}
    for(const l of lampes){const v=nu*(.94+.06*Math.sin(T*3+l.ph));q(F,'lampadaireL',l.x,l.y,{r:l.r,e:l.e,add:1,a:v*.8});q(F,'halo',l.h[0],l.h[1],{e:.34,add:1,a:.55*v,c:[1,.72,.36]});q(P,'halo',l.x,l.y,{e:1.45,add:1,a:v,c:[1.05,.64,.26]})}
    for(const w of train.W)if(LUTINS[w.n+'L'])q(F,w.n+'L',w.x,w.y,{r:w.r,add:1,a:nu*.95});for(const w of train.W)if(/voit/.test(w.n))for(const c of[1,-1]){const p=local(w.x,w.y,w.r,0,c*2.6);q(P,'halo',p[0],p[1],{r:w.r,e:.8,ex:1.6,add:1,a:nu*.8,c:[.95,.62,.26]})}
    const w=train.W[0],a=local(w.x,w.y,w.r,5.4,0),b=local(w.x,w.y,w.r,14,0),c=local(w.x,w.y,w.r,-4,0),fe=.8+.2*Math.sin(T*13)*Math.sin(T*7.3);q(F,'halo',a[0],a[1],{e:.34,add:1,a:.9*nu,c:[1,.9,.62]});q(P,'halo',b[0],b[1],{r:w.r,e:1.5,ex:1.5,ey:.72,add:1,a:nu,c:[1.5,1.25,.80]});q(P,'halo',c[0],c[1],{e:1.0,add:1,a:nu*fe,c:[1,.36,.10]})}
  /* les couverts : de la lumière sous l'assiette, une lueur sous chaque verre */
  for(const o of g.objets){if(o.t==='v'){if(reg.verres){const v=.75+.25*Math.sin(T*.6+o.x),c=N>.5?[1,.70,.38]:[.45,.70,1];q(F,'disque',o.x,o.y,{e:o.r/9.6,add:1,a:.07*v,c});q(F,'halo',o.x,o.y,{e:o.r/3.4,add:1,a:(N>.5?.34:.14)*v,c})}}
    else if(reg.assiettes==='lumiere'){const k=1-.24*N;q(F,'disque',o.x,o.y,{e:(o.r+.25)/9.6,a:1,c:[k,k*.955,k*.86]})}else if(reg.assiettes==='noir')q(F,'disque',o.x,o.y,{e:(o.r+.25)/9.6,a:1,c:NOIR})}
  /* dans l'air : la fumée, la neige, les colis, la montgolfière */
  for(const f of fumees){const u=f.t/f.d,l=U;q(l,f.n,f.x,f.y,{r:f.r,e:f.e*(.07+.23*u),a:.62*lisse(0,.12,u)*(1-u),c:tt(l,.90)})}
  for(const b of bouffees)if(b.t>0){const u=b.t/b.d;q(U,b.n,b.x+1.2+u*2.5,b.y+1.3+u*2.7,{r:b.r,e:b.e*(.16+.5*u),a:.55*D*(1-u),c:OMBRE,flou:2})}
  for(const b of bouffees)if(b.t>0){const u=b.t/b.d,l=U;q(l,b.n,b.x,b.y,{r:b.r,e:b.e*(.15+.62*Math.sqrt(u)),a:Math.min(1,1.35*lisse(0,.05,u)*Math.pow(1-u,.9)),c:tt(l,b.c)});if(N>.3&&u<.3&&!b.bas)q(P,'halo',b.x,b.y,{e:.5,add:1,a:N*(.3-u),c:[1,.5,.2]})}
  for(const e of eclats){const l=air(e.x,e.y);q(l,'flocon',e.x,e.y,{e:e.e*(1+e.z*.04),a:.95*(1-e.t/1.2),c:tt(l)})}
  for(const f of flocons){const k=f.z*.12;if(!surTable(f.x,f.y,-.5)||sur(f.x,f.y,.3))continue;const l=U;if(f.z>1)q(l,'flocon',f.x+f.z*.5,f.y+f.z*.55,{e:f.e,c:OMBRE,a:.10*D,flou:1});q(l,'flocon',f.x,f.y,{e:f.e*(1+k*.45),a:.95*(f.t?1-f.t/1.6:lisse(28,20,f.z)),c:tt(l,1.05)})}
  for(const b of boules){const u=b.t/b.d,x=b.x0+(b.x1-b.x0)*u,y=b.y0+(b.y1-b.y0)*u,z=(1-u)*9+20*u*(1-u),l=air(x,y);q(l,'flocon',x+z*.5,y+z*.55,{e:1.5,c:OMBRE,a:.4*D,flou:1});q(l,'flocon',x,y,{e:1.5*(1+z*.05),c:tt(l)})}
  for(const c of colis){const u=lisse(0,1.3,c.t),x=c.x0+(c.x1-c.x0)*u,y=c.y0+(c.y1-c.y0)*u,z=Math.sin(u*Math.PI)*9,a=borne((c.d-c.t)*1.5,0,1),l=F,e=1.25+.25*u+z*.05,r=c.r+(1-u)*2;q(l,'colis',x+.6+z*.5,y+.7+z*.55,{r,e,c:NOIR,a:.4*a,flou:1.6});q(l,'colis',x,y,{r,e,a,c:tj.map(v=>Math.max(.6,v))})}
  if(ballon&&ballon.x<900){const b=ballon,l=F,c=tj,a=lisse(9,-4,TABLE.bord(b.x,b.y));q(l,'halo',b.x+12,b.y+13.5,{e:2.7,c:NOIR,a:.55*D*a*lisse(2,-8,TABLE.bord(b.x+12,b.y+13.5))});q(l,'montgolfiere',b.x,b.y,{r:b.r,e:.92,c,a});if(N>.15)q(l,'montgolfiereL',b.x,b.y,{r:b.r,e:.92,add:1,a:a*N*(.62+.38*b.feu)});q(P,'halo',b.x,b.y,{e:4,add:1,a:N*(.15+.5*b.feu),c:[1,.55,.2]})}
  for(const e of etincelles){const u=e.t/e.d;if(TABLE.bord(e.x,e.y)>-.4)continue;if(e.flash){q(P,'halo',e.x,e.y,{e:9,add:1,a:Math.pow(1-u,2)*(.35+.9*N),c:e.c});q(F,'halo',e.x,e.y,{e:1.8,add:1,a:Math.pow(1-u,4)*.8,c:e.c})}else{const v=(1-u)*(u>.55?.45+.55*Math.sin(T*30+e.ph):1),k=.45+.55*N;q(F,'flocon',e.x,e.y,{e:.42*(1-u*.4),add:1,a:Math.max(0,v)*k,c:e.c.map(z=>.45+z*.55)});q(F,'halo',e.x,e.y,{e:.24,add:1,a:Math.max(0,v)*.55*k,c:e.c});for(let i=1;i<4;i++)q(F,'flocon',e.x-e.vx*.035*i,e.y-e.vy*.035*i,{e:.28,add:1,a:Math.max(0,v)*.34*k/i,c:e.c})}}
  /* l'aurore : trois voiles de lumière qui ondulent */
  if(aurore>.01){const A=aurore*(.25+.75*N);for(let b=0;b<3;b++)for(let i=0;i<30;i++){const u=i/29,x=(u-.5)*TABLE.F.long*1.05,y=(b-1)*TABLE.F.large*.27+Math.sin(u*5+T*.17+b*2)*11+Math.sin(u*11-T*.23+b)*4,v=(.45+.55*Math.sin(u*9+T*.6+b*3))*(.5+.5*Math.sin(u*23-T*.9+b))*A,c=TABLE.bord(x,y)>-9?NOIR:b===1?[.45,.35,1]:[.12,1,.55],r=Math.sin(u*5+T*.17+b*2+1.5)*.35;q(F,'halo',x,y,{r,e:1,ex:.75,ey:2.7,add:1,a:.20*v,c});q(P,'halo',x,y,{e:2.6,add:1,a:.5*v,c})}}}
return{pas,dessine,moment,miette,son(){},regle(o){const p=reg.poissons;Object.assign(reg,o);if(g&&o.poissons!==undefined&&o.poissons!==p){const s=train&&train.attente;plan=null;forme();train.attente=Math.min(s||0,2)}},
  installe(t){g=t;train=null;seme();peuple()},get mots(){return mots},get pluie(){return pluie},get reg(){return reg},get etat(){return{train,plan,patineurs,gens,maisons,lampes,bouffees,flocons,boules,colis,mots,cerf,ballon,etincelles,fusees,passage,aurore}},get T(){return T}}})();
