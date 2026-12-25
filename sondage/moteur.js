/* Le sondage en or massif : le dépouillement. Ce fichier ne dessine rien : il range les réponses tapées par les invités,
   reconnaît deux façons d'écrire la même chose, fabrique le tableau et juge les propositions. Il sert à l'écran (ecran.js)
   et aux essais (outils/moteur.test.mjs).

   Une question arrive avec sa liste de réponses attendues : « Libellé|synonyme,synonyme… », la plus courante en premier.
   - norme(texte) : minuscules, sans accents, sans petits mots (le, la, de, mon…), pluriels rabotés. « Les clés de la voiture » → [cle, voiture]
   - range(question, sondés) : un panier par réponse ; les réponses attendues regroupent leurs synonymes, les autres se regroupent
     entre elles quand elles s'écrivent presque pareil.
   - tableau(paniers) : les réponses données par au moins deux sondés, de la plus citée à la moins citée, six au plus.
   - juge(question, paniers, texte) : le panier que désigne une proposition, ou rien. */
const MOTEUR=(()=>{
const VIDES=new Set('le la les l un une des du de d au aux a en et ou mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces je j tu il elle on nous vous ils elles me m te t se s y qui que qu est c sur dans pour avec par chez tres trop bien plus pas ne n tout tous toute toutes petit petite petits petites gros grosse grand grande bon bonne vieux vieille'.split(' '));
const brut=t=>String(t||'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const racine=m=>m.length>3&&/[sx]$/.test(m)?m.slice(0,-1):m;
function norme(t){const M=brut(t).split(' ').filter(Boolean);let L=M.filter(m=>!VIDES.has(m));if(!L.length)L=M;return L.map(racine)}
/* distance d'écriture (Levenshtein), arrêtée dès qu'elle dépasse max */
function ecart(a,b,max=2){if(a===b)return 0;const n=a.length,m=b.length;if(Math.abs(n-m)>max)return max+1;let P=[...Array(m+1).keys()];
  for(let i=1;i<=n;i++){const C=[i];let mini=i;for(let j=1;j<=m;j++){C[j]=Math.min(P[j]+1,C[j-1]+1,P[j-1]+(a[i-1]===b[j-1]?0:1));if(C[j]<mini)mini=C[j]}if(mini>max)return max+1;P=C}return P[m]}
/* deux mots qui se ressemblent assez pour être le même : une faute de frappe, une lettre oubliée */
const proche=(a,b)=>{const l=Math.min(a.length,b.length);if(l<4||a[0]!==b[0])return a===b;return ecart(a,b,l>=8?2:1)<=(l>=8?2:1)};
/* la question, prête à servir : chaque réponse attendue avec ses écritures, déjà normées */
const PRETES=new WeakMap();
function prepare(Q){let p=PRETES.get(Q);if(p)return p;p=(Q.r||[]).map((x,i)=>{const[lab,syn='']=x.split('|');const E=[lab,...syn.split(',')].map(s=>norme(s)).filter(e=>e.length);return{i,lab:lab.trim(),E,cles:E.map(e=>e.join(' '))}});PRETES.set(Q,p);return p}
/* où une suite de mots apparaît dans une autre */
function dans(T,e){for(let i=0;i+e.length<=T.length;i++){let k=0;while(k<e.length&&T[i+k]===e[k])k++;if(k===e.length)return i}return-1}
/* la réponse attendue que désigne un texte : la plus longue écriture reconnue l'emporte, puis la plus à gauche ; sinon un mot presque pareil */
function attendue(Q,T){const P=prepare(Q);let best=-1,sc=0,pos=99;
  for(const a of P)for(const e of a.E){const p=dans(T,e);if(p<0)continue;const s=100+e.join(' ').length+(e.length===T.length?50:0);if(s>sc||(s===sc&&p<pos)){sc=s;pos=p;best=a.i}}
  if(best>=0)return best;
  for(const a of P)for(const e of a.E){if(e.length!==1)continue;for(let p=0;p<T.length;p++)if(proche(T[p],e[0])){const s=40+e[0].length-p;if(s>sc){sc=s;best=a.i}}}
  return best}
/* deux réponses libres qui disent la même chose */
function memes(A,B){const a=A.join(' '),b=B.join(' ');if(a===b)return true;if(A.length===1&&B.length===1)return proche(a,b);
  if(A.length===B.length)return A.every((m,i)=>m===B[i]||proche(m,B[i]));
  const[c,l]=A.length<B.length?[A,B]:[B,A];return c.length===1&&c[0].length>=4&&l[0]===c[0]}
const propre=t=>String(t||'').replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,28);
const maj=t=>t?t[0].toLocaleUpperCase('fr')+t.slice(1):t;
/* range les réponses de tous les sondés : S = [{id, rep:[textes]}] dans l'ordre d'arrivée. Rend les paniers [{cle, lab, qui:[ids], ecr:[suites de mots], att}] */
function range(Q,S){const P=prepare(Q),B=[];
  for(const s of S){const vus=new Set();for(const x of(s.rep||[]).slice(0,3)){const t=propre(x),T=norme(t);if(!T.length)continue;
      const k=attendue(Q,T);let b=k>=0?B.find(b=>b.att===k):B.find(b=>b.att<0&&b.ecr.some(e=>memes(e,T)));
      if(!b){b={cle:k>=0?'a'+k:'l'+B.length,lab:k>=0?P[k].lab:maj(t),qui:[],ecr:[],att:k,bruts:[]};B.push(b)}
      if(vus.has(b))continue;vus.add(b);b.qui.push(s.id);if(!b.ecr.some(e=>e.join(' ')===T.join(' ')))b.ecr.push(T);b.bruts.push(t)}}
  /* une réponse libre prend l'écriture la plus fréquente, sinon la plus courte */
  for(const b of B)if(b.att<0){const n={};for(const t of b.bruts)n[t.toLowerCase()]=(n[t.toLowerCase()]||0)+1;b.lab=maj(b.bruts.slice().sort((x,y)=>n[y.toLowerCase()]-n[x.toLowerCase()]||x.length-y.length)[0])}
  return B}
/* le tableau : d'abord ce que plusieurs ont dit ; s'il est trop court, des réponses données une seule fois, tirées au sort */
function tableau(B,{max=6,min=4,hasard=Math.random}={}){const tri=B.map((b,i)=>({b,i})).sort((x,y)=>y.b.qui.length-x.b.qui.length||x.i-y.i).map(x=>x.b);
  const T=tri.filter(b=>b.qui.length>=2).slice(0,max);
  if(T.length<min){const S=tri.filter(b=>b.qui.length===1);for(let i=S.length-1;i>0;i--){const j=hasard()*(i+1)|0;[S[i],S[j]]=[S[j],S[i]]}T.push(...S.slice(0,min-T.length))}
  return T}
/* une proposition : le panier qu'elle désigne (au tableau ou non), ou null ; att = la réponse attendue reconnue même si personne ne l'a donnée */
function juge(Q,B,texte){const T=norme(propre(texte));if(!T.length)return{b:null,att:-1};const k=attendue(Q,T);
  if(k>=0)return{b:B.find(b=>b.att===k)||null,att:k};
  return{b:B.find(b=>b.att<0&&b.ecr.some(e=>memes(e,T)))||null,att:-1}}
/* le public de la régie : quand les invités sont peu nombreux, des sondés inventés complètent le sondage. Chacun donne n réponses
   attendues, les plus courantes plus souvent. */
function public_(Q,nb,n=3,hasard=Math.random){const P=prepare(Q),S=[];
  for(let v=0;v<nb;v++){const W=P.map((a,i)=>1/(i+1.7)),rep=[];for(let k=0;k<Math.min(n,P.length);k++){let x=hasard()*W.reduce((s,w)=>s+w,0),i=0;while(i<W.length-1&&(x-=W[i])>0)i++;rep.push(P[i].lab);W[i]=0}S.push({id:'~'+(v+1),rep})}
  return S}
return{norme,range,tableau,juge,public:public_,propre,ecart,proche,attendue,prepare}})();
if(typeof module!=='undefined')module.exports=MOTEUR;
