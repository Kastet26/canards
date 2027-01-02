/* Le juke-box au mur : ce fichier relie les morceaux. Affichage dans mur.js, chansons et lecture dans moteur.js, son de cet écran dans son.js.

   Plusieurs écrans, un seul aux commandes.
   - Le « chef » est l'écran relié à Spotify : il tient la liste, répond aux téléphones et commande la musique.
   - Les autres « recopient » : ils reçoivent les mêmes messages que les téléphones et dessinent le même mur, avec le même QR code.
   Un écran qui s'ouvre avec la même clé Spotify entend le chef déjà en place (sujet de la maison, lib/prise.js) et se met à recopier tout seul.
   « Commander la musique d'ici » fait passer la liste et le code d'un écran à l'autre : les téléphones ne s'aperçoivent de rien.
   Sans la clé (la télé, par le téléphone qu'elle recopie), on suit avec le code du juke-box ou son QR code « Télé ». */
{
const $=i=>document.getElementById(i),el=MUR.el,ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}},ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){return null}},
  now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),pl=MUR.pl,LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join(''),CODE=/^[A-Z]{4}$/;
const nettoie=(n,l,d='')=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,l)||d;

/* ---------- comment cette page a été ouverte ---------- */
/* #cid=… : la clé Spotify donnée par l'autre écran (elle n'est pas secrète) ; &chef=1 : il doit prendre les commandes ; #suit=ABCD : il recopie */
{const h=new URLSearchParams(location.hash.slice(1)),cid=h.get('cid'),s=(h.get('suit')||'').toUpperCase();
  if(/^[0-9a-f]{32}$/i.test(cid||'')&&!SPOT.on){ls('st_cid',cid);SPOT.cid=cid}
  if(h.get('chef')){ls('jb_veut',String(Date.now()));ss('jb_suit',null)}else if(CODE.test(s))ss('jb_suit',s);
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);addEventListener('hashchange',()=>location.reload())}
const APPLI=new URLSearchParams(location.search).has('appli')||!!ss('jb_appli');if(APPLI)ss('jb_appli','1');
const veut=()=>{const t=+ls('jb_veut');return t&&Date.now()-t<30*60e3};
let suit=ss('jb_suit');if(!CODE.test(suit||''))suit='';
let code=suit||ls('jb_code');if(!CODE.test(code||'')){code=gen();ls('jb_code',code)}
const MOI='mur'+Math.random().toString(36).slice(2,9).padEnd(7,'0'),QUOI=ICI.QUOI;
let role=(APPLIS.copie=!!suit)?'copie':'cherche',depuis=Date.now(),base='',relaisOk=-1,E=null,ver=1,vuE=0,autre=null;

/* ---------- relais ---------- */
const clients=[],J=new Map(),presents=()=>[...J.values()].filter(p=>p.n&&now()-p.vu<14);
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(suj,s,{qos:0})},salle=(g,m)=>publie(SUJET+code+g,m),maison=(g,m)=>{if(base)publie(base+g,m)};
async function relie(){base=await MAISON.sujet();const S=suit?[SUJET+code+'/m/+',SUJET+code+'/e',SUJET+code+'/l',SUJET+code+'/r/+']:[SUJET+code+'/j/+',SUJET+code+'/a/+'];if(base)S.push(base+'/chef',base+'/prise',base+'/ordre',base+'/etat');
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,S,recoit,e=>{if(e!=='ok')return;if(relaisOk<0||i<relaisOk)relaisOk=i;lien();if(role==='cherche')setTimeout(()=>devientChef(),base?3000:0);if(role==='copie')demande({t:'bonjour'})})));
  setTimeout(()=>devientChef(),7000)}
function recoit(t,m){if(!m||typeof m!=='object')return;
  if(base&&t.startsWith(base)){const g=t.slice(base.length);if(m.id===MOI)return;return g==='/chef'?voisin(m):g==='/prise'?prise(m):g==='/ordre'?ordre(m):g==='/etat'?etatRecu(m):0}
  const g=t.slice((SUJET+code).length);
  if(suit){if(g==='/e'){E=m;vuE=now();zappee(m);MUR.montre(vueDe(m),null);boutons()}else if(g==='/l'){if(Array.isArray(m.l)){nouveautes(m.l);MUR.montre(null,m)}}else if(g.startsWith('/r/')){const a=attente.get(m.k);if(a){attente.delete(m.k);a.fin(m)}}return}
  if(typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(!p){if(J.size>=140)return;p={id:m.id,fait:new Map()};J.set(m.id,p);setTimeout(liste,150)}else if(now()-p.vu>14)setTimeout(liste,150);
  p.vu=now();p.n=m.id.startsWith('mur')?'':nettoie(m.n,12,'Invité');p.c=clamp(m.c|0,0,COULEURS.length-1);if(g.startsWith('/a/')&&typeof m.k==='string'&&m.k.length<20)commande(p,m)}

/* ---------- le chef : les demandes des téléphones ---------- */
/* un téléphone répète sa demande tant qu'il n'a pas de réponse : on n'agit qu'une fois, mais on répond à chaque fois */
async function commande(p,m){if(p.fait.has(m.k)){const r=p.fait.get(m.k);if(r)salle('/r/'+p.id,r);return}
  p.fait.set(m.k,null);if(p.fait.size>24)p.fait.delete(p.fait.keys().next().value);const r={k:m.k,...await agit(p,m)};p.fait.set(m.k,r);salle('/r/'+p.id,r);etat(true)}
async function agit(p,m){let r;try{r=await(Object.hasOwn(ACTIONS,m.t)?ACTIONS[m.t](p,m):{err:'inconnu'})}catch(e){console.warn(e);r={err:'spotify'}}r={...r};delete r.it;return r}
const moi=p=>({id:p.id,n:p.n||'Invité',c:p.c});
const ACTIONS={
  bonjour:()=>{copies=now();liste();return{ok:1}},
  cherche:(p,m)=>JUKE.cherche(nettoie(m.q,120),['t','a','l'].includes(m.y)?m.y:'',clamp(m.o|0,0,90)),
  artiste:(p,m)=>JUKE.artiste(m.i,['t','l'].includes(m.y)?m.y:'',clamp(m.o|0,0,200)),
  album:(p,m)=>JUKE.album(m.i,clamp(m.o|0,0,300)),
  ajoute:(p,m)=>JUKE.propose(m.i,moi(p)),
  retire:(p,m)=>JUKE.retire(m.s|0,p.id),
  coeur:(p,m)=>{const r=JUKE.coeur(m.s|0,p.id,!!m.o);if(m.o&&!r.err)envol(p.c,1);return r},
  envol:(p,m)=>{envol(p.c,clamp(m.n|0,1,4));return{ok:1}},
  passe:p=>JUKE.veutPasser(p.id,presents().length),
  relance:()=>{if(JUKE.ph==='pause'||JUKE.ph==='depart')JUKE.demarre();return{ok:1}}};
let lache=[],copies=-99;
function envol(c,n){for(let i=0;i<n;i++)setTimeout(()=>MUR.coeur(MUR.coul(c)),i*220);lache.push([c,n]);if(lache.length>12)lache.shift()}

/* ce que voient les téléphones et les écrans qui recopient */
let derE=0,derL=0;
/* ap : la chanson que Spotify jouera ensuite de lui-même, quand ce n'est pas celle d'un invité. z : combien de chansons ont été zappées */
let zaps=0;
function vue(){const T=now(),c=JUKE.encours(),l=JUKE.lec,ph=JUKE.ph,x=ph==='joue'?c:ph==='pause'?c||l:ph==='autre'?l:null,s=x&&JUKE.apres;
  return{ph,v:ver,np:presents().length,t:JUKE.depart?Math.max(0,Math.ceil(JUKE.depart-T)):0,c:x&&{k:x.k||0,ti:x.ti,ar:x.ar,mi:x.im||x.mi,d:x.d,p:Math.round(JUKE.pos()*10)/10,n:x.p?.n||'',c:x.p?.c,id:x.p?.id||'',co:x.co?x.co.length:0},
    pa:[JUKE.passeurs().size,JUKE.besoin(presents().length),[...JUKE.passeurs()]],vp:JUKE.REG.passe,jo:JUKE.REG.joue,pn:JUKE.panne,mx:JUKE.REG.max,ap:s&&!s.k?{id:s.id,ti:s.ti,ar:s.ar,mi:s.mi||s.im,g:s.g}:0,z:zaps,url:JUKE.REG.garde?JUKE.S.url:'',j:JUKE.jeu,nb:JUKE.S.items.length,so:l&&l.app||'',vo:l?l.vol??-1:-1}}
function etat(force){if(role!=='chef')return;const T=now();E=vue();zappee(E);MUR.montre(ICI.etat==='touche'?{...E,muet:['Touche l’écran',ICI.dit()]}:E,null);boutons();if(!force&&T-derE<1.4)return;derE=T;salle('/e',{...E,cc:lache});lache=[]}
/* la moitié des présents a voté contre : l'aiguille dérape, et tous les écrans le disent */
let zapVu=null;function zappee(e){if(zapVu!==null&&e.z>zapVu){SON.scratch();MUR.annonce('Zappée ! Au suivant','#d9412f')}zapVu=e.z||0}
const rangees=()=>({v:ver,l:prochaine(JUKE.suite()).slice(0,40).map(i=>[i.k,i.id,i.ti,i.ar,i.mi,i.p.id,i.p.n,i.p.c,i.co.length]),j:JUKE.S.items.filter(i=>i.e===2).length});
const prochaine=L=>{const k=JUKE.apres?.k,i=k?L.findIndex(i=>i.k===k):0;return i>0?[L[i],...L.slice(0,i),...L.slice(i+1)]:L};
function liste(){if(role!=='chef')return;derL=now();const l=rangees();MUR.montre(null,l);salle('/l',l)}
let tCopie=0;
JUKE.sur((e,d)=>{if(role!=='chef')return;if(e==='liste'||e==='apres'){ver++;liste();etat(true);if($('fiche').open)peint();if(now()-copies<60){clearTimeout(tCopie);tCopie=setTimeout(()=>maison('/etat',{id:MOI,code,S:JUKE.S}),2500)}}
  else if(e==='ajout')nouvelle(d.p.n,d.p.c,d.p.id,JUKE.suite().indexOf(d));
  else if(e==='morceau'||e==='jeu'||e==='lecture')etat(e!=='lecture');
  else if(e==='passe'){zaps++;etat(true)}
  else if(e==='playlist'&&$('fiche').open)peint()});
function nouvelle(n,c,id,rang){SON.ting();MUR.annonce(id==='*'?'Un disque de plus':n+' ajoute un disque'+(rang>=(MUR.G?.n||4)?' · '+(rang+1)+'e':''),id==='*'?'#26222a':MUR.coul(c))}
/* un écran qui recopie devine ce qui vient d'arriver en comparant deux listes */
let connus=null;function nouveautes(l){const ici=new Set(l.map(f=>f[0]));if(connus)l.forEach((f,i)=>{if(!connus.has(f[0])&&f[0]>Math.max(0,...connus))nouvelle(f[6],f[7],f[5],i)});connus=ici.size?ici:connus||ici}

/* ---------- un jeu du site prend la musique ---------- */
const jeux=new Map();let dernierJeu=0;
function prise(m){if(typeof m.id!=='string'||jeux.size>20&&!jeux.has(m.id))return;if(m.on)jeux.set(m.id,{t:now(),a:nettoie(m.a,40,'Un jeu'),s:m.s?1:0});else jeux.delete(m.id);regle()}
function regle(){if(role!=='chef')return;const T=now();for(const[k,j]of jeux)if(T-j.t>11)jeux.delete(k);const j=[...jeux.values()].pop();if(j){dernierJeu=T;JUKE.prise(j)}else if(JUKE.jeu&&T-dernierJeu>2.5)JUKE.prise(null)}
/* dans « Les écrans de la soirée » (ensemble/), la page autour prévient quand un jeu commence sur un des écrans, même un jeu sans Spotify */
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||e.data.geogame!=='prise')return;prise({id:'ecrans',on:e.data.on?1:0,a:e.data.a,s:0})});

/* ---------- qui commande ? ---------- */
function devientChef(){if(role!=='cherche')return;role='chef';depuis=Date.now();if(SPOT.on&&veut())ls('jb_veut',null);JUKE.allume();if(ICI.voulu)ICI.allume();annonceChef();liste();etat(true);lien();if($('fiche').open)peint()}
const annonceChef=()=>{if(role==='chef'&&SPOT.on)maison('/chef',{id:MOI,code,d:depuis,n:QUOI})};
function voisin(m){if(!CODE.test(m.code||''))return;if(m.fin){if(autre&&autre.id===m.id)autre=null;return}autre={id:m.id,code:m.code,n:nettoie(m.n,14,'autre écran'),t:now()};
  if(role==='copie'){if(m.code!==code&&ss('jb_auto'))recopie(m.code,true);return}
  if(veut()&&SPOT.on)return prends();/* cet appareil a été ouvert pour commander */
  if(!SPOT.on&&veut())return;if(role==='cherche'||SPOT.on&&(m.d<depuis||m.d===depuis&&m.id<MOI)||!SPOT.on)recopie(m.code,true)}
function recopie(c,auto){role='parti';ss('jb_suit',c);ss('jb_auto',auto?'1':null);location.reload()}
/* prendre les commandes : l'autre écran envoie toute sa liste, puis se met à recopier */
let demandeur=0;
function prends(){if(demandeur)return;demandeur=1;maison('/ordre',{id:MOI,t:'main'});let n=0;const f=setInterval(()=>{if(++n<4)return maison('/ordre',{id:MOI,t:'main'});clearInterval(f);demandeur=0;const c=JSON.parse(ls('jb_copie')||'null');if(c&&suit)installe(c);else if(role==='cherche')devientChef()},1200)}
function etatRecu(m){if(!m.S||!Array.isArray(m.S.items)||!CODE.test(m.code||''))return;if(m.pour===MOI&&demandeur)return installe(m);if(suit&&m.code===code)ls('jb_copie',JSON.stringify({code:m.code,S:m.S}))}
function installe(m){role='parti';ls('jb_etat',JSON.stringify({...m.S,vu:Date.now()}));ls('jb_code',m.code);ls('jb_copie',null);ls('jb_veut',null);ss('jb_suit',null);ss('jb_auto',null);location.reload()}
function ordre(m){if(role!=='chef')return;if(m.t==='main'){if(!SPOT.on)return;maison('/etat',{id:MOI,pour:m.id,code,S:{...JUKE.S,pos:Math.round(JUKE.pos())}});if(!demandeur){demandeur=1;role='parti';setTimeout(()=>recopie(code,true),900)}return}
  if(m.t==='copie')copies=now();if(m.t==='pause')bascule();if(m.t==='suite')JUKE.passer();if(m.t==='volume')JUKE.volume(+m.v||0)}
addEventListener('pagehide',()=>{if(role==='chef'&&SPOT.on)maison('/chef',{id:MOI,code,fin:1})});

/* ---------- l'écran qui recopie ---------- */
const attente=new Map(),vueDe=m=>{for(const[c,n]of m.cc||[])for(let i=0;i<n;i++)setTimeout(()=>MUR.coeur(MUR.coul(c)),i*220);return m};
function demande(m,p,s=12){const q=p||{id:MOI,n:'',c:0};if(role==='chef')return agit({...q,fait:new Map()},m);if(m.t==='cherche'&&!m.y)for(const[k,a]of attente)if(a.q){attente.delete(k);a.fin({err:'annule'})} /* on a continué à taper */
  return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12),f=()=>salle('/a/'+q.id,{id:q.id,n:q.n,c:q.c,...m,k});attente.set(k,{fin,e:now()+s,t:now(),f,q:m.t==='cherche'&&!m.y});f()})}
setInterval(()=>{const T=now();for(const[k,a]of attente)if(T>a.e){attente.delete(k);a.fin({err:'muet'})}else if(T-a.t>2.5){a.t=T;a.f()}
  if(role==='chef'){etat();if(T-derL>9)liste();regle()}
  else if(role==='copie'&&T-vuE>13)MUR.montre({ph:'vide',np:0,muet:vuE||T>9?['Le juke-box ne répond plus',SPOT.on?'Touche l’écran pour continuer la soirée d’ici.':'Il s’est peut-être éteint. Cet écran reprendra dès qu’il revient.']:['On cherche le juke-box…','Code '+code]},{l:[]})},250);
setInterval(()=>{annonceChef();if(role==='copie'){maison('/ordre',{id:MOI,t:'copie'})}},3000);
const lien=()=>{if(relaisOk<0)return;const r=new URLSearchParams(location.search).get('relais');MUR.lien(adresse=ICIURL()+'m.html'+paramsManette(r)+APPLIS.ancre(code,relaisOk))};let adresse='';
const ICIURL=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'');

/* ---------- son : une petite cloche quand un disque arrive, l'aiguille qui dérape quand on zappe ---------- */
const SON={ac:null,ouvre(){try{this.ac=this.ac||new(window.AudioContext||webkitAudioContext)();this.ac.resume()}catch(e){}},ting(){const a=this.ac;if(!a||a.state!=='running')return;const t=a.currentTime;for(const[f,q,v]of[[1318,0,.05],[1976,.09,.045],[2637,.09,.015]]){const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t+q);g.gain.linearRampToValueAtTime(v,t+q+.01);g.gain.exponentialRampToValueAtTime(.0004,t+q+.9);o.connect(g).connect(a.destination);o.start(t+q);o.stop(t+q+1)}},
  scratch(){const a=this.ac;if(!a||a.state!=='running')return;const t=a.currentTime,n=a.sampleRate*.5|0,b=a.createBuffer(1,n,a.sampleRate),D=b.getChannelData(0);for(let i=0;i<n;i++)D[i]=Math.random()*2-1;const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type='bandpass';f.Q.value=4;
    for(const[q,h,v]of[[0,500,.001],[.03,900,.2],[.1,2900,.24],[.14,1800,.01],[.18,2600,.2],[.3,650,.22],[.34,500,.01],[.38,900,.16],[.47,3400,.001]]){f.frequency[q?'exponentialRampToValueAtTime':'setValueAtTime'](h,t+q);g.gain[q?'exponentialRampToValueAtTime':'setValueAtTime'](v,t+q)}s.connect(f).connect(g).connect(a.destination);s.start(t)}};

/* ---------- toucher le mur ---------- */
const PLAY='M7 4l13 8-13 8z',PAUSE='M6 4h4.500v16H6zM13.500 4H18v16h-4.500z';
let tT=0,libre=-99;const dit=(t,d=4.5)=>{(document.querySelector('dialog[open]')||document.body).append($('dit'));$('dit').textContent=t;$('dit').hidden=false;clearTimeout(dit.t);dit.t=setTimeout(()=>$('dit').hidden=true,d*1000)};
function reveille(s=6){document.body.classList.add('touche');document.body.classList.remove('calme');clearTimeout(tT);tT=setTimeout(()=>{if($('commandes').matches(':hover')&&matchMedia('(hover:hover)').matches)return reveille(2);document.body.classList.remove('touche');document.body.classList.add('calme')},s*1000)}
let bas=null;$('mur').addEventListener('pointerdown',e=>{bas={t:now(),x:e.clientX,y:e.clientY,f:setTimeout(()=>{if(JUKE.REG.verrou){libre=now();dit('Commandes débloquées pour deux minutes.')}reveille()},2000)}});
for(const k of['pointerup','pointercancel'])addEventListener(k,()=>{if(bas){clearTimeout(bas.f);bas=null}});
$('mur').addEventListener('click',e=>{if(e.target.closest('a'))return;if(ICI.etat==='touche')return;document.body.classList.contains('touche')?document.body.classList.remove('touche'):reveille()});
addEventListener('mousemove',e=>{if(e.movementX||e.movementY)reveille(4)});$('commandes').addEventListener('pointerdown',()=>reveille(8));addEventListener('contextmenu',e=>{if(e.target.closest('#mur'))e.preventDefault()});
addEventListener('pointerdown',()=>SON.ouvre());
const bascule=()=>{const ph=JUKE.ph;ph==='joue'||ph==='autre'?JUKE.pause():JUKE.demarre()};
const relais=(t,f,v)=>role==='chef'?f():maison('/ordre',{id:MOI,t,v});
$('bPause').onclick=()=>{if(role==='copie'&&now()-vuE>13)return prends();relais('pause',bascule)};$('bSuite').onclick=()=>relais('suite',()=>JUKE.passer());
$('vol').oninput=()=>{const v=+$('vol').value;$('vol').style.setProperty('--v',v+'%');tVol=now();relais('volume',()=>JUKE.volume(v),v)};let tVol=-9;
$('bPlein').onclick=()=>plein(document.fullscreenElement);
/* en grand, et couché sur un téléphone : c'est lui que la télé recopie */
async function plein(sort){try{if(sort)return await document.exitFullscreen();await document.documentElement.requestFullscreen({navigationUI:'hide'});if(QUOI==='téléphone')await screen.orientation.lock('landscape')}catch(e){}}
let dernierB='';function boutons(){if(!E)return;const perdu=role==='copie'&&now()-vuE>13,hote=role==='chef'||!!base,ok=!JUKE.REG.verrou||now()-libre<120,ph=E.ph,jo=ph==='joue'||ph==='autre',peut=ph!=='connexion'&&ph!=='jeu'&&(jo||ph==='pause'||ph==='depart'),k=[perdu,hote,ok,jo,peut,ph,E.vo>=0,role].join();
  if(now()-tVol>4&&E.vo>=0){$('vol').value=E.vo;$('vol').style.setProperty('--v',E.vo+'%')}if(k===dernierB)return;dernierB=k;
  $('bAjout').disabled=ph==='connexion'||perdu;$('bPause').hidden=!hote||!ok||!(peut||perdu)||perdu&&!SPOT.on;$('bPause').replaceChildren(MUR.svg(jo&&!perdu?PAUSE:PLAY),el('span','',perdu?'Continuer ici':jo?'Pause':ph==='pause'?'Reprendre':'Lancer'));$('bPause').setAttribute('aria-label',$('bPause').textContent);
  $('bSuite').hidden=!hote||!ok||!jo||perdu;$('bSuite').setAttribute('aria-label','Chanson suivante');$('lVol').hidden=!hote||!ok||!jo||perdu||!(E.vo>=0);$('bReglages').hidden=!ok;$('bReglages').setAttribute('aria-label','Réglages')}
GEOGAME.commandes({actif:()=>role==='chef'&&SPOT.on&&['joue','autre','pause','depart'].includes(JUKE.ph),suite(){const ph=JUKE.ph;ph==='joue'||ph==='autre'?JUKE.passer():JUKE.demarre()},nom:()=>'Chanson suivante'});
addEventListener('keydown',e=>{if(e.target.closest('input,dialog'))return;if(e.key==='Escape'&&!document.getElementById('imsol'))ouvre();else if(e.key===' '&&!e.target.closest('button')){e.preventDefault();$('bPause').click()}});
if(matchMedia('(pointer:coarse)').matches)$('aide').textContent='Scanne ou touche l’écran';

/* ---------- ajouter depuis l'écran ---------- */
const gens=()=>{try{return JSON.parse(ls('jb_gens')||'[]')}catch(e){return[]}};let pour=null;
const ERR={muet:'Le juke-box n’a pas répondu. Réessaie.',spotify:'Spotify ne répond pas pour l’instant. Réessaie dans un moment.',vite:'Tout le monde cherche en même temps ! Réessaie dans quelques secondes.',jouee:'Elle est déjà passée ce soir. Laisse-lui le temps de revenir !',long:'Cette piste est trop longue : douze minutes au plus.',cru:'Les paroles explicites sont refusées ce soir.',plein:'La liste est pleine. Reviens après quelques chansons.',inconnue:'Cette chanson est introuvable. Cherche-la à nouveau.'};
/* on cherche d'abord, comme sur le téléphone ; le prénom n'est demandé qu'au moment d'ajouter */
const REC=RECHERCHE($('recherche'),{demande,idees:IDEES,ERR,fin:Object.assign(el('button','','Fermer'),{type:'button'}),etat:x=>(MUR.L.l||[]).some(f=>f[1]===x.id)||x.e===1?'la':x.e===2?'passee':'',
  agit:x=>new Promise(fin=>{pour={x,fin};$('quiC').textContent=x.ti+' · '+x.ar;$('fNom').hidden=true;noms();$('quiB').hidden=false;$('quiB').querySelector('button').focus()})});
$('recherche').querySelector('.r-barre>button:last-child').dataset.ferme='';
$('bAjout').onclick=()=>{REC.vide();$('quiB').hidden=true;$('ajout').showModal();REC.champ.focus();document.body.classList.remove('touche')};
function choisi(p){const c=pour;pour=null;$('quiB').hidden=true;if(c)(p?ajoute(c.x,p):Promise.resolve(false)).then(c.fin)}$('quiNon').onclick=()=>choisi(null);$('ajout').addEventListener('close',()=>choisi(null));
$('ajout').addEventListener('cancel',e=>{if(!$('quiB').hidden){e.preventDefault();choisi(null)}});
function noms(){const V=new Map();for(const p of presents())if(p.n)V.set(p.id,{id:p.id,n:p.n,c:p.c});for(const f of MUR.L.l||[])if(f[5]!=='*'&&!V.has(f[5]))V.set(f[5],{id:f[5],n:f[6],c:f[7]});for(const g of gens())if(!V.has(g.id))V.set(g.id,g);
  const b=(t,c)=>{const x=el('button'),i=el('i');x.type='button';i.style.setProperty('--c',c);x.append(i,t);return x};
  $('noms').replaceChildren(...[...V.values()].slice(0,24).map(p=>Object.assign(b(p.n,MUR.coul(p.c)),{onclick:()=>choisi(p)})),Object.assign(b('Nouveau prénom','#d9cebd'),{onclick(){$('fNom').hidden=false;$('iNom').value='';$('iNom').focus()}}));if(!V.size)$('fNom').hidden=false}
$('fNom').onsubmit=e=>{e.preventDefault();const n=nettoie($('iNom').value,12);if(!n)return;const pris=[...J.values(),...gens()].map(p=>p.c),lib=[...COULEURS.keys()].filter(i=>!pris.includes(i)),p={id:Math.random().toString(36).slice(2,10).padEnd(8,'0'),n,c:lib.length?lib[Math.random()*lib.length|0]:Math.random()*COULEURS.length|0};ls('jb_gens',JSON.stringify([p,...gens()].slice(0,20)));choisi(p)};
async function ajoute(x,p){const r=await demande({t:'ajoute',i:x.id},p);if(r.ok){$('ajout').close();dit(r.rang<=1?'Ajoutée ! C’est la prochaine.':'Ajoutée ! Elle passe dans '+r.rang+' chansons.');return true}
  if(r.err==='double')x.e=1;if(r.err==='jouee')x.e=2;dit(r.err==='double'?'Déjà proposée par '+r.par+'.':r.err==='trop'?p.n+(r.max>1?' a déjà '+r.max+' chansons en attente. Il faut que l’une passe.':' a déjà une chanson en attente. Il faut qu’elle passe.'):ERR[r.err]||ERR.muet,6);return false}
for(const d of document.querySelectorAll('.feuille')){d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-ferme]'))d.close()})}

/* ---------- réglages ---------- */
function ouvre(){$('fiche').showModal();document.body.classList.remove('touche');$('fiche').firstElementChild.scrollTop=0;peint();if(role==='chef'&&SPOT.on){JUKE.relit();sons()}}
$('bReglages').onclick=ouvre;
function peint(){const on=SPOT.on,dr=JUKE.droits,S=JUKE.S,copie=role==='copie';$('copie').hidden=!copie;$('chef').hidden=copie;
  $('copieT').textContent='Cet écran recopie le juke-box '+(autre?'('+autre.n+', code '+code+')':'de code '+code)+'. '+(on?'Tu peux lui faire prendre les commandes : la liste et les téléphones suivent.':'Il n’a pas besoin de Spotify.');$('prendre').hidden=!on;
  $('ficheT').textContent=copie||on&&dr?'Réglages':'Mise en route';
  $('spEtat').textContent=!on?(SPOT.etat?SPOT.texte():SPOT.cid?'La clé est là. Il reste à te connecter et à accepter, sur la page de Spotify.':'Il faut un compte Premium et une clé gratuite, à créer une seule fois.'):dr?'Spotify est relié.':'Spotify est relié, mais il manque une permission : créer et remplir une playlist.';
  $('e1').classList.toggle('fait',on&&dr);$('spCle').hidden=!!SPOT.cid;$('spBtn').hidden=on&&dr&&JUKE.souci!=='refus';$('spBtn').textContent=on?'Autoriser la playlist':'Relier Spotify';$('uri').textContent=SPOT.retour;
  $('e2').hidden=!on;$('e2').classList.toggle('fait',!!JUKE.REG.son||!!(JUKE.lec&&JUKE.lec.joue));$('sonEtat').textContent=ICI.dit()||(JUKE.lec&&JUKE.lec.app?'En ce moment : '+JUKE.lec.app+'.':'Choisis l’appareil relié à ton enceinte.');$('allumer').hidden=!(on&&dr);$('apres').hidden=!on;$('ailleursB').hidden=!SPOT.cid&&!copie;
  $('plNom').disabled=!dr;if(document.activeElement!==$('plNom'))$('plNom').value=S.nom;$('plNom').placeholder='Juke-box du '+new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
  $('plEtat').textContent=JUKE.souci==='refus'?'Spotify a refusé de créer la playlist. Le juke-box joue quand même les chansons, une par une. Essaie « Autoriser la playlist » à nouveau.':S.id?pl(S.items.length,'chanson')+' dans la playlist, enregistrée sur ton compte Spotify.':'La playlist sera créée sur ton compte à la première chanson.';
  $('plLien').hidden=!S.id;$('plLien').href=S.url||'#';for(const g of document.querySelectorAll('.pastilles[data-k]'))for(const b of g.children)b.setAttribute('aria-pressed',String(+b.dataset.v===(JUKE.REG[g.dataset.k]||0)));
  const L=JUKE.suite();$('attenteB').hidden=!L.length;$('attente').replaceChildren(...L.map(i=>{const d=el('div','titre'),t=el('span','',i.ti),b=el('button','','Retirer');t.append(el('small','',i.ar+' · '+i.p.n));b.type='button';b.onclick=()=>JUKE.retire(i.k);d.append(t,b);return d}));$('leCode').textContent=code;ailleurs();installation()}
for(const g of document.querySelectorAll('.pastilles[data-k]'))g.onclick=e=>{const b=e.target.closest('button');if(!b)return;JUKE.regle(g.dataset.k,+b.dataset.v);dernierB='';boutons();peint()};
const TYPES={Computer:'Ordinateur',Smartphone:'Téléphone',Speaker:'Enceinte',TV:'Télé',Tablet:'Tablette',CastVideo:'Chromecast',CastAudio:'Enceinte Google',AVR:'Ampli',GameConsole:'Console'};
async function sons(){const L=(await SPOT.appareils())||[],R=[];const b=(t,s,on,f)=>{const x=el('button'),d=el('span','',t);x.type='button';d.append(el('small','',s));x.append(d);x.setAttribute('aria-pressed',String(on));x.onclick=f;R.push(x)};const choisi=JUKE.REG.son;
  for(const d of L){if(d.name===ICI.NOM)continue;b(d.name,(TYPES[d.type]||'Appareil')+(d.is_active?' · joue en ce moment':''),!ICI.voulu&&(choisi?choisi.nom===d.name:d.is_active),async()=>{ICI.choisit(false);const ok=await JUKE.son({id:d.id,nom:d.name});dit(ok?'Le son sort de : '+d.name:'Spotify n’a pas pu passer le son sur '+d.name+'.');sons();peint()})}
  b('Cet écran','La page joue la musique elle-même, sans l’application Spotify. Branche l’enceinte à cet appareil.',ICI.voulu,()=>{ICI.choisit(true);if(!SPOT.peut('streaming')){dit('Spotify demande une autorisation de plus…');return SPOT.connecte(SPOT.cid,'jukebox',ICI.DROITS)}ICI.allume();sons();peint()});$('sons').replaceChildren(...R)}
ICI.suit(()=>{if($('fiche').open){peint();sons()}etat(true)});$('sonsBtn').onclick=sons;
$('spBtn').onclick=async()=>{if(!await SPOT.connecte(SPOT.cid||$('cid').value,'jukebox',ICI.voulu?ICI.DROITS:'')){$('spCle').hidden=false;$('spEtat').textContent='Le Client ID doit faire 32 caractères (chiffres et lettres de a à f).'}};
$('copier').onclick=()=>navigator.clipboard?.writeText(SPOT.retour).then(()=>$('copier').textContent='Copié');$('plNom').onchange=()=>JUKE.nomme($('plNom').value);
$('allumer').onclick=()=>{$('fiche').close();if(!matchMedia('(display-mode:fullscreen)').matches&&QUOI!=='ordinateur')plein()};
let sur=0;$('neuve').onclick=()=>{if(now()-sur>5){sur=now();$('neuve').textContent='Touche encore pour confirmer';setTimeout(()=>$('neuve').textContent='Commencer une nouvelle playlist',5000);return}sur=0;JUKE.neuve();$('neuve').textContent='Commencer une nouvelle playlist';peint()};
$('prendre').onclick=()=>{dit('Un instant, l’autre écran passe la main…');prends()};$('quitter').onclick=()=>{ss('jb_suit',null);ss('jb_auto',null);location.reload()};
$('fSuit').onsubmit=e=>{e.preventDefault();const c=$('iSuit').value.toUpperCase().trim();if(CODE.test(c))recopie(c,false);else dit('Le code fait quatre lettres.')};
/* ouvrir ailleurs : la tablette reçoit la clé Spotify et prendra les commandes, la télé ne fait que recopier */
let genre=1;function ailleurs(){const r=new URLSearchParams(location.search).get('relais'),cid=SPOT.cid,u=ICIURL()+(r?'?relais='+encodeURIComponent(r):'')+'#'+(genre&&cid?'chef=1&cid='+cid:'suit='+code)+'&'+APPLIS.lien();MUR.qr($('qr2'),u);for(const b of $('ailleurs').children)b.setAttribute('aria-pressed',String(+b.dataset.v===genre));
  $('qr2T').textContent=genre?cid?'Scanne ce code avec la tablette (ou ouvre-le sur l’autre PC). Il faudra y accepter Spotify une fois, puis elle prend les commandes et cet écran-ci se met à recopier.':'Relie d’abord Spotify ici : ce code portera la clé.':'Scanne ce code avec ton téléphone, touche « Afficher en grand », puis recopie son écran sur la télé avec Google Home. La musique continue de sortir de ton enceinte.'}
$('ailleurs').onclick=e=>{const b=e.target.closest('button');if(b){genre=+b.dataset.v;ailleurs()}};
/* installer : une appli à elle, à côté de Geogame */
let invite=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;if($('fiche').open)installation()});addEventListener('appinstalled',()=>{invite=null;dit('Le juke-box est installé : cherche son icône.');installation()});
const enAppli=()=>APPLI&&matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;
function installation(){$('installe').hidden=enAppli();$('insB').hidden=!invite;$('insT').textContent=invite?'Il aura sa propre icône et s’ouvrira en plein écran.':QUOI==='ordinateur'?'Dans Chrome ou Edge, clique sur l’icône d’installation, à droite de la barre d’adresse.':'Dans Chrome, touche les trois points en haut à droite, puis « Ajouter à l’écran d’accueil ». Si Chrome propose seulement d’ouvrir GeoBoum perso, c’est que GeoBoum perso est déjà installé : choisis « Créer un raccourci ».'}
$('insB').onclick=async()=>{if(!invite)return;invite.prompt();await invite.userChoice;invite=null;installation()};
/* la tablette doit rester branchée : on le dit avant qu'elle ne s'éteigne */
navigator.getBattery?.().then(b=>{let t=-1e9;const f=()=>{if(!b.charging&&b.level<.21&&now()-t>600){t=now();MUR.annonce('Batterie '+Math.round(b.level*100)+' % · branche-moi','#d9412f')}};f();b.addEventListener('levelchange',f);b.addEventListener('chargingchange',f)}).catch(()=>{});

/* ---------- en route ---------- */
MUR.mesure();const E0={ph:SPOT.on?'vide':'connexion',np:0,nb:JUKE.S.items.length,jo:1,j:null};E=E0;MUR.montre(suit?{...E0,muet:['On cherche le juke-box…','Code '+code]}:E0,suit?{l:[]}:rangees());boutons();relie();
if(suit){if(QUOI!=='ordinateur'&&!matchMedia('(display-mode:fullscreen)').matches){$('grand').hidden=false;$('grand').onclick=()=>{$('grand').hidden=true;plein()}}}
else if(!SPOT.on||!JUKE.droits||SPOT.etat==='refus'||PAR0())ouvre();
function PAR0(){return new URLSearchParams(location.search).has('reglages')}
if(!document.body.classList.contains('touche'))document.body.classList.add('calme');
window.__ecran={J,JUKE,MUR,prends,recopie,get role(){return role},get code(){return code},get relaisOk(){return relaisOk},get E(){return E},get base(){return base},get adresse(){return adresse},jeux,presents,ouvre,sons};
}
