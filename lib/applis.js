/* Les applis « toute la soirée » (juke-box, photos, missions, bar, Oscars, bestiole) : ce qu'elles ont en commun.

   Dans chacune, une ligne AVANT relais.js, sur la page de l'écran (index.html) comme sur celle du téléphone (m.html) :
     <script src="../lib/applis.js"></script>

   SUR L'ÉCRAN. lib/salon.js annonce l'appli ouverte et son code de salle sur jeuxausol-soiree-v1/<soirée>/a/<dossier>, toutes les 3 secondes.
     APPLIS.ancre(code, relais)  la fin du lien du QR code : base+'m.html'+paramsManette(r)+APPLIS.ancre(code, relaisOk)
     APPLIS.lien()               'p=<soirée>&k=<clé>&g=<clé de l'hôte>', à mettre dans l'ancre du lien vers un AUTRE ÉCRAN (#…&p=…&k=…) : il rejoint la même soirée
     APPLIS.lienSoiree(relais)   le lien du QR code de la soirée (salon/m.html, avec la clé) : l'invité y choisit son appli
     APPLIS.copie=true           sur un écran qui ne fait que recopier : sa fermeture ne retire pas l'onglet des téléphones

   SUR LE TÉLÉPHONE. Une barre d'onglets, en bas, passe d'une appli à l'autre. Sa hauteur est dans la variable CSS --applis-bas (0px sans barre) :
   l'ajouter à la marge du bas de la page et aux messages posés en bas. Elle paraît aussi dans salon/m.html, jamais dans un jeu.
     APPLIS.entre       vrai si l'invité s'est déjà présenté ce soir : on peut sauter l'écran du prénom
     APPLIS.entree()    à appeler quand l'invité entre

   LE SECRET. Les relais MQTT sont publics : quiconque s'y branche lit tout ce qui passe. La clé de la soirée ne voyage que dans les QR codes,
   dans l'ancre du lien (#CODE-relais-CLÉ), qui n'est envoyée à aucun serveur. APPLIS.coffre('nom de l'appli') chiffre avec elle (AES-GCM) :
     const C=await APPLIS.coffre('missions');   null si cet appareil n'a pas la clé : faire scanner le QR code de l'appli
     await C.ferme(octets) → octets             await C.ouvre(octets) → octets, ou null si ce n'est pas un message de la soirée
     await C.ecrit(objet)  → texte              await C.lit(texte)    → objet, ou null
   Avec brancheRelais, qui n'échange que du JSON : publier {x:await C.ecrit(m)}, relire avec await C.lit(m.x).

   L'HÔTE. Une seconde clé (g) ne quitte pas les écrans de l'hôte et sa télécommande (ensemble/m.html) : les QR codes des invités ne la portent pas.
     APPLIS.regie                 cette clé ('' sur le téléphone d'un invité) ; APPLIS.hote : vrai sur le téléphone de l'hôte
     await APPLIS.preuve('retire '+id)   un mot que seul l'hôte sait fabriquer : l'écran refait le calcul avant d'obéir à une demande d'hôte */
(()=>{
const RACINE=new URL('../',document.currentScript.src),PARAM=new URLSearchParams(location.search),ESSAI=PARAM.get('relais'),TEL=/\/m\.html$/.test(location.pathname),
  ICI=location.pathname.slice(RACINE.pathname.length).replace(/[^/]*$/,'')||'./',H14=14*3600e3,CODE=/^[A-Z]{4}$/,CLE=/^[A-Za-z0-9]{12}$/;
/* le nom de l'onglet et son dessin (24 × 24) */
const LISTE={
  'jukebox/':['Musique','M9 3.500 20 1.500v14.200a3.600 3.600 0 1 1-2.400-3.400V6.200L11.400 7.300v11.100A3.600 3.600 0 1 1 9 15z'],
  'photos/':['Photos','M8.200 4h7.600l1.500 2.500H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.500a2 2 0 0 1 2-2h2.700zM12 8.300a4.700 4.700 0 1 0 0 9.400 4.700 4.700 0 0 0 0-9.400zm0 2.200a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z'],
  'missions/':['Missions','M12 2.500c3.200 0 5.300 2 5.900 5.700l3.600 1.100v2H2.500v-2l3.600-1.100C6.700 4.500 8.800 2.500 12 2.500zM3.200 13.500h7.600l1.200.8 1.200-.8h7.600c0 4-1.700 6.700-4.400 6.700-2.200 0-3.700-1.600-4.400-4-.7 2.400-2.200 4-4.400 4-2.700 0-4.400-2.700-4.400-6.700z'],
  'bar/':['Bar','M3 3h18l-7.800 9.300V19H17v2.200H7V19h3.800v-6.700zm4.700 2.200 1.700 2h5.200l1.700-2z'],
  'oscars/':['Oscars','M6 3h12v2h3.500v2.500c0 2.800-1.700 4.700-4.300 5-.9 1.600-2.300 2.700-4 3.100V18H16v3H8v-3h2.800v-2.400c-1.700-.4-3.100-1.500-4-3.100-2.600-.3-4.300-2.200-4.300-5V5H6zm0 4H4.500v.5c0 1.300.6 2.300 1.700 2.700A12 12 0 0 1 6 8zm12 0v1a12 12 0 0 1-.2 2.200c1.100-.4 1.700-1.400 1.700-2.700V7z'],
  'bestiole/':['Bestiole','M7 2.500a2.300 2.300 0 0 1 2.300 2.300A2.300 2.300 0 1 1 7 2.500zm10 0a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zM2.800 8.500a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400zm18.400 0a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400zM12 9.500c3.400 0 6.800 4.300 6.800 7.900 0 2.300-1.700 3.900-3.900 3.900-1.200 0-1.900-.6-2.900-.6s-1.700.6-2.900.6c-2.200 0-3.900-1.600-3.900-3.900 0-3.600 3.400-7.900 6.800-7.900z']};
const lit=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const est=j=>Object.hasOwn(LISTE,j),hasard=(n,A)=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>A[x%A.length]).join('');

/* ---------- la soirée et sa clé ---------- */
let cle='',soiree='',regie='';const anc=location.hash.slice(1).split('-'),ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
if(TEL){soiree=(PARAM.get('p')||'').toUpperCase();const k=anc[2]||'',g=anc[3]||'',C=lit('geogame_cles'),H=lit('geogame_hote');
  if(CODE.test(soiree)&&CLE.test(k)){delete C[soiree];const L=Object.entries(C).slice(-5);L.push([soiree,k]);ecrit('geogame_cles',Object.fromEntries(L));cle=k}else cle=CODE.test(soiree)&&C[soiree]||'';
  /* la clé de l'hôte : seul le QR code « Télécommande » d'un écran la porte */
  if(CODE.test(soiree)&&CLE.test(k)&&CLE.test(g)){delete H[soiree];const L=Object.entries(H).slice(-5);L.push([soiree,g]);ecrit('geogame_hote',Object.fromEntries(L));regie=g}else regie=CODE.test(soiree)&&cle&&CLE.test(H[soiree]||'')?H[soiree]:''}
else{const h=new URLSearchParams(location.hash.slice(1)),p=(h.get('p')||'').toUpperCase(),k=h.get('k')||'',g=h.get('g')||'';let s=lit('geogame_soiree');
  /* un lien venu d'un autre écran : cet appareil rejoint sa soirée */
  if(CODE.test(p)&&CLE.test(k)&&(s.code!==p||s.k!==k||(CLE.test(g)&&s.g!==g)))s={code:p,vu:Date.now(),k,...(CLE.test(g)?{g}:{})};
  if(!CODE.test(s.code||''))s={code:hasard(4,'ABCDEFGHJKLMNPQRSTUVWXYZ'),vu:0};
  if(!CLE.test(s.k||''))s.k=hasard(12,ALPHA);
  if(!CLE.test(s.g||''))s.g=hasard(12,ALPHA);
  soiree=s.code;cle=s.k;regie=s.g;
  /* kt : tant qu'une appli de soirée sert, le QR code de la soirée (lib/salon.js) porte aussi la clé */
  const garde=()=>{const a=lit('geogame_soiree');if(a.code&&a.code!==s.code&&garde.fait)return;garde.fait=1;ecrit('geogame_soiree',{...s,...(a.code===s.code?a:{}),k:s.k,g:s.g,kt:Date.now()})};garde();setInterval(garde,600e3)}
const T=new TextEncoder(),D=new TextDecoder(),b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},deb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const coffres={};function coffre(nom){return coffres[nom]||(coffres[nom]=ouvreCoffre(nom).catch(()=>null))}
async function ouvreCoffre(nom){if(!cle||!crypto.subtle)return null;
  const base=await crypto.subtle.importKey('raw',T.encode(cle),'PBKDF2',false,['deriveKey']),
    K=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:T.encode('geogame '+soiree+' '+nom),iterations:60000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const ferme=async o=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},K,o)),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return r},
    ouvre=async o=>{try{return o.length>=28?new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.subarray(0,12)},K,o.subarray(12))):null}catch(e){return null}};
  return{ferme,ouvre,ecrit:async m=>b64(await ferme(T.encode(JSON.stringify(m)))),lit:async t=>{try{const o=await ouvre(deb64(String(t)));return o&&JSON.parse(D.decode(o))}catch(e){return null}}}}

const A=window.APPLIS={LISTE,ICI,est,b64,deb64,copie:false,coffre,get cle(){return cle},get soiree(){return soiree},get regie(){return regie},get hote(){return TEL&&!!regie},
  lien:()=>'p='+soiree+'&k='+cle+'&g='+regie,ancre:(c,i)=>'#'+(c||'')+'-'+Math.max(0,i|0)+(cle?'-'+cle:''),
  lienSoiree:i=>new URL('salon/m.html',RACINE).href+'?p='+soiree+(ESSAI?'&relais='+encodeURIComponent(ESSAI):'')+(window.ECRAN&&ECRAN.mur?'&ecran=mur':'')+'#-'+Math.max(0,i|0)+(cle?'-'+cle:''),
  async preuve(t){if(!regie||!crypto.subtle)return'';try{return[...new Uint8Array(await crypto.subtle.digest('SHA-256',T.encode(regie+' '+soiree+' '+t)))].slice(0,10).map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return''}},
  nom:j=>est(j)?LISTE[j][0]:'',entre:false,entree(){},entend(){return false},retour(){return false},vivante:()=>true,ouvertes:()=>[],surListe(){}};
if(!TEL){
  /* Spotify se relie hors du cadre : toute la fenêtre part chez Spotify, puis revient sur la page de l'appli, seule. Si elle était montrée par
     « Les écrans de la soirée » (ensemble/), on y retourne. */
  if(window===top&&est(ICI))try{const r=JSON.parse(sessionStorage.getItem('ens_retour')||'null');sessionStorage.removeItem('ens_retour');
    if(r&&Date.now()-r.t<15*60e3&&/\/statues\//.test(document.referrer)&&new URL(r.u).origin===location.origin)location.replace(r.u)}catch(e){}
  return}

/* ---------- le téléphone : l'invité s'est-il déjà présenté ce soir ? ---------- */
const bon=CODE.test(soiree),e0=lit('geogame_entre');let nomLu='';try{nomLu=localStorage.getItem('cn_nom')||''}catch(e){}
A.entre=bon&&est(ICI)&&Date.now()-(e0.t||0)<H14&&!!nomLu;
A.entree=()=>ecrit('geogame_entre',{t:Date.now()});

/* ---------- les applis ouvertes ce soir ---------- */
/* celles que l'écran annonce, et celles que ce téléphone a déjà ouvertes, même dans une autre soirée (la tablette et le PC peuvent avoir chacun la leur) */
const salle=(anc[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),ne=Date.now(),V=new Map(),RL=ESSAI?[ESSAI]:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const VISITES='geogame_applis',visites=()=>Object.values(lit(VISITES)).filter(v=>v&&est(v.j)&&CODE.test(v.c||'')&&CODE.test(v.p||'')&&Date.now()-v.t<H14);
if(est(ICI)&&bon&&CODE.test(salle)){ecrit(VISITES,{...Object.fromEntries(visites().map(v=>[v.j,v])),[ICI]:{j:ICI,c:salle,p:soiree,i:+anc[1]||0,t:Date.now()}});ecrit('geogame_derniere',{j:ICI,p:soiree,t:Date.now()})}
const fraiche=j=>V.has(j)&&Date.now()-V.get(j).t<75e3;
/* l'écran de cette appli est-il encore là ? (sinon le téléphone se remet à suivre l'écran de la soirée) */
A.vivante=()=>est(ICI)&&(Date.now()-ne<30e3||(fraiche(ICI)&&V.get(ICI).c===salle));
/* au salon, après un jeu : on revient à l'appli où l'on était, plutôt qu'à celle que montre l'écran */
A.retour=j=>{const d=lit('geogame_derniere'),la=d.p===soiree&&Date.now()-d.t<H14?d.j:'';return ICI==='salon/'&&Date.now()-ne>4000&&(la===j||!fraiche(la))};
A.entend=(m,url)=>{if(!m||!est(m.j))return false;
  if(m.fin){V.delete(m.j);const o=lit(VISITES);if(o[m.j]&&o[m.j].p===soiree&&m.j!==ICI){delete o[m.j];ecrit(VISITES,o)}peint();return false}
  if(!CODE.test(m.c||''))return false;V.set(m.j,{j:m.j,c:m.c,p:soiree,i:Math.max(0,RL.indexOf(url)),t:Date.now()});peint();return true};
let barre=null,vu='';
function peint(){if(!document.body||!(est(ICI)||ICI==='salon/'))return;const L=[];
  for(const j in LISTE){const b=visites().find(v=>v.j===j),x=fraiche(j)?V.get(j):b;if(j===ICI)L.push({j});else if(x)L.push(x)}
  const montre=L.length>(est(ICI)?1:0),k=montre?L.map(x=>x.j+(x.c||'')+(x.p||'')+(x.i||0)).join():'';if(k===vu)return;vu=k;
  if(!montre){barre?.remove();barre=null;document.documentElement.style.setProperty('--applis-bas','0px');return}
  if(!barre){barre=document.createElement('nav');barre.id='applis';barre.setAttribute('aria-label','Les applis de la soirée');document.body.append(barre);
    const s=document.createElement('style');s.textContent=`#applis{position:fixed;left:0;right:0;bottom:0;z-index:60;display:flex;justify-content:center;gap:2px;padding:6px 4px calc(6px + env(safe-area-inset-bottom));background:#17120f;color:#f6eee2;box-shadow:0 -6px 22px rgba(0,0,0,.35);font:700 12px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;user-select:none;-webkit-user-select:none}
#applis a{flex:1 1 0;max-width:112px;min-width:0;min-height:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border-radius:14px;color:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#applis a span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#applis a[aria-current]{background:#ffd23a;color:#1d1418}#applis a:focus-visible{outline:3px solid #ffd23a;outline-offset:1px}
#applis svg{width:24px;height:24px;fill:currentColor;display:block;flex:none}`;document.head.append(s)}
  barre.replaceChildren(...L.map(x=>{const a=document.createElement('a'),t=document.createElement('span');a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+LISTE[x.j][1]+'"/></svg>';t.textContent=LISTE[x.j][0];a.append(t);
    if(x.j===ICI)a.setAttribute('aria-current','page');else{const u=new URL(x.j+'m.html',RACINE);u.search='?p='+x.p+(ESSAI?'&relais='+encodeURIComponent(ESSAI):'')+(PARAM.get('ecran')==='mur'?'&ecran=mur':'');u.hash=x.c+'-'+x.i;a.href=u.href;a.onclick=e=>{e.preventDefault();location.replace(u.href)}}return a}));
  document.documentElement.style.setProperty('--applis-bas',barre.offsetHeight+'px')}
document.documentElement.style.setProperty('--applis-bas','0px');
if(document.body)peint();addEventListener('DOMContentLoaded',peint);setInterval(peint,5000);
})();
