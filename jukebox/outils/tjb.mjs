/* Le juke-box de bout en bout : un faux Spotify et de vraies pages téléphone. Site sur 8800, relais aedes sur 8899.
   PARTIE=liste|enchaine|soucis|retour   FIGE=1 : lecteur qui ignore les changements d'ordre */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');import {fauxSpotify} from './faux-spotify.mjs';
const B='http://127.0.0.1:8800/jukebox/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),SH='/home/user/shots/jb_',PARTIE=process.env.PARTIE||'liste',FIGE=!!process.env.FIGE;
const CID=[...Array(32)].map(()=>(Math.random()*16|0).toString(16)).join('');
const b=await pw.chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),errs=[];let rates=0;const ok=(n,v,d)=>{console.log(v?'OK  ':'RATE',n,v?'':d??'');if(!v)rates++};
const DR='user-read-playback-state user-modify-playback-state user-read-currently-playing playlist-read-private playlist-modify-private playlist-modify-public';
const suit=(p,n)=>{p.setDefaultTimeout(15000);p.on('pageerror',e=>errs.push(n+' '+e.message+(e.stack||'').slice(0,200)));p.on('console',m=>m.type()==='error'&&!/Failed to load|net::/.test(m.text())&&errs.push(n+' '+m.text()))};
async function ecran(F,{jeton=1,droits=DR,reg}={}){const c=await b.newContext({viewport:{width:1280,height:720}});await c.route(/spotify\.com|scdn\.co/,F.vers);await c.addInitScript(([j,d,r,ci])=>{window.__banc=1;if(!localStorage.getItem('pose')){localStorage.setItem('pose','1');localStorage.setItem('st_cid',ci);if(j)localStorage.setItem('st_tok',JSON.stringify({access:'A',refresh:'R',exp:Date.now()+3600e3,...(d?{droits:d}:{})}));if(r)localStorage.setItem('jb_reg',JSON.stringify(r))}},[jeton,droits,reg||null,CID]);
  const s=await c.newPage();suit(s,'écran');await s.goto(B+RL);await s.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&__ecran.role==='chef');return s}
async function tel(F,code,n,o={}){const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.route(/spotify\.com|scdn\.co/,F.vers);const p=await c.newPage();suit(p,n);await p.goto(B+'m.html'+RL+'#'+code+'-0');if(o.photo)await p.screenshot({path:SH+'t0.png'});await p.fill('#nom',n);await p.click('#go');await p.waitForFunction(()=>__manette.S);return p}
/* ouvre la recherche, tape, ajoute le titre de rang i, puis referme */
const ajoute=async(p,q,i=0)=>{if(!await p.isVisible('#q'))await p.click('#chercher');await p.fill('#q','');await p.waitForFunction(()=>!__manette.resus.length);await p.fill('#q',q);await p.waitForFunction(()=>__manette.resus.length&&!document.querySelector('.r-attend'),null,{timeout:20000});await p.waitForTimeout(300);const id=await p.evaluate(i=>__manette.resus[i].id,i),c=p.locator('#resultats .titre').filter({has:p.locator('button')}),n=await c.evaluateAll((L,id)=>L.findIndex(d=>d._x.id===id&&!!d.querySelector('button.plus')),id);let r='pris';
  if(n>=0){await p.evaluate(()=>document.getElementById('dit').hidden=true);await c.nth(n).locator('button.plus').click();await p.waitForFunction(()=>!document.getElementById('dit').hidden);r=await p.textContent('#dit')}await p.evaluate(()=>__manette.REC.ferme());await p.waitForSelector('#recherche',{state:'hidden'});return r};
const etat=s=>s.evaluate(()=>({ph:__ecran.JUKE.ph,cour:__ecran.JUKE.encours()?.ti,suite:__ecran.JUKE.suite().map(i=>i.ti),qui:__ecran.JUKE.suite().map(i=>i.p.n).join(),panne:__ecran.JUKE.panne}));
const noms=(F,id='PL1')=>(F.PL.get(id)?.L||[]).map(u=>F.CAT.find(t=>t.uri===u).name),dort=ms=>new Promise(f=>setTimeout(f,ms));
const lu=F=>F.CAT.find(t=>t.uri===F.P?.u)?.name;

if(PARTIE==='liste'){const F=fauxSpotify({duree:200,fige:FIGE});
  /* accord d'avant le juke-box : il manque les droits */
  const v=await ecran(F,{droits:''});ok('droits manquants : fiche ouverte',await v.evaluate(()=>document.getElementById('fiche').open&&document.getElementById('spBtn').textContent==='Autoriser la playlist'));
  await v.route(/accounts\.spotify\.com\/authorize/,r=>r.fulfill({body:'accord'}));await v.click('#spBtn');await v.waitForURL(/accounts\.spotify\.com/);const u=new URL(v.url());ok('droits demandés',/playlist-modify-private/.test(u.searchParams.get('scope'))&&u.searchParams.get('state')==='jukebox'&&/\/statues\/$/.test(u.searchParams.get('redirect_uri')));
  await v.goto('http://127.0.0.1:8800/statues/?code=C&state=jukebox');await v.waitForURL(/\/jukebox\//);await v.waitForFunction(()=>window.__ecran&&__ecran.role==='chef');ok('retour de l’accord : prêt',await v.evaluate(()=>__ecran.JUKE.droits&&!document.getElementById('fiche').open));await v.context().close();
  const s=await ecran(F),code=await s.evaluate(()=>__ecran.code),L=await tel(F,code,'Léa',{photo:1}),T=await tel(F,code,'Tom'),I=await tel(F,code,'Inès');
  ok('vide',(await etat(s)).ph==='vide');console.log('  ',await ajoute(L,'dancing queen'));ok('compte à rebours',(await etat(s)).ph==='depart');console.log('  ',await ajoute(L,'billie jean'),'|',await ajoute(L,'daft punk'));
  const t=await ajoute(L,'stromae');ok('limite de 3',/déjà 3 chansons/.test(t),t);console.log('  ',await ajoute(T,'voyage'),'|',await ajoute(I,'september'));
  const d=await ajoute(T,'billie');ok('doublon = pris ou cœur',d==='pris'||/Déjà proposée/.test(d),d);
  await s.waitForFunction(()=>__ecran.JUKE.ph==='joue',null,{timeout:20000});let e=await etat(s);ok('chacun son tour',e.cour==='Dancing Queen'&&e.qui==='Tom,Inès,Léa,Léa',JSON.stringify(e));
  await dort(3500);ok('playlist Spotify dans le même ordre',noms(F).join()===[e.cour,...e.suite].join(),noms(F).join());ok('playlist privée, au bon nom',F.PL.get('PL1').public===false&&/^Juke-box du \d+ décembre 2026$/.test(F.PL.get('PL1').name),JSON.stringify(F.PL.get('PL1')));ok('lue comme playlist',F.P.ctx==='PL1'&&lu(F)==='Dancing Queen');
  /* les cœurs font remonter une chanson */
  const c=async(p,ti)=>{await p.locator('#file .titre',{hasText:ti}).locator('button.c').click()};await c(T,'One More Time');await c(I,'One More Time');await c(I,'Voyage');await dort(5000);e=await etat(s);ok('cœurs : One More Time remonte',e.suite.join()==='Voyage voyage,One More Time,September,Billie Jean',e.suite.join());ok('ordre recopié dans Spotify',noms(F).join()===[e.cour,...e.suite].join(),noms(F).join());
  await T.screenshot({path:SH+'t2.png',fullPage:true});
  /* l'hôte ajoute et retire dans Spotify */
  F.PL.get('PL1').L.push(F.CAT[9].uri);F.PL.get('PL1').L=F.PL.get('PL1').L.filter(u=>u!==F.CAT[1].uri);F.PL.get('PL1').v+=5;await s.evaluate(()=>__ecran.JUKE.relit());await dort(3500);e=await etat(s);ok('retouches de l’hôte reprises',!e.suite.includes('Billie Jean')&&e.suite.some(x=>/Magic/.test(x)),e.suite.join());ok('toujours en accord',noms(F).join()===[e.cour,...e.suite].join(),noms(F).join());
  /* retirer sa chanson */
  await I.locator('#mes .titre button').first().click();await dort(3000);ok('retrait',!(await etat(s)).suite.includes('September')&&!noms(F).includes('September'));
  /* vote : 3 présents, il en faut 2 */
  await T.click('#passe');await I.waitForFunction(()=>__manette.S.pa[0]===1);ok('un seul vote ne suffit pas',lu(F)==='Dancing Queen');await I.screenshot({path:SH+'t3.png'});await I.click('#passe');await dort(2500);e=await etat(s);ok('vote : chanson suivante',lu(F)==='Voyage voyage'&&e.cour==='Voyage voyage',lu(F)+' '+JSON.stringify(e));
  await T.click('#passe');await dort(2500);if((await etat(s)).cour==='Voyage voyage'){await dort(3000);await T.click('#passe')}await dort(2500);e=await etat(s);ok('Tom passe sa propre chanson',e.cour==='One More Time'&&lu(F)==='One More Time',JSON.stringify(e));
  /* pause puis relance depuis un téléphone */
  await s.evaluate(()=>SPOT.pause());await dort(7500);ok('pause vue',(await etat(s)).ph==='pause');await L.waitForSelector('#relance:visible');await L.click('#relance');await dort(2500);ok('relancée par un invité',F.P.joue&&(await etat(s)).ph==='joue');
  /* lien Spotify collé, recherche partagée */
  const n0=F.J.filter(x=>/search/.test(x)).length;await ajoute(I,'queen');await ajoute(L,'queen');ok('même recherche, un seul appel',F.J.filter(x=>/search/.test(x)).length===n0+1);const li=await ajoute(I,'https://open.spotify.com/intl-fr/track/'+F.CAT[13].id+'?si=x');ok('lien Spotify collé',/Ajoutée/.test(li),li);
  await s.evaluate(()=>__ecran.JUKE.regle('garde',1));await dort(1800);ok('playlist partagée',F.PL.get('PL1').public===true&&await L.isVisible('#lien'));
  /* page rechargée : tout est là, sans nouvelle playlist */
  const av=await etat(s);await dort(2500);await s.reload();await s.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&__ecran.role==='chef');await dort(3500);e=await etat(s);ok('page rechargée',e.cour===av.cour&&e.suite.join()===av.suite.join()&&F.PL.size===1&&e.ph==='joue',JSON.stringify([av,e]))}

if(PARTIE==='enchaine'){const F=fauxSpotify({duree:15,fige:FIGE,auto:!process.env.SANSAUTO}),s=await ecran(F),code=await s.evaluate(()=>__ecran.code),A=await tel(F,code,'Léa'),C=await tel(F,code,'Tom');
  await ajoute(A,'dancing queen');await ajoute(A,'billie jean');await s.evaluate(()=>__ecran.JUKE.demarre());await dort(4000);await ajoute(C,'voyage');const vu=[];const fin=Date.now()+52000;
  while(Date.now()<fin){const x=lu(F);if(vu[vu.length-1]!==x)vu.push(x);if(vu.length===3&&!F.tard){F.tard=1}await dort(150)}
  const joue=F.J.filter(x=>/^joue/.test(x)).map(x=>x.slice(5));console.log('  entendu :',vu.join(' > '),'| ordres :',joue.join(' > '));ok('Voyage passe avant la 2e de Léa',vu.slice(0,3).join()==='Dancing Queen,Voyage voyage,Billie Jean',vu.join());ok('liste épuisée',(await etat(s)).suite.length===0);
  /* une chanson arrive après la fin */
  await ajoute(C,'gala');const t0=Date.now();while(Date.now()-t0<32000&&lu(F)!=='Freed from Desire')await dort(200);ok('elle repart toute seule',lu(F)==='Freed from Desire'&&F.P.joue,lu(F));await dort(3000);const e=await etat(s);ok('en cours à l’écran',e.cour==='Freed from Desire'&&e.ph==='joue',JSON.stringify(e))}

if(PARTIE==='soucis'){const F=fauxSpotify({duree:60});F.refusPl=true;F.sansAppareil=true;const s=await ecran(F),code=await s.evaluate(()=>__ecran.code),A=await tel(F,code,'Léa');
  await ajoute(A,'dancing queen');await ajoute(A,'gala');await s.evaluate(()=>__ecran.JUKE.demarre());await dort(9000);let e=await etat(s);ok('aucun Spotify ouvert : dit',e.panne==='aucun'&&F.P===null,JSON.stringify(e));F.sansAppareil=false;const t0=Date.now();while(!F.P&&Date.now()-t0<20000)await dort(300);await dort(2500);e=await etat(s);ok('part dès que Spotify est ouvert, même sans playlist',e.ph==='joue'&&e.cour==='Dancing Queen'&&!F.P.ctx,JSON.stringify(e));ok('refus signalé',await s.evaluate(()=>__ecran.JUKE.souci==='refus'));
  F.lim=1;await s.evaluate(()=>SPOT.api('GET','/me/player'));const r=await A.evaluate(()=>1)&&await ajoute(A,'indochine september');ok('quota : la recherche se reprend seule',/Ajoutée/.test(r),r);
  F.refusPl=false;await s.evaluate(()=>__ecran.JUKE.synchro());await dort(2500);ok('playlist créée dès que Spotify accepte',F.PL.size===1&&noms(F).length===3,noms(F).join());F.PL.clear();await ajoute(A,'stromae');await dort(6000);ok('playlist effacée : refaite',F.PL.size===1&&[...F.PL.values()][0].L.length>=3,JSON.stringify([...F.PL.values()]));
  /* un téléphone malveillant */
  await A.evaluate(()=>{for(const m of[{t:'ajoute',i:'../me'},{t:'ajoute',i:'x'.repeat(22)},{t:'retire',s:'a'},{t:'coeur'},{t:'__proto__'},{t:'cherche',q:'<img src=x onerror=alert(1)>'}])window.__p=m});ok('rien cassé',(await etat(s)).ph==='joue')}
console.log(PARTIE,rates?rates+' RATES':'tout est bon','| erreurs',errs.length?errs:'aucune');await b.close();process.exit(rates||errs.length?1:0);
