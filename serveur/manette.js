/* Manette du téléphone pour « Le serveur maladroit » : le téléphone, tenu à plat, est le plateau.
   On envoie à l'écran, soixante fois par seconde et en liaison directe, la poussée que subissent les verres (pente du plateau,
   à-coups de la marche), plus le chemin parcouru (pas comptés et demi-tours). Sans capteur, un pavé tactile prend le relais. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Garçon','Pépite','Plateau','Zigzag','Glaçon','Praline','Biscotte','Bouchon','Paille','Cerise','Sirop','Limonade'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
/* sur iPhone, le capteur donne la pesanteur avec le signe opposé à celui d'Android */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),SG=IOS?1:-1;
let client=null,ok=false,seq=0,derRelais=0,derDirect=0,phase='',vu=0,wake=null,derEvt=-1,flash=0,moiJ=null,seuil=1.6;
let capteur=false,bx=0,by=0,ox=0,oy=0,ax=0,ay=0,hist=[],pas=0,gm=9.81,hf=0,enHaut=false,tPas=0,cap0=null,tCap=0,vCap=0,doigt=false,padX=0,padY=0;
let pc=null,dc=null,direct=false,essais=0,kSig=0,rtt=-1,vuDirect=0;

/* ---------- accueil ---------- */
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour recevoir ton plateau.';$('go').disabled=true;$('go').style.opacity=.4}
function montre(id){for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- capteurs ---------- */
/* poussée subie par un verre posé sur le téléphone, dans le plan de l'écran (x vers la droite, y vers le haut du téléphone), en m/s² */
function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;capteur=true;const t=performance.now()/1000;
  bx+=(SG*a.x-bx)*.6;by+=(SG*a.y-by)*.6;hist.push([t,bx,by]);while(hist.length>2&&hist[0][0]<t-.6)hist.shift();
  /* un pas = un petit choc vertical */
  const mag=Math.hypot(a.x,a.y,a.z||0);gm+=(mag-gm)*.02;hf+=(mag-gm-hf)*.4;if(!enHaut&&hf>.95&&t-tPas>.27){enHaut=true;tPas=t;pas+=1}else if(hf<.3)enHaut=false;
  if(!doigt){ax=clamp(bx-ox,-12,12);ay=clamp(by-oy,-12,12);envoieDirect()}}
/* tourner compte aussi comme du chemin : 40° = un pas (pour ceux qui marchent sans secousse) */
function orientation(e){if(e.alpha==null)return;const t=performance.now()/1000;if(cap0!==null&&t>tCap){const d=((e.alpha-cap0+540)%360)-180,dt=Math.max(.005,t-tCap);vCap+=(d/dt-vCap)*Math.min(1,dt*6);
    if(Math.abs(vCap)>14&&Math.abs(d)<30&&Math.abs(e.beta||0)<50)pas+=Math.abs(d)/40}cap0=e.alpha;tCap=t}
function recale(){if(hist.length<3){ox=oy=0;return}let sx=0,sy=0;for(const q of hist){sx+=q[1];sy+=q[2]}sx/=hist.length;sy/=hist.length;const l=Math.hypot(sx,sy),k=l>2.6?2.6/l:1;ox=sx*k;oy=sy*k}
async function autorise(){for(const C of[typeof DeviceMotionEvent!=='undefined'?DeviceMotionEvent:null,typeof DeviceOrientationEvent!=='undefined'?DeviceOrientationEvent:null])try{if(C&&C.requestPermission)await C.requestPermission()}catch(e){}
  addEventListener('devicemotion',mouvement);addEventListener('deviceorientation',orientation)}
async function eveil(){try{if('wakeLock' in navigator){wake=await navigator.wakeLock.request('screen')}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok)eveil()});
/* pavé tactile : la bille suit le doigt */
const nv=$('niveau');function pad(e){if(!doigt)return;const r=nv.getBoundingClientRect();padX=clamp((e.clientX-r.left)/r.width*2-1,-1,1);padY=clamp(-((e.clientY-r.top)/r.height*2-1),-1,1)}
nv.addEventListener('pointerdown',e=>{if(!doigt)return;nv.setPointerCapture(e.pointerId);pad(e)});nv.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')pad(e)});
for(const ev of['pointerup','pointercancel'])nv.addEventListener(ev,()=>{padX=padY=0});
function modeDoigt(v){doigt=v;padX=padY=0;$('doigt').textContent=doigt?'Jouer en penchant le téléphone':'Jouer avec le doigt';$('recale').style.display=doigt?'none':''}
$('recale').onclick=()=>{recale();vib(30)};
$('doigt').onclick=()=>modeDoigt(!doigt);
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('jeu');connecte(pref,0);setTimeout(()=>{if(!capteur)modeDoigt(true)},2500)};

/* ---------- relais (présentation, annonces de l'écran, secours) ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;majEtat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(t.endsWith('/e'))recoit(m);else reponse(m)},(e)=>{if(e==='ok'){ok=true;majEtat();envoieRelais(true);essais=0;setTimeout(lanceDirect,300)}else if(c===client){ok=false;majEtat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&!ok&&essai<L.length*3){connecte(i+1,essai+1)}},8000)}
const mesure=()=>({id:moi.id,n:moi.n,c:moi.c,s:seq++,ax:+ax.toFixed(2),ay:+ay.toFixed(2),st:+pas.toFixed(1),cap:capteur?1:0,d:direct?1:0});
function envoieRelais(force){if(!client||!ok)return;const t=performance.now(),vite=!direct&&phase!=='fin'&&phase!=='';if(!force&&t-derRelais<(vite?33:1000))return;derRelais=t;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify(mesure()),{qos:0})}

/* ---------- liaison directe ---------- */
function fermeDirect(){direct=false;kSig++;try{dc&&dc.close()}catch(e){}try{pc&&pc.close()}catch(e){}pc=dc=null}
async function lanceDirect(){if(!directPossible||!ok||essais>=5)return;essais++;fermeDirect();const k=kSig;
  try{const o=await directAppelle();if(k!==kSig){o.pc.close();return}pc=o.pc;dc=o.dc;
    dc.onopen=()=>{if(k!==kSig)return;direct=true;essais=0;vuDirect=performance.now();majEtat()};
    dc.onclose=()=>{if(k!==kSig)return;direct=false;majEtat();setTimeout(lanceDirect,1500)};
    dc.onmessage=e=>recoitDirect(String(e.data));
    client.publish(SUJET+code+'/s/'+moi.id,JSON.stringify({sdp:o.sdp,k:moi.id+k}),{qos:0});
    setTimeout(()=>{if(k===kSig&&!direct)lanceDirect()},9000)}catch(e){}}
function reponse(m){if(!pc||!m||m.k!==moi.id+kSig||typeof m.sdp!=='string')return;pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{})}
function envoieDirect(){if(!direct||!dc||dc.readyState!=='open')return;const t=performance.now();if(t-derDirect<11)return;derDirect=t;
  try{dc.send(seq+++','+ax.toFixed(2)+','+ay.toFixed(2)+','+pas.toFixed(1))}catch(e){}}
function recoitDirect(d){vuDirect=performance.now();const k=d[0],v=d.slice(1);
  if(k==='p'){try{dc.send('q'+v)}catch(e){}}else if(k==='r'){rtt=+v;majEtat()}else if(k==='c'||k==='l')evenement(k==='c'?'casse':'livre',+v)}
function majEtat(txt){$('etat').textContent=txt||(!ok?'Connexion…':direct?'Liaison directe'+(rtt>=0?' · '+rtt+' ms':''):'Liaison par relais · salle '+code)}

/* ---------- ce que dit l'écran ---------- */
const rang=r=>r===1?'1er':r+'e',eur=n=>n+' €';
function evenement(k,n){if(n===derEvt)return;derEvt=n;if(k==='casse'){vib([90,40,160]);document.body.classList.add('casse');flash=performance.now()+900;$('titre').textContent='Cassé !'}
  else if(k==='livre'){vib([40,40,40]);document.body.classList.add('livre');flash=performance.now()+900;$('titre').textContent='Livré !'}
  else if(k==='vide'){vib(300);flash=performance.now()+1500;$('titre').textContent='Plateau vide…'}}
function recoit(m){vu=performance.now();const j=(m.j||[]).find(x=>x[0]===moi.id);moiJ=j;if(j&&j[2]!==moi.c){moi.c=j[2];peint()}if(m.ms)seuil=m.ms;
  const ph=m.ph;if(ph!==phase){phase=ph;if(ph==='intro'||ph==='annonce')setTimeout(()=>{if(!doigt)recale()},2500);if(ph==='service')vib(200);else if(ph==='fin')vib([80,60,80,60,200])}
  if(j&&derEvt<0)derEvt=j[8];else if(j&&j[8]!==derEvt)evenement(j[7],j[8]);
  const T=performance.now(),libre=T>flash;if(libre)document.body.classList.remove('casse','livre');document.body.classList.toggle('hh',!!m.hh&&libre);
  $('score').textContent=j?eur(j[3]):'';$('verres').textContent=j&&(ph==='service'||ph==='attente'||ph==='annonce')?j[4]+' verre'+(j[4]>1?'s':''):'';$('barre').firstElementChild.style.width=(j&&ph==='service'?Math.round(j[5]*100):0)+'%';
  let t='',s='';
  if(!j){t='On t’ajoute…';s=m.plein?'La salle est pleine : tu joueras la prochaine partie.':ph!=='attente'?'Un service est en cours : tu joueras la prochaine partie.':'Patiente une seconde.'}
  else if(ph==='attente'){t='Entraîne-toi, '+moi.n+' !';s='Ton plateau est sur la grande image, à ton prénom. Penche : les verres glissent. '+(m.t>0?'Départ dans '+Math.ceil(m.t)+' s.':m.n<2?'Encore un serveur et c’est parti !':'')}
  else if(ph==='intro'){t='Prêts ?';s='Debout, téléphone bien à plat dans la main, écran vers le plafond.'}
  else if(ph==='annonce'){t=m.df?m.df[1]:'';s=(m.df?m.df[2]:'')+' Tiens ton plateau à plat…'}
  else if(ph==='service'){t=m.hh?'Pourboires doublés !':m.df?m.df[1]:'';s=j[4]===0?'Plateau vide ! On te recharge…':'Marche pour livrer : la barre se remplit. Ne penche pas !'}
  else if(ph==='bilan'){t='Fin du service '+m.mn+' / 3';s='Tu as '+eur(j[3])+' de pourboires. Tu es '+rang(j[6])+'.'}
  else if(ph==='fin'){t=j[6]===1?'Meilleur serveur : toi !':'Tu finis '+rang(j[6])+' sur '+m.j.length;s=eur(j[3])+' de pourboires. Une nouvelle partie repart toute seule.'}
  if(libre)$('titre').textContent=t;$('sous').textContent=s}

/* ---------- boucle : bille du niveau, pavé tactile, envois ---------- */
let tp=0;
function boucle(t){const dt=Math.min(.1,tp?(t-tp)/1000:.016);tp=t;
  if(doigt){ax=padX*5.5;ay=padY*5.5;if(phase==='service'||phase==='attente')pas+=dt*1.7;envoieDirect()}else if(!capteur){ax=ay=0;envoieDirect()}
  $('bulle').style.transform='translate('+clamp(ax/5,-1,1)*175+'%,'+clamp(-ay/5,-1,1)*255+'%)';nv.classList.toggle('trop',Math.hypot(ax,ay)>seuil);
  envoieRelais(false);
  if(direct&&performance.now()-vuDirect>3500){essais=0;lanceDirect()}
  if(ok&&vu&&performance.now()-vu>6000)majEtat('L’écran ne répond plus… vérifie qu’il est allumé.');requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);
window.__manette={moi,get phase(){return phase},get direct(){return direct},get rtt(){return rtt},get pas(){return pas},set pas(v){pas=v},get acc(){return[ax,ay]},
  set pad(v){if(!doigt)modeDoigt(true);padX=v[0]/5.5;padY=v[1]/5.5},faux(x,y,z){mouvement({accelerationIncludingGravity:{x,y,z}})}};
}
