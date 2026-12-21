/* Manette du téléphone : on secoue, l'énergie du mouvement fait avancer le canard. Aucune installation, aucun compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Plouf','Coin-Coin','Bulle','Caramel','Fusée','Pépite','Zigzag','Noisette','Tornade','Biscotte','Clafoutis','Moustique'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
let client=null,ok=false,E=0,seq=0,derEnvoi=0,etat=null,capteur=false,derT=0,gx=0,gy=0,gz=9.8,hist=[],wake=null,phase='',vu=0;

/* ---------- accueil : prénom et couleur ---------- */
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code affiché au sol pour rejoindre la course.';$('go').disabled=true;$('go').style.opacity=.4}
function montre(id){for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}

/* ---------- capteur de mouvement (iPhone : autorisation demandée au clic) ---------- */
function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;capteur=true;const t=performance.now()/1000,dt=Math.min(.1,derT?t-derT:.016);derT=t;
  gx+=(a.x-gx)*.08;gy+=(a.y-gy)*.08;gz+=(a.z-gz)*.08;const d=Math.hypot(a.x-gx,a.y-gy,a.z-gz);E+=Math.max(0,d-1.5)*dt}
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission){const r=await DeviceMotionEvent.requestPermission();if(r!=='granted')return false}}catch(e){}addEventListener('devicemotion',mouvement);return true}
async function eveil(){try{if('wakeLock' in navigator){wake=await navigator.wakeLock.request('screen')}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok)eveil()});
$('tape').addEventListener('pointerdown',e=>{e.preventDefault();E+=1.6;if(navigator.vibrate)navigator.vibrate(8)});

$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0)};

/* ---------- relais : on essaie le relais proposé par l'écran, puis les autres ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];$('etat').textContent='Connexion au relais '+(i%L.length+1)+'…';ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e'],(t,m)=>recoit(m),(e)=>{if(e==='ok'){ok=true;$('etat').textContent='Connecté · course '+code;envoie(true)}else if(c===client){ok=false;$('etat').textContent='Connexion perdue, on réessaie…'}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&!ok&&essai<L.length*3){connecte(i+1,essai+1)}},8000)}
function envoie(force){if(!client||!ok)return;const t=performance.now();const vite=phase==='depart'||phase==='course';if(!force&&t-derEnvoi<(vite?120:1500))return;derEnvoi=t;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,e:+E.toFixed(2),s:seq++,cap:capteur?1:0}),{qos:0})}

/* ---------- ce que dit l'écran ---------- */
function recoit(m){etat=m;vu=performance.now();const j=(m.j||[]).find(x=>x[0]===moi.id);if(j&&j[2]!==moi.c){moi.c=j[2];peint()}
  const ph=m.ph;if(ph!==phase){const avant=phase;phase=ph;if(navigator.vibrate){if(ph==='course')navigator.vibrate(300);else if(ph==='fin')navigator.vibrate([80,60,80,60,200])}}
  if(ph==='attente'||!j){montre('attente');$('att_titre').textContent=j?'C’est bon, '+moi.n+' !':'On t’ajoute à la course…';
    $('att_texte').textContent=!j?(m.plein?'La course est pleine : tu joueras la prochaine.':'Patiente une seconde.'):m.t>0?'Ton canard t’attend sur la rivière. Départ dans '+Math.ceil(m.t)+' s.':(m.n<2?'Ton canard t’attend sur la rivière. Encore un joueur et c’est parti !':'Ton canard t’attend sur la rivière.')}
  else if(ph==='depart'){montre('depart');const k=Math.ceil(m.t);$('compte').textContent=k>0?k:'Go';if(navigator.vibrate&&k!==recoit.k){recoit.k=k;navigator.vibrate(60)}}
  else if(ph==='course'){montre('course');const co=$('course');co.classList.toggle('stop',m.ev==='stop');co.classList.toggle('turbo',m.ev==='turbo');
    $('mot').textContent=j[5]?'Ligne franchie !':m.ev==='stop'?'STOP ! Ne bouge plus':m.ev==='turbo'?'TURBO ! Secoue à fond !':'Secoue !';$('rang').textContent=j[3]===1&&!j[5]?'Tu es en tête sur '+m.j.length+' !':'Tu es '+rang(j[3])+' sur '+m.j.length;
    if(m.ev!==recoit.ev){recoit.ev=m.ev;if(navigator.vibrate&&m.ev==='stop')navigator.vibrate([200,100,200])}
    $('tape').style.display=!capteur&&performance.now()-debutCourse()>2500?'block':'none'}
  else if(ph==='fin'){montre('fin');const r=j[3];$('fin_titre').textContent=r===1?'Victoire ! 🏆':'Tu es '+rang(r)+' !';$('fin_texte').textContent=r===1?'Ton canard a gagné la course, bravo '+moi.n+' !':'Ton canard est arrivé '+rang(r)+' sur '+m.j.length+'. Bravo '+moi.n+' !'}}
let dc=0;function debutCourse(){if(phase!=='course')dc=0;else if(!dc)dc=performance.now();return dc}
function rang(r){return r===1?'1er':r+'e'}

/* ---------- boucle : jauge de puissance et envoi régulier ---------- */
function boucle(){const t=performance.now()/1000;hist.push([t,E]);while(hist.length&&hist[0][0]<t-.6)hist.shift();const p=hist.length>1?(E-hist[0][1])/(t-hist[0][0]):0,w=Math.min(100,p/16*100)+'%';
  $('jauge').style.width=w;$('jauge0').style.width=w;debutCourse();envoie(false);
  if(ok&&vu&&performance.now()-vu>6000){$('etat').textContent='L’écran ne répond plus… vérifie qu’il est allumé.'}requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);
window.__manette={moi,get E(){return E},set E(v){E=v},get phase(){return phase}};
}
