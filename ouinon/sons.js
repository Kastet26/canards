/* Ni oui ni non : tous les sons de l'écran, fabriqués à la volée (Web Audio, aucun fichier) : la machine à écrire, le buzzer,
   la bande qu'on rembobine, le tampon, le chronomètre, et un petit air de polar (contrebasse et balais) pour l'accueil et les bilans.
   Pendant un interrogatoire la musique se tait : le micro de l'invité doit entendre sa voix, pas l'écran.
   SONS.rejoue(x, fe) fait entendre un morceau de bande reçu d'un téléphone. */
const SONS=(()=>{
let ac=null,sortie=null,mus=null,bruit=null,musOn=false,mT=0,mPas=0,mMin=0;
function demarre(){if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();
  sortie=ac.createDynamicsCompressor();sortie.threshold.value=-16;sortie.ratio.value=4;sortie.attack.value=.004;sortie.release.value=.2;const g=ac.createGain();g.gain.value=.85;sortie.connect(g);g.connect(ac.destination);
  mus=ac.createGain();mus.gain.value=0;mus.connect(sortie);
  bruit=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  setInterval(joueMusique,60)}
const pret=()=>ac&&ac.state==='running';
/* une note : forme d'onde, fréquence (et glissé), attaque, durée, volume */
function note(f,t,d,{type='sine',vol=.2,vers=0,att=.005,dest=sortie,coupe=0,q=1}={}){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(vers)o.frequency.exponentialRampToValueAtTime(vers,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+d);
  let s=o;if(coupe){const F=ac.createBiquadFilter();F.type='lowpass';F.frequency.value=coupe;F.Q.value=q;o.connect(F);s=F}s.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.03)}
/* un souffle : bruit filtré */
function souffle(t,d,{vol=.2,type='bandpass',f=2000,vers=0,q=1,att=.002,dest=sortie}={}){const s=ac.createBufferSource(),F=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruit;s.loop=true;F.type=type;F.frequency.setValueAtTime(f,t);if(vers)F.frequency.exponentialRampToValueAtTime(vers,t+d);F.Q.value=q;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(F);F.connect(g);g.connect(dest);s.start(t,Math.random()*1.5);s.stop(t+d+.03)}
const J=f=>function(...a){if(pret())try{f(ac.currentTime+.01,...a)}catch(e){}};
const S={
  demarre,
  frappe:J(t=>{const v=.8+Math.random()*.4;souffle(t,.03,{vol:.16*v,f:2600+Math.random()*1400,q:1.4});note(150,t,.035,{vol:.12*v,vers:70})}),
  cloche:J(t=>{note(2637,t,.7,{vol:.1});note(5290,t,.4,{vol:.04})}),
  clac:J(t=>{souffle(t,.025,{vol:.3,f:1800,q:.8});souffle(t+.045,.03,{vol:.22,f:900,q:.8});note(90,t+.045,.06,{vol:.2,vers:50})}),
  etiquette:J(t=>{souffle(t,.05,{vol:.22,f:1300,q:2});note(240,t,.05,{vol:.12,vers:120,type:'triangle'})}),
  buzz:J(t=>{for(const[f,v]of[[98,.2],[147.5,.14],[196.4,.1]])note(f,t,.75,{type:'sawtooth',vol:v,att:.008,coupe:1500});note(49,t,.75,{type:'square',vol:.12,coupe:400});souffle(t,.08,{vol:.2,f:500})}),
  rembobine:J((t,d=1.1)=>{souffle(t,d,{vol:.13,f:500,vers:3600,q:3,att:.08});note(90,t,d,{type:'sawtooth',vol:.05,vers:520,att:.08,coupe:1800});souffle(t+d,.04,{vol:.25,f:1500});note(110,t+d,.07,{vol:.2,vers:60})}),
  tampon:J(t=>{note(95,t,.22,{vol:.5,vers:42});souffle(t,.09,{vol:.4,type:'lowpass',f:900});souffle(t+.012,.05,{vol:.12,f:3000})}),
  tic:J((t,fort)=>{note(fort?2300:1900,t,.02,{type:'square',vol:fort?.07:.035});souffle(t,.012,{vol:fort?.07:.035,f:5000,q:2})}),
  ok:J(t=>{note(1318,t,.14,{vol:.07});note(1976,t+.05,.16,{vol:.05})}),
  lent:J(t=>{note(233,t,.4,{type:'sawtooth',vol:.14,vers:110,coupe:900});note(116,t,.4,{type:'square',vol:.07,vers:55,coupe:500})}),
  jure:J(t=>{note(784,t,.12,{vol:.12,type:'triangle'});note(1175,t+.1,.25,{vol:.12,type:'triangle'})}),
  libre:J(t=>{[[294,0],[370,.11],[440,.22],[587,.33],[740,.5]].forEach(([f,d],i)=>{note(f,t+d,i>2?.6:.16,{type:'sawtooth',vol:.11,coupe:2400,att:.012});note(f*2,t+d,i>2?.5:.14,{vol:.04})})}),
  coupable:J(t=>{[[196,0,.2],[196,.24,.2],[155.6,.48,1.1]].forEach(([f,d,l])=>{note(f,t+d,l,{type:'sawtooth',vol:.16,coupe:1100,att:.012});note(f/2,t+d,l,{type:'square',vol:.08,coupe:500})})}),
  acquitte:J(t=>{note(523,t,.14,{vol:.12,type:'triangle'});note(659,t+.12,.14,{vol:.12,type:'triangle'});note(784,t+.24,.3,{vol:.12,type:'triangle'})}),
  entree:J(t=>note(520,t,.1,{vol:.14,vers:800})),
  pop:J(t=>note(880,t,.06,{vol:.1,vers:1100})),
  top:J(t=>{note(660,t,.09,{vol:.12,type:'triangle'});note(990,t+.09,.16,{vol:.12,type:'triangle'})}),
  podium:J(t=>{[[294,0],[349,.14],[440,.28],[587,.42]].forEach(([f,d])=>note(f,t+d,.2,{type:'sawtooth',vol:.1,coupe:2200,att:.012}));for(const f of[294,440,587,698])note(f,t+.62,1.4,{type:'sawtooth',vol:.07,coupe:2000,att:.02})}),
  /* la musique : vrai pour la jouer, faux pour la couper (en fondu) */
  musique(on,vol=.5){musOn=!!on;if(!ac)return;const t=ac.currentTime;mus.gain.cancelScheduledValues(t);mus.gain.setTargetAtTime(on?vol:0,t,on?.5:.18);if(on&&mT<t)mT=t+.1},
  /* un morceau de bande venu d'un téléphone : échantillons de -1 à 1, fréquence d'échantillonnage. Rend {duree, arrete()} */
  rejoue(x,fe,{vitesse=1,vol=1}={}){if(!pret()||!x||!x.length)return null;try{
      /* Le volume se règle sur les passages forts (des tranches de 120 ms), pas sur la crête : un claquement ne doit pas faire baisser
         toute la réponse. On prend la troisième tranche la plus forte, ce qui écarte un bruit sec isolé, et on ne compte pas la toute fin,
         où le buzzer de l'écran s'entend dans le micro. Une voix faible est remontée jusqu'à 40 fois ; la voix n'est jamais transformée,
         seulement mise au bon niveau. */
      const F=Math.max(8,Math.round(fe*.12)),nU=Math.max(Math.min(x.length,F),x.length-Math.round(fe*.45)),W=[];
      for(let i=0;i+F<=nU;i+=F>>1){let q=0;for(let j=i;j<i+F;j+=2)q+=x[j]*x[j];W.push(Math.sqrt(q/(F/2)))}
      W.sort((a,b)=>b-a);const fort=W.length?W[Math.min(2,W.length-1)]:0;
      const gain=fort<.0015?6:Math.min(40,.2/fort),y=new Float32Array(x.length);
      /* ce qui dépasse (un claquement, le buzzer) est arrondi en douceur au lieu de saturer */
      for(let i=0;i<x.length;i++){const v=x[i]*gain,a=v<0?-v:v;y[i]=a<.7?v:(v<0?-1:1)*(.7+.3*Math.tanh((a-.7)/.3))}
      const b=ac.createBuffer(1,y.length,fe);b.getChannelData(0).set(y);const s=ac.createBufferSource(),h=ac.createBiquadFilter(),l=ac.createBiquadFilter(),g=ac.createGain(),c=ac.createDynamicsCompressor();
      s.buffer=b;s.playbackRate.value=vitesse;h.type='highpass';h.frequency.value=130;l.type='lowpass';l.frequency.value=6200;g.gain.value=vol;c.threshold.value=-10;c.ratio.value=6;
      s.connect(h);h.connect(l);l.connect(g);g.connect(c);c.connect(ac.destination);const t=ac.currentTime+.03,d=x.length/fe/vitesse;s.start(t);
      /* le souffle de la bande */souffle(t,d,{vol:.012,type:'highpass',f:3000,att:.05});
      return{duree:d,arrete(){try{s.stop()}catch(e){}}}}catch(e){return null}},
  get actif(){return pret()}};
/* ---------- l'air de polar : douze mesures de blues mineur en ré, contrebasse qui marche, cymbale aux balais, accords de vibraphone ---------- */
const BPM=100,NOIRE=60/BPM,RE=73.42,demi=n=>RE*Math.pow(2,n/12);
const BASSE=[[0,3,5,6],[7,10,9,7],[0,2,3,5],[7,5,3,4],[5,8,10,11],[12,10,8,6],[7,5,3,2],[0,3,7,8],[7,11,14,13],[5,8,10,8],[0,3,5,7],[7,5,2,1]];
const ACCORDS={0:[17,21,24,28],4:[22,26,29,33],6:[17,21,24,28],8:[19,25,28,31],9:[22,26,29],10:[17,21,24,28],11:[19,25,28]};
function joueMusique(){if(!pret()||!musOn)return;const t=ac.currentTime;if(mT<t-.3){mT=t+.05}
  while(mT<t+.25){const mes=Math.floor(mPas/4)%12,tp=mPas%4,n=BASSE[mes][tp],T=mT;
    /* contrebasse */note(demi(n),T,.42,{type:'triangle',vol:.3,dest:mus,coupe:520,att:.012});note(demi(n)*2,T,.12,{type:'sine',vol:.05,dest:mus});
    /* cymbale : chaque temps, et la croche traînante avant les temps pairs */souffle(T,.16,{vol:.045,type:'highpass',f:7000,dest:mus});if(tp%2===1)souffle(T+NOIRE*.66,.09,{vol:.03,type:'highpass',f:7500,dest:mus});
    /* charleston au pied sur 2 et 4 */if(tp%2===1)souffle(T,.035,{vol:.05,f:5200,q:3,dest:mus});
    /* accord de vibraphone, sur la levée du deuxième temps */if(tp===1&&ACCORDS[mes]&&(mes%2===0||mes>=8))for(const k of ACCORDS[mes])note(demi(k)*2,T+NOIRE*.66,1.5,{vol:.035,dest:mus,att:.01});
    mPas++;mT+=NOIRE}}
return S})();
