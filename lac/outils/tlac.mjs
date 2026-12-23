/* Banc de « La disparue du lac » : un écran et de faux téléphones jouent une enquête entière, en accéléré.
   Il faut le site sur http://127.0.0.1:8800 (python3 -m http.server 8800 à la racine du dépôt) et un relais MQTT local sur le port 8899.
   Réglages (variables d'environnement) : NT=1 à 12 téléphones, VW et VH = taille de l'écran, ECRAN=mur ou sol, X=0 à 3 pour choisir le coupable,
   FAUX=1 pour que l'équipe se trompe d'abord, MUET=1 pour que personne ne réponde (temps écoulé), NOREP=1 pour que personne ne décroche à la fin,
   VOIX=0 pour le mode « texte seulement », SH = dossier des captures. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,ECR=E.ECRAN||'sol',B='http://127.0.0.1:8800/lac/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899')+'&ecran='+ECR,SH=E.SH||'/home/user/banc/s/',W=+(E.VW||1280),H=+(E.VH||720),NT=+(E.NT||4),FAUX=!!+(E.FAUX||0),MUET=!!+(E.MUET||0),NOREP=!!+(E.NOREP||0),PX=E.PX||ECR+NT+'-';
const b=await pw.chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});const errs=[],t00=Date.now();
const ctx=await b.newContext({viewport:{width:W,height:H}});const scr=await ctx.newPage();scr.on('pageerror',e=>errs.push('ECRAN '+e.message+(e.stack||'').slice(0,300)));scr.on('console',m=>{if(m.type()==='error')errs.push('ECRAN '+m.text().slice(0,160))});
const shot=n=>scr.screenshot({path:SH+PX+n+'.jpg',type:'jpeg',quality:82}),tshot=(t,n,full)=>t.screenshot({path:SH+PX+'t-'+n+'.jpg',type:'jpeg',quality:82,fullPage:!!full});
await scr.goto(B+'index.html'+RL);await scr.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:20000});await scr.click('#plein');await scr.evaluate(()=>document.exitFullscreen?.().catch(()=>{}));if(E.VOIX==='0')await scr.click('#voix');if(E.X)await scr.evaluate(x=>{__ecran.x=x},+E.X);
const code=await scr.evaluate(()=>__ecran.code);await scr.waitForTimeout(1200);await shot('00-accueil');
const noms=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Nina','Marc','Lou','Sam'],tel=[],ids=[];
await Promise.all(noms.slice(0,NT).map(async(n,k)=>{const c2=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c2.newPage();p.setDefaultTimeout(6000);p.on('pageerror',e=>errs.push('TEL'+k+' '+e.message+(e.stack||'').slice(0,200)));p.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.text()))errs.push('TEL'+k+' '+m.text().slice(0,160))});
  await p.goto(B+'m.html'+RL+'#'+code+'-0');if(k===0)await tshot(p,'accueil');await p.fill('#nom',n);await p.click('#go');tel[k]=p;ids[k]=await p.evaluate(()=>__manette.moi.id)}));
await scr.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:30000});await scr.waitForTimeout(900);await shot('01-salle');await tshot(tel[0],'salle');
await Promise.all(tel.map(t=>t.click('text=On est au complet').catch(()=>{})));await scr.waitForFunction(()=>__ecran.P.k!=='attente',null,{timeout:15000});
const X=await scr.evaluate(()=>__ecran.A.x);console.log('coupable',X,'téléphones',NT,ECR,W+'x'+H);
const ph=()=>scr.evaluate(()=>({k:__ecran.P.k,n:__ecran.P.n,dur:__ecran.P.dur,d:JSON.parse(JSON.stringify(__ecran.P.d,(k,v)=>k==='son'?undefined:v)),a:performance.now()/1000-__ecran.P.t0}));
const av=s=>scr.evaluate(x=>__ecran.avance(x),s),att=ms=>scr.waitForTimeout(ms);let n=0,der=-1;const compte={},vues={};
const tous=f=>Promise.all(tel.map((t,k)=>f(t,k).catch(e=>errs.push('TEL'+k+' '+String(e).slice(0,140)))));
while(Date.now()-t00<(+E.MAX||240)*1000){const p=await ph();if(p.k==='attente')break;if(p.n===der){await att(150);continue}der=p.n;compte[p.k]=(compte[p.k]||0)+1;const c=compte[p.k],nom=String(++n).padStart(2,'0')+'-'+p.k;
  if(p.k==='intro'){await att(1500);if(p.d.e===2){await att(2600)}await shot(nom+p.d.e);if(p.d.e===0)await tshot(tel[0],'intro');await av(p.dur)}
  else if(p.k==='titre'){await att(2600);await shot(nom+'a');await att(1400);if(c===1)await shot(nom+'b');await tshot(tel[0],'titre'+p.d.c,true);await av(8)}
  else if(p.k==='fouille'){const ch=p.d.c,acc=await scr.evaluate(c=>!!CHAPITRES[c].acc,ch);await att(900);if(p.d.err===0&&!vues[ch]){vues[ch]=1;await shot(nom+'a');
      /* chaque téléphone ouvre toutes ses pièces ; on garde une capture de chaque sorte */
      const mains=await scr.evaluate(c=>__ecran.A.mains[c],ch);const tenues=new Set(Object.values(mains).flat()),ess=await scr.evaluate(c=>CHAPITRES[c].pieces(__ecran.A.x)[0],ch);for(const q of ess)if(!tenues.has(q))errs.push('pièce non distribuée '+q);
      for(let k=0;k<NT;k++){const L=mains[ids[k]]||[];if(!L.length)errs.push('TEL'+k+' sans pièce au chapitre '+ch);for(const q of L){if(vues['p'+q])continue;vues['p'+q]=1;await tel[k].evaluate(q=>__manette.ouvrePiece(q),q);await att(350);const t=await tel[k].evaluate(q=>PIECES[q].t,q);
          if(t==='cassette'&&E.VOIX!=='0'){await tel[k].click('text=Écouter la cassette');await att(900);const etat=await tel[k].evaluate(()=>document.querySelector('.k7').classList.contains('joue'));if(!etat)errs.push('cassette muette '+q)}
          await tshot(tel[k],'piece-'+q,t!=='photo');if(t==='photo'&&!vues.zoom){vues.zoom=1;await tel[k].click('.photo');await att(300);await tshot(tel[k],'piece-'+q+'-zoom')}
          await tel[k].click('#v_ferme')}}
      await tshot(tel[0],'fouille'+ch,true);await av(13);await att(900)}
    const bon=await scr.evaluate(c=>__ecran.A.perm[c].indexOf(CHAPITRES[c].bon(__ecran.A.x)),ch);
    if(MUET){await av(p.dur*.56);await att(1200);await shot(nom+'-indice');await tshot(tel[0],'indice'+ch);await av(p.dur)}
    else if(acc){await tous(async(t,k)=>{const q=FAUX&&k%3===1?(bon+1)%4:bon;await t.locator('#a_plus .sus').nth(q).click()});await att(1100);await shot(nom+'-votes');await tshot(tel[0],'accuse',true);if(NT>1)await tshot(tel[1],'accuse1');await av(7)}
    else{const q=FAUX&&p.d.err<(ch===1?2:1)?[0,1,2,3].filter(i=>i!==bon&&!p.d.barre.includes(i))[0]:bon;
      await tous(async(t,k)=>{const cible=NT>=3&&k===NT-1&&!FAUX?(bon+1)%4:q;const L=t.locator('#a_plus .opt').nth(cible);await L.click({timeout:4000})});await att(1300);await shot(nom+(q===bon?'-vote':'-fausse'+p.d.err));if(q===bon)await tshot(tel[0],'vote'+ch);
      await av(NT>=3&&!FAUX?8.5:3);await att(900);if(q!==bon){await shot(nom+'-gel'+p.d.err);await tshot(tel[0],'gel');await av(7.5)}}}
  else if(p.k==='reponse'){await att(1800);await shot(nom+'a');await att(1600);await shot(nom+'b');await tshot(tel[0],'reponse'+p.d.c);if(p.d.c===0){await tel[0].click('nav [data-o=dossier]');await att(300);await tshot(tel[0],'dossier',true);await tel[0].click('nav [data-o=suspects]');await att(300);await tel[0].locator('#o_suspects .sus').nth(1).click();await tel[0].locator('#o_suspects .sus').nth(2).click();await tel[0].locator('#o_suspects .sus').nth(2).click();await att(200);await tshot(tel[0],'suspects',true);await tel[0].click('nav [data-o=pieces]')}
    await tous(t=>t.click('text=Continuer',{timeout:3000}));await att(1800);if((await ph()).n===p.n)await av(p.dur)}
  else if(p.k==='verdict'){await att(2200);await shot(nom+'a');await tshot(tel[0],'verdict-a');await av(4.2);await att(1500);await shot(nom+'b');await att(900);await tshot(tel[0],'verdict-b');if(NT>1)await tshot(tel[1],'verdict-b1');await av(p.dur)}
  else if(p.k==='nuit'){await att(1500);await shot(nom+'a');await av(8);await att(1200);await shot(nom+'b');await av(8);await att(1200);await shot(nom+'c');await av(4)}
  else if(p.k==='appel'){await att(1500);await shot(nom+'a');const k=ids.indexOf(p.d.qui);if(k<0)errs.push('personne ne sonne');
    if(NOREP){await tshot(tel[k],'appel-sonne');await av(11.5);await att(1200);const q=await ph();console.log('2e sonnerie chez',noms[ids.indexOf(q.d.qui)]);await shot(nom+'a2');await av(11.5);await att(1500);const r=await ph();if(!r.d.t1||!r.d.auto)errs.push('pas de repli de l’appel');await shot(nom+'b');await tshot(tel[0],'appel-repli')}
    else{await tel[k].waitForSelector('#appel:not([hidden])',{timeout:5000});await tshot(tel[k],'appel-sonne');await tshot(tel[(k+1)%NT],'appel-autre');await tel[k].evaluate(()=>document.getElementById('decroche').click());await att(1500);const r=await ph();if(!r.d.t1)errs.push('l’écran n’a pas vu le décroché');await shot(nom+'b');await att(4500);await tshot(tel[k],'appel-enligne');if(NT>1)await tshot(tel[(k+1)%NT],'appel-ecoute')}
    await av(9);await att(1200);await shot(nom+'c');await av(12);await att(1200);await shot(nom+'d');await av(40)}
  else if(p.k==='secret'){await att(1500);if(c===1){await shot(nom);await tshot(tel[0],'secret')}await av(p.dur)}
  else if(p.k==='bilan'){await att(1800);await shot(nom);await tshot(tel[0],'bilan',true);console.log('bilan',JSON.stringify(await scr.evaluate(()=>({et:__ecran.A.etoiles,total:__ecran.A.total,grade:__ecran.A.grade,pour:__ecran.A.pour,gage:__ecran.A.gage,justes:__ecran.A.justes,faux:__ecran.A.faux}))));await tous(t=>t.click('text=Nouvelle enquête',{timeout:3000}));await att(2500);if((await ph()).k==='bilan')await av(p.dur)}
  else{await att(1500);await shot(nom);await tshot(tel[0],p.k);await av(p.dur)}}
await att(700);await shot('99-fin');console.log(JSON.stringify(compte),'fin',(await ph()).k,Math.round((Date.now()-t00)/1000)+'s');console.log('erreurs',errs.length?errs.slice(0,12):'aucune');await b.close();
