/* Faire sortir le son de cet écran, sans l'application Spotify : le lecteur officiel de Spotify pour les pages web (Web Playback SDK).
   Il apparaît dans Spotify comme un appareil de plus, « Juke-box (tablette) », et le moteur le commande comme les autres.
   Il lui faut un droit de plus (streaming), demandé seulement si on choisit cette sortie, et un premier appui sur l'écran. */
const ICI=(()=>{
const DROITS='streaming user-read-email user-read-private',ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const ua=navigator.userAgent,QUOI=/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))?'tablette':/Android|iPhone/i.test(ua)?'téléphone':'ordinateur',NOM='Juke-box ('+QUOI+')';
let P=null,id='',etat='',sur=()=>{};
const change=e=>{etat=e;sur(e)};
function charge(){return new Promise((ok,non)=>{if(window.Spotify)return ok();window.onSpotifyWebPlaybackSDKReady=ok;const s=document.createElement('script');s.src='https://sdk.scdn.co/spotify-player.js';s.onerror=()=>non(new Error('sdk'));document.head.append(s)})}
async function allume(){if(P||!SPOT.peut('streaming'))return;change('charge');try{await charge()}catch(e){P=null;return change('reseau')}
  P=new Spotify.Player({name:NOM,volume:.8,getOAuthToken:f=>SPOT.jeton().then(t=>t&&f(t))});
  P.addListener('ready',async d=>{id=d.device_id;change('pret');await JUKE.son({id,nom:NOM});JUKE.reprise()});
  P.addListener('not_ready',()=>change('coupe'));P.addListener('autoplay_failed',()=>change('touche'));
  P.addListener('initialization_error',()=>change('impossible'));P.addListener('authentication_error',()=>change('droits'));P.addListener('account_error',()=>change('premium'));P.addListener('playback_error',e=>console.warn('son',e&&e.message));
  P.connect().then(ok=>{if(!ok)change('coupe')})}
/* un appui sur l'écran autorise le navigateur à jouer du son */
addEventListener('pointerdown',()=>{if(P&&P.activateElement)P.activateElement().catch(()=>{});if(etat==='touche'){change('pret');P.resume().catch(()=>{})}});
return{NOM,QUOI,DROITS,allume,suit:f=>{sur=f},get etat(){return etat},get voulu(){return ls('jb_ici')==='1'},
  choisit(oui){ls('jb_ici',oui?'1':null);if(!oui&&P){P.disconnect();P=null;id='';change('')}},
  dit(){return{charge:'Préparation du son…',reseau:'Le lecteur de Spotify ne se charge pas : vérifie le Wi-Fi.',coupe:'Le son de cet écran est coupé, il se reconnecte.',touche:'Touche l’écran une fois pour lancer le son.',impossible:'Ce navigateur ne peut pas jouer Spotify lui-même : choisis un autre appareil.',droits:'Spotify demande une autorisation de plus : touche à nouveau « Cet écran ».',premium:'Il faut un compte Spotify Premium.'}[etat]||''}};
})();
