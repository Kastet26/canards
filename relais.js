/* Jeux avec les téléphones (canards, ballons) : le relais entre l'écran (projeté au sol) et les téléphones des joueurs.
   On passe par des relais MQTT publics et gratuits, sans compte : l'écran écoute sur tous à la fois, chaque téléphone
   se branche sur le premier qui répond. Ils se retrouvent grâce au code de la partie (4 lettres). Chaque jeu a son préfixe de sujet (JEU_SUJET). */
const RELAIS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const SUJET=window.JEU_SUJET||'jeuxausol-canards-v1/';
const COULEURS=[['Jaune','#ffd23a'],['Rouge','#e8423a'],['Bleu','#3a7be8'],['Vert','#3fbf5a'],['Rose','#ff7ac0'],['Orange','#ff8f2a'],['Violet','#9a5ae8'],['Blanc','#f4f1ea'],['Turquoise','#2ec8c0'],['Noir','#3a3a40'],['Marron','#a8693a'],['Gris','#9aa2aa']];

/* L'image est-elle au mur ou sur une télé ? L'écran le sait par lib/image-sol.js (ECRAN.mur) et le glisse dans le lien du QR code
   (?ecran=mur). Sur le téléphone, les textes marqués data-mur="…" prennent alors leur version « mur », et AU_MUR sert aux autres. */
const AU_MUR=window.ECRAN?!!ECRAN.mur:new URLSearchParams(location.search).get('ecran')==='mur';
if(AU_MUR&&!window.ECRAN){const mur=()=>{for(const e of document.querySelectorAll('[data-mur]'))e.textContent=e.dataset.mur};mur();document.addEventListener('DOMContentLoaded',mur)}
/* la fin du lien du QR code vers m.html : le relais d'essai s'il y en a un, et le lieu de l'image */
function paramsManette(r){const q=[r?'relais='+encodeURIComponent(r):'',AU_MUR?'ecran=mur':''].filter(Boolean).join('&');return q?'?'+q:''}

/* pour les essais en local : ?relais=ws://127.0.0.1:8899 remplace la liste */
function listeRelais(){const r=new URLSearchParams(location.search).get('relais');return r?[r]:RELAIS}

function brancheRelais(url,sujets,surMessage,surEtat){
  const c=mqtt.connect(url,{clientId:'cn'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:7000,reconnectPeriod:2500,keepalive:20});
  c.on('connect',()=>{for(const s of sujets)c.subscribe(s,{qos:0});surEtat('ok',c)});
  c.on('message',(t,p)=>{let m;try{m=JSON.parse(p.toString())}catch(e){return}surMessage(t,m,c)});
  c.on('close',()=>surEtat('coupe',c));c.on('error',()=>surEtat('erreur',c));
  return c}
