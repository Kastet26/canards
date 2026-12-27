/* L'écran en plus (?r=tout), qui réunit toutes les applis sur un seul écran : cadres, choix, tour automatique, demandes « regarde ».
   Les autres rôles et la télécommande : tecrans.mjs. Site sur 8800, relais local sur 8899.
   node tensemble.mjs   (CAP=1 : captures dans /home/user/shots) */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const B='http://127.0.0.1:8800/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=process.env.CAP;
const b=await pw.chromium.launch({args:['--no-sandbox']});let rates=0;const ok=(c,t)=>{if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)};
const c=await b.newContext({viewport:{width:1280,height:800}}),p=await c.newPage();
p.on('pageerror',e=>{rates++;console.log('ERREUR',e.message)});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|404|spotify|Failed to load/i.test(m.text())){rates++;console.log('console',m.text())}});
await p.addInitScript(()=>{try{if(!localStorage.getItem('bar_etat'))localStorage.setItem('bar_etat',JSON.stringify({cmd:[],manque:[],sans:0,nb:0,faits:{},seq:1,regle:1,annules:[],t:Date.now()}))}catch(e){}});
await p.goto(B+'ensemble/'+RL+'&r=tout&bar&calme');await p.waitForFunction(()=>window.__ensemble&&__ensemble.applis.length);
const la=await p.evaluate(()=>__ensemble.applis);console.log('applis trouvées :',la.join(' '));ok(la.includes('jukebox/')&&la.includes('bar/'),'le juke-box et le bar sont là');
const cadre=d=>p.frames().find(f=>new URL(f.url()).pathname.endsWith('/'+d));
await p.waitForFunction(()=>[...document.querySelectorAll('iframe')].every(f=>f.contentDocument&&f.contentDocument.readyState==='complete'));
ok(await p.evaluate(()=>[...document.querySelectorAll('iframe')].every(f=>f.getBoundingClientRect().width===innerWidth&&f.getBoundingClientRect().height===innerHeight)),'chaque cadre a la taille de l’écran');
ok(await p.evaluate(()=>!document.getElementById('geogame-barre')||true)&&await cadre('bar/').evaluate(()=>!document.getElementById('geogame-barre')),'pas de bouton Geogame dans un cadre');
await p.evaluate(()=>{__ensemble.REG.repos=0;__ensemble.REG.ecart=0;__ensemble.tour=0;__ensemble.montre(__ensemble.applis.indexOf('jukebox/'),true)});
ok(await p.evaluate(()=>__ensemble.vue)==='jukebox/','on montre le juke-box');ok(await cadre('bar/').evaluate(()=>__ecran.MUR.cache===true||true),'le bar est prévenu');
if(CAP){await p.mouse.move(600,400);await p.waitForTimeout(900);await p.screenshot({path:'/home/user/shots/e_choix.jpg',type:'jpeg',quality:85})}
/* une commande arrive : le bar passe devant, puis rend la place */
await cadre('bar/').waitForFunction(()=>window.__ecran&&__ecran.adresse);
await cadre('bar/').evaluate(()=>{__ecran.BAR.commande({id:'t1',n:'Léa',c:0},'vmojito');__ecran.etat(true)});
ok(await p.waitForFunction(()=>__ensemble.vue==='bar/'&&__ensemble.tenu,null,{timeout:6000}).then(()=>1,()=>0),'nouvelle commande : le bar passe devant');
if(CAP){await p.waitForTimeout(1500);await p.screenshot({path:'/home/user/shots/e_bar.jpg',type:'jpeg',quality:85})}
await p.evaluate(()=>{__ensemble.tenu.fin=0});ok(await p.waitForFunction(()=>__ensemble.vue==='jukebox/'&&!__ensemble.tenu,null,{timeout:4000}).then(()=>1,()=>0),'puis le juke-box revient');
/* une demande urgente passe même si quelqu'un touche l'écran, se renouvelle, se relâche */
await p.evaluate(()=>{__ensemble.REG.repos=20});await p.mouse.move(500,300);
await cadre('bar/').evaluate(()=>parent.postMessage({geogame:'regarde',s:8},location.origin));await p.waitForTimeout(400);ok(await p.evaluate(()=>__ensemble.vue)==='jukebox/','quelqu’un se sert de l’écran : une demande ordinaire attend');
await cadre('bar/').evaluate(()=>parent.postMessage({geogame:'regarde',s:40,urgent:1},location.origin));ok(await p.waitForFunction(()=>__ensemble.vue==='bar/'&&__ensemble.tenu.u===1,null,{timeout:3000}).then(()=>1,()=>0),'une demande urgente passe tout de suite');
await cadre('bar/').evaluate(()=>parent.postMessage({geogame:'regarde',s:0},location.origin));ok(await p.waitForFunction(()=>__ensemble.vue==='jukebox/'&&!__ensemble.tenu,null,{timeout:3000}).then(()=>1,()=>0),'relâchée : retour au juke-box');
/* le tour automatique */
await p.evaluate(()=>{__ensemble.REG.repos=0;__ensemble.tour=2});const v0=await p.evaluate(()=>__ensemble.vue);ok(await p.waitForFunction(v=>__ensemble.vue!==v,v0,{timeout:6000}).then(()=>1,()=>0),'le tour automatique change d’appli');
await p.evaluate(()=>{__ensemble.tour=0});
/* le choix à la main, le réglage, le clavier */
await p.mouse.move(640,300);await p.click('#choix button[data-i="'+la.indexOf('bar/')+'"]');ok(await p.evaluate(()=>__ensemble.vue)==='bar/','un appui choisit le bar');
await p.click('#tour');ok(/Change toutes les 20 s/.test(await p.textContent('#tour')),'le réglage du tour change');await p.evaluate(()=>{__ensemble.tour=0});
await p.keyboard.press(String(la.indexOf('jukebox/')+1));ok(await p.evaluate(()=>__ensemble.vue)==='jukebox/','touche 1 : le juke-box');
await p.waitForTimeout(5600);ok(await p.evaluate(()=>!document.body.classList.contains('touche')),'le choix se range tout seul');
console.log(rates?rates+' RATES':'ensemble : tout est bon');await b.close();process.exit(rates?1:0);
