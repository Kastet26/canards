/* Le socle des applis de soirée (lib/applis.js) : onglets, clé dans le QR code, téléphone qui reste dans son appli, jeu qui l'emmène, retour.
   Site servi sur le port 8800 ; trois relais MQTT locaux en websocket sur 8899, 8898 et 8897, qui tiennent lieu des trois relais publics. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',err=[];
/* les trois relais publics sont remplacés par trois relais locaux séparés ; MORTS = numéros des relais en panne */
const relaisLocaux=(morts=[])=>`(()=>{const M={'broker.emqx.io':8899,'broker.hivemq.com':8898,'test.mosquitto.org':8897},K=Object.keys(M),morts=${JSON.stringify(morts)},W=WebSocket;
window.WebSocket=class extends W{constructor(u,p){const h=new URL(u).hostname,i=K.indexOf(h);super(i<0?u:morts.includes(i)?'ws://127.0.0.1:9':'ws://127.0.0.1:'+M[h],p)}}})()`;
async function ouvre(){return chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})}
function suit(p,n){p.on('pageerror',e=>err.push(n+' '+p.url().replace(B,'').slice(0,40)+': '+String(e).slice(0,200)));p.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load|WebSocket/.test(m.text()))err.push(n+': '+m.text().slice(0,160))})}
const rien=async p=>p.route('**/*',r=>/^(http|ws):\/\/127\.0\.0\.1|^data:|^blob:/.test(r.request().url())?r.continue():r.abort());
async function attends(f,ms,quoi){const t=Date.now();while(Date.now()-t<ms){if(await f().catch(()=>false))return Date.now()-t;await new Promise(r=>setTimeout(r,120))}throw Error('délai dépassé : '+quoi)}
let rates=0;const ok=(n,v,d)=>{console.log(v?'OK  ':'RATE',n,v?'':d??'');if(!v)rates++},dort=ms=>new Promise(f=>setTimeout(f,ms));
const b=await ouvre(),pc=await b.newContext({viewport:{width:1280,height:800}});await pc.addInitScript(relaisLocaux());
/* le juke-box n'a pas Spotify ici : il s'ouvre quand même, en chef, et s'annonce */
const jb=await pc.newPage();suit(jb,'jukebox');await rien(jb);await jb.goto(B+'jukebox/');await jb.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.relaisOk>=0,null,{timeout:20000});
const lien=await jb.evaluate(()=>__ecran.adresse),soiree=await jb.evaluate(()=>APPLIS.soiree),cle=await jb.evaluate(()=>APPLIS.cle);console.log(lien);
ok('le QR code porte la clé dans l’ancre, pas dans la question',new RegExp('#[A-Z]{4}-\\d-'+cle+'$').test(lien)&&!lien.split('#')[0].includes(cle),lien);
const c=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});await c.addInitScript(relaisLocaux());const t=await c.newPage();suit(t,'tel');await rien(t);
await t.goto(lien);await t.fill('#nom','Léa');await t.click('#go');await dort(1500);
ok('une seule appli : pas d’onglets',await t.locator('#applis').count()===0&&await t.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--applis-bas'))==='0px');
ok('le téléphone a la clé',await t.evaluate(()=>APPLIS.cle)===cle);
const C1=await jb.evaluate(async()=>{const C=await APPLIS.coffre('essai');return C.ecrit({a:'été',n:[1,2,3]})}),lu=await t.evaluate(async x=>{const C=await APPLIS.coffre('essai');return C.lit(x)},C1);
ok('ce que l’écran chiffre, le téléphone le lit',lu&&lu.a==='été'&&lu.n.length===3,JSON.stringify(lu));
ok('une autre appli ne le lit pas',await t.evaluate(async x=>{const C=await APPLIS.coffre('autre');return C.lit(x)},C1)===null);
const gros=await t.evaluate(async()=>{const C=await APPLIS.coffre('essai'),o=crypto.getRandomValues(new Uint8Array(60000)),f=await C.ferme(o),r=await C.ouvre(f);f[40]^=1;return[r.length===o.length&&r.every((x,i)=>x===o[i]),await C.ouvre(f)]});
ok('octets : aller-retour exact, et un octet changé est refusé',gros[0]&&gros[1]===null);
/* une deuxième appli s'ouvre : le mur de photos */
const ph=await pc.newPage();suit(ph,'photos');await rien(ph);await ph.goto(B+'photos/');await ph.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:20000});
await t.waitForSelector('#applis a',{timeout:15000});await dort(300);
ok('deux onglets : Musique (ici) et Photos',await t.evaluate(()=>[...document.querySelectorAll('#applis a')].map(a=>a.textContent+(a.getAttribute('aria-current')?'*':'')).join())==='Musique*,Photos');
ok('la page fait de la place à la barre',await t.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--applis-bas')))>50);
ok('il reste dans le juke-box bien que l’écran montre les photos',await (async()=>{await dort(5000);return t.url().includes('jukebox/m.html')})(),t.url());
await t.locator('#applis a',{hasText:'Photos'}).click();await t.waitForURL(/photos\/m\.html/);await t.waitForFunction(()=>window.APPLIS);
ok('l’onglet mène aux photos avec le bon code, la clé suit sans être dans le lien',new RegExp('\\?p='+soiree+'.*#'+soiree+'-\\d$').test(t.url())&&await t.evaluate(()=>APPLIS.cle)===cle,t.url());
await t.waitForSelector('#salle.on',{timeout:8000});ok('déjà présenté ce soir : il entre sans redonner son prénom',true);
await t.waitForSelector('#applis a[aria-current]');ok('onglet Photos allumé, retour possible vers Musique',await t.evaluate(()=>[...document.querySelectorAll('#applis a')].map(a=>a.textContent+(a.getAttribute('aria-current')?'*':'')).join())==='Musique,Photos*');
/* le PC lance un jeu : le téléphone y va, puis revient à l'appli où il était */
const menu=await pc.newPage();suit(menu,'menu');await rien(menu);await menu.goto(B+'ballons/');
await attends(async()=>t.url().includes('ballons/m.html'),20000,'le jeu emmène le téléphone ('+t.url()+')');ok('un vrai jeu emmène le téléphone',true);
ok('pas d’onglets dans un jeu',await t.locator('#applis').count()===0);
await menu.goto(B+'menu.html?catalogue');
await attends(async()=>t.url().includes('photos/m.html'),30000,'retour aux photos ('+t.url()+')');ok('le jeu fini, il revient à l’appli où il était',true);
/* le QR code de la soirée (accueil) porte aussi la clé ; au salon, les onglets sont là */
const ls=await menu.evaluate(()=>SALON.lien());ok('le QR code de la soirée porte la clé',ls.endsWith('-'+cle)&&ls.includes('?p='+soiree),ls);
const c2=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});await c2.addInitScript(relaisLocaux());const t2=await c2.newPage();suit(t2,'tel2');await rien(t2);
await t2.goto(ls);await t2.fill('#nom','Tom');await dort(600);
/* deux écrans d'applis à côté de l'accueil : le nouveau venu reste à l'accueil et choisit sur les tuiles (il n'est plus emmené d'office) */
await t2.click('#go');await attends(async()=>await t2.locator('#applisT a').count()===2,20000,'les deux tuiles');await dort(6000);
ok('un nouveau venu reste à l’accueil, devant une tuile par appli',t2.url().includes('salon/m.html')&&await t2.locator('#applis').count()===0,t2.url());
await t2.locator('#applisT a',{hasText:'photo'}).click();await t2.waitForURL(/photos\/m\.html/);await t2.waitForFunction(()=>window.APPLIS);ok('la tuile mène à l’appli, avec la clé',await t2.evaluate(()=>APPLIS.cle)===cle,t2.url());
/* l'écran des photos se ferme : l'onglet disparaît des téléphones */
await t.locator('#applis a',{hasText:'Musique'}).click();await t.waitForURL(/jukebox\/m\.html/);await t.waitForSelector('#applis a');await ph.close();
await attends(async()=>await t.locator('#applis').count()===0,12000,'onglet retiré');ok('appli fermée : son onglet s’en va',true);
console.log(rates?rates+' RATES':'socle : tout est bon',err.length?'\nerreurs :\n'+[...new Set(err)].join('\n'):'| aucune erreur');await b.close();process.exit(rates||err.length?1:0);
