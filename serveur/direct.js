/* Liaison directe entre un téléphone et l'écran (WebRTC), pour les jeux où le téléphone pilote en continu.
   Les relais MQTT publics font un détour par Internet (0,1 à 0,4 s de retard). Ici, ils ne servent plus qu'à présenter
   le téléphone à l'écran ; ensuite les mesures passent en direct, sur le Wi-Fi de la maison, en quelques millisecondes.
   Si la liaison directe ne s'établit pas (réseau qui la bloque), le jeu continue par les relais, simplement moins vif. */
const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
const directPossible=typeof RTCPeerConnection!=='undefined';
/* on attend que le navigateur ait listé ses adresses (au plus ms millisecondes) avant d'envoyer la description d'un bloc */
function attendAdresses(pc,ms){return new Promise(r=>{if(pc.iceGatheringState==='complete')return r();let fini=false;const f=()=>{if(fini)return;if(pc.iceGatheringState==='complete'){fini=true;r()}};
  pc.addEventListener('icegatheringstatechange',f);
  /* dès qu'une adresse publique (srflx) est connue, inutile d'attendre davantage */
  pc.addEventListener('icecandidate',e=>{if(e.candidate&&/ typ srflx /.test(e.candidate.candidate))setTimeout(()=>{if(!fini){fini=true;r()}},120)});
  setTimeout(()=>{if(!fini){fini=true;r()}},ms)})}
/* côté téléphone : ouvre le canal (sans file d'attente ni renvoi : une mesure perdue est remplacée par la suivante) et rend l'offre à transmettre */
async function directAppelle(){const pc=new RTCPeerConnection(ICE),dc=pc.createDataChannel('plateau',{ordered:false,maxRetransmits:0});
  await pc.setLocalDescription(await pc.createOffer());await attendAdresses(pc,1500);return{pc,dc,sdp:pc.localDescription.sdp}}
/* côté écran : répond à l'offre d'un téléphone ; surCanal reçoit le canal quand le téléphone l'ouvre */
async function directRepond(sdp,surCanal){const pc=new RTCPeerConnection(ICE);pc.ondatachannel=e=>surCanal(e.channel);
  await pc.setRemoteDescription({type:'offer',sdp});await pc.setLocalDescription(await pc.createAnswer());await attendAdresses(pc,1500);return{pc,sdp:pc.localDescription.sdp}}
