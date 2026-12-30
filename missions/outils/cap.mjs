/* Captures du mur. Site sur 8800, relais local sur 8899. S=vide,nouvelles,ok,grille,niveau,classement,agence,lire,op,signal,fin,fiche,fiche2  F=tab,pc,tel,carre,debout,petit,pano  ECH=échelle */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const B='http://127.0.0.1:8800/missions/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),F={tab:[1280,800],pc:[1920,1080],tel:[915,412],carre:[1024,768],debout:[800,1280],petit:[640,400],pano:[1720,720]},
  S=(process.env.S||'vide').split(','),FF=(process.env.F||'tab').split(','),ECH=+process.env.ECH||1,DOS=process.env.DOS||'/home/user/shots',dort=ms=>new Promise(f=>setTimeout(f,ms));
const b=await pw.chromium.launch({args:['--no-sandbox']});
const NOMS=['Léa','Tom','Inès','Hugo','Mamie Jo','Paul','Zoé','Marie-Hélène','Sam','Lou'];
for(const f of FF){const[w,h]=F[f];for(const s of S){const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:ECH}),p=await c.newPage();p.on('pageerror',e=>console.log('E',s,f,e.message));p.on('console',m=>{if(m.type()==='error')console.log('C',m.text().slice(0,200))});
  await p.goto(B+RL);await p.waitForFunction(()=>window.__mur&&__mur.relaisOk>=0);await p.evaluate(()=>document.fonts.ready);
  if(s!=='vide'){await p.evaluate(N=>{const A=__mur.AG;N.forEach((n,i)=>A.voit('tel'+i,n,i));__mur.file.length=0;let k=0;
      A.agents.forEach((a,i)=>{a.e=[7,5,4,4,2,1,0,3,6,2][i];a.ok=[4,3,2,3,1,1,0,2,3,1][i];a.pg=[0,3,1,0,0,2,0,0,1,0][i];a.dm=[1,0,0,2,0,0,0,0,0,0][i];a.m.t-=400e3});A.S.tot=34;A.S.niv=1;A.S.t0-=3600e3;
      A.S.J.push({t:Date.now(),x:'Tom a dit « pingouin »',e:2},{t:Date.now(),x:'Un pingouin a traversé la pièce',e:2},{t:Date.now(),x:'Marie-Hélène a gobé un énorme bobard',e:3})},NOMS);await dort(1200);
    const va=k=>p.evaluate(k=>{__mur.Li=__mur.AG.liste();return __mur.va(k)},k),ann=d=>p.evaluate(d=>{__mur.annonce(d);__mur.saute()},d);
    if(s==='nouvelles'||s==='classement'||s==='agence'||s==='avis'||s==='calme'||s==='regle'||s==='lire')await va(s);
    else if(s==='ok')await ann({ty:'ok',x:'Marie-Hélène a gobé un énorme bobard',e:3});
    else if(s==='grille')await ann({ty:'grille',x:'Paul a démasqué un agent',s:'DIRE KANGOUROU'});
    else if(s==='niveau')await ann({ty:'niveau',nom:'Agence régionale',tot:50});
    else if(s==='contact')await ann({ty:'contact',x:'Deux agents se sont reconnus',e:4,i:0});
    else if(s==='op')await p.evaluate(()=>{__mur.AG.lanceOp();__mur.AG.S.op.ts-=33e3});
    else if(s==='signal')await p.evaluate(()=>{__mur.AG.lanceOp();__mur.AG.S.op.ts=Date.now()+500});
    else if(s==='fin')await p.evaluate(()=>{__mur.AG.devoile();__mur.AG.S.fin.t0-=15e3});
    else if(s==='fiche')await p.evaluate(()=>__mur.ouvre());else if(s==='fiche2')await p.evaluate(()=>{__mur.ouvre();document.querySelector('[data-k=lam]').scrollIntoView({block:'center'})})}
  await dort(s==='signal'?3200:s==='fin'?3500:3000);await p.screenshot({path:`${DOS}/mur_${s}_${f}${process.env.X||''}.jpg`,type:'jpeg',quality:88});await c.close()}}
await b.close();
