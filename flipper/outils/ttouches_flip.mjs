// touches, Échap, changement de taille en pleine partie, boucle réelle sans banc
import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))});
await p.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.resolve()});await p.goto('http://localhost:8811/flipper/');await p.waitForFunction(()=>!document.getElementById('go').disabled,null,{timeout:60000});
const e=()=>p.evaluate(()=>[P.on,P.ph,P.k+1,(D?SIM.T-D.t0:0).toFixed(1),SIM.B.length,document.body.className,ac&&ac.state,ZIK.p].join(' '));
await p.click('#go');await p.waitForTimeout(1200);console.log('lancé',await e());await p.keyboard.press('ArrowRight');await p.waitForTimeout(4000);console.log('→ pendant annonce',await e());
await p.keyboard.press('ArrowRight');await p.waitForTimeout(600);console.log('→ bille suivante',await e());await p.keyboard.press('ArrowLeft');await p.waitForTimeout(600);console.log('←',await e());
for(let i=0;i<3;i++){await p.keyboard.press('ArrowRight');await p.waitForTimeout(700);if(i===2)console.log('→×'+(i+1),await e())}
await p.setViewportSize({width:500,height:500});await p.waitForTimeout(1800);console.log('carré',await e(),await p.evaluate(()=>TB.X.toFixed(2)));
await p.evaluate(()=>{window.__banc=1});await p.waitForTimeout(100);const m=await p.evaluate(()=>{const o=R.info.memory,av=[o.geometries,o.textures];for(let i=0;i<6;i++)refait();pas(.02);R.render(sc,CAM);return[av,[o.geometries,o.textures]]});console.log('mémoire après 6 remontages',JSON.stringify(m));
await p.evaluate(()=>{arret()});console.log('réglages',await e());await b.close();
