/* Le téléphone de « Vaisseau en détresse » : un poste du vaisseau, ses commandes, et l'ordre à crier aux autres.
   Tout ce qui s'affiche vient de l'écran ; le téléphone renvoie les gestes, numérotés, et les répète jusqu'à ce que l'écran confirme.
   Les commandes réagissent tout de suite sous le doigt, sans attendre la réponse. Aucune installation, aucun compte. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,PO=VAISSEAU.POSTES;
const NOMS=['Comète','Nova','Pulsar','Orion','Cosmos','Fusée','Galaxie','Saturne','Luna','Véga','Sirius','Astro'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,h],i)=>{const b=document.createElement('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour embarquer.';$('go').disabled=true}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);$(id).scrollTop=0}
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- mouvements : secouer, ne plus bouger, retourner le téléphone ---------- */
let capteur=false,gx=0,gy=0,gz=0,g0=false,sm=0,derT=0,amp=0,pic=0,signeHaut=0;
const IOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function mouvement(e){const a=e.accelerationIncludingGravity,l=e.acceleration;if(!a||a.x==null)return;capteur=true;const t=reel(),dt=clamp(derT?t-derT:.016,.001,.1);derT=t;if(!g0){gx=a.x;gy=a.y;gz=a.z;g0=true}
  const k=1-Math.exp(-dt/.4);gx+=(a.x-gx)*k;gy+=(a.y-gy)*k;gz+=(a.z-gz)*k;const d=l&&l.x!=null?Math.hypot(l.x,l.y,l.z):Math.hypot(a.x-gx,a.y-gy,a.z-gz);sm+=(d-sm)*(1-Math.exp(-dt/.09));pic=Math.max(pic,clamp(sm/12,0,1))}
/* écran vers le sol ? Le sens de la pesanteur n'est pas le même sur iPhone et Android : on le note quand un doigt touche l'écran (il est alors face au joueur). */
const retourne=()=>capteur&&gz*(signeHaut||(IOS?-1:1))<-5.5?1:0;
addEventListener('pointerdown',()=>{if(capteur&&Math.abs(gz)>4.5)signeHaut=Math.sign(gz)},true);
async function autorise(){try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}addEventListener('devicemotion',mouvement)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);await autorise();eveil();montre('attente');connecte(pref,0)};
$('pret').onclick=()=>{geste('P',1);$('pret').hidden=true};

/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,na=Math.floor(Date.now()/1000)%1e8*100,file=[];
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  /* relais branché mais l'écran ne répond pas dessus : on essaie le suivant */
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel(),vif=S&&(S.ph==='al'||S.ph==='saut');if(!force&&t-der<(vif?.15:file.length?.4:1))return;der=t;
  if(capteur){amp=pic;pic=clamp(sm/12,0,1)}else amp=0;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,a:+amp.toFixed(2),f:retourne(),cap:capteur?1:0,x:file}),{qos:0})}
/* un geste : numéro, version du poste, quoi, valeur */
function geste(a,b){file.push([++na,S&&S.pv||0,a,b]);if(file.length>14)file.shift();envoie(true)}
const etat=t=>{$('etat').textContent=t};

/* ---------- ce que dit l'écran ---------- */
let S=null,fbVu=-1,tMsg=0,pvVu=-1,poVu=-1,ordreK=0,oFin=0,oDur=1,flash=0,cleAl='',alFin=0;const loc=new Map();
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');
  if(m.ack)file=file.filter(f=>f[0]>m.ack);
  if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}
  S=m;if(fbVu<0)fbVu=m.fb|0;else if(m.fb>fbVu){fbVu=m.fb;retour(m.ft)}
  if(m.ph==='brief'||m.ph==='jeu'){montre('jeu');poste(m);
    if(m.ph==='brief'){ordreK=0;$('ordre').className='vide';$('o_tit').textContent='Secteur '+m.n+' · '+m.sec;$('o_txt').textContent='Repère tes commandes. Les ordres arrivent dans '+Math.max(1,Math.ceil(m.r))+' s.';$('pan').classList.add('pret')}
    else{$('pan').classList.remove('pret');ordre(m.o,t);$('chauffe').classList.toggle('on',m.bl>0)}}
  else if(m.ph==='al'){montre('al');alerte(m.al,t)}
  else if(m.ph==='saut'){montre('al');saut(m)}
  else{if(cleAl){cleAl='';lache()}montre('attente');$('a_titre').textContent=m.ti||'';$('a_texte').textContent=m.tx||'';const lobby=m.np!==undefined&&m.ph==='att';$('pret').hidden=!(lobby&&m.np>1&&!m.pr);$('a_petit').textContent=lobby?(m.np>1?(m.pr?'Prêt ! '+m.npr+' sur '+m.np+' ont validé.':(AU_MUR?'Installez-vous face à l’écran.':'Installez-vous autour de l’image.')+' Quand tout le monde est là, touchez « Prêt ».'):'Seul, tu peux t’entraîner. À plusieurs, c’est le chaos !'):''}
  if(m.ph!=='al'&&m.ph!=='saut'&&cleAl){cleAl='';lache()}}
function message(t,bien){const e=$('msg');e.textContent=t;e.className='on'+(bien?' bien':'');clearTimeout(tMsg);tMsg=setTimeout(()=>e.className='',1500)}
function retour(t){if(t==='ok'){flash=reel()+1.1;$('ordre').className='ok';$('o_tit').textContent='Exécuté !';vib(50)}
  else if(t==='rate'){flash=reel()+1.6;$('ordre').className='rate';$('o_tit').textContent='Trop tard ! La coque encaisse';vib([180,70,180])}
  else if(t==='fait'){message('Bien joué !',true);vib(30)}else if(t==='chauffe'){vib([90,50,90,50,90])}else if(t==='pris'){message('Repéré !');vib([300,80,300])}else if(t==='grille'){message('Écran grillé !');vib([300,80,300])}}

/* l'ordre à crier, et son compte à rebours */
function ordre(o,t){const e=$('ordre');
  if(!o){ordreK=0;if(t>flash){e.className='vide';$('o_tit').textContent='Ordre à crier';$('o_txt').textContent='Écoute les autres…'}return}
  if(o.k!==ordreK){ordreK=o.k;oFin=t+o.r;oDur=o.d;flash=0;e.className='';$('o_tit').textContent='Ordre à crier';const x=$('o_txt');x.textContent=o.x;x.classList.toggle('long',o.x.length>34);vib(40)}
  else if(Math.abs(t+o.r-oFin)>.6)oFin=t+o.r}

/* le poste : ses commandes */
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e};
function bouton(x,f){const b=el('button','',x);b.type='button';b.onpointerdown=e=>{e.preventDefault();f(b)};b.onclick=e=>{if(!e.detail)f(b)};return b}
function allume(d,v){const B=d.querySelectorAll('button');B.forEach(b=>b.classList.toggle('on',+b.dataset.v===v))}
function poste(m){const P=PO[m.po]||PO[0];$('j_coque').firstChild.style.transform='scaleX('+m.q/100+')';$('j_coque').firstChild.style.background=m.q>50?'var(--vert)':m.q>25?'var(--ambre)':'var(--rouge)';$('j_saut').firstChild.style.transform='scaleX('+m.s/100+')';
  if(m.pv===pvVu&&m.po===poVu){if(!file.length)for(const f of m.pan)if(f.t!=='b'&&loc.get(f.i)!==f.v){loc.set(f.i,f.v);const d=document.querySelector('[data-c="'+f.i+'"]');if(d)allume(d,f.v)}return}
  pvVu=m.pv;poVu=m.po;loc.clear();$('t_pic').innerHTML='<path d="'+P.pic+'"/>';$('t_poste').textContent=P.nom;$('t_nom').textContent=moi.n;const pan=$('pan');pan.innerHTML='';
  m.pan.forEach((f,i)=>{const d=el('div','cmd '+f.t+(m.pan.length%2&&i===m.pan.length-1?' seul':''));d.dataset.c=f.i;d.appendChild(el('h3','',f.l));const w=el('div','w');d.appendChild(w);loc.set(f.i,f.v);
    const choix=(x,v)=>{const b=bouton(x,()=>{if(loc.get(f.i)===v)return;loc.set(f.i,v);allume(d,v);vib(15);geste(f.i,v)});b.dataset.v=v;w.appendChild(b)};
    if(f.t==='b')w.appendChild(bouton(f.b,b=>{b.classList.add('bas');setTimeout(()=>b.classList.remove('bas'),140);vib(15);geste(f.i,1)}));
    else if(f.t==='i'){if(Math.max(f.m[0].length,f.m[1].length)>=7)d.classList.add('col');choix(f.m[0],1);choix(f.m[1],0)}else if(f.t==='n')for(let v=f.a;v<=f.z;v++)choix(v,v);else f.p.forEach((x,v)=>choix(x,v));
    if(f.t!=='b')allume(d,f.v);pan.appendChild(d)});
  const c=el('div','');c.id='chauffe';c.innerHTML='Poste en surchauffe<span>Trop de gestes au hasard : attends quelques secondes, et écoute les ordres.</span>';pan.appendChild(c)}

/* alertes pour tout l'équipage, et levier du saut */
let appuis=[];function lache(){for(const f of appuis)f();appuis=[]}
function tenu(b,bas,haut){let on=false;const up=()=>{if(!on)return;on=false;b.classList.remove('bas');haut()};b.onpointerdown=e=>{e.preventDefault();if(on)return;on=true;try{b.setPointerCapture(e.pointerId)}catch(_){}b.classList.add('bas');bas()};b.onpointerup=b.onpointercancel=b.onlostpointercapture=up;appuis.push(()=>{on=false})}
function alerte(a,t){const A=$('al'),k=a.t+a.e+(a.e===2?a.ok+''+a.pr:'');alFin=t+a.r;
  if(k!==cleAl){cleAl=k;lache();A.innerHTML='';A.className='ecran centre on';A.onpointerdown=null;const E=x=>A.appendChild(el('div','enorme',x)),Pg=(x,cl)=>{const p=el('p',cl||'',x);A.appendChild(p);return p},Jg=()=>{const j=el('div','jauge');j.appendChild(el('i'));A.appendChild(j)};vib([60,40,60]);
    if(a.e===2){if(a.t==='meteores'){E(a.ok?'Bouclier tenu !':'Le bouclier a cédé')}else if(a.t==='pirates'){E(a.pr?'Repéré !':a.ok?'Ils n’ont rien vu':'Les pirates ont tiré')}else{E(a.pr?'Écran grillé !':'Écran sauvé !');if(a.pr)A.classList.add('grille')}Pg('Les ordres reprennent dans un instant.','petit')}
    else if(a.t==='meteores'){E('Secoue ton téléphone !');Pg('Pluie de météores : tout l’équipage secoue pour faire tourner le bouclier.');Jg();if(!capteur){const b=bouton('Tape vite ici !',()=>{geste('T',1);vib(10)});b.className='rond';A.appendChild(b)}else Pg('Tiens-le bien, et garde de la place autour de toi.','petit')}
    else if(a.t==='pirates'){if(a.e===0){E('Pirates en approche');Pg('','').id='al_r';Pg('Trouve une position confortable, téléphone en main.','petit')}else{E('Ne bouge plus !');Jg();Pg(capteur?'Plus un geste : ton téléphone sent tout.':'Ne touche plus ton écran.','petit');if(!capteur)A.onpointerdown=()=>geste('M',1)}}
    else{if(a.e===0){E('Retourne ton téléphone');Pg('','').id='al_r'}else E('Écran vers le sol !');if(!capteur){const b=el('button','rond rouge','Cache l’écran : garde la main ici');b.type='button';tenu(b,()=>geste('C',1),()=>geste('C',0));A.appendChild(b)}else Pg('Garde-le retourné jusqu’au signal sonore de l’écran.','petit')}}
  majAl(t);const j=A.querySelector('.jauge i');if(j&&a.t==='meteores')j.style.transform='scaleX('+a.j+')'}
/* le compte à rebours de l'annonce défile sur le téléphone, entre deux messages de l'écran */
function majAl(t){const r=$('al_r'),a=S&&S.al;if(!r||!a||S.ph!=='al')return;const n=Math.max(1,Math.ceil(alFin-t));r.textContent=a.t==='pirates'?'Dans '+n+' s : plus un geste, plus un bruit.':'Écran vers le sol avant le passage du feu : dans '+n+' s.'}
function saut(m){const A=$('al');if(cleAl!=='saut'){cleAl='saut';lache();A.innerHTML='';A.className='ecran centre on';A.onpointerdown=null;A.appendChild(el('div','enorme','Saut prêt !'));const b=el('button','rond vert','Garde le doigt ici');b.type='button';tenu(b,()=>{b.textContent='Ne lâche pas !';vib(30);geste('L',1)},()=>{b.textContent='Garde le doigt ici';geste('L',0)});A.appendChild(b);const p=el('p','','');p.id='al_r';A.appendChild(p);vib([60,40,60,40,60])}
  $('al_r').textContent=m.nt+' sur '+m.np+' : tout le monde en même temps !'}
setInterval(()=>{envoie(false);const t=reel();
  if(page==='jeu'&&S&&S.ph==='jeu'){if(ordreK){const k=clamp((oFin-t)/oDur,0,1),b=$('o_barre').firstChild;b.style.transform='scaleX('+k+')';b.style.background=k<.3?'var(--rouge)':k<.6?'var(--ambre)':'var(--vert)';$('ordre').classList.toggle('presse',k<.3&&k>0)}else if(t>flash&&$('ordre').className!=='vide')ordre(null,t)}
  if(page==='al'&&S&&S.ph==='al'){majAl(t);const a=S.al,j=$('al').querySelector('.jauge i');if(j&&a.t==='pirates'){const v=clamp(sm/3,0,1);j.style.transform='scaleX('+v+')';j.style.background=v>.5?'var(--rouge)':'var(--vert)'}}
  if(ok&&vu&&t-vu>6)etat('L’écran ne répond plus… vérifie qu’il est allumé.')},40);
window.__manette={moi,mouvement,geste,get S(){return S},get file(){return file},get capteur(){return capteur}};
}
