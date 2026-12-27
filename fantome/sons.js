/* Le fantôme de la maison : les bruitages, tous fabriqués ici avec Web Audio (aucun fichier son).
   Chaque écran joue les bruits de SA pièce : le gloussement du fantôme sort donc de l'écran où il se cache.
   SONS.demarre() au premier clic ; SONS.joue(nom, valeur, retard en secondes) ; SONS.aspire(nombre de chasseurs) ; SONS.ambiance(force, tension). */
window.SONS=(()=>{
let AC=null,sortie=null,rev=null,bruit=null,asp=null,amb=null,boite=0,tension=0,fort=0;
const rnd=(a,b)=>a+Math.random()*(b-a);
function demarre(){if(AC){if(AC.state!=='running')AC.resume().catch(()=>{});return}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;AC=new A();
  const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.connect(AC.destination);sortie=AC.createGain();sortie.gain.value=.9;sortie.connect(comp);
  /* un grand couloir vide : bruit qui s'éteint en trois secondes */
  const n=AC.sampleRate*3|0,b=AC.createBuffer(2,n,AC.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)*(i<400?i/400:1)}
  const cv=AC.createConvolver();cv.buffer=b;const g=AC.createGain();g.gain.value=.42;cv.connect(g);g.connect(sortie);rev=cv;
  const m=AC.sampleRate*2|0;bruit=AC.createBuffer(1,m,AC.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<m;i++)d[i]=Math.random()*2-1;
  if(fort)ambiance(fort,tension)}
const pret=()=>AC&&AC.state==='running';
/* une voie : volume qui monte puis s'éteint, vers la sortie et un peu (r) vers le couloir */
function voie(t,a,d,v,r){const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(sortie);if(r){const s=AC.createGain();s.gain.value=r;g.connect(s);s.connect(rev)}return g}
function ton(t,f,d,v,o={}){const x=AC.createOscillator();x.type=o.type||'sine';x.frequency.setValueAtTime(f,t);if(o.f2)x.frequency.exponentialRampToValueAtTime(o.f2,t+(o.tf||d));if(o.f3)x.frequency.exponentialRampToValueAtTime(o.f3,t+d+(o.a||.01));
  if(o.vib){const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=o.vib;lg.gain.value=o.vp||f*.03;l.connect(lg);lg.connect(x.frequency);l.start(t);l.stop(t+d+.3)}
  let s=x;if(o.bp){const fl=AC.createBiquadFilter();fl.type=o.ft||'bandpass';fl.frequency.value=o.bp;fl.Q.value=o.q||2;x.connect(fl);s=fl}
  s.connect(voie(t,o.a||.01,d,v,o.r));x.start(t);x.stop(t+(o.a||.01)+d+.1)}
function souffle(t,d,v,f0,f1,o={}){const s=AC.createBufferSource();s.buffer=bruit;s.loop=true;const fl=AC.createBiquadFilter();fl.type=o.ft||'bandpass';fl.Q.value=o.q||1.2;fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+(o.tf||d));if(o.f2)fl.frequency.exponentialRampToValueAtTime(o.f2,t+d);
  s.connect(fl);fl.connect(voie(t,o.a||.02,d,v,o.r));s.start(t,Math.random());s.stop(t+(o.a||.02)+d+.1)}
const cloche=(t,f,v,d=3.2)=>[[1,1],[2,.5],[2.4,.36],[3,.25],[4.2,.16],[5.4,.1],[.5,.4]].forEach(([k,a])=>ton(t,f*k,d/Math.sqrt(k),v*a,{r:.5}));
const celesta=(t,f,v)=>{ton(t,f,1.1,v,{r:.5});ton(t,f*3,.35,v*.25,{r:.4});ton(t,f*4.01,.2,v*.12)};
const B={
  /* le fantôme */
  hop(t,v){souffle(t,.55,.16*v,260,1500,{f2:420,tf:.25,r:.5,q:.9})},
  plouf(t,v){ton(t,150,.2,.3*v,{f2:55});souffle(t,.12,.08*v,900,300)},
  rire(t,v=1){const f=rnd(760,980),n=5+(Math.random()*3|0);for(let i=0;i<n;i++)ton(t+i*.105,f*(1-i*.045)*(i%2?1.06:1),.085,.17*v,{type:'triangle',bp:1500,q:1.4,f2:f*(1-i*.045)*.86,r:.7})},
  ricane(t,v=1){for(let i=0;i<6;i++)ton(t+i*.19,210*(1-i*.05),.15,.2*v,{type:'sawtooth',bp:600,q:2,f2:160*(1-i*.05),r:.7})},
  toc(t,v=1){for(let i=0;i<3;i++){const u=t+i*.16+rnd(0,.03);souffle(u,.05,.3*v,700,380,{q:3,r:.3});ton(u,190,.07,.2*v,{f2:110})}},
  grelot(t,v=1){for(let i=0;i<7;i++)ton(t+i*.07+rnd(0,.02),rnd(2100,3300),.09,.045*v,{r:.5})},
  plainte(t,v=1){ton(t,400,1.5,.16*v,{a:.3,f2:540,tf:.7,f3:310,vib:5.2,vp:11,r:1});ton(t,803,1.3,.04*v,{a:.35,f2:1080,tf:.7,f3:620,vib:5.2,vp:20,r:1})},
  cri(t,v=1){ton(t,480,.75,.2*v,{type:'sawtooth',bp:1700,q:1.5,f2:1350,tf:.22,f3:620,vib:11,vp:60,r:.9});souffle(t,.6,.1*v,900,2800,{f2:1200,tf:.2,r:.6})},
  app(t,v=1){ton(t,110,1.4,.14*v,{a:.9,f2:220,tf:1.6,r:.8});ton(t,165.5,1.4,.1*v,{a:.9,f2:331,tf:1.6,r:.8});B.plainte(t+.5,v*.8)},
  /* les chasseurs */
  rate(t,v=1){ton(t,196,.22,.2*v,{type:'triangle',f2:150});ton(t+.2,147,.4,.2*v,{type:'triangle',f2:104});souffle(t,.25,.1*v,400,150,{ft:'lowpass'})},
  debusque(t,v=1){B.cri(t,v);celesta(t+.05,1568,.14*v);celesta(t+.17,2093,.14*v)},
  fuite(t,v=1){for(let i=0;i<3;i++){ton(t+i*.42,932,.26,.14*v,{type:'triangle',r:.4});ton(t+i*.42+.14,698,.26,.14*v,{type:'triangle',r:.4})}},
  rune(t,v=1){celesta(t,1318.5,.16*v);celesta(t+.09,1975.5,.13*v)},
  faux(t,v=1){ton(t,233,.5,.16*v,{type:'sawtooth',bp:500,f2:98,r:.6});B.ricane(t+.15,v*.6)},
  barre(t,v=1){souffle(t,.4,.6*v,380,90,{ft:'lowpass',r:.7});ton(t,82,.5,.5*v,{f2:40});for(let i=0;i<6;i++)ton(t+.12+i*.06,rnd(1700,2600),.05,.05*v,{type:'square',r:.4});cloche(t+.2,392,.1*v,1.6)},
  enfui(t,v=1){souffle(t,1.1,.22*v,300,2200,{f2:260,tf:.5,r:.7,q:.8});B.ricane(t+.5,v*.8)},
  capture(t,v=1){souffle(t,1,.3*v,2400,160,{q:2.2,r:.3});ton(t,950,1,.14*v,{f2:95,type:'triangle',bp:900,q:1});ton(t+1.05,380,.09,.4*v,{f2:1500,tf:.05});ton(t+1.2,2637,.5,.1*v,{r:.5});ton(t+1.2,3520,.4,.06*v,{r:.5});celesta(t+1.35,1046.5,.16*v);celesta(t+1.47,1318.5,.16*v);celesta(t+1.59,1568,.18*v)},
  aspire(t,v=1){ton(t,70,.2,.2*v,{type:'sawtooth',f2:110,bp:300})},
  chaud(t,v=1){souffle(t,.5,.2*v,3000,5200,{ft:'highpass'})},
  /* la maison */
  cloche(t,v=1){cloche(t,110,.3*v,3.4)},
  minuit(t,v=1){for(let i=0;i<12;i++)cloche(t+i*.62,98,.3*v*(.75+.25*(i%2)),2.6)},
  eclair(t,v=1){souffle(t,.12,.5*v,2600,700,{ft:'highpass',r:.5});souffle(t+.08,2.6,.5*v,170,55,{ft:'lowpass',a:.15,r:.6,q:.5});souffle(t+.7,1.6,.26*v,120,45,{ft:'lowpass',a:.3,q:.5})},
  souffle(t,v=1){souffle(t,.35,.3*v,1800,500,{ft:'highpass',a:.05})},
  arrive(t,v=1){celesta(t,659.3,.14*v);celesta(t+.12,987.8,.14*v)},
  depart(t,v=1){cloche(t,146.8,.2*v,3);B.plainte(t+.3,v*.7)},
  gagne(t,v=1){[523.3,659.3,784,1046.5,784,1046.5,1318.5,1568].forEach((f,i)=>celesta(t+i*.17,f,.17*v));cloche(t+1.5,261.6,.14*v,3)},
  perdu(t,v=1){[110,130.8,155.6,185].forEach(f=>ton(t,f,3,.09*v,{type:'sawtooth',bp:700,q:.7,a:.4,r:.8}));B.ricane(t+.8,v);B.ricane(t+2,v*.8)}};
function joue(nom,v,retard){if(!pret()||!B[nom])return;try{B[nom](AC.currentTime+Math.max(0,retard||0)+.02,v==null?1:v)}catch(e){}}
/* les aspirateurs : un ronflement qui monte avec le nombre de chasseurs (0 : arrêt) */
function aspire(n){if(!pret())return;const t=AC.currentTime;
  if(!asp){if(!n)return;const g=AC.createGain();g.gain.value=0;g.connect(sortie);const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=62;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=420;o.connect(f);f.connect(g);
    const s=AC.createBufferSource();s.buffer=bruit;s.loop=true;const fb=AC.createBiquadFilter();fb.type='bandpass';fb.frequency.value=950;fb.Q.value=.9;const gb=AC.createGain();gb.gain.value=.5;s.connect(fb);fb.connect(gb);gb.connect(g);o.start();s.start();asp={g,o,fb,n:0}}
  if(asp.n===n)return;asp.n=n;const k=Math.min(1,n/5);asp.g.gain.setTargetAtTime(n?.1+.14*k:0,t,.12);asp.o.frequency.setTargetAtTime(62+46*k,t,.25);asp.fb.frequency.setTargetAtTime(950+900*k,t,.25)}
/* le vent dans la maison, et une boîte à musique qui s'emballe quand minuit approche */
const GAMME=[220,261.6,293.7,329.6,392,440,523.3,587.3,659.3];
function ambiance(f,tens){fort=f;tension=tens||0;if(!pret())return;const t=AC.currentTime;
  if(!amb){const s=AC.createBufferSource();s.buffer=bruit;s.loop=true;const fl=AC.createBiquadFilter();fl.type='bandpass';fl.frequency.value=420;fl.Q.value=2.2;const g=AC.createGain();g.gain.value=0;const l=AC.createOscillator(),lg=AC.createGain();l.frequency.value=.11;lg.gain.value=190;l.connect(lg);lg.connect(fl.frequency);
    const l2=AC.createOscillator(),lg2=AC.createGain();l2.frequency.value=.07;lg2.gain.value=.5;const gm=AC.createGain();gm.gain.value=.6;l2.connect(lg2);lg2.connect(gm.gain);s.connect(fl);fl.connect(gm);gm.connect(g);g.connect(sortie);const sr=AC.createGain();sr.gain.value=.5;g.connect(sr);sr.connect(rev);s.start();l.start();l2.start();amb={g};
    const note=()=>{setTimeout(note,rnd(1500,3400)*(1-.55*tension));if(!pret()||fort<.5)return;const u=AC.currentTime+.05,f0=GAMME[Math.random()*GAMME.length|0]*2;celesta(u,f0,.035+.03*tension);if(Math.random()<.45+.4*tension)celesta(u+rnd(.18,.4),f0*(Math.random()<.5?1.5:1.189),.03+.03*tension)};if(!boite++)note()}
  amb.g.gain.setTargetAtTime(.05*Math.min(1,f),t,.8)}
return{demarre,joue,aspire,ambiance,get pret(){return!!pret()}};
})();
