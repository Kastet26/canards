/* Le tueur de la ville : tous les sons sont calculés (aucun fichier). La voix du Corbeau est volontairement trafiquée et incompréhensible :
   ses mots s'affichent à l'écran. Derrière lui, on entend le bruit de fond de sa cachette (cloches, train, corne de brume, manège, ambulance, usine). */
const SONS=(()=>{let ac=null,M=null,tel=null;
  const pret=()=>ac&&ac.state==='running',T=()=>ac.currentTime,sur=f=>(...a)=>{try{if(pret())return f(...a)}catch(e){}};
  function ouvre(){try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();M=ac.createGain();M.gain.value=.85;M.connect(ac.destination);
        /* la ligne téléphonique : tout ce qui vient du Corbeau passe par un filtre étroit */
        tel=ac.createBiquadFilter();tel.type='bandpass';tel.frequency.value=1150;tel.Q.value=.75;const g=ac.createGain();g.gain.value=1.5;tel.connect(g).connect(M);vent()}
      if(ac.state==='suspended')ac.resume()}catch(e){}}
  function ton(type,f,t,d,g,f2,dest,att=.012){const o=ac.createOscillator(),v=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+att);v.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(v).connect(dest||M);o.start(t);o.stop(t+d+.05)}
  let tampon=null;const blanc=()=>{if(!tampon){tampon=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const D=tampon.getChannelData(0);for(let i=0;i<D.length;i++)D[i]=Math.random()*2-1}return tampon};
  function souffle(t,d,g,f,q=1,type='bandpass',dest,att=.005){const s=ac.createBufferSource();s.buffer=blanc();s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const v=ac.createGain();v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+att);v.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(v).connect(dest||M);s.start(t,Math.random());s.stop(t+d+.05)}
  function vent(){const s=ac.createBufferSource();s.buffer=blanc();s.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=210;const v=ac.createGain();v.gain.value=.05;const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.07;lg.gain.value=.025;l.connect(lg).connect(v.gain);l.start();s.connect(f).connect(v).connect(M);s.start()}
  const cloche=(t,f,g,dest)=>{[[.5,1.2,3.8],[1,1,3],[1.19,.55,2.2],[1.5,.4,1.7],[2,.5,1.4],[2.51,.25,1],[3.01,.18,.8]].forEach(([k,a,d])=>ton('sine',f*k,t,d,g*a*.33,0,dest,.004))};
  /* les bruits de fond, pendant d secondes, dans la ligne téléphonique */
  const FOND={
    cloches(t,d){for(let x=.3;x<d-1;x+=1.45)cloche(t+x,[392,330,294][Math.round(x/1.45)%3],.5,tel)},
    train(t,d){ton('sawtooth',311,t+.3,1.1,.16,0,tel,.08);ton('sawtooth',370,t+.3,1.1,.14,0,tel,.08);souffle(t,d,.2,110,.7,'lowpass',tel,.6);for(let x=1.5;x<d-.3;x+=.62)for(const y of[0,.14]){souffle(t+x+y,.09,.42,1300,2.5,'bandpass',tel);ton('sine',95,t+x+y,.09,.3,60,tel)}},
    corne(t,d){for(let x=.4;x<d-2;x+=3.3){ton('sawtooth',98,t+x,2.2,.34,0,tel,.35);ton('sawtooth',147.5,t+x,2.2,.2,0,tel,.35);ton('sine',49,t+x,2.2,.3,0,tel,.35)}for(let x=1.2;x<d-1;x+=2.7)ton('sine',1900,t+x,.34,.05,1250,tel,.05)},
    manege(t,d){const N=[523,659,784,659,587,698,880,698,523,659,784,1047,988,784,698,587],p=.3;for(let i=0;i*p<d-.4;i++){const f=N[i%N.length],x=t+.2+i*p;ton('square',f,x,p*.95,.07,0,tel,.02);ton('triangle',f*2,x,p*.9,.07,0,tel,.02);if(i%3===0)ton('triangle',f/4,x,p*1.6,.16,0,tel,.02);else ton('triangle',f/2,x,p*.5,.06,0,tel,.02)}},
    sirene(t,d){for(let i=0;i*.56<d-.5;i++){const f=i%2?516:420,x=t+.2+i*.56;ton('square',f,x,.55,.1,0,tel,.03);ton('sawtooth',f,x,.55,.07,0,tel,.03)}},
    usine(t,d){souffle(t,d,.07,2600,.6,'highpass',tel,.4);for(let x=.4;x<d-.4;x+=.92){souffle(t+x,.3,.6,2300,9,'bandpass',tel);souffle(t+x,.22,.4,640,6,'bandpass',tel);ton('sine',72,t+x,.28,.55,38,tel);if(Math.round(x/.92)%4===3)souffle(t+x+.4,.5,.16,4200,1,'highpass',tel,.1)}}};
  /* la voix trafiquée : une source grave hachée en syllabes, dont les résonances changent sans arrêt */
  function voix(d){const t=T(),o=ac.createOscillator(),o2=ac.createOscillator(),v=ac.createGain(),f1=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),s=ac.createGain();o.type='sawtooth';o2.type='square';f1.type=f2.type='bandpass';f1.Q.value=5;f2.Q.value=7;v.gain.value=0;s.gain.value=.5;
    o.connect(v);o2.connect(v);v.connect(f1).connect(s);v.connect(f2).connect(s);s.connect(tel);o.frequency.setValueAtTime(82,t);o2.frequency.setValueAtTime(41,t);
    for(let x=0;x<d;){const l=.09+Math.random()*.16,p=Math.random()<.16?.16:.03;o.frequency.linearRampToValueAtTime(70+Math.random()*34,t+x+l);o2.frequency.setValueAtTime((70+Math.random()*30)/2,t+x);
      f1.frequency.setValueAtTime(280+Math.random()*520,t+x);f2.frequency.setValueAtTime(900+Math.random()*1300,t+x);v.gain.setValueAtTime(0,t+x);v.gain.linearRampToValueAtTime(.5+Math.random()*.4,t+x+.025);v.gain.linearRampToValueAtTime(0,t+x+l);x+=l+p}
    o.start(t);o2.start(t);o.stop(t+d+.1);o2.stop(t+d+.1);souffle(t,d,.03,3000,.5,'highpass',tel,.05)}
  return{ouvre,get pret(){return pret()},
    sonnerie:sur((n=2)=>{const t=T();for(let i=0;i<n;i++)for(let x=0;x<.95;x+=.048){ton('triangle',1318,t+i*1.5+x,.03,.16);ton('triangle',1661,t+i*1.5+x,.03,.13)}}),
    decroche:sur(()=>{const t=T();souffle(t,.06,.5,1800,2);ton('sine',140,t,.1,.3,70);souffle(t+.08,3,.03,2500,.4,'highpass')}),
    raccroche:sur(()=>{const t=T();souffle(t,.07,.5,1500,2);ton('sine',120,t,.12,.3,60);for(let i=0;i<3;i++)ton('sine',440,t+.35+i*.42,.22,.09)}),
    voix:sur(voix),fond:sur((k,d)=>{FOND[k]&&FOND[k](T(),d)}),
    tic:sur(a=>{const t=T();ton('square',a?1900:1500,t,.02,.05);souffle(t,.02,.12,4000,3)}),
    arrive:sur(()=>{const t=T();ton('sine',660,t,.14,.14);ton('sine',990,t+.09,.2,.12)}),
    message:sur(()=>{const t=T();ton('triangle',880,t,.12,.08);ton('triangle',1175,t+.1,.2,.07)}),
    radar:sur(()=>{const t=T();ton('sine',420,t,1.5,.2,1500,null,.05);ton('sine',1500,t+1.45,.6,.16);souffle(t,1.5,.05,1800,.5,'bandpass',null,.6)}),
    halo:sur(()=>{const t=T();[784,988,1319].forEach((f,i)=>ton('sine',f,t+i*.11,.9,.11))}),
    verrou:sur(()=>{const t=T();ton('square',880,t,.07,.09);ton('square',1320,t+.08,.16,.09)}),
    epingle:sur(()=>{const t=T();souffle(t,.04,.3,2800,3);ton('sine',520,t,.08,.12)}),
    vote:sur(()=>{const t=T();ton('square',523,t,.1,.08);ton('square',659,t+.12,.1,.08);ton('square',784,t+.24,.22,.08)}),
    refus:sur(()=>{const t=T();ton('sawtooth',196,t,.3,.1,150)}),
    sirenes:sur(d=>{const t=T();for(let i=0;i*.5<d;i++){const f=i%2?590:440;ton('square',f,t+i*.5,.5,.07,0,null,.03);ton('sawtooth',f*1.005,t+i*.5,.5,.06,0,null,.03)}}),
    porte:sur(()=>{const t=T();for(const x of[0,.5,1]){ton('sine',85,t+x,.3,.75,35);souffle(t+x,.2,.5,300,1,'lowpass')}souffle(t+1.35,.6,.45,900,.5,'bandpass');ton('sine',60,t+1.35,.6,.8,30)}),
    rate:sur(()=>{const t=T();ton('sawtooth',185,t,.9,.14,92);ton('sawtooth',139,t+.05,1,.12,70);souffle(t+.2,1.4,.05,500,.4,'lowpass',null,.3)}),
    gagne:sur(()=>{const t=T();[392,523,659,784,1047].forEach((f,i)=>{ton('sawtooth',f,t+i*.14,.5,.09);ton('triangle',f*2,t+i*.14,.5,.08)});[523,659,784,1047].forEach(f=>ton('sawtooth',f,t+.85,1.6,.08,0,null,.03));souffle(t+.85,.08,.5,3000,2);for(let i=0;i<10;i++)souffle(t+1+i*.09,.05,.12,5000+Math.random()*2000,3)}),
    minuit:sur(()=>{const t=T();for(let i=0;i<12;i++)cloche(t+i*.55,196,.7);souffle(t+6.8,3.5,.5,90,.5,'lowpass',null,.05);ton('sine',45,t+6.8,3,.7,28)}),
    coupure:sur(()=>{const t=T();ton('sawtooth',120,t,1.6,.2,28);souffle(t,.1,.5,2000,1)}),
    coeur:sur(()=>{const t=T();ton('sine',62,t,.13,.6,40);ton('sine',55,t+.2,.16,.45,36)})}})();
