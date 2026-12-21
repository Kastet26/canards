/* Manette du téléphone pour « Le ballon qui gonfle » : on secoue pour pomper, on appuie sur « Je noue ! » pour garder ses centimètres.
   Aucune installation, aucun compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Bulle','Pop','Caramel','Fusée','Pépite','Zigzag','Noisette','Tornade','Biscotte','Clafoutis','Guimauve','Praline'];
const MANCHES=[['Manche 1','Gonfle sans faire éclater !'],['Manche 2','Ballons fragiles : doucement…'],['Manche 3','Attention à la guêpe ! Points doublés']];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
let client=null,ok=false,E=0,seq=0,derEnvoi=0,capteur=false,derT=0,gx=0,gy=0,gz=9.8,wake=null,phase='',vu=0,nq=0,q=0,derVib=0,dc=0;

/* ---------- accueil : prénom et couleur ---------- */
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code affiché au sol pour rejoindre la partie.';$('go').disabled=true;$('go').style.opacity=.4}
function montre(id){for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- capteur de mouvement (iPhone : autorisation demandée au clic) ---------- */
function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;capteur=true;const t=performance.now()/1000,dt=Math.min(.1,derT?t-derT:.016);derT=t;
  gx+=(a.x-gx)*.08;gy+=(a.y-gy)*.08;gz+=(a.z-gz)*.08;const d=Math.hypot(a.x-gx,a.y-gy,a.z-gz);E+=Math.max(0,d-1.5)*dt}
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission){const r=await DeviceMotionEvent.requestPermission();if(r!=='granted')return false}}catch(e){}addEventListener('devicemotion',mouvement);return true}
async function eveil(){try{if('wakeLock' in navigator){wake=await navigator.wakeLock.request('screen')}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok)eveil()});
$('tape').addEventListener('pointerdown',e=>{e.preventDefault();E+=1.6;vib(8)});
$('noue').addEventListener('pointerdown',e=>{e.preventDefault();if(!q)return;nq=q;vib(60);$('noue').textContent='Je noue…';envoie(true)});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0)};

/* ---------- relais : on essaie le relais proposé par l'écran, puis les autres ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];$('etat').textContent='Connexion au relais '+(i%L.length+1)+'…';ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e'],(t,m)=>recoit(m),(e)=>{if(e==='ok'){ok=true;$('etat').textContent='Connecté · partie '+code;envoie(true)}else if(c===client){ok=false;$('etat').textContent='Connexion perdue, on réessaie…'}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&!ok&&essai<L.length*3){connecte(i+1,essai+1)}},8000)}
function envoie(force){if(!client||!ok)return;const t=performance.now();const vite=phase==='intro'||phase==='gonfle';if(!force&&t-derEnvoi<(vite?120:1500))return;derEnvoi=t;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,e:+E.toFixed(2),s:seq++,cap:capteur?1:0,nq}),{qos:0})}

/* ---------- ce que dit l'écran ---------- */
const rang=r=>r===1?'1er':r+'e',pts=n=>n+' point'+(n>1?'s':'');
function recoit(m){vu=performance.now();const j=(m.j||[]).find(x=>x[0]===moi.id);if(j&&j[2]!==moi.c){moi.c=j[2];peint()}q=m.q||0;
  const ph=m.ph;if(ph!==phase){phase=ph;if(ph==='gonfle'){vib(300);$('noue').textContent='Je noue !'}else if(ph==='fin')vib([80,60,80,60,200])}
  if(ph==='attente'||!j){montre('attente');$('att_titre').textContent=j?'C’est bon, '+moi.n+' !':'On t’ajoute à la partie…';
    $('att_texte').textContent=!j?(m.plein?'La partie est pleine : tu joueras la prochaine.':ph!=='attente'?'Une partie est en cours : tu joueras la prochaine.':'Patiente une seconde.'):m.t>0?'Départ dans '+Math.ceil(m.t)+' s.':(m.n<2?'Encore un joueur et c’est parti !':'Ça va commencer.')}
  else if(ph==='intro'){montre('intro');const M=MANCHES[m.mi]||MANCHES[0],k=Math.ceil(m.t);$('in_titre').textContent=M[0];$('in_texte').textContent=M[1];$('compte').textContent=k>0?k:'Go';if(k!==recoit.k){recoit.k=k;vib(50)}}
  else if(ph==='gonfle'){montre('gonfle');const g=$('gonfle'),et=j[3],cmv=j[4];g.classList.toggle('noue',et===1);g.classList.toggle('boum',et===2);g.classList.toggle('grince',et===0&&!!j[8]);
    document.documentElement.style.setProperty('--k',(.45+.55*(cmv-18)/42).toFixed(3));
    $('mot').textContent=et===1?'Noué !':et===2?'BOUM !':j[8]?'Ça grince… attention !':'Secoue pour gonfler !';
    $('taille').textContent=et===1?cmv+' cm · +'+pts(j[5]):et===2?'Ton ballon a éclaté. 0 point cette manche.':cmv+' cm';
    const al=et===0&&m.gp===moi.id;$('alerte').classList.toggle('on',al);
    const t=performance.now();if(et===0&&(j[8]||al)&&t-derVib>380){derVib=t;vib(al?[60,40,60]:25)}
    if(et!==recoit.et){if(et===2)vib([260,80,260]);if(et===1)vib([40,40,120])}recoit.et=et;
    if(!dc)dc=t;$('tape').style.display=!capteur&&et===0&&t-dc>2500?'block':'none'}
  if(ph!=='gonfle'){dc=0;recoit.et=-1;$('alerte').classList.remove('on')}
  if(ph==='bilan'&&j){montre('bilan');$('bi_titre').textContent=j[3]===2?'Ton ballon a éclaté !':'Ton ballon : '+j[4]+' cm';$('bi_score').textContent='Total : '+pts(j[6]);
    $('bi_texte').textContent='Tu es '+rang(j[7])+' sur '+m.j.length+'. '+(m.mi<2?'Prochaine manche dans '+Math.max(0,Math.ceil(m.t))+' s.':'Résultats dans '+Math.max(0,Math.ceil(m.t))+' s.')}
  else if(ph==='fin'&&j){montre('fin');$('fin_titre').textContent=j[7]===1?'Victoire ! 🏆':'Tu finis '+rang(j[7])+' sur '+m.j.length;$('fin_score').textContent=pts(j[6])+(j[7]===1?' · bravo '+moi.n+' !':'')}}

/* ---------- boucle : envoi régulier ---------- */
function boucle(){envoie(false);if(ok&&vu&&performance.now()-vu>6000){$('etat').textContent='L’écran ne répond plus… vérifie qu’il est allumé.'}requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);
window.__manette={moi,get E(){return E},set E(v){E=v},get phase(){return phase}};
}
