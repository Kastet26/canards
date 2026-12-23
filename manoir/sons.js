/* Meurtre au manoir : tous les sons sont fabriqués ici (pluie, tonnerre, horloge, orgue, petit jazz de nuit). */
const SONS=(()=>{
let ac=null,sortie=null,bruit=null,zik=null,pas=-1,niveau=0;
function ouvre(){if(ac)return ac.resume();try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.75;sortie.connect(k).connect(ac.destination);
  bruit=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;zik=ac.createGain();zik.gain.value=0;zik.connect(sortie);
  const b=ac.createBufferSource(),f=ac.createBiquadFilter(),h=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruit;b.loop=true;f.type='lowpass';f.frequency.value=2600;h.type='highpass';h.frequency.value=380;g.gain.value=.035;b.connect(f).connect(h).connect(g).connect(sortie);b.start()}catch(e){ac=null}}
function ton(type,f,t,d,v,f2,vers,att=.008){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(g).connect(vers||sortie);o.start(t);o.stop(t+d+.05)}
function souffle(t,d,v,f0,f1,type,vers){if(!ac)return;const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruit;b.loop=true;f.type=type||'bandpass';f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.05,d*.2));g.gain.exponentialRampToValueAtTime(.0004,t+d);b.connect(f).connect(g).connect(vers||sortie);b.start(t,Math.random()*2);b.stop(t+d+.05)}
const mf=m=>440*2**((m-69)/12),t0=()=>ac?ac.currentTime+.02:0;
const orgue=(notes,d,v=.05,ret=0)=>{const t=t0()+ret;for(const m of notes){ton('sawtooth',mf(m),t,d,v*.5,0,0,.05);ton('sine',mf(m),t,d*1.1,v,0,0,.05);ton('sine',mf(m+12),t,d,v*.6,0,0,.05)}};
return{ouvre,
  tonnerre(f=1){if(!ac)return;const t=t0();souffle(t,.25,.35*f,3500,500);souffle(t+.05,3.4,.6*f,260,48,'lowpass');souffle(t+.7,2.6,.35*f,150,40,'lowpass')},
  coupure(){if(!ac)return;const t=t0();ton('square',120,t,.12,.12,40);souffle(t,.2,.3,4000,300);ton('sawtooth',110,t+.05,1.1,.05,28)},
  cri(){if(!ac)return;const t=t0();for(const[f,v]of[[880,.07],[1325,.05],[1760,.03]]){ton('sawtooth',f*.8,t,.28,v,f*1.35,0,.05);ton('sawtooth',f*1.35,t+.26,.95,v,f*.62,0,.02)}},
  indice(){orgue([38,50,53,57],1.4,.06);orgue([38,49,52,58],2.6,.06,.55)},
  parole(){if(!ac)return;const t=t0();ton('sine',880,t,1.1,.12);ton('sine',2217,t,.7,.03)},
  pose(){if(!ac)return;const t=t0();ton('triangle',330,t,.14,.18,190);souffle(t,.06,.12,1800,700)},
  arrive(){if(!ac)return;const t=t0();ton('sine',659,t,.4,.08);ton('sine',988,t+.09,.5,.07)},
  tic(g){if(!ac)return;const t=t0();ton('square',g?1900:1450,t,.03,.05);souffle(t,.02,.09,5000,3000)},
  coeur(){if(!ac)return;const t=t0();ton('sine',62,t,.2,.55,38);ton('sine',58,t+.24,.22,.4,34)},
  carillon(n=1){if(!ac)return;const t=t0();for(let i=0;i<n;i++)for(const[f,v]of[[196,.12],[392,.05],[523,.04],[831,.02]])ton('sine',f,t+i*1.05,2.4,v)},
  revele(bon){if(!ac)return;orgue([33,45,48,52,57],3.2,.08);const t=t0();if(bon)[69,72,76,81,84].forEach((m,i)=>ton('triangle',mf(m),t+.9+i*.11,.8,.09));else{ton('sawtooth',mf(57),t+.8,.4,.06,mf(55));ton('sawtooth',mf(51),t+1.25,1.2,.06,mf(44))}},
  /* contrebasse, balais et vibraphone pendant les discussions */
  jazz(T,v){if(!ac)return;if(v!==niveau){niveau=v;zik.gain.setTargetAtTime(v,ac.currentTime,.8)}const P=60/92/3,p=Math.floor(T/P);if(p===pas)return;pas=p;if(!v)return;const t=t0(),q=p%12,mes=Math.floor(p/12)%8,rac=[38,38,43,38,46,45,38,45][mes];
    if(q%3===0){const k=[0,3,7,10][q/3]+(q===9?1:0);ton('triangle',mf(rac+k),t,.42,.3,0,zik,.012);ton('sine',mf(rac+k),t,.36,.3,0,zik)}
    if(q%3===0||q%3===2)souffle(t,q%3?.05:.09,q%6===3?.09:.045,6500,8000,'highpass',zik);
    const M={0:[62,0],1:[65,5],2:[69,8],14:[68,0],17:[65,3],36:[70,2],41:[69,0],60:[72,0],62:[69,5],65:[65,9]},n=Math.floor(p%96);for(const c in M)if(+c===n){const m=M[c][0];ton('sine',mf(m),t,1.4,.09,0,zik);ton('sine',mf(m+24),t,.4,.02,0,zik)}
    if(q===0&&mes%2===0)for(const i of[12,15,19,22])ton('sine',mf(rac+i+12),t+.01*i%0.05,1.8,.022,0,zik)}}})();
