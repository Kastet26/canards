/* Les écrans se mettent à jour tout seuls (ensemble/maj.js), et une alerte sonne même si l'écran du salon est resté sur une ancienne version.
   Site sur 8800 (npx http-server -p 8800 -c-1), relais local sur 8899 (cachee/outils/broker.mjs). Deux minutes environ.
     node tmaj.mjs            CAP=dossier : captures en plus
   « Le site change » : le banc sert un fichier avec une ligne de plus (ensemble/alertes.js pour les écrans, ensemble/tele.js pour la télécommande).
   « Un écran d'avant maj.js » : on lui refuse maj.js et les fichiers des alertes, comme une page ouverte avant leur mise en ligne. */
import {createRequire} from 'module';import {fauxSpotify} from '../../jukebox/outils/faux-spotify.mjs';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',REL='ws://127.0.0.1:8899',RL='relais='+encodeURIComponent(REL),CAP=process.env.CAP?process.env.CAP.replace(/\/?$/,'/'):'';
const b=await chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
let rates=0;const ok=(c,t)=>{if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)},dort=ms=>new Promise(f=>setTimeout(f,ms));
const suit=(p,n)=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',n,String(e).slice(0,300))});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|404|spotify|Failed to load|WebSocket|AudioContext/i.test(m.text())){rates++;console.log('console',n,m.text().slice(0,200))}})};
const attend=(p,f,t,arg,ms=15000)=>p.waitForFunction(f,arg,{timeout:ms}).then(()=>ok(true,t),()=>ok(false,t));
const cap=async(p,n)=>{if(CAP)await p.screenshot({path:CAP+n+'.jpg',type:'jpeg',quality:82})};
const Fx=fauxSpotify({duree:200});let soiree='';
/* le site, vu par chaque appareil : vieux (sans maj.js ni alertes), ou changé (une ligne de plus dans un fichier) */
const site={vieux:new Set(),change:new Set()};
const ecran=async(nom,w,h,r,spotify)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();suit(p,nom);p.charges=0;p.on('load',()=>p.charges++);
  if(soiree)await c.addInitScript(v=>{try{if(!localStorage.getItem('geogame_soiree'))localStorage.setItem('geogame_soiree',v)}catch(e){}},soiree);
  if(spotify){await c.route(/spotify\.com|scdn\.co/,Fx.vers);await c.addInitScript(()=>{try{localStorage.setItem('st_cid','0123456789abcdef0123456789abcdef');localStorage.setItem('st_tok',JSON.stringify({access:'A',refresh:'R',exp:Date.now()+3600e3,droits:'playlist-modify-private'}))}catch(e){}})}
  await c.route(/\/(lib\/alertes|ensemble\/(alertes|alertes-tele|maj|tele))\.js/,async rt=>{const u=new URL(rt.request().url()).pathname;
    if(site.vieux.has(nom)&&!/\/tele\.js$/.test(u))return rt.abort();
    if(site.change.has(u)){const rep=await rt.fetch();return rt.fulfill({response:rep,body:(await rep.text())+'\n/* nouvelle version */\n'})}return rt.continue()});
  await p.goto(B+'ensemble/?r='+r+'&calme&'+RL);await p.waitForFunction(()=>window.ENSEMBLE&&ENSEMBLE.pret,null,{timeout:30000});return p};
const espionne=p=>p.evaluate(()=>{if(window.__sons||!window.ALERTES)return;window.__sons=[];const S=ALERTES.outils.SONS;for(const k in S){const f=S[k];S[k]=(...a)=>{__sons.push(k);return f(...a)}}});
const tel=async nom=>{const c=await b.newContext({...devices['Galaxy S9+'],hasTouch:true}),p=await c.newPage();suit(p,nom);p.charges=0;p.on('load',()=>p.charges++);
  await c.route(/\/ensemble\/tele\.js/,async rt=>{if(site.change.has('/ensemble/tele.js')){const rep=await rt.fetch();return rt.fulfill({response:rep,body:(await rep.text())+'\n/* nouvelle version */\n'})}return rt.continue()});return p};
const cadre=(p,d)=>p.frames().find(f=>f!==p.mainFrame()&&f.url().split('?')[0].endsWith('/'+d));
const etatDe=(p,k)=>p.evaluate(k=>__ensemble.etat()[k],k);

/* ---------- 1. l'installation de Geoffrey : l'écran du salon ouvert avant la mise en ligne, la télé et la télécommande ouvertes après ---------- */
console.log('— un écran du salon resté sur l’ancienne version, de la musique dessus');
site.vieux.add('pc');
const pc=await ecran('pc',1720,720,'salon',true);soiree=await pc.evaluate(()=>localStorage.getItem('geogame_soiree'));
ok(!(await pc.evaluate(()=>!!window.ALERTES||!!window.__maj)),'l’écran du salon n’a ni les alertes ni la mise à jour (ancienne version)');
const jb=cadre(pc,'jukebox/');await jb.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.relaisOk>=0,null,{timeout:30000});
await jb.evaluate(([t,q])=>{__ecran.JUKE.ajoute(t,q);__ecran.JUKE.demarre()},[{id:Fx.CAT[0].id,ti:Fx.CAT[0].name,ar:Fx.CAT[0].artists.map(a=>a.name).join(', '),im:Fx.CAT[0].album.images[0].url.split('/').pop(),mi:Fx.CAT[0].album.images[2].url.split('/').pop(),d:200,x:0},{id:'inv0',n:'Léa',c:0}]);
await jb.waitForFunction(()=>__ecran.JUKE.ph==='joue',null,{timeout:15000});
const tv=await ecran('tv',1280,720,'tele');await tv.evaluate(()=>ENSEMBLE.audio());await espionne(tv);
await attend(tv,()=>ENSEMBLE.autres.filter(e=>e.r).length===1,'la télé voit l’écran du salon');
const lienTele=await pc.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0));
const hote=await tel('hote');await hote.goto(lienTele);await hote.waitForSelector('.ecran',{timeout:15000});
await attend(hote,()=>{const s=document.querySelector('#sMaj');return s&&!s.hidden&&/Écran du salon/.test(s.textContent)},'la télécommande signale que l’écran du salon n’a pas la dernière version');
ok(!(await hote.evaluate(()=>/Télé/.test(document.querySelector('#sMaj').textContent))),'elle ne dit rien de la télé, qui est à jour');
await dort(7000);ok(pc.charges===1,'tant que la musique joue dessus, la télécommande ne recharge pas l’écran du salon toute seule');
ok(await hote.evaluate(()=>/à toi de choisir le moment/.test(document.querySelector('#sMaj').textContent)),'elle explique pourquoi et laisse le bouton');
await cap(hote,'maj-tele-retard');
await hote.waitForSelector('#bAlerte',{timeout:15000});await hote.click('#bAlerte');await hote.click('#alListe button:has-text("lave")');
await attend(hote,()=>/Attention, pas à jour : Écran du salon/.test(document.querySelector('#dit').textContent),'au lancement d’une alerte, la télécommande prévient que cet écran ne la montrera pas');
await attend(tv,()=>!!document.querySelector('#alerte'),'l’alerte passe sur la télé');
await attend(tv,()=>__sons.includes('sirene'),'et c’est la télé qui sonne, puisque l’écran du salon ne peut pas',null,9000);
ok(await tv.evaluate(()=>__alertes.chef()),'la télé se sait chef pour les alertes');
await hote.click('button:has-text("Arrêter l’alerte")');await attend(tv,()=>!document.querySelector('#alerte'),'l’alerte est arrêtée');

console.log('— « Mettre à jour maintenant »');
site.vieux.delete('pc');
await hote.click('#sMaj button:has-text("Mettre à jour maintenant")');
await attend(pc,()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.__maj&&window.__alertes,'la page de l’écran du salon se recharge et reçoit la nouvelle version');
ok(pc.charges===2,'une seule recharge');
await attend(hote,()=>document.querySelector('#sMaj').hidden,'la télécommande ne signale plus rien');
await attend(pc,()=>__alertes.chef(),'l’écran du salon redevient chef pour les alertes');
let jb2=null;for(let i=0;i<40&&!jb2;i++){jb2=cadre(pc,'jukebox/');if(!jb2)await dort(500)}await jb2.waitForFunction(()=>window.__ecran&&__ecran.JUKE&&__ecran.role==='chef',null,{timeout:30000});
if(await jb2.evaluate(()=>__ecran.JUKE.ph!=='joue'))await jb2.evaluate(()=>document.getElementById('bPause').click()).catch(()=>{});
await jb2.waitForFunction(()=>__ecran.JUKE.ph==='joue',null,{timeout:15000}).then(()=>ok(true,'après la recharge, le juke-box de l’écran du salon joue toujours'),()=>ok(false,'après la recharge, le juke-box de l’écran du salon joue toujours'));await pc.evaluate(()=>ENSEMBLE.audio());await espionne(pc);await tv.evaluate(()=>{__sons.length=0});
await hote.click('#bAlerte');await hote.click('#alListe button:has-text("lave")');
await attend(pc,()=>!!document.querySelector('#alerte'),'une alerte passe maintenant sur l’écran du salon');await attend(tv,()=>!!document.querySelector('#alerte'),'et sur la télé');
await attend(pc,()=>__sons.includes('sirene'),'la sirène sort de l’écran du salon',null,9000);ok(!(await tv.evaluate(()=>__sons)).length,'et la télé se tait');
await cap(pc,'maj-salon-alerte');
await hote.click('button:has-text("Arrêter l’alerte")');await attend(pc,()=>!document.querySelector('#alerte'),'alerte arrêtée');

/* ---------- 2. le site change pendant que les écrans sont ouverts ---------- */
console.log('— le site change, les écrans sont à jour de la version d’avant');
await dort(16000);
ok(await pc.evaluate(()=>__maj.vu.size>30)&&await tv.evaluate(()=>__maj.vu.size>8),'chaque écran a noté ce qu’il fait tourner : '+(await pc.evaluate(()=>__maj.vu.size))+' fichiers au salon (avec ses trois applis), '+(await tv.evaluate(()=>__maj.vu.size))+' sur la télé');
ok(!(await pc.evaluate(()=>__maj.verifie()))&&!(await tv.evaluate(()=>__maj.verifie())),'rien n’a changé : une vérification ne trouve rien');
ok(await etatDe(pc,'ve')===1&&await etatDe(pc,'maj')===0,'l’état dit « à jour »');
site.change.add('/ensemble/alertes.js');
/* la télé n'a rien d'en cours : elle se recharge seule. Le salon joue de la musique : il attend. */
const chTv=tv.charges,chPc=pc.charges;
ok(await tv.evaluate(()=>__maj.verifie()),'la télé voit que le site a changé');
await attend(tv,()=>!!document.querySelector('#majNote'),'elle l’annonce : « Mise à jour de cet écran… »',null,9000);await cap(tv,'maj-note');
await dort(2500);await attend(tv,()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.__maj&&!__maj.retard,'elle se recharge toute seule et repart à jour');
ok(tv.charges===chTv+1,'une seule recharge');ok(await tv.evaluate(()=>new URL(location.href).searchParams.get('r'))==='tele','elle garde son rôle');
/* la télé rechargée invite l'écran du salon à se vérifier */
await attend(pc,()=>__maj.retard,'prévenu par la télé qui vient d’arriver, l’écran du salon se sait en retard',null,30000);
ok(await etatDe(pc,'maj')===1,'il le dit dans son état');
await attend(hote,()=>{const s=document.querySelector('#sMaj');return!s.hidden&&/Écran du salon/.test(s.textContent)&&/tout seul dès qu’il sera au calme/.test(s.textContent)},'la télécommande l’affiche : il se mettra à jour dès qu’il sera au calme');
await dort(8000);ok(pc.charges===chPc,'tant que la musique joue, il ne se recharge pas');
await jb2.evaluate(()=>document.getElementById('bPause').click());await jb2.waitForFunction(()=>__ecran.JUKE.ph==='pause',null,{timeout:10000}).catch(()=>{});
await attend(pc,()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.__maj&&!__maj.retard&&performance.now()<20000,'musique en pause : il se recharge et repart à jour',null,30000);
ok(pc.charges===chPc+1,'une seule recharge');
await attend(hote,()=>document.querySelector('#sMaj').hidden,'la télécommande ne signale plus rien');
await dort(12000);ok(pc.charges===chPc+1&&tv.charges===chTv+1,'ensuite plus personne ne se recharge');
ok(!(await pc.evaluate(()=>__maj.verifie()))&&!(await tv.evaluate(()=>__maj.verifie())),'et une nouvelle vérification ne trouve rien');

/* ---------- 3. un écran en retard pendant une alerte, puis la télécommande elle-même ---------- */
console.log('— pas de recharge pendant une alerte');
await pc.evaluate(()=>__alertes.lance('lave'));await attend(tv,()=>!!document.querySelector('#alerte'),'une alerte est en cours');
site.change.add('/lib/alertes.js');ok(await tv.evaluate(()=>__maj.verifie()),'la télé voit un nouveau changement');
const ch2=tv.charges;await dort(8000);ok(tv.charges===ch2&&await tv.evaluate(()=>!!document.querySelector('#alerte')),'elle ne se recharge pas pendant l’alerte');
await pc.evaluate(()=>__alertes.coupe());await attend(tv,()=>!document.querySelector('#alerte'),'l’alerte est finie');
await dort(8000);ok(tv.charges===ch2,'pas deux recharges automatiques en moins de trois minutes');
await tv.evaluate(()=>sessionStorage.removeItem('maj_t'));
await attend(tv,()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.__maj&&!__maj.retard&&performance.now()<20000,'ce délai passé (le banc l’efface), elle se recharge',null,25000);
console.log('— un écran d’avant maj.js, au calme');
site.vieux.add('sol');const sol=await ecran('sol',1280,800,'sol');site.vieux.delete('sol');
await attend(sol,()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.__maj,'rien ne joue dessus : la télécommande le recharge d’elle-même, il reçoit la nouvelle version',null,30000);
ok(sol.charges===2,'une seule recharge');
console.log('— la télécommande');
const chH=hote.charges;ok(!(await hote.evaluate(()=>__maj.verifie().then(()=>__maj.retard))),'la télécommande est à jour');
site.change.add('/ensemble/tele.js');await hote.evaluate(()=>__maj.verifie());
await attend(hote,()=>window.__maj&&!__maj.retard&&performance.now()<15000&&!!document.querySelector('.ecran'),'le site change : elle se recharge seule et retrouve les écrans',null,25000);
ok(hote.charges===chH+1,'une seule recharge');
await b.close();console.log(rates?rates+' contrôle(s) raté(s)':'Tout est bon.');process.exit(rates?1:0);
