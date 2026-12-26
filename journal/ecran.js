/* Le journal télévisé fou : l'écran, pour la télé (ou un mur). Il compose le journal, désigne le présentateur, distribue aux autres
   (« la régie ») les mots à changer, affiche le plateau, compte les fous rires et fait voter pour la perle du journal.
   Personne à l'ordinateur : tout se passe sur les téléphones.

   Avant chaque journal, une pause de rédaction : la régie écrit ses mots sans se presser, et le journal ne démarre que lorsque
   tout le monde a touché « J'ai fini » (ou au bout de T_REDAC). Pendant le direct, plus personne n'écrit : on regarde le présentateur.
   Le présentateur lit sur son téléphone, phrase par phrase. Il ne voit jamais rien venir : son téléphone ne reçoit que la phrase
   en cours et la suivante.
   Sujets : <sujet>/<code>/j/<id> (chaque téléphone renvoie sans cesse tout son état) et <sujet>/<code>/r/<id> (ce que l'écran lui montre). */
{
const MUR=!!(window.ECRAN&&ECRAN.mur),D=window.JOURNAL;
/* ---------- réglages à retoucher après essai (secondes) ---------- */
const T_REDAC=90,/* la pause de rédaction, au plus */T_FINI=2.5,/* toute la régie a fini : on enchaîne */T_GEN=8,/* le générique, juste avant l'antenne */T_VOTE=18,T_BILAN=12,T_PERLE=7,/* chaque perle du bêtisier, sur l'écran final */T_ABSENT=25,/* présentateur disparu */LIRE_MIN=1.2,
  ZOOM=1.1,/* resserre l'image du plateau sur le mur d'images */FENETRE=6,/* temps laissé à la régie pour être d'accord sur un fou rire */DEBIT=3.3,/* mots par seconde sur le mur d'images */
  PTS_TENU=5,PTS_MARBRE=20,PTS_RIRE=15,PTS_VOIX=10,PTS_DUPLEX=10,/* le reporter du duplex n'a pas ri */MIN=1,MAX=12;
const REG={journaux:0,court:0,tele:0,duplex:1,musique:1};
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L},
  uid=()=>Math.random().toString(36).slice(2,8),pl=(n,m)=>n+' '+m+(n>1?'s':''),lisse=x=>x*x*(3-2*x);
let saut=0;const now=()=>performance.now()/1000+saut;/* saut : avance de l'horloge, pour les essais */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('jt_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('jt_code',code)}
try{Object.assign(REG,JSON.parse(ls('jt_reg')||'{}'))}catch(e){}
/* typographie : apostrophes courbes, et pas de retour à la ligne avant « : ; ! ? » ni après un guillemet ouvrant */
const typo=t=>String(t).replace(/'/g,'’').replace(/ ([:;!?»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
/* pioches sans répétition, gardées d'une soirée à l'autre */
const VUS={};try{Object.assign(VUS,JSON.parse(ls('jt_vus')||'{}'))}catch(e){}
function pioche(cle,L,n=1){let v=VUS[cle]||(VUS[cle]=[]),dispo=L.filter(i=>!v.includes(i));if(dispo.length<n){v=VUS[cle]=v.filter(i=>!L.includes(i));dispo=[...L]}const r=melange(dispo).slice(0,n);v.push(...r);ls('jt_vus',JSON.stringify(VUS));return r}

/* ---------- joueurs et téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1;
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>{}|]/g,'').trim().slice(0,12)||'Invité';
/* un mot écrit par la régie : ni balise ni accolade, quarante lettres au plus, pas de point final */
const motPropre=t=>String(t??'').replace(/[\u0000-\u001f<>{}|]/g,' ').replace(/\s+/g,' ').trim().slice(0,40).replace(/[.\s]+$/,'');
const la=id=>{const p=J.get(id);return!!p&&now()-p.vu<12},presents=()=>[...J.values()].filter(p=>la(p.id)),nom=id=>J.get(id)?.n||'?',coul=id=>COULEURS[J.get(id)?.c??11][1];
function nomLibre(n,id){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.n));if(!pris.has(n))return n;for(let i=2;;i++){const m=n.slice(0,10)+' '+i;if(!pris.has(m))return m}}
const TIMBRES=['go','pret','passe','rire','suite','rj','repr'];
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id),tous=false;const T=now();
  if(m.quitte){if(p){J.delete(p.id);diffuse(true)}return}
  if(!p){if(J.size>=MAX){publie('/r/'+m.id,{ph:'plein'});return}
    const pris=new Set([...J.values()].map(q=>q.c));let c=clamp(m.c|0,0,11);if(pris.has(c))c=hasard([...Array(12).keys()].filter(k=>!pris.has(k)));
    p={id:m.id,c,pts:0,gain:0,det:[],vus:{},rg:0,carte:0,voteK:'',presente:0,rires:0,fait:0,voix:0,passe:false,ok:false,cartes:[],joue:0,refus:0,arr:T};
    /* les gestes d'avant notre rencontre ne comptent pas (page de l'écran rechargée) */
    for(const k of TIMBRES)p.vus[k]=+m[k]||0;p.rg=Array.isArray(m.rg)?+m.rg[2]||0:0;p.carte=Array.isArray(m.ca)?+m.ca[1]||0:0;
    J.set(m.id,p);SONS.entree();tous=true;
    /* arrivé en cours de partie : il présentera lui aussi */
    if(!REG.journaux&&ph!=='attente'&&ph!=='fin'&&nbJ<MAX){file.push(p.id);nbJ++}
    /* arrivé pendant la rédaction : il reprend quelques mots de la régie, et reçoit ses cartes */
    if(B&&ph==='redac'&&p.id!==B.pres)embauche(p)}
  const absent=T-(p.vu||0)>12;p.vu=T;if(absent)tous=true;const n=nettoie(m.n);if(p.brut!==n){p.brut=n;p.n=nomLibre(n,p.id);tous=true}
  const neuf=k=>{const v=+m[k]||0;if(v&&v!==p.vus[k]){p.vus[k]=v;tous=true;return true}return false};
  /* réglages, ouverts à tous avant le départ */
  if(Array.isArray(m.rg)&&+m.rg[2]&&+m.rg[2]!==p.rg){p.rg=+m.rg[2];tous=true;if(ph==='attente'&&!depart)regle(['journaux','court','tele'][m.rg[0]|0],+m.rg[1])}
  if(neuf('go')&&ph==='attente'&&!depart&&presents().length>=MIN){depart=T+3;SONS.top()}
  if(neuf('rj')&&ph==='fin'&&T-t0>3)lance();
  if(neuf('suite')&&ph==='bilan')p.ok=true;
  if(B&&m.k===B.k){
    if(p.id===B.pres){
      neuf('pret');
      if(neuf('passe')&&(ph==='redac'||ph==='generique')){p.passe=true;if(!REG.journaux)nbJ=Math.max(1,nbJ-1);nouveauJournal()}
      else if(neuf('repr')&&ph==='antenne')annuleDuplex()}
    else{
      /* les mots ne s'écrivent que pendant la rédaction (et les dernières lettres pendant le générique) */
      if(m.mots&&typeof m.mots==='object'&&(ph==='redac'||ph==='generique'))for(const s of B.slots)if(s.a===p.id&&!B.fige[s.pg]&&s.i in m.mots){const v=motPropre(m.mots[s.i]);if((v||null)!==s.v){s.v=v||null;s.tv=T}}
      if(neuf('pret')&&ph==='redac')p.fini=B.k;
      if(neuf('rire'))accuse(p);
      if(Array.isArray(m.ca)&&+m.ca[1]&&+m.ca[1]!==p.carte){p.carte=+m.ca[1];joueCarte(p,m.ca[0]|0);tous=true}}
    /* celui qui lit (le présentateur, ou le reporter pendant son duplex) tourne les pages */
    if(B&&ph==='antenne'&&p.id===lecteur(B.pos)&&Number.isInteger(m.pos)&&m.pos>B.pos)avance(Math.min(m.pos,B.pos+2));
    if(ph==='vote'&&m.vo!=null&&B.cand.includes(m.vo)&&B.slots[m.vo].a!==p.id&&B.votes.get(p.id)!==m.vo){B.votes.set(p.id,m.vo);SONS.pop()}}
  else if(B&&p.id===B.pres)neuf('pret'),neuf('passe');
  if(tous)diffuse(true);else publie('/r/'+p.id,pour(p))}
function regle(k,v){if(!(k in REG))return;REG[k]=v;ls('jt_reg',JSON.stringify(REG));coche()}

/* ---------- le journal : composition ---------- */
let ph='attente',t0=now(),fin=0,depart=0,B=null,file=[],nbJ=0,faits=0,classe=[],gage=null,titres=[],betisier=[],partie=0;
function phase(n,d=0){ph=n;t0=now();fin=d;for(const p of J.values())p.ok=false;musique();diffuse(true)}
function musique(){if(!REG.musique)return SONS.boucle(null);SONS.boucle(ph==='attente'||ph==='redac'||ph==='generique'?'tapis':ph==='vote'||ph==='bilan'||ph==='fin'?'vote':null,ph==='generique'?.3:.42)}
function heure(){const d=new Date(Date.now()+25e3),h=d.getHours(),m=d.getMinutes();return h+' h'+(m?' '+String(m).padStart(2,'0'):'')}
const fr=n=>n+(n>1?' fous rires':' fou rire');
/* découpe « texte {mot|type} texte » en morceaux */
function decoupe(t){const P=[];let i=0;for(const m of t.matchAll(/\{([^|}]+)\|([a-z]+)\}/g)){if(m.index>i)P.push(t.slice(i,m.index));P.push({o:m[1],ty:m[2]});i=m.index+m[0].length}if(i<t.length)P.push(t.slice(i));return P}
function compose(pres){const Pr=presents().filter(p=>p.id!==pres),G=REG.court?[D.GROUPES[0],D.GROUPES[2],D.GROUPES[3]]:D.GROUPES;
  const deps=G.map((g,k)=>pioche('g'+g[0],D.DEPECHES.map((d,i)=>i).filter(i=>g.includes(D.DEPECHES[i].r)))[0]),h=new Date().getHours(),soir=h>=18||h<5;
  const b={k:uid(),pres,deps,dx:null,pages:[],slots:[],fige:[],pos:-1,tPage:0,rires:[],accus:[],tons:{},votes:new Map(),cand:[],perle:null,badge:hasard(D.BADGES),tRire:-99,auteursRire:[],absent:0};
  const page=(texte,d,r,ti)=>{const pg=b.pages.length,P=decoupe(texte).map(x=>{if(typeof x==='string')return x;const s={i:b.slots.length,pg,ty:x.ty,o:x.o,actif:false,a:null,v:null,def:'',sug:[],tv:0};b.slots.push(s);return s});b.pages.push({d,r,ti,P,tok:null,txt:''})};
  page(hasard(D.DEBUTS).replace('{SALUT}',soir?'bonsoir':'bonjour').replace('{SALUT_M}',soir?'Bonsoir':'Bonjour').replace('{HEURE}',heure()),-1,'debut','');
  const S=deps.map(i=>D.DEPECHES[i].s).filter(Boolean);page(D.SOMMAIRE.replace('{SOMMAIRE}',S.join(', ')),-1,'debut','Les titres');
  /* le duplex : un farceur (celui qui l'a le moins été) lit un des sujets du milieu, en duplex. Il faut au moins un spectateur. */
  let dxd=-1,dxq=null,merci='';if(REG.duplex&&D.DUPLEX&&D.LIEUX_DUPLEX&&D.MERCIS&&Pr.length>=2&&deps.length>=3){dxd=1+(Math.random()*(deps.length-2)|0);const mn=Math.min(...Pr.map(p=>p.dx||0));dxq=hasard(Pr.filter(p=>(p.dx||0)===mn))}
  deps.forEach((i,d)=>{const x=D.DEPECHES[i];
    if(d===dxd){const lieu=hasard(D.LIEUX_DUPLEX);page(hasard(D.DUPLEX).split('{NOM}').join(dxq.n).split('{LIEU}').join(lieu),d,x.r,x.t);b.dx={id:dxq.id,n:dxq.n,d,lieu,intro:b.pages.length-1,a:b.pages.length,b:b.pages.length+x.p.length-1,merci:hasard(D.MERCIS).split('{NOM}').join(dxq.n)+' ',non:false}}
    x.p.forEach((t,k)=>page((b.dx&&d===dxd+1&&k===0?b.dx.merci:'')+t,d,x.r,x.t))});
  page(hasard(D.FINS),-1,'fin','');
  /* combien de mots à changer : cinq par farceur au plus (deux quand ils sont nombreux) ; la régie complète pour qu'il y en ait au moins quatorze */
  const P=Pr.length,nj=P?Math.min(b.slots.length,P*clamp(Math.round(18/P),2,5)):0,M=melange(b.slots),aJ=new Set(M.slice(0,nj).map(s=>s.i)),act=new Set(M.slice(0,Math.max(nj,Math.min(b.slots.length,14))).map(s=>s.i)),qui=melange(Pr.map(p=>p.id)),pris=new Set();let j=0;
  const noms=presents().map(p=>p.n);
  for(const s of b.slots){if(!act.has(s.i))continue;s.actif=true;if(aJ.has(s.i)){s.a=qui[j++%qui.length];/* le reporter ne connaît pas les mots de son propre sujet */if(b.dx&&s.a===b.dx.id&&s.pg>=b.dx.a&&s.pg<=b.dx.b)s.a=qui[j++%qui.length]}const L=D.MOTS[s.ty].L;
    let dispo=melange(L.filter(x=>!pris.has(x)&&x!==s.o));if(s.ty==='qui'&&noms.length)dispo.splice(Math.random()<.4?0:2,0,hasard(noms));
    s.def=dispo[0];pris.add(s.def);s.sug=dispo.slice(1,5);if(s.ty==='qui'&&noms.length>1&&!s.sug.some(x=>noms.includes(x)))s.sug[3]=hasard(noms.filter(x=>x!==s.def))}
  /* une consigne de la régie d'office, sur une des dernières dépêches ; les cartes des farceurs peuvent s'y ajouter ou la remplacer */
  const tons=melange(D.CONSIGNES.map((c,i)=>i));b.tons[deps.length-1-(Math.random()*Math.min(2,deps.length)|0)]={t:tons.pop(),par:''};
  for(const p of J.values()){p.joue=0;p.refus=0;p.cartes=p.id===pres?[]:tons.splice(0,3)}
  return b}
function embauche(p){const L=melange(B.slots.filter(s=>s.actif&&!s.a&&!B.fige[s.pg])).slice(0,3);for(const s of L)s.a=p.id;
  const pris=new Set([...Object.values(B.tons).map(t=>t.t),...[...J.values()].flatMap(q=>q.cartes||[])]);p.joue=0;p.refus=0;p.cartes=melange(D.CONSIGNES.map((c,i)=>i).filter(i=>!pris.has(i))).slice(0,3)}
const valeur=s=>s.actif?(s.v??s.def):s.o;
/* qui lit la page pg : le présentateur, sauf pendant le duplex */
const duplex=()=>B&&B.dx&&!B.dx.non?B.dx:null,enDuplex=pg=>{const x=duplex();return!!x&&pg>=x.a&&pg<=x.b},lecteur=pg=>enDuplex(pg)?B.dx.id:B.pres;
/* le reporter est parti, ou le présentateur a repris l'antenne : le présentateur lit tout */
function annuleDuplex(){const x=duplex();if(!x)return;x.non=true;
  const pi=B.pages[x.intro];if(pi&&!B.fige[x.intro])pi.P=['Notre reporter, '+x.n+', ne répond plus. Voici donc son reportage.'];
  const pr=B.pages[x.b+1];if(pr&&!B.fige[x.b+1]&&typeof pr.P[0]==='string'&&pr.P[0].startsWith(x.merci))pr.P[0]=pr.P[0].slice(x.merci.length);diffuse(true)}
/* fige une page : assemble le texte définitif (élision devant une voyelle, majuscule en début de phrase) */
function fige(pg){if(!B||pg<0||pg>=B.pages.length||B.fige[pg])return;const p=B.pages[pg],tok=[];let txt='';
  for(const x of p.P){let t,a=null,si=-1;if(typeof x==='string')t=x;else{t=valeur(x);si=x.i;if(x.actif){a=x.v!=null?x.a:'';x.auto=x.v==null}
      if(/(^|[\s«(’'])[dD]e $/.test(txt)&&/^[aeiouyéèêàâîïôûœ]/i.test(t)){txt=txt.slice(0,-2)+'’';const d=tok[tok.length-1];if(d&&d.s==null)d.t=d.t.slice(0,-2)+'’'}
      if(!txt.trim()||/[.!?«]\s*$/.test(txt))t=t.charAt(0).toUpperCase()+t.slice(1);x.f=t}
    txt+=t;tok.push({t,s:si>=0&&x.actif?si:null,a})}
  p.txt=typo(txt);
  /* les mots à dessiner un par un sur le mur : [mot, numéro du mot changé ou -1] */
  p.mots=enMots(tok.map(k=>[k.t,k.s]));B.fige[pg]=true}
/* des morceaux [texte, marque] aux mots à poser un par un : un mot peut réunir deux morceaux (« d’ » + le mot changé + « . ») */
function enMots(tok){const G=[];let colle=false;for(const[t,s]of tok){const x=typo(t);x.split(' ').forEach((m,i)=>{if(!m){colle=false;return}if(i===0&&colle&&G.length)G[G.length-1].push([m,s]);else G.push([[m,s]]);colle=true});if(/ $/.test(x))colle=false}return G}
function nouveauJournal(){const L=presents().filter(p=>!p.passe);if(!L.length){return faits?podium():accueil()}
  file=file.filter(id=>la(id)&&!J.get(id).passe);if(!file.length)file=melange(L.map(p=>p.id));
  const pres=file.shift();
  /* si la composition échoue (fichier de textes d'une autre version, navigateur ancien…), on recommence sans le duplex plutôt que de rester bloqué */
  try{B=compose(pres)}catch(x){incident(x);const d=REG.duplex;REG.duplex=0;try{B=compose(pres)}finally{REG.duplex=d}}
  J.get(pres).presente++;if(redacteurs().length)phase('redac',T_REDAC);else generique()}
/* ceux qui ont des mots à écrire pour ce journal */
const redacteurs=()=>B?presents().filter(p=>p.id!==B.pres&&B.slots.some(s=>s.a===p.id)):[];
function generique(){if(!B)return;SONS.joue('generique',.9);phase('generique',T_GEN)}
function lance(){partie++;faits=0;gage=null;depart=0;B=null;betisier=[];const L=presents();if(L.length<MIN)return accueil();
  for(const p of J.values())Object.assign(p,{pts:0,gain:0,det:[],presente:0,rires:0,fait:0,voix:0,dx:0,passe:false});
  file=melange(L.map(p=>p.id));nbJ=REG.journaux||Math.min(L.length,MAX);nouveauJournal()}
function accueil(){B=null;depart=0;phase('attente')}
function antenne(){if(!la(B.pres)){J.get(B.pres)&&(J.get(B.pres).presente--);return nouveauJournal()}B.pos=-1;if(B.dx){const q=J.get(B.dx.id);if(q&&la(q.id))q.dx=(q.dx||0)+1;else annuleDuplex()}phase('antenne');avance(0)}
/* le présentateur passe à la phrase n : elle s'affiche, et la suivante se fige */
function avance(n){if(!B||ph!=='antenne')return;const N=B.pages.length;n=Math.min(n,N);if(n<=B.pos)return;
  for(let k=B.pos+1;k<=Math.min(n+1,N-1);k++)fige(k);B.pos=n;B.tPage=now();B.absent=0;
  if(n>=N)return finAntenne();const p=B.pages[n],av=B.pages[n-1];if(!av||av.d!==p.d||av.r!==p.r)B.tDep=now();if(p.d>=0&&(!av||av.d!==p.d))SONS.joue('virgule',.5);diffuse(true)}
function finAntenne(){SONS.joue('fin',.9);SONS.joue('applaudissements',.7);
  /* la perle du journal : cinq mots écrits par des joueurs, ceux qui ont fait craquer d'abord */
  const C=B.slots.filter(s=>s.actif&&B.fige[s.pg]&&s.v!=null&&la(s.a)&&s.pg<=B.pos);
  B.cand=melange(C).sort((a,b)=>B.rires.includes(b.pg)-B.rires.includes(a.pg)).slice(0,5).map(s=>s.i);
  const auteurs=new Set(B.cand.map(i=>B.slots[i].a));
  if(presents().length>=3&&auteurs.size>=2)phase('vote',T_VOTE);else bilan()}
function votants(){return presents().filter(p=>B.cand.some(i=>B.slots[i].a!==p.id))}
function bilan(){const pr=J.get(B.pres);for(const p of J.values()){p.gain=0;p.det=[]}
  const lues=B.pages.map((p,i)=>i).filter(i=>i<=B.pos&&B.fige[i]),piege=i=>B.pages[i].P.some(x=>x.actif),sien=lues.filter(i=>!enDuplex(i)),tenues=sien.filter(i=>piege(i)&&!B.rires.includes(i)).length,rp=B.rires.filter(i=>!enDuplex(i)).length;B.rp=rp;
  if(pr){const g=tenues*PTS_TENU;pr.gain+=g;pr.det.push([pl(tenues,'phrase')+' sans rire',g]);pr.rires+=rp;if(!rp&&sien.length>=6){pr.gain+=PTS_MARBRE;pr.det.push(['Visage de marbre',PTS_MARBRE])}}
  /* le reporter marque comme un présentateur sur ses phrases, plus une prime s'il n'a pas ri */
  const X=duplex(),q=X&&J.get(X.id),Lx=X?lues.filter(enDuplex):[];if(q&&Lx.length){const r=B.rires.filter(enDuplex).length,g=Lx.filter(i=>piege(i)&&!B.rires.includes(i)).length*PTS_TENU+(r?0:PTS_DUPLEX);q.gain+=g;q.det.push([r?'Ton duplex ('+fr(r)+')':'Ton duplex, sans rire',g])}
  for(const pg of B.rires){const A=new Set(B.pages[pg].P.filter(x=>x.actif&&!x.auto&&x.a).map(x=>x.a));for(const id of A){const p=J.get(id);if(p){p.gain+=PTS_RIRE;p.fait++;const d=p.det.find(x=>x[2]==='r');d?(d[1]+=PTS_RIRE,d[3]++,d[0]=fr(d[3])+' provoqués'):p.det.push(['1 fou rire provoqué',PTS_RIRE,'r',1])}}}
  const V=new Map();for(const i of B.votes.values())V.set(i,(V.get(i)||0)+1);
  for(const[i,n]of V){const p=J.get(B.slots[i].a);if(p){p.gain+=n*PTS_VOIX;p.voix+=n;p.det.push([pl(n,'voix')+' pour ta perle',n*PTS_VOIX])}}
  const best=[...V].sort((a,b)=>b[1]-a[1])[0];B.perle=best?{i:best[0],n:best[1]}:null;
  /* pour le bêtisier de fin de soirée : la perle élue, sinon le premier mot qui a fait rire */
  {const i=B.perle?B.perle.i:B.cand[0],sl=i!=null&&B.slots[i];if(sl&&sl.f){const[a,b]=contexte2(sl);betisier.push({m:enMots([[a,null],[typo(sl.f),0],[b,null]]),a:nom(sl.a),c:coul(sl.a),p:pr?pr.n:'?',n:B.perle?B.perle.n:0,r:B.rires.includes(sl.pg)?1:0})}}
  for(const p of J.values())p.pts+=p.gain;faits++;phase('bilan',T_BILAN)}
function suivant(){if(faits>=nbJ||!presents().some(p=>!p.passe))return podium();nouveauJournal()}
function podium(){classe=[...J.values()].filter(p=>p.n&&(la(p.id)||p.pts)).sort((a,b)=>b.pts-a.pts);B=null;
  const mx=(k,t,f=p=>p[k])=>{const L=classe.filter(p=>f(p)!==null),m=Math.max(...L.map(f));return L.length&&m>0?[t,L.filter(p=>f(p)===m).slice(0,2).map(p=>p.n).join(' et ')]:null};
  const pres=classe.filter(p=>p.presente>0),mn=pres.length?Math.min(...pres.map(p=>p.rires/p.presente)):0;
  titres=[pres.length>1?['Visage de marbre',pres.filter(p=>p.rires/p.presente===mn).slice(0,2).map(p=>p.n).join(' et ')]:null,mx('rires','Fou rire d’or'),mx('fait','Saboteur en chef'),mx('voix','Plume d’or')].filter(Boolean);
  gage=null;if(classe.length>1){const g=D.GAGES[pioche('gage',D.GAGES.map((g,i)=>i))[0]];gage={n:classe[classe.length-1].n,t:g[0],x:g[1]}}
  SONS.joue('podium',.9);phase('fin')}

/* ---------- fous rires et cartes ---------- */
const farceurs=()=>B?presents().filter(p=>p.id!==B.pres):[];
const seuil=()=>{const n=farceurs().length;return n<=2?1:n<=5?2:3};
function accuse(p){if(!B||ph!=='antenne'||p.id===lecteur(B.pos))return;const T=now();B.accus=B.accus.filter(a=>T-a.t<FENETRE&&a.id!==p.id);B.accus.push({id:p.id,t:T});SONS.pop();
  /* la phrase visée : celle qui est à l'écran, ou la précédente si elle vient à peine de changer */
  let pg=B.pos;if(T-B.tPage<1&&pg>0)pg--;
  if(B.accus.length>=seuil()&&!B.rires.includes(pg)){B.rires.push(pg);B.accus=[];B.tRire=T;B.auteursRire=[...new Set(B.pages[pg].P.filter(x=>x.actif&&x.v!=null&&x.a).map(x=>x.a))];SONS.joue('rire',.9)}}
function joueCarte(p,t){if(!B||p.joue||!p.cartes.includes(t)||(ph!=='redac'&&ph!=='generique'&&ph!=='antenne'))return;
  /* la prochaine dépêche pas encore commencée (avec une phrase d'avance), sans carte d'un autre joueur */
  for(let d=0;d<B.deps.length;d++){const debut=B.pages.findIndex(x=>x.d===d);if(debut<=B.pos+1||(B.tons[d]&&B.tons[d].par))continue;B.tons[d]={t,par:p.id};p.joue=d+1;SONS.pop();return}
  p.refus=p.carte}

/* ---------- l'horloge du jeu ---------- */
let tac=0,panne=null,nPannes=0;
/* un incident ne doit jamais figer la soirée : on le note (il s'affiche en petit en bas de l'image) et le jeu continue */
function incident(x){panne={t:now(),m:String(x&&x.message||x).slice(0,90)};nPannes++;try{console.error(x)}catch(e){}}
function tickSur(){try{tick()}catch(x){incident(x);/* un départ qui échoue : on revient à l'accueil pour pouvoir relancer */if(ph==='attente'&&depart){depart=0;B=null;try{diffuse(true)}catch(e){}}}}
function tick(){const T=now(),e=T-t0;
  if(ph==='attente'){if(depart&&T>=depart)lance();else if(depart&&presents().length<MIN)depart=0}
  else if(ph==='redac'){const R=redacteurs();if(e>=fin||(!R.length&&e>1.5))generique();else if(R.length&&R.every(p=>p.fini===B.k)&&fin-e>T_FINI){fin=e+T_FINI;SONS.top();diffuse(true)}}
  else if(ph==='generique'){if(e>=fin)antenne()}
  else if(ph==='antenne'){const X=duplex();if(X&&B.pos>=X.intro&&B.pos<=X.b&&!la(X.id))annuleDuplex();if(!la(B.pres)){B.absent=B.absent||T;if(T-B.absent>T_ABSENT)finAntenne()}else B.absent=0}
  else if(ph==='vote'){const V=votants();if(e>=fin||(e>2&&V.length&&V.every(p=>B.votes.has(p.id))))bilan()}
  else if(ph==='bilan'){const L=presents();if(e>=fin||(e>3&&L.length&&L.every(p=>p.ok)))suivant()}
  const r=ph==='attente'?(depart?depart-T:9):fin-e;if((ph==='generique'||ph==='vote'||(ph==='attente'&&depart))&&r<=3&&r>0){const q=Math.ceil(r);if(q!==tac){tac=q;SONS.top()}}else tac=0;
  diffuse(false)}
function passe(){({attente(){if(presents().length>=MIN)lance()},redac:generique,generique:antenne,antenne(){avance(B.pos+1)},vote:bilan,bilan:suivant,fin:lance})[ph]?.()}
const nomPasse=()=>({antenne:'Phrase suivante',fin:'Rejouer'})[ph]||'Passer';

/* ---------- ce que chaque téléphone reçoit ---------- */
let derDiff=0;
function contexte(s){const p=B.pages[s.pg];let av='',ap='',vu=false;for(const x of p.P){const t=typeof x==='string'?x:x===s?null:x.o;if(t===null){vu=true;continue}vu?ap+=t:av+=t}return[typo(av),typo(ap)]}
function pour(p){const T=now(),e=T-t0,L=presents(),m={ph,cle:partie+'-'+faits+'-'+ph,n:p.n,co:p.c,np:L.length,t:+Math.max(0,(ph==='attente'?(depart?depart-T:0):fin-e)).toFixed(1),sc:p.pts};
  if(ph==='attente'){m.rg=[REG.journaux,REG.court,REG.tele];m.cd=depart?Math.ceil(depart-T):0}
  if(B){const pr=J.get(B.pres);Object.assign(m,{k:B.k,pr:[B.pres,pr?pr.n:'?',pr?pr.c:0],ro:p.id===B.pres?1:0,pos:B.pos,nb:B.pages.length,jn:[faits+1,nbJ],tele:REG.tele});const X=duplex();if(X)m.dx=[X.a,X.b,X.n,X.lieu,p.id===X.id?1:0,X.d+1];
    if(ph==='redac'||ph==='generique'||ph==='antenne'){const R=redacteurs();m.at=[R.filter(q=>q.fini===B.k).length,R.length];
      if(m.ro||(m.dx&&m.dx[4])){m.pg={};for(const k of[B.pos,B.pos+1]){const x=B.pages[k];if(!x||!B.fige[k]||lecteur(k)!==p.id)continue;const ton=x.d>=0&&B.tons[x.d];m.pg[k]=[x.txt,D.RUBRIQUES[x.r][0],typo(x.ti),ton?[...D.CONSIGNES[ton.t],ton.par?nom(ton.par):'']:0]}}
      if(!m.ro){m.mes=B.slots.filter(s=>s.a===p.id).map(s=>[s.i,s.pg,typo(D.MOTS[s.ty].aide),...contexte(s),typo(s.o),ph==='antenne'?typo(s.f||valeur(s)):s.v==null?'':s.v,ph==='antenne'?(s.pg<=B.pos?2:1):0,s.sug.map(typo)]);m.fi=p.fini===B.k?1:0;
        m.ct=p.cartes.map(i=>[i,...D.CONSIGNES[i]]);m.cj=p.joue;m.cr=p.refus;m.ri=[B.rires.length,B.accus.length,seuil(),B.accus.some(a=>a.id===p.id)?1:0]}}
    if(ph==='vote'){m.L=B.cand.map(i=>{const s=B.slots[i],[a,b]=contexte2(s);return[i,a,typo(s.f),b,s.a===p.id?1:0]});m.v=B.votes.get(p.id)??null}
    if(ph==='bilan'){m.g=p.gain;m.det=p.det.map(d=>[d[0],d[1]]);m.ri=B.rp??B.rires.length;m.ok=p.ok?1:0;if(B.perle){const s=B.slots[B.perle.i];m.pe=[typo(s.f),nom(s.a),B.perle.n]}}}
  if(ph==='bilan'||ph==='fin')m.cl=[...J.values()].filter(q=>q.n&&(la(q.id)||q.pts)).sort((a,b)=>b.pts-a.pts).map(q=>[q.id,q.n,q.c,q.pts,q.gain]);
  if(ph==='fin'){m.ga=gage?[gage.n,gage.t,gage.x]:null;m.ti=titres}
  return m}
/* la phrase définitive autour d'un mot, pour le vote */
function contexte2(s){const p=B.pages[s.pg];let av='',ap='',vu=false;for(const x of p.P){if(x===s){vu=true;continue}const t=typeof x==='string'?x:(x.f||valeur(x));vu?ap+=t:av+=t}
  if(/[dD]e $/.test(av)&&/^[aeiouyéèêàâîïôûœ]/i.test(s.f))av=av.slice(0,-2)+'’';return[typo(av),typo(ap)]}
function diffuse(force){const T=now();if(!force&&T-derDiff<1)return;derDiff=T;for(const p of J.values())if(la(p.id))publie('/r/'+p.id,pour(p))}

/* ---------- dessin ---------- */
const cv=$('scene'),c=cv.getContext('2d');let W=0,H=0,dpr=1;
const TITRE='"Barlow Condensed","Arial Narrow",Impact,sans-serif',TXT='"Barlow Semi","Segoe UI",system-ui,sans-serif';
const IM={};for(const n of['fond','mur','alerte']){const i=new Image();i.src='img/'+n+'.webp';i.onload=()=>{IM[n]=i;teintes.clear()};}
const PL=window.PLATEAU||{mur:[.13654,.06364,.86346,.69544],bandeau:[.30693,.81389,.69307,.95118]};
let ox=0,oy=0,ech=1,mx=0,my=0,mw=1,mh=1,u=1;/* place de l'image du plateau et du mur d'images dans la fenêtre ; u = un centième de la hauteur du mur */
function taille(){W=innerWidth;H=innerHeight;dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3.7e6/(W*H)));cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  const iw=1920,ih=1080,M=PL.mur;ech=Math.max(W/iw,H/ih)*ZOOM;const besoin=(M[2]-M[0]+.04)*iw;if(besoin*ech>W)ech=W/besoin;
  ox=(W-iw*ech)/2;oy=ih*ech>H?Math.max(H-ih*ech,H*.03-M[1]*ih*ech):(H-ih*ech)/2;
  mx=ox+M[0]*iw*ech;my=oy+M[1]*ih*ech;mw=(M[2]-M[0])*iw*ech;mh=(M[3]-M[1])*ih*ech;u=mh/100}
addEventListener('resize',taille);
/* les lumières du mur et de l'alerte, teintées à la demande (image en niveaux de gris × couleur) */
const teintes=new Map();
function teinte(n,col){const k=n+col;let t=teintes.get(k);if(t)return t;if(!IM[n])return null;t=document.createElement('canvas');t.width=960;t.height=540;const x=t.getContext('2d');x.drawImage(IM[n],0,0,960,540);x.globalCompositeOperation='multiply';x.fillStyle=col;x.fillRect(0,0,960,540);if(teintes.size>40)teintes.clear();teintes.set(k,t);return t}
let coulMur='#2f6bff',coulAv='#2f6bff',tCoul=-9;
function couleurMur(col){if(col===coulMur)return;coulAv=coulMur;coulMur=col;tCoul=now()}
function plateau(T){c.fillStyle='#03050b';c.fillRect(0,0,W,H);if(!IM.fond)return;const w=1920*ech,h=1080*ech;c.drawImage(IM.fond,ox,oy,w,h);
  c.globalCompositeOperation='screen';const q=clamp((T-tCoul)/.8,0,1);
  if(q<1){const a=teinte('mur',coulAv);if(a){c.globalAlpha=1-q;c.drawImage(a,ox,oy,w,h)}}
  const b=teinte('mur',coulMur);if(b){c.globalAlpha=q;c.drawImage(b,ox,oy,w,h)}
  const al=alerte(T);if(al>.01){const r=teinte('alerte','#ff2a1a');if(r){c.globalAlpha=al;c.drawImage(r,ox,oy,w,h)}}
  c.globalAlpha=1;c.globalCompositeOperation='source-over'}
const alerte=T=>{if(!B||ph!=='antenne')return 0;const e=T-B.tRire;return e<0||e>3?0:(1-e/3)*(.55+.45*Math.cos(e*13))};
function ecrit(t,x,y,z,col,max,f=TITRE,al='center',gras=700){c.font=`${gras} ${z}px ${f}`;if(max){const w=c.measureText(t).width;if(w>max){z*=max/w;c.font=`${gras} ${z}px ${f}`}}c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y);return z}
function lignes(t,z,max,f=TXT,gras=600){c.font=`${gras} ${z}px ${f}`;const L=[];let l='';for(const m of String(t).split(' ')){const q=l?l+' '+m:m;if(l&&c.measureText(q).width>max){L.push(l);l=m}else l=q}if(l)L.push(l);return L}
function paragraphe(t,x,y,z,max,col,al='left',inter=1.22,f=TXT){const L=lignes(t,z,max,f);c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;L.forEach((l,i)=>c.fillText(l,x,y+i*z*inter));return L.length*z*inter}
const clair=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*.299+(n>>8&255)*.587+(n&255)*.114)>150};
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function logo(x,y,h){/* le petit canapé blanc sur fond rouge, et le nom de la chaîne */
  c.fillStyle='#e02b2b';rr(x,y,h,h,h*.2);c.fill();c.fillStyle='#fff';const s=(a,b,w,q,r)=>{rr(x+a*h,y+b*h,w*h,q*h,r*h);c.fill()};
  s(.2,.24,.6,.34,.09);s(.09,.42,.17,.3,.07);s(.74,.42,.17,.3,.07);s(.2,.54,.6,.2,.04);s(.19,.72,.07,.09,.01);s(.74,.72,.07,.09,.01);
  c.fillStyle='#e02b2b';c.fillRect(x+.3*h,y+.5*h,.4*h,.045*h);
  c.font=`700 ${h*.78}px ${TITRE}`;c.textAlign='left';c.textBaseline='middle';c.fillStyle='#fff';const t='TÉLÉ CANAPÉ';c.fillText(t,x+h*1.28,y+h*.54);return h*1.28+c.measureText(t).width}
function globe(T,cx,cy,R,al){c.save();c.globalAlpha=al;c.strokeStyle='#fff';c.lineWidth=Math.max(1,u*.16);c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();
  for(let i=1;i<6;i++){const y=cy-R+i*R/3,r=Math.sqrt(Math.max(0,R*R-(y-cy)**2));c.beginPath();c.ellipse(cx,y,r,r*.16,0,0,TAU);c.stroke()}
  for(let i=0;i<6;i++){const a=T*.12+i*Math.PI/6,r=Math.abs(Math.cos(a))*R;c.beginPath();c.ellipse(cx,cy,Math.max(.5,r),R,0,0,TAU);c.stroke()}c.restore()}
/* le fond du mur d'images : dégradé de la rubrique, globe filaire, faisceaux qui glissent */
function fondMur(T,col){const g=c.createLinearGradient(mx,my,mx+mw,my+mh);g.addColorStop(0,'#050a1c');g.addColorStop(1,'#0b1a44');c.fillStyle=g;c.fillRect(mx,my,mw,mh);
  const r=c.createRadialGradient(mx+mw*.78,my+mh*.3,0,mx+mw*.78,my+mh*.3,mw*.62);r.addColorStop(0,col+'cc');r.addColorStop(.55,col+'33');r.addColorStop(1,col+'00');c.fillStyle=r;c.fillRect(mx,my,mw,mh);
  globe(T,mx+mw*.83,my+mh*.52,mh*.62,.11);
  c.save();c.globalAlpha=.07;c.fillStyle='#fff';for(let i=0;i<5;i++){const x=mx+((T*(.018+i*.006)+i*.23)%1.3-.15)*mw;c.beginPath();c.moveTo(x,my);c.lineTo(x+mw*.05,my);c.lineTo(x-mw*.1,my+mh);c.lineTo(x-mw*.15,my+mh);c.fill()}c.restore();
  c.save();c.globalAlpha=.05;c.fillStyle='#fff';for(let y=my;y<my+mh;y+=u*2.2)c.fillRect(mx,y,mw,Math.max(1,u*.12));c.restore()}
function entete(T,titre){const h=u*12;c.fillStyle='rgba(3,6,18,.78)';c.fillRect(mx,my,mw,h);c.fillStyle=coulMur;c.fillRect(mx,my+h-u*.5,mw,u*.5);
  const l=logo(mx+u*2.4,my+u*2.2,u*7.4);if(titre)ecrit(titre,mx+u*2.4+l+u*3.5,my+h*.5,u*5.4,'#9fb6ee',mw*.3,TITRE,'left');
  const d=new Date(),hh=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');ecrit(hh,mx+mw-u*2.6,my+h*.5,u*6.4,'#fff',0,TITRE,'right');
  const direct=ph==='antenne';c.font=`700 ${u*4.6}px ${TITRE}`;const t=direct?'DIRECT':'PLATEAU',w=c.measureText(t).width+u*8,x=mx+mw-u*20-w;
  c.fillStyle=direct?'#e02b2b':'#33415f';rr(x,my+u*2.8,w,u*6.4,u*1.2);c.fill();c.fillStyle='#fff';if(!direct||Math.sin(T*5)>-.3){c.beginPath();c.arc(x+u*3,my+h*.5,u*1.1,0,TAU);c.fill()}ecrit(t,x+u*5.4,my+h*.52,u*4.6,'#fff',0,TITRE,'left')}
/* une plaque de nom : barre de couleur, prénom, mention */
function plaque(x,y,w,h,col,n,sous,al=1){c.save();c.globalAlpha=al;c.fillStyle='rgba(4,8,22,.9)';rr(x,y,w,h,h*.14);c.fill();c.fillStyle=col;rr(x,y,h*.22,h,h*.1);c.fill();
  ecrit(n,x+h*.5,y+h*(sous?.36:.52),h*(sous?.5:.56),'#fff',w-h*.7,TITRE,'left');if(sous)ecrit(sous,x+h*.5,y+h*.76,h*.26,'#9fb6ee',w-h*.7,TXT,'left',600);c.restore()}
function pastille(x,y,z,col,n,al=1){c.save();c.globalAlpha=al;c.font=`700 ${z}px ${TITRE}`;const w=c.measureText(n).width+z*1.9;c.fillStyle='rgba(4,8,22,.88)';rr(x,y-z*.75,w,z*1.5,z*.75);c.fill();c.fillStyle=col;c.beginPath();c.arc(x+z*.75,y,z*.36,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1;c.stroke();ecrit(n,x+z*1.35,y+z*.04,z,'#fff',0,TITRE,'left');c.restore();return w}
function rangee(L,y,z,al=1){/* des pastilles centrées, sur une ou deux lignes */
  c.font=`700 ${z}px ${TITRE}`;const ws=L.map(([n])=>c.measureText(n).width+z*1.9),max=mw-u*8;let rangs=[[]],l=0;ws.forEach((w,i)=>{if(l+w>max&&rangs[rangs.length-1].length){rangs.push([]);l=0}rangs[rangs.length-1].push(i);l+=w+z*.5});
  rangs.forEach((R,k)=>{const tot=R.reduce((a,i)=>a+ws[i]+z*.5,-z*.5);let x=mx+mw/2-tot/2;for(const i of R){pastille(x,y+k*z*1.8,z,L[i][1],L[i][0],al*(L[i][2]??1));x+=ws[i]+z*.5}});return rangs.length*z*1.8}
let qrU='',qrC=null;
function qr(){const r=new URLSearchParams(location.search).get('relais'),url=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(url===qrU)return qrC;qrU=url;const q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),z=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*z;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#050a1c';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*z,(j+m)*z,z,z);return qrC}

function ecranAttente(T){fondMur(T,'#2f6bff');entete(T,'LE JOURNAL');const L=presents(),x0=mx+u*4,y0=my+u*15.5,q=u*52;
  /* le QR code, à gauche */
  c.fillStyle='#fff';rr(x0,y0,q,q+u*12,u*2);c.fill();c.imageSmoothingEnabled=false;c.drawImage(qr(),x0+u*2,y0+u*2,q-u*4,q-u*4);c.imageSmoothingEnabled=true;
  ecrit('SCANNEZ POUR JOUER',x0+q/2,y0+q+u*2.4,u*6,'#e02b2b',q-u*4);ecrit(relaisOk<0?'connexion…':'code '+code,x0+q/2,y0+q+u*8,u*3.8,'#33415f',q-u*4,TXT,'center',600);
  /* le titre et les règles, à droite */
  const x=x0+q+u*6,w=mx+mw-u*4-x;let y=y0+u*6;ecrit('LE JOURNAL TÉLÉVISÉ FOU',x,y,u*13,'#fff',w,TITRE,'left');y+=u*10.5;
  ecrit('Interdit de rire à l’antenne',x,y,u*6,'#ffd23a',w,TITRE,'left');y+=u*10;
  const R=[['1','Chacun son tour, un présentateur lit le journal, debout à côté de l’écran, son téléphone à la main.'],['2','Avant chaque journal, les autres changent les mots de son prompteur depuis leur téléphone.'],['3','S’il rit, touchez « Il a ri ! ».']];
  for(const[n,t]of R){c.fillStyle='#e02b2b';c.beginPath();c.arc(x+u*2.8,y,u*2.8,0,TAU);c.fill();ecrit(n,x+u*2.8,y+u*.2,u*4.2,'#fff');c.font=`600 ${u*4.7}px ${TXT}`;y+=paragraphe(typo(t),x+u*7.6,y,u*4.7,w-u*8,'#e8eeff')+u*2.8}
  /* les invités */
  if(L.length)rangee(L.map(p=>[p.n,COULEURS[p.c][1]]),my+mh-u*(L.length>6?19.5:15),u*4.6);
  const t=depart?'À l’antenne dans '+Math.max(1,Math.ceil(depart-T))+'…':L.length?'Touchez « À l’antenne ! » sur un téléphone pour lancer le journal':'Scannez le code avec l’appareil photo de votre téléphone';
  c.fillStyle='rgba(3,6,18,.8)';c.fillRect(mx,my+mh-u*8,mw,u*8);ecrit(typo(t),mx+mw/2,my+mh-u*3.9,u*4.8,depart?'#ffd23a':'#fff',mw-u*8,TITRE)}

/* la pause de rédaction : qui écrit encore, qui a fini ; le texte en haut, le compte à rebours en bas */
function ecranRedac(T){const e=T-t0,pr=J.get(B.pres),col=pr?COULEURS[pr.c][1]:'#fff',n=pr?pr.n:'?',R=redacteurs(),fini=R.filter(p=>p.fini===B.k).length;fondMur(T,'#2f6bff');entete(T,'ÉDITION '+(faits+1)+' SUR '+nbJ);
  const q=lisse(clamp(e/.6,0,1));c.save();c.globalAlpha=q;globe(T*3,mx+mw*.5,my+mh*.55,mh*.34,.12);
  ecrit('CONFÉRENCE DE RÉDACTION',mx+mw/2,my+u*(22-3*(1-q)),u*10.5,'#fff',mw*.9);
  ecrit(typo('Le journal sera présenté par '+n.toUpperCase()),mx+mw/2,my+u*32.5,u*5.6,'#ffd23a',mw*.86);
  const wn=Math.min(mw*.5,u*46);c.fillStyle=col;c.fillRect(mx+mw/2-wn/2,my+u*37,wn,u*1);
  ecrit(typo('Sur vos téléphones : changez ses mots, puis touchez « J’ai fini ».'),mx+mw/2,my+u*45,u*4.8,'#fff',mw*.9,TXT,'center',600);
  ecrit(typo(n+', on ne regarde pas ! Va te placer debout à côté de l’écran.'),mx+mw/2,my+u*52,u*4.2,'#9fb6ee',mw*.9,TXT,'center',600);
  c.restore();
  /* une pastille par rédacteur : ses mots prêts, puis la coche quand il a fini */
  const hr=rangee(R.map(p=>{const S=B.slots.filter(s=>s.a===p.id),ok=p.fini===B.k;return[p.n+(ok?'  ✓':'  '+S.filter(s=>s.v!=null).length+'/'+S.length),COULEURS[p.c][1],ok?1:.72+.28*Math.sin(T*4)**2]}),my+u*63,u*5),X=duplex();
  if(X&&hr<u*19)ecrit(typo('En duplex dans ce journal : '+X.n.toUpperCase()+', en direct '+X.lieu),mx+mw/2,my+u*61.5+hr,u*3.9,'#ffd23a',mw*.86);
  const r=Math.max(0,fin-e),tous=R.length&&fini===R.length;c.fillStyle='rgba(3,6,18,.8)';c.fillRect(mx,my+mh-u*13,mw,u*13);
  ecrit(tous?'TOUT LE MONDE A FINI : GÉNÉRIQUE !':fini+' SUR '+R.length+(fini>1?' ONT FINI':' A FINI'),mx+mw/2,my+mh-u*8.8,u*5,tous?'#5ee08a':'#fff',mw-u*8,TITRE);
  ecrit(tous?'':typo('Le journal démarre quand tout le monde a fini, au plus tard dans '+(r>=60?Math.floor(r/60)+' min '+String(Math.floor(r%60)).padStart(2,'0'):Math.ceil(r)+' s')),mx+mw/2,my+mh-u*3.3,u*3.9,r<=15?'#ff5a4d':'#9fb6ee',mw-u*8,TITRE)}
function ecranGenerique(T){const e=T-t0,pr=J.get(B.pres),col=pr?COULEURS[pr.c][1]:'#fff';fondMur(T,'#2f6bff');entete(T,'ÉDITION '+(faits+1)+' SUR '+nbJ);
  const q=lisse(clamp(e/.7,0,1));c.save();c.globalAlpha=q;
  globe(T*3,mx+mw*.5,my+mh*.5,mh*(.34+.04*q),.16);
  ecrit('LE JOURNAL',mx+mw/2,my+u*(27-4*(1-q)),u*17,'#fff',mw*.8);ecrit('présenté par',mx+mw/2,my+u*40,u*4.6,'#9fb6ee',0,TXT,'center',600);
  const z=ecrit(pr?pr.n.toUpperCase():'?',mx+mw/2,my+u*50.5,u*13,'#fff',mw*.7),w=(c.measureText(pr?pr.n.toUpperCase():'?').width)+u*6;c.fillStyle=col;c.fillRect(mx+mw/2-w/2,my+u*58,w,u*1.3);
  c.restore();
  const F=redacteurs(),X=duplex();if(X)ecrit(typo('avec '+X.n.toUpperCase()+', en duplex '+X.lieu),mx+mw/2,my+u*66,u*4.6,'#ffd23a',mw*.86);
  if(F.length)rangee(F.map(p=>[p.n+'  ✓',COULEURS[p.c][1]]),my+u*(X?75:71.5),u*4.2);
  else ecrit('LA RÉGIE A CHANGÉ LES MOTS TOUTE SEULE',mx+mw/2,my+u*(X?75:68),u*3.8,'#ffd23a');
  const r=Math.max(0,fin-e);c.fillStyle='rgba(3,6,18,.8)';c.fillRect(mx,my+mh-u*13,mw,u*13);
  ecrit(typo((pr?pr.n:'')+', debout à côté de l’écran, face au public !'),mx+mw/2,my+mh-u*8.8,u*5,'#fff',mw-u*8,TITRE);
  ecrit('À L’ANTENNE DANS '+Math.ceil(r),mx+mw/2,my+mh-u*3.3,u*5,'#ff5a4d',mw-u*8,TITRE)}

/* la phrase en cours, mot après mot ; les mots changés sont surlignés de la couleur de leur auteur */
/* pose des mots sur des lignes centrées ou à gauche ; rend [lignes, taille]. La taille baisse jusqu'à tenir dans hmax. */
function pose(G,z,w,hmax,zmin,inter=1.38){for(;;){c.font=`600 ${z}px ${TXT}`;const esp=z*.27,L=[[]];let l=0;for(const g of G){const wg=g.reduce((a,[m])=>a+c.measureText(m).width,0);if(l&&l+esp+wg>w){L.push([]);l=0}L[L.length-1].push([g,wg]);l+=(l?esp:0)+wg}if(L.length*z*inter<=hmax||z<=zmin)return[L,z];z*=.93}}
/* dessine les mots ; marque(s) rend la couleur du surlignage ou rien ; vus = nombre de mots déjà dits */
function dessineMots(L,z,x,y,w,centre,marque,vus=1e9,al=1,inter=1.38){c.font=`600 ${z}px ${TXT}`;const esp=z*.27;let n=0,yy=y+z*inter/2;c.textBaseline='middle';c.textAlign='left';
  for(const R of L){const tot=R.reduce((a,[g,wg])=>a+wg+esp,-esp);let xx=centre?x+(w-tot)/2:x;
    for(const[g,wg]of R){const q=clamp(vus-n,0,1);n++;if(q>0){let x2=xx;for(const[m,s]of g){const wm=c.measureText(m).width,col=s!=null&&marque(s);
          if(col){const k=1+.25*(1-q)*(1-q);c.save();c.globalAlpha=al*q;c.translate(x2+wm/2,yy);c.scale(k,k);c.fillStyle=col;rr(-wm/2-z*.1,-z*.56,wm+z*.2,z*1.12,z*.16);c.fill();c.fillStyle=clair(col)?'#0a0f22':'#fff';c.fillText(m,-wm/2,z*.04);c.restore()}
          else{c.globalAlpha=al*q;c.fillStyle='#fff';c.fillText(m,x2,yy+z*.04)}x2+=wm}}
      xx+=wg+esp}yy+=z*inter}
  c.globalAlpha=1}
const coulMot=s=>{const S=B.slots[s];return S.auto||!S.a?'#b9c6e4':coul(S.a)};
/* la phrase en cours, mot après mot ; les mots changés sont surlignés de la couleur de leur auteur */
function phrase(T,pg,x,y,w,hmax,tout){const p=B.pages[pg];if(!p||!p.mots)return 0;const[L,z]=pose(p.mots,u*10.5,w,hmax,u*4.6),vus=tout?1e9:Math.max(0,(T-B.tPage-.25)*DEBIT);
  dessineMots(L,z,x,y+(hmax-L.length*z*1.38)/2,w,true,coulMot,vus);return Math.min(1,vus/Math.max(1,p.mots.length))}
function ecranAntenne(T){const pg=clamp(B.pos,0,B.pages.length-1),p=B.pages[pg],R=D.RUBRIQUES[p.r],pr=J.get(B.pres),e=T-B.tPage;couleurMur(R[1]);fondMur(T,R[1]);entete(T,'ÉDITION '+(faits+1)+' SUR '+nbJ);
  /* rubrique et titre, puis la consigne de la régie */
  let y=my+u*18.6;c.font=`700 ${u*5.8}px ${TITRE}`;const wr=c.measureText(R[0]).width+u*4.4,gl=lisse(clamp((T-(B.tDep||0))/.5,0,1));
  c.fillStyle=R[1];rr(mx+u*3,y-u*4,wr,u*8,u*.8);c.fill();ecrit(R[0],mx+u*5.2,y+u*.2,u*5.8,'#fff',0,TITRE,'left');
  if(p.ti){c.save();c.globalAlpha=gl;ecrit(typo(p.ti).toUpperCase(),mx+u*5+wr+(1-gl)*u*6,y+u*.2,u*6.2,'#fff',mw*(B.tons[p.d]?.5:.9)-wr,TITRE,'left');c.restore()}
  const ton=p.d>=0&&B.tons[p.d];if(ton){const C=D.CONSIGNES[ton.t],t=typo('CONSIGNE : '+C[1]),z=u*4.6;c.font=`700 ${z}px ${TITRE}`;const w=Math.min(mw*.46,c.measureText(t).width+z*4.2),x=mx+mw-u*3-w;
    c.fillStyle='#ffd23a';rr(x,y-u*4,w,u*8,u*.8);c.fill();c.font=`${z*1.15}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`;c.textAlign='left';c.textBaseline='middle';c.fillStyle='#000';c.fillText(C[0],x+z*.6,y+u*.3);ecrit(t,x+z*2.6,y+u*.2,z,'#141a30',w-z*3.2,TITRE,'left')}
  /* la phrase */
  const zx=mx+u*7,zw=mw-u*14,zy=my+u*25,zh=u*53;c.fillStyle='rgba(3,6,18,.55)';rr(zx-u*3,zy,zw+u*6,zh,u*1.6);c.fill();
  const dq=enDuplex(pg)?J.get(B.dx.id):null,bas=dq?u*6:0;/* pendant le duplex, la phrase laisse la place de l'étiquette */
  const fait=phrase(T,pg,zx,zy+u*1.5+bas,zw,zh-u*10-bas,!!REG.tele);
  /* qui a changé quoi : les auteurs apparaissent quand la phrase est dite */
  const A=[];for(const x of p.P)if(x.actif){const id=x.auto||!x.a?'':x.a;if(!A.includes(id))A.push(id)}
  if(A.length&&fait>=1)rangee(A.map(id=>[id?nom(id):'la régie',id?coul(id):'#b9c6e4']),zy+zh-u*5,u*3.8,clamp((e-.3-p.mots.length/DEBIT)*3+(REG.tele?9:0),0,1));
  /* fou rire ! */
  const er=T-B.tRire;if(er>=0&&er<2.6){const k=1+1.6*Math.max(0,1-er/.18),al=er>2.1?(2.6-er)/.5:1;c.save();c.translate(mx+mw/2,zy+zh*.46);c.rotate(-.06);c.scale(k,k);c.globalAlpha=al;c.fillStyle='#e02b2b';rr(-u*38,-u*10,u*76,u*20,u*2);c.fill();c.strokeStyle='#fff';c.lineWidth=u*.6;rr(-u*36.6,-u*8.6,u*73.2,u*17.2,u*1.4);c.stroke();ecrit('FOU RIRE !',0,B.auteursRire.length?-u*2:u*.6,u*13,'#fff');
    if(B.auteursRire.length)ecrit(typo('+'+PTS_RIRE+' pour '+B.auteursRire.map(nom).join(', ')),0,u*6,u*3.6,'#ffd23a',u*68,TXT,'center',600);c.restore()}
  /* le bas du mur : le présentateur, l'avancée du journal, le compteur de fous rires */
  const yb=my+mh-u*18.5;plaque(mx+u*3,yb,mw*.36,u*15,dq?COULEURS[dq.c][1]:pr?COULEURS[pr.c][1]:'#fff',dq?dq.n.toUpperCase():pr?pr.n.toUpperCase():'?',typo(dq?'en duplex, en direct '+B.dx.lieu:B.badge));
  if(dq){const t=typo('DUPLEX · EN DIRECT '+B.dx.lieu.toUpperCase()),z=u*3.8;c.font=`700 ${z}px ${TITRE}`;const w=c.measureText(t).width+z*2.4,cl=.6+.4*Math.sin(T*5)**2;c.fillStyle='#e02b2b';rr(zx-u*1.5,zy+u*1.5,w,z*1.7,z*.4);c.fill();c.globalAlpha=cl;c.fillStyle='#fff';c.beginPath();c.arc(zx-u*1.5+z*.8,zy+u*1.5+z*.85,z*.3,0,TAU);c.fill();c.globalAlpha=1;ecrit(t,zx-u*1.5+z*1.5,zy+u*1.5+z*.9,z,'#fff',0,TITRE,'left')}
  const N=B.pages.length,pw=mw*.2,px=mx+mw/2-pw/2+u*4;for(let i=0;i<N;i++){c.fillStyle=B.rires.includes(i)?'#e02b2b':i<=B.pos?'#fff':'rgba(255,255,255,.25)';rr(px+i*pw/N,yb+u*6.6,pw/N-u*.4,u*1.8,u*.5);c.fill()}
  const xr=mx+mw-u*3-mw*.2;c.fillStyle='rgba(4,8,22,.9)';rr(xr,yb,mw*.2,u*15,u*2);c.fill();ecrit('FOUS RIRES',xr+mw*.1,yb+u*3.4,u*3.8,'#9fb6ee');const sec=er>=0&&er<.5?1+.5*(1-er/.5):1;ecrit(String(B.rires.length),xr+mw*.1,yb+u*9.8,u*9*sec,B.rires.length?'#ff5a4d':'#fff');
  /* ceux qui viennent de toucher « Il a ri ! » */
  const AC=B.accus.filter(a=>T-a.t<FENETRE);if(AC.length){let x=xr-u*2;for(const a of AC){c.font=`700 ${u*3.2}px ${TITRE}`;const w=c.measureText(nom(a.id)).width+u*6;x-=w;pastille(x,yb+u*3.4-Math.min(1,(T-a.t)*3)*u*1,u*3.2,coul(a.id),nom(a.id));x-=u}
    ecrit(typo('Il a ri ! '+AC.length+'/'+seuil()),xr-u*2,yb+u*11,u*4.2,'#ffd23a',mw*.22,TITRE,'right')}
  if(B.absent&&T-B.absent>3){c.fillStyle='rgba(3,6,18,.85)';c.fillRect(mx,zy+zh*.3,mw,u*12);ecrit(typo('On a perdu le présentateur… (reprise de l’antenne ou fin du journal dans '+Math.max(0,Math.ceil(T_ABSENT-(T-B.absent)))+' s)'),mx+mw/2,zy+zh*.3+u*6,u*4,'#ffd23a',mw-u*8,TITRE)}}

function carteVote(i,x,y,w,h,n,voix,gagne){const s=B.slots[i],[a,b]=contexte2(s);c.fillStyle=gagne?'rgba(255,210,58,.16)':'rgba(3,6,18,.62)';rr(x,y,w,h,u*1.2);c.fill();if(gagne){c.strokeStyle='#ffd23a';c.lineWidth=u*.4;c.stroke()}
  c.fillStyle='#e02b2b';c.beginPath();c.arc(x+u*4,y+h/2,u*2.6,0,TAU);c.fill();ecrit(String(n),x+u*4,y+h/2+u*.2,u*3.8,'#fff');
  /* la phrase, avec le mot surligné de la couleur de son auteur */
  const wmax=w-u*(voix!=null?29:11),[L,z]=pose(enMots([[a,null],[s.f,1],[b,null]]),u*4.5,wmax,h-u*1.6,u*2.8,1.26);dessineMots(L,z,x+u*8.4,y+(h-L.length*z*1.26)/2,wmax,false,()=>coul(s.a),1e9,1,1.26);
  if(voix!=null){ecrit(nom(s.a),x+w-u*2.4,y+h*.34,u*3.4,'#fff',u*18,TITRE,'right');ecrit(pl(voix,'voix'),x+w-u*2.4,y+h*.7,u*3,voix?'#ffd23a':'#9fb6ee',u*18,TXT,'right',600)}}
function ecranVote(T){const e=T-t0;couleurMur('#a45cf0');fondMur(T,'#a45cf0');entete(T,'LA PERLE DU JOURNAL');
  ecrit('QUELLE EST LA PERLE DE CE JOURNAL ?',mx+mw/2,my+u*18.5,u*7,'#fff',mw-u*10);
  const n=B.cand.length,h=Math.min(u*15,(mh-u*36)/n-u*1.2);B.cand.forEach((i,k)=>carteVote(i,mx+u*5,my+u*24.5+k*(h+u*1.2),mw-u*10,h,k+1,null,false));
  const V=votants(),r=Math.max(0,fin-e);c.fillStyle='rgba(3,6,18,.8)';c.fillRect(mx,my+mh-u*9,mw,u*9);ecrit(typo('Votez sur vos téléphones : '+V.filter(p=>B.votes.has(p.id)).length+' sur '+V.length+'   ·   '+Math.ceil(r)+' s'),mx+mw/2,my+mh-u*4.4,u*5,'#ffd23a',mw-u*8,TITRE)}
function tableau(L,x,y,w,hmax,gains){const n=L.length,h=Math.min(u*9,hmax/Math.max(1,n));L.forEach((p,i)=>{const yy=y+i*h,rang=1+L.filter(q=>q.pts>p.pts).length;c.fillStyle=i%2?'rgba(3,6,18,.5)':'rgba(3,6,18,.7)';rr(x,yy,w,h-u*.5,u*.8);c.fill();
    ecrit(String(rang),x+h*.55,yy+h*.47,h*.56,'#9fb6ee');c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(x+h*1.45,yy+h*.45,h*.24,0,TAU);c.fill();
    ecrit(p.n,x+h*2,yy+h*.47,h*.6,'#fff',w-h*6.2,TITRE,'left');if(gains&&p.gain)ecrit('+'+p.gain,x+w-h*2.5,yy+h*.47,h*.5,'#6fe08a',0,TITRE,'right');ecrit(String(p.pts),x+w-h*.5,yy+h*.47,h*.64,'#ffd23a',0,TITRE,'right')})}
function ecranBilan(T){const e=T-t0,pr=J.get(B.pres),n=B.rires.length;couleurMur('#12a7a0');fondMur(T,'#12a7a0');entete(T,'LE BILAN');
  const x=mx+u*4,w=mw*.55,y=my+u*15.5;plaque(x,y,w,u*15,pr?COULEURS[pr.c][1]:'#fff',pr?pr.n.toUpperCase():'?',typo(n?fr(n)+' à l’antenne':'pas un seul fou rire : un visage de marbre !'));
  if(pr&&pr.gain)ecrit('+'+pr.gain,x+w-u*2.5,y+u*7.6,u*8,'#6fe08a',0,TITRE,'right');
  let yy=y+u*18.5;if(B.perle){ecrit('LA PERLE DU JOURNAL',x,yy+u*1.6,u*4.8,'#ffd23a',w,TITRE,'left');carteVote(B.perle.i,x,yy+u*5.5,w,u*19,'★',B.perle.n,true);yy+=u*28}
  else if(B.cand.length){ecrit('LES MOTS DE LA RÉGIE',x,yy+u*1.6,u*4.8,'#ffd23a',w,TITRE,'left');B.cand.slice(0,2).forEach((i,k)=>carteVote(i,x,yy+u*5.5+k*u*14.2,w,u*13,k+1,null,false));yy+=u*34}
  const F=[...J.values()].filter(p=>p.id!==B.pres&&p.gain>0).sort((a,b)=>b.gain-a.gain).slice(0,4);if(F.length&&yy<my+mh-u*22){ecrit('LES FARCEURS',x,yy+u*1.6,u*4.8,'#ffd23a',w,TITRE,'left');let xx=x;for(const p of F){xx+=pastille(xx,yy+u*8.5,u*4.4,COULEURS[p.c][1],p.n+'  +'+p.gain)+u}}
  const L=[...J.values()].filter(p=>p.n&&(la(p.id)||p.pts)).sort((a,b)=>b.pts-a.pts);ecrit('CLASSEMENT',mx+mw-u*4-mw*.36,y+u*1.8,u*4.8,'#9fb6ee',0,TITRE,'left');tableau(L,mx+mw-u*4-mw*.36,y+u*5.5,mw*.36,mh-u*33,true);
  const r=Math.max(0,fin-e),suite=faits>=nbJ?'Classement final':'Prochain journal';c.fillStyle='rgba(3,6,18,.8)';c.fillRect(mx,my+mh-u*8,mw,u*8);ecrit(typo(suite+' dans '+Math.ceil(r)+' s   ·   touchez « Suivant » pour aller plus vite'),mx+mw/2,my+mh-u*3.9,u*4.6,'#fff',mw-u*8,TITRE)}
function ecranFin(T){couleurMur('#e9a91c');fondMur(T,'#e9a91c');entete(T,'CLASSEMENT FINAL');const x=mx+u*4,w=mw*.4,y=my+u*15.5;
  ecrit('LE PALMARÈS',x,y+u*3,u*7.4,'#fff',w,TITRE,'left');tableau(classe,x,y+u*9,w,mh-u*34,false);
  const x2=x+w+u*5,w2=mx+mw-u*4-x2;let yy=y+u*3;
  /* d'abord le bêtisier (les perles de la soirée, une par une), puis les prix et le gage, qui restent */
  const e=T-t0,BT=[...betisier].sort((a,b)=>b.n-a.n||b.r-a.r).slice(0,4),ib=Math.floor(e/T_PERLE);
  if(ib<BT.length){const it=BT[ib],q=e-ib*T_PERLE,al=clamp(q/.35,0,1)*clamp((T_PERLE-q)/.35,0,1),hc=my+mh-u*12-(yy+u*6);
    ecrit('LE BÊTISIER DE LA SOIRÉE',x2,yy,u*5.2,'#ffd23a',w2,TITRE,'left');c.fillStyle='rgba(3,6,18,.62)';rr(x2,yy+u*6,w2,hc,u*1.6);c.fill();
    const[L,z]=pose(it.m,u*6.6,w2-u*8,hc-u*20,u*3.4);dessineMots(L,z,x2+u*4,yy+u*9,w2-u*8,true,()=>it.c,1e9,al);
    c.save();c.globalAlpha=al;ecrit(typo('Le mot de '+it.a),x2+w2/2,yy+u*6+hc-u*11.5,u*4.8,'#fff',w2-u*8,TITRE);ecrit(typo('dans le journal de '+it.p+(it.n?'  ·  '+pl(it.n,'voix'):'')),x2+w2/2,yy+u*6+hc-u*6.3,u*3.7,'#9fb6ee',w2-u*8,TXT,'center',600);c.restore();
    BT.forEach((b,k)=>{c.fillStyle=k===ib?'#ffd23a':'rgba(255,255,255,.3)';c.beginPath();c.arc(x2+w2/2+(k-(BT.length-1)/2)*u*3,yy+u*6+hc-u*2,u*.7,0,TAU);c.fill()})}
  else{ecrit('LES PRIX DE LA SOIRÉE',x2,yy,u*5.2,'#ffd23a',w2,TITRE,'left');yy+=u*7.2;
  for(const[t,n]of titres){ecrit(typo(t),x2,yy,u*4.6,'#cfdcff',w2*.42,TITRE,'left');ecrit(n,x2+w2*.45,yy,u*5.2,'#fff',w2*.55,TITRE,'left');yy+=u*6.6}
  if(gage){yy+=u*1.5;const hg=Math.max(u*24,my+mh-u*10-yy);c.fillStyle='rgba(224,43,43,.92)';rr(x2,yy,w2,hg,u*1.6);c.fill();ecrit(typo('LE GAGE DE '+gage.n.toUpperCase()),x2+u*3,yy+u*4.6,u*4.4,'#ffd23a',w2-u*6,TITRE,'left');ecrit(typo(gage.t),x2+u*3,yy+u*10.6,u*6.2,'#fff',w2-u*6,TITRE,'left');c.font=`600 ${u*4.4}px ${TXT}`;paragraphe(typo(gage.x),x2+u*3,yy+u*17,u*4.4,w2-u*6,'#fff')}}
  c.fillStyle='rgba(3,6,18,.8)';c.fillRect(mx,my+mh-u*8,mw,u*8);ecrit(typo('Touchez « Rejouer » sur un téléphone pour une nouvelle édition'),mx+mw/2,my+mh-u*3.9,u*4.6,'#fff',mw-u*8,TITRE)}
/* le bandeau qui défile sur le bureau */
let defile=0,bTxt='';
function bandeau(T,dt){const P=PL.bandeau,x=ox+P[0]*1920*ech,y=oy+P[1]*1080*ech,w=(P[2]-P[0])*1920*ech,h=(P[3]-P[1])*1080*ech;if(y>H)return;
  if(!bTxt)bTxt=melange(D.BANDEAU).map(typo).join('     ●     ')+'     ●     ';
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#0c1a48');g.addColorStop(1,'#060d26');c.fillStyle=g;c.fillRect(x,y,w,h);
  const z=h*.36;c.font=`700 ${z}px ${TITRE}`;const l=c.measureText(bTxt).width;defile=(defile+dt*h*.55)%l;c.fillStyle='#fff';c.textAlign='left';c.textBaseline='middle';for(let xx=x+h*1.9-defile;xx<x+w;xx+=l)c.fillText(bTxt,xx,y+h*.66);
  c.fillStyle='rgba(6,13,38,.94)';c.fillRect(x,y,w,h*.36);ecrit(typo(D.CHAINE.toUpperCase()+' · L’INFO QUI NE RIT JAMAIS'),x+w/2,y+h*.2,h*.2,'#9fb6ee',w*.9,TITRE);
  c.fillStyle='#e02b2b';c.fillRect(x,y+h*.36,h*1.7,h*.64);ecrit('INFO',x+h*.85,y+h*.69,z*.9,'#fff');c.restore()}
let der=performance.now()/1000;
function image(){const t=performance.now()/1000,dt=clamp(t-der,.001,.05);der=t;const T=now();c.setTransform(dpr,0,0,dpr,0,0);
  if(ph==='attente'||ph==='redac'||ph==='generique')couleurMur('#2f6bff');
  plateau(T);c.save();c.beginPath();c.rect(mx,my,mw,mh);c.clip();
  if(ph==='attente')ecranAttente(T);else if(ph==='redac')ecranRedac(T);else if(ph==='generique')ecranGenerique(T);else if(ph==='antenne')ecranAntenne(T);else if(ph==='vote')ecranVote(T);else if(ph==='bilan')ecranBilan(T);else ecranFin(T);
  /* léger reflet de dalle lumineuse */
  const g=c.createLinearGradient(mx,my,mx+mw*.5,my+mh);g.addColorStop(0,'rgba(255,255,255,.05)');g.addColorStop(.5,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(mx,my,mw,mh);c.restore();
  bandeau(T,dt);
  if(panne&&T-panne.t<45){const z=Math.max(11,H*.018);c.fillStyle='rgba(0,0,0,.7)';c.fillRect(0,H-z*1.8,W,z*1.8);ecrit('Incident n° '+nPannes+' : '+panne.m+' · le jeu continue',W/2,H-z*.9,z,'#ffb0a8',W*.96,TXT,'center',600)}}
let manuel=false;function boucle(){if(!manuel)try{image()}catch(x){try{c.restore();c.restore();c.restore()}catch(e){}if(!panne||now()-panne.t>5)incident(x)}requestAnimationFrame(boucle)}
setInterval(tickSur,100);

/* ---------- page : boutons, réglages, commandes communes de Geogame ---------- */
let repos=0;const calme=()=>{document.body.classList.remove('calme');clearTimeout(repos);repos=setTimeout(()=>{if($('panneau').hidden)document.body.classList.add('calme')},3500)};for(const e of['mousemove','pointerdown','keydown'])addEventListener(e,calme);calme();
addEventListener('pointerdown',()=>{SONS.demarre();musique()});addEventListener('keydown',()=>{SONS.demarre();musique()});
$('plein').onclick=()=>{SONS.demarre();musique();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});calme()};
$('reglages').onclick=()=>{$('panneau').hidden=false;coche()};$('ferme').onclick=()=>{$('panneau').hidden=true;calme()};
function coche(){for(const d of document.querySelectorAll('.choix'))for(const b of d.children)b.setAttribute('aria-pressed',String(REG[d.dataset.k]===+b.dataset.v))}
for(const d of document.querySelectorAll('.choix'))d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;regle(d.dataset.k,+b.dataset.v);if(d.dataset.k==='musique')musique();diffuse(true)});
$('zero').onclick=()=>{code=gen();ls('jt_code',code);J.clear();qrU='';accueil();relais();$('panneau').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panneau').hidden)$('ferme').click();if(!window.GEOGAME&&e.key==='ArrowRight'&&$('panneau').hidden&&!e.target.closest?.('input,button')){e.preventDefault();passe()}});
const geogame=()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>$('panneau').hidden&&(ph!=='attente'||presents().length>=MIN),suite:passe,nom:()=>ph==='attente'?'Lancer la partie':nomPasse()})};geogame();addEventListener('load',geogame,{once:true});
window.__ecran={J,REG,D,passe,image,recoit,avance,fige,pour,avanceHorloge:d=>{saut+=d},manuel:v=>{manuel=v},get ph(){return ph},get e(){return now()-t0},get B(){return B},get classe(){return classe},get gage(){return gage},get titres(){return titres},get code(){return code},get faits(){return[faits,nbJ]},get fin(){return fin},get betisier(){return betisier},get panne(){return panne}};
taille();relais();coche();boucle();Promise.all(['700 20px "Barlow Condensed"','600 20px "Barlow Semi"'].map(f=>document.fonts.load(f))).catch(()=>{});
}
