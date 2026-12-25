/* Le traducteur en direct : le son de l'écran. Pendant qu'on parle, l'écran se tait (les joueurs ne sont pas sonorisés, et les micros
   des téléphones ne doivent entendre qu'eux) : seul un petit carillon marque le passage de l'orateur à l'interprète.
   Tout le reste est fabriqué ici par le navigateur : l'hymne de chaque pays (une fanfare tirée au sort à partir de sa gamme et de son
   timbre), les applaudissements, le roulement de tambour des notes, l'indicatif du journal du soir. Aucun fichier son.
   Le journal du soir rejoue le moment culte : la phrase d'origine en entier, puis sa traduction, sans aucun effet sur les voix.
   Réglages à retoucher après essai : NIVEAU (volume visé pour les passages forts d'une voix), PORTE (seuil sous lequel une prise est
   jugée vide), VO_MAX (durée gardée de la phrase d'origine quand une traduction la suit). */
const SON=(()=>{
const NIVEAU=.3,PORTE=.006,GAIN_MAX=20,VO_MAX=9;
let ctx=null,sortie=null,comp=null,echo=null;
function ouvre(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});
    comp=ctx.createDynamicsCompressor();comp.threshold.value=-13;comp.knee.value=9;comp.ratio.value=6;comp.attack.value=.004;comp.release.value=.22;
    sortie=ctx.createGain();sortie.gain.value=1;comp.connect(sortie);sortie.connect(ctx.destination)}
  if(ctx.state!=='running')ctx.resume().catch(()=>{});return ctx}
const marche=()=>!!ctx&&ctx.state==='running';
const bruitBlanc=d=>{const b=ctx.createBuffer(1,Math.max(1,ctx.sampleRate*d|0),ctx.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;return b};
/* la salle : une réponse fabriquée (bruit qui s'éteint), pour donner de l'ampleur aux fanfares */
function salle(){if(echo)return echo;const d=1.9,n=ctx.sampleRate*d|0,b=ctx.createBuffer(2,n,ctx.sampleRate);
  for(let c=0;c<2;c++){const x=b.getChannelData(c);let v=0;for(let i=0;i<n;i++){const t=i/n,w=Math.random()*2-1;v+=(w-v)*(.5-.3*t);x[i]=v*Math.pow(1-t,2.6)}}
  const k=ctx.createConvolver(),g=ctx.createGain();k.buffer=b;g.gain.value=.5;k.connect(g);g.connect(comp);return echo=k}

/* ---------- briques ---------- */
function note(f,t,d,v=.2,type='sine',o={}){if(!marche())return;const T=ctx.currentTime+t,os=ctx.createOscillator(),g=ctx.createGain();os.type=type;os.frequency.setValueAtTime(f,T);if(o.vers)os.frequency.exponentialRampToValueAtTime(o.vers,T+d);
  const att=o.att??.012;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+att);if(o.tenu)g.gain.setValueAtTime(v,T+d*o.tenu);g.gain.exponentialRampToValueAtTime(.0008,T+d);
  let s=os;if(o.filtre){const fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(o.filtre,T);if(o.ouvre)fl.frequency.linearRampToValueAtTime(o.ouvre,T+Math.min(d,.12));fl.Q.value=o.q??.7;os.connect(fl);s=fl}
  if(o.vib){const l=ctx.createOscillator(),a=ctx.createGain();l.frequency.value=5.6;a.gain.value=f*o.vib;l.connect(a);a.connect(os.frequency);l.start(T+.15);l.stop(T+d+.05)}
  s.connect(g);g.connect(comp);if(o.salle){const w=ctx.createGain();w.gain.value=o.salle;g.connect(w);w.connect(salle())}os.start(T);os.stop(T+d+.06)}
function souffle(t,d,v,f,q=1,type='bandpass',att=0){if(!marche())return;const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain(),T=ctx.currentTime+t;s.buffer=bruitBlanc(d+.05);fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  if(att){g.gain.setValueAtTime(.0001,T);g.gain.linearRampToValueAtTime(v,T+att)}else g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(fl);fl.connect(g);g.connect(comp);s.start(T)}
const timbale=(t,v=.5,f=82)=>{note(f*1.9,t,.9,v,'sine',{vers:f,att:.004,salle:.5});souffle(t,.12,v*.35,220,.6,'lowpass')};
const cymbale=(t,v=.16,d=1.6)=>{souffle(t,d,v,7200,.4,'highpass');souffle(t,d*.6,v*.7,4200,.8)};

/* ---------- petits sons de l'interface ---------- */
const UI={
  entree(){note(660,0,.12,.13,'triangle');note(990,.09,.2,.13,'triangle')},
  touche(){note(520,0,.07,.1,'triangle')},
  pret(){note(784,0,.1,.09,'sine')},
  choix(){note(587,0,.08,.08,'triangle');note(880,.06,.14,.08,'triangle')},
  /* la parole passe à l'interprète (deux notes qui montent), ou revient à l'orateur (deux notes qui descendent) : court et doux */
  tour(k){const A=k?[659,880]:[880,659];A.forEach((f,i)=>note(f,i*.11,.32,.1,'sine',{salle:.4}))},
  reaction(){note(1320,0,.06,.035,'sine')},
  vote(){note(988,0,.07,.07,'sine');note(1319,.06,.12,.07,'sine')},
  annonce(){[392,494,587].forEach((f,i)=>note(f,i*.1,.5,.11,'triangle',{salle:.4}));souffle(0,.5,.04,3000,.5,'highpass')},
  /* le photographe : le clic et le sifflement du flash qui se recharge */
  flash(){souffle(0,.03,.25,3800,1.2);note(2400,.03,.5,.012,'sine',{vers:5200})},
  etoile(k){note(660*Math.pow(2,k/7),0,.22,.1,'triangle',{salle:.3})},
  culte(){[523,659,784,1047].forEach((f,i)=>note(f,i*.08,.6,.12,'triangle',{salle:.5}));cymbale(.3,.1,1.2)},
  palme(){[392,523,659,784,659,784,1047].forEach((f,i)=>note(f,i*.16,.7,.14,'sawtooth',{filtre:900,ouvre:2600,salle:.5}));timbale(0);timbale(.96);cymbale(.96,.14,2)}};

/* ---------- l'hymne national : une fanfare de six secondes tirée de la gamme, du tempo et du timbre du pays ---------- */
const GAMMES={majeur:[0,2,4,5,7,9,11],mineur:[0,2,3,5,7,8,10],penta:[0,2,4,7,9]};
function hymne(P,graine){if(!marche())return 0;const[gamme,tempo,timbre]=P.hymne,G=GAMMES[gamme]||GAMMES.majeur,r=alea(graine||1),noire=60/tempo,base=[196,220,174.6,233][r()*4|0];
  const f=d=>base*Math.pow(2,(G[((d%G.length)+G.length)%G.length]+12*Math.floor(d/G.length))/12);
  /* le motif : un appel sur la quinte, une montée, une retombée, et la tonique tenue. Durées en noires. */
  const n=G.length,q=n>5?4:3,M=[[0,.75],[0,.25],[q,1],[q,.5],[q+1+(r()*2|0),.5],[q+(r()<.5?2:1),1],[n,1.5],[q+(r()*2|0),.5],[q-1,.5],[q-2+(r()*2|0),.5],[1,.5],[0,2.4]];
  let t=.05;const fin=()=>t;
  const joue=(d,dur,fort)=>{const F=f(d),D=dur*noire;
    if(timbre==='cuivres'){note(F,t,D*.96,.1,'sawtooth',{filtre:700,ouvre:2600,tenu:.8,vib:.004,salle:.5,att:.03});note(F/2,t,D*.96,.07,'sawtooth',{filtre:500,ouvre:1400,tenu:.8,salle:.4,att:.03});note(F*1.5,t,D*.9,.03,'square',{filtre:1800,tenu:.7,att:.04})}
    else if(timbre==='clochettes'){note(F*2,t,Math.max(.9,D*1.4),.11,'sine',{salle:.6,att:.004});note(F*4.02,t,.5,.04,'sine',{att:.003});note(F,t,D,.05,'triangle',{salle:.3})}
    else if(timbre==='orgue'){for(const[h,v]of[[1,.07],[2,.05],[3,.025],[4,.02],[.5,.05]])note(F*h,t,D*.98,v,'sine',{tenu:.9,att:.05,salle:.6})}
    else if(timbre==='mandoline'){const k=Math.max(1,Math.round(D/.085));for(let i=0;i<k;i++)note(F*2,t+i*D/k,.16,.08,'triangle',{att:.003,salle:.3});note(F,t,D,.05,'sawtooth',{filtre:900,tenu:.6})}
    else if(timbre==='clavecin'){note(F*2,t,Math.max(.5,D),.09,'sawtooth',{filtre:5200,att:.002,salle:.5});note(F*4,t,.25,.03,'square',{filtre:6000,att:.002});note(F,t,Math.max(.5,D),.06,'sawtooth',{filtre:2400,att:.002})}
    else{/* tambours : cors graves et peaux */note(F/2,t,D*.95,.12,'sawtooth',{filtre:420,ouvre:900,tenu:.8,salle:.5,att:.05});note(F/4,t,D*.95,.09,'triangle',{tenu:.8});timbale(t,.3,F/4)}
    if(fort)timbale(t,.42,base/2)};
  M.forEach(([d,dur],i)=>{joue(d,dur,i===0||i===6||i===M.length-1);t+=dur*noire});
  /* roulement et cymbale sur la dernière note */
  const tf=t-2.4*noire;cymbale(tf,.13,2);for(let i=0;i<10;i++)souffle(tf-.5+i*.05,.05,.04+i*.008,240,.7,'lowpass');
  return fin()}

/* ---------- la salle applaudit ---------- */
function applaudis(d=3,v=1){if(!marche())return;const T=ctx.currentTime,fe=ctx.sampleRate,n=fe*(d+.6)|0,b=ctx.createBuffer(2,n,fe);
  for(let c=0;c<2;c++){const x=b.getChannelData(c);/* quelques centaines de claquements, serrés au début, plus rares à la fin */
    const N=d*150|0;for(let k=0;k<N;k++){const u=Math.pow(Math.random(),1.5),i0=(u*d*fe)|0,L=(fe*(.006+Math.random()*.012))|0,a=(.25+Math.random()*.75)*(1-.75*u);for(let i=0;i<L&&i0+i<n;i++)x[i0+i]+=(Math.random()*2-1)*a*Math.exp(-i/(L*.28))}}
  const s=ctx.createBufferSource(),f1=ctx.createBiquadFilter(),f2=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=b;f1.type='bandpass';f1.frequency.value=1700;f1.Q.value=.5;f2.type='highpass';f2.frequency.value=500;g.gain.value=.3*v;s.connect(f1);f1.connect(f2);f2.connect(g);g.connect(comp);s.start(T)}
/* roulement de tambour qui enfle, puis l'accord (pour les notes du public) */
function roulement(d=1.6){if(!marche())return;const n=d/.045|0;for(let i=0;i<n;i++)souffle(i*.045,.05,.03+.09*i/n,260+Math.random()*60,.8,'lowpass');
  timbale(d,.5);cymbale(d,.16,1.8);[392,494,587,784].forEach(f=>note(f,d,1.3,.09,'sawtooth',{filtre:800,ouvre:2800,tenu:.7,salle:.5}))}
/* l'indicatif du journal du soir : cordes pressées, puis le coup final */
function indicatif(){if(!marche())return 0;const pas=.14;for(let i=0;i<14;i++){const ac=i<8?[220,261.6,329.6]:[196,246.9,293.7,392];for(const f of ac)note(f*(i%2?1:2),i*pas,.12,.045,'sawtooth',{filtre:2600,att:.004})}
  for(let i=0;i<14;i+=2)note(55,i*pas,.25,.14,'triangle',{att:.004});
  const t=14*pas;[220,277.2,329.6,440,554.4].forEach(f=>note(f,t,1.4,.075,'sawtooth',{filtre:900,ouvre:3200,tenu:.6,salle:.6}));timbale(t,.5,55);cymbale(t,.12,1.6);return t+1.2}

/* ---------- les prises ---------- */
/* coupe le grave inutile, retire les silences du début et de la fin, baisse ce qui traîne entre les mots (la salle, captée de loin),
   met la prise au niveau visé et fond les bords. Rend aussi sa force, 50 fois par seconde, pour animer l'image.
   Le niveau de référence est celui des passages forts (95 % des instants sont en dessous), pas le plus grand pic : un choc dans le
   téléphone ne doit pas faire baisser toute la voix. Ce qui dépasse est arrondi. Aucun effet : la voix reste celle de l'invité.
   vide : le téléphone a déjà jugé qu'il n'y avait que du souffle. */
const RIEN=fe=>({x:null,fe,f:new Float32Array(0),d:0}),rond=v=>{const a=v<0?-v:v;return a>.7?(v<0?-1:1)*(.7+.28*Math.tanh((a-.7)/.28)):v};
function traite(x,fe,vide){const n0=x.length;if(vide||n0<fe*.15)return RIEN(fe);const y0=new Float32Array(n0),a=Math.exp(-2*Math.PI*95/fe);let px=0,py=0;for(let i=0;i<n0;i++){py=a*(py+x[i]-px);px=x[i];y0[i]=py}
  const env=new Float32Array(n0),up=1-Math.exp(-1/(fe*.004)),dn=1-Math.exp(-1/(fe*.13));let e=0;for(let i=0;i<n0;i++){const v=Math.abs(y0[i]);e+=(v-e)*(v>e?up:dn);env[i]=e}
  const pe=Math.max(1,fe/100|0),E=[];for(let i=0;i<n0;i+=pe)E.push(env[i]);E.sort((p,q)=>p-q);const ref=E[Math.min(E.length-1,E.length*.95|0)];
  if(!(ref>=PORTE))return RIEN(fe);
  const seuil=ref*.12;let i0=0,i1=n0-1;while(i0<n0&&env[i0]<seuil)i0++;while(i1>i0&&env[i1]<seuil)i1--;
  i0=Math.max(0,i0-(fe*.12|0));i1=Math.min(n0,i1+(fe*.3|0));const n=i1-i0;if(n<fe*.15)return RIEN(fe);
  const y=new Float32Array(n),g=Math.min(GAIN_MAX,NIVEAU/ref),bord=Math.min(n>>1,fe*.03|0);
  for(let i=0;i<n;i++){const ev=env[i0+i],d=ev<seuil?Math.pow(ev/seuil,1.2):1;y[i]=rond(y0[i0+i]*g*(.16+.84*d))*(i<bord?i/bord:1)*(n-i<=bord?(n-i)/bord:1)}
  const pas=fe/50,nf=Math.ceil(n/pas),f=new Float32Array(nf);for(let k=0;k<nf;k++){let s=0,c=0;for(let i=k*pas|0;i<Math.min(n,(k+1)*pas|0);i++){s+=y[i]*y[i];c++}f[k]=Math.min(1,Math.sqrt(s/Math.max(1,c))/(NIVEAU*.4))}
  return{x:y,fe,f,d:n/fe}}

/* ---------- le journal du soir rejoue un échange ---------- */
/* vo, tr : prises traitées de l'orateur et de l'interprète (l'une ou l'autre peut manquer). Rend {duree, temps(), nv(k,t), fin()}.
   La phrase d'origine s'entend en entier, seule, puis la traduction, seule aussi : aucune voix n'est modifiée ni couverte par une
   autre (à l'essai, des voix mêlées ou retouchées ne se comprenaient plus). Une phrase d'origine très longue s'efface au bout de
   VO_MAX secondes pour laisser sa place à la traduction. */
function rejoue(vo,tr){ouvre();const T=ctx.currentTime+.25,N=[],bus=ctx.createGain();bus.connect(comp);
  const pose=(s,quand)=>{if(!s||!s.x)return null;const b=ctx.createBuffer(1,s.x.length,s.fe);b.copyToChannel(s.x,0);const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=b;src.connect(g);g.connect(bus);src.start(quand);N.push(src);return{g,src}};
  const dVO=vo&&vo.x?vo.d:0,dTR=tr&&tr.x?tr.d:0,dO=dTR?Math.min(dVO,VO_MAX):dVO,avance=dVO&&dTR?dO+.35:0,O=pose(vo,T);pose(tr,T+avance);
  if(O&&dTR&&dVO>dO){O.g.gain.setValueAtTime(1,T+dO-.5);O.g.gain.linearRampToValueAtTime(0,T+dO);try{O.src.stop(T+dO+.05)}catch(e){}}
  const duree=(dTR?avance+dTR:dVO)+.25,lit=(s,t)=>{if(!s||!s.x)return 0;const k=Math.floor(t*50);return k>=0&&k<s.f.length?s.f[k]:0};
  return{duree,avance,temps:()=>ctx.currentTime-T,nv:(k,t)=>k?lit(tr,t-avance):t<dO?lit(vo,t):0,
    fin(){for(const s of N)try{s.stop()}catch(e){}try{bus.gain.setTargetAtTime(0,ctx.currentTime,.05);setTimeout(()=>bus.disconnect(),400)}catch(e){}}}}
return{ouvre,marche,UI,hymne,applaudis,roulement,indicatif,traite,rejoue,get ctx(){return ctx},NIVEAU}})();
