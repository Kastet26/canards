/* Le mur de photos : le tuyau par lequel l'écran et les téléphones s'échangent les photos sans que personne d'autre puisse les lire.

   Les relais MQTT du site sont publics : n'importe qui peut s'y brancher et lire ce qui passe. Ici, tout est donc chiffré avec la clé de la
   soirée, qui ne voyage que dans le QR code (lib/applis.js). Sans cette clé, on ne lit rien, et on ne peut rien accrocher au mur.
   - Les petits messages (prénom, légende, cœur…) : TUYAU.dit(sujet, objet), relus avec TUYAU.lit(message).
   - Les gros (une photo, la liste de l'album) : celui qui veut l'objet le réclame par petites tranches, TUYAU.prend(à qui, nom) ; celui qui
     l'a le chiffre une fois, d'un bloc, et répond tranche par tranche. Une tranche perdue est simplement redemandée.
   - Les tranches passent en direct d'un appareil à l'autre (WebRTC, sur le Wi-Fi de la maison) dès que c'est possible, sinon par le relais.
     Dans les deux cas ce sont les mêmes octets chiffrés. */
const TUYAU=(()=>{
const TRANCHE=11400,FENETRE=6,ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
const now=()=>performance.now()/1000,alea=()=>Math.random().toString(36).slice(2,10).padEnd(8,'0'),b64=APPLIS.b64,deb64=APPLIS.deb64;
let moi='',P='',C=null,sert=async()=>null,peut=()=>true,clients=()=>[];
const V=new Map(),cache=new Map(),attente=new Map(),T={surService(){},surDirect(){}};
const voisin=id=>{let v=V.get(id);if(!v){v={id,c:null,dc:null,pc:null,t:0};V.set(id,v)}return v};
const publie=(g,m,c)=>{const s=JSON.stringify(m);for(const x of c?[c]:clients())if(x.connected)x.publish(P+g,s,{qos:0})};

/* ---------- petits messages ---------- */
async function dit(g,m,c){if(C)publie(g,{x:await C.ecrit(m)},c)}
const lit=async m=>C&&m&&typeof m.x==='string'&&m.x.length<60000?C.lit(m.x):null;

/* ---------- donner un objet, tranche par tranche ---------- */
function prepare(nom,de){let e=cache.get(nom);if(e)return e;
  e=(async()=>{const o=await sert(nom,de);if(!o)return null;const f=await C.ferme(o),parts=[];for(let i=0;i<f.length;i+=TRANCHE)parts.push(b64(f.subarray(i,i+TRANCHE)));return{v:alea().slice(0,4),parts}})().catch(()=>null);
  cache.set(nom,e);e.then(r=>{if(!r)cache.delete(nom)});if(cache.size>8)cache.delete(cache.keys().next().value);return e}
async function repond(q,via){if(!q||typeof q.o!=='string'||typeof q.k!=='string'||typeof q.de!=='string')return;const e=peut(q.o,q.de)?await prepare(q.o,q.de):null,rend=m=>via.dc?via.dc.readyState==='open'&&via.dc.send(JSON.stringify(m)):publie('/d/'+q.de,m,via.c);
  if(!e)return rend({t:'d',k:q.k,n:0});const n=e.parts.length,i0=Math.max(0,q.i|0),i1=Math.min(n,i0+Math.min(12,q.w|0||FENETRE));
  for(let i=i0;i<i1;i++)rend({t:'d',k:q.k,v:e.v,i,n,d:e.parts[i]});T.surService(q.o,i1,n,q.de)}
const oublie=nom=>cache.delete(nom);

/* ---------- réclamer un objet ---------- */
function prend(de,nom,surAvance){return new Promise(fin=>{const a={de,nom,k:alea(),parts:[],n:-1,v:'',essais:0,refait:0,t:0,i:0,fin,surAvance};attente.set(a.k,a);pousse(a)})}
const manque=a=>{let i=0;while(a.parts[i]!==undefined)i++;return i};
async function pousse(a){const i=manque(a);if(a.n>=0&&i>=a.n)return finit(a);a.i=i;a.t=now();const v=voisin(a.de),x=await C.ecrit({o:a.nom,k:a.k,i,w:FENETRE,de:moi});
  if(v.dc&&v.dc.readyState==='open')v.dc.send(JSON.stringify({t:'q',x}));else publie('/q/'+a.de,{x},v.c&&v.c.connected?v.c:null)}
function tranche(m){const a=attente.get(m.k);if(!a)return;if(m.n===0)return termine(a,null);if(!(m.n>0&&m.n<4000)||!(m.i>=0&&m.i<m.n)||typeof m.d!=='string')return;
  if(a.v&&a.v!==m.v){a.parts=[]}a.v=m.v;a.n=m.n;a.parts[m.i]=m.d;a.essais=0;const j=manque(a);if(a.surAvance)a.surAvance(j/a.n);if(j>=Math.min(a.n,a.i+FENETRE))pousse(a)}
async function finit(a){attente.delete(a.k);let o=null;try{const L=a.parts.map(deb64),t=new Uint8Array(L.reduce((s,x)=>s+x.length,0));let p=0;for(const x of L){t.set(x,p);p+=x.length}o=await C.ouvre(t)}catch(e){}
  if(!o&&!a.refait){a.refait=1;a.parts=[];a.n=-1;a.v='';attente.set(a.k,a);return pousse(a)}a.fin(o)}
const termine=(a,o)=>{attente.delete(a.k);a.fin(o)};
setInterval(()=>{const t=now();for(const a of attente.values()){const v=voisin(a.de),direct=v.dc&&v.dc.readyState==='open';if(t-a.t<(direct?1.2:3))continue;if(++a.essais>(direct?8:10))termine(a,null);else pousse(a)}},400);

/* ---------- la liaison directe ---------- */
/* ?direct=0 dans l'adresse : tout passe par le relais (pour les essais) */
const possible=typeof RTCPeerConnection!=='undefined'&&new URLSearchParams(location.search).get('direct')!=='0';
function adresses(pc,ms){return new Promise(r=>{if(pc.iceGatheringState==='complete')return r();let fini=false;const f=()=>{if(!fini){fini=true;r()}};
  pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete')f()});pc.addEventListener('icecandidate',e=>{if(e.candidate&&/ typ srflx /.test(e.candidate.candidate))setTimeout(f,120)});setTimeout(f,ms)})}
function raccroche(v){const pc=v.pc;v.pc=null;v.dc=null;if(pc)try{pc.close()}catch(e){}}
function canal(v,dc){dc.onopen=()=>{v.dc=dc;T.surDirect(v.id,true)};dc.onclose=()=>{if(v.dc===dc){v.dc=null;T.surDirect(v.id,false)}};
  dc.onmessage=async e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.t==='d')tranche(m);else if(m.t==='q')repond(await C.lit(m.x),{dc})}}
/* celui qui appelle (le téléphone, ou un écran qui recopie) */
async function appelle(id){if(!possible||!C)return;const v=voisin(id);raccroche(v);try{const pc=new RTCPeerConnection(ICE);v.pc=pc;canal(v,pc.createDataChannel('photos'));
  pc.onconnectionstatechange=()=>{if(/failed|closed|disconnected/.test(pc.connectionState)&&v.pc===pc)raccroche(v)};
  await pc.setLocalDescription(await pc.createOffer());await adresses(pc,1500);if(v.pc===pc)dit('/s/'+moi,{t:'offre',sdp:pc.localDescription.sdp,de:moi,pour:id})}catch(e){raccroche(v)}}
/* celui qui est appelé (l'écran qui tient l'album) */
async function decroche(m,c){if(!possible||!m||m.pour!==moi||typeof m.sdp!=='string'||typeof m.de!=='string')return;const v=voisin(m.de);raccroche(v);if(c)v.c=c;try{const pc=new RTCPeerConnection(ICE);v.pc=pc;pc.ondatachannel=e=>canal(v,e.channel);
  pc.onconnectionstatechange=()=>{if(/failed|closed|disconnected/.test(pc.connectionState)&&v.pc===pc)raccroche(v)};
  await pc.setRemoteDescription({type:'offer',sdp:m.sdp});await pc.setLocalDescription(await pc.createAnswer());await adresses(pc,1500);if(v.pc===pc)dit('/r/'+m.de,{t:'reponse',sdp:pc.localDescription.sdp,de:moi},c)}catch(e){raccroche(v)}}
function reponse(m){const v=V.get(m.de);if(v&&v.pc&&typeof m.sdp==='string'&&v.pc.signalingState==='have-local-offer')v.pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>raccroche(v))}

/* ce que la page reçoit du relais sur …/q/<moi> et …/d/<moi> */
async function recoit(g,m,c){if(g==='/d/'+moi){if(m&&m.t==='d')tranche(m);return true}if(g==='/q/'+moi){const q=await lit(m);if(q){if(c)voisin(q.de).c=c;repond(q,{c})}return true}return false}
/* peut(nom, demandeur) : faux pour refuser un objet à quelqu'un (ce qui est déjà préparé pour un autre ne lui est pas donné pour autant) */
Object.assign(T,{ouvre(o){moi=o.moi;P=o.sujet;C=o.coffre;sert=o.sert;clients=o.clients;if(o.peut)peut=o.peut},dit,lit,prend,recoit,oublie,appelle,decroche,reponse,raccroche:id=>{const v=V.get(id);if(v)raccroche(v)},
  vu(id,c){voisin(id).c=c},direct:id=>{const v=V.get(id);return!!(v&&v.dc&&v.dc.readyState==='open')},appel:id=>{const v=V.get(id);return!!(v&&v.pc)},possible});
Object.defineProperty(T,'enCours',{get:()=>attente.size});return T})();
