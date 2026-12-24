/* Les missions secrètes sur le téléphone : le dossier de l'agent. Aucun compte, aucune installation.
   Le téléphone ne décide de rien : il demande au mur, qui répond à lui seul (sujet /r/<id>, chiffré avec la clé de la soirée).
   Une soirée dure des heures et le téléphone passe son temps verrouillé dans une poche, donc :
   - la dernière mission reçue est gardée (mi_moi) et s'affiche tout de suite quand on rouvre la page, même sans réseau ;
   - une demande (« réussie », « démasqué »…) est gardée (mi_file) et répétée jusqu'à la réponse du mur, même après une page fermée ;
   - la mission ne se lit que chemise ouverte, et la chemise se referme seule. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>Date.now();
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e},vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const met=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t},montre=(id,v)=>{const e=$(id);if(e.hidden===!!v)e.hidden=!v};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,H14=14*3600e3;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);if(!COULEURS[moi.c])moi.c=0;
let P=null,tP=0,E=null,tE=0,Li={ag:[],cl:[],jr:[]},vu=0,dedans=false,coffre=null,ouverte=false,tOuv=0,file=[];
try{const c=JSON.parse(ls('mi_moi')||'null');if(c&&c.code===code&&c.id===moi.id&&c.P&&now()-c.t<H14){P=c.P;tP=c.t}}catch(e){}
try{const f=JSON.parse(ls('mi_file')||'null');if(f&&f.code===code&&f.id===moi.id)file=f.l.filter(x=>now()-x.t<2*3600e3)}catch(e){}
const range=()=>ls('mi_moi',JSON.stringify({code,id:moi.id,P,t:tP})),rangeF=()=>ls('mi_file',JSON.stringify({code,id:moi.id,l:file}));
const pret=(window.APPLIS?APPLIS.coffre('missions'):Promise.resolve(null)).then(c=>{coffre=c},()=>{});
/* ce qui reste d'un délai que le mur a donné en secondes */
const reste=s=>Math.max(0,Math.ceil(s-(now()-tP)/1000)),mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),duree=s=>s>=60?Math.ceil(s/60)+' min':s+' s';
let tDit=0;const dit=(t,d=4.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};

/* ---------- accueil ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,k],i)=>{const b=el('button');b.style.background=k;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;couleur()};$('couleurs').append(b)});
const couleur=()=>[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c));couleur();
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
function entre(){ls('cn_nom',moi.n);ls('cn_coul',moi.c);$('accueil').classList.remove('on');$('salle').classList.add('on');scrollTo(0,0);
  if(!dedans){dedans=true;try{window.APPLIS&&APPLIS.entree&&APPLIS.entree()}catch(e){}pret.then(()=>connecte(pref,0))}else coucou();peint()}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();return $('pascode').textContent='Écris ton prénom : le mur en aura besoin si tu te fais piéger.'}moi.n=n;entre()};
$('change').onclick=()=>{$('salle').classList.remove('on');$('accueil').classList.add('on');$('go').textContent='C’est bon';scrollTo(0,0)};
if(!code){$('pascode').textContent='Scanne le QR code des missions secrètes pour entrer.';$('go').disabled=true}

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
function recu(m){vu=now();if(m.P&&m.P.p){if(P&&P.m&&(!m.P.m||m.P.m.n!==P.m.n))ouverte=false;P=m.P;tP=now();range()}
  if(m.k){const i=file.findIndex(x=>x.k===m.k);if(i>=0){file.splice(i,1);rangeF()}const f=rappels.get(m.k);if(f){rappels.delete(m.k);f.fin(m)}}peint()}
/* une demande est gardée et répétée jusqu'à la réponse du mur */
function demande(m,fin){const k=Math.random().toString(36).slice(2,12);file.push({k,m,t:now(),e:0});rangeF();if(fin)rappels.set(k,{fin,t:now()});publie('/a/',{...m,k});file[file.length-1].e=now();return k}
setInterval(()=>{const T=now();for(const x of file)if(T-(x.e||0)>2500){x.e=T;publie('/a/',{...x.m,k:x.k})}
  for(const[k,f]of rappels)if(T-f.t>10000){rappels.delete(k);f.fin({err:'muet'})}
  if(ouverte&&T-tOuv>40000)ouverte=false;peint()},500);
setInterval(coucou,4000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible'){ouverte=false;return peint()}if(!dedans)return;if(!ok||now()-vu>15000)pret.then(()=>connecte(pref,0));else coucou();peint()});
addEventListener('pageshow',e=>{if(e.persisted&&dedans)pret.then(()=>connecte(pref,0))});

/* ---------- choisir quelqu'un, ou confirmer ---------- */
let surChoix=null;
function choisir(o,f){surChoix=f;met('quiT',o.titre);met('quiP',o.p);const A=o.oui?[]:Li.ag.filter(a=>!P||a[0]!==P.pn);
  $('noms').replaceChildren(...A.map(([p,n,c])=>{const b=el('button'),i=el('i');i.style.background=(COULEURS[c]||COULEURS[0])[1];b.append(i,n);b.onclick=()=>fini(p);return b}));
  if(!o.oui&&!A.length)met('quiP',o.autre?o.p+' Personne d’autre n’a encore rejoint les missions.':'Personne d’autre n’a encore rejoint les missions.');
  montre('quiOui',!!o.oui);if(o.oui)$('quiOui').textContent=o.oui;montre('quiAutre',!!o.autre);if(o.autre)$('quiAutre').textContent=o.autre;$('qui').showModal()}
const fini=v=>{$('qui').close();const f=surChoix;surChoix=null;if(f&&v!==undefined)f(v)};
$('quiOui').onclick=()=>fini(0);$('quiAutre').onclick=()=>fini('*');$('quiNon').onclick=()=>fini();$('qui').addEventListener('click',e=>{if(e.target===$('qui'))fini()});

/* ---------- la mission ---------- */
const GENRE={dire:'Faire dire un mot',faire:'Faire faire',soi:'En solo',contact:'Trouver son contact'},
  RAPPEL={dire:'Quand c’est fait, reviens ici dire qui s’est fait avoir.',faire:'Sans dire que c’est une mission, évidemment.',soi:'Personne ne doit comprendre que c’est une mission.',contact:'Dès que tu l’as trouvé, désigne-le ici.'},
  ERR={muet:'Le mur ne répond pas. Ta demande est gardée : elle partira dès qu’il revient.',vieux:'Cette mission n’est plus la tienne. Regarde ta chemise.',contact:'Ce n’est pas ton contact. Cherche encore !',qui:'Choisis quelqu’un d’autre que toi.',inconnu:'Le mur ne te connaît pas encore. Réessaie dans un instant.',fin:'Le dévoilement a déjà commencé.'};
const texte=M=>{if(M.ty==='contact'){const c=LISTES.CONTACTS[M.i]||['…','…'];return'Ton contact est dans la pièce. Glisse cette phrase dans la conversation, à plusieurs personnes s’il le faut : « '+c[0]+' » Ton contact, et lui seul, répondra : « '+c[1]+' »'}
  return LISTES.cat.get(M.k)?.t||'Cette mission s’est perdue en route. Touche « Une autre mission ».'};
let fete=0;function bravo(t,e,p){met('bravoT',t);met('bravoE',e);met('bravoP',p);$('bravo').hidden=false;vib([60,60,60,60,160]);clearTimeout(fete);fete=setTimeout(()=>$('bravo').hidden=true,4200)}
$('bravo').onclick=()=>{$('bravo').hidden=true};
function envoi(m,b){b.disabled=true;demande(m,r=>{b.disabled=false;
  if(r.ok){ouverte=false;if(m.t==='reussi'||m.t==='contact')bravo(m.t==='contact'||P&&P.m&&P.m.ty==='contact'?'Contact établi !':'Mission accomplie !','+'+r.e+' ★','Le mur va l’annoncer, sans dire que c’est toi. Reste naturel.');
    else if(m.t==='grille')dit('Démasqué… Une nouvelle mission arrive dans une minute.',6);else if(m.t==='autre'){vib(40);dit('Nouvelle mission dans ta chemise.')}}
  else dit(r.err==='tot'?'Trop rapide pour être honnête ! Encore '+duree(r.s)+'.':r.err==='joker'?'Tu pourras changer de mission dans '+duree(r.s)+'.':ERR[r.err]||ERR.muet,6);peint()})}
$('ferme').onclick=()=>{ouverte=true;tOuv=now();peint()};$('refermer').onclick=()=>{ouverte=false;peint()};$('chemise').addEventListener('pointerdown',()=>{tOuv=now()});
$('bOk').onclick=()=>{const M=P&&P.m;if(!M)return;const s=reste(M.at);if(s)return dit('Trop rapide pour être honnête ! Encore '+duree(s)+'.');const c=LISTES.cat.get(M.k),v=x=>envoi({t:'reussi',mn:M.n,v:x},$('bOk'));
  if(M.ty==='contact')choisir({titre:'Qui est ton contact ?',p:'Désigne la personne qui t’a donné la bonne réponse.'},v);
  else if(c&&c.cb)choisir({titre:'Qui s’est fait avoir ?',p:'Le mur l’annoncera, sans dire que c’est toi.',autre:'Quelqu’un qui n’a pas l’appli'},v);
  else choisir({titre:'Mission réussie ?',p:'Parole d’agent : tu l’as fait, et personne n’a compris que c’était une mission.',oui:'Oui, mission réussie'},()=>v())};
$('bGrille').onclick=()=>{const M=P&&P.m;if(!M)return;const s=reste(M.ag);if(s)return dit('Tu viens de la recevoir : attends encore '+duree(s)+'.');
  choisir({titre:'Qui t’a démasqué ?',p:'Cette personne gagne une étoile, et tu reçois une autre mission.',autre:'Quelqu’un qui n’a pas l’appli'},v=>envoi({t:'grille',mn:M.n,v},$('bGrille')))};
$('bAutre').onclick=()=>{const M=P&&P.m;if(!M)return;const s=reste(P.jok);if(s)return dit('Tu pourras changer de mission dans '+duree(s)+'.');envoi({t:'autre',mn:M.n},$('bAutre'))};
$('bContact').onclick=()=>choisir({titre:'Qui te l’a dit ?',p:'Si c’est bien ton contact, vous gagnez tous les deux.'},v=>envoi({t:'contact',v},$('bContact')));
$('briefOk').onclick=()=>{ls('mi_brief',code);peint()};
$('vote').onclick=()=>{const o=P&&P.dv?0:1;demande({t:'devoile',o},r=>{if(r.err)dit(r.err==='tot'?'C’est encore trop tôt pour le dévoilement.':ERR[r.err]||ERR.muet);else if(o)dit('Quand la moitié des agents présents le demande, le mur dévoile qui était qui.',7)})};

/* ---------- tout redessiner (seul ce qui a changé touche la page) ---------- */
const cachees=new Set(),accuses=new Set();let derAvis='',derFil='',derHist='';
function peint(){if(!dedans)return;const T=now(),M=P&&P.m,finEnCours=!!E&&E.fin===1&&T-tE<8000;
  $('pastille').style.background=COULEURS[moi.c][1];met('carteQui',P&&P.su?moi.n+', tu étais l’agent':moi.n+', ton nom de code');met('nomCode',P?P.nom:'…');met('etoiles',P?'★ '+P.e:'');
  montre('brief',!!P&&ls('mi_brief')!==code);if(P)met('briefT','Bienvenue, agent '+P.nom+'.');
  /* opération générale : le compte à rebours continue même si le mur ne répond plus */
  let O=P&&P.op,ph='';if(O&&E&&T-tE<6000&&(!E.op||E.op.n!==O.n||E.op.ph==='bilan'))O=null;
  if(O){const ec=(T-tP)/1000;ph=O.ph==='annonce'?(ec<O.s?'annonce':ec<O.s+25?'signal':''):ec<O.s?'signal':'';if(!ph)O=null}
  montre('operation',!!O);if(O){$('operation').classList.toggle('signal',ph==='signal');met('opQuand',ph==='signal'?'Maintenant !':'Signal dans '+mmss(reste(O.s)));
    met('opOrdre',ph==='signal'?O.t[0].toUpperCase()+O.t.slice(1):'Quand le mur affiche « MAINTENANT » : '+O.t);
    if(!O.ok&&!accuses.has(O.n)&&document.visibilityState==='visible'){accuses.add(O.n);vib([200,100,200]);demande({t:'recu',o:O.n})}}
  /* ce qui m'est arrivé */
  const A=(P&&P.av||[]).filter(a=>!cachees.has(a.t)),ka=A.map(a=>a.t).join();if(ka!==derAvis){derAvis=ka;$('avis').replaceChildren(...A.map(a=>{const d=el('div','avis'+(a.g==='bravo'?' bravo':'')),s=el('span','',a.g==='piege'?'Tu t’es fait avoir !':'Bien vu !'),b=el('button','','OK');
    s.append(el('small','',a.g==='piege'?'Le mur l’a annoncé : « '+a.x+' ».':a.x));b.onclick=()=>{cachees.add(a.t);demande({t:'vu',a:a.t});peint()};d.append(s,b);return d}))}
  /* la chemise */
  met('onglet',M?'Mission n° '+M.n:'Mission');montre('ferme',!!M&&!ouverte&&!finEnCours);montre('ouverte',!!M&&ouverte&&!finEnCours);montre('attente',!M||finEnCours);
  if(M&&ouverte){met('genre',GENRE[M.ty]||'Mission');met('texte',texte(M));$('vaut').replaceChildren('Vaut ',el('b','','★'.repeat(M.e)));met('rappel',RAPPEL[M.ty]||'');
    met('bOk',M.ty==='contact'?'Contact établi !':'Mission réussie !');const j=reste(P.jok);met('bAutre',j?'Une autre (dans '+mmss(j)+')':'Une autre mission')}
  if(!M||finEnCours){const s=P?reste(P.att):0;
    if(finEnCours){met('attT','Le grand dévoilement');met('compte','');met('attP','Regarde le mur : il montre qui se cachait derrière chaque nom de code.')}
    else if(!P){met('attT',vu||T-tDebut<9000?'Un instant…':'Connexion…');met('compte','');met('attP',T-tDebut<9000?'Ton dossier arrive.':'On cherche le mur des missions. Vérifie qu’il est allumé, et que ton téléphone a du réseau.')}
    else{met('attT',s?'Repos de l’agent':'Nouvelle mission…');met('compte',s?mmss(s):'');met('attP',s?'Ta prochaine mission arrive. Profite de la soirée, et méfie-toi des autres.':'Elle arrive dès que le mur répond.')}}
  montre('consigne',!!(P&&P.cons)&&!finEnCours);if(P&&P.cons){const c=LISTES.CONTACTS[P.cons.i]||['…','…'];met('consT','Si quelqu’un te dit : « '+c[0]+' », réponds sans hésiter : « '+c[1]+' » C’est ton contact : désigne-le aussitôt.')}
  /* l'agence */
  if(E){met('grade',E.nn||'');$('jauge').firstElementChild.style.width=(E.s1?Math.max(3,Math.min(100,100*(E.tot-E.s0)/Math.max(1,E.s1-E.s0))):100)+'%';const r=P?Li.cl.findIndex(c=>c[0]===P.nom)+1:0;
    met('agMot','Tous les agents gagnent ensemble : '+E.tot+' ★'+(E.s1?', encore '+Math.max(1,E.s1-E.tot)+' pour devenir « '+E.ns+' ».':', le plus haut grade !')+(r&&Li.cl.length>1?' Toi : n° '+r+' sur '+Li.cl.length+'.':''))}
  else{met('grade','');met('agMot','Les étoiles de tous les agents font monter l’agence en grade.')}
  const kf=Li.jr.map(j=>j[0]).join();if(kf!==derFil){derFil=kf;montre('nouvB',!!Li.jr.length);$('nouvelles').replaceChildren(...Li.jr.slice(-5).reverse().map(([,x,e])=>{const li=el('li');li.append(el('span','',x));if(e)li.append(el('em','','+'+e+' ★'));return li}))}
  const kh=P?P.h.length+'/'+P.ok+'/'+P.gr:'';if(kh!==derHist){derHist=kh;montre('histB',!!(P&&P.h.length));$('histoire').replaceChildren(...(P?P.h.slice().reverse():[]).map(([s,e,o])=>{const li=el('li',o?'':'rate');li.append(el('span','',s[0]+s.slice(1).toLowerCase()),el('em',o?'':'rate',o?'+'+e+' ★':'démasqué'));return li}))}
  const dv=E&&E.dv&&!E.fin;montre('vote',!!dv&&!!P);if(dv&&P){$('vote').setAttribute('aria-pressed',String(!!P.dv));met('vote',(P.dv?'Dévoilement demandé':'Demander le dévoilement final')+(E.dv[0]?' · '+E.dv[0]:''))}
  met('lien',!vu?'Connexion…':T-vu<13000?'Relié au mur '+code:'Le mur ne répond plus. Ta mission reste valable.')}
const tDebut=now();
/* déjà agent ce soir, ou déjà présenté dans une autre appli de la soirée : pas d'écran du prénom */
if(code&&moi.n&&(P||(window.APPLIS&&APPLIS.entre)))entre();
window.__manette={moi,get P(){return P},get E(){return E},get Li(){return Li},get file(){return file},get ok(){return ok},get ouverte(){return ouverte}};
}
