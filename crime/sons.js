/* La scène de crime : tous les sons sont fabriqués ici (Web Audio), rien à télécharger. Pas de voix.
   Pendant la fouille, une contrebasse de film noir marche toute seule ; elle presse le pas dans la dernière minute. */
const SONS=(()=>{
let ac=null,sortie=null,bruitB=null,amb=null;
const t=()=>ac.currentTime;
function ouvre(){if(ac){ac.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;sortie=ac.createGain();sortie.gain.value=.85;sortie.connect(comp);comp.connect(ac.destination);
  bruitB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bruitB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
function note(type,f0,f1,d,vol,quand=0,att=.005){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),T=t()+quand;o.type=type;o.frequency.setValueAtTime(f0,T);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+att);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g);g.connect(sortie);o.start(T);o.stop(T+d+.05)}
function souffle(f0,f1,d,vol,quand=0,q=1,type='lowpass'){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),T=t()+quand;s.buffer=bruitB;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,T);f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(vol,T+.012);g.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(f);f.connect(g);g.connect(sortie);s.start(T,Math.random());s.stop(T+d+.05)}
/* la contrebasse : une corde pincée, grave et ronde */
function basse(f,quand,vol=.3){note('triangle',f*1.02,f,.5,vol,quand,.012);note('sine',f*2,f*2,.16,vol*.3,quand,.004);souffle(900,200,.03,vol*.2,quand,1)}
function balai(quand,vol=.05,d=.16){souffle(5200,3600,d,vol,quand,.8,'bandpass')}
function vibra(f,quand,vol=.07){note('sine',f,f,1.4,vol,quand,.006);note('sine',f*4,f*4,.3,vol*.25,quand,.003)}
/* ré mineur, douze mesures qui tournent : la marche du détective */
const RE=73.42,DEMI=n=>RE*Math.pow(2,n/12);
const MARCHE=[[0,3,5,6],[7,5,3,2],[0,3,5,7],[10,9,7,5],[5,8,10,11],[12,10,8,5],[0,3,5,6],[7,10,12,10],[7,5,4,2],[5,3,2,-2],[0,3,7,5],[3,2,-2,-1]];
const THEME=[[0,0,17],[0,2.5,15],[1,0,12],[2,1,10],[3,0,12],[3,2.5,8],[4,0,15],[5,1.5,17],[6,0,12],[7,2,10],[8,0,14],[9,1,12],[10,0,5],[10,2,8],[11,1,9]];
function ambiance(mode){if(!ac)return;if(!mode){if(amb){clearInterval(amb.h);amb=null}return}
  if(amb){amb.mode=mode;return}
  amb={mode,pas:0,quand:t()+.15,h:setInterval(()=>{if(!ac||!amb)return;
    while(amb.quand<t()+.35){const bpm=amb.mode>1?132:96,d=60/bpm,k=amb.pas,mes=(k>>2)%12,tps=k&3,q=amb.quand-t();
      basse(DEMI(MARCHE[mes][tps]),q,.26);if(tps&1)balai(q,.05);else balai(q,.022,.3);balai(q+d*.66,.018,.05);
      for(const[m,b,n]of THEME)if(m===mes&&Math.floor(b)===tps&&((k>>2)/12|0)%2===0)vibra(DEMI(n+12),q+(b%1)*d,.05);
      if(amb.mode>1&&tps===0)note('square',1568,1568,.05,.03,q);
      amb.pas++;amb.quand+=d}},90)}}
return{get ac(){return ac},ouvre,ambiance,
  touche(n=0){const G=[294,349,392,440,523,587];note('sine',G[n%6],G[n%6],.32,.16);note('triangle',G[n%6]*2,G[n%6]*2,.2,.05)},
  /* une piste trouvée : le flash d'un appareil photo et un petit éclat */
  trouve(){souffle(7000,900,.09,.2,0,1,'highpass');note('sine',1175,1175,.3,.12,.05);note('sine',1760,1760,.4,.1,.14)},
  /* l'analyse a parlé : l'imprimante du labo et trois notes qui montent */
  analyse(){for(let i=0;i<7;i++)souffle(3200,2600,.03,.07,i*.045,6,'bandpass');[587,740,880].forEach((f,i)=>note('triangle',f,f,.34,.15,.34+i*.11));note('sine',1760,1760,.6,.06,.67)},
  /* une trace de la victime : ça ne sert à rien, petit soupir */
  rate(){note('triangle',392,330,.22,.14);note('triangle',330,262,.4,.14,.2)},
  /* une fausse piste : le coup de trombone qui se moque gentiment */
  leurre(){note('sawtooth',233,220,.22,.07);note('sawtooth',220,165,.5,.08,.24);note('sine',110,82,.5,.1,.24)},
  /* le légiste donne un coup de pouce : deux notes de téléphone ancien */
  aide(){for(let i=0;i<2;i++)for(let k=0;k<5;k++)note('sine',k&1?1245:1568,k&1?1245:1568,.06,.07,i*.5+k*.06)},
  /* l'affaire tombe : un accord grave, puis la machine à écrire */
  annonce(){[73.4,110,146.8,174.6].forEach((f,i)=>note('sawtooth',f,f,1.6,.06,i*.02,.03));note('sine',36.7,36.7,1.8,.3,0,.02);for(let i=0;i<10;i++)souffle(2400,1200,.025,.1,.7+i*.085+Math.random()*.03,4,'bandpass');note('sine',1760,1760,.5,.07,1.62)},
  depart(){[294,349,440,587].forEach((f,i)=>note('triangle',f,f,.2,.16,i*.1));souffle(6000,800,.4,.1,.4,1,'highpass')},
  /* on passe à l'accusation : trois coups de marteau du juge */
  alerte(){for(let i=0;i<3;i++){note('sine',180,70,.18,.45,i*.3);souffle(1800,300,.07,.2,i*.3,1)}note('sawtooth',147,147,.9,.05,.9,.05)},
  roulement(){for(let i=0;i<46;i++)souffle(900,300,.05,.06+i*.004,i*.055+(i%2)*.012,1.2);note('sine',55,55,2.6,.2,0,.4)},
  /* un pas de la reconstitution */
  pas(){note('sine',110,60,.12,.3);souffle(1400,300,.06,.12,0,1);note('sine',98,55,.12,.24,.32);souffle(1200,300,.06,.09,.32,1)},
  victoire(){[294,370,440,587,740].forEach((f,i)=>{note('triangle',f,f,.5,.16,i*.11);note('sine',f*2,f*2,.4,.05,i*.11)});[587,740,880].forEach(f=>note('triangle',f,f,1.6,.1,.6,.02));for(let i=0;i<3;i++)souffle(3000,600,.1,.14,.62+i*.22,3,'bandpass')},
  perdu(){[392,370,349,330].forEach((f,i)=>note('sawtooth',f,f*.97,.42,.07,i*.36,.03));note('sawtooth',147,98,1.4,.09,1.44,.03);note('sine',73,49,1.6,.25,1.44)},
  medaille(){[784,988,1175,1568].forEach((f,i)=>note('sine',f,f,.9,.09,i*.09));souffle(9000,5000,.8,.04,.3,2,'highpass')},
  /* la contravention : la sirène à deux tons, de loin */
  sirene(){for(let i=0;i<6;i++)note('square',i&1?466:622,i&1?466:622,.3,.035,i*.3,.02)},
  tic(fort){note('square',fort?1320:880,fort?1320:880,.04,fort?.07:.04)}
}})();
