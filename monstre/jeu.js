/* Le monstre qui dort : déroulement, missions, réveil, berceuse, cri final, textes, réglages.
   Étapes : histoire → oreille (le micro apprend la pièce) → [lecture → action → sauvee, ou rugit → berceuse] × missions → annonceCri → cri → fuite → fin.
   Sans micro (refusé, absent, coupé), le monstre ouvre l'œil tout seul de temps en temps et le jeu se déroule quand même. */
'use strict';
const CFG={missions:6,oreille:'normale',duree:26,lect:1,deux:1,bruit:1,mic:''};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('monstre_reg')||'{}'))}catch(e){}
const REGL=[
  ['missions','Missions avant le cri',[[4,'4'],[6,'6'],[8,'8']]],
  ['oreille','Oreille du monstre',[['dure','Dure d’oreille'],['normale','Normale'],['fine','Très fine']]],
  ['duree','Temps pour traverser',[[18,'18 s'],[26,'26 s'],[36,'36 s']]],
  ['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],
  ['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]],
  ['bruit','Bruits du monstre',[[1,'Oui'],[0,'Non']]]];
/* décibels au-dessus du calme de la pièce à partir desquels le monstre entend */
const SEUIL={dure:20,normale:13,fine:8};

/* ---------- missions : f = empreintes (voir PIED), pas = espacement, dir = sens ---------- */
const MISSIONS=[
  {p:'🤫',n:0,b:'Sur la pointe des pieds',t:'Traversez le monstre à la file, sans un bruit.',f:'pointe'},
  {p:'🐢',n:0,b:'Au ralenti',t:'Traversez comme des astronautes sur la Lune.',f:'pied',pas:.95},
  {p:'🐛',n:0,b:'En chenille',t:'Tous à la queue leu leu, les mains sur les épaules de devant.',f:'pied'},
  {p:'🐾',n:0,b:'À pas de loup',t:'À quatre pattes, sans que les genoux tapent par terre.',f:'coussinet',pas:.6},
  {p:'⏪',n:1,b:'À reculons',t:'Traversez en marche arrière, sans vous cogner.',f:'pied',rec:1},
  {p:'🦩',n:1,b:'À cloche-pied',t:'Un seul pied par terre, et on atterrit comme une plume.',f:'pied',seul:1,pas:.95},
  {p:'🦀',n:1,b:'En crabe',t:'Traversez de côté, les pinces en l’air.',f:'pied',cote:1,pas:.6},
  {p:'🙈',n:1,b:'Le guide et l’aveugle',t:'Par deux : l’un ferme les yeux, l’autre le guide par la main, sans parler.',f:'pied'},
  {p:'👯',n:1,b:'Dos à dos',t:'Par deux, les dos collés. Le premier qui rit réveille tout le monde.',f:'pied',cote:1,pas:.6},
  {p:'💃',n:2,b:'Défilé de mode',t:'Traversez en stars, avec une pose silencieuse sur son ventre.',f:'pointe',pas:.9},
  {p:'🐈',n:2,b:'Des sauts de chat',t:'Traversez en sautant, et retombez sans aucun bruit.',f:'coussinet',pas:1.05},
  {p:'🔄',n:2,b:'Changez de côté',t:'La moitié en face, puis tout le monde traverse en même temps. Personne ne se touche !',f:'pied',double:1},
  {p:'🦆',n:2,b:'En canard',t:'Accroupis, les mains sur les hanches. Interdit de faire coin-coin.',f:'pied',pas:.55},
  {p:'🤪',n:2,b:'Grimaces sur le ventre',t:'Par deux, on s’arrête au milieu et on se fait la pire grimace. Sans rire !',f:'pointe'},
  {p:'🤝',n:2,b:'La grande chaîne',t:'Tous main dans la main. Si la chaîne casse, on repart du bord.',f:'pied',cote:1,pas:.6},
  {p:'🕺',n:2,b:'La danse muette',t:'Traversez en dansant comme des fous, sans musique et sans bruit.',f:'pied',pas:.7}];
const REVES=['« Miam… des orteils… »','« Encore une crêpe, maman… »','« Non, pas le bain… »','« Hi hi… arrête, ça chatouille… »','« Qui a mangé mon camembert ? »','« Doudou… reviens… »','« Je ronfle pas… je réfléchis… »','« Trois petits humains, un peu de sel… »'];
const BERCEUSE=[['Au clair de la lune,',[0,0,0,2,4,,2,,0,4,2,2,0,,,,]],['mon ami Pierrot,',[0,0,0,2,4,,2,,0,4,2,2,0,,,,]],['prête-moi ta plume',[2,2,2,2,-3,,-3,,2,0,-1,-3,-5,,,,]],['pour écrire un mot.',[0,0,0,2,4,,2,,0,4,2,2,0,,,,]]];

/* ---------- voix du monstre ---------- */
const BR=()=>sonOn()&&CFG.bruit;
/* grain de gorge : un souffle haché par une petite vibration */
function gorge(q,d,v,f0,f1,hz,Q=2.2){if(!BR())return;const a=ac.currentTime+q,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),m=ac.createGain(),o=ac.createOscillator(),p=ac.createGain();s.buffer=souffle;s.loop=true;b.type='bandpass';b.Q.value=Q;b.frequency.setValueAtTime(f0,a);b.frequency.linearRampToValueAtTime(f1,a+d);
  o.type='sawtooth';o.frequency.setValueAtTime(hz,a);o.frequency.linearRampToValueAtTime(hz*1.25,a+d);p.gain.value=.5;m.gain.value=.5;o.connect(p).connect(m.gain);g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+d*.45);g.gain.linearRampToValueAtTime(0,a+d);s.connect(b).connect(m).connect(g).connect(sortie);s.start(a);o.start(a);s.stop(a+d+.05);o.stop(a+d+.05)}
const VOIX={
  inspire(v=1){gorge(0,1.55,1.5*v,190,330,27);gorge(.1,1.3,.5*v,620,900,27,3)},
  expire(v=1){if(!BR())return;souf(sortie,ac.currentTime,1.5,.13*v,520,1.6,'bandpass',300,.5);osc(sortie,ac.currentTime+.25,520,.9,.018*v,'sine',390,1)},
  grogne(){gorge(0,.9,2.2,240,170,38,1.6);if(BR())osc(sortie,ac.currentTime,92,.8,.16,'sawtooth',70)},
  parle(n=6){if(!BR())return;for(let i=0;i<n;i++){const a=ac.currentTime+i*.21+rnd(.05),f=rnd(150,105),o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f,a);o.frequency.linearRampToValueAtTime(f*rnd(1.25,.8),a+.18);b.type='bandpass';b.Q.value=4;b.frequency.setValueAtTime(rnd(800,350),a);b.frequency.linearRampToValueAtTime(rnd(1000,400),a+.17);g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.42,a+.05);g.gain.linearRampToValueAtTime(0,a+.19);o.connect(b).connect(g);g.connect(sortie);g.connect(echo);o.start(a);o.stop(a+.22)}},
  prout(){if(!BR())return;const a=ac.currentTime,d=1.15,o=ac.createOscillator(),b=ac.createBiquadFilter(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(98,a);o.frequency.linearRampToValueAtTime(132,a+.3);o.frequency.linearRampToValueAtTime(66,a+d);l.type='square';l.frequency.setValueAtTime(34,a);l.frequency.linearRampToValueAtTime(17,a+d);lg.gain.value=26;l.connect(lg).connect(o.frequency);b.type='lowpass';b.frequency.setValueAtTime(900,a);b.frequency.linearRampToValueAtTime(420,a+d);b.Q.value=3;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.5,a+.03);g.gain.setValueAtTime(.45,a+d*.75);g.gain.linearRampToValueAtTime(0,a+d);o.connect(b).connect(g);g.connect(sortie);g.connect(echo);o.start(a);l.start(a);o.stop(a+d+.05);l.stop(a+d+.05)},
  gratte(){for(let i=0;i<7;i++)vent(.16,.16,1500,i*.33,1.1,'bandpass',i%2?800:2300)},
  hoquet(){son(240,.13,.3,'triangle',0,620);son(180,.1,.2,'sine',.12,90)},
  rugit(){if(!BR())return;const a=ac.currentTime;for(const k of[1,1.012,.5,1.5]){const o=ac.createOscillator(),g=ac.createGain(),b=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(95*k,a);o.frequency.linearRampToValueAtTime(165*k,a+.35);o.frequency.exponentialRampToValueAtTime(58*k,a+2.1);b.type='lowpass';b.frequency.setValueAtTime(400,a);b.frequency.linearRampToValueAtTime(1700,a+.35);b.frequency.linearRampToValueAtTime(300,a+2.1);g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.22,a+.12);g.gain.setValueAtTime(.2,a+1.2);g.gain.linearRampToValueAtTime(0,a+2.1);o.connect(b).connect(g);g.connect(sortie);g.connect(echo);o.start(a);o.stop(a+2.15)}gorge(0,2.1,2.6,420,240,31,1);SON.boum(.7)},
  couine(){if(!BR())return;for(let i=0;i<4;i++)osc(sortie,ac.currentTime+i*.17,rnd(900,650),.15,.2,'triangle',rnd(1500,1100),1)},
  court(){for(let i=0;i<16;i++)son(95,.09,.4*(1-i/18),'sine',i*.105,45)}};
const xylo=(n,q=0,v=.16)=>{if(sonOn()){osc(sortie,ac.currentTime+q,HZ(n),.9,v,'sine',null,1);osc(sortie,ac.currentTime+q,HZ(n)*3,.25,v*.25,'sine')}};

/* ---------- la partie ---------- */
const P={on:false,ph:'demo',t:0,dur:0,plan:[],i:-1,A:0,force:0,gagne:0,txt:null,etat:'',sens:1,ev:[],oeil:0,resp:0};
const va=(ph,dur)=>{P.ph=ph;P.t=0;P.dur=dur};
const micro=()=>!!MIC.faux||MIC.ok;
const cible=o=>Object.assign(MON.cible,o);
const DORT={ouvG:0,ouvD:0,bou:0,sou:1,pup:.3,rx:0,rz:0,col:0,peur:0,grat:0};
function dort(){cible(DORT);MON.onde=MON.heris=0}
function programme(){const n=CFG.missions,R=[0,1,2].map(k=>melange(MISSIONS.filter(m=>m.n===k))),q={4:[1,1,2],6:[2,2,2],8:[2,3,3]}[n],L=[];q.forEach((c,k)=>{for(let i=0;i<c;i++)L.push(R[k][i])});L[0]=MISSIONS[0];if(L.indexOf(L[0],1)>0)L[L.indexOf(L[0],1)]=R[0].find(m=>!L.includes(m));return L}
const COTES={'-1':'champignons bleus','1':'lanterne'};

function lancePartie(){videChau();CHAU.tas.visible=false;Object.assign(P,{plan:programme(),i:clamp(GEOGAME.dep.n,1,CFG.missions+1)-2,A:0,force:0,gagne:0,sens:1,ev:[],oeil:0,etat:'',rangs:{'-1':0,1:0}});P.reves=melange(REVES);P.motifs=melange([...Array(8).keys()]);MON.fuit=0;MON.etat.ech=MON.cible.ech=1;MON.g.visible=true;MASQUE.pas=[];MASQUE.sale=1;MON.g.position.set(0,0,0);dort();P.coup=0;
  const t='Il a volé toutes vos chaussettes et il ronfle dessus. Il faut les reprendre sans le réveiller.';dit({long:1,p:'🧦',c:'#ffb15c',s:'Le monstre qui dort',b:'Rendez-nous nos chaussettes !',t,bas:'Chut… il dort'});va('histoire',bref(t)*.75)}
function oreille(){if(micro()){dit({long:1,p:'👂',c:'#7fd4ff',s:'Il écoute la pièce',b:'Plus personne ne parle…',t:'Le monstre s’habitue au calme. Silence complet pendant quelques secondes.',bas:'Silence…'});MIC.niv=[];MIC.hist=[];P.appris=0;MIC.K=0;va('oreille',11)}
  else{dit({long:1,p:'👁️',c:'#7fd4ff',s:'Partie sans micro',b:'Méfiez-vous de son œil',t:'S’il ouvre un œil, plus personne ne bouge et plus personne ne parle.',bas:'Attention à son œil'});va('oreille',bref('S’il ouvre un œil, plus personne ne bouge et plus personne ne parle.'))}}
/* → : l'étape en cours se termine tout de suite (sauf l'écoute de la pièce, qui règle le micro) ; une mission passée ne compte pas comme réussie */
function saute(){if(!P.on||P.ph==='oreille'&&micro()&&!MIC.faux)return;if(P.ph==='action')P.gagne--;P.t=P.dur}
function mission(){P.i++;if(P.i>=P.plan.length){annonceCri();return}const m=P.M=P.plan[P.i];P.A=0;P.oeil=0;dort();P.mo=P.motifs[P.i];P.s=poseChau(P.mo);SON.gong();
  P.cote=-P.sens;etat();dit({long:1,p:m.p,c:'#ffcf50',s:'Mission '+(P.i+1)+' sur '+P.plan.length+' · la chaussette '+MOTIFS[P.mo][0],b:m.b,t:m.t+' Départ : le bord '+(P.cote<0?'des champignons bleus.':'de la lanterne.'),bas:m.b});P.voy=0;va('lecture',bref(m.b+' '+m.t)+3)}
function action(){const m=P.M;dit({p:m.p,c:'#ffcf50',s:'',b:m.b,t:micro()?'Chut ! Il vous entend':'Chut ! Il dort',bas:m.b,k:1,mes:micro()});va('action',CFG.duree);P.calme=0;
  /* une ou deux bêtises du monstre pendant la traversée */
  const L=melange(P.i<1?['reve','hoquet']:P.i<3?['prout','reve','gratte']:['prout','gratte','reve','hoquet','renifle']),n=CFG.duree>20&&P.i>0?2:1;P.ev=[];for(let k=0;k<n;k++)P.ev.push({q:L[k],t:4.5+(CFG.duree-10)*(k+.35+rnd(.3))/n});if(P.i===1)P.ev[0].q='prout';
  P.guets=micro()?[]:[rnd(8,5),rnd(CFG.duree-6,CFG.duree*.6)]}
function betise(q){P.enCours={q,t:0};const T=(t,s=5)=>{P.txt.t=fine(t);P.neuf=1;P.retT=s};
  if(q==='prout'){VOIX.prout();MIC.sourd=1.6;MON.onde=1;setT(1.2,()=>{MON.onde=0});G.choc=.5;gerbe({geo:G_NUAGE(),mat:M_NUAGE(),n:34,x:0,z:0,y:.5,d:-4.1,ray:.6,v:[2.4,.4],vy:[2.6,.6],t:[.75,.3],g:-.2,frein:1.4,vie:3.4,fond:2.2,angle:[.2,Math.PI-.2],ombre:false});T('Interdit de rire !')}
  if(q==='reve'){VOIX.parle(7);MIC.sourd=1.4;T('Il rêve : '+P.reves.pop());MON.cause=1.5}
  if(q==='hoquet'){let k=0;const h=()=>{VOIX.hoquet();MIC.sourd=.5;G.choc=.35;MON.saute=1;if(++k<4)setT(1.1,h)};h();T('Il a le hoquet, tenez-vous bien !')}
  if(q==='gratte'){T('Il va se gratter : gare à sa grosse patte !');setT(1.8,()=>{cible({grat:1});VOIX.gratte();MIC.sourd=2.8});setT(4.6,()=>{if(P.ph==='action'||P.ph==='sauvee')cible({grat:0})})}
  if(q==='renifle'){T('Il renifle… ça sent les pieds !');for(let k=0;k<5;k++)setT(k*.45,()=>{vent(.2,.2,1300,0,1.4,'bandpass',2100,.05);MIC.sourd=.5;MON.nif=1})}}
/* petites actions différées, à l'heure du jeu */
let FILE=[];const setT=(d,f)=>FILE.push([P.T+d,f]);
function bilan(){P.ev=[];P.gagne++;const s=P.s;P.s=null;range(s,P.sens,P.rangs[P.sens]++);cible({grat:0,ouvG:0,ouvD:0,col:0});P.oeil=0;SON.bravo();MASQUE.pas=[];MASQUE.sale=1;
  dit({p:'🧦',c:'#66e28c',s:'Mission réussie',b:un(['Chaussette sauvée !','Des vrais ninjas !','Il n’a rien entendu !','Du grand art !']),t:'Il ronfle toujours.',bas:'Bravo !'});etat();P.sens*=-1;va('sauvee',4)}
function reveil(){window.LUM&&LUM.signe('alerte');FILE=[];P.ev=[];const s=P.s;P.s=null;if(s){s.ph='rend';s.t=0}MASQUE.pas=[];MASQUE.sale=1;VOIX.rugit();eclateBulle();G.choc=1.6;MIC.sourd=9;P.rouge=1;MON.vit={ouvG:22,ouvD:22,bou:14,col:12,pup:12};cible({ouvG:1.08,ouvD:1.08,bou:1,sou:.1,pup:.14,col:1,grat:0,rx:0,rz:0,peur:0});MON.heris=1;MON.onde=.8;
  dit({p:'😱',c:'#ff5340',s:'Trop de bruit',b:'Il est réveillé !',t:'Statue ! Plus un geste, il vous cherche.',bas:'Réveillé !'});va('rugit',7)}
function berceuse(){P.dodo=0;P.k=-1;P.sens=P.sens;MIC.sourd=0;MON.heris=0;MON.onde=0;MON.vit={ouvG:3,ouvD:3};cible({ouvG:.62,ouvD:.62,bou:.05,sou:.3,pup:.42,col:0});dit({long:1,p:'🌙',c:'#b9a4ff',s:'Il faut le rendormir',b:'Chantez-lui une berceuse',t:'Tout doucement, tous ensemble…',bas:'Chantez doucement'});va('berceuse',30);P.debChant=lecture('Chantez-lui une berceuse, tout doucement')-2.5}
function annonceCri(){dort();P.A=0;SON.gong();const t='Il a mangé des chaussettes toute la nuit. Au signal, hurlez tous ensemble jusqu’à ce qu’il s’enfuie !';dit({long:1,p:'📣',c:'#ff8a3a',s:'La grande finale',b:'Prenez votre souffle…',t,bas:'Prêts à hurler ?'});va('annonceCri',bref(t)+3)}
function cri(){P.force=0;P.max=0;MIC.sourd=.9;for(let i=0;i<2;i++)son(660*(i+1),.5,.25,'triangle',i*.12);dit({p:'📣',c:'#ff8a3a',s:'',b:'HURLEZ !',t:micro()?'Plus c’est fort, plus il rapetisse':'Encore ! Plus fort !',bas:'HURLEZ !',mes:1,cri:1});va('cri',40);MON.vit={ouvG:20,ouvD:20,peur:5,ech:3,pup:12};cible({ouvG:1.1,ouvD:1.1,bou:.3,sou:-1,pup:.12,peur:.5})}
function fuite(){const s=Math.round(P.gagne);MON.fuit=1;MON.fz=MON.g.position.z;VOIX.couine();VOIX.court();eclateBulle();CHAU.tas.visible=true;for(const c of CHAU.L)if(c.ph!=='vole'){c.ph='rend';c.t=0}cible({peur:1,bou:.55});MIC.sourd=99;
  dit({long:1,p:'🏃',c:'#66e28c',s:'Victoire !',b:'Il s’enfuit !',t:'Son trésor est à vous : toutes les chaussettes perdues du monde.',bas:'Il s’enfuit !'});va('fuite',8)}
const RANGS=[[1,'Ninjas des chaussettes','Pas un bruit : même les souris prennent des notes.'],[.8,'Voleurs de velours','Il s’en est fallu d’une chaussette !'],[.5,'Apprentis fantômes','Quelques craquements, mais quel cri à la fin !'],[.01,'Éléphants en tutu','Discrets, non. Courageux, oui !'],[0,'Fanfare municipale','Il vous a entendus depuis hier. Mais quel cri !']];
function fin(){const n=P.plan.length,r=RANGS.find(r=>P.gagne/n>=r[0]);SON.bravo();window.LUM&&LUM.signe('gagne');P.fete=0;const pb=+localStorage.getItem('monstre_cri')||0,db=Math.round(P.max);let t=r[2];if(micro()&&db>5){if(db>pb&&pb)t+=' Record de cri battu !';if(db>pb)localStorage.setItem('monstre_cri',db)}
  dit({long:1,p:'🏆',c:'#ffcf50',s:P.gagne+' mission'+(P.gagne>1?'s':'')+' réussie'+(P.gagne>1?'s':'')+' sur '+n,b:r[1],t:t+' Nouvelle partie dans un instant.',bas:'Bravo !'});va('fin',12)}
const etat=()=>{P.etat=P.gagne+' / '+P.plan.length};

/* ---------- particules ---------- */
let _gn,_mn,_gc,_mc;const G_NUAGE=()=>_gn||(_gn=new T.SphereGeometry(1,14,10)),M_NUAGE=()=>_mn||(_mn=new T.MeshLambertMaterial({color:'#b6d94c',transparent:true,opacity:.42,depthWrite:false}));
const G_PAP=()=>_gc||(_gc=new T.PlaneGeometry(1,.6)),M_PAP=()=>_mc||(_mc=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.6}));
function eclateBulle(){if((MON.bul||0)>.15){SON.pop(.5);const b=MON.bulle.position;gerbe({geo:G_NUAGE(),mat:new T.MeshBasicMaterial({color:'#d8f3ff'}),n:16,x:b.x,z:0,y:b.y,d:-b.z,ray:.4,v:[3,1],vy:[3,1],t:[.07,.03],vie:.7,ombre:false})}MON.bul=0;MON.sansBulle=1}

/* ---------- empreintes qui montrent le chemin ---------- */
function chemin(dt){if(!['lecture','action'].includes(P.ph)||!P.M){return}const m=P.M,w=V.W/2+.6,ec=(m.pas||.78)*1.2;P.voy=(P.voy||0)+dt*2.3;const N=Math.ceil(2*w/ec),tete=(P.voy/ec)%(N*1.6+3),L=[];const vis=P.ph==='lecture'?1:.62;
  const ligne=(sens,z0,dz)=>{for(let i=0;i<N;i++){const age=tete-i;const av=N*1.6+3-tete;if(age<0)continue;const a=vis*Math.min(1,age*2.5)*clamp(av/2.5),g=i%2,x=sens*(-w+i*ec),r=(sens>0?0:Math.PI)+(m.rec?Math.PI:0)+(m.cote?Math.PI/2:0);const z=z0+(m.seul||m.cote?0:(g?dz:-dz)*sens);L.push({x:x/MON.taille,z,r,g:m.seul?0:g,f:m.f,a})}};
  ligne(P.sens,2.85,.34);if(m.double)ligne(-P.sens,1.35,.34);MASQUE.pas=L;MASQUE.sale=1}

/* ---------- respiration et ronflement ---------- */
function respire(dt){const eveil=Math.max(MON.etat.ouvG,MON.etat.ouvD),per=P.ph==='cri'||eveil>.8?1.5:4.4,av=P.resp;P.resp=(P.resp+dt/per)%1;const p=P.resp;
  MON.souffle=p<.42?lisse(p/.42):1-lisse((p-.42)/.5);MON.saute=(MON.saute||0)*Math.exp(-dt*9);MON.nif=(MON.nif||0)*Math.exp(-dt*8);MON.souffle+=.9*MON.saute;MON.nez.scale.x=1+.15*MON.nif;
  const ronfle=eveil<.15&&!['rugit','berceuse','cri','fuite','fin','histoire0'].includes(P.ph)&&!(P.ph==='oreille'&&P.t<4&&P.on)&&!MON.fuit;
  if(ronfle){if(p<av){if(P.on)VOIX.inspire(P.ph==='action'?.55:.8);MON.sansBulle=0}if(av<.45&&p>=.45){if(P.on)VOIX.expire();lanceZ()}}
  const cb=ronfle&&!MON.sansBulle?(p<.42?.18:.18+.82*Math.sin(Math.min(1,(p-.42)/.5)*Math.PI)):0;MON.bul=(MON.bul||0)+(cb-(MON.bul||0))*Math.min(1,dt*7);
  MON.cause=Math.max(0,(MON.cause||0)-dt);MON.parle=MON.cause>0?.16+.13*Math.sin(G.clock*19):ronfle&&p<.42?.1*Math.sin(p/.42*Math.PI):0}

/* ---------- l'écoute pendant une mission ---------- */
function ecoute(dt){MIC.sourd=Math.max(0,(MIC.sourd||0)-dt);
  if(!micro()){const g=P.guets.find(g=>g>0&&P.t>=g);if(g){P.guets[P.guets.indexOf(g)]=0;P.A=.8;oeil(1)}if(P.oeil&&(P.A-=dt*.13)<.28)oeil(0);return}
  const S=SEUIL[CFG.oreille],e=MIC.sourd>0||P.t<1.2?-9:MIC.exces-S;
  if(e>0){P.calme=0;P.A+=dt*Math.min(1.25,.22+e/14);if(!P.frisson||G.clock-P.frisson>.5){P.frisson=G.clock;MON.oreilles[ent(2)].v=1}}else{P.calme+=dt;P.A=Math.max(0,P.A-dt*(P.calme>.8?.13:.03))}
  MON.onde=e>0?clamp(.25+e/16):0;MON.heris=clamp((P.A-.45)*1.1);
  if(!P.oeil&&P.A>.5)oeil(1);else if(P.oeil&&P.A<.24)oeil(0);if(P.A>=1)reveil()}
function oeil(on){P.oeil=on;if(on){VOIX.grogne();MIC.sourd=1.1;eclateBulle();P.g=ent(2);MON.vit={ouvG:9,ouvD:9};cible({[P.g?'ouvG':'ouvD']:.85,pup:.2,sou:.35,col:.5});P.avant=P.txt;dit({p:'👁️',c:'#ff5340',s:'',b:'Il ouvre un œil !',t:'Plus un bruit, plus un geste',bas:'Plus un bruit !',k:1,mes:micro()})}
  else{MON.vit=null;cible({ouvG:0,ouvD:0,sou:1,col:0,rx:0,rz:0});P.txt=P.avant;P.neuf=1;P.txt.t=fine(un(['Ouf, il se rendort','C’était moins une !','Il a cru rêver']))}}

function deroule(dt){P.t+=dt;P.T=(P.T||0)+dt;const fini=P.t>=P.dur;for(const f of FILE)if(f[0]<=P.T){f[2]=1;f[1]()}FILE=FILE.filter(f=>!f[2]);
  switch(P.ph){
    case'histoire':if(fini)oreille();break;
    case'oreille':if(micro()&&!MIC.faux){if(P.t>3.9&&!P.appris){P.appris=1;MIC.cale();MIC.debut()}if(fini)MIC.fin()}if(fini)mission();break;
    case'lecture':chemin(dt);MIC.sourd=0;{const n=Math.ceil(P.dur-P.t);if(n<=3&&n>0&&n!==P.cpt){P.cpt=n;if(n===3){dit({p:'🤫',c:'#ffcf50',s:P.M.b,b:'Chuuut…',t:'Tout le monde sur le bord, on ne parle plus',bas:'Chuuut…'})}}}if(fini){P.cpt=0;action()}break;
    case'action':chemin(dt);for(const e of P.ev)if(!e.f&&P.t>=e.t&&!P.oeil){e.f=1;betise(e.q)}if(P.oeil){cible({rx:.42*Math.sin(P.t*1.7),rz:.2*Math.sin(P.t*2.3+1)})}ecoute(dt);if(P.ph==='action'&&fini){if(P.oeil)oeil(0);bilan()}break;
    case'sauvee':if(fini)mission();break;
    case'rugit':P.rouge=Math.max(0,P.rouge-dt*.25);if(P.t>2)cible({bou:.25,rx:.45*Math.sin(P.t*2.1),rz:.15*Math.sin(P.t*1.3)});if(P.t>2)MON.heris=.4;if(fini)berceuse();break;
    case'berceuse':chante(dt);break;
    case'annonceCri':{const r=P.dur-P.t,n=Math.ceil(r);if(n<=3&&n>0&&n!==P.cpt){P.cpt=n;son(520,.14,.22,'triangle');dit({p:'📣',c:'#ff8a3a',s:'On inspire…',b:n+'…',t:'',bas:n+'…'})}if(fini){P.cpt=0;cri()}break}
    case'cri':{MIC.sourd=Math.max(0,MIC.sourd-dt);let f=0;if(micro()){if(!MIC.sourd){f=clamp((MIC.exces-10)/(MIC.plage-12));P.max=Math.max(P.max,MIC.exces)}
        /* même un petit groupe y arrive : la jauge se remplit de plus en plus facilement */
        P.force+=dt*(f>0?(.05+.2*f)*(1+P.t/14):-.02)}else P.force+=dt/11,f=.7;P.force=clamp(P.force);P.fort=(P.fort||0)+(f-(P.fort||0))*Math.min(1,dt*8);
      const k=P.force;cible({peur:.35+.65*Math.max(k,P.fort),ech:1-.42*k,bou:.2+.25*P.fort});MON.heris=.3+.7*P.fort;MON.onde=P.fort;G.choc=Math.max(G.choc,.5*P.fort);if(P.t>25)P.force+=dt*.12;if(k>=1||fini)fuite();break}
    case'fuite':{const k=P.t,g=MON.g,s=MON.etat.ech;if(k<.7)g.position.y=.6*Math.sin(k/.7*Math.PI);else{const v=k-.7;g.position.set((V.W/2+4.5)*Math.pow(clamp(v/1.9),1.6),.3*Math.abs(Math.sin(v*15)),MON.fz+.4+.18*Math.sin(v*15));g.rotation.y=.12*Math.sin(v*15);if(v>2)g.visible=false}g.scale.setScalar(s*MON.taille);if(k>1&&!P.conf){P.conf=1;fete(120)}if(fini){P.conf=0;fin()}break}
    case'fin':if((P.fete-=dt)<=0&&P.t<9){P.fete=1.1;fete(46);SON.pop(.4)}if(fini){MON.g.rotation.y=0;lancePartie()}break}
  if(P.retT>0&&(P.retT-=dt)<=0&&P.ph==='action'&&!P.oeil){P.txt.t=fine(micro()?'Chut ! Il vous entend':'Chut ! Il dort');P.neuf=1}}
function fete(n){gerbe({geo:G_PAP(),mat:M_PAP(),cols:['#ff5c9a','#1f7ae0','#ffc21f','#19a05a','#e0332c','#ffffff','#7a3fd0'],n,x:rnd(V.W*.35,-V.W*.35),z:0,d:-rnd(3,-1.5),y:.5,ray:.4,v:[4.5,.6],vy:[11,6],t:[.17,.09],g:6,frein:.9,plane:1,vie:5,plat:1})}
/* berceuse : la mélodie tourne, les paroles s'affichent, et le chant des joueurs le rendort plus vite */
function chante(dt){const u=P.t-P.debChant;let ch=.35;if(u<0)return;const d=.42,k=Math.floor(u/d);
  if(k!==P.k){P.k=k;const l=BERCEUSE[Math.floor(k/16)%4],n=l[1][k%16];if(k%16===0){P.lig=(P.lig||0)+1;dit({long:1,p:'🌙',c:'#b9a4ff',s:'Tous ensemble, tout doucement',b:'♪ '+l[0],t:P.trop?'Plus doucement, il sursaute !':'',bas:'♪ '+l[0]})}if(n!=null){xylo(72+n,0,.1);if(k%4===0)xylo(60+(Math.floor(k/16)%4===2?-5:0),0,.05)}}
  if(micro()){const e=MIC.exces;if(e>4&&e<MIC.plage*.8)ch=1;P.trop=e>=MIC.plage*.8}else ch=.8;
  P.dodo+=dt*ch/11;const o=.62*(1-lisse(P.dodo*1.15));cible({ouvG:o,ouvD:o*.9,sou:.3+.7*P.dodo,rx:.15*Math.sin(u*.9)});
  if(P.dodo>=1||P.t>=P.dur){MON.vit=null;dort();SON.gong();dit({p:'😴',c:'#b9a4ff',s:'',b:'Il se rendort…',t:'On respire, et on recommence tout doucement.',bas:'Il se rendort…'});va('sauvee',4)}}

/* ---------- textes ---------- */
const fine=t=>String(t||'').replace(/ ([!?:;»…])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
function dit(o){for(const k of['b','t','s','bas'])o[k]=fine(o[k]);P.txt=o;P.neuf=1;P.retT=0}
function texte(){const h=$('haut'),b=$('bas'),c=$('chrono'),o=P.on&&P.txt;$('rouge').style.opacity=P.on?clamp((P.rouge||0)*.9):0;if(!o){h.classList.remove('vu');b.classList.remove('vu');c.classList.remove('vu');return}
  if(P.neuf){P.neuf=0;h.classList.toggle('long',!!o.long);h.classList.toggle('mesure',!!o.mes);h.classList.toggle('cri',!!o.cri);for(const e of[h,b]){e.style.setProperty('--c',o.c);e.querySelector('.picto').textContent=o.p}h.querySelector('small').textContent=o.s;h.querySelector('b').textContent=o.b;h.querySelector('span').textContent=o.t;b.querySelector('b').textContent=o.bas}
  h.classList.add('vu');b.classList.toggle('vu',!!CFG.deux);c.classList.toggle('vu',!!o.k);if(o.k){c.querySelector('.p').style.strokeDashoffset=clamp(P.t/P.dur);c.classList.toggle('alerte',!!P.oeil)}
  if(o.mes){const v=o.cri?P.force:Math.max(P.A,MON.onde*.3);h.querySelectorAll('#oreille i').forEach((e,i)=>e.classList.toggle('on',v>(i+.35)/8))}
  const t=P.i>=0&&P.etat?'🧦 '+P.etat:'';if($('etat').textContent!==t)$('etat').textContent=t}

/* ---------- boucle ---------- */
function taille(){if(!R)return;J={incl:15};cadre();V.zP=0;placeDecor()}
function pas(dt){G.clock+=dt;G.D=0;MIC.maj(dt,P.ph==='action');if(P.on)deroule(dt);respire(dt);majMonstre(dt);majClairiere(dt);for(const g of G.gerbes)majGerbe(g,dt);G.gerbes=G.gerbes.filter(g=>!g.fini);CHAU.L=CHAU.L.filter(s=>!s.fini);
  G.choc*=Math.exp(-dt*5);CAM.position.copy(V.cam);if(G.choc>.01){CAM.position.x+=Math.sin(G.clock*71)*G.choc*.13;CAM.position.z+=Math.sin(G.clock*57+1)*G.choc*.13}}
let vu0=0,l0=0,nb0=0,dens=1,pret=false;
function boucle(ms){requestAnimationFrame(boucle);const t=ms/1000,dr=clamp(t-vu0,0,.25);vu0=t;if(!pret||window.__banc)return;l0+=dr;if(++nb0>=90){/* PC lent : moins de poils d'abord, puis moins de points */
    if(l0/nb0>.024){if(dens>.55){dens-=.15;densite(dens)}else if(ppx>.55){ppx*=.85;taille()}}l0=nb0=0}
  for(let r=dr;r>0;r-=.05)pas(Math.min(.05,r));texte();vuMetre();R.render(sc,CAM)}

/* ---------- fiche, micro et réglages ---------- */
const sauve=()=>localStorage.setItem('monstre_reg',JSON.stringify(CFG));
const ETATS={non:'Le navigateur demandera une fois l’accès au micro. Réponds « Autoriser ».',attente:'Réponds « Autoriser » dans la petite fenêtre du navigateur…',ok:'Micro prêt. Parle : la barre doit dépasser le trait jaune, et rester à gauche quand tout le monde se tait.',refus:'Le micro est bloqué. Clique sur l’icône à gauche de l’adresse du site, autorise le micro, puis « Tester le micro ». Sans micro, le jeu marche quand même : le monstre ouvre l’œil au hasard.',absent:'Aucun micro trouvé sur ce PC. Le jeu marche quand même : le monstre ouvre l’œil au hasard.',perdu:'Le micro a été débranché. Le jeu le cherche…'};
async function majMicro(){$('miEtat').textContent=ETATS[MIC.etat];$('vu').hidden=MIC.etat!=='ok';$('miTest').hidden=MIC.etat==='ok'||MIC.etat==='attente';$('sans').hidden=MIC.etat==='ok';
  if(pret){const p=MIC.etat==='ok'||['refus','absent'].includes(MIC.etat)||await MIC.permis()==='granted';$('go').textContent=p?'Lancer la partie':'Autoriser le micro';$('go').dataset.pret=p?1:'';$('go').disabled=MIC.etat==='attente'}
  if(MIC.etat==='ok'){const L=await MIC.liste(),s=$('miListe');s.hidden=L.length<2;s.innerHTML='';for(const d of[{deviceId:'',label:'Micro par défaut de Windows'},...L]){const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||'Micro';s.append(o)}s.value=CFG.mic;if(s.selectedIndex<0)s.value=''}}
function vuMetre(){if(P.on||MIC.etat!=='ok')return;const i=$('vu').children[0],S=SEUIL[CFG.oreille];i.style.width=clamp(MIC.exces/45)*100+'%';i.classList.toggle('fort',MIC.exces>S);$('vu').children[1].style.left=S/45*100+'%';if(MIC.muet>3)$('miEtat').textContent='Ce micro n’envoie aucun son : il est peut-être coupé. Choisis-en un autre dans la liste ou vérifie Windows.';else if(MIC.muetAv)$('miEtat').textContent=ETATS.ok;MIC.muetAv=MIC.muet>3}
async function ouvreMicro(){const p=MIC.ouvre(CFG.mic);majMicro();await p;await majMicro();return MIC.etat==='ok'}
function majFiche(){GEOGAME.depart([...Array.from({length:CFG.missions},(_,i)=>'Mission '+(i+1)),'Le grand cri'],$('fRegl'));$('fRegl').innerHTML=REGL.map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(CFG[k]===c[0])+'">'+c[1]+'</button>').join('')+'</div></div>').join('');REG.lect=CFG.lect;REG.bruit=CFG.bruit}
function vitrine(){P.on=false;P.ph='demo';P.txt=null;P.i=-1;P.rouge=0;FILE=[];P.oeil=0;videChau();CHAU.tas.visible=false;for(const g of G.gerbes){sc.remove(g.im)}G.gerbes=[];MON.fuit=0;MON.g.visible=true;MON.g.position.set(0,0,0);MON.g.rotation.y=0;MON.vit=null;dort();MON.cible.ech=MON.etat.ech=1;MASQUE.pas=[];MASQUE.sale=1}
function joue(){audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}if(CFG.mic!==null&&MIC.etat!=='ok'&&!P.sans)ouvreMicro();G.ph='jeu';document.body.className='jeu';P.on=true;lancePartie();calme()}
/* veille du PC bloquée pendant la partie : personne ne touche la souris */
let veille=null;const reveillePC=async()=>{try{veille=await navigator.wakeLock.request('screen')}catch(e){}};
function lance(){P.sans=0;if(!$('go').dataset.pret){ouvreMicro();return}joue();reveillePC()}
function arret(){if(!P.on)return;if(veille){veille.release().catch(()=>{});veille=null}document.body.className='fiche';vitrine();texte();majMicro()}
async function demarreMonstre(){majFiche();
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k,i=b.dataset.i;CFG[k]=REGL.find(l=>l[0]===k)[2][+i][0];sauve();majFiche();$('fRegl').querySelector('[data-k='+k+'] [data-i="'+i+'"]').focus()};
  $('go').onclick=lance;$('sans').onclick=()=>{P.sans=1;MIC.ferme();joue();reveillePC()};$('reglages').onclick=arret;$('miTest').onclick=ouvreMicro;$('miListe').onchange=e=>{CFG.mic=e.target.value;sauve();ouvreMicro()};
  addEventListener('keydown',e=>{if(e.key==='Escape')arret()});GEOGAME.commandes({actif:()=>P.on,suite:saute,nom:()=>P.ph==='fin'?'Rejouer':P.ph==='action'?'Mission suivante':'Passer'});addEventListener('mousemove',calme);addEventListener('resize',taille);document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});document.addEventListener('visibilitychange',()=>{if(P.on&&!document.hidden)reveillePC()});
  try{await new Promise(r=>setTimeout(r,30));if(!rendu())throw new Error('WebGL');await document.fonts.load('20px "Lilita One"');G.gerbes=[];J={incl:15};sc=new T.Scene();J.scene=sc;MASQUE.init();monteClairiere();await new Promise(r=>setTimeout(r,20));monteMonstre();taille();MASQUE.sale=1;vitrine();CHAU.tas.visible=true;pas(.03);R.render(sc,CAM);CHAU.tas.visible=false;pret=true;$('go').disabled=false;await majMicro()}
  catch(e){console.error(e);$('panne').hidden=false;$('go').textContent='3D indisponible'}
  requestAnimationFrame(boucle)}
demarreMonstre();
