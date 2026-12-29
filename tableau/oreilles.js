/* Le tableau vivant : ses oreilles. Le micro de la tablette sert uniquement à mesurer le bruit de la pièce.
   Tout se passe dans l'appareil : on ne garde que des niveaux (fort, calme, battements), jamais le son.
   Rien n'est enregistré, rien n'est envoyé, aucun mot n'est reconnu.
     OREILLES.demarre() → promesse (vrai si le micro écoute)      OREILLES.arrete()
     OREILLES.etat = {actif, niveau (0..1), fond (bruit habituel), musique (vrai si des battements réguliers), tempo (s), erreur}
     OREILLES.sur = fonction(nom, detail) appelée pour : 'cri' (bruit soudain), 'brouhaha' (éclat de voix ou de rires de 1 à 5 s),
       'vacarme' (fort depuis longtemps), 'silence' (plus un bruit après de l'animation), 'musique' / 'finMusique', 'temps' (un battement).
     OREILLES.simule(nom, detail) : pour les essais. */
'use strict';
const OREILLES=(()=>{
const etat={actif:false,niveau:0,fond:.02,musique:false,tempo:0,erreur:'',bruit:0};
let flux=null,ac=null,an=null,minuteur=0,tps=null,frq=null,essai=false;
let grave=0,moyGrave=0,dernierTemps=0,temps=[],fortDepuis=0,eclat=0,calmeDepuis=0,anime=0,dVac=0,dSil=0,dCri=0,dBrou=0;
const dit=(n,d)=>{try{api.sur&&api.sur(n,d)}catch(e){console.error(e)}};
async function demarre(){
  if(etat.actif)return true;etat.erreur='';
  if(essai){etat.actif=true;return true}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){etat.erreur='Ce navigateur ne donne pas accès au micro.';return false}
  try{flux=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
  catch(e){etat.erreur=e&&e.name==='NotAllowedError'?'Le micro a été refusé. On peut l’autoriser dans les réglages du navigateur.':'Le micro ne répond pas.';return false}
  try{const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();const src=ac.createMediaStreamSource(flux);an=ac.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=0;src.connect(an);   // relié à rien d'autre : on n'entend pas le micro
    tps=new Float32Array(an.fftSize);frq=new Uint8Array(an.frequencyBinCount)}
  catch(e){etat.erreur='Le micro ne démarre pas.';arrete();return false}
  etat.actif=true;minuteur=setInterval(ecoute,50);return true}
function arrete(){clearInterval(minuteur);minuteur=0;if(flux)for(const p of flux.getTracks())p.stop();flux=null;if(ac)ac.close().catch(()=>{});ac=null;an=null;etat.actif=false;etat.musique=false;etat.niveau=0}
function ecoute(){
  if(!an||document.hidden)return;if(ac.state==='suspended')ac.resume().catch(()=>{});
  an.getFloatTimeDomainData(tps);let s=0;for(let i=0;i<tps.length;i++)s+=tps[i]*tps[i];const n=Math.min(1,Math.sqrt(s/tps.length)*4);
  an.getByteFrequencyData(frq);let g=0;const kb=Math.max(3,Math.round(260/(ac.sampleRate/an.fftSize)));for(let i=1;i<=kb;i++)g+=frq[i];g/=kb*255;
  analyse(n,g,performance.now())}
/* n : niveau général, g : énergie des graves, t : ms */
function analyse(n,g,t){
  const sourd=t<(window.SON?SON.dernier:0)+250;                 // il vient de parler ou de faire un bruit : il ne s'écoute pas
  etat.niveau+=(n-etat.niveau)*.35;
  if(!sourd)etat.fond+=(n-etat.fond)*(n>etat.fond?.004:.03);etat.fond=Math.max(.008,etat.fond);
  const fort=n>Math.max(.09,etat.fond*2.6);
  if(n>Math.max(.03,etat.fond*1.5)){etat.bruit=t;anime=t}
  if(sourd){eclat=0;return}
  // un bruit soudain
  if(n>Math.max(.3,etat.fond*5)&&t-dCri>12e3&&!etat.musique){dCri=t;dit('cri',{niveau:n})}
  // un éclat de voix ou de rires : fort pendant une à cinq secondes, puis ça retombe
  if(fort){if(!eclat)eclat=t}else if(eclat){const d=t-eclat;eclat=0;if(d>1100&&d<5500&&t-dBrou>45e3&&!etat.musique){dBrou=t;dit('brouhaha',{duree:d})}}
  // fort depuis longtemps
  if(n>.22){if(!fortDepuis)fortDepuis=t;if(t-fortDepuis>15e3&&t-dVac>150e3){dVac=t;dit('vacarme')}}else if(n<.12)fortDepuis=0;
  // plus un bruit, alors qu'il y avait de l'animation
  if(n<Math.max(.02,etat.fond*1.15)){if(!calmeDepuis)calmeDepuis=t;if(t-calmeDepuis>40e3&&anime&&calmeDepuis-anime<5e3&&t-dSil>240e3){dSil=t;dit('silence')}}else calmeDepuis=0;
  // les battements de la musique : des coups de graves réguliers
  moyGrave+=(g-moyGrave)*.06;
  if(g>moyGrave*1.35+.03&&g>grave&&t-dernierTemps>260){dernierTemps=t;temps.push(t);if(temps.length>12)temps.shift();regulier(t)}
  grave=g;
  if(etat.musique&&t-dernierTemps>3500){etat.musique=false;etat.tempo=0;temps=[];dit('finMusique')}}
function regulier(t){
  const r=temps.filter(x=>t-x<6500);if(r.length<7){if(etat.musique)dit('temps',{t});return}
  const e=[];for(let i=1;i<r.length;i++)e.push(r[i]-r[i-1]);const tri=e.slice().sort((a,b)=>a-b),med=tri[tri.length>>1];
  const bons=e.filter(x=>Math.abs(x-med)<med*.2||Math.abs(x-2*med)<med*.25||Math.abs(x-med/2)<med*.15).length;
  const ok=med>280&&med<1000&&bons>=e.length*.7;
  if(ok&&!etat.musique){etat.musique=true;etat.tempo=med/1000;dit('musique',{tempo:etat.tempo})}
  if(ok)etat.tempo+=(med/1000-etat.tempo)*.3;
  if(etat.musique)dit('temps',{t})}
const api={etat,demarre,arrete,sur:null,analyse,
  simule(nom,d){essai=true;etat.actif=true;const t=performance.now();
    if(nom==='musique'){etat.musique=true;etat.tempo=(d&&d.tempo)||.5;etat.bruit=t}
    if(nom==='finMusique'){etat.musique=false;etat.tempo=0}
    if(nom==='cri'||nom==='brouhaha'||nom==='vacarme')etat.bruit=t;
    dit(nom,d||{})}};
return api})();
