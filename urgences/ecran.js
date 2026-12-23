/* Les urgences : le déroulé de la partie, sur l'écran projeté au sol, ou au mur et sur une télé (MUR : pas de rappel retourné).
   Un patient géant passe au scanner : ses maux sont des expressions prises au pied de la lettre (un chat dans la gorge, des fourmis dans les jambes…).
   À chaque patient, un joueur est le chirurgien (deux à partir de 6 joueurs, trois à partir de 10) : son téléphone lui dit quel instrument réclamer,
   il le crie, et celui qui l'a sur son plateau le touche pour le passer. Le chirurgien fait alors son geste, puis réclame le suivant.
   Le cœur du patient faiblit à chaque seconde et à chaque mauvais instrument : à zéro, arrêt cardiaque, et tout le monde au défibrillateur.
   Quatre patients par garde, une complication à chacun. Tout tourne seul, sans personne à l'ordinateur ; on peut arriver ou partir en cours de partie. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,PI=Math.PI,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const melange=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
const now=()=>performance.now()/1000,I=URG.I;
const BC='"Barlow Condensed","Arial Narrow",Impact,sans-serif',BA='Barlow,"Arial Narrow",system-ui,sans-serif',EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const TEAL='#3ddbc9',ECGV='#62ff9c',ROUGE='#ff5a4c',AMBRE='#ffb53d',CLAIR='#eaf6ff',INTRUS='#ffeeb8';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('ur_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('ur_code',code)}
/* ---------- réglages ---------- */
const NMAX=12,NPAT=4,BRIEF1=18,BRIEF=11,BILAN=7,PERDU=24,FIN=18;
const NMAUX=[3,4,4,5];           // maux par patient (avec un seul chirurgien)
const USURE=[.6,.8,.95,1.1];     // ce que le cœur perd par seconde, en %, selon le patient (un peu moins après chaque arrêt, 6 s de répit après un choc)
const RELANCE=[60,50,42,36];     // où repart le cœur après le 1er, 2e, 3e… choc réussi
const GAIN_PAS=2,GAIN_MAL=5,COUT_FAUX=7,COUT_LENT=4,COUT_REVEIL=15;
const TGESTE=11;                 // secondes laissées au chirurgien pour faire son geste
const INDICE1=8,INDICE2=13;      // après tant de secondes, l'écran dit chez qui est l'instrument, puis il clignote sur son téléphone
const TOL=.42;                   // choc : écart toléré, en secondes
const REGL=[['Tranquille',.72],['Normal',1],['Infernal',1.3]];let regl=clamp(+(ls('ur_regl')??1)|0,0,2);
/* réveil : [annonce, bercer, résultat] ; arrêt : [annonce, charge, compte à rebours, résultat] */
const DUR={reveil:[4.5,10,4],arret:[3.2,10,3.6,4.2],eternue:3};

/* ---------- joueurs ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,relaisOk=-1,complet=false;
const G={pat:0,H:100,maux:[],chir:[],comp:null,comps:[],noms:[],nomPat:'',evts:[],ev:null,nArr:0,arrets:0,nk:0,nPas:0,totPas:1,journal:null,vus:new Set(),record:+(ls('ur_record')||0),nouveauRecord:false,gage:null,victime:null,gagne:false,sauves:0,bat:0,vide:0,sortis:[],tJeu:0,repit:0,choc:0,flash:0,secousse:0,hate:0,rejoue:false,yT:0,tAl:0};
const actifs=()=>[...J.values()];
function nouveau(id,n){return{id,n,c:0,cd:-1,vu:now(),arr:now(),cl:null,ack:0,amp:0,av:0,roc:0,rv:0,cap:0,role:'',pan:[],pv:0,pret:false,bloque:0,fb:0,ft:'',fx:'',ind:'',envoye:0,passes:0,faux:0,soins:0,ops:0,gp:0,choc:null,tapeV:0,berce:0,derId:'',derT:0}}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Interne';
function couleurLibre(c,id){const prises=new Set(actifs().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
const enGarde=()=>ph==='brief'||ph==='jeu'||ph==='bilan';
const nbChir=n=>n>=10?3:n>=6?2:1;
const nomDe=id=>{const p=J.get(id);return p?p.n:'?'};
const docteurs=()=>{const L=G.chir.map(c=>'Dr '+nomDe(c.p));return L.length>1?L.slice(0,-1).join(', ')+' et '+L[L.length-1]:L[0]||''};
/* ceux qui tiennent un plateau : les assistants ; s'il n'y en a pas (joueur seul), le chirurgien lui-même */
const porteurs=()=>{const A=actifs().filter(p=>p.role==='a');return A.length?A:actifs().filter(p=>p.role==='c')};
const tailleP=n=>n<=1?(J.size<=1?8:10):n===2?8:6;
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){complet=true;cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'att',ti:'Le bloc est complet',tx:'Douze soignants au plus. Tu entreras dès qu’une place se libère.'}),{qos:0});return}
    p=nouveau(m.id,nettoieNom(m.n));p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);SONS.touche(J.size);
    if(ph==='attente'&&departA&&departA-T<8)departA=T+8;
    if(enGarde()){p.role='a';releve();ajuste();tous()}}
  if(cl)p.cl=cl;p.vu=T;if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}if(typeof m.n==='string')p.n=nettoieNom(m.n);
  p.cap=m.cap|0;p.amp=clamp(+m.a||0,0,1);p.roc=clamp(+m.b||0,0,1);p.gp=clamp(+m.gp||0,0,1);let change=false;
  if(Array.isArray(m.x))for(const x of m.x.slice(0,14)){if(!Array.isArray(x)||!(x[0]>p.ack))continue;p.ack=x[0];change=true;const a=x[2],b=x[3];
    if(a==='P')p.pret=true;else if(a==='I')tend(p,String(b),T);else if(a==='G')opere(p,+b,T);else if(a==='T')p.tapeV=Math.min(1,p.tapeV+.3);else if(a==='B')p.berce=T;
    else if(a==='K'){const e=G.ev;if(e&&e.type==='arret'&&e.e===2&&p.choc===null)p.choc=clamp(+b||0,-9,9)}}
  if(change||T-p.envoye>.7)envoie(p)}
/* ce que voit un téléphone */
function demande(c,T){if(!c)return null;if(c.etat==='fini')return{fini:1};if(c.mal<0||c.etat==='vide'||c.etat==='bravo'||T<c.t0&&c.etat==='dem')return{pause:1,ok:c.etat==='bravo'?1:0};
  const m=G.maux[c.mal],s=m.d.pas[m.pas];if(!s)return{pause:1};return{k:c.k,i:s[0],st:c.etat==='geste'?'g':'d',pq:s[1],mal:m.d.nom,ic:m.d.ic,n:m.pas+1}}
function envoie(p){if(!p.cl||!p.cl.connected)return;const T=p.envoye=now(),n=J.size,m={ph:'att',e:+T.toFixed(2),ack:p.ack,co:p.c,fb:p.fb,ft:p.ft,fx:p.fx,h:Math.round(G.H)};
  const role=()=>{m.ro=p.role;m.cx=G.comp||'';m.doc=docteurs();m.seul=n<2?1:0;m.pan=p.pan;m.pv=p.pv;m.pa=G.pat+1;m.nom=G.nomPat};
  if(ph==='attente'){m.ti='Bienvenue au bloc, '+p.n+' !';m.tx=departA?'Première opération dans '+Math.max(1,Math.ceil(departA-T))+' s.':'L’opération va commencer.';m.np=n;m.pr=p.pret?1:0;m.npr=actifs().filter(q=>q.pret).length}
  else if(enGarde()&&!p.role){m.ti='Tu entres au bloc';m.tx='Un instant…'}
  else if(ph==='brief'){m.ph='brief';role();m.r=+Math.max(0,(G.pat||G.rejoue?BRIEF:BRIEF1)-(T-t0)).toFixed(1);m.pr=p.pret?1:0}
  else if(ph==='jeu'&&G.ev){const e=G.ev,D=DUR[e.type];m.ph='ev';m.ev={t:e.type,e:e.e,j:+e.j.toFixed(2),ok:e.ok?1:0,es:e.essai,fin:e.fini?1:0,n:e.n,N:e.N,ch:e.tire?1:0,
      r:+Math.max(0,e.type==='eternue'?0:(e.type==='arret'&&e.e===2?D[2]:D[Math.min(e.e,D.length-1)])-(T-e.t0)).toFixed(2),moi:p.choc===null?0:Math.abs(p.choc)<=TOL?1:p.choc<0?2:3}}
  else if(ph==='jeu'){m.ph='jeu';role();m.bl=+Math.max(0,p.bloque-T).toFixed(1);m.ind=p.ind;if(p.role==='c')m.req=demande(G.chir.find(c=>c.p===p.id),T)}
  else if(ph==='bilan'){m.ti='Patient sauvé !';m.tx=G.pat+1<NPAT?'Le suivant arrive : les rôles vont changer.':'C’était le dernier de la garde.'}
  else if(ph==='perdu'){m.ti='Le cœur a lâché';m.tx=G.victime===p?'Regarde la grande image : tu as un gage.':'Regarde la grande image : il y a un gage.'}
  else{m.ti=G.gagne?'Garde terminée !':'Fin de la garde';m.tx='Instruments passés : '+p.passes+'. Mauvais instruments : '+p.faux+'. Maux soignés au bistouri : '+p.soins+'. Garde cette page ouverte, ça repart tout seul.'}
  p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const tous=()=>{for(const p of J.values())envoie(p)};
const signale=(p,t,x='')=>{p.fb++;p.ft=t;p.fx=x;envoie(p)};
const dit=(x,col=CLAIR,p=null)=>{G.journal={x,col,t:now(),c:p?p.c:-1}};

/* ---------- rôles, plateaux ---------- */
function roles(){const L=actifs().sort((a,b)=>a.ops-b.ops||a.arr-b.arr),nc=nbChir(L.length);for(const p of L){p.role='a';p.pan=[];p.pv++;p.pret=false;p.bloque=0;p.ind=''}
  G.chir=L.slice(0,nc).map(p=>{p.role='c';p.ops++;return{p:p.id,mal:-1,etat:'vide',t0:0,k:0,tDem:0}})}
const instDe=c=>{const m=G.maux[c.mal];return m&&m.d.pas[m.pas]?m.d.pas[m.pas][0]:''};
/* les instruments encore utiles, les plus pressés d'abord */
function besoins(){const L=[],aj=m=>{for(let i=m.pas;i<m.d.pas.length;i++){const id=m.d.pas[i][0];if(!L.includes(id))L.push(id)}};for(const m of G.maux)if(m.etat==='cours')aj(m);for(const m of G.maux)if(m.etat==='att')aj(m);return L}
function distribue(){const P=porteurs();if(!P.length)return;const K=tailleP(P.length);for(const p of P){p.pan=[];p.pv++}
  const B=besoins().slice(0,P.length*K),reste=melange(URG.IDS.filter(i=>!B.includes(i))),tout=melange(B.concat(reste.slice(0,P.length*K-B.length)));tout.forEach((id,i)=>P[i%P.length].pan.push(id))}
/* après une arrivée, un départ ou un mal soigné : chaque plateau a sa taille, et tout instrument utile est chez quelqu'un */
function ajuste(){const P=porteurs(),K=tailleP(P.length);for(const p of J.values())if(!P.includes(p)&&p.pan.length){p.pan=[];p.pv++}if(!P.length)return;
  const B=besoins(),utile=new Set(B),pris=new Set();for(const p of P){p.pan=p.pan.filter(id=>!pris.has(id)&&I[id]);for(const id of p.pan)pris.add(id)}
  for(const p of P){while(p.pan.length>K){let i=p.pan.findIndex(id=>!utile.has(id));if(i<0)i=p.pan.length-1;pris.delete(p.pan[i]);p.pan.splice(i,1);p.pv++}
    while(p.pan.length<K){const L=URG.IDS.filter(i=>!pris.has(i));if(!L.length)break;const id=hasard(L);p.pan.push(id);pris.add(id);p.pv++}}
  const charge=p=>p.pan.filter(x=>utile.has(x)).length;
  for(const id of B){if(pris.has(id))continue;const C=[];for(const p of P)p.pan.forEach((x,i)=>{if(!utile.has(x))C.push([p,i])});if(!C.length)break;
    C.sort((a,b)=>charge(a[0])-charge(b[0])||Math.random()-.5);const[p,i]=C[0];pris.delete(p.pan[i]);p.pan[i]=id;pris.add(id);p.pv++}}
/* le patient éternue ou gigote : tous les instruments changent de plateau */
function valse(){const P=porteurs();G.secousse=now();if(P.length<2){for(const p of P){p.pan=melange(p.pan);p.pv++}}else{const tout=melange(P.flatMap(p=>p.pan));P.forEach(p=>{p.pan=[];p.pv++});tout.forEach((id,i)=>P[i%P.length].pan.push(id))}ajuste()}

/* ---------- l'opération ---------- */
function coeur(d,discret){G.H=clamp(G.H+d,0,100);if(d<0&&!discret)G.choc=now()}
/* un assistant touche un instrument de son plateau */
function tend(p,id,T){if(ph!=='jeu'||G.ev||T<p.bloque||!p.pan.includes(id)||!I[id])return;const c=G.chir.find(c=>c.etat==='dem'&&T>=c.t0&&instDe(c)===id);
  if(c){const q=J.get(c.p);c.etat='geste';c.t0=T;if(q)q.gp=0;p.passes++;p.derId=id;p.derT=T;if(q&&q!==p){dit(p.n+' passe '+I[id].nom+' à Dr '+q.n,CLAIR,p);signale(q,'recu',id)}signale(p,'ok',id);SONS.passe();tous()}
  /* un deuxième appui sur l'instrument qu'on vient de passer n'est pas une erreur */
  else if(p.derId===id&&T-p.derT<2.5||G.chir.some(c=>c.etat==='geste'&&instDe(c)===id))return;
  else{p.faux++;p.bloque=T+1.6;coeur(-COUT_FAUX);dit(p.n+' tend '+I[id].nom+'. Personne n’en veut !',ROUGE,p);signale(p,'faux',id);SONS.faux()}}
/* le chirurgien a fini son geste */
function opere(p,k,T){const c=G.chir.find(c=>c.p===p.id);if(ph!=='jeu'||G.ev||!c||c.etat!=='geste'||c.k!==k)return;pasFait(c,T,false)}
function pasFait(c,T,lent){const m=G.maux[c.mal],q=J.get(c.p);m.pas++;G.nPas++;coeur(lent?-COUT_LENT:GAIN_PAS);SONS.geste();
  if(m.pas>=m.d.pas.length){m.etat='ok';m.tOk=T;coeur(GAIN_MAL);if(q){q.soins++;signale(q,'gueri')}dit(m.d.fin,ECGV);SONS.gueri();G.sortis.push({ic:m.d.ic,t:T});c.etat='bravo';c.t0=T;ajuste()}
  else{c.etat='dem';c.k=++G.nk;c.t0=c.tDem=T+.35}tous()}
function depart(p){J.delete(p.id);const i=G.chir.findIndex(c=>c.p===p.id);
  if(i>=0){const c=G.chir[i],m=G.maux[c.mal];if(m&&m.etat==='cours'){m.etat='att';m.chir=null}G.chir.splice(i,1);
    releve()}
  if(enGarde())ajuste();tous()}
/* plus de chirurgien (il est parti, ou tout le monde était sorti) : celui qui a le moins opéré prend le bistouri */
function releve(){if(G.chir.length||!J.size||!enGarde())return;const q=actifs().sort((a,b)=>a.ops-b.ops||a.arr-b.arr)[0];q.role='c';q.ops++;q.pv++;G.chir.push({p:q.id,mal:-1,etat:'vide',t0:now()+1,k:0,tDem:0});dit('Dr '+q.n+' prend le bistouri',TEAL)}

/* ---------- déroulé ---------- */
function phase(n){ph=n;t0=now();tous()}
function garde(){const dec=new Date().getMonth()===11&&new Date().getDate()<=25;G.sauves=0;G.arrets=0;G.gagne=false;G.nouveauRecord=false;G.gage=null;G.victime=null;
  G.noms=melange(URG.PATIENTS).slice(0,NPAT);if(dec)G.noms[NPAT-1]='le Père Noël';G.comps=[null].concat(melange(Object.keys(URG.COMPLICATIONS))).slice(0,NPAT);
  for(const p of J.values()){p.passes=p.faux=p.soins=0}patient(0)}
function patient(i){const T=now();G.pat=i;G.H=100;G.nArr=0;G.repit=0;G.ev=null;G.nPas=0;G.sortis=[];G.hate=0;G.comp=G.comps[i];if(G.comp==='muet'&&J.size<2)G.comp=Object.keys(URG.COMPLICATIONS).find(k=>!G.comps.includes(k))||'illisible';G.nomPat=G.noms[i];G.journal=null;roles();
  const nb=Math.min(URG.ZONES.length,NMAUX[i]+(G.chir.length-1)*3),zones=new Set(),choix=[],pool=melange(URG.MAUX.filter(m=>!G.vus.has(m.id))).concat(melange(URG.MAUX.filter(m=>G.vus.has(m.id))));
  for(const m of pool){if(choix.length>=nb)break;if(zones.has(m.z))continue;zones.add(m.z);choix.push(m)}if(G.vus.size>URG.MAUX.length-8)G.vus.clear();for(const m of choix)G.vus.add(m.id);
  G.maux=choix.map((d,k)=>({d,etat:'att',pas:0,chir:null,tOk:0,ta:T+1.4+k*1.2}));G.totPas=G.maux.reduce((s,m)=>s+m.d.pas.length,0);
  G.evts=[];if(i>=1)G.evts.push({type:'reveil',a:rnd(.36,.62)});if(G.comp==='eternue')G.evts.push({type:'eternue',a:.27},{type:'eternue',a:.74});G.evts.sort((a,b)=>a.a-b.a);
  distribue();SONS.annonce();phase('brief')}
function demarre(){const T=now();G.chir.forEach((c,i)=>{c.t0=T+.9+i*.7});G.tJeu=T;for(const m of G.maux)m.ta=Math.min(m.ta,T);phase('jeu')}
function sauve(){G.sauves++;G.ev=null;SONS.sauve();phase('bilan')}
function perdu(){G.ev=null;SONS.plat(false);SONS.charge(0);SONS.perdu();const L=actifs().filter(p=>p.faux>0).sort((a,b)=>b.faux-a.faux||Math.random()-.5);G.victime=L[0]||null;
  let g;do g=hasard(URG.GAGES);while(URG.GAGES.length>1&&g===G.gage);G.gage=g;if(G.sauves>G.record){G.record=G.sauves;ls('ur_record',G.record);G.nouveauRecord=true}G.rejoue=true;phase('perdu')}
function victoire(){G.gagne=true;G.nouveauRecord=G.record<NPAT;G.record=NPAT;ls('ur_record',NPAT);G.rejoue=true;SONS.victoire();confettis();phase('fin')}
function accueil(){G.ev=null;G.maux=[];G.chir=[];SONS.plat(false);SONS.charge(0);for(const p of J.values()){p.pan=[];p.role='';p.pret=false}departA=J.size?now()+8:0;phase('attente')}
/* les événements pour toute l'équipe */
function lance(type,T){const e=G.ev={type,e:type==='eternue'?1:0,t0:T,j:type==='reveil'?.25:0,ok:false,essai:0,fini:false,n:0,N:0,niv:0,doux:0,fort:0,tic:0,tire:false,note:0,ni:0};
  for(const p of J.values()){p.choc=null;p.tapeV=0;p.ind=''}
  if(type==='eternue'){valse();SONS.atchoum()}else if(type==='reveil')SONS.reveil();else{G.arrets++;SONS.plat(true);dit('Arrêt cardiaque !',ROUGE)}tous()}
const etape=(e,n,T)=>{e.e=n;e.t0=T;tous()};
function rateChoc(e,T,ok,n){e.ok=false;e.n=ok;e.N=n;e.fini=e.essai>=1;SONS.faux();etape(e,3,T)}
function tickEv(T,dt){const e=G.ev,L=actifs(),n=L.length||1;for(const c of G.chir){c.t0+=dt;c.tDem+=dt}for(const p of L)p.bloque+=dt;
  if(e.type==='eternue'){if(T-e.t0>DUR.eternue){G.ev=null;tous()}}
  else if(e.type==='reveil'){const D=DUR.reveil;
    if(e.e===0){if(T-e.t0>D[0])etape(e,1,T)}
    else if(e.e===1){let doux=0,fort=0;for(const p of L){const b=Math.max(p.rv,T-p.berce<.7?.4:0);if(p.av>.5)fort++;else if(b>.1&&b<.88)doux++}e.doux=doux;e.fort=fort;
      e.j=clamp(e.j+dt*(.24*doux/n-.45*fort/n-.03),0,1);e.note-=dt;if(e.note<=0)e.note=SONS.berceuse(e.ni++)||.3;
      if(e.j>=1){e.ok=true;SONS.dodo();etape(e,2,T)}else if(T-e.t0>D[1]){e.ok=false;coeur(-COUT_REVEIL);valse();SONS.faux();etape(e,2,T)}}
    else if(T-e.t0>D[2]){G.ev=null;tous()}}
  else{const D=DUR.arret;
    if(e.e===0){if(T-e.t0>D[0])etape(e,1,T)}
    else if(e.e===1){let s=0;for(const p of L)s+=Math.max(p.av,p.tapeV);e.niv=s/n;e.j=Math.min(1,e.j+dt*e.niv*.6);SONS.charge(e.j);
      if(e.j>=1){for(const p of L)p.choc=null;e.tic=0;e.tire=false;etape(e,2,T)}else if(T-e.t0>D[1]){SONS.charge(0);rateChoc(e,T,0,n)}}
    else if(e.e===2){const r=D[2]-(T-e.t0),s=Math.ceil(r);if(s!==e.tic&&s>0&&s<=3){e.tic=s;SONS.tic(false)}
      if(r<=0&&!e.tire){e.tire=true;SONS.charge(0);SONS.choc();G.flash=T}
      if(r<=-.9){const ok=L.filter(p=>p.choc!==null&&Math.abs(p.choc)<=TOL).length,faut=Math.max(1,Math.ceil(n*.6));
        if(ok>=faut){e.ok=true;e.n=ok;e.N=n;G.H=RELANCE[Math.min(G.nArr,RELANCE.length-1)];G.nArr++;SONS.plat(false);SONS.repart();etape(e,3,T)}else rateChoc(e,T,ok,n)}}
    else if(T-e.t0>D[3]){if(e.ok){G.ev=null;G.repit=T+6;tous()}else if(e.fini)perdu();else{e.essai=1;e.j=.35;e.tire=false;for(const p of L)p.choc=null;etape(e,1,T)}}}}
/* le tracé du moniteur : une ligne qui s'écrit de gauche à droite, comme sur un vrai */
const ECG={N:420,buf:new Float32Array(420),tete:0,p:0,acc:0,bpm:66,plat:false};
const gs=(x,m,s)=>Math.exp(-((x-m)*(x-m))/(2*s*s));
const onde=p=>.11*gs(p,.17,.03)-.13*gs(p,.315,.011)+gs(p,.345,.013)-.24*gs(p,.375,.013)+.25*gs(p,.6,.055);
function battements(dt,T){const e=G.ev,plat=ph==='perdu'||!!(e&&e.type==='arret'&&!(e.e===3&&e.ok));ECG.plat=plat;
  const cible=ph==='jeu'?70+.8*(100-G.H)+(e&&e.type==='reveil'&&e.e===1?12*(1-e.j):0):ph==='bilan'?72:64;ECG.bpm+=(cible-ECG.bpm)*Math.min(1,dt*1.5);ECG.acc+=dt*105;
  while(ECG.acc>=1){ECG.acc--;const av=ECG.p;ECG.p+=ECG.bpm/60/105;if(!plat&&av<.345&&ECG.p>=.345){G.bat=T;if(ph==='jeu')SONS.bip(clamp(G.H/100,0,1))}if(ECG.p>=1)ECG.p-=1;ECG.buf[ECG.tete]=plat?(Math.random()-.5)*.03:onde(ECG.p)+(Math.random()-.5)*.02;ECG.tete=(ECG.tete+1)%ECG.N}
  if(ph==='jeu'&&!e&&G.H<25){G.tAl-=dt;if(G.tAl<=0){G.tAl=1.7;SONS.alarme()}}}
let derTic=-1;
function tick(dt){const T=now();for(const p of actifs()){const la=T-p.vu<1.3;p.av+=((la?p.amp:0)-p.av)*Math.min(1,dt*12);p.rv+=((la?p.roc:0)-p.rv)*Math.min(1,dt*8);p.tapeV=Math.max(0,p.tapeV-dt*1.1);if(T-p.vu>8)depart(p)}complet=J.size>=NMAX;
  if(!J.size&&ph!=='attente'&&!window.__banc){if(!G.vide)G.vide=T;if(T-G.vide>15){G.vide=0;accueil()}}else G.vide=0;
  if(ph==='attente'){const L=actifs(),n=L.length;if(!n)departA=0;else{if(!departA)departA=T+(n>1?25:40);if(n>1&&departA-T>30)departA=T+30;if(n>1&&L.every(p=>p.pret)&&departA-T>3)departA=T+3;
      const r=Math.ceil(departA-T);if(r!==derTic&&r<=5&&r>0){derTic=r;SONS.tic(r===1)}if(T>=departA)garde()}}
  else if(ph==='brief'){const L=actifs();if(!G.hate&&L.length&&T-t0>4&&L.every(p=>p.pret))G.hate=T;if(T-t0>(G.pat||G.rejoue?BRIEF:BRIEF1)||G.hate&&T-G.hate>1.5)demarre()}
  else if(ph==='jeu'){if(G.ev)tickEv(T,dt);else jeu(T,dt)}
  else if(ph==='bilan'){if(T-t0>BILAN){if(G.pat+1<NPAT)patient(G.pat+1);else victoire()}}
  else if(ph==='perdu'){if(T-t0>PERDU)phase('fin')}
  else if(ph==='fin'){if(T-t0>FIN)accueil()}
  battements(dt,T)}
function jeu(T,dt){if(T-G.tJeu>2&&T>G.repit)coeur(-USURE[G.pat]*REGL[regl][1]*(1+.45*(G.chir.length-1))*Math.pow(.85,G.nArr)*dt,true);
  const ind=new Map();
  for(const c of G.chir){
    if(c.etat==='vide'||c.etat==='fini'){if(T<c.t0)continue;const i=G.maux.findIndex(m=>m.etat==='att');
      if(i>=0){const m=G.maux[i];m.etat='cours';m.chir=c.p;c.mal=i;c.etat='dem';c.k=++G.nk;c.t0=c.tDem=T;ajuste();tous()}else if(c.etat!=='fini'){c.etat='fini';c.mal=-1;const q=J.get(c.p);if(q)envoie(q)}}
    else if(c.etat==='bravo'){if(T-c.t0>1.7){c.etat='vide';c.mal=-1;c.t0=T}}
    else if(c.etat==='geste'){if(T-c.t0>TGESTE){dit('Dr '+nomDe(c.p)+' a la main qui tremble…',AMBRE);pasFait(c,T,true)}}
    else if(c.etat==='dem'){const id=instDe(c),q=porteurs().find(p=>p.pan.includes(id));if(!q)ajuste();else if(T-c.tDem-(G.comp==='muet'?6:0)>INDICE2)ind.set(q,id)}}
  for(const p of J.values()){const x=ind.get(p)||'';if(x!==p.ind){p.ind=x;envoie(p)}}
  if(G.evts.length&&G.nPas/G.totPas>=G.evts[0].a&&!G.chir.some(c=>c.etat==='geste'))lance(G.evts.shift().type,T);
  else if(G.H<=0)lance('arret',T);
  else if(G.maux.length&&G.maux.every(m=>m.etat==='ok')&&G.chir.every(c=>c.etat!=='bravo'||T-c.t0>1.4))sauve()}
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}

/* ---------- dessin : outils ---------- */
const hud=$('hud'),c=hud.getContext('2d');let qrUrl=null,qrCv=null;
function taille(){hud.width=innerWidth;hud.height=innerHeight;G.yT=0}addEventListener('resize',taille);
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=n*k;const x=qrCv.getContext('2d');x.fillStyle='#04141a';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k);return qrCv}
function ecrit(s,x,y,z,col,max,f=BC,al='center'){const g=f===BC?'700 ':'600 ';c.font=g+z+'px '+f;if(max){const w=c.measureText(s).width;if(w>max){z*=max/w;c.font=g+z+'px '+f}}c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y);return z}
/* coupe un texte en lignes de largeur voisine, à la mesure du panneau */
function coupe(s,max,z){c.font='600 '+z+'px '+BA;s=String(s);const lg=x=>c.measureText(x).width,tot=lg(s),nb=Math.ceil(tot/max),cible=Math.min(max,tot/nb*1.12),L=[];let l='';
  /* une ligne de mentions séparées par des points médians : on coupe entre deux mentions, jamais au milieu */
  if(tot>max&&s.includes('   ·   ')){const R=[];for(const m of s.split('   ·   ')){const e=l?l+'   ·   '+m:m;if(l&&lg(e)>max){R.push(l);l=m}else l=e}if(l)R.push(l);return R.flatMap(x=>lg(x)>max?coupe(x,max,z):[x])}
  if(nb===2){let mieux=null;for(const m of s.matchAll(/[.!?…:] /g)){const a=s.slice(0,m.index+1),b=s.slice(m.index+2),v=Math.max(lg(a),lg(b));if(v<=max&&(!mieux||v<mieux[0]))mieux=[v,a,b]}if(mieux)return[mieux[1],mieux[2]]}for(const m of s.split(' ')){const e=l?l+' '+m:m;if(l&&c.measureText(e).width>cible){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
const P2=new Map(),trace=n=>{let p=P2.get(n);if(!p){p=new Path2D(ICONES[n]||'');P2.set(n,p)}return p};
function picto(n,x,y,s,col,halo,rot){c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(s/512,s/512);c.translate(-256,-256);c.fillStyle=col;if(halo){c.shadowColor=halo;c.shadowBlur=s*.28}c.fill(trace(n));c.restore()}
/* panneau de verre sombre, comme un écran de bloc */
function verre(x,y,w,h,col=TEAL,a=.93){const H=hud.height,r=Math.min(w,h,H*.3)*.1;c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle='rgba(3,13,18,'+a+')';c.fill();c.lineWidth=Math.max(1.5,H*.0024);c.strokeStyle=col;c.globalAlpha*=.6;c.stroke();c.globalAlpha/=.6;c.fillStyle=col;const e=Math.max(3,H*.006);c.beginPath();c.roundRect(x+w*.43,y-e*.4,w*.14,e,e/2);c.fill()}
/* grand panneau du haut (titre, lignes), rappel retourné en bas pour ceux d'en face (au sol seulement) */
function panneau(titre,lg,rappel,o={}){const W=hud.width,H=hud.height,w=Math.min(W*.96,H*1.62),col=o.col||TEAL,zt=H*(o.zt||.078),zl=H*.044,L=lg.filter(Boolean).flatMap(l=>coupe(l,w*.92,zl)),h=H*.034+zt*1.2+L.length*zl*1.26+(o.emo?H*.112:0)+(o.k!==undefined?H*.014:0),e=clamp((now()-(o.depuis??t0)-(o.apres||0))*3,0,1);if(e<=0)return 0;
  c.save();c.globalAlpha=e;const x0=(W-w)/2,y0=H*.016;verre(x0,y0,w,h,col);let y=y0+H*.022;if(o.emo){c.font=H*.09+'px '+EMO;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(o.emo,W/2,y+H*.052);y+=H*.112}
  ecrit(titre,W/2,y+zt*.55,zt,col,w*.92);y+=zt*1.18;L.forEach((l,i)=>ecrit(l,W/2,y+zl*(.5+i*1.26),zl,CLAIR,w*.94,BA));
  if(o.k!==undefined){c.fillStyle='rgba(255,255,255,.14)';c.beginPath();c.roundRect(x0+w*.1,y0+h-H*.016,w*.8,H*.008,H*.004);c.fill();c.fillStyle=col;c.beginPath();c.roundRect(x0+w*.1,y0+h-H*.016,w*.8*clamp(o.k,.01,1),H*.008,H*.004);c.fill()}
  c.restore();rappelBas(rappel,col,e);return y0+h}
function rappelBas(txt,col,e=1){if(!txt||MUR)return;const W=hud.width,H=hud.height,w=Math.min(W*.96,H*1.62)*.72,h=H*.082;c.save();c.globalAlpha=e;c.translate(W/2,H-h/2-H*.012);c.rotate(PI);verre(-w/2,-h/2,w,h,col);ecrit(txt,0,H*.004,H*.05,col,w*.92);c.restore()}
const cap=s=>s[0].toUpperCase()+s.slice(1);
const plur=(n,x)=>n+' '+x+(n>1?'s':'');
const NOIR=COULEURS.findIndex(x=>x[0]==='Noir');
const teinte=p=>p?(p.c===NOIR?'#b9c2cc':COULEURS[p.c][1]):CLAIR;

/* ---------- dessin : le scanner et le patient ---------- */
/* où tout se place : le bandeau en haut, puis la table du scanner, où le corps prend toute la largeur possible */
function geo(){const W=hud.width,H=hud.height,wb=Math.min(W*.97,H*1.74),hb=H*.135,y0=H*.014;if(!G.yT)G.yT=y0+hb+H*.062;
  const yT=G.yT,yB=MUR?H*.988:H*.9,px=W*.012,pw=W-2*px,phh=yB-yT,L=Math.max(50,Math.min(pw*.9,(phh-H*.11)/.455));return{W,H,wb,hb,y0,xb:(W-wb)/2,yT,yB,px,pw,ph:phh,L,bx:px+(pw-L*1.04)/2,by:yT+phh/2}}
let grain=null;function leGrain(){if(grain)return grain;const g=document.createElement('canvas');g.width=g.height=192;const x=g.getContext('2d'),d=x.createImageData(192,192);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);return grain=g}
function scene(g,T,o={}){const{W,H,px,yT,pw,ph:phh,L,bx,by}=g,r=H*.022;
  /* la salle, très sombre, et la table du scanner */
  const f=c.createRadialGradient(W/2,H*.55,H*.1,W/2,H*.55,Math.hypot(W,H)*.6);f.addColorStop(0,'#06151b');f.addColorStop(1,'#010507');c.fillStyle=f;c.fillRect(0,0,W,H);
  c.save();c.beginPath();c.roundRect(px,yT,pw,phh,r);const v=c.createLinearGradient(0,yT,0,yT+phh);v.addColorStop(0,'#061b24');v.addColorStop(.5,'#04131a');v.addColorStop(1,'#030d12');c.fillStyle=v;c.fill();c.clip();
  /* quadrillage et règle graduée */
  const pas=L*.05;c.lineWidth=1;c.strokeStyle='rgba(120,210,230,.055)';c.beginPath();for(let x=bx;x<px+pw;x+=pas){c.moveTo(x,yT);c.lineTo(x,yT+phh)}for(let x=bx-pas;x>px;x-=pas){c.moveTo(x,yT);c.lineTo(x,yT+phh)}for(let y=by;y<yT+phh;y+=pas){c.moveTo(px,y);c.lineTo(px+pw,y)}for(let y=by-pas;y>yT;y-=pas){c.moveTo(px,y);c.lineTo(px+pw,y)}c.stroke();
  c.strokeStyle='rgba(120,210,230,.3)';c.beginPath();for(let i=0;i<=20;i++){const x=bx+i*pas,h2=i%2?H*.007:H*.013;c.moveTo(x,yT+phh);c.lineTo(x,yT+phh-h2)}c.stroke();
  const zt=Math.max(9,H*.0155);c.save();c.globalAlpha=.42;c.translate(px+H*.02,yT+phh/2);c.rotate(-PI/2);ecrit('SCANNER CORPS ENTIER · BLOC 2'+(o.info?' · '+o.info:''),0,0,zt,TEAL,phh*.6,BA);c.restore();
  /* le patient */
  const sec=Math.max(0,1-(T-G.secousse)*1.1),jolt=Math.max(0,1-(T-G.flash)*2.4),sx=sec?Math.sin(T*46)*H*.012*sec:0,sy=(sec?Math.cos(T*39)*H*.006*sec:0)-jolt*jolt*H*.02,C=CORPS.peint(L);
  g.sx=sx;g.sy=sy;c.globalAlpha=o.pale?.5:1;c.drawImage(C.cv,bx-C.ox+sx,by-C.oy+sy);c.globalAlpha=1;
  /* le cœur bat (ou pas) */
  const bat=Math.exp(-(T-G.bat)*5.5),[hx,hy]=B(g,CORPS.COEUR[0],CORPS.COEUR[1]);
  if(ECG.plat)picto('heart-organ',hx,hy,L*.07,'rgba(150,170,190,.55)');else{c.globalAlpha=.6+.4*bat;picto('heart-organ',hx,hy,L*(.07+.012*bat),'#ff7361','rgba(255,90,70,'+(.5+.5*bat)+')');c.globalAlpha=1}
  /* le faisceau qui balaie la table, le grain du film */
  const u=(T*.085)%1.3-.15,xf=bx+u*L,fg=c.createLinearGradient(xf-L*.07,0,xf+L*.012,0);fg.addColorStop(0,'rgba(120,225,255,0)');fg.addColorStop(.85,'rgba(120,225,255,.11)');fg.addColorStop(1,'rgba(200,245,255,.3)');c.fillStyle=fg;c.fillRect(xf-L*.07,yT,L*.082,phh);
  c.globalAlpha=.05;c.globalCompositeOperation='lighter';const gr=c.createPattern(leGrain(),'repeat');c.translate((T*977|0)%192,(T*613|0)%192);c.fillStyle=gr;c.fillRect(px-192,yT-192,pw+192,phh+192);c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;
  c.restore();c.lineWidth=Math.max(1.5,H*.0026);c.strokeStyle='rgba(61,219,201,.42)';c.beginPath();c.roundRect(px,yT,pw,phh,r);c.stroke();
  /* équerres aux coins */
  c.strokeStyle=TEAL;c.lineWidth=Math.max(2,H*.004);const q=H*.03;for(const[cx,cy,dx,dy]of[[px,yT,1,1],[px+pw,yT,-1,1],[px,yT+phh,1,-1],[px+pw,yT+phh,-1,-1]]){c.beginPath();c.moveTo(cx+dx*q,cy+dy*r*.2);c.lineTo(cx+dx*r*.5,cy+dy*r*.2);c.quadraticCurveTo(cx+dx*r*.2,cy+dy*r*.2,cx+dx*r*.2,cy+dy*r*.5);c.lineTo(cx+dx*r*.2,cy+dy*q);c.stroke()}}
const B=(g,x,y)=>[g.bx+x*g.L+(g.sx||0),g.by+y*g.L+(g.sy||0)];
/* les maux sur le scanner : les intrus, l'anneau du chirurgien, les étiquettes reliées par un trait */
const RANG={tete:-1,gorge:1,coeur:-1,ventre:1,bassin:-1,main:1,jambes:-1,pieds:1};
function maux(g,T){const{H,L,px,pw,yT,yB}=g,zl=clamp(H*.03,13,L*.024),E=[];
  G.maux.forEach((m,i)=>{const a=clamp((T-m.ta)*2.2,0,1);if(a<=0)return;const Z=CORPS.ZONES[m.d.z],[cx,cy]=B(g,Z.x,Z.y),R=Z.r*L,ci=G.chir.find(k=>k.mal===i&&m.etat==='cours'),doc=ci&&J.get(ci.p),col=m.etat==='ok'?ECGV:doc?teinte(doc):AMBRE;
    /* les intrus */
    const dis=m.etat==='ok'?clamp((T-m.tOk)/.8,0,1):0;if(dis<1){const fd=c.createRadialGradient(cx,cy,R*.2,cx,cy,R);fd.addColorStop(0,'rgba(2,10,14,'+.62*a*(1-dis)+')');fd.addColorStop(1,'rgba(2,10,14,'+.3*a*(1-dis)+')');c.fillStyle=fd;c.beginPath();c.arc(cx,cy,R,0,TAU);c.fill()}
    if(dis<1)for(let k=0;k<m.d.n;k++){const[x,y,t]=CORPS.place(m.d.z,k,m.d.n),[sx,sy]=B(g,x,y),w=Math.sin(T*2.3+k*1.9+i)*L*.004,s=t*L*(1+dis*1.6)*(m.etat==='cours'?1+.05*Math.sin(T*5+k):1)*(.6+.4*a);
        c.globalAlpha=a*(1-dis);picto(m.d.ic,sx+w,sy+Math.cos(T*1.9+k*2.3+i)*L*.004,s,INTRUS,'rgba(255,186,70,.95)');c.globalAlpha=1}
    /* l'anneau */
    c.save();c.globalAlpha=a*(m.etat==='ok'?Math.max(.0,1-(T-m.tOk)/3):1);c.lineWidth=H*.0052;c.strokeStyle=col;
    if(m.etat==='att'){c.setLineDash([H*.016,H*.012]);c.lineDashOffset=-T*H*.02;c.globalAlpha*=.75;c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();c.setLineDash([])}
    else{c.globalAlpha*=.3;c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();c.globalAlpha/=.3;const n=m.d.pas.length;c.lineWidth=H*.0085;c.lineCap='round';for(let k=0;k<n;k++){const a0=-PI/2+TAU*k/n+.09,a1=-PI/2+TAU*(k+1)/n-.09,gp=ci&&ci.etat==='geste'&&k===m.pas?clamp(doc?doc.gp:0,.04,1):k<m.pas?1:0;if(gp>0){c.beginPath();c.arc(cx,cy,R,a0,mix(a0,a1,gp));c.stroke()}}c.lineCap='butt'}
    c.restore();
    /* le chirurgien : son prénom, et ce qu'il attend ou tient */
    if(doc&&ci){const zn=clamp(H*.03,13,L*.025),bas=RANG[m.d.z]<0,ty=cy+(bas?1:-1)*(R+zn*.95);c.font='600 '+zn+'px '+BA;const tx='Dr '+doc.n,w=c.measureText(tx).width+zn*.9,ex=clamp(cx,px+w/2+4,px+pw-w/2-4);
      c.fillStyle='rgba(3,13,18,.86)';c.beginPath();c.roundRect(ex-w/2,ty-zn*.64,w,zn*1.28,zn*.32);c.fill();c.lineWidth=H*.002;c.strokeStyle=col;c.stroke();ecrit(tx,ex,ty+zn*.04,zn,col,0,BA);
      const rb=Math.max(zn*.95,R*.36),cote=cx>px+pw*.86?-1:1,ax=cx+cote*(R+rb*.55),ay=cy;
      if(ci.etat==='geste'){const id=instDe(ci)||'';c.fillStyle='rgba(3,13,18,.9)';c.beginPath();c.arc(ax,ay,rb,0,TAU);c.fill();c.lineWidth=H*.003;c.strokeStyle=col;c.stroke();if(I[id])picto(I[id].ic,ax,ay,rb*1.35,'#fff',null,Math.sin(T*9)*.22)}
      else if(ci.etat==='dem'&&T>=ci.t0){const pu=.5+.5*Math.sin(T*6);c.fillStyle='rgba(3,13,18,.9)';c.beginPath();c.arc(ax,ay,rb*(.92+.1*pu),0,TAU);c.fill();c.lineWidth=H*.003;c.strokeStyle=col;c.stroke();ecrit('?',ax,ay+rb*.06,rb*1.5,col,0)
        /* personne ne trouve : l'écran dit chez qui est l'instrument */
        const age=T-ci.tDem-(G.comp==='muet'?6:0);if(age>INDICE1){const q=porteurs().find(p=>p.pan.includes(instDe(ci)));if(q&&T*2.2%1<.72){const tx2=q===doc?'C’EST SUR TON PLATEAU !':'C’EST CHEZ '+q.n.toUpperCase()+' !',zi=zn*1.05;c.font='700 '+zi+'px '+BC;const w2=c.measureText(tx2).width+zi,ey=ty+(bas?1:-1)*zn*1.5,ex2=clamp(cx,px+w2/2+4,px+pw-w2/2-4);c.fillStyle=AMBRE;c.beginPath();c.roundRect(ex2-w2/2,ey-zi*.66,w2,zi*1.32,zi*.3);c.fill();ecrit(tx2,ex2,ey+zi*.05,zi,'#1c1200',0)}}}}
    if(m.etat==='ok'&&T-m.tOk<3){const k=clamp((T-m.tOk)*3,0,1);c.globalAlpha=Math.min(1,3-(T-m.tOk));c.strokeStyle=ECGV;c.lineWidth=H*.011;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(cx-R*.4,cy);c.lineTo(cx-R*.1,cy+R*.3*k);if(k>.5)c.lineTo(cx+R*.45*k,cy-R*.4*k);c.stroke();c.lineCap='butt';c.globalAlpha=1}
    E.push({m,i,cx,cy,R,a,col,rg:RANG[m.d.z]})});
  /* les étiquettes : deux rangées, au-dessus et au-dessous du corps, sans se chevaucher */
  for(const rg of[-1,1]){const Lr=E.filter(e=>e.rg===rg).sort((a,b)=>a.cx-b.cx);if(!Lr.length)continue;c.font='600 '+zl+'px '+BA;const y=clamp(g.by+rg*L*.243,yT+zl*1.1,yB-zl*1.1),g0=px+H*.012,g1=px+pw-H*.012,esp=zl*.5;
    for(const e of Lr){e.tx=(e.m.etat==='ok'?'✔ ':'')+e.m.d.nom;e.w=c.measureText(e.tx).width+zl*1.1+(e.m.etat==='cours'?zl*2.3:0);e.x=clamp(e.cx,g0+e.w/2,g1-e.w/2)}
    const tot=Lr.reduce((s,e)=>s+e.w+esp,-esp),k=tot>g1-g0?(g1-g0)/tot:1;if(k<1)for(const e of Lr)e.w*=k;
    for(let i=1;i<Lr.length;i++){const a=Lr[i-1],b=Lr[i];if(b.x-b.w/2<a.x+a.w/2+esp)b.x=a.x+a.w/2+esp+b.w/2}
    for(let i=Lr.length-1;i>=0;i--){const b=Lr[i],lim=i===Lr.length-1?g1:Lr[i+1].x-Lr[i+1].w/2-esp;if(b.x+b.w/2>lim)b.x=lim-b.w/2}
    for(const e of Lr){const ok=e.m.etat==='ok',z=zl*k;c.save();c.globalAlpha=e.a*(ok?.6:1);c.strokeStyle=e.col;c.lineWidth=Math.max(1,H*.0016);c.globalAlpha*=.55;c.beginPath();c.moveTo(e.cx,e.cy+rg*e.R);c.lineTo(e.x,y-rg*z*.7);c.stroke();c.globalAlpha/=.55;
      c.fillStyle='rgba(3,13,18,.9)';c.beginPath();c.roundRect(e.x-e.w/2,y-z*.7,e.w,z*1.4,z*.3);c.fill();c.lineWidth=Math.max(1,H*.002);c.stroke();const cours=e.m.etat==='cours',wt=e.w-z*1.1-(cours?z*2.3:0);
      ecrit(e.tx,e.x-e.w/2+z*.55,y+z*.05,z,ok?ECGV:CLAIR,wt,BA,'left');
      if(cours)for(let j=0;j<e.m.d.pas.length;j++){c.beginPath();c.arc(e.x+e.w/2-z*.6-(e.m.d.pas.length-1-j)*z*.7,y,z*.22,0,TAU);c.fillStyle=j<e.m.pas?e.col:'rgba(255,255,255,.2)';c.fill()}c.restore()}}
  /* ce qu'on a sorti du patient */
  if(G.sortis.length){const s=clamp(H*.04,16,L*.035),y=yT+H*.034;G.sortis.forEach((o,i)=>{const k=clamp((T-o.t-.5)*2.5,0,1);if(k<=0)return;const x=px+pw-H*.03-(G.sortis.length-1-i)*s*1.2-s/2;c.globalAlpha=k*.85;picto(o.ic,x,y,s*(1.6-.6*k),ECGV);c.globalAlpha=1})}}

/* ---------- dessin : textes ---------- */
function traceCoeur(x,y,w,h,col){const N=ECG.N;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.lineWidth=1;c.strokeStyle='rgba(98,255,156,.09)';c.beginPath();const p=h/4;for(let xx=x;xx<x+w;xx+=p){c.moveTo(xx,y);c.lineTo(xx,y+h)}for(let yy=y;yy<=y+h+1;yy+=p){c.moveTo(x,yy);c.lineTo(x+w,yy)}c.stroke();
  c.lineWidth=Math.max(2,h*.035);c.lineJoin='round';c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=h*.14;c.beginPath();let leve=true;for(let i=0;i<N;i++){const d=(i-ECG.tete+N)%N;if(d<14){leve=true;continue}const xx=x+w*i/(N-1),yy=y+h*.7-ECG.buf[i]*h*.56;if(leve){c.moveTo(xx,yy);leve=false}else c.lineTo(xx,yy)}c.stroke();
  const xt=x+w*((ECG.tete-1+N)%N)/(N-1),yt=y+h*.7-ECG.buf[(ECG.tete-1+N)%N]*h*.56;c.fillStyle='#fff';c.beginPath();c.arc(xt,yt,h*.035,0,TAU);c.fill();c.restore()}
/* pendant l'opération : le patient, le tracé du cœur et sa santé */
function bandeau(g,T){const{H,wb:w,hb:h,y0,xb:x0}=g,k=G.H/100,col=k>.5?ECGV:k>.25?AMBRE:ROUGE,alerte=k<=.25&&T%1<.5,X=URG.COMPLICATIONS[G.comp];verre(x0,y0,w,h,alerte?ROUGE:TEAL);
  const xg=x0+w*.028;ecrit('PATIENT '+(G.pat+1)+' / '+NPAT,xg,y0+h*.2,H*.029,TEAL,w*.27,BC,'left');ecrit(cap(G.nomPat).toUpperCase(),xg,y0+h*.52,H*.05,'#fff',w*.285,BC,'left');
  ecrit(X?X[0]:docteurs()+(G.chir.length>1?' opèrent':' opère'),xg,y0+h*.83,H*.027,X?AMBRE:'#9fc3cc',w*.285,BA,'left');
  traceCoeur(x0+w*.33,y0+h*.1,w*.385,h*.8,ECG.plat?ROUGE:col);
  const xr=x0+w*.735,bat=Math.exp(-(T-G.bat)*6);picto('heart-organ',xr+h*.2,y0+h*.36,h*(.36+.06*bat),ECG.plat?'#778':col);
  ecrit(ECG.plat?'– –':String(Math.round(ECG.bpm)),xr+h*.46,y0+h*.37,H*.075,ECG.plat?ROUGE:col,w*.1,BC,'left');ecrit('BPM',x0+w*.972,y0+h*.24,H*.024,'#9fc3cc',0,BA,'right');ecrit(Math.round(G.H)+' %',x0+w*.972,y0+h*.5,H*.036,col,0,BC,'right');
  const xj=xr,wj=x0+w*.972-xr,hj=h*.13,yj=y0+h*.74,n=20,pp=wj/n;for(let i=0;i<n;i++){const v=clamp(k*n-i,0,1);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(xj+i*pp,yj,pp*.74,hj);if(v>0){c.fillStyle=col;c.globalAlpha=.35+.65*v;c.fillRect(xj+i*pp,yj,pp*.74,hj);c.globalAlpha=1}}
  /* le dernier événement, juste sous le bandeau */
  const jr=G.journal;if(jr&&T-jr.t<4.6){const a=clamp((T-jr.t)*6,0,1)*clamp((4.6-(T-jr.t))*2,0,1),z=H*.032;c.save();c.globalAlpha=a;c.font='600 '+z+'px '+BA;const pt=jr.c>=0?z*.9:0,wt=Math.min(w*.94,c.measureText(jr.x).width+z*1.3+pt),xx=g.W/2-wt/2,yy=y0+h+H*.031;c.fillStyle='rgba(3,13,18,.9)';c.beginPath();c.roundRect(xx,yy-z*.72,wt,z*1.44,z*.72);c.fill();c.lineWidth=Math.max(1,H*.002);c.strokeStyle=jr.col;c.stroke();
    if(jr.c>=0){c.fillStyle=jr.c===NOIR?'#b9c2cc':COULEURS[jr.c][1];c.beginPath();c.arc(xx+z*.85,yy,z*.3,0,TAU);c.fill()}ecrit(jr.x,xx+z*.65+pt,yy+z*.05,z,jr.col,wt-z*1.3-pt,BA,'left');c.restore()}
  rappelBas('CŒUR '+Math.round(G.H)+' %  ·  PATIENT '+(G.pat+1)+' / '+NPAT,alerte?ROUGE:col);return y0+h+H*.062}
/* arrêt cardiaque, réveil, éternuement */
function evenement(g,T){const e=G.ev,W=g.W,H=g.H,n=J.size;
  if(e.type==='eternue')return panneau('ATCHOUM !',['Les instruments ont changé de plateau : regardez vos téléphones.'],'Atchoum !',{col:AMBRE,depuis:e.t0,zt:.09});
  if(e.type==='reveil'){const D=DUR.reveil;
    if(e.e===0)return panneau('LE PATIENT SE RÉVEILLE !',['Bercez-le dans '+Math.max(1,Math.ceil(D[0]-(T-e.t0)))+' s : balancez doucement vos téléphones, comme un bébé. Sans secouer !'],'Bercez-le doucement',{col:AMBRE,depuis:e.t0,k:1-(T-e.t0)/D[0]});
    if(e.e===1)return panneau('CHUT… BERCEZ-LE',[e.fort?'Trop fort : '+plur(e.fort,'téléphone')+' le '+(e.fort>1?'secouent':'secoue')+' !':'Doucement, tous ensemble… Sommeil : '+Math.round(e.j*100)+' %'],'Bercez-le doucement',{col:e.fort?ROUGE:'#9db8ff',depuis:e.t0,k:e.j});
    return panneau(e.ok?'IL SE RENDORT':'TROP TARD, IL GIGOTE !',[e.ok?'Bien bercé. On reprend l’opération.':'Le cœur s’emballe et les plateaux valsent : vos instruments ont changé de mains.'],e.ok?'Il dort':'Il gigote !',{col:e.ok?ECGV:ROUGE,depuis:e.t0})}
  const D=DUR.arret,faut=Math.max(1,Math.ceil(n*.6));
  if(e.e===0)return panneau('ARRÊT CARDIAQUE !',['Le cœur a lâché. Tout le monde au défibrillateur !'],'Arrêt cardiaque !',{col:ROUGE,depuis:e.t0});
  if(e.e===1)return panneau(e.essai?'ON RECHARGE !':'CHARGEZ !',['Secouez vos téléphones pour charger le défibrillateur : '+Math.round(e.j*100)+' %'],'Secouez !',{col:AMBRE,depuis:e.t0,k:e.j});
  if(e.e===2){const r=D[2]-(T-e.t0),bas=panneau('DÉGAGEZ !',['Tous ensemble : touchez CHOC pile quand le compte arrive à zéro.'],'CHOC à zéro !',{col:ROUGE,depuis:e.t0});
    /* le compte à rebours géant, sur la poitrine */
    const[cx,cy]=B(g,.3,0),R=g.L*.13;c.save();if(r>0){const s=Math.ceil(r),f=r-Math.floor(r);if(s<=3){c.fillStyle='rgba(3,13,18,.82)';c.beginPath();c.arc(cx,cy,R,0,TAU);c.fill();c.strokeStyle=ROUGE;c.lineWidth=H*.012;c.beginPath();c.arc(cx,cy,R,-PI/2,-PI/2+TAU*f);c.stroke();ecrit(String(s),cx,cy+R*.06,R*1.5*(1+.15*f),'#fff',0)}}
    else{c.globalAlpha=clamp(1+r*1.4,0,1);ecrit('CHOC !',cx,cy,R*1.5,'#fff',g.L*.6)}c.restore();return bas}
  if(e.ok)return panneau('LE CŒUR REPART !',[e.n+' sur '+e.N+' au bon moment. On reprend l’opération.'],'Le cœur repart !',{col:ECGV,depuis:e.t0});
  return panneau(e.fini?'TROP TARD…':'RATÉ !',[(e.j<1&&!e.tire?'Le défibrillateur n’était pas chargé à temps.':e.n+' sur '+e.N+' au bon moment, il en fallait '+faut+'.')+(e.fini?'':' On recharge : dernière chance !')],e.fini?'Trop tard…':'Dernière chance !',{col:ROUGE,depuis:e.t0})}
/* l'accueil : QR code et équipe à gauche, la radio du patient qui attend à droite */
function ecranAccueil(T){const W=hud.width,H=hud.height,n=J.size,t=departA?Math.max(0,Math.ceil(departA-T)):0,large=W/H>1.25,L=actifs().sort((a,b)=>a.arr-b.arr);
  const f=c.createRadialGradient(W/2,H*.55,H*.1,W/2,H*.55,Math.hypot(W,H)*.6);f.addColorStop(0,'#06151b');f.addColorStop(1,'#010507');c.fillStyle=f;c.fillRect(0,0,W,H);
  const bas=panneau('LES URGENCES',[!SONS.ac&&T%9<3?'Cliquez sur « Plein écran et son »':'Un chirurgien réclame ses instruments, les autres les lui passent. Vite : le cœur du patient faiblit !'],n?(n>1?'Première opération dans '+t+' s':'Un assistant de plus ?'):'Scannez pour entrer au bloc',{zt:.08});
  const ph_=Math.min(H*.62,(MUR?H*.975:H*.885)-bas-H*.03),pw=large?Math.min(W*.5,H*.92):W*.56,x0=large?W*.04:W*.025,y0=bas+H*.03,q=qr(),qs=n?Math.min(ph_*.62,pw*.5):Math.min(ph_*.69,pw*.8);verre(x0,y0,pw,ph_,TEAL,.9);
  const qx=n?x0+pw*.05:x0+(pw-qs)/2,qy=y0+ph_*.15;ecrit('SCANNEZ POUR ENTRER AU BLOC',n?qx+qs/2:x0+pw/2,y0+ph_*.075,H*.034,TEAL,(n?qs:pw*.9));
  c.fillStyle='#f2fbff';c.beginPath();c.roundRect(qx-qs*.04,qy-qs*.04,qs*1.08,qs*1.08,qs*.03);c.fill();c.imageSmoothingEnabled=false;c.drawImage(q,qx,qy,qs,qs);c.imageSmoothingEnabled=true;
  ecrit(relaisOk<0?'Connexion au relais…':'Code '+code+' · sans compte ni application',n?qx+qs/2:x0+pw/2,qy+qs*1.04+H*.034,H*.028,'#cfe6ec',n?qs*1.1:pw*.9,BA);
  if(n){const lx=qx+qs*1.12,lw=x0+pw-lx-pw*.04,cols=L.length>6&&lw>H*.34?2:1,rg=Math.ceil(L.length/cols),z=Math.min(H*.036,ph_*.7/Math.max(6,rg)/1.5),cw=(lw-(cols-1)*z*.4)/cols;ecrit(n>1?'ÉQUIPE · '+n:'ÉQUIPE',lx+lw/2,y0+ph_*.075,H*.034,TEAL,lw);
    L.forEach((p,i)=>{const x=lx+(i/rg|0)*(cw+z*.4),y=qy+z*.8+(i%rg)*z*1.5,e=Math.min(1,(T-p.arr)*4);c.save();c.globalAlpha=e;c.fillStyle='rgba(255,255,255,.07)';c.beginPath();c.roundRect(x,y-z*.62,cw,z*1.24,z*.25);c.fill();c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(x+z*.75,y,z*.36,0,TAU);c.fill();if(p.c===NOIR){c.lineWidth=z*.07;c.strokeStyle=CLAIR;c.stroke()}ecrit(p.n,x+z*1.45,y+z*.05,z,'#fff',cw-z*(p.pret?(cols>1?2.5:3.2):1.8),BA,'left');
      if(p.pret){if(cols>1){c.strokeStyle=ECGV;c.lineWidth=z*.16;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(x+cw-z*.95,y);c.lineTo(x+cw-z*.7,y+z*.26);c.lineTo(x+cw-z*.3,y-z*.28);c.stroke()}else ecrit('PRÊT',x+cw-z*.4,y+z*.05,z*.62,ECGV,0,BC,'right')}c.restore()});
    ecrit(n<2?'Seul, on peut s’entraîner. À plusieurs, c’est la panique !':complet?'Le bloc est complet':'Tout le monde est là ? Touchez « Prêt » pour commencer tout de suite',x0+pw/2,y0+ph_*.94,H*.026,'#9fc3cc',pw*.84,BA)}
  /* la radio du buste, tête en haut, et son tracé */
  const rx=x0+pw+W*.025,rw=W-rx-(large?W*.04:W*.025),ry=y0;if(rw<H*.22)return;c.save();c.beginPath();c.roundRect(rx,ry,rw,ph_,H*.022);const v=c.createLinearGradient(0,ry,0,ry+ph_);v.addColorStop(0,'#061b24');v.addColorStop(1,'#030d12');c.fillStyle=v;c.fill();c.clip();
  const he=ph_*.2,Lb=Math.min((ph_-he)/.5,rw/.47),C=CORPS.peint(Lb),ax=rx+rw/2,ay=ry+ph_*.04;c.save();c.translate(ax,ay);c.rotate(PI/2);c.drawImage(C.cv,-C.ox,-C.oy);c.restore();
  const bat=Math.exp(-(T-G.bat)*5.5),hx=ax-CORPS.COEUR[1]*Lb,hy=ay+CORPS.COEUR[0]*Lb;c.globalAlpha=.6+.4*bat;picto('heart-organ',hx,hy,Lb*(.07+.012*bat),'#ff7361','rgba(255,90,70,'+(.5+.5*bat)+')');c.globalAlpha=1;
  const u=(T*.14)%1.4-.2,yf=ry+u*ph_,fg=c.createLinearGradient(0,yf-ph_*.1,0,yf+ph_*.01);fg.addColorStop(0,'rgba(120,225,255,0)');fg.addColorStop(.85,'rgba(120,225,255,.1)');fg.addColorStop(1,'rgba(200,245,255,.28)');c.fillStyle=fg;c.fillRect(rx,yf-ph_*.1,rw,ph_*.11);
  c.fillStyle='rgba(3,13,18,.82)';c.fillRect(rx,ry+ph_-he,rw,he);traceCoeur(rx+rw*.04,ry+ph_-he*.9,rw*.62,he*.8,ECGV);ecrit(String(Math.round(ECG.bpm)),rx+rw*.95,ry+ph_-he*.56,he*.5,ECGV,rw*.25,BC,'right');ecrit('BPM · SALLE D’ATTENTE',rx+rw*.95,ry+ph_-he*.2,Math.max(9,he*.15),'#9fc3cc',rw*.3,BA,'right');c.save();c.globalAlpha=.5;c.translate(rx+Math.max(10,H*.02),ry+(ph_-he)/2);c.rotate(-PI/2);ecrit('Pictogrammes : game-icons.net · CC BY 3.0',0,0,Math.max(9,H*.0155),'#9fc3cc',(ph_-he)*.86,BA);c.restore();
  c.restore();c.lineWidth=Math.max(1.5,H*.0026);c.strokeStyle='rgba(61,219,201,.42)';c.beginPath();c.roundRect(rx,ry,rw,ph_,H*.022);c.stroke()}
let conf=[];function confettis(){const H=hud.height;conf=[...Array(170)].map((_,i)=>({x:Math.random()*hud.width,y:-Math.random()*H,v:H*rnd(.12,.3),r:Math.random()*6,w:rnd(.7,1.4),c:COULEURS[i%9][1]}))}
function dessineConf(dt){const H=hud.height;for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;if(q.y>H+20)continue;c.save();c.translate(q.x+Math.sin(q.r)*H*.02,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-H*.007*q.w,-H*.012*q.w,H*.014*q.w,H*.024*q.w);c.restore()}}
function textes(T,dt){const W=hud.width,H=hud.height;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);if(ph==='attente'){ecranAccueil(T);return}
  const g=geo(),X=URG.COMPLICATIONS[G.comp];let bas=g.y0+g.hb+H*.062;scene(g,T,{info:ph==='fin'||ph==='perdu'?G.nomPat.toUpperCase():'',pale:ph==='perdu'});if(ph!=='fin'&&ph!=='perdu')maux(g,T);
  if(ph==='brief'){const D=G.pat||G.rejoue?BRIEF:BRIEF1,seul=J.size<2,doc=docteurs(),noel=G.nomPat==='le Père Noël',lg=[];
    if(noel)lg.push('Il doit être sur pied avant sa tournée !');
    if(X)lg.push(X[1]);
    if(!G.pat&&!G.rejoue){lg.push(seul?'Ton téléphone affiche l’instrument qu’il te faut : trouve-le vite sur ton plateau.':doc+(G.chir.length>1?' opèrent : leur téléphone leur':' opère : son téléphone lui')+' dit quel instrument réclamer, à crier bien fort.');
      if(!seul)lg.push('Celui qui l’a sur son plateau le touche pour le lui passer.');lg.push('Mauvais instrument ou équipe trop lente : le cœur faiblit.')}
    else lg.push(seul?'Même règle : trouve vite chaque instrument sur ton plateau.':'Au bistouri : '+doc+'. Les autres passent les instruments.');
    bas=panneau('PATIENT '+(G.pat+1)+' SUR '+NPAT+' · '+G.nomPat.toUpperCase(),lg,X?X[0]:'Regardez vos téléphones',{k:G.hate?1:(T-t0)/D,zt:.066,col:X?AMBRE:TEAL})+H*.02}
  else if(ph==='jeu'){bas=G.ev?evenement(g,T)+H*.02:bandeau(g,T)}
  else if(ph==='bilan'){const noel=G.nomPat==='le Père Noël';bas=panneau('PATIENT SAUVÉ !',[cap(G.nomPat)+(noel?' peut repartir en tournée !':' peut rentrer à la maison.')+' Cœur à '+Math.round(G.H)+' % à la sortie du bloc.',G.pat+1<NPAT?'Patient suivant : '+G.noms[G.pat+1]+'. On change de chirurgien !':''],'Patient sauvé !',{col:ECGV,k:(T-t0)/BILAN})+H*.02}
  else if(ph==='perdu'){const gg=G.gage,v=G.victime,qui=v?v.n:G.chir[0]&&J.get(G.chir[0].p)?'Dr '+nomDe(G.chir[0].p):'Le plus jeune';
    bas=panneau('LE CŒUR A LÂCHÉ',[gg[1].replace('{n}',qui),cap(G.nomPat)+' part se faire soigner ailleurs. Patients sauvés : '+G.sauves+' sur '+NPAT+'.'],gg[1].includes('{n}')?'Gage pour '+qui:'Gage pour l’équipe',{emo:gg[0],col:ROUGE,apres:2.2,k:(T-t0-2.2)/(PERDU-2.2),zt:.074})+H*.02}
  else if(ph==='fin'){if(G.gagne)dessineConf(dt);const L=actifs(),main=[...L].sort((a,b)=>b.passes-a.passes)[0],bist=[...L].sort((a,b)=>b.soins-a.soins)[0],gauche=[...L].sort((a,b)=>b.faux-a.faux)[0];
    bas=panneau(G.gagne?'GARDE TERMINÉE : TOUS SAUVÉS !':'FIN DE LA GARDE',[G.gagne?'Quatre patients sur quatre rentrent chez eux.'+(G.nouveauRecord?' Première fois !':'')+(G.arrets?' '+plur(G.arrets,'arrêt')+' cardiaque'+(G.arrets>1?'s':'')+' rattrapé'+(G.arrets>1?'s':'')+' au défibrillateur.':''):'Patients sauvés : '+G.sauves+' sur '+NPAT+'. '+(G.nouveauRecord?'Nouveau record de la maison !':'Record de la maison : '+G.record+' sur '+NPAT+'.'),
      [main&&main.passes?'Mains d’or : '+main.n:'',bist&&bist.soins&&L.length>1?'Bistouri d’or : Dr '+bist.n:'',gauche&&gauche.faux&&L.length>1?'Deux mains gauches : '+gauche.n:''].filter(Boolean).join('   ·   '),
      'Nouvelle garde dans '+Math.max(0,Math.ceil(FIN+8-(T-t0)))+' s. On peut encore scanner et entrer au bloc.'],G.gagne?'Tous sauvés !':'Patients sauvés : '+G.sauves+' sur '+NPAT,{col:G.gagne?ECGV:TEAL,zt:.07})+H*.02}
  G.yT+=(Math.min(bas,H*.46)-G.yT)*Math.min(1,dt*4.5);
  /* le cœur souffre : rouge sur les bords ; choc électrique : éclair blanc */
  const ch=G.choc?Math.max(0,1-(T-G.choc)*1.5):0,bas25=ph==='jeu'&&!G.ev&&G.H<25?.25+.2*Math.sin(T*6):0,rg=Math.max(ch*.5,bas25);
  if(rg>0&&ph==='jeu'){const gr=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,Math.hypot(W,H)*.55);gr.addColorStop(0,'rgba(255,40,20,0)');gr.addColorStop(1,'rgba(255,40,20,'+rg+')');c.fillStyle=gr;c.fillRect(0,0,W,H)}
  const fl=Math.max(0,1-(T-G.flash)*2.2);if(fl>0){c.fillStyle='rgba(235,248,255,'+fl*fl*.85+')';c.fillRect(0,0,W,H)}}

/* ---------- boucle ---------- */
let derT=now(),nImg=0;
function image(){const T=now(),dt=clamp(T-derT,0,.1);derT=T;tick(dt);nImg++;textes(T,dt)}
function boucle(){if(!window.__pause)image();requestAnimationFrame(boucle)}
taille();relais();requestAnimationFrame(boucle);
Promise.all(['700 20px "Barlow Condensed"','600 20px Barlow'].map(f=>document.fonts.load(f))).catch(()=>{});
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
const majN=()=>$('niveau').textContent='Rythme : '+REGL[regl][0].toLowerCase();majN();$('niveau').onclick=()=>{regl=(regl+1)%3;ls('ur_regl',regl);majN()};
$('nouveau').onclick=()=>{code=gen();ls('ur_code',code);J.clear();accueil();departA=0;relais()};
GEOGAME.salon({ph:()=>ph,n:()=>J.size,passe:'brief bilan perdu fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,G,ECG,DUR,recoit,garde,patient,demarre,sauve,perdu,victoire,accueil,phase,image,tick,nouveau,lance,tend,opere,pasFait,valse,ajuste,porteurs,instDe,coeur,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get nImg(){return nImg},avance(s){t0-=s;if(departA)departA-=s}};
}
