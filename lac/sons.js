/* La disparue du lac : les sons de l'écran, fabriqués par le navigateur (aucun fichier). Une nuit au bord d'un lac : grillons, clapotis,
   une nappe grave pendant l'enquête, des fusées pour le feu d'artifice, une sonnerie de téléphone pour la fin. */
const SONS=(()=>{
  let ac=null,sortie=null,nappe=null,sonne=null;
  const t=()=>ac.currentTime;
  function bruit(d){const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*d),ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;return s}
  function note(f,d,v=.2,type='sine',quand=0,vers=null){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),T=t()+quand;o.type=type;o.frequency.setValueAtTime(f,T);if(vers)o.frequency.exponentialRampToValueAtTime(vers,T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.012);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g).connect(sortie);o.start(T);o.stop(T+d+.05)}
  function souffle(d,f,v,quand=0,q=1,type='lowpass'){if(!ac)return;const s=bruit(d),fi=ac.createBiquadFilter(),g=ac.createGain(),T=t()+quand;fi.type=type;fi.frequency.value=f;fi.Q.value=q;g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(fi).connect(g).connect(sortie);s.start(T)}
  function ambiance(){
    /* les grillons : trois stridulations en boucle */
    for(const[f,per,v]of[[4300,.47,.012],[4750,.61,.009],[3950,.83,.008]]){const o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.frequency.value=f;l.type='square';l.frequency.value=1/per*3;lg.gain.value=v;g.gain.value=0;l.connect(lg).connect(g.gain);
      const p=ac.createOscillator(),pg=ac.createGain(),g2=ac.createGain();p.type='square';p.frequency.value=1/per;pg.gain.value=.5;g2.gain.value=.5;p.connect(pg).connect(g2.gain);o.connect(g).connect(g2).connect(sortie);o.start();l.start();p.start()}
    /* le clapotis : un souffle grave qui respire */
    const s=bruit(4);s.loop=true;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;const g=ac.createGain();g.gain.value=.05;const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=.13;lg.gain.value=.035;l.connect(lg).connect(g.gain);s.connect(f).connect(g).connect(sortie);s.start();l.start()}
  return{
    ouvre(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();sortie=ac.createGain();sortie.gain.value=.9;sortie.connect(ac.destination);ambiance()}catch(e){ac=null}},
    arrive(){note(660,.18,.12);note(990,.3,.1,'sine',.09)},
    pose(){souffle(.12,1800,.18);note(140,.12,.12,'triangle')},
    machine(){souffle(.05,3200,.2,0,2,'bandpass')},
    chapitre(){note(98,2.2,.22,'triangle');note(147,2.2,.14,'sine',.02);note(392,1.6,.06,'sine',.5);souffle(.5,900,.1)},
    tic(){note(1200,.05,.07,'square')},
    juste(){[523,659,784,1047].forEach((f,i)=>note(f,.7,.14,'sine',i*.11))},
    faux(){note(110,.7,.25,'sawtooth',0,62);souffle(.3,300,.2)},
    indice(){note(880,.5,.08);note(1320,.7,.06,'sine',.12)},
    fusee(v=1){if(!ac)return;note(500,.7,.05*v,'sine',0,1500);souffle(1.3,240,.5*v,.7,.7);for(let i=0;i<9;i++)souffle(.07,4200,.06*v,.9+Math.random()*.9,3,'bandpass')},
    nappe(on){if(!ac)return;if(on&&!nappe){const g=ac.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(.055,t()+4);g.connect(sortie);const O=[73.4,110,146.8,174.6].map((f,i)=>{const o=ac.createOscillator();o.type=i<2?'triangle':'sine';o.frequency.value=f;o.detune.value=(i%2?7:-6);o.connect(g);o.start();return o});nappe={g,O}}
      else if(!on&&nappe){const n=nappe;nappe=null;n.g.gain.linearRampToValueAtTime(0,t()+2);setTimeout(()=>n.O.forEach(o=>o.stop()),2300)}},
    suspense(){if(!ac)return;for(let i=0;i<12;i++)note(55,.5,.16+i*.012,'triangle',i*.48);note(220,6,.05,'sawtooth',0,233)},
    revele(){note(73,2.6,.3,'triangle');note(110,2.6,.2,'sawtooth',.03);[294,370,440].forEach((f,i)=>note(f,2.2,.09,'sine',.05+i*.04));souffle(1.2,500,.25)},
    sonnerie(on){if(!ac)return;clearInterval(sonne);sonne=null;if(!on)return;const dring=()=>{for(let k=0;k<2;k++)for(let i=0;i<10;i++){note(1318,.045,.13,'square',k*.6+i*.05);note(1568,.045,.1,'square',k*.6+i*.05+.025)}};dring();sonne=setInterval(dring,2600)},
    get pret(){return!!ac}}})();
