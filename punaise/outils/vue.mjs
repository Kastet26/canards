// Banc du défi Geopix : des images de l'écran, étape par étape, avec de faux joueurs (sans relais : les messages sont donnés à la main).
// node vue.mjs <sortie> <largeur> <hauteur> "<paramètres d'adresse>" <nombre de joueurs> étape1,étape2+secondes…
// Site servi à la racine du dépôt sur le port 8800 (python3 -m http.server 8800). NODE_PATH=$(npm root -g)
import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const [out='/tmp/banc/o',w='1920',h='1080',par='',nj='5',et='attente,question,reponse,savais']=process.argv.slice(2);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h}});const err=[];p.on('pageerror',e=>err.push(String(e)));p.on('console',m=>{if(m.type()==='error')err.push(m.text())});
await p.goto(`http://127.0.0.1:8800/punaise/?banc=1&relais=ws://127.0.0.1:8899&${par}`);await p.waitForFunction(()=>window.G&&G.S.ph==='attente',null,{timeout:90000});
await p.addStyleTag({content:'#geogame-barre,#barre{display:none!important}'});
// de faux joueurs : un faux client qui garde le dernier message reçu par chacun
await p.evaluate(n=>{const NOMS=['Léa','Tom','Zoé','Mamie','Hugo','Inès','Papa','Chloé','Maxime','Jean-Baptiste','Lou','Sam'];window.F={m:{},na:1,ids:[]};const cl={connected:true,publish(t,m){F.m[t.split('/').pop()]=JSON.parse(m)}};
  F.dit=(i,g)=>{const id='j'+i;G.recoit('jeuxausol-punaise-v1/'+G.code+'/j/'+id,{id,n:NOMS[i],c:i,t:performance.now()/1000,x:g?[[F.na++,G.S.k,...g]]:[]},cl)};
  for(let i=0;i<n;i++){F.ids.push('j'+i);F.dit(i)}},+nj);
const alea=(a,b)=>a+Math.random()*(b-a);
for(const e of et.split(',')){const[nom,plus]=e.split('+');
  const r=await p.evaluate(async([n,pl,nj])=>{
    const pose=()=>{const Q=G.SC.q,f=Q.foyer;for(let i=0;i<nj;i++){const d=i===0?.004:i===1?.02:i===2?.05:Math.random()*.5,a=Math.random()*6.28;F.dit(i,['X',[Math.min(.99,Math.max(.01,f[0]+Math.cos(a)*d)),Math.min(.99,Math.max(.01,f[1]+Math.sin(a)*d))]]);if(i===1)F.dit(i,['J',1]);if(i<nj-1||nj===1)F.dit(i,['V',1])}};
    if(n==='essai'){for(let i=0;i<nj;i++)F.dit(i,['X',[.15+Math.random()*.7,.15+Math.random()*.7]]);for(let i=0;i<nj-1;i++)F.dit(i,['P',1]);await G.avance(1)}
    else if(G.S.ph==='attente'&&n!=='attente'){for(let i=0;i<nj;i++)F.dit(i,['P',1]);await G.avance(4)}
    let x=G.S.ph;for(let t=0;t<900&&G.S.ph!==n&&n!=='essai';t+=.05){if(G.S.ph==='question'&&!G.SC.q.pose){G.SC.q.pose=1;await G.avance(1);if(n!=='question')pose()}await G.avance(.05)}
    if(n==='question'){await G.avance(2);pose()}
    await G.avance(+pl||0);G.rend();return G.S.ph+' t='+G.SC.t.toFixed(1)+(G.SC.q?' q='+G.SC.q.q.id:'')},[nom,plus,+nj]);
  await p.waitForTimeout(500);await p.evaluate(()=>G.rend());await p.waitForTimeout(150);await p.screenshot({path:`${out}-${e.replace('+','_')}.jpg`,quality:88,type:'jpeg'});console.log(e,r)}
console.log(err.length?'ERREURS '+err.join(' | '):'aucune erreur');await b.close();
