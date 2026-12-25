/* Le répondeur catastrophe : le son de l'écran. Aucune voix fabriquée : des tonalités de téléphone, le bip, le moteur de la cassette,
   et surtout les messages des joueurs, repassés tels quels : on doit comprendre chaque mot. Les voix ne sont déformées que si le
   réglage « Le répondeur déforme les voix » est mis sur Oui.
   Pendant que les joueurs parlent dans leur téléphone, l'écran se tait (sinon les micros l'enregistreraient).
   Réglages à retoucher après essai : NIVEAU (volume moyen visé pour les voix), PORTE (sous ce niveau, un message est compté vide),
   GAIN_MAX (jusqu'où l'on remonte une voix prise de loin). */
const SON=(()=>{
const NIVEAU=.1,PORTE=.0015,GAIN_MAX=40;
let ctx=null,sortie=null,comp=null;
function ouvre(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});
    comp=ctx.createDynamicsCompressor();comp.threshold.value=-13;comp.knee.value=9;comp.ratio.value=7;comp.attack.value=.004;comp.release.value=.22;
    sortie=ctx.createGain();sortie.gain.value=1;comp.connect(sortie);sortie.connect(ctx.destination)}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});return ctx}
const marche=()=>!!ctx&&ctx.state==='running';
const blancs={};
const bruitBlanc=d=>{const k=Math.ceil(d*4)/4;if(blancs[k])return blancs[k];const b=ctx.createBuffer(1,Math.max(1,ctx.sampleRate*k|0),ctx.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;return blancs[k]=b};

/* ---------- les sons du téléphone et de la machine (jamais pendant que les joueurs enregistrent) ---------- */
function note(f,t,d,v=.2,type='sine',f2,doux=.012){if(!marche())return;const o=ctx.createOscillator(),g=ctx.createGain(),T=ctx.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,T);if(f2)o.frequency.exponentialRampToValueAtTime(f2,T+d);
  g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+doux);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g);g.connect(comp);o.start(T);o.stop(T+d+.05)}
/* une tonalité tenue (bip du répondeur, sonnerie) : même niveau du début à la fin */
function ton(f,t,d,v=.14){if(!marche())return;const o=ctx.createOscillator(),g=ctx.createGain(),T=ctx.currentTime+t;o.frequency.value=f;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.012);g.gain.setValueAtTime(v,T+d-.02);g.gain.linearRampToValueAtTime(0,T+d);o.connect(g);g.connect(comp);o.start(T);o.stop(T+d+.05)}
function souffle(t,d,v,f,q=1,type='bandpass',f2){if(!marche())return;const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain(),T=ctx.currentTime+t;s.buffer=bruitBlanc(d+.05);fl.type=type;fl.frequency.setValueAtTime(f,T);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,T+d);fl.Q.value=q;
  g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(fl);fl.connect(g);g.connect(comp);s.start(T);s.stop(T+d+.1)}
const DTMF={1:[697,1209],2:[697,1336],3:[697,1477],4:[770,1209],5:[770,1336],6:[770,1477],7:[852,1209],8:[852,1336],9:[852,1477],0:[941,1336]};
const UI={
  entree(){note(660,0,.12,.14,'triangle');note(990,.09,.2,.14,'triangle')},
  touche(){note(520,0,.07,.1,'triangle')},
  pret(){note(784,0,.1,.1,'sine')},
  /* on compose le numéro : dix touches */
  numero(){for(let i=0;i<10;i++){const[a,b]=DTMF[Math.random()*10|0];ton(a,i*.17,.11,.06);ton(b,i*.17,.11,.06)}},
  /* ça sonne chez l'autre : deux longues tonalités */
  sonnerie(t=0){ton(440,t,1.05,.11);ton(440,t+1.75,1.05,.11)},
  decroche(t=0){souffle(t,.05,.5,1400,.8);souffle(t+.004,.02,.4,4200,1.2);note(150,t,.06,.25,'triangle',80)},
  bip(t=0,d=.7){ton(1000,t,d,.16)},
  /* la touche qu'on enfonce, le moteur qui rembobine */
  clac(t=0){souffle(t,.035,.4,2600,.9);note(210,t,.05,.2,'triangle',110)},
  rembobine(d=1.6){if(!marche())return;souffle(0,d,.11,700,2.2,'bandpass',2600);const o=ctx.createOscillator(),g=ctx.createGain(),T=ctx.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(90,T);o.frequency.exponentialRampToValueAtTime(260,T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(.035,T+.1);g.gain.setValueAtTime(.035,T+d-.12);g.gain.linearRampToValueAtTime(0,T+d);o.connect(g);g.connect(comp);o.start(T);o.stop(T+d+.05);UI.clac(d+.02)},
  /* un mot reconnu par la salle, un coup de tampon */
  mot(){note(1318,0,.09,.09,'sine');note(1976,.07,.22,.09,'sine')},
  tampon(t=0){souffle(t,.07,.7,240,.7,'lowpass');note(95,t,.12,.4,'sine',55);souffle(t+.005,.03,.25,3200,1)},
  vide(){for(let i=0;i<3;i++)ton(440,i*.5,.25,.09)},
  vote(){note(880,0,.09,.08,'sine');note(1320,.07,.16,.08,'sine')},
  manche(){[523,659,784].forEach((f,i)=>note(f,i*.09,.4,.11,'triangle'))},
  accepte(){[523,659,784,1047,1319].forEach((f,i)=>note(f,i*.1,.7,.13,'triangle'))},
  palmares(){[392,523,659,784,659,784,1047].forEach((f,i)=>note(f,i*.16,.6,.15,'triangle'));[196,262].forEach((f,i)=>note(f,i*.5,1.2,.1,'sawtooth'))}};

/* ---------- un message reçu d'un téléphone ---------- */
/* On coupe le grave inutile, on retire le silence du début et de la fin, et on met tout le monde au même volume. Rien n'est jeté à
   l'intérieur du message : un mot dit doucement doit rester, il est même un peu remonté. Le volume se règle sur le niveau HABITUEL
   de la voix (la médiane de ses moments parlés) et pas sur son éclat le plus fort : un rire ou un « p » trop près du micro ne doit
   pas rendre le reste inaudible. Ce qui reste au niveau du bruit de fond, entre les mots, est seulement baissé de moitié.
   Rend {x, fe, f, dur} ou x = null si le micro n'a rien entendu. f : la force de la voix, cinquante fois par seconde, de 0 à 1. */
function traite(x,fe){const n=x.length,y=new Float32Array(n),a=Math.exp(-2*Math.PI*95/fe),vide=niveau=>({x:null,fe,f:new Float32Array(0),dur:0,niveau});let px=0,py=0;
  for(let i=0;i<n;i++){py=a*(py+x[i]-px);px=x[i];y[i]=py}
  const env=new Float32Array(n),up=1-Math.exp(-1/(fe*.004)),dn=1-Math.exp(-1/(fe*.13));let e=0,max=0;
  for(let i=0;i<n;i++){const v=Math.abs(y[i]);e+=(v-e)*(v>e?up:dn);env[i]=e;if(e>max)max=e}
  if(max<PORTE)return vide(max);
  /* par tranches de 20 ms : le bruit de fond est le niveau du dixième le plus calme ; la voix, tout ce qui le dépasse nettement */
  const tr=Math.max(1,fe*.02|0),nt=Math.floor(n/tr),E=new Float32Array(nt);for(let k=0;k<nt;k++){let s=0;for(let i=k*tr;i<(k+1)*tr;i++)s+=env[i];E[k]=s/tr}
  const tri=Float32Array.from(E).sort(),bruit=nt?tri[nt*.1|0]:0,seuil=Math.max(bruit*2.2,PORTE*.5),V=tri.filter(v=>v>=seuil);
  if(V.length<6)return vide(max);
  const voix=V[V.length*.6|0];let k0=0,k1=nt-1;while(E[k0]<seuil)k0++;while(E[k1]<seuil)k1--;
  const i0=Math.max(0,k0*tr-(fe*.25|0)),i1=Math.min(n,(k1+1)*tr+(fe*.4|0)),m=i1-i0,g=Math.min(GAIN_MAX,NIVEAU*1.3/voix);
  /* le niveau autour de chaque tranche (le plus fort à 0,2 s près) : un passage dit tout bas est remonté, à moitié, vers le niveau habituel */
  const L=new Float32Array(nt);for(let k=0;k<nt;k++){let v=0;for(let q=Math.max(0,k-10);q<=Math.min(nt-1,k+10);q++)if(E[q]>v)v=E[q];L[k]=v>=seuil?Math.min(3,Math.max(.6,Math.sqrt(voix/v))):1}
  const z=new Float32Array(m),bord=Math.min(m>>1,fe*.03|0);
  for(let i=0;i<m;i++){const p=(i0+i)/tr-.5,ka=Math.max(0,Math.min(nt-1,Math.floor(p))),kb=Math.min(nt-1,ka+1),u=Math.max(0,Math.min(1,p-ka)),gl=L[ka]+(L[kb]-L[ka])*u,v=env[i0+i],d=v<seuil?Math.pow(v/seuil,1.2):1;
    let s=y[i0+i]*g*gl*(.5+.5*d)*(i<bord?i/bord:1)*(m-i<=bord?(m-i)/bord:1);
    /* un éclat trop fort est arrondi, jamais écrêté net */
    const av=Math.abs(s);if(av>.7)s=Math.sign(s)*(.7+.29*Math.tanh((av-.7)/.29));z[i]=s}
  const pas=fe/50,nf=Math.ceil(m/pas),f=new Float32Array(nf);for(let k=0;k<nf;k++){let s=0,c=0;for(let i=k*pas|0;i<Math.min(m,(k+1)*pas|0);i++){s+=z[i]*z[i];c++}f[k]=Math.min(1,Math.sqrt(s/Math.max(1,c))/(NIVEAU*1.1))}
  return{x:z,fe,f,dur:m/fe,niveau:max,gain:g}}

/* ---------- l'écoute ---------- */
/* Les caprices de la bande : vitesse de lecture (v), tremblement (a = ampleur, hz), écho. */
const PANNE={vite:{v:1.36},lent:{v:.74},gondole:{a:.075,hz:4.4},yoyo:{a:.26,hz:.42},puits:{echo:1}};
/* Joue un message traité. La voix passe claire (un peu de présence, pas de grave qui bourdonne) avec juste un souffle de cassette
   derrière ; les caprices de la bande ne s'ajoutent que si l'écran les demande (opts.panne).
   Rend {dur: durée à l'écoute, temps(): secondes depuis le début, niveau(): force de la voix à cet instant, fin()}. */
function joue(s,opts={}){ouvre();const P=PANNE[opts.panne]||{},v=P.v||1,T=ctx.currentTime+.06,N=[];
  const b=ctx.createBuffer(1,s.x.length,s.fe);b.copyToChannel(s.x,0);const src=ctx.createBufferSource();src.buffer=b;src.playbackRate.value=v;
  let om=0;if(P.a){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=P.hz;g.gain.value=P.a;o.connect(g);g.connect(src.playbackRate);o.start(T);N.push(o);om=2*Math.PI*P.hz}
  const hp=ctx.createBiquadFilter(),pk=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),g=ctx.createGain(),bus=ctx.createGain();
  hp.type='highpass';hp.frequency.value=130;pk.type='peaking';pk.frequency.value=2800;pk.Q.value=.7;pk.gain.value=2.5;lp.type='lowpass';lp.frequency.value=7500;lp.Q.value=.5;
  g.gain.value=1.7*(opts.volume??1);
  src.connect(hp);hp.connect(pk);pk.connect(lp);lp.connect(g);g.connect(bus);bus.connect(comp);
  let queue=0;if(P.echo){const d=ctx.createDelay(1),fb=ctx.createGain(),f2=ctx.createBiquadFilter();d.delayTime.value=.29;fb.gain.value=.5;f2.type='lowpass';f2.frequency.value=1700;g.connect(d);d.connect(f2);f2.connect(fb);fb.connect(d);f2.connect(bus);queue=1.3;N.push({stop(){try{fb.gain.value=0}catch(e){}}})}
  const dur=s.dur/v+queue;
  /* le souffle de la cassette, tant que le message passe */
  const h=ctx.createBufferSource(),hf=ctx.createBiquadFilter(),hg=ctx.createGain();h.buffer=bruitBlanc(2);h.loop=true;hf.type='bandpass';hf.frequency.value=3800;hf.Q.value=.4;hg.gain.setValueAtTime(0,T-.05);hg.gain.linearRampToValueAtTime(.005,T+.05);hg.gain.setValueAtTime(.005,T+dur);hg.gain.linearRampToValueAtTime(0,T+dur+.2);h.connect(hf);hf.connect(hg);hg.connect(bus);h.start(T-.05);h.stop(T+dur+.3);N.push(h);
  src.start(T);N.push(src);
  /* où en est la bande à l'instant t de l'écoute */
  const lu=t=>P.a?t+P.a/om*(1-Math.cos(om*t)):t*v;
  return{t0:T,dur,temps:()=>ctx.currentTime-T,
    niveau(t=ctx.currentTime-T){const k=Math.floor(lu(t)*50);return k>=0&&k<s.f.length?s.f[k]:0},
    fin(){for(const q of N)try{q.stop()}catch(e){}try{bus.gain.setTargetAtTime(0,ctx.currentTime,.04);setTimeout(()=>bus.disconnect(),350)}catch(e){}}}}
return{ouvre,marche,UI,traite,joue,get ctx(){return ctx},NIVEAU}})();
