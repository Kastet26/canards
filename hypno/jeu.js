/* L'hypnotiseur : une séance qui tourne seule, sans arbitre et sans capteur.
   Trois actes : l'équilibre (le sol bouge), les yeux (illusions à vote, la preuve s'affiche), la grande transe (ordres de l'hypnotiseur).
   Une séance est une file de phases {sc scène, d durée, h textes du cartel, bas rappel retourné, chrono, in, maj, out}.
   Les illusions sont dans gl.js ; ici : le déroulé, les textes, la montre, le son. */
'use strict';
const $=id=>document.getElementById(id),BANC=!!window.__banc;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),liss=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const vers=(v,c,dt,tau)=>c+(v-c)*Math.exp(-dt/tau);
const hasard=(a,b)=>a+Math.random()*(b-a),tire=L=>L[Math.floor(Math.random()*L.length)];
const melange=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[L[i],L[j]]=[L[j],L[i]]}return L};

/* image au mur ou sur une télé : on regarde tous dans le même sens (ni rappel ni mots retournés), on vote en allant à gauche ou à droite de la pièce,
   et les épreuves où l'on marche sur l'image (puits, fil d'or, manège) ne sont pas tirées */
const MUR=!!(window.ECRAN&&ECRAN.mur);
/* ---------- réglages, gardés dans ce navigateur ---------- */
const REGL=[
  {k:'seance',nom:'Séance',ch:[['courte','Courte, 7 min'],['normale','Normale, 9 min'],['longue','Longue, 11 min']],def:'normale'},
  {k:'lecture',nom:'Temps de lecture',ch:[[1,'Normal'],[1.35,'Long'],[1.7,'Très long']],def:1},
  {k:'douceur',nom:'Illusions',ch:[[0,'Normales'],[1,'Douces']],def:0},
  {k:'forme',nom:MUR?'Forme de l’image':'Forme de l’image au sol',ch:[['ecran','Comme l’écran'],['carre','Carrée']],def:'ecran'},
  {k:'rappel',nom:'Rappel retourné en bas',ch:[[1,'Oui'],[0,'Non']],def:1},
  {k:'musique',nom:'Musique',ch:[[1,'Oui'],[0,'Non']],def:1},
  {k:'bruits',nom:'Bruitages',ch:[[1,'Oui'],[0,'Non']],def:1}];
const S={};
(()=>{let g={};try{g=JSON.parse(localStorage.getItem('hypno_reg'))||{}}catch(e){}
  for(const r of REGL)S[r.k]=r.ch.some(c=>c[0]===g[r.k])?g[r.k]:r.def})();
const garde=()=>{try{localStorage.setItem('hypno_reg',JSON.stringify(S))}catch(e){}};
const NB={courte:[2,3,3],normale:[3,4,4],longue:[4,5,6]},MINUTES={courte:7,normale:9,longue:11};
/* durée d'affichage d'un texte : au moins 6 s, environ 0,55 s par mot, fois le réglage */
const court=t=>GEOGAME.annonce(t,S.lecture||1),lit=t=>Math.max(6,t.trim().split(/\s+/).length*.55)*S.lecture;

/* ---------- état des scènes (lu par remplit, qui écrit les réglages du shader) ---------- */
const E={
  spi:{ph:0,v:.1,vc:.1,oeil:.62,oeilc:.62,ouv:1,ouvc:1,rx:0,ry:0,rxc:0,ryc:0,pup:.4,lueur:0,lueurc:0,fais:0,faisc:0},
  sol:{},
  puits:{R:0,Rc:0,z:0,vz:0,vzc:0,p1:0,p1c:0,a1:.3,p2:0,p2c:0,a2:-.35,W1:.13,W2:.08},
  mur:{dec:1,pente:0,eff:0,regles:0},
  ombre:{eff:0,pont:0,mir:1},
  carte:{fig:1,u:[1,1,1,0,0,1]}};
const OE={t:0,cl:3,ferme:0,fixe:0};
const razSol=()=>Object.assign(E.sol,{bosse:0,bossec:0,tau:.4,houle:0,houlec:0,phase:0,vph:1.2,dir:.4,ang:0,vang:0,vangc:0,gx:0,gy:0,vx:0,vy:0,vxc:0,vyc:0,fil:0,filc:0,filA:0,fil2:0,fil2c:0,ann:0,annc:0});
razSol();
/* place des figures à vote : sous le cartel, plus petites si l'image est étroite */
const mise=()=>({S:.78*Math.min(1,GLH.E[0]/1.3),y:GLH.E[0]<1.25?-.36:-.25});
const fp=(x,y)=>{const m=mise();return[x*m.S,y*m.S+m.y]};
const omS=()=>.85*Math.min(1,GLH.E[0]/1.25);
const U=new Float32Array(16);
function remplit(sc){U.fill(0);const E0=GLH.E[0];
  if(sc==='spirale'){const s=E.spi;U.set([s.ph,2.4,2,s.oeil,s.ouv,s.rx,s.ry,s.pup,s.lueur,s.fais])}
  else if(sc==='sol'){const o=E.sol;U.set([o.bosse,o.houle,o.phase,o.dir,o.ang,o.gx,o.gy,o.fil,o.filA,o.ann,0,o.fil2])}
  else if(sc==='puits'){const p=E.puits;U.set([p.R,p.z,p.p1,p.a1,p.p2,p.a2,p.W1,p.W2,-.13])}
  else if(sc==='mur'){const w=E.mur;U.set([w.dec,w.pente,w.eff,w.regles,Math.min(1,E0/1.25),-.1])}
  else if(sc==='ombre'){const b=E.ombre,k=omS();U.set([b.eff,b.pont,b.mir,k,-.12,-.285*b.mir*k])}
  else if(sc==='carte'){const c=E.carte,m=mise();U.set(c.u);U[13]=m.S;U[14]=m.y;U[15]=c.fig}
  else if(sc==='serpents')U.set([.5*Math.min(1,E0/1.2+.1),1]);
  else if(sc==='anneaux')U.set([Math.min(1,E0*.78),0])}

/* ---------- le cartel, le rappel, les réponses au sol ---------- */
/* pas de coupure de ligne avant ? ! : ; ni dans les guillemets */
const typo=t=>(t||'').replace(/ ([?!:;»])/g,'\u00A0$1').replace(/« /g,'«\u00A0');
/* un texte sur plusieurs lignes équilibrées laisse du vide à droite : on resserre la boîte sur la ligne la plus longue */
function serre(el){el.style.width='';if(!el.textContent)return;const l=el.offsetWidth,b=el.getBoundingClientRect().width;if(!l||!b)return;
  const r=document.createRange();r.selectNodeContents(el);let m=0;for(const q of r.getClientRects())m=Math.max(m,q.width);
  if(m>0&&m<b*.97)el.style.width=Math.ceil(m*l/b*1.02+2)+'px'}
const HUD={
  dit(h){const c=$('cartel');if(!h){c.classList.remove('vu');return}
    const m=c.querySelector('.mots'),[sm,b,sp]=m.children;sm.textContent=typo(h.etq);b.textContent=typo(h.txt);sp.textContent=typo(h.sous);c.querySelector('.med').textContent=h.med||'';
    c.classList.toggle('court',(h.txt||'').length<=16&&!h.sous);c.classList.toggle('dense',(h.txt||'').length>36);
    serre(b);serre(sp);m.classList.remove('change');void m.offsetWidth;m.classList.add('change');c.classList.add('vu')},
  serre(){const m=$('cartel').querySelector('.mots');serre(m.children[1]);serre(m.children[2])},
  bas(t){const r=$('rappel');if(MUR||!t||!S.rappel){r.classList.remove('vu');return}r.firstChild.textContent=typo(t);r.classList.add('vu')},
  /* L : [{p:[x,y] dans le repère de l'image, t texte, cl classes}] ; un mot est écrit deux fois, dont une retournée */
  etqs(L){const R=$('etqs'),[ex,ey]=GLH.E;R.replaceChildren();
    for(const e of L){const d=document.createElement('div');d.className='etq '+(e.cl||'');
      const x=clamp(e.p[0],-ex+.17,ex-.17),i=document.createElement('i');i.textContent=e.t;d.append(i);
      if(e.t.length>1&&!MUR){const j=document.createElement('i');j.textContent=e.t;d.append(j)}
      d.style.left=(50+x/ex*50)+'%';d.style.top=(50-e.p[1]/ey*50)+'%';R.append(d)}
    void R.offsetWidth;for(const d of R.children)d.classList.add('vu')},
  marque(bons){[...$('etqs').children].forEach((d,i)=>d.classList.add(bons.includes(i)?'bon':'faux'))},
  ote(){const R=$('etqs');for(const d of R.children)d.classList.remove('vu');setTimeout(()=>{if(![...R.children].some(d=>d.classList.contains('vu')))R.replaceChildren()},600)},
  rien(){this.dit(null);this.bas('');$('etqs').replaceChildren()}};

/* la montre à gousset du cartel : au repos sa spirale tourne ; pendant une épreuve elle donne le temps qui reste */
let MX=null;
function montre(reste,duree,t){const x=MX;if(!x)return;x.clearRect(0,0,300,300);x.save();x.translate(150,164);
  const or=x.createLinearGradient(-110,-110,110,110);or.addColorStop(0,'#fff0b8');or.addColorStop(.35,'#e2b04a');or.addColorStop(.7,'#9a6a1c');or.addColorStop(1,'#e8c06a');
  x.lineWidth=9;x.strokeStyle=or;x.beginPath();x.arc(0,-128,17,0,7);x.stroke();
  x.fillStyle=or;x.beginPath();x.roundRect(-14,-118,28,22,5);x.fill();
  x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=12;x.shadowOffsetY=5;x.beginPath();x.arc(0,0,106,0,7);x.fill();x.shadowColor='transparent';
  x.lineWidth=4;x.strokeStyle='rgba(90,55,10,.8)';x.beginPath();x.arc(0,0,95,0,7);x.stroke();
  const ca=x.createRadialGradient(-25,-30,10,0,0,95);ca.addColorStop(0,'#fffaf0');ca.addColorStop(1,'#e6d6b6');x.fillStyle=ca;x.beginPath();x.arc(0,0,91,0,7);x.fill();
  x.strokeStyle='#2a1830';x.lineCap='butt';
  if(reste<0)for(let i=0;i<12;i++){const a=i*Math.PI/6,g=i%3===0;x.lineWidth=g?7:3.5;x.beginPath();x.moveTo(Math.sin(a)*(g?68:74),-Math.cos(a)*(g?68:74));x.lineTo(Math.sin(a)*84,-Math.cos(a)*84);x.stroke()}
  if(reste>=0){const f=clamp(reste/duree,0,1),a0=-Math.PI/2+(1-f)*Math.PI*2;
    x.lineWidth=9;x.strokeStyle=reste<3.5?'#d0202e':'#8e1a2c';x.beginPath();x.arc(0,0,79,a0,Math.PI*1.5);x.stroke();
    x.fillStyle='#2a1830';x.font='400 '+(reste>9.02?84:108)+'px "Abril Fatface",Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(Math.max(0,Math.ceil(reste-.02))),0,8);
    x.rotate(a0+Math.PI/2);x.fillStyle='#8e1a2c';x.beginPath();x.arc(0,-79,8,0,7);x.fill();
  }else{x.rotate(t*.7);x.lineWidth=6;x.lineCap='round';x.strokeStyle='#2a1830';x.beginPath();
    for(let i=0;i<=120;i++){const a=i/120*Math.PI*5,r=4+i/120*56;i?x.lineTo(Math.cos(a)*r,Math.sin(a)*r):x.moveTo(Math.cos(a)*r,Math.sin(a)*r)}x.stroke();
    x.fillStyle='#b8862e';x.beginPath();x.arc(0,0,7,0,7);x.fill()}
  x.restore();x.save();x.translate(150,164);const gl=x.createLinearGradient(-60,-90,30,10);gl.addColorStop(0,'rgba(255,255,255,.42)');gl.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=gl;x.beginPath();x.arc(0,0,89,Math.PI*1.05,Math.PI*1.75);x.arc(0,26,96,Math.PI*1.68,Math.PI*1.12,true);x.closePath();x.fill();x.restore()}

/* ---------- le son : tout est fabriqué ici, aucune voix ---------- */
const SON={ctx:null,sh:null,shDir:0,zik:{on:false,pas:0,t:0,niv:0,id:0},
  init(c0){if(this.ctx){this.ctx.resume&&this.ctx.resume();return}
    try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=c0||new C();
      this.sortie=c.createGain();this.sortie.gain.value=.9;const co=c.createDynamicsCompressor();this.sortie.connect(co);co.connect(c.destination);
      this.mus=c.createGain();this.mus.connect(this.sortie);this.fx=c.createGain();this.fx.connect(this.sortie);
      const d=c.createDelay(1),fb=c.createGain(),lp=c.createBiquadFilter();d.delayTime.value=.29;fb.gain.value=.4;lp.type='lowpass';lp.frequency.value=2100;
      this.echo=c.createGain();this.echo.gain.value=.55;this.echo.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(this.sortie);
      const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),a=n.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;this.bruit=n;this.regle()}catch(e){this.ctx=null}},
  regle(){if(!this.ctx)return;const t=this.ctx.currentTime;this.mus.gain.setTargetAtTime(S.musique?.6:0,t,.2);this.fx.gain.setTargetAtTime(S.bruits?.85:0,t,.05)},
  ton(f,t0,dur,vol,type,bus,att){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type||'sine';o.frequency.value=f;
    g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+(att||.006));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);o.connect(g);g.connect(bus);o.start(t0);o.stop(t0+dur+.05);return o},
  vent(t0,dur,vol,f0,f1,q,bus){const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.bruit;s.loop=true;f.type='bandpass';f.Q.value=q;
    f.frequency.setValueAtTime(f0,t0);f.frequency.exponentialRampToValueAtTime(f1,t0+dur);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+dur*.35);g.gain.linearRampToValueAtTime(0,t0+dur);
    s.connect(f);f.connect(g);g.connect(bus);s.start(t0);s.stop(t0+dur+.05)},
  celesta(m,t0,vol,bus){const f=440*2**((m-69)/12);this.ton(f,t0,1.5,vol,'sine',bus);this.ton(f*4,t0,.45,vol*.2,'sine',bus);this.ton(f*2.01,t0,.8,vol*.16,'triangle',bus);this.ton(f,t0,1.1,vol*.5,'sine',this.echo)},
  fait(f){if(!this.ctx)return;try{f(this.ctx.currentTime+.02)}catch(e){BANC&&console.log('SON',e.message)}},
  gong(){this.fait(t=>{[[98,.3,5],[147.6,.2,4.2],[197,.14,3.6],[263,.1,3],[334,.07,2.4],[421,.05,2]].forEach(([f,v,d])=>{this.ton(f,t,d,v,'sine',this.fx,.012);this.ton(f*1.003,t,d*.8,v*.5,'sine',this.echo,.012)});this.vent(t,.5,.12,900,200,.8,this.fx)})},
  clac(){this.fait(t=>{this.vent(t,.07,1.3,2600,1500,1.2,this.fx);this.ton(170,t,.14,.6,'sine',this.fx,.002);this.ton(2100,t,.05,.16,'square',this.fx,.001)})},
  tic(fort){this.fait(t=>{this.ton(fort?2300:1800,t,.04,fort?.4:.16,'triangle',this.fx,.001);this.vent(t,.03,fort?.5:.2,5200,4200,3,this.fx)})},
  ding(){this.fait(t=>{this.celesta(86,t,.2,this.fx);this.celesta(93,t+.09,.16,this.fx)})},
  tada(){this.fait(t=>{[74,78,81,86].forEach((m,i)=>this.celesta(m,t+i*.085,.2,this.fx));[62,69,74,78].forEach(m=>this.celesta(m,t+.36,.13,this.fx))})},
  roule(){this.fait(t=>{for(let i=0;i<14;i++)this.celesta(74+(i%2?3:0)+Math.floor(i/4),t+i*.11,.06+i*.006,this.fx)})},
  monte(){this.fait(t=>{this.vent(t,1.1,1.1,260,1300,2.5,this.fx);this.ton(196,t,.9,.12,'sine',this.fx,.3).frequency.exponentialRampToValueAtTime(392,t+.9)})},
  descend(){this.fait(t=>{this.vent(t,1.1,1.1,1300,240,2.5,this.fx);this.ton(392,t,.9,.12,'sine',this.fx,.3).frequency.exponentialRampToValueAtTime(196,t+.9)})},
  glisse(){this.fait(t=>{this.vent(t,1.3,.3,420,300,1.5,this.fx);this.ton(92,t+1.15,.25,.4,'sine',this.fx,.004)})},
  gronde(){this.fait(t=>{this.vent(t,3.2,.9,70,48,.7,this.fx);this.ton(41,t,3,.3,'sine',this.fx,.6)})},
  /* gamme de Shepard : un son qui monte (ou descend) sans jamais arriver, l'illusion pour l'oreille */
  shepard(dir){this.shDir=dir;if(!this.ctx)return;try{
    if(!this.sh){const c=this.ctx,g=c.createGain();g.gain.value=0;g.connect(this.fx);this.sh={g,o:[],x:0};
      for(let i=0;i<6;i++){const o=c.createOscillator(),og=c.createGain();o.type='sine';og.gain.value=0;o.connect(og);og.connect(g);o.start();this.sh.o.push([o,og])}}
    this.sh.g.gain.setTargetAtTime(dir?.13:0,this.ctx.currentTime,.5)}catch(e){}},
  maj(dt){const s=this.sh;if(!s||!this.ctx||!this.shDir)return;s.x=(s.x+this.shDir*dt*.1+6)%6;const t=this.ctx.currentTime;
    s.o.forEach(([o,g],i)=>{const k=(i+s.x)%6;o.frequency.setTargetAtTime(55*2**k,t,.03);g.gain.setTargetAtTime(Math.sin(Math.PI*k/6)**2,t,.03)})},
  /* la musique : boîte à musique lente sur quatre accords mineurs ; niv 0 calme, 1 épreuves, 2 transe */
  musique(niv){this.zik.niv=niv},
  joue(){const z=this.zik;if(!this.ctx||z.on)return;z.on=true;z.pas=0;z.t=this.ctx.currentTime+.15;z.id=setInterval(()=>this.planifie(),110)},
  tais(){const z=this.zik;clearInterval(z.id);z.on=false;this.shepard(0)},
  planifie(){const c=this.ctx,z=this.zik;if(!c||document.hidden)return;if(z.t<c.currentTime-.3)z.t=c.currentTime+.05;
    try{while(z.t<c.currentTime+.45){this.pas(z.pas++,z.t);z.t+=.44}}catch(e){BANC&&console.log('SON',e.message)}},
  pas(i,t){const AC=[[50,57,62,65],[46,53,58,62],[43,50,55,58],[45,52,57,61]],ch=AC[(i>>4)&3],k=i&15,niv=this.zik.niv,c=this.ctx,f=m=>440*2**((m-69)/12);
    if(k===0){const lp=c.createBiquadFilter(),g=c.createGain();lp.type='lowpass';lp.frequency.value=620;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.05,t+2.2);g.gain.linearRampToValueAtTime(.04,t+5);g.gain.linearRampToValueAtTime(0,t+7.6);
      lp.connect(g);g.connect(this.mus);for(const m of ch)for(const d of[1,1.006]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f(m)*d;o.connect(lp);o.start(t);o.stop(t+7.7)}}
    if(k%8===0)this.ton(f(ch[0]-12),t,2.8,k?.1:.17,'triangle',this.mus,.02);
    const P=[0,2,1,3,2,1,3,2,0,2,3,1,2,3,1,2];
    if(niv>=1||k%4===0)this.celesta(ch[P[k]]+12+(k%8===6?12:0),t,niv?.1:.075,this.mus);
    if(niv>=2&&k%2===1)this.ton(f(ch[P[k]]+24),t,.12,.03,'triangle',this.mus,.002)}};

/* ---------- les contenus ---------- */
const SOMN='Pied posé ? Bras tendus : vous voilà somnambule !';
/* gages des trompés : courts, visuels, à faire sur place */
const GAGES=[
  {e:'🐓',t:'Les trompés font le coq : cocorico !'},{e:'🐸',t:'Les trompés font trois sauts de grenouille.'},
  {e:'🙇',t:'Les trompés s’inclinent bien bas devant les autres.'},{e:'🌀',t:'Les trompés font deux tours sur eux-mêmes.'},
  {e:'💃',t:'Les trompés défilent comme des mannequins.'},{e:'🦀',t:'Les trompés font trois pas de crabe, et reviennent.'},
  {e:'👏',t:'Les trompés applaudissent les clairvoyants.'},{e:'🗿',t:'Les trompés prennent leur pose de statue la plus ridicule.'},
  {e:'🎤',t:'Les trompés chantent « la la la » en chœur.'},{e:'😴',t:'Les trompés ronflent debout, bien fort.'},
  {e:'🤸',t:'Les trompés font cinq sauts de pantin.'},{e:'😱',t:'Les trompés poussent leur plus beau cri d’effroi.'},
  {e:'🤝',t:'Les trompés serrent la main d’un clairvoyant.'},{e:'🦆',t:'Les trompés font un tour en marche du canard.'}];
/* ordres de la grande transe : t après « À mon signal : », c l'ordre court, s comment faire */
const TRANSES=[
  {e:'🐔',t:'vous êtes des poules',c:'Picorez !',s:'Caquetez, grattez le sol, battez des ailes.'},
  {e:'🤖',t:'vous êtes des robots rouillés',c:'Robots rouillés !',s:'Gestes saccadés, et ça grince à chaque pas.'},
  {e:'🐢',t:'tout passe au ralenti',c:'Au ralenti !',s:'Serrez la main de vos voisins, très… très… lentement.'},
  {e:'🔥',t:'le sol devient brûlant',c:'Le sol brûle !',s:'Jamais deux pieds posés en même temps.'},
  {e:'🎈',t:'vos bras sont des ballons',c:'Vos bras s’envolent !',s:'Ils montent tout seuls, impossible de les baisser.'},
  {e:'⛸️',t:'le sol est une patinoire',c:'Patinez !',s:'Glissez avec grâce… ou rattrapez-vous aux voisins.'},
  {e:'🧲',t:'vos pieds sont aimantés',c:'Pieds collés !',s:'Impossible de les décoller du sol. Essayez quand même.'},
  {e:'🎻',t:'vous êtes un grand orchestre',c:'Jouez, maestros !',s:'Chacun son instrument imaginaire, le plus fort possible.'},
  {e:'🐒',t:'vous êtes des singes',c:'Faites les singes !',s:'Grattez-vous, sautillez, cherchez des bananes.'},
  {e:'👑',t:'vous êtes rois et reines',c:'Saluez votre peuple !',s:'Menton levé, petit geste de la main, grand dédain.'},
  {e:'🕺',t:'la fièvre du disco vous prend',c:'Disco !',s:'Un doigt vers le ciel, et les hanches qui chaloupent.'},
  {e:'⛄',t:'il fait moins vingt',c:'Vous gelez !',s:'Grelottez, soufflez dans vos mains, serrez-vous les uns contre les autres.'},
  {e:'🍝',t:'vos jambes sont des spaghettis',c:'Jambes en spaghettis !',s:'Tout mous, tout flageolants, mais toujours debout.'},
  {e:'😴',t:'vous dormez debout',c:'Dormez !',s:'La tête tombe, ça ronfle fort, et personne ne tombe.'}];
/* une pioche qui ne ressert rien tant que tout n'est pas passé, même d'une séance à l'autre */
function pioche(nom,cles,n,dabord){let sac=[];try{sac=JSON.parse(localStorage.getItem('hypno_sac_'+nom))||[]}catch(e){}
  if(!Array.isArray(sac))sac=[];sac=sac.filter(k=>cles.includes(k));const pris=[];
  if(!sac.length&&dabord&&!localStorage.getItem('hypno_sac_'+nom))sac=dabord.concat(melange(cles.filter(k=>!dabord.includes(k))));
  while(pris.length<n){if(!sac.length)sac=melange(cles.filter(k=>!pris.includes(k)));if(!sac.length)break;pris.push(sac.shift())}
  try{localStorage.setItem('hypno_sac_'+nom,JSON.stringify(sac))}catch(e){}return pris}
let sacGages=[];const gage=()=>{if(!sacGages.length)sacGages=melange(GAGES);return sacGages.pop()};

const ph=(sc,d,o)=>Object.assign({sc,d},o);
const NOMBRE=['','Une','Deux','Trois','Quatre','Cinq','Six'];

/* ----- acte I : l'équilibre ----- */
const EQUI={
  spirale(e){const s=E.spi;return[
    ph('spirale',lit('La spirale Tenez sur un pied en fixant l’œil. '+SOMN)+2,{cle:'acte',h:{etq:e,txt:'La spirale',sous:'Tenez sur un pied en fixant l’œil. '+SOMN},in(){s.vc=.16;s.oeilc=.62}}),
    ph('spirale',11,{cle:'acte',h:{etq:e,txt:'Sur un pied ! Fixez l’œil.',sous:SOMN},bas:'Sur un pied, fixez l’œil',chrono:1,in(){s.vc=.8;SON.gong();SON.shepard(1)}}),
    ph('spirale',16,{cle:'acte',h:{etq:e,txt:'Changez de pied !',sous:'La spirale repart dans l’autre sens.'},bas:'Changez de pied',chrono:1,in(){s.vc=-.8;SON.clac();SON.shepard(-1)}}),
    ph('spirale',9,{cle:'acte',h:{etq:'Stop',txt:'Elle est arrêtée… vraiment ?',sous:'Si elle tourne encore, c’est dans votre tête. Reposez le pied.'},in(){s.vc=0;s.v=0;SON.clac();SON.shepard(0)}})]},
  puits(e){const p=E.puits,an='Le sol s’ouvre : reculez ! Vous traverserez sur une planche, bras écartés.';return[
    ph('puits',lit('Le puits sans fond '+an)+3,{cle:'puits',h:{etq:e,txt:'Le puits sans fond',sous:an},
      in(){Object.assign(p,{R:0,Rc:0,z:0,vz:0,vzc:.5,p1:0,p1c:0,p2:0,p2c:0,a1:hasard(.2,.4),a2:-hasard(.25,.45)})},
      maj(k,t){if(t>2.4&&!p.Rc){p.Rc=.72*Math.min(1,GLH.E[0]*.95);SON.gronde()}}}),
    ph('puits',17,{cle:'puits',h:{etq:e,txt:'Traversez la planche !',sous:'Un par un, bras écartés, sans regarder en bas. Un pied dans le vide : somnambule !'},bas:'Traversez la planche',chrono:1,in(){p.p1c=1;p.vzc=.95;SON.glisse();SON.shepard(-1)}}),
    ph('puits',17,{cle:'puits',h:{etq:e,txt:'Retour à reculons !',sous:'Par la planche étroite, sans vous retourner.'},bas:'Retour à reculons',chrono:1,in(){p.p2c=1;SON.glisse()}}),
    ph('puits',5,{cle:'puits',h:{etq:e,txt:'Le sol se referme. Ouf !'},in(){p.Rc=0;p.p1c=0;p.p2c=0;p.vzc=0;SON.shepard(0);SON.gronde()}})]},
  respire(e){const o=E.sol,an='Il gonfle : pointe des pieds, bras en l’air. Il se creuse : accroupis. Suivez-le sans tomber !';
    const SEQ=[[1,3.2],[-1,3.2],[1,2.6],[-1,2.6],[1,2.2],[1,2.4],[-1,2],[1,2],[-1,2],[-1,2.3],[1,1.8],[-1,1.8],[1,1.8]];
    const P=[ph('sol',lit('Le mur respire '+an)+2,{cle:'respire',h:{etq:e,txt:MUR?'Le mur respire':'Le sol respire',sous:an},in(){razSol()},maj(k,t){o.bossec=.4*Math.sin(t*1.5);o.tau=.5}})];
    SEQ.forEach(([b,d],i)=>{const meme=i&&SEQ[i-1][0]===b,tx=meme?'Ne bougez plus !':b>0?'En haut !':'En bas !';
      P.push(ph('sol',d,{cle:'respire',h:{etq:e,txt:tx},bas:tx,in(){o.bossec=b*.95;o.tau=Math.min(.42,d*.15);if(!meme)SON[b>0?'monte':'descend']();else SON.tic(1)}}))});
    P.push(ph('sol',5,{cle:'respire',h:{etq:e,txt:MUR?'Le mur se calme. Soufflez !':'Le sol se calme. Soufflez !'},in(){o.bossec=0;o.tau=.7}}));return P},
  fil(e){const o=E.sol,an='Marchez sur la barre dorée, un pied devant l’autre, pendant que le sol file sous vos yeux.';return[
    ph('sol',lit('Le fil d’or '+an)+2,{cle:'fil',h:{etq:e,txt:'Le fil d’or',sous:an},in(){razSol();o.filc=1;o.houlec=.3}}),
    ph('sol',15,{cle:'fil',h:{etq:e,txt:'Sur la barre, talon contre pointe !',sous:'Un pied à côté : somnambule, bras tendus.'},bas:'Marchez sur la barre',chrono:1,in(){o.houlec=1;o.vxc=.34;o.vyc=.1;SON.gong();SON.shepard(1)}}),
    ph('sol',15,{cle:'fil',h:{etq:e,txt:'Deuxième barre : croisez-vous !',sous:'Le sol repart dans l’autre sens. Ne quittez pas votre barre.'},bas:'Croisez-vous au milieu',chrono:1,in(){o.fil2c=1;o.vxc=-.3;o.vyc=-.16;SON.clac();SON.shepard(-1)}}),
    ph('sol',5,{cle:'fil',h:{etq:e,txt:'Le sol s’arrête. Bravo, funambules !'},in(){o.vxc=0;o.vyc=0;o.houlec=0;SON.shepard(0)}})]},
  manege(e){const o=E.sol,an='Tournez sur vous-même dans le sens du sol. Quand il se fige : statue sur un pied !';
    const P=[ph('sol',lit('Le manège '+an)+2,{cle:'manege',h:{etq:e,txt:'Le manège',sous:an},in(){razSol();o.annc=1;o.vangc=.12}})];
    [[hasard(5,7),1],[hasard(4,6),-1],[hasard(3.5,5.5),1]].forEach(([d,s],i)=>P.push(
      ph('sol',d,{cle:'manege',h:{etq:e,txt:'Tournez avec le sol !',sous:i?'Attention, il a changé de sens.':'Dans le même sens que lui, sans vous presser.'},bas:'Tournez avec le sol',in(){o.vangc=.5*s;SON.monte()}}),
      ph('sol',5,{cle:'manege',h:{etq:e,txt:'Statue sur un pied !',sous:'Qui bouge est hypnotisé.'},bas:'Statue sur un pied',in(){o.vangc=0;o.vang=0;SON.clac()}})));
    P.push(ph('sol',5,{cle:'manege',h:{etq:e,txt:'Le manège s’arrête. Ça tourne encore ?'},in(){o.annc=0}}));return P},
  serpents(e){const an='Cette image ne bouge pas. Tenez sur un pied, bras croisés, sans la quitter des yeux.';return[
    ph('serpents',lit('Les roues immobiles '+an)+2,{cle:'s',h:{etq:e,txt:'Les roues immobiles',sous:an}}),
    ph('serpents',20,{cle:'s',h:{etq:e,txt:'Sur un pied, bras croisés !',sous:'Rien ne bouge… sauf dans votre tête. '+SOMN},bas:'Sur un pied, bras croisés',chrono:1,in(){SON.gong()}}),
    ph('serpents',9,{cle:'s',h:{etq:'Stop',txt:'Les roues tournaient ?',sous:'L’image est parfaitement fixe. Vous êtes déjà sous hypnose.'},in(){SON.clac()}})]},
  anneaux(e){const an='Fixez le point rouge. Pliez les genoux, relevez-vous : les anneaux se mettent à tourner.',so='Sans quitter le point rouge des yeux.';
    const P=[ph('anneaux',lit('Les anneaux vivants '+an)+2,{cle:'a',h:{etq:e,txt:'Les anneaux vivants',sous:an}})];
    for(let i=0;i<4;i++)P.push(ph('anneaux',3.3,{cle:'a',h:{etq:e,txt:'Pliez les genoux…',sous:so},bas:'Pliez les genoux',in(){SON.descend()}}),
      ph('anneaux',3.3,{cle:'a',h:{etq:e,txt:'Relevez-vous…',sous:so},bas:'Relevez-vous',in(){SON.monte()}}));
    P.push(ph('anneaux',9,{cle:'a',h:{etq:'Stop',txt:'Les anneaux tournaient ?',sous:'Rien n’a bougé : c’est votre cerveau qui les fait tourner.'},in(){SON.clac()}}));return P}};

/* ----- acte II : les yeux. On regarde, on vote avec ses pieds, la preuve s'anime, les trompés font le gage ----- */
function vote(o){const g=gage(),cle=o.cle;return[
  ph(o.sc,Math.max(9,lit(o.question)+3.5),{cle,h:{etq:o.e,txt:o.question,sous:'Regardez bien, sans bouger.'},bas:o.rap,in(){o.debut();SON.ding()},maj:o.vit}),
  ph(o.sc,10,{cle,h:{etq:'À vous',txt:'Votez avec vos pieds !',sous:o.consigne},bas:'Votez avec vos pieds',chrono:1,in(){HUD.etqs(o.etqs())},maj:o.vit}),
  ph(o.sc,1.8,{cle,h:{etq:'Clac',txt:'Ne bougez plus !'},bas:'Ne bougez plus',in(){SON.clac()},maj:o.vit}),
  ph(o.sc,7,{cle,h:{etq:'La preuve',txt:'Regardez…'},in(){SON.roule()},maj:o.preuve}),
  ph(o.sc,Math.max(9,lit(o.verdict+' '+g.t)+2),{cle,h:{etq:'La vérité',txt:o.verdict,sous:g.t,med:g.e},in(){o.preuve(1,7,0);HUD.marque(o.bon);SON.tada()},out(){HUD.ote()}})]}
const YEUX={
  baguettes(e){const c=E.carte,cote=tire([1,-1]),v=tire(['=','=','=','piege','vrai']),longue=cote>0?1:0,courte=1-longue,L=[1.08,1.08],N='AB';
    let bon=[],verdict='Égales, au millimètre !';
    if(v==='piege'){L[courte]*=1.08;bon=[courte];verdict=N[courte]+' est vraiment plus longue !'}
    if(v==='vrai'){L[longue]*=1.06;bon=[longue];verdict=N[longue]+' est plus longue : vos yeux disaient vrai !'}
    return vote({e,cle:'baguettes',sc:'carte',question:'Quelle baguette d’or est la plus longue ?',rap:'A ou B : la plus longue ?',consigne:MUR?'Allez du côté de A ou du côté de B. Égales ? Restez au milieu.':'Mettez-vous sur A ou sur B. Égales ? Restez au milieu.',
      etqs:()=>[{p:fp(-1.03,0),t:'A',cl:'lettre'},{p:fp(1.03,0),t:'B',cl:'lettre'}],bon,verdict,
      debut(){c.fig=1;c.u=[L[0],L[1],1,0,0,cote]},
      preuve(k){c.u[2]=1-liss(k*3);c.u[3]=liss((k-.2)/.45);c.u[4]=liss((k-.7)/.15)}})},
  pieces(e){const c=E.carte,cote=tire([1,-1]),v=tire(['=','=','=','piege','vrai']),petite=cote>0?0:1,grande=1-petite,R=[.15,.15],N='AB';
    let bon=[],verdict='Égales ! Même pièce, même taille.';
    if(v==='piege'){R[petite]*=1.1;bon=[petite];verdict=N[petite]+' est vraiment plus grande !'}
    if(v==='vrai'){R[grande]*=1.08;bon=[grande];verdict=N[grande]+' est plus grande : vos yeux disaient vrai !'}
    return vote({e,cle:'pieces',sc:'carte',question:'Quelle pièce d’or est la plus grande ?',rap:'A ou B : la plus grande ?',consigne:MUR?'Allez du côté de A ou du côté de B. Égales ? Restez au milieu.':'Mettez-vous sur A ou sur B. Égales ? Restez au milieu.',
      etqs:()=>[{p:fp(-.82,.8),t:'A',cl:'lettre'},{p:fp(.82,.8),t:'B',cl:'lettre'}],bon,verdict,
      debut(){c.fig=2;c.u=[R[0],R[1],1,0,cote]},
      preuve(k){c.u[2]=1-liss(k*2.6);c.u[3]=liss((k-.3)/.5)}})},
  dalles(e){const b=E.ombre,mir=MUR?1:tire([1,-1]),pos=(x,y)=>{const k=omS();return[-.285*mir*k+x*mir*k,-.12+y*k]};
    return vote({e,cle:'dalles',sc:'ombre',question:'Quelle dalle est la plus sombre : A ou B ?',rap:'A ou B : la plus sombre ?',consigne:MUR?'À gauche de la pièce pour A, à droite pour B. Pareilles ? Restez au milieu.':'Mettez-vous près de A ou de B. Pareilles ? Restez entre les deux.',
      etqs:()=>[{p:pos(-.625,-.375),t:'A',cl:'nu'},{p:pos(.375,-.125),t:'B',cl:'nu'}],bon:[],verdict:'La même teinte, exactement !',
      debut(){Object.assign(b,{eff:0,pont:0,mir})},
      preuve(k){b.pont=liss(k/.45);b.eff=liss((k-.5)/.4)*.9}})},
  mur(e){const w=E.mur,non=Math.random()<.34,x=()=>.62*Math.min(GLH.E[0],1.5);
    return vote({e,cle:'mur',sc:'mur',question:'Les joints gris sont-ils parallèles ?',rap:'Les joints sont-ils parallèles ?',consigne:MUR?'Allez du côté du OUI ou du côté du NON.':'Mettez-vous sur OUI ou sur NON.',
      etqs:()=>[{p:[-x(),-.3],t:'OUI'},{p:[x(),-.3],t:'NON'}],bon:[non?1:0],verdict:non?'Non ! Cette fois, ils penchent vraiment.':'Oui : parfaitement parallèles !',
      debut(){Object.assign(w,{dec:1,pente:non?.022*tire([1,-1]):0,eff:0,regles:0})},
      preuve(k){w.dec=1-liss(k/.6);w.regles=liss((k-.6)/.25);w.eff=.3*liss((k-.6)/.3)}})},
  fils(e){const c=E.carte,non=Math.random()<.34;
    return vote({e,cle:'fils',sc:'carte',question:'Les deux barres d’or sont-elles droites ?',rap:'Les barres sont-elles droites ?',consigne:MUR?'Allez du côté du OUI ou du côté du NON.':'Mettez-vous sur OUI ou sur NON.',
      etqs:()=>[{p:fp(-1.05,-.1),t:'OUI'},{p:fp(1.05,-.1),t:'NON'}],bon:[non?1:0],verdict:non?'Non ! Elles sont vraiment courbées.':'Oui : droites comme des i !',
      debut(){c.fig=3;c.u=[1,non?.03:0,0]},
      preuve(k){c.u[0]=1-liss(k/.5);c.u[2]=liss((k-.5)/.25)}})},
  ligne(e){const c=E.carte,rouge=Math.random()<.5,mir=tire([1,-1]);
    return vote({e,cle:'ligne',sc:'carte',question:'Quelle ligne prolonge la noire : la rouge ou la bleue ?',rap:'La rouge ou la bleue ?',consigne:MUR?'Allez du côté de la ROUGE ou du côté de la BLEUE.':'Mettez-vous sur ROUGE ou sur BLEUE.',
      etqs:()=>[{p:fp(-.64*mir,-.42),t:'ROUGE',cl:'rouge'},{p:fp(.66*mir,.44),t:'BLEUE',cl:'bleue'}],bon:[rouge?0:1],verdict:rouge?'C’est la rouge !':'C’est la bleue !',
      debut(){c.fig=4;c.u=[1,mir,rouge?1:0]},
      preuve(k){c.u[0]=1-liss(k/.6)}})},
  course(e){const c=E.carte,cote=tire([1,-1]),v=tire(['=','=','jaune','bleu']),iJ=cote>0?0:1,V=[1,1];let t0=0;
    if(v==='jaune')V[iJ]=1.075;if(v==='bleu')V[1-iJ]=1.075;
    return vote({e,cle:'course',sc:'carte',question:'Qui va gagner la course : le jaune ou le bleu ?',rap:'Le jaune ou le bleu ?',consigne:'Mettez-vous du côté du gagnant. Ex æquo ? Restez au milieu.',
      etqs:()=>[{p:fp(-1.22*cote,0),t:'JAUNE',cl:'jaune'},{p:fp(1.22*cote,0),t:'BLEU',cl:'marine'}],bon:v==='='?[]:[v==='jaune'?0:1],
      verdict:v==='='?'Ex æquo ! Ils avancent ensemble depuis le début.':v==='jaune'?'Le jaune gagne d’une courte tête !':'Le bleu gagne d’une courte tête !',
      debut(){c.fig=5;c.u=[0,0,1,0,cote];t0=0},
      vit(k,t,dt){t0+=dt;const a=(t0*.16)%1.3-.1;c.u[0]=a*V[0];c.u[1]=a*V[1]},
      preuve(k){c.u[2]=1-liss(k/.25);c.u[3]=liss(k/.2);const a=-.08+.99*clamp((k-.12)/.75,0,1)/1.075;c.u[0]=a*V[0];c.u[1]=a*V[1]}})}};

/* ----- acte III : la grande transe ----- */
function transe(s,i,n){const sp=E.spi,sens=i%2?1:-1,an='À mon signal : '+s.t+'.';return[
  ph('spirale',lit(an+' '+s.s)+1.5,{cle:'acte',h:{etq:`Transe · ${i} sur ${n}`,txt:an,sous:s.s,med:s.e},in(){sp.vc=.14*sens;SON.ding()}}),
  ph('spirale',13,{cle:'acte',h:{etq:'Obéissez',txt:s.c,sous:s.s,med:s.e},bas:s.c,chrono:1,in(){sp.vc=.8*sens;SON.gong();SON.shepard(sens)}}),
  ph('spirale',4.8,{cle:'acte',h:{etq:'Clac',txt:'Statue !',sous:'Plus un geste, plus un bruit.'},bas:'Statue !',in(){sp.vc=0;sp.v=0;SON.clac();SON.shepard(0)}})]}

function seance(){const s=E.spi,nb=NB[S.seance]||NB.normale,F=[],a=MUR?(Math.random()<.5?0:Math.PI)+hasard(-.3,.3)-11:hasard(0,6.28); // au mur, le regard s'arrête vers la gauche ou vers la droite
  const acte=(etq,txt,sous,niv)=>ph('spirale',court(txt+' '+sous),{cle:'acte',h:{etq,txt,sous},in(){s.vc=.16;s.oeilc=.62;SON.gong();SON.musique(niv)}});
  F.push(ph('spirale',2.4,{cle:'acte',h:null,in(){Object.assign(s,{vc:.12,ouvc:0,ouv:0,lueur:0,lueurc:0,fais:0,faisc:0});OE.fixe=0;SON.gong();SON.musique(0)}}),
    ph('spirale',court('L’hypnotiseur Approchez… et regardez-moi bien dans l’œil.'),{cle:'acte',h:{etq:'Séance d’hypnose',txt:'L’hypnotiseur',sous:'Approchez… et regardez-moi bien dans l’œil.'},in(){s.ouvc=1}}),
    ph('spirale',court('Je tromperai votre équilibre, puis vos yeux. Qui tombe dans le piège est hypnotisé : il fait le gage affiché.'),{cle:'acte',h:{etq:'La règle du jeu',txt:'Je tromperai votre équilibre, puis vos yeux.',sous:'Qui tombe dans le piège est hypnotisé : il fait le gage affiché.'}}));
  F.push(MUR?acte('Acte I','L’équilibre vacille','Tout le monde face à l’écran. '+NOMBRE[nb[0]]+' épreuves d’équilibre : regardez l’image, pas vos pieds.',1):acte('Acte I','Le sol se dérobe','Tout le monde sur l’image. '+NOMBRE[nb[0]]+' épreuves d’équilibre : regardez le sol, pas vos pieds.',1));
  pioche(MUR?'equim':'equi',MUR?['spirale','respire','serpents','anneaux']:Object.keys(EQUI),nb[0],MUR?['spirale','respire']:['spirale','puits','respire']).forEach((k,i)=>F.push(...EQUI[k](`Équilibre · ${i+1} sur ${nb[0]}`)));
  F.push(acte('Acte II','N’en croyez pas vos yeux','Regardez, puis votez avec vos pieds. La preuve s’affiche, et les trompés font le gage.',0));
  pioche('yeux',Object.keys(YEUX),nb[1],['dalles','baguettes','mur','course']).forEach((k,i)=>F.push(...YEUX[k](`Illusion · ${i+1} sur ${nb[1]}`)));
  F.push(acte('Acte III','La grande transe','Quand la spirale tourne, obéissez à l’hypnotiseur. Quand elle se fige : statue !',2));
  pioche('transe',TRANSES.map((t,i)=>i),nb[2]).forEach((k,i)=>F.push(...transe(TRANSES[k],i+1,nb[2])));
  /* le grand final : l'œil choisit quelqu'un, puis le réveil */
  const fin1='Restez où vous êtes. Mon regard va s’arrêter sur quelqu’un…',fin2='Saluez la salle comme une star : vous êtes le plus hypnotisé de la soirée.';
  F.push(ph('spirale',Math.max(8,lit('L’œil cherche sa proie '+fin1)),{cle:'acte',h:{etq:'Le grand final',txt:'L’œil cherche sa proie',sous:fin1},in(){OE.fixe=1;s.faisc=1;s.vc=.3;SON.roule()},
      maj(k){const b=a+11*(1-(1-k)*(1-k));s.rxc=Math.cos(b);s.ryc=Math.sin(b)}}),
    ph('spirale',lit('Vous, dans mon regard ! '+fin2)+3,{cle:'acte',h:{etq:'L’élu',txt:'Vous, dans mon regard !',sous:fin2,med:'🌟'},in(){s.vc=.12;SON.tada()}}),
    ph('spirale',7,{cle:'acte',h:{etq:'Le réveil',txt:'À trois, vous vous réveillez.',sous:'Un… deux…'},in(){s.faisc=0;OE.fixe=0;s.lueurc=.5;SON.musique(0)}}),
    ph('spirale',lit('Trois ! Réveillez-vous. Vous ne vous souviendrez de rien… ou presque.')+2,{cle:'acte',h:{etq:'Le réveil',txt:'Trois ! Réveillez-vous.',sous:'Vous ne vous souviendrez de rien… ou presque.'},in(){s.lueurc=1;SON.ding();SON.clac()},maj(k){if(k>.3)s.lueurc=0}}),
    ph('spirale',12,{cle:'acte',h:{etq:'Fin de la séance',txt:'L’hypnotiseur vous salue.',sous:'La prochaine séance commence dans un instant, avec d’autres tours.'},chrono:1,in(){s.lueurc=0}}));
  return F}

/* ---------- le déroulé ---------- */
let F=[],PH=null,tp=0,T=0,cleVue='spirale/acte',scVue='spirale',fondu=1,attend=null,enJeu=false,secVue=-1;
function suivant(){if(PH&&PH.out)PH.out();if(!F.length)F=seance();PH=F.shift();tp=0;secVue=-1;
  if('h'in PH)HUD.dit(PH.h);HUD.bas(PH.bas||'');
  if(PH.sc+'/'+(PH.cle||'')!==cleVue)attend=PH;else{PH.in&&PH.in();PH.pret=true}}
/* → : l'étape en cours se termine tout de suite */
function saute(){if(!enJeu||!PH)return;if(!PH.pret){PH.in&&PH.in();PH.pret=true;attend=null}tp=PH.d}
/* départ à l'acte II ou III : on garde l'ouverture de l'œil, puis on va droit à l'acte */
function ouverture(){const L=seance(),n=GEOGAME.dep.n;if(n<2)return L;const i=L.findIndex(p=>p.h&&p.h.etq===(n===2?'Acte II':'Acte III'));return i<0?L:[L[0],L[1],...L.slice(i)]}
function anime(dt){const d=S.douceur?.6:1,s=E.spi,o=E.sol,p=E.puits;
  s.v=vers(s.v,s.vc*d,dt,.7);s.ph+=s.v*dt;
  if(!OE.fixe){OE.t-=dt;if(OE.t<=0){const a=hasard(0,6.283),r=Math.sqrt(Math.random())*.9;s.rxc=Math.cos(a)*r;s.ryc=Math.sin(a)*r;OE.t=hasard(1.2,3.6)}}
  s.rx=vers(s.rx,s.rxc,dt,.13);s.ry=vers(s.ry,s.ryc,dt,.13);
  OE.cl-=dt;if(OE.cl<=0){OE.cl=hasard(2.6,6);OE.ferme=.2}if(OE.ferme>0)OE.ferme-=dt;
  s.ouv=vers(s.ouv,OE.ferme>0?0:s.ouvc,dt,.05);s.pup=vers(s.pup,clamp(.3+Math.abs(s.v)*.85,0,1),dt,.5);
  s.oeil=vers(s.oeil,s.oeilc,dt,.5);s.fais=vers(s.fais,s.faisc,dt,.4);s.lueur=vers(s.lueur,s.lueurc,dt,.9);
  o.bosse=vers(o.bosse,o.bossec,dt,o.tau);o.houle=vers(o.houle,o.houlec,dt,.8);o.phase+=o.vph*dt;o.vang=vers(o.vang,o.vangc*d,dt,.6);o.ang+=o.vang*dt;
  o.vx=vers(o.vx,o.vxc*d,dt,1);o.vy=vers(o.vy,o.vyc*d,dt,1);o.gx+=o.vx*dt;o.gy+=o.vy*dt;o.fil=vers(o.fil,o.filc,dt,.5);o.fil2=vers(o.fil2,o.fil2c,dt,.5);o.ann=vers(o.ann,o.annc,dt,.6);
  p.R=vers(p.R,p.Rc,dt,.9);p.vz=vers(p.vz,p.vzc*d,dt,.8);p.z+=p.vz*dt;p.p1=vers(p.p1,p.p1c,dt,.7);p.p2=vers(p.p2,p.p2c,dt,.7);
  SON.maj(dt)}
function avance(dt){T+=dt;
  if(enJeu){if(!PH||tp>=PH.d)suivant();tp+=dt;
    const cle=PH.sc+'/'+(PH.cle||'');
    if(cle!==cleVue){fondu-=dt/.5;if(fondu<=0){fondu=0;cleVue=cle;scVue=PH.sc;if(attend===PH){PH.in&&PH.in();PH.pret=true}attend=null}}else fondu=Math.min(1,fondu+dt/.7);
    if(PH.pret&&PH.maj)PH.maj(clamp(tp/PH.d,0,1),tp,dt);
    if(PH.chrono){const r=PH.d-tp,sec=Math.ceil(r);if(sec!==secVue){if(secVue>=0&&sec>0)SON.tic(sec<=3);secVue=sec}montre(r,PH.d,T)}else montre(-1,1,T)}
  else{if(scVue!=='spirale'){fondu-=dt/.5;if(fondu<=0){scVue='spirale';cleVue='spirale/acte'}}else fondu=Math.min(1,fondu+dt/.7)}
  anime(dt);if(BANC&&window.__vite)return;remplit(scVue);GLH.rend(scVue,T,fondu,S.douceur?.74:1,U)}

/* ---------- la page ---------- */
function cadre(){const f=S.forme==='carre'?1:innerWidth/innerHeight;GLH.cadre(f);
  const h=innerHeight,w=h*f,st=$('hud').style;st.width=w+'px';st.marginLeft=-w/2+'px';st.transform=`scaleX(${innerWidth/w})`;st.setProperty('--u',Math.min(w,h)/100+'px');$('hud').classList.toggle('etroit',f<1.25);if(enJeu)HUD.serre()}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(enJeu)document.body.classList.add('calme')},3000)}
function lance(){if(!GLH.ok)return;SON.init();SON.regle();SON.joue();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{})}catch(e){}
  document.body.className='jeu';F=ouverture();PH=null;enJeu=true;cadre();calme();if(BANC)document.body.classList.add('calme')}
function arret(){if(!enJeu)return;enJeu=false;if(PH&&PH.out)PH.out();PH=null;F=[];SON.tais();HUD.rien();document.body.className='fiche';
  Object.assign(E.spi,{vc:.1,ouvc:1,oeilc:.62,lueurc:0,faisc:0});OE.fixe=0}
function fiche(){const R=$('fRegl');R.replaceChildren();
  for(const r of REGL){if(MUR&&r.k==='rappel')continue;const l=document.createElement('div');l.className='ligne';const n=document.createElement('span');n.textContent=r.nom;const c=document.createElement('div');c.className='choix';c.setAttribute('role','group');c.setAttribute('aria-label',r.nom);
    for(const[v,t]of r.ch){const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',S[r.k]===v);
      b.onclick=()=>{S[r.k]=v;garde();fiche();cadre();SON.regle()};c.append(b)}
    l.append(n,c);R.append(l)}
  GEOGAME.depart([MUR?'Acte I : l’équilibre vacille':'Acte I : le sol se dérobe','Acte II : n’en croyez pas vos yeux','Acte III : la grande transe'],$('fRegl'));$('fDuree').textContent=MINUTES[S.seance]}
let vrai=0,lent=0,nbI=0;
function image(ms){requestAnimationFrame(image);const t=ms/1000,dr=clamp(t-vrai,0,.1);vrai=t;if(BANC)return;
  lent+=dr;if(++nbI>=90){if(lent/nbI>.024&&GLH.ppx>.5){GLH.ppx*=.85;cadre()}lent=nbI=0}
  avance(dr)}
(function demarre(){fiche();MX=$('montre').getContext('2d');
  try{Promise.all(['400 20px Limelight','400 20px "Abril Fatface"','900 20px Nunito'].map(f=>document.fonts.load(f,'Éé'))).then(()=>HUD.serre())}catch(e){}
  if(!GLH.init($('gl'))){$('panne').hidden=false;$('go').disabled=true;return}
  cadre();addEventListener('resize',cadre);$('go').onclick=lance;$('reglages').onclick=arret;
  addEventListener('keydown',e=>{if(e.key==='Escape')arret()});GEOGAME.commandes({actif:()=>enJeu,suite:saute,nom:()=>'Passer'});addEventListener('mousemove',calme);
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!BANC)arret()});
  if(BANC)window.__h={SON,avance,lance,file:f=>{F=f;PH=null},etat:()=>({ph:PH&&PH.h,tp,sc:scVue,reste:F.length}),E,S,EQUI,YEUX,TRANSES,transe,seance,cadre,HUD};
  requestAnimationFrame(image)})();
