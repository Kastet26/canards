/* Le démarrage guidé, de bout en bout, avec de faux appareils : un PC fixe, un portable, une tablette, le téléphone de l'hôte, un second téléphone.
   Site sur 8800 (npx http-server -p 8800 -c-1), relais local sur 8899 (cachee/outils/broker.mjs).
     node banc.mjs            tous les contrôles          CAP=dossier : captures en plus          PARTIE=viseur, maison, bouton ou mur : une seule partie */
import {createRequire} from 'module';import {writeFileSync} from 'fs';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',REL='ws://127.0.0.1:8899',RL='relais='+encodeURIComponent(REL),CAP=process.env.CAP?process.env.CAP.replace(/\/?$/,'/'):'',PARTIE=process.env.PARTIE||'';
const ARGS=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'];
const b=await chromium.launch({args:ARGS});
let rates=0,n=0;const ok=(c,t)=>{n++;if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)},dort=ms=>new Promise(f=>setTimeout(f,ms));
const suit=(p,nom)=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',nom,String(e).slice(0,300))});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|404|spotify|Failed to load|WebSocket|AudioContext/i.test(m.text())){rates++;console.log('console',nom,m.text().slice(0,200))}})};
const pc=async(nom,w=1920,h=1080)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();suit(p,nom);return p};
const tel=async(nom,br=b)=>{const c=await br.newContext({...devices['Galaxy S9+'],hasTouch:true,permissions:['camera']}),p=await c.newPage();suit(p,nom);return p};
const tablette=async nom=>{const c=await b.newContext({viewport:{width:1280,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:1.5}),p=await c.newPage();suit(p,nom);return p};
const cap=async(p,nom)=>{if(CAP)await p.screenshot({path:CAP+nom+'.jpg',type:'jpeg',quality:82})};
const D=p=>p.evaluate(()=>window.__demarrer?__demarrer.vue:''),vue=(p,v,ms=15000)=>p.waitForFunction(v=>window.__demarrer&&__demarrer.vue===v,v,{timeout:ms}).then(()=>true,()=>false);
const E=p=>p.evaluate(()=>({soiree:APPLIS.soiree,role:__ensemble.role,autres:__ensemble.autres.map(a=>a.r).sort(),regl:document.getElementById('regl').open}));
const surEnsemble=(p,r,ms=20000)=>p.waitForFunction(r=>/\/ensemble\/\?r=/.test(location.href)&&window.__ensemble&&__ensemble.role===r&&__ensemble.pret,r,{timeout:ms}).then(()=>true,()=>false);
const liste=p=>p.$$eval('#liste .app',L=>L.map(a=>(a.querySelector('b').textContent+' : '+a.querySelector('.etat span').textContent).replace(/\u00a0/g,' ')));
const ouvre=(p,q='')=>p.goto(B+'demarrer/?'+RL+q);

/* ----- les surprises de la tablette du mur : un rôle de la soirée ----- */
if(!PARTIE||PARTIE==='mur'){console.log('— les surprises sur une tablette neuve');
const S={code:'QZKP',k:'abcdefghjkmn',g:'npqrstuvwxyz'},t=await tablette('mur'),h=await tel('hôte');
await h.goto(B+'demarrer/?'+RL);await h.evaluate(s=>{localStorage.geogame_poste='{"r":"tel"}';localStorage.geogame_cles=JSON.stringify({[s.code]:s.k});localStorage.geogame_hote=JSON.stringify({[s.code]:s.g});localStorage.geogame_tele=JSON.stringify({code:s.code})},S);
await ouvre(t);await vue(t,'question');await t.click('#roles button[data-r=tab]');ok(await t.$eval('#pages button',b=>b.dataset.h==='mur'&&b.classList.contains('conseil')),'la tablette propose d’abord « Les surprises de la soirée »');await cap(t,'21-tablette-mur');
await t.click('#pages button[data-h=mur]');ok(await vue(t,'scan'),'elle montre son QR code');ok(/Tablette du mur/.test(await t.textContent('#scanRole')),'le code dit à qui il est');await t.waitForSelector('#scanEtat.ok',{timeout:10000});
await h.goto(await t.evaluate(()=>__demarrer.lien));await h.waitForFunction(()=>/est relié/i.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'le téléphone la relie, sans question'),()=>ok(false,'le téléphone la relie'));
ok(await surEnsemble(t,'mur'),'elle devient la tablette du mur');await t.waitForFunction(()=>TABLETTE.cadre&&!TABLETTE.etape,null,{timeout:25000}).then(()=>ok(true,'une surprise est là'),()=>ok(false,'une surprise est là'));
await h.goto(B+'ensemble/m.html?p=QZKP&'+RL);await h.waitForSelector('#sTab:not([hidden])',{timeout:15000}).then(()=>ok(true,'la télécommande a sa rubrique « La tablette du mur »'),()=>ok(false,'la télécommande a sa rubrique'));
await t.context().close();await h.context().close()}

/* ----- le bouton interdit : une page de tablette qui, elle, gagne à être reliée ----- */
if(!PARTIE||PARTIE==='bouton'){console.log('— le bouton interdit sur une tablette neuve');
const S={code:'QZKM',k:'abcdefghjkmn',g:'npqrstuvwxyz'},t=await tablette('bouton'),h=await tel('hôte');
await h.goto(B+'demarrer/?'+RL);await h.evaluate(s=>{localStorage.geogame_poste='{"r":"tel"}';localStorage.geogame_cles=JSON.stringify({[s.code]:s.k});localStorage.geogame_hote=JSON.stringify({[s.code]:s.g});localStorage.geogame_tele=JSON.stringify({code:s.code,t:Date.now()});localStorage.geogame_maison=JSON.stringify({code:s.code})},S);
await ouvre(t);await vue(t,'question');await t.click('#roles button[data-r=tab]');ok(await t.isVisible('#pages button[data-h="bouton/"]'),'la tablette propose « Le bouton interdit »');await cap(t,'20-tablette-pages');
await t.click('#pages button[data-h="bouton/"]');ok(await vue(t,'scan'),'il propose de se relier à la maison');ok(/bouton interdit/i.test(await t.textContent('#scanRole')),'le code dit à qui il est');await t.waitForSelector('#scanEtat.ok',{timeout:10000});await cap(t,'21-bouton-scan');
await h.goto(await t.evaluate(()=>__demarrer.lien));await h.waitForFunction(()=>/bouton interdit.*est relié/i.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'le téléphone le relie, sans question'),()=>ok(false,'le téléphone le relie, sans question'));
await t.waitForURL(/\/bouton\/\?relais=/,{timeout:15000}).then(()=>ok(true,'la tablette ouvre le bouton'),()=>ok(false,'la tablette ouvre le bouton'));ok(await t.evaluate(()=>JSON.parse(localStorage.geogame_soiree).code)==='QZKM','dans la soirée de la maison');
await ouvre(t);ok(await vue(t,'pret'),'au démarrage suivant, rien à rescanner');
const u=await tablette('bouton seul');await ouvre(u);await vue(u,'question');await u.click('#roles button[data-r=tab]');await u.click('#pages button[data-h="bouton/"]');await vue(u,'scan');await u.click('#sansRelier');await u.waitForURL(/\/bouton\//,{timeout:8000}).then(()=>ok(true,'on peut s’en passer : « Continuer sans le relier »'),()=>ok(false,'on peut s’en passer : « Continuer sans le relier »'));
await ouvre(u);ok(await vue(u,'pret'),'et il ne le redemande pas');await t.context().close();await h.context().close();await u.context().close()}

if(!PARTIE||PARTIE==='maison'){
/* ----- 1. le PC fixe, tout neuf ----- */
console.log('— le PC fixe démarre le premier');
const fixe=await pc('fixe',2560,1080);await ouvre(fixe);ok(await vue(fixe,'question'),'la première fois, il demande quel écran il est');await cap(fixe,'1-question');
ok((await fixe.$$eval('#roles button',L=>L.map(b=>b.dataset.r))).join()==='salon,tele,sol,tab','sur un PC : salon, télé, sol, tablette (pas « mon téléphone »)');
await fixe.click('#roles button[data-r=salon]');ok(await vue(fixe,'scan'),'un écran pas encore relié montre son QR code');
await fixe.waitForSelector('#scanEtat.ok',{timeout:10000}).then(()=>ok(true,'il dit qu’il est prêt à être scanné'),()=>ok(false,'il dit qu’il est prêt à être scanné'));await cap(fixe,'2-scan');
const lienFixe=await fixe.evaluate(()=>__demarrer.lien),soireeFixe=await fixe.evaluate(()=>JSON.parse(localStorage.geogame_soiree).code);
ok(/\/demarrer\/\?relie=[a-z0-9]{10}&relais=.*#[A-Za-z0-9]{20}$/.test(lienFixe),'le QR code porte un rendez-vous et une clé, dans l’ancre');

/* ----- 2. le téléphone de l'hôte ----- */
console.log('— le téléphone');
const s23=await tel('s23');await ouvre(s23);ok(await vue(s23,'question'),'le téléphone demande aussi ce qu’il est');
ok(await s23.$eval('#roles button',b=>b.dataset.r==='tel'&&b.classList.contains('conseil')),'sur un téléphone, « Mon téléphone » est proposé en premier');await cap(s23,'3-tel-question');
await s23.click('#roles button[data-r=tel]');ok(await vue(s23,'maison'),'il ouvre « Ma maison »');ok(await s23.isVisible('#vide')&&!(await s23.isVisible('#bTele')),'sans écran relié : le mode d’emploi, pas de télécommande');await cap(s23,'4-maison-vide');
/* l'appareil photo du téléphone ouvre le lien du QR code */
await s23.goto(lienFixe);await s23.waitForFunction(()=>/premier écran/.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'premier scan : il s’assure que c’est bien le premier écran'),()=>ok(false,'premier scan : il s’assure que c’est bien le premier écran'));await cap(s23,'5-premier');
ok(!s23.url().includes('#')&&!s23.url().includes('relie='),'la clé ne reste pas dans la barre d’adresse');
await s23.click('#lBoutons .b.vif');await s23.waitForFunction(()=>/est relié/.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'« Écran du salon » est relié'),()=>ok(false,'« Écran du salon » est relié'));await cap(s23,'6-relie');
ok(await vue(fixe,'pret',8000),'l’écran passe à « c’est prêt » tout seul');await cap(fixe,'7-pret');
ok(await surEnsemble(fixe,'salon'),'puis il prend son rôle : écran du salon');
let e=await E(fixe);ok(e.soiree===soireeFixe,'la maison garde la soirée du premier écran ('+e.soiree+')');ok(!e.regl,'il ne montre pas l’ancien panneau « scanne la télécommande »');
await s23.click('#lBoutons .b.vif');ok(await vue(s23,'maison'),'le téléphone revient à « Ma maison »');
await s23.waitForFunction(()=>document.querySelectorAll('#liste .app:not(.dort)').length===1,null,{timeout:15000}).catch(()=>{});ok((await liste(s23)).join()==='Écran du salon : allumé','« Ma maison » montre l’écran du salon allumé : '+(await liste(s23)).join());

/* ----- 3. le portable, qui avait déjà sa propre soirée ----- */
console.log('— le portable (télé), qui avait ouvert sa propre soirée');
const porta=await pc('portable');await porta.goto(B+'ensemble/?r=tele&calme&'+RL);await porta.waitForFunction(()=>window.__ensemble&&__ensemble.pret,null,{timeout:30000});const soireePorta=(await E(porta)).soiree;ok(soireePorta!==soireeFixe,'avant : le portable est dans une autre soirée ('+soireePorta+')');
await ouvre(porta);ok(await vue(porta,'question'),'il demande quel écran il est');await porta.click('#roles button[data-r=tele]');ok(await vue(porta,'scan'),'il montre son QR code');await porta.waitForSelector('#scanEtat.ok',{timeout:10000});
await s23.goto(await porta.evaluate(()=>__demarrer.lien));
await s23.waitForFunction(()=>/est relié/.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'second écran : relié sans aucune question'),()=>ok(false,'second écran : relié sans aucune question'));
ok(/sa propre soirée/.test(await s23.textContent('#lMot')),'le téléphone prévient que cet écran a changé de soirée (feuille des invités à réimprimer)');await cap(s23,'8-relie-2');
ok(await surEnsemble(porta,'tele'),'le portable prend son rôle : télé');
await porta.waitForFunction(()=>__ensemble.autres.some(a=>a.r==='salon'),null,{timeout:15000}).catch(()=>{});e=await E(porta);ok(e.soiree===soireeFixe&&e.autres.join()==='salon','il a rejoint la maison et voit l’écran du salon');
await fixe.waitForFunction(()=>__ensemble.autres.some(a=>a.r==='tele'),null,{timeout:15000}).catch(()=>{});ok((await E(fixe)).autres.join()==='tele','l’écran du salon voit la télé');
await s23.click('#lBoutons .b.vif');await s23.waitForFunction(()=>document.querySelectorAll('#liste .app:not(.dort)').length===2,null,{timeout:15000}).catch(()=>{});
ok((await liste(s23)).join()==='Écran du salon : allumé,Télé : allumé','« Ma maison » : '+(await liste(s23)).join());await cap(s23,'9-maison');

/* ----- 4. la télécommande d'aujourd'hui s'ouvre sans rien demander ----- */
console.log('— la télécommande');
await s23.click('#bTele');await s23.waitForSelector('.ecran',{timeout:15000}).then(()=>ok(true,'« Ouvrir la télécommande » : elle s’ouvre'),()=>ok(false,'« Ouvrir la télécommande » : elle s’ouvre'));
await s23.waitForFunction(()=>document.querySelectorAll('.ecran').length===2,null,{timeout:10000}).catch(()=>{});
ok((await s23.$$eval('.ecran .nom',L=>L.map(e=>e.textContent))).join()==='Écran du salon,Télé'&&!(await s23.isVisible('#autre'))&&!(await s23.isVisible('#sans')),'elle pilote les deux écrans, sans question');await cap(s23,'10-telecommande');
/* un jeu lancé depuis la télécommande arrive bien sur la télé */
await s23.click('.ecran:has(.nom:text-is("Télé")) .b:has-text("Lancer un jeu")');await s23.waitForSelector('#liste .fam, #liste .jeu',{timeout:15000});await s23.fill('#cherche','DJ');await s23.click('#liste .jeu .tete');await s23.click('#liste .jeu .b.vif');
await porta.waitForFunction(()=>__ensemble.jeu==='dj/',null,{timeout:15000}).then(()=>ok(true,'un jeu lancé du téléphone s’ouvre sur la télé'),()=>ok(false,'un jeu lancé du téléphone s’ouvre sur la télé'));
await s23.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});

/* ----- 5. on éteint, on rallume : plus rien à faire ----- */
console.log('— le lendemain : on rouvre Geogame sur chaque appareil');
await ouvre(porta);ok(await vue(porta,'pret'),'le portable ne redemande rien : « Télé », c’est prêt');
await porta.waitForFunction(()=>/Écran du salon/.test(document.getElementById('pretQui').textContent),null,{timeout:8000}).then(()=>ok(true,'il annonce qu’il a retrouvé l’écran du salon'),()=>ok(false,'il annonce qu’il a retrouvé l’écran du salon'));await cap(porta,'11-pret-retrouve');
ok(await surEnsemble(porta,'tele'),'et il reprend son rôle tout seul');ok(!(await E(porta)).regl,'sans panneau à fermer');
await ouvre(s23);ok(await vue(s23,'maison'),'le téléphone rouvre « Ma maison »');await s23.waitForFunction(()=>document.querySelectorAll('#liste .app:not(.dort)').length===2,null,{timeout:15000}).catch(()=>{});ok((await liste(s23)).length===2,'avec les deux écrans');
/* le portable éteint : il reste dans la liste, éteint */
await porta.goto('about:blank');await s23.waitForFunction(()=>document.querySelectorAll('#liste .app.dort').length===1,null,{timeout:20000}).catch(()=>{});
ok((await liste(s23)).join()==='Écran du salon : allumé,Télé : éteint : ouvre GeoBoum perso dessus','un écran éteint reste dans la liste : '+(await liste(s23)).join());await cap(s23,'12-maison-eteint');
/* changer de rôle : le portable passe au vidéoprojecteur */
await ouvre(porta);await vue(porta,'pret');await porta.click('#pret [data-va=question]');await porta.click('#roles button[data-r=sol]');ok(await vue(porta,'pret'),'changer de rôle ne demande pas de rescanner');ok(await surEnsemble(porta,'sol'),'le portable devient le vidéoprojecteur au sol');
await s23.waitForFunction(()=>[...document.querySelectorAll('#liste .app b')].some(b=>/sol/.test(b.textContent)),null,{timeout:15000}).catch(()=>{});
ok((await liste(s23)).join()==='Écran du salon : allumé,Vidéoprojecteur au sol : allumé','« Ma maison » suit : '+(await liste(s23)).join());

/* ----- 6. la tablette ----- */
console.log('— la tablette');
const tab=await tablette('tablette');await ouvre(tab);await vue(tab,'question');ok(await tab.$eval('#roles button',b=>b.dataset.r==='tab'&&b.classList.contains('conseil')),'sur une tablette, « Tablette » est proposé en premier');
await tab.click('#roles button[data-r=tab]');ok(await vue(tab,'tablette'),'elle demande ce qu’elle montre');await cap(tab,'13-tablette');
await tab.click('#pages button[data-h="tableau/"]');ok(await vue(tab,'pret'),'le tableau vivant : rien à relier');
await tab.waitForURL(/\/tableau\/$/,{timeout:12000}).then(()=>ok(true,'elle ouvre le tableau vivant'),()=>ok(false,'elle ouvre le tableau vivant'));
await ouvre(tab);ok(await vue(tab,'pret'),'au démarrage suivant, elle ne redemande rien');await tab.waitForURL(/\/tableau\/$/,{timeout:12000}).then(()=>ok(true,'et elle retourne au tableau vivant'),()=>ok(false,'et elle retourne au tableau vivant'));
await ouvre(tab,'&change');await vue(tab,'question');await tab.click('#roles button[data-r=tab]');await tab.click('#pages button[data-h=tout]');ok(await vue(tab,'scan'),'« les applis de la soirée » : elle montre son QR code');await tab.waitForSelector('#scanEtat.ok',{timeout:10000});await cap(tab,'14-tablette-scan');
await s23.goto(await tab.evaluate(()=>__demarrer.lien));await s23.waitForFunction(()=>/est relié/.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'la tablette est reliée'),()=>ok(false,'la tablette est reliée'));
ok(!/sa propre soirée/.test(await s23.textContent('#lMot')),'pas d’avertissement pour un appareil qui n’avait jamais servi');
ok(await surEnsemble(tab,'tout'),'elle montre les applis de la soirée');await s23.click('#lBoutons .b.vif');await s23.waitForFunction(()=>document.querySelectorAll('#liste .app:not(.dort)').length===3,null,{timeout:15000}).catch(()=>{});
ok((await liste(s23)).join()==='Écran du salon : allumé,Vidéoprojecteur au sol : allumé,Écran en plus : allumé','« Ma maison » : '+(await liste(s23)).join());await cap(s23,'15-maison-3');

/* ----- 7. un second téléphone, ou un autre navigateur du même téléphone ----- */
console.log('— un second téléphone');
const autre=await tel('second');
await ouvre(fixe);await vue(fixe,'pret');await fixe.click('#reScan');ok(await vue(fixe,'scan'),'« Relier un téléphone » remontre le QR code d’un écran déjà relié');await fixe.waitForSelector('#scanEtat.ok',{timeout:10000});
await autre.goto(await fixe.evaluate(()=>__demarrer.lien));await autre.waitForFunction(()=>/est relié/.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'il est relié sans question'),()=>ok(false,'il est relié sans question'));
ok(/a rejoint la maison/.test(await autre.textContent('#lMot')),'il rejoint la maison de l’écran, sans en créer une seconde');
ok(await surEnsemble(fixe,'salon'),'l’écran du salon repart');ok((await E(fixe)).soiree===soireeFixe,'toujours dans la même soirée');
await autre.click('#lBoutons .b.vif');await autre.waitForFunction(()=>document.querySelectorAll('#liste .app:not(.dort)').length===3,null,{timeout:15000}).catch(()=>{});ok((await liste(autre)).length===3,'le second téléphone voit les trois écrans');
/* un téléphone sans maison qui vise un écran tout neuf et répond « non » */
const neuf=await pc('neuf');await ouvre(neuf);await neuf.click('#roles button[data-r=tele]');await neuf.waitForSelector('#scanEtat.ok',{timeout:10000});
const tiers=await tel('tiers');await tiers.goto(await neuf.evaluate(()=>__demarrer.lien));await tiers.waitForFunction(()=>/premier écran/.test(document.getElementById('lTitre').textContent),null,{timeout:15000});
await tiers.click('#lBoutons .b:not(.vif)');ok(/déjà relié/.test(await tiers.textContent('#lTitre')),'« non, j’en ai déjà relié » : il explique de viser d’abord un écran relié');ok(await D(neuf)==='scan'&&!(await tiers.evaluate(()=>__demarrer.maison())),'et aucune seconde maison n’est créée');

/* ----- 8. un téléphone qui pilotait déjà une soirée par l'ancienne méthode ----- */
console.log('— un téléphone déjà télécommande par l’ancienne méthode');
const vieux=await pc('vieux-pc');await vieux.goto(B+'ensemble/?r=salon&'+RL);await vieux.waitForFunction(()=>window.__ensemble&&__ensemble.pret,null,{timeout:30000});
const lienTele=await vieux.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0)),soireeVieux=(await E(vieux)).soiree;
const ancien=await tel('ancien');await ancien.goto(lienTele);await ancien.waitForSelector('.ecran',{timeout:15000});
await ouvre(ancien);await vue(ancien,'question');await ancien.click('#roles button[data-r=tel]');await vue(ancien,'maison');
await ancien.waitForFunction(()=>document.querySelectorAll('#liste .app').length===1,null,{timeout:15000}).catch(()=>{});
ok(await ancien.isVisible('#bTele')&&(await liste(ancien)).join()==='Écran du salon : allumé','sa maison est la soirée qu’il pilotait déjà, avec son écran : '+(await liste(ancien)).join());
await ancien.goto(await neuf.evaluate(()=>__demarrer.lien));await ancien.waitForFunction(()=>/est relié/.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'un nouvel écran le rejoint sans question'),()=>ok(false,'un nouvel écran le rejoint sans question'));
ok(await surEnsemble(neuf,'tele')&&(await E(neuf)).soiree===soireeVieux,'dans la soirée d’avant ('+soireeVieux+') : la feuille des invités reste bonne');

/* ----- 9. un QR code périmé ----- */
console.log('— les ratés');
const perdu=await tel('perdu');await perdu.goto(B+'demarrer/?relie=abcdefghjk&'+RL+'#ABCDEFGHJKLMNPQRSTUV');
await perdu.waitForFunction(()=>/ne répond pas/.test(document.getElementById('lTitre').textContent),null,{timeout:20000}).then(()=>ok(true,'un QR code périmé : « l’écran ne répond pas », avec « Réessayer »'),()=>ok(false,'un QR code périmé : message clair'));await cap(perdu,'16-rate');
ok(await perdu.evaluate(()=>{const L=q=>__demarrer.lecture(q);return!!L(location.origin+'/demarrer/?relie=abcdefghjk#ABCDEFGHJKLMNPQRSTUV').f&&!!L(location.origin+'/ensemble/m.html?p=ABCD#-0-abcdefghjkmn-abcdefghjkmn').f&&/invités/.test(L(location.origin+'/salon/m.html?p=ABCD#-0-abcdefghjkmn').mot)&&/pas un QR code de GeoBoum perso/.test(L('https://exemple.fr/x').mot)&&/pas un QR code de GeoBoum perso/.test(L('bonjour').mot)}),'le viseur reconnaît le QR code d’un écran, celui de l’ancienne télécommande, celui des invités, et refuse le reste');
/* sans réseau, l'écran le dit */
const seul=await pc('sans-reseau');await seul.goto(B+'demarrer/?relais='+encodeURIComponent('ws://127.0.0.1:8798'));await seul.click('#roles button[data-r=salon]');await seul.waitForSelector('#scanEtat.non',{timeout:10000}).then(()=>ok(true,'sans liaison, l’écran le dit au lieu d’attendre en silence'),()=>ok(false,'sans liaison, l’écran le dit'));
await seul.click('#sansRelier');await seul.waitForURL(/\/ensemble\/\?r=salon/,{timeout:10000}).then(()=>ok(true,'« Continuer sans le relier » mène à l’ancienne page'),()=>ok(false,'« Continuer sans le relier » mène à l’ancienne page'));
}

/* ----- 10. le viseur : l'appareil photo dans la page, avec une fausse caméra qui filme le QR code d'un écran ----- */
console.log('— « Ajouter un écran » : l’appareil photo dans la page');
{const ecran=await pc('ecran-vise',1280,720);await ouvre(ecran);await ecran.click('#roles button[data-r=tele]');await ecran.waitForSelector('#scanEtat.ok',{timeout:10000});
  /* une image de l'écran, telle qu'un téléphone la verrait, écrite en vidéo y4m */
  const png=(await ecran.screenshot({type:'png'})).toString('base64'),W=640,H=480;
  const yuv=await ecran.evaluate(async([png,W,H])=>{const im=new Image();im.src='data:image/png;base64,'+png;await im.decode();const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#222';x.fillRect(0,0,W,H);
    const k=Math.min(W/im.width,H/im.height)*.92;x.drawImage(im,(W-im.width*k)/2,(H-im.height*k)/2,im.width*k,im.height*k);const d=x.getImageData(0,0,W,H).data,Y=new Uint8Array(W*H),U=new Uint8Array(W*H/4).fill(128),V=new Uint8Array(W*H/4).fill(128);
    for(let i=0;i<W*H;i++)Y[i]=Math.round(.299*d[4*i]+.587*d[4*i+1]+.114*d[4*i+2]);let s='';for(const a of[Y,U,V])for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)},[png,W,H]);
  const img=Buffer.from(yuv,'base64'),parts=[Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`)];for(let i=0;i<10;i++)parts.push(Buffer.from('FRAME\n'),img);writeFileSync('/tmp/demarrer-viseur.y4m',Buffer.concat(parts));
  const b2=await chromium.launch({args:[...ARGS,'--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-video-capture=/tmp/demarrer-viseur.y4m']});
  const t=await tel('viseur',b2);await ouvre(t);await t.click('#roles button[data-r=tel]');await vue(t,'maison');await t.click('#bAjoute');ok(await vue(t,'cam',8000),'« Ajouter un écran » ouvre l’appareil photo dans la page');await dort(700);await cap(t,'17-viseur');
  await t.waitForFunction(()=>/premier écran/.test(document.getElementById('lTitre').textContent),null,{timeout:20000}).then(()=>ok(true,'le QR code de l’écran est lu par l’appareil photo'),()=>ok(false,'le QR code de l’écran est lu par l’appareil photo'));
  await t.click('#lBoutons .b.vif');await t.waitForFunction(()=>/est relié/.test(document.getElementById('lTitre').textContent),null,{timeout:15000}).then(()=>ok(true,'et l’écran est relié'),()=>ok(false,'et l’écran est relié'));
  ok(await surEnsemble(ecran,'tele'),'l’écran visé prend son rôle');await b2.close()}

console.log(rates?`\n${rates} raté(s) sur ${n} contrôles`:`\nTout passe : ${n} contrôles`);await b.close();process.exit(rates?1:0);
