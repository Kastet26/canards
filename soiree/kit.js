/* Jeux de soirée au sol : socle commun.
   Règles d'affichage : le texte à lire va dans un grand panneau en HAUT de l'image et y reste pendant toute l'action ;
   un rappel court est répété en bas, retourné, pour ceux d'en face ; rien d'important n'est écrit au milieu.
   Le jeu ne voit pas les joueurs : il affiche, les joueurs réagissent. */
'use strict';
const $=i=>document.getElementById(i),LS=localStorage,TAU=Math.PI*2,RAD=Math.PI/180;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),rnd=(a=1,b=0)=>b+Math.random()*(a-b),lerp=(a,b,t)=>a+(b-a)*t,lisse=t=>{t=clamp(t);return t*t*(3-2*t)};
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
/* pioche sans remise : on ne revoit un élément qu'après tous les autres */
const pioche=L=>{let p=[],der;return()=>{if(!p.length){p=melange(L);if(p.length>1&&p[p.length-1]===der)[p[0],p[p.length-1]]=[p[p.length-1],p[0]]}return der=p.pop()}};

/* ---------- réglages, gardés dans ce navigateur ---------- */
const REG={son:'spotify',bruit:1,lect:1,deux:1};
/* image au mur ou sur une télé : tout le monde regarde dans le même sens, donc pas de rappel retourné en bas */
const MUR=!!(window.ECRAN&&ECRAN.mur);
try{Object.assign(REG,JSON.parse(LS.getItem('soiree_reg')||'{}'))}catch(e){}
const garde=()=>LS.setItem('soiree_reg',JSON.stringify(REG));
/* temps laissé pour lire un texte : au moins 6 s, puis selon sa longueur et le réglage « Temps de lecture » */
const lecture=t=>clamp(3.5+String(t).split(/\s+/).length*.55,6,22)*REG.lect;

/* ---------- sons ---------- */
let ac=null,sortie=null,mzk=null,souffle=null;
const sonOn=()=>ac&&ac.state==='running';
function audio(){try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();sortie=ac.createGain();sortie.gain.value=.9;sortie.connect(ac.destination);mzk=ac.createGain();mzk.gain.value=.5;mzk.connect(sortie)}
  if(ac.state!=='running')ac.resume()}catch(e){}}
function _n(dest,a,f,d,v,type='sine',f2){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,a);if(f2)o.frequency.exponentialRampToValueAtTime(f2,a+d);
  g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+.008);g.gain.exponentialRampToValueAtTime(.0005,a+d);o.connect(g).connect(dest);o.start(a);o.stop(a+d+.05)}
function _b(dest,a,d,v,f,Q=.9,type='bandpass'){if(!souffle){souffle=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=souffle.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
  const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=souffle;s.loop=true;q.type=type;q.frequency.value=f;q.Q.value=Q;g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.0005,a+d);s.connect(q).connect(g).connect(dest);s.start(a,Math.random()*.5);s.stop(a+d+.05)}
const ok=()=>sonOn()&&REG.bruit;
const note=(f,d,v,type,q=0,f2)=>{if(ok())_n(sortie,ac.currentTime+q,f,d,v,type,f2)},bruit=(d,v,f,q=0,Q,type)=>{if(ok())_b(sortie,ac.currentTime+q,d,v,f,Q,type)};
const SON={tic:s=>note(s<=1?1320:990,.09,.3,'triangle'),
  cloche(){[[784,0],[988,.12],[1175,.24],[1568,.38]].forEach(([f,q])=>{note(f,1.3,.2,'sine',q);note(f*2.01,.5,.06,'sine',q)})},
  bravo(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>note(f,.45,.2,'triangle',i*.15))},
  sifflet(){for(let i=0;i<2;i++){note(2350,.32,.16,'sine',i*.42,2500);note(2700,.32,.1,'sine',i*.42,2600);bruit(.3,.05,3000,i*.42,3)}},
  roule(d=1.6){const n=d/.075|0;for(let i=0;i<n;i++)bruit(.07,.09+i*.011,240,i*.075);note(196,.5,.25,'sine',d,98)},
  clac(){bruit(.03,.5,4200,0,1.4);bruit(.05,.4,1800,.07,1.2);note(880,.03,.1,'square',.07)},
  pschh(){bruit(1.1,.32,5200,0,.5,'highpass')},
  bip(){note(660,.12,.2,'triangle')},
  boum(v=1){const q=rnd(.05);note(90,.9,.5*v,'sine',q,34);bruit(.5,.3*v,380,q,.6);for(let i=0;i<9;i++)bruit(.05,.1*v,rnd(7000,3000),q+.25+rnd(.9),2)},
  monte(){note(300,.9,.12,'sine',0,1500);bruit(.9,.05,2500,0,2)}};

/* musique du jeu (quand Spotify n'est pas utilisé) : une boucle de danse, toute simple */
const HZ=n=>440*Math.pow(2,(n-69)/12),_=null;
const GROOVE={
  disco:{acc:[[45,57,60,64],[41,57,60,65],[48,55,60,64],[43,55,59,62]],pied:[0,4,8,12],clap:[4,12],charley:[2,6,10,14],basse:[0,_,12,_,0,_,12,_,0,_,12,_,0,_,12,7],stab:[3,6,11,14],ton:69,
    riff:[[12,_,_,10,_,_,7,_,12,_,_,10,_,7,5,_],[],[0,_,3,_,5,_,7,_,_,_,10,_,7,_,_,_],[]]},
  latin:{acc:[[50,62,65,69],[43,62,67,71],[48,60,64,67],[45,60,64,69]],pied:[0,8],clap:[0,3,6,10,12],charley:[0,2,4,6,8,10,12,14],basse:[0,_,_,7,_,_,12,_,0,_,_,7,_,_,12,_],stab:[2,5,8,11,14],ton:74,
    riff:[[0,_,_,3,_,5,_,_,7,_,_,5,_,3,_,_],[],[12,_,10,_,7,_,_,5,_,_,7,_,_,_,_,_],[]]}};
const Zik={on:false,bpm:108,style:'disco',pas:0,quand:0,t0:0,
  joue(style,bpm){if(!sonOn())return;if(this.on&&this.style===style&&this.bpm===bpm)return;const etait=this.on;this.style=style;this.bpm=bpm;this.on=true;if(!etait){this.pas=0;this.quand=this.t0=ac.currentTime+.06}},
  stop(){this.on=false},
  /* battements écoulés depuis le départ de la boucle, ou -1 si elle ne joue pas */
  temps(){return this.on&&sonOn()?Math.max(0,(ac.currentTime-this.t0)*this.bpm/60):-1},
  tic(){if(!this.on||!sonOn())return;const d=15/this.bpm;if(this.quand<ac.currentTime-.4)this.quand=ac.currentTime+.05;
    while(this.quand<ac.currentTime+.16){this.pas16(this.pas++,this.quand,d);this.quand+=d}},
  pas16(p,a,d){const s=p%16,mes=p>>4,G=GROOVE[this.style],acc=G.acc[mes%G.acc.length];
    if(G.pied.includes(s))_n(mzk,a,125,.17,.95,'sine',42);
    if(G.clap.includes(s))_b(mzk,a,.1,this.style==='latin'?.22:.5,this.style==='latin'?2600:1700,1.3);
    if(G.charley.includes(s))_b(mzk,a,.035,.13,8500,.8,'highpass');
    if(G.basse[s]!=null)_n(mzk,a,HZ(acc[0]+G.basse[s]),d*1.7,.5,'triangle');
    if(G.stab.includes(s))for(const n of acc.slice(1))_n(mzk,a,HZ(n),d*1.3,.12,'triangle');
    const r=G.riff[(mes>>1)%G.riff.length][s];if(r!=null)_n(mzk,a,HZ(G.ton+r),d*2.2,.13,'sine')}};

/* la musique voulue par le jeu : Spotify s'il est connecté, sinon la musique du jeu, sinon un coup de sifflet à la coupure */
const MUS={etat:null,style:'disco',bpm:108,
  mode(){return REG.son==='silence'?'silence':REG.son==='spotify'&&SPOT.on?'spotify':'jeu'},
  joue(b){b=!!b;if(b===this.etat)return;const avant=this.etat,md=this.mode();this.etat=b;
    if(md==='spotify'){if(avant===null&&b)SPOT.lance();else SPOT.veut(b)}else if(md==='jeu'){if(b)Zik.joue(this.style,this.bpm);else Zik.stop()}else if(!b&&avant)SON.sifflet()},
  suivant(){if(this.mode()==='spotify')SPOT.suivant()},
  libre(){Zik.stop();if(this.etat===false)SPOT.libre();this.etat=null}};

/* ---------- dessin ---------- */
const cv=$('c'),x=cv.getContext('2d');let W=0,H=0,D=1,m=0,g=0,now=0,dt=0,ZH={x:0,y:0,w:0,h:0};
const TITRE=z=>'400 '+z+'px "Lilita One",system-ui,sans-serif',TEXTE=z=>'900 '+z+'px Nunito,system-ui,"Segoe UI",sans-serif',EMO=z=>z+'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
function rr(c,px,py,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(px+r,py);c.arcTo(px+w,py,px+w,py+h,r);c.arcTo(px+w,py+h,px,py+h,r);c.arcTo(px,py+h,px,py,r);c.arcTo(px,py,px+w,py,r);c.closePath()}
function taille(){D=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*D);cv.height=Math.round(H*D);m=Math.min(W,H);g=m*.022;
  ZH={x:g,y:g,w:W-2*g,h:Math.min(H*.26,W*.3)};CACHE.clear();for(const k in JEUX)JEUX[k].fond=null}
/* la zone libre sous le panneau du haut (et au-dessus du rappel du bas) */
const zone=()=>{const y=ZH.y+ZH.h+g,b=REG.deux&&!MUR?H*.075+2*g:g;return{x:g,y,w:W-2*g,h:H-y-b,cx:W/2,cy:y+(H-y-b)/2}};
/* un décor fixe est peint une seule fois dans une toile à part */
function toile(f){const o=document.createElement('canvas');o.width=cv.width;o.height=cv.height;const c=o.getContext('2d');c.scale(D,D);f(c);return o}
function ombreBords(c,a=.6,r0=.35){const v=c.createRadialGradient(W/2,H/2,m*r0,W/2,H/2,Math.hypot(W,H)*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(8,4,0,'+a+')');c.fillStyle=v;c.fillRect(0,0,W,H)}
/* parquet de lames : teinte (degrés), clarté de base, nombre de lames sur le petit côté */
function parquet(c,o={}){const ph=m/(o.n||13),te=o.teinte==null?26:o.teinte,cl=o.clair||42,sa=o.sat||36;c.fillStyle='#7a5632';c.fillRect(0,0,W,H);
  for(let y=0;y<H;y+=ph){let px=-rnd(ph*3);while(px<W){const l=ph*rnd(5.2,2.6),t=Math.random();c.fillStyle='hsl('+(te+t*8)+','+(sa+rnd(10))+'%,'+(cl+t*12)+'%)';c.fillRect(px,y,l+1,ph+1);
      c.globalAlpha=.11;c.strokeStyle='#3a220e';c.lineWidth=1;for(let k=0;k<5;k++){const yy=y+rnd(ph);c.beginPath();c.moveTo(px,yy);c.bezierCurveTo(px+l*.3,yy+rnd(4,-4),px+l*.7,yy+rnd(4,-4),px+l,yy+rnd(3,-3));c.stroke()}
      if(Math.random()<.16){c.globalAlpha=.16;c.fillStyle='#2a1608';c.beginPath();c.ellipse(px+rnd(l),y+rnd(ph*.8,ph*.2),ph*.13,ph*.07,0,0,TAU);c.fill()}
      c.globalAlpha=.5;c.fillStyle='#22120a';c.fillRect(px+l-1,y,1.5,ph);c.globalAlpha=1;px+=l}
    c.globalAlpha=.42;c.fillStyle='#22120a';c.fillRect(0,y,W,1.5);c.globalAlpha=1}}
/* grain fin posé sur une surface (tissu, pierre, papier) */
let _grain=null;function grain(c,a=1){if(!_grain){const e=document.createElement('canvas');e.width=e.height=128;const k=e.getContext('2d');for(let j=0;j<128;j+=2)for(let i=0;i<128;i+=2){k.fillStyle=(Math.random()>.5?'rgba(255,255,255,':'rgba(0,0,0,')+(.03+Math.random()*.1)+')';k.fillRect(i,j,2,2)}_grain=e}
  c.save();c.globalAlpha=a;c.fillStyle=c.createPattern(_grain,'repeat');c.fillRect(0,0,W,H);c.restore()}

/* texte ajusté à sa case (taille et retours à la ligne calculés une fois par texte) */
const CACHE=new Map;
function mise(txt,w,h,police,lignes){const k=txt+'|'+Math.round(w)+'|'+Math.round(h)+'|'+lignes+police(1);let r=CACHE.get(k);if(r)return r;const mots=String(txt).split(/\s+/);
  for(let z=h*.86;z>=7;z*=.94){x.font=police(z);const L=[];let l='';for(const mot of mots){const e=l?l+' '+mot:mot;if(!l||x.measureText(e).width<=w)l=e;else{L.push(l);l=mot}}L.push(l);
    if(L.length<=lignes&&L.length*z*1.14<=h&&L.every(s=>x.measureText(s).width<=w)){r={z,L};break}}
  r=r||{z:7,L:[String(txt)]};if(CACHE.size>400)CACHE.clear();CACHE.set(k,r);return r}
function ecrit(txt,px,py,w,h,col,police=TEXTE,lignes=3){const r=mise(txt,w,h,police,lignes);x.font=police(r.z);x.fillStyle=col;x.textAlign='center';x.textBaseline='middle';r.L.forEach((s,i)=>x.fillText(s,px,py+(i-(r.L.length-1)/2)*r.z*1.14));return r.z}
function emo(e,px,py,z){x.font=EMO(z);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText(e,px,py)}

/* LE PANNEAU DU HAUT : étiquette, pictogramme, texte principal sur trois lignes au plus, ligne d'aide, barre de temps.
   o = {etq, emo, txt, sous, c (couleur d'accent), a (apparition 0..1), prog (0..1)} */
function haut(o){const a=o.a==null?1:clamp(o.a);if(a<=0)return;const z=ZH,c=o.c||'#ffcf50';x.save();x.globalAlpha=a;x.translate(0,-(1-a)*z.h*.3);
  x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=m*.03;x.shadowOffsetY=m*.008;x.fillStyle='rgba(18,13,10,.94)';rr(x,z.x,z.y,z.w,z.h,z.h*.16);x.fill();x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0;
  x.strokeStyle=c;x.lineWidth=Math.max(2,m*.005);rr(x,z.x+m*.008,z.y+m*.008,z.w-m*.016,z.h-m*.016,z.h*.13);x.stroke();
  let tx=z.x+z.h*.16,tw=z.w-z.h*.32;
  if(o.emo){const r=z.h*.34,ex=z.x+z.h*.52,ey=z.y+z.h*.5,gr=x.createRadialGradient(ex-r*.3,ey-r*.35,r*.1,ex,ey,r);gr.addColorStop(0,'#fff9e8');gr.addColorStop(1,'#ead6ac');x.fillStyle=gr;x.beginPath();x.arc(ex,ey,r,0,TAU);x.fill();
    x.strokeStyle=c;x.lineWidth=m*.006;x.stroke();emo(o.emo,ex,ey+r*.06,r*1.16);tx=z.x+z.h*.98;tw=z.x+z.w-z.h*.16-tx}
  const cx=tx+tw/2;let y0=z.y+z.h*.1,y1=z.y+z.h*(o.prog==null?.9:.86);
  if(o.etq){const eh=z.h*.17;x.font=TEXTE(eh*.7);const ew=x.measureText(o.etq).width+eh*1.2;x.fillStyle=c;rr(x,cx-ew/2,y0,ew,eh,eh/2);x.fill();x.fillStyle='#1c1208';x.textAlign='center';x.textBaseline='middle';x.fillText(o.etq,cx,y0+eh*.54);y0+=eh+z.h*.035}
  if(o.sous){const sh=z.h*.15;ecrit(o.sous,cx,y1-sh/2,tw,sh,'#dccbb0',TEXTE,1);y1-=sh+z.h*.015}
  ecrit(o.txt||'',cx,(y0+y1)/2,tw,y1-y0,o.ct||'#fff8ea',TITRE,o.lignes||3);
  if(o.prog!=null){const bw=z.w-z.h*.6,bx=z.x+z.h*.3,by=z.y+z.h*.9,bh=Math.max(3,m*.008);x.fillStyle='rgba(255,255,255,.15)';rr(x,bx,by,bw,bh,bh/2);x.fill();x.fillStyle=c;rr(x,bx,by,Math.max(bh,bw*clamp(o.prog)),bh,bh/2);x.fill()}
  x.restore()}
/* le rappel du bas, retourné pour ceux d'en face */
function bas(txt,c='#ffcf50'){if(MUR||!REG.deux||!txt)return;const h=H*.075,w=Math.min(W-2*g,m*1.5);x.save();x.translate(W/2,H-g-h/2);x.rotate(Math.PI);x.fillStyle='rgba(18,13,10,.92)';rr(x,-w/2,-h/2,w,h,h/2);x.fill();
  x.strokeStyle=c;x.lineWidth=Math.max(1.5,m*.004);rr(x,-w/2+m*.006,-h/2+m*.006,w-m*.012,h-m*.012,h/2);x.stroke();ecrit(txt,0,h*.03,w-h*1.2,h*.72,'#fff8ea',TITRE,1);x.restore()}
/* anneau de compte à rebours : f = part restante, n = secondes à écrire au centre */
function anneau(px,py,r,f,c='#ffcf50',n){x.save();x.fillStyle='rgba(18,13,10,.86)';x.beginPath();x.arc(px,py,r*1.16,0,TAU);x.fill();x.lineCap='round';x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=r*.16;x.beginPath();x.arc(px,py,r,0,TAU);x.stroke();
  x.strokeStyle=c;x.beginPath();x.arc(px,py,r,-Math.PI/2,-Math.PI/2+TAU*clamp(f));x.stroke();if(n!=null){x.font=TITRE(r*1.05);x.fillStyle='#fff8ea';x.textAlign='center';x.textBaseline='middle';x.fillText(n,px,py+r*.06)}x.restore()}

/* ---------- le mannequin de bois qui montre les poses ----------
   Une pose = dix angles en degrés, vus de face : bras gauche (épaule, coude), bras droit, jambe gauche (hanche, genou), jambe droite, buste, tête.
   Épaule : 0 = bras le long du corps, 90 = à l'horizontale, 180 = en l'air. Le coude et le genou s'ajoutent à l'angle du membre. */
const POSE=(la,le,ra,re,ll,lk,rl,rk,t=0,h=0)=>[la,le,ra,re,ll,lk,rl,rk,t,h];
const mixPose=(A,B,t)=>A.map((a,i)=>lerp(a,B[i],t));
const BOIS=['#f3d6a4','#cd9c60','#8a5a2b'];
function mannequin(cx,sol,h,v,o={}){const [c1,c2,c3]=o.pal||BOIS,t=v[8]*RAD,th=(v[8]+v[9])*RAD,T=.3,U=.165,F=.165,C=.245,S=.245,SE=.108,HA=.062,
  rot=(a,b,q=t)=>[a*Math.cos(q)-b*Math.sin(q),a*Math.sin(q)+b*Math.cos(q)],M={};let plus=0;
  for(const s of[-1,1]){const i=s<0?0:2,a=v[i]*RAD,e=(v[i]+v[i+1])*RAD,ep=rot(SE*s,-T),d1=rot(s*Math.sin(a),Math.cos(a)),d2=rot(s*Math.sin(e),Math.cos(e)),co=[ep[0]+d1[0]*U,ep[1]+d1[1]*U],ma=[co[0]+d2[0]*F,co[1]+d2[1]*F],
      l=v[i+4]*RAD,k=(v[i+4]+v[i+5])*RAD,ha=[HA*s,0],ge=[ha[0]+s*Math.sin(l)*C,Math.cos(l)*C],pi=[ge[0]+s*Math.sin(k)*S,ge[1]+Math.cos(k)*S];
    M[s]={ep,co,ma,mn:[ma[0]+d2[0]*.035,ma[1]+d2[1]*.035],ha,ge,pi};plus=Math.max(plus,pi[1])}
  const oy=sol-(plus+.035)*h-(o.saut||0),P=q=>[cx+q[0]*h,oy+q[1]*h];
  const seg=(A,B,w)=>{const a=P(A),b=P(B),e=w*h;x.lineCap='round';x.strokeStyle=c3;x.lineWidth=e*1.14;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();x.strokeStyle=c2;x.lineWidth=e;x.stroke();
    x.strokeStyle=c1;x.lineWidth=e*.42;x.beginPath();x.moveTo(a[0]-e*.17,a[1]-e*.17);x.lineTo(b[0]-e*.17,b[1]-e*.17);x.stroke()};
  const boule=(A,r)=>{const a=P(A),e=r*h,gr=x.createRadialGradient(a[0]-e*.35,a[1]-e*.4,e*.1,a[0],a[1],e);gr.addColorStop(0,c1);gr.addColorStop(.6,c2);gr.addColorStop(1,c3);x.fillStyle=gr;x.beginPath();x.arc(a[0],a[1],e,0,TAU);x.fill()};
  x.save();
  /* ombre au sol */
  x.fillStyle='rgba(0,0,0,'+(.3*clamp(1-(o.saut||0)/(h*.4),.3,1))+')';x.beginPath();x.ellipse(cx,sol,h*.24,h*.045,0,0,TAU);x.fill();
  for(const s of[-1,1]){const q=M[s];seg(q.ha,q.ge,.082);seg(q.ge,q.pi,.066);boule(q.ge,.046);const p=P(q.pi);x.fillStyle=c3;x.beginPath();x.ellipse(p[0]+s*h*.022,p[1]+h*.012,h*.058,h*.03,s*.12,0,TAU);x.fill();x.fillStyle=c2;x.beginPath();x.ellipse(p[0]+s*h*.022,p[1]+h*.006,h*.05,h*.022,s*.12,0,TAU);x.fill()}
  /* bassin, ventre, buste */
  const poly=(L,r)=>{x.beginPath();L.forEach((q,i)=>{const p=P(q);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath();const a=P(L[0]),b=P(L[1]),gr=x.createLinearGradient(a[0],a[1],b[0],b[1]);gr.addColorStop(0,c1);gr.addColorStop(1,c2);x.fillStyle=gr;x.lineJoin='round';x.strokeStyle=c3;x.lineWidth=h*.012;x.fill();x.stroke()};
  poly([rot(-.078,-.085),rot(.078,-.085),[.085,.02],[-.085,.02]]);boule(rot(0,-.1),.062);
  poly([rot(-SE-.012,-T+.005),rot(SE+.012,-T+.005),rot(.07,-.125),rot(-.07,-.125)]);
  /* cou et tête */
  const cou=rot(0,-T),tete=[cou[0]+Math.sin(th)*.125,cou[1]-Math.cos(th)*.125];seg(cou,[cou[0]+Math.sin(th)*.05,cou[1]-Math.cos(th)*.05],.05);
  const pt=P(tete);x.save();x.translate(pt[0],pt[1]);x.rotate(th);const gr=x.createRadialGradient(-h*.025,-h*.03,h*.01,0,0,h*.085);gr.addColorStop(0,c1);gr.addColorStop(.65,c2);gr.addColorStop(1,c3);x.fillStyle=gr;x.beginPath();x.ellipse(0,0,h*.064,h*.082,0,0,TAU);x.fill();x.restore();
  /* bras, par-dessus le buste */
  for(const s of[-1,1]){const q=M[s];boule(q.ep,.05);seg(q.ep,q.co,.068);seg(q.co,q.ma,.056);boule(q.co,.038);boule(q.mn,.042)}
  x.restore()}

/* ---------- confettis, étincelles, éclair ---------- */
const PART=[],CONF=['#ffcf50','#ff6b5e','#5ec8ff','#7be07f','#ff8fd0','#fff8ea'];let eclair=0;
function confettis(px,py,n=70,cols=CONF,v=1){for(let i=0;i<n;i++){const a=rnd(TAU),s=rnd(m*.9,m*.2)*v;PART.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:rnd(TAU),vr:rnd(9,-9),z:rnd(m*.02,m*.009),c:cols[i%cols.length],n:0,d:rnd(2.6,1.3),f:1.6})}}
function particules(){for(let i=PART.length-1;i>=0;i--){const p=PART[i];p.n+=dt;if(p.n>=p.d){PART.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-p.f*dt;p.vy*=1-p.f*dt;if(p.g)p.vy+=p.g*dt;p.r+=p.vr*dt;
    x.save();x.globalAlpha=clamp((p.d-p.n)*1.5);x.fillStyle=p.c;if(p.rond){if(p.lueur)x.globalCompositeOperation='lighter';x.beginPath();x.arc(p.x,p.y,p.z*(p.fond?clamp((p.d-p.n)/p.d,.2,1):1),0,TAU);x.fill()}else{x.translate(p.x,p.y);x.rotate(p.r);x.fillRect(-p.z/2,-p.z*.3,p.z,p.z*.6)}x.restore()}
  if(eclair>0){x.fillStyle='rgba(255,255,255,'+clamp(eclair)+')';x.fillRect(0,0,W,H);eclair-=dt*2.2}}

/* ---------- les jeux, l'accueil, la fiche ---------- */
const JEUX={},ORDRE=[];let J=null,EN=false;
/* Rythme commun à Geogame : on ne fait pas attendre. Un jeu à niveaux les nomme dans « niveaux » : la fiche montre alors
   « Niveau de départ » en tête des réglages (DEPART, remis à 1 à chaque ouverture). Pendant la partie, la touche → passe
   à la suite (J.suite() s'il existe, sinon l'étape en cours se termine tout de suite) et la touche ← appelle J.retour(). */
let DEPART=1;
function majDepart(){let e=$('fDepart');if(!e){e=document.createElement('div');e.id='fDepart';$('fRegl').before(e)}const L=J&&J.niveaux;if(!L){e.innerHTML='';return}DEPART=clamp(DEPART,1,L.length);
  e.innerHTML='<div class="ligne"><span>Niveau de départ</span><div class="choix">'+L.map((_,i)=>'<button type="button" data-d="'+(i+1)+'" aria-pressed="'+(DEPART===i+1)+'">'+(i+1)+'</button>').join('')+'</div><small>'+L[DEPART-1]+'</small></div>';
  e.onclick=ev=>{const b=ev.target.closest('button[data-d]');if(b){DEPART=+b.dataset.d;majDepart()}}}
const passable=j=>!!j&&!j.sansSuite&&(!!j.suite||(typeof j.va==='function'&&'t0'in j));
function suite(){if(!EN||!passable(J))return;if(J.suite)J.suite();else J.t0=now-1e4}
function jeu(cle,o){if(MUR&&o.mur)Object.assign(o,o.mur);o.cle=cle;JEUX[cle]=o;ORDRE.push(cle);for(const k in o.defaut||{})if(!(k in REG))REG[k]=o.defaut[k]}
function majFiche(){for(const b of document.querySelectorAll('#fRegl .choix button')){const k=b.parentNode.dataset.k,L=J._regl.find(l=>l[0]===k);b.setAttribute('aria-pressed',String(L[2][+b.dataset.i][0]===REG[k]))}
  if(!J.musique)return;const e=$('spEtat');e.textContent=SPOT.texte();e.style.color=SPOT.on&&!['aucun','rien','premium','reseau'].includes(SPOT.etat)?'#7be07f':'#ffb08a';
  $('spCle').hidden=SPOT.on;$('spDeco').hidden=!SPOT.on;if(!$('cid').value)$('cid').value=SPOT.cid;$('uri').textContent=SPOT.retour;
  $('spAide').textContent=SPOT.on?'Lance ta playlist dans Spotify, puis démarre le jeu : il la coupe et la relance tout seul.':'Sans Spotify, le jeu joue sa propre musique. Tu peux aussi choisir « Silence » et mettre ta musique à côté.'}
function fiche(cle){J=JEUX[cle];EN=false;document.body.className='fiche';$('fNom').textContent=J.nom;$('fMot').textContent=J.mot;$('fRegles').innerHTML=J.regles.map(r=>'<li>'+r+'</li>').join('');
  J._regl=(J.regl||[]).concat(J.musique?[['son','Musique',[['spotify','Spotify'],['jeu','Musique du jeu'],['silence','Silence']]]]:[],
    J.textes?[['lect','Temps de lecture',[[1,'Normal'],[1.4,'Long'],[1.8,'Très long']]],['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]]]:[],[['bruit','Bruitages',[[1,'Oui'],[0,'Non']]]]).filter(l=>!(MUR&&l[0]==='deux'));
  $('fRegl').innerHTML=J._regl.map(([k,t,C])=>'<div class="ligne"><span>'+t+'</span><div class="choix" data-k="'+k+'">'+C.map((c,i)=>'<button type="button" data-i="'+i+'">'+c[1]+'</button>').join('')+'</div></div>').join('');
  $('spBox').hidden=!J.musique;DEPART=1;majDepart();majFiche();history.replaceState(null,'','?jeu='+cle);J.fond=null;J.ph='demo';J.t0=now;$('fiche').scrollTop=0}
function menu(){J=null;EN=false;document.body.className='menu';history.replaceState(null,'',location.pathname)}
function lance(){audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  document.body.className='jeu';EN=true;MUS.etat=null;PART.length=0;eclair=0;J.debut();calme()}
function arret(){if(!EN)return;EN=false;if(J.fin)J.fin();MUS.libre();PART.length=0;J.ph='demo';J.t0=now;document.body.className='fiche';if(SPOT.on)SPOT.morceau().then(majFiche);majFiche()}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(EN)document.body.classList.add('calme')},3000)}

let bulles=null;
function fondMenu(){const v=x.createLinearGradient(0,0,W,H);v.addColorStop(0,'#3a2114');v.addColorStop(1,'#140c08');x.fillStyle=v;x.fillRect(0,0,W,H);bulles=bulles||Array.from({length:26},()=>({x:rnd(),y:rnd(),r:rnd(.09,.02),v:rnd(.02,.006),c:CONF[rnd(CONF.length)|0],p:rnd(TAU)}));
  x.save();x.globalCompositeOperation='lighter';for(const b of bulles){b.y-=b.v*dt;if(b.y<-.15)b.y=1.15;const px=(b.x+Math.sin(now*.3+b.p)*.03)*W,py=b.y*H,r=b.r*m,gr=x.createRadialGradient(px,py,0,px,py,r);gr.addColorStop(0,b.c+'55');gr.addColorStop(1,b.c+'00');x.fillStyle=gr;x.beginPath();x.arc(px,py,r,0,TAU);x.fill()}x.restore()}
/* « now » suit l'horloge réelle même si l'affichage rame ; dt, pour les animations, est plafonné */
let vrai=0;
function image(ms){const t=ms/1000,dr=clamp(t-vrai,0,.3)*(window.__vit||1);vrai=t;now+=dr;dt=Math.min(.05,dr);if(window.__fige)return requestAnimationFrame(image);x.setTransform(D,0,0,D,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';Zik.tic();
  if(J){if(!J.fond&&J.peint)J.fond=toile(c=>J.peint(c));J.image(EN)}else fondMenu();particules();requestAnimationFrame(image)}

function demarre(){taille();
  $('cartes').innerHTML=ORDRE.filter(k=>!(MUR&&JEUX[k].sol)).map(k=>{const j=JEUX[k];return '<button type="button" class="carte" data-k="'+k+'"><span class="img">'+j.emo+'<img src="vignette/'+k+'.jpg" alt="" loading="lazy" onerror="this.remove()"></span><b>'+j.nom+'</b><small>'+j.mot+'</small><em>'+j.tags.map(t=>'<span>'+t+'</span>').join('')+'</em></button>'}).join('');
  $('cartes').onclick=e=>{const b=e.target.closest('.carte');if(b)fiche(b.dataset.k)};
  $('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;REG[k]=J._regl.find(l=>l[0]===k)[2][+b.dataset.i][0];garde();CACHE.clear();J.fond=null;majFiche()};
  $('retour').onclick=menu;$('go').onclick=lance;$('reglages').onclick=arret;
  $('spBtn').onclick=async()=>{sessionStorage.setItem('soiree_jeu',J.cle);if(!await SPOT.connecte($('cid').value,'soiree'))$('spEtat').textContent='Le Client ID doit faire 32 caractères (chiffres et lettres de a à f).'};
  $('spDeco').onclick=()=>{SPOT.deco();majFiche()};
  addEventListener('keydown',e=>{if(e.key==='Escape')arret()});addEventListener('mousemove',calme);addEventListener('resize',taille);
  if(window.GEOGAME)GEOGAME.commandes({actif:()=>EN&&passable(J),suite,get retour(){return J&&J.retour?()=>J.retour():null},nom:()=>J&&J.nomSuite||'Passer'});
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&EN&&!window.__banc)arret()});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>CACHE.clear());
  const q=new URLSearchParams(location.search).get('jeu')||(SPOT.etat?sessionStorage.getItem('soiree_jeu'):'');if(q&&JEUX[q])fiche(q);
  if(SPOT.on)SPOT.morceau().then(()=>J&&majFiche());requestAnimationFrame(image);window.__s={REG,JEUX,MUS,Zik,lance,arret,fiche,suite,get J(){return J},get EN(){return EN},get now(){return now}}}
