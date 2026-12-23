/* Le petit bac : les règles, sans rien d'affiché. Lettres, comparaison des mots, points.
   Fichier commun à l'écran, au téléphone et à outils/dico.mjs (qui fabrique dico.js avec la même façon de réduire les mots). */
const BAC=(()=>{
/* les lettres du tirage ; K, Q, U, W, X, Y et Z sont écartées : trop peu de mots */
const LETTRES='ABCDEFGHIJLMNOPRSTV';
const ARTICLE=/^(?:(?:les?|la|une?|des|du|de la|de|au|aux)\s+|(?:l|d|de l)['’]\s*)/i;
const plat=s=>String(s||'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’`´]/g,"'").replace(/[^a-z0-9']+/g,' ').trim();
const sansArticle=s=>{const p=plat(s),q=p.replace(ARTICLE,'').trim();return q||p};
/* un mot réduit à l'essentiel : sans accent, sans espace, sans pluriel */
const serre=p=>p.split(/[ ']+/).map(m=>m.length>3?m.replace(/[sx]$/,''):m).join('');
const cle=s=>serre(sansArticle(s)),cleBrute=s=>serre(plat(s));
/* 'oui' : le mot commence par la lettre ; 'article' : seulement en comptant l'article (« Le Havre » pour L) ; '' : non */
function initiale(s,l){l=l.toLowerCase();const a=sansArticle(s);if(!a)return'';return a[0]===l?'oui':plat(s)[0]===l?'article':''}
/* distance de frappe entre deux mots, arrêtée dès qu'elle dépasse max */
function ecart(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let P=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const Q=[i];let m=i;for(let j=1;j<=b.length;j++){Q[j]=Math.min(P[j]+1,Q[j-1]+1,P[j-1]+(a[i-1]===b[j-1]?0:1));m=Math.min(m,Q[j])}if(m>max)return max+1;P=Q}return P[b.length]}
const tolere=k=>k.length>=9?2:k.length>=5?1:0;
/* le dictionnaire : {rubrique:"mot mot mot"} devient des ensembles */
const dico={};function charge(D){for(const k in D)dico[k]=new Set(D[k].split(' '))}
/* cherche un mot dans des rubriques ; rend l'entrée du dictionnaire (une petite faute de frappe est pardonnée), ou '' */
function connu(s,rubriques){const b=cleBrute(s),a=cle(s);if(!a)return'';
  for(const r of rubriques||[]){const D=dico[r];if(!D)continue;if(D.has(a))return a;if(D.has(b))return b}
  const t=tolere(a);if(t)for(const r of rubriques||[]){if(r==='prenom')continue;for(const m of dico[r]||[])if(m[0]===a[0]&&m.length>=5&&ecart(a,m,t)<=t)return m}
  return''}
const combien=(rubriques,l)=>{l=l.toLowerCase();let n=0;for(const r of rubriques)for(const m of dico[r]||[])if(m[0]===l)n++;return n};
/* une réponse à la correction. etat : 'vide', 'lettre' (mauvaise lettre), 'ok' (dans le dictionnaire), 'vote' (aux joueurs de juger) */
function juge(texte,l,cat){const t=String(texte||'').trim();if(!cle(t))return{t:'',etat:'vide',k:''};
  const i=initiale(t,l),d=connu(t,cat.d);if(!i||i==='article'&&cat.d&&!cat.d.some(r=>dico[r]&&dico[r].has(cleBrute(t))))return{t,etat:'lettre',k:''};
  return{t,etat:d?'ok':'vote',k:d||cle(t)}}
/* refusé si plus de la moitié des autres joueurs présents le refusent */
const refuse=(non,autres)=>autres>0&&non>autres/2;
/* points d'une catégorie. L : [{k,bon,coeurs}] ; n : nombre de joueurs. Seul à avoir trouvé 15, mot unique 10, mot partagé 5, +5 au plus drôle */
function points(L,n,fois=1){const bons=L.filter(x=>x.bon),mc=Math.max(0,...bons.map(x=>x.coeurs||0)),min=n>3?2:1;
  const pareil=(a,b)=>a.k===b.k||tolere(a.k)&&tolere(b.k)&&a.k[0]===b.k[0]&&!a.sur&&!b.sur&&ecart(a.k,b.k,1)<=1;
  for(const x of L){x.pts=0;x.drole=false;x.double=false;if(!x.bon)continue;x.double=bons.some(y=>y!==x&&pareil(x,y));
    x.pts=x.double?5:bons.length===1&&n>2?15:10;if(mc>=min&&(x.coeurs||0)===mc){x.drole=true;x.pts+=5}x.pts*=fois}
  return L}
return{LETTRES,plat,cle,cleBrute,initiale,ecart,charge,connu,combien,juge,refuse,points,dico}})();
