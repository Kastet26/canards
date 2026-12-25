/* Le karaoké des bruitages : le son de l'écran. Pendant la prise, l'écran se tait (sinon les micros des téléphones l'enregistreraient).
   Tout se joue à la projection : les extraits de chaque téléphone sont nettoyés, mis au même niveau puis rejoués au bon instant du
   film, par-dessus une ambiance légère fabriquée ici. Les voix ne sont pas transformées : on doit comprendre chaque mot.
   Réglages à retoucher après essai : CIBLE (force visée des voix), GAIN_MAX (ce qu'on ose amplifier un micro faible),
   ECART (ce qu'un extrait calme peut gagner par rapport à l'extrait le plus fort du même joueur). */
const SON=(()=>{
const CIBLE=.24,GAIN_MAX=40,ECART=5,SILENCE=.0006,NIVEAU=CIBLE;
let ctx=null,sortie=null,comp=null;
function ouvre(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});
    comp=ctx.createDynamicsCompressor();comp.threshold.value=-9;comp.knee.value=6;comp.ratio.value=6;comp.attack.value=.003;comp.release.value=.2;
    sortie=ctx.createGain();sortie.gain.value=1;comp.connect(sortie);sortie.connect(ctx.destination)}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});return ctx}
const marche=()=>!!ctx&&ctx.state==='running';
const bruitBlanc=(d,f=1)=>{const b=ctx.createBuffer(1,Math.max(1,ctx.sampleRate*d|0),ctx.sampleRate),x=b.getChannelData(0);let v=0;for(let i=0;i<x.length;i++){const w=Math.random()*2-1;v=f>=1?w:v+(w-v)*f;x[i]=f>=1?w:v*3}return b};
/* ---------- petits sons de l'interface (jamais pendant une prise) ---------- */
function note(f,t,d,v=.2,type='sine',f2){if(!marche())return;const o=ctx.createOscillator(),g=ctx.createGain(),T=ctx.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,T);if(f2)o.frequency.exponentialRampToValueAtTime(f2,T+d);
  g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.012);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g);g.connect(comp);o.start(T);o.stop(T+d+.05)}
function souffle(t,d,v,f,q=1,type='bandpass'){if(!marche())return;const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain(),T=ctx.currentTime+t;s.buffer=bruitBlanc(d+.05);fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(fl);fl.connect(g);g.connect(comp);s.start(T)}
const UI={
  entree(){note(660,0,.12,.14,'triangle');note(990,.09,.2,.14,'triangle')},
  touche(){note(520,0,.07,.1,'triangle')},
  pret(){note(784,0,.1,.1,'sine')},
  affiche(){[392,494,587,784].forEach((f,i)=>note(f,i*.09,.5,.12,'triangle'));souffle(0,.6,.05,3000,.5,'highpass')},
  bip(){note(880,0,.11,.16,'square')},
  clap(){souffle(0,.09,.6,1800,.7);souffle(.002,.03,.5,5200,1);note(190,0,.07,.3,'triangle',90)},
  coupe(){note(523,0,.14,.14,'triangle');note(392,.13,.3,.14,'triangle')},
  bobine(){for(let i=0;i<14;i++)souffle(i*.055,.02,.07,2400,3)},
  coeur(){note(880,0,.09,.08,'sine');note(1320,.07,.16,.08,'sine')},
  bravo(){[523,659,784,1047,1319].forEach((f,i)=>note(f,i*.1,.7,.13,'triangle'));for(let i=0;i<26;i++)souffle(.3+Math.random()*1.6,.05,.12,1500+Math.random()*2500,.8)},
  palme(){[392,523,659,784,659,784,1047].forEach((f,i)=>note(f,i*.16,.6,.15,'triangle'));[196,262].forEach((f,i)=>note(f,i*.5,1.2,.12,'sawtooth'))}};

/* ---------- traitement d'un extrait (tableaux simples, hors du fil audio) ---------- */
/* extrait brut (Float32 de -1 à 1) -> extrait prêt pour la projection : {x, fe, r: force 50 fois par seconde, niveau}.
   On coupe le grave inutile, on mesure le niveau, on baisse un peu ce qui traîne entre les sons (les voisins, captés de loin) et on
   fond les bords. Le niveau est celui du passage le plus fort sur 120 ms : un claquement bref (un souffle dans le micro, un
   téléphone qu'on cogne) ne décide pas du volume de toute la réplique. Rien n'est jeté, sauf un extrait vraiment vide :
   une réplique chuchotée ou un micro faible seront montés à la projection. */
function traite(x,fe){const n=x.length,y=new Float32Array(n),a=Math.exp(-2*Math.PI*110/fe);let px=0,py=0;
  for(let i=0;i<n;i++){py=a*(py+x[i]-px);px=x[i];y[i]=py}
  const pas=fe/50,m=Math.ceil(n/pas),r=new Float32Array(m);for(let k=0;k<m;k++){let s=0,c=0;for(let i=k*pas|0,f=Math.min(n,(k+1)*pas|0);i<f;i++){s+=y[i]*y[i];c++}r[k]=Math.sqrt(s/Math.max(1,c))}
  let niveau=0;for(let k=0;k<m;k++){let s=0;for(let j=k;j<Math.min(m,k+6);j++)s+=r[j]*r[j];s=Math.sqrt(s/6);if(s>niveau)niveau=s}
  if(niveau<SILENCE)return{x:null,fe,r,niveau};
  /* enveloppe : monte vite, descend lentement */
  const up=1-Math.exp(-1/(fe*.004)),dn=1-Math.exp(-1/(fe*.16)),seuil=niveau*.09,bord=Math.min(n>>1,fe*.03|0);let e=0;
  for(let i=0;i<n;i++){const v=Math.abs(y[i]);e+=(v-e)*(v>e?up:dn);y[i]*=(e<seuil?.4+.6*e/seuil:1)*(i<bord?i/bord:1)*(n-i<=bord?(n-i)/bord:1)}
  return{x:y,fe,r,niveau}}

/* ---------- l'ambiance de chaque film, très discrète ---------- */
function ambiance(cle,T,duree,dest){const N=[],g=ctx.createGain();g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(1,T+1.2);g.gain.setValueAtTime(1,T+duree-1);g.gain.linearRampToValueAtTime(0,T+duree+.6);g.connect(dest);
  const bruit=(f,type,freq,q,v)=>{const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=bruitBlanc(4,f);s.loop=true;fl.type=type;fl.frequency.value=freq;fl.Q.value=q;a.gain.value=v;s.connect(fl);fl.connect(a);a.connect(g);s.start(T);s.stop(T+duree+1);N.push(s);return{fl,a}};
  const lent=(param,centre,ampl,hz)=>{const o=ctx.createOscillator(),a=ctx.createGain();o.frequency.value=hz;a.gain.value=ampl;o.connect(a);a.connect(param);param.value=centre;o.start(T);o.stop(T+duree+1);N.push(o)};
  if(cle==='neige'){const v=bruit(.2,'bandpass',420,.7,.05);lent(v.fl.frequency,420,170,.13);lent(v.a.gain,.05,.028,.21)}
  else if(cle==='grenier'){bruit(.05,'lowpass',140,.5,.1);const p=bruit(1,'highpass',3200,.4,.008);lent(p.a.gain,.008,.004,.3)}
  else if(cle==='espace'){for(const[f,v]of[[55,.035],[55.7,.035],[110.4,.012]]){const o=ctx.createOscillator(),a=ctx.createGain();o.frequency.value=f;a.gain.value=v;o.connect(a);a.connect(g);o.start(T);o.stop(T+duree+1);N.push(o)}bruit(1,'bandpass',2400,2,.004)}
  else if(cle==='usine'){for(const[f,v]of[[98,.02],[49.3,.03],[196.6,.006]]){const o=ctx.createOscillator(),a=ctx.createGain();o.type='sawtooth';o.frequency.value=f;a.gain.value=v;const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=260;o.connect(fl);fl.connect(a);a.connect(g);o.start(T);o.stop(T+duree+1);N.push(o)}const p=bruit(.6,'bandpass',1500,1.2,.012);lent(p.a.gain,.012,.01,1.7)}
  else if(cle==='bocal'){const b=bruit(.12,'lowpass',320,.8,.11);lent(b.fl.frequency,320,120,.23);const p=bruit(1,'bandpass',1900,9,.02);lent(p.fl.frequency,1900,900,2.3);lent(p.a.gain,.012,.012,3.1)}
  else if(cle==='desert'){const v=bruit(.25,'bandpass',620,.6,.05);lent(v.fl.frequency,620,260,.11);lent(v.a.gain,.045,.03,.17);const c=bruit(1,'bandpass',5200,14,.006);lent(c.a.gain,.006,.006,6.5)}
  return()=>{for(const s of N)try{s.stop()}catch(e){}}}

/* ---------- la projection ---------- */
/* extraits : [{id, type:'voix'|'bruit', q: personnage, a: instant (s), s: extrait traité, vol}], rend {t0, temps(), niveau(q), actif(id), ajoute(extrait), fin()} */
function projette(cle,duree,extraits,opts={}){ouvre();const T=ctx.currentTime+.35,N=[],bus=ctx.createGain();bus.gain.value=opts.volume??1;bus.connect(comp);
  const fins=[];if(opts.ambiance!==false){const g=ctx.createGain();g.gain.value=.6;g.connect(bus);fins.push(ambiance(cle,T,duree,g))}
  /* les voix et les bruitages, nets : un peu de présence pour que les mots se détachent */
  const net=ctx.createBiquadFilter();net.type='peaking';net.frequency.value=2800;net.Q.value=.8;net.gain.value=4;net.connect(bus);
  /* le plus fort extrait de chaque joueur sert de repère : un extrait calme est monté, mais pas un extrait où il n'a rien fait */
  const ref={};const repere=e=>{if(e.s&&e.s.x&&e.s.niveau>(ref[e.id]||0))ref[e.id]=e.s.niveau};extraits.forEach(repere);
  const parQ={},parId={};
  function ajoute(e){const s=e.s;if(!s||!s.x)return;repere(e);const g=Math.min(GAIN_MAX,CIBLE/s.niveau,ECART*CIBLE/ref[e.id])*(e.vol??1),x=new Float32Array(s.x.length);
    /* au-dessus de 0,7 la crête s'arrondit au lieu de saturer */
    for(let i=0;i<x.length;i++){const v=s.x[i]*g,w=v<0?-v:v;x[i]=w<=.7?v:(v<0?-1:1)*(.7+.3*Math.tanh((w-.7)/.3))}
    const f=new Float32Array(s.r.length);for(let k=0;k<f.length;k++)f[k]=Math.min(1,s.r[k]*g/(CIBLE*.85));
    const b=ctx.createBuffer(1,x.length,s.fe);b.copyToChannel(x,0);const src=ctx.createBufferSource();src.buffer=b;src.connect(net);
    const quand=T+e.a,la=ctx.currentTime+.02;if(quand>=la)src.start(quand);else if(la-quand<b.duration-.05)src.start(la,la-quand);else return;N.push(src);
    const o={a:e.a,f};if(e.type==='voix')(parQ[e.q]=parQ[e.q]||[]).push(o);(parId[e.id]=parId[e.id]||[]).push(o)}
  extraits.forEach(ajoute);
  const lit=(L,t)=>{let m=0;if(L)for(const e of L){const k=Math.floor((t-e.a)*50);if(k>=0&&k<e.f.length&&e.f[k]>m)m=e.f[k]}return m};
  return{t0:T,temps:()=>ctx.currentTime-T,niveau:(q,t)=>lit(parQ[q],t),actif:(id,t)=>lit(parId[id],t),ajoute,
    fin(){for(const s of N)try{s.stop()}catch(e){}for(const f of fins)f();try{bus.gain.setTargetAtTime(0,ctx.currentTime,.05);setTimeout(()=>bus.disconnect(),400)}catch(e){}}}}
return{ouvre,marche,UI,traite,projette,get ctx(){return ctx},/* pour les essais */get sortie(){return sortie},NIVEAU,CIBLE}})();
