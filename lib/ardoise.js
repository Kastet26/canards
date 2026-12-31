/* La carte de poche : les boissons et les cocktails sur un téléphone. Sert à la page boissons/ (quand elle est étroite) et au téléphone des invités
   (lib/boissons-tel.js). Règle (Geoffrey, 31/12) : TOUT SE LIT EN ENTIER SANS RIEN OUVRIR. Aucun nom, aucun ingrédient, aucun onglet n'est jamais coupé :
   on mesure chaque case avant de la poser, et un nom trop long pour la sienne prend toute la largeur. Quand il y en a trop pour un écran, les cases se
   rangent en pages entières, qu'on tourne du doigt ou avec les flèches du bas. Les rubriques restent en haut. Rien ne défile de haut en bas.

     ARDOISE.carte(boite,{F,genre,choisi,touche,coche,milieu})
        F       [{k,nom,court,c,L}] : les rubriques ; court : leur nom dans les onglets ; c : leur couleur
        genre   'mots' : L = [{id,n,fini}] : le nom, en grand      'verres' : L = [recette] (COCKTAILS.familles) : la photo, le nom et les ingrédients
        choisi(id) : vrai s'il est pris ; touche(id) (pour un verre : la clé de la recette, puis la recette) ; coche : une coche devant ce qui est pris
        milieu()  rend le bouton à mettre en bas, entre les deux flèches (facultatif) ; redemandé à chaque appel de carte, pour changer selon ce qui est touché
     ARDOISE.rouleau({L,prend,bouton})   « Surprends-moi » : les verres défilent et s'arrêtent sur l'un d'eux. L : [{n,avec,u,g,c,s}] (u : la petite photo, g : la grande) ; rend l'élément à poser
     ARDOISE.COUL, ARDOISE.COURT   la couleur et le nom court de chaque rubrique de la liste      ARDOISE.lisible(fond)   la couleur du texte à poser dessus

   Tout est calculé pour la boîte qu'on lui donne, et se recalcule quand elle change de taille. La page ouverte est gardée quand la liste change. */
(()=>{
const RACINE=new URL('../',document.currentScript.src),COUL={s:'#8fe3bb',b:'#ffd66b',v:'#ff9db4',a:'#ffb07c',c:'#e6c8a6',m:'#cdd8d3',x:'#cdd8d3'},COURT={s:'Softs',b:'Bières',v:'Vins',a:'Alcools',c:'Chaud',m:'Cuisine',x:'Autres'};
const G=7,TITRE=33,ENTRE=12,PIED=52,POINTS=13,ECART=14;   /* en pixels : l'écart entre deux cases, un titre, entre deux rubriques, la barre du bas, les points au-dessus d'elle, entre deux pages */
/* du plus grand au plus petit : [les lettres, la hauteur d'une case]. On prend le plus grand qui ne coûte pas de page en plus ; jamais sous 17 px */
const TAILLES={mots:[[25,68],[22,62],[19.5,56],[17.5,48]],verres:[[23,104],[21,94],[19,82],[18,72]]};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},bt=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722},lisible=c=>lum(c)>.2?'#1b1813':'#fffdf6';
const CSS=`@font-face{font-family:ArCraie;src:url(${new URL('bac/polices/caveat-brush.woff2',RACINE).href}) format('woff2');font-display:swap}
.ar{position:relative;min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:0!important;color:#f3f0e6}.ar[hidden]{display:none}.ar *,.ar-r *{box-sizing:border-box}
.ar.ar button,.ar-r.ar-r button{margin:0;border:0;min-width:0;width:auto;box-shadow:none;text-shadow:none;letter-spacing:0;text-transform:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}.ar button:focus-visible,.ar-r button:focus-visible{outline:3px solid #ffd66b;outline-offset:-3px}
.ar-o{flex:none;padding-bottom:9px;display:flex;gap:5px}
.ar.ar .ar-o button{flex:1 0 auto;min-height:44px;padding:0 10px;border-radius:12px;background:#14191acc;color:var(--c,#ffd66b);font:inherit;font-size:16px;font-weight:700;line-height:1;white-space:nowrap;transition:background .15s,color .15s}
.ar.ar .ar-o.menu button{padding:0 5px;font-size:15px}.ar-o.deux{display:grid;grid-template-columns:repeat(var(--n),auto)}
.ar.ar .ar-o button[aria-current=true]{background:var(--c,#ffd66b);color:#1f2526}
.ar-p{flex:1;min-height:0;display:flex;gap:${ECART}px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}.ar-p::-webkit-scrollbar{display:none}
.ar-q{flex:none;width:100%;scroll-snap-align:start;scroll-snap-stop:always;display:flex;flex-direction:column;gap:${ENTRE}px}
.ar-n{height:${TITRE}px;display:flex;align-items:baseline;gap:10px;font:400 26px/28px ArCraie,Craie,cursive;color:var(--c,#ffd66b);white-space:nowrap}.ar-n span{margin-left:auto;font:650 15px/28px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#b9c4bf}
.ar-g,.ar-m{display:grid;gap:${G}px}.ar-m{position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;align-items:start}
.ar.ar .ar-g button,.ar.ar .ar-m button{min-height:0;display:flex;align-items:stretch;padding:0;border-radius:13px;text-align:left;font:inherit;font-size:var(--t,17px);font-weight:650;line-height:1.13;overflow:hidden;background:#354042;color:#fffdf6;transition:transform .12s,background .15s,color .15s}
.ar.ar .ar-g button:active{transform:scale(.965);background:#46535599}.ar .tout{grid-column:1/-1}.ar.ar .mo.tout>span,.ar.ar .ve.tout>span{overflow-wrap:anywhere}
.ar-g i,.ar-m i{flex:none;width:var(--l);background:var(--f,#4a5759) center/cover no-repeat}
.mo>span{flex:1;min-width:0;align-self:center;padding:3px 9px 3px 13px;overflow-wrap:normal}
.ar.ar .mo.fini{background:#293132;color:#a9b3af;text-decoration:line-through;text-decoration-thickness:2px}
.ar.ar .ar-g [aria-pressed=true]{background:#ffd66b;color:#28241d;animation:ar-pris .3s cubic-bezier(.3,1.6,.5,1)}@keyframes ar-pris{40%{transform:scale(1.035)}}
.ar.coche .ar-g .mo[aria-pressed=true]:before{content:'✓';align-self:center;padding-left:11px;font-weight:800}.ar.coche .ar-g .mo[aria-pressed=true]>span{padding-left:6px}
.ve>span{flex:1;min-width:0;align-self:center;padding:5px 10px 6px 13px;font-size:calc(var(--t)*.835);font-weight:500;line-height:1.24;color:#dfe5e1}.ve>span b{display:block;font-size:var(--t);font-weight:750;line-height:1.12;color:#fffdf6;margin-bottom:.12em}
.ar.ar .ve i{background-size:auto 128%;background-position:50% 46%}.ar.ar .ar-g .ve[aria-pressed=true]>span,.ar.ar .ar-g .ve[aria-pressed=true] b{color:#28241d}
.ar-d{flex:none;height:${PIED}px;padding-top:8px;display:flex;align-items:stretch;justify-content:space-between;gap:8px}.ar-d>div{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:7px;font-size:16px;font-weight:650;color:#c6cfca}.ar-t{flex:none;height:${POINTS}px;display:flex;align-items:flex-end;justify-content:center;gap:6px}.ar-t{font-size:12px;line-height:12px;color:#c6cfca}.ar-t i{width:6px;height:6px;border-radius:3px;background:#ffffff4d;transition:width .2s}.ar-t .la{width:20px;background:#f3f0e6}
.ar.ar .ar-d button{flex:none;width:60px;border-radius:13px;background:#14191acc;color:#f3f0e6;display:grid;place-items:center;font:inherit;font-size:17px;font-weight:750;transition:transform .12s,opacity .15s}.ar.ar .ar-d button:active{transform:scale(.95)}.ar.ar .ar-d button:disabled{opacity:.32}.ar-d svg{width:24px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.ar.ar .ar-d>div button{width:100%;height:100%;padding:0 6px;background:#ffd66b;color:#28241d;line-height:1.1}
.ar.neuf .ar-g button{animation:ar-vient .34s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i,0)*16ms)}@keyframes ar-vient{from{opacity:0;transform:translateY(16px)}}
.ar-r{display:flex;flex-direction:column;gap:14px;text-align:center;min-height:0}
.ar-r .qui{display:flex;gap:5px;padding:5px;border-radius:15px;background:#14191acc}.ar-r.ar-r .qui button{flex:1;min-height:44px;border-radius:11px;background:none;color:inherit;font:inherit;font-size:16px;font-weight:700}.ar-r.ar-r .qui [aria-pressed=true]{background:#f3f0e6;color:#1f2526}
.ar-rf{position:relative;flex:1 1 auto;height:min(46vh,380px);min-height:150px;border-radius:20px;overflow:hidden;background:#14191a}.ar-rf>div{position:absolute;inset:0;will-change:transform}.ar-rf i{display:block;height:100%;background:var(--f) center 44%/contain no-repeat}
.ar-rf:after{content:'';position:absolute;inset:0;border-radius:20px;box-shadow:inset 0 0 0 4px #ffd66b00,inset 0 26px 34px -22px #0009,inset 0 -26px 34px -22px #0009;transition:box-shadow .25s}.ar-r.fini .ar-rf:after{box-shadow:inset 0 0 0 4px #ffd66b,inset 0 0 0 0 #0000,inset 0 0 0 0 #0000}
.ar-r .dit{min-height:104px;display:flex;flex-direction:column;justify-content:center;gap:4px}.ar-r .dit b{font:400 38px/1 ArCraie,Craie,cursive;color:#ffd66b}.ar-r .dit span{font-size:17px;line-height:1.25}.ar-r.fini .dit>*{animation:ar-saute .45s cubic-bezier(.2,1.5,.4,1) backwards}.ar-r.fini .dit span{animation-delay:.1s}@keyframes ar-saute{from{opacity:0;transform:scale(.6)}}
.ar-r .fait{display:flex;gap:9px}.ar-r.ar-r .fait button{flex:1;min-height:54px;padding:6px 12px;border-radius:15px;background:#394243;color:#f3f0e6;font:inherit;font-size:17px;font-weight:700;line-height:1.15}.ar-r.ar-r .fait .va{flex:1.35;background:#ffd66b;color:#28241d;font-weight:800}.ar-r.ar-r .fait button:disabled{opacity:.4}
@media (max-height:520px) and (orientation:landscape){.ar-r{display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr) minmax(0,1.25fr);gap:9px 14px}.ar-rf{grid-area:1/1/4/2;height:min(56vh,240px)}.ar-r .qui,.ar-r .dit,.ar-r .fait{grid-column:2}.ar-r .dit{min-height:0}.ar-r .dit b{font-size:30px}}
@media (prefers-reduced-motion:reduce){.ar *,.ar-r *{transition:none!important;animation:none!important}}`;
const calme=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,doux=()=>calme()?'auto':'smooth';
const oeil=window.ResizeObserver?new ResizeObserver(L=>{for(const x of L)requestAnimationFrame(()=>{const e=x.target,S=e._ar;if(S&&S.dessine&&S.taille!==e.clientWidth+'x'+e.clientHeight)S.dessine()})}):null;
const style=()=>{if(!document.getElementById('ar-s')){const s=el('style');s.id='ar-s';s.textContent=CSS;document.head.append(s)}};
function pose(e){style();if(!e._ar){e._ar={sig:'',i:0};e.classList.add('ar');if(oeil)oeil.observe(e)}return e._ar}
const FL=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(d?'M9 4l8 8-8 8':'M15 4l-8 8 8 8')+'"/></svg>';

/* les rubriques mises en pages : une rubrique suit la précédente si elle tient en entier dessous, sinon elle commence une page ; coupée seulement si elle est plus longue qu'une page, et sa suite reprend son titre. R : les rangées de chaque rubrique, chacune avec sa hauteur h ; plus : ce qu'on ajoute à toutes */
function pages(F,R,plus,H){const P=[[]];let r=H;
  F.forEach((f,j)=>{let L=R[j],T=[];while(L.length){const p=P[P.length-1],haut=(p.length?ENTRE:0)+TITRE;let n=0,s=haut;while(n<L.length&&s+L[n].h+plus<=r){s+=L[n].h+plus+G;n++}
      if(p.length&&n<L.length){P.push([]);r=H;continue}n=Math.max(1,n);const x={f,L:L.slice(0,n)};T.push(x);p.push(x);r-=s-G;L=L.slice(n);if(L.length){P.push([]);r=H}}
    T.forEach((x,i)=>{x.i=i+1;x.n=T.length})});
  return P}
/* des rangées pleines : une case large garde son rang, les étroites se suivent autour d'elle sans laisser de trou */
const seul=x=>{const r=[x];r.tout=true;return r};
function rangees(L,large,col){const R=[];let r=[],att=[];for(const x of L){if(col<2||large.has(x)){if(r.length)att.push(x);else R.push(seul(x))}else{r.push(x);if(r.length===col){R.push(r,...att.map(seul));r=[];att=[]}}}if(r.length)R.push(r);R.push(...att.map(seul));return R}

function carte(e,o){const S=pose(e),V=o.genre==='verres';S.o=o;e.classList.toggle('coche',!!o.coche);const id=x=>V?x.k:x.id;
  const marque=()=>{for(const b of e.querySelectorAll('.ar-g button'))b.setAttribute('aria-pressed',String(!!S.o.choisi(id(b._x))));if(S.mil&&S.o.milieu){const m=S.o.milieu();S.mil.replaceChildren(...(m?[m]:[]))}};
  const tuile=x=>{const b=bt(V?'ve':'mo'+(x.fini?' fini':''),'',()=>S.o.touche(id(x),x)),s=el('span');b._x=x;
    if(V){const K=window.COCKTAILS,i=el('i');i.style.setProperty('--f',K.teinte(x));i.style.backgroundImage='url('+new URL(K.photo(x,true),RACINE).href+')';s.append(el('b','',x.n),K.avec(x));b.append(i)}else s.textContent=x.n;b.append(s);if(x.fini)b.setAttribute('aria-label',x.n+', il n’y en a plus');return b};
  S.dessine=()=>{const F=S.o.F,W=e.clientWidth,H=e.clientHeight;if(!W||!H){S.taille='';return}S.taille=W+'x'+H;if(!F.length)return e.replaceChildren();
    const col=Math.max(1,Math.floor((W+G)/((V?320:148)+G))),m=el('div','ar-m'),d=el('div','ar-d'),mil=!!S.o.milieu,tous=F.flatMap(f=>f.L);m.style.width=W+'px';m.style.gridTemplateColumns='repeat('+col+',minmax(0,1fr))';e.replaceChildren(m);
    /* à cette taille de lettres, de quelle hauteur doit être une case, et lesquelles demandent toute la largeur */
    const mesure=([t,bas])=>{e.style.setProperty('--t',t+'px');const l=Math.round(bas*.98);e.style.setProperty('--l',l+'px');const L=tous.map(tuile),large=new Set();m.replaceChildren(...L);
      const trop=b=>b.scrollWidth>b.clientWidth+1||b.lastChild.scrollWidth>b.lastChild.clientWidth+1||b.offsetHeight>(V?bas*1.5:Math.max(bas,t*1.13*2+8));for(const b of L)if(col<2||trop(b)){large.add(b._x);b.classList.add('tout')}
      const M=new Map(L.map(b=>[b._x,Math.max(bas,b.offsetHeight)])),h=Math.max(...M.values()),R=F.map(f=>rangees(f.L,large,col));for(const r of R.flat())r.h=V?Math.max(...r.map(x=>M.get(x))):h;return{t,l,h,bas,R}};
    /* les onglets : sur une ligne, en plus serré, ou sur deux ; jamais coupés */
    let fs=el('div','ar-o'),haut=H-(mil?PIED:0);fs.append(...F.map(f=>{const b=bt('',f.court||f.nom);b._f=f;if(f.c)b.style.setProperty('--c',f.c);b.setAttribute('aria-label',f.nom);return b}));
    const N=TAILLES[V?'verres':'mots'].map(mesure),nb=(n,H,plus)=>pages(F,n.R,plus||0,H).length,seule=nb(N[N.length-1],haut)<2;
    if(!seule){e.append(fs);if(F.length<2)fs.remove();else if(fs.scrollWidth>fs.clientWidth){fs.classList.add('menu');if(fs.scrollWidth>fs.clientWidth){fs.classList.remove('menu');fs.classList.add('deux');fs.style.setProperty('--n',Math.ceil(F.length/2));if(fs.scrollWidth>fs.clientWidth)fs.classList.add('menu')}}haut=H-(F.length<2?0:fs.offsetHeight)-PIED-POINTS}
    const tient=n=>n.h<=haut-TITRE,mini=nb(N[N.length-1],haut),/* pour les cocktails, un peu plus grand vaut bien une page de plus */n=N.find(n=>tient(n)&&nb(n,haut)<=mini+(V&&mini>6?1:0))||N[N.length-1],k=nb(n,haut);let plus=0;while(plus<n.bas*.3&&n.h+plus<haut-TITRE&&nb(n,haut,plus+1)<=k)plus++;const P=pages(F,n.R,plus,haut);
    e.style.setProperty('--t',n.t+'px');e.style.setProperty('--l',n.l+'px');
    const p=el('div','ar-p');let rang=0;p.append(...P.map(q=>{const s=el('div','ar-q');rang=0;s.append(...q.map(x=>{const r=el('section'),g=el('div','ar-g'),t=el('div','ar-n',x.f.nom);g.style.gridTemplateColumns='repeat('+col+',minmax(0,1fr))';if(x.f.c)r.style.setProperty('--c',x.f.c);if(x.n>1)t.append(el('span','',x.i+' sur '+x.n));t.setAttribute('role','heading');t.setAttribute('aria-level','3');
        g.append(...x.L.flatMap(R=>R.map(y=>{const b=tuile(y);b.style.height=R.h+plus+'px';if(R.tout)b.classList.add('tout');b.style.setProperty('--i',rang++);return b})));r.append(t,g);return r}));return s}));
    const entre=()=>{clearTimeout(S.tn);e.classList.remove('neuf');void e.offsetWidth;e.classList.add('neuf');S.tn=setTimeout(()=>e.classList.remove('neuf'),800)};if(!S.vu){S.vu=true;entre()}
    const c=el('div');S.mil=mil?c:null;if(seule){e.replaceChildren(p);if(mil){d.append(c);e.append(d)}S.i=0;return marque()}
    const pas=W+ECART,va=(i,c)=>p.scrollTo({left:Math.max(0,Math.min(P.length-1,i))*pas,behavior:c||doux()}),loin=i=>{/* un onglet éloigné s'ouvre d'un coup, sans faire défiler tout le reste */if(Math.abs(i-S.i)<2)return va(i);va(i,'instant');entre()},av=bt('','',()=>va(S.i-1)),ap=bt('','',()=>va(S.i+1)),pt=el('div','ar-t');pt.setAttribute('aria-hidden','true');av.innerHTML=FL(0);ap.innerHTML=FL(1);av.setAttribute('aria-label','Page précédente');ap.setAttribute('aria-label','Page suivante');
    for(const b of fs.children)b.onclick=()=>loin(P.findIndex(q=>q.some(x=>x.f===b._f)));if(P.length<27)pt.append(...P.map(()=>el('i')));d.append(av,c,ap);
    const ici=()=>{const i=Math.min(P.length-1,Math.round(p.scrollLeft/pas));S.i=i;av.disabled=!i;ap.disabled=i===P.length-1;[...pt.children].forEach((x,k)=>x.classList.toggle('la',k===i));if(!mil)c.textContent='Page '+(i+1)+' sur '+P.length;else if(P.length>26)pt.textContent=(i+1)+' sur '+P.length;for(const b of fs.children)b.setAttribute('aria-current',String(P[i].some(x=>x.f===b._f)))};
    let att=0;p.onscroll=()=>{if(!att)att=requestAnimationFrame(()=>{att=0;if(p.isConnected)ici()})};
    const i=Math.min(S.i,P.length-1);e.replaceChildren(...(F.length<2?[]:[fs]),p,pt,d);if(i)va(i,'instant');ici();marque()};
  const s=JSON.stringify([V,o.F.map(f=>[f.k,f.nom,f.L.map(x=>V?x.k:[x.id,x.n,x.fini?1:0])])]);if(s!==S.sig){S.sig=s;S.dessine()}else marque()}

/* « Surprends-moi » : les verres défilent comme sur une machine à sous et s'arrêtent sur l'un d'eux. On peut écarter l'alcool */
function rouleau({L,prend,bouton}){style();const e=el('div','ar-r'),qui=el('div','qui'),f=el('div','ar-rf'),dit=el('div','dit'),fait=el('div','fait'),va=bt('va',bouton,()=>{if(la)prend(la)}),re=bt('','Encore une fois',()=>tourne()),avec=L.some(x=>!x.s),sans=L.some(x=>x.s);let la=null,seulement=false,tour=0;
  dit.setAttribute('role','status');fait.append(re,va);
  const choix=()=>qui.replaceChildren(...[['Avec ou sans alcool',false],['Sans alcool',true]].map(([n,v])=>{const b=bt('',n,()=>{if(seulement===v)return;seulement=v;choix();tourne()});b.setAttribute('aria-pressed',String(v===seulement));return b}));
  if(avec&&sans){choix();e.append(qui)}e.append(f,dit,fait);
  const verre=x=>{const i=el('i');i.style.setProperty('--f',x.c);i.style.backgroundImage='url('+new URL(x.u,RACINE).href+')';return i};
  function tourne(){const D=L.filter(x=>!seulement||x.s),Q=D.length>1?D.filter(x=>x!==la):D,but=Q[Math.floor(Math.random()*Q.length)],t=++tour;
    /* une douzaine de photos suffit à faire défiler */
    const M=[...D].sort(()=>Math.random()-.5).slice(0,12),B=el('div'),N=calme()?0:M.length<2?0:24;for(let i=0;i<N;i++)B.append(verre(i?M[i%M.length]:la||M[0]));B.append(verre({...but,u:but.g||but.u}));f.replaceChildren(B);
    const fin=()=>{if(t!==tour)return;la=but;e.classList.add('fini');dit.replaceChildren(el('b','',but.n),el('span','',(but.s&&!/sans alcool/i.test(but.n)?'Sans alcool. ':'')+but.avec));va.disabled=re.disabled=false};
    if(!N)return fin();e.classList.remove('fini');va.disabled=re.disabled=true;dit.replaceChildren(el('span','','Ça tourne…'));
    try{navigator.vibrate&&navigator.vibrate([10,50,10,50,10,55,10,60,10,70,10,85,10,105,10,135,10,180,10,250,12,360,60])}catch(x){}
    const d=B.animate([{transform:'translateY(0)'},{transform:'translateY(-'+N*100+'%)'}],{duration:2500,easing:'cubic-bezier(.16,.6,.16,1)',fill:'forwards'});d.onfinish=fin}
  tourne();return e}
window.ARDOISE={carte,rouleau,COUL,COURT,lisible,
  /* pour un téléphone resté ouvert avec la page d'avant (31/12) */
  mots:(e,o)=>carte(e,{...o,genre:'mots'}),comptoir:(e,o)=>carte(e,{F:o.F,genre:'verres',choisi:k=>k===o.choix,touche:(k,r)=>o.vise(r)})};
})();
