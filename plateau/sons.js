/* Le grand plateau télé : la musique, les jingles et le public. Les fichiers de son/ sont composés et rendus par outils/musique.py ;
   les douze buzzers (un par couleur) sont fabriqués ici par le navigateur. Rien ne joue avant le premier geste sur la page (règle des navigateurs). */
const SONS=(()=>{
  const COURTS=['generique','annonce','question','attente','roulement','bon','perdu','faux','jackpot','montee','depart','gong','finale','victoire','explosion','pompe','entree','photo','tic','tac','pose','jeton','givre','joker','volet','indice'];
  /* durée exacte d'un tour, en secondes ; chaque fichier commence et finit par MARGE secondes de la musique voisine, la boucle se referme sans trou */
  const TOURS={salle:32*60/108,reflexion:32*60/116,indices:32*60/104,eclair:32*60/156,mise:32*60/116,classement:32*60/122,pression:32*60/126,pression2:32*60/144,fin:32*60/118,public:9},MARGE=.12;
  let ac=null,sortie=null,gB=null,gP=null,cour=null,voulu=null,niv=0,baisse=0;const buf={},attente={};
  const t=()=>ac.currentTime;
  function charge(n,f){return attente[n]??=fetch('son/'+f+'.mp3').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>buf[n]=b).catch(()=>{delete attente[n]})}
  function demarre(){if(ac){if(ac.state==='suspended')ac.resume();return}
    try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    const co=ac.createDynamicsCompressor();co.threshold.value=-12;co.ratio.value=5;co.attack.value=.004;co.release.value=.18;sortie=ac.createGain();sortie.gain.value=.95;sortie.connect(co).connect(ac.destination);
    gB=ac.createGain();gB.connect(sortie);gP=ac.createGain();gP.gain.value=0;gP.connect(sortie);
    for(const n of COURTS)charge(n,n);charge('b_public','b_public').then(()=>{const b=buf.b_public;if(!b)return;const s=tourne(b,TOURS.public);s.connect(gP);s.start(0,MARGE)});
    if(voulu)charge('b_'+voulu.n,'b_'+voulu.n).then(lance);for(const n in TOURS)if(n!=='public')charge('b_'+n,'b_'+n)}
  function tourne(b,d){const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=MARGE;s.loopEnd=MARGE+d;return s}
  function lance(){if(!ac||!voulu||cour&&cour.n===voulu.n)return;const b=buf['b_'+voulu.n];if(!b){charge('b_'+voulu.n,'b_'+voulu.n).then(()=>buf['b_'+(voulu&&voulu.n)]&&lance());return}
    const s=tourne(b,TOURS[voulu.n]),g=ac.createGain();g.gain.setValueAtTime(0,t());g.gain.linearRampToValueAtTime(voulu.v,t()+.12);s.connect(g).connect(gB);s.start(0,MARGE);cour={n:voulu.n,s,g}}
  function boucle(n,v=.5){voulu=n?{n,v}:null;if(cour&&(!n||cour.n!==n)){const x=cour;cour=null;if(ac){x.g.gain.cancelScheduledValues(t());x.g.gain.setTargetAtTime(0,t(),.09);x.s.stop(t()+.6)}}if(n&&ac)lance()}
  function joue(n,v=1){if(!ac)return;const b=buf[n];if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=v;s.connect(g).connect(sortie);s.start();
    /* un jingle passe devant la musique de fond */
    if(b.duration>1.2&&t()+b.duration>baisse){baisse=t()+Math.min(b.duration,3);gB.gain.cancelScheduledValues(t());gB.gain.setTargetAtTime(.45,t(),.03);gB.gain.setTargetAtTime(1,baisse-.4,.25)}}
  function foule(x){if(!ac||Math.abs(x-niv)<.02&&x>0||x===niv)return;niv=x;gP.gain.setTargetAtTime(x<=0?0:.62*x**1.25,t(),x>.5?.08:.3)}
  /* les buzzers : un son par couleur, pour reconnaître le candidat à l'oreille */
  function note(f,d,v,ty='sawtooth',q=0,vers=0,fl=0){const o=ac.createOscillator(),g=ac.createGain(),T=t()+q;o.type=ty;o.frequency.setValueAtTime(f,T);if(vers)o.frequency.exponentialRampToValueAtTime(vers,T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.008);g.gain.setValueAtTime(v,T+d*.7);g.gain.exponentialRampToValueAtTime(.001,T+d);let n=o;if(fl){const F=ac.createBiquadFilter();F.type='lowpass';F.frequency.value=fl;o.connect(F);n=F}n.connect(g).connect(sortie);o.start(T);o.stop(T+d+.02);return o}
  function cloche(f,d,v,q=0){for(const[k,a,e]of[[1,1,1],[2.76,.5,.6],[5.4,.25,.35],[8.9,.12,.2]]){const o=ac.createOscillator(),g=ac.createGain(),T=t()+q;o.frequency.value=f*k;g.gain.setValueAtTime(v*a,T);g.gain.exponentialRampToValueAtTime(.0008,T+d*e);o.connect(g).connect(sortie);o.start(T);o.stop(T+d*e+.02)}}
  function coin(f,q){const T=t()+q,o=ac.createOscillator(),F=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f*1.15,T);o.frequency.exponentialRampToValueAtTime(f*.82,T+.2);F.type='bandpass';F.Q.value=5;F.frequency.setValueAtTime(900,T);F.frequency.linearRampToValueAtTime(1700,T+.07);F.frequency.linearRampToValueAtTime(800,T+.2);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(1.1,T+.02);g.gain.exponentialRampToValueAtTime(.001,T+.23);o.connect(F).connect(g).connect(sortie);o.start(T);o.stop(T+.25)}
  const BUZZ=[
    ()=>{for(const q of[0,.17]){note(392,q?.42:.12,.2,'sawtooth',q,0,2600);note(494,q?.42:.12,.2,'sawtooth',q,0,2600)}},                 // klaxon
    ()=>{coin(330,0);coin(300,.24);coin(330,.46)},                                                                                       // canard
    ()=>{for(let i=0;i<9;i++)cloche(2100,.5,.16,i*.055)},                                                                               // sonnette de vélo
    ()=>{for(let i=0;i<6;i++)note(150+i*14,.12,.34*(1-i*.12),'triangle',i*.1,420+i*30)},                                                  // ressort
    ()=>{note(98,.95,.3,'sawtooth',0,94,800);note(147,.95,.22,'sawtooth',0,141,800)},                                                   // corne de brume
    ()=>{for(const q of[0,.14,.28])note(2400,.16,.2,'square',q,160)},                                                                     // laser
    ()=>{for(const q of[0,.16,.32]){note(562,.13,.22,'square',q,0,3000);note(845,.13,.18,'square',q,0,3000)}},                             // cloche de vache
    ()=>{for(let i=0;i<3;i++){note(660,.17,.2,'square',i*.32,0,2400);note(880,.17,.2,'square',i*.32+.16,0,2400)}},                         // sirène deux tons
    ()=>{for(const f of[523,659,784])note(f,.1,.14,'sawtooth',0,0,3200);for(const f of[523,659,784,1046])note(f,.6,.14,'sawtooth',.16,0,3200)}, // fanfare
    ()=>{for(let i=0;i<14;i++)cloche(i%2?1480:1180,.12,.2,i*.045)},                                                                     // vieux téléphone
    ()=>{for(let i=0;i<16;i++)note(2350+(i%2)*170,.045,.2,'sine',i*.036)},                                                                // sifflet à roulette
    ()=>{note(130,.6,.24,'square',0,0,1500);note(137,.6,.24,'sawtooth',0,0,1500)}];                                                     // buzzer de plateau
  return{demarre,joue,boucle,foule,buzzer(i){if(!ac)return;gB.gain.setTargetAtTime(.45,t(),.02);gB.gain.setTargetAtTime(1,t()+.8,.2);BUZZ[(i|0)%BUZZ.length]()},get pret(){return!!ac&&ac.state==='running'},etat:()=>({ac:ac&&ac.state,charges:Object.keys(buf).length,boucle:cour&&cour.n,voulu:voulu&&voulu.n,niv})}})();
