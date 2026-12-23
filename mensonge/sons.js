/* Le détecteur de mensonges : tous les sons sont fabriqués ici (Web Audio), rien à télécharger, pas de voix.
   Musique feutrée pendant l'accueil, la préparation et les résultats ; silence quand quelqu'un raconte : on n'entend plus que
   le ronron de la machine, les plumes sur le papier et le cœur. */
const SONS=(()=>{
let ac=null,sortie=null,bruit=null,jeu=null,ron=null,grat=null;
const t=()=>ac.currentTime,pret=()=>ac&&ac.state==='running';
function ouvre(){if(ac){ac.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;sortie=ac.createGain();sortie.gain.value=.9;sortie.connect(comp);comp.connect(ac.destination);
  bruit=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  /* le ronron du transformateur et le grattement des plumes tournent en continu, réglés par regle() */
  ron=ac.createGain();ron.gain.value=0;for(const[f,v]of[[50,.5],[100,.28],[150,.1]]){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;g.gain.value=v;o.connect(g);g.connect(ron);o.start()}ron.connect(sortie);
  grat=ac.createGain();grat.gain.value=0;const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=bruit;s.loop=true;f.type='bandpass';f.frequency.value=3400;f.Q.value=2.2;s.connect(f);f.connect(grat);grat.connect(sortie);s.start()}
function note(type,f0,f1,d,vol,quand=0,att=.005){if(!pret())return;const o=ac.createOscillator(),g=ac.createGain(),T=t()+quand;o.type=type;o.frequency.setValueAtTime(f0,T);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+att);g.gain.exponentialRampToValueAtTime(.0006,T+d);o.connect(g);g.connect(sortie);o.start(T);o.stop(T+d+.05)}
function souffle(f0,f1,d,vol,quand=0,q=1,type='lowpass'){if(!pret())return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),T=t()+quand;s.buffer=bruit;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,T);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+.01);g.gain.exponentialRampToValueAtTime(.0006,T+d);s.connect(f);f.connect(g);g.connect(sortie);s.start(T,Math.random());s.stop(T+d+.05)}
/* musique : contrebasse, balais et vibraphone, en do mineur, à pas de loup */
const DO=65.41,D=n=>DO*Math.pow(2,n/12),BASSE=[[0,null,7,null],[0,null,10,8],[5,null,0,null],[7,null,2,-1],[8,null,3,null],[7,null,5,3],[2,null,8,null],[7,5,2,-1]],CHANT=[[0,1.5,27],[0,2.5,24],[1,1,22],[2,.5,24],[2,2.5,29],[3,1,26],[4,1.5,27],[4,3,31],[5,1,29],[6,.5,26],[6,2.5,24],[7,1,23]];
function musique(on){if(!ac)return;if(!on){if(jeu){clearInterval(jeu.h);jeu=null}return}if(jeu)return;
  jeu={pas:0,q:t()+.1,h:setInterval(()=>{if(!jeu||!pret())return;if(jeu.q<t()-.5)jeu.q=t()+.05;while(jeu.q<t()+.35){const d=60/84,m=(jeu.pas>>2)%8,b=jeu.pas&3,q=jeu.q-t(),n=BASSE[m][b];
    if(n!==null){note('triangle',D(n)*1.015,D(n),.75,.24,q,.014);note('sine',D(n)*2,D(n)*2,.2,.07,q)}
    souffle(5600,3800,b&1?.15:.32,b&1?.045:.02,q,.8,'bandpass');souffle(6500,5200,.05,.018,q+d*.66,1,'bandpass');
    if((jeu.pas>>5)%2===0)for(const[mm,bb,nn]of CHANT)if(mm===m&&Math.floor(bb)===b){const f=D(nn),r=q+(bb%1)*d;note('sine',f,f,1.6,.055,r,.006);note('sine',f*4,f*4,.3,.013,r)}
    jeu.pas++;jeu.q+=d}},90)}}
return{ouvre,musique,get ac(){return ac},
  /* r = ronron, g = plumes, de 0 à 1 */
  regle(r,g){if(!ac)return;ron.gain.setTargetAtTime(r*.05,t(),.2);grat.gain.setTargetAtTime(g*.05,t(),.06)},
  coeur(v){note('sine',72,42,.2,.55*v,0,.008);note('sine',58,38,.24,.42*v,.17,.008)},
  entree(){[523,659,784].forEach((f,i)=>note('triangle',f,f,.35,.11,i*.07));souffle(2600,1200,.03,.12,.22,3,'bandpass')},
  tic(){note('triangle',1180,1180,.07,.12)},
  touche(){souffle(2800,1300,.03,.16,0,3,'bandpass');note('triangle',620,480,.05,.08)},
  tampon(){note('sine',150,55,.22,.6);souffle(1500,250,.12,.35)},
  appel(){[98,147,196,233].forEach((f,i)=>note('sawtooth',f,f,1.7,.05,i*.02,.03));note('sine',49,49,1.8,.35,0,.02);for(let i=0;i<9;i++)souffle(2500,1300,.025,.1,.6+i*.08+Math.random()*.03,4,'bandpass')},
  /* un interrupteur, et la machine se met à ronfler */
  marche(){souffle(3500,900,.04,.4,0,1.4,'bandpass');note('sine',60,120,.7,.16,.03,.2)},
  question(){note('sine',988,988,.5,.1);note('sine',740,740,.7,.1,.16)},
  doute(oui){oui?(note('triangle',660,880,.13,.06)):(note('square',196,165,.14,.035))},
  perdu(){for(let i=0;i<3;i++)note('square',1480,1480,.06,.035,i*.11)},
  /* le verdict : la machine perd la tête, puis le silence, puis la réponse */
  folie(d){for(let i=0,q=0;q<d;i++){const p=q/d;souffle(1800+1600*Math.random(),900,.03,.08+.14*p,q,3,'bandpass');if(i%3===0)note('square',220+rnd(900)*p,180,.05,.02+.02*p,q);q+=.17-.115*p}note('sawtooth',55,165,d,.07,0,d*.8);note('sawtooth',55.6,166.5,d,.06,0,d*.8);function rnd(a){return Math.random()*a}},
  vrai(){[262,330,392,523,659].forEach((f,i)=>{note('triangle',f,f,1.5-i*.1,.14,i*.05);note('sine',f*2,f*2,1.1,.05,i*.05)});note('sine',1319,1319,1.8,.08,.3);note('sine',65,65,.8,.4)},
  faux(){[110,116.5,155.6,220].forEach(f=>note('sawtooth',f,f*.985,1.5,.1));note('sine',62,34,.8,.6);souffle(5200,900,1.1,.3);for(let i=0;i<5;i++)note('square',i&1?466:622,i&1?466:622,.26,.045,.5+i*.27,.015)},
  gain(){[784,988,1319].forEach((f,i)=>note('sine',f,f,.4,.08,i*.07))},
  machine(n=14){for(let i=0;i<n;i++)souffle(2500,1200,.025,.1,i*.055+Math.random()*.02,4,'bandpass');note('sine',1760,1760,.5,.06,n*.055+.05)},
  fanfare(){[392,392,523,659,784,659,784,1047].forEach((f,i)=>{const q=[0,.14,.28,.42,.56,.74,.86,1][i];note('triangle',f,f,i===7?1.3:.22,.16,q);note('sine',f/2,f/2,i===7?1.3:.2,.09,q)})},
  trombone(){[311,294,277,262].forEach((f,i)=>note('sawtooth',f,f*(i===3?.92:.98),i===3?.9:.3,.06,i*.32,.03))}
}})();
