// node tflip.mjs <niveau 1-6|fiche|fin> "t,t,…" [w h] [reg] [scale] : secondes après le lancement de la bille (négatif = annonce) ; "E+0.5" = après le début du prochain piège
import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');
const [,,niv,vues='3',w='1280',h='720',reg='{}',scale='1',suf='']=process.argv;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:+scale});
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|favicon/.test(m.text()))console.log(m.text().slice(0,1500))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));
await p.addInitScript(r=>{window.__banc=1;localStorage.setItem('flipper_reg',r)},reg);
const t0=Date.now();await p.goto('http://localhost:8811/flipper/');await p.waitForFunction(()=>!document.getElementById('go').disabled||!document.getElementById('panne').hidden,null,{timeout:280000});console.log('prêt',Date.now()-t0,'ms');
const nom=v=>`/tmp/fl_${niv}_${v}_${w}x${h}${suf}.jpg`,q=+scale>1?92:86;
if(niv==='fiche'){await p.evaluate(()=>{for(let i=0;i<300;i++)pas(1/60);R.render(sc,CAM)});await p.screenshot({path:nom('x'),type:'jpeg',quality:q})}
else{await p.evaluate(n=>{document.body.className='jeu calme';G.ph='jeu';P.on=true;lancePartie();n==='fin'?bravo():saute(+n-1)},niv);
  for(const v of vues.split(',')){const r=await p.evaluate(v=>{let g=0;const d=1/60,va=c=>{while(!c()&&g++<9000)pas(d)};
      if(v[0]==='E'){va(()=>SIM.E.some(e=>SIM.T>=e.t0+(+v.slice(1))&&SIM.T<e.fin+.4))}else if(v[0]==='T'){D.tilts=[SIM.T];va(()=>P.tilt>0);const z=G.clock+(+v.slice(1));va(()=>G.clock>=z)}else if(P.ph==='bravo'||P.ph==='gage')va(()=>P.t>=+v);else va(()=>SIM.T-D.t0>=+v);
      texte();document.getAnimations().forEach(a=>a.finish());R.render(sc,CAM);return[P.ph,(D?SIM.T-D.t0:0).toFixed(2),P.vuT&&P.vuT.b,SIM.B.map(b=>b.mode+' '+(b.dx||0).toFixed(1)+' '+(b.dz||0).toFixed(1)).join(' / '),R.info.render.calls,R.info.render.triangles].join(' | ')},v);console.log(v,r);await p.screenshot({path:nom(v),type:'jpeg',quality:q})}}
await b.close();
