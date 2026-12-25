/* Banc d'essai : une séance entière avec de vraies pages téléphone et un faux micro.
   Site servi sur le port 8800 depuis la racine du dépôt, relais MQTT local en websocket sur le port 8899.
     NT=3 FILMS=1 node tel.mjs            trois téléphones, un film
   Variables : NT (téléphones), FILMS, VW, VH (taille de l'écran), ECRAN=mur|sol, SANS_DIRECT=1 (force le relais chiffré),
   SANS_MICRO=k (le téléphone k refuse le micro), TEXTE=ecrit|libre|mix, REPET=1, RYTHME=1.3 (1 = rapide), CAP=dossier des captures, FILM=numéro du premier film.
   Le faux micro émet un bip bref à chaque demi-seconde de l'heure de l'ordinateur : on retrouve ces bips dans les extraits reçus
   par l'écran, ce qui mesure le décalage entre l'image et le son (colonne « écart »). */
import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
import fs from 'fs';
const E=process.env,NT=+(E.NT||3),NF=+(E.FILMS||1),VW=+(E.VW||1280),VH=+(E.VH||720),CAP=E.CAP||'/tmp/br',SITE=E.SITE||'http://127.0.0.1:8800/bruitages/',REL='ws://127.0.0.1:8899';
fs.mkdirSync(CAP,{recursive:true});
const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--allow-loopback-in-peer-connection','--autoplay-policy=no-user-gesture-required','--enable-unsafe-swiftshader']});
const erreurs=[];const suit=(p,n)=>{p.on('pageerror',e=>{erreurs.push(n+' : '+e.message);console.log('ERREUR',n,e.message)});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|Failed to load resource/.test(m.text())){erreurs.push(n+' : '+m.text());console.log('console',n,m.text())}})};
const ce=await b.newContext({viewport:{width:VW,height:VH}});const ecran=await ce.newPage();suit(ecran,'écran');
await ecran.addInitScript(([f,t,r,pre,ry])=>{localStorage.setItem('br_reg',JSON.stringify({films:f,texte:t,ton:1,repet:r,effets:1,lecture:1,rythme:ry}));if(pre>=0)localStorage.setItem('br_suite',JSON.stringify({film:pre,texte:{},six:1}))},[NF,E.TEXTE||'ecrit',+(E.REPET||0),+(E.FILM??-1),+(E.RYTHME||1.3)]);
await ecran.goto(SITE+'?relais='+encodeURIComponent(REL)+(E.ECRAN?'&ecran='+E.ECRAN:''));await ecran.waitForFunction(()=>window.JEU);await ecran.mouse.click(5,5);
const code=await ecran.evaluate(()=>JEU.code);console.log('code',code);
/* le faux micro */
const fauxMicro=([sansDirect,refuse])=>{
  if(sansDirect)window.RTCPeerConnection=undefined;
  const vrai=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia=async c=>{if(refuse)throw new DOMException('refusé','NotAllowedError');
    const ctx=new AudioContext(),dest=ctx.createMediaStreamDestination(),g=ctx.createGain();g.gain.value=0;g.connect(dest);const o=ctx.createOscillator();o.frequency.value=1000;o.connect(g);o.start();
    /* un peu de bruit de fond, comme une pièce */
    const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),x=nb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*.004;const ns=ctx.createBufferSource();ns.buffer=nb;ns.loop=true;ns.connect(dest);ns.start();
    let prochain=Math.ceil((performance.timeOrigin+performance.now())/500)*500;
    setInterval(()=>{const mur=performance.timeOrigin+performance.now();while(prochain<mur+300){const t=ctx.currentTime+(prochain-mur)/1000;if(t>ctx.currentTime){g.gain.setValueAtTime(.5,t);g.gain.setValueAtTime(0,t+.05)}prochain+=500}},50);
    window.__faux=1;return dest.stream}};
const tels=[];
for(let i=0;i<NT;i++){const c=await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,hasTouch:true,isMobile:true});const p=await c.newPage();suit(p,'tél '+i);
  await p.addInitScript(fauxMicro,[!!E.SANS_DIRECT,E.SANS_MICRO!==undefined&&+E.SANS_MICRO===i]);await p.goto(SITE+'m.html?relais='+encodeURIComponent(REL)+(E.ECRAN?'&ecran='+E.ECRAN:'')+'#'+code+'-0');
  await p.fill('#nom',['Léa','Tom','Inès','Hugo','Manon','Paul','Zoé','Louis','Jade','Noé','Mamie','Papy'][i]);await p.click('#go');tels.push(p)}
const ph=()=>ecran.evaluate(()=>JEU.ph),attend=async(n,ms=60000)=>{await ecran.waitForFunction(x=>JEU.ph===x,n,{timeout:ms,polling:100})},dort=ms=>new Promise(r=>setTimeout(r,ms));
const cap=async(n)=>{await ecran.screenshot({path:CAP+'/'+n+'.jpg',quality:82,type:'jpeg'})},capT=async(i,n)=>{await tels[i].screenshot({path:CAP+'/'+n+'.jpg',quality:82,type:'jpeg'})};
await ecran.waitForFunction(n=>JEU.J.size>=n,NT,{timeout:20000});await dort(3500);
console.log('liaisons',await Promise.all(tels.map(p=>p.evaluate(()=>[MANETTE.direct?'directe':'relais',MANETTE.secret?'clé':'sans clé',MANETTE.MIC.ok?'micro':'sans micro',MANETTE.dec===null?'?':MANETTE.dec.toFixed(3)].join(' ')))));
await cap('1-accueil');await capT(0,'t1-accueil');
await tels[0].click('#action');await attend('affiche',15000);await dort(1200);
for(let f=1;f<=NF;f++){
  await attend('affiche',40000);await dort(900);await cap(f+'-2-affiche');await capT(0,'t'+f+'-2-role');if(NT>1)await capT(1,'t'+f+'-2-role-b');
  console.log('film',f,await ecran.evaluate(()=>FILMS[JEU.film.i].titre+' | dialogue '+JEU.film.v+' | '+JSON.stringify(JEU.film.ro)));
  for(const p of tels)await p.click('#action').catch(()=>{});
  if(+E.REPET){await attend('prise',20000);await dort(3000);await cap(f+'-3-repetition');await attend('clap',60000);await dort(300)}
  await attend('clap',20000);await dort(1500);await cap(f+'-3-clap');await capT(0,'t'+f+'-3-clap');
  await attend('prise',20000);const T0=await ecran.evaluate(()=>JEU.film.T0);
  for(const s of(E.INSTANTS||'1.5,6.5,10.3,14.9,16.9,18.3,20,22.6,24.5').split(',').map(Number)){await ecran.waitForFunction(([a,b])=>JEU.now()-a>=b,[T0,s],{timeout:60000,polling:30});await cap(f+'-4-prise-'+String(s).padStart(4,'0'));if(s>6&&s<7){await capT(0,'t'+f+'-4-prise');if(NT>1)await capT(1,'t'+f+'-4-prise-b')}}
  await attend('coupe',40000);await dort(700);await cap(f+'-5-coupe');await capT(0,'t'+f+'-5-envoi');
  await attend('projection',20000);
  /* les extraits reçus, et l'écart des bips */
  const R=await ecran.evaluate(()=>{const f=JEU.film,murT0=performance.timeOrigin+(f.T0-0)*1000;/* JEU.now = performance.now/1000 quand l'horloge n'est pas avancée */
    return f.clips.map(c=>{const x=c.s.x,fe=c.s.fe;if(!x)return{id:c.id,type:c.type,a:c.a,vide:1,niv:c.s.niveau};let max=0;for(const v of x)if(Math.abs(v)>max)max=Math.abs(v);
      /* débuts de bip : passage au-dessus de 40 % du maximum après 100 ms de calme */
      const D=[];let calme=fe*.1;for(let i=0;i<x.length;i++){if(Math.abs(x[i])>max*.4){if(calme>=fe*.1)D.push(i);calme=0}else calme++}
      const ecarts=D.map(i=>{const mur=murT0+(c.a+i/fe)*1000,m=((mur%500)+500)%500;return Math.round(m>250?m-500:m)});
      return{id:c.id,type:c.type,q:c.q,a:c.a,duree:+(x.length/fe).toFixed(2),fe,bips:D.length,ecarts}})});
  for(const r of R)console.log(' extrait',JSON.stringify(r));
  const E_=R.flatMap(r=>r.ecarts||[]);if(E_.length)console.log(' écart image/son (ms) : moyen',Math.round(E_.reduce((a,b)=>a+b,0)/E_.length),'min',Math.min(...E_),'max',Math.max(...E_),'sur',E_.length,'bips');
  await dort(2600);/* les réactions : chaque téléphone en envoie quelques-unes */for(let k=0;k<8;k++){await tels[k%NT].click('#reac button:nth-child('+(k%4+1)+')').catch(()=>{});await dort(260)}
  await cap(f+'-6-projection');await capT(0,'t'+f+'-6-projection');console.log(' réactions reçues :',await ecran.evaluate(()=>[...JEU.J.values()].map(p=>p.reacs||0).join(' ')));await dort(8000);await cap(f+'-6-projection-b');
  console.log(' son de l’écran :',await ecran.evaluate(()=>SON.marche()?'en marche':'coupé'),'| niveaux',await ecran.evaluate(()=>{const p=JEU.proj;if(!p)return'?';const t=p.temps();return Object.keys(JEU.film.ro).map(id=>p.actif(id,t).toFixed(2)).join(' ')}));
  await attend('bravo',60000);await dort(600);
  for(let i=0;i<NT;i++){const p=tels[i],bs=await p.$$('#choix button');if(bs.length)await bs[(i*7)%bs.length].click()}
  await dort(900);await cap(f+'-7-bravo');await capT(0,'t'+f+'-7-vote');
  for(const p of tels)await p.click('#action').catch(()=>{});
}
await attend('fin',30000);await dort(900);await cap('8-palmares');await capT(0,'t8-palmares');console.log('palmarès',JSON.stringify(await ecran.evaluate(()=>JEU.palmares)));
console.log('erreurs :',erreurs.length?erreurs:'aucune');await b.close();
