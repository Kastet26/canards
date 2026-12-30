/* Banc de « La balle magique » : un écran qui mène, des écrans en plus, des téléphones joués par des robots.
   Il faut le site sur http://127.0.0.1:8800 (python3 -m http.server 8800 à la racine) et un relais MQTT local sur ws://127.0.0.1:8899
   (cachee/outils/broker.mjs). Réglages par l'environnement :
     ECRANS=3 (1 à 5)   TELS=3 (0 à 12)   SOL=1 (le dernier écran est une image au sol)   DUREE=30 (secondes de balade observées)
     PATATE=1 (lance une patate chaude et la suit jusqu'au bilan)   VITE=6 (accélère les annonces de la patate)   CAP=dossier (captures)
   node banc.mjs   → rend 0 si tout s'est passé sans erreur. */
import {createRequire} from 'module';import fs from 'fs';
let chromium;try{({chromium}=await import('playwright'))}catch(e){({chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright'))}
const E=process.env,ECRANS=+(E.ECRANS||3),TELS=+(E.TELS??3),SOL=!!E.SOL,DUREE=+(E.DUREE||30),PATATE=!!E.PATATE,VITE=+(E.VITE||(PATATE?6:1)),CAP=E.CAP||'',SITE=E.SITE||'http://127.0.0.1:8800/balle/',RELAIS=E.RELAIS||'ws://127.0.0.1:8899';
const TAILLES=(E.TAILLES||'1280x720,1720x720,800x500,1280x720,1280x720').split(',').map(t=>{const[l,h]=t.split('x');return{width:+l,height:+h}});
const b=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const erreurs=[],note=(q,p)=>{p.on('console',m=>{if(m.type()==='error'&&!/GPU stall|ReadPixels|favicon/.test(m.text()))erreurs.push(q+' : '+m.text().slice(0,240))});p.on('pageerror',e=>erreurs.push(q+' : '+e.message+' '+((e.stack||'').split('\n')[1]||'')))};
const controle=(ok,quoi)=>{console.log((ok?'  ✓ ':'  ✗ ')+quoi);if(!ok)erreurs.push(quoi)};
const maison=await b.newContext({viewport:TAILLES[0]}),ecrans=[];
const url=i=>SITE+'index.html?ecran='+(SOL&&i===ECRANS-1&&i>0?'sol':'mur')+'&net=1&relais='+encodeURIComponent(RELAIS)+'&vite='+VITE;
for(let i=0;i<ECRANS;i++){const p=await maison.newPage();note('écran '+i,p);await p.setViewportSize(TAILLES[i]||TAILLES[0]);await p.goto(url(i));ecrans.push(p);
  await p.waitForFunction(i?'window.BA&&BA.role==="satellite"&&BA.vue':'window.BA&&BA.role==="maitre"&&BA.vue',null,{timeout:20000}).catch(()=>erreurs.push('écran '+i+' : pas de rôle ('+(i?'satellite':'maître')+' attendu)'))}
const M=ecrans[0];
await M.waitForFunction(n=>BA.ecrans().length>=n,ECRANS,{timeout:9000}).catch(()=>{});
const lis=()=>M.evaluate(()=>({ph:BA.ph,code:BA.code,ec:BA.vue.ec,jo:BA.vue.jo,ba:[...BA.balles.values()].map(b=>[b.id,b.ou,b.etat,b.trajets,+b.chaud.toFixed(2)]),st:{...BA.STATS},tx:BA.texte&&BA.texte.ti,pt:BA.vue.pt}));
let s=await lis();console.log('écrans :',JSON.stringify(s.ec.map(e=>[e[1],e[3],e[8],e[4],e[5]])),'· code',s.code);
controle(s.ec.length===ECRANS,ECRANS+' écran(s) sur le plan');
controle(new Set(s.ec.map(e=>e[2])).size===ECRANS,'une couleur par écran');
for(let i=1;i<ECRANS;i++){const d=await ecrans[i].evaluate(()=>({dT:BA.dT,reg:BA.P.regle,iss:BA.vue.iss}));console.log('  écran',i,'décalage d’horloge',d.dT.toFixed(3),'s · bords ouverts',JSON.stringify(d.iss));controle(d.reg,'écran '+i+' : horloge réglée')}
const cap=async nom=>{if(!CAP)return;fs.mkdirSync(CAP,{recursive:true});for(let i=0;i<ecrans.length;i++)await ecrans[i].screenshot({path:CAP+'/'+nom+'-ecran'+i+'.png'});for(let i=0;i<Math.min(2,tels.length);i++)await tels[i].screenshot({path:CAP+'/'+nom+'-tel'+i+'.png'})};
/* les téléphones */
const tels=[],NOMS=['Léa','Tom','Inès','Hugo','Zoé','Malo','Jade','Noé','Lina','Axel','Rose','Paul'];
for(let i=0;i<TELS;i++){const c=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true}),p=await c.newPage();note('tél '+i,p);await p.goto(SITE+'m.html?p=ZZZZ&net=1&relais='+encodeURIComponent(RELAIS)+'&ecran=mur#'+s.code+'-0');await p.fill('#nom',NOMS[i]);if(i===0&&CAP){fs.mkdirSync(CAP,{recursive:true});await p.screenshot({path:CAP+'/accueil-tel0.png'})}await p.click('#go');tels.push(p)}
if(TELS){await M.waitForFunction(n=>BA.tels().length>=n,TELS,{timeout:15000}).catch(()=>{});await M.waitForTimeout(800);s=await lis();controle(s.jo.length===TELS,TELS+' téléphone(s) entrés')}
await M.evaluate(()=>{window.PHASES=new Set();setInterval(()=>PHASES.add(BA.ph),50)});
/* un robot : quand il tient la balle, il attend un peu puis la lance d'un coup de doigt vers le haut, vers une porte au hasard */
const robot=(p,i,vite)=>p.evaluate(({i,vite})=>{const P=TEL.P,B=P.B,R=window.ROBOT=window.ROBOT||{t:0,n:0,recues:0,vu:new Set()};const now=performance.now();for(const b of B.balles)if(!R.vu.has(b.id+b.nee)){R.vu.add(b.id+b.nee);R.recues++}
  const b=B.balles.find(x=>x.etat==='libre');if(!b){R.t=0;return'—'}if(!R.t){R.t=now+(vite?300+Math.random()*500:900+Math.random()*2200+i*150);return'reçue'}if(now<R.t)return'tient';
  R.t=0;R.n++;const porte=P.portes[Math.random()*P.portes.length|0];if(!porte)return'pas de porte';b.x=(porte.x0+porte.x1)/2;b.y=Math.min(b.y,B.H*.6);B.pousse(b,(Math.random()-.5)*6,-(34+Math.random()*30));return'lance vers '+porte.n},{i,vite});
const T0=Date.now();let dernier='',n=0,mx=0;
if(PATATE){await M.waitForTimeout(2500);await M.keyboard.press('ArrowRight');console.log('patate chaude lancée (touche →)')}
const fini=()=>PATATE?(s.ph==='attente'&&n>20&&mx>=1):Date.now()-T0>DUREE*1000;
let phs=new Set(),boums=0,phAvant='';
while(!fini()&&Date.now()-T0<(PATATE?240:DUREE+5)*1000){await M.waitForTimeout(250);n++;s=await lis();phs.add(s.ph);if(s.ph==='boum'&&phAvant!=='boum'){boums++;console.log('  BOUM ·',s.tx);await cap('boum'+boums)}phAvant=s.ph;if(s.pt)mx=Math.max(mx,s.pt.m);
  for(let i=0;i<tels.length;i++)await robot(tels[i],i,s.ph==='jeu').catch(()=>{});
  const k=s.ba.map(x=>x[1]+':'+x[2]).join(' ')+' '+s.ph;if(k!==dernier){dernier=k;const nom=id=>{const e=s.ec.find(e=>e[0]===id);if(e)return e[1];const j=s.jo.find(j=>j[0]===id);return j?j[1]:id};
    if(E.BAVARD)console.log(((Date.now()-T0)/1000).toFixed(1).padStart(6),s.ph.padEnd(8),s.ba.map(x=>nom(x[1])+(x[2]==='vol'?' (en vol)':'')+(x[4]?' 🔥'+x[4]:'')).join(' · '))}
  if(CAP&&n===24)await cap('balade')}
s=await lis();console.log('trajets :',JSON.stringify(s.st));
if(CAP)await cap('fin');
const recues=[];for(const p of tels)recues.push(await p.evaluate(()=>window.ROBOT?[ROBOT.recues,ROBOT.n]:[0,0]));
if(TELS)console.log('téléphones [reçues, lancées] :',JSON.stringify(recues));
if(!PATATE){if(ECRANS>1&&!SOL)controle(s.st.bord>=2,'la balle est passée d’un écran à l’autre par un bord ('+s.st.bord+' fois)');
  if(TELS){controle(s.st.face>=TELS,'la balle a sauté vers les téléphones ('+s.st.face+' fois)');controle(s.st.porte>=1,'des téléphones l’ont relancée ('+s.st.porte+' fois)');controle(recues.every(r=>r[0]>=1),'chaque téléphone l’a reçue au moins une fois')}
  controle(s.st.reparue<=1,'aucune balle perdue en route ('+s.st.reparue+' réapparition(s))')}
else{for(const x of await M.evaluate(()=>[...PHASES]))phs.add(x);controle(phs.has('intro')&&phs.has('jeu')&&phs.has('boum')&&phs.has('bilan'),'la patate chaude est allée de l’annonce au bilan ('+[...phs].join(', ')+')');controle(boums===5,'cinq explosions, une par manche ('+boums+')');controle(s.ph==='attente','retour à la balade')}
console.log(erreurs.length?'\nERREURS :\n'+erreurs.join('\n'):'\nBanc réussi.');await b.close();process.exit(erreurs.length?1:0);
