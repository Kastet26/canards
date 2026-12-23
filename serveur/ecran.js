/* Le serveur maladroit : l'écran projeté au sol, ou au mur et sur une télé, voir MUR (une salle de café vue de dessus).
   Chaque invité scanne le QR code : son téléphone, tenu à plat, devient son plateau, dessiné au sol à son prénom avec ses verres.
   Les verres subissent exactement ce que subit le téléphone (pente, à-coups de la marche), mesuré soixante fois par seconde et reçu
   en liaison directe : ils glissent, s'entrechoquent, basculent par-dessus bord et se brisent au sol. On marche pour livrer
   (pas comptés par le téléphone) : chaque livraison rapporte les verres encore debout. Trois services, et tout tourne seul. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur); // au mur ou sur une télé : le rappel du bas se lit à l'endroit
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),FONT='system-ui,"Segoe UI",Roboto,sans-serif';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('sv_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('sv_code',code)}
const PARAM=new URLSearchParams(location.search),GLISSE=clamp(+PARAM.get('glisse')||1,.4,2.5);
const NMAX=10,BOTS=['Tonton','Mamie','Le clown'],TW=.15,TH=.21,HT=.9,PAS=14,VBORD=.5,ABASC=3.6,GCH=16;
/* les trois services : nombre de verres, poussée (m/s²) à partir de laquelle un verre se met à glisser, frottement une fois lancé, durée */
const MAN=[{nv:3,ms:1.9,mk:1.25,d:55},{nv:4,ms:1.6,mk:1.05,d:55},{nv:5,ms:1.3,mk:.85,d:60}];
const TYPES=[{k:'flute',nom:'Champagne',r:.027,val:3,col:0xf0b81e},{k:'vin',nom:'Vin rouge',r:.034,val:2,col:0x7a0a1e},{k:'biere',nom:'Bière',r:.046,val:1,col:0xe8a020},
  {k:'cocktail',nom:'Cocktail',r:.039,val:2,col:0xff7a1a},{k:'menthe',nom:'Menthe à l’eau',r:.032,val:1,col:0x1fc452},{k:'cafe',nom:'Café',r:.048,val:1,col:0x4a2a14}];
const DEFIS=[['🚶','Service en salle','Marchez dans toute la pièce, plateau bien à plat.'],['🔙','Service à reculons','Tout le monde marche en arrière !'],['🦀','Service en crabe','On ne se déplace que sur le côté, en pas chassés.'],
  ['🦆','Service en canard','Genoux pliés : on marche accroupi !'],['💃','Service en dansant','On livre en se déhanchant, comme sur la piste.'],['🩰','Service sur la pointe des pieds','Talons décollés du sol, comme une ballerine.'],
  ['🦩','Service à cloche-pied','Sur un seul pied ! On change de pied quand on veut.'],['🧟','Service des zombies','Bras tendu devant soi, démarche de mort-vivant.'],['✋','Service de l’autre main','Changez de main : les droitiers à gauche, les gauchers à droite.'],
  ['🏃','Coup de feu en cuisine','Les clients s’impatientent : on trottine !'],['🤴','Service de palace','Menton levé, une main dans le dos, pas lents et élégants.']];
const GAGES=['est de corvée : à boire pour tout le monde, servi avec le sourire !','porte un vrai verre d’eau sur la tête pendant trente secondes.','présente le menu du soir avec la voix d’un serveur de palace.','ramasse tous les verres vides de la soirée.',
  'sert un verre à son voisin de gauche, avec une révérence.','annonce un plat du jour inventé, avec l’accent italien.','fait le tour de la pièce en criant « Chaud devant ! ».'];

/* ---------- joueurs et déroulé ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,jeu=[],plein=false,relaisOk=-1,mi=0,defis=[],gage='',hh=false,perdant=null;
function now(){return performance.now()/1000}
const humains=()=>[...J.values()].filter(p=>!p.bot),liste=()=>ph==='attente'?humains().sort((a,b)=>a.arr-b.arr):jeu,regle=()=>MAN[ph==='attente'?0:mi];
function retire(id){const p=J.get(id);if(!p)return;fermeDirect(p);for(const v of p.verres)ote(v.m);if(p.v)detruit(p.v);J.delete(id)}
function couleurLibre(c,id){const prises=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function nettoieNom(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Serveur'}
function nouveau(id,n,c,bot){return{id,n,c,bot,vu:now(),arr:now(),s:-1,ax:0,ay:0,fx:0,fy:0,st:0,pas0:0,tEch:0,score:0,casse:0,livr:0,rang:0,verres:[],vide:0,recharge:0,parfait:true,evt:['',0],direct:false,pc:null,dc:null,rtt:-1,vuD:0,
  cx:0,cz:0,k:5,part:false,tinte:0,hab:Math.random(),ph0:rnd(0,9),gust:0,ga:0,gm:0}}
function evt(p,k){p.evt=[k,p.evt[1]+1];if(p.direct&&p.dc&&(k==='casse'||k==='livre'))try{p.dc.send((k==='casse'?'c':'l')+p.evt[1])}catch(e){}}
/* une mesure du téléphone : numéro, poussée sur les verres (m/s²), chemin parcouru (en pas) */
function mesure(p,s,ax,ay,st){if(!isFinite(s+ax+ay+st))return;if(s<=p.s&&s>p.s-300)return;p.s=s;p.ax=clamp(ax,-12,12);p.ay=clamp(ay,-12,12);if(st<p.pas0)p.pas0=st;p.st=st;p.tEch=now()}
function recoit(t,m,c){const seg=t.split('/'),genre=seg[seg.length-2];if(genre==='s')return signal(seg[seg.length-1],m,c);
  if(!m||typeof m.id!=='string'||m.id.length>12)return;let p=J.get(m.id);const T=now();
  if(!p){if(humains().length>=NMAX){plein=true;return}p=nouveau(m.id,nettoieNom(m.n),couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),false);J.set(m.id,p);tinteS();if(ph==='attente'){if(departA&&departA-T<10)departA=T+10;charge(p);place()}}
  p.vu=T;if(typeof m.n==='string')p.n=nettoieNom(m.n);if(m.c!==p.cDem&&!p.part){p.cDem=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}
  if(!p.direct)mesure(p,+m.s,+m.ax,+m.ay,+m.st)}

/* liaison directe : le téléphone propose, l'écran répond, puis les mesures arrivent sans passer par Internet */
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(id,m,c){const p=J.get(id);if(!p||p.bot||!directPossible||!m||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;const ouvert=()=>{if(p.dc===dc){p.direct=true;p.vuD=now()}};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();
      dc.onclose=()=>{if(p.dc===dc)p.direct=false};dc.onmessage=e=>recoitDirect(p,String(e.data))});
    if(p.sigK!==m.k||!J.has(id)){o.pc.close();return}p.pc=o.pc;c.publish(SUJET+code+'/r/'+id,JSON.stringify({sdp:o.sdp,k:m.k}),{qos:0})}catch(e){}}

function recoitDirect(p,d){const T=now();p.vuD=p.vu=T;if(d[0]==='q'){p.rtt=clamp(Math.round(Date.now()-(+d.slice(1))),0,999);return}const a=d.split(',');mesure(p,+a[0],+a[1],+a[2],+a[3])}
let derPing=0;
function pings(T){if(T-derPing<1)return;derPing=T;for(const p of humains()){if(!p.direct||!p.dc)continue;if(T-p.vuD>2.5){p.direct=false;continue}try{if(p.rtt>=0)p.dc.send('r'+p.rtt);p.dc.send('p'+Date.now())}catch(e){}}}

function pioche(L,n){const a=[...L];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,n)}
function lecture(txt){return Math.max(7,txt.split(' ').length*.55+2)}
function phase(n){ph=n;t0=now();hh=false;
  if(n==='intro'){mi=0;defis=[DEFIS[0],...pioche(DEFIS.slice(1),2)];for(const p of jeu){p.score=p.casse=p.livr=p.rang=0}videSol();for(const p of jeu)charge(p)}
  if(n==='annonce'){videSol();for(const p of jeu)charge(p);clocheS(1)}
  if(n==='service'){for(const p of jeu){p.pas0=p.st;p.parfait=true}clocheS(2)}
  if(n==='bilan'){classe();clocheS(3)}
  if(n==='fin'){classe();const L=[...jeu].sort((a,b)=>b.rang-a.rang);perdant=L.find(p=>!p.bot)||L[0];gage=pioche(GAGES,1)[0];fanfare();confettis()}
  if(n==='attente'){videSol();for(const[id,p]of J)if(p.bot)retire(id);jeu=[];for(const p of humains()){p.part=false;charge(p)}}
  place();diffuse(true)}
function partie(){for(const[id,p]of J)if(p.bot)retire(id);const H=humains().sort((a,b)=>a.arr-b.arr).slice(0,NMAX);
  let k=0;while(H.length<3){const p=nouveau('bot'+k,BOTS[k],couleurLibre(0,'bot'+k),true);p.arr=now()+k;J.set(p.id,p);H.push(p);k++}
  for(const p of J.values())p.part=H.includes(p);jeu=H;phase('intro')}
function classe(){[...jeu].sort((a,b)=>(b.score-a.score)||(a.casse-b.casse)).forEach((p,i)=>p.rang=i+1)}
const dureeAnnonce=()=>lecture(defis[mi][1]+' '+defis[mi][2]),dureeFin=()=>Math.max(22,lecture(gage)+8);

function tick(dt){const T=now(),L=liste();pings(T);
  if(ph==='attente'){for(const[id,p]of J)if(!p.bot&&T-p.vu>9){retire(id);place()}const n=humains().length;plein=n>=NMAX;
    if(n===0)departA=0;else{if(!departA)departA=T+(n>=2?25:40);if(n>=2&&departA-T>25)departA=T+25}if(departA&&T>=departA&&n>0)partie()}
  else if(ph==='intro'){if(T-t0>=5)phase('annonce')}
  else if(ph==='annonce'){if(T-t0>=dureeAnnonce())phase('service')}
  else if(ph==='service'){const r=MAN[mi].d-(T-t0);if(!hh&&r<15){hh=true;caisse();diffuse(true)}if(r<=0)phase('bilan')}
  else if(ph==='bilan'){if(T-t0>=6){if(mi<2){mi++;phase('annonce')}else phase('fin')}}
  else if(ph==='fin'){if(T-t0>dureeFin()){departA=humains().length?T+8:0;phase('attente')}}
  const actif=ph==='service'||ph==='attente';
  for(const p of L){if(p.bot)robot(p,T,dt);else if(T-p.tEch>.7)p.ax=p.ay=0;
    if(actif){let r=dt;while(r>1e-5){const h=Math.min(r,.008);glisse(p,h,T);r-=h}
      if(p.vide&&T-p.vide>2.2)charge(p);if(p.recharge&&T>=p.recharge){p.recharge=0;charge(p)}
      if(ph==='service'&&!p.recharge&&p.verres.length&&p.st-p.pas0>=PAS)livre(p,T)}}
  diffuse(false)}
/* les robots : une main qui tremble un peu, avec un faux mouvement de temps en temps */
function robot(p,T,dt){if(ph==='service')p.st+=dt*(1.25+p.hab*.5);if(p.gust<T&&Math.random()<dt*(.1+.12*(1-p.hab))&&ph==='service'){p.gust=T+rnd(.25,.5);p.ga=rnd(0,TAU);p.gm=rnd(2.4,4.4)}
  const g=p.gust>T?p.gm:0;p.ax=Math.sin(T*2.3+p.ph0)*.45+Math.sin(T*5.3+p.ph0*2)*.3+Math.cos(p.ga)*g;p.ay=Math.cos(T*1.9+p.ph0)*.45+Math.sin(T*4.7+p.ph0*3)*.3+Math.sin(p.ga)*g;p.tEch=T}

/* ---------- la physique des verres : frottement sec sur le plateau, rebord, chocs entre verres ---------- */
function glisse(p,dt,T){const R=regle(),ms=R.ms/GLISSE,mk=R.mk/GLISSE,ax=p.ax,ay=p.ay,am=Math.hypot(ax,ay),V=p.verres;
  for(let i=V.length-1;i>=0;i--){const v=V[i],sp=Math.hypot(v.vx,v.vy);
    if(sp<.003){if(am<=ms){v.vx=v.vy=0;continue}v.vx=(ax-mk*ax/am)*dt;v.vy=(ay-mk*ay/am)*dt}
    else{const nx=v.vx+(ax-mk*v.vx/sp)*dt,ny=v.vy+(ay-mk*v.vy/sp)*dt;if(nx*v.vx+ny*v.vy<=0&&am<=ms){v.vx=v.vy=0}else{v.vx=nx;v.vy=ny}}
    v.x+=v.vx*dt;v.y+=v.vy*dt;
    /* le rebord retient un verre qui arrive doucement ; trop vite, ou plateau trop penché, il bascule par-dessus */
    const bx=TW-v.ty.r,by=TH-v.ty.r;let tombe=false;
    if(Math.abs(v.x)>bx){const sg=Math.sign(v.x),vn=v.vx*sg;if(vn>VBORD||ax*sg>ABASC)tombe=true;else{v.x=sg*bx;if(vn>.14)tinte(p,T,vn);v.vx=-v.vx*.15}}
    if(!tombe&&Math.abs(v.y)>by){const sg=Math.sign(v.y),vn=v.vy*sg;if(vn>VBORD||ay*sg>ABASC)tombe=true;else{v.y=sg*by;if(vn>.14)tinte(p,T,vn);v.vy=-v.vy*.15}}
    if(tombe)chute(p,v,i,T)}
  for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++){const a=V[i],b=V[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),m=a.ty.r+b.ty.r;if(d>=m||d<1e-6)continue;
    const nx=dx/d,ny=dy/d,e=(m-d)/2;a.x-=nx*e;a.y-=ny*e;b.x+=nx*e;b.y+=ny*e;const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const q=-rv*.65;a.vx-=nx*q;a.vy-=ny*q;b.vx+=nx*q;b.vy+=ny*q;if(rv<-.12)tinte(p,T,-rv)}}}
function tinte(p,T,v){if(T-p.tinte<.09)return;p.tinte=T;tinteVerre(clamp(v*2,.3,1))}
const CASES=[[-.07,.125],[.07,.125],[-.07,0],[.07,0],[-.07,-.125],[.07,-.125]];
function charge(p){for(const v of p.verres)ote(v.m);p.verres=[];p.vide=0;p.recharge=0;p.pas0=p.st;p.parfait=true;if(!p.v)p.v=visuel(p);
  const n=regle().nv,cs=pioche(CASES,n),T=now();for(let i=0;i<n;i++){const ty=i===0?TYPES[0]:TYPES[Math.random()*TYPES.length|0],m=PREF[ty.k].clone();m.position.set(cs[i][0],.009,-cs[i][1]);m.rotation.y=rnd(0,TAU);m.scale.setScalar(.01);p.v.pl.add(m);
    p.verres.push({ty,x:cs[i][0],y:cs[i][1],vx:0,vy:0,m,liq:m.getObjectByName('liq'),ne:T+i*.07})}}
function ote(m){if(m.parent)m.parent.remove(m)}
const chutes=[],envols=[];
function chute(p,v,i,T){p.verres.splice(i,1);sc.attach(v.m);const k=p.v.g.scale.x,sp=Math.hypot(v.vx,v.vy)||1,vv=Math.max(sp*1.3,.95);
  chutes.push({m:v.m,ty:v.ty,vx:v.vx/sp*vv*k,vy:.5,vz:-v.vy/sp*vv*k,wx:rnd(-9,9),wz:rnd(-9,9),k});p.casse++;p.parfait=false;evt(p,'casse');if(!p.verres.length)p.vide=T}
function livre(p,T){const R=p.verres;let pts=0;for(const v of R){pts+=v.ty.val;sc.attach(v.m);envols.push({m:v.m,t:T,s:v.m.scale.x})}const bonus=p.parfait?2:0;pts=(pts+bonus)*(hh?2:1);p.verres=[];p.score+=pts;p.livr++;p.recharge=T+.5;p.pas0=p.st;
  flotte(p,'+'+pts+' €'+(bonus?' · sans casse !':''),'#1a1208','rgba(255,207,80,.96)',2);caisse();evt(p,'livre')}

let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<.2)return;derDiff=T;const L=liste(),d=defis[mi],
    t=ph==='attente'?(departA?departA-T:0):ph==='intro'?5-(T-t0):ph==='annonce'?dureeAnnonce()-(T-t0):ph==='service'?MAN[mi].d-(T-t0):ph==='bilan'?6-(T-t0):dureeFin()-(T-t0),
    m={ph,t:+t.toFixed(1),n:humains().length,plein,mn:mi+1,hh:hh?1:0,ms:+(regle().ms/GLISSE).toFixed(2),df:d&&ph!=='attente'?d:null,j:L.map(p=>[p.id,p.n,p.c,p.score,p.verres.length,+clamp((p.st-p.pas0)/PAS,0,1).toFixed(2),p.rang,p.evt[0],p.evt[1],p.direct?1:0])};
  const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+'/e',s,{qos:0})}

/* ---------- relais : l'écran écoute sur tous les relais à la fois ---------- */
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/s/+'],recoit,(e)=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}
relais();

/* ---------- sons (après un clic sur « Plein écran et son ») ---------- */
let ac=null,sortie=null,bruitB=null;
function audio(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.7;sortie.connect(k).connect(ac.destination);
  bruitB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){ac=null}}
function ton(type,f,t,d,v,f2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g).connect(sortie);o.start(t);o.stop(t+d+.02)}
function souffle(t,d,v,f0,f1,type,att,q){if(!ac)return;const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruitB;b.loop=true;f.type=type||'bandpass';f.Q.value=q||1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(att||Math.min(.02,d*.2)));g.gain.exponentialRampToValueAtTime(.0005,t+d);b.connect(f).connect(g).connect(sortie);b.start(t,Math.random()*.5);b.stop(t+d+.05)}
function tinteS(){if(!ac)return;const t=ac.currentTime;ton('sine',1568,t,.15,.06);ton('sine',2093,t+.07,.2,.05)}
function tinteVerre(v){if(!ac)return;const t=ac.currentTime,f=rnd(2600,4300);ton('sine',f,t,.22,.035*v);ton('sine',f*2.41,t,.09,.012*v)}
/* verre qui se brise : claquement, pluie d'éclats aigus, tessons qui retombent */
function fracas(porcelaine){if(!ac)return;const t=ac.currentTime;souffle(t,.07,.5,3500,7000,'highpass',.002);souffle(t+.02,.35,.22,6000,9000,'highpass',.01);ton('triangle',porcelaine?420:260,t,.09,.2,90);
  for(let i=0;i<9;i++){const d=i?rnd(0,.26):0,f=porcelaine?rnd(1500,3600):rnd(2800,8200);ton('sine',f,t+d,rnd(.08,.3),rnd(.03,.07));if(i%3===0)ton('triangle',f*1.5,t+d,.05,.03)}}
function caisse(){if(!ac)return;const t=ac.currentTime;souffle(t,.05,.12,2500,1500,'bandpass',.003);ton('sine',1976,t+.05,.5,.08);ton('sine',2637,t+.13,.7,.08);ton('sine',3951,t+.13,.4,.03)}
function clocheS(n){if(!ac)return;const t=ac.currentTime;for(let i=0;i<n;i++){ton('sine',2217,t+i*.22,1.1,.12);ton('sine',4434,t+i*.22,.5,.04);ton('sine',5540,t+i*.22,.3,.02)}}
function fanfare(){if(!ac)return;const t=ac.currentTime;[[523,0],[659,.15],[784,.3],[1047,.45],[784,.7],[1047,.85]].forEach(([f,d])=>{ton('triangle',f,t+d,.35,.12);ton('square',f/2,t+d,.2,.03)})}
/* petit swing de bistrot pendant le service (original) : contrebasse qui marche, balais, accords de vibraphone */
let mPas=-1;const BASSE=[38,42,45,47,43,47,50,52,36,40,43,45,45,49,52,49],ACC=[[62,66,69,73],[59,62,67,71],[60,64,67,71],[61,64,67,73]];
function musique(T){if(!ac||(ph!=='service'&&ph!=='annonce'))return;const tempo=hh?168:138,st=60/tempo/2,pos=Math.floor((T-t0)/st);if(pos===mPas)return;mPas=pos;const t=ac.currentTime+.03+(pos%2?st*.3:0),mf=m=>440*2**((m-69)/12),v=ph==='annonce'?.5:1;
  if(pos%2===0){const n=BASSE[(pos>>1)%16];ton('triangle',mf(n),t,.32,.11*v);ton('sine',mf(n)/2,t,.25,.08*v)}
  souffle(t,pos%2?.05:.09,(pos%4===2?.05:.028)*v,6500,5000,'highpass',.004);
  if(pos%16===0||pos%16===7){for(const n of ACC[(pos>>4)%4]){ton('sine',mf(n+12),t,.7,.022*v);ton('sine',mf(n+12)*4,t,.12,.004*v)}}}

/* ---------- rendu 3D ---------- */
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});R.setPixelRatio(1);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),Lw=10,H=14,PERS=H/(H-HT),cam=new THREE.PerspectiveCamera(40,1,4,60);cam.up.set(0,0,-1);let Ww=10;
const lin=h=>new THREE.Color(h).convertSRGBToLinear(),V3=(x,y,z)=>new THREE.Vector3(x,y,z),LUM=V3(-.17,1,-.22).normalize();
sc.add(new THREE.HemisphereLight(lin(0xfff0dc),lin(0x6a5038),.62));
const cle=new THREE.DirectionalLight(lin(0xfff0d8),2.0);cle.position.copy(LUM).multiplyScalar(30);cle.castShadow=true;cle.shadow.mapSize.set(2048,2048);cle.shadow.bias=-.0004;cle.shadow.normalBias=.02;cle.shadow.radius=5;
Object.assign(cle.shadow.camera,{left:-12,right:12,top:8,bottom:-8,near:1,far:70});cle.shadow.camera.updateProjectionMatrix();sc.add(cle);
const tex=(cv,rep,srgb=true)=>{const t=new THREE.CanvasTexture(cv);if(srgb)t.encoding=THREE.sRGBEncoding;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t},
  toile=(w,h,f)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'),w,h);return cv};
/* reflets : un plafond de café, chaud, avec ses suspensions allumées */
{const cv=toile(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8a7860');g.addColorStop(.2,'#a08c72');g.addColorStop(.5,'#4a3a2c');g.addColorStop(1,'#1c140e');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<9;i++){const cx=i*58+25,cy=30+(i%3)*22,r=x.createRadialGradient(cx,cy,0,cx,cy,26);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.4,'rgba(255,220,160,.8)');r.addColorStop(1,'rgba(255,200,120,0)');x.fillStyle=r;x.fillRect(0,0,w,h)}});
  const t=tex(cv);t.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromEquirectangular(t).texture;pm.dispose()}
function relief(cv,k){const w=cv.width,h=cv.height,src=cv.getContext('2d').getImageData(0,0,w,h).data,o=document.createElement('canvas');o.width=w;o.height=h;const x=o.getContext('2d'),im=x.createImageData(w,h),d=im.data,L=i=>(src[i*4]*.3+src[i*4+1]*.59+src[i*4+2]*.11)/255;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=L(j*w+(i+1)%w)-L(j*w+(i-1+w)%w),b=L(((j+1)%h)*w+i)-L(((j-1+h)%h)*w+i),nx=-a*k,ny=-b*k,l=Math.hypot(nx,ny,1),q=(j*w+i)*4;d[q]=(nx/l*.5+.5)*255;d[q+1]=(-ny/l*.5+.5)*255;d[q+2]=(1/l*.5+.5)*255;d[q+3]=255}
  x.putImageData(im,0,0);return o}
const VN=(()=>{const P=new Float32Array(65536).map(()=>Math.random());return(x,y,per)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),g=(a,b)=>P[(((b%per)+per)%per)*256+(((a%per)+per)%per)];
  return mix(mix(g(xi,yi),g(xi+1,yi),u),mix(g(xi,yi+1),g(xi+1,yi+1),u),v)}})();
const fbm=(x,y,per,o=4)=>{let s=0,a=.5,f=1;for(let i=0;i<o;i++){s+=a*VN(x*f,y*f,per*f);f*=2;a*=.5}return s};

/* le sol : grandes dalles d'ardoise bleutée, deux tons en damier discret, veines, joints */
const dalles=toile(1024,1024,(x,w)=>{const im=x.createImageData(w,w),d=im.data;for(let j=0;j<w;j++)for(let i=0;i<w;i++){const ti=i>>9,tj=j>>9,u=i/w*8,v=j/w*8,n=fbm(u+ti*13.7,v+tj*7.3,64,4),m=fbm(u*4+5,v*4+9,64,3),
      fonce=(ti+tj)%2,c=.78+(n-.5)*.42+(m-.5)*.16,q=(j*w+i)*4;d[q]=clamp((fonce?50:68)*c,0,255);d[q+1]=clamp((fonce?60:80)*c,0,255);d[q+2]=clamp((fonce?74:96)*c,0,255);d[q+3]=255}x.putImageData(im,0,0);
  for(let k=0;k<34;k++){let px=Math.random()*w,py=Math.random()*w,a=Math.random()*6;x.strokeStyle=Math.random()<.5?`rgba(200,215,235,${rnd(.06,.2)})`:`rgba(10,14,20,${rnd(.1,.3)})`;x.lineWidth=rnd(.6,2.4);x.beginPath();x.moveTo(px,py);for(let s=0;s<22;s++){a+=rnd(-.5,.5);const l=rnd(8,26);px+=Math.cos(a)*l;py+=Math.sin(a)*l;x.lineTo(px,py)}x.stroke()}
  x.fillStyle='#14181d';for(const q of[0,512]){x.fillRect(q-3,0,6,w);x.fillRect(0,q-3,w,6)}x.fillRect(w-3,0,3,w);x.fillRect(0,w-3,w,3);
  x.fillStyle='rgba(255,255,255,.07)';for(const q of[0,512]){x.fillRect(q+3,0,2,w);x.fillRect(0,q+3,w,2)}});
const solT=tex(dalles,1),solN=tex(relief(dalles,2.5),1,false),solM=new THREE.MeshStandardMaterial({map:solT,normalMap:solN,normalScale:new THREE.Vector2(.6,.6),roughness:.46,metalness:0,envMapIntensity:.7});
const solMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),solM);solMesh.receiveShadow=true;sc.add(solMesh);

const vignette=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:tex(toile(256,256,(x)=>{const g=x.createRadialGradient(128,128,50,128,128,182);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.6,'rgba(0,0,0,.18)');g.addColorStop(1,'rgba(0,0,0,.72)');x.fillStyle=g;x.fillRect(0,0,256,256)}),0,false),transparent:true,depthWrite:false}));vignette.position.y=.003;sc.add(vignette);
/* ---------- le plateau : noyer verni, rebord laqué à la couleur du joueur, poignées en laiton ---------- */
function rr(hw,hh,r,S){S.moveTo(-hw+r,-hh);S.lineTo(hw-r,-hh);S.absarc(hw-r,-hh+r,r,-Math.PI/2,0,false);S.lineTo(hw,hh-r);S.absarc(hw-r,hh-r,r,0,Math.PI/2,false);S.lineTo(-hw+r,hh);S.absarc(-hw+r,hh-r,r,Math.PI/2,Math.PI,false);S.lineTo(-hw,-hh+r);S.absarc(-hw+r,-hh+r,r,Math.PI,Math.PI*1.5,false);return S}
const noyer=toile(512,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'#40220f');g.addColorStop(.5,'#4e2b15');g.addColorStop(1,'#3c1f0e');x.fillStyle=g;x.fillRect(0,0,w,h);
  for(let i=0;i<260;i++){const px=Math.random()*w,l=Math.random();x.strokeStyle=l<.5?`rgba(30,14,6,${rnd(.12,.4)})`:`rgba(190,130,80,${rnd(.06,.2)})`;x.lineWidth=rnd(.6,3);x.beginPath();x.moveTo(px,0);x.bezierCurveTo(px+rnd(-14,14),h*.3,px+rnd(-14,14),h*.7,px+rnd(-8,8),h);x.stroke()}
  for(let i=0;i<3;i++){const cx=Math.random()*w,cy=Math.random()*h;for(let r=4;r<34;r+=5){x.strokeStyle=`rgba(30,14,6,${.3-r*.007})`;x.lineWidth=1.4;x.beginPath();x.ellipse(cx,cy,r*.6,r*1.5,0,0,TAU);x.stroke()}}});
const noyerT=tex(noyer,1),noyerN=tex(relief(noyer,1.6),1,false);noyerT.repeat.set(2.1,2.1);noyerN.repeat.set(2.1,2.1);noyerT.offset.set(.5,.5);noyerN.offset.set(.5,.5);
const boisM=new THREE.MeshPhysicalMaterial({map:noyerT,normalMap:noyerN,normalScale:new THREE.Vector2(.35,.35),roughness:.58,clearcoat:.12,clearcoatRoughness:.4,envMapIntensity:.35}),
  laitonM=new THREE.MeshStandardMaterial({color:lin(0xe2b45a),metalness:1,roughness:.24,envMapIntensity:1.3});
const GP=(()=>{const rot=g=>g.rotateX(-Math.PI/2),fond=rot(new THREE.ExtrudeGeometry(rr(TW+.013,TH+.013,.036,new THREE.Shape()),{depth:.008,bevelEnabled:false,curveSegments:10})),
    an=rr(TW+.015,TH+.015,.038,new THREE.Shape());an.holes.push(rr(TW,TH,.024,new THREE.Path()));
  const bord=rot(new THREE.ExtrudeGeometry(an,{depth:.016,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:3,curveSegments:10}));bord.translate(0,.008,0);
  const poignee=rot(new THREE.TorusGeometry(.045,.0065,10,24,Math.PI));return{fond,bord,pD:poignee.clone().rotateY(-Math.PI/2),pG:poignee.clone().rotateY(Math.PI/2)}})();
function visuel(p){const g=new THREE.Group(),pl=new THREE.Group();g.add(pl);const laque=new THREE.MeshPhysicalMaterial({color:lin(COULEURS[p.c][1]),roughness:.3,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.55});
  const f=new THREE.Mesh(GP.fond,boisM);f.castShadow=f.receiveShadow=true;pl.add(f);const b=new THREE.Mesh(GP.bord,laque);b.castShadow=b.receiveShadow=true;pl.add(b);
  for(const[geo,x]of[[GP.pD,TW+.017],[GP.pG,-TW-.017]]){const m=new THREE.Mesh(geo,laitonM);m.position.set(x,.016,0);m.castShadow=true;pl.add(m)}
  g.position.set(p.cx,HT,p.cz);g.scale.setScalar(.01);sc.add(g);return{g,pl,laque,ci:p.c}}
function detruit(v){sc.remove(v.g);v.laque.dispose()}

/* ---------- les verres ---------- */
const verreM=new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.17,roughness:.03,envMapIntensity:1.5,side:THREE.DoubleSide,depthWrite:false}),
  bordM=new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.85,roughness:.04,envMapIntensity:3}),
  porcM=new THREE.MeshPhysicalMaterial({color:lin(0xf6f2ea),roughness:.18,clearcoat:1,clearcoatRoughness:.05}),mousseM=new THREE.MeshStandardMaterial({color:lin(0xfff8e6),roughness:.95}),
  inoxM=new THREE.MeshStandardMaterial({color:lin(0xd8dce0),metalness:1,roughness:.2}),glaceM=new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.5,roughness:.08,envMapIntensity:2.5});
const couleurM=(col,r=.5,e=0)=>new THREE.MeshStandardMaterial({color:lin(col),roughness:r,emissive:lin(col),emissiveIntensity:e,side:THREE.DoubleSide});
function agrume(peau,pulpe){return tex(toile(128,128,(x)=>{x.translate(64,64);x.fillStyle=peau;x.beginPath();x.arc(0,0,62,0,TAU);x.fill();x.fillStyle='#fff6dc';x.beginPath();x.arc(0,0,54,0,TAU);x.fill();
  for(let i=0;i<9;i++){x.save();x.rotate(i/9*TAU);x.fillStyle=pulpe;x.beginPath();x.moveTo(4,3);x.quadraticCurveTo(30,2,49,6);x.quadraticCurveTo(46,26,36,30);x.quadraticCurveTo(18,16,4,3);x.fill();x.restore()}}))}
const ombrelleT=tex(toile(128,128,(x)=>{x.translate(64,64);for(let i=0;i<12;i++){x.fillStyle=i%2?'#ff4f8a':'#fff2f6';x.beginPath();x.moveTo(0,0);x.arc(0,0,64,i/12*TAU,(i+1)/12*TAU);x.fill()}x.strokeStyle='rgba(120,20,60,.5)';x.lineWidth=2;for(let i=0;i<12;i++){x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(i/12*TAU)*64,Math.sin(i/12*TAU)*64);x.stroke()}}));
const liqT=tex(toile(128,128,(x)=>{const g=x.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.7,'#d6d6d6');g.addColorStop(.92,'#8a8a8a');g.addColorStop(1,'#5a5a5a');x.fillStyle=g;x.fillRect(0,0,128,128)})),
  refletT=tex(toile(128,128,(x)=>{x.lineCap='round';x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=7;x.beginPath();x.arc(64,64,44,3.5,4.5);x.stroke();x.strokeStyle='rgba(255,255,255,.45)';x.lineWidth=4;x.beginPath();x.arc(64,64,46,.5,1.0);x.stroke();x.fillStyle='rgba(255,255,255,.7)';x.beginPath();x.ellipse(44,40,7,4,-.7,0,TAU);x.fill()}),0,false),
  refletM=new THREE.MeshBasicMaterial({map:refletT,transparent:true,depthWrite:false,opacity:.8});
const PREF=(()=>{const tour=(a,s=30)=>new THREE.LatheGeometry(a.map(([r,y])=>new THREE.Vector2(r,y)),s),O={};
  for(const t of TYPES){const g=new THREE.Group(),add=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m},
      col=(r,y)=>{const m=add(new THREE.TorusGeometry(r,.0022,8,36).rotateX(Math.PI/2),bordM,0,y,0);m.renderOrder=4;return m},
      liq=(r,y,c,e=.32)=>{const mat=new THREE.MeshPhysicalMaterial({color:lin(c),map:liqT,emissive:lin(c),emissiveMap:liqT,emissiveIntensity:e,roughness:.1,clearcoat:.6,envMapIntensity:.45});mat.shadowSide=THREE.DoubleSide;const m=add(new THREE.CircleGeometry(r,30).rotateX(-Math.PI/2),mat,0,y,0);m.name='liq';m.castShadow=true;const rf=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2).rotateX(-Math.PI/2),refletM);rf.position.y=.0012;rf.renderOrder=2;m.add(rf);return m},
      corps=a=>{const m=add(tour(a),verreM);m.renderOrder=3;return m},
      paille=(c,x,z,a)=>{const m=add(new THREE.CylinderGeometry(.0032,.0032,.15,8),couleurM(c,.5,.15),x,.085,z);m.rotation.set(.38*Math.cos(a),0,.38*Math.sin(a));m.castShadow=true},
      tranche=(map,x,y,z,r,ry)=>{const m=add(new THREE.CylinderGeometry(r,r,.004,24),new THREE.MeshStandardMaterial({map,roughness:.5,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.18}),x,y,z);m.rotation.set(.5,ry,.25);m.castShadow=true};
    if(t.k==='flute'){corps([[0,0],[.027,0],[.027,.004],[.004,.008],[.004,.09],[.015,.115],[.021,.17],[.02,.2]]);col(.02,.2);liq(.0192,.176,t.col,.16);
      for(let i=0;i<5;i++)add(new THREE.SphereGeometry(.0016,6,5),mousseM,rnd(-.012,.012),.1775,rnd(-.012,.012))}
    else if(t.k==='vin'){corps([[0,0],[.034,0],[.034,.004],[.004,.008],[.004,.07],[.03,.095],[.039,.125],[.03,.17]]);col(.03,.17);liq(.037,.122,t.col,.1)}
    else if(t.k==='biere'){corps([[0,0],[.044,0],[.044,.13],[.039,.13],[.039,.008],[0,.008]]);col(.0415,.13);liq(.039,.112,t.col,.12);const an=add(new THREE.TorusGeometry(.03,.007,8,18,Math.PI),verreM,.044,.066,0);an.rotation.z=-Math.PI/2;an.renderOrder=3;
      const m0=add(new THREE.SphereGeometry(.038,20,10),mousseM,0,.122,0);m0.scale.y=.3;m0.castShadow=true;for(let i=0;i<9;i++){const a=i/9*TAU+rnd(-.2,.2),r=i<6?.024:.008;add(new THREE.SphereGeometry(rnd(.009,.014),10,8),mousseM,Math.cos(a)*r,.131,Math.sin(a)*r)}}
    else if(t.k==='cocktail'){corps([[0,0],[.035,0],[.039,.1],[.036,.1],[.032,.008],[0,.008]]);col(.0375,.1);liq(.0345,.084,t.col,.16);for(const[x,z,a]of[[.008,.006,.4],[-.012,-.008,1.3],[.004,-.016,2.2]]){const c=add(new THREE.BoxGeometry(.017,.017,.017),glaceM,x,.085,z);c.rotation.set(a,a*1.7,a*.6)}
      paille(0xd81e3c,-.012,.012,.8);tranche(agrume('#f08a1a','#ffab3d'),.031,.103,-.012,.021,.6);
      const o=add(new THREE.ConeGeometry(.034,.014,12,1,true),new THREE.MeshStandardMaterial({map:ombrelleT,roughness:.7,side:THREE.DoubleSide}),-.016,.13,-.016);o.rotation.set(.25,0,-.3);o.castShadow=true}
    else if(t.k==='menthe'){corps([[0,0],[.03,0],[.032,.14],[.029,.14],[.027,.008],[0,.008]]);col(.0305,.14);liq(.0275,.122,t.col,.16);paille(0xffffff,.008,.008,2.4);tranche(agrume('#f2d21a','#ffe96a'),-.025,.142,.008,.018,2.2);
      for(const[x,z,a]of[[.006,-.012,.3],[-.004,-.016,1.4]]){const f=add(new THREE.SphereGeometry(.009,10,6),couleurM(0x1f8a3a,.6),x,.127,z);f.scale.set(1,.2,.55);f.rotation.y=a}
      const c=add(new THREE.BoxGeometry(.015,.015,.015),glaceM,-.008,.123,.01);c.rotation.set(.5,.8,.2)}
    else{const s=add(tour([[0,0],[.03,0],[.048,.009],[.048,.012],[.03,.004],[0,.004]]),porcM);s.castShadow=true;add(tour([[0,.004],[.02,.004],[.031,.05],[.028,.05],[.019,.011],[0,.011]]),porcM).castShadow=true;liq(.0272,.043,t.col,.04);
      const cr=add(new THREE.RingGeometry(.019,.0272,30).rotateX(-Math.PI/2),couleurM(0xb07a40,.4,.2),0,.0435,0);cr.renderOrder=2;const an=add(new THREE.TorusGeometry(.011,.004,8,14,Math.PI),porcM,.031,.03,0);an.rotation.z=-Math.PI/2;
      const cu=add(new THREE.BoxGeometry(.05,.002,.007),inoxM,-.004,.013,.039);cu.rotation.y=.3;add(new THREE.SphereGeometry(.007,10,6),inoxM,.022,.013,.031).scale.y=.3;
      const su=add(new THREE.BoxGeometry(.014,.01,.014),porcM,-.03,.014,-.026);su.rotation.y=.5}
    O[t.k]=g}return O})();

/* éclats de verre et flaques, au sol */
const NE=800,ecl=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.6,.5,0,.36,-.42,0,.3,0,.07,0],3));g.setIndex([0,2,1,0,1,3,1,2,3,2,0,3]);g.computeVertexNormals();
  const m=new THREE.InstancedMesh(g,new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.6,roughness:.02,envMapIntensity:4,side:THREE.DoubleSide}),NE);m.frustumCulled=false;m.renderOrder=5;sc.add(m);return m})(),
  E=[...Array(NE)].map(()=>({on:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0,wx:0,wy:0,wz:0,s:0,pose:0,fin:0})),obj=new THREE.Object3D(),coul=new THREE.Color();let eI=0;
{obj.scale.setScalar(0);obj.updateMatrix();for(let i=0;i<NE;i++){ecl.setMatrixAt(i,obj.matrix);ecl.setColorAt(i,coul.set(0xffffff))}}
function eclats(x,z,ty,k,vx,vz){const n=ty.k==='cafe'?14:22,c=ty.k==='cafe'?lin(0xfaf6ee):lin(0xe8f4ff).lerp(lin(ty.col),.12);
  for(let i=0;i<n;i++){const e=E[eI],a=rnd(0,TAU),v=rnd(.3,2.4)*k*.11;Object.assign(e,{on:1,x,y:.08,z,vx:Math.cos(a)*v+vx*.5,vy:rnd(1.2,4.6),vz:Math.sin(a)*v+vz*.5,rx:rnd(0,6),ry:rnd(0,6),rz:rnd(0,6),wx:rnd(-14,14),wy:rnd(-8,8),wz:rnd(-14,14),s:rnd(.007,.02)*k*(i<3?1.6:1),pose:0,fin:0});
    ecl.setColorAt(eI,c);eI=(eI+1)%NE}ecl.instanceColor.needsUpdate=true}
function majEclats(dt,T){for(let i=0;i<NE;i++){const e=E[i];if(!e.on)continue;
    if(!e.pose){e.vy-=20*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;e.rx+=e.wx*dt;e.ry+=e.wy*dt;e.rz+=e.wz*dt;if(e.y<=.012){e.y=.012;if(e.vy<-2.2){e.vy*=-.32;e.vx*=.55;e.vz*=.55}else{e.pose=1;e.rx=e.rz=0}}}
    let s=e.s;if(e.fin){const q=1-(T-e.fin)/.5;if(q<=0){e.on=0;s=0}else s*=q}obj.position.set(e.x,e.y,e.z);obj.rotation.set(e.rx,e.ry,e.rz);obj.scale.setScalar(s);obj.updateMatrix();ecl.setMatrixAt(i,obj.matrix)}ecl.instanceMatrix.needsUpdate=true}
const tacheT=[0,1,2].map(()=>tex(toile(256,256,(x)=>{x.translate(128,128);const n=11,rs=[...Array(n)].map(()=>rnd(52,96)),forme=()=>{x.beginPath();for(let i=0;i<=n*8;i++){const a=i/(n*8)*TAU,u=i/8,i0=Math.floor(u)%n,i1=(i0+1)%n,f=u-Math.floor(u),r=mix(rs[i0],rs[i1],f*f*(3-2*f));i?x.lineTo(Math.cos(a)*r,Math.sin(a)*r):x.moveTo(r,0)}};
    x.fillStyle='#e4e4e4';forme();x.fill();for(let i=0;i<14;i++){const a=rnd(0,TAU),r=rnd(84,120);x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r,rnd(2,8),0,TAU);x.fill()}
    x.save();forme();x.clip();x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=16;forme();x.stroke();x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=5;x.lineCap='round';x.beginPath();x.arc(-6,-4,38,3.6,4.6);x.stroke();x.fillStyle='rgba(255,255,255,.6)';x.beginPath();x.ellipse(-22,-20,10,5,-.7,0,TAU);x.fill();x.restore()}))),tacheG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),flaques=[];
function flaque(x,z,ty,k){if(flaques.length>44){const f=flaques.shift();sc.remove(f.m);f.m.material.dispose()}const mat=new THREE.MeshPhysicalMaterial({color:lin(ty.col),map:tacheT[Math.random()*3|0],transparent:true,opacity:.7,roughness:.05,clearcoat:1,envMapIntensity:1.2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),
    m=new THREE.Mesh(tacheG,mat);m.position.set(x,.006+flaques.length*.0004,z);m.rotation.y=rnd(0,TAU);m.renderOrder=1;m.scale.setScalar(.01);sc.add(m);flaques.push({m,t:now(),s:rnd(.11,.15)*k*(ty.k==='biere'?1.3:1),fin:0})}
function videSol(){const T=now();for(const f of flaques)if(!f.fin)f.fin=T;for(const e of E)if(e.on&&!e.fin)e.fin=T}
function majSol(dt,T){for(let i=flaques.length-1;i>=0;i--){const f=flaques[i],a=T-f.t;f.m.scale.setScalar(f.s*(1-Math.exp(-a*9))*(1+Math.min(a,6)*.03));if(f.fin){const q=1-(T-f.fin)/.6;if(q<=0){sc.remove(f.m);f.m.material.dispose();flaques.splice(i,1)}else f.m.material.opacity=.7*q}}
  /* verres en chute libre : ils s'éloignent du plateau en tournant, puis éclatent au sol */
  for(let i=chutes.length-1;i>=0;i--){const c=chutes[i],m=c.m;c.vy-=GCH*dt;m.position.x+=c.vx*dt;m.position.y+=c.vy*dt;m.position.z+=c.vz*dt;m.rotation.x+=c.wx*dt;m.rotation.z+=c.wz*dt;
    if(m.position.y<=.06*c.k){sc.remove(m);chutes.splice(i,1);eclats(m.position.x,m.position.z,c.ty,c.k,c.vx,c.vz);flaque(m.position.x,m.position.z,c.ty,c.k);fracas(c.ty.k==='cafe')}}
  /* verres livrés : ils s'envolent vers le client */
  for(let i=envols.length-1;i>=0;i--){const e=envols[i],a=(T-e.t)/.45;if(a>=1){sc.remove(e.m);envols.splice(i,1)}else{e.m.position.y+=dt*3.5;e.m.scale.setScalar(e.s*(1-a*a))}}}

/* ---------- mise en place : les plateaux se partagent l'image, le plus grand possible ---------- */
function place(){const L=liste(),n=L.length;if(!n)return;const att=ph==='attente',x0=-Ww/2+(att?Ww*.37:Ww*.02),x1=Ww/2-Ww*.02,z0=-Lw/2+Lw*.205,z1=Lw/2-Lw*.09,aw=x1-x0,ah=z1-z0;let b=null;
  for(let cols=1;cols<=n;cols++){const rows=Math.ceil(n/cols),cw=aw/cols,ch=ah/rows,k=Math.min(cw*.78/(2*(TW+.065)),ch*.72/(2*(TH+.02)),11);if(!b||k>b.k)b={k,cols,rows,cw,ch}}
  L.forEach((p,i)=>{const r=Math.floor(i/b.cols),col=i%b.cols,nr=r===b.rows-1?n-r*b.cols:b.cols;p.cx=(x0+aw/2+(col-(nr-1)/2)*b.cw)/PERS;p.cz=(z0+b.ch*(r+.5)-b.ch*.075)/PERS;p.k=b.k/PERS})}
function layout(){const a=innerWidth/innerHeight;Ww=Lw*a;cam.aspect=a;cam.fov=2*Math.atan(Lw/2/H)*180/Math.PI;cam.position.set(0,H,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();
  solMesh.scale.set(Ww+1,1,Lw+1);vignette.scale.set(Ww+1,1,Lw+1);solT.repeat.set((Ww+1)/4,(Lw+1)/4);solN.repeat.copy(solT.repeat);place();qrUrl=null}
addEventListener('resize',()=>{R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;layout()});

/* ---------- HUD 2D ---------- */
const hud=$('hud'),c=hud.getContext('2d');R.setSize(innerWidth,innerHeight,false);hud.width=innerWidth;hud.height=innerHeight;let qrUrl=null,qrCv=null;layout();
const v3=new THREE.Vector3(),ecr=(x,y,z)=>{v3.set(x,y,z).project(cam);return[(v3.x+1)/2*hud.width,(1-v3.y)/2*hud.height]};
function texte(s,x,y,z,col,max,poids=800,al='center'){c.font=`${poids} ${z}px ${FONT}`;c.textAlign=al;c.textBaseline='middle';c.fillStyle=col||'#fff';c.fillText(s,x,y,max)}
function pastille(s,x,y,z,col,fond,max){c.font=`800 ${z}px ${FONT}`;const w=Math.min(max||1e9,c.measureText(s).width)+z*1.1;c.fillStyle=fond||'rgba(22,16,12,.8)';c.beginPath();c.roundRect(x-w/2,y-z*.8,w,z*1.6,z*.8);c.fill();c.textAlign='center';c.textBaseline='middle';c.fillStyle=col||'#fff';c.fillText(s,x,y+z*.04,max||1e9);return w}
function coupe(txt,max,font){c.font=font;const L=[];let l='';for(const m of txt.split(' ')){const e=l?l+' '+m:m;if(c.measureText(e).width>max&&l){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
/* le grand panneau du haut : étiquette, pictogramme, titre, explication, chrono */
function haut(o){const W=hud.width,L=hud.height,hh2=L*.168,y0=L*.012,x0=W*.012,w=W-2*x0,pr=o.prog!=null,emoW=o.emo?hh2*.95:0,tx=x0+hh2*.22+emoW,tw=w-hh2*.44-emoW-(pr?hh2*.95:0);
  c.fillStyle=o.fond||'rgba(22,16,12,.9)';c.beginPath();c.roundRect(x0,y0,w,hh2,hh2*.18);c.fill();c.strokeStyle=o.c||'#ffcf50';c.lineWidth=Math.max(2,hh2*.02);c.stroke();
  if(o.emo){c.font=`${hh2*.58}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(o.emo,x0+hh2*.16+emoW/2,y0+hh2*.54)}
  if(o.etq)texte(o.etq.toUpperCase(),tx,y0+hh2*.15,hh2*.105,o.c||'#ffcf50',tw,800,'left');
  texte(o.txt,tx,y0+hh2*(o.sous?.4:.56),hh2*.27,'#fff',tw,900,'left');
  if(o.sous){const z=hh2*.14,Ls=coupe(o.sous,tw,`600 ${z}px ${FONT}`).slice(0,2);Ls.forEach((l,i)=>texte(l,tx,y0+hh2*(Ls.length>1?.66:.72)+i*z*1.25,z,'rgba(255,255,255,.92)',tw,600,'left'))}
  if(pr){const cx=x0+w-hh2*.55,cy=y0+hh2*.5,r=hh2*.33;c.lineWidth=r*.24;c.strokeStyle='rgba(255,255,255,.16)';c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke();c.strokeStyle=o.c||'#ffcf50';c.lineCap='round';c.beginPath();c.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+TAU*clamp(o.prog,0,1));c.stroke();c.lineCap='butt';texte(String(o.sec),cx,cy+r*.04,r*.8,'#fff',r*1.5,900)}}
/* rappel court en bas, retourné pour ceux d'en face (à l'endroit quand l'image est au mur) */
function bas(s,col){const W=hud.width,L=hud.height,bh=Math.round(L*.062);c.save();c.translate(W/2,L-bh/2-L*.008);if(!MUR)c.rotate(Math.PI);c.fillStyle='rgba(22,16,12,.85)';c.beginPath();c.roundRect(-W*.488,-bh/2,W*.976,bh,bh*.4);c.fill();texte(s,0,0,bh*.46,col||'#fff',W*.94,700);c.restore()}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=PARAM.get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=4;qrCv=toile((n+2*m)*k,(n+2*m)*k,(x,w)=>{x.fillStyle='#fff';x.fillRect(0,0,w,w);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k)});return qrCv}
function salle(T){const W=hud.width,L=hud.height,n=humains().length,seul=n===0,qs=Math.min(W*(seul?.3:.24),L*(seul?.42:.36)),x=seul?W/2:W*.185,y=L*.57,q=qr(),t=departA?Math.max(0,Math.ceil(departA-T)):0;
  c.fillStyle='rgba(22,16,12,.9)';c.beginPath();c.roundRect(x-qs*.68,y-qs*.74,qs*1.36,qs*1.6,qs*.08);c.fill();c.imageSmoothingEnabled=false;c.drawImage(q,x-qs/2,y-qs*.6,qs,qs);c.imageSmoothingEnabled=true;
  texte('Scanne pour jouer !',x,y+qs*.53,qs*.115,'#ffcf50',qs*1.25);texte('Salle '+code+(relaisOk<0?' · connexion…':''),x,y+qs*.71,qs*.07,'#fff',qs*1.25,600);
  haut({etq:'Jeu avec les téléphones',emo:'🍸',txt:'Le serveur maladroit',sous:seul?'Scannez le QR code : votre téléphone, tenu à plat, devient votre plateau. Si vous penchez, les verres glissent et se brisent !':'Entraînez-vous : téléphone à plat, écran vers le plafond. Votre plateau est celui à votre prénom.',prog:seul?null:t/25,sec:t});
  bas(seul?'Scannez le QR code avec votre téléphone':plein?'Salle pleine : dix serveurs !':'Départ dans '+t+' s · '+n+' serveur'+(n>1?'s':''));
  if(!ac)texte('Clique sur « Plein écran et son » pour activer le son',W/2,L*.905,L*.02,'rgba(255,255,255,.9)',W*.8,600)}
const fx=[];function flotte(p,txt,col,fond,dur=1.6){fx.push({p,txt,col,fond,t:now(),dur})}
const rangTxt=r=>r===1?'1er':r+'e';
function etiquettes(T,L){const s=Math.min(hud.width,hud.height);
  for(const p of L){const v=p.v;if(!v)continue;const g=v.g.position,k=v.g.scale.x,[sx,sy]=ecr(g.x,HT,g.z+(TH+.05)*k),[lx]=ecr(g.x-TW*k,HT,g.z),[rx]=ecr(g.x+TW*k,HT,g.z),lw=rx-lx,z=clamp(lw*.105,s*.014,s*.03);
    const txt=ph==='attente'||ph==='intro'?p.n:ph==='fin'?rangTxt(p.rang)+' · '+p.n+' · '+p.score+' €':p.n+' · '+p.score+' €';
    const or=ph==='fin'&&p.rang===1;c.font=`800 ${z}px ${FONT}`;const w=Math.min(lw*1.5,c.measureText(txt).width)+z*2.3,x0=sx-w/2,yy=sy+z*.3;c.fillStyle=or?'rgba(255,207,80,.96)':'rgba(22,16,12,.85)';c.beginPath();c.roundRect(x0,yy-z*.8,w,z*1.6,z*.8);c.fill();
    c.fillStyle=COULEURS[p.c][1];c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=z*.1;c.beginPath();c.arc(x0+z*.85,yy,z*.4,0,TAU);c.fill();c.stroke();c.textAlign='left';c.textBaseline='middle';c.fillStyle=or?'#1a1208':'#fff';c.font=`800 ${z}px ${FONT}`;c.fillText(txt,x0+z*1.55,yy+z*.04,lw*1.5);
    /* témoin de liaison : vert = directe, orange = par relais */
    if(!p.bot){c.fillStyle=p.direct?'#4be06a':'#ff9a2a';c.beginPath();c.arc(sx+w/2+z*.55,sy+z*.3,z*.2,0,TAU);c.fill()}
    if(ph==='service'){const bw=lw*1.05,bh=z*.42,by=sy+z*1.45,q=clamp((p.st-p.pas0)/PAS,0,1);c.fillStyle='rgba(22,16,12,.82)';c.beginPath();c.roundRect(sx-bw/2,by,bw,bh,bh/2);c.fill();if(q>.02){c.fillStyle=COULEURS[p.c][1];c.beginPath();c.roundRect(sx-bw/2,by,bw*q,bh,bh/2);c.fill()}
      if(!p.verres.length&&p.vide)pastille('Plateau vide ! On recharge…',sx,ecr(g.x,HT,g.z)[1],z*.9,'#fff','rgba(200,40,30,.92)',lw*1.6)}}
  for(const f of fx){const a=T-f.t,v=f.p.v;if(a>f.dur||!v)continue;const[sx,sy]=ecr(v.g.position.x,HT,v.g.position.z),k=Math.min(1,a*5),e=k<1?1+.3*Math.sin(k*Math.PI):1;
    c.save();c.translate(sx,sy-s*.02-a*s*.03);c.scale(e,e);c.globalAlpha=clamp((f.dur-a)*3,0,1);pastille(f.txt,0,0,s*.03,f.col,f.fond,s*.5);c.restore()}
  c.globalAlpha=1;for(let i=fx.length-1;i>=0;i--)if(T-fx[i].t>fx[i].dur)fx.splice(i,1)}
let conf=[];function confettis(){const s=Math.min(hud.width,hud.height),cols=['#ffd23a','#e8423a','#3a7be8','#3fbf5a','#ff7ac0','#ffffff'];conf=[...Array(160)].map(()=>({x:Math.random()*hud.width,y:-Math.random()*hud.height*.7,v:s*rnd(.15,.35),r:Math.random()*6,w:rnd(.6,1),c:cols[Math.random()*cols.length|0]}))}
const podium=()=>[...jeu].sort((a,b)=>a.rang-b.rang).slice(0,3).map(p=>rangTxt(p.rang)+' '+p.n+' '+p.score+' €').join('   ·   ');

/* ---------- boucle ---------- */
let tp=now();
function majPlateau(p,T,dt){const v=p.v;if(v.ci!==p.c){v.ci=p.c;v.laque.color.copy(lin(COULEURS[p.c][1]))}const g=v.g,q=Math.min(1,dt*7);g.position.x+=(p.cx-g.position.x)*q;g.position.z+=(p.cz-g.position.z)*q;g.scale.setScalar(g.scale.x+(p.k-g.scale.x)*q);
  /* le plateau penche comme le téléphone (à peine lissé, pour ne pas trembler) */
  const f=Math.min(1,dt*30);p.fx+=(p.ax-p.fx)*f;p.fy+=(p.ay-p.fy)*f;v.pl.rotation.z=-clamp(p.fx/9.81,-.55,.55);v.pl.rotation.x=-clamp(p.fy/9.81,-.55,.55);
  for(const e of p.verres){const a=clamp((T-e.ne)/.3,.01,1);e.m.scale.setScalar(a<1?a*(1+.25*Math.sin(a*Math.PI)):1);e.m.position.x=e.x;e.m.position.z=-e.y;
    if(e.liq){e.liq.position.x=clamp(p.fx*.0011,-.004,.004);e.liq.position.z=clamp(-p.fy*.0011,-.004,.004);e.liq.rotation.z=clamp(p.fx*.02,-.12,.12);e.liq.rotation.x=clamp(p.fy*.02,-.12,.12)}}}
function boucle(){const T=now(),dt=Math.min(.05,T-tp);tp=T;tick(dt);musique(T);const L=liste();
  for(const p of J.values()){const on=L.includes(p);if(!p.v&&on)p.v=visuel(p);if(!p.v)continue;p.v.g.visible=on;if(on)majPlateau(p,T,dt)}
  majSol(dt,T);majEclats(dt,T);R.render(sc,cam);c.clearRect(0,0,hud.width,hud.height);const W=hud.width,Lh=hud.height,s=Math.min(W,Lh),a=T-t0;
  if(ph==='attente'){etiquettes(T,L);salle(T)}
  else if(ph==='intro'){etiquettes(T,L);haut({etq:'Trois services',emo:'🍸',txt:'Tout le monde debout, téléphone à plat !',sous:'Ton plateau est celui à ton prénom. Marche pour livrer : chaque verre encore debout rapporte un pourboire. Si tu penches, tout glisse…',prog:1-a/7,sec:Math.ceil(7-a)});bas('Téléphone à plat dans la main, écran vers le plafond')}
  else if(ph==='annonce'){const d=defis[mi],D=dureeAnnonce();etiquettes(T,L);haut({etq:'Service '+(mi+1)+' sur 3 · '+MAN[mi].nv+' verres'+(mi===2?' · plateau savonneux':mi===1?' · plateau mouillé':''),emo:d[0],txt:d[1],sous:d[2]+' Tenez vos plateaux à plat : on commence au coup de sonnette.',prog:1-a/D,sec:Math.ceil(D-a)});bas(d[1]+' · départ dans '+Math.ceil(D-a)+' s')}
  else if(ph==='service'){const d=defis[mi],D=MAN[mi].d,r=Math.max(0,Math.ceil(D-a));etiquettes(T,L);
    if(hh)haut({etq:'Service '+(mi+1)+' sur 3 · '+d[1],emo:'💰',txt:'Dernière tournée : pourboires doublés !',sous:d[2],prog:1-a/D,sec:r,c:'#ff7a5a',fond:'rgba(70,24,10,.92)'});
    else haut({etq:'Service '+(mi+1)+' sur 3',emo:d[0],txt:d[1],sous:d[2]+' Marchez pour remplir la barre : chaque livraison paie les verres encore debout.',prog:1-a/D,sec:r});
    bas(d[1]+' · '+r+' s'+(hh?' · pourboires doublés':''),hh?'#ffb09a':'#fff')}
  else if(ph==='bilan'){etiquettes(T,L);haut({etq:'Service '+(mi+1)+' sur 3 terminé',emo:'🛎️',txt:'On pose les plateaux !',sous:podium(),prog:1-a/7,sec:Math.ceil(7-a)});bas(mi<2?'On souffle : le prochain service arrive':'Voici les résultats…')}
  else if(ph==='fin'){etiquettes(T,L);const g=[...jeu].sort((x,y)=>x.rang-y.rang)[0],D=dureeFin();
    for(const q of conf){q.y+=q.v/60;q.r+=.12;c.save();c.translate(q.x+Math.sin(q.r)*8,q.y%(Lh+30));c.rotate(q.r);c.scale(Math.abs(Math.cos(q.r))*q.w+.1,q.w);c.fillStyle=q.c;c.fillRect(-s*.007,-s*.004,s*.014,s*.008);c.restore()}
    haut({etq:'Meilleur serveur de la soirée',emo:'🏆',txt:g?g.n+', avec '+g.score+' € de pourboires !':'Bravo !',sous:perdant&&jeu.length>1?'Gage : '+perdant.n+' '+gage:'',prog:1-a/D,sec:Math.ceil(D-a)});bas('Bravo à tous ! Nouvelle partie dans '+Math.max(0,Math.ceil(D-a))+' s')}
  requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);

/* ---------- boutons ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{audio();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('sv_code',code);for(const id of[...J.keys()])retire(id);jeu=[];departA=0;phase('attente');relais()};
GEOGAME.salon({ph:()=>ph,n:()=>humains().length,passe:'intro annonce bilan fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,partie,phase,charge,six(){const p=[...J.values()][0];charge(p);for(const v of p.verres)ote(v.m);p.verres=[];TYPES.forEach((ty,i)=>{const m=PREF[ty.k].clone();p.v.pl.add(m);m.position.y=.009;p.verres.push({ty,x:CASES[i][0],y:CASES[i][1],vx:0,vy:0,m,liq:m.getObjectByName('liq'),ne:now()})})},get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get jeu(){return jeu},get mi(){return mi},chutes,flaques,avance(s){t0-=s;if(departA)departA-=s}};
}
