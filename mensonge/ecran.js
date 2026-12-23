/* Le détecteur de mensonges : l'écran, pour la télé (ou un mur, ou le sol). Il distribue les sujets, appelle les suspects un par un,
   branche leur pouce sur la machine, compte les votes et rend le verdict. Personne à l'ordinateur : tout se passe sur les téléphones.
   Ce que chacun a décidé (vérité ou mensonge) ne part jamais dans le message commun avant le verdict : chaque téléphone reçoit
   son dossier sur son propre canal. Rien à attendre : tout le monde prépare son histoire en même temps, au début, puis les suspects s'enchaînent. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
/* ---------- réglages à retoucher après essai (secondes) ---------- */
const DOSSIER=60,PRESSE=20,/* temps laissé quand 6 joueurs sur 10 ont scellé */APPEL=9,CHOIXQ=8,REPONSE=14,VOTE=15,VERDICT=9.4,REVELE=7,/* instant de la réponse */BILAN=10,SOND=[14,13,10],MIN=2,MAX=12,MAIN_LARGE=3;
const REG={tours:0,recit:45,questions:-1,adultes:0,sondages:1,musique:1};
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,now=()=>performance.now()/1000+saut,melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L},uid=()=>Math.random().toString(36).slice(2,8),pl=(n,m)=>n+' '+m+(n>1?'s':'');
let saut=0;/* avance de l'horloge, pour les essais */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('me_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('me_code',code)}
try{Object.assign(REG,JSON.parse(ls('me_reg')||'{}'))}catch(e){}
/* pioches sans répétition, gardées d'une soirée à l'autre */
const VUS={s:[],q:[],e:[]};try{Object.assign(VUS,JSON.parse(ls('me_vus')||'{}'))}catch(e){}
function pioche(cle,L,n){let dispo=L.filter(i=>!VUS[cle].includes(i));if(dispo.length<n){VUS[cle]=VUS[cle].filter(i=>!L.includes(i));dispo=[...L]}const r=melange(dispo).slice(0,n);VUS[cle].push(...r);ls('me_vus',JSON.stringify(VUS));return r}

/* ---------- joueurs et téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1;
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/a/+',SUJET+code+'/d/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
const la=id=>{const p=J.get(id);return!!p&&now()-p.vu<12},presents=()=>[...J.values()].filter(p=>la(p.id)),nom=id=>J.get(id)?.n||'?';
function nomLibre(n,id){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.n));if(!pris.has(n))return n;for(let i=2;;i++){const m=n.slice(0,10)+' '+i;if(!pris.has(m))return m}}
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(t.includes('/d/')){if(p){p.vu=now();m.sdp?signal(p,m):mesure(p,m)}return}
  if(!p){if(J.size>=MAX){publie('/r/'+m.id,{plein:1});return}
    const pris=new Set([...J.values()].map(q=>q.c));let c=clamp(m.c|0,0,11);if(pris.has(c))c=hasard([...Array(12).keys()].filter(k=>!pris.has(k)));
    p={id:m.id,c,pts:0,gain:0,fait:new Map(),dos:null,opts:[],tir:0,du:'',passes:0,joker:true,bons:0,trompes:0,credule:0,ok:false,h:0,hb:0,pouce:false,tp:-9,react:0,dv:0,pc:null,dc:null,direct:false,x:0,y:0,e:0,rot:((c*37)%11-5)*.012};J.set(m.id,p);SONS.entree();
    if(ph!=='attente'&&ph!=='podium'){donne(p);if(ph!=='dossier'&&!ordre.includes(p.id))ordre.push(p.id)}}
  p.vu=now();const n=nettoie(m.n);if(p.brut!==n){p.brut=n;p.n=nomLibre(n,p.id)}
  if(p.du&&p.du!==m.s)envoieSecret(p);
  if(t.includes('/a/')&&typeof m.k==='string'&&m.k.length<20){if(!p.fait.has(m.k)){p.fait.set(m.k,1);if(p.fait.size>40)p.fait.delete(p.fait.keys().next().value);ACTIONS[m.t]?.(p,m);diffuse(true)}publie('/r/'+p.id,{k:m.k})}}
const envoieSecret=p=>publie('/r/'+p.id,{sec:{u:p.du,o:p.opts,d:p.dos&&{i:p.dos.i,v:p.dos.v,a:p.dos.auto?1:0},r:Math.max(0,2-p.tir),j:p.joker?1:0}});
const change=p=>{p.du=uid();envoieSecret(p)};
const VISIBLES=()=>SUJETS.map((s,i)=>i).filter(i=>REG.adultes||!SUJETS[i].a);
/* trois sujets, de rubriques différentes ; entre adultes, l'un des trois au moins est de la rubrique */
function tirage(){const L=VISIBLES(),r=[];if(REG.adultes)r.push(...pioche('s',L.filter(i=>SUJETS[i].a),1));for(let k=0;r.length<3&&k<12;k++){const i=pioche('s',L.filter(i=>!r.some(j=>SUJETS[j].c===SUJETS[i].c)),1)[0];if(i!==undefined&&!r.includes(i))r.push(i)}return r}
function donne(p){p.dos=null;p.tir=0;p.opts=tirage();change(p)}
function scelle(p,i,v,auto){p.dos={i,v:v===2?+(Math.random()<.5):v?1:0,auto:auto||v===2};change(p)}
const ACTIONS={
  go(p){if(ph==='attente'&&!depart&&presents().length>=MIN){depart=now()+3;SONS.touche()}},
  sujets(p){if(p.opts.length&&!p.dos&&p.tir<2){p.tir++;p.opts=tirage();change(p)}},
  scelle(p,m){if(p.dos||!p.opts.includes(m.i))return;scelle(p,m.i,m.v);SONS.tampon();MACHINE.annote('dossier de '+p.n+' : scellé')},
  rouvre(p){if(ph==='dossier'&&p.dos){p.dos=null;change(p)}},
  fini(p){if(p.id!==ma?.id)return;if(ph==='recit'&&now()-t0>4)apresRecit();else if(ph==='reponse'&&now()-t0>1.5)questionSuivante()},
  demande(p,m){if(ph==='choixq'&&p.id===ma.inter&&(m.i===-1||ma.props.includes(m.i))){ma.q=m.i;SONS.question();phase('reponse',REPONSE)}},
  vote(p,m){if(ph!=='vote'||p.id===ma.id)return;const neuf=!ma.votes.has(p.id);ma.votes.set(p.id,{v:m.v?1:0,s:m.sur&&p.joker?1:0});if(neuf)SONS.touche()},
  suite(p){if(ph==='bilan'||ph==='sond3')p.ok=true},
  oui(p,m){if(ph==='sond1'){so.rep.set(p.id,m.v?1:0);SONS.tic()}},
  combien(p,m){if(ph==='sond2'){so.dev.set(p.id,clamp(m.nb|0,0,so.n));SONS.tic()}},
  rejoue(){if(ph==='podium'&&now()-t0>3)lance()},
  quitte(p){fermeDirect(p);J.delete(p.id)}};

/* ---------- le pouce du suspect et les réactions de la salle ---------- */
let salle=0;
function mesure(p,m){const T=now();
  if(m.r){const v=m.r>0?1:-1;if(ma&&['recit','choixq','reponse'].includes(ph)&&p.id!==ma.id&&T-p.react>.35){p.react=T;p.dv=v;salle=clamp(salle+v*1.15/Math.sqrt(Math.max(1,presents().length-1)),-1.4,1.4);SONS.doute(v<0);bulles.push({id:p.id,v,t:T})}return}
  if(!ma||p.id!==ma.id)return;p.hb=clamp(+m.h||0,0,1);p.pouce=!!m.p;if(p.pouce)p.tp=T;if(Array.isArray(m.s))MACHINE.main(m.s.slice(0,12))}
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(p,m){if(typeof directPossible==='undefined'||!directPossible||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;const ouvert=()=>{if(p.dc===dc)p.direct=true};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc)p.direct=false};
      dc.onmessage=e=>{let q;try{q=JSON.parse(e.data)}catch(_){return}if(q&&J.get(p.id)===p){p.vu=now();mesure(p,q)}}});
    if(p.sigK!==m.k){o.pc.close();return}p.pc=o.pc;publie('/r/'+p.id,{sdp:o.sdp,kd:m.k})}catch(e){}}

/* ---------- la partie ---------- */
let ph='attente',t0=now(),fin=0,depart=0,ordre=[],ma=null,so=null,tour=1,tours=1,faits=0,derSond=0,classe=[],gage=null,titres=[],partie=0,bulles=[];
function phase(n,d=0){ph=n;t0=now();fin=d;for(const p of J.values())p.ok=false;$('suite').hidden=n==='attente'||!!window.GEOGAME;/* sinon le bouton commun, en haut à gauche */if(REG.musique&&['attente','dossier','bilan','podium','sond1','sond2'].includes(n))SONS.musique(true);else SONS.musique(false);diffuse(true)}
function lance(){partie++;tour=1;faits=0;derSond=0;gage=null;ma=so=null;depart=0;const n=presents().length;if(n<MIN)return accueil();tours=REG.tours||(n<=MAIN_LARGE?2:1);for(const p of J.values())Object.assign(p,{pts:0,gain:0,passes:0,bons:0,trompes:0,credule:0});SONS.ouvre();SONS.marche();dossiers()}
function accueil(){ma=so=null;depart=0;phase('attente')}
function dossiers(){for(const p of J.values()){p.joker=true;p.gain=0;donne(p)}ordre=[];MACHINE.vide();phase('dossier',DOSSIER)}
function finDossiers(){const L=presents();for(const p of L)if(!p.dos)scelle(p,hasard(p.opts),2,true);
  /* celui qui vient de passer ne repart pas en premier */
  ordre=melange(L.map(p=>p.id));if(ma&&ordre.length>1&&ordre[0]===ma.id)ordre.push(ordre.shift());derSond=faits;suivant()}
const restants=()=>ordre.filter(la);
function suivant(){for(const p of J.values())p.gain=0;const R=restants(),n=presents().length;if(n<MIN)return accueil();
  if(REG.sondages&&n>=4&&R.length&&faits&&faits%(n>8?3:2)===0&&derSond!==faits){derSond=faits;return sondage()}
  if(!R.length){if(tour<tours){tour++;return dossiers()}return podium()}
  const id=R[0];ordre.splice(ordre.indexOf(id),1);appel(id)}
function appel(id){const p=J.get(id);if(!p.dos){if(!p.opts.length)p.opts=tirage();scelle(p,hasard(p.opts),2,true)}faits++;salle=0;bulles=[];
  const reste=restants().length,V=presents().filter(q=>q.id!==id).map(q=>q.id);
  ma={u:uid(),id,no:faits,tot:faits+reste+(tours-tour)*presents().length,i:p.dos.i,v:p.dos.v,signe:hasard(SIGNES),votes:new Map(),qi:0,q:null,props:[],inter:null,qui:melange(V),dbl:tour===tours&&!reste&&faits>2,ver:null};
  p.pouce=false;p.tp=-9;p.h=p.hb=0;p.dos=null;p.opts=[];change(p);MACHINE.E.echelle='verite';MACHINE.annote('suspect n° '+faits+' : '+p.n);SONS.appel();phase('appel',APPEL)}
function recit(){SONS.marche();phase('recit',REG.recit)}
/* « selon le nombre » : deux questions, une seule quand on est plus de huit */
const nbQ=()=>Math.min(REG.questions<0?(presents().length>8?1:2):REG.questions,Math.max(1,ma.qui.length)*2);
function apresRecit(){ma.qi=0;REG.questions?choixq():vote()}
function choixq(){const L=ma.qui.filter(la);if(!L.length)return vote();ma.inter=L[ma.qi%L.length];ma.props=pioche('q',QUESTIONS.map((q,i)=>i),3);ma.q=null;phase('choixq',CHOIXQ)}
function questionSuivante(){ma.qi++;ma.qi<nbQ()?choixq():vote()}
function vote(){SONS.question();phase('vote',VOTE)}
function verdict(){ma.sonne=false;ma.feinte=Math.random()<.6?(ma.v?1:-1):(ma.v?-1:1);SONS.folie(REVELE-1.5);phase('verdict',VERDICT)}
function revele(){ma.sonne=true;ma.ver=ma.v;const E=MACHINE.E;E.cible=ma.v?-.93:.97;SONS[ma.v?'vrai':'faux']();if(!ma.v)MACHINE.etincelles(60);const V=[...ma.votes.values()],cru=V.filter(x=>x.v).length*2>=V.length;ma.rap=hasard(RAPPORTS[(ma.v?'vrai':'faux')+(cru?'Cru':'PasCru')]);diffuse(true)}
/* un point par bon vote, un point par personne trompée ; « sûr et certain » joue double dans les deux sens ; le dernier suspect compte double */
function bilan(){if(!ma.sonne)revele();const s=J.get(ma.id),x=ma.dbl?2:1;ma.faux=0;let g=0;for(const[id,o]of ma.votes){const p=J.get(id);if(!p)continue;const bon=o.v===ma.v,q=(o.s?2:1)*x;if(o.s)p.joker=false;if(bon){p.gain=q;p.pts+=q;p.bons++}else{g+=q;ma.faux++;if(o.v)p.credule++}if(o.s)change(p)}
  ma.g=g;if(s){s.gain=g;s.pts+=g;s.trompes+=ma.faux;s.passes++}SONS.gain();setTimeout(()=>{MACHINE.annote(ma?.v?'conclusion : vérité':'conclusion : mensonge',!ma?.v);SONS.machine()},700);phase('bilan',BILAN)}
function sondage(){ma=null;salle=0;so={i:pioche('e',SONDAGES.map((q,i)=>i),1)[0],rep:new Map(),dev:new Map(),n:0,oui:0};MACHINE.E.echelle='verite';SONS.question();phase('sond1',SOND[0])}
function sond2(){if(so.rep.size<3)return suivant();so.n=so.rep.size;so.oui=[...so.rep.values()].filter(v=>v).length;MACHINE.E.echelle='n'+so.n;phase('sond2',SOND[1])}
function sond3(){so.sonne=false;SONS.folie(2.6);phase('sond3',SOND[2])}
function finSond(){so.sonne=true;SONS.vrai();const marge=so.n>=6?1:0;so.ex=[];for(const[id,v]of so.dev){const p=J.get(id);if(!p)continue;const d=Math.abs(v-so.oui);p.gain=d===0?2:d<=marge?1:0;p.pts+=p.gain;if(!d)so.ex.push(p.n)}SONS.gain();diffuse(true)}
let paquet=[];
function podium(){classe=[...J.values()].filter(p=>p.n).sort((a,b)=>b.pts-a.pts);const mx=(k,t)=>{const m=Math.max(...classe.map(p=>p[k]));return m>0?[t,classe.filter(p=>p[k]===m).slice(0,2).map(p=>p.n).join(' et ')]:null};
  titres=[mx('trompes','Plus beaux mensonges'),mx('bons','Meilleur flair'),mx('credule','Croit tout ce qu’on lui dit')].filter(Boolean);
  const bas=classe[classe.length-1],L=classe.filter(p=>p.pts===bas?.pts);gage=null;if(classe.length>2&&bas.pts<classe[0].pts){if(!paquet.length)paquet=melange(GAGES);gage={n:hasard(L).n,...paquet.pop()}}
  ma=so=null;SONS.fanfare();MACHINE.E.echelle='verite';phase('podium')}
/* touche « la suite » : avance d'une étape */
function passe(){({attente(){if(presents().length>=MIN)depart=now()},dossier:finDossiers,appel:recit,recit:apresRecit,choixq(){ma.q=hasard(ma.props);SONS.question();phase('reponse',REPONSE)},reponse:questionSuivante,vote:verdict,verdict:bilan,bilan:suivant,sond1:sond2,sond2:sond3,sond3(){if(!so.sonne)finSond();suivant()},podium:lance})[ph]?.()}
const nomPasse=()=>ph==='attente'?'Lancer la partie':ph==='podium'?'Rejouer':'Passer';
const tous=f=>{const L=presents();return L.length>0&&L.every(f)};
let tac=0;
function tick(){const T=now(),e=T-t0,D=fin,r=D-e;
  for(const p of J.values())if(T-p.vu>(ph==='attente'||ph==='podium'?25:150)){fermeDirect(p);J.delete(p.id)}
  salle*=Math.exp(-dtTick(T)*.34);
  if(ph==='attente'){if(depart&&presents().length<MIN)depart=0;if(depart&&T>=depart)lance()}
  else if(ph!=='podium'&&!presents().length&&e>20)accueil();
  else if(ph==='dossier'){const L=presents(),n=L.filter(p=>p.dos).length;if(n&&n===L.length&&e>2){if(fin-e>1.4)fin=e+1.4}else if(n>=L.length*.6&&fin-e>PRESSE)fin=e+PRESSE;if(T-t0>=fin)finDossiers()}
  else if(ma&&['appel','recit','choixq','reponse'].includes(ph)&&!la(ma.id)&&e>3){MACHINE.annote('suspect en fuite !',true);ma=null;suivant()}
  else if(ph==='appel'){const p=J.get(ma.id);if(e>=D||e>3.2&&p.pouce)recit()}
  else if(ph==='recit'){if(e>=D)apresRecit()}
  else if(ph==='choixq'){if(e>=D||!la(ma.inter)&&e>2){ma.q=hasard(ma.props);SONS.question();phase('reponse',REPONSE)}}
  else if(ph==='reponse'){if(e>=D)questionSuivante()}
  else if(ph==='vote'){const V=presents().filter(p=>p.id!==ma.id);if(e>=D||e>2&&V.length&&V.every(p=>ma.votes.has(p.id))){if(fin-e>.7&&e<D)fin=e+.7;if(T-t0>=fin)verdict()}}
  else if(ph==='verdict'){if(!ma.sonne&&e>=REVELE)revele();if(e>=D)bilan()}
  else if(ph==='bilan'){if(e>=D||e>2.5&&tous(p=>p.ok))suivant()}
  else if(ph==='sond1'){if(e>=D||e>2&&tous(p=>so.rep.has(p.id)))sond2()}
  else if(ph==='sond2'){if(e>=D||e>2&&tous(p=>so.dev.has(p.id)||!so.rep.has(p.id)))sond3()}
  else if(ph==='sond3'){if(!so.sonne&&e>=3)finSond();if(e>=D||e>5&&tous(p=>p.ok))suivant()}
  if(['recit','vote','sond1','sond2','dossier'].includes(ph)&&r<=5&&r>0){const q=Math.ceil(r);if(q!==tac){tac=q;SONS.tic()}}else tac=0;
  /* contact perdu : le pouce a quitté le capteur */
  if(ma&&ph==='recit'&&e>2){const p=J.get(ma.id);if(p&&p.tp>0){const perdu=T-p.tp>.8;if(perdu&&!ma.perdu){SONS.perdu();MACHINE.annote('contact perdu !',true)}ma.perdu=perdu}if(p&&p.h>.62&&!(T-ma.ann<9)){ma.ann=T;MACHINE.annote('la main tremble…',true)}if(Math.abs(salle)>.8&&!(T-ma.ans<9)){ma.ans=T;MACHINE.annote(salle>0?'la salle n’y croit pas':'la salle y croit')}}else if(ma)ma.perdu=false;
  diffuse(false)}
let derT=now();const dtTick=T=>{const d=clamp(T-derT,0,1);derT=T;return d};
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<1)return;derDiff=T;const e=T-t0;
  const m={ph,e:+e.toFixed(1),t:ph==='attente'?(depart?+Math.max(0,depart-T).toFixed(1):0):+Math.max(0,fin-e).toFixed(1),tr:tour,trs:tours,jo:[...J.values()].map(p=>[p.id,p.n,p.c,p.pts,p.gain,la(p.id)?1:0,p.dos?1:0,p.ok?1:0])};
  if(ma)Object.assign(m,{u:ma.u,cur:ma.id,no:ma.no,tot:ma.tot,i:ma.i,db:ma.dbl?1:0,qi:ma.qi,q:ph==='reponse'?ma.q:null,int:ph==='choixq'||ph==='reponse'?ma.inter:null,pr:ph==='choixq'?ma.props:null,vt:[...ma.votes.keys()],ver:ma.ver,g:ph==='bilan'?[ma.g,ma.faux,ma.votes.size]:null});
  if(ph==='bilan'||ph==='verdict')m.sv=restants()[0]||null;
  if(so)Object.assign(m,{si:so.i,rp:[...so.rep.keys()],dv:[...so.dev.keys()],sn:so.n,so:ph==='sond3'&&so.sonne?so.oui:null});
  if(ph==='podium')Object.assign(m,{cl:classe.map(p=>p.id),ga:gage?[gage.n,gage.t,gage.x]:null});publie('/e',m)}

/* ---------- affichage ---------- */
const cv=$('gl'),c=cv.getContext('2d'),TITRE='"Bebas Neue",Impact,sans-serif',MACH='"Special Elite","Courier New",monospace',TXT='"Barlow Semi",system-ui,"Segoe UI",sans-serif',OR='#e9b04a',CREME='#f2e6c8',DOUX='#c0b08c',VERT='#5fd88a',ROUGE='#ff6a55',NOIR='#17130e';
let W=0,H=0,s=0,k=100,haut=0;
function taille(){W=innerWidth;H=innerHeight;const d=Math.min(window.devicePixelRatio||1,2,Math.sqrt(3.7e6/(W*H)));cv.width=Math.round(W*d);cv.height=Math.round(H*d);c.setTransform(d,0,0,d,0,0);s=Math.min(H,W*.72);MACHINE.taille(W,H,MUR?8.3:8.7);k=MACHINE.k}
let tr=0;addEventListener('resize',()=>{clearTimeout(tr);tr=setTimeout(taille,120)});
function ecrit(t,x,y,z,col,max,f=TITRE,al='center'){c.font=`${z}px ${f}`;if(max){const w=c.measureText(t).width;if(w>max){z*=max/w;c.font=`${z}px ${f}`}}c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y);return z}
function lignes(t,z,max,f=TXT){c.font=`${z}px ${f}`;const L=[];let l='';for(const m of typo(t).split(' ')){const q=l?l+' '+m:m;if(l&&c.measureText(q).width>max){L.push(l);l=m}else l=q}if(l)L.push(l);return L}
/* coupe en lignes de longueurs voisines, sans laisser un mot seul à la fin */
function egal(t,z,max){const L=lignes(t,z,max);if(L.length<2)return L;let a=max*.45,b=max;for(let i=0;i<9;i++){const m=(a+b)/2;lignes(t,z,m).length>L.length?a=m:b=m}return lignes(t,z,b)}
/* une plaque de tôle émaillée noire, filet de laiton, quatre vis */
function plaque(x,y,w,h,vis=true){c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=s*.022;c.shadowOffsetY=s*.006;const g=c.createLinearGradient(0,y-h/2,0,y+h/2);g.addColorStop(0,'#2a241b');g.addColorStop(.12,'#1a1611');g.addColorStop(1,'#110e0a');c.fillStyle=g;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,s*.014);c.fill();c.restore();c.strokeStyle='#b98c42';c.lineWidth=Math.max(1.5,s*.0032);c.beginPath();c.roundRect(x-w/2+s*.007,y-h/2+s*.007,w-s*.014,h-s*.014,s*.009);c.stroke();
  if(vis)for(const i of[-1,1])for(const j of[-1,1]){const a=x+i*(w/2-s*.021),b=y+j*(h/2-s*.021),r=s*.0062;c.fillStyle='#d3a95c';c.beginPath();c.arc(a,b,r,0,TAU);c.fill();c.strokeStyle='#4a3410';c.lineWidth=r*.4;c.beginPath();c.moveTo(a-r*.7,b-r*.5*i);c.lineTo(a+r*.7,b+r*.5*i);c.stroke()}}
/* une feuille de papier posée de travers ; le contenu se dessine autour de (0, 0) */
function feuille(x,y,w,h,rot,f){c.save();c.translate(x,y);c.rotate(rot);c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=s*.026;c.shadowOffsetX=s*.004;c.shadowOffsetY=s*.012;c.fillStyle='#efe5c9';c.fillRect(-w/2,-h/2,w,h);c.restore();const g=c.createLinearGradient(-w/2,-h/2,w/2,h/2);g.addColorStop(0,'rgba(255,252,238,.6)');g.addColorStop(1,'rgba(168,138,84,.22)');c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);f(w,h);c.restore()}
let bandeau=0;
/* le grand panneau, toujours en haut : o = {sur, tit, sous, t, d, col, bas} */
function panneau(o){const w=Math.min(W*.965,s*1.5),zt=s*.074,zs=s*.034,dr=o.t!==undefined?s*.15:s*.05,ga=o.t!==undefined?s*.05:s*.05,lib=w-ga-dr,L=o.sous?egal(o.sous,zs,lib):[],h=s*.03+(o.sur?s*.037:0)+zt*.92+L.length*zs*1.24+s*.018,x=W/2,y0=s*.012,y=y0+h/2;
  plaque(x,y,w,h);const cx=x-w/2+ga+lib/2;let q=y0+s*.02;if(o.sur){ecrit(o.sur,cx,q+s*.015,s*.026,DOUX,lib,TXT);q+=s*.037}ecrit(o.tit,cx,q+zt*.5,zt,o.col||OR,lib);q+=zt*.95;L.forEach((t,i)=>ecrit(t,cx,q+zs*(.6+i*1.24),zs,CREME,lib,TXT));
  if(o.t!==undefined){const r=Math.min(s*.05,h*.38),a=x+w/2-s*.085,v=Math.max(0,Math.ceil(o.t)),ur=v<=5;c.lineWidth=s*.009;c.strokeStyle='rgba(233,176,74,.2)';c.beginPath();c.arc(a,y,r,0,TAU);c.stroke();c.strokeStyle=ur?ROUGE:OR;c.beginPath();c.arc(a,y,r,-Math.PI/2,-Math.PI/2+TAU*clamp(o.t/(o.d||30),0,1));c.stroke();ecrit(String(v),a,y+s*.004,s*.056,ur?ROUGE:CREME,r*1.6)}
  bandeau=y0+h;if(!MUR){const t=o.bas||o.tit,bh=s*.054,bw=Math.min(W*.7,s*1.02);c.save();c.translate(W/2,H-bh/2-s*.008);c.rotate(Math.PI);plaque(0,0,bw,bh,false);ecrit(t,0,s*.003,s*.038,OR,bw*.92);c.restore()}}
let qrU='',qrC=null;
function qr(){const r=new URLSearchParams(location.search).get('relais'),u=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(u===qrU)return qrC;qrU=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),z=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*z;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#0f0c08';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*z,(j+m)*z,z,z);return qrC}
const dessineQr=(x,y,z)=>{c.imageSmoothingEnabled=false;c.drawImage(qr(),x-z/2,y-z/2,z,z);c.imageSmoothingEnabled=true};
function feuilleQr(x,y,z,rot){feuille(x,y,z*1.16,z*1.42,rot,(w,h)=>{ecrit('SCANNE POUR JOUER',0,-h/2+z*.125,z*.15,'#8e1c12',w*.86);dessineQr(0,z*.02,z);ecrit(relaisOk<0?'connexion…':'code '+code,0,h/2-z*.09,z*.08,'#3a2c1a',w*.8,MACH)})}
function feuilleRegles(x,y,w,rot){const L=[['1','Prépare une histoire vraie… ou inventée.'],['2','Raconte-la, le pouce sur le capteur.'],['3','Les autres t’interrogent, puis votent.'],['4','La machine rend son verdict.']],z=w*.071,B=L.map(l=>lignes(l[1],z,w*.7,MACH)),h=w*.3+B.reduce((a,b)=>a+b.length*z*1.22+z*.62,0);
  feuille(x,y,w,h,rot,()=>{ecrit('PROCÉDURE',0,-h/2+w*.125,w*.15,'#8e1c12',w*.8);let q=-h/2+w*.27;B.forEach((b,i)=>{ecrit(L[i][0],-w*.4,q+z*.55,z*1.7,'#8e1c12',0,TITRE);b.forEach((t,j)=>ecrit(t,-w*.31,q+z*(.55+j*1.22),z,'#2a2018',0,MACH,'left'));q+=b.length*z*1.22+z*.62})})}
/* la fiche de chaque joueur : son empreinte, son prénom */
function fiche(p,x,y,w,o={}){const h=w*1.2;c.save();c.translate(x,y);c.rotate(o.droit?0:p.rot);c.globalAlpha=o.al??1;c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=w*.12;c.shadowOffsetY=w*.05;c.fillStyle=o.fond||'#efe5c9';c.beginPath();c.roundRect(-w/2,-h/2,w,h,w*.05);c.fill();c.restore();
  if(o.bord){c.strokeStyle=o.bord;c.lineWidth=w*.06;c.beginPath();c.roundRect(-w/2,-h/2,w,h,w*.05);c.stroke()}
  const eh=h*.66,ew=eh/1.28;c.drawImage(EMPREINTE.fait(p.c,150),-ew/2,-h/2+h*.045,ew,eh);c.fillStyle='rgba(60,40,20,.16)';c.fillRect(-w*.42,h*.215,w*.84,w*.012);ecrit(p.n||'',0,h*.355,w*.215,'#211810',w*.88,MACH);
  if(o.plus){const r=w*.2;c.fillStyle=o.pc||'#2f8d4d';c.beginPath();c.arc(w*.4,-h*.42,r,0,TAU);c.fill();c.strokeStyle='#fff6dc';c.lineWidth=w*.022;c.stroke();ecrit(o.plus,w*.4,-h*.42+r*.08,r*(o.plus.length>2?1:1.35),'#fff',r*1.7)}c.restore();return h}
/* le grand tampon du verdict, encre inégale */
const tampons={};
function tampon(t,col){if(tampons[t])return tampons[t];const q=document.createElement('canvas');q.width=1100;q.height=330;const x=q.getContext('2d');x.strokeStyle=x.fillStyle=col;x.lineWidth=20;x.beginPath();x.roundRect(20,20,1060,290,34);x.stroke();x.lineWidth=6;x.beginPath();x.roundRect(44,44,1012,242,20);x.stroke();let z=250;x.font=`${z}px ${TITRE}`;const l=x.measureText(t).width;if(l>940){z*=940/l;x.font=`${z}px ${TITRE}`}x.textAlign='center';x.textBaseline='middle';x.fillText(t,550,178);
  x.globalCompositeOperation='destination-out';for(let i=0;i<1500;i++){x.globalAlpha=Math.random()*.55;x.beginPath();x.arc(Math.random()*1100,Math.random()*330,Math.random()**3*13,0,TAU);x.fill()}return tampons[t]=q}
let confettis=[];
/* où va la fiche de chaque joueur selon le moment */
let camps=[];
function places(T,dt){camps=[];const L=[...J.values()].filter(p=>p.n),e=T-t0,cote=W/2/k-4.55,V=(ph==='verdict'||ph==='bilan')&&ma?ma.votes:null,larges=cote>=1.55,R=[];
  const rang=(G,x0,x1,y,wm)=>{if(!G.length)return;const w=Math.min(wm,(x1-x0)/G.length*.93),pas=Math.min((x1-x0)/G.length,w*1.16),d=(x0+x1)/2-pas*(G.length-1)/2;G.forEach((p,i)=>R.push([p,d+i*pas,y,w]))};
  const bas=H-(MUR?s*.012:s*.068),wm=k*(MUR?.86:.78),yb=bas-wm*.6;
  if(ph==='podium')return[];
  if(V){const g=L.filter(p=>V.get(p.id)?.v===1),d=L.filter(p=>V.get(p.id)?.v===0),n=L.filter(p=>!V.has(p.id)&&p.id!==ma.id);
    if(larges)for(const[G,sg]of[[g,-1],[d,1]]){const col=G.length>4?2:1,rg=Math.ceil(G.length/col),yt=bandeau+k*.5,w=Math.min(k*(col>1?.98:1.15),cote*k/col*.88,(yb-wm*.7-yt)/Math.max(1,rg)/1.284),ha=w*1.284,yc=Math.max(yt+ha/2,MACHINE.Y(-.4)-ha*(rg-1)/2);G.forEach((p,i)=>R.push([p,W/2+sg*(4.55+cote/2)*k+((i%col)-(col-1)/2)*w*1.08,yc+(i/col|0)*ha,w]))}
    else{rang(g,W*.02,W*.48,yb,wm);rang(d,W*.52,W*.98,yb,wm)}
    camps=[[g,-1],[d,1]].filter(q=>q[0].length).map(([G,sg])=>{const q=R.filter(r=>G.includes(r[0])),x=q.reduce((a,r)=>a+r[1],0)/q.length,y=Math.min(...q.map(r=>r[2]-r[3]*.6));return[sg,x,y]})
    if(larges)rang([...L.filter(p=>p.id===ma.id),...n],W*.2,W*.8,yb,wm)}
  else{const G=ma&&['appel','recit','choixq','reponse','vote'].includes(ph)&&cote>=1.9?L.filter(p=>p.id!==ma.id):L;rang(G,J.size<MAX&&ph!=='attente'?W*.09:W*.02,J.size<MAX&&ph!=='attente'?W*.91:W*.98,yb,wm)}
  for(const[p,x,y,w]of R){if(!p.e){p.x=x;p.y=H+w;p.e=w}const q=1-Math.exp(-dt*7);p.x+=(x-p.x)*q;p.y+=(y-p.y)*q;p.e+=(w-p.e)*q}return R}
function fiches(T,dt){const R=places(T,dt),e=T-t0;for(const[sg,x,y]of camps){const z=k*.27,t=sg<0?'Y CROIENT':'N’Y CROIENT PAS';c.font=`${z}px ${TITRE}`;const l=c.measureText(t).width+z*1.1;c.globalAlpha=clamp((e+(ph==='bilan'?9:0)-.4)*2,0,1);c.fillStyle=sg<0?'#1f6237':'#8e1c12';c.beginPath();c.roundRect(x-l/2,y-z*1.75,l,z*1.4,z*.2);c.fill();ecrit(t,x,y-z*1.02,z,'#fff3d0');c.globalAlpha=1}for(const[p]of R){let o={al:la(p.id)?1:.4};const v=ma?.votes.get(p.id);
    if(ph==='dossier'&&p.dos)o.plus='✓';else if(ph==='vote'&&v)o.plus='✓';else if(ph==='sond1'&&so.rep.has(p.id)||ph==='sond2'&&so.dev.has(p.id))o.plus='✓';
    else if((ph==='bilan'||ph==='sond3'&&so.sonne)&&p.gain)o.plus='+'+p.gain;else if(ph==='verdict'&&v?.s){o.plus='×2';o.pc='#b3261c'}
    if(ph==='sond3'&&so.dev.has(p.id)&&!o.plus){o.plus=String(so.dev.get(p.id));o.pc='#6b5a3c'}
    if(ma&&p.id===ma.id)o.bord=OR;if((ph==='choixq'||ph==='reponse')&&p.id===ma.inter)o.bord='#4f8de0';if(ph==='bilan'&&v)o.bord=v.v===ma.v?'#2f8d4d':'#b3261c';
    const sa=T-p.react<.3&&ma?Math.sin((T-p.react)/.3*Math.PI)*p.e*.14:0;fiche(p,p.x,p.y-sa,p.e,o)}
  /* les réactions en direct montent au-dessus de celui qui réagit */
  bulles=bulles.filter(b=>T-b.t<1.5);for(const b of bulles){const p=J.get(b.id);if(!p||!p.e)continue;const q=(T-b.t)/1.5,z=k*.2,t=b.v>0?'MENSONGE !':'J’Y CROIS';c.globalAlpha=1-q*q;c.font=`${z}px ${TITRE}`;const l=c.measureText(t).width+z*.7,y=p.y-p.e*.72-q*k*.5;c.fillStyle=b.v>0?'#b3261c':'#2f7d45';c.beginPath();c.roundRect(p.x-l/2,y-z*.68,l,z*1.36,z*.2);c.fill();ecrit(t,p.x,y+z*.06,z,'#fff6dc');c.globalAlpha=1}}
/* la fiche de police du suspect, à gauche de la machine quand il y a la place */
function dossierSuspect(T){const p=ma&&J.get(ma.id),cote=W/2/k-4.55;if(!p||cote<1.9||!['appel','recit','choixq','reponse','vote'].includes(ph))return;const w=Math.min(2.5,cote*.93)*k,h=w*1.42,x=W/2-(4.55+cote/2)*k,q=ph==='appel'?clamp((T-t0)/.45,0,1):1,y=MACHINE.Y(-.3)+(1-(1-(1-q)**3))*-H;
  feuille(x,y,w,h,-.028,()=>{ecrit('SUSPECT N° '+ma.no,0,-h/2+w*.115,w*.15,'#8e1c12',w*.86);const eh=w*.72;c.drawImage(EMPREINTE.fait(p.c,300),-eh/1.28/2,-h/2+w*.2,eh/1.28,eh);ecrit(p.n,0,-h/2+w*1.03,w*.17,'#1c140c',w*.88,MACH);const z=w*.066;lignes(ma.signe,z,w*.86,MACH).slice(0,4).forEach((t,i)=>ecrit(t,0,-h/2+w*1.18+i*z*1.2,z,'#4a3a26',0,MACH))})}
function grandTampon(T){if(!ma||ma.ver===null)return;const etroit=W/2/k-4.55<1.55,e=ph==='verdict'?T-t0-REVELE:9,q=clamp(e/.16,0,1),t=ma.ver?'VÉRITÉ':'MENSONGE',w=Math.min((etroit?4.1:5.3)*k,W*.8)*(2.3-1.3*q),im=tampon(t,ma.ver?'#1f7a3d':'#b81f14');c.save();c.translate(W/2,MACHINE.Y(etroit?-1.5:-1.7));c.rotate(-.07);c.globalAlpha=.12+.86*q;const h=w*.3;c.fillStyle='rgba(244,233,204,.9)';c.beginPath();c.roundRect(-w/2,-h/2,w,h,w*.03);c.fill();c.drawImage(im,-w/2,-h/2,w,h);c.restore()}
function rapport(){/* la feuille de fin : classement, distinctions, gage */
  const y0=bandeau+s*.02,h=H-y0-(MUR?s*.02:s*.08),w=Math.min(W*.94,h*1.72),L=classe.slice(0,12),deux=w/h>1.25;
  feuille(W/2,y0+h/2,w,h,-.006,()=>{const g=-w/2+w*.045,lw=deux?w*.47:w*.91,n=Math.max(5,L.length),zone=deux?h*.82:h*.5,pas=Math.min(zone/n,h*.135);ecrit('RAPPORT FINAL',g,-h/2+h*.082,h*.095,'#8e1c12',lw,TITRE,'left');
    L.forEach((p,i)=>{const y=-h/2+h*.155+pas*(i+.5),z=pas*.5;if(!i){c.fillStyle='rgba(233,176,74,.42)';c.fillRect(g-w*.01,y-pas*.47,lw+w*.02,pas*.94)}ecrit(String(i+1),g+pas*.2,y+z*.06,z*1.15,'#8e1c12');const eh=pas*.86;c.drawImage(EMPREINTE.fait(p.c,150),g+pas*.5,y-eh/2,eh/1.28,eh);ecrit(p.n,g+pas*1.4,y+z*.05,z,'#1c140c',lw-pas*2.7,MACH,'left');ecrit(pl(p.pts,'point'),g+lw,y+z*.05,z*.86,'#1c140c',0,TITRE,'right')});
    const x=deux?w*.045:g,cw=deux?w*.41:w*.91;let y=deux?-h/2+h*.075:-h/2+h*.17+pas*n;const zz=h*(deux?.05:.03);for(const[t,q]of titres){ecrit(t,x,y,zz,'#6a543a',cw,TXT,'left');ecrit(q,x,y+zz*1.25,zz*1.5,'#1c140c',cw,MACH,'left');y+=zz*3.05}
    if(gage){const z=h*(deux?.054:.034),G=lignes(gage.n+' '+gage.x,z,cw*.9,TXT),gh=z*2.5+G.length*z*1.25+z*.6;y+=zz*.1;c.fillStyle='#8e1c12';c.beginPath();c.roundRect(x-cw*.02,y-zz*.6,cw*1.04,gh,h*.012);c.fill();ecrit('LE GAGE : '+gage.t.toUpperCase(),x+cw*.03,y+z*.75,z*1.45,'#ffe2a6',cw*.92,TITRE,'left');G.forEach((t,i)=>ecrit(t,x+cw*.03,y+z*(2.2+i*1.25),z,'#fff6e2',cw*.94,TXT,'left'))}})}
const sur=()=>`Suspect ${ma.no} sur ${ma.tot}`+(ma.dbl?'  ·  dernier passage, points doublés !':'');
function textes(T){const e=T-t0,r=fin-e,n=presents().length,j=ma&&nom(ma.id),S=ma&&SUJETS[ma.i].t;
  if(ph==='attente'){panneau({tit:'Le détecteur de mensonges',sous:depart?'On branche la machine…':n<MIN?(n?'Encore une personne, et la machine peut démarrer.':'Une histoire, un pouce sur le capteur, et la salle qui juge. Vrai ou faux ?'):`${n} suspects dans la salle. Touchez « On commence ! » sur un téléphone.`,...(depart?{t:depart-T,d:3}:{}),bas:'Scanne le code et avoue tout'});
    const cote=W/2/k-4.55;if(cote>1.5){const z=Math.min(s*.36,cote*k*1.25),x=W-z*.58-W*.022,y=bandeau+(H-bandeau)*.44;feuilleQr(x,y,z,.022);feuilleRegles(W-x,y,z*1.13,-.024)}else feuilleQr(W/2,bandeau+(H-bandeau-k*1.1)/2,Math.min(s*.42,(H-bandeau)*.5),.014)}
  else if(ph==='dossier'){const L=presents(),q=L.filter(p=>p.dos).length;panneau({sur:tours>1?`Tour ${tour} sur ${tours}`:'Tout le monde en même temps',tit:'Préparez votre histoire',sous:`Sur votre téléphone, choisissez un sujet, puis décidez en secret : vérité ou mensonge. ${q} sur ${L.length} ${q>1?'dossiers scellés':'dossier scellé'}.`,t:r,d:DOSSIER,bas:'Préparez votre histoire'})}
  else if(ph==='appel')panneau({sur:sur(),tit:j+', c’est à toi !',sous:'Pose le pouce sur le capteur de ton téléphone. Ton sujet : « '+S+' ».',bas:j+', c’est à toi !'});
  else if(ph==='recit')panneau({sur:sur()+'  ·  '+j+' raconte',tit:S,col:ma.perdu?ROUGE:OR,sous:ma.perdu?'Contact perdu ! '+j+', remets ton pouce sur le capteur.':'Les autres : réagissez en direct sur vos téléphones, l’aiguille vous écoute.',t:r,d:REG.recit,bas:j+' raconte'});
  else if(ph==='choixq')panneau({sur:sur()+'  ·  '+S,tit:nom(ma.inter)+' mène l’interrogatoire',sous:'Question piège '+(ma.qi+1)+' sur '+nbQ()+' : '+nom(ma.inter)+' choisit sur son téléphone…',t:r,d:CHOIXQ,bas:'Question piège'});
  else if(ph==='reponse')panneau({sur:nom(ma.inter)+' demande à '+j,tit:ma.q===-1?nom(ma.inter)+' pose sa propre question':'« '+QUESTIONS[ma.q]+' »',sous:j+', réponds tout de suite, sans réfléchir !',t:r,d:REPONSE,bas:j+', réponds !'});
  else if(ph==='vote'){const v=presents().filter(p=>p.id!==ma.id).length;panneau({sur:sur()+'  ·  '+S,tit:'Vérité ou mensonge ?',sous:`Votez sur vos téléphones. ${pl(ma.votes.size,'vote')} sur ${Math.max(v,ma.votes.size)}.`,t:r,d:VOTE,bas:'Vérité ou mensonge ?'})}
  else if(ph==='verdict'){const vu=e>=REVELE,q=[...ma.votes.values()].filter(x=>x.v).length;panneau(!vu?{sur:sur()+'  ·  '+j,tit:'La machine réfléchit…',sous:ma.votes.size?`${q} ${q>1?'y croient':'y croit'}, ${ma.votes.size-q} ${ma.votes.size-q>1?'n’y croient pas':'n’y croit pas'}.`:'Personne n’a voté. La machine est seule face à son destin.',bas:'La machine réfléchit…'}:{sur:sur()+'  ·  '+j,tit:ma.v?'C’était vrai !':'C’était un mensonge !',col:ma.v?VERT:ROUGE,sous:ma.rap})}
  else if(ph==='bilan')panneau({sur:ma.rap,tit:ma.v?'C’était vrai !':'C’était un mensonge !',col:ma.v?VERT:ROUGE,sous:ma.votes.size?(ma.faux?`${pl(ma.faux,'personne')} sur ${ma.votes.size} ${ma.faux>1?'se sont fait':'s’est fait'} avoir : ${pl(ma.g,'point')} pour ${j}.`:`Personne ne s’est fait avoir : aucun point pour ${j}.`)+(ma.v&&e>2?` ${j}, raconte la suite !`:''):'Aucun vote, aucun point.'});
  else if(ph==='sond1')panneau({sur:'La machine sonde toute la pièce  ·  réponse secrète',tit:SONDAGES[so.i],sous:`Répondez oui ou non sur votre téléphone, sans mentir. ${pl(so.rep.size,'réponse')} sur ${n}.`,t:r,d:SOND[0],bas:'Répondez en secret'});
  else if(ph==='sond2')panneau({sur:SONDAGES[so.i],tit:'Combien ont répondu oui ?',sous:`Devinez le nombre sur votre téléphone, de 0 à ${so.n}. Nombre exact : 2 points${so.n>=6?', à un près : 1 point':''}.`,t:r,d:SOND[1],bas:'Combien ont répondu oui ?'});
  else if(ph==='sond3')panneau(!so.sonne?{sur:SONDAGES[so.i],tit:'La machine compte…',sous:'Regardez vos voisins. Quelqu’un évite les regards.'}:{sur:SONDAGES[so.i],tit:so.oui?`${so.oui} sur ${so.n} ${so.oui>1?'ont avoué':'a avoué'} !`:'Personne n’a avoué !',col:VERT,sous:so.ex.length?'Bien vu : '+so.ex.join(', ')+'.':'Personne n’avait deviné. Vous vous connaissez mal.'});
  else if(ph==='podium'){const g=classe[0],eg=classe.filter(p=>p.pts===g?.pts);panneau({tit:eg.length>1?'Égalité : '+eg.slice(0,3).map(p=>p.n).join(', '):(g?.n||'')+' gagne la partie !',sous:'Touchez « On rejoue ! » sur un téléphone pour repartir aussitôt.',bas:'On rejoue ?'})}
  if(ph!=='attente'&&ph!=='podium'&&J.size<MAX){const z=s*.12,x=W-z*.58-s*.014,y=H-z*.68-(MUR?s*.012:s*.062);plaque(x,y,z*1.12,z*1.32,false);dessineQr(x,y-z*.08,z*.98);ecrit('ENTRER DANS LE JEU',x,y+z*.53,z*.135,OR,z)}}
/* ce que fait la machine à chaque instant */
let coeurT=0;
function humeur(T,dt){const E=MACHINE.E,e=T-t0,D=fin,p=ma&&J.get(ma.id);if(p){p.h+=((p.hb||0)-p.h)*(1-Math.exp(-dt*5));if(T-p.tp>1.5)p.hb*=.96}
  E.temps=D?clamp(1-e/D,0,1):1;E.course=0;E.clig=0;E.secoue=0;E.fumee=0;E.vitesse=1;E.tempete=0;E.sombre=0;E.rouge=0;E.vert=0;E.salle=salle;E.main=p?p.h:0;let ron=.5,gr=.3;const derive=Math.sin(T*.63)*.22+Math.sin(T*.27+1)*.18;
  if(ph==='attente'||ph==='podium'){E.cible=Math.sin(T*.7)*.7;E.agit=.07;E.pouls=62;E.course=5;E.vitesse=.4;ron=.25;gr=.1}
  else if(ph==='dossier'){E.cible=derive*1.6;E.agit=.08;E.pouls=68;E.vitesse=.6;gr=.15}
  else if(ph==='appel'){E.cible=0;E.agit=.05;E.pouls=70+e*2;E.sombre=.62;E.course=9}
  else if(['recit','choixq','reponse'].includes(ph)){const h=p?p.h:0;E.cible=clamp(salle*.72+derive*(.6+h),-.96,.96);E.agit=.09+h*.62+(ph==='reponse'?.08:0);E.pouls=74+h*52+Math.abs(salle)*16+(ph==='recit'?10*e/D:14);E.sombre=.3;if(ma.perdu){E.clig=22;E.agit+=.3}gr=.35+E.agit;ron=.7}
  else if(ph==='vote'){E.cible=derive;E.agit=.12;E.pouls=92;E.sombre=.42}
  else if(ph==='verdict'){const q=clamp(e/(REVELE-1.4),0,1);E.sombre=.85;if(e<REVELE-1.4){/* l'aiguille s'affole, de plus en plus vite */const f=2.2+q*9;ma.phi=(ma.phi||0)+dt*f;E.cible=Math.sin(ma.phi)*(.35+.62*q)+Math.sin(ma.phi*2.7)*.2*q;E.agit=.1+q*.75;E.pouls=96+q*62;E.course=6+q*22;E.clig=5+q*26;E.secoue=q*q*1.1;E.fumee=q>.45?q:0;E.vitesse=1+q*1.6;E.tempete=q;gr=.6+q;ron=1}
    else if(e<REVELE){/* puis elle hésite d'un côté, tout près de se poser */E.cible=ma.feinte*(.5+.12*Math.sin(T*2.2));E.agit=.03;E.pouls=58;E.vitesse=.5;E.fumee=.4;gr=.1;ron=.2}
    else{const v=ma.v;E.cible=v?-.93:.98;E.agit=.015;E.pouls=v?70:158;E[v?'vert':'rouge']=1;E.sombre=.3;E.secoue=Math.max(0,1-(e-REVELE)/.5)*1.4;if(!v){E.fumee=.9;E.rouge=.75+.25*Math.sin(T*11)}E.course=v?0:12;gr=.4}}
  else if(ph==='bilan'){E.cible=ma.v?-.93:.97;E.agit=.015;E.pouls=ma.v?68:110;E[ma.v?'vert':'rouge']=clamp(1-(e-1)/3,.42,1);E.fumee=ma.v?0:.25}
  else if(ph==='sond1'){E.cible=derive*2;E.agit=.12;E.pouls=80}
  else if(ph==='sond2'){E.cible=-1+2*((T*.55)%2>1?2-(T*.55)%2:(T*.55)%2);E.agit=.02;E.pouls=84}
  else if(ph==='sond3'){if(!so.sonne){const q=clamp(e/2.8,0,1);E.cible=Math.sin(T*(6+q*12))*(.95-.5*q);E.agit=.3;E.pouls=120;E.course=16;E.secoue=q*.4;E.sombre=.6}else{E.cible=-1+2*so.oui/so.n;E.agit=.008;E.pouls=70;E.vert=.5}}
  SONS.regle(ron,gr)}
MACHINE.surBattement=b=>{if(ph==='verdict'&&now()-t0<REVELE||ph==='appel')SONS.coeur(ph==='appel'?.35:.9);else if(ph==='recit'||ph==='reponse')SONS.coeur(.16+(b-70)/260)};

/* ---------- boucle ---------- */
let der=performance.now()/1000;
function image(){const t=performance.now()/1000,dt=clamp(t-der,.001,.05);der=t;const T=now();humeur(T,dt);c.clearRect(0,0,W,H);MACHINE.dessine(c,T,dt);
  dossierSuspect(T);if(ph!=='attente'&&ph!=='podium')fiches(T,dt);if(ph==='verdict'||ph==='bilan')grandTampon(T);textes(T);if(ph==='attente')fiches(T,dt);if(ph==='podium')rapport()}
let manuel=false;function boucle(){if(!manuel)image();requestAnimationFrame(boucle)}
setInterval(tick,100);

/* ---------- boutons ---------- */
let repos=0;const calme=()=>{document.body.classList.remove('calme');clearTimeout(repos);repos=setTimeout(()=>{if($('panneau').hidden)document.body.classList.add('calme')},3500)};for(const e of['mousemove','pointerdown','keydown'])addEventListener(e,calme);calme();
addEventListener('pointerdown',()=>SONS.ouvre());addEventListener('keydown',()=>SONS.ouvre());
$('plein').onclick=()=>{SONS.ouvre();if(REG.musique&&['attente','dossier','bilan','podium'].includes(ph))SONS.musique(true);if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});calme()};
$('suite').onclick=()=>passe();$('reglages').onclick=()=>{$('panneau').hidden=false;coche()};$('ferme').onclick=()=>{$('panneau').hidden=true;calme()};
const coche=()=>{for(const d of document.querySelectorAll('.choix'))for(const b of d.children)b.setAttribute('aria-pressed',String(REG[d.dataset.k]===+b.dataset.v))};
for(const d of document.querySelectorAll('.choix'))d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;REG[d.dataset.k]=+b.dataset.v;ls('me_reg',JSON.stringify(REG));coche();if(d.dataset.k==='musique')SONS.musique(!!REG.musique&&['attente','dossier','bilan','podium'].includes(ph))});
$('zero').onclick=()=>{code=gen();ls('me_code',code);for(const p of J.values())fermeDirect(p);J.clear();qrU='';accueil();relais();$('panneau').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panneau').hidden)$('ferme').click();/* touche commune de Geogame ; lib/app.js la branche lui-même dès qu'il connaît GEOGAME */if(!window.GEOGAME&&e.key==='ArrowRight'&&$('panneau').hidden&&!e.target.closest?.('input,button')){e.preventDefault();passe()}});
const geogame=()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>$('panneau').hidden,suite:passe,nom:nomPasse})};geogame();addEventListener('load',geogame,{once:true});
window.__ecran={J,REG,ACTIONS,passe,image,recoit,scelle,donne,avance:d=>{saut+=d},manuel:v=>{manuel=v},get ph(){return ph},get e(){return now()-t0},get ma(){return ma},get so(){return so},get classe(){return classe},get gage(){return gage},get ordre(){return ordre},get code(){return code},get salle(){return salle},get tours(){return[tour,tours]}};
taille();relais();boucle();MACHINE.vide();Promise.all(['Bebas Neue','Special Elite','Barlow Semi'].map(f=>document.fonts.load('20px "'+f+'"'))).then(()=>MACHINE.refait(),()=>{});
}
