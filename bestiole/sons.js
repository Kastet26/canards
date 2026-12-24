/* La voix de la bestiole, fabriquée sur place (aucun fichier, aucune voix de synthèse) : petits cris, ronron, mâchouillis.
   Le son ne part qu'après un premier toucher sur l'écran (règle des navigateurs) et se coupe quand la page est cachée. */
const SON=(()=>{
let ctx=null,sortie=null,actif=true,cache=false,bruitBuf=null;
function pret(){if(!actif||cache)return false;if(!ctx){try{ctx=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return false}sortie=ctx.createGain();sortie.gain.value=.5;const c=ctx.createDynamicsCompressor();sortie.connect(c);c.connect(ctx.destination);
    bruitBuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=bruitBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx.state==='running'}
for(const e of['pointerdown','keydown','touchend'])addEventListener(e,()=>pret(),{passive:true});
/* un petit cri : la hauteur glisse de f0 à f1, avec un vibrato, à travers une « bouche » (filtre) */
function cri(f0,f1,d,o={}){const t=ctx.currentTime+(o.a||0),os=ctx.createOscillator(),g=ctx.createGain(),f=ctx.createBiquadFilter();os.type=o.onde||'triangle';
  os.frequency.setValueAtTime(f0,t);os.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);
  if(o.vib){const l=ctx.createOscillator(),lg=ctx.createGain();l.frequency.value=o.vib;lg.gain.value=f0*.05;l.connect(lg);lg.connect(os.frequency);l.start(t);l.stop(t+d)}
  f.type='bandpass';f.frequency.setValueAtTime(o.bouche||1400,t);f.frequency.linearRampToValueAtTime((o.bouche||1400)*(o.ouvre||1.4),t+d*.5);f.Q.value=1.2;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v||.5,t+Math.min(.03,d*.3));g.gain.exponentialRampToValueAtTime(.001,t+d);
  os.connect(f);f.connect(g);g.connect(sortie);os.start(t);os.stop(t+d+.02)}
function souffle(d,o={}){const t=ctx.currentTime+(o.a||0),s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();s.buffer=bruitBuf;s.loop=true;f.type=o.type||'bandpass';f.frequency.value=o.f||900;f.Q.value=o.q||.8;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v||.3,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(sortie);s.start(t);s.stop(t+d+.02);return{g,f,t}}
const S={
  coucou(){cri(520,880,.16,{vib:18});cri(700,1150,.22,{a:.2,vib:14})},
  hop(){cri(480,900,.14)},
  miam(){for(let i=0;i<5;i++)souffle(.09,{a:i*.26,f:500+i*40,v:.28,q:1.5});cri(600,760,.12,{a:1.45,v:.3})},
  adore(){cri(600,1300,.22,{vib:20});cri(900,1500,.3,{a:.26,vib:16});cri(1100,1700,.35,{a:.6,vib:12})},
  beurk(){cri(420,180,.5,{onde:'sawtooth',bouche:700,v:.35,vib:30});souffle(.25,{a:.5,f:1800,v:.2})},
  feu(){cri(500,1900,.5,{vib:40,v:.5});const s=souffle(1.8,{a:.5,f:500,q:.4,v:.5,type:'lowpass'});s.f.frequency.linearRampToValueAtTime(2400,s.t+1.2)},
  plein(){cri(380,300,.25,{bouche:800,v:.35});cri(300,240,.3,{a:.3,bouche:700,v:.35})},
  ronron(){const t=ctx.currentTime,s=souffle(1.3,{f:160,q:.6,v:.55,type:'lowpass'}),l=ctx.createOscillator(),lg=ctx.createGain();l.type='sawtooth';l.frequency.value=24;lg.gain.value=.4;l.connect(lg);lg.connect(s.g.gain);l.start(t);l.stop(t+1.35)},
  rire(){for(let i=0;i<5;i++)cri(900-i*40,1200-i*50,.08,{a:i*.11,v:.35})},
  pleur(){cri(700,380,.6,{vib:9,v:.3,bouche:900});cri(600,330,.7,{a:.75,vib:9,v:.25,bouche:900})},
  soupir(){const s=souffle(1.1,{f:700,q:.5,v:.14});s.f.frequency.linearRampToValueAtTime(300,s.t+1)},
  gargouille(){const t=ctx.currentTime,os=ctx.createOscillator(),g=ctx.createGain();os.type='sawtooth';os.frequency.setValueAtTime(70,t);for(let i=1;i<7;i++)os.frequency.linearRampToValueAtTime(50+Math.random()*70,t+i*.16);const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=260;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.1);g.gain.linearRampToValueAtTime(0,t+1.1);os.connect(f);f.connect(g);g.connect(sortie);os.start(t);os.stop(t+1.15)},
  baille(){cri(300,520,.5,{bouche:700,ouvre:2,v:.3});cri(520,240,.8,{a:.5,bouche:1200,ouvre:.5,v:.3})},
  bravo(){[523,659,784,1047,1319].forEach((f,i)=>cri(f,f*1.01,.3,{a:i*.09,onde:'sine',bouche:f,v:.35}));cri(800,1500,.3,{a:.55,vib:18})},
  cadeau(){[523,659,784,1047,784,1047,1319,1568].forEach((f,i)=>cri(f,f,.35,{a:i*.11,onde:'sine',bouche:f,v:.35}))},
  malice(){for(let i=0;i<4;i++)cri(500+i*90,430+i*90,.1,{a:i*.13,onde:'square',bouche:1000,v:.16})},
  pop(){cri(300,900,.07,{v:.3})}};
return{joue(n){if(S[n]&&pret())try{S[n]()}catch(e){}},set actif(v){actif=!!v},get actif(){return actif},cache(v){cache=!!v;if(ctx&&v)ctx.suspend().catch(()=>{});}};
})();
