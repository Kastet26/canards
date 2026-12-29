/* Banc de la page des lumières et du module lib/lumieres.js, dans un vrai navigateur, avec le vrai programme et de fausses lampes.
   Avant : le relais local (8899), le site (8800) et une salle NEUVE (python lumieres/outils/salle.py), voir salle.py.
     node lumieres/outils/tpage.mjs          CAP=dossier pour garder des captures */
import {chromium} from 'playwright';
const SITE='http://127.0.0.1:8800/',REL='?relais=ws://127.0.0.1:8899',CAP=process.env.CAP||'',salle=async c=>(await fetch('http://127.0.0.1:8450/'+c)).json(),dort=ms=>new Promise(r=>setTimeout(r,ms));
let rates=0;const verifie=(nom,ok,detail='')=>{console.log((ok?'  ok   ':'  RATÉ ')+nom+(detail!==''?' : '+(typeof detail==='string'?detail:JSON.stringify(detail)):''));if(!ok)rates++};
const jusqua=async(f,ms=10000)=>{const fin=Date.now()+ms;for(;;){try{const v=await f();if(v)return v}catch(e){}if(Date.now()>fin)return false;await dort(200)}};
const b=await chromium.launch(),err=[];
const page=async(ctx,nom)=>{const p=await ctx.newPage();p.on('pageerror',e=>err.push(nom+' : '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|Failed to load resource/.test(m.text()))err.push(nom+' (console) : '+m.text())});return p};
const cap=async(p,nom,plein=true)=>{if(CAP)await p.screenshot({path:CAP+'/'+nom+'.png',fullPage:plein})};
const {cle}=await salle('cle');

console.log('Un écran qui ne connaît pas le programme');
const fixe=await b.newContext({viewport:{width:1280,height:900},deviceScaleFactor:CAP?2:1}),p=await page(fixe,'page');
await p.goto(SITE+'lumieres/'+REL);await dort(800);
verifie('la page explique comment installer',await p.locator('#vNeuf').isVisible()&&await p.locator('a[download]').first().isVisible());
verifie('le programme se télécharge',(await (await fetch(SITE+'lumieres/geogame-lumieres.zip')).arrayBuffer()).byteLength>20000);
verifie('sans clé, le module ne se branche à rien',await p.evaluate(()=>!LUM.reliee&&!LUM.lie&&LUM.ambiance('fete')===false));
await cap(p,'1-installer');

console.log('Le programme ouvre la page (lien avec la clé)');
await p.goto(SITE+'lumieres/'+REL+'#l='+cle);
verifie('la page se relie',await jusqua(()=>p.locator('#vMarche').isVisible(),15000));
verifie('la clé quitte l’adresse',!p.url().includes(cle),p.url());
verifie('les lampes Tuya connues du programme sont listées',await jusqua(async()=>(await p.locator('#lampes .lampe').count())===3));

console.log('Relier le pont Hue');
await p.click('#hue button:has-text("Chercher mon pont")');
verifie('pont introuvable tout seul : la page propose de donner son adresse',await jusqua(()=>p.locator('#hue input').isVisible(),30000),await p.locator('#hue').innerText());
await p.fill('#hue input','127.0.0.1:8443');await p.click('#hue button:has-text("Essayer cette adresse")');
verifie('le pont répond',await jusqua(()=>p.locator('#hue button:has-text("Relier ce pont")').isVisible(),15000),await p.locator('#hue').innerText());
await p.click('#hue button:has-text("Relier ce pont")');
verifie('la page demande d’appuyer sur le bouton',await jusqua(()=>p.locator('#hue :text("gros bouton rond")').isVisible()));
await cap(p,'2-bouton-du-pont',false);
await dort(2500);await salle('bouton');
verifie('après l’appui, le pont est relié',await jusqua(()=>p.locator('#hue :text("est relié")').isVisible(),12000),await p.locator('#hue').innerText());
verifie('ses lampes arrivent, rangées par pièce',await jusqua(async()=>(await p.locator('#lampes .piece').count())===3&&(await p.locator('#lampes .lampe').count())===11),await p.locator('#lampes .piece header span:first-child').allInnerTexts());

console.log('Choisir les lampes');
await p.click('#lampes .piece:has-text("Salon") button:has-text("Tout choisir")');
await p.click('#lampes .piece:has-text("Tuya") button:has-text("Tout choisir")');
verifie('neuf lampes de la fête',await jusqua(async()=>Object.values((await salle('vu')).choix).filter(Boolean).length===9&&(await p.locator('#orbes .orbe').count())===9));
await p.click('#lampes .lampe:has-text("Lampadaire") button:has-text("Repérer")');
verifie('repérer une lampe',await jusqua(async()=>(await salle('vu')).reperes===1));

console.log('Essayer une ambiance');
await p.click('#ambiances button[data-n=prairie]');
verifie('le programme prend les lampes',await jusqua(async()=>{const v=await salle('vu');return v.tenu&&v.scene==='prairie'}),await salle('vu').then(v=>v.sources));
verifie('la scène montre l’ambiance et les couleurs en direct',await jusqua(async()=>/prairie/.test(await p.locator('#sceneTitre').innerText())&&(await p.locator('#orbes .orbe:not(.repos)').count())===9,8000),await p.locator('#sceneTitre').innerText());
await dort(2500);let v=await salle('vu');
verifie('le faux pont reçoit des ordres et n’en refuse aucun',v.ordres>=6&&!v.refus.length,{ordres:v.ordres,refus:v.refus});
verifie('les lampes Tuya ont pris leurs couleurs',v.tuya[0][1]==='music'&&v.tuya[1][1]==='music'&&v.tuya[2][1]==='white',v.tuya);
await cap(p,'3-ambiance');
await p.click('button[data-signe=gagne]');const n0=v.ordres;
verifie('un signe « Gagné ! » part vers les lampes',await jusqua(async()=>(await salle('vu')).ordres>=n0+4,5000));

console.log('Le confort');
await p.check('#calme',{force:true});
verifie('mode calme pris en compte',await jusqua(async()=>(await salle('vu')).reglages.calme===true));
await p.fill('#intensite','40');
verifie('intensité à 40 %',await jusqua(async()=>Math.abs((await salle('vu')).reglages.intensite-.4)<.01));
await p.uncheck('#actif',{force:true});
verifie('interrupteur général coupé : les lampes sont rendues',await jusqua(async()=>{const x=await salle('vu');return!x.tenu&&x.tuya[0][1]==='white'}),await salle('vu').then(x=>x.tuya));
verifie('la scène le dit',await jusqua(async()=>/coupées/.test(await p.locator('#sceneTitre').innerText())));
await p.check('#actif',{force:true});await p.uncheck('#calme',{force:true});await p.fill('#intensite','80');
verifie('rallumé : les lampes reprennent l’essai',await jusqua(async()=>(await salle('vu')).tenu));
{const jeu=await page(fixe,'jeu');await jeu.goto(SITE+'soleil/'+REL);await dort(6000);const x=await salle('vu');
  verifie('l’ambiance lancée à la main passe devant un jeu',x.scene==='prairie'&&Object.keys(x.sources).length===2,[x.scene,x.sources]);await jeu.close();await p.bringToFront();await dort(1500)}
await p.click('#finEssai');
verifie('fin de l’essai : plus aucune demande',await jusqua(async()=>Object.keys((await salle('vu')).sources).length===0));

console.log('Un jeu sur le même PC');
const jeu=await page(fixe,'jeu');await jeu.goto(SITE+'soleil/'+REL);
verifie('1, 2, 3 soleil demande son ambiance tout seul',await jusqua(async()=>{const s=Object.values((await salle('vu')).sources);return s.length===1&&s[0].j==='soleil'&&s[0].g===3&&s[0].n==='prairie'},12000),await salle('vu').then(x=>x.sources));
await p.bringToFront();
verifie('la page des lumières dit qui a demandé',await jusqua(async()=>/1, 2, 3 soleil/.test(await p.locator('#sceneMot').innerText()),8000),await p.locator('#sceneMot').innerText());
await jeu.bringToFront();await jeu.evaluate(()=>LUM.signe('bravo'));
const menu=await page(fixe,'menu');await menu.goto(SITE+'menu.html'+REL+(REL?'&':'?')+'catalogue');
verifie('l’accueil demande une ambiance douce, le jeu reste devant',await jusqua(async()=>{const x=await salle('vu');return Object.values(x.sources).some(s=>s.j==='menu'&&s.g===0)&&x.scene==='prairie'},12000),await salle('vu').then(x=>[x.scene,x.sources]));
await jeu.close();
verifie('jeu fermé : l’accueil prend la suite',await jusqua(async()=>(await salle('vu')).scene==='accueil',25000),await salle('vu').then(x=>[x.scene,x.sources]));
await menu.close();

console.log('Relier un autre écran (le PC portable) par un code');
await p.bringToFront();await p.click('#invite');
const code=await jusqua(async()=>{const t=await p.locator('#leCode').innerText();return/^[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(t)&&t});
verifie('la page affiche un code et un QR code',!!code&&await p.locator('#qr svg').isVisible(),code);
await cap(p,'4-relier-un-ecran',false);
const portable=await b.newContext({viewport:{width:1366,height:768}}),q=await page(portable,'portable');
await q.goto(SITE+'lumieres/'+REL);await q.fill('#code','zzzzz-zzzzz');await q.click('#fCode button');
verifie('un mauvais code est refusé',await jusqua(()=>q.locator('#motCode.souci').isVisible(),30000),await q.locator('#motCode').innerText());
await q.fill('#code',code.toLowerCase().replace('-',' '));await q.click('#fCode button');
verifie('avec le bon code, le portable est relié',await jusqua(()=>q.locator('#vMarche').isVisible(),30000));
verifie('le PC fixe le voit',await jusqua(async()=>/relié/.test(await p.locator('#motLier').innerText())));
const jeu2=await page(portable,'jeu du portable');await jeu2.goto(SITE+'musique/'+REL+'&jeu=lave');
verifie('un jeu lancé sur le portable parle aux lampes',await jusqua(async()=>Object.values((await salle('vu')).sources).some(s=>s.j==='musique?lave'&&s.n==='lave'),12000),await salle('vu').then(x=>x.sources));
await jeu2.close();

console.log('Un téléphone');
const tel=await b.newContext({viewport:{width:390,height:800},deviceScaleFactor:CAP?2:1,isMobile:true,hasTouch:true}),t=await page(tel,'téléphone');
await t.goto(await p.evaluate(()=>LUM.lien()));
verifie('le lien du QR code relie le téléphone',await jusqua(()=>t.locator('#vMarche').isVisible(),15000));
await jusqua(async()=>(await t.locator('#lampes .lampe').count())===11);
verifie('rien ne dépasse de l’écran',await t.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),await t.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]));
await cap(t,'5-telephone');

console.log('Le diagnostic');
await p.bringToFront();await p.locator('#diagOuvre').click();
const dg=await jusqua(async()=>{const v=await p.locator('#diagTexte').inputValue();return /SON JOURNAL/.test(v)&&v},12000)||'';
verifie('la page montre le journal du programme',/lampes prises/.test(dg)&&/premier ordre accepté/.test(dg)&&/relais : /.test(dg),dg.slice(0,300));
verifie('le diagnostic ne contient aucune clé',!dg.includes(cle)&&!/application-key|local_key|"cle"/i.test(dg));
verifie('il tient dans le téléphone',await (async()=>{await t.bringToFront();await t.locator('#diagOuvre').click();await dort(1500);return t.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)})());
await p.bringToFront();

console.log('Le programme s’arrête');
await salle('arret');
verifie('la page le montre aussitôt',await jusqua(()=>p.locator('#vAbsent').isVisible(),6000)&&/introuvable/.test(await p.locator('#pastille').innerText()),await p.locator('#pastille').innerText());
await cap(p,'6-programme-absent',false);
verifie('aucune erreur dans les pages',!err.length,err);
await b.close();console.log('\n'+(rates?rates+' VÉRIFICATION(S) RATÉE(S)':'TOUT EST BON'));process.exit(rates?1:0);
