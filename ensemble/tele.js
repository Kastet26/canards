/* La télécommande de l'hôte : son téléphone pilote tous les écrans de la soirée (ensemble/index.html).
   On y arrive en scannant le QR code « Télécommande » d'un écran : c'est le seul lien qui porte la clé de l'hôte (regie.js, lib/applis.js).
   Elle montre ce que fait chaque écran, change l'appli devant, lance ou arrête un jeu, affiche le QR code des invités, et tient la liste de ceux
   qui ont soif. Scanner le code d'un écran d'une autre soirée (un autre appareil qui vient d'ouvrir la page) propose de l'ajouter à la sienne.
   « Boutons et réglages » : l'écran envoie les commandes de ce qu'il montre (ensemble/miroir.js), la télécommande les redessine et l'écran appuie
   pour elle. C'est ce qui évite de retourner au PC pour « Lancer la partie », un réglage de jeu ou une case du juke-box.
   Ce qu'aucune page web ne peut faire à distance : mettre un écran en plein écran et lui donner le son avant un premier clic (voir le README). */
(async()=>{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const lit=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const ESSAI=REGIE.ESSAI,SOIREE=APPLIS.soiree,H14=14*3600e3,SUJ='jeuxausol-soiree-v1/'+SOIREE,
  NOMS={'jukebox/':'Juke-box','photos/':'Photos','missions/':'Missions','bar/':'Bar','oscars/':'Oscars','bestiole/':'Bestiole','boissons/':'Boissons'},
  ROLES={salon:'Écran du salon',tele:'Télé',sol:'Vidéoprojecteur au sol',mur:'Tablette du mur',tout:'Écran en plus'},ORDRE=['salon','tele','sol','mur','tout'];
const ici=c=>'m.html?p='+c+(ESSAI?'&relais='+encodeURIComponent(ESSAI):''),norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let tDit=0;const dit=(t,d=3.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};
const bouton=(nom,f,c)=>{const b=el('button','b'+(c?' '+c:''),nom);b.type='button';b.onclick=f;return b};
const etat=(t,ok)=>{$('etat').lastChild.textContent=t;$('etat').classList.toggle('ok',!!ok)};

if(!APPLIS.regie||!APPLIS.cle||!REGIE.CODE.test(SOIREE)){$('sans').hidden=false;etat('Pas encore reliée');return}
/* les clés ne restent pas dans la barre d'adresse : le téléphone les a rangées (lib/applis.js) */
if(location.hash)history.replaceState(null,'',location.pathname+location.search);

/* ---------- ce téléphone pilote déjà une autre soirée : l'écran qu'on vient de scanner la rejoint, ou on change ---------- */
{const mien=lit('geogame_tele'),cles=lit('geogame_cles'),hotes=lit('geogame_hote');
if(mien.code&&mien.code!==SOIREE&&Date.now()-(mien.t||0)<H14&&REGIE.CLE.test(cles[mien.code]||'')&&REGIE.CLE.test(hotes[mien.code]||'')){
  etat('Soirée '+mien.code,true);$('autre').hidden=false;$('autreP').textContent='Cet écran a ouvert sa propre soirée ('+SOIREE+'). Ta télécommande pilote déjà la soirée '+mien.code+'.';
  $('bAjoute').textContent='L’ajouter à ma soirée '+mien.code;$('bChange').textContent='Piloter plutôt la soirée '+SOIREE;
  await new Promise(suite=>{$('bChange').onclick=suite;
    $('bAjoute').onclick=async()=>{$('bAjoute').disabled=true;$('autreE').textContent='On prévient l’écran…';const vus=new Map(),fait=new Set(),t0=Date.now(),o={c:'soiree',code:mien.code,k:cles[mien.code],g:hotes[mien.code]};
      const R2=await REGIE.canal({code:SOIREE,k:APPLIS.cle,g:APPLIS.regie,surEtat:e=>vus.set(e.id,e)});let fin=0;
      const t=setInterval(()=>{for(const e of vus.values())if(!fait.has(e.id)){fait.add(e.id);R2.ordre({...o,a:e.id,j:e.jt});fin=Date.now()}
        if(fin&&Date.now()-fin>2500){clearInterval(t);R2.ferme();ecrit('geogame_tele',{code:mien.code,t:Date.now()});location.replace(ici(mien.code))}
        else if(!fin&&Date.now()-t0>12e3){clearInterval(t);R2.ferme();$('bAjoute').disabled=false;$('autreE').textContent='Cet écran ne répond pas. Vérifie qu’il montre bien « Les écrans de la soirée », puis réessaie.'}},300)}});
  $('autre').hidden=true}}
ecrit('geogame_tele',{code:SOIREE,t:Date.now()});$('page').hidden=false;etat('Soirée '+SOIREE+' · on cherche les écrans…');

/* ---------- la liaison ---------- */
const ecrans=new Map(),servis=new Map(),peints=[];let sig='',sigS='',cat=null,pour='',filtre='tous',famO='Mes favoris',connus=null;
const R=await REGIE.canal({code:SOIREE,k:APPLIS.cle,g:APPLIS.regie,sujets:[SUJ+'/a/+'],surLien:()=>peint(),
  surAutre(t,m,url){if(t===SUJ+'/a/'+String(m.j).slice(0,-1))APPLIS.entend(m,url)},
  surEtat(o){if(typeof o.r!=='string'||!o.v||typeof o.v!=='object')return;const a=ecrans.get(o.id);if(a&&!(o.q>a.e.q))return;if(!a&&ecrans.size>=12)return;
    ecrans.set(o.id,{e:o,vu:Date.now(),jt:a?(a.jt[0]===o.jt?a.jt:[o.jt,a.jt[0]]):[o.jt,'']});if(!a)R.ordre({a:o.id,j:o.jt,c:'la'});peint()},
  /* « Nouvelle soirée » sur un écran : la télécommande suit, si l'ordre vient bien d'un écran qu'elle connaît */
  surOrdre(o){if(o.a!=='tele'||o.c!=='soiree')return;const x=ecrans.get(o.de);if(!x||!x.jt.includes(o.j)||!REGIE.CODE.test(o.code||'')||!REGIE.CLE.test(o.k||'')||!REGIE.CLE.test(o.g||''))return;
    ecrit('geogame_cles',{...lit('geogame_cles'),[o.code]:o.k});ecrit('geogame_hote',{...lit('geogame_hote'),[o.code]:o.g});ecrit('geogame_tele',{code:o.code,t:Date.now()});location.replace(ici(o.code))}});
if(!R){etat('La liaison ne s’ouvre pas sur ce téléphone');return}
const vif=x=>Date.now()-x.vu<10e3,ordre=(id,o)=>{const x=ecrans.get(id);if(x)R.ordre({...o,a:id,j:x.e.jt})},tous=o=>{for(const[id,x]of ecrans)if(vif(x))ordre(id,o)};
const nomDe=x=>{const L=[...ecrans.values()].filter(y=>y.e.r===x.e.r).sort((a,b)=>a.e.id<b.e.id?-1:1),i=L.indexOf(x);return(ROLES[x.e.r]||'Nouvel écran')+(i>0?' '+(i+1):'')};
/* pour ce qui s'ajoute à la télécommande sans alourdir ce fichier (les alertes surprises, alertes-tele.js) : peints, ce qu'il faut redessiner à chaque état reçu */
window.TELE={ecrans,peints,vif,ordre,tous,dit,nomDe,bouton,el,ORDRE,SUJ,get R(){return R}};document.dispatchEvent(new Event('tele-prete'));
/* un décor projeté se règle avec son propre téléphone (nappe/m.html, hotte/m.html, espace/m.html) : on y va d'ici, et un bouton en ramène */
function commande(e){return bouton('Commander ce décor',()=>{let u;try{u=new URL(e.v.l);if(!u.href.startsWith(String(REGIE.RACINE))||!/\/(nappe|hotte|espace)\/m\.html$/.test(u.pathname))throw 0}catch(x){return dit('Le décor se charge encore. Réessaie dans un instant.')}
  u.searchParams.set('retour',SOIREE);location.href=u.href},'vif')}
const quoi=e=>!e.r?'Il attend son rôle':e.tb&&!e.v.j?(window.SURPRISES&&SURPRISES.L[e.tb.s]||{}).n||'Les surprises arrivent':e.v.deco?'Décor : '+e.v.t:e.v.j?'Jeu : '+e.v.t+(e.v.e==='sol'?' (image au sol)':''):e.v.d?NOMS[e.v.d]||e.v.d:(e.zones||[]).length?e.zones.map(d=>NOMS[d]).join(', '):e.r==='sol'?'En veille, prêt pour un jeu':'Rien pour l’instant';

/* ---------- ce qu'on voit ---------- */
function carte(x){const e=x.e,a=el('article','carte ecran'+(vif(x)?'':' muet')),h=el('header'),d=el('div'),p=el('button','plus','⋯');
  d.append(el('b','nom',nomDe(x)),el('span','quoi',quoi(e)));p.type='button';p.setAttribute('aria-label','Rôle et réglages de cet écran');p.onclick=()=>ouvrePlus(e.id);h.append(d,p);a.append(h);
  if(!vif(x)){a.append(el('p','avis','Cet écran ne répond plus.'));return a}
  /* un écran qui vient d'ouvrir la page : on lui donne son rôle d'ici */
  if(!e.r){const l=el('div','ligne');for(const r of ORDRE)l.append(bouton(ROLES[r],()=>{ordre(e.id,{c:'role',r});dit('Cet écran devient « '+ROLES[r]+' ».')},'pt'));a.append(el('p','aide','Quel est cet écran ?'),l);return a}
  const avis=[];if(!e.plein)avis.push(e.r==='mur'?'touche-la une fois pour qu’elle prenne tout l’écran':'il n’est pas en plein écran (touche F11 de son clavier)');if(!e.son)avis.push((e.r==='salon'||e.r==='tout'?'sa sonnette reste muette':'le son de ses jeux peut rester coupé')+' tant qu’on n’a pas cliqué dessus une fois');
  if(avis.length)a.append(el('p','avis','À faire une fois sur place : '+avis.join(' ; ')+'.'));
  if((e.cmd||[]).length){const l=el('div','ligne cmd');for(const[k,nom]of e.cmd)l.append(bouton(k==='suite'?nom+' ▶':'◀ '+nom,()=>ordre(e.id,{c:'touche',k}),k==='suite'?'vif':''));a.append(l)}
  if((e.apps||[]).length){const l=el('div','ligne'),puce=(nom,on,f)=>{const b=bouton(nom,f,'pt');b.setAttribute('aria-pressed',String(!!on));return b};
    if((e.zones||[]).length)l.append(puce(e.zones.map(d=>NOMS[d]).join(' et ').replace(/ et (?=.* et )/,', '),!e.v.j&&!e.v.d,()=>ordre(e.id,{c:'montre',d:''})));for(const j of e.apps)l.append(puce(NOMS[j]||j,e.v.d===j,()=>ordre(e.id,{c:'montre',d:j})));a.append(l)}
  if(e.r==='tele'||e.r==='sol'){const l=el('div','ligne'),s=(nom,r)=>{const b=bouton(nom,()=>{if(e.r!==r)ordre(e.id,{c:'role',r})},'pt');b.setAttribute('aria-pressed',String(e.r===r));return b};
    l.append(el('span','','Son image va'),s('sur la télé','tele'),s('au sol','sol'));a.append(l)}
  const l=el('div','ligne');if(e.v.deco&&e.v.l)l.append(commande(e));if(e.v.j)l.append(bouton(e.v.deco?'Arrêter le décor':'Arrêter le jeu',()=>ordre(e.id,{c:'fin'}),'rouge'));l.append(bouton(e.v.deco?'Lancer autre chose':e.v.j?'Changer de jeu':'Lancer un jeu',()=>ouvreJeux(e.id),e.v.j||e.r==='salon'||e.r==='mur'?'':'vif'));
  if(e.v.j||e.v.d||e.tb||(e.zones||[]).length)l.append(bouton('Boutons et réglages',()=>ouvrePilote(e.id)));a.append(l);return a}
function peint(){const L=[...ecrans.values()].sort((a,b)=>ORDRE.indexOf(a.e.r)-ORDRE.indexOf(b.e.r)||(a.e.id<b.e.id?-1:1)),V=L.filter(vif),
    s=JSON.stringify(L.map(x=>[x.e.id,x.e.r,x.e.v,x.e.cmd,x.e.apps,x.e.zones,x.e.plein,x.e.son,vif(x),x.e.tb&&x.e.tb.s]));
  if(s!==sig){sig=s;$('ecrans').replaceChildren(...L.map(carte));$('aucun').hidden=!!L.length}
  etat('Soirée '+SOIREE+(V.length?' · '+V.length+(V.length>1?' écrans':' écran'):R.lie?' · aucun écran pour l’instant':' · on cherche le relais…'),R.lie&&V.length>0);
  const sj=V.find(x=>x.e.r==='salon'&&x.e.jb!==undefined);$('jbSalonL').hidden=!sj;if(sj&&Date.now()>tJb)$('jbSalon').checked=!!sj.e.jb;
  if(V.length&&document.activeElement!==$('muet'))$('muet').checked=!!V[0].e.muet;
  peintMusique(V);peintPilote();for(const f of peints)try{f(V)}catch(e){console.warn(e)}
  $('bQrTous').textContent=V.some(x=>x.e.qr>0)?'Cacher le QR code':'Sur tous les écrans, 30 s';
  /* ceux qui ont soif : chaque écran tient la même liste, on les réunit */
  const S=new Map(),T=Date.now();for(const x of V)for(const o of x.e.soifs||[])if(o&&typeof o.id==='string'&&!(T-(servis.get(o.id)||0)<8e3)){const age=Math.max(0,x.e.q-o.t)+(T-x.vu);if(!S.has(o.id)||age<S.get(o.id).age)S.set(o.id,{id:o.id,n:String(o.n||'Quelqu’un').slice(0,12),age})}
  const LS=[...S.values()].sort((a,b)=>b.age-a.age),ss=JSON.stringify(LS.map(o=>[o.id,o.n,Math.floor(o.age/60e3)]));
  if(connus&&LS.some(o=>!connus.has(o.id)))try{navigator.vibrate&&navigator.vibrate([180,90,180])}catch(e){}connus=new Set(LS.map(o=>o.id));
  if(ss!==sigS){sigS=ss;$('sSoif').hidden=!LS.length;$('soifs').replaceChildren(...LS.map(o=>{const li=el('li'),d=el('div'),m=Math.floor(o.age/60e3);d.append(el('b','',o.n),el('small','',m<1?'à l’instant':'depuis '+m+' min'));
    li.append(d,bouton('Servi',()=>{servis.set(o.id,Date.now());tous({c:'servi',p:o.id});sigS='';peint()},'vif'));return li}))}}
setInterval(()=>{for(const[id,x]of ecrans)if(Date.now()-x.vu>60e3)ecrans.delete(id);peint()},1000);

/* ---------- les invités, les réglages ---------- */
$('bQrTous').onclick=()=>{const on=[...ecrans.values()].some(x=>vif(x)&&x.e.qr>0);if(![...ecrans.values()].some(vif))return dit('Aucun écran ne répond.');tous({c:'qr',s:on?0:30});dit(on?'Le QR code est retiré des écrans.':'Le QR code s’affiche 30 secondes sur les écrans.')};
$('bQrIci').onclick=()=>{REGIE.qr($('qrQ'),APPLIS.lienSoiree(R.relais));$('qrIci').showModal()};$('qFerme').onclick=()=>$('qrIci').close();
var tJb=0;$('jbSalon').onchange=()=>{const v=$('jbSalon').checked;tJb=Date.now()+4000;tous({c:'juke',v:v?1:0});dit(v?'Le juke-box revient sur l’écran du salon.':'L’écran du salon ne montre plus que les photos et les missions.')};
$('muet').onchange=()=>{tous({c:'regl',muet:$('muet').checked?1:0});dit($('muet').checked?'Le juke-box se taira pendant les jeux.':'Le juke-box continuera pendant les jeux.')};
function applis(){const L=APPLIS.ouvertes();$('applis').replaceChildren(...(L.length?[el('span','','Sur ce téléphone :')]:[]),...L.map(a=>{const b=el('a','b pt',a.j==='photos/'?'Photos : voir, retirer':NOMS[a.j]||a.nom);b.href=a.href;return b}))}
APPLIS.surListe(applis);applis();

/* ---------- le rôle et les réglages d'un écran ---------- */
function ouvrePlus(id){const x=ecrans.get(id);if(!x)return;$('pTitre').textContent=nomDe(x);
  $('pRoles').replaceChildren(...ORDRE.map(r=>{const b=bouton(ROLES[r],()=>{if(r!==x.e.r)ordre(id,{c:'role',r});$('plus').close()},'pt');b.setAttribute('aria-pressed',String(r===x.e.r));return b}));
  $('pQr').onclick=()=>{ordre(id,{c:'qr',s:30});$('plus').close();dit('Le QR code s’affiche 30 secondes sur cet écran.')};$('pRecharge').onclick=()=>{ordre(id,{c:'recharge'});$('plus').close();dit('La page de cet écran se recharge.')};$('plus').showModal()}
$('pFerme').onclick=()=>$('plus').close();

/* ---------- lancer un jeu ---------- */
async function ouvreJeux(id){pour=id;const x=ecrans.get(id);if(!x)return;$('jTitre').textContent='Un jeu sur « '+nomDe(x)+' »';$('cherche').value='';$('jeux').showModal();
  if(!cat){$('liste').replaceChildren(el('p','aide','On lit la liste des jeux…'));cat=await REGIE.catalogue();if(!cat.length){cat=null;$('liste').replaceChildren(el('p','aide','La liste des jeux ne se charge pas. Réessaie dans un instant.'));return}}
  listeJeux()}
function listeJeux(){const x=ecrans.get(pour);if(!x||!cat)return;const sol=x.e.r==='sol',q=norm($('cherche').value.trim()),
    L=cat.filter(c=>(sol?c.sol:c.mur)&&(sol||filtre==='tous'||(filtre==='tel')===c.tel)&&(!q||norm(c.t+' '+c.p).includes(q)));$('filtres').hidden=sol; /* au sol, aucun jeu à téléphones : le tri n'a pas lieu d'être */
  /* « Mes favoris » (lib/favoris.js) : une famille de plus, tout en haut ; le cœur se met dans la fiche dépliée d'un jeu */
  const FV=window.FAVORIS;
  const carte=c=>{const d=el('div','jeu'),b=el('button','tete'),im=el('img');d.dataset.h=c.h;b.type='button';im.loading='lazy';im.alt='';im.src='../'+c.i;
    b.append(im,el('b',FV&&FV.a(c.h)?'fav':'',c.t),el('small','',[c.deco?'Décor à projeter':c.tel?'Avec téléphones':'Sans téléphone',c.spo?'Spotify':''].filter(Boolean).join(' · ')));d.append(b);
    b.onclick=()=>{const ouvert=d.dataset.o;for(const o of $('liste').querySelectorAll('[data-o]')){delete o.dataset.o;for(const y of o.querySelectorAll('p,.b'))y.remove()}if(ouvert)return;d.dataset.o=1;
      d.append(el('p','',c.p),bouton(c.deco?'Lancer ce décor':'Lancer '+(sol?'au sol':'sur « '+nomDe(x)+' »'),()=>{ordre(pour,{c:'jeu',h:c.h,e:sol?'sol':'mur'});$('jeux').close();dit('« '+c.t+' » se lance.');ouvrePilote(pour,'jeu')},'vif'));
      if(FV){const k=bouton(FV.a(c.h)?'Retirer de mes favoris':'Ajouter à mes favoris',()=>{const y=d.getBoundingClientRect().top,on=FV.bascule(c.h,sol?'sol':'tele');dit(on?'« '+c.t+' » est dans tes favoris, tout en haut de la liste.':'« '+c.t+' » n’est plus dans tes favoris.');
        /* la liste est redessinée, ce jeu reste ouvert et sous le doigt */
        listeJeux();const n=[...$('liste').querySelectorAll('.jeu')].find(o=>o.dataset.h===c.h);if(n){n.querySelector('.tete').click();$('liste').scrollTop+=n.getBoundingClientRect().top-y}},FV.a(c.h)?'fav':'');k.prepend(FV.coeur());d.append(k)}
      d.scrollIntoView({block:'nearest'})};return d};
  /* sans mot cherché, les jeux sont rangés par famille, comme à l'accueil (lib/rangement.js) : on touche une famille pour la déplier */
  const G=window.RANGEMENT,F=G&&!q?(sol?G.SOL:G.TELE).map(f=>[f[0],f[2].map(h=>L.find(c=>c.h===h)).filter(Boolean)]).filter(f=>f[1].length):null;
  if(!F){$('liste').replaceChildren(...L.map(carte))}
  else{const pris=new Set(F.flatMap(f=>f[1])),autres=new Set(Object.values(G.VERSIONS).map(v=>v[0])),reste=L.filter(c=>!c.deco&&!pris.has(c)&&!autres.has(c.h)),deco=L.filter(c=>c.deco);if(reste.length)F.push(['Autres jeux',reste]);if(deco.length)F[x.e.r==='sol'?'unshift':'push'](['Décors pour la table et la cuisine',deco]);
    const mes=FV?FV.liste().map(x=>L.find(c=>c.h===x.h)).filter(Boolean):[];if(mes.length)F.unshift(['Mes favoris',mes]);
    if(!F.some(f=>f[0]===famO))famO='';
    $('liste').replaceChildren(...F.flatMap(([nom,J])=>{const b=el('button','fam');b.type='button';b.setAttribute('aria-expanded',String(nom===famO));b.append(el('b',nom==='Mes favoris'?'fav':'',nom),el('small','',String(J.length)));b.onclick=()=>{famO=famO===nom?'':nom;listeJeux()};return nom===famO?[b,...J.map(c=>{const d=carte(c);if(nom==='Mes favoris')d.querySelector('b').className='';return d})]:[b]}))}
  if(!L.length)$('liste').append(el('p','aide',sol?'Aucun jeu ne correspond. Les jeux qu’on suit sur un écran, téléphone en main (karaoké, quiz, enquêtes…), ne sont proposés que sur la télé.':'Aucun jeu ne correspond. Les jeux où l’on se tient debout sur l’image ne sont proposés qu’au sol.'))}
$('cherche').oninput=listeJeux;$('jFerme').onclick=()=>$('jeux').close();
for(const b of $('filtres').children)b.onclick=()=>{filtre=b.dataset.f;for(const o of $('filtres').children)o.setAttribute('aria-pressed',String(o===b));listeJeux()};

/* ---------- la musique : le juke-box de l'écran du salon ---------- */
let sigM='',tVol=0,tEnvoi=0,idMus='';
function peintMusique(V){const x=V.find(x=>x.e.mus&&x.e.r==='salon')||V.find(x=>x.e.mus),m=x&&x.e.mus;$('sMus').hidden=!m;if(!m)return;idMus=x.e.id;
  if(Date.now()-tVol>4000&&document.activeElement!==$('muV')&&m.vo>=0)$('muV').value=m.vo;
  const s=JSON.stringify([m.ph,m.ti,m.ar,m.p,m.s,m.vo>=0]);if(s===sigM)return;sigM=s;
  $('muT').textContent=m.ti||(m.ph==='connexion'?'Le juke-box n’est pas relié à Spotify':m.ph==='jeu'?'Un jeu a pris la musique':'Aucune chanson pour l’instant');
  $('muA').textContent=m.ti?m.ar+(m.ph==='pause'?' · en pause':''):m.ph==='connexion'?'À faire une fois sur le PC du salon : « Relier Spotify », dans le juke-box.':m.ph==='jeu'?'Le juke-box reprendra après le jeu.':'Les invités en ajoutent depuis leur téléphone.';
  $('muP').hidden=!m.p;$('muP').textContent=m.p;$('muS').hidden=!m.s;$('muVol').hidden=!(m.vo>=0)}
$('muP').onclick=()=>ordre(idMus,{c:'mus',k:'pause'});$('muS').onclick=()=>ordre(idMus,{c:'mus',k:'suite'});
const volume=fin=>{tVol=Date.now();if(!fin&&tVol-tEnvoi<250)return;tEnvoi=tVol;ordre(idMus,{c:'mus',k:'vol',v:+$('muV').value})};
$('muV').oninput=()=>volume(false);$('muV').onchange=()=>{volume(true);$('muV').blur()};

/* ---------- les boutons et les réglages de ce que montre un écran, comme si on était devant (miroir.js) ---------- */
let pil='',pilSig='',pilVue='';const pilZ=new Map(),DEPART=/^(lancer|jouer|rejouer|commencer|démarrer|c[’']est parti)/i;
function ouvrePilote(id,z){if(!ecrans.get(id))return;pil=id;if(z)pilZ.set(id,z);pilSig='';$('piCorps').replaceChildren(el('p','aide','On demande à l’écran ce qu’il montre…'));$('pilote').showModal();regarde();peintPilote()}
const regarde=()=>{if(pil&&$('pilote').open)ordre(pil,{c:'vois',z:pilZ.get(pil)||''})};setInterval(regarde,5000);
function peintPilote(){if(!pil||!$('pilote').open)return;const x=ecrans.get(pil);if(!x){$('pilote').close();return}const e=x.e,ui=e.ui,A=document.activeElement,ok=vif(x);
  $('piTitre').textContent=nomDe(x);$('piQuoi').textContent=ok?quoi(e):'Cet écran ne répond plus.';
  const s=JSON.stringify([e.cmd,ui,ok,e.v]);if(s===pilSig)return;
  /* on ne redessine pas sous le doigt : un champ, une liste ou un curseur en cours garde la main */
  if(A&&$('piCorps').contains(A)&&/^(INPUT|SELECT|TEXTAREA)$/.test(A.tagName)&&A.type!=='checkbox')return;
  pilSig=s;const C=[],agit=(i,o,plus)=>ordre(pil,{c:'agit',z:ui.z,q:{i,k:o.k,n:o.n,r:o.r||'',...plus}});
  if(ui&&ui.s.length>1){const l=el('div','ligne parts');for(const[z,n]of ui.s){const b=bouton(n,()=>{pilZ.set(pil,z);regarde()},'pt');b.setAttribute('aria-pressed',String(z===ui.z));l.append(b)}C.push(l)}
  if(ok&&e.v.deco&&e.v.l){const l=el('div','ligne cmd');l.append(commande(e));C.push(l)}
  if(ok&&(e.cmd||[]).length){const l=el('div','ligne cmd');for(const[k,nom]of e.cmd)l.append(bouton(k==='suite'?nom+' ▶':'◀ '+nom,()=>ordre(pil,{c:'touche',k}),k==='suite'?'vif':''));C.push(l)}
  /* le bouton qui fait démarrer, souvent tout en bas de la fiche d'un jeu, est repris en haut */
  if(ok&&ui){const l=el('div','ligne cmd');ui.L.forEach((o,i)=>{if(o.k==='b'&&DEPART.test(o.n)&&l.children.length<2){const b=bouton(o.n,()=>{b.classList.add('attend');agit(i,o)},'vif');l.append(b)}});if(l.children.length&&ui.L.length>8)C.push(l)}
  if(!ok);else if(!ui)C.push(el('p','aide','On demande à l’écran ce qu’il montre…'));
  else if(!ui.L.length)C.push(el('p','aide',e.v.deco&&e.v.l?'Les réglages du décor sont derrière « Commander ce décor ».':e.v.j?'Ce jeu ne montre aucun bouton pour l’instant. Les touches du clavier, plus bas, lui parviennent quand même.':'Rien à régler ici pour l’instant.'));
  else{let g=null,r=null,ligne=null;const rang=t=>{if(t)C.push(el('p','rang',t))};
    ui.L.forEach((o,i)=>{if((o.g||'')!==g){g=o.g||'';r=null;ligne=null;if(g)C.push(el('h4','',g))}
      if(o.k==='b'){if(!ligne||(o.r||'')!==r){r=o.r||'';rang(r);ligne=el('div','ligne');C.push(ligne)}const b=bouton(o.n||o.r,()=>{b.classList.add('attend');agit(i,o)},'pt');if(o.p)b.setAttribute('aria-pressed','true');ligne.append(b);return}
      ligne=null;r=null;
      if(o.k==='c'){const l=el('label','bascule'),c=el('input');c.type='checkbox';c.checked=!!o.v;c.onchange=()=>agit(i,o);l.append(c,el('span','',[o.r,o.n].filter(Boolean).join(' : ')));C.push(l)}
      else if(o.k==='s'){rang([o.r,o.n].filter(Boolean).join(' : '));const c=el('select','champ');for(const[v,t]of o.o){const q=el('option','',t);q.value=v;c.append(q)}c.value=o.v;c.onchange=()=>{agit(i,o,{v:c.value});c.blur()};C.push(c)}
      else if(o.k==='r'){rang([o.r,o.n].filter(Boolean).join(' : '));const c=el('input');c.type='range';c.min=o.mi;c.max=o.ma;c.step=o.st;c.value=o.v;let t=0;
        c.oninput=()=>{if(Date.now()-t>250){t=Date.now();agit(i,o,{v:+c.value})}};c.onchange=()=>{agit(i,o,{v:+c.value});c.blur()};C.push(c)}
      else if(o.k==='t'){rang([o.r,o.n].filter(Boolean).join(' : '));const f=el('form','ligne saisie'),c=el('input','champ');c.type='text';if(o.nb)c.inputMode='decimal';c.value=o.v;c.placeholder=o.ph||'';c.maxLength=200;c.autocomplete='off';c.setAttribute('aria-label',o.n||o.r||'Texte');
        const b=el('button','b pt','OK');b.type='submit';f.append(c,b);f.onsubmit=ev=>{ev.preventDefault();agit(i,o,{v:c.value,e:1});c.blur();b.blur()};C.push(f)}})}
  if(ok&&e.v.j)C.push(el('hr'),bouton(e.v.deco?'Arrêter le décor':'Arrêter le jeu',()=>ordre(pil,{c:'fin'}),'rouge'));
  /* la page reste où on l'a laissée, sauf si l'écran montre autre chose (un panneau qui s'ouvre, un autre jeu) */
  const vue=ui?ui.z+'|'+(ui.L[0]?(ui.L[0].g||'')+'|'+ui.L[0].n:''):'',haut=vue===pilVue?$('piCorps').scrollTop:0;pilVue=vue;$('piCorps').replaceChildren(...C);$('piCorps').scrollTop=haut}
for(const b of $('piClavier').querySelectorAll('button'))b.onclick=()=>{const x=ecrans.get(pil);if(x)ordre(pil,{c:'clavier',z:(x.e.ui&&x.e.ui.z)||'',k:b.dataset.k})};
$('piFerme').onclick=()=>$('pilote').close();$('pilote').addEventListener('close',()=>{pil=''});
/* dit, nomDe, vif : pour le pilote automatique (pilote-tele.js), qui ajoute sa rubrique à cette page */
window.__tele={ecrans,ordre,tous,ouvrePilote,dit,nomDe,vif,get lie(){return R.lie}};
})();
