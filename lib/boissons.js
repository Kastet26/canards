/* Les boissons de la soirée : ce qu'il y a à boire, et qui veut quoi. Une seule liste pour toute la maison, que chaque appareil de l'hôte peut changer.

   CE QUI EST GARDÉ. localStorage « geogame_boissons » : {L : la liste, C : les commandes}.
     L : {clé : {n : nom, g : rubrique (GROUPES de lib/cocktails.js), e : 1 il n'y en a plus, o : 1 dans la liste, 0 retirée, t : dernier geste}}   sans limite de temps
     C : {clé : {p : prénom, b : boisson ('' : « mon verre est vide »), i : le téléphone de l'invité ou '', t : quand, s : 0 en attente, 1 servie, 2 annulée, m : dernier geste}}   14 h
     BOISSONS.liste()          [{id,n,g,e}] rangées par rubrique, puis par nom        BOISSONS.noms()   ce qu'il reste vraiment (pour COCKTAILS)
     BOISSONS.aBoire()         la même sans la rubrique m, le frais des recettes (citrons, menthe…) : ce qu'on montre et ce qui se commande
     BOISSONS.ajoute(texte)    une ou plusieurs boissons, séparées par des virgules ou des retours à la ligne ; rend celles qui sont entrées
     BOISSONS.change(id,{n,g,e})   BOISSONS.retire(id)   BOISSONS.remet(id)   BOISSONS.vide()
     BOISSONS.commandes()      les commandes en attente, la plus ancienne d'abord     BOISSONS.commande({p,b})   BOISSONS.sert(id)   BOISSONS.annule(id)   BOISSONS.attend(id)
     BOISSONS.prenoms()        les prénoms déjà servis ce soir                        BOISSONS.surChange(f)      prévenu à chaque changement ; rend de quoi arrêter

   D'UN APPAREIL À L'AUTRE. Aucun n'est le chef : les écrans de la soirée (ensemble/), la télécommande et la page boissons/ ont chacun la liste, et le geste le
   plus récent l'emporte, boisson par boisson et commande par commande. Tout passe sur jeuxausol-soiree-v1/<soirée>/a/boissons :
     {j:'boissons/', h : empreinte, n : combien}                    toutes les 4 secondes, en clair (elle ne dit rien de la liste)
     {j:'boissons/', h, x : chiffré({d : la liste et les commandes, p : preuve})}   à chaque changement, et quand un autre annonce une empreinte différente
   La preuve (APPLIS.preuve) n'est à la portée que des appareils de l'hôte : un téléphone d'invité lit la liste, il ne peut pas la changer.
   LES INVITÉS. lib/boissons-tel.js montre la liste sous « J'ai soif ! » et envoie {id,n,k,b : la boisson} par le même chemin que le bouton
   (…/s/<id>, voir ensemble.js) ; {x : clé} annule sa propre commande. Un téléphone qui arrive demande la liste sur …/f/<id> : {bo:1}. */
(()=>{
const CLE='geogame_boissons',H14=14*3600e3,MAXL=160,MAXC=150,G=['s','b','v','a','c','m','x'],suivis=new Set(),SIROP=/sirop|grenadine|orgeat|canadou/i;   /* m : le frais et l'épicerie (citrons, menthe…), pour les recettes seulement. Les listes d'avant y rangeaient aussi les sirops */
const propre=(s,n)=>String(s||'').replace(/[\u0000-\u001f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,n),plat=s=>propre(s,60).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30);
const bonT=t=>t>0&&t<Date.now()+864e5?Math.round(t):0;
function net(o){const r={L:{},C:{}};if(!o||typeof o!=='object')return r;
  if(o.L&&typeof o.L==='object')for(const k of Object.keys(o.L).slice(0,400)){const x=o.L[k];if(!/^[a-z0-9-]{1,36}$/.test(k)||!x)continue;const n=propre(x.n,40),t=bonT(x.t),g=x.g==='m'&&SIROP.test(n)?'s':x.g;if(n&&t)r.L[k]={n,g:G.includes(g)?g:'x',e:x.e?1:0,o:x.o?1:0,t}}
  if(o.C&&typeof o.C==='object')for(const k of Object.keys(o.C).slice(0,400)){const x=o.C[k];if(!/^[a-z0-9-]{3,32}$/i.test(k)||!x)continue;const t=bonT(x.t),m=bonT(x.m);if(t&&m&&Date.now()-t<H14)r.C[k]={p:propre(x.p,14)||'Quelqu’un',b:propre(x.b,48),i:propre(x.i,12),t,s:[0,1,2].includes(x.s)?x.s:0,m}}
  return r}
const lit=()=>{try{return net(JSON.parse(localStorage.getItem(CLE)))}catch(e){return net()}};
let E=lit();
/* on ne garde pas tout sans fin : les plus vieilles lignes retirées ou servies s'en vont d'abord */
function range(){const T=Date.now();for(const k in E.C)if(T-E.C[k].t>H14)delete E.C[k];
  const c=Object.keys(E.C);if(c.length>MAXC)for(const k of c.filter(k=>E.C[k].s).sort((a,b)=>E.C[a].m-E.C[b].m).slice(0,c.length-MAXC))delete E.C[k];
  const l=Object.keys(E.L);if(l.length>MAXL)for(const k of l.filter(k=>!E.L[k].o).sort((a,b)=>E.L[a].t-E.L[b].t).slice(0,l.length-MAXL))delete E.L[k]}
function empreinte(){let n=2166136261;const s=[...Object.keys(E.L).sort().map(k=>{const x=E.L[k];return k+x.n+x.g+x.e+x.o+x.t}),...Object.keys(E.C).sort().map(k=>k+E.C[k].s+E.C[k].m)].join('|');for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619)>>>0;
  return Object.keys(E.L).length+'.'+Object.keys(E.C).length+'.'+n.toString(36)}
const previent=()=>{for(const f of[...suivis])try{f()}catch(e){suivis.delete(f)}},garde=()=>{range();try{localStorage.setItem(CLE,JSON.stringify(E))}catch(e){}previent()};
/* la réunion de deux états ; vrai si le nôtre a changé */
function reunit(o){const N=net(o);let c=false;
  for(const k in N.L){const x=E.L[k],y=N.L[k];if(!x||y.t>x.t||(y.t===x.t&&JSON.stringify(y)>JSON.stringify(x))){E.L[k]=y;c=true}}
  for(const k in N.C){const x=E.C[k],y=N.C[k];if(!x){E.C[k]=y;c=true;continue}const t=Math.min(x.t,y.t);if(y.m>x.m||(y.m===x.m&&y.s>x.s)){E.C[k]={...y,t};c=true}else if(t<x.t)x.t=t}
  if(c)garde();return c}
/* un geste d'ici : on le garde, on le dit aux autres */
const fait=()=>{garde();envoie(120)};
const pose=(k,x)=>{E.L[k]={...x,t:Math.max(Date.now(),(E.L[k]?E.L[k].t:0)+1)}},touche=(k,s)=>{const c=E.C[k];if(!c||c.s===s)return false;c.s=s;c.m=Math.max(Date.now(),c.m+1);fait();return true};
const rubrique=n=>window.COCKTAILS?COCKTAILS.lit(n).g:'x';

/* ---------- la liaison ---------- */
let fil=null,tEnv=0,dEnv=0;const redits=new Map();
function envoie(ms){if(!fil||tEnv)return;tEnv=setTimeout(async()=>{tEnv=0;dEnv=Date.now();const C=await APPLIS.coffre('boissons');if(!C||!fil)return;const h=empreinte(),d=JSON.stringify(E);fil.dit({j:'boissons/',h,x:await C.ecrit({d,p:await APPLIS.preuve('boissons '+d)})})},Math.max(ms,dEnv+1200-Date.now()))}
setInterval(()=>{if(fil)fil.dit({j:'boissons/',h:empreinte(),n:Object.values(E.L).filter(x=>x.o).length})},4000);
/* un autre n'a pas la même liste : on donne la nôtre, sans la redire sans fin à qui ne la prend pas */
function ecart(h){const c=empreinte()+' '+h,n=redits.get(c)||0;if(redits.size>60)redits.clear();redits.set(c,n+1);if(n<4||n%15===0)envoie(150+Math.random()*700)}
async function recoit(m){if(!m||typeof m.h!=='string'||!fil)return;
  if(typeof m.x!=='string'){if(m.h!==empreinte())ecart(m.h);return}
  if(m.x.length>90000||m.h===empreinte())return;const C=await APPLIS.coffre('boissons'),o=C&&await C.lit(m.x);if(!o||typeof o.d!=='string'||!o.p||o.p!==await APPLIS.preuve('boissons '+o.d))return;
  try{reunit(JSON.parse(o.d))}catch(e){return}if(empreinte()!==m.h)ecart(m.h)}

const B=window.BOISSONS={G,plat,propre,empreinte,
  liste:()=>Object.keys(E.L).filter(k=>E.L[k].o).map(id=>({id,...E.L[id]})).sort((a,b)=>G.indexOf(a.g)-G.indexOf(b.g)||a.n.localeCompare(b.n,'fr')),
  aBoire:()=>B.liste().filter(x=>x.g!=='m'),
  noms:()=>B.liste().filter(x=>!x.e).map(x=>x.n),
  a:n=>{const k=plat(n);return B.liste().find(x=>plat(x.n)===k)||null},
  ajoute(texte,g){const R=[];for(const s of String(texte).split(/[,;\n]+/)){let n=propre(s,40);if(!n)continue;n=n[0].toUpperCase()+n.slice(1);const d=B.a(n);
      if(d){if(d.e)pose(d.id,{n:d.n,g:d.g,e:0,o:1});R.push(d.id);continue}
      let k=plat(n)||'b'+Date.now().toString(36);if(E.L[k]&&E.L[k].o)k=(k+'-'+Date.now().toString(36)).slice(0,36);if(B.liste().length>=MAXL-20)break;pose(k,{n,g:G.includes(g)?g:rubrique(n),e:0,o:1});R.push(k)}
    if(R.length)fait();return R},
  change(id,o){const x=E.L[id];if(!x)return;const n=o.n===undefined?x.n:propre(o.n,40)||x.n;pose(id,{n,g:G.includes(o.g)?o.g:x.g,e:o.e===undefined?x.e:o.e?1:0,o:1});fait()},
  retire(id){const x=E.L[id];if(!x||!x.o)return;pose(id,{...x,o:0});fait()},
  remet(id){const x=E.L[id];if(!x||x.o)return;pose(id,{...x,o:1});fait()},
  vide(){for(const x of B.liste())pose(x.id,{n:x.n,g:x.g,e:0,o:0});for(const k in E.C)if(!E.C[k].s){E.C[k].s=2;E.C[k].m=Math.max(Date.now(),E.C[k].m+1)}fait()},
  commandes:()=>Object.keys(E.C).filter(k=>!E.C[k].s).map(id=>({id,...E.C[id]})).sort((a,b)=>a.t-b.t),
  commande({p,b,i,k}){const T=Date.now(),t=bonT(k)||T,id=(i?propre(i,12).replace(/[^a-z0-9]/gi,'')+'-':'h'+Math.random().toString(36).slice(2,6)+'-')+t.toString(36);if(E.C[id])return'';
    E.C[id]={p:propre(p,14)||'Quelqu’un',b:propre(b,48),i:propre(i,12),t:T,s:0,m:t};fait();return id},
  sert:id=>touche(id,1),annule:id=>touche(id,2),attend:id=>touche(id,0),
  prenoms(){const V=new Map();for(const c of Object.values(E.C).sort((a,b)=>b.t-a.t))if(c.p!=='Quelqu’un'&&!V.has(plat(c.p)))V.set(plat(c.p),c.p);return[...V.values()].slice(0,24)},
  surChange(f){suivis.add(f);return()=>suivis.delete(f)},
  /* l'appel d'un téléphone (déjà déchiffré) : {b} commande, {x} annule. Rend null si ce n'est ni l'un ni l'autre, sinon {b : la boisson à annoncer, ou ''} */
  appel(o,nom){if(typeof o.x==='string'){const c=E.C[o.x];if(c&&c.i===o.id&&!c.s)touche(o.x,2);return{b:''}}
    if(typeof o.b!=='string'||!propre(o.b,48))return null;if(B.commandes().filter(c=>c.i===o.id).length>=8)return{b:''};return{b:B.commande({p:nom,b:o.b,i:o.id,k:o.k})?propre(o.b,48):''}},
  relie(f){fil=f;envoie(900)},demande(){envoie(200)},recoit,reunit};
/* un autre onglet ou un autre cadre du même appareil vient de changer la liste */
addEventListener('storage',e=>{if(e.key===CLE)reunit(lit())});

/* ---------- sur un écran de la soirée (ensemble/index.html) ---------- */
if(window.ENSEMBLE){const S=window.ENSEMBLE;B.relie({dit:o=>S.R&&S.R.dit(S.SUJ+'/a/boissons',o)});S.greffe({autre({m}){if(m&&m.bo===1)B.demande()}})}

/* ---------- sur la télécommande (ensemble/m.html) : qui veut quoi, tout en haut, et la liste dans une fenêtre ---------- */
function tele(T){const{el,bouton,dit}=T,$=i=>document.getElementById(i);B.relie({dit:o=>T.R.dit(T.SUJ+'/a/boissons',o)});
  const s1=el('section'),ul=el('ul'),s2=el('section'),carte=el('div','carte'),mot=el('p','aide'),l=el('div','ligne cmd');s1.id='sCom';s1.hidden=true;ul.className='soifs';s1.append(el('h2','','Qui veut quoi'),ul);
  const bL=bouton('',()=>ouvre(''),'vif');l.append(bL,bouton('Noter une commande',()=>ouvre('commande')));carte.append(mot,l);s2.id='sBoi';s2.append(el('h2','','Les boissons'),carte);
  $('sSoif').after(s1);$('ecrans').closest('section').after(s2);
  const st=el('style');st.textContent='.soifs{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.soifs li{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 16px;border-radius:16px;background:#23413a;box-shadow:inset 0 0 0 1px #8fe0b833}.soifs li div{flex:1;min-width:0}.soifs b{display:block;font-size:19px;font-weight:800;line-height:1.15}.soifs small{color:#bfe0d0;font-size:14.5px}#boi{width:100vw;height:100dvh;max-width:none;border-radius:0}#boi>div{height:100%;padding:0;gap:0}#boi .haut{padding:12px 16px}#boi iframe{flex:1;width:100%;border:0;display:block;background:#202527}';document.head.append(st);
  const d=el('dialog'),c=el('div'),h=el('div','haut');d.id='boi';h.append(el('h3','','Les boissons'),bouton('Fermer',()=>d.close(),'pt'));c.append(h);d.append(c);document.body.append(d);
  d.addEventListener('close',()=>{const f=c.querySelector('iframe');if(f)f.remove()});
  function ouvre(v){if(d.open)return;const f=el('iframe');f.title='Les boissons';f.src='../boissons/?integre=1'+(v?'&vue='+v:'');c.append(f);d.showModal()}
  let sig='',connus=null;
  function peint(){const C=B.commandes(),L=B.aBoire(),N=Date.now(),K=window.COCKTAILS&&L.length?COCKTAILS.faisables(B.noms()).length:0,s=JSON.stringify([C.map(c=>[c.id,c.p,c.b,Math.floor((N-c.t)/6e4)]),L.length,K]);
    if(connus&&C.some(c=>!connus.has(c.id)&&c.i))try{navigator.vibrate&&navigator.vibrate([180,90,180])}catch(e){}connus=new Set(C.map(c=>c.id));
    if(s===sig)return;sig=s;s1.hidden=!C.length;
    ul.replaceChildren(...C.map(c=>{const li=el('li'),x=el('div'),m=Math.floor((N-c.t)/6e4);x.append(el('b','',c.b||'Verre vide'),el('small','','pour '+c.p+(m<1?', à l’instant':', depuis '+m+' min')));
      li.append(x,bouton('Servi',()=>{B.sert(c.id);dit((c.b||'Un verre')+' pour '+c.p+' : servi.')},'vif'));return li}));
    bL.textContent=L.length?'Modifier la liste':'Faire la liste';
    mot.textContent=L.length?L.length+(L.length>1?' boissons':' boisson')+' dans la liste, '+(K?K+(K>1?' cocktails possibles':' cocktail possible'):'aucun cocktail possible pour l’instant')+'. Les invités commandent avec « J’ai soif ! ».':'Note ce qu’il y a à boire : GeoBoum perso propose les cocktails possibles, et les invités commandent depuis leur téléphone.'}
  T.peints.push(peint);B.surChange(peint);peint()}
if(window.TELE)tele(window.TELE);else if(document.getElementById('jeux')&&document.getElementById('sSoif'))document.addEventListener('tele-prete',()=>tele(window.TELE),{once:true});
})();
