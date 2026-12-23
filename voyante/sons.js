/* La voyante : musique d'ambiance et bruitages, fabriqués dans la page (aucun fichier son, aucune voix). */
'use strict';
const SON=(()=>{
let ac=null,maitre,mus,sfx,echo,buf,minuteur=0,prochain=0,mesure=0,joue=false,dernierClic=0;
const oui=()=>ac&&CFG.sons;
function init(){
  if(ac){if(ac.state==='suspended')ac.resume();return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();
  const comp=ac.createDynamicsCompressor();comp.connect(ac.destination);
  maitre=ac.createGain();maitre.gain.value=.85;maitre.connect(comp);
  mus=ac.createGain();mus.gain.value=0;mus.connect(maitre);sfx=ac.createGain();sfx.connect(maitre);
  const d=ac.createDelay(1),fb=ac.createGain(),lp=ac.createBiquadFilter();d.delayTime.value=.31;fb.gain.value=.36;lp.type='lowpass';lp.frequency.value=2600;
  echo=ac.createGain();echo.gain.value=.5;echo.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(maitre);
  buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const ch=buf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1}
function ton(f,t,dur,o){o=o||{};const os=ac.createOscillator(),g=ac.createGain(),v=o.vol||.2;os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);if(o.f2)os.frequency.exponentialRampToValueAtTime(o.f2,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.att||.006));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  let s=os;if(o.coupe){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=o.coupe;os.connect(lp);s=lp}
  s.connect(g);g.connect(o.dest||sfx);if(o.echo)g.connect(echo);os.start(t);os.stop(t+dur+.05)}
function bruit(t,dur,o){o=o||{};const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),v=o.vol||.2;s.buffer=buf;s.loop=true;f.type=o.type||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+dur);f.Q.value=o.q||1;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.att||.01));if(o.tenue)g.gain.setValueAtTime(v,t+dur-o.tenue);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(f);f.connect(g);g.connect(o.dest||sfx);if(o.echo)g.connect(echo);s.start(t,Math.random());s.stop(t+dur+.05);return f}
const arp=(L,pas,dur,o)=>{const t=ac.currentTime;L.forEach((f,i)=>ton(f,t+i*pas,dur,o))};

/* musique : nappe en ré mineur et quelques notes de boîte à musique, jamais deux fois pareil */
const ACC=[[146.83,220,349.23],[116.54,174.61,293.66],[98,146.83,233.08],[110,164.81,277.18]],MES=5.4;
function planifie(){if(!joue||!ac)return;while(prochain<ac.currentTime+1.4){const t=prochain,a=ACC[mesure%4];
    for(const f of a)for(const d of[-5,5]){const os=ac.createOscillator(),g=ac.createGain(),lp=ac.createBiquadFilter();os.type='triangle';os.frequency.value=f;os.detune.value=d;lp.type='lowpass';lp.frequency.value=900;
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.045,t+1.8);g.gain.setValueAtTime(.045,t+MES-.6);g.gain.linearRampToValueAtTime(.0001,t+MES+1.6);os.connect(lp);lp.connect(g);g.connect(mus);os.start(t);os.stop(t+MES+1.7)}
    ton(a[0]/2,t,MES,{vol:.1,att:.8,dest:mus});
    const n=3+Math.floor(Math.random()*3),pris={};for(let i=0;i<n;i++){let q;do q=Math.floor(Math.random()*8);while(pris[q]);pris[q]=1;const f=a[Math.floor(Math.random()*3)]*(Math.random()<.5?2:4)*(Math.random()<.2?1.122:1),tt=t+q*MES/8;
      ton(f,tt,1.9,{vol:.07,dest:mus,echo:true});ton(f*2,tt,.45,{vol:.018,dest:mus})}
    mesure++;prochain+=MES}}
function musique(on){if(!ac)return;joue=!!(on&&CFG.musique);clearInterval(minuteur);const t=ac.currentTime;mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(joue?1:0,t,.5);if(joue){prochain=Math.max(prochain,t+.15);minuteur=setInterval(planifie,400);planifie()}}
function baisse(d){if(!ac)return;const t=ac.currentTime;mus.gain.setTargetAtTime(.12,t,.15);mus.gain.setTargetAtTime(joue?1:0,t+d,.7)}

const S={init,musique,
  glisse(){if(oui())bruit(ac.currentTime,.17,{f:2600,f2:900,q:.8,vol:.11})},
  retourne(){if(!oui())return;const t=ac.currentTime;bruit(t,.1,{f:3200,q:.7,vol:.2});ton(150,t+.45,.16,{vol:.22,f2:70});for(let i=0;i<5;i++)ton(1250+i*330,t+.5+i*.05,.55,{vol:.04,echo:true})},
  carillon(){if(oui())arp([587.33,698.46,880,1174.66],.09,1.3,{vol:.075,echo:true})},
  follet(){if(oui())ton(1320,ac.currentTime,.5,{vol:.03,f2:1980,echo:true})},
  allume(){if(!oui())return;const t=ac.currentTime;bruit(t,.2,{f:1800,f2:3400,vol:.05});ton(740,t+.05,.5,{vol:.035,echo:true})},
  tic(){if(oui())ton(880,ac.currentTime,.09,{vol:.06})},
  gong(){if(!oui())return;const t=ac.currentTime;for(const[k,v,d]of[[1,.34,4],[2.76,.09,2.6],[5.4,.04,1.6],[1.51,.07,3]])ton(73.4*k,t,d,{vol:v,echo:k>2})},
  mystere(){if(!oui())return;const t=ac.currentTime;ton(98,t,3,{vol:.3});ton(270.5,t,2,{vol:.07});[880,830.6,698.46,554.37].forEach((f,i)=>ton(f,t+.15+i*.16,1.6,{vol:.06,echo:true}))},
  tonnerre(){if(!oui())return;const t=ac.currentTime;bruit(t,2.4,{type:'lowpass',f:950,f2:70,q:.4,vol:.75,att:.02});bruit(t,.14,{type:'highpass',f:2200,vol:.3});ton(62,t,1.5,{vol:.4,f2:32})},
  tinte(){if(!oui())return;const t=ac.currentTime,f=2300+Math.random()*1300;ton(f,t,.26,{vol:.045,type:'triangle'});ton(f*1.51,t,.18,{vol:.025})},
  miaou(){if(!oui())return;const t=ac.currentTime,os=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),h=.9+Math.random()*.25;os.type='sawtooth';os.frequency.setValueAtTime(520*h,t);os.frequency.linearRampToValueAtTime(790*h,t+.16);os.frequency.linearRampToValueAtTime(470*h,t+.62);
    f.type='bandpass';f.Q.value=3.5;f.frequency.setValueAtTime(1000,t);f.frequency.linearRampToValueAtTime(1900,t+.2);f.frequency.linearRampToValueAtTime(900,t+.62);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.07);g.gain.setValueAtTime(.3,t+.35);g.gain.exponentialRampToValueAtTime(.0001,t+.66);os.connect(f);f.connect(g);g.connect(sfx);g.connect(echo);os.start(t);os.stop(t+.7)},
  souffle(){if(oui())bruit(ac.currentTime,1,{f:500,f2:2800,q:1.2,vol:.13,att:.35})},
  fanfare(){if(!oui())return;const t=ac.currentTime;for(const[f,d,l]of[[293.66,0,.15],[293.66,.18,.15],[293.66,.36,.15],[440,.54,1],[369.99,.54,1],[587.33,.54,1]]){ton(f,t+d,l,{type:'sawtooth',vol:.09,coupe:1900,att:.02});ton(f,t+d,l,{type:'triangle',vol:.07})}},
  bisou(){if(!oui())return;const t=ac.currentTime;ton(900,t,.09,{f2:2100,vol:.06});bruit(t,.05,{f:3600,vol:.05})},
  clic(){if(!oui())return;const t=ac.currentTime;if(t-dernierClic<.07)return;dernierClic=t;bruit(t,.035,{type:'highpass',f:3600,vol:.11});ton(2400,t,.02,{vol:.03,type:'square'})},
  vague(){if(oui())bruit(ac.currentTime,2.7,{type:'lowpass',f:320,f2:2000,q:.6,vol:.3,att:1.3})},
  vent(d){if(!oui())return;const t=ac.currentTime,f=bruit(t,d,{f:520,q:.9,vol:.3,att:.9,tenue:1.2});for(let x=0;x<d;x+=.7)f.frequency.linearRampToValueAtTime(380+Math.random()*700,t+x+.7)},
  pouf(){if(oui())bruit(ac.currentTime,.32,{type:'lowpass',f:800,f2:180,vol:.22})},
  envol(){if(!oui())return;arp([392,493.88,587.33,783.99],.13,1.2,{vol:.07,echo:true});bruit(ac.currentTime,1.4,{f:400,f2:1600,q:1,vol:.08,att:.6})},
  bravo(){if(oui())arp([523.25,659.25,783.99,1046.5,1318.5],.07,1.1,{vol:.085,echo:true})},
  disco(d){if(!oui())return;baisse(d+.6);const t0=ac.currentTime+.05,B=[73.42,73.42,87.31,98,73.42,73.42,110,98];
    for(let b=0;b*.5<d;b++){const t=t0+b*.5;ton(135,t,.24,{f2:44,vol:.5});bruit(t+.25,.05,{type:'highpass',f:7000,vol:.07});if(b%2)bruit(t,.13,{f:1500,q:.8,vol:.16});
      for(const k of[0,.25])ton(B[b%8],t+k,.2,{type:'sawtooth',vol:.16,coupe:520});
      if(b%4===1||b%4===2)for(const f of[293.66,349.23,440])ton(f*(b%8>3?1.122:1),t+.25,.16,{type:'triangle',vol:.05,echo:true})}}};
return S})();
