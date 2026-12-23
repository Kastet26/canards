/* Les urgences : tous les sons sont fabriqués ici (Web Audio), rien à télécharger. Pas de voix.
   Le bip du moniteur suit le cœur du patient : c'est lui qui met la pression. */
const SONS=(()=>{
let ac=null,sortie=null,bruitB=null,plat=null,charge=null;
const t=()=>ac.currentTime;
function ouvre(){if(ac){ac.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;sortie=ac.createGain();sortie.gain.value=.85;sortie.connect(comp);comp.connect(ac.destination);
  bruitB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  /* la tonalité continue du tracé plat */
  const g=ac.createGain();g.gain.value=0;const o=ac.createOscillator();o.type='sine';o.frequency.value=988;o.connect(g);g.connect(sortie);o.start();plat={g,o};
  /* le sifflement du défibrillateur qui charge */
  const g2=ac.createGain();g2.gain.value=0;const o2=ac.createOscillator();o2.type='sawtooth';o2.frequency.value=200;const f2=ac.createBiquadFilter();f2.type='bandpass';f2.Q.value=6;f2.frequency.value=800;o2.connect(f2);f2.connect(g2);g2.connect(sortie);o2.start();charge={g:g2,o:o2,f:f2}}
function note(type,f0,f1,d,vol,quand=0,att=.005){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),T=t()+quand;o.type=type;o.frequency.setValueAtTime(f0,T);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+att);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g);g.connect(sortie);o.start(T);o.stop(T+d+.05)}
function souffle(f0,f1,d,vol,quand=0,q=1,type='lowpass'){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),T=t()+quand;s.buffer=bruitB;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,T);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+.012);g.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(f);f.connect(g);g.connect(sortie);s.start(T,Math.random());s.stop(T+d+.05)}
/* boîte à musique : la berceuse de Brahms (1868, domaine public) */
const BERCEUSE=[[659,1],[659,1],[784,3],[659,1],[659,1],[784,3],[659,1],[784,1],[1047,2],[988,2],[880,2],[880,2],[784,3]];
return{get ac(){return ac},ouvre,
  touche(n=0){const G=[523,587,659,784,880,1047];note('sine',G[n%6],G[n%6],.3,.16);note('triangle',G[n%6]*2,G[n%6]*2,.18,.05)},
  /* le bip du moniteur : plus aigu quand le cœur va bien, plus grave quand il faiblit */
  bip(sante=1){note('sine',700+260*sante,700+260*sante,.09,.085,0,.004)},
  alarme(){note('square',932,932,.16,.07);note('square',698,698,.16,.07,.2)},
  /* un instrument change de main : tintement d'acier */
  passe(){note('triangle',2093,2093,.22,.1);note('sine',3136,3136,.3,.05,.02);souffle(6000,3000,.06,.1,0,2,'highpass')},
  faux(){note('sawtooth',196,98,.34,.2);note('square',147,110,.3,.08,.04)},
  geste(){note('sine',880,1320,.12,.1);note('triangle',1320,1320,.16,.07,.08)},
  gueri(){[659,784,988,1319].forEach((f,i)=>{note('triangle',f,f,.3,.13,i*.075);note('sine',f*2,f*2,.3,.04,i*.075)})},
  pop(){note('sine',420,880,.1,.12);souffle(2400,500,.12,.12)},
  tic(aigu){note('square',aigu?1320:880,aigu?1320:880,.06,.06)},
  annonce(){[523,659,784].forEach((f,i)=>note('triangle',f,f,.24,.13,i*.11))},
  atchoum(){souffle(500,1400,.32,.22,0,3,'bandpass');souffle(5200,700,.55,.75,.34,1.2,'bandpass');note('sawtooth',320,120,.4,.14,.34)},
  berceuse(i){const n=BERCEUSE[i%BERCEUSE.length];note('sine',n[0],n[0],.9,.11,0,.004);note('triangle',n[0]*2,n[0]*2,.5,.035,0,.004);return n[1]*.3},
  reveil(){note('sawtooth',300,520,.5,.1);note('sawtooth',380,610,.5,.07,.12)},
  dodo(){[784,659,523].forEach((f,i)=>note('sine',f,f,.6,.12,i*.22))},
  /* tracé plat : la tonalité continue ; charge : le sifflement monte avec la jauge */
  plat(on){if(!plat)return;plat.g.gain.setTargetAtTime(on?.07:0,t(),.05)},
  charge(k){if(!charge)return;charge.g.gain.setTargetAtTime(k>0?.05+.1*k:0,t(),.08);charge.o.frequency.setTargetAtTime(180+1500*k*k,t(),.1);charge.f.frequency.setTargetAtTime(500+2600*k,t(),.1)},
  choc(){souffle(3000,90,.5,.9);note('sine',120,30,.6,.8);note('square',60,45,.25,.25);note('sawtooth',1800,200,.12,.15)},
  repart(){[440,554,659,880].forEach((f,i)=>note('triangle',f,f,.32,.14,i*.1))},
  perdu(){note('sawtooth',220,55,1.6,.22);note('sine',165,41,1.9,.3,.1);souffle(800,60,1.8,.3,.1)},
  sauve(){[523,659,784,1047].forEach((f,i)=>{note('triangle',f,f,.36,.15,i*.12);note('sine',f/2,f/2,.36,.08,i*.12)})},
  victoire(){[523,659,784,1047,784,1047,1319,1568].forEach((f,i)=>{note('triangle',f,f,.42,.16,i*.14);note('sine',f/2,f/2,.42,.1,i*.14)})}}
})();
