/* Banc des liaisons du « Fantôme de la maison » : qui mène la partie, comment un écran en rejoint un autre, ce qui se passe quand l'un s'en va.
   Site sur http://127.0.0.1:8800, relais local sur ws://127.0.0.1:8899 (voir banc.mjs).   node liens.mjs   → rend 0 si tout est bon. */
import {createRequire} from 'module';
let chromium;try{({chromium}=await import('playwright'))}catch(e){({chromium}=createRequire('/opt/node-tools/node_modules/')('playwright'))}
const SITE=process.env.SITE||'http://127.0.0.1:8800/fantome/',RELAIS='ws://127.0.0.1:8899',Q='?ecran=mur&relais='+encodeURIComponent(RELAIS);
const b=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
let bons=0;const rates=[],vrai=(c,t)=>{if(c)bons++;else rates.push(t);console.log((c?'  ok  ':'  RATÉ  ')+t)};
const erreurs=[],note=(q,p)=>{p.on('pageerror',e=>erreurs.push(q+' : '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/GPU stall|ReadPixels|favicon/.test(m.text()))erreurs.push(q+' : '+m.text().slice(0,160))})};
const role=(p,r,t=12000)=>p.waitForFunction(r=>window.FA&&FA.role===r&&FA.vue,r,{timeout:t}).then(()=>true).catch(()=>false),fa=p=>p.evaluate(()=>({role:FA.role,code:FA.code,ph:FA.ph,ec:FA.vue&&FA.vue.ec,n:FA.J.size}));
const ecran=(c,q='')=>({viewport:{width:1280,height:720},...c});

console.log('1. Une maison (même navigateur) : le premier écran mène, les suivants le trouvent seuls');
const maison=await b.newContext(ecran()),A=await maison.newPage();note('A',A);await A.goto(SITE+'index.html'+Q);vrai(await role(A,'maitre'),'le premier écran mène la partie');
const B=await maison.newPage();note('B',B);await B.goto(SITE+'index.html'+Q);vrai(await role(B,'satellite'),'le deuxième le trouve et le suit');
const sol=await maison.newPage();note('sol',sol);await sol.goto(SITE+'index.html?ecran=sol&relais='+encodeURIComponent(RELAIS));vrai(await role(sol,'satellite'),'un écran au sol le suit aussi');
await A.waitForFunction(()=>FA.vue.ec.length===3,null,{timeout:8000}).catch(()=>{});let a=await fa(A);const pieces=a.ec.map(e=>e[1]);
vrai(a.ec.length===3&&new Set(pieces).size===3,'trois écrans, trois pièces différentes : '+pieces.join(', '));
const aCave=await A.evaluate(()=>!!FANTOME.GEO.cave);vrai(!aCave||pieces[2]==='cave','l’écran au sol montre la cave (vue de dessus)'+(aCave?'':' — pas encore d’images de cave'));
vrai((await fa(B)).code===a.code,'le QR code du deuxième écran mène à la même partie');

console.log('2. Un écran s’en va');
await B.close();await A.waitForFunction(()=>FA.vue.ec.length===2,null,{timeout:14000}).catch(()=>{});vrai((await fa(A)).ec.length===2,'l’écran fermé est retiré en une dizaine de secondes');

console.log('3. Un autre appareil (autre soirée) : il mène sa propre partie, puis on le relie');
const autre=await b.newContext(ecran()),C=await autre.newPage();note('C',C);await C.goto(SITE+'index.html'+Q);vrai(await role(C,'maitre'),'un appareil d’une autre soirée mène sa propre partie');
const cC=(await fa(C)).code;vrai(cC!==a.code,'avec son propre code ('+cC+' ≠ '+a.code+')');
await C.mouse.move(200,200);await C.click('#relier');await C.fill('#lcode',a.code.toLowerCase());await C.keyboard.press('Enter');
vrai(await role(C,'satellite'),'« Relier à un autre écran » + le code : il devient une pièce de la maison');
await A.waitForFunction(()=>FA.vue.ec.length===3,null,{timeout:8000}).catch(()=>{});vrai((await fa(A)).ec.length===3,'l’écran principal le compte');
await C.reload();vrai(await role(C,'satellite'),'après un rechargement, il reste relié');

console.log('4. Relier un écran avec un téléphone : on scanne les deux QR codes');
const tiers=await b.newContext(ecran()),D=await tiers.newPage();note('D',D);await D.goto(SITE+'index.html'+Q);await role(D,'maitre');const cD=(await fa(D)).code;
const tel=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true}),T=await tel.newPage();note('tél',T);
await T.goto(SITE+'m.html?p=ZZZZ&relais='+encodeURIComponent(RELAIS)+'&ecran=mur#'+a.code+'-0');await T.fill('#nom','Léa');await T.click('#go');
await A.waitForFunction(()=>FA.J.size===1,null,{timeout:8000}).catch(()=>{});vrai((await fa(A)).n===1,'le téléphone entre dans la partie');
await T.goto(SITE+'m.html?p=YYYY&relais='+encodeURIComponent(RELAIS)+'&ecran=mur#'+cD+'-0');await T.reload();
vrai(await T.evaluate(()=>document.getElementById('lie').classList.contains('on')),'devant le QR code d’un autre écran, il propose de le relier');
await T.click('#l_oui');vrai(await role(D,'satellite'),'l’écran scanné rejoint la partie du téléphone');
await T.waitForFunction(c=>location.hash.includes(c),a.code,{timeout:8000}).catch(()=>{});vrai((await T.evaluate(()=>location.hash)).includes(a.code),'le téléphone revient dans sa partie');

console.log('5. Deux écrans ouverts au même instant');
const duo=await b.newContext(ecran()),E1=await duo.newPage(),E2=await duo.newPage();note('E1',E1);note('E2',E2);await Promise.all([E1.goto(SITE+'index.html'+Q),E2.goto(SITE+'index.html'+Q)]);
await E1.waitForTimeout(9000);const r1=await fa(E1).catch(()=>({})),r2=await fa(E2).catch(()=>({}));vrai([r1.role,r2.role].sort().join()==='maitre,satellite','un seul mène, l’autre suit ('+r1.role+', '+r2.role+')');

console.log('6. L’écran principal s’en va');
await sol.bringToFront();await A.close();const repris=await sol.waitForFunction(()=>window.FA&&FA.role==='maitre',null,{timeout:26000}).then(()=>true).catch(()=>false);
const rC=await C.waitForFunction(()=>window.FA&&FA.role&&FA.vue,null,{timeout:20000}).then(()=>fa(C)).catch(()=>({}));
vrai(repris,'un écran resté seul reprend la main et mène une nouvelle partie');vrai(!!rC.role,'l’écran relié par code attend ou reprend aussi ('+rC.role+')');
vrai(!erreurs.length,'aucune erreur dans les pages'+(erreurs.length?' : '+erreurs.slice(0,4).join(' | '):''));
console.log(rates.length?'\n'+rates.length+' contrôle(s) raté(s) sur '+(bons+rates.length):'\nTout va bien : '+bons+' contrôles.');await b.close();process.exit(rates.length?1:0);
