/* La boîte à rythmes : copie de ../bruitages/voie.js, pour que ce jeu ne dépende pas des retouches de l'autre. Même transport : les sons de bouche
   vont du téléphone à l'écran par la liaison directe, sinon chiffrés par le relais. Rien n'est gardé sur Internet. */
/* Le karaoké des bruitages : ce que l'écran et les téléphones partagent pour faire voyager les voix.

   Les voix des invités ne doivent être lisibles par personne d'autre, et rester nulle part sur Internet. Deux chemins :
   1. La liaison directe (WebRTC, comme ../serveur/direct.js mais avec un canal sûr et ordonné) : le son va du téléphone au PC par le
      Wi-Fi de la maison, chiffré de bout en bout par le navigateur. C'est le chemin normal.
   2. Si elle ne s'établit pas (invité en 4G, box qui la bloque), le son passe par le relais public, mais chiffré : le téléphone et
      l'écran s'échangent une clé publique (ECDH P-256) et tout part en AES-GCM. Quelqu'un qui écoute le relais ne reçoit que du bruit.
   Dans les deux cas, rien n'est écrit sur un serveur : les relais ne gardent pas les messages, et l'écran garde les prises en mémoire
   vive, le temps de la séance. Fermer la page les efface. */
const VOIE=(()=>{
const FE=24000,FE_RELAIS=16000;
const b64=o=>{let s='';for(let i=0;i<o.length;i+=8192)s+=String.fromCharCode.apply(null,o.subarray(i,i+8192));return btoa(s)},
  deb64=s=>{const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o};

/* ---------- le secret partagé ---------- */
const sur=!!(globalThis.crypto&&crypto.subtle);
async function cles(){if(!sur)return null;const k=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);
  return{prive:k.privateKey,pub:b64(new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)))}}
async function secret(prive,pub){const p=await crypto.subtle.importKey('raw',deb64(pub),{name:'ECDH',namedCurve:'P-256'},false,[]);
  return crypto.subtle.deriveKey({name:'ECDH',public:p},prive,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function chiffre(cle,o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},cle,o)),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return r}
async function dechiffre(cle,o){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.subarray(0,12)},cle,o.subarray(12)))}

/* ---------- la compression pour le relais : ADPCM (IMA), 4 bits par échantillon ---------- */
const PAS=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767],
  SAUT=[-1,-1,-1,-1,2,4,6,8];
function adpcm(x){const n=x.length,o=new Uint8Array(3+Math.ceil(n/2));let v=n?x[0]:0,k=0;o[0]=v&255;o[1]=(v>>8)&255;o[2]=0;
  for(let i=0;i<n;i++){const pas=PAS[k];let d=x[i]-v,c=0;if(d<0){c=8;d=-d}let q=pas>>3;if(d>=pas){c|=4;d-=pas;q+=pas}if(d>=pas>>1){c|=2;d-=pas>>1;q+=pas>>1}if(d>=pas>>2){c|=1;q+=pas>>2}
    v+=c&8?-q:q;v=v>32767?32767:v<-32768?-32768:v;k+=SAUT[c&7];k=k<0?0:k>88?88:k;o[3+(i>>1)]|=i&1?c<<4:c}
  return o}
function desadpcm(o,n){const x=new Int16Array(n);let v=(o[0]|(o[1]<<8))<<16>>16,k=0;
  for(let i=0;i<n;i++){const c=i&1?o[3+(i>>1)]>>4:o[3+(i>>1)]&15,pas=PAS[k];let q=pas>>3;if(c&4)q+=pas;if(c&2)q+=pas>>1;if(c&1)q+=pas>>2;
    v+=c&8?-q:q;v=v>32767?32767:v<-32768?-32768:v;k+=SAUT[c&7];k=k<0?0:k>88?88:k;x[i]=v}
  return x}
/* de 24 000 à 16 000 échantillons par seconde (trois pour deux), après un petit lissage */
function vers16(x){const n=Math.floor(x.length*2/3),y=new Int16Array(n),g=i=>x[i<0?0:i>=x.length?x.length-1:i];
  for(let i=0;i<n;i++){const p=i*1.5,j=Math.floor(p),f=p-j,a=(g(j-1)+2*g(j)+g(j+1))/4,b=(g(j)+2*g(j+1)+g(j+2))/4;y[i]=a+(b-a)*f}return y}

/* ---------- un extrait de prise : en-tête + échantillons ---------- */
/* en-tête {u: prise, i: numéro, n: nombre d'extraits, a: instant dans le film (s), fe, c: 'pcm' ou 'adpcm', nb: échantillons} */
function paquet(e,donnees){const j=new TextEncoder().encode(JSON.stringify(e)),o=new Uint8Array(2+j.length+donnees.byteLength);o[0]=j.length&255;o[1]=j.length>>8;o.set(j,2);o.set(new Uint8Array(donnees.buffer,donnees.byteOffset,donnees.byteLength),2+j.length);return o}
function ouvre(o){if(o.length<2)return null;const l=o[0]|(o[1]<<8);if(l>600||o.length<2+l)return null;let e;try{e=JSON.parse(new TextDecoder().decode(o.subarray(2,2+l)))}catch(_){return null}
  if(!e||typeof e.u!=='string'||!(e.nb>=0&&e.nb<=FE*60)||!(e.i>=0&&e.i<40)||!(e.n>0&&e.n<=40)||typeof e.a!=='number')return null;
  const d=o.subarray(2+l);let x;
  if(e.c==='adpcm'){if(d.length<3+Math.ceil(e.nb/2))return null;x=desadpcm(d,e.nb);e.fe=FE_RELAIS}
  else{if(d.length<e.nb*2)return null;x=new Int16Array(e.nb);const v=new DataView(d.buffer,d.byteOffset,e.nb*2);for(let i=0;i<e.nb;i++)x[i]=v.getInt16(i*2,true);e.fe=FE}
  const f=new Float32Array(e.nb);for(let i=0;i<e.nb;i++)f[i]=x[i]/32768;return{e,x:f}}
function pcm(x){const o=new Uint8Array(x.length*2),v=new DataView(o.buffer);for(let i=0;i<x.length;i++)v.setInt16(i*2,x[i],true);return o}

/* ---------- la liaison directe, canal sûr et ordonné ---------- */
const directOk=typeof RTCPeerConnection!=='undefined'&&typeof attendAdresses==='function';
async function appelle(){const pc=new RTCPeerConnection(ICE),dc=pc.createDataChannel('studio');dc.binaryType='arraybuffer';
  await pc.setLocalDescription(await pc.createOffer());await attendAdresses(pc,1500);return{pc,dc,sdp:pc.localDescription.sdp}}
/* un gros message part en morceaux : un octet (0 : la suite arrive, 1 : fini) puis les données */
const MORCEAU=14000;
async function envoieDirect(dc,o){for(let i=0;i<o.length;i+=MORCEAU){const fin=i+MORCEAU>=o.length,m=new Uint8Array(1+Math.min(MORCEAU,o.length-i));m[0]=fin?1:0;m.set(o.subarray(i,i+MORCEAU),1);
    while(dc.bufferedAmount>400000){if(dc.readyState!=='open')throw new Error('coupé');await new Promise(r=>setTimeout(r,20))}
    if(dc.readyState!=='open')throw new Error('coupé');dc.send(m)}}
/* côté écran : rend la fonction à appeler pour chaque message binaire ; elle rend le message entier quand il est complet */
function recolle(max=4e6){let L=[],t=0;return ab=>{const m=new Uint8Array(ab);if(!m.length)return null;L.push(m.subarray(1));t+=m.length-1;if(t>max){L=[];t=0;return null}
    if(m[0]!==1)return null;const o=new Uint8Array(t);let p=0;for(const q of L){o.set(q,p);p+=q.length}L=[];t=0;return o}}
return{FE,FE_RELAIS,b64,deb64,sur,cles,secret,chiffre,dechiffre,adpcm,desadpcm,vers16,paquet,ouvre,pcm,directOk,appelle,envoieDirect,recolle,MORCEAU}})();
