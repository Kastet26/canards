/* Minuit partout, de bout en bout : le PC du salon (avec un faux Spotify, jukebox/outils/faux-spotify.mjs), la télé dont l'horloge avance de 7 secondes,
   le vidéoprojecteur au sol, la télécommande de l'hôte et les téléphones de deux invités (l'un retarde de 4 secondes, l'autre ne peut pas demander
   l'heure au site). Site sur 8800 (npx http-server -p 8800 -c-1), relais local sur 8899 (cachee/outils/broker.mjs).
     node tminuit.mjs                 tous les contrôles (sept minutes environ : deux répétitions générales et un vrai minuit)     CAP=dossier : captures
     PARTIE=eclats node tminuit.mjs   rien ne clignote : le compte à rebours et le feu d'artifice, image par image, case par case
     PARTIE=son node tminuit.mjs      les sons : le niveau de sortie de la dernière minute et du feu d'artifice, calculé hors ligne */
import {createRequire} from 'module';import {fauxSpotify} from '../../jukebox/outils/faux-spotify.mjs';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',REL='ws://127.0.0.1:8899',RL='relais='+encodeURIComponent(REL),CAP=process.env.CAP?process.env.CAP.replace(/\/?$/,'/'):'',PARTIE=process.env.PARTIE||'';
const b=await chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
let rates=0;const ok=(c,t)=>{if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)},dort=ms=>new Promise(f=>setTimeout(f,ms));
const suit=(p,n)=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',n,String(e).slice(0,300))});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|404|spotify|Failed to load|WebSocket|AudioContext/i.test(m.text())){rates++;console.log('console',n,m.text().slice(0,200))}})};
const attend=(p,f,t,arg,ms=12000)=>p.waitForFunction(f,arg,{timeout:ms}).then(()=>ok(true,t),()=>ok(false,t));
const cap=async(p,n)=>{if(CAP)await p.screenshot({path:CAP+n+'.jpg',type:'jpeg',quality:86,timeout:9000}).catch(()=>console.log('  (capture '+n+' manquée)'))};
const VIDE='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0;background:#31364f"><script src="/lib/minuit.js"></script>';

/* ---------- rien ne clignote. L'horloge de la page est tenue par le banc : chaque image du ciel est calculée comme sur une machine rapide, puis réduite
   à douze cases. Dans une case, un éclat est un aller-retour de clarté d'au moins un dixième (la mesure des règles d'accessibilité) ; on en tolère
   un par seconde, pas plus. Les chiffres et les mots, posés par-dessus, ne changent qu'une fois par seconde, en fondu. ---------- */
if(PARTIE==='eclats'){
  for(const [mode,w,h,dep,duree] of [['mur',640,360,'2026-12-31T23:59:47+01:00',95],['sol',640,400,'2026-12-31T23:59:47+01:00',40],['tel',360,720,'2026-12-31T23:59:47+01:00',40]]){
    const c=await b.newContext({viewport:{width:w,height:h},timezoneId:'Europe/Paris'}),p=await c.newPage();suit(p,'eclats');await p.clock.install({time:new Date(dep)});await p.clock.pauseAt(new Date(+new Date(dep)+1000));
    await p.route('**/vide.html',r=>r.fulfill({contentType:'text/html',body:VIDE}));await p.goto(B+'vide.html');await p.waitForFunction(()=>window.MINUIT);
    await p.evaluate(mode=>{MINUIT.outils.H.sans=true;const t0=new Date(2027,0,1).getTime();window.__L=[];MINUIT.plan({n:'m'+t0,t0,av:480,fin:300},{mode,plein:()=>true,ac:()=>null});
      setInterval(()=>{const R=MINUIT.outils.R;if(R)R.vuChef=Date.now();if(!R||!R.sc||R.sc.__vu)return;R.sc.__vu=1;R.sc.budget=1;const f=R.sc.image,k=document.createElement('canvas');k.width=64;k.height=36;const x=k.getContext('2d',{willReadFrequently:true}),lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
        R.sc.image=(...a)=>{f(...a);x.drawImage(R.sc.toile,0,0,64,36);const d=x.getImageData(0,0,64,36).data,L=[];
          for(let cy=0;cy<3;cy++)for(let cx=0;cx<4;cx++){let s=0;for(let y=cy*12;y<cy*12+12;y++)for(let x2=cx*16;x2<cx*16+16;x2++){const q=(y*64+x2)*4;s+=.2126*lin(d[q])+.7152*lin(d[q+1])+.0722*lin(d[q+2])}L.push(s/192)}
          __L.push([Math.round((MINUIT.heure()-R.P.t0)),L])}},100)},mode);
    for(let t=0;t<duree*1000;t+=1000)await p.clock.runFor(1000);
    const S=await p.evaluate(()=>__L);let pire=0,ou='',haut=0;
    /* par case : les changements de sens d'au moins 0,1 ; deux changements opposés font un éclat */
    for(let k=0;k<12;k++){const E=[];let ref=S[0][1][k],sens=0;for(const[t,L]of S){haut=Math.max(haut,L[k]);const d=L[k]-ref;if(Math.abs(d)>=.1&&Math.min(L[k],ref)<.8){const s=Math.sign(d);if(s!==sens){E.push(t);sens=s}ref=L[k]}else if(sens&&Math.sign(d)===sens)ref=L[k]}
      for(let i=0;i<E.length;i++){let n=0;for(let j=i;j<E.length&&E[j]-E[i]<1000;j++)n++;const ecl=Math.floor(n/2);if(ecl>pire){pire=ecl;ou='case '+k+' vers '+(E[i]/1000).toFixed(1)+' s'}}}
    ok(S.length>duree*40,mode+' : '+S.length+' images sur '+duree+' s (de '+(S[0][0]/1000).toFixed(0)+' à '+(S[S.length-1][0]/1000).toFixed(0)+' s autour du zéro)');
    ok(pire<=1,mode+' : au plus '+pire+' éclat par seconde dans une case'+(ou?' ('+ou+')':'')+', clarté la plus haute d’une case '+haut.toFixed(2));await c.close()}
  await b.close();console.log(rates?rates+' contrôle(s) raté(s)':'Tout est bon.');process.exit(rates?1:0)}

/* ---------- les sons, calculés hors ligne (OfflineAudioContext) : le niveau le plus haut et le niveau moyen de chaque passage ---------- */
if(PARTIE==='son'){const c=await b.newContext(),p=await c.newPage();suit(p,'son');await p.route('**/vide.html',r=>r.fulfill({contentType:'text/html',body:VIDE}));await p.goto(B+'vide.html');await p.waitForFunction(()=>window.MINUIT);
  const R=await p.evaluate(async()=>{const{SONS,table,programme}=MINUIT.outils,mesure=async(d,f)=>{const a=new OfflineAudioContext(2,44100*d,44100),B=table(a);f(B,a);const buf=await a.startRendering(),x=buf.getChannelData(0);let pic=0,s=0,nan=0;for(let i=0;i<x.length;i++){const v=Math.abs(x[i]);if(!(v>=0))nan++;if(v>pic)pic=v;s+=v*v}return{pic:+pic.toFixed(3),moy:+Math.sqrt(s/x.length).toFixed(4),nan}};
    const S=programme({n:'m1',t0:1,av:480,fin:300});
    return{carillon:await mesure(4,B=>SONS.carillon(B,.1)),
      minute:await mesure(22,B=>{SONS.bourdon(B,-38,22);for(let n=20;n>=11;n--)SONS.tic(B,22-n-.001+.001,n%2,.2);for(let n=10;n>=1;n--)SONS.coup(B,22-n,n);SONS.roulement(B,19,3)}),
      zero:await mesure(16,B=>{SONS.zero(B,.1,7);for(const sh of S)if(sh.ty!=='gerbe'&&sh.tb<15)SONS.boum(B,.1+sh.tb+sh.d,sh.s,sh.ty==='crepitant'?1:sh.ty==='kamuro'?2:0,1)}),
      bouquet:await mesure(14,B=>{for(const sh of S)if(sh.ty!=='gerbe'&&sh.tb>=64&&sh.tb<77)SONS.boum(B,sh.tb-64+sh.d,sh.s,sh.ty==='crepitant'?1:sh.ty==='kamuro'?2:0,1)})}});
  for(const k in R){const m=R[k];ok(m.nan===0&&m.pic>.05&&m.pic<=1&&m.moy>.005,k+' : niveau le plus haut '+m.pic+', moyen '+m.moy+(m.pic>1?' (sature)':''))}
  await b.close();console.log(rates?rates+' contrôle(s) raté(s)':'Tout est bon.');process.exit(rates?1:0)}

const Fx=fauxSpotify({duree:400});let soiree='';
/* retard : l'horloge de l'appareil est décalée d'autant de millisecondes (un PC qui avance, un téléphone qui retarde) */
const ecran=async(nom,w,h,r,{spotify,decale}={})=>{const c=await b.newContext({viewport:{width:w,height:h},timezoneId:'Europe/Paris'}),p=await c.newPage();suit(p,nom);
  if(decale)await c.addInitScript(d=>{const f=Date.now;Date.now=()=>f()+d},decale);
  if(soiree)await c.addInitScript(v=>{try{if(!localStorage.getItem('geogame_soiree'))localStorage.setItem('geogame_soiree',v)}catch(e){}},soiree);
  if(spotify){await c.route(/spotify\.com|scdn\.co/,Fx.vers);await c.addInitScript(()=>{try{localStorage.setItem('st_cid','0123456789abcdef0123456789abcdef');localStorage.setItem('st_tok',JSON.stringify({access:'A',refresh:'R',exp:Date.now()+3600e3,droits:'playlist-modify-private'}))}catch(e){}})}
  DEC.set(p,decale||0);await p.goto(B+'ensemble/?r='+r+'&calme&'+RL);await p.waitForFunction(()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.MINUIT_E,null,{timeout:30000});await espionne(p);return p};
/* on note ce que l'écran demande aux lampes et les sons qu'il joue */
const espionne=p=>p.evaluate(()=>{window.__lum=[];for(const k of['ambiance','auto','signe','tempo']){const f=LUM[k].bind(LUM);LUM[k]=(...a)=>{__lum.push(k+' '+a.map(x=>typeof x==='object'?(x.n||JSON.stringify(x)):x).join(' '));return f(...a)}}
  window.__sons=[];const S=MINUIT.outils.SONS;for(const k in S){const f=S[k];S[k]=(...a)=>{__sons.push(k);return f(...a)}}});
const tel=async(nom,{decale,sansHeure}={})=>{const c=await b.newContext({...devices['Galaxy S9+'],hasTouch:true,timezoneId:'Europe/Paris'}),p=await c.newPage();suit(p,nom);
  if(decale)await c.addInitScript(d=>{const f=Date.now;Date.now=()=>f()+d},decale);
  if(sansHeure)await c.route('**/lib/minuit.js',r=>r.request().method()==='HEAD'?r.abort():r.continue());DEC.set(p,decale||0);return p};
const cadre=(p,d)=>p.frames().find(f=>f!==p.mainFrame()&&f.url().split('?')[0].endsWith('/'+d));
/* où en est une page : son plan, sa phase, l'heure exacte qu'elle croit, ce qu'elle montre */
const vu=p=>p.evaluate(()=>{const M=window.MINUIT,c=M&&M.cours,e=document.getElementById('minuit'),pa=document.getElementById('minuit-p');
  return{n:c?c.n:'',ph:c?c.ph:'',r:c?c.r:0,h:M?M.heure():0,q:M?M.horloge.q:-1,grand:!!(e&&e.classList.contains('mi-la')),phE:e?e.dataset.ph:'',pastille:!!(pa&&pa.classList.contains('mi-la')),
    dix:e?e.querySelector('.mi-dix').textContent:'',mot:e?e.querySelector('.mi-mot').textContent:'',an:e?e.querySelector('.mi-an').textContent:'',gros:e?e.querySelector('.mi-gros').textContent:''}});
const phase=(p,ph,ms=90000)=>p.waitForFunction(ph=>{const c=window.MINUIT&&MINUIT.cours;return c&&c.ph===ph},ph,{timeout:ms,polling:100}).then(()=>true,()=>false);
const sans=(p,ms=15000)=>p.waitForFunction(()=>!(window.MINUIT&&MINUIT.cours)&&!document.getElementById('minuit')&&!document.getElementById('minuit-p'),null,{timeout:ms}).then(()=>true,()=>false);
/* l'erreur de l'heure exacte d'une page, en millisecondes : le banc sait de combien il a décalé l'horloge de l'appareil (le site et le banc sont sur la même machine) */
const DEC=new Map(),ecart=p=>p.evaluate(d=>Math.round(MINUIT.heure()-Date.now()+d),DEC.get(p)||0);

/* ---------- la soirée : trois écrans, la télécommande, deux invités ---------- */
console.log('— la soirée s’installe');
const pc=await ecran('pc',3440,1440,'salon',{spotify:true});soiree=await pc.evaluate(()=>localStorage.getItem('geogame_soiree'));
const tv=await ecran('tv',1920,1080,'tele',{decale:7300}),sol=await ecran('sol',1280,800,'sol'),E=[pc,tv,sol],NOMS=['salon','télé','sol'];
await attend(pc,()=>ENSEMBLE.autres.filter(e=>e.r&&e.mi).length===2,'les trois écrans se voient et connaissent Minuit partout');
ok(await pc.evaluate(()=>MINUIT_E.chef)&&!(await tv.evaluate(()=>MINUIT_E.chef))&&!(await sol.evaluate(()=>MINUIT_E.chef)),'le chef est l’écran du salon, et lui seul');
const jb=cadre(pc,'jukebox/');await jb.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.relaisOk>=0,null,{timeout:30000});
await jb.evaluate(([t,p])=>{__ecran.JUKE.ajoute(t,p);__ecran.JUKE.demarre()},[{id:Fx.CAT[0].id,ti:Fx.CAT[0].name,ar:Fx.CAT[0].artists.map(a=>a.name).join(', '),im:Fx.CAT[0].album.images[0].url.split('/').pop(),mi:Fx.CAT[0].album.images[2].url.split('/').pop(),d:400,x:0},{id:'inv0',n:'Léa',c:0}]);
await jb.waitForFunction(()=>__ecran.JUKE.ph==='joue',null,{timeout:15000});
const lienTele=await pc.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0)),lienInv=await pc.evaluate(()=>APPLIS.lienSoiree(0));
const hote=await tel('hote');await hote.goto(lienTele);await hote.waitForSelector('.ecran',{timeout:15000});
await hote.waitForSelector('#muVol:not([hidden])',{timeout:12000});await hote.$eval('#muV',e=>{e.value=50;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});
await jb.waitForFunction(()=>__ecran.JUKE.lec&&__ecran.JUKE.lec.vol===50,null,{timeout:8000});const volJ=()=>jb.evaluate(()=>__ecran.JUKE.lec.vol);
/* le premier clic de l'hôte sur l'écran du salon : son haut-parleur est ouvert */
await pc.evaluate(()=>ENSEMBLE.audio());await attend(pc,()=>ENSEMBLE.ac&&ENSEMBLE.ac.state==='running','le son de l’écran du salon est ouvert');
const inv=await tel('invite',{decale:-4000});await inv.goto(lienInv);await inv.fill('#nom','Élodie');await inv.click('#go');await inv.waitForURL(/\/salon\/m\.html/,{timeout:15000});
const inv2=await tel('invite2',{decale:2500,sansHeure:true});await inv2.goto(lienInv);await inv2.fill('#nom','Marc');await inv2.click('#go');await inv2.waitForURL(/\/salon\/m\.html/,{timeout:15000});ok(true,'deux invités à l’accueil de leur téléphone');

/* ---------- la télécommande ---------- */
console.log('— la télécommande');
await hote.waitForSelector('#sMi:not([hidden]) #miEtat',{timeout:10000}).then(()=>ok(true,'la rubrique « Minuit partout »'),()=>ok(false,'la rubrique « Minuit partout »'));
ok(await hote.evaluate(()=>{const a=document.getElementById('sAl'),m=document.getElementById('sMi');return!!a&&a.nextElementSibling===m}),'elle est rangée après les alertes');
ok(/Aucun rendez-vous/.test(await hote.textContent('#miEtat b'))&&!(await hote.isChecked('#sMi .bascule input')),'pas de rendez-vous au départ (on n’est pas le 31 décembre)');
await hote.locator('#sMi').scrollIntoViewIfNeeded();await cap(hote,'tele-minuit');

/* ---------- l'heure exacte : chaque écran la demande au site ---------- */
console.log('— l’heure');
await dort(2500);await Promise.all(E.map(p=>p.evaluate(()=>MINUIT.horloge.q>=2||MINUIT.synchro())));
for(let i=0;i<3;i++){const e=await ecart(E[i]),q=await E[i].evaluate(()=>MINUIT.horloge.q);ok(q>=2&&Math.abs(e)<150,'écran '+NOMS[i]+' : heure du site (qualité '+q+'), à '+e+' ms de la vraie'+(i===1?' alors que son horloge avance de 7,3 s':''))}

/* ---------- la répétition générale ---------- */
console.log('— répétition générale');
/* un jeu tourne sur la télé : il devra céder la place à moins une */
await tv.evaluate(()=>__ensemble.lance('soiree/?jeu=statues'));await attend(tv,()=>ENSEMBLE.jeu,'un jeu tourne sur la télé');
await hote.click('#sMi button:has-text("Répétition générale")');const tDep=Date.now();
await attend(pc,()=>MINUIT.cours&&MINUIT.cours.es===1,'le salon suit la répétition',null,8000);
await Promise.all(E.map(p=>phase(p,'approche',8000)));const A=await Promise.all(E.map(vu));
ok(A.every(a=>a.n===A[0].n&&a.n[0]==='e')&&A.every(a=>a.ph==='approche'),'les trois écrans suivent le même rendez-vous d’essai ('+A[0].n+'), zéro dans '+Math.round(A[0].r)+' s');
await dort(1500);const A2=await Promise.all(E.map(vu));
ok(A2[0].pastille&&!A2[0].grand&&A2[1].pastille&&!A2[1].grand,'salon et télé : une pastille dans un coin, le reste de l’écran continue');ok(A2[2].grand,'sol (rien d’autre à montrer) : le ciel en grand dès l’approche');
ok(await tv.evaluate(()=>ENSEMBLE.jeu),'le jeu de la télé continue pendant l’approche');
ok(/Zéro dans/.test(await hote.textContent('#miEtat span'))&&/Répétition/.test(await hote.textContent('#miEtat b')),'la télécommande : « '+await hote.textContent('#miEtat b')+' », « '+await hote.textContent('#miEtat span')+' »');
await cap(pc,'approche-salon');await cap(sol,'approche-sol');
await attend(inv,()=>{const p=document.getElementById('minuit-p');return p&&p.classList.contains('mi-la')},'téléphone d’Élodie : la pastille du compte à rebours',null,15000);
await attend(inv2,()=>{const p=document.getElementById('minuit-p');return p&&p.classList.contains('mi-la')},'téléphone de Marc : la pastille aussi',null,15000);await cap(inv,'approche-telephone');
await attend(hote,()=>{const p=document.getElementById('minuit-p');return p&&p.classList.contains('mi-la')},'télécommande : la pastille aussi',null,8000);

/* moins une : tout bascule */
await Promise.all([...E,inv,inv2].map(p=>phase(p,'minute',40000)));await dort(1300);const Mi=await Promise.all(E.map(vu));
ok(Mi.every(a=>a.grand&&a.phE==='minute'),'à moins une, les trois écrans montrent le ciel et l’anneau');
ok(!(await tv.evaluate(()=>ENSEMBLE.jeu)),'le jeu de la télé s’est arrêté');
const Ti=await Promise.all([inv,inv2].map(vu));ok(Ti.every(a=>a.grand&&a.phE==='minute'),'les deux téléphones basculent aussi');
ok(await hote.evaluate(()=>!document.querySelector('#minuit.mi-la')&&!!document.querySelector('#minuit-p.mi-la')),'la télécommande garde ses boutons : seulement la pastille');
await cap(pc,'minute-salon');await cap(tv,'minute-tele');await cap(sol,'minute-sol');await cap(inv,'minute-telephone');
await attend(pc,()=>MINUIT_E.vol&&MINUIT_E.vol.mis<30,'le juke-box baisse pendant la dernière minute',null,6000);await jb.waitForFunction(()=>__ecran.JUKE.lec.vol<30,null,{timeout:6000}).catch(()=>{});const v1=await volJ();ok(v1>=20&&v1<=25,'volume du juke-box : 50 → '+v1+(v1>=20&&v1<=25?'':' '+JSON.stringify(await pc.evaluate(()=>[MINUIT_E.vol,ENSEMBLE.musique(),MINUIT.cours]))+' '+JSON.stringify(await jb.evaluate(()=>[document.getElementById('vol').value,__ecran.role,__ecran.E&&__ecran.E.vo,__ecran.JUKE.lec&&__ecran.JUKE.lec.vol]))));if(process.env.COURT)process.exit(0);
ok((await pc.evaluate(()=>__lum)).some(x=>/^ambiance Minuit approche 3/.test(x)),'les lampes passent au bleu nuit (demandé par le salon seulement)');
ok(!(await tv.evaluate(()=>__lum.length))&&!(await sol.evaluate(()=>__lum.length)),'ni la télé ni le sol ne touchent aux lampes');

/* l'heure : tout le monde compte la même seconde */
const tous=[pc,tv,sol,inv,inv2,hote],QUI=['salon','télé','sol','Élodie','Marc','télécommande'];
for(const tour of[1,2]){const X=await Promise.all(tous.map(ecart)),mn=Math.min(...X),mx=Math.max(...X);ok(mx-mn<250,'les six appareils sont à '+(mx-mn)+' ms les uns des autres (erreur de chacun : '+X.map((x,i)=>QUI[i]+' '+x).join(', ')+')');await dort(4000)}
const Q=await Promise.all(tous.map(p=>p.evaluate(()=>MINUIT.horloge.q)));ok(Q[3]>=2&&Q[4]===1,'Élodie a l’heure du site (qualité '+Q[3]+') ; Marc, qui ne peut pas la demander, prend celle des écrans (qualité '+Q[4]+')');

/* les dix dernières secondes */
await Promise.all([...E,inv].map(p=>phase(p,'dix',60000)));await dort(1200);
/* chaque appareil affiche le chiffre de sa propre heure (elles sont les mêmes à un dixième près, contrôlé plus haut) ; lus l'un après l'autre, deux chiffres peuvent différer d'une seconde */
const D=[];for(const p of[...E,inv,inv2]){await p.bringToFront();await dort(350);D.push(await vu(p))}ok(D.every(a=>a.phE==='dix'&&/^([1-9]|10)$/.test(a.dix)&&+a.dix>=Math.ceil(a.r)&&+a.dix<=Math.ceil(a.r)+2),'écrans et téléphones affichent le chiffre de leur heure, à une ou deux images près (le banc dessine lentement) : '+D.map(a=>a.dix+' ('+a.r.toFixed(1)+' s)').join(', '));
await cap(pc,'dix-salon');await cap(tv,'dix-tele');await cap(sol,'dix-sol');await cap(inv,'dix-telephone');
const v2=await volJ();ok(v2>=5&&v2<=7,'volume du juke-box pendant les dix secondes : '+v2);

/* zéro */
await Promise.all([...E,inv,inv2].map(p=>phase(p,'fete',20000)));const tZero=Date.now();await dort(2500);
const Z=await Promise.all([...E,inv,inv2].map(vu));ok(Z.every(a=>a.phE==='fete'),'à zéro, le feu d’artifice partout');
ok(Z[0].mot==='Bonne\u00a0année'&&Z[0].an==='2027'&&Z[1].an==='2027'&&Z[3].an==='2027','la répétition dit les mots du vrai soir : « '+Z[0].mot+' '+Z[0].an+' »');
ok(/2027/.test(Z[2].gros),'au sol, le vœu est écrit en haut et à l’envers en bas : « '+Z[2].gros+' »');
await cap(pc,'zero-salon');await cap(tv,'zero-tele');await cap(sol,'zero-sol');await cap(inv,'zero-telephone');
const So=await Promise.all(E.map(p=>p.evaluate(()=>__sons)));
ok(['tic','bourdon','coup','roulement','zero','boum'].every(k=>So[0].includes(k)),'le salon a joué le tic-tac, les dix coups, le roulement, la fanfare et les bombes ('+So[0].filter(k=>k==='coup').length+' coups, '+So[0].filter(k=>k==='tic').length+' tics)');
ok(So[0].filter(k=>k==='coup').length===10&&So[0].filter(k=>k==='zero').length===1,'dix coups exactement, une seule fanfare');ok(!So[1].length&&!So[2].length,'la télé et le sol restent muets : un seul écran sonne');
const Lu=await pc.evaluate(()=>__lum);ok(Lu.filter(x=>/^signe \[/.test(x)||/^signe .*ffb030/.test(x)).length>=8,'un battement d’or par seconde sur les lampes pendant les dix secondes ('+Lu.filter(x=>/ffb030/.test(x)).length+')');
ok(Lu.includes('signe minuit')&&Lu.some(x=>/^ambiance artifice 3/.test(x)),'à zéro, les lampes font leur signe de minuit puis prennent les couleurs du feu d’artifice');
/* le même feu d'artifice partout : les bombes à venir éclatent à la même heure sur tous les appareils */
const Pr=await Promise.all([pc,tv,inv].map(p=>p.evaluate(()=>{const R=MINUIT.outils.R;return R.S.filter(s=>s.ty!=='gerbe').slice(0,25).map(s=>[s.tb.toFixed(3),s.u.toFixed(3),s.ty,s.c].join(' ')).join('|')})));
ok(Pr[0]===Pr[1]&&Pr[0]===Pr[2]&&Pr[0].length>200,'le programme du feu d’artifice est le même sur le salon, la télé et un téléphone');
ok(await pc.evaluate(()=>MINUIT.outils.R.sc.gl&&MINUIT.outils.R.sc.n>50),'le ciel est dessiné par la carte graphique, des étincelles en vol');

/* les fusées des invités */
await attend(inv,()=>document.querySelector('#minuit.mi-arme .mi-tir button'),'après quelques secondes, le bouton de tir arrive sur les téléphones',null,12000);await cap(inv,'tir-telephone');
await inv.tap('#minuit .mi-tir button');
await attend(pc,()=>MINUIT.outils.R&&MINUIT.outils.R.S.some(s=>s.nom==='Élodie'),'la fusée d’Élodie part sur l’écran du salon',null,5000);await attend(tv,()=>MINUIT.outils.R&&MINUIT.outils.R.S.some(s=>s.nom==='Élodie'),'et sur la télé',null,5000);
const Fu=await Promise.all([pc,tv,sol].map(p=>p.evaluate(()=>{const R=MINUIT.outils.R,s=R&&R.S.find(s=>s.nom==='Élodie');return s?R.P.t0+s.tb*1000:0})));
ok(Fu.every(x=>x>0)&&Math.max(...Fu)-Math.min(...Fu)<5,'elle éclate à la même heure sur les trois écrans (écart '+(Math.max(...Fu)-Math.min(...Fu)).toFixed(0)+' ms)');
/* l'hôte ouvre le ciel sur sa télécommande et tire aussi */
/* (dans ce navigateur sans fenêtre, seule la page de devant reçoit toutes ses images) */
await hote.bringToFront();await hote.tap('#minuit-p');await attend(hote,()=>document.querySelector('#minuit.mi-la.mi-arme'),'l’hôte touche la pastille : le ciel s’ouvre sur sa télécommande',null,20000);await cap(hote,'ciel-telecommande');
const nb=await tv.evaluate(()=>MINUIT.outils.R?MINUIT.outils.R.S.filter(s=>s.nom!==undefined).length:99);await hote.tap('#minuit .mi-tir button');
await attend(tv,n=>MINUIT.outils.R&&MINUIT.outils.R.S.filter(s=>s.nom!==undefined).length>n,'sa fusée part sur la télé',nb,5000);await hote.evaluate(()=>document.querySelector('#minuit .mi-ferme').click());await attend(hote,()=>!document.querySelector('#minuit.mi-la')&&!!document.querySelector('#minuit-p.mi-la'),'la croix referme le ciel, la pastille revient',null,6000);
await pc.waitForFunction(()=>[...document.querySelectorAll('#minuit .mi-noms b')].some(b=>b.textContent==='Élodie'),null,{timeout:100}).catch(()=>{});
{const n=await pc.evaluate(()=>MINUIT.outils.R?MINUIT.outils.R.S.filter(s=>s.nom==='Élodie').length:-1);ok(n===1,'un appui, une fusée ('+n+')')}await cap(pc,'fusee-salon');

/* la musique revient, puis tout s'efface */
await attend(pc,()=>!MINUIT_E.vol,'treize secondes après zéro, le juke-box retrouve son volume',null,20000);await dort(700);ok(await volJ()===50,'volume du juke-box : '+await volJ());
ok(await Promise.all([...E,inv,inv2].map(p=>sans(p,75000))).then(L=>L.every(x=>x)),'le feu d’artifice de la répétition fini, écrans et téléphones reviennent à la soirée ('+Math.round((Date.now()-tDep)/1000)+' s en tout)');
ok((await pc.evaluate(()=>__lum)).slice(-1)[0]==='auto ','les lampes sont rendues à la soirée');
await attend(hote,()=>/Aucun rendez-vous/.test(document.querySelector('#miEtat b').textContent),'la télécommande revient à « Aucun rendez-vous »',null,8000);
ok(await pc.evaluate(()=>!!__ensemble.zones.length||!!__ensemble.applis.length),'le salon a gardé ses applis');

/* ---------- l'hôte arrête une répétition en route ---------- */
console.log('— arrêt');
await E[0].evaluate(()=>{__sons.length=0;__lum.length=0});
await hote.click('#sMi button:has-text("Répétition générale")');await Promise.all([...E,inv].map(p=>phase(p,'minute',40000)));
await attend(pc,()=>MINUIT_E.vol&&MINUIT_E.vol.mis<30,'deuxième répétition : la dernière minute, le juke-box baisse',null,6000);
await hote.click('#sMi button:has-text("Arrêter la répétition")');
ok(await Promise.all([...E,inv,inv2].map(p=>sans(p,9000))).then(L=>L.every(x=>x)),'« Arrêter la répétition » : écrans et téléphones lâchent le compte à rebours');
await attend(pc,()=>!MINUIT_E.vol,'le volume revient',null,5000);await dort(600);ok(await volJ()===50,'volume du juke-box : '+await volJ());
ok((await pc.evaluate(()=>__lum)).slice(-1)[0]==='auto ','les lampes sont rendues');

/* ---------- un vrai rendez-vous, à l'heure choisie ---------- */
console.log('— rendez-vous à l’heure choisie');
const paris=t=>new Date(t).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'}),hm=paris(Date.now()+4*60e3);
await hote.fill('#sMi input[type=time]',hm);await hote.check('#sMi .bascule input');
await attend(pc,()=>MINUIT.cours&&MINUIT.cours.n[0]==='m'&&MINUIT.cours.ph==='approche','rendez-vous pris à '+hm+' : le salon entre dans l’approche',null,8000);await attend(tv,()=>MINUIT.cours&&MINUIT.cours.n[0]==='m','la télé aussi',null,8000);
const t0V=await pc.evaluate(()=>MINUIT_E.regl.t0);ok(paris(t0V)===hm&&t0V%60000===0&&t0V-Date.now()<5*60e3,'le zéro tombera à '+paris(t0V)+' pile');
ok(/approche/.test(await hote.textContent('#miEtat b')),'la télécommande : « '+await hote.textContent('#miEtat b')+' », « '+await hote.textContent('#miEtat span')+' »');
ok(/son ouvert/.test(await hote.textContent('#miSouci'))===!(await pc.evaluate(()=>ENSEMBLE.ac&&ENSEMBLE.ac.state==='running')),'le rappel « aucun écran n’a le son ouvert » suit l’état du son');
/* le pilote automatique demande minuit : refusé, l'hôte a choisi une autre heure ; puis l'hôte annule */
ok(await pc.evaluate(t=>MINUIT_E.rendezVous(t)===false&&MINUIT_E.attendu(MINUIT_E.regl.t0)===true,t0V+3600e3),'un autre rendez-vous demandé par le pilote ne remplace pas celui de l’hôte');
await hote.click('#sMi button:has-text("Annuler pour ce soir")');ok(await Promise.all(E.map(p=>sans(p,9000))).then(L=>L.every(x=>x)),'« Annuler pour ce soir » : plus rien sur les écrans');
const G=await tv.evaluate(()=>MINUIT_E.regl);ok(G.t0===0&&G.non===t0V,'le rendez-vous refusé est retenu par tous les écrans');
ok(await pc.evaluate(t=>MINUIT_E.rendezVous(t)===false,t0V),'le pilote ne le reprend pas de force');
await hote.fill('#sMi details input >> nth=0','Joyeux anniversaire Léa').catch(()=>{});
await hote.evaluate(()=>{const d=document.querySelector('#miPlus');d.open=true;const i=d.querySelector('input');i.value='Joyeux anniversaire Léa';i.dispatchEvent(new Event('change'))});
await attend(sol,()=>MINUIT_E.regl.mot==='Joyeux anniversaire Léa','le message de l’hôte arrive sur tous les écrans',null,8000);
ok(await pc.evaluate(()=>{const T=MINUIT.textes({t0:Date.now(),mot:MINUIT_E.regl.mot});return T.mot==='Joyeux anniversaire Léa'&&T.an===''}),'il remplace « Bonne année »');
await hote.evaluate(()=>{const i=document.querySelector('#miPlus input');i.value='';i.dispatchEvent(new Event('change'))});

/* ---------- le soir du 31 décembre : un écran allumé à 23 h 58 min 35 s ---------- */
console.log('— le 31 décembre');
{const c=await b.newContext({viewport:{width:1920,height:1080},timezoneId:'Europe/Paris'}),p=await c.newPage();suit(p,'31');/* l'horloge de la page est décalée, sans toucher à ses minuteries (une fausse horloge complète avance par à-coups au banc) */
  await p.addInitScript(t=>{const D=Date,d=t-D.now();class F extends D{constructor(...a){if(a.length)super(...a);else super(D.now()+d)}static now(){return D.now()+d}}window.Date=F},new Date('2026-12-31T23:58:35+01:00').getTime());
  await p.goto(B+'ensemble/?r=tout&calme&'+RL);await p.waitForFunction(()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.MINUIT_E,null,{timeout:30000});await espionne(p);await p.evaluate(()=>ENSEMBLE.audio());
  await attend(p,()=>MINUIT_E.regl.t0===new Date(2027,0,1).getTime(),'le rendez-vous de minuit s’est pris tout seul',null,8000);
  ok(await p.evaluate(()=>MINUIT.horloge.q===0&&Math.abs(MINUIT.heure()-Date.now())<5),'le site dit une tout autre date que l’appareil (trois jours) : l’écran garde la sienne');
  await p.bringToFront();await phase(p,'approche',8000);await dort(1200);const a=await vu(p);ok(a.pastille,'23 h 58 : la pastille « Minuit dans… »');ok(await p.evaluate(()=>document.querySelector('#minuit-p span').textContent)==='Minuit dans','elle dit « Minuit dans »');
  ok(await phase(p,'minute',40000),'23 h 59 : la dernière minute');await dort(1500);
  ok(await phase(p,'fete',70000),'minuit : le feu d’artifice');await dort(1500);const z=await vu(p);ok(z.mot==='Bonne\u00a0année'&&z.an==='2027','« '+z.mot+' '+z.an+' »');await cap(p,'31-minuit');
  const s=await p.evaluate(()=>__sons);ok(s.filter(k=>k==='coup').length===10&&s.includes('zero'),'les dix coups et la fanfare ('+[...new Set(s)].join(' ')+', '+s.filter(k=>k==='coup').length+' coups, son '+await p.evaluate(()=>ENSEMBLE.ac&&ENSEMBLE.ac.state+' '+MINUIT_E.sonneur)+')');
  await dort(15000);const z2=await vu(p);ok(/Bonne année 2027/.test(z2.gros),'un quart de minute après, le vœu monte en haut de l’écran : « '+z2.gros+' »');await cap(p,'31-apres');
  /* l'hôte le refuse : il ne se reprend pas */
  await p.evaluate(()=>MINUIT_E.pose({...MINUIT_E.regl,t0:0,non:MINUIT_E.regl.t0,q:Date.now()}));ok(await sans(p,6000),'refusé par l’hôte, il s’arrête');await c.close()}
{const c=await b.newContext({viewport:{width:1280,height:720},timezoneId:'Europe/Paris'}),p=await c.newPage();suit(p,'31 midi');await p.clock.install({time:new Date('2026-12-31T11:59:50+01:00')});
  await p.goto(B+'ensemble/?r=tout&calme&'+RL);await p.waitForFunction(()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.MINUIT_E,null,{timeout:30000});
  ok(await p.evaluate(()=>MINUIT_E.regl.t0===0),'le 31 avant midi : pas encore de rendez-vous');await attend(p,()=>MINUIT_E.regl.t0===new Date(2027,0,1).getTime(),'à midi, il se prend',null,20000);
  ok(await p.evaluate(()=>MINUIT.cours&&MINUIT.cours.ph==='veille'&&!document.getElementById('minuit')&&!document.getElementById('minuit-p')),'douze heures avant, rien ne se voit');await c.close()}

await b.close();console.log(rates?rates+' contrôle(s) raté(s)':'Tout est bon.');process.exit(rates?1:0);
