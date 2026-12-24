/* Les Oscars de la soirée : la musique de la cérémonie. Les fichiers de son/ sont composés et rendus par outils/musique.py.
   Rien ne joue avant le premier geste sur la page (règle des navigateurs) ; chaque écran a son bouton pour se taire. */
const SONS=(()=>{
  const COURTS=['ouverture','categorie','nomme','egalite','roulement','gagnant','bravo','sortie','final','tic','ting'],TOURS={discours:10},MARGE=.12;
  let ac=null,sortie=null,sourd=false,muet=false;const buf={},attente={},tourne={},voulu={};
  const t=()=>ac.currentTime,niveau=()=>muet?0:sourd?.0001:.95;
  const charge=n=>attente[n]??=fetch('son/'+n+'.mp3').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>buf[n]=b).catch(()=>{delete attente[n]});
  function ouvre(){if(ac){if(ac.state==='suspended')ac.resume();return}
    try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    const co=ac.createDynamicsCompressor();co.threshold.value=-10;co.ratio.value=4;co.attack.value=.004;co.release.value=.2;sortie=ac.createGain();sortie.gain.value=niveau();sortie.connect(co).connect(ac.destination);
    for(const n of COURTS)charge(n);for(const n in TOURS)charge('b_'+n).then(()=>voulu[n]&&boucle(n,voulu[n]))}
  function joue(n,v=1){if(!ac||muet||sourd)return;const b=buf[n];if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=v;s.connect(g).connect(sortie);s.start()}
  function boucle(n,v=.4){voulu[n]=v;if(!ac||tourne[n])return;const b=buf['b_'+n];if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;s.loopStart=MARGE;s.loopEnd=MARGE+TOURS[n];
    g.gain.setValueAtTime(0,t());g.gain.linearRampToValueAtTime(v,t()+.8);s.connect(g).connect(sortie);s.start(0,MARGE);tourne[n]={s,g}}
  function coupe(n,d=.25){delete voulu[n];const x=tourne[n];if(!x)return;delete tourne[n];x.g.gain.cancelScheduledValues(t());x.g.gain.setTargetAtTime(0,t(),d/3);x.s.stop(t()+d+.3)}
  const regle=()=>{if(sortie)sortie.gain.setTargetAtTime(niveau(),t(),.15)};
  return{ouvre,joue,boucle,coupe,sourdine(x){sourd=!!x;regle()},get muet(){return muet},set muet(x){muet=!!x;regle()},get pret(){return!!ac&&ac.state==='running'}};
})();
