/* Manette du téléphone pour « 1, 2, 3 soleil » : l'énergie du mouvement fait avancer la coccinelle.
   Au « Soleil ! », le téléphone mesure lui-même s'il bouge encore (après un court délai de grâce) et le dit à l'écran.
   Sans capteur de mouvement, un gros bouton à taper prend le relais. Aucune installation, aucun compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Pétale','Bouton d’or','Zigzag','Noisette','Pollen','Biscotte','Tournicoti','Praline','Moustique','Papillon','Trèfle','Cerise'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const GRACE=800;/* ms laissées pour se figer après l'annonce */
let client=null,ok=false,E=0,F=0,seq=0,derEnvoi=0,capteur=false,derT=0,gx=0,gy=0,gz=9.8,phase='',etape='',debutJeu=0,vu=0,compte=-1,puni=false,rond=-1,base=null,tSoleil=0;

/* ---------- accueil ---------- */
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code affiché au sol pour rejoindre la partie.';$('go').disabled=true;$('go').style.opacity=.4}
function montre(id){for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- capteur de mouvement (iPhone : autorisation demandée au clic) ----------
   E : énergie des grands gestes (fait avancer). F : mesure plus fine, pour savoir si on bouge pendant le « Soleil ! ». */
function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;capteur=true;
  const t=performance.now()/1000,dt=Math.min(.1,derT?t-derT:.016),k=1-Math.exp(-dt/.2);derT=t;
  gx+=(a.x-gx)*k;gy+=(a.y-gy)*k;gz+=(a.z-gz)*k;const d=Math.hypot(a.x-gx,a.y-gy,a.z-gz);E+=Math.max(0,d-1.5)*dt;F+=Math.max(0,d-.8)*dt}
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok)eveil()});
$('tape').addEventListener('pointerdown',e=>{e.preventDefault();E+=1.6;F+=1;vib(8)});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0)};

/* ---------- relais : celui que propose l'écran, puis les autres ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];$('etat').textContent='Connexion au relais '+(i%L.length+1)+'…';ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e'],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;$('etat').textContent='Connecté · partie '+code;envoie(true)}else if(c===client){ok=false;$('etat').textContent='Connexion perdue, on réessaie…'}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&!ok&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=performance.now();if(!force&&t-derEnvoi<(phase==='jeu'?100:1500))return;derEnvoi=t;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,e:+E.toFixed(2),s:seq++,r:rond,b:base===null?0:+(F-base).toFixed(2)}),{qos:0})}

/* ---------- ce que dit l'écran ---------- j : [id, prénom, couleur, avancée en %, rang, arrivé, repéré] */
const rang=r=>r===1?'1er':r+'e';
function recoit(m){vu=performance.now();const j=(m.j||[]).find(x=>x[0]===moi.id),ph=m.ph;if(j&&j[2]!==moi.c){moi.c=j[2];peint()}
  if(ph!==phase){phase=ph;if(ph==='jeu'){debutJeu=performance.now();etape='';vib(200)}else if(ph==='fin')vib([80,60,80,60,200])}
  if(ph==='jeu'&&m.e==='soleil'&&m.r!==rond){rond=m.r;base=null;tSoleil=performance.now()}
  let fond='';
  if(ph==='attente'||!j){montre('attente');$('att_titre').textContent=j?'C’est bon, '+moi.n+' !':'On t’ajoute à la partie…';
    $('att_texte').textContent=!j?(m.plein?'La partie est pleine : tu joueras la prochaine.':ph!=='attente'?'Une partie est en cours : tu joueras la prochaine.':'Patiente une seconde.'):m.t>0?'Départ dans '+Math.ceil(m.t)+' s.':'Ça va commencer.'}
  else if(ph==='intro'){montre('intro');const k=Math.ceil(m.t);$('compte').textContent=k>3?'':k>0?k:'Go';if(k!==compte){compte=k;if(k<4)vib(40)}}
  else if(ph==='jeu'){montre('jeu');const soleil=m.e==='soleil',D=DANSES[m.d]||DANSES[0];fond=j[6]?'vu':soleil&&!j[5]?'soleil':'';
    $('mot').textContent=j[5]?'Arrivé !':j[6]?'Repéré !':soleil?'SOLEIL !':'Danse !';
    $('danse').firstElementChild.textContent=j[5]?'🌻':j[6]?'👀':soleil?'🗿':D[0];$('danse').lastElementChild.textContent=j[5]?'Ta coccinelle fait la fête au pied du tournesol.':j[6]?'Tu as bougé : ta coccinelle repart du début.':soleil?'Ne bouge plus du tout.':D[1];
    $('prog').style.width=j[3]+'%';$('rang').textContent=j[5]?'Tu finis '+rang(j[4])+' sur '+m.j.length:j[4]===1&&j[3]>3?'Tu es en tête !':'';
    if(m.e!==etape){etape=m.e;if(soleil&&!j[5])vib([300,80,300])}if(j[6]&&!puni)vib([90,50,90,50,400]);puni=!!j[6];
    $('tape').style.display=!capteur&&!j[5]&&performance.now()-debutJeu>1500?'block':'none'}
  else if(ph==='fin'){montre('fin');$('fin_titre').textContent=j[4]===1?'Tu as gagné !':'Tu finis '+rang(j[4])+' sur '+m.j.length;$('fin_texte').textContent=j[4]===1?'Le tournesol n’a rien vu venir. Bravo '+moi.n+' !':j[5]?'Ta coccinelle a atteint le tournesol. Bravo '+moi.n+' !':'Ta coccinelle était à '+j[3]+' % du chemin.'}
  document.body.className=fond}

setInterval(()=>{if(rond>=0&&base===null&&performance.now()-tSoleil>GRACE)base=F;envoie(false);
  if(ok&&vu&&performance.now()-vu>6000)$('etat').textContent='L’écran ne répond plus… vérifie qu’il est allumé.'},50);
window.__manette={moi,get E(){return E},set E(v){E=v},get F(){return F},set F(v){F=v},get phase(){return phase}};
}
