/* Téléphone du « Tombeau du pharaon » : il montre les indices reçus de l'écran et renvoie les gestes.
   Chaque geste porte un numéro et repart tant que l'écran n'a pas répondu qu'il l'a reçu : rien ne se perd. Aucun compte. */
'use strict';
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0,cleP=Math.random().toString(36).slice(2,8);
const NOMS=['Indiana','Cléo','Papyrus','Scarabée','Boussole','Pyramide','Oasis','Dromadaire','Loupe','Lanterne','Sphinx','Néfer'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e},hi=(g,cl='h')=>el('span',cl,g);
/* un texte où les hiéroglyphes prennent leur police */
const riche=(e,s)=>{for(const m of s.split(/([\u{13000}-\u{1342F}]+)/u))if(m)e.append(/^[\u{13000}-\u{1342F}]/u.test(m)?hi(m):m);return e};

$('nom').value=moi.n;COULEURS.forEach(([n,x],i)=>{const b=el('button');b.style.background=x;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
function peint(){[...$('couleurs').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer dans le tombeau.';$('go').disabled=true;$('go').style.opacity=.4}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);scrollTo(0,0)}
[['Découverte','20 min'],['Explorateur','15 min'],['Pilleur','11 min']].forEach(([n,t],i)=>{const b=el('button','',n);b.append(el('small','',t));b.onclick=()=>{agit('dif',i);voteDif(i)};$('dif').append(b)});
const voteDif=i=>[...$('dif').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));

/* ---------- liaison ---------- */
let client=null,ok=false,seq=0,file=[],vu=0,ech=[],dh=null,derE=0;
function agit(t,v){file.push([seq++,t,v,dh===null?null:+(reel()+dh).toFixed(3)]);envoie()}
function envoie(){if(!client||!ok)return;derE=reel();client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,k:cleP,n:moi.n,c:moi.c,h:+reel().toFixed(4),a:file}),{qos:0})}
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(m.h!==undefined)accorde(+m.h,+m.e);else recoit(m)},e=>{if(c!==client)return;if(e==='ok'){ok=true;etat();envoie()}else{ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*4)connecte(i+1,essai+1)},9000)}
/* heure de l'écran, estimée sur l'aller-retour le plus court : sert à juger qui lâche en même temps */
function accorde(tel,ecran){const t=reel(),d=t-tel;if(!(d>=0&&d<3)||!isFinite(ecran))return;ech.push([d,ecran+d/2-t]);if(ech.length>14)ech.shift();dh=ech.reduce((a,b)=>b[0]<a[0]?b:a)[1]}
function etat(t){$('etat').textContent=t||'Tombeau '+code}
setInterval(()=>{const t=reel();if(page==='accueil')return;if(file.length?t-derE>.5:t-derE>1.6)envoie();if(ok&&vu&&t-vu>8)etat('Le tombeau ne répond plus… vérifie que l’écran est allumé.')},150);
async function eveil(){try{if('wakeLock'in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&page!=='accueil'){eveil();envoie()}});
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);eveil();montre('attente');connecte(pref,0)};
$('pret').onclick=()=>{const v=$('pret').getAttribute('aria-pressed')!=='true';prets(v);agit('pret',v?1:0);vib(30)};
const prets=v=>{$('pret').setAttribute('aria-pressed',v);$('pret').textContent=v?'Prêt !':'Je suis prêt'};

/* ---------- affichage ---------- */
let vueS='',nAv=0,phase='',salle=-1;
const mmss=s=>(s/60|0)+':'+String(s%60).padStart(2,'0');
function recoit(m){if(!m||m.k!==cleP)return;vu=reel();etat();file=file.filter(a=>a[0]>m.ak);
  if(m.ph!==phase){phase=m.ph;if(phase==='salle')vib([60,50,60]);if(phase==='ouvre')vib([40,40,40,40,160]);if(phase==='perdu')vib([400,100,400]);if(phase==='fin')vib([80,60,80,60,300]);vueS='';$('avis').textContent=''}
  if(m.ph==='attente'){montre('attente');$('dif').style.display='';$('pret').style.display='';if(!file.length){prets(m.pr);voteDif(m.v)}$('att_titre').textContent='Bienvenue, '+moi.n+' !';$('att_texte').textContent=m.dep?'Départ dans '+m.dep+' s. '+m.np+' sur '+m.nb+' prêt'+(m.np>1?'s':'')+'.':m.nb<2?'Il faut parler pour s’en sortir : attends au moins un compagnon, ou lance-toi en solitaire.':'L’expédition se prépare.';return}
  if(m.ph==='intro'||m.ph==='entree'||m.ph==='ouvre'){montre('attente');$('dif').style.display=$('pret').style.display='none';$('att_titre').textContent=m.ph==='intro'?'La porte s’est refermée…':m.ph==='ouvre'?'La porte s’ouvre !':m.ti;$('att_texte').textContent=m.ph==='intro'?(AU_MUR?'Installe-toi face à l’écran.':'Place-toi autour de l’image.')+' Tes indices arrivent ici : ils ne sont que pour toi.':m.ph==='ouvre'?'Salle '+(m.i+1)+' franchie. Bien joué !':m.co;return}
  if(m.ph==='fin'||m.ph==='perdu'){montre('bilan');const g=m.ph==='fin';$('b_signe').textContent=String.fromCodePoint(g?0x131F3:0x13197);$('b_titre').textContent=g?(m.r==='h'?'Fin limier de l’expédition !':m.r==='m'?'La malédiction est sur toi…':'Le trésor est à vous !'):'Ensevelis !';$('b_texte').textContent=g?m.b+' bon'+(m.b>1?'s gestes':' geste')+', '+m.f+' faux pas. '+(m.r==='m'?'Ton gage est affiché sur la grande image.':'Une nouvelle expédition se prépare.'):'Regarde la grande image : une malédiction vous attend. Une nouvelle expédition partira bientôt.';return}
  montre('jeu');$('titre').textContent=m.ti;$('consigne').textContent=m.co;$('temps').textContent=mmss(m.t);$('temps').classList.toggle('urgent',m.t<60);
  if(m.av){if(m.av[0]!==nAv){nAv=m.av[0];$('avis').textContent=m.av[1];$('avis').className=m.av[2];vib(m.av[2]==='rouge'?[180,60,180]:60)}}else $('avis').textContent='';
  const s=JSON.stringify(m.it);if(s!==vueS){vueS=s;const y=scrollY;objets(m.it);if(salle!==m.i){salle=m.i;scrollTo(0,0)}else scrollTo(0,y)}}
let tient=false;
function dalle(x,t='b'){const b=el('button','dalle'+(x.s===1?' oui':x.s===2?' fait':''));if(x.f)b.append(el('span','fl',x.f));if(x.g)b.append(hi(x.g));if(x.l)b.append(el('span','',x.l));if(x.q)b.append(el('small','',x.q));if(x.s===2)b.disabled=true;b.addEventListener('click',()=>{vib(25);agit(t,x.v)});return b}
function objets(it){const O=$('objets');if(tient&&it[0]&&it[0][1][0]&&it[0][1][0].k==='h'){const b=O.querySelector('.main');if(b){majMain(b,it[0][1][0].s);return}}
  O.textContent='';for(const[titre,L]of it){if(!L.length)continue;O.append(el('h2','',titre));let g=null;
    for(const x of L){
      if(x.k==='t')O.append(riche(el('p','pap'),x.t));
      else if(x.k==='n'){const e=el('div','pap poids'),d=el('div','',x.l);d.append(el('b','',x.v.trim()));e.append(hi(x.g),d);O.append(e)}
      else if(x.k==='j'){const e=el('div','pap joy'),i=el('i');i.style.setProperty('--j','#'+x.c.toString(16).padStart(6,'0'));e.append(i,el('span','',x.t));O.append(e)}
      else if(x.k==='b'){if(!g){g=el('div',titre==='Tes flèches'?'fleches':'boutons');O.append(g)}if(titre==='Tes flèches'){const b=dalle({...x,f:['▲','▶','▼','◀'][x.v]});if(L.length>2){b.style.gridColumn=[2,3,2,1][x.v];b.style.gridRow=[1,2,3,2][x.v]}g.append(b)}else g.append(dalle(x))}
      else if(x.k==='g'){const e=el('div','grille'),c=el('div','cases');c.style.gridTemplateColumns='repeat('+x.n+',1fr)';for(let i=0;i<x.n*x.n;i++){const q=el('i',x.o.includes(i)?'trou':x.p.includes(i)?'piege':i===x.e?'but':'');if(i===x.s)q.append(hi(String.fromCodePoint(0x131A3)));else if(x.p.includes(i)&&!x.o.includes(i))q.textContent='✕';c.append(q)}const v=()=>el('span');e.append(v(),hi(x.m[0]),v(),hi(x.m[3]),c,hi(x.m[1]),v(),hi(x.m[2]),v());O.append(e)}
      else if(x.k==='w'){const e=el('div','pap voulu');e.append(hi(x.g));O.append(e)}
      else if(x.k==='s'){const e=el('div','sceaux');for(const s of x.L)e.append(dalle({g:s,v:s,s:x.f.includes(s)?2:0},'s'));O.append(e)}
      else if(x.k==='a'){const e=el('div','alpha');for(const[s,l]of x.L){const p=el('div','pap');p.append(hi(s),'= '+l);e.append(p)}O.append(e)}
      else if(x.k==='l'){const e=el('div','lettres');for(const l of x.L)e.append(dalle({l,v:l},'l'));O.append(e)}
      else if(x.k==='h'){const b=el('button','main');majMain(b,x.s);const bas=e=>{e.preventDefault();if(tient)return;tient=true;try{b.setPointerCapture(e.pointerId)}catch(q){}vib(40);majMain(b,1);agit('h1',1)},haut=()=>{if(!tient)return;tient=false;vib(20);majMain(b,0);agit('h0',1)};b.addEventListener('pointerdown',bas);b.addEventListener('pointerup',haut);b.addEventListener('pointercancel',haut);b.addEventListener('contextmenu',e=>e.preventDefault());O.append(b)}}}
  if(!it[0]||!it[0][1][0]||it[0][1][0].k!=='h')tient=false}
function majMain(b,s){b.classList.toggle('on',tient);b.textContent=!tient?'Pose ton doigt ici et ne bouge plus':s===2?'Tout le monde y est. Comptez… et lâchez !':'Tiens bon, on attend les autres'}
}
