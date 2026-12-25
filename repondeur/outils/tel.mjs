/* Banc d'essai : une partie entière avec de vraies pages téléphone et un faux micro.
   Site servi sur le port 8800 depuis la racine du dépôt, relais MQTT local en websocket sur le port 8899.
     NT=3 node tel.mjs                    trois téléphones, une manche
   Variables : NT (téléphones), MANCHES (1), DUREE (secondes par message, 15), APPELS (messages par manche, 5), NIVEAU (niveau de
   départ, 1 à 4), PANNES=1 (voix déformées aux niveaux 3 et 4), PERTE=0.15 (part des morceaux de voix perdus par le relais), LOIN=1 (liaison directe comme par Internet : son allégé), VW, VH (taille de l'écran), ECRAN=mur|sol, SANS_DIRECT=1 (force le relais chiffré), SANS_MICRO=k (le
   téléphone k refuse le micro), MUET=k (le téléphone k ne dit rien), TARD=1 (un téléphone arrive pendant la partie), CAP=dossier des captures.
   Le faux micro émet un bip bref à chaque demi-seconde de l'heure de l'ordinateur : on retrouve ces bips dans les messages reçus
   par l'écran, ce qui mesure le décalage entre l'horloge de l'écran et celle des téléphones (colonne « écart »). */
import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
import fs from 'fs';
const E=process.env,NT=+(E.NT||3),VW=+(E.VW||1280),VH=+(E.VH||720),CAP=E.CAP||'/tmp/rp/cap',SITE=E.SITE||'http://127.0.0.1:8800/repondeur/',REL='ws://127.0.0.1:8899';
const REG={duree:+(E.DUREE||15),manches:+(E.MANCHES||1),appels:+(E.APPELS||5),lecture:1,pannes:+(E.PANNES??0)};
fs.mkdirSync(CAP,{recursive:true});
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--allow-loopback-in-peer-connection','--autoplay-policy=no-user-gesture-required']});
const erreurs=[];const suit=(p,n)=>{p.on('pageerror',e=>{erreurs.push(n+' : '+e.message);console.log('ERREUR',n,e.message)});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|Failed to load resource/.test(m.text())){erreurs.push(n+' : '+m.text());console.log('console',n,m.text())}})};
const ce=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:+(E.DPR||1)});const ecran=await ce.newPage();suit(ecran,'écran');
await ecran.addInitScript(r=>{localStorage.setItem('rp_reg',JSON.stringify(r))},REG);
await ecran.goto(SITE+'?relais='+encodeURIComponent(REL)+(E.ECRAN?'&ecran='+E.ECRAN:''));await ecran.waitForFunction(()=>window.JEU);await ecran.mouse.click(5,5);
/* on garde les messages bruts reçus par l'écran, pour mesurer où ils commencent */
await ecran.evaluate(n=>{window.__bruts=[];const vrai=SON.traite;SON.traite=(x,fe)=>{window.__bruts.push({x:Float32Array.from(x,v=>v/(x instanceof Int16Array?32768:1)),fe,T0:JEU.M&&JEU.M.T0});return vrai(x,fe)};if(n>1&&window.GEOGAME)GEOGAME.dep.n=n},+(E.NIVEAU||1));
const code=await ecran.evaluate(()=>JEU.code);console.log('code',code,'réglages',JSON.stringify(REG));
/* le faux micro */
const fauxMicro=([sansDirect,refuse,muet])=>{
  if(sansDirect)window.RTCPeerConnection=undefined;
  navigator.mediaDevices.getUserMedia=async c=>{if(refuse)throw new DOMException('refusé','NotAllowedError');
    const ctx=new AudioContext(),dest=ctx.createMediaStreamDestination(),g=ctx.createGain();g.gain.value=0;g.connect(dest);const o=ctx.createOscillator();o.frequency.value=700;o.connect(g);o.start();
    /* un peu de bruit de fond, comme une pièce */
    const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(muet?.0004:.003);const ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;ns.connect(dest);ns.start();
    let prochain=Math.ceil((performance.timeOrigin+performance.now())/500)*500;
    if(!muet)setInterval(()=>{const mur=performance.timeOrigin+performance.now();while(prochain<mur+300){const t=ctx.currentTime+(prochain-mur)/1000;if(t>ctx.currentTime){g.gain.setValueAtTime(.4,t);g.gain.setValueAtTime(0,t+.12)}prochain+=500}},50);
    window.__faux=1;return dest.stream}};
const NOMS=['Léa','Tom','Inès','Hugo','Manon','Paul','Zoé','Louis','Jade','Noé','Mamie','Papy'],tels=[];
async function entre(i){const c=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await c.newPage();suit(p,'tél '+i);
  await p.addInitScript(fauxMicro,[!!E.SANS_DIRECT,E.SANS_MICRO!==undefined&&+E.SANS_MICRO===i,E.MUET!==undefined&&+E.MUET===i]);await p.goto(SITE+'m.html?relais='+encodeURIComponent(REL)+(E.ECRAN?'&ecran='+E.ECRAN:'')+'#'+code+'-0');
  /* un relais qui perd des morceaux de voix : le téléphone doit les renvoyer jusqu'à ce que le message soit complet */
  if(E.LOIN)await p.evaluate(()=>{MANETTE.loin=true});
  if(E.PERTE)await p.evaluate(perte=>{const f=window.brancheRelais;window.brancheRelais=(...a)=>{const c=f(...a),pub=c.publish.bind(c);c.publish=(t,m,o,cb)=>{if(typeof m==='string'&&m.includes('"v":[')&&Math.random()<perte)return c;return pub(t,m,o,cb)};return c}},+E.PERTE);
  await p.fill('#nom',NOMS[i]);await p.click('#go');tels.push(p);return p}
const N0=E.TARD?NT-1:NT;for(let i=0;i<N0;i++)await entre(i);
const ph=()=>ecran.evaluate(()=>JEU.ph),attend=async(n,ms=60000)=>{await ecran.waitForFunction(x=>[].concat(x).includes(JEU.ph),n,{timeout:ms,polling:100})},dort=ms=>new Promise(r=>setTimeout(r,ms));
const cap=async n=>{await ecran.screenshot({path:CAP+'/'+n+'.jpg',quality:86,type:'jpeg'})},capT=async(i,n)=>{if(tels[i])await tels[i].screenshot({path:CAP+'/'+n+'.jpg',quality:82,type:'jpeg'})};
const clic=async p=>{const a=await p.$('#action:not([hidden]):not([disabled])');if(a)await a.click().catch(()=>{})};
await ecran.waitForFunction(n=>JEU.J.size>=n,N0,{timeout:20000});await dort(3500);
console.log('liaisons',await Promise.all(tels.map(p=>p.evaluate(()=>[MANETTE.direct?'directe':'relais',MANETTE.secret?'clé':'sans clé',MANETTE.MIC.ok?'micro':'sans micro',MANETTE.dec===null?'?':MANETTE.dec.toFixed(3)].join(' ')))));
await cap('1-accueil');await capT(0,'t1-accueil');
await clic(tels[0]);
for(let m=1;;m++){
  await attend(['manche','fin','rappel'],30000);if(await ph()!=='manche')break;await dort(1200);await cap(m+'-1-manche');await capT(0,'t'+m+'-1-manche');
  if(E.TARD&&m===1&&tels.length<NT){await entre(NT-1);console.log(' un téléphone arrive en cours de partie')}
  await attend('situation',20000);await dort(1500);await cap(m+'-2-situation');
  const M=await ecran.evaluate(()=>({no:JEU.M.no,tot:JEU.M.tot,niv:JEU.M.niv,q:JEU.M.S.q,ap:JEU.M.ap.map(a=>JEU.J.get(a.id).n+' : '+a.mots.join(', ')+(a.ton>=0?' | '+TONS[a.ton]:'')+(a.panne?' | '+a.panne:''))}));
  console.log('manche',M.no,'sur',M.tot,'niveau',M.niv,'|',M.q);for(const a of M.ap)console.log('  ',a);
  const idx=await Promise.all(tels.map(p=>p.evaluate(()=>!!MANETTE.appel)));const k0=idx.indexOf(true),k1=idx.indexOf(false);
  await capT(k0,'t'+m+'-2-situation');if(k1>=0)await capT(k1,'t'+m+'-2-auditeur');
  await dort(2500);for(const p of tels)await clic(p);
  await attend('sonne',40000);await dort(1500);await cap(m+'-3-sonne');await capT(k0,'t'+m+'-3-sonne');
  await ecran.waitForFunction(()=>JEU.ph!=='sonne'||JEU.now()-JEU.t0>JEU.M.tDec+1.5,null,{timeout:30000});await cap(m+'-3-annonce');
  await ecran.waitForFunction(()=>JEU.ph!=='sonne'||JEU.now()-JEU.t0>JEU.M.tBip+.3,null,{timeout:30000});await cap(m+'-3-bip');
  await attend('prise',30000);await ecran.evaluate(()=>{JEU.M.T0=JEU.t0});await dort(3600);await cap(m+'-4-prise');await capT(k0,'t'+m+'-4-prise');
  /* un téléphone sur deux raccroche avant la fin */
  await dort(2500);for(let i=0;i<tels.length;i+=2)await clic(tels[i]);await dort(900);await cap(m+'-4-prise-b');await capT(0,'t'+m+'-4-raccroche');
  await attend('envoi',60000);await dort(1300);await cap(m+'-5-envoi');
  await attend(['ecoute','vote','resultat'],30000);
  /* les messages reçus : durée, niveau, et l'écart des bips par rapport au début officiel de l'enregistrement */
  const R=await ecran.evaluate(()=>{const mur0=performance.timeOrigin+JEU.M.T0*1000;return{recus:JEU.M.ap.map(a=>JEU.J.get(a.id).n+' '+(a.clip?(a.clip.x?a.clip.dur.toFixed(2)+' s niveau '+a.clip.niveau.toFixed(3):'vide'):a.recu?'en traitement':'PAS REÇU')),
    bruts:window.__bruts.splice(0).map(c=>{const x=c.x,fe=c.fe;let max=0;for(const v of x)if(Math.abs(v)>max)max=Math.abs(v);const D=[];let calme=fe*.1;for(let i=0;i<x.length;i++){if(Math.abs(x[i])>max*.4){if(calme>=fe*.1)D.push(i);calme=0}else calme++}
      return{duree:+(x.length/fe).toFixed(2),fe,bips:D.length,ecarts:max<.02?[]:D.slice(0,40).map(i=>{const t=mur0+(i/fe-.12)*1000,m=((t%500)+500)%500;return Math.round(m>250?m-500:m)})}})}});
  console.log('  reçus :',R.recus.join(' | '));for(const r of R.bruts)console.log('  brut',r.duree+' s à '+r.fe+' Hz,',r.bips,'bips, écarts (ms)',r.ecarts.length?Math.min(...r.ecarts)+' à '+Math.max(...r.ecarts):'aucun');
  /* l'écoute : chacun touche des mots (tous pour les messages pairs, un seul auditeur pour les autres) */
  for(let k=0;;k++){await ecran.waitForFunction(k=>JEU.ph!=='ecoute'||(JEU.ec&&JEU.ec.k>=k),k,{timeout:90000,polling:100});if(await ph()!=='ecoute')break;
    await dort(1500);await cap(m+'-6-ecoute-'+(k+1)+'a');
    await ecran.waitForFunction(k=>JEU.ph!=='ecoute'||!JEU.ec||JEU.ec.k!==k||JEU.ec.etat!=='carte',k,{timeout:30000,polling:100});const etat=await ecran.evaluate(()=>JEU.ph==='ecoute'&&JEU.ec?JEU.ec.etat:'');
    if(etat==='joue'){await dort(1500);console.log('   message',k+1,await ecran.evaluate(()=>JEU.J.get(JEU.ec.a.id).n+', son '+(SON.marche()?'en marche':'coupé')+', panne « '+JEU.ec.a.panne+' », durée '+JEU.ec.j.dur.toFixed(1)+' s, niveau '+JEU.ec.j.niveau(JEU.now()-JEU.ec.tj).toFixed(2)));
      for(let i=0;i<tels.length;i++){const B=await tels[i].$$('#mots button.mot:not([disabled])');for(let j=0;j<B.length;j++)if(k%2===0?(i+j)%4!==3:i===tels.length-1&&j<2){await B[j].click().catch(()=>{});await dort(250)}}
      await dort(700);await cap(m+'-6-ecoute-'+(k+1)+'b');if(k===0){const au=await ecran.evaluate(()=>[...JEU.J.keys()].indexOf(JEU.ec.a.id));await capT(au===0?1:0,'t'+m+'-6-ecoute');await capT(au,'t'+m+'-6-auteur')}}
    else if(etat==='vide'){await dort(400);await cap(m+'-6-ecoute-'+(k+1)+'-vide')}}
  if(await ph()==='vote'){await dort(1200);await cap(m+'-7-vote');for(let i=0;i<tels.length;i++){const bs=await tels[i].$$('#choix button');if(bs.length)await bs[(i*7+m)%bs.length].click();if(i===0){await dort(300);await capT(0,'t'+m+'-7-vote')}}await dort(1200);await cap(m+'-7-vote-b')}
  await attend('resultat',40000);await dort(1300+REG.appels*800);await cap(m+'-8-verdict');await dort(1500);await capT(k0,'t'+m+'-8-verdict');
  /* les envois : combien d'essais par téléphone, et ce que l'écran a fini par recevoir */
  {const L=[];for(const p of tels)L.push(await p.evaluate(()=>(MANETTE.ENVOI.essais||0)+(MANETTE.ENVOI.recu?' reçu':' PAS REÇU')));
    console.log("  essais d'envoi :",L.join(' | '),"| à l'écran :",(await ecran.evaluate(()=>JEU.M.ap.map(a=>a.clip?(a.clip.x?'ok':'vide'):a.recu?'traitement':'MANQUE'))).join(' '))}
  console.log('  verdict :',await ecran.evaluate(()=>JEU.M.ap.map(a=>JEU.J.get(a.id).n+' '+a.ok.map(Number).join('')+' voix '+a.voix+' +'+a.pts+' « '+a.tampon+' »').join(' | ')));
  for(const p of tels)await clic(p)}
if(await ph()==='rappel'){await dort(1500);await cap('9-rappel-a');await dort(3500);await cap('9-rappel-b');await capT(0,'t9-rappel');await attend('fin',90000)}
await dort(1600);await cap('9-palmares');await capT(0,'t9-palmares');await capT(tels.length-1,'t9-palmares-b');
console.log('palmarès :',await ecran.evaluate(()=>JEU.palmares.map(([id,n])=>(JEU.J.get(id)?JEU.J.get(id).n:'?')+' '+n).join(', ')),'| messages par joueur :',await ecran.evaluate(()=>[...JEU.J.values()].map(p=>p.n+' '+p.faits).join(', ')));
console.log('erreurs :',erreurs.length?erreurs:'aucune');await b.close();
