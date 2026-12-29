/* Geogame s'ouvre sur le démarrage guidé, sans jamais barrer la route du catalogue.  Mêmes serveurs que banc.mjs.   node ouverture.mjs */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',RL='relais='+encodeURIComponent('ws://127.0.0.1:8899'),M=B+'menu.html?'+RL;
const b=await chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});let rates=0,n=0;
const ok=(c,t)=>{n++;if(!c)rates++;console.log(c?'  ok':'RATE',t)},va=(p,re,ms=15000)=>p.waitForURL(re,{timeout:ms}).then(()=>true,()=>false);
const neuf=async o=>{const c=await b.newContext(o||{viewport:{width:1920,height:1080}});c.on('page',p=>p.on('pageerror',e=>{rates++;console.log('ERREUR',String(e).slice(0,200))}));return c};
const DEM=/\/demarrer\/(\?|$)/,CAT=/\/menu\.html/,ENS=r=>new RegExp('/ensemble/\\?r='+r);
const c=await neuf(),p=await c.newPage();await p.goto(M);ok(await va(p,DEM)&&await p.isVisible('#question'),'Geogame ouvert pour la première fois demande quel écran c’est');
await p.click('text=Je veux seulement le catalogue');ok(await va(p,CAT)&&await p.isVisible('#cherche'),'« seulement le catalogue » montre les jeux');
await p.reload();await p.waitForTimeout(1200);ok(CAT.test(p.url()),'recharger le catalogue y reste');
await p.goto(B+'mentions.html');await p.evaluate(()=>{const a=document.createElement('a');a.href='menu.html';a.id='zz';a.textContent='x';document.body.append(a);sessionStorage.clear()});await p.click('#zz');await p.waitForTimeout(1200);ok(CAT.test(p.url()),'revenir d’une page de Geogame mène au catalogue');
await p.click('#ouvreMes');await p.click('#dMes a[href="demarrer/"]');ok(await va(p,DEM),'« Mes écrans » mène au démarrage guidé');
/* un écran relié : il reprend son rôle, et retient celui que donne la télécommande */
const d=await neuf();await d.addInitScript(()=>{if(location.protocol==='about:')return;if(!localStorage.geogame_poste){localStorage.geogame_soiree=JSON.stringify({code:'ABCD',k:'abcdefghjkmn',g:'nmkjhgfedcba'});localStorage.geogame_poste=JSON.stringify({r:'tele',lie:'ABCD',d:'x'})}});
const q=await d.newPage();await q.goto(M);ok(await va(q,ENS('tele')),'un écran relié : ouvrir Geogame suffit, il devient la télé');await q.waitForFunction(()=>window.__ensemble&&__ensemble.pret,null,{timeout:30000});
await q.evaluate(()=>__ensemble.ici({c:'role',r:'sol'}));ok(await q.evaluate(()=>JSON.parse(localStorage.geogame_poste).r==='sol'),'un rôle donné par la télécommande est retenu');
const q2=await d.newPage();await q2.goto(M);ok(await va(q2,ENS('sol')),'et repris à l’ouverture suivante');
const q3=await d.newPage();await q3.goto(M);await va(q3,DEM);await q3.click('#pret >> text=Catalogue des jeux');ok(await va(q3,CAT),'depuis « c’est prêt », le catalogue reste à un clic');
await q3.waitForTimeout(1000);ok(CAT.test(q3.url()),'et il ne repart pas tout seul');
/* le téléphone */
const t=await neuf({...devices['Galaxy S9+']});await t.addInitScript(()=>{if(location.protocol==='about:')return;localStorage.geogame_poste=JSON.stringify({r:'tel',d:'y'})});const s=await t.newPage();await s.goto(M);await va(s,DEM);ok(await s.isVisible('#maison'),'sur le téléphone : « Ma maison »');
ok(await s.evaluate(()=>{const v=document.documentElement;return v.scrollWidth<=v.clientWidth}),'rien ne déborde sur le téléphone');await s.click('#maison >> text=Catalogue des jeux');ok(await va(s,CAT),'et le catalogue');
console.log(rates?`${rates} raté(s) sur ${n}`:`Tout passe : ${n} contrôles`);await b.close();process.exit(rates?1:0);
