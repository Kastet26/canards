/* La baguette magique, sur la télécommande de l'hôte : distribuer ou ranger les baguettes, tout arrêter, montrer les gestes, et régler ce qu'elles ont le droit de faire.
   La liste des sorts vient de lib/baguette.js. Les ordres sont décrits en tête de ensemble/baguette.js.
   Ce fichier s'ajoute à tele.js (TELE) sans rien y changer : il pose sa rubrique après « Minuit partout ». */
(()=>{
const va=()=>{const T=window.TELE,B=window.BAGUETTE;if(!T||!B||document.getElementById('sBag'))return;const{el,bouton,dit}=T,RANG=['salon','tele','tout','mur','sol'],RYTHMES=[[3,'Sans attendre'],[30,'30 s'],[120,'2 min']];
  const st=el('style');st.textContent=`#bagEtat{display:flex;flex-direction:column;gap:10px}#bagEtat b{display:block;font:800 21px/1.15 "Bricolage",sans-serif;font-stretch:84%}#bagEtat span{display:block;margin-top:3px;color:#d8c9cf;font-size:15.5px}
#bagStop{width:100%;min-height:60px;font-size:20px;font-weight:800}#bagPlus{display:flex;flex-direction:column;gap:10px;padding-top:4px;border-top:1px solid #ffffff1f}`;document.head.append(st);
  const DODO={jeu:'Elles dorment pendant le jeu.',minuit:'Elles dorment autour de minuit.',alerte:'Elles dorment pendant l’alerte.',bouton:'Elles dorment : quelqu’un a appuyé sur le bouton interdit.',oscars:'Elles dorment pendant la cérémonie.',qr:'Elles dorment tant que le QR code est affiché.',pilote:'Elles dorment pendant l’annonce du pilote automatique.'};
  const s=el('section'),carte=el('div','carte'),aide=el('p','aide','Les invités ouvrent « Ma baguette magique » sur leur téléphone et l’agitent : un geste éteint, un autre passe tout au vert, un troisième casse l’écran. Tout se répare seul en dix secondes.');s.id='sBag';s.hidden=true;
  const bascule=(texte,f)=>{const l=el('label','bascule'),c=el('input');c.type='checkbox';c.onchange=f;l.append(c,el('span','',texte));return[l,c]},
    [lOn,cOn]=bascule('Des baguettes pour les invités',()=>regle({on:cOn.checked?1:0},cOn.checked?'Les baguettes sont distribuées.':'Les baguettes sont rangées.')),
    [lLum,cLum]=bascule('Les lampes obéissent aussi',()=>regle({lampes:cLum.checked?1:0}));
  const haut=el('div'),hT=el('div'),hB=el('b'),hS=el('span'),bStop=bouton('Tout arrêter maintenant',()=>{T.tous({c:'baguette',x:1});dit('Tout s’arrête, la lumière revient.')},'rouge');haut.id='bagEtat';bStop.id='bagStop';hT.append(hB,hS);haut.append(hT,bStop);
  const plus=el('div'),bLecon=bouton('Montrer les gestes sur les écrans',()=>{const on=!V.some(x=>x.e.bg&&x.e.bg.le);if(!V.length)return dit('Aucun écran ne répond.');T.tous({c:'baguette',le:on?1:0});dit(on?'Les six gestes sont à l’écran pour une minute.':'Les gestes sont retirés.')}),
    lQui=el('div','ligne'),lRy=el('div','ligne'),lEs=el('div','ligne');plus.id='bagPlus';lQui.append(el('span','','Les sorts permis'));lRy.append(el('span','','Repos entre deux grands sorts'));lEs.append(el('span','','Essayer d’ici'));
  const bQui=B.ORDRE.map(i=>{const b=bouton(B.SORTS[i].nom,()=>{const r=reglages(),sans=r.sans.includes(i)?r.sans.filter(k=>k!==i):[...r.sans,i];if(sans.length>=B.ORDRE.length)return dit('Garde au moins un sort.');regle({sans})},'pt');lQui.append(b);return[i,b]}),
    bRy=RYTHMES.map(([n,t])=>{const b=bouton(t,()=>regle({rythme:n}),'pt');lRy.append(b);return[n,b]}),
    COURT={casse:'Casser l’écran',nuit:'Éteindre',lumiere:'Rallumer',lierre:'Tout au vert',envers:'À l’envers',givre:'Geler'};
  for(const i of B.ORDRE)lEs.append(bouton(COURT[i]||B.SORTS[i].nom,()=>{const x=cible();if(!x)return dit('Aucun écran ne répond.');if(x.e.bg.d)return dit(DODO[x.e.bg.d]||'Les baguettes sont rangées.');T.tous({c:'baguette',essai:i});dit(B.SORTS[i].nom+' !')},'pt'));
  plus.append(bLecon,lEs,lQui,lRy,lLum);carte.append(lOn,aide,haut,plus);s.append(el('h2','','La baguette magique'),carte);
  const apres=document.getElementById('sMi')||document.getElementById('sAl')||document.getElementById('sMus');if(apres)apres.after(s);else document.querySelector('main').prepend(s);

  let V=[],loc=null;
  const cible=()=>V.filter(x=>x.e.r&&x.e.bg).sort((a,b)=>RANG.indexOf(a.e.r)-RANG.indexOf(b.e.r)||(a.e.id<b.e.id?-1:1))[0],
    /* le réglage le plus récent parmi les écrans ; ce qu'on vient de toucher ici garde la main quatre secondes */
    reglages=()=>{if(loc&&Date.now()-loc.t<4000)return loc.r;let r=null;for(const x of V)if(x.e.bg&&(!r||(+x.e.bg.q||0)>(+r.q||0)))r=x.e.bg;return{on:r?r.on:1,lampes:r?r.lampes:1,rythme:r?r.rythme:3,sans:r&&Array.isArray(r.sans)?r.sans:[]}};
  function regle(o,mot){if(!V.length){peint(V);return dit('Aucun écran ne répond.')}const r={...reglages(),...o,q:Date.now()};loc={r,t:Date.now()};T.tous({c:'baguette',on:r.on,lampes:r.lampes,rythme:r.rythme,sans:r.sans,q:r.q});if(mot)dit(mot);peint(V)}
  function peint(L){V=L;s.hidden=!V.some(x=>x.e.bg);if(s.hidden)return;const r=reglages(),x=cible(),g=x&&x.e.bg,c=(V.find(y=>y.e.bg&&y.e.bg.c)||{e:{bg:{}}}).e.bg.c,n=g?g.n|0:0;
    haut.hidden=plus.hidden=!r.on;const D=c&&B.SORTS[c.s],q=c&&Array.isArray(c.qui)?c.qui.join(' et '):'';
    hB.textContent=D?D.nom+' !'+(q?' Par '+q+'.':''):n?n+(n>1?' baguettes en main':' baguette en main'):'Aucune baguette en main';
    hS.textContent=D?D.effet+', encore '+Math.max(1,c.r)+' s.':g&&g.d&&g.d!=='range'?DODO[g.d]||'':n?'Elles sont prêtes.':'Chaque invité la trouve dans les applis de la soirée, sur son téléphone.';bStop.hidden=!D&&!V.some(y=>y.e.bg&&y.e.bg.le);
    bLecon.textContent=V.some(y=>y.e.bg&&y.e.bg.le)?'Retirer les gestes des écrans':'Montrer les gestes sur les écrans';
    if(document.activeElement!==cOn)cOn.checked=!!r.on;if(document.activeElement!==cLum)cLum.checked=!!r.lampes;
    for(const[i,b]of bQui)b.setAttribute('aria-pressed',String(!r.sans.includes(i)));for(const[m,b]of bRy)b.setAttribute('aria-pressed',String(m===r.rythme))}
  T.peints.push(peint)};
if(window.TELE)va();else document.addEventListener('tele-prete',va,{once:true});
})();
