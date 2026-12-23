/* Tu préfères ? : bruitages et musique, fabriqués par le navigateur (aucun fichier son, aucune voix). */
'use strict';
let ac=null,sortie,mus,echo,souffle,brise;
const sonOn=()=>!!ac&&ac.state==='running';
function audio(){try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();const co=ac.createDynamicsCompressor();co.threshold.value=-14;co.connect(ac.destination);
    sortie=ac.createGain();sortie.gain.value=.9;sortie.connect(co);mus=ac.createGain();mus.gain.value=.36;mus.connect(co);
    /* une petite salle, pour que rien ne sonne sec */
    const L=ac.sampleRate*1.5|0,b=ac.createBuffer(2,L,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)}
    echo=ac.createConvolver();echo.buffer=b;const g=ac.createGain();g.gain.value=.24;echo.connect(g).connect(co);
    souffle=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const s=souffle.getChannelData(0);for(let i=0;i<s.length;i++)s[i]=Math.random()*2-1;
    /* le vent qui monte de la fente : il suit l'écartement des plateaux */
    const v=ac.createBufferSource(),q=ac.createBiquadFilter();v.buffer=souffle;v.loop=true;q.type='bandpass';q.frequency.value=420;q.Q.value=.7;brise=ac.createGain();brise.gain.value=0;v.connect(q).connect(brise).connect(co);v.start()}
  if(ac.state!=='running')ac.resume()}catch(e){}}
function osc(dest,a,f,d,v,type='sine',f2,rev){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,a);if(f2)o.frequency.exponentialRampToValueAtTime(f2,a+d);
  g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+.006);g.gain.exponentialRampToValueAtTime(.0004,a+d);o.connect(g).connect(dest);if(rev)g.connect(echo);o.start(a);o.stop(a+d+.05)}
function souf(dest,a,d,v,f,Q=.9,type='bandpass',f2,att=.004){const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=souffle;s.loop=true;q.type=type;q.frequency.setValueAtTime(f,a);if(f2)q.frequency.exponentialRampToValueAtTime(f2,a+d);q.Q.value=Q;
  g.gain.setValueAtTime(.0004,a);g.gain.linearRampToValueAtTime(v,a+att);g.gain.exponentialRampToValueAtTime(.0004,a+d);s.connect(q).connect(g).connect(dest);s.start(a,Math.random()*.8);s.stop(a+d+.05)}
const HZ=n=>440*Math.pow(2,(n-69)/12);
const bruit=()=>sonOn()&&REG.bruit&&G.ph==='jeu';
const son=(f,d,v,type,q=0,f2)=>{if(bruit())osc(sortie,ac.currentTime+q,f,d,v,type,f2,1)},vent=(d,v,f,q=0,Q,type,f2,att)=>{if(bruit())souf(sortie,ac.currentTime+q,d,v,f,Q,type,f2,att)};
const SON={
  pose(){vent(.22,.2,900,0,1.1,'bandpass',3400);son(520,.1,.12,'triangle',.06,780)},
  craque(){for(let i=0;i<7;i++)vent(.05,.42,rnd(2600,700),i*rnd(.05,.02),3);son(90,.55,.5,'sine',0,38);vent(.7,.35,220,0,.6,'lowpass',70)},
  tic(fin){son(fin?1320:880,.06,fin?.26:.17,'square');vent(.03,.16,3200,0,2);son(72,.16,.28,'sine',0,46)},
  stop(){son(98,1.7,.5,'sine',0,40);[196,293.7,392].forEach(f=>son(f,1.5,.13,'sawtooth'));vent(1.1,.5,400,0,.5,'lowpass',90);vent(.25,.4,5000,0,.7,'highpass')},
  cran(){son(1900,.03,.11,'square');vent(.02,.2,4200,0,3)},
  gage(){[392,370,349,311].forEach((f,i)=>son(f,i<3?.34:.8,.17,'sawtooth',i*.3,f*.96))},
  plaid(){[0,.22].forEach(q=>{son(180,.12,.4,'triangle',q,90);vent(.05,.4,1800,q,1.2)});[523,659,784].forEach((f,i)=>son(f,.45,.13,'triangle',.5+i*.1))},
  grace(){[523,587,659,784,880,1047,1175,1319,1568].forEach((f,i)=>son(f,.8,.09,'sine',i*.06))},
  retour(){vent(.5,.4,400,0,2,'bandpass',4200);son(110,1.3,.4,'sawtooth',.45,55);son(165,1.3,.26,'sawtooth',.45,82)},
  tous(){[262,330,392,523].forEach((f,i)=>son(f,1,.14,'sawtooth',i*.03));son(65,1.1,.4,'sine')},
  boum(){son(70,.9,.7,'sine',0,28);vent(.7,.45,260,0,.6,'lowpass',70)},
  ding(){[1568,2093].forEach((f,i)=>son(f,.9,.13,'sine',i*.02))},
  go(){son(660,.12,.18,'square');son(990,.32,.18,'square',.12)},
  roulement(d=3){for(let t=0;t<d;t+=.055)vent(.05,.1+.24*t/d,1700,t,1.4);for(let t=0;t<d;t+=.11)son(150,.06,.05+.16*t/d,'triangle',t,110)},
  cymbale(){vent(1.5,.4,7000,0,.5,'highpass');son(196,.7,.2,'triangle');son(98,.9,.4,'sine',0,50)},
  applaudis(d=3){for(let t=0;t<d;t+=.026)vent(.03,rnd(.2,.05)*Math.min(1,(d-t)/1.2),rnd(2600,1100),t+rnd(.02),2.2)},
  fanfare(){[[523,0],[523,.16],[523,.32],[659,.48],[784,.8],[659,.96],[784,1.12],[1047,1.44]].forEach(([f,q],i)=>{son(f,i>6?1:.3,.15,'sawtooth',q);son(f*1.005,i>6?1:.3,.08,'square',q)})}};

/* ---------- musique : cinq ambiances calées sur le même tempo ---------- */
const INS={
  pied:(a,v=.8)=>osc(mus,a,125,.2,v,'sine',42),caisse:(a,v=.34)=>{souf(mus,a,.13,v,1900,.8);osc(mus,a,190,.09,v*.6,'triangle',120)},char:(a,v=.1,d=.04)=>souf(mus,a,d,v,8500,.8,'highpass'),
  basse:(a,n,d,v=.42)=>{osc(mus,a,HZ(n),d,v,'triangle');osc(mus,a,HZ(n),d*.6,v*.16,'sawtooth')},
  bois:(a,n,v=.2)=>{osc(mus,a,HZ(n),.3,v,'sine',null,1);osc(mus,a,HZ(n)*3.93,.07,v*.32,'sine')},
  pince:(a,n,v=.16)=>{osc(mus,a,HZ(n),.22,v,'triangle',null,1);osc(mus,a,HZ(n)*2,.09,v*.3,'sine')},
  nappe:(a,n,d,v=.05)=>{for(const k of[.997,1.003]){const o=ac.createOscillator(),g=ac.createGain(),q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=1000;o.type='sawtooth';o.frequency.value=HZ(n)*k;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+d*.3);g.gain.linearRampToValueAtTime(0,a+d);o.connect(q).connect(g).connect(mus);g.connect(echo);o.start(a);o.stop(a+d+.05)}},
  cloche:(a,n,v=.09)=>{osc(mus,a,HZ(n),1.1,v,'sine',null,1);osc(mus,a,HZ(n)*2.76,.5,v*.3,'sine',null,1)},
  cuivre:(a,n,d,v=.08)=>{osc(mus,a,HZ(n),d,v,'sawtooth',null,1);osc(mus,a,HZ(n)*1.004,d,v*.6,'square')}};
const PISTES={
  /* on lit, on attend : marimba tranquille */
  attente(p,m,a,d){const A=[[57,60,64,67],[53,57,60,64],[55,59,62,65],[52,55,59,62]][m%4];if(p%8===0)INS.basse(a,A[0]-12,d*6,.34);if([0,3,6,10,12].includes(p))INS.bois(a,A[[0,2,1,3,2][[0,3,6,10,12].indexOf(p)]]+12,.15);if(p%4===2)INS.char(a,.04)},
  /* le compte à rebours : une corde pincée qui monte d'un demi-ton à chaque mesure */
  choix(p,m,a,d){const r=45+Math.min(m,7);if(p%2===0)INS.basse(a,r-12,d*1.6,.4);if(p%4===0)INS.pied(a,.5);INS.char(a,p%4===2?.09:.04);INS.pince(a,r+12+[0,7,3,7,0,7,3,10][p%8],.11);if(p%8===4)INS.caisse(a,.16)},
  /* on se compte, la roue tourne : nappe grave et cœur qui bat */
  suspens(p,m,a,d){if(p===0){INS.nappe(a,38,d*16,.06);INS.nappe(a,50+(m%2?1:0),d*16,.04);INS.nappe(a,57,d*16,.03)}if(p===0||p===3)INS.pied(a,.55);if(p%8===6)INS.char(a,.05,.2)},
  /* gage, défi : ça groove */
  action(p,m,a,d){if([0,6,8,14].includes(p))INS.pied(a);if(p===4||p===12)INS.caisse(a);if(p%2===0)INS.char(a,p%4?.1:.05);const B=[40,0,0,40,0,43,0,45,0,45,0,43,0,40,38,0][p];if(B)INS.basse(a,B-12+(m%4===3?5:0),d*1.5);
    if(p===0||p===7||p===10)for(const n of(m%4===3?[57,61,64]:[52,56,59,62]))INS.cuivre(a,n+12,d*1.4,.035)},
  /* la fin : carillon de fête */
  fete(p,m,a,d){const A=[[60,64,67,72],[65,69,72,77],[67,71,74,79],[60,64,67,72]][m%4];if(p%4===0)INS.pied(a,.6);if(p%8===4)INS.caisse(a,.22);INS.char(a,.05);if(p%8===0)INS.basse(a,A[0]-24,d*5);if(p%2===0)INS.cloche(a,A[(p/2)%4]+12,.06)}};
const MUSIQUE={mode:null,p:-1,t0:0,bpm:104,
  joue(m){if(this.mode===m)return;this.mode=m;this.p=-1;this.t0=ac?ac.currentTime+.06:0},
  maj(){if(!sonOn())return;brise.gain.setTargetAtTime(bruit()?clamp(D.gap/V.gmax)*.085:0,ac.currentTime,.25);
    if(!REG.musique||!this.mode||G.ph!=='jeu')return;const d=60/this.bpm/4,t=ac.currentTime;let p=Math.max(this.p+1,Math.floor((t-this.t0)/d));
    while(this.t0+p*d<t+.12){PISTES[this.mode](p%16,p>>4,Math.max(t,this.t0+p*d),d);this.p=p;p++}}};
