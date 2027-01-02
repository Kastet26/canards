/* Geogame, la page des lumières : elle règle le programme du PC fixe (lumieres/programme/) par la liaison chiffrée de lib/lumieres.js.
   Trois vues : cet écran n'est pas relié (vNeuf), le programme ne répond pas (vAbsent), tout marche (vMarche).
   L'état du programme arrive toutes les secondes ou toutes les quatre secondes ; chaque bloc n'est redessiné que si ce qui le concerne a changé. */
(()=>{
const $=i=>document.getElementById(i),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},
  bouton=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b},pl=(n,m)=>n+' '+m+(n>1?'s':'');
let E=null,vue='',depuis=Date.now(),essai='',inv=null,touche=0;
const H={e:'repos',ponts:[],mot:'',ip:''};

function note(t,souci){const n=$('note');n.textContent=t;n.classList.toggle('souci',!!souci);n.hidden=false;clearTimeout(note.t);note.t=setTimeout(()=>{n.hidden=true},souci?7000:3200)}
async function demande(q,plus,attente){const r=await LUM.demande(q,plus,attente);if(!r)note('Le programme ne répond pas. Est-il toujours ouvert sur le PC fixe ?',true);else if(!r.ok&&r.souci)note(r.souci,true);return r}
function qr(elt,texte){try{const q=qrcode(0,'M');q.addData(texte);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+='M'+x+' '+y+'h1v1h-1z';
  elt.innerHTML='<svg viewBox="-2 -2 '+(n+4)+' '+(n+4)+'" shape-rendering="crispEdges" role="img" aria-label="QR code de liaison"><rect x="-2" y="-2" width="'+(n+4)+'" height="'+(n+4)+'" fill="#fff"/><path d="'+d+'" fill="#111"/></svg>'}catch(e){elt.textContent=''}}

/* ---------- quelle vue ? ---------- */
function montre(v){if(v===vue)return;vue=v;for(const s of['vNeuf','vAbsent','vMarche'])$(s).hidden=s!==v;$('cDiag').hidden=v==='vNeuf'}
function pastille(etat,texte){const p=$('pastille');p.dataset.etat=etat;p.lastChild.textContent=texte}
function tic(){
  if(!LUM.reliee){montre('vNeuf');pastille('absent','Cet écran n’est pas relié');return}
  if(LUM.vivant){if(vue!=='vMarche'){montre('vMarche');LUM.regarde()}pastille('marche','Programme en marche');return}
  const tard=Date.now()-depuis>9000;montre('vAbsent');pastille(tard?'absent':'attente',tard?'Programme introuvable':'Recherche du programme…');
  $('absTitre').textContent=tard?'Le programme des lumières ne répond pas':'Recherche du programme…';
  $('absMot').textContent=tard?'Il tourne sur le PC fixe. Tant qu’il est fermé, les lampes ne suivent pas les jeux.':'Un instant.';$('absAide').hidden=!tard}
LUM.suis('presence',p=>{if(!p)depuis=0;tic()});
LUM.suis('etat',e=>{E=e;peint()});
if(LUM.reliee)LUM.demarre();
setInterval(tic,1000);tic();

/* ---------- le nom des jeux, lu à l'accueil ---------- */
let titres=null;
function titre(j){if(!j)return'';if(j==='menu')return'l’accueil de GeoBoum perso';if(j==='lumieres')return'cette page';if(j==='soiree')return'toi, pour la soirée';
  if(!titres){titres={};fetch(LUM.RACINE+'menu.html').then(r=>r.ok?r.text():'').then(t=>{for(const a of new DOMParser().parseFromString(t,'text/html').querySelectorAll('a.jeu')){
    const h=a.getAttribute('href')||'',k=h==='./'?'canards':h.replace(/\/$/,'').replace('/?jeu=','?');titres[k]=(a.querySelector('h2')?.textContent||'').trim()}peint()}).catch(()=>{})}
  return titres[j]||titres[j.split('?')[0]]||''}

/* ---------- la scène ---------- */
function scene(){const C=E.confort,M=E.m,act=E.lampes.filter(l=>l.actif);$('actif').checked=!!C.actif;let t,m;
  if(!C.actif){t='Lumières de la fête coupées';m='Les lampes gardent leur état habituel. Rallume l’interrupteur pour qu’elles suivent de nouveau les jeux.'}
  else if(!act.length){t='Aucune lampe choisie';m='Relie ton pont Hue ou tes ampoules Tuya, puis choisis les lampes de la fête.'}
  else if(M.tenu&&M.amb){const q=titre(M.j);t='Ambiance « '+M.amb+' »';m=(q?'Demandée par '+q+'. ':'')+(M.bpm?'En rythme : '+M.bpm+' battements par minute.':'')}
  else if(M.tenu){t='Entre deux jeux';m='Les lampes gardent leur couleur quelques secondes, puis reprennent leur état d’avant.'}
  else{t='Les lampes sont au repos';m='Elles s’animeront dès qu’un écran de GeoBoum perso jouera : le juke-box, un jeu, ou un essai plus bas.'}
  $('sceneTitre').textContent=t;$('sceneMot').textContent=m;
  const O=$('orbes'),k=act.map(l=>l.id+l.nom).join('|');if(O.dataset.k!==k){O.dataset.k=k;O.replaceChildren(...act.map(l=>{const o=el('div','orbe');o.dataset.id=l.id;o.append(el('i'),el('span','',l.nom));return o}))}
  for(const o of O.children){const c=M.tenu&&M.lampes[o.dataset.id];o.classList.toggle('repos',!c);if(c){o.style.setProperty('--c',c[0]);o.style.setProperty('--l',c[1])}}
  const S=[];if(E.decale)S.push('L’horloge d’un écran n’est pas à l’heure : ses messages sont ignorés. Règle la date et l’heure de cet appareil sur « automatique ».');
  if(E.hue.etat==='souci')S.push('Pont Hue : '+E.hue.souci+'.');$('alerte').hidden=!S.length;$('alerte').textContent=S.join(' ')}

/* ---------- les lampes, par pièce ---------- */
const GENRE={couleur:'Couleurs',blanc:'Blancs chauds et froids',variateur:'Clarté seule'};
async function choisit(c){touche=Date.now();for(const l of E.lampes)if(l.id in c)l.actif=c[l.id];peint(true);await demande('choix',{c})}
function lampes(force){const L=E.lampes,k=JSON.stringify(L),Z=$('lampes');if(!force&&Z.dataset.k===k)return points();if(!force&&Date.now()-touche<1500)return;Z.dataset.k=k;
  if(!L.length){Z.replaceChildren(el('p','vide','Aucune lampe pour l’instant. Relie ton pont Hue ou tes ampoules Tuya, juste en dessous.'));return}
  const P=new Map();for(const l of L){if(!P.has(l.piece))P.set(l.piece,[]);P.get(l.piece).push(l)}
  Z.replaceChildren(...[...P].map(([nom,T])=>{const d=el('section','piece'),h=el('header'),n=T.filter(l=>l.actif).length,tout=n===T.length;
    h.append(el('span','',nom+' · '+(n?pl(n,'lampe')+' sur '+T.length:pl(T.length,'lampe'))),bouton('lien',tout?'Tout retirer':'Tout choisir',()=>choisit(Object.fromEntries(T.map(l=>[l.id,!tout])))));d.append(h);
    for(const l of T){const r=el('div','lampe'),pt=el('i','pt'),nm=el('div','nom'),lab=el('label'),i=el('input'),g=el('span','glisse');pt.dataset.id=l.id;
      nm.append(el('b','',l.nom),el('small',l.souci?'souci':'',l.souci?'Souci : '+l.souci:(GENRE[l.genre]||'')+(l.marque==='tuya'?' · Tuya':'')));
      i.type='checkbox';i.checked=l.actif;i.setAttribute('aria-label',l.nom+' : lampe de la fête');i.onchange=()=>choisit({[l.id]:i.checked});lab.append(i,g);
      r.append(pt,nm,bouton('lien','Repérer',async e=>{e.target.disabled=true;const x=await demande('repere',{id:l.id});if(x&&x.ok)note('« '+l.nom+' » fait signe.');e.target.disabled=false}),lab);d.append(r)}
    return d}));points()}
function points(){const M=E.m;for(const p of $('lampes').querySelectorAll('.pt')){const c=M.tenu&&M.lampes[p.dataset.id];if(c&&c[1]>0)p.style.setProperty('--c',c[0]);else p.style.removeProperty('--c')}}

/* ---------- le pont Hue ---------- */
const MODELE={BSB001:'pont rond de première génération',BSB002:'pont carré',BSB003:'Bridge Pro'};
async function cherchePont(ip){H.e='cherche';H.mot='';hue(true);const r=await demande('hue-cherche',ip?{ip}:{},30e3);H.ponts=r&&r.ponts||[];H.e='liste';
  if(!H.ponts.length)H.mot=ip?'Aucun pont ne répond à cette adresse.':'Aucun pont trouvé tout seul. Le pont et ce PC sont-ils sur la même box ?';hue(true)}
async function reliePont(ip){H.e='bouton';H.ip=ip;H.fin=Date.now()+32e3;hue(true);
  const va=async()=>{if(H.e!=='bouton'||H.ip!==ip)return;const r=await LUM.demande('hue-relie',{ip},8e3);if(H.e!=='bouton')return;
    if(r&&r.ok){H.e='repos';H.mot='';note('Pont « '+r.nom+' » relié. Choisis maintenant les lampes de la fête.');return hue(true)}
    if(r&&!r.bouton){H.e='liste';H.mot=r.souci||'Le pont a refusé.';return hue(true)}
    if(Date.now()>H.fin){H.e='liste';H.mot='Je n’ai pas vu l’appui sur le bouton. Réessaie.';return hue(true)}
    hue(true);setTimeout(va,1800)};va()}
function hue(force){const h=E.hue,Z=$('hue'),k=JSON.stringify([h,H.e,H.ponts,H.mot]);if(!force&&Z.dataset.k===k)return;Z.dataset.k=k;const X=[];
  if(h.etat!=='absent'){const n=E.lampes.filter(l=>l.marque==='hue').length;
    X.push(el('p',h.etat==='souci'?'souci':'',h.etat==='souci'?'Souci avec « '+(h.nom||'le pont')+' » : '+h.souci+'.':'✓ « '+(h.nom||'Pont Hue')+' » est relié'+(MODELE[h.modele]?' ('+MODELE[h.modele]+')':'')+' : '+pl(n,'lampe')+'.'));
    const l=el('div','ligne');l.style.marginTop='14px';l.append(bouton('bouton autre','Relire les lampes',async()=>{const r=await demande('lampes');if(r&&r.ok)note('Liste des lampes relue.')}),
      bouton('lien','Oublier ce pont',e=>{if(e.target.dataset.sur){demande('hue-oublie');H.e='repos'}else{e.target.dataset.sur=1;e.target.textContent='Clique encore pour confirmer'}}));X.push(l)}
  else if(H.e==='cherche')X.push(el('p','mot','Recherche du pont sur le réseau de la maison…'));
  else if(H.e==='bouton'){X.push(el('p','','Appuie maintenant sur le gros bouton rond, au centre du pont.'),el('p','mot','J’attends l’appui… encore '+Math.max(0,Math.ceil((H.fin-Date.now())/1000))+' s'),
    bouton('lien','Annuler',()=>{H.e='liste';hue(true)}))}
  else{if(H.e==='repos')X.push(el('p','','Aucun pont relié.'));
    for(const p of H.e==='liste'?H.ponts:[]){const l=el('div','ligne'),t=el('span','','« '+p.nom+' » ('+(MODELE[p.modele]||p.modele)+')');t.style.flex='1';l.style.margin='10px 0';
      l.append(t,p.v2?bouton('bouton','Relier ce pont',()=>reliePont(p.ip)):el('span','souci','non pris en charge'));X.push(l)}
    if(H.mot)X.push(el('p','mot souci',H.mot));
    const l=el('div','ligne');l.style.marginTop='14px';l.append(bouton(H.e==='liste'&&H.ponts.length?'bouton autre':'bouton',H.e==='liste'?'Chercher encore':'Chercher mon pont',()=>cherchePont()));X.push(l);
    if(H.e==='liste'){const f=el('form','ligne'),i=el('input');i.placeholder='Adresse IP du pont, par exemple 192.168.1.20';i.setAttribute('aria-label','Adresse IP du pont');i.inputMode='decimal';f.style.marginTop='12px';
      f.append(i,Object.assign(el('button','bouton autre','Essayer cette adresse'),{type:'submit'}));f.onsubmit=e=>{e.preventDefault();const v=i.value.trim();if(/^\d{1,3}(\.\d{1,3}){3}(:\d+)?$/.test(v))cherchePont(v);else note('Une adresse IP ressemble à 192.168.1.20',true)};
      X.push(f,el('p','petit','L’adresse se lit dans l’appli Hue : Réglages, Mon pont Hue (ou Ponts), puis le « i ».'))}}
  Z.replaceChildren(...X)}

/* ---------- les lampes Tuya ---------- */
function tuya(force){const t=E.tuya,T=E.lampes.filter(l=>l.marque==='tuya'),Z=$('tuya'),k=JSON.stringify([t,T,tuya.mot]);if(!force&&Z.dataset.k===k)return;Z.dataset.k=k;const X=[];
  if(!t.n)X.push(el('p','','Aucune lampe Tuya reliée. Il faut, une seule fois, deux codes de la plateforme Tuya.'));
  else{const perdues=T.filter(l=>l.souci).length;X.push(el('p','','✓ '+pl(T.length,'lampe')+' Tuya '+(T.length>1?'reliées':'reliée')+(t.n>T.length?' (les autres appareils du compte ne sont pas des lampes)':'')+'.'));
    if(perdues)X.push(el('p','souci',pl(perdues,'lampe')+' ne '+(perdues>1?'répondent':'répond')+' pas : allumée au mur ? Appli Smart Life fermée sur les téléphones ?'));
    if(t.cherche)X.push(el('p','petit','Recherche des lampes dans toute la maison, jusqu’à deux minutes…'));
    const muettes=T.filter(l=>!l.actif).length;if(muettes===T.length&&muettes)X.push(el('p','souci','Aucune n’est choisie pour la fête : coche-les dans « Les lampes de la fête », plus haut.'));
    const l=el('div','ligne');l.style.marginTop='14px';l.append(bouton('bouton autre','Rechercher à nouveau',async e=>{e.target.disabled=true;e.target.textContent='Recherche, 10 secondes…';const r=await demande('tuya-cherche',{},40e3);if(r&&r.ok)note(r.cherche?'Certaines manquent encore : la recherche continue toute seule.':'Recherche terminée.');tuya(true)}),
      bouton('lien','Oublier les lampes Tuya',e=>{if(e.target.dataset.sur)demande('tuya-oublie');else{e.target.dataset.sur=1;e.target.textContent='Clique encore pour confirmer'}}));X.push(l);
    X.push(el('p','petit','Pendant la soirée, ferme l’appli Smart Life sur les téléphones : une lampe n’écoute qu’un appareil à la fois.'))}
  if(tuya.mot)X.push(el('p','mot souci',tuya.mot));Z.replaceChildren(...X);
  $('tuyaDirect').hidden=!T.length;$('tuyaListe').replaceChildren(...T.map(l=>{const lab=el('label','inter'),i=el('input'),s=el('span');i.type='checkbox';i.checked=!!l.direct;s.append(el('b','',l.nom),el('small','','Pilotage simple, sans fondu'));
    i.onchange=()=>demande('tuya-direct',{id:l.id,direct:i.checked});lab.append(i,el('span','glisse'),s);return lab}))}
$('fTuya').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button'),id=$('tId').value.trim(),secret=$('tSecret').value.trim();if(!id||!secret)return note('Recopie les deux codes du projet Tuya.',true);
  b.disabled=true;b.textContent='Lecture du compte, puis recherche des lampes (20 secondes)…';tuya.mot='';const r=await LUM.demande('tuya-cles',{region:$('tRegion').value,id,secret},60e3);b.disabled=false;b.textContent='Récupérer mes lampes';
  if(r&&r.ok){$('tId').value=$('tSecret').value='';$('tuyaAide').open=false;const n=r.appareils.filter(a=>a.genre).length,vus=r.appareils.filter(a=>a.genre&&a.ip).length;
    note(n?pl(n,'lampe')+' Tuya, dont '+vus+' sur le réseau. Choisis celles de la fête, plus haut.':'Le compte ne contient aucune lampe.',!n)}
  else tuya.mot=r?r.souci||'Tuya a refusé.':'Le programme ne répond pas.';if(E)tuya(true)};

/* ---------- le confort ---------- */
function confort(){if(Date.now()-touche<1500)return;const C=E.confort;for(const k of['calme','musique','noir','vif'])$(k).checked=!!C[k];if(document.activeElement!==$('intensite')){$('intensite').value=Math.round(C.intensite*100);$('intVal').textContent=Math.round(C.intensite*100)+' %'}}
for(const k of['actif','calme','musique','noir','vif'])$(k).onchange=async e=>{const v=e.target.checked;touche=Date.now()+20e3; // l'état encore en route ne défait pas le choix : on attend la réponse du programme
  if(E){E.confort[k]=v;scene()}await demande('confort',{[k]:v});if(E)E.confort[k]=v;touche=Date.now()};
/* un programme d'avant la version 1.1 ne connaît pas le mode vif : l'interrupteur se décocherait tout seul. On le dit, et on dit quoi faire. */
const VIF=$('vifMot').textContent,versions=new Map();
function version(){const vieux=parseFloat(E.v)<VERSION_PROGRAMME,t=Date.now();versions.set(E.v,t);for(const[v,d]of versions)if(t-d>15e3)versions.delete(v);const deux=versions.size>1;
  $('maj').hidden=!vieux&&!deux;$('majTitre').textContent=deux?'Deux versions du programme tournent en même temps':'Le programme du PC fixe est à mettre à jour';
  $('majMot').textContent=deux?'Elles se contredisent, et les réglages sautent. Ferme toutes les fenêtres noires dont le titre finit par « les lumieres », puis relance seulement la nouvelle. Si tu ne l’as pas encore :':'Il tourne encore dans une ancienne version ('+E.v+') : '+('vif'in E.confort?'la nouvelle retrouve et pilote mieux les lampes Smart Life.':'le mode vif et les ambiances qui tiennent page fermée ne marchent pas avec elle.');
  const sait='vif'in E.confort;$('vif').disabled=!sait;$('vifMot').textContent=sait?VIF:'Demande la nouvelle version du programme : marche à suivre en haut de cette page.'}
$('intensite').oninput=e=>{touche=Date.now();$('intVal').textContent=e.target.value+' %';clearTimeout(confort.t);confort.t=setTimeout(()=>demande('confort',{intensite:e.target.value/100}),250)};

/* ---------- l'écoute de la musique ---------- */
function son(){const s=E.son;for(const b of $('source').children)b.setAttribute('aria-checked',b.dataset.s===s.source);$('force').style.width=(s.etat==='ecoute'?Math.round(Math.min(1,s.force)*100):0)+'%';const m=$('sonMot');m.className='mot'+(s.etat==='panne'?' souci':'');
  m.textContent=s.source==='aucun'?'Le programme n’écoute rien : les couleurs dérivent doucement, sans suivre le rythme.':s.etat==='panne'?'Écoute impossible ('+s.detail+'). Les couleurs dérivent doucement en attendant.'
    :s.etat==='ecoute'?(s.detail||'À l’écoute')+(s.bpm?' · en rythme, '+s.bpm+' battements par minute':s.force>.05?' · pas de rythme net pour l’instant':' · silence'):'Mise en route de l’écoute…'}
$('source').onclick=e=>{const s=e.target.dataset.s;if(s){if(E){E.son.source=s;son()}demande('son',{source:s})}};

/* ---------- les ambiances de la soirée : lancées à la main, tenues par le programme jusqu'à « Automatique » ---------- */
const SOIREE=[['Ça impressionne',['chenillard','artifice','comete','incendie','unisson','club']],['Ça bouge',['fete','arcenciel','tropiques','bonbon','galaxie','aurore','plateau']],['En rythme avec la musique',['disco','danse','neon','boite','latino','champagne']],
    ['Tranquille',['diner','coucher','cheminee','ocean','prairie','or','slow','manoir','nuit','cinema','banquise','lave','suspense']]],
  NOMS={chenillard:'Chenillard',artifice:'Feu d’artifice',comete:'Comète',incendie:'Incendie',unisson:'À l’unisson',club:'Club',fete:'Fête',arcenciel:'Arc-en-ciel',tropiques:'Tropiques',bonbon:'Bonbon',galaxie:'Galaxie',aurore:'Aurore boréale',plateau:'Plateau télé',disco:'Disco',danse:'Piste de danse',neon:'Néon',boite:'Boîte de nuit',latino:'Latino',
    champagne:'Champagne',diner:'Dîner',coucher:'Coucher de soleil',cheminee:'Feu de cheminée',ocean:'Océan',prairie:'Prairie',or:'Or',slow:'Slow',manoir:'Manoir',nuit:'Nuit',cinema:'Cinéma',banquise:'Banquise',lave:'Lave',suspense:'Suspense'};
const recent=()=>E&&parseFloat(E.v)>=1.1;
$('ambiances').replaceChildren(...SOIREE.flatMap(([titre,L])=>{const d=el('div','pastilles');d.append(...L.map(n=>{const b=bouton('',NOMS[n]||n,()=>essaie(n)),i=el('i'),c=LUM.AMBIANCES[n].c;b.dataset.n=n;b.setAttribute('aria-pressed','false');
  i.style.setProperty('--g','conic-gradient('+[...c,c[0]].join(',')+')');b.prepend(i);return b}));return[el('p','groupe',titre),d]}));
/* un programme d'avant la version 1.1 ne sait pas tenir une ambiance : c'est alors cette page qui la demande, tant qu'elle reste ouverte */
async function essaie(n){if(n&&E&&!E.lampes.some(l=>l.actif))note('Choisis d’abord au moins une lampe, plus haut.',true);essai=n;marque();
  if(recent()){touche=Date.now();E.main=n;const r=await demande('ambiance',{a:n?{n,...LUM.AMBIANCES[n]}:null});if(r&&r.ok&&n)note('Ambiance « '+(NOMS[n]||n)+' » lancée.')}
  else if(n)LUM.ambiance(n,3);else LUM.auto()}
function marque(){for(const b of $('ambiances').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.n===essai);$('finEssai').hidden=!essai}
function ambiances(){if(recent()&&Date.now()-touche>1500&&(E.main||'')!==essai){essai=E.main||'';marque()}
  $('motAmb').textContent=recent()?'Lance une ambiance : elle passe devant les jeux et tient jusqu’à ce que tu en changes, même cette page fermée. « Automatique » laisse de nouveau les jeux et la musique décider.':'Une ambiance tient tant que cette page reste ouverte.'}
$('finEssai').onclick=()=>essaie('');
for(const b of document.querySelectorAll('[data-signe]'))b.onclick=()=>{if(E&&!E.lampes.some(l=>l.actif))return note('Choisis d’abord au moins une lampe.',true);if(E&&E.m.tenu)LUM.signe(b.dataset.signe);else{essaie('fete');setTimeout(()=>LUM.signe(b.dataset.signe),2500)}};

/* ---------- relier un autre écran, oublier celui-ci ---------- */
$('invite').onclick=async()=>{if(inv){inv.ferme();inv=null;$('liaison').hidden=true;$('invite').textContent='Afficher un code';return}
  $('invite').disabled=true;inv=await LUM.invite();$('invite').disabled=false;if(!inv)return;$('invite').textContent='Masquer le code';$('leCode').textContent=inv.code;qr($('qr'),LUM.lien());$('motLier').textContent='';$('liaison').hidden=false;
  inv.surFait=()=>{$('motLier').className='mot bon';$('motLier').textContent='Un écran vient d’être relié.';note('Un écran vient d’être relié.')}};
for(const i of['oublie1','oublie2'])$(i).onclick=e=>{if(!e.target.dataset.sur){e.target.dataset.sur=1;e.target.textContent='Clique encore pour confirmer';return}LUM.oublie();location.reload()};
$('fCode').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button'),m=$('motCode');b.disabled=true;m.className='mot';m.textContent='Recherche du PC fixe…';
  const ok=await LUM.rejoint($('code').value).catch(()=>false);b.disabled=false;if(ok){m.className='mot bon';m.textContent='Écran relié !';setTimeout(()=>location.reload(),600)}
  else{m.className='mot souci';m.textContent='Code inconnu ou expiré. Vérifie-le sur le PC fixe (dix caractères).'}};

/* ---------- le diagnostic : ce que voit cet écran, puis ce qu'a vu passer le programme ---------- */
const VERSION_PROGRAMME=1.2;
async function diagnostic(){const T=$('diagTexte'),L=['GEOGAME, LES LUMIÈRES : DIAGNOSTIC du '+new Date().toLocaleString('fr-FR'),'','CET ÉCRAN',...LUM.diagnostic(),'navigateur : '+navigator.userAgent.replace(/^Mozilla\/5\.0 /,'').slice(0,110),'','LE PROGRAMME'];
  T.value=L.join('\n')+'\n(question posée au programme…)';const r=await LUM.demande('diagnostic',{},9000);
  if(!r)L.push('Le programme n’a pas répondu.');else if(!r.resume)L.push('Ce programme est trop ancien pour répondre : télécharge la nouvelle version.');else L.push(...r.resume,'','SON JOURNAL (les plus récentes en bas)',...r.journal);
  T.value=L.join('\n');T.scrollTop=0}
$('diagOuvre').onclick=()=>{const d=$('diag');d.hidden=!d.hidden;if(!d.hidden)diagnostic()};
$('diagRelit').onclick=diagnostic;
$('diagCopie').onclick=async()=>{const T=$('diagTexte');try{await navigator.clipboard.writeText(T.value)}catch(e){T.select();document.execCommand('copy')}note('Diagnostic copié : colle-le dans ton message à Claude.')};

function peint(force){if(!E)return;version();scene();lampes(force);hue();tuya();confort();son();ambiances()}
})();
