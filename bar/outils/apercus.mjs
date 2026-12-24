import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const B='http://127.0.0.1:8800/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899');const b=await pw.chromium.launch({args:['--no-sandbox']});
const graine=()=>{localStorage.setItem('bar_etat',JSON.stringify({cmd:[],manque:[],sans:0,nb:0,faits:{},seq:0,regle:1,annules:[],vu:Date.now()}))};
const remplis=()=>{const P=(i,n,c)=>({id:'inv'+i+'aaaa',n,c}),B=__ecran.BAR;B.commande(P(1,'Léa',4),'mojito');B.commande(P(2,'Tom',2),'chocolat');B.commande(P(3,'Zoé',0),'shirley');B.prend(P(4,'Hugo',6),1);__ecran.etat(true)};
async function ecran(w,h,ech,f){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:ech}),p=await c.newPage();await p.addInitScript(graine);await p.goto(B+'bar/'+RL);await p.waitForFunction(()=>window.__ecran&&__ecran.adresse);await p.evaluate(()=>document.fonts.ready);await p.evaluate(remplis);await p.waitForTimeout(9000);await f(p);await c.close()}
/* vignette de l'accueil (4:3) et grands aperçus */
await ecran(1024,768,1,async p=>{await p.evaluate(()=>document.getElementById('geogame-barre')?.remove());await p.screenshot({path:'/home/user/shots/ap_bar_43.png'})});
await ecran(1280,800,2,async p=>{await p.evaluate(()=>document.getElementById('geogame-barre')?.remove());await p.screenshot({path:'/home/user/shots/apercu-bar-tablette.jpg',type:'jpeg',quality:88});
  await p.evaluate(()=>{__ecran.BAR.pret({id:'inv4aaaa',n:'Hugo',c:6},1);__ecran.etat(true)});await p.waitForTimeout(2600);await p.screenshot({path:'/home/user/shots/apercu-bar-pret.jpg',type:'jpeg',quality:88})});
/* la carte seule, sur une télé */
{const c=await b.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1}),p=await c.newPage();await p.addInitScript(graine);await p.goto(B+'bar/'+RL);await p.waitForFunction(()=>window.__ecran&&__ecran.adresse);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(2500);await p.evaluate(()=>document.getElementById('geogame-barre')?.remove());await p.screenshot({path:'/home/user/shots/apercu-bar-tele.jpg',type:'jpeg',quality:88});
  /* téléphones */
  const adresse=await p.evaluate(()=>__ecran.adresse);const ct=await b.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const t=await ct.newPage();await t.goto(adresse);await t.fill('#nom','Léa');await t.screenshot({path:'/home/user/shots/tel0.png'});await t.click('#go');await t.waitForFunction(()=>window.__manette&&__manette.E);await t.waitForTimeout(1500);await t.screenshot({path:'/home/user/shots/tel1.png'});
  await t.click('.verres button:has-text("Shirley")');await t.waitForTimeout(700);await t.screenshot({path:'/home/user/shots/tel2.png'});await t.click('#fMoi');await t.waitForFunction(()=>!document.getElementById('enCours').hidden);await t.waitForTimeout(3500);await t.screenshot({path:'/home/user/shots/tel3.png'});await c.close();await ct.close()}
/* ensemble */
{const c=await b.newContext({viewport:{width:1024,height:768},deviceScaleFactor:1}),p=await c.newPage();await p.addInitScript(graine);await p.goto(B+'ensemble/'+RL);await p.waitForFunction(()=>window.__ensemble&&__ensemble.applis.length);
  const f=()=>p.frames().find(f=>new URL(f.url()).pathname.endsWith('/bar/'));await f().waitForFunction(()=>window.__ecran&&__ecran.adresse);await f().evaluate(remplis);await p.evaluate(()=>{__ensemble.tour=0;__ensemble.montre(__ensemble.applis.indexOf('bar/'),true)});
  await p.waitForTimeout(9000);await p.mouse.move(500,400);await p.waitForTimeout(800);await p.evaluate(()=>document.getElementById('geogame-barre')?.remove());await p.screenshot({path:'/home/user/shots/ap_ens_43.png'});await c.close()}
await b.close();
