/* Banc : l'écran et de vraies pages de téléphone jouent une partie entière. Site sur 8800, relais local sur 8899.
   NT=téléphones  ECRAN=sol|mur  VW VH=image  THEME=0..2  M=0..2 (3, 5, 8 manches)  X=suffixe des captures  DOS=dossier */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,NT=+(E.NT||3),EC=E.ECRAN||'sol',X=E.X||'',DOS=E.DOS||'/home/user/shots',REL=encodeURIComponent('ws://127.0.0.1:8899'),U='http://127.0.0.1:8800/bac/',errs=[];
const b=await pw.chromium.launch({args:['--no-sandbox']}),suit=(p,n)=>{p.on('pageerror',e=>errs.push(n+' : '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(n+' : '+m.text())})};
const ec=await(await b.newContext({viewport:{width:+(E.VW||1280),height:+(E.VH||720)}})).newPage();suit(ec,'écran');await ec.goto(U+'index.html?ecran='+EC+'&relais='+REL);await ec.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0);await ec.addStyleTag({content:'#barre,#gg-retour,a[href*="menu.html"]{display:none!important}'});
const code=await ec.evaluate(()=>__ecran.code),N=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Alexandrine'],tel=[],vus={};
const capE=async n=>{if(vus['e'+n])return;vus['e'+n]=1;await ec.waitForTimeout(400);await ec.screenshot({path:`${DOS}/be_${n}${X}.jpg`,type:'jpeg',quality:88})},capT=async(n,i=0)=>{if(vus['t'+n])return;vus['t'+n]=1;await tel[i].screenshot({path:`${DOS}/bt_${n}${X}.jpg`,type:'jpeg',quality:88})};
await capE('vide');for(let i=0;i<NT;i++){const p=await(await b.newContext({viewport:{width:390,height:i%2?640:780},hasTouch:true,isMobile:true})).newPage();suit(p,'tél '+i);await p.goto(U+'m.html?relais='+REL+'#'+code+'-0');await p.fill('#nom',N[i]);if(!i)await p.screenshot({path:DOS+'/bt_accueil'+X+'.jpg'});await p.click('#go');tel.push(p)}
await ec.waitForFunction(n=>__ecran.J.size===n,NT);await tel[0].waitForSelector('#reg:not([hidden])');await tel[0].click(`#reg div:nth-child(1) button:nth-child(${+(E.THEME||0)+1})`);await tel[0].waitForTimeout(200);await tel[0].click(`#reg div:nth-child(3) button:nth-child(${+(E.M||0)+1})`);await tel[0].waitForTimeout(500);
await capE('accueil');await capT('attente');await tel[NT-1].click('#commence');
/* un mot du dictionnaire, ou une invention, qui commence par la lettre */
const mot=(l,d,i)=>ec.evaluate(([l,d,i])=>{const L=(d||[]).flatMap(r=>[...BAC.dico[r]]).filter(m=>m[0]===l.toLowerCase());return L.length&&Math.random()<.85?L[Math.random()*(i<2?Math.min(3,L.length):L.length)|0]:l.toLowerCase()+['es chaussettes de tonton Michel','abuleux','ouli','aribou en slip'][Math.random()*4|0]},[l,d,i]);
let der='',faites=new Set(),t0=Date.now(),phs=[],stops=0;
while(Date.now()-t0<540e3){const e=await ec.evaluate(()=>({ph:__ecran.ph,k:__ecran.G.idM,cle:__ecran.G.cle,l:__ecran.G.lettre,m:__ecran.G.manche,cats:__ecran.G.cats,rire:!!(__ecran.G.cats[__ecran.G.cat]||{}).rire,cat:__ecran.G.cat,libre:__ecran.G.tour.some(x=>x.etat==='vote')}));
  if(e.ph!==der){phs.push(e.ph);der=e.ph}
  if(faites.has(e.ph+e.cle)){await ec.waitForTimeout(120);continue}
  if(e.ph==='tirage'){faites.add(e.ph+e.cle);await capE('tirage')}
  else if(e.ph==='ecrit'){faites.add(e.ph+e.cle);await Promise.all(tel.map(async(p,i)=>{await p.waitForSelector('#champs input');for(let j=0;j<e.cats.length;j++){if(i&&(i+j)%5===4)continue;const m=i===1&&j===1?'Zoulou':await mot(e.l,e.cats[j].d,i);await p.fill('#ch'+j,m).catch(()=>{});await p.waitForTimeout(150)}}));
    await capT('copie');if(NT>1)await capT('copie2',1);await capE('ecrit');if(e.m!==2){await tel[0].waitForTimeout(700);await tel[0].click('#stop',{timeout:3000}).then(()=>stops++).catch(x=>errs.push('STOP impossible manche '+e.m))}else await ec.evaluate(()=>__ecran.avance(200))}
  else if(e.ph==='ramasse'){faites.add(e.ph+e.cle);await capE('stop')}
  else if(e.ph==='vote'){faites.add(e.ph+e.cle);await tel[0].waitForSelector('#suivant:not([disabled])',{timeout:4000}).catch(()=>errs.push('pas de Suivant'));await ec.waitForTimeout(350);
    if(e.libre)for(let i=0;i<NT;i++){const B=await tel[i].$$('#reps .act button');if(B.length)await B[(i*3+e.cat)%B.length].click().catch(()=>{})}
    await capE('vote'+(e.rire?'_rire':''));await capT('vote'+(e.rire?'_rire':''));for(const p of tel)await p.click('#suivant',{timeout:1500}).catch(()=>{})}
  else if(e.ph==='verdict'){faites.add(e.ph+e.cle);await capE('verdict'+(e.rire?'_rire':''));await capT('verdict'+(e.rire?'_rire':''))}
  else if(e.ph==='notes'){faites.add(e.ph+e.cle);await ec.waitForTimeout(400);await capE('notes');await capT('notes');for(const p of tel)await p.click('#rejouer',{timeout:1500}).catch(()=>{})}
  else if(e.ph==='fin'){await ec.waitForTimeout(600);await capE('fin');await capT('fin',NT-1);const s=await ec.evaluate(()=>__ecran.classement().map(p=>p.n+' '+p.pts));console.log(s.join(', '));await tel[0].click('#rejouer');await ec.waitForFunction(()=>__ecran.ph==='tirage',null,{timeout:9000}).catch(()=>errs.push('Rejouer ne relance pas'));break}
  await ec.waitForTimeout(60)}
console.log(NT,'tél.',EC,'· durée',((Date.now()-t0)/1000|0)+' s','· STOP',stops,'· étapes',phs.length,phs[phs.length-1]);console.log(errs.length?errs.slice(0,10):'aucune erreur');await b.close();
