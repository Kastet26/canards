/* Le train miniature : le souffle de la vapeur, les roues, le sifflet, la cloche. Tout est calculé dans la page (aucun fichier son), assez bas pour passer sous les conversations. */
'use strict';
const SONS=(()=>{let ac=null,sortie,vent,marche=true,blanc;const vol=.5;
function init(){if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A()}catch(e){return}
  sortie=ac.createGain();sortie.gain.value=marche?vol:0;sortie.connect(ac.destination);const n=ac.sampleRate*4;blanc=ac.createBuffer(1,n,ac.sampleRate);const d=blanc.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),o=ac.createOscillator(),og=ac.createGain();vent=ac.createGain();s.buffer=blanc;s.loop=true;f.type='bandpass';f.frequency.value=330;f.Q.value=1.1;vent.gain.value=.030;o.frequency.value=.07;og.gain.value=130;o.connect(og);og.connect(f.frequency);s.connect(f);f.connect(vent);vent.connect(sortie);s.start();o.start()}
function souffle(t,d,f0,f1,v,q=.8,att=.012){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=blanc;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(sortie);s.start(t,Math.random()*3);s.stop(t+d+.05)}
function note(f,t,d,v,type='sine',att=.01){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(sortie);o.start(t);o.stop(t+d+.05);return o}
/* le sifflet à vapeur : trois tuyaux et beaucoup d'air */
function siffle(t,d,v){for(const f of[587,740,880]){const o=note(f*.94,t,d,.035*v,'triangle',.05);o.frequency.setValueAtTime(f*.90,t);o.frequency.exponentialRampToValueAtTime(f,t+.10);o.frequency.setValueAtTime(f,t+d*.7);o.frequency.exponentialRampToValueAtTime(f*.93,t+d)}souffle(t,d,2100,1700,.05*v,1.6,.04)}
function joue(n,v=1){if(!ac||ac.state!=='running'||!marche)return;const t=ac.currentTime;
  if(n==='tchou')souffle(t,.17,620,260,.085*v,.7);
  if(n==='clac'){souffle(t,.035,1900,1200,.030*v,2);souffle(t+.075,.035,1700,1100,.022*v,2)}
  if(n==='sifflet'){siffle(t,.34,v);siffle(t+.46,.85,v)}
  if(n==='vapeur')souffle(t,1.7,3600,1500,.07*v,.6,.05);
  if(n==='cloche')for(let k=0;k<3;k++){note(1046,t+k*.42,.9,.040*v);note(2637,t+k*.42,.4,.012*v)}
  if(n==='boule'){souffle(t,.16,900,240,.12*v,.8);souffle(t+.02,.25,4200,2600,.03*v)}
  if(n==='feu'){souffle(t,.5,300,70,.20*v,.6);for(let k=0;k<14;k++)souffle(t+.15+Math.random()*.7,.03,4200,3000,.018*v,2)}
  if(n==='carillon')[784,988,1175,1568].forEach((f,i)=>note(f,t+i*.13,1.5,.045*v));
  if(n==='tic')note(1300,t,.12,.03*v)}
return{init,joue,averse(p){if(ac&&vent)vent.gain.setTargetAtTime(.030+.05*p,ac.currentTime,.8)},regle(m){marche=m;if(ac)sortie.gain.setTargetAtTime(m?vol:0,ac.currentTime,.2)}}})();
