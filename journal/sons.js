/* Le journal télévisé fou : le générique, les virgules et les ambiances. Les fichiers de son/ sont composés et rendus par outils/musique.py ;
   le top horaire, le « pop » et l'entrée d'un invité sont fabriqués ici par le navigateur. Rien ne joue avant le premier geste sur la page (règle des navigateurs). */
const SONS=(()=>{
  const COURTS=['generique','virgule','rire','fin','podium','applaudissements','sport','meteo','debat','rue','expert'];
  /* durée exacte d'un tour, en secondes ; chaque fichier commence et finit par MARGE secondes de la musique voisine, la boucle se referme sans trou */
  const TOURS={tapis:32*60/120,vote:32*60/112},MARGE=.12;
  let ac=null,sortie=null,gB=null,cour=null,voulu=null,baisse=0;const buf={},attente={};
  const t=()=>ac.currentTime;
  function charge(n){return attente[n]??=fetch('son/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>buf[n]=b).catch(()=>{delete attente[n]})}
  function demarre(){if(ac){if(ac.state==='suspended')ac.resume();return}
    try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    const co=ac.createDynamicsCompressor();co.threshold.value=-12;co.ratio.value=5;co.attack.value=.004;co.release.value=.18;sortie=ac.createGain();sortie.gain.value=.95;sortie.connect(co).connect(ac.destination);
    gB=ac.createGain();gB.connect(sortie);for(const n of COURTS)charge(n);for(const n in TOURS)charge('b_'+n);if(voulu)lance()}
  function lance(){if(!ac||!voulu||(cour&&cour.n===voulu.n))return;const n=voulu.n,b=buf['b_'+n];if(!b){charge('b_'+n).then(()=>{if(voulu&&voulu.n===n&&buf['b_'+n])lance()});return}
    const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.loopStart=MARGE;s.loopEnd=MARGE+TOURS[n];g.gain.setValueAtTime(0,t());g.gain.linearRampToValueAtTime(voulu.v,t()+.3);s.connect(g).connect(gB);s.start(0,MARGE);cour={n,s,g}}
  function boucle(n,v=.4){if(voulu&&n&&voulu.n===n){voulu.v=v;if(cour&&cour.n===n&&ac)cour.g.gain.setTargetAtTime(v,t(),.3);return}voulu=n?{n,v}:null;
    if(cour&&(!n||cour.n!==n)){const x=cour;cour=null;if(ac){x.g.gain.cancelScheduledValues(t());x.g.gain.setTargetAtTime(0,t(),.12);x.s.stop(t()+.8)}}if(n&&ac)lance()}
  function joue(n,v=1){if(!ac)return;const b=buf[n];if(!b){charge(n);return}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=v;s.connect(g).connect(sortie);s.start();
    /* un jingle passe devant la musique de fond */
    if(b.duration>1.2&&t()+b.duration>baisse){baisse=t()+Math.min(b.duration,9);gB.gain.cancelScheduledValues(t());gB.gain.setTargetAtTime(.25,t(),.03);gB.gain.setTargetAtTime(1,baisse-.5,.4)}}
  function note(f,d,v,ty='sine',q=0,vers=0){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),T=t()+q;o.type=ty;o.frequency.setValueAtTime(f,T);if(vers)o.frequency.exponentialRampToValueAtTime(vers,T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.008);g.gain.setValueAtTime(v,T+d*.7);g.gain.exponentialRampToValueAtTime(.001,T+d);o.connect(g).connect(sortie);o.start(T);o.stop(T+d+.02)}
  return{demarre,joue,boucle,top(){note(1000,.09,.16)},gong(){note(784,.5,.2,'triangle');note(1175,.7,.12,'sine',.06)},pop(){note(520,.12,.2,'triangle',0,900)},entree(){note(660,.12,.14,'triangle');note(990,.2,.14,'triangle',.11)},
    get pret(){return!!ac&&ac.state==='running'},etat:()=>({ac:ac&&ac.state,charges:Object.keys(buf).length,boucle:cour&&cour.n,voulu:voulu&&voulu.n})}})();
