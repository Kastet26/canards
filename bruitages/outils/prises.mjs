/* Banc d'essai des prises : des joueurs « comme en vrai », qui parlent en retard, débordent, chuchotent, cognent leur téléphone.
   Site servi sur le port 8800 depuis la racine du dépôt, relais MQTT local en websocket sur le port 8899.
     NT=3 RETARD=1.2 node prises.mjs
   Chaque faux micro joue un son à chacun des tours de son joueur (réplique ou bruitage), RETARD secondes après l'instant prévu et
   ALLONGE fois plus long que prévu. On vérifie ensuite, pour chaque tour : la part du son qui est arrivée à l'écran (« gardé »),
   et la force à laquelle on l'entend pendant la projection (« entendu », à comparer à la cible de son.js).
   Variables : NT, FILM (numéro du film), RETARD (s, ou une liste par téléphone : 0,1.2,2), ALLONGE, NIV (force des voix, ou une liste),
   CLAC=6 (un claquement au début de chaque tour, 6 fois plus fort que la voix), VOISINS=0.03 (les autres joueurs captés de loin),
   SANS_DIRECT=1 (relais chiffré), PERTE=0.3 (part des morceaux perdus par le relais), DIRECT_MORT=1 (la liaison directe avale tout). */
import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const E=process.env,NT=+(E.NT||3),SITE=E.SITE||'http://127.0.0.1:8800/bruitages/',REL='ws://127.0.0.1:8899',liste=(v,d)=>{const L=String(v??d).split(',').map(Number);return i=>L[i%L.length]};
const RET=liste(E.RETARD,0),NIV=liste(E.NIV,.3),ALL=+(E.ALLONGE||1);
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--allow-loopback-in-peer-connection','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader']});
const erreurs=[];const suit=(p,n)=>{p.on('pageerror',e=>{erreurs.push(n+' : '+e.message);console.log('ERREUR',n,e.message)});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|Failed to load resource/.test(m.text())){erreurs.push(n+' : '+m.text());console.log('console',n,m.text())}})};
const ce=await b.newContext({viewport:{width:1280,height:720}});const ecran=await ce.newPage();suit(ecran,'écran');
await ecran.addInitScript(([pre,ry])=>{localStorage.setItem('br_reg',JSON.stringify({films:1,texte:'ecrit',ton:1,repet:0,lecture:1,rythme:ry}));localStorage.setItem('br_suite',JSON.stringify({film:pre,texte:{},six:1}))},[+(E.FILM||0),+(E.RYTHME||1.3)]);
await ecran.goto(SITE+'?relais='+encodeURIComponent(REL));await ecran.waitForFunction(()=>window.JEU);await ecran.mouse.click(5,5);
const code=await ecran.evaluate(()=>JEU.code);
const joueur=([sansDirect,retard,niv,allonge,clac,voisins,perte,mort])=>{
  if(sansDirect)window.RTCPeerConnection=undefined;
  window.__dits=[];
  navigator.mediaDevices.getUserMedia=async()=>{const ctx=new AudioContext(),dest=ctx.createMediaStreamDestination();
    const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=180+Math.random()*120;const fl=ctx.createBiquadFilter();fl.type='bandpass';fl.frequency.value=900;fl.Q.value=.7;o.connect(fl);o.start();
    /* les syllabes : la force monte et descend quatre fois par seconde */
    const syl=ctx.createGain();syl.gain.value=.65;const lfo=ctx.createOscillator(),la=ctx.createGain();lfo.frequency.value=4;la.gain.value=.35;lfo.connect(la);la.connect(syl.gain);lfo.start();fl.connect(syl);
    /* le fond de la pièce, et les voisins captés de loin */
    const nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*.003;const ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;ns.connect(dest);ns.start();
    if(voisins){const v=ctx.createOscillator(),vg=ctx.createGain(),vl=ctx.createOscillator(),va=ctx.createGain();v.type='sawtooth';v.frequency.value=140;vg.gain.value=voisins*.6;vl.frequency.value=.35;va.gain.value=voisins*.6;vl.connect(va);va.connect(vg.gain);v.connect(vg);vg.connect(dest);v.start();vl.start()}
    const cg=ctx.createGain();cg.gain.value=0;const co=ctx.createOscillator();co.type='square';co.frequency.value=2400;co.connect(cg);cg.connect(dest);co.start();
    const faits=new Set();
    setInterval(()=>{const M=window.MANETTE,S=M&&M.S;if(!S||!S.f||!['clap','prise'].includes(S.ph)||S.f.rep)return;const f=S.f,P=partition(FILMS[f.i],S.ro[M.id],f.v),t=performance.now()/1000+M.decalage()-f.T0;
      for(const c of P.C){const k=f.u+'|'+c.t;if(faits.has(k)||c.t+retard-t>.4)continue;faits.add(k);const d=c.d*allonge,T=ctx.currentTime+(c.t+retard-t);if(T<ctx.currentTime)continue;
        /* chaque tour a son propre robinet : deux tours qui se chevauchent ne se coupent pas l'un l'autre */const g=ctx.createGain();g.gain.value=0;syl.connect(g);g.connect(dest);g.gain.setValueAtTime(niv,T);g.gain.setValueAtTime(0,T+d);if(clac){cg.gain.setValueAtTime(Math.min(.98,clac*niv),T);cg.gain.setValueAtTime(0,T+.025)}
        window.__dits.push({u:f.u,type:c.type,t:+(c.t+retard).toFixed(2),d:+d.toFixed(2)})}},40);
    return dest.stream};
  /* le relais perd des morceaux de prise ; la liaison directe avale les prises sans rien dire */
  if(perte||mort){const iv=setInterval(()=>{const M=window.MANETTE;if(!M)return;const c=M.client;if(perte&&c&&!c.__perte){c.__perte=1;const pub=c.publish.bind(c);c.publish=(s,m,...r)=>{if(typeof m==='string'&&m.includes('"v":[')&&Math.random()<perte)return;return pub(s,m,...r)}}
      const dc=M.dc;if(mort&&dc&&!dc.__mort){dc.__mort=1;const env=dc.send.bind(dc);dc.send=m=>{if(typeof m!=='string')return;return env(m)}}},100)}};
const tels=[];
for(let i=0;i<NT;i++){const c=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true});const p=await c.newPage();suit(p,'tél '+i);
  await p.addInitScript(joueur,[!!E.SANS_DIRECT,RET(i),NIV(i),ALL,+(E.CLAC||0),+(E.VOISINS||0),+(E.PERTE||0),!!E.DIRECT_MORT]);await p.goto(SITE+'m.html?relais='+encodeURIComponent(REL)+'#'+code+'-0');
  await p.fill('#nom',['Léa','Tom','Inès','Hugo','Manon','Paul','Zoé','Louis'][i]);await p.click('#go');tels.push(p)}
const attend=async(n,ms=60000)=>{await ecran.waitForFunction(x=>JEU.ph===x,n,{timeout:ms,polling:50})},dort=ms=>new Promise(r=>setTimeout(r,ms));
await ecran.waitForFunction(n=>JEU.J.size>=n,NT,{timeout:20000});await dort(3500);
console.log('liaisons',(await Promise.all(tels.map(p=>p.evaluate(()=>MANETTE.direct?'directe':'relais')))).join(' '),'| retard',[...Array(NT)].map((_,i)=>RET(i)).join(' '),'| force',[...Array(NT)].map((_,i)=>NIV(i)).join(' '),'| allonge',ALL,E.CLAC?'| claquement':'',E.VOISINS?'| voisins '+E.VOISINS:'',E.PERTE?'| perte '+E.PERTE:'',E.DIRECT_MORT?'| liaison directe morte':'');
await tels[0].click('#action');await attend('affiche',15000);await dort(800);for(const p of tels)await p.click('#action').catch(()=>{});
await attend('prise',20000);const film=await ecran.evaluate(()=>FILMS[JEU.film.i].titre);await attend('coupe',80000);const tCoupe=Date.now();
await attend('projection',30000);console.log(film,'| projection',((Date.now()-tCoupe)/1000).toFixed(1),'s après « Coupez »');
/* on écoute la sortie de l'écran pendant toute la projection */
await ecran.evaluate(()=>{const an=SON.ctx.createAnalyser();an.fftSize=2048;SON.sortie.connect(an);const x=new Float32Array(2048);window.__ecoute=[];window.__iv=setInterval(()=>{const p=JEU.proj;if(!p)return;an.getFloatTimeDomainData(x);let s=0;for(const v of x)s+=v*v;window.__ecoute.push([p.temps(),Math.sqrt(s/x.length)])},20)});
await attend('bravo',80000);
const ids=await Promise.all(tels.map(p=>p.evaluate(()=>MANETTE.id))),dits=await Promise.all(tels.map(p=>p.evaluate(()=>window.__dits)));
const R=await ecran.evaluate(()=>{clearInterval(window.__iv);return{clips:JEU.film.clips.map(c=>({id:c.id,a:c.a,d:c.s.x?c.s.x.length/c.s.fe:0,vide:!c.s.x,niv:c.s.niveau})),ecoute:window.__ecoute,cible:SON.CIBLE}});
let pire=1,faible=9;
ids.forEach((id,i)=>{for(const d of dits[i]){const C=R.clips.filter(c=>c.id===id&&!c.vide);let couv=0;for(const c of C)couv+=Math.max(0,Math.min(d.t+d.d,c.a+c.d)-Math.max(d.t,c.a));couv=Math.min(1,couv/d.d);
    const E_=R.ecoute.filter(([t])=>t>d.t+.15&&t<d.t+d.d-.1).map(q=>q[1]),ent=E_.length?E_.reduce((a,b)=>a+b,0)/E_.length:0;pire=Math.min(pire,couv);faible=Math.min(faible,ent);
    console.log(' tél',i,d.type.padEnd(5),'à',String(d.t).padStart(5),'s, durée',String(d.d).padStart(4),'| gardé',(couv*100).toFixed(0).padStart(3)+' %','| entendu',ent.toFixed(3))}});
console.log('extraits reçus',R.clips.length,'(vides :',R.clips.filter(c=>c.vide).length+')','| tour le moins bien gardé',(pire*100).toFixed(0)+' %','| tour le moins fort',faible.toFixed(3),'(cible '+R.cible+')');
console.log('erreurs :',erreurs.length?erreurs:'aucune');await b.close();
