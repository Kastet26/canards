/* Le bouton interdit : les bruits, fabriqués dans la page (aucun fichier). Que des bruits de matière et d'instruments : ni voix, ni cri.
   BRUITS(contexte, sortie) rend la boîte à bruits ; la tablette et les écrans de la soirée (ensemble/bouton.js) ont chacun la leur. */
'use strict';
function BRUITS(ac,S){const br=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=br.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
const ton=(f,t,dur,{v=.2,type='sine',f2,g=dur,a=.006,lp}={})=>{const o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+g);
  e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));let s=o;if(lp){const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=lp;o.connect(q);s=q}s.connect(e);e.connect(S);o.start(t);o.stop(t+dur+.05)};
const souf=(t,dur,{v=.2,f=1000,f2,q=1,type='bandpass',a=.005}={})=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),e=ac.createGain();s.buffer=br;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);
  e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));s.connect(b);b.connect(e);e.connect(S);s.start(t,Math.random()*.6);s.stop(t+dur+.05)};
const N=()=>ac.currentTime+.005;
return{
  clac(){const t=N();ton(170,t,.09,{v:.5,type:'triangle',f2:70});souf(t,.035,{v:.4,f:2600,q:.8});souf(t+.05,.05,{v:.18,f:900})},
  relache(){const t=N();ton(230,t,.05,{v:.2,type:'triangle',f2:150});souf(t,.025,{v:.2,f:3400})},
  buzz(){const t=N();for(const f of[116,117.5,233])ton(f,t,.55,{v:.13,type:'sawtooth',lp:1500,a:.01})},
  oui(){const t=N();[659,880,1319].forEach((f,i)=>ton(f,t+i*.08,.4,{v:.13,type:'triangle'}))},
  non(){const t=N();ton(330,t,.2,{v:.16,type:'triangle',f2:300});ton(247,t+.18,.4,{v:.16,type:'triangle',f2:208})},
  hop(){const t=N();ton(210,t,.2,{v:.2,f2:640,g:.13});souf(t,.12,{v:.06,f:1600})},
  pose(){const t=N();ton(120,t,.16,{v:.4,f2:58});souf(t,.06,{v:.16,f:700})},
  tic(){const t=N();ton(1250,t,.04,{v:.12,type:'square',lp:3400})},
  bip(){const t=N();ton(880,t,.12,{v:.13,type:'square',lp:2600})},
  /* le disjoncteur, puis tout s'éteint */
  saute(){const t=N();souf(t,.05,{v:.6,f:2000,q:.5});ton(95,t,.5,{v:.5,f2:36});ton(420,t+.05,1.3,{v:.09,type:'sawtooth',f2:38,g:1.2,lp:900})},
  rallume(){const t=N();ton(90,t,.12,{v:.4,f2:60});ton(60,t+.05,1,{v:.09,type:'sawtooth',f2:240,g:.8,lp:900,a:.3});souf(t,.04,{v:.35,f:2400})},
  /* une nappe grave et des battements de cœur, pour le noir */
  noir(d){const t=N();for(const[f,v]of[[41,.3],[61.7,.13],[82.8,.07]])ton(f,t,d,{v,a:1.2,type:'triangle'});for(let i=.9;i<d-.6;i+=1.05){ton(58,t+i,.16,{v:.5,f2:40});ton(52,t+i+.24,.18,{v:.34,f2:36})}},
  /* la sirène : elle monte et redescend */
  sirene(d,v=.13){const t=N();for(const k of[1,1.006,.5]){const o=ac.createOscillator(),q=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';q.type='lowpass';q.frequency.value=2100;o.frequency.setValueAtTime(420*k,t);
      for(let x=0;x<d;x+=1.7){o.frequency.exponentialRampToValueAtTime(920*k,t+x+.75);o.frequency.exponentialRampToValueAtTime(420*k,t+x+1.7)}
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v*(k===.5?.6:1),t+.15);g.gain.setValueAtTime(v*(k===.5?.6:1),t+d-.5);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(q);q.connect(g);g.connect(S);o.start(t);o.stop(t+d+.1)}},
  fele(){const t=N();for(let i=0;i<5;i++)souf(t+i*.022+Math.random()*.02,.05,{v:.34,f:2600+Math.random()*3200,q:3});ton(2300,t,.12,{v:.07,f2:1500})},
  casse(){const t=N();souf(t,.25,{v:.6,f:3000,q:.4,type:'highpass'});for(let i=0;i<22;i++){const d=Math.random()**1.7*1.1;ton(1900+Math.random()*4600,t+d,.18+Math.random()*.3,{v:.05+.05*Math.random(),type:'sine'})}},
  tinte(){const t=N();ton(2100+Math.random()*250,t,.6,{v:.14});ton(5300,t,.25,{v:.05})},
  glisse(){const t=N();souf(t,1.1,{v:.18,f:240,f2:130,q:1.4,a:.15});for(let i=0;i<7;i++)ton(70+Math.random()*30,t+i*.14,.1,{v:.09,type:'square',lp:500})},
  clang(){const t=N();for(const[f,v]of[[98,.4],[211,.18],[347,.1],[523,.05]])ton(f,t,.9,{v,type:'triangle'});souf(t,.08,{v:.4,f:900})},
  allume(){const t=N();souf(t,.35,{v:.22,f:3200,f2:900,q:.7,a:.04})},
  souffle(){const t=N();souf(t,.5,{v:.28,f:700,f2:260,q:.6,a:.05})},
  gresille(){const t=N();for(let i=0;i<9;i++)souf(t+Math.random()*.6,.03+Math.random()*.05,{v:.16,f:4200,q:2});ton(100,t,.6,{v:.07,type:'square',lp:1200})},
  boum(){const t=N();ton(90,t,1.5,{v:.8,f2:26,g:.9});souf(t,1.3,{v:.6,f:900,f2:90,q:.4,type:'lowpass'});souf(t,.1,{v:.4,f:3000})},
  tambour(d){const t=N();for(let x=0;x<d;x+=.052)souf(t+x,.05,{v:.05+.2*(x/d)**1.6,f:240+120*(x/d),q:.9})},
  fanfare(){const t=N(),L=[[392,0,.16],[392,.17,.1],[392,.29,.1],[523.25,.42,.34],[659.25,.78,.2],[523.25,1,.16],[659.25,1.18,.18],[783.99,1.38,1.3]];
    for(const[f,d,l]of L)for(const[k,v]of[[1,.1],[1.003,.07],[1.498,.045],[.5,.09]])ton(f*k,t+d,l+.12,{v,type:'sawtooth',lp:2700,a:.018});for(const d of[.42,1.38])souf(t+d,1.2,{v:.12,f:6500,q:.5,type:'highpass'})},
  gong(){const t=N();for(const[f,v]of[[110,.3],[221,.15],[331,.08],[446,.05]])ton(f,t,3.2,{v,a:.012})}}}
