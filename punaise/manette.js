/* Le défi Geopix : le téléphone (ou la tablette) d'un joueur. Une carte, une punaise qu'on pose du doigt et qu'on ajuste en glissant, sous une loupe.
   Tout ce qui s'affiche vient de l'écran ; l'appareil renvoie des gestes numérotés et les répète jusqu'à ce que l'écran confirme :
     P prêt · R réglage (c cartes, d durée, p public) · X punaise [x, y] · J joker · V valider · S suite · N nouvelle partie.
   La punaise est envoyée pendant qu'on la déplace (quatre fois par seconde au plus) : si le « Stop ! » tombe le doigt encore posé, elle compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,TAU=Math.PI*2;
const NOMS=['Boussole','Atlas','Globe','Azimut','Escale','Sextant','Méridien','Latitude','Cap','Compas'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},nb=n=>Math.round(+n).toLocaleString('fr-FR').replace(/\u202f/g,'\u00a0');
const typo=t=>String(t||'').replace(/ ([!?;:»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/(\d) (points?|km|s)\b/g,'$1\u00a0$2');
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},tx=(i,x)=>{const e=typeof i==='string'?$(i):i;x=typo(x);if(e.textContent!==x)e.textContent=x};
const coul=()=>COULEURS[moi.c][1],lum=c=>{const n=parseInt(c.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255},clair=c=>lum(c)>.62;
const fonce=(c,k)=>{const n=parseInt(c.slice(1),16);return`rgb(${(n>>16)*k|0},${(n>>8&255)*k|0},${(n&255)*k|0})`};
$('nom').value=moi.n;const cs=$('couleurs');COULEURS.forEach(([n,c],i)=>{const b=el('button');b.style.background=c;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.append(b)});
function peint(){document.documentElement.style.setProperty('--c',coul());const p=$('t_c');p.textContent=(moi.n.trim()[0]||'?').toUpperCase();p.classList.toggle('sombre',lum(coul())<.3);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c));for(const K of CARTES)K.sale=true}
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
let page='accueil';function montre(id){$('tete').classList.toggle('on',id!=='accueil');if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0}
addEventListener('contextmenu',e=>e.preventDefault());
let msgT=0;function message(t){const e=$('msg');e.textContent=typo(t);e.className='on';clearTimeout(msgT);msgT=setTimeout(()=>e.className='',2400)}
async function eveil(){try{if('wakeLock'in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});

/* ---------- les cartes : une image par carte (jour, nuit), chargée quand on en a besoin ---------- */
const IMG={},CARTES=[];
function image(nom){let o=IMG[nom];if(!o){o=IMG[nom]={im:new Image(),ok:false};o.im.onload=()=>{o.ok=true;for(const K of CARTES)K.sale=true};o.im.src='cartes/'+nom+'.webp'}return o}
/* une carte à l'écran : ce qu'elle montre (vue = [x, y, côté] en parts de carte), la punaise, et le doigt s'il est posé */
function Carte(id,surPose){const boite=$(id),cv=boite.querySelector('canvas'),
    K={boite,cv,c:cv.getContext('2d'),W:0,cote:0,dpr:1,nom:'france',nuit:0,env:0,vue:[0,0,1],km:1200,pin:null,pinT:-9,verrou:false,doigt:null,rep:null,sale:true,surPose};
  CARTES.push(K);new ResizeObserver(()=>taille(K)).observe(boite);
  if(surPose){cv.addEventListener('pointerdown',e=>{e.preventDefault();if(K.verrou){message('Ta punaise est validée : elle ne bouge plus.');return}
      try{cv.setPointerCapture(e.pointerId)}catch(x){}K.doigt={id:e.pointerId,t:reel()};bouge(K,e)});
    cv.addEventListener('pointermove',e=>bouge(K,e));
    const leve=e=>{if(!K.doigt||e.pointerId!==K.doigt.id)return;K.doigt=null;K.pinT=reel();K.sale=true;if(K.pin)K.surPose(K.pin,true)};
    cv.addEventListener('pointerup',leve);cv.addEventListener('pointercancel',leve)}
  return K}
function taille(K){const r=K.boite.getBoundingClientRect(),c=Math.floor(Math.min(r.width,r.height));if(c<=0)return;K.cote=c;K.dpr=Math.min(2.5,window.devicePixelRatio||1);
  K.cv.style.width=K.cv.style.height=c+'px';K.cv.width=K.cv.height=K.W=Math.round(c*K.dpr);K.sale=true}
function bouge(K,e){if(!K.doigt||e.pointerId!==K.doigt.id)return;const r=K.cv.getBoundingClientRect();let x=clamp((e.clientX-r.left)/r.width,0,1),y=clamp((e.clientY-r.top)/r.height,0,1);
  if(K.env){x=1-x;y=1-y}K.pin=[clamp(K.vue[0]+x*K.vue[2],.002,.998),clamp(K.vue[1]+y*K.vue[2],.002,.998)];K.sale=true;K.surPose(K.pin,false)}
const versToile=(K,p)=>{let u=(p[0]-K.vue[0])/K.vue[2],v=(p[1]-K.vue[1])/K.vue[2];if(K.env){u=1-u;v=1-v}return[u*K.W,v*K.W]};
function regle(K,o){for(const k in o){const a=o[k],b=K[k];if(a!==b&&JSON.stringify(a)!==JSON.stringify(b)){K[k]=a;K.sale=true}}}

/* le fond : l'image de la carte dans la vue, tournée d'un demi-tour si la carte est à l'envers */
function fond(K,c){const W=K.W,s=W/K.vue[2],o=image(K.nom+(K.nuit?'-nuit':''));c.save();if(K.env){c.translate(W,W);c.scale(-1,-1)}
  c.fillStyle=K.nuit?'#030a16':'#123a5e';c.fillRect(0,0,W,W);if(o.ok)c.drawImage(o.im,-K.vue[0]*s,-K.vue[1]*s,s,s);c.restore()}
/* une punaise : la pointe en (x, y), une aiguille, une tête ronde. k : de 0 (en l'air) à 1 (plantée) */
function punaise(c,x,y,R,col,txt,k,etoile){const ty=y-(1-k)*R*2.2,hy=ty-2.75*R;
  c.globalAlpha=.4;c.beginPath();c.ellipse(x+.5*R+(1-k)*R,y+.12*R,R*(.55+.45*k),R*.3*(.55+.45*k),0,0,TAU);c.fillStyle='#000';c.fill();c.globalAlpha=1;
  c.beginPath();c.moveTo(x,ty);c.lineTo(x,hy);c.lineWidth=.3*R;c.strokeStyle='#1b2430';c.stroke();c.lineWidth=.14*R;c.strokeStyle='#dfe7f1';c.stroke();
  const g=c.createRadialGradient(x-R*.38,hy-R*.42,R*.08,x,hy,R*1.05);g.addColorStop(0,'#fff');g.addColorStop(.28,col);g.addColorStop(1,fonce(col,.62));
  c.beginPath();c.arc(x,hy,R,0,TAU);c.fillStyle=g;c.fill();c.lineWidth=.16*R;c.strokeStyle=clair(col)?'#3a3320':'#fff';c.stroke();
  if(etoile){c.fillStyle='#5c3d00';c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,l=(i%2?.28:.62)*R;c[i?'lineTo':'moveTo'](x+Math.cos(a)*l,hy+Math.sin(a)*l)}c.closePath();c.fill()}
  else{c.fillStyle=clair(col)?'#221a08':'#fff';c.font=`800 ${1.25*R}px Overpass,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(txt,x,hy+.09*R)}}
const rebond=k=>{const n=7.5625,d=2.75;return k<1/d?n*k*k:k<2/d?n*(k-=1.5/d)*k+.75:k<2.5/d?n*(k-=2.25/d)*k+.9375:n*(k-=2.625/d)*k+.984375};
function dessine(K,t){const c=K.c,W=K.W,u=W/100;if(!W)return;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.lineJoin=c.lineCap='round';fond(K,c);
  const R=Math.max(2.6*u,9*K.dpr),A=K.rep;
  if(A){   /* la réponse : le tracé du fleuve, le contour de la zone, ou le lieu et son cercle « dans le mille » */
    const trace=L=>{c.beginPath();for(let i=0;i<L.length;i+=2){const e=versToile(K,[L[i],L[i+1]]);i?c.lineTo(e[0],e[1]):c.moveTo(e[0],e[1])}};
    if(A.fo&&A.fo.l){trace(A.fo.l);for(const[w,col]of[[2.2*u,'rgba(4,20,48,.75)'],[1.4*u,'#2f9bff'],[.45*u,'#e6f6ff']]){c.lineWidth=w;c.strokeStyle=col;c.stroke()}}
    if(A.fo&&A.fo.z){c.beginPath();for(const L of A.fo.z){for(let i=0;i<L.length;i+=2){const e=versToile(K,[L[i],L[i+1]]);i?c.lineTo(e[0],e[1]):c.moveTo(e[0],e[1])}c.closePath()}
      c.fillStyle='rgba(255,210,74,.22)';c.fill();c.lineWidth=1.3*u;c.strokeStyle='rgba(4,12,24,.6)';c.stroke();c.lineWidth=.7*u;c.strokeStyle='#ffd24a';c.stroke()}
    if(A.ty==='lieu'&&A.a){const e=versToile(K,A.a),r=A.r0/K.km/K.vue[2]*W;c.beginPath();c.arc(e[0],e[1],r,0,TAU);c.fillStyle='rgba(255,210,74,.22)';c.fill();c.lineWidth=.9*u;c.strokeStyle='rgba(4,12,24,.6)';c.stroke();c.lineWidth=.5*u;c.strokeStyle='#ffd24a';c.stroke()}
    if(K.pin&&A.pr&&!A.de){const a=versToile(K,K.pin),b=versToile(K,A.pr);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.setLineDash([1.6*u,1.6*u]);c.lineWidth=.9*u;c.strokeStyle='rgba(4,12,24,.55)';c.stroke();c.lineWidth=.5*u;c.strokeStyle='#fff';c.stroke();c.setLineDash([])}
    if(A.ty==='lieu'&&A.a){const e=versToile(K,A.a);punaise(c,e[0],e[1],R*1.05,'#ffc83a','',1,true)}}
  if(K.pin){const e=versToile(K,K.pin),k=K.doigt?1:rebond(clamp((t-K.pinT)/.35,0,1));punaise(c,e[0],e[1],R,coul(),(moi.n.trim()[0]||'?').toUpperCase(),K.doigt?1:.55+.45*k)
    /* la loupe, tant que le doigt est posé : la carte trois fois plus grosse autour de la pointe, au-dessus du doigt (ou à côté, près du bord du haut) */
    if(K.doigt){const r=Math.min(W*.21,105*K.dpr),Z=3;let cx=e[0],cy=e[1]-r*2.15;if(cy-r<.01*W){cy=Math.max(r+.01*W,e[1]-r*.3);cx=e[0]+(e[0]>W/2?-1:1)*r*2.3}cx=clamp(cx,r+.01*W,W-r-.01*W);cy=clamp(cy,r+.01*W,W-r-.01*W);
      c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.clip();c.translate(cx,cy);c.scale(Z,Z);c.translate(-e[0],-e[1]);fond(K,c);c.restore();
      c.beginPath();c.arc(cx,cy,r,0,TAU);c.lineWidth=.9*u;c.strokeStyle='rgba(4,12,24,.75)';c.stroke();c.lineWidth=.55*u;c.strokeStyle='#fff';c.stroke();
      c.beginPath();for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1]]){c.moveTo(cx+a*r*.18,cy+b*r*.18);c.lineTo(cx+a*r*.55,cy+b*r*.55)}c.lineWidth=.5*u;c.strokeStyle='rgba(4,12,24,.7)';c.stroke();c.lineWidth=.25*u;c.strokeStyle='#fff';c.stroke();
      c.beginPath();c.arc(cx,cy,.55*u,0,TAU);c.fillStyle=coul();c.fill();c.lineWidth=.2*u;c.strokeStyle='#fff';c.stroke()}}
  /* l'échelle, en bas à gauche, et le nord quand la carte est à l'envers */
  const vu=K.vue[2]*K.km,L=[5,10,20,50,100,200,500,1000].filter(v=>v<=vu*.3).pop()||5,lw=L/vu*W,x0=2.5*u,y0=W-3*u;
  c.beginPath();c.moveTo(x0,y0-1.2*u);c.lineTo(x0,y0);c.lineTo(x0+lw,y0);c.lineTo(x0+lw,y0-1.2*u);c.lineWidth=1*u;c.strokeStyle='rgba(4,12,24,.7)';c.stroke();c.lineWidth=.5*u;c.strokeStyle='#fff';c.stroke();
  c.font=`700 ${3.4*u}px Overpass,sans-serif`;c.textAlign='left';c.textBaseline='bottom';c.lineWidth=.9*u;c.strokeStyle='rgba(4,12,24,.75)';c.strokeText(L+' km',x0+1.2*u,y0-1*u);c.fillStyle='#fff';c.fillText(L+' km',x0+1.2*u,y0-1*u);
  if(K.env){const x=W-7*u,y=7*u;c.beginPath();c.arc(x,y,4.6*u,0,TAU);c.fillStyle='rgba(7,20,38,.85)';c.fill();c.lineWidth=.4*u;c.strokeStyle='#fff';c.stroke();
    c.beginPath();c.moveTo(x,y+3.6*u);c.lineTo(x-1.7*u,y+.4*u);c.lineTo(x+1.7*u,y+.4*u);c.closePath();c.fillStyle='#ff5a4d';c.fill();c.fillStyle='#fff';c.font=`800 ${3.2*u}px Overpass,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('N',x,y-1.7*u)}}
let derX=0;
/* la punaise part vers l'écran : une seule en attente par question (la dernière remplace les autres) */
function gesteX(p){const k=S?S.k:0;file=file.filter(f=>!(f[2]==='X'&&f[1]===k));file.push([++na,k,'X',[+p[0].toFixed(4),+p[1].toFixed(4)]]);envoie(true)}
const KA=Carte('a_carte',(p,fin)=>{if(fin&&S&&S.ph==='att'){gesteX(p);vib(15)}}),
  KJ=Carte('j_carte',(p,fin)=>{if(!S||S.ph!=='jeu')return;const t=reel();if(fin||t-derX>.25){derX=t;gesteX(p)}if(fin){vib(15);P.jeu(S,false)}}),
  KR=Carte('r_carte',null);

/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[],S=null;
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);peint();eveil();montre('att');connecte(pref,0);image('france')};
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel(),vif=S&&S.ph==='jeu';if(!force&&t-der<(file.length?.35:vif?.5:1))return;der=t;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,t:+t.toFixed(3),x:file}),{qos:0})}
function geste(a,b){file.push([++na,S?S.k:0,a,b]);if(file.length>20)file.shift();envoie(true)}
const etat=t=>tx('etat',t);

/* ---------- ce que dit l'écran ---------- */
let finT=0,duree=1,cle='',avert=false,attend={},charge=0;   // attend : ce qu'on vient de toucher, affiché sans attendre la réponse de l'écran
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');
  if(m.ack)file=file.filter(f=>f[0]>m.ack);if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}
  if(m.sc!==undefined){tx('t_s',m.ph==='att'?'':nb(m.sc)+' pts');tx('t_r',m.ph==='att'||m.nj<2?'':m.rg===1?'1er':m.rg+'e')}
  const av=S;S=m;if(m.re!==undefined){finT=t+m.re;duree=m.D||duree}
  const neuf=!av||av.k!==m.k||av.ph!==m.ph;if(neuf){cle='';attend={}}
  for(const b of document.querySelectorAll('[data-suite]')){b.hidden=!m.su;if(m.su){const f=m.sv||attend.S;b.disabled=!!f;b.classList.toggle('fait',!!f);tx(b,f?(m.nl>1?m.ns+' sur '+m.nl:'C’est parti'):'Suite')}}
  /* les autres images de carte se chargent pendant qu'on attend dans le salon */
  if(m.ca&&!charge){charge=1;image(m.ca);setTimeout(()=>{image('france');image('europe')},2500);setTimeout(()=>{image('france-nuit');image('europe-nuit')},6000)}
  (P[m.ph]||P.clap)(m,neuf,t)}
const rangTxt=n=>n===1?'la plus proche':n+'e';
function phrase(pts,k){const L=(TEXTES.commentaires.find(c=>pts>=c[0])||TEXTES.commentaires[TEXTES.commentaires.length-1])[1];return L[k%L.length]}
/* le cadrage de la réponse : ma punaise et la réponse, avec de la marge ; jamais trop serré, pour qu'on reconnaisse le coin */
function cadrage(m){const P=[];if(m.a)P.push(m.a);if(m.pin){P.push(m.pin);if(m.pr)P.push(m.pr)}const plat=L=>{for(let i=0;i<L.length;i+=2)P.push([L[i],L[i+1]])};
  if(m.fo&&m.fo.l)plat(m.fo.l);if(m.fo&&m.fo.z)m.fo.z.forEach(plat);if(!P.length)return[0,0,1];
  let x0=1,x1=0,y0=1,y1=0;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}
  const c=clamp(Math.max(x1-x0,y1-y0)*1.5+.06,.2,1);return[clamp((x0+x1)/2-c/2,0,1-c),clamp((y0+y1)/2-c/2-.02*c,0,1-c),c].map(v=>+v.toFixed(4))}
const P={
att(m){montre('att');tx('a_ti','Bienvenue, '+moi.n+' !');const f=attend.P??m.pr;if(attend.P===m.pr)delete attend.P;$('pret').hidden=false;$('pret').classList.toggle('fait',!!f);tx('pret',f?'Prêt !':'Je suis prêt');
  tx('a_tx',m.d?'La partie commence dans '+Math.ceil(m.d)+' s.':m.np<2?'Touche « Je suis prêt » pour jouer seul, ou attends les autres.':m.npr+' sur '+m.np+' sont prêts. On démarre quand tout le monde l’est.');
  $('a_r').hidden=false;$('regl').hidden=false;[...$('regl').children].forEach((b,i)=>{const x=['Cartes','Partie','Pour qui'][i];if(b.dataset.v!==m.R[i]){b.dataset.v=m.R[i];b.replaceChildren(el('small','',x),document.createTextNode(m.R[i]))}});
  regle(KA,{nom:m.ca||'france',nuit:0,env:0,vue:[0,0,1],km:m.kc||1200});if(!KA.pin&&!KA.doigt&&m.pin)KA.pin=m.pin},
clap(m,neuf){montre('clap');tx('c_ti',m.ti||'');tx('c_tx',m.tx||'');tx('c_gr',m.gros||'');$('c_gr').hidden=!m.gros;if(neuf&&m.vib)vib([300,60,160])},
jeu(m,neuf){montre('jeu');if(neuf){KJ.pin=null;KJ.doigt=null;avert=false}
  tx('j_i','Question '+m.i+' sur '+m.tot+(m.x2||!m.cat?'':' · '+m.cat));$('j_x2').hidden=!m.x2;tx('j_q',m.q);
  const src=m.im||m.ic||'',ic=$('j_ic');if(src){if(ic.dataset.s!==src){ic.dataset.s=src;ic.src='../'+src}ic.classList.toggle('drapeau',!!m.im);ic.hidden=false}else ic.hidden=true;
  regle(KJ,{nom:m.ca,nuit:m.nu?1:0,env:m.env?1:0,vue:[0,0,1],km:m.kc||1200,rep:null});
  /* ma punaise : cet appareil fait foi ; on ne reprend celle de l'écran que si l'on n'en a pas (page rouverte en cours de question) */
  if(!KJ.pin&&!KJ.doigt&&m.pin)KJ.pin=m.pin;
  const va=!!(attend.V||m.va),ju=attend.J??m.ju;if(attend.J===m.ju)delete attend.J;KJ.verrou=va;
  const j=$('joker');j.disabled=!m.jk||va;j.classList.toggle('on',!!(ju&&m.jk));tx(j.lastChild,!m.jk?'déjà joué':ju?'activé !':'Joker');
  const v=$('valide');v.disabled=!KJ.pin||va;v.classList.toggle('fait',va);tx(v,va?'Punaise validée':'Valider ma punaise');
  tx('j_t',va?(m.np>1?m.nv+' sur '+m.np+' ont validé. Regarde le grand écran.':'C’est validé !'):KJ.pin?'Glisse pour la déplacer. Sans valider, elle part au « Stop ! ».':(m.env?'Attention, le nord est en bas ! ':m.nu?'Il fait nuit : repère les lumières. ':'')+'Touche la carte pour poser ta punaise.')},
rep(m,neuf){montre('rep');tx('r_q',m.q);$('r_x2').hidden=!m.x2;tx('r_rp',m.rp);const a=!!m.pin;
  tx('r_km',!a?'Pas de punaise':m.de?'Dedans !':m.mi?'Dans le mille !':'À '+nb(Math.max(1,m.km))+' km');tx('r_pts',a?'+'+nb(m.tt)+' point'+(m.tt>1?'s':''):'');$('r_bi').classList.toggle('mille',!!(m.mi||m.de));
  const c=m.k+'/'+m.tt;if(c!==cle){cle=c;if(m.mi||m.de)vib([40,40,120]);else if(a)vib(30);
    tx('r_co',!a?'Tu n’as pas posé de punaise cette fois. Voici où c’était.':[phrase(m.pts,m.k),m.no?TEXTES.notes[m.no]:'',m.bon?'Tu es le plus près : +'+m.bon+' points.':m.np>1?'Ta punaise est '+rangTxt(m.rq)+' sur '+m.np+'.':'',m.j2?'Ton joker double le tout.':'',m.x2&&m.tt?'Question finale : points doublés.':''].filter(Boolean).join(' '))}
  regle(KR,{nom:m.ca,nuit:0,env:0,km:m.kc||1200,pin:m.pin||null,pinT:-9,rep:{ty:m.ty,a:m.a,fo:m.fo,pr:m.pr,r0:m.r0||0,de:m.de},vue:cadrage(m)});
  $('r_sv').hidden=!m.info;tx('r_info',m.info||'')},
fin(m){montre('fin');tx('f_ti',m.ti||'');tx('f_gr',m.gros||'');tx('f_tx',m.tx||'');const ic=$('f_ic');if(m.ic){if(ic.dataset.s!==m.ic){ic.dataset.s=m.ic;ic.src='../'+m.ic}ic.hidden=false}else ic.hidden=true;$('f_tb').hidden=!m.tx;
  const px=$('f_px'),L=m.px||[];px.hidden=!L.length;if(px.dataset.v!==L.join('|')){px.dataset.v=L.join('|');px.replaceChildren(...L.map(t=>el('li','',typo(t))))}
  const g=$('gage');g.hidden=!m.gage;if(m.gage&&g.dataset.g!==m.gage[0]){g.dataset.g=m.gage[0];g.replaceChildren(el('b','',typo('Ton gage : '+m.gage[0])),document.createTextNode(typo(m.gage[1])));vib([300,80,300])}}};

/* ---------- boutons ---------- */
$('pret').onclick=()=>{attend.P=(attend.P??S?.pr)?0:1;geste('P',attend.P);vib(25);if(S&&S.ph==='att')P.att(S)};
for(const b of $('regl').children)b.onclick=()=>{geste('R',b.dataset.r);vib(15)};
for(const b of document.querySelectorAll('[data-suite]'))b.onclick=()=>{attend.S=1;geste('S',1);b.disabled=true;b.classList.add('fait');vib(20)};
$('encore').onclick=()=>{geste('N',1);vib(30)};
$('joker').onclick=()=>{if(!S||S.ph!=='jeu'||!S.jk||attend.V||S.va)return;attend.J=(attend.J??S.ju)?0:1;geste('J',attend.J);vib(attend.J?[30,40,60]:20);P.jeu(S,false)};
$('valide').onclick=()=>{if(!S||S.ph!=='jeu'||!KJ.pin||attend.V||S.va)return;gesteX(KJ.pin);attend.V=1;geste('V',1);vib([30,40,60]);P.jeu(S,false)};

/* ---------- à chaque image ---------- */
function boucle(){const t=reel();
  if(S&&S.ph==='jeu'){const r=finT-t,b=$('j_b');b.firstChild.style.transform='scaleX('+clamp(r/duree,0,1)+')';b.classList.toggle('fin',r<5);const s=Math.max(0,Math.ceil(r)),c=$('j_ch');tx('j_s',(s/60|0)+':'+String(s%60).padStart(2,'0'));c.classList.toggle('fin',r<5);
    if(r<5&&r>0&&!KJ.pin&&!avert){avert=true;vib([60,50,60]);message('Vite, pose ta punaise !')}}
  for(const K of CARTES){if(!K.cv.offsetParent)continue;if(K.sale||K.doigt||t-K.pinT<.5){K.sale=false;dessine(K,t)}}
  envoie();if(vu&&t-vu>7&&ok)etat('L’écran ne répond plus. On l’attend…');requestAnimationFrame(boucle)}
document.fonts&&document.fonts.load('800 20px Overpass').then(()=>{for(const K of CARTES)K.sale=true});
peint();boucle();setInterval(()=>{if(document.hidden)envoie()},900);
window.__manette={moi,recoit,get S(){return S},geste,get file(){return file},K:{KA,KJ,KR},dbg:()=>({page,attend})};
}
