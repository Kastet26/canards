/* Le distributeur : les bruits, fabriqués dans la page (aucun fichier). BRUITS(contexte, sortie) rend la boîte à bruits. */
'use strict';
function BRUITS(ac,S){const br=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=br.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
const ton=(f,t,dur,{v=.2,type='sine',f2,g=dur,a=.006,lp}={})=>{const o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+g);
  e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));let s=o;if(lp){const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=lp;o.connect(q);s=q}s.connect(e);e.connect(S);o.start(t);o.stop(t+dur+.05)};
const souf=(t,dur,{v=.2,f=1000,f2,q=1,type='bandpass',a=.005}={})=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),e=ac.createGain();s.buffer=br;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);
  e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));s.connect(b);b.connect(e);e.connect(S);s.start(t,Math.random()*.6);s.stop(t+dur+.05)};
const N=()=>ac.currentTime+.005,GAMME=[523,587,659,698,784,880,988,1047,1175,1319,392,1568];
/* un ferraillement : des partiels qui ne s'accordent pas, comme une vraie carcasse de tôle */
const tole=(t,v,k=1)=>{for(const[f,g,d]of[[74,1,.35],[131,.6,.3],[217,.4,.42],[389,.24,.5],[611,.16,.36],[1130,.08,.24]])ton(f*k*(.98+Math.random()*.04),t,d,{v:v*g,type:'triangle',f2:f*k*.93});souf(t,.06,{v:v*.8,f:900,q:.6});for(let i=0;i<4;i++)souf(t+.04+Math.random()*.22,.03,{v:v*.16,f:2500+Math.random()*3500,q:4})};
return{
  /* une touche : son déclic, puis sa note */
  touche(i){const t=N();souf(t,.02,{v:.3,f:2800});ton(GAMME[i]||700,t+.01,.13,{v:.12,type:'square',lp:2600});ton((GAMME[i]||700)*1.5,t+.01,.1,{v:.04})},
  ok(){const t=N();[784,988,1175].forEach((f,i)=>ton(f,t+i*.07,.22,{v:.12,type:'square',lp:2400}))},
  non(){const t=N();ton(196,t,.18,{v:.18,type:'square',lp:900});ton(156,t+.2,.36,{v:.18,type:'square',lp:900})},
  tic(){ton(1250,N(),.04,{v:.1,type:'square',lp:3400})},
  encaisse(){const t=N();ton(2093,t,.5,{v:.12});ton(2637,t+.08,.9,{v:.13});ton(5274,t+.08,.3,{v:.04});souf(t,.05,{v:.18,f:5200,q:2})},
  /* le moteur du ressort, d secondes */
  moteur(d){const t=N(),o=ac.createOscillator(),q=ac.createBiquadFilter(),g=ac.createGain(),m=ac.createOscillator(),k=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(60,t);o.frequency.exponentialRampToValueAtTime(96,t+.25);o.frequency.setValueAtTime(96,t+d-.15);o.frequency.exponentialRampToValueAtTime(48,t+d);
    q.type='lowpass';q.frequency.value=950;m.frequency.value=19;k.gain.value=.03;m.connect(k);k.connect(g.gain);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.11,t+.08);g.gain.setValueAtTime(.11,t+d-.08);g.gain.exponentialRampToValueAtTime(.0001,t+d+.02);o.connect(q);q.connect(g);g.connect(S);o.start(t);m.start(t);o.stop(t+d+.05);m.stop(t+d+.05);
    for(let x=.1;x<d;x+=.21)souf(t+x,.03,{v:.07,f:3200+Math.random()*900,q:5})},
  bute(){const t=N();ton(150,t,.12,{v:.3,type:'triangle',f2:80});souf(t,.05,{v:.2,f:1400});ton(700,t+.05,.5,{v:.05,type:'triangle',f2:520})},
  coince(){const t=N();ton(330,t,.22,{v:.15,type:'square',lp:1300});ton(311,t+.22,.22,{v:.15,type:'square',lp:1300});ton(294,t+.44,.6,{v:.16,type:'square',lp:1300,f2:262})},
  coup(f=1){tole(N(),.34*f,.9+Math.random()*.25)},
  toc(){const t=N();ton(420,t,.07,{v:.22,type:'triangle',f2:260});souf(t,.03,{v:.2,f:2400});ton(2900,t,.12,{v:.03})},
  siffle(){const t=N();souf(t,.42,{v:.10,f:1500,f2:420,q:.9,a:.06})},
  chute(){const t=N();tole(t,.5,.8);ton(64,t,.3,{v:.5,f2:38});tole(t+.16,.16,1.1);souf(t+.3,.05,{v:.08,f:1600})},
  trappe(){const t=N();souf(t,.18,{v:.14,f:700,f2:1700,q:1.2,a:.04});ton(170,t+.13,.12,{v:.2,type:'triangle',f2:110})},
  imprime(d=1.1){const t=N();for(let x=0;x<d;x+=.052)souf(t+x,.036,{v:.09+.05*(Math.random()>.5),f:2300+500*Math.sin(x*21),q:3.2});ton(118,t,d,{v:.04,type:'sawtooth',lp:700});souf(t+d+.04,.1,{v:.24,f:4200,q:.8})},
  range(){const t=N();souf(t,.16,{v:.1,f:2600,f2:900,q:.7,a:.03})},
  coin(n=1){for(let i=0;i<n;i++){const t=N()+i*.26,o=ac.createOscillator(),g=ac.createGain(),a=ac.createBiquadFilter(),b=ac.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(300,t);o.frequency.linearRampToValueAtTime(265,t+.05);o.frequency.exponentialRampToValueAtTime(190,t+.2);a.type=b.type='bandpass';a.frequency.setValueAtTime(1500,t);a.frequency.linearRampToValueAtTime(950,t+.2);a.Q.value=5;b.frequency.value=2700;b.Q.value=7;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.8,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(a);o.connect(b);a.connect(g);b.connect(g);g.connect(S);o.start(t);o.stop(t+.25)}},
  coupure(){const t=N();souf(t,.05,{v:.6,f:2000,q:.5});ton(95,t,.5,{v:.5,f2:36});ton(420,t+.05,1.3,{v:.09,type:'sawtooth',f2:38,g:1.2,lp:900})},
  rallume(){const t=N();ton(90,t,.12,{v:.4,f2:60});ton(60,t+.05,1,{v:.09,type:'sawtooth',f2:240,g:.8,lp:900,a:.3});souf(t,.04,{v:.35,f:2400})},
  gresille(){const t=N();for(let i=0;i<5;i++)souf(t+Math.random()*.4,.03+Math.random()*.04,{v:.07,f:4200,q:2})},
  jackpot(){const t=N(),L=[523,659,784,1047,784,1047,1319,1568];L.forEach((f,i)=>{for(const[k,v]of[[1,.12],[2,.04]])ton(f*k,t+i*.11,.2,{v,type:'square',lp:3000})});for(let i=0;i<26;i++)ton(2400+Math.random()*2600,t+.5+Math.random()*1.9,.2,{v:.05});for(const f of[523,659,784,1047])ton(f,t+.95,1.6,{v:.07,type:'sawtooth',lp:2400,a:.02})}}}
