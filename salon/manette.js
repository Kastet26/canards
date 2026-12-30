/* Le salon côté téléphone : l'invité dit une fois son prénom et sa couleur (gardés pour tous les jeux), puis attend ici entre deux jeux.
   C'est lib/salon.js qui ouvre la manette du jeu quand l'écran en lance un. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const code=(new URLSearchParams(location.search).get('p')||'').toUpperCase(),moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};
ls('cn_id',moi.id);if(!COULEURS[moi.c])moi.c=0;
/* un jeu peut s'ouvrir pendant que l'invité écrit : ce qui est déjà choisi est gardé au fur et à mesure */
$('nom').value=moi.n;$('nom').oninput=()=>{const n=$('nom').value.trim().slice(0,12);if(n)ls('cn_nom',n)};$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.type='button';b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;ls('cn_coul',i);peint()};$('couleurs').append(b)});
function peint(){[...$('couleurs').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===moi.c));const x=$('lanterne').getContext('2d'),im=LANTERNE.image(COULEURS[moi.c][1],512);x.clearRect(0,0,600,600);x.drawImage(im.halo,0,0,600,600);x.drawImage(im.corps,110,110,380,380)}
function entre(){ls('cn_nom',moi.n);ls('cn_coul',moi.c);if(window.APPLIS)APPLIS.entree();$('accueil').hidden=true;$('salle').hidden=false;$('titre').textContent='C’est bon, '+moi.n+' !';peint();scrollTo(0,0);veille();if(window.SALON&&SALON.presente)SALON.presente(moi)}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();$('avis').textContent='Écris ton prénom : il s’affichera dans les jeux.';return}moi.n=n;entre()};
$('change').onclick=()=>{$('salle').hidden=true;$('accueil').hidden=false;$('go').textContent='C’est bon';scrollTo(0,0)};

/* l'écran reste allumé quelques minutes, puis on laisse le téléphone se reposer */
let v=null,vFin=0;function veille(){vFin=Date.now()+240000;if(v||!navigator.wakeLock||document.visibilityState!=='visible')return;navigator.wakeLock.request('screen').then(w=>{v=w;w.addEventListener('release',()=>{v=null})}).catch(()=>{})}
addEventListener('pointerdown',veille);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')veille()});
let der=null;function etat(m){const a=String(m.a||'').slice(0,60);if(a===der)return;der=a;veille();$('moment').hidden=!a;$('m_nom').textContent=a}
setInterval(()=>{if(v&&Date.now()>vFin)v.release();const S=window.SALON;$('etat').textContent=S&&S.recu?'Relié à la soirée '+code:S&&S.lie?'L’écran ne répond pas encore…':'On cherche la soirée…'},1000);

/* les applis de la soirée ouvertes sur les écrans : une tuile chacune, et le buzzer « J'ai soif ! » (lib/applis.js) */
const VERBES={'photos/':'Envoyer une photo','jukebox/':'Choisir une chanson','missions/':'Ma mission secrète','baguette/':'Ma baguette magique','oscars/':'Voter aux Oscars','bestiole/':'La bestiole','bar/':'Commander un verre'},TEXTE=$('texte').textContent;
function tuiles(){const A=window.APPLIS;if(!A||!A.ouvertes)return;const L=A.ouvertes();document.body.classList.toggle('applis',L.length>0);$('applisT').hidden=!L.length;$('soifB').hidden=!A.soif.dispo;
  $('texte').textContent=L.length?'Choisis ce que tu veux faire. Quand un jeu à téléphones commence, il s’ouvre ici tout seul.':TEXTE;
  $('applisT').replaceChildren(...L.map(a=>{const e=document.createElement('a');e.href=a.href;e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+a.d+'"/></svg><span></span>';e.lastChild.textContent=VERBES[a.j]||a.nom;
    e.onclick=x=>{x.preventDefault();location.replace(a.href)};return e}))}
if(window.APPLIS&&APPLIS.surListe){APPLIS.surListe(tuiles);tuiles();$('soifB').onclick=()=>APPLIS.soif.ouvre()}

peint();
if(!/^[A-Z]{4}$/.test(code)){$('accueil').hidden=false;$('avis').textContent='Scanne le QR code affiché sur l’écran pour entrer dans la soirée.';$('go').disabled=true;$('go').style.opacity=.45}
else if(moi.n)entre();else $('accueil').hidden=false;
const pret=()=>{if(!SALON.surEtat)return;SALON.surEtat(etat);if(moi.n&&!$('salle').hidden)SALON.presente(moi)};
if(window.SALON)pret();else addEventListener('salon',pret,{once:true});
}
