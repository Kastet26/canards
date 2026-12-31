/* La liste des boissons sur le téléphone d'un invité : ce qu'ouvre « J'ai soif ! » quand l'hôte a rempli sa liste (boissons/, lib/boissons.js).
   Il voit ce qu'il y a à boire et les cocktails possibles (lib/cocktails.js), en touche un, et c'est commandé : son prénom et sa boisson paraissent sur les
   écrans et sur la télécommande. Il peut annuler tant que ce n'est pas servi, et son téléphone le prévient quand son verre arrive.
   Chargé par lib/applis.js à la première annonce. BOISSONS_TEL.prete : il y a une liste. Il ne sait que lire la liste : les ordres sont décrits dans boissons.js. */
(()=>{
const RACINE=new URL('../',document.currentScript.src),G=[['s','Sans alcool'],['b','Bières et cidres'],['v','Vins et bulles'],['a','Alcools et liqueurs'],['c','Boissons chaudes'],['x','Autres']];
let E={L:{},C:{}},h='',veut='',tQ=0,boite=null,vue='l',choix=null,cours=false,ann='',saisi='',rec=null,tFin=0;const suivi=new Map();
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

const CSS=`#bo-f{position:fixed;inset:0;z-index:70;display:flex;align-items:flex-end;justify-content:center;background:rgba(8,10,12,.7);font:600 17px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#f4f1e8;-webkit-tap-highlight-color:transparent;text-align:left}
#bo-f *{box-sizing:border-box}#bo-f>div{width:100%;max-width:560px;height:min(92dvh,900px);display:flex;flex-direction:column;border-radius:24px 24px 0 0;background:#202527;box-shadow:0 -10px 40px rgba(0,0,0,.5);overflow:hidden}
#bo-f button{font:inherit;color:inherit;border:0;margin:0;cursor:pointer;touch-action:manipulation}#bo-f button:focus-visible,#bo-f input:focus-visible{outline:3px solid #fff;outline-offset:2px}
#bo-f header{flex:none;display:flex;align-items:center;gap:10px;padding:16px 14px 10px 18px}#bo-f h2{flex:1;margin:0;font:800 23px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#bo-f .x{width:46px;height:46px;border-radius:14px;background:#323a3d;font-size:20px}
#bo-f .on{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 14px 8px;padding:5px;border-radius:16px;background:#15191a}#bo-f .on button{min-height:46px;border-radius:12px;background:none;font-weight:700}#bo-f .on button[aria-pressed=true]{background:#f4f1e8;color:#1d2224}
#bo-f .li{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;padding:2px 14px 14px}#bo-f h3{margin:14px 4px 7px;font-size:14.5px;line-height:1.2;color:#a9c9bb}
#bo-f .bs{display:flex;flex-wrap:wrap;gap:8px}#bo-f .bs button{min-height:48px;padding:8px 16px;border-radius:14px;background:#323a3d;text-align:left}#bo-f .bs button[aria-pressed=true]{background:#ffd23a;color:#1d1418}
#bo-f .cs{display:flex;flex-direction:column;gap:8px;padding-top:6px}#bo-f .cs button{display:flex;align-items:center;gap:12px;width:100%;padding:0 14px 0 0;border-radius:16px;overflow:hidden;background:#323a3d;text-align:left}#bo-f .cs img{flex:none;width:78px;height:78px;object-fit:cover}
#bo-f .cs b{display:block;font-weight:800;font-size:18px;line-height:1.15}#bo-f .cs small{display:block;margin-top:3px;font-size:14px;line-height:1.25;color:#c6cfca}#bo-f .cs i{font-style:normal;color:#8fe0b8;font-weight:700}#bo-f .cs button[aria-pressed=true]{background:#ffd23a;color:#1d1418}#bo-f .cs button[aria-pressed=true] small,#bo-f .cs button[aria-pressed=true] i{color:#4a3a12}
#bo-f .mi{flex:none;margin:0 14px 8px;display:flex;flex-direction:column;gap:6px}#bo-f .mi div{display:flex;align-items:center;gap:10px;padding:6px 6px 6px 14px;border-radius:14px;background:#23413a}#bo-f .mi span{flex:1;min-width:0;font-size:16px;line-height:1.2}#bo-f .mi button{min-height:44px;padding:0 14px;border-radius:11px;background:#1a302a;font-size:15px}
#bo-f footer{flex:none;padding:12px 14px calc(14px + env(safe-area-inset-bottom));background:#191d1f;display:flex;flex-direction:column;gap:8px;text-align:center}#bo-f footer p{margin:0;font-size:15px;color:#c6cfca}#bo-f footer p.ok{color:#8fe0b8;font-weight:800;font-size:18px}
#bo-f .go{min-height:56px;padding:8px 18px;border-radius:16px;background:#ffd23a;color:#1d1418;font-weight:800;font-size:19px;line-height:1.15}#bo-f .go:disabled{opacity:.55}#bo-f .rien{min-height:48px;border-radius:14px;background:#323a3d}
#bo-f input{width:100%;min-height:50px;padding:0 14px;border-radius:14px;border:2px solid #ffd23a;background:#fffaf0;color:#1d1418;font:700 18px system-ui,sans-serif}#bo-f .loi{font-size:12.5px;color:#9aa5a0}`;
const charge=()=>window.COCKTAILS?Promise.resolve():rec||(rec=new Promise((ok,non)=>{const s=document.createElement('script');s.src=new URL('lib/cocktails.js',RACINE).href;s.onload=()=>ok();s.onerror=()=>{rec=null;non()};document.head.append(s)}));
function ouvre(){if(boite||!document.body)return;if(!document.getElementById('bo-s')){const s=el('style');s.id='bo-s';s.textContent=CSS;document.head.append(s)}
  boite=el('div');boite.id='bo-f';boite.t0=Date.now();boite.setAttribute('role','dialog');boite.setAttribute('aria-label','Qu’est-ce qu’on te sert ?');const d=el('div'),t=el('header'),x=el('button','x','✕');x.type='button';x.setAttribute('aria-label','Fermer');x.onclick=ferme;t.append(el('h2','','Qu’est-ce qu’on te sert ?'),x);
  d.append(t,el('div','mi'),el('div','on'),el('div','li'),el('footer'));boite.append(d);boite.onclick=e=>{if(e.target===boite)ferme()};document.body.append(boite);choix=null;ann='';sig={};peint();charge().then(peint,()=>{});boite.t=setInterval(peint,2000)}
function ferme(){if(!boite)return;clearInterval(boite.t);clearTimeout(tFin);boite.remove();boite=null}
let sig={};
/* chaque partie n'est redessinée que si elle change : la liste ne saute pas sous le doigt */
function partie(q,s,f){s=JSON.stringify(s);if(sig[q]===s)return;sig[q]=s;const e=boite.querySelector(q),y=e.scrollTop;e.replaceChildren(...f());e.scrollTop=y}
const bouton=(nom,c,f)=>{const b=el('button',c,nom);b.type='button';b.onclick=f;return b},prend=n=>{choix=choix===n?null:n;ann='';peint()};
function peint(){if(!boite)return;const L=liste(),K=window.COCKTAILS?COCKTAILS.faisables(L.map(x=>x.n)).sort((a,b)=>b.r.s-a.r.s):[],M=miennes(),N=Date.now(),bon=APPLIS.soif.dispo;if(vue==='c'&&!K.length)vue='l';
  partie('.mi',M.map(c=>[c.id,Math.floor((N-c.t)/6e4)]),()=>M.map(c=>{const d=el('div'),m=Math.floor((N-c.t)/6e4),b=bouton('Annuler','',async()=>{b.disabled=true;await APPLIS.soif.envoie({x:c.id})});d.append(el('span','',(c.b||'Un verre')+(m<1?', c’est noté':', demandé il y a '+m+' min')),b);return d}));
  boite.querySelector('.on').hidden=!K.length;boite.querySelector('.on').style.display=K.length?'':'none';
  partie('.on',[vue,K.length],()=>[['l','À boire'],['c','Cocktails ('+K.length+')']].map(([v,n])=>{const b=bouton(n,'',()=>{vue=v;boite.querySelector('.li').scrollTop=0;peint()});b.setAttribute('aria-pressed',String(v===vue));return b}));
  partie('.li',[vue,vue==='l'?L.map(x=>[x.n,x.g]):[L.length,...K.map(k=>k.r.k)],choix],()=>vue==='l'?G.flatMap(([g,nom])=>{const D=L.filter(x=>x.g===g);if(!D.length)return[];const d=el('div','bs');d.append(...D.map(x=>{const b=bouton(x.n,'',()=>prend(x.n));b.setAttribute('aria-pressed',String(choix===x.n));return b}));return[el('h3','',nom),d]}):
    [1,0].flatMap(sans=>{const D=K.filter(k=>k.r.s===sans||(!sans&&!k.r.s));if(!D.length)return[];const d=el('div','cs');d.append(...D.map(({r})=>{const b=bouton('','',()=>prend(r.n)),i=el('img'),t=el('span'),s=el('small','',COCKTAILS.recette(r,L.map(x=>x.n)).d);i.src=new URL(COCKTAILS.photo(r,true),RACINE).href;i.alt='';i.loading='lazy';t.append(el('b','',r.n),s);b.append(i,t);b.setAttribute('aria-pressed',String(choix===r.n));return b}));return[el('h3','',sans?'Sans alcool':'Avec alcool'),d]}));
  const nom=moi().n,tot=N-boite.t0<8000;
  partie('footer',[choix,cours,ann,bon,!!nom,tot],()=>{const P=[];if(ann)P.push(el('p',ann[0],ann[1]));else if(!bon)P.push(el('p','',tot?'On cherche les écrans de la soirée…':'Les écrans de la soirée ne répondent pas pour l’instant.'));
    let i=null;if(!nom&&choix){i=el('input');i.placeholder='Ton prénom';i.setAttribute('aria-label','Ton prénom');i.maxLength=12;i.autocomplete='off';/* le pied peut être redessiné pendant qu'on écrit */i.value=saisi;i.oninput=()=>{saisi=i.value};if(document.activeElement&&document.activeElement.matches('#bo-f footer input'))setTimeout(()=>i.focus());P.push(i)}
    if(choix){const b=bouton(cours?'Ça part…':'Commander : '+choix,'go',()=>{if(i){const n=i.value.trim().slice(0,12);if(!n){i.focus();return}try{localStorage.setItem('cn_nom',n)}catch(e){}}commande(choix)});b.disabled=cours||!bon;P.push(b)}
    else if(!ann||ann[0]!=='ok'){const b=bouton('Mon verre est vide, surprends-moi','rien',()=>commande('Une surprise'));b.disabled=cours||!bon;P.push(b)}
    P.push(el('p','loi','L’abus d’alcool est dangereux pour la santé, à consommer avec modération.'));return P})}
async function commande(b){if(cours)return;cours=true;ann='';peint();const ok=await APPLIS.soif.envoie({b});cours=false;clearTimeout(tFin);
  if(ok){try{navigator.vibrate&&navigator.vibrate(90)}catch(e){}choix=null;ann=['ok','C’est noté : '+b+' !'];tFin=setTimeout(()=>{ann='';peint()},4000)}else ann=['','L’écran n’a pas répondu. Réessaie.'];peint()}
window.BOISSONS_TEL={entend,ouvre,ferme,get prete(){return liste().some(x=>x.g!=='m')},get etat(){return E}};
})();
