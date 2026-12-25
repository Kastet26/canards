/* Le téléphone du « sondage en or massif ». Il sert à trois choses : choisir son équipe et régler la partie avant le départ,
   répondre en secret au sondage (trois réponses, puis une seule pendant la finale), et proposer une réponse quand on est la voix
   de son équipe. Il renvoie sans cesse tout son état (réponses en cours, gestes datés) : un message perdu est rattrapé par le suivant. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},met=(e,t)=>{if(e.textContent!==t)e.textContent=t};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Lingot','Pépite','Carat','Trésor','Jackpot','Magot','Filon','Ducat'],EQ=[['Rubis','Les Rubis','des Rubis','#ff3a55','les Rubis'],['Saphir','Les Saphirs','des Saphirs','#4a94ff','les Saphirs']];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}},plur=(n,m)=>n+' '+m+(n>1?'s':'');
$('nom').value=moi.n;COULEURS.forEach(([n,h],i)=>{const b=el('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
function peint(){[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer sur le plateau.';$('go').disabled=true}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);scrollTo(0,0);if(document.activeElement&&document.activeElement.blur&&id!=='sondage'&&id!=='jeu')document.activeElement.blur()}
let veille=null;async function eveil(){try{if('wakeLock' in navigator&&!veille){veille=await navigator.wakeLock.request('screen');veille.addEventListener('release',()=>{veille=null})}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);eveil();montre('attente');connecte(pref,0)};
/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,sale=false;
/* les gestes sont datés (compteurs basés sur l'heure, donc plus grands après un rechargement de la page) */
const A={k:'',eq:[0,0],go:0,rg:[0,0,0],rep:['','',''],ok:0,pr:['',0]},neuf=()=>Math.floor(Date.now()/100)%2e9;
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel();if(!force&&t-der<(sale?.3:1.2))return;der=t;sale=false;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,...A}),{qos:0})}
const etat=t=>met($('etat'),t);
setInterval(()=>{envoie();horloge();if(vu&&reel()-vu>6)etat('Le plateau ne répond plus…')},150);
/* ---------- ce que dit l'écran ---------- */
let S=null,fin=0,cleVu='',valide=false,roleVu='';
const CH=[$('r0'),$('r1'),$('r2')];
function tete(e,m){if(!m.sc){e.hidden=true;return}e.hidden=false;const k=m.eq?'s':'r';e.innerHTML='';const a=el('span','r');a.append(el('i','',String(m.sc[0])),' Rubis');const b=el('span','s');b.append('Saphir ',el('i','',String(m.sc[1])));e.append(a,el('em','',m.eq?'tu es Saphir':'tu es Rubis'),b)}
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}const neuve=m.cle!==cleVu;cleVu=m.cle;S=m;fin=t+(m.t||0);
  document.documentElement.style.setProperty('--c',EQ[m.eq?1:0][3]);
  if(m.ph==='plein'){montre('attente');met($('a_titre'),'Le plateau est complet');met($('a_texte'),'Douze invités jouent déjà. Regarde l’écran !');$('equipes').hidden=$('reg').hidden=$('commence').hidden=true}
  else if(m.ph==='attente')attente(m);
  else if(m.ph==='sondage'||m.ph==='f_question')sondage(m,neuve);
  else if(['tour','suspense','bon','toc','piege'].includes(m.ph))jeu(m,neuve);
  else if(m.ph==='fin')fini(m,neuve);
  else info(m,neuve)}
/* avant le départ : son équipe, les réglages, le bouton de départ */
const REG=[[['Courte',0],['Normale',1],['Grande soirée',2]],[['Mélange',0],['Tout public',1],['Soirée',2]],[['Rapide',0],['Normal',1],['Tranquille',2]]];
REG.forEach((L,i)=>{const d=el('div');for(const[x,v]of L){const b=el('button','',x);b.dataset.v=v;b.onclick=()=>{A.rg=[i,v,neuf()];envoie(true);vib(15)};d.append(b)}$('reg').append(d)});
for(const e of[0,1])$('eq'+e).onclick=()=>{A.eq=[e,neuf()];envoie(true);vib(15)};
$('commence').onclick=()=>{A.go=neuf();envoie(true);vib(20)};$('rejoue').onclick=()=>{A.go=neuf();envoie(true);vib(20)};
function attente(m){montre('attente');met($('a_titre'),'Bienvenue, '+m.n+' !');const n=m.np;
  met($('a_texte'),n>1?'Choisis ton équipe. Quand tout le monde est là, lancez la partie.':'Tu es seul sur le plateau : la régie jouera contre toi, et son public complétera le sondage. À plusieurs, c’est bien plus drôle !');
  $('equipes').hidden=$('reg').hidden=$('commence').hidden=false;for(const e of[0,1]){$('eq'+e).classList.toggle('moi',m.eq===e);met($('eq'+e+'n'),m.eqs&&m.eqs[e].length?m.eqs[e].join(', '):'personne encore')}
  [...$('reg').children].forEach((d,i)=>[...d.children].forEach(b=>b.classList.toggle('oui',!!m.rg&&m.rg[i]===+b.dataset.v)))}
/* le sondage, et les questions éclair de la finale */
function sondage(m,neuve){montre('sondage');tete($('s_tete'),m);const un=m.n3===1;
  if(neuve||A.k!==m.cle){A.k=m.cle;A.rep=['','',''];A.ok=0;valide=false;for(const i of CH)i.value='';vib([90,50,90]);setTimeout(()=>{try{CH[0].focus()}catch(e){}},80)}
  met($('s_etq'),un?'LA MINUTE D’OR':'LE SONDAGE');met($('s_q'),m.q||'');CH[1].parentNode.hidden=CH[2].parentNode.hidden=un;CH[0].placeholder=un?'Un seul mot':'Ta première idée';CH[0].enterKeyHint=un?'done':'next';
  met($('s_aide'),un?'Sans parler ! Écris ce que la majorité des invités va écrire : chaque invité dans la majorité rapporte des lingots à son équipe.':'Réponds comme tu le penses, sans montrer ton écran. Une réponse compte si un autre invité a écrit la même.');
  if(m.fait&&!valide&&A.ok)valide=true;
  $('champs').hidden=$('s_aide').hidden=$('valide').hidden=valide;$('s_note').hidden=$('modifie').hidden=!valide;
  if(valide)met($('s_att'),m.nb?m.nb[0]+' sur '+plur(m.nb[1],'invité')+(m.nb[0]>1?' ont':' a')+' répondu. '+A.rep.filter(Boolean).join(' · '):'')}
CH.forEach((inp,i)=>{inp.oninput=()=>{A.rep[i]=inp.value.trim().slice(0,28);sale=true};inp.onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();const s=CH[i+1];if(s&&!s.parentNode.hidden)s.focus();else $('valide').click()}});
$('valide').onclick=()=>{CH.forEach((inp,i)=>A.rep[i]=inp.value.trim().slice(0,28));if(!A.rep.some(Boolean)){CH[0].focus();vib([40,40,40]);return}A.ok=neuf();valide=true;envoie(true);vib(30);if(document.activeElement)document.activeElement.blur();if(S)sondage(S,false)};
$('modifie').onclick=()=>{valide=false;if(S)sondage(S,false);CH[0].focus()};
/* le tableau : la voix propose, son équipe souffle, l'autre équipe attend */
function jeu(m,neuve){montre('jeu');tete($('j_tete'),m);met($('j_q'),m.q||'');met($('j_etq'),m.pg?'LA QUESTION · LE N° 1 EST PIÉGÉ':'LA QUESTION');const E=EQ[m.main],tour=m.ph==='tour',r=$('j_role');
  if(A.k!==m.cle){A.k=m.cle;if(tour){$('prop').value='';A.pr[0]=''}}
  const role=tour?m.role:'';if(role!==roleVu||neuve){if(role==='voix'){vib([220,80,220,80,220]);setTimeout(()=>{try{$('prop').focus()}catch(e){}},80)}roleVu=role}
  r.hidden=!tour;$('j_voix').hidden=!(tour&&m.role==='voix');$('j_temps').hidden=!tour;$('j_verdict').hidden=tour;r.classList.toggle('moi',tour&&m.role==='voix');r.style.borderColor=E[3];
  if(tour){if(m.role==='voix'){met($('j_titre'),'À toi, '+m.n+' !');met($('j_texte'),'Propose une réponse pour '+E[4]+'. Ton équipe peut te souffler.'+(m.pg?' Évite la réponse la plus évidente !':''))}
    else if(m.role==='eq'){met($('j_titre'),m.vx+' propose pour vous');met($('j_texte'),'Soufflez-lui vos idées à voix haute !')}
    else{met($('j_titre'),'Au tour '+E[2]);met($('j_texte'),m.vx+' propose. Chut, ne les aidez pas !')}
    const ret=$('j_ret');ret.hidden=!m.ret;if(m.ret)met(ret,'« '+m.ret+' » est déjà au tableau. Autre chose ?')}
  else{const v=$('j_verdict'),P=EQ[m.pe||0];v.className='verdict '+(m.res||'');met($('v_qui'),m.vx+' propose pour '+P[4]);met($('v_mot'),'« '+(m.pr||'…')+' »');
    met($('v_res'),m.res==='bon'?'Or massif !':m.res==='toc'?'Du plomb !':m.res==='piege'?'Piégé !':'Suspense…');
    met($('v_det'),m.res==='bon'?'+'+plur(m.pts,'lingot')+' pour '+P[4]:m.res==='toc'?'Un plomb pour '+P[4]:m.res==='piege'?P[1]+' perdent leurs gains de la manche.':'Regarde l’écran…');
    if(neuve&&m.res)vib(m.res==='bon'?[60,40,160]:[300])}
  const M=$('mes'),cle=(m.mes||[]).join('|')+(tour&&m.role==='voix');$('j_mes').hidden=!(m.mes&&m.mes.length);if(M.dataset.k!==cle){M.dataset.k=cle;M.innerHTML='';for(const x of m.mes||[]){const b=el(tour&&m.role==='voix'?'button':'span','',x);if(b.tagName==='BUTTON')b.onclick=()=>{$('prop').value=x;$('prop').focus()};M.append(b)}}
  met($('j_mest'),tour&&m.role==='voix'?'Tes réponses au sondage (touche pour reprendre)':'Tes réponses au sondage');
  const pl=$('j_pl');if(!pl.children.length)for(const e of[0,1]){pl.append(el('span',e?'s':'r',EQ[e][0]));for(let i=0;i<3;i++)pl.append(el('i'))}[...pl.querySelectorAll('i')].forEach((x,i)=>x.classList.toggle('on',!!m.pl&&(i<3?i<m.pl[0]:i-3<m.pl[1])));
  met($('j_plt'),'Au troisième plomb, la manche est finie pour l’équipe.')}
function propose(){const t=$('prop').value.trim().slice(0,28);if(!t||!S||S.ph!=='tour'||S.role!=='voix'){vib([40,40,40]);return}A.k=S.cle;A.pr=[t,neuf()];envoie(true);vib(30);$('prop').value=''}
$('propose').onclick=propose;$('prop').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();propose()}};
/* les annonces, et le résultat d'une question éclair */
function info(m,neuve){montre('info');tete($('i_tete'),m);const v=$('i_verdict');v.hidden=m.ph!=='f_reveal';
  if(m.ph==='f_reveal'){met($('i_titre'),m.q||'');met($('i_texte'),m.top&&m.top.length?'La majorité a écrit : « '+m.top.join(' » et « ')+' ».':'Aucune majorité : tout le monde a écrit autre chose.');v.className='verdict '+(m.moi?'bon':'toc');
    met($('i_res'),m.moi?'Or massif !':m.lab?'Du plomb !':'Pas de réponse');met($('i_det'),(m.lab?'Tu as écrit « '+m.lab+' ». ':'')+'Rubis +'+m.g[0]+' · Saphir +'+m.g[1]);if(neuve)vib(m.moi?[60,40,160]:[200])}
  else if(m.ph==='depouille'){met($('i_titre'),'Dépouillement…');met($('i_texte'),'Regarde l’écran : le tableau se remplit.')}
  else if(m.ph==='devoile'||m.ph==='perles'||m.ph==='scores'){met($('i_titre'),m.tx||'Fin de la manche');met($('i_texte'),m.gain?'Cette manche : Rubis +'+m.gain[0]+' · Saphir +'+m.gain[1]+'. Regarde l’écran.':'Regarde l’écran.')}
  else{met($('i_titre'),m.ti||'Le sondage en or massif');met($('i_texte'),m.tx||'');if(neuve)vib(40)}}
function fini(m,neuve){montre('fin');const v=m.v,g=v===m.eq;met($('f_titre'),v<0?'Égalité parfaite':'Victoire '+EQ[v][2]);met($('f_score'),'Rubis '+m.sc[0]+' · Saphir '+m.sc[1]);
  met($('f_moi'),v<0?'Le coffre est partagé.':g?'Ton équipe remporte le coffre. Bravo !':'Ton équipe s’incline… et il y a un gage.');
  const P=$('f_prix');if(P.dataset.k!==(m.prix||[]).join()){P.dataset.k=(m.prix||[]).join();P.innerHTML='';for(const x of m.prix||[])P.append(el('span','','Ton prix : '+x))}
  $('gage').hidden=!m.gage;if(m.gage){met($('g_titre'),'Gage pour '+EQ[1-v][4]);met($('g_texte'),m.gage)}if(neuve)vib(g?[80,50,80,50,240]:[200])}
function horloge(){if(!S)return;const r=Math.max(0,Math.ceil(fin-reel()));
  if(page==='sondage'){const e=$('s_temps');met(e,'Encore '+r+' s');e.classList.toggle('vite',r<=5)}
  if(page==='jeu'&&S.ph==='tour'){const e=$('j_temps');met(e,S.role==='voix'?'Encore '+r+' s, sinon c’est un plomb':'Encore '+r+' s');e.classList.toggle('vite',r<=5)}}
window.__manette={A,moi,get S(){return S},get page(){return page}};
}
