/* Téléphone d'un invité pour « Meurtre au manoir » : fiche secrète, carnet, soupçons, et l'action du moment (parler, voter, passer à la suite). */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||''};ls('cn_id',moi.id);
let client=null,ok=false,E=null,F=null,vu=0,pasOk=-1,v=null,vs=-1,ch=0,der=0,cle='',nSouv=-1,refus='',avis={},partie='',fin=0;
const vib=p=>{try{navigator.vibrate?.(p)}catch(e){}},el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},img=(k,alt='')=>{const i=new Image();i.src='img/'+k+'.webp';i.alt=alt;return i};
$('nom').value=moi.n;if(!code){$('pascode').textContent='Scanne le QR code du jeu pour rejoindre la partie.';$('go').disabled=true}
$('go').onclick=()=>{moi.n=$('nom').value.trim().slice(0,12);if(!moi.n){$('nom').focus();$('pascode').textContent='Écris ton prénom pour que les autres te reconnaissent.';return}ls('cn_nom',moi.n);$('accueil').hidden=true;$('jeu').hidden=false;scrollTo(0,0);eveil();connecte(pref,0)};
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
async function eveil(){try{await navigator.wakeLock?.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&client){eveil();envoie(true)}});

function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];$('etat').textContent='Connexion…';ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/p/'+moi.id],(t,m)=>{if(c!==client)return;vu=performance.now();if(t.endsWith('/e')){E=m;fin=vu+m.t*1000}else F=m;affiche()},e=>{if(e==='ok'){ok=true;$('etat').textContent='Connecté · partie '+code;envoie(true)}else if(c===client){ok=false;$('etat').textContent='Connexion perdue, on réessaie…'}});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!E)&&essai<L.length*3)connecte(i+1,essai+1)},9000)}
function envoie(force){if(!client||!ok)return;const t=performance.now();if(!force&&t-der<1500)return;der=t;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,ok:pasOk,v,vs,ch}),{qos:0})}
const pret=()=>{pasOk=E.n;envoie(true);cle='';affiche()},vote=x=>{v=x;vs=E.n;vib(25);envoie(true);cle='';affiche()};

/* ---------- affichage ---------- */
const bouton=(t,f,cl='gros',off)=>{const b=el('button',cl,t);b.onclick=f;b.disabled=!!off;return b};
function carteSuspect(j,i,f,choisi){const s=SUSPECTS[j[2]],b=el('button','sus'+(choisi?' choisi':'')),t=el('span','',j[4]?s.c:j[1]);b.append(img('p_'+s.cle));t.append(el('small','',j[4]?'suspect muet':s.c));b.append(t);b.onclick=()=>f(i);return b}
function affiche(){if(!E)return;const m=E,joue=m.j.findIndex(j=>j[0]===moi.id),J=m.j,mien=m.vs,a=vs===m.n?v:null,pl=$('a_plus');
  /* en-tête */
  const ci=J[joue]?.[2]??F?.ci??-1,s=SUSPECTS[ci];if(s){$('moi_img').src='img/p_'+s.cle+'.webp';$('moi_nom').textContent=s.n;$('moi_role').textContent=s.r+'.';document.documentElement.style.setProperty('--k',s.k)}else{$('moi_img').src='img/p_docteur.webp';$('moi_nom').textContent='Inspecteur '+moi.n;$('moi_role').textContent='Tu observes, tu poses des questions et tu votes.'}
  const enJeu=!!(F&&F.joue&&m.ph!=='attente');
  /* une nouvelle partie efface les soupçons */
  const p=m.ph==='attente'?'':J.map(j=>j[0]+j[2]).join();if(p!==partie){partie=p;avis={};nSouv=-1;if(p)ouvre('fiche')}
  const k=[m.ph,m.n,m.i,a,pasOk===m.n,joue,ok,m.ok,m.b,JSON.stringify(J.map(j=>[j[1],j[2],j[5]])),m.ind.length,F?.n,F?.so?.length,F?.dep?.length,enJeu].join('|');if(k===cle)return;const neuf=!cle.startsWith(m.ph+'|'+m.n+'|')&&cle!=='';cle=k;
  let T='',X='';const B=[],passe=(t='On peut continuer')=>B.push(pasOk===m.n?el('p','petit',`C’est noté (${m.ok} sur ${m.b}).`):bouton(t,pret,'doux'));let toi=false;
  const duo=m.g?.find(g=>g[0].includes(joue)),dernier=m.ind.at(-1),q=dernier&&TRAITS[dernier[0]].q;
  switch(m.ph){
   case'attente':T='Bienvenue, '+moi.n;X=J.length<4?`${J.length} au manoir. Le jeu est fait pour 4 à 12 personnes ; à moins de 4, des suspects muets complètent la table.`:`${J.length} personnes au manoir.`;B.push(pasOk===m.n?el('p','petit',`On attend les autres (${m.ok} sur ${m.b}).`):bouton('On est au complet',pret));B.push(bouton('Changer de personnage',()=>{ch++;envoie(true)},'doux'));break;
   case'intro':T='Regarde la grande image';X='Quelqu’un va mourir cette nuit…';break;
   case'lecture':T='Lis ta fiche en secret';X='Ne montre ton écran à personne. Ton rôle est juste en dessous.';if(enJeu)B.push(pasOk===m.n?el('p','petit',`Prêt (${m.ok} sur ${m.b}).`):bouton('J’ai tout lu',pret));break;
   case'indice':T='Un nouvel indice';X='Regarde la grande image : une pièce s’éclaire. '+(m.ind.length>1||enJeu?'Un souvenir te revient aussi, va voir ton carnet.':'');break;
   case'alibi':{const j=J[m.i],n=j&&SUSPECTS[j[2]].c;if(m.i===joue){toi=true;T='À toi de parler !';X=refus||'Dis à voix haute où tu étais à 23 heures, puis touche la pièce que tu annonces.';const G=el('div','lieux');PIECES.forEach((P,i)=>{const b=el('button',a===i||j[5]===i?'choisi':'',P[1]);b.disabled=j[5]>=0;b.onclick=()=>{refus=i===m.v?.p?'Pas cette pièce : c’est là que le corps a été trouvé !':!F?.c&&i!==F?.l?'Tu dois annoncer la pièce écrite sur ta fiche.':'';if(refus){vib([40,40,40]);cle='';affiche()}else vote(i)};G.append(b)});B.push(G);if(j[5]>=0)B.push(pasOk===m.n?el('p','petit','Merci !'):bouton('J’ai fini de parler',pret))}
     else{T='Écoute bien '+(n||'');X='Où se trouvait ce suspect à 23 heures ? '+(enJeu&&!F.c?`Toi, tu étais ${dans(F.l)}${F.seul?', et tu n’as entendu personne.':', et tu as entendu quelqu’un respirer.'}`:'')}break}
   case'duo':if(duo){toi=true;const autres=duo[0].filter(i=>i!==joue).map(i=>J[i]);T='Rendez-vous '+dans(duo[1]);X=`Rejoins ${autres.map(j=>j[1]+' ('+SUSPECTS[j[2]].c+')').join(' et ')} à cet endroit du plan. Échangez un souvenir chacun, à voix basse.`;if(q)B.push(el('p','petit','À demander : « '+q+' »'));passe('On a fini')}else{T='Tête-à-tête';X='Promène-toi et tends l’oreille.'}break;
   case'choix':case'vote':{const V=m.ph==='vote';T=V?'Qui est l’assassin ?':'Qui passe sous la lampe ?';X=a===null?(V?'Touche ton accusé. Tu peux changer d’avis jusqu’à la fin.':'Choisis la personne à interroger devant tout le monde.'):'C’est noté. Tu peux encore changer d’avis.';const G=el('div','grille');J.forEach((j,i)=>{if(i===joue||!V&&j[4])return;G.append(carteSuspect(j,i,vote,a===i))});B.push(G);break}
   case'lampe':if(m.i===joue){toi=true;T='Sous la lampe !';X='Place-toi au centre du hall et réponds tout de suite. Les règles de ta fiche s’appliquent toujours.'}else{const j=J[m.i];T='Interroge '+(j?SUSPECTS[j[2]].c.replace(/^L/,'l').replace(/^M/,'m'):'');X='Pose tes questions tout de suite, il faut répondre du tac au tac.';if(q)B.push(el('p','petit','Par exemple : « '+q+' »'));passe('Plus de question')}break;
   case'debat':T='Le débat';X='Compare tes souvenirs avec les quatre indices. Celui qui nie un souvenir vrai est l’assassin.';passe('Je suis prêt à voter');break;
   case'suspense':T='Les votes sont clos';X='Regarde la grande image…';break;
   case'verdict':case'mobile':case'temoins':case'secret':{const j=J[m.c],n=SUSPECTS[j[2]].c;T=m.c===joue?(m.dm?'Tu es démasqué !':'Tu leur as échappé !'):m.dm?'Assassin démasqué !':'L’assassin vous a échappé !';X=m.c===joue?(m.dm?'Prépare ta plus belle excuse.':'Personne n’a rien vu. Trois points pour toi.'):`C’était ${n.replace(/^L/,'l').replace(/^M/,'m')}${j[4]?'':(SUSPECTS[j[2]].f?', jouée par ':', joué par ')+j[1]}.`;if(m.ph!=='verdict')passe();break}
   case'scores':{const j=J[joue];T=j?j[3]+(j[3]>1?' points':' point'):'Affaire classée';X=(m.pe?(m.dm&&m.c===joue?'Ta peine : '+m.pe:m.dm?'':m.c!==joue?m.pe:'Savoure : ils doivent te saluer.')+' ':'')+'Une nouvelle enquête arrive, garde cette page ouverte.';break}}
  $('a_titre').textContent=T;$('a_texte').textContent=X;$('action').classList.toggle('toi',toi);pl.replaceChildren();if(B.length){const d=el('div','pile');d.append(...B);pl.append(d)}
  if(neuf){refus='';if(toi)$('cache').classList.add('ferme');if(toi)vib([120,60,120]);else if(['indice','vote','choix','lecture'].includes(m.ph))vib(90)}
  /* fiche */
  $('nav').hidden=!F||m.ph==='attente'||!enJeu;for(const b of $('nav').children)b.style.display=!enJeu&&b.dataset.o==='fiche'?'none':'';
  $('o_fiche').hidden=!enJeu||onglet!=='fiche';$('o_carnet').hidden=!enJeu||onglet!=='carnet';$('o_suspects').hidden=!enJeu||onglet!=='suspects';if(!enJeu)return;
  $('b_coup').hidden=!F.c;if(F.c){const[p1,p2]=F.ax;$('t_coup').textContent=`Ton mobile : ${F.mo} Tu étais ${dans(m.v?.p??F.l)}, là où le corps a été trouvé : ne le dis surtout pas ! Invente un alibi ${dans(p1)} ou ${dans(p2)} : une de ces pièces était vide, dans l’autre il y avait quelqu’un. Laisse parler les autres d’abord si tu peux. Toi seul as le droit de mentir, sur tout.`}
  $('l_soiree').replaceChildren(...[F.c?'À 23 heures, tu commettais ton crime.':`À 23 heures, quand les plombs ont sauté, tu étais ${dans(F.l)}. ${F.seul?'Tu n’as entendu personne.':'Dans le noir, tu as entendu respirer tout près de toi, sans voir qui c’était.'}`,...F.tr.map(([k,x])=>TRAITS[k].v[x].moi)].map(t=>el('li','',t)));
  $('t_secret').textContent=F.s;$('t_regle').textContent=F.c?'Même un assassin a sa petite honte. Tu peux t’en servir pour détourner l’attention. Pendant le débat, sème le doute : accuse quelqu’un d’autre.':'Si on t’interroge, tu dis toujours la vérité. Tu as juste le droit de refuser de parler de ce secret.';
  /* carnet */
  $('l_indices').replaceChildren(...[0,1,2,3].map(i=>{const d=el('div'),I=m.ind[i];if(I){d.append(img('e_'+I[1]),document.createTextNode(TRAITS[I[0]].v[I[1]].c))}else d.append(el('div','vide','?'));return d}));
  if(nSouv>=0&&F.so.length>nSouv)vib([60,40,60]);const n0=nSouv<0?F.so.length:nSouv;$('l_souv').replaceChildren(...(F.so.length?F.so:['Rien pour l’instant. Tes souvenirs vont revenir peu à peu.']).map((t,i)=>el('li',i>=n0&&F.so.length?'neuf':'',t)));if(m.ph!=='indice')nSouv=F.so.length;else if(nSouv<0)nSouv=0;
  $('b_dep').hidden=!F.dep.length;$('l_dep').replaceChildren(...F.dep.map(([c,t])=>el('li','',SUSPECTS[c].c+' : « '+t+' »')));suspects()}
function suspects(){const m=E;$('g_susp').replaceChildren(...m.j.map((j,i)=>{if(j[0]===moi.id)return null;const b=carteSuspect(j,i,()=>{avis[i]=((avis[i]||0)+1)%3;suspects()});b.dataset.avis=avis[i]||0;return b}).filter(Boolean))}
let onglet='fiche';function ouvre(o){onglet=o;for(const b of $('nav').children)b.setAttribute('aria-current',b.dataset.o===o);for(const x of['fiche','carnet','suspects'])$('o_'+x).hidden=x!==o||!(F&&F.joue&&E?.ph!=='attente')}
for(const b of $('nav').children)b.onclick=()=>{ouvre(b.dataset.o);scrollTo(0,b.dataset.o==='fiche'?0:$('o_'+b.dataset.o).offsetTop-10)};
$('masque').onclick=()=>$('cache').classList.add('ferme');$('voile').onclick=()=>$('cache').classList.remove('ferme');
setInterval(()=>{envoie(false);if(E){const r=Math.max(0,Math.ceil((fin-performance.now())/1000));$('chrono').textContent=E.t>0&&!['intro','indice','suspense','verdict'].includes(E.ph)?(r>=60?Math.floor(r/60)+':'+String(r%60).padStart(2,'0'):r+' s'):''}
  if(ok&&vu&&performance.now()-vu>7000)$('etat').textContent='Le manoir ne répond plus. Vérifie que l’écran est allumé.';else if(ok)$('etat').textContent='Connecté · partie '+code},400);
window.__manette={moi,get E(){return E},get F(){return F}};
}
