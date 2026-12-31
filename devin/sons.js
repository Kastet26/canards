/* Le devin : les bruits, fabriqués dans la page (aucun fichier). BRUITS(contexte, sortie) rend la boîte à bruits.
   Tout passe par un écho de grande pièce, pour que le verre sonne comme du verre. */
'use strict';
function BRUITS(ac,S){const sr=ac.sampleRate,br=ac.createBuffer(1,sr,sr);{const d=br.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
const rev=ac.createConvolver(),ir=ac.createBuffer(2,sr*2.2|0,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let p=0;for(let i=0;i<d.length;i++){const k=i/sr;p+=((Math.random()*2-1)-p)*Math.max(.08,.6-k*.4);d[i]=p*Math.exp(-k*2.9)*(k<.012?k/.012:1)}}rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.55;rev.connect(rg);rg.connect(S);const E=ac.createGain();E.connect(S);E.connect(rev);
const ton=(f,t,dur,{v=.2,type='sine',f2,g=dur,a=.006,lp,s=E}={})=>{const o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+g);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));let x=o;if(lp){const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=lp;o.connect(q);x=q}x.connect(e);e.connect(s);o.start(t);o.stop(t+Math.max(dur,a+.01)+.05)};
const souf=(t,dur,{v=.2,f=1000,f2,q=1,type='bandpass',a=.005}={})=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),e=ac.createGain();s.buffer=br;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+Math.max(dur,a+.01));s.connect(b);b.connect(e);e.connect(E);s.start(t,Math.random()*.6);s.stop(t+dur+.05)};
/* une cloche de verre : les partiels d'un vrai bol, inharmoniques, les aigus meurent d'abord */
const verre=(f,t,v=.16,d=1.6)=>{for(const[k,a,m]of[[1,1,1],[2.76,.42,.55],[5.4,.2,.3],[8.93,.08,.16]])ton(f*k,t,d*m,{v:v*a,a:.003});souf(t,.02,{v:v*.3,f:5200,q:1.5})};
const N=()=>ac.currentTime+.01,G=[392,440,523.3,587.3,659.3,784,880,1046.5];
return{
  /* la boule qu'on effleure */
  touche(i=0){verre([659.3,587.3,523.3,440,392][i%5],N(),.15,1.3)},
  /* il cherche : la fumée tourne */
  cherche(){const t=N();souf(t,.75,{v:.09,f:300,f2:1500,q:.9,a:.3});ton(110,t,.8,{v:.07,f2:146,a:.3})},
  question(n=0){const t=N(),f=G[(n*3)%6];verre(f*1.5,t,.05,1.2)},
  proche(){const t=N();for(let i=0;i<3;i++)ton([146.8,220,277.2][i],t,2.4,{v:.05,a:.9,type:'triangle',lp:900})},
  /* la question qui tue : deux coups de cœur, un grave qui monte */
  tue(){const t=N();for(const x of[0,.9,1.8])for(const[y,v]of[[0,.55],[.24,.38]]){ton(62,t+x+y,.24,{v,f2:40,s:S});souf(t+x+y,.05,{v:v*.12,f:160,q:.7})}ton(73.4,t,3,{v:.12,a:1.4,type:'sawtooth',lp:260});ton(110,t+.3,2.8,{v:.07,a:1.6,type:'sawtooth',lp:380})},
  /* l'étoile qui tombe dans la boule */
  tombe(){const t=N();for(let i=0;i<16;i++)verre(2600*Math.pow(.90,i)*(1+(i%2)*.06),t+i*.075,.035,.7);souf(t,1.35,{v:.10,f:5200,f2:500,q:.8,a:.6})},
  nom(){const t=N();ton(98,t,1.8,{v:.34,f2:65,s:S});souf(t,1,{v:.12,f:1800,f2:300,q:.6});for(const[f,x]of[[293.7,0],[370,.02],[440,.04],[587.3,.06],[880,.1]])verre(f,t+x,.12,2.6)},
  /* une harpe */
  gagne(){const t=N(),L=[293.7,370,440,554.4,587.3,740,880,1108.7,1174.7,1480];L.forEach((f,i)=>{ton(f,t+i*.075,1.5,{v:.13,type:'triangle'});ton(f*2,t+i*.075,.7,{v:.04})});for(const f of[587.3,740,880,1174.7])verre(f,t+.85,.10,2.8)},
  rate(){const t=N();ton(196,t,.35,{v:.16,type:'triangle',f2:174});ton(138.6,t+.28,.8,{v:.18,type:'triangle',f2:123})},
  perdu(){const t=N();for(const[k,v]of[[1,.4],[1.48,.2],[2.1,.12],[2.9,.06]])ton(82*k,t,3.2/k,{v,s:E});[392,349.2,311.1,293.7].forEach((f,i)=>ton(f,t+.2+i*.28,.9,{v:.08,type:'triangle'}))},
  retour(){const t=N();verre(784,t,.07,.6);verre(523.3,t+.09,.07,.7)},
  appris(){const t=N();[523.3,659.3,784,1046.5].forEach((f,i)=>verre(f,t+i*.12,.10,1.8))}}}
