/* Banc du tirage des affaires, sous Node : node outils/tirage.cjs [n]
   Vérifie que les faits désignent un seul suspect, que deux faits ne suffisent jamais, et que les pistes ne se gênent pas. */
const C=require('../commun.js'),N=+process.argv[2]||5000;let min=9,max=0,faux=0,deux=0,nf={},types={},proche=9;
for(let n=0;n<N;n++){const A=C.tire();if(A.pistes.length!==6)throw new Error('pas 6 pistes');
  const F=A.pistes.filter(p=>!p.dud),r=C.restants(A,A.pistes);if(r.length!==1||r[0]!==A.coupable)faux++;
  nf[F.length]=(nf[F.length]||0)+1;for(const p of A.pistes)types[p.type]=(types[p.type]||0)+1;
  /* par sorte de fait (deux pistes peuvent dire le même fait) */
  const parTrait=[...new Set(F.map(p=>C.TYPES[p.type].trait))].map(t=>F.find(p=>C.TYPES[p.type].trait===t));
  for(let i=0;i<parTrait.length;i++)for(let j=i+1;j<parTrait.length;j++)if(C.restants(A,[parTrait[i],parTrait[j]]).length<2)deux++;
  for(const p of parTrait){const k=C.restants(A,[p]).length;min=Math.min(min,k);max=Math.max(max,k)}
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)proche=Math.min(proche,Math.hypot(A.pistes[i].x-A.pistes[j].x,A.pistes[i].y-A.pistes[j].y));
  for(const p of A.pistes){if(Math.abs(p.x)>C.LX+.3||Math.abs(p.y)>C.LY+.3)throw new Error('piste hors de la pièce '+p.type+' '+p.lieu);C.fait(p.type,p.val,p.dud);C.recit(p)}}
console.log(N+' affaires : coupable mal désigné '+faux+', paires de faits suffisantes '+deux+', suspects laissés par un fait '+min+' à '+max+', faits utiles',nf,'pistes les plus proches '+proche.toFixed(2)+' m');console.log(types);
const A=C.tire();console.log(A.pistes.map(p=>p.type+(p.dud?'*':'')+' @'+(p.lieu||'pas '+p.k)+' → '+C.fait(p.type,p.val,p.dud).v).join('\n'));for(const p of A.pistes)console.log(' ·',C.recit(p));
if(faux||deux)process.exit(1);
