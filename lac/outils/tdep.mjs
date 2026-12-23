/* Banc des arrivées et des départs de « La disparue du lac » : un téléphone s'en va en plein chapitre (ses pièces doivent passer à un autre),
   un retardataire arrive (il doit recevoir un double), puis tout le monde part (la partie ne s'arrête qu'après 90 secondes sans personne). Mêmes prérequis que tlac.mjs. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const B='http://127.0.0.1:8800/lac/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899');let ok=0,ko=0;const vu=(c,t)=>{c?ok++:ko++;console.log((c?'ok   ':'RATÉ ')+t)};
const b=await pw.chromium.launch({args:['--no-sandbox']}),errs=[];const scr=await(await b.newContext({viewport:{width:1280,height:720}})).newPage();scr.on('pageerror',e=>errs.push('ECRAN '+e.message));
await scr.goto(B+'index.html'+RL);await scr.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0);const code=await scr.evaluate(()=>__ecran.code);
async function tel(n){const p=await(await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();p.on('pageerror',e=>errs.push('TEL '+n+' '+e.message));await p.goto(B+'m.html'+RL+'#'+code+'-0');await p.fill('#nom',n);await p.click('#go');return{p,n,id:await p.evaluate(()=>__manette.moi.id)}}
const T=[await tel('Léa'),await tel('Tom'),await tel('Jules')];await scr.waitForFunction(()=>__ecran.J.size===3);await Promise.all(T.map(t=>t.p.click('text=On est au complet')));await scr.waitForFunction(()=>__ecran.P.k==='intro');
await scr.evaluate(()=>__ecran.saute('titre'));await scr.waitForFunction(()=>__ecran.P.k==='titre');await scr.evaluate(()=>__ecran.avance(9));await scr.waitForFunction(()=>__ecran.P.k==='fouille');
const mains=()=>scr.evaluate(()=>__ecran.A.mains[__ecran.A.c]),ess=await scr.evaluate(()=>CHAPITRES[0].pieces(0)[0]);let M=await mains();
vu(ess.every(q=>Object.values(M).flat().includes(q)),'les 5 pièces du chapitre 1 sont distribuées à 3 téléphones');
/* Tom s'en va */
const parti=M[T[1].id];await T[1].p.close();await scr.evaluate(id=>{__ecran.J.get(id).vu-=30},T[1].id);await scr.waitForTimeout(3500);M=await mains();
const chezLesAutres=[...M[T[0].id],...M[T[2].id]];vu(parti.every(q=>chezLesAutres.includes(q)),'les pièces de Tom ('+parti.join(', ')+') sont passées aux deux autres');
await scr.waitForTimeout(2800);const vues=await T[0].p.evaluate(()=>document.querySelectorAll('#o_pieces .piece').length);vu(vues===M[T[0].id].length,'le téléphone de Léa affiche ses '+M[T[0].id].length+' pièces');
/* Zoé arrive en retard */
const Z=await tel('Zoé');await scr.waitForFunction(()=>__ecran.presents().length===3);await scr.waitForTimeout(3500);M=await mains();vu((M[Z.id]||[]).length===1&&ess.includes(M[Z.id][0]),'Zoé, arrivée en retard, reçoit un double : '+(M[Z.id]||[]).join());
await scr.waitForTimeout(2800);vu(await Z.p.evaluate(()=>document.querySelectorAll('#o_pieces .piece').length)===1,'la pièce de Zoé est sur son téléphone');
/* Zoé seule vote : il faut la majorité des présents (2 sur 3) */
await scr.evaluate(()=>__ecran.avance(13));await scr.waitForTimeout(900);const bon=await scr.evaluate(()=>__ecran.A.perm[0].indexOf(0));await Z.p.locator('#a_plus .opt').nth(bon).click();await scr.waitForTimeout(1200);
vu(await scr.evaluate(()=>!__ecran.P.d.val),'une seule voix sur trois ne valide rien');await T[0].p.locator('#a_plus .opt').nth(bon).click();await scr.waitForTimeout(1200);vu(await scr.evaluate(()=>!!__ecran.P.d.val&&__ecran.P.d.val.b===8),'deux voix sur trois : la majorité lance le compte de 8 s');
await T[2].p.locator('#a_plus .opt').nth((bon+1)%4).click();await scr.waitForTimeout(600);await T[2].p.locator('#a_plus .opt').nth(bon).click();await scr.waitForTimeout(1300);vu(await scr.evaluate(()=>__ecran.P.d.val&&__ecran.P.d.val.b===2.5||__ecran.P.k==='reponse'),'trois voix sur trois : validation rapide');
await scr.waitForFunction(()=>__ecran.P.k==='reponse',null,{timeout:8000});vu(await scr.evaluate(()=>__ecran.A.etoiles[0]===3),'bonne réponse du premier coup : 3 étoiles');
/* tout le monde s'en va : retour à l'accueil après 90 s sans personne */
for(const t of[T[0],T[2],Z])await t.p.close();await scr.evaluate(()=>{for(const p of __ecran.J.values())p.vu-=30});await scr.waitForTimeout(1200);
const P0=await scr.evaluate(()=>__ecran.P.k);await scr.waitForTimeout(3000);vu(P0!=='attente','la partie ne s’arrête pas tout de suite quand tout le monde disparaît (coupure de réseau)');
await b.close();console.log(ok+' contrôles passés, '+ko+' ratés ; erreurs :',errs.length?errs:'aucune');
