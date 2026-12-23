/* Le téléphone du « petit bac » : la copie de l'élève.
   Il renvoie sans cesse tout son état (réponses, votes, « Suivant ») : un message perdu est rattrapé par le suivant. */
{
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},met=(e,t)=>{if(e.textContent!==t)e.textContent=t};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Trombone','Gomme','Compas','Équerre','Cartable','Ardoise','Buvard','Taille-crayon'].map(n=>n.slice(0,12));
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);
const reel=()=>performance.now()/1000,vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
$('nom').value=moi.n;COULEURS.forEach(([n,h],i)=>{const b=el('button');b.style.background=h;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer en classe.';$('go').disabled=true}
let page='accueil';function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);scrollTo(0,0)}
async function eveil(){try{if('wakeLock' in navigator)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ok){eveil();envoie(true)}});
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);eveil();montre('attente');connecte(pref,0)};
/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,sale=false;
/* go et rg : des compteurs basés sur l'heure, donc plus grands après un rechargement de la page */
const A={go:0,rg:[-1,0,0],k:0,r:[],st:0,s:0,cv:0,no:[],co:''},neuf=()=>Math.floor(Date.now()/100)%2e9;
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>recoit(m),e=>{if(e==='ok'){ok=true;etat('');envoie(true)}else if(c===client){ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok)return;const t=reel();if(!force&&t-der<(sale?.6:1.2))return;der=t;sale=false;client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,...A}),{qos:0})}
const etat=t=>met($('etat'),t);
setInterval(()=>{envoie();if(S&&page==='ecrit'){const r=Math.max(0,Math.ceil(fin-reel()));met($('r'),S.ph==='ramasse'?'Fini':r+' s');$('r').classList.toggle('court',r<=10)}if(vu&&reel()-vu>6)etat('Le tableau ne répond plus…')},150);
/* ---------- ce que dit l'écran ---------- */
let S=null,fin=0,kVu=0,cleVu=-1,dit='';
function recoit(m){if(!m||!m.ph)return;const t=reel();vu=t;etat('');if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}const neuve=m.cle!==cleVu;cleVu=m.cle;S=m;fin=t+(m.r||0);
  if(m.ph==='msg'){montre('attente');met($('a_titre'),m.ti);met($('a_texte'),m.tx);$('reg').hidden=$('commence').hidden=true}
  else if(m.ph==='attente'){montre('attente');met($('a_titre'),m.cd?'On commence dans '+m.cd+'…':'Bienvenue, '+m.n+' !');met($('a_texte'),m.np>1?m.np+' élèves sont en classe.':'Tu es seul en classe : entraîne-toi, ou attends les autres.');$('reg').hidden=$('commence').hidden=!!m.cd;reglages(m.rg)}
  else if(m.ph==='tirage'){montre('attente');met($('a_titre'),'Manche '+m.m+' sur '+m.tot);met($('a_texte'),(m.x2?'Les points comptent double ! ':'')+'Quelle lettre va sortir ?');$('reg').hidden=$('commence').hidden=true;if(neuve)vib(40)}
  else if(m.ph==='ecrit'||m.ph==='ramasse')copie(m,neuve);
  else if(m.ph==='vote'||m.ph==='verdict')correction(m,neuve);
  else if(m.ph==='notes'||m.ph==='fin')notes(m)}
/* réglages de la partie, ouverts à tous avant le départ */
const REG=[['Mélange','Classique','Soirée'],['60 s','90 s','120 s'],['3 manches','5 manches','8 manches']];
REG.forEach((L,i)=>{const d=el('div');L.forEach((x,j)=>{const b=el('button','',x);b.onclick=()=>{A.rg=[i,j,neuf()];envoie(true)};d.append(b)});$('reg').append(d)});
function reglages(v){[...$('reg').children].forEach((d,i)=>[...d.children].forEach((b,j)=>b.classList.toggle('oui',v&&v[i]===j)))}
$('commence').onclick=()=>{A.go=neuf();envoie(true);vib(20)};
/* la copie : les champs sont créés une fois par manche, jamais refaits pendant qu'on écrit */
function copie(m,neuve){montre('ecrit');if(m.k!==kVu){kVu=m.k;let g=[];try{const q=JSON.parse(sessionStorage.getItem('ba_copie')||'{}');if(q.k===m.k)g=q.r}catch(e){}
    A.k=m.k;A.r=m.cats.map((c,i)=>g[i]||'');A.st=0;met($('l'),m.l);$('champs').replaceChildren();
    m.cats.forEach((c,i)=>{const d=el('div','champ'),l=el('label','',c),av=el('i'),e=el('input');e.id='ch'+i;l.htmlFor=e.id;l.append(av);e.maxLength=40;e.value=A.r[i];e.autocomplete='off';e.spellcheck=false;e.setAttribute('autocorrect','off');e.setAttribute('autocapitalize','sentences');e.enterKeyHint=i<m.cats.length-1?'next':'done';
      e.oninput=()=>{A.r[i]=e.value;sale=true;try{sessionStorage.setItem('ba_copie',JSON.stringify({k:A.k,r:A.r}))}catch(x){}juge()};
      e.onkeydown=x=>{if(x.key!=='Enter')return;x.preventDefault();const L=[...$('champs').querySelectorAll('input')],n=[...L.slice(i+1),...L.slice(0,i)].find(q=>!BAC.initiale(q.value,m.l));if(n)n.focus();else e.blur()};
      d.append(l,e);$('champs').append(d)});scrollTo(0,0);vib([60,50,60]);juge()}
  const f=m.ph==='ramasse';for(const e of $('champs').querySelectorAll('input'))e.readOnly=f;if(f){if(neuve){document.activeElement&&document.activeElement.blur();envoie(true);vib([200,80,200])}$('stop').hidden=true;met($('aide'),m.stop?'STOP de '+m.stop+' ! Les crayons se lèvent.':'Temps écoulé, les crayons se lèvent.')}}
function juge(){if(!S||S.ph!=='ecrit')return;const l=S.l||'';let n=0;[...$('champs').children].forEach((d,i)=>{const v=A.r[i].trim(),b=!!v&&!!BAC.initiale(v,l);n+=b;d.classList.toggle('oui',b);d.classList.toggle('non',!!v&&!b);met(d.querySelector('i'),v&&!b?'pas en '+l:'')});
  const p=n===A.r.length;$('stop').hidden=!p;met($('aide'),p?'Tout est rempli : touche STOP pour arrêter tout le monde !':'Remplis tout pour pouvoir dire STOP. « le », « la », « un » ne comptent pas.')}
$('stop').onclick=()=>{A.st=A.k;envoie(true);vib(80)};
/* la correction : refuser une réponse douteuse, un cœur à la plus drôle */
function correction(m,neuve){montre('corr');const v=m.ph==='verdict';if(neuve){if(!v){A.no=[];A.co='';A.cv=m.cle}dit='';scrollTo(0,0)}
  met($('c_n'),'Lettre '+m.l+' · correction '+m.i+' sur '+m.nc);met($('c_cat'),m.cat);dessine();const s=$('suivant');s.hidden=v;s.disabled=A.s===m.cle;met(s,A.s===m.cle?'On attend les autres…':'Suivant')}
function dessine(){const m=S,v=m.ph==='verdict',cle=JSON.stringify([m.cle,m.L,A.no,A.co]);if(cle===dit)return;dit=cle;
  $('reps').replaceChildren(...m.L.map(([id,n,c,t,e,pts,dr,bon])=>{const mien=id===moi.id,d=el('div','rep'),s=el('small'),p=el('i'),a=el('div','act');p.style.background=COULEURS[c][1];s.append(p,mien?'Toi':n);
    if(t&&(v?!bon:e==='lettre'||A.no.includes(id)))d.classList.add('non');
    if(v)a.append(el('span',bon?'ok':'ko',bon?'+'+pts+(dr?' ♥':''):'0'));
    else if(e==='ok')a.append(el('span','ok','✓ connu'));else if(e==='lettre')a.append(el('span','ko','mauvaise lettre'));
    else if(e==='vote'&&mien)a.append(el('span','petit','aux autres de juger'));
    else if(e==='vote'){if(m.rire){const b=el('button',A.co===id?'oui':'','♥');b.setAttribute('aria-label','La plus drôle');b.onclick=()=>{A.co=A.co===id?'':id;A.no=A.no.filter(x=>x!==id);agit()};a.append(b)}
      const b=el('button',A.no.includes(id)?'oui':'','✗');b.setAttribute('aria-label','Refuser cette réponse');b.onclick=()=>{if(A.no.includes(id))A.no=A.no.filter(x=>x!==id);else{A.no=[...A.no,id];if(A.co===id)A.co=''}agit()};a.append(b)}
    d.append(s,el('b','',t||'…'),a);return d}))}
function agit(){vib(15);dessine();envoie(true)}
$('suivant').onclick=()=>{A.s=S.cle;$('suivant').disabled=true;met($('suivant'),'On attend les autres…');envoie(true);vib(20)};
function notes(m){montre('notes');const f=m.ph==='fin',i=m.L.findIndex(x=>x[0]===moi.id),x=m.L[i],r=x?1+m.L.filter(q=>q[3]>x[3]).length:0;
  met($('n_t'),!x?'Les notes':f?(r===1?(m.L.length>1?'Premier de la classe !':x[3]+' points'):r+'e sur '+m.L.length):'+'+x[4]+' points');met($('n_p'),f?(m.gage?'Tu as un gage : regarde le tableau.':'Merci, tu peux ranger ta trousse.'):'Après la manche '+m.m+' sur '+m.tot);
  const c=JSON.stringify(m.L);if(c!==$('n_l').dataset.v){$('n_l').dataset.v=c;$('n_l').replaceChildren(...m.L.map(q=>{const d=el('div',q[0]===moi.id?'moi':'');d.append(el('span','',String(1+m.L.filter(z=>z[3]>q[3]).length)),el('span','',q[1]),el('span','',f?'':'+'+q[4]),el('span','',String(q[3])));return d}))}
  const b=$('rejouer');b.disabled=A.s===m.cle;met(b,A.s===m.cle?'On attend les autres…':f?'Rejouer':'Suivant')}
$('rejouer').onclick=()=>{A.s=S.cle;$('rejouer').disabled=true;envoie(true);vib(20)};
window.__manette={A,moi,get S(){return S},get page(){return page}};
}
