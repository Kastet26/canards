// Une partie entière avec de vraies pages de téléphone et des robots qui jouent : NT=4 ECRAN=mur|sol VIT=6 (vitesse de l'horloge de l'écran)
// PHOTO=/tmp/tel (captures des téléphones, une par sorte de page) ARRIVE=1 (un téléphone arrive en cours) DEPART=1 (le suspect s'en va) DIRECT=0 ; site 8800, relais 8899
import{createRequire}from'module';const require=createRequire(import.meta.url);const{chromium,devices}=require('playwright');import fs from'fs';
const E=process.env,NT=+(E.NT||4),VIT=+(E.VIT||4),PH=E.PHOTO,R='relais=ws://127.0.0.1:8899',err=[];if(PH)fs.mkdirSync(PH,{recursive:true});
const b=await chromium.launch({args:['--disable-features=WebRtcHideLocalIpsWithMdns']});const suit=(p,n)=>{p.on('pageerror',e=>err.push(n+' '+e.message))};
const x=await b.newContext({viewport:{width:960,height:540}}),ec=await x.newPage();suit(ec,'écran');
await ec.addInitScript(([VIT,REG])=>{const v=performance.now.bind(performance);window.__vit=1;let a=v(),t=a;performance.now=()=>{const n=v();t+=(n-a)*window.__vit;a=n;return t};if(REG)localStorage.setItem('me_reg',REG)},[VIT,E.REG||'']);
await ec.goto(`http://127.0.0.1:8800/mensonge/?ecran=${E.ECRAN||'mur'}&${R}`);const code=await ec.evaluate(()=>{let n=0;const f=__ecran.image;__ecran.manuel(true);setInterval(()=>f(),400);return __ecran.code});
const NOMS=['Marie','Paul','Zoé','Karim','Léa','Bastien','Mamie Jo','Hugo','Inès','Théo','Clémence','Oncle Bob'],T=[];
async function tel(i){const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined}),p=await c.newPage();suit(p,'tel '+i);if(E.DIRECT==='0')await p.addInitScript(()=>{delete window.RTCPeerConnection});await p.goto(`http://127.0.0.1:8800/mensonge/m.html?${E.ECRAN==='sol'?'':'ecran=mur&'}${R}#${code}-0`);
  if(PH&&!i){await p.waitForTimeout(500);await p.screenshot({path:PH+'/accueil.png'})}await p.fill('#nom',NOMS[i]);await p.locator('#doigts button').nth(i).tap();await p.locator('#go').tap();T.push(p);return p}
await Promise.all([...Array(NT).keys()].map(tel));await ec.waitForFunction(n=>__ecran.J.size===n,NT);
const vus=new Set(),titres={},t0=Date.now();const page=async(p,i)=>{const o=await p.evaluate(()=>{const v=q=>{const e=document.querySelector(q);return e&&!e.hidden&&e.getClientRects().length>0};return{ph:window.__manette.S?.ph,cur:window.__manette.S?.cur===window.__manette.moi.id,ti:document.getElementById('titre').textContent,choix:v('#choix'),verite:v('#verite'),suspect:v('#suspect'),reac:v('#reac'),questions:v('#questions'),vote:v('#vote'),ouinon:v('#ouinon'),nombre:v('#nombre'),env:v('#enveloppe'),action:v('#action')&&!document.getElementById('action').disabled&&document.getElementById('action').textContent,debord:document.documentElement.scrollWidth>innerWidth+1,haut:document.documentElement.scrollHeight-innerHeight}});
  if(o.debord)err.push('débordement '+o.ph+' '+o.ti);
  if(PH){const s=o.ph+(o.cur?'-suspect':'')+['choix','verite','questions','vote','ouinon','nombre','env'].filter(q=>o[q]).map(q=>'-'+q).join('');if(!vus.has(s)){vus.add(s);await p.waitForTimeout(120);await p.screenshot({path:`${PH}/${s}.png`})}}return o};
let lance=false,arrive=!E.ARRIVE,parti=!E.DEPART,fini=false;const doigt=new Map(),phases=[];
while(Date.now()-t0<(+(E.MAXI||200))*1000&&!fini){const q=await ec.evaluate(()=>({ph:__ecran.ph,cur:__ecran.ma?.id,n:__ecran.J.size}));if(phases.at(-1)!==q.ph)phases.push(q.ph);
  if(q.ph==='podium'&&phases.length>3){fini=true}
  if(!arrive&&q.ph==='recit'){arrive=true;await tel(T.length)}
  await Promise.all(T.map(async(p,i)=>{if(p.isClosed())return;const o=await page(p,i),tape=async q=>{const l=p.locator(q);const n=await l.count();if(n)await l.nth(Math.random()*n|0).tap({timeout:1500}).catch(()=>{})};
    if(o.ph==='attente'&&o.action&&!lance&&!i){lance=true;await tape('#action')}
    else if(o.choix)await tape('#choix button');else if(o.verite)await tape('#verite .duo button');
    else if(o.suspect){if(!parti&&o.ph==='recit'){parti=true;console.log('le suspect s’en va');await p.close();return}
      if(!doigt.get(i)){doigt.set(i,1);await p.locator('#pad').dispatchEvent('pointerdown',{pointerId:5,clientX:200,clientY:400,isPrimary:true})}await p.evaluate(()=>{for(let i=0;i<4;i++)__manette.tremble(.2+Math.random()*.6)});if(o.action&&Math.random()<.35)await tape('#action')}
    else if(o.questions)await tape('#questions button');else if(o.vote&&Math.random()<.8)await tape('#vote .duo button');else if(o.ouinon)await tape('#ouinon button');else if(o.nombre)await tape('#nombre button');else if(o.reac&&Math.random()<.5)await p.locator('#reac button').nth(Math.random()*2|0).dispatchEvent('pointerdown',{pointerId:6}).catch(()=>{});else if(o.action&&o.ph!=='podium'&&o.ph!=='attente')await tape('#action');
    if(!o.suspect)doigt.delete(i)}));
  await ec.evaluate(v=>{const r=__ecran.ph;window.__vit=r==='verdict'||r==='sond3'?v*1.6:r==='recit'||r==='vote'||r==='dossier'||r==='sond1'||r==='sond2'?1.6:2.2},VIT);await ec.waitForTimeout(120)}
const f=await ec.evaluate(()=>({ph:__ecran.ph,classe:__ecran.classe.map(p=>[p.n,p.pts,p.bons,p.trompes,p.passes]),direct:[...__ecran.J.values()].filter(p=>p.pc).length,gage:__ecran.gage}));
if(PH)for(const i of[0,1])if(!T[i].isClosed()){await T[i].waitForTimeout(500);await page(T[i],i)}
console.log(`NT=${NT} ${fini?'partie finie':'PAS FINIE'} en ${((Date.now()-t0)/1000).toFixed(0)} s ; phases : ${phases.join(' ')}`);console.log(JSON.stringify(f));
if(fini){/* on rejoue depuis un téléphone */await ec.waitForTimeout(2600);const p=T.find(p=>!p.isClosed());await p.locator('#action').tap().catch(e=>err.push('rejoue '+e.message));await ec.waitForFunction(()=>__ecran.ph==='dossier',null,{timeout:6000}).then(()=>console.log('nouvelle partie lancée depuis un téléphone')).catch(()=>err.push('rejoue sans effet'))}
console.log(err.length?'ERREURS '+[...new Set(err)].join(' | '):'aucune erreur');await b.close();process.exit(err.length||!fini?1:0);
