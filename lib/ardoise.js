/* La carte de poche : les boissons et les cocktails sur un téléphone. Sert à la page boissons/ (quand elle est étroite) et au téléphone des invités
   (lib/boissons-tel.js). La lecture passe d'abord : les noms ne rapetissent jamais, ils sont bien alignés ; quand il y en a trop pour un écran, ils se
   rangent en pages qu'on tourne du doigt, de côté. Les rubriques restent en haut : en toucher une ouvre sa page. Rien ne défile de haut en bas.

     ARDOISE.carte(boite,{F,genre,choisi,touche,coche})
        F       [{k,nom,court,c,L}] : les rubriques ; court : leur nom dans les onglets ; c : leur couleur
        genre   'mots' : L = [{id,n,fini}]      'verres' : L = [recette] (COCKTAILS.familles), la photo et le nom
        choisi(id) : vrai s'il est pris ; touche(id) (pour un verre : la clé de la recette, puis la recette) ; coche : une coche devant ce qui est pris
     ARDOISE.COUL, ARDOISE.COURT   la couleur et le nom court de chaque rubrique de la liste      ARDOISE.lisible(fond)   la couleur du texte à poser dessus

   Tout est calculé pour la boîte qu'on lui donne, et se recalcule quand elle change de taille. La page ouverte est gardée quand la liste change. */
(()=>{
const RACINE=new URL('../',document.currentScript.src),COUL={s:'#8fe3bb',b:'#ffd66b',v:'#ff9db4',a:'#ffb07c',c:'#e6c8a6',m:'#cdd8d3',x:'#cdd8d3'},COURT={s:'Softs',b:'Bières',v:'Vins',a:'Alcools',c:'Chaud',m:'Cuisine',x:'Autres'};
const G=7,TITRE=33,ENTRE=12,ONGLETS=52,POINTS=20,BORD=22;   /* en pixels : l'écart entre deux cases, un titre, entre deux rubriques, les onglets, les points, ce qu'on voit de la page suivante */
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},bt=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722},lisible=c=>lum(c)>.2?'#1b1813':'#fffdf6';
const CSS=`@font-face{font-family:ArCraie;src:url(${new URL('bac/polices/caveat-brush.woff2',RACINE).href}) format('woff2');font-display:swap}
.ar{position:relative;min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:0!important;color:#f3f0e6}.ar[hidden]{display:none}.ar *{box-sizing:border-box}
.ar.ar button{margin:0;border:0;min-width:0;width:auto;box-shadow:none;text-shadow:none;letter-spacing:0;text-transform:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}.ar button:focus-visible{outline:3px solid #ffd66b;outline-offset:-3px}
.ar-o{flex:none;height:${ONGLETS}px;padding-bottom:8px;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}.ar-o::-webkit-scrollbar,.ar-p::-webkit-scrollbar{display:none}
.ar.ar .ar-o button{flex:1 0 auto;min-height:44px;padding:0 9px;border-radius:12px;background:#14191acc;color:var(--c,#ffd66b);font:inherit;font-size:16px;font-weight:700;line-height:1;white-space:nowrap}
.ar.ar .ar-o button[aria-current=true]{background:var(--c,#ffd66b);color:#1f2526}
.ar-p{flex:1;min-height:0;display:flex;gap:12px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
.ar-q{flex:none;scroll-snap-align:start;display:flex;flex-direction:column;gap:${ENTRE}px}
.ar-n{height:${TITRE}px;font:400 26px/28px ArCraie,Craie,cursive;color:var(--c,#ffd66b);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ar-g{display:grid;gap:${G}px}
.ar.ar .ar-g button{min-height:0;padding:0 12px;border-radius:12px;text-align:left;font:inherit;font-size:var(--t,17px);font-weight:650;line-height:1.12;overflow:hidden;overflow-wrap:normal}
.ar.ar .mo{background:#364143;color:#fffdf6}.ar.ar .mo span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.ar.ar .mo:active{background:#4a5759}
.ar.ar .mo.fini{background:#2a3233;color:#a9b3af;text-decoration:line-through;text-decoration-thickness:2px}
.ar.ar .ar-g [aria-pressed=true]{background:#ffd66b;color:#28241d}
.ar.coche .mo[aria-pressed=true] span:before{content:'✓ '}
.ar.ar .ar-g .ve{display:flex;align-items:stretch;padding:0;background:var(--f);color:var(--x);font-weight:750}
.ve i{flex:none;width:33%;background:center 47%/auto 122% no-repeat;-webkit-mask:linear-gradient(90deg,#000 80%,#0000);mask:linear-gradient(90deg,#000 80%,#0000)}
.ve.large i{width:24%}.ve span{flex:1;min-width:0;align-self:center;padding:4px 4px 4px 2px;text-wrap:balance}
.ar.ar .ar-g .ve[aria-pressed=true]{background:var(--f);color:var(--x);box-shadow:inset 0 0 0 4px #fff}
.ar-d{flex:none;height:${POINTS}px;display:flex;align-items:flex-end;justify-content:center;gap:7px}.ar-d i{width:8px;height:8px;border-radius:4px;background:#ffffff4d;transition:width .2s}.ar-d .la{width:22px;background:#f3f0e6}
@media (prefers-reduced-motion:reduce){.ar *{transition:none!important}}`;
const doux=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
const oeil=window.ResizeObserver?new ResizeObserver(L=>{for(const x of L)requestAnimationFrame(()=>{const e=x.target,S=e._ar;if(S&&S.dessine&&S.taille!==e.clientWidth+'x'+e.clientHeight)S.dessine()})}):null;
function pose(e){if(!document.getElementById('ar-s')){const s=el('style');s.id='ar-s';s.textContent=CSS;document.head.append(s)}
  if(!e._ar){e._ar={sig:'',i:0};e.classList.add('ar');if(oeil)oeil.observe(e)}return e._ar}

/* les rubriques mises en pages : une rubrique n'est coupée que si elle ne tient pas sur une page, et sa suite reprend son titre */
function pages(F,col,h,H){const P=[[]],plein=Math.max(1,Math.floor((H-TITRE+G)/(h+G)));let r=H;
  for(const f of F){let L=f.L,suite=false;while(L.length){const p=P[P.length-1],haut=(p.length?ENTRE:0)+TITRE,l=Math.ceil(L.length/col);let n=Math.floor((r-haut+G)/(h+G));
      if(p.length&&n<l&&(l<=plein||n<2)){P.push([]);r=H;continue}n=Math.min(l,Math.max(1,n));p.push({f,suite,L:L.slice(0,n*col)});r-=haut+n*(h+G)-G;L=L.slice(n*col);suite=true;if(L.length){P.push([]);r=H}}}
  return P}

function carte(e,o){const S=pose(e),V=o.genre==='verres';S.o=o;e.classList.toggle('coche',!!o.coche);const id=x=>V?x.k:x.id;
  const marque=()=>{for(const b of e.querySelectorAll('.ar-g button'))b.setAttribute('aria-pressed',String(!!S.o.choisi(id(b._x))))};
  /* un mot plus long que sa case n'est jamais coupé : la photo se serre, puis ce nom-là s'écrit un peu plus petit */
  const serre=()=>{const trop=()=>[...e.querySelectorAll('.ar-g span')].map(s=>[s,s.scrollWidth/s.clientWidth]).filter(x=>x[1]>1.01);if(V)for(const[s]of trop())s.parentNode.classList.add('large');const L=trop();for(const[s,k]of L)s.style.fontSize=Math.floor(980/k)/10+'%'};
  S.dessine=()=>{const F=S.o.F,W=e.clientWidth,H=e.clientHeight;if(!W||!H){S.taille='';return}S.taille=W+'x'+H;if(!F.length)return e.replaceChildren();
    const col=Math.max(1,Math.floor((W+G)/((V?158:148)+G))),bas=V?68:46,maxi=V?104:62;let h=bas,haut=H,P=pages(F,col,h,haut);const seule=P.length<2;
    if(!seule){haut=H-ONGLETS-POINTS;P=pages(F,col,h,haut)}
    /* aussi grand que possible, sans page de plus */
    while(h<maxi){const Q=pages(F,col,h+1,haut);if(Q.length>P.length)break;h++;P=Q}
    const L=seule?W:W-BORD,p=el('div','ar-p'),o=el('div','ar-o'),d=el('div','ar-d');e.style.setProperty('--t',(V?15.5+(h-bas)*.06:17+(h-bas)*.19)+'px');
    const tuile=x=>{const b=bt(V?'ve':'mo'+(x.fini?' fini':''),'',()=>S.o.touche(id(x),x));b._x=x;b.style.height=h+'px';if(V){const K=window.COCKTAILS,f=K.teinte(x),i=el('i');b.style.setProperty('--f',f);b.style.setProperty('--x',lisible(f));i.style.backgroundImage='url('+new URL(K.photo(x,true),RACINE).href+')';b.append(i)}
      b.append(el('span','',x.n));if(x.fini)b.setAttribute('aria-label',x.n+', il n’y en a plus');return b};
    p.append(...P.map(q=>{const s=el('div','ar-q');s.style.width=L+'px';s.append(...q.map(({f,suite,L})=>{const r=el('section'),g=el('div','ar-g');g.style.gridTemplateColumns='repeat('+col+',minmax(0,1fr))';if(f.c)r.style.setProperty('--c',f.c);g.append(...L.map(tuile));const n=el('div','ar-n',f.nom+(suite?' (suite)':''));n.setAttribute('role','heading');n.setAttribute('aria-level','3');r.append(n,g);return r}));return s}));
    if(seule){e.replaceChildren(p);S.i=0;serre();return marque()}
    const pas=L+12,va=(i,c)=>p.scrollTo({left:i*pas,behavior:c||doux()});
    o.append(...F.map(f=>{const b=bt('',f.court||f.nom,()=>va(P.findIndex(q=>q.some(x=>x.f===f))));b._f=f;if(f.c)b.style.setProperty('--c',f.c);b.setAttribute('aria-label',f.nom);return b}));d.append(...P.map(()=>el('i')));d.setAttribute('aria-hidden','true');
    const ici=()=>{const i=p.scrollLeft>=p.scrollWidth-p.clientWidth-3?P.length-1:Math.min(P.length-1,Math.round(p.scrollLeft/pas));S.i=i;d.childNodes.forEach((x,k)=>x.classList.toggle('la',k===i));let un=null;
      for(const b of o.children){const la=P[i].some(x=>x.f===b._f);b.setAttribute('aria-current',String(la));if(la&&!un)un=b}if(un&&o.scrollWidth>o.clientWidth)o.scrollTo({left:un.offsetLeft-o.offsetLeft-(o.clientWidth-un.offsetWidth)/2,behavior:doux()})};
    let att=0;p.onscroll=()=>{if(!att)att=requestAnimationFrame(()=>{att=0;if(p.isConnected)ici()})};
    const i=Math.min(S.i,P.length-1);e.replaceChildren(o,p,d);serre();if(i)va(i,'instant');ici();marque()};
  const s=JSON.stringify([V,o.F.map(f=>[f.k,f.nom,f.L.map(x=>V?x.k:[x.id,x.n,x.fini?1:0])])]);if(s!==S.sig){S.sig=s;S.dessine()}else marque()}
window.ARDOISE={carte,COUL,COURT,lisible,
  /* pour un téléphone resté ouvert avec la page d'avant (31/12) */
  mots:(e,o)=>carte(e,{...o,genre:'mots'}),comptoir:(e,o)=>carte(e,{F:o.F,genre:'verres',choisi:k=>k===o.choix,touche:(k,r)=>o.vise(r)})};
})();
