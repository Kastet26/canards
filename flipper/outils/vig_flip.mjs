import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:960,height:720},deviceScaleFactor:1});await p.addInitScript(()=>{window.__banc=1});await p.goto('http://localhost:8811/flipper/');await p.waitForFunction(()=>!document.getElementById('go').disabled,null,{timeout:60000});
await p.addStyleTag({content:'#hud,#geogame-retour{display:none!important}'});
await p.evaluate(()=>{document.body.className='jeu calme';G.ph='jeu';P.on=true;lancePartie();saute(4)});
for(let i=0;i<4;i++){await p.evaluate(i=>{const c=()=>SIM.T-D.t0>=10+i*1.7&&CH.some(h=>haut(h,SIM.T));let g=0;while(!c()&&g++<4000)pas(1/60);R.render(sc,CAM)},i);await p.screenshot({path:`/tmp/vig${i}.jpg`,type:'jpeg',quality:92})}
const m=await b.newPage({viewport:{width:1280,height:900}});m.on('pageerror',e=>console.log('ERR menu',e.message));await m.goto('http://localhost:8811/menu.html?catalogue');const r=await m.evaluate(()=>{const a=document.querySelector('a.jeu[href="flipper/"]');a.scrollIntoView({block:'center'});return[a.dataset.rien,document.querySelectorAll('a.jeu').length]});console.log('menu',r);await m.waitForTimeout(400);await m.screenshot({path:'/tmp/menu.jpg',type:'jpeg',quality:80});
await b.close();
