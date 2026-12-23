/* Banc : captures de l'écran à différents moments, avec de faux téléphones branchés directement sur l'écran (sans relais).
   S=accueil|intro|appel|jeu|vote|assaut|rate|gagne|perdu  N=joueurs  VW,VH=taille  ECRAN=sol|mur  SORTIE=fichier.jpg
   Le site doit tourner sur http://127.0.0.1:8800 (python3 -m http.server 8800 à la racine du dépôt). */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,S=E.S||'jeu',N=+(E.N??4),VW=+(E.VW||1920),VH=+(E.VH||1080),lieu=E.ECRAN||'sol',out=E.SORTIE||`/home/user/banc/s/tu-${S}-${N}-${lieu}-${VW}x${VH}.jpg`;
const b=await pw.chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']}),p=await b.newPage({viewport:{width:VW,height:VH}});
const errs=[];p.on('pageerror',e=>errs.push(e.message+'\n'+(e.stack||'').slice(0,500)));p.on('console',m=>{if(m.type()==='error'&&!/WebSocket|ERR_CONNECTION/.test(m.text()))errs.push(m.text())});
await p.goto(`http://127.0.0.1:8800/tueur/index.html?ecran=${lieu}&relais=${encodeURIComponent(E.RELAIS||'ws://127.0.0.1:8899')}`);await p.waitForFunction(()=>window.__ecran&&__ecran.G.mw>0);await p.waitForTimeout(700);
const NOMS=['Geoffrey','Camille','Lucas','Emma','Nathan','Chloé','Hugo','Léa','Maxime','Manon','Jules','Inès'];
await p.evaluate(({N,NOMS})=>{const X=window.__ecran;window.__tel=[...Array(N)].map((_,i)=>({id:'faux'+i,n:NOMS[i%12],ok:-1,tr:[-1,0],sn:[],pin:[],pr:[0,0],vo:[0,0]}));
  window.__pas=(s,f)=>{for(let t=0;t<s;t+=.25){X.avance(.25);for(const m of __tel){if(f)f(m,X);X.recoit('x/j/'+m.id,m)}X.tick()}}},{N,NOMS});
const pas=(s,f)=>p.evaluate(([s,f])=>__pas(s,f?new Function('m','X',f):null),[s,f||'']);
const info=()=>p.evaluate(()=>{const X=__ecran,S=X.S,A=X.A;return{ph:X.P.k,min:S&&+S.min.toFixed(1),ch:S&&S.ch,h:A&&A.h+1,reste:A&&A.reste,ant:S&&S.ant.length,br:S&&S.bruits.map(b=>b.b),raids:S&&S.raids,msgs:S&&S.msgs.length}});
if(S!=='accueil'||N){await pas(1)}
if(S!=='accueil'){await pas(2,'m.ok=X.P.n');await p.waitForFunction(()=>__ecran.P.k!=='attente',null,{timeout:3000}).catch(async()=>{await pas(6,'m.ok=X.P.n')});
  if(S==='intro'){await pas(E.T?+E.T:13)}
  else{await pas(4,'m.ok=X.P.n');await pas(2);/* le premier appel */
    if(S==='appel'){await pas(E.T?+E.T:9,'if(X.S.appel)m.tr=[X.S.appel.k,1]')}
    else{const tient='if(X.S.appel){m.tr=[X.S.appel.k,1]}else m.tr=[-1,0];m.sn=[0,1];if(X.A&&!m.pin.length){const c=X.A.trajet;m.pin=c.map(k=>[k,X.A.cams[k].find(q=>q.v===X.A.van).t])}';
      const appels=+(E.APPELS||2);await pas(40,tient);for(let k=1;k<appels;k++){await p.evaluate(k=>{const X=__ecran;X.S.min=[0,45,90,135][k]-.2},k);await pas(40,tient)}
      if(S==='jeu'){await pas(E.T?+E.T:14,tient)}
      if(S==='vote'){await pas(20,tient);await p.evaluate(()=>{__tel[0].pr=[1,(__ecran.A.h+3)%16]});await pas(3);await p.evaluate(()=>{const id=__ecran.S.prop&&__ecran.S.prop.id;if(__tel[1])__tel[1].vo=[id,1];if(__tel[2])__tel[2].vo=[id,0]});await pas(2)}
      if(S==='assaut'||S==='rate'||S==='gagne'){await pas(20,tient);await p.evaluate(S=>{__tel[0].pr=[1,S==='gagne'?__ecran.A.h:(__ecran.A.h+3)%16]},S);await pas(1);await p.evaluate(()=>{const id=__ecran.S.prop&&__ecran.S.prop.id;for(const m of __tel)m.vo=[id,1]});
        await pas(S==='assaut'?(E.T?+E.T:5):S==='rate'?16:E.T?+E.T:22)}
      if(S==='perdu'){await p.evaluate(()=>{__ecran.S.min=179.6});await pas(E.T?+E.T:24)}}}}
await p.addStyleTag({content:'#geogame-retour,#barre{display:none!important}'});await p.waitForTimeout(250);console.log(JSON.stringify(await info()));await p.screenshot({path:out,type:'jpeg',quality:88});console.log(out,errs.length?'\nERREURS\n'+errs.slice(0,6).join('\n'):'aucune erreur');await b.close();
