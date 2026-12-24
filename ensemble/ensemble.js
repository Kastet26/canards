/* Toute la soirée sur un seul écran : le juke-box, les photos, les missions, le bar, les Oscars et la bestiole ouverts ensemble,
   chacun dans son cadre, à sa vraie taille. On en montre un à la fois.

   Ce que cette page dit à une appli (message de même origine) :
     {geogame:'montre'}  on te voit            {geogame:'cache'}  on ne te voit plus (elle continue de tourner)
   Ce qu'une appli peut demander :
     parent.postMessage({geogame:'regarde',s:12},location.origin)            passe devant 12 s, si personne ne se sert de l'écran
     parent.postMessage({geogame:'regarde',s:40,urgent:1},location.origin)   passe devant tout de suite ; à redire avant la fin pour rester
     parent.postMessage({geogame:'regarde',s:0},location.origin)             c'est fini, on peut revenir à ce qu'il y avait
   Pour ajouter une appli : son dossier dans DOSSIERS, son onglet dans lib/applis.js. Un dossier absent du site est laissé de côté. */
(()=>{
const DOSSIERS=['jukebox/','photos/','missions/','bar/','oscars/','bestiole/'],NOMS={'jukebox/':'Juke-box','photos/':'Photos','missions/':'Missions','bar/':'Bar','oscars/':'Oscars','bestiole/':'Bestiole'};
const TOURS=[0,20,40,60,120,300],REG={repos:20,ecart:25,maxi:120}; // secondes : écran laissé tranquille après un geste, écart entre deux demandes ordinaires, durée la plus longue d'une demande
const $=s=>document.querySelector(s),LS=localStorage,now=()=>performance.now()/1000,lis=(k,d)=>{try{const v=LS.getItem(k);return v===null?d:v}catch(e){return d}},garde=(k,v)=>{try{LS.setItem(k,v)}catch(e){}};
const cadres=$('#cadres'),choix=$('#choix'),avance=$('#avance');
let applis=[],vue=-1,base=-1,tour=+lis('ens_tour',40),geste=-1e9,tourne=now(),tenu=null,derniere=-1e9,tCache=0;
if(!TOURS.includes(tour))tour=40;
const dit=(a,quoi)=>{try{a.f.contentWindow.postMessage({geogame:quoi},location.origin)}catch(e){}};
function montre(i,manuel){if(i<0||i>=applis.length)return;if(i!==vue){if(vue>=0){applis[vue].f.classList.remove('vue');dit(applis[vue],'cache')}vue=i;applis[i].f.classList.add('vue');dit(applis[i],'montre');
    document.title=NOMS[applis[i].d]+' · Toute la soirée';garde('ens_vue',applis[i].d)}
  if(manuel){base=i;tenu=null}tourne=now();boutons()}
function boutons(){[...choix.querySelectorAll('button[data-i]')].forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===vue?'true':'false'));
  const t=$('#tour');if(t)t.innerHTML=tour?'Change toutes les <b>'+(tour<60?tour+' s':tour/60+' min')+'</b>':'<b>Reste</b> sur cette appli'}
function touche(){geste=now();document.body.classList.add('touche');clearTimeout(tCache);tCache=setTimeout(()=>document.body.classList.remove('touche'),5000)}
function ecoute(a){const w=a.f.contentWindow;try{for(const k of['pointerdown','pointermove','keydown'])w.addEventListener(k,e=>{if(k==='pointermove'&&e.pointerType!=='mouse')return;touche()},{capture:true,passive:true});
    w.addEventListener('keydown',clavier)}catch(e){}dit(a,applis.indexOf(a)===vue?'montre':'cache')}
function clavier(e){if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select'))return;const n=+e.key;if(n>=1&&n<=applis.length){montre(n-1,true);touche()}}
/* une appli demande à passer devant */
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||e.data.geogame!=='regarde')return;const i=applis.findIndex(a=>a.f.contentWindow===e.source);if(i<0)return;
  const s=Math.max(0,Math.min(REG.maxi,+e.data.s||0)),T=now();
  if(!s){if(tenu&&tenu.i===i){tenu=null;montre(base,false)}return}
  if(e.data.urgent){if(!tenu)base=vue<0?i:vue;else if(!tenu.u&&tenu.i!==i)base=tenu.de;tenu={i,u:1,fin:T+s,de:base};montre(i,false);return}
  if(tenu&&tenu.i===i){tenu.fin=Math.max(tenu.fin,T+s);return}
  if(tenu||T-geste<REG.repos||T-derniere<REG.ecart)return;
  if(i===vue){tourne=T;return}
  derniere=T;base=vue;tenu={i,u:0,fin:T+s,de:vue};montre(i,false)});
setInterval(()=>{const T=now();if(tenu){if(T>=tenu.fin){const de=tenu.de;tenu=null;montre(de,false)}avance.classList.remove('va');return}
  const libre=tour&&applis.length>1&&T-geste>REG.repos&&!document.hidden;avance.classList.toggle('va',!!libre);if(!libre){tourne=Math.max(tourne,T-tour*.5);return}
  avance.style.transform='scaleX('+Math.min(1,(T-tourne)/tour)+')';if(T-tourne>=tour){base=(vue+1)%applis.length;montre(base,false)}},500);
/* quels dossiers existent vraiment sur le site */
const existe=d=>fetch('../'+d+'index.html',{method:'HEAD',cache:'no-store'}).then(r=>r.ok,()=>false);
Promise.all(DOSSIERS.map(existe)).then(oui=>{const la=DOSSIERS.filter((d,i)=>oui[i]);
  if(!la.length){$('#vide').hidden=false;$('#videP').innerHTML='Aucune appli de soirée n’est encore en ligne. <a href="../menu.html">Retour à Geogame</a>';return}
  const q=location.search;
  applis=la.map(d=>{const f=document.createElement('iframe');f.title=NOMS[d];f.allow='autoplay; encrypted-media; fullscreen; screen-wake-lock; camera; microphone; clipboard-write';f.src='../'+d+q;const a={d,f};f.addEventListener('load',()=>ecoute(a));cadres.append(f);return a});
  applis.forEach((a,i)=>{const b=document.createElement('button');b.type='button';b.dataset.i=i;const L=window.APPLIS&&APPLIS.LISTE[a.d];
    b.innerHTML=(L?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+L[1]+'"/></svg>':'')+'<span></span>';b.querySelector('span').textContent=NOMS[a.d];b.setAttribute('aria-label',NOMS[a.d]);b.onclick=()=>{montre(i,true);touche()};choix.append(b)});
  if(applis.length>1){choix.append(document.createElement('i'));const t=document.createElement('button');t.type='button';t.id='tour';t.title='Régler le changement d’appli';
    t.onclick=()=>{tour=TOURS[(TOURS.indexOf(tour)+1)%TOURS.length];garde('ens_tour',tour);tourne=now();boutons();touche()};choix.append(t)}
  const d0=lis('ens_vue','');base=Math.max(0,la.indexOf(d0));montre(base,false);touche()});
for(const k of['pointerdown','pointermove','keydown'])addEventListener(k,touche,{passive:true});addEventListener('keydown',clavier);
window.__ensemble={get applis(){return applis.map(a=>a.d)},get vue(){return vue<0?'':applis[vue].d},get tenu(){return tenu},montre,REG,set tour(v){tour=v;boutons()},get tour(){return tour}};
})();
