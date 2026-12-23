/* La bataille de châteaux : l'écran (télé, mur ou sol). Déroulé, équipes, liaison avec les téléphones et textes.
   Deux camps, deux châteaux face à face. Chaque téléphone tire sa catapulte en arrière comme un lance-pierre, puis lâche ; il remonte
   ensuite le treuil. Le premier camp qui fait tomber la couronne d'en face gagne la manche ; il faut deux manches.
   Personne à l'ordinateur : tout s'enchaîne seul. Physique : physique.js ; image : scene.js ; réglages : commun.js. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const {clamp,TAU,PI,EQUIPES,TIRS,MUNITIONS,SPECIALES,MANCHES}=CH;
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,mix=(a,b,k)=>a+(b-a)*k,hasard=L=>L[Math.random()*L.length|0],doux=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},
  melange=L=>{const a=[...L];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const PARAM=new URLSearchParams(location.search),LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('ch_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('ch_code',code)}
/* durées, en secondes */
const D={annonce:5.5,chute:7.2,finMin:16,seul:40,aDeux:25,compte:3,max:150},PARCAMP=6,NMAX=PARCAMP*2,GAGNE=2;
let manche0=clamp(parseInt(ls('ch_manche')??'0')||0,0,2);

/* ---------- état ---------- */
const J=new Map(),ROB=[[],[]];let ph='attente',t0=0,TJ=0,departA=0,manche=0,scores=[0,0],suiteM=[],tManche=0,perdant=-1,ech=1,echB=1,pretPhys=false,vent=0,ventC=0,tVent=0,fiss=false,gage=null,titres=[],vainqueur=-1,honneur=null,tChute=0,msgs=[],pops=[],tics=0,evts=[],nEvt=0,veille=0,voile=1,numero=0,lignes=[];
const phase=n=>{ph=n;t0=TJ;tics=99};
const mancheReelle=()=>MANCHES[manche];

/* ---------- joueurs ---------- */
const net=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Joueur';
const stats=()=>({pierres:0,volee:0,eau:0,ding:0,fromage:0,abeilles:0,casses:0,tirs:0,touches:0});
function tireur(id,n,eq){return{id,n,eq,i:0,x:0,y:0,z:0,s:1,arme:1,bras:0,vbras:0,vise:null,vu:now(),arr:now(),nt:0,sp:'',mu:'boulet',der:-9,cassee:0,trace:null,tTrace:-9,st:stats(),ack:0,coul:'#fff'}}
const NOMS_ROBOTS=[['Gontran','Aliénor','Perceval','Mahaut','Enguerrand','Yseult'],['Godefroy','Brunehaut','Lancelin','Hermine','Tancrède','Cunégonde']];
const camp=eq=>[...J.values()].filter(p=>p.eq===eq).sort((a,b)=>a.arr-b.arr);
let CAMPS=[[],[]];
/* autant de catapultes de chaque côté : des robots comblent le camp le moins nombreux */
function range(){const H=[camp(0),camp(1)],n=Math.max(H[0].length,H[1].length,J.size?1:2);for(const eq of[0,1]){const L=H[eq].slice(0,PARCAMP);for(let k=0;L.length<n;k++){let r=ROB[eq][k];if(!r){r=ROB[eq][k]=tireur('r'+eq+k,NOMS_ROBOTS[eq][k],eq);r.robot=1;r.nt=k;r.prochain=TJ+1.5+Math.random()*4}L.push(r)}
    L.forEach((p,i)=>{const o=CH.place(eq,i);p.i=i;p.px=o.x;p.y=o.y;p.z=o.z;p.s=o.s;if(!p.pose){p.x=o.x;p.pose=1}p.coul=TIRS[(i+(eq?3:0))%TIRS.length]});CAMPS[eq]=L}
  PHYS.resist=CH.resistance(n,ph==='jeu'?tManche:0,manche)}
const tous=()=>[...CAMPS[0],...CAMPS[1]],parId=id=>J.get(id)||tous().find(p=>p.id===id);
function campLibre(){const a=camp(0).length,b=camp(1).length;return a<b?0:b<a?1:Math.random()*2|0}
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id))return;if(t===SUJET+code+'/s/'+m.id){signal(m.id,m,cl);return}if(t!==SUJET+code+'/j/'+m.id)return;complet(m)}
function complet(m){const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX)return;const v=m.eq===0||m.eq===1?m.eq:-1;p=tireur(m.id,net(m.n),v>=0&&camp(v).length<PARCAMP&&camp(v).length<=camp(1-v).length+1?v:campLibre());J.set(m.id,p);range();SONS.arrive(J.size);
    if(ph==='attente'){departA=J.size>=2?(departA&&J.size>2?Math.max(departA,TJ+8):TJ+D.aDeux):TJ+D.seul}else dire(p.n+' rejoint '+EQUIPES[p.eq].nom,'',EQUIPES[p.eq].clair,3)}
  p.vu=T;if(typeof m.n==='string')p.n=net(m.n);if(isFinite(m.h))p.h=[+m.h,T];suivi(p,m);
  /* gestes numérotés : traités une seule fois, dans l'ordre, puis confirmés */
  if(Array.isArray(m.x))for(const g of m.x){if(!Array.isArray(g)||!(g[0]>p.ack))continue;p.ack=g[0];geste(p,g[1])}
  repond(p,true)}
/* le suivi du doigt : visée en cours, treuil */
function suivi(p,m){if(isFinite(m.s)&&m.s<=(p.seq||0)&&m.s>(p.seq||0)-400)return;if(isFinite(m.s))p.seq=m.s;if(Array.isArray(m.v)&&isFinite(m.v[0])&&isFinite(m.v[1]))p.vise={p:clamp(+m.v[0],0,1),a:clamp(+m.v[1],CH.AMIN,CH.AMAX)};else if(m.v===0)p.vise=null;if(isFinite(m.r)&&p.arme<1)p.arme=clamp(+m.r,p.arme,1);if(m.mu&&(m.mu==='boulet'||m.mu===p.sp))p.mu=m.mu}
function geste(p,a){if(!Array.isArray(a))return;const[k,x,y,z]=a;
  if(k==='tir')tir(p,+x,+y,z);else if(k==='arme'){if(TJ-p.der>.8)p.arme=1}else if(k==='rep'){p.cassee=0}
  else if(k==='go'){if(ph==='attente')pret();else if(ph==='fin')rejoue=true}
  else if(k==='eq'&&(x===0||x===1)&&x!==p.eq&&ph!=='jeu'&&ph!=='chute'&&camp(x).length<PARCAMP){p.eq=x;p.pose=0;p.vise=null;p.arr=now();range()}}
let rejoue=false;
function pret(){if(!J.size)return;departA=TJ+D.compte;tics=99}
function tir(p,f,a,mu){if(ph!=='jeu'&&ph!=='attente')return;if(!isFinite(f)||!isFinite(a)||p.cassee||TJ-p.der<.9)return;const type=mu===p.sp&&p.sp?p.sp:'boulet';if(type!=='boulet')p.sp='';
  p.der=TJ;p.arme=0;p.vise=null;p.bras=.001;p.nt++;p.st.tirs++;if(type==='ruche')p.st.abeilles++;const c={x:p.x,y:p.y,z:p.z,s:p.s},d=SCENE.depart(c),L=PHYS.tire({eq:p.eq,...d,p:clamp(f,0,1),a:clamp(a,CH.AMIN,CH.AMAX),type,qui:p.id,feu:manche===2});p.trace=[];p.tTrace=TJ;p.q0=L[0];for(const q of L){q.coul=p.coul;q.p=p}
  p.volee=numero++;SCENE.fx.tir(c);SONS.tire(clamp(p.x/34,-1,1));if(p.nt%3===2&&!p.sp)p.sp=p.robot||J.size?hasard(SPECIALES):'';p.mu=p.sp||'boulet';if(!p.robot)repond(p,true)}
/* un robot : il choisit une pierre d'en face, calcule son tir et se trompe un peu, de moins en moins */
function robot(p){if(TJ<p.prochain||(ph!=='jeu'&&ph!=='attente'))return;const n=CAMPS[0].length;
  if(!p.plan){const L=PHYS.chateaux[1-p.eq].filter(b=>b.fixe&&b.p.y>1.4);if(!L.length)return;const V=L.filter(b=>b.p.part==='donjon'),b=hasard(Math.random()<.5&&V.length?V:L),d=SCENE.depart({x:p.x,y:p.y,z:p.z,s:p.s}),a=(30+Math.random()*32)*PI/180,f=PHYS.solution(d.x,d.y,b.c[0],b.c[1],p.s,a);if(f===null){p.prochain=TJ+.3;return}const av=J.size&&ph==='jeu'?PHYS.sante(p.eq)-PHYS.sante(1-p.eq):0,e=Math.max(.11-.015*p.st.tirs,clamp(.055+.08*av,.032,.13));/* les robots visent moins bien quand leur camp mène, mieux quand il perd */p.plan={p:clamp(f*(1+(Math.random()*2-1)*e),.05,1),a:a*(1+(Math.random()*2-1)*e),t:TJ}}
  const k=doux((TJ-p.plan.t)/1.3);p.vise={p:p.plan.p*k,a:mix(.5,p.plan.a,k)};if(TJ-p.plan.t>1.7){const q=p.plan;p.plan=null;p.prochain=TJ+(J.size?4.4+2.5*clamp(PHYS.sante(p.eq)-PHYS.sante(1-p.eq),0,1):3.2)+.4*n+Math.random()*2.2;tir(p,q.p,q.a,p.mu)}}

/* ---------- liaison directe et réponses ---------- */
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(id,m,c){const p=J.get(id);if(!p||typeof directPossible==='undefined'||!directPossible||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;const ouvert=()=>{if(p.dc===dc)p.direct=true};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc)p.direct=false};
      dc.onmessage=e=>{const s=String(e.data);let q;try{q=JSON.parse(s)}catch(_){return}if(q&&q.id===id)complet(q);else if(q){p.vu=now();suivi(p,q)}}});
    if(p.sigK!==m.k||!J.has(id)){o.pc.close();return}p.pc=o.pc;c.publish(SUJET+code+'/r/'+id,JSON.stringify({sdp:o.sdp,k:m.k}),{qos:0})}catch(e){}}
const clients=[];let relaisOk=-1,qrUrl='',qrCv=null;
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/s/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=''}}))})}
/* les événements pour vibrer : [numéro, genre, valeur] ; chaque téléphone les reçoit plusieurs fois et les dédoublonne */
function evt(p,g,v){if(!p||p.robot)return;(p.ev=p.ev||[]).push([++nEvt,g,v]);if(p.ev.length>5)p.ev.shift();repond(p,true)}
function repond(p,force){const T=now();if(p.robot||(!force&&T-(p.derR||0)<.25))return;if(force&&T-(p.derR||0)<.02&&!p.ev)return;p.derR=T;const L=CAMPS[p.eq],m={ph,e:+T.toFixed(3),h:p.h?+(p.h[0]+T-p.h[1]).toFixed(3):0,eq:p.eq,col:p.coul,ack:p.ack,ar:+p.arme.toFixed(2),sp:p.sp,ca:p.cassee?1:0,to:+CH.tours(Math.max(1,L.length)).toFixed(1),ma:manche,mn:mancheReelle().nom,sc:scores,sa:[+PHYS.sante(0).toFixed(2),+PHYS.sante(1).toFixed(2)],ve:+vent.toFixed(1),n:[camp(0).length,camp(1).length],nj:J.size,t:Math.max(0,+(ph==='attente'?(departA?departA-TJ:0):ph==='annonce'?D.annonce-(TJ-t0):ph==='fin'?dFin()-(TJ-t0):0).toFixed(1)),pi:p.st.pierres,ev:p.ev||[]};
  if(ph==='chute')m.pe=perdant;if(ph==='fin'){m.va=vainqueur;m.ga=gage?gage[1]+' : '+gage[2]:'';m.ti=(titres.find(q=>q.p===p)||{}).t||''}
  const s=JSON.stringify(m);let d=false;if(p.direct&&p.dc&&p.dc.readyState==='open')try{p.dc.send(s);d=true}catch(e){}if(!d||T-(p.derRel||0)>1){p.derRel=T;for(const c of clients)if(c.connected)c.publish(SUJET+code+'/r/'+p.id,s,{qos:0})}}

/* ---------- déroulé ---------- */
function monte(k){manche=k;const n=Math.max(1,CAMPS[0].length);PHYS.monte(k,CH.resistance(n,0,k));SCENE.monte(PHYS.B,k);vent=ventC=k===0?0:mancheReelle().vent*(Math.random()<.5?-1:1)*(.5+Math.random()*.5);PHYS.vent=0;tVent=TJ;fiss=false;pops=[];lignes=[];for(const p of tous()){p.arme=1;p.bras=0;p.vise=null;p.cassee=0;p.trace=null;p.plan=null;p.prochain=TJ+D.annonce+1+Math.random()*3;p.mu=p.sp||'boulet'}}
function salle(){scores=[0,0];phase('attente');departA=J.size?TJ+(J.size>1?D.aDeux:D.seul):0;range();monte(manche0);SCENE.vise();echB=1;ech=1;SONS.musique(1);SONS.tension(0);for(const p of tous())p.prochain=TJ+1+Math.random()*3}
function partie(k=manche0){rejoue=false;scores=[0,0];gage=null;titres=[];for(const p of tous()){p.st=stats();p.sp='';p.nt=p.robot?p.i:0}range();suiteM=[k,(k+1)%3,(k+2)%3];lance(k)}
function lance(k){voile=1;range();monte(k);phase('annonce');tManche=0;perdant=-1;echB=1;ech=1;SCENE.vise();SONS.cor();SONS.musique(1);SONS.tension(.15);for(const p of J.values())evt(p,'manche',k);SCENE.charge((k+1)%3)}
function combat(){phase('jeu');tManche=0;SONS.cor(0,1.335);for(const p of J.values())evt(p,'go',1);for(const p of tous())if(p.robot)p.prochain=TJ+.6+Math.random()*3;dire('À vos catapultes !','',EQUIPES[0].encre,2)}
/* la couronne d'un camp vient de se décrocher */
PHYS.ev.couronne=b=>{if(ph==='attente'){veille=TJ+4;SONS.effondre(b.x/34);return}if(ph!=='jeu')return;perdant=b.eq;scores[1-perdant]++;phase('chute');tChute=TJ;honneur=b;echB=.3;SONS.musique(0);SONS.effondre(b.x/34);for(const p of J.values())evt(p,p.eq===perdant?'perdu':'gagne',1)};
function apresChute(){if(scores[1-perdant]>=GAGNE){fin();return}const k=scores[0]+scores[1];lance(suiteM[k%3])}
function fin(){vainqueur=1-perdant;const L=[...J.values()],R=[];for(const T of melange(TITRES)){const c=L.filter(p=>p.st[T.k]>=T.min&&!R.some(r=>r.p===p)).sort((a,b)=>b.st[T.k]-a.st[T.k])[0];if(c)R.push({p:c,t:T.t,d:T.d(c.st[T.k])})}titres=R.slice(0,3);
  let vus=[];try{vus=JSON.parse(ls('ch_gages')||'[]')}catch(e){}let L2=GAGES.map((g,i)=>i).filter(i=>!vus.includes(i));if(!L2.length){L2=GAGES.map((g,i)=>i);vus=[]}const i=hasard(L2);vus.push(i);ls('ch_gages',JSON.stringify(vus));gage=GAGES[i];
  phase('fin');SCENE.vise();echB=1;ech=1;SONS.victoire();SCENE.fx.confettis(vainqueur);for(const p of J.values())evt(p,'fin',p.eq===vainqueur?1:0)}
const dFin=()=>Math.max(D.finMin,gage?gage[2].split(' ').length*.55+9:0);

/* ---------- ce que la physique raconte ---------- */
const pan=x=>clamp(x/34,-1,1);
PHYS.ev.impact=(q,b,x,y,z,k,premier,n)=>{const p=q.p;if(b&&b.p){SCENE.fx.choc(x,y,z,k,q.vx,q.vy);SONS.choc(clamp(k,.3,1.2),pan(x));if(q.type==='meule')SONS.meule(pan(x));if(premier&&p){p.st.touches++;evt(p,'touche',1)}}else if(k>.25){SCENE.fx.poussiere(x,y+.3,z,4,.6);SONS.eboulis(k*.8,pan(x))}
  if(q.type==='ruche'&&premier){SCENE.fx.abeilles(x,y,z);SONS.abeilles(pan(x));const c=Math.abs(x)>8?(x<0?0:1):-1;if(c>=0&&p&&c!==p.eq){for(const v of J.values())if(v.eq===c)evt(v,'abeilles',5);for(const r of CAMPS[c])if(r.robot){r.prochain=Math.max(r.prochain,TJ+4);r.plan=null;r.vise=null}pop(x,y+2,z,'Les abeilles !','#ffd23a')}}
  /* une catapulte d'en face est touchée */
  if(p&&!q.sauf)for(const v of CAMPS[1-p.eq])if(!v.cassee&&Math.hypot(v.x-x,(v.y+1.4-y)*.9)<2.5&&Math.abs(v.z-z)<6){casse(v,p);q.sauf=1;break}};
PHYS.ev.explose=(x,y,z,r,qui)=>{SCENE.fx.explose(x,y,z,r);SONS.boum(pan(x));pop(x,y+2.5,z,'BOUM !','#ffb03a');const p=parId(qui);if(p)for(const v of CAMPS[1-p.eq])if(!v.cassee&&Math.hypot(v.x-x,v.y+1.4-y)<3.6){casse(v,p)}};
function casse(v,p){if(ph!=='jeu'&&ph!=='attente')return;v.cassee=TJ;v.vise=null;v.plan=null;v.prochain=Math.max(v.prochain||0,TJ+5);SCENE.fx.poussiere(v.x,v.y+1.4,v.z+1,10,.9);p.st.casses++;pop(v.x,v.y+4.4,v.z,'Catapulte touchée !','#ff9a5a');evt(v,'casse',1)}
PHYS.ev.pierre=(b,qui)=>{if(Math.random()<.45)SCENE.fx.poussiere(b.c[0],b.c[1],b.c[2],1,.75);const p=parId(qui);if(!p||b.p.f==='o')return;const o=1-p.eq;if(b.eq!==o)return;p.st.pierres++;const c=pops.find(q=>q.qui===p&&TJ-q.der<1.4&&q.volee===p.volee);if(c){c.n++;c.der=TJ}else pops.push({qui:p,volee:p.volee,n:1,x:b.c[0],y:b.c[1]+1.5,z:b.c[2],t:TJ,der:TJ,c:p.coul});const n=c?c.n:1;p.st.volee=Math.max(p.st.volee,n);if(p.mu&&c&&n===14&&ph==='jeu')dire(hasard(VOLEES),p.n,p.coul,2.2)};
PHYS.ev.eboulis=(x,y,z,f)=>{SONS.eboulis(clamp(f/2600,.15,.8),pan(x));if(f>1500&&Math.random()<.4)SCENE.fx.poussiere(x,y,z,1,.6)};
PHYS.ev.plouf=(x,y,z,v)=>{SCENE.fx.plouf(x,z,clamp(v*.35,.45,1.1));SONS.plouf(pan(x))};
PHYS.ev.ding=(b,qui)=>{SONS.ding(pan(b.x));SCENE.fx.etincelles(b.x,b.y,b.z);pop(b.x,b.y+2.6,b.z,'Ding !','#ffe08a');const p=parId(qui);if(p)p.st.ding++};
PHYS.ev.broie=b=>SCENE.fx.poussiere(b.c[0],b.c[1],b.c[2]+.6,2,1.1);
PHYS.ev.abat=(eq)=>{const b=PHYS.couronnes[eq];for(let i=0;i<4;i++)SCENE.fx.poussiere(b.x+(Math.random()*6-3),1.5,b.z+3,5,1.3);SCENE.secoue(.8)};
PHYS.ev.fin=(q,ou)=>{if(ou==='eau'&&q.p&&!q.touche){q.p.st.eau++;evt(q.p,'plouf',1)}};
const pop=(x,y,z,txt,c)=>{for(let k=0;k<4&&pops.some(q=>TJ-q.t<.9&&Math.abs(q.x-x)<3&&Math.abs(q.y-y)<1.9);k++)y+=2;pops.push({x,y,z,txt,c,t:TJ,der:TJ})};
function dire(txt,sous,c,d=3){msgs=[{txt,sous,c:c||'#fff',t:TJ,d}]}

/* ---------- horloge ---------- */
function tick(dt){const T=now();
  for(const[id,p]of J)if(T-p.vu>(ph==='attente'?12:20)){fermeDirect(p);J.delete(id);range()}
  ech+=(echB-ech)*Math.min(1,dt*7);const ds=dt*ech,n=Math.max(1,Math.ceil(ds/(1/60)-.02));
  /* le vent tourne au cours des manches 2 et 3 */
  if(manche&&(ph==='jeu'||ph==='attente')&&TJ-tVent>13){tVent=TJ;const f=mancheReelle().vent;ventC=(Math.random()<.35?-Math.sign(ventC||1):Math.sign(ventC||1))*f*(.35+Math.random()*.65)}vent+=(ventC-vent)*Math.min(1,dt*.7);PHYS.vent=vent;
  if(ph==='jeu'){tManche+=dt;PHYS.resist=CH.resistance(CAMPS[0].length,tManche,manche);PHYS.ampleur=CH.ampleur(CAMPS[0].length,manche);SONS.tension(clamp(.2+.8*Math.max(tManche/CH.DUREE,1-Math.min(PHYS.sante(0),PHYS.sante(1))),0,1));if(!fiss&&tManche>=CH.DUREE){fiss=true;SONS.fissure();SCENE.secoue(.5);dire('Les murs se fissurent !','Tout casse de plus en plus vite',EQUIPES[0].encre,3.5)}
    if(tManche>D.max)PHYS.abat(PHYS.sante(0)<=PHYS.sante(1)?0:1)}
  for(const p of tous())if(p.robot)robot(p);
  for(const p of tous()){p.x+=(p.px-p.x)*Math.min(1,dt*3);if(p.cassee&&TJ-p.cassee>(p.robot?5:8))p.cassee=0;if(p.bras>0&&p.arme<1&&TJ-p.der<.35)p.bras=Math.min(1,p.bras+dt/.13);else{if(p.robot)p.arme=clamp((TJ-p.der-.5)/2.6,0,1);const c=1-p.arme;p.bras+=(c-p.bras)*Math.min(1,dt*12)}
    if(p.trace&&TJ-p.tTrace<3){const q=p.q0;if(q&&!q.touche&&!q.sol&&!q.fini){const L=p.trace,d=L[L.length-1];if(!d||Math.hypot(d[0]-q.x,d[1]-q.y)>.75)L.push([q.x,q.y,q.z])}}}
  for(let i=0;i<n;i++)PHYS.pas(ds/n);
  if(ph==='attente'){if(!J.size)departA=0;else{const r=departA-TJ,s=Math.ceil(r);if(r<=D.compte&&s!==tics&&s>=0){tics=s;SONS.tic(s)}if(r<=0)partie()}
    if(!veille&&Math.min(PHYS.sante(0),PHYS.sante(1))<=0)veille=TJ+4;if(veille&&TJ>veille){veille=0;voile=1;monte(manche0);for(const p of tous())p.prochain=TJ+1+Math.random()*2}}
  else if(ph==='annonce'){const s=Math.ceil(D.annonce-(TJ-t0));if(s<=3&&s!==tics&&s>0){tics=s;SONS.tic(s)}if(TJ-t0>=D.annonce)combat()}
  else if(ph==='fin'&&rejoue&&TJ-t0>2.5)partie();
  else if(ph==='chute'){const a=TJ-t0,b=honneur;if(a<4.2&&!b.mort)SCENE.vise(b.x*.94,Math.max(3.5,Math.min(b.y,10.5)),43,2.2);if(a>1.7&&echB<1){echB=1}if(a>=4.4&&a-dt<4.4){SCENE.vise();SCENE.fx.confettis(1-perdant);SONS.victoire()}if(a>=D.chute)apresChute()}
  else if(ph==='fin'){if((TJ-t0)%3.2<dt&&TJ-t0<10)SCENE.fx.confettis(vainqueur);if(TJ-t0>dFin()){J.size?partie():salle()}}
  if(ph!=='attente'&&!J.size&&!window.__banc){veilleVide+=dt;if(veilleVide>14){veilleVide=0;salle()}}else veilleVide=0;
  for(const p of J.values())repond(p,false)}
let veilleVide=0;

/* ---------- textes et repères, par-dessus l'image ---------- */
const hud=$('hud'),c=hud.getContext('2d');let W=0,H=0,u=20,dpr=1;const F1='"Grenze Gotisch","Palatino Linotype",serif',F2='"Alegreya Sans","Trebuchet MS",sans-serif',OR='#f0c768',PARCH='#f6ead0',NUIT='rgba(18,13,9,.9)';
function taille(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);hud.width=W*dpr;hud.height=H*dpr;u=Math.min(H/20,W/34);SCENE.taille(W,H);fondP.clear()}
function texte(s,x,y,z,col,o={}){c.font=`700 ${z}px ${o.f||F2}`;c.textAlign=o.al||'left';c.textBaseline='middle';if(o.bord){c.lineJoin='round';c.lineWidth=z*(o.ep||.2);c.strokeStyle=o.bord;c.strokeText(s,x,y,o.max)}c.fillStyle=col;c.fillText(s,x,y,o.max)}
function coupe(t,max,z,f=F2){c.font=`700 ${z}px ${f}`;const L=[];let l='';for(const m of t.split(' ')){const e=l?l+' '+m:m;if(c.measureText(e).width>max&&l){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
/* panneau de bois sombre cerclé d'or : dessiné une fois, puis recopié */
const fondP=new Map();
function panneau(x,y,w,h,o={}){const k=[w|0,h|0,o.c||'',o.a||''].join();let f=fondP.get(k);if(!f){if(fondP.size>24)fondP.clear();f=document.createElement('canvas');const m=u*.4;f.width=(w+2*m)*dpr;f.height=(h+2*m)*dpr;const q=f.getContext('2d');q.scale(dpr,dpr);q.translate(m,m);const r=u*.28;q.shadowColor='rgba(0,0,0,.55)';q.shadowBlur=m*.7;q.shadowOffsetY=m*.2;const g=q.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(46,31,19,.96)');g.addColorStop(1,'rgba(24,16,10,.96)');q.fillStyle=g;q.beginPath();q.roundRect(0,0,w,h,r);q.fill();q.shadowColor='transparent';
    q.save();q.clip();q.globalAlpha=.10;for(let i=0;i<h/3;i++){q.fillStyle=i%2?'#000':'#c99a5a';const yy=Math.random()*h;q.fillRect(0,yy,w,.6+Math.random()*1.4)}q.restore();q.lineWidth=u*.09;q.strokeStyle=o.c||OR;q.beginPath();q.roundRect(u*.05,u*.05,w-u*.1,h-u*.1,r);q.stroke();q.lineWidth=u*.025;q.strokeStyle='rgba(255,230,170,.35)';q.beginPath();q.roundRect(u*.17,u*.17,w-u*.34,h-u*.34,r*.7);q.stroke();
    q.fillStyle=o.c||OR;for(const[a,b]of[[.3,.3],[w/u-.3,.3],[.3,h/u-.3],[w/u-.3,h/u-.3]]){q.beginPath();q.arc(a*u,b*u,u*.075,0,TAU);q.fill()}fondP.set(k,f)}const m=u*.4;c.drawImage(f,x-m,y-m,w+2*m,h+2*m)}
function ecu(eq,x,y,z){const E=EQUIPES[eq];c.save();c.translate(x,y);c.beginPath();c.moveTo(-z*.5,-z*.56);c.lineTo(z*.5,-z*.56);c.lineTo(z*.5,z*.02);c.quadraticCurveTo(z*.46,z*.46,0,z*.66);c.quadraticCurveTo(-z*.46,z*.46,-z*.5,z*.02);c.closePath();const g=c.createLinearGradient(0,-z*.5,0,z*.6);g.addColorStop(0,E.c);g.addColorStop(1,E.fonce);c.fillStyle=g;c.fill();c.lineWidth=z*.07;c.strokeStyle=OR;c.stroke();c.restore();SCENE.dessineIcone(c,SCENE.BLASON[eq],x,y-z*.02,z*.74,'#ffe3a0')}
const couronneP=(x,y,z,plein)=>{c.globalAlpha=plein?1:.28;SCENE.dessineIcone(c,'couronne',x,y,z,plein?'#ffd35a':'#e9dcc2');c.globalAlpha=1};

/* la solidité : un petit mur de vingt-quatre pierres par camp, elles tombent quand le château s'abîme */
const briques=[[],[]];
function mur(eq,x,y,w,h){const s=PHYS.sante(eq),nc=12,n=nc*2,cw=w/nc,ch=h/2,plein=Math.ceil(s*n-.001),E=EQUIPES[eq];for(let i=0;i<n;i++){const k=(i/2|0),r=i%2,X=eq?x+w-(k+1)*cw:x+k*cw,Y=y+r*ch,on=i<plein,b=briques[eq][i]||(briques[eq][i]={on});if(b.on&&!on){b.t=TJ;b.vx=(Math.random()-.5)*4;b.on=false}else if(on&&!b.on){b.on=true;b.t=0}
    c.fillStyle='rgba(255,240,210,.09)';c.fillRect(X+cw*.05,Y+ch*.06,cw*.9,ch*.86);if(on){const g=c.createLinearGradient(0,Y,0,Y+ch);g.addColorStop(0,s<.3?'#ffb08a':'#efe4cb');g.addColorStop(1,s<.3?'#c0442a':'#b4a487');c.fillStyle=g;c.fillRect(X+cw*.05,Y+ch*.06,cw*.9,ch*.86);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(X+cw*.05,Y+ch*.06,cw*.9,ch*.1)}
    else if(b.t&&TJ-b.t<.9){const a=TJ-b.t;c.globalAlpha=1-a/.9;c.fillStyle=E.clair;c.save();c.translate(X+cw/2+b.vx*u*a*.5,Y+ch/2+u*(6*a*a-1.2*a));c.rotate(b.vx*a*2);c.fillRect(-cw*.45,-ch*.43,cw*.9,ch*.86);c.restore();c.globalAlpha=1}}}
function bandeau(){const y=u*.42,h=u*2.15,w=Math.min(u*12.6,W*.37),jeu=ph==='jeu'||ph==='chute'||ph==='annonce';
  for(const eq of[0,1]){const x=eq?W-u*.45-w:u*.45,E=EQUIPES[eq];panneau(x,y,w,h,{c:E.c});const xe=eq?x+w-u*1.05:x+u*1.05;ecu(eq,xe,y+h*.49,u*1.42);const xa=eq?x+u*.35:x+u*2.05,la=w-u*2.4;texte(E.nom,eq?xa+la:xa,y+h*.27,u*.92,'#fff4dc',{f:F1,al:eq?'right':'left'});for(let i=0;i<GAGNE;i++)couronneP(eq?xa+u*.5+i*u*1.05:xa+la-u*.5-i*u*1.05,y+h*.25,u*.92,scores[eq]>i);mur(eq,xa,y+h*.52,la,h*.34)}
  /* au centre : la manche, le temps avant les fissures, le vent */
  const R=u*1.18,cx=W/2,cy=y+R+u*.02,t=clamp(1-tManche/CH.DUREE,0,1);panneau(cx-u*3.15,y,u*6.3,h);
  if(jeu){c.lineWidth=u*.17;c.strokeStyle='rgba(255,255,255,.14)';c.beginPath();c.arc(cx-u*2.05,y+h/2,u*.72,0,TAU);c.stroke();if(fiss){SCENE.dessineIcone(c,'ruine',cx-u*2.05,y+h/2,u*1.15,Math.sin(TJ*7)>0?'#ff7a4a':'#ffd0a0')}else{c.strokeStyle=t<.2?'#ff7a4a':OR;c.beginPath();c.arc(cx-u*2.05,y+h/2,u*.72,-PI/2,-PI/2+TAU*Math.max(.001,t));c.stroke();texte(String(Math.ceil(CH.DUREE-tManche)),cx-u*2.05,y+h/2+u*.05,u*.72,'#fff',{al:'center'})}
    texte('Manche '+(scores[0]+scores[1]+(ph==='chute'?0:1)),cx+u*.95,y+h*.28,u*.86,OR,{f:F1,al:'center'});if(manche)fleche(cx+u*.95,y+h*.67);else texte('Pas de vent',cx+u*.95,y+h*.68,u*.62,PARCH,{al:'center'})}
  else{texte(ph==='fin'?'Fin du siège':'Entraînement',cx,y+h*.32,u*.86,OR,{f:F1,al:'center',max:u*5.8});texte(ph==='fin'?scores[0]+' à '+scores[1]:'Tirez, c’est pour jouer !',cx,y+h*.68,u*.6,PARCH,{al:'center',max:u*5.8})}}
/* le vent : une flèche d'autant plus longue qu'il souffle fort */
function fleche(x,y){const k=vent/4.6,l=u*(.35+1.35*Math.min(1,Math.abs(k))),s=Math.sign(k)||1;texte('Vent',x-u*1.5,y,u*.56,PARCH,{al:'center'});const X=x+u*.55;c.strokeStyle='#9fe0ff';c.lineWidth=u*.16;c.lineCap='round';c.beginPath();c.moveTo(X-s*l*.6,y);c.lineTo(X+s*l*.6,y);c.moveTo(X+s*(l*.6-u*.3),y-u*.26);c.lineTo(X+s*l*.6,y);c.lineTo(X+s*(l*.6-u*.3),y+u*.26);c.stroke();c.lineCap='butt'}

/* prénoms au-dessus des catapultes, trajectoires, chiffres qui s'envolent */
function etiquettes(){for(const p of tous()){const[x,y]=SCENE.ecran(p.x,p.y,p.z+1.4),z=u*.62,mort=p.cassee,Y=y+u*.55;c.font=`700 ${z}px ${F2}`;const w=Math.min(c.measureText(p.n).width,SCENE.echelle()*(CAMPS[p.eq].length>1?3.9:9))+z*.7;c.fillStyle='rgba(14,10,7,.82)';c.beginPath();c.roundRect(x-w/2,Y-z*.62,w,z*1.24,z*.3);c.fill();c.fillStyle=p.coul;c.fillRect(x-w/2+z*.25,Y+z*.44,(w-z*.5)*(mort?1:p.arme),z*.12);texte(p.n,x,Y-z*.05,z,p.robot?'#cbbfa8':'#fff',{al:'center',max:w-z*.6});if(mort){texte('✕',x,Y-u*2.2,u*1.5,'#ff7a4a',{al:'center',bord:'rgba(0,0,0,.7)'})}}}
function trajectoires(){const M=mancheReelle();for(const p of tous()){
    /* le dernier tir, en pointillé léger, pour se corriger */
    if(p.trace&&p.trace.length>3&&TJ-p.tTrace<(CAMPS[0].length>3?6:11)&&!p.robot){c.fillStyle=p.coul;c.globalAlpha=.42*Math.min(1,((CAMPS[0].length>3?6:11)-(TJ-p.tTrace))/1.5);for(const q of p.trace){const[x,y]=SCENE.ecran(...q);c.beginPath();c.arc(x,y,u*.065,0,TAU);c.fill()}c.globalAlpha=1}
    if(!p.vise||p.cassee)continue;const d=SCENE.depart({x:p.x,y:p.y,z:p.z,s:p.s}),[vx,vy]=CH.vitesse(p.vise.p,p.vise.a),tv=(CH.XC*2-6)/Math.max(6,Math.abs(vx)),tt=Math.min(3.4,(vy+Math.sqrt(vy*vy+2*CH.G*(d.y+1)))/CH.G),fin=tt*(ph==='attente'?.62:M.apercu)*(p.robot?.45:1),n=Math.ceil(fin/.075);
    for(let i=1;i<=n;i++){const t=i*.075,X=d.x+p.s*vx*t,Y=d.y+vy*t-.5*CH.G*t*t,Z=d.z*(1-Math.min(1,t/Math.max(.6,tv)));const[x,y]=SCENE.ecran(X,Y,Z),k=1-i/(n+2),r=u*(.09+.13*k);c.globalAlpha=(p.robot?.45:.95)*(.25+.75*k);c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.arc(x,y+r*.3,r*1.25,0,TAU);c.fill();c.fillStyle=p.coul;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}c.globalAlpha=1}}
function envols(){for(let i=pops.length-1;i>=0;i--){const q=pops[i],a=TJ-q.t,f=TJ-q.der,dur=q.txt?1.6:2;if(f>dur){pops.splice(i,1);continue}if(!q.txt&&q.n<2)continue;const[x,y]=SCENE.ecran(q.x,q.y,q.z),z=q.txt?u*1.05:u*(.95+Math.min(1.5,q.n*.055)),k=Math.min(1,a*8),al=f>dur-.6?(dur-f)/.6:1;c.globalAlpha=al;texte(q.txt||'+'+q.n,clamp(x,u*2,W-u*2),Math.max(u*3.6,y-u*(1.1*Math.min(1,a)+.3*f)),z*(.5+.5*k)*(1+.18*Math.max(0,1-f*7)),q.c,{f:F1,al:'center',bord:'rgba(16,9,4,.85)',ep:.2});if(!q.txt&&q.n>4){const w=u*.52;texte(q.n>1?'pierres':'',clamp(x,u*2,W-u*2),Math.max(u*3.6,y-u*(1.1*Math.min(1,a)+.3*f))+z*.66,w,'#fff',{al:'center',bord:'rgba(16,9,4,.85)'})}c.globalAlpha=1}
  for(const m of msgs){const a=TJ-m.t;if(a>m.d)continue;const k=doux(a*5),f=a>m.d-.4?(m.d-a)/.4:1;c.globalAlpha=f;texte(m.txt,W/2,u*4.5,u*1.75*(.7+.3*k),m.c,{f:F1,al:'center',bord:'rgba(16,9,4,.88)',ep:.17,max:W*.8});if(m.sous)texte(m.sous,W/2,u*6,u*.86,'#fff',{al:'center',bord:'rgba(16,9,4,.88)',max:W*.7});c.globalAlpha=1}}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=PARAM.get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const l=lienManette();if(l===qrUrl&&qrCv)return qrCv;qrUrl=l;const q=qrcode(0,'M');q.addData(l);q.make();const n=q.getModuleCount(),k=8,m=3;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=(n+2*m)*k;const x=qrCv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrCv.width,qrCv.width);x.fillStyle='#1a1009';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k);return qrCv}
/* la salle d'attente : QR code au-dessus de la rivière, les deux camps qui se remplissent */
function salon(){const w=u*11.6,h=u*13.5,x=W/2-w/2,y=u*3.05,q=u*7.3;panneau(x,y,w,h);texte('La bataille',W/2,y+u*1.05,u*1.5,OR,{f:F1,al:'center'});texte('de châteaux',W/2,y+u*2.35,u*1.5,OR,{f:F1,al:'center'});
  if(relaisOk>=0){c.imageSmoothingEnabled=false;c.drawImage(qr(),W/2-q/2,y+u*3.25,q,q);c.imageSmoothingEnabled=true}else texte('Connexion…',W/2,y+u*6.8,u*.9,PARCH,{al:'center'});
  const r=departA?departA-TJ:0,yy=y+u*11.35;if(J.size&&r<=D.compte+.05)texte('Départ dans '+Math.max(1,Math.ceil(r)),W/2,yy+u*.45,u*1.35,'#fff',{f:F1,al:'center'});else if(J.size){texte('Départ dans '+Math.ceil(r)+' s',W/2,yy,u*.92,'#fff',{al:'center'});texte('ou « On commence » sur un téléphone',W/2,yy+u*1.05,u*.62,PARCH,{al:'center',max:w-u})}else{texte('Scannez pour prendre une catapulte',W/2,yy,u*.7,'#fff',{al:'center',max:w-u*.8});texte('1 à 12 joueurs, deux camps',W/2,yy+u*.95,u*.62,PARCH,{al:'center'})}
  if(!J.size)return;for(const eq of[0,1]){const L=camp(eq);if(!L.length)continue;const wl=u*5.6,xl=eq?x+w+u*.35:x-wl-u*.35,hl=u*(1.35+L.length*.95);panneau(xl,y,wl,hl,{c:EQUIPES[eq].c});texte(EQUIPES[eq].nom,xl+wl/2,y+u*.78,u*.92,'#fff4dc',{f:F1,al:'center'});L.forEach((p,i)=>{const Y=y+u*(1.75+i*.95);c.fillStyle=p.coul;c.beginPath();c.arc(xl+u*.65,Y,u*.24,0,TAU);c.fill();texte(p.n,xl+u*1.15,Y+u*.03,u*.7,'#fff',{max:wl-u*1.6})})}}
function annonce(){const a=TJ-t0,M=mancheReelle(),k=doux(a*2.4)*doux((D.annonce-a)*3),w=Math.min(W*.8,u*21),L=coupe(M.phrase,w-u*2,u*.88),h=u*(2.9+L.length*1.08),y=u*3.3-(1-k)*u*2;c.globalAlpha=k;panneau(W/2-w/2,y,w,h);texte(M.nom,W/2,y+u*1.3,u*1.75,OR,{f:F1,al:'center',max:w-u*1.4});L.forEach((l,i)=>texte(l,W/2,y+u*(2.75+i*1.08),u*.88,'#fff',{al:'center'}));c.globalAlpha=1;const s=Math.ceil(D.annonce-a);if(s<=3&&s>0){const f=D.annonce-a-s+1;c.globalAlpha=Math.min(1,f*2);texte(String(s),W/2,H*.62,u*(3.2+1.6*f),'#fff',{f:F1,al:'center',bord:'rgba(16,9,4,.85)',ep:.12});c.globalAlpha=1}}
function chute(){const a=TJ-t0;if(a<2.1)return;const g=1-perdant,k=doux((a-2.1)*2.6),E=EQUIPES[g],w=Math.min(W*.84,u*20),h=u*3.7,y=u*3.3-(1-k)*u*2;c.globalAlpha=k;panneau(W/2-w/2,y,w,h,{c:E.c});ecu(g,W/2-w/2+u*2.1,y+h*.48,u*2.3);const x=W/2+u*1.3;texte(scores[g]>=GAGNE?E.nom+' gagnent le siège !':'La manche aux '+E.court+' !',x,y+u*1.3,u*1.4,'#fff4dc',{f:F1,al:'center',max:w-u*5});texte('La couronne des '+EQUIPES[perdant].court+' est à terre',x,y+u*2.65,u*.88,E.clair,{al:'center',max:w-u*5});c.globalAlpha=1}
function bilan(){const a=TJ-t0,k=doux(a*2),E=EQUIPES[vainqueur],P=EQUIPES[1-vainqueur],w=Math.min(W*.66,u*21),lg=coupe(gage[2],w-u*2.2,u*.86),h=u*(3.1+2.2+lg.length*1.05+.5+(titres.length?titres.length*1.12+.5:0)),x=W/2-w/2,y=u*3.05-(1-k)*u;c.globalAlpha=k;panneau(x,y,w,h,{c:E.c});ecu(vainqueur,x+u*1.7,y+u*1.55,u*1.9);texte('Victoire des '+E.court+' !',W/2+u*1,y+u*1.5,u*1.85,'#fff4dc',{f:F1,al:'center',max:w-u*5});
  let Y=y+u*3.05;c.fillStyle='rgba(255,236,200,.10)';c.beginPath();c.roundRect(x+u*.5,Y,w-u,u*(1.75+lg.length*1.05),u*.25);c.fill();texte('Gage pour les '+P.court+' : '+gage[1],W/2,Y+u*.85,u*1.05,OR,{f:F1,al:'center',max:w-u*1.8});lg.forEach((l,i)=>texte(l,W/2,Y+u*(1.95+i*1.05),u*.86,'#fff',{al:'center'}));Y+=u*(1.75+lg.length*1.05)+u*.85;
  titres.forEach((q,i)=>{const yy=Y+i*u*1.12;c.fillStyle=q.p.coul;c.beginPath();c.arc(x+u*1.1,yy,u*.24,0,TAU);c.fill();texte(q.p.n,x+u*1.65,yy,u*.78,'#fff',{max:u*3.6});texte(q.t,x+u*5.5,yy,u*.78,OR,{max:u*6.3});texte(q.d,x+w-u*.8,yy,u*.66,PARCH,{al:'right',max:w-u*13.1})});
  c.globalAlpha=1;const r=Math.ceil(dFin()-(TJ-t0));texte(J.size?'Nouvelle bataille dans '+Math.max(0,r)+' s, ou « Rejouer » sur un téléphone':'',W/2,Math.min(H-u*.9,y+h+u*.9),u*.72,'#fff',{al:'center',bord:'rgba(16,9,4,.85)'})}
/* pendant la partie, un petit QR code au-dessus de la rivière pour les retardataires */
function qrPetit(){if(relaisOk<0||J.size>=NMAX)return;const z=u*2.7,x=W/2-z/2,y=H-z-u*.95;c.globalAlpha=.94;c.imageSmoothingEnabled=false;c.drawImage(qr(),x,y,z,z);c.imageSmoothingEnabled=true;c.globalAlpha=1;texte('Rejoindre',W/2,H-u*.46,u*.5,'#fff',{al:'center',bord:'rgba(0,0,0,.7)'})}
function textes(dt){c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);const serre=SCENE.vue.w<SCENE.base-12;if(!serre&&ph!=='fin')trajectoires();if(!serre)etiquettes();if(ph!=='fin'&&ph!=='chute')envols();if(ph==='attente'){salon()}else{bandeau();if(ph==='annonce'){qrPetit();annonce()}else if(ph==='jeu')qrPetit();else if(ph==='chute')chute();else if(ph==='fin')bilan()}
  if(voile>0){voile=Math.max(0,voile-dt*2.2);c.fillStyle='rgba(8,6,4,'+doux(voile)+')';c.fillRect(0,0,W,H)}}

/* ---------- boucle ---------- */
let derT=now(),lent=0,nIm=0;
function image(){const T=now(),brut=T-derT,dt=clamp(brut,0,window.__pasMax||.05);derT=T;TJ+=dt;tick(dt);SCENE.synchro();SCENE.poseTirs(PHYS.tirs,dt*ech);SCENE.poseCatapultes(tous().map(p=>({x:p.x,y:p.y,z:p.z,s:p.s,bras:p.bras,c:p.coul,mun:p.arme>.55&&!p.cassee?p.mu:'',cassee:p.cassee})));SCENE.image(dt*mix(1,ech,.7),vent);textes(dt);nIm++;
  /* ordinateur qui peine : image un peu moins fine, puis ombres plus simples */
  if(!window.__banc&&!PARAM.get('net')&&brut<.5){lent=lent*.98+(brut>.027?1:0)*.02;if(lent>.75&&SCENE.qual>.6&&nIm>120){SCENE.finesse(SCENE.qual-.18);lent=0;nIm=0}}}
function boucle(){if(!window.__pause)image();requestAnimationFrame(boucle)}
function bouton(){$('depart').textContent='Manche de départ : '+(manche0+1)}
async function demarre(){bouton();const R=await import('./rapier/rapier.mjs');await PHYS.charge(R.default||R);await SCENE.init($('gl'));try{await Promise.all(['Grenze Gotisch','Alegreya Sans'].map(f=>document.fonts.load('700 40px "'+f+'"')))}catch(e){}range();monte(manche0);taille();relais();SONS.musique(1);derT=now();pretPhys=true;requestAnimationFrame(boucle);for(const k of[0,1,2])setTimeout(()=>SCENE.charge(k),2500+k*1500)}
demarre();
addEventListener('resize',()=>{if(pretPhys)taille()});
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SONS.demarre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
addEventListener('pointerdown',()=>{if(SONS.ac)SONS.ac.resume()});
$('depart').onclick=()=>{manche0=(manche0+1)%3;ls('ch_manche',manche0);bouton();if(ph==='attente'){voile=1;monte(manche0)}};
$('nouveau').onclick=()=>{code=gen();ls('ch_code',code);for(const p of J.values())fermeDirect(p);J.clear();relais();qrUrl='';salle()};
/* touches communes de Geogame : flèche droite = la suite, flèche gauche = la manche d'avant */
function suite(){if(!pretPhys)return;if(ph==='attente'){if(J.size)pret();else partie()}else if(ph==='annonce')combat();else if(ph==='jeu')PHYS.abat(PHYS.sante(0)<=PHYS.sante(1)?0:1);else if(ph==='chute')apresChute();else if(ph==='fin')partie()}
function retour(){if(!pretPhys||ph==='attente')return;salle()}
const nomSuite=()=>ph==='attente'?'Lancer la partie':ph==='fin'?'Rejouer':ph==='jeu'?'Finir la manche':'Passer';
if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>pretPhys,suite,retour,nom:nomSuite});else addEventListener('keydown',e=>{if(e.key==='ArrowRight')suite();else if(e.key==='ArrowLeft')retour()});
window.__ecran={J,D,partie,pret,suite,retour,salle,tir,geste,complet,image,range,lance,combat,fin,evt,get ph(){return ph},get CAMPS(){return CAMPS},get scores(){return scores},get manche(){return manche},get TJ(){return TJ},get code(){return code},get tManche(){return tManche},set manche0(v){manche0=v},set perdant(v){perdant=v},set scores(v){scores=v},get relaisOk(){return relaisOk},get gage(){return gage},get titres(){return titres},get pret2(){return pretPhys}};
}
