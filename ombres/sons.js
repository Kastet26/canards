/* Ombres chinoises : la musique et les bruitages, tous calculés (aucun fichier son, aucune voix).
   Une cithare pincée sur la gamme à cinq notes, et les percussions du théâtre : bloc de bois, petit gong qui monte,
   grand gong qui descend, tambour, cymbales. SON.init() au premier clic ; SON.regle({musique, sons}). */
'use strict';
const SON=(()=>{
  let ac=null,maitre,mus,brt,rev,horloge=0,muet=false;const cordes={},etat={musique:1,sons:1,joue:false,prochain:0,mes:0};
  const GAMME=[146.83,164.81,185,220,246.94,293.66,329.63,369.99,440,493.88,587.33,659.26,739.99,880,987.77];
  function init(){if(ac){if(ac.state==='suspended')ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    try{ac=new A()}catch(e){ac=null;return}
    maitre=ac.createGain();maitre.gain.value=.9;const cp=ac.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;maitre.connect(cp);cp.connect(ac.destination);
    mus=ac.createGain();brt=ac.createGain();mus.connect(maitre);brt.connect(maitre);
    rev=ac.createConvolver();{const n=Math.floor(ac.sampleRate*2.4),b=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)*(i<400?i/400:1)}rev.buffer=b}
    const rg=ac.createGain();rg.gain.value=.3;rev.connect(rg);rg.connect(maitre);regle(etat)}
  function regle(o){etat.musique=o.musique?1:0;etat.sons=o.sons?1:0;if(!ac)return;mus.gain.setTargetAtTime(etat.musique?.85:0,ac.currentTime,.05);brt.gain.setTargetAtTime(etat.sons?.95:0,ac.currentTime,.05)}
  const ok=()=>ac&&ac.state==='running'&&!muet&&etat.sons;
  const bruit=d=>{const n=Math.floor(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;return s};
  /* une enveloppe : attaque, puis extinction */
  function env(v,t,att,dur,dest,echo){const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+att);g.gain.exponentialRampToValueAtTime(.0001,t+att+dur);g.connect(dest||brt);if(echo){const e=ac.createGain();e.gain.value=echo;g.connect(e);e.connect(rev)}return g}
  function ton(f,t,dur,v,o={}){const s=ac.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.vers)s.frequency.exponentialRampToValueAtTime(o.vers,t+(o.glisse||dur));s.connect(env(v,t,o.att||.004,dur,o.dest,o.echo));s.start(t);s.stop(t+(o.att||.004)+dur+.05)}
  function souffleBruit(t,dur,v,f0,f1,q,o={}){const s=bruit(dur+.1),bp=ac.createBiquadFilter();bp.type=o.type||'bandpass';bp.frequency.setValueAtTime(f0,t);if(f1)bp.frequency.exponentialRampToValueAtTime(f1,t+dur);bp.Q.value=q||1;s.connect(bp);bp.connect(env(v,t,o.att||.005,dur,o.dest,o.echo));s.start(t);s.stop(t+dur+.1)}
  /* corde pincée (Karplus-Strong), calculée une fois par note */
  function corde(f){const cle=Math.round(f*10);if(cordes[cle])return cordes[cle];const sr=ac.sampleRate,n=Math.floor(sr*2.6),b=ac.createBuffer(1,n,sr),x=b.getChannelData(0),N=Math.max(2,Math.round(sr/f)),l=new Float32Array(N);
    let p=0;for(let i=0;i<N;i++){const r=Math.random()*2-1;p=p*.55+r*.45;l[i]=p}let k=0,prec=0;const am=f>400?.9935:.9965;
    for(let i=0;i<n;i++){const v=l[k];x[i]=v;const m=(v+prec)*.5*am;prec=v;l[k]=m;k=(k+1)%N}return cordes[cle]=b}
  function pince(f,t,v,dest){const s=ac.createBufferSource();s.buffer=corde(f);const g=ac.createGain();g.gain.setValueAtTime(v,t);g.gain.setTargetAtTime(0,t+1.6,.4);s.connect(g);g.connect(dest||mus);const e=ac.createGain();e.gain.value=.35;g.connect(e);e.connect(rev);s.start(t);s.stop(t+2.6)}

  /* ----- les percussions ----- */
  const B={
    bois(v=1,f=1040){if(!ok())return;const t=ac.currentTime;ton(f,t,.07,.5*v);ton(f*1.52,t,.045,.28*v);souffleBruit(t,.012,.25*v,3200,0,1,{type:'highpass'})},
    tic(){B.bois(.8,1560)},
    tambour(v=1){if(!ok())return;const t=ac.currentTime;ton(118,t,.34,.9*v,{vers:58,glisse:.16,echo:.25});souffleBruit(t,.07,.4*v,380,0,.8,{type:'lowpass'})},
    petitGong(v=1){if(!ok())return;const t=ac.currentTime;for(const[k,a,d]of[[1,.34,.9],[2.42,.14,.6],[3.9,.07,.4]])ton(540*k,t,d,a*v,{vers:668*k,glisse:.22,echo:.4});souffleBruit(t,.05,.16*v,2600,0,1.5)},
    gong(v=1){if(!ok())return;const t=ac.currentTime,f=88;
      for(const[k,a,att,d]of[[1,.5,.012,5.5],[1.48,.3,.03,4.6],[2.02,.24,.06,4],[2.74,.2,.16,3.4],[3.31,.15,.3,3],[4.07,.12,.42,2.6],[5.2,.08,.55,2.2],[6.13,.06,.6,2]])ton(f*k,t,d,a*v,{att,vers:f*k*.972,glisse:1.6,echo:.5});
      souffleBruit(t,1.3,.3*v,900,300,.6,{echo:.5});ton(52,t,.5,.6*v,{vers:40})},
    cymbales(v=1){if(!ok())return;const t=ac.currentTime;souffleBruit(t,.6,.5*v,5200,0,.7,{echo:.4});for(const f of[3120,4170,5310,6890])ton(f,t,.42,.07*v,{type:'square',echo:.3})},
    souffle(v=1){if(!ok())return;souffleBruit(ac.currentTime,.42,1.1*v,900,180,1.2,{att:.05,echo:.2})},
    gonfle(){if(!ok())return;{const t=ac.currentTime;souffleBruit(t,.9,1,260,1400,1.6,{att:.2});ton(160,t,.8,.12,{vers:480,type:'triangle',att:.1})}},
    degonfle(){if(!ok())return;const t=ac.currentTime;souffleBruit(t,1,.7,1800,300,2,{att:.03});ton(520,t,.8,.14,{vers:150,type:'triangle'})},
    coasse(){if(!ok())return;const t=ac.currentTime;for(const d of[0,.17]){ton(150,t+d,.11,.3,{type:'sawtooth',vers:210,glisse:.08});ton(300,t+d,.09,.1,{type:'square',vers:420,glisse:.08})}},
    bond(){if(!ok())return;ton(250,ac.currentTime,.3,.26,{vers:760,glisse:.26,type:'triangle'})},
    glisse(){if(!ok())return;souffleBruit(ac.currentTime,.3,.5,1500,2600,1,{att:.08})},
    carillon(){if(!ok())return;const t=ac.currentTime;[9,11,12,14].forEach((n,i)=>pince(GAMME[n],t+i*.07,.3,brt))},
    arpege(){if(!ok())return;const t=ac.currentTime;[5,7,8,10,12].forEach((n,i)=>pince(GAMME[n],t+i*.09,.34,brt))},
    applaudit(d=4){if(!ok())return;const t=ac.currentTime;for(let i=0;i<d*46;i++){const x=Math.random()*d,v=.55*Math.sin(Math.PI*Math.min(1,x/d)**.6);souffleBruit(t+x,.014,v,1100+Math.random()*1500,0,1.4,{att:.002})}},
    petard(v=1){if(!ok())return;const t=ac.currentTime;souffleBruit(t,.05,.5*v,2400,600,.7,{att:.001,echo:.3});ton(160,t,.07,.3*v,{vers:70})}};
  /* accéléré (touche →) : pas de bruitages en rafale */
  B.muet=v=>{muet=!!v};

  /* ----- la musique : une cithare qui se promène sur cinq notes, mesure après mesure ----- */
  const RYTHMES=[[1,.5,.5,1,1],[.5,.5,1,.5,.5,1],[1.5,.5,2],[1,1,2],[.5,.5,.5,.5,2],[2,1,1]];let pos=7;
  function mesure(t0){const tps=.84,R=RYTHMES[Math.floor(Math.random()*RYTHMES.length)];let t=t0;
    pince(GAMME[[0,3,0,4,2][etat.mes%5]],t0,.26);if(etat.mes%2===0)pince(GAMME[[0,3,0,4,2][etat.mes%5]]*1.5,t0+tps*2,.14);
    for(const d of R){pos=borne(pos+[-2,-1,-1,1,1,2,0][Math.floor(Math.random()*7)],5,13);pince(GAMME[pos],t,.2+Math.random()*.1);t+=d*tps}
    if(etat.mes%4===3){const dep=borne(pos-2,3,10);for(let i=0;i<5;i++)pince(GAMME[dep+i],t0+tps*3.4+i*.055,.12)} // une petite cascade en fin de phrase
    etat.mes++;return t0+4*tps}
  function programme(){if(!ac||!etat.joue)return;if(ac.state==='running')while(etat.prochain<ac.currentTime+.6)etat.prochain=mesure(Math.max(etat.prochain,ac.currentTime+.05))}
  B.musique=v=>{etat.joue=!!v;clearInterval(horloge);if(v&&ac){etat.prochain=ac.currentTime+.3;horloge=setInterval(programme,180);programme()}};
  B.init=init;B.regle=regle;return B})();
