/* Les écrans de la soirée et la télécommande se mettent à jour tout seuls (chargé par index.html et par m.html).

   POURQUOI. Une page restée ouverte garde le programme du moment où on l'a ouverte : si le site change entre-temps (une nouveauté, une correction),
   cet écran ne l'a pas, et rien ne le dit. C'est arrivé le 27/12 : les alertes surprises passaient sur la télé, pas sur l'écran du salon, ouvert avant leur arrivée.

   COMMENT. La page note ce qu'elle fait tourner : sa propre adresse, ses scripts, ses feuilles de style, et ceux des applis et des jeux qu'elle montre
   dans ses cadres (un condensé du texte de chaque fichier, tel que le navigateur l'a gardé). De temps en temps elle redemande ces fichiers au site :
   si l'un a changé, elle est en retard.
     - Un ÉCRAN en retard le dit dans son état (maj:1) et se recharge au premier moment calme : pas de jeu, pas d'alerte, pas de musique qui joue sur cet
       écran, pas de QR code affiché, pas d'annonce ni de vote du pilote, pas d'Oscars devant, aucune fenêtre de réglages ouverte, et personne en train de
       le piloter depuis la télécommande.
     - La TÉLÉCOMMANDE montre les écrans en retard, avec un bouton pour les mettre à jour tout de suite (l'ordre « recharge », que tout écran comprend).
       Un écran d'avant ce fichier (son état n'a pas « ve ») ne sait pas se mettre à jour seul : elle le recharge elle-même, une fois, s'il est au calme.
       Elle se recharge elle-même quand on revient dessus et que le site a changé.
   QUAND. Toutes les dix minutes environ, et dès qu'un écran ou la télécommande vient d'arriver (ordre {c:'maj'} : « vérifie-toi »), au plus une fois
   toutes les vingt secondes. Une vérification, ce sont quelques dizaines de demandes « ce fichier a-t-il changé ? », auxquelles le site répond non
   sans rien renvoyer.

   Rien à faire quand on ajoute un fichier, une appli ou un jeu : tout ce que la page charge est suivi. Ne sont pas suivies : les images et les données
   lues par programme. Un téléphone d'invité n'est pas concerné (sa page se recharge à chaque changement d'appli ou de jeu).
   L'ÉTAT PUBLIÉ EN PLUS : ve (ce fichier tourne sur cet écran), maj (1 : en retard, il attend un moment calme). */
(()=>{
const T=()=>Date.now(),VE=1,PAUSE=20e3,TOUR=600e3,ENTRE=180e3,vu=new Map();
const hache=s=>{let a=0xdeadbeef^s.length,b=0x41c6ce57^s.length;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
  a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return(b>>>0).toString(36)+'.'+(a>>>0).toString(36)};
/* les fichiers d'une page : elle-même, ses scripts, ses feuilles de style (ceux du site seulement) */
const liste=d=>{const L=[d.location.origin+d.location.pathname];for(const n of d.querySelectorAll('script[src],link[rel~=stylesheet][href]'))try{const u=new URL(n.src||n.href,d.baseURI);if(u.origin===location.origin)L.push(u.origin+u.pathname+u.search)}catch(e){}return L};
/* tout ce que cet appareil montre en ce moment : la page et ses cadres (applis, jeu en cours) */
const present=()=>{const S=new Set(liste(document));for(const f of document.querySelectorAll('iframe'))try{const d=f.contentDocument;if(d&&d.readyState==='complete'&&d.location.origin===location.origin)for(const u of liste(d))S.add(u)}catch(e){}return[...S].slice(0,150)};
const texte=(u,cache)=>fetch(u,{cache}).then(r=>r.ok?r.text():null,()=>null);
/* ce que la page fait tourner : chaque fichier est noté la première fois qu'on le voit, tel que le navigateur l'a gardé (sans rien redemander au site) */
let note=null;const releve=()=>note||(note=Promise.all(present().filter(u=>!vu.has(u)).map(u=>texte(u,'force-cache').then(t=>{if(t!==null&&!vu.has(u)&&vu.size<600)vu.set(u,hache(t))}))).then(()=>{note=null},()=>{note=null}));
/* le site a-t-il changé ? Vrai si un des fichiers montrés n'est plus celui qu'on a noté. Sans réseau, on ne conclut rien. */
let tV=0,cours=null,prochain=T()+TOUR*(.5+.5*Math.random());
const verifie=()=>{if(cours)return cours;if(T()-tV<PAUSE)return Promise.resolve(false);tV=T();prochain=T()+TOUR*(.8+.4*Math.random());
  return cours=releve().then(()=>Promise.all(present().filter(u=>vu.has(u)).map(u=>texte(u,'no-cache').then(t=>t!==null&&hache(t)!==vu.get(u))))).then(L=>L.some(Boolean),()=>false).finally(()=>{cours=null})};
const dernier=()=>{try{return+sessionStorage.getItem('maj_t')||0}catch(e){return 0}},marque=()=>{try{sessionStorage.setItem('maj_t',String(T()))}catch(e){}};
const depart=()=>{setTimeout(releve,2500);setTimeout(releve,15e3)};if(document.readyState==='complete')depart();else addEventListener('load',depart);

/* ---------- un écran ---------- */
function ecran(E){let retard=false,part=false;const ne=T(),salues=new Set();
  const pilote=()=>{try{const P=window.PILOTE;if(!P)return false;const p=P.etat().pj;return!!P.voteEnCours||!!(P.vues&&P.vues.some(v=>T()<(+v.fin||0)+30e3))||!!(p&&/^(ouvre|fiche|hall|jeu|fin)$/.test(p.ph))}catch(e){return false}};
  /* un moment où recharger la page ne coupe rien */
  const calme=()=>{let m;try{m=E.musique()}catch(e){}return!E.jeu&&!E.qr&&!E.suivi&&!(window.ALERTES&&ALERTES.cours)&&!(window.MINUIT&&MINUIT.occupe)&&!(m&&m.s)&&E.vue!=='oscars/'&&!pilote()&&!(window.TABLETTE&&TABLETTE.occupe)&&!document.querySelector('dialog[open]')};
  const trouve=b=>{if(b&&!retard){retard=true;E.publie()}return retard};
  function recharge(){part=true;marque();const n=document.createElement('div');n.id='majNote';n.textContent='Mise à jour de cet écran…';
    n.style.cssText='position:fixed;left:50%;bottom:4vh;transform:translateX(-50%);z-index:2147483000;padding:.6em 1.3em;border-radius:999px;background:#fbf6ee;color:#1d1418;font:700 clamp(15px,2.4vmin,34px)/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 30px #000a';
    document.body.append(n);setTimeout(()=>location.reload(),1200)}
  setInterval(()=>{if(part)return;if(retard){if(calme()&&T()-dernier()>ENTRE)recharge();return}if(T()>prochain)verifie().then(trouve)},5000);
  /* une page qu'on vient de recharger peut tenir du navigateur des fichiers d'il y a moins de dix minutes (le site les dit bons dix minutes) : elle se vérifie aussitôt */
  try{if(performance.getEntriesByType('navigation')[0].type==='reload')prochain=T()+8000}catch(e){}
  E.greffe({etat(){return{ve:VE,maj:retard?1:0}},
    /* « vérifie-toi » : tout de suite, ou à la fin de la pause si on vient de le faire */
    ordre(o){if(o.c!=='maj')return;if(T()-tV<PAUSE)prochain=Math.min(prochain,tV+PAUSE);else verifie().then(trouve)},
    /* cette page vient de s'ouvrir, elle est donc à jour : elle invite les écrans déjà là à se vérifier */
    surEtat(o){if(T()-ne<120e3&&o.ve&&typeof o.id==='string'&&!salues.has(o.id)&&E.R){salues.add(o.id);E.R.ordre({a:o.id,j:o.jt,c:'maj'})}}});
  /* pour les bancs */
  window.__maj={vu,verifie:()=>{tV=0;return verifie().then(trouve)},calme,get retard(){return retard},get part(){return part}}}

/* ---------- la télécommande ---------- */
function tele(Tl){const{el,bouton,dit}=Tl,s=el('section'),carte=el('div','carte'),connus=new Map(),tard=new Map(),partis=new Map();let sig='',retard=false,part=false;
  const st=el('style');st.textContent='#sMaj .carte{box-shadow:inset 0 0 0 2px #ffb38a}#sMaj p b{font-weight:800}#sMaj .un{display:flex;flex-direction:column;gap:10px}#sMaj .un+.un{padding-top:12px;border-top:1px solid #ffffff1f}#sMaj .b{width:100%}';document.head.append(st);
  s.id='sMaj';s.hidden=true;s.append(el('h2','','Mise à jour'),carte);const page=document.getElementById('page');if(!page)return;page.prepend(s);
  const occupe=e=>!!(e.v&&(e.v.j||e.v.d==='oscars/'))||!!(e.mus&&e.mus.s)||e.qr>0||!!e.al||!!(e.pj&&/^(ouvre|fiche|hall|jeu|fin)$/.test(e.pj.ph));
  const faits=()=>{try{return JSON.parse(sessionStorage.getItem('maj_auto'))||{}}catch(e){return{}}};
  const metAJour=x=>{partis.set(x.e.id,T());Tl.ordre(x.e.id,{c:'recharge'});dit(Tl.nomDe(x)+' : mise à jour en cours.')};
  function peint(V){const t=T();
    /* un écran qu'on découvre : s'il sait se vérifier, on le lui demande */
    for(const x of V)if(!connus.has(x.e.id)){connus.set(x.e.id,t);if(x.e.ve)Tl.ordre(x.e.id,{c:'maj'})}
    for(const[id,q]of connus)if(t-q>3600e3&&!Tl.ecrans.has(id)){connus.delete(id);tard.delete(id);partis.delete(id)}
    const L=V.filter(x=>!x.e.ve||x.e.maj);for(const x of V)if(!L.includes(x))tard.delete(x.e.id);else if(!tard.has(x.e.id))tard.set(x.e.id,t);
    /* un écran d'avant maj.js, au calme : on le recharge d'ici, une seule fois par quart d'heure (son nouvel état dira « ve ») */
    for(const x of L)if(!x.e.ve&&!occupe(x.e)&&t-connus.get(x.e.id)>4000){const k=(x.e.r||'-')+' '+x.e.w+'x'+x.e.h,F=faits();if(t-(F[k]||0)>900e3){F[k]=t;try{sessionStorage.setItem('maj_auto',JSON.stringify(F))}catch(e){}metAJour(x)}}
    /* la rubrique ne montre que les écrans qui attendent vraiment : occupés, ou en retard depuis plus de douze secondes. Un écran au calme se met à jour
       en quelques secondes, et celui qu'on vient de recharger disparaît de lui-même : inutile de les afficher le temps d'un éclair */
    const M=L.filter(x=>!(t-(partis.get(x.e.id)||0)<30e3)&&(occupe(x.e)||t-tard.get(x.e.id)>12e3));
    const k=JSON.stringify(M.map(x=>[x.e.id,Tl.nomDe(x),x.e.ve?1:0,occupe(x.e)]));if(k===sig)return;sig=k;s.hidden=!M.length;
    carte.replaceChildren(...M.map(x=>{const d=el('div','un'),p=el('p'),o=occupe(x.e);p.append(el('b','',Tl.nomDe(x)),' : pas à jour. Il manque à cet écran les dernières nouveautés du site.');
      d.append(p,el('p','aide',o?(x.e.ve?'Il se mettra à jour tout seul dès qu’il sera au calme (plus de jeu ni de musique dessus).':'Un jeu ou de la musique tourne dessus : à toi de choisir le moment.')+' Sa page se recharge en quelques secondes ; la musique jouée par cet écran peut s’interrompre.':'Il se met à jour dans un instant.'),
        bouton('Mettre à jour maintenant',()=>metAJour(x),'vif'));return d}))}
  Tl.peints.push(peint);
  /* la télécommande elle-même : au retour sur la page, et de loin en loin */
  const libre=()=>!document.querySelector('dialog[open]')&&!/^(text|search|number|range)$/.test((document.activeElement&&document.activeElement.type)||'');
  const moi=()=>verifie().then(b=>{if(b)retard=true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)moi()});
  setInterval(()=>{if(part||document.hidden)return;if(retard){if(libre()&&T()-dernier()>ENTRE){part=true;marque();dit('La télécommande se met à jour…');setTimeout(()=>location.reload(),900)}return}if(T()>prochain)moi()},5000);
  window.__maj={vu,verifie:()=>{tV=0;return moi()},get retard(){return retard},get part(){return part}}}

if(window.ENSEMBLE)ecran(window.ENSEMBLE);else if(window.TELE)tele(window.TELE);else document.addEventListener('tele-prete',()=>tele(window.TELE),{once:true});
})();
