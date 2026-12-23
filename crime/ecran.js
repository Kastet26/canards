/* La scène de crime : le déroulé de l'enquête, sur l'écran projeté au sol, ou au mur et sur une télé (MUR : rien n'est écrit à l'envers).
   L'image est la pièce du crime, vue de dessus. Chaque téléphone est un outil de la police scientifique, qu'on promène dans la pièce
   du bout du doigt : la lampe UV, le détecteur de métaux et la caméra thermique TROUVENT les pistes ; la loupe, la poudre à empreintes
   et le kit ADN les ANALYSENT. Chaque analyse livre un fait sur le coupable ; les fichiers des suspects sont répartis entre les téléphones.
   Quand le temps est écoulé (ou quand l'équipe le décide), on vote, puis la pièce rejoue le crime.
   Tout tourne seul, sans personne à l'ordinateur ; on peut arriver ou partir en cours d'enquête : les outils sont redistribués. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const C=CRIME,{SUSPECTS,OUTILS,ORDRE,TYPES,TRAITS,REGISTRES,LEURRES,LIEUX,IW,IH,LX,LY,clamp,mix,TAU,PI}=C;
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const melange=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
const now=()=>performance.now()/1000,mots=s=>String(s).split(/\s+/).length,plur=(n,s)=>n+' '+s+(n>1?'s':'');
const ST='"Saira Stencil One","Arial Black",Impact,sans-serif',BA='"Barlow Semi Condensed","Arial Narrow",system-ui,sans-serif',MA='"Special Elite","Courier New",monospace';
const JAUNE='#f5c400',CLAIR='#f3efe2',ROUGE='#ff5340',VERT='#5fe08a',DOUX='#a9b0bd',AMBRE='#ffb53d',NUIT='#05070b';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('cr_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('cr_code',code)}
/* ---------- réglages ---------- */
const NMAX=12,BRIEF=30,VOTE=45,ABSENT=14;
const DUREES=[['Enquête courte',6],['Enquête normale',9],['Enquête longue',12]];let regl=clamp(+(ls('cr_regl')??1)|0,0,2);
const FINAL=75;                   // secondes laissées pour croiser les fichiers une fois les six indices analysés
const AIDE1=55,AIDE2=40;          // secondes sans rien de neuf avant le premier coup de pouce du légiste, puis entre les suivants
const R_TROUVE=.7,R_ANALYSE=.8;   // jusqu'où l'écran accepte une trouvaille ou une analyse autour de la piste (le téléphone est plus strict)
const GAGES=['Toute l’équipe présente ses excuses à %, à genoux, la main sur le cœur.','Chacun imite la sirène de police pendant dix secondes. En canon, s’il vous plaît.','Rejouez l’arrestation au ralenti : un policier, un suspect, et tous les autres font les bruitages.','Mains en l’air ! Tout le monde récite l’alphabet à l’envers, de G jusqu’à A.','Garde à vue : toute l’équipe reste immobile comme une statue pendant quinze secondes. Le premier qui rit fait le café.','Chacun donne son alibi pour hier soir, en une phrase, avec une voix de coupable.','Défilé d’identification : tout le monde de profil, puis de face, avec l’air le plus louche possible.','Le plus jeune joue le commissaire et passe un savon à toute l’équipe pendant vingt secondes.','Travaux d’intérêt général : chacun fait un compliment sincère à son voisin de gauche.','Toute l’équipe chante « Au clair de la lune » avec la voix d’un inspecteur très fatigué.','Filature ratée : traversez la pièce en file indienne, sur la pointe des pieds, sans un bruit.','Chacun mime son outil sans parler. Les autres doivent deviner lequel.'];
const CONSEILS=['Promenez vos outils dans la pièce, du bout du doigt.','Un outil trouve, un autre analyse : appelez-vous !','Chaque téléphone garde un fichier sur les suspects : comparez.','Un seul suspect colle à tous les indices.'];

/* ---------- joueurs ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,relaisOk=-1,complet=false;
const G={A:null,dur:0,fin:0,dernier:0,nMarq:0,vus:new Set(),msgs:[],msg:null,aides:{},zone:null,complet:0,eclats:[],accuse:-1,voix:[],v:null,gage:'',record:+(ls('cr_record')||0),nouveauRecord:false,rejoue:false,sig:'',vide:0,stats:null,raison:''};
const actifs=()=>[...J.values()],presents=()=>actifs().filter(p=>now()-p.vu<ABSENT);
function nouveau(id,n){return{id,n,c:0,cd:-1,vu:now(),arr:now(),cl:null,ack:0,envoye:0,relT:0,x:rnd(-1.2,.2),y:rnd(1.5,2),ax:0,ay:0,pt:0,o:'',ou:[],rg:[],pret:false,ok:false,vote:-1,tv:0,acc:0,fb:0,ft:'',fc:'',w:0,tr:0,an:0,le:0,sigK:null,pc:null,dc:null,direct:false}}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Agent';
function couleurLibre(c0,id){const prises=new Set(actifs().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c0))return c0;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c0}
const teinte=p=>COULEURS[p.c][1]==='#3a3a40'?'#8a8a96':COULEURS[p.c][1];
const enJeu=()=>ph==='brief'||ph==='fouille';
const tient=o=>presents().filter(p=>p.ou.includes(o)),noms=L=>L.map(p=>p.n).join(', ');
/* qui tient quoi : chaque outil (puis chaque fichier) est toujours dans au moins une main, et personne n'a les mains vides.
   On bouge le moins de choses possible quand quelqu'un arrive ou s'en va. */
const LABO={semelle:'loupe',bijou:'loupe',mobile:'loupe',empreinte:'poudre',groupe:'adn'};
function partage(cles,champ,gene){const L=presents().sort((a,b)=>a.arr-b.arr);if(!L.length)return;const nb=p=>p[champ].length;
  for(const p of actifs())if(!L.includes(p))p[champ]=[];
  const moins=k=>L.slice().sort((a,b)=>nb(a)-nb(b)||(gene&&L.length>1?(gene(a,k)?1:0)-(gene(b,k)?1:0):0)||a.arr-b.arr)[0];
  for(const k of cles)if(!L.some(p=>p[champ].includes(k)))moins(k)[champ].push(k);
  for(const p of L)while(!nb(p)){const riche=L.slice().sort((a,b)=>nb(b)-nb(a))[0];
    if(nb(riche)>1){const k=riche[champ].find(q=>!gene||!gene(p,q))||riche[champ][riche[champ].length-1];riche[champ].splice(riche[champ].indexOf(k),1);p[champ].push(k)}
    else{const k=cles.slice().sort((a,b)=>L.filter(q=>q[champ].includes(a)).length-L.filter(q=>q[champ].includes(b)).length||(gene?(gene(p,a)?1:0)-(gene(p,b)?1:0):0))[0];p[champ].push(k)}}
  for(let g=0;g<12;g++){const T=L.slice().sort((a,b)=>nb(b)-nb(a)),a=T[0],b=T[T.length-1];if(nb(a)-nb(b)<2)break;const k=a[champ].pop();b[champ].push(k)}
  for(const p of L)p[champ].sort((a,b)=>cles.indexOf(a)-cles.indexOf(b))}
function repartit(){partage(ORDRE,'ou');partage(REGISTRES,'rg',(p,k)=>p.ou.includes(LABO[k]));for(const p of presents())if(!p.ou.includes(p.o))p.o=p.ou[0]||'';G.sig=signature()}
const signature=()=>presents().map(p=>p.id).sort().join(',');

function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id))return;if(t===SUJET+code+'/s/'+m.id){signal(m.id,m,cl);return}if(t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){complet=true;if(cl)cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'att',ti:'La brigade est au complet',tx:'Douze enquêteurs au plus. Tu entreras dès qu’une place se libère.'}),{qos:0});return}
    p=nouveau(m.id,nettoieNom(m.n));p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;p.ax=p.x;p.ay=p.y;J.set(p.id,p);SONS.touche(J.size);
    if(ph==='attente'&&departA&&departA-T<8)departA=T+8;
    if(enJeu()){repartit();if(ph==='fouille')dit(p.n+' rejoint l’enquête avec '+p.ou.map(o=>OUTILS[o].la).join(' et ')+'.',CLAIR);tous()}}
  if(cl)p.cl=cl;p.vu=T;if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}if(typeof m.n==='string')p.n=nettoieNom(m.n);
  const vieux=typeof m.h==='number'&&p.h!==undefined&&m.h<p.h&&p.h-m.h<5;if(typeof m.h==='number'&&!vieux)p.h=m.h;
  if(!vieux&&typeof m.px==='number'&&typeof m.py==='number'&&isFinite(m.px)&&isFinite(m.py)){p.x=clamp(m.px,-LX-.15,LX+.15);p.y=clamp(m.py,-LY-.15,LY+.15);p.pt=T}
  if(!vieux){if(typeof m.o==='string'&&p.ou.includes(m.o))p.o=m.o;p.w=clamp(+m.w||0,0,1)}let change=false;
  if(Array.isArray(m.x))for(const x of m.x.slice(0,14)){if(!Array.isArray(x)||!(x[0]>p.ack))continue;p.ack=x[0];change=true;const a=x[1],b=x[2];
    if(a==='P')p.pret=true;else if(a==='K')p.ok=true;else if(a==='F')trouve(p,b|0,T);else if(a==='A')analyse(p,b|0,T);else if(a==='L')leurre(p,b|0,T);
    else if(a==='Q'){if(ph==='fouille'){p.acc=b?1:0;tous()}}else if(a==='V'){if(ph==='vote'&&SUSPECTS[b|0]){p.vote=b|0;p.tv=T;SONS.tic(1);tous()}}}
  if(change||T-p.envoye>1)envoie(p)}
/* ce que voit un téléphone */
function envoie(p){const cl=p.cl,dc=p.direct&&p.dc&&p.dc.readyState==='open'?p.dc:null;if(!dc&&(!cl||!cl.connected))return;const T=p.envoye=now(),P_=presents(),n=P_.length,m={ph:'att',e:+T.toFixed(2),ack:p.ack,co:p.c,fb:p.fb,ft:p.ft,fc:p.fc},A=G.A;
  const jeu=()=>{m.ou=p.ou;m.o=p.o;m.rg={};for(const k of p.rg)m.rg[k]=A.traits[k];m.qui={};for(const o of ORDRE)m.qui[o]=noms(tient(o).filter(q=>q!==p));m.seul=n<2?1:0;
    m.qf={};for(const k of REGISTRES)m.qf[k]=noms(P_.filter(q=>q!==p&&q.rg.includes(k)));
    m.ps=A.pistes.map(q=>{const su=q.e>1||(q.e===1&&p.ou.includes(TYPES[q.type].an));return[q.i,q.type,q.x,q.y,q.e,q.n,su?q.val:0,su?q.dud:0,q.k]});m.ch=A.chemin<0?0:[A.chemin,A.traits.semelle[A.coupable]];m.vus=[...G.vus]};
  if(ph==='attente'){m.ti='Bienvenue dans la brigade, '+p.n+' !';m.tx=departA?'L’enquête commence dans '+Math.max(1,Math.ceil(departA-T))+' s.':'L’enquête va commencer.';m.np=n;m.pr=p.pret?1:0;m.npr=P_.filter(q=>q.pret).length}
  else if(enJeu()&&!p.ou.length){m.ti='Tu rejoins l’enquête';m.tx='Un instant, on te trouve un outil…'}
  else if(ph==='brief'){m.ph='brief';jeu();m.r=+Math.max(0,BRIEF-(T-t0)).toFixed(1);m.pr=p.ok?1:0}
  else if(ph==='fouille'){m.ph='jeu';jeu();m.r=Math.max(0,Math.ceil(G.fin-T));m.acc=p.acc;m.na=P_.filter(q=>q.acc).length;m.nb=seuilAcc(n)}
  else if(ph==='vote'){m.ph='vote';m.r=Math.max(0,Math.ceil(VOTE-(T-t0)));m.v=p.vote;m.nv=P_.filter(q=>q.vote>=0).length;m.np=n;m.fs=A.pistes.filter(q=>q.e>1).map(q=>[q.n,q.type,q.val,q.dud]);m.rg={};for(const k of p.rg)m.rg[k]=A.traits[k]}
  else if(ph==='verdict'){const v=G.v;if(v.e<2){m.ti=G.accuse<0?'Personne n’a voté…':'L’équipe accuse '+SUSPECTS[G.accuse].nom;m.tx='Regarde la grande image : la pièce rejoue le crime.'}
    else{m.ti=G.accuse===A.coupable?'Affaire résolue !':'Erreur judiciaire…';m.tx='Le coupable : '+SUSPECTS[A.coupable].nom+'. Tes trouvailles : '+p.tr+'. Tes analyses : '+p.an+'. Tes fausses alertes : '+p.le+'. Garde cette page ouverte : une nouvelle affaire arrive.';m.bien=G.accuse===A.coupable?1:0}}
  const s=JSON.stringify(m);if(dc)try{dc.send(s)}catch(e){}if(cl&&cl.connected&&(!dc||T-p.relT>2)){p.relT=T;cl.publish(SUJET+code+'/r/'+p.id,s,{qos:0})}}
const tous=()=>{for(const p of J.values())envoie(p)};
const signale=(p,t,cl='bien')=>{p.fb++;p.ft=t;p.fc=cl;envoie(p)};
/* un message dans le bandeau : il y reste le temps d'être lu, les suivants attendent leur tour */
function dit(x,col=CLAIR,o={}){if(o.vite&&G.msgs.length>1)return;G.msgs.push({x,col,d:clamp(2.6+mots(x)*.46,5.5,12),...o});if(G.msgs.length>4)G.msgs.splice(0,G.msgs.length-4)}
const seuilAcc=n=>Math.max(1,Math.ceil(n*.6));

/* liaison directe (WebRTC) : les positions des outils arrivent sans passer par Internet ; sinon tout passe par les relais */
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(id,m,cl){const p=J.get(id);if(!p||typeof directPossible==='undefined'||!directPossible||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;const ouvert=()=>{if(p.dc===dc){p.direct=true;envoie(p)}};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc)p.direct=false};
      dc.onmessage=e=>{let x;try{x=JSON.parse(String(e.data))}catch(_){return}if(x&&x.id===p.id)recoit(SUJET+code+'/j/'+p.id,x,null)}});
    if(p.sigK!==m.k||!J.has(id)){o.pc.close();return}p.pc=o.pc;cl.publish(SUJET+code+'/r/'+id,JSON.stringify({sdp:o.sdp,k:m.k}),{qos:0})}catch(e){}}

/* ---------- l'enquête ---------- */
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
function trouve(p,i,T){const A=G.A,q=A&&A.pistes[i];if(ph!=='fouille'||!q||q.e!==0||!p.ou.includes(TYPES[q.type].ch)||dist(p,q)>R_TROUVE)return;
  q.e=1;q.n=++G.nMarq;q.par=p.n;q.t=T;p.tr++;G.dernier=T;G.zone=null;G.eclats.push({x:q.x,y:q.y,t:T,col:JAUNE});SONS.trouve();
  const an=TYPES[q.type].an,L=tient(an);dit(p.n+' a trouvé '+TYPES[q.type].un+' ! Indice n° '+q.n+' : il faut '+OUTILS[an].cri+(L.length?' ('+noms(L)+')':'')+'.',JAUNE);
  signale(p,'Trouvé ! Indice n° '+q.n);for(const k of L)if(k!==p)signale(k,'L’indice n° '+q.n+' attend '+OUTILS[an].la+' !','info');tous()}
function analyse(p,i,T){const A=G.A,q=A&&A.pistes[i];if(ph!=='fouille'||!q||q.e!==1||!p.ou.includes(TYPES[q.type].an)||dist(p,q)>R_ANALYSE)return;
  q.e=2;q.an=p.n;q.t=T;p.an++;G.dernier=T;G.eclats.push({x:q.x,y:q.y,t:T,col:VERT});const f=C.fait(q.type,q.val,q.dud);if(f.dud)SONS.rate();else SONS.analyse();
  if(C.CHAUD[q.type])cuitThermique();
  dit('Indice n° '+q.n+', analysé par '+p.n+'. '+f.l,f.dud?DOUX:VERT);signale(p,f.dud?'Fausse piste…':'Analyse réussie !',f.dud?'info':'bien');
  /* ceux qui tiennent le bon fichier sont prévenus */
  if(!f.dud){const tr=TYPES[q.type].trait;for(const k of presents())if(k.rg.includes(tr)&&k!==p)signale(k,'Un indice parle de ton fichier : regarde-le !','info')}
  if(A.pistes.every(k=>k.e===2)&&!G.complet){G.complet=T;G.fin=Math.min(G.fin,T+FINAL);dit('Tous les indices sont relevés ! Croisez vos fichiers, puis accusez.',JAUNE)}
  tous()}
function leurre(p,i,T){const s=LEURRES[i];if(ph!=='fouille'||!s||!s.t||G.vus.has(i)||!p.ou.includes(s.o))return;G.vus.add(i);p.le++;SONS.leurre();dit(p.n+', '+OUTILS[s.o].la+' : « '+s.t+' »',DOUX,{vite:1});tous()}
/* personne ne trouve plus rien : le légiste souffle où regarder, puis montre la zone */
function aide(T){const A=G.A,att=A.pistes.filter(q=>q.e===1&&T-q.t>30).sort((a,b)=>a.t-b.t)[0];G.dernier=T-(AIDE1-AIDE2);
  if(att){const an=TYPES[att.type].an,L=tient(an);dit('L’indice n° '+att.n+' attend toujours '+OUTILS[an].cri+(L.length?' : '+noms(L)+', c’est pour vous !':' !'),AMBRE);SONS.aide();return}
  /* on insiste sur la même piste (d'abord le coin de la pièce, puis le cercle sur l'image), et on passe à une autre après trois coups de pouce */
  const pri=q=>{const k=G.aides[q.i]||0;return k>0&&k<3?-1:k},cach=A.pistes.filter(q=>q.e===0).sort((a,b)=>pri(a)-pri(b)||a.i-b.i)[0];if(!cach)return;const k=G.aides[cach.i]=(G.aides[cach.i]||0)+1,o=OUTILS[TYPES[cach.type].ch],L=tient(TYPES[cach.type].ch);
  const zone=cach.type==='pas'?'des traces de pas (une seule est bien nette)':LIEUX[cach.lieu].zone;
  dit(k>1?'Le légiste insiste : '+o.cri+', dans le cercle, du côté '+zone+' !'+(L.length?' ('+noms(L)+')':''):'Le légiste a un doute : passez '+o.cri+' du côté '+zone+'.'+(L.length?' ('+noms(L)+')':''),AMBRE);SONS.aide();if(k>1)G.zone={x:cach.x,y:cach.y,t:T,col:o.coul}}

function accueil(){ph='attente';t0=now();departA=0;G.A=null;G.msgs=[];G.msg=null;for(const p of J.values()){p.pret=false;p.ou=[];p.rg=[]}tous()}
function lance(){const T=now();G.A=C.tire();G.nMarq=0;G.vus=new Set();G.msgs=[];G.msg=null;G.aides={};G.zone=null;G.complet=0;G.eclats=[];G.accuse=-1;G.v=null;G.nouveauRecord=false;G.vide=0;
  for(const p of J.values()){p.ou=[];p.rg=[];p.o='';p.vote=-1;p.acc=0;p.ok=false;p.tr=p.an=p.le=0;p.x=p.ax=rnd(-1.4,.2);p.y=p.ay=rnd(1.2,2.0)}
  /* on brouille l'ordre d'arrivée, pour que les outils changent de mains d'une affaire à l'autre */
  melange(presents()).forEach((p,i)=>p.arr=T+i*1e-3);repartit();cuitUV();cuitThermique();SONS.annonce();ph='brief';t0=T;tous()}
function fouille(){const T=now(),n=presents().length;G.dur=DUREES[regl][1]*60*(n<=1?1.25:1);G.fin=T+G.dur;G.dernier=T;ph='fouille';t0=T;SONS.depart();dit('À vos outils ! Ce qu’un outil trouve, un autre l’analyse.',JAUNE);tous()}
function vote(raison){G.raison=raison;G.reste=Math.max(0,G.fin-now());for(const p of J.values())p.vote=-1;ph='vote';t0=now();SONS.alerte();tous()}
function verdict(){const T=now(),voix=Array(6).fill(0),der=Array(6).fill(-1e9);for(const p of presents())if(p.vote>=0){voix[p.vote]++;der[p.vote]=Math.max(der[p.vote],p.tv)}
  let a=-1;for(let i=0;i<6;i++)if(voix[i]&&(a<0||voix[i]>voix[a]||(voix[i]===voix[a]&&der[i]<der[a])))a=i;G.accuse=a;G.voix=voix;
  const A=G.A,ok=a===A.coupable,nA=A.pistes.filter(q=>q.e===2).length,temps=G.dur-G.reste,L=presents();
  const etapes=A.pistes.map(q=>({q,d:clamp(2.8+mots(C.recit(q))*.42,6,11)}));
  let g;do g=hasard(GAGES);while(g===G.gage);G.gage=g;
  if(ok&&(!G.record||temps<G.record)){G.nouveauRecord=!!G.record;G.record=Math.round(temps);ls('cr_record',G.record)}
  const limier=L.slice().sort((x,y)=>y.tr-x.tr)[0],labo=L.slice().sort((x,y)=>y.an-x.an)[0],gaffeur=L.slice().sort((x,y)=>y.le-x.le)[0];
  G.stats={ok,nA,temps,nL:G.vus.size,limier:limier&&limier.tr?limier:null,labo:labo&&labo.an?labo:null,gaffeur:gaffeur&&gaffeur.le>1?gaffeur:null,
    grade:ok?(nA>=5&&G.reste/G.dur>.35?'Légendes du quai des Orfèvres':nA>=5?'Fins limiers':'Coup de chance… mais ça compte'):(nA>=5?'Tout vu, rien compris':'Brigade des courants d’air')};
  G.v={e:0,t:T,k:0,etapes,dA:6.5,dC:clamp(9+mots(SUSPECTS[A.coupable].mob[A.mobile][1])*.45,12,17),dB:ok?20:clamp(14+mots(g)*.6,22,30)};ph='verdict';t0=T;SONS.roulement();tous()}

function tick(){const T=now(),P_=presents(),n=P_.length;SONS.ambiance(ph==='fouille'?(G.fin-T<60?2:1):0);
  for(const p of J.values())if(T-p.vu>(ph==='attente'?25:90)){fermeDirect(p);J.delete(p.id);complet=false}
  if(enJeu()&&signature()!==G.sig){const av=G.sig;repartit();if(G.sig!==av)tous()}
  if(ph!=='attente'){if(n)G.vide=0;else if(!G.vide)G.vide=T;else if(T-G.vide>60){accueil();return}}
  if(ph==='attente'){if(!n)departA=0;else{const d=n>1?25:35;if(!departA)departA=T+(G.rejoue?15:d);if(n>1&&!G.rejoue)departA=Math.min(departA,Math.max(T+1,t0+0)+d);if(P_.every(p=>p.pret))departA=Math.min(departA,T+3);if(T>=departA&&nImg>0)lance()}}
  else if(ph==='brief'){if(T-t0>BRIEF||(n&&T-t0>5&&P_.every(p=>p.ok)))fouille()}
  else if(ph==='fouille'){if(T-G.dernier>AIDE1)aide(T);
    if(T>=G.fin)vote(G.complet?'complet':'temps');else if(n&&P_.filter(p=>p.acc).length>=seuilAcc(n))vote('equipe')}
  else if(ph==='vote'){if(T-t0>VOTE||(n&&P_.every(p=>p.vote>=0)&&T-Math.max(...P_.map(p=>p.tv))>1.5))verdict()}
  else if(ph==='verdict'){const v=G.v,d=v.e===0?v.dA:v.e===1?v.etapes[v.k].d:v.e===2?v.dC:v.dB;
    if(T-v.t>d){v.t=T;if(v.e===0){v.e=v.etapes.length?1:2;v.k=0;if(v.e===1)SONS.pas();else reveal()}else if(v.e===1){if(++v.k>=v.etapes.length){v.e=2;reveal()}else SONS.pas()}else if(v.e===2){v.e=3;if(G.stats.ok)SONS.medaille();else SONS.sirene()}else{G.rejoue=true;accueil();return}tous()}}}
function reveal(){if(G.stats.ok)SONS.victoire();else SONS.perdu()}
const clients=[];
function relais(){for(const k of clients)try{k.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/s/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}

/* ---------- images ---------- */
let nImg=0;const IMG=new Image();IMG.onload=()=>{nImg++;if(G.A){cuitUV();cuitThermique()}};IMG.src='img/piece.webp';
const PORT=SUSPECTS.map(s=>{const i=new Image();i.src='img/p_'+s.id+'.webp';return i});
let UVC=null,THERM=null;
function cuitUV(){UVC=C.calqueUV(G.A,110)}
function cuitThermique(){if(IMG.complete&&IMG.naturalWidth)try{THERM=C.thermique(IMG,G.A)}catch(e){THERM=null}}

/* ---------- dessin : outils ---------- */
const hud=$('hud'),c=hud.getContext('2d');let qrUrl=null,qrCv=null;
function taille(){hud.width=innerWidth;hud.height=innerHeight}addEventListener('resize',taille);
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=n*k;const x=qrCv.getContext('2d');x.fillStyle='#0b0c10';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k);return qrCv}
const police=(z,f,g)=>(f===BA?(g||700)+' ':'')+z+'px '+f;
function ecrit(s,x,y,z,col,max,f=BA,al='center',g=700){c.font=police(z,f,g);if(max){const w=c.measureText(s).width;if(w>max){z*=max/w;c.font=police(z,f,g)}}c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y);return z}
/* coupe un texte en lignes de largeur voisine */
function coupe(s,max,z,f=BA,g=500){c.font=police(z,f,g);s=String(s).replace(/« /g,'«\u00a0').replace(/ »/g,'\u00a0»').replace(/ ([!?:;])/g,'\u00a0$1');const lg=x=>c.measureText(x).width,tot=lg(s),nb=Math.max(1,Math.ceil(tot/max)),cible=Math.min(max,tot/nb*1.1),L=[];let l='';
  for(const m of s.split(' ')){const e=l?l+' '+m:m;if(l&&lg(e)>cible){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
/* un texte centré dans une boîte : la taille baisse jusqu'à ce qu'il tienne */
function bloc(s,x,y,w,h,z,col,f=BA,g=500,al='center'){let L;for(let i=0;i<14;i++){L=coupe(s,w,z,f,g);if(L.length*z*1.22<=h&&L.every(l=>c.measureText(l).width<=w*1.02))break;z*=.92}
  const y0=y-(L.length-1)*z*1.22/2;L.forEach((l,i)=>ecrit(l,al==='left'?x-w/2:x,y0+i*z*1.22,z,col,w,f,al,g));return L.length*z*1.22}
function fiche(x,y,w,h,col=JAUNE,a=.93,r){const H=hud.height;r=r??Math.min(w,h,H*.3)*.07;c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle='rgba(9,11,16,'+a+')';c.fill();c.lineWidth=Math.max(1.5,H*.0022);c.strokeStyle=col;c.globalAlpha*=.55;c.stroke();c.globalAlpha/=.55}
/* le ruban de police : jaune, rayé, avec son texte */
function ruban(x,y,w,h,txt,T=0){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=JAUNE;c.fillRect(x,y,w,h);c.fillStyle='#14110a';const z=h*.56;c.font=police(z,ST);c.textAlign='left';c.textBaseline='middle';const t=txt+'   ●   ',lw=c.measureText(t).width;let x0=x-((T*h*.35)%lw);for(;x0<x+w;x0+=lw)c.fillText(t,x0,y+h*.54);
  c.fillRect(x,y,w,h*.07);c.fillRect(x,y+h*.93,w,h*.07);c.restore()}
function portrait(i,x,y,w,h,o={}){const im=PORT[i],r=Math.min(w,h)*.06;c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();c.fillStyle='#1b1f27';c.fillRect(x,y,w,h);
  if(im.complete&&im.naturalWidth){const k=Math.max(w/im.naturalWidth,h/im.naturalHeight),sw=w/k,sh=h/k;c.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)*.3,sw,sh,x,y,w,h)}
  else ecrit(SUSPECTS[i].court.charAt(0),x+w/2,y+h/2,h*.5,'#3a4150',0,ST);
  if(o.gris){c.globalCompositeOperation='saturation';c.fillStyle='#000';c.fillRect(x,y,w,h);c.globalCompositeOperation='source-over';c.fillStyle='rgba(5,7,11,.55)';c.fillRect(x,y,w,h)}c.restore();
  c.lineWidth=Math.max(1.5,hud.height*.002);c.strokeStyle=o.col||'rgba(243,239,226,.35)';c.beginPath();c.roundRect(x,y,w,h,r);c.stroke()}
function tampon(txt,x,y,z,col,rot=-.2,k=1){c.save();c.translate(x,y);c.rotate(rot);const s=1+(1-k)*1.6;c.scale(s,s);c.globalAlpha=clamp(k*1.5,0,1)*.94;c.font=police(z,ST);const w=c.measureText(txt).width+z*.7;c.lineWidth=z*.1;c.strokeStyle=col;c.beginPath();c.roundRect(-w/2,-z*.72,w,z*1.44,z*.14);c.stroke();ecrit(txt,0,z*.05,z,col,0,ST);c.restore()}
const mmss=s=>{s=Math.max(0,Math.ceil(s));return(s/60|0)+':'+String(s%60).padStart(2,'0')};

/* ---------- la mise en page ---------- */
function cadre(){const W=hud.width,H=hud.height,hb=H*.122,hr=MUR?0:H*.066,m=H*.012,y0=hb+m,hm=H-hb-hr-2*m,wA=hm*1.5;let cw=(W-wA)/2-m*1.5,s,g,d,mode='A';
  if(cw>=W*.105){cw=Math.min(cw,W*.2);s={x:(W-wA)/2,y:y0,w:wA,h:hm};g={x:s.x-m-cw,y:y0,w:cw,h:hm};d={x:s.x+wA+m,y:y0,w:cw,h:hm}}
  else{mode='B';const hp=clamp(hm-(W-2*m)/1.5-m,H*.2,hm*.36),hs=hm-hp-m,ws=Math.min(W-2*m,hs*1.5);s={x:(W-ws)/2,y:y0,w:ws,h:ws/1.5};const yp=s.y+s.h+m,h2=H-hr-m-yp,w2=(W-3*m)/2;g={x:m,y:yp,w:w2,h:h2};d={x:m*2+w2,y:yp,w:w2,h:h2}}
  s.ppm=s.w/IW;return{W,H,hb,hr,m,y0,hm,s,g,d,mode,zone:{x:m,y:y0,w:W-2*m,h:hm}}}
const E=(s,x,y)=>[s.x+s.w/2+x*s.ppm,s.y+s.h/2+y*s.ppm];

/* le bandeau du haut : le chrono, ce qui vient de se passer, le QR code des retardataires */
function bandeau(L,T,titre,texte,col,o={}){const{W,H,hb}=L,m=L.m;c.fillStyle='rgba(9,11,16,.96)';c.fillRect(0,0,W,hb);c.fillStyle=JAUNE;c.fillRect(0,hb-Math.max(2,H*.004),W,Math.max(2,H*.004));
  let xg=m*2,xd=W-m*2;
  if(o.chrono!==undefined){const z=hb*.62,rouge=o.chrono<60,w=hb*1.75;c.globalAlpha=rouge&&T*2%1<.5?.55:1;ecrit(mmss(o.chrono),xg+w/2,hb*.4,z,rouge?ROUGE:JAUNE,w,ST);c.globalAlpha=1;ecrit(o.sous||'',xg+w/2,hb*.8,hb*.17,DOUX,w);xg+=w+m*2}
  if(o.qr&&!complet){const q=qr(),s=hb*.8,x=xd-s;c.fillStyle='#fff';c.beginPath();c.roundRect(x-s*.05,hb*.08,s*1.1,s*1.04,s*.06);c.fill();c.imageSmoothingEnabled=false;c.drawImage(q,x,hb*.1,s,s);c.imageSmoothingEnabled=true;xd=x-s*.05-m;c.save();c.translate(xd-hb*.1,hb*.48);c.rotate(-PI/2);ecrit('REJOINDRE',0,0,hb*.15,DOUX,hb*.8);c.restore();xd-=hb*.22+m}
  const w=xd-xg,cx=(xg+xd)/2;
  if(titre){const zt=ecrit(titre,cx,hb*(texte?.27:.47),hb*(texte?.36:.5),col||JAUNE,w,ST);if(texte)bloc(texte,cx,hb*.69,w,hb*.48,hb*.25,CLAIR,BA,500)}
  else if(texte)bloc(texte,cx,hb*.47,w,hb*.84,hb*.33,col||CLAIR,BA,700)}
/* rappel retourné en bas, pour ceux d'en face (au sol seulement) */
function rappelBas(L,txt,col=JAUNE){if(MUR||!txt)return;const{W,H,hr}=L;c.save();c.translate(W/2,H-hr/2);c.rotate(PI);c.fillStyle='rgba(9,11,16,.96)';c.fillRect(-W/2,-hr/2,W,hr);c.fillStyle=JAUNE;c.fillRect(-W/2,-hr/2,W,Math.max(2,H*.003));ecrit(txt,0,hr*.06,hr*.56,col,W*.94);c.restore()}

/* la colonne des suspects */
function suspects(r,o={}){const col=r.h>r.w*1.1,n=6,gap=Math.min(r.w,r.h)*.03;fiche(r.x,r.y,r.w,r.h,JAUNE,.9);const zt=clamp(col?r.w*.1:r.h*.12,11,hud.height*.03),ht=zt*1.7;ecrit('SUSPECTS',r.x+r.w/2,r.y+ht*.56,zt,JAUNE,r.w*.9,ST);
  const x0=r.x+gap,y0=r.y+ht,w=r.w-2*gap,h=r.h-ht-gap;
  for(let i=0;i<n;i++){const s=SUSPECTS[i];let cx,cy,cw,ch;if(col){cw=w;ch=(h-gap*(n-1))/n;cx=x0;cy=y0+i*(ch+gap)}else{cw=(w-gap*(n-1))/n;ch=h;cx=x0+i*(cw+gap);cy=y0}
    if(col){const ph_=ch,pw=Math.min(ph_*.84,cw*.44);portrait(i,cx,cy,pw,ph_);const tx=cx+pw+gap*1.2,tw=cw-pw-gap*1.4,z=Math.min(ch*.3,tw*.27);
      const N=s.nom.split(' ');ecrit(N[0],tx,cy+ch*.2,z,CLAIR,tw,MA,'left');ecrit(N[1],tx,cy+ch*.2+z*.92,z*.66,DOUX,tw,MA,'left');bloc(s.role,tx+tw/2,cy+ch*.76,tw,ch*.36,z*.6,DOUX,BA,500,'left')}
    else{const z=clamp(ch*.13,9,cw*.2),ph_=ch-z*2.5,pw=Math.min(cw,ph_*.84);portrait(i,cx+(cw-pw)/2,cy,pw,ph_);const N=s.nom.split(' ');ecrit(N[0],cx+cw/2,cy+ph_+z*.75,z,CLAIR,cw,MA);ecrit(N[1],cx+cw/2,cy+ph_+z*1.85,z,CLAIR,cw,MA)}}}
/* la colonne des indices : ce qui est trouvé, ce qui attend son analyse, ce que les analyses ont dit */
function indices(r,T,o={}){const A=G.A,col=r.h>r.w*1.1,gap=Math.min(r.w,r.h)*.03;fiche(r.x,r.y,r.w,r.h,JAUNE,.9);const zt=clamp(col?r.w*.1:r.h*.12,11,hud.height*.03),ht=zt*1.7,nA=A.pistes.filter(q=>q.e===2).length;
  ecrit('INDICES  '+nA+' / 6',r.x+r.w/2,r.y+ht*.56,zt,JAUNE,r.w*.9,ST);
  const L=A.pistes.filter(q=>q.e>0).sort((a,b)=>a.n-b.n),x0=r.x+gap,y0=r.y+ht,w=r.w-2*gap,h=r.h-ht-gap,nc=col?1:3,nl=col?6:2,cw=(w-gap*(nc-1))/nc,ch=(h-gap*(nl-1))/nl;
  for(let i=0;i<6;i++){const q=L[i],cx=x0+(i%nc)*(cw+gap),cy=y0+(i/nc|0)*(ch+gap),rb=Math.min(ch*.3,cw*.11);
    c.beginPath();c.roundRect(cx,cy,cw,ch,rb*.4);
    if(!q){c.setLineDash([rb*.5,rb*.4]);c.lineWidth=1.5;c.strokeStyle='rgba(243,239,226,.18)';c.stroke();c.setLineDash([]);ecrit('?',cx+cw/2,cy+ch/2,ch*.4,'rgba(243,239,226,.16)',0,ST);continue}
    const f=q.e>1?C.fait(q.type,q.val,q.dud):null,neuf=clamp(1-(T-q.t)/1.2,0,1),cc=q.e>1?(f.dud?DOUX:VERT):AMBRE,ici=o.ici===q.i;
    c.fillStyle=ici?'rgba(245,196,0,.22)':q.e>1?'rgba(95,224,138,'+(.08+.3*neuf)+')':'rgba(255,181,61,'+(.1+.3*neuf+.06*Math.sin(T*5))+')';c.fill();c.lineWidth=ici?3:1.5;c.strokeStyle=ici?JAUNE:cc;c.globalAlpha=.7;c.stroke();c.globalAlpha=1;
    /* la pastille numérotée */
    const bx=cx+rb*1.25,by=cy+ch/2;c.fillStyle=JAUNE;c.beginPath();c.arc(bx,by,rb,0,TAU);c.fill();ecrit(q.n,bx,by+rb*.08,rb*1.3,'#14110a',0,ST);
    const tx=bx+rb*1.5,tw=cx+cw-tx-rb*.4;
    if(f){ecrit(f.t.toUpperCase(),tx,cy+ch*.27,clamp(ch*.19,8,tw*.14),DOUX,tw,BA,'left',700);ecrit(f.v,tx,cy+ch*.66,clamp(ch*.3,9,tw*.2),f.dud?DOUX:CLAIR,tw,BA,'left',700);if(f.dud){c.strokeStyle=DOUX;c.lineWidth=1.5;c.beginPath();c.moveTo(tx,cy+ch*.66);c.lineTo(tx+Math.min(tw,c.measureText(f.v).width),cy+ch*.66);c.stroke()}}
    else{const an=TYPES[q.type].an,zi=Math.min(ch*.62,tw*.3);ecrit(TYPES[q.type].nom.toUpperCase(),tx,cy+ch*.27,clamp(ch*.19,8,tw*.14),DOUX,tw-zi,BA,'left',700);ecrit('→ '+OUTILS[an].cri,tx,cy+ch*.66,clamp(ch*.26,9,tw*.17),AMBRE,tw-zi,BA,'left',700);C.icone(c,an,cx+cw-zi*.62,cy+ch/2,zi*.86,OUTILS[an].coul,2)}}}

/* ---------- la pièce ---------- */
function salle(L,T,o={}){const s=L.s;c.save();c.beginPath();c.roundRect(s.x,s.y,s.w,s.h,s.h*.012);c.clip();
  if(IMG.complete&&IMG.naturalWidth)c.drawImage(IMG,s.x,s.y,s.w,s.h);else{c.fillStyle='#14100c';c.fillRect(s.x,s.y,s.w,s.h)}
  if(o.sombre){c.globalCompositeOperation='multiply';c.fillStyle=o.sombre;c.fillRect(s.x,s.y,s.w,s.h);c.globalCompositeOperation='source-over'}
  if(o.voile){c.fillStyle=o.voile;c.fillRect(s.x,s.y,s.w,s.h)}
  c.restore()}
/* le signal du détecteur à un endroit : les gros objets en métal, et ce qui est caché */
function signalDet(x,y){let v=0;for(const l of LEURRES)if(l.o==='det')v=Math.max(v,l.f*clamp(1-Math.hypot(x-l.p[0],y-l.p[1])/l.r,0,1));if(G.A)for(const q of G.A.pistes)if(q.e===0&&TYPES[q.type].ch==='det')v=Math.max(v,clamp(1-Math.hypot(x-q.x,y-q.y)/.75,0,1));return v}
/* un outil dans la pièce : son effet sur l'image, puis son anneau de couleur et le prénom de celui qui le tient */
function effet(p,L,T){const s=L.s,[px,py]=E(s,p.ax,p.ay),o=p.o,m=s.ppm;
  if(o==='uv'){const R=.62*m;c.save();c.beginPath();c.arc(px,py,R,0,TAU);c.clip();c.globalCompositeOperation='multiply';c.fillStyle='#2c1f8f';c.fillRect(px-R,py-R,2*R,2*R);c.globalCompositeOperation='lighter';if(UVC)c.drawImage(UVC,s.x,s.y,s.w,s.h);
    const g=c.createRadialGradient(px,py,R*.2,px,py,R);g.addColorStop(0,'rgba(140,90,255,.22)');g.addColorStop(1,'rgba(90,40,220,.02)');c.fillStyle=g;c.fillRect(px-R,py-R,2*R,2*R);c.restore()}
  else if(o==='th'){const R=.56*m;c.save();c.beginPath();c.rect(px-R,py-R,R*2,R*2);c.clip();if(THERM)c.drawImage(THERM.cv,s.x,s.y,s.w,s.h);else{c.fillStyle='#2a0a6e';c.fillRect(px-R,py-R,R*2,R*2)}c.restore()}
  else if(o==='loupe'){const R=.34*m,k=2.1;c.save();c.beginPath();c.arc(px,py,R,0,TAU);c.clip();if(IMG.complete&&IMG.naturalWidth){const pi=IMG.naturalWidth/IW,sw=2*R/m/k*pi;c.drawImage(IMG,(p.ax+IW/2)*pi-sw/2,(p.ay+IH/2)*pi-sw/2,sw,sw,px-R,py-R,2*R,2*R)}
    const g=c.createRadialGradient(px-R*.3,py-R*.35,R*.05,px,py,R);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.28)');c.fillStyle=g;c.fillRect(px-R,py-R,2*R,2*R);c.restore()}
  else if(o==='det'){const v=signalDet(p.ax,p.ay),R=.3*m;c.save();c.strokeStyle=OUTILS.det.coul;const n=3,per=mix(1.6,.28,v);for(let i=0;i<n;i++){const k=((T/per)+i/n)%1;c.globalAlpha=(1-k)*(.25+.6*v);c.lineWidth=Math.max(1.5,m*.02);c.beginPath();c.arc(px,py,R*(1+k*(.8+1.4*v)),0,TAU);c.stroke()}c.restore()}
  else if(o==='poudre'&&p.w>0){c.save();for(let i=0;i<14;i++){const a=i*2.4+T*3,q=(.1+.22*((i*.37+T*.9)%1))*m;c.globalAlpha=.5*(1-((i*.37+T*.9)%1));c.fillStyle='#cfd6de';c.beginPath();c.arc(px+Math.cos(a)*q,py+Math.sin(a)*q,m*.022,0,TAU);c.fill()}c.restore()}}
function insigne(p,L,T){const s=L.s,[px,py]=E(s,p.ax,p.ay),o=p.o,m=s.ppm,H=L.H,col=teinte(p),ot=OUTILS[o];if(!ot)return;
  const R=(o==='uv'?.62:o==='th'?.0:o==='loupe'?.34:.3)*m,bat=p.w>0?1+.08*Math.sin(T*14):1;
  c.save();c.lineWidth=Math.max(3,H*.0055);c.strokeStyle='rgba(5,7,11,.7)';
  if(o==='th'){const Rt=.56*m;c.beginPath();c.rect(px-Rt,py-Rt,Rt*2,Rt*2);c.stroke();c.lineWidth=Math.max(2,H*.0035);c.strokeStyle=col;c.stroke();c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.moveTo(px-Rt*.16,py);c.lineTo(px+Rt*.16,py);c.moveTo(px,py-Rt*.16);c.lineTo(px,py+Rt*.16);c.stroke()}
  else{c.beginPath();c.arc(px,py,R*bat,0,TAU);c.stroke();c.lineWidth=Math.max(2,H*.0035);c.strokeStyle=col;if(o==='uv'){c.setLineDash([m*.08,m*.06]);c.lineDashOffset=-T*m*.1}c.stroke();c.setLineDash([])}
  /* l'avancement du geste en cours */
  if(p.w>0&&p.w<1){c.lineWidth=Math.max(4,H*.007);c.strokeStyle='#fff';c.lineCap='round';c.beginPath();c.arc(px,py,(o==='th'?.56*m*1.25:R*1.12),-PI/2,-PI/2+TAU*p.w);c.stroke();c.lineCap='butt'}
  /* l'étiquette : l'outil et le prénom, sous l'outil (au-dessus quand il est en bas de la pièce) */
  const z=clamp(H*.024,11,30),tx=p.n,ic=z*1.25;c.font=police(z,BA,700);const w=c.measureText(tx).width+ic+z*.9,dy=(o==='th'?.56*m:R)+z*1.05,bas=py+dy+z<s.y+s.h,ey=bas?py+dy:py-dy,ex=clamp(px,s.x+w/2+2,s.x+s.w-w/2-2);
  c.fillStyle='rgba(9,11,16,.9)';c.beginPath();c.roundRect(ex-w/2,ey-z*.72,w,z*1.44,z*.72);c.fill();c.lineWidth=Math.max(1.5,H*.0022);c.strokeStyle=col;c.stroke();
  C.icone(c,o,ex-w/2+z*.45+ic/2,ey,ic,ot.coul,2.2);ecrit(tx,ex-w/2+ic+z*.6,ey+z*.06,z,'#fff',0,BA,'left');
  if(!p.direct&&0){c.fillStyle=AMBRE;c.beginPath();c.arc(ex+w/2-z*.3,ey-z*.5,z*.14,0,TAU);c.fill()}
  c.restore()}
/* un cavalier jaune numéroté, comme ceux de la police */
function cavalier(x,y,n,z,etat,T,an){c.save();c.translate(x,y);const bat=etat===1?1+.07*Math.sin(T*5):1;c.scale(bat,bat);c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(z*.12,z*.5,z*.62,z*.2,0,0,TAU);c.fill();
  c.beginPath();c.moveTo(-z*.36,-z*.62);c.lineTo(z*.36,-z*.62);c.lineTo(z*.56,z*.5);c.lineTo(-z*.56,z*.5);c.closePath();c.fillStyle=etat===2?'#c9a100':etat===3?'#8a3a30':JAUNE;c.fill();c.lineWidth=Math.max(1.5,z*.07);c.strokeStyle='#14110a';c.stroke();
  ecrit(n,0,z*.02,z*.86,'#14110a',0,ST);
  if(etat===2){c.fillStyle=VERT;c.beginPath();c.arc(z*.5,-z*.58,z*.3,0,TAU);c.fill();C.icone(c,'ok',z*.5,-z*.58,z*.42,'#06210f',3.4)}
  else if(etat===3){c.fillStyle=ROUGE;c.beginPath();c.arc(z*.5,-z*.58,z*.3,0,TAU);c.fill();C.icone(c,'croix',z*.5,-z*.58,z*.36,'#fff',3.4)}
  else if(an){c.fillStyle='rgba(9,11,16,.92)';c.beginPath();c.arc(z*.62,-z*.66,z*.42,0,TAU);c.fill();c.lineWidth=1.5;c.strokeStyle=OUTILS[an].coul;c.stroke();C.icone(c,an,z*.62,-z*.66,z*.56,OUTILS[an].coul,2.4)}
  c.restore()}
function marqueurs(L,T,o={}){const s=L.s,z=clamp(L.H*.034,13,44);for(const q of G.A.pistes){if(q.e<1&&!o.tous)continue;const[x,y]=E(s,q.x,q.y);cavalier(x,y,q.n||'?',z,o.tous?(q.e>1?2:3):q.e,T,q.e===1?TYPES[q.type].an:null)}
  for(const e of G.eclats){const k=(T-e.t)/1.3;if(k>1)continue;const[x,y]=E(s,e.x,e.y);c.save();c.globalAlpha=1-k;c.lineWidth=L.H*.008*(1-k)+1;c.strokeStyle=e.col;c.beginPath();c.arc(x,y,s.ppm*(.15+k*.9),0,TAU);c.stroke();c.restore()}
  G.eclats=G.eclats.filter(e=>T-e.t<1.4);
  if(G.zone&&ph==='fouille'){const zo=G.zone,k=T-zo.t;if(k>26)G.zone=null;else{const[x,y]=E(s,zo.x,zo.y);c.save();c.setLineDash([s.ppm*.12,s.ppm*.09]);c.lineDashOffset=-T*s.ppm*.2;c.lineWidth=Math.max(3,L.H*.005);c.strokeStyle=zo.col;c.globalAlpha=.55+.35*Math.sin(T*4);c.beginPath();c.arc(x,y,s.ppm*.85,0,TAU);c.stroke();c.restore()}}}

/* ---------- les écrans ---------- */
function mur6(r,T,o={}){const nc=r.w>r.h*1.9?3:r.w>r.h*.62?2:1,nl=6/nc,gap=Math.min(r.w,r.h)*.035,cw=(r.w-gap*(nc-1))/nc,ch=(r.h-gap*(nl-1))/nl;
  for(let i=0;i<6;i++){const s=SUSPECTS[i],x=r.x+(i%nc)*(cw+gap),y=r.y+(i/nc|0)*(ch+gap),acc=o.accuse===i,k=o.app?clamp((T-t0-i*.22)*2.5,0,1):1;if(k<=0)continue;c.save();c.globalAlpha=k;
    fiche(x,y,cw,ch,acc?ROUGE:JAUNE,.94);const pad=Math.min(cw,ch)*.06,ph_=ch-2*pad,pw=Math.min(ph_*.84,cw*.46);portrait(i,x+pad,y+pad,pw,ph_,{col:acc?ROUGE:undefined});
    const tx=x+pad*2+pw,tw=cw-pw-pad*3,z=Math.min(ch*.17,tw*.2);ecrit(s.nom.split(' ')[0],tx,y+ch*.17,z,CLAIR,tw,MA,'left');ecrit(s.nom.split(' ')[1],tx,y+ch*.17+z*1.08,z,CLAIR,tw,MA,'left');
    bloc(s.role,tx+tw/2,y+ch*.58,tw,ch*.26,z*.66,DOUX,BA,500,'left');
    if(o.voix){const n=o.voix[i];if(n){const zb=ch*.17;c.fillStyle=acc?ROUGE:'#2a2f3a';c.beginPath();c.roundRect(tx,y+ch*.74,Math.min(tw,zb*4.6),zb*1.2,zb*.3);c.fill();ecrit(plur(n,'voix').replace('voixs','voix'),tx+Math.min(tw,zb*4.6)/2,y+ch*.74+zb*.64,zb*.72,'#fff',Math.min(tw,zb*4.6)*.9)}}
    if(acc)tampon('ACCUSÉ',x+pad+pw*.5,y+ch*.6,ch*.13,ROUGE,-.22,clamp((T-t0-1)*2,0,1));
    c.restore()}}
function scene(){const T=now(),W=hud.width,H=hud.height,L=cadre(),A=G.A,P_=presents(),dt=Math.min(.1,T-(scene.t||T));scene.t=T;
  for(const p of J.values()){const k=1-Math.exp(-dt*(p.direct?30:14));p.ax+=(p.x-p.ax)*k;p.ay+=(p.y-p.ay)*k}
  c.fillStyle=NUIT;c.fillRect(0,0,W,H);
  /* le message du bandeau */
  if(G.msg&&T-G.msg.t>(G.msgs.length>1?Math.min(G.msg.d,4.5):G.msg.d))G.msg=null;if(!G.msg&&G.msgs.length){G.msg=G.msgs.shift();G.msg.t=T}
  if(ph==='attente'){salle(L,T,{voile:'rgba(5,7,11,.62)'});
    const n=P_.length,hr_=L.hb*.5;ruban(0,L.hb*.06,W,hr_,'SCÈNE DE CRIME  —  NE PAS FRANCHIR',T);
    ecrit('LA SCÈNE DE CRIME',W/2,L.hb*.06+hr_+H*.085,Math.min(H*.12,W*.085),CLAIR,W*.94,ST);
    bloc('Un antiquaire, six suspects, une pièce qui sait tout. Chaque téléphone devient un outil de la police scientifique.',W/2,L.hb*.06+hr_+H*.195,Math.min(W*.9,H*1.5),H*.1,H*.038,DOUX,BA,500);
    const y1=L.hb*.06+hr_+H*.27,h1=H-L.hr-L.m*2-y1,large=W>H*1.2,wq=large?Math.min(W*.36,h1*1.02):W*.9,hq=large?h1:h1*.56,xq=large?W/2-wq-L.m:(W-wq)/2;
    fiche(xq,y1,wq,hq,JAUNE,.95);const q=qr(),qs=Math.min(hq*.62,wq*.7),qx=xq+(wq-qs)/2,qy=y1+hq*.05;c.fillStyle='#fff';c.beginPath();c.roundRect(qx-qs*.04,qy-qs*.04,qs*1.08,qs*1.08,qs*.03);c.fill();c.imageSmoothingEnabled=false;c.drawImage(q,qx,qy,qs,qs);c.imageSmoothingEnabled=true;
    bloc(complet?'La brigade est au complet : douze enquêteurs.':'Visez ce code avec l’appareil photo de votre téléphone',xq+wq/2,qy+qs*1.04+(hq-qs*1.09-hq*.05)*.36,wq*.9,(hq-qs*1.09)*.5,H*.036,CLAIR,BA,700);
    ecrit(relaisOk<0?'Connexion au relais…':'Salle '+code+'   ·   1 à 12 joueurs',xq+wq/2,y1+hq-(hq-qs*1.09)*.2,H*.026,DOUX,wq*.9,BA,'center',500);
    const xl=large?W/2+L.m:xq,yl=large?y1:y1+hq+L.m,wl=wq,hl=large?hq:h1-hq-L.m;fiche(xl,yl,wl,hl,JAUNE,.95);
    ecrit(n?'LA BRIGADE':'EN ATTENTE D’ENQUÊTEURS',xl+wl/2,yl+hl*.09,Math.min(hl*.09,H*.04),JAUNE,wl*.9,ST);
    if(n){const nc=n>6?3:2,nl=Math.ceil(Math.max(n,nc*2)/nc),gx=wl*.03,cw=(wl*.92-gx*(nc-1))/nc,ch=Math.min((hl*.58)/nl,H*.06);P_.sort((a,b)=>a.arr-b.arr).forEach((p,i)=>{const x=xl+wl*.04+(i%nc)*(cw+gx),y=yl+hl*.18+(i/nc|0)*ch*1.12;c.fillStyle='rgba(243,239,226,.07)';c.beginPath();c.roundRect(x,y,cw,ch,ch*.3);c.fill();c.fillStyle=teinte(p);c.beginPath();c.arc(x+ch*.5,y+ch*.5,ch*.26,0,TAU);c.fill();ecrit(p.n,x+ch*.95,y+ch*.54,ch*.52,CLAIR,cw-ch*(p.pret?1.9:1.1),BA,'left');if(p.pret)C.icone(c,'ok',x+cw-ch*.5,y+ch*.5,ch*.5,VERT,3)});
      const r=Math.max(0,Math.ceil(departA-T));bloc(nImg?(G.rejoue?'Nouvelle affaire dans '+r+' s':'L’enquête commence dans '+r+' s')+(P_.every(p=>p.pret)?'':'  ·  touchez « Prêt » pour partir plus vite'):'Chargement de la pièce…',xl+wl/2,yl+hl*.9,wl*.92,hl*.16,H*.034,JAUNE,BA,700)}
    else bloc('Dès le premier téléphone, l’enquête se prépare. Personne n’a besoin de rester à l’ordinateur.',xl+wl/2,yl+hl*.55,wl*.84,hl*.6,H*.036,DOUX,BA,500);
    rappelBas(L,'Scannez le code pour entrer dans la brigade');return}
  if(!A)return;
  if(ph==='brief'){const r=Math.max(0,BRIEF-(T-t0));bandeau(L,T,'AFFAIRE MAGOT','Minuit passé. Hector Magot, antiquaire, gît dans son bureau. Six suspects, aucun aveu. La pièce, elle, va parler.',JAUNE,{chrono:r,sous:'DÉBUT DE L’ENQUÊTE'});
    const z=L.zone,large=z.w>z.h*1.25,rs=large?{x:z.x,y:z.y,w:z.w*.6,h:z.h}:{x:z.x,y:z.y,w:z.w,h:z.h*.58},ro=large?{x:z.x+z.w*.6+L.m,y:z.y,w:z.w*.4-L.m,h:z.h}:{x:z.x,y:z.y+z.h*.58+L.m,w:z.w,h:z.h*.42-L.m};
    mur6(rs,T,{app:1});fiche(ro.x,ro.y,ro.w,ro.h,JAUNE,.94);const zt=Math.min(ro.h*.075,H*.04);ecrit('VOS OUTILS',ro.x+ro.w/2,ro.y+zt*1.0,zt,JAUNE,ro.w*.9,ST);
    const nc=large?1:2,nl=6/nc,cw=(ro.w*.94)/nc,ch=(ro.h-zt*2.1)/nl;ORDRE.forEach((o,i)=>{const x=ro.x+ro.w*.03+(i%nc)*cw,y=ro.y+zt*1.9+(i/nc|0)*ch,ot=OUTILS[o],ic=Math.min(ch*.7,cw*.16),Lh=tient(o);C.icone(c,o,x+ic*.7,y+ch/2,ic,ot.coul,2);
      ecrit(ot.nom.toUpperCase(),x+ic*1.5,y+ch*.3,Math.min(ch*.27,H*.032),CLAIR,cw-ic*1.7,BA,'left');ecrit((ot.cherche?'Trouve':'Analyse')+'   ·   '+(Lh.length?noms(Lh):'…'),x+ic*1.5,y+ch*.68,Math.min(ch*.25,H*.028),ot.cherche?JAUNE:VERT,cw-ic*1.7,BA,'left',500)});
    rappelBas(L,'Regardez votre téléphone : chacun a son outil');return}
  if(ph==='fouille'){const r=Math.max(0,G.fin-T),nA=A.pistes.filter(q=>q.e===2).length,M=G.msg;
    bandeau(L,T,null,M?M.x:CONSEILS[(T/7|0)%CONSEILS.length],M?M.col:DOUX,{chrono:r,sous:'AFFAIRE MAGOT',qr:1});
    salle(L,T);c.save();c.beginPath();c.rect(L.s.x,L.s.y,L.s.w,L.s.h);c.clip();const Lp=P_.filter(p=>p.o);for(const p of Lp)effet(p,L,T);marqueurs(L,T);for(const p of Lp)insigne(p,L,T);c.restore();
    suspects(L.g);indices(L.d,T);
    const na=P_.filter(p=>p.acc).length;rappelBas(L,mmss(r)+'   ·   '+plur(nA,'indice')+' sur 6'+(na?'   ·   '+na+' sur '+seuilAcc(P_.length)+' veulent accuser':''));return}
  if(ph==='vote'){const r=Math.max(0,VOTE-(T-t0)),nv=P_.filter(p=>p.vote>=0).length;
    bandeau(L,T,G.raison==='temps'?'LE COMMISSAIRE VEUT UN NOM !':'QUI A TUÉ HECTOR MAGOT ?','Votez sur vos téléphones. '+nv+' sur '+P_.length+(nv>1?' ont voté.':' a voté.'),ROUGE,{chrono:r,sous:'ACCUSATION'});
    const z=L.zone,large=z.w>z.h*1.25,rs=large?{x:z.x,y:z.y,w:z.w*.72,h:z.h}:{x:z.x,y:z.y,w:z.w,h:z.h*.64},ri=large?{x:z.x+z.w*.72+L.m,y:z.y,w:z.w*.28-L.m,h:z.h}:{x:z.x,y:z.y+z.h*.64+L.m,w:z.w,h:z.h*.36-L.m};
    mur6(rs,T);indices(ri,T);rappelBas(L,'Votez sur vos téléphones  ·  '+mmss(r),ROUGE);return}
  /* verdict : l'accusé, la reconstitution, le coupable, le bilan */
  const v=G.v,S=G.stats,cou=SUSPECTS[A.coupable];
  if(v.e===0){bandeau(L,T,G.accuse<0?'PERSONNE N’A VOTÉ…':'VOUS ACCUSEZ '+SUSPECTS[G.accuse].nom.toUpperCase(),'Voyons ce que la pièce en dit : elle va rejouer le crime.',ROUGE);mur6(L.zone,T,{accuse:G.accuse,voix:G.voix});rappelBas(L,G.accuse<0?'Personne n’a voté…':'Accusé : '+SUSPECTS[G.accuse].nom,ROUGE);return}
  if(v.e===1){const et=v.etapes[v.k],q=et.q,k=(T-v.t)/et.d,vu=q.e===2;bandeau(L,T,'RECONSTITUTION  '+(v.k+1)+' / '+v.etapes.length,(vu?'':'Indice manqué. ')+C.recit(q),vu?JAUNE:ROUGE);
    salle(L,T,{sombre:'#241c78'});const s=L.s;c.save();c.beginPath();c.rect(s.x,s.y,s.w,s.h);c.clip();c.globalCompositeOperation='lighter';if(UVC)c.drawImage(UVC,s.x,s.y,s.w,s.h);c.globalCompositeOperation='source-over';
    /* le projecteur sur la piste du moment */
    const[x,y]=E(s,q.x,q.y),R=s.ppm*(.75+.05*Math.sin(T*3));c.save();c.beginPath();c.arc(x,y,R,0,TAU);c.clip();if(IMG.complete&&IMG.naturalWidth)c.drawImage(IMG,s.x,s.y,s.w,s.h);c.globalCompositeOperation='lighter';c.globalAlpha=.5;if(UVC)c.drawImage(UVC,s.x,s.y,s.w,s.h);c.restore();
    c.lineWidth=Math.max(3,H*.005);c.strokeStyle=vu?JAUNE:ROUGE;c.beginPath();c.arc(x,y,R,0,TAU);c.stroke();
    /* quelqu'un marche le long des traces */
    if(q.type==='pas'){const Lp=C.pasDe(A.chemin),i=Math.min(Lp.length-1,k*1.15*Lp.length|0),[fx,fy]=E(s,Lp[i][0],Lp[i][1]);c.fillStyle='#d6f6ff';c.shadowColor='#5fd2ff';c.shadowBlur=H*.03;c.beginPath();c.arc(fx,fy,s.ppm*.09,0,TAU);c.fill();c.shadowBlur=0}
    marqueurs(L,T,{tous:1});c.restore();suspects(L.g);indices(L.d,T,{ici:q.i});
    rappelBas(L,'La pièce rejoue le crime…');return}
  const ok=S.ok;
  if(v.e===2){const k=T-v.t,roule=k<2.4;bandeau(L,T,roule?'LE COUPABLE EST…':'COUPABLE : '+cou.nom.toUpperCase(),roule?'':cou.mob[A.mobile][1],roule?JAUNE:(ok?VERT:ROUGE));
    const z=L.zone,large=z.w>z.h*1.2,hc=large?z.h*.94:z.h*.56,wc=hc*.84,xc=large?z.x+z.w*.27-wc/2:z.x+(z.w-wc)/2,yc=z.y+(large?z.h*.03:0);
    const i=roule?(T*9|0)%6:A.coupable;fiche(xc-hc*.03,yc-hc*.03,wc+hc*.06,hc*1.06,roule?JAUNE:(ok?VERT:ROUGE),.95);portrait(i,xc,yc,wc,hc);
    if(!roule){tampon('COUPABLE',xc+wc/2,yc+hc*.74,hc*.13,ROUGE,-.18,clamp((k-2.4)*2.2,0,1));
      const xt=large?z.x+z.w*.54:z.x,wt=large?z.w*.45:z.w,yt=large?z.y:yc+hc*1.08,ht=large?z.h:z.y+z.h-yt;
      ecrit(ok?'AFFAIRE RÉSOLUE !':'ERREUR JUDICIAIRE',xt+wt/2,yt+ht*.16,Math.min(ht*.17,wt*.1),ok?VERT:ROUGE,wt,ST);
      bloc(ok?'Bien vu, la brigade. '+cou.nom+' dormira en prison.':(G.accuse<0?'Personne n’a été accusé : ':'Vous avez accusé '+SUSPECTS[G.accuse].nom+', qui n’y était pour rien : ')+cou.nom+' court toujours.',xt+wt/2,yt+ht*.36,wt*.92,ht*.22,Math.min(H*.044,ht*.09),CLAIR,BA,700);
      fiche(xt+wt*.04,yt+ht*.52,wt*.92,ht*.44,JAUNE,.94);ecrit('LE MOBILE : '+TRAITS.mobile.val[A.mobile].toUpperCase(),xt+wt/2,yt+ht*.6,Math.min(ht*.07,wt*.06),JAUNE,wt*.84,ST);bloc(cou.role+'. '+cou.mob[A.mobile][1],xt+wt/2,yt+ht*.79,wt*.84,ht*.26,Math.min(H*.04,ht*.075),CLAIR,MA)}
    rappelBas(L,roule?'Le coupable est…':'Coupable : '+cou.nom,ok?VERT:ROUGE);return}
  /* le bilan : la médaille, ou le procès-verbal et son gage */
  bandeau(L,T,ok?'FÉLICITATIONS DU COMMISSAIRE':'PROCÈS-VERBAL D’ERREUR JUDICIAIRE',S.grade+'   ·   '+plur(S.nA,'indice')+' analysé'+(S.nA>1?'s':'')+' sur 6   ·   '+mmss(S.temps).replace(':',' min ')+' s',ok?VERT:ROUGE,{chrono:Math.max(0,v.dB-(T-v.t)),sous:'NOUVELLE AFFAIRE'});
  {const z=L.zone,large=z.w>z.h*1.2,rg=large?{x:z.x,y:z.y,w:z.w*.42,h:z.h}:{x:z.x,y:z.y+z.h*.56+L.m,w:z.w,h:z.h*.44-L.m},rd=large?{x:z.x+z.w*.42+L.m,y:z.y,w:z.w*.58-L.m,h:z.h}:{x:z.x,y:z.y,w:z.w,h:z.h*.56};
    fiche(rg.x,rg.y,rg.w,rg.h,JAUNE,.94);ecrit('RAPPORT D’ENQUÊTE',rg.x+rg.w/2,rg.y+rg.h*.09,Math.min(rg.h*.08,rg.w*.08),JAUNE,rg.w*.9,ST);
    const Lg=['Coupable : '+cou.nom,'Accusé : '+(G.accuse<0?'personne':SUSPECTS[G.accuse].nom),'Indices analysés : '+S.nA+' sur 6','Fausses alertes : '+S.nL,S.limier?'Meilleur limier : '+S.limier.n+' ('+plur(S.limier.tr,'trouvaille')+')':'',S.labo?'As du labo : '+S.labo.n+' ('+plur(S.labo.an,'analyse')+')':'',S.gaffeur?'Roi des fausses alertes : '+S.gaffeur.n:'',ok&&G.nouveauRecord?'Record de la maison battu !':''].filter(Boolean);
    const zl=Math.min(rg.h*.74/Lg.length*.62,H*.04);Lg.forEach((l,i)=>ecrit(l,rg.x+rg.w*.07,rg.y+rg.h*.22+i*zl*1.62,zl,i===0?(ok?VERT:ROUGE):CLAIR,rg.w*.86,MA,'left'));
    if(ok){/* la médaille */
      const cx=rd.x+rd.w/2,cy=rd.y+rd.h*.42,R=Math.min(rd.w,rd.h)*.24;c.save();c.translate(cx,cy);for(let i=0;i<16;i++){c.rotate(TAU/16);c.fillStyle='rgba(245,196,0,'+(.1+.06*Math.sin(T*2+i))+')';c.beginPath();c.moveTo(0,0);c.lineTo(-R*.22,-R*2.1);c.lineTo(R*.22,-R*2.1);c.fill()}c.restore();
      c.fillStyle='#b3261e';c.beginPath();c.moveTo(cx-R*.5,cy-R*1.75);c.lineTo(cx-R*.05,cy-R*1.75);c.lineTo(cx+R*.2,cy-R*.6);c.lineTo(cx-R*.3,cy-R*.6);c.fill();c.fillStyle='#1f3f8a';c.beginPath();c.moveTo(cx+R*.5,cy-R*1.75);c.lineTo(cx+R*.05,cy-R*1.75);c.lineTo(cx-R*.2,cy-R*.6);c.lineTo(cx+R*.3,cy-R*.6);c.fill();
      const g=c.createRadialGradient(cx-R*.3,cy-R*.3,R*.1,cx,cy,R);g.addColorStop(0,'#fff3c4');g.addColorStop(.5,'#e0aa48');g.addColorStop(1,'#8a5a1c');c.fillStyle=g;c.beginPath();c.arc(cx,cy,R,0,TAU);c.fill();c.lineWidth=R*.06;c.strokeStyle='#6a4410';c.beginPath();c.arc(cx,cy,R*.82,0,TAU);c.stroke();C.icone(c,'loupe',cx,cy,R*1.05,'#5a3a10',2.4);
      ecrit(S.grade.toUpperCase(),cx,rd.y+rd.h*.78,Math.min(rd.h*.085,rd.w*.07),JAUNE,rd.w*.94,ST);bloc('Affaire bouclée en '+mmss(S.temps).replace(':',' min ')+' s. Le commissaire paie sa tournée… de café.',cx,rd.y+rd.h*.9,rd.w*.9,rd.h*.12,H*.036,CLAIR,BA,500)}
    else{/* le procès-verbal, sous le gyrophare */
      const bleu=T*1.6%1<.5;for(const[k,col] of[[-1,bleu?'rgba(60,110,255,.3)':'rgba(255,60,50,.08)'],[1,bleu?'rgba(60,110,255,.08)':'rgba(255,60,50,.3)']]){const gx=rd.x+rd.w/2+k*rd.w*.45,g=c.createRadialGradient(gx,rd.y,0,gx,rd.y,rd.h*.9);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(rd.x,rd.y,rd.w,rd.h)}
      const pw=Math.min(rd.w*.86,rd.h*1.25),phh=Math.min(rd.h*.9,pw*.82),px=rd.x+(rd.w-pw)/2,py=rd.y+(rd.h-phh)/2;c.save();c.translate(px+pw/2,py+phh/2);c.rotate(-.025);c.translate(-pw/2,-phh/2);c.fillStyle='#efe7d0';c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=H*.03;c.beginPath();c.roundRect(0,0,pw,phh,phh*.02);c.fill();c.shadowBlur=0;
      c.fillStyle='#b3261e';c.fillRect(0,0,pw,phh*.17);ecrit('CONTRAVENTION',pw/2,phh*.09,phh*.1,'#fff',pw*.9,ST);ecrit('Motif : accusation d’'+(G.accuse>=0&&SUSPECTS[G.accuse].sexe==='F'?'une innocente':'un innocent')+'. Amende à payer sur-le-champ :',pw/2,phh*.25,phh*.055,'#5a5346',pw*.9,MA);
      bloc(G.gage.replace('%',G.accuse<0?'Hector':SUSPECTS[G.accuse].court),pw/2,phh*.56,pw*.86,phh*.46,phh*.092,'#1c1a16',MA);c.strokeStyle='#b9b09a';c.lineWidth=1.5;c.setLineDash([6,5]);c.beginPath();c.moveTo(pw*.06,phh*.85);c.lineTo(pw*.94,phh*.85);c.stroke();c.setLineDash([]);ecrit('Le commissaire divisionnaire',pw*.3,phh*.92,phh*.045,'#5a5346',pw*.5,MA);tampon('À PAYER',pw*.78,phh*.9,phh*.07,'#b3261e',-.12,clamp((T-v.t-.6)*2,0,1));c.restore()}
    rappelBas(L,ok?'Affaire résolue !  '+S.grade:'Erreur judiciaire : un gage pour l’équipe',ok?VERT:ROUGE)}}
function image(){scene()}

/* ---------- boucle ---------- */
function boucle(){tick();image();requestAnimationFrame(boucle)}
/* l'onglet caché n'anime plus rien : la partie continue quand même */
setInterval(()=>{if(document.hidden)tick()},500);
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
const libDuree=()=>{$('duree').textContent=DUREES[regl][0]+' ('+DUREES[regl][1]+' min)'};libDuree();$('duree').onclick=()=>{regl=(regl+1)%3;ls('cr_regl',regl);libDuree()};
$('nouveau').onclick=()=>{code=gen();ls('cr_code',code);for(const p of J.values())fermeDirect(p);J.clear();G.rejoue=false;accueil();relais()};
GEOGAME.commandes({actif:()=>ph==='attente'?presents().length>0:ph==='brief'||ph==='verdict',suite(){if(ph==='attente')departA=now();else if(ph==='brief')t0-=999;else G.v.t-=999},nom:()=>ph==='attente'?'Commencer l’enquête':'Passer'}); // touches communes
window.__ecran={J,G,C,recoit,lance,fouille,vote,verdict,accueil,tick,image,trouve,analyse,leurre,aide,repartit,presents,cadre,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get nImg(){return nImg},
  /* pour les bancs : avancer le temps de s secondes */
  avance(s){t0-=s;if(departA)departA-=s;G.fin-=s;G.dernier-=s;if(G.v)G.v.t-=s;if(G.zone)G.zone.t-=s;if(G.msg)G.msg.t-=s;if(G.complet)G.complet-=s;if(G.A)for(const q of G.A.pistes)if(q.t)q.t-=s;for(const p of J.values())p.tv-=s}};
taille();accueil();relais();if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('20px "Saira Stencil One"'),document.fonts.load('700 20px "Barlow Semi Condensed"'),document.fonts.load('500 20px "Barlow Semi Condensed"'),document.fonts.load('20px "Special Elite"')]).catch(()=>{});
requestAnimationFrame(boucle);
}
