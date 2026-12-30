/* Banc du « Fantôme de la maison » : un écran principal, des écrans en plus, des téléphones joués par des robots, une partie entière.
   Il faut le site sur http://127.0.0.1:8800 (python3 -m http.server 8800 à la racine) et un relais MQTT local sur ws://127.0.0.1:8899
   (cachee/outils/broker.mjs). Réglages par l'environnement :
     ECRANS=2 (1 à 4)  TELS=3 (1 à 12)  VITE=4 (accéléré)  ADRESSE=0.8 (chance qu'un robot trouve juste)  CAP=dossier (captures)  SOL=1 (le dernier écran est au sol)  TAILLE=1720x720 (fenêtre du deuxième écran, TAILLE0 pour le premier)
   node banc.mjs   → rend 0 si la partie va jusqu'au bilan sans erreur. */
import {createRequire} from 'module';import fs from 'fs';
let chromium;try{({chromium}=await import('playwright'))}catch(e){({chromium}=createRequire('/opt/node-tools/node_modules/')('playwright'))}
const E=process.env,ECRANS=+(E.ECRANS||2),TELS=+(E.TELS||3),VITE=+(E.VITE||4),ADRESSE=+(E.ADRESSE||.8),CAP=E.CAP||'',SOL=!!E.SOL,TAILLE=(([l,h])=>({width:+l,height:+h}))((E.TAILLE||'1720x720').split('x')),SITE=E.SITE||'http://127.0.0.1:8800/fantome/',RELAIS='ws://127.0.0.1:8899',DUREE=+(E.DUREE||600);
const b=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const erreurs=[],note=(q,p)=>{p.on('console',m=>{if(m.type()==='error'&&!/GPU stall|ReadPixels|favicon/.test(m.text()))erreurs.push(q+' : '+m.text().slice(0,200))});p.on('pageerror',e=>erreurs.push(q+' : '+e.message+' '+((e.stack||'').split('\n')[1]||'')))};
const maison=await b.newContext({viewport:(([l,h])=>({width:+l,height:+h}))((E.TAILLE0||'1600x900').split('x'))}),ecrans=[];
const url=(i)=>SITE+'index.html?ecran='+(SOL&&i===ECRANS-1&&i>0?'sol':'mur')+'&relais='+encodeURIComponent(RELAIS)+'&vite='+VITE;
for(let i=0;i<ECRANS;i++){const p=await maison.newPage();note('écran '+i,p);if(i===1)await p.setViewportSize(TAILLE);await p.goto(url(i));ecrans.push(p);
  await p.waitForFunction(i?'window.FA&&FA.role==="satellite"&&FA.vue':'window.FA&&FA.role==="maitre"&&FA.vue',null,{timeout:20000}).catch(()=>erreurs.push('écran '+i+' : pas de rôle ('+(i?'satellite':'maître')+' attendu)'))}
const M=ecrans[0],lis=()=>M.evaluate(()=>{const B=FA.B,g=B.g;return{ph:FA.ph,et:B.et,k:B.k,pris:B.pris,rest:B.rest,n:FA.J.size,sa:B.salles,r:g&&g.r,o:g&&g.o,en:g&&g.en,fu:B.fu&&{bon:B.fu.bon,ru:B.fu.ru,vers:B.fu.vers,ok:B.fu.ok,bes:B.fu.bes},code:FA.code,ec:FA.vue&&FA.vue.ec,signe:B.sg.some(s=>s[4]&2&&performance.now()/1000*FA.vite>s[2]+s[3]*.35),tenus:B.as.length,noir:!!(B.noir&&!B.noir[2])}});
await M.waitForFunction(n=>FA.vue&&FA.vue.ec.length>=n,ECRANS,{timeout:8000}).catch(()=>{});
let s=await lis();console.log('écrans :',JSON.stringify(s.ec),'· code',s.code);
if(s.ec.length!==ECRANS)erreurs.push('il manque des écrans : '+s.ec.length+' sur '+ECRANS);
if(new Set(s.ec.map(e=>e[1])).size!==Math.min(ECRANS,3+(SOL?1:0)))erreurs.push('les écrans devraient montrer des pièces différentes : '+s.ec.map(e=>e[1]));
const cap=async(nom)=>{if(!CAP)return;fs.mkdirSync(CAP,{recursive:true});for(let i=0;i<ecrans.length;i++)await ecrans[i].screenshot({path:CAP+'/'+nom+'-ecran'+i+'.jpg',type:'jpeg',quality:84});for(let i=0;i<Math.min(2,tels.length);i++)await tels[i].screenshot({path:CAP+'/'+nom+'-tel'+i+'.jpg',type:'jpeg',quality:84})};
/* les téléphones */
const tels=[],NOMS=['Léa','Tom','Inès','Hugo','Zoé','Malo','Jade','Noé','Lina','Axel','Rose','Paul'];
for(let i=0;i<TELS;i++){const c=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true}),p=await c.newPage();note('tél '+i,p);await p.goto(SITE+'m.html?p=ZZZZ&relais='+encodeURIComponent(RELAIS)+'&ecran=mur#'+s.code+'-0');await p.fill('#nom',NOMS[i]);if(i===0&&CAP){fs.mkdirSync(CAP,{recursive:true});await p.screenshot({path:CAP+'/accueil-tel0.jpg',type:'jpeg',quality:84})}await p.click('#go');tels.push(p)}
await M.waitForFunction(n=>FA.J.size>=n,TELS,{timeout:15000}).catch(()=>erreurs.push('tous les téléphones ne sont pas entrés'));
await M.waitForTimeout(1500);await cap('accueil');
await M.keyboard.press('ArrowRight');
/* un robot : il regarde ce que montre son téléphone et agit, avec ce que le banc sait de la partie */
const robot=(p,i,s)=>p.evaluate(({s,i,ADRESSE,VITE})=>{const $=q=>document.getElementById(q),R=window.ROBOT=window.ROBOT||{t:0,tient:0,rune:''};const now=performance.now();
  if(!$('jeu').classList.contains('on'))return $('bilan').classList.contains('on')?'bilan':'attente';
  const onglet=k=>{for(const b of $('onglets').children)if(b.dataset.k===k&&!b.classList.contains('choisi')){b.click();return true}return false};
  if($('hante').classList.contains('on'))return'hanté';
  if($('grille').classList.contains('on')){if($('grille').classList.contains('froid')||now<R.t)return'cache';R.t=now+(1500+Math.random()*3000+i*250)/Math.sqrt(VITE);const juste=Math.random()<ADRESSE,r=juste?s.r:s.sa[Math.random()*s.sa.length|0];if(onglet(r))return'onglet';
    const B=$('grille').children,j=juste?s.o:Math.random()*B.length|0;if(B[j])B[j].click();return'fouille '+r+' '+j}
  if(s.et==='asp'||s.et==='sonne'){if(onglet(s.r))return'onglet';const T=$('tenir'),ch=+(/scaleX\(([\d.]+)\)/.exec($('chauffe').firstChild.style.transform)||[0,0])[1];if(!$('asp').classList.contains('on'))return'?';
    if(T.classList.contains('grille')){R.tient=0;return'surchauffe'}
    if(!R.tient&&ch<.25+.1*i){T.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));R.tient=1}else if(R.tient&&ch>(i%4===3?1.1:.8)){T.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));R.tient=0}
    return R.tient?'aspire':'souffle'}
  R.tient=0;
  if($('runes').classList.contains('on')&&s.fu){if($('runes').classList.contains('fait'))return'rune faite';if(R.rune!==s.fu.ru.join()){R.rune=s.fu.ru.join();R.t=now+(1800+Math.random()*2500+i*300)/Math.sqrt(VITE)}if(now<R.t)return'rune…';
    const k=Math.random()<ADRESSE?s.fu.ru.indexOf(s.fu.bon):Math.random()*s.fu.ru.length|0;$('runes').children[k].click();return'rune '+k}
  return s.et},{s,i,ADRESSE,VITE}).catch(e=>'erreur '+e.message);
const t0=Date.now(),vus=new Set(),journal=[];let der='',fini=false,hanteVu=false;
while(Date.now()-t0<DUREE*1000){s=await lis();const cle=s.ph+(s.ph==='jeu'?' '+s.et:'');
  if(cle!==der){der=cle;if(E.BAVARD)console.log(cle);journal.push(((Date.now()-t0)/1000).toFixed(1)+' s  '+cle+(s.ph==='jeu'?'  fantôme '+(s.k+1)+'  pris '+s.pris+'  reste '+Math.round(s.rest)+' s':''))}
  const A=await Promise.all(tels.map((p,i)=>robot(p,i,s)));if(A.includes('hanté')&&!hanteVu){hanteVu=true;if(CAP)await tels[A.indexOf('hanté')].screenshot({path:CAP+'/hante-tel.jpg',type:'jpeg',quality:84})}
  /* une capture de chaque moment, au bon instant : le signe pendant qu'il brille, les rayons quand on aspire… */
  const quand={cache:s.signe,asp:s.tenus>0,sonne:s.tenus>0}[s.et],img=cle+(s.ph==='jeu'?(s.k>3?' fin':s.k===0?'':' x'):'');
  if(CAP&&!vus.has(img)&&!img.endsWith(' x')&&(s.ph!=='jeu'||quand===undefined||quand)){vus.add(img);if(s.ph!=='jeu'||quand===undefined)await M.waitForTimeout(s.et==='vol'?1300/VITE:s.et==='fuite'?900/VITE:500/VITE);await cap(String(vus.size).padStart(2,'0')+'-'+img.replace(/ /g,'-'))}
  if(s.ph==='bilan'){fini=true;await M.waitForTimeout(1200);await cap('bilan');break}
  await M.waitForTimeout(140)}
console.log(journal.join('\n'));
const fin=await M.evaluate(()=>({b:FA.B.bilan,J:[...FA.J.values()].map(p=>[p.n,p.st])}));console.log(JSON.stringify(fin));
if(!fini)erreurs.push('la partie n’est pas arrivée au bilan en '+DUREE+' s');
for(let i=1;i<ecrans.length;i++){const v=await ecrans[i].evaluate(()=>FA.vue&&FA.vue.ph);if(v!=='bilan')erreurs.push('écran '+i+' : n’affiche pas le bilan ('+v+')')}
console.log(erreurs.length?'ERREURS :\n'+erreurs.join('\n'):'Tout va bien : '+ECRANS+' écran(s), '+TELS+' téléphone(s), partie complète.');
await b.close();process.exit(erreurs.length?1:0);
