/* L'imposteur : l'écran projeté au sol, ou au mur et sur une télé (MUR : tout se lit dans un seul sens). Il distribue les mots secrets, appelle chaque joueur, chronomètre, compte les votes,
   démasque et donne les points. Personne n'a besoin de toucher l'ordinateur. Le mot et le nom de l'imposteur ne partent
   jamais dans le message commun : chaque téléphone reçoit son secret sur son propre canal. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,now=()=>performance.now()/1000+saut,melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
let saut=0;/* avance de l'horloge, pour les essais */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('im_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('im_code',code)}
const REG={manches:4,epreuves:'melange',mode:'mixte',temps:1,musique:1};try{Object.assign(REG,JSON.parse(ls('im_reg')||'{}'))}catch(e){}
const MIN=3,MAX=12;
const lecture=t=>clamp(3.5+String(t).split(/\s+/).length*.55,6,24)*Math.max(1,REG.temps);
/* pioche sans répétition, gardée d'une soirée à l'autre pour ne pas retomber sur les mêmes mots */
let vus=[];try{vus=JSON.parse(ls('im_vus')||'[]')}catch(e){}

/* ---------- joueurs et téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1;
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/a/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
const presents=()=>[...J.values()].filter(p=>now()-p.vu<14),la=id=>{const p=J.get(id);return !!p&&now()-p.vu<14},nom=id=>J.get(id)?.n||'?',coul=id=>J.get(id)?.c??0;
function nomLibre(n,id){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.n));if(!pris.has(n))return n;for(let i=2;;i++){const m=n.slice(0,10)+' '+i;if(!pris.has(m))return m}}
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(!p){if(J.size>=MAX){publie('/r/'+m.id,{plein:1});return}
    /* chacun son masque : la couleur demandée si elle est libre, sinon une autre */
    const pris=new Set([...J.values()].map(q=>q.c));let c=clamp(m.c|0,0,11);if(pris.has(c))c=hasard([...Array(12).keys()].filter(k=>!pris.has(k)));
    p={id:m.id,c,pts:0,gain:0,imp:0,fait:new Map(),pret:false};J.set(m.id,p);SON.entree();if(ph==='attente'&&depart)depart=Math.max(depart,now()+14)}
  p.vu=now();const n=nettoie(m.n);if(p.brut!==n){p.brut=n;p.n=nomLibre(n,p.id)}
  if(ma&&ma.ids.includes(p.id)&&secretDe(p.id).u!==m.s)publie('/r/'+p.id,{sec:secretDe(p.id)});
  if(t.includes('/a/')&&typeof m.k==='string'&&m.k.length<20){if(!p.fait.has(m.k)){p.fait.set(m.k,1);if(p.fait.size>40)p.fait.delete(p.fait.keys().next().value);ACTIONS[m.t]?.(p,m);diffuse(true)}publie('/r/'+p.id,{k:m.k})}}
const joue=p=>ma&&ma.ids.includes(p.id);
const ACTIONS={
  pret(p){if(ph==='attente'||ph==='gage'||ph==='podium'){p.pret=true;SON.tic()}else if((ph==='secret'||ph==='debat')&&joue(p)&&!ma.prets.has(p.id)){ma.prets.add(p.id);SON.tic()}},
  fini(p){if(ph==='tour'&&ma.ordre[ma.i]===p.id&&now()-t0>1.5)tourSuivant()},
  vote(p,m){if(ph!=='vote'||!joue(p)||m.v===p.id||!ma.ids.includes(m.v))return;const neuf=!ma.votes.has(p.id);ma.votes.set(p.id,m.v);if(neuf){SON.cire();SCENE.aVote(p.c,TS())}},
  devine(p,m){if(ph==='chance'&&p.id===ma.imp&&ma.choix[m.i]&&ma.devine===null){ma.devine=ma.choix[m.i].m;finChance()}},
  quitte(p){if(!joue(p)||ph==='podium'||ph==='gage')J.delete(p.id);else p.vu=-99}};
/* ce que reçoit un seul téléphone ; u change dès que le contenu change */
function secretDe(id){const s=id===ma.imp,fin=['chance'].includes(ph)&&s;return{u:ma.uid+(fin?'c':''),mot:s?ma.motImp?.m??null:ma.mot.m,e:s?ma.motImp?.e??'🎭':ma.mot.e,th:ma.th.t,ch:fin?ma.choix.map(x=>[x.m,x.e]):0}}

/* ---------- la partie ---------- */
let ph='attente',t0=now(),depart=0,ma=null,no=0,total=REG.manches,prog=[],gage=null,partie=0,classe=[],flash=0,annoncePhoto=-1;
const BANC=()=>presents().slice(0,MAX);
function phase(n){ph=n;t0=now();if(n==='debat')ma.prets.clear();$('suite').hidden=n==='attente';MUS.regle();diffuse(true);
  if(ma&&n==='chance')publie('/r/'+ma.imp,{sec:secretDe(ma.imp)})}
/* le programme alterne une épreuve où l'on parle et une où l'on bouge ; la première manche est la plus simple */
function programme(){const b=melange(BOUGE),p=melange(PARLE),L=[];for(let i=0;i<total;i++){const parle=REG.epreuves==='mots'||REG.epreuves==='melange'&&i%3===0,S=parle?p:b;L.push(S[(parle&&REG.epreuves==='melange'?i/3|0:i)%S.length])}return L}
function nouvellePartie(){partie++;no=0;total=REG.manches;prog=window.__prog||programme();for(const p of J.values()){p.pts=0;p.gain=0;p.imp=0;p.pret=false}SCENE.carteOff(TS());manche()}
function manche(){const L=BANC();SCENE.effaceVotes();SCENE.finRevele();SCENE.carteOff(TS());if(L.length<MIN){ma=null;depart=0;for(const p of J.values())p.pret=false;return phase('attente')}
  no++;const ep=prog[no-1]||'mot',voisin=REG.mode==='voisin'||REG.mode==='mixte'&&(no===2||no>2&&Math.random()<.5);
  /* thème compatible avec l'épreuve, famille pas encore vue */
  let F=[];for(const T of THEMES)if(T.ep.includes(ep)&&(!ma||T!==ma.th))T.g.forEach((g,i)=>F.push({T,g,k:T.t+i}));let N=F.filter(f=>!vus.includes(f.k));if(!N.length){const k=new Set(F.map(f=>f.k));vus=vus.filter(v=>!k.has(v));N=F}
  const th0=hasard([...new Set(N.map(f=>f.T))]),f=hasard(N.filter(x=>x.T===th0));vus.push(f.k);ls('im_vus',JSON.stringify(vus.slice(-90)));
  const[mot,autre]=melange(f.g),ids=L.map(p=>p.id);
  /* qui est l'imposteur : au hasard, un peu moins souvent celui qui l'a déjà été */
  const po=L.map(p=>1/(1+1.6*p.imp));let r=Math.random()*po.reduce((a,b)=>a+b,0),k=0;while(k<L.length-1&&(r-=po[k])>0)k++;const imp=ids[k];L[k].imp++;
  let ordre=melange(ids);if(!voisin&&ordre[0]===imp){ordre.push(ordre.shift())}/* celui qui n'a pas de mot n'ouvre jamais la manche */
  const tours=ids.length<=4&&!EPREUVES[ep].ensemble?2:1;ordre=[].concat(...Array(tours).fill(ordre));
  const leurres=melange(f.T.g.flat().filter(x=>x.m!==mot.m&&(!voisin||x.m!==autre.m))),proches=leurres.filter(x=>f.g.includes(x));
  ma={uid:Math.random().toString(36).slice(2,8),no,ep,voisin,th:f.T,mot,motImp:voisin?autre:null,imp,ids,ordre,i:0,tours,q:ep==='phrase'?hasard(DEBUTS):'',prets:new Set(),votes:new Map(),choix:melange([mot,...proches,...leurres.filter(x=>!f.g.includes(x))].slice(0,6)),devine:null,etapes:[],et:0,pose:0,accuse:null};
  if(ep==='phrase')ma.qs=melange(DEBUTS);for(const p of J.values())p.gain=0;SON.gong();phase('secret');for(const id of ids)publie('/r/'+id,{sec:secretDe(id)})}
const E=()=>EPREUVES[ma.ep];
const DUREES={secret:()=>Math.max(20,lecture(E().q)+8)*REG.temps,tour:()=>(E().d-(ma?.ids.length>7?4:0))*REG.temps,debat:()=>(ma?.ids.length>6?45:35)*REG.temps,vote:()=>30*REG.temps,depouille:()=>1.6+(ma?.votes.size||0)*.75,chance:()=>20*REG.temps,bilan:()=>15*REG.temps,podium:()=>14,gage:()=>gage?lecture(gage.g[1])+26:20},duree=()=>DUREES[ph]?.()||0;
function apresSecret(){ma.i=0;if(E().ensemble){ma.pose=0;annoncePhoto=-1;return phase('ensemble')}SON.appel();phase('tour')}
function tourSuivant(){ma.i++;if(ma.i>=ma.ordre.length)return phase('debat');SON.appel();phase('tour')}
const POSE=9,TIENS=6;/* photo de groupe : compte à rebours puis immobilité */
function depouille(){const T=TS(),V=melange([...ma.votes]),n={};for(const[,v]of V)n[v]=(n[v]||0)+1;const rang={};V.forEach(([q,v],i)=>{const r=rang[v]=(rang[v]??-1)+1;SCENE.aVote(coul(q),T-9);setTimeout(()=>{if(ma&&ph==='depouille'){SCENE.depose(coul(q),coul(v),r,n[v],TS());setTimeout(()=>SON.cire(),650)}},400+i*750)});
  const L=Object.entries(n).sort((a,b)=>b[1]-a[1]);ma.compte=n;ma.accuse=L.length&&(L.length<2||L[0][1]>L[1][1])?L[0][0]:null;phase('depouille')}
function verdict(){ma.etapes=[];if(ma.accuse)ma.etapes.push(ma.accuse);if(ma.accuse!==ma.imp)ma.etapes.push(ma.imp);ma.et=0;etape()}
function etape(){const id=ma.etapes[ma.et];SCENE.revele(coul(id),id===ma.imp,TS());ma.sonne=false;SON.roulement(SCENE.DR-.5);phase('verdict')}
function finEtape(){SCENE.finRevele();ma.et++;if(ma.et<ma.etapes.length)return etape();if(ma.accuse===ma.imp&&la(ma.imp)){SCENE.effaceVotes();return phase('chance')}bilan()}
function finChance(){SON[ma.devine===ma.mot.m?'fanfare':'trombone']();bilan()}
function bilan(){const pris=ma.accuse===ma.imp;for(const id of ma.ids){const p=J.get(id);if(!p)continue;p.gain=id===ma.imp?(pris?(ma.devine===ma.mot.m?2:0):3):ma.votes.get(id)===ma.imp?2:0;p.pts+=p.gain}
  SCENE.effaceVotes();SCENE.carteOn(ma.mot.m,ma.mot.e,'Le mot secret',TS());phase('bilan')}
function apresBilan(){SCENE.carteOff(TS());if(no<total)return manche();
  classe=[...J.values()].filter(p=>p.n).sort((a,b)=>b.pts-a.pts);ma=null;SON.fanfare();confettis();for(const p of J.values())p.pret=false;phase('podium')}
let paquet=[];
function apresPodium(){const bas=classe.length?classe[classe.length-1].pts:0,L=classe.filter(p=>p.pts===bas&&J.has(p.id));if(!L.length||bas===classe[0].pts)return repos();if(!paquet.length)paquet=melange(GAGES);const p=hasard(L);gage={id:p.id,n:p.n,g:paquet.pop()};SON.trombone();SCENE.carteOn(gage.n,gage.g[0],'Le gage de la partie',TS());phase('gage')}
function repos(){gage=null;ma=null;SCENE.carteOff(TS());depart=0;phase('attente')}
/* bouton « Passer » : avance d'une étape */
function passe(){({secret:apresSecret,tour:tourSuivant,ensemble:()=>phase('debat'),debat:()=>phase('vote'),vote:depouille,depouille:verdict,verdict:finEtape,chance:finChance,bilan:apresBilan,podium:apresPodium,gage:repos})[ph]?.()}
const actifs=()=>ma?ma.ids.filter(la):[];
function tick(){const T=now(),e=T-t0,D=duree();
  for(const p of J.values())if(T-p.vu>(ma&&ma.ids.includes(p.id)?240:ph==='attente'?25:60))J.delete(p.id);
  if(ph==='attente'){const L=presents();if(L.length<MIN)depart=0;else{if(!depart)depart=T+(partie?22:30);if(L.every(p=>p.pret)&&depart>T+4)depart=T+4;if(T>=depart)nouvellePartie()}}
  else if(ph==='secret'){const A=actifs();if(e>=D||e>7&&A.length&&A.every(i=>ma.prets.has(i)))apresSecret()}
  else if(ph==='tour'){if(e>=D||e>5&&!la(ma.ordre[ma.i]))tourSuivant()}
  else if(ph==='ensemble'){const c=POSE+TIENS,k=Math.floor(e/c),u=e%c;if(k>=E().ensemble)phase('debat');else{ma.pose=k;const s=Math.ceil(POSE-u);if(u<POSE){if(s<=3&&annoncePhoto!==k*10+s){annoncePhoto=k*10+s;SON.tic()}}else if(annoncePhoto!==k*10+9){annoncePhoto=k*10+9;flash=T;SON.declic();diffuse(true)}MUS.regle(u<POSE)}}
  else if(ph==='debat'){const A=actifs();if(e>=D||e>5&&A.length&&A.every(i=>ma.prets.has(i)))phase('vote')}
  else if(ph==='vote'){const A=actifs();if(e>=D||e>2&&A.length&&A.every(i=>ma.votes.has(i)))depouille()}
  else if(ph==='depouille'){if(e>=D)verdict()}
  else if(ph==='verdict'){if(!ma.sonne&&e>SCENE.DR){ma.sonne=true;const im=ma.etapes[ma.et]===ma.imp;SON[im?'coup':'trombone']();if(im&&ma.accuse===ma.imp)confettis();diffuse(true)}if(e>=SCENE.DR+(ma.et<ma.etapes.length-1?4.5:6))finEtape()}
  else if(ph==='chance'){if(e>=D||e>6&&!la(ma.imp))finChance()}
  else if(D&&e>=D)({bilan:apresBilan,podium:apresPodium,gage:repos})[ph]?.();
  if(ph==='debat'||ph==='vote'||ph==='tour'){const r=Math.ceil(D-e);if(r<=5&&r>0&&r!==tac){tac=r;SON.tic()}}else tac=0;
  diffuse(false)}
let derDiff=0,tac=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<1)return;derDiff=T;const e=T-t0,revele=ph==='bilan'||ph==='chance'||ph==='verdict'&&e>SCENE.DR;
  const m={ph,t:+Math.max(0,ph==='attente'?(depart?depart-T:0):duree()-e).toFixed(1),no,total,jo:[...J.values()].map(p=>[p.id,p.n,p.c,p.pts,p.gain,la(p.id)?1:0,p.pret?1:0])};
  if(ma)Object.assign(m,{u:ma.uid,ids:ma.ids,ep:ma.ep,th:ma.th.t,the:ma.th.e,vo:ma.voisin,cur:ph==='tour'?ma.ordre[ma.i]:null,sui:ph==='tour'?ma.ordre[ma.i+1]||null:null,q:phraseDe(),pr:[...ma.prets],vt:[...ma.votes.keys()],
    fige:ph==='ensemble'&&e%(POSE+TIENS)>=POSE?1:0,ver:revele&&ph==='verdict'?[ma.etapes[ma.et],ma.etapes[ma.et]===ma.imp]:null,bi:ph==='bilan'?{imp:ma.imp,mot:ma.mot.m,e:ma.mot.e,mi:ma.motImp?.m||null,pris:ma.accuse===ma.imp,dev:ma.devine}:null});
  if(ph==='podium')m.cl=classe.map(p=>p.id);if(gage)m.ga=[gage.id,gage.n,...gage.g];publie('/e',m)}
const phraseDe=()=>ma?.qs&&ph==='tour'?ma.qs[ma.i%ma.qs.length]:'';

/* ---------- sons et petite valse de bal masqué ---------- */
const SON={ac:null,
  ouvre(){try{this.ac=this.ac||new(window.AudioContext||webkitAudioContext)();this.ac.resume();MUS.regle()}catch(e){}},
  n(f,q,d,v,type='sine',f2,sortie){const a=this.ac;if(!a||a.state!=='running')return;const t=a.currentTime+q,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(sortie||a.destination);o.start(t);o.stop(t+d+.05)},
  b(q,d,v,f,Q=1){const a=this.ac;if(!a||a.state!=='running')return;if(!this.br){this.br=a.createBuffer(1,a.sampleRate,a.sampleRate);const L=this.br.getChannelData(0);for(let i=0;i<L.length;i++)L[i]=Math.random()*2-1}
    const t=a.currentTime+q,s=a.createBufferSource(),k=a.createBiquadFilter(),g=a.createGain();s.buffer=this.br;k.type='bandpass';k.frequency.value=f;k.Q.value=Q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(k).connect(g).connect(a.destination);s.start(t,Math.random()*.8);s.stop(t+d+.05)},
  entree(){[880,1175,1568].forEach((f,i)=>this.n(f,i*.07,.5,.09,'triangle'))},tic(){this.n(1250,0,.08,.13,'triangle')},appel(){[659,988].forEach((f,i)=>{this.n(f,i*.14,.9,.16);this.n(f*2,i*.14,.4,.05)})},
  cire(){this.n(190,0,.16,.3,'sine',80);this.b(0,.07,.18,900,1.2)},declic(){this.b(0,.03,.5,3200,2);this.b(.09,.05,.4,2200,2);this.n(2600,.12,.9,.04)},
  gong(){[196,294,392,587].forEach((f,i)=>{this.n(f,i*.05,2.6,.15);this.n(f*2.01,i*.05,1.2,.04)})},
  roulement(d){const n=d/.05|0;for(let i=0;i<n;i++)this.b(i*.05,.06,.05+.17*i/n,230,1.2)},
  coup(){[110,117,165,220].forEach(f=>this.n(f,0,2.4,.17,'sawtooth',f*.985));this.b(0,1.6,.45,4800,.5);this.n(60,0,.7,.5,'sine',35)},
  fanfare(){[523,523,523,659,784,659,784,1047].forEach((f,i)=>this.n(f,[0,.14,.28,.42,.56,.76,.9,1.04][i],i===7?.9:.22,.17,'triangle'))},
  trombone(){[311,294,277,262].forEach((f,i)=>this.n(f,i*.32,i===3?.9:.3,.16,'triangle',i===3?235:f*.98))}};
const MUS={v:null,on:false,mes:0,
  /* musique pendant l'attente, la découverte du mot, le débat et le vote ; silence quand quelqu'un joue */
  regle(poser){this.on=!!REG.musique&&(['attente','secret','debat','vote','bilan','podium','gage'].includes(ph)||ph==='ensemble'&&!!poser);const a=SON.ac;if(!a)return;if(!this.v){this.v=a.createGain();this.v.gain.value=0;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=3200;this.v.connect(f).connect(a.destination);this.t=a.currentTime+.1;setInterval(()=>this.joue(),120)}
    this.v.gain.setTargetAtTime(this.on?.55:0,a.currentTime,.25)},
  AC:[[45,[57,60,64]],[38,[57,62,65]],[40,[56,59,64]],[45,[57,60,64]],[41,[57,60,65]],[43,[55,59,62]],[36,[55,60,64]],[40,[56,59,62]]],ME:[[76,0,72],[77,0,74],[71,74,80],[81,0,0],[84,81,77],[83,79,74],[79,76,72],[71,0,68]],
  joue(){const a=SON.ac;if(!a||a.state!=='running')return;if(this.t<a.currentTime-.5)this.t=a.currentTime+.05;const b=.42,hz=m=>440*2**((m-69)/12);
    while(this.t<a.currentTime+.4){const i=this.mes++%16,[ba,ac]=this.AC[i%8],me=this.ME[i%8],q=this.t-a.currentTime;if(this.on||this.v.gain.value>.02){SON.n(hz(ba),q,1,.3,'triangle',0,this.v);for(const k of[1,2])for(const m of ac)SON.n(hz(m),q+k*b,.28,.075,'triangle',0,this.v);me.forEach((m,k)=>{if(m){SON.n(hz(m+(i>7&&k===1?12:0)),q+k*b,1.1,.09,'sine',0,this.v);SON.n(hz(m)*3,q+k*b,.22,.018,'sine',0,this.v)}})}this.t+=3*b}}};

/* ---------- textes : grand panneau en haut, rappel retourné en bas ---------- */
const EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"',FT='"Abril Fatface",Georgia,'+EMO+',serif',FN='Nunito,system-ui,"Segoe UI",'+EMO+',sans-serif';
const hud=$('hud'),c=hud.getContext('2d'),OR='#f4c869',CREME='#fff4e0',DOUX='#d9c3b4';let W=0,H=0,s=0,conf=[];
function taille(){W=innerWidth;H=innerHeight;s=Math.min(H,W*.72);hud.width=W;hud.height=H;SCENE.taille(W,H)}
let tr=0;addEventListener('resize',()=>{clearTimeout(tr);tr=setTimeout(taille,150)});
const police=(z,f)=>{c.font=`${f===FN?800:400} ${z}px ${f}`};
function ecrit(t,x,y,z,col,max,f=FT,al='center'){police(z,f);if(max){const w=c.measureText(t).width;if(w>max){z*=max/w;police(z,f)}}c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y);return z}
function lignes(t,z,max,f=FN){police(z,f);const L=[];let l='';for(const m of t.split(' ')){const q=l?l+' '+m:m;if(l&&c.measureText(q).width>max){L.push(l);l=m}else l=q}if(l)L.push(l);return L}
/* un cartouche de laque sombre, double filet d'or et coins échancrés */
function cartouche(x,y,w,h,r=s*.026){const X=x-w/2,Y=y-h/2,ch=(d,q)=>{const a=X+d,b=Y+d,l=w-2*d,k=h-2*d;c.beginPath();c.moveTo(a+q,b);c.lineTo(a+l-q,b);c.arc(a+l,b,q,Math.PI,Math.PI/2,true);c.lineTo(a+l,b+k-q);c.arc(a+l,b+k,q,-Math.PI/2,Math.PI,true);c.lineTo(a+q,b+k);c.arc(a,b+k,q,0,-Math.PI/2,true);c.lineTo(a,b+q);c.arc(a,b,q,Math.PI/2,0,true);c.closePath()};
  c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=s*.02;c.shadowOffsetY=s*.005;ch(0,r);const g=c.createLinearGradient(0,Y,0,Y+h);g.addColorStop(0,'#331021');g.addColorStop(1,'#180711');c.fillStyle=g;c.fill();c.restore();c.strokeStyle=OR;c.lineWidth=Math.max(2,s*.0045);ch(0,r);c.stroke();c.strokeStyle='rgba(244,200,105,.45)';c.lineWidth=Math.max(1,s*.0018);ch(s*.0095,r);c.stroke()}
function retourne(t){if(MUR)return;const w=Math.min(W*.62,s*1.05),h=s*.066;c.save();c.translate(W/2,H-h/2-s*.012);c.rotate(Math.PI);cartouche(0,0,w,h,s*.016);ecrit(t,0,s*.002,s*.038,OR,w*.9);c.restore()}
/* o : {sur, tit, sous, bas, emo, t (secondes restantes)} */
function panneau(o){const w=Math.min(W*.965,s*1.62),y0=s*.014,zs=s*.036,gauche=o.emo?s*.155:s*.04,droite=o.t!==undefined?s*.155:gauche===s*.04?s*.04:s*.05,lib=w-gauche-droite,L=o.sous?lignes(o.sous,zs,lib):[],h=s*.028+(o.sur?s*.03:0)+s*.072+L.length*zs*1.2+s*.016,x=W/2,y=y0+h/2;
  cartouche(x,y,w,h);const cx=x-w/2+gauche+lib/2;let q=y0+s*.022;if(o.sur){ecrit(o.sur,cx,q+s*.014,s*.026,DOUX,lib,FN);q+=s*.03}ecrit(o.tit,cx,q+s*.036,s*.066,OR,lib);q+=s*.074;L.forEach((t,i)=>ecrit(t,cx,q+zs*(.6+i*1.2),zs,CREME,lib,FN));
  if(o.emo){c.font=`${Math.min(s*.095,h*.66)}px ${EMO}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(o.emo,x-w/2+s*.088,y+s*.005)}
  if(o.t!==undefined){const r=Math.min(s*.052,h*.4),a=x+w/2-s*.085,v=Math.max(0,Math.ceil(o.t));c.lineWidth=s*.009;c.strokeStyle='rgba(244,200,105,.22)';c.beginPath();c.arc(a,y,r,0,TAU);c.stroke();c.strokeStyle=v<=5?'#ff5a6e':OR;c.beginPath();c.arc(a,y,r,-Math.PI/2,-Math.PI/2+TAU*clamp(o.t/(o.d||30),0,1));c.stroke();ecrit(String(v),a,y+s*.003,s*.05,v<=5?'#ff8a98':CREME,r*1.6)}
  if(o.bas!==null)retourne(o.bas||o.tit);return y0+h}
let qrU='',qrC=null;
function qr(){const r=new URLSearchParams(location.search).get('relais'),u=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(u===qrU)return qrC;qrU=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*k;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#1a0610';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k);return qrC}
const dessineQr=(x,y,z)=>{c.imageSmoothingEnabled=false;c.drawImage(qr(),x-z/2,y-z/2,z,z);c.imageSmoothingEnabled=true};
const CX=()=>W/2,CYE=()=>H*SCENE.CY;
function qrGeant(){const z=H*.292,h=z+H*.098,y=CYE()+H*.004;cartouche(CX(),y,z+H*.05,h,H*.02);dessineQr(CX(),y-h/2+H*.022+z/2,z);ecrit(relaisOk<0?'Connexion…':'Scanne pour jouer',CX(),y+h/2-H*.05,H*.031,OR,z);ecrit('Code '+code,CX(),y+h/2-H*.021,H*.02,DOUX,z,FN)}
function qrPetit(){const z=s*.135,x=z/2+s*.026,y=H-z/2-s*.05;cartouche(x,y+s*.013,z+s*.024,z+s*.05,s*.012);dessineQr(x,y,z);ecrit('Entrer dans le jeu',x,y+z/2+s*.018,s*.017,OR,z,FN)}
/* étiquette sous chaque masque : prénom, état, points */
function etiquettes(T){const vote=ph==='vote',e=T-t0;for(const p of J.values()){const o=SCENE.ou(p.c);if(!o)continue;if(ph==='verdict'&&p.id===ma?.etapes[ma.et]&&SCENE.revT>.2)continue;const cur=ph==='tour'&&ma.ordre[ma.i]===p.id,z=H*.0335*(cur?1.2:1)*Math.max(.86,o.e),y=o.y+o.u*.8*o.e*(cur?1.1:1),ab=!la(p.id);
    police(z,FN);let t=p.n,plus='';if(ph==='bilan'||ph==='podium'||ph==='gage')plus=ph==='bilan'&&p.gain?'+'+p.gain:String(p.pts);else if(ph==='attente'?p.pret:(ph==='secret'||ph==='debat')?ma.prets.has(p.id):vote&&ma.votes.has(p.id))plus='✓';
    const w1=c.measureText(t).width,w2=plus?c.measureText(plus).width+z*.8:0,w=w1+w2+z*1.1,h=z*1.45;/* le QR code reste toujours dégagé */if(ph==='attente'&&Math.abs(y-CYE())<H*.225){const m=H*.178+w/2,d=o.x-CX();if(Math.abs(d)<m)o.x=CX()+(d<0?-m:m)}c.globalAlpha=ab?.5:1;c.fillStyle=cur?OR:'rgba(22,6,14,.92)';c.beginPath();c.roundRect(o.x-w/2,y-h/2,w,h,h/2);c.fill();c.strokeStyle=p.c===9?'#8a8a98':COULEURS[p.c][1];c.lineWidth=z*.1;c.stroke();
    c.textBaseline='middle';c.textAlign='left';c.fillStyle=cur?'#2a0c18':'#fff';c.fillText(t,o.x-w/2+z*.55,y+z*.05);if(plus){const g=ph==='bilan'&&p.gain;c.fillStyle=g||plus==='✓'?'#54d68a':OR;const a=o.x+w/2-w2;c.beginPath();c.roundRect(a+z*.12,y-h/2+z*.16,w2-z*.28,h-z*.32,h/2);c.fill();c.fillStyle='#1a0610';c.textAlign='center';c.fillText(plus,a+z*.12+(w2-z*.28)/2,y+z*.05)}c.globalAlpha=1}}
/* deux petits cartouches dans l'ovale, de part et d'autre du centre */
function cotes(g,d){const dc=H*.2,a=Math.min(s*.62,W/2-dc-W*.155),zt=s*.036,z=s*.028;for(const[k,o]of[[-1,g],[1,d]]){if(!o)continue;const L=o.l.flatMap(t=>typeof t==='string'?lignes(t,z,a*.88):[t]),h=s*.03+zt*1.5+L.length*z*1.32+s*.012,x=CX()+k*(dc+a/2),y=CYE()+H*.022;cartouche(x,y,a,h,s*.016);ecrit(o.t,x,y-h/2+s*.02+zt*.7,zt,OR,a*.88);L.forEach((t,i)=>ecrit(t,x,y-h/2+s*.022+zt*1.5+z*(.66+i*1.32),z,CREME,a*.9,FN))}}
function confettis(){conf=[...Array(150)].map(()=>({x:rnd(0,W),y:rnd(-H,0),v:rnd(.14,.32)*s,r:rnd(0,6),w:rnd(.7,1.5),c:hasard(['#f4c869','#c9141f','#17a07a','#fff4e0','#e8a13a'])}))}
function pluie(dt){conf=conf.filter(q=>q.y<H+20);for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;c.save();c.translate(q.x+Math.sin(q.r)*s*.02,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-s*.007*q.w,-s*.007*q.w,s*.014*q.w,s*.014*q.w);c.restore()}}
const grand=(t,z,col=OR)=>{const r=H*.135;c.fillStyle='rgba(24,7,17,.94)';c.beginPath();c.arc(CX(),CYE(),r,0,TAU);c.fill();c.strokeStyle=OR;c.lineWidth=s*.006;c.stroke();ecrit(t,CX(),CYE()+z*.03,z,col,r*1.75)};
const ent=()=>`Manche ${no} sur ${total}  ·  Thème : ${ma.th.t.toLowerCase()}`,pl=(n,m)=>n+' '+m+(n>1?'s':'');
function textes(T,dt){c.clearRect(0,0,W,H);if(flash&&T-flash<.5){c.fillStyle=`rgba(255,255,255,${.9*(1-(T-flash)/.5)})`;c.fillRect(0,0,W,H)}
  const e=T-t0,D=duree(),r=D-e;pluie(dt);
  if(ph==='attente'){const n=presents().length,q=n<MIN?`Il faut au moins ${MIN} joueurs${n?', encore '+(MIN-n)+' !':'.'}`:`La partie commence dans ${Math.max(0,Math.ceil(depart-T))} s.`;
    panneau({emo:'🎭',tit:'L’imposteur',sous:'Tout le monde a le même mot secret, sauf un. Saurez-vous le démasquer ? '+(n?q:'Scannez le QR code pour recevoir un masque.'),bas:n<MIN?'Scanne et reçois ton masque':q});qrGeant();
    if(W/H>1.5&&!n)cotes({t:'Comment jouer',l:['Regarde ton mot en cachette.','Fais-le deviner sans te trahir.','Trouve qui n’a pas le même.']},{t:'À vos masques',l:['De 3 à 12 joueurs.','Chaque téléphone reçoit un masque et un secret.']})}
  else if(ph==='secret'){const v=ma.voisin?'L’imposteur a un mot presque pareil… sans le savoir !':'L’imposteur n’a que le thème : il va bluffer.',large=W/H>1.5;panneau({emo:E().e,sur:ent(),tit:E().n,sous:'Regarde ton mot en cachette sur ton téléphone. '+(large?'':v+' ')+E().q,t:r,d:D,bas:'Regarde ton mot en cachette'});if(large)cotes({t:'L’imposteur',l:[v]},{t:'Les points',l:['Bon vote : 2 points.','Imposteur en liberté : 3 points.']})}
  else if(ph==='tour'){const id=ma.ordre[ma.i],sui=ma.ordre[ma.i+1];panneau({emo:E().e,sur:ent()+(ma.tours>1?'  ·  tour '+(1+Math.floor(ma.i/ma.ids.length))+' sur '+ma.tours:''),tit:ma.ep==='phrase'?'« '+phraseDe()+' »':nom(id)+' '+E().f,sous:ma.ep==='phrase'?nom(id)+', finis la phrase en pensant à ton mot, puis touche « J’ai fini ».'+(sui?' Ensuite : '+nom(sui)+'.':''):'Puis touche « J’ai fini » sur ton téléphone.'+(sui?' Ensuite : '+nom(sui)+'.':' C’est le dernier !'),t:r,d:D,bas:'Au tour de '+nom(id)})}
  else if(ph==='ensemble'){const u=e%(POSE+TIENS),k=Math.min(E().ensemble,ma.pose+1),att=u<POSE,n=Math.ceil(POSE-u);panneau({emo:'📸',sur:ent()+`  ·  photo ${k} sur ${E().ensemble}`,tit:att?'Préparez votre pose !':'Ne bougez plus !',sous:att?'Au flash, tout le monde se fige dans la pose de son mot secret'+(k>1?', différente de la précédente.':'.'):'Observez bien les autres : qui a une pose bizarre ?',t:att?POSE-u:POSE+TIENS-u,d:att?POSE:TIENS,bas:att?'Préparez votre pose':'Ne bougez plus !'});if(att&&n<=5)grand(String(n),H*.2)}
  else if(ph==='debat')panneau({emo:'🗣️',sur:ent(),tit:'Qui est l’imposteur ?',sous:'Débattez, accusez, défendez-vous ! Prêts à voter ? Touchez le bouton sur vos téléphones.',t:r,d:D});
  else if(ph==='vote')panneau({emo:'🗳️',sur:ent(),tit:'Votez en secret',sous:`Désignez l’imposteur sur votre téléphone. ${pl(ma.votes.size,'vote')} sur ${Math.max(ma.votes.size,actifs().length)}.`,t:r,d:D,bas:'Votez sur vos téléphones'});
  else if(ph==='depouille')panneau({emo:'🗳️',sur:ent(),tit:'Les votes tombent…',sous:ma.votes.size?'Chaque cachet de cire a la couleur de celui qui accuse.':'Personne n’a voté : l’imposteur se frotte les mains.'});
  else if(ph==='verdict'){const id=ma.etapes[ma.et],im=id===ma.imp,vu=e>SCENE.DR,prem=ma.et===0&&ma.accuse;panneau(!vu?{emo:'🎭',sur:ent(),tit:prem?nom(id)+', tombe le masque !':ma.et?'Mais alors, qui était-ce ?':ma.votes.size?'Égalité ! Personne n’est démasqué':'Alors, qui était-ce ?',sous:prem?ma.compte[id]+' voix contre '+nom(id)+'. Roulement de tambour…':'Le vrai imposteur se dévoile…'}:{emo:im?'😈':'😇',sur:ent(),tit:(im?'L’imposteur, c’était '+nom(id)+' !':'Raté ! '+nom(id)+' disait vrai'),sous:im?(ma.accuse===id?'Bien joué, vous avez eu le nez fin !':'Vous vous êtes tous fait berner : 3 points pour l’imposteur.'):'Vous avez accusé un innocent. Toutes nos excuses.'})}
  else if(ph==='chance')panneau({emo:'🎯',sur:ent(),tit:'Dernière chance pour '+nom(ma.imp),sous:'Sur son téléphone, six mots. Trouver celui des autres rapporte quand même 2 points. Chut, on n’aide pas !',t:r,d:D,bas:'Dernière chance pour '+nom(ma.imp)});
  else if(ph==='bilan'){const pris=ma.accuse===ma.imp,i=nom(ma.imp);panneau({emo:pris?(ma.devine===ma.mot.m?'😏':'🎉'):'😈',sur:ent(),tit:pris?(ma.devine===ma.mot.m?i+' a trouvé le mot !':'Bas les masques, '+i+' !'):i+' vous a bernés !',sous:(ma.motImp?`Le mot était « ${ma.mot.m} », l’imposteur avait « ${ma.motImp.m} ». `:`Le mot était « ${ma.mot.m} ». `)+'Bon vote : 2 points. Imposteur en liberté : 3 points.',bas:'Le mot : '+ma.mot.m})}
  else if(ph==='podium'){const g=classe[0],eg=classe.filter(p=>p.pts===g?.pts);panneau({emo:'🏆',tit:eg.length>1?'Égalité : '+eg.map(p=>p.n).join(' et '):(g?.n||'')+' gagne la partie !',sous:'Avec '+pl(g?.pts||0,'point')+'. Le meilleur bluff et le meilleur flair de la soirée !'});
    const L=classe.slice(0,8).map((p,i)=>`${i+1}. ${p.n} : ${p.pts}`);if(W/H>1.5){const m=Math.ceil(L.length/2);cotes({t:'Classement',l:L.slice(0,m)},L.length>m?{t:'Suite',l:L.slice(m)}:null)}grand('🏆',H*.14)}
  else if(ph==='gage')panneau({emo:gage.g[0],tit:'Un gage pour '+gage.n+' !',sous:gage.n+' '+gage.g[1],t:r,d:D,bas:'Un gage pour '+gage.n});
  etiquettes(T);if(ph!=='attente'&&J.size<MAX)qrPetit()}

/* ---------- boucle ---------- */
let der=performance.now()/1000,lent=0;const TS=()=>now();
function decor(){const e=now()-t0,D=duree(),k=clamp(1-e/(D||1),0,1),barre=v=>i=>i/60<v?1:0;
  if(ph==='attente')return{errance:.5,aiguille:false,gemmes:i=>.5+.5*Math.sin(now()*2+i*.42)};
  if(ph==='secret')return{errance:2.4,gemmes:barre(k)};
  if(ph==='tour')return{vise:coul(ma.ordre[ma.i]),sombre:.32,gemmes:barre(k),teinte:k<.25?'#ff5a6e':'#ffd27a'};
  if(ph==='ensemble'){const u=e%(POSE+TIENS);return{aiguille:false,sombre:0,errance:6,douche:u>POSE?.7:0,gemmes:barre(u<POSE?1-u/POSE:1),teinte:u<POSE?'#ffd27a':'#7dffb0'}}
  if(ph==='debat')return{errance:3.2,gemmes:barre(k)};
  if(ph==='vote')return{errance:1.2,sombre:.2,gemmes:i=>i<60*ma.votes.size/Math.max(1,actifs().length)?1:.1,teinte:'#ff9a4a'};
  if(ph==='depouille')return{errance:9,sombre:.45,gemmes:i=>(i+Math.floor(now()*12))%6?.05:1,teinte:'#ff9a4a'};
  if(ph==='verdict'){const v=e>SCENE.DR,im=ma.etapes[ma.et]===ma.imp;return{sombre:.72,gemmes:v?i=>.6+.4*Math.sin(now()*8+i*Math.PI):i=>(i+Math.floor(now()*20))%4?.05:1,teinte:v?(im?'#ff3a4e':'#4fe0a0'):'#ffd27a'}}
  if(ph==='chance')return{vise:coul(ma.imp),sombre:.4,gemmes:barre(k),teinte:'#ff3a4e'};
  if(ph==='podium')return{vise:coul(classe[0]?.id),aiguille:false,gemmes:i=>.5+.5*Math.sin(now()*7+i*Math.PI/2)};
  if(ph==='gage')return{vise:coul(gage.id),gemmes:barre(k),teinte:'#ff5a6e'};
  return{gemmes:()=>1}}
function boucle(){requestAnimationFrame(boucle);const r=performance.now()/1000,d=r-der;der=r;const dt=clamp(d,0,.1);if(!window.__banc&&d<.5){lent=d>.034?lent+1:Math.max(0,lent-2);if(lent>50){lent=0;SCENE.allege()}}
  const L=(ma?ma.ids.map(i=>J.get(i)).filter(Boolean):[...J.values()]).map(p=>p.c);SCENE.joueurs(L);SCENE.rend(now(),dt,decor());textes(now(),dt)}
Promise.all(['400 20px "Abril Fatface"','700 20px Nunito','800 20px Nunito'].map(f=>document.fonts.load(f))).catch(()=>{}).then(()=>{taille();relais();boucle();setInterval(tick,150)});

/* ---------- boutons et réglages ---------- */
let bouge=0;const vit=()=>performance.now()/1000;bouge=vit();addEventListener('mousemove',()=>{bouge=vit();document.body.classList.remove('calme')});setInterval(()=>{if(vit()-bouge>4&&$('panneau').hidden)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SON.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('suite').onclick=passe;
const peint=()=>{for(const g of document.querySelectorAll('.choix'))for(const b of g.children)b.setAttribute('aria-pressed',String(b.dataset.v===String(REG[g.dataset.k])))};
for(const g of document.querySelectorAll('.choix'))g.onclick=e=>{const b=e.target.closest('button');if(!b)return;const v=b.dataset.v;REG[g.dataset.k]=isNaN(+v)?v:+v;ls('im_reg',JSON.stringify(REG));peint();MUS.regle()};
$('reglages').onclick=()=>{$('panneau').hidden=false;$('barre').hidden=true;peint()};$('ferme').onclick=()=>{$('panneau').hidden=true;$('barre').hidden=false;bouge=vit()};
$('zero').onclick=()=>{code=gen();ls('im_code',code);J.clear();partie=0;SCENE.effaceVotes();SCENE.finRevele();repos();relais()};
GEOGAME.commandes({actif:()=>ph!=='attente'||presents().length>=MIN,suite(){if(ph==='attente')depart=now();else passe()},nom:()=>ph==='attente'?'Lancer la partie':'Passer'}); // touches communes
window.__ecran={J,REG,SON,get ma(){return ma},get ph(){return ph},get no(){return no},get code(){return code},get relaisOk(){return relaisOk},get gage(){return gage},get classe(){return classe},passe,avance(x){saut+=x;for(const p of J.values())p.vu+=x}};
}
