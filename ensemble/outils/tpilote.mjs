/* Le pilote automatique de la soirée, de bout en bout : un PC fixe (rôle salon, il tient le programme), un portable (télé puis vidéoprojecteur),
   la télécommande de l'hôte et les téléphones de deux invités. Site sur 8800 (npx http-server -p 8800 -c-1), relais local sur 8899
   (cachee/outils/broker.mjs). Les durées de la soirée sont raccourcies par P.essai (annonce de 10 s au lieu de 3 min, etc.).
     node tpilote.mjs            réglages, programme, puis une soirée en accéléré (environ 6 minutes)
     JEUX=1 node tpilote.mjs     en plus court : seulement « le pilote lance-t-il chaque jeu de sa liste ? » (environ 15 minutes)
     OSCARS=1 node tpilote.mjs   seulement la cérémonie des Oscars menée par le pilote, de l’appel au palmarès (environ 3 minutes)
     ENTRACTE=1 node tpilote.mjs un jeu qui repart de lui-même après sa fin (les Ombres chinoises) est bien refermé
     CAP=dossier                 captures en plus
   La composition du programme, elle, se teste sans navigateur : node tprog.mjs */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',REL='ws://127.0.0.1:8899',RL='relais='+encodeURIComponent(REL),CAP=process.env.CAP?process.env.CAP.replace(/\/?$/,'/'):'';
const b=await chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
let rates=0,faits=0;const ok=(c,t)=>{faits++;if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)},dort=ms=>new Promise(f=>setTimeout(f,ms)),t00=Date.now(),chrono=()=>((Date.now()-t00)/1000).toFixed(0)+' s';
const suit=(p,n)=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',n,String(e).slice(0,300))});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|404|spotify|Failed to load|WebSocket|AudioContext|GL_|WebGL/i.test(m.text())){console.log('console',n,m.text().slice(0,200))}})};
const cap=async(p,n)=>{if(CAP)await p.screenshot({path:CAP+n+'.jpg',type:'jpeg',quality:82})};
const attend=async(p,f,arg,t,nom)=>p.waitForFunction(f,arg,{timeout:t||15000}).then(()=>ok(true,nom),()=>ok(false,nom));
const ESSAI={avance:10,avanceSol:8,plein:4,hall:4,hallMax:10,personne:45,final:5,voteMin:4,voteMax:40,pret:50,minuit:6,pause:14};

/* ----- les écrans : le PC fixe d'abord, le portable rejoint sa soirée ----- */
const ecran=async(nom,w,h,r,S)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();suit(p,nom);
  if(S)await c.addInitScript(S=>{try{if(!localStorage.getItem('geogame_soiree'))localStorage.setItem('geogame_soiree',JSON.stringify({code:S.s,k:S.k,g:S.g,vu:Date.now(),kt:Date.now()}))}catch(e){}},S);
  await p.goto(B+'ensemble/?r='+r+'&calme&'+RL);await p.waitForFunction(()=>window.__ensemble&&__ensemble.pret&&window.PILOTE,null,{timeout:30000});return p};
const pc=await ecran('pc',1720,720,process.env.JEUX||process.env.ENTRACTE?'tout':'salon'),S=await pc.evaluate(()=>({s:APPLIS.soiree,k:APPLIS.cle,g:APPLIS.regie}));
const lienTele=await pc.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0)),lienInv=await pc.evaluate(()=>APPLIS.lienSoiree(0));
const tel=async nom=>{const c=await b.newContext({...devices['Galaxy S9+'],hasTouch:true}),p=await c.newPage();suit(p,nom);p.on('dialog',d=>d.accept());return p};
const invite=async nom=>{const p=await tel(nom);await p.goto(lienInv);await p.fill('#nom',nom);await p.click('#go');await p.waitForFunction(()=>document.querySelectorAll('#applisT a').length>=1,null,{timeout:20000}).catch(()=>{});return p};
const P_=p=>p.evaluate(()=>{const P=PILOTE.P;return P?{S:Object.fromEntries(P.S.map(s=>[s.id,{e:s.e,h:s.h,rai:s.rai,t:s.t}])),pa:P.pa}:null});
const jeuDe=p=>p.frames().find(f=>f.name()==='geogame-jeu');

if(process.env.JEUX){
  /* ===== le pilote lance-t-il chaque jeu de sa liste ? Deux invités sont à l'accueil de la soirée : leurs téléphones suivent l'écran. ===== */
  console.log('— chaque jeu de la liste, lancé par le pilote');
  await pc.evaluate(E=>Object.assign(PILOTE.REG,E,{hall:6,hallMax:14,personne:70,pret:70}),ESSAI);
  const fiches=await pc.evaluate(()=>Object.keys(PILOTE_PROG.FICHES).map(h=>PILOTE_PROG.fiche(h))),cat=await pc.evaluate(()=>REGIE.catalogue()),seuls=(process.env.JEUX!=='1'?process.env.JEUX.split(','):null);
  /* INV=4 : quatre invités au lieu de deux, pour les jeux qui en demandent plus. Les faux téléphones « penchent » un peu, comme tenus en main. */
  const INV=[];for(const n of['Ana','Zoé','Léo','Max','Iris','Paul'].slice(0,Math.max(2,+process.env.INV||2))){const p=await invite(n);await p.addInitScript(()=>setInterval(()=>{try{dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:6+Math.random(),gamma:3+Math.random()}))}catch(e){}},150));INV.push(p)}let i=0;const bilan=[];
  for(const f of fiches){if(seuls&&!seuls.includes(f.h))continue;const c=cat.find(x=>x.h===f.h);if(!c){ok(false,f.h+' : absent du catalogue de l’accueil');continue}
    const id='j'+(++i),t0=Date.now();await pc.evaluate(([id,f])=>__ensemble.ici({c:'pjeu',id,h:f.h,e:f.l==='sol'?'sol':'mur',d:25,f:'duree',att:2}),[id,f]);
    /* un jeu à téléphones : les deux invitées sont emmenées sur sa page et entrent d'un appui, comme de vraies invitées */
    if(c.tel)for(const p of INV){await p.waitForURL(u=>!/salon/.test(u.pathname),{timeout:25000}).catch(()=>{});await p.click('#go:visible, button.gros:visible, #cotes button:visible',{timeout:6000}).catch(()=>{});await p.click('#microOui:visible',{timeout:2500}).catch(()=>{})}
    /* au banc, l'image en 3D est calculée sans carte graphique : un jeu qui compte son temps par image (les châteaux) a droit à de grands pas */
    let ph='',n=-1,rai='';for(;;){await dort(1000);{const f=jeuDe(pc);if(f)await f.evaluate(()=>{window.__pasMax=1.5}).catch(()=>{})}const j=await pc.evaluate(id=>PILOTE.J&&PILOTE.J.id===id?{ph:PILOTE.J.ph,n:PILOTE.J.n,rai:PILOTE.J.rai||''}:null,id);if(!j)break;ph=j.ph;n=Math.max(n,j.n);rai=j.rai;if(ph==='jeu'||ph==='fin'||ph==='fini'||ph==='echec'||Date.now()-t0>100e3)break}
    const s=((Date.now()-t0)/1000).toFixed(0),bon=ph==='jeu'||ph==='fin'||ph==='fini',attendu=f.spo&&!bon;
    bilan.push([f.h,ph,rai,n,s]);ok(bon||attendu,c.t+' ('+f.h+') : '+(bon?'parti en '+s+' s'+(c.tel?', '+n+' joueur(s)':''):attendu?'pas parti sans Spotify, comme prévu ('+rai+')':'PAS PARTI : '+ph+' '+rai+' après '+s+' s, '+n+' joueur(s) vus'));
    if(!bon&&!attendu&&c.tel)console.log('     le premier téléphone :',await INV[0].evaluate(()=>location.pathname+' · '+[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>(b.id||'?')+'='+b.textContent.trim().slice(0,24)).join(' | ')).catch(e=>String(e).slice(0,80)));
    if(CAP&&bon&&i%6===1)await cap(pc,'jeu-'+id);
    await pc.evaluate(id=>__ensemble.ici({c:'pfin',id}),id);await pc.waitForFunction(()=>!__ensemble.jeu,null,{timeout:8000}).catch(()=>{});
    if(c.tel)for(const p of INV)await p.waitForURL(/\/salon\/m\.html/,{timeout:20000}).catch(()=>{})}
  console.log(JSON.stringify(bilan));console.log(rates?rates+' contrôle(s) raté(s) sur '+faits:'tout va bien, '+faits+' contrôles');await b.close();process.exit(rates?1:0)}

if(process.env.ENTRACTE){
  /* ===== un jeu qui montre sa fin quelques secondes puis repart de lui-même (l'entracte des Ombres chinoises) : le pilote le referme ===== */
  console.log('— un jeu qui repart tout seul après sa fin');
  await pc.evaluate(E=>Object.assign(PILOTE.REG,E,{final:20}),ESSAI);
  await pc.evaluate(()=>__ensemble.ici({c:'pjeu',id:'e1',h:'ombres/',e:'sol',d:480,f:'auto',att:2}));
  await attend(pc,()=>PILOTE.J&&PILOTE.J.id==='e1'&&PILOTE.J.ph==='jeu',null,40000,'le pilote lance les Ombres chinoises');
  /* on saute d'étape en étape jusqu'à l'entracte, comme le ferait la touche → */
  const nom=()=>jeuDe(pc).evaluate(()=>GEOGAME.cmd&&GEOGAME.cmd.actif()?String(GEOGAME.cmd.nom()):'').catch(()=>'');let n='';
  for(let i=0;i<400&&n!=='Rejouer';i++){await jeuDe(pc).evaluate(()=>GEOGAME.fait('suite')).catch(()=>{});await dort(700);n=await nom()}
  ok(n==='Rejouer','le spectacle arrive à son entracte');
  await attend(pc,()=>PILOTE.J&&PILOTE.J.ph==='fin',null,8000,'le pilote voit la fin');
  await attend(pc,()=>PILOTE.J&&PILOTE.J.ph==='fini'&&!__ensemble.jeu,null,25000,'quand le théâtre rouvre tout seul, le pilote referme le jeu au lieu de repartir pour un tour');
  console.log(rates?rates+' contrôle(s) raté(s) sur '+faits:'tout va bien, '+faits+' contrôles ('+chrono()+')');await b.close();process.exit(rates?1:0)}

const pt=await ecran('portable',1280,720,'tele',S);await pc.waitForFunction(()=>__ensemble.autres.some(e=>e.r==='tele'),null,{timeout:20000});
const E=p=>p.evaluate(()=>({role:__ensemble.role,vue:__ensemble.vue,jeu:__ensemble.jeu,pj:PILOTE.J&&PILOTE.J.ph,vues:PILOTE.vues.map(v=>v.k).join(''),dom:[...document.querySelectorAll('#pil>*')].map(e=>e.className.split(' ')[0]).join(' ')}));

if(process.env.OSCARS){
  /* ===== la cérémonie des Oscars, menée par le pilote du premier appel jusqu'au palmarès (environ 3 minutes) ===== */
  console.log('— la cérémonie des Oscars, menée par le pilote');
  const osc=f=>pt.evaluate(f=>{const c=__ensemble.cadreDe('oscars/'),w=c&&c.contentWindow;return w&&w.__ecran?new Function('E','return '+f)(w.__ecran):null},f);
  await pt.waitForFunction(()=>{const c=__ensemble.cadreDe('oscars/'),w=c&&c.contentWindow;return w&&w.__ecran&&w.__ecran.role==='chef'&&w.__ecran.M},null,{timeout:30000});
  await osc('E.M.REG.appel=12');
  const A=await invite('Ana'),Z=await invite('Zoé');
  for(const p of[A,Z]){await p.click('#applisT a[href*="oscars"]');await p.waitForFunction(()=>document.querySelectorAll('#cats .cat').length>=2,null,{timeout:25000})}
  const vote=async(p,i)=>{await p.locator('#cats .cat').nth(i).click();await p.waitForSelector('#fVote[open]');await p.locator('#noms button').first().click();await p.waitForFunction(()=>!document.getElementById('fVote').open,null,{timeout:8000})};
  await vote(A,0);await vote(Z,1);await attend(pt,()=>{const w=__ensemble.cadreDe('oscars/').contentWindow;return w.__ecran.E.nv>=2},null,15000,'les deux votes sont arrivés dans les urnes de la télé');
  const T=Date.now()+2000;await pc.evaluate(([T,E])=>__ensemble.ici({c:'pilote',f:'prog',P:{v:1,deb:T,fin:T+3600e3,graine:1,R:{n:2,amb:1,vote:0,hote:'Geoffrey',spo:0},essai:E,S:[{id:'o1',k:'oscars',t:T+16e3,d:15,h:'oscars/',l:'tele'},{id:'cf',k:'fin',t:T+3000e3,d:0}]}}),[T,ESSAI]);
  await attend(pt,()=>PILOTE.vues.some(v=>v.k==='a'&&/Oscars/.test(v.n)),null,20000,'la télé annonce la cérémonie');await dort(1500);await cap(pt,'oscars-1-annonce');
  await attend(A,()=>{const e=document.getElementById('pilt-b');return e&&/Oscars/.test(e.textContent)},null,12000,'le téléphone d’une invitée, resté dans l’appli des Oscars, l’annonce aussi');
  await attend(pt,()=>PILOTE.J&&PILOTE.J.osc&&__ensemble.vue==='oscars/',null,40000,'à l’heure dite, la télé passe sur les Oscars');
  await attend(pt,()=>PILOTE.J&&PILOTE.J.ph==='hall',null,25000,'le pilote a lancé l’appel aux derniers votes');ok(await osc('E.E.ph')==='appel','les Oscars sont bien à l’appel');await cap(pt,'oscars-2-appel');
  await attend(pt,()=>PILOTE.J&&PILOTE.J.ph==='jeu',null,40000,'la cérémonie commence toute seule après l’appel');await dort(9000);await cap(pt,'oscars-3-ceremonie');
  ok((await P_(pc)).S.o1.e==='encours','pendant la cérémonie, le chef la tient pour en cours');
  await attend(pt,()=>PILOTE.J&&(PILOTE.J.ph==='fin'||PILOTE.J.ph==='fini'),null,330000,'la cérémonie va jusqu’au palmarès sans personne');await cap(pt,'oscars-4-palmares');
  await attend(pc,()=>PILOTE.P&&PILOTE.P.S.find(s=>s.id==='o1').e==='fait',null,30000,'le chef note la cérémonie comme faite');
  ok(await pt.evaluate(()=>__ensemble.vue)==='oscars/','le palmarès reste affiché à la télé');
  console.log(rates?rates+' contrôle(s) raté(s) sur '+faits:'tout va bien, '+faits+' contrôles ('+chrono()+')');await b.close();process.exit(rates?1:0)}

const COURT=!!process.env.COURT;
/* ===== la télécommande : réglages, programme, retouches ===== */
console.log('— la télécommande : régler et composer');
const hote=await tel('hote');await hote.goto(lienTele);await hote.waitForSelector('.ecran',{timeout:15000});await hote.waitForFunction(()=>document.querySelectorAll('.ecran:not(.muet)').length===2,null,{timeout:20000});
if(!COURT){
await hote.waitForSelector('#pil .b.vif');ok(/Préparer la soirée/.test(await hote.textContent('#pil')),'la rubrique « Pilote automatique » propose de préparer la soirée');await cap(hote,'tele-0-rubrique');
await hote.click('#pil .b.vif');await hote.waitForSelector('#pReg[open]');
const hhmm=t=>{const d=new Date(t);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
/* une soirée de 20 h à 2 h réglée pour demain : repas, minuit, Oscars, jeux au sol */
await hote.fill('#pDeb','20:00');await hote.fill('#pFin','02:00');for(let i=0;i<4;i++)await hote.click('#pN + .b');ok((await hote.textContent('#pN'))==='12','douze invités');
await hote.click('#pAmb .b:nth-child(3)');ok((await hote.getAttribute('#pAmb .b:nth-child(3)','aria-pressed'))==='true'&&(await hote.textContent('#pAmbMot')).length>10,'ambiance déchaînée : « '+await hote.textContent('#pAmbMot')+' »');
await hote.fill('#pHote','Geoffrey');await cap(hote,'tele-1-reglages');await hote.evaluate(()=>document.getElementById('pReg').scrollTo(0,9999));await cap(hote,'tele-1-reglages-bas');
await hote.click('#pReg .pbas .b.vif');await hote.waitForSelector('#pProg[open] .pfil li');
const lis=()=>hote.$$eval('#pProg .pfil li',L=>L.map(li=>({h:li.querySelector('time').textContent,t:li.querySelector('b').firstChild.textContent,d:(li.querySelector('small')||{}).textContent||'',sol:li.classList.contains('sol'),fixe:li.classList.contains('fixe')})));
let L=await lis();console.log('   '+L.map(x=>x.h+' '+x.t).join(' | '));
const iSol=L.map((x,i)=>x.sol?i:-1).filter(i=>i>=0),bas=L.map((x,i)=>/branches|rebranches/.test(x.t)?i:-1).filter(i=>i>=0);
ok(L.filter(x=>!x.fixe).length>=8,L.filter(x=>!x.fixe).length+' jeux au programme');
ok(L.some(x=>x.t==='À table')&&L.some(x=>/minuit/.test(x.t))&&L.some(x=>/Oscars/.test(x.t))&&L[L.length-1].t==='Fin de la soirée','les rendez-vous fixes y sont : repas, minuit, Oscars, fin');
ok(iSol.length>=2&&iSol[iSol.length-1]-iSol[0]===iSol.length-1,'les jeux au sol forment un seul bloc ('+iSol.length+' jeux à la suite)');
ok(bas.length===2&&bas[0]<iSol[0]&&bas[1]>iSol[iSol.length-1]&&/vidéoprojecteur/.test(L[bas[0]].t)&&/télé/.test(L[bas[1]].t),'encadré par les deux changements de branchement : « '+L[bas[0]].t+' » puis « '+L[bas[1]].t+' »');
ok(/demain/.test(await hote.textContent('#pProg .poutils'))||Date.now()<new Date().setHours(20,0,0,0),'si la soirée semble déjà commencée, « C’est pour demain » est proposé');
await cap(hote,'tele-2-programme');await hote.evaluate(()=>document.getElementById('pProg').scrollTo(0,700));await cap(hote,'tele-2-programme-suite');
/* changer un jeu, en retirer un, mélanger */
const premier=L.findIndex(x=>!x.fixe);await hote.click('#pProg .pfil li:nth-child('+(premier+1)+') .ligne .b:first-child');await hote.waitForSelector('#pAutre[open] #pAutreL .b');
const autres=await hote.$$eval('#pAutreL .b span',X=>X.map(e=>e.textContent));ok(autres.length>10&&!autres.includes(L[premier].t),autres.length+' autres jeux proposés pour ce créneau');await cap(hote,'tele-3-autre-jeu');
/* un remplaçant pas plus long que le jeu d'origine : la suite du programme ne bouge pas */
const min=t=>+(/(\d+) min/.exec(t)||[0,99])[1],court=await hote.$$eval('#pAutreL .b',(X,m)=>X.findIndex(b=>+(/(\d+) min/.exec(b.querySelector('small').textContent)||[0,99])[1]<=m),min(L[premier].d));
await hote.click('#pAutreL .b:nth-child('+(court+1)+')');await hote.waitForFunction(()=>!document.getElementById('pAutre').open);let L2=await lis();ok(court>=0&&L2[premier].t===autres[court]&&L2.length===L.length,'« Changer » met « '+autres[court]+' » à la place de « '+L[premier].t+' »');
await hote.click('#pProg .pfil li:nth-child('+(premier+1)+') .ligne .b:nth-child(2)');await dort(300);L2=await lis();ok(L2.length===L.length-1&&L2[premier].t!==autres[court],'« Retirer » enlève le jeu du programme');
await hote.click('#pProg .poutils .b:first-child');await dort(600);const L3=await lis();ok(L3.map(x=>x.t).join()!==L.map(x=>x.t).join()&&L3.some(x=>x.t==='À table'),'« Mélanger » compose un autre programme');
ok(await hote.evaluate(()=>{const M=JSON.parse(localStorage.getItem('geogame_pilote_tele'));return M.R.n===12&&M.R.amb===2&&M.R.hote==='Geoffrey'&&M.P.S.length>5}),'réglages et programme sont rangés dans le téléphone');
}

/* ===== une soirée en accéléré ===== */
console.log('— la soirée en accéléré ('+chrono()+')');
const A=await invite('Ana'),Z=await invite('Zoé');
const T0=Date.now()+4000,s=1000,PRG={v:1,deb:T0,fin:T0+4800*s,graine:7,avis:[],R:{n:6,amb:1,vote:1,hote:'Geoffrey',spo:0},essai:ESSAI,S:[
  {id:'c0',k:'jeu',t:T0+14*s,d:.4,h:'preferes/',l:'tele',dur:1,e:'prevu'},
  {id:'c1',k:'jeu',t:T0+115*s,d:2,h:'./',l:'tele',vo:1,e:'prevu'},
  {id:'b1',k:'bascule',t:T0+150*s,d:1.5,vers:'sol',e:'prevu'},
  {id:'c2',k:'jeu',t:T0+170*s,d:.4,h:'flipper/',l:'sol',dur:1,e:'prevu'},
  {id:'b2',k:'bascule',t:T0+200*s,d:.25,vers:'tele',e:'prevu'},
  {id:'c3',k:'jeu',t:T0+290*s,d:5,h:'hypno/',l:'tele',vo:1,e:'prevu'},
  {id:'c4',k:'jeu',t:T0+2000*s,d:5,h:'bac/',l:'tele',e:'prevu'},
  {id:'c5',k:'oscars',t:T0+3000*s,d:15,h:'oscars/',l:'tele',e:'prevu'},
  {id:'cf',k:'fin',t:T0+4800*s,d:0,e:'prevu'}]};
if(COURT){PRG.S=PRG.S.filter(x=>['c3','c4','c5','cf'].includes(x.id));PRG.S[0].t=T0+80*s}
await hote.evaluate(P=>{const M=__pilote.M;M.P=P;M.tP=Date.now();localStorage.setItem('geogame_pilote_tele',JSON.stringify(M));const d=document.getElementById('pProg');if(d.open)d.close();__pilote.ouvreProgramme()},PRG);
await hote.waitForSelector('#pProg[open] .pbas .b.vif:not(:disabled)');ok(/écran du salon/.test(await hote.textContent('#pProg .pbas')),'le programme sera confié à l’écran du salon');await hote.click('#pProg .pbas .b.vif');
await attend(pc,()=>PILOTE.P&&PILOTE.P.on,null,8000,'l’écran du salon a pris le programme');
await attend(hote,()=>/Tout est calme|Annoncé/.test(document.getElementById('pil').textContent),null,10000,'la télécommande montre le pilote en route');await cap(hote,'tele-4-en-route');

if(!COURT){
/* --- premier jeu : annoncé partout, lancé seul, fini seul --- */
await attend(pt,()=>document.querySelector('#pil .pa:not(.bandeau) h2'),null,15000,'l’annonce s’affiche en grand sur la télé');
ok((await pt.textContent('#pil .pa h2'))==='Tu préfères ?'&&/Sans téléphone/.test(await pt.textContent('#pil .pa p')),'elle dit le jeu et la consigne : « '+await pt.textContent('#pil .pa h2')+' », « '+await pt.textContent('#pil .pa p')+' »');await cap(pt,'ecran-1-annonce-tele');
ok(await pc.evaluate(()=>!!document.querySelector('#pil .pa')),'et sur l’écran du salon');await cap(pc,'ecran-1-annonce-salon');
await attend(A,()=>document.querySelector('#pilt-b b')&&/Tu préfères/.test(document.querySelector('#pilt-b b').textContent),null,10000,'le téléphone d’une invitée affiche l’annonce');await cap(A,'invite-1-annonce');
await attend(pt,()=>document.querySelector('#pil .pa.bandeau'),null,10000,'puis l’annonce se range en bandeau');await cap(pt,'ecran-1-bandeau');
await attend(hote,()=>/Annoncé : Tu préfères/.test(document.getElementById('pil').textContent)&&/départ dans/.test(document.getElementById('pil').textContent),null,8000,'la télécommande compte avant le départ');await cap(hote,'tele-5-annonce');
await attend(pt,()=>__ensemble.jeu==='preferes/',null,20000,'à l’heure dite, le jeu s’ouvre sur la télé');
await attend(pt,()=>PILOTE.J&&PILOTE.J.ph==='jeu',null,20000,'le pilote appuie lui-même sur « Lancer la partie »');
ok(await jeuDe(pt).evaluate(()=>document.body.classList.contains('jeu')||!document.querySelector('#go')||document.querySelector('#go').offsetParent===null),'la partie tourne (la fiche du jeu a disparu)');
await attend(hote,()=>/En ce moment : Tu préfères/.test(document.getElementById('pil').textContent),null,8000,'la télécommande dit ce qui se joue');await cap(hote,'tele-6-en-cours');
await attend(pt,()=>document.querySelector('#pil .pd'),null,20000,'« Dernière minute ! » avant la fin d’un jeu sans fin');
await attend(pt,()=>!__ensemble.jeu&&__ensemble.vue==='bestiole/',null,40000,'le jeu se referme seul, la bestiole revient sur la télé');
await attend(pc,()=>PILOTE.P.S[0].e==='fait',null,8000,'le chef a noté la fin de la partie');

/* --- le vote des invités, puis un jeu à téléphones --- */
console.log('— le vote ('+chrono()+')');
await attend(pt,()=>document.querySelector('#pil .pv'),null,40000,'un vote s’ouvre pendant la pause, affiché sur la télé');
const cands=await pc.evaluate(()=>PILOTE.voteEnCours.c);ok(cands.length===3&&cands[0]==='./'&&new Set(cands).size===3,'trois jeux au choix, dont celui du programme : '+cands.join(', '));
await attend(A,()=>document.querySelector('#pilt-f .c'),null,10000,'la feuille de vote s’ouvre sur le téléphone d’Ana');await cap(A,'invite-2-vote');
await A.click('#pilt-f .c:nth-child(3)');await Z.waitForSelector('#pilt-f .c',{timeout:10000});await Z.click('#pilt-f .c:nth-child(3)');
await attend(pt,()=>[...document.querySelectorAll('#pil .pv li em')].map(e=>e.textContent).join()==='2,0,0',null,10000,'les deux voix s’affichent sur la télé');await dort(600);await cap(pt,'ecran-2-vote');await cap(A,'invite-2-a-vote');
await Z.click('#pilt-f .c:nth-child(4)');await attend(pt,()=>[...document.querySelectorAll('#pil .pv li em')].map(e=>e.textContent).join()==='1,1,0',null,10000,'Zoé change d’avis : une voix chacun');
await Z.click('#pilt-f .c:nth-child(3)');await attend(hote,()=>/Vote des invités/.test(document.getElementById('pil').textContent)&&/ 2 · /.test(document.querySelector('#pil .vote').textContent),null,10000,'la télécommande suit le vote');await cap(hote,'tele-7-vote');
await attend(pt,()=>document.querySelector('#pil .pv.clos .elu'),null,45000,'le vote se ferme avant l’annonce, le gagnant est encadré');
ok(await pc.evaluate(()=>PILOTE.P.S[1].h==='./'),'le jeu élu est celui qui sera lancé');
await attend(pt,()=>__ensemble.jeu==='./',null,40000,'la course de canards s’ouvre sur la télé');
await A.waitForURL(u=>/\/m\.html/.test(u.pathname)&&!/salon/.test(u.pathname),{timeout:30000}).then(()=>ok(true,'le téléphone d’Ana est emmené dans le jeu'),()=>ok(false,'le téléphone d’Ana est emmené dans le jeu : '+A.url()));
/* les invitées entrent dans la partie d'un appui (« Je joue ! ») : cela, le pilote ne le fait pas à leur place */
for(const p of[A,Z]){await p.waitForURL(u=>!/salon/.test(u.pathname),{timeout:30000}).catch(()=>{});await p.click('#go',{timeout:10000}).catch(()=>{})}
await attend(pt,()=>PILOTE.J&&PILOTE.J.n>=2,null,30000,'le pilote voit les deux joueuses dans le salon du jeu');
await attend(pt,()=>PILOTE.J&&PILOTE.J.ph==='jeu',null,45000,'la partie démarre');await cap(pt,'ecran-3-canards');
await attend(hote,()=>/2 joueurs/.test(document.getElementById('pil').textContent),null,8000,'la télécommande compte les joueurs');
/* la course : on saute à l'arrivée (personne ne tapote), puis l'écran de fin est reconnu */
await dort(6000);await jeuDe(pt).evaluate(()=>GEOGAME.sal.saute());
await attend(pt,()=>PILOTE.J&&(PILOTE.J.ph==='fin'||PILOTE.J.ph==='fini'),null,20000,'le pilote reconnaît l’écran de fin (« Rejouer »)');
await attend(pt,()=>!__ensemble.jeu&&__ensemble.vue==='bestiole/',null,25000,'et referme le jeu sans attendre une nouvelle partie');
await A.waitForURL(/\/salon\/m\.html/,{timeout:30000}).then(()=>ok(true,'Ana revient à l’accueil de la soirée'),()=>ok(false,'Ana revient à l’accueil : '+A.url()));

/* --- le changement de branchement, puis un jeu au sol --- */
console.log('— le vidéoprojecteur ('+chrono()+')');
await attend(hote,()=>document.querySelector('#pil .branche'),null,60000,'la télécommande demande de brancher le vidéoprojecteur');await cap(hote,'tele-8-branche');
ok(/Geoffrey, à toi : branche le vidéoprojecteur/.test(await pc.textContent('#pil .ph').catch(()=>'')),'l’écran du salon le dit aussi, par son prénom : « '+(await pc.textContent('#pil .ph b').catch(()=>''))+' »');await cap(pc,'ecran-4-branche');
ok(!(await pt.evaluate(()=>!!document.querySelector('#pil .ph'))),'mais pas la télé, que les invités regardent');
await hote.click('#pil .branche .b.cl');await dort(1500);const fb=await pc.evaluate(()=>{const s=PILOTE.P.S.find(x=>x.id==='b1');return s.d});ok(fb>5,'« Pas encore » donne cinq minutes de plus');
await hote.click('#pil .branche .b:first-child');await attend(pt,()=>__ensemble.role==='sol',null,10000,'« C’est prêt » : l’image du portable passe au sol, sans recharger');
await attend(pt,()=>document.querySelector('#pil .pa'),null,30000,'le jeu au sol est annoncé sur le vidéoprojecteur');await dort(700);
ok(await pt.evaluate(()=>{const c=[...document.querySelectorAll('#pil .pa .ct')];return c.length===2&&getComputedStyle(c[1]).display!=='none'&&/rotate|matrix\(-1/.test(getComputedStyle(c[1]).transform)}),'au sol, l’annonce est écrite en haut et, retournée, en bas');await cap(pt,'ecran-5-annonce-sol');
await attend(pt,()=>__ensemble.jeu==='flipper/'&&/ecran=sol/.test(document.querySelector('#jeu iframe').src),null,30000,'le flipper géant s’ouvre en « image au sol »');
await attend(pt,()=>PILOTE.J&&PILOTE.J.ph==='jeu',null,30000,'et démarre seul');
await attend(pt,()=>!__ensemble.jeu,null,45000,'puis se referme : le sol revient en veille');
await attend(pt,()=>__ensemble.role==='tele'&&__ensemble.vue==='bestiole/',null,60000,'après le bloc au sol, le portable revient tout seul sur la télé au bout du temps prévu');

}
/* --- la main de l'hôte : repousser, lancer maintenant, autre jeu, terminer, pause, passer --- */
console.log('— la main de l’hôte ('+chrono()+')');
let p=await P_(pc);const t3=p.S.c3.t;await hote.click('#pil .ligne .b:has-text("+ 10 min")');await attend(pc,t=>PILOTE.P.S.find(s=>s.id==='c3').t>=t+9.5*60e3,t3,8000,'« + 10 min » repousse le prochain jeu de dix minutes');
await hote.click('#pil .ligne .b:has-text("Autre jeu")');await hote.waitForSelector('#pAutre[open] #pAutreL .b');const nv=await hote.textContent('#pAutreL .b span');await hote.click('#pAutreL .b');
await attend(pc,()=>PILOTE.P.S.find(s=>s.id==='c3').h!=='hypno/',null,8000,'« Autre jeu » remplace le prochain jeu par « '+nv+' »');
await hote.waitForFunction(n=>document.getElementById('pil').textContent.includes(n),nv,{timeout:10000}).catch(()=>{});
await hote.click('#pil .ligne .b:has-text("Tout le programme")');await hote.waitForSelector('#pProg[open] .pfil li');await cap(hote,'tele-9-programme-vivant');
ok(COURT||(await hote.$$eval('#pProg .pfil li.passe',X=>X.length))>=4,'« Tout le programme » montre ce qui est fait et ce qui reste');
/* on remet « L'hypnotiseur » (sans téléphone) à la place, depuis cette liste, puis on le lance tout de suite */
await hote.click('#pProg .pfil li:not(.passe):not(.fixe) .ligne .b:has-text("Autre jeu")');await hote.waitForSelector('#pAutre[open] #pAutreL .b');await hote.click('#pAutreL .b:has-text("hypnotiseur")');
await attend(pc,()=>PILOTE.P.S.find(s=>s.id==='c3').h==='hypno/',null,8000,'un jeu se choisit aussi depuis la liste complète');
await hote.click('#pil .ligne .b.vif:has-text("Lancer maintenant")');await attend(pt,()=>document.querySelector('#pil .pa'),null,8000,'« Lancer maintenant » : annonce immédiate');
await attend(pt,()=>__ensemble.jeu==='hypno/',null,35000,'et départ une vingtaine de secondes plus tard');await attend(pt,()=>PILOTE.J&&PILOTE.J.ph==='jeu',null,30000,'L’hypnotiseur démarre');
/* pendant la partie : pause du pilote, puis terminer le jeu en deux appuis */
await hote.click('#pil .ligne .b:has-text("Pause")');await attend(hote,()=>/en pause/.test(document.getElementById('pil').textContent),null,8000,'« Pause » : la télécommande le dit');await cap(hote,'tele-10-pause');
ok((await E(pt)).jeu==='hypno/','la partie en cours continue pendant la pause');
await hote.click('#pil .ligne .b:has-text("Reprendre")');await attend(hote,()=>/En ce moment/.test(document.getElementById('pil').textContent),null,8000,'« Reprendre »');
await hote.click('#pil .ligne .b:has-text("Terminer ce jeu")');await dort(400);ok((await E(pt)).jeu==='hypno/','un seul appui sur « Terminer ce jeu » ne ferme rien');
await hote.click('#pil .ligne .b.rouge');await attend(pt,()=>!__ensemble.jeu,null,10000,'le second appui referme le jeu');
await attend(pc,()=>PILOTE.P.S.find(s=>s.id==='c3').e==='fait',null,8000,'le programme passe à la suite');
/* le chef est rechargé en pleine soirée : il reprend son programme */
console.log('— le PC du salon redémarre ('+chrono()+')');
await pc.reload();await pc.waitForFunction(()=>window.__ensemble&&__ensemble.pret&&window.PILOTE,null,{timeout:30000});
await attend(pc,()=>PILOTE.P&&PILOTE.P.on&&PILOTE.P.S.find(s=>s.id==='c3').e==='fait'&&PILOTE.P.S.find(s=>s.id==='c4').e==='prevu',null,15000,'sa page rechargée, l’écran du salon reprend le programme où il en était');
await attend(hote,()=>/Ensuite : Le petit bac|Tout est calme/.test(document.getElementById('pil').textContent)&&document.querySelector('#pil .ligne .b'),null,20000,'la télécommande le retrouve');
await hote.click('#pil .ligne .b:has-text("Passer")');await attend(pc,()=>PILOTE.P.S.find(s=>s.id==='c4').e==='saute',null,8000,'« Passer » retire le prochain jeu');
/* les Oscars : personne n'a voté, la cérémonie ne peut pas partir et l'hôte est prévenu */
await hote.waitForFunction(()=>/Ensuite : La cérémonie des Oscars/.test(document.getElementById('pil').textContent),null,{timeout:10000}).catch(()=>{});
await hote.click('#pil .ligne .b.vif:has-text("Lancer maintenant")');await attend(pt,()=>__ensemble.vue==='oscars/',null,40000,'« Lancer maintenant » sur la cérémonie : les Oscars passent devant sur la télé');await cap(pt,'ecran-6-oscars');
await attend(hote,()=>document.querySelector('#pil .alerte')&&/aucun vote/.test(document.querySelector('#pil .alerte').textContent),null,45000,'sans aucun vote, la cérémonie ne part pas et la télécommande dit pourquoi');await cap(hote,'tele-11-alerte');
/* la fin */
await hote.click('#pil .ligne .b:has-text("Arrêter le pilote")');await attend(pc,()=>!PILOTE.P,null,8000,'« Arrêter le pilote » : plus de programme sur l’écran du salon');
await attend(hote,()=>/Préparer la soirée|Ton programme est prêt/.test(document.getElementById('pil').textContent),null,10000,'la télécommande revient à la préparation');
ok(await pt.evaluate(()=>!document.querySelector('#pil .pa,#pil .pv')),'plus rien ne reste affiché sur la télé');
console.log(rates?rates+' contrôle(s) raté(s) sur '+faits+' ('+chrono()+')':'tout va bien, '+faits+' contrôles ('+chrono()+')');await b.close();process.exit(rates?1:0);
