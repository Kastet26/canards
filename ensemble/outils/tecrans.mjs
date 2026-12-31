/* Les écrans de la soirée, de bout en bout : un PC fixe (rôle salon), un portable (rôle télé, qui ouvre d'abord sa propre soirée), le téléphone de l'hôte
   (télécommande) et celui d'un invité. Site sur 8800 (npx http-server -p 8800 -c-1), relais local sur 8899 (cachee/outils/broker.mjs).
     node tecrans.mjs            tous les contrôles          CAP=dossier : captures en plus
     SANS3D=1 : passe les contrôles faits dans le jeu au sol en 3D (sans carte graphique, il met près d'une minute à répondre) */
import {createRequire} from 'module';import {fauxSpotify} from '../../jukebox/outils/faux-spotify.mjs';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',REL='ws://127.0.0.1:8899',RL='relais='+encodeURIComponent(REL),CAP=process.env.CAP?process.env.CAP.replace(/\/?$/,'/'):'';
const b=await chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
let rates=0;const ok=(c,t)=>{if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)},dort=ms=>new Promise(f=>setTimeout(f,ms));
const suit=(p,n)=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',n,String(e).slice(0,300))});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|404|spotify|Failed to load|WebSocket|AudioContext/i.test(m.text())){rates++;console.log('console',n,m.text().slice(0,200))}})};
const Fx=fauxSpotify({duree:200});
/* le PC fixe a Spotify (un faux, jukebox/outils/faux-spotify.mjs) : son juke-box tient la musique */
const ecran=async(nom,w,h,r,spotify)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();suit(p,nom);
  if(spotify){await c.route(/spotify\.com|scdn\.co/,Fx.vers);await c.addInitScript(()=>{try{localStorage.setItem('st_cid','0123456789abcdef0123456789abcdef');localStorage.setItem('st_tok',JSON.stringify({access:'A',refresh:'R',exp:Date.now()+3600e3,droits:'playlist-modify-private'}))}catch(e){}})}
  await p.goto(B+'ensemble/?'+(r?'r='+r+'&':'')+RL);return p};
const tel=async nom=>{const c=await b.newContext({...devices['Galaxy S9+'],hasTouch:true}),p=await c.newPage();suit(p,nom);return p};
const cap=async(p,n)=>{if(CAP)await p.screenshot({path:CAP+n+'.jpg',type:'jpeg',quality:82})};
const cadre=(p,d)=>p.frames().find(f=>f!==p.mainFrame()&&f.url().split('?')[0].endsWith('/'+d));
const E=p=>p.evaluate(()=>({role:__ensemble.role,z:__ensemble.zones,a:__ensemble.applis,vue:__ensemble.vue,jeu:__ensemble.jeu,n:__ensemble.autres.length,soifs:__ensemble.soifs.map(s=>s.n)}));

/* ----- le PC fixe : le choix du rôle, puis les trois zones ----- */
console.log('— le PC fixe');
const pc=await ecran('pc',3440,1440,'',true);await pc.waitForSelector('#roles:not([hidden])');await cap(pc,'roles');
await pc.click('#roles button[data-r=salon]');await pc.waitForFunction(()=>window.__ensemble&&__ensemble.zones.length===2,null,{timeout:20000});
ok(/[?&]r=salon/.test(pc.url()),'le rôle est rangé dans l’adresse');
ok(await pc.evaluate(()=>document.getElementById('regl').open),'la première fois, l’écran montre comment relier la télécommande');await cap(pc,'reglages');
const geo=await pc.evaluate(()=>[...document.querySelectorAll('#zones iframe')].filter(f=>getComputedStyle(f).opacity!=='0').map(f=>{const r=f.getBoundingClientRect();return[f.title,r.x,r.y,r.width,r.height]}));
ok(JSON.stringify(geo)===JSON.stringify([['Photos',0,0,1720,1440],['Missions',1720,0,1720,1440]]),'photos sur la moitié gauche, missions sur l’autre, pas de juke-box : '+JSON.stringify(geo));
const lienTele=await pc.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0)),lienInv=await pc.evaluate(()=>APPLIS.lienSoiree(0)),soiree=await pc.evaluate(()=>APPLIS.soiree),g=await pc.evaluate(()=>APPLIS.regie);
ok(!lienInv.includes(g)&&lienTele.includes(g),'la clé de l’hôte est dans le lien de la télécommande, pas dans celui des invités');
await pc.waitForFunction(()=>[...document.querySelectorAll('#zones iframe')].every(f=>f.contentWindow.APPLIS&&f.contentDocument.querySelector('#carte canvas,#dossier canvas')),null,{timeout:30000});
ok(await pc.evaluate(g=>[...document.querySelectorAll('#zones iframe')].every(f=>{const d=f.contentDocument,c=d.querySelector('#carte canvas,#dossier canvas');return f.contentWindow.APPLIS.sansQR&&c&&getComputedStyle(c).display==='none'}),g),'aucun QR code d’appli sur l’écran');

/* le juke-box du salon joue une chanson */
const jb=cadre(pc,'jukebox/');await jb.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.relaisOk>=0,null,{timeout:30000});
await jb.evaluate(([t,p])=>{__ecran.JUKE.ajoute(t,p);__ecran.JUKE.demarre()},[{id:Fx.CAT[0].id,ti:Fx.CAT[0].name,ar:Fx.CAT[0].artists.map(a=>a.name).join(', '),im:Fx.CAT[0].album.images[0].url.split('/').pop(),mi:Fx.CAT[0].album.images[2].url.split('/').pop(),d:200,x:0},{id:'inv0',n:'Léa',c:0}]);
await jb.waitForFunction(()=>__ecran.JUKE.ph==='joue',null,{timeout:15000});ok(true,'le juke-box du salon joue');

/* ----- la télécommande ----- */
console.log('— la télécommande');
const hote=await tel('hote');await hote.goto(lienTele);await hote.waitForSelector('.ecran',{timeout:15000});
ok(!hote.url().includes(g),'la clé ne reste pas dans la barre d’adresse');
ok((await hote.textContent('.ecran .nom'))==='Écran du salon','elle voit l’écran du salon');
await pc.waitForFunction(()=>!document.getElementById('regl').open,null,{timeout:8000}).then(()=>ok(true,'l’écran referme ses réglages dès que la télécommande est là'),()=>ok(false,'l’écran referme ses réglages'));
await cap(hote,'tele-1');

/* ----- tout depuis le téléphone : la musique, puis les boutons et les réglages de ce que montre l'écran ----- */
console.log('— la musique et les boutons de l’écran, depuis le téléphone');
await hote.waitForSelector('#sMus:not([hidden]) #muP:not([hidden])',{timeout:10000});ok((await hote.textContent('#muT'))===Fx.CAT[0].name,'la télécommande affiche la chanson en cours : « '+(await hote.textContent('#muT'))+' »');
await hote.click('#muP');await jb.waitForFunction(()=>__ecran.JUKE.ph==='pause',null,{timeout:8000}).then(()=>ok(true,'« Pause » arrête la musique du salon'),()=>ok(false,'« Pause » arrête la musique du salon'));
await hote.waitForFunction(()=>document.getElementById('muP').textContent==='Reprendre',null,{timeout:8000});await hote.click('#muP');
await jb.waitForFunction(()=>__ecran.JUKE.ph==='joue',null,{timeout:8000}).then(()=>ok(true,'« Reprendre » la relance'),()=>ok(false,'« Reprendre » la relance'));
await hote.waitForSelector('#muVol:not([hidden])',{timeout:8000});await hote.$eval('#muV',e=>{e.value=30;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});
await jb.waitForFunction(()=>__ecran.JUKE.lec&&__ecran.JUKE.lec.vol===30,null,{timeout:8000}).then(()=>ok(true,'le curseur règle le volume'),()=>ok(false,'le curseur règle le volume'));await cap(hote,'tele-musique');
/* la case de la télécommande remet le juke-box sous les missions, puis le retire : la musique ne s'arrête pas */
const visJ=()=>pc.evaluate(()=>[...document.querySelectorAll('#zones iframe')].filter(f=>getComputedStyle(f).opacity!=='0').map(f=>[f.title,f.offsetWidth,f.offsetHeight].join()).join(' '));
await cap(pc,'salon-2');await hote.click('#jbSalon');await pc.waitForFunction(()=>__ensemble.zones.length===3,null,{timeout:8000}).catch(()=>{});
ok(await visJ()==='Photos,1720,1440 Missions,1720,720 Juke-box,1720,720','la case remet le juke-box sous les missions : '+await visJ());await dort(5000);
ok(await hote.isChecked('#jbSalon'),'la case reste cochée');await hote.click('#jbSalon');await pc.waitForFunction(()=>__ensemble.zones.length===2,null,{timeout:8000}).catch(()=>{});
ok(await visJ()==='Photos,1720,1440 Missions,1720,1440'&&await jb.evaluate(()=>__ecran.JUKE.ph)==='joue','décochée, le juke-box disparaît et la musique continue');
await hote.click('.ecran .b:has-text("Boutons et réglages")');await hote.waitForSelector('#piCorps .parts .b',{timeout:10000});
ok((await hote.$$eval('#piCorps .parts .b',L=>L.map(b=>b.textContent))).join()==='Photos,Missions','« Boutons et réglages » propose les deux applis de l’écran du salon');
const mi=cadre(pc,'missions/');await hote.click('#piCorps .parts .b:has-text("Missions")');await hote.waitForSelector('#piCorps .parts .b[aria-pressed=true]:has-text("Missions")',{timeout:8000});
await hote.click('#piCorps .b:has-text("Réglages")');await mi.waitForSelector('#fiche[open]',{timeout:8000}).then(()=>ok(true,'« Réglages », touché sur le téléphone, ouvre les réglages des missions sur l’écran'),()=>ok(false,'« Réglages » ouvre les réglages des missions sur l’écran'));
await hote.waitForSelector('#piCorps .rang:has-text("Ton des missions")',{timeout:8000});await cap(hote,'tele-boutons');
await hote.click('#piCorps .b:has-text("Entre amis")');await hote.waitForSelector('#piCorps .b[aria-pressed=true]:has-text("Entre amis")',{timeout:8000}).then(()=>ok(true,'un réglage choisi sur le téléphone est pris par l’écran, et le téléphone le montre'),()=>ok(false,'un réglage choisi sur le téléphone est pris par l’écran'));
ok(await mi.evaluate(()=>[...document.querySelectorAll('#fiche button')].some(b=>b.textContent.trim()==='Entre amis'&&b.getAttribute('aria-pressed')==='true')),'sur l’écran, « Entre amis » est bien choisi');
await hote.click('#piCorps .b:has-text("Pour tout le monde")');await hote.waitForSelector('#piCorps .b[aria-pressed=true]:has-text("Pour tout le monde")',{timeout:8000});
await hote.click('#piCorps .b:has-text("Fermer")');await mi.waitForSelector('#fiche:not([open])',{state:'attached',timeout:8000}).then(()=>ok(true,'« Fermer » referme le panneau sur l’écran'),()=>ok(false,'« Fermer » referme le panneau sur l’écran'));
/* un champ de texte : le nom de l'album de photos */
const ph0=cadre(pc,'photos/');await hote.click('#piCorps .parts .b:has-text("Photos")');await hote.waitForSelector('#piCorps .parts .b[aria-pressed=true]:has-text("Photos")',{timeout:8000});
await hote.click('#piCorps .b:has-text("Réglages")');await hote.waitForSelector('#piCorps .saisie input',{timeout:8000});await hote.fill('#piCorps .saisie input','Réveillon chez nous');await hote.click('#piCorps .saisie button');
await ph0.waitForFunction(()=>[...document.querySelectorAll('dialog[open] input[type=text],dialog[open] input:not([type])')].some(i=>i.value==='Réveillon chez nous'),null,{timeout:8000}).then(()=>ok(true,'un texte tapé sur le téléphone arrive dans le champ de l’écran (nom de l’album)'),()=>ok(false,'un texte tapé sur le téléphone arrive dans le champ de l’écran'));
await hote.waitForSelector('#piCorps .b:has-text("Fermer")');await hote.click('#piCorps .b:has-text("Fermer")');await ph0.waitForSelector('dialog[open]',{state:'detached',timeout:8000}).catch(()=>{});
ok(!(await ph0.$('dialog[open]')),'les réglages des photos sont refermés');await hote.click('#piFerme');

/* ----- le portable ouvre sa propre soirée, la télécommande l'ajoute à la sienne ----- */
console.log('— le portable');
const pt=await ecran('portable',1920,1080,'tele');await pt.waitForFunction(()=>window.__ensemble&&__ensemble.applis.length>0,null,{timeout:20000});
const soiree2=await pt.evaluate(()=>APPLIS.soiree);ok(soiree2!==soiree,'le portable a d’abord sa propre soirée ('+soiree2+' contre '+soiree+')');
const lien2=await pt.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0));
await hote.goto(lien2);await hote.waitForSelector('#autre:not([hidden])');await cap(hote,'tele-ajout');await hote.click('#bAjoute');
await pt.waitForFunction(s=>window.APPLIS&&APPLIS.soiree===s&&window.__ensemble&&__ensemble.applis.length>0,soiree,{timeout:25000});ok(true,'le portable a rejoint la soirée du PC fixe');
await hote.waitForFunction(()=>document.querySelectorAll('.ecran:not(.muet)').length===2,null,{timeout:20000});ok(new URL(hote.url()).searchParams.get('p')===soiree,'la télécommande revient à sa soirée et voit les deux écrans');
let e=await E(pt);ok(e.role==='tele'&&e.vue==='bestiole/'&&e.a.includes('oscars/'),'la télé montre la bestiole, les Oscars attendent derrière : '+JSON.stringify(e));
await dort(3500);await cap(pt,'tele-ecran');await cap(hote,'tele-2');

/* ----- un invité : le QR code de la soirée, l'accueil et ses tuiles ----- */
console.log('— un invité');
const inv=await tel('invite');await inv.goto(lienInv);await inv.fill('#nom','Élodie');await inv.click('#go');
/* chaque appli s'annonce à son tour : on attend les trois du salon */
await inv.waitForFunction(()=>{const L=[...document.querySelectorAll('#applisT a')].map(a=>a.textContent);return['Envoyer une photo','Choisir une chanson','Ma mission secrète'].every(t=>L.includes(t))},null,{timeout:20000}).catch(()=>{});
const tuiles=await inv.$$eval('#applisT a',L=>L.map(a=>a.textContent));ok(tuiles.includes('Envoyer une photo')&&tuiles.includes('Choisir une chanson')&&tuiles.includes('Ma mission secrète'),'l’accueil propose les applis : '+tuiles.join(', '));
await inv.waitForSelector('#soifB:not([hidden])',{timeout:10000});ok(true,'le bouton « J’ai soif ! » est là');await dort(5000);
ok(new URL(inv.url()).pathname.endsWith('/salon/m.html'),'l’invité reste à l’accueil tant qu’il n’a rien choisi');await cap(inv,'invite-accueil');

/* ----- « J'ai soif ! » ----- */
console.log('— j’ai soif');
await pc.mouse.click(800,700);await inv.click('#soifB');await inv.waitForSelector('#soif-f');await cap(inv,'invite-soif');await inv.click('#soif-f .bz');
/* le mot « Ça a sonné » ne reste que trois secondes sur le téléphone : on le guette dès l'appui */
const sonne=inv.waitForSelector('#soif-f p.ok',{timeout:9000}).then(()=>true,()=>false);
await pc.waitForSelector('#soif.la',{timeout:8000});const txt=await pc.textContent('#soif');ok(/Élodie/.test(txt),'le bandeau s’affiche sur l’écran du salon : « '+txt.trim()+' »');await dort(700);await cap(pc,'soif-salon');
await pt.waitForSelector('#soif.la',{timeout:4000}).then(()=>ok(true,'et sur la télé'),()=>ok(false,'et sur la télé'));
ok(await sonne,'le téléphone apprend que ça a sonné');
ok(await pc.evaluate(()=>__ensemble.etat().son===1),'la sonnette a de quoi sonner (son activé par un clic)');
await hote.waitForSelector('#soifs li',{timeout:8000});ok(/Élodie/.test(await hote.textContent('#soifs li')),'la télécommande liste Élodie');await cap(hote,'tele-soif');
await inv.click('#soif-f .bz',{timeout:1000}).catch(()=>{});await dort(1500);ok((await E(pc)).soifs.length===1,'un second appui dans la foulée ne resonne pas');
await hote.click('#soifs li button');await pc.waitForFunction(()=>__ensemble.soifs.length===0,null,{timeout:8000});ok(true,'« Servi » vide la liste sur les écrans');
await inv.waitForFunction(()=>[...document.querySelectorAll('[role=status]')].some(e=>/arrive/.test(e.textContent)),null,{timeout:6000}).then(()=>ok(true,'l’invité est prévenu que son verre arrive'),()=>ok(false,'l’invité est prévenu que son verre arrive'));

/* ----- un jeu à téléphones sur la télé ----- */
console.log('— un jeu sur la télé');
await hote.click('.ecran:nth-child(2) .ligne:last-child .b');await hote.waitForSelector('#liste .fam',{timeout:15000});const fams=await hote.$$eval('#liste .fam',L=>L.map(b=>[b.querySelector('b').textContent,+b.querySelector('small').textContent])),nb=fams.reduce((s,f)=>s+f[1],0);
ok(nb>30&&nb<70&&fams.length>=7&&fams[0][0]==='Rire',nb+' jeux proposés sur la télé (ceux qui se jouent au mur), rangés en '+fams.length+' familles comme à l’accueil');
await hote.click('#liste .fam:nth-child(2)');ok(await hote.$$eval('#liste .jeu',L=>L.length)===fams[1][1]&&await hote.$eval('#liste .fam:nth-child(2)',b=>b.getAttribute('aria-expanded')==='true'),'toucher une famille la déplie : '+fams[1][1]+' jeux de « '+fams[1][0]+' »');await hote.fill('#cherche','petit bac');await hote.click('#liste .jeu .tete');await cap(hote,'tele-jeux');await hote.click('#liste .jeu .b.vif');
await pt.waitForFunction(()=>__ensemble.jeu==='bac/',null,{timeout:10000});ok(true,'le jeu s’ouvre sur la télé');
await inv.waitForURL(/\/bac\/m\.html/,{timeout:25000}).then(()=>ok(true,'le téléphone de l’invité suit le jeu'),()=>ok(false,'le téléphone de l’invité suit le jeu : '+inv.url()));
ok(new URL(hote.url()).pathname.endsWith('/ensemble/m.html'),'la télécommande, elle, ne bouge pas');
await jb.waitForFunction(()=>!!__ecran.JUKE.jeu,null,{timeout:9000}).then(()=>ok(true,'le juke-box du salon se tait pendant le jeu'),()=>ok(false,'le juke-box du salon se tait pendant le jeu'));
e=await E(pc);ok(e.z.length===2&&!e.jeu,'l’écran du salon garde ses deux zones');await cap(pt,'jeu-tele');
await hote.waitForFunction(()=>/Jeu : Le petit bac/.test(document.querySelector('.ecran:nth-child(2) .quoi').textContent),null,{timeout:8000});ok(true,'la télécommande dit quel jeu tourne');await cap(hote,'tele-3');
ok(await hote.$eval('#pilote',d=>d.open),'après un lancement, les boutons du jeu s’ouvrent tout seuls sur le téléphone');
await hote.waitForSelector('#piCorps .b:has-text("Thème")',{timeout:10000}).then(()=>ok(true,'les réglages du salon d’attente du jeu sont là (thème, temps, manches)'),()=>ok(false,'les réglages du salon d’attente du jeu sont là'));await cap(hote,'tele-jeu-boutons');
await hote.click('#piCorps .b.rouge');await pt.waitForFunction(()=>!__ensemble.jeu&&__ensemble.vue==='bestiole/',null,{timeout:8000});ok(true,'« Arrêter le jeu » ramène la bestiole');await hote.click('#piFerme');
await jb.waitForFunction(()=>!__ecran.JUKE.jeu,null,{timeout:12000}).then(()=>ok(true,'et la musique reprend'),()=>ok(false,'et la musique reprend'));
await inv.waitForURL(/\/salon\/m\.html/,{timeout:30000}).then(()=>ok(true,'l’invité revient à l’accueil'),()=>ok(false,'l’invité revient à l’accueil : '+inv.url()));

/* ----- le QR code 30 secondes, les Oscars, le sol ----- */
console.log('— QR code, Oscars, sol');
await hote.click('#bQrTous');await pc.waitForSelector('#qrc:not([hidden])',{timeout:6000});await pt.waitForSelector('#qrc:not([hidden])',{timeout:6000});ok(true,'le QR code de la soirée s’affiche sur les deux écrans');await dort(600);await cap(pc,'qr-salon');
await hote.waitForFunction(()=>/Cacher/.test(document.getElementById('bQrTous').textContent),null,{timeout:6000});await hote.click('#bQrTous');await pc.waitForSelector('#qrc',{state:'hidden',timeout:6000});ok(true,'et se retire');
await hote.click('.ecran:nth-child(2) .b.pt[aria-pressed=false]:has-text("Oscars")');await pt.waitForFunction(()=>__ensemble.vue==='oscars/',null,{timeout:8000});ok(true,'la télécommande met les Oscars devant sur la télé');await dort(2500);await cap(pt,'oscars-tele');
await hote.waitForSelector('.ecran:nth-child(2) .cmd .b',{timeout:8000}).then(async()=>ok(/cérémonie/i.test(await hote.textContent('.ecran:nth-child(2) .cmd')),'elle peut lancer la cérémonie : « '+(await hote.textContent('.ecran:nth-child(2) .cmd')).trim()+' »'),()=>ok(false,'elle peut lancer la cérémonie'));
await hote.click('.ecran:nth-child(2) .b.pt:has-text("au sol")');await pt.waitForFunction(()=>__ensemble.role==='sol'&&!document.getElementById('veille').hidden,null,{timeout:8000});
ok(/[?&]r=sol/.test(pt.url())&&(await E(pt)).a.includes('oscars/'),'le portable passe au vidéoprojecteur sans recharger (les Oscars restent ouverts)');await cap(pt,'sol-veille');
await hote.waitForFunction(()=>/Vidéoprojecteur/.test(document.querySelector('.ecran:nth-child(2) .nom').textContent),null,{timeout:8000});
await hote.click('.ecran:nth-child(2) .ligne:last-child .b');await hote.waitForSelector('#liste .fam');await hote.fill('#cherche','e');await hote.waitForSelector('#liste .jeu');const sols=await hote.$$eval('#liste .jeu',L=>L.map(d=>d.textContent)),nbSol=sols.length;await hote.fill('#cherche','');
ok(nbSol>40&&!sols.some(t=>/Avec téléphones|Karaoké|DJ fou/.test(t)),nbSol+' jeux proposés au sol, tous sans téléphone (ni karaoké, ni DJ fou)');ok(await hote.$eval('#filtres',e=>e.hidden),'au sol, le tri « avec ou sans téléphones » disparaît');
await hote.fill('#cherche','sol fragile');await hote.click('#liste .jeu .tete');await hote.click('#liste .jeu .b.vif');await pt.waitForFunction(()=>__ensemble.jeu==='aventure/?jeu=fragile',null,{timeout:10000});
const u=await pt.evaluate(()=>document.querySelector('#jeu iframe').src);ok(/ecran=sol/.test(u),'le jeu au sol s’ouvre en mode « image au sol » : '+u.replace(B,''));
if(!process.env.SANS3D){await dort(2500);await cap(pt,'jeu-sol');
var fr=()=>pt.frames().find(f=>/aventure\//.test(f.url()));
await hote.waitForSelector('#piCorps .cmd .b.vif:has-text("Lancer la partie")',{timeout:10000}).then(()=>ok(true,'la fiche du jeu arrive sur le téléphone, « Lancer la partie » en tête'),()=>ok(false,'la fiche du jeu arrive sur le téléphone, « Lancer la partie » en tête'));
ok(await fr().evaluate(()=>!(GEOGAME.cmd&&(!GEOGAME.cmd.actif||GEOGAME.cmd.actif()))),'la partie n’a pas encore commencé');await cap(hote,'tele-fiche-jeu');
await hote.click('#piCorps .rang:has-text("Joueurs") + .ligne .b:text-is("2")');await hote.waitForSelector('#piCorps .rang:has-text("Joueurs") + .ligne .b[aria-pressed=true]:text-is("2")',{timeout:8000}).then(()=>ok(true,'un réglage du jeu se change depuis le téléphone (2 joueurs)'),()=>ok(false,'un réglage du jeu se change depuis le téléphone (2 joueurs)'));
await hote.click('#piCorps .cmd .b.vif:has-text("Lancer la partie")');await fr().waitForFunction(()=>!!(GEOGAME.cmd&&(!GEOGAME.cmd.actif||GEOGAME.cmd.actif())),null,{timeout:10000}).then(()=>ok(true,'« Lancer la partie », touché sur le téléphone, démarre le jeu au sol'),()=>ok(false,'« Lancer la partie » démarre le jeu au sol'));
await fr().evaluate(()=>{window.__k=[];addEventListener('keydown',e=>__k.push(e.key))});await hote.click('#piClavier [data-k=Escape]');
await fr().waitForFunction(()=>__k.includes('Escape'),null,{timeout:8000}).then(()=>ok(true,'une touche du clavier frappée sur le téléphone arrive au jeu'),()=>ok(false,'une touche du clavier frappée sur le téléphone arrive au jeu'));
await hote.waitForSelector('#piCorps .cmd .b',{timeout:6000}).then(async()=>console.log('   commandes du jeu au sol :',(await hote.$$eval('#piCorps .cmd .b',L=>L.map(b=>b.textContent))).join(' | ')),()=>console.log('   (ce jeu n’offre pas de commande pour l’instant)'));
}
await hote.click('#piFerme');
await hote.click('.ecran:nth-child(2) .b.pt:has-text("sur la télé")');await pt.waitForFunction(()=>__ensemble.role==='tele'&&__ensemble.vue==='bestiole/',null,{timeout:8000});ok(true,'retour à la télé : le jeu s’arrête, la bestiole revient');

/* ----- un écran qui vient d'ouvrir la page reçoit son rôle de la télécommande ----- */
console.log('— un nouvel écran');
const neuf=await pc.context().newPage();suit(neuf,'neuf');await neuf.setViewportSize({width:1280,height:800});await neuf.goto(B+'ensemble/?'+RL);await neuf.waitForSelector('#roles:not([hidden])');
await hote.waitForSelector('.ecran:has-text("Nouvel écran") .b:has-text("Écran en plus")',{timeout:15000}).then(()=>ok(true,'la télécommande voit l’écran qui n’a pas encore de rôle'),()=>ok(false,'la télécommande voit l’écran qui n’a pas encore de rôle'));await cap(hote,'tele-nouvel-ecran');
await hote.click('.ecran:has-text("Nouvel écran") .b:has-text("Écran en plus")');await neuf.waitForFunction(()=>window.__ensemble&&__ensemble.role==='tout'&&__ensemble.applis.length>0,null,{timeout:25000}).then(()=>ok(/[?&]r=tout/.test(neuf.url()),'et lui donne son rôle sans qu’on y touche'),()=>ok(false,'et lui donne son rôle sans qu’on y touche'));
await neuf.close();

/* ----- une adresse qui n'est pas un jeu du site n'est pas ouverte ----- */
await hote.waitForFunction(()=>[...__tele.ecrans.values()].some(x=>x.e.r==='tele'),null,{timeout:8000});
await hote.evaluate(()=>{const id=[...__tele.ecrans.values()].find(x=>x.e.r==='tele').e.id;__tele.ordre(id,{c:'jeu',h:'https://example.org/',e:'mur'});__tele.ordre(id,{c:'jeu',h:'../ailleurs/',e:'mur'})});await dort(1500);ok(!(await E(pt)).jeu,'un ordre vers une adresse hors du catalogue est ignoré');

/* ----- l'hôte retire une photo qui n'est pas la sienne ; un invité ne le peut pas ----- */
console.log('— retirer une photo');
const ph=cadre(pc,'photos/'),jpg=Buffer.from(await pc.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=600;const x=c.getContext('2d');x.fillStyle='#b5332e';x.fillRect(0,0,800,600);x.fillStyle='#fff';x.font='90px sans-serif';x.fillText('Essai',280,330);return c.toDataURL('image/jpeg',.8).split(',')[1]}),'base64');
await ph.waitForFunction(()=>window.__ecran&&__ecran.role==='chef',null,{timeout:20000});await ph.setInputFiles('#fichier',[{name:'essai.jpg',mimeType:'image/jpeg',buffer:jpg}]);await ph.waitForSelector('#ajout[open]');await ph.fill('#ajoutQui','Léa');await ph.click('#ajoutOk');
await ph.waitForFunction(()=>__ecran.ALBUM.F.size===1,null,{timeout:30000});
const vaPhotos=async(p,clic)=>{await clic();await p.waitForURL(/\/photos\/m\.html/,{timeout:15000});await p.locator('#go:visible, #prendre:visible').first().waitFor({timeout:20000});if(await p.isVisible('#go')){await p.fill('#nom','Essai');await p.click('#go')}await p.waitForSelector('#galerie > *',{timeout:25000});await p.click('#galerie > *');await p.waitForSelector('#vue[open]')};
await vaPhotos(inv,()=>inv.click('#applisT a:has-text("photo")'));ok(await inv.isHidden('#oter'),'un invité ne peut pas retirer la photo d’un autre');
await hote.waitForSelector('#applis a:has-text("Photos")',{timeout:10000});await vaPhotos(hote,()=>hote.click('#applis a:has-text("Photos")'));ok(await hote.isVisible('#oter'),'l’hôte, lui, a le bouton « Retirer du mur »');
await hote.click('#oter');await hote.click('#oter');await ph.waitForFunction(()=>__ecran.ALBUM.F.size===0,null,{timeout:10000}).then(()=>ok(true,'la photo quitte le mur'),()=>ok(false,'la photo quitte le mur'));
await hote.click('#fermer').catch(()=>{});await hote.waitForSelector('#applis a:has-text("Régie")',{timeout:8000});await cap(hote,'hote-photos');await hote.click('#applis a:has-text("Régie")');await hote.waitForURL(/\/ensemble\/m\.html/);
await hote.waitForSelector('.ecran',{timeout:15000});ok(true,'l’onglet « Régie » ramène l’hôte à sa télécommande');
ok(await inv.locator('#applis button.soif').count()===1,'dans une appli, l’invité garde le bouton « J’ai soif » dans la barre du bas');await inv.click('#fermer').catch(()=>{});await cap(inv,'invite-photos');

console.log(rates?rates+' contrôle(s) raté(s)':'TOUT EST BON');await b.close();process.exit(rates?1:0);
