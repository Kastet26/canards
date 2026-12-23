/* Le tombeau du pharaon : tous les sons sont fabriqués ici (Web Audio), aucun fichier, aucune voix.
   SONS.ouvre() après un clic ; SONS.tension(0 à 1) presse la musique quand le sable monte. */
'use strict';
const SONS=(()=>{let ac=null,out,mus,rev,souffleG,bru,tens=0,jeu=false,pas=0,suiv=0;
const G=[0,1,4,5,7,8,10],hz=d=>146.83*Math.pow(2,(Math.floor(d/7)*12+G[((d%7)+7)%7])/12);/* gamme orientale (hijaz de ré) */
function ouvre(){if(ac){ac.resume();return}ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createDynamicsCompressor();out.connect(ac.destination);
  bru=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bru.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*2.6,ac.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3)}rev=ac.createConvolver();rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.5;rev.connect(rg);rg.connect(out);
  mus=ac.createGain();mus.gain.value=.5;mus.connect(out);mus.connect(rev);
  /* bourdon grave et souffle du sable */
  for(const[f,g]of[[73.4,.05],[110,.025],[73.9,.04]]){const o=ac.createOscillator(),k=ac.createGain(),l=ac.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;l.type='lowpass';l.frequency.value=240;k.gain.value=g;o.connect(l);l.connect(k);k.connect(mus);o.start()}
  const s=ac.createBufferSource(),l=ac.createBiquadFilter();s.buffer=bru;s.loop=true;l.type='bandpass';l.frequency.value=3200;l.Q.value=.6;souffleG=ac.createGain();souffleG.gain.value=.006;s.connect(l);l.connect(souffleG);souffleG.connect(out);s.start();suiv=ac.currentTime+.2;setInterval(boucle,60)}
function note(f,t,d,v,type='triangle',dest=mus,fin){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),l=ac.createBiquadFilter();o.type=type;o.frequency.setValueAtTime(f,t);if(fin)o.frequency.exponentialRampToValueAtTime(fin,t+d);l.type='lowpass';l.frequency.setValueAtTime(Math.min(9000,f*7),t);l.frequency.exponentialRampToValueAtTime(Math.max(200,f*1.5),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(l);l.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.05)}
function souffle(t,d,v,f0,f1,q=.8,type='bandpass',dest=out){if(!ac)return;const s=ac.createBufferSource(),l=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bru;s.loop=true;l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f0,t);l.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(l);l.connect(g);g.connect(dest);g.connect(rev);s.start(t,Math.random());s.stop(t+d+.05)}
/* luth et tambour : une phrase qui se promène sur la gamme */
let deg=7;function boucle(){if(!ac||ac.state!=='running')return;souffleG.gain.setTargetAtTime(jeu?.008+tens*.05:.004,ac.currentTime,1);const per=.3-.1*tens*(jeu?1:0);if(suiv<ac.currentTime-1)suiv=ac.currentTime;
  while(suiv<ac.currentTime+.2){const k=pas%16,t=suiv;if(jeu){if([0,6,10].includes(k))note(95,t,.3,.42,'sine',mus,46);if([4,12].includes(k)||tens>.6&&k%4===3)souffle(t,.09,.1,2200,1500,2,'bandpass',mus);if(tens>.75&&k%2===0)note(70,t,.12,.16,'sine',mus,50)}
    if(k%2===0&&Math.random()<(jeu?.62:.34)){deg+=[-2,-1,-1,1,1,2][Math.random()*6|0];if(deg<2)deg=5;if(deg>15)deg=11;const f=hz(deg);note(f,t,.9,.13);note(f*2.003,t,.4,.035);if(Math.random()<.2)note(hz(deg+1),t+per*.5,.4,.07)}pas++;suiv+=per}}
const T=()=>ac.currentTime+.01,si=f=>(...a)=>{if(ac&&ac.state==='running')f(...a)};
return{ouvre,get ac(){return ac},tension(v,j){tens=v;jeu=j},
  pose:si(()=>{note(190,T(),.12,.3,'sine',out,90);souffle(T(),.08,.14,900,400)}),
  pas:si(()=>{note(330,T(),.09,.18,'triangle',out,220);souffle(T(),.12,.12,1800,700)}),
  bien:si(()=>{[7,9,11].forEach((d,i)=>note(hz(d+4),T()+i*.07,.7,.2,'triangle',out));souffle(T(),.35,.12,300,140,1)}),
  faute:si(()=>{note(110,T(),.9,.5,'sawtooth',out,38);souffle(T(),1.9,.5,700,2600,.5);souffle(T(),.5,.5,160,60,.7,'lowpass')}),
  pierre:si(()=>{souffle(T(),2.6,.75,130,70,.6,'lowpass');souffle(T(),2.4,.12,900,500,1.5);note(52,T()+2.3,.8,.6,'sine',out,30)}),
  gagne:si(()=>{[7,9,11,14,16,18].forEach((d,i)=>{note(hz(d),T()+i*.1,1.3,.2,'triangle',out);note(hz(d)*2,T()+i*.1,.8,.05,'sine',out)});note(73,T(),1.4,.4,'sine',out,50)}),
  victoire:si(()=>{for(let r=0;r<3;r++)[7,11,14,16,18,21].forEach((d,i)=>note(hz(d+r*2),T()+r*.75+i*.09,1.8,.17,'triangle',out));for(let i=0;i<50;i++)note(1800+Math.random()*2600,T()+1+Math.random()*4,.25,.035,'sine',out)}),
  perdu:si(()=>{souffle(T(),5,.9,400,1800,.4);souffle(T(),4,.8,120,50,.6,'lowpass');[7,5,4,1,0].forEach((d,i)=>note(hz(d),T()+i*.4,1.4,.24,'sawtooth',out))}),
  gong:si(()=>{[98,147,233,311].forEach((f,i)=>note(f,T(),3.2-i*.5,.24/(i+1),'sine',out))}),
  aide:si(()=>{[14,18,16,21].forEach((d,i)=>note(hz(d),T()+i*.14,1,.12,'sine',out))}),
  tic:si(()=>note(900,T(),.05,.09,'square',out)),entre:si(()=>{note(hz(11),T(),.5,.18,'triangle',out);note(hz(14),T()+.1,.7,.18,'triangle',out)})}})();
