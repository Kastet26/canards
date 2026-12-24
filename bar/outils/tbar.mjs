/* Le bar de bout en bout : un écran, trois téléphones, le relais local. Site sur 8800, relais MQTT en websocket sur 8899.
   node tbar.mjs   (CAP=1 : garde des captures dans /home/user/shots) */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const B='http://127.0.0.1:8800/bar/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=process.env.CAP;
const b=await pw.chromium.launch({args:['--no-sandbox']});let rates=0;const ok=(c,t)=>{if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)};
const erreurs=p=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',e.message)});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_CONNECTION|404/.test(m.text())){rates++;console.log('console',m.text())}})};
const ce=await b.newContext({viewport:{width:1280,height:800}}),ecran=await ce.newPage();erreurs(ecran);
await ecran.goto(B+RL);await ecran.waitForFunction(()=>window.__ecran&&__ecran.adresse);
ok(await ecran.evaluate(()=>document.getElementById('fiche').open),'première ouverture : la feuille du stock s’ouvre');
const n0=await ecran.evaluate(()=>CARTE.filter(b=>servable(b,new Set(__ecran.S.manque),0)).length);const nT=await ecran.evaluate(()=>CARTE.length);ok(n0>=20&&n0<nT,'stock de départ : '+n0+' boissons sur '+nT);
if(CAP)await ecran.screenshot({path:'/home/user/shots/t_stock.jpg',type:'jpeg',quality:85});
await ecran.click('#stock button:has-text("Tequila")');ok(await ecran.evaluate(()=>!__ecran.S.manque.includes('tequila')&&__ecran.S.regle===1),'cocher la tequila');
await ecran.click('#fiche [data-ferme]');const adresse=await ecran.evaluate(()=>__ecran.adresse);ok(/m\.html\?p=[A-Z]{4}.*#[A-Z]{4}-0-\w{12}$/.test(adresse),'lien du QR code '+adresse.replace(/.*bar\//,''));
async function tel(nom,sam){const c=await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2}),p=await c.newPage();erreurs(p);await p.goto(adresse);await p.fill('#nom',nom);await p.click('#go');await p.waitForFunction(()=>window.__manette&&__manette.E);if(sam)await p.check('#sam');return p}
const E=()=>ecran.evaluate(()=>__ecran.S.cmd.map(o=>[o.k,o.b,o.p.n,o.e,o.q?o.q.n:'']));
const attends=(p,f,a)=>p.waitForFunction(f,a,{timeout:9000}).then(()=>true,()=>false);
const lea=await tel('Léa'),tom=await tel('Tom'),zoe=await tel('Zoé',true);
ok(await lea.locator('.verres button').count()===n0+1,'Léa voit toute la carte');ok(await zoe.locator('.verres button').count()===await ecran.evaluate(()=>CARTE.filter(b=>b.s&&servable(b,new Set(__ecran.S.manque),1)).length),'Zoé (sans alcool) ne voit que le sans alcool');
ok(await zoe.locator('#mention').isHidden()&&await lea.locator('#mention').isVisible(),'la mention légale suit la carte');
if(CAP){await lea.screenshot({path:'/home/user/shots/t_tel_carte.jpg',type:'jpeg',quality:85});}
/* Léa commande un mojito */
await lea.click('.verres button:has-text("Mojito"):not(:has-text("Virgin"))');await lea.waitForTimeout(500);if(CAP)await lea.screenshot({path:'/home/user/shots/t_tel_fiche.jpg',type:'jpeg',quality:85});
await lea.click('#fCommande');ok(await attends(ecran,()=>__ecran.S.cmd.length===1&&__ecran.S.cmd[0].b==='mojito'&&__ecran.S.cmd[0].e===0),'la commande de Léa arrive à l’écran');
ok(await attends(lea,()=>!document.getElementById('mien').hidden&&/Ton Mojito/.test(document.getElementById('mien').textContent)),'Léa voit sa commande');
await lea.click('.verres button:has-text("Spritz")');ok(await lea.locator('#fCommande').isDisabled(),'un seul verre à la fois');await lea.click('#fiche [data-ferme]');
ok(await attends(ecran,()=>document.querySelectorAll('#bons .bon').length===1&&/Commandé par/.test(document.getElementById('sur').textContent)&&document.getElementById('ti').textContent==='Mojito'),'le mur montre la commande et sa recette');
/* Tom passe derrière le bar */
await tom.click('#oBar');ok(await attends(tom,()=>document.querySelectorAll('#aFaire .bon').length===1),'Tom voit la commande');await tom.check('#barman');
if(CAP)await tom.screenshot({path:'/home/user/shots/t_tel_bar.jpg',type:'jpeg',quality:85});
await tom.click('#aFaire .bon button');ok(await attends(ecran,()=>__ecran.S.cmd[0].e===1&&__ecran.S.cmd[0].q.n==='Tom'),'Tom prend la commande');
ok(await attends(tom,()=>!document.getElementById('enCours').hidden&&document.querySelectorAll('#enCours .gestes li').length===3),'la recette s’affiche chez Tom');
ok(await attends(lea,()=>/Tom est en train/.test(document.getElementById('mien').textContent)),'Léa sait que Tom s’en occupe');
ok(await attends(ecran,()=>/prépare pour/.test(document.getElementById('sur').textContent)&&document.querySelectorAll('#gestes li').length===3),'le mur dit qui prépare pour qui');
await ecran.waitForTimeout(4500);ok(await ecran.evaluate(()=>(__ecran.E.bm||[]).some(x=>x[0]==='Tom')),'Tom est annoncé derrière le bar');
if(CAP){await ecran.screenshot({path:'/home/user/shots/t_prepa.jpg',type:'jpeg',quality:85});await tom.screenshot({path:'/home/user/shots/t_tel_recette.jpg',type:'jpeg',quality:85,fullPage:true})}
/* Zoé commande pendant ce temps : le téléphone de Tom la lui annonce */
await zoe.click('.verres button:has-text("Virgin mojito")');await zoe.click('#fCommande');ok(await attends(tom,()=>/Nouvelle commande : Virgin mojito pour Zoé/.test(document.getElementById('dit').textContent)),'Tom est prévenu de la commande de Zoé');
await tom.click('#enCours .gestes li >> nth=0');await tom.click('#enCours .bas button.vif');ok(await attends(ecran,()=>__ecran.S.cmd[0].e===2&&__ecran.S.nb===1&&__ecran.S.faits[Object.keys(__ecran.S.faits)[0]].nb===1),'Tom dit que c’est prêt');
ok(await attends(lea,()=>/est prêt/.test(document.getElementById('dit').textContent)&&/Il est prêt/.test(document.getElementById('mien').textContent)),'Léa est prévenue');
ok(await attends(ecran,()=>/C’est prêt/.test(document.getElementById('sur').textContent)),'le mur fête le verre prêt');if(CAP){await ecran.waitForTimeout(900);await ecran.screenshot({path:'/home/user/shots/t_pret.jpg',type:'jpeg',quality:85});await lea.screenshot({path:'/home/user/shots/t_tel_pret.jpg',type:'jpeg',quality:85})}
await lea.click('#mien button.vif');ok(await attends(ecran,()=>__ecran.S.cmd.length===1&&__ecran.S.cmd[0].b==='vmojito'),'Léa a pris son verre : le bon s’en va');
/* Zoé prépare le sien, puis il manque de la menthe */
await zoe.click('#mien button.vif');ok(await attends(zoe,()=>!document.getElementById('vBar').hidden&&!document.getElementById('enCours').hidden),'Zoé prépare le sien');
await zoe.click('#enCours .bas button:has-text("Il manque")');await zoe.click('#manqueL button:has-text("menthe")');
ok(await attends(ecran,()=>__ecran.S.cmd.length===0&&__ecran.S.manque.includes('menthe')),'plus de menthe : la commande est rendue');
ok(await attends(zoe,()=>/plus de menthe fraîche/.test(document.getElementById('dit').textContent)),'Zoé est prévenue');
ok(await attends(lea,()=>![...document.querySelectorAll('.verres b')].some(e=>/ojito/.test(e.textContent))),'les mojitos quittent la carte de Léa');
/* le stock depuis un téléphone, puis la carte sans alcool */
await tom.click('#stockD summary');await tom.click('#stock button:text-is("Menthe fraîche")');ok(await attends(lea,()=>[...document.querySelectorAll('.verres b')].some(e=>/Mojito/.test(e.textContent))),'Tom remet la menthe : les mojitos reviennent');
await lea.click('#oCarte');await lea.click('.verres button:has-text("Spritz")');await lea.click('#fMoi');ok(await attends(ecran,()=>__ecran.S.cmd.length===1&&__ecran.S.cmd[0].e===1&&__ecran.S.cmd[0].q.n==='Léa'),'Léa commande et prépare son spritz d’un seul geste');
await ecran.evaluate(()=>{__ecran.BAR.sans(1);__ecran.etat(true)});ok(await attends(lea,()=>![...document.querySelectorAll('.verres b')].some(e=>/Spritz/.test(e.textContent))&&/sans alcool/.test(document.getElementById('dit').textContent)),'soirée sans alcool : le spritz est rendu, la carte change');
await ecran.evaluate(()=>{__ecran.BAR.sans(0);__ecran.etat(true)});
/* l'écran touché : un bon, « c'est prêt » */
await tom.click('#oCarte');await tom.click('.verres button:has-text("Chocolat")');await tom.click('#fCommande');await attends(ecran,()=>document.querySelectorAll('#bons .bon').length===1);await ecran.waitForTimeout(900);
await ecran.click('#bons .bon');await ecran.click('#bonPret');ok(await attends(ecran,()=>__ecran.S.cmd[0]&&__ecran.S.cmd[0].e===2),'bon touché sur l’écran : prêt');ok(await attends(tom,()=>/Chocolat chaud est prêt/.test(document.getElementById('dit').textContent)),'Tom est prévenu pour son chocolat');
/* commander depuis l'écran */
await ecran.evaluate(()=>document.body.classList.add('touche'));await ecran.waitForTimeout(500);await ecran.click('#bIci');await ecran.click('#noms button:has-text("Nouveau")');await ecran.fill('#iNom','Mamie');await ecran.keyboard.press('Enter');if(CAP){await ecran.waitForTimeout(600);await ecran.screenshot({path:'/home/user/shots/t_ici.jpg',type:'jpeg',quality:85})}
await ecran.click('#choix button:has-text("Kir royal")');ok(await attends(ecran,()=>__ecran.S.cmd.some(o=>o.p.n==='Mamie'&&o.b==='kirroyal')),'commande passée sur l’écran pour Mamie');
/* l'écran rechargé garde tout ; un second écran recopie */
const avant=JSON.stringify(await E()),code=await ecran.evaluate(()=>__ecran.code);await ecran.reload();await ecran.waitForFunction(()=>window.__ecran&&__ecran.adresse);ok(JSON.stringify(await E())===avant&&await ecran.evaluate(()=>!document.getElementById('fiche').open),'écran rechargé : commandes gardées, pas de feuille');
const ct=await b.newContext({viewport:{width:1920,height:1080}}),tele=await ct.newPage();erreurs(tele);await tele.goto(B+RL+'#suit='+code);ok(await attends(tele,()=>document.querySelectorAll('#bons .bon').length===2),'la télé recopie les deux bons');
await tele.click('#bons .bon >> nth=1');await tele.click('#bonAnnule');ok(await attends(ecran,()=>__ecran.S.cmd.length===1),'un bon annulé depuis la télé');
if(CAP){await tele.waitForTimeout(800);await tele.screenshot({path:'/home/user/shots/t_tele.jpg',type:'jpeg',quality:85})}
/* un téléphone rouvert entre sans redonner son prénom */
await lea.reload();ok(await attends(lea,()=>window.__manette&&__manette.E&&document.getElementById('salle').classList.contains('on')),'Léa rouvre la page : elle est déjà dedans');
console.log(rates?rates+' RATES':'bar : tout est bon');await b.close();process.exit(rates?1:0);
