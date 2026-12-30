/* Le train miniature : la voie et la place du village. Tout est en centimètres, comme dans table.js.
   VOIE.terrain(objets) rend : la boucle (point(s) → [x, y, angle]), les tunnels (là où une assiette ou un plat barre la route), les arrêts devant chaque convive,
   le lac gelé, les maisons, les sapins… et la grille lue par sol.js. */
'use strict';
const VOIE=(()=>{
const PI2=Math.PI*2,LARGE=2.5,PAS=.75,MARGE=4,mel=(a,b,u)=>a+(b-a)*u;
/* un point de la boucle : on part du milieu de la table (un segment si elle est longue) et on s'éloigne jusqu'à buter sur un couvert */
function rayons(){const F=TABLE.F,m=Math.max(0,(F.long-F.large)/2),R=Math.min(F.long,F.large)/2,r=Math.max(12,R*.42),T=4*m+PI2*r,N=360,L=[];for(let k=0;k<N;k++){let s=k/N*T;let b=0,a=0;
  /* départ à droite, dans le sens des aiguilles d'une montre (y vers le bas) */
  const q=Math.PI*r/2;if(s<q){a=s/r;b=m}else if(s<q+2*m){a=Math.PI/2;b=m-(s-q)}else if(s<3*q+2*m){a=Math.PI/2+(s-q-2*m)/r;b=-m}else if(s<3*q+4*m){a=Math.PI*1.5;b=-m+(s-3*q-2*m)}else{a=Math.PI*1.5+(s-3*q-4*m)/r;b=m}
  L.push([b,0,Math.cos(a),Math.sin(a)])}return L}
/* des virages de 9 cm de rayon au moins : si la voie serpente trop, on la lisse davantage */
function boucle(objets){let B;for(const k of[1,1.4,1.9,2.6,3.5,4.6]){B=essaie(objets,k);let m=99;for(let s=0;s<B.T;s+=1){const e=Math.abs(((B.point(s+3)[2]-B.point(s)[2]+Math.PI*3)%PI2)-Math.PI);m=Math.min(m,3/(e||.01))}B.rayon=m;if(m>9)break}return B}
function essaie(objets,doux){const Ra=rayons(),N=Ra.length,lib=(x,y)=>{let d=-TABLE.bord(x,y)-2;for(const o of objets)d=Math.min(d,Math.hypot(o.x-x,o.y-y)-o.r);return d};
  const seuil=LARGE+.9,R=Math.min(TABLE.F.long,TABLE.F.large)/2;let ro=Ra.map(([x,y,c,s])=>{let fin=0,dans=false;for(let r=0;r<R;r+=.4){const ok=lib(x+c*r,y+s*r)>seuil;if(ok){fin=r;dans=true}else if(dans&&r>13)break;}return Math.max(fin,11)});
  /* on garde le plus petit autour de soi, puis on arrondit : la courbe reste douce et ne touche rien */
  const pas=(k,d)=>{const a=Ra[k],b=Ra[(k+d+N)%N];return Math.hypot(a[0]+a[2]*ro[k]-b[0]-b[2]*ro[k],a[1]+a[3]*ro[k]-b[1]-b[3]*ro[k])};
  const w=[];for(let k=0;k<N;k++)w.push(Math.max(.3,pas(k,1)));const mini=ro.map((_,k)=>{let m=ro[k];for(const d of[1,-1]){let s=0;for(let j=1;j<90;j++){const q=(k+d*j+N*2)%N;s+=w[q];if(s>7*doux)break;m=Math.min(m,ro[q])}}return m});
  ro=mini;for(let it=0;it<3;it++)ro=ro.map((_,k)=>{let s=0,p=0;for(let j=-60;j<=60;j++){let l=j*w[k];if(Math.abs(l)>12*doux)continue;const g=Math.exp(-l*l/40/doux/doux);s+=g*ro[(k+j+N*2)%N];p+=g}return s/p});
  let P=Ra.map(([x,y,c,s],k)=>[x+c*ro[k],y+s*ro[k]]);
  const refait=(P,n)=>{const D=[0];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];D.push(D[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const T=D[P.length],Q=[];let i=0;for(let k=0;k<n;k++){const s=k*T/n;while(D[i+1]<s)i++;const u=(s-D[i])/(D[i+1]-D[i]||1),a=P[i],b=P[(i+1)%P.length];Q.push([mel(a[0],b[0],u),mel(a[1],b[1],u)])}return[Q,T]};
  let n=400,T;[P,T]=refait(P,n);for(let it=0;it<70;it++){P=P.map((p,k)=>{const a=P[(k+n-1)%n],b=P[(k+1)%n];return[p[0]*.5+(a[0]+b[0])*.25,p[1]*.5+(a[1]+b[1])*.25]});
    /* si l'arrondi pousse la voie contre un couvert qu'elle évitait, on l'en écarte un peu */
    if(it<56)P=P.map(p=>{let[x,y]=p;for(const o of objets){const d=Math.hypot(x-o.x,y-o.y),v=o.r+LARGE+.5-d;if(v>0&&v<2.4){x+=(x-o.x)/d*v*.5;y+=(y-o.y)/d*v*.5}}return[x,y]})}
  n=Math.round(refait(P,n)[1]/.5);[P,T]=refait(P,n);
  const point=s=>{s=((s%T)+T)%T;const f=s/T*n,i=Math.floor(f)%n,u=f-Math.floor(f),a=P[i],b=P[(i+1)%n],c=P[(i+2)%n],z=P[(i+n-1)%n];const x=mel(a[0],b[0],u),y=mel(a[1],b[1],u),dx=mel(b[0]-z[0],c[0]-a[0],u),dy=mel(b[1]-z[1],c[1]-a[1],u);return[x,y,Math.atan2(dy,dx)]};
  return{P,T,n,point}}
const seg=(x,y,a,b)=>{const ux=b[0]-a[0],uy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*ux+(y-a[1])*uy)/(ux*ux+uy*uy||1)));return Math.hypot(x-a[0]-ux*t,y-a[1]-uy*t)};
function terrain(objets){const B=boucle(objets),F=TABLE.F,b=TABLE.bruit;let g1=7;const r=()=>TABLE.hasard(++g1,F.long*7+objets.length|0),rr=(a,c)=>a+(c-a)*r();
  const dv=(x,y)=>{let d=1e9;for(let i=0;i<B.n;i+=2){const p=B.P[i],q=(p[0]-x)**2+(p[1]-y)**2;if(q<d)d=q}return Math.sqrt(d)};
  const dansB=(x,y)=>{let c=false;for(let i=0,j=B.n-1;i<B.n;j=i++){const a=B.P[i],q=B.P[j];if((a[1]>y)!==(q[1]>y)&&x<(q[0]-a[0])*(y-a[1])/(q[1]-a[1])+a[0])c=!c}return c};
  const dobj=(x,y)=>{let d=99;for(const o of objets)d=Math.min(d,Math.hypot(o.x-x,o.y-y)-o.r);return d};
  /* les tunnels */
  const tunnels=[];{const D=B.P.map(p=>objets.some(o=>Math.hypot(o.x-p[0],o.y-p[1])<o.r+LARGE-1.1));let k0=D.findIndex((v,i)=>!v&&D[(i+1)%B.n]);if(k0>=0)for(let k=k0,q=0;q<B.n;q++,k++){const i=k%B.n;if(!D[i]&&D[(i+1)%B.n]){let e=k+1;while(D[e%B.n]&&e-k<B.n)e++;tunnels.push([(k-1)*B.T/B.n,(e+2)*B.T/B.n]);}}}
  /* le lac : au milieu du plus grand vide à l'intérieur de la boucle */
  const vide=(x,y)=>Math.min(dv(x,y)-LARGE,dobj(x,y));let lac=null;{let m=0;for(let x=-F.long/2;x<F.long/2;x+=2)for(let y=-F.large/2;y<F.large/2;y+=2)if(dansB(x,y)){const d=vide(x,y)-Math.abs(x+F.long*.16)*.03;if(d>m){m=d;lac=[x,y,vide(x,y)]}}}
  /* il s'allonge le long de la table s'il y a la place */
  let L1=lac,L2=lac;if(lac){const cherche=d=>{let p=lac;for(let k=1;k<46;k++){const x=lac[0]+d*k,v=vide(x,lac[1]);if(!dansB(x,lac[1])||v<lac[2]*.78)break;if(Math.abs(d*k)>F.long*.13)break;p=[x,lac[1],v]}return p};L1=cherche(-1);L2=cherche(1)}
  const rl=lac?Math.max(3,Math.min(11.5,lac[2]*.66)):0,dlac=(x,y)=>lac?rl+(b(x*.13+4,y*.13+9)-.5)*4.2+(b(x*.4,y*.4+3)-.5)*1.0-seg(x,y,L1,L2):-99;
  /* où poser les choses : maisons d'abord, puis le reste */
  const M=[],pris=(x,y,q)=>M.some(m=>Math.hypot(m.x-x,m.y-y)<(m.q+q)),face=(x,y)=>{const[ix,iy]=TABLE.dedans(x,y);return Math.atan2(ix,-iy)};
  /* la gare : là où il reste le plus de place le long de la voie, à l'intérieur, sur un bout droit */
  let gare=null;{let m=-1e9;const E=Math.min(1,Math.max(.62,Math.sqrt(F.long*F.large)/150));for(let k=0;k<B.n;k+=2){const s=k*B.T/B.n,p=B.point(s),a=B.point(s-7)[2],c=B.point(s+7)[2];let co=Math.abs(((c-a+Math.PI*3)%PI2)-Math.PI);for(const c2 of[1,-1]){const nx=-Math.sin(p[2])*c2,ny=Math.cos(p[2])*c2;let v=99;for(const u of[-8,-4,0,4,8])for(const h of[5,8,11]){const x=p[0]+nx*h*E+Math.cos(p[2])*u*E,y=p[1]+ny*h*E+Math.sin(p[2])*u*E;v=Math.min(v,dobj(x,y)-1.5,-TABLE.bord(x,y)-1.5,dlac(x,y)>-1?-4:9,dv(x,y)-LARGE)}
      if(tunnels.some(([a1,b1])=>s>a1-16&&s<b1+16))v-=6;const z=Math.min(v,2.5)-co*9;if(z>m){m=z;gare={s,x:p[0]+nx*(LARGE+3.9*E),y:p[1]+ny*(LARGE+3.9*E),a:Math.atan2(nx,-ny),e:.72*E,v,cote:c2}}}}
    if(gare&&gare.v>-3.2){for(const u of[-6,0,6])M.push({cache:1,x:gare.x+Math.cos(gare.a)*u*gare.e*1.2,y:gare.y+Math.sin(gare.a)*u*gare.e*1.2,q:4.6*gare.e});M.push({t:'gare',n:'gare',x:gare.x,y:gare.y,q:1,r:gare.a,e:gare.e})}else gare=null}
  /* le passage à niveau : un bout de voie dégagé des deux côtés, loin de la gare ; un chemin le traverse */
  let passage=null;{let m=.4;for(let k=0;k<B.n;k+=3){const s=k*B.T/B.n,p=B.point(s),nx=-Math.sin(p[2]),ny=Math.cos(p[2]);if(gare&&Math.abs(((s-gare.s)%B.T+B.T*1.5)%B.T-B.T/2)<24)continue;if(tunnels.some(([a,c])=>s>a-9&&s<c+9))continue;let v=99;for(const c of[1,-1])for(const h of[4,7,10])for(const u of[-3,0,3]){const x=p[0]+nx*h*c+Math.cos(p[2])*u,y=p[1]+ny*h*c+Math.sin(p[2])*u;v=Math.min(v,dobj(x,y)-1,-TABLE.bord(x,y)-1,-dlac(x,y)-1)}if(v>m){m=v;passage={s,x:p[0],y:p[1],a:p[2],nx,ny}}}
    if(passage){const p=passage;for(const c of[1,-1])for(const h of[4.5,9])M.push({cache:1,x:p.x+p.nx*h*c,y:p.y+p.ny*h*c,q:2.6})}}
  const place=(n,t,q,emin,emax,veut,essais,cond,vers)=>{let fait=0;for(let k=0;k<essais&&fait<veut;k++){const x=rr(-F.long/2,F.long/2),y=rr(-F.large/2,F.large/2),bo=-TABLE.bord(x,y);const l=Math.min(bo-.3,dobj(x,y)-.3,dv(x,y)-LARGE-.1,-dlac(x,y)-.8);let e=Math.min(emax,l/q);if(e<emin||pris(x,y,q*e*.92)||(cond&&!cond(x,y,bo)))continue;const nom=Array.isArray(n)?n[(fait+Math.floor(r()*0))%n.length]:n;M.push({t,n:nom,x,y,q:q*e*.95,r:vers==='libre'?rr(0,PI2):vers==='doux'?rr(-.3,.3)+face(x,y):face(x,y),e,m:r()<.5});fait++}return fait};
  const aire=F.long*F.large/22700;
  place('eglise','maison',6.1,.60,.92,1,1400,(x,y)=>dansB(x,y));place('noel','noel',4.5,.62,.95,1,900,(x,y)=>dansB(x,y));
  place(['maison1','maison2','maison0','maison3','grange'],'maison',5.0,.56,.92,Math.round(13*aire)+2,5200,null);place('marche','marche',2.8,.7,1,Math.round(3*aire)+1,900,(x,y)=>dansB(x,y));
  place(['maison3','maison0','maison1'],'maison',5.0,.44,.60,Math.round(6*aire)+1,1800,null);
  place('bonhomme','petit',1.4,.8,1.1,Math.round(3*aire)+1,500);place('lampadaire','lampe',1.0,.9,1.05,Math.round(16*aire)+3,1200,(x,y)=>dv(x,y)<8.5);
  place(['gens0','gens1','gens2','gens3'],'gens',.9,.9,1.05,Math.round(13*aire)+3,1200,(x,y)=>M.some(m=>(m.t==='marche'||m.t==='gare'||m.t==='noel'||m.t==='maison')&&Math.hypot(m.x-x,m.y-y)<m.q+4.5));
  place(['sapin0','sapin2','sapin1','sapin3'],'sapin',3.0,.48,1.02,Math.round(52*aire),4200,(x,y)=>b(x*.05+3,y*.05+1)>.38);place(['rocher0','rocher1','rocher2'],'roche',2.7,.3,.62,Math.round(9*aire),900,null,'libre');place(['arbre0','arbre1'],'arbre',2.2,.5,.95,Math.round(12*aire),1200);place('cloture','cloture',4.3,.6,.9,Math.round(4*aire)+1,900,(x,y)=>dansB(x,y)||dv(x,y)>9);place(['sapin3','sapin1'],'sapin',2.4,.30,.55,Math.round(48*aire),2600);
  /* les arrêts : le point de la voie le plus proche de chaque convive, hors des tunnels */
  const arrets=[];for(const o of objets)if(o.t==='a'){let m=1e9,s0=0;for(let i=0;i<B.n;i++){const s=i*B.T/B.n;if(tunnels.some(([a,c])=>(s>a-2&&s<c+2)||(s+B.T>a-2&&s+B.T<c+2)))continue;const d=Math.hypot(B.P[i][0]-o.x,B.P[i][1]-o.y);if(d<m){m=d;s0=s}}arrets.push({n:o.n,s:s0,o})}
  /* la grille : relief de la neige, lac, voie, sentiers */
  const nx=Math.ceil((F.long+2*MARGE)/PAS)+1,ny=Math.ceil((F.large+2*MARGE)/PAS)+1,x0=-(nx-1)*PAS/2,y0=-(ny-1)*PAS/2,N=nx*ny,H=new Float32Array(N),G=new Float32Array(N),V=new Float32Array(N),S=new Float32Array(N);
  const Ma=M.filter(m=>['maison','gare','marche','noel'].includes(m.t)&&!m.cache),Sn=[];for(const m of Ma){const p=[m.x-Math.sin(m.r)*m.q*.9,m.y+Math.cos(m.r)*m.q*.9];m.pas=p}for(let i=0;i<Ma.length;i++){let k=-1,d=34;for(let j=0;j<Ma.length;j++)if(j!==i&&(j<i||Ma[j].t!=='maison')){const q=Math.hypot(Ma[j].pas[0]-Ma[i].pas[0],Ma[j].pas[1]-Ma[i].pas[1]);if(q<d&&dansB(...Ma[i].pas)===dansB(...Ma[j].pas)){d=q;k=j}}if(k>=0)Sn.push([Ma[i].pas,Ma[k].pas])}const Sp=passage&&[[passage.x-passage.nx*11,passage.y-passage.ny*11],[passage.x+passage.nx*11,passage.y+passage.ny*11]];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=x0+i*PAS,y=y0+j*PAS,v=dv(x,y),l=dlac(x,y),o=dobj(x,y);let h=2.6*b(x*.055+20,y*.055)+1.5*b(x*.13,y*.13+50)+.5*b(x*.34+8,y*.34);
    const talus=Math.max(0,Math.min(1,(v-1.9)/2.6)),t2=talus*talus*(3-2*talus);h=h*t2+(1-t2)*.5+.55*Math.exp(-((v-3.6)**2)/1.6);const e=Math.max(0,Math.min(1,(-l+.2)/2.6));h=h*e*e*(3-2*e);h*=.35+.65*Math.max(0,Math.min(1,(o-.2)/2.4));let s=0;const w=(b(x*.3+5,y*.3)-.5)*2.2,w2=(b(x*.3,y*.3+31)-.5)*2.2;for(const[a,c]of Sn)s=Math.max(s,Math.max(0,1-seg(x+w,y+w2,a,c)/1.5));if(v<3.2||l>-.5)s=0;if(Sp)s=Math.max(s,Math.max(0,1-seg(x,y,...Sp)/2.4)*1.1);H[k]=h-s*.5;G[k]=l;V[k]=v;S[k]=s}
  const lis=(A,x,y)=>{x=Math.max(0,Math.min(nx-1.001,(x-x0)/PAS));y=Math.max(0,Math.min(ny-1.001,(y-y0)/PAS));const i=x|0,j=y|0,a=x-i,c=y-j,k=j*nx+i;return(A[k]*(1-a)+A[k+1]*a)*(1-c)+(A[k+nx]*(1-a)+A[k+nx+1]*a)*c};
  const st=gare?B.point(gare.s):B.P[0],op=B.point((gare?gare.s:0)+B.T/2);
  return{nx,ny,x0,y0,pas:PAS,larg:nx*PAS,haut:ny*PAS,grille:[H,G,V,S],objets,T:B.T,point:B.point,tunnels,arrets,gare,passage,lac:lac&&rl>3?{a:L1,b:L2,r:rl}:null,maisons:M.filter(m=>!m.cache),source:st,sortie:op,trace:B.P.filter((_,i)=>i%12===0).map(p=>[+p[0].toFixed(1),+p[1].toFixed(1)]),
    lacs:(x,y)=>lis(G,x,y),voie:(x,y)=>lis(V,x,y),libre:dobj,dedans:dansB,d:(x,y)=>dobj(x,y)}}
return{terrain,boucle,LARGE}})();
if(typeof module!=='undefined')module.exports=VOIE;
