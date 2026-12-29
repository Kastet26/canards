/* Minuit partout, sur la télécommande de l'hôte : le rendez-vous de ce soir et son heure, la répétition générale, l'arrêt, le message à la place de
   « Bonne année ». Les ordres sont décrits en tête de ensemble/minuit.js. Ce fichier s'ajoute à tele.js (TELE) sans rien y changer : il pose sa
   rubrique après les alertes. Le téléphone de l'hôte suit aussi le compte à rebours : une pastille en haut, à toucher pour le voir en grand
   et tirer ses fusées. */
(()=>{
const va=()=>{const T=window.TELE,M=window.MINUIT;if(!T||!M||document.getElementById('sMi'))return;const{el,bouton,dit}=T,DUREES=[[180,'3 min'],[300,'5 min'],[600,'10 min']];
  const lis=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}},garde=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const st=el('style');st.textContent=`#miEtat b{display:block;font:800 21px/1.15 "Bricolage",sans-serif;font-stretch:84%}#miEtat span{display:block;margin-top:3px;color:#d8c9cf;font-size:15.5px}
#sMi input[type=time],#sMi input[type=text]{min-height:48px;padding:0 14px;border-radius:14px;border:2px solid #5a4551;background:#1d1418;color:inherit;font:inherit}
#sMi input[type=text]{width:100%}#sMi input[type=time]{font-weight:800;font-size:19px}
#sMi .b{width:100%}#sMi .ligne .b{width:auto}
#miPlus{display:flex;flex-direction:column;gap:10px;padding-top:4px;border-top:1px solid #ffffff1f}
#miPlus summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:700}#miPlus label{display:flex;flex-direction:column;gap:5px;font-size:14.5px;color:#c9b9c0}
#miSouci{color:#ffd23f}`;document.head.append(st);

  /* ---------- la rubrique ---------- */
  const s=el('section'),carte=el('div','carte'),etat=el('div'),eNom=el('b'),eQuoi=el('span'),bStop=bouton('Arrêter',arrete,'rouge'),
    lOn=el('label','bascule'),cOn=el('input'),lH=el('div','ligne'),iH=el('input'),bEssai=bouton('Répétition générale (2 min)',essai,'vif'),
    plus=el('details'),iMot=el('input'),iSous=el('input'),lDur=el('div','ligne'),aide=el('p','aide'),souci=el('p','aide');
  s.id='sMi';s.hidden=true;etat.id='miEtat';etat.append(eNom,eQuoi);plus.id='miPlus';souci.id='miSouci';souci.hidden=true;
  cOn.type='checkbox';lOn.append(cOn,el('span','','Minuit partout ce soir'));
  iH.type='time';iH.value=lis('mi_heure','00:00');iH.setAttribute('aria-label','Heure du rendez-vous');lH.append(el('span','','Le zéro tombe à'),iH);
  iMot.type=iSous.type='text';iMot.maxLength=34;iSous.maxLength=44;iMot.placeholder='Bonne année';iSous.placeholder='Meilleurs vœux à tous';iMot.autocomplete=iSous.autocomplete='off';
  const lMot=el('label','','Ton message à la place (un anniversaire, une annonce…)'),lSous=el('label','','Une deuxième ligne');lMot.append(iMot);lSous.append(iSous);
  lDur.append(el('span','','Le feu d’artifice dure'));const bDur=DUREES.map(([d,n])=>{const b=bouton(n,()=>regle({fin:d}),'pt');lDur.append(b);return[d,b]});
  plus.append(el('summary','','Personnaliser'),lMot,lSous,lDur);
  aide.textContent='À moins une, tous les écrans, les téléphones des invités, la musique et les lampes basculent ensemble. Dix, neuf, huit… puis le même feu d’artifice partout. Le 31 décembre, le rendez-vous de minuit se prend tout seul.';
  carte.append(etat,bStop,lOn,lH,bEssai,souci,plus,aide);s.append(el('h2','','Minuit partout'),carte);
  const apres=document.getElementById('sAl')||document.getElementById('sMus');if(apres)apres.after(s);else document.querySelector('main').prepend(s);

  /* ---------- ce que disent les écrans ---------- */
  let V=[],loc=null,memo=null;
  /* le réglage le plus récent parmi les écrans ; ce qu'on vient de toucher ici garde la main quatre secondes */
  const reglages=()=>{if(loc&&Date.now()-loc.t<4000)return loc.r;let r=null;for(const x of V)if(x.e.mi&&(!r||(+x.e.mi.q||0)>(+r.q||0)))r=x.e.mi;
    /* les écrans se taisent un instant (le réseau hoquette) : la télécommande garde ce qu'elle savait et continue de compter */
    if(r)memo=r;else r=memo||{};return{t0:+r.t0||0,non:+r.non||0,mot:String(r.mot||''),sous:String(r.sous||''),fin:+r.fin||300,es:+r.es||0,q:+r.q||0}};
  function regle(o,mot){if(!V.some(x=>x.e.mi)){peint(V);return dit('Aucun écran ne répond.')}const r={...reglages(),...o,q:Date.now()};loc={r,t:Date.now()};
    T.tous({c:'minuit',p:{t0:r.t0,non:r.non,mot:r.mot,sous:r.sous,fin:r.fin,es:r.es},q:r.q});if(mot)dit(mot,5);peint(V)}
  /* la prochaine fois qu'il sera cette heure-là */
  const prochaine=hm=>{const m=/^(\d\d):(\d\d)$/.exec(hm)||[0,0,0],T0=M.heure(),d=new Date(T0),t=new Date(d.getFullYear(),d.getMonth(),d.getDate(),+m[1],+m[2]).getTime();return t>T0+90e3?t:new Date(d.getFullYear(),d.getMonth(),d.getDate()+1,+m[1],+m[2]).getTime()};
  const hDe=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')},quand=t=>{const h=hDe(t);return h==='00:00'?'à minuit':'à '+h.replace(':',' h ').replace(' h 00',' h')};
  const duree=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' h '+String(m).padStart(2,'0'):m>=10?m+' min':M.mmss(s)};
  cOn.onchange=()=>{const r=reglages();if(cOn.checked){const t0=prochaine(iH.value);regle({t0,non:0},'Rendez-vous pris '+quand(t0)+', sur tous les écrans.')}else regle({t0:0,non:r.t0},'Pas de Minuit partout ce soir.')};
  iH.onchange=()=>{if(!/^\d\d:\d\d$/.test(iH.value))iH.value='00:00';garde('mi_heure',iH.value);const r=reglages();if(r.t0>M.heure()){const t0=prochaine(iH.value);regle({t0,non:0},'Rendez-vous déplacé '+quand(t0)+'.')}};
  iMot.onchange=()=>regle({mot:iMot.value.trim()},iMot.value.trim()?'Les écrans diront « '+iMot.value.trim()+' ».':'Les écrans diront le vœu habituel.');iSous.onchange=()=>regle({sous:iSous.value.trim()});
  function essai(){const r=reglages(),P=M.voulu(r,M.heure(),1);if(P&&(P.es||P.t0-M.heure()<(P.av+120)*1000))return dit(P.es?'Une répétition est déjà en cours.':'Le vrai compte à rebours est là : pas de répétition maintenant.');
    regle({es:Math.round(M.heure()+M.ES_AV*1000)},'Répétition lancée : zéro dans une minute et quart, sur tous les écrans.')}
  function arrete(){const r=reglages(),P=M.voulu(r,M.heure(),1);if(!P)return;if(P.es)regle({es:0},'La répétition est arrêtée.');else regle({t0:0,non:r.t0},P.t0>M.heure()?'Minuit partout est annulé pour ce soir.':'Retour à la soirée.')}

  function peint(L){V=L;const r=reglages();s.hidden=!memo;if(s.hidden)return;
    const T0=M.heure(),P=M.voulu(r,T0,1),x=P?(P.t0-T0)/1000:0,mots=P?M.textes(P):null,ph=P?M.phaseDe(P,x):'';
    if(!P){eNom.textContent='Aucun rendez-vous';eQuoi.textContent='Coche la case pour que toute la maison compte ensemble ce soir.'}
    else if(P.es){eNom.textContent='Répétition générale';eQuoi.textContent=x>0?'Zéro dans '+M.mmss(x)+' sur tous les écrans.':'Le feu d’artifice, encore '+M.mmss(P.fin+x)+'.'}
    else if(ph==='veille'){eNom.textContent='Rendez-vous '+quand(P.t0);eQuoi.textContent='Dans '+duree(x)+'. Les écrans l’annoncent huit minutes avant, tout bascule à moins une.'}
    else if(ph==='approche'){eNom.textContent=mots.approche;eQuoi.textContent='Encore '+M.mmss(x)+'. Une pastille le rappelle sur tous les écrans.'}
    else if(x>0){eNom.textContent='Dernière minute !';eQuoi.textContent='Zéro dans '+Math.ceil(x)+' s.'}
    else{eNom.textContent=mots.mot+(mots.an?' '+mots.an:'');eQuoi.textContent='Le feu d’artifice, encore '+M.mmss(P.fin+x)+'. Les invités tirent des fusées depuis leur téléphone.'}
    bStop.hidden=!P||ph==='veille';bStop.textContent=P&&P.es?'Arrêter la répétition':x>0?'Annuler pour ce soir':'Revenir à la soirée';
    bEssai.hidden=!!P&&ph!=='veille';
    if(document.activeElement!==cOn)cOn.checked=r.t0>T0-r.fin*1000;if(document.activeElement!==iH&&r.t0>T0)iH.value=hDe(r.t0);
    if(document.activeElement!==iMot)iMot.value=r.mot;if(document.activeElement!==iSous)iSous.value=r.sous;for(const[d,b]of bDur)b.setAttribute('aria-pressed',String(d===r.fin));
    /* ce qui manquerait le moment venu */
    const vifs=V.filter(y=>y.e.r),vieux=vifs.filter(y=>!y.e.mi).map(y=>T.nomDe(y)),S=[];
    if(!vifs.some(y=>y.e.mi&&y.e.son))S.push('Aucun écran n’a le son ouvert : clique une fois sur l’écran du salon.');
    if(vieux.length)S.push('Pas à jour : '+vieux.join(', ')+'. Le compte à rebours ne s’y affichera pas.');
    souci.hidden=!S.length||(!P&&!cOn.checked);souci.textContent=S.join(' ');
    /* le téléphone de l'hôte suit lui aussi ; ses fusées partent par la liaison des écrans */
    const pres=P&&P.t0-T0<12*3600e3?P:null;if(!pres){if(M.cours)M.plan(null);return}
    for(const y of V)if(y.e.mi&&+y.e.mi.h>0&&((y.e.mi.hq|0)>=2||y.e.mi.ch)&&Date.now()-y.vu<1500)M.pair(+y.e.mi.h+(Date.now()-y.vu),y.e.mi.hq|0);
    M.plan(pres,{mode:'tel',discret:true,plein:()=>false,tire(f){M.fusee(f);T.tous({c:'minuit',f})}})}
  T.peints.push(peint);setInterval(()=>{if(!s.hidden)peint(V)},1000);setTimeout(()=>M.synchro(),1200)};
if(window.TELE)va();else document.addEventListener('tele-prete',va,{once:true});
})();
