/* Le mur de photos sur le téléphone : prendre ou choisir une photo, l'envoyer au mur, retirer les siennes, regarder celles des autres.
   Rien n'est déposé sur Internet : la photo est réduite ici (ce qui efface au passage la position GPS du fichier), chiffrée avec la clé du
   QR code, puis réclamée tranche par tranche par l'écran qui tient le mur (tuyau.js). Tant que le mur n'a pas dit « reçue », le téléphone
   garde la photo et la repropose, même après une coupure ou une page refermée. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,propre=IMAGE.propre,dec=new TextDecoder();
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e},vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},pl=(n,m)=>n+' '+m+(n>1?'s':''),alea=n=>Math.random().toString(36).slice(2,2+n).padEnd(n,'0');
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,SUJ=SUJET+code;
if(h[2])history.replaceState(null,'',location.pathname+location.search+'#'+h[0]+'-'+(h[1]||0));   /* la clé ne reste pas dans la barre d'adresse */
let id0=ls('cn_id')||alea(8);ls('cn_id',id0);const moi={id:id0.startsWith('mur')?'x'+id0.slice(1):id0,n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};
let S=null,vu=-1e9,dedans=false,C=null,client=null,ok=false,liste=[],vuV='',albumVu='';
let tDit=0;const dit=(t,d=4.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};
const page=p=>{for(const s of document.querySelectorAll('.page'))s.classList.toggle('on',s.id===p);scrollTo(0,0)};

/* ---------- ce que le téléphone garde : ses photos, jusqu'à ce que le mur les ait ---------- */
let db=null;const req=r=>new Promise((ok,ko)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}),M=new Map();
async function ouvreBase(){try{const r=indexedDB.open('geogame-photos-tel',1);r.onupgradeneeded=()=>r.result.createObjectStore('miennes',{keyPath:'id'});db=await req(r);
    for(const e of await req(db.transaction('miennes').objectStore('miennes').getAll())){if(Date.now()-e.t>20*3600e3||e.p!==code){oublie(e.id);continue}M.set(e.id,e)}}catch(e){db=null}}
const garde=e=>{if(!db)return;const{url,enCours,bouge,attend,av,...o}=e;try{db.transaction('miennes','readwrite').objectStore('miennes').put(o)}catch(x){}};
const oublie=id=>{const e=M.get(id);if(e&&e.url)URL.revokeObjectURL(e.url);M.delete(id);if(db)try{db.transaction('miennes','readwrite').objectStore('miennes').delete(id)}catch(x){}};

/* ---------- accueil ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,k],i)=>{const b=el('button');b.style.background=k;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peintMoi()};$('couleurs').append(b)});
const peintMoi=()=>{[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c));$('moi').style.setProperty('--c',COULEURS[moi.c][1]);$('moi').lastElementChild.textContent=$('nom').value.trim()||'Toi'};$('nom').oninput=peintMoi;peintMoi();
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
$('go').onclick=()=>{const n=propre($('nom').value,12);if(!n){$('nom').focus();return $('avis').textContent='Écris ton prénom : il signera tes photos.'}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);entre()};
function entre(){APPLIS.entree();dedans=true;page('salle');connecte(pref);envois();idee()}

/* ---------- relais ---------- */
const attente=new Map();let relaisN=0,tRelais=0;
function connecte(i){const R=listeRelais(),url=R[(relaisN=i)%R.length];ok=false;tRelais=now();if(client)try{client.end(true)}catch(e){}
  const c=client=brancheRelais(url,[SUJ+'/e',SUJ+'/r/'+moi.id,SUJ+'/q/'+moi.id,SUJ+'/d/'+moi.id],recoit,e=>{if(c!==client)return;ok=e==='ok';if(ok){present();for(const a of attente.values())a.f()}etat()})}
async function recoit(t,m,c){if(c!==client)return;const g=t.slice(SUJ.length);if(await TUYAU.recoit(g,m,c))return;const o=await TUYAU.lit(m);if(!o||typeof o!=='object')return;
  if(g==='/e'){if(!o.chef||typeof o.id!=='string')return;const neuf=!S||S.id!==o.id;S=o;vu=now();TUYAU.vu(o.id,c);if(neuf){vuV='';for(const e of M.values())e.attend=0}
    if(albumVu&&albumVu!==o.al){liste=[];vuV=''}albumVu=o.al;appel();etat();if(o.v!==vuV&&o.gal)voitListe();$('galerieB').hidden=!o.gal||!liste.length;return}
  if(o.t==='reponse')return TUYAU.reponse(o);
  if(o.t==='recu'){const e=M.get(o.i);if(e&&e.etat==='attente')o.err?refuse(e,'Le mur n’a pas pu lire cette photo.'):arrivee(e);return}
  const a=attente.get(o.k);if(a){attente.delete(o.k);a.fin(o)}}
/* une demande est répétée jusqu'à la réponse : l'écran n'agit qu'une fois */
function demande(m,s=10){return new Promise(fin=>{const k=alea(10),f=()=>TUYAU.dit('/a/'+moi.id,{id:moi.id,n:moi.n,c:moi.c,...m,k});attente.set(k,{fin,e:now()+s,t:now(),f});f()})}
const present=()=>{if(dedans&&ok&&!document.hidden)TUYAU.dit('/j/'+moi.id,{id:moi.id,n:moi.n,c:moi.c})};
/* la liaison directe avec l'écran, par le Wi-Fi : les photos passent bien plus vite */
let tAppel=-1e9;function appel(){if(!S||!TUYAU.possible||document.hidden||TUYAU.direct(S.id))return;if(now()-tAppel<(TUYAU.appel(S.id)?25:6))return;tAppel=now();TUYAU.appelle(S.id)}
const relie=()=>ok&&S&&now()-vu<9;
function etat(){const b=relie(),t=!ok?'On cherche le mur…':!S?'On cherche le mur…':!b?'Le mur ne répond plus. Est-il toujours affiché ?':'Relié au mur'+(S.nb?' · '+pl(S.nb,'photo'):'');$('etat').classList.toggle('bon',b);$('etat').lastElementChild.textContent=t}
setInterval(()=>{const T=now();for(const[k,a]of attente)if(T>a.e){attente.delete(k);a.fin({err:'muet'})}else if(T-a.t>2.5&&ok){a.t=T;a.f()}
  if(!dedans)return;etat();
  /* ce relais ne donne rien : on essaie le suivant */
  if(!document.hidden&&T-tRelais>9&&T-vu>12&&listeRelais().length>1)connecte(relaisN+1);
  pousse()},1000);
setInterval(present,5000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dedans){present();appel();if(S&&S.gal&&S.v!==vuV)voitListe()}});

/* ---------- choisir une photo ---------- */
let pile=[];
$('prendre').onclick=()=>{$('camera').value='';$('camera').click()};$('choisir').onclick=()=>{$('fichiers').value='';$('fichiers').click()};
$('camera').onchange=$('fichiers').onchange=async e=>{const F=[...e.target.files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|gif)$/i.test(f.name)).slice(0,10);if(!F.length)return;
  dit('Un instant…',20);pile=[];for(const f of F){const r=await IMAGE.reduit(f);if(r)pile.push(r)}$('dit').hidden=true;
  if(!pile.length)return dit('Ce téléphone n’arrive pas à lire cette photo. Essaie avec une autre.',6);
  const u=URL.createObjectURL(pile[0].blob);$('apImg').onload=()=>URL.revokeObjectURL(u);$('apImg').src=u;$('leg').value='';$('apLeg').textContent='';
  $('plusieurs').hidden=pile.length<2;$('plusieurs').textContent=pile.length+' photos choisies. La légende ira sur toutes.';$('envoyer').textContent=pile.length>1?'Accrocher les '+pile.length:'Accrocher au mur';$('apercu').showModal()};
$('leg').oninput=()=>$('apLeg').textContent=propre($('leg').value,60);$('leg').onkeydown=e=>{if(e.key==='Enter')$('leg').blur()};
$('annuler').onclick=()=>{pile=[];$('apercu').close()};
$('envoyer').onclick=async()=>{const leg=propre($('leg').value,60),P=pile;pile=[];$('apercu').close();
  for(const r of P){const m=await IMAGE.reduit(r.blob,240,.72),e={id:alea(10),p:code,t:Date.now(),leg,w:r.w,h:r.h,etat:'attente',image:r.blob,mini:m?m.blob:r.blob,al:''};M.set(e.id,e);garde(e)}
  vib(30);envois();pousse();scrollTo({top:0,behavior:'smooth'});if(!relie())dit('Le mur ne répond pas pour l’instant. Ta photo partira toute seule dès qu’il sera là.',7)};

/* ---------- envoyer : une photo à la fois, la plus ancienne d'abord ---------- */
async function pousse(){if(!relie())return;const e=[...M.values()].filter(e=>e.etat==='attente').sort((a,b)=>a.t-b.t)[0];if(!e||e.enCours)return;const T=now();
  /* déjà proposée : on ne la repropose que si le mur ne réclame plus rien depuis un moment */
  if(e.attend&&(T-e.attend<22||T-(e.bouge||0)<9))return;
  e.enCours=true;const r=await demande({t:'photo',i:e.id,o:e.image.size,leg:e.leg},8);e.enCours=false;
  if(r.recu)arrivee(e);else if(r.ok){e.attend=now();e.bouge=e.bouge||now()}
  else if(r.err==='retiree')oublie(e.id),envois();else if(r.err==='plein')refuse(e,'Le mur est plein : il ne prend plus de photos.');else if(r.err==='lourd')refuse(e,'Cette photo est trop lourde pour le mur.')}
TUYAU.surService=(nom,i,n)=>{const e=M.get(nom.slice(2));if(!e||nom[0]!=='p')return;e.bouge=now();e.av=Math.max(e.av||0,i/n);const b=document.querySelector('[data-envoi="'+e.id+'"] u i');if(b)b.style.width=Math.round(e.av*100)+'%'};
function arrivee(e){e.etat='mur';e.al=S?S.al:'';e.image=null;e.av=1;garde(e);vib([20,60,20]);envois();dit('Ta photo est au mur. Lève les yeux !')}
function refuse(e,t){e.etat='refus';e.msg=t;e.image=null;garde(e);envois();dit(t,7)}
/* la liste « Tes photos » */
function envois(){const L=[...M.values()].filter(e=>e.etat!=='mur'||!S||!e.al||e.al===S.al).sort((a,b)=>b.t-a.t);
  $('envois').replaceChildren(...(L.length?[el('h2','','Tes photos')]:[]),...L.map(e=>{const d=el('div','envoi'),im=el('img'),s=el('span'),b=el('button','',e.etat==='mur'?'Retirer':e.etat==='refus'?'Effacer':'Annuler');d.dataset.envoi=e.id;e.url=e.url||URL.createObjectURL(e.mini);im.src=e.url;im.alt='';
    s.textContent=e.etat==='mur'?'Au mur':e.etat==='refus'?'Pas accrochée':'En route vers le mur…';if(e.etat==='refus')s.append(el('small','',e.msg||''));else if(e.leg)s.append(el('small','',e.leg));
    if(e.etat==='attente'){const u=el('u'),i=el('i');i.style.width=Math.round((e.av||0)*100)+'%';u.append(i);s.append(u)}
    let sur=0;b.onclick=async()=>{if(e.etat!=='mur'){oublie(e.id);return envois()}if(now()-sur>4){sur=now();b.textContent='Sûr ?';setTimeout(()=>{if(b.isConnected)b.textContent='Retirer'},4000);return}
      b.disabled=true;const r=await demande({t:'retire',i:e.id});if(r.ok){oublie(e.id);liste=liste.filter(f=>f.id!==e.id);envois();galerie();dit('Ta photo est retirée du mur.')}else{b.disabled=false;b.textContent='Retirer';dit('Le mur ne répond pas. Réessaie dans un instant.')}};
    d.append(im,s,b);return d}))}
function idee(){const I=IMAGE.IDEES[Math.random()*IMAGE.IDEES.length|0];$('idee').firstElementChild.textContent=I[0];$('idee').querySelector('b').textContent=I[1]}
$('idee').onclick=idee;

/* ---------- le mur, sur le téléphone (si l'écran le permet) ---------- */
const minis=new Map();let enListe=false,tListe=-1e9,montre=24;
async function voitListe(){if(enListe||!S||document.hidden||now()-tListe<3)return;enListe=true;tListe=now();const v=S.v,de=S.id;try{const o=await TUYAU.prend(de,'liste');let L=null;try{L=o&&JSON.parse(dec.decode(o))}catch(e){}
    if(L&&Array.isArray(L.l)){vuV=v;liste=L.l.filter(a=>Array.isArray(a)&&typeof a[0]==='string').map(a=>({id:a[0],pid:a[1],n:propre(a[2],12),c:a[3]|0,leg:propre(a[4],60),co:Array.isArray(a[8])?a[8]:[]})).reverse();
      /* une photo à moi que le mur n'a plus : elle a été retirée depuis l'écran */
      const la=new Set(liste.map(f=>f.id));for(const e of[...M.values()])if(e.etat==='mur'&&e.al===L.al&&!la.has(e.id))oublie(e.id);envois();galerie()}}finally{enListe=false}}
const oeil=new IntersectionObserver(E=>{for(const x of E)if(x.isIntersecting){oeil.unobserve(x.target);mini(x.target.dataset.id).then(u=>{if(u)x.target.firstElementChild.src=u})}},{rootMargin:'300px'});
let file=Promise.resolve();
function mini(id){const m=M.get(id);if(m){m.url=m.url||URL.createObjectURL(m.mini);return Promise.resolve(m.url)}if(minis.has(id))return minis.get(id);
  const p=file=file.then(async()=>{if(!S)return'';const o=await TUYAU.prend(S.id,'v:'+id);return o&&IMAGE.estJpeg(o)?URL.createObjectURL(new Blob([o],{type:'image/jpeg'})):''});minis.set(id,p);p.then(u=>{if(!u)minis.delete(id)});return p}
function galerie(){const ouvert=!!(S&&S.gal&&liste.length);$('galerieB').hidden=!ouvert;if(!ouvert)return;$('galerieN').textContent=pl(liste.length,'photo')+'. Touche une photo pour la voir en grand.';
  const vieux=new Map([...$('galerie').children].map(b=>[b.dataset.id,b])),L=liste.slice(0,montre).map(f=>{let b=vieux.get(f.id);if(!b){b=el('button');b.dataset.id=f.id;const im=el('img');im.alt='Photo de '+f.n;b.append(im,el('em'));b.onclick=()=>voit(f.id);oeil.observe(b)}
    b.classList.toggle('mien',f.pid===moi.id);b.lastElementChild.textContent=f.co.length?'❤️ '+f.co.length:'';b.lastElementChild.hidden=!f.co.length;return b});
  if(liste.length>montre){const p=el('button','','Voir plus');p.dataset.id='+';p.style.cssText='aspect-ratio:auto;grid-column:1/-1;min-height:48px';p.onclick=()=>{montre+=24;galerie()};L.push(p)}$('galerie').replaceChildren(...L)}
let vue=null;
async function voit(id){const f=liste.find(f=>f.id===id);if(!f)return;vue=f;$('vueImg').removeAttribute('src');$('vueImg').alt='Photo de '+f.n;$('vueLeg').textContent=f.leg;$('vueQui').textContent=f.pid===moi.id?'Ta photo':'Photo de '+f.n;
  const mien=f.pid===moi.id;$('aime').hidden=mien;$('oter').hidden=!mien&&!APPLIS.hote; // l'hôte (le téléphone qui sert de télécommande) peut retirer toute photo
  $('oter').textContent='Retirer du mur';$('garder').textContent='Enregistrer';$('garder').removeAttribute('href');peintCoeur();$('vue').showModal();const u=await mini(id);if(vue===f&&u)$('vueImg').src=u}
const peintCoeur=()=>{if(!vue)return;const o=vue.co.includes(moi.id);$('aime').setAttribute('aria-pressed',String(o));$('aime').textContent=(o?'❤️ Tu aimes':'🤍 J’aime')+(vue.co.length?' · '+vue.co.length:'')};
$('aime').onclick=async()=>{const f=vue;if(!f)return;const o=!f.co.includes(moi.id);if(o)f.co.push(moi.id);else f.co=f.co.filter(x=>x!==moi.id);vib(20);peintCoeur();galerie();const r=await demande({t:'coeur',i:f.id,o:o?1:0});if(r.err==='muet')dit('Le mur ne répond pas. Réessaie dans un instant.')};
/* la grande photo n'est réclamée que si l'invité veut la garder */
$('garder').onclick=async e=>{if($('garder').hasAttribute('href'))return;e.preventDefault();const f=vue;if(!f||!S)return;$('garder').textContent='Un instant…';const o=await TUYAU.prend(S.id,'p:'+f.id,p=>{$('garder').textContent=Math.round(p*100)+' %'});
  if(vue!==f)return;if(!o||!IMAGE.estJpeg(o)){$('garder').textContent='Enregistrer';return dit('La photo n’est pas arrivée. Réessaie.')}const u=URL.createObjectURL(new Blob([o],{type:'image/jpeg'}));$('garder').href=u;$('garder').download='photo-'+f.n.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+f.id.slice(0,4)+'.jpg';$('garder').textContent='Enregistrer';$('garder').click();setTimeout(()=>URL.revokeObjectURL(u),60e3)};
let surOter=-1e9;$('oter').onclick=async()=>{const f=vue;if(!f)return;if(now()-surOter>4){surOter=now();$('oter').textContent='Sûr ? Touche encore';return}surOter=-1e9;const sien=f.pid===moi.id,r=await demande({t:'retire',i:f.id,...(sien?{}:{h:await APPLIS.preuve('retire '+f.id)})});if(r.ok){oublie(f.id);liste=liste.filter(x=>x.id!==f.id);$('vue').close();envois();galerie();dit(sien?'Ta photo est retirée du mur.':'La photo est retirée du mur.')}else dit('Le mur ne répond pas. Réessaie dans un instant.')};
$('fermer').onclick=()=>$('vue').close();$('vue').addEventListener('close',()=>vue=null);

/* ---------- en route ---------- */
(async()=>{C=code&&APPLIS.soiree===code?await APPLIS.coffre('photos'):null;
  if(!C){if(code&&APPLIS.cle&&!crypto.subtle)$('sansT').textContent='Ce téléphone ne peut pas chiffrer les photos sur cette adresse. Ouvre le lien en https.';return page('sanscle')}
  await ouvreBase();TUYAU.ouvre({moi:moi.id,sujet:SUJ,coffre:C,clients:()=>client?[client]:[],
    sert:async nom=>{const e=nom[0]==='p'&&M.get(nom.slice(2));return e&&e.image?new Uint8Array(await e.image.arrayBuffer()):null}});
  if(APPLIS.entre&&moi.n)entre();else page('accueil')})();
window.__tel={moi,M,get S(){return S},get ok(){return ok},get liste(){return liste},get direct(){return!!(S&&TUYAU.direct(S.id))},demande};
}
