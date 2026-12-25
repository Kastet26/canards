/* Banc d'essai : une séance entière avec de vraies pages téléphone et un faux micro qui « parle » (des bouffées de son au rythme
   de syllabes, par mots, avec des silences). Site servi sur le port 8800 depuis la racine du dépôt, relais MQTT local en websocket
   sur le port 8899.
     NT=4 node tel.mjs                 quatre téléphones, un discours chacun
   Variables : NT (téléphones), DISCOURS (0 = chacun son tour), PHRASES, VW, VH (taille de l'écran), ECRAN=mur|sol,
   SANS_DIRECT=1 (force le relais chiffré), SANS_MICRO=k (le téléphone k refuse le micro), MOTS=0, CONSIGNES=0, JOURNAL=0,
   PASSE=1 (personne ne touche « J'ai fini » : les durées maximales font avancer), PAYS=n et INV=n (premier pays, premier invité), PERTE=0.15 (l'écran perd cette part des morceaux de voix venus du relais : avec SANS_DIRECT=1), FAIBLE=0.01 (le faux micro est multiplié par ce nombre : un téléphone au micro très faible), DIRECT_MUET=1 (la liaison directe s'ouvre mais ne laisse rien passer), DEPART=k (le téléphone k s'en va pendant le
   deuxième discours), CAP=dossier des captures, DPR=2 (captures nettes de l'écran), LENT=1 (laisse courir toutes les durées). */
import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
import fs from 'fs';
const E=process.env,NT=+(E.NT||4),VW=+(E.VW||1280),VH=+(E.VH||720),CAP=E.CAP||'/tmp/tr',SITE=E.SITE||'http://127.0.0.1:8800/traducteur/',REL='ws://127.0.0.1:8899';
fs.mkdirSync(CAP,{recursive:true});
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--allow-loopback-in-peer-connection','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader']});
const erreurs=[];const suit=(p,n)=>{p.on('pageerror',e=>{erreurs.push(n+' : '+e.message);console.log('ERREUR',n,e.message)});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|Failed to load resource/.test(m.text())){erreurs.push(n+' : '+m.text());console.log('console',n,m.text())}})};
const ce=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:+(E.DPR||1)});const ecran=await ce.newPage();suit(ecran,'écran');
if(E.PAYS!==undefined)await ecran.addInitScript(s=>{localStorage.setItem('tr_suite',JSON.stringify(s))},{pays:[+E.PAYS],inv:[+(E.INV||0)]});
await ecran.addInitScript(r=>{localStorage.setItem('tr_reg',JSON.stringify(r))},{discours:+(E.DISCOURS||0),phrases:+(E.PHRASES||4),mots:+(E.MOTS??1),consignes:+(E.CONSIGNES??1),journal:+(E.JOURNAL??1),lecture:1});
await ecran.goto(SITE+'?relais='+encodeURIComponent(REL)+(E.ECRAN?'&ecran='+E.ECRAN:''));await ecran.waitForFunction(()=>window.JEU);await ecran.mouse.click(5,5);
const code=await ecran.evaluate(()=>JEU.code);console.log('code',code);if(E.PERTE)await ecran.evaluate(p=>{window.__perte=p},+E.PERTE);
/* le faux micro : une voix de synthèse très simple, par syllabes */
const fauxMicro=([sansDirect,refuse,graine,faible,muet])=>{
  if(sansDirect)window.RTCPeerConnection=undefined;if(muet)RTCDataChannel.prototype.send=function(){};
  navigator.mediaDevices.getUserMedia=async()=>{if(refuse)throw new DOMException('refusé','NotAllowedError');
    const ctx=new AudioContext(),sortie=ctx.createMediaStreamDestination(),dest=ctx.createGain();dest.gain.value=faible;dest.connect(sortie);const g=ctx.createGain();g.gain.value=0;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=900;f.Q.value=.8;const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=130+graine*23;o.connect(f);f.connect(g);g.connect(dest);o.start();
    const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*.003;const ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;ns.connect(dest);ns.start();
    let t=ctx.currentTime+.3,reste=0;window.__syl=0;
    setInterval(()=>{while(t<ctx.currentTime+.4){if(reste<=0){reste=1+Math.floor(Math.random()*4);t+=Math.random()<.2?1.4:.42}
        g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.02);g.gain.setValueAtTime(.5,t+.1);g.gain.linearRampToValueAtTime(0,t+.14);o.frequency.setValueAtTime(130+graine*23+Math.random()*60,t);t+=.21;reste--;window.__syl++}},50);
    window.__faux=1;return sortie.stream}};
const NOMS=['Léa','Tom','Inès','Hugo','Manon','Paul','Zoé','Louis','Jade','Noé','Mamie','Papy'],tels=[],ids=[];
for(let i=0;i<NT;i++){const c=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await c.newPage();suit(p,'tél '+i);
  await p.addInitScript(fauxMicro,[!!E.SANS_DIRECT,E.SANS_MICRO!==undefined&&+E.SANS_MICRO===i,i,+(E.FAIBLE||1),!!E.DIRECT_MUET]);await p.goto(SITE+'m.html?relais='+encodeURIComponent(REL)+(E.ECRAN?'&ecran='+E.ECRAN:'')+'#'+code+'-0');
  await p.fill('#nom',NOMS[i]);await p.click('#go');tels.push(p);ids.push(await p.evaluate(()=>localStorage.getItem('cn_id')))}
const attend=async(n,ms=70000)=>{await ecran.waitForFunction(x=>[].concat(x).includes(JEU.ph),n,{timeout:ms,polling:100});return ecran.evaluate(()=>JEU.ph)},dort=ms=>new Promise(r=>setTimeout(r,ms));
const cap=async n=>{await ecran.screenshot({path:CAP+'/'+n+'.jpg',quality:85,type:'jpeg'})},capT=async(i,n)=>{if(tels[i]&&!tels[i].isClosed())await tels[i].screenshot({path:CAP+'/'+n+'.jpg',quality:85,type:'jpeg'})};
const tel=id=>tels[ids.indexOf(id)],vivant=p=>p&&!p.isClosed(),clic=async(p,s)=>{if(vivant(p))await p.click(s,{timeout:4000}).catch(e=>console.log('  clic manqué',s,e.message.split('\n')[0]))};
await ecran.waitForFunction(n=>JEU.J.size>=n,NT,{timeout:20000});await dort(3500);
console.log('liaisons',await Promise.all(tels.map(p=>p.evaluate(()=>[MANETTE.direct?'directe':'relais',MANETTE.secret?'clé':'sans clé',MANETTE.MIC.ok?'micro':'sans micro'].join(' ')))));
await cap('1-accueil');await capT(0,'t-1-accueil');
await clic(tels[0],'#action');await attend('prepa',15000);
const tot=await ecran.evaluate(()=>JEU.tot);console.log('discours prévus',tot);
for(let k=1;;k++){
  await attend('prepa',40000);await dort(700);const D=await ecran.evaluate(()=>({u:JEU.disc.u,o:JEU.disc.o,i:JEU.disc.i,N:JEU.disc.N,no:JEU.disc.no,pays:PAYS[JEU.disc.p].nom,nom:JEU.disc.nom,mi:JEU.disc.mi}));
  const O=tel(D.o),I=tel(D.i),Sp=tels.filter((p,j)=>vivant(p)&&ids[j]!==D.o&&ids[j]!==D.i);
  console.log('discours',D.no,'|',D.nom,'|',D.pays,'| orateur',NOMS[ids.indexOf(D.o)],'| interprète',NOMS[ids.indexOf(D.i)],'| pièges',Object.values(D.mi).map(m=>m[0]).join(''));
  await cap(k+'-1-prepa');await capT(ids.indexOf(D.o),'t-'+k+'-1-orateur');if(I!==O)await capT(ids.indexOf(D.i),'t-'+k+'-1-interprete');if(Sp[0])await Sp[0].screenshot({path:CAP+'/t-'+k+'-1-piege.jpg',quality:85,type:'jpeg'});if(Sp[1])await Sp[1].screenshot({path:CAP+'/t-'+k+'-1-piege-b.jpg',quality:85,type:'jpeg'});
  /* le public tend ses pièges : le premier tape son propre mot, les autres prennent une carte */
  for(const[j,p]of Sp.entries()){const g=D.mi[ids[tels.indexOf(p)]];if(!g)continue;if(g[0]==='m'&&j===0){await p.fill('#monMot','le chat du voisin');await clic(p,'#monMotOk')}else await clic(p,'#options button:nth-child('+(1+j%3)+')')}
  if(Sp[0]){await dort(400);await Sp[0].screenshot({path:CAP+'/t-'+k+'-1-piege-choisi.jpg',quality:85,type:'jpeg'})}
  if(!E.LENT){await clic(O,'#action');if(I!==O)await clic(I,'#action')}
  await attend('entree',60000);await dort(1800);await cap(k+'-2-hymne');await capT(ids.indexOf(D.o),'t-'+k+'-2-orateur');
  if(E.DEPART!==undefined&&k===2){const j=+E.DEPART;console.log('  départ de',NOMS[j]);await tels[j].close()}
  let ph=await attend(['parle','prepa','fin','journal','bravo'],20000);
  for(let x=0;x<D.N&&ph==='parle';x++){
    await dort(E.PASSE?2500:3600);for(const p of Sp)await clic(p,'#reac button:nth-child('+(1+Math.floor(Math.random()*3))+')');await dort(250);
    await cap(k+'-3-parle-'+(x+1));if(x===0){await capT(ids.indexOf(D.o),'t-'+k+'-3-orateur');if(I!==O)await capT(ids.indexOf(D.i),'t-'+k+'-3-interprete');if(Sp[0])await Sp[0].screenshot({path:CAP+'/t-'+k+'-3-public.jpg',quality:85,type:'jpeg'})}
    if(!E.PASSE)await clic(O,'#action');ph=await attend(['traduit','prepa','fin','journal'],40000);if(ph!=='traduit')break;
    await dort(E.PASSE?2500:3200);for(const p of Sp)await clic(p,'#reac button:nth-child('+(1+Math.floor(Math.random()*3))+')');await dort(250);
    await cap(k+'-4-traduit-'+(x+1));if(x===0){await capT(ids.indexOf(D.i),'t-'+k+'-4-interprete');if(I!==O)await capT(ids.indexOf(D.o),'t-'+k+'-4-orateur')}
    if(!E.PASSE)await clic(I,'#action');
    ph=await ecran.waitForFunction(([u,x])=>!JEU.disc||JEU.disc.u!==u||JEU.ph!=='traduit'||JEU.disc.x!==x?JEU.ph:false,[D.u,x],{timeout:70000,polling:100}).then(h=>h.jsonValue())}
  if(await ecran.evaluate(u=>!JEU.disc||JEU.disc.u!==u,D.u)){console.log('  discours interrompu, étape',ph);if(ph==='fin')break;k--;continue}
  if(ph==='bravo'){await dort(1500);await cap(k+'-5-bravo')}
  ph=await attend(['vote','notes','journal','prepa','fin'],20000);
  if(ph==='vote'){await dort(600);await cap(k+'-6-vote');if(Sp[0])await Sp[0].screenshot({path:CAP+'/t-'+k+'-6-vote.jpg',quality:85,type:'jpeg'});
    for(const p of tels.filter(vivant)){const acteur=p===O||p===I;if(!acteur){await clic(p,'.etoiles[data-k=o] button:nth-child('+(2+Math.floor(Math.random()*4))+')');await clic(p,'.etoiles[data-k=i] button:nth-child('+(2+Math.floor(Math.random()*4))+')')}
      await clic(p,'#moments button:nth-child('+(1+Math.floor(Math.random()*D.N))+')');if(p===Sp[0]){await dort(200);await p.screenshot({path:CAP+'/t-'+k+'-6-vote-rempli.jpg',quality:85,type:'jpeg',fullPage:true})}await clic(p,'#action')}
    await capT(ids.indexOf(D.o),'t-'+k+'-6-vote-orateur');ph=await attend(['notes','journal','prepa','fin'],40000)}
  if(ph==='notes'){await dort(5200);await cap(k+'-7-notes');if(Sp[0])await Sp[0].screenshot({path:CAP+'/t-'+k+'-7-notes.jpg',quality:85,type:'jpeg'});ph=await attend(['journal','prepa','fin'],20000)}
  /* les prises reçues, la transcription */
  const R=await ecran.evaluate(()=>{const D=JEU.disc;return{clips:[...Array(D.N*2).keys()].map(i=>{const c=D.clips[i];if(c===undefined)return'-';if(c===null)return'…';if(!c.x)return'vide';let q=0;for(let j=0;j<c.x.length;j++)q+=c.x[j]*c.x[j];return c.d.toFixed(1)+'s@'+c.fe/1000+' niv '+Math.sqrt(q/c.x.length).toFixed(2)}).join(' · '),vo:D.vo.map(v=>v.t),res:D.res,titre:D.titre,dur:D.dur.map(d=>+d.toFixed(1)),w:D.w.map(w=>w&&w[0]),c:D.c.map(c=>c&&c[0])}});
  console.log('  prises',R.clips,'| durées',R.dur.join(' '));console.log('  mots',JSON.stringify(R.w));console.log('  consignes',JSON.stringify(R.c));for(const v of R.vo)console.log('  «',v,'»');console.log('  résultat',JSON.stringify(R.res),'|',R.titre);
  if(ph==='journal'){await dort(1500);await cap(k+'-8-journal-titre');await ecran.waitForFunction(()=>JEU.ph!=='journal'||JEU.disc.jrVu,null,{timeout:20000,polling:100});await dort(1300);await cap(k+'-8-journal');
    console.log('  journal :',await ecran.evaluate(()=>JEU.ph!=='journal'?'passé':JEU.disc.jr?'rediffusion de '+JEU.disc.jr.duree.toFixed(1)+' s, son '+(SON.marche()?'en marche':'coupé'):'sans rediffusion'));await capT(0,'t-'+k+'-8-journal');
    await dort(2500);await cap(k+'-8-journal-b');ph=await attend(['prepa','fin'],60000)}
  if(ph==='fin')break}
await attend('fin',20000);await dort(1500);await cap('9-fin');await capT(0,'t-9-fin');
console.log('syllabes émises par le faux micro / comptées par le téléphone :',(await Promise.all(tels.filter(vivant).map(p=>p.evaluate(()=>(window.__syl||0)+' / '+MANETTE.SYL.n)))).join(' · '));
console.log('palmarès',JSON.stringify(await ecran.evaluate(()=>JEU.palmares.map(([id,n])=>JEU.J.get(id)?.n+' '+n))),'| prix',JSON.stringify(await ecran.evaluate(()=>JEU.prix.map(([k,id,q])=>k+':'+JEU.J.get(id)?.n+' ('+q+')'))),'| gage',JSON.stringify(await ecran.evaluate(()=>JEU.gage&&[JEU.J.get(JEU.gage[0])?.n,JEU.gage[1]])));
if(E.REJOUE){await dort(1200);await clic(tels.find(vivant),'#action');console.log('rejoue :',await attend('prepa',15000))}
console.log(erreurs.length?'ERREURS : '+erreurs.length:'aucune erreur de page');await b.close();process.exit(erreurs.length?1:0);
