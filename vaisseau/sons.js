/* Vaisseau en détresse : tous les sons sont fabriqués ici (Web Audio), rien à télécharger. Pas de voix. */
const SONS=(()=>{
let ac=null,sortie=null,bruitB=null,drone=null,pouls=0;
const t=()=>ac.currentTime;
function ouvre(){if(ac){ac.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;sortie=ac.createGain();sortie.gain.value=.85;sortie.connect(comp);comp.connect(ac.destination);
  bruitB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  /* le ronron des moteurs : deux dents de scie désaccordées derrière un filtre grave */
  const g=ac.createGain();g.gain.value=0;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=150;f.Q.value=2;const o1=ac.createOscillator(),o2=ac.createOscillator();o1.type=o2.type='sawtooth';o1.frequency.value=46;o2.frequency.value=46.7;o1.connect(f);o2.connect(f);f.connect(g);g.connect(sortie);o1.start();o2.start();drone={g,f,o1,o2}}
function note(type,f0,f1,d,vol,quand=0,att=.005){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),T=t()+quand;o.type=type;o.frequency.setValueAtTime(f0,T);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+att);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g);g.connect(sortie);o.start(T);o.stop(T+d+.05)}
function souffle(f0,f1,d,vol,quand=0,q=1,type='lowpass'){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),T=t()+quand;s.buffer=bruitB;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,T);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+.01);g.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(f);f.connect(g);g.connect(sortie);s.start(T,Math.random());s.stop(T+d+.05)}
return{get ac(){return ac},ouvre,
  touche(n=0){const G=[392,440,494,587,659,784];note('triangle',G[n%6],G[n%6],.25,.16);note('sine',G[n%6]*2,G[n%6]*2,.3,.07)},
  tir(){note('sawtooth',2100,260,.16,.12);note('square',1300,180,.13,.05);souffle(2600,200,.5,.3,.07);note('sine',130,45,.35,.3,.07)},
  impact(){note('sine',110,30,.7,.6);souffle(900,60,.9,.55);note('square',180,70,.22,.12);note('sawtooth',61,58,.5,.14,.02)},
  rate(){note('sawtooth',220,110,.3,.12)},
  ok(){note('triangle',660,660,.16,.16);note('triangle',990,990,.3,.14,.11)},
  alerte(){for(let i=0;i<3;i++){note('square',466,466,.22,.11,i*.5);note('square',622,622,.22,.11,i*.5+.25)}},
  pret(){[392,523,659,784,1047].forEach((f,i)=>note('triangle',f,f,.3,.15,i*.09))},
  saut(){souffle(120,5200,1.35,.5,0,3,'bandpass');note('sawtooth',55,330,1.3,.2);note('sine',70,24,2.2,.7,1.3);souffle(4000,80,2.6,.6,1.3);note('sine',1400,90,1.1,.12,1.3)},
  boum(){for(let i=0;i<8;i++){souffle(700,70,.5,.4,i*.28);note('sine',95,35,.4,.4,i*.28)}souffle(1600,30,3.6,.9,2.3);note('sine',85,18,3.2,.9,2.3);note('sawtooth',48,22,2.6,.3,2.3)},
  victoire(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>{note('triangle',f,f,.4,.16,i*.14);note('sine',f/2,f/2,.4,.1,i*.14)})},
  tic(aigu){note('square',aigu?1320:880,aigu?1320:880,.06,.07)},
  repere(){note('sawtooth',160,90,.5,.22);note('square',720,360,.3,.08)},
  /* ambiance : le ronron monte avec la vitesse, un battement grave s'accélère quand la coque faiblit */
  ambiance(dt,o){if(!ac||!drone)return;const T=t();drone.g.gain.setTargetAtTime(o.actif?.16+.1*(o.puiss||0):.05,T,.4);drone.f.frequency.setTargetAtTime(110+260*(o.puiss||0),T,.3);drone.o1.frequency.setTargetAtTime(44+30*(o.puiss||0),T,.3);drone.o2.frequency.setTargetAtTime(44.6+30.6*(o.puiss||0),T,.3);
    if(o.danger>0){pouls-=dt;if(pouls<=0){pouls=mixp(1.1,.36,o.danger);note('sine',64,38,.22,.3+.25*o.danger);if(o.danger>.6)note('square',880,880,.07,.05,.12)}}}}
function mixp(a,b,k){return a+(b-a)*Math.max(0,Math.min(1,k))}
})();
