/* Captures du mur, plusieurs formats à la fois. S=vide,depart,joue,ajout,pause,jeu,epuise  F=tab,pc,tel,carre,debout  X=suffixe  ECH=échelle */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');import {fauxSpotify} from './faux-spotify.mjs';
const E=process.env,B='http://127.0.0.1:8800/jukebox/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),DIM={tab:[1280,800],pc:[1920,1080],tel:[915,412],carre:[1024,768],debout:[800,1280],teld:[412,915]};
const b=await pw.chromium.launch({args:['--no-sandbox']}),DR='playlist-modify-private';
const G=[['Léa',0],['Tom',2],['Inès',4],['Mamie Jo',6],['Hugo',3]];
async function un(nom){const[w,h]=DIM[nom],F=fauxSpotify({duree:200}),c=await b.newContext({viewport:{width:w,height:h},hasTouch:nom!=='pc',deviceScaleFactor:+(E.ECH||1)});await c.route(/spotify\.com|scdn\.co/,F.vers);
  await c.addInitScript(d=>{localStorage.setItem('st_cid','0123456789abcdef0123456789abcdef'.replace(/^.{6}/,(Math.random()*1e6|0).toString().padStart(6,'0')));localStorage.setItem('st_tok',JSON.stringify({access:'A',refresh:'R',exp:Date.now()+3600e3,droits:d}))},DR);
  const s=await c.newPage();s.setDefaultTimeout(40000);s.on('response',r=>r.status()===404&&console.log('404',r.url()));s.on('pageerror',e=>console.log('E',nom,e.message));s.on('console',m=>/error|warn/.test(m.type())&&console.log(nom,m.text().slice(0,300)));await s.goto(B+RL);await s.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.relaisOk>=0);
  const pose=(i,g,co=[])=>s.evaluate(([t,p,co])=>{const r=__ecran.JUKE.ajoute(t,p);for(const x of co)__ecran.JUKE.coeur(r.it.k,x,1)},[{id:F.CAT[i].id,ti:F.CAT[i].name,ar:F.CAT[i].artists.map(a=>a.name).join(', '),im:F.CAT[i].album.images[0].url.split('/').pop(),mi:F.CAT[i].album.images[2].url.split('/').pop(),d:200,x:0},{id:'inv'+g,n:G[g][0],c:G[g][1]},co]);
  const photo=async S=>{await s.screenshot({path:`/home/user/shots/m_${nom}_${S}${E.X||''}.jpg`,type:'jpeg',quality:88});console.log(nom,S)};let plein=false;
  const remplit=async()=>{if(plein)return;plein=true;await pose(+(E.I||0),0,['a1','a2','a3','a4']);for(const[i,g,co]of[[3,1,['a1','a2']],[8,2],[12,3,['a3']],[9,4],[1,0],[5,1],[6,2],[13,4]])if(i!==+(E.I||0))await pose(i,g,co)};
  for(const S of(E.S||'joue').split(',')){if(S==='vide'){await s.waitForTimeout(1500);await photo(S);continue}if(S==='depart'){await remplit();await s.waitForTimeout(2500);await photo(S);continue}
    await remplit();if(await s.evaluate(()=>__ecran.JUKE.ph!=='joue'&&__ecran.JUKE.ph!=='pause')){await s.evaluate(()=>__ecran.JUKE.demarre());await s.waitForFunction(()=>__ecran.JUKE.ph==='joue');F.P.t0-=70;await s.evaluate(()=>__ecran.JUKE.regarde());await s.waitForTimeout(4500)}
    if(S==='ajout'){await pose(10,3);await s.waitForTimeout(3000)}if(S==='commandes'){await s.evaluate(()=>document.body.classList.add('touche'));await s.waitForTimeout(700)}
    if(S==='pause'){await s.evaluate(()=>__ecran.JUKE.pause());await s.waitForTimeout(1200)}if(S==='jeu'){await s.evaluate(()=>__ecran.jeux.set('x',{t:performance.now()/1000,a:'Blind test au sol',s:1}));await s.waitForTimeout(3500)}
    if(S==='fiche'){await s.evaluate(()=>__ecran.ouvre());await s.waitForTimeout(1200)}
    if(S==='coeurs'){await s.evaluate(()=>{for(let i=0;i<7;i++)setTimeout(()=>__ecran.MUR.coeur(['#ff7ac0','#ffd23a','#3a7be8','#e8423a'][i%4]),i*180)});await s.waitForTimeout(1700)}
    if(S==='epuise'){await s.evaluate(()=>{const J=__ecran.JUKE;for(const i of J.suite()){i.e=2;i.jt=Date.now()-i.k*1000}J.regle('max',3)});await s.waitForTimeout(3000)}
    await photo(S)}
  await c.close()}
await Promise.all((E.F||'tab').split(',').map(un));await b.close();
