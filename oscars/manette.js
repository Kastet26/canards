/* Les Oscars sur le téléphone : voter en secret, proposer une catégorie, départager une égalité, applaudir pendant la cérémonie.
   L'écran des Oscars tient les urnes : le téléphone lui envoie ses demandes et les répète jusqu'à la réponse.
   Les messages sont chiffrés par la clé de la soirée (lib/applis.js) ; sans la clé, l'écran sert ce téléphone en clair. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000;
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;if(t==='button')e.type='button';return e},vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const svg=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS('http://www.w3.org/2000/svg','path');s.setAttribute('viewBox','0 0 512 512');p.setAttribute('d',ICONES[n]||ICONES['star-medal']);s.append(p);return s};
const medaille=ic=>{const d=el('div','medaille'),s=el('span');s.append(svg(ic));d.append(s);return d},pt=c=>{const i=el('i','pt');i.style.setProperty('--c',(COULEURS[c]||COULEURS[0])[1]);return i};
const pl=(n,s,p)=>n+' '+(n>1?(p||s+'s'):s),mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
let E=null,L={c:[],g:[]},B={},vu=0,recu=0,dedans=false,C=null,inscrit=false;
let vues={ed:0,k:[]};try{vues=JSON.parse(ls('os_vues')||'0')||vues}catch(e){}
let tDit=0;const dit=(t,d=4)=>{$('dit').textContent=t;$('dit').hidden=false;clearTimeout(tDit);tDit=setTimeout(()=>$('dit').hidden=true,d*1000)};

/* ---------- accueil ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,k],i)=>{const b=el('button');b.style.background=k;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
const peint=()=>[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c));peint();
if(!code){$('pascode').textContent='Scanne le QR code des Oscars pour entrer dans le jury.';$('go').disabled=true}
$('nom').onkeydown=e=>{if(e.key==='Enter')$('go').click()};
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();return $('pascode').textContent='Écris ton prénom : c’est lui qu’on lira dans l’enveloppe.'}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);APPLIS.entree();entre()};
function entre(){dedans=true;$('accueil').classList.remove('on');$('salle').classList.add('on');scrollTo(0,0);connecte(pref,0)}

/* ---------- relais ---------- */
let client=null,ok=false;const attente=new Map();
function connecte(i,essai){const R=listeRelais(),url=R[i%R.length];ok=false;
  const c=brancheRelais(url,['/e','/l','/r/'+moi.id].map(g=>SUJET+code+g),async(t,m)=>{if(c!==client||!m||typeof m!=='object')return;
    if(typeof m.x==='string'){if(!C)return;m=await C.lit(m.x);if(!m||typeof m!=='object')return}
    if(t.endsWith('/e')){if(typeof m.ph!=='string')return;const neuf=!E||E.ed!==m.ed;E=m;vu=now();recu=performance.now();if(neuf||!inscrit)bonjour();suit()}
    else if(t.endsWith('/l')){if(Array.isArray(m.c)&&Array.isArray(m.g)){L=m;vu=now();suit()}}
    else{const a=attente.get(m.k);if(a){attente.delete(m.k);a.fin(m)}}},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou();bonjour()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<R.length*4)connecte(i+1,essai+1)},8000)}
async function publie(g,m){if(!client||!ok)return;m={id:moi.id,n:moi.n,c:moi.c,...m};client.publish(SUJET+code+g+moi.id,JSON.stringify(C?{x:await C.ecrit(m)}:m),{qos:0})}
const coucou=()=>{if(dedans)publie('/j/',{})};
/* une demande est répétée jusqu'à la réponse de l'écran */
function demande(m,s=14){return new Promise(fin=>{const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},fin,t:now(),e:now()+s});publie('/a/',{...m,k})})}
let enBonjour=false;async function bonjour(){if(!dedans||enBonjour)return;enBonjour=true;const r=await demande({t:'bonjour'},9);enBonjour=false;if(r.ok){inscrit=true;B=r.b||{};suit()}}
setInterval(coucou,4000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')coucou()});
const ERR={muet:'L’écran des Oscars n’a pas répondu. Réessaie.',ferme:'Les urnes sont fermées : place à la cérémonie !',soi:'On ne vote pas pour soi, voyons !',inconnu:'Ce nom n’est plus dans la liste.',double:'Ça existe déjà !',plein:'La liste est pleine.',trop:'Tu en as déjà proposé assez pour ce soir. Place aux autres !',vide:'Écris quelque chose d’abord.',non:'Ce n’est pas possible pour l’instant.'};

/* ---------- les urnes ---------- */
const cat=k=>L.c.find(c=>c[0]===k),gens=id=>L.g.find(g=>g[0]===id);
let cleCats='';
function urnes(){const ouvertes=E.c.map(e=>cat(e[0])).filter(Boolean),faits=ouvertes.filter(c=>B[c[0]]&&gens(B[c[0]])).length,k=JSON.stringify([ouvertes,B,E.ed,L.g.length,vues.k.length]);
  $('bilan').textContent=!ouvertes.length?'Les premières catégories arrivent…':faits===ouvertes.length?'Tu as voté partout. Reviens : d’autres catégories vont s’ouvrir, et tu peux changer d’avis jusqu’à la cérémonie.':faits?'Tu as voté dans '+faits+' catégorie'+(faits>1?'s':'')+' sur '+ouvertes.length+'.':'Touche une catégorie et choisis quelqu’un. Personne ne saura pour qui tu as voté.';
  $('scelles').textContent=E.reste?pl(E.reste,'catégorie encore sous scellés','catégories encore sous scellés')+(E.pr>50?' · la prochaine dans '+pl(Math.round(E.pr/60),'minute'):''):'';
  $('proposer').hidden=!E.prop||E.ph!=='votes';
  if(k===cleCats)return;cleCats=k;if(vues.ed!==E.ed)vues={ed:E.ed,k:[]};
  /* celles où il reste à voter d'abord, les plus récentes en tête */
  const tri=[...ouvertes].reverse().sort((a,b)=>!!(B[a[0]]&&gens(B[a[0]]))-!!(B[b[0]]&&gens(B[b[0]])));
  $('cats').replaceChildren(...tri.map((c,i)=>{const b=el('button','cat'),d=el('div'),g=gens(B[c[0]]),v=el('span','vote'+(g?'':' avoter'));b.style.animationDelay=Math.min(i,8)*.05+'s';
    if(!vues.k.includes(c[0])&&!g)d.append(el('span','neuf','Nouveau'));d.append(el('h3','',c[1]));if(c[2])d.append(el('p','',c[2]+(c[4]?' · proposée par '+c[4]:'')));else if(c[4])d.append(el('p','','Proposée par '+c[4]));
    if(g){v.append('Ton vote :',pt(g[2]),g[1]);b.classList.add('fait')}else v.textContent='À toi de voter';d.append(v);b.append(medaille(c[3]),d);b.onclick=()=>ouvreVote(c[0]);return b}))}
let kVote=null;
function ouvreVote(k){const c=cat(k);if(!c)return;kVote=k;if(!vues.k.includes(k)){vues.k.push(k);ls('os_vues',JSON.stringify(vues))}$('vTi').textContent=c[1];$('vDe').textContent=c[2]||'';noms();$('iAjoute').value='';$('fVote').showModal();$('fVote').querySelector('.corps').scrollTop=0}
function noms(){if(kVote===null)return;const A=L.g.filter(g=>g[0]!==moi.id).sort((a,b)=>a[1].localeCompare(b[1],'fr'));
  $('vAide').textContent=A.length?'Touche un prénom. Tu peux changer d’avis jusqu’à la cérémonie.':'Tu es le premier juré ! Dès qu’un autre invité scanne le code, son prénom apparaît ici.';
  $('noms').replaceChildren(...A.map(g=>{const b=el('button'),s=el('span','',g[1]);b.append(pt(g[2]),s);b.setAttribute('aria-pressed',String(B[kVote]===g[0]));b.onclick=()=>vote(kVote,g[0],b);return b}))}
async function vote(k,p,b){for(const x of $('noms').children)x.disabled=true;const retire=B[k]===p,r=await demande({t:'vote',q:k,p});for(const x of $('noms').children)x.disabled=false;
  if(r.err){dit(ERR[r.err]||ERR.muet);if(r.err==='ferme')$('fVote').close();return}B=r.b||{};vib(18);noms();suit();if(!retire){setTimeout(()=>{if(kVote===k)$('fVote').close()},380);dit('C’est noté. Chut !',2.2)}else dit('Vote retiré.',2.2)}
$('fAjoute').onsubmit=async e=>{e.preventDefault();const n=$('iAjoute').value.trim();if(!n)return $('iAjoute').focus();const r=await demande({t:'ajoute',nom:n});if(r.err)return dit(r.err==='double'?'Ce prénom est déjà dans la liste.':r.err==='trop'?'Tu as déjà ajouté plusieurs personnes : demande à quelqu’un d’autre.':ERR[r.err]||ERR.muet);$('iAjoute').value='';$('iAjoute').blur();dit('Ajouté ! Tout le monde peut voter pour '+n+'.')};
$('proposer').onclick=()=>{$('fProp').showModal();$('iTi').focus()};
$('fProposer').onsubmit=async e=>{e.preventDefault();const ti=$('iTi').value.trim(),de=$('iDe').value.trim();if(ti.length<3){$('iTi').focus();return dit('Donne un nom à ton prix.')}const b=e.submitter;if(b)b.disabled=true;const r=await demande({t:'propose',ti,de});if(b)b.disabled=false;
  if(r.err)return dit(ERR[r.err]||ERR.muet);$('iTi').value=$('iDe').value='';$('fProp').close();dit('Ta catégorie est ouverte : elle s’affiche sur l’écran !',5)};
for(const d of document.querySelectorAll('dialog')){d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-ferme]'))d.close()});d.addEventListener('close',()=>{if(d.id==='fVote')kVote=null})}

/* ---------- la cérémonie ---------- */
let cleCer='',majCer=null,monDep='';
const ecoule=()=>(E.cer.r+(performance.now()-recu))/1000,liste=G=>{const d=el('div','noms');for(const g of G){const s=el('span');s.append(pt(g[2]),g[1]);d.append(s)}return d};
function palmares(P){const u=el('ul','palmares');for(const x of P||[]){const li=el('li',x[2].some(g=>g[0]===moi.id)?'moi':''),d=el('div');d.append(el('small','',x[0]),el('b','',x[2].map(g=>g[1]).join(' et ')));li.append(medaille(x[1]),d);u.append(li)}return u}
function ceremonie(){const c=E.cer,p=c.p,cle=E.ed+':'+c.i+':'+c.e+(c.e==='depart'?monDep:'');if(cle===cleCer){if(majCer)majCer();return}cleCer=cle;majCer=null;const z=$('cer'),N=[];
  const tete=t=>{N.push(el('p','sur',p.gp?'Prix final':'Prix '+(c.i+1)+' sur '+c.np),medaille(p.ic),el('h2','or',p.ti));if(t)N.push(el('p','',t))};
  const moiG=p&&p.g&&p.g.some(g=>g[0]===moi.id),noms=G=>G.map(g=>g[1]).join(' et ');
  if(c.e==='ouverture'){N.push(el('p','sur','Les urnes sont fermées'),el('h2','or','La cérémonie commence'),el('p','','Range ton téléphone et regarde l’écran… mais garde-le sous la main : la salle aura peut-être à trancher.'));vib([60,80,60])}
  else if(c.e==='titre')tete(p.de);
  else if(c.e==='nommes'){tete(p.nom.some(g=>g[0]===moi.id)?'Tu es parmi les nommés !':p.nom.length>1?'Les nommés sont…':'Un seul nom est sorti des urnes…');N.push(liste(p.nom));if(p.nom.some(g=>g[0]===moi.id))vib(120)}
  else if(c.e==='egalite'){tete('Égalité parfaite ! La salle va trancher : prépare-toi à voter.');N.push(liste(p.nom.filter(g=>p.tete.includes(g[0]))));monDep='';vib([40,60,40])}
  else if(c.e==='depart'){tete('À toi de trancher ! Touche un prénom.');const d=el('div','choix'),j=el('div','jauge'),b=el('i');j.append(b);
    for(const g of p.nom.filter(g=>p.tete.includes(g[0]))){const x=el('button');x.append(pt(g[2]),g[1]);x.disabled=g[0]===moi.id;x.setAttribute('aria-pressed',String(monDep===g[0]));x.onclick=async()=>{monDep=g[0];vib(18);ceremonie();const r=await demande({t:'dep',p:g[0]},6);if(r.err){monDep='';dit(ERR[r.err]||ERR.muet);ceremonie()}};d.append(x)}
    N.push(d,j);majCer=()=>{b.style.transform='scaleX('+Math.max(0,Math.min(1,1-ecoule()*1000/E.cer.d))+')'}}
  else if(c.e==='enveloppe'){tete();N.push(el('p','quoi','L’enveloppe s’ouvre…'))}
  else if(c.e==='gagnant'){N.push(el('p','sur',p.ti),medaille(p.ic));if(moiG){N.push(el('p','grand or toi','C’est toi !'),el('p','','Lève-toi : la statuette est pour toi.'));vib([200,90,200,90,400])}else N.push(el('p','grand or',noms(p.g)),el('p','','Applaudis avec les boutons ci-dessous !'))}
  else if(c.e==='discours'){const t=el('p','temps or');N.push(el('p','sur',moiG?'Ton discours imposé':'Discours imposé pour '+noms(p.g)),medaille(p.dis[1]),el('p','quoi',p.dis[0]),t);majCer=()=>{t.textContent=Math.max(0,Math.ceil(E.cer.d/1000-ecoule()))}}
  else if(c.e==='final'){N.push(el('p','sur','Clap de fin'),el('h2','or','Le palmarès'),palmares(c.pal))}
  z.replaceChildren(...N);if(majCer)majCer()}
/* applaudir : les touches rapprochées partent en une seule fois */
const lot=[0,0,0];let tLot=0;
$('bravos').children[0].append(svg('party-popper'),'Bravo !');$('bravos').children[1].append(svg('rose'),'Une rose');$('bravos').children[2].append(svg('beveled-star'),'Une étoile');
$('bravos').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=+b.dataset.g;lot[g]=Math.min(5,lot[g]+1);vib(12);if(!tLot)tLot=setTimeout(()=>{tLot=0;lot.forEach((n,g)=>{if(n){lot[g]=0;publie('/a/',{t:'bravo',g,nb:n,k:Math.random().toString(36).slice(2,12)})}})},450)};

/* ---------- ce qui change avec l'état ---------- */
let phase='';
function suit(){if(!E||!dedans)return;const cer=E.ph==='ceremonie',pal=E.ph==='palmares';
  if(E.ph!==phase){phase=E.ph;cleCer='';cleCats='';if(cer||pal)for(const d of document.querySelectorAll('dialog[open]'))d.close();scrollTo(0,0)}
  $('urnes').hidden=cer||pal;$('ceremonie').hidden=!(cer||pal);$('bravos').hidden=!cer;$('appel').hidden=E.ph!=='appel';
  $('etat').textContent=cer?'La cérémonie est en cours':pal?'La cérémonie est terminée':E.hc?'Cérémonie à '+new Date(E.hc).getHours()+' h '+String(new Date(E.hc).getMinutes()).padStart(2,'0')+' · '+pl(E.n,'juré'):pl(E.n,'juré')+' · '+pl(E.nv,'voix','voix')+' dans l’urne';
  if(cer)ceremonie();else if(pal){const k='pal'+E.ed+E.pal.length;if(k!==cleCer){cleCer=k;const n=E.pal.filter(x=>x[2].some(g=>g[0]===moi.id)).length;
    $('cer').replaceChildren(el('p','sur','Le palmarès'),el('h2','or',n?'Tu repars avec '+pl(n,'statuette')+' !':'Bravo à tous les lauréats'),palmares(E.pal),el('p','petit','Une nouvelle édition se lance depuis l’écran des Oscars.'))}}
  else{urnes();if($('fVote').open)noms()}}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e){attente.delete(k);a.fin({err:'muet'})}else if(now()-a.t>2.5){a.t=now();publie('/a/',a.m)}}
  if(!dedans)return;if(!vu||now()-vu>9)$('etat').textContent=vu?'L’écran des Oscars ne répond plus…':'On cherche l’écran des Oscars…';
  if(E&&E.ph==='appel')$('appelT').textContent=mmss(Math.max(0,Math.ceil(E.ta-(performance.now()-recu)/1000)));if(majCer&&E&&E.ph==='ceremonie')majCer()},250);

/* ---------- en route ---------- */
(async()=>{C=await APPLIS.coffre('oscars');if(APPLIS.entre&&moi.n&&code)entre()})();
window.__manette={moi,get E(){return E},get L(){return L},get B(){return B},demande,get C(){return C}};
}
