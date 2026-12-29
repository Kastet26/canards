/* La nappe vivante : la table et ce qui est posé dessus. Tout est en centimètres, le centre de la table est (0,0), x suit la longueur.
   TABLE.forme(...)      la table : un rectangle aux bouts arrondis. Ronde de 120 : long=large=120, coin=60. Avec deux rallonges : long=189, large=120, coin=60.
   TABLE.places(n)       n couverts répartis tout autour, chacun avec son assiette et son verre
   TABLE.terrain(objets) la rivière qui passe entre les objets : rend les grilles (rive, courant, écume…) lues par rendu.js et vie.js
   Un objet : {t:'a' assiette | 'v' verre | 'p' plat, x, y, r (rayon), n (numéro du convive)} */
'use strict';
const TABLE=(()=>{
const F={long:189,large:120,coin:60};
/* distance au bord de la table : négative à l'intérieur */
function bord(x,y){const a=F.long/2-F.coin,b=F.large/2-F.coin,u=Math.abs(x)-a,v=Math.abs(y)-b;return Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0)-F.coin}
function forme(long,large,coin){F.long=long;F.large=large;F.coin=Math.max(.5,Math.min(coin,long/2,large/2));return F}
/* le tour de la table, rentré de i cm : point à la distance s depuis l'extrémité droite, dans le sens des aiguilles d'une montre vue à l'écran (y vers le bas) */
function tour(i){const r=Math.max(F.coin-i,.01),a=F.long/2-i-r,b=F.large/2-i-r,q=Math.PI/2*r,L=[[b,'d'],[q,'c'],[2*a,'l'],[q,'c'],[2*b,'d'],[q,'c'],[2*a,'l'],[q,'c'],[b,'d']],T=4*q+4*a+4*b;
  return{T,point(s){s=((s%T)+T)%T;let k=0;while(k<8&&s>L[k][0]){s-=L[k][0];k++}
    const A=(cx,cy,t0)=>{const t=t0+s/r;return[cx+r*Math.cos(t),cy+r*Math.sin(t)]};
    switch(k){case 0:return[a+r,s];case 1:return A(a,b,0);case 2:return[a-s,b+r];case 3:return A(-a,b,Math.PI/2);case 4:return[-a-r,b-s];case 5:return A(-a,-b,Math.PI);case 6:return[-a+s,-b-r];case 7:return A(a,-b,Math.PI*1.5);default:return[a+r,-b+s]}}}}
/* vers l'intérieur de la table, au point donné */
function dedans(x,y){const e=.5,gx=bord(x+e,y)-bord(x-e,y),gy=bord(x,y+e)-bord(x,y-e),l=Math.hypot(gx,gy)||1;return[-gx/l,-gy/l]}
function places(n,o={}){const ra=o.assiette||13.5,rv=o.verre||4,T=tour(ra+(o.marge??2.5)),L=[];
  for(let k=0;k<n;k++){const[x,y]=T.point((k+.5)*T.T/n),[ix,iy]=dedans(x,y),d=ra+rv+2.2,c=Math.cos(.62),s=Math.sin(.62); // le verre : devant, à droite du convive
    const dx=-iy,dy=ix; // sa droite quand il regarde le centre (y vers le bas)
    L.push({t:'a',x,y,r:ra,n:k+1});L.push({t:'v',x:x+(ix*c+dx*s)*d,y:y+(iy*c+dy*s)*d,r:rv,n:k+1})}
  for(let k=0;k<(o.plats||0);k++){const m=o.plats,p=(k-(m-1)/2)*Math.min(36,(F.long-70)/Math.max(1,m));L.push({t:'p',x:p,y:0,r:o.plat||13})}
  return L.map(q=>({...q,x:+q.x.toFixed(1),y:+q.y.toFixed(1)}))}

/* un bruit doux, toujours le même */
const h2=(i,j)=>{let n=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295};
function bruit(x,y){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b}
const mini=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};

const PAS=.75,MARGE=4;
function terrain(objets){
  const nx=Math.ceil((F.long+2*MARGE)/PAS)+1,ny=Math.ceil((F.large+2*MARGE)/PAS)+1,x0=-(nx-1)*PAS/2,y0=-(ny-1)*PAS/2,N=nx*ny;
  const rive=new Float32Array(N),obst=new Float32Array(N),vx=new Float32Array(N),vy=new Float32Array(N),ecume=new Float32Array(N);
  const terre=objets.filter(o=>o.t!=='v'),verres=objets.filter(o=>o.t==='v');
  /* la source et la sortie : deux trous du tour, loin des assiettes et loin l'un de l'autre */
  const T=tour(0),K=72,C=[];for(let k=0;k<K;k++){const[x,y]=T.point(k*T.T/K);let d=30;for(const o of objets)d=Math.min(d,Math.hypot(o.x-x,o.y-y)-o.r);C.push([x,y,d])}
  let mieux=-1e9,S=C[36],E=C[0];for(let i=0;i<K;i++)for(let j=0;j<K;j++){if(i===j)continue;const a=C[i],b=C[j],s=Math.min(a[2],14)*1.0+Math.min(b[2],14)*1.0+Math.hypot(a[0]-b[0],a[1]-b[1])*.42+(b[0]-a[0])*.05;if(s>mieux){mieux=s;S=a;E=b}}
  const large=q=>Math.max(3.2,Math.min(8.5,q[2]-1.6)),seg=q=>{const[ix,iy]=dedans(q[0],q[1]);return[q[0]-ix*12,q[1]-iy*12,q[0]+ix*15,q[1]+iy*15,large(q)]},G=[seg(S),seg(E)];
  const dseg=(g,x,y)=>{const ux=g[2]-g[0],uy=g[3]-g[1],t=Math.max(0,Math.min(1,((x-g[0])*ux+(y-g[1])*uy)/(ux*ux+uy*uy)));return Math.hypot(x-g[0]-ux*t,y-g[1]-uy*t)};
  /* l'espace libre autour de chaque assiette : la berge s'amincit quand les couverts sont serrés */
  for(const o of terre){let d=99;for(const q of objets)if(q!==o)d=Math.min(d,Math.hypot(q.x-o.x,q.y-o.y)-q.r-o.r);o.berge=Math.max(.7,Math.min(2.4,d*.22))}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=x0+i*PAS,y=y0+j*PAS,b=bord(x,y),n1=bruit(x*.09+40,y*.09+7),n2=bruit(x*.31+3,y*.31+90)-.5;
    let d=-b-(1.6+4.2*n1+n2*1.4);for(const g of G)d=Math.max(d,g[4]+n2*1.6-dseg(g,x,y));
    for(const o of terre)d=mini(d,Math.hypot(x-o.x,y-o.y)-o.r-o.berge-(n1-.5)*1.4-n2*.8,3.2);
    let e=d;for(const o of verres)e=Math.min(e,Math.hypot(x-o.x,y-o.y)-o.r-1.9);
    rive[k]=d;obst[k]=e}
  /* le courant : l'eau pousse de la source vers la sortie et contourne tout ce qui est posé (∇·(k∇φ)=0, sur-relaxation) */
  const c=new Float32Array(N),p=new Float32Array(N),fixe=new Uint8Array(N),L=Math.hypot(E[0]-S[0],E[1]-S[1])||1;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,x=x0+i*PAS,y=y0+j*PAS,b=bord(x,y);c[k]=obst[k]>0?1:.0008;p[k]=.5-((x-S[0])*(E[0]-S[0])+(y-S[1])*(E[1]-S[1]))/L/L+.5;p[k]=Math.max(0,Math.min(1,p[k]));
    if(b>.4){const s=Math.hypot(x-S[0],y-S[1])<large(S)+3,e=Math.hypot(x-E[0],y-E[1])<large(E)+3;if(s||e){fixe[k]=1;p[k]=s?1:0;c[k]=1}else c[k]=.0002}}
  const w=2/(1+Math.PI/Math.max(nx,ny)),cd=new Float32Array(N),cb=new Float32Array(N);for(let k=0;k<N;k++){cd[k]=k%nx<nx-1?2*c[k]*c[k+1]/(c[k]+c[k+1]):0;cb[k]=k+nx<N?2*c[k]*c[k+nx]/(c[k]+c[k+nx]):0}
  for(let it=0;it<340;it++)for(let r=0;r<2;r++)for(let j=1;j<ny-1;j++)for(let i=1+((j+r)&1);i<nx-1;i+=2){const k=j*nx+i;if(fixe[k])continue;const a=cd[k-1],b=cd[k],e=cb[k-nx],f=cb[k],s=a+b+e+f;p[k]+=w*((a*p[k-1]+b*p[k+1]+e*p[k-nx]+f*p[k+nx])/s-p[k])}
  const V=[];for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(obst[k]<=-1.2)continue;vx[k]=(p[k-1]-p[k+1])/(2*PAS);vy[k]=(p[k-nx]-p[k+nx])/(2*PAS);if(obst[k]>2)V.push(Math.hypot(vx[k],vy[k]))}
  V.sort((a,b)=>a-b);const ref=V[Math.floor(V.length*.72)]||1;
  for(let k=0;k<N;k++){const v=Math.hypot(vx[k],vy[k])/ref;if(!v)continue;const m=8.5*v/Math.pow(1+Math.pow(v/1.9,2),.5),z=m/(v*ref)*Math.min(1,Math.max(0,(obst[k]+1)/1.8));vx[k]*=z;vy[k]*=z} // cm par seconde
  /* l'écume : naît où l'eau vive bute sur une pierre ou la rive, puis descend le courant */
  const src=new Float32Array(N);for(let k=nx;k<N-nx;k++){const v=Math.hypot(vx[k],vy[k]);if(obst[k]<0)continue;src[k]=Math.exp(-obst[k]/.8)*Math.min(1,Math.max(0,(v-4)/9))}
  const lis=(A,x,y)=>{x=Math.max(0,Math.min(nx-1.001,x));y=Math.max(0,Math.min(ny-1.001,y));const i=x|0,j=y|0,a=x-i,b=y-j,k=j*nx+i;return(A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+nx]*(1-a)+A[k+nx+1]*a)*b};
  let A=src.slice(),B=ecume;for(let it=0;it<26;it++){for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;B[k]=Math.max(src[k],obst[k]<-.5?0:lis(A,i-vx[k]*.14/PAS,j-vy[k]*.14/PAS)*.93)}[A,B]=[B,A]}
  const X=x=>(x-x0)/PAS,Y=y=>(y-y0)/PAS;
  return{nx,ny,x0,y0,pas:PAS,rive,obst,vx,vy,ecume:A,source:S,sortie:E,objets,
    larg:nx*PAS,haut:ny*PAS,d:(x,y)=>lis(obst,X(x),Y(y)),dr:(x,y)=>lis(rive,X(x),Y(y)),v:(x,y)=>[lis(vx,X(x),Y(y)),lis(vy,X(x),Y(y))],
    pente(x,y){const e=.8,a=this.d(x+e,y)-this.d(x-e,y),b=this.d(x,y+e)-this.d(x,y-e),l=Math.hypot(a,b)||1;return[a/l,b/l]}}}

/* ----- caler l'image : quatre points du bord de la table (gauche, haut, droite, bas) et leur place dans l'image (fractions) -----
   rend la matrice (9 nombres, par lignes) : table en cm -> image */
function matrice(P,Q){const A=[];P.forEach(([x,y],i)=>{const[u,v]=Q[i];A.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])});
  for(let c=0;c<8;c++){let m=c;for(let r=c;r<8;r++)if(Math.abs(A[r][c])>Math.abs(A[m][c]))m=r;[A[c],A[m]]=[A[m],A[c]];const d=A[c][c]||1e-12;for(let r=0;r<8;r++)if(r!==c){const f=A[r][c]/d;for(let k=c;k<9;k++)A[r][k]-=f*A[c][k]}}
  return[...A.map((l,i)=>l[8]/(l[i]||1e-12)),1]}
const inverse=m=>{const[a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=a*A+b*B+c*C||1e-12;return[A,c*h-b*i,b*f-c*e,B,a*i-c*g,c*d-a*f,C,b*g-a*h,a*e-b*d].map(v=>v/D)};
const passe=(m,x,y)=>{const w=m[6]*x+m[7]*y+m[8];return[(m[0]*x+m[1]*y+m[2])/w,(m[3]*x+m[4]*y+m[5])/w]};
const reperes=()=>[[-F.long/2,0],[0,-F.large/2],[F.long/2,0],[0,F.large/2]];
/* le réglage de départ : la table entière au milieu de l'image */
function plein(W,H,marge=.04){const k=Math.min(W*(1-2*marge)/F.long,H*(1-2*marge)/F.large);return reperes().map(([x,y])=>[.5+x*k/W,.5+y*k/H])}
return{F,forme,bord,tour,dedans,places,terrain,bruit,hasard:h2,matrice,inverse,passe,reperes,plein}})();
if(typeof module!=='undefined')module.exports=TABLE;
