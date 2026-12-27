/* La bombe à désamorcer : le déroulé de la partie, sur l'écran projeté au sol, ou au mur et sur une télé (MUR).
   Cinq bombes de plus en plus dures, deux vies. Chaque épreuve répartit entre les téléphones des morceaux du mode d'emploi et des commandes :
   personne n'a tout, il faut se crier les consignes avant la fin du compte à rebours. À partir de sept joueurs, deux panneaux s'ouvrent à la fois.
   Tout tourne seul, sans personne à l'ordinateur ; on peut arriver ou partir en cours de partie. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const now=()=>performance.now()/1000,E=EPREUVES,{ecrit,zebre,POCHOIR,BARLOW}=SCENE,EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('bo_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('bo_code',code)}
const NMAX=12,NB=5,VIES=2,BRIEF=9,GAGNE=7,BOUM=15,FIN=16;
const REGL=[['Facile',1.35],['Normal',1],['Difficile',.78]];let regl=clamp(+(ls('bo_regl')??1)|0,0,2);
/* [émoji, gage] : {n} est la « main qui tremble » */
const GAGES=[['🐌','{n} traverse la pièce au ralenti, comme au cinéma après l’explosion.'],['🧤','{n} garde les deux mains sur la tête jusqu’à la fin de la prochaine épreuve.'],['📻','{n} commente la prochaine bombe comme un match de foot.'],['🎶','{n} chante « Joyeux anniversaire » à la bombe, très tendrement.'],['🤖','{n} parle comme un robot pendant toute la prochaine bombe.'],['🕺','{n} fait la danse du démineur : trente secondes, en freestyle.'],['🥤','{n} sert à boire à toute l’équipe, avec des gestes de chirurgien.'],['🦆','{n} remplace le mot « fil » par « canard » jusqu’à la fin de la partie.'],['🙏','{n} présente ses excuses officielles à la bombe, à genoux.'],['🎭','{n} rejoue l’explosion en mime, bruitages compris.'],['🐧','{n} fait le tour de l’image en pingouin.'],['📣','{n} doit crier « Chef, oui chef ! » avant chaque phrase, pendant une bombe.'],['🧘','{n} montre à tous sa plus belle posture de zen. Dix secondes sans rire.'],['🦸','{n} fait une entrée de super-héros par la porte la plus proche.'],['💃','{n} choisit quelqu’un pour un tango dramatique autour du cratère.'],['🗿','{n} reste en statue jusqu’à la prochaine bombe.']];

/* ---------- joueurs ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,plein=false,relaisOk=-1;
const B={J,T:now(),niv:1,serie:'KX7-42',fin:0,duree:0,vies:VIES,gagnees:0,record:+(ls('bo_record')||0),bonus:1,file:[],slots:[],prog:[],reste:0,msg:null,gage:null,coupable:null,faites:0};
const actifs=()=>[...J.values()];
function nouveau(id,n,c){return{id,n,c,vu:now(),arr:now(),av:0,amp:0,cap:0,ack:0,ok:0,err:0,er:0,em:'',cl:null,slot:-1,equ:-1,h:0,envoye:0}}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Démineur';
function couleurLibre(c,id){const prises=new Set(actifs().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){plein=true;cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'attente',ti:'L’équipe est au complet',tx:'Douze démineurs au plus. Tu entreras dès qu’une place se libère.'}),{qos:0});return}
    p=nouveau(m.id,nettoieNom(m.n),0);p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);SONS.touche(J.size);if(ph==='attente'&&departA&&departA-T<8)departA=T+8}
  if(cl)p.cl=cl;p.vu=T;if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}if(typeof m.n==='string')p.n=nettoieNom(m.n);
  p.cap=m.cap|0;const a=clamp(+m.a||0,0,1);p.amp=a;p.h=isFinite(+m.h)?+m.h:0;let change=false;
  if(Array.isArray(m.x))for(const x of m.x.slice(0,14)){if(!Array.isArray(x)||!(x[0]>p.ack)||!Array.isArray(x[2]))continue;p.ack=x[0];change=true;const s=B.slots[p.slot];if(ph==='jeu'&&s&&s.m&&s.m.id===x[1]&&!s.m.fini&&s.ouvert){const t=isFinite(+x[3])&&x[3]?clamp(+x[3],T-2,T):T;s.m.action(p,x[2],t)}}
  if(change||T-p.envoye>.7)envoie(p)}
/* ce que voit un téléphone : en jeu, sa part de l'épreuve ; sinon une phrase */
function envoie(p){if(!p.cl||!p.cl.connected)return;const T=p.envoye=now(),m={ph:'attente',h:p.h,e:+T.toFixed(3),ack:p.ack,er:p.er,em:p.em,co:p.c},s=B.slots[p.slot];
  if(ph==='jeu'&&s&&s.m&&s.ouvert&&!s.m.fini&&s.m.d.m.has(p.id)){m.ph='jeu';m.m=s.m.id;m.v=s.v;m.nom=s.m.constructor.nom;m.d=s.m.d.m.get(p.id);m.eq=B.slots.length>1&&!s.m.constructor.tous?'AB'[p.slot]:'';m.d={pages:m.d.pages,cmd:m.d.cmd}}
  else if(ph==='attente'){m.ti='Bienvenue, '+p.n+' !';m.tx=departA?'La mission commence dans '+Math.max(1,Math.ceil(departA-T))+' s.':'La mission va commencer.'}
  else if(ph==='brief'){m.ti='Bombe n° '+B.niv;m.tx='Le mode d’emploi arrive ici, en morceaux. Lis le tien à voix haute.'}
  else if(ph==='jeu'){m.ti=p.slot<0?'Tu entres à la prochaine épreuve':s&&s.m&&s.m.fini?'Bien joué !':'Prépare-toi…';m.tx='Le prochain panneau s’ouvre dans un instant.'}
  else if(ph==='gagne'){m.ti='Bombe désamorcée !';m.tx='Respire. La suivante arrive.'}
  else if(ph==='boum'){m.ti='BOUM !';m.tx=B.coupable===p?'Regarde la bombe : tu as un gage.':B.vies>0?'Il reste une chance à l’équipe.':'La mission est terminée.'}
  else{m.ti=B.gagnees>=NB?'Mission accomplie !':'Mission terminée';m.tx='Bombes désamorcées : '+B.gagnees+'. Bonnes actions : '+p.ok+'. Erreurs : '+p.err+'. Garde cette page ouverte, ça repart tout seul.'}
  p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const tous=()=>{for(const p of J.values())envoie(p)};

/* ---------- ce que les épreuves demandent à la bombe ---------- */
/* chiffre des secondes affiché à l'instant t */
B.chiffre=t=>{const r=Math.floor(B.fin-t);return((r%10)+10)%10};
B.message=(x,rouge)=>{B.msg={x,t:now(),rouge}};
B.bien=p=>{if(p)p.ok++;SONS.touche(p?p.ok:0)};
B.pas=()=>SONS.pas();
B.erreur=(m,p,pen,x)=>{B.fin-=pen;if(p){p.err++;p.er++;p.em=x+' −'+pen+' s';envoie(p)}B.message((p&&!x.startsWith(p.n)?p.n+' : ':'')+x+' −'+pen+' s',true);B.choc=now();SONS.erreur()};

/* ---------- déroulé ---------- */
function phase(n){ph=n;t0=now();tous();if(window.LUM&&(n==='gagne'||n==='boum'))LUM.signe(n)} // les lampes de la maison (lib/lumieres.js)
function mission(){B.niv=1;B.vies=VIES;B.gagnees=0;B.bonus=1;B.gage=null;for(const p of J.values())p.ok=p.err=0;brief()}
function brief(){SCENE.finExplose();const n=J.size>=7?2:1;B.slots=Array.from({length:n},()=>({m:null,ouvert:false,v:0,fini:0,attend:0}));for(const p of J.values()){p.slot=-1;p.equ=-1}
  const s=()=>hasard([...'BCDFGHJKLMNPRSTVXZ']);B.serie=s()+(Math.random()<.5?hasard([...'AEIOU']):s())+'-'+(10+Math.random()*90|0)+s()+(Math.random()*10|0);
  B.file=programme(B.niv,n);B.prog=B.file.map(()=>0);B.faites=0;B.ouvertes=0;layout(true);SONS.sirene();phase('brief')}
function demarre(){const n=B.slots.length;let d=0;for(const k of B.file)d+=E[k].duree/(E[k].tous?1:n);const aisance=[1.75,1.35,1.2,1.05,.95][B.niv-1];B.duree=Math.round(d*aisance*REGL[regl][1]*B.bonus*(J.size<2?1.15:1)/5)*5;
  /* équipes équilibrées, tirées au sort */
  const L=actifs().sort(()=>Math.random()-.5);L.forEach((p,i)=>p.equ=i%n);B.fin=now()+B.duree+1.2;B.msg=null;B.dernierTic=-1;phase('jeu')}
function membres(i,tousK){return actifs().filter(p=>tousK||p.equ===i).map(p=>p.id)}
function ouvreSuivant(){/* chaque panneau libre prend l'épreuve suivante ; une épreuve pour tous attend que tout soit libre */
  const T=now();for(let i=0;i<B.slots.length;i++){const s=B.slots[i];if(s.m||T<s.attend||!B.file.length)continue;const K=E[B.file[0]];
    if(K.tous){if(B.slots.some(q=>q.m||T<q.attend))return;const m=new K(B,J.size);m.num=B.ouvertes++;B.file.shift();for(const p of J.values())p.slot=0;m.membres(membres(0,true));B.slots.forEach((q,k)=>{q.m=m;q.ouvert=true;q.v++;q.fini=0;SCENE.ouvre(k,m,J)});B.prog[m.num]=1;SONS.volet();if(K===E.Chaud||K===E.Fige)SONS.sirene();tous();return}
    let ids=membres(i);if(!ids.length)ids=membres(0,true);const m=new K(B,ids.length);m.num=B.ouvertes++;B.file.shift();for(const id of ids)J.get(id).slot=i;m.membres(ids);s.m=m;s.ouvert=true;s.v++;s.fini=0;SCENE.ouvre(i,m,J);B.prog[m.num]=1;SONS.volet();tous()}}
function depart(p){/* un joueur est parti : ses morceaux vont aux autres */J.delete(p.id);for(const s of new Set(B.slots.map(q=>q.m)))if(s&&!s.fini&&s.ids.includes(p.id)){let ids=s.ids.filter(i=>i!==p.id);const i=B.slots.findIndex(q=>q.m===s);if(!ids.length){ids=membres(0,true);if(!ids.length)continue;for(const id of ids){if(!B.slots.some(q=>q.m&&!q.m.fini&&q.m.ids.includes(id)))J.get(id).slot=i}ids=ids.filter(id=>J.get(id).slot===i);if(!ids.length){const q=J.get(membres(0,true)[0]);const autre=B.slots[q.slot];if(autre&&autre.m&&autre.m.ids.length>1){autre.m.membres(autre.m.ids.filter(z=>z!==q.id));autre.v++}q.slot=i;q.equ=i;ids=[q.id]}}
    s.membres(ids);for(const q of B.slots)if(q.m===s)q.v++}tous()}
function explose(){SCENE.explose(now());SONS.boum();B.vies--;B.slots.forEach((s,i)=>SCENE.ferme(i));const L=actifs().filter(p=>p.err>0).sort((a,b)=>b.err-a.err||Math.random()-.5);B.coupable=L[0]||hasard(actifs())||null;let g;do g=hasard(GAGES);while(GAGES.length>1&&g===B.gage);B.gage=g;B.bonus=1.25;phase('boum')}
function gagne(){B.gagnees++;B.resteFin=Math.max(0,B.fin-now());SONS.victoire();if(B.gagnees>B.record){B.record=B.gagnees;ls('bo_record',B.record);B.nouveau=true}B.bonus=1;confettis();phase('gagne')}
function tick(dt){const T=B.T=now();for(const p of actifs()){p.av+=((T-p.vu<1.5?p.amp:0)-p.av)*Math.min(1,dt*14);if(T-p.vu>8)depart(p)}plein=J.size>=NMAX;
  if(!J.size&&ph!=='attente'&&!window.__banc){if(!B.vide)B.vide=T;if(T-B.vide>12){B.vide=0;SCENE.finExplose();B.slots.forEach((s,i)=>{SCENE.ferme(i);s.m=null});departA=0;phase('attente')}}else B.vide=0;
  if(ph==='attente'){const n=J.size;if(!n)departA=0;else{if(!departA)departA=T+(n>1?25:35);if(n>1&&departA-T>25)departA=T+25;if(T>=departA)mission()}}
  else if(ph==='brief'){if(T-t0>BRIEF)demarre()}
  else if(ph==='jeu'){
    for(const m of new Set(B.slots.map(s=>s.m)))if(m&&!m.fini)m.tick(T,dt,J);
    for(let i=0;i<B.slots.length;i++){const s=B.slots[i];if(s.m&&s.m.fini){if(!s.fini){s.fini=T;if(!B.slots.some((q,k)=>k<i&&q.m===s.m)){B.prog[s.m.num]=2;B.faites++;SONS.ok();B.message('✓ '+s.m.constructor.nom+' : réussi !');tous()}
          if(!B.file.length&&B.slots.every(q=>!q.m||q.m.fini)){B.tGel=T}}
        else if(T-s.fini>1.3&&s.ouvert){s.ouvert=false;SCENE.ferme(i)}else if(T-s.fini>2.3){s.m=null;s.attend=T}}}
    /* une fois la dernière épreuve réussie, plus rien ne peut exploser */
    if(!B.file.length&&B.slots.every(q=>!q.m||q.m.fini)){if(B.slots.every(q=>!q.m))gagne();return}
    if(B.fin<=T){explose();return}ouvreSuivant();
    const r=Math.ceil(B.fin-T);if(r!==B.dernierTic){B.dernierTic=r;SONS.tic(r)}}
  else if(ph==='gagne'){if(T-t0>GAGNE){if(B.niv<NB){B.niv++;brief()}else phase('fin')}}
  else if(ph==='boum'){if(T-t0>BOUM){if(B.vies>0)brief();else phase('fin')}}
  else if(ph==='fin'){if(T-t0>FIN){SCENE.finExplose();B.nouveau=false;departA=T+8;phase('attente')}}
  const r=ph==='jeu'?B.fin-T:99;SONS.tension(clamp(1-r/Math.max(60,B.duree),0,1),ph==='jeu')}
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}

/* ---------- textes par-dessus la bombe ---------- */
const hud=$('hud'),c=hud.getContext('2d');let qrUrl=null,qrCv=null,cW=0;
function layout(force){const ww=clamp(10*innerWidth/innerHeight,8,24),n=ph==='attente'?1:Math.max(1,B.slots.length);if(!force&&SCENE.nB===n&&cW===ww)return;cW=ww;SCENE.layout(ww,n,B.serie);B.slots.forEach((s,i)=>{if(s.m&&s.ouvert&&ph==='jeu')SCENE.ouvre(i,s.m,J)})}
function taille(){SCENE.taille(innerWidth,innerHeight);hud.width=innerWidth;hud.height=innerHeight;layout(true);SCENE.rafraichit()}addEventListener('resize',taille);
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=n*k;const x=qrCv.getContext('2d');x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k);return qrCv}
/* l'étiquette d'expédition collée sur les volets, avec le QR code */
function etiquette(T){const W=hud.width,H=hud.height,s=Math.min(W,H*1.2),h=H*.52,w=h*1.02,q=qr(),qs=h*.6;c.save();c.translate(W/2,H/2);c.rotate(-.018);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=s*.02;c.shadowOffsetY=s*.008;c.fillStyle='#f3efe4';c.fillRect(-w/2,-h/2,w,h);c.shadowColor='transparent';
  c.save();c.translate(-w/2,-h/2);zebre(c,w,h*.05,h*.05);c.translate(0,h*.95);zebre(c,w,h*.05,h*.05);c.restore();ecrit(c,'SCANNEZ POUR DÉSAMORCER',0,-h*.375,h*.088,'#1c1a16',w*.92);c.imageSmoothingEnabled=false;c.drawImage(q,-qs/2,-h*.305,qs,qs);c.imageSmoothingEnabled=true;
  ecrit(c,relaisOk<0?'Connexion au relais…':'Code '+code+'  ·  sans compte ni application',0,h*.36,h*.06,'#3a342a',w*.92,BARLOW);ecrit(c,'Un téléphone par personne',0,h*.425,h*.045,'#3a342a',w*.92,BARLOW);c.restore();
  /* les prénoms déjà arrivés, en étiquettes gravées autour */
  const L=actifs().sort((a,b)=>a.arr-b.arr),z=H*.034;L.forEach((p,i)=>{const cote=i%2?1:-1,m=Math.ceil((L.length-(i%2))/2),k=i>>1,x=W/2+cote*(w/2+(W-w)/4+H*.005),y=H/2+(k-(m-1)/2)*z*2.5;c.font='600 '+z+'px '+BARLOW;const lw=Math.min(W*.24,c.measureText(p.n).width+z*2.2),e=Math.min(1,(T-p.arr)*4);c.save();c.translate(x,y);c.scale(e,e);c.fillStyle='rgba(14,15,16,.94)';c.beginPath();c.roundRect(-lw/2,-z*.95,lw,z*1.9,z*.25);c.fill();c.fillStyle=COULEURS[p.c][1];c.beginPath();c.arc(-lw/2+z*.85,0,z*.38,0,TAU);c.fill();ecrit(c,p.n,z*.5,z*.05,z,'#fff',lw-z*2,BARLOW);c.restore()})}
/* grand panneau du haut, pour les moments sans épreuve ; rappel retourné en bas */
function panneau(titre,lg,rappel,o={}){const W=hud.width,H=hud.height,w=Math.min(W*.95,H*1.5),L=lg.flatMap(l=>SCENE.lignes(l,58)),zt=H*.088,zl=H*.047,h=zt*1.5+L.length*zl*1.28+H*.035+(o.emo?H*.12:0),col=o.col||'#ffc61a',b=H*.018,e=Math.min(1,(now()-t0-(o.apres||0))*3);if(e<=0)return;
  c.save();c.globalAlpha=e;const cadre=(w,h)=>{c.fillStyle='rgba(12,13,14,.94)';c.beginPath();c.roundRect(-w/2,-h/2,w,h,H*.012);c.fill();c.save();c.beginPath();c.roundRect(-w/2,-h/2,w,b,[H*.012,H*.012,0,0]);c.clip();c.translate(-w/2,-h/2);if(o.uni){c.fillStyle=col;c.fillRect(0,0,w,b)}else zebre(c,w,b,b);c.restore()};
  c.translate(W/2,h/2+H*.02);cadre(w,h);let y=-h/2+b+H*.012;if(o.emo){c.font=H*.1+'px '+EMO;c.textAlign='center';c.textBaseline='middle';c.fillText(o.emo,0,y+H*.066);y+=H*.12}ecrit(c,titre,0,y+zt*.62,zt,col,w*.93);y+=zt*1.32;L.forEach((l,i)=>ecrit(c,l,0,y+zl*(.5+i*1.28),zl,'#f6f1e6',w*.94,BARLOW));
  if(o.k!==undefined){c.fillStyle='rgba(255,255,255,.14)';c.fillRect(-w/2,h/2-H*.007,w,H*.007);c.fillStyle=col;c.fillRect(-w/2,h/2-H*.007,w*clamp(o.k,0,1),H*.007)}c.restore();
  if(MUR)return; // au mur, tout le monde lit le panneau du haut
  c.save();c.globalAlpha=e;const h2=H*.1,w2=w*.8;c.translate(W/2,H-h2/2-H*.02);c.rotate(Math.PI);cadre(w2,h2);ecrit(c,rappel,0,b*.5,H*.056,col,w2*.93);c.restore()}
let conf=[];function confettis(){const H=hud.height;conf=[...Array(150)].map((_,i)=>({x:Math.random()*hud.width,y:-Math.random()*H,v:H*rnd(.12,.3),r:Math.random()*6,w:rnd(.7,1.4),c:COULEURS[i%9][1]}))}
function dessineConf(dt){const H=hud.height;for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;if(q.y>H+20)continue;c.save();c.translate(q.x+Math.sin(q.r)*H*.02,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-H*.007*q.w,-H*.012*q.w,H*.014*q.w,H*.024*q.w);c.restore()}}
const mmss=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},plur=(n,x)=>n+' '+x+(n>1?'s':'');
function textes(T,dt){const W=hud.width,H=hud.height;c.clearRect(0,0,W,H);const vies='♥'.repeat(Math.max(0,B.vies));
  if(ph==='attente'){const n=J.size,t=departA?Math.max(0,Math.ceil(departA-T)):0;etiquette(T);
    SCENE.bandeauTexte({titre:n?'DÉPART DANS '+t+' S':'LA BOMBE À DÉSAMORCER',lignes:[!SONS.ac&&T%9<3?'Cliquez sur « Plein écran et son »':n?plur(n,'démineur')+(n<2?' : à plusieurs, c’est bien plus drôle':plein?' : équipe au complet':' : il en faut toujours un de plus'):'Le mode d’emploi est éparpillé sur vos téléphones'],bas:n?plur(n,'démineur')+' : départ dans '+t+' s':'Scannez pour rejoindre l’équipe'});
    SCENE.chrono(n&&t<=60?'0:'+String(Math.min(59,t)).padStart(2,'0'):'-:--','')}
  else if(ph==='brief'){SCENE.chrono('-:--','');SCENE.bandeauTexte({titre:'BOMBE N° '+B.niv,lignes:['Préparez-vous'],prog:B.prog});
    panneau('BOMBE N° '+B.niv+' SUR '+NB,B.niv===1&&B.vies===VIES?['Chaque téléphone affiche un morceau du mode d’emploi, ou une commande de la bombe.','Lisez à voix haute, écoutez les autres, et décrivez ce que vous voyez sur la bombe. Chaque erreur coûte des secondes.']:[B.slots.length>1?'Deux panneaux s’ouvrent à la fois : votre téléphone dit si vous êtes au panneau A ou B.':plur(B.prog.length,'épreuve')+' avant l’explosion. Parlez-vous !',B.vies<VIES?'Dernière chance : au prochain boum, la mission s’arrête.':'Vous avez droit à une explosion. Pas deux.'],'Regardez votre téléphone',{k:(T-t0)/BRIEF})}
  else if(ph==='jeu'){const r=B.fin-T,L=[...new Set(B.slots.map(s=>s.m).filter(Boolean))],m=L[0],gel=!B.file.length&&B.slots.every(q=>!q.m||q.m.fini);if(!gel)B.reste=r;const rr=B.reste;
    SCENE.chrono(mmss(Math.min(rr,B.duree)),gel?'vert':rr<30&&rr%1<.5?'blanc':'');const f=B.msg&&T-B.msg.t<(B.msg.rouge?2.8:2.2);let o;
    if(f)o={titre:B.msg.x,lignes:[],alerte:B.msg.rouge,vert:!B.msg.rouge};
    else if(!m)o={titre:B.ouvertes?'PANNEAU SUIVANT…':'C’EST PARTI !',lignes:['Regardez votre téléphone']};
    else if(L.length===1){const K=m.constructor,tx=m.info||(m instanceof E.Fige?'':K.txt);o={titre:K.nom.toUpperCase(),lignes:m instanceof E.Fige?[(m.calme?'Plus un geste, ':'Mettez-vous ')+m.pose+' !',m.info].filter(Boolean):m.info&&m instanceof E.Final&&!m.arme?[K.txt,m.info]:SCENE.lignes(tx),bas:K.bas,alerte:m instanceof E.Chaud||m instanceof E.Fige}}
    else o={titre:'DEUX PANNEAUX À LA FOIS',lignes:B.slots.map((s,i)=>s.m?'AB'[i]+' : '+(s.m.info||s.m.constructor.bas):null).filter(Boolean),bas:'Panneau A ou B ? Regardez votre téléphone'};
    o.prog=B.prog;o.droite='Bombe '+B.niv+'   '+vies;SCENE.bandeauTexte(o)}
  else if(ph==='gagne'){SCENE.chrono(mmss(B.resteFin),'vert');SCENE.bandeauTexte({titre:'DÉSAMORCÉE',lignes:[],vert:true,prog:B.prog});dessineConf(dt);const star=[...actifs()].sort((a,b)=>(b.ok-b.err*2)-(a.ok-a.err*2))[0];
    panneau('BOMBE DÉSAMORCÉE !',['Il restait '+(B.resteFin<60?plur(Math.floor(B.resteFin),'seconde'):mmss(B.resteFin))+'. '+(B.resteFin<15?'C’était moins une !':B.resteFin<60?'Joli travail d’équipe.':'Des professionnels.'),star&&star.ok?'Mains en or : '+star.n+', '+star.ok+(star.ok>1?' bonnes actions':' bonne action')+'.':''].filter(Boolean),'Désamorcée !',{col:'#48ff7e',uni:1,k:(T-t0)/GAGNE})}
  else if(ph==='boum'){const g=B.gage;panneau('BOUM !',[g[1].replace('{n}',B.coupable?B.coupable.n:'Le plus jeune'),B.vies>0?'On recommence cette bombe, avec un peu plus de temps.':'C’était la dernière chance de l’équipe.'],B.coupable?'Gage pour '+B.coupable.n:'Boum !',{emo:g[0],col:'#ff6a3c',apres:2.1,k:(T-t0-2)/(BOUM-2)})}
  else if(ph==='fin'){const g=B.gagnees>=NB;if(g)dessineConf(dt);SCENE.chrono(g?'0:07':'0:00',g?'vert':'');const L=actifs(),or=[...L].sort((a,b)=>b.ok-a.ok)[0],tr=[...L].sort((a,b)=>b.err-a.err)[0],zen=L.filter(p=>!p.err&&p.ok&&p!==or).sort((a,b)=>b.ok-a.ok)[0];
    panneau(g?'MISSION ACCOMPLIE !':'MISSION TERMINÉE',[plur(B.gagnees,'bombe')+' désamorcée'+(B.gagnees>1?'s':'')+' sur '+NB+'. '+(B.nouveau&&B.gagnees?'Nouveau record de la maison !':'Record de la maison : '+B.record+'.'),[or&&or.ok?'Mains en or : '+or.n:'',tr&&tr.err?'Main qui tremble : '+tr.n:'',zen?'Sang-froid : '+zen.n:''].filter(Boolean).join('   ·   '),'Nouvelle mission dans '+Math.max(0,Math.ceil(FIN+8-(T-t0)))+' s.','On peut encore scanner et rejoindre l’équipe.'].filter(Boolean),plur(B.gagnees,'bombe')+' sur '+NB,{col:g?'#48ff7e':'#ffc61a',uni:g})}}

/* ---------- boucle ---------- */
let derT=now(),nImg=0,fin3D=1,lent=0;
/* ordinateur modeste : si l'image saccade, la 3D est calculée un peu moins finement */
function allege(d){if(d>.5)return;lent=d>.03?lent+1:Math.max(0,lent-2);if(lent>50&&fin3D>.5){lent=0;fin3D=Math.max(.5,fin3D-.17);SCENE.R.setPixelRatio(fin3D);SCENE.taille(innerWidth,innerHeight)}}
function image(){const T=now(),dt=clamp(T-derT,0,.1);if(!window.__banc)allege(T-derT);derT=T;tick(dt);layout(false);nImg++;textes(T,dt);const r=ph==='jeu'?B.fin-T:99,m=B.slots[0]&&B.slots[0].m,al=ph==='jeu'&&m&&!m.fini&&(m instanceof E.Chaud||m instanceof E.Fige)?.75:0,ch=B.choc?Math.max(0,1-(T-B.choc)*2.2):0;
  SCENE.rendu(T,dt,{serie:B.serie,alarme:ph==='brief'?.6:Math.max(al,ch,r<60?clamp(1.1-r/60,.15,1):0),vert:ph==='gagne'?.8:0,secousse:ph==='boum'?Math.max(0,3-(T-t0)*1.4):ch+(r<10?.12:0)})}
function boucle(){if(!window.__pause)image();requestAnimationFrame(boucle)}
taille();relais();requestAnimationFrame(boucle);
Promise.all(['400 20px Pochoir','600 20px Barlow','400 20px Seg'].map(f=>document.fonts.load(f))).then(()=>{layout(true);SCENE.rafraichit()}).catch(()=>{});
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
const majN=()=>$('niveau').textContent='Temps : '+REGL[regl][0].toLowerCase();majN();$('niveau').onclick=()=>{regl=(regl+1)%3;ls('bo_regl',regl);majN()};
$('nouveau').onclick=()=>{code=gen();ls('bo_code',code);J.clear();departA=0;SCENE.finExplose();B.slots.forEach((s,i)=>SCENE.ferme(i));B.slots=[];phase('attente');relais()};
GEOGAME.salon({ph:()=>ph,n:()=>J.size,passe:'brief gagne boum fin',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,B,E,recoit,mission,brief,demarre,explose,gagne,phase,image,nouveau,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get nImg(){return nImg},avance(s){t0-=s;if(departA)departA-=s;B.fin-=s}};
}
