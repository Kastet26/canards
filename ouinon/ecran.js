/* Ni oui ni non : l'écran, pour la télé, un mur ou le sol. Chacun son tour passe « sur le gril » : l'écran pose des questions pièges,
   l'invité répond vite et à voix haute, son téléphone tenu comme un micro, sans jamais dire oui ni non. Les autres forment le jury :
   ils buzzent dès qu'un mot interdit sort, on réécoute la bande, et le jury tranche. Personne à l'ordinateur.

   Ce que le micro du téléphone apporte (seulement celui de l'invité sur le gril, seulement pendant son passage) :
   - le rythme : la question suivante tombe dès qu'il a fini de répondre, et le chronomètre s'arrête dès qu'il parle ;
   - la preuve : au buzz, le téléphone envoie les dernières secondes et l'écran les rejoue devant tout le monde ;
   - l'aiguille du magnétophone, et le bêtisier des aveux à la fin.
   La voix ne passe que par la liaison directe du Wi-Fi, ou chiffrée par les relais (voir voie.js) ; rien n'est gardé en dehors de la partie.
   Sans micro (refusé, vieux téléphone), le jeu continue : les questions défilent à rythme fixe et le jury juge à l'oreille.

   Sujets : <sujet>/<code>/j/<id> (chaque téléphone renvoie sans cesse tout son état), /d/<id> (messages vifs : niveau du micro,
   heure, bande chiffrée, présentation de la liaison directe) et /r/<id> (ce que l'écran montre à ce téléphone). */
{
const MUR=!!(window.ECRAN&&ECRAN.mur),N=window.NINON,B=window.BUREAU;
/* ---------- réglages à retoucher après essai (secondes, points) ---------- */
const T_DEPART=3,T_APPEL=25,/* temps pour toucher « Je suis prêt » */T_SERMENT=7,T_JURE=.9,T_SANS_MICRO=3.8,/* par question, sans micro, après le temps de lecture */
  T_REP=[5,4.6,4.2,3.4],/* temps pour commencer à répondre, par niveau */T_MAX=7,/* une réponse qui n'en finit pas */T_SILENCE=.8,/* silence qui clôt une réponse */VOIX_MIN=.25,T_SOURD=.45,T_ENTRE=.42,T_LENT=1.15,T_ANNONCE=2.1,T_SURSIS=2.4,/* après la dernière réponse, le jury peut encore buzzer */
  T_BUZZ=1.6,T_BANDE=5,/* attente de la bande, au plus */PREUVE=[5.5,.35],/* ce qu'on réécoute : secondes avant le buzz, après */T_VOTE=10,T_VERDICT=4.4,T_BILAN=6.5,T_ABSENT=9,T_FIN=150,GEL=9,/* buzzer grillé après une fausse alerte */
  PTS_Q=10,PTS_LIBRE=40,PTS_BUZZ=30,PTS_FAUX=15,MAX=12,LONGUEURS=[10,14,18];
const REG={niveau:1,tours:1,longueur:1,musique:1};
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,RAD=Math.PI/180,melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L},
  uid=()=>Math.random().toString(36).slice(2,8).padEnd(6,'0'),lisse=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},pl=(n,m)=>n+' '+m+(n>1?'s':'');
let saut=0;const now=()=>performance.now()/1000+saut;/* saut : avance de l'horloge, pour les essais */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('on_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('on_code',code)}
try{Object.assign(REG,JSON.parse(ls('on_reg')||'{}'))}catch(e){}REG.niveau=clamp(REG.niveau|0,1,N.NIVEAUX.length);REG.tours=clamp(REG.tours|0,1,3);REG.longueur=clamp(REG.longueur|0,0,2);
/* typographie : apostrophes courbes, et pas de retour à la ligne avant « : ; ! ? » ni après un guillemet ouvrant */
const typo=t=>String(t).replace(/'/g,'’').replace(/ ([:;!?»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
const annonce=t=>window.GEOGAME&&GEOGAME.annonce?GEOGAME.annonce(t):Math.min(7,Math.max(4,2+String(t).split(/\s+/).length*.25));
/* pioches sans répétition, gardées d'une soirée à l'autre */
const VUS={};try{Object.assign(VUS,JSON.parse(ls('on_vus')||'{}'))}catch(e){}
function pioche(cle,L,n=1){if(n<=0)return[];let v=VUS[cle]||(VUS[cle]=[]),dispo=L.filter(i=>!v.includes(i));if(dispo.length<n){v=VUS[cle]=v.filter(i=>!L.includes(i));dispo=[...L]}const r=melange(dispo).slice(0,n);v.push(...r);ls('on_vus',JSON.stringify(VUS));return r}

/* ---------- joueurs et téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1,mesCles=null;
if(VOIE.sur)VOIE.cles().then(k=>mesCles=k).catch(()=>{});
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/d/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
/* réponse à un seul téléphone : par sa liaison directe si elle est ouverte, sinon par le relais */
const repond=(p,m,direct)=>{if(direct&&p.dc&&p.dc.readyState==='open')try{p.dc.send(JSON.stringify(m));return}catch(e){}publie('/r/'+p.id,m)};
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>{}|]/g,'').trim().slice(0,12)||'Invité';
const la=id=>{const p=J.get(id);return!!p&&now()-p.vu<12},presents=()=>[...J.values()].filter(p=>la(p.id)),nom=id=>J.get(id)?.n||'?',coul=id=>COULEURS[J.get(id)?.c??11][1];
function nomLibre(n,id){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.n));if(!pris.has(n))return n;for(let i=2;;i++){const m=n.slice(0,10)+' '+i;if(!pris.has(m))return m}}
const TIMBRES=['go','pret','passe','avoue','re','rj'],ZERO={pts:0,tenu:0,buzz:0,faux:0,vite:99,libre:0,passages:0,gel:0};
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id),tous=false;const T=now();
  if(t.includes('/d/')){if(p){p.vu=T;if(typeof m.sdp==='string')signal(p,m);else vif(p,m,false)}return}
  if(m.quitte){if(p){fermeDirect(p);J.delete(p.id);diffuse(true)}return}
  if(!p){if(J.size>=MAX){publie('/r/'+m.id,{ph:'plein'});return}
    const pris=new Set([...J.values()].map(q=>q.c));let c=clamp(m.c|0,0,11);if(pris.has(c))c=hasard([...Array(12).keys()].filter(k=>!pris.has(k)));
    p={id:m.id,c,...ZERO,vus:{},rg:0,mi:0,niv:0,parle:false,tNiv:-9,pc:null,dc:null,direct:false,cle:null,pub:'',tCle:-9,morc:new Map(),sigK:'',arr:T};
    /* les gestes d'avant notre rencontre ne comptent pas (page de l'écran rechargée) */
    for(const k of TIMBRES)p.vus[k]=+m[k]||0;p.vus.bz=Array.isArray(m.bz)?+m.bz[0]||0:0;p.rg=Array.isArray(m.rg)?+m.rg[2]||0:0;
    J.set(m.id,p);SONS.entree();tous=true;
    /* arrivé en cours de partie : il passera lui aussi sur le gril, à la fin du tour de table */
    if(M&&ph!=='attente'&&ph!=='fin'&&!M.ordre.includes(p.id))M.ordre.push(p.id)}
  const absent=T-(p.vu||0)>12;p.vu=T;if(absent)tous=true;const n=nettoie(m.n);if(p.brut!==n){p.brut=n;p.n=nomLibre(n,p.id);tous=true}
  const mi=clamp(m.mi|0,0,2);if(mi!==p.mi){p.mi=mi;tous=true}
  /* la clé qui chiffre la bande quand elle passe par le relais */
  if(typeof m.pub==='string'&&m.pub.length>40&&m.pub.length<200&&m.pub!==p.pub&&mesCles){p.pub=m.pub;p.cle=null;p.morc.clear();VOIE.secret(mesCles.prive,m.pub).then(k=>{if(p.pub===m.pub)p.cle=k}).catch(()=>{})}
  if(p.pub&&!m.ck&&mesCles&&T-p.tCle>1.5){p.tCle=T;publie('/r/'+p.id,{pubE:mesCles.pub})}
  const neuf=k=>{const v=+m[k]||0;if(v&&v!==p.vus[k]){p.vus[k]=v;tous=true;return true}return false};
  /* réglages, ouverts à tous avant le départ */
  if(Array.isArray(m.rg)&&+m.rg[2]&&+m.rg[2]!==p.rg){p.rg=+m.rg[2];tous=true;if(ph==='attente'&&!depart)regle(['niveau','tours','longueur'][m.rg[0]|0],+m.rg[1])}
  if(neuf('go')&&ph==='attente'&&!depart&&presents().length>=1){depart=T+T_DEPART;SONS.top()}
  if(neuf('rj')&&ph==='fin'&&T-t0>3)lance();
  const moi=!!TOUR&&p.id===TOUR.acc,bon=!!TOUR&&m.k===TOUR.k;
  if(neuf('pret')&&moi&&bon&&ph==='appel')serment();
  if(neuf('passe')&&moi&&bon&&ph==='appel')finTour('passe');
  if(neuf('avoue')&&moi&&bon&&ph==='question')buzzer(p,true);
  if(Array.isArray(m.bz)&&+m.bz[0]&&+m.bz[0]!==p.vus.bz){p.vus.bz=+m.bz[0];tous=true;if(!moi&&bon)buzzer(p,false)}
  if(neuf('re')&&CAS&&ph==='vote'&&!moi)reecoute();
  if(Array.isArray(m.vo)&&CAS&&m.vo[0]===CAS.k&&ph==='vote'&&!moi)vote(p,m.vo[1]?1:0);
  if(tous)diffuse(true);else publie('/r/'+p.id,pour(p))}
function regle(k,v){if(!(k in REG))return;REG[k]=k==='niveau'?clamp(v|0,1,N.NIVEAUX.length):k==='tours'?clamp(v|0,1,3):k==='longueur'?clamp(v|0,0,2):v;ls('on_reg',JSON.stringify(REG));coche()}

/* ---------- messages vifs : heure, niveau du micro, morceaux de bande chiffrés ---------- */
function vif(p,m,direct){
  if(typeof m.y==='number')return repond(p,{z:m.y,s:now()},direct);
  if(typeof m.nv==='number'){p.niv=clamp(m.nv,0,9)/9;p.parle=!!m.p;p.tNiv=now();return}
  /* « pas de bande » : le micro de l'invité était fermé ou endormi au moment du buzz, inutile de l'attendre */
  if(typeof m.pb==='string'){if(CAS&&TOUR&&p.id===TOUR.acc&&m.pb===CAS.k&&!CAS.clip)CAS.sans=true;return}
  if(Array.isArray(m.v)&&m.v.length===4){const[u,j,nm,d]=m.v;if(typeof u!=='string'||u.length>12||!(nm>0&&nm<=40)||!(j>=0&&j<nm)||typeof d!=='string'||d.length>9200||!p.cle)return;
    let q=p.morc.get(u);if(!q||q.nm!==nm){if(p.morc.size>4)p.morc.clear();q={nm,L:[],n:0};p.morc.set(u,q)}
    if(q.L[j]===undefined){q.L[j]=d;q.n++}
    if(q.n===nm){p.morc.delete(u);let o;try{const P=q.L.map(VOIE.deb64),t=P.reduce((a,b)=>a+b.length,0);o=new Uint8Array(t);let x=0;for(const b of P){o.set(b,x);x+=b.length}}catch(e){return}
      VOIE.dechiffre(p.cle,o).then(c=>bande(p,VOIE.ouvre(c))).catch(()=>{})}}}
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(p,m){if(!VOIE.directOk||m.sdp.length>9000||typeof m.k!=='string'||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;dc.binaryType='arraybuffer';const colle=VOIE.recolle(),ouvert=()=>{if(p.dc===dc)p.direct=true};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc)p.direct=false};
      dc.onmessage=e=>{if(J.get(p.id)!==p)return;p.vu=now();if(typeof e.data==='string'){let q;try{q=JSON.parse(e.data)}catch(_){return}if(q)vif(p,q,true)}else{const o=colle(e.data);if(o)bande(p,VOIE.ouvre(o))}}});
    if(p.sigK!==m.k){o.pc.close();return}p.pc=o.pc;publie('/r/'+p.id,{sdp:o.sdp,kd:m.k})}catch(e){}}
/* un morceau de bande est arrivé : c'est la preuve du buzz en cours */
function enveloppe(x,n=220){const E=new Float32Array(n),pas=x.length/n;let max=.02;for(let i=0;i<n;i++){let m=0;for(let j=Math.floor(i*pas),f=Math.floor((i+1)*pas);j<f;j+=2){const v=Math.abs(x[j]);if(v>m)m=v}E[i]=m;/* l'échelle : la voix, pas le buzzer de la toute fin */if(m>max&&i<n*.9)max=m}for(let i=0;i<n;i++)E[i]=Math.min(1,E[i]/max);return E}
function bande(p,r){if(!r||!CAS||!TOUR||p.id!==TOUR.acc||r.u!==CAS.k||CAS.clip)return;CAS.clip={x:r.x,fe:r.fe};CAS.env=enveloppe(r.x);CAS.duree=r.x.length/r.fe;diffuse(true)}

/* ---------- la partie ---------- */
/* M : le tour de table en cours {no, niveau, ordre, i} ; TOUR : le passage en cours ; CAS : le buzz en cours */
let ph='attente',t0=now(),fin=0,depart=0,M=null,TOUR=null,CAS=null,partie=0,noTour=0,CLIPS=[],classe=[],gage=null,titres=[],betisier=null;
function phase(n,d=0){ph=n;t0=now();fin=d;musique();diffuse(true)}
function musique(){SONS.musique(!!REG.musique&&['attente','manche','bilan','fin'].includes(ph),ph==='fin'&&betisier&&betisier.i>=0&&betisier.i<CLIPS.length?.18:ph==='attente'?.42:.5)}
function accueil(){TOUR=null;CAS=null;M=null;depart=0;betisier=null;phase('attente')}
function lance(){if(presents().length<1)return accueil();partie++;noTour=0;CLIPS=[];betisier=null;gage=null;titres=[];classe=[];depart=0;for(const p of J.values())Object.assign(p,ZERO);manche(0)}
function manche(i){const niv=Math.min(N.NIVEAUX.length,REG.niveau+i);M={no:i,niveau:niv,ordre:melange(presents().map(p=>p.id)),i:0};TOUR=null;CAS=null;const nv=N.NIVEAUX[niv-1];
  phase('manche',annonce(nv.nom+' '+nv.regle)+(i?0:1.5));SONS.clac()}
const lecture=t=>clamp(.75+.2*String(t).trim().split(/\s+/).length,1.3,3.2);
/* les questions d'un passage : deux questions d'ouverture, des rafales, puis la fausse fin */
function compose(p){const n=LONGUEURS[REG.longueur],autres=melange(presents().filter(q=>q.id!==p.id).map(q=>q.n)),d=new Date(),JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],h=d.getHours();
  const faux=hasard(N.FAUX_PRENOMS.filter(f=>f.toLowerCase()!==p.n.toLowerCase())),idx=L=>L.map((_,i)=>i);
  const remplit=(R,k)=>{const a=autres.length?autres[k%autres.length]:'ton voisin',b=autres.length>1?autres[(k+1)%autres.length]:'ta voisine';
    return R.map(t=>typo(t.replace(/\{moi\}/g,p.n).replace(/\{autre2\}/g,b).replace(/\{autre\}/g,a).replace(/\{faux\}/g,faux).replace(/\{jour\}/g,JOURS[d.getDay()]).replace(/\{fauxjour\}/g,JOURS[(d.getDay()+3)%7]).replace(/\{mois\}/g,MOIS[d.getMonth()]).replace(/\{salut\}/g,h>=18||h<5?'Bonsoir':'Bonjour')))};
  const L=remplit(N.OUVERTURES[pioche('ouv',idx(N.OUVERTURES))[0]],0);let k=0;
  /* sans autre invité, pas de rafale qui parle des autres */
  const ok=idx(N.RAFALES).filter(i=>{const s=N.RAFALES[i].join(' ');return s.includes('{autre2}')?autres.length>1:s.includes('{autre}')?autres.length>0:true});
  while(L.length<n-2)L.push(...remplit(N.RAFALES[pioche('raf',ok)[0]],k++));L.length=n-2;
  const Q=L.map(t=>({t}));Q.push({ann:typo(hasard(N.ANNONCES_FIN))});remplit(N.FAUSSES_FINS[pioche('fin',idx(N.FAUSSES_FINS))[0]],0).forEach((t,i)=>Q.push({t,piege:i+1}));return Q}
function appel(){CAS=null;while(M.i<M.ordre.length&&!la(M.ordre[M.i]))M.i++;if(M.i>=M.ordre.length)return finManche();
  const p=J.get(M.ordre[M.i]),nv=N.NIVEAUX[M.niveau-1];noTour++;
  TOUR={k:uid(),acc:p.id,niveau:M.niveau,mots:[...nv.mots],maudits:pioche('maudit',N.MAUDITS.map((_,i)=>i),nv.maudits).map(i=>N.MAUDITS[i]),Q:compose(p),iq:-1,no:0,nq:LONGUEURS[REG.longueur],
    tQ:0,sub:'',tSub:0,lect:0,voix:0,tSil:0,tenu:0,pts:0,lents:0,fin:null,dem:null,mic:false,jure:0,vj:0,tDeb:0,par:null,phrase:'',lent:''};
  phase('appel',T_APPEL);SONS.clac()}
function serment(){const p=J.get(TOUR.acc);TOUR.mic=!!p&&p.mi===1;TOUR.jure=0;TOUR.vj=0;phase('serment',TOUR.mic?T_SERMENT:2.8)}
function interroge(){TOUR.tDeb=now();phase('question');question(0)}
function question(i){if(i>=TOUR.Q.length){/* la dernière réponse est donnée : on laisse au jury le temps de buzzer avant de libérer l'invité */if(!jures().length||(TOUR.sub==='sursis'&&now()-TOUR.tSub>=T_SURSIS))return finTour('libre');TOUR.sub='sursis';TOUR.tSub=now();diffuse(true);return}const q=TOUR.Q[i];TOUR.iq=i;TOUR.tQ=now();TOUR.voix=0;TOUR.tSil=0;TOUR.frappe=0;
  if(q.ann){TOUR.sub='annonce';TOUR.lect=0;SONS.acquitte()}else{TOUR.sub='attend';TOUR.no++;TOUR.lect=lecture(q.t)}diffuse(true)}
function repondu(lent){const p=J.get(TOUR.acc);TOUR.sub=lent?'lent':'ok';TOUR.tSub=now();
  if(lent){TOUR.lents++;TOUR.lent=hasard(N.LENT);SONS.lent()}else{TOUR.tenu++;TOUR.pts+=PTS_Q;if(p)p.pts+=PTS_Q;SONS.ok()}diffuse(true)}
/* cause : libre (toutes les questions passées), pris (mot interdit), fuite (parti ou jamais prêt), passe (il a passé son tour) */
function finTour(cause){const p=J.get(TOUR.acc);TOUR.fin=cause;TOUR.dem=null;
  if(p&&cause!=='passe'){p.passages++;p.tenu+=TOUR.tenu;if(cause==='libre'){p.pts+=PTS_LIBRE;TOUR.pts+=PTS_LIBRE;p.libre++;SONS.libre()}if(cause==='pris')p.vite=Math.min(p.vite,TOUR.tenu)}
  TOUR.phrase=typo(hasard(cause==='libre'?N.LIBRE:cause==='pris'?N.COUPABLE:cause==='fuite'?N.FUITE:['passe son tour.']));M.i++;phase('bilan',cause==='passe'?3.5:T_BILAN)}
function finManche(){if(M.no+1<REG.tours&&presents().length)manche(M.no+1);else podium()}
const jures=()=>presents().filter(p=>!TOUR||p.id!==TOUR.acc).map(p=>p.id);
function buzzer(p,aveu){const T=now();
  if(ph==='question'){if(!aveu&&p.gel>T)return;
    CAS={k:uid(),par:aveu?null:p.id,aveu,aussi:new Set(),clip:null,env:null,duree:0,votes:new Map(),re:0,verdict:null,phrase:'',tJoue:0,remb:false,gains:[]};
    TOUR.dem=TOUR.mic?{u:CAS.k,a:+Math.max(T-PREUVE[0],TOUR.tDeb+.1).toFixed(3),b:+(T+PREUVE[1]).toFixed(3)}:null;SONS.buzz();phase('buzz',T_BUZZ)}
  else if(ph==='buzz'&&CAS&&!aveu&&!CAS.aveu&&p.id!==CAS.par&&p.gel<=T)CAS.aussi.add(p.id)}
function preuve(){CAS.tJoue=now();SONS.rejoue(CAS.clip.x,CAS.clip.fe);phase('preuve',CAS.duree+.6)}
function votes(){if(CAS.aveu)return verdict(true);const Jr=jures();if(!Jr.length)return verdict(true);
  /* ceux qui ont buzzé ont déjà voté ; s'il n'y a qu'un juré, c'est lui qui confirme ou retire */
  if(Jr.length>1){CAS.votes.set(CAS.par,1);for(const id of CAS.aussi)CAS.votes.set(id,1)}phase('vote',T_VOTE)}
function vote(p,v){const Jr=jures();if(!Jr.includes(p.id))return;if(Jr.length>1&&(p.id===CAS.par||CAS.aussi.has(p.id)))return;if(CAS.votes.get(p.id)!==v){CAS.votes.set(p.id,v);SONS.pop();diffuse(true)}}
function reecoute(){if(!CAS.clip||CAS.re>=1)return;CAS.re++;CAS.tJoue=now();SONS.rejoue(CAS.clip.x,CAS.clip.fe);fin=Math.max(fin,now()-t0+CAS.duree+3);diffuse(true)}
function compte(){let c=0,n=0;for(const id of jures()){const v=CAS.votes.get(id);if(v===1)c++;else if(v===0)n++}return[c,n]}
function verdict(c){const acc=J.get(TOUR.acc),b=CAS.par&&J.get(CAS.par),T=now();CAS.verdict=c?1:0;CAS.phrase=typo(hasard(c?N.COUPABLE:N.ACQUITTE));TOUR.dem=null;
  if(c){if(b){b.pts+=PTS_BUZZ;b.buzz++;CAS.gains.push([b.n,PTS_BUZZ])}TOUR.par=CAS.par;
    if(CAS.clip&&acc){CLIPS.push({n:acc.n,c:acc.c,x:CAS.clip.x,fe:CAS.clip.fe});if(CLIPS.length>12)CLIPS.shift()}
    SONS.tampon();setTimeout(()=>SONS.coupable(),380)}
  else{if(b){const perdu=Math.min(b.pts,PTS_FAUX);b.pts-=perdu;b.faux++;b.gel=T+T_VERDICT+GEL;if(perdu)CAS.gains.push([b.n,-perdu])}for(const id of CAS.aussi){const q=J.get(id);if(q)q.gel=T+T_VERDICT+GEL}
    if(acc){acc.pts+=PTS_FAUX;TOUR.pts+=PTS_FAUX;CAS.gains.push([acc.n,PTS_FAUX])}SONS.tampon();setTimeout(()=>SONS.acquitte(),380)}
  phase('verdict',T_VERDICT)}
function podium(){TOUR=null;CAS=null;classe=[...J.values()].filter(p=>p.passages||p.pts||la(p.id)).sort((a,b)=>b.pts-a.pts||b.tenu-a.tenu).map(p=>({id:p.id,n:p.n,c:p.c,pts:p.pts,tenu:p.tenu}));
  const L=[...J.values()],meilleur=(k,min,inv)=>{let m=null;for(const p of L){const v=p[k];if(inv?v<min:v>=min){if(!m||(inv?v<m[k]:v>m[k]))m=p}}return m};titres=[];
  for(const[k,min,inv]of[['tenu',1],['buzz',1],['faux',1],['vite',99,1],['libre',1]]){const p=meilleur(k,min,inv);if(p&&(k!=='vite'||p.vite<99))titres.push([N.TITRES[k][0],N.TITRES[k][1],p.id,p.n,p.c])}
  gage=null;if(classe.length>1){const g=N.GAGES[pioche('gage',N.GAGES.map((_,i)=>i))[0]];gage=[classe[classe.length-1].n,typo(g[0]),typo(g[1])]}
  betisier={i:-1,t:now()+6,tJoue:0,d:0,env:null};SONS.podium();phase('fin',T_FIN)}

/* tout ce qui avance tout seul */
let derTick=now(),derTic=0;
function tick(){const T=now(),dt=clamp(T-derTick,0,.3),e=T-t0;derTick=T;
  if(ph==='attente'){if(depart&&T>=depart){depart=0;if(presents().length>=1)lance();else diffuse(true)}}
  else if(ph==='manche'){if(e>=fin)appel()}
  else if(ph==='fin'){
    /* le bêtisier : les aveux de la soirée, l'un après l'autre */
    if(betisier&&T>=betisier.t&&betisier.i<CLIPS.length){betisier.i++;const k=CLIPS[betisier.i];if(k){const n=Math.min(k.x.length,Math.round(k.fe*3.4)),x=k.x.subarray(k.x.length-n);betisier.env=enveloppe(x,120);betisier.d=n/k.fe;betisier.tJoue=T;betisier.t=T+betisier.d+1.3;SONS.rejoue(x,k.fe)}musique()}
    if(e>=fin)accueil()}
  else if(TOUR){const acc=J.get(TOUR.acc);
    /* l'invité sur le gril a disparu */
    if(['appel','serment','question'].includes(ph)&&(!acc||T-acc.vu>T_ABSENT))return finTour('fuite');
    /* le micro peut se fermer ou se rouvrir en cours de passage (page du téléphone rechargée) */
    if((ph==='serment'||ph==='question')&&acc){const mic=acc.mi===1;if(mic!==TOUR.mic){TOUR.mic=mic;diffuse(true)}}
    if(ph==='appel'){if(e>=fin)finTour('fuite')}
    else if(ph==='serment'){
      if(TOUR.mic&&!TOUR.jure&&e>.5&&acc.parle&&T-acc.tNiv<1){TOUR.vj+=dt;if(TOUR.vj>=.3){TOUR.jure=T;SONS.jure();diffuse(true)}}
      if(TOUR.jure?T-TOUR.jure>=T_JURE:e>=fin)interroge()}
    else if(ph==='question'){const eq=T-TOUR.tQ;
      if(TOUR.sub==='sursis'){if(T-TOUR.tSub>=T_SURSIS)finTour('libre')}
      else if(TOUR.sub==='annonce'){if(eq>=T_ANNONCE)question(TOUR.iq+1)}
      else if(TOUR.sub==='ok'){if(T-TOUR.tSub>=T_ENTRE)question(TOUR.iq+1)}
      else if(TOUR.sub==='lent'){if(T-TOUR.tSub>=T_LENT)question(TOUR.iq+1)}
      else{const vivant=TOUR.mic&&T-acc.tNiv<1.5;
        if(vivant){if(acc.parle&&eq>T_SOURD){TOUR.voix+=dt;TOUR.tSil=T}
          const limite=TOUR.lect+T_REP[TOUR.niveau-1];
          if(TOUR.voix>=VOIX_MIN&&!acc.parle&&T-TOUR.tSil>=T_SILENCE&&eq>=TOUR.lect)repondu(false);
          else if(TOUR.voix<VOIX_MIN&&eq>limite)repondu(true);
          else if(eq>TOUR.lect+T_MAX)repondu(false);
          else if(TOUR.voix<VOIX_MIN&&eq>TOUR.lect){const reste=limite-eq,pas=reste<1.6?.25:.5;if(T-derTic>=pas){derTic=T;SONS.tic(reste<1.6)}}}
        else if(eq>TOUR.lect+T_SANS_MICRO)repondu(false)}}
    else if(ph==='buzz'){if(TOUR.dem&&!CAS.remb&&e>.6){CAS.remb=true;SONS.rembobine(T_BUZZ-.7)}
      if(e>=fin){if(CAS.clip)preuve();else if(!TOUR.dem||CAS.sans||e>=T_BANDE)votes()}}
    else if(ph==='preuve'){if(e>=fin)votes()}
    else if(ph==='vote'){const Jr=jures(),[c,n]=compte();if((c+n>=Jr.length&&e>1.2)||e>=fin)verdict(Jr.length>1?c>n:n===0)}
    else if(ph==='verdict'){if(e>=fin){if(CAS.verdict)finTour('pris');else{const i=TOUR.iq+1;CAS=null;phase('question');question(i)}}}
    else if(ph==='bilan'){if(e>=fin)appel()}}
  diffuse()}
/* la touche → : la suite, sans attendre */
function passe(){SONS.demarre();
  if(ph==='attente'){if(presents().length>=1)lance()}else if(ph==='manche')appel();else if(ph==='appel')serment();else if(ph==='serment')interroge();
  else if(ph==='question'){if(TOUR.sub==='sursis')finTour('libre');else if(TOUR.sub==='attend')repondu(false);else question(TOUR.iq+1)}else if(ph==='buzz'||ph==='preuve')votes();
  else if(ph==='vote'){const[c,n]=compte();verdict(jures().length>1?c>n:n===0)}else if(ph==='verdict'){fin=0}else if(ph==='bilan')appel();else if(ph==='fin')lance()}
const nomPasse=()=>ph==='attente'?'Lancer la partie':ph==='fin'?'Rejouer':'Passer';

/* ---------- ce que voit chaque téléphone ---------- */
const cle=()=>[partie,ph,TOUR?TOUR.k+TOUR.iq+TOUR.sub:'',CAS?CAS.k+(CAS.verdict??''):''].join('|');
function pour(p){const T=now(),o={ph,cle:cle(),t:fin?Math.max(0,+(t0+fin-T).toFixed(1)):0,n:p.n,co:p.c,np:presents().length,pts:p.pts};
  if(ph==='attente'){o.rg=[REG.niveau,REG.tours,REG.longueur];if(depart)o.cd=Math.max(1,Math.ceil(depart-T))}
  if(M){const nv=N.NIVEAUX[M.niveau-1];o.ma=[M.no+1,REG.tours,M.niveau,nv.nom,nv.regle];if(!TOUR)o.mots=nv.mots}
  if(TOUR){const a=J.get(TOUR.acc),moi=p.id===TOUR.acc;o.k=TOUR.k;o.acc=[a?a.n:'?',a?a.c:0];o.moi=moi?1:0;o.mots=[...TOUR.mots,...TOUR.maudits];o.nm=TOUR.maudits.length;o.iq=[TOUR.no,TOUR.nq];o.gel=Math.max(0,Math.ceil(p.gel-T));o.mic=TOUR.mic?1:0;
    if(moi){if(TOUR.dem&&!(CAS&&CAS.clip))o.dem=TOUR.dem;o.ju=TOUR.jure?1:0;o.tp=TOUR.pts}
    if(TOUR.fin)o.bl=[TOUR.fin,TOUR.tenu,TOUR.pts,TOUR.par?nom(TOUR.par):'',TOUR.phrase]}
  if(CAS){const Jr=jures(),seul=Jr.length<2,mien=CAS.par===p.id||CAS.aussi.has(p.id),[c,n]=compte();
    o.cas={k:CAS.k,par:CAS.par?nom(CAS.par):'',av:CAS.aveu?1:0,mien:mien?1:0,v:CAS.votes.has(p.id)?CAS.votes.get(p.id):null,c,n,bande:CAS.clip?1:0,re:CAS.clip&&CAS.re<1?1:0,vd:CAS.verdict,
      peut:ph==='vote'&&Jr.includes(p.id)&&(seul||!mien)?1:0,seul:seul?1:0,g:CAS.gains.filter(g=>g[0]===p.n).reduce((a,g)=>a+g[1],0)}}
  if(ph==='bilan'||ph==='fin'){const L=ph==='fin'?classe:[...J.values()].filter(q=>la(q.id)||q.pts).sort((a,b)=>b.pts-a.pts);o.cl=L.map(q=>[q.id,q.n,q.c,q.pts])}
  if(ph==='fin'){if(gage)o.ga=gage;o.ti=titres.filter(x=>x[2]===p.id).map(x=>x[0])}
  return o}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<1)return;derDiff=T;for(const p of J.values())if(la(p.id))publie('/r/'+p.id,pour(p))}

/* ---------- dessin ---------- */
const cv=$('scene'),c=cv.getContext('2d');let W=0,H=0,dpr=1,ech=1,cx=0,cy=0,u=1;/* ech : pixels par mètre du bureau ; u : un centimètre */
const TITRE='"Bebas Neue",Impact,"Arial Narrow",sans-serif',COND='"Barlow Condensed","Arial Narrow",Impact,sans-serif',TXT='"Barlow Semi","Segoe UI",system-ui,sans-serif',MACH='"Special Elite","Courier New",monospace';
const ENCRE='#1d1712',ROUGE='#b3201c',VERT='#1c6e3d',GRIS='#6b6256';
const IM={};let fondCle='';for(const n of['nuit','lampe','alerte','bobine-g-nuit','bobine-g-lampe','bobine-d-nuit','bobine-d-lampe']){const i=new Image();i.src='img/'+n+'.webp';i.onload=()=>{IM[n]=i;fondCle=''}}
function taille(){W=innerWidth;H=innerHeight;dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3.7e6/(W*H)));cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  /* le bureau est calculé plus large que nécessaire : on montre au moins 1,42 m de large et 0,90 m de haut, quelle que soit la forme de l'écran */
  ech=Math.min(W/1.42,H/.9);cx=W/2;cy=H/2;u=ech/100;fondCle=''}
addEventListener('resize',taille);
const X=x=>cx+x*ech,Y=y=>cy-y*ech;
/* le fond : la pièce la nuit, la lampe par-dessus, le gyrophare du buzz ; recomposé seulement quand une lumière change */
const fondC=document.createElement('canvas');let alerteC=null;
function fond(L,A){const k=[cv.width,cv.height,Math.round(L*50),Math.round(A*30)].join();
  if(k!==fondCle){fondCle=k;fondC.width=cv.width;fondC.height=cv.height;const f=fondC.getContext('2d');f.setTransform(dpr,0,0,dpr,0,0);f.fillStyle='#0b0705';f.fillRect(0,0,W,H);
    const x=X(-B.LV/2),y=Y(B.HV/2),w=B.LV*ech,h=B.HV*ech;
    if(IM.nuit){f.globalAlpha=1-(1-(B.K||.55))*L;f.drawImage(IM.nuit,x,y,w,h)}
    if(IM.lampe&&L>0){f.globalCompositeOperation='screen';f.globalAlpha=L;f.drawImage(IM.lampe,x,y,w,h)}
    if(IM.alerte&&A>0){if(!alerteC){alerteC=document.createElement('canvas');alerteC.width=IM.alerte.naturalWidth;alerteC.height=IM.alerte.naturalHeight;const a=alerteC.getContext('2d');a.drawImage(IM.alerte,0,0);a.globalCompositeOperation='multiply';a.fillStyle='#ff2410';a.fillRect(0,0,alerteC.width,alerteC.height)}
      f.globalCompositeOperation='screen';f.globalAlpha=A;f.drawImage(alerteC,x,y,w,h)}}
  c.drawImage(fondC,0,0,W,H)}
/* les bobines : un calque de nuit et un calque sous la lampe, qui tournent ; leur ombre tourne avec elles */
const ombres={};
function ombre(n){if(ombres[n])return ombres[n];const i=IM['bobine-'+n+'-lampe'];if(!i)return null;const o=document.createElement('canvas');o.width=o.height=160;const x=o.getContext('2d');x.filter='blur(3px)';x.drawImage(i,8,8,144,144);x.filter='none';x.globalCompositeOperation='source-in';x.fillStyle='#000';x.fillRect(0,0,160,160);return ombres[n]=o}
const ANG=[0,0];
function bobines(L){B.bobines.forEach((b,i)=>{const n='gd'[i],x=X(b.x),y=Y(b.y),r=b.r*ech,a=IM['bobine-'+n+'-nuit'],l=IM['bobine-'+n+'-lampe'],o=ombre(n);
    c.save();c.translate(x,y);
    if(o){c.save();c.translate(r*.04,r*.06);c.rotate(-ANG[i]);c.globalAlpha=.34*(.4+.6*L);c.drawImage(o,-r*1.11,-r*1.11,r*2.22,r*2.22);c.restore()}
    c.rotate(-ANG[i]);if(a)c.drawImage(a,-r,-r,2*r,2*r);if(l&&L>0){c.globalAlpha=L;c.drawImage(l,-r,-r,2*r,2*r)}c.restore()})}
/* ----- écrire ----- */
function ecrit(t,x,y,z,col,{f=COND,g=700,al='center',max=0,base='middle'}={}){c.font=`${g} ${z}px ${f}`;c.textAlign=al;c.textBaseline=base;c.fillStyle=col;
  if(max){const w=c.measureText(t).width;if(w>max){c.save();c.translate(x,y);c.scale(max/w,1);c.fillText(t,0,0);c.restore();return max}}c.fillText(t,x,y);return max?Math.min(max,c.measureText(t).width):0}
function lignes(t,z,max,f=TXT,g=600){c.font=`${g} ${z}px ${f}`;const L=[];let l='';for(const m of String(t).split(' ')){const e=l?l+' '+m:m;if(l&&c.measureText(e).width>max){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
function bloc(t,x,y,z,max,col,{f=TXT,g=600,al='left',inter=1.22}={}){const L=lignes(t,z,max,f,g);L.forEach((l,i)=>ecrit(l,x,y+i*z*inter,z,col,{f,g,al}));return L.length*z*inter}
/* la plus grande taille qui tient dans la boîte, en nl lignes au plus */
function ajuste(t,zmax,zmin,max,nl,f=COND,g=700,hmax=1e9,inter=1.08){let z=zmax;for(;z>zmin;z*=.94){const L=lignes(t,z,max,f,g);if(L.length<=nl&&L.length*z*inter<=hmax&&L.every(l=>c.measureText(l).width<=max))break}return z}
function rr(x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
/* dessiner sur un objet du bureau : origine en son centre, tourné comme lui, en pixels */
function sur(o,f){c.save();c.translate(X(o.x),Y(o.y));c.rotate(-(o.rot||0)*RAD);f(o.w*ech,o.h*ech);c.restore()}
/* un coup de tampon : il s'écrase, puis l'encre reste */
function tampon(t,x,y,z,col,rot,e){if(e<0)return;const k=e<.16?2.3-1.3*lisse(e/.16):1;c.save();c.translate(x,y);c.rotate(rot*RAD);c.scale(k,k);c.globalAlpha=clamp(e/.1,0,1)*.9;c.globalCompositeOperation='multiply';
  c.font=`400 ${z}px ${TITRE}`;const w=c.measureText(t).width+z*.7,h=z*1.25;c.strokeStyle=col;c.lineWidth=z*.09;rr(-w/2,-h/2,w,h,z*.14);c.stroke();c.lineWidth=z*.03;rr(-w/2+z*.12,-h/2+z*.12,w-z*.24,h-z*.24,z*.08);c.stroke();
  ecrit(t,0,z*.06,z,col,{f:TITRE,g:400});c.restore()}
/* une étiquette gaufrée (ruban à lettres en relief) */
function etiquette(t,x,y,w,h,col,rot=0){c.save();c.translate(x,y);c.rotate(rot*RAD);c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=h*.18;c.shadowOffsetY=h*.07;c.fillStyle=col;rr(-w/2,-h/2,w,h,h*.1);c.fill();c.shadowColor='transparent';
  const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(.35,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.25)');c.fillStyle=g;rr(-w/2,-h/2,w,h,h*.1);c.fill();
  const z=h*.7;ecrit(t,z*.03,h*.05+z*.04,z,'rgba(0,0,0,.4)',{max:w-h*.5});ecrit(t,0,h*.05,z,'#fff',{max:w-h*.5});c.restore()}
function pastille(x,y,z,col,n,{al=1,sous='',cadre=''}={}){c.save();c.globalAlpha=al;c.font=`700 ${z}px ${COND}`;const ws=sous?(c.font=`700 ${z*.9}px ${COND}`,c.measureText(sous).width+z*.55):0;c.font=`700 ${z}px ${COND}`;const w=c.measureText(n).width+z*1.95+ws;
  c.fillStyle='rgba(10,12,10,.82)';rr(x,y-z*.78,w,z*1.56,z*.78);c.fill();if(cadre){c.strokeStyle=cadre;c.lineWidth=z*.1;c.stroke()}
  c.fillStyle=col;c.beginPath();c.arc(x+z*.78,y,z*.38,0,TAU);c.fill();c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1;c.stroke();ecrit(n,x+z*1.4,y+z*.05,z,'#f6efdd',{al:'left'});if(sous)ecrit(sous,x+w-z*.6,y+z*.05,z*.9,'#ffd23a',{al:'right'});c.restore();return w}
function largeurPastille(z,n,sous){c.font=`700 ${z*.9}px ${COND}`;const ws=sous?c.measureText(sous).width+z*.55:0;c.font=`700 ${z}px ${COND}`;return c.measureText(n).width+z*1.95+ws}
/* une rangée de pastilles centrée, sur une ou deux lignes */
function rangee(L,y,z,max){const ws=L.map(q=>largeurPastille(z,q.n,q.sous));let rangs=[[]],l=0;ws.forEach((w,i)=>{if(l+w>max&&rangs[rangs.length-1].length){rangs.push([]);l=0}rangs[rangs.length-1].push(i);l+=w+z*.5});
  rangs.slice(0,2).forEach((R,k)=>{const tot=R.reduce((a,i)=>a+ws[i]+z*.5,-z*.5);let x=cx-tot/2;for(const i of R){pastille(x,y+k*z*1.85,z,L[i].col,L[i].n,L[i]);x+=ws[i]+z*.5}});return Math.min(2,rangs.length)}
let qrU='',qrC=null;
function qr(){const r=new URLSearchParams(location.search).get('relais'),url=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(url===qrU)return qrC;qrU=url;const q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),z=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*z;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#120d08';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*z,(j+m)*z,z,z);return qrC}

/* ----- les instruments du bureau ----- */
let vuAff=0,vuVit=0;
function vumetre(cible,dt){/* l'aiguille a du poids : elle part vite et retombe doucement */
  vuVit+=((cible-vuAff)*90-vuVit*13)*dt;vuAff=clamp(vuAff+vuVit*dt,-.03,1.06);const v=B.vu;c.save();c.translate(X(v.x),Y(v.y));const w=v.w*ech,h=v.h*ech,py=h*.78,R=h*1.02,a0=-46*RAD,a1=46*RAD;
  c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();c.lineCap='butt';
  c.strokeStyle='#2a2017';c.lineWidth=h*.022;c.beginPath();c.arc(0,py,R,-Math.PI/2+a0,-Math.PI/2+a0+(a1-a0)*.68);c.stroke();c.strokeStyle=ROUGE;c.lineWidth=h*.06;c.beginPath();c.arc(0,py,R-h*.02,-Math.PI/2+a0+(a1-a0)*.68,-Math.PI/2+a1);c.stroke();
  for(let i=0;i<=10;i++){const a=a0+(a1-a0)*i/10,s=Math.sin(a),k=Math.cos(a),l=i%5===0?.13:.07;c.strokeStyle=i>=7?ROUGE:'#2a2017';c.lineWidth=h*(i%5===0?.028:.018);c.beginPath();c.moveTo(s*R,py-k*R);c.lineTo(s*(R+h*l),py-k*(R+h*l));c.stroke()}
  ecrit('VU',0,h*.2,h*.2,'#2a2017',{f:COND});
  const a=a0+(a1-a0)*vuAff;c.strokeStyle='#15100b';c.lineWidth=h*.03;c.lineCap='round';c.beginPath();c.moveTo(Math.sin(a)*h*.2,py-Math.cos(a)*h*.2);c.lineTo(Math.sin(a)*(R+h*.1),py-Math.cos(a)*(R+h*.1));c.stroke();
  c.fillStyle='#15100b';c.beginPath();c.arc(0,py+h*.05,h*.2,0,TAU);c.fill();c.restore()}
function compteur(n){const k=B.compteur,w=k.w*ech,h=k.h*ech,t=String(n).padStart(3,'0');c.save();c.translate(X(k.x),Y(k.y));
  for(let i=0;i<3;i++){const x=(i-1)*w*.31;c.fillStyle=i===2?'#e9e2cf':'#15130f';c.fillRect(x-w*.14,-h*.42,w*.28,h*.84);ecrit(t[i],x,h*.06,h*.78,i===2?'#15130f':'#e9e2cf',{f:COND})}c.restore()}
function voyant(on,T){if(!on)return;const v=B.voyant,x=X(v.x),y=Y(v.y),r=v.r*ech,k=.72+.28*Math.sin(T*6);c.save();c.globalCompositeOperation='lighter';
  let g=c.createRadialGradient(x,y,0,x,y,r*5);g.addColorStop(0,`rgba(255,60,40,${.75*k})`);g.addColorStop(.25,`rgba(255,30,20,${.3*k})`);g.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r*5,0,TAU);c.fill();
  g=c.createRadialGradient(x-r*.2,y-r*.2,0,x,y,r);g.addColorStop(0,`rgba(255,220,200,${.9*k})`);g.addColorStop(1,`rgba(255,40,20,${.6*k})`);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.restore()}
/* le chronomètre : f de 0 à 1 (un tour), la zone écoulée se teinte */
function chrono(f,col,al=1){const k=B.chrono,x=X(k.x),y=Y(k.y),r=k.r*ech;c.save();c.translate(x,y);c.globalAlpha=al;
  for(let i=0;i<60;i++){const a=i/60*TAU,g=i%5===0;c.strokeStyle='#2a2017';c.lineWidth=r*(g?.035:.016);c.beginPath();c.moveTo(Math.sin(a)*r*(g?.8:.88),-Math.cos(a)*r*(g?.8:.88));c.lineTo(Math.sin(a)*r*.96,-Math.cos(a)*r*.96);c.stroke()}
  for(const[i,t]of[[0,'60'],[1,'15'],[2,'30'],[3,'45']]){const a=i/4*TAU;ecrit(t,Math.sin(a)*r*.6,-Math.cos(a)*r*.6+r*.02,r*.22,'#2a2017',{f:COND})}
  f=clamp(f,0,1);if(f>0){c.globalAlpha=al*.28;c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.arc(0,0,r*.78,-Math.PI/2,-Math.PI/2+f*TAU);c.closePath();c.fill();c.globalAlpha=al}
  c.rotate(f*TAU);c.strokeStyle=col;c.lineWidth=r*.05;c.lineCap='round';c.beginPath();c.moveTo(0,r*.2);c.lineTo(0,-r*.86);c.stroke();c.fillStyle='#15100b';c.beginPath();c.arc(0,0,r*.09,0,TAU);c.fill();c.restore()}
/* la bande sonore de la preuve : son dessin, et la tête de lecture */
function onde(E,x,y,w,h,f,col=ENCRE){const n=E.length,p=w/n;c.fillStyle=col;for(let i=0;i<n;i++){const a=Math.max(.04,E[i])*h/2;c.globalAlpha=i/n<=f?.95:.3;c.fillRect(x+i*p,y-a,Math.max(1,p*.62),a*2)}c.globalAlpha=1;
  if(f>0&&f<1){c.fillStyle=ROUGE;c.fillRect(x+w*f-u*.15,y-h*.62,u*.3,h*1.24)}}

/* ----- la feuille du procès-verbal : tout ce qui se lit en grand ----- */
const nomMaj=id=>nom(id).toUpperCase();
function entete(g,d,w,h){ecrit(g,-w/2+u*3,-h/2+u*2.9,u*2.3,GRIS,{f:MACH,g:400,al:'left',max:w*.6});if(d)ecrit(d,w/2-u*3,-h/2+u*2.9,u*2.3,GRIS,{f:MACH,g:400,al:'right',max:w*.34});
  c.strokeStyle='rgba(29,23,18,.28)';c.lineWidth=Math.max(1,u*.08);c.beginPath();c.moveTo(-w/2+u*3,-h/2+u*4.9);c.lineTo(w/2-u*3,-h/2+u*4.9);c.stroke()}
function grand(t,y,w,zmax,col,nl=2,hmax=1e9,f=COND,g=700){const z=ajuste(t,zmax,u*3,w,nl,f,g,hmax),L=lignes(t,z,w,f,g),it=z*1.08;L.forEach((l,i)=>ecrit(l,0,y+(i-(L.length-1)/2)*it,z,col,{f,g,max:w}));return z}
function papier(T){const e=T-t0;sur(B.papier,(w,h)=>{const li=w-u*8;
  if(ph==='attente'){
    const x0=-w/2+u*4.5;c.font=`400 ${u*11.6}px ${TITRE}`;let x=x0;for(const[t,col]of[['NI ',ENCRE],['OUI',ROUGE]]){ecrit(t,x,-u*5.2,u*11.6,col,{f:TITRE,g:400,al:'left'});x+=c.measureText(t).width}
    x=x0;for(const[t,col]of[['NI ',ENCRE],['NON',ROUGE]]){ecrit(t,x,u*5.1,u*11.6,col,{f:TITRE,g:400,al:'left'});x+=c.measureText(t).width}
    ecrit('L’INTERROGATOIRE',x0+u*.3,u*12.6,u*2.5,GRIS,{f:MACH,g:400,al:'left'});
    const xr=-w/2+u*37,wr=w/2-u*4-xr;let y=-h/2+u*4.6;const z=u*3.05;
    const R=[MUR?'Chacun son tour sur le gril, debout près de l’écran, le téléphone tenu comme un micro. L’écran questionne : on répond vite.':'Chacun son tour sur le gril, debout au bord de l’image, le téléphone tenu comme un micro. L’écran questionne : on répond vite.','Interdit de dire OUI ou NON. Le jury buzze au premier mot interdit.','On réécoute la bande, et le jury tranche.'];
    R.forEach((t,i)=>{c.fillStyle=ROUGE;c.beginPath();c.arc(xr+u*1.9,y,u*1.9,0,TAU);c.fill();ecrit(String(i+1),xr+u*1.9,y+u*.15,u*2.7,'#f6efdd');y+=bloc(typo(t),xr+u*5.2,y,z,wr-u*5.2,ENCRE)+u*1.3})}
  else if(ph==='manche'){const nv=N.NIVEAUX[M.niveau-1];entete(REG.tours>1?'TOUR DE TABLE '+(M.no+1)+' SUR '+REG.tours:'RÈGLE DU JEU','NIVEAU '+M.niveau+' SUR '+N.NIVEAUX.length,w,h);
    ecrit(typo('« '+nv.nom.toUpperCase()+' »'),0,-u*2.2,u*11,ENCRE,{f:TITRE,g:400,max:li});ecrit(typo(nv.regle),0,u*6.2,u*4.3,ROUGE,{max:li});
    ecrit(typo(M.no?'Le jury buzze au premier mot interdit.':'Sur le gril : réponds vite. Dans le jury : buzze au premier mot interdit.'),0,u*11.6,u*3,GRIS,{f:TXT,g:600,max:li})}
  else if(ph==='fin')papierFin(T,w,h,li);
  else if(!TOUR)return;
  else if(ph==='appel'){entete('FICHE N° '+String(noTour).padStart(2,'0'),'AU SUIVANT',w,h);ecrit('SUR LE GRIL',0,-u*6.6,u*4.6,ROUGE,{max:li});
    ecrit(nomMaj(TOUR.acc),0,u*1.4,u*11.5,ENCRE,{f:TITRE,g:400,max:li});c.fillStyle=coul(TOUR.acc);c.fillRect(-u*14,u*7.1,u*28,u*.7);
    ecrit(typo(nom(TOUR.acc)+', debout face au jury ! Téléphone tenu comme un micro, puis touche « Je suis prêt ».'),0,u*11.7,u*3.05,ENCRE,{f:TXT,g:600,max:li})}
  else if(ph==='serment'){entete('INTERROGATOIRE DE '+nomMaj(TOUR.acc),'ESSAI DU MICRO',w,h);
    if(TOUR.mic){ecrit(typo(nomMaj(TOUR.acc)+', DIS BIEN FORT :'),0,-u*6.2,u*4.6,ENCRE,{max:li});ecrit(typo('« JE LE JURE ! »'),0,u*3.8,u*12.5,ROUGE,{f:TITRE,g:400,max:li});
      if(TOUR.jure)tampon('MICRO OK',w*.33,u*7,u*5,VERT,-9,T-TOUR.jure)}
    else{ecrit('SANS MICRO',0,-u*2.5,u*10,ENCRE,{f:TITRE,g:400,max:li});ecrit(typo('Pas de bande à réécouter : jury, ouvrez grand les oreilles !'),0,u*7.5,u*3.6,ROUGE,{max:li})}}
  else if(ph==='question'&&TOUR.sub==='sursis'){entete('INTERROGATOIRE DE '+nomMaj(TOUR.acc),'DERNIÈRE CHANCE',w,h);const es=T-TOUR.tSub;
    ecrit(typo('LE JURY N’A RIEN ENTENDU ?'),0,u*.6,u*9,ENCRE,{f:TITRE,g:400,max:li});ecrit(typo('Dernière chance de buzzer'+'.'.repeat(1+Math.min(2,Math.floor(es/(T_SURSIS/3))))),0,u*9.4,u*3.4,ROUGE,{f:MACH,g:400,max:li})}
  else if(ph==='question'){const q=TOUR.Q[TOUR.iq];if(!q)return;
    if(q.ann){entete('INTERROGATOIRE DE '+nomMaj(TOUR.acc),'',w,h);ecrit(q.ann,0,u*1.5,u*10.5,VERT,{f:TITRE,g:400,max:li});return}
    entete('INTERROGATOIRE DE '+nomMaj(TOUR.acc),q.piege===1?'… ENCORE UNE !':q.piege===2?'LA DERNIÈRE, PROMIS':'QUESTION '+TOUR.no+' SUR '+TOUR.nq,w,h);
    /* la question se tape à la machine, très vite */
    const n=Math.min(q.t.length,Math.floor((T-TOUR.tQ)/.013)+1);if(n>TOUR.frappe){if(TOUR.frappe%3===0)SONS.frappe();TOUR.frappe=n;if(n>=q.t.length)SONS.cloche()}
    const z=ajuste(q.t,u*9.4,u*4,li,2,COND,700,h-u*9),L=lignes(q.t,z,li),it=z*1.08;let fait=0;
    c.globalAlpha=TOUR.sub==='lent'?.2:1;L.forEach((l,i)=>{const vis=clamp(n-fait,0,l.length);if(vis>0){c.font=`700 ${z}px ${COND}`;const wl=c.measureText(l).width;ecrit(l.slice(0,vis),-wl/2,u*2.6+(i-(L.length-1)/2)*it,z,ENCRE,{al:'left'})}fait+=l.length+1});c.globalAlpha=1;
    if(TOUR.sub==='ok')tampon('+'+PTS_Q,w*.41,h*.3,u*4.4,VERT,-8,T-TOUR.tSub);
    if(TOUR.sub==='lent')tampon(TOUR.lent,0,u*2.6,u*9,ROUGE,-6,T-TOUR.tSub)}
  else if(ph==='buzz'){entete('INTERROGATOIRE DE '+nomMaj(TOUR.acc),'ARRÊT SUR LA BANDE',w,h);const k=1+.06*Math.sin(e*18)*Math.max(0,1-e);
    c.save();c.translate(-w*.25,u*2.6);c.scale(k,k);ecrit(CAS.aveu?'AVEUX !':'BUZZ !',0,0,u*15.5,ROUGE,{f:TITRE,g:400,max:w*.42});c.restore();
    const x=w*.02,wd=w/2-u*4-x;
    if(CAS.aveu){ecrit(nomMaj(TOUR.acc),x,-u*2,u*7,ENCRE,{f:TITRE,g:400,al:'left',max:wd});ecrit(typo('se dénonce : un mot interdit est sorti !'),x,u*5,u*3.3,ENCRE,{f:TXT,g:600,al:'left',max:wd})}
    else{ecrit(nomMaj(CAS.par),x,-u*2,u*7,ENCRE,{f:TITRE,g:400,al:'left',max:wd});ecrit(typo('a entendu un mot interdit !'),x,u*4.6,u*3.4,ENCRE,{f:TXT,g:600,al:'left',max:wd});
      if(CAS.aussi.size)ecrit(typo('Et aussi : '+[...CAS.aussi].map(nom).join(', ')),x,u*9.4,u*2.8,GRIS,{f:TXT,g:600,al:'left',max:wd})}}
  else if(ph==='preuve'){entete('PIÈCE À CONVICTION : LA BANDE','RÉPONSE DE '+nomMaj(TOUR.acc),w,h);onde(CAS.env,-li/2,u*1.6,li,u*13,(T-CAS.tJoue)/CAS.duree);
    ecrit(typo('Écoutez bien…'),0,h/2-u*2.6,u*2.8,GRIS,{f:MACH,g:400})}
  else if(ph==='vote'){const Jr=jures(),seul=Jr.length<2;entete(seul?typo(nomMaj(CAS.par)+', TU MAINTIENS ?'):'LE JURY DÉLIBÈRE',seul?(CAS.clip?'':'SANS LA BANDE'):typo('À ÉGALITÉ : NON COUPABLE'),w,h);
    const C=Jr.filter(id=>CAS.votes.get(id)===1),NC=Jr.filter(id=>CAS.votes.get(id)===0),col=(t,L,x,cl)=>{ecrit(t,x,-u*4.4,u*7.6,cl,{f:TITRE,g:400,max:w*.42});
      if(seul){bloc(typo(x<0?'Le mot interdit est bien sorti.':'Fausse alerte : je retire mon buzz.'),x-w*.19,u*3.6,u*3.2,w*.38,ENCRE);if(L.length)tampon('CHOISI',x,u*9.6,u*3.4,cl,-6,1)}
      else{ecrit(String(L.length),x,u*4.2,u*9,cl,{f:TITRE,g:400});ecrit(typo(L.map(nom).join(', ')),x,u*10.6,u*2.7,ENCRE,{f:TXT,g:600,max:w*.42})}};
    col('COUPABLE',C,-w*.25,ROUGE);col('NON COUPABLE',NC,w*.25,VERT);c.strokeStyle='rgba(29,23,18,.3)';c.lineWidth=Math.max(1,u*.1);c.beginPath();c.moveTo(0,-u*7.5);c.lineTo(0,u*12.5);c.stroke();
    /* la bande réécoutée pendant le vote : tout en bas de la feuille */if(CAS.re&&T-CAS.tJoue<CAS.duree)onde(CAS.env,-u*20,h/2-u*1.9,u*40,u*2.6,(T-CAS.tJoue)/CAS.duree,GRIS)}
  else if(ph==='verdict'){entete('INTERROGATOIRE DE '+nomMaj(TOUR.acc),'VERDICT',w,h);const ok=!CAS.verdict;
    ecrit(nomMaj(TOUR.acc),-w/2+u*5,-u*3.2,u*8,ENCRE,{f:TITRE,g:400,al:'left',max:w*.4});ecrit(CAS.phrase,-w/2+u*5,u*3.6,u*3.5,ENCRE,{f:TXT,g:600,al:'left',max:w*.42});
    CAS.gains.forEach(([n,g],i)=>ecrit(typo((g>0?'+':'−')+Math.abs(g)+' pour '+n),-w/2+u*5,u*8+i*u*3.3,u*3,g>0?VERT:ROUGE,{al:'left',max:w*.42}));
    if(ok&&CAS.par)ecrit(typo('Buzzer grillé '+GEL+' s : '+[CAS.par,...CAS.aussi].map(nom).join(', ')),-w/2+u*5,u*8+CAS.gains.length*u*3.3,u*2.4,GRIS,{f:TXT,g:600,al:'left',max:w*.42});
    tampon(ok?'NON COUPABLE':'COUPABLE',w*.23,u*2.4,ok?u*8.6:u*11.5,ok?VERT:ROUGE,-7,e-.12)}
  else if(ph==='bilan'){entete('FICHE N° '+String(noTour).padStart(2,'0'),'CLASSÉE',w,h);const f=TOUR.fin,x=-w/2+u*5;
    ecrit(nomMaj(TOUR.acc),x,-u*4.6,u*8,ENCRE,{f:TITRE,g:400,al:'left',max:w*.5});
    if(f==='passe'||f==='fuite'){ecrit(typo(nom(TOUR.acc)+' '+TOUR.phrase),x,u*3.2,u*4,ROUGE,{al:'left',max:li});return}
    ecrit(typo(pl(TOUR.tenu,'question')+' '+(TOUR.tenu>1?'tenues':'tenue')+' sur '+TOUR.nq),x,u*2.3,u*4.2,ENCRE,{al:'left',max:w*.5});
    ecrit(typo(f==='pris'&&TOUR.par?'Mot interdit entendu par '+nom(TOUR.par)+'.':f==='pris'?'Aveux spontanés.':TOUR.phrase),x,u*7.4,u*3.2,GRIS,{f:TXT,g:600,al:'left',max:w*.5});
    ecrit('+'+TOUR.pts,w*.2,u*1.2,u*13,f==='libre'?VERT:ENCRE,{f:TITRE,g:400});ecrit('POINTS',w*.2,u*9.2,u*3,GRIS,{f:MACH,g:400});
    if(f==='libre')tampon('LIBRE',w*.39,u*2,u*7,VERT,-10,e-.3);else tampon('COUPABLE',w*.39,u*8.5,u*4.2,ROUGE,-10,e-.3)}})}
function papierFin(T,w,h,li){entete('VERDICT FINAL',pl(classe.length,'invité')+' sur le gril',w,h);
  /* le bas de la feuille est gardé pour le bêtisier, quand il y a des aveux à réécouter */
  const bet=CLIPS.length>0,n=Math.min(classe.length,12),cols=n>8?3:n>4||(bet&&n>2)?2:1,par=Math.ceil(n/cols),haut=h-u*9.6-(bet?u*7.6:0),z=Math.min(u*5.4,haut/par/1.25),pas=(w-u*6)/cols,wc=cols>1?pas-u*3:w*.6;
  classe.slice(0,n).forEach((p,i)=>{const k=Math.floor(i/par),x=cols>1?-w/2+u*3.5+k*pas:-wc/2,y=-h/2+u*6.2+((i%par)+.5)*z*1.25,rang=1+classe.filter(q=>q.pts>p.pts).length;
    ecrit(rang+'.',x+z*.9,y,z,rang===1?ROUGE:GRIS,{f:TITRE,g:400,al:'right'});c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(x+z*1.6,y-z*.04,z*.3,0,TAU);c.fill();c.strokeStyle='rgba(29,23,18,.5)';c.lineWidth=1;c.stroke();
    ecrit(p.n,x+z*2.2,y,z,ENCRE,{al:'left',max:wc-z*4.6});ecrit(String(p.pts),x+wc,y,z,rang===1?ROUGE:ENCRE,{f:TITRE,g:400,al:'right'})});
  if(bet){const i=betisier?betisier.i:-1,k=CLIPS[i],joue=!!k&&T-betisier.tJoue<betisier.d+.6,y=h/2-u*4.4;c.strokeStyle='rgba(29,23,18,.3)';c.lineWidth=Math.max(1,u*.08);c.beginPath();c.moveTo(-li/2,h/2-u*8);c.lineTo(li/2,h/2-u*8);c.stroke();
    ecrit('LE BÊTISIER DES AVEUX',-li/2,y-u*1.5,u*2,GRIS,{f:MACH,g:400,al:'left'});
    if(joue){c.fillStyle=COULEURS[k.c][1];c.beginPath();c.arc(-li/2+u*1.1,y+u*1.55,u*.85,0,TAU);c.fill();ecrit(k.n.toUpperCase(),-li/2+u*2.8,y+u*1.7,u*3.6,ROUGE,{f:TITRE,g:400,al:'left',max:w*.3});onde(betisier.env,-u*4,y+u*.2,w/2-u*1,u*5,(T-betisier.tJoue)/betisier.d)}
    else ecrit(typo(i>=CLIPS.length?'Fin de la bande.':'On rembobine…'),-li/2,y+u*1.6,u*2.6,ENCRE,{f:MACH,g:400,al:'left'})}}
/* ----- la fiche (à gauche) et la planchette des mots interdits (à droite) ----- */
function batons(n,x,y,z,col){c.strokeStyle=col;c.lineWidth=z*.13;c.lineCap='round';for(let i=0;i<n;i++){const g=Math.floor(i/5),k=i%5,x0=x+g*z*2.9;if(k<4){c.beginPath();c.moveTo(x0+k*z*.5,y-z*.5);c.lineTo(x0+k*z*.5+z*.06,y+z*.5);c.stroke()}else{c.beginPath();c.moveTo(x0-z*.3,y+z*.3);c.lineTo(x0+z*1.85,y-z*.35);c.stroke()}}}
function fiche(T){if(ph==='attente')return;sur(B.fiche,(w,h)=>{const x=-w/2+u*1.8,li=w-u*3.6;
  if(ph==='fin'){ecrit('LA PEINE',x,-h/2+u*2.6,u*2.2,GRIS,{f:MACH,g:400,al:'left'});
    if(gage){ecrit(typo('pour '+gage[0]),x,-h/2+u*6.2,u*3.1,ENCRE,{al:'left',max:li});let y=-h/2+u*10.4;const z=ajuste(gage[1],u*4,u*2.4,li,2,COND,700);y+=bloc(gage[1],x,y,z,li,ROUGE,{f:COND,g:700,inter:1.05})+u*.8;
      bloc(gage[2],x,y,ajuste(gage[2],u*2.55,u*1.7,li,9,TXT,600,h/2-u*1.5-y,1.22),li,ENCRE)}
    else ecrit(typo('Pas de peine ce soir.'),x,-h/2+u*7,u*2.6,ENCRE,{f:TXT,g:600,al:'left',max:li});return}
  if(!TOUR){ecrit('LE JURY',x,-h/2+u*2.6,u*2.2,GRIS,{f:MACH,g:400,al:'left'});const Lp=presents().slice(0,12),pas=Math.min(u*3.6,(h-u*7.4)/Math.max(1,Lp.length)),zj=Math.min(u*3.1,pas*.92);Lp.forEach((p,i)=>{const y=-h/2+u*6+(i+.4)*pas;c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(x+zj*.4,y,zj*.32,0,TAU);c.fill();ecrit(p.n,x+zj*1.1,y+u*.1,zj,ENCRE,{al:'left',max:li-zj*1.2})});return}
  const p=J.get(TOUR.acc);ecrit('FICHE N° '+String(noTour).padStart(2,'0'),x,-h/2+u*2.6,u*2.2,GRIS,{f:MACH,g:400,al:'left'});
  /* la photo d'identité : une silhouette à sa couleur */
  const px=x,py=-h/2+u*4.4,pz=u*7.2;c.fillStyle='#d9cfb6';c.fillRect(px,py,pz,pz*1.15);c.save();c.beginPath();c.rect(px,py,pz,pz*1.15);c.clip();c.fillStyle=p?COULEURS[p.c][1]:'#888';c.beginPath();c.arc(px+pz/2,py+pz*.44,pz*.22,0,TAU);c.fill();c.beginPath();c.ellipse(px+pz/2,py+pz*1.2,pz*.4,pz*.46,0,0,TAU);c.fill();c.restore();c.strokeStyle='rgba(29,23,18,.55)';c.lineWidth=Math.max(1,u*.1);c.strokeRect(px,py,pz,pz*1.15);
  ecrit(p?p.n.toUpperCase():'?',px+pz+u*1.4,py+u*2.3,u*4.4,ENCRE,{f:TITRE,g:400,al:'left',max:li-pz-u*1.4});ecrit(typo('Niveau '+TOUR.niveau),px+pz+u*1.4,py+u*5.4,u*2.2,GRIS,{al:'left',max:li-pz-u*1.4});ecrit(typo(N.NIVEAUX[TOUR.niveau-1].nom),px+pz+u*1.4,py+u*7.6,u*2.2,GRIS,{al:'left',max:li-pz-u*1.4});
  let y=py+pz*1.15+u*2.5;ecrit('QUESTIONS TENUES',x,y,u*1.8,GRIS,{f:MACH,g:400,al:'left'});y+=u*2.7;batons(TOUR.tenu,x+u*.6,y,u*2,ENCRE);y+=u*3.1;
  ecrit('POINTS DE CE PASSAGE',x,y,u*1.8,GRIS,{f:MACH,g:400,al:'left'});ecrit('+'+TOUR.pts,x,y+u*3.5,u*5,TOUR.fin==='libre'?VERT:ROUGE,{f:TITRE,g:400,al:'left'});
  ecrit(typo(TOUR.mic?'Micro : sur écoute':'Micro : coupé'),x,h/2-u*1.9,u*1.7,GRIS,{f:MACH,g:400,al:'left'})})}
function planche(T){sur(B.planche,(w,h)=>{const li=w-u*3;
  if(ph==='fin'){ecrit('PALMARÈS',0,-h/2+u*2.6,u*2.3,GRIS,{f:MACH,g:400});let y=-h/2+u*6.2;
    const Lt=titres.slice(0,5),pt=Math.min(u*5.9,(h-u*6.4)/Math.max(1,Lt.length)),zt=pt*.46,zn=pt*.42;
    for(const[t,quoi,id,n,k]of Lt){ecrit(typo(t),0,y,zt,ROUGE,{max:li});c.fillStyle=COULEURS[k][1];c.font=`700 ${zn}px ${COND}`;const wn=Math.min(li-u*2,c.measureText(n).width);c.beginPath();c.arc(-wn/2-zn*.16,y+zt*1,zn*.26,0,TAU);c.fill();ecrit(n,zn*.28,y+zt*1.04,zn,ENCRE,{max:li-u*2});y+=pt}return}
  const mots=TOUR?TOUR.mots:N.NIVEAUX[(M?M.niveau:REG.niveau)-1].mots,maudits=TOUR?TOUR.maudits:[],nm=N.NIVEAUX[(M?M.niveau:REG.niveau)-1].maudits;
  ecrit('MOTS INTERDITS',0,-h/2+u*2.6,u*2.3,GRIS,{f:MACH,g:400});let y=-h/2+u*7.2;const par=mots.length>2?3:2,rangs=Math.ceil(mots.length/par),nM=maudits.length,
    eh=Math.min(u*3.9,(h-u*9.2)/(1.3*rangs+(nM?1.1+1.3*nM:0))),vu=ph==='manche'?Math.floor((T-t0-.5)/.28):99,le=li*(par>2?.31:.47);
  /* les mots de base, deux ou trois par ligne */
  for(let i=0;i<mots.length;i+=par){const L=mots.slice(i,i+par);L.forEach((m,k)=>{if(i+k<=vu)etiquette(m,(k-(L.length-1)/2)*le*1.08,y,le,eh,'#a61b17',((i+k)*37%5-2)*.7)});y+=eh*1.3}
  if(nM){y+=eh*.1;ecrit(typo(nM>1?'ET SES MOTS MAUDITS':'ET SON MOT MAUDIT'),0,y-eh*.1,u*1.75,GRIS,{f:MACH,g:400});y+=eh*1;maudits.forEach((m,i)=>{etiquette(m,0,y,li*.98,eh,'#15161a',i?1:-1.2);y+=eh*1.3})}
  else if(nm&&!TOUR){y+=u*.5;ecrit(typo('+ '+(nm>1?'deux mots maudits':'un mot maudit')+' chacun'),0,y+u*.6,u*1.9,ROUGE,{f:MACH,g:400,max:li});y+=u*3}
  /* le barème, s'il reste de la place sous les mots */
  const bar=[['Question tenue','+'+PTS_Q],['Sortir libre','+'+PTS_LIBRE],['Buzz confirmé','+'+PTS_BUZZ],['Fausse alerte','−'+PTS_FAUX]],pb=u*2.35,y0=h/2-u*1.6-bar.length*pb;
  if(y0-y>u*2.2){c.strokeStyle='rgba(29,23,18,.3)';c.lineWidth=Math.max(1,u*.08);c.beginPath();c.moveTo(-li/2,y0-u*.4);c.lineTo(li/2,y0-u*.4);c.stroke();
    bar.forEach(([t,v],i)=>{const yy=y0+(i+.6)*pb;ecrit(typo(t),-li/2,yy,u*1.75,GRIS,{f:MACH,g:400,al:'left'});ecrit(v,li/2,yy,u*2.2,v[0]==='+'?VERT:ROUGE,{al:'right'})})}})}

/* ----- l'image entière ----- */
let der=performance.now()/1000,lampe=0,alerte=0;
function image(){const t=performance.now()/1000,dt=clamp(t-der,.001,.05);der=t;const T=now(),e=T-t0;c.setTransform(dpr,0,0,dpr,0,0);
  /* la lampe : elle claque et tremble une seconde quand on appelle le suivant */
  let Lc=ph==='attente'?.94:1;if(ph==='appel'&&e<.5)Lc=e<.07?.05:e<.13?.8:e<.2?.2:.2+.8*(e-.2)/.3;if(ph==='manche'&&e<.35)Lc=e<.08?.1:e<.15?.85:.5;
  lampe=ph==='appel'&&e<.5||ph==='manche'&&e<.35?Lc:lampe+(Lc-lampe)*Math.min(1,dt*6);
  const Ac=ph==='buzz'?.3+.7*Math.abs(Math.sin(e*5.2)):ph==='preuve'?.16:ph==='vote'?.1:ph==='verdict'&&CAS&&CAS.verdict?.5*Math.max(0,1-e/1.6):0;alerte+=(Ac-alerte)*Math.min(1,dt*10);if(alerte<.004)alerte=0;
  fond(lampe,alerte);
  /* le magnétophone : il enregistre pendant le passage, rembobine au buzz, rejoue la preuve */
  const enr=!!TOUR&&TOUR.mic&&(ph==='serment'||ph==='question'),lit=ph==='preuve'||(ph==='vote'&&CAS&&CAS.re&&T-CAS.tJoue<CAS.duree)||(ph==='fin'&&betisier&&betisier.i>=0&&T-betisier.tJoue<betisier.d);
  const v=ph==='buzz'&&e>.6&&TOUR.dem?-16:enr||lit?1.5:0;ANG[0]+=v*dt;ANG[1]+=v*1.55*dt;bobines(lampe);
  const acc=TOUR&&J.get(TOUR.acc);let niv=0;
  if(lit){const E=ph==='fin'?betisier.env:CAS.env,f=(T-(ph==='fin'?betisier.tJoue:CAS.tJoue))/(ph==='fin'?betisier.d:CAS.duree);niv=E&&f>=0&&f<1?E[Math.floor(f*E.length)]*.9:0}
  else if(acc&&TOUR.mic&&T-acc.tNiv<1&&(ph==='serment'||ph==='question'))niv=acc.niv;
  vumetre(niv+(enr||lit?.02*Math.sin(T*31):0),dt);compteur(TOUR?TOUR.no:0);voyant(enr,T);
  /* le chronomètre */
  if(TOUR&&ph==='appel')chrono(e/T_APPEL,ROUGE);else if(TOUR&&ph==='serment')chrono(TOUR.jure?0:e/fin,ROUGE);
  else if(TOUR&&ph==='question'&&TOUR.sub==='sursis')chrono((T-TOUR.tSub)/T_SURSIS,ROUGE);
  else if(TOUR&&ph==='question'&&TOUR.sub!=='annonce'){const vivant=TOUR.mic&&acc&&T-acc.tNiv<1.5,total=TOUR.lect+(vivant?T_REP[TOUR.niveau-1]:T_SANS_MICRO),eq=(TOUR.sub==='attend'?T:TOUR.tSub)-TOUR.tQ,parle=vivant&&TOUR.voix>=VOIX_MIN;chrono(parle?Math.min(1,(TOUR.tSil-TOUR.tQ)/total):eq/total,parle||TOUR.sub==='ok'?VERT:ROUGE)}
  else if(ph==='vote')chrono(e/fin,ROUGE);else chrono(0,'#2a2017');
  papier(T);fiche(T);planche(T);
  if(ph==='attente')ecranAttente(T);
  bas(T)}
/* l'accueil : le QR code sur une carte blanche posée à gauche */
function ecranAttente(T){const q=u*30,x=X(-.535)-q/2-u*2,y=Y(-.165)-q/2-u*5.5;c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=u*2.5;c.shadowOffsetY=u*.8;c.fillStyle='#fbf8f0';rr(x,y,q+u*4,q+u*11.5,u*1);c.fill();c.restore();
  c.imageSmoothingEnabled=false;c.drawImage(qr(),x+u*2,y+u*2,q,q);c.imageSmoothingEnabled=true;ecrit('SCANNEZ POUR JOUER',x+q/2+u*2,y+q+u*4.6,u*4.2,ROUGE,{f:TITRE,g:400,max:q});ecrit(relaisOk<0?'connexion…':'code '+code,x+q/2+u*2,y+q+u*8.6,u*2.5,GRIS,{f:MACH,g:400,max:q})}
/* le bas de l'image : le jury et ses points, et une ligne qui dit quoi faire ; au sol, la question recopiée à l'envers pour ceux d'en face */
function bas(T){const L=presents(),y=Y(-.368),z=u*3.1,max=Math.min(W-u*6,1.4*ech);let t='',col='#f6efdd';
  if(ph==='question'&&!MUR&&TOUR.sub!=='annonce'&&TOUR.sub!=='sursis'){const q=TOUR.Q[TOUR.iq];if(q&&q.t){const w=Math.min(W-u*4,1.02*ech),h=u*10.5,yy=Y(-.392);c.save();c.translate(cx,yy);c.rotate(Math.PI);c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=u*2;c.fillStyle='#f1e8d2';rr(-w/2,-h/2,w,h,u*.6);c.fill();c.shadowColor='transparent';
      const zz=ajuste(q.t,u*5.6,u*2.6,w-u*5,2,COND,700,h-u*1.5),Li=lignes(q.t,zz,w-u*5,COND,700);Li.forEach((l,i)=>ecrit(l,0,(i-(Li.length-1)/2)*zz*1.06+zz*.06,zz,ENCRE));c.restore();return}}
  const P=L.map(p=>{const acc=TOUR&&p.id===TOUR.acc,gel=p.gel>T,o={n:p.n,col:COULEURS[p.c][1],sous:ph==='attente'?'':String(p.pts),al:gel?.45:1,cadre:acc&&ph!=='bilan'?'#ffd23a':''};
    if(ph==='vote'&&CAS&&CAS.votes.has(p.id))o.cadre=CAS.votes.get(p.id)?'#e8423a':'#3fbf5a';return o});
  const n=P.length?rangee(P,y-(P.length&&largeurTotale(P,z)>max?z*.9:0),z,max):0;
  if(ph==='attente')t=depart?'Début dans '+Math.max(1,Math.ceil(depart-T))+'…':L.length?(L.length<2?'On peut essayer seul, mais il faut un jury : à deux ou plus, c’est le vrai jeu.':'Tout le monde est là ? Touchez « Lancer la partie » sur un téléphone.'):'Scannez le code avec l’appareil photo de votre téléphone';
  else if(ph==='question')t=L.length>1?'Jury : buzzez au premier mot interdit !':'';
  else if(ph==='buzz')t=TOUR.dem?'On rembobine la bande…':'';
  else if(ph==='vote')t=jures().length>1?'Jury : coupable ou non coupable ? Votez sur vos téléphones.':'';
  else if(ph==='fin')t='Touchez « Rejouer » sur un téléphone pour une nouvelle partie';
  if(ph==='attente'&&depart)col='#ffd23a';
  if(t){const yy=Y(-.423);c.font=`700 ${u*2.8}px ${COND}`;const w=Math.min(max,c.measureText(typo(t)).width)+u*5;c.fillStyle='rgba(10,12,10,.72)';rr(cx-w/2,yy-u*2.1,w,u*4.2,u*2.1);c.fill();ecrit(typo(t),cx,yy+u*.15,u*2.8,col,{max:w-u*4})}}
function largeurTotale(P,z){return P.reduce((a,q)=>a+largeurPastille(z,q.n,q.sous)+z*.5,-z*.5)}
let manuel=false;function boucle(){if(!manuel)image();requestAnimationFrame(boucle)}
setInterval(tick,50);

/* ---------- page : boutons, réglages, commandes communes de Geogame ---------- */
let repos=0;const calme=()=>{document.body.classList.remove('calme');clearTimeout(repos);repos=setTimeout(()=>{if($('panneau').hidden)document.body.classList.add('calme')},3500)};for(const e of['mousemove','pointerdown','keydown'])addEventListener(e,calme);calme();
addEventListener('pointerdown',()=>{SONS.demarre();musique()});addEventListener('keydown',()=>{SONS.demarre();musique()});
$('plein').onclick=()=>{SONS.demarre();musique();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});calme()};
$('reglages').onclick=()=>{$('panneau').hidden=false;coche()};$('ferme').onclick=()=>{$('panneau').hidden=true;calme()};
function coche(){for(const d of document.querySelectorAll('.choix'))for(const b of d.children)b.setAttribute('aria-pressed',String(REG[d.dataset.k]===+b.dataset.v));const nv=N.NIVEAUX[REG.niveau-1];$('nivTexte').textContent=typo('« '+nv.nom+' » : '+nv.regle)}
for(const d of document.querySelectorAll('.choix'))d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;regle(d.dataset.k,+b.dataset.v);if(d.dataset.k==='musique')musique();diffuse(true)});
$('zero').onclick=()=>{code=gen();ls('on_code',code);for(const p of J.values())fermeDirect(p);J.clear();qrU='';accueil();relais();$('panneau').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panneau').hidden)$('ferme').click();if(!window.GEOGAME&&e.key==='ArrowRight'&&$('panneau').hidden&&!e.target.closest?.('input,button')){e.preventDefault();passe()}});
const geogame=()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>$('panneau').hidden&&(ph!=='attente'||presents().length>=1),suite:passe,nom:nomPasse})};geogame();addEventListener('load',geogame,{once:true});
window.__ecran={J,REG,N,passe,image,recoit,pour,lance,avanceHorloge:d=>{saut+=d},manuel:v=>{manuel=v},get ph(){return ph},get e(){return now()-t0},get TOUR(){return TOUR},get CAS(){return CAS},get M(){return M},get classe(){return classe},get gage(){return gage},get titres(){return titres},get code(){return code},get CLIPS(){return CLIPS},get fin(){return fin},get betisier(){return betisier},get noTour(){return noTour},get now(){return now()},get saut(){return saut}};
taille();relais();coche();boucle();Promise.all(['700 20px "Barlow Condensed"','600 20px "Barlow Semi"','400 20px "Bebas Neue"','400 20px "Special Elite"'].map(f=>document.fonts.load(f))).catch(()=>{});
}
