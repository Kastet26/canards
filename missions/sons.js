/* Les sons du mur : le cliquetis des volets et quelques notes. Rien n'est joué tant que l'écran n'a pas été touché une fois
   (les navigateurs l'exigent), ni si le réglage « Son » est coupé. Pas de voix. */
const SONS=(()=>{
let ac=null,clic=null,sortie=null,actif=true,der=0;
function ouvre(){try{if(!ac){ac=new(window.AudioContext||webkitAudioContext)();sortie=ac.createGain();sortie.gain.value=.8;sortie.connect(ac.destination);
      clic=ac.createBuffer(1,ac.sampleRate*.03|0,ac.sampleRate);const d=clic.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(ac.sampleRate*.004))}
    if(ac.state!=='running')ac.resume()}catch(e){}}
const pret=()=>actif&&ac&&ac.state==='running';
function note(f,t,d,v,type='triangle'){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(sortie);o.start(t);o.stop(t+d+.05)}
const AIRS={
  /* quatre notes de film d'espionnage */
  reussi:[[392,0,.5,.09],[466,.16,.5,.09],[554,.32,.5,.09],[784,.5,1.1,.1],[196,0,.7,.08,'sine']],
  grille:[[415,0,.35,.08,'sawtooth'],[311,.2,.35,.08,'sawtooth'],[208,.42,.9,.09,'sawtooth']],
  niveau:[[523,0,.3,.09],[659,.13,.3,.09],[784,.26,.3,.09],[1047,.4,1.3,.11],[262,0,1.2,.07,'sine'],[1319,.55,1.1,.05]],
  agent:[[880,0,.25,.05],[1175,.1,.5,.05]],
  alerte:[[466,0,.42,.09,'square'],[370,.45,.42,.09,'square'],[466,.9,.42,.09,'square'],[370,1.35,.6,.09,'square']],
  signal:[[262,0,1.4,.11,'sawtooth'],[392,0,1.4,.09,'sawtooth'],[523,0,1.6,.09,'square'],[131,0,1.6,.12,'sine']],
  tic:[[1400,0,.07,.05,'square']],
  question:[[196,0,.12,.07],[196,.14,.12,.07],[196,.28,.12,.07],[196,.42,.12,.07],[233,.56,.5,.08]],
  revele:[[587,0,.3,.09],[784,.1,.9,.1],[294,0,.8,.07,'sine']]};
return{ouvre,get actif(){return actif},set actif(v){actif=!!v},
  joue(n){if(!pret()||!AIRS[n])return;const t=ac.currentTime+.03;for(const[f,q,d,v,ty]of AIRS[n])note(f,t+q,d,v,ty)},
  /* n volets viennent de basculer */
  volets(n){if(!pret())return;const T=ac.currentTime;if(T-der<.028)return;der=T;const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=clic;s.playbackRate.value=.75+Math.random()*.6;
    f.type='bandpass';f.frequency.value=2200+Math.random()*1400;f.Q.value=.8;g.gain.value=Math.min(.22,.05+n*.012);s.connect(f).connect(g).connect(sortie);s.start()}}})();
