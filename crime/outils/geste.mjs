/* Banc des gestes du téléphone : on fait glisser la vue avec de vrais événements de pointeur, dans les quatre sens de « Tourner ma vue »,
   on touche la mini-carte, et on vérifie que l'outil va bien là où le doigt l'emmène (sur le téléphone et sur l'écran).
   Il faut le site sur 8800 et un relais MQTT local sur 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const REL='ws://127.0.0.1:8899',DOS=process.env.DOS||'/home/user/shots',b=await pw.chromium.launch({args:['--no-sandbox','--allow-loopback-in-peer-connection']}),errs=[];
const suit=(p,n)=>{p.on('pageerror',e=>errs.push(n+' : '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/404|ERR_/.test(m.text()))errs.push(n+' : '+m.text().slice(0,200))})};
const ec=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();suit(ec,'écran');
await ec.goto('http://127.0.0.1:8800/crime/index.html?relais='+encodeURIComponent(REL));await ec.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&__ecran.nImg>0);const code=await ec.evaluate(()=>__ecran.code);
const p=await(await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage();suit(p,'tél');
await p.goto('http://127.0.0.1:8800/crime/m.html?relais='+encodeURIComponent(REL)+'#'+code+'-0');await p.fill('#nom','Doigt');await p.click('#go');await p.waitForFunction(()=>__manette.page==='attente'&&__manette.S);
await p.click('#pret');await p.waitForFunction(()=>__manette.page==='brief',null,{timeout:20000});
const sticky=await p.evaluate(()=>{const r=document.getElementById('compris').getBoundingClientRect();return r.bottom<=innerHeight+1&&r.top>innerHeight*.6});console.log('bouton « Compris » visible sans défiler :',sticky);if(!sticky)errs.push('bouton Compris hors de vue');
await p.screenshot({path:DOS+'/cg_brief.jpg',type:'jpeg',quality:85});
await p.click('#compris');await p.waitForFunction(()=>__manette.page==='jeu',null,{timeout:20000});await p.waitForTimeout(500);
const pos=()=>p.evaluate(()=>__manette.pos),r=await p.evaluate(()=>{const r=document.getElementById('v').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}});
const ppm=await p.evaluate(()=>{const v=document.getElementById('v');return Math.min(v.clientWidth,v.clientHeight)/(2*CRIME.OUTILS[__manette.o].vue)});
/* dans chaque sens : glisser de 80 px vers la droite puis de 60 px vers le bas ; ce qu'on voit doit suivre le doigt */
const attendu=[[[-1,0],[0,-1]],[[0,1],[-1,0]],[[1,0],[0,1]],[[0,-1],[1,0]]];
for(let rot=0;rot<4;rot++){await p.evaluate(()=>__manette.va(0,0));
  for(const[k,[dx,dy]] of [[0,[80,0]],[1,[0,60]]]){const a=await pos();await p.mouse.move(r.x,r.y);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(r.x+dx*i/8,r.y+dy*i/8);await p.mouse.up();const z=await pos(),d=Math.hypot(dx,dy)/ppm,e=attendu[rot][k],okx=Math.abs((z[0]-a[0])-e[0]*d)<.03,oky=Math.abs((z[1]-a[1])-e[1]*d)<.03;
    console.log('sens',rot,k?'bas   ':'droite','déplacement',(z[0]-a[0]).toFixed(2),(z[1]-a[1]).toFixed(2),okx&&oky?'ok':'FAUX');if(!okx||!oky)errs.push('glissement faux, sens '+rot)}
  /* la mini-carte : toucher son centre ramène au centre de la pièce, toucher un coin emmène dans le coin correspondant */
  const m=await p.evaluate(()=>{const r=document.getElementById('mini').getBoundingClientRect();return{x:r.left,y:r.top,w:r.width,h:r.height}});
  await p.mouse.click(m.x+m.w*.5,m.y+m.h*.5);await p.waitForTimeout(700);const c0=await pos();await p.mouse.click(m.x+m.w*.85,m.y+m.h*.2);await p.waitForTimeout(700);const c1=await pos();
  const coin=[[1,-1],[-1,-1],[-1,1],[1,1]][rot],okc=Math.hypot(c0[0],c0[1])<.15&&Math.sign(c1[0])===coin[0]&&Math.sign(c1[1])===coin[1];console.log('sens',rot,'mini-carte : centre',c0.map(v=>v.toFixed(2)).join(' '),' coin',c1.map(v=>v.toFixed(2)).join(' '),okc?'ok':'FAUX');if(!okc)errs.push('mini-carte fausse, sens '+rot);
  await p.waitForTimeout(300);const e=await ec.evaluate(()=>{const q=[...__ecran.J.values()][0];return[q.x,q.y,q.direct]}),z=await pos();if(Math.hypot(e[0]-z[0],e[1]-z[1])>.02)errs.push('écran en retard : '+e+' / '+z);else console.log('   écran à jour, liaison directe :',e[2]);
  if(rot===1)await p.screenshot({path:DOS+'/cg_tourne.jpg',type:'jpeg',quality:85});
  await p.click('#tourne');await p.waitForTimeout(200)}
console.log(errs.length?'ERREURS\n'+errs.join('\n'):'aucune erreur');await b.close();process.exit(errs.length?1:0);
