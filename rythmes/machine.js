/* La boîte à rythmes : le son de l'écran. Trois métiers.
   1. Préparer chaque son reçu d'un téléphone : le découper autour du bruit le plus fort, le mettre à niveau, trouver sa note s'il en a
      une (pour le rejouer plus haut ou plus bas : c'est ce qui fait chanter une basse ou une mélodie avec un seul « doum »).
   2. Fabriquer les sons de la machine : ceux qui épaississent le morceau (la grosse caisse sourde sous le « poum », les accords, la
      montée avant le drop) et les sons d'usine qui remplacent une prise manquante.
   3. Jouer la partition de morceaux.js au bon instant, y glisser ce que les téléphones tapent pendant le bœuf, et pouvoir refaire le
      tout hors du temps pour en tirer un fichier.
   Réglages à retoucher après essai : REGL (volume, place et effets de chaque piste) et les niveaux de la machine dans synthe(). */
const MACHINE=(()=>{
const FE=24000,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* g : volume, p : gauche (-1) ou droite (1), s : part envoyée dans la salle, e : dans l'écho, hp/lp : filtres (Hz), mono : une note coupe la précédente */
const REGL={
  poum:{g:1,p:0,lp:5200},clac:{g:.82,p:.12,s:.16,hp:170},tss:{g:.5,p:-.35,hp:3200},basse:{g:.9,p:0,lp:2400,mono:1},
  voix:{g:.6,p:.25,s:.28,e:.1,hp:190,mono:1},phrase:{g:1.05,p:0,s:.2,hp:120},cri:{g:.72,p:-.22,s:.3,e:.28,hp:200},toc:{g:.55,p:.45,hp:380},
  tchi:{g:.42,p:.36,hp:2400,mono:1},pop:{g:.55,p:-.45,hp:250},choeur:{g:.46,p:-.3,s:.4,hp:210,mono:1},brr:{g:.6,p:.15,s:.18,hp:140,mono:1}};
const SEC=['poum','clac','tss','toc','pop','cri','brr'];   /* les sons secs, qu'on arrondit un peu pour leur donner du corps */

/* ---------- 1. préparer une prise ---------- */
/* la note d'un son tenu, en hertz (0 s'il n'en a pas) : on cherche, en plusieurs endroits, le décalage auquel le son se ressemble le plus */
function hauteur(x,fe){const n=x.length,tmin=Math.floor(fe/620),tmax=Math.ceil(fe/62),W=Math.round(fe*.04);if(n<tmax+W+16)return 0;const R=[],d=new Float32Array(tmax+2),dn=new Float32Array(tmax+2);
  for(let k=0;k<6;k++){const deb=Math.floor((.12+.13*k)*(n-tmax-W-2));let cum=0;dn[0]=1;
    for(let tau=1;tau<=tmax+1;tau++){let s=0;for(let i=0;i<W;i+=2){const v=x[deb+i]-x[deb+i+tau];s+=v*v}d[tau]=s;cum+=s;dn[tau]=cum?s*tau/cum:1}
    let t=-1;for(let tau=tmin;tau<tmax;tau++)if(dn[tau]<.14){while(tau+1<tmax&&dn[tau+1]<dn[tau])tau++;t=tau;break}
    if(t<0){let m=1e9;for(let tau=tmin;tau<tmax;tau++)if(dn[tau]<m){m=dn[tau];t=tau}if(m>.38)continue}
    const a=dn[t-1],b=dn[t],c=dn[t+1],q=a-2*b+c,dx=q?clamp((a-c)/(2*q),-1,1):0;R.push(fe/(t+dx))}
  if(R.length<3)return 0;R.sort((a,b)=>a-b);return R[R.length>>1]}
/* x : la prise brute (Float32 de -1 à 1). Rend {x, fe, f0, midi, duree, niveau} ou rien si on n'entend rien. */
function prepare(x,fe,role){const G=ROLE[role],D=decoupe(x,fe,G.garde);if(D.max<.0008||D.fin-D.deb<fe*.03)return null;
  const n=D.fin-D.deb,y=new Float32Array(n),a=Math.exp(-TAU*(role==='poum'||role==='basse'?42:85)/fe);let p=0,q=0,max=0;
  for(let i=0;i<n;i++){const v=x[D.deb+i];q=a*(q+v-p);p=v;y[i]=q;if(Math.abs(q)>max)max=Math.abs(q)}
  if(max<.0006)return null;
  /* le niveau : sur la crête pour un son sec. Pour une voix, un claquement (un doigt sur le téléphone, un « p ») ferait baisser toute la phrase :
     on se règle alors sur son passage le plus fort de 120 ms, et la crête qui dépasse est arrondie */
  const sec=SEC.includes(role);let g=.92/max,arrondi=false;
  if(!sec){const w=Math.round(fe*.12),h=Math.round(fe*.03);let fort=0;for(let i=0;i+w<=n;i+=h){let s=0;for(let j=i;j<i+w;j++)s+=y[j]*y[j];if(s>fort)fort=s}
    const eff=Math.sqrt(fort/w);if(eff>0){const gv=Math.min(.26/eff,3.7/max);if(gv>g*1.02){g=gv;arrondi=true}}}
  const k=1.7,nk=Math.tanh(k),d0=Math.min(n>>2,Math.round(fe*.002)),d1=Math.min(n>>1,Math.round(fe*(role==='tss'?.012:.03)));
  for(let i=0;i<n;i++){let v=y[i]*g;if(sec)v=Math.tanh(v*k)/nk*.92;else if(arrondi){const u=Math.abs(v);if(u>.7)v=Math.sign(v)*(.7+.25*Math.tanh((u-.7)/.25))}y[i]=v*(i<d0?i/d0:1)*(n-i<=d1?(n-i)/d1:1)}
  const f0=G.note?hauteur(y,fe):0;return{x:y,fe,f0,midi:f0?69+12*Math.log2(f0/440):0,duree:n/fe,niveau:D.max}}

/* ---------- 2. les sons d'usine : ce que la machine joue quand une prise manque ---------- */
const USINE={};
function usine(role){if(USINE[role])return USINE[role];const fe=FE,G=ROLE[role],n=Math.round(fe*Math.min(G.garde,{poum:.34,clac:.24,tss:.07,basse:.8,voix:.8,cri:.3,toc:.1,tchi:.42,pop:.12,choeur:1,brr:.8,phrase:0}[role]??.3)),x=new Float32Array(n);
  let ph=0,b=0,f0=0,pv=0;const bruit=()=>Math.random()*2-1,/* une voyelle : des harmoniques, plus fortes près des formants F ; vib : un léger vibrato */
    harm=(t,f,F,vib=0)=>{let s=0;const ff=f*(1+vib*.012*Math.sin(TAU*5.2*t));pv+=TAU*ff/fe;for(let h=1;h*ff<5200;h++){let w=0;for(const[fc,l,a]of F)w+=a*Math.exp(-(((h*ff-fc)/l)**2));s+=w*Math.sin(h*pv)/Math.sqrt(h)}return s};
  for(let i=0;i<n;i++){const t=i/fe,r=i/n;let v=0;
    if(role==='poum'){ph+=TAU*(46+120*Math.exp(-t/.035))/fe;v=Math.sin(ph)*Math.exp(-t/.11)+(t<.004?bruit()*.4:0)}
    else if(role==='clac'){b+=(bruit()-b)*.75;v=(bruit()-b*.6)*.7*Math.exp(-t/.07)+Math.sin(TAU*196*t)*.5*Math.exp(-t/.04)}
    else if(role==='tss'){const w=bruit();v=(w-b)*.8*Math.exp(-t/.018);b=w}
    else if(role==='tchi'){const w=bruit();v=(w-b)*.7*Math.exp(-t/.13);b=w}
    else if(role==='toc'){v=(Math.sin(TAU*1150*t)+.5*Math.sin(TAU*2310*t))*.7*Math.exp(-t/.022)}
    else if(role==='pop'){ph+=TAU*(480+560*Math.exp(-t/.02))/fe;v=Math.sin(ph)*Math.exp(-t/.035)}
    else if(role==='basse'){f0=110;v=harm(t,f0,[[220,260,1],[700,400,.35]])*.5*Math.min(1,t/.012)*Math.exp(-t/.5)}
    else if(role==='voix'){f0=220;v=harm(t,f0,[[760,160,1],[1180,180,.7],[2600,300,.2]],1)*.42*Math.min(1,t/.03)*Math.min(1,(1-r)/.2)}
    else if(role==='choeur'){f0=330;v=harm(t,f0,[[330,160,1],[820,180,.45]],1)*.5*Math.min(1,t/.09)*Math.min(1,(1-r)/.3)}
    else if(role==='cri'){v=harm(t,300-60*r,[[600,180,1],[1900,300,.8],[2600,300,.3]])*.45*Math.min(1,t/.015)*Math.min(1,(1-r)/.4)+(t<.03?bruit()*.3:0)}
    else if(role==='brr'){b+=(bruit()-b)*.6;v=(bruit()-b*.5)*.5*(.5+.5*Math.sin(TAU*24*t))**2*(.4+.6*r)*Math.min(1,(1-r)/.08)}
    x[i]=v}
  let max=0;for(const v of x)if(Math.abs(v)>max)max=Math.abs(v);if(max)for(let i=0;i<n;i++)x[i]*=.85/max;
  return USINE[role]=n?{x,fe,f0,midi:f0?69+12*Math.log2(f0/440):0,duree:n/fe,niveau:1,usine:1}:null}

/* ---------- le moteur : tous les fils entre les sons et la sortie, pour un contexte audio donné (le vrai, ou celui du fichier) ---------- */
function reponse(ctx,d){const n=ctx.sampleRate*d|0,b=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const x=b.getChannelData(c);let v=0;for(let i=0;i<n;i++){const t=i/n,w=Math.random()*2-1;v+=(w-v)*(.6-.4*t);x[i]=v*Math.pow(1-t,2.6)*(i<ctx.sampleRate*.008?i/(ctx.sampleRate*.008):1)}}return b}
function moteur(ctx,o={}){const acc=o.acc??2,pas=o.pas||.125;
  const mix=ctx.createGain(),colle=ctx.createDynamicsCompressor(),mur=ctx.createDynamicsCompressor(),sortie=ctx.createGain();
  colle.threshold.value=-17;colle.knee.value=10;colle.ratio.value=3;colle.attack.value=.012;colle.release.value=.22;
  mur.threshold.value=-3.5;mur.knee.value=2;mur.ratio.value=18;mur.attack.value=.002;mur.release.value=.12;
  mix.connect(colle);colle.connect(mur);mur.connect(sortie);sortie.connect(o.dest||ctx.destination);sortie.gain.value=o.volume??1;
  const joueurs=ctx.createGain(),synth=ctx.createGain(),creux=ctx.createGain();joueurs.connect(mix);synth.connect(creux);creux.connect(mix);synth.gain.value=1;
  const salle=ctx.createConvolver(),rs=ctx.createGain();salle.buffer=reponse(ctx,1.25);rs.gain.value=.55;salle.connect(rs);rs.connect(mix);
  const echo=ctx.createDelay(1.5),ef=ctx.createBiquadFilter(),retour=ctx.createGain();echo.delayTime.value=pas*3;ef.type='lowpass';ef.frequency.value=2600;retour.gain.value=.36;echo.connect(ef);ef.connect(retour);retour.connect(echo);ef.connect(mix);
  const bb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);{const x=bb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}
  /* pour l'image : le niveau général (vumètres) et le grave (haut-parleurs) */
  let an=null,anG=null,tmp=null;if(!o.dest){an=ctx.createAnalyser();an.fftSize=1024;sortie.connect(an);const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=120;anG=ctx.createAnalyser();anG.fftSize=512;mix.connect(f);f.connect(anG);tmp=new Float32Array(1024)}
  const rms=a=>{if(!a)return 0;const t=tmp.subarray(0,a.fftSize);a.getFloatTimeDomainData(t);let s=0;for(let i=0;i<t.length;i++)s+=t[i]*t[i];return Math.sqrt(s/t.length)};
  const P=[];
  /* une piste : le son d'un joueur (ou d'usine), ses filtres, sa place */
  function piste(i,role,son){const R=REGL[role],p={i,role,son,buf:null,midi:son?son.midi:0,entree:ctx.createGain(),der:null};P[i]=p;if(!son||!son.x)return p;
    p.buf=ctx.createBuffer(1,son.x.length,son.fe);p.buf.copyToChannel(son.x,0);let n=p.entree;
    if(R.hp){const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=R.hp;n.connect(f);n=f}if(R.lp){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=R.lp;n.connect(f);n=f}
    const g=ctx.createGain();g.gain.value=R.g*(son.usine?.8:1);n.connect(g);
    if(ctx.createStereoPanner){const s=ctx.createStereoPanner();s.pan.value=R.p||0;g.connect(s);s.connect(joueurs)}else g.connect(joueurs);
    if(R.s){const w=ctx.createGain();w.gain.value=R.s;g.connect(w);w.connect(salle)}p.vEcho=ctx.createGain();p.vEcho.gain.value=R.e||0;g.connect(p.vEcho);p.vEcho.connect(echo);return p}
  /* de combien décaler la lecture pour tomber sur la note n : la basse toujours sous la note chantée, les voix au plus près d'elle */
  function vitesse(p,n){if(n==null||!ROLE[p.role].note)return 1;const m=p.midi||(p.role==='basse'?45:67);const d=p.role==='basse'?-((((m-n)%12)+12)%12):((((n-m+6)%12)+12)%12)-6;return Math.pow(2,d/12)}
  function enveloppe(g,t,v,a,d){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d)}
  function osc(type,f,t,fin,dest,desac=0){const o=ctx.createOscillator();o.type=type;o.frequency.value=f;if(desac)o.detune.value=desac;o.connect(dest);o.start(t);o.stop(fin);return o}
  const hz=n=>440*Math.pow(2,(n-69)/12);
  /* jouer la piste i à l'instant t. e : {v, n, l (pas), echo} */
  function son(i,t,e={}){const p=P[i];if(!p)return;const R=REGL[p.role],v=e.v??1;
    if(acc){/* ce que la machine ajoute sous le son du joueur */
      if(p.role==='poum'){const g=ctx.createGain(),o=ctx.createOscillator();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(46,t+.09);enveloppe(g,t,.8*v,.004,.3);o.connect(g);g.connect(mix);o.start(t);o.stop(t+.4);
        creux.gain.setValueAtTime(.4,t);creux.gain.linearRampToValueAtTime(1,t+pas*3.2)}
      else if(p.role==='clac'){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=bb;f.type='bandpass';f.frequency.value=1750;f.Q.value=.8;enveloppe(g,t,.15*v,.002,.1);s.connect(f);f.connect(g);g.connect(mix);s.start(t,Math.random());s.stop(t+.15)}
      else if(p.role==='basse'&&e.n!=null){const g=ctx.createGain(),n=33+((((e.n-33)%12)+12)%12),d=Math.max(.08,(e.l||2)*pas*.92);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3*v,t+.012);g.gain.setValueAtTime(.3*v,t+d-.04);g.gain.linearRampToValueAtTime(0,t+d);g.connect(synth);osc('sine',hz(n),t,t+d+.02,g);const g2=ctx.createGain();g2.gain.value=.22;g2.connect(g);osc('triangle',hz(n+12),t,t+d+.02,g2)}}
    if(!p.buf)return;
    const s=ctx.createBufferSource(),g=ctx.createGain(),k=vitesse(p,e.n);s.buffer=p.buf;s.playbackRate.value=k;let fin=t+p.buf.duration/k;g.gain.setValueAtTime(v,t);
    if(e.l){const f=t+e.l*pas;if(f<fin){g.gain.setValueAtTime(v,Math.max(t,f-.03));g.gain.linearRampToValueAtTime(0,f);fin=f}}
    if(R.mono&&p.der&&p.der.fin>t){const q=p.der.g.gain;try{q.cancelScheduledValues(t);q.setTargetAtTime(0,t,.006)}catch(_){}}
    s.connect(g);g.connect(p.entree);if(e.echo){const w=ctx.createGain();w.gain.value=.5;g.connect(w);w.connect(echo)}s.start(t);s.stop(fin+.06);p.der={g,fin}}
  /* les sons de la machine seule */
  function synthe(e,t){const v=e.v??1;if(acc<2&&(e.y==='nappe'||e.y==='piano'))return;
    if(e.y==='nappe'){const d=e.l*pas,f=ctx.createBiquadFilter(),g=ctx.createGain();f.type='lowpass';f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(900+600*v,t+d*.5);f.frequency.linearRampToValueAtTime(600,t+d);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05*v,t+.09);g.gain.setValueAtTime(.05*v,t+d-.05);g.gain.linearRampToValueAtTime(0,t+d+.12);f.connect(g);g.connect(synth);for(const n of e.notes){osc('sawtooth',hz(n),t,t+d+.15,f,7);osc('sawtooth',hz(n),t,t+d+.15,f,-7)}}
    else if(e.y==='piano'){const f=ctx.createBiquadFilter(),g=ctx.createGain(),w=ctx.createGain();f.type='lowpass';f.frequency.value=2500;enveloppe(g,t,.085*v,.005,.34);f.connect(g);g.connect(synth);w.gain.value=.25;g.connect(w);w.connect(salle);
      const q=ctx.createGain();q.gain.value=.22;q.connect(f);for(const n of e.notes){osc('triangle',hz(n),t,t+.4,f);osc('square',hz(n),t,t+.4,q)}}
    else if(e.y==='montee'){if(!acc)return;const d=e.l*pas,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=bb;s.loop=true;f.type='bandpass';f.Q.value=1.6;f.frequency.setValueAtTime(350,t);f.frequency.exponentialRampToValueAtTime(7500,t+d);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2*v,t+d-.02);g.gain.linearRampToValueAtTime(0,t+d+.02);s.connect(f);f.connect(g);g.connect(mix);s.start(t);s.stop(t+d+.05)}
    else if(e.y==='impact'){if(!acc)return;const g=ctx.createGain(),o=ctx.createOscillator();o.frequency.setValueAtTime(62,t);o.frequency.exponentialRampToValueAtTime(36,t+.8);enveloppe(g,t,.6*v,.004,.9);o.connect(g);g.connect(mix);o.start(t);o.stop(t+1.1);
      const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),h=ctx.createGain();s.buffer=bb;f.type='highpass';f.frequency.value=2600;enveloppe(h,t,.17*v,.004,1.5);s.connect(f);f.connect(h);h.connect(mix);const w=ctx.createGain();w.gain.value=.5;h.connect(w);w.connect(salle);s.start(t);s.stop(t+1.8)}}
  function lance(e,t){if(e.y)synthe(e,t);else son(e.i,t,e)}
  return{ctx,piste,son,synthe,lance,sortie,P,niveau:()=>rms(an),grave:()=>rms(anG),
    ferme(d=.25){try{sortie.gain.cancelScheduledValues(ctx.currentTime);sortie.gain.setTargetAtTime(0,ctx.currentTime,d/3);setTimeout(()=>{try{sortie.disconnect()}catch(_){}},d*1000+400)}catch(_){}}}}

/* ---------- 3. le vrai son de l'écran ---------- */
let ctx=null;
function ouvre(){if(!ctx)ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});if(ctx.state!=='running')ctx.resume().catch(()=>{});return ctx}
const marche=()=>!!ctx&&ctx.state==='running';
/* l'heure du son qu'on entend en ce moment (le son demandé met un peu de temps à sortir) */
const entendu=()=>ctx?ctx.currentTime-(ctx.outputLatency||0):0;
/* petits sons de l'interface : jamais pendant les enregistrements */
let mUI=null;const ui=()=>{if(!marche())return null;if(!mUI||mUI.ctx!==ctx){mUI=moteur(ctx,{acc:2,volume:.7});ROLES.forEach((r,i)=>mUI.piste(i,r,usine(r)))}return mUI};
const UI={
  pad(i,v=.8){const m=ui();if(m)m.son([0,2,1,7,9,8,3,4,10,6,11,5][i%12],ctx.currentTime+.01,{v})},
  touche(){const m=ui();if(m)m.son(7,ctx.currentTime+.01,{v:.6})},
  pret(){const m=ui();if(m)m.son(9,ctx.currentTime+.01,{v:.6})},
  depart(){const m=ui();if(!m)return;const t=ctx.currentTime+.02;[0,.5,1,1.5].forEach((d,k)=>m.son(7,t+d,{v:k===3?1:.6}));m.son(0,t+2,{v:1});m.son(1,t+2,{v:1})},
  charge(){const m=ui();if(!m)return;const t=ctx.currentTime+.02;for(let k=0;k<8;k++)m.son(2,t+k*.09,{v:.4+k*.07});m.synthe({y:'montee',l:8,v:.8},t)},
  fin(){const m=ui();if(!m)return;const t=ctx.currentTime+.02;[[57,61,64],[59,62,66],[61,64,69,73]].forEach((n,k)=>m.synthe({y:'piano',notes:n,v:1.2},t+k*.22));m.synthe({y:'impact',v:.6},t+.44)}};

/* jouer une partition. sons : [{role, son}] par piste ; o : {acc, volume, boucle}. Rend de quoi suivre et arrêter le morceau. */
function joue(Pt,sons,o={}){ouvre();const m=moteur(ctx,{acc:o.acc??2,pas:Pt.pas,volume:o.volume??1});sons.forEach((q,i)=>m.piste(i,q.role,q.son));
  const T0=ctx.currentTime+.5,ev=Pt.ev,H=sons.map(()=>[]),vivants=[];let k=0,fini=false,derK=0;
  /* pour l'image : les instants où chaque piste frappe, et où la machine frappe fort */
  const marque=(i,t,v)=>{const L=H[i];if(L){let j=L.length;while(j&&L[j-1][0]>t)j--;L.splice(j,0,[t,v])}};
  function avance(){if(fini)return;const h=ctx.currentTime+.35;for(;k<ev.length;k++){const e=ev[k],t=T0+Pt.t(e.s);if(t>h)break;if(t<ctx.currentTime-.05)continue;m.lance(e,Math.max(t,ctx.currentTime));if(e.y===undefined)marque(e.i,t-T0,e.v??1)}
    if(k>=ev.length&&ctx.currentTime>T0+Pt.duree+1.5)arrete(.4)}
  const minuterie=setInterval(avance,45);avance();
  function arrete(d=.25){if(fini)return;fini=true;clearInterval(minuterie);m.ferme(d)}
  return{T0,m,H,vivants,get fini(){return fini},temps:()=>entendu()-T0,arrete,
    /* la force de la dernière frappe de la piste i à l'instant t, éteinte en « d » secondes */
    eclat(i,t,d=.16){const L=H[i];if(!L)return 0;let j=L.length-1;while(j>=0&&L[j][0]>t)j--;return j<0?0:L[j][1]*Math.exp(-(t-L[j][0])/d)},
    /* un téléphone tape pendant le bœuf : le son part au prochain pas de la grille (double croche pour les sons secs, croche pour les autres) */
    tape(i,quand){if(fini||!m.P[i])return-1;const p=m.P[i],lent=!SEC.includes(p.role)&&p.role!=='tss'&&p.role!=='tchi',g=lent?2:1,t=Math.max(quand,ctx.currentTime+.012)-T0;let s=Math.ceil(t/Pt.pas/g-.08)*g;
      const mes=s>>4,ac=Pt.style.acc[(mes-(sectionA(Pt,mes).S.m))%4],cle=i+':'+s;if(vivants.some(q=>q.c===cle))return s;
      const n=!ROLE[p.role].note?undefined:p.role==='basse'?ac[0]:ac[0]+24+[0,ac[1]==='m'?3:4,7][(derK++)%3],e={i,s,v:1,n,l:lent?g*2:undefined};vivants.push({c:cle,...e});m.lance(e,T0+Pt.t(s));marque(i,Pt.t(s),1);return s}}}
/* le même morceau, calculé d'un coup : rend un fichier WAV (Blob). vivants : ce qui a été tapé pendant le bœuf. */
async function fichier(Pt,sons,o={},vivants=[]){const fe=44100,C=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new C(2,Math.ceil(fe*(Pt.duree+2.6)),fe),m=moteur(c,{acc:o.acc??2,pas:Pt.pas,dest:c.destination,volume:.9});
  sons.forEach((q,i)=>m.piste(i,q.role,q.son));const tous=Pt.ev.concat(vivants.map(v=>({i:v.i,s:v.s,v:v.v,n:v.n,l:v.l}))).sort((a,b)=>a.s-b.s),D0=.3,TR=2;let k=0;
  /* le graphe est rempli par tranches de deux secondes, le calcul s'arrêtant un instant à chaque fois : des milliers de sons posés d'avance le ralentiraient */
  const pose=h=>{for(;k<tous.length;k++){const t=D0+Pt.t(tous[k].s);if(t>=h)break;m.lance(tous[k],t)}};pose(TR);
  for(let h=TR-.25;h<Pt.duree+2.3;h+=TR){const lim=h+.25+TR;c.suspend(h).then(()=>{pose(lim);c.resume()})}
  const b=await c.startRendering(),n=b.length,G=b.getChannelData(0),D=b.getChannelData(1),o_=new DataView(new ArrayBuffer(44+n*4)),txt=(p,s)=>{for(let i=0;i<s.length;i++)o_.setUint8(p+i,s.charCodeAt(i))};
  txt(0,'RIFF');o_.setUint32(4,36+n*4,true);txt(8,'WAVEfmt ');o_.setUint32(16,16,true);o_.setUint16(20,1,true);o_.setUint16(22,2,true);o_.setUint32(24,fe,true);o_.setUint32(28,fe*4,true);o_.setUint16(32,4,true);o_.setUint16(34,16,true);txt(36,'data');o_.setUint32(40,n*4,true);
  for(let i=0;i<n;i++){o_.setInt16(44+i*4,clamp(G[i],-1,1)*32767,true);o_.setInt16(46+i*4,clamp(D[i],-1,1)*32767,true)}
  return new Blob([o_.buffer],{type:'audio/wav'})}
/* la boucle qui tourne en sourdine pendant le vote : les quatre premières mesures du groove, répétées */
function boucle(Pt,sons,o={}){const S=Pt.sections.find(q=>q.c==='groove'),s0=S.m*16,base=Pt.ev.filter(e=>e.s>=s0&&e.s<s0+64&&e.y!=='impact'&&(e.i===undefined||!['cri','phrase','brr'].includes(sons[e.i].role))),ev=[],n=Math.ceil(100/(64*Pt.pas));
  for(let r=0;r<n;r++)for(const e of base)ev.push({...e,s:e.s-s0+r*64});return joue({...Pt,ev,duree:n*64*Pt.pas},sons,{...o,volume:o.volume??.4})}
return{ouvre,marche,entendu,prepare,usine,hauteur,joue,boucle,fichier,UI,moteur,REGL,get ctx(){return ctx}}})();
