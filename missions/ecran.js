/* Le mur des missions secrètes : ce fichier relie les morceaux. Règles dans moteur.js, textes dans listes.js, tableau à volets dans tableau.js.

   Un seul écran tient la soirée (le « chef ») : il connaît les agents et leurs missions, et répond aux téléphones.
   Les autres recopient : ouverts avec #suit=CODE (réglages, « Ouvrir sur un autre écran »), ils reçoivent le tableau tout composé
   et ne savent rien de secret. Deux fenêtres sur le même appareil : la seconde recopie toute seule.

   Sujets (jeuxausol-missions-v1/<code>) : /j/<id> téléphone présent, /a/<id> demande d'un téléphone, /r/<id> réponse à ce téléphone
   seulement (sa mission, chiffrée avec la clé de la soirée quand le téléphone l'a), /e l'état pour tous, /l agents, classement, nouvelles.

   Dans la page « ensemble » (plusieurs applis dans des cadres) : l'écran continue de répondre quand il est caché, se fige à
   {geogame:'cache'}, et demande à passer devant avec {geogame:'regarde'} pour une promotion ou une opération générale.

   La maison réagit : chaque annonce part aussi vers les autres écrans de la soirée, qui la montrent et la disent aux lampes (protocole en tête de
   ensemble/missions.js). Sans eux, c'est cet écran qui parle aux lampes. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}},
  ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){return null}},
  now=()=>Date.now(),LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join(''),CODE=/^[A-Z]{4}$/,COLS=TABLEAU.COLS,
  el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},pl=(n,m)=>n+' '+m+(n>1?'s':''),CADRE=window.parent!==window;
const PAGE=14,      // secondes par page quand il ne se passe rien
  DUREES={ok:17,grille:16,niveau:18,contact:20,agent:9};

/* ---------- comment cette page a été ouverte ---------- */
{const h=new URLSearchParams(location.hash.slice(1)),s=(h.get('suit')||'').toUpperCase();if(CODE.test(s))ss('mi_suit',s);
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);addEventListener('hashchange',()=>location.reload())}
if(new URLSearchParams(location.search).has('appli'))ss('jb_appli','1');
let suit=ss('mi_suit')||'';if(!CODE.test(suit))suit='';
let code=suit||ls('mi_code');if(!CODE.test(code||'')){code=gen();ls('mi_code',code)}
const MOI=Math.random().toString(36).slice(2,10);let role=suit?'copie':'chef',double=false;
/* une autre fenêtre de cet appareil tient déjà la soirée : celle-ci recopie, et prend la suite si l'autre se ferme */
const tenu=()=>{try{const c=JSON.parse(ls('mi_chef')||'null');return!!c&&c.id!==MOI&&now()-c.t<5000}catch(e){return false}};
if(role==='chef'&&tenu()){role='copie';double=true}
if(role==='chef'){const bat=()=>ls('mi_chef',JSON.stringify({id:MOI,t:now()}));bat();setInterval(bat,2000);addEventListener('pagehide',()=>{try{if(JSON.parse(ls('mi_chef')).id===MOI)ls('mi_chef',null)}catch(e){}})}
else if(double)setInterval(()=>{if(!tenu())location.reload()},3000);
if(role==='copie'&&window.APPLIS)APPLIS.copie=true;
const AG=role==='chef'?creeAgence({lit:k=>ls(k),ecrit:(k,v)=>ls(k,v)}):null;
let E={n:0,tot:0,niv:0,nn:LISTES.NIVEAUX[0],s0:0,s1:6,ns:LISTES.NIVEAUX[1]},Li={ag:[],cl:[],jr:[]},vuE=0,relaisOk=-1,coffre=null;
if(window.APPLIS)APPLIS.coffre('missions').then(c=>{coffre=c});

/* ---------- composer une page du tableau ---------- */
const maju=t=>String(t).toUpperCase().replace(/[’‘`]/g,"'").replace(/…/g,'...').replace(/[–—]/g,'-');
function coupe(t,l=COLS){const o=[];let c='';for(let m of maju(t).replace(/« /g,'«\u00a0').replace(/ »/g,'\u00a0»').replace(/ ([!?:;])/g,'\u00a0$1').split(/[ \n\t]+/)){
    while([...m].length>l){if(c){o.push(c);c=''}o.push([...m].slice(0,l).join(''));m=[...m].slice(l).join('')}
    if(!c)c=m;else if([...c].length+1+[...m].length<=l)c+=' '+m;else{o.push(c);c=m}}
  if(c)o.push(c);return o.map(x=>x.replace(/\u00a0/g,' '))}
const centre=t=>' '.repeat(Math.max(0,(COLS-[...t].length)>>1))+t;
/* titre en haut, corps centré dans la hauteur, une ligne en bas. Une ligne du corps : texte (crème), ou [texte, encre] */
function page(titre,ct,corps,bas,cb='j'){const L=Array.from({length:7},()=>['','c']),place=bas?5:6,C=corps.slice(0,place);L[0]=[centre(maju(titre)),ct];
  const d=1+Math.max(0,(place-C.length)>>1);C.forEach((l,i)=>{const[t,e]=Array.isArray(l)?l:[l,'c'];L[d+i]=[centre(maju(t)),e]});if(bas)L[6]=[centre(maju(bas)),cb];return L}
const gains=e=>'+'+e+' ★ pour l’agence',jaune=T=>T.map(t=>[t,'j']);

const PAGES={
  recrute:()=>E.n<3||tour%3===0?page('Missions secrètes','j',['Devenez agent secret','','Scannez le code','Recevez votre mission'],'Et ne dites rien'):null,
  principe:()=>E.n<2?page('Comment jouer','j',coupe('Chacun reçoit un défi discret sur son téléphone. Ce tableau annonce les réussites sans dire qui.')):null,
  nouvelles(){const J=Li.jr.slice(-3).reverse();if(!J.length)return null;const L=[[centre('DERNIÈRES NOUVELLES'),'j']];
    for(const[,x,e]of J){const l=coupe(x+(e?' +'+e+'\u00a0★':''),COLS-2);if(L.length+l.length>7)break;l.forEach((t,i)=>L.push([(i?'  ':'▸ ')+t,i?'c':'j'+'c'.repeat(COLS)]))}
    while(L.length<7)L.push(['','c']);return L},
  avis(){const i=AG&&AG.indice();return i?page('Avis à la population','r',coupe(i),'Restez sur vos gardes'):null},
  classement(){const C=Li.cl.filter(c=>c[1]>0).slice(0,5);if(C.length<2)return null;const L=[[centre(E.fin===2?'MEILLEURS AGENTS':'AGENTS LES MIEUX NOTÉS'),'j']];
    C.forEach((c,i)=>L.push([' '+(i+1)+' '+maju(c[2]||c[0]).slice(0,13).padEnd(14)+'★'+String(c[1]).padStart(3),' g '+'c'.repeat(14)+'jjjj']));while(L.length<7)L.push(['','c']);return L},
  calme(){if(E.n<2)return null;const[a,b]=LISTES.CALME[(tour*3+calme++)%LISTES.CALME.length];return page('Message de l’agence','g',[...coupe(a.replace('{n}',E.n)),'',...jaune(coupe(b))])},
  agence(){if(!E.n)return null;const k=E.s1?Math.max(0,Math.min(16,Math.round(16*(E.tot-E.s0)/Math.max(1,E.s1-E.s0)))):16;
    return page(E.nn,'j',[E.tot+' ★ gagnées ensemble',['█'.repeat(k)+'░'.repeat(16-k),'j'],...(E.s1?['Encore '+Math.max(1,E.s1-E.tot)+' ★ pour être',[E.ns,'j']]:['Grade maximum',['Vous êtes des légendes','j']])])},
  /* des agents n'ont pas encore ouvert leur chemise */
  lire(){const n=AG?AG.nonLus():0;return n?page('Message de l’agence','g',[...coupe(n>1?n+' agents n’ont pas lu leur mission':'Un agent n’a pas lu sa mission'),'',['Et si c’était toi ?','j']],'Regarde ton téléphone'):null},
  regle:()=>E.n>=2?page('Un agent louche ?','j',coupe('Dites tout haut ce qu’il essaie de faire'),'Il sera démasqué'):null};
const ORDRE=['recrute','nouvelles','avis','lire','classement','calme','agence','regle','principe'];let tour=0,calme=0,iPage=0;

/* une annonce : ce qui vient d'arriver */
function annonce(d){let tb,st='fete',son=d.ty,regarde=0;
  if(d.ty==='ok')tb=page('★ Mission accomplie ★','j',coupe(d.x),gains(d.e)),son='reussi';
  else if(d.ty==='grille'){tb=page('Agent démasqué','r',[...coupe(d.x),'','Sa mission :',[d.s,'j']]);st='grille'}
  else if(d.ty==='niveau'){tb=page('Promotion !','j',['Votre agence devient',...jaune(coupe(d.nom))],d.tot+' ★ gagnées ensemble');regarde=18}
  else if(d.ty==='contact')tb=page('Contact établi','j',[...coupe(d.x),'',...coupe('« '+LISTES.CONTACTS[d.i][0]+' »').map(t=>[t,'g'])],gains(d.e)),son='reussi';
  else if(d.ty==='agent'){const i=file.findIndex(a=>a.ty==='agent');if(i>=0)file.splice(i,1);if(file.length>2)return;tb=page('Nouvel agent','j',coupe('Un nouvel agent est parmi vous'),pl(AG.agents.length,'agent')+' en mission');st=''}
  else return;file.push({ty:d.ty,tb,st,son,regarde,e:d.e||0,d:DUREES[d.ty]});if(file.length>8)file.shift()}
const mmss=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function pageOp(O){const s=E.op?E.op.s:0;
  if(O.ph==='annonce')return[s>10?page('Opération générale','r',['Agents, vos ordres','sont sur vos','téléphones'],'Signal dans '+mmss(s)):page('Opération générale','r',['Agents, tenez-vous','prêts'],'Signal dans '+mmss(s)),'veille'];
  if(O.ph==='signal'){const L=Array.from({length:7},()=>['','r']);L[1]=[centre('OPÉRATION GÉNÉRALE'),'r'];L[3]=[centre('MAINTENANT !'),'r'];L[5]=[centre('AGENTS, À VOUS'),'r'];return[L,'alerte']}
  return[page('Opération terminée','j',[...coupe('Il fallait '+AG.faitOp()),'',O.nb?pl(O.nb,'agent')+' dans le coup':'Personne n’a lu l’ordre…'],O.nb?gains(O.nb):''),'fete']}
function pageFin(F){const a=F.a,st=a?a.e||a.ok?'★ '+a.e+' · '+pl(a.ok,'mission'):'Agent très discret':'';
  switch(F.ph){case'intro':return page('Le grand dévoilement','j',coupe('Qui se cache derrière chaque nom de code ?'),'Regardez bien');
    case'q':return page('N° '+F.rg,'g',['Qui est',['l’agent '+a.nom,'j'],'?'],st,'c');
    case'r':return page('N° '+F.rg,'g',['L’agent '+a.nom,'c’est',[a.n,'j']],st,'c');
    case'meilleur':return page('Meilleur agent','j',[[a.n,'j'],'alias '+a.nom,'',pl(a.ok,'mission')+' réussie'+(a.ok>1?'s':'')],'★ '+a.e+' · Bravo !');
    case'pigeon':return page('Pigeon de la soirée','j',[[a.n,'j'],'piégé '+a.pg+' fois'],'Sans rancune');
    case'detective':return page('Meilleur détective','j',[[a.n,'j'],pl(a.dm,'agent')+' démasqué'+(a.dm>1?'s':'')],'Rien ne lui échappe');
    default:return page(E.nn,'j',[E.tot+' ★ gagnées','ensemble','',['Merci, agents','j']])}}

/* ---------- ce que montre le mur, seconde après seconde ---------- */
const file=[];let cour=null,tb=null,st='',sn=[0,''],derE=0,derTb='';
function son(n){if(!n)return;sn=[sn[0]+1,n];SONS.joue(n)}
function pose(t,s){tb=t;st=s||'';const k=JSON.stringify(t)+st;if(k===derTb)return;derTb=k;TABLEAU.montre(t);document.body.dataset.st=st;$('lecture').textContent=TABLEAU.lu;publieE(true)}
/* ---------- la maison réagit : les lampes, et une bande en haut des autres écrans ---------- */
/* des houles, jamais un clignotement : fondus d'une demi-seconde au moins, moins d'un aller-retour par seconde */
const OR='#ffc640',FEU='#ff4a1f',LAMPES={ok:[{c:OR,l:1,f:.5,d:.6},{c:OR,l:.4,f:.7,d:.2},{c:'#ffe2a0',l:1,f:.6,d:1}],contact:[{c:'#35d6c0',l:1,f:.6,d:.7},{c:OR,l:.5,f:.7,d:.2},{c:OR,l:1,f:.6,d:1}],
    grille:[{c:FEU,l:.95,f:.5,d:.8},{c:FEU,l:.3,f:.9,d:.4},{c:FEU,l:.8,f:.8,d:.8}],niveau:[{c:OR,l:1,f:.5,d:.7},{c:'#ff5f9e',l:.95,f:.7,d:.6},{c:'#3cc8ff',l:.95,f:.7,d:.6},{c:'#5dff8a',l:.95,f:.7,d:.6},{c:'#fff0c8',l:1,f:.7,d:1.4}],
    op:[{c:FEU,l:.3,f:1,d:1},{c:FEU,l:.8,f:1.2,d:1}],signal:[{c:'#ffffff',l:1,f:.4,d:.9},{c:FEU,l:1,f:.7,d:2}],fin:[{c:'#8fa8ff',l:.12,f:1.5,d:2.5},{c:'#c9d6ff',l:.7,f:1.5,d:1}]};
let maisonVue={t:0,jeu:0,lu:0},cMaison=null,nM=0;if(role==='chef'&&window.APPLIS)APPLIS.coffre('maison').then(c=>{cMaison=c});
const SUJM=window.APPLIS&&APPLIS.soiree?'jeuxausol-soiree-v1/'+APPLIS.soiree:'',maisonLa=()=>now()-maisonVue.t<14e3,jeuEnCours=()=>maisonLa()&&!!maisonVue.jeu,lampesIci=()=>!!(window.LUM&&LUM.vivant);
async function maison(ty,lignes,e){if(role!=='chef')return;const lu=AG.REG.lam?LAMPES[ty]:null,ec=AG.REG.ecr?1:0;
  if(lu&&lampesIci()&&!(maisonLa()&&maisonVue.lu)&&!jeuEnCours())LUM.signe(lu);
  if(!SUJM||!cMaison||!(lu||ec))return;const x=await cMaison.ecrit({k:MOI+(++nM),ty,tb:ec?lignes.filter(l=>l[0].trim()):[],...(lu?{lu}:{}),ec,e:e||0}),s=JSON.stringify({mi:1,x});for(const c of clients)if(c.connected)c.publish(SUJM+'/f/mission',s,{qos:0})}
async function entendMaison(t,p){if(t!==SUJM+'/a/maison'||!cMaison||p.length>1500)return;try{const o=await cMaison.lit(JSON.parse(p.toString()).x);if(o)maisonVue={t:now(),jeu:o.jeu?1:0,lu:o.lu?1:0}}catch(e){}}
function devant(s,urgent){if(CADRE)try{parent.postMessage({geogame:'regarde',s,urgent:urgent?1:0,j:'missions/'},location.origin)}catch(e){}}
function programme(){const T=now();E={...AG.publique(),np:presents()};const O=AG.S.op,F=AG.etapeFin();
  if(O){cour=null;return pose(...pageOp(O))}if(F){cour=null;return pose(pageFin(F),F.ph==='meilleur'?'fete':'scene')}
  /* une annonce n'attend pas la fin d'une page de veille, seulement que ses volets se soient posés */
  if(cour&&T<(cour.veille&&file.length?cour.debut+3000:cour.fin))return;
  if(file.length){const a=file.shift();cour={fin:T+a.d*1000};pose(a.tb,a.st);son(a.son);maison(a.ty,a.tb,a.e);if(a.regarde)devant(a.regarde);return}
  for(let i=0;i<ORDRE.length;i++){const k=ORDRE[iPage++%ORDRE.length];if(iPage%ORDRE.length===0)tour++;const p=PAGES[k]();if(p){cour={fin:T+PAGE*1000,debut:T,veille:1};return pose(p,'')}}}

/* ---------- relais ---------- */
const clients=[],J=new Map(),envoye=new Map(),presents=()=>{const T=now();let n=0;for(const t of J.values())if(T-t.vu<14000)n++;return n};
const publie=(g,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+g,s,{qos:0})};
function publieE(force){if(role!=='chef')return;const T=now();if(!force&&T-derE<1900)return;derE=T;publie('/e',{...E,tb,st,sn})}
let tL=0;const publieL=()=>{clearTimeout(tL);tL=setTimeout(()=>{if(role!=='chef')return;Li=AG.liste();publie('/l',Li);peint()},250)};
/* la mission d'un agent ne part que vers lui ; chiffrée, sauf pour un téléphone qui n'a pas la clé de la soirée */
async function envoie(a,rep){const m={...(rep||{}),P:AG.prive(a)},clair=J.get(a.id)?.nc||!coffre;envoye.set(a.id,a.v);publie('/r/'+a.id,clair?m:{x:await coffre.ecrit(m)})}
function recoit(t,m){if(!m||typeof m!=='object')return;const g=t.slice((SUJET+code).length);
  if(role==='copie'){if(g==='/e'&&Array.isArray(m.tb)){const s=E.sn;E=m;vuE=now();if(JSON.stringify(m.tb)+m.st!==derTb){derTb=JSON.stringify(m.tb)+m.st;TABLEAU.montre(m.tb);document.body.dataset.st=m.st||''}
        if(m.sn&&(!s||s[0]!==m.sn[0])&&vuE0)SONS.joue(m.sn[1]);vuE0=1;peint()}else if(g==='/l'&&Array.isArray(m.ag)){Li=m;peint()}return}
  if(typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id)||!/^\/[ja]\//.test(g)||g.slice(3)!==m.id)return;if(J.size>200&&!J.has(m.id))return;
  J.set(m.id,{vu:now(),nc:m.nc?1:0});const a=AG.voit(m.id,m.n,m.c);if(!a)return;
  if(g[1]==='a'&&typeof m.k==='string')envoie(a,{k:m.k,...AG.agit(m.id,m,{np:presents()})});else if(m.v!==a.v)envoie(a)}
let vuE0=0;
function relie(){const S=[SUJET+code+'/j/+',...(role==='chef'?[SUJET+code+'/a/+',...(SUJM?[SUJM+'/a/maison']:[])]:[SUJET+code+'/e',SUJET+code+'/l'])];
  listeRelais().forEach((url,i)=>{const c=brancheRelais(url,S,recoit,e=>{if(e!=='ok')return;if(relaisOk<0||i<relaisOk){relaisOk=i;lien()}if(role==='chef'){publieE(true);publieL()}});clients.push(c);if(role==='chef')c.on('message',entendMaison)})}
if(AG){AG.sur((e,d)=>{if(e==='annonce'||e==='agent'){if(e==='agent')annonce({ty:'agent'});else annonce(d);publieL()}else if(e==='liste'||e==='neuve'){publieL();if(e==='neuve'){file.length=0;cour=null;envoye.clear()}}
    else if(e==='op'){if(d&&d.ph==='annonce'){son('alerte');maison('op',page('Opération générale','r',coupe('Agents, vos ordres sont sur vos téléphones')));devant(AG.D.ANNONCE+AG.D.SIGNAL+AG.D.BILAN,true)}else if(d&&d.ph==='signal'){son('signal');maison('signal',[[centre('OPÉRATION GÉNÉRALE'),'r'],[centre('MAINTENANT !'),'r'],[centre('AGENTS, À VOUS'),'r']])}else if(d&&d.ph==='bilan'){son('reussi');publieL()}}
    else if(e==='fin'){if(d){if(d.ph==='intro'){son('alerte');maison('fin',page('Le grand dévoilement','j',coupe('Rendez-vous devant le tableau des missions')));devant(240,true)}else son(d.ph==='q'?'question':d.ph==='r'?'revele':'niveau')}else publieL()}
    if($('fiche').open)fiche()});
  setInterval(()=>{AG.tic(jeuEnCours());programme();const O=AG.S.op;if(O&&O.ph==='annonce'&&E.op&&E.op.s<=5&&E.op.s>0)SONS.joue('tic');
    const T=now();for(const[id,j]of J){if(T-j.vu>14000)continue;const a=AG.S.A[id];if(a&&envoye.get(id)!==a.v)envoie(a)}publieE();peint()},1000);
  setInterval(publieL,9000)}
else setInterval(()=>{if(now()-vuE>15000){const L=page('Missions secrètes','j',vuE?['Le mur ne répond plus','','Cet écran reprendra','dès qu’il revient']:['On cherche le mur…'],'Code '+code,'g');derTb='';TABLEAU.montre(L,!vuE);document.body.dataset.st=''}peint()},2000);

/* ---------- autour du tableau ---------- */
function qr(cv,u){const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=2,x=cv.getContext('2d');cv.width=cv.height=(n+2*m)*k;x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#16130f';
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect((j+m)*k,(i+m)*k,k,k)}
const ICIURL=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,''),ESSAI=new URLSearchParams(location.search).get('relais');let adresse='';
function lien(){const u=ICIURL()+'m.html'+paramsManette(ESSAI)+(window.APPLIS?APPLIS.ancre(code,relaisOk):'#'+code+'-'+Math.max(0,relaisOk));if(u===adresse)return;adresse=u;qr($('qr'),u)}
let derP='';
function peint(){const d=new Date(),h=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');if($('heure').textContent!==h)$('heure').textContent=h;
  const k=[E.n,E.tot,E.niv,E.s1,E.fin,innerWidth,innerHeight].join();if(k===derP)return;derP=k;const g=$('agGrade');g.textContent=E.nn||'';g.style.fontSize='';if(g.scrollWidth>g.clientWidth)g.style.fontSize=parseFloat(getComputedStyle(g).fontSize)*g.clientWidth/g.scrollWidth*.985+'px';
  $('jauge').firstElementChild.style.width=(E.s1?Math.max(3,Math.min(100,100*(E.tot-E.s0)/Math.max(1,E.s1-E.s0))):100)+'%';
  $('agMot').textContent=!E.n?'Les étoiles de tous les agents font monter l’agence en grade.':E.s1?E.tot+' ★ gagnées ensemble · encore '+Math.max(1,E.s1-E.tot)+' pour devenir «\u00a0'+E.ns+'\u00a0»':E.tot+' ★ gagnées ensemble : le plus haut grade !';
  $('agNb').textContent=E.n?pl(E.n,'agent')+' en mission':'Aucun agent pour l’instant';$('sous').textContent=E.fin===2?'Les agents sont dévoilés':'L’agence de la soirée'}

/* la place de chaque chose, en centièmes de hauteur */
function mesure(){const W=innerWidth,H=innerHeight,debout=W/H<1.1,u=debout?Math.min(W/100,H/152):Math.min(H/100,W/150),w=W/u,h=H/u,fp=1.8,tete=11.5,reg=debout?10:7,r=TABLEAU.ratio,
    kd=window.APPLIS&&APPLIS.sansQR?.6:1.3, /* sans QR code (les écrans de la soirée) : le dossier n'a plus que son titre */
    /* panoramique (une zone ou un écran plus de deux fois plus large que haut) : le tableau prend toute la hauteur, le titre, le dossier, la plaque
       et la règle passent dans une colonne à droite. On ne le choisit que si le tableau y gagne. */
    bwL=Math.min(w-10-Math.max(29,Math.min(38,w*.205))-4.5-2*fp,(h-10-tete-reg-2*fp)/r),bwP=Math.min((h-8-2*fp)/r,w-8-2*fp-4.5-40),pano=!debout&&bwP>bwL*1.04,m=pano?4:5,
    px=v=>v*u+'px',met=(e,x,y,l,ht)=>{const s=$(e).style;s.left=px(x);s.top=px(y);s.width=l?px(l):'';s.height=ht?px(ht):''};
  document.documentElement.style.setProperty('--u',u+'px');document.body.classList.toggle('debout',debout);document.body.classList.toggle('pano',pano);let bw,R,x0,y0,bh,yc,col=null;
  if(pano){bw=bwP;bh=bw*r;const Rc=Math.max(40,Math.min(60,w-2*m-bw-2*fp-4.5)),lt=bw+2*fp+4.5+Rc,ht=bh+2*fp;x0=(w-lt)/2;y0=Math.max(m,(h-ht)/2);yc=y0;col={x:x0+bw+2*fp+4.5,l:Rc,h:ht};R=Math.min(Rc*.82,46,(ht-55)/kd)}
  else if(!debout){R=Math.max(29,Math.min(38,w*.205));bw=bwL;bh=bw*r;const lt=bw+2*fp+4.5+R,ht=tete+bh+2*fp+reg;x0=(w-lt)/2;y0=Math.max(m,(h-ht)/2);yc=y0+tete;
    met('dossier',x0+bw+2*fp+4.5,y0+3.6,R,R*kd);met('plaque',x0+bw+2*fp+4.5,y0+3.6+R*kd+3.4,R)}
  else{bw=Math.min(w-2*m-2*fp,(h-2*m-tete-reg-2*fp-58)/r);bh=bw*r;R=Math.min(38,(bw+2*fp)*.44);x0=(w-bw-2*fp)/2;y0=Math.max(m,(h-(tete+bh+2*fp+reg+4+R*1.3))/2);yc=y0+tete;
    const y=y0+tete+bh+2*fp+reg+4.5;met('dossier',x0+.5,y,R,R*kd);met('plaque',x0+R+4.5,y+2,bw+2*fp-R-4.5)}
  document.documentElement.style.setProperty('--R',px(R));document.documentElement.style.setProperty('--q',px(R*.64));
  const[tl,th]=TABLEAU.taille(bw*u),T=$('tete');met('cadre',x0+(bw-tl/u)/2,yc);$('cadre').style.width=tl+2*fp*u+'px';$('cadre').style.height=th+2*fp*u+'px';
  if(col){const k=Math.min(1,col.l/84),yd=y0+(tete-2)*k+5.2,e=$('regle');met('tete',col.x,y0+.3,col.l/k,tete-2);T.style.transformOrigin='0 0';T.style.transform='scale('+k+')';
    met('dossier',col.x+(col.l-R)/2,yd,R,R*kd);met('plaque',col.x,yd+R*kd+3.6,col.l);met('regle',col.x+.5,0,col.l-1);e.style.top=px(y0+col.h-e.offsetHeight/u-.3)}
  else{T.style.transform='';met('tete',x0,y0,bw+2*fp,tete-2);met('regle',x0+.5,yc+th/u+2*fp+1.6,bw+2*fp-1)}}
addEventListener('resize',mesure);

/* ---------- toucher le mur ---------- */
let tT=0;const dit=(t,d=4.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(dit.t);dit.t=setTimeout(()=>$('dit').hidden=true,d*1000)};
function reveille(s=6){document.body.classList.add('touche');document.body.classList.remove('calme');clearTimeout(tT);tT=setTimeout(()=>{if($('commandes').matches(':hover')&&matchMedia('(hover:hover)').matches)return reveille(2);document.body.classList.remove('touche');document.body.classList.add('calme')},s*1000)}
$('mur').addEventListener('click',()=>document.body.classList.contains('touche')?document.body.classList.remove('touche'):reveille());
addEventListener('mousemove',e=>{if(e.movementX||e.movementY)reveille(4)});$('commandes').addEventListener('pointerdown',()=>reveille(8));
addEventListener('pointerdown',()=>SONS.ouvre());addEventListener('keydown',()=>SONS.ouvre());
const QUOI=/Android|iPhone|iPad/.test(navigator.userAgent)?(Math.min(screen.width,screen.height)<600?'téléphone':'tablette'):'ordinateur';
async function plein(sort){try{if(sort)return await document.exitFullscreen();await document.documentElement.requestFullscreen({navigationUI:'hide'});if(QUOI==='téléphone')await screen.orientation.lock('landscape')}catch(e){}}
$('bPlein').onclick=()=>plein(document.fullscreenElement);$('bPlein').hidden=CADRE||!document.documentElement.requestFullscreen;
if(AG)GEOGAME.commandes({actif:()=>AG.agents.length>=2&&!AG.etapeFin(),suite(){AG.S.op?AG.presse():AG.lanceOp()},nom:()=>AG.S.op?'Donner le signal':'Opération générale'});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.target.closest('input,dialog')&&!document.getElementById('imsol'))ouvre()});
/* dans la page « ensemble » : devant ou derrière */
addEventListener('message',e=>{if(e.origin!==location.origin||!e.data||typeof e.data!=='object')return;if(e.data.geogame==='cache')TABLEAU.vue(false);else if(e.data.geogame==='montre'){TABLEAU.vue(true);mesure()}});
document.addEventListener('visibilitychange',()=>TABLEAU.vue(!document.hidden));

/* ---------- réglages ---------- */
function ouvre(){$('fiche').showModal();document.body.classList.remove('touche');$('fiche').firstElementChild.scrollTop=0;fiche()}
$('bReglages').onclick=ouvre;
for(const d of document.querySelectorAll('.feuille'))d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-ferme]'))d.close()});
function fiche(){const copie=role==='copie';$('copie').hidden=!copie;$('chef').hidden=copie;$('leCode').textContent=code;
  $('copieT').textContent=double?'Les missions sont déjà ouvertes dans une autre fenêtre de cet appareil : celle-ci ne fait que recopier.':'Cet écran recopie le mur de code '+code+'. Les réglages se font sur l’autre écran.';$('quitter').hidden=double;
  if(AG){const A=AG.classement(),O=AG.S.op,F=AG.S.fin;$('bilan').textContent=A.length?pl(A.length,'agent')+', '+pl(AG.S.tot,'étoile')+', '+pl(A.reduce((s,a)=>s+a.ok,0),'mission')+' réussie(s). Grade : '+E.nn+'.':'Personne n’a encore scanné le code.';
    for(const g of document.querySelectorAll('.pastilles[data-k]'))for(const b of g.children)b.setAttribute('aria-pressed',String(+b.dataset.v===(AG.REG[g.dataset.k]||0)));
    $('bOp').disabled=A.length<2||!!AG.etapeFin();$('bOp').textContent=O?(O.ph==='annonce'?'Donner le signal':'En cours…'):'Lancer maintenant';$('bFin').disabled=!A.length||!!AG.etapeFin();
    $('lampesT').textContent=lampesIci()||maisonLa()&&maisonVue.lu?'Les lampes sont reliées.':'Aucune lampe reliée pour l’instant : la page « Lumières » de GeoBoum perso les relie.';
    if(!sur.fin)$('bFin').textContent=F&&F.fait?'Dévoiler à nouveau':'Dévoiler les agents';
    /* l'hôte ne voit pas qui est qui : seulement les noms de code, sauf après le dévoilement */
    $('agents').replaceChildren(...A.map(a=>{const s=el('span','',F&&F.fait?a.n+' · '+a.nom:'Agent '+a.nom);s.append(el('i','','★ '+a.e));return s}))}
  const u=ICIURL()+(ESSAI?'?relais='+encodeURIComponent(ESSAI):'')+'#suit='+code+(window.APPLIS?'&'+APPLIS.lien():'');qr($('qr2'),u);
  $('qr2T').textContent='Pour montrer le même tableau sur la télé ou un autre écran : scanne ce code avec l’appareil, ou ouvre les missions dessus et tape le code '+code+' dans « Suivre un autre mur ». Cet écran-ci continue de tenir la soirée : laisse-le allumé.';$('ailleursB').hidden=copie;installation()}
const sur={};function deuxFois(b,k,texte,f){b.onclick=()=>{if(now()-(sur[k]||0)>5000){sur[k]=now();const t=b.textContent;b.textContent='Touche encore pour confirmer';setTimeout(()=>{if(sur[k]){sur[k]=0;b.textContent=t}},5000);return}sur[k]=0;b.textContent=texte;f()}}
if(AG){for(const g of document.querySelectorAll('.pastilles[data-k]'))g.onclick=e=>{const b=e.target.closest('button');if(!b)return;AG.regle(g.dataset.k,+b.dataset.v);SONS.actif=!!AG.REG.son;fiche()};SONS.actif=!!AG.REG.son;
  $('bOp').onclick=()=>{if(AG.S.op)AG.presse();else if(!AG.lanceOp())return dit('Il faut au moins deux agents.');$('fiche').close()};
  deuxFois($('bFin'),'fin','Dévoiler les agents',()=>{if(AG.devoile())$('fiche').close();else dit('Aucun agent à dévoiler.')});
  deuxFois($('bNeuve'),'neuve','Nouvelle soirée',()=>{AG.neuve();fiche();dit('C’est reparti de zéro. Les téléphones déjà ouverts redeviennent agents tout seuls.',6)})}
$('quitter').onclick=()=>{ss('mi_suit',null);location.reload()};
$('fSuit').onsubmit=e=>{e.preventDefault();const c=$('iSuit').value.toUpperCase().trim();if(!CODE.test(c))return dit('Le code fait quatre lettres.');if(c===code&&role==='chef')return dit('C’est le code de cet écran.');ss('mi_suit',c);location.reload()};
let invite=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;if($('fiche').open)installation()});addEventListener('appinstalled',()=>{invite=null;dit('Les missions secrètes sont installées : cherche leur icône.');installation()});
function installation(){$('installe').hidden=CADRE||matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches&&!!ss('jb_appli');$('insB').hidden=!invite;
  $('insT').textContent=invite?'Elles auront leur propre icône et s’ouvriront en plein écran.':QUOI==='ordinateur'?'Dans Chrome ou Edge, clique sur l’icône d’installation, à droite de la barre d’adresse.':'Dans Chrome, touche les trois points en haut à droite, puis « Ajouter à l’écran d’accueil ». Si Chrome propose seulement d’ouvrir GeoBoum perso, choisis « Créer un raccourci ».'}
$('insB').onclick=async()=>{if(!invite)return;invite.prompt();await invite.userChoice;invite=null;installation()};
navigator.getBattery?.().then(b=>{let t=-1e9;const f=()=>{if(!b.charging&&b.level<.21&&now()-t>600e3){t=now();dit('Batterie '+Math.round(b.level*100)+' % : branche cet écran.',8)}};f();b.addEventListener('levelchange',f);b.addEventListener('chargingchange',f)}).catch(()=>{});

/* ---------- en route ---------- */
TABLEAU.pose($('tableau'));TABLEAU.sur(n=>SONS.volets(n));mesure();lien();peint();
if(AG){Li=AG.liste();programme()}else TABLEAU.montre(page('Missions secrètes','j',['On cherche le mur…'],'Code '+code,'g'),true);
document.fonts.ready.then(()=>{TABLEAU.redessine();mesure()});relie();
if(suit&&QUOI!=='ordinateur'&&!CADRE&&!matchMedia('(display-mode:fullscreen)').matches){$('grand').hidden=false;$('grand').onclick=()=>{$('grand').hidden=true;plein()}}
if(new URLSearchParams(location.search).has('reglages'))ouvre();
document.body.classList.add('calme');
window.__mur={AG,TABLEAU,J,file,annonce,get role(){return role},get code(){return code},get relaisOk(){return relaisOk},get E(){return E},get Li(){return Li},get adresse(){return adresse},get tb(){return tb},get st(){return st},presents,ouvre,
  saute(){cour=null;programme()},maison,get maisonVue(){return maisonVue},va(k){const p=PAGES[k]();if(p){cour={fin:now()+PAGE*1000};pose(p,'')}return!!p}};
}
