/* Le mur sur plusieurs formats d'écran, vide ou avec un album rempli par la page elle-même. Site sur 8800, relais sur 8899.
   P=dossier de photos .jpg (sans lui : mur vide)   S=dossier des captures   F=formats   NB=nombre de photos */
import {createRequire} from 'module';import fs from 'fs';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium}=require('playwright');
const B='http://127.0.0.1:8800/',err=[],ouvre=()=>chromium.launch({args:['--no-sandbox']}),suit=(p,n)=>p.on('pageerror',e=>err.push(n+': '+String(e).slice(0,200))),rien=p=>p.route('**/*',r=>/^(http|ws):\/\/127\.0\.0\.1|^data:|^blob:/.test(r.request().url())?r.continue():r.abort());
const dort=ms=>new Promise(f=>setTimeout(f,ms)),R='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),PH=process.env.P?fs.readdirSync(process.env.P).filter(f=>/\.jpe?g$/i.test(f)).sort().map(f=>process.env.P.replace(/\/?$/,'/')+f):[],S=(process.env.S||'.').replace(/\/?$/,'/');let rates=0;
const F=(process.env.F||'1280x800,1920x1080,800x1280,2000x1200,1366x768,844x390').split(','),NB=PH.length?+(process.env.NB||14):0,b=await ouvre();
for(const f of F){const[W,H]=f.split('x').map(Number),c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:W<1300}),p=await c.newPage();suit(p,f);await rien(p);
  await p.goto(B+'photos/'+R+(process.env.Q||''));await p.waitForFunction(()=>window.__ecran&&__ecran.role==='chef',null,{timeout:20000});
  if(NB){await p.setInputFiles('#fichier',[...Array(NB)].map((_,i)=>PH[i%PH.length]));await p.waitForSelector('#ajout[open]');await p.fill('#ajoutQui','Geoffrey');await p.fill('#ajoutLeg',process.env.LEG??'Noël 2026');
    if(f===F[0])await p.screenshot({path:S+'f-ajout.jpg',type:'jpeg',quality:80});await p.click('#ajoutOk');await p.waitForFunction(n=>__ecran.ALBUM.F.size>=n,NB,{timeout:60000})}
  if(NB&&!process.env.DIRECT){await dort(600);await p.reload();await p.waitForFunction(()=>window.__ecran&&__ecran.role==='chef',null,{timeout:20000})}
  await dort(+(process.env.ATTENTE||2500));await p.screenshot({path:S+'f-'+f+'.jpg',type:'jpeg',quality:80});
  const d=await p.evaluate(()=>{const r=document.getElementById('carte').getBoundingClientRect(),P=[...document.querySelectorAll('#photos .polaroid:not(.tombe)')].map(e=>e.getBoundingClientRect());
    return{carte:[r.left|0,r.top|0,r.right|0,r.bottom|0],n:P.length,dehors:P.filter(x=>x.left<-2||x.right>innerWidth+2||x.bottom>innerHeight+2).length,sousCarte:P.filter(x=>x.right>r.left+6&&x.bottom>r.top+6&&x.left<r.right&&x.top<r.bottom).length,rangs:__ecran.MUR.G.n}});
  const bon=!d.dehors&&!d.sousCarte&&d.carte[3]<=H&&d.carte[2]<=W&&d.n>0;if(!bon)rates++;console.log(bon?'OK  ':'RATE',f,JSON.stringify(d));await c.close()}
console.log(err.length?err.join('\n'):'aucune erreur de page');await b.close();process.exit(rates||err.length?1:0);
