/* Téléphone d'un enquêteur pour « La disparue du lac » : ses pièces du dossier (photos, papiers, cassettes), la question du chapitre,
   ses notes sur les suspects, et, à la fin, un appel qu'il vaut mieux décrocher. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||''};ls('cn_id',moi.id);
let client=null,ok=false,E=null,F=null,vu=0,pasOk=-1,v=null,vs=-1,der=0,cle='',cleL='',avis={},fin=0,onglet='pieces',derPh='',ouverte='';
let lus=new Set();try{lus=new Set(JSON.parse(ls('la_lus_'+code)||'[]'))}catch(e){}
const vib=p=>{try{navigator.vibrate?.(p)}catch(e){}},el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e};
const LETTRES='ABCD',DIT=['J’étais au hangar à bateaux.','J’étais derrière mon comptoir.','J’étais sur la digue.','J’étais de ronde au barrage.'];
$('nom').value=moi.n;if(!code){$('pascode').textContent='Scanne le QR code du jeu pour rejoindre la partie.';$('go').disabled=true}
$('go').onclick=()=>{moi.n=$('nom').value.trim().slice(0,12);if(!moi.n){$('nom').focus();$('pascode').textContent='Écris ton prénom pour que les autres te reconnaissent.';return}ls('cn_nom',moi.n);$('accueil').hidden=true;$('jeu').hidden=false;$('moi_nom').textContent=moi.n.toUpperCase();scrollTo(0,0);son();eveil();connecte(pref,0)};
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
async function eveil(){try{await navigator.wakeLock?.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&client){eveil();envoie(true)}});

/* ---------- liaison ---------- */
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];$('etat').textContent='Connexion…';ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/p/'+moi.id],(t,m)=>{if(c!==client||!m)return;vu=performance.now();if(t.endsWith('/e')){E=m;fin=vu+m.t*1000}else F=m;affiche()},e=>{if(e==='ok'){ok=true;$('etat').textContent='Connecté · partie '+code;envoie(true)}else if(c===client){ok=false;$('etat').textContent='Connexion perdue, on réessaie…'}});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!E)&&essai<L.length*3)connecte(i+1,essai+1)},9000)}
function envoie(force){if(!client||!ok)return;const t=performance.now();if(!force&&t-der<1500)return;der=t;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,ok:pasOk,v,vs}),{qos:0})}
const pret=()=>{pasOk=E.n;envoie(true);cle='';affiche()},vote=x=>{v=x;vs=E.n;vib(25);envoie(true);cle='';affiche()};
setInterval(()=>{envoie();chrono();if(E&&performance.now()-vu>9000)$('etat').textContent='Le grand écran ne répond plus… on attend.'},400);

/* ---------- sons du téléphone ---------- */
let ac=null,sonne=0;const audio=new Audio();audio.preload='auto';
function son(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}}
function dring(on){clearInterval(sonne);sonne=0;if(!on)return vib(0);
  const coup=()=>{vib([450,250,450]);if(!ac)return;const T=ac.currentTime;for(const d of[0,.7]){const g=ac.createGain();g.gain.setValueAtTime(0,T+d);g.gain.linearRampToValueAtTime(.2,T+d+.02);g.gain.setValueAtTime(.2,T+d+.43);g.gain.linearRampToValueAtTime(0,T+d+.47);g.connect(ac.destination);
      const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=24;lg.gain.value=.1;l.connect(lg).connect(g.gain);l.start(T+d);l.stop(T+d+.5);
      for(const f of[1318,1568]){const o=ac.createOscillator();o.type='triangle';o.frequency.value=f;o.connect(g);o.start(T+d);o.stop(T+d+.5)}}};
  coup();sonne=setInterval(coup,2600)}

/* ---------- les pièces ---------- */
const ICONES={papier:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 14.5h7M9 18h4.5"/></svg>',
  cassette:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="2.5" y="5.5" width="19" height="13" rx="2"/><circle cx="8.5" cy="11.5" r="2"/><circle cx="15.5" cy="11.5" r="2"/><path d="M7 18.5l1.5-3h7l1.5 3M10.5 11.5h3"/></svg>'};
const bouton=(t,f,cl='gros',off)=>{const b=el('button',cl,t);b.onclick=f;b.disabled=!!off;return b};
function carte(id){const p=PIECES[id];if(!p)return el('span');const b=el('button','piece'+(lus.has(id)?'':' neuf')),vg=el('div','vig'),d=el('div');
  if(p.t==='photo'){const i=new Image();i.src='img/'+p.img+'.webp';i.alt='';i.loading='lazy';vg.append(i)}else vg.innerHTML=ICONES[p.t];
  d.append(el('span','type',{photo:'Photo',papier:'Papier',cassette:'Cassette'}[p.t]),el('b','',p.nom),el('small','',p.src));b.append(vg,d);b.onclick=()=>ouvrePiece(id);return b}
function ouvrePiece(id){const p=PIECES[id];if(!p)return;ouverte=id;lus.add(id);ls('la_lus_'+code,JSON.stringify([...lus]));$('v_nom').textContent=p.nom;$('v_src').textContent=p.src;const C=$('v_corps');C.replaceChildren();C.scrollTop=0;
  if(p.t==='photo'){const f=el('div','photo'),k=el('div','cadre'),i=new Image();i.src='img/'+p.img+'.webp';i.alt=p.alt||'';k.append(i);f.append(k);
    f.onclick=()=>{const z=f.classList.toggle('zoom');if(z){k.scrollLeft=(k.scrollWidth-k.clientWidth)/2;k.scrollTop=(k.scrollHeight-k.clientHeight)/2}};
    C.append(f,el('p','','Touche la photo pour l’agrandir, puis fais-la glisser. Décris-la aux autres : ils ne la voient pas.'));C.lastChild.id='v_pied'}
  else if(p.t==='papier'){const d=el('div');d.innerHTML=p.html;const x=d.firstElementChild;x.classList.add('papier');C.append(x,el('p','','Lis-le aux autres, ou résume-le : ils ne l’ont pas.'));C.lastChild.id='v_pied'}
  else{const K=el('div','k7'),B=el('div','boite'),Et=el('div','etiq'),Fn=el('div','fenetre'),texte=el('div','texte',p.texte);Et.append(el('small','','BRUMEVAL 1996 · FACE A'),document.createTextNode(p.etiq));Fn.append(el('div','bobine'),el('div','bobine'));B.append(Et,Fn,el('i','vis g'),el('i','vis d'));K.append(B);
    if(E&&E.vx){const barre=el('div','barre'),bi=el('i'),conseil=el('p','conseil','Monte le son, ou colle le téléphone à ton oreille. Puis raconte aux autres ce que tu as entendu.');barre.append(bi);texte.hidden=true;
      const jouer=bouton('Écouter la cassette',()=>{if(audio.paused){if(audio.ended)audio.currentTime=0;audio.play().catch(panne)}else audio.pause()}),lire=bouton('Lire la transcription',()=>{texte.hidden=!texte.hidden;lire.textContent=texte.hidden?'Lire la transcription':'Cacher la transcription';if(!texte.hidden)texte.scrollIntoView({behavior:'smooth',block:'nearest'})},'doux'),P=el('div','pile');
      function panne(){texte.hidden=false;jouer.hidden=true;lire.hidden=true;barre.hidden=true;conseil.textContent='La bande est abîmée : voici ce que les gendarmes en ont retranscrit.'}
      audio.onplay=()=>{K.classList.add('joue');jouer.textContent='Pause'};audio.onpause=()=>{K.classList.remove('joue');jouer.textContent=audio.ended?'Réécouter la cassette':'Reprendre'};
      audio.ontimeupdate=()=>{bi.style.width=(audio.duration?audio.currentTime/audio.duration*100:0)+'%'};audio.onerror=panne;audio.src='son/'+p.son+'.mp3';
      P.append(jouer,lire);K.append(barre,P,conseil,texte)}
    else K.append(el('p','conseil','La bande est trop abîmée pour être écoutée. Les gendarmes l’ont retranscrite :'),texte);
    C.append(K)}
  $('visio').hidden=false;$('v_ferme').focus();cleL='';listes()}
function fermePiece(){if(!ouverte)return;ouverte='';$('visio').hidden=true;audio.onplay=audio.onpause=audio.ontimeupdate=audio.onerror=null;try{audio.pause()}catch(e){}}
$('v_ferme').onclick=fermePiece;

/* ---------- onglets ---------- */
function ouvre(o){onglet=o;for(const b of $('nav').children){const a=b.dataset.o===o;b.setAttribute('aria-current',a);$('o_'+b.dataset.o).hidden=!a}}
for(const b of $('nav').children)b.onclick=()=>{ouvre(b.dataset.o);scrollTo(0,0)};
function listes(){if(!E)return;const m=E,c=m.c,pc=F?.pc||[],fs=F?.fs||[],enJeu=m.ph!=='attente',fini=['verdict','mobile','nuit','appel','secret','bilan'].includes(m.ph);
  const k=[m.ph==='attente',c,m.fa,m.x,fini,JSON.stringify(pc),fs.filter(Boolean).length,lus.size,JSON.stringify(avis)].join('|');if(k===cleL)return;cleL=k;
  /* mes pièces du chapitre */
  const O=$('o_pieces');O.replaceChildren();const L=c>=0?pc[c]||[]:[];
  if(!enJeu||c<0)O.append(el('p','rien',enJeu?'Le dossier s’ouvre dans un instant. Tes pièces arriveront ici.':'Le dossier est encore fermé. Tes pièces arriveront ici au premier chapitre.'));
  else{O.append(el('h3','','Tes pièces du chapitre '+(c+1)));O.lastChild.style.marginTop='20px';const P=el('div','pile');if(L.length)L.forEach(id=>P.append(carte(id)));else P.append(el('p','rien','Tes pièces arrivent…'));O.append(P);
    if(L.length)O.append(el('p','petit','Tu es peut-être le seul à les avoir. Regarde, lis, écoute, puis raconte.'));O.lastChild.style.marginTop='12px'}
  const neufs=L.filter(id=>!lus.has(id)).length;$('n_neuf').hidden=!neufs;$('n_neuf').textContent=neufs;
  /* le dossier : ce qui est établi, et mes anciennes pièces */
  const D=$('o_dossier');D.replaceChildren();let n=0;
  if(enJeu)CHAPITRES.forEach((C,i)=>{if(i>c||(i===c&&!fini&&i>=m.fa))return;n++;const K=el('div','carte');K.append(el('h3','',(i+1)+'. '+C.titre));
    const f=fs[i]||(C.acc&&m.x>=0?SUSPECTS[m.x].faux:'');if(f)K.append(el('p','fait',f));
    const M=pc[i]||[];if(M.length){const P=el('div','pile');M.forEach(id=>P.append(carte(id)));K.append(P)}D.append(K)});
  if(!n)D.append(el('p','rien','Rien encore. Les chapitres résolus se rangent ici, avec tes pièces : tu pourras les revoir.'));
  /* les suspects */
  const S=$('o_suspects');S.replaceChildren();S.append(el('p','petit','Touche une photo pour noter un suspect « hors de cause », puis « louche ». Toi seul vois ces notes.'));S.lastChild.style.marginTop='16px';
  SUSPECTS.forEach((s,i)=>{const K=el('div','carte fiche'),b=el('button','sus'),im=new Image(),d=el('div');im.src='img/objet-'+s.cle+'.webp';im.alt='';b.append(im,el('span','',s.c));
    b.dataset.avis=m.x>=0?(i===m.x?3:1):avis[i]||0;b.onclick=()=>{if(m.x>=0)return;avis[i]=((avis[i]||0)+1)%3;vib(15);listes()};
    d.append(el('h3','',s.n),el('p','',s.r+'. '+s.lien+'.'),el('q','',s.alibi));K.append(b,d);S.append(K)})}

/* ---------- l'action du moment ---------- */
const etoiles=n=>{const d=el('div','etoiles');d.setAttribute('aria-label',n+' étoile'+(n>1?'s':'')+' sur 3');for(let i=0;i<3;i++)d.append(el(i<n?'span':'i','','★'));return d};
function chrono(){const c=$('chrono');if(!E||E.ph!=='fouille'){c.textContent='';return}const s=Math.max(0,Math.ceil((fin-performance.now())/1000));c.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');c.classList.toggle('presse',s<=10)}
function statut(t,cl=''){const s=$('a_statut');s.hidden=!t;s.textContent=t||'';s.className=cl}
let appelT0=0,appelMoi=false,vibV=-1;
function affiche(){if(!E)return;const m=E,J=m.j,joue=J.some(j=>j[0]===moi.id),a=vs===m.n?v:null,pl=$('a_plus'),C=m.c>=0?CHAPITRES[m.c]:null;
  if(m.ph!==derPh){if(m.ph==='attente'||(m.ph==='intro'&&m.e===0)){lus=new Set();ls('la_lus_'+code,'[]');avis={}}
    if(m.ph==='titre'){ouvre('pieces');fermePiece();vib([60,60,60])}
    if(m.ph==='nuit'){try{const pre=new Audio('son/appel.mp3');pre.preload='auto';pre.load()}catch(e){}}
    if(derPh==='appel'){finAppel()}
    derPh=m.ph}
  listes();appel();
  /* ce qui change souvent se met à jour sans reconstruire les boutons */
  let st='',cs='';
  if(m.ph==='fouille'){if(m.ac)st=!m.lib?'Regarde d’abord tes pièces : les accusations ouvrent dans quelques secondes.':a===null?(m.ai?'Indice : '+C.aide:'Accuse en secret. Tu pourras changer d’avis jusqu’à la fin du temps.'):'C’est noté, et c’est secret. Tu peux encore changer d’avis.';
    else if(m.gel>0){st='Mauvaise piste ! Reparlez-en : il reste '+(3-m.er)+(3-m.er>1?' essais.':' essai.');cs='rate'}
    else if(m.va){st='Réponse '+LETTRES[m.va[0]]+' validée dans '+Math.ceil(m.va[1])+' s…';cs='vif'}
    else if(!m.lib)st='Regarde d’abord tes pièces : les réponses ouvrent dans quelques secondes.';
    else if(m.ai){st='Indice : '+C.aide;cs='vif'}
    else st='Raconte tes pièces aux autres, puis répondez. La majorité valide la réponse.';
    if(m.ac&&m.ai&&a===null&&m.lib)cs='vif'}
  const k=[m.ph,m.n,m.e,m.i,a,pasOk===m.n,joue,ok,m.ok,m.b,J.length,m.lib,m.gel>0,(m.ba||[]).join(),m.x,m.ap?.[0],m.ap?.[1],m.vx,(F?.fs||[]).filter(Boolean).length].join('|');
  if(k===cle){statut(st,cs);if(m.ph==='appel')lignes();return}cle=k;
  let T='',X='',sur='';const B=[],passe=(t='Continuer')=>B.push(pasOk===m.n?el('p','petit',`C’est noté (${m.ok} sur ${m.b}).`):bouton(t,pret,'doux'));let alerte=false;
  switch(m.ph){
   case'attente':T='Bienvenue, '+moi.n;X=(J.length>1?J.length+' enquêteurs sont là. ':'Tu es le premier enquêteur. ')+'Chaque téléphone recevra des pièces différentes du dossier : il faudra se les raconter.';B.push(pasOk===m.n?el('p','petit',`On attend les autres (${m.ok} sur ${m.b}).`):bouton('On est au complet',pret));break;
   case'intro':sur=m.e<2?'BRUMEVAL · AUJOURD’HUI':m.e<4?'BRUMEVAL · 15 AOÛT 1996':'DOSSIER ROUVERT';T='Regarde la grande image';X=INTRO[m.e]||'';passe('Passer');break;
   case'titre':sur='CHAPITRE '+(m.c+1)+' SUR 4';T=C.titre;X='De nouvelles pièces arrivent juste en dessous. Personne n’a les mêmes que toi.';break;
   case'fouille':{sur='CHAPITRE '+(m.c+1)+' · '+C.titre.toUpperCase();T=m.q;
     if(m.ac){const G=el('div','accuses');SUSPECTS.forEach((s,i)=>{const b=el('button','sus'+(a===i?' choisi':'')),im=new Image();im.src='img/objet-'+s.cle+'.webp';im.alt='';b.append(im,el('span','',s.c),el('small','','« '+DIT[i]+' »'));b.disabled=!m.lib;b.onclick=()=>vote(i);G.append(b)});B.push(G)}
     else{const G=el('div','pile');m.o.forEach((t,i)=>{const barre=m.ba.includes(i),b=el('button','opt'+(a===i?' choisi':'')+(barre?' barre':'')+(!m.lib||m.gel>0?' attend':''));b.append(el('b','',LETTRES[i]),el('span','',t));b.disabled=barre||!m.lib||m.gel>0;b.onclick=()=>vote(i);G.append(b)});B.push(G)}
     alerte=m.gel>0;break}
   case'reponse':sur='CHAPITRE '+(m.c+1)+' · '+C.titre.toUpperCase();T=m.et?'Bonne réponse !':'Raté…';X=F?.fs?.[m.c]||'Regarde la grande image.';B.push(etoiles(m.et));passe();break;
   case'verdict':if(m.x<0){sur='LES ACCUSATIONS SONT CLOSES';T='Regarde la grande image';X='Au ponton, cette nuit-là, il y avait…'}
     else{const s=SUSPECTS[m.x];sur='DÉMASQUÉ'+(s.f?'E':'');T=s.n;X=m.ju.includes(moi.id)?'Tu avais vu juste !':m.vo.includes(moi.id)?'Tu avais accusé quelqu’un d’autre… un gage t’attend peut-être.':s.faux;alerte=!m.ju.includes(moi.id)&&m.vo.includes(moi.id);if(vibV!==m.n){vibV=m.n;vib(m.ju.includes(moi.id)?[80,60,80]:300)}}break;
   case'mobile':{const s=SUSPECTS[m.x];sur='CE QUE CACHAIT '+s.c.toUpperCase();T='Le mobile';X=s.mobile;passe();break}
   case'nuit':sur='LA NUIT DU 15 AOÛT 1996';T='Regarde la grande image';X=recitNuit(m.x);passe();break;
   case'appel':{const q=J.find(j=>j[0]===m.ap[0]);sur='2026';if(m.ap[1]===0){T='Un téléphone sonne…';X=q?(q[0]===moi.id?'C’est le tien !':'C’est celui de '+q[1]+' !'):''}else{T='Solène Aubry, en ligne';X=m.ap[1]===1&&q&&q[0]!==moi.id?'Écoute le téléphone de '+q[1]+'.':''}break}
   case'secret':{const s=SUSPECTS[m.i];sur='INNOCENT'+(s.f?'E':'');T=s.n;X=s.secret;passe();break}
   case'bilan':sur='AFFAIRE RÉSOLUE';T=m.gr;X=m.to+' étoile'+(m.to>1?'s':'')+' sur 12. Solène vit en Bretagne, et elle rentre à Brumeval.';if(m.ga)B.push(el('p','fait','Gage pour '+m.gp+' : '+m.ga));else B.push(el('p','fait','Pas de gage : personne ne s’est trompé.'));passe('Nouvelle enquête');break}
  $('a_sur').textContent=sur;$('a_sur').hidden=!sur;$('a_titre').textContent=T;$('a_texte').textContent=X;$('a_texte').hidden=!X;$('action').classList.toggle('alerte',alerte);pl.replaceChildren();
  if(B.length){const d=el('div','pile');d.append(...B);pl.append(d)}
  if(m.ph==='appel'){const d=el('div');d.id='a_lignes';d.style.cssText='font:700 23px/1.25 Caveat,cursive;display:grid;gap:7px;margin-top:10px';pl.append(d);lignes()}
  statut(st,cs);chrono()}

/* ---------- l'appel de la fin ---------- */
const kAppel=()=>E&&E.vx?1:1.5;
function tAppel(){if(!E||E.ph!=='appel'||!E.ap[1])return-1;if(appelMoi&&appelT0)return E.vx&&!audio.paused&&audio.currentTime>0?audio.currentTime:(performance.now()-appelT0)/1000;return E.ap[2]+(performance.now()-vu)/1000}
function lignes(){const t=tAppel(),n=t<0?0:APPEL_T.filter(x=>t>=x*kAppel()).length;for(const d of[$('a_lignes'),appelMoi?$('ap_lignes'):null]){if(!d||d.childElementCount===n)continue;d.replaceChildren();APPEL.slice(0,n).forEach(l=>d.append(el('p','',l)))}
  if(appelMoi&&appelT0){const s=Math.floor((performance.now()-appelT0)/1000);$('ap_lieu').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}}
function appel(){const m=E;if(m.ph!=='appel'){if(!$('appel').hidden&&derPh!=='appel')finAppel();return}
  const pourMoi=m.ap[0]===moi.id;
  if(pourMoi&&m.ap[1]===0&&$('appel').hidden&&pasOk!==m.n){fermePiece();appelMoi=true;appelT0=0;$('appel').hidden=false;$('appel').classList.remove('enligne');$('ap_qui').textContent='Appel entrant';$('ap_nom').textContent='Numéro inconnu';$('ap_lieu').textContent='Île de Sein · Bretagne';$('ap_rond').textContent='?';$('ap_lignes').hidden=true;$('decroche').hidden=false;dring(true);$('decroche').focus()}
  if(!$('appel').hidden&&!appelT0&&(!pourMoi||m.ap[1]===2)){/* trop tard : quelqu'un d'autre a répondu */finAppel()}}
function finAppel(){dring(false);$('appel').hidden=true;appelMoi=false;appelT0=0}
$('decroche').onclick=()=>{dring(false);appelT0=performance.now();$('appel').classList.add('enligne');$('ap_qui').textContent='En ligne · tends le téléphone aux autres';$('ap_nom').textContent='Solène Aubry';$('ap_lieu').textContent='0:00';$('ap_rond').textContent='S';$('ap_lignes').hidden=false;$('ap_lignes').replaceChildren();$('decroche').hidden=true;
  if(E.vx){audio.onplay=audio.onpause=audio.ontimeupdate=audio.onerror=null;audio.src='son/appel.mp3';audio.play().catch(()=>{})}
  pasOk=E.n;envoie(true);cle='';affiche()};
setInterval(()=>{if(E&&E.ph==='appel')lignes()},300);
window.__manette={get E(){return E},get F(){return F},moi,vote,pret,ouvrePiece,fermePiece,get lus(){return lus}};
}
