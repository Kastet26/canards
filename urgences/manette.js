/* Le téléphone des « urgences » : le poste d'un soignant au bloc.
   Chirurgien : la carte montre l'instrument à réclamer en criant ; quand on le lui passe, il fait son geste du doigt (suivre les pointillés, viser, frotter).
   Assistant : un plateau d'instruments ; on touche celui que le chirurgien réclame.
   Pour toute l'équipe : bercer le patient qui se réveille, charger le défibrillateur en secouant, puis choquer tous ensemble.
   Tout ce qui s'affiche vient de l'écran ; le téléphone renvoie ses gestes, numérotés, et les répète jusqu'à ce que l'écran confirme. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,I=URG.I;
const NOMS=['Scalpel','Bistouri','Pansement','Sparadrap','Compresse','Thermo','Stétho','Aspirine','Mercure','Sirop','Vitamine','Plâtre'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e};
const svg=n=>'<svg viewBox="0 0 512 512" aria-hidden="true"><path d="'+(ICONES[n]||'')+'"/></svg>';
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]==='#3a3a40'?'#b9c0c8':COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer au bloc.';$('go').disabled=true}
$('c_pic').setAttribute('d',ICONES['heart-beats']||'');
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0}
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- mouvements : secouer (charger le défibrillateur), balancer doucement (bercer le patient) ---------- */
let capteur=false,gx=0,gy=0,gz=0,g0=false,sm=0,derT=0,amp=0,pic=0,rk=0,rpic=0;
function mouvement(e){const a=e.accelerationIncludingGravity,l=e.acceleration,r=e.rotationRate;if(!a||a.x==null)return;capteur=true;const t=reel(),dt=clamp(derT?t-derT:.016,.001,.1);derT=t;if(!g0){gx=a.x;gy=a.y;gz=a.z;g0=true}
  const ax=gx,ay=gy,az=gz,k=1-Math.exp(-dt/.4);gx+=(a.x-gx)*k;gy+=(a.y-gy)*k;gz+=(a.z-gz)*k;
  const d=l&&l.x!=null?Math.hypot(l.x,l.y,l.z):Math.hypot(a.x-gx,a.y-gy,a.z-gz);sm+=(d-sm)*(1-Math.exp(-dt/.09));pic=Math.max(pic,clamp(sm/12,0,1));
  /* vitesse à laquelle le téléphone bascule, en degrés par seconde : le gyroscope s'il y en a un, sinon la pesanteur qui tourne */
  let v;if(r&&r.alpha!=null)v=Math.hypot(r.alpha,r.beta,r.gamma);
  else{const n1=Math.hypot(ax,ay,az)||1,n2=Math.hypot(gx,gy,gz)||1;v=Math.acos(clamp((ax*gx+ay*gy+az*gz)/(n1*n2),-1,1))/dt*57.3*1.6}
  rk+=(v-rk)*(1-Math.exp(-dt/.4));rpic=Math.max(rpic,clamp(rk/200,0,1))}
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0)};
$('pret').onclick=()=>{geste('P',1);$('pret').hidden=true};
$('compris').onclick=()=>{geste('P',1);$('compris').hidden=true;vib(20)};

/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[],roc=0;
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  /* relais branché mais l'écran ne répond pas dessus : on essaie le suivant */
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel(),vif=S&&S.ph==='ev';if(!force&&t-der<(vif?.15:G.actif?.25:file.length?.4:1))return;der=t;
  if(capteur){amp=pic;pic=clamp(sm/12,0,1);roc=rpic;rpic=clamp(rk/200,0,1)}else amp=roc=0;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,a:+amp.toFixed(2),b:+roc.toFixed(2),gp:+(G.actif?G.p:0).toFixed(2),cap:capteur?1:0,x:file}),{qos:0})}
/* un geste : numéro, version du plateau, quoi, valeur */
function geste(a,b){file.push([++na,S&&S.pv||0,a,b]);if(file.length>14)file.shift();envoie(true)}
const etat=t=>{$('etat').textContent=t};

/* ---------- ce que dit l'écran ---------- */
let S=null,R=null,fbVu=-1,tMsg=0,cleCarte='',pvVu=-1,panVu=[],nomsVu=null,bloqueFin=0,cleEv='',cible=0,choque=false,derB=0;
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');
  if(m.ack)file=file.filter(f=>f[0]>m.ack);
  if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}
  S=m;if(fbVu<0)fbVu=m.fb|0;else if(m.fb>fbVu){fbVu=m.fb;retour(m.ft,m.fx)}
  if(m.ph==='brief'||m.ph==='jeu'){R=m;cleEv='';montre('jeu');poste(m,t)}
  else if(m.ph==='ev'){G.actif=false;montre('al');evenement(m.ev,t)}
  else{cleEv='';cleCarte='';G.actif=false;montre('attente');$('a_titre').textContent=m.ti||'';$('a_texte').textContent=m.tx||'';const lobby=m.np!==undefined&&m.ph==='att';$('pret').hidden=!(lobby&&m.np>1&&!m.pr);
    $('a_petit').textContent=lobby?(m.np>1?(m.pr?'Prêt ! '+m.npr+' sur '+m.np+' ont validé.':(AU_MUR?'Installez-vous face à l’écran.':'Installez-vous autour de l’image.')+' Quand tout le monde est là, touchez « Prêt ».'):'Seul, tu fais tout : chirurgien et assistant. À plusieurs, c’est bien plus drôle !'):''}}
function message(t,bien){const e=$('msg');e.textContent=t;e.className='on'+(bien?' bien':'');clearTimeout(tMsg);tMsg=setTimeout(()=>e.className='',1500)}
function retour(t,x){const b=x&&$('pan').querySelector('[data-i="'+x+'"]');
  if(t==='ok'){if(b){b.classList.add('oui');setTimeout(()=>b.classList.remove('oui'),700)}message('Bien passé !',true);vib(40)}
  else if(t==='faux'){if(b){b.classList.add('non');setTimeout(()=>b.classList.remove('non'),900)}bloqueFin=reel()+1.6;bloque();vib([180,70,180])}
  else if(t==='recu')vib([30,40,30]);
  else if(t==='gueri'){message('Guéri !',true);vib([40,50,120])}}
function bloque(){let b=$('bloque');if(!b){b=el('div');b.id='bloque';b.innerHTML='Mauvais instrument !<span>Le cœur du patient n’a pas aimé. Plateau bloqué un instant…</span>';$('pan').appendChild(b)}const on=reel()<bloqueFin;b.classList.toggle('on',on)}

/* ---------- le poste : la carte du haut, le plateau, le geste ---------- */
const GESTES={t:'Suis les pointillés du doigt, d’un bout à l’autre.',v:'Touche la cible trois fois.',f:'Frotte l’écran, vite !'};
const TITRE={'':'Réclame à voix haute','eternue':'Réclame à voix haute','buee':'Crie ce que tu vois !','illisible':'Déchiffre, et crie !','muet':'Mime-le, sans parler !'};
const SEUL={'':'Trouve sur ton plateau','buee':'Trouve ce que tu vois','illisible':'Déchiffre, et trouve-le'};
function carte(o){$('k_tit').textContent=o.tit||'';const ic=$('k_ico');ic.style.display=o.ic?'':'none';if(o.ic)ic.firstChild.setAttribute('d',ICONES[o.ic]||'');
  const n=$('k_nom');n.textContent=o.nom||'';n.style.display=o.nom?'':'none';n.classList.toggle('long',(o.nom||'').length>16);
  for(const[k,v]of[['k_pq',o.pq],['k_txt',o.txt],['k_mal',o.mal]]){$(k).textContent=v||'';$(k).style.display=v?'':'none'}}
function poste(m,t){const chir=m.ro==='c',seul=!!m.seul,q=chir?m.req:null,cx=m.cx||'',C=URG.COMPLICATIONS[cx],j=$('jeu'),brief=m.ph==='brief';
  /* l'en-tête : rôle, patient, cœur */
  $('t_pic').firstChild.setAttribute('d',ICONES[chir?'doctor-face':'nurse-female']||'');$('t_role').textContent=seul?'Seul au bloc':chir?'Chirurgien':'Assistant';$('t_nom').textContent=moi.n+' · patient '+m.pa+' sur 4';
  const c=$('coeur');c.className=m.h>50?'':m.h>25?'moyen':'bas';$('c_pc').textContent=m.h+' %';$('c_barre').style.transform='scaleX('+m.h/100+')';
  let st='';
  if(brief){st='brief';const cle='b'+m.pa+m.ro+cx+seul;
    if(cle!==cleCarte){cleCarte=cle;G.fait=0;carte({tit:'Patient '+m.pa+' : '+m.nom,ic:chir&&!seul?'scalpel':'',nom:seul?'Tu es seul au bloc':chir?'Tu es le chirurgien':'Tu es assistant',
      txt:(seul?'Lis l’instrument à prendre, trouve-le sur ton plateau, puis fais ton geste.':chir?'Ton téléphone va te montrer l’instrument qu’il te faut : crie son nom ! On te le passe, et tu opères du doigt.':m.doc+' opère. Dès que tu entends réclamer un instrument de ton plateau, touche-le. Un mauvais instrument fait mal au cœur du patient !'),
      mal:C?C[0]+' : '+C[1]:''})}
    $('compris').hidden=!!m.pr;const kp=$('k_pq');kp.style.display='';kp.textContent=(m.pr?'Prêt ! ':'')+'Début dans '+Math.max(1,Math.ceil(m.r))+' s'}
  else{$('compris').hidden=true;
    if(chir&&q&&q.k&&q.k!==G.fait){const d=I[q.i]||I.bistouri,g=q.st==='g';st=g?'geste':'dem';const cle=q.k+q.st+cx;
      if(cle!==cleCarte){cleCarte=cle;
        if(g){carte({tit:'À toi d’opérer avec '+d.nom,txt:GESTES[d.g]});ouvre(q.k,d,t)}
        else{G.actif=false;carte({tit:seul?SEUL[cx]||SEUL['']:TITRE[cx]||TITRE[''],ic:cx==='illisible'?'':d.ic,nom:cx==='buee'?'':d.nom+' !',pq:q.pq,mal:'Geste '+q.n+' sur 3 contre '+q.mal});vib(35)}}}
    else{G.actif=false;const cle='p'+(chir?(q&&q.fini?'f':q&&q.ok||G.fait&&q&&q.k===G.fait?'o':'a'):'x'+cx+m.doc);if(chir&&(q&&q.ok||q&&q.k===G.fait))st='ok';
      if(cle!==cleCarte){cleCarte=cle;
        if(!chir)carte({tit:m.doc+(m.doc.includes(' et ')?' opèrent':' opère'),txt:cx==='muet'?'Extinction de voix : regarde bien ce que mime le chirurgien !':cx==='buee'?'Lunettes embuées : tu n’as plus que les noms.':'Écoute, et passe le bon instrument.'});
        else if(q&&q.fini)carte({tit:'Tes maux sont soignés',ic:'heart-beats',nom:'Bravo docteur !',txt:seul?'':'Encourage les autres chirurgiens.'});
        else if(st==='ok')carte({tit:'Beau geste !',ic:'heart-beats',txt:'La suite arrive…'});
        else carte({tit:'Chirurgien',ic:'scalpel',txt:'Prépare-toi : le prochain instrument arrive…'})}}}
  j.className='ecran on '+(seul?'solo':chir?'chir':'assist')+(st?' '+st:'')+(cx&&st==='dem'?' '+cx:'');
  plateau(m,cx==='buee',t);
  for(const b of $('pan').querySelectorAll('.inst'))b.classList.toggle('ici',!brief&&m.ind===b.dataset.i);
  if(m.bl>0&&t>=bloqueFin){bloqueFin=t+m.bl;bloque()}}
function plateau(m,noms,t){const pan=$('pan'),L=m.pan||[];if(m.pv===pvVu&&noms===nomsVu)return;const avant=pvVu<0||!panVu.length?null:panVu;pvVu=m.pv;nomsVu=noms;panVu=L.slice();
  const bq=$('bloque');pan.innerHTML='';pan.className=(noms?'noms':'')+(L.length>8||m.seul?' serre':'');
  for(const id of L){const d=I[id];if(!d)continue;const b=el('button','inst'+(avant&&!avant.includes(id)?' neuf':''));b.type='button';b.dataset.i=id;b.innerHTML=(noms?'':svg(d.ic))+'<span></span>';b.lastChild.textContent=d.court;
    const f=()=>{if(reel()<bloqueFin||!S||S.ph!=='jeu')return;b.classList.add('bas');setTimeout(()=>b.classList.remove('bas'),140);vib(15);geste('I',id)};
    b.onpointerdown=e=>{e.preventDefault();f()};b.onclick=e=>{if(!e.detail)f()};pan.appendChild(b)}
  if(bq)pan.appendChild(bq);if(avant&&L.some(id=>!avant.includes(id))&&m.ph==='jeu')vib([20,40,20])}

/* ---------- le geste du chirurgien, du bout du doigt ---------- */
const pad=$('pad'),gc=pad.getContext('2d'),G={actif:false,k:0,fait:0,p:0,type:'t',d:null,t0:0,W:0,H:0,P:[],i:0,cx:0,cy:0,n:0,dist:0,doigt:null,rate:0,touche:0};
const chemins=new Map();const forme=n=>{let p=chemins.get(n);if(!p){p=new Path2D(ICONES[n]||'');chemins.set(n,p)}return p};
function mesure(){const r=pad.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);G.W=r.width;G.H=r.height;const w=Math.round(r.width*dpr),hh=Math.round(r.height*dpr);if(pad.width!==w||pad.height!==hh){pad.width=w;pad.height=hh}gc.setTransform(dpr,0,0,dpr,0,0)}
function vise(){const m=Math.min(G.W,G.H),r=Math.max(34,m*.14);let x,y,n=0;do{x=r+12+Math.random()*(G.W-2*r-24);y=r+34+Math.random()*(G.H-2*r-58)}while(++n<20&&Math.hypot(x-G.cx,y-G.cy)<m*.4);G.cx=x;G.cy=y;G.r=r}
function ouvre(k,d,t){G.actif=true;G.k=k;G.d=d;G.type=d.g;G.p=0;G.t0=t;G.i=0;G.n=0;G.dist=0;G.doigt=null;G.prep=true;requestAnimationFrame(trace)}
function prepare(){mesure();if(G.W<40)return false;G.prep=false;const W=G.W,H=G.H;
  if(G.type==='t'){const N=44,a=(.1+Math.random()*.1)*(Math.random()<.5?-1:1),f=.9+Math.random()*.7,ph=Math.random()*TAU,inv=Math.random()<.5;G.P=[];
    for(let i=0;i<N;i++){const u=i/(N-1),x=W*(.13+.74*(inv?1-u:u)),y=H*(.52+a*Math.sin(u*Math.PI*f*2+ph)+(u-.5)*.16*(a>0?1:-1));G.P.push([x,y])}}
  else if(G.type==='v'){G.cx=-999;vise()}
  return true}
function avance(p){G.p=clamp(p,0,1);if(G.p>=1)termine()}
function termine(){if(!G.actif)return;G.actif=false;G.fait=G.k;G.p=1;vib([25,30,60]);geste('G',G.k);cleCarte='';if(R)poste(R,reel())}
const pos=e=>{const r=pad.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
function touche(x,y,debut){if(!G.actif||G.prep)return;const m=Math.min(G.W,G.H);
  if(G.type==='t'){const tol=Math.max(44,m*.15),P=G.P;let bouge=true;
    while(bouge&&G.i<P.length-1){bouge=false;for(let k=1;k<=3&&G.i+k<P.length;k++)if(Math.hypot(x-P[G.i+k][0],y-P[G.i+k][1])<tol){G.i+=k;bouge=true;break}}
    avance(G.i/(P.length-1))}
  else if(G.type==='v'){if(!debut)return;if(Math.hypot(x-G.cx,y-G.cy)<G.r*1.25){G.n++;G.touche=reel();vib(20);if(G.n<3)vise();avance(G.n/3)}else{G.rate=reel();vib(60)}}
  else{if(G.doigt&&!debut){G.dist+=Math.hypot(x-G.doigt[0],y-G.doigt[1]);avance(G.dist/(m*5.5))}}
  G.doigt=[x,y]}
pad.addEventListener('pointerdown',e=>{e.preventDefault();try{pad.setPointerCapture(e.pointerId)}catch(_){}const[x,y]=pos(e);touche(x,y,true)});
pad.addEventListener('pointermove',e=>{if(!e.pressure&&e.pointerType==='mouse')return;const[x,y]=pos(e);touche(x,y,false)});
const leve=()=>{G.doigt=null};pad.addEventListener('pointerup',leve);pad.addEventListener('pointercancel',leve);
function outil(x,y,s,a=1){gc.save();gc.translate(x-s/2,y-s/2);gc.scale(s/512,s/512);gc.globalAlpha=a;gc.fillStyle='#fff';gc.shadowColor='rgba(61,219,201,.8)';gc.shadowBlur=18;gc.fill(forme(G.d.ic));gc.restore()}
function trace(){if(!G.actif||page!=='jeu')return;requestAnimationFrame(trace);if(G.prep&&!prepare())return;const W=G.W,H=G.H,t=reel(),m=Math.min(W,H);gc.clearRect(0,0,W,H);
  /* quadrillage de moniteur */
  gc.strokeStyle='rgba(61,219,201,.09)';gc.lineWidth=1;gc.beginPath();for(let x=.5;x<W;x+=28){gc.moveTo(x,0);gc.lineTo(x,H)}for(let y=.5;y<H;y+=28){gc.moveTo(0,y);gc.lineTo(W,y)}gc.stroke();
  /* le temps qui reste pour ce geste */
  const r=clamp(1-(t-G.t0)/11,0,1);gc.fillStyle='rgba(255,255,255,.1)';gc.fillRect(14,12,W-28,6);gc.fillStyle=r>.35?'#62ff9c':'#ff5a4c';gc.fillRect(14,12,(W-28)*r,6);
  gc.textAlign='center';gc.textBaseline='middle';
  if(G.type==='t'){const P=G.P,i=G.i;gc.lineCap='round';gc.lineJoin='round';
    gc.setLineDash([2,16]);gc.lineWidth=7;gc.strokeStyle='rgba(234,246,255,.75)';gc.beginPath();P.forEach((p,k)=>k?gc.lineTo(p[0],p[1]):gc.moveTo(p[0],p[1]));gc.stroke();gc.setLineDash([]);
    if(i>0){gc.lineWidth=9;gc.strokeStyle='#62ff9c';gc.shadowColor='#62ff9c';gc.shadowBlur=14;gc.beginPath();for(let k=0;k<=i;k++)k?gc.lineTo(P[k][0],P[k][1]):gc.moveTo(P[0][0],P[0][1]);gc.stroke();gc.shadowBlur=0}
    const fin=P[P.length-1];gc.strokeStyle='#ffb53d';gc.lineWidth=4;gc.beginPath();gc.arc(fin[0],fin[1],17,0,TAU);gc.stroke();gc.fillStyle='#ffb53d';gc.beginPath();gc.arc(fin[0],fin[1],6,0,TAU);gc.fill();
    const c=P[i],pu=1+.14*Math.sin(t*7);if(!G.doigt){gc.strokeStyle='rgba(98,255,156,.9)';gc.lineWidth=4;gc.beginPath();gc.arc(c[0],c[1],30*pu,0,TAU);gc.stroke()}
    outil(c[0],c[1]-m*.13,m*.24);
    if(i===0&&!G.doigt){gc.font='600 17px Barlow,system-ui,sans-serif';gc.fillStyle='#9fc3cc';gc.fillText('Pose ton doigt sur le rond vert',W/2,H-22)}}
  else if(G.type==='v'){const dx=Math.sin(t*2.3)*m*.035,dy=Math.cos(t*1.7)*m*.035,x=G.cx+dx,y=G.cy+dy,R0=G.r,k=clamp((t-G.touche)/.25,0,1);
    for(const[q,col]of[[1,'rgba(255,90,76,.9)'],[.66,'rgba(234,246,255,.9)'],[.33,'rgba(255,90,76,.95)']]){gc.fillStyle=col;gc.beginPath();gc.arc(x,y,R0*q*(.7+.3*k),0,TAU);gc.fill()}
    gc.strokeStyle='rgba(255,255,255,.5)';gc.lineWidth=2;gc.beginPath();gc.arc(x,y,R0*(1.25+.2*Math.sin(t*6)),0,TAU);gc.stroke();
    outil(x+R0*.9,y-R0*.9,m*.2,.95);
    for(let q=0;q<3;q++){gc.fillStyle=q<G.n?'#62ff9c':'rgba(255,255,255,.18)';gc.beginPath();gc.arc(W/2+(q-1)*30,H-24,9,0,TAU);gc.fill()}
    if(t-G.rate<.35){gc.strokeStyle='rgba(255,90,76,.8)';gc.lineWidth=5;gc.strokeRect(3,3,W-6,H-6)}}
  else{const x=W/2,y=H/2,R0=m*.3;gc.lineWidth=16;gc.strokeStyle='rgba(255,255,255,.1)';gc.beginPath();gc.arc(x,y,R0,0,TAU);gc.stroke();
    gc.strokeStyle='#62ff9c';gc.lineCap='round';gc.shadowColor='#62ff9c';gc.shadowBlur=14;gc.beginPath();gc.arc(x,y,R0,-Math.PI/2,-Math.PI/2+TAU*Math.max(.004,G.p));gc.stroke();gc.shadowBlur=0;
    const d=G.doigt,ox=d?d[0]:x+Math.sin(t*5)*R0*.45,oy=d?d[1]-m*.1:y;outil(ox,oy,m*.3);
    gc.font='700 26px "Barlow Condensed",system-ui,sans-serif';gc.fillStyle=d?'#62ff9c':'#eaf6ff';gc.fillText(d?'ENCORE !':'FROTTE DE GAUCHE À DROITE',W/2,H-26)}}
addEventListener('resize',()=>{if(G.actif){G.i=0;G.prep=true}});

/* ---------- les événements pour toute l'équipe ---------- */
const al=$('al');let jauge=null,moiJ=null,anneau=null,txtEv=null;
function evenement(e,t){const cle=e.t+e.e+'-'+e.es+(e.e>=2?'-'+e.ok:''),seul=R&&R.seul;
  if(e.t==='arret'&&e.e===2){const c=t+e.r;if(cle!==cleEv||c<cible)cible=c}
  if(cle!==cleEv){cleEv=cle;al.innerHTML='';al.className='ecran centre on'+(e.t==='arret'&&!(e.e===3&&e.ok)?' arret':e.t==='reveil'?' dodo':'');jauge=moiJ=anneau=txtEv=null;
    const T=(x,c='enorme')=>al.appendChild(el('div',c,x)),P=x=>al.appendChild(el('p','',x));
    if(e.t==='eternue'){T('Atchoum !');P(seul?'Ton plateau est tout mélangé !':'Les instruments ont changé de plateau : regarde vite ce que tu as !');vib([60,40,200])}
    else if(e.t==='reveil'){
      if(e.e===0){T('Le patient se réveille !');P('Il faut le bercer, tous ensemble : balancez vos téléphones tout doucement, comme un berceau. Surtout pas de secousses !');vib([200,100,200])}
      else if(e.e===1){T('Bercez… doucement');jauge=barre();P('Le sommeil du patient');moiJ=barre('zone');txtEv=P('');
        const z=al.appendChild(el('div','berce','Pas de capteur ? Glisse ton doigt ici, lentement, de gauche à droite.'));z.onpointermove=ev=>{const n=reel();if(n-derB>.45){derB=n;geste('B',1)}}}
      else{T(e.ok?'Il dort. Chut…':'Trop tard, il est réveillé !');P(e.ok?'Bien bercé. On reprend l’opération.':'Il s’est débattu : le cœur en a pris un coup et les plateaux sont mélangés.');vib(e.ok?40:[200,80,200])}}
    else{
      if(e.e===0){T('Arrêt cardiaque !');P('Le cœur a lâché. Tout le monde au défibrillateur !');vib([400,120,400])}
      else if(e.e===1){T(e.es?'On recharge ! Secouez !':'Chargez ! Secouez !');jauge=barre();P('Secouez vos téléphones pour charger le défibrillateur.');
        const b=al.appendChild(el('button','rond','Ou tape ici très vite'));b.type='button';b.onpointerdown=ev=>{ev.preventDefault();b.classList.add('bas');setTimeout(()=>b.classList.remove('bas'),70);geste('T',1);vib(10)}}
      else if(e.e===2){choque=false;T('Choc à zéro !');const c=al.appendChild(el('div','cible'));anneau=c.appendChild(el('u'));const b=c.appendChild(el('button','rond rouge','Choc'));b.type='button';
        txtEv=P('Appuyez tous ensemble quand le cercle touche le bouton.');
        b.onpointerdown=ev=>{ev.preventDefault();if(choque)return;choque=true;const err=reel()-cible;b.classList.add('bas');b.textContent='Envoyé';vib(120);geste('K',+err.toFixed(3))}}
      else{T(e.ok?'Le cœur repart !':e.fin?'Le cœur ne repart pas…':'Raté ! On recommence');
        P(e.ch||e.ok?e.n+' sur '+e.N+(e.n>1?' ont choqué':' a choqué')+' au bon moment.'+(e.ok?'':' Il en fallait '+Math.max(1,Math.ceil(e.N*.6))+'.'):'Le défibrillateur n’était pas chargé à temps.');
        if(e.ch||e.ok)P(['Tu n’as pas appuyé.','Tu étais pile à l’heure !','Tu as appuyé trop tôt.','Tu as appuyé trop tard.'][e.moi|0]);vib(e.ok?[60,60,200]:[300,100,300])}}}
  if(jauge){jauge.style.transform='scaleX('+clamp(e.j,0,1)+')';jauge.style.background=e.t==='reveil'?'#9db8ff':e.j>.8?'#62ff9c':'#ffb53d'}}
function barre(c){const j=al.appendChild(el('div','jauge'+(c?' '+c:'')));return j.appendChild(el('i'))}
/* ce qui bouge sans attendre l'écran : le cercle du choc, le curseur du bercement */
function anime(){requestAnimationFrame(anime);if(page!=='al')return;const t=reel();
  if(anneau){const r=clamp(cible-t,0,3.6);anneau.style.transform='scale('+(1+r*.5)+')';anneau.style.opacity=choque?.25:r>0?.9:clamp(1+(cible-t)*2,0,1);anneau.style.borderColor=r<.25?'#62ff9c':'#fff'}
  if(moiJ){const v=capteur?clamp(Math.max(rk/200,sm/12>.5?1:0),0,1):t-derB<.7?.4:0;moiJ.style.left='calc('+(v*100).toFixed(1)+'% - 4px)';
    if(txtEv)txtEv.textContent=v>=.86?'Trop fort ! Tu le réveilles !':v>.1?'Parfait, continue comme ça.':'Balance ton téléphone, tout doucement.'}}
requestAnimationFrame(anime);

setInterval(()=>{envoie(false);if(page==='jeu'&&$('bloque'))bloque();
  if(ok&&vu&&reel()-vu>6)etat('L’écran ne répond plus…')},100);
window.__manette={moi,G,get S(){return S},get page(){return page},get file(){return file},geste,recoit,termine,touche,envoie,
  dbg:()=>({page,ph:S&&S.ph,ro:R&&R.ro,seul:R&&R.seul,req:R&&R.req,pan:R&&R.pan,ind:R&&R.ind,bl:reel()<bloqueFin,geste:G.actif&&!G.prep?{k:G.k,type:G.type,P:G.P,i:G.i,cx:G.cx,cy:G.cy,r:G.r,n:G.n,W:G.W,H:G.H}:null,ev:S&&S.ev,cible:cible-reel(),choque}),
  mouv:(a,b)=>{capteur=true;sm=a*12;pic=a;rk=b*200;rpic=b}};
}
