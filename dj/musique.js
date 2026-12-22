/* Le DJ fou : la musique, fabriquée sur place note par note. Le jeu doit connaître chaque battement au centième de seconde,
   ce que ni Spotify ni un micro ne permettent : tout part donc de l'horloge du jeu.
   MUSIQUE.note(style, seizième, instant audio, mode) joue un seizième de temps. Modes : lit (voilé, on lit son ordre), joue, pause (le DJ scratche). */
const MUSIQUE=(()=>{
let ac=null,sortie=null,bruit=null,filtre=null,duc=null,niveau=null;const mf=m=>440*2**((m-69)/12);
function ouvre(){if(ac){ac.resume();return true}
  try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){ac=null;return false}
  const k=ac.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;k.attack.value=.004;k.release.value=.16;sortie=ac.createGain();sortie.gain.value=.66;sortie.connect(k).connect(ac.destination);
  niveau=ac.createGain();niveau.gain.value=1;filtre=ac.createBiquadFilter();filtre.type='lowpass';filtre.frequency.value=600;filtre.Q.value=.9;filtre.connect(niveau).connect(sortie);duc=ac.createGain();duc.connect(filtre);
  bruit=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return true}
/* instant audio qui sera ENTENDU à l'instant T (secondes de performance.now) : le retard de la carte son est retiré */
let dec=null;
function instant(T){if(!ac)return 0;let d=ac.currentTime-performance.now()/1000-(ac.outputLatency||ac.baseLatency||0);
  try{const o=ac.getOutputTimestamp();if(o&&o.performanceTime>0&&Math.abs(o.contextTime-o.performanceTime/1000-d)<.4)d=o.contextTime-o.performanceTime/1000}catch(e){}
  dec=dec===null||Math.abs(d-dec)>.05?d:dec+(d-dec)*.05;return T+dec}
function env(g,t,v,d,a=.004){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+d)}
function osc(type,f,t,d,v,vers,f2,det){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);if(det)o.detune.value=det;env(g,t,v,d);o.connect(g).connect(vers||sortie);o.start(t);o.stop(t+d+.03)}
function souffle(t,d,v,type,f0,f1,q,vers){const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruit;f.type=type;f.Q.value=q||1;f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,v,d,.002);b.connect(f).connect(g).connect(vers||sortie);b.start(t,Math.random());b.stop(t+d+.03)}
function kick(t,v=.95){osc('sine',165,t,.26,v,filtre,46);osc('triangle',900,t,.02,v*.25,filtre,200);duc.gain.cancelScheduledValues(t);duc.gain.setValueAtTime(.38,t);duc.gain.linearRampToValueAtTime(1,t+.22)}
function clap(t,v=.4){for(const d of[0,.011,.024])souffle(t+d,.05,v*.6,'bandpass',1500,0,1.2,filtre);souffle(t+.03,.17,v,'bandpass',1700,1100,.8,filtre)}
const charley=(t,ouvert,v=.16)=>souffle(t,ouvert?.17:.04,v,'highpass',8200,0,.7,filtre);
function basse(m,t,d,v,cut=700){const o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o2.type='sine';o.frequency.value=mf(m);o2.frequency.value=mf(m);f.type='lowpass';f.Q.value=5;f.frequency.setValueAtTime(cut*2.4,t);f.frequency.exponentialRampToValueAtTime(cut*.5,t+d);
  env(g,t,v,d,.005);o.connect(f).connect(g);o2.connect(g);g.connect(duc);o.start(t);o2.start(t);o.stop(t+d+.03);o2.stop(t+d+.03)}
function accord(ms,t,d,v,cut=2400,type='sawtooth'){const f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.Q.value=1.2;f.frequency.setValueAtTime(cut,t);f.frequency.exponentialRampToValueAtTime(cut*.35,t+d);env(g,t,v/ms.length,d,.006);f.connect(g).connect(duc);
  for(const m of ms)for(const dt of[-9,8]){const o=ac.createOscillator();o.type=type;o.frequency.value=mf(m);o.detune.value=dt;o.connect(f);o.start(t);o.stop(t+d+.03)}}
const pince=(m,t,v=.12,d=.22)=>{osc('triangle',mf(m),t,d,v,duc);osc('square',mf(m+12),t,d*.4,v*.16,duc)};
const piano=(ms,t,v=.3,d=.3)=>{for(const m of ms){osc('triangle',mf(m),t,d,v/ms.length*1.6,duc);osc('sawtooth',mf(m),t,d*.35,v/ms.length*.35,duc)}};
const conga=(t,f,v=.2)=>osc('sine',f*1.25,t,.14,v,filtre,f);
const cloche=(t,v=.07)=>{osc('square',562,t,.09,v,filtre);osc('square',845,t,.07,v*.8,filtre)};
/* accords : [basse, notes] ; une mesure chacun */
const min7=r=>[0,3,7,10].map(i=>r+i),maj7=r=>[0,4,7,11].map(i=>r+i),dom=r=>[0,4,7,10].map(i=>r+i),mineur=r=>[0,3,7,12].map(i=>r+i),majeur=r=>[0,4,7,12].map(i=>r+i);
const ST=[
  /* 0 échauffement : house simple */
  {a:[[33,min7(57)],[29,maj7(53)],[36,maj7(60)],[31,dom(55)]],j(p,t,m,A){if(p%4===2)basse(A[0]+12,t,.2,.42);if(p===3||p===6||p===11)accord(A[1],t,.16,.42,2000);if(p%4===2)charley(t,1,.12)}},
  /* 1 disco : basse en octaves, cordes */
  {a:[[33,min7(57)],[38,min7(62)],[31,dom(55)],[36,maj7(60)]],j(p,t,m,A){if(p%2===0)basse(A[0]+(p%4===2?12:0)+(p===14?10:0),t,.16,.42,900);if(p%4===2)charley(t,1,.17);else if(p%2)charley(t,0,.06);
      if(p===0)accord(A[1].map(x=>x+12),t,.95,.2,3200);if([2,6,10,13].includes(p))accord(A[1],t,.1,.34,3000);const L=[76,-1,-1,79,-1,-1,81,-1,79,-1,76,-1,74,-1,72,-1];if(m%4>1&&L[p]>0)pince(L[p]+(A[0]===31?-2:0),t,.12)}},
  /* 2 funk : basse syncopée, guitare étouffée */
  {a:[[40,min7(52)],[40,min7(52)],[33,dom(57)],[35,min7(59)]],j(p,t,m,A){const B=[0,-1,-1,12,-1,-1,10,12,-1,-1,0,-1,7,-1,10,-1][p];if(B>=0)basse(A[0]-12+B,t,.14,.46,1100);if([2,3,6,9,11,14].includes(p))accord(A[1].map(x=>x+12),t,.055,.32,4200,'square');charley(t,p===10,p%2?.05:.1);
      const L=[-1,-1,76,-1,79,-1,-1,-1,-1,83,-1,81,-1,-1,79,-1];if(m%2&&L[p]>0)pince(L[p],t,.12,.16)}},
  /* 3 latino : piano montuno, congas, claves */
  {a:[[33,mineur(57)],[38,mineur(62)],[40,dom(64)],[33,mineur(57)]],j(p,t,m,A){if([0,6,12].includes(p))basse(A[0]+(p===6?7:p===12?12:0),t,.24,.46);if([0,3,6,8,11,14].includes(p))piano([A[1][p%3?1:0]+12,A[1][2]+12,A[1][p%3?1:0]+24],t,.34,.24);
      if([2,3,6,7,10,14,15].includes(p))conga(t,p%4===3?310:215,.2);if(p%4===0)cloche(t,.045);if((m%2?[4,8]:[0,6,12]).includes(p))osc('sine',2350,t,.05,.12,filtre);if(p%4===2)charley(t,1,.1);
      const L=[81,-1,-1,80,-1,-1,81,-1,84,-1,-1,83,-1,81,-1,-1];if(m%4>1&&L[p]>0)pince(L[p],t,.1,.2)}},
  /* 4 grand final : électro, basse roulante et arpège */
  {a:[[33,mineur(57)],[29,majeur(53)],[36,majeur(48)],[31,majeur(55)]],j(p,t,m,A){if(p%4)basse(A[0],t,.11,.46,1300);if(p%4===2)charley(t,1,.18);charley(t,0,.05);if(p===0)accord([...A[1],A[1][0]+12],t,.9,.3,4200);const n=A[1][[0,1,2,3,2,1,2,3][p%8]]+(p>7?24:12);pince(n,t,.11,.17);
      if([0,3,6,10,12].includes(p))accord([A[1][2]+12,A[1][0]+24],t,.13,.24,5200)}}];
return{ouvre,instant,get ac(){return ac},niveau(v){if(ac)niveau.gain.setTargetAtTime(v,ac.currentTime,.12)},
  /* i : numéro du seizième depuis le début de la manche ; debut : premier seizième de la partie jouée */
  note(st,i,t,mode){if(!ac||t<ac.currentTime-.02)return;t=Math.max(t,ac.currentTime+.001);const p=((i%16)+16)%16,m=Math.floor(i/16),S=ST[st],A=S.a[((m%4)+4)%4];
    if(p%4===0||mode==='joue')filtre.frequency.setTargetAtTime(mode==='joue'?17000:mode==='pause'?900:mode==='doux'?1500:620,t,mode==='joue'?.02:.12);
    if(mode==='pause'){if(p%4===0)clap(t,.2+.02*p);if(i%2===0||p>11)souffle(t,.06,.1+.02*p,'bandpass',1900,0,.8);return}
    if(p%4===0)kick(t,mode==='joue'?.95:.7);if(p%8===4)clap(t,mode==='joue'?.42:.25);S.j(p,t,m,A)},
  /* sons isolés ; t absent = tout de suite */
  scratch(t){if(!ac)return;t=t||ac.currentTime;let x=t;for(const[d,a,b]of[[.09,500,3200],[.07,3000,700],[.1,600,4200],[.06,3600,900],[.05,900,3000],[.13,4200,400]]){souffle(x,d,.55,'bandpass',a,b,3.5);osc('sawtooth',a*.12,x,d,.12,sortie,b*.12);x+=d+.012}},
  decompte(t,k){if(!ac)return;osc('sine',k?880:1320,t,.14,.3);osc('triangle',k?440:660,t,.12,.2)},
  montee(t,d){if(!ac)return;souffle(t,d,.0001,'highpass',300,0);const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruit;b.loop=true;f.type='bandpass';f.Q.value=1.5;f.frequency.setValueAtTime(350,t);f.frequency.exponentialRampToValueAtTime(8000,t+d);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.2,t+d);g.gain.linearRampToValueAtTime(0,t+d+.03);b.connect(f).connect(g).connect(sortie);b.start(t);b.stop(t+d+.05)},
  touche(k,q){if(!ac)return;const t=ac.currentTime,n=[72,74,76,79,81,84,86,88,91,93,96,98][k%12];if(q==='3'){osc('sine',mf(n+12),t,.3,.085);osc('triangle',mf(n),t,.22,.05)}else if(q==='2')osc('sine',mf(n),t,.18,.05);else if(q==='x')osc('sawtooth',130,t,.16,.06,sortie,85)},
  entre(){if(!ac)return;const t=ac.currentTime;[72,79,84].forEach((m,i)=>osc('triangle',mf(m),t+i*.06,.22,.1))},
  gagne(){if(!ac)return;const t=ac.currentTime+.05;[[64,0],[67,.09],[72,.18],[76,.27],[79,.4]].forEach(([m,d])=>{osc('sawtooth',mf(m),t+d,.5,.07);osc('triangle',mf(m+12),t+d,.6,.09)});souffle(t+.4,1.3,.25,'highpass',6000,0,.5)},
  fin(){if(!ac)return;const t=ac.currentTime+.05;[[[60,64,67],0,.25],[[60,64,67],.3,.12],[[60,64,67],.45,.12],[[65,69,72],.62,.4],[[67,71,74],1.05,.35],[[72,76,79,84],1.45,1.4]].forEach(([ms,d,l])=>ms.forEach(m=>{osc('sawtooth',mf(m),t+d,l,.06);osc('triangle',mf(m),t+d,l,.09)}));souffle(t+1.45,1.8,.3,'highpass',5500,0,.5)}}})();
