/* Banc : une enquête entière avec de vraies pages téléphone (navigateurs sans tête) et un relais local.
   Les robots jouent par l'interface : ils interrogent les témoins, tiennent le doigt pendant les appels, règlent le filtre,
   épinglent la camionnette, puis un « cerveau » croise uniquement ce que les téléphones ont reçu. Quand il ne reste qu'un bâtiment,
   un robot propose l'assaut et les autres votent.
   NT=téléphones  ECRAN=sol|mur  VW,VH=taille de l'écran  FAUX=1 (un assaut raté d'abord)  PERD=1 (on laisse sonner minuit)
   DEPART=1 (un téléphone s'en va après le premier appel)  CAP=dossier des captures
   Il faut : le site sur http://127.0.0.1:8800 et un relais MQTT sur ws://127.0.0.1:8899 (aedes). */
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const ici=path.dirname(fileURLToPath(import.meta.url)),d=path.join(ici,'..');
const src=['donnees.js','ville.js','affaire.js'].map(f=>fs.readFileSync(path.join(d,f),'utf8').replace(/if\(typeof module[^\n]*\n?/g,'')).join('\n');
const {VILLE,NB,USAGES,ENIGMES,CAMERAS}=new Function(src+';return{VILLE,NB,USAGES,ENIGMES,CAMERAS}')();
const E=process.env,NT=+(E.NT||4),lieu=E.ECRAN||'sol',VW=+(E.VW||1280),VH=+(E.VH||720),CAP=E.CAP||'',R=E.RELAIS||'ws://127.0.0.1:8899';
const NOMS=['Geoffrey','Camille','Lucas','Emma','Nathan','Chloé','Hugo','Léa','Maxime','Manon','Jules','Inès'];
const b=await pw.chromium.launch({args:['--no-sandbox']});const errs=[],note=(q,p)=>{p.on('pageerror',e=>errs.push(q+': '+e.message+'\n'+(e.stack||'').slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/WebSocket|ERR_CONNECTION|favicon/.test(m.text()))errs.push(q+': '+m.text())})};
const ecran=await b.newPage({viewport:{width:VW,height:VH}});note('écran',ecran);
await ecran.goto(`http://127.0.0.1:8800/tueur/index.html?ecran=${lieu}&relais=${encodeURIComponent(R)}`);await ecran.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:15000});
const code=await ecran.evaluate(()=>__ecran.code),tels=[];
for(let i=0;i<NT;i++){const c=await b.newContext({viewport:{width:390,height:800},hasTouch:true,isMobile:true}),p=await c.newPage();note('tél '+i,p);
  await p.goto(`http://127.0.0.1:8800/tueur/m.html?relais=${encodeURIComponent(R)}${lieu==='mur'?'&ecran=mur':''}#${code}-0`);await p.fill('#nom',NOMS[i%12]);await p.click('#go');tels.push(p);await p.waitForTimeout(250)}
const ok=[];const verifie=(nom,cond,detail='')=>{ok.push([nom,!!cond]);console.log((cond?'  ok  ':'  RATÉ ')+nom+(detail?' : '+detail:''))};
const etat=()=>ecran.evaluate(()=>{const X=__ecran,S=X.S,A=X.A;return{ph:X.P.k,n:X.P.n,min:S&&S.min,ch:S&&S.ch,appel:S&&S.appel?S.appel.k:null,trace:S&&S.appel?S.appel.trace:0,ant:S?S.ant.length:0,br:S?S.bruits.length:0,dus:S?S.sons.length:0,labo:S?S.labo.length:0,raids:S&&S.raids,rates:S&&S.rates,prop:S&&S.prop?S.prop.b:null,assaut:S&&S.assaut?S.assaut.b:null,h:A&&A.h,reste:A&&A.reste,asp:X.G.asp,J:[...X.J.values()].map(p=>p.n+':'+p.L),pins:S?S.pins.length:0,gagne:X.P.d.gagne,gage:X.P.d.gage,msg:S&&S.msg?S.msg.t:''}});
const attend=async(f,sec,quoi)=>{const t0=Date.now();for(;;){const e=await etat();if(f(e))return e;if(Date.now()-t0>sec*1000){verifie('attente : '+quoi,false,JSON.stringify(e));return e}await ecran.waitForTimeout(200)}};
const clic=async(p,sel)=>{const l=p.locator(sel);if(await l.count()){await l.first().click({timeout:2000}).catch(()=>{});return true}return false};
const cap=async(nom,p=ecran)=>{if(CAP){await p.screenshot({path:`${CAP}/${nom}.jpg`,type:'jpeg',quality:85})}};
/* ---- l'accueil ---- */
let e=await attend(x=>x.J.length===NT,12,'tous les téléphones arrivés');verifie(NT+' téléphones à l’accueil',e.J.length===NT,e.J.join(' '));
await cap('1-accueil');if(CAP)await cap('1-tel-accueil',tels[0]);
for(const p of tels){await p.waitForSelector('#o_salle button.gros',{timeout:8000}).catch(()=>{});await clic(p,'#o_salle button.gros')}
e=await attend(x=>x.ph==='intro',12,'présentation');if(CAP){await ecran.waitForTimeout(600);await cap('2-tel-intro',tels[0])}
for(const p of tels)await clic(p,'#o_salle button.gros');
e=await attend(x=>x.ph==='jeu',40,'début de l’enquête');const asp=e.asp;verifie('pistes : les quatre sont tenues',['T','C','A','E'].every(k=>e.J.some(j=>j.split(':')[1].includes(k))),e.J.join(' '));
/* ---- ce que les téléphones savent ---- */
const lit=()=>Promise.all(tels.map(p=>p.isClosed()?null:p.evaluate(()=>({E:__tel.E,F:__tel.F,M:__tel.M,ong:__tel.ong})).catch(()=>null)));
function cerveau(D){const K={ech:null,phare:null,pas:[],vol:null,por:null,fam:null,eaux:null,f:{},cams:{},an:[],br:[]};
  for(const t of D){if(!t||!t.F)continue;const F=t.F,q=t.M.q||{};
    for(const[i,p,s,x]of F.T||[]){if(!(q[i]&1))continue;if(s==='ech')K.ech=x;if(s==='pas')K.pas.push(x);if(s==='vol')K.vol=x;if(s==='por')K.por=x}
    if(F.A){for(const f of F.A.f)K.f[f[0]]=f;if(F.A.vol)K.phare=F.A.vol[0];if(F.A.eaux)K.eaux=F.A.eaux}
    for(const[c,P]of F.C||[])K.cams[c]=P;
    for(const[k,L]of F.E||[])if(k===1)ENIGMES.forEach((V,fam)=>{if(V.some(v=>v[0]===L[1]))K.fam=fam});
    if(t.E){K.an=t.E.an||[];K.br=t.E.br||[]}}
  /* la camionnette : son dernier passage donne le quartier */
  K.q=null;if(K.ech!==null&&K.phare!==null&&Object.keys(K.cams).length===CAMERAS.length){const v=K.ech|K.phare<<1,P=[];for(const c in K.cams)for(const[t,vv,vers]of K.cams[c])if(vv===v)P.push([t,+c,vers]);P.sort((a,b)=>a[0]-b[0]);K.trajet=P;if(P.length)K.q=P.at(-1)[2]}
  K.reste=[...Array(NB).keys()].filter(b=>{const q=VILLE.qBat[b],f=K.f[b];
    for(const[a,lo,hi]of K.an){const dd=VILLE.dAnt(b,a,asp);if(dd<lo||dd>hi)return false}
    for(const[,br]of K.br)if(!VILLE.entend(b,asp).includes(br))return false;
    if(K.pas.includes(q))return false;if(K.q&&q!==K.q)return false;
    if(f){if(K.fam!==null&&USAGES[f[1]][1]!==K.fam)return false;if(K.vol!==null&&f[2]!==K.vol)return false;if(K.por!==null&&f[3]!==K.por)return false}
    if(K.eaux&&!K.eaux.includes(b))return false;return true});return K}
/* ---- les robots ---- */
async function robots(K){const D=await lit();
  for(const[i,p]of tels.entries()){const t=D[i];if(!t||!t.F)continue;const L=t.F.L;
    if(L.includes('T')){await p.evaluate(()=>__tel.va('T'));for(let k=0;k<20&&await clic(p,'#o_T button.doux');k++);}
    if(L.includes('E')){await p.evaluate(()=>{__tel.va('E');for(const cv of document.querySelectorAll('canvas.onde')){cv._r.value=__tel.cible(+cv.dataset.i)}})}
    if(L.includes('C')&&K&&K.trajet){for(const[tt,c]of K.trajet){const k=(t.F.C||[]).findIndex(x=>x[0]===c);if(k<0||t.M.pin.some(q=>q[0]===c&&q[1]===tt))continue;
        await p.evaluate(()=>__tel.va('C'));await p.locator('#o_C .puces').first().locator('button').nth(k).click();const j=t.F.C[k][1].findIndex(x=>x[0]===tt);await p.locator('#o_C .puces').nth(1).locator('button').nth(j).click();await clic(p,'#o_C .epingle:not(.mis)')}}}}
async function appel(k){let e=await attend(x=>x.appel===k,30,'appel '+(k+1));const D=await lit(),iE=D.findIndex(t=>t&&t.F&&t.F.L.includes('E')),p=tels[iE];
  await p.waitForSelector('#b_trace',{timeout:5000}).catch(()=>{});verifie(`appel ${k+1} : le téléphone d’écoute a basculé sur son onglet`,await p.locator('#b_trace').isVisible().catch(()=>false));
  if(k===0&&CAP){await ecran.waitForTimeout(5200);await cap('3-appel');await cap('3-tel-ecoute',p)}
  await p.dispatchEvent('#b_trace','pointerdown',{pointerId:1,bubbles:true}).catch(()=>{});
  e=await attend(x=>x.appel!==k||x.trace>=1,40,'localisation');verifie(`appel ${k+1} : localisé en tenant le doigt`,e.trace>=1||e.ant>k,'trace '+e.trace);
  e=await attend(x=>x.appel===null,40,'fin de l’appel '+(k+1));e=await attend(x=>x.ant>k,8,'anneau '+(k+1));verifie(`appel ${k+1} : anneau sur la carte`,e.ant===k+1);await ecran.waitForTimeout(700)}
let K=null;
async function chapitre(k){await appel(k);for(let i=0;i<3;i++){K=cerveau(await lit());await robots(K);await ecran.waitForTimeout(1300)}K=cerveau(await lit());const e=await etat();
  console.log(`  après l’appel ${k+1} : restent ${K.reste.map(x=>x+1).join(',')} (prévu ${e.reste[k]}) · halos ${e.br} · épingles ${e.pins} · quartier ${K.q||'?'} · famille ${K.fam}`);
  verifie(`appel ${k+1} : la cachette est toujours parmi les possibles`,K.reste.includes(e.h));return e}
e=await chapitre(0);
if(CAP){await cap('4-jeu');const D=await lit();for(const k of'TCAX'){const i=k==='X'?0:D.findIndex(t=>t&&t.F&&t.F.L.includes(k));await tels[i].evaluate(k=>__tel.va(k),k);await tels[i].waitForTimeout(300);await cap('4-tel-'+k,tels[i])}}
if(E.DEPART&&NT>1){await tels[NT-1].context().close();e=await attend(x=>x.J.filter(j=>j.split(':')[1]).length===NT-1,30,'départ pris en compte');const tenues=e.J.map(j=>j.split(':')[1]).join('');verifie('départ : les pistes sont redistribuées',['T','C','A','E'].every(k=>tenues.includes(k)),e.J.join(' '));await ecran.waitForTimeout(2500)}
if(E.FAUX){const faux=[...Array(NB).keys()].find(x=>x!==e.h),p=tels[0];await p.evaluate(()=>__tel.va('X'));await clic(p,'#o_X .gros.rouge');await p.locator('#o_X .seize').nth(1).locator('button').nth(faux).click();await clic(p,'#o_X .pile .gros.rouge');
  if(NT>1){await attend(x=>x.prop===faux,6,'proposition reçue');if(CAP){await tels[1].waitForTimeout(500);await cap('5-tel-vote',tels[1]);await cap('5-vote')}for(const q of tels.slice(1))if(!q.isClosed()){await q.waitForSelector('#alerte .gros',{timeout:4000}).catch(()=>{});await clic(q,'#alerte .gros:not(.rouge)')}}
  e=await attend(x=>x.assaut===faux,8,'assaut lancé');const m0=e.min;if(CAP){await ecran.waitForTimeout(4000);await cap('5-assaut')}e=await attend(x=>x.rates&&x.rates.includes(faux),16,'assaut raté');verifie('assaut raté : pénalité et équipe en moins',e.raids===2&&e.min>=m0+24,`équipes ${e.raids}, +${(e.min-m0).toFixed(1)} min`);
  e=await attend(x=>x.appel==='rate',10,'le Corbeau se moque');await attend(x=>x.appel===null,30,'fin de la moquerie')}
if(E.PERD){await ecran.evaluate(()=>{__ecran.S.min=179.7});e=await attend(x=>x.ph==='fin',160,'minuit');verifie('minuit : partie perdue avec un gage',e.gagne===false&&!!e.gage,e.gage);if(CAP){await ecran.waitForTimeout(7000);await cap('6-perdu');await cap('6-tel-perdu',tels[0])}}
else{for(let k=1;k<4&&K.reste.length>1;k++){await ecran.evaluate(k=>{const X=__ecran;X.S.min=Math.max(X.S.min,[0,45,90,135][k]-.3)},k);e=await chapitre(k)}
  verifie('le cerveau n’a plus qu’un bâtiment, et c’est la cachette',K.reste.length===1&&K.reste[0]===e.h,`restent ${K.reste.map(x=>x+1)}, cachette ${e.h+1}, appels ${e.ch}`);verifie('pas de certitude avant le troisième appel',e.ch>=3||e.reste[e.ch-1]===1,'appels '+e.ch);
  verifie('la camionnette est épinglée sur la carte',e.pins>=2,'épingles '+e.pins);
  const cible=K.reste.length===1?K.reste[0]:e.h,i0=tels.findIndex(p=>!p.isClosed()),p=tels[i0];await p.evaluate(()=>__tel.va('X'));await clic(p,'#o_X .gros.rouge');await p.locator('#o_X .seize').nth(1).locator('button').nth(cible).click();await clic(p,'#o_X .pile .gros.rouge');
  const vivants=tels.filter(q=>!q.isClosed());if(vivants.length>1){await attend(x=>x.prop===cible,6,'proposition reçue');for(const q of vivants.slice(1)){await q.waitForSelector('#alerte .gros',{timeout:4000}).catch(()=>{});await clic(q,'#alerte .gros:not(.rouge)')}}
  e=await attend(x=>x.ph==='fin',25,'assaut final');verifie('assaut réussi : le Corbeau est arrêté',e.gagne===true);if(CAP){await ecran.waitForTimeout(7500);await cap('6-gagne');await cap('6-tel-gagne',p)}}
/* ---- la suite s'enchaîne seule ---- */
for(const p of tels)if(!p.isClosed())await clic(p,'#o_salle button.gros');
e=await attend(x=>x.ph==='attente',60,'retour à l’accueil');verifie('retour à l’accueil tout seul',e.ph==='attente');
for(const p of tels)if(!p.isClosed())await clic(p,'#o_salle button.gros');e=await attend(x=>x.ph==='intro',15,'deuxième enquête');verifie('une deuxième enquête démarre',e.ph==='intro');
const rates=ok.filter(o=>!o[1]).length;console.log(`${NT} téléphones, ${lieu} : ${ok.length-rates} contrôles sur ${ok.length} passés`+(errs.length?'\nERREURS DE PAGE\n'+[...new Set(errs)].slice(0,8).join('\n'):' · aucune erreur de page'));await b.close();process.exit(rates||errs.length?1:0);
