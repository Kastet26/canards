/* Le pilote automatique de la soirée, côté télécommande (chargé par m.html après tele.js).
   L'hôte règle la soirée (heures, invités, ambiance, rendez-vous fixes), relit le programme composé par pilote-prog.js, le retouche, puis le
   confie à un écran : le « chef », de préférence l'écran du salon, qui reste allumé (pilote.js). Ensuite la télécommande ne fait que lire
   l'état que le chef publie (pil) et lui envoyer des ordres {c:'pilote',f:…} : maintenant, plus, autre, passe, pause, reprend, finis,
   prolonge, pret, pasencore, stop. Elle peut s'endormir ou se fermer : la soirée continue sans elle.
   Rangé dans le téléphone (geogame_pilote_tele) : les réglages, le programme en préparation, et de quoi reprendre le pilote sur un autre
   écran si celui qui le tenait s'éteint. */
(async()=>{
const PP=window.PILOTE_PROG,$=i=>document.getElementById(i);if(!PP||!$('sPil')||!window.REGIE||!window.APPLIS)return;
for(let i=0;i<200&&!window.__tele;i++)await new Promise(f=>setTimeout(f,150));const T=window.__tele;if(!T)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},bouton=(nom,f,c)=>{const b=el('button','b'+(c?' '+c:''),nom);b.type='button';b.onclick=f;return b};
const MIN=60e3,SOIREE=APPLIS.soiree,CLE='geogame_pilote_tele',hm=PP.hm,ROLE={salon:'l’écran du salon',tele:'la télé',sol:'le vidéoprojecteur',tout:'l’écran en plus'};
const lis=()=>{try{const o=JSON.parse(localStorage.getItem(CLE));return o&&o.s===SOIREE?o:{s:SOIREE}}catch(e){return{s:SOIREE}}};let M=lis();const range=()=>{try{localStorage.setItem(CLE,JSON.stringify(M))}catch(e){}};
let CAT=[];const carte=h=>CAT.find(c=>c.h===h),NOMS={[PP.MINUIT]:'Le compte à rebours de minuit',[PP.OSCARS]:'La cérémonie des Oscars'},nomDe=h=>NOMS[h]||(carte(h)||{}).t||'Un jeu';
const pret=REGIE.catalogue().then(L=>{CAT=L.filter(c=>!c.deco);sig=''});
const mmss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},dans=t=>{const m=Math.round((t-Date.now())/MIN);return m<=0?'tout de suite':m<60?'dans '+m+' min':'dans '+Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const duree=m=>m>=60?Math.floor(m/60)+' h'+(m%60?' '+String(Math.round(m%60)).padStart(2,'0'):''):Math.round(m)+' min';

{const s=document.createElement('style');s.textContent=`
#pil{display:flex;flex-direction:column;gap:12px}
#pil .gros{font:800 21px/1.15 "Bricolage",sans-serif;font-stretch:84%}#pil .gros small{display:block;margin-top:4px;font:600 15.5px/1.3 "Bricolage",sans-serif;color:#d8c9cf;font-stretch:100%}
#pil .suite{color:#d8c9cf;font-size:15.5px}#pil .suite b{color:#fbf6ee}
#pil .alerte{padding:10px 14px;border-radius:14px;background:#4a2a1a}
#pil .branche{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:16px;background:#ffd23f;color:#1d1418}#pil .branche b{font:800 20px/1.15 "Bricolage",sans-serif;font-stretch:84%}#pil .branche .b{background:#1d1418;color:#fbf6ee}#pil .branche .b.cl{background:#1d141826;color:#1d1418}
#pil .vote{padding:10px 14px;border-radius:14px;background:#33232c;font-size:15px}#pil .vote b{color:#ffd23f}
#pil .ligne .b{flex:1 1 30%}
dialog.pg{height:100dvh;border-radius:0}dialog.pg>div{min-height:100%;gap:16px}
dialog.pg .haut{display:flex;align-items:center;gap:10px;position:sticky;top:0;z-index:2;margin:-20px -16px 0;padding:14px 16px 10px;background:#231820}dialog.pg .haut h3{flex:1}
.pch{display:flex;gap:10px}.pch label{flex:1;display:flex;flex-direction:column;gap:5px;font-size:14.5px;color:#c9b9c0}
.pch input,.pl input,.pl select{width:100%;min-height:50px;padding:0 12px;border-radius:14px;border:2px solid #5a4551;background:#1d1418;color:#fbf6ee;font:700 19px "Bricolage",sans-serif;color-scheme:dark}
.pl{display:flex;flex-direction:column;gap:6px;font-size:14.5px;color:#c9b9c0}
.pn{display:flex;align-items:center;gap:12px}.pn span{flex:1}.pn b{min-width:2ch;text-align:center;font:800 26px/1 "Bricolage",sans-serif;font-variant-numeric:tabular-nums}.pn .b{width:52px;font-size:24px}
.pbloc{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:18px;background:#2b1e25}
#pAmb .b{flex:1}
.pfil{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.pfil li{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;padding:10px 12px;border-radius:16px;background:#2b1e25}
.pfil li>time{grid-row:span 3;min-width:3.1em;white-space:nowrap;font:800 19px/1.2 "Bricolage",sans-serif;font-variant-numeric:tabular-nums;color:#ffd23f}
.pfil li>b{font:800 18px/1.2 "Bricolage",sans-serif;font-stretch:88%}.pfil li>small{color:#c9b9c0;font-size:14px}
.pfil li>.ligne{grid-column:2;margin-top:6px}.pfil li>.ligne .b{min-height:40px;padding:4px 12px;font-size:14.5px;border-radius:11px}
.pfil li.fixe{background:#3a2a1c}.pfil li.sol{box-shadow:inset 4px 0 0 #5fb7d3}.pfil li.passe{opacity:.5}.pfil li.cours{box-shadow:inset 0 0 0 2px #ffd23f}
.pfil li .et{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:99px;background:#463440;color:#ffd23f;font:700 12.5px/1.5 "Bricolage",sans-serif;vertical-align:2px}
.poutils .b{flex:1 1 30%}
.pbas{position:sticky;bottom:0;display:flex;flex-direction:column;gap:8px;margin:auto -16px 0;padding:12px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(#23182000,#231820 18px)}
#pil .alerte,.pnote{font-size:15px;color:#ffd9b8}
#pAutreL{display:flex;flex-direction:column;gap:8px}#pAutreL .b{justify-content:space-between;text-align:left;gap:12px}#pAutreL .b small{flex:none;color:#c9b9c0;font-size:13.5px;text-align:right}
`;document.head.append(s)}

/* ---------- ce que disent les écrans ---------- */
const vifs=()=>[...T.ecrans.values()].filter(T.vif),ecranDe=id=>T.ecrans.get(id);
/* le chef : l'écran qui publie un programme en route */
const chef=()=>vifs().filter(x=>x.e.pil&&x.e.pil.on).sort((a,b)=>b.e.q-a.e.q)[0]||null;
/* à qui confier le programme : l'écran du salon d'abord (il reste allumé), sinon un écran en plus, sinon l'écran des jeux */
const candidat=sauf=>{const L=vifs().filter(x=>x.e.id!==sauf);return L.find(x=>x.e.r==='salon')||L.find(x=>x.e.r==='tout')||L.find(x=>x.e.r==='tele')||L.find(x=>x.e.r==='sol')||null};
const spotify=()=>{const L=vifs().filter(x=>x.e.r==='tele'||x.e.r==='sol'||x.e.r==='tout');return L.length?(L.some(x=>x.e.spo)?1:0):-1};
const deS=a=>({id:a[0],k:a[1],t:a[2],d:a[3],...(a[1]==='bascule'?{vers:a[4]}:a[4]?{h:a[4]}:{}),e:a[5],...(a[6]?{l:a[6]}:{}),...(a[7]&1?{vo:1}:{}),...(a[7]&2?{elu:1}:{}),...(a[7]&4?{rem:1}:{}),...(a[8]?{rai:a[8]}:{})});
const ordre=(o,x)=>{x=x||chef();if(!x){T.dit('Le pilote ne répond pas.');return false}T.ordre(x.e.id,{c:'pilote',...o});return true};

/* ---------- les réglages ---------- */
const dlg=(id,c)=>{const d=el('dialog',c||'');d.id=id;const i=el('div');d.append(i);document.body.append(d);return i};
const DR=dlg('pReg','pg'),DP=dlg('pProg','pg'),DA=dlg('pAutre','pg');
const champ=(nom,type,id)=>{const l=el('label','',nom),i=el('input');i.type=type;i.id=id;l.append(i);return l},coche=(nom,id)=>{const l=el('label','bascule'),i=el('input');i.type='checkbox';i.id=id;l.append(i,el('span','',nom));return l};
{const haut=el('div','haut');haut.append(el('h3','','Ta soirée'),bouton('Fermer',()=>$('pReg').close(),'pt'));
  const h=el('div','pch');h.append(champ('Elle commence à','time','pDeb'),champ('Elle finit à','time','pFin'));
  const n=el('div','pn');n.append(el('span','','Nombre d’invités, toi compris'),bouton('−',()=>nb(-1),'pt'),el('b'),bouton('+',()=>nb(1),'pt'));n.querySelector('b').id='pN';
  const amb=el('div','pbloc'),la=el('div','ligne');la.id='pAmb';PP.AMB.forEach((a,i)=>{const b=bouton(a.nom,()=>{R.amb=i;remplit()},'pt');b.dataset.a=i;la.append(b)});const mot=el('p','aide');mot.id='pAmbMot';amb.append(el('p','aide','L’ambiance'),la,mot);
  const rv=el('div','pbloc'),rh=el('div','pch');rh.id='pRepasH';rh.append(champ('de','time','pRDe'),champ('à','time','pRA'));const oh=el('div','pch');oh.id='pOscH';oh.append(champ('à (vide : 45 minutes avant la fin)','time','pOH'));
  rv.append(el('p','aide','Les rendez-vous fixes'),coche('Un repas, sans aucun jeu','pRepas'),rh,coche('Le compte à rebours de minuit','pMinuit'),coche('La cérémonie des Oscars','pOsc'),oh);
  const sol=el('div','pbloc'),ls=el('label','pl','Les jeux au sol (vidéoprojecteur)'),se=el('select');se.id='pSol';for(const[v,t]of[['auto','Au meilleur moment'],['repas','Juste après le repas'],['minuit','Après minuit'],['milieu','Au milieu de la soirée'],['non','Pas de jeu au sol ce soir']]){const o=el('option','',t);o.value=v;se.append(o)}ls.append(se);
  sol.append(ls,el('p','aide','Ton portable envoie son image sur la télé ou sur le vidéoprojecteur, pas les deux : les jeux au sol sont regroupés. Le pilote te prévient quand il faut changer le branchement, et compte ce temps dans le programme.'));
  const div=el('div','pbloc'),ms=el('p','aide');ms.id='pSpoMot';const lh=el('label','pl','Ton prénom, pour te prévenir sur les écrans (facultatif)'),ih=el('input');ih.type='text';ih.id='pHote';ih.maxLength=12;ih.autocomplete='off';lh.append(ih);
  div.append(coche('Les invités votent entre trois jeux pendant les pauses','pVote'),coche('Jeux avec Spotify (blind test, statues musicales…)','pSpo'),ms,lh);
  const bas=el('div','pbas');bas.append(bouton('Composer le programme',()=>{releve();compose()},'vif'));
  DR.append(haut,h,n,amb,rv,sol,div,bas)}
let R=PP.regle(M.R),spoVu=-2;
function nb(d){R.n=Math.max(2,Math.min(40,R.n+d));$('pN').textContent=R.n}
function remplit(){$('pDeb').value=R.deb;$('pFin').value=R.fin;$('pN').textContent=R.n;for(const b of $('pAmb').children)b.setAttribute('aria-pressed',String(+b.dataset.a===R.amb));$('pAmbMot').textContent=PP.AMB[R.amb].mot;
  $('pRepas').checked=!!R.repas.on;$('pRDe').value=R.repas.de;$('pRA').value=R.repas.a;$('pRepasH').hidden=!R.repas.on;$('pMinuit').checked=!!R.minuit;$('pOsc').checked=!!R.osc.on;$('pOH').value=R.osc.h||'';$('pOscH').hidden=!R.osc.on;
  $('pSol').value=R.sol;$('pVote').checked=!!R.vote;$('pSpo').checked=!!R.spo;$('pHote').value=R.hote||'';
  $('pSpoMot').textContent=spoVu===1?'Spotify est relié sur l’écran des jeux.':spoVu===0?'Spotify n’est pas relié sur l’écran des jeux : sans lui, ces jeux ne démarrent pas. Relie-le sur le portable, dans GeoBoum perso (« Ma musique »).':'L’écran des jeux n’est pas allumé : impossible de savoir si Spotify y est relié.'}
function releve(){R=PP.regle({...R,deb:$('pDeb').value,fin:$('pFin').value,repas:{on:$('pRepas').checked?1:0,de:$('pRDe').value||R.repas.de,a:$('pRA').value||R.repas.a},minuit:$('pMinuit').checked?1:0,osc:{on:$('pOsc').checked?1:0,h:$('pOH').value||''},
    sol:$('pSol').value,vote:$('pVote').checked?1:0,spo:$('pSpo').checked?1:0,hote:$('pHote').value});M.R=R;range()}
$('pRepas').onchange=()=>{$('pRepasH').hidden=!$('pRepas').checked};$('pOsc').onchange=()=>{$('pOscH').hidden=!$('pOsc').checked};
function ouvreReglages(){R=PP.regle(M.R);spoVu=spotify();if(!M.R||!M.spoChoisi)R.spo=spoVu===1?1:0;remplit();$('pReg').showModal();$('pReg').scrollTop=0}
$('pSpo').onchange=()=>{M.spoChoisi=1};

/* ---------- le programme en préparation ---------- */
async function compose(graine,prochaine){await pret;if(!CAT.length)return T.dit('La liste des jeux ne se charge pas. Réessaie dans un instant.');
  /* deux écrans de jeu allumés en même temps (une télé ET un vidéoprojecteur) : pas de branchement à changer */
  R=PP.regle(M.R);const E=vifs();R.deux=E.some(x=>x.e.r==='tele')&&E.some(x=>x.e.r==='sol')?1:0;M.R=R;
  M.P=PP.compose(R,CAT,Date.now(),graine||((Math.random()*2**31)|0)+1,prochaine);M.P.prochaine=prochaine?1:0;M.tP=Date.now();range();$('pReg').close();ouvreProgramme()}
const LIEU=s=>s.l==='sol'?'Au sol':'À la télé';
function detail(s){const f=s.h&&PP.fiche(s.h),c=s.h&&carte(s.h);
  if(s.k==='jeu')return[LIEU(s),'environ '+duree(s.d),s.l==='sol'?'':c&&c.tel?'avec les téléphones':'sans téléphone',f&&f.spo?'Spotify':''].filter(Boolean).join(' · ');
  if(s.k==='arrivee')return'Photos, missions, juke-box : aucun jeu pendant '+duree(s.d);if(s.k==='repas')return'Aucun jeu jusqu’à '+hm(s.t+s.d*MIN);
  if(s.k==='bascule')return(s.vers==='sol'?'Le portable passe de la télé au vidéoprojecteur':'Le portable revient sur la télé')+' : '+duree(s.d)+' pour toi, les invités soufflent';
  if(s.k==='minuit')return'Minuit partout : tous les écrans et les téléphones comptent ensemble, puis le feu d’artifice';if(s.k==='oscars')return'Derniers votes, puis les enveloppes : environ '+duree(s.d);return''}
const titre=s=>s.k==='jeu'?nomDe(s.h):s.k==='arrivee'?'Les invités arrivent':s.k==='repas'?'À table':s.k==='bascule'?(s.vers==='sol'?'Tu branches le vidéoprojecteur':'Tu rebranches la télé'):s.k==='minuit'?NOMS[PP.MINUIT]:s.k==='oscars'?NOMS[PP.OSCARS]:'Fin de la soirée';
const PASSE={retard:'passé : plus le temps',hote:'retiré par toi',ecran:'passé : son écran ne répondait pas',pret:'passé : il n’était pas prêt',personne:'passé : personne ne l’a rejoint',passe:'trop tard',depart:'passé : il n’a pas démarré',ouvre:'passé : il ne s’est pas ouvert',ferme:'fermé avant de commencer',vide:'passée : aucun vote'};
function ligne(s,actions,vivant){const li=el('li',(s.k!=='jeu'?'fixe':'')+(s.l==='sol'&&s.k==='jeu'?' sol':'')+(s.e==='fait'||s.e==='saute'?' passe':'')+(s.e==='encours'||s.e==='annonce'?' cours':'')),b=el('b','',titre(s));
  li.append(el('time','',hm(s.t)),b);
  if(s.e==='saute')b.append(el('span','et',PASSE[s.rai]||'passé'));else if(s.e==='fait')b.append(el('span','et','fait'));else if(s.e==='encours')b.append(el('span','et','en cours'));else if(s.e==='annonce')b.append(el('span','et','annoncé'));
  else{if(s.elu)b.append(el('span','et','choisi par les invités'));else if(s.vo)b.append(el('span','et','vote'));if(s.rem&&vivant)b.append(el('span','et','remplaçant'))}
  const d=detail(s);if(d&&s.e!=='saute')li.append(el('small','',d));if(actions&&actions.length){const l=el('div','ligne');l.append(...actions);li.append(l)}return li}
function ouvreProgramme(){const P=M.P;if(!P)return;const T0=Date.now();if(T0>P.fin){delete M.P;range();return ouvreReglages()}
  const jeux=P.S.filter(s=>s.k==='jeu'),haut=el('div','haut');haut.append(el('h3','','Le programme'),bouton('Fermer',()=>$('pProg').close(),'pt'));
  const intro=el('p','aide','De '+hm(P.deb)+' à '+hm(P.fin)+' · '+jeux.length+(jeux.length>1?' jeux':' jeu')+' · '+R.n+' invités · ambiance '+PP.AMB[P.R.amb].nom.toLowerCase()),L=el('ol','pfil');
  for(const s of P.S)L.append(ligne(s,s.k==='jeu'?[bouton('Changer',()=>ouvreAutres(s)),bouton('Retirer',()=>{P.S.splice(P.S.indexOf(s),1);if(!P.S.some(x=>x.k==='jeu'&&x.l==='sol'))P.S=P.S.filter(x=>x.k!=='bascule');range();ouvreProgramme()})]:[]));
  const notes=[...P.avis];if(P.deb<=T0&&!P.prochaine&&T0-P.deb>10*MIN)notes.unshift('Il est '+hm(T0)+' : la soirée est comptée comme commencée, le programme part de maintenant.');
  const bas=el('div','pbas'),l=el('div','ligne poutils');l.append(bouton('Mélanger',()=>compose(0,P.prochaine),'pt'),bouton('Réglages',()=>{$('pProg').close();ouvreReglages()},'pt'));
  if(P.deb<=T0&&!P.prochaine)l.append(bouton('C’est pour demain',()=>compose(P.graine,1),'pt'));
  const c=candidat(),go=bouton(c?'Lancer le pilote':'Aucun écran ne répond',()=>lance(),'vif');go.disabled=!c||!jeux.length;
  bas.append(go,el('p','aide',c?'Tenu par '+ROLE[c.e.r]+' : laisse-le allumé. Ce téléphone, lui, peut s’éteindre.':'Allume d’abord « Les écrans de la soirée » sur l’écran du salon.'));
  DP.replaceChildren(haut,intro,l,...notes.map(t=>el('p','pnote',t)),L,bas);if(!$('pProg').open){$('pProg').showModal();$('pProg').scrollTop=0}}
/* un autre jeu pour ce créneau : ceux du même endroit, qui ne sont pas déjà au programme */
function ouvreAutres(s,vivantP){const P=vivantP||M.P,pris=new Set(P.S.filter(x=>x.k==='jeu'&&x.e!=='saute'&&x.e!=='fait'&&x!==s).map(x=>x.h)),place=PP.placeDe(P,s),L=[];
  for(const h in PP.FICHES){const f=PP.fiche(h),c=carte(h);if(!c||h===s.h||pris.has(h)||(f.l!==s.l&&f.l!=='deux')||f.mn>P.R.n)continue;L.push([f,c])}
  L.sort((a,b)=>(a[0].d>place+1)-(b[0].d>place+1)||a[1].t.localeCompare(b[1].t,'fr'));
  const haut=el('div','haut');haut.append(el('h3','','À la place de « '+nomDe(s.h)+' »'),bouton('Fermer',()=>$('pAutre').close(),'pt'));const B=el('div');B.id='pAutreL';
  for(const[f,c]of L){const b=el('button','b');b.type='button';b.append(el('span','',c.t),el('small','',[duree(f.d),f.spo?(P.R.spo?'Spotify':'Spotify pas relié'):'',f.d>place+1?'plus long : la suite sera décalée':''].filter(Boolean).join(' · ')));
    b.onclick=()=>{$('pAutre').close();if(vivantP){if(ordre({f:'autre',id:s.id,h:f.h}))T.dit('« '+c.t+' » remplace « '+nomDe(s.h)+' ».')}
      else{s.h=f.h;s.d=f.d;s.choisi=1;if(f.dur)s.dur=1;else delete s.dur;delete s.vo;PP.recale(P,Math.min(Date.now(),P.deb),false);
        /* un jeu plus long pousse les suivants : celui qui ne tient plus avant le prochain rendez-vous sort du programme, et on le dit */
        const sortis=P.S.filter(x=>x.e==='saute');P.S=P.S.filter(x=>x.e!=='saute');range();ouvreProgramme();if(sortis.length)T.dit('Faute de place, '+sortis.map(x=>'« '+nomDe(x.h)+' »').join(' et ')+(sortis.length>1?' sortent':' sort')+' du programme.',6)}};B.append(b)}
  if(!L.length)B.append(el('p','aide','Aucun autre jeu pour ce créneau.'));DA.replaceChildren(haut,el('p','aide',LIEU(s)+', à '+hm(s.t)+'.'),B);$('pAutre').showModal();$('pAutre').scrollTop=0}
async function lance(){const P=M.P,c=candidat();if(!P||!c)return;if(chef()&&!confirme('Un programme tourne déjà : le remplacer ?'))return;
  T.ordre(c.e.id,{c:'pilote',f:'prog',P:{deb:P.deb,fin:P.fin,graine:P.graine,R:P.R,S:P.S.map(s=>({id:s.id,k:s.k,t:s.t,d:s.d,...(s.h?{h:s.h}:{}),...(s.l?{l:s.l}:{}),...(s.vo?{vo:1}:{}),...(s.dur?{dur:1}:{}),...(s.choisi?{choisi:1}:{}),...(s.vers?{vers:s.vers}:{})})),...(P.essai?{essai:P.essai}:{})}});
  M.cours={chef:c.e.id,r:c.e.r,deb:P.deb,fin:P.fin,graine:P.graine,R:P.R,t:Date.now()};range();$('pProg').close();T.dit('Le programme part sur '+ROLE[c.e.r]+'…');
  for(let i=0;i<40;i++){await new Promise(f=>setTimeout(f,250));if(chef()){delete M.P;range();sig='';peint();return T.dit('Le pilote est lancé. Laisse '+ROLE[c.e.r]+' allumé.',5)}}
  T.dit('L’écran n’a pas pris le programme. Recharge sa page puis réessaie.',6)}
const confirme=t=>{try{return window.confirm(t)}catch(e){return true}};

/* ---------- la rubrique de la télécommande ---------- */
let sig='',vuChef=0,vuDem='',vuAl=0,arme=0;const debut=Date.now();
function progVivant(pil){const S=pil.S.map(deS),P={deb:pil.deb,fin:pil.fin,graine:(M.cours&&M.cours.graine)||1,R:PP.regle({...(M.cours&&M.cours.R),n:pil.n,amb:pil.amb}),S};return P}
function ouvreVivant(){const x=chef();if(!x)return;const pil=x.e.pil,P=progVivant(pil),haut=el('div','haut'),L=el('ol','pfil'),cours=P.S.some(s=>s.e==='encours'&&s.k!=='repas'&&s.k!=='arrivee'&&s.k!=='bascule');
  haut.append(el('h3','','Le programme'),bouton('Fermer',()=>$('pProg').close(),'pt'));
  for(const s of P.S){const a=[];if(s.e==='prevu'||s.e==='annonce'){if(s.k==='jeu')a.push(bouton('Autre jeu',()=>{$('pProg').close();ouvreAutres(s,P)}));
      if(s.k==='jeu'||s.k==='oscars'){if(!cours)a.push(bouton('Maintenant',()=>{if(ordre({f:'maintenant',id:s.id})){$('pProg').close();T.dit('« '+titre(s)+' » est annoncé, départ dans vingt secondes.')}}));}
      if(s.k!=='fin'&&s.k!=='arrivee')a.push(bouton(s.k==='jeu'?'Passer':'Annuler',()=>{if(ordre({f:'passe',id:s.id})){$('pProg').close();T.dit('« '+titre(s)+' » est retiré du programme.')}}))}
    L.append(ligne(s,a,true))}
  DP.replaceChildren(haut,el('p','aide','De '+hm(P.deb)+' à '+hm(P.fin)+'. Les heures bougent toutes seules quand une partie dure plus ou moins que prévu.'),L);if(!$('pProg').open){$('pProg').showModal();const c=DP.querySelector('.cours');if(c)c.scrollIntoView({block:'center'});else $('pProg').scrollTop=0}}
const PHASE={ouvre:'il s’ouvre',fiche:'il se prépare',hall:'on attend les joueurs',jeu:'la partie est en cours',fin:'les résultats sont à l’écran'};
/* ce qui change à chaque seconde (comptes à rebours) est réécrit sur place : les boutons, eux, ne bougent pas sous le doigt */
let vivants=[];
function peint(){const x=chef(),T0=Date.now(),racine=$('pil');$('sPil').hidden=false;if(x)vuChef=T0;
  if(!x){const c=M.cours;
    /* le programme est allé au bout : l'écran qui le tenait le dit */
    if(c&&vifs().some(y=>y.e.pil&&!y.e.pil.on&&y.e.pil.deb===c.deb)){delete M.cours;delete M.vu;range()}
    const perdu=M.cours&&M.vu&&T0<M.cours.fin&&T0-M.cours.t>20e3&&T0-vuChef>15e3&&T0-debut>15e3,s=JSON.stringify(['vide',!!M.P,M.tP,!!perdu,(candidat()||{e:{}}).e.r]);if(s===sig)return;sig=s;vivants=[];const k=el('div','carte');
    if(perdu){const autre=candidat();k.append(el('p','gros','Le pilote ne répond plus'),el('p','aide','L’écran qui tenait le programme ('+ROLE[M.cours.r]+') est éteint, ou sa page est fermée. S’il revient, il reprend tout seul.'));
      const l=el('div','ligne');if(autre)l.append(bouton('Le reprendre sur '+ROLE[autre.e.r],()=>reprise(autre),'vif'));l.append(bouton('Abandonner ce programme',()=>{delete M.cours;delete M.vu;range();sig='';peint()}));k.append(l)}
    else if(M.P&&T0<M.P.fin){const n=M.P.S.filter(s=>s.k==='jeu').length,g=el('p','gros','Ton programme est prêt');g.append(el('small','','De '+hm(M.P.deb)+' à '+hm(M.P.fin)+' · '+n+(n>1?' jeux':' jeu')));
      const l=el('div','ligne');l.append(bouton('Le relire et le lancer',()=>ouvreProgramme(),'vif'),bouton('Réglages',()=>ouvreReglages()));k.append(g,l)}
    else{k.append(el('p','','Tu donnes l’heure, le nombre d’invités et l’ambiance : GeoBoum perso enchaîne tout seul les jeux, les pauses et la cérémonie.'),bouton('Préparer la soirée',()=>ouvreReglages(),'vif'))}
    racine.replaceChildren(k);return}
  const pil=x.e.pil,S=pil.S.map(deS),cours=pil.c?S.find(s=>s.id===pil.c):null,ann=S.find(s=>s.e==='annonce'),suiv=S.find(s=>(s.k==='jeu'||s.k==='minuit'||s.k==='oscars')&&s.e==='prevu'),pass=S.find(s=>s.e==='encours'&&(s.k==='repas'||s.k==='arrivee'||s.k==='bascule'));
  /* l'heure qu'il est sur l'écran du chef : son horloge peut ne pas être réglée comme celle du téléphone */
  const heure=()=>x.e.q+(Date.now()-x.vu),reste=t=>(t-heure())/1000,dansM=t=>{const m=Math.round(reste(t)/60);return m<=0?'tout de suite':m<60?'dans '+m+' min':'dans '+Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
  /* de quoi reprendre le programme ailleurs si cet écran s'éteint */
  if(!M.vu||T0-M.vu.t>10e3){M.vu={t:T0,S:pil.S,deb:pil.deb,fin:pil.fin};if(!M.cours||M.cours.chef!==x.e.id||M.cours.deb!==pil.deb)M.cours={graine:1,...(M.cours&&M.cours.deb===pil.deb?M.cours:{}),chef:x.e.id,r:x.e.r,deb:pil.deb,fin:pil.fin,R:PP.regle({...(M.cours&&M.cours.deb===pil.deb?M.cours.R:M.R),n:pil.n,amb:pil.amb}),t:M.cours&&M.cours.deb===pil.deb?M.cours.t:T0};M.cours.fin=pil.fin;range()}
  /* le téléphone vibre quand le pilote a besoin de l'hôte */
  if(pil.dem&&pil.dem.id!==vuDem){vuDem=pil.dem.id;try{navigator.vibrate&&navigator.vibrate([250,120,250,120,250])}catch(e){}}const al=pil.al||[];if(al.length&&al[al.length-1].t>vuAl){if(vuAl)try{navigator.vibrate&&navigator.vibrate(300)}catch(e){}vuAl=al[al.length-1].t}
  const s=JSON.stringify([pil.on,pil.pa,pil.S,pil.c,pil.ph,pil.nj,pil.vo&&[pil.vo.id,pil.vo.v,pil.vo.g],pil.dem,al.length,x.e.id,arme>T0]);if(s===sig){for(const f of vivants)f();return}sig=s;vivants=[];
  const k=el('div','carte'),tete=el('p','gros'),sous=t=>{const e=el('small','',t);tete.append(e);return e};
  if(pil.pa){tete.textContent='Le pilote est en pause';sous(cours?'« '+titre(cours)+' » continue, mais rien d’autre ne se lancera tant que tu ne reprends pas.':'Rien ne se lancera tant que tu ne reprends pas.')}
  else if(cours){tete.textContent='En ce moment : '+titre(cours);sous((cours.k==='jeu'?LIEU(cours)+' · ':'')+(PHASE[pil.ph]||'en cours')+(pil.nj>0?' · '+pil.nj+(pil.nj>1?' joueurs':' joueur'):''))}
  else if(ann){tete.textContent='Annoncé : '+titre(ann);const e=sous(''),f=()=>{e.textContent=(ann.k==='jeu'?LIEU(ann)+' · ':'')+'départ dans '+mmss(reste(ann.t))};f();vivants.push(f)}
  else if(pass){tete.textContent=pass.k==='repas'?'À table':pass.k==='arrivee'?'Les invités arrivent':titre(pass);sous(pass.k==='bascule'?'Les jeux reprennent dès que c’est branché':'Aucun jeu avant '+hm(pass.t+pass.d*MIN))}
  else if(suiv){tete.textContent='Tout est calme';sous('Les écrans montrent les applis de la soirée')}
  else tete.textContent='Le programme touche à sa fin';
  k.append(tete);
  if(pil.dem){const b=el('div','branche'),l=el('div','ligne'),v=pil.dem.vers==='sol',bs=S.find(s=>s.id===pil.dem.id);
    b.append(el('b','',v?'À toi : branche le vidéoprojecteur':'À toi : rebranche la télé'),el('span','',(v?'Passe le câble du portable de la télé au vidéoprojecteur. ':'Repasse le câble du portable du vidéoprojecteur à la télé. ')+'L’image suivra toute seule'+(bs?' à '+hm(bs.t+bs.d*MIN):'')+', ou dès que tu appuies sur « C’est prêt ».'));
    l.append(bouton('C’est prêt',()=>{if(ordre({f:'pret'}))T.dit(v?'L’image du portable passe au sol.':'L’image du portable revient sur la télé.')}),bouton('Pas encore, + 5 min',()=>{if(ordre({f:'pasencore'}))T.dit('Cinq minutes de plus pour le branchement.')},'cl'));b.append(l);k.append(b)}
  for(const a of al.slice(-2))if(heure()-a.t<10*MIN)k.append(el('p','alerte',a.m));
  if(pil.vo){const v=pil.vo,p=el('p','vote'),t=document.createTextNode(''),f=()=>{t.textContent=v.c.map((h,i)=>nomDe(h)+' '+(v.v[i]||0)).join(' · ')+(v.g>=0?'':' · encore '+mmss(v.dans-(Date.now()-x.vu)/1000))};p.append(el('b','',v.g>=0?'Les invités ont choisi : ':'Vote des invités : '),t);f();vivants.push(f);k.append(p)}
  if(cours&&!pil.pa&&cours.k!=='minuit'){const l=el('div','ligne'),f=cours.h&&PP.fiche(cours.h);if(f&&f.dur)l.append(bouton('5 min de plus',()=>{if(ordre({f:'prolonge',m:5}))T.dit('Cinq minutes de plus.')}));
    l.append(bouton(arme>T0?'Appuie encore pour l’arrêter':'Terminer ce jeu',()=>{if(arme>Date.now()){arme=0;if(ordre({f:'finis'}))T.dit('Le jeu se ferme.')}else{arme=Date.now()+4000;setTimeout(()=>{sig='';peint()},4100)}sig='';peint()},arme>T0?'rouge':''));k.append(l)}
  const proch=ann||suiv;
  if(proch&&!pil.pa){if(cours||ann!==proch){const p=el('p','suite'),t=document.createTextNode(''),f=()=>{t.textContent=' à '+hm(proch.t)+' ('+dansM(proch.t)+')'+(proch.k==='jeu'?', '+LIEU(proch).toLowerCase():'')};p.append('Ensuite : ',el('b','',titre(proch)),t);f();vivants.push(f);k.append(p)}
    const l=el('div','ligne');if(!cours&&proch.k!=='minuit')l.append(bouton('Lancer maintenant',()=>{if(ordre({f:'maintenant',id:proch.id}))T.dit('« '+titre(proch)+' » est annoncé, départ dans vingt secondes.')},'vif'));
    if(proch.k!=='minuit')l.append(bouton('+ 10 min',()=>{if(ordre({f:'plus',id:proch.id,m:10}))T.dit('« '+titre(proch)+' » est repoussé de dix minutes.')}));
    if(proch.k==='jeu')l.append(bouton('Autre jeu',()=>ouvreAutres(proch,progVivant(pil))));l.append(bouton(proch.k==='jeu'?'Passer':'Annuler',()=>{if(ordre({f:'passe',id:proch.id}))T.dit('« '+titre(proch)+' » est retiré du programme.')}));k.append(l)}
  const bas=el('div','ligne');bas.append(pil.pa?bouton('Reprendre',()=>{if(ordre({f:'reprend'}))T.dit('Le pilote reprend.')},'vif'):bouton('Pause',()=>{if(ordre({f:'pause'}))T.dit('Le pilote est en pause : plus rien ne se lance tout seul.')}),bouton('Tout le programme',()=>ouvreVivant()),
    bouton('Arrêter le pilote',()=>{if(confirme('Arrêter le pilote automatique pour ce soir ?')&&ordre({f:'stop'})){delete M.cours;delete M.vu;range();T.dit('Le pilote est arrêté. Les écrans restent sur leurs applis.')}}));k.append(bas);
  k.append(el('p','aide','Tenu par '+ROLE[x.e.r]+' : laisse-le allumé. Chaque jeu est annoncé avant d’être lancé, puis les écrans reviennent aux applis.'));racine.replaceChildren(k)}
function reprise(x){const c=M.cours,v=M.vu;if(!c||!v)return;const S=v.S.map(deS);
  T.ordre(x.e.id,{c:'pilote',f:'reprise',P:{deb:v.deb,fin:v.fin,graine:c.graine||1,R:c.R,S:S.map(s=>({id:s.id,k:s.k,t:s.t,d:s.d,...(s.h?{h:s.h}:{}),...(s.l?{l:s.l}:{}),...(s.vo?{vo:1}:{}),...(s.vers?{vers:s.vers}:{})}))},etats:S.filter(s=>s.e==='fait'||s.e==='saute'||s.e==='encours').map(s=>[s.id,s.e==='encours'?'fait':s.e,s.rai||''])});
  M.cours={...c,chef:x.e.id,r:x.e.r,t:Date.now()};range();T.dit('Le programme reprend sur '+ROLE[x.e.r]+'…',5)}
setInterval(peint,500);peint();
window.__pilote={get M(){return M},compose,lance,chef,ordre,ouvreReglages,ouvreProgramme,set essai(o){if(M.P){M.P.essai=o;range()}}};
})();
