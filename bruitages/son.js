/* Le karaoké des bruitages : le son de l'écran. Pendant la prise, l'écran se tait (sinon les micros des téléphones l'enregistreraient).
   Tout se joue à la projection : les extraits de chaque téléphone sont nettoyés, mis au même niveau, parfois transformés (voix de
   fantôme, radio de l'espace), puis rejoués au bon instant du film, par-dessus une ambiance légère fabriquée ici.
   Réglages à retoucher après essai : NIVEAU (volume visé), PORTE (seuil sous lequel un extrait est considéré comme du silence). */
const SON=(()=>{
const NIVEAU=.16,PORTE=.006,GAIN_MAX=7;
let ctx=null,sortie=null,comp=null,salles={};
function ouvre(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});
    comp=ctx.createDynamicsCompressor();comp.threshold.value=-13;comp.knee.value=9;comp.ratio.value=7;comp.attack.value=.004;comp.release.value=.22;
    sortie=ctx.createGain();sortie.gain.value=1;comp.connect(sortie);sortie.connect(ctx.destination)}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});return ctx}
const marche=()=>!!ctx&&ctx.state==='running';
const bruitBlanc=(d,f=1)=>{const b=ctx.createBuffer(1,Math.max(1,ctx.sampleRate*d|0),ctx.sampleRate),x=b.getChannelData(0);let v=0;for(let i=0;i<x.length;i++){const w=Math.random()*2-1;v=f>=1?w:v+(w-v)*f;x[i]=f>=1?w:v*3}return b};
/* une salle : réponse fabriquée (bruit qui s'éteint), d = durée en secondes */
function salle(d){if(salles[d])return salles[d];const n=ctx.sampleRate*d|0,b=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const x=b.getChannelData(c);let v=0;for(let i=0;i<n;i++){const t=i/n,w=Math.random()*2-1;v+=(w-v)*(.55-.35*t);x[i]=v*Math.pow(1-t,2.4)*(i<ctx.sampleRate*.012?i/(ctx.sampleRate*.012):1)}}
  const k=ctx.createConvolver();k.buffer=b;return salles[d]=k}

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
/* coupe le grave inutile, mesure le niveau, baisse ce qui traîne entre les sons (les voix des voisins, captées de loin) et fond les bords */
function nettoie(x,fe){const n=x.length,y=new Float32Array(n),a=Math.exp(-2*Math.PI*95/fe);let px=0,py=0;
  for(let i=0;i<n;i++){py=a*(py+x[i]-px);px=x[i];y[i]=py}
  /* enveloppe : monte vite, descend lentement */
  const env=new Float32Array(n),up=1-Math.exp(-1/(fe*.004)),dn=1-Math.exp(-1/(fe*.13));let e=0,max=0;
  for(let i=0;i<n;i++){const v=Math.abs(y[i]);e+=(v-e)*(v>e?up:dn);env[i]=e;if(e>max)max=e}
  if(max<PORTE)return{x:null,niveau:max};
  const seuil=max*.11,g=Math.min(GAIN_MAX,NIVEAU/max),bord=Math.min(n>>1,fe*.03|0);
  for(let i=0;i<n;i++){const d=env[i]<seuil?Math.pow(env[i]/seuil,1.3):1;y[i]*=g*(.12+.88*d)*(i<bord?i/bord:1)*(n-i<=bord?(n-i)/bord:1)}
  return{x:y,niveau:max}}
/* change la hauteur de la voix sans changer sa durée : on étire le son (recollage de petites fenêtres là où elles se ressemblent),
   puis on le relit plus vite ou plus lentement. demi = demi-tons (négatif : plus grave). */
function transpose(x,fe,demi){if(!demi)return x;const k=Math.pow(2,demi/12),N=Math.round(fe*.04),Hs=N>>1,Ha=Hs/k,D=Math.round(fe*.008),n=x.length,L=Math.ceil(n*k)+N,y=new Float32Array(L),w=new Float32Array(N);
  for(let i=0;i<N;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/N);
  let pos=0,der=0;const g=i=>i>=0&&i<n?x[i]:0;
  for(let m=0;m*Hs+N<L;m++){let p=Math.round(m*Ha);
    if(m){/* la suite naturelle de la fenêtre précédente serait à der+Hs : on cherche autour de p ce qui lui ressemble le plus */
      const ref=der+Hs;let best=-1e9,bd=0;for(let d=-D;d<=D;d+=2){let c=0;for(let i=0;i<Hs;i+=3)c+=g(ref+i)*g(p+d+i);if(c>best){best=c;bd=d}}p+=bd}
    der=p;const o=m*Hs;for(let i=0;i<N;i++)y[o+i]+=g(p+i)*w[i]}
  /* relecture à la vitesse k : on retrouve la durée d'origine */
  const z=new Float32Array(n);for(let i=0;i<n;i++){const q=i*k,j=q|0,f=q-j;z[i]=(y[j]||0)*(1-f)+(y[j+1]||0)*f}return z}
/* force du son, 50 fois par seconde, de 0 à 1 : pour faire bouger les bouches et allumer les prénoms */
function force(x,fe){const pas=fe/50,n=Math.ceil(x.length/pas),e=new Float32Array(n);for(let k=0;k<n;k++){let s=0,c=0;for(let i=k*pas|0;i<Math.min(x.length,(k+1)*pas|0);i++){s+=x[i]*x[i];c++}e[k]=Math.min(1,Math.sqrt(s/Math.max(1,c))/(NIVEAU*.5))}return e}
const EFFETS={dehors:{demi:0,salle:.7,dose:.1},caveGrave:{demi:-3,salle:2.6,dose:.42},caveAigu:{demi:4,salle:2.6,dose:.42},radio:{demi:0,salle:0,dose:0,radio:1},sec:{demi:0,salle:.7,dose:.06},
  robotGrave:{demi:-3,salle:1.1,dose:.14,robot:52},robotAigu:{demi:4,salle:1.1,dose:.14,robot:104},bocal:{demi:2,salle:1.4,dose:.2,eau:1},bocalGrave:{demi:-2,salle:1.4,dose:.2,eau:1},canyon:{demi:0,salle:1.8,dose:.16,echo:.3},canyonGrave:{demi:-2,salle:1.8,dose:.16,echo:.3}};
/* extrait brut (Float32 de -1 à 1) -> extrait prêt pour la projection. effet : clé de EFFETS, ou rien pour un bruitage. */
function traite(x,fe,effet){const E=EFFETS[effet]||EFFETS.sec,r=nettoie(x,fe);if(!r.x)return{x:null,fe,f:new Float32Array(0),niveau:r.niveau,effet};
  const y=transpose(r.x,fe,E.demi);return{x:y,fe,f:force(y,fe),niveau:r.niveau,effet}}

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
/* extraits : [{id, type:'voix'|'bruit', q: personnage, a: instant (s), s: extrait traité, vol}], rend {t0, temps(), niveau(q), actif(id), fin()} */
function projette(cle,duree,extraits,opts={}){ouvre();const T=ctx.currentTime+.35,N=[],bus=ctx.createGain();bus.gain.value=opts.volume??1;bus.connect(comp);
  const fins=[];if(opts.ambiance!==false)fins.push(ambiance(cle,T,duree,bus));
  const sec=ctx.createGain();sec.connect(bus);
  const envoi={};const vers=d=>{if(!d)return null;if(!envoi[d]){const k=salle(d),g=ctx.createGain();g.gain.value=1;g.connect(k);k.connect(bus);envoi[d]=g}return envoi[d]};
  /* la radio des astronautes : bande étroite, un peu de saturation, et le bip de fin de message */
  let radio=null;const laRadio=()=>{if(radio)return radio;const hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),ws=ctx.createWaveShaper(),g=ctx.createGain();hp.type='highpass';hp.frequency.value=420;lp.type='lowpass';lp.frequency.value=2900;
    const c=new Float32Array(257);for(let i=0;i<257;i++){const v=i/128-1;c[i]=Math.tanh(v*2.6)/Math.tanh(2.6)}ws.curve=c;g.gain.value=.85;hp.connect(ws);ws.connect(lp);lp.connect(g);g.connect(bus);return radio=hp};
  /* la voix des robots : la voix hachée par une note fixe, et un tuyau de métal derrière */
  const robots={};const leRobot=E=>{if(robots[E.robot])return robots[E.robot];const e=ctx.createGain(),m=ctx.createGain(),o=ctx.createOscillator(),d=ctx.createDelay(.05),fb=ctx.createGain(),s=ctx.createGain(),p=ctx.createGain();
    m.gain.value=0;o.frequency.value=E.robot;o.connect(m.gain);o.start(T);o.stop(T+duree+3);N.push(o);e.connect(m);d.delayTime.value=.0058;fb.gain.value=.5;m.connect(d);d.connect(fb);fb.connect(d);
    s.gain.value=1.5;m.connect(s);d.connect(s);p.gain.value=.3;e.connect(p);p.connect(s);s.connect(sec);const v=vers(E.salle);if(v){const w=ctx.createGain();w.gain.value=E.dose;s.connect(w);w.connect(v)}return robots[E.robot]=e};
  /* la voix sous l'eau : étouffée, qui ondule */
  let eau=null;const lEau=E=>{if(eau)return eau;const e=ctx.createGain(),lp=ctx.createBiquadFilter(),d=ctx.createDelay(.06),s=ctx.createGain();lp.type='lowpass';lp.frequency.value=1150;lp.Q.value=2.5;d.delayTime.value=.02;
    for(const[par,ampl,hz]of[[lp.frequency,420,2.7],[d.delayTime,.0035,5.3]]){const o=ctx.createOscillator(),a=ctx.createGain();o.frequency.value=hz;a.gain.value=ampl;o.connect(a);a.connect(par);o.start(T);o.stop(T+duree+3);N.push(o)}
    e.connect(lp);lp.connect(d);s.gain.value=1.7;d.connect(s);s.connect(sec);const v=vers(E.salle);if(v){const w=ctx.createGain();w.gain.value=E.dose;s.connect(w);w.connect(v)}return eau=e};
  /* l'écho du canyon */
  let echo=null;const lEcho=E=>{if(echo)return echo;const e=ctx.createGain(),d=ctx.createDelay(1),fb=ctx.createGain(),lp=ctx.createBiquadFilter(),s=ctx.createGain();d.delayTime.value=E.echo;fb.gain.value=.34;lp.type='lowpass';lp.frequency.value=2300;s.gain.value=.42;
    e.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(s);s.connect(bus);return echo=e};
  const parQ={},parId={};
  for(const e of extraits){const s=e.s;if(!s||!s.x)continue;const E=opts.effets===false?EFFETS.sec:(e.type==='voix'?EFFETS[s.effet]||EFFETS.sec:EFFETS.sec);
    const b=ctx.createBuffer(1,s.x.length,s.fe);b.copyToChannel(s.x,0);const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=b;g.gain.value=e.vol??1;src.connect(g);
    if(E.radio){g.connect(laRadio());/* bip 0,12 s après le dernier son de l'extrait */let der=-1;for(let k=s.f.length-1;k>=0;k--)if(s.f[k]>.18){der=k;break}
      if(der>=0){const tb=T+e.a+der/50+.14,o=ctx.createOscillator(),a=ctx.createGain();o.frequency.value=2475;a.gain.setValueAtTime(0,tb);a.gain.linearRampToValueAtTime(.05,tb+.01);a.gain.setValueAtTime(.05,tb+.16);a.gain.linearRampToValueAtTime(0,tb+.18);o.connect(a);a.connect(bus);o.start(tb);o.stop(tb+.2);N.push(o)}}
    else if(E.robot)g.connect(leRobot(E));
    else if(E.eau)g.connect(lEau(E));
    else{g.connect(sec);if(E.echo)g.connect(lEcho(E));const v=vers(E.salle);if(v&&E.dose){const w=ctx.createGain();w.gain.value=E.dose;g.connect(w);w.connect(v)}}
    const quand=T+e.a;if(quand>=ctx.currentTime)src.start(quand);else src.start(ctx.currentTime,ctx.currentTime-quand);N.push(src);
    if(e.type==='voix')(parQ[e.q]=parQ[e.q]||[]).push(e);(parId[e.id]=parId[e.id]||[]).push(e)}
  const lit=(L,t)=>{let m=0;if(L)for(const e of L){const k=Math.floor((t-e.a)*50);if(k>=0&&k<e.s.f.length&&e.s.f[k]>m)m=e.s.f[k]}return m};
  return{t0:T,temps:()=>ctx.currentTime-T,niveau:(q,t)=>lit(parQ[q],t),actif:(id,t)=>lit(parId[id],t),
    fin(){for(const s of N)try{s.stop()}catch(e){}for(const f of fins)f();try{bus.gain.setTargetAtTime(0,ctx.currentTime,.05);setTimeout(()=>bus.disconnect(),400)}catch(e){}}}}
return{ouvre,marche,UI,traite,projette,get ctx(){return ctx},NIVEAU}})();
