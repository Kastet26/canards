import {chromium} from 'playwright';
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const R='relais=ws://127.0.0.1:8899',err=[];
const tel=async(url,deja=true)=>{const c=await b.newContext({viewport:{width:400,height:860}});
  if(deja)await c.addInitScript(()=>{localStorage.setItem('cn_nom','Léa');localStorage.setItem('cn_id','abcd1234');localStorage.setItem('cn_coul','2');localStorage.setItem('geogame_entre',JSON.stringify({t:Date.now()}))});
  const p=await c.newPage();p.on('pageerror',e=>err.push(e.message));await p.goto(url);return p};
const txt=p=>p.evaluate(()=>({h:document.getElementById('humeur').textContent,s:document.getElementById('souci').hidden?'':document.getElementById('sTitre').textContent,mets:document.getElementById('mets').children.length,nom:document.getElementById('nomB').textContent}));
// 1. sans écran : message clair
let p=await tel('http://127.0.0.1:8800/bestiole/m.html?p=ABCD&'+R+'#WXYZ-0');await p.waitForTimeout(12500);console.log('sans écran',JSON.stringify(await txt(p)));await p.screenshot({path:'/tmp/souci-ecran.png'});
// 2. sans relais : message réseau
let q=await tel('http://127.0.0.1:8800/bestiole/m.html?p=ABCD&relais=ws://127.0.0.1:8777#WXYZ-0');await q.waitForTimeout(11500);console.log('sans relais',JSON.stringify(await txt(q)));await q.screenshot({path:'/tmp/souci-reseau.png'});
// 3. un écran s'ouvre : le téléphone déjà présenté entre seul, et celui qui attendait repart
const ce=await b.newContext({viewport:{width:1280,height:800}});const e=await ce.newPage();e.on('pageerror',x=>err.push('ecran '+x.message));await e.goto('http://127.0.0.1:8800/bestiole/?q=.38&'+R);
await e.waitForFunction(()=>window.__ecran&&__ecran.role==='chef',null,{timeout:40000});const code=await e.evaluate(()=>__ecran.code);
const r=await tel('http://127.0.0.1:8800/bestiole/m.html?p=ABCD&'+R+'#'+code+'-0');await r.waitForFunction(()=>__manette.V,null,{timeout:15000});await r.waitForTimeout(800);console.log('déjà présenté, écran ouvert',JSON.stringify(await txt(r)));
await r.click('#mets button',{force:true});await r.waitForTimeout(3500);console.log('mets lancé :',await r.evaluate(()=>document.getElementById('dit').textContent),'| écran voit',await e.evaluate(()=>JSON.stringify(__ecran.V&&__ecran.V.inv||Object.keys(__ecran.V||{}))).then(x=>x.slice(0,200)));
await r.screenshot({path:'/tmp/souci-ok.png'});
// 4. l'écran se ferme : le téléphone le dit ; il revient : ça repart
await e.close();await r.waitForTimeout(14000);console.log('écran fermé',JSON.stringify(await txt(r)));
const e2=await ce.newPage();await e2.goto('http://127.0.0.1:8800/bestiole/?q=.38&'+R);await r.waitForFunction(()=>document.getElementById('souci').hidden,null,{timeout:40000});console.log('écran rouvert',JSON.stringify(await txt(r)));
// 5. entrée normale par le prénom
const n=await tel('http://127.0.0.1:8800/bestiole/m.html?p=ABCD&'+R+'#'+code+'-0',false);await n.fill('#nom','Tom');await n.click('#go');await n.waitForFunction(()=>__manette.V,null,{timeout:15000});console.log('entrée par le prénom',JSON.stringify(await txt(n)));
console.log('erreurs :',err.length?err.join(' | '):'aucune');await b.close();
