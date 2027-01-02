// Banc du défi Geopix : une vraie partie, de bout en bout. L'écran et de vrais téléphones (pages m.html) se parlent par un relais local ;
// chaque faux joueur touche sa carte, valide, passe les pauses. On photographie l'écran et deux appareils à chaque étape nouvelle, et on
// contrôle à la fin que les points des téléphones sont ceux de l'écran.
// node partie.mjs <sortie> "<paramètres d'adresse de l'écran>" <nombre de joueurs> [largeur écran] [hauteur écran] [appareil du joueur 1 : tel|telc|tab|tabc]
// Relais : node broker.mjs (aedes, ws://127.0.0.1:8899). Site : python3 -m http.server 8800 à la racine. NODE_PATH=$(npm root -g)
import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const [out='/tmp/banc/p',par='d=0',nj='4',W='1280',H='720',app='tab']=process.argv.slice(2),N=+nj,R='ws://127.0.0.1:8899',B='http://127.0.0.1:8800/punaise/';
const TAILLES={tel:[390,760],telc:[760,390],tab:[800,1180],tabc:[1180,800],petit:[360,600]};
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const err=[],note=(qui,p)=>{p.on('pageerror',e=>err.push(qui+': '+e));p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_CONNECTION|WebSocket/.test(m.text()))err.push(qui+': '+m.text())})};
const ec=await b.newPage({viewport:{width:+W,height:+H}});note('écran',ec);
await ec.goto(`${B}?relais=${encodeURIComponent(R)}&vit=${process.env.VIT||3}&${par}`);await ec.waitForFunction(()=>window.G&&G.S.ph==='attente',null,{timeout:120000});
await ec.addStyleTag({content:'#geogame-barre,#barre{display:none!important}'});
const code=await ec.evaluate(()=>G.code),NOMS=['Léa','Tom','Zoé','Mamie','Hugo','Inès','Papa','Chloé','Maxime','Jean-Baptiste','Lou','Sam'];
const tels=[];for(let i=0;i<N;i++){const t=TAILLES[i===0?'tel':i===1?app:'tel'],cx=await b.newContext({viewport:{width:t[0],height:t[1]},hasTouch:true,isMobile:true,deviceScaleFactor:i<2?2:1});
  const p=await cx.newPage();note(NOMS[i],p);await p.addInitScript(([n,c])=>{try{localStorage.setItem('cn_nom',n);localStorage.setItem('cn_coul',c)}catch(e){}},[NOMS[i],i]);
  await p.goto(`${B}m.html?relais=${encodeURIComponent(R)}#${code}-0`);tels.push(p)}
await tels[0].screenshot({path:`${out}-tel-accueil.png`});
for(const p of tels)await p.tap('#go');
await ec.waitForFunction(n=>G.J.size===n,N,{timeout:20000});
const vus=new Set(),photo=async(nom)=>{if(vus.has(nom))return;vus.add(nom);await ec.screenshot({path:`${out}-ecran-${nom}.jpg`,type:'jpeg',quality:86});await tels[0].screenshot({path:`${out}-tel-${nom}.png`});if(N>1)await tels[1].screenshot({path:`${out}-${app}-${nom}.png`});console.log('photo',nom)};
// le salon : punaises d'essai, un réglage, puis tout le monde prêt
const touche=async(p,sel,x,y)=>{const r=await p.locator(sel).boundingBox();if(r)await p.touchscreen.tap(r.x+r.width*x,r.y+r.height*y)};
for(let i=0;i<N;i++)await touche(tels[i],'#a_carte canvas',.25+.5*Math.random(),.25+.5*Math.random());
await tels[0].waitForTimeout(900);await photo('salon');
for(const p of tels)await p.tap('#pret');
const etat=()=>ec.evaluate(()=>({ph:G.S.ph,k:G.S.k,q:G.SC.q&&{id:G.SC.q.q.id,f:G.SC.q.foyer,env:G.SC.q.env,nu:G.SC.q.nu,ty:G.SC.q.q.type,dbl:G.SC.q.dbl,c:G.SC.q.carte},rev:!!G.SC.rev}));
let dernK=0,nq=0,t0=Date.now(),fin=false;const fait={};
while(!fin&&Date.now()-t0<15*60e3){const e=await etat();
  if(e.k!==dernK){dernK=e.k;console.log(((Date.now()-t0)/1000).toFixed(0)+'s',e.ph,e.q?e.q.id+' '+e.q.ty+(e.q.env?' envers':'')+(e.q.nu?' nuit':'')+(e.q.dbl?' double':''):'')}
  if(e.ph==='question'&&fait.q!==e.k){fait.q=e.k;nq++;await Promise.all(tels.map((p,i)=>p.waitForSelector('#jeu.on',{timeout:4000}).catch(()=>err.push(NOMS[i]+' : pas sur la question '+nq))));await tels[0].waitForTimeout(300);
    // chacun pose sa punaise : le premier tout près, le deuxième près avec son joker à la 2e question, les autres plus ou moins loin, le dernier ne valide pas, un joueur sur six ne joue pas
    for(let i=0;i<N;i++){if(i===N-1&&N>4&&nq%3===0)continue;if(!await tels[i].locator('#j_carte canvas').isVisible())continue;const d=i===0?.006:i===1?.03:.06+Math.random()*.35,a=Math.random()*6.28;let x=Math.min(.97,Math.max(.03,e.q.f[0]+Math.cos(a)*d)),y=Math.min(.97,Math.max(.03,e.q.f[1]+Math.sin(a)*d));
      if(e.q.env){x=1-x;y=1-y}
      if(i<2){ // un vrai glissé, pour voir la loupe
        const r=await tels[i].locator('#j_carte canvas').boundingBox();const cdp=await tels[i].context().newCDPSession(tels[i]);const pt=(u,v)=>[{x:r.x+r.width*u,y:r.y+r.height*v}];
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pt(x+.1,y+.12)});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pt(x+.04,y+.05)});await tels[i].waitForTimeout(250);
        if(nq<=3)await tels[i].screenshot({path:`${out}-${i?app:'tel'}-loupe${nq}.png`});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pt(x,y)});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
      else await touche(tels[i],'#j_carte canvas',x,y);
      if(i===1&&nq===2)await tels[i].tap('#joker');
      if(i<N-1||N===1)await tels[i].tap('#valide').catch(()=>{})}
    await tels[0].waitForTimeout(300);await photo('question'+nq+(e.q.env?'-envers':e.q.nu?'-nuit':e.q.dbl?'-double':'')+'-'+e.q.ty)}
  if(e.ph==='stop')await photo('stop');
  if(e.ph==='cherche'&&fait.c!==e.k){fait.c=e.k;await tels[0].waitForTimeout(600);await photo('cherche'+nq)}
  if(e.ph==='reponse'&&fait.r!==e.k){fait.r=e.k;await tels[0].waitForTimeout(1500);await photo('reponse'+nq)}
  if(e.ph==='savais'&&fait.s!==e.k){fait.s=e.k;await tels[0].waitForTimeout(700);await photo('savais'+nq);
    // contrôle : les points affichés par chaque téléphone sont ceux de l'écran
    const sc=await ec.evaluate(()=>Object.fromEntries([...G.J.values()].map(p=>[p.n,[p.sc,p.res?p.res.total:null]])));
    for(let i=0;i<N;i++){const s=await tels[i].evaluate(()=>({sc:__manette.S.sc,tt:__manette.S.tt??null,ph:__manette.S.ph}));const v=sc[NOMS[i]];if(s.ph==='rep'&&(s.sc!==v[0]||s.tt!==v[1]))err.push(`points de ${NOMS[i]} : téléphone ${s.sc}/${s.tt}, écran ${v}`)}
    for(const p of tels)await p.tap('#rep [data-suite]').catch(()=>{})}
  if(['intro','manche','carte','surprise','classement'].includes(e.ph)&&fait.a!==e.k){fait.a=e.k;await tels[0].waitForTimeout(900);await photo(e.ph+(e.ph==='manche'||e.ph==='classement'?'':'')+'-'+e.k);for(const p of tels)await p.tap('#clap [data-suite]',{timeout:1500}).catch(()=>{})}
  if(e.ph==='fin'){await tels[0].waitForTimeout(2500);await photo('fin');fin=true}
  await tels[0].waitForTimeout(120)}
const bilan=await ec.evaluate(()=>[...G.J.values()].map(p=>p.n+' '+p.sc).join(', '));console.log(fin?'PARTIE FINIE':'PAS FINIE',nq,'questions ·',bilan);
// rejouer depuis un téléphone
if(fin){await tels[0].tap('#encore');await ec.waitForFunction(()=>G.S.ph==='attente',null,{timeout:15000}).then(()=>console.log('retour au salon : oui'),()=>err.push('pas de retour au salon'))}
console.log(err.length?'ERREURS\n'+[...new Set(err)].join('\n'):'aucune erreur');await b.close();
