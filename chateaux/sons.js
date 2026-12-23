/* Les sons de la bataille, entièrement fabriqués (Web Audio) : cor, tambours et luth, catapultes, pierres qui roulent, poudre. Aucune voix. */
const SONS={ac:null,g:null,on:false,
  demarre(){if(this.ac){this.ac.resume();return}const A=this.ac=new(window.AudioContext||window.webkitAudioContext)();const k=A.createDynamicsCompressor();k.threshold.value=-16;k.ratio.value=6;this.g=A.createGain();this.g.gain.value=.85;this.g.connect(k).connect(A.destination);
    this.mus=A.createGain();this.mus.gain.value=0;this.mus.connect(this.g);const n=A.createBuffer(1,A.sampleRate*3,A.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.br=n;if(this.veut)this.musique(1)},
  env(v,a,d,t,dest){const g=this.ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);let s=g;if(dest&&dest.pan!==undefined){const p=this.ac.createStereoPanner?this.ac.createStereoPanner():null;if(p){p.pan.value=dest.pan;g.connect(p);p.connect(this.g);return g}g.connect(this.g);return g}s.connect(dest||this.g);return g},
  ton(f,v,a,d,q={}){if(!this.ac)return;const t=q.abs||(q.t||0)+this.ac.currentTime,o=this.ac.createOscillator();o.type=q.type||'sine';o.frequency.setValueAtTime(f,t);if(q.f2)o.frequency.exponentialRampToValueAtTime(q.f2,t+a+d);let e=this.env(v,a,d,t,q.dest);if(q.lp){const l=this.ac.createBiquadFilter();l.type='lowpass';l.frequency.value=q.lp;l.connect(e);e=l}o.connect(e);o.start(t);o.stop(t+a+d+.05)},
  bruit(v,a,d,f,q={}){if(!this.ac)return;const t=q.abs||(q.t||0)+this.ac.currentTime,s=this.ac.createBufferSource(),l=this.ac.createBiquadFilter();s.buffer=this.br;l.type=q.type||'bandpass';l.frequency.setValueAtTime(f,t);if(q.f2)l.frequency.exponentialRampToValueAtTime(q.f2,t+a+d);l.Q.value=q.q||1;s.connect(l).connect(this.env(v,a,d,t,q.dest));s.start(t,Math.random());s.stop(t+a+d+.05)},
  /* la marche : tambour grave, caisse, bourdon de vielle et une ritournelle en mode de ré */
  AIR:[62,0,65,67,69,0,67,65,64,0,62,64,65,0,62,0,69,0,72,74,72,0,69,67,65,67,69,65,62,0,0,0],
  musique(on){this.veut=!!on;if(!this.ac)return;const A=this.ac;this.on=!!on;this.mus.gain.cancelScheduledValues(A.currentTime);this.mus.gain.setTargetAtTime(on?.42:0,A.currentTime,.5);if(on&&!this.tm){this.pas=0;this.tN=A.currentTime+.15;this.tm=setInterval(()=>this.joue(),50)}else if(!on&&this.tm)setTimeout(()=>{if(!this.on){clearInterval(this.tm);this.tm=null}},1800)},
  k:0,joue(){const A=this.ac;if(!A||A.state!=='running')return;if(this.tN<A.currentTime-.3)this.tN=A.currentTime+.05;while(this.tN<A.currentTime+.2){this.note(this.pas,this.tN);this.tN+=60/(104+26*this.k)/2;this.pas=(this.pas+1)%64}},
  note(p,t){const D=this.mus,q=p%8,k=this.k,hz=n=>440*Math.pow(2,(n-69)/12);
    if(q===0||q===3||q===4){this.ton(q===0?78:92,.8,.004,.3,{abs:t,f2:46,dest:D});this.bruit(.2,.002,.06,300,{abs:t,dest:D})}
    if(q===2||q===6||(k>.5&&q===7)){this.bruit(.22,.001,.07,1900,{abs:t,q:.8,dest:D});this.ton(190,.16,.002,.07,{abs:t,f2:140,dest:D})}
    if(p%16===0){this.ton(hz(38),.13,.2,2.3,{abs:t,type:'sawtooth',lp:420,dest:D});this.ton(hz(45),.09,.2,2.3,{abs:t,type:'sawtooth',lp:520,dest:D})}
    const n=p<32||k>.4?this.AIR[p%32]:0;if(n){this.ton(hz(n),.22,.004,.34,{abs:t,type:'triangle',lp:2600,dest:D});this.ton(hz(n)*2.003,.05,.003,.16,{abs:t,type:'sawtooth',lp:3200,dest:D});if(k>.6)this.ton(hz(n-12),.10,.01,.3,{abs:t,type:'square',lp:900,dest:D})}},
  tension(k){this.k=k},
  arrive(k=0){[0,7].forEach((n,i)=>this.ton(294*Math.pow(2,(n+[0,2,5,7][k%4])/12),.26,.005,.3,{t:i*.1,type:'triangle'}))},
  cor(t0=0,h=1){for(const[t,f,d]of[[0,196,.32],[.36,294,1.15]])for(const m of[1,2,3.01])this.ton(f*m*h,.26/m,.07,d,{t:t0+t,type:'sawtooth',lp:900+300*m})},
  tic(n){this.ton(n>0?294:588,.3,.004,.16,{type:'triangle'});this.ton(70,.5,.003,.2,{f2:44})},
  /* pan : −1 à gauche, 1 à droite */
  tire(pan=0){const D={pan};this.bruit(.34,.002,.09,900,{dest:D,q:2});this.ton(150,.5,.002,.14,{f2:62,dest:D,type:'triangle'});this.bruit(.26,.05,.42,700,{f2:2400,q:.9,dest:D,t:.03});this.ton(88,.2,.002,.3,{t:.08,f2:70,type:'sawtooth',lp:500,dest:D})},
  choc(k=1,pan=0){const D={pan};this.ton(105,.75*k,.002,.34,{f2:34,dest:D});this.bruit(.55*k,.001,.16,900,{f2:300,q:.6,dest:D});for(let i=0;i<4;i++)this.bruit(.2*k*Math.random(),.002,.09,1500+Math.random()*1800,{t:.06+Math.random()*.4,q:2,dest:D})},
  derE:0,eboulis(k=1,pan=0){if(!this.ac)return;const t=this.ac.currentTime;if(t-this.derE<.06)return;this.derE=t;const D={pan};this.bruit(.26*k,.004,.2+.2*Math.random(),260+Math.random()*500,{q:.7,dest:D});this.ton(60+Math.random()*50,.34*k,.003,.16,{f2:36,dest:D})},
  effondre(pan=0){const D={pan};this.bruit(.75,.15,2.8,180,{f2:90,q:.4,dest:D});this.ton(48,.8,.1,2.2,{f2:26,dest:D});for(let i=0;i<22;i++)this.bruit(.2+.25*Math.random(),.002,.14,300+Math.random()*900,{t:Math.random()*2.2,q:.8,dest:D})},
  boum(pan=0){const D={pan};this.ton(92,1,.002,.8,{f2:24,dest:D});this.bruit(1,.002,.7,1400,{f2:120,q:.4,dest:D});this.bruit(.4,.01,1.5,220,{q:.5,dest:D,t:.1})},
  plouf(pan=0){const D={pan};this.bruit(.42,.004,.3,1300,{f2:420,q:.8,dest:D});this.ton(260,.16,.01,.18,{f2:560,dest:D,t:.05})},
  ding(pan=0){const D={pan};[1244,1866,2614,3490].forEach((f,i)=>this.ton(f,.3/(i+1),.001,1.5-i*.25,{dest:D}))},
  abeilles(pan=0){for(let i=0;i<5;i++)this.ton(210+i*13,.09,.15,1.7,{type:'sawtooth',lp:1500,f2:240-i*9,dest:{pan}})},
  meule(pan=0){this.ton(170,.4,.002,.16,{f2:300,dest:{pan},type:'triangle'})},
  victoire(){[62,65,69,74,69,74,77,81].forEach((n,i)=>{for(const m of[1,2])this.ton(440*Math.pow(2,(n-69)/12)*m,.24/m,.012,i===7?1.6:.22,{t:i*.15,type:'sawtooth',lp:2400})});for(let i=0;i<6;i++)this.ton(80,.6,.003,.25,{t:i*.3,f2:44})},
  fissure(){this.bruit(.4,.001,.05,2600,{q:3});this.bruit(.5,.002,.12,1200,{t:.09,q:2});this.ton(70,.5,.02,.9,{f2:40})}};
