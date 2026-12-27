/* Le juke-box sur le téléphone : chercher une chanson, l'ajouter, mettre un cœur, demander à passer. Aucun compte, aucune installation :
   c'est l'écran du juke-box qui interroge Spotify et renvoie les résultats. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000;
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e},vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
let S=null,L={v:0,l:[]},vu=0,dedans=false;
let coeurs=new Set();try{const o=JSON.parse(ls('jb_coeurs')||'{}');if(o.code===code)coeurs=new Set(o.k)}catch(e){}const gardeC=()=>ls('jb_coeurs',JSON.stringify({code,k:[...coeurs].slice(-200)}));
let tDit=0;const dit=(t,d=4.5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};
const pochette=m=>'https://i.scdn.co/image/'+String(m).replace(/^ab67616d0000(4851|b273)/,'ab67616d00001e02'),duree=s=>Math.floor(s/60)+' min '+String(s%60).padStart(2,'0');

/* ---------- accueil ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,k],i)=>{const b=el('button');b.style.background=k;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
const peint=()=>{[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c));$('disque').style.setProperty('--c',COULEURS[moi.c][1]);const d=$('disque').lastElementChild,n=$('nom').value.trim()||'Toi';d.textContent=n;d.style.fontSize=Math.min(14,126/n.length)+'px'};$('nom').oninput=peint;peint();
if(!code){$('pascode').textContent='Scanne le QR code du juke-box pour entrer.';$('go').disabled=true}
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();return $('pascode').textContent='Écris ton prénom : il s’affichera à côté de tes chansons.'}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);APPLIS.entree();dedans=true;$('accueil').classList.remove('on');$('salle').classList.add('on');scrollTo(0,0);connecte(pref,0);eveil()};

/* ---------- relais ---------- */
let client=null,ok=false;const attente=new Map();
function connecte(i,essai){const R=listeRelais(),url=R[i%R.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/l',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(t.endsWith('/e')){S=m;S.recu=now();vu=now();suit()}else if(t.endsWith('/l')){if(Array.isArray(m.l)){L=m;vu=now();listes()}}else{const a=attente.get(m.k);if(a){attente.delete(m.k);a.fin(m)}}},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<R.length*4)connecte(i+1,essai+1)},8000)}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,...m}),{qos:0})},coucou=()=>{if(dedans)publie('/j/',{})};
/* une demande est répétée jusqu'à la réponse de l'écran */
function demande(m,s=16){if(m.t==='cherche'&&!m.y)for(const[k,a]of attente)if(a.m.t==='cherche'&&!a.m.y){attente.delete(k);a.fin({err:'annule'})} /* on a continué à taper */
  return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},fin,t:now(),e:now()+s});publie('/a/',{...m,k})})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e){attente.delete(k);a.fin({err:'muet'})}else if(now()-a.t>2.5){a.t=now();publie('/a/',a.m)}}if(dedans&&(!vu||now()-vu>8)){$('eQuoi').textContent=vu?'Le juke-box ne répond plus…':'Connexion…';if(!vu)$('eTitre').textContent='On cherche le juke-box'}avance()},500);
setInterval(coucou,4000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou();eveil()}});
async function eveil(){try{if('wakeLock'in navigator&&dedans)await navigator.wakeLock.request('screen')}catch(e){}}

/* ---------- chercher et ajouter ---------- */
const ERR={jeu:'Pendant le jeu, on ne passe pas de chanson !',muet:'Le juke-box n’a pas répondu. Réessaie.',spotify:'Spotify ne répond pas pour l’instant. Réessaie dans un moment.',vite:'Tout le monde cherche en même temps ! Réessaie dans quelques secondes.',jouee:'Elle est déjà passée ce soir. Laisse-lui le temps de revenir !',long:'Cette piste est trop longue : douze minutes au plus.',cru:'Les paroles explicites sont refusées ce soir.',plein:'La liste est pleine. Reviens après quelques chansons.',inconnue:'Cette chanson est introuvable. Cherche-la à nouveau.',sien:'C’est ta chanson : ton cœur ne compte pas !'};
const place=x=>L.l.find(f=>f[1]===x.id),aime=k=>coeurs.has(k),bat=(k,v)=>{v?coeurs.add(k):coeurs.delete(k);gardeC();vib(20);return demande({t:'coeur',s:k,o:v?1:0},10)};
const REC=RECHERCHE($('recherche'),{demande,idees:IDEES,vus:'jb_vus',histoire:true,ERR,
  etat(x){const f=place(x);return f?f[5]===moi.id?'mien':'autre':x.e===2?'passee':x.e===1?x.moi?'mien':'la':''},aime:x=>{const f=place(x);return!!f&&aime(f[0])},
  async agit(x,s){const f=place(x);if(s==='autre'){bat(f[0],!aime(f[0]));return}if(s==='mien'){if(!f){dit('Trop tard : c’est elle qui passe !');return}await demande({t:'retire',s:f[0]});x.e=0;x.moi=0;L.l=L.l.filter(g=>g!==f);listes();dit('Retirée de la liste.');return}
    const r=await demande({t:'ajoute',i:x.id});if(r.ok){x.e=x.moi=1;vib(50);dit(r.rang<=1?'Ajoutée ! C’est la prochaine.':'Ajoutée ! Elle passe dans '+r.rang+' chansons.');return true}
    if(r.err==='double'){x.e=1;dit(r.par===moi.n?'Tu l’as déjà proposée.':'Déjà proposée par '+r.par+' : ton cœur la fait remonter !');return}if(r.err==='jouee')x.e=2;
    dit(r.err==='trop'?r.max>1?'Tu as déjà '+r.max+' chansons en attente. Attends que l’une passe, ou retires-en une.':'Tu as déjà une chanson en attente. Attends qu’elle passe, ou retire-la.':ERR[r.err]||ERR.muet,6)}});
$('chercher').onclick=()=>REC.ouvre();

/* ---------- la chanson en cours ---------- */
let envols=0;$('aime').onclick=()=>{const c=S&&S.c;if(!c)return;vib(20);if(c.k&&c.id!==moi.id&&!coeurs.has(c.k)){coeurs.add(c.k);gardeC();demande({t:'coeur',s:c.k,o:1});suit()}else envols++};
setInterval(()=>{if(envols){demande({t:'envol',n:Math.min(4,envols)},3);envols=0}},700);
$('passe').onclick=async()=>{$('passe').disabled=true;const r=await demande({t:'passe'},8);$('passe').disabled=false;vib(20);if(r.z)dit('Zappée ! Au suivant.');else if(r.v)dit('Ta voix compte ! Encore '+(r.b-r.n)+' et on change.');else if(r.err==='tot')dit('Laisse-lui au moins quelques secondes !');else if(r.err&&r.err!=='non')dit(ERR[r.err]||ERR.muet)};
$('relance').onclick=async()=>{$('relance').disabled=true;await demande({t:'relance'},8);setTimeout(()=>$('relance').disabled=false,2500)};
function avance(){const c=S&&S.c;$('jauge').hidden=!c||!c.d;if(c&&c.d)$('jauge').firstElementChild.style.width=Math.min(100,(c.p+(S.ph==='pause'?0:now()-S.recu))/c.d*100)+'%'}
function suit(){if(!dedans||!S)return;const c=S.c,ph=S.ph,mien=c&&c.id===moi.id;let q,t,a;
  if(c)[q,t,a]=[ph==='pause'?'En pause':ph==='autre'?'En ce moment sur Spotify':mien?'C’est ta chanson !':c.id==='*'?'En ce moment':'Proposée par '+c.n,c.ti,c.ar];
  else if(ph==='jeu')[q,t,a]=['Place au jeu !',S.j&&S.j.a||'Un jeu a pris la musique','Le juke-box reprend juste après. Tu peux déjà préparer la suite.'];
  else if(ph==='depart')[q,t,a]=S.jo?['C’est parti',S.t?'La musique démarre dans '+S.t+' s':'La musique arrive…',S.pn==='aucun'?'Il faut ouvrir l’application Spotify de l’hôte.':'']:['La playlist se remplit','Ajoute tes chansons',''];
  else if(ph==='connexion')[q,t,a]=['Encore un instant','Le juke-box n’est pas encore relié à Spotify',''];else[q,t,a]=['Le juke-box t’attend','Choisis la première chanson',''];
  $('eQuoi').textContent=q;$('eTitre').textContent=t;$('eArt').textContent=a;const src=c&&c.mi?pochette(c.mi):'';$('eImg').hidden=!src;if(src&&$('eImg').getAttribute('src')!==src)$('eImg').src=src;
  $('gestes').hidden=!c||ph==='pause';$('relancer').hidden=ph!=='pause';const co=c?c.co:0,ai=c&&coeurs.has(c.k);$('aime').textContent='❤️ '+(ai||mien?co||'Bravo !':'J’aime'+(co?' · '+co:''));$('aime').setAttribute('aria-pressed',String(!!ai));
  $('passe').hidden=!S.vp||ph!=='joue'&&ph!=='autre';const pa=S.pa||[0,2,[]],oui=pa[2].includes(moi.id);$('passe').textContent=mien?'Passer ma chanson':(oui?'Voté':'Zapper')+(pa[0]?' · '+pa[0]+'/'+pa[1]:'');$('passe').setAttribute('aria-pressed',String(oui));
  /* quelqu'un vient de lancer le vote : les autres l'apprennent sans regarder le mur */
  if(pa[0]&&!voix&&!oui&&!mien&&!$('passe').hidden&&!REC.ouverte)dit('On zappe cette chanson ? Il faut '+pa[1]+' voix.');voix=pa[0];
  $('lien').hidden=!S.url;if(S.url)$('lien').href=S.url;const k=S.ap?S.ap.id:'';if(k!==kAp){kAp=k;listes()}avance()}
let voix=0,kAp='';
/* ---------- la liste ---------- */
function ligne(f,i){const[k,,ti,ar,mi,pid,pn,pc,co]=f,mien=pid===moi.id,d=el('div','titre'),im=el('img'),t=el('span','',ti),s=el('small');im.src=pochette(mi);im.alt='';im.loading='lazy';const p=el('i');p.style.background=(COULEURS[pc]||COULEURS[0])[1];
  if(mien)s.textContent=(i?'Passe dans '+(i+1)+' chansons':'C’est la prochaine !')+(co?' · ❤️ '+co:'');else s.append(p,pn+' · '+ar);t.append(s);d.append(im,t);
  if(mien){const b=el('button','','Retirer');b.onclick=async()=>{b.disabled=true;await demande({t:'retire',s:k});b.disabled=false};d.append(b)}
  else{const o=coeurs.has(k),b=el('button','c','❤️ '+(co||''));b.setAttribute('aria-pressed',String(o));b.setAttribute('aria-label',(o?'Enlever mon cœur de ':'Mettre un cœur à ')+ti);b.onclick=()=>{const v=!aime(k);bat(k,v);b.setAttribute('aria-pressed',String(v))};d.append(b)}return d}
/* la suite de la playlist de l'hôte, quand aucun invité ne passe avant */
function ligneAp(a){const d=el('div','titre'),im=el('img'),t=el('span','',a.ti);im.src=pochette(a.mi);im.alt='';t.append(el('small','',a.ar));d.append(im,t,el('em','','Juste après'));return d}
function listes(){if(!dedans)return;const A=L.l.map((f,i)=>[f,i]),M=A.filter(([f])=>f[5]===moi.id);$('miennes').hidden=!M.length;$('mes').replaceChildren(...M.map(x=>ligne(...x)));
  const O=A.filter(([f])=>f[5]!==moi.id);const ap=S&&S.c&&S.ap;$('file').replaceChildren(...ap?[ligneAp(ap)]:[],...O.length?O.map(x=>ligne(...x)):[el('p','petit',M.length?'Pour l’instant, il n’y a que tes chansons.':ap?'Aucune chanson d’invité pour l’instant : ajoute la tienne !':'Rien pour l’instant : à toi de lancer la soirée !')]);REC.maj()}
window.__manette={moi,get S(){return S},get L(){return L},REC,get resus(){return REC.resus}};
}
