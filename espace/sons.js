/* La hotte qui n'existe plus : les sons, calculés dans la page (aucun fichier). Du papier, du vent, des carreaux, des cloches lointaines ; ni voix, ni cri.
   La nappe de fond est à part : elle est coupée au départ, pour ne pas se mêler à la musique de la soirée. */
'use strict';
const SONS=(()=>{let ac=null,S,V,FO,marche=true,vol=.6,fond=false,br,nap=null,quel=-1;
const al=(a,b)=>a+Math.random()*(b-a);
function init(){if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A()}catch(e){return}
 S=ac.createGain();S.gain.value=marche?vol:0;const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;S.connect(c);c.connect(ac.destination);
 br=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=br.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 /* une grande salle : 3,2 s de réverbération qui s'assombrit */
 V=ac.createConvolver();const n=ac.sampleRate*3.2|0,r=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const x=r.getChannelData(k);let l=0;for(let i=0;i<n;i++){const t=i/n,a=.9*Math.exp(-t*1.6)*(1-t)+.02;l+=((Math.random()*2-1)-l)*a;x[i]=l*Math.exp(-t*5.2)}}V.buffer=r;const g=ac.createGain();g.gain.value=1.1;V.connect(g);g.connect(S);
 FO=ac.createGain();FO.gain.value=0;FO.connect(S);const h=ac.createGain();h.gain.value=.5;FO.connect(h);h.connect(V)}
/* sortie d'un son : volume, côté, part de réverbération */
const sort=(o)=>{const p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();if(p.pan)p.pan.value=o.pan||0;p.connect(S);const g=ac.createGain();g.gain.value=o.rev??.3;p.connect(g);g.connect(V);return p};
const env=(v,t,a,d,o)=>{const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.connect(sort(o));return g};
function bruit(v,f0,f1,d,o={}){const t=ac.currentTime+(o.t||0),a=o.a||.008,s=ac.createBufferSource(),b=ac.createBiquadFilter();s.buffer=br;s.loop=true;b.type=o.type||'bandpass';b.Q.value=o.q??.8;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+a+d);s.connect(b);b.connect(env(v,t,a,d,o));s.start(t,Math.random()*2);s.stop(t+d+a+.05)}
function note(v,f0,f1,d,o={}){const t=ac.currentTime+(o.t||0),a=o.a||.005,s=ac.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(18,f1),t+a+d*(o.k||1));s.connect(env(v,t,a,d,o));s.start(t);s.stop(t+d+a+.05)}
const cloche=(v,f,d,o={})=>{note(v,f,f,d,o);note(v*.42,f*2.01,f*2.01,d*.62,o);note(v*.2,f*2.98,f*2.98,d*.42,o);note(v*.1,f*5.4,f*5.4,d*.25,o)};
const carreau=(v,o={})=>{const f=al(1700,2900);note(v,f,f,.09,o);note(v*.7,f*1.72,f*1.72,.06,o);note(v*.5,f*2.63,f*2.63,.035,o);note(v*.7,f*.41,f*.41,.08,o);bruit(v*1.1,3200,2200,.015,o)};
const papier=(v,t,p)=>{for(let k=0;k<7;k++)bruit(v*al(.4,1),al(2200,5200),al(1500,3000),al(.015,.05),{t:t+k*al(.02,.05),pan:p,q:.5,rev:.25})};
const G=[0,3,7,10,12,15,19];
const J={
 ligne(){for(let i=0;i<18;i++)cloche(.030+.0012*i,660*2**(G[i%7]/12)*(i>9?1.5:1),.9,{t:i*.17,pan:Math.sin(i*.5)*.6,rev:.9})},
 fremit(){note(.30,46,62,1.8,{a:1.1,rev:.2});for(let k=0;k<4;k++)papier(.07,.8+k*.42,al(-.4,.4))},
 ouvre(){note(.34,55,82,2.4,{a:.6});for(let k=0;k<9;k++){papier(.20,.15+k*.36,(k%2?.5:-.5));bruit(.16,600,300,.07,{t:.32+k*.36,pan:k%2?.5:-.5})}bruit(.20,220,1500,3.2,{a:1.8,rev:.7});[220,329.6,493.9,659.3].forEach((f,i)=>cloche(.05,f,2.6,{t:1.8+i*.45,pan:(i%2?.4:-.4),rev:1}))},
 papier(){for(let k=0;k<6;k++)papier(.20,k*.22,k%2?.4:-.4);bruit(.22,300,2200,1.4,{a:1.1,rev:.4})},
 pli(v){papier(.22*v,0,al(-.5,.5))},
 claque(){note(.95,150,38,.95,{k:.16});bruit(.75,1800,400,.10,{q:.4,rev:.9});bruit(.8,260,90,.42,{type:'lowpass',q:.3,rev:.5});for(let k=0;k<7;k++)carreau(.10,{t:.01+k*.014,pan:al(-.7,.7),rev:.6})},
 vent(){bruit(.34,160,520,8.6,{a:3.2,rev:.4});bruit(.16,500,1500,7.6,{a:4,rev:.5});note(.05,58,120,9,{a:3})},
 carreau(v){const p=al(-.6,.7);carreau(.16*v,{pan:p,rev:.4});bruit(.06*v,500,2400,.8,{a:.2,pan:p,rev:.5})},
 clic(){carreau(.12,{pan:.3});note(.18,190,90,.07)},
 retour(){bruit(.55,220,3600,.5,{a:1.35,rev:.5});note(.12,60,460,.35,{a:1.3});for(let k=0;k<26;k++)carreau(.09,{t:.35+1.35*Math.sqrt(k/26),pan:al(-.7,.7)})},
 charge(){note(.30,44,190,.25,{a:1.1});bruit(.22,200,2600,.25,{a:1.1,rev:.6})},
 boum(){note(1,120,27,2.2,{k:.2,rev:.6});bruit(.9,900,70,1.7,{type:'lowpass',q:.3,rev:.9});bruit(.4,5200,900,.6,{q:.4,rev:1});for(let k=0;k<16;k++)carreau(.10,{t:al(.02,.9),pan:al(-.9,.9),rev:.8})},
 filante(v){bruit(.12*v,900,4200,.7,{a:.25,pan:.5,rev:.9});for(let k=0;k<7;k++)cloche(.035*v,1318*2**(G[6-k]/12),.6,{t:.1+k*.09,pan:.7-k*.2,rev:1})},
 ecrit(){for(let k=0;k<9;k++)cloche(.030,880*2**(G[k%7]/12)*(k>6?2:1),.7,{t:k*.12,pan:-.5+k*.12,rev:1})},
 gong(r){const f=r<=3?130.8:98;cloche(.34,f*2,1.4,{rev:.8});note(.5,f,f*.98,1.1,{rev:.5});bruit(.25,2600,1200,.03,{rev:.6})},
 fete(){[261.6,329.6,392,523.3,659.3,784,1046.5].forEach((f,i)=>cloche(.14,f,3,{t:.15+i*.09,pan:(i-3)*.2,rev:1}));for(let k=0;k<40;k++)cloche(.035,1046*2**(G[k%7]/12),.8,{t:.8+k*.13+al(0,.06),pan:al(-.9,.9),rev:1})}};
/* la nappe de fond : un accord par monde, qui respire */
const ACC=[[55,110,164.8,246.9,329.6],[49,98,146.8,220,293.7],[41.2,61.7,82.4,123.5],[65.4,130.8,196,293.7,392],[55,110,130.8,196,220]];
function nappe(k){if(!ac||k===quel)return;const t=ac.currentTime;if(nap){nap.g.gain.setTargetAtTime(.0001,t,1.6);const v=nap;setTimeout(()=>v.o.forEach(o=>{try{o.stop()}catch(e){}}),9000);nap=null}quel=k;if(k<0||!fond||!marche){quel=-1;return}
 const g=ac.createGain(),f=ac.createBiquadFilter();g.gain.value=.0001;g.gain.setTargetAtTime(k===2?.20:.13,t,3);f.type='lowpass';f.frequency.value=k===1?700:1500;f.connect(g);g.connect(FO);const o=[];for(const n of ACC[k])for(const d of[-.3,.35]){const s=ac.createOscillator(),a=ac.createGain(),l=ac.createOscillator(),m=ac.createGain();s.type=n<100?'triangle':'sine';s.frequency.value=n+d;a.gain.value=.16;l.frequency.value=al(.05,.13);m.gain.value=.09;l.connect(m);m.connect(a.gain);s.connect(a);a.connect(f);s.start();l.start();o.push(s,l)}
 if(k===2||k===1){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=br;s.loop=true;b.type='lowpass';b.frequency.value=k===2?170:380;a.gain.value=k===2?.9:.25;s.connect(b);b.connect(a);a.connect(f);s.start();o.push(s)}nap={g,o}}
return{init,joue(n,v=1){if(ac&&ac.state==='running'&&marche&&J[n])try{J[n](v)}catch(e){}},nappe,regle(m,v=vol,f=fond){marche=m;vol=v;fond=f;if(ac){S.gain.setTargetAtTime(m?vol:0,ac.currentTime,.1);FO.gain.setTargetAtTime(f?1:0,ac.currentTime,.4);if(!f||!m)nappe(-1)}},noms:Object.keys(J),get pret(){return!!ac&&ac.state==='running'}}})();
