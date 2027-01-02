/* Le défi Geopix : musique et bruitages fabriqués dans la page (aucun fichier son, aucune voix).
   Repris de lib/carte-geante/sons.js (la valse et les bruitages des cartes géantes), avec ceux des punaises : entrée d'un joueur, punaise validée,
   punaise qui se plante, « dans le mille », bonus du plus près, caméra qui plonge, classement. Lit CFG.sons et CFG.musique (ecran.js). */
'use strict';
const SON=(()=>{
let ac=null,maitre,mus,sfx,echo,buf,minuteur=0,prochain=0,mes=0,joue=false;const oui=()=>ac&&CFG.sons;
function init(){
  if(ac){if(ac.state==='suspended')ac.resume();return}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();
  const comp=ac.createDynamicsCompressor();comp.connect(ac.destination);maitre=ac.createGain();maitre.gain.value=.85;maitre.connect(comp);mus=ac.createGain();mus.gain.value=0;mus.connect(maitre);sfx=ac.createGain();sfx.connect(maitre);
  const d=ac.createDelay(1),fb=ac.createGain(),lp=ac.createBiquadFilter();d.delayTime.value=.27;fb.gain.value=.34;lp.type='lowpass';lp.frequency.value=2600;echo=ac.createGain();echo.gain.value=.45;echo.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(maitre);
  buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const c=buf.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}
function ton(f,t,dur,o){o=o||{};const os=ac.createOscillator(),g=ac.createGain(),v=o.vol||.2;os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);if(o.det)os.detune.value=o.det;if(o.f2)os.frequency.exponentialRampToValueAtTime(o.f2,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.att||.006));if(o.tenue)g.gain.setValueAtTime(v,t+dur-o.tenue);g.gain.exponentialRampToValueAtTime(.0001,t+dur);let s=os;if(o.coupe){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=o.coupe;os.connect(lp);s=lp}
  s.connect(g);g.connect(o.dest||sfx);if(o.echo)g.connect(echo);os.start(t);os.stop(t+dur+.05)}
function bruit(t,dur,o){o=o||{};const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),v=o.vol||.2;s.buffer=buf;s.loop=true;f.type=o.type||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+dur);f.Q.value=o.q||1;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.att||.01));g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(o.dest||sfx);if(o.echo)g.connect(echo);s.start(t,Math.random());s.stop(t+dur+.05)}
/* une petite valse d'accordéon, écrite pour le jeu : basse, deux accords, et la mélodie une phrase sur deux */
const N=n=>440*Math.pow(2,(n-69)/12),ACC={a:[45,[57,60,64]],d:[50,[57,62,65]],e:[40,[56,59,62]],b:[47,[57,59,63]]},GRILLE='aadaeeaaddaabeaa',
  MEL=[[69,72,76],[75,76,72],[74,77,81],[76,0,72],[71,74,80],[77,76,74],[72,76,81],[76,0,0],[77,81,86],[84,83,81],[76,81,84],[83,81,76],[75,78,81],[80,77,74],[72,71,72],[69,0,0]],T=.40;
const anche=(f,t,d,v)=>{for(const x of[-7,6])ton(f,t,d,{type:'sawtooth',vol:v,att:.035,tenue:.06,coupe:1500,det:x,dest:mus})};
function planifie(){if(!joue||!ac)return;while(prochain<ac.currentTime+1.3){const t=prochain,i=mes%16,[b,ch]=ACC[GRILLE[i]];ton(N(b),t,T*.95,{type:'triangle',vol:.16,dest:mus,coupe:700});
    for(const k of[1,2])for(const n of ch)anche(N(n),t+k*T,T*.42,.010);if((mes>>4)%2||i>7)MEL[i].forEach((n,k)=>{if(n)anche(N(n),t+k*T,(MEL[i][k+1]===0?2:1)*T*.92,.020)});mes++;prochain+=3*T}}
const vol=(v,d)=>{if(ac)mus.gain.setTargetAtTime(v,ac.currentTime,d||.4)};
function musique(on){if(!ac)return;joue=!!(on&&CFG.musique);clearInterval(minuteur);vol(joue?.8:0,.4);if(joue){prochain=Math.max(prochain,ac.currentTime+.15);minuteur=setInterval(planifie,350);planifie()}}
const arp=(L,pas,dur,o)=>{const t=ac.currentTime;L.forEach((f,i)=>ton(f,t+i*pas,dur,o))};
let roule=0;
return{init,musique,
  bas(){if(joue)vol(.10,.25)},haut(){if(joue)vol(.8,.7)},
  gare(){if(oui())arp([523.25,783.99,830.61,622.25],.17,.9,{vol:.10,type:'triangle',echo:true})},
  question(){if(oui())arp([659.25,880],.12,.7,{vol:.10,type:'triangle',echo:true})},
  tic(f){if(oui()){const t=ac.currentTime;ton(f?1320:880,t,.08,{vol:f?.13:.07,type:'triangle'});bruit(t,.03,{type:'highpass',f:4000,vol:.05})}},
  stop(){if(!oui())return;const t=ac.currentTime;ton(196,t,.5,{type:'sawtooth',vol:.14,coupe:1200,tenue:.1});ton(98,t,.6,{type:'sawtooth',vol:.14,coupe:800});bruit(t,.3,{f:500,vol:.2})},
  /* roulement de tambour pendant la recherche */
  roulement(d){if(!oui())return;const t=ac.currentTime;for(let x=0;x<d;x+=.052)bruit(t+x,.07,{f:230+Math.random()*60,q:.8,vol:.05+.16*x/d,att:.003})},
  hop(){if(oui())ton(330,ac.currentTime,.16,{f2:520,vol:.07,type:'triangle',echo:true})},
  trouve(){if(!oui())return;const t=ac.currentTime;ton(110,t,.9,{f2:42,vol:.5});bruit(t,1.6,{type:'highpass',f:5200,vol:.16,echo:true});[523.25,659.25,783.99,1046.5].forEach((f,i)=>ton(f,t+.03+i*.05,1.3,{vol:.10,type:'triangle',echo:true}))},
  rond(i){if(oui())ton([783.99,659.25,523.25][i]||440,ac.currentTime,.5,{vol:.09,type:'triangle',echo:true})},
  eau(d){if(!oui())return;const t=ac.currentTime;bruit(t,d,{f:500,f2:1700,q:.9,vol:.16,att:.4});for(let i=0;i<d*7;i++)ton(500+Math.random()*900,t+i/7,.12,{vol:.025,f2:900+Math.random()*900})},
  tourne(){if(oui())bruit(ac.currentTime,2,{f:300,f2:1500,q:1.1,vol:.22,att:.9})},
  nuit(){if(oui())arp([440,349.23,293.66],.2,1.6,{vol:.07,echo:true})},
  entree(){if(oui())arp([523.25,783.99],.09,.35,{vol:.09,type:'triangle',echo:true})},
  valide(){if(oui()){const t=ac.currentTime;ton(988,t,.07,{vol:.06,type:'triangle'});ton(1318.5,t+.07,.16,{vol:.06,type:'triangle',echo:true})}},
  /* une punaise se plante : un « toc » sec, de plus en plus aigu quand on approche de la réponse (k de 0 à 1) */
  ploc(k){if(!oui())return;const t=ac.currentTime,f=200+520*(k||0);bruit(t,.05,{type:'highpass',f:2600,vol:.16,att:.002});ton(f*1.9,t,.09,{f2:f,vol:.16,type:'triangle'});ton(f,t+.01,.22,{vol:.10,echo:true})},
  mille(){if(!oui())return;const t=ac.currentTime;[783.99,987.77,1174.66,1567.98].forEach((f,i)=>ton(f,t+i*.07,.9,{vol:.10,type:'triangle',echo:true}));bruit(t,.9,{type:'highpass',f:6000,vol:.10,echo:true})},
  bonus(){if(oui())arp([659.25,783.99,1046.5,1318.5],.08,.7,{vol:.10,type:'triangle',echo:true})},
  plonge(d){if(oui())bruit(ac.currentTime,d||1.2,{f:240,f2:1900,q:1.4,vol:.13,att:.5})},
  classement(){if(oui())arp([392,523.25,659.25,783.99],.12,.8,{vol:.09,type:'triangle',echo:true})},
  plouf(){if(!oui())return;const t=ac.currentTime;ton(520,t,.22,{f2:130,vol:.12});bruit(t+.04,.35,{f:900,f2:300,q:.7,vol:.12,att:.02})},
  fanfare(){if(!oui())return;const t=ac.currentTime;for(const[f,d,l]of[[392,0,.16],[392,.2,.16],[392,.4,.16],[523.25,.6,.5],[659.25,.6,.5],[587.33,1.15,.2],[523.25,1.4,1.2],[659.25,1.4,1.2],[783.99,1.4,1.2]]){ton(f,t+d,l,{type:'sawtooth',vol:.08,coupe:2000,att:.02});ton(f/2,t+d,l,{type:'triangle',vol:.07})}},
  fusee(){if(!oui())return;const t=ac.currentTime;bruit(t,.5,{f:900,f2:2600,q:2,vol:.05,att:.2});bruit(t+.55,.9,{type:'lowpass',f:900,f2:120,vol:.32,att:.005});bruit(t+.7,.7,{type:'highpass',f:5000,vol:.05,att:.2})}}})();
