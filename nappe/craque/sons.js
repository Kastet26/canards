/* La table qui craque : bois qui se fend, coups sourds, éboulis, grondement du gouffre. Tout est calculé dans la page (aucun fichier son, aucune voix), assez bas pour passer sous les conversations. */
'use strict';
const SONS=(()=>{let ac=null,sortie,fond,fondF,marche=true,blanc,brun,dernier={};const vol=.55;
function init(){if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A()}catch(e){return}
  sortie=ac.createGain();sortie.gain.value=marche?vol:0;const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;sortie.connect(c);c.connect(ac.destination);const n=ac.sampleRate*4;blanc=ac.createBuffer(1,n,ac.sampleRate);brun=ac.createBuffer(1,n,ac.sampleRate);const d=blanc.getChannelData(0),b=brun.getChannelData(0);let v=0;for(let i=0;i<n;i++){d[i]=Math.random()*2-1;v=(v+.02*d[i])/1.02;b[i]=v*3.4}for(let i=0;i<4000;i++)b[i]=b[i]*(i/4000)+b[n-4000+i]*(1-i/4000);
  const s=ac.createBufferSource();fondF=ac.createBiquadFilter();fond=ac.createGain();s.buffer=brun;s.loop=true;s.loopEnd=(n-4000)/ac.sampleRate;fondF.type='lowpass';fondF.frequency.value=150;fond.gain.value=0;s.connect(fondF);fondF.connect(fond);fond.connect(sortie);s.start()}
function souffle(t,d,f0,f1,v,q=.8,att=.006,buf){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf||blanc;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(g);g.connect(sortie);s.start(t,Math.random()*3);s.stop(t+d+.05)}
function note(f0,f1,t,d,v,type='sine',att=.005){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(sortie);o.start(t);o.stop(t+d+.05)}
const crac=(t,v)=>{souffle(t,.018+Math.random()*.02,2600+Math.random()*1800,1200,.30*v,1.1,.001);souffle(t+.004,.05,700+Math.random()*500,320,.26*v,2.2,.002)};
/* un même bruit ne se répète pas plus vite que toutes les « e » secondes */
const libre=(n,e)=>{const t=ac.currentTime;if(t-(dernier[n]||-9)<e)return false;dernier[n]=t;return true};
function joue(n,v=1){if(!ac)return;const t=ac.currentTime;if(n==='gronde'){fond.gain.setTargetAtTime(v*.42,t,.35);return}if(ac.state!=='running'||!marche)return;
  if(n==='coup'){note(74,34,t,.55,.55*v,'sine',.004);souffle(t,.22,190,80,.45*v,.7,.003,brun)}
  if(n==='craque')for(let k=0,s=0;k<5+11*v;k++){s+=Math.random()**2*.16;crac(t+s,v*(.35+.65*Math.random()))}
  if(n==='toc'){note(210,120,t,.09,.30*v);souffle(t,.05,900,400,.35*v,1.5,.001)}
  if(n==='effondre'){note(52,26,t,2.4,.5,'sine',.05);souffle(t,2.8,240,70,.55,.5,.12,brun);for(let k=0;k<26;k++)crac(t+Math.random()*2,.3+Math.random()*.6)}
  if(n==='casse'&&libre(n,.09)){for(let k=0;k<4;k++)crac(t+Math.random()*.12,.5*v+.2);souffle(t+.03,.5,300,90,.30*v,.6,.02,brun)}
  if(n==='plouf'&&libre(n,.1)){souffle(t,.55,260,120,.40*v,.8,.03,brun);souffle(t+.05,1.3,3400,1500,.035*v,.6,.08)}
  if(n==='mou'&&libre(n,.1))note(120,58,t,.22,.22*v);
  if(n==='caillou')for(let k=0;k<4;k++)souffle(t+k*k*.05+.05,.03,2600-k*380,1300,.10*v/(1+k*.5),3,.001);
  if(n==='pose'&&libre(n,.07)){note(150+Math.random()*50,90,t,.10,.26*v);souffle(t,.05,1100,500,.22*v,1.4,.001)}
  if(n==='remonte'){souffle(t,6.5,90,420,.20,.6,3,brun);note(48,96,t,6.5,.14,'sine',3)}
  if(n==='soude')[523,784,1046,1568,2093].forEach((f,i)=>{note(f,f,t+i*.11,2.2-.2*i,.045/(1+i*.3));note(f*2.76,f*2.76,t+i*.11,.7,.008)});
  if(n==='bete'){souffle(t,3.6,120,60,.45,.8,.9,brun);note(58,41,t,3.6,.16,'triangle',.8)}
  if(n==='cri'){souffle(t,2.2,520,170,.30,1.2,.25,brun);souffle(t,2.0,1700,600,.11,.8,.22);note(66,38,t,2.2,.22,'sawtooth',.2)}
  if(n==='oeil'){note(62,44,t,1.8,.28,'sine',.3);souffle(t+.1,.35,500,200,.12,1.2,.08)}
  if(n==='baleine')[[0,196,311,2.6],[2.9,311,220,2.2],[5.6,147,262,3.2]].forEach(([d,a,b,l])=>{note(a,b,t+d,l,.055,'sine',.7);note(a*2.01,b*2.01,t+d+.05,l,.016,'sine',.8);note(a,b,t+d+.45,l,.022,'sine',.9)});
  if(n==='tentacule'){souffle(t,2.2,180,480,.26,1.4,.7,brun);for(let k=0;k<9;k++)note(170+Math.random()*120,90,t+.3+Math.random()*2.4,.07,.07)}
  if(n==='mot')[659,880].forEach((f,i)=>note(f,f,t+i*.16,1.4,.035))}
return{init,joue,averse(){},regle(m){marche=m;if(ac)sortie.gain.setTargetAtTime(m?vol:0,ac.currentTime,.2)}}})();
