/* Mes favoris (lib/favoris.js), de bout en bout : l'accueil sur un PC et sur un téléphone, puis la télécommande de l'hôte et deux écrans de la soirée qui
   accordent leurs listes. Site sur 8800 (npx http-server -p 8800 -c-1), relais local sur 8899 (cachee/outils/broker.mjs). Une minute environ.
     node tfavoris.mjs            CAP=dossier : captures en plus */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',REL='ws://127.0.0.1:8899',RL='relais='+encodeURIComponent(REL),CAP=process.env.CAP?process.env.CAP.replace(/\/?$/,'/'):'',CAT=B+'menu.html?catalogue';
const b=await chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
let rates=0;const ok=(c,t)=>{if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)};
const suit=(p,n)=>p.on('pageerror',e=>{rates++;console.log('ERREUR',n,String(e).slice(0,300))}),cap=async(p,n)=>{if(CAP)await p.screenshot({path:CAP+n+'.png'})};
const favs=p=>p.evaluate(()=>FAVORIS.liste().map(x=>x.h)),attend=(p,f,a,t,d=20000)=>p.waitForFunction(f,a,{timeout:d}).then(()=>ok(true,t),()=>ok(false,t));
const page=async(nom,o)=>{const c=await b.newContext(o),p=await c.newPage();suit(p,nom);return p};

console.log('— l’accueil sur un PC');
const pc=await page('pc',{viewport:{width:1920,height:1080}});await pc.goto(CAT);await pc.waitForSelector('#pTele .ligne');
await pc.click('.onglet[data-o=fav]');ok(/Pas encore de favoris/.test(await pc.textContent('#pFav')),'sans favori, l’onglet explique comment en mettre');await cap(pc,'vide');
await pc.click('.onglet[data-o=tele]');ok(await pc.evaluate(()=>[...document.querySelectorAll('#pTele .ligne')].every(a=>a.nextElementSibling?.matches('button.coeur'))),'chaque jeu a son cœur');
await pc.hover('#pTele .ligne[href="karaoke/"]');await pc.click('#pTele .coeur[data-h="karaoke/"]');ok(!(await pc.evaluate(()=>document.querySelector('#fiche').open)),'le cœur n’ouvre pas la fiche');
ok((await favs(pc)).join()==='karaoke/'&&(await pc.textContent('.onglet[data-o=fav] i'))==='1','le karaoké est favori, l’onglet compte 1');
await pc.click('#pTele .ligne[href="blindtest/"]');await pc.click('#ficheFav');ok((await pc.textContent('#ficheFav'))==='Dans mes favoris','ajouté depuis la fiche');await pc.keyboard.press('Escape');
await pc.click('.onglet[data-o=sol]');await pc.click('#pSol .coeur[data-h="flipper/"]');ok(await pc.getAttribute('#pSol .coeur[data-h="blindtest/"]','aria-pressed')==='true','un jeu des deux onglets a son cœur plein dans les deux');
await pc.click('.onglet[data-o=amb]');await pc.click('#pAmb .coeur[data-h="jukebox/"]');
await pc.click('.onglet[data-o=fav]');ok((await pc.$$eval('#pFav h2',L=>L.map(h=>h.textContent))).join('|')==='Sur la télé|Au sol|L’ambiance de la fête','les favoris sont rangés par lieu');
ok((await pc.$$eval('#pFav .tuile b',L=>L.map(h=>h.textContent))).join('|')==='Karaoké|Blind test|Le flipper géant|Le juke-box des invités','dans l’ordre où on les a mis');await pc.waitForTimeout(400);await cap(pc,'favoris');
await pc.click('#pFav .tuile[href="flipper/"]');ok(await pc.textContent('#ficheGo')==='Lancer au sol','la fiche lance au bon endroit');await pc.keyboard.press('Escape');
await pc.click('#pFav .coeur[data-h="karaoke/"]');ok(await pc.$eval('#pFav .rangee',d=>d.classList.contains('parti'))&&!(await favs(pc)).includes('karaoke/'),'retiré : la vignette pâlit mais reste, pour se rattraper');
await pc.click('#pFav .coeur[data-h="karaoke/"]');ok((await favs(pc)).includes('karaoke/'),'un second clic le remet');
await pc.click('#pFav .coeur[data-h="jukebox/"]');await pc.click('.onglet[data-o=tele]');await pc.click('.onglet[data-o=fav]');ok(!(await pc.$('#pFav .tuile[href="jukebox/"]')),'à la visite suivante, il n’y est plus');
await pc.fill('#cherche','flipper');ok(await pc.$eval('#resultats .coeur[data-h="flipper/"]',e=>e.getAttribute('aria-pressed')==='true')&&await pc.$eval('#pFav',e=>e.hidden),'les cœurs suivent dans la recherche');await pc.fill('#cherche','');
await pc.reload();await pc.waitForSelector('#pFav .tuile');ok((await favs(pc)).length===3&&await pc.getAttribute('.onglet[data-o=fav]','aria-selected')==='true','tout est gardé après rechargement, onglet compris');
await pc.click('#pFav .tuile[href="flipper/"]');await pc.click('#ficheGo');await pc.waitForURL(/flipper/,{waitUntil:'commit'});await pc.waitForFunction(()=>window.ECRAN);ok(await pc.evaluate(()=>ECRAN.sol),'lancé depuis les favoris : le jeu s’ouvre en mode sol');
await pc.goto(CAT);await pc.evaluate(()=>localStorage.setItem('geogame_favoris','{"karaoke/":{"o":1,"l":"tele","t":5},"javascript:x":{"o":1,"t":5},"inconnu/":{"o":1,"t":6},"dj/":7}'));await pc.reload();await pc.waitForSelector('#pFav .tuile');
ok((await pc.$$('#pFav .tuile')).length===1&&await pc.textContent('.onglet[data-o=fav] i')==='1','une mémoire abîmée ou un jeu disparu ne gêne pas');
for(const[n,w,h]of[['1920',1920,1080],['1366',1366,768],['1100',1100,800],['800',800,1280],['360',360,780]]){await pc.setViewportSize({width:w,height:h});await pc.waitForTimeout(150);
  ok(await pc.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.onglet b,.onglet small')].every(e=>e.scrollWidth<=e.clientWidth+1)),'largeur '+n+' : rien ne dépasse, aucun onglet coupé')}

console.log('— la télécommande et deux écrans');
const salon=await page('salon',{viewport:{width:1920,height:1080}});await salon.goto(CAT);await salon.click('.onglet[data-o=tele]');for(const h of['plateau/','bombe/'])await salon.click(`#pTele .coeur[data-h="${h}"]`);
const vite='&calme&'+RL;await salon.goto(B+'ensemble/?r=tele'+vite);await salon.waitForFunction(()=>window.APPLIS&&window.REGIE&&window.__ensemble);
const lien=await salon.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0)),cle=await salon.evaluate(()=>localStorage.getItem('geogame_soiree'));
const s23=await page('s23',{...devices['Galaxy S9+'],viewport:{width:360,height:780},deviceScaleFactor:2});await s23.goto(CAT);await s23.waitForSelector('#pTele .ligne');
await s23.tap('#pTele .coeur[data-h="manoir/"]');ok((await favs(s23)).join()==='manoir/','au doigt, le cœur est visible et marche');await cap(s23,'s23-accueil');
await s23.goto(lien);await attend(s23,()=>window.FAVORIS&&FAVORIS.liste().length===3,null,'le téléphone reçoit les favoris de l’écran et garde le sien');
await attend(salon,()=>FAVORIS.liste().length===3,null,'l’écran reçoit celui du téléphone');
ok(await s23.evaluate(()=>FAVORIS.empreinte())===await salon.evaluate(()=>FAVORIS.empreinte()),'les deux listes sont les mêmes');
const sol=await page('sol',{viewport:{width:1280,height:800}});await sol.addInitScript(s=>localStorage.setItem('geogame_soiree',s),cle);await sol.goto(B+'ensemble/?r=sol'+vite);
await attend(sol,()=>window.FAVORIS&&FAVORIS.liste().length===3,null,'un écran qui arrive prend les favoris de la soirée');
await s23.waitForSelector('.ecran .b:has-text("Lancer un jeu")');await s23.click('.ecran:has-text("Télé") .b:has-text("Lancer un jeu")');await s23.waitForSelector('#liste .fam');
ok(await s23.$eval('#liste .fam',b=>/Mes favoris3/.test(b.textContent)&&b.getAttribute('aria-expanded')==='true'),'« Mes favoris » est en tête de la liste des jeux, déjà dépliée');await s23.waitForTimeout(400);await cap(s23,'s23-jeux');
ok((await s23.$$eval('#liste .jeu .tete b',L=>L.map(b=>b.textContent))).length===3,'avec les trois jeux');
await s23.click('#liste .jeu .tete >> nth=0');await cap(s23,'s23-fiche');ok(await s23.$$eval('#liste .jeu[data-o] .b',L=>L.map(b=>b.textContent).join('|')).then(t=>/^Lancer sur.*\|Retirer de mes favoris$/.test(t)),'le jeu déplié propose de le lancer ou de le retirer');
await s23.click('#liste .jeu .tete >> nth=1');ok((await s23.$$('#liste .jeu .b')).length===2,'déplier un autre jeu referme le premier');
await s23.click('#liste .jeu[data-o] .b.fav');ok((await s23.$$('#liste .jeu')).length===2,'retiré depuis le téléphone');
await attend(salon,()=>FAVORIS.liste().length===2,null,'et retiré de l’écran de la télé');await attend(sol,()=>FAVORIS.liste().length===2,null,'et de celui du sol');
await s23.click('#liste .fam:has-text("Quiz")');await s23.click('#liste .jeu[data-h="sondage/"] .tete');const y0=await s23.$eval('#liste .jeu[data-h="sondage/"]',e=>e.getBoundingClientRect().top);await s23.click('#liste .jeu[data-o] .b:has-text("Ajouter à mes favoris")');
ok(await s23.$eval('#liste .jeu[data-h="sondage/"]',(e,y)=>e.dataset.o==='1'&&Math.abs(e.getBoundingClientRect().top-y)<60,y0)&&/Mes favoris3/.test(await s23.textContent('#liste .fam')),'ajouté depuis le téléphone : le jeu reste ouvert, la famille en compte trois');
await attend(salon,()=>FAVORIS.a('sondage/'),null,'l’écran de la télé l’a aussi');
await s23.click('#jFerme');await s23.click('.ecran:has-text("Vidéoprojecteur") .b:has-text("Lancer un jeu")');await s23.waitForTimeout(400);ok(!/Mes favoris/.test(await s23.textContent('#liste')),'au sol, aucun favori ne convient : la famille ne paraît pas');await s23.click('#jFerme');
/* l'accueil ouvert dans un autre onglet du même appareil suit */
const o2=await salon.context().newPage();suit(o2,'o2');await o2.goto(CAT);await o2.click('.onglet[data-o=fav]');const n0=(await o2.$$('#pFav .tuile')).length;
await s23.evaluate(()=>FAVORIS.bascule('dj/','tele'));await attend(o2,n=>document.querySelectorAll('#pFav .tuile').length===n+1,n0,'l’accueil déjà ouvert sur cet appareil se met à jour tout seul');
await attend(s23,()=>{const L=[...TELE.ecrans.values()];return L.length===2&&L.every(x=>x.e.fv===FAVORIS.empreinte())},null,'les trois appareils sont d’accord');
console.log(rates?rates+' raté(s)':'tout est bon');await b.close();process.exit(rates?1:0);
