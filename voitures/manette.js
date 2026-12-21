/* Manette du téléphone pour la « Course de petites voitures » : le téléphone est un volant.
   On le tient couché à deux mains et on le tourne ; posé à plat, on le penche à gauche ou à droite. Sinon, deux gros boutons. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Bolide','Fusée','Turbo','Pépite','Zigzag','Comète','Éclair','Biscotte','Rapido','Praline','Kart','Moustache'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
let client=null,ok=false,seq=0,derEnvoi=0,capteur=false,ori=false,gx=0,gy=0,gamma=0,th0=null,g0=null,st=0,brut=0,boutons=false,bG=false,bD=false,wake=null,phase='',vu=0,derEvt=-1,evtFin=0,tp=0;

/* ---------- accueil ---------- */
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code affiché au sol pour rejoindre la course.';$('go').disabled=true;$('go').style.opacity=.4}
function montre(id){for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- le volant : angle de la pesanteur dans le plan de l'écran (téléphone tenu droit), sinon inclinaison gauche-droite (téléphone à plat) ---------- */
function mouvement(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;capteur=true;gx+=(a.x-gx)*.3;gy+=(a.y-gy)*.3}
function orientation(e){if(e.gamma==null)return;ori=true;gamma=e.gamma}
function recale(){th0=null;g0=null}
async function autorise(){for(const C of[typeof DeviceMotionEvent!=='undefined'?DeviceMotionEvent:null,typeof DeviceOrientationEvent!=='undefined'?DeviceOrientationEvent:null])try{if(C&&C.requestPermission)await C.requestPermission()}catch(e){}
  addEventListener('devicemotion',mouvement);addEventListener('deviceorientation',orientation)}
async function eveil(){try{if('wakeLock' in navigator){wake=await navigator.wakeLock.request('screen')}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok)eveil()});
const forme=v=>{const a=Math.abs(v);return a<.07?0:Math.sign(v)*Math.min(1,(a-.07)/.93)};
function lit(dt){if(boutons){const c=bG&&!bD?-1:bD&&!bG?1:0;brut+=(c-brut)*Math.min(1,dt*7);st=brut;return}
  if(capteur&&Math.hypot(gx,gy)>4.5){const th=Math.atan2(gx,gy);if(th0===null){th0=th;g0=gamma}let d=th-th0;d=((d+Math.PI*3)%(Math.PI*2))-Math.PI;st=forme(-d/(32*Math.PI/180))}
  else if(ori){if(g0===null){g0=gamma;th0=null}st=forme((gamma-g0)/25)}else st=0}
function appui(b,v){const el=$(b);const f=on=>e=>{e.preventDefault();if(b==='gauche')bG=on;else bD=on;el.classList.toggle('appui',on)};el.addEventListener('pointerdown',f(true));for(const ev of['pointerup','pointercancel','pointerleave'])el.addEventListener(ev,f(false))}
appui('gauche');appui('droite');
$('recale').onclick=()=>{recale();vib(30)};
$('mode').onclick=()=>{boutons=!boutons;document.body.classList.toggle('boutons',boutons);$('mode').textContent=boutons?'Jouer en tournant le téléphone':'Jouer avec les boutons';if(!boutons)recale()};
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0);setTimeout(recale,400)};

/* ---------- relais ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];$('etat').textContent='Connexion au relais '+(i%L.length+1)+'…';ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e'],(t,m)=>recoit(m),(e)=>{if(e==='ok'){ok=true;$('etat').textContent='Connecté · course '+code;envoie(true)}else if(c===client){ok=false;$('etat').textContent='Connexion perdue, on réessaie…'}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&!ok&&essai<L.length*3){connecte(i+1,essai+1)}},8000)}
function envoie(force){if(!client||!ok)return;const t=performance.now();const vite=phase==='intro'||phase==='course';if(!force&&t-derEnvoi<(vite?80:1500))return;derEnvoi=t;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,s:seq++,cap:capteur?1:0,st:+st.toFixed(2)}),{qos:0})}

/* ---------- ce que dit l'écran ---------- */
const rang=r=>r===1?'1er':r+'e',chrono=t=>Math.floor(t/60)+' min '+(t%60).toFixed(1).replace('.',',')+' s',
  EVT={turbo:['TURBO !','turbo',[60,40,60]],huile:['Ça glisse ! De l’huile !','huile',[200,80,200]],plot:['Boum, un plot !','plot',[150]],tour:['Nouveau tour !','',[50]],dernier:['Dernier tour !','turbo',[80,60,80]],arrivee:['Arrivée !','arrive',[80,60,80,60,200]]};
function recoit(m){vu=performance.now();const j=(m.j||[]).find(x=>x[0]===moi.id);if(j&&j[2]!==moi.c){moi.c=j[2];peint()}const nouv=!!j&&derEvt>=0&&j[7]!==derEvt;if(j)derEvt=j[7];
  const ph=m.ph;if(ph!==phase){phase=ph;if(ph==='intro')setTimeout(recale,300);if(ph==='course')vib(250);else if(ph==='fin')vib([80,60,80,60,200])}
  if(ph==='attente'||!j){document.body.classList.remove('turbo','huile','plot','arrive');montre('attente');$('att_titre').textContent=j?'C’est bon, '+moi.n+' !':'On t’ajoute à la course…';
    $('att_texte').textContent=!j?(m.plein?'La course est pleine : tu joueras la suivante.':ph!=='attente'?'Une course est en cours : tu joueras la suivante.':'Patiente une seconde.'):m.t>0?'Départ dans '+Math.ceil(m.t)+' s.':(m.n<2?'Encore un pilote et c’est parti !':'Ça va commencer.')}
  else if(ph==='intro'){montre('intro');[...$('feux').children].forEach((e,i)=>e.classList.toggle('on',i<m.f));$('feux').classList.remove('go');if(m.f!==recoit.f){recoit.f=m.f;if(m.f>0)vib(40)}}
  else if(ph==='course'){montre('jeu');const fini=j[5],nt=m.NT||3;$('rang').textContent=rang(j[3]);$('tour').textContent=fini?'Arrivé !':'Tour '+Math.max(1,j[4])+' / '+nt;
    if(nouv){const e=EVT[j[6]];if(e){$('statut').textContent=j[6]==='tour'?'Tour '+j[4]+' !':e[0];document.body.classList.remove('turbo','huile','plot','arrive');if(e[1])document.body.classList.add(e[1]);vib(e[2]);evtFin=performance.now()+1600}}
    if(performance.now()>evtFin){document.body.classList.remove('turbo','huile','plot');if(fini){document.body.classList.add('arrive');$('statut').textContent='Bravo, tu finis '+rang(j[3])+' ! On attend les autres…'}else $('statut').textContent=boutons?'Appuie à gauche ou à droite pour changer de côté.':'Tourne ton téléphone : évite l’huile et les plots, vise les flèches jaunes.'}}
  else if(ph==='fin'&&j){document.body.classList.remove('turbo','huile','plot','arrive');montre('fin');$('fin_titre').textContent=j[3]===1?'Tu as gagné la course !':'Tu finis '+rang(j[3])+' sur '+m.j.length;$('fin_score').textContent=j[5]?'En '+chrono(j[8]):'Presque arrivé, bravo quand même !'}}

/* ---------- boucle : lecture du volant, affichage, envoi ---------- */
function boucle(t){const dt=Math.min(.1,tp?(t-tp)/1000:.016);tp=t;lit(dt);$('volant').style.transform='rotate('+(st*100).toFixed(1)+'deg)';
  envoie(false);if(ok&&vu&&performance.now()-vu>6000){$('etat').textContent='L’écran ne répond plus… vérifie qu’il est allumé.'}requestAnimationFrame(boucle)}
requestAnimationFrame(boucle);
window.__manette={moi,get st(){return st},get phase(){return phase},set volant(v){boutons=true;document.body.classList.add('boutons');bG=v<0;bD=v>0},set grav(v){capteur=true;gx=v[0];gy=v[1]}};
}
