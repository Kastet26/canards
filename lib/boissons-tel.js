/* La liste des boissons sur le téléphone d'un invité : ce qu'ouvre « J'ai soif ! » quand l'hôte a rempli sa liste (boissons/, lib/boissons.js).
   Il voit ce qu'il y a à boire et les cocktails possibles (lib/cocktails.js, montrés par lib/ardoise.js en pages qu'on tourne), en touche un, et c'est commandé : son prénom et sa boisson paraissent sur les
   écrans et sur la télécommande. Il peut annuler tant que ce n'est pas servi, et son téléphone le prévient quand son verre arrive.
   Chargé par lib/applis.js à la première annonce. BOISSONS_TEL.prete : il y a une liste. Il ne sait que lire la liste : les ordres sont décrits dans boissons.js. */
(()=>{
const RACINE=new URL('../',document.currentScript.src),G=[['s','Sans alcool'],['b','Bières et cidres'],['v','Vins et bulles'],['a','Alcools et liqueurs'],['c','Boissons chaudes'],['x','Autres']];
let E={L:{},C:{}},h='',veut='',tQ=0,boite=null,vue='l',choix=null,cours=false,ann='',rec=null,tFin=0;const suivi=new Map();
const liste=()=>Object.values(E.L).filter(x=>x&&x.o&&typeof x.n==='string'&&!x.e).sort((a,b)=>a.n.localeCompare(b.n,'fr')),moi=()=>APPLIS.soif.moi(),
  miennes=()=>Object.entries(E.C).filter(([,c])=>c&&c.i===moi().id&&!c.s).map(([id,c])=>({id,...c})).sort((a,b)=>a.t-b.t),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const demande=()=>{tQ=0;if(veut&&veut!==h&&window.SALON&&SALON.dit)SALON.dit('f/'+moi().id,JSON.stringify({bo:1}))};
async function entend(m){if(typeof m.h!=='string')return;
  if(typeof m.x!=='string'){veut=m.h;if(m.h!==h&&!tQ)tQ=setTimeout(demande,h?2500+Math.random()*2000:200+Math.random()*900);return}
  if(m.h===h||m.x.length>90000)return;const C=await APPLIS.coffre('boissons'),o=C&&await C.lit(m.x);let d=null;try{d=JSON.parse(o.d)}catch(e){return}if(!d||typeof d.L!=='object'||typeof d.C!=='object')return;
  E=d;h=m.h;if(m.h===veut&&tQ){clearTimeout(tQ);tQ=0}
  /* mes commandes : servies depuis la dernière fois ? */
  const id=moi().id;for(const[k,c]of Object.entries(E.C)){if(!c||c.i!==id)continue;if(suivi.get(k)===0&&c.s===1)APPLIS.soif.bulle((c.b||'Ton verre')+(c.b?' : ça arrive !':' arrive !'));suivi.set(k,c.s)}
  peint()}

const CSS=`#bo-f{position:fixed;inset:0;z-index:70;display:flex;justify-content:center;background:#1f2526;font:600 17px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f4f1e8;-webkit-tap-highlight-color:transparent;text-align:left}
#bo-f *{box-sizing:border-box}#bo-f [hidden]{display:none!important}#bo-f>div{width:100%;max-width:820px;height:100%;display:flex;flex-direction:column;gap:10px;padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:#232a2b url(${new URL('boissons/img/ardoise.webp',RACINE).href}) center/cover;overflow:hidden}
#bo-f button:not(.ar *,.ar-r *){font:inherit;color:inherit;border:0;margin:0;cursor:pointer;touch-action:manipulation}#bo-f button:focus-visible,#bo-f input:focus-visible{outline:3px solid #fff;outline-offset:2px}
#bo-f header{flex:none;display:flex;align-items:center;gap:8px}#bo-f h2{flex:1;margin:0;padding-left:6px;font:800 21px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#bo-f button.x{flex:none;width:52px;height:54px;border-radius:15px;background:#394243;font-size:20px}
#bo-f .on{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:5px;border-radius:15px;background:#14191acc}#bo-f .on button{min-height:44px;border-radius:11px;background:none;font-weight:700}#bo-f .on button[aria-pressed=true]{background:#f4f1e8;color:#1d2224}
#bo-f .li{flex:1;min-height:0;position:relative}#bo-f .li>div{position:absolute;inset:0}
#bo-f .mi{flex:none;display:flex;flex-wrap:wrap;gap:6px}#bo-f .mi:empty{display:none}#bo-f .mi div{display:flex;align-items:center;max-width:100%;padding-left:14px;border-radius:13px;background:#2a5145}#bo-f .mi span{min-width:0;font-size:15.5px;line-height:1.15}#bo-f .mi button{flex:none;width:46px;height:44px;background:none;font-size:17px}
#bo-f footer{flex:none;text-align:center;font-size:13px;line-height:18px;color:#aab5b0}#bo-f footer p{margin:0;max-width:none}#bo-f footer .dit{font-size:16px;line-height:20px;color:#ffd66b}#bo-f footer .ok{font-size:17px;line-height:20px;font-weight:800;color:#8fe3bb}
#bo-f .ar-d .rien{background:#394243;color:#f3f0e6}
#bo-f .nom{display:flex;flex-direction:column;gap:12px;font-size:20px}#bo-f .nom p{margin:0;max-width:none;font-size:18px;line-height:1.3}#bo-f .nom input{width:100%;max-width:none;min-height:58px;padding:0 16px;border-radius:15px;border:0;background:#fffaf0;color:#1d1418;font:700 21px system-ui,sans-serif}#bo-f .nom .va{min-height:58px;border-radius:15px;background:#ffd66b;color:#1d1418;font-weight:800;font-size:19px}
#bo-f .bs{position:absolute;inset:0;z-index:2;display:flex;flex-direction:column;justify-content:center;gap:14px;max-width:none;height:auto;background:#1d2425;padding:max(14px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));animation:bo-la .2s}#bo-f .bs>*{width:100%;max-width:520px;margin:0 auto}#bo-f .bs .ar-r{flex:0 1 auto}
#bo-f .bok{align-items:center;text-align:center;gap:18px}#bo-f .bok i{width:min(62vw,34vh,300px);aspect-ratio:1;border-radius:28px;background:center/cover;animation:bo-pose .55s cubic-bezier(.2,1.5,.4,1)}#bo-f .bok b{font:400 46px/1 ArCraie,cursive;color:#ffd66b;animation:bo-pose .5s .12s cubic-bezier(.2,1.5,.4,1) backwards}#bo-f .bok p{margin:0 auto;font-size:20px;animation:bo-pose .5s .22s cubic-bezier(.2,1.5,.4,1) backwards}
@keyframes bo-la{from{opacity:0}}@keyframes bo-pose{from{opacity:0;transform:translateY(50px) scale(.7)}}@media(prefers-reduced-motion:reduce){#bo-f .bs,#bo-f .bs *{animation:none!important}}`;
const charge=()=>window.COCKTAILS&&window.ARDOISE?Promise.resolve():rec||(rec=Promise.all(['lib/cocktails.js?v=4','lib/ardoise.js?v=4'].map(f=>new Promise((ok,non)=>{const s=document.createElement('script');s.src=new URL(f,RACINE).href;s.onload=()=>ok();s.onerror=non;document.head.append(s)}))).catch(e=>{rec=null;throw e}));
function ouvre(){if(boite||!document.body)return;if(!document.getElementById('bo-s')){const s=el('style');s.id='bo-s';s.textContent=CSS;document.head.append(s)}
  boite=el('div');boite.id='bo-f';boite.t0=Date.now();boite.setAttribute('role','dialog');boite.setAttribute('aria-label','Qu’est-ce qu’on te sert ?');const d=el('div'),t=el('header'),x=el('button','x','✕'),li=el('div','li');x.type='button';x.setAttribute('aria-label','Fermer');x.onclick=ferme;t.append(el('h2','','Qu’est-ce qu’on te sert ?'),el('div','on'),x);li.append(el('div','lL'),el('div','lC'));
  d.append(t,el('div','mi'),li,el('footer'));boite.append(d);document.body.append(boite);choix=null;ann='';sig={};peint();charge().then(peint,()=>{});boite.t=setInterval(peint,2000)}
function ferme(){if(!boite)return;clearInterval(boite.t);clearTimeout(tFin);boite.remove();boite=null}
let sig={};
/* chaque partie n'est redessinée que si elle change : la liste ne saute pas sous le doigt */
function partie(q,s,f){s=JSON.stringify(s);if(sig[q]===s)return;sig[q]=s;boite.querySelector(q).replaceChildren(...f())}
const bouton=(nom,c,f)=>{const b=el('button',c,nom);b.type='button';b.onclick=f;return b},prend=n=>{choix=choix===n?null:n;ann='';peint()};
function peint(){if(!boite)return;const L=liste(),K=window.COCKTAILS&&window.ARDOISE?COCKTAILS.faisables(L.map(x=>x.n)):[],q=s=>boite.querySelector(s),M=miennes(),N=Date.now(),bon=APPLIS.soif.dispo;if(vue==='c'&&!K.length)vue='l';
  partie('.mi',M.map(c=>[c.id,Math.floor((N-c.t)/6e4)]),()=>M.map(c=>{const d=el('div'),m=Math.floor((N-c.t)/6e4),b=bouton('✕','',async()=>{b.disabled=true;await APPLIS.soif.envoie({x:c.id})});b.setAttribute('aria-label','Annuler : '+(c.b||'mon verre'));d.append(el('span','',(c.b||'Un verre')+(m<1?', c’est noté':', depuis '+m+' min')),b);return d}));
  q('.on').hidden=!K.length;q('h2').hidden=!!K.length;
  partie('.on',[vue,K.length],()=>[['l','À boire'],['c','Cocktails ('+K.length+')']].map(([v,n])=>{const b=bouton(n,'',()=>{if(vue===v)return;vue=v;choix=null;ann='';peint()});b.setAttribute('aria-pressed',String(v===vue));return b}));
  /* des pages qu'on tourne du doigt, rien à faire défiler (lib/ardoise.js) */
  q('.lL').hidden=vue!=='l';q('.lC').hidden=vue!=='c';
  /* entre les flèches, sous le pouce : commander ce qui est touché, ou laisser faire le hasard */
  const milieu=()=>{const b=choix?bouton(cours?'Ça part…':'Commander','go',lance):bouton('Surprends-moi','rien',()=>surprise(K));b.disabled=cours||!bon;return b};
  if(window.ARDOISE){if(vue==='l')ARDOISE.carte(q('.lL'),{genre:'mots',F:G.map(([k,nom])=>({k,nom,court:ARDOISE.COURT[k],c:ARDOISE.COUL[k],L:L.filter(x=>x.g===k).map(x=>({id:x.n,n:x.n}))})).filter(f=>f.L.length),choisi:n=>n===choix,touche:prend,milieu});
    else ARDOISE.carte(q('.lC'),{genre:'verres',F:COCKTAILS.familles(K),choisi:k=>!!choix&&COCKTAILS.par(k).n===choix,touche:(k,r)=>prend(r.n),milieu})}
  const tot=N-boite.t0<8000;
  partie('footer',[ann,bon,tot],()=>[ann?el('p',ann[0]||'dit',ann[1]):!bon?el('p','dit',tot?'On cherche les écrans de la soirée…':'Les écrans de la soirée ne répondent pas pour l’instant.'):el('p','','L’alcool, avec modération.')])}
/* commander ce qui est touché ; la première fois, on demande le prénom */
function lance(){const b=choix;if(!b||cours)return;if(moi().n)return commande(b);const d=dessus(''),f=el('form','nom'),i=el('input'),t=el('header'),x=bouton('✕','x',()=>d.remove()),v=el('button','va','Commander');v.type='submit';x.setAttribute('aria-label','Fermer');t.append(el('h2','','Ton prénom ?'),x);i.placeholder='Ton prénom';i.setAttribute('aria-label','Ton prénom');i.maxLength=12;i.autocomplete='off';i.enterKeyHint='done';
  f.append(el('p','',b),i,v);f.onsubmit=e=>{e.preventDefault();const n=i.value.trim().slice(0,12);if(!n)return i.focus();try{localStorage.setItem('cn_nom',n)}catch(e){}d.remove();commande(b)};d.append(t,f);i.focus()}
const dessus=c=>{const v=boite.querySelector('.bs');if(v)v.remove();const d=el('div','bs '+c);boite.append(d);return d},grand=r=>({u:COCKTAILS.photo(r,true),g:COCKTAILS.photo(r),c:COCKTAILS.teinte(r)});
/* il ne sait pas quoi prendre : les verres défilent et s'arrêtent sur un cocktail possible ; sans cocktail possible, c'est l'hôte qui choisira */
function surprise(K){if(!K.length){choix='Une surprise';return lance()}const Q=K.map(({r})=>({n:r.n,avec:COCKTAILS.avec(r),s:r.s,...grand(r)}));
  const d=dessus(''),t=el('header'),x=bouton('✕','x',()=>d.remove());x.setAttribute('aria-label','Fermer');t.append(el('h2','','Laisse faire le hasard'),x);d.append(t,ARDOISE.rouleau({L:Q,bouton:'Je prends !',prend:x=>{d.remove();vue='c';choix=x.n;ann='';peint();lance()}}))}
async function commande(b){if(cours)return;cours=true;ann='';peint();const ok=await APPLIS.soif.envoie({b});cours=false;clearTimeout(tFin);
  if(ok){try{navigator.vibrate&&navigator.vibrate(90)}catch(e){}fete(b);choix=null;ann=['ok','C’est noté : '+b+' !'];tFin=setTimeout(()=>{ann='';peint()},4000)}else ann=['','L’écran n’a pas répondu. Réessaie.'];peint()}
/* la commande est partie : on le dit en grand, un instant, avec la photo si c'est un cocktail */
function fete(b){const r=window.COCKTAILS&&COCKTAILS.R.find(r=>r.n===b),d=dessus('bok');if(r){const i=el('i'),p=grand(r);i.style.background=p.c+' url('+new URL(p.g,RACINE).href+') center/cover';d.append(i)}d.append(el('b','','C’est noté, '+(moi().n||'à toi')+' !'),el('p','',b));d.onclick=()=>d.remove();setTimeout(()=>d.remove(),2600)}
window.BOISSONS_TEL={entend,ouvre,ferme,get prete(){return liste().some(x=>x.g!=='m')},get etat(){return E}};
})();
