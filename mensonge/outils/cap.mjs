// Captures de l'écran, état par état, avec de faux joueurs : S=attente|dossier|appel|recit|choixq|reponse|vote|folie|verdict|bilan|sond1|sond2|sond3|podium (ou tout)
// N=6 VW=1920 VH=1080 ECRAN=mur|sol V=1|0 (vérité ou mensonge) DOS=/tmp/cap ; site servi sur 8800
import{createRequire}from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');import fs from'fs';
const E=process.env,N=+(E.N||6),VW=+(E.VW||1920),VH=+(E.VH||1080),V=+(E.V??0),DOS=E.DOS||'/tmp/cap',L=(E.S||'attente,dossier,appel,recit,reponse,vote,folie,verdict,bilan,sond2,sond3,podium').split(',');fs.mkdirSync(DOS,{recursive:true});
const b=await chromium.launch(),p=await b.newPage({viewport:{width:VW,height:VH}});p.on('pageerror',e=>console.log('ERREUR',e.message));p.on('console',m=>m.type()==='error'&&!/ERR_|WebSocket/.test(m.text())&&console.log('console',m.text()));
await p.goto(`http://127.0.0.1:8800/mensonge/?ecran=${E.ECRAN||'mur'}&relais=ws://127.0.0.1:8899`);await p.waitForFunction(()=>MACHINE.pret);await p.waitForTimeout(900);await p.evaluate(()=>{document.body.classList.add('calme');__ecran.manuel(true);document.getElementById('barre').style.display='none';document.getElementById('geogame-barre')?.remove()});
const NOMS=['Marie','Paul','Zoé','Karim','Léa','Bastien','Mamie Jo','Hugo','Inès','Théo','Clémence','Oncle Bob'];
const vit=()=>p.evaluate(([N,NOMS])=>{for(let i=0;i<N;i++)__ecran.recoit('x/j/x',{id:'faux'+i,n:NOMS[i],c:i,s:__ecran.J.get('faux'+i)?.du||''})},[N,NOMS]);
const act=(i,m)=>p.evaluate(([i,m])=>__ecran.recoit('x/a/x',{id:'faux'+i,n:__ecran.J.get('faux'+i).brut,c:i,s:__ecran.J.get('faux'+i).du,k:Math.random().toString(36).slice(2),...m}),[i,m]);
const etat=()=>p.evaluate(()=>({ph:__ecran.ph,cur:__ecran.ma?.id,int:__ecran.ma?.inter,e:__ecran.e,v:__ecran.ma?.v}));
// n images de 33 ms, sans attendre l'horloge réelle
const joue=(sec)=>p.evaluate(s=>{const vrai=performance.now.bind(performance);let t=vrai();performance.now=()=>t;for(let i=0;i<s*30;i++){t+=33.3;__ecran.image()}performance.now=vrai;__ecran.avance(s-0)},sec);
const photo=async n=>{await p.evaluate(()=>__ecran.image());await p.screenshot({path:`${DOS}/${n}.jpg`,type:'jpeg',quality:88});console.log(n,JSON.stringify(await etat()))};
const mesure=(o)=>p.evaluate(o=>{const m=__ecran.ma;__ecran.recoit('x/d/x',{id:m.id,p:1,...o})},o),s=()=>[...Array(8)].map(()=>Math.round((Math.random()-.5)*70));
await vit();await p.waitForTimeout(300);await joue(2);if(L.includes('attente'))await photo('attente');
await act(0,{t:'go'});await p.evaluate(()=>__ecran.passe());await p.waitForTimeout(150);
for(let i=0;i<N-2;i++)await p.evaluate(([i,V])=>{const q=__ecran.J.get('faux'+i);__ecran.recoit('x/a/x',{id:q.id,n:q.brut,s:q.du,k:'s'+i,t:'scelle',i:q.opts[0],v:V})},[i,V]);await vit();await joue(1.6);if(L.includes('dossier'))await photo('dossier');
for(let i=N-2;i<N;i++)await p.evaluate(([i,V])=>{const q=__ecran.J.get('faux'+i);__ecran.recoit('x/a/x',{id:q.id,n:q.brut,s:q.du,k:'s'+i,t:'scelle',i:q.opts[0],v:V})},[i,V]);
await p.evaluate(()=>__ecran.passe());await vit();await joue(1.6);if(L.includes('appel'))await photo('appel');
await p.evaluate(()=>__ecran.passe());await vit();for(let i=0;i<9;i++){await mesure({h:.3+.05*i,s:s()});if(i%2)await p.evaluate(([i,N])=>{const L=[...__ecran.J.keys()].filter(k=>k!==__ecran.ma.id);__ecran.recoit('x/d/x',{id:L[i%L.length],r:i%3?1:-1})},[i,N]);await joue(.8)}if(L.includes('recit'))await photo('recit');
await p.evaluate(()=>__ecran.passe());await vit();await joue(.5);if(L.includes('choixq'))await photo('choixq');
await p.evaluate(()=>__ecran.passe());await vit();await mesure({h:.7,s:s()});await joue(1);if(L.includes('reponse'))await photo('reponse');
for(let i=0;i<8&&(await etat()).ph!=='vote';i++)await p.evaluate(()=>__ecran.passe());await vit();
await p.evaluate(N=>{let i=0;for(const q of __ecran.J.values())if(q.id!==__ecran.ma.id&&i++<N-2)__ecran.recoit('x/a/x',{id:q.id,n:q.brut,s:q.du,k:'v'+q.id,t:'vote',v:i%3?1:0,sur:i===2?1:0})},N);await joue(.7);if(L.includes('vote'))await photo('vote');
await p.evaluate(()=>__ecran.passe());await vit();await joue(4.6);if(L.includes('folie'))await photo('folie');await joue(2.2);await p.waitForTimeout(250);await joue(.6);if(L.includes('verdict'))await photo('verdict');
await p.evaluate(()=>__ecran.passe());await vit();await joue(1.7);if(L.includes('bilan'))await photo('bilan');
// la suite en passant, jusqu'au sondage puis au podium
let vuS=false;for(let i=0;i<160;i++){const q=await etat();if(q.ph==='podium')break;await vit();if(q.ph==='sond1'){await p.evaluate(()=>{for(const q of __ecran.J.values())__ecran.recoit('x/a/x',{id:q.id,n:q.brut,s:q.du,k:'o'+q.id+__ecran.so.i,t:'oui',v:q.c%2})});if(!vuS&&L.includes('sond1')){await joue(1);await photo('sond1')}}
  if(q.ph==='sond2'){await p.evaluate(()=>{for(const q of __ecran.J.values())__ecran.recoit('x/a/x',{id:q.id,n:q.brut,s:q.du,k:'c'+q.id+__ecran.so.i,t:'combien',nb:q.c%(__ecran.so.n+1)})});if(!vuS&&L.includes('sond2')){await joue(1);await photo('sond2')}}
  if(q.ph==='sond3'&&!vuS){vuS=true;await joue(3.2);await p.waitForTimeout(250);await joue(1.4);if(L.includes('sond3'))await photo('sond3')}
  if(q.ph==='vote')await p.evaluate(()=>{for(const q of __ecran.J.values())if(q.id!==__ecran.ma.id)__ecran.recoit('x/a/x',{id:q.id,n:q.brut,s:q.du,k:'w'+q.id+__ecran.ma.u,t:'vote',v:Math.random()<.5?1:0})});
  await p.evaluate(()=>__ecran.passe())}
await vit();await joue(1.2);if(L.includes('podium'))await photo('podium');await b.close();
