/* L'ascenseur : le son. SONS(contexte, sortie) → {charge(n), joue(n,{v,boucle,vite,fondu}) → {arrete(s),vitesse(v,s),volume(v,s)}, et les petits bruits de la cabine, fabriqués ici}.
   Les ambiances des étages et la musique sont des fichiers (son/, écrits par outils/sons.py). */
'use strict';
function SONS(ac,S){const B={},att={};const br=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=br.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
const N=()=>ac.currentTime+.005;
const ton=(f,t,dur,{v=.2,type='sine',f2,a=.004,lp}={})=>{const o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));let s=o;if(lp){const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=lp;o.connect(q);s=q}s.connect(e);e.connect(S);o.start(t);o.stop(t+dur+.05)};
const souf=(t,dur,{v=.2,f=1000,f2,q=1,type='bandpass',a=.005}={})=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),e=ac.createGain();s.buffer=br;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));s.connect(b);b.connect(e);e.connect(S);s.start(t,Math.random()*.6);s.stop(t+dur+.05)};
const charge=n=>B[n]?Promise.resolve(B[n]):att[n]||(att[n]=fetch(`son/${n}.mp3`).then(r=>{if(!r.ok)throw Error(n);return r.arrayBuffer()}).then(b=>new Promise((o,k)=>ac.decodeAudioData(b,o,k))).then(b=>{delete att[n];const L=Object.keys(B).filter(x=>x!=='musique');if(L.length>9)delete B[L[0]];return B[n]=b}).catch(e=>{delete att[n];throw e}));
const RIEN={arrete(){},vitesse(){},volume(){}};
function joue(n,{v=1,boucle=false,vite=1,fondu=.02,depuis=0}={}){const g=ac.createGain();g.connect(S);g.gain.setValueAtTime(.0001,N());g.gain.linearRampToValueAtTime(v,N()+fondu);let s=null,fini=false;
  const part=b=>{if(fini)return;s=ac.createBufferSource();s.buffer=b;s.loop=boucle;s.playbackRate.value=vite;s.connect(g);s.start(0,depuis)};if(B[n])part(B[n]);else charge(n).then(part,()=>{});
  return{arrete(d=.5){if(fini)return;fini=true;const t=N();g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(.0001,t,d/3);if(s)try{s.stop(t+d*1.6)}catch(e){}},vitesse(x,d=1){vite=x;if(s)s.playbackRate.linearRampToValueAtTime(x,N()+d)},volume(x,d=.4){const t=N();g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(Math.max(.0001,x),t,d/3)}}}
let mot=null;
return{charge,joue,RIEN,
  bip(){const t=N();ton(1250,t,.07,{v:.10,type:'triangle'});souf(t,.02,{v:.12,f:3200,q:2});ton(180,t,.05,{v:.16,f2:110})},
  non(){const t=N();for(const x of[0,.19])ton(155,t+x,.15,{v:.20,type:'square',lp:900})},
  /* l'arrivée : un carillon pour monter, deux pour descendre */
  ding(n=1){const t=N();for(let i=0;i<n;i++)for(const[k,v,d]of[[1,.24,1.5],[2.01,.09,1.0],[3.02,.05,.6],[5.4,.03,.25]])ton((i?784:988)*k,t+i*.34,d,{v})},
  porte(ouvre=true,d=1.1){const t=N();souf(t,d,{v:.13,f:ouvre?420:900,f2:ouvre?950:380,q:.8,a:.12});ton(ouvre?82:120,t,d,{v:.07,type:'sawtooth',f2:ouvre?126:78,lp:380,a:.1});ton(92,t+d*.94,.14,{v:.26,f2:50});souf(t+d*.95,.05,{v:.12,f:700})},
  claque(){const t=N();ton(110,t,.5,{v:.8,f2:34});souf(t,.16,{v:.5,f:900,q:.5});souf(t,.5,{v:.2,f:2600,q:3})},
  cahot(v=.5){const t=N();ton(70,t,.3,{v,f2:38});souf(t,.10,{v:v*.35,f:380,q:.7})},
  cloche(){const t=N();for(let i=0;i<17;i++)for(const[k,v]of[[1,.09],[2.76,.05],[5.4,.03]])ton(1420*k,t+i*.055,.16,{v})},
  crissement(){const t=N();souf(t,1.1,{v:.13,f:2300,f2:900,q:9,a:.05});ton(620,t,1.0,{v:.05,type:'sawtooth',f2:210,lp:2400})},
  /* le moteur, tenu pendant le voyage ; sa hauteur suit la vitesse */
  moteur(x){if(x===0){if(mot){const m=mot;mot=null;m.g.gain.setTargetAtTime(.0001,N(),.12);for(const o of m.O)o.stop(N()+.7)}return}if(!mot){const g=ac.createGain(),q=ac.createBiquadFilter(),O=[],t=N();q.type='lowpass';q.frequency.value=420;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.12,t+.5);for(const[f,v,y]of[[49,1,'sawtooth'],[98.6,.5,'triangle'],[147,.22,'sine']]){const o=ac.createOscillator(),k=ac.createGain();o.type=y;o.frequency.value=f*.6;k.gain.value=v;o.connect(k);k.connect(q);o._f=f;O.push(o);o.start(t)}q.connect(g);g.connect(S);mot={g,O}}
    for(const o of mot.O)o.frequency.setTargetAtTime(o._f*x,N(),.35)}}}
