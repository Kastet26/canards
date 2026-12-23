/* Le petit bac : le déroulé de la partie, sur un tableau noir projeté au sol, au mur ou sur une télé (MUR : pas de rappel retourné).
   Une lettre, six catégories : chacun remplit sa copie sur son téléphone. Le premier qui a tout rempli touche STOP et les crayons se lèvent.
   On corrige ensemble, catégorie par catégorie : le dictionnaire valide ce qu'il connaît, les joueurs votent pour le reste.
   Tout avance depuis les téléphones (« Suivant »), ou avec la flèche droite du clavier ; sans rien toucher, ça continue seul. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);document.body.classList.add(MUR?'mur':'sol');
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const melange=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L},hasard=L=>L[Math.random()*L.length|0];
const esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[x]);
let avance_=0;const now=()=>performance.now()/1000+avance_;
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('ba_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('ba_code',code)}
/* ---------- réglages ---------- */
const NMAX=12,COMPTE=3,TIRAGE=3.4,RAMASSE=1.5,VERDICT=2.8,NOTES=12,FIN=45,ABSENT=12;   // durées en secondes
const R=[clamp(+(ls('ba_theme')??0)|0,0,2),clamp(+(ls('ba_temps')??1)|0,0,2),clamp(+(ls('ba_manches')??1)|0,0,2)],LISTES=[THEMES.map(t=>t[0]),TEMPS.map(t=>t+' s'),MANCHES.map(n=>n+' manches')];
/* ---------- état ---------- */
const J=new Map(),G={cle:1+(Math.random()*1e6|0),manche:0,total:0,lettre:'',vues:[],lettres:[],cats:[],deja:new Set(),cat:0,copies:[],tour:[],stop:null,depart:0,idM:0,perle:null,gage:null,dernier:null,fige:[]};
let ph='attente',t0=now(),duree=0,relaisOk=-1;
const tous=()=>[...J.values()],la=p=>now()-p.vu<ABSENT,presents=()=>tous().filter(la);
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Élève';
const teinte=p=>COULEURS[p.c][1];
function couleurLibre(c,id){const pris=new Set(tous().filter(p=>p.id!==id).map(p=>p.c));if(!pris.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!pris.has(i))return i;return c}
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id),change=false;
  if(!p){if(J.size>=NMAX){cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'msg',cle:0,ti:'La classe est pleine',tx:'Douze élèves au plus. Tu entreras dès qu’une chaise se libère.'}),{qos:0});return}
    p={id:m.id,n:nettoie(m.n),c:couleurLibre(clamp(m.c|0,0,COULEURS.length-1),m.id),cd:m.c,vu:T,cl,envoye:0,pts:0,gain:0,rep:[],coeurs:0,suivant:0,go:m.go|0,rg:m.rg?m.rg[2]|0:0,non:[],aime:'',cv:0};J.set(p.id,p);SONS.arrivee(J.size);change=true}
  p.cl=cl;p.vu=T;if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}if(typeof m.n==='string')p.n=nettoie(m.n);
  if((m.go|0)>p.go){p.go=m.go|0;if(ph==='attente'&&!G.depart)commence()}
  if(Array.isArray(m.rg)&&(m.rg[2]|0)>p.rg){p.rg=m.rg[2]|0;if(ph==='attente'&&m.rg[0]>=0&&m.rg[0]<3)regle(m.rg[0]|0,m.rg[1]|0)}
  if(m.k===G.idM&&Array.isArray(m.r)&&(ph==='ecrit'||ph==='ramasse'))p.rep=m.r.slice(0,G.cats.length).map(x=>String(x||'').replace(/[\u0000-\u001f]/g,'').slice(0,40));
  if(m.st===G.idM&&ph==='ecrit'&&!G.stop&&remplies(p)===G.cats.length){G.stop=p.n;phase('ramasse',RAMASSE);SONS.stop();return}
  if(ph==='vote'&&m.cv===G.cle){p.cv=m.cv;p.non=Array.isArray(m.no)?m.no.filter(x=>typeof x==='string').slice(0,NMAX):[];p.aime=typeof m.co==='string'?m.co:''}
  if(m.s===G.cle&&p.suivant!==G.cle){p.suivant=G.cle;change=true;if(ph==='fin'){accueil();commence();return}}
  if(change||T-p.envoye>.9)envoie(p)}
const remplies=p=>G.cats.filter((c,i)=>BAC.initiale(p.rep[i],G.lettre)).length;
function regle(i,v){R[i]=clamp(v,0,2);ls(['ba_theme','ba_temps','ba_manches'][i],R[i]);majBarre();diffuse()}
/* ---------- ce que voit un téléphone ---------- */
function envoie(p){if(!p.cl||!p.cl.connected)return;const T=p.envoye=now(),m={ph,cle:G.cle,n:p.n,co:p.c,su:p.suivant===G.cle?1:0,r:duree?+Math.max(0,duree-(T-t0)).toFixed(1):0},P=presents();
  if(ph==='attente'){m.np=P.length;m.rg=R;m.cd=G.depart?Math.max(1,Math.ceil(G.depart-T)):0;m.L=P.map(q=>[q.n,q.c])}
  else if(ph==='tirage'){m.m=G.manche;m.tot=G.total;m.x2=G.fois>1?1:0}
  else if(ph==='ecrit'||ph==='ramasse'){m.k=G.idM;m.l=G.lettre;m.cats=G.cats.map(c=>c.n);m.m=G.manche;m.tot=G.total;m.stop=G.stop||''}
  else if(ph==='vote'||ph==='verdict'){m.l=G.lettre;m.cat=G.cats[G.cat].n;m.i=G.cat+1;m.nc=G.cats.length;m.rire=G.cats[G.cat].rire?1:0;m.L=G.tour.map(x=>[x.id,nomDe(x),x.c,x.t,x.etat,ph==='verdict'?x.pts:0,ph==='verdict'&&x.drole?1:0,x.bon?1:0])}
  else if(ph==='notes'||ph==='fin'){const L=classement();m.L=L.map(q=>[q.id,q.n,q.c,q.pts,q.gain]);m.m=G.manche;m.tot=G.total;if(ph==='fin'){m.gage=G.dernier===p?1:0}}
  p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const diffuse=()=>{for(const p of J.values())envoie(p)};
const nomDe=x=>{const p=J.get(x.id);return p?p.n:x.n};
const classement=()=>tous().sort((a,b)=>b.pts-a.pts||a.n.localeCompare(b.n));
/* ---------- déroulé ---------- */
function phase(n,d=0){ph=n;t0=now();duree=d;G.cle++;affiche(true);diffuse()}
function commence(){if(!presents().length)return;G.depart=now()+COMPTE;SONS.bien();diffuse()}
function partie(){G.depart=0;for(const p of tous()){if(!la(p))J.delete(p.id);p.pts=0;p.gain=0;p.coeurs=0}G.manche=0;G.total=MANCHES[R[2]];G.vues=[];G.lettres=[];G.deja.clear();G.perle=null;manche()}
function manche(){G.manche++;G.fois=G.manche===G.total?2:1;G.stop=null;G.copies=[];G.cat=0;G.idM=1+(Math.random()*1e9|0);for(const p of J.values()){p.rep=[];p.gain=0}
  if(G.vues.length>=BAC.LETTRES.length)G.vues=[];G.lettre=hasard([...BAC.LETTRES].filter(l=>!G.vues.includes(l)));G.vues.push(G.lettre);G.lettres.push(G.lettre);G.cats=choisit(G.lettre);SONS.craie();phase('tirage',TIRAGE)}
/* six catégories jouables avec cette lettre, sans répéter celles des manches d'avant tant qu'il en reste */
function choisit(l){const[,nc,ns]=THEMES[R[0]],prend=(L,n)=>{const M=melange(L);M.sort((a,b)=>G.deja.has(a.n)-G.deja.has(b.n));return M.slice(0,n)};
  const jouables=CATS.classique.filter(c=>c.d&&BAC.combien(c.d,l)>=4),libres=CATS.classique.filter(c=>!c.d),nl=nc>=6?2:nc>=4?1:0,A=[...prend(jouables,nc-nl),...prend(libres,nl),...prend(CATS.soiree,ns)];
  for(const c of A)G.deja.add(c.n);return A}
function corrige(){G.eleves=tous().filter(p=>la(p)||p.rep.some(Boolean)).map(p=>({id:p.id,n:p.n,c:p.c,rep:p.rep}));tourVote()}
function tourVote(){const c=G.cats[G.cat];G.tour=G.eleves.map(e=>({...BAC.juge(e.rep[G.cat],G.lettre,c),id:e.id,n:e.n,c:e.c})).sort((a,b)=>(a.etat==='vide')-(b.etat==='vide'));for(const x of G.tour){x.bon=x.etat==='ok'||x.etat==='vote';x.sur=x.etat==='ok'}
  for(const p of J.values()){p.non=[];p.aime='';p.cv=0}const n=G.tour.filter(x=>x.t).length,v=presents().length>1&&G.tour.some(x=>x.etat==='vote');
  SONS.tac();if(!n){juge();return}phase('vote',v?Math.min(30,9+1.6*n):Math.min(14,4.5+.7*n))}
function juge(){const votants=presents();for(const x of G.tour){const A=votants.filter(p=>p.id!==x.id);x.nonN=A.filter(p=>p.non.includes(x.id)).length;x.coeurs=A.filter(p=>p.aime===x.id).length;if(x.etat==='vote'&&BAC.refuse(x.nonN,A.length)){x.bon=false;x.etat='refus'}}
  BAC.points(G.tour,G.eleves.length,G.fois);
  for(const x of G.tour){const p=J.get(x.id);if(p){p.pts+=x.pts;p.gain+=x.pts;p.coeurs+=x.coeurs}if(x.drole&&(!G.perle||x.coeurs>G.perle.coeurs))G.perle={t:x.t,n:x.n,cat:G.cats[G.cat].n,coeurs:x.coeurs}}
  if(G.tour.some(x=>x.bon))SONS.bien();else SONS.craie();phase('verdict',VERDICT)}
function apres(){if(++G.cat<G.cats.length)tourVote();else if(G.manche<G.total){SONS.notes();phase('notes',NOTES)}else fin()}
function fin(){const L=classement().filter(la);G.dernier=L.length>1&&L[L.length-1].pts<L[0].pts?L[L.length-1]:null;G.gage=hasard(GAGES);G.gageL=hasard(G.lettres);SONS.fin();phase('fin',FIN)}
function accueil(){G.depart=0;for(const p of tous())if(!la(p))J.delete(p.id);phase('attente')}
/* passer à la suite : bouton « Suivant » de tous, flèche droite, ou temps écoulé */
function suite(){if(ph==='attente'){if(G.depart)partie();else commence()}else if(ph==='tirage')ecriture();else if(ph==='ecrit'){phase('ramasse',RAMASSE);SONS.cloche()}else if(ph==='ramasse')corrige();else if(ph==='vote')juge();else if(ph==='verdict')apres();else if(ph==='notes')manche();else if(ph==='fin'){accueil();commence()}}
function ecriture(){SONS.cloche(4);phase('ecrit',TEMPS[R[1]])}
let tic=0,vide=0;
function tick(){const T=now(),r=duree-(T-t0),P=presents();
  if(ph==='attente'){for(const p of tous())if(!la(p)){J.delete(p.id)}if(G.depart){const s=Math.ceil(G.depart-T);if(s!==tic){tic=s;SONS.tic(true);diffuse()}if(T>=G.depart){if(J.size)partie();else G.depart=0}}}
  else{if(P.length)vide=T;else if(T-vide>60){accueil();return}
    const s=Math.ceil(r);if(ph==='tirage'&&(T*9|0)!==tic){tic=T*9|0;SONS.tac()}else if(ph==='ecrit'&&s<=10&&s>0&&s!==tic){tic=s;SONS.tic(s<=5)}
    const lus=P.length&&P.every(p=>p.suivant===G.cle)&&T-t0>.6;
    if(r<=0||lus&&(ph==='vote'||ph==='notes')){if(ph==='fin')accueil();else suite()}}
  affiche()}
/* ---------- affichage ---------- */
const eleve=p=>'<i class="pastille" style="background:'+teinte(p)+'"></i>';
const verb={vide:'rien',lettre:'mauvaise lettre',refus:'refusé'};
function vue(){const P=tous();
  if(ph==='attente'){const L=P;return['<h1>Le petit bac</h1><div class="corps"><div class="papier"><b>Scanne pour entrer en classe</b><canvas id="qr"></canvas><b>'+(relaisOk<0?'Connexion au relais…':'Code '+code)+'</b></div><div class="classe">'+
      (L.length?'<h2>'+(L.length>1?L.length+' élèves':'1 élève')+'</h2><div class="noms">'+L.map(p=>'<div>'+eleve(p)+'<span>'+esc(p.n)+'</span></div>').join('')+'</div>':'')+
      (L.length<7?'<p class="regle">Une lettre, six catégories. Le premier qui a rempli sa copie touche STOP. Mot unique : 10 points. Même mot qu’un autre : 5.</p>':'')+
      '<div class="regl"><span>'+R.map((v,i)=>LISTES[i][v]).join('</span><span>')+'</span></div><p class="regle" id="dep" style="color:var(--jaune)"></p></div></div>',J.size?'Touchez « On commence »':'Scanne pour jouer']}
  if(ph==='tirage')return['<h2>Manche '+G.manche+' sur '+G.total+(G.fois>1?' : les points comptent double !':'')+'</h2><div class="tirage"><div class="lettre" id="tir"></div></div><p class="sous">Prends ton téléphone, ta copie arrive</p>','Prends ton téléphone'];
  if(ph==='ecrit'||ph==='ramasse')return['<div class="corps"><div class="gauche"><p class="sous">Manche '+G.manche+' sur '+G.total+(G.fois>1?' · double':'')+'</p><div class="lettre pose">'+G.lettre+'</div><div class="temps" id="tps"></div></div><div class="liste">'+G.cats.map(c=>'<div>'+esc(c.n)+'</div>').join('')+'</div></div>'+(ph==='ramasse'?'<h1 class="pose" style="color:var(--rose)">'+(G.stop?'STOP de '+esc(G.stop)+' !':'Crayons levés !')+'</h1>':'<div class="eleves" id="elv"></div>'),ph==='ramasse'?'STOP !':'Lettre '+G.lettre];
  if(ph==='vote'||ph==='verdict'){const v=ph==='verdict',n=G.tour.length,z=n>8?4.4:n>4?5.4:7.4,libre=G.tour.some(x=>x.etat==='vote'),c=G.cats[G.cat];
    return['<p class="sous">Lettre '+G.lettre+' · correction '+(G.cat+1)+' sur '+G.cats.length+'</p><h2>'+esc(c.n)+'</h2><div class="copies'+(n<5?' peu':'')+(v?' verdict':'')+'">'+G.tour.map(x=>{const p=J.get(x.id)||x,long=x.t.length>22;return'<div class="copie'+(x.etat==='vide'?' vide':!x.bon&&(v||x.etat==='lettre')?' non':'')+(v&&x.drole?' drole':'')+'" style="--z:calc('+(long?z*.74:z)+'*var(--u))"><small>'+eleve(p)+esc(p.n)+'</small><b>'+(x.t?esc(x.t):'…')+'</b><em>'+(v?(x.bon?'+'+x.pts+(x.drole?'<small>la plus drôle</small>':x.double?'<small>en double</small>':x.pts===15*G.fois?'<small>seul à trouver</small>':''):'0<small>'+(verb[x.etat]||'')+'</small>'):x.etat==='ok'?'✓':x.etat==='vote'?'?':x.t?'✗':'')+'</em></div>'}).join('')+'</div><p class="sous" id="aide">'+(v?'':libre&&presents().length>1?'Sur vos téléphones : refusez ce qui ne va pas'+(c.rire?', un cœur pour la plus drôle':'')+', puis « Suivant »':'« Suivant » sur vos téléphones pour continuer')+'</p>',c.n]}
  if(ph==='notes'||ph==='fin'){const L=classement(),f=ph==='fin',n=L.length,place=f?46:62,deux=n>6,rg=deux?Math.ceil(n/2):n,z=Math.min(deux?4.9:7,place/rg/1.35),g=G.gage;
    return['<h1>'+(f?(n>1&&L[0].pts>L[1].pts?esc(L[0].n)+' a son bac !':n>1?'Égalité en tête !':'Copie rendue !'):'Le carnet de notes')+'</h1><div class="notes'+(deux?' deux':'')+'" style="--rg:'+rg+';--z:calc('+z.toFixed(2)+'*var(--u))">'+L.map(p=>'<div><span>'+(1+L.filter(q=>q.pts>p.pts).length)+'</span><span class="nom">'+eleve(p)+esc(p.n)+'</span><i>'+(f?'':'+'+p.gain)+'</i><b>'+p.pts+'</b></div>').join('')+'</div>'+
      (f&&G.perle?'<p class="perle">La perle : « '+esc(G.perle.t)+' » de '+esc(G.perle.n)+' ('+esc(G.perle.cat)+')</p>':'')+
      (f&&G.dernier?'<div class="gage"><span>'+g[0]+'</span><p>'+esc(g[1].replace('{n}',G.dernier.n).replace('{l}',G.gageL))+'</p></div>':'')+'<p class="sous">'+(f?'Touchez « Rejouer » pour une nouvelle partie':'« Suivant » sur vos téléphones pour la manche '+(G.manche+1)+(G.manche+1===G.total?', points doublés':''))+'</p>',f?(G.dernier?'Gage pour '+G.dernier.n:'Bravo !'):'Les notes']}
  return['','']}
let dit='',cleVue=0;const met=(id,t)=>{const e=$(id);if(e&&e.textContent!==t)e.textContent=t};
function affiche(){const[h,r]=vue(),T=now();if(h!==dit){dit=h;const s=$('scene');s.innerHTML=h;met('rappel',r);if(cleVue!==G.cle&&ph!=='verdict'&&ph!=='ramasse'){s.classList.remove('entre');void s.offsetWidth;s.classList.add('entre')}cleVue=G.cle;$('grain').hidden=ph==='attente';if($('qr'))peintQr($('qr'))}
  if(ph==='attente')met('dep',G.depart?'On commence dans '+Math.max(1,Math.ceil(G.depart-T))+'…':J.size?'Tout le monde est là ? Touchez « On commence »':'');
  if(ph==='tirage'){const e=$('tir'),fin=T-t0>TIRAGE-1.3;met('tir',fin?G.lettre:BAC.LETTRES[(T*13|0)*7%BAC.LETTRES.length]);if(fin&&!e.classList.contains('pose')){e.classList.add('pose');SONS.craie()}}
  if(ph==='ecrit'||ph==='ramasse'){const s=ph==='ecrit'?Math.max(0,Math.ceil(duree-(T-t0))):0;met('tps',String(s));$('tps').classList.toggle('court',s<=10);const e=presents().map(p=>{const n=remplies(p);return'<span>'+eleve(p)+esc(p.n)+' <i>'+n+'/'+G.cats.length+'</i></span>'}).join('');if($('elv')&&$('elv').dataset.v!==e){$('elv').dataset.v=e;$('elv').innerHTML=e}}}
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function peintQr(cv){const q=qrcode(0,'M');q.addData(lienManette());q.make();const n=q.getModuleCount(),k=8;cv.width=cv.height=n*k;const x=cv.getContext('2d');x.fillStyle='#16233a';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k)}
/* le tableau : ardoise frottée à l'éponge, cadre en bois, rebord et ses craies. Dessiné une fois par taille d'image. */
function decor(){const W=innerWidth,H=innerHeight,u=Math.min(H/100,W/142);document.documentElement.style.setProperty('--u',u+'px');const cv=$('fond'),x=cv.getContext('2d'),d=Math.min(2,devicePixelRatio||1);cv.width=W*d;cv.height=H*d;x.scale(d,d);
  let s=7;const al=()=>(s=(s*16807)%2147483647)/2147483647,b=3*u,bas=5.6*u;
  const g=x.createRadialGradient(W*.42,H*.38,H*.1,W/2,H/2,Math.hypot(W,H)*.6);g.addColorStop(0,'#33493f');g.addColorStop(.6,'#263a32');g.addColorStop(1,'#192822');x.fillStyle=g;x.fillRect(0,0,W,H);
  /* traces d'éponge : longs passages courbes, très pâles */
  x.lineCap='round';for(let i=0;i<46;i++){const X=al()*W,Y=al()*H,l=(20+al()*50)*u;x.strokeStyle='rgba(226,236,226,'+(.006+al()*.016)+')';x.lineWidth=(5+al()*9)*u;x.beginPath();x.moveTo(X-l/2,Y);x.quadraticCurveTo(X,Y+(al()-.5)*26*u,X+l/2,Y+(al()-.5)*14*u);x.stroke()}
  for(let i=0;i<W*H/260;i++){x.fillStyle='rgba(235,240,230,'+al()*.07+')';x.fillRect(al()*W,al()*H,1+al(),1)}
  /* le cadre */
  const bois=(X,Y,w,h)=>{const hz=w>h,q=hz?x.createLinearGradient(0,Y,0,Y+h):x.createLinearGradient(X,0,X+w,0);q.addColorStop(0,'#a87440');q.addColorStop(.25,'#8d5d30');q.addColorStop(.8,'#6e4522');q.addColorStop(1,'#4a2d14');x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();x.fillStyle=q;x.fillRect(X,Y,w,h);for(let i=0;i<(hz?h:w)*1.1;i++){x.strokeStyle='rgba('+(al()<.5?'40,20,6,':'214,160,100,')+al()*.2+')';x.lineWidth=.5+al();const o=al()*(hz?h:w),v=(al()-.5)*b*.5;x.beginPath();if(hz){x.moveTo(X,Y+o);x.bezierCurveTo(X+w*.3,Y+o+v,X+w*.7,Y+o-v,X+w,Y+o)}else{x.moveTo(X+o,Y);x.bezierCurveTo(X+o+v,Y+h*.3,X+o-v,Y+h*.7,X+o,Y+h)}x.stroke()}x.restore()};
  x.save();x.shadowColor='rgba(0,0,0,.65)';x.shadowBlur=2.4*u;x.fillStyle='#5a3819';for(const r of[[0,0,W,b],[0,0,b,H],[W-b,0,b,H],[0,H-bas,W,bas]])x.fillRect(...r);x.restore();
  bois(0,0,b,H);bois(W-b,0,b,H);bois(0,0,W,b);bois(0,H-bas,W,bas);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,H-bas*.36,W,.3*u);
  /* sur le rebord : craies et brosse */
  const pose=(X,l,h,c0,c1)=>{const Y=H-bas*.42-h;x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=u*.6;x.shadowOffsetY=u*.25;const q=x.createLinearGradient(0,Y,0,Y+h);q.addColorStop(0,c0);q.addColorStop(1,c1);x.fillStyle=q;x.beginPath();x.roundRect(X,Y,l,h,h*.3);x.fill();x.restore()};
  [['#ffffff','#c9c6ba',.07,8],['#ffe58c','#c9a840',.135,5.5],['#ffb3c0','#c76a7a',.18,6.8],['#b5deff','#6b9cc4',.235,4.4],['#ffffff','#c9c6ba',.9,5]].forEach(([a,c,f,l])=>pose(W*f,l*u,1.5*u,a,c));
  pose(W*.8,11*u,1.5*u,'#e9e4d4','#9a9484');{const Y=H-bas*.42-3.6*u;const q=x.createLinearGradient(0,Y,0,Y+2.2*u);q.addColorStop(0,'#c98f52');q.addColorStop(1,'#7e5228');x.fillStyle=q;x.beginPath();x.roundRect(W*.8,Y,11*u,2.2*u,.6*u);x.fill()}
  /* le grain : de petits manques, par-dessus l'écriture, pour que tout ait l'air tracé à la craie */
  const gr=$('grain'),y=gr.getContext('2d');gr.width=W;gr.height=H;y.beginPath();y.rect(b,b,W-2*b,H-b-bas);y.clip();for(let i=0;i<W*H/38;i++){y.fillStyle='rgba(38,58,50,'+al()*.55+')';y.fillRect(al()*W,al()*H,1+al()*.8,1+al()*.6)}}
addEventListener('resize',()=>{decor();dit='';affiche()});
/* ---------- branchements ---------- */
const clients=[];function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;dit=''}}))})}
const majBarre=()=>['bTheme','bTemps','bManches'].forEach((b,i)=>$(b).textContent=['Thème : ','Temps : ',''][i]+LISTES[i][R[i]]);majBarre();
['bTheme','bTemps','bManches'].forEach((b,i)=>$(b).onclick=()=>regle(i,(R[i]+1)%3));
$('plein').onclick=()=>{SONS.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('nouveau').onclick=()=>{code=gen();ls('ba_code',code);J.clear();accueil();relais()};
/* flèche droite : la suite (touche commune à Geogame ; lib/app.js s'en charge quand il connaît GEOGAME) */
const nomSuite=()=>ph==='attente'?'Lancer la partie':ph==='fin'?'Rejouer':'Passer';
if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>J.size>0,suite,nom:nomSuite});else addEventListener('keydown',e=>{if(e.key==='ArrowRight'&&!window.GEOGAME&&J.size&&!document.getElementById('imsol')){e.preventDefault();suite()}});
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
decor();relais();setInterval(tick,100);affiche();
window.__ecran={J,G,R,suite,phase,partie,fin,regle,recoit,classement,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},avance(s){t0-=s;if(G.depart)G.depart-=s}};
}
