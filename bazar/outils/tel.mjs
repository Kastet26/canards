/* Une partie entière du bazar de minuit, avec de vraies pages téléphone jouées par des robots qui touchent les vrais boutons.
   node tel.mjs   (NT=téléphones  DUREE=0|1|2 express, normale, grand soir  MANCHE=0..4 manche de départ  LENT=n° du téléphone qui tape sans jamais valider
                   MUET=n° du téléphone qui ne touche à rien  ARRIVE=1 un retardataire  DEPART=1 un joueur s'en va  REJOUE=1 on relance à la fin  RETOUR=1 flèche gauche
                   pendant la deuxième manche  ECRAN=mur|sol  VW/VH taille de l'écran  CAP=dossier de captures  MAX=secondes)
   Site servi sur 8800 (python3 -m http.server 8800 à la racine du dépôt), relais aedes sur 8899 (broker.mjs).
   Sort en erreur si une page plante, si la partie ne va pas au bout, ou si une règle n'est pas respectée : trop cher = zéro point, le plus près sous le prix
   marque le plus, le prix payé aux soldes est celui que le téléphone affichait, les points du téléphone sont ceux de l'écran, rien ne se dévoile avant le prix,
   et le prix révélé est bien celui du relevé (prix.js). Les montants sont en centimes ; les robots tapent avec la virgule du pavé. */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const E=process.env,NT=+(E.NT||4),CAP=E.CAP||'',MAX=+(E.MAX||520),LENT=E.LENT===undefined?-1:+E.LENT,MUET=E.MUET===undefined?-1:+E.MUET,B='http://127.0.0.1:8800/bazar/',R='ws://127.0.0.1:8899',err=[],dort=t=>new Promise(r=>setTimeout(r,t));
if(CAP)require('fs').mkdirSync(CAP,{recursive:true});
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c0=await b.newContext({viewport:{width:+(E.VW||1280),height:+(E.VH||720)},deviceScaleFactor:CAP?1.5:1}),e=await c0.newPage();
const suit=(p,n)=>{p.on('pageerror',x=>err.push(n+' '+x.message+' '+(x.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404|ERR_/.test(m.text()))err.push(n+' console '+m.text().slice(0,200))})};suit(e,'écran');
await e.addInitScript(([d,m])=>{try{localStorage.setItem('bz_duree',d);localStorage.setItem('bz_manche',m);localStorage.removeItem('bz_vus');localStorage.removeItem('bz_record')}catch(x){}},[E.DUREE||'0',E.MANCHE||'0']);
await e.goto(`${B}?relais=${R}&ecran=${E.ECRAN||'mur'}`);await e.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:20000});await dort(800);const code=await e.evaluate(()=>__ecran.code);
const NOMS=['Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie','Bruno','Retard'],T=[];
async function telephone(i){const c=await b.newContext({viewport:{width:i%4===1?360:390,height:i%3===2?640:800},isMobile:true,hasTouch:true,deviceScaleFactor:CAP?2:1}),p=await c.newPage();suit(p,'tel'+i);
  await p.addInitScript(([n,i])=>{try{localStorage.setItem('cn_nom',n);localStorage.setItem('cn_coul',i%2?3:i)}catch(x){}},[NOMS[i],i]);await p.goto(`${B}m.html?relais=${R}&ecran=${E.ECRAN||'mur'}#${code}-0`);T[i]=p;await p.waitForFunction(()=>window.__manette);await p.click('#go');
  /* le robot vit dans la page du téléphone */
  await p.evaluate(([i,LENT,MUET])=>{const $=x=>document.getElementById(x),vis=x=>x&&!x.hidden&&!x.disabled&&x.offsetParent!==null,M=window.__manette;let der='',t0=0,fait={};window.__faits={};window.__tape={};const note=k=>window.__faits[k]=(window.__faits[k]||0)+1;
    const tape=(pave,v)=>{const L=[...$(pave).children];for(const ch of String(v))L.find(x=>x.textContent===ch).click()},saisie=c=>Math.floor(c/100)+(c%100?','+String(c%100).padStart(2,'0'):'');
    setInterval(()=>{const m=M.S;if(!m)return;const k=m.ph+m.k,t=performance.now();if(k!==der){der=k;t0=t;fait={}}const d=t-t0,on=M.page;
      if(on==='att'){if(!m.pr&&!fait.p&&d>500&&window.__pret){fait.p=1;$('pret').click();note('pret')}return}
      if(i===MUET)return;
      if(on==='msg'||on==='rep'){const x=document.querySelector('#'+on+' [data-suite]');if(vis(x)&&!fait.s&&d>(on==='rep'?2600:900)+i*150){fait.s=1;x.click();note('suite')}}
      else if(on==='prix'){if(!fait.m&&d>1500+i*600&&!m.ok){fait.m=1;const lo=m.lot?m.lot.reduce((a,x)=>a+x[3],0):m.lo,hi=m.lot?m.lot.reduce((a,x)=>a+x[4],0)*.6:m.hi,v=Math.max(1,Math.round(lo+(hi-lo)*Math.random()**2*.8));window.__tape[m.k]=v;tape('p_pave',saisie(v));note('tape');if(i!==LENT)setTimeout(()=>{$('p_ok').click();note('valide')},400)}}
      else if(on==='course'){if(!M.C.ok&&(!fait.t||t-fait.t>650+i*130)&&d>1200){fait.t=t;tape('k_pave',Math.max(1,Math.round((M.C.lo+M.C.hi)/200)));$('k_ok').click();note('essai')}}
      else if(on==='etiq'){if(!$('etiq').classList.contains('fini')&&(!fait.t||t-fait.t>450)&&d>1200){fait.t=t;const P=[...$('e_p').children],O=[...$('e_o').children],libre=P.filter(x=>!x.classList.contains('pris')),vide=O.filter(x=>!x.classList.contains('mis'));
          if(vide.length){if(!P.some(x=>x.classList.contains('choisi')))libre[Math.random()*libre.length|0].click();vide[Math.random()*vide.length|0].click();note('etiquette')}else if(i!==LENT&&vis($('e_ok'))){$('e_ok').click();note('range')}}}
      else if(on==='baisse'){const x=$('achat');if(!fait.at)fait.at=1500+Math.random()*13000;if(vis(x)&&!fait.b&&i!==LENT){if(!fait.t1)fait.t1=t;if(t-fait.t1>fait.at){fait.b=1;x.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));note('achat')}}}
      else if(on==='fin'){if(i===0&&window.__rejoue&&!fait.n&&d>1500){fait.n=1;$('encore').click();note('rejoue')}}},200)},[i,LENT,MUET])}
await Promise.all([...Array(NT)].map((_,i)=>telephone(i)));
await e.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:20000}).catch(()=>err.push('tous les téléphones ne sont pas entrés'));
let ncap=0;const photo=async(p,n)=>{if(CAP&&p)await p.screenshot({path:`${CAP}/${String(++ncap).padStart(2,'0')}-${n}.${p===e?'jpg':'png'}`,...(p===e?{quality:88,type:'jpeg'}:{})}).catch(()=>{})};
let fini=false;const dejaVu={},guets=[];
async function guetteTel(i){const p=T[i];while(!fini&&p&&!p.isClosed()){const k=await p.evaluate(()=>{const M=__manette,S=M.S||{},pg=M.page;return pg+(pg==='prix'?(S.lot?'-lot':'')+(S.ok?'-note':''):pg==='course'?(M.C.ok?'-trouve':M.C.ne?'-essai':''):pg==='etiq'?(S.ok?'-range':document.querySelector('#e_o .mis')?'-pose':''):pg==='baisse'?(S.ach?'-achete':M.ecr()-S.tb>0?'-baisse':''):pg==='rep'?'-'+S.q+(S.ok<0?'-suspense':'-'+S.ok):pg==='msg'?'-'+(S.gros||S.ti||''):'')}).catch(()=>null);
    if(k&&!dejaVu[i+k]){dejaVu[i+k]=1;await dort(450);await photo(p,'tel'+i+'-'+k.replace(/[^\w-]/g,''))}await dort(250)}}
async function guetteEcran(){while(!fini){const k=await e.evaluate(()=>{const X=__ecran,S=X.S,t=X.now()-S.t0;return S.ph+(S.ph.endsWith('rev')?(t>S.d.sus+.7?'':'-suspense'):S.ph==='annonce'?'-'+(S.m+1):S.ph==='baisse'?(X.now()>S.d.tb+4?'':'-avant'):S.ph==='fin'?(t>5?'-gage':''):'')+(t>1.6?'':'?')}).catch(()=>null);
    if(k&&!k.endsWith('?')&&!dejaVu['e'+k]){dejaVu['e'+k]=1;await photo(e,k)}await dort(300)}}
await dort(1200);await photo(e,'attente');await photo(T[0],'tel0-att');for(const p of T)await p.evaluate(()=>window.__pret=1);
if(CAP){guets.push(guetteEcran(),guetteTel(0));if(NT>2)guets.push(guetteTel(2))}
const etat=()=>e.evaluate(()=>{const X=__ecran,S=X.S,d=S.d;return{ph:S.ph,k:S.k,m:S.m,t:X.now()-S.t0,sus:d.sus||0,prix:d.o?d.o.p:d.somme||0,vrai:d.o?PRIX.p[d.o.id]:S.ph.startsWith('lot')&&d.L?d.L.reduce((a,x)=>a+PRIX.p[x.o.id],0):S.ph.startsWith('etiq')&&d.O?d.O.every(o=>o.p===PRIX.p[o.id])?-1:-2:0,B:d.B||null,
  J:[...X.J.values()].map(p=>({id:p.id,n:p.n,sc:p.sc,gain:p.gain||0,mi:p.mi,ok:p.ok,verd:p.verd,tr:p.trouve,ne:p.ne,ach:p.ach,eq:p.eq,bons:p.bons,abs:p.abs}))}}).catch(x=>{err.push('écran '+x.message.slice(0,100));return null});
const deb=Date.now(),vus={},somme={},eur=c=>{c=Math.round(c);const r=c%100;return((c-r)/100).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g,' ')+(r?','+String(r).padStart(2,'0'):'')+' €'};let der='',controle='',arrive=false,parti=false,retour=false,rejoue=0,nMUET='robot?';
const idT=async i=>T[i]&&!T[i].isClosed()?T[i].evaluate(()=>__manette.moi.id):null,IDS=await Promise.all(T.map((_,i)=>idT(i)));
for(;;){const s=await etat();if(!s)break;const cle=s.ph+s.k,J=s.J;
  if(cle!==der){der=cle;vus[s.ph]=(vus[s.ph]||0)+1;console.log(((Date.now()-deb)/1000).toFixed(1).padStart(6),s.ph.padEnd(11),'manche',s.m+1,s.prix?('prix '+s.prix).padEnd(12):''.padEnd(12),J.map(p=>p.n+' '+p.sc).join(' · '));
    if(s.ph==='classement'){await dort(900);
      for(let i=0;i<T.length;i++){if(!T[i]||T[i].isClosed())continue;const a=await T[i].evaluate(()=>document.getElementById('t_s').textContent.replace(/\s/g,'')),p=J.find(x=>x.id===IDS[i]);if(p&&a!==String(p.sc))err.push(`le téléphone de ${p.n} affiche ${a} points, l'écran ${p.sc}`)}}
    if(s.ph==='fin'){await dort(6500);const dern=J.slice().sort((a,b)=>a.sc-b.sc)[0],i=IDS.indexOf(dern.id);await photo(T[i>=0?i:0],'tel-fin-gage');await photo(T[IDS.indexOf(J.slice().sort((a,b)=>b.sc-a.sc)[0].id)]||T[0],'tel-fin-premier');
      for(const p of J)if(!p.abs&&somme[p.id]!==undefined&&Math.max(0,somme[p.id])!==p.sc&&!E.RETOUR&&!E.ARRIVE)err.push(`${p.n} : ${p.sc} points au total, mais ${somme[p.id]} gagnés manche après manche`);
      if(E.REJOUE&&!rejoue){rejoue=1;await T[0].evaluate(()=>window.__rejoue=1);for(const k in somme)delete somme[k]}else break}
    if(E.ARRIVE&&!arrive&&vus.annonce===2){arrive=true;await telephone(NT);IDS[NT]=await idT(NT);await T[NT].evaluate(()=>window.__pret=1);console.log('       un retardataire entre')}
    if(E.DEPART&&!parti&&vus.annonce===3){parti=true;await T[NT-1].context().close();console.log('       '+NOMS[NT-1]+' s’en va')}
    if(E.RETOUR&&!retour&&s.ph==='course'){retour=true;await dort(2500);await e.keyboard.press('ArrowLeft');console.log('       flèche gauche')}}
  /* avant le prix, rien ne doit se voir : ni sur les téléphones, ni dans les points envoyés */
  if(s.ph.endsWith('rev')&&s.t<s.sus-.6&&controle!==cle+'a'){controle=cle+'a';for(let i=0;i<T.length;i++){if(!T[i]||T[i].isClosed()||i===MUET)continue;const v=await T[i].evaluate(()=>({pg:__manette.page,ok:__manette.S.ok,sc:__manette.S.sc,gain:__manette.S.gain,ph:__manette.S.ph})),p=J.find(x=>x.id===IDS[i]);if(!p||v.ph!=='rep')continue;
      if(v.ok!==-1)err.push(`${p.n} voit son résultat avant le prix (${s.ph})`);if(p.gain&&v.sc!==p.sc-p.gain)err.push(`${p.n} : les points partent avant le prix (${s.ph})`)}}
  /* après le prix : les règles */
  if(s.ph.endsWith('rev')&&s.t>s.sus+.8&&controle!==cle+'b'){controle=cle+'b';const P=s.prix,L=J.filter(p=>!p.abs);for(const p of L)somme[p.id]=(somme[p.id]||0)+p.gain;
    if(s.vrai===-2||s.vrai>0&&s.vrai!==P)err.push(`le prix révélé (${P}) n'est pas celui du relevé (${s.vrai}) (${s.ph})`);
    if(s.ph==='jugerev'||s.ph==='lotrev'){const sous=L.filter(p=>p.mi!=null&&p.mi<=P).sort((a,b)=>b.mi-a.mi);for(const p of L){if(p.mi!=null&&p.mi>P&&p.gain)err.push(`${p.n} a dit ${p.mi} pour ${P} et marque ${p.gain}`);if(p.mi!=null&&p.mi<=P&&!p.gain)err.push(`${p.n} a dit ${p.mi} pour ${P} et ne marque rien`);if(p.mi==null&&p.gain)err.push(`${p.n} n'a rien dit et marque`)}
      if(sous[0]&&sous.some(p=>p.gain>sous[0].gain))err.push('le plus près sous le prix ne marque pas le plus ('+s.ph+')');
      for(let i=0;i<T.length;i++){if(!T[i]||T[i].isClosed()||i===MUET)continue;const v=await T[i].evaluate(k=>window.__tape[k-1],s.k),p=J.find(x=>x.id===IDS[i]);if(p&&v!==undefined&&p.mi!==v)err.push(`${p.n} a tapé ${v}, l'écran a retenu ${p.mi}`+(i===LENT?' (sans valider)':''))}}
    if(s.ph==='courserev')for(const p of L){if(p.tr&&p.gain<60)err.push(`${p.n} a trouvé et marque ${p.gain}`);if(!p.tr&&p.gain>30)err.push(`${p.n} n'a pas trouvé et marque ${p.gain}`)}
    if(s.ph==='etiqrev')for(const p of L){const c=(p.eq||[]).filter((x,i)=>x===s.B[i]).length;if(p.gain!==30*c+(c===4?40:0))err.push(`${p.n} : ${c} étiquettes justes et ${p.gain} points`)}
    if(s.ph==='baisserev'){for(const p of L){if(p.ach>P&&p.gain)err.push(`${p.n} a payé ${p.ach} pour ${P} et marque`);if(p.ach&&p.ach<=P&&!p.gain)err.push(`${p.n} a fait une affaire et ne marque rien`)}
      for(let i=0;i<T.length;i++){if(!T[i]||T[i].isClosed())continue;const p=J.find(x=>x.id===IDS[i]);if(!p||!p.ach)continue;const a=await T[i].evaluate(()=>document.getElementById('b_prix').textContent);if(a!==eur(p.ach))err.push(`${p.n} a vu « ${a} » en achetant, l'écran a compté ${eur(p.ach)}`)}}
    for(let i=0;i<T.length;i++){if(!T[i]||T[i].isClosed()||i===MUET)continue;const v=await T[i].evaluate(()=>({ph:__manette.S.ph,gain:__manette.S.gain,sc:__manette.S.sc})),p=J.find(x=>x.id===IDS[i]);if(p&&v.ph==='rep'&&(v.gain!==p.gain||v.sc!==p.sc))err.push(`${p.n} : le téléphone dit +${v.gain} (${v.sc}), l'écran +${p.gain} (${p.sc})`)}}
  if((Date.now()-deb)/1000>MAX){err.push('la partie ne va pas au bout ('+s.ph+')');break}await dort(250)}
if(E.REJOUE){await dort(3000);const s=await etat();if(!s||s.ph==='fin')err.push('« Rejouer » ne relance pas la partie');else console.log('       relancée : '+s.ph)}
fini=true;await Promise.all(guets);const F={};for(let i=0;i<T.length;i++)if(T[i]&&!T[i].isClosed())F[NOMS[i]]=await T[i].evaluate(()=>window.__faits).catch(()=>({}));console.log(JSON.stringify(F));console.log('étapes vues :',JSON.stringify(vus));
for(const k of['generique','annonce','lot','lotrev','fin'])if(!vus[k])err.push('étape jamais vue : '+k);
await b.close();if(err.length){console.log('ERREURS\n'+[...new Set(err)].join('\n'));process.exit(1)}console.log('partie complète sans erreur, '+((Date.now()-deb)/1000|0)+' s')
