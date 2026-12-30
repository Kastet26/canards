/* Le scanner : les bruits, fabriqués dans la page (aucun fichier). BRUITS(contexte, sortie) rend la boîte à bruits. */
'use strict';
function BRUITS(ac,S){const br=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);{const d=br.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
const ton=(f,t,dur,{v=.2,type='sine',f2,g=dur,a=.006,lp}={})=>{const o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+g);
  e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));let s=o;if(lp){const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=lp;o.connect(q);s=q}s.connect(e);e.connect(S);o.start(t);o.stop(t+dur+.05)};
const souf=(t,dur,{v=.2,f=1000,f2,q=1,type='bandpass',a=.005}={})=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),e=ac.createGain();s.buffer=br;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);
  e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));s.connect(b);b.connect(e);e.connect(S);s.start(t,Math.random()*.6);s.stop(t+dur+.05)};
const N=()=>ac.currentTime+.005;let ronde=null;
return{
  /* la main se pose : un contact feutré, la machine s'éveille */
  pose(){const t=N();ton(140,t,.16,{v:.3,f2:90});souf(t,.05,{v:.14,f:900});ton(440,t+.05,.28,{v:.07,f2:880});ton(660,t+.12,.3,{v:.05,f2:1320})},
  /* le rayon qui balaie : un bourdon à deux voix qui monte doucement, tenu tant que la main reste là */
  rayon(on){if(ronde){const r=ronde;ronde=null;r.g.gain.cancelScheduledValues(N());r.g.gain.setTargetAtTime(.0001,N(),.09);for(const o of r.O)o.stop(N()+.6)}if(!on)return;const t=N(),g=ac.createGain(),q=ac.createBiquadFilter(),l=ac.createOscillator(),lg=ac.createGain(),O=[l];
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.10,t+.4);q.type='bandpass';q.Q.value=2.4;q.frequency.setValueAtTime(500,t);q.frequency.linearRampToValueAtTime(1500,t+6);l.frequency.value=.85;lg.gain.value=380;l.connect(lg);lg.connect(q.frequency);
    for(const[f,v]of[[98,1],[147.4,.7],[196.6,.45]]){const o=ac.createOscillator(),k=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*1.5,t+6);k.gain.value=v;o.connect(k);k.connect(q);O.push(o)}q.connect(g);g.connect(S);for(const o of O)o.start(t);ronde={g,O}},
  bip(i=0){const t=N(),f=[1046,1175,1318,1568][i%4];ton(f,t,.09,{v:.09,type:'square',lp:3200});ton(f*2,t+.05,.12,{v:.03})},
  /* un organe trouvé */
  trouve(i=0){const t=N(),f=[523,659,784,880][i%4];ton(f,t,.22,{v:.10,type:'triangle'});ton(f*1.5,t+.08,.34,{v:.08,type:'triangle'});souf(t,.03,{v:.08,f:4200,q:3})},
  calcul(d=1.2){const t=N();for(let x=0;x<d;x+=.055)ton(500+Math.random()*1700,t+x,.035,{v:.035,type:'square',lp:3600})},
  verdict(){const t=N();for(const[f,x]of[[392,0],[523,.09],[659,.18],[784,.27],[1047,.36]])for(const[k,v]of[[1,.12],[2,.03]])ton(f*k,t+x,.6,{v,type:'triangle'});souf(t+.36,.7,{v:.05,f:6500,q:.6,a:.05})},
  rare(){const t=N();[311,370,466,622,740,932].forEach((f,i)=>{ton(f,t+i*.08,.9,{v:.10,type:'triangle'});ton(f*2.01,t+i*.08,.5,{v:.03})});souf(t,1.1,{v:.09,f:700,f2:5200,q:.8,a:.5})},
  /* le tampon : un gros coup de caoutchouc sur le bureau */
  tampon(){const t=N();ton(120,t,.2,{v:.6,f2:46});souf(t,.07,{v:.34,f:700,q:.6});souf(t+.02,.12,{v:.12,f:220,q:.8});ton(300,t+.012,.06,{v:.16,type:'triangle',f2:170})},
  perdu(){const t=N();ton(330,t,.16,{v:.13,type:'square',lp:1500});ton(262,t+.17,.3,{v:.13,type:'square',lp:1500})},
  range(){souf(N(),.2,{v:.09,f:2400,f2:700,q:.7,a:.03})}}}
