/* Le tableau vivant : ses yeux. La caméra de la tablette sert uniquement à savoir où sont les gens.
   Tout se passe dans l'appareil : une image de 240 points de haut, en gris, regardée cinq fois par seconde
   par un fil de calcul (vision/fil.js), puis oubliée. Rien n'est enregistré, rien n'est envoyé.
     VISION.demarre() → promesse (vrai si la caméra tourne)      VISION.arrete()
     VISION.etat = {actif, visages:[{x,y,s}], vus (date du dernier visage), mouv:{x,y,q}, bouge (date), lum, erreur}
     x, y : 0..1 dans l'image de la caméra (non retournée) ; s : taille du visage par rapport à la hauteur. */
'use strict';
const VISION=(()=>{
const etat={actif:false,visages:[],vus:0,mouv:null,bouge:0,lum:.5,erreur:'',pret:false};
let flux=null,video=null,fil=null,cv=null,ctx=null,minuteur=0,occupe=false,essai=null;
const L=320,H=240;
async function demarre(){
  if(etat.actif)return true;etat.erreur='';
  if(essai){etat.actif=true;return true}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){etat.erreur='Ce navigateur ne donne pas accès à la caméra.';return false}
  try{flux=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:320},height:{ideal:240},frameRate:{ideal:10,max:15}}})}
  catch(e){etat.erreur=e&&e.name==='NotAllowedError'?'La caméra a été refusée. On peut l’autoriser dans les réglages du navigateur.':'La caméra ne répond pas.';return false}
  video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=flux;try{await video.play()}catch(e){}
  cv=document.createElement('canvas');cv.width=L;cv.height=H;ctx=cv.getContext('2d',{willReadFrequently:true});
  try{fil=new Worker(new URL('vision/fil.js',document.currentScript?document.currentScript.src:location.href))}catch(e){fil=null}
  if(!fil)try{fil=new Worker('vision/fil.js')}catch(e){etat.erreur='Le calcul des visages ne démarre pas.';arrete();return false}
  fil.onmessage=ev=>{const d=ev.data;if('pret'in d){etat.pret=!!d.pret;return}occupe=false;recoit(d)};
  fil.onerror=()=>{occupe=false};
  etat.actif=true;minuteur=setInterval(regarde,200);return true}
function recoit(d){const t=performance.now();etat.visages=d.visages||[];if(etat.visages.length)etat.vus=t;etat.mouv=d.mouv;if(d.mouv)etat.bouge=t;etat.lum=d.lum;api.sur&&api.sur(etat)}
function regarde(){
  if(occupe||!video||video.readyState<2||document.hidden)return;
  const vw=video.videoWidth,vh=video.videoHeight;if(!vw)return;
  // l'image de la caméra, recadrée pour remplir 320 x 240
  const k=Math.max(L/vw,H/vh),sw=L/k,sh=H/k;ctx.drawImage(video,(vw-sw)/2,(vh-sh)/2,sw,sh,0,0,L,H);
  const d=ctx.getImageData(0,0,L,H).data,g=new Uint8Array(L*H);for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8;
  occupe=true;fil.postMessage({gris:g.buffer,l:L,h:H},[g.buffer])}
function arrete(){clearInterval(minuteur);minuteur=0;if(flux)for(const p of flux.getTracks())p.stop();flux=null;if(video){video.srcObject=null;video=null}if(fil){fil.terminate();fil=null}
  occupe=false;etat.actif=false;etat.visages=[];etat.mouv=null}
const api={etat,demarre,arrete,sur:null,
  /* pour les essais : VISION.simule([{x,y,s}], {x,y,q}) fait comme si la caméra voyait cela */
  simule(visages,mouv){essai=true;etat.actif=true;recoit({visages:visages||[],mouv:mouv||null,lum:.5})}};
return api})();
