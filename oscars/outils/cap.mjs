/* Captures de l'écran des Oscars dans plusieurs formats, avec une soirée fabriquée d'un coup.
   F=tab,pc,tel,debout,carre,cadre   S=affiche,sommaire,appel,nommes,enveloppe,gagnant,discours,final,palmares,reglages   CAP=dossier   ECH=échelle */
import {createRequire} from 'module';import fs from 'fs';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const V=process.env,B='http://127.0.0.1:8800/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=V.CAP||'cap',DIM={tab:[1280,800],pc:[1920,1080],tel:[915,412],carre:[1024,768],debout:[800,1280],cadre:[1280,800]};
const F=(V.F||'tab,pc,tel,debout,cadre').split(','),S=(V.S||'affiche,sommaire,appel,nommes,enveloppe,gagnant,discours,final,palmares,reglages').split(',');fs.mkdirSync(CAP,{recursive:true});
const b=await pw.chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),dort=s=>new Promise(r=>setTimeout(r,s*1000));
for(const f of F){const[w,h]=DIM[f],c=await b.newContext({viewport:{width:w,height:h},hasTouch:f!=='pc',deviceScaleFactor:+(V.ECH||1)}),p=await c.newPage();p.on('pageerror',e=>console.log('ERREUR',f,e.message));p.on('response',r=>r.status()>=400&&console.log(r.status(),r.url()));
  let s=p;if(f==='cadre'){await p.goto(B+'oscars/outils/cadre.html'+RL);s=p.frames().find(x=>/oscars\/index/.test(x.url()))||p.frames()[1]}else await p.goto(B+'oscars/'+RL);
  await s.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.adresse);
  await s.evaluate(()=>{const M=__ecran.M,G=[['Léa',0],['Tom',2],['Inès',4],['Hugo',3],['Mamie Jo',6],['Karim',8],['Maximilien',9],['Zoé',1]].map(([n,c],i)=>M.bonjour({id:'tel'+i+'aaaa',n,c}).id),K=M.S.cats.filter(c=>c.o).map(c=>c.k);
    M.propose({id:G[5]},'Meilleur imitateur de tonton Gérard','celui qui fait le mieux la voix de tonton');K.push(M.S.cats.at(-1).k);
    const v=(a,k,b)=>M.vote(G[a],K[k],G[b]);[[0,0,1],[2,0,1],[3,0,1],[4,0,6],[5,0,6],[1,0,0],[0,1,2],[1,1,2],[3,1,2],[4,1,0],[5,1,0],[2,1,0],[0,2,5],[1,2,5],[6,2,3],[0,3,3],[2,3,3],[7,3,6]].forEach(x=>v(...x))});
  const photo=async n=>{await p.screenshot({path:CAP+'/'+f+'-'+n+'.jpg',type:'jpeg',quality:88})},vers=async(e,i)=>{for(let k=0;k<80;k++){const E=await s.evaluate(()=>__ecran.E);if(E.ph==='ceremonie'&&E.cer.e===e&&(i===undefined||E.cer.i===i))return true;if(E.ph!=='ceremonie')return false;await s.evaluate(()=>__ecran.ordre('suite'));await dort(.12)}};
  for(const x of S){
    if(x==='affiche'){await s.evaluate(()=>__ecran.passe());await dort(1.5);await s.evaluate(()=>__ecran.passe());await dort(1.8);await photo('1-affiche')}
    if(x==='sommaire'){for(let k=0;k<8;k++){if(await s.evaluate(()=>!!document.querySelector('#affiche .vue:not(.sort) .liste')))break;await s.evaluate(()=>__ecran.passe());await dort(1.2)}await dort(1);await photo('2-sommaire')}
    if(x==='appel'){await s.evaluate(()=>__ecran.ordre('appel'));await dort(1.6);await photo('3-appel');await dort(3)}
    if(x==='nommes'){await s.evaluate(()=>__ecran.ordre('lance'));await dort(.5);await vers('nommes',1);await dort(6);await photo('4-nommes')}
    if(x==='enveloppe'){await vers('enveloppe');await dort(1.5);await photo('5-enveloppe')}
    if(x==='gagnant'){await vers('gagnant');await dort(3);await photo('6-gagnant')}
    if(x==='discours'){await vers('discours');await dort(1.5);await photo('7-discours')}
    if(x==='final'){await vers('final');await dort(3);await photo('8-final')}
    if(x==='palmares'){await s.evaluate(()=>__ecran.ordre('suite'));await dort(2);await photo('9-palmares')}
    if(x==='reglages'){await s.evaluate(()=>__ecran.ouvre());await dort(.8);await photo('a-reglages');await s.evaluate(()=>{document.querySelector('#fiche>div').scrollTop=9999});await dort(.4);await photo('b-reglages')}}
  await c.close();console.log(f,'fait')}
await b.close();
