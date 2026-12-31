/* La carte de poche : les boissons et les cocktails sur un téléphone, sans rien faire défiler. Sert à la page boissons/ (quand elle est étroite) et au
   téléphone des invités (lib/boissons-tel.js). Tout est calculé pour tenir dans la boîte qu'on lui donne, et se recalcule quand elle change de taille.

     ARDOISE.mots(boite,{F,choisi,touche})        les noms à la craie, par rubrique. F : [{k,nom,c : couleur,L : [{id,n,fini}]}] ; choisi(id) : vrai s'il est pris ; touche(id) ;
                                                  sansNombre : ne pas dire combien il y en a par rubrique
     ARDOISE.comptoir(boite,{F,choix,vise,pied})  tous les verres à la fois, et celui qu'on touche en grand au-dessus ; le doigt glisse de l'un à l'autre.
                                                  F : [{k,nom,L : [recette]}] (COCKTAILS.familles) ; choix : la clé d'une recette ; vise(recette) ; pied : des boutons, facultatif
     ARDOISE.COUL                                 la couleur de craie de chaque rubrique         ARDOISE.lisible(fond)   la couleur du texte à poser dessus

   Les lettres (ou les verres) sont aussi grandes que la place le permet. Trop de choses pour rester lisible : une rubrique à la fois, les autres
   restent en haut, à un doigt. Toucher le nom d'une rubrique fait la même chose, et « Tout » revient. */
(()=>{
const RACINE=new URL('../',document.currentScript.src),COUL={s:'#8fe3bb',b:'#ffd66b',v:'#ff9db4',a:'#ffb07c',c:'#dcc0a2',m:'#cdd8d3',x:'#cdd8d3'};
const MIN=20,MAX=31,DOIGT=41;   /* la plus petite et la plus grande craie, le plus petit verre, en pixels */
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},bt=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const lum=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722},lisible=c=>lum(c)>.2?'#1b1813':'#fffdf6';
const CSS=`@font-face{font-family:ArCraie;src:url(${new URL('bac/polices/caveat-brush.woff2',RACINE).href}) format('woff2');font-display:swap}
.ar{position:relative;min-width:0;min-height:0;overflow:hidden;color:#f3f0e6}.ar *{box-sizing:border-box}
.ar.ar button{margin:0;border:0;min-width:0;width:auto;box-shadow:none;text-shadow:none;letter-spacing:0;text-transform:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}.ar button:focus-visible{outline:3px solid #ffd66b;outline-offset:1px}
.ar-m{font:400 var(--t,24px)/1 ArCraie,Craie,cursive}.ar-m.long{overflow-y:auto;overscroll-behavior:contain}
.ar-t{display:flex;flex-direction:column;gap:var(--e,.34em)}
.ar-l{display:flex;flex-wrap:wrap;align-items:center;gap:.2em}
.ar .ar-l button{font:inherit;color:inherit;min-height:1.62em;padding:.1em .42em;border-radius:.38em;text-align:left;max-width:100%}
.ar .ar-l .mo{background:#ffffff12}.ar .ar-l .mo:active{background:#ffffff30}
.ar .ar-l .mo[aria-pressed=true]{background:#ffd66b;color:#28241d}
.ar .ar-l .mo.fini{color:#98a39f;text-decoration:line-through;text-decoration-thickness:.09em}
.ar .ar-l .ru{color:var(--c,#ffd66b);background:none;padding-left:.12em}
.ar-o{flex:none;font:400 20px/1 ArCraie,Craie,cursive;gap:2px;padding-bottom:9px}.ar .ar-o .ru{min-height:38px;padding:0 .42em}.ar .ar-o .ru[aria-pressed=true]{background:var(--c,#ffd66b);color:#1f2526}
.ar-o small{font-size:.78em;opacity:.75;margin-left:.28em}
.ar-c{overflow:visible;display:flex;flex-direction:column;gap:10px}.ar-c.couche{flex-direction:row}
.ar-v{flex:none;height:var(--v,158px);position:relative;border-radius:18px;overflow:hidden;background:var(--f);color:var(--x);touch-action:pan-y;-webkit-user-select:none;user-select:none}
.couche .ar-v{width:42%;height:auto}
.ar-v i{position:absolute;inset:0 auto 0 0;width:var(--p,46%);background:center 44%/cover no-repeat;-webkit-mask:linear-gradient(90deg,#000 78%,#0000);mask:linear-gradient(90deg,#000 78%,#0000)}
.ar-v div{position:absolute;inset:0 0 0 var(--p,46%);padding:10px 14px 10px 4px;display:flex;flex-direction:column;justify-content:center;gap:6px}
.ar-v b{font:400 30px/.95 ArCraie,Craie,cursive;text-wrap:balance}.ar-v span{font-size:15px;line-height:1.24;font-weight:600;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}.ar-v em{font-style:normal;font-weight:800}
.ar-b{flex:1;min-height:0;min-width:0;display:flex;flex-direction:column}
.ar-g{flex:1;min-height:0;position:relative;display:grid;gap:6px;align-content:start;justify-content:center;touch-action:none}
.ar .ar-g button{position:relative;min-height:0;padding:0;border-radius:11px}
.ar .ar-g .ve{font:inherit;background:var(--f);color:var(--x);display:flex;flex-direction:column;overflow:hidden;transition:transform .12s ease-out}
.ar-g .ve i{flex:1;width:100%;min-height:0;background:center 47%/auto 138% no-repeat}
.ar-g .ve span{flex:none;padding:0 6px 7px;font-weight:700;font-size:var(--s,14px);line-height:1.05;text-align:center;text-wrap:balance}
.ar.ar .ar-g .ve[aria-pressed=true]{z-index:2;transform:scale(var(--z,1.24));box-shadow:0 0 0 3px #fff,0 8px 18px #000a}
.ar .ar-g .ru{color:#ffd66b;background:none;font:400 var(--r,17px)/.92 ArCraie,Craie,cursive;text-align:center;overflow-wrap:anywhere}
.ar-h{flex:none;margin:8px 0 0;text-align:center;font-size:14px;line-height:1.2;color:#b9c4bf}
@media (prefers-reduced-motion:reduce){.ar *{transition:none!important}}`;
const vifs=new Set(),refait=e=>{if(!e.isConnected){vifs.delete(e);return}if(e._ar&&e._ar.dessine&&e.clientWidth&&e.clientHeight)e._ar.dessine()};
const oeil=window.ResizeObserver?new ResizeObserver(L=>{for(const x of L)requestAnimationFrame(()=>{const e=x.target,S=e._ar,t=e.clientWidth+'x'+e.clientHeight;if(S&&S.taille!==t)refait(e)})}):null;
function pose(e){if(!document.getElementById('ar-s')){const s=el('style');s.id='ar-s';s.textContent=CSS;document.head.append(s);if(document.fonts)document.fonts.load('24px ArCraie').then(()=>vifs.forEach(refait),()=>{})}
  if(!e._ar){e._ar={zoom:null,sig:''};e.classList.add('ar');vifs.add(e);if(oeil)oeil.observe(e)}return e._ar}
/* la rubrique à montrer seule, ou null pour tout ; les noms des rubriques en haut quand on n'en montre qu'une */
const onglets=(S,F,tout,z)=>{const d=el('div','ar-l ar-o');if(tout)d.append(bt('ru','Tout',()=>{S.zoom=null;S.dessine()}));
  d.append(...F.map(f=>{const b=bt('ru',f.nom,()=>{S.zoom=f.k;S.dessine();if(S.entre)S.entre(f)});if(!S.o.sansNombre)b.append(el('small','',String(f.L.length)));if(f.c)b.style.setProperty('--c',f.c);b.setAttribute('aria-pressed',String(z===f.k));return b}));return d};

function mots(e,o){const S=pose(e);S.o=o;e.classList.add('ar-m');
  S.dessine=()=>{const F=S.o.F,H=e.clientHeight;if(!e.clientWidth||!H){S.taille='';return}S.taille=e.clientWidth+'x'+H;if(!F.some(f=>f.k===S.zoom))S.zoom=null;
    const mot=x=>{const b=bt('mo'+(x.fini?' fini':''),x.n,()=>S.o.touche(x.id));b._id=x.id;if(x.fini)b.setAttribute('aria-label',x.n+', il n’y en a plus');return b},t=el('div','ar-t');
    const tient=n=>{e.style.setProperty('--t',n+'px');return e.scrollHeight<=H+1&&t.offsetHeight<=H},taille=(bas=MIN)=>{t.style.removeProperty('--e');if(!tient(bas))return false;let a=bas,b=MAX;if(tient(b))a=b;else for(let i=0;i<6;i++){const m=(a+b)/2;if(tient(m))a=m;else b=m}tient(a);
      /* la place qui reste va entre les rubriques, sans les éloigner trop */
      const n=t.children.length-1;if(n>0)t.style.setProperty('--e',Math.min(a*.95,a*.34+(H-t.offsetHeight)/n)+'px');return true};
    e.classList.remove('long');e.replaceChildren(t);
    const pleine=()=>{t.replaceChildren(...F.map(f=>{const d=el('div','ar-l'),r=bt('ru',f.nom,()=>{S.zoom=f.k;S.dessine()});if(f.c)r.style.setProperty('--c',f.c);d.append(r,...f.L.map(mot));return d}));return taille()};
    const tout=pleine(),z=S.zoom||(!tout&&F.length?F[0].k:null);
    if(z&&F.length>1){const f=F.find(f=>f.k===z),d=el('div','ar-l');d.append(...f.L.map(mot));t.replaceChildren(onglets(S,F,tout,z),d);if(!taille(18))e.classList.add('long')}else if(!tout)e.classList.add('long');
    marque()};
  const marque=()=>{for(const b of e.querySelectorAll('.mo'))b.setAttribute('aria-pressed',String(!!S.o.choisi(b._id)))};
  const s=JSON.stringify(o.F.map(f=>[f.k,f.nom,f.L.map(x=>[x.id,x.n,x.fini?1:0])]));if(s!==S.sig){S.sig=s;S.dessine()}else marque()}

/* les cases d'une planche de c colonnes : un nom de famille (la famille), ses verres, et un vide (null) plutôt qu'un nom seul en bout de ligne */
const cases=(F,c,seule)=>{const R=[];for(const f of F){if(!seule){if(R.length%c===c-1)R.push(null);R.push(f)}R.push(...f.L)}return R};
/* combien de colonnes pour que tout tienne, les cases les plus grandes possible */
function grille(F,seule,W,H,g=6){let m=null;for(let c=2;c<15;c++){const w=(W-(c-1)*g)/c,l=Math.ceil(cases(F,c,seule).length/c),h=Math.min((H-(l-1)*g)/l,w*1.22),q=Math.min(w,h);if(h<w*.72)continue;if(!m||q>m.q)m={c,w:Math.min(w,h*1.35),h,q}}return m}
let glisse=false;try{glisse=localStorage.getItem('geogame_ardoise')==='1'}catch(e){}
function comptoir(e,o){const S=pose(e),K=window.COCKTAILS;S.o=o;e.classList.add('ar-c');const url=(r,p)=>'url('+new URL(K.photo(r,p),RACINE).href+')';
  const visibles=()=>S.o.F.filter(f=>!S.seul||f.k===S.seul).flatMap(f=>f.L);
  const vise=r=>{if(!r||r.k===S.o.choix)return;S.o.choix=r.k;montre();try{if(navigator.vibrate&&navigator.userActivation&&navigator.userActivation.hasBeenActive)navigator.vibrate(8)}catch(x){}S.o.vise(r)};
  S.entre=f=>{if(!f.L.some(r=>r.k===S.o.choix))vise(f.L[0])};
  function montre(){const r=K.par(S.o.choix),v=S.v;if(!v||!r)return;const f=K.teinte(r),d=el('div'),s=el('span','',K.avec(r)),i=el('i');v.style.setProperty('--f',f);v.style.setProperty('--x',lisible(f));if(r.s)s.prepend(el('em','','Sans alcool. '));
    i.style.backgroundImage=url(r)+','+url(r,true);d.append(el('b','',r.n),s);v.replaceChildren(i,d);v.setAttribute('aria-label',r.n);for(const b of e.querySelectorAll('.ve'))b.setAttribute('aria-pressed',String(b._r.k===r.k))}
  S.dessine=()=>{const F=S.o.F,W=e.clientWidth,H=e.clientHeight;if(!W||!H||!F.length){S.taille='';return}S.taille=W+'x'+H;if(!F.some(f=>f.k===S.zoom))S.zoom=null;const couche=W>H*1.25;e.classList.toggle('couche',couche);
    const v=S.v=el('div','ar-v'),b=el('div','ar-b'),g=el('div','ar-g');v.setAttribute('role','status');e.style.setProperty('--v',Math.round(Math.min(190,Math.max(120,H*.27)))+'px');e.style.setProperty('--p',Math.round(couche?Math.min(W*.2,H*.9):Math.min(W*.46,Math.min(190,Math.max(120,H*.27))*1.02))+'px');
    let x0=null;v.onpointerdown=p=>{x0=p.clientX};v.onpointerup=v.onpointercancel=p=>{if(x0===null)return;const d=p.clientX-x0,L=visibles(),i=L.findIndex(r=>r.k===S.o.choix);x0=null;if(Math.abs(d)>32&&L.length)vise(L[(i+(d<0?1:-1)+L.length)%L.length])};
    const verre=(r,nom)=>{const c=bt('ve','',()=>vise(r)),i=el('i'),f=K.teinte(r);c._r=r;c.style.setProperty('--f',f);c.style.setProperty('--x',lisible(f));i.style.backgroundImage=url(r,true);c.append(i);if(nom)c.append(el('span','',r.n));c.setAttribute('aria-label',r.n);return c};
    e.replaceChildren(v,b);b.append(g);if(!glisse&&H>300)b.append(el('p','ar-h','Glisse le doigt sur les verres.'));if(S.o.pied)b.append(S.o.pied);
    const total=F.reduce((n,f)=>n+f.L.length,0),seule=F.length<2||total<13,G0=grille(F,seule,g.clientWidth,g.clientHeight),tout=G0&&G0.q>=DOIGT,z=S.seul=seule?null:S.zoom||(tout?null:F[0].k);
    let G=G0,D=F;if(z){b.prepend(onglets(S,F,tout,z));D=[F.find(f=>f.k===z)];G=grille(D,true,g.clientWidth,g.clientHeight)||G0}
    const nom=G.w>=84&&G.h>=72,C=cases(D,G.c,seule||!!z).map(x=>!x?el('span'):x.L?bt('ru',x.nom,()=>{S.zoom=x.k;S.dessine();S.entre(x)}):verre(x,nom));
    g.style.gridTemplateColumns='repeat('+G.c+','+G.w+'px)';g.style.gridAutoRows=G.h+'px';g.style.setProperty('--s',G.w<100?'13px':'14px');g.style.setProperty('--z',1+Math.min(.26,11/G.q));g.style.setProperty('--r',Math.max(14,Math.min(26,G.w*.34))+'px');g.append(...C);
    /* le doigt posé glisse d'un verre à l'autre : on compte les cases, le verre agrandi ne cache pas ses voisins */
    let id=null,n=0;const sous=p=>{const q=g.getBoundingClientRect(),x0=q.left+(q.width-G.c*G.w-(G.c-1)*6)/2,c=Math.floor((p.clientX-x0+3)/(G.w+6)),l=Math.floor((p.clientY-q.top+3)/(G.h+6));return c<0||c>=G.c||l<0?null:C[l*G.c+c]};
    g.onpointerdown=p=>{if(p.button>0)return;id=p.pointerId;n=0;const c=sous(p);if(c&&c._r)vise(c._r)};
    g.onpointermove=p=>{if(p.pointerId!==id)return;const c=sous(p);if(c&&c._r&&c._r.k!==S.o.choix){vise(c._r);if(++n>2&&!glisse){glisse=true;try{localStorage.setItem('geogame_ardoise','1')}catch(x){}}}};
    g.onpointerup=g.onpointercancel=()=>{id=null;const h=e.querySelector('.ar-h');if(glisse&&h)S.dessine()};
    if(!total)return;if(!visibles().some(r=>r.k===S.o.choix)){S.o.choix=null;vise(visibles()[0])}else montre()};
  const s=JSON.stringify([o.F.map(f=>[f.k,f.nom,f.L.map(r=>r.k)]),!!o.pied]);if(s!==S.sig||!S.v){S.sig=s;S.dessine()}else{if(o.choix)montre();else if(S.v){const r=visibles()[0];if(r)vise(r)}}}
window.ARDOISE={mots,comptoir,COUL,lisible};
})();
