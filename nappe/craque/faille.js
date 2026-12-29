/* La table qui craque : le dessin des fissures. Le bois est découpé en éclats (allongés dans le sens des fibres, aux bords déchirés), sauf un îlot sous chaque assiette, chaque verre et le bord de la table.
   FAILLE.terrain(objets, {graine, casse, ox, oy}) rend la grille lue par sol.js et vie.js, et la liste des morceaux :
     grille[0] tombe : l'instant (0..1) où ce point s'ouvre ; 2 = jamais     grille[1] arete : distance à la fissure la plus proche, en cm
     grille[2] fend  : l'instant (0..1) où la fissure arrive ici            grille[3] vide : distance à la roche qui reste (négative dedans)
   Quand « ouv » passe l'instant d'un morceau, il se détache ; quand il redescend, le morceau revient : la même grille sert à casser et à réparer. */
'use strict';
const FAILLE=(()=>{
const PAS=.3,MARGE=8;let graine=1;
const alea=g=>()=>{g=(g+0x6D2B79F5)|0;let t=Math.imul(g^g>>>15,1|g);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function bruit(g){const r=alea(g),P=new Float32Array(65536).map(()=>r()*2-1);return(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),k=(p,q)=>P[(p&255)+((q&255)<<8)];return(k(i,j)*(1-a)+k(i+1,j)*a)*(1-b)+(k(i,j+1)*(1-a)+k(i+1,j+1)*a)*b}}
/* distance exacte à l'ensemble des points vrais (Felzenszwalb), en cases */
function distance(M,nx,ny){const D=new Float32Array(nx*ny).fill(1e9),n=Math.max(nx,ny),f=new Float64Array(n),d=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);for(let k=0;k<D.length;k++)if(M[k])D[k]=0;
  const une=(o,s,m)=>{for(let q=0;q<m;q++)f[q]=D[o+q*s];let k=0;v[0]=0;z[0]=-1e20;z[1]=1e20;for(let q=1;q<m;q++){let s_;for(;;){const p=v[k];s_=((f[q]+q*q)-(f[p]+p*p))/(2*q-2*p);if(s_<=z[k]&&k>0)k--;else break}k++;v[k]=q;z[k]=s_;z[k+1]=1e20}k=0;for(let q=0;q<m;q++){while(z[k+1]<q)k++;const e=q-v[k];d[q]=e*e+f[v[k]]}for(let q=0;q<m;q++)D[o+q*s]=d[q]};
  for(let i=0;i<nx;i++)une(i,nx,ny);for(let j=0;j<ny;j++)une(j*nx,1,nx);for(let k=0;k<D.length;k++)D[k]=Math.sqrt(D[k]);return D}
function terrain(objets,o={}){const g=o.graine??(graine=(graine*16807+11)%2147483647),r=alea(g),casse=o.casse??1,F=TABLE.F,larg=F.long+2*MARGE,haut=F.large+2*MARGE,nx=Math.round(larg/PAS),ny=Math.round(haut/PAS),x0=-nx*PAS/2+PAS/2,y0=-ny*PAS/2+PAS/2,n1=bruit(g+1),n2=bruit(g+2),n3=bruit(g+3),AX=1.5;
  const libre=(x,y)=>{let m=99;for(const q of objets)m=Math.min(m,Math.hypot(q.x-x,q.y-y)-q.r);return m};
  /* les graines des éclats */
  const S=[],dm=Math.max(6.5,Math.min(10.5,Math.sqrt(F.long*F.large)/14));for(let k=0;k<5000&&S.length<200;k++){const x=(r()-.5)*F.long,y=(r()-.5)*F.large,l=libre(x,y);if(TABLE.bord(x,y)>-3.5||l<2.2)continue;const e=dm*(l<7?.72:1);if(S.every(s=>Math.hypot((s.x-x)/AX,s.y-y)>e*(.8+.2*s.a)))S.push({x,y,a:r(),k:S.length})}
  if(!S.length)S.push({x:0,y:0,a:.5,k:0});
  /* le point de départ : l'éclat le plus proche du doigt, ou un éclat bien dégagé vers le milieu */
  let O=S[0],mv=-1e9;for(const s of S){const v=o.ox!==undefined?-Math.hypot(s.x-o.ox,s.y-o.oy):Math.min(9,libre(s.x,s.y))-Math.hypot(s.x/F.long,s.y/F.large)*22+r()*5;if(v>mv){mv=v;O=s}}
  let dx=1;for(const s of S)dx=Math.max(dx,Math.hypot(s.x-O.x,s.y-O.y));
  for(const s of S){const d=Math.hypot(s.x-O.x,s.y-O.y)/dx,b=-TABLE.bord(s.x,s.y);const m=Math.min(1,Math.max(0,(Math.hypot(s.x*F.large/F.long,s.y)-F.large*.16)/(F.large*.16)));s.fixe=s!==O&&r()<(casse===2?.04:.24+.26*Math.max(0,1-b/14))*m;s.t=s.fixe?2:s===O?.02:Math.min(.97,.05+.72*Math.pow(d,.85)+.20*r())}
  const cx=8,CX=Math.ceil(larg/cx)+4,CY=Math.ceil(haut/cx)+4,B=[...Array(CX*CY)].map(()=>[]);for(const s of S)for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){const a=Math.floor((s.x+larg/2)/cx)+2+i,b=Math.floor((s.y+haut/2)/cx)+2+j;if(a>=0&&b>=0&&a<CX&&b<CY)B[b*CX+a].push(s)}
  const N=nx*ny,T=new Float32Array(N),A=new Float32Array(N),W=new Float32Array(N),qui=new Int16Array(N).fill(-1),dur=new Uint8Array(N);
  /* les fibres : chaque brin de bois casse un peu plus loin que son voisin, d'où des bords déchirés */
  const brins=new Float32Array(ny);for(let j=0;j<ny;j++){const y=y0+j*PAS;brins[j]=n1(7.3,y*1.9)*1.0+n1(31.7,y*.7)*1.1}
  for(let j=0;j<ny;j++){const y=y0+j*PAS;for(let i=0;i<nx;i++){const x=x0+i*PAS,k=j*nx+i,w=n2(x*.11,y*.16),px=x+brins[j]*(1+.8*n3(x*.09,y*.05))+w*1.5,py=y+n3(x*.16,y*.10)*1.6+n2(x*.7,y*.5)*.28;
    let a=null,b=null,da=1e9,db=1e9;for(const s of B[Math.max(0,Math.min(CY-1,Math.floor((y+haut/2)/cx)+2))*CX+Math.max(0,Math.min(CX-1,Math.floor((x+larg/2)/cx)+2))]){const u=(s.x-px)/AX,v=s.y-py,d=u*u+v*v;if(d<da){b=a;db=da;a=s;da=d}else if(d<db){b=s;db=d}}
    let e=99,t=2;if(a){t=a.t;if(b){e=(db-da)/(2*Math.hypot((a.x-b.x)/AX,a.y-b.y)+.01);t=(t+b.t)/2+(t-b.t)/2*Math.min(1,e/.3)}}
    const sol=Math.min(libre(x,y)-1.15-.45*n2(x*.45,y*.45)-.25*n1(x*1.7,y*1.7),-TABLE.bord(x,y)-1.9-.9*n3(x*.3+9,y*.3)); /* l'îlot des couverts et le bord de la table */
    if(sol<.15){t+=(2-t)*Math.min(1,(.15-sol)/.3)}if(sol<0||!a||a.fixe)dur[k]=1;else qui[k]=a.k;
    if(TABLE.bord(x,y)<-.6)e=Math.min(e,Math.abs(sol)*1.1+.02);if(b&&a.fixe&&b.fixe)e+=.10;
    T[k]=t;A[k]=e;W[k]=Math.min(1,Math.max(0,Math.hypot(x-O.x,y-O.y)/dx*.86+.07*n2(x*.05+3,y*.05)+.05*n1(x*.3,y*.3)))}}
  const d1=distance(dur,nx,ny),inv=dur.map(v=>1-v),d2=distance(inv,nx,ny),V=new Float32Array(N);for(let k=0;k<N;k++)V[k]=Math.max(-12,Math.min(24,(d1[k]-d2[k])*PAS));
  /* les morceaux : leur centre et leur contour */
  const C=S.map(()=>({n:0,x:0,y:0}));for(let k=0;k<N;k++)if(qui[k]>=0){const c=C[qui[k]];c.n++;c.x+=k%nx;c.y+=k/nx|0}
  const at=(x,y)=>{const i=Math.round((x-x0)/PAS),j=Math.round((y-y0)/PAS);return i<0||j<0||i>=nx||j>=ny?-1:j*nx+i},morceaux=[];
  for(const s of S){const c=C[s.k];if(c.n*PAS*PAS<3)continue;let x=x0+c.x/c.n*PAS,y=y0+c.y/c.n*PAS;if(qui[at(x,y)]!==s.k){x=s.x;y=s.y;if(qui[at(x,y)]!==s.k)continue}
    const P=[];for(let i=0;i<48;i++){const a=i*Math.PI/24,u=Math.cos(a),v=Math.sin(a);let d=.2;while(d<40&&qui[at(x+u*d,y+v*d)]===s.k)d+=.15;P.push([u*d,v*d])}morceaux.push({x,y,P,t:s.t,aire:c.n*PAS*PAS,k:s.k})}
  morceaux.sort((a,b)=>a.t-b.t);let ouvrable=0,dansTable=0;for(let k=0;k<N;k++){if(TABLE.bord(x0+k%nx*PAS,y0+(k/nx|0)*PAS)<0){dansTable++;if(!dur[k])ouvrable++}}
  const lit=(q,x,y,h=0)=>{const k=at(x,y);return k<0?h:q[k]};
  return{nx,ny,x0,y0,pas:PAS,larg:nx*PAS,haut:ny*PAS,grille:[T,A,W,V],objets,morceaux,O:[O.x,O.y],part:ouvrable/dansTable,graine:g,casse,tombe:(x,y)=>lit(T,x,y,2),vide:(x,y)=>lit(V,x,y,-9),libre,source:[-F.long*.42,F.large*.06],sortie:[F.long*.42,-F.large*.06]}}
return{terrain,alea}})();
