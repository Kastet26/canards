/* Le répondeur catastrophe : l'écran, pour le mur ou la télé (le sol convient aussi). Chaque manche, tout le monde appelle la même
   personne pour se faire pardonner la même bêtise ; chaque téléphone donne trois mots à glisser dans le message. Après le bip, les
   joueurs parlent dans leur téléphone, tous en même temps. Puis le répondeur repasse les messages un par un : ceux qui écoutent
   touchent sur leur téléphone les mots qu'ils entendent, et la salle vote pour l'excuse qu'elle accepte.
   Personne à l'ordinateur : tout se lance des téléphones. Pendant l'enregistrement, l'écran ne fait aucun bruit. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
/* ---------- réglages à retoucher après essai (secondes, points) ---------- */
const PREP=22,/* pour préparer son excuse */ENVOI=8,/* attente des messages après la fin de l'enregistrement */RAB=8,/* en plus, pour un message dont les morceaux sont en train d'arriver */CARTE=3.4,/* la fiche avant chaque message */
  APRES=4,/* après chaque message, pour toucher les derniers mots */VIDE=3,VOTE=22,RESULTAT=9,RAPPEL=3.4,FIN=80,AUTO=30,/* départ tout seul, après le deuxième micro */MAX=12,
  PART=.4,/* part des auditeurs qui doivent avoir entendu un mot pour qu'il compte */PTS_MOT=10,PTS_TROIS=20,PTS_VOIX=30;
const REG={duree:20,manches:3,appels:5,lecture:1,pannes:0};/* pannes : le répondeur déforme les voix aux niveaux 3 et 4 (Non par défaut : on doit d'abord comprendre les messages) */
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,now=()=>performance.now()/1000+saut,melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L},uid=()=>Math.random().toString(36).slice(2,8),
  S=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
let saut=0;/* avance de l'horloge, pour les essais */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('rp_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('rp_code',code)}
try{Object.assign(REG,JSON.parse(ls('rp_reg')||'{}'))}catch(e){}
/* les situations déjà jouées sur cet ordinateur : on ne les ressort qu'une fois la liste épuisée */
let VUS=[];try{VUS=(JSON.parse(ls('rp_vus')||'[]')||[]).filter(i=>i>=0&&i<SITUATIONS.length)}catch(e){}

/* ---------- joueurs et téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1,mesCles=null;
if(VOIE.sur)VOIE.cles().then(k=>mesCles=k).catch(()=>{});
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/a/+',SUJET+code+'/d/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
/* réponse à un seul téléphone : par sa liaison directe si elle est ouverte, sinon par le relais */
const repond=(p,m,direct)=>{if(direct&&p.dc&&p.dc.readyState==='open')try{p.dc.send(JSON.stringify(m));return}catch(e){}publie('/r/'+p.id,m)};
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
const la=id=>{const p=J.get(id);return!!p&&now()-p.vu<12},presents=()=>[...J.values()].filter(p=>la(p.id)),micros=()=>presents().filter(p=>p.mic),nom=id=>J.get(id)?.n||'?',coul=id=>COULEURS[J.get(id)?.c??0][1];
function nomLibre(n,id){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.n));if(!pris.has(n))return n;for(let i=2;;i++){const m=n.slice(0,10)+' '+i;if(!pris.has(m))return m}}
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(t.includes('/d/')){if(p){p.vu=now();if(m.sdp)signal(p,m);else vif(p,m,false)}return}
  if(!p){if(m.t==='quitte')return;if(J.size>=MAX){publie('/r/'+m.id,{plein:1});return}
    const pris=new Set([...J.values()].map(q=>q.c));let c=clamp(m.c|0,0,11);if(pris.has(c))c=hasard([...Array(12).keys()].filter(k=>!pris.has(k)));
    /* arrivé en cours de partie : il laissera autant de messages qu'il en reste aux moins servis */
    const autres=[...J.values()].filter(q=>q.mic);
    p={id:m.id,c,mic:false,niv:0,tNiv:-9,pret:false,fini:false,pts:0,voix:0,mots:0,faits:ph==='attente'||!autres.length?0:Math.min(...autres.map(q=>q.faits)),rang:Math.random(),fait:new Map(),pc:null,dc:null,direct:false,cle:null,pub:'',tCle:-9,morc:new Map(),arrive:now()};J.set(m.id,p);SON.UI.entree();if(micros().length<2)auto=0}
  p.vu=now();const n=nettoie(m.n);if(p.brut!==n){p.brut=n;p.n=nomLibre(n,p.id)}
  if(t.includes('/j/')){const mic=!!m.mi;if(mic!==p.mic){p.mic=mic;diffuse(true)}
    if(typeof m.pub==='string'&&m.pub.length>40&&m.pub.length<200&&m.pub!==p.pub&&mesCles){p.pub=m.pub;p.cle=null;p.morc.clear();/* nouvelle clé : les morceaux déjà reçus ne se recolleront plus */VOIE.secret(mesCles.prive,m.pub).then(k=>{if(p.pub===m.pub)p.cle=k}).catch(()=>{})}
    if(!m.ck&&mesCles&&now()-p.tCle>1.5){p.tCle=now();publie('/r/'+p.id,{cle:mesCles.pub})}}
  if(t.includes('/a/')&&typeof m.k==='string'&&m.k.length<20){if(!p.fait.has(m.k)){p.fait.set(m.k,1);if(p.fait.size>60)p.fait.delete(p.fait.keys().next().value);ACTIONS[m.t]?.(p,m);diffuse(true)}publie('/r/'+p.id,{k:m.k})}}
const appelDe=id=>M&&M.ap.find(a=>a.id===id);
const ACTIONS={
  go(){if(ph==='attente'&&!depart&&micros().length>=1){depart=now()+2.5;SON.UI.touche()}},
  pret(p){if(ph==='situation'&&appelDe(p.id)&&!p.pret){p.pret=true;SON.UI.pret()}},
  fini(p){const a=ph==='prise'&&appelDe(p.id);if(a)a.fini=true},
  mot(p,m){if(ph!=='ecoute'||!ec||ec.a.u!==m.u||!['joue','apres'].includes(ec.etat))return;const i=m.i|0,a=ec.a;if(!(i>=0&&i<3)||!auditeurs(a).some(q=>q.id===p.id))return;a.taps[i].add(p.id);valide(a)},
  vote(p,m){if(ph!=='vote'||m.q===p.id||!votables().some(a=>a.id===m.q))return;if(!M.votes.has(p.id))SON.UI.vote();M.votes.set(p.id,m.q)},
  suite(p){if(ph==='resultat')p.fini=true},
  rejoue(){if(ph==='fin'&&now()-t0>2)lance()},
  quitte(p){fermeDirect(p);J.delete(p.id)}};

/* ---------- messages vifs : heure, niveau du micro, morceaux de message chiffrés ---------- */
function vif(p,m,direct){
  if(typeof m.y==='number')return repond(p,{z:m.y,s:now()},direct);
  if(typeof m.nv==='number'){p.niv=clamp(m.nv,0,9)/9;p.tNiv=now();return}
  if(Array.isArray(m.v)&&m.v.length===5){const[u,i,j,nm,d]=m.v;if(typeof u!=='string'||u.length>12||!(nm>0&&nm<=90)||!(j>=0&&j<nm)||typeof d!=='string'||d.length>9200||!p.cle)return;p.tMorc=now();
    const k=u+'|'+(i|0);
    /* déjà reçu en entier : l'accusé de réception s'est perdu, on le redit (une fois par seconde au plus) */
    if(p.recus&&p.recus.has(k)){if(now()-(p.tVu||0)>.8){p.tVu=now();repond(p,{vu:[u,i|0]},false)}return}
    let q=p.morc.get(k);if(!q||q.nm!==nm){if(p.morc.size>60)p.morc.clear();q={nm,L:[],n:0};p.morc.set(k,q)}
    if(q.L[j]===undefined){q.L[j]=d;q.n++}
    if(q.n===nm){p.morc.delete(k);let o;try{const B=q.L.map(VOIE.deb64),t=B.reduce((a,b)=>a+b.length,0);o=new Uint8Array(t);let x=0;for(const b of B){o.set(b,x);x+=b.length}}catch(e){return}
      VOIE.dechiffre(p.cle,o).then(c=>extrait(p,VOIE.ouvre(c),false)).catch(()=>{})}}}
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(p,m){if(!VOIE.directOk||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;dc.binaryType='arraybuffer';const colle=VOIE.recolle(),ouvert=()=>{if(p.dc===dc){p.direct=true;diffuse(true)}};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc){p.direct=false;diffuse(true)}};
      dc.onmessage=e=>{if(J.get(p.id)!==p)return;p.vu=now();if(typeof e.data==='string'){let q;try{q=JSON.parse(e.data)}catch(_){return}if(q)vif(p,q,true)}else{p.tMorc=now();const o=colle(e.data);if(o)extrait(p,VOIE.ouvre(o),true)}}});
    if(p.sigK!==m.k){o.pc.close();return}p.pc=o.pc;publie('/r/'+p.id,{sdp:o.sdp,kd:m.k})}catch(e){}}
/* un message arrive d'un téléphone : on accuse réception, puis on le nettoie hors de l'image en cours */
function extrait(p,r,direct){if(!r)return;const e=r.e;(p.recus||(p.recus=new Set())).add(e.u+'|'+(e.i|0));if(p.recus.size>40)p.recus=new Set([e.u+'|'+(e.i|0)]);repond(p,{vu:[e.u,e.i]},direct);const a=M&&M.ap.find(a=>a.u===e.u&&a.id===p.id);if(!a||a.recu)return;a.recu=true;
  enTraitement++;setTimeout(()=>{try{a.clip=SON.traite(r.x,e.fe)}catch(_){a.clip=null}enTraitement--;diffuse(true)},0);diffuse(true)}

/* ---------- la partie ---------- */
/* M, la manche en cours : {no, tot, niv, si, S (la situation), ap (les appels), ordre (d'écoute), votes}
   un appel : {id, u, mots, ton, panne, clip, recu, fini, taps (qui a entendu chaque mot), ok, tOk, voix, pts, tampon, gagne} */
let ph='attente',t0=now(),fin=0,depart=0,auto=0,partie=0,enTraitement=0,M=null,ec=null,rp=null,palmares=[],gage=null,top=null,faites=0,quota=1,nivDep=1,dejaMots=new Set();
function phase(n,d=0){ph=n;t0=now();fin=d;for(const p of J.values()){p.pret=false;p.fini=false}$('suite').hidden=n==='attente'||!!window.GEOGAME;diffuse(true)}
function arrete(){if(ec&&ec.j){ec.j.fin();ec.j=null}if(rp&&rp.j){rp.j.fin();rp.j=null}}
function accueil(){arrete();M=null;ec=null;rp=null;depart=0;auto=0;phase('attente')}
/* chacun laisse autant de messages que les autres : « quota » chacun, « appels » au plus par manche */
function lance(){const L=micros();if(!L.length)return accueil();arrete();partie++;faites=0;top=null;rp=null;dejaMots=new Set();for(const p of J.values()){p.pts=0;p.faits=0;p.voix=0;p.mots=0;p.rang=Math.random()}
  const n=L.length;quota=Math.max(1,Math.round(REG.manches*Math.min(n,REG.appels)/n));nivDep=window.GEOGAME&&GEOGAME.dep?GEOGAME.dep.n:1;manche()}
function tireSituation(){let C=SITUATIONS.map((_,i)=>i).filter(i=>!VUS.includes(i));if(!C.length){VUS=VUS.slice(-6);C=SITUATIONS.map((_,i)=>i).filter(i=>!VUS.includes(i))}const i=hasard(C);VUS.push(i);ls('rp_vus',JSON.stringify(VUS));return i}
/* trois mots de trois familles ; à partir du troisième niveau, l'un des trois est un mot tordu */
function tireMots(niv){const F=melange(Object.keys(MOTS)).slice(0,3),neuf=L=>{const C=L.filter(m=>!dejaMots.has(m)),m=hasard(C.length?C:L);dejaMots.add(m);return m},L=F.map(f=>neuf(MOTS[f]));
  if(niv>=3){const i=Math.random()*3|0;L[i]=neuf(TORDUS[F[i]])}return L}
function manche(){arrete();ec=null;if(!micros().length)return finale();
  const reste=micros().filter(p=>p.faits<quota).sort((a,b)=>a.faits-b.faits||a.rang-b.rang),besoin=reste.reduce((s,p)=>s+quota-p.faits,0);if(!besoin)return finale();
  const nm=Math.max(Math.ceil(besoin/REG.appels),...reste.map(p=>quota-p.faits)),A=reste.slice(0,Math.min(reste.length,Math.ceil(besoin/nm))),niv=clamp(nivDep+faites,1,NIVEAUX.length),si=tireSituation(),tons=melange(TONS.map((_,i)=>i)),pannes=melange(PANNES.map(p=>p.k));
  M={no:faites+1,tot:faites+nm,niv,si,S:SITUATIONS[si],votes:new Map(),tamp:0,
    ap:A.map((p,i)=>{p.faits++;return{id:p.id,u:uid(),mots:tireMots(niv),ton:niv===2||niv===4?tons[i%tons.length]:-1,panne:niv>=3&&REG.pannes?pannes[i%pannes.length]:'',clip:null,recu:false,fini:false,taps:[new Set(),new Set(),new Set()],ok:[false,false,false],tOk:[0,0,0],voix:0,pts:0,tampon:'',gagne:false}})};
  M.ordre=melange(M.ap.map((_,i)=>i));faites++;SON.UI.manche();phase('manche',GEOGAME.annonce(NIVEAUX[niv-1].n+' '+regle(niv),REG.lecture))}
const regle=niv=>NIVEAUX[niv-1].r+(niv>=3&&REG.pannes?' '+NIVEAU_PANNE:'');
function situation(){phase('situation',PREP*REG.lecture)}
/* ça sonne deux fois, le répondeur décroche, son annonce s'affiche, puis le bip */
function sonne(){M.tDec=3.1;M.tBip=M.tDec+.2+GEOGAME.annonce(M.S.a,REG.lecture);M.sons=0;phase('sonne',M.tBip+.95)}
function prise(){phase('prise',REG.duree)}
function envoi(){M.sons=0;phase('envoi',ENVOI)}
function ecoute(k){arrete();if(!M||k>=M.ordre.length)return apresEcoute();
  /* un message pas encore arrivé passe son tour : on écoute d'abord ceux qui sont là, il a ainsi jusqu'à la fin de l'écoute pour arriver */
  const R=M.ordre.slice(k);M.ordre.splice(k,R.length,...R.filter(i=>dit(M.ap[i])),...R.filter(i=>!dit(M.ap[i])));
  const a=M.ap[M.ordre[k]];ec={a,k,etat:'carte',j:null,tj:0,ta:0,clac:false};phase('ecoute',0)}
const dit=a=>!!(a.clip&&a.clip.x);
/* des morceaux de ce message sont arrivés il y a moins de trois secondes : il est en route */
const enRoute=a=>{const p=J.get(a.id);return!!p&&!a.recu&&now()-(p.tMorc??-9)<3};
/* ceux qui écoutent un message : tout le monde sauf son auteur (seul, l'auteur juge lui-même : c'est un essai) */
const auditeurs=a=>{const L=presents().filter(p=>p.id!==a.id);return L.length?L:presents().filter(p=>p.id===a.id)};
function valide(a){const E=auditeurs(a),seuil=Math.max(1,Math.ceil(E.length*PART));a.ok.forEach((o,i)=>{if(o)return;let n=0;for(const id of a.taps[i])if(E.some(q=>q.id===id))n++;if(n>=seuil){a.ok[i]=true;a.tOk[i]=now();SON.UI.mot()}})}
const votables=()=>M?M.ap.filter(dit):[],votants=()=>presents().filter(p=>votables().some(a=>a.id!==p.id));
function apresEcoute(){arrete();ec=null;if(votables().length>=2&&presents().length>=3)phase('vote',VOTE);else resultat()}
function resultat(){for(const a of M.ap)a.voix=0;for(const[de,q]of M.votes){const a=M.ap.find(a=>a.id===q);if(a&&J.has(de))a.voix++}
  const vote=M.votes.size>0,max=Math.max(0,...M.ap.map(a=>a.voix)),R=melange(REFUS);
  M.ap.forEach((a,i)=>{const n=a.ok.filter(Boolean).length,d=dit(a);a.gagne=d&&(vote?max>0&&a.voix===max:n===3);a.tampon=!d?'MESSAGE VIDE':a.gagne?ACCEPTE:R[i%R.length];a.pts=d?n*PTS_MOT+(n===3?PTS_TROIS:0)+a.voix*PTS_VOIX:0;
    const p=J.get(a.id);if(p){p.pts+=a.pts;p.voix+=a.voix;p.mots+=n}
    if(d&&(!top||a.voix>top.a.voix||(a.voix===top.a.voix&&n>top.n)))top={a,n,S:M.S}});
  M.tamp=0;phase('resultat',RESULTAT+M.ap.length*.8)}
function finale(){arrete();ec=null;palmares=[...J.values()].filter(p=>p.faits>0).sort((a,b)=>b.pts-a.pts||b.voix-a.voix).map(p=>[p.id,p.pts]);if(!palmares.length)return accueil();
  gage=null;if(palmares.length>=3){const bas=palmares[palmares.length-1][1],ids=palmares.filter(q=>q[1]===bas).map(q=>q[0]);if(ids.length<palmares.length&&ids.length<=2)gage={ids,t:hasard(GAGES)}}
  if(top&&top.a.voix>0&&dit(top.a)&&J.has(top.a.id)){rp={etat:'carte',j:null,tj:0,clac:false};phase('rappel',0)}else fini()}
function fini(){arrete();rp=null;SON.UI.palmares();phase('fin',FIN)}
/* touche « la suite » : avance d'une étape */
function passe(){({attente(){if(micros().length>=1)depart=now()},manche:situation,situation:sonne,sonne:prise,prise:envoi,envoi(){ecoute(0)},ecoute(){ecoute(ec.k+1)},vote:resultat,resultat:manche,rappel:fini,fin:accueil})[ph]?.()}
const nomPasse=()=>ph==='attente'?'Lancer la partie':ph==='fin'?'Rejouer':'Passer';
const tous=(L,f)=>L.length>0&&L.every(f);
/* un son au bon moment d'une phase : M.sons compte ceux déjà partis */
const auTemps=(e,L)=>{while(M.sons<L.length&&e>=L[M.sons][0])L[M.sons++][1]()};
function tick(){const T=now(),e=T-t0,r=fin-e;
  for(const p of J.values())if(T-p.vu>(ph==='attente'||ph==='fin'?25:150)){fermeDirect(p);J.delete(p.id)}
  if(ph==='attente'){const n=micros().length;if(n>=2){if(!auto)auto=T+AUTO}else auto=0;if(depart&&T>=depart)lance();else if(!depart&&auto&&T>=auto)lance()}
  else if(ph==='manche'){if(r<=0)situation()}
  else if(ph==='situation'){const L=M.ap.filter(a=>la(a.id));if(!micros().length)return accueil();if(!L.length)return manche();if(!M.num&&e>.5){M.num=1;SON.UI.numero()}if(r<=0||(e>3&&L.every(a=>J.get(a.id).pret)))sonne()}
  else if(ph==='sonne'){auTemps(e,[[.15,()=>SON.UI.sonnerie()],[M.tDec,()=>SON.UI.decroche()],[M.tBip,()=>SON.UI.bip(0,.7)]]);if(r<=0)prise()}
  else if(ph==='prise'){const L=M.ap.filter(a=>la(a.id));if(r<=0||(e>3&&L.length&&L.every(a=>a.fini||a.recu))||(!L.length&&e>2))envoi()}
  else if(ph==='envoi'){auTemps(e,[[.7,()=>SON.UI.rembobine(1.7)]]);const L=M.ap.filter(a=>la(a.id)&&J.get(a.id).mic);if(e>2.7&&!enTraitement&&(L.every(a=>a.recu)||(r<=0&&(e>ENVOI+RAB||!L.some(enRoute)))))ecoute(0)}
  else if(ph==='ecoute'){const a=ec.a;
    if(ec.etat==='carte'){/* son message est en train d'arriver : on l'attend quelques secondes de plus */
      const patience=!dit(a)&&e<CARTE+RAB&&(enRoute(a)||enTraitement>0);
      if(!patience&&!ec.clac&&e>=CARTE-.85){ec.clac=true;ec.tc=T;if(dit(a)){SON.UI.clac();SON.UI.bip(.2,.4)}else SON.UI.vide()}
      if(!patience&&ec.clac&&e>=CARTE&&T-ec.tc>=.85){if(dit(a)){ec.j=SON.joue(a.clip,{panne:a.panne});ec.tj=T;ec.etat='joue'}else{ec.etat='vide';ec.ta=T}diffuse(true)}}
    else if(ec.etat==='joue'){if(T-ec.tj>=ec.j.dur+.25){ec.etat='apres';ec.ta=T;SON.UI.clac();diffuse(true)}}
    else if(ec.etat==='apres'){const d=T-ec.ta;if(d>=APRES||(d>1.4&&a.ok.every(Boolean)&&T-Math.max(...a.tOk)>2.2))ecoute(ec.k+1)}
    else if(T-ec.ta>=VIDE-.85)ecoute(ec.k+1)}
  else if(ph==='vote'){const V=votants();if(r<=0||!V.length||(e>4&&V.every(p=>M.votes.has(p.id))))resultat()}
  else if(ph==='resultat'){while(M.tamp<M.ap.length&&e>=1+M.tamp*.8){const a=M.ap[M.tamp++];SON.UI.tampon();if(a.gagne)SON.UI.accepte()}if(r<=0||(e>1.5+M.ap.length*.8+3&&tous(presents(),p=>p.fini)))manche()}
  else if(ph==='rappel'){const a=top.a;
    if(rp.etat==='carte'){if(!rp.clac&&e>=RAPPEL-.85){rp.clac=true;SON.UI.clac();SON.UI.bip(.2,.4)}if(e>=RAPPEL){rp.j=SON.joue(a.clip,{panne:a.panne});rp.tj=T;rp.etat='joue'}}
    else if(T-rp.tj>=rp.j.dur+1.6)fini()}
  else if(ph==='fin'){if(r<=0)accueil()}
  diffuse()}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<1)return;derDiff=T;const r=ph==='attente'?(depart?depart-T:auto?auto-T:0):fin?Math.max(0,fin-(T-t0)):0;
  const m={ph,k:partie,t:+r.toFixed(2),h:+T.toFixed(3),dep:depart?1:0,jo:presents().map(p=>[p.id,p.n,p.c,p.mic?1:0,p.pret||p.fini?1:0,p.direct?1:0,p.pts])};
  if(M&&!['attente','rappel','fin'].includes(ph)){m.r={no:M.no,tot:M.tot,nv:M.niv,s:M.si,d:REG.duree,ap:M.ap.map(a=>({i:a.id,u:a.u,m:a.mots,t:a.ton,p:a.panne,f:a.fini||a.recu?1:0,c:a.clip?(a.clip.x?1:0):a.recu?1:-1,o:a.ok.map(Number),v:a.voix,x:a.pts,g:a.gagne?1:0,b:ph==='resultat'?a.tampon:''}))};
    if(ph==='ecoute'&&ec)m.r.e={k:ec.k,n:M.ordre.length,i:ec.a.id,u:ec.a.u,st:ec.etat};
    if(ph==='vote')m.r.vo=[...M.votes.keys()];if(ph==='prise')m.r.T0=+t0.toFixed(3)}/* T0 : l'instant du bip, à l'heure de l'écran */
  if(ph==='rappel'&&top)m.top=top.a.id;
  if(ph==='fin'){m.pal=palmares;if(gage)m.gage=gage}
  publie('/e',m)}

/* ---------- l'image ---------- */
/* Tout se dessine dans un repère de 1920 × 1080, celui des deux vues calculées. Sur un écran plus carré (4:3), les bords gauche et
   droit sortent de l'image : rien d'important n'est placé hors de la bande centrale de 1440. */
const cv=$('gl'),c=cv.getContext('2d');let W=0,H=0,k=1;
function taille(){const d=Math.min(devicePixelRatio||1,1.5);W=cv.width=Math.round(innerWidth*d);H=cv.height=Math.round(innerHeight*d);k=Math.min(H/1080,W/1440)}
addEventListener('resize',taille);taille();
const FICHE='"Special Elite","Courier New",monospace',MAIN='"Kalam","Comic Sans MS",cursive',TAMPON='"Saira Stencil One","Barlow Condensed",sans-serif',TXT='"Barlow Semi",system-ui,sans-serif',ETQ='"Barlow Condensed","Barlow Semi",system-ui,sans-serif';
const ENCRE='#1f1a15',ROUGE='#b3261c',BLEU='#1d3f8f',VERT='#1f7a3d';
const police=(z,f=TXT,g=600)=>{c.font=g+' '+z+'px '+f};
function ecrit(t,x,y,z,col,{f=TXT,g=600,al='center',max=0,ombre=0,base='middle'}={}){police(z,f,g);c.textAlign=al;c.textBaseline=base;c.fillStyle=col;const w=c.measureText(t).width,q=max&&w>max?max/w:1;
  c.save();c.translate(x,y);if(q<1)c.scale(q,1);if(ombre){c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=ombre*k;c.shadowOffsetY=ombre*.2*k}c.fillText(t,0,0);c.restore();return w*q}
function lignes(t,z,max,f=TXT,g=600){police(z,f,g);const L=[];let l='';for(const m of t.split(' ')){const e=l?l+' '+m:m;if(c.measureText(e).width>max&&l){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
/* un texte sur plusieurs lignes, centré en hauteur autour de y ; la taille baisse s'il ne tient pas en n lignes */
function bloc(t,x,y,z,max,n,col,o={}){let L=lignes(t,z,max,o.f,o.g);while(L.length>n&&z>18){z*=.93;L=lignes(t,z,max,o.f,o.g)}const h=o.pas||z*(o.inter||1.28);L.forEach((l,i)=>ecrit(l,x,y+(o.haut?i:i-(L.length-1)/2)*h,z,col,o));return L.length*h}
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2))}
const clair=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)>150};
const om=(b,dx,dy,col='rgba(24,10,0,.55)')=>{c.shadowColor=col;c.shadowBlur=b*k;c.shadowOffsetX=dx*k;c.shadowOffsetY=dy*k};
function coche(x,y,z,col=VERT){c.save();c.strokeStyle=col;c.lineWidth=z*.2;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(x-z*.42,y+z*.02);c.lineTo(x-z*.1,y+z*.34);c.lineTo(x+z*.46,y-z*.36);c.stroke();c.restore()}
function coeur(x,y,z,col='#d8324a'){c.save();c.translate(x,y);c.scale(z/20,z/20);c.beginPath();c.moveTo(0,7);c.bezierCurveTo(-13,-3,-7,-12,0,-5);c.bezierCurveTo(7,-12,13,-3,0,7);c.fillStyle=col;c.fill();c.restore()}
function punaise(x,y,col='#c8322a'){c.save();om(6,-3,5,'rgba(0,0,0,.5)');c.beginPath();c.arc(x,y,11,0,TAU);c.fillStyle=col;c.fill();c.restore();const g=c.createRadialGradient(x+3,y-4,1,x,y,11);g.addColorStop(0,'rgba(255,255,255,.8)');g.addColorStop(.4,'rgba(255,255,255,.08)');g.addColorStop(1,'rgba(0,0,0,.3)');c.fillStyle=g;c.beginPath();c.arc(x,y,11,0,TAU);c.fill()}
/* une feuille épinglée : f dessine dessus, dans un repère centré sur la feuille. La lampe est à droite : l'ombre tombe à gauche. */
function feuille(x,y,w,h,rot,o,f){c.save();c.translate(x,y);c.rotate(rot||0);c.save();om(o.ombre??16,-7,10);c.fillStyle=o.col||'#f2ead6';c.fillRect(-w/2,-h/2,w,h);c.restore();
  const g=c.createLinearGradient(-w/2,-h/2,w/2,h/2);g.addColorStop(0,'rgba(60,40,10,.11)');g.addColorStop(.55,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(255,214,150,.18)');c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);
  if(o.lignes){c.strokeStyle='rgba(70,110,170,.3)';c.lineWidth=1.6;c.beginPath();for(let v=-h/2+o.lignes[0];v<h/2-12;v+=o.lignes[1]){c.moveTo(-w/2,v);c.lineTo(w/2,v)}c.stroke()}
  if(o.filet){c.strokeStyle='rgba(190,50,40,.55)';c.lineWidth=2.4;c.beginPath();c.moveTo(-w/2,-h/2+o.filet);c.lineTo(w/2,-h/2+o.filet);c.stroke()}
  if(f)f();if(o.pin!==null)punaise(o.px??0,-h/2+19,o.pin);c.restore()}
function postit(x,y,w,h,rot,col,f){c.save();c.translate(x,y);c.rotate(rot);c.save();om(14,-6,9);c.fillStyle=col;c.fillRect(-w/2,-h/2,w,h);c.restore();const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'rgba(0,0,0,.09)');g.addColorStop(.13,'rgba(0,0,0,0)');g.addColorStop(.78,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.13)');c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);if(f)f();c.restore()}
/* un coup de tampon : il s'écrase sur le papier à l'instant « age » = 0 */
function tampon(t,x,y,z,rot,col,age,max,deux){if(age<0)return;const a=clamp(age/.13,0,1),s=1+(1-a)*.9;c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);c.globalAlpha=.88*a;police(z,TAMPON,400);
  /* sur deux lignes : coupé à l'espace le plus proche du milieu */
  let L=[t];if(deux&&t.includes(' ')){let m=-1;for(let i=0;i<t.length;i++)if(t[i]===' '&&(m<0||Math.abs(i-t.length/2)<Math.abs(m-t.length/2)))m=i;L=[t.slice(0,m),t.slice(m+1)]}
  let w=Math.max(...L.map(l=>c.measureText(l).width))+z*.8;if(max&&w>max){z*=max/w;w=max}const h=z*(L.length>1?2.42:1.5);
  c.strokeStyle=col;c.lineWidth=z*.1;rr(-w/2,-h/2,w,h,z*.2);c.stroke();c.lineWidth=z*.035;rr(-w/2+z*.13,-h/2+z*.13,w-z*.26,h-z*.26,z*.12);c.stroke();L.forEach((l,i)=>ecrit(l,0,z*.05+(i-(L.length-1)/2)*z*.98,z,col,{f:TAMPON,g:400}));c.restore()}
/* un ruban d'étiqueteuse : les consignes courtes. rest (de 0 à 1) dessine en plus le temps qui reste. */
function ruban(t,x,y,z=42,rest=-1,col='#1c1c20',max=1280){police(z,ETQ,700);const tw=Math.min(max,c.measureText(t).width),w=tw+z*1.5,h=z*1.5;c.save();om(9,-4,6);c.fillStyle=col;rr(x-w/2,y-h/2,w,h,6);c.fill();c.restore();
  const g=c.createLinearGradient(0,y-h/2,0,y+h/2);g.addColorStop(0,'rgba(255,255,255,.17)');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.22)');c.fillStyle=g;rr(x-w/2,y-h/2,w,h,6);c.fill();ecrit(t,x,y+z*.05,z,'#f4f1ea',{f:ETQ,g:700,max});
  if(rest>=0){c.fillStyle='rgba(255,255,255,.2)';c.fillRect(x-w/2+10,y+h/2-9,w-20,4);c.fillStyle='#ffb43a';c.fillRect(x-w/2+10,y+h/2-9,(w-20)*clamp(rest,0,1),4)}}
/* la pastille d'un joueur sur le mur : sa couleur, son prénom, un halo qui suit son micro */
function pastille(p,x,y,r,niv,ok,lmax){if(niv>0){c.beginPath();c.arc(x,y,r*(1.2+.55*niv),0,TAU);c.fillStyle='rgba(255,214,130,'+(.16+.45*niv)+')';c.fill()}
  c.save();om(8,-3,5,'rgba(0,0,0,.5)');c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=COULEURS[p.c][1];c.fill();c.restore();c.lineWidth=r*.1;c.strokeStyle='#fff';c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
  ecrit(p.n,x,y+r*1.68,r*.74,'#f6f0de',{max:lmax||r*3.5,ombre:7});if(!p.mic)ecrit('sans micro',x,y,r*.36,clair(COULEURS[p.c][1])?'#1c140c':'#fff',{f:ETQ,g:700});
  if(ok){c.beginPath();c.arc(x+r*.8,y-r*.75,r*.4,0,TAU);c.fillStyle='#2f9a54';c.fill();coche(x+r*.8,y-r*.75,r*.42,'#fff')}}
function rangee(L,y,r,niv,ok,x0=960,large=1300){const n=L.length,pas=Math.min(r*4.2,large/Math.max(1,n));r=Math.min(r,pas*.36);L.forEach((p,i)=>pastille(p,x0+(i-(n-1)/2)*pas,y,r,niv?niv(p):0,ok&&ok(p),pas*.94))}

/* ---------- les deux vues et ce qui vit sur le répondeur ---------- */
const charge=s=>{const i=new Image();i.src=s;return i},VUE={large:charge('img/large.webp'),pres:charge('img/pres.webp')},BOB=[0,1,2,3,4,5].map(i=>charge('img/bobine'+i+'.webp'));
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g',' ':''};
let bob=0,derImage=now();
function lueur(p,r,col,a=1){const g=c.createRadialGradient(p[0],p[1],0,p[0],p[1],r);g.addColorStop(0,col);g.addColorStop(.22,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a;c.fillStyle=g;c.beginPath();c.arc(p[0],p[1],r,0,TAU);c.fill();c.restore()}
/* la machine : {txt: deux signes de l'afficheur, rouge, vert : voyants de 0 à 1, niv : rampe de 0 à 1, tourne : vitesse des bobines} */
function machine(n,m){const R=REPERES[n],N=R.niveau,e=Math.hypot(N[9][0]-N[0][0],N[9][1]-N[0][1])/9;/* e : l'écart entre deux voyants de la rampe, à l'écran */
  if(n==='pres'){const i=((Math.floor(bob)%6)+6)%6,im=BOB[i],[x,y,w,h]=R.cassette;if(im.naturalWidth)c.drawImage(im,x,y,w,h)}
  const t=String(m.txt??'  ').padStart(2,' ').slice(-2);c.save();c.globalCompositeOperation='lighter';c.fillStyle='#ff3b22';c.shadowColor='#ff2a10';c.shadowBlur=e*.5*k;
  for(let d=0;d<2;d++)for(const s of SEG[t[d]]||''){const P=R.chiffres[d]['abcdefg'.indexOf(s)];c.beginPath();P.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.fill()}c.restore();
  if(m.rouge>0){lueur(R.voyant,e*.75,'rgba(255,70,40,1)',m.rouge);lueur(R.voyant,e*2.6,'rgba(255,40,20,.5)',m.rouge)}
  if(m.vert>0){lueur(R.marche,e*.5,'rgba(90,255,120,1)',m.vert);lueur(R.marche,e*1.6,'rgba(40,255,90,.4)',m.vert)}
  const q=clamp(m.niv||0,0,1)*10;for(let i=0;i<10;i++){const a=clamp(q-i,0,1);if(a>0){lueur(N[i],e*.42,i<7?'rgba(110,255,120,1)':'rgba(255,80,50,1)',a);lueur(N[i],e*1.1,i<7?'rgba(60,255,90,.35)':'rgba(255,50,30,.35)',a)}}}
let vueA='large',vueB=null,tVue=-9;
function fond(n,m){const T=now();if(n!==vueA){vueB=vueA;vueA=n;tVue=T}const a=clamp((T-tVue)/.55,0,1);
  const une=(v,al)=>{c.globalAlpha=al;const im=VUE[v];if(im.naturalWidth)c.drawImage(im,0,0,1920,1080);else{c.fillStyle='#17292d';c.fillRect(0,0,1920,1080)}if(al>=1)machine(v,m);c.globalAlpha=1};
  if(a<1&&vueB){une(vueB,1);une(vueA,a)}else une(vueA,1)}

let qrC=null,qrU='';
function qr(){const r=new URLSearchParams(location.search).get('relais'),lien=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(lien===qrU)return qrC;qrU=lien;const q=qrcode(0,'M');q.addData(lien);q.make();const n=q.getModuleCount(),z=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*z;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#0f0c08';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*z,(j+m)*z,z,z);return qrC}

/* ---------- les éléments qui reviennent ---------- */
const Y_RUBAN=618,/* le ruban des consignes, en bas du tableau de liège */POSTITS=['#ffe36a','#ff9fc4','#8fd2ff','#b7ea8c'];
/* les trois mots d'un appel, sur trois papillons ; ceux que la salle a entendus reçoivent un coup de tampon */
function papillons(a,x,y,w,h,pas,T,o={}){a.mots.forEach((m,i)=>{const px=x+(i-1)*pas,rot=[-.035,.02,-.015][i];postit(px,y+[4,-6,5][i],w,h,rot,POSTITS[(a.mots.length+i+a.u.charCodeAt(0))%4],()=>{const t=MAJ(m),L=t.includes(' ')&&t.length>9?t.split(' '):[t];
      if(L.length>2){L.splice(1,L.length-1,L.slice(1).join(' '))}const z=L.length>1?h*.26:h*.34;L.forEach((l,j)=>ecrit(l,0,(j-(L.length-1)/2)*z*1.1-h*.12,z,ENCRE,{f:MAIN,g:700,max:w*.88}));
      if(o.tampons!==false&&a.ok[i])tampon('ENTENDU',0,h*.31,h*.15,[-.07,.05,-.04][i],ROUGE,o.fige?9:T-a.tOk[i])})})}
const nbOk=a=>a.ok.filter(Boolean).length;
function sonCoupe(){if(SON.marche())return;rr(480,1010,960,56,28);c.fillStyle='#a8261c';c.fill();ecrit('Son coupé : cliquez sur « Plein écran et son »',960,1039,32,'#fff',{max:900})}
/* au sol, ceux d'en face lisent à l'envers : l'essentiel est répété en bas, retourné */
function enFace(t){if(MUR||!t)return;c.save();c.translate(960,1030);c.rotate(Math.PI);ruban(t,0,0,36,-1,'#1c1c20',1200);c.restore()}
const article=q=>/^(Le |La |Les |L'|L’)/.test(q)?'chez '+q.charAt(0).toLowerCase()+q.slice(1):'chez '+q;

function dessine(){requestAnimationFrame(dessine);const T=now(),e=T-t0,dt=Math.min(.1,T-derImage);derImage=T;
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle='#050607';c.fillRect(0,0,W,H);c.setTransform(k,0,0,k,W/2-960*k,H/2-540*k);
  c.save();c.beginPath();c.rect(0,0,1920,1080);c.clip();image(T,e,dt);c.restore()}
function image(T,e,dt){const clign=Math.floor(T*1.6)%2;
  if(ph==='attente'){const L=presents(),n=micros().length;fond('large',{txt:L.length?String(L.length).padStart(2,'0'):'--',rouge:L.length?clign:0,vert:1});
    feuille(668,322,700,476,-.012,{lignes:[232,60],filet:172},()=>{ecrit('Le répondeur',-310,-178,84,ENCRE,{f:FICHE,g:400,al:'left',max:630});ecrit('catastrophe',-310,-96,84,ROUGE,{f:FICHE,g:400,al:'left',max:630});
      ecrit(typo('Un message d\'excuse… et trois mots imposés !'),-310,-28,37,BLEU,{f:MAIN,g:700,al:'left',max:630});
      [['1','On vous dit qui appeler, et pour quelle bêtise.'],['2','Votre téléphone vous donne trois mots à placer.'],['3','Le répondeur repasse tout : la salle traque les mots.']].forEach(([n,t],i)=>{const y=34+i*60;c.beginPath();c.arc(-292,y,21,0,TAU);c.fillStyle=ROUGE;c.fill();ecrit(n,-292,y+2,28,'#fff',{f:ETQ,g:700});ecrit(typo(t),-258,y+1,31,ENCRE,{al:'left',max:580})})});
    feuille(1330,326,430,490,.018,{col:'#fbf8ee',pin:'#2f6fb8'},()=>{ecrit('SCANNEZ POUR ENTRER',0,-196,40,ROUGE,{f:ETQ,g:700,max:380});c.imageSmoothingEnabled=false;c.drawImage(qr(),-170,-165,340,340);c.imageSmoothingEnabled=true;ecrit(relaisOk<0?'connexion…':'code '+code,0,208,32,ENCRE,{f:FICHE,g:400})});
    const msg=!L.length?'SCANNEZ LE QR CODE, PUIS AUTORISEZ LE MICRO':depart?'ON DÉCROCHE… C’EST PARTI !':auto&&n>=2?'DÉPART DANS '+Math.max(0,Math.ceil(auto-T))+' S · OU « LANCER LA PARTIE » SUR UN TÉLÉPHONE':n?'TOUT LE MONDE EST LÀ ? « LANCER LA PARTIE » SUR UN TÉLÉPHONE':'IL FAUT UN MICRO : « ACTIVER MON MICRO » SUR LE TÉLÉPHONE';
    ruban(msg,960,Y_RUBAN,40);rangee(L,764,40,p=>T-p.tNiv<1?p.niv:0);sonCoupe();return}
  if(ph==='fin'){fond('large',{txt:'00',vert:1});const L=palmares.filter(([id])=>J.has(id)),n=L.length,deux=n>6,lg=gage?800:1100,cx=gage?690:960;
    feuille(cx,322,lg,480,-.008,{filet:104},()=>{ecrit('Le palmarès',-lg/2+40,-172,60,ENCRE,{f:FICHE,g:400,al:'left'});
      const hl=deux?Math.min(60,360/Math.ceil(n/2)):Math.min(60,360/Math.max(1,n)),lc=deux?lg/2-50:lg-80;
      L.forEach(([id,pts],i)=>{const col=deux?i%2:0,x=-lg/2+40+col*(lc+20),y=-100+(deux?Math.floor(i/2):i)*hl,z=Math.min(42,hl*.72);ecrit((i+1)+'.',x+z*.92,y,z*.8,ROUGE,{f:FICHE,g:400,al:'right',max:z*.92});c.beginPath();c.arc(x+z*1.25,y-2,z*.3,0,TAU);c.fillStyle=coul(id);c.fill();c.lineWidth=2;c.strokeStyle='rgba(0,0,0,.35)';c.stroke();
        ecrit(nom(id),x+z*1.8,y+2,z,ENCRE,{f:MAIN,g:700,al:'left',max:lc-z*5});ecrit(pts+' pts',x+lc,y,z*.74,ENCRE,{f:FICHE,g:400,al:'right'})});
      if(n&&L[0][1]>0)tampon('GRAND PRIX DE L’EXCUSE',lg/2-(gage?176:250),-178,34,-.04,VERT,e-1,gage?300:440)});
    if(gage){const noms=gage.ids.map(nom).join(' et ');postit(1368,330,430,440,.03,'#ff9fc4',()=>{ecrit('LE GAGE DE',0,-170,34,ROUGE,{f:ETQ,g:700});ecrit(noms,0,-122,52,ENCRE,{f:MAIN,g:700,max:380});bloc(typo(gage.t),0,42,37,370,6,ENCRE,{f:MAIN,g:700,inter:1.2})});punaise(1362,124,'#e8b21c')}
    ruban('NOUVELLE PARTIE : TOUCHEZ LE BOUTON SUR UN TÉLÉPHONE',960,Y_RUBAN,40,clamp(1-e/fin,0,1));sonCoupe();return}
  if(ph==='rappel'){const a=top.a,j=rp.j,joue=rp.etat==='joue';bob+=dt*(joue?16:0);fond('pres',{txt:'01',vert:1,niv:joue&&j?j.niveau(T-rp.tj):0});
    feuille(548,204,600,316,-.014,{filet:78,px:262},()=>{ecrit('LE MESSAGE DE LA SOIRÉE',-270,-112,40,ROUGE,{f:ETQ,g:700,al:'left'});c.beginPath();c.arc(-248,-30,20,0,TAU);c.fillStyle=coul(a.id);c.fill();ecrit(nom(a.id),-214,-26,64,BLEU,{f:MAIN,g:700,al:'left',max:480});
      bloc(typo(article(top.S.q)+' : '+top.S.c),-270,62,31,546,2,ENCRE,{f:FICHE,g:400,al:'left'})});
    papillons(a,1264,196,258,178,274,T,{fige:1});ruban(joue?'ON LE RÉÉCOUTE, POUR LE PLAISIR':'ET LE MESSAGE PRÉFÉRÉ DE LA SOIRÉE EST…',960,432,40);sonCoupe();return}
  if(!M)return fond('large',{});
  const Sit=M.S,A=M.ap;
  if(ph==='manche'){fond('large',{txt:String(M.no).padStart(2,'0'),vert:1});const N=NIVEAUX[M.niv-1];
    feuille(960,300,1040,400,-.006,{filet:96},()=>{ecrit('MANCHE '+M.no+' SUR '+M.tot,0,-138,46,ROUGE,{f:ETQ,g:700});ecrit(typo(N.n),0,-46,88,ENCRE,{f:FICHE,g:400,max:960});bloc(typo(regle(M.niv)),0,82,40,940,2,BLEU,{f:MAIN,g:700})});
    ruban('PRÉPAREZ VOS TÉLÉPHONES',960,Y_RUBAN,40);return}
  if(ph==='situation'){fond('large',{txt:'--',vert:1});
    feuille(730,326,826,486,-.01,{lignes:[223,58],filet:165},()=>{ecrit('VOUS APPELEZ',-375,-198,36,ROUGE,{f:ETQ,g:700,al:'left'});ecrit(typo(Sit.q),-375,-128,70,BLEU,{f:MAIN,g:700,al:'left',max:750});
      ecrit('À VOUS FAIRE PARDONNER',-375,-50,34,ROUGE,{f:ETQ,g:700,al:'left'});bloc(typo(Sit.f),-375,19,45,750,4,ENCRE,{f:FICHE,g:400,al:'left',haut:1,pas:58})});
    feuille(1384,326,396,486,.015,{col:'#fbf8ee',pin:'#2f6fb8'},()=>{ecrit(A.length>1?'ILS LAISSENT UN MESSAGE':'IL LAISSE UN MESSAGE',0,-196,34,ROUGE,{f:ETQ,g:700,max:360});
      const hl=Math.min(66,330/A.length);A.forEach((a,i)=>{const y=-140+i*hl+hl/2,p=J.get(a.id);c.beginPath();c.arc(-160,y,hl*.24,0,TAU);c.fillStyle=coul(a.id);c.fill();c.lineWidth=2;c.strokeStyle='rgba(0,0,0,.35)';c.stroke();ecrit(nom(a.id),-132,y+3,hl*.66,ENCRE,{f:MAIN,g:700,al:'left',max:250});if(p&&p.pret)coche(160,y,hl*.5)});
      const plus=M.niv===2?'+ un ton imposé':M.niv===3?'+ un mot tordu':M.niv===4?'+ un mot tordu, un ton':'';if(plus)ecrit(typo(plus),0,212,32,ROUGE,{f:MAIN,g:700,max:360})});
    ruban('VOS TROIS MOTS SONT SUR VOTRE TÉLÉPHONE : PRÉPAREZ VOTRE EXCUSE !',960,Y_RUBAN,38,clamp(1-e/fin,0,1));enFace(MAJ(Sit.q+' : '+Sit.c));return}
  if(ph==='sonne'){const dec=e>=M.tDec,bip=e>=M.tBip;bob+=dt*(dec?16:0);fond('pres',{txt:'00',vert:dec?1:.25,rouge:bip?1:0});
    feuille(960,206,1200,330,-.006,{filet:76,px:566},()=>{
      if(bip){ecrit('C’EST À VOUS !',0,-118,40,ROUGE,{f:ETQ,g:700});tampon('BIP !',0,26,150,-.05,ROUGE,e-M.tBip)}
      else if(!dec){ecrit('ÇA SONNE…',0,-112,44,ROUGE,{f:ETQ,g:700});ecrit(typo(Sit.q),0,-14,96,BLEU,{f:MAIN,g:700,max:1100});ecrit(typo('Vous parlerez tous en même temps, après le bip.'),0,104,36,ENCRE,{max:1100})}
      else{ecrit('L’ANNONCE DU RÉPONDEUR',0,-118,40,ROUGE,{f:ETQ,g:700});bloc(typo('« '+Sit.a+' »'),0,6,46,1100,3,ENCRE,{f:FICHE,g:400,inter:1.26});ecrit(typo('Tenez-vous prêts : parlez après le bip.'),0,122,32,BLEU,{f:MAIN,g:700,max:1100})}
});return}
  if(ph==='prise'||ph==='envoi'){const pr=ph==='prise',r=Math.max(0,fin-e),L=A.map(a=>J.get(a.id)).filter(Boolean);bob+=dt*(pr?16:e>.7&&e<2.4?-75:0);
    let niv=0;if(pr)for(const p of L)if(T-p.tNiv<1&&p.niv>niv)niv=p.niv;const recus=A.filter(a=>a.recu).length;
    fond('pres',{txt:pr?String(Math.ceil(r)).padStart(2,'0'):String(recus).padStart(2,'0'),vert:1,rouge:pr?1:0,niv});
    feuille(548,204,600,300,-.014,{filet:70,px:262},()=>{ecrit(pr?'ILS PARLENT AU RÉPONDEUR DE':'DANS LA BOÎTE ! LE RÉPONDEUR DE',-270,-104,34,ROUGE,{f:ETQ,g:700,al:'left',max:540});ecrit(typo(Sit.q),-270,-34,58,BLEU,{f:MAIN,g:700,al:'left',max:540});bloc(typo(Sit.f),-270,72,30,540,3,ENCRE,{f:FICHE,g:400,al:'left',inter:1.25})});
    rangee(L,172,48,pr?p=>T-p.tNiv<1?p.niv:0:null,p=>{const a=appelDe(p.id);return a&&(pr?a.fini||a.recu:a.recu)},1270,760);
    ruban(pr?'CHUT ! CHACUN PARLE DANS SON TÉLÉPHONE':'LE RÉPONDEUR REMBOBINE…',960,432,40,pr?clamp(r/fin,0,1):-1);return}
  if(ph==='ecoute'){const a=ec.a,j=ec.j,joue=ec.etat==='joue';bob+=dt*(joue?16:0);const n=nbOk(a),P=a.panne&&PANNES.find(p=>p.k===a.panne);
    fond('pres',{txt:String(ec.k+1).padStart(2,'0'),vert:1,niv:joue&&j?j.niveau(T-ec.tj):0});
    feuille(548,204,600,316,-.014,{filet:78,px:262},()=>{ecrit('MESSAGE '+(ec.k+1)+' SUR '+M.ordre.length,-270,-112,40,ROUGE,{f:ETQ,g:700,al:'left'});c.beginPath();c.arc(-248,-30,20,0,TAU);c.fillStyle=coul(a.id);c.fill();c.lineWidth=2;c.strokeStyle='rgba(0,0,0,.35)';c.stroke();ecrit(nom(a.id),-214,-26,64,BLEU,{f:MAIN,g:700,al:'left',max:480});
      ecrit(typo(article(Sit.q)+' : '+Sit.c),-270,36,30,ENCRE,{f:FICHE,g:400,al:'left',max:546});
      if(a.ton>=0)ecrit(typo('Ton imposé : '+TONS[a.ton]),-270,88,31,ROUGE,{f:MAIN,g:700,al:'left',max:546});
      if(P)ecrit(typo(P.n+' ('+P.d+')'),-270,a.ton>=0?130:88,a.ton>=0?27:31,ROUGE,{f:MAIN,g:700,al:'left',max:546});
      if(ec.etat==='vide')tampon('MESSAGE VIDE',40,30,70,-.1,ROUGE,T-ec.ta)});
    papillons(a,1264,196,258,178,274,T);
    const seul=presents().length<2;ruban(ec.etat==='carte'?'OUVREZ GRAND VOS OREILLES…':ec.etat==='vide'?typo(MAJ(nom(a.id))+' N’A RIEN DIT… OU SON MICRO BOUDE'):ec.etat==='apres'?(n===3?'TROIS MOTS SUR TROIS : LE COMPTE EST BON !':n?n+' MOT'+(n>1?'S':'')+' SUR TROIS':'AUCUN MOT ENTENDU…'):seul?'TOUCHEZ SUR LE TÉLÉPHONE LES MOTS ENTENDUS':'SUR VOS TÉLÉPHONES : TOUCHEZ LES MOTS QUE VOUS ENTENDEZ',960,432,40);
    enFace(a.mots.map(MAJ).join(' · '));sonCoupe();return}
  if(ph==='vote'||ph==='resultat'){const res=ph==='resultat',n=A.length,col=n<=3?n:n===4?2:3,rg=Math.ceil(n/col),g=rg===1,lw=col===3?420:560,lh=g?300:198,y0=g?212:164,yt=g?128:116,ht=g?92:72;
    fond('large',{txt:String(n).padStart(2,'0'),vert:1,rouge:res?0:clign});
    feuille(960,yt,res?760:1000,ht,-.004,{col:'#fbf8ee',pin:null},()=>{ecrit(typo(res?'Le verdict de la salle':'Quelle excuse acceptez-vous ?'),0,4,g?54:46,ENCRE,{f:FICHE,g:400,max:res?700:940})});punaise(960-(res?350:470),yt-ht/2+22);punaise(960+(res?350:470),yt-ht/2+22,'#2f6fb8');
    /* une fiche par message : le prénom, ses trois mots (cochés si la salle les a entendus), puis en bas le coup de tampon et les points */
    A.forEach((a,i)=>{const lc=Math.min(col,n-Math.floor(i/col)*col),x=960+(i%col-(lc-1)/2)*(lw+24),y=y0+Math.floor(i/col)*(lh+14)+lh/2,vu=res&&i<M.tamp,h0=-lh/2,
        yn=h0+(g?58:46),zn=g?52:40,zm=g?32:27,ym=h0+(g?120:92),pm=g?44:32,yb=lh/2-46,lm=g?lw-84:lw*.5-14;
      feuille(x,y,lw,lh,[-.012,.01,-.006,.014,-.01,.008][i%6],{pin:['#c8322a','#2f6fb8','#e8b21c','#3a9a54'][i%4],ombre:12},()=>{c.beginPath();c.arc(-lw/2+36,yn-4,zn*.34,0,TAU);c.fillStyle=coul(a.id);c.fill();c.lineWidth=2;c.strokeStyle='rgba(0,0,0,.35)';c.stroke();ecrit(nom(a.id),-lw/2+36+zn*.6,yn,zn,BLEU,{f:MAIN,g:700,al:'left',max:lw-zn*4.6});
        a.mots.forEach((m,q)=>{const yy=ym+q*pm;if(a.ok[q])coche(-lw/2+34,yy,zm*.8);else{c.fillStyle='rgba(0,0,0,.25)';c.fillRect(-lw/2+25,yy-2,18,3)}ecrit(MAJ(m),-lw/2+58,yy+1,zm,a.ok[q]?ENCRE:'rgba(31,26,21,.5)',{f:ETQ,g:700,al:'left',max:lm})});
        if(!dit(a)&&!res)ecrit('message vide',lw/2-22,yn,zn*.56,ROUGE,{f:ETQ,g:700,al:'right'});
        if(vu){if(a.voix){coeur(lw/2-zn*1.75,yn-4,zn*.7);ecrit('× '+a.voix,lw/2-zn*1.25,yn-1,zn*.7,'#b3261c',{f:ETQ,g:700,al:'left'})}
          const rot=a.gagne?-.035:[-.03,.03,-.015][i%3],col=a.gagne?VERT:ROUGE,age=e-1-i*.8;
          if(g){ecrit('+ '+a.pts,lw/2-22,yb+2,46,ENCRE,{f:FICHE,g:400,al:'right'});tampon(typo(a.tampon),-lw/2+20+(lw-150)/2,yb,36,rot,col,age,lw-150)}
          else{ecrit('+ '+a.pts,lw/2-22,h0+168,34,ENCRE,{f:FICHE,g:400,al:'right'});tampon(typo(a.tampon),lw*.27,h0+110,25,rot,col,age,lw*.42,1)}}})});
    const V=votants(),nv=V.filter(p=>M.votes.has(p.id)).length;
    ruban(res?(M.tot>M.no||micros().some(p=>p.faits<quota)?'MANCHE SUIVANTE DANS UN INSTANT…':'ET MAINTENANT… LE PALMARÈS'):'VOTEZ SUR VOS TÉLÉPHONES · '+nv+' VOTE'+(nv>1?'S':'')+' SUR '+V.length,960,Y_RUBAN,40,clamp(1-e/fin,0,1));
    if(!res)enFace(typo(MAJ('Votez sur vos téléphones')));return}
  fond('large',{})}

/* ---------- boutons, réglages, démarrage ---------- */
let repos=0;const calme=()=>{document.body.classList.remove('calme');clearTimeout(repos);repos=setTimeout(()=>{if($('panneau').hidden)document.body.classList.add('calme')},3500)};for(const e of['mousemove','pointerdown','keydown'])addEventListener(e,calme);calme();
addEventListener('pointerdown',()=>SON.ouvre(),true);addEventListener('keydown',()=>SON.ouvre(),true);
$('plein').onclick=()=>{SON.ouvre();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});calme()};
$('suite').onclick=()=>passe();$('reglages').onclick=()=>{$('panneau').hidden=false;coches()};$('ferme').onclick=()=>{$('panneau').hidden=true;calme()};
function coches(){for(const d of document.querySelectorAll('.choix[data-k]'))for(const b of d.children)b.setAttribute('aria-pressed',String(String(REG[d.dataset.k])===b.dataset.v))}
for(const d of document.querySelectorAll('.choix[data-k]'))d.onclick=e=>{const b=e.target.closest('button');if(!b)return;REG[d.dataset.k]=+b.dataset.v;ls('rp_reg',JSON.stringify(REG));coches()};
$('zero').onclick=()=>{code=gen();ls('rp_code',code);for(const p of J.values())fermeDirect(p);J.clear();qrU='';relais();accueil();$('panneau').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panneau').hidden)$('ferme').click();if(!window.GEOGAME&&e.key==='ArrowRight'&&$('panneau').hidden&&!e.target.closest?.('input,button')){e.preventDefault();passe()}});
const geogame=()=>{if(!window.GEOGAME)return;if(GEOGAME.depart&&!$('geogame-depart'))GEOGAME.depart(NIVEAUX.map(n=>typo(n.n)),$('lDuree'));if(GEOGAME.commandes)GEOGAME.commandes({actif:()=>$('panneau').hidden&&(ph!=='attente'||micros().length>=1),suite:passe,nom:nomPasse})};geogame();addEventListener('load',geogame,{once:true});
addEventListener('pagehide',()=>{for(const p of J.values())fermeDirect(p)});
relais();setInterval(tick,100);(document.fonts?Promise.all([FICHE,MAIN,TAMPON,TXT,ETQ].map((f,i)=>document.fonts.load((i===1||i===4?'700':i===3?'600':'400')+' 30px '+f.split(',')[0]).catch(()=>{}))):Promise.resolve()).then(()=>requestAnimationFrame(dessine));
/* pour les essais */
window.__ecran=window.JEU={J,REG,get ph(){return ph},get M(){return M},get ec(){return ec},get top(){return top},get palmares(){return palmares},get quota(){return quota},passe,lance,avance(s){saut+=s},get code(){return code},get enTraitement(){return enTraitement},get t0(){return t0},now};
}
