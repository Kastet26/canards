/* Les yeux dans le noir : les bruits, calculés dans la page (aucun fichier). Que des bruits de matière : ni voix, ni cri. */
'use strict';
const SONS=(()=>{let ac=null,S,marche=true,vol=.6,br;
function init(){if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A()}catch(e){return}S=ac.createGain();S.gain.value=marche?vol:0;const c=ac.createDynamicsCompressor();S.connect(c);c.connect(ac.destination);br=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=br.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
const env=(v,t,a,d)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(S);return g};
function bruit(v,f0,f1,d,o={}){const t=ac.currentTime+(o.t||0),s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=br;s.loop=true;b.type=o.type||'bandpass';b.Q.value=o.q??.8;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);s.connect(b);b.connect(env(v,t,o.a||.01,d));s.start(t,Math.random()*2);s.stop(t+d+(o.a||.01)+.05)}
function note(v,f0,f1,d,o={}){const t=ac.currentTime+(o.t||0),s=ac.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d*(o.k||1));if(o.vib){const l=ac.createOscillator(),g=ac.createGain();l.frequency.value=o.vib[0];g.gain.value=o.vib[1];l.connect(g);g.connect(s.frequency);l.start(t);l.stop(t+d+.1)}s.connect(env(v,t,o.a||.006,d));s.start(t);s.stop(t+d+(o.a||.006)+.05)}
const J={
 croque(){for(let k=0;k<3;k++)bruit(.5,1800+Math.random()*900,500,.06,{t:k*.035,q:1.2});note(.4,130,60,.10)},
 mache(){bruit(.22,900,350,.09,{q:1.4});note(.16,180,90,.08);bruit(.12,2600,1200,.04,{t:.03})},
 gloup(){note(.45,140,420,.13);note(.35,420,110,.16,{t:.13})},
 souffle(v){bruit(.20*v,500,1500,1.1,{a:.4})},inspire(v){bruit(.18*v,500,2200,.36,{a:.2})},
 ventre(v){for(let k=0;k<5;k++)note(.22*v,62+Math.random()*26,48,.22,{t:k*.15,type:'triangle',vib:[17,14]})},
 langue(){bruit(.16,700,2000,.16,{q:2,a:.05});note(.08,220,500,.12)},clin(){note(.10,900,1500,.05);bruit(.06,3000,2000,.03)},
 dents(){note(.10,2100,2100,.5);note(.07,3150,3150,.7,{t:.05})},grince(){for(let k=0;k<4;k++)bruit(.13,2400,1700,.025,{t:k*.05,q:6})},renifle(){bruit(.2,1500,3200,.13,{a:.05})},
 mouche(){note(.035,210,190,.32,{type:'sawtooth',a:.08,vib:[27,16]})},fouet(){bruit(.35,700,4200,.10,{q:1.6});bruit(.25,3800,900,.05,{t:.1})},
 pop(){note(.55,320,900,.05);bruit(.35,2200,500,.09)},rebond(v){note(.45*v,150,62,.16);bruit(.12*v,500,200,.05)},
 magie(){[523,659,784,1047,1319].forEach((f,i)=>note(.07,f,f*1.004,.9,{t:i*.07}))},carillon(){[784,988,1175,1568].forEach((f,i)=>note(.08,f,f,1.3,{t:i*.12}))},
 boum(v){note(.8*v,95,34,.65);bruit(.35*v,700,120,.5,{type:'lowpass',q:.3})},tic(v){bruit(.13*v,3200,2600,.018,{q:5})},
 cloche(){[[262,.26,2.4],[524,.13,1.8],[629,.10,1.4],[786,.07,1.1],[1048,.05,.8]].forEach(([f,v,d])=>note(v,f,f*.998,d))},
 eternue(){bruit(1,3400,500,.42,{q:.4});note(.7,170,45,.28);bruit(.25,5200,3000,.6,{t:.05})},
 machine(){note(.12,60,240,.8,{type:'sawtooth',a:.2});note(.08,1200,1210,.12,{t:.85});note(.08,1600,1610,.12,{t:1.0})},
 siffle(){note(.07,500,1900,.45,{a:.1})},lance(){bruit(.22,600,2600,.35,{a:.12,q:1.4})},
 chatouille(){for(let k=0;k<4;k++)note(.10,420+Math.random()*480,700+Math.random()*500,.05,{t:k*.075,type:'triangle'})},ressort(){note(.22,160,560,.5,{vib:[24,70],type:'triangle'})},
 bouilloire(){note(.10,700,2300,1.7,{a:.5,vib:[8,24]});bruit(.16,2500,6000,1.8,{a:.6})},flamme(){bruit(.7,350,700,3,{a:.15,type:'lowpass',q:.4});bruit(.25,1500,900,2.7,{a:.3,q:.5})},
 gel(){for(let k=0;k<16;k++)note(.045,1800+Math.random()*2600,2400,.10,{t:k*.27+Math.random()*.1});bruit(.10,6000,9000,4.4,{a:1.6,q:2})},craque(){for(let k=0;k<5;k++)bruit(.45,3000-300*k,900,.03,{t:k*.028+Math.random()*.02,q:2});note(.2,240,80,.08)},
 verre(){for(let k=0;k<22;k++)note(.07,1800+Math.random()*4200,1500+Math.random()*3000,.16+Math.random()*.3,{t:Math.random()*.6});bruit(.6,5200,1800,.4,{q:.4})},
 gonfle(v){bruit(.16*v,500,1300,.45,{a:.15,q:2});note(.06*v,160,250,.45,{a:.1,type:'triangle'})},bouchon(){note(.9,220,900,.06);bruit(.55,2600,500,.12);bruit(.10,6500,5000,1.5,{t:.12,a:.05})},hoquet(){note(.22,240,620,.07);note(.12,620,300,.07,{t:.08})},
 ronfle(){bruit(.10,130,260,1.3,{a:.6,q:2.2});bruit(.06,700,420,1.2,{t:1.7,a:.4})}};
return{init,joue(n,v=1){if(ac&&ac.state==='running'&&marche&&J[n])try{J[n](v)}catch(e){}},regle(m,v=vol){marche=m;vol=v;if(ac)S.gain.setTargetAtTime(m?vol:0,ac.currentTime,.1)},noms:Object.keys(J)}})();
