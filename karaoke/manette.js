/* Karaoké : la page du téléphone. Choisir une chanson, suivre la file, monter sur scène, encourager et voter. Aucun compte, aucune installation. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000;
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e},vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
let S=null,vu=0,page='accueil',choix=null,mesVotes={},venuDe='',vuTour=0;
const montre=id=>{if(id===page)return;page=id;for(const e of document.querySelectorAll('.page'))e.classList.toggle('on',e.id===id);scrollTo(0,0)};
let tDit=0;const dit=(t,d=5)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};

/* ---------- accueil ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,k],i)=>{const b=el('button');b.type='button';b.style.background=k;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
const peint=()=>[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c));peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();return dit('Écris ton prénom : il s’affichera sur la scène.')}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);montre('salle');connecte(pref,0)};

/* ---------- relais ---------- */
let client=null,ok=false;const attente=new Map();
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(t.endsWith('/e')){S=m;vu=now();modes();suit()}else{const a=attente.get(m.k);if(a){attente.delete(m.k);a.fin(m)}}},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&!ok&&essai<L.length*4)connecte(i+1,essai+1)},8000)}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,...m}),{qos:0})},coucou=()=>publie('/j/',{});
/* une demande est répétée jusqu'à la réponse de l'écran (20 s au plus) */
function demande(m,s=20){return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},fin,t:now(),e:now()+s});publie('/a/',{...m,k})})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e){attente.delete(k);a.fin({err:'muet'})}else if(now()-a.t>2){a.t=now();publie('/a/',a.m)}}if(page!=='accueil'&&(!vu||now()-vu>7)){$('stTitre').textContent=vu?'La scène ne répond plus…':'Connexion…';$('stTexte').textContent=vu?'Vérifie que l’écran est allumé. Ta place dans la file est gardée.':'On cherche la scène.'}},500);
setInterval(coucou,4000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou();eveil()}});
async function eveil(){try{if('wakeLock'in navigator&&page!=='accueil')await navigator.wakeLock.request('screen')}catch(e){}}

/* ---------- chercher une chanson ---------- */
const ERR={muet:'La scène n’a pas répondu. Réessaie.',lien:'Ce lien n’est pas celui d’une vidéo YouTube.',refus:'Cette vidéo refuse d’être lue hors de YouTube. Choisis une autre version.',double:'Cette chanson est déjà dans la file.',trop:'Tu as déjà trois chansons dans la file. Laisse une chance aux autres !',plein:'La file est pleine. Reviens après quelques chansons.',bannie:'Cette version a été écartée par l’hôte. Choisis-en une autre.'};
const videoDe=t=>{const m=/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^\s#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})(?![\w-])/.exec(t||'');return m?m[1]:''};
const imageDe=v=>'https://i.ytimg.com/vi/'+v+'/mqdefault.jpg',karaoke=q=>/karaok/i.test(q)?q:q+' karaoké';
let nCh=0,parLien=false,orig=0;
/* karaoké (musique rejouée, sans la voix) ou version originale (le vrai disque, paroles affichées à côté) */
/* la version originale n'est proposée que si l'hôte l'a activée dans les réglages de l'écran */
function modes(){const og=!!(S&&S.og);$('mode').hidden=!og;if(!og&&orig){orig=0;for(const x of $('mode').children)x.setAttribute('aria-pressed',String(x.dataset.o==='0'));$('modeAide').hidden=true}}
$('mode').onclick=e=>{const b=e.target.closest('button');if(!b)return;orig=+b.dataset.o;for(const x of $('mode').children)x.setAttribute('aria-pressed',String(x===b));$('modeAide').hidden=!orig;const q=$('q').value.trim();if(q&&$('resultats').childElementCount)cherche(q)};

/* l'extrait : le lecteur officiel de YouTube, que l'invité lance lui-même en touchant ▶ (le son ne part jamais tout seul) */
const EXT={p:null,pret:false,api:null,v:'',d:0,
  charge(){return this.api||(this.api=new Promise((ok,ko)=>{if(window.YT&&YT.Player)return ok();window.onYouTubeIframeAPIReady=ok;const s=el('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{this.api=null;s.remove();ko()};document.head.append(s)}))},
  /* b : l'image seule (l'extrait reste facultatif, derrière son bouton) */
  secours(b,sans){$('ecoute').hidden=b;$('fImg').hidden=!b;$('fAide').hidden=b||!!sans;$('extrait').hidden=!b||!!sans},
  async montre(v,d){this.v=v;this.d=d;this.secours(false);try{await this.charge()}catch(e){if(this.v===v){this.secours(true,1);dit('L’extrait ne peut pas s’ouvrir ici. Tu peux quand même choisir la chanson.',5)}return}
    if(this.v!==v)return;if(this.p){if(this.pret)this.p.cueVideoById({videoId:v,startSeconds:d});return}
    this.p=new YT.Player('lecteur',{width:'100%',height:'100%',videoId:v,playerVars:{playsinline:1,rel:0,fs:0,iv_load_policy:3,start:d,origin:location.origin},events:{
      onReady:()=>{this.pret=true;if(!this.v)this.p.stopVideo();else if(this.v!==v)this.p.cueVideoById({videoId:this.v,startSeconds:this.d})},
      /* YouTube refuse de lire cette vidéo hors de son site : autant le savoir avant de monter sur scène */
      onError:e=>{if(this.v&&(e.data===101||e.data===150)&&page==='fiche'){this.stop();choix=null;montre('salle');dit(ERR.refus,7)}}}})},
  stop(){this.v='';if(this.pret)try{this.p.stopVideo()}catch(e){}}};
async function cherche(q){q=q.trim();if(!q)return;$('q').value=q;$('q').blur();
  if(!S||!S.cle)return versYoutube(q);
  const n=++nCh,o=orig;$('etapes').hidden=$('credit').hidden=true;$('resultats').replaceChildren(el('p','','Recherche…'));const r=await demande({t:'cherche',q,o});if(n!==nCh)return;
  if(r.err){/* plus de recherche possible : on passe au lien à coller */if(r.err==='muet'){$('resultats').replaceChildren(el('p','',ERR.muet));return}if(r.err==='reseau'){$('resultats').replaceChildren(el('p','','La recherche n’a pas répondu. Touche « Chercher » pour réessayer.'));return}return versYoutube(q,r.err==='quota'?'La recherche dans cette page a atteint sa limite du jour. Pour cette fois, passe par YouTube :':'')}
  if(!r.res.length)return $('resultats').replaceChildren(el('p','',o?'Aucune vidéo trouvée. Essaie avec le titre et l’artiste.':'Aucune version karaoké trouvée. Essaie avec le titre et l’artiste, ou en version originale.'));
  $('credit').hidden=false;$('resultats').replaceChildren(...r.res.map(x=>{const b=el('button','res');b.type='button';const i=el('img');i.src=imageDe(x.v);i.alt='';const t=el('span','',x.ti);t.append(el('small','',x.ch+' · '+Math.floor(x.s/60)+' min '+String(x.s%60).padStart(2,'0')));if(x.p)t.append(el('b','',o?'Vidéo officielle':'★ Chaîne recommandée'));b.append(i,t);b.setAttribute('aria-label',x.ti+', '+x.ch);b.onclick=()=>fiche(x.v,x.ti,{q,o,s:x.s,ch:x.ch});return b}));}
/* sans clé : la recherche s'ouvre dans YouTube, l'invité revient avec un lien. Le bouton est un vrai lien, que le téléphone ne bloque pas */
function versYoutube(q,pourquoi){nCh++;const a=el('a','bouton gros','Ouvrir la recherche YouTube');a.href='https://www.youtube.com/results?search_query='+encodeURIComponent(orig?q:karaoke(q));a.target='_blank';a.rel='noopener';a.style.display='block';a.style.borderRadius='16px';$('etapes').hidden=false;$('credit').hidden=true;$('resultats').replaceChildren(a);if(pourquoi)$('resultats').prepend(el('p','petit',pourquoi))}
async function parLe(t){const v=videoDe(t);if(!v)return dit(ERR.lien);const tape=$('q').value.trim();$('lien').value='';fiche(v,tape||'Chanson surprise',{q:tape,o:orig});
  /* le vrai titre, si YouTube accepte de le donner à cette page */
  try{const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+v));
    if(choix&&choix.v===v){if(r.ok){const j=await r.json();if(j.title){choix.ti=String(j.title).slice(0,90);$('fTitre').textContent=choix.ti}}else if(r.status===401||r.status===403){montre('salle');choix=null;dit(ERR.refus,7)}}}catch(e){}}
$('form').onsubmit=e=>{e.preventDefault();cherche($('q').value)};
$('colle').onclick=async()=>{if($('lien').value.trim())return parLe($('lien').value);try{parLe(await navigator.clipboard.readText())}catch(e){$('lien').focus();dit('Appuie longuement dans la case, puis « Coller ».')}};
$('lien').oninput=()=>{if(videoDe($('lien').value))parLe($('lien').value)};
[...IDEES].sort(()=>Math.random()-.5).slice(0,8).forEach(t=>{const b=el('button','',t);b.type='button';b.onclick=()=>cherche(t);$('idees').append(b)});
function fiche(v,ti,x={}){choix={v,ti,q:x.q||'',o:x.o?1:0,s:x.s||0,ch:x.ch||''};$('fImg').src=imageDe(v);$('fTitre').textContent=ti;$('fChaine').textContent=(x.ch?x.ch+' · ':'')+(choix.o?'version originale':'version karaoké');$('duo').value='';EXT.stop();EXT.secours(true);montre('fiche')}
/* l'extrait, seulement si l'invité le demande : il démarre un peu après le début, là où l'on entend bien la musique, et reste dans la page */
$('extrait').onclick=()=>{const c=choix;if(c)EXT.montre(c.v,c.s?Math.min(40,Math.round(c.s/4)):30)};
$('annule').onclick=()=>{EXT.stop();choix=null;montre('salle')};
$('ajoute').onclick=async()=>{const c=choix;if(!c)return;$('ajoute').disabled=true;EXT.stop();const r=await demande({t:'ajoute',v:c.v,ti:c.ti,duo:$('duo').value.trim(),q:c.q,o:c.o,s:c.s,ch:c.ch});$('ajoute').disabled=false;if(choix!==c)return;
  if(r.err){dit(ERR[r.err]||ERR.muet,7);if(r.err==='muet')return}else{dit('C’est noté ! Garde ton téléphone, il t’appellera.');vib(60);$('q').value='';$('resultats').replaceChildren();$('etapes').hidden=$('credit').hidden=true}
  choix=null;montre('salle');if(S)suit()};

/* ---------- encourager, voter, monter sur scène ---------- */
let lot=[];REACS.forEach((e,i)=>{const b=el('button','',e);b.type='button';b.setAttribute('aria-label','Envoyer '+e);b.onclick=()=>{if(lot.length<12)lot.push(i);vib(15)};$('reacs').append(b)});
setInterval(()=>{if(lot.length){publie('/a/',{t:'reac',e:lot,k:Math.random().toString(36).slice(2,12)});lot=[]}},350);
[...NOTES].map((n,i)=>[n,i+1]).reverse().forEach(([[e,t],v])=>{const b=el('button');b.type='button';b.dataset.v=v;b.append(el('b','',e),t);b.onclick=()=>{if(!S||!S.ch)return;mesVotes[S.ch.sid]=v;vib(30);demande({t:'vote',sid:S.ch.sid,v},12);suit()};$('votes').append(b)});
const agit=(id,t)=>$(id).onclick=async()=>{$(id).disabled=true;await demande({t},8);$(id).disabled=false};agit('pret','pret');agit('tard','tard');
let surF=0;$('fini').onclick=()=>{if(now()-surF>4){surF=now();$('fini').textContent='Touche encore pour finir';setTimeout(()=>$('fini').textContent='J’ai fini de chanter',4000);return}surF=0;demande({t:'fini'},8)};

/* ---------- ce que dit l'écran ---------- */
const noms=(n,d)=>d?n+' et '+d:n;
function suit(){if(page==='accueil'||!S)return;const c=S.ch,aMoi=c&&c.id===moi.id,cle=S.ph+(c?c.sid:'');
  /* la fiche d'une chanson n'est quittée que si c'est à cet invité de monter sur scène */
  let p=page==='fiche'?'fiche':'salle';if(S.ph==='annonce'&&aMoi)p='tour';else if(S.ph==='chant'&&aMoi)p='chante';else if(S.ph==='vote'&&!aMoi&&page!=='fiche')p='vote';
  if(cle!==venuDe){venuDe=cle;if(p==='tour'&&vuTour!==c.sid){vuTour=c.sid;vib([300,120,300,120,500])}else if(p==='vote')vib(80);else if(S.ph==='refus'&&aMoi)vib([200,100,200]);eveil()}
  if(p!=='fiche'&&page==='fiche'){EXT.stop();choix=null}montre(p);
  if(p==='tour'){$('toTitre').textContent=c.ti;$('toTexte').textContent=S.pr?'C’est parti ! Place-toi face aux paroles.':'Place-toi face aux paroles. Départ dans '+Math.ceil(S.t)+' s.';$('pret').hidden=$('tard').hidden=S.pr}
  if(p==='chante'){$('chTitre').textContent=c.ti;$('chReac').textContent=S.re?S.re+' encouragement'+(S.re>1?'s':'')+' du public':''}
  if(p==='vote'){const v=mesVotes[c.sid];$('voTitre').textContent=noms(c.n,c.duo);$('voTexte').textContent=v?'Vote envoyé. Tu peux encore changer d’avis.':'Alors, c’était comment ?';for(const b of $('votes').children)b.setAttribute('aria-pressed',String(+b.dataset.v===v))}
  const i=S.file.findIndex(f=>f[1]===moi.id),q=c?noms(c.n,c.duo):'';let t,x;
  if(S.ph==='chant')[t,x]=[q+(c.duo?' chantent':' chante'),c.ti+'. Encourage la scène !'];
  else if(S.ph==='annonce')[t,x]=[q+(c.duo?' se préparent':' se prépare'),c.ti];
  else if(S.ph==='vote')[t,x]=['Le public vote','Ta note arrive dans un instant.'];
  else if(S.ph==='resultat')[t,x]=S.no===null?['Bravo, '+q+' !',c.ti]:[q+' : '+S.no+' sur 100',NOTES[Math.min(5,Math.max(1,Math.round(S.no/20)))-1][1]+' !'];
  else if(S.ph==='gage')[t,x]=['Gage pour '+S.ga[1]+' !',S.ga[1]+' '+S.ga[3]];
  else if(S.ph==='refus')[t,x]=aMoi?['Choisis une autre version',(S.ca==='version'?'Cette version a été écartée.':'La vidéo n’a pas pu être lue.')+' Tu gardes ta place.']:S.ca==='version'?['On change de version',q+' choisit une autre version.']:['Petit souci technique','La vidéo de '+q+' n’a pas pu être lue.'];
  else[t,x]=S.file.length?['Ça commence bientôt','Première chanson dans '+Math.ceil(S.t)+' s.']:['La scène est libre','Choisis une chanson pour ouvrir le bal.'];
  if(i===0&&S.ph!=='attente')x+=' Tu passes juste après !';else if(i>0)x+=' Tu passes dans '+(i+1)+' chansons.';
  $('stTitre').textContent=t;$('stTexte').textContent=x;$('reacs').hidden=!['annonce','chant','resultat'].includes(S.ph)||aMoi;
  $('idees').hidden=$('resultats').childElementCount>0;const s=JSON.stringify(S.file);if(s!==$('file').dataset.s){$('file').dataset.s=s;$('file').replaceChildren(...S.file.length?S.file.map(([sid,id,n,k,ti,duo,o])=>{const d=el('div','chanson'+(id===moi.id?' moi':'')),u=el('i','puce');u.style.background=(COULEURS[k]||COULEURS[0])[1];const e=el('span','',noms(n,duo));e.append(el('small','',ti+(o?' · version originale':'')));d.append(u,e);if(id===moi.id){const b=el('button','','Retirer');b.type='button';b.onclick=async()=>{b.disabled=true;await demande({t:'retire',sid})};d.append(b)}return d}):[el('p','petit','Personne pour l’instant.')])}}
window.__manette={moi,videoDe,EXT,get choix(){return choix},get S(){return S},get page(){return page}};
}
