/* Geogame, l'application qui réunit tous les jeux du site (accueil : menu.html).
   Chargé par lib/image-sol.js sur chaque page d'écran : met le site en cache de secours (sw.js)
   et pose dans chaque jeu un bouton discret de retour à l'accueil, qui s'efface quand la souris ne bouge plus. */
(()=>{
const moi=document.currentScript,racine=new URL('../',moi?.src||location.href).href;
if('serviceWorker'in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)))navigator.serviceWorker.register(racine+'sw.js',{scope:racine}).catch(()=>{});
{const s=document.createElement('script');s.src=racine+'lib/salon.js';document.head.append(s)} // un seul QR code par soirée : les téléphones suivent l'écran
if(moi?.dataset.mode==='menu')return;
function pose(){if(document.getElementById('goHome')||document.getElementById('geogame-retour'))return; // la page des jeux au sol a déjà son bouton « Tous les jeux »
  const a=document.createElement('a');a.id='geogame-retour';a.href=racine+'menu.html';a.textContent='← Geogame';a.setAttribute('aria-label','Retour à l’accueil Geogame');
  a.style.cssText='position:fixed;top:14px;left:14px;z-index:2147483000;font:700 16px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:12px 18px;border-radius:999px;background:rgba(20,17,14,.9);color:#ffcf50;text-decoration:none;box-shadow:0 4px 16px rgba(0,0,0,.4);transition:opacity .4s';
  document.documentElement.append(a); // hors de <body>, qui peut être redressé par le réglage de l'image
  let t=0;const montre=()=>{a.style.opacity=1;a.style.pointerEvents='auto';clearTimeout(t);t=setTimeout(()=>{if(document.activeElement!==a){a.style.opacity=0;a.style.pointerEvents='none'}},4000)};
  addEventListener('mousemove',montre);addEventListener('touchstart',montre,{passive:true});a.addEventListener('focus',montre);montre()}
document.body?pose():addEventListener('DOMContentLoaded',pose);
/* pendant un jeu, l'écran ne se met pas en veille (surtout utile quand Geogame tourne sur un téléphone ou une tablette reliés à la télé) */
if('wakeLock'in navigator){let v=null;const eveil=()=>{if(v||document.visibilityState!=='visible')return;navigator.wakeLock.request('screen').then(w=>{v=w;w.addEventListener('release',()=>{v=null})}).catch(()=>{})};
  eveil();document.addEventListener('visibilitychange',eveil);addEventListener('pointerdown',eveil)}
/* téléphone ou tablette tenus debout : le jeu serait tout écrasé, on demande de tourner l'appareil */
{const mq=matchMedia('(orientation:portrait) and (pointer:coarse)'),tourne=()=>{let e=document.getElementById('geogame-tourne');if(!mq.matches){e?.remove();return}if(e)return;
    e=document.createElement('div');e.id='geogame-tourne';e.textContent='Tourne l’appareil à l’horizontale pour jouer';
    e.style.cssText='position:fixed;left:0;right:0;bottom:16px;margin:0 auto;width:max-content;z-index:2147483000;box-sizing:border-box;max-width:92vw;text-align:center;font:700 15px/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:11px 18px;border-radius:999px;background:rgba(20,17,14,.92);color:#ffcf50;box-shadow:0 4px 16px rgba(0,0,0,.4);pointer-events:none';
    document.documentElement.append(e)};
  tourne();mq.addEventListener?.('change',tourne)}
})();
