/* Le bar sur le téléphone : choisir un verre et le commander, suivre sa commande, ou passer derrière le bar et préparer celui d'un autre
   (la recette s'affiche pas à pas). Aucun compte, aucune installation : c'est l'écran du bar qui tient les commandes. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000;
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e},vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);if(!COULEURS[moi.c])moi.c=0;
let E=null,vu=0,dedans=false,sam=ls('bar_sam')==='1',barman=ls('bar_barman')===code;
const lum=x=>{const[r,g,b]=[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};
const teinte=k=>TEINTES[imageDe(k)]||'#1f5b46',encre=k=>lum(teinte(k))>.36?'#1d1418':'#ffffff',photo=(k,p)=>'img/'+(p?'p/':'')+imageDe(k)+'.webp',habille=(e,k)=>{e.style.setProperty('--c',teinte(k));e.style.setProperty('--t',encre(k))};
function ruban(t,c){const e=el('span','ruban',t),k=(COULEURS[c]||COULEURS[0])[1];e.style.setProperty('--c',k);e.style.setProperty('--t',lum(k)>.27?'#1d1418':'#fff');return e}
let tDit=0;const dit=(t,d=5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};

/* ---------- accueil ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,k],i)=>{const b=el('button');b.style.background=k;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
const peint=()=>[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c));peint();
function entre(){ls('cn_nom',moi.n);ls('cn_coul',moi.c);APPLIS.entree();dedans=true;$('accueil').classList.remove('on');$('salle').classList.add('on');scrollTo(0,0);connecte(pref,0)}
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();return $('pascode').textContent='Écris ton prénom : il s’affichera sur ta commande.'}moi.n=n;entre()};
if(!code){$('pascode').textContent='Scanne le QR code du bar pour entrer.';$('go').disabled=true}

/* ---------- relais ---------- */
let client=null,ok=false;const attente=new Map();
function connecte(i,essai){const R=listeRelais(),url=R[i%R.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(t.endsWith('/e')){const a=E;E=m;vu=now();suisCarte();suit(a)}else{const a=attente.get(m.k);if(a){attente.delete(m.k);a.fin(m)}}},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<R.length*4)connecte(i+1,essai+1)},8000)}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,b:barman?1:0,...m}),{qos:0})},coucou=()=>{if(dedans)publie('/j/',{})};
/* une demande est répétée jusqu'à la réponse de l'écran */
function demande(m,s=14){return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},fin,t:now(),e:now()+s});publie('/a/',{...m,k})})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e){attente.delete(k);a.fin({err:'muet'})}else if(now()-a.t>2.5){a.t=now();publie('/a/',a.m)}}
  if(dedans)$('lie').textContent=!vu?'Connexion…':now()-vu>10?'Le bar ne répond plus…':'';},500);
setInterval(coucou,4000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')coucou()});
const ERR={muet:'Le bar n’a pas répondu. Réessaie.',rupture:'Il manque un ingrédient pour ce verre. Choisis-en un autre.',sans:'Ce soir, la carte est sans alcool.',deja:'Tu as déjà un verre en commande. Un seul à la fois !',plein:'Il y a trop de commandes en attente. Reviens dans un instant.',inconnu:'Ce verre n’est plus à la carte.',parti:'Cette commande n’est plus là.',pris:'Quelqu’un s’en occupe déjà.',occupe:'Tu prépares déjà un verre : termine-le d’abord.',pasatoi:'Ce n’est pas ta commande.'};
const faute=r=>dit(r.err==='pris'&&r.par?r.par+' s’en occupe déjà.':ERR[r.err]||ERR.muet,6);

/* ---------- la carte de l'hôte ----------
   Il peut l'avoir retouchée (boissons et ingrédients ajoutés, modifiés, retirés : carte.js). L'état du bar porte sa version (cv) :
   quand elle change, on demande la carte à l'écran, et on la garde pour rouvrir la page sans attendre. */
let cvVu=0,cvDemande=-99;
try{const o=JSON.parse(ls('bar_carteT')||'null');if(o&&o.c===code&&o.P){appliqueCarte(o.P);cvVu=o.cv||0}}catch(e){}
function suisCarte(){if(!dedans||!E||(E.cv||0)===cvVu||now()-cvDemande<6)return;cvDemande=now();
  demande({t:'carte'},10).then(r=>{if(!r||r.err||!r.carte)return;appliqueCarte(r.carte);cvVu=r.cv||0;ls('bar_carteT',JSON.stringify({c:code,cv:cvVu,P:r.carte}));cleMien=cleCarte=cleBar=cleCours=cleStock='';if(E){monVerre();carte();bar();if(!$('vBar').hidden)stock()}})}

/* ---------- l'état du bar arrive ---------- */
const C=()=>E&&E.c||[],mienne=()=>C().find(o=>o[2]===moi.id),enMain=()=>C().find(o=>o[5]===1&&o[6]===moi.id),manque=()=>new Set(E&&E.m||[]);
let dits=new Set(),plusHaut=-1;
function suit(avant){if(!dedans||!E)return;
  /* ce qui vient de changer pour moi */
  const m=mienne(),a=avant&&(avant.c||[]).find(o=>o[2]===moi.id);
  if(m&&a&&m[0]===a[0]){const b=BOISSON[m[1]];if(b&&m[5]===2&&a[5]!==2){vib([220,120,220,120,400]);dit('Ton '+b.n+' est prêt ! Viens le chercher au bar.',9)}
    else if(b&&m[5]===1&&a[5]===0&&m[6]!==moi.id){vib(60);dit(m[7]+' prépare ton '+b.n+'.')}}
  for(const[pid,b,k,nom]of E.x||[]){const cle=pid+b+k;if(pid===moi.id&&!dits.has(cle)){dits.add(cle);const n=nom||(BOISSON[b]?BOISSON[b].n:'verre');vib([80,60,80]);dit(k==='*'?'Ton '+n+' n’est plus à la carte : choisis autre chose !':k?'Il n’y a plus de '+(NOM_STOCK[k]||'cet ingrédient').toLowerCase()+' : ton '+n+' ne peut pas être préparé. Choisis autre chose !':'La carte est passée sans alcool : choisis un autre verre.',10)}}
  const haut=Math.max(0,...C().map(o=>o[0]));if(plusHaut>=0&&barman)for(const o of C())if(o[0]>plusHaut&&o[5]===0&&o[2]!==moi.id&&BOISSON[o[1]]){vib([120,80,120]);dit('Nouvelle commande : '+BOISSON[o[1]].n+' pour '+o[3]+'.',7)}plusHaut=haut;
  monVerre();carte();bar()}

/* ---------- mon verre ---------- */
let cleMien='';
function monVerre(){const o=mienne(),b=o&&BOISSON[o[1]],bx=$('mien');if(!b){cleMien='';bx.hidden=true;return}
  const avant=C().filter(x=>x[5]===0&&x[0]<o[0]).length,cle=[o[0],o[5],o[6],avant,o[5]===0&&o[9]>90].join();if(cle===cleMien)return;const etaitPret=cleMien.split(',')[1]==='2';cleMien=cle;habille(bx,b.k);bx.hidden=false;
  const i=el('img'),t=el('h3','','Ton '+b.n),p=el('p'),r=el('div','rang');i.src=photo(b.k,1);i.alt='';const bt=(txt,f,cl)=>{const x=el('button',cl||'',txt);x.onclick=async()=>{x.disabled=true;await f();x.disabled=false};r.append(x)};
  if(o[5]===0){p.textContent=avant?(avant>1?avant+' verres avant le tien.':'Un verre avant le tien.')+' Il s’affiche au mur.':o[9]>90?'Personne derrière le bar ? Tu peux le préparer toi-même, la recette te guide.':'Il est commandé et s’affiche au mur.';
    bt('Je le prépare',()=>prends(o[0]),'vif');bt('Annuler',async()=>{const x=await demande({t:'annule',s:o[0]});if(x.err)faute(x)})}
  else if(o[5]===1){if(o[6]===moi.id){p.textContent='Tu le prépares : la recette est dans « Derrière le bar ».';bt('Voir la recette',async()=>onglet(1),'vif')}else p.textContent=o[7]+' est en train de le préparer.'}
  else{p.textContent='Il est prêt ! Viens le chercher au bar.';bt('Je l’ai !',async()=>{const x=await demande({t:'recu',s:o[0]});if(x.err)faute(x);else dit('Bonne dégustation !')},'vif');if(!etaitPret){bx.classList.remove('pret');bx.offsetWidth;bx.classList.add('pret')}}
  bx.replaceChildren(i,t,p,...r.children.length?[r]:[])}
async function prends(k){const r=await demande({t:'prend',s:k});if(r.err)return faute(r);vib(40);onglet(1);scrollTo({top:0,behavior:'smooth'})}

/* ---------- la carte ---------- */
let cleCarte='';
function carte(){const m=manque(),sa=E.sa||sam,cle=[...m].sort().join()+'|'+sa+'|'+cvVu;if(cle===cleCarte)return;cleCarte=cle;const R=[];
  for(const[g,t]of RUBRIQUES){const L=CARTE.filter(b=>b.g===g&&servable(b,m,sa));if(!L.length)continue;const d=el('div','verres');
    for(const b of L){const x=el('button'),i=el('img'),n=el('b');habille(x,b.k);i.src=photo(b.k,1);i.alt='';i.loading='lazy';i.width=i.height=300;const s=b.s&&g!=='s'?'Sans alcool':b.c?'Servi chaud':'';if(s)n.append(el('small','',s));n.append(b.n);x.append(i,n);x.onclick=()=>fiche(b);d.append(x)}R.push(el('h2','',t),d)}
  if(!R.length)R.push(el('p','petit',E.rg?'Il n’y a plus rien à la carte pour l’instant.':'Le bar ouvre bientôt : l’hôte doit d’abord dire ce qu’il y a dans les placards.'));
  $('carte').replaceChildren(...R);$('mention').hidden=!!sa;$('sam').disabled=!!E.sa;$('sam').checked=!!sa}
$('sam').checked=sam;$('sam').onchange=()=>{sam=$('sam').checked;ls('bar_sam',sam?'1':'0');if(E)carte()};
let choisie=null;
function fiche(b){choisie=b;const d=$('fiche');habille(d,b.k);$('fImg').src=photo(b.k);$('fNom').textContent=b.n;$('fPhrase').textContent=b.d;
  $('fEtiq').replaceChildren(...[b.s?'Sans alcool':'',b.c?'Servi chaud':'',b.v].filter(Boolean).map(t=>el('span','',t)));ingredients($('fIngr'),b);
  const o=mienne();$('fCommande').disabled=$('fMoi').disabled=!!o&&o[5]<2;$('fCommande').textContent=o&&o[5]<2?'Tu as déjà un verre en commande':'Commander';d.showModal();d.firstElementChild.scrollTop=0}
function ingredients(u,b){const m=manque();u.replaceChildren();for(const[d,t,k,f]of b.i){if(f&&k&&m.has(k))continue;const s=el('span','',t);if(f)s.append(el('i','',' · si tu veux'));u.append(el('b','',d),s)}}
async function commande(seul){const b=choisie;if(!b)return;$('fCommande').disabled=$('fMoi').disabled=true;const r=await demande({t:'commande',b:b.k});$('fCommande').disabled=$('fMoi').disabled=false;
  if(r.err){$('fiche').close();return faute(r)}vib(50);$('fiche').close();if(!b.s)compte();
  if(seul)return prends(r.s);dit(r.rang>1?b.n+' commandé ! '+(r.rang-1>1?(r.rang-1)+' verres avant le tien.':'Un verre avant le tien.'):b.n+' commandé ! Il s’affiche au mur.');scrollTo({top:0,behavior:'smooth'})}
$('fCommande').onclick=()=>commande(false);$('fMoi').onclick=()=>commande(true);
for(const d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-ferme]'))d.close()});
/* au troisième verre d'alcool de la soirée, un mot gentil, une seule fois */
function compte(){let o={};try{o=JSON.parse(ls('bar_compte')||'{}')}catch(e){}if(o.code!==code||Date.now()-(o.t||0)>14*3600e3)o={code,n:0,t:Date.now()};o.n++;ls('bar_compte',JSON.stringify(o));
  if(o.n===3)setTimeout(()=>dit('Et un grand verre d’eau entre deux ? Le Château La Pompe est à la carte.',9),6000)}

/* ---------- derrière le bar ---------- */
function onglet(i){$('oCarte').setAttribute('aria-pressed',String(!i));$('oBar').setAttribute('aria-pressed',String(!!i));$('vCarte').hidden=!!i;$('vBar').hidden=!i;if(i&&E)bar()}
$('oCarte').onclick=()=>onglet(0);$('oBar').onclick=()=>onglet(1);
$('barman').checked=barman;$('barman').onchange=()=>{barman=$('barman').checked;ls('bar_barman',barman?code:'');coucou();if(barman)dit('C’est noté : ton téléphone vibrera à chaque commande.')};
let cleBar='',cleCours='',faits=new Set(),veille=null;
const depuis=s=>s<90?'à l’instant':'depuis '+Math.round(s/60)+' min';
function bar(){const L=C().filter(o=>BOISSON[o[1]]),n=L.filter(o=>o[5]===0).length;$('nbBar').hidden=!n;$('nbBar').textContent=n;if($('vBar').hidden)return;
  /* le verre que je prépare : sa recette, geste après geste */
  const o=enMain(),bx=$('enCours');if(!o){cleCours='';bx.hidden=true;veille&&veille.release().catch(()=>{});veille=null}
  else{const cle=o[0]+'|'+[...manque()].join();if(cle!==cleCours){if(cleCours.split('|')[0]!==String(o[0]))faits=new Set();cleCours=cle;const b=BOISSON[o[1]];habille(bx,b.k);bx.hidden=false;
      const q=el('p');q.append(o[2]===moi.id?'Pour toi':'Pour ',...o[2]===moi.id?[]:[ruban(o[3],o[4])],' · '+b.v);const u=el('ul','ingr'),g=el('ol','gestes'),r=el('div','bas');ingredients(u,b);
      b.p.forEach((t,i)=>{const li=el('li',faits.has(i)?'fait':'',t);li.onclick=()=>{faits.has(i)?faits.delete(i):faits.add(i);li.classList.toggle('fait')};g.append(li)});
      const bt=(t,f,cl)=>{const x=el('button',cl||'',t);x.onclick=f;r.append(x)};
      bt('C’est prêt !',async()=>{const x=await demande({t:'pret',s:o[0]});if(x.err)return faute(x);vib([60,40,60]);dit(o[2]===moi.id?'À ta santé !':'Bravo ! '+o[3]+' est prévenu.');scrollTo({top:0,behavior:'smooth'})},'vif');
      bt('Il manque quelque chose',()=>manqueOuvre(b));bt('Je laisse ma place',async()=>{await demande({t:'lache',s:o[0]})});
      bx.replaceChildren(q,el('h3','',b.n),u,g,r);if(navigator.wakeLock&&!veille)navigator.wakeLock.request('screen').then(w=>{veille=w;w.addEventListener('release',()=>{veille=null})}).catch(()=>{})}}
  /* les autres commandes */
  const reste=L.filter(x=>x!==o).sort((a,b)=>a[5]-b[5]||a[0]-b[0]),cle=reste.map(x=>[x[0],x[5],x[6],Math.round(x[9]/60)].join()).join(';')+'|'+!!o;$('aFaireT').textContent=o?'Les autres commandes':'Les commandes';if(cle===cleBar)return;cleBar=cle;
  $('aFaire').replaceChildren(...reste.length?reste.map(x=>{const b=BOISSON[x[1]],d=el('div','bon e'+x[5]),i=el('img'),t=el('div'),s=el('small');i.src=photo(b.k,1);i.alt='';i.style.setProperty('--c',teinte(b.k));
    s.append(x[5]===2?'C’est prêt !':x[5]===1?(x[6]===x[2]?'Le prépare lui-même':x[7]+' s’en occupe'):'En attente '+depuis(x[9]));t.append(el('b','',b.n),ruban(x[2]===moi.id?'Moi':x[3],x[4]),s);d.append(i,t);
    if(x[5]===0&&!o){const k=el('button','sombre','Je m’en occupe');k.onclick=async()=>{k.disabled=true;await prends(x[0]);k.disabled=false};d.append(k)}return d}):[el('p','petit',o?'Rien d’autre pour l’instant.':'Aucune commande en attente : tout le monde est servi.')])
  stock()}
function manqueOuvre(b){const K=[...new Set(b.i.filter(x=>x[2]&&NOM_STOCK[x[2]]&&!ABSENT.has(x[2])).map(x=>x[2]))];$('manqueL').replaceChildren(...K.map(k=>{const x=el('button','sombre','Plus de '+NOM_STOCK[k].toLowerCase());x.onclick=async()=>{x.disabled=true;const r=await demande({t:'stock',i:k,o:0});$('manque').close();if(r.err)faute(r);else dit('C’est noté. Les verres qui en demandent quittent la carte.',6)};return x}));$('manque').showModal()}
let cleStock='';
function stock(){const m=manque(),cle=[...m].sort().join();if(cle===cleStock&&$('stock').children.length)return;cleStock=cle;const R=[];
  for(const[t,L]of STOCK){const d=el('div','puces');for(const[k,n]of L){const b=el('button','',n);b.setAttribute('aria-pressed',String(!m.has(k)));b.onclick=async()=>{b.disabled=true;const r=await demande({t:'stock',i:k,o:m.has(k)?1:0});if(r.err)faute(r)};d.append(b)}R.push(el('h4','',t),d)}$('stock').replaceChildren(...R)}
$('stockD').addEventListener('toggle',()=>{if($('stockD').open&&E)stock()});
/* déjà présenté ce soir, ici ou dans une autre appli : on va droit à la carte */
if(code&&moi.n&&APPLIS.entre)entre();
window.__manette={moi,demande,onglet,get E(){return E}};
}
