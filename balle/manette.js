/* La balle magique, sur le téléphone : la main qui reçoit la balle.
   La balle tombe dans le téléphone (il vibre) ; elle y roule pour de vrai, selon la façon dont on le tient. On la relance d'un coup de doigt
   vers le haut, ou d'un vrai geste du bras : elle sort par une des portes du haut, une par écran, et reparaît sur cet écran.
   Le téléphone calcule la balle tant qu'il la tient (poste.js) ; l'écran qui mène lui dit quand elle arrive et où elle va ensuite. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},{clamp,TEINTES}=BALLE;
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,reel=()=>performance.now()/1000;
const NOMS=['Rebond','Pirouette','Looping','Ricochet','Zigzag','Boomerang','Trampoline','Yoyo','Flipper','Toupie','Comète','Ressort'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
$('nom').value=moi.n;
const cs=$('couleurs');COULEURS.forEach(([n,hx],i)=>{const b=document.createElement('button');b.style.background=hx;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};cs.appendChild(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...cs.children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code affiché à l’écran pour recevoir la balle.';$('go').disabled=true}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id)}
addEventListener('contextmenu',e=>e.preventDefault());
const etat=t=>{$('etat').textContent=t};

/* ---------- relier un écran de plus : ce téléphone joue déjà ailleurs, et vient de scanner le QR code d'un autre écran ---------- */
let ancienne=null;try{ancienne=JSON.parse(ls('ba_salle'))}catch(e){}
const formulaire=v=>{for(const i of['intro','nom','couleurs','go'])$(i).style.display=v?'':'none'};
if(code&&ancienne&&/^[A-Z]{4}$/.test(ancienne.c||'')&&ancienne.c!==code&&typeof ancienne.u==='string'&&Date.now()-ancienne.t<30*60e3){$('lie').classList.add('on');$('l_code').textContent=ancienne.c;formulaire(false);
  $('l_non').onclick=()=>{$('lie').classList.remove('on');formulaire(true)};
  $('l_oui').onclick=()=>{$('l_oui').disabled=true;$('pascode').textContent='Liaison de l’écran…';const t=JSON.stringify({id:moi.id,lie:ancienne.c});
    for(const url of listeRelais())brancheRelais(url,[],()=>{},(e,c)=>{if(e==='ok')for(const d of[0,500,1100])setTimeout(()=>{try{c.publish(SUJET+code+'/j/'+moi.id,t,{qos:0})}catch(x){}},d)});
    setTimeout(()=>{const u=new URL(ancienne.u,location.href);location.replace(u.href);if(u.pathname+u.search===location.pathname+location.search)location.reload()},2800)}}

/* ---------- la main ---------- */
let P=null,client=null,ok=false,vu=0,der=0,nEv=Math.floor(Date.now()/1000)%1e7*100,vuOrd=0,V=null,boumF=0,recues=0,lancees=0,aideF=0;const file=[],mesures=[];
function geste(ev){file.push([++nEv,ev]);if(file.length>14)file.shift();envoie(true)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
$('go').onclick=async()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);SONS.demarre();montre('jeu');
  P=POSTE.cree({canvas:$('gl'),id:moi.id,genre:'t',vue:'mur',sz:'tel',dit:geste,garde:new URLSearchParams(location.search).has('garde'),net:new URLSearchParams(location.search).has('net'),
    surArrivee(){recues++;aideF=reel()+(recues<=2?7:0);P.vibre([40,40,90])},surDepart(b,s){if(s.genre==='porte')lancees++;aideF=0},surBoum(){boumF=reel()+6;$('boum').classList.add('on')},surImage:dessus});
  if(!P){$('m_ti').textContent='Ce téléphone ne sait pas dessiner la balle.';return}
  window.TEL={P,moi,get V(){return V},get ok(){return ok},file};
  await P.capteurs();eveil();P.demarre();$('m_ti').textContent='Bienvenue, '+moi.n+' !';$('m_tx').textContent='On cherche la balle…';connecte(pref,0)};
document.addEventListener('visibilitychange',()=>{if(!P)return;if(document.visibilityState==='visible'){eveil();envoie(true)}else{P.rend();envoie(true)}});
addEventListener('pagehide',()=>{if(P){P.rend();envoie(true)}});
$('b_patate').onclick=()=>{geste({k:'patate'});$('b_patate').hidden=true;P.vibre(20)};

/* ---------- relais ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  /* relais branché mais l'écran ne répond pas dessus : on essaie le suivant */
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok||!P)return;const t=reel();if(!force&&t-der<(file.length?.3:P.regle?1.4:.5))return;der=t;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,t:+t.toFixed(3),a:vuOrd,x:file,h:P.tient()}),{qos:0})}
setInterval(()=>envoie(false),150);
function horloge(m){if(typeof m.T!=='number'||typeof m.te!=='number'||!m.te)return;const t=reel(),rtt=t-m.te-(m.dl||0);if(rtt<0||rtt>3)return;mesures.push([rtt,m.T-(t-rtt/2),t]);while(mesures.length>12||(mesures.length>1&&t-mesures[0][2]>90))mesures.shift();
  let b=mesures[0];for(const x of mesures)if(x[0]<b[0])b=x;P.dT=b[1];P.regle=true}
function recoit(m){if(!m||!P)return;if(m.plein){$('m_ti').textContent='Toutes les mains sont prises';$('m_tx').textContent='Douze téléphones au plus. Tu entreras dès qu’une place se libère.';return}
  const t=reel();if(!vu)ls('ba_salle',JSON.stringify({c:code,u:location.href,t:Date.now()}));vu=t;etat('');horloge(m);
  if(typeof m.a==='number')for(let i=file.length-1;i>=0;i--)if(file[i][0]<=m.a)file.splice(i,1);
  if(Array.isArray(m.o)){let neuf=false;for(const o of m.o){if(!Array.isArray(o)||!(o[0]>vuOrd))continue;vuOrd=o[0];neuf=true;P.ordre(o[1])}if(neuf)envoie(true)}
  if(m.v){V=m.v;P.regard(V);if(V.co!==undefined&&V.co!==moi.c&&COULEURS[V.co]){moi.c=V.co;peint()}portes()}}

/* ---------- ce qu'on lit par-dessus la balle ---------- */
let portesDe='';
function portes(){const k=JSON.stringify(P.portes.map(p=>[p.id,p.n,p.k]))+P.B.L;if(k===portesDe)return;portesDe=k;const e=$('portes');e.textContent='';
  for(const p of P.portes){const s=document.createElement('span');s.textContent=p.n;s.style.left=((p.x0+p.x1)/2/P.B.L*100)+'%';s.style.setProperty('--k',TEINTES[p.k%TEINTES.length][1]);e.append(s)}}
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
function ou(v,id){const e=(v.portes||[]).find(p=>p[0]===id);if(e)return['sur ',e[1],TEINTES[e[2]%TEINTES.length][1]];const j=(v.jo||[]).find(p=>p[0]===id);return j?['chez ',j[1],COULEURS[j[2]%COULEURS.length][1]]:['',' en l’air','#fff']}
let dessusT=0;
function dessus(){const t=reel();if(t-dessusT<.12)return;dessusT=t;const v=V,ici=P.B.balles.length>0,vient=P.attente.length>0;
  if(boumF&&t>boumF){boumF=0;$('boum').classList.remove('on')}
  $('portes').style.opacity=ici?1:.25;
  let ti='',tx='',chaud=false,aide='';
  if(!v){ti='Bienvenue, '+moi.n+' !';tx=t-(vu||0)>3?'On cherche la balle…':''}
  else{const patate=v.ph==='jeu',b=(v.ba||[])[0],nb=(v.ba||[]).length;
    if(ici){if(patate){aide='Vite, relance-la !';chaud=true}else if(t<aideF||(lancees<1&&recues>0))aide='Elle est à toi ! Lance-la d’un coup de doigt vers le haut, vers l’écran de ton choix.'}
    else if(vient){ti='Elle arrive !'}
    else if(v.ph==='intro'){ti='Patate chaude !';tx='Elle explose chez celui qui la garde trop longtemps. Prépare-toi à la relancer vite.'}
    else if(v.ph==='boum'){ti='BOUM !';tx='Regarde l’écran : il y a un gage.'}
    else if(v.ph==='bilan'){ti='Partie finie';tx='Les résultats sont à l’écran.'}
    else if(v.dep){ti='Patate chaude dans '+v.dep+' s';tx='Garde ton téléphone en main !'}
    else if(b){const o=ou(v,b[3]);ti=patate?'Elle chauffe…':'Tiens-toi prêt, '+moi.n+' !';tx=(nb>1?'Une balle est ':'La balle est ')+esc(o[0])+'<b style="--k:'+o[2]+'">'+esc(o[1])+'</b>. Elle peut tomber chez toi à tout moment.'}
    else{ti='Tiens-toi prêt, '+moi.n+' !';tx='La balle arrive.'}
    const pt=v.pt,moiSc=pt?(new Map(pt.sc)).get(moi.id)||0:0;$('p_tx').style.opacity=ici?0:1;$('p_tx').textContent=pt?'Manche '+Math.max(1,pt.m)+' sur '+pt.n+(moiSc?' · '+'💥'.repeat(moiSc):''):(v.nT>1?v.nT+' mains tendues':'');
    $('b_patate').hidden=!(v.ph==='attente'&&!v.dep&&v.nT>=2&&!ici)}
  const M=$('msg');M.style.opacity=ici&&!ti?0:1;M.classList.toggle('chaud',chaud);if($('m_ti').textContent!==ti)$('m_ti').textContent=ti;if($('m_tx').dataset.t!==tx){$('m_tx').dataset.t=tx;$('m_tx').innerHTML=tx}
  const A=$('aide');A.classList.toggle('on',!!aide);if(aide&&A.textContent!==aide)A.textContent=aide;
  if(vu&&t-vu>6)etat('L’écran ne répond plus…')}
}
