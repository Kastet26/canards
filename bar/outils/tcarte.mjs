/* L'atelier de la carte : l'hôte ajoute, modifie et retire des ingrédients et des boissons ; un téléphone et une télé suivent.
   Site sur 8800, relais MQTT en websocket sur 8899.   node tcarte.mjs   (CAP=1 : captures dans /home/user/shots) */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const B='http://127.0.0.1:8800/bar/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=process.env.CAP;
const b=await pw.chromium.launch({args:['--no-sandbox']});let rates=0;const ok=(c,t)=>{if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)};
const erreurs=p=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',e.message)});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_CONNECTION|404/.test(m.text())){rates++;console.log('console',m.text())}})};
const cap=(p,n,o={})=>CAP?p.screenshot({path:'/home/user/shots/c_'+n+'.jpg',type:'jpeg',quality:86,...o}):0;
const attends=(p,f,a)=>p.waitForFunction(f,a,{timeout:9000}).then(()=>true,()=>false);
const ce=await b.newContext({viewport:{width:1440,height:900}}),ecran=await ce.newPage();erreurs(ecran);
await ecran.addInitScript(()=>{if(!localStorage.getItem('bar_etat'))localStorage.setItem('bar_etat',JSON.stringify({cmd:[],manque:['tequila','triplesec'],sans:0,nb:0,faits:{},seq:0,regle:1,annules:[],vu:Date.now()}))});
await ecran.goto(B+RL);await ecran.waitForFunction(()=>window.__ecran&&__ecran.adresse);const adresse=await ecran.evaluate(()=>__ecran.adresse);
const ct=await b.newContext({viewport:{width:390,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2}),lea=await ct.newPage();erreurs(lea);
await lea.goto(adresse);await lea.fill('#nom','Léa');await lea.click('#go');await lea.waitForFunction(()=>window.__manette&&__manette.E);
const surCarte=(p,n)=>p.evaluate(n=>[...document.querySelectorAll('#carte .verres b')].some(e=>e.lastChild.textContent===n),n);
ok(await ecran.evaluate(()=>__ecran.E.cv===0)&&await surCarte(lea,'Mojito'),'au départ : la carte d’origine, version 0');
/* l'atelier s'ouvre depuis les réglages */
await ecran.evaluate(()=>document.body.classList.add('touche'));await ecran.waitForTimeout(400);await ecran.click('#bReglages');await ecran.click('#bCarte');
ok(await ecran.evaluate(()=>document.getElementById('atelier').open&&document.querySelectorAll('#aCorps .aRang').length===34),'« Modifier la carte » : les 34 boissons');await ecran.waitForTimeout(400);await cap(ecran,'liste');
/* un ingrédient de plus */
await ecran.click('#aOnglets [data-o=i]');await cap(ecran,'ingredients');await ecran.click('#aCorps .aPuces >> nth=1 >> button.plus');await ecran.fill('#aIngrNom','Jus de mangue');await ecran.click('#aIngrOk');
ok(await ecran.evaluate(()=>STOCK[1][1].some(x=>x[1]==='Jus de mangue')&&__ecran.E.cv>0),'ingrédient ajouté : Jus de mangue, rangé dans « Sans alcool »');
await lea.click('#oBar');await lea.click('#stockD summary');ok(await attends(lea,()=>[...document.querySelectorAll('#stock button')].some(e=>e.textContent==='Jus de mangue'&&e.getAttribute('aria-pressed')==='true')),'le téléphone reçoit la carte : l’ingrédient y est, coché');await lea.click('#oCarte');
/* une boisson de plus, avec cet ingrédient et un autre créé au passage */
await ecran.click('#aOnglets [data-o=b]');await ecran.click('#aNeuve');await ecran.click('#aGarde');ok(await ecran.locator('#aErreur').isVisible(),'sans nom : la fiche le dit');
await ecran.fill('#aNom','Mangue tonic');await ecran.click('#aSans [data-v="1"]');ok(await ecran.evaluate(()=>document.querySelector('#aRub [aria-pressed=true]').dataset.v==='s'),'sans alcool : rangée dans « Sans alcool »');
await ecran.fill('#aPhrase','Mangue, tonic et citron vert : le soleil en hiver.');
const L=n=>ecran.locator('#aIngrL .aLigne').nth(n);
await L(0).locator('.dose').fill('10 cl');await L(0).locator('select').selectOption({label:'Jus de mangue'});ok(await L(0).locator('.quoi').inputValue()==='jus de mangue','choisir l’ingrédient écrit son nom');await L(0).locator('.quoi').fill('de jus de mangue');
await L(1).locator('.dose').fill('10 cl');await L(1).locator('.quoi').fill('de tonic');await L(1).locator('select').selectOption({label:'Tonic'});
await ecran.click('#aPlus');await L(2).locator('.dose').fill('1 trait');await L(2).locator('select').selectOption('+');await ecran.fill('#aIngrNom','Sirop de passion');await ecran.click('#aIngrG button >> nth=2');await ecran.click('#aIngrOk');
ok(await attends(ecran,()=>document.querySelectorAll('#aIngrL .aLigne')[2]?.querySelector('select').selectedOptions[0].textContent==='Sirop de passion')&&await ecran.inputValue('#aNom')==='Mangue tonic','un ingrédient créé depuis la fiche : choisi, et la fiche n’a rien perdu');
await L(2).locator('input[type=checkbox]').check();await ecran.fill('#aGestes','un\ndeux\ntrois\nquatre\ncinq\nsix');await ecran.click('#aGarde');ok(/5 gestes au plus/.test(await ecran.textContent('#aErreur')),'six gestes : la fiche demande d’en regrouper');
await ecran.fill('#aGestes','Remplis le verre de glaçons.\nVerse le jus de mangue, puis le tonic.\n\nUn trait de sirop si tu en as.');
await ecran.click('#aPhotoB');await ecran.click('#aPhotos [data-k=soleil]');await cap(ecran,'fiche');await ecran.click('#aGarde');
const cle=await ecran.evaluate(()=>CARTE.find(b=>b.n==='Mangue tonic')?.k);ok(!!cle&&await ecran.evaluate(k=>{const b=BOISSON[k];return b.s===1&&b.g==='s'&&b.ph==='soleil'&&b.i.length===3&&b.i[2][3]===1&&b.p.length===3&&CARTE.length===35},cle),'boisson ajoutée : 3 ingrédients, 3 gestes, photo empruntée');
ok(await attends(lea,()=>[...document.querySelectorAll('#carte .verres button')].some(e=>/Mangue tonic/.test(e.textContent)&&/p\/soleil\.webp$/.test(e.querySelector('img').src))),'elle arrive sur le téléphone, avec sa photo');
await lea.click('.verres button:has-text("Mangue tonic")');await lea.waitForTimeout(400);await cap(lea,'tel_fiche');await lea.click('#fCommande');
ok(await attends(ecran,()=>__ecran.S.cmd.length===1&&document.getElementById('ti').textContent==='Mangue tonic'&&document.querySelectorAll('#ingr b').length===3),'Léa la commande : le mur montre sa recette');
/* le sirop de passion décoché : l'ingrédient facultatif disparaît, le verre reste servable */
await ecran.evaluate(()=>{const k=STOCK[2][1].find(x=>x[1]==='Sirop de passion')[0];__ecran.BAR.stock(k,false);__ecran.etat(true)});ok(await attends(ecran,()=>__ecran.S.cmd.length===1&&document.querySelectorAll('#ingr b').length===2),'ingrédient facultatif décoché : la commande reste, la ligne s’efface');
/* modifier une boisson d'origine */
await ecran.click('#aCorps .aRang[data-k=mojito]');await ecran.fill('#aNom','Mojito maison');await L(0).locator('.dose').fill('5 cl');await ecran.click('#aGarde');
ok(await ecran.evaluate(()=>BOISSON.mojito.n==='Mojito maison'&&BOISSON.mojito.i[0][0]==='5 cl'&&/Modifiée/.test(document.querySelector('.aRang[data-k=mojito]').textContent)),'boisson d’origine modifiée');
ok(await attends(lea,()=>[...document.querySelectorAll('#carte .verres b')].some(e=>e.lastChild.textContent==='Mojito maison')),'le téléphone voit « Mojito maison »');
await ecran.click('#aCorps .aRang[data-k=mojito]');ok(await ecran.locator('#aOrigine').isVisible(),'la fiche propose la recette d’origine');await ecran.click('#aAnnule');
/* supprimer un ingrédient d'origine : ses boissons quittent la carte ; le remettre */
await ecran.click('#aOnglets [data-o=i]');await ecran.click('#aCorps .aPuces button:text-is("Aperol")');ok(/Spritz/.test(await ecran.textContent('#aIngrMot')),'la fenêtre prévient : il en faut pour le Spritz');await ecran.click('#aIngrSuppr');
ok(await ecran.evaluate(()=>!STOCK[0][1].some(x=>x[0]==='aperol')&&ABSENT.has('aperol')&&__ecran.E.m.includes('aperol')),'Aperol supprimé de la liste');ok(await attends(lea,()=>![...document.querySelectorAll('#carte .verres b')].some(e=>/Spritz/.test(e.textContent))),'le Spritz quitte la carte du téléphone');
await ecran.click('#aOnglets [data-o=b]');ok(/Hors carte : il lui faut aperol, supprimé/.test(await ecran.textContent('.aRang[data-k=spritz]')),'l’atelier dit pourquoi le Spritz est hors carte');
await ecran.click('#aOnglets [data-o=i]');await ecran.click('#aCorps button.barre:has-text("Aperol")');ok(await attends(lea,()=>[...document.querySelectorAll('#carte .verres b')].some(e=>/Spritz/.test(e.textContent))),'Aperol remis : le Spritz revient');
/* renommer un ingrédient */
await ecran.click('#aCorps .aPuces button:text-is("Cola")');await ecran.fill('#aIngrNom','Coca');await ecran.click('#aIngrOk');ok(await ecran.evaluate(()=>NOM_STOCK.cola==='Coca'&&BARCHEF.P.st.cola[0]==='Coca'),'ingrédient renommé');
/* retirer une boisson d'origine, la remettre */
await ecran.click('#aOnglets [data-o=b]');await ecran.click('#aCorps .aRang[data-k=pastis]');await ecran.click('#aSuppr');ok(await ecran.evaluate(()=>!BOISSON.pastis&&CARTE.length===34)&&await attends(lea,()=>![...document.querySelectorAll('#carte .verres b')].some(e=>/Pastis/.test(e.textContent))),'Pastis retiré de la carte, sur l’écran et le téléphone');
await ecran.click('#aCorps .aRang:has-text("Pastis") button');ok(await ecran.evaluate(()=>!!BOISSON.pastis),'Pastis remis');
/* l'écran rechargé garde la carte ; la télé qui recopie la reçoit ; le téléphone rouvert aussi */
const code=await ecran.evaluate(()=>__ecran.code);await ecran.reload();await ecran.waitForFunction(()=>window.__ecran&&__ecran.adresse);
ok(await ecran.evaluate(k=>BOISSON.mojito.n==='Mojito maison'&&!!BOISSON[k]&&NOM_STOCK.cola==='Coca'&&__ecran.S.cmd.length===1,cle),'écran rechargé : carte et commande gardées');
const cv=await b.newContext({viewport:{width:1920,height:1080}}),tele=await cv.newPage();erreurs(tele);await tele.goto(B+RL+'#suit='+code);
ok(await attends(tele,k=>typeof BOISSON!=='undefined'&&BOISSON.mojito.n==='Mojito maison'&&!!BOISSON[k]&&document.getElementById('ti').textContent==='Mangue tonic',cle),'la télé recopie la carte retouchée et la commande');await tele.waitForTimeout(900);await cap(tele,'tele');
await lea.reload();ok(await attends(lea,k=>window.__manette&&!!BOISSON[k]&&/Ton Mangue tonic/.test(document.getElementById('mien').textContent),cle),'téléphone rouvert : sa commande et la carte sont là');
/* la boisson supprimée pendant qu'elle est commandée */
await ecran.evaluate(()=>ATELIER.ouvre('b'));await ecran.click('#aCorps .aRang[data-k='+cle+']');await ecran.click('#aSuppr');
ok(await ecran.evaluate(()=>__ecran.S.cmd.length===0&&CARTE.length===34),'boisson ajoutée supprimée : la commande en attente est rendue');ok(await attends(lea,()=>/Ton Mangue tonic n’est plus à la carte/.test(document.getElementById('dit').textContent)),'Léa est prévenue');
/* une carte venue d'ailleurs est nettoyée */
ok(await ecran.evaluate(()=>{const P=cartePropre({b:{zz1:{n:'<img src=x onerror=alert(1)>'.repeat(9),i:[['x'.repeat(99),'<b>y</b>','../etc',1]],p:Array(40).fill('z'),ph:'nimporte'},'pas bon':{n:'a',i:[['','b']]}},st:{k1:['<script>',9]},sx:['inconnu'],bx:['inconnu']});const o=P.b.zz1;
  return !/[<>]/.test(JSON.stringify(P))&&o.n.length<=LIM.nom&&o.i[0][0].length<=LIM.dose&&o.i[0][2]===''&&o.p.length===LIM.gestes&&o.ph==='eau'&&!P.b['pas bon']&&P.st.k1[1]===3&&!P.sx.length&&!P.bx.length}),'carte reçue : textes nettoyés et bornés, clés vérifiées');
/* tout remettre comme au début */
await ecran.click('#aZero');await ecran.click('#aZero');ok(await ecran.evaluate(()=>CARTE.length===34&&BOISSON.mojito.n==='Mojito'&&NOM_STOCK.cola==='Cola'&&!STOCK[1][1].some(x=>x[1]==='Jus de mangue')&&!document.getElementById('aZero')),'carte d’origine retrouvée');
ok(await attends(lea,()=>[...document.querySelectorAll('#carte .verres b')].some(e=>e.lastChild.textContent==='Mojito')),'le téléphone aussi');
console.log(rates?rates+' RATES':'carte : tout est bon');await b.close();process.exit(rates?1:0);
