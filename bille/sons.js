/* La bille géante : tous les sons sont fabriqués ici (rien à télécharger). Ils ne démarrent qu'après un clic sur « Plein écran et son ».
   Le roulement de la bille suit sa vitesse, les chocs sur le bois dépendent de la force du coup, et un petit air de marimba accompagne la partie. */
const SONS=(()=>{
let ac=null,sortie=null,bruit=null,roul=null,mPas=-1;const rnd=(a,b)=>a+Math.random()*(b-a);
function init(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();const k=ac.createDynamicsCompressor();sortie=ac.createGain();sortie.gain.value=.8;sortie.connect(k).connect(ac.destination);
    bruit=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=bruit.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    /* roulement : un souffle grave filtré, toujours en marche, dont on règle la force et la hauteur */
    const b=ac.createBufferSource(),f=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruit;b.loop=true;f.type='bandpass';f.frequency.value=160;f.Q.value=.9;f2.type='lowpass';f2.frequency.value=900;g.gain.value=0;b.connect(f).connect(f2).connect(g).connect(sortie);b.start();roul={f,g}}catch(e){ac=null}}
function ton(type,f,t,d,v,f2){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0006,t+d);o.connect(g).connect(sortie);o.start(t);o.stop(t+d+.03)}
function souffle(t,d,v,f0,f1,type,q){if(!ac)return;const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=bruit;b.loop=true;f.type=type||'bandpass';f.Q.value=q||1;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.03,d*.3));g.gain.exponentialRampToValueAtTime(.0005,t+d);b.connect(f).connect(g).connect(sortie);b.start(t,Math.random());b.stop(t+d+.05)}
const T=()=>ac.currentTime;
/* lame de marimba : une note ronde et brève, avec son harmonique de bois */
function lame(m,t,v,d=.5){const f=440*2**((m-69)/12);ton('sine',f,t,d,v);ton('sine',f*3.93,t,.07,v*.22);ton('triangle',f*2,t,d*.3,v*.12)}
return{init,get actif(){return!!ac},
  roule(vit){if(!ac)return;const k=Math.min(1,vit/5);roul.g.gain.setTargetAtTime(k*k*.55+(k>.02?.03:0),T(),.05);roul.f.frequency.setTargetAtTime(110+k*240,T(),.05)},
  /* choc sur une baguette : « toc » de bois, plus ou moins fort */
  toc(v){if(!ac)return;const t=T(),k=Math.min(1,v/4);ton('sine',rnd(300,360),t,.07,.1+.35*k,150);ton('triangle',rnd(700,900),t,.03,.05+.15*k);souffle(t,.025,.05+.25*k,2500,1200,'bandpass',.8)},
  /* la bille tombe dans un trou : elle disparaît, cogne le fond du coffret et roule dessous */
  chute(){if(!ac)return;const t=T();ton('sine',520,t,.3,.25,80);ton('sine',170,t+.3,.35,.5,70);ton('triangle',255,t+.3,.2,.2,110);souffle(t+.32,.9,.3,260,90,'lowpass',.7);ton('sine',140,t+.62,.2,.2,75)},
  but(){if(!ac)return;const t=T();[[76,0],[79,.09],[84,.18],[88,.3]].forEach(([m,d])=>lame(m,t+d,.22,.9));ton('sine',2637,t+.3,1.4,.07);ton('sine',3951,t+.3,.9,.03);souffle(t,.25,.12,3000,6000,'highpass')},
  repere(){if(!ac)return;const t=T();lame(84,t,.2,.6);lame(91,t+.1,.2,.8)},
  /* le plateau se retourne : un souffle d'air, puis le bois qui se cale */
  retourne(d){if(!ac)return;const t=T();souffle(t,d*.55,.22,250,1300,'bandpass',.7);souffle(t+d*.5,d*.5,.2,1300,220,'bandpass',.7);ton('sine',150,t+d*.96,.12,.5,70);souffle(t+d*.96,.05,.35,1800,700,'bandpass',.8)},
  lacher(){if(!ac)return;const t=T();ton('sine',210,t,.1,.45,90);souffle(t,.04,.25,2200,900);ton('sine',190,t+.16,.07,.2,100);ton('sine',180,t+.27,.05,.1,110)},
  alerte(){if(!ac)return;const t=T();for(let i=0;i<3;i++)ton('square',1250,t+i*.16,.05,.05)},
  trappe(){if(!ac)return;const t=T();ton('sine',260,t,.1,.3,120);souffle(t,.06,.2,1500,500)},
  tic(fort){if(!ac)return;ton('triangle',fort?1100:820,T(),.05,fort?.16:.09)},
  bip(n){if(!ac)return;const t=T();if(n>0)lame(72,t,.3,.35);else{lame(79,t,.32,.8);lame(84,t,.25,.8);lame(88,t,.2,.8)}},
  tour(){if(!ac)return;const t=T();lame(81,t,.2,.3);lame(86,t+.09,.2,.4)},
  noir(){if(!ac)return;const t=T();ton('sawtooth',90,t,.5,.25,35);souffle(t,.12,.4,900,150,'lowpass')},
  perdu(){if(!ac)return;const t=T();[[60,0],[58,.32],[55,.64],[48,1]].forEach(([m,d])=>{const f=440*2**((m-69)/12);ton('sawtooth',f,t+d,.42,.07,f*.94);ton('sine',f/2,t+d,.42,.16)})},
  gagne(){if(!ac)return;const t=T();[[72,0],[76,.13],[79,.26],[84,.39],[79,.6],[84,.73],[88,.86],[91,1.05]].forEach(([m,d])=>lame(m,t+d,.26,.9));souffle(t+1.05,.5,.12,4000,8000,'highpass')},
  arrivee(){if(!ac)return;const t=T();ton('sine',1568,t,.15,.07);ton('sine',2093,t+.07,.2,.06)},
  /* petit air de marimba (original) : une basse posée et un motif qui change à chaque plateau */
  musique(temps,graine,tempo,sombre){if(!ac)return;const pas=60/tempo/2,pos=Math.floor(temps/pas);if(pos===mPas)return;mPas=pos;const t=T()+.03,G=[0,2,4,7,9],h=(a)=>{let x=Math.sin((a+graine*17.3)*127.1)*43758.5453;return x-Math.floor(x)},mes=pos>>3,i=pos&7,
      basses=[48,45,41,43],b=basses[mes&3],v=sombre?.5:1;
    if(i===0||i===5)lame(b-(sombre?12:0),t,.12*v,.9);
    if(sombre){if(i===2&&h(mes)<.6)lame(b+12+G[(h(mes*3)*5)|0],t,.05,1.2);return}
    const joue=[1,0,1,1,0,1,1,0][i]||h(mes*8+i)<.25;if(joue){const d=G[(h((mes&3)*8+i)*5)|0]+(h(mes*8+i+50)<.3?12:0);lame(b+24+d,t,.055,.45)}
    if(i===4)lame(b+12+7,t,.04,.6)}}})();
