/* Le tableau vivant : les bruitages, fabriqués dans la page (aucun fichier son, aucune voix). */
'use strict';
const SON=(()=>{
let ac=null,sortie,buf,actif=true;
function init(){
  if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;try{ac=new AC()}catch(e){return}
  const comp=ac.createDynamicsCompressor();comp.connect(ac.destination);sortie=ac.createGain();sortie.gain.value=.9;sortie.connect(comp);
  buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const ch=buf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1}
const oui=()=>ac&&actif&&ac.state==='running';
function ton(f,t,dur,o){o=o||{};const os=ac.createOscillator(),g=ac.createGain(),v=o.vol||.2;os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);
  if(o.f2)os.frequency.exponentialRampToValueAtTime(o.f2,t+(o.glisse||dur));
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.att||.006));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  let s=os;if(o.coupe){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=o.coupe;os.connect(lp);s=lp}
  s.connect(g);g.connect(sortie);os.start(t);os.stop(t+dur+.05)}
function bruit(t,dur,o){o=o||{};const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),v=o.vol||.2;s.buffer=buf;s.loop=true;f.type=o.type||'bandpass';f.Q.value=o.q||1;
  f.frequency.setValueAtTime(o.f||1000,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.att||.01));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(sortie);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
const J={
  /* trouvé : un petit carillon qui monte */
  trouve(){const t=ac.currentTime;[523.25,659.25,783.99,1046.5,1318.5].forEach((f,i)=>{ton(f,t+i*.085,.7,{type:'triangle',vol:.16});ton(f*2,t+i*.085,.4,{vol:.05})})},
  rate(){const t=ac.currentTime;ton(196,t,.16,{type:'triangle',vol:.14,f2:150});ton(147,t+.13,.22,{type:'triangle',vol:.14,f2:110})},
  /* le nez : un pouêt de klaxon à poire */
  pouet(){const t=ac.currentTime;for(const[f,v]of[[311,.16],[622,.07],[933,.035]])ton(f,t,.26,{type:'sawtooth',vol:v,f2:f*.82,coupe:2400,att:.012})},
  boing(){const t=ac.currentTime;ton(190,t,.42,{type:'sine',vol:.2,f2:420,glisse:.1});ton(380,t+.02,.3,{type:'triangle',vol:.06,f2:700,glisse:.09})},
  toc(){const t=ac.currentTime;ton(240,t,.07,{type:'triangle',vol:.16,f2:120});bruit(t,.05,{f:1800,vol:.07})},
  pop(){const t=ac.currentTime;ton(420,t,.09,{vol:.2,f2:900,glisse:.05});bruit(t,.04,{f:3000,vol:.06})},
  glisse(){const t=ac.currentTime;ton(300,t,.5,{type:'sine',vol:.1,f2:820,glisse:.45})},
  tombe(){const t=ac.currentTime;ton(700,t,.6,{type:'sine',vol:.1,f2:160,glisse:.55})},
  /* le tableau qui glisse de travers : bois qui grince */
  grince(){const t=ac.currentTime;for(let i=0;i<5;i++)ton(90+i*14+Math.random()*20,t+i*.07,.12,{type:'sawtooth',vol:.07,coupe:900});bruit(t,.5,{f:500,f2:260,vol:.05,q:4})},
  bzz(d){const t=ac.currentTime,n=d||.5;ton(205,t,n,{type:'sawtooth',vol:.035,f2:240,coupe:1500,att:.05});ton(310,t,n,{type:'square',vol:.012,f2:350,coupe:1800,att:.05})},
  rire(){const t=ac.currentTime;for(let i=0;i<6;i++)ton(520-i*22+Math.random()*30,t+i*.13,.1,{type:'triangle',vol:.1,f2:400-i*14,coupe:1800,att:.02})},
  ronfle(){const t=ac.currentTime;bruit(t,1.1,{f:140,f2:90,vol:.09,q:6,att:.5,type:'lowpass'})},
  sursaut(){const t=ac.currentTime;ton(330,t,.18,{type:'triangle',vol:.14,f2:880,glisse:.12})},
  pfff(){const t=ac.currentTime;bruit(t,.7,{f:900,f2:300,vol:.1,q:.7,att:.05})},
  ding(){const t=ac.currentTime;ton(1318.5,t,1.1,{vol:.12});ton(2637,t,.6,{vol:.04})},
  tic(){const t=ac.currentTime;ton(900,t,.03,{type:'square',vol:.05,coupe:3000})},
  bisou(){const t=ac.currentTime;bruit(t,.09,{f:2400,f2:5200,vol:.12,q:3});ton(1500,t+.02,.07,{vol:.05,f2:2600})},
  clin(){const t=ac.currentTime;ton(1568,t,.25,{vol:.07});ton(2093,t+.06,.3,{vol:.05})},
  /* sa voix : un marmonnement de syllabes, comme un personnage de dessin animé. Aucun mot : on lit la bulle. h = hauteur (1 = jeune homme) */
  voix(dur,h){const t=ac.currentTime;let x=.05;h=h||1;while(x<dur){const d=.07+Math.random()*.06,f=(138+Math.random()*52)*h*(1+.12*Math.sin(x*3)),fo=[620,880,1150,1500][Math.floor(Math.random()*4)]*Math.sqrt(h);
      const os=ac.createOscillator(),bp=ac.createBiquadFilter(),g=ac.createGain();os.type='sawtooth';os.frequency.setValueAtTime(f,t+x);os.frequency.linearRampToValueAtTime(f*(.9+Math.random()*.25),t+x+d);
      bp.type='bandpass';bp.frequency.value=fo;bp.Q.value=2.2;g.gain.setValueAtTime(.0001,t+x);g.gain.linearRampToValueAtTime(.2,t+x+.018);g.gain.linearRampToValueAtTime(.0001,t+x+d);
      os.connect(bp);bp.connect(g);g.connect(sortie);os.start(t+x);os.stop(t+x+d+.03);x+=d+(Math.random()<.16?.16:.035)}},
  psst(){const t=ac.currentTime;bruit(t,.16,{f:5200,vol:.07,q:1.5});bruit(t+.2,.3,{f:6000,vol:.08,q:1.2,att:.04})},
  gong(){const t=ac.currentTime;for(const[f,v]of[[110,.2],[220.6,.1],[331,.06],[443,.035]])ton(f,t,3.2,{vol:v,att:.01});bruit(t,.08,{f:900,vol:.05})},
  hum(){const t=ac.currentTime;ton(196,t,.5,{type:'triangle',vol:.08,f2:262,glisse:.3,coupe:1200,att:.06})},
  fanfare(){const t=ac.currentTime;[[392,0],[523.25,.14],[659.25,.28],[783.99,.42],[659.25,.6],[783.99,.74],[1046.5,.9]].forEach(([f,d])=>{ton(f,t+d,.32,{type:'sawtooth',vol:.07,coupe:2600,att:.015});ton(f/2,t+d,.3,{type:'triangle',vol:.06})})}};
const api={init,regle(v){actif=!!v},get pret(){return!!oui()}};
/* SON.dernier : quand il a fait du bruit pour la dernière fois (son micro ne doit pas s'écouter lui-même) */
api.dernier=0;for(const k in J)api[k]=(...a)=>{if(oui())try{J[k](...a);api.dernier=performance.now()+(k==='voix'?a[0]*1000:k==='gong'?2500:600)}catch(e){}};
return api})();
