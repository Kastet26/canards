/* Les chaises musicales : déroulement, surprises, textes, musique, réglages.
   Le jeu ne voit pas les joueurs. Il compte : après chaque tour, il reste autant de joueurs que de places libres.
   Étapes d'un tour : annonce (musique, on lit) → danse (musique, faux stops) → stop (chrono) → verdict → retrait. */
'use strict';
/* ---------- réglages ---------- */
const CFG={n:8,mode:'elim',diff:'normal',decor:'voyage',faux:1,gages:'famille',lect:1,deux:1,son:'jeu',bruit:1};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('chaises_reg')||'{}'))}catch(e){}
const REGL=[
  ['n','Joueurs',[3,4,5,6,7,8,9,10,11,12].map(k=>[k,String(k)])],
  ['mode','Formule',[['elim','Élimination'],['serres','Tous serrés'],['gages','Gages']]],
  ['diff','Difficulté',[['doux','Tranquille'],['normal','Normale'],['infernal','Infernale']]],
  ['decor','Décor',[['voyage','Tour des mondes'],['bal','Bal'],['piscine','Piscine'],['gouter','Goûter'],['lune','Lune']]],
  ['faux','Faux stops',[[1,'Oui'],[0,'Non']]],
  ['gages','Liste des gages',[['famille','Pour tous'],['adultes','Avec des gages pour adultes']]],
  ['son','Musique',[['jeu','Celle du jeu'],['spotify','Ma playlist Spotify'],['silence','Je m’en occupe (sifflet)']]],
  ['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],
  ['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]],
  ['bruit','Bruitages',[[1,'Oui'],[0,'Non']]]];
const FORMULES={elim:'Celui qui reste debout sort. Un tour de repêchage fait revenir tout le monde, et les deux derniers se disputent le trône.',
  serres:'Personne n’est éliminé : à plusieurs sur la même place, on se tient ! Il y a de moins en moins de places, jusqu’à la dernière.',
  gages:'Personne ne sort : celui qui reste debout fait un gage. Huit tours, de plus en plus difficiles.'};
const DIFF={doux:{t:9,min:9,max:18,r:1.12,des:3},normal:{t:7,min:7,max:19,r:1,des:2},infernal:{t:5,min:5,max:20,r:.9,des:1}};

/* ---------- ce qu'on demande aux joueurs ---------- */
const DANSES=[['🤖','Dansez comme des robots'],['🐧','Dansez comme des pingouins'],['🐢','Dansez au ralenti'],['🕺','Dansez le disco'],['💃','Dansez le flamenco'],['🧟','Dansez comme des zombies'],['👑','Dansez comme à la cour du roi'],['🎸','Jouez de la guitare imaginaire'],['🦖','Dansez avec des petits bras'],['🏄','Surfez sur une vague'],['🤠','Dansez comme au saloon'],['🐔','Faites la danse des canards'],['🩰','Dansez comme au ballet'],['🕵️','Avancez comme des ninjas'],['👨‍🚀','Marchez comme sur la Lune'],['🥁','Tapez dans vos mains en marchant'],['🦀','Avancez en crabe'],['🎤','Chantez dans un micro invisible'],['🐘','Faites la trompe avec le bras'],['🪂','Volez les bras écartés'],['🤹','Jonglez avec des balles invisibles'],['🧊','Dansez sur une patinoire'],['🔁','Changez de sens à chaque refrain'],['😎','Dansez comme des stars']];
/* façon de rejoindre sa place, à partir des tours corsés */
const ALLURES=[['🦩','À cloche-pied !'],['🔙','À reculons !'],['🙆','Mains sur la tête !'],['🐧','En pingouin !'],['🤐','Sans un bruit !'],['😉','Un œil fermé !'],['🐇','En sautant !'],['👃','En se tenant le nez !']];
const APRES_FAUX=['Tu t’es fait avoir ? Un tour sur toi-même !','Trop pressé ? Trois sauts sur place !','Qui a bougé ? Salue tout le monde !','Raté ! On recule de deux pas !'];
const SORTIE=['Tu deviens arbitre : ouvre l’œil !','Choisis la danse du prochain tour !','Fais une sortie de star !','Mets l’ambiance pour les autres !'];

/* surprises : p = places minimum, niv = difficulté du tour (0 à 1) à partir de laquelle elles sortent */
const SURPRISES={
  simple:{e:'🪑',t:'Tour d’échauffement',x:()=>'Dansez autour. Au stop, '+(CFG.mode==='serres'?'tout le monde':'une seule personne par place')+' !',stop:''},
  manege:{e:'🎠',niv:0,p:2,t:'Le manège',x:()=>'Les places tournent avec la musique : suivez-les !',stop:''},
  surgit:{e:'✨',niv:0,p:2,t:'Places invisibles',x:()=>'Elles ont disparu ! Elles surgiront n’importe où au stop.',stop:'Les voilà ! Vite !'},
  couleur:{e:'🎨',niv:.15,p:2,t:'Couleur interdite',x:()=>'Au stop, une couleur sera interdite. Lis bien avant de sauter !',stop:''},
  duo:{e:'👯',niv:.15,p:3,modes:['elim','gages'],t:'Deux par place !',x:()=>'Les grandes places se partagent à deux. Tenez-vous bien !',stop:'Deux par grande place !'},
  nuit:{e:'🔦',niv:.3,p:2,t:'Panne de lumière',x:()=>'Retiens où sont les places : au stop, tout s’éteint !',stop:'Dans le noir ! Une place !'},
  piege:{e:'💥',niv:.3,p:2,t:'Places piégées',x:n=>n>1?'Deux places vont céder après le stop. Si la tienne tremble, change !':'Une place va céder après le stop. Si la tienne tremble, change !',stop:'Attention aux pièges !'},
  mini:{e:'🤏',niv:.4,p:2,t:'Ça rétrécit !',x:()=>'Après le stop, les places rapetissent. Ne perds pas l’équilibre !',stop:'Vite, ça rétrécit !'},
  fuite:{e:'🏃',niv:.5,p:2,t:'Elles s’enfuient !',x:()=>'Au stop, les places filent dans tous les sens. Attrapez-en une !',stop:'Attrapez-les !'},
  repechage:{e:'🙌',t:'Repêchage !',x:()=>'Tous les éliminés reviennent jouer ce tour. Tout le monde a sa chance !',stop:'Tout le monde joue !'},
  trone:{e:'👑',t:'La finale : le trône',x:()=>'Deux joueurs, un seul trône… et il ne tient pas en place !',stop:'Au trône !'},
  derniere:{e:'🤗',t:'La dernière place',x:()=>'Tout le groupe doit tenir dessus. Serrez-vous !',stop:'Tous dessus !'}};

/* ---------- musique : une par monde, plus vive à chaque tour ---------- */
const deg=(L,p)=>L[p%L.length];
const AIRS={
  /* swing de salle de bal */
  bal:{bpm:122,f(p,m,a,d){const A=deg([[50,53,57,60],[43,53,59,62],[48,52,55,59],[45,49,55,58]],m),s=p%2?a+d*.35:a;if(p%4===0)INS.pied(a,.75);if(p%8===4)INS.caisse(a,.34);if(p%4===0||p%4===3)INS.char(s,.12,p%4===0?.03:.06);
      if(p%4===0)INS.basse(a,A[0]-12+[0,7,9,7][p>>2],d*3.4,.42);if([2,6,11,14].includes(p))for(const n of A)INS.corde(s,n+12,.055,.14);const r=[[74,,,77,,,81,,80,,81,,,,,],[,,79,,,77,,74,,,71,,74,,,],[76,,,79,,,83,,84,,83,,79,,,],[,,82,,81,,79,,76,,73,,69,,,]][m%4][p];if(r&&(m>>2)%2)INS.cuivre(s,r,d*1.7,.05);else if(r&&m%8>1)INS.bois(s,r,.1)}},
  /* calypso */
  piscine:{bpm:112,f(p,m,a,d){const A=deg([[48,64,67,72],[53,65,69,72],[55,62,67,71],[48,64,67,72]],m);if([0,8].includes(p))INS.pied(a,.8);if([4,12].includes(p))INS.caisse(a,.26);if(p%2===0)INS.char(a,p%4===2?.14:.06,.04);if([3,6,11,14].includes(p))INS.char(a,.09,.02);
      if([0,3,6,8,11,14].includes(p))INS.basse(a,A[0]-12+[0,0,7,0,0,4][[0,3,6,8,11,14].indexOf(p)],d*2,.42);if([2,6,10,14].includes(p))for(const n of A.slice(1))INS.corde(a,n,.05,.12);const r=[[79,,76,,79,,,81,,79,,76,72,,,],[77,,,81,,,84,,81,,77,,,,,],[79,,,83,,,86,,83,,79,,77,,,],[76,,74,,72,,,67,,72,,76,,,,]][m%4][p];if(r){INS.cloche(a,r,.11);INS.bois(a,r-12,.07)}}},
  /* petite machine funk et boîte à musique */
  gouter:{bpm:106,f(p,m,a,d){const A=deg([[53,57,60,64],[50,57,60,65],[55,58,62,65],[48,58,60,64]],m);if([0,7,10].includes(p))INS.pied(a,.85);if([4,12].includes(p))INS.caisse(a,.38);INS.char(a,p%4===2?.12:.045,.03);
      const b=[0,,,0,,7,,,10,,12,,,7,,5][p];if(b!=null)INS.basse(a,A[0]-12+b,d*1.5,.44);if([3,6,14].includes(p))for(const n of A.slice(1))INS.corde(a,n+12,.05,.1);const r=[[84,,81,,77,,81,,84,,,86,,84,,],[82,,81,,77,,74,,77,,,81,,,,],[82,,79,,74,,79,,82,,,84,,82,,],[79,,76,,72,,76,,79,,81,,82,,,]][m%4][p];if(r&&m%4!==3||r&&m%8===7)INS.cloche(a,r,.07)}},
  /* disco cosmique */
  lune:{bpm:118,f(p,m,a,d){const A=deg([[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]],m);if(p%4===0)INS.pied(a,.95);if(p%8===4)INS.caisse(a,.4);if(p%4===2)INS.char(a,.16,.09);INS.char(a,.04,.02);INS.basse(a,A[0]-12+(p%4===2?12:p%2?0:0),d*1.2,p%2?.18:.42);
      if(p===0)for(const n of A.slice(1))INS.nappe(a,n,d*16,.02);const q=A[1+(p*3+m)%3]+12*(1+((p>>1)%2));INS.corde(a,q,.05,.16);if(m%8>3&&[0,3,6,10].includes(p))INS.cloche(a,A[[3,2,3,1][[0,3,6,10].indexOf(p)]]+24,.06)}}};
const ZIK={on:false,p:0,q:0,bpm:118,air:'bal',
  tic(){if(!this.on||!sonOn())return;const d=15/this.bpm;if(this.q<ac.currentTime-.3)this.q=ac.currentTime+.05;while(this.q<ac.currentTime+.12){AIRS[this.air].f(this.p%16,this.p>>4,this.q,d);this.p++;this.q+=d}}};
const MUSIQUE={etat:null,voulu:false,
  mode(){return CFG.son==='spotify'&&SPOT.on?'spotify':CFG.son==='silence'?'silence':'jeu'},
  joue(b){b=!!b;if(b===this.etat)return;const avant=this.etat,md=this.mode();this.etat=b;
    if(window.LUM){if(b)LUM.auto();else LUM.ambiance('stop');LUM.tempo(b&&md==='jeu'?ZIK.bpm:0)} // les lampes de la maison (lib/lumieres.js)
    if(md==='spotify'){if(avant===null&&b)SPOT.lance();else SPOT.veut(b)}
    else if(md==='silence'){if(avant!=null&&sonOn())for(const q of b?[0]:[0,.24]){osc(sortie,ac.currentTime+q,2300,.2,.22,'square',2500);souf(sortie,ac.currentTime+q,.2,.2,2600,6)}}
    else if(sonOn()){const g=mus.gain,t=ac.currentTime;g.cancelScheduledValues(t);if(b){g.setTargetAtTime(.46,t,.03);ZIK.on=true;ZIK.q=t+.04;ZIK.p=Math.ceil(ZIK.p/16)*16}
      else{g.setTargetAtTime(0,t,.012);ZIK.on=false;/* arrêt du disque */if(CFG.bruit){osc(sortie,t,420,.32,.2,'sawtooth',55);souf(sortie,t,.26,.3,2400,1.2,'bandpass',300)}}}},
  libre(){if(ac)mus.gain.setTargetAtTime(0,ac.currentTime,.02);ZIK.on=false;if(this.etat===false)SPOT.libre();this.etat=null}};

/* ---------- la partie ---------- */
const P={on:false,ph:'demo',t:0,dur:0,tour:0,plan:[],S:[],monde:null,nuit:0,iris:1,txt:null};
const SEQ=()=>{ /* le programme complet : [surprise, places, monde] */
  const N=CFG.n,L=[],M=CFG.decor==='voyage'?['bal',...melange(['piscine','gouter','lune'])]:[CFG.decor],inf=CFG.diff==='infernal',max=CFG.diff==='doux'?.45:1;let places;
  if(CFG.mode==='elim')places=Array.from({length:N-1},(_,i)=>N-1-i);
  else if(CFG.mode==='gages')places=Array(8).fill(N-1);
  else{const d=clamp(Math.round(N*.75),3,8);places=Array.from({length:d},(_,i)=>d-i)}
  const T=places.length,sac=[];let der='';
  places.forEach((p,i)=>{const fin=i===T-1,niv=T>1?i/(T-1):1;let s='simple';
    if(fin&&CFG.mode==='elim')s='trone';else if(fin&&CFG.mode==='serres')s='derniere';
    else if(i>0||inf){const poss=Object.keys(SURPRISES).filter(k=>{const q=SURPRISES[k];return q.niv!=null&&p>=q.p&&q.niv<=Math.min(max,niv+(inf?.5:.15))&&(!q.modes||q.modes.includes(CFG.mode))&&k!==der});
      let c=poss.filter(k=>!sac.includes(k));if(!c.length){sac.length=0;c=poss}s=c.length?un(c):'simple';sac.push(s)}
    /* les éliminés reviennent une fois, vers les deux tiers de la partie */
    if(CFG.mode==='elim'&&N>=5&&i===Math.max(2,Math.round((T-1)*.6))&&!fin)s='repechage';
    der=s;let m=M[Math.min(M.length-1,Math.floor(i/Math.max(1,(T-(CFG.mode==='elim'?1:0))/M.length)))];if(s==='trone'&&CFG.decor==='voyage')m='bal';L.push({s,p,m,i,niv,T})});return L};
const zoneJeu=r=>({x:Math.max(1,V.W/2-r*1.26-.4),z0:V.zH+2.35+r,z1:Math.max(V.zH+2.6+r,V.zB-1.25-r)});
const rayon=n=>{const z=zoneJeu(1),A=(2*z.x+2)*(z.z1-z.z0+2);return clamp(Math.sqrt(A/n)*.4,.72,1.42)*DIFF[CFG.diff].r};
/* ellipse parcourue à vitesse constante */
function ellipse(r){const z=zoneJeu(r),cz=(z.z0+z.z1)/2,rz=(z.z1-z.z0)/2,L=[0],N=240,pt=i=>[Math.cos(i/N*TAU)*z.x,cz+Math.sin(i/N*TAU)*rz];for(let i=1;i<=N;i++){const a=pt(i-1),b=pt(i);L.push(L[i-1]+Math.hypot(a[0]-b[0],a[1]-b[1]))}
  return u=>{u=((u%1)+1)%1*L[N];let i=1;while(L[i]<u)i++;const k=(u-L[i-1])/(L[i]-L[i-1]);return pt(i-1+k)}}
function disperse(rs){const n=rs.length,z1=zoneJeu(1),vaste=Math.min(6,Math.sqrt((2*z1.x+2)*(z1.z1-z1.z0+2)/n)*1.12),P0=rs.map(r=>{const z=zoneJeu(r);return[rnd(z.x,-z.x),rnd(z.z1,z.z0)]});
  for(let k=0;k<400;k++)for(let i=0;i<n;i++){for(let j=0;j<i;j++){let dx=P0[i][0]-P0[j][0],dz=P0[i][1]-P0[j][1],d=Math.hypot(dx,dz)||.01;const m=Math.max((rs[i]+rs[j])*1.15,vaste*(1-.35*k/400));if(d<m){const q=(m-d)/d*.5;dx*=q;dz*=q;P0[i][0]+=dx;P0[i][1]+=dz;P0[j][0]-=dx;P0[j][1]-=dz}}
      const z=zoneJeu(rs[i]);P0[i][0]=clamp(P0[i][0],-z.x,z.x);P0[i][1]=clamp(P0[i][1],z.z0,z.z1)}return P0}
function dispose(rs,rond){const r=Math.max(...rs);if(rs.length===1){const z=zoneJeu(r);return[[0,(z.z0+z.z1)/2+.15]]}
  if(rond){const e=ellipse(r),L=rs.map((_,i)=>e((i+.5)/rs.length));let ok=true;for(let i=0;i<L.length;i++)for(let j=0;j<i;j++)if(Math.hypot(L[i][0]-L[j][0],L[i][1]-L[j][1])<(rs[i]+rs[j])*1.06)ok=false;if(ok)return L}return disperse(rs)}

/* ---------- places ---------- */
let gHalo,mHalo;
function halo(){if(!gHalo){gHalo=new T.PlaneGeometry(4,4);gHalo.rotateX(-Math.PI/2);mHalo=peinte(256,256,(c,w)=>{const g=c.createRadialGradient(w/2,w/2,w*.2,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,240,190,0)');g.addColorStop(.28,'rgba(255,240,190,1)');g.addColorStop(.4,'rgba(255,226,140,.8)');g.addColorStop(.62,'rgba(255,205,90,.18)');g.addColorStop(1,'rgba(255,200,80,0)');c.fillStyle=g;c.fillRect(0,0,w,w)})}
  const m=new T.Mesh(gHalo,new T.MeshBasicMaterial({map:mHalo,transparent:true,depthWrite:false,opacity:0,toneMapped:false}));m.renderOrder=2;return m}
function place(t,k,r,opt={}){const g=opt.trone?P.monde.trone():P.monde.siege(t,k),h=halo();sc.add(g,h);g.scale.setScalar(.001);return{g,h,t,k,r,x:0,z:0,ax:0,az:0,e:0,ec:1,ry:rnd(.5,-.5),t0:P.h||0,...opt}}
function oteTout(){for(const s of P.S){s.g.parent&&s.g.parent.remove(s.g);s.h.parent&&s.h.parent.remove(s.h);s.h.material.dispose()}P.S=[]}
const poseA=(s,[x,z],net)=>{s.ax=x;s.az=z;if(net){s.x=x;s.z=z}};
function majPlaces(dt){const t=G.clock;for(const s of P.S){if(s.part)continue;const k=1-Math.exp(-dt*(s.vite||4));s.x+=(s.ax-s.x)*k;s.z+=(s.az-s.z)*k;s.e+=(s.ec-s.e)*Math.min(1,dt*(s.ec?7:9));
    /* elles sautillent sur le temps tant que la musique joue */
    const b=MUSIQUE.etat&&P.on?Math.pow(Math.abs(Math.cos((t*ZIK.bpm/60)*Math.PI)),6)*.035:0,tr=s.tremble?Math.sin(t*61+s.k)*.09:0;s.g.visible=s.e>.02;s.g.scale.setScalar(Math.max(.001,s.r*s.e*(1+b)));s.g.position.set(s.x+tr,0,s.z+(s.tremble?Math.cos(t*53)*.07:0));
    if(s.trone){s.g.rotation.y=0;const c=s.g.userData.couronne;c.rotation.y=t*.8;c.position.y=1.3+Math.sin(t*2)*.08}else s.g.rotation.y=s.g.userData.dos?Math.atan2(s.x*.45,s.z-.6)+s.ry*.3:s.ry;
    if(P.monde.vie&&!s.trone)P.monde.vie(s,t);
    s.h.position.set(s.x,.06,s.z);s.h.scale.setScalar(s.r*s.e*1.04);const cible=s.tremble?1:P.ph==='stop'&&!s.banni?.62+.38*Math.sin(t*7):s.h.material.opacity>.01?0:0;s.h.material.opacity+=(cible*s.e-s.h.material.opacity)*Math.min(1,dt*9);s.h.material.color.set(s.tremble?'#ff3a20':'#ffffff');s.h.visible=s.h.material.opacity>.01}}

/* ---------- déroulement ---------- */
function va(ph,dur){P.ph=ph;P.t=0;P.dur=dur}
function prepare(R){P.R=R;const N=R.p,Q=TEINTES.length;let rs,cols;P.banni=null;P.extra=0;
  if(R.s==='trone'){oteTout();const s=place(TEINTES[0],0,1.75,{trone:1});poseA(s,dispose([1.75])[0],1);P.S=[s];return}
  if(R.s==='derniere'){oteTout();const r=Math.min(2.3,(zoneJeu(0).z1-zoneJeu(0).z0)/2.1),s=place(un(TEINTES),ent(4),r);poseA(s,dispose([r])[0],1);P.S=[s];return}
  let n=N;
  if(R.s==='duo'){const g=Math.floor(N/2);n=g+N%2;const r=rayon(n+1);rs=Array.from({length:n},(_,i)=>i<g?Math.min(1.62,r*1.28):r*.82)}
  else if(R.s==='piege'){P.extra=N>=4&&CFG.diff!=='doux'?2:1;n=N+P.extra}
  else if(R.s==='couleur'){P.extra=N>=5?2:1;n=N+P.extra}
  if(!rs)rs=Array(n).fill(rayon(n));
  /* en manège, les places se suivent sur une ellipse : on les réduit juste assez pour qu'elles ne se touchent jamais */
  if(R.s==='manege'&&n>2)for(let k=0;k<20;k++){const e=ellipse(rs[0]);let m=99;for(let i=0;i<60;i++){const a=e(i/60),b=e(i/60+1/n);m=Math.min(m,Math.hypot(a[0]-b[0],a[1]-b[1]))}if(m>=rs[0]*2.12)break;rs.fill(rs[0]*.95)}
  const base=melange(TEINTES);cols=Array.from({length:n},(_,i)=>base[i%Q]);
  if(R.s==='couleur'){const C=melange(TEINTES.slice(0,6)),b=C[0],proche={rouge:'rose',rose:'rouge',bleu:'violet',violet:'bleu'}[b.nom],aut=C.slice(1).filter(t=>t.nom!==proche);P.banni=b;cols=melange([...Array(P.extra).fill(b),...Array.from({length:N},(_,i)=>aut[i%aut.length])])}
  /* on garde les places déjà là quand leur couleur peut rester, les autres arrivent */
  const vieux=R.s==='couleur'||R.s==='duo'||P.dernier==='couleur'||P.dernier==='duo'?[]:P.S.filter(s=>!s.part&&!s.trone).slice(0,n);for(const s of P.S)if(!vieux.includes(s)){sc.remove(s.g,s.h);s.h.material.dispose()}
  P.S=Array.from({length:n},(_,i)=>{if(vieux[i]){vieux[i].r=rs[i];vieux[i].ec=1;vieux[i].vite=3;return vieux[i]}const s=place(cols[i],i+ent(4),rs[i]);s.neuf=1;return s});
  const L=dispose(rs,R.s==='manege'||R.i%2===0&&R.s!=='surgit');P.S.forEach((s,i)=>{s.piege=0;s.u=(i+.5)/n;poseA(s,L[i],s.neuf);s.neuf=0});
  if(R.s==='piege')for(const s of melange(P.S).slice(0,P.extra))s.piege=1;if(R.s==='couleur')for(const s of P.S)s.interdit=s.t===P.banni;P.el=R.s==='manege'?ellipse(rs[0]):null;P.dernier=R.s}
const nom=(n,m)=>n+' '+m.places[n>1?1:0];
function annonce(R,dejaPose){if(!dejaPose)prepare(R);const q=SURPRISES[R.s],m=P.monde,x=q.x(P.extra),j=CFG.mode==='elim'?R.p+1:CFG.n;
  const etq=(R.s==='trone'||R.s==='derniere'?'Dernier tour':'Tour '+(R.i+1)+' sur '+R.T)+' · '+(CFG.mode==='serres'?'':j+' joueurs, ')+(R.s==='trone'?'1 trône':nom(R.p,m));
  dit({long:1,p:q.e,c:m.c,s:R.s==='repechage'?'Tour '+(R.i+1)+' sur '+R.T+' · '+nom(R.p,m)+' pour tout le monde':etq,b:q.t,t:x,bas:q.t});
  P.etat='Tour '+(R.i+1)+' / '+R.T;ZIK.air=m.cle;ZIK.bpm=Math.min(156,AIRS[m.cle].bpm*(1+.028*R.i));MUSIQUE.joue(true);SON.gong();va('annonce',bref(q.t+' '+x))}
function danse(){const R=P.R,D=DIFF[CFG.diff];if(R.s==='surgit')for(const s of P.S)s.ec=0;const L=P.sacD=P.sacD&&P.sacD.length?P.sacD:melange(DANSES),d=L.pop();P.danse=d;
  dit({p:d[0],c:P.monde.c,s:'La musique peut se couper à tout moment',b:d[1],t:'',bas:d[1]});const dur=rnd(D.max,D.min);P.faux=[];
  if(CFG.faux&&R.i>=D.des){const f=R.s==='trone'?1+ent(3):Math.random()<(CFG.diff==='infernal'?.7:.42)?1:0;for(let i=0;i<f;i++)P.faux.push(3.5+(dur-4)*(i+rnd(.8,.3))/f)}va('danse',dur+P.faux.length*2)}
function stop(){const R=P.R,q=SURPRISES[R.s],D=DIFF[CFG.diff];MUSIQUE.joue(false);
  let b=q.stop||'Vite, '+P.monde.un+' !',p=q.stop?q.e:P.monde.siegeEmo,s='Stop !',c='#ff6b52',dur=D.t;P.allure=null;
  if(R.s==='couleur'){b='Pas sur le '+P.banni.nom+' !';p='<i style="display:block;width:62%;height:62%;border-radius:50%;background:'+P.banni.c+';box-shadow:0 0 0 .8vmin #fff"></i>';c=P.banni.nom==='blanc'?'#fff':P.banni.vif;dur+=1}
  else if(R.i>=D.des&&!['repechage','derniere','nuit','fuite','piege'].includes(R.s)&&Math.random()<(CFG.diff==='infernal'?.6:CFG.diff==='doux'?.15:.35)){const a=un(ALLURES);P.allure=a;p=a[0];b=a[1];s='Stop ! Une place';dur+=2}
  if(R.s==='surgit'){const L=dispose(P.S.map(s=>s.r));P.S.forEach((s,i)=>{poseA(s,L[i],1);s.ec=1});SON.pop();dur+=1}
  if(R.s==='trone'){const z=zoneJeu(1.75);poseA(P.S[0],[rnd(z.x,-z.x)*.9,rnd(z.z1,z.z0+.7)]);P.S[0].vite=5}
  if(R.s==='piege')dur+=2.5;if(R.s==='fuite'||R.s==='nuit')dur+=2;if(R.s==='derniere')dur+=4;P.bips=-1;P.fuites=0;
  dit({p,c,s,b,t:'',bas:b,k:1});va('stop',dur)}
function verdict(){const R=P.R,D=dureeVerdict;SON.gong();
  if(R.s==='couleur'){P.S.filter(s=>s.interdit).forEach((s,i)=>{s.banni=1;cede(s,i)})}
  if(R.s==='trone'){fin();return}if(R.s==='derniere'){fin();return}
  if(CFG.mode==='elim'){const t=R.s==='repechage'?'Tous ceux qui ont une place sont de nouveau dans le jeu.':un(SORTIE);D({p:'👋',c:'#ff9b4a',s:'Une personne par place',b:R.s==='repechage'?'Qui est debout sort !':'Qui est debout ? Tu sors !',t,bas:'Qui est debout ?'})}
  else if(CFG.mode==='gages')D({p:'👀',c:'#ff9b4a',s:'Une personne par place',b:'Qui est resté debout ?',t:'Avance au bord : un gage t’attend…',bas:'Qui est debout ?'});
  else D({p:'🤗',c:'#7be07f',s:'Personne n’est éliminé',b:'Tout le monde tient ?',t:'Un pied sur une place, on se tient, on ne lâche rien !',bas:'On tient !'})}
const dureeVerdict=o=>{dit({long:1,...o});va('verdict',bref(o.b+' '+o.t))};
function gage(){const L=P.sacG=P.sacG&&P.sacG.length?P.sacG:melange((CFG.gages==='adultes'?GAGES.concat(GAGES_ADULTES):GAGES).filter(g=>!/patate/.test(g[1]))),g=P.gage=L.pop();dit({long:1,gage:1,p:g[0],c:'#ffb12e',s:'Le gage',b:g[1],t:'Lis bien : le chrono démarre ensuite.',bas:'Le gage !'});SON.gong();va('gage',lecture(g[1])+1)}
function retrait(){const L=P.S.filter(s=>!s.part&&!s.interdit&&!s.piege),s=P.vole=un(L),m=P.monde,R=P.R,suiv=P.plan[R.i+1];s.part=1;s.h.visible=false;s.ur=0;
  const n=suiv?suiv.p:0;dit({long:1,p:m.emo==='🏊'?'🦈':m.cle==='gouter'?'🍴':m.cle==='lune'?'🛸':'🕳️',c:m.c,s:CFG.mode==='gages'?'Une autre la remplacera':suiv.s==='trone'?'Il ne restera que le trône':'Il ne reste que '+nom(n,m),b:m.retrait[0],t:m.retrait[1],bas:CFG.mode==='gages'||suiv.s==='trone'?m.retrait[0]:'Reste '+nom(n,m)});va('retrait',4.6)}
function cede(s,i=0){s.part=2;s.uc=0;s.ic=i;s.h.visible=false}
function fin(){MUSIQUE.joue(false);const e=CFG.mode==='elim';dit({long:1,p:e?'👑':'🎉',c:'#ffcf50',s:'Fin de la partie',b:e?'Vive la reine ou le roi du bal !':CFG.mode==='serres'?'Bravo, tout le monde tient !':'Bravo à tous !',t:e?'Le trône est à toi : fais un discours, tout le monde applaudit !':CFG.mode==='serres'?'On reste serrés pour la photo de famille !':'Celui qui a le moins de gages a gagné.',bas:'Bravo !'});SON.bravo();P.fete=0;va('fin',12)}
function suite(){const L=P.plan,R=L[P.R.i+1];if(!R){fin();return}if(R.m!==P.monde.cle){P.vers=R;P.txt=null;va('iris',2.4)}else annonce(R)}
/* → : l'étape en cours se termine tout de suite (pendant la danse, la musique se coupe) */
function saute(){if(P.on&&P.ph!=='iris'&&!(P.relance>0)){P.t=P.dur;if(P.ph==='danse')P.faux=[]}}
function lancePartie(){oteTout();P.plan=SEQ();const p0=P.plan[P.dep=clamp(GEOGAME.dep.n,1,P.plan.length)-1];P.nuit=0;P.iris=1;P.dernier='';P.sacD=null;choisit(p0.m);const n=CFG.n,m=P.monde,t={elim:'On danse autour des places. Musique coupée : une place chacun ! Celui qui reste debout sort.',serres:'On danse autour des places. Musique coupée : tous sur une place, à plusieurs si on veut !',gages:'On danse autour des places. Musique coupée : une place chacun ! Celui qui reste debout a un gage.'}[CFG.mode];
  P.R={i:-1,s:'',p:0};prepare({...p0});P.R={i:-1,s:'',p:0};ZIK.air=m.cle;ZIK.bpm=AIRS[m.cle].bpm;ZIK.p=0;MUSIQUE.etat=null;MUSIQUE.joue(true);P.etat=n+' joueurs';dit({long:1,p:'🪑',c:m.c,s:n+' joueurs, '+nom(p0.p,m),b:'Les chaises musicales',t,bas:'Les chaises musicales'});va('entree',bref(t))}

function deroule(dt){P.t+=dt;const u=P.t/P.dur,R=P.R,fini=P.t>=P.dur;
  switch(P.ph){
    case'entree':if(fini)annonce(P.plan[P.dep]);break;
    case'annonce':if(P.el)tourneManege(dt);if(fini)danse();break;
    case'danse':{if(P.el)tourneManege(dt);const f=P.faux.find(f=>f>0&&P.t>=f);
      if(f&&P.dur-P.t>2.5){P.faux[P.faux.indexOf(f)]=0;MUSIQUE.joue(false);P.relance=1.15;dit({p:'🤫',c:'#ff6b52',s:'',b:'Stop…',t:'',bas:'Stop…'})}
      if(P.relance>0&&(P.relance-=dt)<=0){MUSIQUE.joue(true);dit({p:'😜',c:'#b98aff',s:'Hé non, la musique continue',b:'Faux stop !',t:un(APRES_FAUX),bas:'Faux stop !'});P.retour=lecture('Faux stop ! '+P.txt.t)-1}
      else if(P.retour>0&&(P.retour-=dt)<=0)dit({p:P.danse[0],c:P.monde.c,s:'La musique peut se couper à tout moment',b:P.danse[1],t:'',bas:P.danse[1]});
      if(R.s==='trone'&&!(P.relance>0)&&(P.saut=(P.saut||0)-dt)<=0){P.saut=rnd(3.2,1.8);const z=zoneJeu(1.75);poseA(P.S[0],[rnd(z.x,-z.x)*.9,rnd(z.z1,z.z0+.7)]);P.S[0].vite=1.6}
      /* Spotify met un instant à se taire : l'ordre part un peu avant */
      if(MUSIQUE.mode()==='spotify'&&P.dur-P.t<.3&&!(P.relance>0))MUSIQUE.joue(false);
      if(fini&&!(P.relance>0)){P.retour=0;stop()}break}
    case'stop':{const reste=P.dur-P.t,n=Math.ceil(reste);if(n!==P.bips){P.bips=n;if(n<=3&&n>0)son(n===1?880:660,.12,.2,'triangle')}
      if(R.s==='piege'){for(const s of P.S)if(s.piege&&s.part!==2){if(P.t>1.6)s.tremble=1;if(P.t>3.2){s.tremble=0;cede(s,P.S.filter(q=>q.piege).indexOf(s))}}}
      if(R.s==='mini')for(const s of P.S)s.ec=lerp(1,.5,lisse(u*1.15));
      if(R.s==='fuite'){const k=Math.floor(P.t/1.15);if(k<4&&k>=P.fuites){P.fuites=k+1;const L=disperse(P.S.map(s=>s.r));P.S.forEach((s,i)=>{poseA(s,L[i]);s.vite=2.6});vent(.5,.2,500,0,1,'bandpass',1500)}}
      if(fini)verdict();break}
    case'verdict':if(fini){if(CFG.mode==='gages')gage();else if(P.plan[R.i+1])retrait();else fin()}break;
    case'gage':if(fini){dit({long:1,gage:1,p:P.gage[0],c:'#ffb12e',s:'À toi de jouer !',b:P.gage[1],t:'',bas:'À toi !',k:1});va('action',20)}break;
    case'action':if(fini){SON.bravo();if(P.plan[R.i+1])retrait();else fin()}break;
    case'retrait':{const s=P.vole,k=clamp((P.t-.4)/3.8);if(k>0)P.monde.enleve(s,k,dt);if(fini)suite();break}
    case'iris':{P.iris=P.t<1?1-lisse(P.t/.95):lisse((P.t-1.4)/.95);if(P.vers&&P.t>=1){const R2=P.vers;P.vers=null;oteTout();choisit(R2.m);P.dernier='';P.txt=null;P.suivant=R2;prepare(R2)}if(fini){P.iris=1;annonce(P.suivant,true)}break}
    case'fin':if((P.fete-=dt)<=0&&P.t<9){P.fete=.55;const x=rnd(V.W*.4,-V.W*.4),z=rnd(3,-2);eclats(x,z,{geo:G_PAPIER,mat:mConf(),cols:['#e0342c','#1f62c9','#f0b90b','#19934a','#ef7fae','#7a35c0','#ffffff'],n:44,ray:.3,v:[.5,3.4],vy:[6,10],t:[.09,.17],g:6,frein:.9,plane:1,vie:4.5,plat:1});SON.pop(.5)}if(fini)lancePartie();break}
  const n=P.R&&P.R.s==='nuit'&&(P.ph==='stop')?1:0;P.nuit+=(n-P.nuit)*Math.min(1,dt*(n?14:3));
  for(const s of P.S)if(s.part===2&&s.uc<1){s.uc=Math.min(1,s.uc+dt/1.5);P.monde.casse(s,s.uc,s.ic);if(s.uc>=1)s.g.visible=false}}
let _conf;const mConf=()=>_conf||(_conf=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:.6}));
function tourneManege(dt){P.va=(P.va||0)+dt*(.045+.012*P.R.i)*(P.relance>0?0:1);for(const s of P.S){poseA(s,P.el(s.u+P.va));s.vite=9}}

/* ---------- mondes ---------- */
function monte(cle){const m=MONDES[cle];if(m.scene)return;J=m;sc=m.scene=new T.Scene();m.monte();if(m.taille)m.taille()}
function choisit(cle){J=P.monde=MONDES[cle];sc=J.scene;taille()}
function taille(){if(!J)return;cadre();V.zP=0;if(J.taille)J.taille()}

/* ---------- textes ---------- */
/* espaces insécables devant la ponctuation : jamais de « ! » seul à la ligne */
const fine=t=>String(t||'').replace(/ ([!?:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
function dit(o){for(const k of['b','t','s','bas'])o[k]=fine(o[k]);P.txt=o;P.neuf=1}
function texte(){const h=$('haut'),b=$('bas'),o=P.on&&P.txt;if(!o){h.classList.remove('vu');b.classList.remove('vu');$('chrono').classList.remove('vu');return}
  if(P.neuf){P.neuf=0;h.classList.toggle('long',!!o.long);h.classList.toggle('gage',!!o.gage||o.b.length>34);h.classList.toggle('fourni',o.b.length>62);for(const e of[h,b]){e.style.setProperty('--c',o.c);e.querySelector('.picto').innerHTML=o.p}h.querySelector('small').textContent=o.s||'';h.querySelector('b').textContent=o.b;h.querySelector('span').textContent=o.t||'';b.querySelector('b').textContent=o.bas;h.querySelector('.sec').textContent=''}
  h.classList.add('vu');b.classList.toggle('vu',!!CFG.deux);const c=$('chrono'),r=P.dur-P.t;c.classList.toggle('vu',!!o.k);if(o.k){const s=String(Math.max(1,Math.ceil(r)));const e=h.querySelector('.sec');if(e.textContent!==s)e.textContent=s;c.querySelector('.p').style.strokeDashoffset=clamp(1-r/P.dur);c.classList.toggle('fin',r<3)}
  if($('etat').textContent!==P.etat)$('etat').textContent=P.etat}
function voiles(){const n=$('nuit');n.style.opacity=P.nuit>.01?P.nuit*.95:0;if(P.nuit>.01){const t=G.clock,f=(x,y,r)=>`radial-gradient(circle at ${x}% ${y}%,transparent ${r}vmin,#000 ${r+9}vmin)`,g=f(50+34*Math.sin(t*1.05),55+20*Math.sin(t*1.7),15)+','+f(50-36*Math.sin(t*.83+.6),55+22*Math.cos(t*1.35),15);n.style.maskImage=g;n.style.webkitMaskImage=g}
  const i=$('iris');if(P.iris<1){i.style.display='block';i.style.width=i.style.height=P.iris*(Math.hypot(innerWidth,innerHeight)+20)+'px'}else i.style.display='none'}

/* ---------- boucle ---------- */
function pas(dt){G.clock+=dt;G.D=0;if(P.on)deroule(dt);majPlaces(dt);P.monde.image(dt);for(const g of G.gerbes)majGerbe(g,dt);G.gerbes=G.gerbes.filter(g=>!g.fini);G.choc*=Math.exp(-dt*6);CAM.position.copy(V.cam);if(G.choc>.01){CAM.position.x+=Math.sin(G.clock*71)*G.choc*.14;CAM.position.z+=Math.sin(G.clock*57+1)*G.choc*.14}ZIK.tic()}
let vu=0,l0=0,nb0=0;
function boucle(ms){requestAnimationFrame(boucle);const t=ms/1000,dr=clamp(t-vu,0,.25);vu=t;if(!P.pret||window.__banc)return;l0+=dr;if(++nb0>=90){if(l0/nb0>.024&&ppx>.55){ppx*=.85;taille()}l0=nb0=0}
  /* onglet ralenti : on rattrape le temps par petits pas, pour que le jeu reste à l'heure */
  for(let r=dr;r>0;r-=.05)pas(Math.min(.05,r));texte();voiles();R.render(P.monde.scene,CAM)}

/* ---------- fiche et réglages ---------- */
function vitrine(){oteTout();G.gerbes=G.gerbes||[];P.on=false;P.ph='demo';P.nuit=0;P.iris=1;P.txt=null;choisit(CFG.decor==='voyage'?'bal':CFG.decor);const n=Math.min(8,CFG.n-1);prepare({s:'simple',p:n,i:0,T:n})}
function majFiche(){GEOGAME.depart(SEQ().map((R,i)=>'Tour '+(i+1)+' : '+(R.s==='trone'?'le trône':R.p+' place'+(R.p>1?'s':''))),$('fRegl'));$('fRegl').innerHTML=REGL.filter(l=>l[0]!=='gages'||CFG.mode==='gages').map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'" aria-pressed="'+(CFG[k]===c[0])+'">'+c[1]+'</button>').join('')+'</div></div>'+(k==='mode'?'<p class="doux">'+FORMULES[CFG.mode]+'</p>':'')).join('');
  $('spBloc').hidden=CFG.son!=='spotify';$('spEtat').textContent=SPOT.texte();$('spCle').hidden=SPOT.on;$('spDeco').hidden=!SPOT.on;if(!$('cid').value)$('cid').value=SPOT.cid;$('uri').textContent=SPOT.retour;
  $('spAide').textContent=SPOT.on?'Lance ta playlist dans Spotify, puis démarre le jeu : il la coupe et la relance tout seul.':'Tant que Spotify n’est pas connecté, le jeu joue sa propre musique.';REG.lect=CFG.lect;REG.bruit=CFG.bruit}
function lance(){if(!P.pret)return;audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}G.ph='jeu';document.body.className='jeu';P.on=true;lancePartie();calme()}
function arret(){if(!P.on)return;MUSIQUE.libre();document.body.className='fiche';document.body.classList.remove('calme');vitrine();voiles();if(SPOT.on)SPOT.morceau().then(majFiche);majFiche()}
async function demarreChaises(){majFiche();
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];localStorage.setItem('chaises_reg',JSON.stringify(CFG));majFiche();$('fRegl').querySelector('[data-k='+k+'] [data-i="'+b.dataset.i+'"]').focus();if(P.pret&&['n','decor','diff'].includes(k))vitrine()};
  $('spBtn').onclick=async()=>{if(!await SPOT.connecte($('cid').value,'chaises'))$('spEtat').textContent='Le Client ID doit faire 32 caractères (chiffres et lettres de a à f).'};$('spDeco').onclick=()=>{SPOT.deco();majFiche()};
  $('go').onclick=lance;$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});GEOGAME.commandes({actif:()=>P.on,suite:saute,nom:()=>P.ph==='fin'?'Rejouer':P.ph==='danse'?'Couper la musique':'Passer'});addEventListener('mousemove',calme);addEventListener('resize',()=>{if(!P.pret)return;taille();if(P.S.length&&P.R&&P.R.s){const L=dispose(P.S.map(s=>s.r));P.S.forEach((s,i)=>poseA(s,L[i]));if(P.el)P.el=ellipse(P.S[0].r)}});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});if(SPOT.on)SPOT.morceau().then(majFiche);
  const go=$('go');go.disabled=true;go.textContent='Préparation des décors…';try{if(!rendu())throw new Error('WebGL');G.gerbes=[];const L=Object.keys(MONDES);
    for(let i=0;i<L.length;i++){go.textContent='Préparation des décors… '+(i+1)+' sur '+L.length;await new Promise(r=>setTimeout(r,30));monte(L[i]);P.monde=J;/* une image de chaque monde dès maintenant : pas d'à-coup pendant la partie */
      const e=[0,1,2,3].map(k=>J.siege(TEINTES[k],k));if(J.trone)e.push(J.trone());sc.add(...e);J.scene.traverse(o=>{o.userData.v0=o.visible;o.visible=true});taille();R.render(J.scene,CAM);J.scene.traverse(o=>{o.visible=o.userData.v0});sc.remove(...e)}
    P.pret=true;vitrine();go.disabled=false;go.textContent='Lancer la partie'}catch(e){console.error(e);$('panne').hidden=false;go.textContent='3D indisponible'}
  requestAnimationFrame(boucle)}
demarreChaises();
