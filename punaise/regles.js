/* Le défi Geopix : les règles, en calcul pur (aucun affichage), pour l'écran et pour les bancs d'essai.
   Une question vient de france/questions.js ou d'europe/questions.js : un lieu (un point), un fleuve (un tracé) ou une zone (un contour).
   Toutes les positions sont des x, y de 0 à 1 dans le carré de la carte. Le barème est le même pour tout le monde :
   100 points « dans le mille », puis les points fondent avec la distance ; le plus près de tous prend un bonus. */
(function(racine){
'use strict';
/* [rayon du « dans le mille » en km, distance en km qui divise les points par 2,7] pour chaque carte et chaque sorte de réponse.
   Un fleuve ou une zone n'ont pas de centre : on mesure jusqu'au tracé, ou jusqu'au bord de la zone (dedans : 100 points). */
const BAREMES={
  france:{lieu:[15,110],fleuve:[8,80],zone:[0,70]},
  europe:{lieu:[50,380],fleuve:[30,280],zone:[0,240]}};
/* qui joue : niveau des questions de chaque manche, et largeur du barème (plus large pour les enfants, plus serré pour les experts) */
const PUBLICS={e:{nom:'Enfants',k:1.35,niv:[1,1,2]},f:{nom:'Famille',k:1,niv:[1,2,3]},x:{nom:'Experts',k:.7,niv:[2,3,3]}};
const BONUS=20,MAX=100;

const paires=f=>{const p=[];for(let i=0;i<f.length;i+=2)p.push([f[i],f[i+1]]);return p};
/* distance d'un point à un segment, et le point du segment le plus proche */
function versSegment(x,y,a,b){const vx=b[0]-a[0],vy=b[1]-a[1],l=vx*vx+vy*vy,t=l?Math.min(1,Math.max(0,((x-a[0])*vx+(y-a[1])*vy)/l)):0,qx=a[0]+vx*t,qy=a[1]+vy*t;return[Math.hypot(x-qx,y-qy),qx,qy]}
function versLigne(x,y,pts,ferme){let m=[Infinity,0,0];const n=pts.length;for(let i=ferme?0:1;i<n;i++){const s=versSegment(x,y,pts[(i+n-1)%n],pts[i]);if(s[0]<m[0])m=s}return m}
function dedans(x,y,an){let c=false;for(let i=0,j=an.length-1;i<an.length;j=i++){const a=an[i],b=an[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}

/* l'écart entre une punaise et la réponse : {d : distance en unités de carte, pr : le point de la réponse le plus proche, dedans}.
   TR = les tracés de la carte (TRACES). Une zone peut avoir plusieurs morceaux (des îles) : être dans l'un d'eux suffit. */
function ecart(q,TR,x,y){
  if(q.type==='fleuve'){const m=versLigne(x,y,paires(TR.fleuves[q.fleuve]),false);return{d:m[0],pr:[m[1],m[2]],dedans:false}}
  if(q.type==='zone'){const an=TR.zones[q.zone].map(paires);let m=[Infinity,0,0];
    for(const a of an){if(dedans(x,y,a))return{d:0,pr:[x,y],dedans:true};const s=versLigne(x,y,a,true);if(s[0]<m[0])m=s}
    return{d:m[0],pr:[m[1],m[2]],dedans:false}}
  return{d:Math.hypot(x-q.x,y-q.y),pr:[q.x,q.y],dedans:false}}
/* les points pour une distance en kilomètres. k = largeur du barème (PUBLICS) */
function points(carte,type,km,k){const[d0,D]=BAREMES[carte][type]||BAREMES[carte].lieu,r=d0*(k||1);if(km<=r)return MAX;return Math.max(0,Math.round(MAX*Math.exp(-(km-r)/(D*(k||1)))))}
/* la distance à laquelle il reste n points (pour dessiner les cercles du barème) */
function rayon(carte,type,n,k){const[d0,D]=BAREMES[carte][type]||BAREMES[carte].lieu;return d0*(k||1)+D*(k||1)*Math.log(MAX/n)}

/* Le classement d'une question. poses = [{id, x, y}] (les joueurs qui ont posé une punaise), km = côté de la carte en kilomètres,
   mult = 2 pour la question qui compte double, jokers = ensemble des joueurs qui ont joué leur « ×2 ».
   Rend, du plus près au plus loin : {id, km, pts (barème), bonus, total, mille, dedans, pr}. Le bonus va au plus près (à tous en cas d'égalité),
   s'il y a au moins deux punaises et que sa punaise rapporte quelque chose. */
function classe(q,TR,carte,km,k,poses,mult,jokers){
  const L=poses.map(p=>{const e=ecart(q,TR,p.x,p.y),d=e.d*km,pts=points(carte,q.type,d,k);return{id:p.id,x:p.x,y:p.y,km:d,pts,mille:pts>=MAX,dedans:e.dedans,pr:e.pr,bonus:0}});
  L.sort((a,b)=>a.km-b.km);
  if(L.length>1&&L[0].pts>0){const d0=L[0].km;for(const r of L)if(r.km-d0<.5)r.bonus=BONUS}
  for(const r of L){r.x2=!!(jokers&&jokers.has(r.id));r.total=(r.pts+r.bonus)*(mult||1)*(r.x2?2:1)}
  return L}

/* une ligne allégée (Douglas-Peucker) : les contours envoyés aux téléphones pour dessiner la réponse */
function allege(pts,tol){if(pts.length<3)return pts.slice();const garde=new Uint8Array(pts.length);garde[0]=garde[pts.length-1]=1;const pile=[[0,pts.length-1]];
  while(pile.length){const[a,b]=pile.pop();let m=0,im=-1;for(let i=a+1;i<b;i++){const d=versSegment(pts[i][0],pts[i][1],pts[a],pts[b])[0];if(d>m){m=d;im=i}}if(im>0&&m>tol){garde[im]=1;pile.push([a,im],[im,b])}}
  return pts.filter((_,i)=>garde[i])}
const plat=pts=>{const o=[];for(const p of pts)o.push(+p[0].toFixed(4),+p[1].toFixed(4));return o};
/* la forme de la réponse pour un téléphone : rien pour un lieu, {l:[x,y,…]} pour un fleuve, {z:[[x,y,…],…]} pour une zone (ses plus grands morceaux) */
function forme(q,TR){
  if(q.type==='fleuve'){let tol=.0015,p;do{p=allege(paires(TR.fleuves[q.fleuve]),tol);tol*=1.5}while(p.length>90);return{l:plat(p)}}
  if(q.type==='zone'){const boite=a=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of a){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}return(x1-x0)*(y1-y0)};
    const an=TR.zones[q.zone].map(paires).sort((a,b)=>boite(b)-boite(a)).slice(0,5);let tol=.0015,z;do{z=an.map(a=>allege(a,tol)).filter(a=>a.length>2);tol*=1.5}while(z.reduce((s,a)=>s+a.length,0)>150);return{z:z.map(plat)}}
  return null}
/* le point qui représente la réponse : le lieu, le milieu du fleuve, le centre du plus grand morceau de la zone */
function foyer(q,TR){
  if(q.type==='fleuve'){const p=paires(TR.fleuves[q.fleuve]);let l=0;const cum=[0];for(let i=1;i<p.length;i++)cum.push(l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
    let i=1;while(i<p.length-1&&cum[i]<l/2)i++;const t=(l/2-cum[i-1])/((cum[i]-cum[i-1])||1);return[p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t]}
  if(q.type==='zone'){const p=paires(TR.zones[q.zone][0]);let A=0,x=0,y=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],k=a[0]*b[1]-b[0]*a[1];A+=k;x+=(a[0]+b[0])*k;y+=(a[1]+b[1])*k}return[x/(3*A),y/(3*A)]}
  return[q.x,q.y]}
/* le rectangle qui contient la réponse (pour cadrer la caméra) */
function boite(q,TR){let pts=[foyer(q,TR)];if(q.type==='fleuve')pts=paires(TR.fleuves[q.fleuve]);else if(q.type==='zone')pts=[].concat(...TR.zones[q.zone].map(paires));
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of pts){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}return[x0,y0,x1,y1]}

/* Le tirage : n questions du niveau voulu, pas déjà vues (vus = identifiants des parties d'avant), thèmes variés, et peu de fleuves et de zones
   à la suite. hasard = fonction de 0 à 1 (Math.random par défaut). Rend {liste, vus} ; vus est remis à zéro pour ce niveau quand il est épuisé. */
function tire(QS,o){
  const h=o.hasard||Math.random,mel=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(h()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const pris=o.pris||new Set(),ok=q=>!pris.has(q.id)&&(!o.filtre||o.filtre(q));let vus=(o.vus||[]).slice();
  let c=QS.filter(q=>ok(q)&&q.niv===o.niv&&!vus.includes(q.id));
  if(c.length<o.n){const ids=new Set(QS.filter(q=>q.niv===o.niv).map(q=>q.id));vus=vus.filter(i=>!ids.has(i));c=QS.filter(q=>ok(q)&&q.niv===o.niv)}
  c=mel(c);if(c.length<o.n)c=c.concat(mel(QS.filter(q=>ok(q)&&q.niv!==o.niv)).sort((a,b)=>Math.abs(a.niv-o.niv)-Math.abs(b.niv-o.niv)));
  const out=[],nc={},nt={},lc=Math.max(1,Math.ceil(o.n/3)),par=o.parType||{};
  for(let tour=0;out.length<o.n&&tour<3;tour++)for(const q of c){if(out.length>=o.n)break;if(out.includes(q))continue;if(tour<1&&(nc[q.cat]||0)>=lc)continue;if(tour<2&&q.type!=='lieu'&&(nt[q.type]||0)>=(par[q.type]||1))continue;
    out.push(q);nc[q.cat]=(nc[q.cat]||0)+1;nt[q.type]=(nt[q.type]||0)+1}
  return{liste:mel(out),vus:vus.concat(out.map(q=>q.id))}}

const REGLES={BAREMES,PUBLICS,BONUS,MAX,paires,ecart,points,rayon,classe,allege,forme,foyer,boite,tire,dedans};
if(typeof module!=='undefined'&&module.exports)module.exports=REGLES;else racine.REGLES=REGLES;
})(typeof window!=='undefined'?window:globalThis);
