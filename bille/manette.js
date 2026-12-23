/* Manette du téléphone pour « La bille géante ».
   Le téléphone, tenu à plat, mesure sa pente (capteur d'orientation, sinon accéléromètre) et l'envoie à l'écran soixante fois par
   seconde en liaison directe : x vers sa droite, y vers son haut, de −1 à 1 (1 = vingt degrés). Le joueur dit de quel côté de l'image
   il se tient (la couleur du bord devant lui) : c'est l'écran qui tourne sa mesure dans le bon sens. Sans capteur, un pavé tactile. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),maint=()=>performance.now();
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
/* les quatre bords du cadre, dans l'ordre de l'écran : 0 en bas de l'image, 1 à droite, 2 en haut, 3 à gauche */
const COTES=[['Rouge','#d8342a','●'],['Bleu','#2a6fe0','◆'],['Vert','#259a48','▲'],['Jaune','#dba40c','★']];
const NOMS=['Agate','Calot','Pépite','Toupie','Galet','Bulle','Perle','Caillou','Noisette','Praline','Boulet','Berlingot'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],k:-1};ls('cn_id',moi.id);
/* sur iPhone, l'accéléromètre donne la pesanteur avec le signe opposé à celui d'Android */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),SG=IOS?1:-1,RAD=Math.PI/180,S20=Math.sin(20*RAD);
/* le numéro des mesures part de l'heure : après un rechargement de la page il reste plus grand que les anciens, l'écran ne les prend pas pour des retardataires */
let client=null,ok=false,seq=Math.floor(Date.now()/10)%1e9,derRelais=0,derDirect=0,phase='',vu=0,wake=null,derEvt=-1,E=null,flashT=0;
let tO=-1e9,tM=-1e9,rx=0,ry=0,mx=0,my=0,ox=0,oy=0,x=0,y=0,hist=[],calFin=0,calMax=.42,doigt=false,padX=0,padY=0,role='',dort=false;
let pc=null,dc=null,direct=false,essais=0,kSig=0,rtt=-1,vuDirect=0,derEssai=0;
/* chaque ouverture de la page a sa clé : après un rechargement, l'écran ne confond pas la nouvelle proposition de liaison avec l'ancienne */
const SES=Math.random().toString(36).slice(2,7);

/* ---------- accueil : prénom, puis le bord devant soi ---------- */
$('nom').value=moi.n;
function boutons(el,choisi){COTES.forEach(([n,c,s],i)=>{const b=document.createElement('button');b.style.background=c;b.innerHTML='<i>'+s+'</i>'+n;b.onclick=()=>choisi(i);el.appendChild(b)})}
function peint(){document.documentElement.style.setProperty('--c',moi.k>=0?COTES[moi.k][1]:'#e8b85a');for(const el of[$('cotes'),$('cotes2')])[...el.children].forEach((b,i)=>b.classList.toggle('moi',i===moi.k))}
function montre(id){for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
boutons($('cotes'),async i=>{if(!code)return;moi.k=i;moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);peint();await autorise();eveil();montre('jeu');connecte(pref,0);calFin=maint()+6500;calMax=.42;setTimeout(()=>{if(maint()-tO>2000&&maint()-tM>2000)modeDoigt(true)},2600)});
boutons($('cotes2'),i=>{moi.k=i;peint();montre('jeu');vib(30);envoieRelais(true)});
/* l'image est au mur ou sur une télé (le lien du QR code le dit) : tout le monde regarde du même côté, celui du bas de l'image. On ne demande donc pas le bord. */
const MUR=AU_MUR;
if(MUR){$('question').textContent='Tiens ton téléphone à plat dans la main, le haut tourné vers l’écran.';[...$('cotes').children].forEach((b,i)=>{if(i)b.style.display='none';else{b.textContent='Jouer';b.style.gridColumn='1 / -1';b.style.background='#c9892a'}});$('change').style.display='none'}
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour rejoindre la partie.';$('question').style.opacity=.4;$('cotes').style.opacity=.4}

/* ---------- capteurs ---------- */
/* une mesure brute : direction de la pente dans le plan de l'écran (x vers la droite, y vers le haut du téléphone), en sinus de l'angle */
function brut(dx,dy){const t=maint();rx=dx;ry=dy;hist.push([t,dx,dy]);while(hist.length>2&&hist[0][0]<t-950)hist.shift();if(calFin&&t<calFin&&cale(true))calFin=0;if(!doigt){sortie();envoieDirect()}}
function sortie(){x=clamp((rx-ox)/S20,-1.3,1.3);y=clamp((ry-oy)/S20,-1.3,1.3)}
/* capteur d'orientation (gyroscope et accéléromètre déjà mélangés par le téléphone) : le plus doux et le plus vif */
function orient(e){if(e.beta==null||e.gamma==null)return;tO=maint();const b=e.beta*RAD,g=e.gamma*RAD;brut(Math.cos(b)*Math.sin(g),-Math.sin(b))}
/* à défaut, la pesanteur lue par l'accéléromètre, à peine lissée */
function mouv(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;tM=maint();if(tM-tO<400)return;const l=Math.hypot(a.x,a.y,a.z||0)||9.81;mx+=(SG*a.x/l-mx)*.3;my+=(SG*a.y/l-my)*.3;brut(mx,my)}
/* « à plat » : la tenue du moment devient le zéro. En automatique, seulement si le téléphone est resté immobile et presque à plat */
function cale(autom){const t=maint(),H=hist.filter(q=>q[0]>t-(autom?850:350));if(H.length<4)return false;let sx=0,sy=0,a=9,b=-9,c=9,d=-9;for(const q of H){sx+=q[1];sy+=q[2];a=Math.min(a,q[1]);b=Math.max(b,q[1]);c=Math.min(c,q[2]);d=Math.max(d,q[2])}
  sx/=H.length;sy/=H.length;const l=Math.hypot(sx,sy);if(autom&&(b-a>.05||d-c>.05||l>calMax||H[0][0]>t-700))return false;const k=l>.42?.42/l:1;ox=sx*k;oy=sy*k;return true}
async function autorise(){for(const C of[typeof DeviceOrientationEvent!=='undefined'?DeviceOrientationEvent:null,typeof DeviceMotionEvent!=='undefined'?DeviceMotionEvent:null])try{if(C&&C.requestPermission)await C.requestPermission()}catch(e){}
  addEventListener('deviceorientation',orient);addEventListener('devicemotion',mouv)}
async function eveil(){try{if('wakeLock' in navigator){wake=await navigator.wakeLock.request('screen')}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok)eveil()});
/* pavé tactile : la petite bille suit le doigt */
const nv=$('niveau');function pad(e){if(!doigt)return;const r=nv.getBoundingClientRect();let px=(e.clientX-r.left)/r.width*2-1,py=-((e.clientY-r.top)/r.height*2-1);const l=Math.hypot(px,py)/.76;if(l>1){px/=l;py/=l}padX=px/.76;padY=py/.76}
nv.addEventListener('pointerdown',e=>{if(!doigt)return;nv.setPointerCapture(e.pointerId);pad(e)});nv.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')pad(e)});
for(const ev of['pointerup','pointercancel'])nv.addEventListener(ev,()=>{padX=padY=0});
function modeDoigt(v){doigt=v;padX=padY=0;$('doigt').textContent=doigt?'Jouer en penchant le téléphone':'Jouer avec le doigt';$('recale').style.display=doigt?'none':''}
$('recale').onclick=()=>{if(cale(false))vib(30)};
$('doigt').onclick=()=>modeDoigt(!doigt);
$('change').onclick=()=>{peint();montre('choix')};

/* ---------- relais (présentation, annonces de l'écran, secours) ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;majEtat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(t.endsWith('/e'))recoit(m);else reponse(m)},(e)=>{if(e==='ok'){ok=true;majEtat();envoieRelais(true);essais=0;setTimeout(lanceDirect,300)}else if(c===client){ok=false;majEtat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&!ok&&essai<L.length*3){connecte(i+1,essai+1)}},8000)}
const mesure=()=>({id:moi.id,n:moi.n,k:moi.k,s:seq++,x:+x.toFixed(3),y:+y.toFixed(3),d:direct?1:0});
function envoieRelais(force){if(!client||!ok||moi.k<0)return;const t=maint(),vite=!direct&&phase!=='fin'&&phase!=='';if(!force&&t-derRelais<(vite?33:1000))return;derRelais=t;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify(mesure()),{qos:0})}

/* ---------- liaison directe ---------- */
function fermeDirect(){direct=false;kSig++;try{dc&&dc.close()}catch(e){}try{pc&&pc.close()}catch(e){}pc=dc=null}
async function lanceDirect(){if(!directPossible||!ok||essais>=5)return;essais++;derEssai=maint();fermeDirect();const k=kSig;
  try{const o=await directAppelle();if(k!==kSig){o.pc.close();return}pc=o.pc;dc=o.dc;
    dc.onopen=()=>{if(k!==kSig)return;direct=true;essais=0;vuDirect=maint();majEtat()};
    dc.onclose=()=>{if(k!==kSig)return;direct=false;majEtat();setTimeout(lanceDirect,1500)};
    dc.onmessage=e=>recoitDirect(String(e.data));
    client.publish(SUJET+code+'/s/'+moi.id,JSON.stringify({sdp:o.sdp,k:SES+k}),{qos:0});
    setTimeout(()=>{if(k===kSig&&!direct)lanceDirect()},9000)}catch(e){}}
function reponse(m){if(!pc||!m||m.k!==SES+kSig||typeof m.sdp!=='string')return;pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{})}
function envoieDirect(){if(!direct||!dc||dc.readyState!=='open'||moi.k<0)return;const t=maint();if(t-derDirect<11)return;derDirect=t;
  try{dc.send(seq+++','+x.toFixed(3)+','+y.toFixed(3)+','+moi.k)}catch(e){}}
function recoitDirect(d){vuDirect=maint();const k=d[0],v=d.slice(1);
  if(k==='p'){try{dc.send('q'+v)}catch(e){}}else if(k==='r'){rtt=+v;majEtat()}else if(k==='t')monTour();else if(k==='e'){const a=v.split(',');evenement(a[0],+a[1],a[2]||'')}}
function majEtat(txt){$('etat').textContent=txt||(!ok?'Connexion…':direct?'Liaison directe'+(rtt>=0?' · '+rtt+' ms':''):'Liaison par relais · salle '+code)}

/* ---------- ce que dit l'écran ---------- */
function eclair(col,ms){document.documentElement.style.setProperty('--flash',col);document.body.classList.add('flash');flashT=maint()+ms;setTimeout(()=>{if(maint()>=flashT-20)document.body.classList.remove('flash')},ms)}
function monTour(){vib([200,80,200]);eclair('#e8b85a',700)}
function evenement(k,n,qui){if(n===derEvt)return;derEvt=n;
  if(k==='chute'){if(qui===moi.id){vib([120,60,120,60,350]);eclair('#c8281e',1600);annonce('C’est toi qui as poussé !',2600)}else{vib([90,40,160]);eclair('#7a1c10',900);annonce('Plouf !',1500)}}
  else if(k==='but'){vib([40,40,40,40,160]);eclair('#1f8a44',1200)}else if(k==='repere'){vib(40);eclair('#b88a2a',400)}
  else if(k==='gagne'){vib([80,60,80,60,80,60,300]);eclair('#1f8a44',1500)}else if(k==='perdu'){vib(500);eclair('#7a1c10',1500)}}
let annT=0,annTxt='';function annonce(t,ms){annTxt=t;annT=maint()+ms;$('titre').textContent=t}
const ROLE={g:'Tu ne commandes que la gauche et la droite. Les autres font le reste : parlez-vous !',a:'Tu ne commandes que l’avant et l’arrière. Les autres font le reste : parlez-vous !'};
function recoit(m){vu=maint();E=m;const j=(m.j||[]).find(q=>q[0]===moi.id),ph=m.ph,pil=m.pil===moi.id,nomPil=((m.j||[]).find(q=>q[0]===m.pil)||[])[1];role=j?j[3]:'';
  if(ph!==phase){phase=ph;if(ph==='annonce'&&!doigt){calFin=maint()+5500;calMax=.21}if(ph==='jeu')vib(120)}
  if(m.ev){if(derEvt<0)derEvt=m.ev[1];else if(m.ev[1]!==derEvt)evenement(m.ev[0],m.ev[1],m.ev[2])}
  dort=ph==='jeu'&&m.rg==='tour'&&!pil;nv.classList.toggle('dort',dort);nv.classList.toggle('moi',ph==='jeu'&&m.rg==='tour'&&pil);nv.classList.toggle('g',role==='g');nv.classList.toggle('a',role==='a');
  const enJeu=ph==='annonce'||ph==='jeu'||ph==='reussi';$('plateau').innerHTML=enJeu?'Plateau <b>'+m.pl+'</b> sur '+m.np:'';
  const nb=enJeu?clamp(m.b|0,0,9):0,bl=$('billes');if(bl.children.length!==nb){bl.textContent='';for(let i=0;i<nb;i++)bl.appendChild(document.createElement('i'))}
  let t='',s='';const sec=Math.max(0,Math.ceil(m.t||0));
  if(!j){t='On t’ajoute…';s=m.plein?'La salle est pleine (douze joueurs) : attends qu’une place se libère.':'Patiente une seconde.'}
  else if(ph==='attente'){t='Entraîne-toi, '+moi.n+' !';s='Téléphone à plat, le haut tourné vers '+(MUR?'l’écran':'l’image')+'. Penche : le plateau suit, la bille roule. '+(m.t>0?'Départ dans '+sec+' s.':'')}
  else if(ph==='intro'){t='Prêts ?';s=MUR?'Tout le monde face à l’écran. Téléphone à plat dans la main, le haut tourné vers l’écran.':'Tout le monde autour de l’image. Téléphone à plat dans la main, le haut tourné vers l’image.'}
  else if(ph==='annonce'){t=m.rt;s=(role?ROLE[role]:m.rs)+' Tiens ton téléphone bien à plat : départ dans '+sec+' s.'}
  else if(ph==='jeu'){if(m.rg==='tour'){t=pil?'À toi de piloter !':'Guide '+(nomPil||'le pilote')+' à la voix';s=pil?'Toi seul fais pencher le plateau. Écoute les autres !':'Ton téléphone se repose. Dis au pilote où aller !'}
    else if(role){t=role==='g'?'Gauche ↔ droite':'Avant ↕ arrière';s=ROLE[role]}else{t=m.rt;s=m.rs}}
  else if(ph==='reussi'){t=m.pl>=m.np?'Dans la coupelle !':'Plateau réussi !';s=m.bo?'Sans une seule chute : une bille de plus en réserve !':m.pl<m.np?'Le plateau se retourne…':''}
  else if(ph==='fin'){const g=String(m.res).startsWith('gagne');t=g?'Gagné !':'Perdu…';s=(m.gage?(m.fa===moi.id?'Gage pour toi : ':'Gage : ')+m.gage+' ':g?'Équipe parfaite, aucun gage ! ':'')+'Nouvelle partie dans '+sec+' s.'}
  if(maint()>annT)$('titre').textContent=t;$('sous').textContent=s}

/* ---------- boucle : petite bille du niveau, pavé tactile, envois ---------- */
function boucle(){const t=maint();
  if(doigt){x=padX;y=padY;envoieDirect()}else if(t-tO>700&&t-tM>700){x=y=0;envoieDirect()}
  let bx=role==='a'?0:x,by=role==='g'?0:y;const l=Math.hypot(bx,by);if(l>1){bx/=l;by/=l}$('bulle').style.transform='translate('+(bx*158).toFixed(1)+'%,'+(-by*158).toFixed(1)+'%)';
  envoieRelais(false);
  if(direct&&t-vuDirect>3500){essais=0;lanceDirect()}
  /* liaison directe abandonnée (écran relancé, réseau changé) : tant que l'écran répond par le relais, on retente de temps en temps */
  if(!direct&&ok&&essais>=5&&t-derEssai>20000&&t-vu<3000){essais=4;lanceDirect()}
  if(ok&&vu&&t-vu>6000)majEtat('L’écran ne répond plus… vérifie qu’il est allumé.');requestAnimationFrame(boucle)}
peint();requestAnimationFrame(boucle);
window.__manette={moi,get phase(){return phase},get direct(){return direct},get rtt(){return rtt},get xy(){return[x,y]},get zero(){return[ox,oy]},get etat(){return E},
  set pad(v){if(!doigt)modeDoigt(true);padX=v[0];padY=v[1]},faux(beta,gamma){orient({beta,gamma})}};
}
