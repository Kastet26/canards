/* Le démarrage guidé de Geogame : la même page s'ouvre sur CHAQUE appareil de la maison, dans n'importe quel ordre.

   1. La première fois, l'appareil demande « Quel écran est-ce ? » et s'en souvient (localStorage geogame_poste) :
        {r:'salon'|'tele'|'sol'|'mur'|'tout'   un écran de la soirée (les rôles de ensemble/ensemble.js)
         r:'tel'                         le téléphone de l'hôte, la télécommande
         r:'page', h:'tableau/'          une tablette qui montre toujours la même page ; seul:1 : on a choisi de ne pas la relier à la maison
         lie:'ABCD'                      la soirée à laquelle cet écran a été relié ('' ou absent : pas encore)
         d:'…'                           un nom de code de l'appareil, pour la liste du téléphone}
   2. Un écran pas encore relié affiche un QR code. Le téléphone le scanne (son appareil photo, ou « Ajouter un écran » ici) et l'écran rejoint
      la maison : la soirée (code, clé, clé de l'hôte) que pilote la télécommande. Aucune question, aucun bouton à choisir.
   3. Ensuite, à chaque démarrage, l'écran va droit à son rôle (ensemble/?r=…), le téléphone à « Ma maison » puis à la télécommande.

   Cette page ne change rien aux écrans de la soirée : elle range seulement, sur chaque appareil, ce que ensemble/ et sa télécommande lisent déjà
   (geogame_soiree sur un écran ; geogame_cles, geogame_hote et geogame_tele sur le téléphone). L'ancienne méthode marche donc toujours.

   LA LIAISON D'UN SCAN. Le QR code porte un numéro de rendez-vous et une clé tirée au hasard, dans l'ancre du lien (jamais envoyée à un serveur) :
        …/demarrer/?relie=<numéro>#<clé>
   L'écran et le téléphone se parlent sur geogame-demarrer-v1/<numéro>/x (l'écran) et …/y (le téléphone), par les relais publics, tout chiffré
   (AES-GCM) avec cette clé : seul celui qui a vu le QR code peut lire la soirée ou en donner une.
        l'écran, toutes les 1,5 s     {t:'ici', r, h (la page d'une tablette), s:{code,k,g}, lie, sert, d}
        le téléphone                  {t:'viens', s:{code,k,g}}     redit jusqu'à la réponse
        l'écran                       {t:'ok', code}
   QUI REJOINT QUI. Le téléphone a déjà une maison : l'écran la rejoint. Il n'en a pas et l'écran est déjà relié : le téléphone rejoint celle de
   l'écran (un second téléphone, un autre navigateur). Aucun des deux : le téléphone demande si c'est bien le premier écran, puis la maison naît
   avec la soirée de cet écran. Un QR code « Télécommande » de l'ancienne méthode, visé ici, donne le même résultat.

   Pour les essais : ?relais=ws://127.0.0.1:8899 ; ?change repose la question ; window.__demarrer. Banc : outils/banc.mjs. */
(()=>{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const lit=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const PARAM=new URLSearchParams(location.search),ESSAI=REGIE.ESSAI,CODE=REGIE.CODE,CLE=REGIE.CLE,RL=ESSAI?'relais='+encodeURIComponent(ESSAI):'',
  T=new TextEncoder(),D=new TextDecoder(),ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789',
  hasard=(n,A)=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>A[x%A.length]).join(''),bonne=s=>!!s&&CODE.test(s.code||'')&&CLE.test(s.k||'')&&CLE.test(s.g||'');
const DESSINS={
  salon:'<rect x="3" y="4" width="86" height="42" rx="4"/><path d="M56 4v42M56 25h33M36 58h20M46 46v12"/>',
  tele:'<rect x="6" y="4" width="80" height="46" rx="4"/><path d="M30 58h32M40 20l14 8-14 8z"/>',
  sol:'<rect x="30" y="3" width="32" height="14" rx="3"/><path d="M38 17 10 58h72L54 17M46 34v12M40 40h12"/>',
  tout:'<rect x="14" y="8" width="64" height="46" rx="6"/><path d="M26 22h40M26 31h40M26 40h22"/>',
  mur:'<rect x="14" y="6" width="64" height="50" rx="6"/><path d="M46 16l4 9 10 1-7.500 6.500 2.300 9.500-8.800-5.200-8.800 5.200 2.300-9.500L32 26l10-1z"/>',
  tab:'<rect x="14" y="8" width="64" height="46" rx="6"/><circle cx="70" cy="31" r="2"/><path d="M26 20h32v22H26z"/>',
  tel:'<rect x="30" y="3" width="32" height="56" rx="7"/><path d="M41 10h10"/><circle cx="46" cy="27" r="7"/><path d="M40 43h4M48 43h4M40 50h4M48 50h4"/>',
  page:'<rect x="20" y="4" width="52" height="54" rx="4"/><rect x="28" y="12" width="36" height="38" rx="2"/><circle cx="46" cy="27" r="6"/><path d="M36 44c2-7 18-7 20 0"/>'};
const dessin=k=>'<svg viewBox="0 0 92 62" aria-hidden="true">'+(DESSINS[k]||DESSINS.tout)+'</svg>';
/* les rôles d'un écran de la soirée, avec leurs noms de ensemble/ */
const ROLES={salon:'Écran du salon',tele:'Télé',sol:'Vidéoprojecteur au sol',mur:'Tablette du mur',tout:'Écran en plus'},ORDRE=['salon','tele','sol','mur','tout'];
const CARTES=[
  ['salon','Écran du salon','Il reste allumé toute la soirée : les photos en grand et les missions secrètes.'],
  ['tele','Télé','Les jeux à téléphones, la bestiole entre deux jeux, la cérémonie des Oscars.'],
  ['sol','Vidéoprojecteur au sol','Les jeux où l’on joue debout sur l’image.'],
  ['tab','Tablette','Au mur ou sur un support : les surprises de la soirée, l’une après l’autre, ou une seule.'],
  ['tel','Mon téléphone','La télécommande : il pilote tous les écrans, et il sert à les relier.']];
const PAGES=[
  ['mur','Les surprises de la soirée','Le devin dans sa boule, la bestiole, le distributeur, le bouton interdit, l’ascenseur… Elles se relaient toute la soirée, et ton téléphone les commande.','mur'],
  ['tout','Les applis de la soirée','Photos, missions, juke-box, Oscars, bestiole : une à la fois, pilotées depuis ton téléphone.','tout'],
  ['tableau/','Le tableau vivant','Un portrait ancien accroché au mur, qui suit les invités du regard et leur joue des tours.','page'],
  ['magicien/','Le magicien de poche','Des tours de cartes sur la tablette : on ne touche qu’à la cloche.','page'],
  /* 'relie' : cette page-là gagne à rejoindre la maison (elle parle aux autres écrans et aux lampes) */
  ['bouton/','Le bouton interdit','Un gros bouton rouge que personne ne doit toucher. Il éteint les lampes et dénonce le coupable sur les autres écrans.','page','relie'],
  ['boissons/','La liste des boissons','Ce qu’il y a à boire, les cocktails possibles et les commandes des invités.','page','relie']];
const aRelier=p=>p.r!=='page'||(PAGES.find(x=>x[0]===p.h)||[])[4]==='relie';
const tactile=matchMedia('(pointer:coarse)').matches,GENRE=tactile&&Math.min(screen.width,screen.height)<600?'tel':tactile?'tab':'pc';

/* ---------- ce que l'appareil sait de lui ---------- */
const poste=()=>lit('geogame_poste');
function garde(p){const a=poste();ecrit('geogame_poste',{...a,...p,d:a.d||REGIE.hasard(8),t:Date.now()})}
const nomDe=p=>p.r==='page'?(PAGES.find(x=>x[0]===p.h)||[])[1]||'Cette page':p.r==='tout'&&GENRE!=='pc'?'Tablette':ROLES[p.r]||'';
/* la soirée d'un écran : la même que celle que lib/applis.js et relais.js rangent sur cet appareil, créée ici si aucune page ne l'a encore fait */
function soireeEcran(){let s=lit('geogame_soiree'),neuf=false;if(!CODE.test(s.code||'')){s={code:hasard(4,'ABCDEFGHJKLMNPQRSTUVWXYZ'),vu:0};neuf=true}
  if(!CLE.test(s.k||'')){s.k=hasard(12,ALPHA);neuf=true}if(!CLE.test(s.g||'')){s.g=hasard(12,ALPHA);neuf=true}if(neuf)ecrit('geogame_soiree',{...s,kt:Date.now()});return s}
/* la maison de cet appareil : sur le téléphone, la soirée que pilote sa télécommande ; sur un écran relié, la sienne */
function maison(){const p=poste();if(p.r&&p.r!=='tel'){const s=lit('geogame_soiree');return p.lie&&bonne(s)?{code:s.code,k:s.k,g:s.g}:null}
  const cles=lit('geogame_cles'),hotes=lit('geogame_hote'),bon=c=>CODE.test(c||'')&&CLE.test(cles[c]||'')&&CLE.test(hotes[c]||''),t=lit('geogame_tele').code,m=lit('geogame_maison').code,c=bon(t)?t:bon(m)?m:'';
  return c?{code:c,k:cles[c],g:hotes[c]}:null}
function poseMaison(s){const p=poste();if(p.r&&p.r!=='tel')return;
  const range=(k,v)=>{const o=lit(k);delete o[s.code];const L=Object.entries(o).slice(-5);L.push([s.code,v]);ecrit(k,Object.fromEntries(L))};range('geogame_cles',s.k);range('geogame_hote',s.g);
  ecrit('geogame_tele',{code:s.code,t:Date.now()});ecrit('geogame_maison',{...lit('geogame_maison'),code:s.code})}
function noteEcran(d,r,code){if(typeof d!=='string'||!d)return;const m=lit('geogame_maison'),E=Object.entries({...(m.ecrans||{}),[d.slice(0,12)]:{r,code,t:Date.now()}}).sort((a,b)=>a[1].t-b[1].t).slice(-16);ecrit('geogame_maison',{...m,ecrans:Object.fromEntries(E)})}

/* ---------- les vues ---------- */
const VUES=['question','tablette','scan','pret','maison','lien'];let vue='',fins=[];
function montre(v){for(const f of fins.splice(0))try{f()}catch(e){}vue=v;for(const k of VUES)$(k).hidden=k!==v;$('cam').hidden=true;scrollTo(0,0)}
const echelle=()=>document.documentElement.style.setProperty('--k',GENRE==='pc'?Math.max(1,Math.min(2.4,innerWidth/1500,innerHeight/860)).toFixed(3):'1');echelle();addEventListener('resize',echelle);
const adresse=p=>'../'+(p.r==='page'?p.h+(RL&&aRelier(p)?'?'+RL:''):'ensemble/?r='+p.r+(RL?'&'+RL:''));
function route(){const p=poste();if(!p.r||(p.r==='page'&&!PAGES.some(x=>x[0]===p.h&&x[3]==='page')))return question();if(p.r==='tel')return maisonVue();if(p.lie||!aRelier(p)||(p.r==='page'&&p.seul))return pretVue();scanVue()}

/* ---------- 1. quel écran est-ce ? ---------- */
function carte([k,nom,mot],conseil,f){const b=el('button',conseil?'conseil':'');b.type='button';b.dataset.r=k;b.innerHTML=dessin(k==='tout'?'tout':k);if(conseil)b.append(el('em','',conseil===true?'Sans doute celui-ci':conseil));b.append(el('b','',nom),el('span','',mot));b.onclick=f;return b}
function question(){montre('question');const C=CARTES.filter(c=>GENRE!=='pc'||c[0]!=='tel'),vise=GENRE==='tel'?'tel':GENRE==='tab'?'tab':'';C.sort((a,b)=>(b[0]===vise)-(a[0]===vise));
  $('qTitre').textContent=GENRE==='pc'?'Quel écran est-ce ?':'Quel appareil est-ce ?';
  $('roles').replaceChildren(...C.map(c=>carte(c,c[0]===vise,()=>choisit(c[0]))))}
function choisit(r){if(r==='tab'){montre('tablette');$('pages').replaceChildren(...PAGES.map(p=>{const b=carte([p[3],p[1],p[2]],p[3]==='mur'?'Pour la tablette du mur':false,()=>{if(p[3]==='page'){garde({r:'page',h:p[0],seul:0});route()}else choisit(p[3])});b.dataset.h=p[0];return b}));return}
  garde({r,h:''});route()}
for(const b of document.querySelectorAll('[data-va=question]'))b.onclick=question;

/* ---------- la liaison d'un scan ---------- */
const b64=u=>btoa(String.fromCharCode(...u)),deb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function coffre(id,cle){const K=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',T.encode('geogame demarrer '+id+' '+cle)),'AES-GCM',false,['encrypt','decrypt']);
  return{async ecrit(m){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},K,T.encode(JSON.stringify(m)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return b64(r)},
    async lit(t){try{const o=deb64(String(t));return o.length>=28?JSON.parse(D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.subarray(0,12)},K,o.subarray(12)))):null}catch(e){return null}}}}
/* moi : 'x' (l'écran) ou 'y' (le téléphone). Tous les relais à la fois : le premier qui passe suffit, les doublons sont écartés. */
function pont(id,moi,sur,surLien){const B='geogame-demarrer-v1/'+id+'/',ecoute=B+(moi==='x'?'y':'x'),C=[],vus=new Set();
  for(const url of REGIE.RELAIS){const c=mqtt.connect(url,{clientId:'gd'+REGIE.hasard(8),clean:true,connectTimeout:7000,reconnectPeriod:2500,keepalive:20});C.push(c);
    c.on('connect',()=>{c.subscribe(ecoute,{qos:0});if(surLien)surLien()});c.on('close',()=>{if(surLien)surLien()});c.on('error',()=>{});
    c.on('message',(t,p)=>{if(t!==ecoute)return;let m;try{m=JSON.parse(p.toString())}catch(e){return}if(!m||typeof m.x!=='string'||m.x.length>2000||vus.has(m.x))return;vus.add(m.x);if(vus.size>300)vus.clear();sur(m)})}
  return{dit(o){const t=JSON.stringify(o);let n=0;for(const c of C)if(c.connected&&!c.disconnecting){c.publish(B+moi,t,{qos:0});n++}return n},get lie(){return C.some(c=>c.connected)},ferme(){for(const c of C)try{c.end(true)}catch(e){}}}}

/* ---------- 3. un écran pas encore relié : il montre son QR code et attend le téléphone ---------- */
let lienQr='';
async function scanVue(){montre('scan');const p=poste(),s=soireeEcran(),id=REGIE.hasard(10),cle=hasard(20,ALPHA),C=await coffre(id,cle);let fait=false,vivant=true;
  lienQr=new URL('./',location.href).href+'?relie='+id+(RL?'&'+RL:'')+'#'+cle;REGIE.qr($('qr'),lienQr);
  $('scanRole').innerHTML=dessin(p.r);$('scanRole').append(nomDe(p));
  const etat=()=>{if(fait)return;const e=$('scanEtat');e.className='etat '+(P.lie?'ok':'non');e.lastChild.textContent=P.lie?'Prêt : il attend ton téléphone.':'Pas de liaison pour l’instant : vérifie la connexion à Internet de cet appareil.'};
  const P=pont(id,'x',async m=>{const o=await C.lit(m.x);if(!vivant||!o||o.t!=='viens'||!bonne(o.s))return;
    if(!fait){fait=true;ecrit('geogame_soiree',{code:o.s.code,k:o.s.k,g:o.s.g,vu:Date.now(),kt:Date.now()});
      /* la télécommande est déjà là : l'écran n'a pas à montrer comment la relier (ensemble.js, ens_tele) */
      try{localStorage.setItem('ens_tele',o.s.code)}catch(e){}garde({lie:o.s.code});setTimeout(()=>{if(vivant)pretVue(true)},1300)}
    const ok={x:await C.ecrit({t:'ok',code:o.s.code})};P.dit(ok);setTimeout(()=>P.dit(ok),500)},()=>etat());
  /* sert : cette soirée a peut-être déjà sa feuille imprimée (des invités vus, une télécommande, ou un écran déjà ouvert par l'ancienne méthode) */
  const sert=!!p.lie||(s.vu||0)>0||!!localStorage.getItem('ens_role')||localStorage.getItem('ens_tele')===s.code;
  const annonce=async()=>{if(!fait&&P.lie)P.dit({x:await C.ecrit({t:'ici',r:p.r,h:p.h||'',s:{code:s.code,k:s.k,g:s.g},lie:p.lie?1:0,sert:sert?1:0,d:poste().d,q:Date.now()})})};
  const t=setInterval(annonce,1500),t2=setInterval(etat,1000);annonce();etat();
  fins.push(()=>{vivant=false;clearInterval(t);clearInterval(t2);setTimeout(()=>P.ferme(),1500);lienQr=''})}
$('sansRelier').onclick=()=>{const p=poste();if(p.r==='page')garde({seul:1});if(ROLES[p.r]||p.r==='page')location.href=adresse(p)};
$('reScan').onclick=scanVue;

/* ---------- 4. c'est prêt : l'écran dit ce qu'il est, cherche les autres, et prend son rôle ---------- */
async function pretVue(neuf){montre('pret');const p=poste(),page=p.r==='page',s=lit('geogame_soiree'),autres=new Map(),DUREE=neuf?7000:6000,t0=performance.now();let vivant=true,R=null;
  $('pretSur').textContent=page?'Cette tablette montre':GENRE==='pc'?'Cet écran':'Cet appareil';$('pretNom').textContent=nomDe(p);$('reScan').hidden=!aRelier(p);
  $('pretQui').textContent=page?(p.lie&&aRelier(p)?'Reliée à ta maison. ':'')+'Elle s’ouvre dans un instant.':neuf?'Relié à ta maison. On cherche les autres écrans…':'On retrouve les autres écrans…';
  const b=$('barre').firstElementChild;b.style.transition='none';b.style.transform='scaleX(0)';b.offsetWidth;b.style.transition='transform '+DUREE+'ms linear';b.style.transform='scaleX(1)';
  const va=()=>{if(!vivant)return;vivant=false;/* un écran relié n'a pas à montrer comment relier la télécommande (ensemble.js, ens_tele) */
    if(p.lie&&bonne(s))try{localStorage.setItem('ens_tele',s.code)}catch(e){}location.replace(adresse(p))},t=setTimeout(va,DUREE);$('go').onclick=va;
  fins.push(()=>{vivant=false;clearTimeout(t);clearInterval(t2);if(R)R.ferme()});
  const dit=()=>{if(page||!vivant)return;const L=[...autres.values()].filter(e=>Date.now()-e.vu<9e3&&ROLES[e.r]).sort((a,b)=>ORDRE.indexOf(a.r)-ORDRE.indexOf(b.r)).map(e=>ROLES[e.r]);
    if(L.length)$('pretQui').textContent='Relié à ta maison, avec : '+L.join(', ')+'.';else if(performance.now()-t0>3200)$('pretQui').textContent=(R&&R.lie?'Relié à ta maison. Aucun autre écran allumé pour l’instant : ils se retrouveront tout seuls.':'Pas de liaison pour l’instant : vérifie la connexion à Internet de cet appareil.')},t2=setInterval(dit,500);
  if(!page&&bonne(s)){R=await REGIE.canal({code:s.code,k:s.k,g:s.g,surEtat:o=>{if(typeof o.r==='string')autres.set(o.id,{r:o.r,vu:Date.now()})}}).catch(()=>null);if(!vivant&&R)R.ferme()}}

/* ---------- 5. le téléphone : ma maison ---------- */
const classe=r=>r==='sol'?'tele':r;
async function maisonVue(){montre('maison');const H=maison(),ecrans=new Map();let vivant=true,R=null,sig='';
  $('vide').hidden=!!H;$('bTele').hidden=!H;$('bAjoute').className=H?'b':'b vif';$('mNote').hidden=!H;$('liste').replaceChildren();
  $('bTele').onclick=()=>{location.href='../ensemble/m.html?p='+H.code+(RL?'&'+RL:'')};
  const etat=(t,ok)=>{$('mEtat').className='etat'+(ok?' ok':'');$('mEtat').lastChild.textContent=t};
  if(!H){etat('Pas encore de maison');return}
  const ligne=(r,nom,mot,ok,avis)=>{const a=el('div','app'+(ok?'':' dort'));a.dataset.r=r;a.innerHTML=dessin(r);const e=el('div','etat'+(ok?' ok':''));e.append(el('i'),el('span','',mot));a.append(el('b','',nom),e);if(avis)a.append(el('p','',avis));return a};
  function peint(){if(!vivant)return;const V=[...ecrans.values()].filter(e=>Date.now()-e.vu<10e3).sort((a,b)=>ORDRE.indexOf(a.r)-ORDRE.indexOf(b.r)||(a.id<b.id?-1:1)),
      connus=Object.values(lit('geogame_maison').ecrans||{}).filter(e=>e&&e.code===H.code&&ROLES[e.r]),reste=V.map(e=>classe(e.r)),dorment=[];
    for(const c of connus){const i=reste.indexOf(classe(c.r));if(i>=0)reste.splice(i,1);else dorment.push(c)}
    const s=JSON.stringify([V.map(e=>[e.id,e.r,e.plein,e.son]),dorment.map(c=>c.r),!!(R&&R.lie)]);if(s===sig)return;sig=s;
    $('liste').replaceChildren(...V.map(e=>{if(!ROLES[e.r])return ligne('tout','Un écran attend son rôle','allumé',true,'Choisis son rôle sur l’écran lui-même, ou dans la télécommande.');
        const avis=[];if(!e.plein)avis.push(e.r==='mur'?'Touche-la une fois : elle prendra tout l’écran.':e.r==='tout'?'Pas en plein écran : bouton « Plein écran », en haut de l’écran.':'Pas en plein écran : touche F11 de son clavier.');
        if(!e.son)avis.push((e.r==='salon'||e.r==='tout'?'Sa sonnette reste muette':'Le son de ses jeux peut rester coupé')+' tant qu’on n’a pas cliqué une fois dessus.');
        return ligne(e.r,ROLES[e.r],'allumé',true,avis.join(' '))}),
      ...dorment.sort((a,b)=>ORDRE.indexOf(a.r)-ORDRE.indexOf(b.r)).map(c=>ligne(c.r,ROLES[c.r],'éteint : ouvre GeoBoum perso dessus',false)));
    if(!V.length&&!dorment.length)$('liste').append(el('p','note','Aucun écran allumé pour l’instant. Ouvre GeoBoum perso sur un écran : il apparaîtra ici.'));
    etat('Soirée '+H.code+(R&&R.lie?V.length?' · '+V.length+(V.length>1?' écrans allumés':' écran allumé'):' · aucun écran allumé':' · on cherche le relais…'),!!(R&&R.lie&&V.length))}
  const t=setInterval(peint,1000);fins.push(()=>{vivant=false;clearInterval(t);if(R)R.ferme()});peint();
  R=await REGIE.canal({code:H.code,k:H.k,g:H.g,surLien:()=>peint(),surEtat(o){if(typeof o.r!=='string'||typeof o.id!=='string')return;const a=ecrans.get(o.id);if(a&&!(o.q>a.q))return;if(!a&&ecrans.size>=16)return;ecrans.set(o.id,{id:o.id,r:o.r,q:o.q,plein:o.plein?1:0,son:o.son?1:0,vu:Date.now()});peint()}}).catch(()=>null);
  if(!vivant&&R)R.ferme();if(!R)etat('La liaison ne s’ouvre pas sur ce téléphone')}

/* ---------- le viseur : l'appareil photo, dans la page (jsqr.js) ---------- */
let jsqrP=null;const charge=()=>jsqrP||(jsqrP=new Promise((ok,non)=>{if(window.jsQR)return ok();const s=document.createElement('script');s.src='jsqr.js';s.onload=()=>ok();s.onerror=()=>{jsqrP=null;non()};document.head.append(s)}));
async function vise(){const v=$('cam').querySelector('video'),mot=t=>{$('camMot').textContent=t};let flux=null,vivant=true,tMot=0;
  $('cam').hidden=false;mot('On ouvre l’appareil photo…');
  const ferme=()=>{if(!vivant)return;vivant=false;$('cam').hidden=true;if(flux)for(const p of flux.getTracks())p.stop();v.srcObject=null};$('camFerme').onclick=ferme;fins.push(ferme);
  try{await charge();flux=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})}
  catch(e){if(vivant)mot(window.jsQR?'L’appareil photo ne s’ouvre pas. Autorise-le pour cette page, ou vise le code avec l’appareil photo du téléphone.':'Le viseur ne se charge pas. Vise le code avec l’appareil photo du téléphone.');return}
  if(!vivant){for(const p of flux.getTracks())p.stop();return}
  v.srcObject=flux;await v.play().catch(()=>{});mot('Vise le QR code affiché sur l’écran.');
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  (function lis(){if(!vivant)return;if(v.videoWidth){const k=Math.min(1,720/Math.max(v.videoWidth,v.videoHeight));c.width=Math.round(v.videoWidth*k);c.height=Math.round(v.videoHeight*k);x.drawImage(v,0,0,c.width,c.height);
      let r=null;try{r=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height,{inversionAttempts:'dontInvert'})}catch(e){}
      if(r&&r.data){const q=lecture(r.data);if(q.f){ferme();return q.f()}if(Date.now()>tMot){tMot=Date.now()+2500;mot(q.mot);setTimeout(()=>{if(vivant&&Date.now()>=tMot)mot('Vise le QR code affiché sur l’écran.')},2600)}}}
    setTimeout(lis,140)})()}
/* ce que dit un QR code : {f : quoi faire} ou {mot : pourquoi on n'en fait rien} */
function lecture(t){let u;try{u=new URL(t)}catch(e){return{mot:'Ce n’est pas un QR code de GeoBoum perso.'}}const ici=new URL('./',location.href),h=u.hash.slice(1);
  if(u.origin!==ici.origin||!u.pathname.startsWith(new URL('../',ici).pathname))return{mot:'Ce n’est pas un QR code de GeoBoum perso.'};
  if(u.pathname===ici.pathname&&/^[a-z0-9]{10}$/.test(u.searchParams.get('relie')||'')&&/^[A-Za-z0-9]{20}$/.test(h))return{f:()=>relie(u.searchParams.get('relie'),h)};
  /* le QR code « Télécommande » de l'ancienne méthode : …/ensemble/m.html?p=CODE#-relais-clé-clé de l'hôte */
  const a=h.split('-'),s={code:(u.searchParams.get('p')||'').toUpperCase(),k:a[2]||'',g:a[3]||''};
  if(/\/ensemble\/m\.html$/.test(u.pathname)&&bonne(s))return{f:()=>relieAncien(s)};
  return{mot:/\/m\.html$/.test(u.pathname)?'C’est le QR code des invités. Vise plutôt celui qu’un écran affiche au démarrage.':'Ce QR code ne sert pas à relier un écran.'}}
$('bAjoute').onclick=vise;

/* ---------- le téléphone relie un écran ---------- */
function panneau(genre,titre,mot,boutons){if(vue!=='lien')montre('lien');$('lTourne').hidden=genre!=='attend';$('lOk').hidden=genre!=='ok';$('lNon').hidden=genre!=='non';$('lTitre').textContent=titre;$('lMot').textContent=mot||'';
  $('lBoutons').replaceChildren(...(boutons||[]).map(([nom,f,c])=>{const b=el('button','b'+(c?' '+c:''),nom);b.type='button';b.onclick=f;return b}))}
const suite=()=>poste().r==='tel'?[['Ajouter un autre écran',()=>{route();vise()}],['Voir ma maison',route,'vif']]:[['Continuer',route,'vif']];
const rate=(titre,mot)=>panneau('non',titre,mot,[['Réessayer',()=>{route();if(poste().r==='tel')vise()},'vif'],['Annuler',route]]);
const attend=(f,ms)=>new Promise(ok=>{const t0=Date.now(),t=setInterval(()=>{const v=f();if(v||Date.now()-t0>ms){clearInterval(t);ok(v)}},150)});
async function relie(id,cle){if(!poste().r)garde({r:'tel',h:''});panneau('attend','On relie cet écran…','');let X=null,ok=null,vivant=true;const C=await coffre(id,cle),
    P=pont(id,'y',async m=>{const o=await C.lit(m.x);if(!o)return;if(o.t==='ici'&&bonne(o.s)&&(ROLES[o.r]||(o.r==='page'&&PAGES.some(x=>x[0]===o.h))))X=o;else if(o.t==='ok')ok=o});
  fins.push(()=>{vivant=false;setTimeout(()=>P.ferme(),800)});
  if(!await attend(()=>X||!vivant,12e3)||!vivant){if(vivant)rate('L’écran ne répond pas','Vérifie qu’il affiche encore son QR code et que ton téléphone a du réseau, puis réessaie.');return}
  const nom=ROLES[X.r]||nomDe(X),moi=poste();let H=maison(),s=H||X.s,neuve=false;
  /* un écran ne relie un autre écran que s'il est lui-même relié : la maison se crée avec le téléphone */
  if(!H&&moi.r!=='tel'){panneau('non','Prends plutôt ton téléphone','Cet appareil n’est pas encore relié à ta maison. Vise ce QR code avec le téléphone qui sert de télécommande.',[['Compris',route,'vif']]);return}
  if(!H&&!X.lie){/* ni l'un ni l'autre n'a de maison : on s'assure que c'est bien le premier écran, pour ne pas en créer une seconde sans le dire */
    const oui=await new Promise(f=>panneau('','C’est ton premier écran ?','Ce téléphone n’a encore relié aucun écran. La maison commence avec « '+nom+' ».',[['Oui, c’est le premier',()=>f(true),'vif'],['Non, j’en ai déjà relié',()=>f(false)]]));
    if(!vivant)return;if(!oui){panneau('non','Alors vise d’abord un écran déjà relié','Sur n’importe quel écran déjà relié, ouvre GeoBoum perso puis « Relier un téléphone », et vise son QR code : ce téléphone retrouvera ta maison. Ensuite, reviens à « '+nom+' ».',[['Viser un écran déjà relié',()=>{route();vise()},'vif'],['Annuler',route]]);return}
    neuve=true;panneau('attend','On relie cet écran…','')}
  if(!H)poseMaison(s);
  const viens=async()=>{if(vivant&&!ok)P.dit({x:await C.ecrit({t:'viens',s:{code:s.code,k:s.k,g:s.g},q:Date.now()})})},t=setInterval(viens,900);viens();
  const fait=await attend(()=>ok||!vivant,9e3);clearInterval(t);if(!vivant)return;
  if(!fait||fait.code!==s.code)return rate('L’écran n’a pas répondu','Il a peut-être changé de page. Vérifie qu’il affiche encore son QR code, puis réessaie.');
  noteEcran(X.d,X.r,s.code);
  panneau('ok','« '+nom+' » est relié',H&&X.sert&&X.s.code!==s.code?'Cet écran avait sa propre soirée ('+X.s.code+') : il a rejoint la tienne ('+s.code+'). Si tu avais imprimé le QR code des invités depuis cet écran, réimprime-le.':
    !H&&!neuve?'Ce téléphone a rejoint la maison de cet écran (soirée '+s.code+').':'Il démarre tout seul. La prochaine fois, il n’y aura plus rien à scanner.',suite())}
/* un écran resté sur l'ancienne page (ensemble/), dont on vise le QR code « Télécommande » : on lui donne la soirée de la maison, comme le fait la télécommande */
async function relieAncien(s){if(!poste().r)garde({r:'tel',h:''});panneau('attend','On relie cet écran…','');const H=maison();let vivant=true;fins.push(()=>{vivant=false});
  if(!H){poseMaison(s);return panneau('ok','Ce téléphone est relié','Il a rejoint la soirée '+s.code+' de cet écran.',suite())}
  if(H.code===s.code)return panneau('ok','Cet écran est déjà relié','Il fait déjà partie de ta maison (soirée '+H.code+').',suite());
  const vus=new Map(),faits=new Set(),R2=await REGIE.canal({code:s.code,k:s.k,g:s.g,surEtat:e=>{if(typeof e.id==='string'&&typeof e.jt==='string')vus.set(e.id,e)}}).catch(()=>null);
  if(!R2)return rate('La liaison ne s’ouvre pas','Vérifie le réseau de ton téléphone, puis réessaie.');let fin=0;
  const t=setInterval(()=>{for(const e of vus.values())if(!faits.has(e.id)){faits.add(e.id);R2.ordre({c:'soiree',code:H.code,k:H.k,g:H.g,a:e.id,j:e.jt});fin=Date.now()}},300);
  const fait=await attend(()=>!vivant||(fin&&Date.now()-fin>2500),12e3);clearInterval(t);R2.ferme();if(!vivant)return;
  if(!fait)return rate('Cet écran ne répond pas','Vérifie qu’il montre bien « Les écrans de la soirée », puis réessaie.');
  panneau('ok','L’écran est relié','Il a rejoint ta maison (soirée '+H.code+'). Si tu avais imprimé le QR code des invités depuis cet écran, réimprime-le.',suite())}

/* ---------- le démarrage ---------- */
window.__demarrer={get vue(){return $('cam').hidden?vue:'cam'},get lien(){return lienQr},poste,maison,lecture,GENRE};
const idScan=PARAM.get('relie')||'',cleScan=location.hash.slice(1);
if(!crypto.subtle||!window.mqtt){question();$('qMot').textContent='Ce navigateur est trop ancien pour relier les écrans. Ouvre GeoBoum perso avec Chrome.'}
else if(/^[a-z0-9]{10}$/.test(idScan)&&/^[A-Za-z0-9]{20}$/.test(cleScan)){history.replaceState(null,'',location.pathname+(RL?'?'+RL:''));relie(idScan,cleScan)}
else if(PARAM.has('change'))question();else route();
})();
