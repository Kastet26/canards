/* Mes favoris : les jeux que l'hôte a marqués d'un cœur, dans l'accueil (menu.html) ou dans la télécommande (ensemble/m.html).

   CE QUI EST GARDÉ. localStorage « geogame_favoris » : {adresse du jeu : {o:1 favori, 0 retiré ; l:'tele'|'sol'|'amb' où on l'a marqué ; t:quand}}.
   Un jeu retiré garde sa ligne (o:0) : sans elle, un autre appareil qui l'a encore le remettrait à la prochaine rencontre.

     FAVORIS.a(h)            ce jeu est-il favori ?            FAVORIS.liste()       [{h,l}] dans l'ordre où on les a marqués
     FAVORIS.bascule(h,l)    marque ou retire, rend le nouvel état    FAVORIS.surChange(f)  prévenu à chaque changement, d'ici ou d'ailleurs
     FAVORIS.coeur()         le dessin du cœur

   D'UN APPAREIL À L'AUTRE. Chaque appareil a sa mémoire. La télécommande et les écrans de la soirée accordent leurs favoris par leur liaison chiffrée
   (regie.js, comme la clé YouTube du karaoké) : chaque écran annonce dans son état une courte empreinte de sa liste (fv) ; si elle n'est pas celle du
   téléphone, le téléphone lui donne la sienne (ordre {c:'fav',L}), l'écran réunit les deux et, s'il en sait plus, montre sa liste quelques secondes
   (fl) pour que le téléphone la prenne. Le geste le plus récent l'emporte, jeu par jeu. Un écran d'une ancienne version n'annonce rien : on le laisse. */
(()=>{
const CLE='geogame_favoris',MAX=200,BON=/^(\.\/|[a-z0-9-]+\/)(\?[a-z]+=[a-z0-9-]+)?$|^telecommande:[a-z]+$/,LIEUX=['tele','sol','amb'],suivis=[];
const net=M=>{const r={};if(M&&typeof M==='object')for(const h of Object.keys(M).slice(0,MAX)){const x=M[h];if(BON.test(h)&&x&&x.t>0&&x.t<Date.now()+864e5)r[h]={o:x.o?1:0,l:LIEUX.includes(x.l)?x.l:'tele',t:Math.round(x.t)}}return r};
const lit=()=>{try{return net(JSON.parse(localStorage.getItem(CLE)))}catch(e){return{}}};
let M=lit();
const previent=()=>{for(const f of suivis)try{f()}catch(e){console.warn(e)}},garde=()=>{try{localStorage.setItem(CLE,JSON.stringify(M))}catch(e){}previent()};
const ligne=h=>h+' '+M[h].o+M[h].l+M[h].t;
window.FAVORIS={
  a:h=>!!(M[h]&&M[h].o),
  liste:()=>Object.keys(M).filter(h=>M[h].o).sort((a,b)=>M[a].t-M[b].t).map(h=>({h,l:M[h].l})),
  bascule(h,l){if(!BON.test(h))return false;M=lit();const x=M[h],o=x&&x.o?0:1;
    M[h]={o,l:o&&LIEUX.includes(l)?l:x?x.l:'tele',t:Math.max(Date.now(),x?x.t+1:0)};garde();return!!o},
  surChange:f=>suivis.push(f),
  /* le dessin du cœur, plein ou vide selon la feuille de style (fill) */
  coeur(){const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('width','20');s.setAttribute('height','20');
    p.setAttribute('d','M12 20.500C7 16.500 3 13.200 3 9a4.700 4.700 0 0 1 9-2 4.700 4.700 0 0 1 9 2c0 4.200-4 7.500-9 11.500z');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','2');p.setAttribute('stroke-linejoin','round');s.append(p);return s},
  /* l'accord entre appareils : l'empreinte de la liste, la liste, et la réunion de deux listes (rend vrai si la nôtre a changé) */
  empreinte(){let n=2166136261;for(const c of Object.keys(M).sort().map(ligne).join('|'))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return Object.keys(M).length+'.'+n.toString(36)},
  tout:()=>M,
  reunit(L){const N=net(L);let change=false;for(const h in N){const x=M[h],y=N[h];if(!x||y.t>x.t||(y.t===x.t&&y.o+y.l>x.o+x.l)){M[h]=y;change=true}}if(change)garde();return change}};
/* un autre onglet ou un autre cadre du même appareil vient de changer la liste */
addEventListener('storage',e=>{if(e.key===CLE||e.key===null){M=lit();previent()}});

/* ---------- sur un écran de la soirée ---------- */
if(window.ENSEMBLE){const E=window.ENSEMBLE;let montre=0;
  E.greffe({etat:()=>({fv:FAVORIS.empreinte(),...(Date.now()<montre?{fl:M}:{})}),
    ordre(o){if(o.c!=='fav')return;FAVORIS.reunit(o.L);if(FAVORIS.empreinte()!==o.f)montre=Date.now()+8e3;E.publie()}})}
/* ---------- sur la télécommande ---------- */
const tele=T=>{const dits=new Map();T.peints.push(V=>{for(const x of V){const e=x.e;if(typeof e.fv!=='string')continue;if(e.fl)FAVORIS.reunit(e.fl);
    const f=FAVORIS.empreinte(),d=dits.get(e.id)||{t:0,n:0,f:''};if(e.fv===f){dits.delete(e.id);continue}
    /* la même liste n'est pas redite sans fin à un écran qui ne la prend pas : quatre fois, de plus en plus espacées, puis au prochain changement */
    if(d.f!==f+e.fv){d.f=f+e.fv;d.n=0}if(d.n>=4||Date.now()-d.t<4e3*(d.n+1))continue;d.n++;d.t=Date.now();dits.set(e.id,d);T.ordre(e.id,{c:'fav',L:M,f})}})};
if(window.TELE)tele(window.TELE);else if(document.getElementById('jeux'))document.addEventListener('tele-prete',()=>tele(window.TELE),{once:true});
})();
