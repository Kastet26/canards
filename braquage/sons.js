/* Les sons du casse, entièrement fabriqués (Web Audio) : un jazz de film de cambriolage qui s'emballe avec le compte à rebours,
   les verrous, les portes blindées, l'alarme, l'or et les sirènes de la police. Aucune voix. */
const SONS={ac:null,g:null,bpm:108,k:0,on:false,
  demarre(){if(this.ac){this.ac.resume();return}const A=this.ac=new(window.AudioContext||window.webkitAudioContext)();const k=A.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;this.g=A.createGain();this.g.gain.value=.8;this.g.connect(k).connect(A.destination);
    this.mus=A.createGain();this.mus.gain.value=0;this.mus.connect(this.g);
    const n=A.createBuffer(1,A.sampleRate*3,A.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.br=n;if(this.veut)this.musique(1)},
  env(v,a,d,t,dest){const g=this.ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(dest||this.g);return g},
  ton(f,v,a,d,q={}){if(!this.ac)return;const t=(q.abs||0)||(q.t||0)+this.ac.currentTime,o=this.ac.createOscillator();o.type=q.type||'sine';o.frequency.setValueAtTime(f,t);if(q.f2)o.frequency.exponentialRampToValueAtTime(q.f2,t+a+d);let e=this.env(v,a,d,t,q.dest);if(q.lp){const l=this.ac.createBiquadFilter();l.type='lowpass';l.frequency.value=q.lp;l.connect(e);e=l}o.connect(e);o.start(t);o.stop(t+a+d+.05)},
  bruit(v,a,d,f,q={}){if(!this.ac)return;const t=(q.abs||0)||(q.t||0)+this.ac.currentTime,s=this.ac.createBufferSource(),l=this.ac.createBiquadFilter();s.buffer=this.br;l.type=q.type||'bandpass';l.frequency.setValueAtTime(f,t);if(q.f2)l.frequency.exponentialRampToValueAtTime(q.f2,t+a+d);l.Q.value=q.q||1;s.connect(l).connect(this.env(v,a,d,t,q.dest));s.start(t,Math.random());s.stop(t+a+d+.05)},
  /* la musique : contrebasse qui marche, cymbale en ternaire, claquements de doigts, quelques notes de vibraphone */
  BASSE:[[0,3,5,6],[7,5,3,0],[5,8,10,12],[0,3,5,7],[7,11,10,8],[5,8,7,5],[0,10,7,3],[7,6,7,-1]],
  VIBRA:{2:[14,17,21],18:[17,20,24],34:[19,22,25],46:[15,17,22],50:[14,17,21],61:[13,16,19]},
  musique(on){this.veut=!!on;if(!this.ac)return;const A=this.ac;this.on=!!on;this.mus.gain.cancelScheduledValues(A.currentTime);this.mus.gain.setTargetAtTime(on?.5:0,A.currentTime,.5);
    if(on&&!this.tm){this.pas=0;this.tN=A.currentTime+.15;this.tm=setInterval(()=>this.joue(),50)}else if(!on&&this.tm){setTimeout(()=>{if(!this.on){clearInterval(this.tm);this.tm=null}},1500)}},
  joue(){const A=this.ac;if(!A||A.state!=='running')return;if(this.tN<A.currentTime-.3)this.tN=A.currentTime+.05;while(this.tN<A.currentTime+.2){this.note(this.pas,this.tN);const b=60/this.bpm;this.tN+=b*(this.pas%2?.36:.64);this.pas=(this.pas+1)%64}},
  note(p,t){const D=this.mus,bar=p>>3,q=p%8,k=this.k,f0=73.42;
    if(q%2===0){const n=this.BASSE[bar][q>>1];this.ton(f0*Math.pow(2,n/12),.55,.012,.3,{abs:t,type:'triangle',lp:700,dest:D});this.ton(f0*2*Math.pow(2,n/12),.08,.004,.09,{abs:t,type:'sawtooth',lp:1400,dest:D})}
    if(q%2===0||q===3||q===7)this.bruit(q%2?.05:.085,.002,q%2?.05:.11,9500,{abs:t,type:'highpass',dest:D});
    if(q===2||q===6){this.bruit(.2,.001,.045,2300,{abs:t,q:2.5,dest:D});this.bruit(.12,.001,.03,4200,{abs:t+.012,q:3,dest:D})}
    if(k>.55&&q%2)this.bruit(.03+.05*k,.001,.03,7000,{abs:t,type:'highpass',dest:D});
    if(k>.8&&q===0)this.ton(55,.5,.004,.22,{abs:t,f2:38,dest:D});
    const v=this.VIBRA[p];if(v)v.forEach((n,i)=>{this.ton(146.83*Math.pow(2,n/12),.075,.006,1.1,{abs:t+i*.018,dest:D});this.ton(146.83*4*Math.pow(2,n/12),.012,.004,.3,{abs:t+i*.018,dest:D})})},
  tension(k,on){this.k=k;this.bpm=108+46*k;if(this.ac&&this.on)this.mus.gain.setTargetAtTime(on?.5:.22,this.ac.currentTime,.4)},
  arrive(k=0){[0,7].forEach((n,i)=>this.ton(392*Math.pow(2,(n+[0,2,4,5][k%4])/12),.28,.005,.22,{t:i*.09,type:'triangle'}))},
  pret(){this.ton(1175,.22,.004,.16,{type:'triangle'});this.ton(1568,.22,.004,.3,{t:.09,type:'triangle'});this.bruit(.25,.001,.03,3000,{q:3})},
  tient(n=1){this.ton(240+n*70,.3,.008,.2,{type:'square',lp:1500,f2:260+n*80});this.bruit(.25,.001,.04,1800,{q:2})},
  erreur(){this.ton(150,.5,.005,.45,{type:'sawtooth',lp:900,f2:85});this.bruit(.3,.002,.2,400)},
  alarme(){for(let i=0;i<4;i++){this.ton(880,.3,.01,.16,{t:i*.28,type:'square',lp:2600});this.ton(660,.3,.01,.1,{t:i*.28+.14,type:'square',lp:2600})}},
  porte(){this.ton(70,.55,.004,.3,{f2:44});this.bruit(.3,.002,.12,700);this.ton(990,.1,.004,.12,{t:.12,type:'triangle'})},
  ouverture(coffre){for(let i=0;i<4;i++){this.bruit(.6,.001,.07,1500,{t:i*.13,q:2});this.ton(95,.5,.002,.16,{t:i*.13,f2:55})}
    this.bruit(.4,.3,2.6,300,{t:.55,f2:900,q:1.5});this.ton(58,.4,.3,2.5,{t:.55,type:'sawtooth',lp:260,f2:92});this.ton(46,.7,.004,.5,{t:3.2,f2:30});this.bruit(.5,.002,.25,500,{t:3.2});
    [0,4,7,12].forEach((n,i)=>this.ton(523*Math.pow(2,n/12),.24,.005,.4,{t:.2+i*.08,type:'triangle'}));if(coffre)this.or(1.2)},
  or(t0=0){[0,4,7,11,12,16,19,24].forEach((n,i)=>{this.ton(1046*Math.pow(2,n/12),.13,.004,.9,{t:t0+i*.07});this.ton(2093*Math.pow(2,n/12),.04,.004,.5,{t:t0+i*.07})})},
  butin(type){const f=[1900,2600,3400][type]*(1+Math.random()*.25);this.ton(f,.14,.001,.09,{type:'triangle'});this.ton(f*1.51,.08,.001,.14,{t:.015});if(!type)this.bruit(.1,.001,.05,5000,{q:1})},
  palier(){this.bruit(.3,.001,.06,6000,{type:'highpass'});[2093,2637,3136].forEach((f,i)=>this.ton(f,.22,.002,.7,{t:.06+i*.01}));this.ton(2093,.2,.002,.5,{t:.24})},
  approche(k){this.ton(k%2<1?435:580,.05+.2*k,.02,.2,{type:'sawtooth',lp:1400+1400*k})},
  sirene(){for(let i=0;i<12;i++)this.ton(i%2?580:435,.4,.02,.36,{t:i*.4,type:'sawtooth',lp:2400});this.bruit(.5,.01,.5,300,{f2:1200});this.ton(120,.6,.005,.6,{type:'sawtooth',lp:700,f2:60})},
  victoire(){[0,4,7,12,7,12,16].forEach((n,i)=>this.ton(392*Math.pow(2,n/12),.3,.01,.28,{t:i*.13,type:'sawtooth',lp:2200}));[0,4,7,12].forEach(n=>this.ton(392*Math.pow(2,n/12),.22,.02,1.4,{t:.95,type:'sawtooth',lp:2000}));this.or(1)},
  tic(r){this.ton(r<10?1568:1175,.1,.002,.05,{type:'square',lp:3000})}};
