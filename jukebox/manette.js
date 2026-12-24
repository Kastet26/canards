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
function demande(m,s=16){return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},fin,t:now(),e:now()+s});publie('/a/',{...m,k})})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e){attente.delete(k);a.fin({err:'muet'})}else if(now()-a.t>2.5){a.t=now();publie('/a/',a.m)}}if(dedans&&(!vu||now()-vu>8)){$('eQuoi').textContent=vu?'Le juke-box ne répond plus…':'Connexion…';if(!vu)$('eTitre').textContent='On cherche le juke-box'}avance()},500);
setInterval(coucou,4000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou();eveil()}});
async function eveil(){try{if('wakeLock'in navigator&&dedans)await navigator.wakeLock.request('screen')}catch(e){}}

/* ---------- chercher et ajouter ---------- */
const ERR={jeu:'Pendant le jeu, on ne passe pas de chanson !',muet:'Le juke-box n’a pas répondu. Réessaie.',spotify:'Spotify ne répond pas pour l’instant. Réessaie dans un moment.',vite:'Tout le monde cherche en même temps ! Réessaie dans quelques secondes.',jouee:'Elle est déjà passée ce soir. Laisse-lui le temps de revenir !',long:'Cette piste est trop longue : douze minutes au plus.',cru:'Les paroles explicites sont refusées ce soir.',plein:'La liste est pleine. Reviens après quelques chansons.',inconnue:'Cette chanson est introuvable. Cherche-la à nouveau.',sien:'C’est ta chanson : ton cœur ne compte pas !'};
let nCh=0,tCh=0,derQ='',resus=[];
async function cherche(q,essai=0){q=q.trim();clearTimeout(tCh);if(q.length<2){nCh++;derQ='';resus=[];$('resultats').replaceChildren();$('idees').hidden=false;return}if(q===derQ&&!essai&&resus.length)return;derQ=q;const n=++nCh;$('idees').hidden=true;if(!resus.length)$('resultats').replaceChildren(el('p','petit','Recherche…'));
  const r=await demande({t:'cherche',q});if(n!==nCh)return;if(r.err==='vite'&&essai<3){tCh=setTimeout(()=>cherche(q,essai+1),2500);return}
  if(r.err){resus=[];return $('resultats').replaceChildren(el('p','petit',ERR[r.err]||ERR.muet))}resus=r.res||[];if(!resus.length)return $('resultats').replaceChildren(el('p','petit','Rien trouvé. Essaie avec le titre et l’artiste.'));resultats()}
function resultats(){if(!resus.length)return;$('resultats').replaceChildren(...resus.map(x=>{const d=el('div','titre'),i=el('img'),t=el('span','',x.ti);i.src=pochette(x.mi);i.alt='';t.append(el('small','',x.ar+' · '+duree(x.d)));d.append(i,t);const f=L.l.find(f=>f[1]===x.id),mien=f&&f[5]===moi.id;
  if(f||x.e===1)d.append(el('em','',mien?'Ajoutée !':'Déjà dans la liste'));else if(x.e===2)d.append(el('em','','Déjà passée'));else{const b=el('button','plus','Ajouter');b.setAttribute('aria-label','Ajouter '+x.ti);b.onclick=()=>ajoute(x,b);d.append(b)}return d}))}
async function ajoute(x,b){b.disabled=true;b.textContent='…';const r=await demande({t:'ajoute',i:x.id});b.disabled=false;b.textContent='Ajouter';
  if(r.ok){x.e=1;vib(50);dit(r.rang<=1?'Ajoutée ! C’est la prochaine.':'Ajoutée ! Elle passe dans '+r.rang+' chansons.');resultats()}
  else if(r.err==='double'){x.e=1;dit(r.par===moi.n?'Tu l’as déjà proposée.':'Déjà proposée par '+r.par+' : ton cœur la fait remonter !');resultats()}
  else if(r.err==='trop')dit(r.max>1?'Tu as déjà '+r.max+' chansons en attente. Attends que l’une passe, ou retires-en une.':'Tu as déjà une chanson en attente. Attends qu’elle passe, ou retire-la.',6);else dit(ERR[r.err]||ERR.muet,6)}
$('form').onsubmit=e=>{e.preventDefault();$('q').blur();cherche($('q').value)};
$('q').oninput=()=>{clearTimeout(tCh);const q=$('q').value;tCh=setTimeout(()=>cherche(q),q.trim().length<3?1200:650)};
[...IDEES].sort(()=>Math.random()-.5).slice(0,7).forEach(t=>{const b=el('button','',t);b.onclick=()=>{$('q').value=t;cherche(t)};$('idees').append(b)});

/* ---------- la chanson en cours ---------- */
let envols=0;$('aime').onclick=()=>{const c=S&&S.c;if(!c)return;vib(20);if(c.k&&c.id!==moi.id&&!coeurs.has(c.k)){coeurs.add(c.k);gardeC();demande({t:'coeur',s:c.k,o:1});suit()}else envols++};
setInterval(()=>{if(envols){demande({t:'envol',n:Math.min(4,envols)},3);envols=0}},700);
$('passe').onclick=async()=>{$('passe').disabled=true;const r=await demande({t:'passe'},8);$('passe').disabled=false;if(r.err==='tot')dit('Laisse-lui au moins quelques secondes !');else if(r.err&&r.err!=='non')dit(ERR[r.err]||ERR.muet)};
$('relance').onclick=async()=>{$('relance').disabled=true;await demande({t:'relance'},8);setTimeout(()=>$('relance').disabled=false,2500)};
function avance(){const c=S&&S.c;$('jauge').hidden=!c||!c.d;if(c&&c.d)$('jauge').firstElementChild.style.width=Math.min(100,(c.p+(S.ph==='pause'?0:now()-S.recu))/c.d*100)+'%'}
function suit(){if(!dedans||!S)return;const c=S.c,ph=S.ph,mien=c&&c.id===moi.id;let q,t,a;
  if(c)[q,t,a]=[ph==='pause'?'En pause':ph==='autre'?'En ce moment sur Spotify':mien?'C’est ta chanson !':c.id==='*'?'En ce moment':'Proposée par '+c.n,c.ti,c.ar];
  else if(ph==='jeu')[q,t,a]=['Place au jeu !',S.j&&S.j.a||'Un jeu a pris la musique','Le juke-box reprend juste après. Tu peux déjà préparer la suite.'];
  else if(ph==='depart')[q,t,a]=S.jo?['C’est parti',S.t?'La musique démarre dans '+S.t+' s':'La musique arrive…',S.pn==='aucun'?'Il faut ouvrir l’application Spotify de l’hôte.':'']:['La playlist se remplit','Ajoute tes chansons',''];
  else if(ph==='connexion')[q,t,a]=['Encore un instant','Le juke-box n’est pas encore relié à Spotify',''];else[q,t,a]=['Le juke-box t’attend','Choisis la première chanson',''];
  $('eQuoi').textContent=q;$('eTitre').textContent=t;$('eArt').textContent=a;const src=c&&c.mi?pochette(c.mi):'';$('eImg').hidden=!src;if(src&&$('eImg').getAttribute('src')!==src)$('eImg').src=src;
  $('gestes').hidden=!c||ph==='pause';$('relancer').hidden=ph!=='pause';const co=c?c.co:0,ai=c&&coeurs.has(c.k);$('aime').textContent='❤️ '+(ai||mien?co||'Bravo !':'J’aime'+(co?' · '+co:''));$('aime').setAttribute('aria-pressed',String(!!ai));
  $('passe').hidden=!S.vp||ph!=='joue';const pa=S.pa||[0,2,[]],oui=pa[2].includes(moi.id);$('passe').textContent=mien?'Passer ma chanson':pa[0]?'On passe ? '+pa[0]+' / '+pa[1]:'On passe ?';$('passe').setAttribute('aria-pressed',String(oui));
  $('lien').hidden=!S.url;if(S.url)$('lien').href=S.url;avance()}
/* ---------- la liste ---------- */
function ligne(f,i){const[k,,ti,ar,mi,pid,pn,pc,co]=f,mien=pid===moi.id,d=el('div','titre'),im=el('img'),t=el('span','',ti),s=el('small');im.src=pochette(mi);im.alt='';im.loading='lazy';const p=el('i');p.style.background=(COULEURS[pc]||COULEURS[0])[1];
  if(mien)s.textContent=(i?'Passe dans '+(i+1)+' chansons':'C’est la prochaine !')+(co?' · ❤️ '+co:'');else s.append(p,pn+' · '+ar);t.append(s);d.append(im,t);
  if(mien){const b=el('button','','Retirer');b.onclick=async()=>{b.disabled=true;await demande({t:'retire',s:k});b.disabled=false};d.append(b)}
  else{const o=coeurs.has(k),b=el('button','c','❤️ '+(co||''));b.setAttribute('aria-pressed',String(o));b.setAttribute('aria-label',(o?'Enlever mon cœur de ':'Mettre un cœur à ')+ti);b.onclick=()=>{const v=!coeurs.has(k);v?coeurs.add(k):coeurs.delete(k);gardeC();vib(20);demande({t:'coeur',s:k,o:v?1:0},10);b.setAttribute('aria-pressed',String(v))};d.append(b)}return d}
function listes(){if(!dedans)return;const A=L.l.map((f,i)=>[f,i]),M=A.filter(([f])=>f[5]===moi.id);$('miennes').hidden=!M.length;$('mes').replaceChildren(...M.map(x=>ligne(...x)));
  const O=A.filter(([f])=>f[5]!==moi.id);$('file').replaceChildren(...O.length?O.map(x=>ligne(...x)):[el('p','petit',M.length?'Pour l’instant, il n’y a que tes chansons.':'Rien pour l’instant : à toi de lancer la soirée !')]);resultats()}
window.__manette={moi,get S(){return S},get L(){return L},get resus(){return resus}};
}
