/* Une soirée entière des Oscars, avec de vraies pages : l'écran, un écran qui recopie et six téléphones.
   Site servi sur le port 8800, relais MQTT local en websocket sur le port 8899 (voir LISEZMOI.md).
   CAP=dossier garde des captures de chaque moment ; VW, VH la taille de l'écran ; ECH l'échelle des captures. */
import {createRequire} from 'module';import fs from 'fs';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const V=process.env,B='http://127.0.0.1:8800/oscars/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=V.CAP||'',W=+(V.VW||1280),H=+(V.VH||800),ECH=+(V.ECH||1);
if(CAP)fs.mkdirSync(CAP,{recursive:true});
let nb=0,rate=0;const ok=(c,t)=>{nb++;if(!c){rate++;console.log('RATÉ :',t)}},dort=s=>new Promise(r=>setTimeout(r,s*1000));
const b=await pw.chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const ecoute=(p,n)=>{p.on('response',r=>r.status()>=400&&console.log(r.status(),r.url()));p.on('pageerror',e=>{rate++;console.log('ERREUR',n,e.message,(e.stack||'').split('\n')[1]||'')});p.on('console',m=>m.type()==='error'&&!/GL Driver/.test(m.text())&&console.log(n,m.text().slice(0,300)))};
const photo=async(p,n)=>{if(CAP)await p.screenshot({path:CAP+'/'+n+'.jpg',type:'jpeg',quality:88})};
/* l'écran qui tient les urnes */
const ce=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:ECH}),s=await ce.newPage();ecoute(s,'écran');
await s.goto(B+RL);await s.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.adresse);await s.mouse.click(5,5);
const adr=await s.evaluate(()=>__ecran.adresse),E=()=>s.evaluate(()=>__ecran.E),ordre=o=>s.evaluate(o=>__ecran.ordre(o),o);
await dort(1.5);await photo(s,'e01-accueil-vide');
/* six téléphones */
const NOMS=[['Léa',0],['Tom',2],['Inès',4],['Hugo',3],['Mamie Jo',6],['Karim',8]],T=[];
for(const[n,c]of NOMS){const x=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:CAP?2:1}),p=await x.newPage();ecoute(p,n);await p.goto(adr);await p.fill('#nom',n);await p.click('#couleurs button:nth-child('+(c+1)+')');
  if(n==='Léa')await photo(p,'t01-accueil');await p.click('#go');T.push(p)}
const tel=n=>T[NOMS.findIndex(x=>x[0]===n)];
await s.waitForFunction(()=>__ecran.E.n===6);ok(1,'six jurés');
for(const p of T)await p.waitForFunction(()=>document.querySelectorAll('#cats .cat').length===3&&__manette.L.g.length===6);
await photo(tel('Léa'),'t02-urnes');
const L=await s.evaluate(()=>__ecran.L),titre=k=>L.c.find(c=>c[0]===k)[1],[ka,kb,kc]=L.c.map(c=>c[0]);
async function vote(qui,k,pour,cap){const p=tel(qui),t=typeof k==='string'?k:titre(k);await p.locator('#cats .cat',{has:p.locator('h3',{hasText:t})}).click();await p.waitForSelector('#fVote[open]');
  if(cap){await dort(.4);await photo(p,cap)}await p.locator('#noms button',{hasText:pour}).click();await p.waitForFunction(()=>!document.getElementById('fVote').open,null,{timeout:8000})}
/* le secret : aucun vote ne doit se lire dans ce que l'écran diffuse */
await vote('Léa',ka,'Tom','t03-choisir');for(const q of['Inès','Hugo','Karim'])await vote(q,ka,'Tom');await vote('Tom',ka,'Léa');await vote('Mamie Jo',ka,'Léa');
for(const q of['Tom','Hugo','Inès'])await vote(q,kb,'Léa');for(const q of['Léa','Mamie Jo','Karim'])await vote(q,kb,'Inès');
await vote('Léa',kc,'Karim');await vote('Tom',kc,'Karim');await vote('Karim',kc,'Hugo');
let e=await E();ok(e.nv===15,'quinze voix, lu '+e.nv);ok(!/"g"|"nom"|"tete"/.test(JSON.stringify(e)),'état sans nom de nommé');
ok(e.c.find(c=>c[0]===kb)[3]==='egal','tension égalité');
/* on ne vote pas pour soi : son prénom n'est pas dans la liste */
await tel('Tom').locator('#cats .cat').first().click();ok(await tel('Tom').locator('#noms button',{hasText:'Tom'}).count()===0,'Tom absent de sa liste');
/* quelqu'un sans téléphone */
await tel('Tom').fill('#iAjoute','Papi Jean');await tel('Tom').click('#fAjoute button');await tel('Tom').waitForFunction(()=>__manette.L.g.length===7);await tel('Tom').click('#fVote [data-ferme]');
/* changer d'avis, retirer son vote */
await vote('Mamie Jo',ka,'Papi Jean');ok((await tel('Mamie Jo').evaluate(()=>__manette.B))[ka].startsWith('x'),'vote changé pour Papi Jean');await vote('Mamie Jo',ka,'Léa');
/* une catégorie proposée */
const k=tel('Karim');await k.click('#proposer');await k.fill('#iTi','Meilleur imitateur de tonton');await k.fill('#iDe','celui qui fait le mieux la voix de tonton Gérard');await dort(.4);await photo(k,'t04-proposer');await k.click('#fProposer button');
await s.waitForFunction(()=>__ecran.E.c.length===4);await dort(1.9);await photo(s,'e02-nouvelle-categorie');
for(const p of T)await p.waitForFunction(()=>document.querySelectorAll('#cats .cat').length===4);
await vote('Léa','Meilleur imitateur','Hugo');await vote('Inès','Meilleur imitateur','Hugo');await vote('Tom','Meilleur imitateur','Papi Jean');
await photo(tel('Léa'),'t05-urnes-votees');
/* les affiches de la soirée */
for(const n of['e03-affiche','e04-affiche','e05-affiche','e06-affiche','e07-affiche']){await s.evaluate(()=>__ecran.passe());await dort(1.6);await photo(s,n)}
/* un écran qui recopie */
const c2=await b.newContext({viewport:{width:960,height:540}}),s2=await c2.newPage();ecoute(s2,'copie');const code=await s.evaluate(()=>__ecran.code),lien=await s.evaluate(()=>APPLIS.lien());
await s2.goto(B+RL+'#suit='+code+'&'+lien);await s2.waitForFunction(()=>window.__ecran&&__ecran.role==='copie'&&__ecran.E&&__ecran.L.c.length===4,null,{timeout:15000});ok(1,'copie branchée');await dort(1.2);await photo(s2,'c01-copie');
ok(await s.evaluate(()=>__ecran.role)==='chef','le premier écran garde les urnes');
/* l'appel, lancé depuis l'écran qui recopie */
await s2.evaluate(()=>__ecran.ordre('appel'));await s.waitForFunction(()=>__ecran.E.ph==='appel');ok((await ordre('lance')).err==='vite','un double appui ne lance pas la cérémonie');await dort(1.5);await photo(s,'e08-appel');await tel('Léa').waitForSelector('#appel:not([hidden])');await photo(tel('Léa'),'t06-appel');
await vote('Hugo',kc,'Karim');ok((await E()).nv===19,'on vote encore pendant l’appel');
/* la cérémonie */
await dort(4);await ordre('lance');await s.waitForFunction(()=>__ecran.E.ph==='ceremonie');await dort(2.2);await photo(s,'e09-ouverture');await photo(tel('Léa'),'t07-ouverture');
e=await E();ok(e.cer.np===5,'cinq prix avec le grand prix, lu '+e.cer.np);
const vus=[];let gagnants={};
for(let garde=0;garde<60;garde++){await ordre('suite');await dort(.25);e=await E();if(e.ph!=='ceremonie')break;const c=e.cer,cle=c.i+'-'+c.e;
  if(c.e==='titre'){await dort(1.3);if(c.i===0){await photo(s,'e10-titre');await photo(tel('Léa'),'t08-titre')}if(c.p.gp)await photo(s,'e17-grand-prix')}
  if(c.e==='nommes'){ok(c.p.nom.length>=1&&!c.p.g,'nommés sans gagnant');await dort(c.i===0?4.5:.3);if(c.i===0){await photo(s,'e11-nommes');await photo(tel('Léa'),'t09-nommes')}}
  if(c.e==='egalite'){await dort(1.4);await photo(s,'e12-egalite');ok(c.p.tete.length===2,'deux noms à égalité')}
  if(c.e==='depart'){await tel('Tom').waitForSelector('#cer .choix button');await dort(.5);await photo(tel('Tom'),'t10-departage');for(const q of['Tom','Hugo','Mamie Jo'])await tel(q).locator('#cer .choix button',{hasText:'Inès'}).click();await tel('Karim').locator('#cer .choix button',{hasText:'Léa'}).click();
    ok(await tel('Léa').locator('#cer .choix button',{hasText:'Léa'}).isDisabled(),'Léa ne peut pas voter pour elle');await s.waitForFunction(()=>__ecran.E.cer.p.nd===4);await dort(.6);await photo(s,'e13-departage')}
  if(c.e==='enveloppe'){await dort(1.2);if(c.i===0){await photo(s,'e14-enveloppe');await photo(tel('Léa'),'t11-enveloppe')}}
  if(c.e==='gagnant'){gagnants[c.p.ti]=c.p.g.map(g=>g[1]).join('+')+(c.p.dp?' (salle)':'');await dort(c.i<2?2.6:.4);if(c.i<2){await photo(s,'e15-gagnant-'+c.i);const g=c.p.g[0][1];if(tel(g))await photo(tel(g),'t12-gagne-'+c.i);await photo(tel('Mamie Jo'),'t13-bravo-'+c.i)}
    if(c.i===0){for(const q of['Mamie Jo','Léa','Hugo'])for(const g of[0,1,2])await tel(q).click('#bravos button[data-g="'+g+'"]');await dort(1.6);await photo(s,'e15-bravos');ok(await s.evaluate(()=>document.getElementById('envols').children.length)>0,'bravos à l’écran')}}
  if(c.e==='discours'){await dort(1.2);if(c.i===0){await photo(s,'e16-discours');const g=c.p.g[0][1];if(tel(g))await photo(tel(g),'t14-discours')}}
  if(c.e==='final'){await dort(2.5);await photo(s,'e18-final');await photo(tel('Léa'),'t15-final');await photo(s2,'c02-copie-final');ok(await s2.evaluate(()=>__ecran.E.cer&&__ecran.E.cer.e)==='final','la copie suit la cérémonie')}
  vus.push(cle)}
console.log(vus.join(' '));console.log(gagnants);
ok(e.ph==='palmares','palmarès à la fin');ok(e.pal.length===5,'cinq lignes au palmarès');ok(Object.values(gagnants).some(g=>g==='Inès (salle)'),'la salle a tranché pour Inès');ok(gagnants[titre(ka)]==='Tom','Tom gagne la première catégorie');
await dort(1.5);await photo(s,'e19-palmares');await photo(tel('Inès'),'t16-palmares');
/* nouvelle édition : les invités restent, les voix partent */
await s.evaluate(()=>{__ecran.M.nouvelle()});await dort(.8);e=await E();ok(e.ph==='votes'&&e.nv===0&&e.n>=6,'nouvelle édition propre');await tel('Léa').waitForFunction(()=>__manette.E.ph==='votes'&&Object.keys(__manette.B).length===0&&document.querySelectorAll('#cats .cat').length===3);
console.log(rate?rate+' RATÉS sur '+nb:nb+' contrôles, tout est bon');await b.close();process.exit(rate?1:0);
