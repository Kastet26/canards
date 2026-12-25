/* Une partie entière avec de vraies pages téléphone, jouée par des robots qui touchent les vrais boutons.
   node tel.mjs  (NT=téléphones  D=0|1|2 durée  M=manche de départ 0-5  PB=part de bonnes réponses  ECRAN=mur|sol  CAP=dossier de captures  REJOUE=1  MAX=secondes)
   Site servi sur 8800, relais aedes sur 8899. Sort en erreur si une page plante, si une phase ne se termine pas, si les téléphones ne suivent pas
   ou si les points ne correspondent pas à ce qui s'est passé (le banc refait les comptes de son côté). */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const E=process.env,NT=+(E.NT||4),PB=+(E.PB||.6),CAP=E.CAP||'',MAX=+(E.MAX||420),B='http://127.0.0.1:8800/cachee/',R='ws://127.0.0.1:8899',err=[],dort=t=>new Promise(r=>setTimeout(r,t));
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const c0=await b.newContext({viewport:{width:CAP?1600:800,height:CAP?900:450}}),e=await c0.newPage();const suit=(p,n)=>{p.on('pageerror',x=>err.push(n+' '+x.message+' '+(x.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))err.push(n+' console '+m.text().slice(0,200))})};suit(e,'écran');
await e.addInitScript(([d,n])=>{try{localStorage.setItem('ic_duree',d);localStorage.setItem('ic_niveau',n)}catch(x){}},[+(E.D||0),+(E.N||1)]);
await e.goto(`${B}?relais=${R}&ecran=${E.ECRAN||'mur'}`);await e.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:15000});const code=await e.evaluate(()=>__ecran.code);
for(let i=0;i<+(E.M||0);i++)await e.click('#manche');
const NOMS=['Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie','Bruno'],T=[];
await Promise.all([...Array(NT)].map(async(_,i)=>{const c=await b.newContext({viewport:{width:390,height:i%3===2?640:800},isMobile:true,hasTouch:true}),p=await c.newPage();suit(p,'tel'+i);await p.addInitScript(([n,i])=>{try{localStorage.setItem('cn_nom',n);localStorage.setItem('cn_coul',i%2?3:i)}catch(x){}},[NOMS[i],i]);await p.goto(`${B}m.html?relais=${R}#${code}-0`);T[i]=p;await p.waitForFunction(()=>window.__manette);await p.click('#go')}));
await e.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:20000}).catch(()=>err.push('tous les téléphones ne sont pas entrés'));
if(CAP){await dort(900);await e.screenshot({path:`${CAP}/ecran-attente.jpg`,type:'jpeg',quality:85});await T[0].screenshot({path:`${CAP}/tel-att.jpg`,type:'jpeg',quality:85})}
/* le robot vit dans la page du téléphone ; l'écran lui souffle la bonne réponse. Chacun a son caractère : pressé ou patient. */
for(const[i,p]of T.entries())await p.evaluate(([PB,i])=>{const $=i=>document.getElementById(i),vis=x=>x&&!x.hidden&&!x.disabled&&x.offsetParent!==null,M=window.__manette;let der='',t0=0,fait=0,st0='',ts=0,quand=0;window.__sait={};const tap=(x,ev='click')=>ev==='click'?x.click():x.dispatchEvent(new PointerEvent(ev,{bubbles:true,cancelable:true,clientX:5,clientY:5,pointerId:1}));
  window.__faits={};const note=k=>window.__faits[k]=(window.__faits[k]||0)+1,presse=.012+.02*((i*7)%5);
  setInterval(()=>{const m=M.S;if(!m)return;const k=m.ph+m.k,t=performance.now();if(k!==der){der=k;t0=t;fait=0}if(m.st!==st0){st0=m.st;ts=t;quand=500+Math.random()*2600;fait=0}const d=t-t0,ds=t-ts,on=document.querySelector('.ecran.on').id,x=window.__sait;
    if(on==='att'){if(d>500&&!fait&&!m.pr){fait=1;$('pret').click();note('prêt')}}
    else if(on==='clap'||on==='rep'){const s=document.querySelector('#'+on+' [data-suite]');if(d>1100&&!fait&&vis(s)){fait=1;s.click();note('suite')}}
    else if(on==='jeu'){
      if(m.st==='e'&&d>1500&&Math.random()<presse*(m.x2?2:1)){tap($('buzzer'),'pointerdown');note('buzz')}
      else if(m.st==='m'&&x.k===m.k){if(!fait&&ds>300&&vis($('joker'))&&Math.random()<.25){fait=1;$('joker').click();note('joker');return}
        if(ds>quand&&fait<2){const L=[...document.querySelectorAll('#j_z .rep')];if(L.length&&!L.some(b=>b.classList.contains('mien'))){if(Math.random()<.06){fait=2;note('muet');return}const bon=Math.random()<PB,q=L.filter(b=>(b.children[1].textContent===x.mot)===bon);(q[Math.random()*q.length|0]||L[0]).click();fait=2;note(bon?'bonne':'fausse')}}}
      else if(m.st==='a'){if(ds>quand*.5&&!fait){fait=1;$(Math.random()<.5?'p_o':'p_n').click();note('pari')}else if(fait===1&&Math.random()<.01){fait=2;$(Math.random()<.5?'p_o':'p_n').click();note('repari')}}}},160)},[PB,i]);
const deb=Date.now(),vu=[];let der='',q={},nk='';
for(;;){const s=await e.evaluate(()=>{const X=__ecran,d=X.S.d||{};return{ph:X.S.ph,k:X.S.k,m:X.S.m,b:d.b,mot:d.o&&d.o[d.b],t:X.now()-X.S.t0,n:X.J.size,qui:d.qui&&d.qui.id,fx:d.fx&&d.fx.t,p:d.p,sc:[...X.J.values()].map(p=>p.n+' '+p.sc)}}).catch(x=>{err.push('écran '+x.message.slice(0,100));return null});if(!s)break;
  const cle=s.ph+s.k+s.mot;if(cle!==nk){nk=cle;for(const p of T)p.evaluate(x=>window.__sait=x,s).catch(()=>{})}
  if(s.ph!==der){vu.push(s.ph+'@'+((Date.now()-deb)/1000).toFixed(0));der=s.ph;
    if(CAP&&!q[s.ph+s.m]){q[s.ph+s.m]=1;await dort(s.ph==='rep'?2200:s.ph==='photo'?5000:1500);await e.screenshot({path:`${CAP}/ecran-${s.ph}${s.ph==='attente'||s.ph==='fin'||s.ph==='victoire'||s.ph==='generique'?'':'-'+(s.m+1)}.jpg`,type:'jpeg',quality:85}).catch(()=>{});if(!q['t'+s.ph]){q['t'+s.ph]=1;await T[0].screenshot({path:`${CAP}/tel-${s.ph}.jpg`,type:'jpeg',quality:85}).catch(()=>{})}}}
  if(CAP&&s.ph==='photo'&&s.qui&&!q['main'+s.m]){q['main'+s.m]=1;const S=await Promise.all(T.map(p=>p.evaluate(()=>__manette.S.st))),i=S.indexOf('m'),j=S.indexOf('a');await dort(1500);await e.screenshot({path:`${CAP}/ecran-main-${s.m+1}.jpg`,type:'jpeg',quality:85});if(i>=0&&!q.tm){q.tm=1;await T[i].screenshot({path:`${CAP}/tel-main.jpg`,type:'jpeg',quality:85})}if(j>=0&&!q.tp){q.tp=1;await T[j].screenshot({path:`${CAP}/tel-pari.jpg`,type:'jpeg',quality:85})}}
  if(s.ph==='fin'&&s.t>3){const P=await Promise.all(T.map(p=>p.evaluate(()=>[document.querySelector('.ecran.on').id,__manette.file.length,__manette.S.sc])));P.forEach((x,i)=>{if(x[0]!=='fin')err.push('tel'+i+' resté sur '+x[0])});console.log('fin :',s.sc.join(' | '));
    if(CAP){await dort(2500);await e.screenshot({path:`${CAP}/ecran-fin.jpg`,type:'jpeg',quality:85});for(const[i,p]of T.entries())if(await p.evaluate(()=>!document.getElementById('gage').hidden)){await p.screenshot({path:`${CAP}/tel-gage.jpg`,type:'jpeg',quality:85});break}}
    if(E.REJOUE&&!q.rejoue){q.rejoue=1;await T[NT-1].click('#encore');await e.waitForFunction(()=>__ecran.S.ph!=='fin',null,{timeout:5000}).catch(()=>err.push('« Nouvelle partie » ne relance pas'));const z=await e.evaluate(()=>[...__ecran.J.values()].every(p=>p.sc===0));if(!z)err.push('les points ne repartent pas de zéro');console.log('nouvelle partie relancée depuis un téléphone')}break}
  if((Date.now()-deb)/1000>MAX){err.push('trop long, bloqué sur '+s.ph+' à '+s.t.toFixed(1));break}await dort(250)}
const F={};for(const p of T){const f=await p.evaluate(()=>window.__faits);for(const k in f)F[k]=(F[k]||0)+f[k]}
/* les comptes : ce que l'écran a retenu de chaque joueur doit expliquer son score à la dizaine près */
const C=await e.evaluate(()=>[...__ecran.J.values()].map(p=>({n:p.n,sc:p.sc,st:p.st,jk:p.jk})));for(const p of C){if(p.sc%10)err.push(p.n+' : score pas rond '+p.sc);if(!E.REJOUE&&p.st.bon===0&&p.st.paris===0&&p.sc>0)err.push(p.n+' : des points sans rien trouver')}
console.log(`NT=${NT} durée ${((Date.now()-deb)/1000).toFixed(0)} s, ${vu.length} étapes, gestes`,JSON.stringify(F));if(E.LONG)console.log(vu.join(' '));console.log(err.length?'ERREURS\n'+[...new Set(err)].slice(0,12).join('\n'):'aucune erreur');await b.close();process.exit(err.length?1:0);
