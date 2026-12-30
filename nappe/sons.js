/* La nappe vivante : le murmure de l'eau et quelques gouttes, calculés dans la page (aucun fichier son). Assez bas pour passer sous la musique et les conversations. */
'use strict';
const SONS=(()=>{let ac=null,sortie,lit,filtre,marche=true,vol=.5;
const bruit=(s,brun)=>{const n=Math.floor(ac.sampleRate*s),b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);let p=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;p=brun?(p+.022*w)/1.022:w;d[i]=brun?p*3.4:w}const f=Math.floor(ac.sampleRate*.4);for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k)}}return b};
function init(){if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A()}catch(e){return}
  sortie=ac.createGain();sortie.gain.value=marche?vol:0;sortie.connect(ac.destination);lit=ac.createGain();lit.gain.value=.16;lit.connect(sortie);
  const boucle=(b,f,q,v,type='bandpass')=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=b.duration-.4;const x=ac.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;const g=ac.createGain();g.gain.value=v;s.connect(x);x.connect(g);g.connect(lit);s.start();return{x,g}};
  boucle(bruit(7,true),420,.5,1.1);filtre=boucle(bruit(9.3),1500,.7,.16);boucle(bruit(5.1),3600,.9,.05);
  const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=.13;g.gain.value=420;o.connect(g);g.connect(filtre.x.frequency);o.start();glouglou()}
function goutte(f,v,t=ac.currentTime,d=.09){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.9,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d+.05);o.connect(g);g.connect(sortie);o.start(t);o.stop(t+d+.1)}
function glouglou(){if(ac.state==='running'&&marche&&document.visibilityState==='visible')for(let k=0,n=1+Math.random()*3|0;k<n;k++)goutte(260+Math.random()*520,.012+Math.random()*.02,ac.currentTime+k*.07+Math.random()*.05,.05+Math.random()*.06);setTimeout(glouglou,220+Math.random()*900)}
function souffle(d,f0,f1,v){const t=ac.currentTime,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruit(d+.45);b.type='bandpass';b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);b.Q.value=.8;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(sortie);s.start();s.stop(t+d+.05)}
function joue(n,v=1){if(!ac||ac.state!=='running'||!marche)return;const t=ac.currentTime;
  if(n==='plouf'){souffle(.38,1900,420,.20*v);goutte(150,.16*v,t,.13);for(let k=0;k<5;k++)goutte(500+Math.random()*900,.03*v,t+.12+Math.random()*.4,.05)}
  if(n==='gloup')goutte(330,.07*v,t,.10);
  if(n==='pluie')souffle(3.2,5200,4200,.028*v);
  if(n==='carillon')[784,988,1175,1568].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),u=t+i*.13;o.frequency.value=f;g.gain.setValueAtTime(.0001,u);g.gain.exponentialRampToValueAtTime(.045*v,u+.01);g.gain.exponentialRampToValueAtTime(.0001,u+1.5);o.connect(g);g.connect(sortie);o.start(u);o.stop(u+1.6)})}
return{init,joue,averse(p){if(ac&&filtre)filtre.g.gain.setTargetAtTime(.16+.55*p,ac.currentTime,.8)},regle(m){marche=m;if(ac)sortie.gain.setTargetAtTime(m?vol:0,ac.currentTime,.2)}}})();
