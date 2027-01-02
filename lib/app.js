/* Geogame, l'application qui réunit tous les jeux du site (accueil : menu.html).
   Chargé par lib/image-sol.js sur chaque page d'écran : met le site en cache de secours (sw.js)
   et pose dans chaque jeu un bouton discret de retour à l'accueil, qui s'efface quand la souris ne bouge plus. */
(()=>{
const moi=document.currentScript,racine=new URL('../',moi?.src||location.href).href;
if('serviceWorker'in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)))navigator.serviceWorker.register(racine+'sw.js',{scope:racine}).catch(()=>{});
{const s=document.createElement('script');s.src=racine+'lib/salon.js';document.head.append(s)} // un seul QR code par soirée : les téléphones suivent l'écran
{const s=document.createElement('script');s.src=racine+'lib/lumieres.js';document.head.append(s)} // les lampes de la maison suivent l'écran (ne fait rien sans la clé des lumières)
if(moi?.dataset.mode==='menu')return;
const CADRE=window!==parent; // une appli montrée dans ensemble/ : c'est la page autour qui a les boutons
/* la barre du haut : retour à l'accueil et, pendant une partie, les deux commandes communes à tous les jeux
   (« la suite » = touche →, « niveau précédent » = touche ←), déclarées par chaque jeu avec GEOGAME.commandes() */
const GG=window.GEOGAME;
/* une page qui est aussi une appli à part (<html data-appli="Juke-box">) : ouverte par sa propre icône (?appli=1), elle n'a pas de retour vers Geogame,
   et elle sait se tenir debout */
const APPLI=document.documentElement.dataset.appli||'';let SEULE=false;if(APPLI)try{SEULE=new URLSearchParams(location.search).has('appli')||!!sessionStorage.getItem('jb_appli')}catch(e){}
function pose(){if(CADRE||document.getElementById('geogame-barre'))return;
  const POLICE='font:700 16px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',PASTILLE='padding:12px 18px;border-radius:999px;background:rgba(20,17,14,.9);color:#ffcf50;text-decoration:none;box-shadow:0 4px 16px rgba(0,0,0,.4);border:0;margin:0;cursor:pointer;white-space:nowrap;';
  const barre=document.createElement('div');barre.id='geogame-barre';barre.style.cssText='position:fixed;top:14px;left:14px;z-index:2147483000;display:flex;gap:8px;align-items:center;transition:opacity .4s;'+POLICE;
  let a=null;if(!SEULE&&!document.getElementById('goHome')){ // la page des jeux au sol a déjà son bouton « Tous les jeux »
    a=document.createElement('a');a.id='geogame-retour';a.href=racine+'menu.html';a.textContent='← GeoBoum perso';a.setAttribute('aria-label','Retour à l’accueil GeoBoum perso');a.style.cssText=PASTILLE;barre.append(a)}
  const bouton=(id,k,aide)=>{const b=document.createElement('button');b.type='button';b.id=id;b.title=aide;b.style.cssText=POLICE+PASTILLE+'color:#fff8ea;';b.hidden=true;b.onclick=()=>{GG&&GG.fait(k);b.blur();montre()};barre.append(b);return b};
  const bR=bouton('geogame-avant','retour','Touche ← du clavier'),bS=bouton('geogame-suite','suite','Touche → du clavier');
  document.documentElement.append(barre); // hors de <body>, qui peut être redressé par le réglage de l'image
  const etat=()=>{const c=GG&&GG.cmd,on=!!c&&(!c.actif||c.actif());bS.hidden=!(on&&c.suite);bR.hidden=!(on&&c.retour);
    if(!bS.hidden)bS.textContent=((c.nom&&c.nom())||'La suite')+' ▶';if(!bR.hidden)bR.textContent='◀ '+((c.nomRetour&&c.nomRetour())||'Niveau précédent')};
  let t=0;const montre=()=>{etat();barre.style.opacity=1;barre.style.pointerEvents='auto';clearTimeout(t);t=setTimeout(()=>{if(!barre.contains(document.activeElement)){barre.style.opacity=0;barre.style.pointerEvents='none'}},4000)};
  if(GG)GG.maj=()=>{if(barre.style.opacity!=='0')etat()};
  addEventListener('mousemove',montre);addEventListener('touchstart',montre,{passive:true});barre.addEventListener('focusin',montre);montre()}
/* les deux touches, les mêmes dans tous les jeux */
addEventListener('keydown',e=>{if(!GG||e.ctrlKey||e.metaKey||e.altKey||e.repeat||document.getElementById('imsol'))return;const k=e.key==='ArrowRight'?'suite':e.key==='ArrowLeft'?'retour':'';
  if(!k||(e.target.closest&&e.target.closest('input,textarea,select,[contenteditable]')))return;if(GG.fait(k))e.preventDefault()});
document.body?pose():addEventListener('DOMContentLoaded',pose);
/* pendant un jeu, l'écran ne se met pas en veille (surtout utile quand Geogame tourne sur un téléphone ou une tablette reliés à la télé) */
if('wakeLock'in navigator){let v=null;const eveil=()=>{if(v||document.visibilityState!=='visible')return;navigator.wakeLock.request('screen').then(w=>{v=w;w.addEventListener('release',()=>{v=null})}).catch(()=>{})};
  eveil();setInterval(eveil,30e3);document.addEventListener('visibilitychange',eveil);addEventListener('pointerdown',eveil)}
/* téléphone ou tablette tenus debout : le jeu serait tout écrasé, on demande de tourner l'appareil */
if(!APPLI&&!CADRE){const mq=matchMedia('(orientation:portrait) and (pointer:coarse)'),tourne=()=>{let e=document.getElementById('geogame-tourne');if(!mq.matches){e?.remove();return}if(e)return;
    e=document.createElement('div');e.id='geogame-tourne';e.textContent='Tourne l’appareil à l’horizontale pour jouer';
    e.style.cssText='position:fixed;left:0;right:0;bottom:16px;margin:0 auto;width:max-content;z-index:2147483000;box-sizing:border-box;max-width:92vw;text-align:center;font:700 15px/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:11px 18px;border-radius:999px;background:rgba(20,17,14,.92);color:#ffcf50;box-shadow:0 4px 16px rgba(0,0,0,.4);pointer-events:none';
    document.documentElement.append(e)};
  tourne();mq.addEventListener?.('change',tourne)}
})();
