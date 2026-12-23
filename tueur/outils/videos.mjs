/* Banc : la planche des huit véhicules des caméras (pour vérifier qu'on distingue l'échelle et le phare éteint sur un téléphone). */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const b=await pw.chromium.launch({args:['--no-sandbox']}),p=await b.newPage({viewport:{width:1340,height:440}});p.on('pageerror',e=>console.log(e.message));
await p.goto('http://127.0.0.1:8800/tueur/m.html#ABCD-0');await p.waitForTimeout(600);
await p.evaluate(()=>{document.body.style.cssText='max-width:none;padding:8px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px';document.body.replaceChildren();
  for(let v=0;v<8;v++){const c=document.createElement('canvas');c.width=640;c.height=400;c.style.width='100%';document.body.append(c);__tel.image(c,v<4?0:4,[7+v*6,v,v%2?(v<4?'C':'U'):'G'])}});
await p.screenshot({path:process.env.SORTIE||'/home/user/banc/s/videos.jpg',type:'jpeg',quality:90});await b.close();
