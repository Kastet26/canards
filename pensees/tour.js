/* Le sol qui lit dans les pensées : le tour de magie, sans rien d'autre (ni image, ni son).

   Pourquoi ça marche à coup sûr. Les dalles forment un damier : chaque pas (jamais en diagonale) fait changer de
   couleur de damier. Au premier ordre, chacun avance du nombre écrit sur SA dalle de départ : ce nombre est pair
   sur une couleur et impair sur l'autre, donc tout le monde arrive sur la même couleur, quel que soit son choix.
   Ensuite tous font le même nombre de pas (ou deux fois un nombre secret, ce qui fait toujours un nombre pair) :
   le sol sait donc toujours sur quelle couleur se trouve tout le monde, et retire des dalles de l'autre couleur.
   À la fin il ne reste qu'une dalle entourée de ses voisines : un dernier pas, et tout le monde est dessus.

   genere() tire un tour au hasard puis le fait passer par verifie(), qui rejoue TOUS les départs et TOUS les
   chemins possibles (et tous les nombres secrets) et refuse le tour à la moindre dalle retirée qui pourrait être
   occupée. Un joueur qui s'est trompé et se retrouve sur une dalle retirée fait un pas sur une dalle voisine :
   il revient de lui-même sur la bonne couleur. */
'use strict';
const TOUR=(()=>{
const vois=(i,C,L)=>{const x=i%C,y=(i-x)/C,V=[];if(x>0)V.push(i-1);if(x<C-1)V.push(i+1);if(y>0)V.push(i-C);if(y<L-1)V.push(i+C);return V};
const classe=(i,C)=>(i%C+(i-i%C)/C)%2;
const relie=(E,C,L)=>{const a=E.values().next().value;if(a==null)return false;const vu=new Set([a]),f=[a];while(f.length)for(const v of vois(f.pop(),C,L))if(E.has(v)&&!vu.has(v)){vu.add(v);f.push(v)}return vu.size===E.size};
/* toutes les dalles où l'on peut être après exactement n pas, en partant d'une des dalles de S, sans marcher dans le vide */
const marche=(S,n,E,C,L)=>{for(;n>0;n--){const N=new Set;for(const i of S)for(const v of vois(i,C,L))if(E.has(v))N.add(v);S=N}return S};

/* rejoue le tour pour chaque dalle de départ et pour tous les chemins ; lève une erreur si le tour peut rater */
function verifie(p){const{C,L,val,etapes}=p,N=C*L,E=new Set(Array.from({length:N},(_,i)=>i));let Pos=Array.from({length:N},(_,i)=>new Set([i])),fini=false,pas=0;
  const bouge=f=>{if(E.size<2)throw new Error('plus assez de dalles pour bouger');Pos=Pos.map(f);for(const S of Pos)if(!S.size)throw new Error('un joueur est bloqué')};
  for(const e of etapes){if(fini)throw new Error('étape après la révélation');
    if(e.t==='compte'){if(pas++)throw new Error('le compte doit ouvrir le tour');bouge((S,i)=>{if(!(val[i]>=1))throw new Error('dalle sans nombre');return marche(S,val[i],E,C,L)})}
    else if(e.t==='pas'){if(!(e.n>=1))throw new Error('nombre de pas');bouge(S=>marche(S,e.n,E,C,L))}
    /* nombre secret m, fait deux fois : m de 0 au maximum annoncé, et même au-delà pour les distraits */
    else if(e.t==='double')bouge(S=>{const U=new Set;for(let m=0;m<=e.max+4;m++)for(const i of marche(S,2*m,E,C,L))U.add(i);return U});
    else if(e.t==='retire'){if(!e.c.length)throw new Error('retrait vide');for(const c of e.c){if(!E.has(c))throw new Error('dalle déjà retirée');for(const S of Pos)if(S.has(c))throw new Error('dalle '+c+' peut-être occupée')}
      for(const c of e.c)E.delete(c);if(!relie(E,C,L))throw new Error('dalles isolées');
      /* le rattrapage d'un joueur qui s'est trompé : une voisine encore là */
      for(const c of e.c)if(!vois(c,C,L).some(v=>E.has(v)))throw new Error('pas de voisine pour se rattraper')}
    else if(e.t==='revele'){for(const c of e.c){if(!E.has(c))throw new Error('feuille absente');for(const S of Pos)if(S.has(c))throw new Error('feuille peut-être occupée');E.delete(c)}
      if(E.size!==1||!E.has(e.g))throw new Error('il doit rester une seule dalle');for(const S of Pos)if(S.size!==1||!S.has(e.g))throw new Error('un joueur peut être ailleurs');fini=true}
    else throw new Error('étape inconnue')}
  if(!fini)throw new Error('pas de révélation');return true}

/* o : C colonnes, L lignes, tours (retraits, 2 au moins), doubles (nombres secrets faits deux fois), pairs (déplacements pairs
   glissés au milieu), valeurs(estPair) → nombre écrit sur chaque dalle, alea */
function genere(o){const C=o.C,L=o.L,N=C*L,n=Math.max(2,o.tours||3),al=o.alea||Math.random,ent=k=>Math.floor(al()*k),un=A=>A[ent(A.length)],mel=A=>{A=A.slice();for(let i=A.length-1;i>0;i--){const j=ent(i+1);[A[i],A[j]]=[A[j],A[i]]}return A};
  const valeurs=o.valeurs||(P=>P.map(p=>p?un([2,4,6]):un([1,3,5])));let der=null;
  for(let essai=0;essai<20000;essai++){
    /* la dalle finale g et celles de ses voisines qui resteront jusqu'au dernier pas */
    const g=ent(N),Vg=vois(g,C,L);if(Vg.length<2)continue;const S=mel(Vg).slice(0,al()<.6?Vg.length:2+ent(Vg.length-1)),cg=classe(g,C);
    /* chaque autre dalle part à un tour où sa couleur est vide : le dernier tour vide la couleur de g, l'avant-dernier l'autre, etc. */
    const R=Array.from({length:n+1},()=>[]);let ok=true;
    for(let i=0;i<N&&ok;i++){if(i===g||S.includes(i))continue;const T=[];for(let r=n;r>=1;r--)if(((n-r)%2===0)===(classe(i,C)===cg))T.push(r);if(T.length)R[un(T)].push(i);else ok=false}
    const maxi=Math.ceil((N-1-S.length)/n)+1;if(!ok||R.slice(1).some(r=>!r.length||r.length>maxi))continue;
    const c0=(n-1)%2===0?1-cg:cg,estPair=Array.from({length:N},(_,i)=>classe(i,C)===c0);
    /* suppléments : un nombre secret fait deux fois, ou un déplacement pair, avant un retrait ou au milieu d'un retrait */
    const sup=mel([...Array(o.doubles||0).fill('double'),...Array(o.pairs||0).fill('pair')]),places=[];for(let r=2;r<=n;r++)places.push('a'+r);for(let r=1;r<=n;r++)if(R[r].length>=2)places.push('m'+r);
    const ou={};mel(places).slice(0,sup.length).forEach((k,i)=>ou[k]=sup[i]);if(Object.keys(ou).length<sup.length)continue;
    const E=[{t:'compte'}],plus=k=>k==='double'?{t:'double',max:6}:{t:'pas',n:un([2,4])};let avant=0;
    for(let r=1;r<=n;r++){if(r>1){const k=un([1,3,3,5,5].filter(k=>k!==avant));avant=k;E.push({t:'pas',n:k})}
      if(ou['a'+r])E.push(plus(ou['a'+r]));const c=mel(R[r]);
      if(ou['m'+r]){const k=1+ent(c.length-1);E.push({t:'retire',c:c.slice(0,k)},plus(ou['m'+r]),{t:'retire',c:c.slice(k)})}else E.push({t:'retire',c})}
    E.push({t:'pas',n:un([1,1,3].filter(k=>k!==avant)),dernier:1},{t:'revele',g,c:S});
    const p={C,L,g,val:valeurs(estPair),pair:estPair,etapes:E};try{verifie(p);return p}catch(e){der=e}}
  throw new Error('aucun tour trouvé : '+(der&&der.message))}
return{genere,verifie,vois,classe,marche,relie}})();
if(typeof module!=='undefined')module.exports=TOUR;
