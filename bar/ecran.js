/* Le bar au mur : ce fichier tient les commandes et relie les morceaux. L'affichage est dans mur.js, la carte dans carte.js.

   Une commande passe par trois états : 0 elle attend, 1 quelqu'un la prépare, 2 elle est prête (puis on vient la chercher).
   N'importe quel invité peut préparer le verre d'un autre, ou le sien : pas de barman attitré, pas d'arbitre.
   - Le « chef » est l'écran qui tient le bar : il garde les commandes (14 h, dans ce navigateur) et répond aux téléphones.
   - Les autres écrans « recopient » (#suit=CODE) : ils reçoivent les mêmes messages que les téléphones et dessinent le même mur.
   Sujets : jeuxausol-bar-v1/<code>/j/<id> présence, /a/<id> demande, /r/<id> réponse, /e état (pour les téléphones et les écrans qui recopient).
   Réglages en tête : REG. */
{
const REG={file:30,          // commandes en même temps, au plus
  pretGarde:240,             // secondes pendant lesquelles un verre prêt reste affiché si personne ne dit « je l'ai »
  prepaMax:20*60,            // une préparation oubliée s'efface après ce temps
  attenteMax:45*60,          // une commande que personne ne prépare aussi
  garde:14*3600e3};          // la soirée est gardée 14 heures
const $=i=>document.getElementById(i),el=MUR.el,pl=MUR.pl,ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}},ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){return null}},
  now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join(''),CODE=/^[A-Z]{4}$/;
const nettoie=(n,l,d='')=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,l)||d;
const CADRE=window!==parent,QUOI=matchMedia('(pointer:coarse)').matches?(Math.min(screen.width,screen.height)<600?'téléphone':'tablette'):'ordinateur';

/* ---------- comment cette page a été ouverte ---------- */
{const h=new URLSearchParams(location.hash.slice(1)),s=(h.get('suit')||'').toUpperCase();if(CODE.test(s))ss('bar_suit',s);
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);addEventListener('hashchange',()=>location.reload())}
let suit=ss('bar_suit');if(!CODE.test(suit||''))suit='';APPLIS.copie=!!suit;
let code=suit||ls('bar_code');if(!CODE.test(code||'')){code=gen();ls('bar_code',code)}
const MOI='mur'+Math.random().toString(36).slice(2,9).padEnd(7,'0');let relaisOk=-1,E=null,vuE=0;

/* ---------- le bar : les commandes, le stock ---------- */
/* la carte personnelle de l'hôte (carte.js, atelier.js) : gardée sans limite de temps, elle sert d'une soirée à l'autre */
let P=appliqueCarte(suit?null:(()=>{try{return JSON.parse(ls('bar_carte')||'null')}catch(e){return null}})());
let S={cmd:[],manque:stockDepart(),sans:0,nb:0,faits:{},seq:0,regle:0,annules:[]};
if(!suit)try{const o=JSON.parse(ls('bar_etat')||'null');if(o&&Array.isArray(o.cmd)&&Date.now()-(o.vu||0)<REG.garde)S={...S,...o}}catch(e){}
const garde=()=>{if(!suit)ls('bar_etat',JSON.stringify({...S,vu:Date.now()}))};
const J=new Map(),presents=()=>[...J.values()].filter(p=>p.n&&now()-p.vu<14);
const manqueS=()=>new Set(S.manque),manque=()=>new Set([...S.manque,...ABSENT]),enStock=k=>STOCK.some(([,L])=>L.some(x=>x[0]===k)),dispo=b=>!!b&&servable(b,manque(),S.sans);
const moi=p=>({id:p.id,n:p.n||'Invité',c:p.c|0}),cmd=k=>S.cmd.find(o=>o.k===k);
let change=false;const bouge=()=>{change=true};
const BAR={
  commande(p,cle){const b=BOISSON[cle];if(!b)return{err:'inconnu'};if(S.sans&&!b.s)return{err:'sans'};if(!dispo(b))return{err:'rupture'};
    if(S.cmd.some(o=>o.p.id===p.id&&o.e<2))return{err:'deja'};if(S.cmd.length>=REG.file)return{err:'plein'};
    const o={k:++S.seq,b:cle,p:moi(p),e:0,q:null,t:Date.now()};S.cmd.push(o);bouge();return{ok:1,s:o.k,rang:S.cmd.filter(x=>x.e===0).length}},
  annule(p,k,hote){const o=cmd(k);if(!o)return{ok:1};if(!hote&&o.p.id!==p.id)return{err:'pasatoi'};S.cmd=S.cmd.filter(x=>x!==o);bouge();return{ok:1}},
  prend(p,k){const o=cmd(k);if(!o||o.e===2)return{err:'parti'};if(o.e===1&&o.q.id!==p.id)return{err:'pris',par:o.q.n};
    const a=S.cmd.find(x=>x.e===1&&x.q.id===p.id&&x!==o);if(a)return{err:'occupe'};o.e=1;o.q=moi(p);o.t1=Date.now();bouge();return{ok:1}},
  lache(p,k){const o=cmd(k);if(o&&o.e===1&&o.q.id===p.id){o.e=0;o.q=null;bouge()}return{ok:1}},
  pret(p,k,hote){const o=cmd(k);if(!o)return{err:'parti'};if(o.e===2)return{ok:1};if(!hote&&!(o.e===1&&o.q.id===p.id)&&o.p.id!==p.id)return{err:'pasatoi'};
    if(!o.q)o.q=hote?null:moi(p);o.e=2;o.t2=Date.now();S.nb++;if(o.q){const f=S.faits[o.q.id]||(S.faits[o.q.id]={n:o.q.n,c:o.q.c,nb:0});f.n=o.q.n;f.c=o.q.c;f.nb++}bouge();return{ok:1}},
  recu(p,k,hote){const o=cmd(k);if(o&&o.e===2&&(hote||o.p.id===p.id)){S.cmd=S.cmd.filter(x=>x!==o);bouge()}return{ok:1}},
  /* il n'y en a plus : les verres qui en ont besoin quittent la carte, et les commandes en attente sont rendues à leurs invités */
  stock(cle,on){if(!enStock(cle))return{err:'inconnu'};const m=manqueS();on?m.delete(cle):m.add(cle);S.manque=[...m];S.regle=1;
    if(!on)for(const o of[...S.cmd])if(o.e<2&&!dispo(BOISSON[o.b])){S.cmd=S.cmd.filter(x=>x!==o);S.annules.push([o.p.id,o.b,cle,Date.now(),BOISSON[o.b].n])}bouge();return{ok:1}},
  sans(v){S.sans=v?1:0;if(v)for(const o of[...S.cmd])if(o.e<2&&!BOISSON[o.b]?.s){S.cmd=S.cmd.filter(x=>x!==o);S.annules.push([o.p.id,o.b,'',Date.now(),BOISSON[o.b]?BOISSON[o.b].n:''])}bouge()},
  /* l'hôte a retouché la carte : une commande en attente d'un verre retiré, ou qu'on ne peut plus servir, est rendue à son invité */
  carte(N){const noms=new Map(S.cmd.map(o=>[o.k,BOISSON[o.b]?BOISSON[o.b].n:'']));P=appliqueCarte({...N,v:Date.now()});ls('bar_carte',JSON.stringify(P));S.manque=S.manque.filter(enStock);
    for(const o of[...S.cmd])if(o.e<2&&!dispo(BOISSON[o.b])){S.cmd=S.cmd.filter(x=>x!==o);S.annules.push([o.p.id,o.b,'*',Date.now(),noms.get(o.k)])}bouge();return P},
  efface(){S.cmd=[];S.nb=0;S.faits={};S.annules=[];bouge()},
  menage(){const T=Date.now(),n=S.cmd.length;S.cmd=S.cmd.filter(o=>BOISSON[o.b]&&(o.e===2?T-o.t2<REG.pretGarde*1e3:o.e===1?T-o.t1<REG.prepaMax*1e3:T-o.t<REG.attenteMax*1e3));S.annules=S.annules.filter(a=>T-a[3]<90e3).slice(-12);if(S.cmd.length!==n)bouge()}};

/* ---------- relais ---------- */
const clients=[];
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(suj,s,{qos:0})},salle=(g,m)=>publie(SUJET+code+g,m);
function relie(){const R=suit?[SUJET+code+'/m/+',SUJET+code+'/e',SUJET+code+'/r/'+MOI]:[SUJET+code+'/j/+',SUJET+code+'/a/+'];
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,R,recoit,e=>{if(e!=='ok')return;if(relaisOk<0||i<relaisOk)relaisOk=i;lien();if(!suit)etat(true);else demande({t:'bonjour'})})))}
function recoit(t,m){if(!m||typeof m!=='object')return;const g=t.slice((SUJET+code).length);
  if(suit){if(g==='/e'){E=m;vuE=now();suisCarte(m);MUR.montre(m)}else if(g.startsWith('/r/')){const a=attente.get(m.k);if(a){attente.delete(m.k);a.fin(m)}}return}
  if(typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(!p){if(J.size>=140)return;p={id:m.id,fait:new Map()};J.set(m.id,p)}
  p.vu=now();p.n=m.id.startsWith('mur')?'':nettoie(m.n,12,'Invité');p.c=clamp(m.c|0,0,COULEURS.length-1);p.b=m.b?1:0;if(g.startsWith('/a/')&&typeof m.k==='string'&&m.k.length<20)demandeRecue(p,m)}
/* un téléphone répète sa demande tant qu'il n'a pas de réponse : on n'agit qu'une fois, mais on répond à chaque fois */
function demandeRecue(p,m){if(p.fait.has(m.k))return salle('/r/'+p.id,p.fait.get(m.k));const r={k:m.k,...agit(p,m)};p.fait.set(m.k,r);if(p.fait.size>60)p.fait.delete(p.fait.keys().next().value);salle('/r/'+p.id,r);etat(true)}
function agit(p,m){const hote=p.id.startsWith('mur'),qui=m.q&&typeof m.q==='object'&&hote?{id:String(m.q.id||'').slice(0,12),n:nettoie(m.q.n,12,'Invité'),c:clamp(m.q.c|0,0,COULEURS.length-1)}:p;
  try{switch(m.t){case'commande':return BAR.commande(qui,String(m.b));case'annule':return BAR.annule(p,m.s|0,hote);case'prend':return BAR.prend(p,m.s|0);case'lache':return BAR.lache(p,m.s|0);
    case'pret':return BAR.pret(p,m.s|0,hote);case'recu':return BAR.recu(p,m.s|0,hote);case'stock':return BAR.stock(String(m.i),!!m.o);case'bonjour':return{ok:1};case'carte':return{ok:1,cv:P.v||0,carte:P};default:return{err:'inconnu'}}}catch(e){console.warn(e);return{err:'muet'}}}

/* ce que voient les téléphones et les écrans qui recopient */
let derE=0;
function vue(){const T=Date.now(),top=Object.values(S.faits).sort((a,b)=>b.nb-a.nb)[0];
  return{v:1,cv:P.v||0,np:presents().length,sa:S.sans,m:[...manque()],nb:S.nb,rg:S.regle,top:top?[top.n,top.c,top.nb]:0,bm:presents().filter(p=>p.b).slice(0,6).map(p=>[p.n,p.c]),x:S.annules.map(a=>[a[0],a[1],a[2],a[4]||'']),
    c:S.cmd.map(o=>[o.k,o.b,o.p.id,o.p.n,o.p.c,o.e,o.q?o.q.id:'',o.q?o.q.n:'',o.q?o.q.c:0,Math.round((T-(o.e===2?o.t2:o.t))/1000)])}}
function etat(force){if(suit)return;BAR.menage();if(change){change=false;force=true;garde()}const T=now();if(!force&&T-derE<4)return;derE=T;E=vue();MUR.montre(E);salle('/e',E);if($('fiche').open)peint()}
/* un écran qui recopie passe par le chef, comme un téléphone ; il lui demande aussi sa carte quand elle a changé */
let cvVu=0,cvDemande=-99;
function suisCarte(m){if((m.cv||0)===cvVu||now()-cvDemande<6)return;cvDemande=now();demande({t:'carte'}).then(r=>{if(!r||r.err)return;P=appliqueCarte(r.carte);cvVu=r.cv||0;MUR.refait()})}
const attente=new Map();
function demande(m){if(!suit){const r=agit({id:MOI,n:'',c:0},m);etat(true);return Promise.resolve(r)}return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12),f=()=>salle('/a/'+MOI,{id:MOI,...m,k});attente.set(k,{fin,e:now()+10,t:now(),f});f()})}
setInterval(()=>{const T=now();for(const[k,a]of attente)if(T>a.e){attente.delete(k);a.fin({err:'muet'})}else if(T-a.t>2.5){a.t=T;a.f()}
  if(!suit)etat();else if(T-vuE>13&&(vuE||T>9))MUR.montre({c:[],m:Object.keys(NOM_STOCK),np:0})},500);
const ICIURL=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'');
let adresse='';function lien(){if(relaisOk<0)return;const r=new URLSearchParams(location.search).get('relais');MUR.lien(adresse=ICIURL()+'m.html'+paramsManette(r)+APPLIS.ancre(code,relaisOk))}

/* ---------- les sons, et la page qui réunit les applis ---------- */
const SON={ac:null,ouvre(){try{this.ac=this.ac||new(window.AudioContext||webkitAudioContext)();this.ac.resume()}catch(e){}},
  joue(L){const a=this.ac;if(!a||a.state!=='running'||cache)return;const t=a.currentTime;for(const[f,q,v,d]of L){const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+q);g.gain.linearRampToValueAtTime(v,t+q+.01);g.gain.exponentialRampToValueAtTime(.0004,t+q+d);o.connect(g).connect(a.destination);o.start(t+q);o.stop(t+q+d+.1)}},
  bon(){this.joue([[988,0,.05,.5],[1319,.1,.04,.7]])},pret(){this.joue([[1568,0,.07,1.2],[3136,0,.02,1.2],[1319,.32,.07,1.6],[2637,.32,.02,1.6]])}};
addEventListener('pointerdown',()=>SON.ouvre());
let cache=false;const regarde=s=>{if(CADRE)parent.postMessage({geogame:'regarde',s},location.origin)};
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data)return;if(e.data.geogame==='montre'||e.data.geogame==='cache'){cache=e.data.geogame==='cache';MUR.cache=cache}});
MUR.sur.neuf=()=>{SON.bon();regarde(10)};MUR.sur.pret=()=>{SON.pret();regarde(14)};

/* ---------- toucher le mur ---------- */
let tT=0;const dit=(t,d=4.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(dit.t);dit.t=setTimeout(()=>$('dit').hidden=true,d*1000)};
function reveille(s=6){document.body.classList.add('touche');document.body.classList.remove('calme');clearTimeout(tT);tT=setTimeout(()=>{if($('commandes').matches(':hover')&&matchMedia('(hover:hover)').matches)return reveille(2);document.body.classList.remove('touche');document.body.classList.add('calme')},s*1000)}
$('mur').addEventListener('click',e=>{if(e.target.closest('.bon'))return;document.body.classList.contains('touche')?document.body.classList.remove('touche'):reveille()});
addEventListener('mousemove',e=>{if(e.movementX||e.movementY)reveille(4)});$('commandes').addEventListener('pointerdown',()=>reveille(8));addEventListener('contextmenu',e=>{if(e.target.closest('#mur'))e.preventDefault()});
$('bPlein').onclick=()=>plein(document.fullscreenElement);$('bPlein').hidden=CADRE;
async function plein(sort){try{if(sort)return await document.exitFullscreen();await document.documentElement.requestFullscreen({navigationUI:'hide'});if(QUOI==='téléphone')await screen.orientation.lock('landscape')}catch(e){}}
for(const d of document.querySelectorAll('.feuille'))d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-ferme]'))d.close()});
addEventListener('keydown',e=>{if(e.target.closest('input,dialog'))return;if(e.key==='Escape'&&!document.getElementById('imsol'))ouvre()});
if(matchMedia('(pointer:coarse)').matches)$('aide').textContent='Scanne, ou touche l’écran';
if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>false});
const ERR={muet:'Le bar n’a pas répondu. Réessaie.',rupture:'Il manque un ingrédient pour ce verre.',sans:'Ce soir, la carte est sans alcool.',deja:'Un verre est déjà commandé à ce prénom. Un seul à la fois !',plein:'Il y a trop de commandes en attente. Reviens dans un instant.',inconnu:'Ce verre n’est plus à la carte.',parti:'Cette commande n’est plus là.'};

/* ---------- un bon touché : c'est prêt, c'est servi, on annule ---------- */
let bonK=0;
MUR.sur.bon=k=>{const o=(MUR.E.c||[]).find(x=>x[0]===k),b=o&&BOISSON[o[1]];if(!b)return;bonK=k;$('bonT').textContent=b.n;$('bonQ').textContent='Pour '+o[3]+(o[5]===1?', préparé par '+(o[6]===o[2]?'ses soins':o[7]):o[5]===2?'. Il est prêt.':'. Personne ne le prépare encore.');
  const u=el('ul'),l=el('ol'),m=new Set(MUR.E.m||[]);for(const[d,t,c,f]of b.i)if(!(f&&c&&m.has(c)))u.append(el('b','',d),el('span','',t));for(const p of b.p)l.append(el('li','',p));$('bonR').replaceChildren(u,l);
  $('bonPret').hidden=o[5]===2;$('bonRecu').hidden=o[5]!==2;$('bon').showModal();document.body.classList.remove('touche')};
const bonFait=async(t,ok)=>{const r=await demande({t,s:bonK});$('bon').close();dit(r.err?ERR[r.err]||ERR.muet:ok)};
$('bonPret').onclick=()=>bonFait('pret','C’est noté : le verre est prêt.');$('bonRecu').onclick=()=>bonFait('recu','Bonne dégustation !');$('bonAnnule').onclick=()=>bonFait('annule','Commande annulée.');

/* ---------- commander depuis l'écran, pour qui n'a pas son téléphone ---------- */
const gens=()=>{try{return JSON.parse(ls('bar_gens')||'[]')}catch(e){return[]}};let qui=null;
$('bIci').onclick=()=>{qui=null;noms();$('fNom').hidden=true;choix();$('ici').showModal();$('ici').firstElementChild.scrollTop=0;document.body.classList.remove('touche')};
function noms(){const V=new Map();for(const p of presents())V.set(p.id,{id:p.id,n:p.n,c:p.c});for(const o of MUR.E?.c||[])if(!V.has(o[2]))V.set(o[2],{id:o[2],n:o[3],c:o[4]});for(const g of gens())if(!V.has(g.id))V.set(g.id,g);
  const b=(p,t,c)=>{const x=el('button'),i=el('i');x.type='button';i.style.setProperty('--c',c);x.append(i,t);x.setAttribute('aria-pressed',String(!!p&&!!qui&&qui.id===p.id));return x};
  $('noms').replaceChildren(...[...V.values()].slice(0,24).map(p=>{const x=b(p,p.n,MUR.coul(p.c));x.onclick=()=>{qui=p;$('fNom').hidden=true;noms()};return x}),Object.assign(b(null,'Nouveau prénom','#d9cebd'),{onclick(){$('fNom').hidden=false;$('iNom').value='';$('iNom').focus()}}))}
$('fNom').onsubmit=e=>{e.preventDefault();const n=nettoie($('iNom').value,12);if(!n)return;const pris=[...J.values(),...gens()].map(p=>p.c),lib=[...COULEURS.keys()].filter(i=>!pris.includes(i));qui={id:Math.random().toString(36).slice(2,10).padEnd(8,'0'),n,c:lib.length?lib[Math.random()*lib.length|0]:Math.random()*COULEURS.length|0};ls('bar_gens',JSON.stringify([qui,...gens()].slice(0,20)));$('fNom').hidden=true;noms()};
function choix(){const m=new Set(MUR.E?.m||[]),sa=MUR.E?.sa,R=[];for(const[g,t]of RUBRIQUES){const L=CARTE.filter(b=>b.g===g&&servable(b,m,sa));if(!L.length)continue;const d=el('div','verres');
    for(const b of L){const x=el('button'),i=el('img'),n=el('b');x.type='button';x.style.setProperty('--c',MUR.teinte(b.k));x.style.setProperty('--t',MUR.encre(b.k));i.src=MUR.photo(b.k,1);i.alt='';i.loading='lazy';if(b.s&&g!=='s')n.append(el('small','','Sans alcool'));n.append(b.n);x.append(i,n);x.onclick=()=>iciCommande(b);d.append(x)}R.push(el('h2','',t),d)}
  $('choix').replaceChildren(...R.length?R:[el('p','','La carte est vide : dis d’abord ce qu’il y a au bar, dans « Ce qu’il y a au bar ».')])}
async function iciCommande(b){if(!qui){dit('Choisis d’abord un prénom, en haut.');$('ici').firstElementChild.scrollTo({top:0,behavior:'smooth'});return}const r=await demande({t:'commande',b:b.k,q:qui});
  if(r.ok){$('ici').close();return dit(b.n+' commandé pour '+qui.n+'. La recette s’affiche dès que quelqu’un s’en occupe.',6)}dit(ERR[r.err]||ERR.muet,6)}

/* ---------- réglages ---------- */
function ouvre(stock){$('fiche').showModal();document.body.classList.remove('touche');peint();$('fiche').firstElementChild.scrollTop=0;if(stock)$('stockT').scrollIntoView()}
$('bReglages').onclick=()=>ouvre();$('bStock').onclick=()=>ouvre(true);$('bStock').hidden=!!suit;
function peint(){$('copie').hidden=!suit;$('chef').hidden=!!suit;$('copieT').textContent='Cet écran recopie le bar de code '+code+'. Les commandes et le stock se règlent sur l’écran principal, ou ici en touchant un bon.';$('leCode').textContent=code;
  if(!suit){const m=manque(),R=[];for(const[t,L]of STOCK){const d=el('div','puces');for(const[k,n]of L){const b=el('button','',n);b.type='button';b.setAttribute('aria-pressed',String(!m.has(k)));b.onclick=()=>{BAR.stock(k,m.has(k));etat(true)};d.append(b)}R.push(el('h3','',t),d)}
    const y=$('fiche').firstElementChild.scrollTop;$('stock').replaceChildren(...R);$('fiche').firstElementChild.scrollTop=y;const n=CARTE.filter(dispo).length;$('combien').textContent=n?pl(n,'boisson')+' à la carte, dont '+CARTE.filter(b=>b.s&&dispo(b)).length+' sans alcool.':'Rien à la carte pour l’instant.';
    for(const b of $('sans').children)b.setAttribute('aria-pressed',String(+b.dataset.v===S.sans))}
  const r=new URLSearchParams(location.search).get('relais');MUR.qr($('qr2'),ICIURL()+(r?'?relais='+encodeURIComponent(r):'')+'#suit='+code+'&'+APPLIS.lien());$('ailleursB').hidden=!!suit;installation()}
$('sans').onclick=e=>{const b=e.target.closest('button');if(b){BAR.sans(+b.dataset.v);etat(true)}};
let sur=0;$('neuve').onclick=()=>{if(now()-sur>5){sur=now();$('neuve').textContent='Touche encore pour confirmer';setTimeout(()=>$('neuve').textContent='Tout effacer',5000);return}sur=0;BAR.efface();etat(true);$('neuve').textContent='Tout effacer';dit('Les commandes sont effacées.')};
$('quitter').onclick=()=>{ss('bar_suit',null);location.reload()};
$('fSuit').onsubmit=e=>{e.preventDefault();const c=$('iSuit').value.toUpperCase().trim();if(CODE.test(c)){ss('bar_suit',c);location.reload()}else dit('Le code fait quatre lettres.')};
let invite=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;if($('fiche').open)installation()});addEventListener('appinstalled',()=>{invite=null;dit('Le bar est installé : cherche son icône.');installation()});
function installation(){$('installe').hidden=CADRE||matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;$('insB').hidden=!invite;$('insT').textContent=invite?'Il aura sa propre icône et s’ouvrira en plein écran.':QUOI==='ordinateur'?'Dans Chrome ou Edge, clique sur l’icône d’installation, à droite de la barre d’adresse.':'Dans Chrome, touche les trois points en haut à droite, puis « Ajouter à l’écran d’accueil ».'}
$('insB').onclick=async()=>{if(!invite)return;invite.prompt();await invite.userChoice;invite=null;installation()};

/* ---------- en route ---------- */
MUR.mesure();if(suit)MUR.montre({c:[],m:[],np:0});else etat(true);relie();
if(suit&&QUOI!=='ordinateur'&&!CADRE&&!matchMedia('(display-mode:fullscreen)').matches){$('grand').hidden=false;$('grand').onclick=()=>{$('grand').hidden=true;plein()}}
/* la première fois, on demande ce qu'il y a dans les placards (sauf dans la page qui réunit les applis : elle ne doit pas s'ouvrir sur une feuille) */
if(!suit&&!S.regle&&!CADRE||new URLSearchParams(location.search).has('reglages'))ouvre(true);
if(!document.body.classList.contains('touche'))document.body.classList.add('calme');
/* pour l'atelier de la carte (atelier.js) */
window.BARCHEF={get P(){return P},get suit(){return!!suit},change(N){const r=BAR.carte(N);MUR.refait();etat(true);return r},dit,manque:()=>manqueS()};
window.__ecran={BAR,J,MUR,demande,etat,presents,get code(){return code},get relaisOk(){return relaisOk},get E(){return E},get suit(){return suit},get adresse(){return adresse},get S(){return S}};
}
