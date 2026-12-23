/* Le petit bac : tous les sons sont fabriqués ici (Web Audio), rien à télécharger. Pas de voix. */
const SONS=(()=>{let ac=null,sortie=null,bruit=null;
function ouvre(){if(ac){ac.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.8;sortie.connect(k);k.connect(ac.destination);
  bruit=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
function note(type,f,d,v,q=0,f1=f){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),T=ac.currentTime+q;o.type=type;o.frequency.setValueAtTime(f,T);if(f1!==f)o.frequency.exponentialRampToValueAtTime(f1,T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.005);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g);g.connect(sortie);o.start(T);o.stop(T+d+.05)}
function frotte(f,d,v,q=0,Q=2){if(!ac)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),T=ac.currentTime+q;s.buffer=bruit;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=Q;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.01);g.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(b);b.connect(g);g.connect(sortie);s.start(T,Math.random()*.8);s.stop(T+d+.05)}
/* la cloche de l'école : un marteau rapide sur du bronze */
const cloche=(n=9)=>{for(let i=0;i<n;i++)[1,2.01,2.76,5.4].forEach((k,j)=>note('sine',1180*k,.42,.13/(j+1),i*.085))};
return{get ac(){return ac},ouvre,cloche,
  arrivee:n=>{note('triangle',[523,587,659,784,880,1047][n%6],.3,.18)},
  craie(){for(let i=0;i<3;i++)frotte(3200+Math.random()*1800,.09,.35,i*.1,3);note('triangle',210,.05,.2)},
  tac(){frotte(2600,.04,.4,0,4);note('triangle',320,.04,.1)},
  tic:vite=>{note('square',vite?1250:900,.045,.05)},
  stop(){note('square',160,.5,.22,0,90);cloche(7)},
  bien(){note('triangle',784,.18,.15);note('triangle',1175,.28,.15,.09)},
  notes(){[523,659,784,1047].forEach((f,i)=>note('triangle',f,.34,.15,i*.1))},
  fin(){[523,523,784,659,784,1047,1319].forEach((f,i)=>{note('triangle',f,.42,.16,i*.15);note('sine',f/2,.42,.1,i*.15)})}}})();
