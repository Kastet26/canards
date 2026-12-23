/* L'oreille du monstre : le micro du PC.
   Trois protections pour que seuls les joueurs le réveillent :
   1. le bruit de fond de la pièce est mesuré au départ, puis suivi en continu (ventilation, projecteur, musique lointaine) ;
   2. le jeu sait ce qu'il joue lui-même : au départ il ronfle, mesure ce que le micro en reçoit, et retire toujours cette part ;
   3. on n'écoute que la bande utile (250 à 6500 Hz) : ni les grondements sourds, ni les souffles.
   MIC.exces = nombre de décibels au-dessus de ce qui est normal à cet instant. Rien n'est enregistré ni envoyé. */
'use strict';
const MIC={etat:'non',db:-90,a:0,fond:.002,K:0,soi:0,exces:0,hist:[],niv:[],muet:0,apprend:0,ratios:[],
  FMIN:Math.pow(10,-68/20),
  filtre(){const h=ac.createBiquadFilter(),l=ac.createBiquadFilter(),n=ac.createAnalyser();h.type='highpass';h.frequency.value=250;l.type='lowpass';l.frequency.value=6500;n.fftSize=2048;h.connect(l).connect(n);return{e:h,n,b:new Float32Array(2048)}},
  rms(f){f.n.getFloatTimeDomainData(f.b);let s=0;for(let i=0;i<2048;i++)s+=f.b[i]*f.b[i];return Math.sqrt(s/2048)},
  async permis(){try{return(await navigator.permissions.query({name:'microphone'})).state}catch(e){return'prompt'}},
  async liste(){try{return(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.deviceId&&!['default','communications'].includes(d.deviceId))}catch(e){return[]}},
  async ouvre(id){if(this.essai)return this.essai;return this.essai=(async()=>{this.ferme();this.etat='attente';audio();
    if(!navigator.mediaDevices||!ac){this.etat='absent';return false}
    /* la voix brute : sans correction automatique, qui ferait remonter le bruit de fond pendant les silences */
    const brut={echoCancellation:false,noiseSuppression:false,autoGainControl:false};let st;
    try{try{st=await navigator.mediaDevices.getUserMedia({audio:id?{...brut,deviceId:{exact:id}}:brut})}catch(e){if(!id||e.name==='NotAllowedError')throw e;st=await navigator.mediaDevices.getUserMedia({audio:brut})}}
    catch(e){this.etat=e.name==='NotAllowedError'?'refus':'absent';return false}
    this.flux=st;this.src=ac.createMediaStreamSource(st);this.m=this.filtre();this.src.connect(this.m.e);
    if(!this.s){this.s=this.filtre();sortie.connect(this.s.e);mus.connect(this.s.e);const g=ac.createGain();g.gain.value=.22;echo.connect(g).connect(this.s.e)}
    st.getAudioTracks()[0].onended=()=>{if(this.flux===st){this.etat='perdu';this.reprise=4}};
    this.etat='ok';this.muet=0;this.niv=[];this.hist=[];this.fond=.002;this.id=id;return true})().finally(()=>{this.essai=null})},
  ferme(){if(this.flux)this.flux.getTracks().forEach(t=>{t.onended=null;t.stop()});try{this.src&&this.src.disconnect()}catch(e){}this.flux=this.src=null;this.etat='non';this.exces=0;this.db=-90},
  get ok(){return this.etat==='ok'&&this.muet<3},
  /* apprentissage de l'écho du jeu : début(), puis fin() après quelques ronflements */
  debut(){this.ratios=[];this.apprend=1},
  fin(){this.apprend=0;const r=this.ratios.sort((a,b)=>a-b);this.K=r.length>8?Math.min(6,r[Math.floor(r.length*.85)]):this.K},
  /* fixe le bruit de fond à partir des dernières secondes (silence demandé au départ) */
  cale(){const n=this.niv.map(x=>x[1]).sort((a,b)=>a-b);if(n.length>10)this.fond=Math.max(this.FMIN,n[Math.floor(n.length*.4)])},
  maj(dt,action){if(this.etat==='perdu'&&(this.reprise-=dt)<=0){this.reprise=8;this.ouvre(this.id)}
    if(this.faux){this.exces=this.faux();this.plage=45;return}if(this.etat!=='ok'){this.exces=0;return}
    const a=this.rms(this.m),s=this.rms(this.s),t=ac.currentTime;this.a=a;this.muet=a<1e-7?this.muet+dt:0;this.db=20*Math.log10(a+1e-9);
    /* le son du jeu revient au micro avec un retard : on garde le plus fort des 0,45 dernières secondes */
    this.hist.push([t,s,a]);while(this.hist.length&&this.hist[0][0]<t-.45)this.hist.shift();this.soi=Math.max(...this.hist.map(h=>h[1]));
    const att=this.K*this.soi;
    if(this.apprend&&this.soi>.004)this.ratios.push(Math.sqrt(Math.max(0,a*a-this.fond*this.fond))/this.soi);
    /* enceinte baissée en cours de jeu : l'écho attendu redescend (jugé sur un son du jeu tenu, pas sur sa fin) */
    const tenu=Math.min(...this.hist.map(h=>h[1]))*this.K,fort=Math.max(...this.hist.map(h=>h[2]));if(!this.apprend&&this.hist.length>8&&tenu>this.fond*3&&fort<tenu*.4)this.K*=Math.exp(-dt*.5);
    if(att<this.fond*.6||!this.K&&this.soi<.001){this.niv.push([t,a]);while(this.niv.length&&this.niv[0][0]<t-9)this.niv.shift();
      this.h15=(this.h15||0)+dt;if(this.h15>.5&&this.niv.length>40){this.h15=0;const n=this.niv.map(x=>x[1]).sort((p,q)=>p-q);this.bas=Math.max(this.FMIN,n[Math.floor(n.length*.2)]);
        /* le fond descend vite et monte doucement : une pièce qui devient plus bruyante est acceptée, des bavardages non */
        if(this.bas<this.fond)this.fond+=(this.bas-this.fond)*.5;else this.fond=Math.min(this.bas,this.fond*Math.pow(10,(action?.15:.9)/20))}}
    const ref=Math.hypot(this.fond,1.5*att),e=20*Math.log10((a+1e-9)/ref);this.exces=e>this.exces?e:this.exces+(e-this.exces)*Math.min(1,dt*9);
    /* marge entre le silence et la saturation du micro : sert à doser la force du cri */
    this.plage=Math.max(16,-7-20*Math.log10(ref))}};
