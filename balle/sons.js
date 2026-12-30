/* La balle magique : les sons. Tout est fabriqué par le navigateur (Web Audio), sans fichier.
   Chaque appareil ne joue que ce qui se passe chez lui : la balle s'entend donc là où on la voit, et le bruit passe d'un écran à l'autre avec elle.
   SONS.demarre() au premier geste ; SONS.choc(objet, force 0..1) ; SONS.roule(vitesse) ; SONS.sortie(), entree(), saut(), recu(), tic(chaleur), boum(), arrive(), gong() */
window.SONS=(()=>{
let ac=null,sortie=null,bruit=null,rl=null,volume=1;
const now=()=>ac.currentTime;
function demarre(){if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.2;
  sortie=ac.createGain();sortie.gain.value=.9*volume;sortie.connect(comp);comp.connect(ac.destination);
  const n=ac.sampleRate*1.5|0;bruit=ac.createBuffer(1,n,ac.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}
const pret=()=>!!ac&&ac.state==='running';
function env(g,t,a,d,v){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+a+d)}
function note(f0,f1,d,v,type,t0){const t=t0||now(),o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+d);
  env(g,t,.004,d,v);o.connect(g);g.connect(sortie);o.start(t);o.stop(t+d+.05)}
function souffle(f0,f1,q,d,v,genre,t0){const t=t0||now(),s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruit;s.loop=true;s.loopStart=Math.random();
  f.type=genre||'bandpass';f.Q.value=q;f.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)f.frequency.exponentialRampToValueAtTime(f1,t+d);
  env(g,t,.005,d,v);s.connect(f);f.connect(g);g.connect(sortie);s.start(t,Math.random());s.stop(t+d+.05)}
let dernier=0;
/* le rebond : chaque matière a sa voix, plus forte et plus grave quand le choc est fort */
function choc(k,f){if(!pret()||f<.02)return;const t=now();if(t-dernier<.022)return;dernier=t;const v=Math.min(1,.12+f*.9),h=1+(Math.random()-.5)*.08;
  if(k==='verre'){for(const[fr,d,a]of[[2350,.09,.5],[3620,.07,.32],[5280,.05,.2]])note(fr*h,fr*h*.995,d+f*.05,v*a,'sine',t);souffle(5200,3000,1.2,.018,v*.5,'bandpass',t)}
  else if(k==='ping'){note(1180*h,1100*h,.035,v*.5,'triangle',t);souffle(3300*h,2700,5,.03,v*.9,'bandpass',t)}
  else if(k==='disco'){for(const[fr,d,a]of[[1210,.5,.28],[1815,.42,.2],[2722,.3,.14],[3950,.22,.1]])note(fr*h,fr*h,d,v*a,'sine',t);souffle(2400,900,.8,.05,v*.5,'bandpass',t)}
  else{note((230-70*f)*h,(120-30*f)*h,.085,v*.95,'sine',t);note(460*h,250*h,.04,v*.25,'triangle',t);souffle(1500,500,.9,.035,v*.45,'lowpass',t)}}
/* le roulement (image au sol, appareil à plat) : un souffle qui suit la vitesse */
function roule(v){if(!pret())return;if(!rl){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruit;s.loop=true;f.type='bandpass';f.Q.value=.9;f.frequency.value=300;g.gain.value=0;s.connect(f);f.connect(g);g.connect(sortie);s.start();rl={f,g}}
  const t=now();rl.g.gain.setTargetAtTime(Math.min(.16,v*.008),t,.06);rl.f.frequency.setTargetAtTime(160+Math.min(v,40)*26,t,.08)}
const api={demarre,choc,roule,get pret(){return pret()},get ac(){return ac},
  volume(v){volume=v;if(sortie)sortie.gain.value=.9*v},
  /* elle quitte l'image, elle y entre */
  sortie(){if(!pret())return;souffle(500,2600,2.2,.16,.34);note(320,760,.13,.10,'sine')},
  entree(){if(!pret())return;souffle(2600,520,2.2,.15,.32);note(700,330,.11,.10,'sine')},
  saut(){if(!pret())return;note(260,640,.14,.2,'sine');souffle(700,1900,3,.12,.12)},
  fremit(){if(!pret())return;const t=now();for(let i=0;i<3;i++)note(520+i*90,560+i*90,.04,.07,'triangle',t+i*.07)},
  recu(){if(!pret())return;note(150,70,.14,.7,'sine');souffle(900,300,.8,.05,.4,'lowpass')},
  lance(){if(!pret())return;souffle(700,3200,1.6,.2,.4);note(240,900,.16,.12,'sine')},
  tic(h){if(!pret())return;note(1500+900*h,1400+900*h,.022,.16+.2*h,'square');souffle(4200,3000,4,.014,.12)},
  boum(){if(!pret())return;const t=now();souffle(1400,50,.7,1.1,1,'lowpass',t);note(95,32,.9,1,'sine',t);note(60,28,1.3,.6,'triangle',t+.02);souffle(3200,700,.5,.25,.5,'bandpass',t)},
  arrive(){if(!pret())return;const t=now();note(660,660,.12,.14,'sine',t);note(990,990,.2,.12,'sine',t+.09)},
  annonce(){if(!pret())return;const t=now();[523,659,784].forEach((f,i)=>note(f,f,.22,.13,'triangle',t+i*.11))},
  gong(){if(!pret())return;const t=now();for(const[f,a]of[[98,.5],[147,.3],[196.5,.22],[262,.12],[331,.08]])note(f,f*.995,2.2,a,'sine',t);souffle(900,200,.6,.5,.25,'lowpass',t)},
  fanfare(){if(!pret())return;const t=now();[[523,0],[659,.13],[784,.26],[1047,.42],[784,.62],[1047,.76]].forEach(([f,d])=>{note(f,f,.26,.16,'triangle',t+d);note(f/2,f/2,.26,.08,'sine',t+d)})}};
return api;
})();
