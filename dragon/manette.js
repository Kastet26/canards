/* Manette du téléphone pour « Ne réveillez pas le dragon » : on penche doucement le téléphone pour guider sa main.
   Sans capteur d'inclinaison, un pavé tactile prend le relais. Aucune installation, aucun compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Furtif','Chaton','Ninja','Pépite','Zigzag','Noisette','Plume','Biscotte','Souris','Praline','Velours','Écureuil'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
let client=null,ok=false,E=0,seq=0,derEnvoi=0,capteur=false,derT=0,gx=0,gy=0,gz=9.8,wake=null,phase='',vu=0,hist=[],derVib=0,etatDr='';
let ori=false,beta=0,gamma=0,b0=null,g0=0,tx=0,ty=0,doigt=false,padX=0,padY=0;

/* ---------- accueil ---------- */
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code affiché au sol pour rejoindre la partie.';$('go').disabled=true;$('go').style.opacity=.4}
function montre(id){for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- capteurs : inclinaison (guidage) et secousses (bruit) ---------- */
function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;capteur=true;const t=performance.now()/1000,dt=Math.min(.1,derT?t-derT:.016);derT=t;
  gx+=(a.x-gx)*.08;gy+=(a.y-gy)*.08;gz+=(a.z-gz)*.08;const d=Math.hypot(a.x-gx,a.y-gy,a.z-gz);E+=Math.max(0,d-1.5)*dt}
function orientation(e){if(e.beta==null||e.gamma==null)return;ori=true;beta=e.beta;gamma=e.gamma;if(b0===null)recale()}
function recale(){b0=beta;g0=gamma}
async function autorise(){for(const C of[typeof DeviceMotionEvent!=='undefined'?DeviceMotionEvent:null,typeof DeviceOrientationEvent!=='undefined'?DeviceOrientationEvent:null])try{if(C&&C.requestPermission)await C.requestPermission()}catch(e){}
  addEventListener('devicemotion',mouvement);addEventListener('deviceorientation',orientation)}
async function eveil(){try{if('wakeLock' in navigator){wake=await navigator.wakeLock.request('screen')}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok)eveil()});
const forme=v=>{const a=Math.abs(v);return a<.16?0:Math.sign(v)*Math.min(1,(a-.16)/.84)};
function lit(){if(doigt||!ori){tx=padX;ty=padY;return}tx=forme((gamma-g0)/20);ty=forme(-(beta-b0)/20)}
/* pavé tactile : on fait glisser le doigt depuis le centre */
const nv=$('niveau');function pad(e){if(!doigt)return;const r=nv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1,l=Math.hypot(x,y),k=l>1?1/l:1;padX=forme(x*k);padY=forme(-y*k)}
nv.addEventListener('pointerdown',e=>{if(!doigt)return;nv.setPointerCapture(e.pointerId);pad(e)});nv.addEventListener('pointermove',pad);
for(const ev of['pointerup','pointercancel'])nv.addEventListener(ev,()=>{padX=padY=0});
$('recale').onclick=()=>{recale();vib(30)};
$('doigt').onclick=()=>{doigt=!doigt;padX=padY=0;$('doigt').textContent=doigt?'Jouer en penchant':'Jouer avec le doigt';$('aide').textContent=doigt?'Glisse ton doigt dans le cercle pour guider ta main.':'Penche doucement ton téléphone pour avancer ta main.'};
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0);setTimeout(()=>{if(ori)recale()},400)};

/* ---------- relais ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];$('etat').textContent='Connexion au relais '+(i%L.length+1)+'…';ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e'],(t,m)=>recoit(m),(e)=>{if(e==='ok'){ok=true;$('etat').textContent='Connecté · partie '+code;envoie(true)}else if(c===client){ok=false;$('etat').textContent='Connexion perdue, on réessaie…'}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&!ok&&essai<L.length*3){connecte(i+1,essai+1)}},8000)}
function envoie(force){if(!client||!ok)return;const t=performance.now();const vite=phase==='intro'||phase==='jeu';if(!force&&t-derEnvoi<(vite?100:1500))return;derEnvoi=t;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,e:+E.toFixed(2),s:seq++,cap:capteur?1:0,tx:+tx.toFixed(2),ty:+ty.toFixed(2)}),{qos:0})}

/* ---------- ce que dit l'écran ---------- */
const rang=r=>r===1?'1er':r+'e',pcs=n=>n+' pièce'+(n>1?'s':''),OBJ={1:'une pièce d’or',3:'un rubis (+3)',10:'la couronne (+10) !'};
function recoit(m){vu=performance.now();const j=(m.j||[]).find(x=>x[0]===moi.id);if(j&&j[2]!==moi.c){moi.c=j[2];peint()}
  const ph=m.ph;if(ph!==phase){phase=ph;if(ph==='intro'&&ori)setTimeout(recale,300);if(ph==='jeu')vib(200);else if(ph==='fin')vib([80,60,80,60,200])}
  document.body.className='';
  if(ph==='attente'||!j){montre('attente');$('att_titre').textContent=j?'C’est bon, '+moi.n+' !':'On t’ajoute à la partie…';
    $('att_texte').textContent=!j?(m.plein?'La partie est pleine : tu joueras la prochaine.':ph!=='attente'?'Une partie est en cours : tu joueras la prochaine.':'Patiente une seconde.'):m.t>0?'Départ dans '+Math.ceil(m.t)+' s.':(m.n<2?'Encore un joueur et c’est parti !':'Ça va commencer.')}
  else if(ph==='intro'){montre('intro');const k=Math.ceil(m.t);$('compte').textContent=k>0?k:'Go';if(k!==recoit.k){recoit.k=k;vib(40)}}
  else if(ph==='jeu'||ph==='final'){montre('jeu');const dr=ph==='final'?'final':m.dr,brule=j[5],porte=j[4],plat=Math.hypot(tx,ty)<.05;
    $('statut').textContent=ph==='final'?'Le dragon se réveille !':brule?'Brûlé ! 🔥':dr==='eveil'?'IL OUVRE L’ŒIL ! NE BOUGE PLUS !':dr==='grogne'?'Il grogne… fige-toi !':j[7]>0?'Ne bouge pas… tu attrapes !':'Le dragon dort… 💤';
    $('aide').textContent=ph==='final'?'La partie est finie, ta main revient.':brule?'Ta main revient au coffre…':(dr==='eveil'||dr==='grogne')?(plat?'Bien, reste immobile.':'Remets vite ton téléphone à plat !'):porte?'Tu tiens '+OBJ[porte]+' Ramène-la à ton coffre.':doigt?'Glisse ton doigt dans le cercle pour guider ta main.':'Penche doucement ton téléphone pour avancer ta main vers l’or.';
    document.body.className=ph==='final'||dr==='eveil'?'eveil':brule?'brule':dr==='grogne'?'grogne':'';$('score').textContent=pcs(j[3]);$('b_dragon').style.width=Math.round((dr==='eveil'||ph==='final'?1:m.A||0)*100)+'%';
    const t=performance.now();if(dr!==etatDr){etatDr=dr;if(dr==='grogne')vib([120,80,120]);if(dr==='eveil')vib([400,100,400])}if(brule&&!recoit.b)vib([200,60,200,60,300]);recoit.b=brule}
  else if(ph==='fin'&&j){montre('fin');$('fin_titre').textContent=j[6]===1?'Le plus grand voleur, c’est toi !':'Tu finis '+rang(j[6])+' sur '+m.j.length;$('fin_score').textContent=pcs(j[3])+' dans ton coffre'}}

/* ---------- boucle : lecture, affichage du niveau, envoi ---------- */
function boucle(){lit();const t=performance.now()/1000;hist.push([t,E]);while(hist.length&&hist[0][0]<t-.6)hist.shift();const r=hist.length>1?(E-hist[0][1])/(t-hist[0][0]):0;
  $('b_bruit').style.width=Math.round(clamp(Math.max((r-1)/6,Math.hypot(tx,ty)>.75?.5:0),0,1)*100)+'%';$('bulle').style.left=(50+tx*39)+'%';$('bulle').style.top=(50-ty*39)+'%';
  envoie(false);if(ok&&vu&&performance.now()-vu>6000){$('etat').textContent='L’écran ne répond plus… vérifie qu’il est allumé.'}requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);
window.__manette={moi,get E(){return E},set E(v){E=v},get phase(){return phase},set pad(v){doigt=true;padX=v[0];padY=v[1]}};
}
