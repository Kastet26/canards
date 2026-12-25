/* Le sondage en or massif : la musique et les bruitages. Les fichiers de son/ sont composés et rendus par outils/musique.py.
   Rien ne joue avant le premier geste sur la page (règle des navigateurs) : le bouton « Plein écran et son », un clic ou une touche. */
const SONS=(()=>{
  const COURTS=['generique','annonce','roulement','bon','toc','piege','clac','pose','piece','tic','entree','tour','gong','victoire'];
  /* durée exacte d'un tour, en secondes ; chaque fichier commence et finit par MARGE secondes de la musique voisine, la boucle se referme sans trou */
  const TOURS={attente:32*60/116,sondage:16*60/100,jeu:32*60/108,finale:32*60/150},MARGE=.12;
  let ac=null,sortie=null,gB=null,cour=null,voulu=null,baisse=0;const buf={},attente={};
  const t=()=>ac.currentTime;
  function charge(n,f){return attente[n]??=fetch('son/'+f+'.mp3').then(r=>r.arrayBuffer()).then(a=>ac.decodeAudioData(a)).then(b=>buf[n]=b).catch(()=>{delete attente[n]})}
  function demarre(){if(ac){if(ac.state==='suspended')ac.resume();return}
    try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    const co=ac.createDynamicsCompressor();co.threshold.value=-12;co.ratio.value=5;co.attack.value=.004;co.release.value=.18;sortie=ac.createGain();sortie.gain.value=.95;sortie.connect(co).connect(ac.destination);
    gB=ac.createGain();gB.connect(sortie);for(const n of COURTS)charge(n,n);
    if(voulu)charge('b_'+voulu.n,'b_'+voulu.n).then(lance);for(const n in TOURS)charge('b_'+n,'b_'+n)}
  function tourne(b,d){const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=MARGE;s.loopEnd=MARGE+d;return s}
  function lance(){if(!ac||!voulu||cour&&cour.n===voulu.n)return;const b=buf['b_'+voulu.n];if(!b){charge('b_'+voulu.n,'b_'+voulu.n).then(()=>buf['b_'+(voulu&&voulu.n)]&&lance());return}
    const s=tourne(b,TOURS[voulu.n]),g=ac.createGain();g.gain.setValueAtTime(0,t());g.gain.linearRampToValueAtTime(voulu.v,t()+.15);s.connect(g).connect(gB);s.start(0,MARGE);cour={n:voulu.n,s,g}}
  function boucle(n,v=.5){voulu=n?{n,v}:null;if(cour&&(!n||cour.n!==n)){const x=cour;cour=null;if(ac){x.g.gain.cancelScheduledValues(t());x.g.gain.setTargetAtTime(0,t(),.09);x.s.stop(t()+.6)}}if(n&&ac)lance()}
  function joue(n,v=1){if(!ac)return;const b=buf[n];if(!b)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=v;s.connect(g).connect(sortie);s.start();
    /* un jingle passe devant la musique de fond */
    if(b.duration>1.2&&t()+b.duration>baisse){baisse=t()+Math.min(b.duration,3);gB.gain.cancelScheduledValues(t());gB.gain.setTargetAtTime(.4,t(),.03);gB.gain.setTargetAtTime(1,baisse-.4,.25)}}
  return{demarre,joue,boucle,actif:()=>!!ac,charges:()=>Object.keys(buf).sort(),enBoucle:()=>cour&&cour.n}
})();
