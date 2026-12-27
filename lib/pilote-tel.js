/* Le pilote automatique de la soirée, sur le téléphone d'un invité (chargé par lib/applis.js à la première annonce).
   L'écran qui tient le programme (ensemble/pilote.js) redit toutes les trois secondes, sur jeuxausol-soiree-v1/<soirée>/a/pilote, ce qui
   attend les invités, chiffré avec la clé de la soirée :
     {an:{id,n,s,dans}}            le prochain jeu, annoncé : son nom, la consigne, les secondes avant le départ
     {vo:{id,dans,c:[[nom,image]…],v:[voix…],g}}   un vote entre trois jeux ; g : l'indice du gagnant une fois le vote clos, sinon -1
   Le téléphone montre un bandeau en haut de la page où il se trouve (accueil de la soirée, photos, missions, juke-box…) et, pour le vote,
   une feuille à trois boutons. Il répond sur …/v/<son id> : {id, v : le vote, c : son choix}. On peut changer d'avis tant que le vote est ouvert.
   Rien de tout cela n'apparaît pendant un jeu : les pages de jeu ne chargent pas lib/applis.js. */
(()=>{
const A=window.APPLIS;if(!A||window.PILOTE_TEL)return;
const RACINE=new URL('../',document.currentScript.src),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const lit=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const propre=(s,n)=>String(s==null?'':s).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n||60),mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const moi=()=>{let i='';try{i=localStorage.getItem('cn_id')||'';if(!i){i=Math.random().toString(36).slice(2,10).padEnd(8,'0');localStorage.setItem('cn_id',i)}}catch(e){}return i};
let E=null,recu=0,bandeau=null,feuille=null,sig='',vus=lit('geogame_pilote_vu'),choix=lit('geogame_pilote_vote'),envois=0;
const style=()=>{if(document.getElementById('pilt-s'))return;const s=el('style');s.id='pilt-s';s.textContent=`
#pilt-b{position:fixed;left:8px;right:8px;top:max(8px,env(safe-area-inset-top));z-index:9990;display:flex;align-items:center;gap:10px;max-width:520px;margin:0 auto;padding:10px 10px 10px 14px;border-radius:18px;background:#1d1418;color:#fbf6ee;box-shadow:0 0 0 2px #ffd23f,0 10px 30px rgba(0,0,0,.55);font:700 15px/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-tap-highlight-color:transparent;transition:transform .35s cubic-bezier(.2,1.2,.4,1),opacity .35s}
#pilt-b.entre{transform:translateY(-130%);opacity:0}
#pilt-b div{flex:1;min-width:0}#pilt-b b{display:block;font-size:16.5px;font-weight:800;color:#ffd23f}#pilt-b span{display:block;font-size:14px;color:#e6d9de}
#pilt-b button{flex:none;min-height:44px;min-width:44px;padding:0 16px;border:0;border-radius:13px;background:#ffd23f;color:#1d1418;font:800 15.5px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;touch-action:manipulation}
#pilt-b button.x{background:#463440;color:#fbf6ee;padding:0;font-size:18px}
#pilt-f{position:fixed;inset:0;z-index:9995;display:flex;align-items:flex-end;justify-content:center;background:rgba(8,6,10,.7);font:700 17px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fbf6ee;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
#pilt-f>div{width:100%;max-width:520px;max-height:100%;overflow:auto;box-sizing:border-box;padding:22px 16px calc(16px + env(safe-area-inset-bottom));border-radius:26px 26px 0 0;background:#231820;display:flex;flex-direction:column;gap:12px;box-shadow:0 -10px 40px rgba(0,0,0,.5)}
#pilt-f h2{margin:0;font:800 25px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center}
#pilt-f p{margin:0;text-align:center;color:#d8c9cf;font-size:15px;font-variant-numeric:tabular-nums}
#pilt-f .c{display:grid;grid-template-columns:96px 1fr auto;gap:4px 12px;align-items:center;width:100%;padding:8px;border:0;border-radius:18px;background:#33232c;color:inherit;font:inherit;text-align:left;touch-action:manipulation}
#pilt-f .c img{grid-row:span 2;width:96px;height:64px;object-fit:cover;border-radius:12px;background:#1d1418}
#pilt-f .c b{font-size:18px;font-weight:800;line-height:1.15;align-self:end}#pilt-f .c i{grid-column:2;align-self:start;height:7px;border-radius:99px;background:#4d3a45;overflow:hidden}#pilt-f .c u{display:block;height:100%;width:0;background:#ffd23f;border-radius:99px;transition:width .4s}
#pilt-f .c em{grid-row:1/span 2;grid-column:3;min-width:1.5em;padding-right:6px;text-align:right;font:800 21px/1 system-ui,sans-serif;font-style:normal;color:#ffd23f}
#pilt-f .c[aria-pressed=true]{background:#ffd23f;color:#1d1418}#pilt-f .c[aria-pressed=true] em{color:#1d1418}#pilt-f .c[aria-pressed=true] i{background:#1d141833}#pilt-f .c[aria-pressed=true] u{background:#1d1418}
#pilt-f .x{align-self:center;min-height:48px;padding:0 26px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:none;color:inherit;font:inherit}
#pilt-f button:focus-visible,#pilt-b button:focus-visible{outline:3px solid #fff;outline-offset:2px}
@media (prefers-reduced-motion:reduce){#pilt-b{transition:none}}`;document.head.append(s)};
const vibre=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},note=k=>{vus[k]=Date.now();for(const i in vus)if(Date.now()-vus[i]>6*3600e3)delete vus[i];ecrit('geogame_pilote_vu',vus)};
const vote=()=>E&&E.vo&&typeof E.vo.id==='string'&&Array.isArray(E.vo.c)&&E.vo.c.length>1?E.vo:null,annonce=()=>E&&E.an&&typeof E.an.id==='string'?E.an:null,monChoix=v=>choix.v===v.id&&choix.s===A.soiree?choix.c:-1;

async function entend(m){if(!m||typeof m.x!=='string'||m.x.length>6000)return;const C=await A.coffre('pilote'),o=C&&await C.lit(m.x);if(!o||typeof o!=='object')return;E=o;recu=Date.now();peint()}
async function envoie(v,c){const C=await A.coffre('pilote'),S=window.SALON,id=moi();if(!C||!S||!S.dit)return;const k=++envois,x=JSON.stringify({x:await C.ecrit({id,v:v.id,c})}),dit=()=>S.dit('v/'+id,x);
  /* le relais ne garantit rien : on le redit deux fois */
  dit();let n=0;const r=setInterval(()=>{if(k!==envois||++n>2)clearInterval(r);else dit()},1300)}
function choisit(v,c){choix={v:v.id,c,s:A.soiree};ecrit('geogame_pilote_vote',choix);vibre(40);envoie(v,c);sig='';peint()}
function fermeFeuille(){if(feuille){feuille.remove();feuille=null}}
function ouvreFeuille(){const v=vote();if(!v||feuille||!document.body)return;style();feuille=el('div');feuille.id='pilt-f';feuille.setAttribute('role','dialog');feuille.setAttribute('aria-label','Vote : quel jeu ensuite ?');
  const d=el('div'),x=el('button','x','Fermer');x.type='button';x.onclick=fermeFeuille;d.append(el('h2','','Quel jeu ensuite ?'),el('p'));
  v.c.slice(0,3).forEach((c,i)=>{const b=el('button','c'),im=el('img'),bar=el('i');b.type='button';im.alt='';if(c[1]&&/^[a-z0-9/_.-]+$/i.test(c[1]))im.src=new URL(c[1],RACINE).href;bar.append(el('u'));b.append(im,el('b','',propre(c[0],40)),el('em'),bar);b.onclick=()=>{const w=vote();if(w&&w.id===v.id&&!(w.g>=0))choisit(w,i)};d.append(b)});
  d.append(x);feuille.append(d);feuille.onclick=e=>{if(e.target===feuille)fermeFeuille()};feuille.dataset.v=v.id;document.body.append(feuille);majFeuille()}
function majFeuille(){const v=vote();if(!feuille)return;if(!v||v.id!==feuille.dataset.v)return fermeFeuille();const mien=monChoix(v),clos=v.g>=0,tot=(v.v||[]).reduce((a,b)=>a+(+b||0),0),reste=v.dans-(Date.now()-recu)/1000;
  feuille.querySelector('h2').textContent=clos?'Les invités ont choisi':'Quel jeu ensuite ?';
  feuille.querySelector('p').textContent=clos?propre(v.c[v.g]&&v.c[v.g][0],40):mien<0?'Touche ton préféré · encore '+mmss(reste):'C’est noté. Tu peux changer d’avis · encore '+mmss(reste);
  [...feuille.querySelectorAll('.c')].forEach((b,i)=>{const k=+(v.v||[])[i]||0,montre=mien>=0||clos;b.setAttribute('aria-pressed',String(clos?v.g===i:mien===i));b.disabled=!!clos;b.querySelector('em').textContent=montre?k:'';b.querySelector('u').style.width=(montre&&tot?k/tot*100:0)+'%'})}
function peint(){if(!document.body)return;const T=Date.now(),vif=T-recu<12e3,v=vif?vote():null,a=vif?annonce():null;let quoi=null;
  if(v&&!(v.g>=0)){const mien=monChoix(v);if(!vus['v'+v.id]){note('v'+v.id);vibre([70,60,70]);/* la feuille s'ouvre seule, sauf si l'invité est en train d'écrire */if(!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||''))ouvreFeuille()}
    quoi={k:'v'+v.id+mien,b:'Quel jeu ensuite ?',s:()=>(mien<0?'Vote des invités':'Ton vote : '+propre(v.c[mien]&&v.c[mien][0],30))+' · encore '+mmss(v.dans-(Date.now()-recu)/1000),bouton:mien<0?'Voter':'Changer',f:ouvreFeuille}}
  else if(v&&v.g>=0&&!vus['r'+v.id]){quoi={k:'r'+v.id,b:'Les invités ont choisi',s:()=>propre(v.c[v.g]&&v.c[v.g][0],40),ferme:'r'+v.id};if(!bandeau||bandeau.dataset.k!==quoi.k)setTimeout(()=>{note('r'+v.id);sig='';peint()},9000)}
  else if(a&&!vus['a'+a.id]){const fin=recu+Math.max(0,+a.dans||0)*1000;quoi={k:'a'+a.id,b:propre(a.n,50),s:()=>{const r=(fin-Date.now())/1000;return(r>1?'Dans '+mmss(r):'C’est parti')+' · '+propre(a.s,80)},ferme:'a'+a.id};if(!bandeau||bandeau.dataset.k!==quoi.k)vibre([120,80,120])}
  majFeuille();
  if(!quoi){if(bandeau){const b=bandeau;bandeau=null;b.classList.add('entre');setTimeout(()=>b.remove(),400)}sig='';return}
  if(!bandeau||bandeau.dataset.k!==quoi.k){style();if(bandeau)bandeau.remove();bandeau=el('div','entre');bandeau.id='pilt-b';bandeau.dataset.k=quoi.k;bandeau.setAttribute('role','status');const d=el('div');d.append(el('b','',quoi.b),el('span'));bandeau.append(d);
    if(quoi.bouton){const b=el('button','',quoi.bouton);b.type='button';b.onclick=quoi.f;bandeau.append(b)}
    if(quoi.ferme){const b=el('button','x','✕');b.type='button';b.setAttribute('aria-label','Fermer');b.onclick=()=>{note(quoi.ferme);sig='';peint()};bandeau.append(b)}
    document.body.append(bandeau);bandeau.offsetWidth;bandeau.classList.remove('entre')}
  bandeau.querySelector('span').textContent=quoi.s()}
setInterval(peint,500);
window.PILOTE_TEL={entend,get etat(){return E}};
})();
