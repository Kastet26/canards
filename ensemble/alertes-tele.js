/* Les alertes surprises, sur la télécommande de l'hôte : le bouton « Alerte ! », le choix de l'alerte, l'arrêt, et les alertes au hasard pendant la soirée.
   La liste vient du catalogue de lib/alertes.js : une alerte ajoutée là-bas paraît ici toute seule. Les ordres sont décrits en tête de ensemble/alertes.js.
   Ce fichier s'ajoute à tele.js (TELE) sans rien y changer : il pose sa rubrique après « La musique ». */
(()=>{
const va=()=>{const T=window.TELE,A=window.ALERTES;if(!T||!A||document.getElementById('sAl'))return;const{el,bouton,dit}=T,RANG=['salon','tele','tout','mur','sol'],ECARTS=[[15,'15 min'],[30,'30 min'],[45,'45 min'],[60,'1 heure']];
  const st=el('style');st.textContent=`#bAlerte{width:100%;min-height:68px;font-size:24px;font-weight:800;font-stretch:84%;letter-spacing:.02em;box-shadow:inset 0 -4px 0 #0003}
#alCours b{display:block;font:800 21px/1.15 "Bricolage",sans-serif;font-stretch:84%}#alCours span{display:block;margin-top:3px;color:#d8c9cf;font-size:15.5px}
#alCours{display:flex;flex-direction:column;gap:12px}#alCours .ligne .b{flex:1 1 100%}
#alPlus{display:flex;flex-direction:column;gap:10px;padding-top:4px;border-top:1px solid #ffffff1f}
#alChoix>div{max-height:100dvh;overflow:auto}
#alListe{display:flex;flex-direction:column;gap:8px}
#alListe button{display:block;width:100%;padding:13px 16px;border-radius:16px;background:#2f212a;text-align:left;box-shadow:inset 0 0 0 1px #ffffff14}
#alListe button:active{transform:translateY(1px)}#alListe b{display:block;font:800 19px/1.2 "Bricolage",sans-serif}#alListe small{display:block;margin-top:3px;color:#c9b9c0;font-size:14.5px;line-height:1.3}
#alListe button.hasard{background:#c1272d}#alListe button.hasard small{color:#ffd9d9}`;document.head.append(st);

  /* ---------- la rubrique ---------- */
  const s=el('section'),carte=el('div','carte'),bAl=bouton('Alerte !',ouvre,'rouge'),aide=el('p','aide','Une consigne surprise s’affiche d’un coup sur tous les écrans et sur les téléphones des invités, avec le son et les lumières.'),
    enCours=el('div'),cNom=el('b'),cQuoi=el('span'),cTexte=el('div'),cLigne=el('div','ligne'),bSirene=bouton('Sirène de fin maintenant',()=>{const x=meneur();if(x){T.ordre(x.e.id,{c:'alerte',x:2});dit('La sirène de fin retentit.')}},'vif'),bStop=bouton('Arrêter l’alerte',()=>{const x=meneur();if(x){T.tous({c:'alerte',x:1,k:x.e.al.n});dit('L’alerte est arrêtée.')}},'rouge');
  s.id='sAl';s.hidden=true;bAl.id='bAlerte';enCours.id='alCours';enCours.hidden=true;cTexte.append(cNom,cQuoi);cLigne.append(bSirene,bStop);enCours.append(cTexte,cLigne);
  const bascule=(texte,f)=>{const l=el('label','bascule'),c=el('input');c.type='checkbox';c.onchange=f;l.append(c,el('span','',texte));return[l,c]},
    [lAuto,cAuto]=bascule('Des alertes au hasard pendant la soirée',()=>regle({auto:cAuto.checked?1:0},cAuto.checked?'Les alertes surprises sont en marche.':'Plus d’alerte au hasard.')),
    plus=el('div'),lEcart=el('div','ligne'),lQui=el('div','ligne'),
    [lZik,cZik]=bascule('Une musique pour danser quand le juke-box ne joue rien',()=>regle({zik:cZik.checked?1:0}));
  plus.id='alPlus';plus.hidden=true;lEcart.append(el('span','','Environ toutes les'));lQui.append(el('span','','Lesquelles'));
  const bEcart=ECARTS.map(([m,n])=>{const b=bouton(n,()=>regle({ecart:m}),'pt');lEcart.append(b);return[m,b]}),
    bQui=Object.keys(A.LISTE).map(i=>{const b=bouton(A.LISTE[i].nom,()=>{const r=reglages(),sans=r.sans.includes(i)?r.sans.filter(k=>k!==i):[...r.sans,i];if(sans.length>=bQui.length)return dit('Garde au moins une alerte.');regle({sans})},'pt');lQui.append(b);return[i,b]});
  plus.append(lEcart,lQui,el('p','aide','Jamais pendant un jeu, une annonce du pilote automatique ou la cérémonie des Oscars. Elles s’arrêtent d’elles-mêmes au bout de huit heures.'));
  carte.append(bAl,aide,enCours,lAuto,plus,lZik);s.append(el('h2','','Les alertes surprises'),carte);
  const apres=document.getElementById('sMus');if(apres)apres.after(s);else document.querySelector('main').prepend(s);

  /* ---------- le choix de l'alerte ---------- */
  const dlg=el('dialog'),dd=el('div'),haut=el('div','haut'),liste=el('div');dlg.id='alChoix';liste.id='alListe';
  haut.append(el('h3','','Quelle alerte ?'),bouton('Fermer',()=>dlg.close(),'pt'));dd.append(haut,liste);dlg.append(dd);document.body.append(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
  const choix=(i,nom,resume,c)=>{const b=el('button',c||'');b.type='button';b.append(el('b','',nom),el('small','',resume));b.onclick=()=>lance(i,nom);return b};
  liste.append(choix('','Au hasard','La surprise est aussi pour toi.','hasard'),...Object.keys(A.LISTE).map(i=>choix(i,A.LISTE[i].nom,A.LISTE[i].resume+' Durée\u00a0: '+A.LISTE[i].dure.replace(/ /g,'\u00a0')+'.')));

  /* ---------- ce que disent les écrans ---------- */
  let V=[],loc=null;
  const meneur=()=>V.find(x=>x.e.al&&x.e.al.m)||V.find(x=>x.e.al),
    cible=()=>[...V].filter(x=>x.e.r&&x.e.alr).sort((a,b)=>RANG.indexOf(a.e.r)-RANG.indexOf(b.e.r)||(a.e.id<b.e.id?-1:1))[0],
    /* le réglage le plus récent parmi les écrans ; ce qu'on vient de toucher ici garde la main quatre secondes */
    reglages=()=>{if(loc&&Date.now()-loc.t<4000)return loc.r;let r=null;for(const x of V)if(x.e.alr&&(!r||(+x.e.alr.q||0)>(+r.q||0)))r=x.e.alr;return{auto:0,ecart:30,zik:1,...r,sans:r&&Array.isArray(r.sans)?r.sans:[]}};
  function ouvre(){if(!cible())return dit('Aucun écran ne répond.');dlg.showModal()}
  function lance(i,nom){const x=cible();dlg.close();if(!x)return dit('Aucun écran ne répond.');if(meneur())return dit('Une alerte est déjà en cours.');T.ordre(x.e.id,{c:'alerte',i});
    /* un écran resté sur une ancienne version du site ne la montrera pas (maj.js le met à jour) */
    const vieux=V.filter(y=>y.e.r&&!y.e.alr).map(y=>T.nomDe(y));
    if(vieux.length)dit((i?'Alerte lancée : '+nom+'.':'Alerte surprise lancée !')+' Attention, pas à jour : '+vieux.join(', ')+'. Elle ne s’y affichera pas.',7);else dit(i?'Alerte lancée : '+nom+'.':'Alerte surprise lancée !')}
  function regle(o,mot){if(!V.length){peint(V);return dit('Aucun écran ne répond.')}const r={...reglages(),...o,q:Date.now()};loc={r,t:Date.now()};T.tous({c:'alertes',auto:r.auto,ecart:r.ecart,sans:r.sans,zik:r.zik,q:r.q});if(mot)dit(mot);peint(V)}
  const duree=r=>r>=60?Math.floor(r/60)+' min '+String(r%60).padStart(2,'0'):r+' s';
  function peint(L){V=L;s.hidden=!V.some(x=>x.e.alr);if(s.hidden)return;const m=meneur(),a=m&&m.e.al,r=reglages();
    bAl.hidden=aide.hidden=!!a;enCours.hidden=!a;
    if(a){const D=A.LISTE[a.i]||{nom:'Alerte'},veille=a.g==='veille';cNom.textContent=D.nom;
      cQuoi.textContent=veille?'En cours. La sirène de fin retentira dans '+duree(Math.max(1,Math.round(a.r-fin(a))))+'.':a.g==='gage'?'C’est la fin : le gage est à l’écran.':'En cours, encore '+duree(Math.max(1,a.r))+'.';
      bSirene.hidden=!a.ab}
    if(document.activeElement!==cAuto)cAuto.checked=!!r.auto;if(document.activeElement!==cZik)cZik.checked=r.zik!==0;plus.hidden=!r.auto;
    for(const[mn,b]of bEcart)b.setAttribute('aria-pressed',String(mn===r.ecart));for(const[i,b]of bQui)b.setAttribute('aria-pressed',String(!r.sans.includes(i)))}
  /* la durée de la fin d'une alerte (le gage), à retrancher de ce qui reste pour dire quand sonnera la sirène */
  const fin=a=>{const P=A.plan(a.i,a.p);return P?P.E[P.E.length-1].d:0};
  T.peints.push(peint)};
if(window.TELE)va();else document.addEventListener('tele-prete',va,{once:true});
})();
