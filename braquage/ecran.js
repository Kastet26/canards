/* Le grand braquage : le déroulé du casse, sur l'écran projeté au sol, ou au mur et sur une télé (MUR : pas de rappel retourné).
   Chaque téléphone reçoit un talent. Autour de chaque porte, chacun prépare son verrou avec son outil, puis tout le monde doit
   « tenir » au même instant pendant que le guetteur brouille la caméra. Quatre portes, puis la salle de l'or : on remplit les sacs,
   et il faut repartir tous ensemble avant la police, que seul le guetteur voit venir.
   Tout tourne seul, sans personne à l'ordinateur ; on peut arriver ou partir en cours de partie. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0],melange=L=>{for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
const now=()=>performance.now()/1000,{ecrit,lignes,TITRE,TEXTE,MONO,NP}=SCENE,EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif',lisse=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('bq_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('bq_code',code)}
const NMAX=12,EQUIPE=16,OUV=3.4,DESC=3.6,COFFRE=8,FUITE=6,POLICE=20,BILAN=18,P_REPERE=8,P_ERREUR=5;
const REGL=[['Facile',1.35],['Normal',1],['Difficile',.78]];let regl=clamp(+(ls('bq_regl')??1)|0,0,2);
/* [émoji, gage] : {n} est celui qui a fait rater le casse */
const GAGES=[['🙌','{n} garde les mains en l’air jusqu’au prochain coffre.'],['📸','{n} pose pour la photo d’identité judiciaire : face, profil, et grimace.'],['🚨','{n} imite une sirène de police pendant dix secondes. Avec la lumière.'],['⚖️','{n} plaide non coupable, à genoux devant l’équipe, sanglots compris.'],['🤐','{n} avoue un vrai petit méfait d’enfance.'],['🕴️','{n} donne un surnom de gangster à chaque membre de l’équipe.'],['⛓️','{n} fait le tour de la pièce en traînant un boulet imaginaire.'],['🐛','{n} mime une évasion par un tunnel, en rampant.'],['🎩','{n} parle comme un parrain de la mafia jusqu’au prochain coffre.'],['🥤','{n} sert à boire à toute l’équipe : c’est l’heure du parloir.'],['🕵️','{n} dénonce le vrai coupable, avec des preuves totalement inventées.'],['💪','{n} fait dix pompes de prisonnier. Ou dix fausses, mais avec les bruitages.'],['🎤','{n} chante un refrain derrière des barreaux imaginaires.'],['🧱','{n} reste face au mur, mains dans le dos, jusqu’à la première porte.'],['👮','{n} joue la police : menottes imaginaires pour toute l’équipe, et lecture des droits.'],['🦹','{n} rejoue le casse au ralenti, en trente secondes, bruitages compris.'],['🧦','{n} enfile une cagoule imaginaire, à garder pendant tout le prochain casse.'],['💃','{n} danse la danse de la liberté… perdue.']];
const VALEURS=[[0,10000,'LES LIASSES','10 000 € la poignée'],[9,50000,'LES LINGOTS','50 000 € pièce'],[21,200000,'LES DIAMANTS','200 000 € pièce']];

/* ---------- joueurs ---------- */
const J=new Map();let ph='attente',t0=now(),departA=0,plein=false,relaisOk=-1;
const B={T:now(),niv:0,ouv:[0,0,0,0],d:0,cle:'',nk:0,fin:0,duree:0,accord:0,msg:null,R:REGLAGE(0),cams:[],notes:new Map(),portes:0,butin:0,record:+(ls('bq_record')||0),gage:null,coupables:[],gagne:false,finP:0,debP:0,alarme:0,poses:-1,tremble:0};
const actifs=()=>[...J.values()].sort((a,b)=>a.arr-b.arr),enJeu=()=>actifs().filter(p=>p.actif);
function nouveau(id,n,c){return{id,n,c,vu:now(),arr:now(),ack:0,envoye:0,h:0,cl:null,ta:null,actif:false,pret:false,tPret:0,tenu:false,w:0,wT:0,pr:0,bat:1,tx:'',rs:0,er:0,em:'',vus:0,errs:0,immun:0,sous:0,repT:-9,sac:0,g:0,gVu:0,tDeb:0,temps:[],outil:null,ang:0,pos:null,sigK:null,pc:null,dc:null,direct:false}}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Complice';
function couleurLibre(c,id){const prises=new Set(actifs().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id))return;if(t===SUJET+code+'/s/'+m.id){signal(m.id,m,cl);return}if(t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){plein=true;if(cl)cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'attente',ti:'L’équipe est au complet',tx:'Douze complices au plus. Tu entreras dès qu’une place se libère.'}),{qos:0});return}
    p=nouveau(m.id,nettoieNom(m.n),0);p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);SONS.arrive(J.size);if(ph==='attente'&&departA&&departA-T<8)departA=T+8;arrivee(p)}
  if(cl)p.cl=cl;p.vu=T;if(m.c!==p.cd){p.cd=m.c;const c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);if(c!==p.c){p.c=c;B.poses=-1}}if(typeof m.n==='string'){const n=nettoieNom(m.n);if(n!==p.n){p.n=n;B.poses=-1}}
  p.h=isFinite(+m.h)?+m.h:0;if(m.w){p.w=1;p.wT=T}else p.w=0;if(isFinite(+m.pr))p.pr=clamp(+m.pr,0,1);if(isFinite(+m.b))p.bat=clamp(+m.b,0,1);p.tx=typeof m.tx==='string'?m.tx.slice(0,12):'';let change=false;
  if(isFinite(+m.g)&&m.k===B.cle&&ph==='pillage'){const g=m.g|0,n=clamp(g-p.gVu,0,14);p.gVu=Math.max(p.gVu,g);if(n&&!p.tenu)prend(p,n)}
  if(Array.isArray(m.x))for(const x of m.x.slice(0,14)){if(!Array.isArray(x)||!(x[0]>p.ack)||!Array.isArray(x[2]))continue;p.ack=x[0];change=true;if(x[1]===B.cle)geste(p,x[2])}
  if(change||T-p.envoye>.7)envoie(p)}
/* ce que fait un téléphone : son verrou est prêt, perdu, raté ; il tient ou il lâche */
function geste(p,a){const T=now(),k=a[0];
  if(ph==='porte'&&p.actif){const g=p.ta==='guet';
    if(k==='ok'&&!g&&!p.pret){p.pret=true;p.tPret=T;p.temps.push(T-p.tDeb);SONS.pret();B.maj=true}
    else if(k==='ko'&&!g){p.pret=false;p.tenu=false;p.tDeb=T;B.maj=true}
    else if(k==='err'&&!g){p.pret=false;p.tenu=false;p.tDeb=T;p.errs++;faute(p,{crochet:'crochet cassé',code:'mauvais code',foret:'foret fondu',soupape:'soupape lâchée',laser:'laser touché'}[a[1]]||'raté',P_ERREUR)}
    else if(k==='d'&&(g||p.pret)){if(!p.tenu){p.tenu=true;SONS.tient(enJeu().filter(q=>q.tenu).length);B.maj=true}}
    else if(k==='u'){if(p.tenu){p.tenu=false;B.maj=true}}}
  else if(ph==='pillage'){if(k==='d'&&!p.tenu){p.tenu=true;SONS.tient(actifs().filter(q=>q.tenu).length);B.maj=true}else if(k==='u'&&p.tenu){p.tenu=false;B.maj=true}}}
function faute(p,x,pen){B.fin-=pen;p.er++;p.em=x[0].toUpperCase()+x.slice(1)+' : −'+pen+' s';B.msg={x:p.n+' : '+x+' !  −'+pen+' s',t:now(),rouge:true};B.tremble=.5;SONS.erreur();envoie(p)}
/* ce que voit un téléphone */
const ordinal=k=>k===1?'1er':k+'e',guets=L=>L.filter(p=>p.ta==='guet').map(p=>p.n),et=N=>N.length>1?N.slice(0,-1).join(', ')+' et '+N[N.length-1]:N[0]||'';
function envoie(p){const cl=p.cl,dc=p.direct&&p.dc&&p.dc.readyState==='open'?p.dc:null;if(!dc&&(!cl||!cl.connected))return;const T=p.envoye=now(),m={ph:'attente',h:p.h,e:+T.toFixed(3),ack:p.ack,er:p.er,em:p.em,co:p.c};
  if(ph==='attente'){m.at=1;m.ti='Bienvenue, '+p.n+' !';m.tx=departA?'Le casse commence dans '+Math.max(1,Math.ceil(departA-T))+' s. Ton talent sera tiré au sort.':'Le casse va commencer.'}
  else if(ph==='equipe'||ph==='porte'&&!p.actif){m.ph='role';m.ta=p.ta;m.ti=ph==='equipe'?'':'Tu entres à la prochaine porte'}
  else if(ph==='porte'){const L=enJeu();m.ph='porte';m.cle=B.cle;m.d=B.d;m.ta=p.ta;m.o=p.outil;m.rs=p.rs;m.fin=+B.fin.toFixed(2);m.notes=B.notes.get(p.id)||[];m.chg=p.chg?1:0;if(p.seul)m.seul=1;
    m.st={n:L.length,np:L.filter(q=>q.pret).length,nt:L.filter(q=>q.tenu).length,ac:+B.accord.toFixed(2),qui:L.filter(q=>!q.pret).map(q=>q.n).slice(0,4)};
    if(p.ta==='guet'){const cm=B.cams.find(q=>q.id===p.id);m.cam={s:cm?cm.segs:[],demi:B.R.cam.demi,ar:+(SCENE.hw/SCENE.hv).toFixed(3),rp:+(SCENE.RP/SCENE.hv).toFixed(3),m:L.filter(q=>q.ta!=='guet'&&q.pos).map(q=>({n:q.n,c:q.c,x:+q.pos.x.toFixed(3),z:+q.pos.z.toFixed(3),w:+q.pos.w.toFixed(3),h:+q.pos.h.toFixed(3),a:+q.ang.toFixed(3),e:q.tenu?2:q.pret?1:0,t:q.ta}))}}}
  else if(ph==='ouvre'){m.ti=B.d>=NP-1?'Le coffre est ouvert !':'Porte ouverte !';m.tx=B.d>=NP-1?'Regarde la grande image…':'On descend. Prépare-toi pour la suivante.'}
  else if(ph==='coffre'){m.ti='La salle de l’or !';m.tx='Dans un instant : tapote pour remplir ton sac. Pour repartir, tout le monde devra garder le doigt sur « On file ! » en même temps.'}
  else if(ph==='pillage'){const L=actifs(),v=valeur(T);m.ph='pillage';m.cle=B.cle;m.sac=p.sac;m.val=v[1];m.quoi=v[2];m.st={n:L.length,nt:L.filter(q=>q.tenu).length,qui:L.filter(q=>!q.tenu).map(q=>q.n).slice(0,4)};const gu=guets(L);if(p.ta==='guet'||!gu.length)m.pol=+B.finP.toFixed(2);else m.gu=et(gu)}
  else if(ph==='police'){m.ti='Les mains en l’air !';m.tx=B.coupables.includes(p)?'Regarde la grande image : tu as un gage.':'La police a bouclé la banque. Regarde la grande image.'}
  else if(ph==='fuite'){m.ti='On a réussi !';m.tx='Ton sac : '+euros(p.sac)+'.'}
  else{m.ti=B.gagne?'Casse réussi !':'Casse raté';m.tx=(B.gagne?'Ta part : '+euros(p.sac)+'. ':'')+'Garde cette page ouverte : le prochain casse démarre tout seul, avec un nouveau talent.'}
  const s=JSON.stringify(m);if(dc)try{dc.send(s)}catch(e){}if(cl&&cl.connected&&(!dc||T-(p.relT||0)>2)){p.relT=T;cl.publish(SUJET+code+'/r/'+p.id,s,{qos:0})}}
let derTous=0;const tous=()=>{derTous=now();B.maj=false;for(const p of J.values())envoie(p)};

/* liaison directe (WebRTC) : les gestes arrivent sans passer par Internet ; sinon tout passe par les relais */
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(id,m,c){const p=J.get(id);if(!p||typeof directPossible==='undefined'||!directPossible||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;const ouvert=()=>{if(p.dc===dc){p.direct=true;envoie(p)}};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc)p.direct=false};
      dc.onmessage=e=>{let x;try{x=JSON.parse(String(e.data))}catch(_){return}if(x&&x.id===p.id)recoit(SUJET+code+'/j/'+p.id,x,null)}});
    if(p.sigK!==m.k||!J.has(id)){o.pc.close();return}p.pc=o.pc;c.publish(SUJET+code+'/r/'+id,JSON.stringify({sdp:o.sdp,k:m.k}),{qos:0})}catch(e){}}

/* ---------- les talents, les codes, les caméras ---------- */
function distribue(){const L=melange(actifs()),ng=L.length>=8?2:L.length>=3?1:0;let M=[];L.forEach((p,i)=>{if(i<ng)p.ta='guet';else{if(!M.length)M=melange([...METIERS]);p.ta=M.pop()}p.chg=0})}
function talentLibre(){const n={};for(const k of METIERS)n[k]=0;for(const p of J.values())if(p.ta&&p.ta!=='guet')n[p.ta]++;const m=Math.min(...Object.values(n));return hasard(METIERS.filter(k=>n[k]===m))}
const codeNeuf=n=>[...Array(n)].map(()=>Math.random()*10|0).join('');
function outil(p){const R=B.R,o={tenir:+R.tenir.toFixed(2),expire:R.expire};
  if(p.ta==='guet')return Object.assign(o,{bat:+R.batterie.toFixed(2),rech:R.recharge});
  if(p.ta==='hack')return Object.assign(o,{n:R.hack.n,code:codeNeuf(R.hack.n)});
  if(p.ta==='orei'){const c=[];while(c.length<R.orei.n){const v=Math.random()*60|0;if(!c.length||Math.min(Math.abs(v-c[c.length-1]),60-Math.abs(v-c[c.length-1]))>=13)c.push(v)}return Object.assign(o,{c,tol:R.orei.tol})}
  if(p.ta==='perc'){const z=[];for(let i=0;i<R.perc.durs;i++){const a=rnd(.18+i*.36,.3+i*.36);z.push([+a.toFixed(2),+(a+.14).toFixed(2)])}return Object.assign(o,R.perc,{z})}
  return Object.assign(o,R[p.ta],{g:Math.random()*1e6|0})}
/* les chiffres du pirate et les indices de l'oreille sont éparpillés sur les téléphones des autres */
function repartit(){const L=enJeu();B.notes=new Map(L.map(p=>[p.id,[]]));const nb=id=>B.notes.get(id).length;
  for(const p of L){if(!p.outil)continue;const autres=L.filter(q=>q!==p);p.seul=!autres.length;if(!autres.length)continue;let items=[];
    if(p.ta==='hack')items=[...p.outil.code].map((c,i)=>({pour:p.n,q:'Code du Pirate',tx:ordinal(i+1)+' chiffre',v:c}));
    else if(p.ta==='orei')items=p.outil.c.map((v,i)=>{const a=clamp(v-(2+Math.random()*9|0),0,47);return{pour:p.n,q:'Combinaison de l’Oreille',tx:ordinal(i+1)+' numéro',v:'entre '+a+' et '+(a+12)}});
    for(const it of melange(items)){const m=Math.min(...autres.map(q=>nb(q.id))),q=hasard(autres.filter(q=>nb(q.id)===m));B.notes.get(q.id).push(it)}}
  for(const l of B.notes.values())l.sort((a,b)=>a.pour.localeCompare(b.pour)||a.tx.localeCompare(b.tx))}
/* une caméra par guetteur : elle tourne, s'arrête, repart dans l'autre sens. Son programme part quelques secondes à l'avance chez le guetteur. */
function cameras(){const T=now();B.cams=enJeu().filter(p=>p.ta==='guet').map((p,i)=>({id:p.id,segs:[[+T.toFixed(2),+(Math.random()*TAU).toFixed(3),+((i%2?-1:1)*B.R.cam.vit*Math.PI/180).toFixed(3)]]}))}
function angleCam(cm,T){let s=cm.segs[0];for(const q of cm.segs)if(q[0]<=T)s=q;return s[1]+s[2]*(T-s[0])}
function programme(T){const C=B.R.cam,v=C.vit*Math.PI/180;for(const cm of B.cams){let s=cm.segs[cm.segs.length-1];while(s[0]<T+5){const t=s[0]+rnd(2.6,5.2),a=s[1]+s[2]*(t-s[0]),r=Math.random(),sens=s[2]?Math.sign(s[2]):(Math.random()<.5?-1:1);
      s=[+t.toFixed(2),+a.toFixed(3),+(s[2]&&r<C.volte*.3?0:(r<C.volte?-sens:sens)*v*(s[2]?rnd(.85,1.2):1)).toFixed(3)];if(!s[2])s.pause=1;cm.segs.push(s);if(s.pause){const t2=s[0]+rnd(.8,1.5);s=[+t2.toFixed(2),s[1],+(-sens*v).toFixed(3)];cm.segs.push(s)}}
    while(cm.segs.length>2&&cm.segs[1][0]<T-1)cm.segs.shift()}}
function repere(p,a){const T=now();p.vus++;p.rs++;p.pret=false;p.tenu=false;p.tDeb=T;p.immun=T+4.5;p.repT=T;B.alarme=T;SCENE.flash(a,T);SONS.alarme();faute(p,'repéré par la caméra',P_REPERE);B.maj=true}
function surveille(T,dt){const demi=(B.R.cam.demi+5)*Math.PI/180;for(const p of enJeu()){if(p.ta==='guet')continue;let vu=false,ang=0;for(const cm of B.cams){const g=J.get(cm.id);if(!g||g.tenu)continue;const a=angleCam(cm,T),d=Math.atan2(Math.sin(a-p.ang),Math.cos(a-p.ang));if(Math.abs(d)<demi){vu=true;ang=a}}
    p.sous=vu?p.sous+dt:0;if(vu&&p.sous>.45&&T>p.immun&&(p.tenu||p.w&&T-p.wT<.6))repere(p,ang)}}

/* ---------- déroulé ---------- */
function phase(n){ph=n;t0=now();tous()}
const mods=()=>actifs().map(p=>({id:p.id,n:p.n,c:p.c,ta:p.ta}));
function poseBoitiers(k,sac){const L=actifs(),P=SCENE.place(k,mods(),sac);P.forEach((q,i)=>{L[i].pos=q;L[i].ang=q.a});B.poses=k;B.posesN=L.map(p=>p.id+p.ta).join()}
function arrivee(p){if(ph==='attente'||ph==='equipe')B.poses=-1;else if(ph==='pillage'||ph==='coffre'){p.ta=p.ta||talentLibre();p.gVu=ph==='pillage'?0:1e9;B.poses=-1}else{p.ta=talentLibre()}}
function depart(p){J.delete(p.id);fermeDirect(p);B.cams=B.cams.filter(q=>q.id!==p.id);if(ph==='porte'&&p.actif){repartit();B.poses=-1}else if(ph!=='ouvre')B.poses=-1;B.maj=true}
function casse(){SCENE.reinit();B.niv=0;B.ouv=[0,0,0,0];B.portes=0;B.butin=0;B.gage=null;B.coupables=[];B.gagne=false;B.nouveau=false;B.msg=null;for(const p of J.values()){p.vus=p.errs=p.sac=0;p.temps=[];p.actif=false;p.tenu=p.pret=false;p.ta=null}distribue();poseBoitiers(0);SONS.musique(1);phase('equipe')}
function debutPorte(d){const T=now();B.d=d;B.cle='p'+(++B.nk);B.R=REGLAGE(d,REGL[regl][1]);B.accord=0;const L=actifs();
  for(const p of L){p.chg=0;if(!p.ta)p.ta=talentLibre()}
  /* un guetteur à partir de trois ; à deux, chacun a un verrou */
  if(L.length>=3&&!L.some(p=>p.ta==='guet')){const p=hasard(L);p.ta='guet';p.chg=1}else if(L.length<3)for(const p of L)if(p.ta==='guet'){p.ta=talentLibre();p.chg=1}
  B.R=REGLAGE(d,REGL[regl][1],L.filter(p=>p.ta!=='guet').length);
  for(const p of L){p.actif=true;p.pret=p.ta==='guet';p.tenu=false;p.pr=0;p.w=0;p.sous=0;p.immun=T+2;p.tDeb=T;p.bat=1;p.outil=outil(p)}
  repartit();cameras();if(B.poses!==d||B.posesN!==L.map(p=>p.id+p.ta).join())poseBoitiers(d);else L.forEach(p=>{});SONS.porte();phase('porte')}
function ouvre(){B.portes=B.d+1;B.accord=1;SONS.ouverture(B.d>=NP-1);SCENE.etincelles(B.d,B.d>=NP-1?220:130);B.tremble=.8;for(const p of J.values())p.w=0;
  /* les boîtiers (ou les sacs) de l'étage du dessous sont déjà en place quand la porte s'écarte */
  setTimeout(()=>{if(ph==='ouvre')poseBoitiers(B.d+1,B.d>=NP-1)},900);phase('ouvre')}
const valeur=T=>{let v=VALEURS[0];for(const q of VALEURS)if(T-B.debP>=q[0])v=q;return v};
function prend(p,n){const T=now(),v=valeur(T),type=VALEURS.indexOf(v);p.sac+=n*v[1];B.butin+=n*v[1];for(let i=0;i<Math.min(n,3);i++)SCENE.vole(p.id,type,T+i*.07);SONS.butin(type)}
function arrete(){const T=now();SONS.sirene();B.gagne=false;const L=actifs();
  if(ph==='pillage')B.coupables=L.filter(p=>!p.tenu);else{const m=Math.max(0,...L.map(p=>p.vus*2+p.errs));B.coupables=m?L.filter(p=>p.vus*2+p.errs===m):[]}
  if(!B.coupables.length&&L.length)B.coupables=[hasard(L)];B.coupables=B.coupables.slice(0,3);let g;do g=hasard(GAGES);while(GAGES.length>1&&g===B.gage);B.gage=g;B.raison=ph==='pillage'?'trop gourmand':'trop lent';for(const p of L)p.tenu=false;phase('police')}
function fuite(){B.gagne=true;SONS.victoire();if(B.butin>B.record){B.record=B.butin;ls('bq_record',B.record);B.nouveau=true}confettis();phase('fuite')}
function tick(dt){const T=B.T=now();for(const p of actifs()){if(T-p.vu>8)depart(p)}plein=J.size>=NMAX;
  if(!J.size&&ph!=='attente'&&!window.__banc){if(!B.vide)B.vide=T;if(T-B.vide>14){B.vide=0;departA=0;SCENE.reinit();B.niv=0;B.ouv=[0,0,0,0];B.poses=-1;SONS.musique(0);phase('attente')}}else B.vide=0;
  if(ph==='attente'){const n=J.size;if(!n)departA=0;else{if(!departA)departA=T+(n>1?25:35);if(n>1&&departA-T>25)departA=T+25;if(T>=departA){casse();return}}if(B.poses!==0||B.posesN!==actifs().map(p=>p.id+p.ta).join())poseBoitiers(0)}
  else if(ph==='equipe'){if(B.poses!==0||B.posesN!==actifs().map(p=>p.id+p.ta).join()){for(const p of J.values())if(!p.ta)p.ta=talentLibre();poseBoitiers(0);tous()}if(T-t0>EQUIPE){B.duree=Math.round((230+20*clamp(J.size,2,10))*REGL[regl][1]/5)*5;B.fin=T+B.duree;debutPorte(0)}}
  else if(ph==='porte'){const L=enJeu();if(!L.length){debutPorte(B.d);return}if(B.poses!==B.d){for(const p of actifs())if(!p.ta)p.ta=talentLibre();poseBoitiers(B.d)}
    programme(T);surveille(T,dt);const tousT=L.every(p=>p.tenu);B.accord=tousT?B.accord+dt/B.R.accord:Math.max(0,B.accord-dt*3);
    if(B.accord>=1){ouvre();return}if(T>=B.fin){arrete();return}const r=Math.ceil(B.fin-T);if(r!==B.dernierTic){B.dernierTic=r;if(r<=30)SONS.tic(r)}}
  else if(ph==='ouvre'){B.fin+=dt;const k=T-t0;B.ouv[B.d]=clamp(k/OUV,0,1);B.niv=B.d+lisse((k-OUV*.8)/DESC);if(k>OUV*.8+DESC){B.niv=B.d+1;if(B.d>=NP-1){if(B.poses!==NP)poseBoitiers(NP,true);B.cle='pil'+(++B.nk);for(const p of J.values()){p.tenu=false;p.sac=0;p.gVu=1e9}SONS.or();phase('coffre')}else debutPorte(B.d+1)}}
  else if(ph==='coffre'){if(B.poses!==NP)poseBoitiers(NP,true);if(T-t0>COFFRE){const reste=Math.max(0,B.fin-T);B.debP=T;B.finP=T+clamp(16+reste*.38,20,52)*rnd(.9,1.12);for(const p of J.values()){p.gVu=0;p.tenu=false}B.accord=0;phase('pillage')}}
  else if(ph==='pillage'){if(B.poses!==NP)poseBoitiers(NP,true);const L=actifs();const tousT=L.length>0&&L.every(p=>p.tenu);B.accord=tousT?B.accord+dt:Math.max(0,B.accord-dt*3);const v=valeur(T);if(v!==B.palier){B.palier=v;if(v!==VALEURS[0]){B.msg={x:v[2]+' : '+v[3]+' !',t:T,or:true};SONS.palier()}B.maj=true}
    if(B.accord>=1){fuite();return}if(T>=B.finP){arrete();return}const r=B.finP-T;if(r<9){const q=Math.ceil(r*2);if(q!==B.dernierTic){B.dernierTic=q;SONS.approche(1-r/9)}}}
  else if(ph==='fuite'){if(T-t0>FUITE)phase('bilan')}
  else if(ph==='police'){if(T-t0>POLICE)phase('bilan')}
  else if(ph==='bilan'){if(T-t0>BILAN){SCENE.reinit();B.niv=0;B.ouv=[0,0,0,0];B.poses=-1;B.nouveau=false;for(const p of J.values()){p.ta=null;p.actif=false}departA=T+8;SONS.musique(0);phase('attente')}}
  if(B.maj&&T-derTous>.12)tous();B.tremble=Math.max(0,B.tremble-dt*1.6);
  const r=ph==='porte'?B.fin-T:99;SONS.tension(ph==='porte'?clamp(1-r/Math.max(60,B.duree),0,1):ph==='pillage'?clamp(.4+.6*(T-B.debP)/40,0,1):0,ph==='porte'||ph==='pillage'||ph==='ouvre'||ph==='coffre')}
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/s/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk)){relaisOk=i;qrUrl=null}}))})}

/* ---------- l'état de chaque boîtier ---------- */
function boitiers(T){for(const p of J.values()){let e;
    if(ph==='coffre'||ph==='pillage'||ph==='fuite'||(ph==='police'||ph==='bilan')&&B.poses===NP)e={etat:p.tenu&&ph==='pillage'?'tenu':'',v:p.sac,n:Math.round(Math.sqrt(p.sac/10000)*2.2)};
    else if(ph==='attente')e={etat:'attente',tx:'DANS L’ÉQUIPE'};
    else if(ph==='equipe')e={etat:'attente',tx:TALENTS[p.ta]?TALENTS[p.ta].metier.toUpperCase():'…'};
    else if(!p.actif)e={etat:'absent',tx:'PROCHAINE PORTE'};
    else if(ph==='ouvre'||ph==='police'||ph==='bilan')e={etat:p.ta==='guet'?'brouille':'tenu',tx:ph==='ouvre'?'OUVERT !':'…'};
    else if(p.ta==='guet')e=p.tenu?{etat:'brouille'}:{etat:'veille',pr:p.bat,tx:'BROUILLEUR'};
    else if(p.tenu)e={etat:'tenu'};
    else if(T-p.repT<2.2)e={etat:'repere'};
    else if(p.pret)e={etat:'pret',pr:B.R.expire?clamp(1-(T-p.tPret)/B.R.expire,0,1):1,tx:B.R.expire&&B.R.expire-(T-p.tPret)<12?'PRÊT · '+Math.max(0,Math.ceil(B.R.expire-(T-p.tPret)))+' s':'PRÊT'};
    else e={etat:'travail',pr:p.pr,tx:p.ta==='hack'&&p.seul?'CODE '+p.outil.code:p.tx||'',mono:p.ta==='hack'&&p.seul};
    SCENE.maj(p.id,e)}}

/* ---------- textes par-dessus le décor ---------- */
const hud=$('hud'),c=hud.getContext('2d');let qrUrl=null,qrCv=null;const OR='#f3c552',BLANC='#f4f1e8',ROUGE='#ff4a36',VERT='#45e584';
function taille(){if(!lance)return;SCENE.taille(innerWidth,innerHeight);hud.width=innerWidth;hud.height=innerHeight;B.poses=-1;if(ph!=='attente'&&ph!=='equipe'){const k=Math.round(B.niv);poseBoitiers(k,k>=NP)}}addEventListener('resize',taille);
function lienManette(){const base=location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,''),r=new URLSearchParams(location.search).get('relais');return base+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk)}
function qr(){const u=lienManette();if(u===qrUrl&&qrCv)return qrCv;qrUrl=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=n*k;const x=qrCv.getContext('2d');x.fillStyle='#14161a';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k);return qrCv}
/* le dossier confidentiel posé sur la trappe, avec le QR code */
function dossier(T){const W=hud.width,H=hud.height,h=H*.56,w=h*.84,q=qr(),qs=h*.56;c.save();c.translate(W/2,H*.525);c.rotate(-.025);c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=H*.03;c.shadowOffsetY=H*.012;
  c.fillStyle='#c9a66b';c.beginPath();c.roundRect(-w/2-h*.02,-h/2-h*.02,w+h*.04,h+h*.04,h*.015);c.fill();c.shadowColor='transparent';c.fillStyle='#f4efe2';c.fillRect(-w/2+h*.02,-h/2+h*.03,w-h*.04,h-h*.06);
  ecrit(c,'DOSSIER CONFIDENTIEL',0,-h*.405,h*.075,'#14161a',w*.86);c.fillStyle='#b3271e';c.fillRect(-w*.4,-h*.355,w*.8,h*.006);
  c.imageSmoothingEnabled=false;c.drawImage(q,-qs/2,-h*.325,qs,qs);c.imageSmoothingEnabled=true;
  ecrit(c,'SCANNEZ POUR ENTRER DANS L’ÉQUIPE',0,h*.295,h*.058,'#14161a',w*.86);ecrit(c,relaisOk<0?'Connexion au relais…':'Code '+code+'  ·  sans compte ni application',0,h*.36,h*.042,'#4a4438',w*.86,TEXTE);ecrit(c,'Un téléphone par personne',0,h*.41,h*.036,'#4a4438',w*.86,TEXTE);
  c.restore()}
const cadre=(x,y,w,h,o={})=>{const H=hud.height,r=H*.012;c.fillStyle='rgba(8,10,12,.94)';c.beginPath();c.roundRect(x,y,w,h,r);c.fill();c.strokeStyle=o.col||'#c9a24b';c.lineWidth=Math.max(2,H*.0035);c.beginPath();c.roundRect(x,y,w,h,r);c.stroke();c.strokeStyle='rgba(201,162,75,.28)';c.lineWidth=1;const i=H*.007;c.beginPath();c.roundRect(x+i,y+i,w-2*i,h-2*i,r*.6);c.stroke()};
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},plur=(n,x)=>n+' '+x+(n>1?'s':'');
/* le bandeau du haut : étapes à gauche, consigne au milieu, compte à rebours à droite ; et son rappel retourné en bas */
function bandeau(o){const W=hud.width,H=hud.height,hp=H*.138,x0=W*.012,w=W-2*x0,y0=H*.012,col=o.col||OR,wg=hp*1.75,wd=hp*2.15;
  cadre(x0,y0,w,hp,{col:o.rouge?ROUGE:null});
  /* les quatre portes */
  ecrit(c,o.gauche||'PORTES',x0+wg/2,y0+hp*.27,hp*.22,'#9aa3ab',wg*.86);for(let i=0;i<NP;i++){const X=x0+wg/2+(i-(NP-1)/2)*hp*.36,Y=y0+hp*.64,r=hp*.135,fait=i<B.portes,cur=o.portes&&i===B.d&&!fait;c.beginPath();c.arc(X,Y,r,0,TAU);c.fillStyle=fait?OR:'rgba(255,255,255,.06)';c.fill();c.lineWidth=hp*.03;c.strokeStyle=fait?OR:cur?BLANC:'#5a6068';c.stroke();if(cur){c.beginPath();c.arc(X,Y,r*.38*(1+.25*Math.sin(B.T*5)),0,TAU);c.fillStyle=BLANC;c.fill()}else if(fait){c.strokeStyle='#14161a';c.lineWidth=hp*.035;c.beginPath();c.moveTo(X-r*.45,Y);c.lineTo(X-r*.1,Y+r*.38);c.lineTo(X+r*.5,Y-r*.35);c.stroke()}}
  c.fillStyle='rgba(201,162,75,.3)';c.fillRect(x0+wg,y0+hp*.14,1.5,hp*.72);c.fillRect(x0+w-wd,y0+hp*.14,1.5,hp*.72);
  /* le compte à rebours */
  const ch=o.chrono||['',''];ecrit(c,ch[0],x0+w-wd/2,y0+hp*.25,hp*.2,ch[2]?ROUGE:'#9aa3ab',wd*.86);ecrit(c,ch[1],x0+w-wd/2,y0+hp*.64,hp*.58,ch[2]?ROUGE:BLANC,wd*.86);
  /* la consigne */
  const xm=x0+wg+(w-wg-wd)/2,wm=w-wg-wd-hp*.3,L=o.lignes||[];if(L.length>1){ecrit(c,o.titre,xm,y0+hp*.235,hp*.3,col,wm);L.slice(0,2).forEach((l,i)=>ecrit(c,l,xm,y0+hp*(.52+i*.27),hp*.225,BLANC,wm,TEXTE))}else if(L.length){ecrit(c,o.titre,xm,y0+hp*.33,hp*.42,col,wm);ecrit(c,L[0],xm,y0+hp*.73,hp*.26,BLANC,wm,TEXTE)}else ecrit(c,o.titre,xm,y0+hp*.52,hp*.52,col,wm);
  if(o.bas&&!MUR){const h2=H*.088,w2=Math.min(W*.74,H*1.5);c.save();c.translate(W/2,H-h2/2-H*.012);c.rotate(Math.PI);cadre(-w2/2,-h2/2,w2,h2,{col:o.rouge?ROUGE:null});const avec=ch[1]&&ch[1]!=='?';ecrit(c,o.bas,avec?-h2*.9:0,h2*.04,h2*.5,col,w2-(avec?h2*2.6:h2*.6));if(avec)ecrit(c,ch[1],w2/2-h2*1.05,h2*.05,h2*.62,ch[2]?ROUGE:BLANC,h2*1.7);c.restore()}}
/* grand panneau du haut pour ce qui se lit longuement (gage, bilan) */
function panneau(titre,lg,rappel,o={}){const W=hud.width,H=hud.height,w=Math.min(W*.95,H*1.55),L=lg.flatMap(l=>lignes(l,o.large||70)),zt=H*.085,zl=H*.046,h=zt*1.45+L.length*zl*1.28+H*.04+(o.emo?H*.125:0),col=o.col||OR,e=Math.min(1,(now()-t0-(o.apres||0))*3);if(e<=0)return;
  c.save();c.globalAlpha=e;cadre(W/2-w/2,H*.02,w,h,{col});let y=H*.02+H*.02;if(o.emo){c.font=H*.1+'px '+EMO;c.textAlign='center';c.textBaseline='middle';c.fillText(o.emo,W/2,y+H*.066);y+=H*.125}ecrit(c,titre,W/2,y+zt*.6,zt,col,w*.93);y+=zt*1.3;L.forEach((l,i)=>ecrit(c,l,W/2,y+zl*(.5+i*1.28),zl,BLANC,w*.94,TEXTE));
  if(o.k!==undefined){c.fillStyle='rgba(255,255,255,.14)';c.fillRect(W/2-w/2+H*.012,H*.02+h-H*.012,w-H*.024,H*.005);c.fillStyle=col;c.fillRect(W/2-w/2+H*.012,H*.02+h-H*.012,(w-H*.024)*clamp(o.k,0,1),H*.005)}c.restore();
  if(MUR)return; // au mur, tout le monde lit le panneau du haut
  c.save();c.globalAlpha=e;const h2=H*.095,w2=w*.8;c.translate(W/2,H-h2/2-H*.015);c.rotate(Math.PI);cadre(-w2/2,-h2/2,w2,h2,{col});ecrit(c,rappel,0,h2*.04,H*.054,col,w2*.93);c.restore()}
let conf=[];function confettis(){const H=hud.height;conf=[...Array(170)].map((_,i)=>({x:Math.random()*hud.width,y:-Math.random()*H,v:H*rnd(.12,.3),r:Math.random()*6,w:rnd(.8,1.5),c:i%3?['#f3c552','#ffe7a0','#c9a24b'][i%3]:'#7fbf8a'}))}
function dessineConf(dt){const H=hud.height;for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;if(q.y>H+20)continue;c.save();c.translate(q.x+Math.sin(q.r)*H*.02,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-H*.011*q.w,-H*.006*q.w,H*.022*q.w,H*.012*q.w);c.restore()}}
/* lumière d'ambiance : coins sombres, rouge de l'alarme, bleu et rouge de la police */
function ambiance(T){const W=hud.width,H=hud.height;let g=c.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,Math.hypot(W,H)*.56);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');c.fillStyle=g;c.fillRect(0,0,W,H);
  const al=clamp(1-(T-B.alarme)/1.6,0,1);if(al>0){g=c.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,Math.hypot(W,H)*.55);g.addColorStop(0,'rgba(255,30,10,0)');g.addColorStop(1,'rgba(255,30,10,'+(.55*al*(.6+.4*Math.sin(T*22)))+')');c.fillStyle=g;c.fillRect(0,0,W,H)}
  let po=ph==='police'?1:ph==='pillage'?clamp(1-(B.finP-T)/7,0,1)*.8:0;if(po>0){const s=Math.sin(T*9)>0;for(const[x,k]of[[0,s?'40,90,255':'255,40,20'],[W,s?'255,40,20':'40,90,255']]){g=c.createRadialGradient(x,H/2,0,x,H/2,W*.62);g.addColorStop(0,'rgba('+k+','+(.6*po)+')');g.addColorStop(1,'rgba('+k+',0)');c.fillStyle=g;c.fillRect(0,0,W,H)}}}
function textes(T,dt){const W=hud.width,H=hud.height;c.clearRect(0,0,W,H);ambiance(T);const n=J.size,m=B.msg&&T-B.msg.t<(B.msg.rouge?3.4:3)?B.msg:null,chrono=()=>{const r=B.fin-T;return['POLICE DANS',mmss(r),r<30&&(r<10||r%1<.6)]};
  if(ph==='attente'){const t=departA?Math.max(0,Math.ceil(departA-T)):0;dossier(T);
    bandeau({titre:'LE GRAND BRAQUAGE',gauche:'4 PORTES',lignes:[!SONS.ac&&T%9<3?'Cliquez sur « Plein écran et son »':n?plur(n,'complice')+(n<2?' : à plusieurs, c’est bien plus drôle':plein?' : équipe au complet':' : on peut encore entrer dans l’équipe'):'Un talent par téléphone. Une porte ne s’ouvre que tous ensemble.'],chrono:[n?'DÉPART DANS':'RECORD',n?t+' s':B.record?euros(B.record):'—'],bas:n?'Départ dans '+t+' s':'Scannez pour entrer dans l’équipe'})}
  else if(ph==='equipe')bandeau({titre:'À CHACUN SON TALENT',lignes:['Lisez la fiche arrivée sur votre téléphone, et placez-vous près de votre boîtier.','Une porte ne s’ouvre que si tout le monde tient son verrou au même instant.'],chrono:['DÉPART DANS',Math.max(0,Math.ceil(EQUIPE-(T-t0)))+' s'],bas:'Lisez votre fiche'})
  else if(ph==='porte'){const L=enJeu(),np=L.filter(p=>p.pret).length,nt=L.filter(p=>p.tenu).length,G=guets(L),g=G.length,o={titre:'PORTE '+(B.d+1)+' · '+PORTES[B.d][0],portes:1,chrono:chrono()};
    if(m){o.titre=m.x;o.lignes=[];o.col=m.rouge?ROUGE:VERT;o.rouge=m.rouge;o.bas=m.x}
    else if(np<L.length){o.lignes=['Préparez vos verrous : '+np+' sur '+L.length+(np>1?' sont prêts.':' est prêt.')+(g?' '+et(G)+(g>1?' voient les caméras.':' voit la caméra.'):''),g?'Sous le faisceau de la caméra, on ne touche à rien !':'Puis tenez tous en même temps.'];o.bas='Préparez vos verrous : '+np+' sur '+L.length}
    else{o.col=VERT;o.lignes=nt?[nt+' sur '+L.length+' tiennent… TOUS EN MÊME TEMPS !']:['Comptez « 3, 2, 1 » et tenez tous EN MÊME TEMPS'+(g?', pendant que '+et(G)+(g>1?' brouillent les caméras.':' brouille la caméra.'):'.')];o.titre=nt?'TENEZ BON !':'TOUS PRÊTS !';o.bas=nt?nt+' sur '+L.length+' tiennent':'3, 2, 1… tenez tous ensemble !'}
    bandeau(o)}
  else if(ph==='ouvre'){const der=B.d>=NP-1;bandeau({titre:der?'LE COFFRE EST OUVERT !':'PORTE OUVERTE !',col:VERT,lignes:[der?'Tout l’or de la banque est à vous…':'On descend. Encore '+plur(NP-1-B.d,'porte')+'.'],chrono:['POLICE DANS',mmss(B.fin-T)],bas:der?'Le coffre est ouvert !':'Porte ouverte !'})}
  else if(ph==='coffre'){const G=guets(actifs()),g=G.length;panneau('LA SALLE DE L’OR',['Tapotez votre téléphone pour remplir votre sac. Plus on reste, plus ça rapporte : liasses, lingots, puis diamants.','Pour s’enfuir, TOUT LE MONDE garde le doigt sur « On file ! » au même instant.',g?'La police ? Il n’y a que '+et(G)+' qui la '+(g>1?'voient':'voit')+' arriver. Si elle est là avant votre départ, tout est perdu.':'Surveillez la police sur vos téléphones. Si elle est là avant votre départ, tout est perdu.'],'Remplissez vos sacs… et filez à temps',{k:(T-t0)/COFFRE})}
  else if(ph==='pillage'){const L=actifs(),nt=L.filter(p=>p.tenu).length,G=guets(L),g=G.length,v=valeur(T),manque=L.filter(p=>!p.tenu).map(p=>p.n),o={titre:'BUTIN : '+euros(B.butin),gauche:'COFFRE OUVERT',chrono:['POLICE','?',false]};
    if(m&&m.or){o.titre=m.x;o.lignes=[]}else if(nt)o.lignes=[nt+' sur '+L.length+' veulent filer. On attend '+manque.slice(0,3).join(', ')+(manque.length>3?'…':'')+' !'];else o.lignes=[v[2][0]+v[2].slice(1).toLowerCase()+' : '+v[3]+'. '+(g?'Demandez à '+G.join(' ou ')+' où est la police !':'Surveillez la police sur vos téléphones !')];
    o.bas=nt?nt+' sur '+L.length+' veulent filer':'Butin : '+euros(B.butin);bandeau(o)}
  else if(ph==='fuite'){dessineConf(dt);bandeau({titre:'ÉVASION RÉUSSIE !',col:VERT,gauche:'COFFRE VIDÉ',lignes:['Butin : '+euros(B.butin)+(B.nouveau?'. Nouveau record de la maison !':'.')],chrono:['POLICE','trop tard'],bas:'Évasion réussie !'})}
  else if(ph==='police'){const g=B.gage,N=B.coupables.map(p=>p.n),qui=N.length>1?N.slice(0,-1).join(', ')+' et '+N[N.length-1]:N[0]||'Le plus jeune',pl=N.length>1;
    let tx=g[1].replace('{n}',qui);if(pl)tx=tx.replace(/ (garde|pose|imite|plaide|avoue|donne|fait|mime|parle|sert|dénonce|chante|reste|joue|rejoue|enfile|danse) /,(q,v)=>' '+({fait:'font',sert:'servent',reste:'restent'}[v]||v+'nt')+' ');
    panneau('LA POLICE EST LÀ !',[tx,B.raison==='trop gourmand'?(pl?'Ils n’avaient':qui+' n’avait')+' pas le doigt sur « On file ! ». Tout le butin est confisqué.':B.portes+' porte'+(B.portes>1?'s':'')+' sur '+NP+' : la police a été plus rapide.'],'Gage pour '+qui,{emo:g[0],col:ROUGE,apres:2,k:(T-t0-2)/(POLICE-2)})}
  else if(ph==='bilan'){if(B.gagne)dessineConf(dt);const L=actifs(),riche=[...L].sort((a,b)=>b.sac-a.sac)[0],vif=L.filter(p=>p.temps.length).sort((a,b)=>a.temps.reduce((x,y)=>x+y,0)/a.temps.length-b.temps.reduce((x,y)=>x+y,0)/b.temps.length)[0],chaud=[...L].sort((a,b)=>(b.vus*2+b.errs)-(a.vus*2+a.errs))[0];
    panneau(B.gagne?'CASSE RÉUSSI : '+euros(B.butin):'CASSE RATÉ',[B.gagne?(B.nouveau?'Nouveau record de la maison !':'Record de la maison : '+euros(B.record)+'.'):B.portes+' porte'+(B.portes>1?'s':'')+' sur '+NP+' ouverte'+(B.portes>1?'s':'')+'. '+(B.record?'Record de la maison : '+euros(B.record)+'.':'Le coffre attend toujours.'),
      ...(A=>A.length>2?[A.slice(0,2).join('   ·   '),A[2]]:[A.join('   ·   ')])([B.gagne&&riche&&riche.sac?'Le plus gourmand : '+riche.n:'',vif?'Doigts d’or : '+vif.n:'',chaud&&chaud.vus*2+chaud.errs?'Tête brûlée : '+chaud.n:''].filter(Boolean)),'Nouveau casse dans '+Math.max(0,Math.ceil(BILAN+8-(T-t0)))+' s, avec de nouveaux talents. On peut encore scanner.'].filter(Boolean),B.gagne?'Butin : '+euros(B.butin):'Casse raté',{col:B.gagne?VERT:OR,k:(T-t0)/BILAN})}}

/* ---------- boucle ---------- */
let derT=now(),nImg=0,fin3D=1,lent=0;
/* ordinateur modeste : si l'image saccade, on coupe d'abord les lueurs, puis la 3D est calculée moins finement */
function allege(d){if(d>.5)return;lent=d>.03?lent+1:Math.max(0,lent-2);if(lent>50){lent=0;if(SCENE.lueur&&SCENE.comp)SCENE.lueur=false;else if(fin3D>.5){fin3D=Math.max(.5,fin3D-.17);SCENE.finesse(fin3D)}}}
function image(){const T=now(),dt=clamp(T-derT,0,.1);if(!window.__banc)allege(T-derT);derT=T;tick(dt);boitiers(T);nImg++;textes(T,dt);
  const r=ph==='porte'?B.fin-T:99,al=clamp(1-(T-B.alarme)/1.6,0,1);
  SCENE.rendu(T,dt,{niv:B.niv,ouv:B.ouv,accord:ph==='porte'||ph==='pillage'?B.accord:ph==='ouvre'?1:0,alarme:Math.max(al,ph==='porte'&&r<20?.35+.2*Math.sin(T*6):0),police:ph==='police'?1:ph==='pillage'?clamp(1-(B.finP-T)/6,0,1):0,tremble:B.tremble+(ph==='ouvre'&&T-t0<OUV?.25:0)})}
function boucle(){if(!window.__pause)image();requestAnimationFrame(boucle)}
let lance=false;const lancement=()=>{if(lance)return;lance=true;SCENE.construit();taille();relais();requestAnimationFrame(boucle)};
Promise.all(['400 20px Titre','600 20px Texte','400 20px Mono'].map(f=>document.fonts.load(f))).then(lancement,lancement);setTimeout(lancement,3000);
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SONS.demarre();if(ph!=='attente'&&ph!=='bilan')SONS.musique(1);const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
const majN=()=>$('niveau').textContent='Niveau : '+REGL[regl][0].toLowerCase();majN();$('niveau').onclick=()=>{regl=(regl+1)%3;ls('bq_regl',regl);majN()};
$('nouveau').onclick=()=>{code=gen();ls('bq_code',code);for(const p of J.values())fermeDirect(p);J.clear();departA=0;SCENE.reinit();B.niv=0;B.ouv=[0,0,0,0];B.poses=-1;SONS.musique(0);phase('attente');relais()};
GEOGAME.salon({ph:()=>ph,n:()=>J.size,passe:'equipe coffre fuite police bilan',lance(){departA=now()},saute(){t0-=999}}); // touches communes : → lance la partie ou passe l'attente en cours
window.__ecran={J,B,recoit,geste,nouveau,casse,debutPorte,ouvre,arrete,fuite,phase,image,tous,prend,angleCam,get ph(){return ph},get code(){return code},get relaisOk(){return relaisOk},get nImg(){return nImg},avance(s){t0-=s;if(departA)departA-=s}};
}
