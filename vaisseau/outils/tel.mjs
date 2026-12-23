/* Banc complet : l'écran et de vraies pages de téléphone, reliés par le relais local. Des robots lisent les ordres et touchent les vrais boutons.
   NT=téléphones (3)  RATE=part d'ordres qu'ils laissent passer (0.1)  CIBLE=ordres par secteur (6, pour aller vite)  SHOTS=0 sans captures  SECT=secteur de départ  MAXS=durée maxi  TW TH=taille des téléphones
   Il faut le site sur 8800 et le relais local 8899 (broker.mjs). */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const NT=+(process.env.NT||3),RATE=+(process.env.RATE??.1),CIBLE=+(process.env.CIBLE||6),SHOTS=process.env.SHOTS!=='0',SECT=+(process.env.SECT||0),MAXS=+(process.env.MAXS||420),DOS=process.env.DOS||'/home/user/shots',REL='ws://127.0.0.1:8899';
const b=await pw.chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
const suit=(p,n)=>{p.on('pageerror',e=>errs.push(n+' : '+e.message+(e.stack||'').slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(n+' : '+m.text().slice(0,300))})};
const ec=await(await b.newContext({viewport:{width:800,height:450}})).newPage();suit(ec,'écran');await ec.addInitScript(()=>{window.__banc=1});
await ec.goto('http://127.0.0.1:8800/vaisseau/index.html?relais='+encodeURIComponent(REL));await ec.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:60000});await ec.addStyleTag({content:'#barre,#gg-retour{display:none!important}'});
const code=await ec.evaluate(()=>__ecran.code);console.log('code',code);
const NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha'],tel=[];
for(let i=0;i<NT;i++){const cx=await b.newContext({viewport:{width:+(process.env.TW||390),height:+(process.env.TH||(i%2?700:780))},hasTouch:true,isMobile:true}),p=await cx.newPage();suit(p,'tél '+i);
  await p.goto('http://127.0.0.1:8800/vaisseau/m.html?relais='+encodeURIComponent(REL)+'#'+code+'-0');await p.fill('#nom',NOMS[i]);if(i===0&&SHOTS)await p.screenshot({path:DOS+'/vt_0accueil.jpg',type:'jpeg',quality:88});await p.click('#go');
  /* un faux capteur de mouvement : __gz = pesanteur (8,5 = écran vers le haut), __sec = secousses */
  await p.evaluate(()=>{window.__gz=8.5;window.__sec=0;setInterval(()=>{const s=window.__sec;__manette.mouvement({accelerationIncludingGravity:{x:0,y:4,z:window.__gz},acceleration:{x:(Math.random()-.5)*s,y:(Math.random()-.5)*s,z:0}})},30)});tel.push(p)}
await ec.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:30000});console.log(NT,'téléphones à bord');
const cap=async(nom,i=0)=>{if(SHOTS)await tel[i].screenshot({path:DOS+'/vt_'+nom+'.jpg',type:'jpeg',quality:88})},capE=async nom=>{if(SHOTS)await ec.screenshot({path:DOS+'/ve_'+nom+'.jpg',type:'jpeg',quality:86})};
await tel[0].waitForTimeout(1200);await cap('1attente');await capE('accueil');
if(NT>1)for(const p of tel)await p.click('#pret').catch(()=>{});
if(SECT)await ec.evaluate(s=>{const f=__ecran.mission;__ecran.G.__s=s},SECT);
const vus=new Map(),faits=new Set(),t0=Date.now();let der='',nb=0,tenus=false,alVu='';const pris={};
while(Date.now()-t0<MAXS*1000){await ec.waitForTimeout(250);
  const e=await ec.evaluate(C=>{const Q=__ecran,G=Q.G;if(Q.ph==='brief'&&G.cible!==C){G.cible=C}return{ph:Q.ph,sect:G.sect,pv:G.pv,pvMax:G.pvMax,charge:G.charge,al:G.al&&{t:G.al.type,e:G.al.e},ord:[...G.ord.values()].map(o=>{const k=G.ctl.get(o.c);return{k:o.k,c:o.c,v:o.v,t:k.d[1],p:k.p,de:o.p,x:o.x}}),J:[...Q.J.values()].map(p=>p.id)}},CIBLE);
  const cle=e.ph+(e.al?'/'+e.al.t+e.al.e:'');if(cle!==der){console.log(((Date.now()-t0)/1000).toFixed(1)+' s',cle,'secteur',e.sect+1,'coque',e.pv+'/'+e.pvMax,'saut',e.charge);der=cle;tenus=false;
    if(e.ph==='brief'&&!pris.brief){pris.brief=1;await tel[0].waitForTimeout(700);await cap('2brief');await capE('brief')}
    if(e.ph==='fin'){await tel[0].waitForTimeout(1500);await cap('9fin');await capE('fin');break}
    if(e.ph==='boum'){await tel[0].waitForTimeout(4500);await capE('boum')}
    if(e.ph==='hyper'&&!pris.hyper){pris.hyper=1;await tel[0].waitForTimeout(2000);await capE('hyper')}}
  if(e.ph==='jeu'&&!e.al){for(const o of e.ord){if(!vus.has(o.k))vus.set(o.k,{t:Date.now()+1200+Math.random()*2600,rate:Math.random()<RATE})}
    if(!pris.jeu&&e.ord.length>=Math.min(NT,2)&&e.charge>=1){pris.jeu=1;const o=e.ord[0],i=e.J.indexOf(o.de);await cap('3jeu',Math.max(0,i));await cap('3jeu_b',(Math.max(0,i)+1)%NT);await capE('jeu')}
    for(const o of e.ord){const v=vus.get(o.k);if(!v||v.rate||faits.has(o.k)||Date.now()<v.t)continue;faits.add(o.k);nb++;const i=e.J.indexOf(o.p);if(i<0)continue;const sel=o.t==='b'?'[data-c="'+o.c+'"] button':'[data-c="'+o.c+'"] button[data-v="'+o.v+'"]';
      await tel[i].dispatchEvent(sel,'pointerdown').catch(x=>errs.push('bouton introuvable '+sel+' '+o.x))}}
  if(e.ph==='jeu'&&e.al){const k=e.al.t+e.al.e;if(k!==alVu){alVu=k;const sec=e.al.t==='meteores'&&e.al.e<2?45:0,gz=e.al.t==='eruption'&&e.al.e<2?-9.3:8.5;
      for(let i=0;i<NT;i++)await tel[i].evaluate(([s,g,i,r])=>{window.__sec=s;window.__gz=i===0&&r?8.5:g},[sec,gz,i,RATE>.3]);await tel[0].waitForTimeout(900);await cap('5'+k);if(e.al.e===1)await capE(k)}}
  if(e.ph==='saut'&&!tenus){tenus=true;await tel[0].waitForTimeout(600);await cap('6saut');for(let i=0;i<NT;i++){await tel[i].waitForTimeout(350);await tel[i].dispatchEvent('.rond','pointerdown',{pointerId:1}).catch(x=>errs.push('levier '+x.message.slice(0,80)))}await capE('saut');await cap('6saut_tenu')}}
const fin=await ec.evaluate(()=>{const Q=__ecran,G=Q.G;return{ph:Q.ph,sect:G.sect,gagne:G.gagne,reussis:G.reussis,rates:G.rates,J:[...Q.J.values()].map(p=>p.n+' ok'+p.ok+' fait'+p.fait+' raté'+p.rate)}});
console.log(JSON.stringify(fin),'gestes des robots :',nb);console.log(errs.length?errs.slice(0,10):'aucune erreur');await b.close();
