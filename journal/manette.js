/* Le téléphone du « journal télévisé fou » : le prompteur du présentateur, ou le pupitre de la régie pour tous les autres.
   Avant chaque journal, la régie écrit ses mots puis touche « J'ai fini » ; pendant le direct, elle n'a plus qu'à regarder et à signaler les rires.
   Il renvoie sans cesse tout son état (mots choisis, phrase en cours, gestes datés) : un message perdu est rattrapé par le suivant.
   Le présentateur ne reçoit que la phrase en cours et la suivante, déjà figées : rien ne change sous ses yeux et il ne voit rien venir. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},met=(e,t)=>{if(e.textContent!==t)e.textContent=t};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,LIRE_MIN=1.2;
const NOMS=['Micro','Prompteur','Caméra','Oreillette','Scoop','Flash','Duplex','Régie'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
$('nom').value=moi.n;COULEURS.forEach(([n,h],i)=>{const b=el('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer en régie.';$('go').disabled=true}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);scrollTo(0,0)}
let veille=null;async function eveil(){try{if('wakeLock' in navigator&&!veille){veille=await navigator.wakeLock.request('screen');veille.addEventListener('release',()=>{veille=null})}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);eveil();montre('attente');connecte(pref,0)};
/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,sale=false;
/* les gestes sont datés (compteurs basés sur l'heure, donc plus grands après un rechargement de la page) */
const A={k:'',go:0,rg:[0,0,0],pret:0,passe:0,repr:0,pos:-1,mots:{},rire:0,ca:[0,0],vo:null,db:null,suite:0,rj:0},neuf=()=>Math.floor(Date.now()/100)%2e9;
try{const q=JSON.parse(sessionStorage.getItem('jt_etat')||'{}');if(q.k){A.k=q.k;A.pos=q.pos;A.mots=q.mots||{};A.vo=q.vo??null}}catch(e){}
const garde=()=>{try{sessionStorage.setItem('jt_etat',JSON.stringify({k:A.k,pos:A.pos,mots:A.mots,vo:A.vo}))}catch(e){}};
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel();if(!force&&t-der<(sale?.35:1.2))return;der=t;sale=false;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,...A}),{qos:0})}
let souci='';const etat=t=>met($('etat'),souci||t);
/* une erreur sur ce téléphone ne doit pas passer inaperçue : elle reste affichée en bas, avec le remède */
addEventListener('error',e=>{try{souci='Souci sur ce téléphone : recharge la page ('+String(e.message||'').slice(0,60)+')';etat('')}catch(x){}});
setInterval(()=>{envoie();horloge();if(vu&&reel()-vu>6)etat('Le plateau ne répond plus…')},150);
/* ---------- ce que dit l'écran ---------- */
let S=null,fin=0,finD=0,cleVu='',textes={},tTourne=0,veut=0;
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}const neuve=m.cle!==cleVu;cleVu=m.cle;S=m;fin=t+(m.t||0);finD=t+(m.du||0);
  if(m.k&&m.k!==A.k){A.k=m.k;A.pos=-1;A.mots={};A.vo=null;A.db=null;textes={};garde();$('mots').dataset.k=''}
  if(m.ph==='plein'){montre('attente');met($('a_titre'),'Le plateau est complet');met($('a_texte'),'Douze invités jouent déjà. Regarde l’écran !');$('reg').hidden=$('commence').hidden=true}
  else if(m.ph==='attente'){montre('attente');met($('a_titre'),m.cd?'À l’antenne dans '+m.cd+'…':'Bienvenue, '+m.n+' !');met($('a_texte'),m.np>1?m.np+' invités sont sur le plateau. Quand tout le monde est là, lancez le journal.':'Tu es seul sur le plateau : la régie changera les mots à ta place. À plusieurs, c’est plus drôle !');$('reg').hidden=$('commence').hidden=!!m.cd;reglages(m.rg)}
  else if(m.ph==='antenne'&&m.vd)duel(m);
  else if(m.ph==='redac'||m.ph==='generique'||m.ph==='antenne')m.ro||(m.ph==='antenne'&&m.sc&&m.sc[m.pos])?presentateur(m,neuve):regie(m,neuve);
  else if(m.ph==='vote')vote(m,neuve);
  else if(m.ph==='bilan'||m.ph==='fin')bilan(m,neuve)}
/* réglages de la partie, ouverts à tous avant le départ */
const REG=[[['Chacun présente',0],['3 journaux',3],['5 journaux',5]],[['4 sujets',0],['3 sujets',1]],[['Lire sur le téléphone',0],['Lire sur l’écran',1]],[['1 grande rubrique',1],['2 rubriques',2],['Aucune',0]]];
REG.forEach((L,i)=>{const d=el('div');for(const[x,v]of L){const b=el('button','',x);b.dataset.v=v;b.onclick=()=>{A.rg=[i,v,neuf()];envoie(true);vib(15)};d.append(b)}$('reg').append(d)});
function reglages(v){[...$('reg').children].forEach((d,i)=>[...d.children].forEach(b=>b.classList.toggle('oui',!!v&&v[i]===+b.dataset.v)))}
$('commence').onclick=()=>{A.go=neuf();envoie(true);vib(20)};
function horloge(){if(!S)return;const r=Math.max(0,Math.ceil(fin-reel()));
  const mmss=r>=60?Math.floor(r/60)+' min '+String(r%60).padStart(2,'0'):r+' s';
  if(page==='pres'){met($('p_cd'),S.ph==='generique'?String(r):'');
    /* une improvisation : le temps qui reste, à la place du numéro de la phrase */
    if(S.ph==='antenne'&&S.du!==undefined&&A.pos===S.pos){const d=Math.max(0,Math.ceil(finD-reel()));met($('p_n'),d+' s');$('p_n').classList.toggle('vite',d<6)}else $('p_n').classList.remove('vite')}
  if(page==='regie'&&S.ph==='generique')met($('r_etat'),'Antenne dans '+r+' s · '+S.pr[1]+' présente');
  if(page==='regie'&&S.ph==='redac')met($('r_etat'),'Rédaction · journal de '+S.pr[1]+' · encore '+mmss)}

/* ---------- le prompteur : celui du présentateur, ou celui d'un invité quand il est en scène ---------- */
/* m.sc[phrase] = [1] si c'est moi qui lis ; [0, titre, texte, bouton, nombre d'appuis] si je suis en scène ou si j'écoute ; absent : je suis à la régie
   m.pg[phrase] = [texte, rubrique, titre, consigne, [mon rôle, ce que je dois faire, bouton]] */
const jeLis=(m,k)=>m.sc&&m.sc[k]?!!m.sc[k][0]:!!m.ro;
let tRepr=0,scene='';
function presentateur(m,neuve){if(page!=='pres'&&!m.ro)vib([200,80,200,80,200]);montre('pres');const direct=m.ph==='antenne';$('p_avant').hidden=direct;$('p_direct').hidden=!direct;
  if(!direct){if(neuve)vib([120,60,120]);met($('p_ou'),m.tele?'Lis chaque phrase à voix haute sur l’écran (ou sur ton téléphone), puis touche « Suite ».':'Ton téléphone est ton prompteur : lis chaque phrase à voix haute, puis touche « Suite ».');
    const gen=m.ph==='generique',[f,n]=m.at||[0,0];$('passe').hidden=gen;
    met($('p_att'),gen?'À l’antenne dans…':n?(f>=n?'La régie a fini : générique !':'La régie prépare tes mots : '+f+' sur '+n+(f>1?' ont fini.':' a fini.')+' Le journal démarre dès qu’ils sont prêts.'):'La régie prépare tes mots…');return}
  for(const k in m.pg)textes[k]=m.pg[k];
  if(m.pos>A.pos&&(textes[m.pos]||!jeLis(m,m.pos))){A.pos=m.pos;tTourne=reel();garde()}                       // l'écran a avancé (touche →, chrono) ou la page a été rechargée
  if(veut&&reel()-veut<2.5)tourne();
  affiche(m)}
const bloc=(id,t)=>{$(id).hidden=!t;if(t)met($(id),t)};
function affiche(m){const b=$('p_suite'),N=m.nb,k=A.pos,lis=jeLis(m,k),sc=m.sc&&m.sc[k];b.classList.remove('fin','repr');if(!(m.du!==undefined&&k===m.pos))met($('p_n'),Math.min(N,k+1)+' / '+N);
  /* une nouvelle scène où je joue : le téléphone vibre */
  const cle=m.k+k;if(cle!==scene){scene=cle;tRepr=0;if(!m.ro||(sc&&!sc[0]))vib(sc&&!sc[0]?[120,60,120]:40)}
  /* en scène sans lire, ou à l'écoute d'un invité */
  if(!lis&&k<N){bloc('p_ton','');bloc('p_plus','');const o=sc||[0,'','Antenne rendue. Bravo !','',''];$('p_txt').className='joue'+(o[2].length>105?' m':'');met($('p_rub'),'');bloc('p_role',o[1]);met($('p_txt'),o[2]);
    b.hidden=!o[3];if(o[3]){b.classList.add('repr');met(b,o[4]==='2'&&reel()-tRepr<3?'TOUCHE ENCORE POUR REPRENDRE':o[3])}return}
  b.hidden=false;const x=textes[k],t=x?x[0]:'…',ex=(x&&x[4])||['','',''];met($('p_txt'),t);const l=t.length+(ex[0].length+ex[1].length)*.6;$('p_txt').className=l>190?'xl':l>150?'l':l>105?'m':'';
  met($('p_rub'),x?x[1]+(x[2]?' · '+x[2]:''):'');bloc('p_role',ex[0]);bloc('p_plus',ex[1]);
  const ton=x&&x[3];bloc('p_ton',ton?ton[0]+'  '+(ton[2]===''&&ex[0]?'Parle ':'Consigne'+(ton[2]?' de '+ton[2]:' de la régie')+' : lis ')+ton[1]:'');
  const dernier=k>=N-1||(!m.ro&&m.sc&&!(m.sc[k+1]&&m.sc[k+1][0]));b.classList.toggle('fin',dernier||!!ex[2]);met(b,ex[2]||(dernier?'RENDRE L’ANTENNE':'SUITE ▶'))}
function tourne(){if(!S||S.ph!=='antenne')return;const t=reel(),N=S.nb;
  if(!jeLis(S,A.pos)){const o=S.sc&&S.sc[A.pos];if(o&&o[3]){if(o[4]!=='2'||t-tRepr<3){A.repr=neuf();tRepr=0;envoie(true);vib(60)}else{tRepr=t;affiche(S)}}return}
  if(t-tTourne<LIRE_MIN)return;
  if(A.pos>=N-1){A.pos=N;veut=0;garde();envoie(true);vib(60);return}
  if(jeLis(S,A.pos+1)&&!textes[A.pos+1]){veut=t;envoie(true);return}                                           // la phrase suivante n'est pas encore arrivée : elle s'affichera dès qu'elle est là
  A.pos++;tTourne=t;veut=0;garde();envoie(true);vib(15);affiche(S)}
/* le débat : tous ceux qui n'y participent pas choisissent le vainqueur. m.vd = [prénom, idée, prénom, idée, mon vote, résultat] */
function duel(m){if(page!=='duel')vib([60,40,60]);montre('duel');if(m.pos>A.pos){A.pos=m.pos;tTourne=reel();garde()}const v=m.vd,f=v[5]!==null;
  met($('d_aide'),f?(v[5]===2?'Égalité ! Personne n’a convaincu personne.':v[5]===0?v[0]+' gagne le débat !':v[2]+' gagne le débat !'):A.db===null?'Touche la personne qui t’a convaincu.':'C’est noté. Tu peux encore changer d’avis.');
  [0,1].forEach(k=>{const b=$('d'+k);met(b.firstElementChild,v[k*2]);met(b.lastElementChild,v[k*2+1]);b.disabled=f;b.classList.toggle('oui',A.db===k);b.classList.toggle('gagne',f&&(v[5]===k||v[5]===2))})}
[0,1].forEach(k=>{$('d'+k).onclick=()=>{A.db=k;envoie(true);vib(20);if(S&&S.vd)duel(S)}});
$('p_suite').onclick=tourne;
$('passe').onclick=()=>{A.passe=neuf();envoie(true);vib(20)};

/* ---------- la régie : les mots à changer, la carte, le bouton « Il a ri ! » ---------- */
function regie(m,neuve){montre('regie');const direct=m.ph==='antenne',M=m.mes||[];
  if(direct)$('r_etat').replaceChildren(el('span','direct','DIRECT'),document.createTextNode(m.pr[1]+' · phrase '+Math.min(m.nb,m.pos+1)+' / '+m.nb));
  met($('r_aide'),direct?(M.length?'Regarde '+m.pr[1]+' ! Tes mots arrivent. Si '+m.pr[1]+' rit, touche « Il a ri ! ».':'Tu es arrivé en cours de journal : regarde bien, et touche « Il a ri ! » si '+m.pr[1]+' craque. Tu auras des mots au prochain journal.')
    :M.length?'Prends ton temps : remplace les mots en jaune, puis touche « J’ai fini ». '+m.pr[1]+' ne voit rien venir !':'Pas de mot pour toi cette fois : regarde l’écran, le journal arrive.');
  /* ce que je jouerai moi-même dans ce journal (duplex, passant, athlète, débat, expert, météo) */
  const rl=m.rl,bd=$('r_dx');bd.hidden=!rl;if(rl){bd.classList.toggle('vite',!!rl[1]);if(rl[1]&&bd.dataset.k!==m.k+m.pos){bd.dataset.k=m.k+m.pos;vib([200,80,200])}met(bd,'🎤 '+rl[0])}
  /* les cartes sont créées une fois par journal, jamais refaites pendant qu'on écrit */
  const Z=$('mots');if(Z.dataset.k!==m.k+'/'+M.length){Z.dataset.k=m.k+'/'+M.length;Z.replaceChildren();
    M.forEach(([i,pg,aide,av,ap,orig,val,et,sug,ou],n)=>{if(val&&A.mots[i]===undefined&&!et)A.mots[i]=val;
      const d=el('div','mot'),q=el('div','quand'),p=el('p','ph'),mk=el('mark','',orig),a=el('p','aide','Remplace-le par '+aide),P=el('div','puces'),e=el('input');d.dataset.i=i;
      q.append(el('span','','MOT '+(n+1)+' SUR '+M.length),el('b'));p.append(av,mk,ap);
      for(const s of sug){const b=el('button','',s);b.onclick=()=>{A.mots[i]=s;e.value=s;sale=true;garde();envoie(true);vib(15);marque(d,i)};P.append(b)}
      e.maxLength=40;e.value=A.mots[i]||'';e.placeholder='…ou écris ton mot';e.autocomplete='off';e.spellcheck=false;e.setAttribute('autocorrect','off');e.setAttribute('autocapitalize','off');e.enterKeyHint='done';e.setAttribute('aria-label','Ton mot à la place de « '+orig+' »');
      e.oninput=()=>{A.mots[i]=e.value;sale=true;garde();marque(d,i)};e.onkeydown=x=>{if(x.key==='Enter'){x.preventDefault();e.blur();envoie(true)}};
      d.append(q);if(ou)d.append(el('p','ou',ou));d.append(p,a,P,e);Z.append(d);marque(d,i)});if(neuve||M.length)vib(40)}
  /* l'état de chaque mot : libre, figé (il part à l'antenne), lu */
  for(const[i,pg,,,,orig,val,et]of M){const d=Z.querySelector('[data-i="'+i+'"]');if(!d)continue;const reste=pg-m.pos,b=d.querySelector('b'),mk=d.querySelector('mark');
    d.classList.toggle('fige',et===1);d.classList.toggle('lu',et===2);d.classList.toggle('vite',et===1&&reste<=1);
    if(et){met(mk,val);mk.classList.add('neuf');const e=d.querySelector('input');if(document.activeElement===e)e.blur()}
    met(b,et===2?'lu à l’antenne':et===1?(reste<=1?'c’est la phrase suivante !':'dans '+reste+' phrases'):'')}
  /* « J'ai fini » : le journal démarre quand toute la régie l'a touché */
  const f=$('fini'),[nf,nt]=m.at||[0,0];f.hidden=direct||!M.length;if(!f.hidden){const gen=m.ph==='generique';f.classList.toggle('dit',!!m.fi||gen);f.disabled=gen;met(f,gen?'C’EST PARTI !':m.fi?(nf>=nt?'TOUT LE MONDE A FINI !':'C’EST NOTÉ · on attend '+(nt-nf)+(nt-nf>1?' invités':' invité')):'J’AI FINI')}
  /* la carte de régie : imposer une façon de lire la prochaine dépêche */
  const C=m.ct||[];$('cartes').hidden=!C.length;if(C.length){const jouee=m.cj>0,trop=!jouee&&m.cr&&m.cr===A.ca[1];
    met($('c_titre'),jouee?'Carte jouée !':'Ta carte de régie');met($('c_aide'),jouee?m.pr[1]+' devra lire le sujet n° '+m.cj+' '+(C.find(x=>x[0]===A.ca[0])||C[0])[2]+'.':trop?'Trop tard pour ce journal : tous les sujets restants ont déjà leur consigne.':'Impose une façon de lire le prochain sujet (une seule carte par journal) :');
    const X=$('c_choix');X.hidden=jouee||!!trop;if(X.dataset.k!==m.k){X.dataset.k=m.k;X.replaceChildren(...C.map(([i,e,t])=>{const b=el('button','',e+'  '+t);b.onclick=()=>{A.ca=[i,neuf()];envoie(true);vib(30)};return b}))}}
  const r=$('rire');r.hidden=!direct;if(direct){const[nb,ac,se,dit]=m.ri||[0,0,1,0];r.classList.toggle('dit',!!dit);met(r,dit?'SIGNALÉ ! '+ac+' / '+se:'IL A RI !')}}
function marque(d,i){const v=(A.mots[i]||'').trim();for(const b of d.querySelectorAll('.puces button'))b.classList.toggle('oui',b.textContent===v)}
$('fini').onclick=()=>{document.activeElement&&document.activeElement.blur&&document.activeElement.blur();A.pret=neuf();envoie(true);vib([30,40,30])};
let tRire=0;$('rire').onclick=()=>{const t=reel();if(t-tRire<1.2)return;tRire=t;A.rire=neuf();envoie(true);vib([40,40,40])};

/* ---------- le vote : la perle du journal ---------- */
function vote(m,neuve){montre('vote');const Z=$('cand');if(neuve)scrollTo(0,0);if(Z.dataset.k!==m.cle+m.L.length){Z.dataset.k=m.cle+m.L.length;
    Z.replaceChildren(...m.L.map(([i,av,mot,ap,mien])=>{const b=el('button');b.dataset.i=i;b.append(av,el('mark','',mot),ap);if(mien){b.disabled=true;b.append(el('p','petit','C’est ton mot : pas de vote pour soi.'))}else b.onclick=()=>{A.vo=i;garde();envoie(true);vib(20);coche()};return b}))}
  const libre=m.L.some(x=>!x[4]);met($('v_aide'),!libre?'Tous ces mots sont les tiens : regarde l’écran.':A.vo!=null?'C’est noté. Tu peux encore changer d’avis.':'Touche le mot qui t’a le plus fait rire.');coche()}
function coche(){for(const b of $('cand').children)b.classList.toggle('oui',+b.dataset.i===A.vo)}

/* ---------- le bilan d'un journal et le classement final ---------- */
function bilan(m,neuve){montre('bilan');const f=m.ph==='fin',L=m.cl||[],i=L.findIndex(x=>x[0]===moi.id),x=L[i],r=x?1+L.filter(q=>q[3]>x[3]).length:0;if(neuve){scrollTo(0,0);vib(40)}
  met($('b_t'),f?(!x?'Classement final':r===1?(L.length>1?'Tu gagnes la soirée !':x[3]+' points'):r+'e sur '+L.length):m.ro?'Tu rends l’antenne':'Fin du journal');
  $('b_g').hidden=f;if(!f)met($('b_g'),'+'+(m.g||0));
  const dd=$('b_det');dd.hidden=f;if(!f){const c=JSON.stringify(m.det||[]);if(dd.dataset.v!==c){dd.dataset.v=c;dd.replaceChildren(...(m.det||[]).map(([t,p])=>{const d=el('div');d.append(el('span','',t),el('span','','+'+p));return d}))}}
  met($('b_p'),f?'':m.pe?'La perle du journal : « '+m.pe[0]+' », de '+m.pe[1]+'.':m.ri?m.pr[1]+' a ri '+m.ri+' fois à l’antenne.':m.pr[1]+' n’a pas ri une seule fois !');
  const g=$('gage');g.hidden=!(f&&m.ga);if(f&&m.ga){const c=m.ga.join('|');if(g.dataset.v!==c){g.dataset.v=c;g.replaceChildren(el('p','petit',m.ga[0]===m.n?'Tu as un gage !':'Le gage de '+m.ga[0]),el('h2','',m.ga[1]),el('p','',m.ga[2]));g.firstChild.style.color='#ffd23a'}}
  const c=JSON.stringify(L);if(c!==$('b_l').dataset.v){$('b_l').dataset.v=c;$('b_l').replaceChildren(...L.map(q=>{const d=el('div',q[0]===moi.id?'moi':'');d.append(el('span','',String(1+L.filter(z=>z[3]>q[3]).length)),el('span','',q[1]),el('i','',!f&&q[4]?'+'+q[4]:''),el('span','',String(q[3])));return d}))}
  const b=$('suivant'),fait=f?false:!!m.ok;b.disabled=fait;met(b,fait?'On attend les autres…':f?'Rejouer':'Suivant')}
$('suivant').onclick=()=>{if(!S)return;if(S.ph==='fin')A.rj=neuf();else{A.suite=neuf();$('suivant').disabled=true}envoie(true);vib(20)};
addEventListener('pagehide',()=>{garde()});
window.__manette={A,moi,tourne,get S(){return S},get page(){return page},get textes(){return textes}};
}
