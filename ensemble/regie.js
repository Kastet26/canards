/* La régie de la soirée : ce que partagent la page des écrans (ensemble/index.html) et la télécommande de l'hôte (ensemble/m.html).

   LA LIAISON. Les écrans et la télécommande se parlent par les relais MQTT publics, sur jeuxausol-regie-v1/<soirée>. Tout y est chiffré (AES-GCM)
   avec la clé de la soirée ET la clé de l'hôte, que les QR codes des invités ne portent pas : un invité ne peut ni lire ni donner un ordre.
     …/e/<écran>   ce que montre chaque écran, toutes les 3 secondes (son rôle, l'appli ou le jeu devant, les invités qui ont soif…)
     …/c           les ordres, chacun adressé à un écran
   Un ordre porte le jeton que l'écran visé vient d'annoncer dans son état (il en change toutes les 45 secondes) : un message enregistré sur le
   relais puis rejoué plus tard n'est pas obéi. Aucune horloge n'a besoin d'être à l'heure.

     const R=await REGIE.canal({code,k,g,sujets:[autres sujets à écouter],surEtat(o),surOrdre(o),surAutre(sujet,message,relais),surLien()})
     R.etat(o)   publie l'état de cet écran          R.ordre({a:écran,j:jeton,c:'…',…})   donne un ordre (redit une fois, les doublons sont ignorés)
     R.dit(sujet,objet)   un message en clair sur un autre sujet            R.lie, R.relais (le premier relais qui répond)

   LE CATALOGUE. REGIE.catalogue() lit l'accueil (menu.html) et rend les jeux [{h,t,p,i,tel,spo,mur,sol}] : la télécommande les propose, l'écran
   refuse d'ouvrir une adresse qui n'y est pas. mur : le jeu se suit sur une télé (liste AU_MUR de l'accueil). sol : on y joue debout sur l'image
   (tous, sauf les jeux à téléphones qu'on suit sur un écran ; exceptions dans AU_SOL_AUSSI). deco : pas un jeu mais un décor à projeter (carte
   marquée data-projete : la table du repas, la hotte), proposé sur tous les écrans, jamais par le pilote automatique. */
(()=>{
const RACINE=new URL('../',document.currentScript.src),ESSAI=new URLSearchParams(location.search).get('relais'),
  RELAIS=ESSAI?[ESSAI]:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'],
  T=new TextEncoder(),D=new TextDecoder(),CODE=/^[A-Z]{4}$/,CLE=/^[A-Za-z0-9]{12}$/;
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)},deb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const hasard=(n=10)=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('');

async function coffre(code,k,g){if(!CODE.test(code||'')||!CLE.test(k||'')||!CLE.test(g||'')||!crypto.subtle)return null;
  const base=await crypto.subtle.importKey('raw',T.encode(k+'.'+g),'PBKDF2',false,['deriveKey']),
    K=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:T.encode('geogame regie '+code),iterations:60000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  return{async ecrit(m){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},K,T.encode(JSON.stringify(m)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return b64(r)},
    async lit(t){try{const o=deb64(String(t));return o.length>=28?JSON.parse(D.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.subarray(0,12)},K,o.subarray(12)))):null}catch(e){return null}}}}

async function canal({code,k,g,sujets=[],surEtat,surOrdre,surAutre,surLien}){
  const K=await coffre(code,k,g);if(!K||!window.mqtt)return null;
  const B='jeuxausol-regie-v1/'+code,S=[B+'/e/+',B+'/c',...sujets],C=[],vus=new Map();let ok=-1;
  RELAIS.forEach((url,i)=>{const c=mqtt.connect(url,{clientId:'gr'+hasard(8),clean:true,connectTimeout:7000,reconnectPeriod:2500,keepalive:20});C.push(c);
    c.on('connect',()=>{c.subscribe(S,{qos:0});if(ok<0||i<ok)ok=i;if(surLien)surLien()});c.on('close',()=>{if(surLien)surLien()});c.on('error',()=>{});
    c.on('message',async(t,p)=>{let m;try{m=JSON.parse(p.toString())}catch(e){return}if(!m||typeof m!=='object')return;
      if(!t.startsWith(B+'/')){if(surAutre)surAutre(t,m,url);return}
      if(typeof m.x!=='string'||m.x.length>60000)return;const o=await K.lit(m.x);if(!o||typeof o!=='object')return;
      if(t===B+'/c'){if(typeof o.n!=='string'||vus.has(o.n))return;vus.set(o.n,Date.now());if(vus.size>400)for(const[n,d]of vus)if(Date.now()-d>300e3)vus.delete(n);if(surOrdre)surOrdre(o)}
      else if(typeof o.id==='string'&&t===B+'/e/'+o.id&&surEtat)surEtat(o)})});
  const dit=(s,o)=>{const t=typeof o==='string'?o:JSON.stringify(o);let n=0;for(const c of C)if(c.connected&&!c.disconnecting){c.publish(s,t,{qos:0});n++}return n};
  return{dit,get lie(){return C.some(c=>c.connected)},get relais(){return ok},ferme(){for(const c of C)try{c.end(true)}catch(e){}},
    async etat(o){return dit(B+'/e/'+o.id,{x:await K.ecrit(o)})},
    /* l'ordre part dès qu'un relais est là (6 secondes d'essais), puis une seconde fois : le numéro n écarte les doublons */
    async ordre(o){const x=JSON.stringify({x:await K.ecrit({...o,n:hasard(12)})});let e=0,fait=0;const va=()=>{if(dit(B+'/c',x))fait++;if(fait<2&&++e<14)setTimeout(va,fait?700:450)};va()}}}

let cat=null;
function catalogue(){return cat||(cat=fetch(RACINE+'menu.html',{cache:'no-cache'}).then(r=>r.ok?r.text():Promise.reject()).then(t=>{
  const doc=new DOMParser().parseFromString(t,'text/html'),lis=n=>new Set([...((new RegExp(n+'=\\[([^\\]]*)\\]').exec(t)||[])[1]||'').matchAll(/'([^']*)'/g)].map(m=>m[1])),M=lis('AU_MUR'),S=lis('AU_SOL_AUSSI'),L=[];let genre='rien',applis=false;
  for(const el of doc.querySelector('main')?.children||[]){
    if(el.matches('h2.section')){const s=el.textContent.toLowerCase();applis=/toute la soirée/.test(s);genre=/décor/.test(s)?'decor':/téléphone/.test(s)&&!/sans téléphone/.test(s)?'tel':'rien';continue}
    if(!el.matches('.grille'))continue;
    if(applis){for(const a of el.querySelectorAll('a.jeu[data-projete]')){const h=a.getAttribute('href')||'';if(/^[a-z0-9-]+\/(\?ambiance=[a-z0-9-]+)?$/.test(h))L.push({h,t:(a.querySelector('h2')?.textContent||h).trim(),p:(a.querySelector('p')?.textContent||'').trim(),i:a.querySelector('img')?.getAttribute('src')||'',tel:false,spo:false,mur:true,sol:true,deco:1})}continue}
    for(const a of el.querySelectorAll('a.jeu')){const h=a.getAttribute('href')||'',infos=a.querySelector('.infos')?.textContent||'';if(!h||!/^(\.\/|[a-z0-9-]+\/)(\?jeu=[a-z0-9-]+)?$/.test(h))continue;
      L.push({h,t:(a.querySelector('h2')?.textContent||h).trim(),p:(a.querySelector('p')?.textContent||'').trim(),i:a.querySelector('img')?.getAttribute('src')||'',tel:genre==='tel',spo:/spotify/i.test(infos)&&!/spotify possible/i.test(infos),mur:M.size?M.has(h):genre==='tel',sol:genre!=='tel'||S.has(h)})}}
  return L}).catch(()=>{cat=null;return[]}))}

/* le dessin d'un QR code, net à toute taille (lib/qrcode.js) */
function qr(el,texte){try{const q=qrcode(0,'M');q.addData(texte);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+='M'+x+' '+y+'h1v1h-1z';
  el.innerHTML='<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges" aria-hidden="true"><rect x="-2" y="-2" width="'+(n+4)+'" height="'+(n+4)+'" fill="#fff"/><path d="'+d+'" fill="#111"/></svg>';return true}catch(e){el.textContent='';return false}}

window.REGIE={RACINE,RELAIS,ESSAI,CODE,CLE,hasard,canal,catalogue,qr,
  /* le lien de la télécommande : le seul qui porte la clé de l'hôte, dans l'ancre (jamais envoyée à un serveur) */
  lienTele:(code,k,g,i)=>new URL('ensemble/m.html',RACINE).href+'?p='+code+(ESSAI?'&relais='+encodeURIComponent(ESSAI):'')+'#-'+Math.max(0,i|0)+'-'+k+'-'+g};
})();
