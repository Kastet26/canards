/* La liste des boissons sur le téléphone d'un invité : ce qu'ouvre « J'ai soif ! » quand l'hôte a rempli sa liste (boissons/, lib/boissons.js).
   Il voit ce qu'il y a à boire et les cocktails possibles (lib/cocktails.js, montrés par lib/ardoise.js en pages qu'on tourne), en touche un, et c'est commandé : son prénom et sa boisson paraissent sur les
   écrans et sur la télécommande. Il peut annuler tant que ce n'est pas servi, et son téléphone le prévient quand son verre arrive.
   Chargé par lib/applis.js à la première annonce. BOISSONS_TEL.prete : il y a une liste. Il ne sait que lire la liste : les ordres sont décrits dans boissons.js. */
(()=>{
const RACINE=new URL('../',document.currentScript.src),G=[['s','Sans alcool'],['b','Bières et cidres'],['v','Vins et bulles'],['a','Alcools et liqueurs'],['c','Boissons chaudes'],['x','Autres']];
let E={L:{},C:{}},h='',veut='',tQ=0,boite=null,vue='l',choix=null,cours=false,sonNom=false,ann='',saisi='',rec=null,tFin=0;const suivi=new Map();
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
#bo-f button:not(.ar *){font:inherit;color:inherit;border:0;margin:0;cursor:pointer;touch-action:manipulation}#bo-f button:focus-visible,#bo-f input:focus-visible{outline:3px solid #fff;outline-offset:2px}
#bo-f header{flex:none;display:flex;align-items:center;gap:8px}#bo-f h2{flex:1;margin:0;padding-left:6px;font:800 21px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#bo-f button.x{flex:none;width:52px;height:54px;border-radius:15px;background:#394243;font-size:20px}
#bo-f .on{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:5px;padding:5px;border-radius:15px;background:#14191acc}#bo-f .on button{min-height:44px;border-radius:11px;background:none;font-weight:700}#bo-f .on button[aria-pressed=true]{background:#f4f1e8;color:#1d2224}
#bo-f .li{flex:1;min-height:0;position:relative}#bo-f .li>div{position:absolute;inset:0}
#bo-f .fi{flex:none;height:58px;display:flex;align-items:center;gap:12px;overflow:hidden;border-radius:14px;background:#14191acc}#bo-f .fi i{flex:none;width:66px;height:100%;background:center 46%/cover}#bo-f .fi p{flex:1;margin:0;padding-right:12px;font-size:16px;line-height:1.2}#bo-f .fi p:first-child{padding-left:14px;color:#c6cfca}#bo-f .fi b{color:#8fe3bb}
#bo-f .mi{flex:none;display:flex;flex-wrap:wrap;gap:6px}#bo-f .mi:empty{display:none}#bo-f .mi div{display:flex;align-items:center;max-width:100%;padding-left:14px;border-radius:13px;background:#2a5145}#bo-f .mi span{min-width:0;font-size:15.5px;line-height:1.15}#bo-f .mi button{flex:none;width:46px;height:44px;background:none;font-size:17px}
#bo-f footer{flex:none;display:flex;flex-direction:column;gap:7px;text-align:center}#bo-f p,#bo-f input{max-width:none}#bo-f footer p{margin:0;font-size:15px;color:#c6cfca}#bo-f footer p.ok{padding:14px 0;color:#8fe3bb;font-weight:800;font-size:19px;line-height:26px}
#bo-f footer button{min-height:54px;padding:6px 18px;border-radius:15px;background:#394243;line-height:1.15}#bo-f footer .go{background:#ffd66b;color:#1d1418;font-weight:800;font-size:18.5px}#bo-f .go:disabled{opacity:.55}
#bo-f input{width:100%;min-height:50px;padding:0 14px;border-radius:14px;border:2px solid #ffd66b;background:#fffaf0;color:#1d1418;font:700 18px system-ui,sans-serif}#bo-f footer .loi{font-size:12.5px;line-height:1.1;color:#aab5b0}@media(max-height:430px){#bo-f footer .loi{display:none}}`;
const charge=()=>window.COCKTAILS&&window.ARDOISE?Promise.resolve():rec||(rec=Promise.all(['lib/cocktails.js?v=3','lib/ardoise.js?v=3'].map(f=>new Promise((ok,non)=>{const s=document.createElement('script');s.src=new URL(f,RACINE).href;s.onload=()=>ok();s.onerror=non;document.head.append(s)}))).catch(e=>{rec=null;throw e}));
function ouvre(){if(boite||!document.body)return;if(!document.getElementById('bo-s')){const s=el('style');s.id='bo-s';s.textContent=CSS;document.head.append(s)}
  boite=el('div');boite.id='bo-f';boite.t0=Date.now();boite.setAttribute('role','dialog');boite.setAttribute('aria-label','Qu’est-ce qu’on te sert ?');const d=el('div'),t=el('header'),x=el('button','x','✕'),li=el('div','li');x.type='button';x.setAttribute('aria-label','Fermer');x.onclick=ferme;t.append(el('h2','','Qu’est-ce qu’on te sert ?'),el('div','on'),x);li.append(el('div','lL'),el('div','lC'));
  d.append(t,el('div','mi'),li,el('div','fi'),el('footer'));boite.append(d);document.body.append(boite);choix=null;ann='';sig={};peint();charge().then(peint,()=>{});boite.t=setInterval(peint,2000)}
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
  if(window.ARDOISE){if(vue==='l')ARDOISE.carte(q('.lL'),{genre:'mots',F:G.map(([k,nom])=>({k,nom,court:ARDOISE.COURT[k],c:ARDOISE.COUL[k],L:L.filter(x=>x.g===k).map(x=>({id:x.n,n:x.n}))})).filter(f=>f.L.length),choisi:n=>n===choix,touche:prend});
    else ARDOISE.carte(q('.lC'),{genre:'verres',F:COCKTAILS.familles(K),choisi:k=>!!choix&&COCKTAILS.par(k).n===choix,touche:(k,r)=>prend(r.n)})}
  /* ce qu'il y a dans le cocktail touché ; la place est gardée, pour que les pages ne bougent pas */
  q('.fi').hidden=vue!=='c';partie('.fi',[vue,choix],()=>{const k=vue==='c'&&choix&&K.find(k=>k.r.n===choix);if(!k)return[el('p','',vue==='c'?'Touche un cocktail pour voir ce qu’il y a dedans.':'')];const i=el('i'),t=el('p');i.style.backgroundImage='url('+new URL(COCKTAILS.photo(k.r,true),RACINE).href+')';if(k.r.s)t.append(el('b','','Sans alcool. '));t.append(COCKTAILS.avec(k.r));return[i,t]});
  const nom=moi().n,tot=N-boite.t0<8000;
  partie('footer',[choix,cours,ann,bon,!!nom||!sonNom,tot],()=>{const P=[];if(ann)P.push(el('p',ann[0],ann[1]));else if(!bon)P.push(el('p','',tot?'On cherche les écrans de la soirée…':'Les écrans de la soirée ne répondent pas pour l’instant.'));
    let i=null;if(!nom&&choix&&sonNom){i=el('input');i.placeholder='Ton prénom';i.setAttribute('aria-label','Ton prénom');i.maxLength=12;i.autocomplete='off';/* le pied peut être redessiné pendant qu'on écrit */i.value=saisi;i.oninput=()=>{saisi=i.value};if(document.activeElement&&document.activeElement.matches('#bo-f footer input'))setTimeout(()=>i.focus());P.push(i)}
    if(choix){const b=bouton(cours?'Ça part…':'Commander : '+choix,'go',()=>{if(!nom&&!i){sonNom=true;peint();const n=boite.querySelector('footer input');if(n)n.focus();return}if(i){const n=i.value.trim().slice(0,12);if(!n){i.focus();return}try{localStorage.setItem('cn_nom',n)}catch(e){}}commande(choix)});b.disabled=cours||!bon;P.push(b)}
    else if(!ann||ann[0]!=='ok'){const b=bouton('Mon verre est vide, surprends-moi','rien',()=>commande('Une surprise'));b.disabled=cours||!bon;P.push(b)}
    P.push(el('p','loi','L’alcool, avec modération.'));return P})}
async function commande(b){if(cours)return;cours=true;ann='';peint();const ok=await APPLIS.soif.envoie({b});cours=false;clearTimeout(tFin);
  if(ok){try{navigator.vibrate&&navigator.vibrate(90)}catch(e){}choix=null;ann=['ok','C’est noté : '+b+' !'];tFin=setTimeout(()=>{ann='';peint()},4000)}else ann=['','L’écran n’a pas répondu. Réessaie.'];peint()}
window.BOISSONS_TEL={entend,ouvre,ferme,get prete(){return liste().some(x=>x.g!=='m')},get etat(){return E}};
})();
