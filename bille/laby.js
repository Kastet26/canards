/* La bille géante : fabrique des plateaux (labyrinthe, trous, repères, arrivée).
   Tout se mesure en cases : le plateau fait C cases de large sur R de haut, la bille a un rayon de 0,2 case.
   Un plateau est toujours vérifié avant d'être proposé : on s'assure qu'une bille peut aller du départ à l'arrivée
   sans tomber, en gardant une marge autour de chaque trou. */
const LABY=(()=>{
const W_MUR=.13,R_BILLE=.2,R_POT=.095,DX=[1,0,-1,0],DZ=[0,1,0,-1];
/* tirage reproductible (mulberry32) : même graine, même plateau */
function alea(g){let a=g>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* labyrinthe parfait creusé en profondeur ; « droit » = envie de continuer tout droit (longs couloirs, plus faciles à la bille) */
function grille(C,R,rnd,droit){
  const E=[...Array(R)].map(()=>Array(C).fill(false)),S=[...Array(R)].map(()=>Array(C).fill(false)),vu=[...Array(R)].map(()=>Array(C).fill(false));
  const c0=rnd()*C|0,r0=rnd()*R|0,pile=[[c0,r0,-1]];vu[r0][c0]=true;
  while(pile.length){const[c,r,d0]=pile[pile.length-1],L=[];
    for(let d=0;d<4;d++){const nc=c+DX[d],nr=r+DZ[d];if(nc>=0&&nc<C&&nr>=0&&nr<R&&!vu[nr][nc])L.push(d)}
    if(!L.length){pile.pop();continue}
    const d=L.includes(d0)&&rnd()<droit?d0:L[rnd()*L.length|0],nc=c+DX[d],nr=r+DZ[d];
    if(d===0)E[r][c]=true;else if(d===2)E[r][nc]=true;else if(d===1)S[r][c]=true;else S[nr][c]=true;
    vu[nr][nc]=true;pile.push([nc,nr,d])}
  return{C,R,E,S}}
const ouvert=(g,c,r,d)=>{if(d===0)return c<g.C-1&&g.E[r][c];if(d===2)return c>0&&g.E[r][c-1];if(d===1)return r<g.R-1&&g.S[r][c];return r>0&&g.S[r-1][c]};
function distances(g,c0,r0){const D=[...Array(g.R)].map(()=>Array(g.C).fill(-1)),P=[...Array(g.R)].map(()=>Array(g.C).fill(null)),f=[[c0,r0]];D[r0][c0]=0;
  for(let i=0;i<f.length;i++){const[c,r]=f[i];for(let d=0;d<4;d++)if(ouvert(g,c,r,d)){const nc=c+DX[d],nr=r+DZ[d];if(D[nr][nc]<0){D[nr][nc]=D[r][c]+1;P[nr][nc]=[c,r];f.push([nc,nr])}}}
  return{D,P}}
const issues=(g,c,r)=>[0,1,2,3].filter(d=>ouvert(g,c,r,d)).length;

/* distance d'un point à un segment */
function dSeg(px,pz,a){const vx=a.x2-a.x1,vz=a.z2-a.z1,l2=vx*vx+vz*vz,t=l2?Math.max(0,Math.min(1,((px-a.x1)*vx+(pz-a.z1)*vz)/l2)):0;return Math.hypot(px-a.x1-vx*t,pz-a.z1-vz*t)}

/* murs : on regroupe les traits de la grille en longues baguettes, avec un plot rond à chaque bout, coin ou croisement */
function murs(g,x0){const C=g.C,R=g.R,H=[...Array(R+1)].map(()=>Array(C).fill(false)),V=[...Array(R)].map(()=>Array(C+1).fill(false));
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){if(c<C-1&&!g.E[r][c])V[r][c+1]=true;if(r<R-1&&!g.S[r][c])H[r+1][c]=true}
  const h=(i,j)=>j>=0&&j<=R&&i>=0&&i<C&&H[j][i],v=(i,j)=>i>=0&&i<=C&&j>=0&&j<R&&V[j][i],bord=(i,j)=>i===0||i===C||j===0||j===R;
  /* un plot là où une baguette s'arrête ou tourne (jamais sur le cadre, qui est plus haut) */
  const plot=(i,j)=>{if(bord(i,j))return false;const o=h(i,j),e=h(i-1,j),s=v(i,j),n=v(i,j-1),k=o+e+s+n;return k>0&&!(k===2&&((o&&e)||(s&&n)))};
  const stop=(i,j)=>bord(i,j)||plot(i,j),M=[],P=[];
  for(let j=1;j<R;j++){let i=0;while(i<C){if(!H[j][i]){i++;continue}let k=i+1;while(k<C&&H[j][k]&&!stop(k,j))k++;M.push({x1:i+x0,z1:j,x2:k+x0,z2:j});i=k}}
  for(let i=1;i<C;i++){let j=0;while(j<R){if(!V[j][i]){j++;continue}let k=j+1;while(k<R&&V[k][i]&&!stop(i,k))k++;M.push({x1:i+x0,z1:j,x2:i+x0,z2:k});j=k}}
  for(let j=1;j<R;j++)for(let i=1;i<C;i++)if(plot(i,j))P.push({x:i+x0,z:j});
  return{M,P}}

/* réglages selon le niveau de la maison (0 bois, 1 bronze, 2 argent, 3 or) et le numéro du plateau (0 à 4) */
const RANGS=[{nom:'Bois',rt:.22,dens:1.5,trap:[0,0,0,1,1],g:3.3,billes:6,tps:1.25},{nom:'Bronze',rt:.235,dens:2.1,trap:[0,0,1,1,2],g:3.7,billes:5,tps:1.1},
  {nom:'Argent',rt:.25,dens:2.7,trap:[0,1,1,2,2],g:4.1,billes:5,tps:1},{nom:'Or',rt:.265,dens:3.3,trap:[0,1,2,2,3],g:4.5,billes:4,tps:.9}];

/* un essai de plateau ; rend null s'il ne convient pas (parcours trop court) */
function essai(o,rnd){const C=o.C,R=o.R,x0=o.x0||0,Cg=C-x0,rg=RANGS[o.rang],pl=o.plateau,g=grille(Cg,R,rnd,.62);
  /* départ dans un cul-de-sac, arrivée à la bonne distance (de préférence dans un autre cul-de-sac) */
  const culs=[];for(let r=0;r<R;r++)for(let c=0;c<Cg;c++)if(issues(g,c,r)===1)culs.push([c,r]);
  const cible=Math.min(o.long||Math.round((Cg*R)*(.3+.065*pl)),Cg*R-2);let best=null;
  for(let k=0;k<Math.min(culs.length,8);k++){const[c0,r0]=culs[rnd()*culs.length|0],{D,P}=distances(g,c0,r0);
    for(let r=0;r<R;r++)for(let c=0;c<Cg;c++){const d=D[r][c];if(d<4)continue;const cul=issues(g,c,r)===1,sc=-Math.abs(d-cible)+(cul?1.5:0)+rnd()*.5;if(!best||sc>best.sc)best={sc,c0,r0,c,r,P,d}}}
  if(!best||best.d<Math.min(cible-3,Cg+R-3))return null;
  const ch=[];for(let q=[best.c,best.r];q;q=best.P[q[1]][q[0]])ch.unshift(q);const L=ch.length,sur=new Set(ch.map(q=>q[0]+','+q[1]));
  const ctr=q=>({x:q[0]+x0+.5,z:q[1]+.5});
  /* repères : la bille repart du dernier repère franchi */
  const nRep=o.reperes!=null?o.reperes:L>=13?2:L>=8?1:0,iRep=[];for(let k=1;k<=nRep;k++)iRep.push(Math.round(L*k/(nRep+1)));
  /* emplacements possibles pour les trous */
  const cand=[],fin=(.5-W_MUR/2)-.015,occupe=i=>iRep.includes(i)||i<2||i>L-2;
  for(let i=2;i<L-1;i++){if(occupe(i))continue;const[c,r]=ch[i],a=ch[i-1],b=ch[i+1],dix=c-a[0],diz=r-a[1],dox=b[0]-c,doz=b[1]-r,mur=(ex,ez)=>!ouvert(g,c,r,ex===1?0:ex===-1?2:ez===1?1:3);
    if(dix===dox&&diz===doz){for(const s of[1,-1]){const nx=-diz*s,nz=dix*s;if(mur(nx,nz))cand.push({i,t:'bord',nx,nz})
        else if(!sur.has((c+nx)+','+(r+nz)))cand.push({i,t:'fausse',nx,nz})}
      if(mur(-diz,dix)&&mur(diz,-dix))cand.push({i,t:'trappe'})}
    else{const ox=dix-dox,oz=diz-doz;if(mur(ox,0)&&mur(0,oz))cand.push({i,t:'coin',nx:ox,nz:oz})}}
  for(let i=cand.length-1;i>0;i--){const j=rnd()*(i+1)|0;[cand[i],cand[j]]=[cand[j],cand[i]]}
  const nT=o.trous!=null?o.trous:Math.max(1,Math.round(rg.dens*L/10*(.7+.15*pl))),nTr=o.trappes!=null?o.trappes:rg.trap[pl],T=[],pris=[];
  const libre=(i,e)=>pris.every(j=>Math.abs(j-i)>=e);
  for(const q of cand){if(q.t!=='trappe'||T.filter(t=>t.trappe).length>=nTr||!libre(q.i,3))continue;const p=ctr(ch[q.i]);T.push({x:p.x,z:p.z,r:.3,i:q.i,t:'trappe',trappe:{per:6.5+rnd()*1.5,dec:rnd()*6}});pris.push(q.i)}
  let nf=0;for(const q of cand){if(T.filter(t=>!t.trappe).length>=nT)break;if(q.t==='trappe'||!libre(q.i,q.t==='fausse'?1:2))continue;if(q.t==='fausse'&&nf>=Math.ceil(nT/3))continue;
    const p=ctr(ch[q.i]),rt=rg.rt,k=q.t==='fausse'?.86:fin-rt;if(q.t==='fausse')nf++;T.push({x:p.x+q.nx*k,z:p.z+q.nz*k,r:rt,i:q.i,t:q.t,nx:q.nx,nz:q.nz});pris.push(q.i)}
  /* le tracé gravé : il passe au large des trous */
  const pts=ch.map((q,i)=>{const p=ctr(q);for(const t of T)if(t.i===i&&t.t!=='trappe'&&t.t!=='fausse'){p.x-=t.nx*.15;p.z-=t.nz*.15}return p});
  const m=murs(g,x0);if(x0)for(let j=0;j<R;j++)m.M.push({x1:x0,z1:j,x2:x0,z2:j+1});
  const niv={C,R,x0,rang:o.rang,plateau:pl,murs:m.M,plots:m.P,depart:pts[0],but:{x:pts[L-1].x,z:pts[L-1].z,r:.31},trous:T,reperes:iRep.map(i=>({x:pts[i].x,z:pts[i].z,i})),route:pts,L,g:rg.g};
  return niv}

/* vérification : une bille peut-elle aller du départ à l'arrivée en restant à « marge » du bord de chaque trou ? */
function passable(n,marge=.035){const pas=.04,NX=Math.round(n.C/pas),NZ=Math.round(n.R/pas),ok=new Uint8Array(NX*NZ),rm=R_BILLE+W_MUR/2+.012,rp=R_BILLE+R_POT+.012,trous=n.trous.filter(t=>!t.trappe);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=(i+.5)*pas,z=(j+.5)*pas;let v=x>=(n.x0||0)+rm&&x<=n.C-rm&&z>=rm&&z<=n.R-rm;
    if(v)for(const t of trous)if(Math.hypot(x-t.x,z-t.z)<t.r+marge){v=false;break}
    if(v)for(const a of n.murs)if(Math.abs(x-(a.x1+a.x2)/2)<1.6&&Math.abs(z-(a.z1+a.z2)/2)<(Math.abs(a.z2-a.z1)+Math.abs(a.x2-a.x1))/2+.6&&dSeg(x,z,a)<rm){v=false;break}
    if(v)for(const p of n.plots)if(Math.hypot(x-p.x,z-p.z)<rp){v=false;break}
    ok[j*NX+i]=v?1:0}
  const id=(x,z)=>Math.floor(z/pas)*NX+Math.floor(x/pas),s=id(n.depart.x,n.depart.z),b=id(n.but.x,n.but.z);if(!ok[s])return false;const f=[s];ok[s]=2;
  for(let k=0;k<f.length;k++){const q=f[k];if(q===b)return true;const i=q%NX,j=(q-i)/NX;
    if(i>0&&ok[q-1]===1){ok[q-1]=2;f.push(q-1)}if(i<NX-1&&ok[q+1]===1){ok[q+1]=2;f.push(q+1)}if(j>0&&ok[q-NX]===1){ok[q-NX]=2;f.push(q-NX)}if(j<NZ-1&&ok[q+NX]===1){ok[q+NX]=2;f.push(q+NX)}}
  return false}

/* le plateau demandé : on réessaie avec la graine suivante tant qu'il n'est pas bon ; au besoin on retire des trous */
function genere(o){let graine=(o.graine||Math.random()*1e9)|0;
  for(let k=0;k<60;k++){const rnd=alea(graine+k*7919),n=essai(o,rnd);if(!n)continue;
    while(!passable(n)&&n.trous.some(t=>!t.trappe)){let pire=-1,sc=-1;n.trous.forEach((t,i)=>{if(!t.trappe&&t.r>sc){sc=t.r;pire=i}});
      /* on retire d'abord le trou qui gêne : celui dont l'absence rend le plateau passable */
      let ote=-1;for(let i=0;i<n.trous.length&&ote<0;i++){if(n.trous[i].trappe)continue;const m={...n,trous:n.trous.filter((_,j)=>j!==i)};if(passable(m))ote=i}
      n.trous.splice(ote>=0?ote:pire,1)}
    if(passable(n)){n.graine=graine+k*7919;return n}}
  return null}

/* taille du plateau selon la place disponible : des cases carrées, cinq sur le petit côté */
function taille(aw,ah){if(aw>=ah){const k=ah/(5+.4);return{C:Math.max(5,Math.min(14,Math.floor(aw/k-.4+1e-6))),R:5}}const k=aw/(5+.4);return{C:5,R:Math.max(5,Math.min(9,Math.floor(ah/k-.4+1e-6)))}}
return{genere,taille,passable,alea,dSeg,RANGS,W_MUR,R_BILLE,R_POT}})();
if(typeof module!=='undefined')module.exports=LABY;
