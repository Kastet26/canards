/* Le traducteur en direct : l'écran, pour le mur ou la télé. La salle d'un grand sommet : le mur d'images en haut, le pupitre à gauche,
   la cabine de l'interprète à droite. À chaque discours, un joueur est l'invité d'un pays inventé et parle sa langue (du charabia),
   un autre le traduit phrase par phrase, très sérieusement. Les autres imposent des mots à l'interprète et des consignes secrètes à
   l'orateur, réagissent, votent ; puis « le journal du soir » rediffuse le moment culte : la phrase d'origine, puis sa traduction.
   Les deux joueurs se tiennent debout à côté de l'écran, téléphone en main comme un micro. Personne à l'ordinateur.
   Pendant qu'on parle, l'écran se tait. */
{
/* ---------- réglages à retoucher après essai (secondes) ---------- */
const T_PREPA=45,/* choix des mots et des consignes, lecture des rôles : écourté dès que tout le monde est prêt */T_ENTREE=7.5,/* hymne */
  T_PARLE=24,T_TRAD=50,/* durées maximales d'une phrase et de sa traduction */MIN_TOUR=1.5,T_BRAVO=3.6,T_VOTE=26,T_NOTES=9,
  T_INTRO=3.4,/* indicatif du journal */ATT_PRISES=5,/* attente des voix avant la rediffusion */ATT_MAX=14,/* … quand une voix est en train d'arriver */SOURD=4,/* sans une syllabe entendue, l'écran écrit la phrase lui-même */T_REDIF=38,/* la rediffusion est coupée au-delà */T_FIN=90,AUTO=30,/* départ tout seul, après le deuxième téléphone */MAX=12,
  BONUS=15;/* points pour l'auteur du mot ou de la consigne du moment culte */
const REG={discours:0,phrases:4,mots:1,consignes:1,journal:1,lecture:1};
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,now=()=>performance.now()/1000+saut,
  melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L},uid=()=>Math.random().toString(36).slice(2,8),
  lisse=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
let saut=0;/* avance de l'horloge, pour les essais */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('tr_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('tr_code',code)}
try{Object.assign(REG,JSON.parse(ls('tr_reg')||'{}'))}catch(e){}
/* les invités et les pays déjà vus : on ne les retire qu'une fois tout le paquet passé, d'une séance à l'autre */
const SUITE={inv:[],pays:[]};try{Object.assign(SUITE,JSON.parse(ls('tr_suite')||'{}'))}catch(e){}
function tire(k,n){if(!Array.isArray(SUITE[k])||!SUITE[k].length||SUITE[k].some(i=>!(i>=0&&i<n)))SUITE[k]=melange([...Array(n).keys()]);const i=SUITE[k].pop();ls('tr_suite',JSON.stringify(SUITE));return i}

/* ---------- joueurs et téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1,mesCles=null;
if(VOIE.sur)VOIE.cles().then(k=>mesCles=k).catch(()=>{});
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/a/+',SUJET+code+'/d/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
/* réponse à un seul téléphone : par sa liaison directe si elle est ouverte, sinon par le relais */
const repond=(p,m,direct)=>{if(direct&&p.dc&&p.dc.readyState==='open')try{p.dc.send(JSON.stringify(m));return}catch(e){}publie('/r/'+p.id,m)};
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité',
  propreMot=t=>String(t||'').replace(/[\u0000-\u001f<>{}«»"]/g,'').replace(/\s+/g,' ').trim().slice(0,28);
const la=id=>{const p=J.get(id);return!!p&&now()-p.vu<12},presents=()=>[...J.values()].filter(p=>la(p.id)).sort((a,b)=>a.arrive-b.arrive),nom=id=>J.get(id)?.n||'?',coul=id=>COULEURS[J.get(id)?.c??0][1];
function nomLibre(n,id){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.n));if(!pris.has(n))return n;for(let i=2;;i++){const m=n.slice(0,10)+' '+i;if(!pris.has(m))return m}}
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(t.includes('/d/')){if(p){p.vu=now();if(m.sdp)signal(p,m);else vif(p,m,false)}return}
  if(!p){if(m.t==='quitte')return;if(J.size>=MAX){publie('/r/'+m.id,{plein:1});return}
    const pris=new Set([...J.values()].map(q=>q.c));let c=clamp(m.c|0,0,11);if(pris.has(c))c=hasard([...Array(12).keys()].filter(k=>!pris.has(k)));
    p={id:m.id,c,mic:false,niv:0,tNiv:-9,syl:-1,pret:false,pts:0,nO:[],nI:[],bonus:0,roles:0,tRe:-9,fait:new Map(),pc:null,dc:null,direct:false,cle:null,pub:'',tCle:-9,morc:new Map(),arrive:now()};J.set(m.id,p);SON.UI.entree();if(presents().length<2)auto=0}
  p.vu=now();const n=nettoie(m.n);if(p.brut!==n){p.brut=n;p.n=nomLibre(n,p.id)}
  if(t.includes('/j/')){const mic=!!m.mi;if(mic!==p.mic){p.mic=mic;diffuse(true)}
    if(typeof m.pub==='string'&&m.pub.length>40&&m.pub.length<200&&m.pub!==p.pub&&mesCles){p.pub=m.pub;p.cle=null;p.morc.clear();VOIE.secret(mesCles.prive,m.pub).then(k=>{if(p.pub===m.pub)p.cle=k}).catch(()=>{})}
    if(!m.ck&&mesCles&&now()-p.tCle>1.5){p.tCle=now();publie('/r/'+p.id,{cle:mesCles.pub})}}
  if(t.includes('/a/')&&typeof m.k==='string'&&m.k.length<20){if(!p.fait.has(m.k)){p.fait.set(m.k,1);if(p.fait.size>40)p.fait.delete(p.fait.keys().next().value);ACTIONS[m.t]?.(p,m);diffuse(true)}publie('/r/'+p.id,{k:m.k})}}
const ACTIONS={
  go(){if(ph==='attente'&&!depart&&presents().length>=1){depart=now()+3;SON.UI.touche()}},
  pret(p){if(ph==='prepa'&&!p.pret){p.pret=true;SON.UI.pret()}},
  /* le public choisit un mot à imposer (une des trois cartes, ou le sien), une consigne secrète ou le final */
  choix(p,m){if(ph!=='prepa'||!disc)return;const mi=disc.mi[p.id];if(!mi)return;let txt='';
    if(typeof m.x==='string'&&mi[0]==='m')txt=propreMot(m.x);else if(m.v>=0&&m.v<mi[1].length)txt=mi[1][m.v|0];
    if(!txt)return;if(!disc.choix.has(p.id))SON.UI.choix();disc.choix.set(p.id,[mi[0],txt]);p.pret=true},
  fini(p){if(ph==='parle'&&disc&&p.id===disc.o&&now()-t0>MIN_TOUR)traduit()},
  traduit(p){if(ph==='traduit'&&disc&&p.id===disc.i&&now()-t0>MIN_TOUR)suivante()},
  /* o, i : notes de 1 à 5 pour l'orateur et l'interprète (le public seulement) ; m : le moment culte */
  vote(p,m){if(ph!=='vote'||!disc)return;const acteur=p.id===disc.o||p.id===disc.i,v={m:clamp(m.m|0,0,disc.N-1)};
    if(!acteur){v.o=clamp(m.o|0,1,5);v.i=clamp(m.i|0,1,5)}if(!disc.votes.has(p.id))SON.UI.vote();disc.votes.set(p.id,v)},
  rejoue(){if(ph==='fin'&&now()-t0>2)lance()},
  quitte(p){fermeDirect(p);J.delete(p.id)}};

/* ---------- messages vifs : niveau du micro et syllabes, réactions, morceaux de prise chiffrés ---------- */
function vif(p,m,direct){
  if(m.ping){if(direct)repond(p,{pong:1},true);return}
  if(typeof m.nv==='number'){p.niv=clamp(m.nv,0,9)/9;p.tNiv=now();
    if(typeof m.sy==='number'){const n=m.sy|0;if(p.syl>=0&&n>p.syl&&ph==='parle'&&disc&&p.id===disc.o){const V=disc.vo[disc.x];if(V)V.reel=true;entend(Math.min(6,n-p.syl))}p.syl=n}return}
  if(typeof m.re==='number')return reaction(p,m.re|0);
  if(Array.isArray(m.v)&&m.v.length===5){const[u,i,j,nm,d]=m.v;if(typeof u!=='string'||u.length>12||!(nm>0&&nm<=90)||!(j>=0&&j<nm)||typeof d!=='string'||d.length>9200||!p.cle)return;
    if(window.__perte&&Math.random()<window.__perte)return;/* pour les essais : un relais qui perd des messages */
    const k=u+'|'+(i|0);let q=p.morc.get(k);if(!q||q.nm!==nm){if(p.morc.size>60)p.morc.clear();q={nm,L:[],n:0,u,i:i|0,t:0,dem:0};p.morc.set(k,q)}
    if(q.L[j]===undefined){q.L[j]=d;q.n++}p.tVol=q.t=now();
    /* la fin de la prise est là mais il y a des trous : on réclame tout de suite ces morceaux-là au téléphone */
    if(q.n<nm&&j===nm-1)reclame(p,q);
    if(q.n===nm){p.morc.delete(k);let o;try{const B=q.L.map(VOIE.deb64),t=B.reduce((a,b)=>a+b.length,0);o=new Uint8Array(t);let x=0;for(const b of B){o.set(b,x);x+=b.length}}catch(e){return}
      VOIE.dechiffre(p.cle,o).then(c=>extrait(p,VOIE.ouvre(c),false)).catch(()=>{})}}}
/* une prise à trous : l'écran réclame au téléphone les morceaux qui manquent (ils sont les mêmes à chaque envoi). Sans attendre
   le renvoi complet : dès que plus rien n'arrive depuis une seconde, et au plus toutes les deux secondes et demie. */
function reclame(p,q){const M=[];for(let x=0;x<q.nm&&M.length<40;x++)if(q.L[x]===undefined)M.push(x);q.dem=now();if(M.length)repond(p,{mq:[q.u,q.i,M]},false)}
setInterval(()=>{const T=now();for(const p of J.values())for(const q of p.morc.values())if(q.n<q.nm&&T-q.t>1&&T-q.dem>2.5&&T-q.t<40)reclame(p,q)},400);
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(p,m){if(!VOIE.directOk||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;dc.binaryType='arraybuffer';const colle=VOIE.recolle(),ouvert=()=>{if(p.dc===dc){p.direct=true;diffuse(true)}};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc){p.direct=false;diffuse(true)}};
      dc.onmessage=e=>{if(J.get(p.id)!==p)return;p.vu=now();if(typeof e.data==='string'){let q;try{q=JSON.parse(e.data)}catch(_){return}if(q)vif(p,q,true)}else{p.tVol=now();const o=colle(e.data);if(o)extrait(p,VOIE.ouvre(o),true)}}});
    if(p.sigK!==m.k){o.pc.close();return}p.pc=o.pc;publie('/r/'+p.id,{sdp:o.sdp,kd:m.k})}catch(e){}}
/* le public réagit pendant le discours : 0 bravo, 1 rire, 2 photo (un flash dans la salle) */
const REAC=[],MOTS_REAC=['Bravo !','Ha ha !','Clic !'];let tFlash=-9,fFlash=0;
function flash(f=1){tFlash=now();fFlash=f}
function reaction(p,k){if(!disc||!['entree','parle','traduit','bravo'].includes(ph)||now()-p.tRe<.45)return;p.tRe=now();k=clamp(k,0,2);
  REAC.push({c:p.c,k,t:now(),x:Math.random(),n:p.n});if(REAC.length>40)REAC.shift();disc.reac[disc.x]=(disc.reac[disc.x]||0)+1;if(k===2){flash(.8);if(ph!=='parle'&&ph!=='traduit')SON.UI.flash()}}

/* ---------- la transcription en direct : chaque syllabe entendue devient une syllabe de la langue du pays ---------- */
function debutVO(){disc.vo[disc.x]={t:'',n:0,max:2,tDer:-9,deb:true,np:0,r:alea(disc.g+disc.x*977+1),faux:0,tPop:-9}}
function ponct(P,V){const k=P.cris[V.np++%P.cris.length];return k==='!'||k==='?'?'\u202f'+k:k}
function entend(k){const V=disc.vo[disc.x],P=PAYS[disc.p];if(!V)return;const T=now();
  for(let i=0;i<k;i++){const trou=T-V.tDer;
    if(V.t&&trou>1.15){V.t+=ponct(P,V)+' ';V.deb=true;V.n=0}else if(V.n&&(trou>.34||V.n>=V.max)){V.t+=' ';V.n=0}
    if(!V.n)V.max=1+(V.r()*V.r()*4.3|0);
    const debut=V.t.slice(V.t.lastIndexOf(' ')+1);let s=syllabe(P,V.r,V.n===V.max-1&&V.max>1);for(let e=0;e<8&&grossier(debut+s);e++)s=syllabe(P,V.r,false);
    V.t+=V.deb?maj(s):s;V.deb=false;V.n++;V.tDer=T;V.tPop=T}
  if(V.t.length>420)V.t='…'+V.t.slice(-300).replace(/^\S*\s/,'')}
function finVO(){const V=disc.vo[disc.x];if(V&&V.t&&!/[.!?…]$/.test(V.t))V.t+=ponct(PAYS[disc.p],V)}
/* un orateur sans micro, ou dont le micro n'a fait entendre aucune syllabe au bout de SOURD secondes (micro presque muet) :
   l'écran invente le rythme de sa phrase (par bouffées), pour que le mur vive quand même. Dès qu'une vraie syllabe arrive, il s'arrête. */
function faux(p,parle){const V=disc.vo[disc.x]||{};if(!V.fx)V.fx={on:true,fin:now()+.6+Math.random()*1.4};const F=V.fx,T=now();
  if(T>F.fin){F.on=!F.on;F.fin=T+(F.on?.7+Math.random()*1.8:.35+Math.random()*.7)}
  p.niv=F.on?.35+Math.random()*.6:0;p.tNiv=T;if(parle&&F.on&&Math.random()<.5)entend(1)}

/* ---------- la séance ---------- */
/* disc : le discours en cours. o, i : orateur et interprète ; p : pays ; w, c : mots imposés et consignes [texte, auteur] ;
   mi : missions du public {id: [genre, trois cartes]} ; choix : réponses ; vo : transcriptions ; dur : durées ; clips : prises reçues */
let ph='attente',t0=now(),fin=0,depart=0,auto=0,partie=0,disc=null,tot=0,enTraitement=0,palmares=[],prix=[],gage=null,REC=null;
const dejaMots=new Set(),dejaCons=new Set();
function phase(n,d=0){ph=n;t0=now();fin=d;for(const p of J.values())p.pret=false;$('suite').hidden=n==='attente'||!!window.GEOGAME;diffuse(true)}
function coupeJournal(){if(disc&&disc.jr){disc.jr.fin();disc.jr=null}}
function accueil(){coupeJournal();disc=null;depart=0;auto=0;phase('attente')}
function lance(){const n=presents().length;if(n<1)return accueil();coupeJournal();partie++;for(const p of J.values()){p.pts=0;p.nO=[];p.nI=[];p.bonus=0;p.roles=0}
  tot=REG.discours||clamp(n,2,6);REC={moulin:{v:0},eclair:{v:99},invention:{v:0},mots:new Map()};dejaMots.clear();dejaCons.clear();prepare(0)}
function pioche(L,n,deja){let P=L.filter(x=>!deja.has(x));if(P.length<n){deja.clear();P=[...L]}const R=melange(P).slice(0,n);for(const x of R)deja.add(x);return R}
/* un nouveau discours : les rôles tournent dans l'ordre d'arrivée. Quand il y a assez de discours, chacun fait les deux rôles
   (pas de 1) ; sinon on avance de deux en deux, pour que le plus de monde possible passe au moins une fois */
function prepare(k){const L=presents(),n=L.length;if(!n)return accueil();const pas=tot+1>=n?1:2,o=L[(k*pas+partie)%n],it=L[(k*pas+partie+1)%n],inv=INVITES[tire('inv',INVITES.length)],ip=tire('pays',PAYS.length),g=(Math.random()*1e9)|0;
  disc={u:uid(),k,no:k+1,o:o.id,i:it.id,N:REG.phrases,x:0,p:ip,g,nom:nomInvite(PAYS[ip],alea(g)),h:inv.h||'Son Excellence',q:inv.q,s:inv.s,w:[],c:[],mi:{},choix:new Map(),vo:[],dur:[],clips:[],reac:[],votes:new Map(),res:null,jr:null,titre:''};
  /* les missions du public : un mot à imposer, une consigne secrète, à tour de rôle ; le cinquième choisit le final */
  const Sp=L.filter(p=>p!==o&&p!==it);Sp.forEach((p,j)=>{let g_=REG.mots&&REG.consignes?(j===4?'f':j%2?'c':'m'):REG.mots?'m':REG.consignes?(j===2?'f':'c'):'';
    if(g_)disc.mi[p.id]=[g_,g_==='m'?pioche(MOTS,3,dejaMots):g_==='c'?pioche(CONSIGNES,3,dejaCons):melange(FINALS).slice(0,3)]});
  SON.UI.annonce();couleurMur(teinteDe(PAYS[ip]));phase('prepa',T_PREPA*REG.lecture)}
/* fin de la préparation : on range les mots et les consignes, ceux du public d'abord, le protocole complète */
function ouverture(){const D=disc,N=D.N,C=melange([...D.choix.entries()]),de=g=>C.filter(([,v])=>v[0]===g).map(([id,v])=>[v[1],id]);
  if(REG.mots){D.w=de('m').slice(0,N);const pris=new Set(D.w.map(x=>x[0]));while(D.w.length<N){const m=pioche(MOTS,1,dejaMots)[0];if(!pris.has(m)){pris.add(m);D.w.push([m,''])}}D.w=melange(D.w)}else D.w=Array(N).fill(null);
  if(REG.consignes){D.c=de('c').slice(0,N-1);const pris=new Set(D.c.map(x=>x[0]));while(D.c.length<N-1){const m=pioche(CONSIGNES,1,dejaCons)[0];if(!pris.has(m)){pris.add(m);D.c.push([m,''])}}D.c=melange(D.c);D.c.push(de('f')[0]||[hasard(FINALS),''])}else D.c=Array(N).fill(null);
  for(const id of[D.o,D.i]){const p=J.get(id);if(p)p.roles++}
  SON.hymne(PAYS[D.p],D.g);for(let i=0;i<5;i++)setTimeout(()=>{if(ph==='entree')flash(.5+Math.random()*.5)},700+i*900+Math.random()*500);phase('entree',T_ENTREE)}
function parle(){debutVO();SON.UI.tour(0);phase('parle',T_PARLE)}
function traduit(){disc.dur[2*disc.x]=now()-t0;finVO();SON.UI.tour(1);phase('traduit',T_TRAD)}
function suivante(){disc.dur[2*disc.x+1]=now()-t0;if(disc.x<disc.N-1){disc.x++;parle()}else bravo()}
function bravo(){SON.applaudis(3.2);flash(1);phase('bravo',T_BRAVO)}
const public_=()=>presents().filter(p=>p.id!==disc.o&&p.id!==disc.i);
function vote(){if(!public_().length)return resultat();phase('vote',T_VOTE)}
/* une prise arrive d'un téléphone : on accuse réception, on la nettoie (hors de l'image en cours) et on la range */
function extrait(p,r,direct){if(!r||!disc)return;const e=r.e,D=disc;if(e.u!==D.u)return;const k=e.i|0;if(k<0||k>=D.N*2||(k%2?p.id!==D.i:p.id!==D.o))return;repond(p,{vu:[e.u,e.i]},direct);
  if(D.clips[k]!==undefined)return;D.clips[k]=null;enTraitement++;setTimeout(()=>{try{D.clips[k]=SON.traite(r.x,e.fe,!!e.q)}catch(_){}enTraitement--},0)}
function resultat(){const D=disc,S=[...D.votes.entries()],sp=S.filter(([,v])=>v.o),moy=k=>sp.length?sp.reduce((a,[,v])=>a+v[k],0)/sp.length:0,cm=Array(D.N).fill(0);for(const[,v]of S)cm[v.m]++;
  /* le moment culte : le plus de voix, puis le plus de réactions, puis la plus longue traduction */
  const score=i=>cm[i]*1000+(D.reac[i]||0)*10+(D.dur[2*i+1]||0)/100;let m=0;for(let i=1;i<D.N;i++)if(score(i)>score(m))m=i;
  D.res={o:+moy('o').toFixed(2),i:+moy('i').toFixed(2),m,nv:sp.length,cm};
  const O=J.get(D.o),I=J.get(D.i);if(sp.length){if(O){O.pts+=Math.round(D.res.o*20);O.nO.push(D.res.o)}if(I){I.pts+=Math.round(D.res.i*20);I.nI.push(D.res.i)}}
  D.bonus=[];for(const L of[D.w,D.c]){const a=L[m]&&L[m][1];if(a&&J.has(a)&&S.length){J.get(a).pts+=BONUS;J.get(a).bonus++;D.bonus.push(a)}}
  if(D.w[m]&&D.w[m][1])REC.mots.set(D.w[m][1],(REC.mots.get(D.w[m][1])||0)+1);
  /* les records de la séance */
  let so=0,st=0;for(let i=0;i<D.N;i++){const a=D.dur[2*i]||0,b=D.dur[2*i+1]||0;so+=a;st+=b;if(b>REC.moulin.v)REC.moulin={v:b,id:D.i};if(a>.5&&a<REC.eclair.v)REC.eclair={v:a,id:D.o}}
  if(so>2&&st/so>REC.invention.v)REC.invention={v:st/so,id:D.i};D.taux=so>1?Math.round(st/so*100):0;D.so=so;D.st=st;
  const fill=t=>typo(t).replace(/\{MOT\}/g,(D.w[m]?D.w[m][0]:'').toUpperCase()).replace(/\{mot\}/g,D.w[m]?D.w[m][0]:'').replace(/\{nom\}/g,D.nom).replace(/\{qui\}/g,D.q).replace(/\{de\}/g,PAYS[D.p].de).replace(/\{pays\}/g,PAYS[D.p].nom).replace(/\{interp\}/g,nom(D.i)).replace(/\{orateur\}/g,nom(D.o));
  D.titre=fill(hasard(D.w[m]?TITRES_MOT:TITRES_SANS));D.titre=D.titre.charAt(0).toUpperCase()+D.titre.slice(1);D.bref=melange(BANDEAU).map(typo).join('   ●   ');
  if(sp.length){SON.roulement(1.5);phase('notes',T_NOTES)}else journal()}
/* le journal du soir : l'indicatif, puis la rediffusion du moment culte dès que les deux prises sont là */
function journal(){const D=disc;if(!REG.journal)return apres();SON.indicatif();D.jr=null;D.jrVu=false;phase('journal',T_INTRO+ATT_MAX+1)}
function apres(){coupeJournal();if(disc.no<tot&&presents().length)prepare(disc.k+1);else finale()}
function finale(){const L=presents(),joue=L.some(p=>p.pts>0);palmares=L.sort((a,b)=>b.pts-a.pts).map(p=>[p.id,p.pts]);prix=[];
  const meilleur=k=>{let b=null,v=0;for(const p of L){if(!p[k].length)continue;const m=p[k].reduce((a,x)=>a+x,0)/p[k].length;if(m>v){v=m;b=p}}return b?[b.id,v.toFixed(1).replace('.',',')+' sur 5']:null};
  const ajoute=(k,r)=>{if(r&&J.has(r[0]))prix.push([k,r[0],r[1]])};
  ajoute('orateur',meilleur('nO'));ajoute('interprete',meilleur('nI'));
  if(REC.moulin.id)ajoute('moulin',[REC.moulin.id,Math.round(REC.moulin.v)+' secondes']);if(REC.eclair.id)ajoute('eclair',[REC.eclair.id,REC.eclair.v.toFixed(1).replace('.',',')+' secondes']);
  if(REC.mots.size){const[id,n]=[...REC.mots.entries()].sort((a,b)=>b[1]-a[1])[0];ajoute('mot',[id,n>1?n+' moments cultes':'1 moment culte'])}
  if(REC.invention.id&&REC.invention.v>1.5)ajoute('invention',[REC.invention.id,'× '+REC.invention.v.toFixed(1).replace('.',',')]);
  gage=joue&&palmares.length>=3?[palmares[palmares.length-1][0],typo(hasard(GAGES))]:null;SON.UI.palme();SON.applaudis(3,.7);phase('fin',T_FIN)}
/* touche « la suite » : avance d'une étape */
function passe(){({attente(){if(presents().length>=1)depart=now()},prepa:ouverture,entree:parle,parle:traduit,traduit:suivante,bravo:vote,vote:resultat,notes:journal,journal:apres,fin:accueil})[ph]?.()}
const nomPasse=()=>ph==='attente'?'Lancer la partie':ph==='fin'?'Rejouer':'Passer';
const tous=(L,f)=>L.length>0&&L.every(f);
function tick(){const T=now(),e=T-t0,r=fin-e,D=disc;
  for(const p of J.values())if(T-p.vu>(ph==='attente'||ph==='fin'?25:150)){fermeDirect(p);J.delete(p.id)}
  /* l'orateur ou l'interprète est parti : on recompose le duo avant le discours, on l'arrête s'il avait commencé */
  if(D&&['prepa','entree','parle','traduit'].includes(ph)&&(!la(D.o)||!la(D.i))){if(!presents().length)return accueil();if(ph==='prepa'||ph==='entree')return prepare(D.k);tot=Math.max(tot,D.no);return apres()}
  if(ph==='attente'){const n=presents().length;if(n>=2){if(!auto)auto=T+AUTO}else auto=0;if(depart&&T>=depart)lance();else if(!depart&&auto&&T>=auto)lance()}
  else if(ph==='prepa'){const Sp=public_(),duo=[D.o,D.i].every(id=>J.get(id)?.pret);if(r<=0||(e>3&&duo&&Sp.every(p=>!D.mi[p.id]||D.choix.has(p.id))))ouverture()}
  else if(ph==='entree'){if(r<=0)parle()}
  else if(ph==='parle'){const p=J.get(D.o),V=D.vo[D.x];if(p&&(!p.mic||(V&&!V.reel&&e>SOURD)))faux(p,true);if(r<=0)traduit()}
  else if(ph==='traduit'){const p=J.get(D.i);if(p&&!p.mic)faux(p,false);if(r<=0)suivante()}
  else if(ph==='bravo'){if(r<=0)vote()}
  else if(ph==='vote'){const L=presents();if(r<=0||(e>2.5&&tous(L,p=>D.votes.has(p.id))))resultat()}
  else if(ph==='notes'){if(r<=0)journal()}
  else if(ph==='journal'){const m=D.res.m,a=D.clips[2*m],b=D.clips[2*m+1],la_=x=>x&&x.x,recue=(id,x)=>!J.get(id)?.mic||(x!==undefined&&x!==null),
      /* une voix du moment culte est-elle en route (morceaux déjà là, ou envoi en cours il y a un instant) ? */
      vol=(id,k,x)=>{const p=J.get(id);return!!p&&(x===undefined||x===null)&&(p.morc.has(D.u+'|'+k)||T-(p.tVol||-9)<1.5)},att=enTraitement||vol(D.o,2*m,a)||vol(D.i,2*m+1,b)?ATT_MAX:ATT_PRISES;
    if(!D.jr&&!D.jrVu&&e>=T_INTRO&&((!enTraitement&&recue(D.o,a)&&recue(D.i,b))||e>=T_INTRO+att)){D.jrVu=true;
      if(la_(a)||la_(b)){SON.ouvre();D.jr=SON.rejoue(a,b);D.jrT=T;fin=e+Math.min(D.jr.duree,T_REDIF)+2.2;diffuse(true)}else fin=e+4.5}
    if(D.jrVu&&r<=0)apres()}
  else if(ph==='fin'){if(r<=0)accueil()}
  diffuse()}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<1)return;derDiff=T;const r=ph==='attente'?(depart?depart-T:auto?auto-T:0):fin?Math.max(0,fin-(T-t0)):0,D=disc;
  const m={ph,k:partie,t:+r.toFixed(2),dep:depart?1:0,jo:presents().map(p=>[p.id,p.n,p.c,p.mic?1:0,p.pret?1:0,p.direct?1:0])};
  if(D){const x=D.x,tard=['bravo','vote','notes','journal'].includes(ph),nw=tard?D.N:ph==='parle'||ph==='traduit'?x+1:0,nc=tard?D.N:ph==='entree'?1:ph==='parle'?x+1:ph==='traduit'?Math.min(D.N,x+2):0;
    m.d={u:D.u,no:D.no,tot,o:D.o,i:D.i,N:D.N,x,p:D.p,nom:D.nom,h:D.h,q:D.q,s:D.s,w:D.w.slice(0,nw),c:D.c.slice(0,nc)};
    if(ph==='prepa'){m.mi=D.mi;m.ch=[...D.choix.keys()]}
    if(ph==='vote')m.vt=[...D.votes.keys()];
    if(D.res&&(ph==='notes'||ph==='journal'))m.res={o:D.res.o,i:D.res.i,m:D.res.m,nv:D.res.nv}}
  if(ph==='fin'){m.pal=palmares;m.prix=prix;m.gage=gage}
  publie('/e',m)}

/* ---------- l'image ---------- */
const cv=$('gl'),c=cv.getContext('2d');let W=0,H=0,dpr=1,ox=0,oy=0,ech=1,mx=0,my=0,mw=1,mh=1,u=1,LW=220;
const SA=window.SALLE||{mur:[.15269,.04917,.84731,.60918],enseigne:[.72037,.61338,.85699,.63493],vitre:[.6936,.64417,.87954,.85418],pupitre:[.23421,.72876],sol:.93918};
const IM={};for(const n of['fond','mur','pupitre','cabine','flash']){const i=new Image();i.src='img/'+n+'.webp';i.onload=()=>{IM[n]=i;teintes.clear()}}
function taille(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(3.7e6/(W*H)));cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  const M=SA.mur;ech=Math.max(W/1920,H/1080);const besoin=(M[2]-M[0]+.03)*1920;if(besoin*ech>W)ech=W/besoin;
  ox=(W-1920*ech)/2;oy=1080*ech>H?0:(H-1080*ech)/2;mx=ox+M[0]*1920*ech;my=oy+M[1]*1080*ech;mw=(M[2]-M[0])*1920*ech;mh=(M[3]-M[1])*1080*ech;u=mh/100;LW=mw/u}
addEventListener('resize',taille);taille();
const TITRE='"Cinzel",Georgia,serif',TXT='"Barlow Semi",system-ui,sans-serif',ETQ='"Barlow Condensed","Barlow Semi",system-ui,sans-serif',VO='"Playfair",Georgia,serif';
const ACCUEIL='#3a56c8',OR='#e9c46a',BLANC='#fbf6ea',DOUX='#b9c0d8',ROUGE='#e23b2e';
const police=(z,f=TXT,g=600,it='')=>{c.font=it+g+' '+z+'px '+f};
function ecrit(t,x,y,z,col,{f=TXT,g=600,al='center',max=0,ombre=0,base='middle',it='',esp=0}={}){police(z,f,g,it);c.textAlign=al;c.textBaseline=base;c.fillStyle=col;if('letterSpacing'in c)c.letterSpacing=esp?esp+'px':'0px';const w=c.measureText(t).width,k=max&&w>max?max/w:1;
  c.save();c.translate(x,y);if(k<1)c.scale(k,1);if(ombre){c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=ombre;c.shadowOffsetY=ombre*.2}c.fillText(t,0,0);c.restore();if('letterSpacing'in c)c.letterSpacing='0px';return w*k}
function lignes(t,z,max,f=TXT,g=600,it=''){police(z,f,g,it);const M=String(t).split(' '),L=[];let l='';for(const m of M){const e=l?l+' '+m:m;if(c.measureText(e).width>max&&l){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
function bloc(t,x,y,z,max,col,o={}){const L=lignes(t,z,max,o.f,o.g,o.it).slice(0,o.n||9),inter=o.inter||1.2;L.forEach((l,i)=>ecrit(l,x,y+i*z*inter,z,col,{...o,max}));return L.length*z*inter}
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2))}
const hex=h=>{const n=parseInt(h.slice(1),16);return[n>>16,(n>>8)&255,n&255]},lum=h=>{const[r,g,b]=hex(h);return r*.3+g*.59+b*.11},clair=h=>lum(h)>150,
  mele=(a,b,k)=>{const A=hex(a),B=hex(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*k)).join(',')+')'};
function etoile(x,y,r,plein){const trace=()=>{c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*TAU/10,q=i%2?r*.42:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath()};
  trace();c.fillStyle='rgba(255,255,255,.14)';c.fill();if(plein>0){c.save();c.beginPath();c.rect(x-r,y-r,2*r*clamp(plein,0,1),2*r);c.clip();trace();c.fillStyle=OR;c.fill();c.restore()}}

/* ---------- les drapeaux (inventés), peints une fois puis agités ---------- */
const EMBLEMES={
  eclair(d){d.beginPath();[[.15,-1],[-.55,.12],[-.08,.12],[-.3,1],[.55,-.2],[.08,-.2],[.4,-1]].forEach(([x,y],i)=>i?d.lineTo(x,y):d.moveTo(x,y));d.closePath();d.fill()},
  nuage(d){d.beginPath();d.arc(-.45,.15,.4,0,TAU);d.arc(0,-.2,.55,0,TAU);d.arc(.5,.1,.45,0,TAU);d.rect(-.45,.1,.95,.45);d.fill()},
  soleil(d){d.beginPath();d.arc(0,0,.44,0,TAU);d.fill();for(let i=0;i<8;i++){const a=i*TAU/8;d.beginPath();d.arc(Math.cos(a)*.78,Math.sin(a)*.78,.17,0,TAU);d.fill()}},
  bulles(d){d.lineWidth=.15;for(const[x,y,r]of[[-.32,.3,.5],[.48,-.12,.34],[-.12,-.62,.22]]){d.beginPath();d.arc(x,y,r,0,TAU);d.stroke()}},
  engrenage(d){d.beginPath();for(let i=0;i<16;i++){const a=i*TAU/16,r=i%2?.98:.72;for(const da of[-.1,.1]){const x=Math.cos(a+da)*r,y=Math.sin(a+da)*r;d.lineTo(x,y)}}d.closePath();d.moveTo(.3,0);d.arc(0,0,.3,0,TAU,true);d.fill('evenodd')},
  fourchette(d){d.fillRect(-.09,-.1,.18,1.1);for(const x of[-.36,-.09,.18])d.fillRect(x,-1,.18,.75);d.fillRect(-.36,-.4,.72,.32)},
  poisson(d){d.beginPath();d.ellipse(-.18,0,.72,.42,0,0,TAU);d.fill();d.beginPath();d.moveTo(.4,0);d.lineTo(1,-.46);d.lineTo(1,.46);d.fill()},
  couronne(d){d.beginPath();[[-.9,.6],[-.9,-.5],[-.45,.05],[0,-.8],[.45,.05],[.9,-.5],[.9,.6]].forEach(([x,y],i)=>i?d.lineTo(x,y):d.moveTo(x,y));d.closePath();d.fill();for(const[x,y]of[[-.9,-.6],[0,-.9],[.9,-.6]]){d.beginPath();d.arc(x,y,.14,0,TAU);d.fill()}},
  montagnes(d){d.beginPath();d.moveTo(-1,.7);d.lineTo(-.35,-.6);d.lineTo(.05,.1);d.lineTo(.4,-.9);d.lineTo(1,.7);d.closePath();d.fill()},
  oiseau(d){d.beginPath();d.ellipse(0,.15,.62,.42,-.2,0,TAU);d.fill();d.beginPath();d.arc(.5,-.35,.3,0,TAU);d.fill();d.beginPath();d.moveTo(.75,-.44);d.lineTo(1.12,-.3);d.lineTo(.76,-.18);d.fill();d.beginPath();d.moveTo(-.5,.05);d.lineTo(-1.05,-.32);d.lineTo(-.9,.38);d.fill()},
  escargot(d,fond){d.beginPath();d.moveTo(-.95,.72);d.quadraticCurveTo(-1.1,.1,-.72,.02);d.lineTo(-.5,.5);d.lineTo(.92,.5);d.lineTo(.92,.72);d.closePath();d.fill();d.fillRect(-.86,-.42,.08,.5);d.fillRect(-.64,-.42,.08,.5);
    d.beginPath();d.arc(.12,-.08,.64,0,TAU);d.fill();d.strokeStyle=fond;d.lineWidth=.11;d.beginPath();for(let a=0;a<TAU*2.1;a+=.2){const r=.05+a*.038;d.lineTo(.12+Math.cos(a)*r,-.08+Math.sin(a)*r)}d.stroke()},
  cloche(d){d.beginPath();d.moveTo(-.78,.52);d.quadraticCurveTo(-.45,.3,-.45,-.25);d.quadraticCurveTo(-.45,-.85,0,-.85);d.quadraticCurveTo(.45,-.85,.45,-.25);d.quadraticCurveTo(.45,.3,.78,.52);d.closePath();d.fill();d.beginPath();d.arc(0,.72,.17,0,TAU);d.fill();d.fillRect(-.07,-1,.14,.2)},
  coeur(d){d.beginPath();d.moveTo(0,.88);d.bezierCurveTo(-1.5,-.1,-.75,-1.15,0,-.38);d.bezierCurveTo(.75,-1.15,1.5,-.1,0,.88);d.fill()},
  etoile(d){d.beginPath();for(let i=0;i<16;i++){const a=-Math.PI/2+i*TAU/16,r=i%2?.5:i%4?.74:1;d.lineTo(Math.cos(a)*r,Math.sin(a)*r)}d.closePath();d.fill()}};
const DRAPS=[];
function etoffe(ip){if(DRAPS[ip])return DRAPS[ip];const P=PAYS[ip],w=360,h=240,k=document.createElement('canvas');k.width=w;k.height=h;const d=k.getContext('2d'),[A,B,C]=P.coul;let ex=w/2,ey=h/2,es=h*.2,sous=B;
  d.fillStyle=A;d.fillRect(0,0,w,h);
  switch(P.motif){
    case'h':d.fillStyle=B;d.fillRect(0,h*.34,w,h*.32);d.fillStyle=C;d.fillRect(0,h*.66,w,h*.34);break;
    case'v':d.fillStyle=B;d.fillRect(w*.3,0,w*.4,h);d.fillStyle=C;d.fillRect(w*.7,0,w*.3,h);break;
    case'diag':d.fillStyle=C;d.beginPath();d.moveTo(0,h);d.lineTo(w,h);d.lineTo(w,0);d.closePath();d.fill();d.strokeStyle=B;d.lineWidth=h*.3;d.beginPath();d.moveTo(-30,h+20);d.lineTo(w+30,-20);d.stroke();break;
    case'disque':d.fillStyle=C;d.fillRect(0,h*.8,w,h*.2);d.fillRect(0,0,w,h*.2);sous=A;es=h*.19;break;
    case'chevron':d.fillStyle=C;d.fillRect(0,h/2,w,h/2);d.fillStyle=B;d.beginPath();d.moveTo(0,0);d.lineTo(w*.5,h/2);d.lineTo(0,h);d.closePath();d.fill();ex=w*.18;es=h*.15;break;
    case'vagues':for(const[y0,col]of[[.56,B],[.76,C]]){d.fillStyle=col;d.beginPath();d.moveTo(0,h);d.lineTo(0,h*y0);for(let x=0;x<=w;x+=6)d.lineTo(x,h*y0+Math.sin(x/w*TAU*3)*h*.05);d.lineTo(w,h);d.fill()}ey=h*.28;es=h*.17;sous=A;break;
    case'bord':d.fillStyle=B;d.fillRect(h*.09,h*.09,w-h*.18,h-h*.18);d.fillStyle=C;d.fillRect(h*.15,h*.15,w-h*.3,h-h*.3);sous=C;break;
    case'montagnes':d.fillStyle=B;d.fillRect(0,h*.58,w,h*.08);d.fillStyle=C;d.beginPath();d.moveTo(0,h);for(let i=0;i<=8;i++)d.lineTo(i*w/8,h*(i%2?.68:.88));d.lineTo(w,h);d.fill();ey=h*.3;es=h*.17;sous=A;break}
  /* le médaillon prend la couleur qui tranche le plus avec ce qu'il recouvre, l'emblème celle qui tranche avec le médaillon */
  const loin=(ref,L)=>L.reduce((a,b)=>Math.abs(lum(b)-lum(ref))>Math.abs(lum(a)-lum(ref))?b:a),med=loin(sous,[A,B,C].filter(x=>x!==sous)),emb=loin(med,[A,B,C].filter(x=>x!==med));
  d.fillStyle=med;d.beginPath();d.arc(ex,ey,es*1.5,0,TAU);d.fill();d.strokeStyle=emb;d.lineWidth=es*.1;d.beginPath();d.arc(ex,ey,es*1.3,0,TAU);d.stroke();
  d.save();d.translate(ex,ey);d.scale(es*.82,es*.82);d.fillStyle=d.strokeStyle=emb;(EMBLEMES[P.embleme]||EMBLEMES.etoile)(d,med);d.restore();
  /* le grain de l'étoffe */
  d.globalAlpha=.06;d.fillStyle='#000';for(let y=0;y<h;y+=3)d.fillRect(0,y,w,1);d.globalAlpha=1;return DRAPS[ip]=k}
/* le drapeau flotte : des tranches verticales décalées par une onde, éclaircies et assombries selon la pente */
function drapeau(ip,x,y,w,h,T,amp=1){const k=etoffe(ip),n=60,sw=k.width/n,dw=w/n,dy=q=>Math.sin(q*6.5-T*3.1)*h*.04*q*amp,
    bord=(h0,h1)=>{c.beginPath();for(let i=0;i<=n;i++)c.lineTo(x+i*dw,y+dy(i/n)+h*h0);for(let i=n;i>=0;i--)c.lineTo(x+i*dw,y+dy(i/n)+h*h1);c.closePath()};
  c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=h*.08;c.shadowOffsetY=h*.03;c.fillStyle='#000';bord(.02,.99);c.fill();c.restore();
  for(let i=0;i<n;i++)c.drawImage(k,i*sw,0,sw,k.height,x+i*dw,y+dy((i+.5)/n),dw*1.1,h);
  /* les plis : un seul dégradé, clair sur les crêtes, sombre dans les creux */
  const g=c.createLinearGradient(x,0,x+w,0);for(let i=0;i<=30;i++){const q=i/30,sh=Math.cos(q*6.5-T*3.1)*q*amp;g.addColorStop(q,sh>0?'rgba(255,255,255,'+(sh*.2).toFixed(3)+')':'rgba(0,0,0,'+(-sh*.32).toFixed(3)+')')}
  c.fillStyle=g;bord(0,1);c.fill()}

/* ---------- la salle : l'image de fond et ses lumières ---------- */
const teintes=new Map();
function teinte(n,col){const k=n+col;let t=teintes.get(k);if(t)return t;if(!IM[n])return null;t=document.createElement('canvas');t.width=960;t.height=540;const x=t.getContext('2d');x.drawImage(IM[n],0,0,960,540);x.globalCompositeOperation='multiply';x.fillStyle=col;x.fillRect(0,0,960,540);if(teintes.size>40)teintes.clear();teintes.set(k,t);return t}
let coulMur='#3a56c8',coulAv='#3a56c8',tCoul=-9,aPup=.15,aCab=.1;
function couleurMur(col){if(col===coulMur)return;coulAv=coulMur;coulMur=col;tCoul=now()}
/* X, Y, E : où et à quelle échelle poser l'image de 1920 × 1080 ; L : force des lumières {pup, cab, flash} */
function salle(X,Y,E,T,L){const w=1920*E,h=1080*E;if(!IM.fond){c.fillStyle='#07060c';c.fillRect(X,Y,w,h);return}c.drawImage(IM.fond,X,Y,w,h);
  c.globalCompositeOperation='screen';const q=clamp((T-tCoul)/.9,0,1),vif_=col=>mele(col,'#ffffff',.35);
  if(q<1){const a=teinte('mur',vif_(coulAv));if(a){c.globalAlpha=1-q;c.drawImage(a,X,Y,w,h)}}
  const b=teinte('mur',vif_(coulMur));if(b){c.globalAlpha=q;c.drawImage(b,X,Y,w,h)}
  if(L.pup>.01&&IM.pupitre){c.globalAlpha=L.pup;c.drawImage(IM.pupitre,X,Y,w,h)}
  if(L.cab>.01&&IM.cabine){c.globalAlpha=L.cab;c.drawImage(IM.cabine,X,Y,w,h)}
  if(L.flash>.01&&IM.flash){c.globalAlpha=Math.min(1,L.flash);c.drawImage(IM.flash,X,Y,w,h)}
  c.globalAlpha=1;c.globalCompositeOperation='source-over'}
/* dessine f sur le mur d'images, dans son repère : 100 de haut, LW de large (environ 220) */
function surMur(X,Y,E,f){const M=SA.mur,x=X+M[0]*1920*E,y=Y+M[1]*1080*E,w=(M[2]-M[0])*1920*E,h=(M[3]-M[1])*1080*E,k=h/100;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);c.scale(k,k);f(w/k);c.restore()}
function fondMur(col,L=LW){const g=c.createLinearGradient(0,0,0,100);g.addColorStop(0,mele('#0d1330',col,.3));g.addColorStop(1,mele('#05060f',col,.14));c.fillStyle=g;c.fillRect(0,0,L,100);
  const r=c.createRadialGradient(L/2,38,4,L/2,38,L*.62);r.addColorStop(0,'rgba(255,255,255,.09)');r.addColorStop(1,'rgba(0,0,0,.3)');c.fillStyle=r;c.fillRect(0,0,L,100);
  c.strokeStyle='rgba(233,196,106,.45)';c.lineWidth=.28;c.strokeRect(1.5,1.5,L-3,97)}
/* le bandeau du haut du mur : « EN DIRECT », le titre, et à droite l'avancement */
function entete(T,titre,droite,direct=true){let x=5;if(direct){const w=27;rr(x,4.2,w,7.2,1.2);c.fillStyle=ROUGE;c.fill();c.beginPath();c.arc(x+3.6,7.8,1.25,0,TAU);c.fillStyle=Math.floor(T*1.6)%2?'#fff':'rgba(255,255,255,.35)';c.fill();ecrit('EN DIRECT',x+15.6,8,4.3,'#fff',{f:ETQ,g:700});x+=w+3.5}
  ecrit(titre,x,8,4.6,OR,{f:ETQ,g:700,al:'left',max:LW-x-(droite?64:8),esp:.25});if(droite)ecrit(droite,LW-5,8,4.6,BLANC,{f:ETQ,g:700,al:'right',max:58});
  c.fillStyle='rgba(233,196,106,.35)';c.fillRect(5,13.2,LW-10,.25)}
function jauge(r,col=OR){c.fillStyle='rgba(255,255,255,.12)';c.fillRect(1.5,96.6,LW-3,1.9);c.fillStyle=col;c.fillRect(1.5,96.6,(LW-3)*clamp(r,0,1),1.9)}
/* les barres du son : la mémoire des derniers niveaux reçus du micro */
const ONDE=new Float32Array(72);let dOnde=0;
function onde(x,y,w,h,col,niv,T){if(T-dOnde>.045){dOnde=T;ONDE.copyWithin(0,1);ONDE[ONDE.length-1]=niv*(.55+.45*Math.random())}
  const n=ONDE.length,pas=w/n;c.fillStyle=col;for(let i=0;i<n;i++){const v=Math.max(.04,ONDE[i])*h*(.35+.65*Math.sin(Math.PI*i/(n-1)));rr(x+i*pas+pas*.2,y+h/2-v/2,pas*.6,v,pas*.3);c.fill()}}
/* la pastille d'un joueur : sa couleur, son prénom, et un anneau qui suit son micro */
function pastille(p,x,y,r,niv,coche,sous){c.beginPath();c.arc(x,y,r*(1.18+.5*niv),0,TAU);c.fillStyle='rgba(255,226,150,'+(.14+.42*niv)+')';c.fill();c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=COULEURS[p.c][1];c.fill();c.lineWidth=r*.1;c.strokeStyle='#fff';c.stroke();
  if(r>=3)ecrit(p.n,x,y+r*1.62,r*.66,BLANC,{max:r*3.6,ombre:r*.2});if(coche){c.beginPath();c.arc(x+r*.8,y-r*.75,r*.38,0,TAU);c.fillStyle='#3fbf5a';c.fill();c.strokeStyle='#fff';c.lineWidth=r*.11;c.beginPath();c.moveTo(x+r*.62,y-r*.75);c.lineTo(x+r*.76,y-r*.6);c.lineTo(x+r*1,y-r*.9);c.stroke()}
  if(sous)ecrit(sous,x,y,r*.36,clair(COULEURS[p.c][1])?'#1c140c':'#fff',{f:ETQ,g:700})}
function rangee(L,cx,y,r,large,niv,coche,sous){const n=L.length,pas=Math.min(r*4.3,large/Math.max(1,n));L.forEach((p,i)=>pastille(p,cx+(i-(n-1)/2)*pas,y,r,niv?niv(p):0,coche&&coche(p),sous&&sous(p)))}
/* une carte « rôle : prénom » sur le mur */
function carteRole(x,y,w,h,role,id,ok){rr(x,y,w,h,2);c.fillStyle='rgba(6,8,20,.72)';c.fill();c.fillStyle=coul(id);rr(x,y,1.6,h,.8);c.fill();ecrit(role,x+5,y+h*.3,h*.24,OR,{f:ETQ,g:700,al:'left',esp:.2});ecrit(nom(id),x+5,y+h*.68,h*.4,BLANC,{al:'left',max:w-(ok?22:8)});
  if(ok)ecrit('prêt',x+w-4,y+h*.68,h*.26,'#7be495',{f:ETQ,g:700,al:'right'})}
let qrC=null,qrU='';
function qr(){const r=new URLSearchParams(location.search).get('relais'),lien=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(lien===qrU)return qrC;qrU=lien;const q=qrcode(0,'M');q.addData(lien);q.make();const n=q.getModuleCount(),z=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*z;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#0b0d1c';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*z,(j+m)*z,z,z);return qrC}
/* repère commun aux écrans pleins : 1920 × 1080 tenu entier dans l'écran */
function fixe(f){const k=Math.min(W/1920,H/1080);c.save();c.translate(W/2,H/2);c.scale(k,k);c.translate(-960,-540);f();c.restore()}
/* étiquette posée sur la salle (près du pupitre, sous l'enseigne de la cabine) : rôle et prénom */
function etiquette(fx,fy,role,id,actif){const p=J.get(id);if(!p)return;const z=26*ech,x=ox+fx*1920*ech,y=oy+fy*1080*ech;police(z,TXT,600);const w=Math.max(c.measureText(p.n).width,z*4.2)+z*2.6,h=z*2.5;
  c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=z*.6;rr(x-w/2,y-h/2,w,h,h/2);c.fillStyle=actif?'rgba(12,14,30,.94)':'rgba(12,14,30,.72)';c.fill();c.restore();if(actif){c.strokeStyle=OR;c.lineWidth=z*.09;rr(x-w/2,y-h/2,w,h,h/2);c.stroke()}
  c.beginPath();c.arc(x-w/2+z*1.15,y,z*.62,0,TAU);c.fillStyle=COULEURS[p.c][1];c.fill();c.strokeStyle='#fff';c.lineWidth=z*.08;c.stroke();
  ecrit(role,x-w/2+z*2.1,y-z*.56,z*.56,OR,{f:ETQ,g:700,al:'left',esp:z*.03});ecrit(p.n,x-w/2+z*2.1,y+z*.32,z*.92,BLANC,{al:'left'})}

const teinteDe=P=>P.coul[P.teinte||0],invite=D=>typo(D.h+' '+D.nom),fonction=D=>typo(D.q+' '+PAYS[D.p].de);
const auteur=(a,quoi)=>a&&J.has(a)?quoi+' de '+nom(a):quoi+' du protocole';
function points(D,x,y){/* les pastilles de l'avancement : une par phrase */for(let i=0;i<D.N;i++){c.beginPath();c.arc(x+i*4.4,y,1.3,0,TAU);c.fillStyle=i<D.x?OR:i===D.x?'#fff':'rgba(255,255,255,.25)';c.fill()}}

function dessine(){requestAnimationFrame(dessine);const T=now(),e=T-t0,D=disc;c.setTransform(dpr,0,0,dpr,0,0);c.globalAlpha=1;c.fillStyle='#05050a';c.fillRect(0,0,W,H);
  if(ph==='attente'||ph==='fin')couleurMur(ACCUEIL);
  /* les lumières suivent celui qui parle */
  const vPup=ph==='parle'||ph==='entree'?1:ph==='prepa'?.4:.14,vCab=ph==='traduit'?1:ph==='prepa'?.35:.1;aPup+=(vPup-aPup)*.08;aCab+=(vCab-aCab)*.08;
  const aF=Math.max(0,fFlash*(1-(T-tFlash)/.22));
  if(ph==='journal'&&D)return journal_(T,e,D);
  salle(ox,oy,ech,T,{pup:aPup,cab:aCab,flash:aF});
  surMur(ox,oy,ech,L=>{
    if(ph==='attente'){fondMur(ACCUEIL);entete(T,'SOMMET MONDIAL DES LANGUES INVENTÉES',relaisOk<0?'connexion…':'code '+code,false);
      ecrit('Le traducteur en direct',7,25.5,13.2,OR,{f:TITRE,g:700,al:'left',max:L-78,ombre:1.2});
      ecrit('Un invité parle une langue inventée. Son interprète traduit… très sérieusement.',7.4,37,5,BLANC,{al:'left',max:L-78});
      [['1','Scannez le QR code : votre téléphone devient votre micro.'],['2','À chaque discours, deux d’entre vous se lèvent : l’un parle, l’autre traduit.'],['3','Les autres imposent des mots et des gestes, puis votent.']].forEach(([n,t],i)=>{const y=47+i*8;c.beginPath();c.arc(10.6,y,3.1,0,TAU);c.fillStyle=OR;c.fill();ecrit(n,10.6,y+.2,4.2,'#141624',{f:ETQ,g:700});ecrit(t,16.5,y,4.5,BLANC,{al:'left',max:L-88})});
      /* le QR code */
      const z=46,x=L-8-z-6,y=17;c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=4;rr(x,y,z+12,z+19,2.4);c.fillStyle='#fbf8ee';c.fill();c.restore();ecrit('SCANNEZ POUR ENTRER',x+(z+12)/2,y+5,4.2,'#7a1420',{f:ETQ,g:700,max:z+8});c.imageSmoothingEnabled=false;c.drawImage(qr(),x+6,y+9,z,z);c.imageSmoothingEnabled=true;ecrit(relaisOk<0?'connexion…':'code '+code,x+(z+12)/2,y+z+13.6,3.6,'#2a2c40',{max:z});
      const P=presents(),n=P.length;rangee(P,(L-70)/2+3,80.5,4.2,L-82,p=>T-p.tNiv<1?p.niv:0,null,p=>p.mic?'':'sans micro');
      const son=SON.marche(),msg=!n?'Scannez le QR code avec votre téléphone, puis autorisez le micro.':depart?'Mesdames et messieurs, la séance est ouverte !':auto&&n>=2?'La séance s’ouvre dans '+Math.max(0,Math.ceil(auto-T))+' s. Pour partir tout de suite : « Ouvrir la séance » sur un téléphone.':'Parlez dans votre téléphone : votre pastille s’allume. Puis « Ouvrir la séance » sur un téléphone.';
      ecrit(msg,7,93.2,4.3,'#ffe9b8',{al:'left',max:L-14});
      if(!son){rr(7,68.2,98,7,3.5);c.fillStyle='#a8261c';c.fill();ecrit('Son coupé : cliquez sur « Plein écran et son »',56,71.8,4,'#fff',{max:92})}
      return}
    if(!D)return fondMur(ACCUEIL);
    const P=PAYS[D.p],C0=teinteDe(P);fondMur(C0);
    if(ph==='prepa'){entete(T,'DISCOURS '+D.no+' SUR '+tot+' · LES DÉLÉGATIONS SE PRÉPARENT',Math.max(0,Math.ceil(fin-e))+' s',false);
      drapeau(D.p,7,19,57,38,T,.8);ecrit(typo('Langue officielle : '+P.langue),35.5,62.5,4,DOUX,{max:60});
      const x=72,lw=L-x-7;ecrit(invite(D),x,23,9.4,OR,{f:TITRE,g:700,al:'left',max:lw,ombre:1});let y=33.5;y+=bloc(fonction(D),x,y,5.3,lw,BLANC,{al:'left',n:2});
      ecrit('PREND LA PAROLE POUR',x,y+2.2,3.5,DOUX,{f:ETQ,g:700,al:'left',esp:.3});bloc(typo(D.s),x,y+8.6,5.6,lw,'#fff',{al:'left',n:3,it:'italic ',f:VO,g:500,inter:1.18});
      carteRole(7,69,66,17,'LE DISCOURS',D.o,J.get(D.o)?.pret);carteRole(77,69,66,17,'LA TRADUCTION',D.i,J.get(D.i)?.pret);
      const Sp=public_();if(Sp.length){ecrit('LE PUBLIC CHOISIT SES PIÈGES',148+(L-155)/2,71.5,3.5,DOUX,{f:ETQ,g:700,esp:.3,max:L-158});rangee(Sp,148+(L-155)/2,79,Math.min(3.2,(L-160)/Sp.length/2.5),L-160,null,p=>D.choix.has(p.id)||!D.mi[p.id])}
      ecrit(Sp.length&&(REG.mots||REG.consignes)?'Sur vos téléphones : imposez un mot à '+nom(D.i)+', ou une consigne à '+nom(D.o)+'.':nom(D.o)+(D.o===D.i?'':', '+nom(D.i))+' : lisez votre rôle sur votre téléphone, puis touchez « Prêt ».',L/2,92.3,4.2,'#ffe9b8',{max:L-14});jauge(1-e/fin);return}
    if(ph==='entree'){entete(T,typo('HYMNE NATIONAL '+P.de.toUpperCase()),'DISCOURS '+D.no+' SUR '+tot);const a=lisse(0,.8,e);c.globalAlpha=a;drapeau(D.p,L/2-45,17.5,90,56,T,1);c.globalAlpha=1;
      ecrit(invite(D),L/2,82,8.4,OR,{f:TITRE,g:700,max:L-16,ombre:1});ecrit(fonction(D),L/2,91,4.6,BLANC,{max:L-16});return}
    if(ph==='parle'){const p=J.get(D.o),V=D.vo[D.x]||{t:''},niv=p&&T-p.tNiv<.6?p.niv:0;entete(T,typo(invite(D).toUpperCase()+' · '+P.en.toUpperCase()),'PHRASE '+(D.x+1)+' SUR '+D.N);
            /* la transcription : les trois dernières lignes, la dernière syllabe encore chaude */
      const z=10.2,Lg=lignes(V.t?'« '+V.t:'',z,L-22,VO,500,'italic '),vis=Lg.slice(-3),y0=24+(3-vis.length)*z*.6;
      if(!V.t)ecrit('… la parole est à '+nom(D.o)+' …',L/2,40,6,DOUX,{it:'italic ',f:VO,g:500});
      vis.forEach((l,i)=>{const der=i===vis.length-1;ecrit(typo(l),11,y0+i*z*1.22,z,der?'#fff':'rgba(255,255,255,.62)',{al:'left',it:'italic ',f:VO,g:500,max:L-22,ombre:.8})});
      onde(11,60.5,L-22,12,mele(C0,'#ffffff',.55),niv,T);
      const k=D.c[D.x];if(k){rr(7,76.5,L-14,18,2);c.fillStyle='rgba(6,8,20,.74)';c.fill();ecrit(auteur(k[1],'LA CONSIGNE').toUpperCase(),11,80.8,3.7,k[1]&&J.has(k[1])?mele(coul(k[1]),'#ffffff',.35):OR,{f:ETQ,g:700,al:'left',esp:.3,max:L-22});ecrit(typo(k[0]),11,88.4,6.5,BLANC,{al:'left',max:L-22})}
      jauge(1-e/fin,'rgba(255,255,255,.5)');return}
    if(ph==='traduit'){const p=J.get(D.i),V=D.vo[D.x]||{t:''},niv=p&&T-p.tNiv<.6?p.niv:0,k=D.w[D.x],ci=coul(D.i);entete(T,'TRADUCTION OFFICIELLE · '+nom(D.i).toUpperCase(),'PHRASE '+(D.x+1)+' SUR '+D.N);
      if(V.t){const Lg=lignes('« '+V.t+' »',4.6,L-30,VO,500,'italic ');ecrit(typo(Lg.length>1?Lg[0]+'…':Lg[0]),11,21.5,4.6,'rgba(255,255,255,.6)',{al:'left',it:'italic ',f:VO,g:500,max:L-22})}
      if(k){ecrit('MOT IMPOSÉ',L/2,33.5,4.6,OR,{f:ETQ,g:700,esp:.9});const t=typo(k[0]).toUpperCase(),a=lisse(0,.35,e);police(21,ETQ,700);const w=Math.min(L-30,c.measureText(t).width)+14;
        c.save();c.translate(L/2,50.5);c.scale(.8+.2*a,.8+.2*a);c.globalAlpha=a;rr(-w/2,-13.5,w,27,3);c.fillStyle='rgba(6,8,20,.6)';c.fill();c.strokeStyle=OR;c.lineWidth=.5;c.stroke();ecrit(t,0,.8,21,'#fff',{f:ETQ,g:700,max:L-30});c.restore();
        ecrit(auteur(k[1],'un mot'),L/2,68.8,5,k[1]&&J.has(k[1])?mele(coul(k[1]),'#ffffff',.4):DOUX)}
      else ecrit('Traduction en cours…',L/2,48,11,BLANC,{f:TITRE,g:700,max:L-30});
      onde(11,75,L-22,14,mele(ci,'#ffffff',.3),niv,T);jauge(1-e/fin,'rgba(255,255,255,.5)');return}
    if(ph==='bravo'){entete(T,'FIN DE LA DÉCLARATION','DISCOURS '+D.no+' SUR '+tot);drapeau(D.p,L/2-27,19,54,34,T,1);ecrit('Merci !',L/2,66,13,OR,{f:TITRE,g:700,ombre:1});ecrit(typo(invite(D)+', '+fonction(D)),L/2,79,4.8,BLANC,{max:L-16});ecrit('Discours : '+nom(D.o)+' · Traduction : '+nom(D.i),L/2,88,4.4,DOUX,{max:L-16});return}
    if(ph==='vote'||ph==='notes'){const res=ph==='notes'?D.res:null;entete(T,res?'LES NOTES DU PUBLIC':'À VOS TÉLÉPHONES : VOTEZ !',res?'DISCOURS '+D.no+' SUR '+tot:Math.max(0,Math.ceil(fin-e))+' s',false);
      /* à gauche : l'orateur et l'interprète, et leurs étoiles ; à droite : les phrases, pour élire le moment culte */
      const lg=78;[[D.o,'LE DISCOURS','o'],[D.i,'LA TRADUCTION','i']].forEach(([id,role,k],j)=>{const y=18+j*30;rr(6,y,lg,26,2);c.fillStyle='rgba(6,8,20,.7)';c.fill();c.fillStyle=coul(id);rr(6,y,1.6,26,.8);c.fill();ecrit(role,11,y+5.2,3.6,OR,{f:ETQ,g:700,al:'left',esp:.3});ecrit(nom(id),11,y+12,6.4,BLANC,{al:'left',max:lg-34});
        const v=res?res[k]*lisse(1.5+j*.5,2.6+j*.5,e):0;for(let s=0;s<5;s++)etoile(14.5+s*8.6,y+20.4,3.6,v-s);if(res&&res.nv)ecrit(e>2.8+j*.5?res[k].toFixed(1).replace('.',','):'',lg-1,y+19.6,7.4,'#fff',{f:ETQ,g:700,al:'right'})});
      const x=lg+12,lw=L-x-6,hl=Math.min(15.5,60/D.N);ecrit(res?'LE MOMENT CULTE':'QUEL EST LE MOMENT CULTE ?',x,20.5,3.8,OR,{f:ETQ,g:700,al:'left',esp:.3});
      for(let i=0;i<D.N;i++){const y=24.5+i*hl,elu=res&&res.m===i&&e>4.2;rr(x,y,lw,hl-1.6,1.6);c.fillStyle=elu?'rgba(233,196,106,.28)':'rgba(6,8,20,.62)';c.fill();if(elu){c.strokeStyle=OR;c.lineWidth=.5;c.stroke()}
        c.beginPath();c.arc(x+5.5,y+(hl-1.6)/2,3.2,0,TAU);c.fillStyle=elu?OR:'rgba(255,255,255,.16)';c.fill();ecrit(String(i+1),x+5.5,y+(hl-1.6)/2+.2,4.2,elu?'#141624':'#fff',{f:ETQ,g:700});
        const w_=D.w[i],k_=D.c[i],haut=w_?'« '+w_[0]+' »':k_?k_[0]:'Phrase '+(i+1),bas=w_&&k_?k_[0]:'';ecrit(typo(haut),x+11.5,y+(hl-1.6)*(bas?.34:.5),Math.min(5.8,hl*.37),BLANC,{al:'left',max:lw-30});if(bas)ecrit(typo(bas),x+11.5,y+(hl-1.6)*.73,Math.min(4.2,hl*.27),DOUX,{al:'left',max:lw-30});
        const n=res?(e>3.4?res.cm[i]:0):[...D.votes.values()].filter(v=>v.m===i).length;for(let q=0;q<Math.min(n,8);q++){c.beginPath();c.arc(x+lw-4.5-q*3.6,y+(hl-1.6)/2,1.3,0,TAU);c.fillStyle=OR;c.fill()}}
      if(res){if(e>4.2&&!D.culteDit){D.culteDit=true;SON.UI.culte();flash(1)}const B=(D.bonus||[]).filter(id=>J.has(id));ecrit(e>4.2?(B.length?'+'+BONUS+' points pour '+[...new Set(B)].map(nom).join(' et ')+' : c’était '+(new Set(B).size>1?'leur':'son')+' piège !':D.taux?'Le discours a duré '+Math.round(D.so)+' s, sa traduction '+Math.round(D.st)+' s.':''):'',L/2,91.5,4.4,'#ffe9b8',{max:L-14})}
      else{const Pp=presents();rangee(Pp,45,83.5,Math.min(3.1,76/Pp.length/2.5),76,null,p=>D.votes.has(p.id));ecrit('Notez le discours et la traduction, puis élisez le moment culte.',x+lw/2,91.5,4,'#ffe9b8',{max:lw});jauge(1-e/fin)}
      return}
    if(ph==='fin'){fondMur(ACCUEIL);entete(T,'CLÔTURE DU SOMMET','code '+code,false);const Pl=palmares.filter(([id])=>J.has(id)),n=Pl.length,avecPts=Pl.some(q=>q[1]>0);
      ecrit(avecPts?'Le palmarès':'Bravo à toutes les délégations !',7,23.5,10.5,OR,{f:TITRE,g:700,al:'left',max:L*.56-10,ombre:1});
      const lw=L*.56-10,hl=Math.min(10.5,(gage?48:58)/Math.max(1,Math.ceil(n/(n>6?2:1)))),col=n>6?2:1,cw=col>1?lw/2-1.5:lw;
      Pl.forEach(([id,k],i)=>{const cx=7+(col>1?(i%2)*(cw+3):0),y=31+Math.floor(i/col)*hl;rr(cx,y,cw,hl-1.3,1.5);c.fillStyle='rgba(6,8,20,.7)';c.fill();c.fillStyle=coul(id);rr(cx,y,1.5,hl-1.3,.7);c.fill();
        ecrit((avecPts?(i+1)+'. ':'')+nom(id),cx+4.5,y+(hl-1.3)*.52,hl*.46,BLANC,{al:'left',max:cw-26});if(avecPts)ecrit(k+' pts',cx+cw-3,y+(hl-1.3)*.52,hl*.44,OR,{f:ETQ,g:700,al:'right'})});
      /* les prix */
      const x=L*.56+4,pw=L-x-7,hp=Math.min(11.5,(gage?55:66)/Math.max(1,prix.length));ecrit('LES DISTINCTIONS',x,20.5,3.8,OR,{f:ETQ,g:700,al:'left',esp:.3});
      prix.forEach(([k,id,quoi],i)=>{const y=24.5+i*hp;rr(x,y,pw,hp-1.3,1.5);c.fillStyle='rgba(6,8,20,.7)';c.fill();c.fillStyle=coul(id);rr(x,y,1.5,hp-1.3,.7);c.fill();ecrit(typo(PRIX[k][0]),x+4.5,y+(hp-1.3)*.33,hp*.34,OR,{f:ETQ,g:700,al:'left',max:pw*.56});ecrit(typo(PRIX[k][1]+' · '+quoi),x+4.5,y+(hp-1.3)*.72,hp*.26,DOUX,{al:'left',max:pw*.6});ecrit(nom(id),x+pw-3,y+(hp-1.3)*.52,hp*.42,BLANC,{al:'right',max:pw*.36})});
      if(gage&&J.has(gage[0])){rr(7,81,L-14,10.5,2);c.fillStyle='rgba(120,20,30,.78)';c.fill();ecrit('GAGE POUR '+nom(gage[0]).toUpperCase(),11,84.2,3.4,'#ffd9a0',{f:ETQ,g:700,al:'left',esp:.3});ecrit(gage[1],11,88.6,4.3,'#fff',{al:'left',max:L-22})}
      ecrit('Nouvelle séance : touchez le bouton sur un téléphone.',L/2,95,3.6,'#ffe9b8',{max:L-14});return}});
  /* par-dessus la salle : l'enseigne de la cabine, qui est qui, les réactions du public */
  {const E=SA.enseigne,x=ox+(E[0]+E[2])/2*1920*ech,y=oy+(E[1]+E[3])/2*1080*ech,z=(E[3]-E[1])*1080*ech*.74;ecrit('INTERPRÈTE',x,y+z*.06,z,aCab>.5?'rgba(40,24,8,'+(.5+.5*aCab)+')':'rgba(255,236,200,.42)',{f:ETQ,g:700,esp:z*.22})}
  if(D&&['prepa','entree','parle','traduit','bravo'].includes(ph)){etiquette(SA.pupitre[0],SA.pupitre[1]-.085,'AU PUPITRE',D.o,ph==='parle');etiquette((SA.enseigne[0]+SA.enseigne[2])/2,SA.vitre[1]+.035,'INTERPRÈTE',D.i,ph==='traduit')}
  reactions(T)}
/* les réactions du public montent du bas de l'écran, à la couleur de leur auteur */
function reactions(T){for(const r of REAC){const a=(T-r.t)/2.6;if(a>1)continue;const z=30*ech*(1+.25*Math.sin(a*3)),x=mx+mw*(.06+r.x*.88),y=oy+(SA.mur[3]+.3-.3*a)*1080*ech,t=MOTS_REAC[r.k],col=COULEURS[r.c][1];police(z,ETQ,700);const w=c.measureText(t).width+z*1.1;
    c.globalAlpha=Math.min(1,a*8,(1-a)*2.5);c.save();c.translate(x,y);c.rotate((r.x-.5)*.3);rr(-w/2,-z*.75,w,z*1.5,z*.75);c.fillStyle=col;c.fill();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=z*.07;c.stroke();ecrit(t,0,z*.05,z,clair(col)?'#1c140c':'#fff',{f:ETQ,g:700});c.restore();c.globalAlpha=1}}

/* ---------- le journal du soir ---------- */
function journal_(T,e,D){const P=PAYS[D.p],m=D.res.m,jr=D.jr,t=jr?(SON.marche()?jr.temps():T-D.jrT):-1,nO=jr?jr.nv(0,t):0,nI=jr?jr.nv(1,t):0,V=D.vo[m]||{t:''},w=D.w[m],k=D.c[m];
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a1440');g.addColorStop(.55,'#070c26');g.addColorStop(1,'#03040d');c.fillStyle=g;c.fillRect(0,0,W,H);
  fixe(()=>{/* rais de lumière */c.save();c.globalAlpha=.06;c.fillStyle='#8fb0ff';for(let i=0;i<7;i++){c.beginPath();c.moveTo(-300+i*380+((T*14)%380),0);c.lineTo(-120+i*380+((T*14)%380),0);c.lineTo(-620+i*380+((T*14)%380),1080);c.lineTo(-800+i*380+((T*14)%380),1080);c.fill()}c.restore();
    /* le bandeau du haut */
    const a=lisse(0,.5,e);c.save();c.translate(-(1-a)*500,0);c.fillStyle=ROUGE;c.fillRect(60,44,476,92);ecrit('LE JOURNAL DU SOIR',298,93,56,'#fff',{f:ETQ,g:700,max:440});c.restore();
    c.fillStyle='rgba(255,255,255,.1)';c.fillRect(536,44,1324,92);ecrit('ÉDITION SPÉCIALE · SOMMET MONDIAL DES LANGUES INVENTÉES',566,93,36,'#dfe6ff',{f:ETQ,g:700,al:'left',max:1090,esp:1});
    const h=new Date();ecrit(String(h.getHours()).padStart(2,'0')+':'+String(h.getMinutes()).padStart(2,'0'),1832,93,44,'#fff',{f:ETQ,g:700,al:'right'});
    /* le titre s'écrit lettre à lettre */
    const titre=D.titre.slice(0,Math.floor(lisse(.3,2.2,e)*D.titre.length+.5)),Lt=lignes(titre,62,1740,ETQ,700).slice(0,2);c.fillStyle='rgba(20,40,120,.55)';c.fillRect(60,158,1800,Lt.length>1?168:104);c.fillStyle=OR;c.fillRect(60,158,10,Lt.length>1?168:104);
    Lt.forEach((l,i)=>ecrit(l,94,212+i*66,62,'#fff',{f:ETQ,g:700,al:'left',max:1740}));
    /* la fenêtre : la salle du sommet, le drapeau sur le mur d'images */
    const y0=Lt.length>1?352:300,fh=950-y0,fw=Math.round(fh*16/9),fx=60,E=fw/1920;c.save();c.beginPath();c.rect(fx,y0,fw,fh);c.clip();
    const fl=jr&&t>=0&&t<.9?.8*Math.abs(Math.sin(t*17))*(1-t/.9):0;salle(fx,y0,E,T,{pup:.25+.75*clamp(nO*2.5,0,1),cab:.15+.85*clamp(nI*2.5,0,1),flash:fl});
    surMur(fx,y0,E,L=>{fondMur(teinteDe(P),L);drapeau(D.p,L/2-50,12,100,62,T,1);ecrit(invite(D),L/2,86,8,OR,{f:TITRE,g:700,max:L-14,ombre:1})});
    c.restore();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=3;c.strokeRect(fx,y0,fw,fh);
    c.fillStyle=ROUGE;c.fillRect(fx,y0,214,46);ecrit(jr?'REDIFFUSION':'DANS UN INSTANT',fx+107,y0+25,28,'#fff',{f:ETQ,g:700,max:196});
    if(!jr&&D.jrVu){c.fillStyle='rgba(0,0,0,.6)';c.fillRect(fx,y0+fh-86,fw,86);ecrit('Les micros étaient coupés : pas de rediffusion ce soir.',fx+fw/2,y0+fh-42,34,'#fff',{max:fw-40})}
    /* à droite : la version originale, puis la traduction ; chacune s'allume quand on l'entend */
    const x=fx+fw+44,lw=1860-x;let y=y0;
    const pave=(titre,id,niv,h,f)=>{c.fillStyle='rgba(255,255,255,'+(.07+.1*clamp(niv*3,0,1))+')';c.fillRect(x,y,lw,h);c.fillStyle=coul(id);c.fillRect(x,y,8,h);ecrit(titre,x+28,y+30,26,OR,{f:ETQ,g:700,al:'left',esp:1.5});
      c.beginPath();c.arc(x+44,y+78,18,0,TAU);c.fillStyle=coul(id);c.fill();c.strokeStyle='#fff';c.lineWidth=2.5;c.stroke();ecrit(nom(id),x+74,y+80,40,'#fff',{al:'left',max:lw-210});
      for(let i=0;i<9;i++){c.fillStyle=i<Math.round(clamp(niv*1.6,0,1)*9)?(i>6?ROUGE:OR):'rgba(255,255,255,.16)';c.fillRect(x+lw-128+i*12,y+62,8,32)}f(y+124);y+=h+22};
    const hT=(950-y0-22)/2;
    pave(typo('VERSION ORIGINALE · '+P.en.toUpperCase()),D.o,nO,hT,yy=>{bloc(typo(V.t?'« '+V.t+' »':'(propos inaudibles)'),x+28,yy+8,31,lw-52,'#e8ecff',{al:'left',it:'italic ',f:VO,g:500,n:Math.max(1,Math.floor((hT-140)/38)),inter:1.22})});
    pave('TRADUCTION OFFICIELLE',D.i,nI,hT,yy=>{let q=yy+6;if(w){ecrit('MOT IMPOSÉ',x+28,q,22,DOUX,{f:ETQ,g:700,al:'left',esp:1.5});ecrit(typo(w[0]).toUpperCase(),x+28,q+40,46,'#fff',{f:ETQ,g:700,al:'left',max:lw-52});q+=86}
      if(k&&q+60<yy+hT-124)bloc(typo('La consigne : '+k[0]),x+28,q,24,lw-52,DOUX,{al:'left',n:2})});
    /* le bandeau du bas, qui défile */
    c.fillStyle='#0b1238';c.fillRect(0,972,1920,70);c.fillStyle=OR;c.fillRect(60,972,170,70);ecrit('EN BREF',145,1009,34,'#141624',{f:ETQ,g:700});
    c.save();c.beginPath();c.rect(246,972,1614,70);c.clip();police(32,ETQ,700);const tw=c.measureText(D.bref).width+120,dx=(e*110)%tw;for(let q=-1;q<3;q++)ecrit(D.bref,266+q*tw-dx,1009,32,'#fff',{f:ETQ,g:700,al:'left'});c.restore();
    if(!SON.marche()){rr(460,560,1000,64,32);c.fillStyle='#a8261c';c.fill();ecrit('Son coupé : cliquez sur « Plein écran et son » pour entendre la rediffusion',960,593,32,'#fff',{max:950})}})}

/* ---------- boutons, réglages, démarrage ---------- */
let repos=0;const calme=()=>{document.body.classList.remove('calme');clearTimeout(repos);repos=setTimeout(()=>{if($('panneau').hidden)document.body.classList.add('calme')},3500)};for(const e of['mousemove','pointerdown','keydown'])addEventListener(e,calme);calme();
addEventListener('pointerdown',()=>SON.ouvre(),true);addEventListener('keydown',()=>SON.ouvre(),true);
$('plein').onclick=()=>{SON.ouvre();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});calme()};
$('suite').onclick=()=>passe();$('reglages').onclick=()=>{$('panneau').hidden=false;coche()};$('ferme').onclick=()=>{$('panneau').hidden=true;calme()};
function coche(){for(const d of document.querySelectorAll('.choix'))for(const b of d.children)b.setAttribute('aria-pressed',String(String(REG[d.dataset.k])===b.dataset.v))}
for(const d of document.querySelectorAll('.choix'))d.onclick=e=>{const b=e.target.closest('button');if(!b)return;REG[d.dataset.k]=+b.dataset.v;ls('tr_reg',JSON.stringify(REG));coche()};
$('zero').onclick=()=>{code=gen();ls('tr_code',code);for(const p of J.values())fermeDirect(p);J.clear();qrU='';relais();accueil();$('panneau').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panneau').hidden)$('ferme').click();if(!window.GEOGAME&&e.key==='ArrowRight'&&$('panneau').hidden&&!e.target.closest?.('input,button')){e.preventDefault();passe()}});
const geogame=()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>$('panneau').hidden,suite:passe,nom:nomPasse})};geogame();addEventListener('load',geogame,{once:true});
addEventListener('pagehide',()=>{for(const p of J.values())fermeDirect(p)});
relais();setInterval(tick,100);(document.fonts?Promise.all(['700 20px Cinzel','600 20px "Barlow Semi"','700 20px "Barlow Condensed"','italic 500 20px Playfair'].map(f=>document.fonts.load(f).catch(()=>{}))):Promise.resolve()).then(()=>requestAnimationFrame(dessine));
/* pour les essais */
window.__ecran=window.JEU={J,REG,get ph(){return ph},get disc(){return disc},get tot(){return tot},get palmares(){return palmares},get prix(){return prix},get gage(){return gage},passe,lance,etoffe,avance(s){saut+=s},get code(){return code},get enTraitement(){return enTraitement},now,flash,entend,reaction};
}
