/* Un jeu qui se sert de Spotify prévient le juke-box, qui tourne souvent sur un autre appareil (la tablette au mur) avec le même compte.
   Le juke-box se tait alors, cache ses titres si le jeu les fait deviner, et reprend sa chanson dès que le jeu a fini.
   Rien à faire dans un jeu : lib/spotify.js appelle PRISE.note() à chaque ordre donné au lecteur, et PRISE.rend() quand il rend la musique.

   Les appareils de la maison se reconnaissent à la clé Spotify qu'ils partagent (st_cid), jamais envoyée : seul son condensé sert d'adresse.
   Sujet : jeuxausol-maison-v1/<condensé>/prise, message {id, j : dossier, a : nom du jeu, on, s : titres à cacher ou chansons sautées}. */
(()=>{
const RACINE=new URL('../',document.currentScript.src),ICI=location.pathname.slice(RACINE.pathname.length).replace(/[^/]*$/,'')||'./',PARAM=new URLSearchParams(location.search),ESSAI=PARAM.get('relais');
const lis=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
async function maison(cid){if(!/^[0-9a-f]{32}$/i.test(cid||''))return'';const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('geogame maison '+cid.toLowerCase()));return'jeuxausol-maison-v1/'+[...new Uint8Array(h)].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('')}
if(window.MAISON)return;window.MAISON={sujet:()=>maison(lis('st_cid')).catch(()=>'')};
if(ICI==='jukebox/')return;
/* les jeux où voir le titre donnerait la réponse */
const SECRETS=['blindtest/'],GARDE=90e3,RELAIS=ESSAI?[ESSAI]:['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const id=Math.random().toString(36).slice(2,10),C=[];let base='',tenu=false,dernier=0,saute=SECRETS.includes(ICI)?1:0,dit=false,parti=false;
const nom=()=>{let t=document.title;try{const c=JSON.parse(sessionStorage.getItem('geogame_carte'));if(c&&new URL(c[0]).href.split('#')[0]===location.href.split('#')[0]&&c[1])t=c[1]}catch(e){}return t.split(/ [·|–-] /)[0].slice(0,40)};
const actif=()=>!parti&&(tenu||Date.now()-dernier<GARDE);
function envoie(){const on=actif();if(!on&&!dit)return;dit=on;if(!base)return;const m=JSON.stringify({id,j:ICI,a:nom(),on:on?1:0,s:saute});for(const c of C)if(c.connected)c.publish(base+'/prise',m,{qos:0})}
async function ouvre(){if(base||!lis('st_tok'))return;base=await maison(lis('st_cid')).catch(()=>'');if(!base)return;
  const relie=()=>RELAIS.forEach(u=>{const c=mqtt.connect(u,{clientId:'gp'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:7000,reconnectPeriod:4000,keepalive:20});c.on('connect',envoie);c.on('error',()=>{});C.push(c)});
  if(window.mqtt)relie();else{const s=document.createElement('script');s.src=RACINE+'lib/mqtt.min.js';s.onload=relie;document.head.append(s)}}
window.PRISE={
  /* pause : le jeu tient la musique jusqu'à ce qu'il la rende ; lecture, chanson suivante, saut : il s'en sert, pendant une minute et demie au moins */
  note(ch){if(!/^\/me\/player/.test(ch))return;tenu=/\/pause/.test(ch);if(/\/(next|previous|seek)/.test(ch))saute=1;dernier=Date.now();ouvre();envoie()},
  rend(){if(!dit&&!tenu&&!dernier)return;tenu=false;dernier=0;envoie()},
  get actif(){return actif()}};
setInterval(envoie,3000);addEventListener('pagehide',()=>{parti=true;envoie()});addEventListener('pageshow',e=>{if(e.persisted)parti=false});
ouvre();
})();
