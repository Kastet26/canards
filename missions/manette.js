/* Les missions secrètes sur le téléphone : le dossier de l'agent. Aucun compte, aucune installation.
   Le téléphone ne décide de rien : il demande au mur, qui répond à lui seul (sujet /r/<id>, chiffré avec la clé de la soirée).
   Une soirée dure des heures et le téléphone passe son temps verrouillé dans une poche, donc :
   - la dernière mission reçue est gardée (mi_moi) et s'affiche tout de suite quand on rouvre la page, même sans réseau ;
   - une demande (« réussie », « démasqué »…) est gardée (mi_file) et répétée jusqu'à la réponse du mur, même après une page fermée ;
   - la mission ne se lit que chemise ouverte, et la chemise se referme seule ;
   - tout ce qu'on touche souvent est en bas (#dock), et rien d'important ne part sur un seul appui de travers : on désigne, puis on confirme. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>Date.now();
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e},vib=p=>{try{navigator.vibrate&&navigator.userActivation?.hasBeenActive!==false&&navigator.vibrate(p)}catch(e){}};
/* les guillemets et les signes doubles ne se séparent jamais de leur mot */
const fr=t=>t.replace(/« /g,'«\u00a0').replace(/ ([»:!?;])/g,'\u00a0$1');
const met=(id,t)=>{const e=$(id);t=fr(t);if(e.textContent!==t)e.textContent=t},montre=(id,v)=>{const e=$(id);if(e.hidden===!!v)e.hidden=!v};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,H14=14*3600e3;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);if(!COULEURS[moi.c])moi.c=0;
let P=null,tP=0,E=null,tE=0,Li={ag:[],cl:[],jr:[]},vu=0,dedans=false,coffre=null,ouverte=false,tOuv=0,file=[],lu=+ls('mi_lu')||0;
try{const c=JSON.parse(ls('mi_moi')||'null');if(c&&c.code===code&&c.id===moi.id&&c.P&&now()-c.t<H14){P=c.P;tP=c.t}}catch(e){}
try{const f=JSON.parse(ls('mi_file')||'null');if(f&&f.code===code&&f.id===moi.id)file=f.l.filter(x=>now()-x.t<2*3600e3)}catch(e){}
const range=()=>ls('mi_moi',JSON.stringify({code,id:moi.id,P,t:tP})),rangeF=()=>ls('mi_file',JSON.stringify({code,id:moi.id,l:file}));
const pret=(window.APPLIS?APPLIS.coffre('missions'):Promise.resolve(null)).then(c=>{coffre=c},()=>{});
/* ce qui reste d'un délai que le mur a donné en secondes */
const reste=s=>Math.max(0,Math.ceil(s-(now()-tP)/1000)),mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),duree=s=>s>=60?Math.ceil(s/60)+' min':s+' s';
let tDit=0;const dit=(t,d=4.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};

/* ---------- accueil ---------- */
/* l'encre d'un rond de couleur : noire sur clair, blanche sur foncé */
const encre=k=>{const n=parseInt(k.slice(1),16);return(n>>16)*.3+(n>>8&255)*.59+(n&255)*.11>125?'#16130f':'#fff'},
  rond=(e,n,c)=>{const k=(COULEURS[c]||COULEURS[0])[1];e.style.setProperty('--c',k);e.style.setProperty('--ce',encre(k));const t=[...String(n||'?')][0].toUpperCase();if(e.textContent!==t)e.textContent=t;return e};
$('nom').value=moi.n;COULEURS.forEach(([n,k],i)=>{const b=el('button');b.style.setProperty('--c',k);b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;badge()};$('couleurs').append(b)});
function badge(){[...$('couleurs').children].forEach((b,i)=>{b.classList.toggle('choisi',i===moi.c);b.setAttribute('aria-pressed',String(i===moi.c))});$('badge').style.setProperty('--c',COULEURS[moi.c][1]);met('badgeN',$('nom').value.trim()||'…')}badge();
$('nom').oninput=()=>{met('pascode','');badge()};$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
function entre(){ls('cn_nom',moi.n);ls('cn_coul',moi.c);$('accueil').classList.remove('on');$('salle').classList.add('on');scrollTo(0,0);
  if(!dedans){dedans=true;try{window.APPLIS&&APPLIS.entree&&APPLIS.entree()}catch(e){}pret.then(()=>connecte(pref,0))}else coucou();peint();mesure()}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){met('pascode','Écris ton prénom : le mur en aura besoin si tu te fais piéger.');return $('nom').focus()}moi.n=n;$('nom').blur();entre()};
$('change').onclick=()=>{$('moiF').close();$('salle').classList.remove('on');$('accueil').classList.add('on');met('acP','Change ce que tu veux : ta mission et tes étoiles ne bougent pas.');met('go','C’est bon');montre('dock',false);badge();scrollTo(0,0)};
if(!code){met('pascode','Scanne le QR code des missions secrètes pour entrer.');$('go').disabled=true}

/* ---------- relais ---------- */
let client=null,ok=false;const rappels=new Map();
function connecte(i,essai){const R=listeRelais(),url=R[i%R.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/l',SUJET+code+'/r/'+moi.id],async(t,m)=>{if(c!==client||!m)return;
      if(t.endsWith('/e')){E=m;tE=vu=now();peint()}else if(t.endsWith('/l')){if(Array.isArray(m.ag)){Li=m;vu=now();peint()}}
      else{if(m.x){m=coffre?await coffre.lit(m.x):null;if(!m)return}recu(m)}},
    e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou();for(const x of file)x.e=0}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<R.length*4)connecte(i+1,essai+1)},8000)}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,nc:coffre?0:1,...m}),{qos:0})};
/* « je suis là », avec le numéro de ce que je sais déjà : le mur ne renvoie ma mission que si elle a changé */
const coucou=()=>{if(dedans&&document.visibilityState==='visible')publie('/j/',{v:P?P.v:0})};
function recu(m){vu=now();if(m.P&&m.P.p){if(P&&P.m&&(!m.P.m||m.P.m.n!==P.m.n))ferme();P=m.P;tP=now();range()}
  if(m.k){const i=file.findIndex(x=>x.k===m.k);if(i>=0){file.splice(i,1);rangeF()}const f=rappels.get(m.k);if(f){rappels.delete(m.k);f.fin(m)}}peint()}
/* une demande est gardée et répétée jusqu'à la réponse du mur */
function demande(m,fin){const k=Math.random().toString(36).slice(2,12);file.push({k,m,t:now(),e:0});rangeF();if(fin)rappels.set(k,{fin,t:now()});publie('/a/',{...m,k});file[file.length-1].e=now();return k}
setInterval(()=>{const T=now();for(const x of file)if(T-(x.e||0)>2500){x.e=T;publie('/a/',{...x.m,k:x.k})}
  for(const[k,f]of rappels)if(T-f.t>10000){rappels.delete(k);f.fin({err:'muet'})}
  if(ouverte&&T-tOuv>60000&&!$('qui').open)ferme();peint()},500);
setInterval(coucou,4000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'){ferme();return peint()}if(!dedans)return;if(!ok||now()-vu>15000)pret.then(()=>connecte(pref,0));else coucou();peint()});
addEventListener('pageshow',e=>{if(e.persisted&&dedans)pret.then(()=>connecte(pref,0))});

/* ---------- la chemise ---------- */
let tFerme=0;
function ouvre(){const M=P&&P.m;if(!M||ouverte)return;clearTimeout(tFerme);ouverte=true;tOuv=now();vib(15);if(lu!==M.n){lu=M.n;ls('mi_lu',lu);demande({t:'ouvre',mn:M.n})}ecritMission(M);$('chemise').classList.add('ouverte');peint();
  /* petit écran : si la feuille passe sous les boutons, on remonte la page jusqu'à elle */
  requestAnimationFrame(()=>{mesure();const h=innerHeight-derDock-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--applis-bas'))||0),r=$('chemise').getBoundingClientRect();if(r.bottom>h||r.top<0)scrollBy({top:r.top-38,behavior:'smooth'})})}
/* la feuille reste écrite le temps que le rabat retombe, puis le texte disparaît de la page */
function ferme(){if(!ouverte)return;ouverte=false;$('chemise').classList.remove('ouverte');clearTimeout(tFerme);tFerme=setTimeout(()=>{if(!ouverte){montre('feuille',false);$('texte').replaceChildren()}},520)}
const GENRE={dire:'Faire dire un mot',faire:'Faire faire',soi:'En solo',contact:'Trouver ton contact'},
  RAPPEL={dire:'C’est fait ? Dis ici qui s’est fait avoir.',faire:'Sans dire que c’est une mission, évidemment.',soi:'Personne ne doit comprendre que c’est une mission.',contact:'Dès que tu l’as trouvé, désigne-le ici.'},
  ERR={muet:'Le mur ne répond pas. Ta demande est gardée : elle partira dès qu’il revient.',vieux:'Cette mission n’est plus la tienne. Regarde ta chemise.',contact:'Ce n’est pas ton contact. Cherche encore !',qui:'Choisis quelqu’un d’autre que toi.',inconnu:'Le mur ne te connaît pas encore. Réessaie dans un instant.',fin:'Le dévoilement a déjà commencé.'};
const texte=M=>{if(M.ty==='contact'){const c=LISTES.CONTACTS[M.i]||['…','…'];return'Ton contact est dans la pièce. Glisse cette phrase dans la conversation, à plusieurs personnes s’il le faut : « '+c[0]+' » Ton contact, et lui seul, répondra : « '+c[1]+' »'}
  return LISTES.cat.get(M.k)?.t||'Cette mission s’est perdue en route. Touche « Une autre mission ».'};
/* ce qui est entre guillemets est surligné : c'est le mot, ou la phrase, qu'il faut retenir */
const surligne=t=>t.split(/(«[^»]*»)/).filter(Boolean).map(x=>x[0]==='«'?el('mark','',fr(x)):document.createTextNode(fr(x)));
let nIdee=Math.random()*20|0;
function ecritMission(M){const t=texte(M);met('genre',GENRE[M.ty]||'Mission');$('vaut').replaceChildren('Vaut ',el('b','','★'.repeat(M.e)));$('vaut').setAttribute('aria-label','Vaut '+M.e+' étoile'+(M.e>1?'s':''));$('texte').replaceChildren(...surligne(t));$('texte').classList.toggle('long',t.length>120);met('rappel',RAPPEL[M.ty]||'');
  montre('ideeT',false);$('bIdee').lastElementChild.textContent='Une idée ?';montre('feuille',true)}
$('ferme').onclick=ouvre;$('bOuvre').onclick=ouvre;$('refermer').onclick=()=>{ferme();peint()};$('chemise').addEventListener('pointerdown',()=>{tOuv=now()});$('dock').addEventListener('pointerdown',()=>{tOuv=now()});
$('bIdee').onclick=()=>{const M=P&&P.m,I=M&&LISTES.IDEES[M.ty];if(!I)return;met('ideeT',I[nIdee++%I.length]);montre('ideeT',true);$('bIdee').lastElementChild.textContent='Une autre idée';$('bIdee').parentNode.scrollIntoView({block:'nearest',behavior:'smooth'})};

/* ---------- désigner quelqu'un, puis confirmer ---------- */
let surChoix=null,choix;
/* o : {titre, p, oui : le bouton quand il n'y a personne à désigner, phrase(prénom) : le bouton une fois la personne désignée, sans : « Quelqu'un d'autre » proposé} */
function choisir(o,f){surChoix=f;choix=undefined;met('quiT',o.titre);met('quiP',o.p);const A=o.oui?[]:Li.ag.filter(a=>!P||a[0]!==P.pn),ok=$('quiOui');
  const B=A.map(([p,n,c])=>{const b=el('button');b.append(rond(el('i','rond'),n,c),el('span','',n));b.onclick=()=>prend(b,p,o.phrase(n));return b});
  if(o.sans){const b=el('button'),i=el('i','rond sans','?');b.append(i,el('span','','Un autre invité'));b.onclick=()=>prend(b,'*',o.phrase(''));B.push(b)}
  for(const b of B)b.setAttribute('aria-pressed','false');$('noms').replaceChildren(...B);montre('nomsB',!o.oui);
  if(!o.oui&&!B.length)met('quiP','Personne d’autre n’a encore rejoint les missions.');
  ok.disabled=!o.oui;ok.textContent=o.oui||'Touche un prénom';$('qui').showModal();$('nomsB').scrollTop=0}
function prend(b,v,t){choix=v;vib(10);for(const x of $('noms').children)x.setAttribute('aria-pressed',String(x===b));$('quiOui').disabled=false;$('quiOui').textContent=t}
const fini=v=>{$('qui').close();const f=surChoix;surChoix=null;if(f&&v!==undefined)f(v)};
$('quiOui').onclick=()=>fini(choix===undefined?0:choix);$('quiNon').onclick=()=>fini();
/* un appui à côté de la feuille la referme, comme le geste « retour » d'Android */
for(const i of['qui','moiF'])$(i).addEventListener('click',e=>{if(e.target===$(i))$(i).close()});$('qui').addEventListener('close',()=>{surChoix=null});

/* ---------- la réussite ---------- */
let fete=0,anim=0;
function bravo(t,e,p){met('bravoT',t);met('bravoE',e);met('bravoP',p);montre('bravo',true);vib([60,60,60,60,160]);clearTimeout(fete);fete=setTimeout(finBravo,7000);confettis()}
function finBravo(){clearTimeout(fete);cancelAnimationFrame(anim);montre('bravo',false)}$('bravo').onclick=finBravo;
function confettis(){cancelAnimationFrame(anim);const cv=$('confettis'),d=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight,x=cv.getContext('2d');cv.width=W*d;cv.height=H*d;if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const K=['#ffcf3a','#f6efdf','#ff6a4c','#8fbaff'],G=Array.from({length:90},()=>{const a=-Math.PI/2+(Math.random()-.5)*2.300,v=H*(.55+Math.random()*.75);return{x:W/2,y:H*.44,vx:Math.cos(a)*v*.7,vy:Math.sin(a)*v,r:Math.random()*6.300,w:(Math.random()-.5)*9,l:6+Math.random()*7,k:K[Math.random()*4|0],f:Math.random()*6}});let t0=0,tp=0;
  const pas=T=>{t0=t0||T;const t=(T-t0)/1000,dt=Math.min(.04,(T-(tp||T))/1000);tp=T;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);let reste=false;
    if(t>.3)for(const g of G){g.vy+=H*1.250*dt;g.vx*=1-1.300*dt;g.vy*=1-.9*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;g.r+=g.w*dt;if(g.y>H+20)continue;reste=true;x.save();x.translate(g.x,g.y);x.rotate(g.r);x.scale(1,Math.cos(t*5+g.f));x.fillStyle=g.k;x.fillRect(-g.l/2,-g.l/3,g.l,g.l*.66);x.restore()}
    if(reste||t<.4)anim=requestAnimationFrame(pas)};anim=requestAnimationFrame(pas)}

/* ---------- ce que l'agent demande ---------- */
function envoi(m,b){b.disabled=true;const M=P&&P.m;demande(m,r=>{b.disabled=false;
  if(r.ok){ferme();if(m.t==='reussi'||m.t==='contact')bravo(m.t==='contact'||M&&M.ty==='contact'?'Contact établi':'Mission accomplie','+'+r.e+' ★',(r.x?r.x+'. ':'')+'Le mur va l’annoncer, sans dire que c’est toi.');
    else if(m.t==='grille')dit('Démasqué ! Une nouvelle mission arrive dans une minute.',6);else if(m.t==='autre'){vib(40);dit('Nouvelle mission dans ta chemise.')}}
  else dit(r.err==='tot'?'Trop rapide pour être honnête ! Encore '+duree(r.s)+'.':r.err==='joker'?'Tu pourras changer de mission dans '+duree(r.s)+'.':ERR[r.err]||ERR.muet,6);peint()})}
$('bOk').onclick=()=>{const M=P&&P.m;if(!M)return;const s=reste(M.at);if(s)return dit('Trop rapide pour être honnête ! Encore '+duree(s)+'.');const c=LISTES.cat.get(M.k),v=x=>envoi({t:'reussi',mn:M.n,v:x},$('bOk'));
  if(M.ty==='contact')choisir({titre:'Qui est ton contact ?',p:'La personne qui t’a donné la bonne réponse.',phrase:n=>'C’est '+n},v);
  else if(c&&c.cb)choisir({titre:'Qui s’est fait avoir ?',p:'Le mur l’annoncera, sans dire que c’est toi.',sans:1,phrase:n=>n?n+' s’est fait avoir':'Un autre invité s’est fait avoir'},v);
  else choisir({titre:'Mission réussie ?',p:'Parole d’agent : tu l’as fait, et personne n’a compris que c’était une mission.',oui:'Parole d’agent'},()=>v())};
$('bGrille').onclick=()=>{const M=P&&P.m;if(!M)return;const s=reste(M.ag);if(s)return dit('Tu viens de la recevoir : attends encore '+duree(s)+'.');
  choisir({titre:'Qui t’a démasqué ?',p:'Cette personne gagne une étoile, et tu reçois une autre mission.',sans:1,phrase:n=>(n||'Un autre invité')+' m’a démasqué'},v=>envoi({t:'grille',mn:M.n,v},$('bGrille')))};
$('bAutre').onclick=()=>{const M=P&&P.m;if(!M)return;const s=reste(P.jok);if(s)return dit('Tu pourras changer de mission dans '+duree(s)+'.');envoi({t:'autre',mn:M.n},$('bAutre'))};
$('bContact').onclick=()=>choisir({titre:'Qui te l’a dit ?',p:'Si c’est bien ton contact, vous gagnez tous les deux.',phrase:n=>'C’est '+n},v=>envoi({t:'contact',v},$('bContact')));
$('briefOk').onclick=()=>$('briefF').close();$('briefF').addEventListener('close',()=>{ls('mi_brief',code);peint()});
$('carte').onclick=()=>{if(P)$('moiF').showModal()};$('moiX').onclick=()=>$('moiF').close();
$('vote').onclick=()=>{const o=P&&P.dv?0:1;demande({t:'devoile',o},r=>{if(r.err)dit(r.err==='tot'?'C’est encore trop tôt pour le dévoilement.':ERR[r.err]||ERR.muet);else if(o)dit('Quand la moitié des agents présents le demande, le mur dévoile qui était qui.',7)})};

/* ---------- tout redessiner (seul ce qui a changé touche la page) ---------- */
/* la hauteur des boutons du bas : la page laisse la place, et la chemise se règle dessus */
let derDock=-1;function mesure(){const h=$('dock').hidden?0:Math.max(0,$('dock').offsetHeight-14);if(h!==derDock){derDock=h;document.documentElement.style.setProperty('--dock',h+'px')}
  const l=$('direct').clientWidth-18;if(l>0&&l!==mesure.l){mesure.l=l;TABLEAU.taille(l)}}
new ResizeObserver(mesure).observe($('dock'));addEventListener('resize',mesure);TABLEAU.pose($('tableau'));document.fonts&&document.fonts.load('600 20px Volet').then(()=>TABLEAU.redessine(),()=>{});
document.addEventListener('visibilitychange',()=>TABLEAU.vue(!document.hidden));
const cachees=new Set(),accuses=new Set(),cle={},change=(k,v)=>{if(cle[k]===v)return false;cle[k]=v;return true};let derE=null,opLu=0,attMax=0,attV=0;
const li=(cl,...E)=>{const l=el('li',cl);l.append(...E);return l};
function peint(){if(!dedans||$('accueil').classList.contains('on'))return;const T=now(),M=P&&P.m,finEnCours=!!E&&E.fin===1&&T-tE<8000,perdu=!!vu&&T-vu>13000;
  rond($('pastille'),moi.n,moi.c);met('carteQui',P&&P.su?moi.n+', tu étais l’agent':moi.n+', ton nom de code');met('nomCode',P?P.nom:'…');met('etoiles',P?'★ '+P.e:'');
  if(P){if(derE!==null&&P.e>derE){$('etoiles').classList.remove('saute');void $('etoiles').offsetWidth;$('etoiles').classList.add('saute')}derE=P.e}
  montre('coupure',perdu);
  /* opération générale : le compte à rebours continue même si le mur ne répond plus. En grand quand elle arrive et au signal, sinon en carte. */
  let O=P&&P.op,ph='';if(O&&E&&T-tE<6000&&(!E.op||E.op.n!==O.n||E.op.ph==='bilan'))O=null;
  if(O){const ec=(T-tP)/1000;ph=O.ph==='annonce'?(ec<O.s?'annonce':ec<O.s+25?'signal':''):ec<O.s?'signal':'';if(!ph)O=null}
  montre('operation',!!O);if(O){const plein=ph==='signal'?opLu!==-O.n:opLu!==O.n;$('operation').classList.toggle('signal',ph==='signal');$('operation').classList.toggle('plein',plein);met('opQuand',ph==='signal'?'Maintenant\u00a0!':'Signal dans '+mmss(reste(O.s)));
    met('opOrdre',ph==='signal'?O.t[0].toUpperCase()+O.t.slice(1):'Quand le mur affiche «\u00a0MAINTENANT\u00a0» : '+O.t);
    if(ph==='signal'&&change('sig',O.n)){vib([300,120,300]);for(const d of document.querySelectorAll('dialog[open]'))d.close()}
    if(!O.ok&&!accuses.has(O.n)&&document.visibilityState==='visible'){accuses.add(O.n);vib([200,100,200]);demande({t:'recu',o:O.n})}
    $('opOk').onclick=()=>{opLu=ph==='signal'?-O.n:O.n;peint()}}
  if(P&&!O&&ls('mi_brief')!==code&&!document.querySelector('dialog[open]')){met('briefT','Bienvenue, agent '+P.nom);$('briefF').showModal()}
  /* ce qui m'est arrivé */
  const A=(P&&P.av||[]).filter(a=>!cachees.has(a.t));if(change('avis',A.map(a=>a.t).join())){$('avis').replaceChildren(...A.map(a=>{const d=el('div','avis'+(a.g==='bravo'?' bravo':'')),s=el('span','',a.g==='piege'?'Tu t’es fait avoir !':'Bien vu !'),b=el('button','','OK');
    s.append(el('small','',a.g==='piege'?fr('Le mur l’a annoncé : « '+a.x+' ».'):a.x));b.onclick=()=>{cachees.add(a.t);demande({t:'vu',a:a.t});peint()};d.append(s,b);return d}));if(A.length)vib([60,60,60])}
  /* la chemise, et les boutons du bas */
  const la=!!M&&!finEnCours;if(!la&&ouverte)ferme();met('onglet',M?'Mission n° '+M.n:'Ta chemise');$('onglet').classList.toggle('neuf',la&&lu!==M.n);montre('ferme',la);montre('attente',!la);if(!la)montre('feuille',false);
  montre('dock',la);montre('bOuvre',!ouverte);montre('bOk',ouverte);montre('duo',ouverte);
  if(la&&ouverte){const s=reste(M.at),j=reste(P.jok);met('bOkT',s?'Réussie ? Possible dans '+mmss(s):M.ty==='contact'?'Contact trouvé':'Mission réussie');$('bOk').classList.toggle('tot',s>0);$('bOk').firstElementChild.style.transform='scaleX('+Math.min(1,s/90)+')';
    montre('bAutreS',j>0);if(j)met('bAutreS','dans '+mmss(j))}
  if(!la){const s=P&&!finEnCours?reste(P.att):0;montre('cadran',s>0);if(s){if(attV!==P.v||s>attMax){attV=P.v;attMax=Math.max(s,s>60?120:60)}met('compte',mmss(s));$('arc').style.strokeDashoffset=264*(1-s/attMax)}
    if(finEnCours){met('attT','Le grand dévoilement');met('attP','Regarde le mur : il montre qui se cachait derrière chaque nom de code.')}
    else if(!P){met('attT',T-tDebut<9000?'Un instant…':'On cherche le mur');met('attP',T-tDebut<9000?'Ton dossier arrive.':'Vérifie qu’il est allumé, et que ton téléphone a du réseau.')}
    else{met('attT',s?'Repos de l’agent':'Nouvelle mission…');met('attP',s?'Ta prochaine mission arrive toute seule. En attendant, méfie-toi des autres.':'Elle arrive dès que le mur répond.')}}
  montre('consigne',!!(P&&P.cons)&&!finEnCours);if(P&&P.cons&&change('cons',P.cons.i)){const c=LISTES.CONTACTS[P.cons.i]||['…','…'];$('consT').replaceChildren('Si on te dit : ',el('q','',fr('« '+c[0]+' »')),' réponds sans hésiter : ',el('q','',fr('« '+c[1]+' »')),' Puis désigne ton contact ici.')}if(!(P&&P.cons))cle.cons=undefined;
  /* l'agence */
  if(E){met('grade',E.nn||'');$('jauge').firstElementChild.style.width=(E.s1?Math.max(3,Math.min(100,100*(E.tot-E.s0)/Math.max(1,E.s1-E.s0))):100)+'%';
    met('agMot',E.tot+' ★ gagnées ensemble'+(E.s1?'. Encore '+Math.max(1,E.s1-E.tot)+' pour devenir « '+E.ns+' ».':' : le plus haut grade !'))}
  else{met('grade','');met('agMot','Les étoiles de tous les agents font monter l’agence en grade.')}
  /* le tableau du mur, en direct */
  const dir=!!E&&Array.isArray(E.tb)&&!perdu;montre('direct',dir);if(dir&&change('tb',JSON.stringify(E.tb))){mesure();TABLEAU.montre(E.tb)}
  const C=Li.cl.filter(c=>c[1]>0),rg=P?Li.cl.findIndex(c=>c[0]===P.nom)+1:0;if(change('cl',JSON.stringify(C.slice(0,5))+(P&&P.nom))){montre('clasB',C.length>1);$('clas').replaceChildren(...C.slice(0,5).map((c,i)=>li(P&&c[0]===P.nom?'moi':'',el('span','rg',String(i+1)),el('span','n',c[0][0]+c[0].slice(1).toLowerCase()+(c[2]?' · '+c[2]:'')+(P&&c[0]===P.nom?' (toi)':'')),el('em','','★ '+c[1]))))}
  if(change('jr',Li.jr.map(j=>j[0]).join())){montre('nouvB',!!Li.jr.length);$('nouvelles').replaceChildren(...Li.jr.slice(-5).reverse().map(([,x,e])=>li('',el('span','',x),...(e?[el('em','','+'+e+' ★')]:[]))))}
  if(P&&change('h',P.h.length+'/'+P.ok+'/'+P.gr+'/'+rg)){met('cOk',String(P.ok));met('cOkT',P.ok>1?'réussies':'réussie');met('cGr',String(P.gr));met('cGrT','fois démasqué');met('cRg',rg?rg+(rg>1?'e':'er'):'–');montre('histB',!!P.h.length);$('histoire').replaceChildren(...P.h.slice().reverse().map(([s,e,o])=>li('',el('span',o?'':'rate',s[0]+s.slice(1).toLowerCase()),el('em',o?'':'rate',o?'+'+e+' ★':'démasqué'))))}
  if(P){met('moiT','Agent '+P.nom);met('moiP',P.su?'Tout le monde sait maintenant que c’était toi, '+moi.n+'.':'Personne ne doit savoir que c’est toi, '+moi.n+'.')}
  const dv=E&&E.dv&&!E.fin;montre('vote',!!dv&&!!P);if(dv&&P){$('vote').setAttribute('aria-pressed',String(!!P.dv));met('vote',(P.dv?'Dévoilement demandé':'Demander le dévoilement final')+(E.dv[0]?' ('+E.dv[0]+')':''))}
  met('lien',!vu?'Connexion…':perdu?'Le mur ne répond plus. Ta mission reste valable.':'Relié au mur '+code)}
const tDebut=now();
/* déjà agent ce soir, ou déjà présenté dans une autre appli de la soirée : pas d'écran du prénom */
if(code&&moi.n&&(P||(window.APPLIS&&APPLIS.entre)))entre();
window.__manette={moi,get P(){return P},get E(){return E},get Li(){return Li},get file(){return file},get ok(){return ok},get ouverte(){return ouverte}};
}
