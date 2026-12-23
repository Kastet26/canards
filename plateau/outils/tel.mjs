/* Une émission entière avec de vraies pages téléphone, jouée par des robots qui touchent les vrais boutons.
   node tel.mjs  (NT=téléphones  D=0|1|2 durée  M=manche de départ 0-5  PB=part de bonnes réponses  ECRAN=mur|sol  CAP=dossier de captures  PHOTO=1  MAX=secondes)
   Site servi sur 8800, relais aedes sur 8899. Sort en erreur si une page plante, si une phase ne se termine pas ou si les téléphones ne suivent pas. */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const E=process.env,NT=+(E.NT||4),PB=+(E.PB||.7),CAP=E.CAP||'',MAX=+(E.MAX||240),B='http://127.0.0.1:8800/plateau/',R='ws://127.0.0.1:8899',err=[],dort=t=>new Promise(r=>setTimeout(r,t));
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c0=await b.newContext({viewport:{width:640,height:360}}),e=await c0.newPage();const suit=(p,n)=>{p.on('pageerror',x=>err.push(n+' '+x.message+' '+(x.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))err.push(n+' console '+m.text().slice(0,200))})};suit(e,'écran');
await e.addInitScript(([m,d])=>{window.__banc=1;try{localStorage.setItem('gp_manche',m);localStorage.setItem('gp_duree',d);localStorage.setItem('gp_niveau',0)}catch(x){}},[+(E.M||0),+(E.D||0)]);
await e.goto(`${B}?relais=${R}&ecran=${E.ECRAN||'mur'}`);await e.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:15000});const code=await e.evaluate(()=>__ecran.code);
const NOMS=['Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie','Bruno'],T=[];
await Promise.all([...Array(NT)].map(async(_,i)=>{const c=await b.newContext({viewport:{width:390,height:i%3===2?640:800},isMobile:true,hasTouch:true}),p=await c.newPage();suit(p,'tel'+i);await p.addInitScript(([n,i])=>{try{localStorage.setItem('cn_nom',n);localStorage.setItem('cn_coul',i%2?3:i)}catch(x){}},[NOMS[i],i]);await p.goto(`${B}m.html?relais=${R}#${code}-0`);T[i]=p;
  if(E.PHOTO&&i<2)await p.setInputFiles('#fichier',E.PHOTO);await p.waitForFunction(()=>window.__manette);await p.click('#go')}));
await e.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:20000}).catch(()=>err.push('tous les téléphones ne sont pas entrés'));
/* le robot vit dans la page du téléphone ; l'écran lui souffle la bonne réponse */
for(const p of T)await p.evaluate(PB=>{const $=i=>document.getElementById(i),vis=x=>x&&!x.hidden&&!x.disabled&&x.offsetParent!==null,M=window.__manette;let der='',t0=0,fait=0;window.__sait={};const tap=(x,ev='click')=>ev==='click'?x.click():x.dispatchEvent(new PointerEvent(ev,{bubbles:true,cancelable:true,clientX:5,clientY:5,pointerId:1}));
  window.__faits={};const note=k=>window.__faits[k]=(window.__faits[k]||0)+1;
  setInterval(()=>{const m=M.S;if(!m)return;const k=m.ph+m.k,t=performance.now();if(k!==der){der=k;t0=t;fait=0}const d=t-t0,on=document.querySelector('.ecran.on').id,x=window.__sait,bon=Math.random()<PB;
    if(M.givre.on&&d>300){const g=$('givre'),r=g.getBoundingClientRect();for(let i=0;i<60;i++){const ev=new PointerEvent(i?'pointermove':'pointerdown',{bubbles:true,cancelable:true,clientX:r.left+r.width*(i%10+.5)/10,clientY:r.top+r.height*((i/10|0)+.5)/6,pointerId:1});g.dispatchEvent(ev)}note('dégivre');return}
    if(on==='att'){if(d>500&&!fait&&!m.pr){fait=1;$('pret').click();note('prêt')}if(Math.random()<.15)tap(document.querySelector('#att [data-clap]'),'pointerdown')}
    else if(on==='clap'||on==='rep'||on==='camp'&&m.fin){const s=document.querySelector('#'+on+' [data-suite]');if(d>900&&!fait&&vis(s)){fait=1;s.click();note('suite')}}
    else if(on==='qcm'){if(!fait&&d>500&&m.jk&&Math.random()<.10){const j=[...$('q_j').children].filter(vis);if(j.length){j[Math.random()*j.length|0].click();note('joker')}}
      if(m.mi<0&&d>1500+Math.random()*2500&&x.k===m.k){const L=[...document.querySelectorAll('#q_z .rep')].map((b,i)=>[b,i]).filter(([b,i])=>!m.el.includes(i)),q=L.filter(([b,i])=>(i===x.b)===bon);(q[0]||L[0])[0].click();fait=1;note('réponse')}}
    else if(on==='buzz'){if(m.st==='e'&&m.ind.length&&d>2500&&Math.random()<.05){tap($('buzzer'),'pointerdown');note('buzz')}if(m.st==='m'&&d>300&&x.k===m.k){const L=[...document.querySelectorAll('#b_i .rep')];if(L.length&&!L.some(b=>b.classList.contains('mien'))){const i=L.findIndex(b=>(b.children[1].textContent===x.mot)===bon);L[Math.max(0,i)].click();note('énigme')}}}
    else if(on==='vf'){if(Math.random()<.35)tap($(Math.random()<.5?'v_v':'v_f'),'pointerdown');note('vf')}
    else if(on==='nb'){if(!fait&&d>900+Math.random()*2500){fait=1;const s=$('n_s');s.value=Math.random()*s.max|0;s.dispatchEvent(new Event('input'));setTimeout(()=>$('n_ok').click(),350);note('nombre')}}
    else if(on==='mise'){if(!fait&&d>700+Math.random()*1500){fait=1;$('m_j').children[Math.random()*4|0].click();note('mise')}}
    else if(on==='camp'){if(!fait&&d>600){fait=1;$('k_'+(Math.random()<.5?0:1)).click();note('camp')}}},180)},PB);
const deb=Date.now(),vu=[];let der='',cap=0,q={},nk='';
for(;;){const s=await e.evaluate(()=>{const X=__ecran,d=X.S.d||{};return{ph:X.S.ph,k:X.S.k,m:X.S.m,b:d.b,mot:d.o&&d.o[d.b],t:X.now()-X.S.t0,n:X.J.size,ph2:[...X.J.values()].filter(p=>p.img).length,sc:[...X.J.values()].map(p=>p.n+' '+p.sc)}}).catch(x=>{err.push('écran '+x.message.slice(0,100));return null});if(!s)break;
  const cle=s.ph+s.k+s.mot;if(cle!==nk){nk=cle;for(const p of T)p.evaluate(x=>window.__sait=x,s).catch(()=>{})}
  if(s.ph!==der){vu.push(s.ph+'@'+((Date.now()-deb)/1000).toFixed(0));der=s.ph;
    if(CAP&&!q[s.ph]){q[s.ph]=1;await dort(s.ph==='qcmrep'||s.ph==='nombrerep'||s.ph==='duelrep'?0:700);await T[0].screenshot({path:`${CAP}/tel-${s.ph}.jpg`,type:'jpeg',quality:85}).catch(()=>{})}
    if(CAP&&s.ph==='qcmrep'){await dort(1500);await T[0].screenshot({path:`${CAP}/tel-qcmrep2.jpg`,type:'jpeg',quality:85}).catch(()=>{})}}
  if(CAP&&s.ph==='buzz'&&!q.main){const i=(await Promise.all(T.map(p=>p.evaluate(()=>__manette.S.st)))).indexOf('m');if(i>=0){q.main=1;await T[i].screenshot({path:`${CAP}/tel-main.jpg`,type:'jpeg',quality:85})}}
  if(s.ph==='fin'&&s.t>2.5){const P=await Promise.all(T.map(p=>p.evaluate(()=>[document.querySelector('.ecran.on').id,__manette.file.length,__manette.S.sc])));P.forEach((x,i)=>{if(x[0]!=='fin')err.push('tel'+i+' resté sur '+x[0])});console.log('fin :',s.sc.join(' | '),s.ph2?'photos '+s.ph2:'');break}
  if((Date.now()-deb)/1000>MAX){err.push('trop long, bloqué sur '+s.ph+' à '+s.t.toFixed(1));break}await dort(250)}
const F={};for(const p of T){const f=await p.evaluate(()=>window.__faits);for(const k in f)F[k]=(F[k]||0)+f[k]}
console.log(`NT=${NT} durée ${((Date.now()-deb)/1000).toFixed(0)} s, ${vu.length} étapes, gestes`,JSON.stringify(F));if(E.LONG)console.log(vu.join(' '));console.log(err.length?'ERREURS\n'+[...new Set(err)].slice(0,12).join('\n'):'aucune erreur');await b.close();process.exit(err.length?1:0);
