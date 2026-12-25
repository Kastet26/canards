/* Banc d'essai : une session entière avec de vraies pages téléphone et un faux micro.
   Site servi sur le port 8800 depuis la racine du dépôt, relais MQTT local en websocket sur le port 8899.
     NT=3 NM=1 node tel.mjs            trois téléphones, un morceau
   Variables : NT (téléphones), NM (morceaux), N (numéro du premier morceau : style N % 6, voir ry_suite), VW, VH (taille de l'écran),
   ECRAN=mur|sol, SANS_DIRECT=1 (force le relais chiffré), SANS_MICRO=k (le téléphone k refuse le micro), VIDE=k (le téléphone k rate sa
   première prise : silence), COURT=s (on passe chaque morceau après s secondes), BOEUF=0|1, LONG=0|1, ACC=0|1|2, TARD=1 (un téléphone
   arrive pendant le premier morceau), OUBLI=1 (le dernier téléphone ne valide pas son dernier son), BRUIT=0.02 (bruit de la pièce dans les
   micros ; 0.003 sans rien dire), FICHIER=1 (calcule aussi le fichier du morceau), DSF=2 (captures deux fois plus fines), PERTE=0.35 (avec SANS_DIRECT : le relais perd cette part
   des morceaux de son, pour vérifier que les renvois les complètent), MUET=1 (la liaison directe s'ouvre mais ne transmet rien : le relais doit
   prendre la suite), DORT=k (le micro du téléphone k ne livre plus que du silence à sa première prise : il doit le dire et se rouvrir), FAIBLE=0.02 (micros très faibles : tout est divisé par 50), CLIC=1 (un claquement plus fort que la voix dans les sons
   chantés et parlés : la voix doit rester aussi forte), CAP=dossier des captures.
   La ligne « pistes » donne pour chaque piste : rôle, joueur, reçu, durée, note, niveau reçu, force du son préparé (valeur efficace).
   Le faux micro fabrique un son de bouche (un « poum », un souffle, une note tenue…) à chaque prise : on vérifie que l'écran reçoit
   bien un son par piste, découpé, avec la bonne note pour les sons chantés. */
import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
import fs from 'fs';
const E=process.env,NT=+(E.NT||3),NM=+(E.NM||1),VW=+(E.VW||1280),VH=+(E.VH||720),CAP=E.CAP||'/tmp/ry/cap',SITE=E.SITE||'http://127.0.0.1:8800/rythmes/',REL='ws://127.0.0.1:8899',COURT=+(E.COURT||0),VIDE=E.VIDE===undefined?-1:+E.VIDE,DORT=E.DORT===undefined?-1:+E.DORT;
fs.mkdirSync(CAP,{recursive:true});
const DSF=+(E.DSF||1),b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--allow-loopback-in-peer-connection','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader']});
const erreurs=[];const suit=(p,n)=>{p.on('pageerror',e=>{erreurs.push(n+' : '+e.message);console.log('ERREUR',n,e.message)});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|Failed to load resource/.test(m.text())){erreurs.push(n+' : '+m.text());console.log('console',n,m.text())}})};
const ce=await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:DSF});const ecran=await ce.newPage();suit(ecran,'écran');
await ecran.addInitScript(([reg,n])=>{localStorage.setItem('ry_reg',JSON.stringify(reg));localStorage.setItem('ry_suite',JSON.stringify({n}))},[{morceaux:NM,acc:+(E.ACC??2),long:+(E.LONG||0),boeuf:+(E.BOEUF??1),lecture:1},+(E.N||0)]);
await ecran.goto(SITE+'?relais='+encodeURIComponent(REL)+(E.ECRAN?'&ecran='+E.ECRAN:''));await ecran.waitForFunction(()=>window.JEU);await ecran.mouse.click(5,5);
const code=await ecran.evaluate(()=>JEU.code);console.log('code',code);
/* le faux micro : un peu de bruit de fond, et __son(rôle) qui fabrique le son demandé un peu plus tard */
const fauxMicro=([sansDirect,refuse,vol,bruit,muet,clic])=>{
  if(sansDirect)window.RTCPeerConnection=undefined;
  /* liaison directe ouverte mais muette : ce que le téléphone y envoie n'arrive jamais */
  if(muet&&window.RTCDataChannel)RTCDataChannel.prototype.send=function(){window.__muets=(window.__muets||0)+1};
  navigator.mediaDevices.getUserMedia=async()=>{if(refuse)throw new DOMException('refusé','NotAllowedError');
    const ctx=new AudioContext(),dest=ctx.createMediaStreamDestination(),sortie=ctx.createGain();sortie.gain.value=vol;sortie.connect(dest);
    const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;
    {const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=nb;s.loop=true;g.gain.value=bruit;s.connect(g);g.connect(dest);s.start()}
    const env=(g,t,a,d,v)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d)},
      osc=(type,f0,f1,t,d,v)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,.006,d,v);o.connect(g);g.connect(sortie);o.start(t);o.stop(t+d+.1)},
      souffle=(type,f,t,d,v)=>{const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=nb;s.loop=true;fl.type=type;fl.frequency.value=f;env(g,t,.004,d,v);s.connect(fl);fl.connect(g);g.connect(sortie);s.start(t);s.stop(t+d+.1)},
      tenue=(f,t,d,v,tremble)=>{const o=ctx.createOscillator(),fl=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=f;fl.type='lowpass';fl.frequency.value=1700;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.04);g.gain.setValueAtTime(v,t+d-.08);g.gain.linearRampToValueAtTime(0,t+d);
        o.connect(fl);if(tremble){const m=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain();m.gain.value=.5;l.frequency.value=tremble;lg.gain.value=.5;l.connect(lg);lg.connect(m.gain);fl.connect(m);m.connect(g);l.start(t);l.stop(t+d+.1)}else fl.connect(g);g.connect(sortie);o.start(t);o.stop(t+d+.05)};
    /* CLIC=1 : un claquement bien plus fort que la voix, au début de chaque son chanté ou parlé */
    const clac_=t=>{if(clic)osc('square',2400,2400,t+.05,.003,2.2)};
    const SONS={poum:t=>osc('sine',170,48,t,.22,.8),clac:t=>{souffle('bandpass',1900,t,.12,.7);osc('triangle',330,180,t,.06,.4)},tss:t=>souffle('highpass',7000,t,.07,.5),basse:t=>{clac_(t);tenue(110,t,.8,.5)},voix:t=>{clac_(t);tenue(262,t,.9,.4)},
      phrase:t=>{clac_(t);for(let k=0;k<6;k++)tenue(180+30*(k%3),t+k*.32,.24,.4)},cri:t=>osc('sawtooth',420,720,t,.45,.5),toc:t=>osc('sine',1300,900,t,.035,.7),tchi:t=>souffle('highpass',5000,t,.4,.5),pop:t=>osc('sine',380,950,t,.05,.7),choeur:t=>tenue(330,t,1.1,.4),brr:t=>tenue(90,t,.9,.6,24)};
    window.__son=(role,dans=.85)=>SONS[role](ctx.currentTime+dans);window.__faux=1;return dest.stream}};
const NOMS=['Léa','Tom','Inès','Hugo','Manon','Paul','Zoé','Louis','Jade','Noé','Mamie','Papy','Lulu'],tels=[];
async function entre(i){const c=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:DSF,hasTouch:true,isMobile:true});const p=await c.newPage();suit(p,'tél '+i);
  await p.addInitScript(k=>{if(!localStorage.getItem('cn_coul'))localStorage.setItem('cn_coul',k)},[0,2,3,4,5,6,8,1,7,9,10,11,0][i]);if(+E.PERTE)await p.addInitScript(perte=>{let M;Object.defineProperty(window,'mqtt',{configurable:true,get:()=>M,set(v){/* la bibliothèque n'expose que des propriétés en lecture seule : on pose connect sur un objet qui hérite d'elle */const vrai=v.connect.bind(v);M=Object.create(v);Object.defineProperty(M,'connect',{value:(...a)=>{const c=vrai(...a),pub=c.publish.bind(c);c.publish=(s,m,...r)=>{if(typeof m==='string'&&m.includes('"v":[')&&Math.random()<perte){window.__perdus=(window.__perdus||0)+1;return c}return pub(s,m,...r)};return c}})}})},+E.PERTE);await p.addInitScript(fauxMicro,[!!E.SANS_DIRECT,E.SANS_MICRO!==undefined&&+E.SANS_MICRO===i,[1,.6,.3,.15][i%4]*+(E.FAIBLE||1),+(E.BRUIT||.003)*+(E.FAIBLE||1),!!E.MUET,!!E.CLIC]);await p.goto(SITE+'m.html?relais='+encodeURIComponent(REL)+(E.ECRAN?'&ecran='+E.ECRAN:'')+'#'+code+'-0');
  /* PERTE : part des morceaux de son que le relais « perd » (les relais publics ne garantissent rien) */
  await p.fill('#nom',NOMS[i]);await p.click('#go');tels[i]=p;return p}
for(let i=0;i<NT;i++)await entre(i);
const attend=async(n,ms=60000)=>{await ecran.waitForFunction(x=>JEU.ph===x,n,{timeout:ms,polling:100})},dort=ms=>new Promise(r=>setTimeout(r,ms));
const cap=async n=>{await ecran.screenshot({path:CAP+'/'+n+'.jpg',quality:84,type:'jpeg'})},capT=async(i,n)=>{await tels[i].screenshot({path:CAP+'/'+n+'.jpg',quality:84,type:'jpeg'})};
await ecran.waitForFunction(n=>JEU.J.size>=n,NT,{timeout:20000});await dort(3500);
console.log('liaisons',await Promise.all(tels.map(p=>p.evaluate(()=>[__tel.direct?'directe':'relais',__tel.secret?'clé':'sans clé',__tel.MIC.ok?'micro':'sans micro',__tel.decalage().toFixed(3)].join(' ')))));
await cap('1-accueil');await capT(0,'t1-accueil');
/* charge du calcul du son, mesurée par le navigateur */
await ecran.evaluate(()=>{window.__charge=[];const c=MACHINE.ouvre();if(c.renderCapacity){c.renderCapacity.addEventListener('update',e=>__charge.push([+e.averageLoad.toFixed(3),+e.peakLoad.toFixed(3),+e.underrunRatio.toFixed(3)]));c.renderCapacity.start({updateInterval:1})}});
await tels[0].click('#action');
/* un téléphone enregistre tous ses sons */
async function enregistre(p,k,m){let n=0,refait=false,dortFait=false;
  for(;;){const st=await p.evaluate(()=>{const t=__tel,i=t.cur();return{ph:t.S&&t.S.ph,i,role:i===undefined?null:ROLES[i],etat:i===undefined?null:t.PR.get(i).etat,reste:t.mes.filter(j=>t.PR.get(j).etat!=='garde').length,prise:t.PRISE.on}});
    if(st.ph!=='enregistre'||st.i===undefined)break;
    if(st.prise){await dort(60);continue}
    if(st.etat==='vide'){if(k===0&&n===0)await capT(0,'t'+m+'-2-studio');const endort=k===DORT&&!dortFait&&m===1;if(endort){dortFait=true;await p.evaluate(()=>__tel.MIC.flux.getTracks().forEach(t=>t.enabled=false))}await p.click('#rec');const muet=(k===VIDE&&n===0)||endort;if(!muet)await p.evaluate(r=>__son(r),st.role);n++;
      if(k===0&&n===1){await dort(900);await capT(0,'t'+m+'-2-prise')}
      await p.waitForFunction(()=>!__tel.PRISE.on,null,{timeout:9000,polling:40});
      if(muet){await dort(150);await capT(k,'t'+m+(endort?'-2-endormi':'-2-rien'))}continue}
    if(st.etat==='ecoute'){if(k===0&&n===1){await dort(150);await capT(0,'t'+m+'-3-ecoute')}
      if(k===1&&!refait){refait=true;await p.click('#reecoute');await dort(250);await p.click('#refaire');continue}
      /* le dernier téléphone ne valide pas son dernier son : il doit partir tout seul à la fin du temps */
      if(E.OUBLI&&k===NT-1&&st.reste===1)break;
      await p.click('#garde');await dort(120)}}}
for(let m=1;m<=NM;m++){
  await attend('enregistre',20000);await dort(700);await cap(m+'-2-enregistre');
  if(m===1&&E.TARD)entre(NT).then(()=>console.log(' un téléphone arrive en retard'));
  console.log('morceau',m,await ecran.evaluate(()=>JEU.mor.part.style.nom+' | kit '+KITS[JEU.mor.kit].nom+' | '+JEU.mor.P.map(q=>q.role+':'+q.n).join(' ')));
  await Promise.all(tels.slice(0,NT).map((p,k)=>enregistre(p,k,m).catch(e=>{erreurs.push('prise tél '+k+' : '+e.message.split('\n')[0]);console.log('ERREUR prise',k,e.message.split('\n')[0])})));
  await dort(400);await cap(m+'-2-enregistre-fin');await capT(0,'t'+m+'-4-attente');
  if(E.OUBLI)await ecran.evaluate(()=>JEU.avance(60));
  await attend('charge',70000);await dort(500);await cap(m+'-3-charge');
  await attend('morceau',20000);
  if(+E.PERTE)console.log(' morceaux de son perdus par le relais :',(await Promise.all(tels.slice(0,NT).map(p=>p.evaluate(()=>window.__perdus||0)))).join(' '));
  console.log(' pistes',JSON.stringify(await ecran.evaluate(()=>JEU.mor.P.map(q=>[q.role,q.n,q.ok?1:0,q.son?+q.son.duree.toFixed(2):null,q.son&&q.son.f0?Math.round(q.son.f0):0,q.son?+q.son.niveau.toFixed(2):null,q.son?+Math.sqrt(q.son.x.reduce((s,v)=>s+v*v,0)/q.son.x.length).toFixed(3):null]))));
  if(DORT>=0)console.log(' micros réveillés',JSON.stringify(await Promise.all(tels.map(p=>p.evaluate(()=>__tel.MIC.reveils||0)))));
  console.log(' liaisons',JSON.stringify(await Promise.all(tels.map(p=>p.evaluate(()=>(__tel.direct?'directe':'relais')+(window.__muets?' ('+window.__muets+' envois directs perdus)':''))))));
  const S=await ecran.evaluate(()=>{const P=JEU.mor.part;return{duree:P.duree,sec:P.sections.map(q=>[q.c,+P.t(q.m*16).toFixed(2),+P.t((q.m+q.n)*16).toFixed(2)])}});console.log(' sections',JSON.stringify(S));
  /* l'horloge du son doit avancer comme celle de l'ordinateur (sinon le calcul du son ne suit pas), et l'image rester fluide */
  await ecran.evaluate(()=>{const c=MACHINE.ctx;window.__mes={p:performance.now(),c:c.currentTime,n:0,on:1};const f=()=>{if(__mes.on){__mes.n++;requestAnimationFrame(f)}};requestAnimationFrame(f)});
  const temps=()=>ecran.evaluate(()=>JEU.mor.jeu?JEU.mor.jeu.temps():-9),jusque=t=>ecran.waitForFunction(x=>JEU.ph!=='morceau'||(JEU.mor.jeu&&JEU.mor.jeu.temps()>=x),t,{timeout:200000,polling:50});
  if(COURT){await jusque(1.2);await cap(m+'-4-debut');await capT(0,'t'+m+'-5-morceau');await jusque(COURT);await cap(m+'-4-court');console.log(' niveau du son',await ecran.evaluate(()=>JEU.mor.jeu.m.niveau().toFixed(3)));await ecran.evaluate(()=>JEU.passe())}
  else for(const[c,a,z]of S.sec){if(c==='fin')continue;await jusque(a+Math.min(2.2,(z-a)*.4));if(await ecran.evaluate(()=>JEU.ph)!=='morceau')break;await cap(m+'-4-'+c);if(c==='montage'||c==='drop')await capT(0,'t'+m+'-5-'+c);
    if(c==='montage'){await jusque(a+(z-a)*.6);await cap(m+'-4-montage-b')}
    if(c==='boeuf'){await capT(0,'t'+m+'-5-boeuf');for(let k=0;k<10;k++){for(const p of tels.slice(0,NT)){const bs=await p.$$('#pads button');if(bs.length)await bs[k%bs.length].dispatchEvent('pointerdown')}await dort(230)}
      await cap(m+'-4-boeuf-b');console.log(' frappes du bœuf reçues :',await ecran.evaluate(()=>JEU.mor.jeu.vivants.length))}
    console.log('  ',c,'à',(await temps()).toFixed(1),'s | niveau',await ecran.evaluate(()=>JEU.mor.jeu?JEU.mor.jeu.m.niveau().toFixed(3):'?'))}
  console.log(' horloge du son / horloge du PC, images par seconde :',await ecran.evaluate(()=>{const c=MACHINE.ctx,d=(performance.now()-__mes.p)/1000;__mes.on=0;return[((c.currentTime-__mes.c)/d).toFixed(4),(__mes.n/d).toFixed(1),'sur '+d.toFixed(0)+' s']}));
  await attend('bravo',120000);await dort(700);
  for(let i=0;i<tels.length;i++){const bs=await tels[i].$$('#choix button');if(bs.length)await bs[(i*7+3)%bs.length].click()}
  await dort(900);await cap(m+'-5-bravo');await capT(0,'t'+m+'-6-vote');
  console.log(' votes',JSON.stringify(await ecran.evaluate(()=>[...JEU.mor.votes])));
  if(E.FICHIER&&m===1){const t0=Date.now(),r=await ecran.evaluate(async()=>{const m=JEU.mor,b=await MACHINE.fichier(m.part,m.P.map(q=>({role:q.role,son:q.son||MACHINE.usine(q.role)})),{acc:2},m.vivants||[]);return b.size});console.log(' fichier du morceau :',r,'octets en',((Date.now()-t0)/1000).toFixed(1),'s')}
  for(const p of tels)await p.click('#action').catch(()=>{});
}
await attend('fin',30000);await dort(900);await cap('8-palmares');await capT(0,'t8-palmares');
const C=await ecran.evaluate(()=>window.__charge||[]);if(C.length)console.log('charge du son : moyenne',(C.reduce((a,c)=>a+c[0],0)/C.length).toFixed(3),'| pointe',Math.max(...C.map(c=>c[1])).toFixed(3),'| coupures',Math.max(...C.map(c=>c[2])).toFixed(3),'sur',C.length,'s');
console.log('erreurs :',erreurs.length?erreurs:'aucune');await b.close();
