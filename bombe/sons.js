/* Les sons de la bombe, entièrement fabriqués (Web Audio) : tic-tac, nappe de tension qui accélère, cisailles, volets, sirène, explosion. */
const SONS={ac:null,g:null,
  ouvre(){if(this.ac){this.ac.resume();return}const A=this.ac=new(window.AudioContext||window.webkitAudioContext)();const k=A.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;this.g=A.createGain();this.g.gain.value=.8;this.g.connect(k).connect(A.destination);
    this.mus=A.createGain();this.mus.gain.value=0;this.mus.connect(this.g);
    const n=A.createBuffer(1,A.sampleRate*3,A.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.br=n},
  env(v,a,d,t,dest){const g=this.ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(dest||this.g);return g},
  ton(f,v,a,d,q={}){if(!this.ac)return;const t=(q.t||0)+this.ac.currentTime,o=this.ac.createOscillator();o.type=q.type||'sine';o.frequency.setValueAtTime(f,t);if(q.f2)o.frequency.exponentialRampToValueAtTime(q.f2,t+a+d);let e=this.env(v,a,d,t,q.dest);if(q.lp){const l=this.ac.createBiquadFilter();l.type='lowpass';l.frequency.value=q.lp;l.connect(e);e=l}o.connect(e);o.start(t);o.stop(t+a+d+.05)},
  bruit(v,a,d,f,q={}){if(!this.ac)return;const t=(q.t||0)+this.ac.currentTime,s=this.ac.createBufferSource(),l=this.ac.createBiquadFilter();s.buffer=this.br;l.type=q.type||'bandpass';l.frequency.setValueAtTime(f,t);if(q.f2)l.frequency.exponentialRampToValueAtTime(q.f2,t+a+d);l.Q.value=q.q||1;s.connect(l).connect(this.env(v,a,d,t,q.dest));s.start(t,Math.random());s.stop(t+a+d+.05)},
  tic(reste){const u=reste<10?1:reste<30?.8:.45;this.ton(reste<10?1760:1320,.16*u,.002,.05,{type:'square',lp:3200});this.bruit(.2*u,.001,.025,4200,{q:3});if(reste<30)this.ton(70,.5,.005,.22,{f2:42})},
  volet(){this.bruit(.35,.12,.75,500,{f2:1500,q:2});this.ton(90,.25,.1,.7,{type:'sawtooth',lp:420,f2:140});this.ton(60,.6,.002,.25,{t:.85,f2:38});this.bruit(.5,.002,.12,900,{t:.85})},
  coupe(){this.bruit(.9,.001,.05,5200,{q:2});this.bruit(.5,.001,.08,2500,{t:.05});this.ton(2400,.12,.001,.12,{t:.02,f2:900,type:'triangle'})},
  pas(){this.ton(520,.16,.004,.08,{type:'triangle',f2:680})},
  touche(k=0){this.ton(440*Math.pow(2,[0,4,7,12][k%4]/12),.3,.005,.25,{type:'triangle'})},
  ok(){[0,4,7,12].forEach((n,i)=>this.ton(523*Math.pow(2,n/12),.26,.005,.35,{t:i*.075,type:'triangle'}))},
  erreur(){this.ton(140,.5,.005,.5,{type:'sawtooth',lp:900,f2:85});this.ton(147,.5,.005,.5,{type:'square',lp:700,f2:88});this.bruit(.6,.001,.3,1800,{q:.6})},
  sirene(){for(let i=0;i<3;i++)this.ton(420,.16,.12,.4,{t:i*.55,type:'sawtooth',lp:1500,f2:840})},
  bip(k){this.ton(k?1180:880,.2,.003,.09,{type:'square',lp:2600})},
  boum(){if(!this.ac)return;this.ton(95,1.6,.004,2.4,{f2:24});this.ton(52,1.2,.004,3,{f2:20,type:'triangle'});this.bruit(1.6,.003,2.6,2600,{type:'lowpass',f2:90,q:.5});this.bruit(.9,.002,.35,5000,{type:'highpass'});for(let i=0;i<14;i++)this.bruit(.25*Math.random(),.002,.08+.1*Math.random(),700+2500*Math.random(),{t:.5+Math.random()*2.4,q:3})},
  victoire(){[[0,0],[0,.14],[0,.28],[5,.42],[9,.7],[7,.98],[12,1.26]].forEach(([n,t])=>{for(const k of[0,4,7])this.ton(261.6*Math.pow(2,(n+k)/12),.17,.01,t>1.2?1.4:.32,{t,type:'sawtooth',lp:2400});this.ton(65.4*Math.pow(2,n/12),.4,.01,.4,{t})})},
  /* nappe de tension : basse obstinée en croches, qui accélère et monte quand le temps file. k : 0 (calme) à 1 (dernières secondes) */
  proch:0,i:0,
  tension(k,on){if(!this.ac)return;const A=this.ac,t=A.currentTime;this.mus.gain.setTargetAtTime(on?.5+.3*k:0,t,.3);if(!on){this.proch=0;return}if(this.proch<t)this.proch=t+.05;
    while(this.proch<t+.15){const T=this.proch-t,i=this.i++,b=i%16,n=[0,0,12,0,0,3,0,7,0,0,12,0,1,0,-2,-1][b],m=k>.75?3:0,f=55*Math.pow(2,(n+m)/12),q={t:T,dest:this.mus};
      this.ton(f,.42,.004,.16,{...q,type:'sawtooth',lp:380+900*k});if(b%4===0)this.ton(110,.8,.003,.16,{...q,f2:40});if(b%2)this.bruit(.09+.1*k,.001,.03,8000,{...q,type:'highpass'});if(b%8===4)this.bruit(.28,.001,.11,1900,q);
      if(b===0&&i%32===0)for(const u of[0,3,7])this.ton(220*Math.pow(2,(u+m)/12),.09,.6,2.4,{...q,type:'sawtooth',lp:900});if(k>.5&&b%4===2)this.ton(880*Math.pow(2,m/12),.07,.003,.12,{...q,type:'square',lp:2400});
      this.proch+=60/(92+56*k)/4}}
};
