/* La télécommande de l'hôte : son téléphone pilote tous les écrans de la soirée (ensemble/index.html).
   On y arrive en scannant le QR code « Télécommande » d'un écran : c'est le seul lien qui porte la clé de l'hôte (regie.js, lib/applis.js).
   Elle montre ce que fait chaque écran, change l'appli devant, lance ou arrête un jeu, affiche le QR code des invités, et tient la liste de ceux
   qui ont soif. Scanner le code d'un écran d'une autre soirée (un autre appareil qui vient d'ouvrir la page) propose de l'ajouter à la sienne. */
(async()=>{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const lit=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const ESSAI=REGIE.ESSAI,SOIREE=APPLIS.soiree,H14=14*3600e3,SUJ='jeuxausol-soiree-v1/'+SOIREE,
  NOMS={'jukebox/':'Juke-box','photos/':'Photos','missions/':'Missions','bar/':'Bar','oscars/':'Oscars','bestiole/':'Bestiole'},
  ROLES={salon:'Écran du salon',tele:'Télé',sol:'Vidéoprojecteur au sol',tout:'Écran en plus'},ORDRE=['salon','tele','sol','tout'];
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
const ecrans=new Map(),servis=new Map();let sig='',sigS='',cat=null,pour='',filtre='tous',connus=null;
const R=await REGIE.canal({code:SOIREE,k:APPLIS.cle,g:APPLIS.regie,sujets:[SUJ+'/a/+'],surLien:()=>peint(),
  surAutre(t,m,url){if(t===SUJ+'/a/'+String(m.j).slice(0,-1))APPLIS.entend(m,url)},
  surEtat(o){if(typeof o.r!=='string'||!o.v||typeof o.v!=='object')return;const a=ecrans.get(o.id);if(a&&!(o.q>a.e.q))return;if(!a&&ecrans.size>=12)return;
    ecrans.set(o.id,{e:o,vu:Date.now(),jt:a?(a.jt[0]===o.jt?a.jt:[o.jt,a.jt[0]]):[o.jt,'']});if(!a)R.ordre({a:o.id,j:o.jt,c:'la'});peint()},
  /* « Nouvelle soirée » sur un écran : la télécommande suit, si l'ordre vient bien d'un écran qu'elle connaît */
  surOrdre(o){if(o.a!=='tele'||o.c!=='soiree')return;const x=ecrans.get(o.de);if(!x||!x.jt.includes(o.j)||!REGIE.CODE.test(o.code||'')||!REGIE.CLE.test(o.k||'')||!REGIE.CLE.test(o.g||''))return;
    ecrit('geogame_cles',{...lit('geogame_cles'),[o.code]:o.k});ecrit('geogame_hote',{...lit('geogame_hote'),[o.code]:o.g});ecrit('geogame_tele',{code:o.code,t:Date.now()});location.replace(ici(o.code))}});
if(!R){etat('La liaison ne s’ouvre pas sur ce téléphone');return}
const vif=x=>Date.now()-x.vu<10e3,ordre=(id,o)=>{const x=ecrans.get(id);if(x)R.ordre({...o,a:id,j:x.e.jt})},tous=o=>{for(const[id,x]of ecrans)if(vif(x))ordre(id,o)};
const nomDe=x=>{const L=[...ecrans.values()].filter(y=>y.e.r===x.e.r).sort((a,b)=>a.e.id<b.e.id?-1:1),i=L.indexOf(x);return(ROLES[x.e.r]||'Écran')+(i>0?' '+(i+1):'')};
const quoi=e=>e.v.j?'Jeu : '+e.v.t+(e.v.e==='sol'?' (image au sol)':''):e.v.d?NOMS[e.v.d]||e.v.d:(e.zones||[]).length?e.zones.map(d=>NOMS[d]).join(', '):e.r==='sol'?'En veille, prêt pour un jeu':'Rien pour l’instant';

/* ---------- ce qu'on voit ---------- */
function carte(x){const e=x.e,a=el('article','carte ecran'+(vif(x)?'':' muet')),h=el('header'),d=el('div'),p=el('button','plus','⋯');
  d.append(el('b','nom',nomDe(x)),el('span','quoi',quoi(e)));p.type='button';p.setAttribute('aria-label','Rôle et réglages de cet écran');p.onclick=()=>ouvrePlus(e.id);h.append(d,p);a.append(h);
  if(!vif(x)){a.append(el('p','avis','Cet écran ne répond plus.'));return a}
  const avis=[];if(!e.plein)avis.push('il n’est pas en plein écran');if(!e.son&&(e.r==='salon'||e.r==='tout'))avis.push('sa sonnette reste muette tant qu’on n’a pas cliqué dessus une fois');if(avis.length)a.append(el('p','avis','À savoir : '+avis.join(', ')+'.'));
  if((e.cmd||[]).length){const l=el('div','ligne cmd');for(const[k,nom]of e.cmd)l.append(bouton(k==='suite'?nom+' ▶':'◀ '+nom,()=>ordre(e.id,{c:'touche',k}),k==='suite'?'vif':''));a.append(l)}
  if((e.apps||[]).length){const l=el('div','ligne'),puce=(nom,on,f)=>{const b=bouton(nom,f,'pt');b.setAttribute('aria-pressed',String(!!on));return b};
    if((e.zones||[]).length)l.append(puce('Les trois applis',!e.v.j&&!e.v.d,()=>ordre(e.id,{c:'montre',d:''})));for(const j of e.apps)l.append(puce(NOMS[j]||j,e.v.d===j,()=>ordre(e.id,{c:'montre',d:j})));a.append(l)}
  if(e.r==='tele'||e.r==='sol'){const l=el('div','ligne'),s=(nom,r)=>{const b=bouton(nom,()=>{if(e.r!==r)ordre(e.id,{c:'role',r})},'pt');b.setAttribute('aria-pressed',String(e.r===r));return b};
    l.append(el('span','','Son image va'),s('sur la télé','tele'),s('au sol','sol'));a.append(l)}
  const l=el('div','ligne');if(e.v.j)l.append(bouton('Arrêter le jeu',()=>ordre(e.id,{c:'fin'}),'rouge'));l.append(bouton(e.v.j?'Changer de jeu':'Lancer un jeu',()=>ouvreJeux(e.id),e.v.j||e.r==='salon'?'':'vif'));a.append(l);return a}
function peint(){const L=[...ecrans.values()].sort((a,b)=>ORDRE.indexOf(a.e.r)-ORDRE.indexOf(b.e.r)||(a.e.id<b.e.id?-1:1)),V=L.filter(vif),
    s=JSON.stringify(L.map(x=>[x.e.id,x.e.r,x.e.v,x.e.cmd,x.e.apps,x.e.zones,x.e.plein,x.e.son,vif(x)]));
  if(s!==sig){sig=s;$('ecrans').replaceChildren(...L.map(carte));$('aucun').hidden=!!L.length}
  etat('Soirée '+SOIREE+(V.length?' · '+V.length+(V.length>1?' écrans':' écran'):R.lie?' · aucun écran pour l’instant':' · on cherche le relais…'),R.lie&&V.length>0);
  if(V.length&&document.activeElement!==$('muet'))$('muet').checked=!!V[0].e.muet;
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
    L=cat.filter(c=>(sol||c.mur)&&(filtre==='tous'||(filtre==='tel')===c.tel)&&(!q||norm(c.t+' '+c.p).includes(q)));
  $('liste').replaceChildren(...L.map(c=>{const d=el('div','jeu'),b=el('button','tete'),im=el('img');b.type='button';im.loading='lazy';im.alt='';im.src='../'+c.i;
    b.append(im,el('b','',c.t),el('small','',[c.tel?'Avec téléphones':'Sans téléphone',c.spo?'Spotify':''].filter(Boolean).join(' · ')));d.append(b);
    b.onclick=()=>{const ouvert=d.dataset.o;for(const o of $('liste').querySelectorAll('[data-o]')){delete o.dataset.o;o.querySelector('p').remove();o.querySelector('.b').remove()}if(ouvert)return;d.dataset.o=1;
      d.append(el('p','',c.p),bouton('Lancer '+(sol?'au sol':'sur « '+nomDe(x)+' »'),()=>{ordre(pour,{c:'jeu',h:c.h,e:sol?'sol':'mur'});$('jeux').close();dit('« '+c.t+' » se lance.')},'vif'));d.scrollIntoView({block:'nearest'})};return d}));
  if(!L.length)$('liste').append(el('p','aide',sol?'Aucun jeu ne correspond.':'Aucun jeu ne correspond. Les jeux où l’on se tient debout sur l’image ne sont proposés qu’au sol.'))}
$('cherche').oninput=listeJeux;$('jFerme').onclick=()=>$('jeux').close();
for(const b of $('filtres').children)b.onclick=()=>{filtre=b.dataset.f;for(const o of $('filtres').children)o.setAttribute('aria-pressed',String(o===b));listeJeux()};
/* dit, nomDe, vif : pour le pilote automatique (pilote-tele.js), qui ajoute sa rubrique à cette page */
window.__tele={ecrans,ordre,tous,dit,nomDe,vif,get lie(){return R.lie}};
})();
